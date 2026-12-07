import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import worker,{GameRoom} from '../src/index.js';
import * as market from '../public/stock/engine.js';
import {editorial,neutralEditorial} from '../public/stock/editorial.js';
import {postReplies} from '../public/stock/replies.js';

const {accounts,stocks,createMarket,changeTrust,emptyOrders,emptyActions,marketAction,marketView,playBots,marketReaction,totalRounds,priceMoveLimit}=market;
const step=(game,i,action,data={},rng)=>marketAction(game,i,{action,...data,round:game.round,phase:game.phase},rng);
function finishTrading(game,rng){
  game.players.forEach((player,i)=>{if(!player.tradeDone)step(game,i,'endTrade',{},rng);});
  game.players.forEach((_,i)=>step(game,i,'readIntel',{source:'paper'},rng));
}
const seed=()=>{
  let state=5617;
  return ()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
};

test('market has independent stocks and audience reactions are based on influence',()=>{
  assert.equal(stocks.length,7);
  assert.equal(accounts.length,6);
  assert.equal(changeTrust(99,2),100);
  assert.equal(changeTrust(99,1),100);
  assert.equal(changeTrust(2,-20),0);
  const rng=()=>.5,game=createMarket(['나'],rng);
  assert.ok(stocks.some(stock=>stock.name==='아모르블룸'));
  assert.ok(!stocks.some(stock=>stock.name==='마이크로소프톤'));
  const rolls=[.01,.5,.5,.5,.04,.8];
  assert.equal(marketReaction(5,10,()=>rolls.shift()),10.8);
  assert.equal(marketReaction(5,10,rng),0);
  game.broadcastInfluence=5;
  game.broadcast={symbol:0,direction:1,impact:10};
  game.posts=accounts.map((_,i)=>({symbol:0,account:i,direction:1,impact:0,roll:.5}));
  const before=game.prices.slice();
  step(game,0,'trade',{orders:emptyOrders()},rng);
  finishTrading(game,rng);
  let draw=0;
  step(game,0,'influence',{actions:emptyActions()},()=>draw++===12?.01:.5);
  assert.equal(game.prices[0],146_100);
  assert.deepEqual(game.prices.slice(1),before.slice(1));
});

test('cash, removal of trust orders, independent influence and round budgets are validated',()=>{
  const rng=()=>.5,game=createMarket(['A','B'],()=>.08);
  game.trusts[0]=51;
  game.influences=accounts.map(()=>40);
  game.trusts[1]=99;
  assert.throws(()=>step(game,0,'trade',{orders:[8,0,0,0,0,0,0]},rng),/잔액/);
  assert.equal(game.players[0].cash,1_000_000);
  const orders=emptyOrders();
  orders[0]=2;
  assert.throws(()=>step(game,0,'trade',{orders,perk:{kind:'freeze',account:0}},rng),/주식 주문만/);
  assert.throws(()=>step(game,0,'trade',{orders,perk:{kind:'boost',account:1}},rng),/주식 주문만/);
  step(game,0,'trade',{orders},rng);
  step(game,1,'trade',{orders:emptyOrders()},rng);
  assert.equal(game.players[0].cash,720_000);
  assert.equal(marketView(game,0).frozen,undefined);
  assert.equal(game.phase,'trade');
  assert.equal(marketView(game,0).own.tradeCommitted,true);
  assert.equal(marketView(game,0).players[0].ready,false);
  finishTrading(game,rng);
  const actions=emptyActions();
  actions[0][0]=1;
  actions[1][1]=1;
  actions[2][5]=1;
  step(game,0,'influence',{actions},rng);
  step(game,1,'influence',{actions:emptyActions()},rng);
  assert.equal(game.trusts[0],51);
  assert.equal(game.trusts[1],99);
  assert.deepEqual(game.influences.slice(0,3),[42,43,37]);
  step(game,0,'next',{},rng);
  assert.equal(game.players[0].gauge,10);
  assert.equal(game.players[1].gauge,10);
});

test('platform-specific stories rotate before repeating within a stock and channel',()=>{
  const sns=editorial.flatMap(({news,...social})=>Object.values(social).flat());
  assert.equal(sns.length,336);
  assert.equal(new Set(sns.map(({body})=>body)).size,336);
  assert.equal(new Set(sns.map(({title})=>title)).size,336);
  assert.ok(sns.every(({title,body,variant})=>title&&body&&(variant===null||[0,1,2].includes(variant))));
  assert.equal(editorial.flatMap(stock=>stock.news).length,42);
  assert.equal(Object.values(neutralEditorial).flat().length,42);
  assert.match(editorial[0].insta[0].title,/그래픽카드/);
  const {news,...samsung}=editorial[2];
  const samsungPosts=Object.values(samsung).flat().map(({title,body})=>`${title} ${body}`);
  assert.equal(samsungPosts.filter(post=>post.includes('세탁기')).length,1);
  assert.ok(['폴더블','SSD','워치','이어폰','TV','결제앱'].every(word=>samsungPosts.some(post=>post.includes(word))));
  const rng=()=>.08,game=createMarket(['A'],rng);
  const captions=accounts.map(()=>new Set());
  const headlines=new Set();
  for(let i=1;i<=6;i++){
    headlines.add(game.broadcast.title);
    game.posts.forEach((post,j)=>captions[j].add(post.caption));
    step(game,0,'trade',{orders:emptyOrders()},rng);
    finishTrading(game,rng);
    step(game,0,'influence',{actions:emptyActions()},rng);
    step(game,0,'next',{},rng);
  }
  assert.ok(headlines.size>=3);
  assert.ok(captions.every(list=>list.size>=3));
});

