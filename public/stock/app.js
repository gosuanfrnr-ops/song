import {
  stocks, accounts, gestures, totalRounds, startCash, influencePerRound, intelSources,
  createMarket, marketView, marketAction, playBots, tradeQuote, emptyOrders, emptyActions, actionCost,
} from './engine.js?v=trust-balance';
import {sceneImage,instagramAvatar,sceneFrame} from './feed-scenes.js?v=trade-list';
import {postReplies} from './replies.js?v=mobile-feed-grid';

const app=document.querySelector('#market');
const profile=document.querySelector('#feed-profile');
const url=new URL(location.href);
const code=(url.searchParams.get('room')||'').toUpperCase();
const online=url.searchParams.get('mode')==='online'||Boolean(code);
const invite=url.hash.slice(1);
const practiceKey='signal-market-practice-v1';
const keyName=id=>'signal-market-room-'+id;
const read=key=>{try{return localStorage.getItem(key)}catch{return null}};
const save=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const money=n=>n.toLocaleString('ko-KR');
const signed=n=>(n>0?'+':'')+String(n);
const color=n=>n>0?'up':n<0?'down':'flat';
const steps={trade:'거래',intel:'정보 탐색',action:'행동',result:'시세 공개',tip:'익명의 제보',end:'최종 정산'};
let game=null, view=null, busy=false, error='', phaseKey='', revision=0, socket=null;
let orders=emptyOrders(), actions=emptyActions();
let chartStock=0;
let chartRound=null, recentChart=false, detailOpen=false;
let orderSide='buy';
let orderQuantity='1';
let key=read(keyName(code));
const commentKey='signal-market-seen:'+(online?`${code}:${key}`:'practice');
let seenComments=new Set();
try { seenComments=new Set(JSON.parse(read(commentKey))??[]); } catch {}
try { if(!online&&url.searchParams.get('mode')==='practice')game=JSON.parse(read(practiceKey)); } catch {}

function button(act,label,attrs='',style=''){
  return `<button type="button" class="${style}" data-act="${act}" ${attrs}>${label}</button>`;
}

function countOptions(){
  return Array.from({length:10},(_,i)=>`<option value="${i+1}"${i===3?' selected':''}>${i+1}명</option>`).join('');
}

function primer(){
  return `<div class="rule-note"><details><summary>게임 규칙</summary>
    <p>미디어를 보고 주문하세요. 거래 턴 안에서 여러 번 체결할 수 있습니다. 모두 거래를 종료하면 네티즌력을 배분합니다. 정산 뒤 신문, 단톡방, 커뮤니티 중 한 곳의 단서를 확인합니다. 3·6·9라운드에는 영향력이 공개됩니다.</p>
    <p>SGJ와 CYC의 기본 영향력은 각각 15~50%입니다. 언론과 유튜버의 신뢰도는 100%입니다. 계정 특수 보도는 그 라운드의 영향력에만 반영됩니다.</p>
    <p>일반 SNS는 영향력과 신뢰도를 각각 15~35%, 합계 50%로 시작합니다. 종목 글에 시장이 반응할 확률은 유효 영향력이 정하고, 신뢰도는 미디어의 계정 보도와 제보에 쓰입니다. 신뢰도가 10% 이하면 정산에 +2%p, 90% 이상이면 −2%p의 자연 복귀가 적용됩니다. 차트는 라운드 정산이 끝나면 갱신됩니다.</p>
    <p>기본 영향력이 100%를 넘거나 0% 아래로 내려가면 다음 라운드에 계정 활동이 바뀝니다.</p>
    <p>1라운드는 종목 소식과 잡담으로 시작합니다. 2라운드부터 SNS에 영향력+와 영향력- 소식이 각각 10% 비율로 섞입니다.</p>
    <p>영향력이 바뀌면 과거 종목 글 최대 3개의 효과가 달라집니다. 영향력이 오르면 원래의 호재나 악재가 세지고, 내리면 약해집니다. 오래된 글의 영향은 작고 삭제된 글은 제외됩니다.</p>
    <p>라운드마다 네티즌력 ${influencePerRound}점을 받습니다. 남은 점수는 라운드가 끝나면 소멸합니다. 참가자들이 같은 능력치에 같은 방향으로 행동하면 최대 3%p가 보태집니다.</p>
    <p>시작 현금 ${money(startCash)}원. ${totalRounds}라운드 종료 시 현금과 주식 평가액의 합을 비교합니다.</p>
  </details></div>`;
}

function entry(){
  const mode=url.searchParams.get('mode');
  if(!mode&&!code){
    return `<section class="market-entry">
      <div class="entry-intro"><h1>엉망진창 거래소-개미전쟁</h1><p>뉴스를 읽고, 주문을 내고, 시장의 반응을 확인하세요.</p></div>
      <div class="entry-modes">
        <a href="?mode=practice"><b>봇전 연습</b><span>혼자 또는 봇과 1~10인</span></a>
        <a href="?mode=online"><b>온라인</b><span>초대 링크로 1~10인</span></a>
      </div>
    </section>${primer()}`;
  }
  const fields=code?'':`<label>참가 인원<select name="size">${countOptions()}</select></label>`;
  return `<section class="market-entry form-entry"><a href="/stock/">‹ 모드 선택</a>
    <h1>${code?'초대받은 방':online?'온라인 방 만들기':'봇전 연습'}</h1>
    <form data-form="${code?'join':online?'create':'practice'}">
      <label>이름<input name="name" maxlength="24" required value="${online?'':'나'}" autocomplete="nickname"></label>${fields}
      ${code?`<p>방 코드 ${esc(code)}</p>`:''}
      <button class="primary">${code?'입장':online?'방 만들기':'연습 시작'}</button>
    </form>
    ${!online&&read(practiceKey)?button('resume','저장된 연습 이어하기'):''}
  </section>${primer()}`;
}

function lobby(){
  return `<section class="market-entry form-entry"><h1>온라인 대기실</h1>
    <p>방 ${view.code} · ${view.names.length}/${view.capacity}명</p>
    <ol class="room-names">${view.names.map((name,i)=>`<li>${esc(name)}${i===0?' · 방장':''}</li>`).join('')}</ol>
    ${view.host?`<label>초대 링크<input id="market-invite" readonly value="${esc(location.origin+'/stock/?mode=online&room='+view.code+'#'+view.invite)}"></label>
      <div class="inline-actions">${button('copy','초대 링크 복사')}${button('start','경기 시작',view.names.length===view.capacity?'':'disabled','primary')}</div>`:'<p>방장의 시작을 기다리는 중</p>'}
  </section>`;
}

const presenterTiles=new Map([
  ['하루한컷 민결',0],['주방 밖 도셰프',1],['퇴근요정 솔비트',2],
  ['도파민 상황판',3],['캡처보관소 7번',4],['댓글캐는 밤토끼',5],
]);

