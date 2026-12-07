const resetGreetings=[
  ['반가워요, 오늘부터 다시 천천히 올려요','오늘은 창가에 앉아 쉬었어요. 오랜만에 인사 남깁니다.','요즘은 짧게 일상을 남기려고 해요.'],
  ['오랜만입니다, 이웃 여러분','오늘 처음으로 따뜻한 차를 내려 봤습니다. 산책 기록부터 올려 보겠습니다.','이웃님들, 오늘 기록도 들러 주셔서 감사해요.'],
  ['안녕하세요. 오랜만에 글을 씁니다.','오랜만에 접속해 봤습니다. 다들 잘 지내셨나요?','오늘 기록은 여기까지입니다.'],
  ['일촌 여러분 안녕하세요','오랜만에 배경음악을 바꾸고 동네 구경을 했어요. 편히 들렀다 가세요.','오늘도 방명록 열어 둘게요.'],
  ['덬들 안녕하세요. 일상 얘기 조금만','쉬는 날이라 전에 사 놓고 안 본 극장판을 봤어요. 다들 편한 하루 보내세요.','들러 준 덬들 고마워요.'],
  ['안녕하세요. 사진 한 장 남깁니다.','오랜만에 들어왔습니다. 다들 점심 드셨나요?','글 읽어주셔서 감사합니다.'],
];

const apologies=[
  ['스토리로 넘길 얘기가 아니었어요','댓글로 알려주신 부분을 다시 확인했어요. 당분간 업로드를 쉬고 정리할게요.'],
  ['이웃 여러분께 사과드립니다','이웃님들이 남긴 지적부터 다시 읽었습니다. 정리하는 동안 새 글을 쉬겠습니다.'],
  ['전에 올린 글 관련해서 입장 남깁니다','댓글에서 지적했던 부분 확인했습니다. 당분간 새 타래는 안 열겠습니다.'],
  ['일촌들한테 사과할 일이 있어요','방명록 지적을 그냥 넘겨서 미안해요. 당분간 사진첩이랑 방명록 정리할게요.'],
  ['덬들아 지난 글 때문에 사과할 게 있어','댓글에서 지적해준 부분 내가 확인을 놓쳤어. 한동안 글 쉬고 정리해둘게.'],
  ['지난 글 관련해서 사과함','댓글에 나온 얘기 다시 확인했고 변명 안 하겠음. 당분간 글 쉰다.'],
];

const upperComments=['여기 원래 주인이랑 말투가 다른데?','갑자기 인사를 왜 해ㅋㅋ','잘 나가더니 계정 넘겼나 보네.','계정 주인 바뀐 느낌인데 나만 그래?'];
const lowerComments=['이제라도 지난 글 얘기하네.','정리하고 돌아오면 그때 판단할게요.','무슨 일인지 아는 사람? 댓글 계속 보고 있었음.'];
const speaker=['알림켜둔팔로워','기록하는곰','다시온눈팅러','지난글봤음'];

function resetStats(total,rng){
  const influence=1+Math.floor(rng()*(total-1));
  return {influence,trust:total-influence};
}

export const splitStats=resetStats;

export function runCracks(game,stocks,shuffled,rng){
  const crackPosts={};
  for(const [key,kind] of Object.entries(game.pendingCracks??{})){
    const account=Number(key);
    const upper=kind==='upper';
    const candidates=game.history.flatMap(report=>(report.posts??[]).flatMap((post,index)=>
      post.account===account&&!post.deleted?[{report,index}]:[]));
    const removed=shuffled(candidates,rng).slice(0,1+Math.floor(rng()*3));
    const survivingPosts=candidates.filter(item=>!removed.includes(item));
    const recent=survivingPosts.findLast(({report,index})=>{
      const post=report.posts[index];
      return post.accountTrend===-1||post.reactions?.reports>0||post.reactions?.negative>0;
    })??survivingPosts.at(-1);
    const prior=recent?.report.posts[recent.index]??candidates.at(-1)?.report.posts[candidates.at(-1)?.index];
    const surviving=Boolean(recent);
    const subject=surviving&&prior?.accountTrend===-1&&prior.title?`‘${prior.title}’ 공지`:
      surviving&&stocks[prior?.symbol]?`${stocks[prior.symbol].name} 관련 게시글`:
      prior?.accountTrend?'앞서 올린 계정 공지':prior?.symbol!=null?'지난 제품·종목 후기':'최근 피드에서 다뤘던 이야기';
    for(const {report,index} of removed)report.posts[index]={account,deleted:true};
    const {influence,trust}=resetStats(upper?70:40,rng);
    game.influences[account]=influence;
    game.trusts[account]=trust;
    game.trustMomentum[account]=0;
    if(upper)game.accountEditions[account]++;
    const [title,text]=upper?resetGreetings[account]:apologies[account];
    const comments=shuffled(upper?upperComments:lowerComments,rng).slice(0,3);
    if(removed.length)comments.push('전에 올렸던 글도 몇 개 없어졌네.');
    crackPosts[account]={account,symbol:null,direction:0,impact:0,artVariant:upper?1:2,title,voice:title,scene:['e6','h1','n2','h3','m6','m5'][account],eventId:'crack-'+kind+'-'+account,
      caption:upper?text:`${subject} 건으로 글을 남깁니다. ${text}`,
      comments:comments.map((text,i)=>({id:`crack-${game.round}-${account}-${i}`,round:game.round,name:speaker[i],text})),
    };
  }
  game.pendingCracks={};
  return crackPosts;
}

export function updatedCaption(account,caption,edition){
  return edition?caption.replace(/[ㅋㅎ]{2,}|[♡☆💗]/gu,'').trim():caption;
}