test('seven media slots cover distinct stocks and balance sentiment, with unrelated SGJ and SNS posts',()=>{
  const rng=seed(),seen=accounts.map(()=>new Set());
  let idleNews=0,idlePosts=0,goodAccounts=0,badAccounts=0,stockPosts=0;
  const samples=1500;
  for(let sample=0;sample<samples;sample++){
    const game=createMarket(['A'],rng);
    assert.equal(game.broadcast.cause,undefined);
    assert.ok(game.posts.every(post=>!post.accountTrend));
    step(game,0,'trade',{orders:emptyOrders()},rng);
    finishTrading(game,rng);
    step(game,0,'influence',{actions:emptyActions()},rng);
    game.pendingCracks={};
    step(game,0,'next',{},rng);
    const stories=[game.broadcast,...game.posts];
    assert.equal(game.posts.length,accounts.length);
    assert.equal(game.accountEvents,undefined);
    const positive=stories.filter(post=>post.direction===1).length;
    const negative=stories.filter(post=>post.direction===-1).length;
    const neutral=stories.filter(post=>post.symbol===null);
    const subjects=stories.filter(post=>post.symbol!==null).map(post=>post.symbol);
    assert.equal(new Set(subjects).size,subjects.length);
    assert.ok(Math.abs(positive-negative)<=1);
    assert.ok(game.posts.filter(post=>post.symbol===null).length<=2);
    assert.ok(neutral.every(post=>post.impact===0));
    idleNews+=Number(game.broadcast.symbol===null);
    idlePosts+=game.posts.filter(post=>post.symbol===null&&!post.accountTrend).length;
    goodAccounts+=game.posts.filter(post=>post.accountTrend===1).length;
    badAccounts+=game.posts.filter(post=>post.accountTrend===-1).length;
    stockPosts+=game.posts.filter(post=>post.symbol!==null).length;
    for(const post of game.posts.filter(post=>post.accountTrend)){
      assert.equal(post.symbol,null);
      assert.equal(Math.sign(post.accountDelta),post.accountTrend);
      assert.ok(Math.abs(post.accountDelta)<=20);
    }
    game.posts.forEach((post,i)=>{if(post.symbol!==null)seen[i].add(post.symbol)});
  }
  assert.ok(idleNews>0&&idlePosts>0);
  assert.ok(goodAccounts>0&&badAccounts>0);
  const total=samples*accounts.length;
  for(const [count,rate] of [[stockPosts,.75],[idlePosts,.05],[goodAccounts,.1],[badAccounts,.1]]){
    assert.ok(Math.abs(count/total-rate)<.02);
  }
  assert.ok(seen.every(pool=>pool.size===stocks.length));
});

test('off-topic stories and their reactions never enter the price calculation',()=>{
  const rng=()=>.001,game=createMarket(['Me'],rng),before=game.prices.slice();
  game.broadcast={symbol:null,direction:0,impact:0,title:'쪽빛시 고라니 출몰'};
  game.posts=accounts.map((_,account)=>({symbol:null,account,direction:0,impact:0,roll:.001,artVariant:0}));
  step(game,0,'trade',{orders:emptyOrders()},rng);
  finishTrading(game,rng);
  const actions=emptyActions();actions[5][0]=5;
  step(game,0,'influence',{actions},rng);
  assert.deepEqual(game.prices,before);
  assert.equal(marketView(game,0).history[0].posts[5].reactions.compliments,5);
  assert.equal(marketView(game,0).posts[5].art.tone,'idle');
});