function broadcast(){
  const {symbol,title,name,kind,format,cause,caption,trust}=view.broadcast;
  const local=symbol===null&&!cause;
  const news=kind==='news';
  const outlet=news?(name==='CYC'?' outlet-cyc':' outlet-sgj'):'';
  const tile=presenterTiles.get(name)??(kind==='recap'?3:0);
  const label=cause?influenceTopic(cause.sign):local?'생활 소식':news?'속보':'방송 요약';
  const labelAttrs=cause?` class="influence-tag" data-trend="${cause.sign}"`:'';
  return `<section class="market-broadcast media-${kind}${outlet}" aria-labelledby="media-title">
    ${news?'':`<div class="media-portrait" role="img" aria-label="${esc(name)} 진행자" style="--presenter-x:${tile%3*50}%;--presenter-y:${Math.floor(tile/3)*100}%"></div>`}
    <div class="broadcast-top"><strong id="media-title">${news?'':'<span class="video-service">유튜브 · 방송 스틸</span>'}${esc(name)}${news?' <i>LIVE</i>':''}</strong>
      <div class="broadcast-metrics"><span class="media-trust">${news?'✓ ':''}신뢰도 <b>${trust}%</b></span>
      ${kind==='creator'?'<div class="crowd" aria-hidden="true"><i>🙌</i><i>🙌</i><i>🙌</i></div>':''}</div>
    </div>
    ${news?`<div class="news-visual" role="img" aria-label="${esc(name)} 뉴스 앵커와 스튜디오">
      ${local?`<div class="broadcast-local off-topic-tile" aria-hidden="true" style="--idle-x:${title.includes('고라니')?200/3:100}%;--idle-y:100%"></div>`:''}
    </div>`:''}
    <div class="broadcast-caption"><div><small${labelAttrs}>${label}</small><span>${esc(format)} · R${view.round}</span></div>
    <h2>${esc(title)}</h2>${caption?`<p>${esc(caption)}</p>`:''}</div>
  </section>`;
}

const profileTabs=['사진첩','블로그','타래','미니홈피','익명 게시판','개미 갤러리'];
const owner=index=>view.owners?.[index]||accounts[index].handle;
const gestureMarks={compliments:'💬',likes:'♥',reposts:'↻',insults:'✕',reports:'⚑',praise:'✦',dislikes:'▼',negative:'−'};
const influenceTopic=trend=>trend>0?'영향력+':'영향력-';

function spriteStyle(file,cols,rows,index){
  const x=cols===1?0:(index%cols)*100/(cols-1);
  const y=rows===1?0:Math.floor(index/cols)*100/(rows-1);
  return `background-image:url('./${file}.jpg');background-size:${cols*100}% ${rows*100}%;background-position:${x}% ${y}%`;
}

function avatarStyle(account){
  return account===0?` style="${spriteStyle(...instagramAvatar(owner(account)))}"`:'';
}

function postThumbnail(post,interactive=true){
  const account=post.account;
  const image=sceneImage(post,view?owner(account):undefined);
  const {file,alt}=image;
  const {ratio,size,position}=sceneFrame(image);
  const style=`--scene-ratio:${ratio};background-image:url('./${file}.jpg');background-size:${size};background-position:${position}`;
  const photo=`<span class="scene-photo" role="img" aria-label="${esc(alt)}" style="${style}"></span>`;
  if(!interactive)return photo;
  return `<button type="button" class="scene-link" data-profile="${account}" aria-haspopup="dialog"
    aria-label="${esc(owner(account))} 게시물 보기">${photo}</button>`;
}

function influenceBrief(){
  const reveal=view.influenceReveal;
  if(!reveal)return '';
  return `<aside class="influence-brief" aria-label="영향력 특별 공개">
    <div class="section-title"><h2>영향력 특별 공개</h2><span>R${reveal.round} 정산 기준</span></div>
    <dl><div><dt>SGJ</dt><dd>${reveal.sgj}%</dd></div>${reveal.cyc===undefined?'':`<div><dt>CYC</dt><dd>${reveal.cyc}%</dd></div>`}${reveal.social.map((n,i)=>
      `<div><dt>${accounts[i].platform}</dt><dd>${n}%</dd></div>`).join('')}</dl>
  </aside>`;
}

function reactionSummary({likes=0,dislikes=0,reposts=0,insults=0,compliments=0,reports=0,praise=0,negative=0}={},auto=0){
  return `<div class="profile-reactions"><span>♥ 좋아요 <b>${likes}</b></span>
    <span>↗ 리포스트 <b>${reposts}</b></span><span>댓글 <b>${insults+compliments+praise+negative+auto}</b></span><span>⚑ 신고 <b>${reports}</b></span>${dislikes?`<span>싫어요 <b>${dislikes}</b></span>`:''}</div>`;
}

const newComments=post=>(post.comments??[]).filter(comment=>comment.round===view.round&&!seenComments.has(comment.id));

function commentThread(post,round){
  const replies=[...(post.comments??[]).slice().reverse(),...postReplies(post,round)];
  if(!replies.length)return '';
  const unread=new Set(newComments(post).map(comment=>comment.id));
  return `<ul class="profile-comments" aria-label="댓글 목록">${replies.map(reply=>`<li ${unread.has(reply.id)?`data-new-id="${reply.id}"`:''}>
    <div><b>${esc(reply.name)}</b> ${reply.trend?`<small class="influence-tag" data-trend="${reply.trend}">${reply.trend>0?'↑':'↓'} ${influenceTopic(reply.trend)}</small>`:
      reply.kind?`<small>${gestures.find(gesture=>gesture.id===reply.kind)?.label??'루머'}${reply.copies>1?' · '+reply.copies+'건':''}</small>`:''}
    ${unread.has(reply.id)?'<b class="new-badge" data-comment-new>NEW</b>':''}</div>
    <p>${esc(reply.text)}</p>
  </li>`).join('')}</ul>`;
}

function profileEntry(post, round, expanded=false){
  const chest=accounts[post.account], stock=stocks[post.symbol];
  const title=post.voice||post.title;
  if(post.deleted)return `<article class="profile-entry profile-account-event ${chest.color}"><div class="profile-copy"><small>R${round}</small><p>삭제된 게시글입니다.</p></div></article>`;
  if(post.accountEvent)return `<article class="profile-entry profile-account-event ${chest.color}">
    <div class="profile-copy"><small>R${round} · 계정 소식</small><h3>${esc(title)}</h3><p>${esc(post.caption)}</p>${reactionSummary()}</div>
  </article>`;
  return `<article class="profile-entry ${chest.color}">
    ${postThumbnail(post,false)}
    <div class="profile-copy"><small>R${round} · ${post.accountTrend?influenceTopic(post.accountTrend):stock?.name||'잡담'}</small>
    ${newComments(post).length?'<b class="new-badge" data-post-new>NEW 댓글</b>':''}<h3>${esc(title)}</h3>
    ${reactionSummary(post.reactions,post.comments?.length)}
    ${expanded?`<div data-auto-read><p>${esc(post.caption)}</p>${commentThread(post,round)}</div>`:
      `<details data-read-post><summary>본문과 댓글 보기</summary><p>${esc(post.caption)}</p>${commentThread(post,round)}</details>`}
    </div></article>`;
}

function markComments(container){
  const entries=container?.querySelectorAll?.('[data-new-id]');
  if(!entries?.length)return;
  for(const entry of entries)seenComments.add(entry.dataset.newId);
  save(commentKey,JSON.stringify([...seenComments]));
  container.closest('.profile-entry')?.querySelector('[data-post-new]')?.remove();
  for(const entry of entries)entry.querySelector?.('[data-comment-new]')?.remove();
  const touched=new Set(Array.from(entries,entry=>entry.dataset.newId));
  for(const item of profile?.querySelectorAll?.('[data-new-id]')??[]){
    if(!touched.has(item.dataset.newId))continue;
    item.querySelector('[data-comment-new]')?.remove();
    item.closest('.profile-entry')?.querySelector('[data-post-new]')?.remove();
  }
  for(const badge of app.querySelectorAll?.('[data-account-unread]')??[]){
    const account=Number(badge.dataset.accountUnread);
    if(!view.history.some(row=>row.posts?.some(post=>post.account===account&&newComments(post).length)))badge.remove();
  }
}

