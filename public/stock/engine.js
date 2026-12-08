import {idlePosts} from './feed-scenes.js?v=market-followup';
import {editorial,neutralEditorial} from './editorial.js?v=market-followup';
import {createBroadcast,publicBroadcast} from './market-media.js?v=trust-balance';
import {createIntel,intelLimit,intelSources} from './market-tips.js?v=market-followup';
export {intelSources} from './market-tips.js?v=intel-choice';
import {runCracks,splitStats,updatedCaption} from './market-cracks.js?v=trust-balance';

export const stocks = [
  {symbol:'NDV', name:'엔디비움', industry:'AI 반도체', price:140_000},
  {symbol:'AMR', name:'아모르블룸', industry:'뷰티·화장품', price:125_000},
  {symbol:'SSE', name:'삼송전자', industry:'전자·가전', price:105_000},
  {symbol:'SME', name:'에스엠파이어', industry:'엔터테인먼트', price:80_000},
  {symbol:'NLP', name:'네잎포털', industry:'검색·콘텐츠', price:95_000},
  {symbol:'KPP', name:'쿠팡팡', industry:'커머스·물류', price:65_000},
  {symbol:'TLM', name:'테슬론모빌리티', industry:'전기차', price:115_000},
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
  {id:'compliments',label:'선플',cost:2,stat:'influence',points:2}, {id:'reposts',label:'리포스트',cost:3,stat:'influence',points:3},
  {id:'likes',label:'좋아요',cost:2,stat:'trust',points:2}, {id:'praise',label:'칭찬 댓글',cost:3,stat:'trust',points:3},
  {id:'insults',label:'악플',cost:2,stat:'influence',points:-2}, {id:'reports',label:'신고',cost:3,stat:'influence',points:-3},
  {id:'dislikes',label:'싫어요',cost:2,stat:'trust',points:-2}, {id:'negative',label:'부정적 댓글',cost:3,stat:'trust',points:-3},
];
const formerGestures=[['compliments',1],['likes',2],['reposts',5],['insults',-1],['rumors',-2],['reports',-5]];
const olderGestures=[['likes',1],['reposts',2],['insults',-1],['rumors',-2]];
const legacyGestures=[olderGestures,formerGestures].map(list=>list.map(([id,points])=>({id,points,cost:Math.abs(points),stat:'influence'})));
const gesturesFor=row=>legacyGestures.find(list=>list.length===row.length)??gestures;
export const totalRounds = 12;
export const startCash = 1_000_000;
export const influencePerRound = 10;
export const priceMoveLimit = 38;
const moneyScale=1_000;
const priceStep=100;
const replayCount=3;
const replayWeight=.20;
const replayAgeDecay=.80;
const replayMoveLimit=5;
const pick = (list, rng) => list[Math.floor(rng()*list.length)];
const bounded = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const integer = (n, lo, hi) => Number.isInteger(n) && n>=lo && n<=hi;
const clone = x => structuredClone(x);
const require = (condition, message) => { if (!condition) throw Object.assign(Error(message), {status:400}); };

