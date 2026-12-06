export const stocks = [
  {symbol:'NDV', name:'엔디비움', industry:'AI 반도체', price:140, good:'차세대 AI 칩 수주 확대', bad:'신형 가속기 발열 논란'},
  {symbol:'AMR', name:'아모르블룸', industry:'뷰티·화장품', price:125, good:'물광 립틴트 첫 물량 품절', bad:'베스트셀러 쿠션 리필 반품 속출'},
  {symbol:'SSE', name:'삼송전자', industry:'전자·가전', price:105, good:'신형 폴더블 사전 주문 흥행', bad:'신형 가전 포장서 벌레 발견 논란'},
  {symbol:'SME', name:'에스엠파이어', industry:'엔터테인먼트', price:80, good:'월드투어 전석 매진', bad:'인기 그룹 공연 취소설'},
  {symbol:'NLP', name:'네잎포털', industry:'검색·콘텐츠', price:95, good:'웹툰 판권 해외 수출', bad:'검색 광고 오류 피해 신고'},
  {symbol:'KPP', name:'쿠팡팡', industry:'커머스·물류', price:65, good:'신규 물류센터 조기 가동', bad:'새벽 배송 지연으로 환불 접수'},
  {symbol:'TLM', name:'테슬론모빌리티', industry:'전기차', price:115, good:'보급형 전기차 예약 급증', bad:'배터리 점검으로 출고 지연'},
];

export const accounts = [
  {platform:'인스타샷', handle:'@차트언니', icon:'◎', color:'pink'},
  {platform:'네잎블로그', handle:'따봉이의 장마감노트', icon:'👍', color:'green'},
  {platform:'엑수', handle:'@호가레이더', icon:'×', color:'ink'},
  {platform:'싸이타운', handle:'주주 일기장', icon:'〰', color:'orange'},
];

const ownersByPlatform = [
  [{handle:'@차트언니', signature:'#언니픽'}, {handle:'@언박싱민지', signature:'#뜯자마자후기'},
    {handle:'@호가랑립밤', signature:'#가방속템'}],
  [{handle:'따봉이의 장마감노트', signature:'공감 한 번이면 따봉이 신나요.'},
    {handle:'공부하는 따봉씨', signature:'이웃 공개용으로 저장해 둡니다.'},
    {handle:'흰콩이의 이웃일기', signature:'스크랩은 자유예요 👍'}],
  [{handle:'@호가레이더', signature:'인용 ㄱ'}, {handle:'@종가목격자', signature:'출처 아는 사람?'},
    {handle:'@차트야근중', signature:'새벽까지 타래 엶'}],
  [{handle:'주주 일기장', signature:'일촌평 ♡'}, {handle:'도토리 모으는 미니미', signature:'도토리 하나만 두고 가여…'},
    {handle:'종가 보고 우는 방', signature:'˚오늘도 방명록 열어둠˚'}],
];

export const gestures = [
  {label:'좋아요', points:1}, {label:'리포스트', points:2},
  {label:'악플 달기', points:-1}, {label:'가짜뉴스 퍼뜨리기', points:-2},
];
export const perks = {
  boost:{label:'신뢰도 매수', price:14, points:14, description:'+14%p'},
  freeze:{label:'신뢰도 동결', price:18, description:'이번 라운드 신뢰도 매수·자연 변동 차단'},
};
export const totalRounds = 12;
export const startCash = 1000;
export const influencePerRound = 10;
const pick = (list, rng) => list[Math.floor(rng()*list.length)];
const bounded = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const integer = (n, lo, hi) => Number.isInteger(n) && n>=lo && n<=hi;
const clone = x => structuredClone(x);
const require = (condition, message) => { if (!condition) throw Object.assign(Error(message), {status:400}); };

