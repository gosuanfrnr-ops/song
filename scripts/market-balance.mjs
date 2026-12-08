import {
  accounts, stocks, createMarket, marketAction, marketView, playBots, emptyOrders, emptyActions, tradeQuote, totalRounds,
} from '../public/stock/engine.js';

const rounds = totalRounds;
const samples = Number(process.argv[2] || 300);
const variants = ['observe','support','suppress'];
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

function strategy(game) {
  const player=game.players[0];
  const posted=game.posts.filter(post=>post.direction>0).sort((a,b)=>b.impact-a.impact);
  const favoured=game.broadcast.direction>0?game.broadcast.symbol:posted[0]?.symbol??0;
  const orders=emptyOrders();
  player.shares.forEach((n,i)=>{if(i!==favoured&&(game.broadcast.symbol===i&&game.broadcast.direction<0))orders[i]=-n});
  const available=tradeQuote(player.cash,player.shares,game.prices,orders).cash;
  orders[favoured]+=Math.floor(available*.55/game.prices[favoured]);
  return orders;
}

function match(seed,size,variant) {
  const names=Array.from({length:size},(_,i)=>'Player '+i);
  const game=createMarket(names,rngFor(seed));
  let spent=0;
  for(let round=1;round<=rounds;round++){
    const rng=rngFor(seed+round*7919);
    playBots(game,rng);
    act(game,0,'trade',{orders:strategy(game)},rng);
    act(game,0,'endTrade',{},rng);
    playBots(game,rng);
    const actions=emptyActions();
    const direction=variant==='support'?1:-1;
    const lead=game.posts.find(post=>post.direction===direction&&game.players[0].shares[post.symbol]>0);
    if(variant!=='observe'&&lead){
      const points=Math.min(10,game.players[0].gauge);
      const offset=direction>0?0:4;
      actions[lead.account][offset]=2;
      actions[lead.account][offset+1]=2;
      spent+=points;
    }
    act(game,0,'influence',{actions},rngFor(seed*13+round*1511));
    if(game.phase==='tip'){playBots(game,rng);act(game,0,'readIntel',{source:'paper'},rng);act(game,0,'ackTip',{},rng)}
    else if(round<rounds)act(game,0,'next',{},rngFor(seed*31+round*12391));
  }
  const result=marketView(game,0);
  return {worth:result.own.worth,win:result.ranking[0].worth===result.own.worth,spent,
    moves:game.history.flatMap(report=>report.changes).filter(n=>n!==0).map(Math.abs)};
}

for(const size of [1,4,10]){
  const report={};
  const seeds=Array.from({length:samples},(_,i)=>(i+1)*3977);
  const waits=seeds.map(seed=>match(seed,size,'observe'));
  for(const variant of variants){
    const games=variant==='observe'?waits:seeds.map(seed=>match(seed,size,variant));
    const moves=games.flatMap(game=>game.moves);
    const differences=games.map((game,i)=>game.worth-waits[i].worth);
    report[variant]={
      worth:rounded(mean(games.map(game=>game.worth))),
      winPercent:rounded(100*mean(games.map(game=>Number(game.win)))),
      influenceSpent:rounded(mean(games.map(game=>game.spent))),
      differenceVsObservation:rounded(mean(differences)),
      beatBaselinePercent:rounded(100*mean(differences.map(n=>Number(n>0)))),
      flatPercent:rounded(100*(1-moves.length/(samples*rounds*stocks.length))),
      nonzeroMedian:percentile(moves,.5),nonzeroP95:percentile(moves,.95),peak:Math.max(...moves),
    };
  }
  console.log(JSON.stringify({samples,size,report}));
}

