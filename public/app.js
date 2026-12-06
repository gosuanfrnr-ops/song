import {CARDS,ACTION_TARGETS,TYPES,Z,cp,sum,isBet,available,validAlloc} from './engine.js?v=settlement-board';
import './card-ui.js?v=activation-order';
import './turn-ui.js?v=game-audio';
import './game-audio.js?v=game-audio';
const operationCards = globalThis.Target180Cards;
const turnUI = globalThis.Target180Turn;
let tutorial = null;
let turnPanel = null, turnGroup = 'action', turnIndex = 0, turnPage = 0, grantZone = -1;
const $=s=>document.querySelector(s), app=$('#app'), phaseLabel={lobby:'대기실',choice:'격발 위치 지정',cards:'작전 턴',result:'라운드 정산',end:'경기 종료'}, name=t=>CARDS[t]?.[0]||'미지정', team=i=>['RED','BLUE','GREEN','GOLD'][i], cl=i=>['r','b','good','gold'][i];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const fmt=n=>n>0?'+'+n:String(n);const integer=v=>v===''?undefined:Number(v);const btn=(a,t,attrs='',cls='')=>`<button class="${cls}" data-act="${a}" ${attrs}>${t}</button>`;const link=(u,t,cls='button')=>`<a class="${cls}" href="${esc(u)}">${t}</a>`;const opts=(a,v)=>a.map(([x,t])=>`<option value="${esc(x)}" ${String(x)===String(v)?'selected':''}>${esc(t)}</option>`).join('');const zones=[['','선택'],...Array.from({length:10},(_,i)=>[i,(i+1)+'번'])];const select=(field,a,v,j)=>`<select id="card-${j}-${field}" data-field="${field}" data-j="${j}">${opts(a,v)}</select>`;
const qs=new URLSearchParams(location.search), path=location.pathname.replace(/\/$/,'')||'/';let code=(qs.get('room')||'').toUpperCase(),key='',state=null,ws=null,busy=false,editTeam=0,selected=-1,drafts={},lastStage='',rev=-1,pollTimer=null,retryTimer=null;
const individual=()=>state?.mode==='ffa';
const seats=()=>state.ready.map((_,i)=>i);
const localKey=()=>`target180_online_room_${code}`;try{key=sessionStorage.getItem(localKey())||localStorage.getItem(localKey())||''}catch{}
function note(t,err=false){const e=$('#status');e.className='status'+(err?' error':'');e.textContent=t;clearTimeout(note.timer);note.timer=setTimeout(()=>e.textContent='',6500)}
async function api(url,body,auth=true){const h={};if(auth&&key)h['x-room-key']=key;if(body!==undefined)h['content-type']='application/json';const r=await fetch(url,{method:body===undefined?'GET':'POST',headers:h,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});let x;try{x=await r.json()}catch{throw Error('서버 응답 오류 ('+r.status+')')}if(!r.ok)throw Error(x.error||'요청 실패');return x}
const endpoint=a=>'/api/room/'+code+'/'+a;
function store(k){key=k;try{sessionStorage.setItem(localKey(),k);localStorage.setItem(localKey(),k)}catch{}}
function enter(r){code=r.code;store(r.key);location.assign('/room/?room='+code)}
function inviteURL(t,ffa=false){return location.origin+'/join/?room='+code+(ffa?'&mode=ffa':'')+'#'+t}function boardURL(){return location.origin+'/board/?room='+code}
function home() {
  const cards = [
    {url: '/tutorial/', title: '튜토리얼', detail: '안내를 따라 1라운드 연습', tutorial: true},
    {url: '/individual/', title: '개인전', detail: '로컬 · 온라인 2~4인', featured: true},
    {url: '/multi/', title: '멀티플레이', detail: '온라인 1대1~5대5', featured: true},
    {url: '/gm/', title: 'GM 모드', detail: 'GM이 진행하는 경기'},
    {url: '/join/', title: '방 참가'},
    {url: '/rules/', title: '룰북'},
  ];

  app.innerHTML = `
    <h1 class="home-hero">
      <picture>
        <source media="(min-width: 681px), (pointer: fine)" srcset="/turn-art/desktop/home.png" width="1672" height="941">
        <img src="/main-hero.png" width="1672" height="941" alt="TARGET 180°" fetchpriority="high">
      </picture>
    </h1>
    <nav class="home-menu" aria-label="게임 메뉴">
      ${cards.map(({url, title, detail, featured, tutorial}) => `
        <a class="home-card${featured ? ' home-card-featured' : ''}${tutorial ? ' home-card-tutorial' : ''}" href="${url}">
          <span class="home-card-copy">
            <strong>${title}</strong>
            ${detail ? `<small>${detail}</small>` : ''}
          </span>
          <span class="home-card-arrow" aria-hidden="true">→</span>
        </a>`).join('')}
    </nav>`;
}
function createUI(mode){
  const ffa=mode==='ffa',gm=mode==='gm';
  const sizes=ffa?[2,3,4].map(n=>[n,n+'인 개인전']):[1,2,3,4,5].map(n=>[n,n+'대'+n]);
  const guidance=ffa?'초대 링크를 받은 참가자가 각자의 기기에서 입장합니다.':gm?
    'GM이 비밀 작전을 입력하거나 팀에게 초대 링크를 보내 진행합니다.':
    'RED 전술대장으로 입장합니다. BLUE와 나머지 팀원을 초대하세요.';
  app.innerHTML=`
    <div class="panel"><h1>${ffa?'온라인 개인전':'경기방 만들기'}</h1><p class="muted">${guidance}</p>
    <form id="create">
      <label for="create-name">이름</label><input id="create-name" name="name" required maxlength="24" placeholder="${ffa?'참가자 이름':gm?'GM':'RED 전술대장'}">
      <label for="create-size">${ffa?'참가 인원':'팀당 최대 인원'}</label><select id="create-size" name="size">${opts(sizes,ffa?2:1)}</select>
      <label for="create-total">라운드</label><select id="create-total" name="total">${opts([1,2,3,4,5].map(n=>[n,n===5?'5라운드 · 정규전':n+'라운드 · 연습전']),5)}</select>
      <p class="notice">초기 양수칩 5개 · 음수칩 5개</p><button class="primary full">방 만들기</button>
    </form>${ffa?'<p><a href="/join/?mode=ffa">초대받은 방 참가</a></p>':''}</div>`;
  $('#create').onsubmit=async e=>{
    e.preventDefault();
    if(busy)return;
    busy=true;
    try{
      const f=new FormData(e.target);
      enter(await api('/api/create',{mode,name:f.get('name'),size:+f.get('size'),total:+f.get('total')},false));
    }catch(error){note(error.message,true)}finally{busy=false}
  };
}
function joinUI(){const inv=location.hash.slice(1), ffa=qs.get('mode')==='ffa';app.innerHTML=`<div class="panel"><h1>${ffa?'개인전 참가':'팀 참가'}</h1><form id="join"><label>방 코드</label><input name="code" maxlength="12" required value="${esc(code)}"><label>${ffa?'개인전 초대 키':'팀 초대 키'}</label><input name="invite" type="password" required value="${esc(inv)}"><label>참가자 이름</label><input name="name" maxlength="24" required><p class="muted">방장에게 받은 초대 링크를 열면 방 코드와 키가 자동으로 입력됩니다.</p><button class="primary full">입장</button></form>${code&&key?link('/room/?room='+code,'기존 참가자로 돌아가기'):''}</div>`;$('#join').onsubmit=async e=>{e.preventDefault();if(busy)return;busy=true;try{let f=new FormData(e.target);code=String(f.get('code')).trim().toUpperCase();if(!/^[A-F0-9]{12}$/.test(code))throw Error('12자리 방 코드를 확인하세요.');enter(await api(endpoint('join'),{invite:f.get('invite'),name:f.get('name')},false))}catch(x){note(x.message,true)}finally{busy=false}}}
function ownView(){return state?.gm?state.gm.teams[editTeam]:state?.own}function canEdit(){return state?.gm||state?.me?.captain}function getD(o){const k=state.round+':'+o.i;if(!drafts[k]){let saved;try{if(!tutorial)saved=JSON.parse(sessionStorage.getItem('draft:'+code+':'+k))}catch{};drafts[k]=saved||cp(o.draft)||{cards:[],grant:Z()};}let d=drafts[k];for(const q of o.locked||[]){let at=d.cards.findIndex(x=>x.id===q.id);if(at>=0)d.cards[at]=cp(q);else if(d.cards.length<3)d.cards.push(cp(q));else{let j=d.cards.findIndex(x=>!x.locked);if(j>=0)d.cards[j]=cp(q)}}return d}
function saveD(o,d){if(tutorial)return;try{sessionStorage.setItem('draft:'+code+':'+state.round+':'+o.i,JSON.stringify(d))}catch{}}
function validBase(o,cs){const n=cs.map(x=>x.t);return o.combos.some(c=>TYPES.every(t=>n.filter(x=>x===t).length<=c.filter(x=>x===t).length))}
function newCard(t){return {t,...(t==='bounty'?{mods:Z()}:isBet(t)?{bets:Z()}:t==='spy'?{id:crypto.randomUUID()}: {})}}
function chipDisplay(o){return `<div class="row between"><div><span class="chip good">양수 ${o.chips.pos}</span> <span class="chip bad">음수 ${o.chips.neg}</span></div><b>순점수 ${fmt(o.score)}</b></div>`}
function people(){
  return `<div class="grid">${seats().map(i=>{
    const members=state.members.filter(m=>m.team===i);
    return `<div class="panel team${i}"><h3 class="${cl(i)}">${team(i)}${individual()?'':` ${members.length}/${state.size}`}</h3>
      ${members.map(m=>`<div class="listitem">${esc(m.name)} ${!individual()&&m.captain?'<small>· 전술대장</small>':''}</div>`).join('')||'<p class="muted">입장 대기</p>'}</div>`;
  }).join('')}</div>`;
}
function shareUI(){
  const links=[];
  if(state.invite){
    if(individual())links.push(['개인전 초대',inviteURL(state.invite[0],true)]);
    else state.invite.forEach((token,i)=>links.push([team(i)+' 팀 초대',inviteURL(token)]));
  }else if(state.teamInvite)links.push([team(state.me.team)+' 팀 초대',inviteURL(state.teamInvite)]);
  if(state.me?.host)links.push(['공개판',boardURL()]);
  return links.length?`<div class="panel"><h3>초대 링크</h3>${links.map(([name,url])=>`<div class="row between listitem"><b>${name}</b>
    ${btn('copy','복사',`data-url="${esc(url)}"`)}${name==='공개판'?`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">열기</a>`:''}</div>`).join('')}
    <small>${individual()?'같은 개인전 초대 링크를 모든 참가자에게 보내세요.':'팀 링크는 해당 팀에만 보내세요. 공개판은 TV에서 열면 됩니다.'}</small></div>`:'';
}
function lobby(){
  const guidance=individual()?`${state.members.length}/${state.size}명 입장 · 모든 참가자가 입장하면 방장이 시작합니다.`:
    state.mode==='gm'?'GM은 팀 참가자 없이 수동 진행할 수 있습니다.':'설정한 양 팀 인원이 모두 입장하면 방장이 시작합니다.';
  const waiting=individual()&&state.members.length<state.size;
  return people()+shareUI()+`<div class="panel"><p>${guidance}</p>${state.me?.host?
    btn('start','경기 시작',waiting?'disabled':'','primary full'):'<p class="notice">방장의 시작을 기다리는 중</p>'}</div>`;
}
function boardPublic(){const own=ownView();return state.board?`<div class="panel"><div class="row between"><h2 data-match-board tabindex="-1">공용 현상금</h2><small>? = ${individual()?'모든 참가자에게 은폐':'양 팀 모두 은폐'}</small></div>${turnUI.board(state.board,own?.choice?.z??selected,state.phase==='choice'?own?.ammo:0)}<div class="grid">${seats().map(i=>`<div class="${cl(i)}">${team(i)} · ${state.phase==='choice'?(state.choiceReady[i]?'격발 확정':'격발 대기'):(state.planReady[i]?'작전 확정':'작전 대기')}</div>`).join('')}</div></div>`:''}
function choiceUI(o){if(!o)return '<div class="panel">공개판 · 비밀 격발 대기 중</div>';return `<div class="panel team${o.i}"><h2 class="${cl(o.i)}">${team(o.i)} · 격발 위치</h2>${chipDisplay(o)}<p class="muted">이번 사격 ${o.ammo}발 · 격발 확정 후 변경 불가</p>${turnUI.reloadPreview(state.board,o.choice?.z??selected,o.ammo)}${turnUI.inventory(TYPES.map((type,i)=>({name:name(type),count:o.stock[i],required:o.mandatory[i]})),app.querySelector('.turn-stock')?.open)}${o.choice?`<p class="notice">${o.choice.z+1}번 확정 · 상대를 기다립니다.</p>`:!canEdit()?'<p class="notice">전술대장이 격발을 선택합니다.</p>':`<div class="zonegrid">${state.board.map((v,i)=>btn('zone',`<small>${i+1}번</small>${v===null?'?':fmt(v)}`,`data-z="${i}"`,selected===i?'selected':'')).join('')}</div><hr>${btn('shot',selected<0?'격발 구역 선택':(selected+1)+'번 격발 확정',selected<0?'disabled':'','primary full')}`}</div>`}
function allocUI(arr,kind,j,cap=3,abs=true,disabled=false){let n=arr.reduce((s,x)=>s+(abs?Math.abs(x):x),0);return `<div class="row between"><small>지정량 ${n}/${cap}</small>${btn('clear','초기화',`data-kind="${kind}" data-j="${j}" ${disabled?'disabled':''}`)}</div><div class="alloc">${arr.map((v,z)=>{let ok=delta=>!disabled&&(abs?n-Math.abs(v)+Math.abs(v+delta)<=cap:v+delta>=0&&n+delta<=cap);return `<div><small>${z+1}번 · ${state.board[z]===null?'?':fmt(state.board[z])}</small>${btn('alloc','+',`data-kind="${kind}" data-j="${j}" data-z="${z}" data-d="1" ${ok(1)?'':'disabled'}`)}<b class="${v>0?'good':v<0?'bad':''}">${fmt(v)}</b>${btn('alloc','−',`data-kind="${kind}" data-j="${j}" data-z="${z}" data-d="-1" ${ok(-1)?'':'disabled'}`)}</div>`}).join('')}</div>`}
function fields(c,j,o) {
  let t=c.t,x='';
  if(t==='spy'){
    if(c.locked)return `<div class="notice">R${c.r} · ${name(c.target)} ${c.used?'사용함':'미사용'} · 조회 확정</div>`;
    return `<label for="card-${j}-r">조회 라운드</label>${select('r',[['','선택'],...Array.from({length:state.round-1},(_,k)=>[k+1,'R'+(k+1)])],c.r,j)}
      <label for="card-${j}-target">조회할 작전카드</label>${select('target',[['','선택'],...ACTION_TARGETS.map(t=>[t,name(t)])],c.target,j)}
      ${btn('spy','즉시 조회 · 취소 불가',`data-j="${j}" ${Number.isInteger(c.r)&&ACTION_TARGETS.includes(c.target)?'':'disabled'}`,'primary full')}`;
  }
  if(t==='reload')return '<p>다음 라운드에 같은 구역에 2발을 쏩니다. 해당 구역 점수를 한 발마다 적용하고, 두 발의 격발 점수 합계에 크랙을 한 번 적용합니다.</p><p>예: +8 구역에 두 발 → 한 발당 +8점, 합계 +16점 → 양수 10개와 음수 6개.</p>';
if(['reverse','swap','vest','secret','counter'].includes(t))x+=`<label>타겟 번호</label>${select('z',zones,c.z,j)}`;if(t==='swap')x+=`<label>교환 대상</label>${select('to',zones,c.to,j)}`;if(t==='counter')x+=`<label>저지할 카드</label>${select('target',[['','선택'],...TYPES.filter(t=>t!=='spy').map(t=>[t,name(t)])],c.target,j)}`;if(t==='bounty')x+=allocUI(c.mods,'mods',j);if(isBet(t))x+=allocUI(c.bets,'bets',j,Math.min(5,o.chips[t==='negative'?'neg':'pos']),false);return x}
function cardLine(c){let x=name(c.t);if(c.r)x+=' · R'+c.r;if(c.z!==undefined)x+=' · '+(c.z+1)+'번';if(c.to!==undefined)x+=' ↔ '+(c.to+1)+'번';if(c.target)x+=' · '+name(c.target);if(c.locked)x+=' · '+(c.used?'사용':'미사용');if(c.mods)x+=' · '+allocText(c.mods);if(c.bets)x+=' · '+allocText(c.bets);return x}function allocText(a){return a.map((v,i)=>v?`${i+1}번 ${fmt(v)}`:'').filter(Boolean).join(' / ')||'없음'}
function validCard(c){return c.t==='spy'?c.locked&&Number.isInteger(c.r)&&typeof c.used==='boolean':c.t==='bounty'?validAlloc(c.mods,1,3):c.t==='swap'?Number.isInteger(c.z)&&Number.isInteger(c.to)&&c.z!==c.to:c.t==='counter'?Number.isInteger(c.z)&&!!c.target:['reverse','vest','secret'].includes(c.t)?Number.isInteger(c.z):true}
function validDraft(o,d){if(d.cards.length!==3||!validBase(o,d.cards)||!validAlloc(d.grant,0,state.round===state.total?0:3))return false;return d.cards.every(validCard)}
function removableCard(card, draft, own) {
  return !card.locked && draft.cards.filter(c => c.t === card.t).length > own.mandatory[TYPES.indexOf(card.t)];
}

