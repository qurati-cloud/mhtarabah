export const size=24, levels=12;
export const pieces={
 stone:['حجر','#c4a37b'], wood:['خشب','#a46743'], brick:['طوب','#bc6954'],
 marble:['رخام','#e4d5b6'], blue:['بلاط أزرق','#388eaa'], green:['بلاط أخضر','#528c69'],
 sand:['حجر رملي','#dfb475'], dark:['بازلت','#6a6572'], amber:['بلاط عسلي','#d99445'],
 lilac:['بلاط بنفسجي','#9c78ae'], white:['جص','#eee5d3'], rose:['طين وردي','#c78480'],
 arch:['قوس','#dfbb83'], steps:['درج','#d6c7a8'], roof:['سقف','#b15645'], tree:['شجرة','#53815d']
};
export const scenery = new Map([
 ['2,3',['stone','stone','roof']],['3,3',['stone','wood','roof']],
 ['15,7',['stone','stone','roof']],['16,7',['stone','wood','roof']],
 ['14,3',['tree']],['2,13',['tree']],['5,12',['tree']],['16,13',['tree']]
]);
export const key=(x,z,y)=>[x,z,y].join(',');
export const valid=(x,z,y)=>[x,z,y].every(Number.isInteger)&&x>=0&&x<size&&z>=0&&z<size&&y>=0&&y<levels;
export const water=(x,z)=>x>=7&&x<=9;
export let terrainTheme=0;
export function setTerrainTheme(theme){terrainTheme=Number.isInteger(theme)&&theme>=0&&theme<=5?theme:0;}
export function terrainHeight(x,z){
 if(!valid(x,z,0)||water(x,z)||terrainTheme===0||terrainTheme===5||x<17||z<15)return 0;
 // Hills occupy the outer corner, leaving the original village and transport routes intact.
 const distance=Math.abs(x-22)+Math.abs(z-21);
 return Math.max(0,Math.min(terrainTheme===2?2:3,Math.floor((9-distance)/2)));
}
export const start=[3,8];
export const dock=[13,8];
export const garden=[[12,11],[13,11],[14,11],[12,12],[13,12],[14,12]];
export const square=[[3,4],[4,4],[5,4],[3,5],[4,5],[5,5]];
export const waterside=(x,z)=>water(x,z)&&z>=6&&z<=12;
export function loadBoard(raw){
 const board=new Map();
 if(!Array.isArray(raw))return board;
 for(const [id,type] of raw.filter(entry=>Array.isArray(entry)&&entry.length===2)){
  if(typeof id!=='string'||!Object.hasOwn(pieces,type))continue;
  const coords=id.split(',').map(Number);
  if(coords.length===3&&valid(...coords)&&key(...coords)===id)board.set(id,type);
 }
 // Drop unsupported saved blocks so invisible gaps cannot corrupt building or demolition.
 for(const id of board.keys()){
  const [x,z,y]=id.split(',').map(Number);
  for(let level=0;level<y;level++)if(!board.has(key(x,z,level))){board.delete(id);break;}
 }
 return board;
}
export function height(board,x,z){
 let y=0;
 while(y<levels&&board.has(key(x,z,y)))y++;
 return y;
}
export function surface(board,x,z){
 const top=height(board,x,z);
 if(!valid(x,z,0)||scenery.has(x+','+z)||(!top&&water(x,z)))return null;
 const type=board.get(key(x,z,top-1));
 return type==='tree'?null:isRail(type)?(!water(x,z)||top>1?terrainHeight(x,z)+top-1:null):terrainHeight(x,z)+top;
}
export function path(board,from,to,at=(x,z)=>surface(board,x,z)){
 if(at(...from)===null||at(...to)===null)return [];
 const id=([x,z])=>key(x,z,0);
 const queue=[from], previous=new Map([[id(from),null]]);
 for(let i=0;i<queue.length;i++){
  const here=queue[i];
  if(id(here)===id(to)){
   const route=[];
   for(let p=here;previous.get(id(p));p=previous.get(id(p)))route.push(p);
   return route.reverse();
  }
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const next=[here[0]+dx,here[1]+dz];
   const top=at(...next);
   if(top===null||Math.abs(top-at(...here))>1||previous.has(id(next)))continue;
   previous.set(id(next),here);queue.push(next);
  }
 }
 return [];
}
export function bridgeReady(board){
 return [7,8,9].every(x=>surface(board,x,8)===1);
}
export function gardenReady(board){
 return garden.filter(([x,z])=>board.get(key(x,z,0))==='tree').length>=3;
}
export function squareReady(board){
 const tiles=square.map(([x,z])=>board.get(key(x,z,0))).filter(type=>['blue','green','amber','lilac'].includes(type));
 return tiles.length===6&&new Set(tiles).size>=2;
}

