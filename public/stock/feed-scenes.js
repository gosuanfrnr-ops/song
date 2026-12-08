// Scene codes select whole cells of an inspected photo or illustration sheet.
const sectors=['ndv','amr','sse','sme','nlp','kpp','tlm'];
const sectorSubjects=[
 ['그래픽카드','조립용 장비 진열대','가속기 칩','열이 나는 그래픽카드','비어 있는 진열대','불량 그래픽카드'],
 ['틴트 발색','쿠션과 리필','화장품 매대','갈라진 쿠션','매장 교환 창구','피부 자극'],
 ['폴더블 폰','가전 매장','전자제품 예약 줄','가전 포장','수리 중인 기기','화면이 깨진 TV'],
 ['응원봉 든 관객','신인 무대','공연 관중','폐쇄된 무대','반품 앨범','속상한 팬'],
 ['웹툰 화면','서비스 이용자','연재 작품','인증 오류','빈 서비스 화면','서비스 장애'],
 ['배송 도착','물류센터','받은 택배','젖은 상자','배송 지연','반품 물량'],
 ['전기차 시승','충전소','조립 공장','배터리 점검','인도 대기 차량','차량 고장'],
];
const forumSubjects=[
 ['그래픽카드 개봉','냉각팬','편집 환경','과열','꺼진 모니터','반품 상자'],
 ['틴트 발색','쿠션','뷰티 제품','깨진 내용물','립 발색','제품 자극'],
 ['스마트폰','세탁기','태블릿 화면','폴더블 힌지','깨진 TV 화면','포장 상자'],
 ['응원봉','포토카드','콘서트','닫힌 공연장','인쇄된 사진','관람 중인 팬'],
 ['검색 화면','웹툰','지도 위 위치','웹페이지','검색 오류','닫힌 매장'],
 ['배송 주문','딸기','배송 방문','파손된 상자','녹은 냉동 제품','수거할 상자'],
 ['시승','충전소','차량 앱과 트렁크','차 문과 점검','차량 경고 화면','막힌 충전기'],
];
const sheets={
 r:['insta-reviews',3,3,['영상 편집','모니터 점검','립 발색','쿠션 비교','접는 폰','가전 개봉','공연 응원','공연장 앞 관객','웹툰 독자']],
 e:['insta-everyday',3,3,['카페 간식','딸기 배송','식품 포장','전기차 충전','충전 앱 확인','운동 후 셀카','창가의 사람','반려견','사과 인사']],
 n:['neutral',4,2,['운동을 마친 사람','비 오는 창가','컴퓨터 앞 개구리','미니홈피 책상','잠든 고양이','감자튀김 문 비둘기','골목길 고라니','공원 벤치']],
 m:['community-memes',3,3,['눈물 셀카 패러디','굴다리 형 패러디','미니홈피 캐릭터','웃는 강아지','차트를 보는 강아지','문서를 든 캐릭터','애니 굿즈','강아지','상자 속 고양이']],
 c:['cytown-reactions',2,2,['미니홈피 셀카','눈물 캐릭터','굴다리 형 패러디','옛날 캐릭터']],
 x:['reactions',2,2,['주식 광대','우는 개구리','놀란 캐릭터','컴퓨터 앞 캐릭터']],
 h:['feed',2,2,['커피와 휴대폰','블로그 작업 책상','모니터','미니홈피 컴퓨터']],
};
function tile(file,cols,rows,index,alt){
 return {file,cols,rows,index,alt};
}
const authorPortrait={
 '@차트언니':['insta-profile',1,1,0],
 '@언박싱민지':['insta-reviews',3,3,0],
 '@호가랑립밤':['insta-reviews',3,3,2],
};
export function instagramAvatar(handle){
 return authorPortrait[handle]??authorPortrait['@차트언니'];
}
const stockIllustrations={
 r0:'f2',r1:'f4',r2:'f0',r3:'f4',r4:'0',r5:'3',r6:'0',r7:'3',r8:'0',
 e1:'f1',e2:'f4',e3:'1',e4:'f5',
};
const photoScenes=[
 new Set(['2']),new Set(['1','2','3']),new Set(['2']),new Set(['1','2','3','4']),
 new Set(['3','4','5']),new Set(['1','3','5']),new Set(['2']),
];
function instagramScene(code,symbol,handle){
 if(Number.isInteger(symbol)){
   if((code==='r0'&&handle==='@언박싱민지')||(code==='r2'&&handle==='@호가랑립밤'))return code;
   // The archived payment-app story used a charging selfie cell. Use a device illustration.
   if(symbol===2&&code==='e4')return '0';
   return stockIllustrations[code]??code;
 }
 return {e0:'h0',e5:'h0',e6:'n1',e8:'h0'}[code]??code;
}
export function sceneImage(post,handle){
 const a=post.account,s=post.symbol;
 let code=post.scene;
 if(!code&&Number.isInteger(s))code=String((post.art?.variant??0)+(post.art?.tone==='downbeat'?3:0));
 if(!code)code=post.art?.meme!=null?'m'+post.art.meme:['e6','h1','n2','h3','m6','m3'][a];
 if(a===0)code=instagramScene(code,s,handle);
 const prefix=code[0], cell=Number(code.slice(1));
 if(sheets[prefix]){
   const [file,cols,rows,subjects]=sheets[prefix];
   return tile(file,cols,rows,cell,subjects[cell]);
 }
 const forum=prefix==='f', col=forum?cell:Number(code);
 const row=forum?Number(a===5||a===1||a===2):[photoScenes[s].has(code)?0:1,1,2,3,3,2][a];
 return tile('art/'+(forum?'forum-':'')+sectors[s],6,forum?2:4,row*6+col,(forum?forumSubjects:sectorSubjects)[s][col]);
}