function cardPoolMarkup(o,d) {
  const cardButton = (type, stock, copy) => {
    const indices = d.cards.flatMap((card, index) => card.t === type ? [index] : []);
    const index = indices[copy];
    const chosen = index !== undefined;
    const canUse = chosen ? removableCard(d.cards[index],d,o) : d.cards.length < 3 && validBase(o,[...d.cards,{t:type}]);
    return btn('card', operationCards.face(type,name(type),stock > 1 ? (copy+1)+'/'+stock : '',chosen),
      `data-t="${type}" data-j="${chosen?index:-1}" aria-pressed="${chosen}" ${canUse?'':'disabled'}`, 'op-card');
  };
  const {types} = operationCards.groups[turnGroup];
  return types.flatMap(type => {
    const stock = o.stock[TYPES.indexOf(type)];
    return Array.from({length:stock},(_,copy) => cardButton(type,stock,copy));
  });
}

function pickOperationCard(button,index) {
  if (index >= 0) {
    updateDraft((d,o) => {
      if (d.cards[index] && removableCard(d.cards[index],d,o)) d.cards.splice(index,1);
    });
    return;
  }
  if (state.phase !== 'cards' || turnPanel !== 'group') return;
  const type = button.dataset.t;
  updateDraft((d,o) => {
    if (d.cards.length >= 3 || !validBase(o,[...d.cards,{t:type}])) return;
    turnIndex = d.cards.length;
    d.cards.push(newCard(type));
    gameAudio?.cue('card');
    turnPanel = type === 'reload' ? (d.cards.length === 3 ? 'review' : 'group') : 'effect';
    if (turnPanel !== 'group') return button.getBoundingClientRect();
  });
}

