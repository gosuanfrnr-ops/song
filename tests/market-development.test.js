import test from 'node:test';
import assert from 'node:assert/strict';
import {accounts, stocks, createMarket, emptyActions, emptyOrders, actionCost, marketAction, marketView} from '../public/stock/engine.js';
import {createBroadcast, publicBroadcast, specialProfile, strongThreshold, mediaBalance} from '../public/stock/market-media.js';
import {createTips, createIntel, intelLimit, tipCandidates} from '../public/stock/market-tips.js';

const steady=()=>.5;
const action=(game,name,data={},rng=steady)=>marketAction(game,0,{action:name,phase:game.phase,round:game.round,...data},rng);
const advance=(game,rng=steady)=>{
  if(game.phase==='tip')action(game,'readIntel',{source:'paper'},rng);
  action(game,game.phase==='tip'?'ackTip':'next',{},rng);
};
const muted=(game)=>{
  game.broadcast={symbol:null,title:'생활 소식',direction:0,impact:0};
  game.posts=accounts.map((_,account)=>({account,symbol:null,direction:0,impact:0,roll:.5}));
};
const settle=(game,actions=emptyActions())=>{
  action(game,'trade',{orders:emptyOrders()});
  finishTrading(game);
  action(game,'influence',{actions});
};
const finishTrading=game=>{
  action(game,'endTrade');
};

test('SNS bearish posts have identical price effects at zero and full trust when influence is the same',()=>{
  const game=createMarket(['Test'],steady);
  muted(game);
  game.posts[0]={account:0,symbol:0,direction:-1,impact:10};
  const play=(trust,influence)=>{
    const copy=structuredClone(game);
    copy.trusts[0]=trust;
    copy.influences[0]=influence;
    settle(copy);
    return copy.history[0].changes[0];
  };
  assert.equal(play(0,75),play(100,75));
  assert.ok(play(0,75)<0);
  assert.equal(play(0,20),0);
});

test('room size moderates coordinated spending and price swings while keeping a single action intact',()=>{
  const play=size=>{
    const game=createMarket(Array.from({length:size},(_,i)=>`Test ${i}`),steady);
    muted(game);
    game.influences[0]=60;
    game.influences[1]=60;
    game.posts[0]={account:0,symbol:0,direction:-1,impact:10};
    const submit=(i,action,data={})=>marketAction(game,i,{phase:game.phase,round:game.round,action,...data},()=>.01);
    for(let i=0;i<size;i++)submit(i,'trade',{orders:emptyOrders()});
    for(let i=0;i<size;i++)submit(i,'endTrade');
    for(let i=0;i<size;i++){
      const actions=emptyActions();
      actions[0][0]=i===0?1:0;
      actions[1][0]=i===0?1:2;
      actions[1][1]=2;
      submit(i,'influence',{actions});
    }
    assert.equal(game.influences[0],59);
    return {coordinated:game.influences[1],drop:Math.abs(game.history[0].changes[0])};
  };
  const [solo,small,full]=[1,4,10].map(play);
  assert.ok(full.coordinated<small.coordinated);
  assert.ok(solo.drop>small.drop&&small.drop>full.drop);
});