const channels=['insta','blog','x','cy','duk','gall'];
const accountStories=[
  [
    [17,'공구 리오더 확정 💗','강아지 산책 스카프 재주문 열었어요. 지난번에 놓친 분들 사이즈부터 확인해 주세요.'],
    [12,'릴스 조회수 백만 돌파','집에서 찍은 잠옷 영상이 백만이라니. 오늘부터 이게 제 공식 유니폼입니다.'],
    [17,'우리집 강아지, 노란 스카프로 탐색 탭 감 🐶','산책 나가자고 저 표정 짓는데 누가 이겨요. 리그램 너무 많이 돼서 댓글창에 강아지 친구들만 가득해요.',7],
    [14,'상자에 들어간 우리 고양이 팬 생김 🐱','새 장난감 사줬는데 택배 상자만 씀. 이 표정이 릴스로 퍼져서 다들 다음 편 기다리신대요.',8],
    [-20,'공구 배송 사과문','배송 늦어진 건 제 책임이에요. 취소 원하시는 분은 주문번호랑 같이 DM 주세요.'],
    [-9,'필터 전후 영상이 바뀌었어요','어제 올린 보정 비교 영상 순서가 반대였어요. 영상 내리고 다시 올릴게요.'],
    [-17,'릴스에 친구 강아지 사진을 쓴 건 제 실수예요','제 반려견처럼 보이게 올렸고 허락도 안 받았어요. 영상 내렸고 광고 게시물도 정리했습니다.'],
  ], [
    [20,'이달의 파워블로그 수상','이웃님들 덕분에 현관에 걸 상패가 생겼습니다. 따봉 하나씩 놓고 갑니다. 👍'],
    [11,'방문자 100만 기념 인사','매일 밤 11시에 와서 공감 눌러주신 분들, 닉네임을 전부 기억하고 있습니다.'],
    [15,'이웃들 덕에 예약 후기 지도 공유합니다','휴무일이랑 예약 링크까지 정리했습니다. 이웃님들이 알려주신 곳은 다음 글에 반영할게요.'],
    [-18,'협찬 표기 누락 사과드립니다','직접 결제라고 적은 체험기에 제공 내역이 있었습니다. 본문에 정정했습니다.'],
    [-8,'이웃 공개 사진이 뒤바뀌었습니다','나들이 후기 사진을 다른 날 것으로 올렸네요. 확인해 주신 이웃님 감사합니다.'],
    [-14,'이웃 이벤트 당첨 명단을 다시 뽑겠습니다','제 부계정이 당첨 명단에 들어갔습니다. 테스트로 넣은 계정을 거르지 못했습니다.'],
  ], [
    [16,'정리 타래 대형 계정이 인용함','잠깐만 알림이 안 멈추는데. 원글은 새벽에 졸면서 쓴 거임.'],
    [10,'밈 게시물이 탐라 한 바퀴 돌았다','저 오늘부로 탐라 공용 짤 제공자가 됐습니다. 원본은 맨 아래에.'],
    [14,'사라진 짤 원본 찾아서 알티 터짐','옛날 계정 백업에서 원출처 찾아 타래로 묶었음. 다들 인용에 자기 최애 짤 놓고 가는 중.'],
    [-18,'정정 타래 올립니다','어제 인용한 캡처는 앞뒤 문장이 잘린 버전이었음. 내 인용도 지우겠음.'],
    [-10,'투표 집계 타래 내림','중복표 빼니까 결과 반대였네. 내가 엑셀한테 졌다.'],
    [-17,'해명함. 닉 가린 게 원문이 아니었음','인용 한 줄로 사람 몰아간 거 인정합니다. 원문 붙이고 타래 잠글게요.'],
  ], [
    [19,'이주의 미니홈피로 선정됐어요','방명록이 이렇게 차다니… 방문해 준 일촌들에게 도토리 대신 하트 두고 감♡',2],
    [12,'일촌 천 명째 입장☆','천 번째 일촌이 들어왔어요. 오늘 배경음악은 신청곡으로 바꿈…',2],
    [16,'눈물 셀카 짤이 스크랩 1000번 됐ㄷr…','눈물 흘리는 건 괜찮은데 원본 사진 무보정이라 일촌만 봐야 함 ㅠ_ㅠ',0],
    [-16,'일촌 여러분에게 사과합니다','비밀 방명록으로 받은 사진을 앨범에 잘못 올렸어요. 사진은 내렸습니다.',0],
    [-8,'배경음악 신청 이벤트 취소','모아 둔 신청곡 목록이 날아갔어요… 기다린 일촌들에게 미안해요.',2],
    [-14,'일촌평 도배했다가 다들 끊고 감','굴다리 형 짤을 일촌평마다 붙였더니 정작 내 방명록만 잠김… 이제 스크랩 도배 안 함 ㅡㅡ',1],
  ], [
    [17,'애니 입문 가이드 공지 올라갔어','극장판 보러 가는 덬들용으로 보는 순서 올렸는데 공지에 걸렸어. 스포 없는 버전은 맨 위에!'],
    [13,'최애 아크릴 재판 정리해서 핫 갔어','구판이랑 받침대 호환되는지까지 정리했더니 다들 북마크해 줌 ㅠ 직구 덬들 배송 후기 기다릴게.',6],
    [11,'랜덤 캔뱃지 교환판 드디어 정리 끝','차애만 세 개 나온 덬들끼리 서로 보내주고 인증까지 다 올라옴. 다음 회차도 공지에 걸어둘게.',6],
    [-19,'본방 스포 제목에 쓴 거 미안해','자정 지나면 괜찮은 줄 알고 결말을 제목에 박았어. 아직 못 본 덬들 글 내렸어 정말 미안.'],
    [-15,'애니 굿즈 공구 차액 다시 돌려줄게','합배송 비용 잘못 나눴다는 댓글 봤어. 영수증 다시 올렸고 환불 받으려면 쪽지 부탁해.',6],
    [-9,'입덕 가이드 출처부터 다시 달게','다른 덬이 만든 움짤이랑 번역 가져오면서 출처를 빼먹었어. 원글 올라올 때까지 내릴게.'],
  ], [
    [18,'념글 3연속 달성했다','다른 유동인 줄 알았다는데 세 개 다 나임. 오늘 저녁 컵라면에 계란 추가한다.'],
    [13,'대나무집 강아지 짤 원본 찾아왔다','깨진 짤 말고 멀쩡한 파일 찾음. 개추 찍을 시간에 원본부터 저장해라 ㅋㅋ',3],
    [11,'갤주가 고정글 박아줌','입문짤 정리글 고정됐다. 다음에 또 묻는 놈 있으면 링크 던져라.',4],
    [-20,'인증글 지운 거 해명함','날짜 옛날 거 맞음. 오늘 찍었다고 올린 건 내 잘못이다. 글 내렸음.',5],
    [-8,'추천 수 집계 정정함','캡처 두 번 세고 선동했네. 원본 표 올린다.'],
    [-16,'개추 조작 걸렸으니 글 내림','부계로 개추 박은 거 맞음. 근데 박제짤 화질 왜 나보다 좋냐 ㅅㅂ.',4],
  ],
];
const accountScenes=[
 ['e7','e6','m7','m8','e8','e8','e8'],['h1','h1','h1','h1','h1','h1'],['n2','x0','x2','x1','n2','x1'],
 ['h3','m2','m0','h3','h3','c2'],['m6','m6','m6','m6','m6','m6'],['m3','m3','m4','m5','m5','m4'],
];
const accountResponses=[
 ['이번에도 공구 알림 켜놓고 기다릴게요.','그 영상 백만 번이나 봤다니 신기해요.','저 표정이면 산책 한 번 더 가야죠.','새 장난감보다 상자가 이겼네요.','배송 기다리는 사람들한테 일정도 꼭 알려주세요.','전후가 반대였다면 다시 봐야겠네요.','사진 주인한테도 직접 이야기해 주세요.'],
 ['수상 축하드려요. 매주 후기 읽던 이웃으로서 반갑네요.','백만 번째 방문자는 누굴지 궁금해요.','휴무일까지 표시해 두니 헛걸음 줄겠어요.','어떤 제품을 제공받았는지도 밝혀주세요.','날짜 바로잡아 주셔서 일정 다시 확인했어요.','재추첨 기준도 같이 공개해 주세요.'],
 ['이 타래가 여기까지 올 줄은 몰랐음','내 탐라에도 벌써 두 번 뜸','원본 찾던 사람한테 바로 보내줌','앞뒤 잘린 부분까지 다시 읽어봐야겠네','중복표 빼고 결과가 바뀌면 공지 고정 좀','원문 작성자 입장도 같이 남겨줘'],
 ['대문에 걸린 거 보고 놀러 왔어.','천 번째 손님은 쪽지 남겼어?','그 셀카 아직도 기억난다ㅋㅋ','비밀로 쓴 사진이라 당황했겠다.','기다리던 신청곡은 다음에 다시 받을 거야?','같은 짤 계속 올라와서 무슨 일인가 했어.'],
 ['스포 없는 순서라 입문할 때 도움 됐어.','구판 받침대 다시 쓸 수 있는지 나도 궁금했어.','중복 뱃지 교환할 덬 찾기 편해졌어.','아직 안 본 덬들 위해 제목부터 바꿔줘.','차액이 얼마인지 주문별로 알려주면 좋겠다.','번역한 덬한테 먼저 연락해 봤어?'],
 ['세 번 연속이면 오늘 라면 먹을 만하네.','저 화질로 보니까 강아지 표정 더 잘 보임.','이제 입문자 오면 고정글 보내면 되네.','오늘 사진인 줄 알았는데 날짜가 달랐네.','같은 캡처 두 번 세면 결과가 달라지지.','추천 조작이면 원글에도 정정 남겨라.'],
];
const storyWeights=[7,12,15,8,13,16];
export const emptyOrders = () => stocks.map(() => 0);
export const emptyActions = () => accounts.map(() => gestures.map(() => 0));
export const actionCost = matrix => matrix.reduce((sum,row) =>
  sum+gesturesFor(row).reduce((n,gesture,i)=>n+row[i]*gesture.cost,0),0);