function showProfile(index){
  const info=accounts[index];
  if(!profile||!info||!view)return;
  const currentReport=view.history.at(-1)?.round===view.round?view.history.at(-1):null;
  const entries=[
    currentReport||{round:view.round,posts:view.posts,accountEvents:view.accountEvents},
    ...view.history.filter(h=>h.round<view.round&&h.posts).slice().reverse(),
  ].flatMap(({round,posts,accountEvents=[]})=>[
    ...accountEvents.map(event=>({...event,accountEvent:true})),...posts,
  ].filter(post=>post.account===index).map(post=>({round,post})));
  profile.className='feed-profile '+info.color;
  profile.innerHTML=`<div class="profile-header">
    <strong>${info.platform} / ${profileTabs[index]}</strong><form method="dialog"><button>시장으로 돌아가기</button></form>
  </div><div class="profile-hero">
    <div class="profile-symbol account-avatar" aria-hidden="true"${avatarStyle(index)}></div><div>
      <h2 id="feed-profile-title">${esc(owner(index))}</h2><p>${entries.length}개 게시물 · R${entries.at(-1)?.round||view.round}~R${view.round}</p>
    </div></div>
    <nav class="profile-tabs" aria-label="계정 둘러보기">${accounts.map((a,i)=>`<button type="button" data-profile="${i}" aria-current="${i===index?'page':'false'}">${a.platform}</button>`).join('')}</nav>
    <div class="profile-archive">${entries.map(({post,round},i)=>profileEntry(post,round,i===0)).join('')}</div>`;
  if(!profile.open)profile.showModal();
  markComments(profile.querySelector?.('[data-auto-read]'));
  profile.scrollTop=0;
}

function replaySummary(report){
  if(!report?.replays?.length)return '';
  return `<section class="market-panel replay-summary"><h2>다시 퍼진 종목 글</h2><ul>${report.replays.map(({account,trend,posts})=>
    `<li><button type="button" data-profile="${account}" aria-haspopup="dialog">${accounts[account].platform} · ${esc(owner(account))} ↗</button>
      <strong class="influence-tag" data-trend="${trend}">${influenceTopic(trend)}</strong><span>${posts.map(({round,symbol,trend:pressure})=>
        `<span class="${color(pressure??trend)}">R${round} ${stocks[symbol].name} ${(pressure??trend)>0?'↑':'↓'}</span>`).join(' · ')}</span></li>`).join('')}</ul></section>`;
}

function social(){
  const editable=view.phase==='action'&&!view.players[view.own.i].ready;
  const left=Math.max(0,view.own.gauge-actionCost(actions));
  const report=view.history.at(-1);
  const posts=report?.round===view.round?report.posts:view.posts;
  return `<section class="social-section" id="market-feed"><div class="section-title"><h2>시장 피드</h2>${view.phase==='action'?`<span class="gauge">남은 네티즌력 <b>${left}점</b></span>`:''}</div>
    <div class="social-grid">${posts.map((post,i)=>{
      const info=accounts[post.account];
      const legacyEvent=view.accountEvents?.find(event=>event.account===post.account);
      const hasNew=view.history.some(row=>row.posts?.some(old=>old.account===post.account&&!old.deleted&&newComments(old).length));
      if(post.deleted)return '<article class="social-card"><p>삭제된 게시글입니다.</p></article>';
      return `<article class="social-card ${info.color}">
        <button type="button" data-profile="${post.account}" class="profile-link" aria-haspopup="dialog" aria-label="${info.platform} ${esc(owner(post.account))} 지난 글 보기">
          <span class="account"><i class="account-avatar" aria-hidden="true"${avatarStyle(post.account)}></i><b>${info.platform}</b><span>${esc(owner(post.account))} ↗</span>${hasNew?`<b class="new-badge" data-account-unread="${post.account}">NEW 댓글</b>`:''}</span>
        </button>
        ${postThumbnail(post)}
        <div class="social-body">${stocks[post.symbol]?`<small class="company-tag">${stocks[post.symbol].name}</small>`:''}${post.accountTrend?`<small class="influence-tag" data-trend="${post.accountTrend}">${influenceTopic(post.accountTrend)}</small>`:
          i>=4?`<small class="forum-topic">${post.symbol===null?'잡담':'이용 후기'}</small>`:''}
        <h3>${esc(post.voice||post.title)}</h3><p class="post-caption">${esc(post.caption)}</p>
        ${legacyEvent?`<p class="legacy-account-story"><b>${esc(legacyEvent.title)}</b> ${esc(legacyEvent.caption)}</p>`:''}
        ${reactionSummary(post.reactions,post.comments?.length)}
        ${editable?`<div class="gesture-grid" role="group" aria-label="${info.platform} 계정 영향력·신뢰도 배분">${gestures.map((g,j)=>button('gesture',
          `<span aria-hidden="true">${gestureMarks[g.id]}</span> ${g.label} <b>${g.stat==='trust'?'신뢰도':'영향력'} ${signed(g.points)}%p</b><small>${g.cost}점${actions[i][j]?` · ×${actions[i][j]}`:''}</small>`,
          `data-i="${i}" data-j="${j}" ${left<g.cost?'disabled':''}`,g.points>0?'support-gesture':'oppose-gesture')).join('')}</div>
          ${actions[i].some(Boolean)?button('clear-gesture','이 계정 배분 취소',`data-i="${i}"`,'quiet'):''}`:''}
        </div>
      </article>`;
    }).join('')}</div>
    ${editable?`<div class="round-control"><span>남은 게이지는 행동 확정 시 소멸합니다.</span>${button('influence','행동 확정','','primary')}</div>`:''}
  </section>`;
}

function watchBoard(){
  const canWatch=['trade','action'].includes(view.phase);
  const selected=view.players[view.own.i].watch;
  const byStock=stocks.map((stock,i)=>({
    ...stock, i, names:view.players.filter(p=>p.watch===i).map(p=>esc(p.name)),
  }));
  if(!canWatch&&!byStock.some(stock=>stock.names.length))return '';
  return `<section class="watch-board"><div class="section-title"><h2>관심 종목</h2><span>참가자와 관심을 공유합니다</span></div>
    <div class="watch-picks">${byStock.filter(stock=>canWatch||stock.names.length).map(stock=>`
      ${canWatch?button('watch',`${stock.symbol}${stock.names.length?` <b>${stock.names.length}</b>`:''}`,
        `data-i="${stock.i}" aria-pressed="${selected===stock.i}" aria-label="${stock.name} 관심 종목 공유"`):
        `<span>${stock.symbol} <b>${stock.names.length}</b></span>`}`).join('')}</div>
    <div class="watch-names">${byStock.filter(stock=>stock.names.length).map(stock=>
      `<span><b>${stock.symbol}</b> ${stock.names.join(', ')}</span>`).join('')}</div>
  </section>`;
}

function quote(nextOrders=orders){
  return tradeQuote(view.own.cash,view.own.shares,view.prices,nextOrders);
}

function canTrade(){
  return view?.phase==='trade'&&!view.players[view.own.i].ready;
}

function selectOrderStock(index){
  chartStock=index;
  const staged=orders[index];
  if(staged)orderSide=staged>0?'buy':'sell';
  orderQuantity='1';
  chartRound=null;
}

function orderCapacity(){
  const available=quote().cash;
  const limit=orderSide==='sell'?view.own.shares[chartStock]+orders[chartStock]:Math.floor(available/view.prices[chartStock]);
  const orderLimit=10_000+(orderSide==='sell'?orders[chartStock]:-orders[chartStock]);
  return {available:Math.max(0,available),limit:Math.max(0,Math.min(orderLimit,limit))};
}

