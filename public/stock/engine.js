export const stocks = [
  {symbol:'NDV', name:'엔디비움', industry:'AI 반도체', price:140, good:'차세대 AI 칩 수주 확대', bad:'신형 가속기 발열 논란'},
  {symbol:'MST', name:'마이크로소프톤', industry:'소프트웨어', price:125, good:'기업용 클라우드 계약 체결', bad:'업데이트 오류로 서비스 중단'},
  {symbol:'SSE', name:'삼송전자', industry:'전자·가전', price:105, good:'신형 폴더블 사전 주문 흥행', bad:'신형 가전 포장서 벌레 발견 논란'},
  {symbol:'SME', name:'에스엠파이어', industry:'엔터테인먼트', price:80, good:'월드투어 전석 매진', bad:'인기 그룹 공연 취소설'},
  {symbol:'NLP', name:'네잎포털', industry:'검색·콘텐츠', price:95, good:'웹툰 판권 해외 수출', bad:'검색 광고 오류 피해 신고'},
  {symbol:'KPP', name:'쿠팡팡', industry:'커머스·물류', price:65, good:'신규 물류센터 조기 가동', bad:'새벽 배송 지연으로 환불 접수'},
  {symbol:'TLM', name:'테슬론모빌리티', industry:'전기차', price:115, good:'보급형 전기차 예약 급증', bad:'배터리 점검으로 출고 지연'},
];

export const accounts = [
  {platform:'인스타샷', handle:'@차트언니', icon:'◎', color:'pink'},
  {platform:'네잎블로그', handle:'장마감노트', icon:'✎', color:'green'},
  {platform:'엑수', handle:'@호가레이더', icon:'×', color:'ink'},
  {platform:'싸이타운', handle:'주주 일기장', icon:'〰', color:'orange'},
];

export const gestures = [
  {label:'좋아요', points:1}, {label:'리포스트', points:2},
  {label:'악플 달기', points:-1}, {label:'가짜뉴스 퍼뜨리기', points:-2},
];
export const perks = {
  boost:{label:'신뢰도 매수', price:100, description:'+5%p'},
  freeze:{label:'신뢰도 동결', price:150, description:'이번 라운드 행동·자연 변동 차단'},
};
export const totalRounds = 10;
export const startCash = 1000;
export const trustPerRound = 10;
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
const captions = [
  '오늘 피드에서 제일 말 많은 소식. 여러분 생각은요?',
  '장 마감 전 체크할 이슈. 후속 자료가 나오면 업데이트합니다.',
  '방금 들어온 제보. 이거 시장에 반영된 건가?',
  '주주 일기장에 스크랩. 오늘 종가 나오면 다시 읽어봐야지.',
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
  return {symbol,title:stock.name+' · '+topic,direction,impact};
}

function startRound(game, rng) {
  const symbols = stocks.map((_,i) => i);
  const headlineStock = pick(symbols,rng);
  game.broadcast = story(headlineStock,rng,true);
  game.posts = accounts.map((_,i) => {
    // One independent pick per account, so several accounts may cover the same stock.
    const item = story(pick(symbols,rng),rng,false);
    return {...item, account:i, caption:captions[i], roll:rng()};
  });
  game.frozen = accounts.map(() => false);
  game.players.forEach(player => {
    player.gauge+=trustPerRound;
    player.trade=null;
    player.action=null;
  });
  game.phase='trade';
}

export function createMarket(names, rng = Math.random) {
  require(Array.isArray(names)&&integer(names.length,1,10),'참가 인원은 1~10명입니다.');
  const game = {
    round:1, phase:'trade', prices:stocks.map(stock=>stock.price), history:[],
    trusts:accounts.map(()=>15+Math.floor(rng()*72)),
    players:names.map(name=>({name,cash:startCash,shares:emptyOrders(),gauge:0})),
  };
  startRound(game,rng);
  return game;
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

function settle(game, rng) {
  const effects=accounts.map(()=>0);
  for(const player of game.players){
    if(player.trade?.kind==='boost')effects[player.trade.account]+=5;
    player.action.forEach((row,i)=>{effects[i]+=row.reduce((n,count,j)=>n+count*gestures[j].points,0)});
  }
  game.trusts=game.trusts.map((trust,i)=>{
    const drift=game.frozen[i]?0:Math.floor(rng()*9)-4;
    return changeTrust(trust,effects[i]+drift);
  });
  const moves=stocks.map(()=>0);
  const verified=game.broadcast;
  moves[verified.symbol]+=verified.direction*verified.impact;
  for(const post of game.posts){
    moves[post.symbol]+=postMove(game.trusts[post.account],post.direction,post.impact,post.roll);
  }
  const before=game.prices;
  game.prices=before.map((price,i)=>Math.max(8,Math.round(price*(1+bounded(moves[i],-42,42)/100))));
  const changes=game.prices.map((price,i)=>Number(((price/before[i]-1)*100).toFixed(1)));
  game.history.push({round:game.round,before:[...before],prices:[...game.prices],changes});
  game.phase=game.round===totalRounds?'end':'result';
}

export function marketAction(game, index, input, rng = Math.random) {
  const player=game.players[index];
  require(player && input && input.round===game.round && input.phase===game.phase,'진행 단계가 변경됐습니다.');
  if(input.action==='trade'){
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
      Array.isArray(row)&&row.length===gestures.length&&row.every(n=>integer(n,0,100))), '신뢰도 배분을 확인하세요.');
    const spent=actionCost(actions);
    require(spent<=player.gauge,'신뢰 게이지가 부족합니다.');
    require(actions.every((row,i)=>!game.frozen[i]||row.every(n=>n===0)),'동결된 계정에는 배분할 수 없습니다.');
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
  const publicStory=({symbol,title})=>({symbol,title});
  return {
    round:game.round,phase:game.phase,prices:[...game.prices],history:clone(game.history),
    broadcast:publicStory(game.broadcast),
    posts:game.posts.map(({account,caption,...item})=>({...publicStory(item),account,caption})),
    frozen:[...game.frozen],
    players:game.players.map((p,i)=>({name:p.name,i,ready:game.phase==='trade'?Boolean(p.trade):Boolean(p.action)})),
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
      const prefer=game.broadcast.direction>0&&rng()<.65?game.broadcast.symbol:Math.floor(rng()*stocks.length);
      const cash=player.cash-orders.reduce((sum,n,j)=>sum+n*game.prices[j],0);
      orders[prefer]+=Math.floor(cash*(.2+rng()*.32)/game.prices[prefer]);
      marketAction(game,i,{...meta,action:'trade',orders,perk:null},rng);
    }else if(phase==='action'&&!player.action){
      const actions=emptyActions();
      const open=accounts.flatMap((_,j)=>game.frozen[j]?[]:[j]);
      if(open.length&&player.gauge>=2)actions[pick(open,rng)][rng()<.67?0:2]=Math.floor(player.gauge*(.3+rng()*.5));
      marketAction(game,i,{...meta,action:'influence',actions},rng);
    }
  }
}
