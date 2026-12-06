import {editorial,neutralEditorial} from './editorial.js';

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
  {platform:'더꾸', handle:'지나가던꾸', icon:'♡', color:'fandom'},
  {platform:'디쓱갤', handle:'개미갤 유동', icon:'▤', color:'gallery'},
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
  [{handle:'지나가던꾸', signature:'덬들 의견 궁금해.'}, {handle:'무명의 더꾸', signature:'나만 그런 거면 조용히 스크랩할게…'},
    {handle:'포카정리중인꾸', signature:'댓은 편하게 달아줘 ♡'}],
  [{handle:'개미갤 유동', signature:'ㅇㅇ 일단 인증은 함'}, {handle:'허접차트고닉', signature:'반박시 댓글 ㄱ'},
    {handle:'갤에사는개미', signature:'짤 주워가라'}],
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

const channels=['insta','blog','x','cy','duk','gall'];
const storyWeights=[7,12,15,8,13,16];
const voices = [
  {
    good:['요즘 이것만 씀 📸','장바구니에서 꺼내 봄','친구한테 바로 링크 보냄'],
    bad:['이거 산 분들 잠깐 모여 봐요 😬','언박싱 사고 났어요','추천했던 사람 일단 사과할게요'],
    idle:['소소한 하루 저장','오늘 사진 한 장','별일 없는 날'],
  },
  {
    good:['따봉이의 실사용 메모','이웃 공개 사용기','사진과 같이 정리한 후기'],
    bad:['[내돈내산] 오늘 울면서 정리한 글','따봉이도 이 건은 일단 보류','이웃님들, 체크리스트 갱신합니다'],
    idle:['이웃 공개 일상','산책 기록','가벼운 오늘 메모'],
  },
  {
    good:['헉 이거 찐임','인증 가져옴','이 얘기 타래 여는 중 🧵'],
    bad:['야 이거 누가 설명 좀','방금 봄. 나만 얼음 됨?','아니 이 타이밍에 이게 뜬다고?'],
    idle:['아 심심하다','오늘의 뻘글','타래 아님 그냥 얘기'],
  },
  {
    good:['오늘의 기분 ˚설렘˚','☆ 주주일기 드디어 반짝임 ☆','내 미니미 오늘도 웃는다 ^_^'],
    bad:['오늘의 기분 ˚눈물˚','방명록에 위로 좀 남겨주세여','내 포트폴리오는 지금 비 오는 중 ☂'],
    idle:['˚ 오늘도 미니홈피 ˚','할 일 없ㄷr…','방명록 열어둠'],
  },
  {
    good:['덬들 이거 후기 봤어?','이거 나만 이제 알았어?','같이 볼 덬 모여봐 ♡'],
    bad:['이거 혹시 나만 당황함?','나 이 후기 보고 좀 놀랐어','덬들아 원문 보고 얘기하자'],
    idle:['덬들 뭐해','잡담 하나만 해도 돼?','지나가는 덬들 안녕'],
  },
  {
    good:['ㅇㅇ 실물 인증 들고옴','야 이건 좀 된다','이거 주작 아니고 직접 봄'],
    bad:['야 갤 켜봐 이거 실화냐','짤부터 봐라 말이 안 나옴','ㅇㅇ 이거 망한 거 맞냐'],
    idle:['갤 왜 조용함','뻘글임','심심한 유동 들어와라'],
  },
];

export const emptyOrders = () => stocks.map(() => 0);
export const emptyActions = () => accounts.map(() => gestures.map(() => 0));
export const actionCost = matrix => matrix.reduce((sum,row) => sum + row.reduce((n,count,i) => n+count*Math.abs(gestures[i].points),0),0);

export function changeTrust(value, delta) {
  const next = Math.max(1, value+delta);
  return (next-1)%100+1;
}