function orderPreview(){
  const quantity=Number(orderQuantity), {limit}=orderCapacity();
  const amount=quantity*view.prices[chartStock];
  if(!limit)return {amount,error:orderSide==='sell'?'매도할 수 있는 주식이 없습니다.':'주문 가능 현금이 부족합니다.'};
  if(!Number.isInteger(quantity)||quantity<1||quantity>limit){
    return {amount,error:quantity>limit?`최대 ${limit}주까지 주문할 수 있습니다.`:'수량을 입력하세요.'};
  }
  const next=orders.slice();
  next[chartStock]+=orderSide==='buy'?quantity:-quantity;
  try{return {amount,next,cash:quote(next).cash};}
  catch(e){return {amount,error:e.message};}
}

function orderEstimate({amount,cash,error}){
  return `<span>예상 ${orderSide==='buy'?'매수':'매도'} 금액</span><strong>${money(amount)}원</strong>
    ${error?`<small>${esc(error)}</small>`:`<small>체결 후 현금 ${money(cash)}원</small>`}`;
}

function filledOrders(){
  const fills=view.own.tradeFills;
  if(!fills)return '';
  const lines=stocks.flatMap(({name},i)=>[
    ...(fills.buy[i]?[`${name} 매수 ${fills.buy[i]}주`]:[]),...(fills.sell[i]?[`${name} 매도 ${fills.sell[i]}주`]:[]),
  ]);
  return lines.length?`<div class="trade-fills"><h3>이번 턴 체결 내역</h3><p class="filled-orders">${lines.join(' · ')}</p></div>`:'';
}

function holdingsStrip(){
  const held=stocks.flatMap(({name},i)=>view.own.shares[i]?[{name,quantity:view.own.shares[i]}]:[]);
  return `<section class="holdings-strip" aria-label="내 보유 종목"><h3>내 보유 종목 <small>${held.length}개</small></h3>
    ${held.length?`<ul>${held.map(({name,quantity})=>`<li>${name} <b>${money(quantity)}주</b></li>`).join('')}</ul>`:'<p>보유 중인 주식이 없습니다.</p>'}</section>`;
}

function stockOrderList(changes){
  return `<ul class="stock-orders" aria-label="종목 시세와 빠른 주문">${stocks.map(({name,symbol},i)=>{
    const held=view.own.shares[i], staged=orders[i], change=changes[i];
    return `<li class="stock-order-row${held?' is-held':''}" data-quote-row="${i}">
      ${button('order-stock',`<b>${name}</b><small>${symbol} <span class="row-chart-label" aria-hidden="true">차트 ›</span></small>`,
        `data-i="${i}" aria-label="${name} 차트 보기" aria-pressed="${i===chartStock}"`,'quote-stock')}
      <div class="row-price"><b>${money(view.prices[i])}원</b>
        <small class="${color(change)}">${change===undefined?'기준가':signed(change)+'%'}</small></div>
      <div class="row-holding"><span>보유 <b>${money(held)}주</b></span>
        ${staged?`<small class="${staged>0?'up':'down'}">담은 ${staged>0?'매수':'매도'} ${money(Math.abs(staged))}주</small>`:''}</div>
      <div class="row-order-buttons" role="group" aria-label="${name} 빠른 주문">
        ${[-1,1].map(delta=>button('list-order',delta<0?'−':'+',
          `data-i="${i}" data-d="${delta}" aria-label="${name} ${delta<0?'매도':'매수'} 방향 1주 조절" ${draftOrder(i,delta)?'':'disabled'}`,
          delta<0?'row-sell':'row-buy')).join('')}
      </div>
    </li>`;
  }).join('')}</ul>`;
}

function tradeDesk(chart){
  if(view.phase!=='trade')return '';
  if(!canTrade()){
    const ready=view.players.filter(player=>player.ready).length;
    return `<section class="market-panel trade-desk trade-locked" id="trade-desk"><div>
      <h2>거래 턴 종료</h2><span>보유 현금 <b>${money(view.own.cash)}원</b></span>${filledOrders()}</div>
      <p role="status">거래 종료 ${ready}/${view.players.length}명 · 다른 참가자 대기 중</p>
    </section>`;
  }
  const price=view.prices[chartStock];
  const {available,limit}=orderCapacity();
  const preview=orderPreview(), buying=orderSide==='buy';
  const holdings=view.own.shares[chartStock];
  const changes=view.history.at(-1)?.changes??[];
  const queued=orders.flatMap((amount,i)=>amount?[{amount,i}]:[]);
  return `<section class="market-panel trade-desk ${detailOpen?'detail-open':'list-open'}" id="trade-desk" aria-label="주식 거래">
    <div class="trade-layout"><div class="trade-quotes"><div class="quotes-heading"><h2 id="trade-title">종목 시세</h2><a href="#order-cart">장바구니 (${queued.length})</a></div>
    ${holdingsStrip()}
    <p class="quick-order-note">− 매도 방향 · + 매수 방향 <span>확정 후 체결</span></p>
    ${stockOrderList(changes)}</div>
    <div class="order-workspace"><div class="detail-nav">${button('order-list','‹ 종목 목록')}<a href="#order-title">주문 ↓</a><a href="#order-cart">장바구니 (${queued.length})</a></div>${marketChart(chart)}<form class="order-ticket ${orderSide}" data-form="order-entry"><header class="ticket-heading"><div><h2 id="order-title">주식 주문</h2>
      <select id="order-stock" aria-label="주문 종목">${stocks.map((item,i)=>
        `<option value="${i}"${i===chartStock?' selected':''}>${item.name} · ${item.symbol}</option>`).join('')}</select></div>
      <div class="ticket-price"><small>현재가</small><strong class="${color(changes[chartStock])}">${money(price)}원</strong></div></header>
      <div class="order-sides" role="group" aria-label="주문 방향">
        ${button('order-side','매수',`data-side="buy" aria-pressed="${buying}"`,'buy-side')}
        ${button('order-side','매도',`data-side="sell" aria-pressed="${!buying}"`,'sell-side')}
      </div>
      <dl class="ticket-balances"><div><dt>주문 가능 현금</dt><dd>${money(available)}원</dd></div>
        <div><dt>보유</dt><dd>${holdings}주</dd></div><div><dt>담은 주문</dt><dd>${orders[chartStock]?((orders[chartStock]>0?'매수 ':'매도 ')+Math.abs(orders[chartStock])+'주'):'없음'}</dd></div><div><dt>${buying?'매수':'매도'} 가능</dt><dd>${limit}주</dd></div></dl>
      <label for="order-quantity">주문 수량</label><div class="order-quantity">
        ${button('order-step','−','data-d="-1" aria-label="수량 1주 줄이기"')}
        <input id="order-quantity" type="text" inputmode="numeric" maxlength="5" autocomplete="off" value="${orderQuantity}"><span>주</span>
        ${button('order-step','+','data-d="1" aria-label="수량 1주 늘리기"')}
      </div>
      <div class="quantity-shortcuts" role="group" aria-label="빠른 수량 선택">
        ${[[1,'1주'],[10,'10주'],[Math.ceil(limit*.25),'25%'],[Math.ceil(limit*.5),'50%'],[limit,'최대']].map(([size,label])=>
          button('order-preset',label,`data-size="${size}" ${size>0&&size<=limit?'':'disabled'}`)).join('')}
      </div>
      <div class="order-estimate" id="order-estimate" aria-live="polite">${orderEstimate(preview)}</div>
      <button class="order-stage" id="order-stage" type="submit" ${preview.next?'':'disabled'}>${buying?'매수':'매도'} 주문 담기</button>
    </form>
    </div></div><div class="order-batch" id="order-cart"><h3>장바구니</h3>
      ${queued.length?`<ul>${queued.map(({amount,i})=>`<li><b>${stocks[i].name}</b><span class="${amount>0?'up':'down'}">${amount>0?'매수':'매도'} ${Math.abs(amount)}주</span><div class="cart-steps">${[-1,1].map(d=>button('cart-step',d<0?'−':'+',`data-i="${i}" data-d="${d}" aria-label="${stocks[i].name} 주문 1주 ${d<0?'줄이기':'늘리기'}" ${cartChange(i,d)?'':'disabled'}`)).join('')}</div>
        <span>${money(Math.abs(amount)*view.prices[i])}원</span>${button('order-remove','취소',`data-i="${i}" aria-label="${stocks[i].name} 주문 취소"`)}</li>`).join('')}</ul>`:'<p>담은 주문이 없습니다.</p>'}
      ${error?`<p class="order-warning">${esc(error)}</p>`:''}<div class="batch-confirm">
      ${queued.length?`<span>매수 ${money(queued.reduce((n,{amount,i})=>n+Math.max(0,amount)*view.prices[i],0))}원 · 매도 ${money(queued.reduce((n,{amount,i})=>n+Math.max(0,-amount)*view.prices[i],0))}원</span><span>확정 후 현금 <b>${money(quote().cash)}원</b></span>${button('trade',`주문 ${queued.length}건 확정`,'','primary')}`:''}
      ${button('endTrade','거래 턴 종료',queued.length?'disabled':'',queued.length?'':'primary')}</div>
      ${filledOrders()}
    </div></section>`;
}

