// Towns, islands and everything along the outer roads. Pure data, so the map, collisions and drawing agree.
import {coreBounds,worldBounds,outerRoads,regions,sectorSize} from './atlas.mjs?v=347-rahhala';
import {river,lake,tunnels,terrainSites} from './features.mjs?v=370-rahhala';
import {natureAreas} from './nature.mjs?v=370-rahhala';
import {stations} from './transport.mjs?v=351-rahhala';
import {sportSites} from './sport.mjs?v=352-rahhala';
import {animalSpecies,animalServices} from './animals.mjs?v=353-rahhala';
import {ports,islands} from './marine.mjs?v=370-rahhala';
import {airports} from './aviation.mjs?v=351-rahhala';
export const towns=natureAreas.filter(a=>a.town);
export const townTitles=[...towns.map(a=>a.title),'seaPalm','seaFort'];
const hash=(a,b)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
// face: 0 looks to +z, 1 to +x, 2 to -z, 3 to -x
const make=(town,x,z,w,d,h,style,face,seed)=>({town,x,z,w:face%2?d:w,d:face%2?w:d,lw:w,ld:d,h,style,face,seed});
const plans={
 cedar:{side:['house','house','orchard','shop','house','house','well','house','house','school','house','orchard'],mid:['bakery','house','shop','house','house','shop'],landmark:'mosque'},
 medina:{side:['shop','house','shop','tallHouse','bath','house','tallHouse','shop','house','khanWing','house','tallHouse'],mid:['stalls','stalls','shop','shop','tallHouse','tallHouse'],landmark:'grandMosque'},
 harbor:{side:['house','boathouse','house','shop','house','boathouse','house','warehouse','house','shop','house','well'],mid:['stalls','house','shop','stalls','house','shop'],landmark:'mosque'},
 caravan:{side:['mudHouse','palmGrove','mudHouse','tentBig','mudHouse','shop','mudHouse','well','tentBig','palmGrove','mudHouse','mudHouse'],mid:['stalls','mudHouse','tentBig','shop','mudHouse','stalls'],landmark:'fort'}
};
const townList=towns.flatMap(a=>{
 const plan=plans[a.id],out=[];let n=0;
 for(const side of [-1,1])for(const u of [30,44,58])for(const v of [3,17,31,45,59,73]){
  const style=plan.side[n%plan.side.length],seed=hash(a.x+n,a.z);n++;
  if(a.id==='harbor'&&side===1&&u===58)continue; // leave room for the coast road
  const s=['orchard','palmGrove','well'].includes(style)?9:8.4+seed*1.6;
  out.push(make(a.id,a.x+side*u,a.z+v,s,Math.min(9.6,s),3+seed*1.4,style,side<0?1:3,seed));
 }
 plan.mid.forEach((style,i)=>{const seed=hash(a.z+i,a.x);out.push(make(a.id,a.x+(i%2?1:-1)*11,a.z+[48,62,76][i>>1],8.6,8.4,3.2+seed,style,i%2?3:1,seed));});
 // Closely set plaza: fountain, shaded stalls and garden beds.
 out.push(make(a.id,a.x,a.z+13.5,4.4,4.4,1.6,'fountain',0,.3));
 for(const side of [-1,1]){out.push(make(a.id,a.x+side*13.5,a.z+3.6,4.6,2.6,2.4,'kiosk',side<0?1:3,.2+side*.13));out.push(make(a.id,a.x+side*7.6,a.z+29.5,2.4,5,1,'bed',0,.4+side*.1));out.push(make(a.id,a.x+side*17.6,a.z+30,3,3,1,'planter',0,.6+side*.2));out.push(make(a.id,a.x+side*6.4,a.z+3.4,1.8,1.8,1,'planter',0,.5+side*.2));}
 const big=plan.landmark==='mosque'?[13,12]:[17,14];out.push(make(a.id,a.x,a.z+95,...big,5.5,plan.landmark,2,.5));
 return out;
});
const isleList=[
 make('palmIsle',1352,-436,5,5,14,'lighthouse',3,.4),make('palmIsle',1366,-420,6,5,3,'hut',3,.6),make('palmIsle',1350,-398,6,5,3,'hut',3,.2),
 make('fortIsle',1374,500,14,12,6,'fort',3,.5),make('fortIsle',1360,540,6,5,3,'hut',3,.7)
];
export const roadside=[];
const avoid=[...regions.map(p=>[p.x,p.z,13]),...terrainSites.map(p=>[p.x,p.z,15]),...natureAreas.map(a=>a.town?[a.x,a.z+45,112]:[a.x,a.z+15,62]),...stations.map(p=>[p.x,p.z,32]),
 ...sportSites.map(a=>[a.x,a.z,Math.hypot(a.w,a.d)/2+17]),...animalSpecies.map(a=>[a.x,a.z,24]),...animalServices.map(a=>[a.x,a.z,24]),...ports.map(p=>[p.x,p.z,26]),...airports.map(p=>[p.x,p.z,75]),...tunnels.map(t=>[t.x,t.z,48])];
