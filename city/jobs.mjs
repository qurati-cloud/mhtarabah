export function jobRank(n,step=4){return Math.min(3,Math.floor(Math.max(0,n)/Math.max(1,step)));}

const validJobId=id=>typeof id==='string'&&id.trim().length>0&&id.length<=100&&!/[\\u0000-\\u001f\\u007f]/.test(id);
const validJobSteps=steps=>Array.isArray(steps)&&steps.length>=1&&steps.length<=12&&steps.every(s=>typeof s==='string'&&s.length>0&&s.length<=40&&!/[\\u0000-\\u001f\\u007f]/.test(s));
export function cleanJobs(saved){const counts={};for(const key of ['stock','cash','bakery','library','post'])counts[key]=Number.isSafeInteger(saved?.counts?.[key])?Math.max(0,saved.counts[key]):0;const p=saved?.active;let active=null;if(p&&validJobId(p.id)&&Object.hasOwn(counts,p.kind)&&validJobSteps(p.steps)&&Number.isInteger(p.index)&&p.index>=0&&p.index<=p.steps.length&&Number.isSafeInteger(p.wage)&&p.wage>=0&&p.wage<=10000)active={id:p.id,kind:p.kind,steps:[...p.steps],index:p.index,wage:p.wage,variant:typeof p.variant==='string'&&!/[\\u0000-\\u001f\\u007f]/.test(p.variant)?p.variant.slice(0,30):''};return {counts,active};}

export function beginJob(j,kind,steps,wage,id,variant=''){if(j.active||!Object.hasOwn(j.counts,kind)||!validJobSteps(steps)||!Number.isSafeInteger(wage)||wage<0||wage>10000||!validJobId(id)||typeof variant!=='string'||/[\\u0000-\\u001f\\u007f]/.test(variant))return false;j.active={id,kind,steps:[...steps],index:0,wage,variant:variant.slice(0,30)};return true;}

export function advanceJob(j,point){const a=j.active;if(!a||a.index>=a.steps.length||typeof point!=='string'||a.steps[a.index]!==point)return false;a.index++;return true;}

export function completeJob(j,id){const a=j.active;if(!a||a.id!==id||a.index!==a.steps.length)return null;j.counts[a.kind]++;j.active=null;return {kind:a.kind,wage:a.wage};}

export const jobKinds=['stock','cash','bakery','library','post'];
export function makeJobPlan(kind,n,rank=0){
  const i=Math.max(0,Math.floor(n)),level=Math.max(0,Math.min(3,Math.floor(rank)));
  const products=['milk','rice','apples','soap'],breads=['bread','roll','flatbread'],books=['story','science','language'];
  if(kind==='stock')return {variant:products[i%4],steps:Array.from({length:Math.min(4,2+level)},(_,j)=>['pickup',products[(i+j)%4]]).flat()};
  if(kind==='cash')return {variant:'cash',steps:Array.from({length:Math.min(3,1+level)},()=> 'cashDesk')};
  if(kind==='bakery')return {variant:breads[i%3],steps:['dough','oven','breadPack','breadServe']};
  if(kind==='library')return {variant:books[i%3],steps:['bookReturn','bookSort','bookDesk']};
  if(kind==='post')return {variant:['blue','green','orange'][i%3],steps:['postCollect','postSort',['postBlue','postGreen','postOrange'][i%3]]};
  return {variant:'',steps:[]};
}
export function carriedJobItem(a){
  if(!a||a.index<1||a.index>=a.steps.length)return null;
  if(a.kind==='stock'&&['milk','rice','apples','soap'].includes(a.steps[a.index]))return a.steps[a.index];
  if(a.kind==='bakery')return 'bread';
  if(a.kind==='library')return 'book';
  if(a.kind==='post')return 'parcel';
  return null;
}
export function makeSale(index,rank=0){
  const i=Math.max(0,Math.floor(index)),level=Math.max(0,Math.min(3,Math.floor(rank)));
  const prices=level===0?[15,20,25,30,35,40]:[25,35,45,55,65,70,75,80,85];
  const total=prices[i%prices.length],change=(1+(i*7+level)% (level===0?4:8))*5;
  return {total,paid:total+change,stock:[8,4,2]};
}
export function validChange(order,counts){
  return Array.isArray(counts)&&counts.length===3&&counts.every((n,i)=>Number.isInteger(n)&&n>=0&&n<=order.stock[i])&&counts.reduce((sum,n,i)=>sum+n*[5,10,20][i],0)===order.paid-order.total;
}

export function lessonQuestion(phrase,seed=0){
  const words=String(phrase??'').trim().split(/\s+/).filter(Boolean);
  if(words.length<2)return null;
  const clean=w=>w.replace(/[\u064B-\u065F\u0670\p{P}]/gu,'');
  const candidates=words.map((word,index)=>({word,index})).filter(o=>clean(o.word)&&words.some(w=>clean(w)&&clean(w)!==clean(o.word)));
  if(!candidates.length)return null;
  const {word,index}=candidates[Math.abs(Math.trunc(seed))%candidates.length];
  const distinct=[...new Map(words.filter(w=>clean(w)&&clean(w)!==clean(word)).map(w=>[clean(w),w])).values()];
  const choices=[word,...distinct.slice(0,2)];
  const shift=Math.abs(Math.trunc(seed))%choices.length;
  return {prompt:words.map((w,i)=>i===index?'____':w).join(' '),answer:word,choices:[...choices.slice(shift),...choices.slice(0,shift)]};
}
export function workPose(kind,phase){
  const p=Math.max(0,Math.min(1,phase)),pulse=Math.sin(p*Math.PI),wave=Math.sin(p*Math.PI*6)*pulse;
  if(kind==='water'||kind==='feed')return {left:-.45*pulse,right:-1.15*pulse,elbow:-.55*pulse,bend:.18*pulse};
  if(kind==='plant'||kind==='harvest'||kind==='collect')return {left:-.6*pulse,right:-1.05*pulse,elbow:-.3*pulse,bend:.65*pulse};
  if(kind==='dough')return {left:-.9*pulse+.2*wave,right:-.9*pulse-.2*wave,elbow:-.65*pulse,bend:.18*pulse};
  if(kind==='teach')return {left:-.35*pulse,right:-1.35*pulse+.15*wave,elbow:-.4*pulse,bend:0};
  return {left:-.65*pulse,right:-1.15*pulse,elbow:-.45*pulse,bend:0};
}
export function taxiDropReady(distance,speed,radius=2.1){return Number.isFinite(distance)&&Number.isFinite(speed)&&distance>=0&&distance<=radius&&Math.abs(speed)<=.3;}
