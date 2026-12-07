import {inWorld} from './atlas.mjs?v=347-rahhala';
export const stations=[
 {id:'central',x:111,z:140,title:'transportCentral'},
 {id:'north',x:111,z:-520,title:'transportNorth'},
 {id:'west',x:-570,z:87,title:'transportWest'},
 {id:'south',x:111,z:520,title:'transportSouth'},
 {id:'east',x:570,z:87,title:'transportEast'},
 {id:'harbor',x:1140,z:87,title:'transportHarbor'}
].map(p=>({...p,outer:true,travel:true}));
export const regionalAirports=[{id:'regionalNorth',x:111,z:-1040,angle:0},{id:'regionalEast',x:1140,z:-520,angle:0}];
export const transportPoints=stations.map(p=>({kind:'transportStation',stationId:p.id,x:p.x,z:p.z,range:3,life:true}));
export const transportModes=['train','bus','truck'];
const cargo=['wheat','books','fruit','furniture','clothes'];
export function transportRoute(from,to){const a=stations.find(p=>p.id===from),b=stations.find(p=>p.id===to);if(!a||!b||a===b)return null;
 // All paths use existing north-south and east-west arterials; cross the river at z=87.
 const pts=[{x:a.x,z:a.z},{x:a.x,z:87},{x:b.x,z:87},{x:b.x,z:b.z}].filter((p,i,all)=>i===0||p.x!==all[i-1].x||p.z!==all[i-1].z);
 let total=0;const segments=[];for(let i=1;i<pts.length;i++){const u=pts[i-1],v=pts[i],length=Math.hypot(v.x-u.x,v.z-u.z);segments.push({u,v,length,start:total});total+=length;}
 return {from,to,pts,segments,total};
}
export function transportPose(route,distance){const d=Math.max(0,Math.min(route.total,distance)),s=route.segments.find(s=>d<=s.start+s.length)??route.segments.at(-1),t=(d-s.start)/s.length;return {x:s.u.x+(s.v.x-s.u.x)*t,z:s.u.z+(s.v.z-s.u.z)*t,angle:Math.atan2(s.v.x-s.u.x,s.v.z-s.u.z)};}
export function cleanTransport(saved){const counts={train:0,bus:0,truck:0};for(const m of transportModes)if(Number.isSafeInteger(saved?.counts?.[m])&&saved.counts[m]>=0)counts[m]=saved.counts[m];const a=saved?.active;return {counts,active:a&&transportModes.includes(a.mode)&&transportRoute(a.from,a.to)&&typeof a.id==='string'&&Number.isSafeInteger(a.wage)&&a.wage>=0&&a.wage<=10000&&Number.isSafeInteger(a.fare)&&a.fare>=0&&a.fare<=10000?{id:a.id,mode:a.mode,from:a.from,to:a.to,wage:a.wage,fare:a.fare,cargo:cargo.includes(a.cargo)?a.cargo:'wheat'}:null};}
export function beginTransport(s,request){if(s.active)return false;const a=cleanTransport({active:request}).active;if(!a)return false;s.active=a;return true;}
export function finishTransport(s,id){const a=s.active;if(!a||a.id!==id)return null;s.counts[a.mode]++;s.active=null;return a;}
export function cargoFor(n){return cargo[Math.abs(Math.trunc(n))%cargo.length];}
export function transportSpeed(mode,axis){return {train:32,bus:24,truck:20}[mode]*(1-Math.max(-1,Math.min(1,axis||0))*.3);}
export function transportFlat(x,z){let d=Infinity;for(const p of stations)d=Math.min(d,Math.hypot(x-p.x,z-p.z));for(const a of regionalAirports)d=Math.min(d,Math.hypot(x-a.x,z-a.z));const t=Math.max(0,Math.min(1,(d-25)/12));return t*t*(3-2*t);}
export function stationBlocked(x,z,margin=0){return stations.some(p=>Math.abs(x-p.x-9)<3+margin&&Math.abs(z-p.z-5)<2+margin)||regionalAirports.some(p=>Math.abs(x-p.x-12)<3+margin&&Math.abs(z-p.z-5)<2+margin);}
export function railRects(r){const out=[],clip=(x0,x1,z0,z1)=>{x0=Math.max(x0,r.x0);x1=Math.min(x1,r.x1);z0=Math.max(z0,r.z0);z1=Math.min(z1,r.z1);if(x1>x0&&z1>z0)out.push({x0,x1,z0,z1});};for(const z of [85.95,88.05])clip(-570,1140,z-.065,z+.065);for(const x of [109.95,112.05])clip(x-.065,x+.065,-520,520);return out;}
