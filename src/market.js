import {createMarket, marketAction, marketView} from '../public/stock/engine.js';
import {token} from './room.js';

const fail=(message,status=400)=>{throw Object.assign(Error(message),{status});};
function validName(name){
  if(typeof name!=='string'||!name.trim()||name.trim().length>24)fail('이름은 1~24자로 입력하세요.');
  return name.trim();
}
const member=(room,key)=>typeof key==='string'&&Object.hasOwn(room.keys,key)?room.keys[key]:-1;

export function createMarketRoom(code, options){
  if(!Number.isInteger(options.size)||options.size<1||options.size>10)fail('인원은 1~10명입니다.');
  const credential=token();
  return {credential,room:{code,capacity:options.size,names:[validName(options.name)],keys:{[credential]:0},
    invite:token(),game:null,revision:1}};
}

export function joinMarketRoom(room, input){
  if(room.game)fail('이미 시작한 경기입니다.',409);
  if(input.invite!==room.invite)fail('초대 링크를 확인하세요.',403);
  if(room.names.length>=room.capacity)fail('방 인원이 가득 찼습니다.',409);
  const name=validName(input.name), credential=token();
  room.keys[credential]=room.names.length;
  room.names.push(name);
  return credential;
}

export function marketRoomView(room,key){
  const index=member(room,key);
  if(index<0)fail('참가 자격이 필요합니다. 초대 링크로 입장하세요.',403);
  const lobby={code:room.code,capacity:room.capacity,names:[...room.names],host:index===0,revision:room.revision,
    ...(index===0?{invite:room.invite}:{})};
  return room.game?{...lobby,...marketView(room.game,index)}:{...lobby,phase:'lobby'};
}

export function applyMarketRoom(room,key,input){
  const index=member(room,key);
  if(index<0)fail('참가 자격이 필요합니다.',403);
  if(input?.action==='start'){
    if(index!==0)fail('방장만 경기를 시작할 수 있습니다.',403);
    if(room.game||room.names.length!==room.capacity)fail('설정한 인원이 모두 입장하면 시작할 수 있습니다.',409);
    room.game=createMarket(room.names);
  }else{
    if(!room.game)fail('경기가 시작되기 전입니다.',409);
    marketAction(room.game,index,input);
  }
}