test('permanent influence cracks are queued once, reset next round, and redact old posts without repricing',()=>{
  const game=createMarket(['Test'],steady);
  game.round=4;
  game.lastSpecialRound=4;
  const owners=marketView(game,0).owners;
  game.influences[0]=99;
  game.influences[1]=1;
  game.history=Array.from({length:3},(_,i)=>({round:i+1,before:[...game.prices],prices:[...game.prices],
    posts:[{account:0,symbol:0,title:'숨길 첫글',caption:'삭제 전 본문',marketSignal:8},
      {account:1,symbol:1,title:'숨길 둘째글',marketSignal:-5}]}));
  muted(game);
  const votes=emptyActions();
  votes[0][1]=1;
  votes[1][5]=1;
  settle(game,votes);
  assert.equal(game.phase,'tip');
  assert.deepEqual(game.pendingCracks,{0:'upper',1:'lower'});
  assert.equal(game.history[0].posts[0].deleted,undefined);
  const marks=game.history.map(report=>report.prices.slice());
  advance(game,()=>.95);
  assert.deepEqual(game.pendingCracks,{});
  assert.equal(game.influences[0]+game.trusts[0],70);
  assert.equal(game.influences[1]+game.trusts[1],40);
  assert.deepEqual(marketView(game,0).owners,owners);
  assert.equal(game.posts[0].comments,undefined);
  assert.match(game.posts[0].caption,/말투/);
  assert.doesNotMatch(game.posts[0].caption,/판매|팔았다/);
  assert.match(game.posts[1].caption,/에스엠파이어|아모르블룸|후기|계정 공지|이야기/);
  assert.deepEqual(game.history.map(report=>report.prices),marks);
  for(const account of [0,1]){
    const deleted=marketView(game,0).history.flatMap(report=>report.posts.filter(post=>post.account===account&&post.deleted));
    assert.equal(deleted.length,3);
    assert.deepEqual(deleted,Array.from({length:3},()=>({account,deleted:true})));
  }
});

test('temporary overlays, 0% and 100% do not crack, and overlay and direct quotes do not stack',()=>{
  for(const [base,delta] of [[100,20],[0,-20]]){
    const game=createMarket(['Test'],steady);
    game.influences[0]=base;
    game.lastSpecialRound=1;
    muted(game);
    const before=game.prices.slice();
    game.broadcast={symbol:0,title:'특집',direction:1,impact:90,media:{name:'CYC',kind:'news',influence:50},
      cause:{account:0,sign:Math.sign(delta),delta}};
    settle(game);
    assert.deepEqual(game.prices,before);
    assert.deepEqual(game.pendingCracks,{});
    assert.equal(game.influences[0],base);
    assert.equal(marketView(game,0).broadcast.cause.delta,undefined);
    advance(game);
    assert.equal(game.broadcast.cause,undefined);
  }
  const base=createMarket(['Test'],steady);
  muted(base);
  base.influences[0]=20;
  base.trusts[0]=100;
  base.posts[0]={account:0,symbol:0,direction:1,impact:10,roll:.5};
  const withOverlay=structuredClone(base);
  withOverlay.broadcast={...withOverlay.broadcast,media:{name:'CYC',kind:'news',influence:50},cause:{account:0,sign:1,delta:20}};
  for(const game of [base,withOverlay]){
    action(game,'trade',{orders:emptyOrders()});
    finishTrading(game);
    action(game,'influence',{actions:emptyActions()},()=>.3);
  }
  assert.equal(base.influences[0],withOverlay.influences[0]);
  assert.equal(base.trusts[0],withOverlay.trusts[0]);
  assert.ok(withOverlay.prices[0]>base.prices[0]);
});