export function changeTrust(value, delta) {
  const rebound=value<=10?2:value>=90?-2:0;
  return bounded(value+delta+rebound,0,100);
}

function story(game,symbol,channel,direction,rng){
  const neutral=direction===0;
  const sns=!neutral&&channel!=='news';
  const social=channel!=='news';
  const list=neutral&&social?idlePosts[channels.indexOf(channel)]:neutral?neutralEditorial.news:editorial[symbol][channel];
  const seen=game.seenStories??={};
  const key=channel+':'+(neutral?'idle':sns?`events:${symbol}`:symbol);
  const middle=list.length/2;
  const eligible=list.map((_,i)=>i).filter(i=>neutral||(direction>0?i<middle:i>=middle));
  let previous=seen[key]||[];
  let available=eligible.filter(i=>!previous.includes(i));
  if(!available.length){
    previous=previous.filter(i=>!eligible.includes(i));
    available=eligible;
  }
  const recent=new Set(sns?game.history.slice(-3).flatMap(row=>(row.posts??[]).map(post=>post.eventId)):[]);
  const fresh=available.filter(i=>!recent.has(list[i]?.eventId));
  const index=pick(fresh.length?fresh:available,rng);
  seen[key]=[...previous,index];
  const selected=list[index];
  if(social)return {...selected,symbol:neutral?null:symbol,direction,impact:neutral?0:selected.impact,index};
  return {symbol:neutral?null:symbol,body:selected,direction,impact:neutral?0:storyWeights[index],index};
}