test('player actions and account events resurface up to three random stock posts with age decay',()=>{
  const rng=()=>.5,game=createMarket(['Me'],rng);
  game.round=6;
  game.influences[1]=90;
  game.influences[2]=40;
  game.history=[0,1,2,3,null].map((symbol,i)=>({round:i+1,
    posts:[{account:1,symbol},{account:2,symbol:i===4?4:null},{account:3,symbol:i===3?6:null}],
    accountEvents:[{account:1,symbol:5}],
  }));
  game.broadcast={symbol:null,direction:0,impact:0};
  game.posts=accounts.map((_,account)=>({symbol:5,account,direction:1,impact:0,roll:.5}));
  game.posts[1]={...game.posts[1],symbol:null,direction:0,title:'파워블로그 수상',accountTrend:1,accountDelta:20};
  game.accountEvents=[{account:2,title:'정정 타래',caption:'정정문을 올렸다',delta:-20}];
  assert.deepEqual(marketView(game,0).accountEvents.map(Object.keys),[['account','title','caption']]);
  assert.equal(marketView(game,0).posts[1].accountDelta,undefined);
  const before=[...game.prices];
  step(game,0,'trade',{orders:emptyOrders()},rng);
  finishTrading(game,rng);
  const actions=emptyActions();
  actions[1][1]=1;
  actions[3][5]=1;
  step(game,0,'influence',{actions},rng);
  const result=marketView(game,0);
  assert.equal(result.influenceReveal.social[1],113);
  assert.equal(game.pendingCracks[1],'upper');
  assert.equal(result.influenceReveal.social[2],20);
  assert.equal(result.prices[5],before[5]);
  const {changes,replays}=result.history.at(-1);
  assert.equal(changes[2],0);
  assert.ok(changes[3]>changes[1]&&changes[1]>changes[0]&&changes[0]>0);
  assert.equal(result.history.at(-1).changes[4],-4.3);
  assert.equal(changes[6],-.5);
  assert.deepEqual(replays.map(({account,trend,posts})=>[account,trend,posts.map(post=>post.symbol)]),
    [[1,1,[0,3,1]],[2,-1,[4]],[3,-1,[6]]]);
  assert.ok(result.history.at(-1).accountEvents.every(event=>!Object.hasOwn(event,'delta')));
  assert.equal(result.history.at(-1).posts[1].accountTrend,1);
  assert.equal(result.history.at(-1).posts[1].accountDelta,undefined);
});

test('legacy prices, cash and previous closing prices scale once without changing the holdings',()=>{
  const rng=()=>.5,game=createMarket(['Me'],rng);
  delete game.priceScale;
  game.prices=game.prices.map(price=>price/1000);
  game.players[0].cash=720;
  game.players[0].shares[0]=2;
  game.history=[{round:1,prices:[...game.prices],before:[...game.prices],changes:emptyOrders()}];
  const results=marketView(game,0);
  assert.equal(results.own.cash,720_000);
  assert.equal(results.own.worth,1_000_000);
  assert.equal(results.history[0].before[0],140_000);
  assert.equal(results.history[0].prices[0],140_000);
  assert.deepEqual(marketView(game,0),results);
  step(game,0,'trade',{orders:[-1,0,0,0,0,0,0]},rng);
  assert.equal(game.players[0].cash,860_000);
});

test('a match in progress with four feeds can finish its action phase and pick up the two new forums',()=>{
  const rng=seed(),game=createMarket(['A','B'],rng);
  game.posts=game.posts.slice(0,4);
  game.trusts=game.trusts.slice(0,4);
  game.influences=game.influences.slice(0,4);
  game.owners=game.owners.slice(0,4);
  step(game,0,'trade',{orders:emptyOrders()},rng);
  step(game,1,'trade',{orders:emptyOrders()},rng);
  finishTrading(game,rng);
  step(game,0,'influence',{actions:emptyActions().slice(0,4)},rng);
  step(game,1,'influence',{actions:emptyActions()},rng);
  assert.equal(marketView(game,0).history[0].posts.length,4);
  step(game,0,'next',{},rng);
  assert.equal(marketView(game,0).posts.length,6);
  assert.equal(marketView(game,0).owners.length,6);
});

test('settled posts keep aggregated reactions and fictional comments in each platform voice',()=>{
  const rng=()=>.5,game=createMarket(['A','B'],rng);
  for(let i=0;i<2;i++)step(game,i,'trade',{orders:emptyOrders()},rng);
  finishTrading(game,rng);
  const one=emptyActions(),two=emptyActions();
  one[3]=[2,1,1,1];two[3]=[1,1,0,1,0,1];
  step(game,0,'influence',{actions:one},rng);
  assert.equal(marketView(game,1).posts[3].reactions,undefined);
  step(game,1,'influence',{actions:two},rng);
  const report=marketView(game,1).history.at(-1).posts[3];
  assert.deepEqual(report.reactions,{compliments:1,likes:3,reposts:1,insults:2,rumors:1,reports:1,praise:0,dislikes:0,negative:0});
  const replies=postReplies(3,1,report.symbol,report.reactions);
  assert.ok(replies.some(reply=>reply.kind==='rumors'));
  assert.ok(replies.some(reply=>reply.kind==='insults'));
  assert.ok(replies.some(reply=>reply.kind==='compliments'));
  assert.equal(replies.reduce((sum,reply)=>sum+reply.copies,0),4);
});

