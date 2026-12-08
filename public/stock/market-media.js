export const mediaBalance={
  eventCap:.22, eventBase:.042, eventScale:.08, targetCooldown:3, gap:1,
  lowTrustBias:.58, highTrustBias:.65,
  badBiasLimit:36, badBiasTaperStart:30, badBiasTaperEnd:70,
  strongThreshold:14, strongMin:8, strongMax:26, trustBias:.20,
  weakMin:5, weakMax:9, strongMinDelta:11, strongMaxDelta:20,
};

const outlets=[
  {name:'SGJ',kind:'news',format:'공식 보도'}, {name:'CYC',kind:'news',format:'공식 보도'},
];
const hosts=[
  {name:'하루한컷 민결',avatar:'🎬',kind:'creator',format:'일상 브이로그',influence:20,
    openings:['촬영팀도 이건 추천하더라고요','구독자들이 왜 좋아하는지 알겠어요','이번 소식은 기다린 보람이 있네요'],
    specials:['동료가 추천해 준 계정, 같이 봤어요','요즘 촬영팀이 저장한다는 그 계정','제가 직접 챙겨 보던 기록을 공개해요']},
  {name:'주방 밖 도셰프',avatar:'🍳',kind:'creator',format:'시식·실사용 리뷰',influence:23,
    openings:['우리 팀에서 칭찬 나온 이유가 있네요','마음에 들어서 리뷰 끝나도 계속 쓰려고요','기대보다 좋아서 팀원한테도 추천했어요'],
    specials:['우리 팀이 다시 찾은 후기의 주인공','댓글에서 알려주신 그 계정 만나 봤어요','대충 넘길 뻔한 꼼꼼한 사용기']},
  {name:'퇴근요정 솔비트',avatar:'🎧',kind:'creator',format:'라이브 Q&A',influence:17,
    openings:['라이브 채팅창도 다들 반겼어요','기다리던 팬들한테 이 소식부터 전할게요','요즘 댓글에서 칭찬이 끊이질 않더라고요'],
    specials:['라이브에서 다 같이 추천한 계정','구독자 제보 덕에 좋은 기록 찾았어요','댓글창이 먼저 알아본 후기']},
  {name:'도파민 상황판',avatar:'🔺',kind:'recap',format:'실시간 쟁점 정리',influence:21,
    openings:['좋다던 댓글창이 불만으로 뒤집혔습니다','논란 커졌습니다. 문제된 부분부터 보세요','이거 그냥 넘길 일이 아닙니다'],
    specials:[['공구 환불 밀린 사이 판매글부터 삭제','구매자들이 환불일을 묻던 판매글은 내려갔고, 공지에는 새 환불 날짜도 없습니다.'],
      ['내돈내산이라더니 협찬 표시 누락','같은 후기의 처음 게시본과 나중에 협찬 표시를 붙인 게시본을 화면에 띄웠습니다.'],
      ['이벤트 당첨자 명단에 운영자 부계정','당첨 발표 전에 운영자가 같은 보조 계정으로 올렸던 인증 글을 대조했습니다.']]},
  {name:'캡처보관소 7번',avatar:'📼',kind:'recap',format:'캡처·기록 대조',influence:18,
    openings:['논란 된 부분 캡처했습니다','불만 폭주한 이유, 원본부터 봅니다','문제 터진 시점부터 대조했습니다'],
    specials:[['공지 수정하고 환불 기한을 앞당겼다','첫 공지에는 주말까지 가능하다고 적혀 있었는데, 수정본에는 신청이 이미 끝났다고 나옵니다.'],
      ['제보받은 사진을 본인 구매 인증으로 올렸다','원본 작성자가 올린 사진과 인증 글의 잘린 사진을 화면에 나란히 놓았습니다.'],
      ['품절이라고 링크 닫더니 유료방에서만 판매','공개 피드의 품절 안내와 구독자 방에 남은 구매 안내를 시간순으로 붙였습니다.']]},
  {name:'댓글캐는 밤토끼',avatar:'🐇',kind:'recap',format:'새벽 댓글 탐방',influence:24,
    openings:['댓글창에 불만 쏟아졌습니다','반응 싸늘합니다. 댓글부터 보시죠','새벽 댓글에서 불거진 논란 가져왔습니다'],
    specials:[['후기 지우라고 보낸 DM이 댓글에 올라왔다','구매자가 남긴 화면에 후기 삭제를 요청한 메시지와 처음 작성한 후기가 함께 남아 있습니다.'],
      ['유료 자료방 닫고 환불 문의에 답 안 했다','구독자가 올린 결제 화면과 폐쇄 공지를 모았습니다. 환불 안내는 올라오지 않았습니다.'],
      ['협찬이냐는 질문만 골라 지웠다','댓글 작성자들이 각자 저장해 둔 질문 화면을 올렸습니다. 현재 글에서는 같은 댓글이 보이지 않습니다.']]},
];

