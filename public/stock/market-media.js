export const mediaBalance={
  eventCap:.22, eventBase:.042, eventScale:.08, targetCooldown:3, gap:1,
  lowTrustBias:.58, highTrustBias:.65,
  strongThreshold:14, strongMin:8, strongMax:26, trustBias:.20,
  weakMin:5, weakMax:9, strongMinDelta:11, strongMaxDelta:20,
};

const outlets=[
  {name:'SGJ',kind:'news',format:'공식 보도'}, {name:'CYC',kind:'news',format:'공식 보도'},
];
const hosts=[
  {name:'하루한컷 민결',avatar:'🎬',kind:'creator',format:'일상 브이로그',influence:20,
    openings:['매니저가 뜯기도 전에 써 봤어요','퇴근길에 구독자랑 얘기해 봄','촬영장에서 다들 이 얘기만 하더라고요'],
    specials:['동료가 추천해 준 계정, 같이 봤어요','요즘 촬영팀이 저장한다는 그 계정','제가 직접 챙겨 보던 기록을 공개해요']},
  {name:'주방 밖 도셰프',avatar:'🍳',kind:'creator',format:'시식·실사용 리뷰',influence:23,
    openings:['주방에서 일주일 써 봤습니다','팀원들이 고른 오늘의 실사용 후기','광고 회의 전에 뒷이야기부터'],
    specials:['우리 팀이 다시 찾은 후기의 주인공','댓글에서 알려주신 그 계정 만나 봤어요','대충 넘길 뻔한 꼼꼼한 사용기']},
  {name:'퇴근요정 솔비트',avatar:'🎧',kind:'creator',format:'라이브 Q&A',influence:17,
    openings:['구독자가 갑자기 링크를 던졌어요','오늘 라이브 끝내기 전에 이 얘기만','대기실에서 직접 테스트해 봄'],
    specials:['라이브에서 다 같이 추천한 계정','구독자 제보 덕에 좋은 기록 찾았어요','댓글창이 먼저 알아본 후기']},
  {name:'도파민 상황판',avatar:'🔺',kind:'recap',format:'실시간 쟁점 정리',influence:21,
    openings:{up:['이건 호재 맞습니다','반응 뒤집혔습니다. 좋은 쪽으로요','이 소식에 구매 후기 쏟아졌습니다'],
      down:['악재 터졌습니다. 이 장면부터 보세요','좋다던 댓글창이 불만으로 뒤집혔습니다','보유 중이면 이 문제부터 보세요']},
    specials:[['공구 환불 밀린 사이 판매글부터 삭제','구매자들이 환불일을 묻던 판매글은 내려갔고, 공지에는 새 환불 날짜도 없습니다.'],
      ['내돈내산이라더니 협찬 표시 누락','같은 후기의 처음 게시본과 나중에 협찬 표시를 붙인 게시본을 화면에 띄웠습니다.'],
      ['이벤트 당첨자 명단에 운영자 부계정','당첨 발표 전에 운영자가 같은 보조 계정으로 올렸던 인증 글을 대조했습니다.']]},
  {name:'캡처보관소 7번',avatar:'📼',kind:'recap',format:'캡처·기록 대조',influence:18,
    openings:{up:['좋아진 부분만 골라 전후 비교했습니다','호평 쏟아진 이유, 원본부터 봅니다','반갑다는 반응이 나온 장면 캡처'],
      down:['문제된 부분 캡처했습니다','불만 폭주한 장면 원본 공개','이건 악재입니다. 빠진 내용까지 대조합니다']},
    specials:[['공지 수정하고 환불 기한을 앞당겼다','첫 공지에는 주말까지 가능하다고 적혀 있었는데, 수정본에는 신청이 이미 끝났다고 나옵니다.'],
      ['제보받은 사진을 본인 구매 인증으로 올렸다','원본 작성자가 올린 사진과 인증 글의 잘린 사진을 화면에 나란히 놓았습니다.'],
      ['품절이라고 링크 닫더니 유료방에서만 판매','공개 피드의 품절 안내와 구독자 방에 남은 구매 안내를 시간순으로 붙였습니다.']]},
  {name:'댓글캐는 밤토끼',avatar:'🐇',kind:'recap',format:'새벽 댓글 탐방',influence:24,
    openings:{up:['댓글창 여기만 환호 중입니다','이건 잘했다는 반응이 먼저 떴습니다','새벽 댓글에서 먼저 포착한 호재'],
      down:['댓글창에 불만 쏟아졌습니다','이건 웃고 넘길 일이 아닙니다','새벽 댓글에서 터진 악재 가져왔습니다']},
    specials:[['후기 지우라고 보낸 DM이 댓글에 올라왔다','구매자가 남긴 화면에 후기 삭제를 요청한 메시지와 처음 작성한 후기가 함께 남아 있습니다.'],
      ['유료 자료방 닫고 환불 문의에 답 안 했다','구독자가 올린 결제 화면과 폐쇄 공지를 모았습니다. 환불 안내는 올라오지 않았습니다.'],
      ['협찬이냐는 질문만 골라 지웠다','댓글 작성자들이 각자 저장해 둔 질문 화면을 올렸습니다. 현재 글에서는 같은 댓글이 보이지 않습니다.']]},
];

const pick=(items,rng)=>items[Math.floor(rng()*items.length)];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

