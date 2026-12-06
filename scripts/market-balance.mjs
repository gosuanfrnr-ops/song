import {
  accounts, stocks, createMarket, marketAction, marketView, playBots, emptyOrders, emptyActions, tradeQuote, totalRounds,
} from '../public/stock/engine.js';

const rounds = totalRounds;
const samples = Number(process.argv[2] || 300);
const variants = ['none','boost','freeze'];
const mean = values => values.reduce((sum,value) => sum+value,0)/values.length;
const percentile = (values,p) => values.slice().sort((a,b)=>a-b)[Math.floor((values.length-1)*p)];
const rounded = n => Math.round(n*10)/10;

function rngFor(seed) {
  let state=seed>>>0;
  return ()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
}

function act(game,i,action,payload,rng) {
  return marketAction(game,i,{round:game.round,phase:game.phase,action,...payload},rng);
}

function strategy(game,variant) {
  const player=game.players[0];
  const posted=game.posts.filter(post=>post.direction>0).sort((a,b)=>b.impact-a.impact);
  const favoured=game.broadcast.direction>0?game.broadcast.symbol:posted[0]?.symbol??0;
  const orders=emptyOrders();
  player.shares.forEach((n,i)=>{if(i!==favoured&&(game.broadcast.symbol===i&&game.broadcast.direction<0))orders[i]=-n});
  const available=tradeQuote(player.cash,player.shares,game.prices,orders,null).cash;
  orders[favoured]+=Math.floor(available*.55/game.prices[favoured]);
  const target=game.posts.find(post=>post.symbol===favoured&&(variant==='boost'?post.direction>0:true));
  const perk=variant!=='none'&&target?{kind:variant,account:target.account}:null;
  try {tradeQuote(player.cash,player.shares,game.prices,orders,perk);return {orders,perk}}
  catch {return {orders,perk:null}}
}

function match(seed,size,variant) {
  const names=Array.from({length:size},(_,i)=>'Player '+i);
  const game=createMarket(names,rngFor(seed));
  let purchases=0;
  for(let round=1;round<=rounds;round++){
    const rng=rngFor(seed+round*7919);
    playBots(game,rng);
    const draft=strategy(game,variant);
    purchases+=Boolean(draft.perk);
    act(game,0,'trade',draft,rng);
    playBots(game,rng);
    const actions=emptyActions();
    const lead=game.posts.find(post=>!game.frozen[post.account]&&
      post.direction>0&&game.players[0].shares[post.symbol]>0);
    if(lead)actions[lead.account][0]=Math.min(10,game.players[0].gauge);
    act(game,0,'influence',{actions},rngFor(seed*13+round*1511));
    if(round<rounds)act(game,0,'next',{},rngFor(seed*31+round*12391));
  }
  const result=marketView(game,0);
  return {worth:result.own.worth,win:result.ranking[0].worth===result.own.worth,purchases,
    moves:game.history.flatMap(report=>report.changes).filter(n=>n!==0).map(Math.abs)};
}

for(const size of [1,4,10]){
  const report={};
  const seeds=Array.from({length:samples},(_,i)=>(i+1)*3977);
  const waits=seeds.map(seed=>match(seed,size,'none'));
  for(const variant of variants){
    const games=variant==='none'?waits:seeds.map(seed=>match(seed,size,variant));
    const moves=games.flatMap(game=>game.moves);
    const differences=games.map((game,i)=>game.worth-waits[i].worth);
    report[variant]={
      worth:rounded(mean(games.map(game=>game.worth))),
      winPercent:rounded(100*mean(games.map(game=>Number(game.win)))),
      purchaseCount:rounded(mean(games.map(game=>game.purchases))),
      differenceVsNoPerk:rounded(mean(differences)),
      beatBaselinePercent:rounded(100*mean(differences.map(n=>Number(n>0)))),
      flatPercent:rounded(100*(1-moves.length/(samples*rounds*stocks.length))),
      nonzeroMedian:percentile(moves,.5),nonzeroP95:percentile(moves,.95),peak:Math.max(...moves),
    };
  }
  console.log(JSON.stringify({samples,size,report}));
}

function plannedPerk(kind, activeAttack) {
  const rng=()=>.5;
  const game=createMarket(['나','상대 1','상대 2','상대 3'],rng);
  game.trusts[0]=activeAttack?88:54;
  game.influences[0]=20;
  game.broadcast={symbol:6,direction:1,impact:0};
  game.posts=accounts.map((_,i)=>({symbol:i===0?2:6,account:i,direction:1,impact:i===0?17:0,roll:.4}));
  game.players.forEach((_,i)=>{
    const orders=emptyOrders();
    if(i===0)orders[2]=8;
    const perk=i===0&&kind?{kind,account:0}:activeAttack&&i>0&&i<3?{kind:'boost',account:0}:null;
    act(game,i,'trade',{orders,perk},rng);
  });
  let draw=0;
  const reactions=()=>{const i=draw++;return i>=14&&i<=16?.1:.5;};
  game.players.forEach((_,i)=>{
    const actions=emptyActions();
    act(game,i,'influence',{actions},reactions);
  });
  return marketView(game,0).own.worth;
}
console.log(JSON.stringify({plannedPerks:{
  boostWithConcentratedExposure:plannedPerk('boost',false)-plannedPerk(null,false),
  freezeAgainstCoordinatedTrustBuys:plannedPerk('freeze',true)-plannedPerk(null,true),
}}));