function shuffled(items,rng){
  const result=items.slice();
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

function roundDirections(round,rng){
  const newsIdle=rng()<.117;
  const roll=rng();
  // An average of 1.5 alternative posts per six SNS slots preserves at least four stock posts.
  const alternateCount=roll<.10?0:roll<.40?1:2;
  const alternate=Array.from({length:alternateCount},()=>{
    const mood=rng();
    return mood<.20?0:mood<.60?2:-2;
  }).filter(mood=>round>1||mood===0);
  const trade=stocks.length-alternate.length-Number(newsIdle);
  const positive=Math.floor(trade/2)+(trade%2===1&&rng()<.5?1:0);
  const stockMoods=shuffled([...Array(positive).fill(1),...Array(trade-positive).fill(-1)],rng);
  const news=newsIdle?0:stockMoods.pop();
  return [news,...shuffled([...stockMoods,...alternate],rng)];
}

function drawAccountPost(game,account,accountTrend,rng){
  const previous=game.history.findLast(report=>report.posts?.some(post=>post.account===account&&post.accountTrend));
  const lastTitle=previous?.posts.find(post=>post.account===account).title;
  const stories=accountStories[account];
  const selected=pick(stories.filter(([weight,title])=>Math.sign(weight)===accountTrend&&title!==lastTitle),rng);
  const [weight,title,caption,meme]=selected;
  const magnitude=Math.min(20,Math.abs(weight)+Math.floor(rng()*7)-3);
  const slot=stories.indexOf(selected);
  const scene=accountScenes[account][slot];
  return {account,title,voice:title,caption,scene,eventId:'account-'+account+'-'+slot,responses:[accountResponses[account][slot]],symbol:null,direction:0,impact:0,artVariant:stories.indexOf(selected)%3,
    accountTrend,accountDelta:accountTrend*magnitude,meme};
}

function startRound(game, rng) {
  prepareNetwork(game,rng);
  const crackPosts=runCracks(game,stocks,shuffled,rng);
  const symbols=shuffled(stocks.map((_,i)=>i),rng), directions=roundDirections(game.round,rng);
  const news=story(game,symbols[0],'news',directions[0],rng);
  game.broadcast=createBroadcast(game,news,stocks,rng);
  if(game.broadcast.cause){
    const balance=directions.slice(1).reduce((sum,sign)=>sum+(Math.abs(sign)===1?sign:0),0);
    if(Math.abs(balance)>1){
      const majority=Math.sign(balance);
      const index=directions.findIndex((sign,i)=>i>0&&sign===majority);
      directions[index]=-majority;
    }
  }
  game.posts = accounts.map((_,i) => {
    if(crackPosts[i])return crackPosts[i];
    const mood=directions[i+1];
    if(Math.abs(mood)===2)return drawAccountPost(game,i,Math.sign(mood),rng);
    const {symbol,body,title,scene,responses,eventId,direction,impact,index}=story(game,symbols[i+1],channels[i],mood,rng);
    const edition=game.accountEditions[i];
    return {symbol,title,voice:title,account:i,scene,responses,eventId,direction,impact,artVariant:index%3,
      caption:updatedCaption(i,body,edition)};
  });
  game.players.forEach(player => {
    player.gauge=influencePerRound;
    player.trade=null;
    delete player.tradeOrders;
    delete player.tradeFills;
    player.tradeRevision=0;
    player.tradeDone=false;
    player.intelSource=null;
    player.tipRead=false;
    player.action=null;
    player.watch=null;
  });
  delete game.accountEvents;
  delete game.intel;
  game.phase='trade';
}

export function createMarket(names, rng = Math.random) {
  require(Array.isArray(names)&&integer(names.length,1,10),'참가 인원은 1~10명입니다.');
  const stats=accounts.map(()=>splitStats(50,rng,15));
  const game = {
    round:1,total:totalRounds,phase:'trade',priceScale:moneyScale,prices:stocks.map(stock=>stock.price),history:[],
    trusts:stats.map(({trust})=>trust),influences:stats.map(({influence})=>influence),
    owners:ownersByPlatform.map(list=>pick(list,rng)),
    players:names.map(name=>({name,cash:startCash,shares:emptyOrders(),basis:emptyOrders(),gauge:0})),
  };
  startRound(game,rng);
  return game;
}

function ensureCurrency(game){
  if(game.priceScale===moneyScale)return;
  const scale=moneyScale/(game.priceScale??1);
  const reprice=prices=>prices.map(price=>price*scale);
  game.prices=reprice(game.prices);
  for(const player of game.players)player.cash*=scale;
  for(const player of game.players){
    if(player.basis)player.basis=player.basis.map(cost=>cost===null?null:cost*scale);
  }
  for(const report of game.history){
    report.before=reprice(report.before);
    report.prices=reprice(report.prices);
  }
  game.priceScale=moneyScale;
}

function marketSettings(game){
  // Sessions created before influence was introduced keep their original account owners.
  const seed=game.players.map(player=>player.name).join('/').split('').reduce((n,char)=>(n*31+char.charCodeAt(0))>>>0,0);
  return {
    broadcastInfluence:game.broadcastInfluence??game.outletInfluences?.[0]??5+seed%6,
    influences:accounts.map((_,i)=>game.influences?.[i]??1+(seed>>>(i*4))%49),
    trusts:accounts.map((_,i)=>game.trusts?.[i]??50-(1+(seed>>>(i*4))%49)),
    owners:accounts.map(({handle},i)=>game.owners?.[i]??{handle,signature:''}),
  };
}

function prepareNetwork(game,rng){
  const settings=marketSettings(game);
  game.influences=settings.influences;
  game.trusts=settings.trusts;
  game.owners=settings.owners;
  game.outletInfluences??=Array.from({length:2},()=>15+Math.floor(rng()*36));
  game.lastExposure??=accounts.map(()=>-99);
  game.trustMomentum??=accounts.map(()=>0);
  game.accountEditions??=accounts.map(()=>0);
}

export function tradeQuote(cash, shares, prices, orders) {
  require(Array.isArray(orders)&&orders.length===stocks.length&&orders.every(n=>integer(n,-10000,10000)),'주문 수량을 확인하세요.');
  const nextShares=shares.map((n,i)=>n+orders[i]);
  require(nextShares.every(n=>n>=0),'보유 수량보다 많이 팔 수 없습니다.');
  const nextCash=cash-orders.reduce((sum,n,i)=>sum+n*prices[i],0);
  require(nextCash>=0,'주문에 필요한 잔액이 부족합니다.');
  return {cash:nextCash,shares:nextShares};
}

const snsPriceScale=.50;

const reactionWeights=[.40,.47,.54,.61,.68,.75];
export function marketReaction(influence, strength, rng=Math.random){
  // Each audience segment independently acts on the same report.
  return reactionWeights.reduce((sum,weight)=>sum+(rng()*100<influence?strength*weight:0),0);
}

const openPost=({symbol,title,account,voice,caption,direction,artVariant,genericArt,scene,responses,eventId,accountTrend,meme,comments})=>({
  symbol,title,account,voice,caption,
  ...(scene?{scene}:{}),...(eventId?{eventId}:{}),...(responses?{responses:[...responses]}:{}),
  ...(comments?.some(comment=>comment.trend)?{comments:clone(comments.filter(comment=>comment.trend))}:{}),
  ...(accountTrend?{accountTrend}:{}),
  ...(Number.isInteger(artVariant)?{art:{tone:direction===0?'idle':direction>0?'upbeat':'downbeat',variant:artVariant,
    ...(genericArt?{generic:true}:{}),
    ...(Number.isInteger(meme)?{meme}:{}),
  }}:{}),
});
const snapshotRounds = [3,6,9];

function revealInfluence(game){
  const previous=snapshotRounds.includes(game.round)&&game.phase==='result'?game.round:snapshotRounds.includes(game.round-1)?game.round-1:null;
  if(previous===null)return null;
  const report=game.history.find(item=>item.round===previous);
  return report?.influenceSnapshot?{round:previous,...clone(report.influenceSnapshot)}:null;
}

function socialDelta(votes){
  const net=votes.reduce((sum,n)=>sum+n,0);
  if(!net)return 0;
  const sign=Math.sign(net);
  const allies=votes.filter(n=>Math.sign(n)===sign).length;
  const scale=bounded(Math.sqrt(4/votes.length),.65,1.4);
  const bonus=bounded(Math.floor((allies-1)*scale),0,3);
  const magnitude=Math.abs(net);
  const threshold=10+Math.round(4*scale);
  const adjusted=Math.min(magnitude,threshold)+Math.max(0,magnitude-threshold)*.35*scale;
  return sign*Math.min(15+Math.round(10*scale),Math.round(adjusted)+bonus);
}

const openAccountEvent=({account,title,caption})=>({account,title,caption});

function applyAccountDelta(game,deltas,account,change){
  game.influences[account]+=change;
  deltas[account]+=change;
  return Math.sign(change);
}

const replayVoices=[
  ['저장해 둔 제가 맞았네요','이거 저장했던 사람 저예요…'],['이웃님 후기 다시 읽었습니다','이웃님, 이번에는 한 번 더 확인할게요'],
  ['이 글 타래 다시 돈다','아 이거 지금 보니 쎄함'],['다시 스크랩하고 가요…☆','일촌이라도 이건 다시 봐야겠어여 ㅠ'],
  ['덬들 이 글 다시 보자','덬들 이 후기 이제 좀 다르게 보이지 않아?'],['옛날 글 다시 떴다 ㅋㅋ','이 글 믿고 들어간 갤러 있냐'],
];

function replayPastPosts(game,deltas,moves,priceWeight,rng){
  const replayMoves=stocks.map(()=>0), picked=[];
  for(const [account,delta] of deltas.entries()){
    if(!delta)continue;
    const eligible=game.history.flatMap(({round,posts})=>(posts??[]).flatMap(post=>
      post.account===account&&!post.deleted&&post.marketSignal!==0&&integer(post.symbol,0,stocks.length-1)?[{round,post}]:[]));
    for(const {round,post} of shuffled(eligible,rng).slice(0,replayCount)){
      const sign=Math.sign(post.marketSignal??(post.art?.tone==='downbeat'?-1:1));
      const amount=sign*delta*replayWeight*priceWeight*replayAgeDecay**(game.round-round-1);
      replayMoves[post.symbol]+=amount;
      picked.push({account,round,post,amount,trend:Math.sign(delta)});
    }
  }
  const withReplay=(i,amount)=>movePrice(game.prices[i],moves[i]+bounded(amount,-replayMoveLimit,replayMoveLimit));
  const groups=new Map();
  for(const {account,round,post,amount,trend} of picked){
    const {symbol}=post;
    const final=withReplay(symbol,replayMoves[symbol]);
    const without=withReplay(symbol,replayMoves[symbol]-amount);
    if(final===without||final===withReplay(symbol,0))continue;
    const reaction=final>without?'상승 쪽으로 기울었다':'하락 쪽으로 기울었다';
    const change=final-game.prices[symbol];
    const market=change>0?'오늘은 올랐네':change<0?'오늘은 내렸네':'오늘 종가는 그대로네';
    const source=game.broadcast.cause?.account===account?game.broadcast.media.name+' 방송':game.posts[account]?.accountTrend?'오늘 계정 공지':'이번 라운드 반응';
    const topic=post.title??post.voice??'지난 후기';
    const comment=`‘${topic}’ 글, ${source} 보고 다시 읽었어요. ${post.responses?.[0]??replayVoices[account][trend>0?0:1]} 이번엔 이 글의 영향이 ${trend>0?'커져서':'줄어서'} ${stocks[symbol].name} 가격이 ${reaction}고 해요. ${market}.`;
    (post.comments??=[]).push({id:`replay-${game.round}-${account}-${round}`,round:game.round,trend,name:'다시 읽은 네티즌',text:comment});
    if(!groups.has(account))groups.set(account,{account,trend,posts:[]});
    groups.get(account).posts.push({round,symbol,trend:Math.sign(final-without)});
  }
  replayMoves.forEach((move,i)=>{moves[i]+=bounded(move,-replayMoveLimit,replayMoveLimit);});
  return [...groups.values()];
}

function movePrice(price,move){
  const units=price/priceStep;
  const min=Math.max(8_000/priceStep,Math.ceil(units*(100-priceMoveLimit)/100));
  const max=Math.floor(units*(100+priceMoveLimit)/100);
  return bounded(Math.round(units*(1+move/100)),min,max)*priceStep;
}

function settle(game, rng) {
  prepareNetwork(game,rng);
  const settings=marketSettings(game);
  const noActions=gestures.map(()=>0);
  const rows=accounts.map((_,i)=>game.players.map(player=>player.action[i]??noActions));
  const votes=stat=>rows.map(list=>list.map(row=>gesturesFor(row).reduce((sum,gesture,j)=>
    sum+(gesture.stat===stat?row[j]*gesture.points:0),0)));
  const reactions=rows.map(list=>{
    const counts=Object.fromEntries(gestures.map(({id})=>[id,0]));
    counts.rumors=0;
    for(const row of list)gesturesFor(row).forEach(({id},i)=>{counts[id]+=row[i];});
    return counts;
  });
  const trustVotes=votes('trust'), influenceVotes=votes('influence');
  game.trusts=settings.trusts.map((trust,i)=>changeTrust(trust,Math.floor(rng()*7)-3+socialDelta(trustVotes[i])));
  game.trusts.forEach((trust,i)=>{game.trustMomentum[i]+=trust-settings.trusts[i];});
  const drifted=settings.influences.map(influence=>influence+Math.floor(rng()*7)-3);
  game.influences=drifted.map((influence,i)=>influence+socialDelta(influenceVotes[i]));
  const deltas=game.influences.map((influence,i)=>influence-drifted[i]);
  const moves=stocks.map(()=>0);
  const priceWeight=(4/game.players.length)**.06;
  const verified=game.broadcast;
  const overlay=verified.cause;
  if(!overlay){
    const newsMove=marketReaction(verified.media?.influence??settings.broadcastInfluence,verified.direction*verified.impact*priceWeight,rng);
    if(verified.symbol!==null)moves[verified.symbol]+=newsMove;
  }
  for(const post of game.posts){
    const strength=post.direction*post.impact*snsPriceScale*priceWeight;
    const temporary=overlay?.account===post.account?overlay.delta:0;
    const effective=game.influences[post.account]+temporary;
    const move=marketReaction(bounded(effective,0,100),strength,rng);
    post.marketSignal=move;
    if(post.symbol!==null)moves[post.symbol]+=move;
  }
  for(const post of game.posts){
    if(post.accountDelta)applyAccountDelta(game,deltas,post.account,post.accountDelta);
  }
  const accountEvents=game.accountEvents?.map(event=>({...openAccountEvent(event),
    trend:applyAccountDelta(game,deltas,event.account,event.delta),
  }));
  game.pendingCracks??={};
  game.influences.forEach((influence,i)=>{
    if(influence>100||influence<0)game.pendingCracks[i]??=influence>100?'upper':'lower';
  });
  if(overlay)deltas[overlay.account]+=overlay.delta;
  const replays=replayPastPosts(game,deltas,moves,priceWeight,rng);
  const before=game.prices;
  game.prices=before.map((price,i)=>movePrice(price,moves[i]));
  for(const post of game.posts){
    const i=post.symbol;
    if(i!==null&&game.prices[i]===movePrice(before[i],moves[i]-post.marketSignal))post.marketSignal=0;
  }
  const changes=game.prices.map((price,i)=>Number(((price/before[i]-1)*100).toFixed(1)));
  const showTip=!snapshotRounds.includes(game.round);
  const intel=showTip?createIntel(game.round,game.trusts,game.history,game.owners.map(o=>o.handle),game.players.length,rng):null;
  game.history.push({round:game.round,before:[...before],prices:[...game.prices],changes,
    posts:game.posts.map(post=>({...openPost(post),marketSignal:post.marketSignal,reactions:reactions[post.account]})),
    ...(accountEvents?.length?{accountEvents}:{}),replays,
    trustSnapshot:[...game.trusts],
    ...(intel?{intel,intelChoices:game.players.map(()=>null)}:{}),
    ...(snapshotRounds.includes(game.round)?{influenceSnapshot:{sgj:game.outletInfluences[0],cyc:game.outletInfluences[1],social:[...game.influences]}}:{}),
  });
  game.phase=showTip?'tip':'result';
}

export function marketAction(game, index, input, rng = Math.random) {
  migrateIntel(game);
  const player=game.players[index];
  require(player && input && input.round===game.round && input.phase===game.phase,'진행 단계가 변경됐습니다.');
  ensureCurrency(game);
  if(input.action==='watch'){
    require(['trade','action'].includes(game.phase)&&(input.symbol===null||integer(input.symbol,0,stocks.length-1)),
      '관심 종목을 확인하세요.');
    player.watch=input.symbol;
  }else if(input.action==='trade'){
    require(game.phase==='trade'&&!player.tradeDone,'거래 턴이 이미 종료됐습니다.');
    const revision=tradeRevision(player);
    require(input.tradeRevision===undefined?!player.trade:input.tradeRevision===revision,
      '주문 내역이 갱신됐습니다. 현재 체결 내역을 확인하세요.');
    require(input.perk==null,'이 거래에는 주식 주문만 입력할 수 있습니다.');
    const quote=tradeQuote(player.cash,player.shares,game.prices,input.orders);
    const basis=holdingBasis(player);
    player.basis=quote.shares.map((quantity,i)=>{
      if(!quantity)return 0;
      const order=input.orders[i];
      if(basis[i]===null)return null;
      return order>=0?basis[i]+order*game.prices[i]:basis[i]*quantity/player.shares[i];
    });
    Object.assign(player,quote);
    player.trade=true;
    player.tradeRevision=revision+1;
    const filled=tradeFills(player);
    player.tradeFills={buy:filled.buy.map((amount,i)=>amount+Math.max(input.orders[i],0)),
      sell:filled.sell.map((amount,i)=>amount+Math.max(-input.orders[i],0))};
    delete player.tradeOrders;
  }else if(input.action==='endTrade'){
    require(game.phase==='trade'&&!player.tradeDone,'거래 턴이 이미 종료됐습니다.');
    require(input.tradeRevision===undefined||input.tradeRevision===tradeRevision(player),
      '주문 내역이 갱신됐습니다. 현재 체결 내역을 확인하세요.');
    player.tradeDone=true;
    if(game.players.every(p=>p.tradeDone)){
      prepareNetwork(game,rng);
      game.phase='action';
    }
  }else if(input.action==='readIntel'){
    require(game.phase==='tip'&&!player.tipRead&&!player.intelSource&&intelSources.some(source=>source.id===input.source),'정보를 확인할 곳을 선택하세요.');
    player.intelSource=input.source;
    game.history.at(-1).intelChoices[index]=input.source;
  }else if(input.action==='ackTip'){
    require(game.phase==='tip'&&!player.tipRead&&player.intelSource,'이미 확인했거나 제보 단계가 아닙니다.');
    player.tipRead=true;
    if(game.players.every(p=>p.tipRead)){
      if(game.round===(game.total??totalRounds))game.phase='end';
      else {game.round++;startRound(game,rng);}
    }
  }else if(input.action==='influence'){
    require(game.phase==='action'&&!player.action,'아직 행동할 수 없거나 배분이 확정됐습니다.');
    const actions=input.actions;
    const gauge=Math.min(player.gauge,influencePerRound);
    require(Array.isArray(actions)&&(actions.length===accounts.length||(game.posts.length===4&&actions.length===4))&&actions.every(row=>
      Array.isArray(row)&&row.length===gesturesFor(row).length&&row.every(n=>integer(n,0,gauge))), '영향력·신뢰도 배분을 확인하세요.');
    const spent=actionCost(actions);
    require(spent<=gauge,'영향력 게이지가 부족합니다.');
    player.gauge=0;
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

const holdingBasis=player=>player.basis??player.shares.map(quantity=>quantity?null:0);
const tradeRevision=player=>player.tradeRevision??Number(Boolean(player.trade));

function tradeFills(player){
  const previous=player.tradeOrders??emptyOrders();
  return player.tradeFills??{buy:previous.map(amount=>Math.max(amount,0)),sell:previous.map(amount=>Math.max(-amount,0))};
}

function selectedIntel(intel,source){
  const i=intelSources.findIndex(item=>item.id===source);
  return i>=0&&intel?.tipPackets?.[i]?{source,tips:[...intel.tipPackets[i].tips]}:null;
}

function migrateIntel(game){
  if(game.phase==='intel')game.phase='action';
  delete game.intel;
  if(game.phase!=='tip')return;
  const report=game.history.at(-1);
  if(!report||report.round!==game.round||report.intel)return;
  const values=report.trustSnapshot??game.trusts;
  let seed=values.reduce((sum,value)=>Math.imul(sum^value,16777619),game.round);
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  report.intel=createIntel(game.round,values,game.history.slice(0,-1),game.owners.map(o=>o.handle),game.players.length,rng);
  report.intelChoices=game.players.map(p=>p.intelSource??null);
}

export function marketView(game,index){
  migrateIntel(game);
  ensureCurrency(game);
  const player=game.players[index];
  const settings=marketSettings(game);
  const removed=new Set(game.history.flatMap(report=>(report.posts??[]).filter(post=>post.deleted)
    .map(post=>`${report.round}:${post.account}`)));
  const history=game.history.map(({influenceSnapshot,trustSnapshot,tipKeys,tipPackets,tips,posts,replays,intel,intelChoices,...record})=>({
    ...clone(record),
    ...(!snapshotRounds.includes(record.round)&&(tipPackets?.[index]?.tips||tips)?{tips:clone(tipPackets?.[index]?.tips??tips)}:{}),
    ...(!snapshotRounds.includes(record.round)&&intelChoices?.[index]?{intel:selectedIntel(intel,intelChoices[index])}:{}),
    ...(posts?{posts:posts.map(({marketSignal,comments,...post})=>{
      const replays=comments?.filter(comment=>comment.trend);
      return clone({...post,...(replays?.length?{comments:replays}:{})});
    })}:{}),
    ...(replays?{replays:replays.flatMap(replay=>{
      const surviving=replay.posts.filter(post=>!removed.has(`${post.round}:${replay.account}`));
      return surviving.length?[{...replay,posts:clone(surviving)}]:[];
    })}:{}),
  }));
  return {
    round:game.round,total:game.total??(game.phase==='end'?game.round:totalRounds),phase:game.phase,
    prices:[...game.prices],history,
    broadcast:publicBroadcast(game.broadcast),
    posts:game.posts.map(openPost),
    intel:game.phase==='tip'?{limit:intelLimit(game.players.length),...selectedIntel(game.history.at(-1)?.intel,player?.intelSource)}:null,
    accountEvents:(game.accountEvents??[]).map(openAccountEvent),
    influenceReveal:revealInfluence(game),
    owners:settings.owners.map(owner=>owner.handle),
    players:game.players.map((p,i)=>({name:p.name,i,watch:p.watch??null,
      ready:game.phase==='trade'?Boolean(p.tradeDone):game.phase==='tip'?Boolean(p.tipRead):Boolean(p.action)})),
    own:player?{i:index,cash:player.cash,shares:[...player.shares],basis:[...holdingBasis(player)],tradeCommitted:Boolean(player.trade),
      ...(game.phase==='trade'?{tradeRevision:tradeRevision(player),...(player.trade?{tradeFills:clone(tradeFills(player))}:{})}:{}),
      gauge:player.action?0:Math.min(influencePerRound,player.gauge),worth:worth(player,game.prices)}:null,
    ranking:game.phase==='end'?game.players.map((p,i)=>({name:p.name,i,worth:worth(p,game.prices)}))
      .sort((a,b)=>b.worth-a.worth):null,
  };
}

export function playBots(game,rng=Math.random){
  if(!['trade','tip','action'].includes(game.phase))return;
  ensureCurrency(game);
  const phase=game.phase;
  for(const [i,player] of game.players.entries()){
    if(i===0||game.phase!==phase)continue;
    const meta={round:game.round,phase};
    if(phase==='trade'&&!player.trade&&!player.tradeDone){
      const orders=emptyOrders();
      const toSell=player.shares.flatMap((n,j)=>n&&rng()<.35?[j]:[]);
      for(const j of toSell)orders[j]=-Math.ceil(player.shares[j]/2);
      const goodPosts=game.posts.filter(post=>post.direction>0);
      const prefer=i%3===1&&game.broadcast.symbol!==null&&game.broadcast.direction>0?game.broadcast.symbol:
        i%3===2&&goodPosts.length?pick(goodPosts,rng).symbol:Math.floor(rng()*stocks.length);
      stepWatch(game,i,prefer,rng);
      const cash=player.cash-orders.reduce((sum,n,j)=>sum+n*game.prices[j],0);
      orders[prefer]+=Math.floor(cash*(.2+rng()*.32)/game.prices[prefer]);
      marketAction(game,i,{...meta,action:'trade',orders},rng);
    }
    if(phase==='trade'&&!player.tradeDone){
      marketAction(game,i,{...meta,action:'endTrade'},rng);
    }else if(phase==='tip'&&!player.tipRead){
      if(!player.intelSource)marketAction(game,i,{...meta,action:'readIntel',source:intelSources[i%intelSources.length].id},rng);
      marketAction(game,i,{...meta,action:'ackTip'},rng);
    }else if(phase==='action'&&!player.action){
      const actions=emptyActions();
      const held=game.posts.filter(post=>player.shares[post.symbol]>0);
      const desired=held.length?pick(held,rng):null;
      const budget=Math.min(player.gauge,influencePerRound);
      if(budget>=1){
        const negative=desired?.direction===-1||(!desired&&rng()<.35);
        const row=actions[desired?.account??Math.floor(rng()*accounts.length)];
        const offset=(negative?4:0)+(rng()<.42?2:0);
        let points=Math.floor(budget*(.35+rng()*.66));
        while(points>=2){
          const choice=offset+Number(points>=3&&points!==4);
          row[choice]++;
          points-=gestures[choice].cost;
        }
      }
      marketAction(game,i,{...meta,action:'influence',actions},rng);
    }
  }
}

function stepWatch(game,i,symbol,rng){
  marketAction(game,i,{round:game.round,phase:game.phase,action:'watch',symbol},rng);
}