test('all six reply styles have varied archive comments, with separate off-topic references',()=>{
  const reactions={insults:19,rumors:23},all=new Set();
  for(let account=0;account<accounts.length;account++){
    const market=postReplies(account,4,2,reactions);
    const idle=postReplies(account,4,null,reactions);
    assert.ok(new Set(market.map(reply=>reply.text)).size>=24);
    assert.ok(new Set(idle.map(reply=>reply.text)).size>=8);
    assert.equal(market[0].kind,'insults');
    assert.equal(market[1].kind,'rumors');
    for(const replies of [market,idle]){
      replies.forEach(reply=>all.add(reply.text));
      for(const [kind,count] of Object.entries(reactions))
        assert.equal(replies.filter(reply=>reply.kind===kind).reduce((sum,reply)=>sum+reply.copies,0),count);
    }
    const sparse={insults:1,rumors:1};
    assert.deepEqual(postReplies(account,1,0,sparse),postReplies(account,1,0,sparse));
    assert.equal(new Set(Array.from({length:12},(_,i)=>postReplies(account,i+1,0,sparse)[0].text)).size,12);
  }
  assert.ok(all.size>=180);
  const rumors=postReplies(5,3,null,{rumors:15}).map(reply=>reply.text).join(' ');
  assert.match(rumors,/학창 시절/);
  assert.match(rumors,/선입금/);
  assert.match(rumors,/팔로워/);
});

test('a match keeps its sampled broadcasters and owners, with other seeds picking another cast',()=>{
  const one=createMarket(['A'],()=>.01),other=createMarket(['A'],()=>.99);
  const initial=marketView(one,0);
  assert.deepEqual(one.outletInfluences,[15,15]);
  assert.deepEqual(other.outletInfluences,[50,50]);
  assert.notDeepEqual(initial.owners,marketView(other,0).owners);
  assert.deepEqual(one.influences,accounts.map(()=>1));
  assert.deepEqual(other.influences,accounts.map(()=>49));
  const mixed=createMarket(['A'],seed());
  assert.ok(mixed.influences.every((value,i)=>mixed.trusts[i]+value===50));
  assert.ok(new Set(mixed.influences).size>1);
  assert.equal(initial.influenceReveal,null);
  step(one,0,'trade',{orders:emptyOrders()},()=>.5);
  finishTrading(one,()=>.5);
  step(one,0,'influence',{actions:emptyActions()},()=>.5);
  step(one,0,'next',{},()=>.99);
  assert.deepEqual(one.outletInfluences,[15,15]);
  assert.equal(marketView(one,0).broadcast.influence,undefined);
  assert.deepEqual(marketView(one,0).owners,initial.owners);
});

test('solo and bot practice complete all twelve rounds with 1 through 10 seats',()=>{
  for(let size=1;size<=10;size++){
    const rng=seed();
    const game=createMarket(Array.from({length:size},(_,i)=>'Player '+i),rng);
    for(let r=1;r<=totalRounds;r++){
      playBots(game,rng);
      step(game,0,'trade',{orders:emptyOrders()},rng);
      playBots(game,rng);
      step(game,0,'endTrade',{},rng);
      playBots(game,rng);
      step(game,0,'readIntel',{source:'chat'},rng);
      playBots(game,rng);
      step(game,0,'influence',{actions:emptyActions()},rng);
      assert.equal(game.history.length,r);
      if(r<totalRounds)step(game,0,'next',{},rng);
    }
    const result=marketView(game,0);
    assert.equal(result.ranking.length,size);
    assert.equal(result.own.gauge,0);
    assert.ok(result.ranking.every((p,i)=>i===0||p.worth<=result.ranking[i-1].worth));
  }
});

test('old unspent gauges are capped and actions over 10 points cannot be submitted',()=>{
  const game=createMarket(['A'],()=>.5);
  game.round=12;
  game.players[0].gauge=120;
  step(game,0,'trade',{orders:emptyOrders()},()=>.5);
  finishTrading(game,()=>.5);
  assert.equal(marketView(game,0).own.gauge,10);
  const actions=emptyActions(); actions[0][1]=3;actions[0][0]=1;
  assert.throws(()=>step(game,0,'influence',{actions},()=>.5),/영향력 게이지가 부족/);
  actions[0][0]=0;
  step(game,0,'influence',{actions},()=>.5);
  assert.equal(game.phase,'end');
  assert.equal(marketView(game,0).own.gauge,0);
});

function apiFixture(){
  const rooms=new Map();
  const env={ROOMS:{
    idFromName:id=>id,
    get(id){
      if(!rooms.has(id)){
        const data=new Map();
        rooms.set(id,new GameRoom({storage:{
          get:async key=>structuredClone(data.get(key)),
          put:async(key,value)=>data.set(key,structuredClone(value)),
        },getWebSockets:()=>[]}));
      }
      return rooms.get(id);
    },
  }};
  return async(path,{key,input,status=200}={})=>{
    const res=await worker.fetch(new Request('https://game.test'+path,{
      method:input?'POST':'GET',headers:key?{'x-room-key':key}:{},body:input?JSON.stringify(input):undefined,
    }),env);
    const data=await res.json();
    assert.equal(res.status,status,data.error);
    return data;
  };
}

