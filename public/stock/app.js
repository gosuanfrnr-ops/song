import {
  stocks, accounts, gestures, totalRounds, startCash, influencePerRound,
  createMarket, marketView, marketAction, playBots, tradeQuote, emptyOrders, emptyActions, actionCost,
} from './engine.js?v=past-posts';
import {postReplies} from './replies.js?v=past-posts';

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
const steps={trade:'거래',action:'행동',result:'시세 공개',end:'최종 정산'};
let game=null, view=null, busy=false, error='', phaseKey='', revision=0, socket=null;
let orders=emptyOrders(), actions=emptyActions(), orderUnit=1;
let chartStock=0;
let key=read(keyName(code));
try { if(!online&&url.searchParams.get('mode')==='practice')game=JSON.parse(read(practiceKey)); } catch {}

function button(act,label,attrs='',style=''){
  return `<button type="button" class="${style}" data-act="${act}" ${attrs}>${label}</button>`;
}

function countOptions(){
  return Array.from({length:10},(_,i)=>`<option value="${i+1}"${i===3?' selected':''}>${i+1}명</option>`).join('');
}

function primer(){
  return `<div class="rule-note"><details><summary>게임 규칙</summary>
    <p>뉴스를 보고 매수·매도를 확정한 뒤, 행동 턴에 SNS 계정의 영향력을 조절하세요. 라운드 끝에 종목별 등락률이 발표됩니다.</p>
    <p>SGJ 보도의 신뢰도는 100%이고, 영향력은 경기마다 5~10%로 정해집니다. 영향력은 소식에 시장이 반응할 확률입니다. 3라운드 수치는 4라운드에, 6라운드 수치는 6라운드 정산 직후에, 9라운드 수치는 10라운드에 공개됩니다.</p>
    <p>SNS 운영자와 시작 영향력은 경기마다 무작위로 정합니다. 각 SNS는 30~50%에서 시작합니다. 신뢰도는 비공개이며, 낮으면 게시물의 효과가 약해지거나 방향이 뒤집힐 수 있습니다. 신뢰도 101%는 크랙으로 1%가 됩니다.</p>
    <p>일곱 매체에 종목을 한 자리씩 배정합니다. 한 라운드에 최대 두 자리는 주가에 영향이 없는 생활 뉴스나 잡담으로 바뀝니다.</p>
    <p>정산 때 플레이어 행동과 수상·사과문 같은 계정 소식으로 영향력이 달라지면 지난 종목 글이 무작위로 최대 3개 다시 퍼집니다. 영향력과 같은 방향으로 주가에 압력이 생기며 오래된 글은 효과가 약합니다. 잡담과 계정 소식은 재확산 대상에서 제외됩니다.</p>
    <p>라운드마다 행동 게이지를 ${influencePerRound}점 받습니다. 남은 점수는 라운드가 끝나면 소멸합니다. 같은 계정에 같은 방향으로 행동하면 최대 3%p가 보태집니다.</p>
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

function broadcast(){
  const local=view.broadcast.symbol===null;
  return `<section class="market-broadcast" aria-labelledby="sgj-title">
    <div class="broadcast-top"><strong id="sgj-title">SGJ <i>LIVE</i></strong>
      <div class="broadcast-metrics"><span>신뢰도 100%</span></div>
    </div>
    ${local?`<div class="broadcast-local off-topic-tile" aria-hidden="true" style="--idle-x:${view.broadcast.title.includes('고라니')?200/3:100}%;--idle-y:100%"></div>`:''}
    <div class="broadcast-caption"><div><small>${local?'생활 소식':'속보'}</small><span>SGJ 앵커 · R${view.round}</span></div><h2>${esc(view.broadcast.title)}</h2></div>
  </section>`;
}

const profileTabs=['사진첩','블로그','타래','미니홈피','익명 게시판','개미 갤러리'];
const owner=index=>view.owners?.[index]||accounts[index].handle;
const sectorArt=['ndv','amr','sse','sme','nlp','kpp','tlm'];
const gestureMarks={compliments:'💬',likes:'♥',reposts:'↻',insults:'✕',rumors:'!',reports:'⚑'};

function cySticker(art){
  const tile=((art?.variant??0)+(art?.tone==='downbeat'?1:art?.tone==='idle'?2:0))%4;
  return `<i class="meme-sticker cy-sticker" style="--meme-x:${tile%2*100}%;--meme-y:${Math.floor(tile/2)*100}%"></i>`;
}

function postThumbnail(post){
  const stock=stocks[post.symbol],a=post.account,art=post.art;
  if(!stock){
    return `<span class="social-thumb off-topic-tile" aria-hidden="true" style="--idle-x:${a%4*100/3}%;--idle-y:${a>=4?100:0}%">
      <span>잡담</span>${a===3?cySticker(art):''}</span>`;
  }
  if(!art)return `<span class="social-thumb avatar-cover" aria-hidden="true"><span>${stock.symbol}</span></span>`;
  const column=art.variant+(art.tone==='downbeat'?3:0);
  const forum=a>=4;
  const themed=`--post-art:url('./art/${forum?'forum-':''}${sectorArt[post.symbol]}.jpg');--art-x:${column*20}%;--art-y:${forum?(a-4)*100:a*100/3}%`;
  const reaction=a>=2;
  const memeSide=art.tone==='downbeat'?100:0;
  return `<span class="social-thumb post-photo${forum?' forum-photo':''}" aria-hidden="true" style="${themed}">
    <span>${stock.symbol}</span>${a===3?cySticker(art):reaction?`<i class="meme-sticker" style="--meme-x:${memeSide}%;--meme-y:${a===5?100:0}%"></i>`:''}
  </span>`;
}

function influenceBrief(){
  const reveal=view.influenceReveal;
  if(!reveal)return '';
  return `<aside class="influence-brief" aria-label="영향력 특별 공개">
    <div class="section-title"><h2>영향력 특별 공개</h2><span>R${reveal.round} 정산 기준</span></div>
    <dl><div><dt>SGJ</dt><dd>${reveal.sgj}%</dd></div>${reveal.social.map((n,i)=>
      `<div><dt>${accounts[i].platform}</dt><dd>${n}%</dd></div>`).join('')}</dl>
  </aside>`;
}

function reactionSummary({likes,reposts,insults,rumors,compliments=0,reports=0}){
  return `<div class="profile-reactions"><span>♥ 좋아요 <b>${likes}</b></span>
    <span>↗ 리포스트 <b>${reposts}</b></span><span>댓글 <b>${insults+rumors+compliments}</b></span>${reports?`<span>⚑ 신고 <b>${reports}</b></span>`:''}</div>`;
}

function commentThread(post,round){
  const replies=postReplies(post.account,round,post.symbol,post.reactions);
  if(!replies.length)return '';
  return `<ul class="profile-comments" aria-label="댓글 목록">${replies.map(reply=>`<li>
    <div><b>${esc(reply.name)}</b> <small>${gestures.find(gesture=>gesture.id===reply.kind).label}${reply.copies>1?' · '+reply.copies+'건':''}</small></div>
    <p>${esc(reply.text)}</p>
  </li>`).join('')}</ul>`;
}

function profileEntry(post, round, expanded=false){
  const chest=accounts[post.account], stock=stocks[post.symbol];
  const title=post.voice||post.title;
  if(post.accountEvent)return `<article class="profile-entry profile-account-event ${chest.color}">
    <div class="profile-copy"><small>R${round} · 계정 소식</small><h3>${esc(title)}</h3><p>${esc(post.caption)}</p></div>
  </article>`;
  return `<article class="profile-entry ${chest.color}">
    ${postThumbnail(post)}
    <div class="profile-copy"><small>R${round} · ${stock?.name||'잡담'}</small><h3>${esc(title)}</h3>
    ${post.reactions?reactionSummary(post.reactions):''}
    ${expanded?`<p>${esc(post.caption)}</p>${post.reactions?commentThread(post,round):''}`:
      `<details><summary>본문과 댓글 보기</summary><p>${esc(post.caption)}</p>${post.reactions?commentThread(post,round):''}</details>`}
    </div></article>`;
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
    <div class="profile-symbol account-avatar" aria-hidden="true"></div><div>
      <h2 id="feed-profile-title">${esc(owner(index))}</h2><p>${entries.length}개 게시물 · R${entries.at(-1)?.round||view.round}~R${view.round}</p>
    </div></div>
    <nav class="profile-tabs" aria-label="계정 둘러보기">${accounts.map((a,i)=>`<button type="button" data-profile="${i}" aria-current="${i===index?'page':'false'}">${a.platform}</button>`).join('')}</nav>
    <div class="profile-archive">${entries.map(({post,round},i)=>profileEntry(post,round,i===0)).join('')}</div>`;
  if(!profile.open)profile.showModal();
  profile.scrollTop=0;
}