const stories = [
  ['분기 실적 예상치 상회',1,10], ['신규 유통 파트너 계약',1,6], ['제품 체험 행사 흥행',1,4],
  ['대형 공급 계약 추진',1,16], ['신규 서비스 이용자 급증',1,11],
  ['적자 사업 정리 완료',1,8], ['품질 평가에서 업계 최고점',1,5],
  ['경영진 염문설 확산',-1,8], ['회계 감사 일정 연기',-1,9], ['제품 포장에 이물질 신고',-1,13],
  ['주력 서비스 접속 장애',-1,4], ['대형 거래처 계약 중단',-1,17], ['신제품 출고 일정 지연',-1,6],
  ['분기 매출 전망 하향',-1,11], ['내부 성과급 갈등 보도',-1,5],
];
const broadcastStories = stories.filter(([title]) => !title.includes('염문설') && !title.includes('추진'));
const voices = [
  {
    good:['요즘 이거 없으면 못 산대요 📸','한 번만 체험하려다 찜 해버림','이 회사 요즘 폼 미쳤다 ✨'],
    bad:['이거 산 분들 잠깐 모여 봐요 😬','오늘 협찬 문의는 일단 쉬어갈게요','예쁜 건 알겠는데 이건 좀…'],
    caption:['%s 요즘 난리래요. 제 장바구니엔 이미 있음. #내돈내산예정','%s 얘기 보고 언니가 냅다 들고 와봄. 어떤지 댓글 줘요!'],
  },
  {
    good:['따봉이의 오늘 한 줄 공부','이 종목은 이웃 공개로 남겨둡니다','차트에 초록 형광펜 쳤습니다'],
    bad:['[내돈내산] 오늘 울면서 정리한 글','따봉이도 이 건은 일단 보류','이웃님들, 체크리스트 갱신합니다'],
    caption:['1. %s 얘기가 올라왔어요. 2. 일단 스크랩. 3. 이웃님 의견 받습니다 👍','오늘의 메모는 ‘%s’. 냅다 사고 후회하기 전에 밑줄부터.'],
  },
  {
    good:['헉 이거 찐이면 간다','차트 켜봐 지금','이 종목 타래 여는 중 🧵'],
    bad:['야 이거 누가 설명 좀','방금 봄. 나만 얼음 됨?','아니 이 타이밍에 이게 뜬다고?'],
    caption:['%s / 진짜냐고… 후속 제보는 인용 ㄱ','%s 이거 나만 이제 봄? 캡처해둠'],
  },
  {
    good:['오늘의 기분 ˚설렘˚','☆ 주주일기 드디어 반짝임 ☆','내 미니미 오늘도 웃는다 ^_^'],
    bad:['오늘의 기분 ˚눈물˚','방명록에 위로 좀 남겨주세여','내 포트폴리오는 지금 비 오는 중 ☂'],
    caption:['친구가 %s 얘기해줬ㄷr… 일단 일기에 적어둠. 도토리 한 알만.', '오늘은 %s 때문에 장마감 보고 또 봤ㄷr… 일촌이면 댓글 ㄱ'],
  },
];

export const emptyOrders = () => stocks.map(() => 0);
export const emptyActions = () => accounts.map(() => gestures.map(() => 0));
export const actionCost = matrix => matrix.reduce((sum,row) => sum + row.reduce((n,count,i) => n+count*Math.abs(gestures[i].points),0),0);

export function changeTrust(value, delta) {
  const next = Math.max(1, value+delta);
  return (next-1)%100+1;
}

function story(symbol, rng, verified) {
  const stock = stocks[symbol];
  const list = [...(verified?broadcastStories:stories),[stock.good,1,14],[stock.bad,-1,14]];
  const [topic,direction,impact] = pick(list,rng);
  return {symbol,title:stock.name+' · '+topic,direction,impact,topic};
}