for(const size of [1,10])test(`online market runs 12 rounds for ${size} seat(s) with time-limited influence reveals`,async()=>{
  const api=apiFixture(),host=await api('/api/market/create',{input:{name:'Host',size},status:201});
  const path='/api/market/room/'+host.code;
  const view=key=>api(path+'/state',{key});
  const lobby=await view(host.key);
  assert.equal(lobby.phase,'lobby');
  await api(path+'/state',{status:403});
  const keys=[host.key];
  if(size>1)await api(path+'/action',{key:host.key,input:{action:'start'},status:409});
  for(let i=1;i<size;i++){
    const person=await api(path+'/join',{input:{name:'Friend '+i,invite:lobby.invite}});
    keys.push(person.key);
    assert.equal((await view(person.key)).invite,undefined);
  }
  const go=(key,action,round,phase,data={})=>api(path+'/action',{key,input:{action,round,phase,...data}});
  const started=await go(host.key,'start');
  assert.equal(started.phase,'trade');
  for(let round=1;round<=totalRounds;round++){
    const published=await view(keys.at(-1));
    assert.equal(published.round,round);
    assert.equal(published.trusts,undefined);
    assert.equal(published.broadcast.trust,100);
    assert.equal(published.broadcast.influence,undefined);
    if(published.broadcast.cause)assert.deepEqual(Object.keys(published.broadcast.cause).sort(),['account','sign']);
    assert.equal(published.influences,undefined);
    assert.equal(published.total,12);
    const expected=round===4?3:round===10?9:null;
    if(expected===null)assert.equal(published.influenceReveal,null);
    else{
      assert.equal(published.influenceReveal.round,expected);
      assert.equal(published.influenceReveal.social.length,6);
      assert.ok(published.influenceReveal.sgj>=15&&published.influenceReveal.sgj<=50);
    }
    assert.deepEqual(published.owners,started.owners);
    for(const post of published.posts){
      assert.equal(post.accountDelta,undefined);
      assert.equal(post.marketSignal,undefined);
      if(post.accountTrend)assert.equal(post.symbol,null);
      assert.ok(['upbeat','downbeat','idle'].includes(post.art.tone));
      assert.equal(post.symbol===null,post.art.tone==='idle');
      assert.ok(post.art.variant>=0&&post.art.variant<3);
    }
    for(const p of published.players)assert.deepEqual(Object.keys(p).sort(),['i','name','ready','watch']);
    await go(host.key,'watch',round,'trade',{symbol:2});
    assert.equal((await view(keys.at(-1))).players[0].watch,2);
    await Promise.all(keys.map(key=>go(key,'trade',round,'trade',{orders:emptyOrders()})));
    assert.equal((await view(host.key)).phase,'trade');
    await Promise.all(keys.map(key=>go(key,'endTrade',round,'trade')));
    const choosing=await view(host.key);
    assert.equal(choosing.phase,'intel');
    assert.equal(choosing.intel.tips,undefined);
    assert.equal(choosing.intel.tipPackets,undefined);
    const sources=keys.map((_,i)=>['paper','chat','forum'][i%3]);
    const selections=await Promise.all(keys.map((key,i)=>go(key,'readIntel',round,'intel',{source:sources[i]})));
    assert.ok(selections.every((selection,i)=>selection.intel.source===sources[i]&&selection.intel.tips.length===(size>=7?1:3)));
    if(size>=7){
      assert.deepEqual(selections[0].intel.tips,selections[3].intel.tips);
      assert.equal(new Set(selections.slice(0,3).map(selection=>selection.intel.tips.join('|'))).size,3);
    }
    assert.deepEqual((await view(host.key)).intel,selections[0].intel);
    await Promise.all(keys.map(key=>go(key,'influence',round,'action',{actions:emptyActions()})));
    const results=await view(host.key);
    assert.deepEqual(results.history.at(-1).intel,{source:'paper',tips:selections[0].intel.tips});
    assert.equal(results.history.at(-1).changes.length,7);
    assert.equal(results.history.at(-1).posts.length,6);
    assert.ok(results.history.at(-1).changes.every(n=>Math.abs(n)<=priceMoveLimit));
    assert.equal(results.history.length,round);
    assert.ok(results.history.every(report=>!Object.hasOwn(report,'influenceSnapshot')&&!Object.hasOwn(report,'trustSnapshot')&&
      !Object.hasOwn(report,'tipKeys')&&!Object.hasOwn(report,'tipPackets')&&!Object.hasOwn(report,'intelChoices')&&!report.intel?.tipPackets));
    if([4,6,10].includes(round))assert.equal(results.influenceReveal.round,round===6?6:expected);
    else assert.equal(results.influenceReveal,null);
    if(round<totalRounds){
      assert.equal(results.phase,'result');
      await api(path+'/action',{key:host.key,input:{round,phase:'result',action:'influence',actions:emptyActions()},status:400});
      assert.deepEqual((await view(host.key)).history.at(-1).intel,results.history.at(-1).intel);
      await go(host.key,'next',round,'result');
    }else{
      assert.equal(results.phase,'end');
      assert.equal(results.ranking.length,size);
      assert.equal(results.own.gauge,0);
    }
  }
});

