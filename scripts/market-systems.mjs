import {createMarket, marketAction, playBots, emptyOrders, emptyActions, totalRounds} from '../public/stock/engine.js';
import {tipCandidates} from '../public/stock/market-tips.js';

const samples=Number(process.argv[2]??250);
const percent=(part,total)=>Number((100*part/total).toFixed(2));
const rngFor=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const act=(game,action,data,rng)=>marketAction(game,0,{action,round:game.round,phase:game.phase,...data},rng);

for(const size of [1,4,10]){
  const total=samples*totalRounds;
  const media={}, events={}, target=Array(6).fill(0), cracks={upper:0,lower:0}, tipTypes={};
  const bands=Array.from({length:3},()=>({opportunities:0,up:0,down:0}));
  const moves=[];
  let exposureCount=0, consecutive=0, repeated=0, tipCount=0, sameFamily=0, sameSpotlight=0;
  for(let seed=1;seed<=samples;seed++){
    const rng=rngFor(seed*6337+size*2199);
    const game=createMarket(Array.from({length:size},(_,i)=>`Player ${i}`),rng);
    const names=game.owners.map(owner=>owner.handle);
    let lastEvent=null;
    for(let round=1;round<=totalRounds;round++){
      const {broadcast}=game;
      const {media:{name,kind},cause}=broadcast;
      media[name]=(media[name]??0)+1;
      game.trusts.forEach(value=>bands[value<25?0:value<50?1:2].opportunities++);
      if(cause){
        exposureCount++;
        const sign=cause.sign>0?'up':'down';
        const key=`${kind}/${sign}`;
        events[key]=(events[key]??0)+1;
        target[cause.account]++;
        const trust=game.trusts[cause.account];
        bands[trust<25?0:trust<50?1:2][sign]++;
        if(lastEvent?.round===round-1)consecutive++;
        if(lastEvent?.account===cause.account&&round-lastEvent.round<4)repeated++;
        lastEvent={round,account:cause.account};
      }
      playBots(game,rng);
      act(game,'trade',{orders:emptyOrders()},rng);
      playBots(game,rng);
      const actions=emptyActions();
      const account=Math.floor(rng()*6);
      const index=[0,1,2,3,4,5,6,7][Math.floor(rng()*8)];
      actions[account][index]=2;
      act(game,'influence',{actions},rng);
      if(round<totalRounds){
        for(const kind of Object.values(game.pendingCracks))cracks[kind]++;
      }
      const result=game.history.at(-1);
      moves.push(...result.changes.map(Math.abs));
      const candidates=new Map(tipCandidates(result.trustSnapshot,game.history.at(-2)?.trustSnapshot,names).map(item=>[item.text,item]));
      if(result.tipPackets.length!==size||new Set(result.tipPackets.map(packet=>packet.keys.slice().sort().join('|'))).size!==size){
        throw Error('Missing or duplicated personal packets');
      }
      for(const {tips} of result.tipPackets){
        if(tips.length!==3)throw Error('Missing tips');
        const seen=new Set(), groups=new Set();
        for(const message of tips){
          const tip=candidates.get(message);
          if(!tip)throw Error('Untrue tip');
          if(tip.ids.some(id=>seen.has(id)))sameSpotlight++;
          tip.ids.forEach(id=>seen.add(id));
          if(groups.has(tip.family))sameFamily++;
          groups.add(tip.family);
          tipTypes[tip.family]=(tipTypes[tip.family]??0)+1;
          tipCount++;
        }
      }
      if(round<totalRounds)act(game,'next',{},rng);
    }
  }
  moves.sort((a,b)=>a-b);
  const report={size,matches:samples,rounds:total,eventPercent:percent(exposureCount,total),events,
    media,target,consecutive,repeated,cracks,trustBands:bands.map(({opportunities,up,down},i)=>
      ({range:['0–24','25–49','50–100'][i],opportunities,up:percent(up,opportunities),down:percent(down,opportunities)})),
    stock:{flat:percent(moves.filter(n=>n===0).length,moves.length),p95:moves[Math.floor(.95*moves.length)],max:moves.at(-1)},
    tips:{count:tipCount,types:tipTypes,repeatFamily:sameFamily,overlap:sameSpotlight}};
  console.log(JSON.stringify(report));
}