function startRound(game, rng) {
  const {owners}=marketSettings(game);
  const symbols = stocks.map((_,i) => i);
  const headlineStock = pick(symbols,rng);
  game.broadcast = story(headlineStock,rng,true);
  game.posts = accounts.map((_,i) => {
    // One independent pick per account, so several accounts may cover the same stock.
    const item = story(pick(symbols,rng),rng,false);
    const voice = voices[i];
    const artVariant=Math.floor(rng()*3);
    const post={...item,account:i,roll:rng(),artVariant,voice:pick(item.direction>0?voice.good:voice.bad,rng),
      caption:pick(voice.caption,rng).replace('%s',stocks[item.symbol].name+' '+item.topic)+' '+owners[i].signature};
    if(i===0&&item.symbol===0&&item.direction>0&&artVariant===0){
      post.voice='오늘 데일리룩에 그래픽카드 💅';
      post.caption='요즘 이거 없으면 못 산대요. 신상백 대신 엔디비움 그래픽카드 들고 나왔어요. '+owners[i].signature;
    }
    return post;
  });
  game.frozen = accounts.map(() => false);
  game.players.forEach(player => {
    player.gauge+=influencePerRound;
    player.trade=null;
    player.action=null;
    player.watch=null;
  });
  game.phase='trade';
}

export function createMarket(names, rng = Math.random) {
  require(Array.isArray(names)&&integer(names.length,1,10),'참가 인원은 1~10명입니다.');
  const game = {
    round:1,total:totalRounds,phase:'trade',prices:stocks.map(stock=>stock.price),history:[],
    trusts:accounts.map(()=>15+Math.floor(rng()*72)),
    broadcastInfluence:5+Math.floor(rng()*6),
    influences:accounts.map(()=>12+Math.floor(rng()*17)),
    owners:ownersByPlatform.map(list=>pick(list,rng)),
    players:names.map(name=>({name,cash:startCash,shares:emptyOrders(),gauge:0})),
  };
  startRound(game,rng);
  return game;
}

function marketSettings(game){
  // Sessions created before influence was introduced keep their original account owners.
  const seed=game.players.map(player=>player.name).join('/').split('').reduce((n,char)=>(n*31+char.charCodeAt(0))>>>0,0);
  return {
    broadcastInfluence:game.broadcastInfluence??5+seed%6,
    influences:game.influences??accounts.map((_,i)=>12+(seed>>>(i*4))%17),
    owners:game.owners??accounts.map(({handle})=>({handle,signature:''})),
  };
}

export function tradeQuote(cash, shares, prices, orders, perk) {
  require(Array.isArray(orders)&&orders.length===stocks.length&&orders.every(n=>integer(n,-10000,10000)),'주문 수량을 확인하세요.');
  require(perk===null||(perk&&Object.hasOwn(perks,perk.kind)&&integer(perk.account,0,accounts.length-1)),'신뢰도 거래를 확인하세요.');
  const nextShares=shares.map((n,i)=>n+orders[i]);
  require(nextShares.every(n=>n>=0),'보유 수량보다 많이 팔 수 없습니다.');
  const nextCash=cash-orders.reduce((sum,n,i)=>sum+n*prices[i],0)-(perk?perks[perk.kind].price:0);
  require(nextCash>=0,'주문과 신뢰도 거래에 필요한 잔액이 부족합니다.');
  return {cash:nextCash,shares:nextShares};
}

function finishTrade(game) {
  for(const player of game.players){
    if(player.trade?.kind==='freeze')game.frozen[player.trade.account]=true;
  }
  game.phase='action';
}

export function postMove(trust, direction, impact, roll) {
  if(trust<=35 && roll < (36-trust)/210) return -direction*impact*(1.15+(35-trust)/40);
  if(trust<40 && roll>(trust/100+.33)) return 0;
  return direction*impact*(trust/100)**1.35;
}

const reactionWeights=[.32,.36,.40,.44,.48,.52];
export function marketReaction(influence, strength, rng=Math.random){
  // Each audience segment independently acts on the same report.
  return reactionWeights.reduce((sum,weight)=>sum+(rng()*100<influence?strength*weight:0),0);
}

