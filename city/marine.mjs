import {inWorld} from './atlas.mjs?v=347-rahhala';
export const coast=1200;
export const islands=[{id:'pearl',x:1340,z:-125,r:34},{id:'coral',x:1360,z:180,r:38},{id:'palm',x:1350,z:-420,r:36},{id:'fort',x:1370,z:520,r:36}];
export const ports=[{id:'main',title:'seaHarbor',x:1190,z:0,wx:1211,wz:0},{id:'pearl',title:'seaPearl',x:1318,z:-125,wx:1298,wz:-125},{id:'coral',title:'seaCoral',x:1336,z:180,wx:1313,wz:180},{id:'palm',title:'seaPalm',x:1327,z:-420,wx:1305,wz:-420},{id:'fort',title:'seaFort',x:1347,z:520,wx:1325,wz:520}].map(p=>({...p,outer:true,travel:p.id==='main'}));
export const seaSites=[...ports,{title:'seaBeach',x:1188,z:35,outer:true,travel:true},{title:'seaDiveSite',x:1240,z:40,outer:true,travel:false}];
export const seaPoints=ports.map(p=>({kind:'seaPort',portId:p.id,x:p.x,z:p.z,range:3,life:true}));
export const species=[{id:'fish',x:1233,z:20,y:-3.4},{id:'turtle',x:1250,z:47,y:-4.4},{id:'coral',x:1266,z:18,y:-6},{id:'star',x:1245,z:-12,y:-6.5},{id:'dolphin',x:1280,z:70,y:-2.2}];
export const modes=['boat','ship','diver','sub'];
export function islandAt(x,z,margin=0){return islands.find(a=>Math.hypot(x-a.x,z-a.z)<=a.r+margin)??null;}
export function seaWater(x,z,margin=0){return x>=coast-margin&&!islandAt(x,z,margin);}
export function seaGround(x,z){
 if(x<coast-14)return null;
 if(x<coast)return Math.max(0,(coast-x-1)*.025);
 const island=islandAt(x,z);if(island){const d=island.r-Math.hypot(x-island.x,z-island.z);return Math.min(.65,d*.22);}
 const d=Math.min(x-coast,...islands.map(a=>Math.hypot(x-a.x,z-a.z)-a.r));return -Math.min(9,Math.max(.35,d*.7));
}
export function marineAllowed(x,z,mode){const m=mode==='ship'?3:mode==='sub'?1.6:.65;return modes.includes(mode)&&inWorld(x,z,m)&&x>coast+m&&!islandAt(x,z,m);}
export function marineStep(p,dx,dz,mode){let x=p.x,z=p.z;const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.35));for(let k=0;k<n;k++){if(marineAllowed(x+dx/n,z,mode))x+=dx/n;if(marineAllowed(x,z+dz/n,mode))z+=dz/n;}return {x,z};}
export function nearestPort(x,z){return ports.reduce((a,b)=>Math.hypot(x-a.wx,z-a.wz)<=Math.hypot(x-b.wx,z-b.wz)?a:b);}
export function canDock(x,z){const p=nearestPort(x,z);return Math.hypot(x-p.wx,z-p.wz)<7?p:null;}
export function findSpecies(x,z,depth){return species.find(p=>Math.hypot(x-p.x,z-p.z)<5&&Math.abs(p.y-depth)<3.3)??null;}
export function cleanMarine(saved){return {seen:species.filter(p=>saved?.seen?.includes?.(p.id)).map(p=>p.id),visited:ports.filter(p=>saved?.visited?.includes?.(p.id)).map(p=>p.id)};}
export function discoverSea(s,id){if(!species.some(p=>p.id===id)||s.seen.includes(id))return false;s.seen.push(id);return true;}
export function visitPort(s,id){if(!ports.some(p=>p.id===id)||s.visited.includes(id))return false;s.visited.push(id);return true;}
