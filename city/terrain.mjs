import {industryFlat,industryBlocked,freightFlat} from './industry.mjs?v=360-rahhala';
import {animalFlat,animalBlocked} from './animals.mjs?v=353-rahhala';
import {sportFlat,sportBlocked} from './sport.mjs?v=352-rahhala';
import {transportFlat,stationBlocked} from './transport.mjs?v=351-rahhala';
import {seaWater,seaGround,coast,islandAt} from './marine.mjs?v=350-rahhala';
import {natureFlat,biomeAt,natureBlocked} from './nature.mjs?v=349-rahhala';
import {insideCore,coreBounds,outerRoads,regions,inWorld} from './atlas.mjs?v=347-rahhala';
export const river={x:300,half:12},lake={x:-350,z:300,rx:43,rz:31};
export const tunnels=[{x:570,z:-730,axis:'z',length:32},{x:-800,z:520,axis:'x',length:30}];
export const terrainSites=[{title:'terrainBridge',x:320,z:87},{title:'terrainLake',x:-350,z:340},{title:'terrainFalls',x:-350,z:259},{title:'terrainTunnelNorth',x:570,z:-750},{title:'terrainTunnelWest',x:-820,z:520},{title:'terrainMountain',x:760,z:-920}].map(p=>({...p,outer:true,travel:true}));
const peaks=[[795,-920,115,27],[-770,-760,135,23],[980,650,145,19],[-900,790,140,16],[430,-300,100,9],[-560,850,130,12]],pads=[...regions,...terrainSites];
const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
const near=(v,lines)=>{let d=Infinity;for(const x of lines)d=Math.min(d,Math.abs(x-v));return d;};
export function roadDistance(x,z){return Math.min(near(x,outerRoads.vertical),near(z,outerRoads.horizontal));}
export function lakeRatio(x,z){return Math.hypot((x-lake.x)/lake.rx,(z-lake.z)/lake.rz);}
export function isWater(x,z){return !insideCore(x,z)&&(seaWater(x,z)||Math.abs(x-river.x)<river.half||lakeRatio(x,z)<1);}
export function isBridge(x,z){return Math.abs(x-river.x)<river.half+7&&near(z,outerRoads.horizontal)<=3.2;}
export function groundHeight(x,z){
 if(insideCore(x,z))return 0;
 const marine=seaGround(x,z);if(marine!==null)return marine>0?marine*smooth((roadDistance(x,z)-4)/15):marine;
 let height=1.3+1.2*Math.sin(x*.017)*Math.cos(z*.014)+.55*Math.sin((x+z)*.035);
 for(const [px,pz,rad,amp] of peaks){const d=Math.hypot(x-px,z-pz)/rad;if(d<1)height+=amp*(1-d*d)**2;}
 let arrival=Infinity;for(const p of pads)arrival=Math.min(arrival,Math.hypot(x-p.x,z-p.z));
 height=Math.max(0,height)*natureFlat(x,z)*transportFlat(x,z)*sportFlat(x,z)*animalFlat(x,z)*industryFlat(x,z)*freightFlat(x,z)*smooth((roadDistance(x,z)-4)/15)*smooth(Math.max(Math.abs(x)-coreBounds.x,Math.abs(z)-coreBounds.z)/24)*smooth((arrival-8)/18);
 const rd=Math.abs(x-river.x),lr=lakeRatio(x,z);
 if(rd<river.half+7){const t=smooth((rd-river.half)/7);height=height*t-2.4*(1-t);}
 if(lr<1.2){const t=smooth((lr-1)/.2);height=height*t-2.6*(1-t);}
 return height;
}
export function surfaceHeight(x,z){return isBridge(x,z)?0:Math.max(0,groundHeight(x,z));}
export function terrainBlocked(x,z,margin=0){
 if(!inWorld(x,z,margin))return true;if(insideCore(x,z))return false;
 if(seaWater(x,z,margin)||natureBlocked(x,z,margin)||stationBlocked(x,z,margin)||sportBlocked(x,z,margin)||animalBlocked(x,z,margin)||industryBlocked(x,z,margin))return true;
 if(Math.abs(x-river.x)<river.half+1+margin&&(!isBridge(x,z)||near(z,outerRoads.horizontal)>3.2-margin))return true;
 if(lakeRatio(x,z)<1+(margin+1)/Math.min(lake.rx,lake.rz))return true;
 for(const t of tunnels){const a=t.axis==='z'?z-t.z:x-t.x,b=t.axis==='z'?x-t.x:z-t.z;if(Math.abs(a)<t.length/2+margin&&Math.abs(b)>3.35-margin&&Math.abs(b)<7+margin)return true;}
 return Math.abs(x+350)<7+margin&&z>264-margin&&z<272+margin;
}
export function terrainVehicleBlocked(x,z,angle,hx,hz){if(terrainBlocked(x,z))return true;const s=Math.sin(angle),c=Math.cos(angle);for(const a of [-hx,hx])for(const b of [-hz,hz])if(terrainBlocked(x+a*c+b*s,z-a*s+b*c,.12))return true;return false;}
export function gradeBlocked(x,z,nx,nz,maxGrade=.75){const d=Math.hypot(nx-x,nz-z);return d>.001&&Math.abs(surfaceHeight(nx,nz)-surfaceHeight(x,z))/d>maxGrade;}
export function terrainColor(x,z,h){if(isWater(x,z))return 0xa49b76;if(x>coast-14)return 0xe1c992;const biome=biomeAt(x,z);if(biome&&h<18)return biome.color;if(h>18)return 0x99978a;if(h>10)return 0x929b70;if(lakeRatio(x,z)<1.25||Math.abs(x-river.x)<river.half+6)return 0xcbbd8c;return null;}