const openPost=({symbol,title,account,voice,caption,direction,artVariant})=>({
  symbol,title,account,voice,caption,
  ...(Number.isInteger(artVariant)?{art:{tone:direction>0?'upbeat':'downbeat',variant:artVariant}}:{}),
});
const snapshotRounds = [3,6,9];

function revealInfluence(game){
  const previous = game.round===4?3:game.round===10?9:game.round===6&&game.phase==='result'?6:null;
  if(previous===null)return null;
  const report=game.history.find(item=>item.round===previous);
  return report?.influenceSnapshot?{round:previous,...clone(report.influenceSnapshot)}:null;
}

function socialDelta(votes){
  const net=votes.reduce((sum,n)=>sum+n,0);
  if(!net)return 0;
  const sign=Math.sign(net);
  const allies=votes.filter(n=>Math.sign(n)===sign).length;
  const bonus=bounded(allies-1,0,3);
  const magnitude=Math.abs(net);
  const moderated=Math.min(magnitude,14)+Math.max(0,magnitude-14)*.35;
  return sign*Math.min(25,Math.round(moderated)+bonus);
}

function settle(game, rng) {
  const settings=marketSettings(game);
  const votes=accounts.map((_,i)=>game.players.map(player=>player.action[i]
    .reduce((sum,count,j)=>sum+count*gestures[j].points,0)));
  game.trusts=game.trusts.map((trust,i)=>{
    const drift=Math.floor(rng()*7)-3;
    const boosts=game.players.filter(p=>p.trade?.kind==='boost'&&p.trade.account===i).length;
    const bought=perks.boost.points*Math.min(2,boosts);
    return game.frozen[i]?trust:changeTrust(trust,bought+drift);
  });
  game.influences=settings.influences.map((influence,i)=>
    bounded(influence+socialDelta(votes[i])+Math.floor(rng()*7)-3,1,100));
  const moves=stocks.map(()=>0);
  const verified=game.broadcast;
  moves[verified.symbol]+=marketReaction(settings.broadcastInfluence,verified.direction*verified.impact,rng);
  for(const post of game.posts){
    const strength=postMove(game.trusts[post.account],post.direction,post.impact,post.roll);
    moves[post.symbol]+=marketReaction(game.influences[post.account],strength,rng);
  }
  const before=game.prices;
  game.prices=before.map((price,i)=>bounded(Math.round(price*(1+moves[i]/100)),
    Math.max(8,Math.ceil(price*72/100)),Math.floor(price*128/100)));
  const changes=game.prices.map((price,i)=>Number(((price/before[i]-1)*100).toFixed(1)));
  game.history.push({round:game.round,before:[...before],prices:[...game.prices],changes,posts:game.posts.map(openPost),
    ...(snapshotRounds.includes(game.round)?{influenceSnapshot:{sgj:settings.broadcastInfluence,social:[...game.influences]}}:{}),
  });
  game.phase=game.round===(game.total??totalRounds)?'end':'result';
}

export function marketAction(game, index, input, rng = Math.random) {
  const player=game.players[index];
  require(player && input && input.round===game.round && input.phase===game.phase,'진행 단계가 변경됐습니다.');
  if(input.action==='watch'){
    require(['trade','action'].includes(game.phase)&&(input.symbol===null||integer(input.symbol,0,stocks.length-1)),
      '관심 종목을 확인하세요.');
    player.watch=input.symbol;
  }else if(input.action==='trade'){
    require(game.phase==='trade'&&!player.trade,'아직 거래할 수 없거나 주문이 확정됐습니다.');
    const perk=input.perk??null;
    const quote=tradeQuote(player.cash,player.shares,game.prices,input.orders,perk);
    Object.assign(player,quote);
    player.trade=perk?{kind:perk.kind,account:perk.account}:{};
    if(game.players.every(p=>p.trade))finishTrade(game);
  }else if(input.action==='influence'){
    require(game.phase==='action'&&!player.action,'아직 행동할 수 없거나 배분이 확정됐습니다.');
    const actions=input.actions;
    require(Array.isArray(actions)&&actions.length===accounts.length&&actions.every(row=>
      Array.isArray(row)&&row.length===gestures.length&&row.every(n=>integer(n,0,player.gauge))), '영향력 배분을 확인하세요.');
    const spent=actionCost(actions);
    require(spent<=player.gauge,'영향력 게이지가 부족합니다.');
    player.gauge-=spent;
    player.action=clone(actions);
    if(game.players.every(p=>p.action))settle(game,rng);
  }else if(input.action==='next'){
    require(game.phase==='result'&&index===0,'방장만 다음 라운드를 진행할 수 있습니다.');
    game.round++;
    startRound(game,rng);
  }else require(false,'지원하지 않는 행동입니다.');
}

