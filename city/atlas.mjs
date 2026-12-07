export const coreBounds=Object.freeze({x:47*Math.sqrt(10),z:43*Math.sqrt(10)});
export const worldBounds=Object.freeze({x:coreBounds.x*10,z:coreBounds.z*10});
export const sectorSize=96;
export const outerRoads={vertical:[-1140,-570,-111,0,111,570,1140],horizontal:[-1040,-520,-87,0,87,520,1040]};
export const regions=[
 {title:'regionNorth',x:0,z:-510,color:0xaebeb4},
 {title:'regionNortheast',x:570,z:-510,color:0x94b78a},
 {title:'regionEast',x:570,z:0,color:0xa7be84},
 {title:'regionSoutheast',x:570,z:510,color:0xd3bd88},
 {title:'regionSouth',x:0,z:510,color:0xcdbd83},
 {title:'regionSouthwest',x:-570,z:510,color:0xabbf89},
 {title:'regionWest',x:-570,z:0,color:0x92b8a0},
 {title:'regionNorthwest',x:-570,z:-510,color:0xa3b89d},
 {title:'regionFarNorth',x:0,z:-1030,color:0xbac5bb},
 {title:'regionFarSouth',x:0,z:1030,color:0xd6c18e},
 {title:'regionFarEast',x:1140,z:0,color:0xb3c29a},
 {title:'regionFarWest',x:-1140,z:0,color:0x92b9a0}
].map(p=>({...p,travel:true,outer:true}));
export function insideCore(x,z){return Math.abs(x)<=coreBounds.x&&Math.abs(z)<=coreBounds.z;}
export function inWorld(x,z,margin=0){return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=worldBounds.x-margin&&Math.abs(z)<=worldBounds.z-margin;}
export function sectorAt(x,z){return {i:Math.floor(x/sectorSize),j:Math.floor(z/sectorSize)};}
export function sectorRects(i,j){
 const x0=Math.max(i*sectorSize,-worldBounds.x),x1=Math.min((i+1)*sectorSize,worldBounds.x),z0=Math.max(j*sectorSize,-worldBounds.z),z1=Math.min((j+1)*sectorSize,worldBounds.z);
 if(x1<=x0||z1<=z0)return [];
 const rects=[],add=(a,b,c,d)=>{if(b>a&&d>c)rects.push({x0:a,x1:b,z0:c,z1:d});};
 add(x0,Math.min(x1,-coreBounds.x),z0,z1);add(Math.max(x0,coreBounds.x),x1,z0,z1);
 const a=Math.max(x0,-coreBounds.x),b=Math.min(x1,coreBounds.x);
 add(a,b,z0,Math.min(z1,-coreBounds.z));add(a,b,Math.max(z0,coreBounds.z),z1);
 return rects;
}
export function sectorKeys(x,z,radius=1){
 const {i,j}=sectorAt(x,z),r=Math.max(1,Math.min(2,Math.floor(radius)||1)),keys=[];
 for(let di=-r;di<=r;di++)for(let dj=-r;dj<=r;dj++){const a=i+di,b=j+dj;if(sectorRects(a,b).length)keys.push(a+':'+b);}
 return keys;
}
export function regionAt(x,z){if(insideCore(x,z))return null;return regions.reduce((best,p)=>!best||Math.hypot(p.x-x,p.z-z)<Math.hypot(best.x-x,best.z-z)?p:best,null);}
export function safePosition(raw,blocked=()=>false){
 if(!raw||!inWorld(raw.x,raw.z,.6)||!Number.isFinite(raw.facing)||blocked(raw.x,raw.z))return null;
 return {x:Math.round(raw.x*100)/100,z:Math.round(raw.z*100)/100,facing:Math.atan2(Math.sin(raw.facing),Math.cos(raw.facing))};
}
export function mapMode(goal,position){const p=goal??position;return p&&!insideCore(p.x,p.z)?'world':p&&(Math.abs(p.x)>47||Math.abs(p.z)>43||p.travel)?'city':'center';}
export function mapExtent(mode){return mode==='world'?worldBounds:mode==='city'?coreBounds:{x:47,z:43};}
export function roadRects(rect){
 const out=[],clip=(x0,x1,z0,z1,kind)=>{x0=Math.max(x0,rect.x0);x1=Math.min(x1,rect.x1);z0=Math.max(z0,rect.z0);z1=Math.min(z1,rect.z1);if(x1>x0&&z1>z0)out.push({x0,x1,z0,z1,kind});};
 for(const x of outerRoads.vertical){clip(x-3.2,x+3.2,rect.z0,rect.z1,'road');clip(x-.06,x+.06,rect.z0,rect.z1,'line');}
 for(const z of outerRoads.horizontal){clip(rect.x0,rect.x1,z-3.2,z+3.2,'road');clip(rect.x0,rect.x1,z-.06,z+.06,'line');}
 return out;
}