test('exposure trends follow credibility, only accumulated directional change qualifies for TV, and exposure resets momentum',()=>{
  assert.ok(specialProfile(80)[0].weight>specialProfile(20)[0].weight);
  assert.ok(specialProfile(80)[1].weight<specialProfile(20)[1].weight);
  const badShare=trust=>{
    const [good,bad]=specialProfile(trust);
    return bad.weight/(good.weight+bad.weight);
  };
  assert.ok(badShare(50)>.18&&badShare(50)<.20);
  assert.ok(badShare(30)>badShare(50)&&badShare(50)>badShare(70));
  assert.ok(strongThreshold(80,1)<strongThreshold(20,1));
  assert.ok(strongThreshold(80,-1)>strongThreshold(20,-1));
  const ordinary={symbol:0,body:'기업 공시',direction:1,impact:10};
  const forecast=(trust,momentum,draw)=>{
    const game=createMarket(['Test'],steady);
    game.round=6;
    game.trusts[0]=trust;
    game.trustMomentum[0]=momentum;
    game.lastExposure=[-99,6,6,6,6,6];
    let calls=0;
    const result=createBroadcast(game,ordinary,stocks,()=>calls++===1?draw:0);
    assert.ok(result.cause);
    assert.equal(game.trusts[0],trust);
    assert.equal(game.trustMomentum[0],0);
    assert.equal(game.lastExposure[0],6);
    game.round=7;
    assert.equal(createBroadcast(game,ordinary,stocks,()=>0).cause,undefined);
    game.round=6+mediaBalance.targetCooldown;
    assert.equal(createBroadcast(game,ordinary,stocks,()=>.999).cause,undefined);
    return result;
  };
  assert.equal(forecast(85,0,0).media.kind,'creator');
  assert.equal(forecast(85,20,0).media.kind,'news');
  const recap=forecast(8,0,.95);
  assert.equal(recap.media.kind,'recap');
  assert.match(recap.title,/^\[폭로\].*(환불|협찬|부계정)/);
  assert.match(recap.caption,/판매글|게시본|인증 글/);
  assert.equal(forecast(8,-21,.95).media.kind,'news');
});

test('replay uses the original signal and comments only on real contributors that survive deletion',()=>{
  const game=createMarket(['Test'],steady);
  game.round=2;
  game.history=[{round:1,posts:[{account:0,symbol:0,marketSignal:-10,title:'매도 의견'},
    {account:1,deleted:true},{account:2,symbol:2,marketSignal:0,title:'반응 없던 글'}]}];
  muted(game);
  const votes=emptyActions();
  for(const account of [0,1,2])votes[account][1]=1;
  assert.equal(actionCost(votes),9);
  settle(game,votes);
  assert.ok(game.history[1].changes[0]<0);
  assert.equal(game.history[1].changes[1],0);
  assert.equal(game.history[1].changes[2],0);
  const [bearish,deleted,inactive]=marketView(game,0).history[0].posts;
  assert.equal(bearish.comments[0].trend,1);
  assert.match(bearish.comments[0].text,/매도 의견.*하락/);
  assert.equal(deleted.comments,undefined);
  assert.equal(inactive.comments,undefined);
});

test('private tip packets use the same post-action trust with equal structure and distinct claims',()=>{
  const game=createMarket(['Test'],steady);
  const names=game.owners.map(owner=>owner.handle);
  const values=[18,18,39,51,71,85], previous=[22,18,29,65,80,73];
  const previousRecord={trustSnapshot:previous};
  const first=createTips(values,[],names,steady,10);
  const next=createTips(values,[previousRecord,first],names,steady,10);
  assert.ok(first.tipPackets.every(({tips})=>tips.length===3&&!tips.some(tip=>tip.includes('지난 정산'))));
  assert.equal(new Set(next.tipPackets.map(({keys})=>keys.slice().sort().join('|'))).size,10);
  const matches=new Map(tipCandidates(values,first.trustSnapshot,names).map(item=>[item.text,item]));
  for(const {tips} of next.tipPackets){
    const items=tips.map(tip=>matches.get(tip));
    assert.ok(items.every(Boolean));
    assert.equal(items[0].family,'range');
    assert.deepEqual(items.map(item=>item.ids.length),[1,2,1]);
    assert.equal(new Set(items.flatMap(item=>item.ids)).size,4);
    assert.ok(tips.every(tip=>!tip.includes('정확히')));
  }
  const ties=createTips(accounts.map(()=>0),[],names,steady,10);
  assert.equal(new Set(ties.tipPackets.map(({keys})=>keys.slice().sort().join('|'))).size,10);
  assert.ok(ties.tipPackets.every(({tips})=>tips.length===3&&tips.every(tip=>/차이|범위/.test(tip))));

  for(const count of [1,3,4,6,7,10]){
    const intel=createIntel(2,values,[previousRecord],names,count,steady);
    assert.equal(intel.tipPackets.length,3);
    assert.ok(intel.tipPackets.every(packet=>packet.tips.length===intelLimit(count)));
  }

  muted(game);
  const actions=emptyActions(); actions[0][3]=1; actions[1][6]=1;
  const before=game.trusts.slice();
  settle(game,actions);
  assert.equal(game.history[0].trustSnapshot[0],before[0]+3);
  assert.equal(game.history[0].trustSnapshot[1],before[1]-2);
  const {tipPackets}=game.history[0].intel;
  assert.ok(tipPackets.flatMap(packet=>packet.tips).every(t=>tipCandidates(game.trusts,undefined,names).some(c=>c.text===t)));
  assert.equal(marketView(game,0).history[0].trustSnapshot,undefined);
  assert.equal(marketView(game,0).history[0].tipPackets,undefined);
  assert.equal(marketView(game,0).history[0].intel,undefined);
  action(game,'readIntel',{source:'paper'});
  assert.deepEqual(marketView(game,0).history[0].intel.tips,tipPackets[0].tips);
});

