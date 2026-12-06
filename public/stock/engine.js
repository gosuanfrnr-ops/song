import {editorial} from './editorial.js';

export const stocks = [
  {symbol:'NDV', name:'엔디비움', industry:'AI 반도체', price:140},
  {symbol:'AMR', name:'아모르블룸', industry:'뷰티·화장품', price:125},
  {symbol:'SSE', name:'삼송전자', industry:'전자·가전', price:105},
  {symbol:'SME', name:'에스엠파이어', industry:'엔터테인먼트', price:80},
  {symbol:'NLP', name:'네잎포털', industry:'검색·콘텐츠', price:95},
  {symbol:'KPP', name:'쿠팡팡', industry:'커머스·물류', price:65},
  {symbol:'TLM', name:'테슬론모빌리티', industry:'전기차', price:115},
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
export const totalRounds = 12;
export const startCash = 1000;
export const influencePerRound = 10;
const pick = (list, rng) => list[Math.floor(rng()*list.length)];
const bounded = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const integer = (n, lo, hi) => Number.isInteger(n) && n>=lo && n<=hi;
const clone = x => structuredClone(x);
const require = (condition, message) => { if (!condition) throw Object.assign(Error(message), {status:400}); };

const channels=['insta','blog','x','cy'];
const storyWeights=[7,12,15,8,13,16];
const voices = [
  {
    good:['요즘 이것만 씀 📸','장바구니에서 꺼내 봄','친구한테 바로 링크 보냄'],
    bad:['이거 산 분들 잠깐 모여 봐요 😬','언박싱 사고 났어요','추천했던 사람 일단 사과할게요'],
  },
  {
    good:['따봉이의 실사용 메모','이웃 공개 사용기','사진과 같이 정리한 후기'],
    bad:['[내돈내산] 오늘 울면서 정리한 글','따봉이도 이 건은 일단 보류','이웃님들, 체크리스트 갱신합니다'],
  },
  {
    good:['헉 이거 찐임','인증 가져옴','이 얘기 타래 여는 중 🧵'],
    bad:['야 이거 누가 설명 좀','방금 봄. 나만 얼음 됨?','아니 이 타이밍에 이게 뜬다고?'],
  },
  {
    good:['오늘의 기분 ˚설렘˚','☆ 주주일기 드디어 반짝임 ☆','내 미니미 오늘도 웃는다 ^_^'],
    bad:['오늘의 기분 ˚눈물˚','방명록에 위로 좀 남겨주세여','내 포트폴리오는 지금 비 오는 중 ☂'],
  },
];

export const emptyOrders = () => stocks.map(() => 0);
export const emptyActions = () => accounts.map(() => gestures.map(() => 0));
export const actionCost = matrix => matrix.reduce((sum,row) => sum + row.reduce((n,count,i) => n+count*Math.abs(gestures[i].points),0),0);

export function changeTrust(value, delta) {
  const next = Math.max(1, value+delta);
  return (next-1)%100+1;
}

function story(game,symbol,channel,rng){
  const list=editorial[symbol][channel];
  const seen=game.seenStories??={};
  const key=channel+':'+symbol;
  const previous=seen[key]||[];
  const available=list.map((_,i)=>i).filter(i=>!previous.includes(i));
  const index=pick(available.length?available:list.map((_,i)=>i),rng);
  seen[key]=[...(available.length?previous:[]),index];
  return {symbol,body:list[index],direction:index<3?1:-1,impact:storyWeights[index],index};
}

function startRound(game, rng) {
  const {owners}=marketSettings(game);
  const symbols = stocks.map((_,i) => i);
  const headlineStock = pick(symbols,rng);
  const news=story(game,headlineStock,'news',rng);
  game.broadcast={symbol:headlineStock,title:stocks[headlineStock].name+' · '+news.body,direction:news.direction,impact:news.impact};
  game.posts = accounts.map((_,i) => {
    // One independent pick per account, so several accounts may cover the same stock.
    const {symbol,body,direction,impact,index}=story(game,pick(symbols,rng),channels[i],rng);
    const voice = voices[i];
    const heading=i===0&&symbol===0&&index===0?'오늘 데일리룩에 그래픽카드 💅':pick(direction>0?voice.good:voice.bad,rng);
    return {symbol,title:heading,account:i,roll:rng(),artVariant:index%3,voice:heading,direction,impact,
      caption:(body+' '+owners[i].signature).trim()};
  });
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

export function tradeQuote(cash, shares, prices, orders) {
  require(Array.isArray(orders)&&orders.length===stocks.length&&orders.every(n=>integer(n,-10000,10000)),'주문 수량을 확인하세요.');
  const nextShares=shares.map((n,i)=>n+orders[i]);
  require(nextShares.every(n=>n>=0),'보유 수량보다 많이 팔 수 없습니다.');
  const nextCash=cash-orders.reduce((sum,n,i)=>sum+n*prices[i],0);
  require(nextCash>=0,'주문에 필요한 잔액이 부족합니다.');
  return {cash:nextCash,shares:nextShares};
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
  const rows=accounts.map((_,i)=>game.players.map(player=>player.action[i]));
  const votes=rows.map(list=>list.map(row=>row.reduce((sum,count,j)=>sum+count*gestures[j].points,0)));
  const reactions=rows.map(list=>{
    const [likes,reposts,insults,rumors]=gestures.map((_,i)=>list.reduce((sum,row)=>sum+row[i],0));
    return {likes,reposts,insults,rumors};
  });
  game.trusts=game.trusts.map(trust=>changeTrust(trust,Math.floor(rng()*7)-3));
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
  game.history.push({round:game.round,before:[...before],prices:[...game.prices],changes,
    posts:game.posts.map(post=>({...openPost(post),reactions:reactions[post.account]})),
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
    require(input.perk==null,'이 거래에는 주식 주문만 입력할 수 있습니다.');
    const quote=tradeQuote(player.cash,player.shares,game.prices,input.orders);
    Object.assign(player,quote);
    player.trade=true;
    if(game.players.every(p=>p.trade))game.phase='action';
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
      marketAction(game,i,{...meta,action:'trade',orders},rng);
    }else if(phase==='action'&&!player.action){
      const actions=emptyActions();
      const held=game.posts.filter(post=>player.shares[post.symbol]>0);
      const desired=held.length?pick(held,rng):null;
      if(player.gauge>=2){
        const negative=desired?.direction===-1||(!desired&&rng()<.35);
        const gesture=(negative?2:0)+Number(rng()<.4);
        actions[desired?.account??Math.floor(rng()*accounts.length)][gesture]=
          Math.floor(player.gauge*(.25+rng()*.48)/Math.abs(gestures[gesture].points));
      }
      marketAction(game,i,{...meta,action:'influence',actions},rng);
    }
  }
}

function stepWatch(game,i,symbol,rng){
  marketAction(game,i,{round:game.round,phase:game.phase,action:'watch',symbol},rng);
}