function accountNews(){
  if(!view.accountEvents?.length)return '';
  const report=view.history.at(-1);
  const summaries=report?.round===view.round?report.accountEvents:null;
  return `<section class="account-news"><div class="section-title"><h2>계정 소식</h2></div>
    <div class="account-news-grid">${view.accountEvents.map(event=>{
      const index=event.account, info=accounts[index];
      const result=summaries?.find(item=>item.account===index);
      const followUp=result?.symbols?.length
        ? `<small class="${color(result.trend)}">지난 글에 ${result.trend>0?'상승':'하락'} 압력 · ${result.symbols.map(i=>stocks[i].name).join(', ')}</small>`
        : result&&!(report.replays??[]).some(replay=>replay.account===index)
          ?'<small>정산에서 다시 퍼진 종목 글 없음</small>':'';
      return `<article class="account-news-post ${info.color}">
        <button type="button" data-profile="${index}" class="profile-link" aria-haspopup="dialog"><span class="account"><i class="account-avatar" aria-hidden="true"></i><b>${info.platform}</b><span>${esc(owner(index))} ↗</span></span></button>
        <h3>${esc(event.title)}</h3><p>${esc(event.caption)}</p>${followUp}
      </article>`;
    }).join('')}</div>
  </section>`;
}

function replaySummary(report){
  if(!report?.replays?.length)return '';
  return `<section class="market-panel replay-summary"><h2>다시 퍼진 종목 글</h2><ul>${report.replays.map(({account,trend,posts})=>
    `<li><button type="button" data-profile="${account}" aria-haspopup="dialog">${accounts[account].platform} · ${esc(owner(account))} ↗</button>
      <strong class="${color(trend)}">${trend>0?'상승':'하락'} 압력</strong><span>${posts.map(({round,symbol})=>`R${round} ${stocks[symbol].name}`).join(' · ')}</span></li>`).join('')}</ul></section>`;
}