test('average cost uses additions and proportional remaining cost after sales',()=>{
  const game=createMarket(['Test'],steady);
  const trade=units=>{
    muted(game);
    const orders=emptyOrders(); orders[0]=units;
    action(game,'trade',{orders});
    finishTrading(game);
    action(game,'influence',{actions:emptyActions()});
    advance(game);
  };
  trade(2);
  game.prices[0]=150_000;
  trade(2);
  assert.equal(marketView(game,0).own.basis[0],580_000);
  trade(-1);
  assert.equal(marketView(game,0).own.basis[0],435_000);
  assert.equal(marketView(game,0).own.shares[0],3);
});

test('a player may buy and sell in multiple submissions before ending trading, and retries cannot fill twice',()=>{
  const game=createMarket(['A','B'],steady);
  const buy=emptyOrders(); buy[0]=2;
  action(game,'trade',{orders:buy,tradeRevision:0});
  assert.equal(game.phase,'trade');
  assert.equal(marketView(game,0).own.tradeRevision,1);
  assert.throws(()=>action(game,'trade',{orders:buy,tradeRevision:0}),/갱신/);
  assert.equal(game.players[0].shares[0],2);
  const swap=emptyOrders(); swap[0]=-1; swap[1]=2;
  action(game,'trade',{orders:swap,tradeRevision:1});
  const own=marketView(game,0).own;
  assert.deepEqual(own.shares.slice(0,2),[1,2]);
  assert.deepEqual(own.tradeFills.buy.slice(0,2),[2,2]);
  assert.deepEqual(own.tradeFills.sell.slice(0,2),[1,0]);
  assert.equal(marketView(game,1).own.tradeFills,undefined);
  assert.throws(()=>action(game,'endTrade',{tradeRevision:1}),/갱신/);
  action(game,'endTrade',{tradeRevision:2});
  assert.throws(()=>action(game,'trade',{orders:buy,tradeRevision:2}),/종료/);
  assert.equal(game.phase,'trade');
  marketAction(game,1,{action:'endTrade',round:1,phase:'trade',tradeRevision:0},steady);
  assert.equal(game.phase,'action');
});

test('stock videos use positive creator coverage and negative recaps without revealing a direction badge',()=>{
  for(const direction of [1,-1]){
    const game=createMarket(['Test'],steady);
    const story={symbol:0,body:'기업 소식',direction,impact:12};
    const video=createBroadcast(game,story,stocks,()=>.99);
    const published=publicBroadcast(video);
    assert.equal(published.kind,direction>0?'creator':'recap');
    assert.equal(video.direction,direction);
    assert.equal(published.stockTrend,undefined);
    assert.equal(published.cause,undefined);
    assert.doesNotMatch(published.title,/호재|악재/);
    assert.match(published.title,direction>0?/칭찬|추천|보람/:/논란|불만|문제/);
    const news=createBroadcast(game,story,stocks,()=>.10);
    assert.equal(news.media.kind,'news');
    assert.equal(news.direction,direction);
  }
});