function story(game,symbol,channel,direction,rng){
  const neutral=direction===0;
  const list=neutral?neutralEditorial[channel]:editorial[symbol][channel];
  const seen=game.seenStories??={};
  const key=channel+':'+(neutral?'idle':symbol);
  const eligible=list.map((_,i)=>i).filter(i=>neutral||(direction>0?i<3:i>=3));
  let previous=seen[key]||[];
  let available=eligible.filter(i=>!previous.includes(i));
  if(!available.length){
    previous=previous.filter(i=>!eligible.includes(i));
    available=eligible;
  }
  const index=pick(available,rng);
  seen[key]=[...previous,index];
  return {symbol:neutral?null:symbol,body:list[index],direction,impact:neutral?0:storyWeights[index],index};
}

function shuffled(items,rng){
  const result=items.slice();
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

function roundDirections(rng){
  const pickNeutral=rng();
  const neutral=pickNeutral<.30?0:pickNeutral<.88?1:2;
  const trade=stocks.length-neutral;
  const positive=Math.floor(trade/2)+(trade%2===1&&rng()<.5?1:0);
  return shuffled([...Array(positive).fill(1),...Array(trade-positive).fill(-1),...Array(neutral).fill(0)],rng);
}

function startRound(game, rng) {
  const {owners}=marketSettings(game);
  const symbols=shuffled(stocks.map((_,i)=>i),rng), directions=roundDirections(rng);
  const news=story(game,symbols[0],'news',directions[0],rng);
  game.broadcast={symbol:news.symbol,title:news.symbol===null?news.body:stocks[news.symbol].name+' · '+news.body,
    direction:news.direction,impact:news.impact};
  game.posts = accounts.map((_,i) => {
    const {symbol,body,direction,impact,index}=story(game,symbols[i+1],channels[i],directions[i+1],rng);
    const voice = voices[i];
    const heading=i===0&&symbol===0&&index===0?'오늘 데일리룩에 그래픽카드 💅':
      pick(direction===0?voice.idle:direction>0?voice.good:voice.bad,rng);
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
    influences:accounts.map((_,i)=>game.influences?.[i]??12+(seed>>>(i*4))%17),
    trusts:accounts.map((_,i)=>game.trusts?.[i]??15+(seed>>>(i*4))%72),
    owners:accounts.map(({handle},i)=>game.owners?.[i]??{handle,signature:''}),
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
  ...(Number.isInteger(artVariant)?{art:{tone:direction===0?'idle':direction>0?'upbeat':'downbeat',variant:artVariant}}:{}),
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
  const noActions=gestures.map(()=>0);
  const rows=accounts.map((_,i)=>game.players.map(player=>player.action[i]??noActions));
  const votes=rows.map(list=>list.map(row=>row.reduce((sum,count,j)=>sum+count*gestures[j].points,0)));
  const reactions=rows.map(list=>{
    const [likes,reposts,insults,rumors]=gestures.map((_,i)=>list.reduce((sum,row)=>sum+row[i],0));
    return {likes,reposts,insults,rumors};
  });
  game.trusts=settings.trusts.map(trust=>changeTrust(trust,Math.floor(rng()*7)-3));
  game.influences=settings.influences.map((influence,i)=>
    bounded(influence+socialDelta(votes[i])+Math.floor(rng()*7)-3,1,100));
  const moves=stocks.map(()=>0);
  const verified=game.broadcast;
  const newsMove=marketReaction(settings.broadcastInfluence,verified.direction*verified.impact,rng);
  if(verified.symbol!==null)moves[verified.symbol]+=newsMove;
  for(const post of game.posts){
    const strength=postMove(game.trusts[post.account],post.direction,post.impact,post.roll);
    const move=marketReaction(game.influences[post.account],strength,rng);
    if(post.symbol!==null)moves[post.symbol]+=move;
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
    require(Array.isArray(actions)&&(actions.length===accounts.length||(game.posts.length===4&&actions.length===4))&&actions.every(row=>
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