export const pier = [[9,6],[8,6],[9,7]];
export const islandStart = [10,11];
export const islandTreasure = [
 {id:'shell',at:[12,5],piece:['صدفة المرفأ','#ecb19b']},
 {id:'lantern',at:[15,8],piece:['فانوس الجزيرة','#e5a63d']},
 {id:'mosaic',at:[11,13],piece:['فسيفساء البحر','#398c96']}
];

for(const {id,piece} of islandTreasure)pieces[id]=piece;

export function pierReady(board){
 return pier.every(([x,z])=>board.get(key(x,z,0))==='wood'&&height(board,x,z)===1);
}

export function islandGround(x,z){
 return valid(x,z,0)&&((x-12.5)/4.75)**2+((z-9)/6.5)**2<=1 ? 0 : null;
}

pieces.door=['مدخل بيت','#b2764e'];
pieces.road=['طريق حجري','#89928c'];
export const market=[6,3];
scenery.set(market.join(','),['brick','roof']);

export function households(board){
 const homes=[];
 for(const [id,type] of board){
  if(type!=='door')continue;
  const [x,z,y]=id.split(',').map(Number);
  if(y!==0||water(x,z)||terrainHeight(x,z)!==0||height(board,x,z)!==2||board.get(key(x,z,1))!=='roof')continue;
  const entrance=[x,z+1];
  if(surface(board,...entrance)!==0||scenery.has(x+','+z))continue;
  homes.push({id,at:[x,z],entrance});
 }
 return homes;
}

export function marketRoute(board,entrance){
 const goal=[market[0],market[1]+1];
 if(entrance[0]===goal[0]&&entrance[1]===goal[1])return [];
 const route=path(board,entrance,goal,(x,z)=>{
  if(surface(board,x,z)===null)return null;
  return (x===entrance[0]&&z===entrance[1])||(x===goal[0]&&z===goal[1])||
    board.get(key(x,z,0))==='road'&&height(board,x,z)===1 ? terrainHeight(x,z) : null;
 });
 return route.length?[entrance,...route]:[];
}