function reviewOnline(d) {
  return `<ol class="turn-summary">${d.cards.map(c=>`<li>${esc(cardLine(c))}</li>`).join('')}</ol>
    <p>다음 라운드 현상금 배분 ${esc(allocText(d.grant))}</p>`;
}

function onlineTurnPopup(o,d) {
  const back = btn('card-back','뒤로');
  const peek = {values:state.board,shot:o.choice.z,chips:o.chips};
  const showHistory=individual()&&state.history.length>0;
  if (turnPanel === 'group') {
    return turnUI.dialog(`${operationCards.groups[turnGroup].label} · ${d.cards.length}/3장`,
      turnUI.categories(operationCards.groups,turnGroup)+turnUI.cardPage(cardPoolMarkup(o,d),turnPage),back,turnGroup,peek,showHistory);
  }
  if (turnPanel === 'effect' && d.cards[turnIndex]) {
    const card = d.cards[turnIndex];
    return turnUI.dialog(`${name(card.t)} · 효과 설정`,fields(card,turnIndex,o),
      back+btn('card-effect-done','설정 완료',validCard(card)?'':'disabled','primary'),operationCards.groupFor(card.t),peek,showHistory);
  }
  if (turnPanel === 'review' && d.cards.length === 3) {
    return turnUI.dialog('작전 카드 확인',reviewOnline(d)+(validDraft(o,d)?'':'<p class="notice">뒤로를 눌러 미완료 카드의 효과를 설정하세요.</p>'),
      back+btn('plan',state.round<state.total?'다음 · 현상금 배분':'제출',validDraft(o,d)?'':'disabled','primary'),'',peek,showHistory);
  }
  return '';
}

