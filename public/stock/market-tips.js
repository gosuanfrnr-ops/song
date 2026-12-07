export const tipSettings={count:3,repeatWindow:2,ranges:[[0,35],[20,50],[35,65],[50,80],[65,100]]};
export const intelSources=[
  {id:'paper',label:'신문 읽기',icon:'▤'},
  {id:'chat',label:'카톡으로 수다 떨기',icon:'●'},
  {id:'forum',label:'커뮤질하기',icon:'▦'},
];
export const intelLimit=seats=>seats>=7?1:seats>=4?2:3;

export function tipCandidates(values,previous,names){
  const candidates=[];
  const add=(family,rule,ids,text)=>candidates.push({family,ids,text,key:`${rule}:${ids.join(',')}`});
  const mean=values.reduce((sum,n)=>sum+n,0)/values.length;
  for(const [i,a] of values.entries()){
    const A=names[i];
    const greater=values.filter(n=>n>a).length, lesser=values.filter(n=>n<a).length;
    const rankHalf=Math.ceil(values.length/2);
    if(values.length>=6&&lesser>=rankHalf)add('rank','upper',[i],`${A}의 신뢰도는 SNS 계정 중 상위 절반에 속합니다.`);
    if(values.length>=6&&greater>=rankHalf)add('rank','lower',[i],`${A}의 신뢰도는 SNS 계정 중 하위 절반에 속합니다.`);
    if(a>mean)add('group','above-mean',[i],`일반 SNS 계정의 평균 신뢰도보다 ${A}의 신뢰도가 높습니다.`);
    if(a<mean)add('group','below-mean',[i],`${A}의 신뢰도는 일반 SNS 계정 평균에 못 미칩니다.`);
    if(previous){
      const change=a-previous[i];
      if(change>0)add('change','increased',[i],`지난 정산 이후 ${A}의 신뢰도가 높아졌습니다.`);
      if(change<0)add('change','decreased',[i],`${A}의 신뢰도는 지난 정산 때보다 내려갔습니다.`);
      if(Math.abs(change)>=10)add('change','large-shift',[i],`${A}의 신뢰도는 지난 정산 이후 10%p 이상 움직였습니다.`);
      if(values.length>=6&&greater+1<previous.filter(n=>n>previous[i]).length){
        add('change','rank-improved',[i],`지난 정산과 비교하면 ${A}의 신뢰도 순위가 두 자리 이상 올랐습니다.`);
      }
    }
    for(const [lo,hi] of tipSettings.ranges){
      if(a>=lo&&a<=hi)add('range',`range-${lo}`,[i],`${A}의 신뢰도는 ${lo}~${hi}% 범위에 있습니다.`);
    }
    for(let j=i+1;j<values.length;j++){
      const b=values[j], B=names[j], gap=Math.abs(a-b);
      if(a!==b){
        const [higher,lower]=a>b?[A,B]:[B,A];
        add('compare',a>b?'higher':'lower',[i,j],`${higher} 쪽을 ${lower}보다 더 신뢰하는 것으로 확인됐습니다.`);
      }
      if(gap>=20)add('distance','apart',[i,j],`${A}와 ${B}의 신뢰도 차이는 20%p 이상입니다.`);
      if(gap<15)add('distance','near',[i,j],`${A}와 ${B}의 신뢰도 차이는 15%p 미만입니다.`);
      if(gap>=10&&gap<=30)add('distance','mid-gap',[i,j],`${A}와 ${B} 사이의 신뢰도 차이는 10~30%p입니다.`);
      const average=(a+b)/2;
      if(average>=30&&average<=65)add('group','pair-mean',[i,j],`${A}와 ${B}를 묶어 보면 평균 신뢰도는 30~65%입니다.`);
      if(previous){
        const oldGap=Math.abs(previous[i]-previous[j]);
        if(gap!==oldGap)add('change',gap>oldGap?'gap-wider':'gap-narrower',[i,j],
          `지난 정산과 비교하면 ${A}와 ${B}의 신뢰도 격차가 ${gap>oldGap?'커졌습니다':'좁혀졌습니다'}.`);
      }
      for(let k=j+1;k<values.length;k++){
        const c=values[k], C=names[k];
        if(b<a&&a<c||c<a&&a<b)add('compare','between',[i,j,k],`${A}의 신뢰도는 ${B}와 ${C} 사이입니다.`);
        if(a>c&&b>c)add('compare','both-above',[i,j,k],`${A}와 ${B}는 둘 다 ${C}보다 신뢰도가 높습니다.`);
        if(average<c)add('group','mean-below-third',[i,j,k],`${A}와 ${B}의 평균 신뢰도보다 ${C}의 신뢰도가 높습니다.`);
      }
    }
  }
  return candidates;
}

const packetKey=(keys,slots)=>slots.map(i=>keys[i]).sort().join('|');

function pickPacket(candidates,packets,slots){
  const ranges=candidates.filter(item=>item.family==='range');
  const singles=candidates.filter(item=>item.ids.length===1);
  for(const fallback of [false,true]){
    for(const pair of candidates.filter(item=>item.ids.length===2)){
      for(const range of ranges){
        if(pair.ids.includes(range.ids[0]))continue;
        const spare=singles.find(item=>!pair.ids.includes(item.ids[0])&&range.ids[0]!==item.ids[0]&&
          (fallback||item.family!=='range')&&
          !packets.has(packetKey([range.key,pair.key,item.key],slots)));
        if(spare)return [range,pair,spare];
      }
    }
  }
}

export function createTips(values,history,names,rng,playerCount=1,slots=[0,1,2]){
  const records=history.slice(-tipSettings.repeatWindow).map(report=>report.intel??report);
  const candidates=tipCandidates(values,records.at(-1)?.trustSnapshot,names);
  const tipPackets=Array.from({length:playerCount});
  const exposure=new Map(), packets=new Set();
  for(let seat=0;seat<playerCount;seat++){
    const index=(seat+history.length)%playerCount;
    const used=new Set(records.flatMap(report=>report.tipPackets?.[index]?.keys??report.tipKeys??[]));
    const ordered=candidates.map(item=>({item,tie:rng()})).sort((a,b)=>
      (exposure.get(a.item.key)??0)-(exposure.get(b.item.key)??0)||
      Number(used.has(a.item.key))-Number(used.has(b.item.key))||a.tie-b.tie).map(({item})=>item);
    const picked=pickPacket(ordered,packets,slots);
    const keys=picked.map(({key})=>key);
    packets.add(packetKey(keys,slots));
    for(const key of keys)exposure.set(key,(exposure.get(key)??0)+1);
    tipPackets[index]={tips:picked.map(({text})=>text),keys};
  }
  return {tipPackets,trustSnapshot:[...values]};
}

export function createIntel(round,values,history,names,seats,rng){
  const count=intelLimit(seats);
  const offset=(round-1)%tipSettings.count;
  const slots=Array.from({length:count},(_,i)=>(offset+i)%tipSettings.count).sort((a,b)=>a-b);
  const {tipPackets,trustSnapshot}=createTips(values,history,names,rng,intelSources.length,slots);
  return {tipPackets:tipPackets.map(({tips,keys})=>({tips:slots.map(i=>tips[i]),keys:slots.map(i=>keys[i])})),trustSnapshot};
}