pieces.rail=['سكّة مستقيمة','#646d72'];
pieces.curve=['منعطف سكّة','#727a81'];
pieces.bench=['مقعد خشبي','#9d5841'];
pieces.fountain=['نافورة','#428d9d'];
export const isRail=type=>type==='rail'||type==='curve';
export const stations=[[6,4],dock];
export const pointId=point=>point.join(',');
const directions=[[1,0],[0,1],[-1,0],[0,-1]];
export function railPorts(type,rotation=0){
 return (type==='curve'?[0,1]:[0,2]).map(port=>(port+rotation)%4);
}
export function railAt(board,x,z){
 const y=height(board,x,z)-1;
 const id=key(x,z,y),type=board.get(id);
 return isRail(type)?{id,type,y}:null;
}
export function trainRoute(board,rotations){
 const [from,to]=stations;
 if(surface(board,...from)!==0||surface(board,...to)!==0)return [];
 const previous=new Map([[pointId(from),null]]), queue=[from];
 const same=(a,b)=>pointId(a)===pointId(b);
 for(let i=0;i<queue.length;i++){
  const p=queue[i];
  if(same(p,to)){
   const route=[];
   for(let cell=p;cell;cell=previous.get(pointId(cell)))route.push(cell);
   return route.reverse();
  }
  const rail=railAt(board,...p);
  const ports=rail?railPorts(rail.type,rotations[rail.id]):same(p,from)?[0,1,2,3]:[0,2];
  for(const port of ports){
   const [dx,dz]=directions[port],next=[p[0]+dx,p[1]+dz];
   if(previous.has(pointId(next))||same(next,from))continue;
   const other=railAt(board,...next);
   // A continuous rail is required, including on bridges.
   if(!same(next,to)&&!other)continue;
   if(other&&!railPorts(other.type,rotations[other.id]).includes((port+2)%4))continue;
   const a=surface(board,...p),b=surface(board,...next);
   if(a===null||b===null||Math.abs(a-b)>1)continue;
   previous.set(pointId(next),p);queue.push(next);
  }
 }
 return [];
}
export function challengeReady(board,marks){
 const start=Object.keys(marks).find(id=>marks[id]==='start');
 const end=Object.keys(marks).find(id=>marks[id]==='finish');
 const stars=Object.keys(marks).filter(id=>marks[id]==='star');
 if(!start||!end||!stars.length)return false;
 const coords=id=>id.split(',').map(Number);
 const origin=coords(start);
 return [end,...stars,...Object.keys(marks).filter(id=>marks[id]==='hurdle')].every(id=>path(board,origin,coords(id)).length);
}

pieces.harborLantern=['فانوس المرفأ','#efba57'];

// Additional construction materials, preserving existing identifiers and saves.
Object.assign(pieces,{glass:['زجاج','#a7d9db'],copper:['نحاس','#b87852'],iron:['حديد','#a1aab4'],granite:['غرانيت','#777d82'],limestone:['حجر كلسي','#e5dcc4'],oak:['خشب بلوط','#9e7447'],cedar:['خشب أرز','#b17b53'],terracotta:['فخار','#b65e48'],cream:['بلاط كريمي','#f3e7bb'],navy:['بلاط كحلي','#405b85'],teal:['بلاط تركوازي','#309d98'],pink:['بلاط زهري','#d998b1'],gray:['بلاط رمادي','#90989d'],black:['بلاط أسود','#373d43'],yellow:['بلاط أصفر','#e4c65c'],purple:['بلاط أرجواني','#78539c'],red:['بلاط أحمر','#b84d44'],grass:['عشب','#76a65d'],soil:['تربة','#8b674e'],gravel:['حصى','#a9a49b'],snow:['ثلج','#f1f6f7'],ice:['جليد','#a8d3ec'],sandstone:['حجر صحراوي','#d5a36c'],basalt:['صخر بازلتي','#52575e']});


// Resolve a usable built facility adjacent to a resident's destination.
// Stable resident destination ranking. A wider shortlist prevents the former
// eight-item cutoff from hiding usable facilities farther along the neighborhood.
export function rankResidentFacilities(origin, facilities, limit = 32) {
 if (!Array.isArray(origin) || origin.length !== 2 || !origin.every(Number.isInteger) ||
     !Array.isArray(facilities) || !Number.isInteger(limit) || limit < 1) return [];
 return facilities.map((facility,index)=>({facility,index}))
  .filter(({facility})=>facility&&['bench','fountain','tree'].includes(facility.type)&&Array.isArray(facility.point)&&facility.point.length===2&&facility.point.every(Number.isInteger))
  .sort((a,b)=>{
   const da=Math.abs(a.facility.point[0]-origin[0])+Math.abs(a.facility.point[1]-origin[1]);
   const db=Math.abs(b.facility.point[0]-origin[0])+Math.abs(b.facility.point[1]-origin[1]);
   return da-db||a.index-b.index;
  }).slice(0,limit).map(({facility})=>facility);
}