const pick=(items,rng)=>items[Math.floor(rng()*items.length)];
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

function negativeWeight(trust,soften=true){
  const {badBiasLimit,badBiasTaperStart,badBiasTaperEnd,lowTrustBias}=mediaBalance;
  const taper=soften&&trust>badBiasTaperStart;
  const distance=taper
    ?(badBiasLimit-badBiasTaperStart)*(badBiasTaperEnd-trust)/(badBiasTaperEnd-badBiasTaperStart)
    :badBiasLimit-trust;
  return .024+Math.max(0,distance/210)*lowTrustBias*5;
}

export function specialProfile(trust){
  const good=(trust/100)**1.35*mediaBalance.highTrustBias;
  return [
    {sign:1,weight:.024+good},
    {sign:-1,weight:negativeWeight(trust)},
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
  // Keep the chance of a broadcast separate from the adjusted choice of target and direction.
  const frequencyWeight=options.reduce((sum,option)=>sum+(option.sign<0?negativeWeight(option.trust,false):option.weight),0);
  if(!total||rng()>=Math.min(b.eventCap,b.eventBase+frequencyWeight*b.eventScale))return null;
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

// The six entries in each row follow the newsroom's six signed events.
const coverage=[
 ['주문 접수분이 첫 출고 물량을 넘어 다음 생산분 예약이 열렸습니다.','계약 물량을 따로 배정해 기업 고객에게 순차 납품합니다.','새 도구를 내려받으면 소규모 편집실에서도 렌더 작업을 시작할 수 있습니다.','제조사가 팬 작동을 확인한 뒤 해당 일련번호 제품을 교환하기로 했습니다.','업데이트 뒤 게임이 종료되는 사례가 접수돼 게임사가 임시 수정본을 배포했습니다.','냉각 부품을 기다리는 조립 업체들이 고객에게 새 인도 일정을 안내하고 있습니다.'],
 ['매장 추가 입고분도 이틀 만에 팔려 다음 물량 예약을 받습니다.','일부 매장에서만 가능했던 색상 상담을 지역 지점에서도 예약할 수 있게 됐습니다.','기존 온라인 판매에 오프라인 판매처가 추가돼 직접 테스트한 뒤 구입할 수 있습니다.','판매처가 불량 리필의 제조 번호를 공개하고 교환 접수를 시작했습니다.','판매처가 누락된 성분을 보완하고 기존 구매자에게 주문 취소 방법을 안내했습니다.','펌프를 눌러도 향수가 나오지 않는다는 문의가 이어져 교환과 반품을 받고 있습니다.'],
 ['첫 배정 물량이 일찍 소진돼 일부 매장은 두 번째 입고분의 예약을 받습니다.','같은 가정에서 교체 전후 사용량을 대조한 결과 시범 가구의 전력 소비가 줄었습니다.','계약 학교에 수업용 태블릿을 순차 공급하며 교재 열람과 필기에 사용합니다.','새 제품 안에 포장 조각이 남았다는 신고를 받고 해당 생산분 출고 전 검사를 시작했습니다.','접히는 부위에서 소리가 난다는 접수 건에 대해 점검 후 무상 수리를 진행합니다.','앱과 외부 입력 모두에서 화면이 깨진다는 신고를 받고 업데이트를 점검 중입니다.'],
 ['추가 판매 좌석까지 소진돼 예매처는 취소분만 다시 판매한다고 안내했습니다.','발매 직후 해외 스트리밍이 늘며 신인 그룹의 곡이 순위권에 진입했습니다.','현장에 오기 어려운 팬에게 온라인 관람권을 추가로 판매합니다.','무대를 점검하는 동안 해당 회차 예매자에게 취소와 환불 절차를 안내합니다.','인쇄가 번진 초도 앨범을 받은 구매자에게 교환품을 다시 보냅니다.','결제 뒤 방송에 접속하지 못한 회원을 대상으로 환불 접수를 열었습니다.'],
 ['해외 서비스와 정식 번역 계약을 맺고 현지 독자의 사전 구독을 받습니다.','요약에서 원문으로 바로 이동할 수 있어 문서를 대조하는 단계가 줄었습니다.','새로 등록한 점포가 늘면서 이용자가 검색할 수 있는 지역 상점도 늘었습니다.','권리 관계 확인이 끝날 때까지 신규 회차 공개와 판매를 멈춥니다.','실제 등록 내용과 다른 광고가 노출돼 해당 기간의 광고 집행 비용을 보상합니다.','한 번 충전해도 카드 승인이 반복된 건을 대조해 중복분을 돌려줍니다.'],
 ['물류센터가 배송을 시작해 이전에는 이틀 걸리던 지역에서도 다음 날 받게 됩니다.','농가에서 바로 보내는 상품의 재주문이 늘어 추가 물량을 협의하고 있습니다.','회수한 배송함을 다시 투입하면서 일회용 포장과 신규 배송함 구입이 줄었습니다.','식사 시간에 맞춰 주문한 상품이 늦어져 주문 취소와 환불 문의가 몰렸습니다.','온도 기록이 기준을 벗어난 상품의 판매를 멈추고 배송이 끝난 물량도 회수합니다.','물건을 가져가기 전 완료로 표시된 주문이 있어 환불 처리를 다시 확인하고 있습니다.'],
 ['대기 주문을 소화하기 위해 조립 라인을 추가하고 예약 순서대로 일정을 안내합니다.','멈춰 있던 충전기를 다시 가동해 동시에 쓸 수 있는 충전 자리가 늘었습니다.','기존 구매자도 대상 차량을 조회한 뒤 연장된 보증을 적용받을 수 있습니다.','검사 대상 배터리를 장착한 차량은 확인을 마친 뒤에 인도합니다.','실제 충전량과 승인 내역을 대조해 잘못 빠져나간 금액을 돌려줍니다.','추운 날 예상보다 주행거리가 짧다는 문의에 동일 조건의 검증을 추가합니다.'],
];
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
  const media=nextMedium(game,roll<.56?'news':story.direction>0?'creator':'recap',rng);
  const headline=story.symbol===null?story.body:`${stocks[story.symbol].name} · ${story.body}`;
  return {media,symbol:story.symbol,title:media.kind==='news'?headline:`${pick(media.openings,rng)} ｜ ${headline}`,
    caption:coverage[story.symbol]?.[story.index],direction:story.direction,impact:story.impact};
}

export function publicBroadcast({symbol,title,media,cause,caption}){
  return {symbol,title,name:media?.name??'SGJ',kind:media?.kind??'news',format:media?.format??'공식 보도',
    avatar:media?.avatar??'',trust:100,
    ...(caption?{caption}:{}),...(cause?{cause:{account:cause.account,sign:cause.sign}}:{}),
  };
}