// These captions are paired with the objects actually visible in the selected cell.
const idleRows=[
 ['h0|운동 끝나고 커피 한 잔|한 시간 걷고 집에 가는 길에 카페 들렀어요. 이제 좀 살 것 같네요.|끝나고 앉는 순간이 제일 꿀이죠.',
 'e6|창가 자리 났다|오랜만에 창가에 앉았어요. 한참 멍때리다 왔는데 오늘 찍은 사진은 이게 다예요.|그 자리에서는 시간 진짜 금방 가죠.',
 'h0|커피만 마시고 간다더니|잠깐 들렀다가 친구랑 수다 떠느라 한 잔 더 시켰어요. 시간 보니 저녁이네요.|커피 한 잔으로 끝내기 어려운 날이 있죠.',
 'm7|산책이 그렇게 좋니|강아지가 집에 들어갈 생각이 없어요. 결국 동네 한 바퀴 더 돌았어요.|표정만 봐도 한 바퀴 더 가야겠네요.',
 'm8|새 집은 택배 상자|방석 옆에 두고 굳이 저 작은 상자에서 자요. 오늘은 그냥 안 버리기로 했어요.|고양이가 고르면 그게 침대죠.',
 'n1|비 그치길 기다리는 중|창밖만 멍하니 보다가 약속을 내일로 미뤘어요. 오늘은 집이 좋네요.|이런 날은 집에서 빗소리 듣는 게 좋아요.'],
 ['n1|창가에 앉아 보낸 오후','n7|산책길에 찾은 빈 벤치','n4|고양이 낮잠 기록','h1|책상 정리한 날','n6|골목에서 고라니를 봤습니다','n5|비둘기한테 간식 뺏긴 날'],
 ['n2|아 심심하다','n5|감튀 도둑 현행범','m8|고양이 집세는 상자 하나','x1|오늘 내 표정','e0|간식이 먼저 사라짐','n7|산책 나왔다가 눌러앉음'],
 ['h3|밤에 켜둔 미니홈피','c0|옛날 사진첩 열어본 날','c2|이 짤 기억나니','m0|눈물 셀카 흑역사','n4|고양이는 벌써 꿈나라','n7|너랑 앉던 그 벤치'],
 ['m6|굿즈 자리 겨우 만들었다','m8|상자에 들어간 고양이 볼 덬','m7|산책 더 하자는 얼굴','n4|낮잠 자는 애 옆에서','e0|간식 먹으며 쉬는 날','n1|비 오는 날엔 집이 좋다'],
 ['n5|비둘기한테 감튀 털림','m3|개죽이 닮은 강아지','n7|산책하러 나왔다가 벤치행','n2|새벽갤에 나밖에 없냐','c2|옛날 굴다리 짤 발견','m8|고양이는 박스만 있으면 되네'],
];
const idleDetails=[
 [],
 ['창밖 빗소리를 들으면서 한참 쉬었습니다. 밀린 일은 내일 하기로 했어요.|잠시 멈춰 쉬는 날도 있어야죠.','평소 지나치던 벤치에 처음 앉아 봤습니다. 햇빛이 좋아 다음 산책 때도 들르고 싶네요.|다음 산책도 날이 맑으면 좋겠어요.','한참 찾아다녔는데 방 한가운데서 자고 있었어요. 결국 깨우지 않고 옆에 앉았습니다.|고양이 자는 시간에 집이 제일 조용하죠.','책상에 쌓인 것들을 치웠더니 노트 펼 자리가 생겼습니다. 오늘은 이것만으로 만족해요.|노트 놓을 자리 남겨두는 게 은근 어렵죠.','집에 오는 길에 고라니와 마주쳤습니다. 그대로 멈춰 서서 지나갈 때까지 기다렸어요.|동네 골목에서 보면 정말 놀라겠어요.','잠깐 옆을 본 사이 비둘기가 감자튀김 하나를 물고 갔어요. 저보다 훨씬 빨랐습니다.|한 개만 챙겨 간 게 다행이네요.'],
 ['할 일은 있는데 지금은 마우스 움직이는 것도 귀찮음|내 화면인 줄','잠깐 눈 돌리니까 비둘기가 내 감튀 들고 감. 최소한 한입만 달라든가|범인 부리가 아주 바쁘네','방석은 비어 있고 상자만 만석임|상자 재계약 부탁드립니다','일찍 자겠다고 누워서 두 시간째 폰 보는 중|나도 이 글 보고 있으니까 뭐','내일 먹으려고 놔둔 건데 지금 내가 먹고 있음|내일의 나는 알아서 하겠지','걷기는 십 분 했고 벤치에는 이십 분째 앉아 있음|앉아 있는 기록도 일단 야외 활동'],
 ['친구가 남긴 방명록 읽다가 새벽 됐어. 답글은 내일 써야지.|나도 예전 글 읽으면 시간 가는 줄 몰라.','옛날 셀카 찾았다. 그땐 왜 저 각도로만 찍었는지 모르겠어ㅋㅋ|그때 우리 사진 다 같은 각도였잖아.','옛날에 맨날 주고받던 굴다리 짤이 아직 남아 있더라. 너한테 먼저 보내봄.|이거 보니까 그때 쪽지 생각난다.','그 시절엔 저 표정이 진짜 멋진 줄 알았어. 이제는 그냥 내가 제일 웃겨.|지우지 마 나중에 같이 보자.','고양이가 먼저 자니까 방이 너무 조용해. 나도 오늘은 일찍 자야겠다.|깨우지 말고 좋은 꿈 꾸게 둬.','둘이 수다 떨던 벤치 그대로야. 다음에 오면 여기서 좀 앉았다 가자.|그 자리 아직 있다니 반갑다.'],
 ['선반에 아크릴 하나 더 세웠는데 이제 진짜 빈틈이 없어. 다음 굿즈는 어디 두지?|앞줄 자리부터 다시 짜게 되더라.','비싼 쿠션은 쳐다도 안 보고 상자에만 쏙 들어감. 이래서 상자를 못 버려.|쿠션 사준 사람만 억울한 표정 됨.','집에 가자고 하면 저 얼굴로 멈춰서 버텨. 오늘도 한 바퀴 더 돌았어.|산책 연장권 직접 쓰네.','애가 자고 있어서 나도 옆에 누웠는데 내가 먼저 푹 잔 듯.|고양이 옆이 그렇게 잘 자져.','오늘은 약속 취소하고 집에서 간식 먹으며 쉬었어. 이게 내 주말이다.|간식 있는 휴일이 최고지.','창밖에 비가 와서 밖에 안 나가기로 했어. 이불 속에서 볼 거 고르는 중.|비 오는 날 정주행 좋지.'],
 ['잠깐 내려놨는데 한 개 물고 도망감. 갤러보다 밥 잘 챙겨 먹네.|저 정도 순발력이면 인정이다.','울타리에 앞발 걸친 순간 어디서 많이 본 표정 나옴 ㅋㅋ|저 표정은 진짜 오래 간다.','두 바퀴 돌 생각이었는데 벤치에 앉고 보니 한 시간 지남.|벤치 내구도 테스트했네.','모니터만 켜놓고 새로고침 중. 자러 간다더니 아직 보는 놈 손.|너도 안 잤네.','폴더 정리하다 굴다리 짤 발견함. 이거 서로 쪽지로 보내던 사람 아직 있냐.|파일명까지 그때 감성이겠네.','새 방석 놔뒀더니 택배 상자부터 차지함. 포장만 살 걸.|본품은 집사가 쓰면 됨.'],
];
export const idlePosts=idleRows.map((rows,a)=>rows.map((line,i)=>{
 const [scene,title,body,reply]=(a===0?line:line+'|'+idleDetails[a][i]).split('|');
 return {eventId:'idle-'+a+'-'+i,scene,title,body,responses:[reply]};
}));