function social(){
  const editable=view.phase==='action'&&!view.players[view.own.i].ready;
  const left=view.own.gauge-actionCost(actions);
  return `<section class="social-section"><div class="section-title"><h2>시장 피드</h2>${view.phase==='action'?`<span class="gauge">남은 영향력 게이지 <b>${left}점</b></span>`:''}</div>
    <div class="social-grid">${view.posts.map((post,i)=>{
      const info=accounts[post.account];
      return `<article class="social-card ${info.color}">
        <button type="button" data-profile="${i}" class="profile-link" aria-haspopup="dialog" aria-label="${info.platform} ${esc(owner(i))} 지난 글 보기">
          ${postThumbnail(post)}
          <span class="account"><i class="account-avatar" aria-hidden="true"></i><b>${info.platform}</b><span>${esc(owner(i))} ↗</span></span>
        </button>
        <div class="social-body">${i>=4?`<small class="forum-topic">${post.symbol===null?'잡담':post.art?.tone==='upbeat'?'후기':'제보'}</small>`:''}
        <h3>${esc(post.voice||post.title)}</h3><p class="post-caption">${esc(post.caption)}</p>
        ${editable?`<div class="gesture-grid" role="group" aria-label="${info.platform} 계정 영향력 배분">${gestures.map((g,j)=>button('gesture',
          `<span aria-hidden="true">${gestureMarks[g.id]}</span> ${g.label} <b>${signed(g.points)}%p</b>${actions[i][j]?` <small>×${actions[i][j]}</small>`:''}`,
          `data-i="${i}" data-j="${j}" ${left<Math.abs(g.points)?'disabled':''}`,g.points>0?'support-gesture':'oppose-gesture')).join('')}</div>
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

function canOrder(i, delta){
  const next=orders.slice();next[i]+=delta;
  try{quote(next);return true}catch{return false}
}

function chartData(){
  const start=view.history[0]?.before?.[chartStock]??view.prices[chartStock];
  const points=[{round:0,price:start},...view.history.map(({round,prices})=>({round,price:prices[chartStock]}))];
  const prices=points.map(point=>point.price);
  const low=Math.min(...prices), high=Math.max(...prices);
  const padding=Math.max(1_000,(high-low)*.12);
  const min=Math.max(0,Math.floor((low-padding)/1_000)*1_000);
  const max=Math.ceil((high+padding)/1_000)*1_000;
  const x=i=>points.length===1?50:4+92*i/(points.length-1);
  const change=Number(((prices.at(-1)/start-1)*100).toFixed(1));
  return {points,min,max,x,change};
}

function marketChart({points,min,max,x,change}){
  const label=({round})=>round?`R${round}`:'시작';
  const history=points.map(point=>`${label(point)} ${money(point.price)}원`).join(', ');
  const ticks=Math.min(4,points.length);
  const labels=Array.from({length:ticks},(_,i)=>ticks===1?0:Math.round(i*(points.length-1)/(ticks-1)));
  return `<section class="price-chart" id="stock-chart"><div class="section-title"><h2>주가 차트</h2>
    <label for="chart-stock" class="chart-picker"><span>종목</span><select id="chart-stock">${stocks.map((stock,i)=>
      `<option value="${i}"${i===chartStock?' selected':''}>${stock.name} · ${stock.symbol}</option>`).join('')}</select></label></div>
    <div class="chart-summary"><b>${money(points.at(-1).price)}원</b>
      <span class="${color(change)}">${points.length>1?`시작가 대비 ${signed(change)}%`:'시작가'}</span></div>
    <div class="chart-layout"><div class="chart-price-axis" aria-hidden="true">
      ${[max,(min+max)/2,min].map(price=>`<span>${money(price)}원</span>`).join('')}
    </div><div class="chart-plot ${color(change)}">
      <canvas id="price-plot" width="960" height="320" role="img" aria-label="${stocks[chartStock].name} 주가 · ${history}"></canvas>
      <div class="chart-round-axis" aria-hidden="true">${labels.map(i=>`<span style="left:${x(i)}%">${label(points[i])}</span>`).join('')}</div>
    </div></div>
  </section>`;
}

function drawPriceChart({points,min,max,x}){
  const canvas=app.querySelector('#price-plot');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const {width,height}=canvas;
  const y=price=>height*(max-price)/(max-min);
  const last=points.at(-1);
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
  ctx.fillStyle=line;
  ctx.beginPath();
  ctx.arc(width*x(points.length-1)/100,y(last.price),8,0,2*Math.PI);
  ctx.fill();
}

function marketTable(chart){
  const own=view.own, editing=view.phase==='trade'&&!view.players[own.i].ready;
  const previous=view.history.at(-1);
  return `<section class="market-panel">${marketChart(chart)}<div class="section-title"><h2>${['result','end'].includes(view.phase)?'공개 시세':'종목과 내 주문'}</h2>
    <span>${editing?`확정 후 현금 <b>${money(quote().cash)}원</b>`:'내 보유 수량'}</span></div>
    ${editing?`<div class="order-units" role="group" aria-label="한 번에 주문할 수량">
      <span>주문 단위</span>${[1,10].map(n=>button('order-unit',n+'주',`data-i="${n}" aria-pressed="${orderUnit===n}"`)).join('')}
    </div>`:''}
    <table class="stock-table"><thead><tr><th scope="col">종목</th><th scope="col">가격 / 등락</th><th scope="col">보유</th>${editing?'<th scope="col">주문</th>':''}</tr></thead>
    <tbody>${stocks.map((stock,i)=>{
      const change=previous?.changes[i];
      return `<tr><th scope="row"><b>${stock.name}</b><small>${stock.symbol} · ${stock.industry}</small></th>
      <td><b>${money(view.prices[i])}원</b><small class="${color(change)}">${change===undefined?'기준가':signed(change)+'%'}</small></td>
      <td>${own.shares[i]}주</td>
      ${editing?`<td><div class="stepper">${button('order','−',`data-i="${i}" data-d="${-orderUnit}" aria-label="${stock.name} 매도 ${orderUnit}주" ${canOrder(i,-orderUnit)?'':'disabled'}`)}
        <output>${signed(orders[i])}</output>${button('order','+',`data-i="${i}" data-d="${orderUnit}" aria-label="${stock.name} 매수 ${orderUnit}주" ${canOrder(i,orderUnit)?'':'disabled'}`)}</div></td>`:''}
      </tr>`;
    }).join('')}</tbody></table>
    ${editing?`<div class="round-control"><span>+ 매수 · − 매도</span>${button('trade','거래 확정','','primary')}</div>`:''}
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
  if(view.phase==='result'){
    return `${highlights}<div class="round-control"><span>R${view.round} 종가 공개</span>${view.host?button('next','다음 라운드','','primary'):'<b>방장이 다음 라운드를 열기를 기다리는 중</b>'}</div>`;
  }
  if(view.players[view.own.i].ready){
    return `<p class="waiting">제출 완료 · ${view.players.filter(p=>p.ready).length}/${view.players.length}명 준비</p>`;
  }
  return '';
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
  const chart=chartData();
  app.innerHTML=`<div class="session-bar"><div><b>R${view.round} / ${view.total}</b><span>${steps[view.phase]}</span><a href="#stock-chart">주가 차트 ↓</a></div>
    <div><span>현금 <b>${money(view.own.cash)}원</b></span><span>총 자산 <b>${money(view.own.worth)}원</b></span></div>
  </div>${results()}${replaySummary(view.history.at(-1)?.round===view.round?view.history.at(-1):null)}${broadcast()}${influenceBrief()}${accountNews()}${social()}${watchBoard()}${marketTable(chart)}${history()}${primer()}${status}`;
  drawPriceChart(chart);
}

function useView(next){
  if(online&&next.revision<revision)return;
  revision=next.revision||0;
  const stage=next.round+':'+next.phase;
  if(stage!==phaseKey){orders=emptyOrders();actions=emptyActions();phaseKey=stage}
  view=next;
  render();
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
  busy=true;error='';
  try{
    const data=new FormData(event.target),name=String(data.get('name')).trim(),size=Number(data.get('size'));
    if(!name)throw Error('이름을 입력하세요.');
    if(mode==='practice'){
      if(game&&!confirm('저장된 연습 경기를 새 경기로 바꿀까요?'))return;
      phaseKey='';
      game=createMarket([name,...Array.from({length:size-1},(_,i)=>'봇 '+(i+1))]);
      playBots(game);updateLocal();
    }else if(mode==='create')enter(await request('/api/market/create',{name,size}));
    else enter(await request(endpoint('join'),{name,invite}));
  }catch(e){error=e.message;render()}finally{busy=false}
});