function draftOrder(i,delta){
  if(!stocks[i]||!Number.isInteger(delta))return null;
  const next=orders.slice();
  next[i]+=delta;
  try{quote(next);return next}catch{return null}
}
function cartChange(i,d){
  if(!orders[i])return null;
  return draftOrder(i,Math.sign(orders[i])*Math.max(-Math.abs(orders[i]),d));
}
function chartData(){
  const start=view.history[0]?.before?.[chartStock]??view.prices[chartStock];
  const allPoints=[{round:0,price:start},...view.history.map(({round,prices})=>({round,price:prices[chartStock]}))];
  const points=recentChart?allPoints.slice(-5):allPoints;
  const prices=allPoints.map(point=>point.price);
  const low=Math.min(...prices), high=Math.max(...prices);
  const padding=Math.max(1_000,(high-low)*.12);
  const min=Math.max(0,Math.floor((low-padding)/1_000)*1_000);
  const max=Math.ceil((high+padding)/1_000)*1_000;
  const x=i=>points.length===1?50:4+92*i/(points.length-1);
  const previous=view.history.at(-1)?.before?.[chartStock]??start;
  const price=view.prices[chartStock];
  const difference=price-previous;
  const change=Number((difference/previous*100).toFixed(1));
  const selected=Math.max(0,chartRound===null?points.length-1:points.findIndex(point=>point.round===chartRound));
  return {points,min,max,x,change,difference,price,high,low,selected};
}

function marketChart({points,min,max,x,change,difference,price,high,low,selected}){
  const label=({round})=>round?`R${round}`:'시작';
  const history=points.map(point=>`${label(point)} ${money(point.price)}원`).join(', ');
  const ticks=Math.min(4,points.length);
  const labels=Array.from({length:ticks},(_,i)=>ticks===1?0:Math.round(i*(points.length-1)/(ticks-1)));
  const stock=stocks[chartStock];
  const shares=view.own.shares[chartStock], basis=view.own.basis?.[chartStock];
  const hasBasis=shares>0&&basis!=null;
  const profit=hasBasis?Math.round(shares*price-basis):0;
  const profitRate=hasBasis?Number(((shares*price/basis-1)*100).toFixed(1)):0;
  return `<section class="price-chart" id="stock-chart"><div class="section-title"><h2 id="chart-heading" tabindex="-1">주가 차트</h2>
    <label for="chart-stock" class="chart-picker"><span>종목</span><select id="chart-stock">${stocks.map((stock,i)=>
      `<option value="${i}"${i===chartStock?' selected':''}>${stock.name} · ${stock.symbol}</option>`).join('')}</select></label></div>
    <div class="chart-headline"><span>${stock.name} <small>${stock.symbol}</small></span>
      <div class="chart-summary"><b class="${color(difference)}">${money(price)}원</b>
      <span class="${color(difference)}">${points.length>1?`전 라운드 대비 ${difference>0?'+':''}${money(difference)}원 (${signed(change)}%)`:'시작가'}</span></div></div>
    <div class="chart-period">${button('chart-period','전체',`data-size="0" aria-pressed="${!recentChart}"`)}${button('chart-period','최근 5개',`data-size="5" aria-pressed="${recentChart}"`)}</div>
    <div class="chart-layout"><div class="chart-price-axis" aria-hidden="true">
      ${[max,(min+max)/2,min].map(price=>`<span>${money(price)}원</span>`).join('')}
    </div><div class="chart-plot ${color(difference)}">
      <canvas id="price-plot" width="960" height="320" role="img" aria-label="${stocks[chartStock].name} 주가 · ${history}"></canvas>
      <div class="chart-round-axis" aria-hidden="true">${labels.map(i=>`<span style="left:${x(i)}%">${label(points[i])}</span>`).join('')}</div>
    </div></div>
    <div class="chart-inspect"><label for="chart-round">라운드 <select id="chart-round">${points.map((point,i)=>
      `<option value="${point.round}"${i===selected?' selected':''}>${label(point)}</option>`).join('')}</select></label>
      <output aria-live="polite">${money(points[selected].price)}원</output></div>
    <dl class="chart-stats">
      <div><dt>최고가</dt><dd>${money(high)}원</dd></div><div><dt>최저가</dt><dd>${money(low)}원</dd></div>
      <div><dt>보유</dt><dd>${shares}주</dd></div><div><dt>평균 매입가</dt><dd>${hasBasis?money(Math.round(basis/shares))+'원':shares?'기록 없음':'—'}</dd></div>
      <div><dt>평가손익</dt><dd class="${color(profit)}">${hasBasis?(profit>0?'+':'')+money(profit)+'원':'—'}</dd></div>
      <div><dt>수익률</dt><dd class="${color(profit)}">${hasBasis?signed(profitRate)+'%':'—'}</dd></div>
    </dl>
    <details class="chart-history"><summary>라운드별 주가 기록</summary><ol>${points.slice().reverse().map(point=>`<li><span>${label(point)}</span><b>${money(point.price)}원</b></li>`).join('')}</ol></details>
  </section>`;
}

function drawPriceChart({points,min,max,x,selected}){
  const canvas=app.querySelector('#price-plot');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const {width,height}=canvas;
  const y=price=>height*(max-price)/(max-min);
  const point=points[selected];
  const line=getComputedStyle(canvas).color;
  ctx.lineWidth=5;
  ctx.strokeStyle=line;
  ctx.lineJoin='round';
  ctx.lineCap='round';
  ctx.beginPath();
  points.forEach((point,i)=>{
    const position=[width*x(i)/100,y(point.price)];
    if(i===0)ctx.moveTo(...position);
    else ctx.lineTo(...position);
  });
  if(points.length>1)ctx.stroke();
  const focusX=width*x(selected)/100;
  if(points.length>1){
    ctx.beginPath();
    ctx.lineWidth=2;
    ctx.strokeStyle='#b2c9e3aa';
    ctx.moveTo(focusX,0);
    ctx.lineTo(focusX,height);
    ctx.stroke();
  }
  ctx.fillStyle=line;
  ctx.beginPath();
  ctx.arc(focusX,y(point.price),8,0,2*Math.PI);
  ctx.fill();
}

