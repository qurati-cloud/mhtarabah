import {visibleFloor} from './roof-visibility.mjs?v=329-city';
import * as THREE from '../runner/vendor/three.module.min.js';

export const stairwell={left:-10.02,right:-7.98,back:-14.40,front:-11.20};

export function slab(parent, box, y, height, color) {
  const {left,right,back,front}=stairwell;
  const piece=(x0,x1,z0,z1)=>box(parent,(x0+x1)/2,y,(z0+z1)/2,x1-x0,height,z1-z0,color);
  piece(-15.25,left,-15.53,-5.45);
  piece(right,-2.75,-15.53,-5.45);
  piece(left,right,-15.53,back);
  piece(left,right,front,-5.45);
}

export function stairPoint(item, progress) {
  const clamped=Math.max(0,Math.min(1,progress));
  const t=item.descending ? 1-clamped : clamped;
  const count=item.flight.count;
  const step=Math.min(count-1,Math.floor(t*count));
  const fraction=t*count-step;
  const rise=(step+Math.min(1,fraction*2.4))/count;
  const f=item.flight;
  return {x:f.x,z:THREE.MathUtils.lerp(f.start,f.end,t),y:f.base+rise*f.rise};
}

export function buildFloors(scene, {box, mark}) {
  const x=-9, z=-10.5, levels=[-2.8,0,2.8,5.6];
  const groups=levels.map(y=>{
    const group=new THREE.Group();
    group.position.y=y;
    scene.add(group);
    return group;
  });
  for (const floor of [0,2,3]) {
    const group=groups[floor];
    if(floor===0) box(group,x,-.12,z,12.45,.24,10.2,0xb4916a);
    else slab(group,box,-.12,.24,0xc5a982);
    const wallHeight=floor===3 ? .95 : 1.55;
    for (const side of [-1,1]) {
      box(group,x+side*6.12,wallHeight/2,z,.2,wallHeight,10,0xf1dcba);
      box(group,x,wallHeight/2,z+side*5,.2+12.17,wallHeight,.2,0xf1dcba);
    }
  }
  for(const [floor,color] of [[0,0x907051],[2,0x548d85],[3,0xbd7e5a]]) {
    const group=groups[floor];
    box(group,-12.7,.02,-10,3.4,.04,3.4,color);
    for(const x of [-13.6,-11.8]) {
      box(group,x,.35,-10,.86,.10,1.15,0xd4ad7d);
      box(group,x,.19,-10,.10,.34,.10,0x6f5240);
    }
    box(group,-12.7,.65,-11.7,2.7,.12,.80,0xb98956);
    for(let j=0;j<4;j++) {
      box(group,-14+j*.54,.91,-12,.38,.42,.44,[0xdba352,0x6fa697,0xca7866,0x6085a8][j]);
    }
  }
  const [basement,,upper,roof]=groups;
  for(const x of [-13.1,-11.45,-6.7]) {
    for(const y of [.25,.74,1.23]) box(basement,x,y,-15,1.45,.10,.48,0x937053);
    for(const dx of [-.64,.64]) box(basement,x+dx,.72,-15,.08,1.45,.43,0x5d594f);
    box(basement,x,.46,-14.95,.43,.26,.39,0xd5ab6d);
  }
  box(upper,-5.45,.74,-12.75,2.12,.13,.83,0xc19567);
  for(const x of [-6.34,-4.56]) box(upper,x,.37,-12.75,.12,.74,.69,0x785944);
  box(upper,-5.5,.84,-12.8,.53,.065,.34,0xf3dfb5);
  for(const x of [-6.40,-6.18,-5.96,-5.74])
    box(upper,x,1.09,-14.9,.16,.38,.20,x<-6.1?0xd18465:0x678f81);
  box(upper,-6.06,.85,-14.9,1.26,.13,.31,0xb88659);
  for(const x of [-14.35,-3.68]) for(const z of [-14.62,-6.37]) {
    box(roof,x,.23,z,.67,.46,.68,0xa4624c);
    const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.48,1),
      new THREE.MeshStandardMaterial({color:0x54865e}));
    shrub.position.set(x,.65,z);
    roof.add(shrub);
  }
  box(roof,-5.25,.58,-9.2,1.65,.13,.58,0xac754d);
  box(roof,-5.25,.87,-9.46,1.65,.55,.12,0xac754d);
  mark('bench',-5.25,-8.55,{floor:3,seatX:-5.25,seatZ:-9.18,seatY:6.31});
  // Two furnished children's bedrooms upstairs, separated by a clear central hall.
  const roomFurniture=[];
  function furnishRoom(cx,color,kind){
    box(upper,cx,.035,-7.8,3.5,.055,3.35,color);
    box(upper,cx,.32,-7.1,1.42,.44,2.05,0xa67f61);
    box(upper,cx,.57,-7.1,1.34,.18,1.96,0xffeee2);
    box(upper,cx,.69,-6.8,1.3,.12,1.30,color);
    box(upper,cx,.70,-7.91,.92,.12,.39,0xfff8eb);
    box(upper,cx,.68,-8.16,1.48,.94,.13,0x976e53);
    roomFurniture.push([cx,-7.1,1.48,2.15]);
    const side=cx<-9?-1:1;
    const deskX=cx+side*1.1;
    box(upper,deskX,.70,-9.25,.96,.12,.60,0xc39b71);
    for(const dx of [-.38,.38])box(upper,deskX+dx,.34,-9.25,.08,.66,.50,0x725d4e);
    box(upper,deskX,.79,-9.25,.32,.045,.24,0xf8e7b3);
    roomFurniture.push([deskX,-9.25,.96,.60]);
    const closetX=cx+side*1.18;
    box(upper,closetX,.95,-6.16,.78,1.90,.60,0xbd966c);
    box(upper,closetX,.98,-6.48,.05,.28,.04,0x594b42);
    roomFurniture.push([closetX,-6.16,.78,.60]);
    mark('sleep',cx-side*1.14,-7.1,{floor:2,seatX:cx,seatZ:-7.1,seatY:3.43,range:.9});
    mark('wardrobe',closetX,-6.94,{floor:2,life:true,range:.8});
    mark(kind,deskX,-8.65,{floor:2,life:true,range:.8});
    const wallX=cx-side*1.78;
    for(const [cz,d] of [[-6.25,1.3],[-9.95,1.1]]){box(upper,wallX,1.1,cz,.14,2.2,d,0xead9bb);roomFurniture.push([wallX,cz,.14,d]);}
  }
  furnishRoom(-12.25,0x668dbd,'familyReading');
  furnishRoom(-5.55,0xcf83b1,'familyTidy');
  const flights=[];
  for(let floor=0;floor<3;floor++) {
    const reverse=floor!==1;
    const {back,front}=stairwell;
    const f={x:reverse ? -9.52 : -8.48,start:reverse?back:front,
      end:reverse?front:back,base:levels[floor]+(floor===1?.095:0),
      rise:levels[floor+1]-levels[floor]+(floor===0?.095:floor===1?-.095:0),count:16};
    const group=new THREE.Group();
    scene.add(group);
    flights.push(group);
    for(let i=0;i<f.count;i++) {
      const length=Math.abs(f.end-f.start)/f.count;
      const z=THREE.MathUtils.lerp(f.start,f.end,(i+.5)/f.count);
      const y=f.base+(i+1)*f.rise/f.count;
      box(group,f.x,y-.105,z,.96,.21,length+.012,0xc19a73);
      box(group,f.x,y-.022,z,.98,.045,length+.025,0xe8c9a3);
      if(i%2===0) box(group,f.x+(reverse?-.46:.46),y+.40,z,.045,.81,.045,0x40514d);
    }
    const rail=box(group,f.x+(reverse?-.46:.46),f.base+f.rise/2+.84,(f.start+f.end)/2,
      .08,.075,Math.hypot(f.end-f.start,f.rise),0x705240);
    rail.rotation.x=-Math.atan2(f.rise,f.end-f.start);
    if(f.end<f.start) rail.rotation.x+=Math.PI;
    const approach=(z)=>z+(z===front?.46:-.46);
    mark('stairsUp',f.x,approach(f.start),{floor,next:floor+1,flight:f,descending:false,range:.92});
    mark('stairsDown',f.x,approach(f.end),{floor:floor+1,next:floor,flight:f,descending:true,range:.92});
  }
  const collisions={
    0:[[-12.7,-11.7,2.7,.8],...[-13.1,-11.45,-6.7].map(x=>[x,-15,1.45,.48])],
    2:[[-12.7,-11.7,2.7,.8],[-5.45,-12.75,2.12,.83],[-6.06,-14.9,1.26,.31],...roomFurniture],
    3:[[-5.25,-9.2,1.65,.68],...[-14.35,-3.68].flatMap(x=>[-14.62,-6.37].map(z=>[x,z,.67,.68]))]
  };
  for(const floor of [0,2,3]) {
    for(const x of [-13.6,-11.8]) (collisions[floor]??=[]).push([x,-10,.86,1.15]);
  }
  const {left,right,back,front}=stairwell;
  for(const floor of [2,3]) {
    const group=groups[floor];
    for(const x of [left,right]) {
      box(group,x,.88,(front+back)/2,.07,.075,front-back,0x705240);
      for(let z=back+.12;z<front;z+=.34) box(group,x,.43,z,.043,.86,.043,0x40514d);
    }
  }
  return {levels, groups, blocked(x,z,floor) {
    if(x>left-.18 && x<right+.18 && z>back+.09 && z<front-.09) return true;
    return (collisions[floor]??[]).some(([cx,cz,w,d])=>Math.abs(x-cx)<w/2+.24&&Math.abs(z-cz)<d/2+.24);
  }, update(floor,inside,transition) {
    for(const level of [0,2,3])groups[level].visible=visibleFloor(level,floor,inside,transition?.next);
    flights.forEach((group,i)=>group.visible=inside && (i===floor || i===floor-1 || i===transition?.next));
  }};
}
