import test from 'node:test';import assert from 'node:assert/strict';
import {createRoom,joinRoom,view,apply,auth} from '../src/room.js';
import {CARDS,TYPES,Z,fresh,feasible,remaining,validate,settle,cp} from '../src/engine.js';
const make=(mode='multi',size=1,total=5)=>{let {room:r,credential:k}=createRoom('AABBCCDDEEFF',{mode,size,total,name:'host'});let a=mode==='gm'?joinRoom(r,{invite:r.invite[0],name:'red'}):k;let b=joinRoom(r,{invite:r.invite[1],name:'blue'});return {r,k,a,b}};
const go=(r,k,action,p={})=>apply(r,k,{round:r.game.round,phase:r.phase,action,...p});
function complete(r,key,i,types){let cards=types.map(t=>{let c={t};if(t==='spy'){let id=crypto.randomUUID();go(r,key,'spy',{team:i,id,r:r.game.round-1,target:'vest'});return {t,id}}if(['reverse','vest','secret','counter','swap'].includes(t))c.z=0;if(t==='swap')c.to=1;if(t==='counter')c.target='positive';if(t==='bounty'){c.mods=Z();c.mods[2]=2;c.mods[3]=-1}if(['positive','negative'].includes(t)){c.bets=Z();c.bets[0]=Math.min(5,r.game.teams[i][t==='negative'?'neg':'pos'])}return c});return cards}
for(const mode of ['multi','gm'])for(const total of [1,2,3,4,5])test(`${mode} ${total} rounds`,()=>{
 let {r,k,a,b}=make(mode,1,total);go(r,k,'start');for(let round=1;round<=total;round++){
  if(round===5){
   assert.equal(view(r,a).own.stock.reduce((sum,n)=>sum+n,0),3);
   assert.deepEqual(view(r,a).own.mandatory,view(r,a).own.stock);
   assert.equal(view(r,null).own,undefined);
  }
  go(r,a,'shot',{z:0});assert.equal(view(r,b).own.choice,null);assert.equal(view(r,null).board.length,10);go(r,b,'shot',{z:1});
  const cards=[a,b].map((key,i)=>{let combos=feasible(remaining(r.game,i),[],round,total);assert.ok(combos.length);return complete(r,key,i,combos[0].map(c=>c.t))});
  const grant=Z();if(round<total){grant[0]=1;grant[1]=-2}go(r,a,'plan',{cards:cards[0],grant});assert.equal(view(r,b).own.plans,null);assert.equal(view(r,null).own,undefined);go(r,b,'plan',{cards:cards[1],grant});assert.equal(r.phase,'result');assert.equal(view(r,null).board,null);assert.equal(view(r,null).final,undefined);let publicData=view(r,null);assert.deepEqual(Object.keys(publicData.history.at(-1)),['round','received']);assert.equal(view(r,b).own.result.row.publicReceived,publicData.history.at(-1).received[1]);for(const row of r.game.history.at(-1).rows){assert.equal(row.publicReceived,row.shotPos+row.shotNeg+(row.mode==='positive'?2*row.win:0));if(row.mode==='negative')assert.equal(row.end.pos+row.end.neg,row.start.pos+row.start.neg+row.shotPos+row.shotNeg)}
  if(mode==='gm'){assert.throws(()=>go(r,k,'next'));go(r,k,'chipDone',{team:0});go(r,k,'chipDone',{team:1});go(r,k,'next')}else{go(r,a,'next');go(r,b,'next')}
 }assert.equal(r.phase,'end');if(total===5)for(let i=0;i<2;i++)assert.ok(remaining(r.game,i).every(v=>v===0));assert.equal(view(r,null).final.history.length,total);
});
test('captain authorization, private data and invitations',()=>{let {r,k,a,b}=make('multi',2,5);let aa=joinRoom(r,{invite:r.invite[0],name:'red2'}),bb=joinRoom(r,{invite:r.invite[1],name:'blue2'});assert.throws(()=>joinRoom(r,{invite:r.invite[0],name:'red3'}));assert.equal(view(r,b).invite,undefined);assert.equal(view(r,null).invite,undefined);assert.equal(view(r,a).gm,undefined);go(r,k,'start');assert.throws(()=>go(r,aa,'shot',{z:0}));assert.throws(()=>go(r,'bad','shot',{z:0}));go(r,a,'shot',{z:3});assert.equal(view(r,aa).own.choice.z,3);assert.equal(view(r,bb).own.choice,null);assert.throws(()=>go(r,a,'shot',{z:8}));go(r,b,'shot',{z:2});assert.throws(()=>go(r,a,'plan',{cards:[{t:'spy',id:'forged'}],grant:Z()}));assert.throws(()=>go(r,b,'spy',{id:'forged100',r:1,target:'positive'}));});
test('secret and spy separate type and locked query',()=>{let {r,k,a,b}=make();go(r,k,'start');go(r,a,'shot',{z:0});go(r,b,'shot',{z:0});go(r,a,'plan',{cards:[{t:'secret',z:0},{t:'negative',bets:Z()},{t:'reload'}],grant:Z()});go(r,b,'plan',{cards:[{t:'positive',bets:Z()},{t:'reload'},{t:'vest',z:1}],grant:Z()});go(r,a,'next');go(r,b,'next');assert.equal(view(r,a).board[0],null);assert.equal(view(r,b).board[0],null);assert.equal(view(r,null).board[0],null);go(r,a,'shot',{z:0});go(r,b,'shot',{z:1});
  for(const target of ['positive','negative','spy','secret','reload']){
    assert.throws(()=>go(r,a,'spy',{id:'invalid100',r:1,target}),/염탐 대상 오류/);
  }
  assert.throws(()=>go(r,a,'spy',{id:'invalid100',r:1,z:1,target:'vest'}),/염탐 대상 오류/);
  assert.throws(()=>go(r,a,'spy',{id:'invalid100',r:2,target:'vest'}),/염탐 대상 오류/);
  go(r,a,'spy',{id:'11111111',r:1,target:'vest'});
  go(r,a,'spy',{id:'11111111',r:1,target:'vest'});
  assert.throws(()=>go(r,a,'spy',{id:'11111111',r:1,target:'counter'}),/조회 변경 불가/);
  go(r,a,'spy',{id:'22222222',r:1,target:'counter'});
  assert.ok(view(r,a).own.locked.every(card=>!Object.hasOwn(card,'z')));
  assert.deepEqual(view(r,a).own.locked.map(x=>x.used),[true,false]);assert.equal(view(r,b).own.locked.length,0);assert.throws(()=>go(r,a,'plan',{cards:[{t:'bounty',mods:[1,0,0,0,0,0,0,0,0,0]},{t:'reload'},{t:'counter',target:'positive',z:1}],grant:Z()}));go(r,a,'plan',{cards:[{t:'spy',id:'11111111'},{t:'spy',id:'22222222'},{t:'reload'}],grant:Z()});});