app.addEventListener('change',event=>{
  if(event.target.id!=='chart-stock')return;
  const selected=Number(event.target.value);
  if(!stocks[selected])return;
  chartStock=selected;
  render();
  app.querySelector('#chart-stock')?.focus({preventScroll:true});
});

app.addEventListener('click',async event=>{
  const accountLink=event.target.closest('[data-profile]');
  if(accountLink?.dataset?.profile!==undefined){showProfile(Number(accountLink.dataset.profile));return}
  const button=event.target.closest('button[data-act]');
  if(!button||button.disabled||busy)return;
  const {act}=button.dataset,i=Number(button.dataset.i),j=Number(button.dataset.j);
  error='';busy=true;
  try{
    if(act==='resume'){
      if(game)updateLocal();
    }else if(act==='copy'){
      const input=app.querySelector('#market-invite');
      input.select();await navigator.clipboard.writeText(input.value);error='초대 링크를 복사했습니다.';render();
    }else if(act==='order-unit'){
      if([1,10].includes(i))orderUnit=i;
      render();
    }else if(act==='order'){
      const d=Number(button.dataset.d);
      if(canOrder(i,d))orders[i]+=d;
      render();
    }else if(act==='gesture'){
      if(actionCost(actions)+Math.abs(gestures[j].points)<=view.own.gauge)actions[i][j]++;
      render();
    }else if(act==='clear-gesture'){actions[i].fill(0);render()}
    else if(act==='watch')await submit(act,{symbol:view.players[view.own.i].watch===i?null:i});
    else if(act==='trade')await submit(act,{orders});
    else if(act==='influence')await submit(act,{actions});
    else await submit(act);
  }catch(e){error=e.message;render()}finally{
    busy=false;
    if(event.detail===0&&['order','order-unit','gesture'].includes(act)){
      const selector=act==='order'?`[data-d="${button.dataset.d}"]`:act==='gesture'?`[data-j="${j}"]`:'';
      app.querySelector(`[data-act="${act}"][data-i="${i}"]${selector}:not(:disabled)`)?.focus({preventScroll:true});
    }
  }
});

profile?.addEventListener('click',event=>{
  const accountLink=event.target.closest('[data-profile]');
  if(accountLink)showProfile(Number(accountLink.dataset.profile));
});

render();
if(online&&/^[A-F0-9]{12}$/.test(code)&&key){
  refresh();connect();
  setInterval(()=>{if(view?.phase!=='end')refresh()},8000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
}
