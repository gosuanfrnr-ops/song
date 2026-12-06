import {createRoom,joinRoom,view,apply,token} from './room.js';
import {createMarketRoom,joinMarketRoom,marketRoomView,applyMarketRoom} from './market.js';
const json=(x,status=200)=>new Response(JSON.stringify(x),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}});
const err=e=>json({error:e.status?e.message:'서버 오류. 다시 시도하세요.'},e.status||500);
const read=async req=>{let t=await req.text();if(t.length>32000)throw Object.assign(Error('요청이 너무 큽니다.'),{status:413});try{return JSON.parse(t)}catch{throw Object.assign(Error('잘못된 요청'),{status:400})}};
export default {async fetch(req,env){
 const u=new URL(req.url);try{
  if(!u.pathname.startsWith('/api/'))return env.ASSETS.fetch(req);
  if(req.method==='POST'&&req.headers.get('origin')&&req.headers.get('origin')!==u.origin)return json({error:'다른 사이트의 요청은 허용되지 않습니다.'},403);
  const market=u.pathname.startsWith('/api/market/');
  const prefix=market?'market:':'', subpath=market?'market/':'';
  if(u.pathname===`/api/${subpath}create`&&req.method==='POST'){
   const p=await read(req);for(let i=0;i<4;i++){const code=token().slice(0,12).toUpperCase();const stub=env.ROOMS.get(env.ROOMS.idFromName(prefix+code));const res=await stub.fetch(new Request('https://room.internal/'+subpath+'create',{method:'POST',body:JSON.stringify({...p,code})}));if(res.status!==409)return res}return json({error:'방을 만들 수 없습니다.'},503);
  }
  const m=u.pathname.match(/^\/api\/(?:market\/)?room\/([A-F0-9]{12})\/(join|state|action|ws)$/);if(!m)return json({error:'잘못된 주소'},404);
  const stub=env.ROOMS.get(env.ROOMS.idFromName(prefix+m[1]));const headers=new Headers(req.headers);const body=['GET','HEAD'].includes(req.method)?undefined:await req.text();if(body&&body.length>32000)return json({error:'요청이 너무 큽니다.'},413);return stub.fetch(new Request('https://room.internal/'+subpath+m[2],{method:req.method,headers,body}));
 }catch(e){return err(e)}
}};
export class GameRoom{
 constructor(ctx,env){this.ctx=ctx;this.tail=Promise.resolve()}
 fetch(req){const job=this.tail.then(()=>this.handle(req));this.tail=job.catch(()=>{});return job}
 async handle(req){try{
  const url=new URL(req.url),market=url.pathname.startsWith('/market/');
  const path=market?url.pathname.slice(7):url.pathname;
  const openRoom=market?createMarketRoom:createRoom, roomView=market?marketRoomView:view;
  const join=market?joinMarketRoom:joinRoom, update=market?applyMarketRoom:apply;
  let r=await this.ctx.storage.get('room');const key=req.headers.get('x-room-key');
  if(path==='/create'&&req.method==='POST'){if(r)return json({error:'중복 방'},409);const p=await read(req);const c=openRoom(p.code,p);await this.persist(c.room);return json({code:p.code,key:c.credential},201)}
  if(!r)return json({error:'방을 찾을 수 없습니다.'},404);
  if(path==='/state'&&req.method==='GET')return json(roomView(r,key));
  if(path==='/ws'&&req.headers.get('Upgrade')?.toLowerCase()==='websocket'){
   const pair=new WebSocketPair();this.ctx.acceptWebSocket(pair[1]);pair[1].send(JSON.stringify({revision:r.revision}));return new Response(null,{status:101,webSocket:pair[0]});
  }
  if(req.method!=='POST')return json({error:'잘못된 요청'},405);
  const p=await read(req);let credential=null;if(path==='/join')credential=join(r,p);else if(path==='/action')update(r,key,p);else return json({error:'잘못된 요청'},404);
  r.revision++;await this.persist(r);this.broadcast(r.revision);return json(credential?{code:r.code,key:credential}:roomView(r,key));
 }catch(e){return err(e)}}
 async persist(r){await this.ctx.storage.put('room',r)}
 broadcast(revision){for(const ws of this.ctx.getWebSockets()){try{ws.send(JSON.stringify({revision}))}catch{}}}
 webSocketMessage(ws,message){if(message==='ping')try{ws.send('pong')}catch{}}
 webSocketClose(ws,code,reason){try{ws.close(code,reason)}catch{}}
}