export function clearSpot(x,z,r){
 if(Math.abs(x)>worldBounds.x-r-8||Math.abs(z)>worldBounds.z-r-8||x>1165-r)return false;
 if(Math.abs(x)<coreBounds.x+r+16&&Math.abs(z)<coreBounds.z+r+16)return false;
 if(Math.abs(x-river.x)<river.half+r+10||Math.hypot((x-lake.x)/(lake.rx+r+14),(z-lake.z)/(lake.rz+r+14))<1)return false;
 if(x>-600-r&&x<-120+r&&z>140-r&&z<290+r)return false; // industrial quarter
 return !avoid.some(([ax,az,ar])=>Math.hypot(x-ax,z-az)<ar+r);
}
const pick=(x,z,q)=>{
 const list=z<-760?['cabin','woodpile','cabin','pines','shelter','lookoutTower','cabin']:z>760?['mudHouse','palmGrove','tentBig','well','mudHouse','ruins','kiosk']:
  ['farmhouse','orchard','house','fuel','farmhouse','windmill','kiosk','hay','house','shelter','waterTower','ruins','greenhouse'];
 return list[Math.floor(q*list.length)];
};
const sizes={fuel:[11,8],shelter:[4.4,2],kiosk:[5,4],windmill:[4.4,4.4],waterTower:[4,4],woodpile:[5,2.4],lookoutTower:[3.6,3.6],orchard:[10,9],palmGrove:[10,9],pines:[10,9],well:[3,3],hay:[7,4],ruins:[8,7],greenhouse:[9,6]};
for(const [axis,lines] of [['z',outerRoads.vertical],['x',outerRoads.horizontal]])for(const line of lines){
 const limit=axis==='z'?worldBounds.z:worldBounds.x;
 for(const side of [-1,1])for(let n=Math.ceil(-limit/27);n<limit/27;n++){
  const q=hash(n*7+(axis==='z'?1:5),line*3+side),q2=hash(n+91,line+side*17);if(q2<.1)continue;
  const s=n*27+(q-.5)*7,off=11+q2*6,x=axis==='z'?line+side*off:s,z=axis==='z'?s:line+side*off,style=pick(x,z,q),[w,d]=sizes[style]??[8+q2*2,7.4];
  const near=(v,list)=>Math.min(...list.map(a=>Math.abs(a-v)));
  if(near(x,outerRoads.vertical)<w/2+4.8||near(z,outerRoads.horizontal)<d/2+4.8||!clearSpot(x,z,6)||roadside.some(b=>Math.abs(b.x-x)<(b.w+Math.max(w,d))/2+1&&Math.abs(b.z-z)<(b.d+Math.max(w,d))/2+1))continue;
  const face=axis==='z'?(side<0?1:3):(side<0?0:2);roadside.push({...make(null,x,z,w,d,3+q2,style,face,q),spot:axis==='z'?{x:line+side*5.2,z:s,axis}:{x:s,z:line+side*5.2,axis}});
 }
}
export const structures=[...townList,...isleList,...roadside];
const open=new Set(['orchard','palmGrove','pines','ruins']); // children can walk among these
const cells=new Map(),own=new Map(),key=(x,z)=>Math.floor(x/sectorSize)+':'+Math.floor(z/sectorSize);
for(const b of structures){
 const k=key(b.x,b.z);if(!own.has(k))own.set(k,[]);own.get(k).push(b);if(open.has(b.style))continue;
 const seen=new Set();for(const dx of [-1,1])for(const dz of [-1,1])seen.add(key(b.x+dx*(b.w/2+4),b.z+dz*(b.d/2+4)));
 for(const c of seen){if(!cells.has(c))cells.set(c,[]);cells.get(c).push(b);}
}
export const structuresIn=k=>own.get(k)??[];
export const blocksNear=(x,z)=>cells.get(key(x,z))??[];
export function townBlocked(x,z,margin=0){return blocksNear(x,z).some(b=>Math.abs(x-b.x)<b.w/2+margin&&Math.abs(z-b.z)<b.d/2+margin);}
export const talkers=towns.flatMap(a=>[[-8,20,'father'],[8,20,'mother']].map(([dx,dz,who],index)=>({kind:'townTalk',townId:a.id,index,who,x:a.x+dx,z:a.z+dz,range:2.4,life:true})));
export const chests=[
 ...towns.flatMap(a=>[[37,38],[-51,66],[21,86]].map(([dx,dz],i)=>({id:a.id+'-'+i,x:a.x+dx,z:a.z+dz}))),
 {id:'palmIsle',x:1372,z:-402},{id:'fortIsle',x:1384,z:534}
].map(c=>({...c,kind:'townChest',range:2.3,life:true}));
export const townPoints=[...talkers,...chests];
// Pavement paths used by walking people.
export const strolls=[...towns.flatMap(a=>[[-22,12,'z'],[22,30,'z'],[-2.6,52,'z'],[2.6,66,'z'],[-22,62,'z'],[22,70,'z'],[-6,84,'x'],[-37,38,'x']].map(([dx,dz,axis])=>({x:a.x+dx,z:a.z+dz,axis,town:true}))),...roadside.filter((_,i)=>i%2===0).map(b=>b.spot)];
export function cleanTowns(saved){const ids=new Set(chests.map(c=>c.id));return {chests:Array.isArray(saved?.chests)?[...new Set(saved.chests.filter(id=>ids.has(id)))]:[]};}
export function openChest(state,id){if(!chests.some(c=>c.id===id)||state.chests.includes(id))return null;state.chests.push(id);return {found:state.chests.length,total:chests.length,complete:state.chests.length===chests.length};}