function turnBack() {
  if (turnPanel === 'effect' && ownView() && getD(ownView()).cards.length === 3) turnPanel = 'review';
  else if (turnPanel === 'effect') turnPanel = 'group';
  else turnPanel = null;
  render();
}
function cardsUI(o){if(!o)return '<div class="panel">비밀 작전 진행 중</div>';let d=getD(o),edit=canEdit()&&!o.submitted;let status=o.submitted?'작전 확정 · 상대 대기':!canEdit()?'전술대장만 제출 가능':'';let selectedCards=o.submitted?o.plans:!canEdit()?(o.draft?.cards||o.locked):d.cards;return `<div class="panel team${o.i}"><h2 class="${cl(o.i)}">${team(o.i)} · 비밀 작전</h2>${chipDisplay(o)}<p>${individual()?'내 격발':'우리 격발'} ${o.choice.z+1}번 / ${o.ammo}발</p>${status?`<div class="notice">${status}</div>`:''}<div class="notice">필수 카드: ${TYPES.map((t,k)=>o.mandatory[k]?name(t)+' '+o.mandatory[k]+'장':'').filter(Boolean).join(' · ')||'없음'}</div>${edit?`<div class="row between"><h3>카드 선택</h3><b>${d.cards.length}/3장</b></div>
  ${turnUI.categories(operationCards.groups)}
  <ul class="turn-hand">${d.cards.map((c,j)=>`<li><b>${esc(cardLine(c))}</b><div class="row">
    ${btn('card-edit','효과 설정',`data-j="${j}"`)}
    ${btn('remove','취소',`data-j="${j}" ${removableCard(c,d,o)?'':'disabled'}`)}
  </div></li>`).join('')}</ul>
  <div class="row">${individual()?'':btn('draft','팀원에게 초안 공유')}
    ${btn('card-review','제출 검토',d.cards.length!==3?'disabled':'','primary')}
  </div>${onlineTurnPopup(o,d)}`:`<h3>남은 카드</h3><p>${TYPES.map((t,k)=>o.stock[k]?`${name(t)} ${o.stock[k]}장`:'').filter(Boolean).join(' · ')}</p><h3>팀 작전 ${o.submitted?'확정':'초안'}</h3>${selectedCards?.map(c=>`<p>${esc(cardLine(c))}</p>`).join('')||'<p>아직 공유된 초안 없음</p>'}`}</div>`}
