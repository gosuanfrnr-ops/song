export const tipSettings={count:3,repeatWindow:2,ranges:[[0,35],[20,50],[35,65],[50,80],[65,100]]};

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

export function createTips(values,history,names,rng){
  const recent=history.slice(-tipSettings.repeatWindow);
  const used=new Set(recent.flatMap(report=>report.tipKeys??[]));
  const candidates=tipCandidates(values,history.at(-1)?.trustSnapshot,names)
    .map(candidate=>({...candidate,tie:rng()}));
  const selected=[], families=new Set(), covered=new Set();
  while(selected.length<tipSettings.count){
    const slotsAfter=tipSettings.count-selected.length-1;
    const maxNames=values.length-covered.size-slotsAfter;
    const choice=candidates.filter(candidate=>candidate.ids.length<=maxNames&&candidate.ids.every(i=>!covered.has(i)))
      .sort((a,b)=>Number(used.has(a.key))-Number(used.has(b.key))||
        Number(families.has(a.family))-Number(families.has(b.family))||
        (selected.length===0?0:a.ids.length-b.ids.length)||a.tie-b.tie)[0];
    if(!choice)break;
    families.add(choice.family);
    choice.ids.forEach(i=>covered.add(i));
    selected.push(choice);
  }
  return {tips:selected.map(({text})=>text),tipKeys:selected.map(({key})=>key),trustSnapshot:[...values]};
}