// Search beyond nearby but unreachable facilities before applying the resident
// destination cap. This prevents decorative/blocked facilities from starving
// a resident of a reachable destination farther across the neighborhood.
export function reachableResidentFacilities(origin, facilities, findPath, limit = 32) {
 if (!Array.isArray(facilities) || typeof findPath !== 'function' ||
     !Number.isInteger(limit) || limit < 1) return [];
 const ranked = rankResidentFacilities(origin, facilities, facilities.length);
 const reachable = [];
 for (const facility of ranked) {
  const route = findPath(facility);
  if (!Array.isArray(route) || route.length === 0) continue;
  reachable.push({facility, path:route});
  if (reachable.length >= limit) break;
 }
 return reachable;
}

// Filter resident destination routes against seats claimed by earlier residents
// in the same frame. Legacy plain-array routes remain supported.
export function availableResidentRoutes(routes, occupiedSeats = null) {
 if (!Array.isArray(routes)) return [];
 return routes.filter(route => {
  const facility = Array.isArray(route) ? null : route?.facility;
  if (!facility || facility.type !== 'bench') return true;
  // A bench route without its physical seat coordinate cannot be reserved
  // safely. Reject it instead of letting two residents sit at an untracked seat.
  if (!Array.isArray(facility.at) || facility.at.length !== 2 ||
      !facility.at.every(Number.isInteger)) return false;
  return !(occupiedSeats instanceof Set) || !occupiedSeats.has(pointId(facility.at));
 });
}

export function facilityAt(board, point, occupiedSeats = null) {
 if(!Array.isArray(point)||point.length!==2||!point.every(Number.isInteger))return null;
 const [x,z]=point;
 if(surface(board,x,z)===null||water(x,z))return null;
 for(const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]) {
  const cx=x+dx,cz=z+dz,top=height(board,cx,cz)-1;
  if(top<0)continue;
  const type=board.get(key(cx,cz,top));
  if(!['bench','fountain','tree'].includes(type))continue;
  if(type==='bench'&&occupiedSeats instanceof Set&&occupiedSeats.has(pointId([cx,cz])))continue;
  return {type,at:[cx,cz]};
 }
 return null;
}


// Stable activity labels shared by the map and immersive resident renderers.
export function residentActivity(facility, sitting, atDestination, moving) {
 if (sitting && facility?.type === 'bench') return 'resting';
 if (atDestination && ['fountain','tree'].includes(facility?.type)) return facility.type;
 return moving ? 'walking' : atDestination ? 'visiting' : 'home';
}

// Heading for a resident whose local forward axis is +Z. Reverse routes face home.
export function residentHeading(from, to, reverse = false) {
 if (!Array.isArray(from) || !Array.isArray(to) || from.length !== 2 || to.length !== 2 ||
     !from.every(Number.isFinite) || !to.every(Number.isFinite)) return null;
 let dx = to[0] - from[0], dz = to[1] - from[1];
 if (reverse) { dx = -dx; dz = -dz; }
 if (Math.hypot(dx, dz) < 1e-8) return null;
 return Math.atan2(dx, dz);
}

// A rider occupies a real seat just like a resident using a bench.
// Keep this presentation rule shared by both renderers; it never changes saves or routes.
export function residentIsSeated(person) {
 return Boolean(person && (person.sitting === true || person.riding === true));
}

// World-space base offset for a resident standing on terrain or occupying a seat.
// Benches have a raised physical surface; train passengers use the same seated anchor.
export function residentGroundOffset(person) {
 return residentIsSeated(person) ? .55 : 0;
}

// Walking animation is presentation-only. A moving train must not animate a seated rider.
export function residentWalkCycle(person,time,period=110) {
 if(!person || person.moving!==true || residentIsSeated(person) ||
    !Number.isFinite(time) || !Number.isFinite(period) || period<=0) return 0;
 return Math.sin(time/period);
}