function roundRecords(){
  const privateRounds=new Map((ownView()?.history||[]).map(h=>[h.round,h]));
  return state.history.map(h=>{
    const mine=privateRounds.get(h.round);
    return {...h,names:h.received.map((_,i)=>team(i)),
      own:mine&&{chips:mine.row.end,shot:mine.choice.z,
        cards:mine.plans.map((card,i)=>cardLine(card)+(mine.blocked.includes(i)?' · 저지됨':''))},
    };
  });
}
function publicReport(){const report=state.history.at(-1);return report?turnUI.publicReport(report.round,report.received,report.received.map((_,i)=>team(i))):''}
function rowInfo(r){return `<table><tbody><tr><td>사격 적중 합계</td><td>${fmt(r.hit)}</td></tr><tr><td>사격 양수칩 / 음수칩</td><td>${r.shotPos} / ${r.shotNeg}</td></tr><tr><td>양수칩 제출</td><td>${r.posOut}</td></tr><tr><td>양수베팅 지급</td><td>${r.mode==='positive'?2*r.win:0}</td></tr><tr><td>음수칩 제출</td><td>${r.negOut}</td></tr><tr><td>음수칩 반환</td><td>${r.mode==='negative'?r.stake-r.win:0}</td></tr><tr><td>양수칩 교환</td><td>${r.mode==='negative'?r.win:0}</td></tr><tr><td>이번 순득점</td><td>${fmt(r.delta)}</td></tr><tr><td>최종 보유 양수 / 음수</td><td>${r.end.pos} / ${r.end.neg}</td></tr><tr><td>공개 획득 칩</td><td>${r.publicReceived}</td></tr></tbody></table>`}
function resultUI(){let s=publicReport(),o=ownView();if(o?.result?.board)s+=turnUI.settledBoard(o.result.board,state.gm?undefined:o.result.choice.z);if(state.gm){let h=state.gm.settlement;s+=`<div class="panel"><div class="eyebrow">GM ONLY · 절대 공개 화면에 표시하지 마세요</div><h2>실물 칩 정산 지시</h2>${h.rows.map((r,i)=>`<div class="panel team${i}"><h3 class="${cl(i)}">${team(i)}</h3><div class="notice">사격 양수 ${r.shotPos}개 · 음수 ${r.shotNeg}개 지급${r.mode==='positive'?` / 양수칩 ${r.stake}개 회수 후 ${2*r.win}개 지급`:r.mode==='negative'?` / 음수칩 ${r.stake}개 회수 후 음수 ${r.stake-r.win}개 반환 및 양수 ${r.win}개 교환`:''}</div>${rowInfo(r)}${btn('chipDone',state.gm.chipDone[i]?'칩 정산 완료 ✓':'칩 정산 완료 확인',`data-i="${i}" ${state.gm.chipDone[i]?'disabled':''}`,'full')}</div>`).join('')}<details><summary>GM 작전 및 실제 현상금</summary>${fullHistory(h)}</details>${btn('next',state.round===state.total?'최종 결과 공개':'다음 라운드 시작',state.gm.chipDone.every(Boolean)?'':'disabled','primary full')}</div>`}else if(o){s+=`<div class="panel team${o.i}"><h2>${individual()?'내 비밀 정산':'우리 팀 비밀 정산'}</h2>${turnUI.chipSummary(o.result.row)}${o.result.plans.map((c,j)=>`<p>${esc(cardLine(c))}${o.result.blocked.includes(j)?' · 저지됨':''}</p>`).join('')}${canEdit()&&(state.mode==='multi'||individual()||tutorial)?btn('next',state.ready[o.i]?'준비 완료 · 상대 대기':state.round===state.total?'최종 공개 준비':'다음 라운드 준비',state.ready[o.i]?'disabled':'','primary full'):''}</div>`}return s}
function recapPlayer(i){
  const player=individual()&&state.members.find(member=>member.team===i);
  return player?team(i)+' · '+player.name:team(i);
}
function fullHistory(h, showTargets=false){return `<p>시작 현상금: ${h.base.join(' / ')}<br>사격 직전 실제 현상금: ${h.actual.join(' / ')}<br>다음 현상금: ${h.next.join(' / ')}</p>${showTargets?turnUI.targetRecap(h,recapPlayer,name):''}${h.rows.map((_,i)=>`<div class="panel team${i}"><h3 class="${cl(i)}">${team(i)} · ${h.shots[i][0]+1}번 × ${h.shots[i].length}발</h3>${h.plans[i].map((c,j)=>`<p>${esc(cardLine(c))}${h.blocks.some(b=>b[2]===i&&b[3]===j)?' · 저지됨':''}</p>`).join('')}<p>배분: ${esc(allocText(h.choices[i].grant))}</p>${rowInfo(h.rows[i])}</div>`).join('')}`}
function endUI(){let f=state.final;const best=Math.max(...f.score),leaders=f.score.flatMap((score,i)=>score===best?[team(i)]:[]);return `<div class="panel center"><div class="eyebrow">MATCH COMPLETE</div><h1>${leaders.length===1?leaders[0]+' 승리':individual()?'공동 1위 · '+leaders.join(' / '):'무승부'}</h1><div class="grid">${f.score.map((n,i)=>`<div><h3 class="${cl(i)}">${team(i)}</h3><div class="big">${fmt(n)}</div><small>양수 ${f.teams[i].pos} / 음수 ${f.teams[i].neg}</small></div>`).join('')}</div></div><div class="panel"><h2>전체 복기</h2>${f.history.map((h,i)=>`<details${i===f.history.length-1?' open':''}><summary>R${h.round} 작전 기록</summary>${fullHistory(h,true)}</details>`).join('')}${btn('export','경기 기록 JSON 저장')} ${link('/','새 경기')}</div>`}
function render(opening){if(!state)return;const sp=path==='/board';const o=ownView();const grantOpen=state.phase==='cards'&&turnPanel==='grant'&&o&&canEdit()&&!o.submitted;app.className=sp?'spectator':'';let html=`<div class="panel"><div class="row between"><div><div class="eyebrow">${state.mode==='gm'?'GM MATCH':tutorial?'튜토리얼':individual()?'온라인 개인전':'MULTIPLAYER'}</div><h2>R${state.round}/${state.total} · ${grantOpen?'현상금 배분':phaseLabel[state.phase]}</h2></div><div><small>ROOM</small><div class="code">${state.code}</div></div></div>${!grantOpen&&individual()?turnUI.historyButton(state.history.length):''}${!sp&&state.me?`<small>${esc(state.me.name)} · ${state.me.role==='gm'?'GM':team(state.me.team)+(individual()?'':state.me.captain?' 전술대장':' 팀원')}</small>`:''}</div>`;if(!grantOpen&&!sp&&state.gm&&['choice','cards'].includes(state.phase)){html+=`<div class="panel"><h3>GM 비공개 입력</h3><p class="muted">GM이 직접 입력할 팀을 선택하세요. 참가자가 온라인으로 제출해도 같은 경기로 반영됩니다.</p><div class="grid">${[0,1].map(i=>btn('team',team(i)+' 입력',`data-i="${i}"`,editTeam===i?'selected':'')).join('')}</div></div>`}if(state.phase==='lobby')html+=sp?people():lobby();else if(state.phase==='choice')html+=boardPublic()+choiceUI(sp?null:o);else if(state.phase==='cards')html+=grantOpen?turnUI.grantDesk(state.board,getD(o).grant,grantZone,validAlloc,{shot:o.choice.z,chips:o.chips},individual()&&state.history.length>0):boardPublic()+cardsUI(sp?null:o);else if(state.phase==='result')html+=sp?publicReport():resultUI();else html+=endUI();if(!grantOpen&&!individual()&&state.history.length&&state.phase!=='end')html+=`<details class="panel"><summary>이전 라운드 공개 지급량</summary>${state.history.map(h=>`<p>R${h.round} · ${h.received.map((n,i)=>team(i)+' '+n+'개').join(' / ')}</p>`).join('')}</details>`;if(!grantOpen&&!sp&&!individual()&&o?.history?.length&&state.phase!=='end')html+=`<details class="panel"><summary>${team(o.i)} 비밀 정산 기록</summary>${o.history.map(h=>`<details><summary>R${h.round} · ${fmt(h.row.delta)}점</summary>${turnUI.chipSummary(h.row)}${h.plans.map(c=>`<p>${esc(cardLine(c))}</p>`).join('')}</details>`).join('')}</details>`;if(!state.me&&!sp&&state.phase!=='end')html+='<div class="panel">참가 권한이 없습니다. 방장의 초대 링크를 사용하세요.</div>';app.innerHTML=html;if(turnPanel&&!grantOpen&&state.phase==='cards')turnUI.show(app,turnBack,opening);roundHistory.raise();gameAudio?.raise();tutorial?.guide(app,state,selected,state.phase==='cards'?getD(o):null,turnPanel,turnGroup,grantZone)}
function useState(x){if(x.revision<rev)return;if(state?.round===x.round&&state.phase==='choice'&&x.phase==='cards'&&(x.own||x.gm))gameAudio?.cue('operation');const k=x.round+':'+x.phase;if(k!==lastStage){selected=-1;turnPanel=null;grantZone=-1;lastStage=k}state=x;rev=x.revision;render()}
async function refresh(force=false){if(busy&&!force)return;try{let x=await api(endpoint('state'),undefined,path!=='/board');if(force||x.revision!==rev)useState(x)}catch(e){if(!state)app.innerHTML=`<div class="panel error">${esc(e.message)}<p><a href="/">홈으로</a></p></div>`;else note('연결 확인 중: '+e.message,true)}}
function connect(){clearTimeout(retryTimer);if(ws&&ws.readyState<2)return;const u=new URL(endpoint('ws'),location.href);u.protocol=location.protocol==='https:'?'wss:':'ws:';ws=new WebSocket(u);ws.onmessage=e=>{try{let x=JSON.parse(e.data);if(x.revision!==rev)refresh()}catch{}};ws.onclose=()=>{retryTimer=setTimeout(connect,3000)};ws.onerror=()=>ws.close()}
async function action(action,extra={}){if(busy)return;busy=true;try{if(tutorial){useState(tutorial.practice.apply(action,extra));return true}const p={action,round:state.round,phase:state.phase,team:ownView()?.i,...extra};useState(await api(endpoint('action'),p));return true}catch(e){note(e.message,true);if(!tutorial)await refresh(true);return false}finally{busy=false}}
function updateDraft(f){let o=ownView();if(!o||!canEdit()||o.submitted)return;let d=getD(o);const opening=f(d,o);saveD(o,d);render(opening)}
turnUI.enableBoardPeek(app);
const roundHistory = turnUI.roundHistory(app, roundRecords);
const gameAudio = path==='/board'?null:globalThis.Target180Audio?.mount(app,{
  base:new URL('/music/',location.href),
  onLobby:()=>location.assign('/'),
  onQuit:()=>{
    if(state&&!confirm('현재 게임 화면을 나갈까요? 방 링크로 다시 들어올 수 있습니다.'))return false;
    const mode=state?.mode;
    location.assign(mode==='ffa'?'/individual/':mode==='multi'?'/multi/':mode==='gm'?'/gm/':'/');
    return true;
  },
});

