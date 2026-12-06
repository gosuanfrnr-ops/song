import {CARDS,TYPES,SEQ,ACTION_TARGETS,Z,cp,sum,net,isBet,validZ,available,remaining,feasible,mandatory,fresh,bulletCount,display,spyAnswer,validChoice,validate,settle} from './engine.js';
const fail=(msg,status=400)=>{throw Object.assign(new Error(msg),{status})};
const need=(v,msg,status=400)=>{if(!v)fail(msg,status)};
export const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),v=>v.toString(16).padStart(2,'0')).join('');
const personName=v=>{need(typeof v==='string'&&v.trim().length>0&&v.trim().length<=24,'이름은 1~24자로 입력하세요.');return v.trim()};
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
export function createRoom(code,p){
 need(['multi','gm','ffa'].includes(p.mode),'경기 모드 오류');
 const individual=p.mode==='ffa';
 need((individual?integer(p.size,2,4):integer(p.size,1,5))&&integer(p.total,1,5),'인원 또는 라운드 오류');
 const hostToken=token(),id=token(),gm=p.mode==='gm',count=individual?p.size:2;
 const host={id,name:personName(p.name),role:gm?'gm':'team',team:gm?null:0,captain:!gm};
 return {room:{code,mode:p.mode,size:p.size,host:id,invite:Array.from({length:individual?1:2},token),
  members:{[hostToken]:host},game:fresh(p.total,5,undefined,0,5,count),phase:'lobby',
  ready:Array(count).fill(false),chipDone:[false,false],revision:1,draft:Array(count).fill(null)},credential:hostToken};
}
export function joinRoom(r,p){
 need(r.phase==='lobby','이미 시작한 경기입니다. 기존 참가자는 기존 브라우저에서 재접속하세요.',409);
 const invite=r.invite.indexOf(p.invite);need(invite>=0,'잘못된 초대 링크입니다.',403);
 const members=Object.values(r.members);
 const individual=r.mode==='ffa';
 const i=individual?r.game.teams.findIndex((_,slot)=>!members.some(m=>m.team===slot)):invite;
 need(i>=0,'개인전 방 인원이 가득 찼습니다.',409);
 const ms=members.filter(m=>m.role==='team'&&m.team===i);need(ms.length<(individual?1:r.size),'팀 인원이 가득 찼습니다.',409);
 const k=token();r.members[k]={id:token(),name:personName(p.name),role:'team',team:i,captain:ms.length===0};return k;
}
export function auth(r,key){return typeof key==='string'&&Object.hasOwn(r.members,key)?r.members[key]:null}
function publicHistory(s,individual){
 return s.history.map(h=>({round:h.round,received:h.rows.map(x=>x.publicReceived),
  ...(individual?{board:h.startDisplay.slice()}:{}),
 }));
}
function privateRound(h,i){
 const {start,end,delta,publicReceived}=h.rows[i];
 return {round:h.round,row:cp({start,end,delta,publicReceived}),choice:cp(h.choices[i]),
  plans:cp(h.plans[i]),blocked:h.blocks.filter(b=>b[2]===i).map(b=>b[3])};
}
export function own(r,i){
 const s=r.game,h=s.history.at(-1),stock=remaining(s,i);
 const result=r.phase==='result'&&h?{
  ...privateRound(h,i),board:cp({actual:h.actual,startDisplay:h.startDisplay,shielded:h.shielded}),
 }:null;
 return {i,chips:cp(s.teams[i]),score:net(s.teams[i]),ammo:bulletCount(s,i),stock,
  mandatory:['choice','cards'].includes(r.phase)?mandatory(stock,[],s.round,s.total):TYPES.map(()=>0),
  combos:r.phase==='cards'?feasible(stock,[],s.round,s.total).map(cs=>cs.map(c=>c.t)):[],
  choice:cp(s.choices[i]),submitted:!!s.plans[i],locked:cp(s.spy[i]),draft:cp(r.draft[i]),plans:cp(s.plans[i]),
  history:s.history.map(h=>privateRound(h,i)),result};
}
export function view(r,key){
 const m=auth(r,key),s=r.game,done=r.phase==='end',gm=m?.role==='gm';
 const out={code:r.code,mode:r.mode,size:r.size,total:s.total,round:s.round,phase:r.phase,revision:r.revision,board:['choice','cards'].includes(r.phase)?display(s):null,history:publicHistory(s,r.mode==='ffa'),members:Object.values(r.members).map(x=>({id:x.id,name:x.name,role:x.role,team:x.team,captain:x.captain})),me:m?{...m,host:m.id===r.host}:null,ready:r.ready,choiceReady:s.choices.map(Boolean),planReady:s.plans.map(Boolean)};
 // Spectators receive only the public report at result. The next board is released on round advance.
 if(m){if(m.id===r.host)out.invite=r.invite.slice();else if(m.role==='team'&&r.mode!=='ffa')out.teamInvite=r.invite[m.team];if(gm){out.gm={actual:cp(s.board),teams:[own(r,0),own(r,1)],settlement:r.phase==='result'?cp(s.history.at(-1)):null,chipDone:r.chipDone.slice()};}else out.own=own(r,m.team);}
 if(done){out.final={teams:cp(s.teams),history:cp(s.history),score:s.teams.map(net)};}
 return out;
}
function teamOf(m,p){if(m.role==='gm'){need(integer(p.team,0,1),'팀 지정 필요');return p.team;}need(m.role==='team'&&m.captain,'전술대장만 작전을 확정할 수 있습니다.',403);return m.team}
function parseGrant(p){need(Array.isArray(p)&&p.length===10&&p.every(Number.isInteger),'배분 입력 오류');return p.slice()}
function parsePlan(r,i,raw){
 const s=r.game;need(Array.isArray(raw)&&raw.length===3,'카드 3장이 필요합니다.');let seen=new Set();
 const cs=raw.map(c=>{need(c&&TYPES.includes(c.t),'카드 종류 오류');let x={t:c.t};
 if(c.t==='spy'){const q=s.spy[i].find(q=>q.id===c.id);need(q&&!seen.has(q.id),'염탐을 먼저 조회해야 합니다.');seen.add(q.id);return cp(q)}
 if(['swap','reverse','vest','secret','counter'].includes(c.t))x.z=c.z;
 if(c.t==='swap')x.to=c.to;if(c.t==='counter')x.target=c.target;if(c.t==='bounty')x.mods=parseGrant(c.mods);if(isBet(c.t))x.bets=parseGrant(c.bets);return x});
 need(seen.size===s.spy[i].length,'조회한 염탐은 반드시 포함해야 합니다.');const err=validate(s,i,cs);need(!err,err);return cs;
}
function nextRound(r){
 const s=r.game;
 if(s.history.length===s.total){r.phase='end';s.phase='end';return}
 const count=s.teams.length;
 s.board=s.history.at(-1).next.slice();s.round++;
 s.choices=Array(count).fill(null);s.plans=Array(count).fill(null);s.pending=Array(count).fill(null);
 s.spy=Array.from({length:count},()=>[]);
 r.phase='choice';s.phase='choice';
 r.draft=Array(count).fill(null);r.ready=Array(count).fill(false);r.chipDone=[false,false];
}
export function apply(r,key,p){
 const m=auth(r,key),s=r.game;need(m,'인증이 필요합니다.',403);need(p&&typeof p.action==='string','잘못된 요청');
 if(p.action==='start'){
  need(m.id===r.host&&r.phase==='lobby','방장만 시작할 수 있습니다.',403);
  if(r.mode==='multi')need([0,1].every(i=>Object.values(r.members).filter(x=>x.team===i).length===r.size),'양 팀 참가자가 모두 입장해야 합니다.');
  if(r.mode==='ffa')need(Object.values(r.members).length===r.size,'개인전 참가자가 모두 입장해야 합니다.');
  r.phase='choice';s.phase='choice';return;
 }
 need(p.round===s.round&&p.phase===r.phase,'이미 진행 단계가 변경되었습니다. 화면을 확인하세요.',409);
 if(p.action==='next'){
  need(r.phase==='result','정산 단계가 아닙니다.');if(r.mode==='gm'){need(m.role==='gm','GM만 다음 라운드를 시작할 수 있습니다.',403);need(r.chipDone.every(Boolean),'두 팀의 칩 정산 완료를 확인하세요.');nextRound(r)}else{const i=teamOf(m,p);r.ready[i]=true;if(r.ready.every(Boolean))nextRound(r)}return;
 }
 if(p.action==='chipDone'){need(m.role==='gm'&&r.phase==='result','GM 정산 단계에서만 가능합니다.',403);need(integer(p.team,0,1),'팀 오류');r.chipDone[p.team]=true;return}
 const i=teamOf(m,p);
 if(p.action==='shot'){
  need(r.phase==='choice'&&!s.choices[i]&&validZ(p.z),'격발 위치를 다시 확인하세요.',409);s.choices[i]={z:p.z,grant:Z()};if(s.choices.every(Boolean)){r.phase='cards';s.phase='cards'}return;
 }
 need(r.phase==='cards'&&!s.plans[i],'이미 작전이 확정되었거나 작전 턴이 아닙니다.',409);
 if(p.action==='spy'){
  need(typeof p.id==='string'&&/^[a-zA-Z0-9-]{8,80}$/.test(p.id),'조회 식별자 오류');
  const locked=s.spy[i];
  const old=locked.find(q=>q.id===p.id);
  if(old){need(old.r===p.r&&old.target===p.target&&(p.z===undefined||old.z===p.z),'조회 변경 불가');return}
  need(integer(p.r,1,s.round-1)&&ACTION_TARGETS.includes(p.target)&&p.z===undefined,'염탐 대상 오류');
  need(feasible(remaining(s,i),[...locked,{t:'spy'}],s.round,s.total).length>0,'염탐 카드 또는 사용 기한을 확인하세요.');
  const q={t:'spy',r:p.r,target:p.target,id:p.id,locked:true};q.used=spyAnswer(s,i,q);locked.push(q);return;
 }
 if(p.action==='draft'){
  // A draft is only shared with the submitting team and GM. It is never authoritative.
  need(Array.isArray(p.cards)&&p.cards.length<=3&&p.cards.every(c=>c&&TYPES.includes(c.t)),'작전 초안 오류');
  const g=parseGrant(p.grant);need(validChoice(s,{z:s.choices[i].z,grant:g}),'배분 범위 오류');r.draft[i]={cards:cp(p.cards),grant:g};return;
 }
 if(p.action==='plan'){
  const grant=parseGrant(p.grant);need(validChoice(s,{z:s.choices[i].z,grant}),'배분 범위 오류');const cs=parsePlan(r,i,p.cards);s.choices[i].grant=grant;s.plans[i]=cs;r.draft[i]=null;
  if(s.plans.every(Boolean)){const h=settle(s);s.history.push(h);s.teams=h.rows.map(x=>cp(x.end));r.phase='result';s.phase='result';r.ready.fill(false);r.chipDone.fill(false)}
  return;
 }
 fail('지원하지 않는 행동');
}
