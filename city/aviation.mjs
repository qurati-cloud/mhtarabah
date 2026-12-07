import {regionalAirports} from './transport.mjs?v=351-rahhala';
export const airports=[{"id":"central","x":19,"z":-14,"angle":0},{"id":"north","x":-76,"z":-107,"angle":0},{"id":"south","x":76,"z":107,"angle":3.141592653589793},...regionalAirports];
export function routePose(from,to,progress){const t=Math.max(0,Math.min(1,progress));const dx=to.x-from.x,dz=to.z-from.z;const lift=Math.min(1,t/.16,(1-t)/.18);return {x:from.x+dx*t,z:from.z+dz*t,y:(Math.hypot(dx,dz)>250?45:22)*Math.max(0,lift),angle:Math.atan2(dx,dz)};}

export function cleanAviation(saved){const ids=airports.map(a=>a.id),roles=['passenger','pilot','attendant'];const result={parked:ids.includes(saved?.parked)?saved.parked:'central',counts:{passenger:0,pilot:0,attendant:0},active:null};for(const k of roles)if(Number.isSafeInteger(saved?.counts?.[k])&&saved.counts[k]>=0)result.counts[k]=saved.counts[k];const a=saved?.active;if(a&&typeof a.id==='string'&&ids.includes(a.from)&&ids.includes(a.to)&&a.from!==a.to&&roles.includes(a.role)&&Number.isSafeInteger(a.fare)&&a.fare>=0&&Number.isSafeInteger(a.wage)&&a.wage>=0&&Number.isSafeInteger(a.tip)&&a.tip>=0)result.active={id:a.id,from:a.from,to:a.to,role:a.role,fare:a.fare,wage:a.wage,tip:a.tip,orderSeed:Number.isSafeInteger(a.orderSeed)&&a.orderSeed>=0?a.orderSeed:null,served:Array.isArray(a.served)?[...new Set(a.served.filter(i=>Number.isInteger(i)&&i>=0&&i<6))]:[]};return result;}

export function beginAviation(state,request){if(state.active||request.from===request.to||!airports.map(a=>a.id).includes(request.from)||!airports.map(a=>a.id).includes(request.to)||!['passenger','pilot','attendant'].includes(request.role))return false;state.active={...request,served:[]};state.parked=request.from;return true;}

export function serveAviation(state,id,index){const a=state.active;if(!a||a.id!==id||a.role!=='attendant'||!Number.isInteger(index)||index<0||index>=6||a.served.includes(index))return false;a.served.push(index);return true;}

export function finishAviation(state,id){const a=state.active;if(!a||a.id!==id)return null;state.parked=a.to;state.counts[a.role]++;state.active=null;return a;}

const standardOrders=[['water','meal'],['pepsi'],['water','water'],['meal'],['pepsi','meal'],['water']];
export function cabinOrders(seed){
  if(!Number.isSafeInteger(seed)||seed<0)return standardOrders.map(x=>[...x]);
  const variants=[['water'],['meal'],['pepsi'],['water','meal'],['pepsi','meal'],['water','water'],['meal','meal']];
  return Array.from({length:6},(_,i)=>[...variants[(seed*3+i*5)%variants.length]]);
}
export function flightSpeed(base,axis){return base*(1-Math.max(-1,Math.min(1,axis||0))*.3);}