// One canonical world-space anchor for both resident renderers. Riders use their
// assigned seat, including the trailing carriage on curves and grades.
export function residentRenderPosition(person) {
 if(!person || typeof person!=='object')return null;
 if(person.riding===true){
  const seat=person.seatPosition;
  if(seat && Number.isFinite(seat.x) && Number.isFinite(seat.z))return {x:seat.x,z:seat.z};
  if(Number.isFinite(person.x)&&Number.isFinite(person.z)&&Number.isInteger(person.seatIndex)&&Number.isFinite(person.heading))return residentRailConsistPosition([person.x,person.z],person.seatIndex,person.heading);
  return null;
 }
 return Number.isFinite(person.x)&&Number.isFinite(person.z)?{x:person.x+.29,z:person.z+.29}:null;
}

// Return the map cell that owns a resident's rendered model. Train passengers
// must be grouped by their assigned carriage seat, not by the locomotive point;
// otherwise rear-carriage occupants are painted in the locomotive's depth layer.
export function residentRenderCell(person) {
 const position=residentRenderPosition(person);
 if(!position)return null;
 return [Math.floor(position.x),Math.floor(position.z)];
}

// Deterministic one-person seat reservations for resident simulation.
// The caller owns the Set for one simulation frame; no player save data is involved.
export function claimFacilitySeat(occupied, facility) {
 if (!(occupied instanceof Set) || !facility || facility.type !== 'bench' ||
     !Array.isArray(facility.at) || facility.at.length !== 2 ||
     !facility.at.every(Number.isInteger)) return false;
 const id = pointId(facility.at);
 if (occupied.has(id)) return false;
 occupied.add(id);
 return true;
}


// Spread residents sharing one grid cell so their models remain individually visible.
// Deterministic presentation-only offsets never affect routes or saves.
export function spreadResidentPositions(occupants, spacing = 0.22) {
 if (!Array.isArray(occupants)) return [];
 const clone = person => person == null ? person : (typeof person === 'object' ? {...person} : person);
 if (!Number.isFinite(spacing) || spacing <= 0) return occupants.map(clone);
 // Seated residents are fixed to physical seats. A single walker sharing their
 // render cell still needs an offset; otherwise the two models occupy the same
 // pixels. Without an anchored occupant, preserve the original single-person
 // position exactly.
 const validPosition = person => person && Number.isFinite(person.x) && Number.isFinite(person.z);
 const anchored = occupants.some(person => validPosition(person) && (person.sitting || person.riding));
 const movable = occupants.filter(person => validPosition(person) && !person.sitting && !person.riding);
 const count = movable.length;
 if (!anchored && count < 2) return occupants.map(clone);
 let movingIndex = 0;
 return occupants.map(person => {
  if (person?.sitting || person?.riding) return clone(person);
  if (!person || !Number.isFinite(person.x) || !Number.isFinite(person.z)) return clone(person);
  const index = movingIndex++;
  const angle = index * 2.399963229728653;
  const radial = Math.sqrt((index + 0.5) / Math.max(1,count));
  const radius = anchored ? spacing * (0.75 + radial * 0.5) : spacing * radial;
  return {...person, x: person.x + Math.cos(angle) * radius, z: person.z + Math.sin(angle) * radius};
 });
}


// Normalize a resident's route collection before simulation. A resident with
// no reachable route stays at home; never pass the route record itself where
// an array of path cells is expected.
export function residentRouteChoices(routes, defaultRoute) {
 const validPath = value => Array.isArray(value) && value.length >= 2 &&
  value.every(point => Array.isArray(point) && point.length === 2 && valid(...point,0)) &&
  value.every((point,index) => index === 0 ||
   Math.abs(point[0]-value[index-1][0]) + Math.abs(point[1]-value[index-1][1]) === 1);
 // Prefer the generated alternatives, but do not let a malformed non-empty
 // collection suppress a valid default route during a transient rebuild.
 const choices = Array.isArray(routes) ? routes.filter(choice =>
  choice && validPath(choice.path)
 ) : [];
 if (choices.length) return choices;
 const fallbackPath = Array.isArray(defaultRoute) ? defaultRoute : defaultRoute?.path;
 if (!validPath(fallbackPath)) return [];
 return [{path:fallbackPath,facility:Array.isArray(defaultRoute) ? null : defaultRoute?.facility ?? null}];
}


