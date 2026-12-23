import {insideCore,outerRoads,inWorld} from './atlas.mjs?v=347-rahhala';
export const natureAreas=[
 {id:'village',x:-570,z:510,color:0x9abb70,steps:['garden','orchard','market']},
 {id:'forest',x:-570,z:-510,color:0x628d59,steps:['leaf','tracks','lookout']},
 {id:'oasis',x:570,z:510,color:0xd8bd82,steps:['well','palm','shade']},
 {id:'snow',x:0,z:-1030,color:0xe1edf1,steps:['snowman','trail','cabin']},
 {id:'camp',x:-570,z:0,color:0xa7bd83,steps:['tent','picnic','clean']},
 {id:'cedar',town:true,x:-300,z:-1015,color:0x9db389,steps:['spring','oliveMill','saj']},
 {id:'medina',town:true,x:-240,z:545,color:0xcbbb92,steps:['copper','spices','khan']},
 {id:'harbor',town:true,x:1080,z:-330,color:0xb9c39a,steps:['nets','boats','fishMarket']},
 {id:'caravan',town:true,x:850,z:1065,color:0xdcc288,steps:['camels','dates','weaving']}
].map(a=>({...a,title:'nature_'+a.id,outer:true,travel:true}));
export const naturePoints=natureAreas.flatMap(a=>[{kind:'natureStart',areaId:a.id,x:a.x,z:a.z+7,range:2.2,life:true},...a.steps.map((s,i)=>({kind:'natureStop',areaId:a.id,step:s,index:i,x:a.x+[-15,15,0][i],z:a.z+[19,19,33][i],range:2.2,life:true}))]);
export function biomeAt(x,z){if(insideCore(x,z))return null;return natureAreas.find(a=>Math.hypot(x-a.x,z-a.z-(a.town?45:0))<(a.town?112:155))??null;}
export function natureStructures(a){
 const common=[{x:a.x-15,z:a.z+13,w:5,d:4,style:a.steps[0]},{x:a.x+15,z:a.z+13,w:5,d:4,style:a.steps[1]},{x:a.x,z:a.z+26,w:7,d:5,style:a.steps[2]}];
 if(a.id==='village')common.push(...[-1,1].flatMap(side=>[0,1,2].map(i=>({x:a.x+side*25,z:a.z+10+i*10,w:6,d:5,style:'house'}))));
 if(a.id==='camp')common.push(...[-1,1].flatMap(side=>[0,1].map(i=>({x:a.x+side*25,z:a.z+10+i*12,w:4,d:4,style:'tent'}))));
 return common;
}
export const natureBlocks=natureAreas.flatMap(natureStructures);
export function natureBlocked(x,z,margin=0){return natureBlocks.some(b=>Math.abs(x-b.x)<b.w/2+margin&&Math.abs(z-b.z)<b.d/2+margin);}
export function natureFlat(x,z){let d=Infinity;for(const a of natureAreas)d=Math.min(d,Math.hypot(x-a.x,z-(a.z+(a.town?48:15)))-(a.town?46:0));const t=Math.max(0,Math.min(1,(d-39)/20));return t*t*(3-2*t);}
export function cleanNature(saved){const done={};for(const a of natureAreas)if(Number.isSafeInteger(saved?.done?.[a.id])&&saved.done[a.id]>=0)done[a.id]=saved.done[a.id];const a=natureAreas.find(a=>a.id===saved?.active?.areaId);return {done,active:a&&Number.isInteger(saved.active.index)&&saved.active.index>=0&&saved.active.index<a.steps.length?{areaId:a.id,index:saved.active.index,id:typeof saved.active.id==='string'?saved.active.id:a.id+'-legacy'}:null};}
export function startNature(s,id,runId){if(s.active||!natureAreas.some(a=>a.id===id)||typeof runId!=='string'||!runId)return false;s.active={areaId:id,index:0,id:runId};return true;}
export function nextNature(s,areaId,index){const a=natureAreas.find(a=>a.id===areaId);if(!a||s.active?.areaId!==areaId||s.active.index!==index)return null;const complete=index===a.steps.length-1;if(complete){s.done[areaId]=(s.done[areaId]??0)+1;s.active=null;}else s.active.index++;return {complete,first:complete&&s.done[areaId]===1};}
export function natureTarget(s){return s.active?naturePoints.find(p=>p.kind==='natureStop'&&p.areaId===s.active.areaId&&p.index===s.active.index):null;}