function marketTable(chart){
  if(canTrade())return '';
  const own=view.own;
  const previous=view.history.at(-1);
  return `<section class="market-panel">${marketChart(chart)}${canTrade()?'':`<div class="section-title"><h2>${['result','tip','end'].includes(view.phase)?'공개 시세':'종목과 내 보유 수량'}</h2>
    <span>내 보유 수량</span></div>
    <table class="stock-table"><thead><tr><th scope="col">종목</th><th scope="col">가격 / 등락</th><th scope="col">보유</th></tr></thead>
    <tbody>${stocks.map((stock,i)=>{
      const change=previous?.changes[i];
      return `<tr data-quote-row="${i}"><th scope="row">${button('order-stock',`<b>${stock.name}</b><small>${stock.symbol} · 차트 ›</small>`,
        `data-i="${i}" aria-label="${stock.name} 차트 보기"`,'quote-stock')}</th>
      <td><b>${money(view.prices[i])}원</b><small class="${color(change)}">${change===undefined?'기준가':signed(change)+'%'}</small></td>
      <td>${own.shares[i]}주</td>
      </tr>`;
    }).join('')}</tbody></table>`}
  </section>`;
}

function results(){
  const report=view.history.at(-1);
  const swings=report?.round===view.round?report.changes.flatMap((change,i)=>Math.abs(change)>=12?[{change,i}]:[]):[];
  const highlights=swings.length?`<div class="market-swings" aria-label="급등락 종목">${swings.sort((a,b)=>Math.abs(b.change)-Math.abs(a.change)).map(({change,i})=>
    `<span class="${color(change)}"><b>${change>0?'급등':'급락'}</b> ${stocks[i].name} ${signed(change)}%</span>`).join('')}</div>`:'';
  if(view.phase==='end'){
    return `${highlights}<section class="market-panel leaderboard"><h2>최종 자산 순위</h2><ol>
      ${view.ranking.map(p=>{
        const rank=view.ranking.findIndex(other=>other.worth===p.worth)+1;
        const tied=view.ranking.filter(other=>other.worth===p.worth).length>1;
        return `<li><b>${tied?'공동 ':''}${rank}위 · ${esc(p.name)}</b><span>${money(p.worth)}원</span></li>`;
      }).join('')}
    </ol><a href="/stock/">새 게임</a></section>`;
  }
  if(view.phase==='tip')return `${highlights}<div class="round-control"><span>R${view.round} 종가 공개</span></div>`;
  if(view.phase==='result'){
    return `${highlights}<div class="round-control"><span>R${view.round} 종가 공개</span>${view.host?button('next','다음 라운드','','primary'):'<b>방장이 다음 라운드를 열기를 기다리는 중</b>'}</div>`;
  }
  if(view.phase==='action'&&view.players[view.own.i].ready){
    return `<p class="waiting">제출 완료 · ${view.players.filter(p=>p.ready).length}/${view.players.length}명 준비</p>`;
  }
  return '';
}