// Keep seated residents anchored to the exact bench cell. The 3D ground
// callback uses that cell's surface height, so sitting models rest on the seat.
export function residentDisplayPosition(point, facility, sitting) {
 if (!Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)) return null;
 if (sitting && facility?.type === 'bench' && Array.isArray(facility.at) &&
     facility.at.length === 2 && facility.at.every(Number.isInteger)) {
  return {x:facility.at[0],z:facility.at[1]};
 }
 return {x:point[0],z:point[1]};
}


// Stable 4x4 carriage seating offsets shared by the top-down and 3D renderers.
// These are presentation offsets only; the passenger remains attached to the train timetable.
export function residentRailSeatOffset(index){
 if(!Number.isInteger(index)||index<0||index>=railCarriageCapacity)return null;
 return {x:((index%4)-1.5)*0.17,z:((Math.floor(index/4)%4)-1.5)*0.17};
}

// Rotate a local carriage seat into world coordinates using the train's yaw.
// Both renderers use this helper so passengers stay aligned when the train turns.
export function residentRailSeatPosition(index, heading=0){
 if(!Number.isInteger(index)||index<0||index>=railCarriageCapacity||!Number.isFinite(heading))return null;
 const seat=residentRailSeatOffset(index);
 if(!seat)return null;
 const cosine=Math.cos(heading),sine=Math.sin(heading);
 return {x:seat.x*cosine+seat.z*sine,z:-seat.x*sine+seat.z*cosine};
}

// Convert a train grid point into the exact world-space center of a passenger seat.
// Both renderers use this helper to avoid half-cell visual drift.
export function residentRailWorldPosition(point,index,heading=0){
 if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite))return null;
 const seat=residentRailSeatPosition(index,heading);
 if(!seat)return null;
 return {x:point[0]+.5+seat.x,z:point[1]+.5+seat.z};
}

// Shared 40-second timetable: dwell at A, travel A→B, dwell at B, return B→A.
function validSimpleRailPath(cells){
 return Array.isArray(cells)&&cells.length>=2&&
  cells.every(point=>Array.isArray(point)&&point.length===2&&valid(...point,0))&&
  cells.every((point,index)=>index===0||Math.abs(point[0]-cells[index-1][0])+Math.abs(point[1]-cells[index-1][1])===1)&&
  new Set(cells.map(pointId)).size===cells.length;
}
export function railTransitState(tracks,time){
 const validTrack=validSimpleRailPath(tracks);
 if(!validTrack || !Number.isFinite(time))return null;
 const phase=((time%40000)+40000)%40000;
 let route,progress,moving;
 if(phase<8000){route=tracks;progress=0;moving=false;}
 else if(phase<18000){route=tracks;progress=(phase-8000)/10000;moving=true;}
 else if(phase<26000){route=tracks;progress=1;moving=false;}
 else if(phase<36000){route=[...tracks].reverse();progress=(phase-26000)/10000;moving=true;}
 else {route=tracks;progress=0;moving=false;}
 const distance=(route.length-1)*progress,index=Math.min(route.length-2,Math.floor(distance));
 const a=route[index],b=route[index+1]||a,t=distance-index;
 return {point:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],heading:moving?Math.atan2(b[0]-a[0],b[1]-a[1]):0,moving,phase,route,distance};
}

