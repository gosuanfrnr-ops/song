
const CARDS={"spy":["염탐",2,"대비 · R2~5. 지난 라운드와 상대 작전카드 한 종류를 골라 사용 여부를 즉시 조회합니다. 저지된 카드도 사용으로 봅니다."],"positive":["데드풀 양수",2,"도박 · 보유 양수칩 이내 0~5칩 분산. 상대 격발 위치 적중분은 2배 양수칩으로 지급, 실패분은 소멸합니다."],"negative":["데드풀 음수",1,"도박 · 보유 음수칩 이내 0~5칩 분산. 적중분은 양수칩으로 교환, 실패분은 음수칩으로 반환합니다. 공개 획득 칩에는 미포함입니다."],"counter":["저지",1,"작전카드 · 상대 카드 종류와 타겟 번호가 모두 일치하면 첫 해당 카드 1장을 무효화합니다. 데드풀 양수·데드풀 음수은 별도 지정입니다. 염탐은 대상이 아닙니다."],"bounty":["현상금 조작",2,"작전카드 · 카드당 절댓값 합계 1~3점까지 양·음수 혼합 분산. 현재 현상금에 즉시 영구 합산됩니다."],"swap":["자리교체",1,"작전카드 · 두 구역 현상금을 교환합니다. 교환 희망 번호가 하나라도 겹치면 전부 무효입니다."],"reverse":["반전",1,"작전카드 · 지정 구역 실제 현상금의 부호를 반전합니다. 짝수 번 적용 시 원상복구됩니다."],"vest":["방탄조끼",2,"작전카드 · 지정 구역에 맞은 양 팀 사격 점수를 모두 0점으로 만듭니다. 실제 현상금과 베팅 적중 판정은 유지됩니다."],"secret":["시크릿",1,"대비 · 다음 라운드 시작부터 공용 과녁의 지정 구역을 ?로 표시합니다. 양 팀 모두 실제 점수를 볼 수 없지만 정산에는 실제값이 사용됩니다."],"reload":["장전",2,"대비 · 다음 라운드에 같은 구역에 2발을 쏩니다. 각 발에 해당 구역 점수를 적용한 뒤 격발 점수를 합산하고 크랙을 1회 적용합니다. 라운드당 1장, 최종 라운드에는 사용할 수 없습니다."]};
const SEQ={"spy": "2", "positive": "2→9", "negative": "2→9", "counter": "3", "bounty": "4", "swap": "5", "reverse": "6", "vest": "7", "secret": "10", "reload": "10"};
const CARD_GROUPS={prep:['spy','secret','reload'],bet:['positive','negative'],action:['counter','bounty','swap','reverse','vest']};
const ACTION_TARGETS=CARD_GROUPS.action;
const TYPES=Object.keys(CARDS), Z=()=>Array(10).fill(0), cp=x=>JSON.parse(JSON.stringify(x)), sum=a=>a.reduce((x,y)=>x+y,0), net=t=>t.pos-t.neg, isBet=t=>t==='positive'||t==='negative', effect=c=>c.t, validZ=z=>Number.isInteger(z)&&z>=0&&z<10, name=t=>CARDS[t]?.[0]||'미지정', fmt=n=>(n>0?'+':'')+n, stock=()=>TYPES.map(t=>CARDS[t][1]);
function available(t,r,total){return t==='spy'?r>=2&&r<=total:t==='secret'||t==='reload'?r<total:true}
function remaining(s,i){let a=stock();for(const h of s.history)for(const c of h.plans[i])a[TYPES.indexOf(c.t)]--;return a}
function localOK(cs,r,total){let es=cs.map(effect).filter(Boolean);return cs.length<=3&&es.every(t=>TYPES.includes(t)&&available(t,r,total))&&es.filter(isBet).length<=1&&es.filter(t=>t==='reload').length<=1}
// Enumerate physical three-card multisets, fixed inventory.
const memo=new Map();
function combos(a,r,total,base=[]){let counts=a.slice();for(const c of base){let k=TYPES.indexOf(c.t);if(k<0||--counts[k]<0)return []}if(!localOK(base,r,total))return [];let out=[];function rec(cs,lo){if(cs.length===3){out.push(cs);return}for(let k=lo;k<TYPES.length;k++)if(counts[k]>0&&available(TYPES[k],r,total)){let t=TYPES[k],c={t};if(!localOK([...cs,c],r,total))continue;counts[k]--;rec([...cs,c],k);counts[k]++}}rec(base,0);return out}
function subtract(a,cs){let b=a.slice();for(const c of cs)b[TYPES.indexOf(c.t)]--;return b}
function canFinish(a,r,total){if(r>total)return total!==5||sum(a)===0;if(sum(a)<3*(total-r+1))return false;if(total===5){let deadline=a[TYPES.indexOf('secret')]+a[TYPES.indexOf('reload')];if(deadline>3*Math.max(0,total-r)||a[TYPES.indexOf('reload')]>Math.max(0,total-r)||a[TYPES.indexOf('spy')]>3*Math.max(0,total-Math.max(2,r)+1))return false;}let key=[total,r,...a].join(',');if(memo.has(key))return memo.get(key);let ok=combos(a,r,total).some(cs=>canFinish(subtract(a,cs),r+1,total));memo.set(key,ok);return ok}
function feasible(a,cs,r,total){return combos(a,r,total,cs).filter(x=>canFinish(subtract(a,x),r+1,total))}
function mandatory(a,cs,r,total){let all=feasible(a,cs,r,total);return TYPES.map(t=>all.length?Math.min(...all.map(x=>x.filter(c=>c.t===t).length)):0)}
function initialBoard(rng=Math.random){let a=Array(10).fill(1);for(let i=0;i<10;i++){let q=a.flatMap((v,j)=>v<4?[j]:[]);a[q[Math.floor(rng()*q.length)]]++}return a}
const slots = count => Array(count).fill(null);
function fresh(total=5,start=5,board=initialBoard(),first=0,startNeg=5,count=2){
  const teams=Array.from({length:count},()=>({pos:start,neg:startNeg}));
  return {version:18.3,total,start,startNeg,round:1,board,teams,choices:slots(count),plans:slots(count),
    history:[],spy:Array.from({length:count},()=>[]),phase:'public',first,pending:slots(count)};
}
function prev(s){return s.history.at(-1)}
function bulletCount(s,i){return prev(s)?.effective[i].some(c=>effect(c)==='reload')?2:1}
function hidden(s){return new Set((prev(s)?.effective||[]).flat().filter(c=>effect(c)==='secret').map(c=>c.z))}
function display(s){let h=hidden(s);return s.board.map((v,z)=>h.has(z)?null:v)}
function spyAnswer(s,i,c) {
  const history = s.history.find(round => round.round === c.r);
  const legacyZone = c.locked && validZ(c.z);
  const allowed = ACTION_TARGETS.includes(c.target) || (legacyZone && c.target === 'secret');
  if (!history || c.r >= s.round || !allowed || !available('spy',s.round,s.total)) return null;
  return history.plans.some((cards,op) => op !== i && cards.some(card => {
    if (card.t !== c.target) return false;
    if (!legacyZone) return true;
    if (card.t === 'bounty') return !!card.mods[c.z];
    if (card.t === 'swap') return card.z === c.z || card.to === c.z;
    return card.z === c.z;
  }));
}
function betCap(s,i,t){return Math.min(5,s.teams[i][t==='negative'?'neg':'pos'])}
function validAlloc(a,min=0,max=3){return Array.isArray(a)&&a.length===10&&a.every(Number.isInteger)&&sum(a.map(Math.abs))>=min&&sum(a.map(Math.abs))<=max}
function validChoice(s,c){return c&&validZ(c.z)&&Array.isArray(c.grant)&&c.grant.length===10&&c.grant.every(Number.isInteger)&&sum(c.grant.map(Math.abs))<=(s.round<s.total?3:0)}
function validate(s,i,cs){if(cs.length!==3||!localOK(cs,s.round,s.total)||cs.some(c=>!effect(c)))return '사용 가능한 카드 3장 필요';if(!feasible(remaining(s,i),cs,s.round,s.total).length)return '남은 카드의 기한 또는 수량 위반';for(const c of cs){let e=effect(c);if(['reverse','swap','vest','secret'].includes(e)&&!validZ(c.z))return name(e)+' 구역 필요';if(e==='swap'&&(!validZ(c.to)||c.to===c.z))return '다른 교환 구역 필요';if(e==='bounty'&&!validAlloc(c.mods,1,3))return '현상금 조작 절댓값 합계 1~3 필요';if(e==='spy'&&(!c.locked||typeof c.used!=='boolean'||c.used!==spyAnswer(s,i,c)))return '염탐 즉시 조회 필요';if(e==='counter'&&(!TYPES.includes(c.target)||c.target==='spy'||!validZ(c.z)))return '저지 카드 및 타겟 번호 필요';if(isBet(e)&&(!Array.isArray(c.bets)||c.bets.length!==10||c.bets.some(v=>!Number.isInteger(v)||v<0)||sum(c.bets)>betCap(s,i,e)))return '베팅 수량 오류'}return ''}
function crack(x){let p=Math.max(0,x),n=Math.max(0,-x),pc=Math.max(0,p-10),nc=Math.max(0,n-10);return {p:p-pc+nc,n:n-nc+pc,pc,nc,delta:x-2*pc+2*nc}}
function settle(s){let plans=cp(s.plans), blocked=plans.map(()=>new Set()),blocks=[];
// Match the selected card type AND zone. A match cancels the entire physical card.
function matches(c,q,op){if(q.t!==c.target||q.t==='spy')return false;if(q.t==='bounty')return !!q.mods[c.z];if(isBet(q.t))return q.bets[c.z]>0;if(q.t==='swap')return q.z===c.z||q.to===c.z;if(q.t==='reload')return s.choices[op].z===c.z;return q.z===c.z}
function counterPass(priority){
  const hits=[];
  const count=plans.length;
  for(let offset=0;offset<count;offset++){
    const i=(s.round-1+offset)%count;
    for(const [j,c] of plans[i].entries()){
      if(c.t!=='counter'||blocked[i].has(j)||blocks.some(h=>h[0]===i&&h[1]===j))continue;
      for(let step=1;step<count;step++){
        const op=(i+step)%count;
        const k=plans[op].findIndex((q,k)=>(q.t==='counter')===priority && matches(c,q,op) &&
          !blocked[op].has(k) && !hits.some(h=>h[2]===op&&h[3]===k));
        if(k<0)continue;
        hits.push([i,j,op,k]);
        break;
      }
    }
  }
  for(const h of hits){blocked[h[2]].add(h[3]);blocks.push(h)}
}
counterPass(true);counterPass(false);
let effective=plans.map((cs,i)=>cs.filter((c,j)=>!blocked[i].has(j))), all=effective.flat(), actual=s.board.slice();for(const c of all.filter(c=>effect(c)==='bounty'))c.mods.forEach((v,z)=>actual[z]+=v);let swaps=all.filter(c=>effect(c)==='swap'), canceled=swaps.map((c,i)=>swaps.some((q,j)=>i!==j&&[q.z,q.to].some(z=>z===c.z||z===c.to)));swaps.forEach((c,i)=>{if(!canceled[i])[actual[c.z],actual[c.to]]=[actual[c.to],actual[c.z]]});for(const c of all.filter(c=>effect(c)==='reverse'))actual[c.z]*=-1;
let shielded=[...new Set(all.filter(c=>effect(c)==='vest').map(c=>c.z))], shots=s.choices.map((c,i)=>Array(bulletCount(s,i)).fill(c.z)), rows=s.teams.map((start,i)=>{let hits=shots[i].map(z=>shielded.includes(z)?0:actual[z]),cv=[crack(sum(hits))],b=effective[i].find(c=>isBet(effect(c))), mode=b?effect(b):'none',stake=b?sum(b.bets):0,win=b?sum([...new Set(s.choices.flatMap((choice,op)=>op===i?[]:[choice.z]))].map(z=>b.bets[z])):0,neg=mode==='negative',shotPos=sum(cv.map(x=>x.p)),shotNeg=sum(cv.map(x=>x.n)),publicReceived=shotPos+shotNeg+(mode==='positive'?2*win:0),posIn=shotPos+(neg?win:2*win),negIn=shotNeg+(neg?stake-win:0),posOut=neg?0:stake,negOut=neg?stake:0,end={pos:start.pos+posIn-posOut,neg:start.neg+negIn-negOut};let betDelta=neg?2*win:2*win-stake;return {start:cp(start),hits,shotNet:sum(cv.map(x=>x.delta)),hit:sum(hits),stake,win,mode,shotPos,shotNeg,publicReceived,posIn,negIn,posOut,negOut,end,net:net(end),delta:net(end)-net(start),betDelta,posCrack:sum(cv.map(x=>x.pc)),negCrack:sum(cv.map(x=>x.nc))}});let next=actual.map((v,z)=>v+sum(s.choices.map(c=>c.grant[z])));return {round:s.round,base:s.board.slice(),startDisplay:display(s),actual,display:actual.map((v,z)=>hidden(s).has(z)?null:v),next,plans,effective,blocks,swapConflict:canceled.some(Boolean),shielded,shots,choices:cp(s.choices),rows}}
function advance(s,h){s.history.push(h);s.teams=h.rows.map(r=>cp(r.end));s.board=h.next.slice();s.round++;const count=s.teams.length;s.choices=slots(count);s.plans=slots(count);s.pending=slots(count);s.spy=Array.from({length:count},()=>[]);s.phase=s.round>s.total?'end':'public';if(s.phase==='end')s.round=s.total;return s}


export {CARDS,SEQ,CARD_GROUPS,ACTION_TARGETS,TYPES,Z,cp,sum,net,isBet,validZ,available,remaining,feasible,mandatory,initialBoard,fresh,bulletCount,display,spyAnswer,betCap,validAlloc,validChoice,validate,settle,advance};