function highlightTip(sentence){
  const keywords=[...view.owners,...(sentence.match(/\d+(?:~\d+)?%p?(?: 이상| 미만)?/gu)??[])];
  const pattern=keywords.filter(Boolean).sort((a,b)=>b.length-a.length).map(word=>word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|');
  if(!pattern)return esc(sentence);
  return sentence.split(new RegExp(`(${pattern})`,'gu')).map((part,i)=>i%2?`<strong>${esc(part)}</strong>`:esc(part)).join('');
}

const chatEndings={
  '것으로 확인됐습니다.':'거래.','범위에 있습니다.':'범위에 있대.','속합니다.':'속한대.',
  '높습니다.':'높대.','못 미칩니다.':'못 미친대.','이상입니다.':'이상이래.','미만입니다.':'미만이래.',
  '정도입니다.':'정도래.','사이입니다.':'사이래.','높아졌습니다.':'높아졌대.','내려갔습니다.':'내려갔대.',
  '움직였습니다.':'움직였대.','올랐습니다.':'올랐대.','커졌습니다.':'커졌대.','좁혀졌습니다.':'좁혀졌대.',
};
function chatTip(tip){
  const ending=Object.keys(chatEndings).find(text=>tip.endsWith(text));
  return ending?tip.slice(0,-ending.length)+chatEndings[ending]:tip.replace(/입니다\.$/u,'이래.');
}

const intelPresentation={
  paper:{title:'오늘의 시장신문',subtitle:'온라인 여론면 · 장 마감판'},
  chat:{title:'장 끝나고 수다방',subtitle:'단체 채팅 · 4명'},
  forum:{title:'개미게시판',subtitle:'종목 토론 / 자유게시판'},
};
const chatOpeners=[
  ['오늘 장 끝났냐? 다들 살아있어?','ㅇㅇ 나 아직 보고 있어. 무슨 얘기인데?'],
  ['잠깐만, 우리 낮에 했던 얘기 있잖아','그 계정들 얘기? 나도 궁금했어.'],
  ['야 아까 수다 떨다 끊긴 얘기 들을래?','ㅇㅇ 폰 보고 있어.'],
  ['저녁 먹다 생각났는데 이거 기억해 둬','무슨 일이길래 밥 먹다가 ㅋㅋ'],
  ['다들 지금 톡 돼? 장 닫히니까 얘기가 좀 나오네','난 지금 봄. 뭐 나왔어?'],
  ['내일 장 열리기 전에 이거만 던져 놓을게','오 읽고 갈게.'],
];
const chatClosers=['오케이. 다음에 피드 뜨면 다시 보자.','ㅇㅋ 일단 메모해 둠.','나도 내일 볼 때 같이 확인해 봐야지.',
  '다들 캡처 올리는 이유가 있었네. 일단 기억해 둔다.','들었어. 담에 그 계정 글 뜨면 유심히 볼게.','오 고마워. 장 열리면 또 얘기하자.'];
const chatPeople=[{name:'민서',initial:'민',color:'peach'},{name:'재민',initial:'재',color:'blue'},{name:'하루',initial:'하',color:'mint'}];
const forumNames=['장끝눈팅','개미유동','호가수집','마감손','차트켠지삼일','댓글읽는중'];

function tipTopic(tip){
  if(/지난 정산|변화|격차가 .*졌/.test(tip))return {paper:'지난 마감과 달라진 점',forum:'지난 라운드랑 비교해 봄'};
  if(/%p/.test(tip))return {paper:'계정 간 신뢰도 격차',forum:'두 계정 차이 이 정도래'};
  if(/상위|하위|순위/.test(tip))return {paper:'SNS 신뢰도 순위',forum:'절반 기준으로 보면 이렇다'};
  if(/평균/.test(tip))return {paper:'계정 신뢰도 평균',forum:'평균 놓고 비교해 봤다'};
  if(/범위|\d+~\d+%/.test(tip))return {paper:'신뢰도 구간',forum:'여기 신뢰도 구간 떴음'};
  return {paper:'계정 신뢰도 비교',forum:'둘 중에 뭐가 더 믿을 만하냐면'};
}

function intelReadout({source,tips},round){
  const {title,subtitle}=intelPresentation[source]??intelPresentation.paper;
  if(source==='chat'){
    const [opening,answer]=chatOpeners[(round-1)%chatOpeners.length];
    const bubble=(person,words)=>`<li class="chat-incoming"><i class="chat-avatar ${person.color}" aria-hidden="true">${person.initial}</i>
      <div><small>${person.name}</small><span class="chat-bubble">${words}</span></div></li>`;
    const mine=words=>`<li class="chat-outgoing"><small>나</small><span class="chat-bubble">${esc(words)}</span></li>`;
    return `<article class="intel-readout intel-chat"><header><div><h3>${title}</h3><small>${subtitle}</small></div></header>
      <div class="intel-channel-art" aria-hidden="true"></div>
      <p class="chat-divider">라운드 ${round} 장 마감</p><ul>
      ${bubble(chatPeople[round%3],esc(opening))}${mine(answer)}
      ${tips.map((tip,i)=>bubble(chatPeople[(round+i+1)%3],highlightTip(chatTip(tip)))).join('')}
      ${mine(chatClosers[(round-1)%chatClosers.length])}</ul></article>`;
  }
  if(source==='forum')return `<article class="intel-readout intel-forum"><header><div><h3>${title}</h3><small>${subtitle}</small></div><span>R${round}</span></header>
    <div class="intel-channel-art" aria-hidden="true"></div>
    <ul aria-label="게시판 글">${tips.map((tip,i)=>`<li><div class="forum-thread-head"><b>정보</b><h4>${tipTopic(tip).forum}</h4></div>
      <small>${forumNames[(round+i)%forumNames.length]} · R${round}</small><p>${highlightTip(tip)}</p></li>`).join('')}</ul></article>`;
  return `<article class="intel-readout intel-paper"><header><div><h3>${title}</h3><small>${subtitle}</small></div><span>제 ${round}호</span></header>
    <div class="intel-channel-art" aria-hidden="true"></div>
    <ul aria-label="신문 기사">${tips.map(tip=>`<li><h4>${tipTopic(tip).paper}</h4><p>${highlightTip(tip)}</p></li>`).join('')}</ul></article>`;
}

function tipsPanel(){
  const current=view.phase==='tip';
  const intel=view.intel;
  const past=view.history.filter(report=>report.intel?.tips?.length||report.tips?.length)
    .filter(report=>!current||report.round<view.round);
  if(!current&&!past.length)return '';
  const choice=`<div class="intel-choices">${intelSources.map(({id,label})=>button('readIntel',
    `<span class="intel-channel-art" aria-hidden="true"></span><span class="intel-choice-label"><b>${label}</b><span aria-hidden="true">›</span></span>`,
    `data-source="${id}"`,`intel-${id}`)).join('')}</div>`;
  return `<section class="market-panel intel-panel" id="anonymous-tips">${current?`<header class="intel-heading">
    <small>TURN 04 · R${view.round} / ${view.total}</small><h2>정보 확인</h2>
    ${!intel?.source&&!view.players[view.own.i].ready?`<p>한 곳을 골라 단서 ${intel?.limit??1}개를 확인하세요.</p>`:''}</header>
    ${intel?.source?intelReadout(intel,view.round):view.players[view.own.i].ready?'':choice}
    ${view.players[view.own.i].ready?'<p class="intel-wait" role="status">다른 참가자의 확인을 기다리는 중</p>':
      intel?.source?button('ackTip','확인 완료','','primary'):''}`:''}
    ${past.length?`<details><summary>지난 제보 기록</summary>${past.slice().reverse().map(row=>intelReadout(row.intel??{source:'paper',tips:row.tips},row.round)).join('')}</details>`:''}</section>`;
}
function history(){
  if(!view.history.length)return '';
  return `<details class="market-panel market-history"><summary>지난 시세 기록</summary>
    ${view.history.slice().reverse().map(h=>`<div><b>R${h.round}</b><span>${stocks.map((stock,i)=>`<span class="${color(h.changes[i])}">${stock.symbol} ${signed(h.changes[i])}%</span>`).join(' ')}</span></div>`).join('')}
  </details>`;
}

function render(){
  const status='<p id="market-status" role="status" aria-live="polite">'+esc(error)+'</p>';
  if(!view){app.innerHTML=entry()+status;return}
  if(view.phase==='lobby'){app.innerHTML=lobby()+status;return}
  if(view.phase==='tip'){app.innerHTML=tipsPanel()+status;return}
  const quantityFocused=document.activeElement?.id==='order-quantity';
  const chart=chartData();
  const settled=view.history.at(-1)?.round===view.round?view.history.at(-1):null;
  app.innerHTML=`<div class="session-bar"><div><b>R${view.round} / ${view.total}</b><span>${steps[view.phase]}</span>${view.phase==='trade'?'<a href="#trade-desk">주문 ↓</a>':''}${view.intel||view.phase==='tip'?'<a href="#anonymous-tips">정보 ↓</a>':''}</div>
    <div><span>현금 <b>${money(view.own.cash)}원</b></span><span>총 자산 <b>${money(view.own.worth)}원</b></span></div>
  </div>${view.phase==='result'?influenceBrief()+results():''}${broadcast()}${social()}${tradeDesk(chart)}${marketTable(chart)}${tipsPanel()}${view.phase==='result'?'':results()}${replaySummary(settled)}${view.phase==='result'?'':influenceBrief()}${watchBoard()}${history()}${primer()}${status}`;
  drawPriceChart(chart);
  if(quantityFocused)app.querySelector('#order-quantity')?.focus({preventScroll:true});
}

function useView(next){
  if(online&&next.revision<revision)return;
  revision=next.revision||0;
  const stage=next.round+':'+next.phase;
  const openIntel=next.phase==='tip'&&(stage!==phaseKey||next.intel?.source!==view?.intel?.source);
  const openAction=next.phase==='action'&&stage!==phaseKey;
  const openResult=next.phase==='result'&&stage!==phaseKey;
  if(stage!==phaseKey){detailOpen=false;orders=emptyOrders();actions=emptyActions();orderSide='buy';orderQuantity='1';phaseKey=stage}
  else if(next.phase==='trade'&&next.own.tradeRevision!==view?.own.tradeRevision){orders=emptyOrders();orderQuantity='1';}
  view=next;
  render();
  if((openAction||openIntel)&&profile?.open)profile.close();
  if(openAction)globalThis.scrollTo?.({top:0,left:0,behavior:'instant'});
  if(openIntel)app.querySelector('#anonymous-tips')?.scrollIntoView({block:'start'});
  if(openResult)app.querySelector('.influence-brief')?.scrollIntoView({block:'start'});
}

function updateLocal(){
  save(practiceKey,JSON.stringify(game));
  useView({...marketView(game,0),host:true});
}

const endpoint=name=>'/api/market/room/'+code+'/'+name;
async function request(path, input){
  const headers=key?{'x-room-key':key}:{};
  if(input!==undefined)headers['content-type']='application/json';
  const response=await fetch(path,{method:input===undefined?'GET':'POST',headers,
    body:input===undefined?undefined:JSON.stringify(input),cache:'no-store'});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'연결 오류');
  return data;
}

function enter({code:room,key:credential}){
  save(keyName(room),credential);
  location.assign('/stock/?mode=online&room='+room);
}

async function refresh(){
  if(busy||document.hidden)return;
  try{
    const next=await request(endpoint('state'));
    if(!view||next.revision>revision)useView(next);
  }catch(e){error=e.message;render()}
}