export function specialProfile(trust){
  const good=(trust/100)**1.35*mediaBalance.highTrustBias;
  const bad=Math.max(0,(36-trust)/210)*mediaBalance.lowTrustBias*5;
  return [
    {sign:1,weight:.024+good},
    {sign:-1,weight:.024+bad},
  ];
}

export function strongThreshold(trust,sign){
  const b=mediaBalance;
  return clamp(b.strongThreshold-(trust-45)*sign*b.trustBias,b.strongMin,b.strongMax);
}

function chooseSpecial(game,rng){
  const b=mediaBalance;
  if(game.round===1)return null;
  if(game.round-(game.lastSpecialRound??-99)<=b.gap)return null;
  const options=game.trusts.flatMap((trust,account)=>{
    if(game.round-game.lastExposure[account]<=b.targetCooldown)return [];
    const momentum=game.trustMomentum[account];
    return specialProfile(trust).map(option=>({...option,account,trust,momentum}));
  });
  const total=options.reduce((sum,option)=>sum+option.weight,0);
  if(!total||rng()>=Math.min(b.eventCap,b.eventBase+total*b.eventScale))return null;
  let draw=rng()*total;
  return options.find(option=>(draw-=option.weight)<0)??options.at(-1);
}

function nextMedium(game,kind,rng){
  const pool=kind==='news'?outlets:hosts.filter(item=>item.kind===kind);
  const cycles=game.mediaCycles??={};
  const used=cycles[kind]??[];
  const last=used.at(-1);
  const available=pool.filter(item=>!used.includes(item.name));
  const selected=pick(available.length?available:pool.filter(item=>item.name!==last),rng);
  cycles[kind]=[...(available.length?used:[]),selected.name];
  const influence=kind==='news'?game.outletInfluences[outlets.indexOf(selected)]:selected.influence;
  return {...selected,influence};
}

export function createBroadcast(game,story,stocks,rng){
  const b=mediaBalance;
  const event=chooseSpecial(game,rng);
  if(event){
    const {account,sign,trust,momentum}=event;
    const aligned=Math.max(0,sign*momentum);
    const strong=aligned>=strongThreshold(trust,sign);
    const media=nextMedium(game,strong?'news':sign>0?'creator':'recap',rng);
    const magnitude=strong
      ?clamp(Math.round(b.strongMinDelta+(media.influence-15)*.15+aligned*.12),b.strongMinDelta,b.strongMaxDelta)
      :clamp(Math.round(b.weakMin+aligned*.25),b.weakMin,b.weakMax);
    const owner=game.owners[account].handle;
    const lastPost=game.history.findLast(round=>round.posts?.some(post=>post.account===account&&!post.deleted))
      ?.posts.find(post=>post.account===account&&!post.deleted);
    const focus=stocks[lastPost?.symbol]?.name;
    const copy=strong?sign>0?['게시 기록과 실제 후속 사례가 일치','정보 출처 공개에 이용자 호평','검증 요청에 원자료 공개']:
      ['게시 기록 논란에 질의 잇따라','공지와 이전 글 사이 불일치 확인','게시물 정정 경위에 이목 집중']:null;
    const context=focus?`최근 ${focus} 소식을 다룬 게시글을 함께 확인했습니다.`:'최근 게시 기록을 시간순으로 모았습니다.';
    const lead=media.kind==='creator'?'팔로워가 추천해 준 후기와 구독자 반응을 같이 봤어요.':
      '취재진은 계정의 공개 기록과 이용자 반응을 대조했습니다.';
    const episode=strong?pick(copy,rng):pick(media.specials,rng);
    const caption=media.kind==='recap'?episode[1]:`${lead} ${context}`;
    const title=media.kind==='recap'?`[폭로] ${owner}, ${episode[0]}`:strong?`${owner} · ${episode}`:`${episode} ｜ ${owner}`;
    game.trustMomentum[account]=0;
    game.lastExposure[account]=game.round;
    game.lastSpecialRound=game.round;
    return {media,cause:{account,sign,delta:sign*magnitude},symbol:null,direction:0,impact:0,title,caption};
  }
  const roll=story.symbol===null?0:rng();
  const media=nextMedium(game,roll<.56?'news':roll<.78?'creator':'recap',rng);
  const headline=story.symbol===null?story.body:`${stocks[story.symbol].name} · ${story.body}`;
  const openings=media.kind==='recap'?media.openings[story.direction>0?'up':'down']:media.openings;
  return {media,symbol:story.symbol,title:media.kind==='news'?headline:`${pick(openings,rng)} ｜ ${headline}`,
    direction:story.direction,impact:story.impact};
}

export function publicBroadcast({symbol,title,media,cause,caption,direction}){
  const stockTrend=media?.kind==='recap'&&!cause&&symbol!=null&&(direction===1||direction===-1)?direction:0;
  const displayTitle=stockTrend?`[${stockTrend>0?'종목 호재':'종목 악재'}] ${title}`:title;
  return {symbol,title:displayTitle,name:media?.name??'SGJ',kind:media?.kind??'news',format:media?.format??'공식 보도',
    avatar:media?.avatar??'',trust:100,
    ...(stockTrend?{stockTrend}:{}),
    ...(cause?{cause:{account:cause.account,sign:cause.sign},caption}:{}),
  };
}