function worth(player,prices){
  return player.cash+player.shares.reduce((sum,n,i)=>sum+n*prices[i],0);
}

export function marketView(game,index){
  const player=game.players[index];
  const settings=marketSettings(game);
  const publicStory=({symbol,title})=>({symbol,title});
  return {
    round:game.round,total:game.total??(game.phase==='end'?game.round:totalRounds),phase:game.phase,
    prices:[...game.prices],history:game.history.map(({influenceSnapshot,...publicRecord})=>clone(publicRecord)),
    broadcast:publicStory(game.broadcast),
    posts:game.posts.map(openPost),
    influenceReveal:revealInfluence(game),
    owners:settings.owners.map(owner=>owner.handle),
    frozen:[...game.frozen],
    players:game.players.map((p,i)=>({name:p.name,i,watch:p.watch??null,ready:game.phase==='trade'?Boolean(p.trade):Boolean(p.action)})),
    own:player?{i:index,cash:player.cash,shares:[...player.shares],gauge:player.gauge,worth:worth(player,game.prices)}:null,
    ranking:game.phase==='end'?game.players.map((p,i)=>({name:p.name,i,worth:worth(p,game.prices)}))
      .sort((a,b)=>b.worth-a.worth):null,
  };
}

export function playBots(game,rng=Math.random){
  if(!['trade','action'].includes(game.phase))return;
  const phase=game.phase;
  for(const [i,player] of game.players.entries()){
    if(i===0||game.phase!==phase)continue;
    const meta={round:game.round,phase};
    if(phase==='trade'&&!player.trade){
      const orders=emptyOrders();
      const toSell=player.shares.flatMap((n,j)=>n&&rng()<.35?[j]:[]);
      for(const j of toSell)orders[j]=-Math.ceil(player.shares[j]/2);
      const goodPosts=game.posts.filter(post=>post.direction>0);
      const prefer=i%3===1&&game.broadcast.direction>0?game.broadcast.symbol:
        i%3===2&&goodPosts.length?pick(goodPosts,rng).symbol:Math.floor(rng()*stocks.length);
      stepWatch(game,i,prefer,rng);
      const cash=player.cash-orders.reduce((sum,n,j)=>sum+n*game.prices[j],0);
      orders[prefer]+=Math.floor(cash*(.2+rng()*.32)/game.prices[prefer]);
      marketAction(game,i,{...meta,action:'trade',orders,perk:null},rng);
    }else if(phase==='action'&&!player.action){
      const actions=emptyActions();
      const held=game.posts.filter(post=>player.shares[post.symbol]>0);
      const desired=held.length?pick(held,rng):null;
      if(player.gauge>=2)actions[desired?.account??Math.floor(rng()*accounts.length)][desired?.direction===-1?2:0]=Math.floor(player.gauge*(.25+rng()*.48));
      marketAction(game,i,{...meta,action:'influence',actions},rng);
    }
  }
}

function stepWatch(game,i,symbol,rng){
  marketAction(game,i,{round:game.round,phase:game.phase,action:'watch',symbol},rng);
}