function connect(){
  if(socket&&socket.readyState<2)return;
  const target=new URL(endpoint('ws'),location.href);
  target.protocol=target.protocol==='https:'?'wss:':'ws:';
  socket=new WebSocket(target);
  socket.addEventListener('message',()=>refresh());
  socket.addEventListener('close',()=>{if(view?.phase!=='end')setTimeout(connect,3500)});
}

async function submit(action,data={}){
  const payload={action,round:view.round,phase:view.phase,...data};
  if(online)useView(await request(endpoint('action'),payload));
  else {marketAction(game,0,payload);playBots(game);updateLocal()}
}

app.addEventListener('submit',async event=>{
  const mode=event.target.dataset.form;
  if(!mode)return;
  event.preventDefault();
  if(busy)return;
  if(mode==='order-entry'){
    if(!canTrade())return;
    const preview=orderPreview();
    if(!preview.next)return;
    const focusSubmit=document.activeElement?.id==='order-stage';
    orders=preview.next;
    orderQuantity='1';
    error='';
    render();
    if(focusSubmit)app.querySelector('#order-stage')?.focus({preventScroll:true});
    return;
  }
  busy=true;error='';
  try{
    const data=new FormData(event.target),name=String(data.get('name')).trim(),size=Number(data.get('size'));
    if(!name)throw Error('이름을 입력하세요.');
    if(mode==='practice'){
      if(game&&!confirm('저장된 연습 경기를 새 경기로 바꿀까요?'))return;
      phaseKey='';
      chartRound=null;
      seenComments.clear();
      save(commentKey,'[]');
      game=createMarket([name,...Array.from({length:size-1},(_,i)=>'봇 '+(i+1))]);
      playBots(game);updateLocal();
    }else if(mode==='create')enter(await request('/api/market/create',{name,size}));
    else enter(await request(endpoint('join'),{name,invite}));
  }catch(e){error=e.message;render()}finally{busy=false}
});

app.addEventListener('change',event=>{
  const {id}=event.target;
  if(!['chart-stock','chart-round','order-stock'].includes(id))return;
  const selected=Number(event.target.value);
  if(id!=='chart-round'&&stocks[selected])selectOrderStock(selected);
  if(id==='chart-round')chartRound=selected;
  render();
  app.querySelector(`#${id}`)?.focus({preventScroll:true});
});

app.addEventListener('input',event=>{
  const input=event.target;
  if(input.id!=='order-quantity'||!canTrade())return;
  orderQuantity=input.value.replace(/[^0-9]/g,'').slice(0,5);
  if(input.value!==orderQuantity)input.value=orderQuantity;
  const preview=orderPreview();
  const estimate=app.querySelector('#order-estimate');
  const stage=app.querySelector('#order-stage');
  if(estimate)estimate.innerHTML=orderEstimate(preview);
  if(stage)stage.disabled=!preview.next;
});

app.addEventListener('click',async event=>{
  if(event.target.id==='price-plot'){
    const box=event.target.getBoundingClientRect();
    const {points,x}=chartData();
    const target=(event.clientX-box.left)/box.width*100;
    const nearest=points.reduce((best,_,i)=>Math.abs(x(i)-target)<Math.abs(x(best)-target)?i:best,0);
    chartRound=points[nearest].round;
    render();
    return;
  }
  const accountLink=event.target.closest('[data-profile]');
  if(accountLink?.dataset?.profile!==undefined){showProfile(Number(accountLink.dataset.profile));return}
  const row=event.target.closest('[data-quote-row]');
  const button=event.target.closest('button[data-act]')??row?.querySelector?.('button[data-act]');
  if(!button||button.disabled||busy)return;
  const {act}=button.dataset,i=Number(button.dataset.i),j=Number(button.dataset.j);
  error='';busy=true;
  try{
    if(act==='resume'){
      if(game)updateLocal();
    }else if(act==='copy'){
      const input=app.querySelector('#market-invite');
      input.select();await navigator.clipboard.writeText(input.value);error='초대 링크를 복사했습니다.';render();
    }else if(act==='order-stock'){
      if(!stocks[i])return;
      detailOpen=canTrade();selectOrderStock(i);
      render();
      app.querySelector('#chart-heading')?.focus({preventScroll:true});
      app.querySelector('#stock-chart')?.scrollIntoView({block:'start'});
    }else if(act==='order-list'){
      detailOpen=false;render();
      const row=app.querySelector(`[data-quote-row="${chartStock}"]`);
      row?.scrollIntoView({block:'center'});
      row?.querySelector('.quote-stock')?.focus({preventScroll:true});
    }else if(act==='chart-period'){recentChart=button.dataset.size==='5';chartRound=null;render();
    }else if(act==='list-order'||act==='cart-step'){
      if(!canTrade())return;
      const delta=Number(button.dataset.d);
      const next=act==='list-order'?draftOrder(i,delta):cartChange(i,delta);
      if(next){orders=next;render()}
    }else if(act==='order-side'){
      if(!canTrade()||!['buy','sell'].includes(button.dataset.side))return;
      orderSide=button.dataset.side;
      orderQuantity=String(Math.min(orderCapacity().limit,1));
      render();
    }else if(act==='order-step'||act==='order-preset'){
      if(!canTrade())return;
      const quantity=act==='order-step'?Number(orderQuantity)+Number(button.dataset.d):Number(button.dataset.size);
      orderQuantity=String(Math.max(0,Math.min(orderCapacity().limit,quantity)));
      render();
    }else if(act==='order-remove'){
      if(!canTrade()||!orders[i])return;
      const next=orders.slice();
      next[i]=0;
      quote(next);
      orders=next;
      if(i===chartStock)selectOrderStock(i);
      render();
    }else if(act==='gesture'){
      if(actionCost(actions)+gestures[j].cost<=view.own.gauge)actions[i][j]++;
      render();
    }else if(act==='clear-gesture'){actions[i].fill(0);render()}
    else if(act==='watch')await submit(act,{symbol:view.players[view.own.i].watch===i?null:i});
    else if(act==='trade'){
      if(canTrade()&&orders.some(Boolean))await submit(act,{orders,tradeRevision:view.own.tradeRevision});
    }else if(act==='endTrade'){
      if(canTrade()&&!orders.some(Boolean))await submit(act,{tradeRevision:view.own.tradeRevision});
    }
    else if(act==='readIntel')await submit(act,{source:button.dataset.source});
    else if(act==='ackTip')await submit(act);
    else if(act==='influence')await submit(act,{actions});
    else await submit(act);
  }catch(e){
    error=e.message;
    if(online&&['trade','endTrade'].includes(act)){busy=false;await refresh();}
    render();
  }finally{
    busy=false;
    if(event.detail===0){
      const focus={'list-order':`[data-i="${i}"][data-d="${button.dataset.d}"]`,gesture:`[data-i="${i}"][data-j="${j}"]`,'order-side':`[data-side="${button.dataset.side}"]`,
        'order-step':`[data-d="${button.dataset.d}"]`,'order-preset':`[data-size="${button.dataset.size}"]`}[act];
      if(focus)app.querySelector(`[data-act="${act}"]${focus}:not(:disabled)`)?.focus({preventScroll:true});
    }
  }
});

profile?.addEventListener('click',event=>{
  const accountLink=event.target.closest('[data-profile]');
  if(accountLink)showProfile(Number(accountLink.dataset.profile));
});
profile?.addEventListener('toggle',event=>{
  if(event.target.matches('[data-read-post]')&&event.target.open)markComments(event.target);
},true);

render();
if(online&&/^[A-F0-9]{12}$/.test(code)&&key){
  refresh();connect();
  setInterval(()=>{if(view?.phase!=='end')refresh()},8000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
}
