const names=[
 ['피드보다가','써본사람','오늘의기록'],['옆집이웃','사용기노트','다시찾은이웃'],['저장계','탐라주민','새벽메모'],
 ['사진첩친구','오랜만이야','옆집일촌'],['무명의 덬','지나가던 덬','후기보는덬'],['ㅇㅇ','지나가던유동','눈팅중'],
];
const remarks=[
 ['이 부분 때문에 저장했어요.','저는 이 정도로는 선뜻 믿기 어려워요.'],
 ['직접 겪으신 부분이라 참고가 됩니다.','같은 조건에서 다른 결과도 있어서 바로 결론 내리기는 어렵습니다.'],
 ['이 대목 보고 다시 읽음','이걸로 결론 내리기엔 아직 애매한데'],
 ['이제 무슨 얘긴지 알겠어.','이 얘기 듣고도 나는 좀 더 지켜볼래.'],
 ['경험 써준 덕에 감 잡았어.','나랑은 달랐어서 이 글만 보고 결정하진 않을 듯.'],
 ['실사용 얘기라 이해됨.','이 얘기 하나로 결론 박는 건 좀 아니지.'],
];
export function postReplies(post,round){
  if(post.deleted)return [];
  const {account,caption='',reactions={}}=post;
  const responses=post.responses??[];
  const readers=names[account];
  const result=responses.map((text,i)=>({name:readers[(round+i)%readers.length],text}));
  const excerpt=caption.match(/^[^.!?。]+[.!?]?/u)?.[0]?.trim();
  if(!excerpt)return result;
  for(const [kind,copies] of Object.entries(reactions)){
    if(!copies||!['compliments','praise','insults','negative','rumors'].includes(kind))continue;
    const supportive=kind==='compliments'||kind==='praise';
    const text=supportive?responses[0]??`“${excerpt}” ${remarks[account][0]}`:`“${excerpt}” ${remarks[account][1]}`;
    const existing=result.find(reply=>reply.text===text&&!reply.kind);
    if(existing){Object.assign(existing,{kind,copies});continue}
    const context=post.title??post.voice??excerpt;
    const line=kind==='rumors'?`‘${context}’ 건으로 이 계정 이야기가 돌던데, 글쓴이 입장은 들어봤어요?`:
      text;
    result.push({name:readers[(round+result.length)%readers.length],kind,copies,text:line});
  }
  return result;
}
