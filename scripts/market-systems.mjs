import {createMarket, marketAction, playBots, emptyOrders, emptyActions, totalRounds} from '../public/stock/engine.js';
import {intelLimit, tipCandidates} from '../public/stock/market-tips.js';

import {stockFeeds,channels} from '../public/stock/sns-editorial.js';
import {idlePosts,sceneImage} from '../public/stock/feed-scenes.js';
import {postReplies} from '../public/stock/replies.js';

const samples=Number(process.argv[2]??250);
const sizes=process.argv[3]?.split(',').map(Number)??[1,4,10];
const percent=(part,total)=>Number((100*part/total).toFixed(2));
const rngFor=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const act=(game,action,data,rng)=>marketAction(game,0,{action,round:game.round,phase:game.phase,...data},rng);

for(const size of sizes){
  const total=samples*totalRounds;
  const media={}, events={}, target=Array(6).fill(0), cracks={upper:0,lower:0}, tipTypes={};
  const bands=Array.from({length:3},()=>({opportunities:0,up:0,down:0}));
  const moves=[];
  const observed=new Set();
  let stockPosts=0,idleCount=0,recentRepeats=0;
  let exposureCount=0, consecutive=0, repeated=0, tipCount=0, sameFamily=0, sameSpotlight=0, identicalSources=0;
  for(let seed=1;seed<=samples;seed++){
    const rng=rngFor(seed*6337+size*2199);
    const game=createMarket(Array.from({length:size},(_,i)=>`Player ${i}`),rng);
    const names=game.owners.map(owner=>owner.handle);
    let lastEvent=null;
    const seenRounds=[];
    for(let round=1;round<=totalRounds;round++){
      const {broadcast}=game;
      const {media:{name,kind},cause}=broadcast;
      if(round===1&&(cause||game.posts.some(post=>post.accountTrend)))throw Error('Account event in first round');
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
      const seenThisRound=[];
      for(const post of game.posts){
        const {symbol,account,eventId,title,caption,direction,impact}=post;
        const image=sceneImage(post);
        if(!image.alt||!title||!caption)throw Error('Post without image or copy');
        if(symbol===null&&(direction!==0||impact!==0))throw Error('Off-topic post affects a stock');
        if(eventId?.startsWith('idle-')){
          idleCount++;
          if(!idlePosts[account].some(event=>event.eventId===eventId&&event.title===title))throw Error('Unknown idle post');
        }
        if(symbol!==null){
          const event=stockFeeds[symbol][channels[account]].find(record=>record.eventId===eventId);
          if(!event||event.direction!==direction||event.impact!==impact||event.scene!==post.scene||event.title!==title||
             postReplies(post,round).length||event.responses[0]!==postReplies({...post,reactions:{compliments:1}},round)[0]?.text)throw Error('Inconsistent stock event');
          stockPosts++;
          observed.add(eventId+':'+account);
          if(seenRounds.slice(-3).some(ids=>ids.includes(eventId)))recentRepeats++;
          seenThisRound.push(eventId);
          if(process.env.MARKET_SAMPLE==='1'&&seed===1&&round<=3)console.error(JSON.stringify({
            size,round,account,eventId,title,caption,scene:image.alt,responses:event.responses,
          }));
        }
      }
      seenRounds.push(seenThisRound);
      playBots(game,rng);
      act(game,'trade',{orders:emptyOrders()},rng);
      act(game,'endTrade',{},rng);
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
      const {trustSnapshot,intel}=result;
      const tips=intel?.tipPackets.flatMap(packet=>packet.tips);
      const previous=game.history.at(-2)?.trustSnapshot;
      const candidates=new Map(tipCandidates(trustSnapshot,previous,names).map(item=>[item.text,item]));
      const skip=[3,6,9].includes(round);
      if(skip!==!tips||game.phase!==(skip?'result':'tip'))throw Error('Wrong tip phase');
      if(intel){
        if(new Set(intel.tipPackets.map(packet=>packet.tips.join('|'))).size!==3)throw Error('Duplicate packets');
        for(const {tips} of intel.tipPackets){
        if(tips.length!==intelLimit(size))throw Error('Wrong number of tips');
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
      }
      if(skip)act(game,'next',{},rng);
      else {playBots(game,rng);act(game,'readIntel',{source:'paper'},rng);act(game,'ackTip',{},rng)}
    }
  }
  moves.sort((a,b)=>a-b);
  const report={size,matches:samples,rounds:total,eventPercent:percent(exposureCount,total),events,
    media,target,consecutive,repeated,cracks,trustBands:bands.map(({opportunities,up,down},i)=>
      ({range:['0–24','25–49','50–100'][i],opportunities,up:percent(up,opportunities),down:percent(down,opportunities)})),
    stock:{flat:percent(moves.filter(n=>n===0).length,moves.length),p95:moves[Math.floor(.95*moves.length)],max:moves.at(-1)},
    feed:{stockPosts,idleCount,observed:observed.size,recentRepeats},
    tips:{count:tipCount,types:tipTypes,repeatFamily:sameFamily,overlap:sameSpotlight,identicalSources}};
  console.log(JSON.stringify(report));
}