app.addEventListener('change',e=>{let j=Number(e.target.dataset.j),f=e.target.dataset.field;if(!f)return;updateDraft(d=>{let c=d.cards[j];if(!c||c.locked)return;c[f]=['r','z','to'].includes(f)?integer(e.target.value):e.target.value});document.getElementById(e.target.id)?.focus({preventScroll:true})});
app.addEventListener('click',async e=>{let b=e.target.closest('[data-act]');if(!b||b.disabled)return;let a=b.dataset.act,j=+b.dataset.j,z=+b.dataset.z,i=+b.dataset.i;try{
 if(a==='round-history'){roundHistory.open();return}
 if(a==='copy'){await navigator.clipboard.writeText(b.dataset.url);note('링크 복사 완료');return}if(a==='export'){let x=document.createElement('a');x.href=URL.createObjectURL(new Blob([JSON.stringify(state.final,null,2)],{type:'application/json'}));x.download='TARGET180_'+code+'.json';x.click();setTimeout(()=>URL.revokeObjectURL(x.href),1000);return}if(a==='team'){editTeam=i;selected=-1;turnPanel=null;render();return}if(a==='zone'){if(z!==selected)gameAudio?.cue('aim');selected=z;render();return}if(a==='shot'){if(tutorial||confirm((selected+1)+'번 구역에 격발을 확정할까요?'))await action('shot',{z:selected});return}if(a==='start'){await action('start');return}if(a==='next'){await action('next');return}if(a==='chipDone'){await action('chipDone',{team:i});return}if(a==='card'||a==='remove'){pickOperationCard(b,j);return}
 if(a==='card-category'){const opening=turnPanel?undefined:b.getBoundingClientRect();turnGroup=b.dataset.group;turnPage=0;turnPanel='group';render(opening);return}
 if(a==='card-page'){turnPage=Number(b.dataset.page);render();return}
 if(a==='card-edit'){turnIndex=j;turnGroup=operationCards.groupFor(getD(ownView()).cards[j].t);turnPage=0;turnPanel='effect';render(b.getBoundingClientRect());return}
 if(a==='card-back'){turnBack();return}
 if(a==='card-effect-done'){turnPanel=getD(ownView()).cards.length===3?'review':'group';render();return}
 if(a==='card-review'){turnPanel='review';render();return}
 if(['grant-zone','grant-adjust','grant-reset','grant-back','grant-submit'].includes(a)){
   const o=ownView();
   if(turnPanel!=='grant'||state.phase!=='cards'||state.round===state.total||!o||!canEdit()||o.submitted)return;
   if(a==='grant-zone'){
     if(Number.isInteger(z)&&z>=0&&z<state.board.length){grantZone=z;render();app.querySelector(`[data-act="grant-zone"][data-z="${z}"]`)?.focus();}
   }else if(a==='grant-back'){turnPanel=null;render();}
   else if(a==='grant-reset')updateDraft(d=>{d.grant=Z()});
   else if(a==='grant-adjust'){
     const delta=Number(b.dataset.d);
     if(grantZone!==-1&&Math.abs(delta)===1)updateDraft(d=>{
       const values=d.grant.slice();
       values[grantZone]+=delta;
       if(validAlloc(values))d.grant=values;
     });
     app.querySelector(`[data-act="grant-adjust"][data-d="${delta}"]:not(:disabled)`)?.focus({preventScroll:true});
   }else{
     const d=getD(o);
     if(validDraft(o,d)){saveD(o,d);await action('plan',{cards:d.cards,grant:d.grant});}
   }
   return;
 }
 if(a==='alloc'||a==='clear'){updateDraft((d,o)=>{let kind=b.dataset.kind,arr=d.cards[j][kind];if(a==='clear')arr.fill(0);else{let copy=arr.slice();copy[z]+=+b.dataset.d;let cap=kind==='bets'?Math.min(5,o.chips[d.cards[j].t==='negative'?'neg':'pos']):3;let ok=kind==='bets'?copy.every(x=>x>=0)&&sum(copy)<=cap:validAlloc(copy,0,cap);if(ok)arr[z]=copy[z]}});return}let o=ownView(),d=getD(o);if(a==='spy'){const c=d.cards[j];if(!confirm('염탐 조회 후에는 취소할 수 없습니다.'))return;saveD(o,d);await action('spy',{id:c.id,r:c.r,target:c.target});return}if(a==='draft'){saveD(o,d);if(await action('draft',{cards:d.cards,grant:d.grant}))note('같은 팀에 초안을 공유했습니다.');return}if(a==='plan'){if(turnPanel!=='review'||!validDraft(o,d))return;if(state.round<state.total){grantZone=-1;turnPanel='grant';render();app.querySelector('#grant-title')?.focus();}else{saveD(o,d);await action('plan',{cards:d.cards,grant:d.grant});}return}
 }catch(x){note(x.message,true)}});
if(path==='/target180')home();else if(path==='/tutorial'){
  import('./tutorial/app.js?v=settlement-board').then(({createTutorial})=>{
    tutorial=createTutorial($('#lesson-dialog'),$('#lesson-help'));
    useState(tutorial.practice.view());
  }).catch(error=>note(error.message,true));
}else if(path==='/individual/online')createUI('ffa');else if(path==='/multi'||path==='/gm')createUI(path.slice(1));else if(path==='/join')joinUI();else if(path==='/rules')app.innerHTML=`<div class="panel"><h1>온라인 규칙 요약</h1>${link('/rules/rules.txt','현재 규칙','button primary full')}<hr>${link('/rules/rulebook.pdf','이전 판 PDF','button full')}</div>`;else if(path==='/room'||path==='/board'){if(!/^[A-F0-9]{12}$/.test(code)){app.innerHTML='<div class="panel"><h2>방 코드 입력</h2><form id="openroom"><input name="room" required maxlength="12"><button class="primary full">열기</button></form></div>';$('#openroom').onsubmit=e=>{e.preventDefault();location.href=path+'/?room='+String(new FormData(e.target).get('room')).toUpperCase()}}else{refresh(true);connect();pollTimer=setInterval(()=>refresh(),8000)}}else home();