// Sample a rail polyline by travelled world distance. This lets each carriage
// follow the same curved track instead of being placed on a straight tangent.
export function railPathPositionAtDistance(route,distance){
 if(!validSimpleRailPath(route)||!Number.isFinite(distance))return null;
 const lengths=[];let total=0;
 for(let i=1;i<route.length;i++){const d=Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]);lengths.push(d);total+=d;}
 const d=Math.max(0,Math.min(total,distance));let remaining=d;
 for(let i=0;i<lengths.length;i++){
  const a=route[i],b=route[i+1],len=lengths[i];
  if(remaining<=len||i===lengths.length-1){
   const t=len?remaining/len:0;
   return {point:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],heading:Math.atan2(b[0]-a[0],b[1]-a[1]),segment:i,distance:d};
  }
  remaining-=len;
 }
 return null;
}
export function residentRailCarriagePathPosition(route,headDistance,carriageIndex,spacing=1.15){
 if(!Number.isInteger(carriageIndex)||carriageIndex<0||carriageIndex>=railCarriageCount||!Number.isFinite(spacing)||spacing<=0)return null;
 const head=railPathPositionAtDistance(route,headDistance);
 if(!head)return null;
 const total=route.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-route[i][0],p[1]-route[i][1]),0);
 const sample=railPathPositionAtDistance(route,Math.max(0,Math.min(total,headDistance-carriageIndex*spacing)));
 return sample?{x:sample.point[0]+.5,z:sample.point[1]+.5,heading:sample.heading,carriageIndex,distance:sample.distance}:null;
}

export function residentRailConsistPathPosition(route,headDistance,index,spacing=1.15){
 const seat=residentRailConsistSeat(index);
 if(!seat)return null;
 const carriage=residentRailCarriagePathPosition(route,headDistance,seat.carriageIndex,spacing);
 if(!carriage)return null;
 const local=residentRailSeatPosition(seat.seatIndex,carriage.heading);
 if(!local)return null;
 return {x:carriage.x+local.x,z:carriage.z+local.z,heading:carriage.heading,
  carriageIndex:seat.carriageIndex,seatIndex:seat.seatIndex,distance:carriage.distance};
}

export const railCarriageCapacity=16;
// Keep a broader neighborhood population than the single-carriage passenger limit.
export const residentPopulationCapacity=32;
// A two-carriage consist carries the full supported 32-resident population.
export const railCarriageCount=2;
export const railTrainCapacity=railCarriageCapacity*railCarriageCount;
export function residentRailConsistSeat(index){
 if(!Number.isInteger(index)||index<0||index>=railTrainCapacity)return null;
 return {carriageIndex:Math.floor(index/railCarriageCapacity),seatIndex:index%railCarriageCapacity};
}
export function residentRailConsistBoardingOrder(populationCount,cycle=0){
 if(!Number.isInteger(populationCount)||populationCount<0||!Number.isInteger(cycle))return [];
 const count=Math.min(populationCount,residentPopulationCapacity);
 if(!count)return [];
 const start=(((cycle*railTrainCapacity)%count)+count)%count;
 return Array.from({length:count},(_,offset)=>(start+offset)%count).slice(0,railTrainCapacity);
}
export function residentRailCarriagePosition(point,carriageIndex,heading=0,spacing=1.15){
 if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)||!Number.isInteger(carriageIndex)||carriageIndex<0||carriageIndex>=railCarriageCount||!Number.isFinite(heading)||!Number.isFinite(spacing)||spacing<=0)return null;
 const offset=carriageIndex*spacing;
 return {x:point[0]+.5-Math.sin(heading)*offset,z:point[1]+.5-Math.cos(heading)*offset,carriageIndex};
}
export function residentRailConsistPosition(point,index,heading=0,spacing=1.15){
 const seat=residentRailConsistSeat(index);
 if(!seat)return null;
 const carriage=residentRailCarriagePosition(point,seat.carriageIndex,heading,spacing);
 const local=residentRailSeatPosition(seat.seatIndex,heading);
 if(!carriage||!local)return null;
 return {x:carriage.x+local.x,z:carriage.z+local.z,carriageIndex:seat.carriageIndex,seatIndex:seat.seatIndex};
}

