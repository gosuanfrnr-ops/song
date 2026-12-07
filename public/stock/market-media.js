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
    openings:['지금까지 나온 자료 3분 요약','새 캡처에 댓글창 난리 남','다시 정리했습니다. 여기부터 보세요'],
    specials:['삭제 직전까지 남아 있던 제보들','이 계정, 공개 기록의 시간순 정리','이전 글과 오늘 입장을 비교했습니다']},
  {name:'캡처보관소 7번',avatar:'📼',kind:'recap',format:'캡처·기록 대조',influence:18,
    openings:['캡처 원본부터 나란히 놓겠습니다','어제와 오늘 바뀐 부분 체크','해당 화면을 천천히 다시 돌려봄'],
    specials:['말이 달라진 지점만 모았습니다','저장된 화면과 본문을 나란히 놓아봄','댓글이 지적한 날짜, 기록으로 확인']},
  {name:'댓글캐는 밤토끼',avatar:'🐇',kind:'recap',format:'새벽 댓글 탐방',influence:24,
    openings:['댓글창이 먼저 알아봤다는데','새벽에 묻힌 질문 가지고 옴','반응 갈린 이유 댓글부터 읽습니다'],
    specials:['이 계정의 지워진 댓글을 둘러싼 의문','답변 기다리는 구독자들, 무슨 일이 있었나','새벽 댓글에서 시작된 검증 요청']},
];

const pick=(items,rng)=>items[Math.floor(rng()*items.length)];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

export function credibility(trust){
  return {weight:(trust/100)**1.35, reversal:Math.max(0,(36-trust)/210), quiet:trust<40?trust/100+.33:1};
}

export function specialProfile(trust){
  const {weight,reversal}=credibility(trust);
  const good=weight*mediaBalance.highTrustBias;
  const bad=reversal*mediaBalance.lowTrustBias*5;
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
      media.kind==='recap'?'가장 많이 캡처된 댓글부터 보겠습니다.':'취재진은 계정의 공개 기록과 이용자 반응을 대조했습니다.';
    const caption=`${lead} ${context}`;
    const title=strong?`${owner} · ${pick(copy,rng)}`:
      `${pick(media.specials,rng)} ｜ ${owner}`;
    game.trustMomentum[account]=0;
    game.lastExposure[account]=game.round;
    game.lastSpecialRound=game.round;
    return {media,cause:{account,sign,delta:sign*magnitude},symbol:null,direction:0,impact:0,title,caption};
  }
  const roll=story.symbol===null?0:rng();
  const media=nextMedium(game,roll<.56?'news':roll<.78?'creator':'recap',rng);
  const headline=story.symbol===null?story.body:`${stocks[story.symbol].name} · ${story.body}`;
  return {media,symbol:story.symbol,title:media.kind==='news'?headline:`${pick(media.openings,rng)} ｜ ${headline}`,
    direction:story.direction,impact:story.impact};
}

export function publicBroadcast({symbol,title,media,cause,caption}){
  return {symbol,title,name:media?.name??'SGJ',kind:media?.kind??'news',format:media?.format??'공식 보도',
    avatar:media?.avatar??'',trust:100,
    ...(cause?{cause:{account:cause.account,sign:cause.sign},caption}:{}),
  };
}
