import test from 'node:test';
import assert from 'node:assert/strict';
import {accounts, stocks, createMarket, emptyActions, emptyOrders, actionCost, marketAction, marketView} from '../public/stock/engine.js';
import {createBroadcast, specialProfile, strongThreshold, mediaBalance} from '../public/stock/market-media.js';
import {createTips, tipCandidates} from '../public/stock/market-tips.js';

const steady=()=>.5;
const action=(game,name,data={},rng=steady)=>marketAction(game,0,{action:name,phase:game.phase,round:game.round,...data},rng);
const muted=(game)=>{
  game.broadcast={symbol:null,title:'생활 소식',direction:0,impact:0};
  game.posts=accounts.map((_,account)=>({account,symbol:null,direction:0,impact:0,roll:.5}));
};
const settle=(game,actions=emptyActions())=>{
  action(game,'trade',{orders:emptyOrders()});
  action(game,'influence',{actions});
};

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
  action(game,'next',{},()=>.95);
  assert.deepEqual(game.pendingCracks,{});
  assert.equal(game.influences[0]+game.trusts[0],70);
  assert.equal(game.influences[1]+game.trusts[1],40);
  assert.deepEqual(marketView(game,0).owners,owners);
  assert.ok(game.posts[0].comments.some(comment=>/말투|계정 넘겼나|주인/.test(comment.text)));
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
    action(game,'next',{},steady);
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
    action(game,'influence',{actions:emptyActions()},()=>.3);
  }
  assert.equal(base.influences[0],withOverlay.influences[0]);
  assert.equal(base.trusts[0],withOverlay.trusts[0]);
  assert.ok(withOverlay.prices[0]>base.prices[0]);
});

test('exposure trends follow credibility, only accumulated directional change qualifies for TV, and exposure resets momentum',()=>{
  assert.ok(specialProfile(80)[0].weight>specialProfile(20)[0].weight);
  assert.ok(specialProfile(80)[1].weight<specialProfile(20)[1].weight);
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

test('anonymous tips are drawn from post-action trust, avoid two clues on one account and handle ties',()=>{
  const game=createMarket(['Test'],steady);
  const names=game.owners.map(owner=>owner.handle);
  const values=[18,18,39,51,71,85], previous=[22,18,29,65,80,73];
  const previousRecord={trustSnapshot:previous};
  const first=createTips(values,[],names,steady);
  const next=createTips(values,[previousRecord,first],names,steady);
  assert.equal(first.tips.length,3);
  assert.equal(next.tips.length,3);
  assert.ok(first.tips.every(tip=>!tip.includes('지난 정산')));
  const matches=new Map(tipCandidates(values,first.trustSnapshot,names).map(item=>[item.text,item]));
  const seen=new Set();
  for(const tip of next.tips){
    const item=matches.get(tip);
    assert.ok(item);
    assert.ok(!item.ids.some(id=>seen.has(id)));
    item.ids.forEach(id=>seen.add(id));
    assert.doesNotMatch(tip,/정확히/);
  }
  const ties=createTips(accounts.map(()=>0),[],names,steady);
  assert.equal(ties.tips.length,3);
  assert.ok(ties.tips.every(tip=>/차이|범위/.test(tip)));

  muted(game);
  const actions=emptyActions(); actions[0][3]=1; actions[1][6]=1;
  const before=game.trusts.slice();
  settle(game,actions);
  assert.equal(game.history[0].trustSnapshot[0],before[0]+3);
  assert.equal(game.history[0].trustSnapshot[1],before[1]-2);
  assert.equal(marketView(game,0).history[0].trustSnapshot,undefined);
  assert.deepEqual(marketView(game,0).history[0].tips,marketView(game,0).history[0].tips);
});

test('average cost uses additions and proportional remaining cost after sales',()=>{
  const game=createMarket(['Test'],steady);
  const trade=units=>{
    muted(game);
    const orders=emptyOrders(); orders[0]=units;
    action(game,'trade',{orders});
    action(game,'influence',{actions:emptyActions()});
    action(game,'next');
  };
  trade(2);
  game.prices[0]=150_000;
  trade(2);
  assert.equal(marketView(game,0).own.basis[0],580_000);
  trade(-1);
  assert.equal(marketView(game,0).own.basis[0],435_000);
  assert.equal(marketView(game,0).own.shares[0],3);
});