// Rotate the single-carriage boarding window so every resident gets a turn.
// The returned order is presentation/runtime state only; it never touches saves.
export function residentRailBoardingOrder(populationCount, cycle=0){
 if(!Number.isInteger(populationCount)||populationCount<0||!Number.isInteger(cycle))return [];
 const count=Math.min(populationCount,residentPopulationCapacity);
 if(!count)return [];
 // Advance by a full carriage, not one resident. A one-person shift made
 // consecutive 32-resident trips overlap by 15 passengers despite the
 // caller advancing cycle once per 40-second timetable.
 const start=(((cycle*railCarriageCapacity)%count)+count)%count;
 return Array.from({length:count},(_,offset)=>(start+offset)%count).slice(0,railCarriageCapacity);
}
export function residentRailState(access,tracks,time,seatIndex=0){
 const validRailPath=validSimpleRailPath;
 if(!Number.isInteger(seatIndex)||seatIndex<0||seatIndex>=railTrainCapacity||!access||!validRailPath(access.toStart)||!validRailPath(access.fromEnd)||
    !validRailPath(tracks)||!Number.isFinite(time))return null;
 const samePoint=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 // The access paths must actually meet the two ends of this train route.
 if(!samePoint(access.toStart.at(-1),tracks[0])||
    !samePoint(access.fromEnd[0],tracks.at(-1)))return null;
 const phase=((time%40000)+40000)%40000;
 const walk=(cells,p)=>{const d=(cells.length-1)*p,i=Math.min(cells.length-2,Math.floor(d)),a=cells[i],b=cells[i+1]||a,t=d-i;return {x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,heading:residentHeading(a,b),moving:true,riding:false,activity:'walking'};};
 const rideAt=(route,distance,activity,moving)=>{const train=railTransitState(route,0),position=residentRailConsistPathPosition(route,distance,seatIndex);return train&&position?{x:position.x,z:position.z,heading:position.heading,moving,riding:true,seatIndex,carriageIndex:position.carriageIndex,localSeatIndex:position.seatIndex,seatPosition:{x:position.x,z:position.z},activity}:null;};
 const blend=(from,to,t)=>({x:from.x+(to.x-from.x)*t,z:from.z+(to.z-from.z)*t});
 // Smoothly move the resident from the platform access path into the assigned seat.
 if(phase<7300)return walk(access.toStart,phase/8000);
 if(phase<8000){const from=walk(access.toStart,7300/8000),to=rideAt(tracks,0,'boarding',false);if(!to)return null;const seat=blend(from,to,.0+(phase-7300)/700);return {...to,x:seat.x,z:seat.z,seatPosition:seat,activity:'boarding',moving:true};}
 if(phase<18000){const train=railTransitState(tracks,phase),position=train&&residentRailConsistPathPosition(train.route,train.distance,seatIndex);return position?{x:train.point[0],z:train.point[1],heading:position.heading,moving:train.moving,riding:true,seatIndex,carriageIndex:position.carriageIndex,localSeatIndex:position.seatIndex,seatPosition:{x:position.x,z:position.z},activity:'riding'}:null;}
 // Smoothly leave the carriage at the destination before walking home.
 if(phase<18700){const from=rideAt([...tracks].reverse(),0,'alighting',false),to=walk(access.fromEnd,0);if(!from)return null;const seat=blend(from,to,(phase-18000)/700);return {...from,x:seat.x,z:seat.z,seatPosition:seat,activity:'alighting',moving:true};}
 if(phase<26000)return walk(access.fromEnd,(phase-18700)/7300);
 // Keep the resident visible at home for the remainder of the timetable.
 // Previously null hid commuters from 26s until the next 40s cycle.
 const home=access.fromEnd.at(-1);
 return {x:home[0],z:home[1],heading:0,moving:false,riding:false,activity:'home'};
}