const nlpColumns=[0,205,387,576,768,964,1152];
const nlpRows=[0,198,384,571,768];
// The forum sheet uses seven drawings along the top and eight below.
const forumNlpRows=[
  {columns:[0,171,345,518,683,851,1014,1152], order:[3,1,2,0,5,4], top:0, bottom:191},
  {columns:[0,170,326,489,638,789,915,1029,1152], order:[3,1,2,4,6,5], top:191, bottom:384},
];

export function sceneFrame({file,cols,rows,index}){
  const col=index%cols, row=Math.floor(index/cols);
  if(file==='art/forum-nlp'){
    const strip=forumNlpRows[row];
    const i=strip.order[col];
    return cropFrame(1152,384,strip.columns[i],strip.top,strip.columns[i+1],strip.bottom);
  }
  if(file==='art/nlp'){
    return cropFrame(1152,768,nlpColumns[col],nlpRows[row],nlpColumns[col+1],nlpRows[row+1]);
  }
  const ratio=['feed','reactions'].includes(file)?2:1;
  return cropFrame(cols*ratio,rows,col*ratio,row,(col+1)*ratio,row+1,ratio,.012);
}

function cropFrame(width,height,left,top,right,bottom,ratio=1,inset=3){
  const cropWidth=Math.min(right-left,(bottom-top)*ratio)-inset*2*ratio;
  const cropHeight=cropWidth/ratio;
  const x=(left+right-cropWidth)/2, y=(top+bottom-cropHeight)/2;
  return {
    ratio,
    size:`${width/cropWidth*100}% ${height/cropHeight*100}%`,
    position:`${x/(width-cropWidth)*100}% ${y/(height-cropHeight)*100}%`,
  };
}