test('practice UI opens the news, confirms a trade and spends the action gauge',async()=>{
  const code=readFileSync(new URL('../public/stock/app.js',import.meta.url),'utf8').replace(/^import \{[\s\S]*?\} from '\.\/[^']+';\r?\n/gm,'');
  const handlers={},saved=new Map(),drawn=[];
  const context2d={beginPath(){},moveTo(){},lineTo(x,y){drawn.push([x,y])},stroke(){},arc(){},fill(){}};
  const canvas={width:960,height:320,getContext:()=>context2d};
  const estimate={}, stage={};
  const app={addEventListener(event,handler){handlers[event]=handler},querySelector(selector){return ({'#price-plot':canvas,'#order-estimate':estimate,'#order-stage':stage})[selector]??null}};
  const profile={showModal(){this.open=true},addEventListener(event,handler){this[event]=handler}};
  const context=createContext({...market,postReplies,URL,getComputedStyle:()=>({color:'#9ecaff'}),createMarket:names=>createMarket(names,()=>.55),
    location:new URL('https://game.test/stock/?mode=practice'),
    document:{querySelector:selector=>selector==='#market'?app:profile},localStorage:{getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)},
    FormData:class{constructor(fields){this.fields=fields}get(name){return this.fields[name]}},
  });
  runInContext(code,context);
  assert.match(app.innerHTML,/봇전 연습/);
  await handlers.submit({target:{dataset:{form:'practice'},name:'나',size:'4'},preventDefault(){}});
  assert.match(app.innerHTML,/SGJ/);
  const thumbnail=post=>runInContext(`postThumbnail(${JSON.stringify({account:0,...post})})`,context);
  assert.match(thumbnail({symbol:0,art:{tone:'upbeat',generic:true}}),/stock-text-thumb.*NDV/);
  assert.match(thumbnail({symbol:0,art:{tone:'upbeat',variant:0}}),/art\/ndv\.jpg/);
  assert.match(thumbnail({symbol:0,art:{tone:'upbeat',variant:1}}),/insta-reviews\.jpg.*--insta-x:0%;--insta-y:0%/);
  assert.match(thumbnail({symbol:0}),/insta-reviews\.jpg/);
  assert.match(thumbnail({symbol:1,art:{tone:'downbeat',variant:1}}),/insta-reviews\.jpg.*--insta-x:0%;--insta-y:50%/);
  assert.match(thumbnail({symbol:null,caption:'오운완. 운동 끝!'}),/insta-everyday\.jpg.*--insta-x:100%;--insta-y:50%/);
  assert.match(thumbnail({symbol:null,accountTrend:-1,caption:'보정 영상 순서 정정'}),/insta-reviews\.jpg.*--insta-x:50%;--insta-y:0%/);
  assert.match(thumbnail({symbol:null,accountTrend:-1,caption:'배송이 늦어져서 사과해요.'}),/insta-everyday\.jpg.*--insta-x:100%;--insta-y:100%/);
  assert.match(thumbnail({symbol:null,accountTrend:1,art:{tone:'idle',variant:1,meme:8}}),/community-memes\.jpg.*--insta-x:100%;--insta-y:100%/);
  const sections=['class="market-broadcast','class="social-section"','id="trade-desk"','id="stock-chart"'];
  const positions=sections.map(section=>app.innerHTML.indexOf(section));
  assert.ok(positions.every((position,i)=>position>=0&&(i===0||position>positions[i-1])));
  assert.match(app.innerHTML,/신뢰도 <b>100%<\/b>/);
  assert.match(app.innerHTML,/더꾸/);
  assert.match(app.innerHTML,/디쓱갤/);
  assert.match(app.innerHTML,/community-meme/);
  assert.match(app.innerHTML,/1,000,000원/);
  assert.doesNotMatch(app.innerHTML,/data-trend="[+-]?1">영향력/);
  assert.doesNotMatch(app.innerHTML,/<h2>계정 소식<\/h2>/);
  assert.match(app.innerHTML,/신고 <b>0<\/b>/);
  assert.match(app.innerHTML,/엔디비움 주가 · 시작 140,000원/);
  assert.equal(drawn.length,0);
  handlers.change({target:{id:'chart-stock',value:'5'}});
  assert.match(app.innerHTML,/쿠팡팡 주가 · 시작 65,000원/);
  assert.doesNotMatch(app.innerHTML,/영향력 특별 공개/);
  assert.match(app.innerHTML,/R1 \/ 12/);
  assert.doesNotMatch(app.innerHTML,/신뢰도 매수|신뢰도 동결|유료 행동/);
  assert.match(app.innerHTML,/\.\/art\/[a-z]+\.jpg/);
  const click=(act,data)=>handlers.click({target:{closest:selector=>selector==='[data-profile]'?(data?.profile===undefined?null:{dataset:data}):{dataset:{act,...data}}}});
  const stageOrder=()=>handlers.submit({target:{dataset:{form:'order-entry'}},preventDefault(){}});
  assert.match(app.innerHTML,/주문 가능 현금/);
  await click('order-side',{side:'sell'});
  assert.match(app.innerHTML,/매도할 수 있는 주식이 없습니다/);
  await click('order-side',{side:'buy'});
  await click('order-preset',{size:'10'});
  assert.match(app.innerHTML,/650,000원/);
  await stageOrder();
  assert.match(app.innerHTML,/매수 10주/);
  await click('order-remove',{i:'5'});
  assert.match(app.innerHTML,/담은 주문이 없습니다/);
  handlers.input({target:{id:'order-quantity',value:'99999'}});
  assert.equal(stage.disabled,true);
  assert.match(estimate.innerHTML,/최대 15주/);
  await stageOrder();
  assert.match(app.innerHTML,/담은 주문이 없습니다/);
  handlers.input({target:{id:'order-quantity',value:'10주'}});
  assert.equal(stage.disabled,false);
  assert.match(estimate.innerHTML,/650,000원/);
  await stageOrder();
  assert.match(app.innerHTML,/주문 1건 확정/);
  await click('trade');
  assert.match(app.innerHTML,/filled-orders">쿠팡팡 매수 10주/);
  assert.match(app.innerHTML,/담은 주문이 없습니다/);
  handlers.change({target:{id:'order-stock',value:'2'}});
  await click('order-side',{side:'buy'});
  await stageOrder();
  await click('trade');
  assert.match(app.innerHTML,/삼송전자 매수 1주/);
  await click('order-side',{side:'sell'});
  await stageOrder();
  await click('trade');
  assert.match(app.innerHTML,/삼송전자 매수 1주 · 삼송전자 매도 1주 · 쿠팡팡 매수 10주/);
  handlers.change({target:{id:'order-stock',value:'5'}});
  assert.match(app.innerHTML,/거래 턴 종료/);
  assert.doesNotMatch(app.innerHTML,/남은 네티즌력/);
  await click('endTrade');
  assert.match(app.innerHTML,/신문 읽기/);
  assert.match(app.innerHTML,/카톡으로 수다 떨기/);
  assert.match(app.innerHTML,/커뮤질하기/);
  assert.match(app.innerHTML,/단서 2개/);
  await click('readIntel',{source:'chat'});
  assert.match(app.innerHTML,/야 소문 들었냐\?ㅋㅋㅋ/);
  assert.match(app.innerHTML,/class="intel-readout intel-chat"/);
  assert.match(app.innerHTML,/남은 네티즌력 <b>10점/);
  assert.match(app.innerHTML,/리포스트 <b>영향력 \+3%p<\/b><small>3점/);
  assert.match(app.innerHTML,/신고 <b>영향력 -3%p<\/b><small>3점/);
  assert.match(app.innerHTML,/싫어요 <b>신뢰도 -2%p/);
  await click('gesture',{i:'0',j:'2'});
  assert.match(app.innerHTML,/남은 네티즌력 <b>8점/);
  await click('gesture',{i:'3',j:'7'});
  await click('gesture',{i:'3',j:'5'});
  await click('influence');
  assert.match(app.innerHTML,/R1 종가 공개/);
  assert.match(app.innerHTML,/라운드 1 \/ 12/);
  assert.match(app.innerHTML,/장 끝나고 수다방/);
  assert.match(app.innerHTML,/공개 시세/);
  assert.match(app.innerHTML,/평균 매입가<\/dt><dd>65,000원/);
  handlers.change({target:{id:'chart-round',value:'0'}});
  assert.match(app.innerHTML,/<output aria-live="polite">65,000원/);
  assert.match(app.innerHTML,/쿠팡팡 주가 · 시작 65,000원, R1 [\d,]+원/);
  assert.ok(drawn.length>0&&drawn.every(point=>point.every(Number.isFinite)));
  await click('next');
  assert.match(app.innerHTML,/R2 \/ 12/);
  assert.match(app.innerHTML,/쿠팡팡 주가 · 시작 65,000원, R1 [\d,]+원/);
  assert.equal(JSON.parse(saved.get('signal-market-practice-v1')).players[0].gauge,10);
  await click(null,{profile:'3'});
  assert.equal(profile.open,true);
  assert.match(profile.innerHTML,/싸이타운 \/ 미니홈피/);
  assert.match(profile.innerHTML,/R2 ·/);
  assert.match(profile.innerHTML,/R1 ·/);
  assert.match(profile.innerHTML,/좋아요 <b>\d+<\/b>/);
  assert.match(profile.innerHTML,/리포스트 <b>\d+<\/b>/);
  assert.match(profile.innerHTML,/aria-label="댓글 목록"/);
  assert.match(profile.innerHTML,/부정적 댓글/);
  assert.match(profile.innerHTML,/신고 <b>[1-9]\d*<\/b>/);
  profile.click({target:{closest:()=>({dataset:{profile:'1'}})}});
  assert.match(profile.innerHTML,/네잎블로그 \/ 블로그/);
  profile.click({target:{closest:()=>({dataset:{profile:'5'}})}});
  assert.match(profile.innerHTML,/디쓱갤 \/ 개미 갤러리/);
  runInContext(`game.history[0].posts[3].comments=[
    {id:'observed-test',round:2,name:'네티즌',text:'지난 글 다시 읽었습니다.',trend:-1},
    {id:'outdated-test',round:1,name:'네티즌',text:'이전 라운드 댓글입니다.',trend:1}
  ];updateLocal()`,context);
  await click(null,{profile:'3'});
  assert.match(profile.innerHTML,/NEW 댓글/);
  assert.match(profile.innerHTML,/data-new-id="observed-test"/);
  assert.doesNotMatch(profile.innerHTML,/data-new-id="outdated-test"/);
  profile.toggle({target:{matches:()=>true,open:true,querySelectorAll:()=>[{dataset:{newId:'observed-test'}}],
    closest:()=>({querySelector:()=>null})}});
  await click(null,{profile:'3'});
  assert.doesNotMatch(profile.innerHTML,/NEW 댓글/);

  runInContext(`game.broadcast={symbol:null,title:'새 영상',media:{name:'도파민 상황판',kind:'recap',format:'실시간 쟁점 정리'},cause:{account:4,sign:-1,delta:-6}};updateLocal()`,context);
  assert.match(app.innerHTML,/aria-label="도파민 상황판 진행자" style="--presenter-x:0%;--presenter-y:100%"/);
  assert.match(app.innerHTML,/▶ 유튜브/);
  assert.match(app.innerHTML,/class="video-track"/);
  assert.match(app.innerHTML,/data-trend="-1">영향력-<\/small>/);
  assert.doesNotMatch(app.innerHTML,/계정 특집/);
  runInContext(`game.broadcast={symbol:0,title:'불만이 쏟아졌습니다',direction:-1,media:{name:'도파민 상황판',kind:'recap',format:'실시간 쟁점 정리'}};updateLocal()`,context);
  assert.match(app.innerHTML,/<h2>불만이 쏟아졌습니다<\/h2>/);
  assert.doesNotMatch(app.innerHTML,/stock-trend|종목 호재|종목 악재/);
  runInContext(`game.broadcast={symbol:0,title:'팬들이 반겼어요',direction:1,media:{name:'퇴근요정 솔비트',kind:'creator',format:'라이브 Q&A'}};updateLocal()`,context);
  assert.match(app.innerHTML,/aria-label="퇴근요정 솔비트 진행자" style="--presenter-x:100%;--presenter-y:0%"/);
  assert.match(app.innerHTML,/<h2>팬들이 반겼어요<\/h2>/);

  handlers.change({target:{id:'order-stock',value:'5'}});
  await click('order-side',{side:'sell'});
  assert.match(app.innerHTML,/매도 가능<\/dt><dd>10주/);
  await click('order-preset',{size:'10'});
  await stageOrder();
  assert.match(app.innerHTML,/매도 10주/);
  await click('order-stock',{i:'0'});
  await click('order-side',{side:'buy'});
  const cash=runInContext('view.own.cash',context);
  const price=runInContext('view.prices[0]',context);
  const quantity=Math.floor(cash/price)+1;
  handlers.input({target:{id:'order-quantity',value:String(quantity)}});
  assert.equal(stage.disabled,false);
  await stageOrder();
  await click('order-remove',{i:'5'});
  assert.match(app.innerHTML,/order-warning">주문에 필요한 잔액이 부족합니다/);
  assert.match(app.innerHTML,/주문 2건 확정/);
  await click('trade');
  const player=JSON.parse(saved.get('signal-market-practice-v1')).players[0];
  assert.equal(player.shares[5],0);
  assert.equal(player.shares[0],quantity);
  await click('endTrade');
  await click('readIntel',{source:'paper'});
  assert.match(app.innerHTML,/오늘의 시장신문/);
  await click('influence');
  assert.match(app.innerHTML,/라운드 2 \/ 12/);
  assert.match(app.innerHTML,/지난 제보 기록/);
});
