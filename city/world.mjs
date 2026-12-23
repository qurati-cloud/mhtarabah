import {industryPlaces,industryPoints,shiftPoints} from './industry.mjs?v=360-rahhala';
import {animalPlaces,animalPoints} from './animals.mjs?v=364-rahhala';
import {animalModels} from './animals-world.mjs?v=370-rahhala';
import {sportDestinations,sportPoints} from './sport.mjs?v=352-rahhala';
import {sportModels} from './sport-world.mjs?v=370-rahhala';
import {stations,transportPoints} from './transport.mjs?v=351-rahhala';
import {transportModels} from './transport-world.mjs?v=370-rahhala';
import {seaSites,seaPoints} from './marine.mjs?v=370-rahhala';
import {marineModels} from './marine-world.mjs?v=370-rahhala';
import {natureAreas,naturePoints} from './nature.mjs?v=370-rahhala';
import {surfaceHeight,terrainBlocked,terrainVehicleBlocked,terrainSites,gradeBlocked} from './terrain.mjs?v=370-rahhala';
import {coreBounds,worldBounds,regions} from './atlas.mjs?v=347-rahhala';
import {createOuterWorld} from './outer-world.mjs?v=370-rahhala';
import {townPoints} from './towns.mjs?v=370-rahhala';
import {townLife} from './town-world.mjs?v=370-rahhala';
import {airports} from './aviation.mjs?v=351-rahhala';
import {buildProperty} from './property-world.mjs?v=339-city';
import {buildFarm} from './farm-world.mjs?v=370-rahhala';
import {rect,overlaps} from './vehicle-physics.mjs?v=325-city';
import {buildDistricts,cityRoads} from './districts.mjs?v=331-city';
import {roofVisible} from './roof-visibility.mjs?v=329-city';
import {loopRoute,routePose,trafficAdvance} from './traffic.mjs?v=331-city';
import {sweep} from './vehicle-physics.mjs?v=325-city';
import * as THREE from '../runner/vendor/three.module.min.js';
import {buildFloors} from './floors.mjs?v=335-city';
import {mountCityCharacter} from './character.mjs?v=335-city';
import {familyScale,homeStops,homeStep,classroomActive,upperHomeStops,stairLanding,familyStairPose,leafHits,doorSweepClear,floorRoute,activityStops,familyActivityOrder,activityPose} from './family.mjs?v=358-rahhala';
import {buildHouse} from './house.mjs?v=335-city';

const materials = new Map();
function material(color) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({color, roughness: .82}));
  return materials.get(color);
}

export function box(parent, x, y, z, w, h, d, color) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material(color));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function round(parent, geometry, x, y, z, color) {
  const mesh = new THREE.Mesh(geometry, material(color));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

export function createWorld(scene) {
  const blockers = [];
  const cameraWalls=[];
  const items = [];
  const interiors=[];
  const roomRoofs=[];
  const lamps=[];
  const classrooms=[];
  let supermarketWork=null;
  const bounds=worldBounds;
  const width=coreBounds.x*2, depth=coreBounds.z*2;
  const marine=marineModels(scene),transport=transportModels(scene),sports=sportModels(scene),animals=animalModels(),outerWorld=createOuterWorld(scene,marine,transport,sports,animals);
  const locations=[{title:'home',x:-9,z:-5.5},{title:'park',x:-11,z:12},{title:'airfield',x:19,z:-14},...regions,...terrainSites,...natureAreas,...seaSites,...stations,...sportDestinations,...animalPlaces,...industryPlaces];
  items.push(...naturePoints,...seaPoints,...transportPoints,...sportPoints,...animalPoints,...industryPoints,...shiftPoints,...townPoints);
  const towns=townLife(scene,cameraWalls);
  const mark = (kind, x, z, extra = {}) => items.push({kind, x, z, ...extra});
  const wall = (x, z, w, d, color, height = 2.65) => {
    const mesh = box(scene, x, height / 2, z, w, height, d, color);
    blockers.push({x,z,w,d});
    cameraWalls.push(mesh);
    return mesh;
  };

  for(const [x0,x1,z0,z1] of [[-coreBounds.x,-15.25,-coreBounds.z,coreBounds.z],[-2.75,coreBounds.x,-coreBounds.z,coreBounds.z],
    [-15.25,-2.75,-coreBounds.z,-15.53],[-15.25,-2.75,-5.45,coreBounds.z]]) {
    box(scene,(x0+x1)/2,-.17,(z0+z1)/2,x1-x0,.24,z1-z0,0x9cba71);
  }
  for(const x of cityRoads.vertical) {
    box(scene,x,-.035,0,5.4,.07,depth,0x56626b);
    for(const side of [-3.2,3.2]) box(scene,x+side,.015,0,.9,.07,depth,0xe8d6ac);
    for(let z=-126;z<=126;z+=8) if(!cityRoads.horizontal.some(road=>Math.abs(z-road)<4))
      box(scene,x,.013,z,.10,.025,1.7,0xffe4a4);
  }
  for(const z of cityRoads.horizontal) {
    box(scene,0,-.034,z,width,.07,4.8,0x56626b);
    for(const side of [-3.1,3.1]) box(scene,0,.016,z+side,width,.07,.9,0xe8d6ac);
    for(let x=-140;x<=140;x+=8) if(!cityRoads.vertical.some(road=>Math.abs(x-road)<4))
      box(scene,x,.013,z,1.7,.025,.10,0xffe4a4);
  }

  function block(x,z,w,d) {
    const bounds={x,z,w,d,open:false};
    blockers.push(bounds);
    return bounds;
  }
  function door(x,z,width,color,title,rotation=0,swing=-1) {
    const pivot = new THREE.Group();
    const half = width / 2;
    pivot.position.set(x - Math.cos(rotation)*half, 0, z + Math.sin(rotation)*half);
    pivot.rotation.y = rotation;
    scene.add(pivot);
    cameraWalls.push(box(pivot,half,1.11,0,width-.07,2.22,.15,color));
    box(pivot,half,1.43,.081,width-.33,.84,.018,color);
    round(pivot,new THREE.SphereGeometry(.069,10,8),width-.25,1.04,.123,0xffd16b);
    const bounds = rotation ? block(x,z,.20,width) : block(x,z,width,.20);
    bounds.leaf={pivot,width};
    mark('door',x,z,{pivot,door:bounds,title,width,closedAngle:rotation,openAngle:rotation+Math.PI*.48*swing});
  }

  // Permanent architectural roofs are separate from the playable interior.
  // Only the roof of the occupied building is cut away; unrelated roofs never change.
  function buildingRoof(parent,x,z,y,width,depth,color,style='flat') {
    const roof=new THREE.Group();roof.position.set(x,y,z);parent.add(roof);
    const light=new THREE.Color(color).lerp(new THREE.Color(0xffffff),.18).getHex();
    const dark=new THREE.Color(color).multiplyScalar(.75).getHex();
    const W=width+.48,D=depth+.48;
    box(roof,0,.10,0,W,.20,D,dark);
    box(roof,0,.23,0,W+.12,.10,D+.12,light);
    if(style==='gable'){
      const rise=Math.min(1.18,D*.22),half=D/2,angle=Math.atan2(rise,half),length=Math.hypot(half,rise);
      for(const side of [-1,1]){
        const panel=box(roof,0,.29+rise/2,side*half/2,W+.10,.13,length+.14,color);
        panel.rotation.x=side*angle;
        for(let i=1;i<=4;i++){
          const z=side*half*i/5;
          const rib=box(roof,0,.38+rise*(1-i/5),z,W+.13,.055,.065,light);
          rib.rotation.x=side*angle;
        }
      }
      box(roof,0,.36+rise,0,W+.22,.13,.18,dark);
      // Closed triangular ends rather than an open gap under the two panels.
      const profile=new THREE.Shape();profile.moveTo(-half,.29);profile.lineTo(half,.29);profile.lineTo(0,.29+rise);profile.closePath();
      const geo=new THREE.ShapeGeometry(profile);
      for(const side of [-1,1]){
        const end=new THREE.Mesh(geo,material(color));end.rotation.y=side*Math.PI/2;
        end.position.x=side*(W/2-.06);roof.add(end);
      }
    } else if(style==='awning'){
      for(const dx of [-1,1])box(roof,dx*(W/2-.10),.33,0,.15,.18,D,dark);
      box(roof,0,.34,D/2-.07,W,.15,.18,light);
    } else {
      for(const side of [-1,1]){
        box(roof,side*(W/2-.12),.43,0,.20,.32,D,light);
        box(roof,0,.43,side*(D/2-.12),W-.40,.32,.20,light);
      }
      if(style==='commercial'){
        for(const dx of [-.8,.8]){
          box(roof,dx,.47,-D*.22,.92,.40,.70,dark);
          box(roof,dx,.69,-D*.22,.98,.07,.76,light);
          for(const offset of [-.27,0,.27])box(roof,dx+offset,.55,-D*.22+.36,.045,.19,.025,light);
        }
      }
    }
    return roof;
  }

  function room(x, z, color, doorColor, title) {
    const front = z + 3.5;
    locations.push({title,x,z:front});
    box(scene, x, .015, z, 9, .08, 7.4, 0xe9cfa0);
    const occluders=[
      wall(x,z-3.5,9,.26,color),
      wall(x-4.4,z,.26,7,color),
      wall(x+4.4,z,.26,7,color),
      wall(x-2.83,front,3.15,.24,color),
      wall(x+2.83,front,3.15,.24,color),
      box(scene,x,2.76,front,8.9,.32,.42,doorColor),
      box(scene,x,2.41,front,2.51,.38,.24,color)
    ];
    const roofColor={mosque:0x347c75,school:0xb47b4e,schoolAdult:0x8b775c,bakery:0x9d5e48,bookshop:0x668c80,supermarket:0x547d72,clinic:0x809fa1,pharmacy:0x719984,clothing:0xa47960,shop:0x9d6853}[title]??doorColor;
    const style=['bakery','bookshop','shop'].includes(title)?'gable':title==='mosque'?'flat':'commercial';
    const roof=buildingRoof(scene,x,z,2.93,9,7.3,roofColor,style);
    cameraWalls.push(...occluders.slice(-2));
    const light=box(scene,x,2.67,z,.92,.09,.32,0xffe1a0);
    light.material=light.material.clone();lamps.push(light.material);
    const interior={x,z,width:8.8,depth:7,occluders,roof,title};
    interiors.push(interior);roomRoofs.push(interior);
    door(x,front,2.35,doorColor,title);
    return interior;
  }

  const house = new THREE.Group();
  const firstHouseObject=scene.children.length;
  buildHouse(scene,{box,round,wall,block,mark,door});
  house.add(...scene.children.slice(firstHouseObject));
  scene.add(house);
  const floors=buildFloors(scene,{box,mark});
  const facade=new THREE.Group();
  scene.add(facade);
  const stone=0xd9bd92, trim=0xeed5af, wood=0x436962;
  for(const y of [0,2.8]) {
    for(const x of [-13.9,-11.32,-6.68,-4.1]) {
      box(facade,x,y+1.37,-5.42,2.62,2.74,.18,stone);
      box(facade,x,y+1.51,-5.28,1.37,1.58,.09,trim);
      box(facade,x,y+1.53,-5.22,1.10,1.35,.045,0x627e87);
      for(const dx of [-.61,.61]) box(facade,x+dx,y+1.53,-5.18,.08,1.45,.072,wood);
      box(facade,x,y+1.51,-5.16,1.08,.048,.08,wood);
      box(facade,x,y+.75,-5.15,1.48,.11,.30,trim);
    }
    for(const x of [-15.16,-2.84]) box(facade,x,y+1.37,-10.48,.18,2.74,10.1,stone);
    box(facade,-9,y+1.37,-15.5,12.45,2.74,.17,stone);
  }
  box(facade,-9,3.99,-5.42,2.1,2.42,.17,stone);
  box(facade,-9,4.18,-5.31,1.37,1.56,.12,trim);
  box(facade,-9,4.16,-5.23,1.09,1.28,.06,0x687f83);
  const arch=round(facade,new THREE.TorusGeometry(.97,.105,10,32,Math.PI),-9,2.04,-5.24,trim);
  arch.scale.y=.55;
  box(facade,-9,2.48,-5.45,2.72,.30,.35,trim);
  box(facade,-9,2.85,-5.27,12.66,.19,.48,trim);
  box(facade,-9,5.58,-5.27,12.66,.20,.48,trim);
  box(facade,-9,2.63,-4.98,2.83,.15,1.22,0x886850);
  for(let x=-10.32;x<=-7.68;x+=.19) box(facade,x,3.12,-4.41,.035,.80,.04,wood);
  box(facade,-9,3.53,-4.41,2.82,.07,.075,wood);
  // Rooftop terrace stair shelter is part of the roof, not the disappearing facade.
  const terrace=buildingRoof(floors.groups[3],-9,-12.8,1.62,2.35,3.64,0xbe805f,'awning');
  for(const x of [-10.13,-7.87])for(const z of [-14.42,-11.18])box(floors.groups[3],x,.81,z,.13,1.62,.13,stone);
  for(const x of [-10.71,-7.29]) {
    box(facade,x,.12,-4.85,.54,.34,.61,0xa4644e);
    round(facade,new THREE.IcosahedronGeometry(.36,1),x,.48,-4.85,0x538c58);
  }
  for(const y of [.39,2.46,3.1,5.11]) for(const x of [-12.67,-5.33])
    box(facade,x,y,-5.18,4.82,.025,.015,0xbaa17d);
  room(9, -9, 0xe4ae80, 0x814542, 'shop');
  const mosque=room(9, 13, 0xffeed0, 0x347c75, 'mosque');
  round(mosque.roof,new THREE.CylinderGeometry(1.28,1.40,.28,24),0,.46,-.2,0xe9d9ae);
  round(mosque.roof,new THREE.SphereGeometry(1.35,24,16,0,Math.PI*2,0,Math.PI/2),
    0,.59,-.2,0x489a82);
  round(mosque.roof,new THREE.CylinderGeometry(.055,.08,.25,10),0,2.02,-.2,0xd9b568);
  round(scene, new THREE.CylinderGeometry(.44, .51, 4.9, 12), 13.2, 2.45, 9.6, 0xeee1bc);
  round(scene, new THREE.ConeGeometry(.55, 1.1, 12), 13.2, 5.27, 9.6, 0x347c75);

  const shopDisplays=[
    {x:9,z:-10.35, product:'fruit', service:'grocer', vendorName:'grocer',color:0xc85644},
    {x:-20,z:7, product:'bread', service:'bakery',vendorName:'baker',color:0xd59648},
    {x:20,z:10, product:'book', service:'bookshop',vendorName:'librarian',color:0x528a87}
  ];
  room(-20,8.35,0xeac594,0x865a3e,'bakery');
  room(20,11.35,0xd6c896,0x43736b,'bookshop');
  for (const {x,z,product,color,service,vendorName} of shopDisplays) {
    const vendor=mountCityCharacter(scene,vendorName);
    vendor.avatar.position.set(x+2,.04,z-1);
    vendor.avatar.scale.setScalar(1.19);
    mark(service,x+2,z+.59,{range:1.3,life:true});
    box(scene,x+2,.49,z-.36,1.8,.98,.63,0xa2714c);
    box(scene,x+2,1.01,z-.36,1.88,.09,.70,0xc69c75);
    block(x+2,z-.36,1.88,.70);
    block(x+2,z-1,.64,.48);
    for(const [kind,dx,y] of [['shelfHigh',-2,1.78],['shelfMiddle',0,1.13],['shelfLow',-1,.48]]) {
      const px=x+dx;
      box(scene,px,y-.16,z,1.08,.12,.62,0x81583e);
      box(scene,px,(y-.16)/2,z-.27,.96,y-.16,.08,0x866247);
      for(const side of [-1,1]) box(scene,px+side*.49,(y-.16)/2,z,.065,y-.16,.59,0xa87c54);
      block(px,z,1.08,.62);
      const prop=new THREE.Group();
      prop.position.set(px,y,z+.16);
      scene.add(prop);
      if(product==='fruit') {
        round(prop,new THREE.SphereGeometry(.13,14,10),0,0,0,color);
        box(prop,0,.137,0,.027,.085,.027,0x72552e);
      } else if(product==='bread') {
        const loaf=round(prop,new THREE.CapsuleGeometry(.1,.23,5,12),0,0,0,color);
        loaf.rotation.z=Math.PI/2;
        for(const offset of [-.11,0,.11]) box(prop,offset,.08,0,.025,.018,.10,0xffd794);
      } else {
        box(prop,0,.07,0,.29,.20,.15,color);
        box(prop,0,.072,.078,.25,.14,.014,0xffebc8);
      }
      mark(kind,px,z+.78,{prop,product,range:1.05});
    }
  }

  for(const place of [
    {kind:'supermarket',service:'grocer',x:32,z:-11,color:0x77a58a,person:'grocer'},
    {kind:'clothing',service:'clothing',x:17,z:-29,color:0xcba685,person:'librarian'},
    {kind:'school',service:'teach',group:'young',x:-27,z:-16,color:0xe6cb91,person:'teacher'},
    {kind:'schoolAdult',service:'teach',group:'adult',x:-37,z:-16,color:0xd2be97,person:'teacher'},
    {kind:'clinic',service:'clinic',x:-23,z:-30,color:0xa5c1bb,person:'teacher'},
    {kind:'pharmacy',service:'pharmacy',x:-12,z:-29,color:0x9fb987,person:'pharmacist'}
  ]) {
    const {x,z,kind,service,color,person,group}=place;
    room(x,z,color,0x426c64,kind);
    box(scene,x+2,.53,z-.72,2.1,1.06,.70,0xad8964);
    block(x+2,z-.72,2.1,.70);
    const clerk=mountCityCharacter(scene,person);
    clerk.avatar.position.set(x+2,.055,z-1.45);
    clerk.avatar.scale.setScalar(1.18);
    block(x+2,z-1.45,.62,.52);
    mark(kind==='supermarket'?'checkoutCart':service,x+2,z+.15,{range:1.42,life:true,group});
    if(kind==='supermarket') {
      mark('takeCart',x+2.8,z+2.55,{range:1.12,life:true});
      const racks=[];
      for(const [key,dx,dz,color] of [['apples',-3,-.5,0xb95346],['rice',-1.25,-.5,0xe1c999],['milk',-3,1.05,0xe4eef1],['soap',-1.25,1.05,0x79aeb1]]) {
        mark('cart-'+key,x+dx,z+dz,{range:.72,life:true});
        mark('jobPoint',x+dx,z+dz,{range:.86,life:true,jobPoint:key});
        const row=[];
        for(const y of [.45,.88,1.30]) {
          box(scene,x+dx,y,z+dz-.65,1.15,.09,.40,0xae8b61);
          for(let n=0;n<4;n++)row.push(box(scene,x+dx-.42+n*.28,y+.16,z+dz-.65,.19,.23,.21,color));
        }
        for(const side of [-1,1])box(scene,x+dx+side*.55,.9,z+dz-.65,.07,1.8,.42,0x798a7a);
        if(key==='milk'){box(scene,x+dx,1.67,z+dz-.65,1.23,.12,.48,0xc7d6d7);for(const side of [-1,1])box(scene,x+dx+side*.61,.85,z+dz-.65,.07,1.65,.52,0xc7d6d7);}
        block(x+dx,z+dz-.65,1.15,.4);racks.push({key,row});
      }
      box(scene,x+3.25,.32,z+1.1,.80,.64,.7,0xbc946b);
      for(const dx of [-.25,0,.25])box(scene,x+3.25+dx,.68,z+1.1,.17,.23,.22,0xe1c999);
      block(x+3.25,z+1.1,.80,.70);
      mark('jobPoint',x+2.25,z+1.15,{life:true,range:.85,jobPoint:'pickup'});
      mark('jobPoint',x+2,z+.15,{life:true,range:1.2,jobPoint:'cashDesk'});
      mark('jobDesk',x+.15,z+2.45,{life:true,range:1.15,jobKind:'stock'});
      const customers=['father','mother','youngMan'].map((name,i)=>{
        const c=mountCityCharacter(scene,name);c.avatar.scale.setScalar(.83);c.avatar.position.set(x+1.2-i*.45,.05,z+1.3+i*.48);return c;
      });
      supermarketWork={update(job,time,near,sales=0){
        for(const c of customers)c.avatar.visible=near;
        if(!near)return;
        customers.forEach((c,i)=>{const slot=(i+sales)%customers.length;const a=c.avatar;const tx=x+1.65-slot*.65,tz=z+.92+slot*.72;a.position.x+=(tx-a.position.x)*.10;a.position.z+=(tz-a.position.z)*.10;a.rotation.y=Math.PI+Math.sin(time*.8+i)*.10;c.head.rotation.y=Math.sin(time+i)*.12;c.arms[1].rotation.x=job?.kind==='cash'&&slot===0?-.55:-.12;});
        for(const r of racks){const remaining=job?.kind==='stock'?job.steps.slice(job.index).filter(s=>s===r.key).length:0;r.row.forEach((m,i)=>m.visible=i<Math.max(4,r.row.length-remaining*3));}
      }};

    }
    if(group) {
      box(scene,x-1.7,1.56,z-3.30,3.9,1.27,.12,0x466759);
      const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=320;
      const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);
      texture.colorSpace=THREE.SRGBColorSpace;
      const board=new THREE.Mesh(new THREE.PlaneGeometry(3.7,1.12),new THREE.MeshBasicMaterial({map:texture}));
      board.position.set(x-1.7,1.56,z-3.22);scene.add(board);
      const students=[];
      for(const dz of [-.6,1.16]) for(const dx of [-3.1,-1.65,.05]) {
        box(scene,x+dx,.63,z+dz,.96,.13,.61,0xba966a);
        box(scene,x+dx,.32,z+dz,.13,.66,.39,0x667a71);
        block(x+dx,z+dz,.96,.61);
        box(scene,x+dx,.35,z+dz+.65,.53,.11,.49,0x667a71);
        box(scene,x+dx,.61,z+dz+.87,.53,.48,.09,0x667a71);
        block(x+dx,z+dz+.65,.53,.53);
        const student=mountCityCharacter(scene,['mohammad','habiba','grocer','librarian','baker','pharmacist'][students.length]);
        student.avatar.position.set(x+dx,.45,z+dz+.63);
        student.avatar.rotation.y=Math.PI;
        student.seat(true);student.avatar.scale.setScalar(.75);
        students.push(student);
      }
      const playerChair={x:x-.7,z:z-2.40,y:.47,angle:0};
      for(const [cx,cz,angle] of [[playerChair.x,playerChair.z,0],[x+2,z-1.45,-Math.PI/2]]){
        const chair=new THREE.Group();chair.position.set(cx,0,cz);chair.rotation.y=angle;scene.add(chair);
        box(chair,0,.41,0,.65,.12,.58,0x85674b);box(chair,0,.73,-.26,.65,.55,.10,0x85674b);
        for(const dx of [-.24,.24])for(const dz of [-.20,.20])box(chair,dx,.19,dz,.075,.38,.075,0x63766c);
      }
      block(playerChair.x,playerChair.z,.65,.58);
      // The teacher activity is reached from the clear space in front of the board.
      const teacherMark=items.find(i=>i.kind==='teach'&&i.group===group);
      teacherMark.x=x-.7;teacherMark.z=z-1.73;teacherMark.range=1.35;teacherMark.teachingChair=playerChair;
      let last=null;
      classrooms.push({group,update(session,time,settings,player,floor){
        if(!classroomActive(session,group,player,floor))session=null;
        clerk.crouch(0);clerk.seat(Boolean(session));clerk.avatar.position.y=session ? .48 : .055;
        clerk.avatar.rotation.y=session?-Math.PI/2:0;
        clerk.head.rotation.y=session?Math.sin(time*.8)*.07:0;
        for(let i=0;i<2;i++){clerk.arms[i].rotation.x=session?-.27:-.08;clerk.elbows[i].rotation.x=session?-.45:-.08;if(!session){clerk.feet[i].position.y=.12;clerk.feet[i].position.z=0;}}
        const phrase=session?.phrase??'';
        if(phrase!==last){
          ctx.fillStyle='#244d42';ctx.fillRect(0,0,1024,320);
          ctx.fillStyle='#fff3cb';ctx.font='bold 54px Tahoma, Arial';ctx.textAlign='center';ctx.direction='rtl';
          const lines=[];let line='';
          for(const word of phrase.split(/\s+/)){if(line&&ctx.measureText(line+' '+word).width>940){lines.push(line);line=word;}else line+=(line?' ':'')+word;}
          if(line)lines.push(line);
          const step=Math.min(64,250/Math.max(1,lines.length));ctx.font='bold '+Math.min(54,step*.85)+'px Tahoma, Arial';
          lines.forEach((l,i)=>ctx.fillText(l,512,160+(i-(lines.length-1)/2)*step,950));
          texture.needsUpdate=true;last=phrase;
        }
        students.forEach((s,i)=>{
          s.avatar.visible=i<settings.students;
          s.avatar.scale.setScalar(group==='adult'?1:.73);
          s.head.rotation.y=session?Math.sin(time*1.5+i)*.09:0;
          s.head.rotation.x=session?.stage===1?Math.sin(time*3+i)*.12:0;
          const responding=session?.stage===2&&i===Math.floor(time/2)%Math.max(1,settings.students);
          s.arms[1].rotation.x=responding?-2.3:session?.stage===1?-.55-Math.sin(time*3+i)*.2:-.18;
          s.elbows[1].rotation.x=responding?-.25:-.08;
        });
      }});
    } else if(kind!=='supermarket') {
      for(const dx of [-3,-1.25]) {
        block(x+dx,z-1.2,1.22,.61);
        for(const y of [.41,1,1.6]) {
          box(scene,x+dx,y,z-1.2,1.22,.09,.61,0xae8b61);
          for(let i=0;i<5;i++) {
            box(scene,x+dx-.46+i*.23,y+.16,z-1.14,.15,.23,.23,
              [0xe9c866,0x6f9fac,0xb66b65,0xf0e1bb,0x93b681][i]);
          }
        }
        for(const dx2 of [-.57,.57]) box(scene,x+dx+dx2,.87,z-1.42,.06,1.73,.08,0x776957);
      }
      if(kind==='clothing') for(const i of [-1,0,1])
        box(scene,x-2+i*.5,1.24,z+1.25,.34,.73,.09,[0x467782,0xa76b66,0xad8963][i+1]);
    }
  }
  mark('homeLife',-9,-7.3,{life:true,range:.95});
  const homeDoors=items.filter(i=>i.kind==='door'&&['bedroom','bathroom'].includes(i.title)&&Math.abs(i.x+9)<2&&Math.abs(i.z+11.41)<.3);
  const homeStairs=items.filter(i=>i.flight&&['stairsUp','stairsDown'].includes(i.kind)&&Math.abs(i.x+9)<2);
  const autoDoors=new Map();
  const householdBlocked=(x,z,floor=1,planning=false)=>x<-14.6||x>-3.4||z<-15||z>-6.05||floors.blocked(x,z,floor)||(floor===1&&blockers.some(b=>{
    if(!b.leaf)return Math.abs(x-b.x)<b.w/2+.27&&Math.abs(z-b.z)<b.d/2+.27;
    const d=homeDoors.find(i=>i.door===b);
    return leafHits(b.leaf,x,z,planning&&d?d.openAngle:b.leaf.pivot.rotation.y,.32);
  }));
  const family=[
    {id:'father',x:-12,z:-7.25,kind:'familyHelp'},
    {id:'mohammad',x:-6.4,z:-6.7,kind:'familyTable'},
    {id:'habiba',x:-11.5,z:-8.5,kind:'familyReading'},
    {id:'youngMan',x:-7.35,z:-9.7,kind:'familyTidy'},
    {id:'youngWoman',x:-9,z:-9.7,kind:'familyHome'},
    {id:'mother',x:-9,z:-7.5,kind:'mother'}
  ].map((spec,i)=>{
    const model=mountCityCharacter(scene,spec.id);model.avatar.position.set(spec.x,.095,spec.z);model.avatar.scale.setScalar(familyScale[spec.id]);
    const point={...spec,model,path:[],stop:null,goal:null,stair:null,climb:null,floor:1,wait:i*1.1,step:0,stuck:0,index:i,escorting:false};
    mark(spec.kind,spec.x,spec.z,{life:true,range:1.25,familyMember:spec.id});point.action=items.at(-1);return point;
  });
  const mother=family.find(p=>p.id==='mother').model;
  const activityHand=new THREE.Vector3();
  for(const p of family){
    const root=new THREE.Group();scene.add(root);root.visible=false;
    const book=new THREE.Group(),spoon=new THREE.Group(),plate=new THREE.Group(),cloth=new THREE.Group();root.add(book,spoon,plate,cloth);
    box(book,-.095,0,0,.19,.025,.25,0xf1e3bd);box(book,.095,0,0,.19,.025,.25,0xf1e3bd);box(book,0,-.025,0,.4,.025,.27,0x406b79);
    for(const side of [-1,1])for(let i=0;i<4;i++)box(book,side*.095,.014,-.07+i*.045,.13,.002,.008,0xa19a83);
    box(spoon,0,0,.13,.045,.035,.30,0x9d7954);round(spoon,new THREE.SphereGeometry(.065,8,6),0,0,.30,0xae8762).scale.set(.8,.35,1.3);
    round(plate,new THREE.CylinderGeometry(.15,.135,.035,16),0,0,0,0xf4ead7);
    box(cloth,0,0,0,.18,.045,.17,0x7aa8a6);
    p.props={root,book,spoon,plate,cloth};p.previousActivity=null;p.activityTime=0;
  }
  function displayActivity(p,kind,dt){
    const model=p.model,a=model.avatar,props=p.props;
    if(!kind){props.root.visible=false;p.action.activity=null;p.activityTime=0;return;}
    p.action.activity=kind;p.activityTime+=dt;
    const pose=activityPose(kind,p.activityTime);
    a.rotation.y=p.stop.angle??0;
    if(!p.stop.seat)model.crouch(pose.bend);
    model.arms[0].rotation.x=pose.left;model.arms[1].rotation.x=pose.right;
    model.elbows[0].rotation.x=pose.elbow;model.elbows[1].rotation.x=pose.elbow;
    model.head.rotation.x=pose.head;
    props.root.visible=a.visible&&Boolean(pose.prop);
    if(props.root.visible){for(const name of ['book','spoon','plate','cloth'])props[name].visible=name===pose.prop;model.hand(activityHand);props.root.position.copy(activityHand);props.root.rotation.set(0,a.rotation.y,0);}
  }
  const height=f=>floors.levels[f]+(f===1?.095:0);
  function walkPose(p,moving,dt){
    const model=p.model;if(moving)p.step+=dt*8;model.crouch(0);model.seat(false);
    for(let i=0;i<2;i++){const s=moving?Math.sin(p.step+i*Math.PI):0;model.feet[i].position.set(i===0?-.12:.12,.12+Math.max(0,s)*.08,s*.15);model.arms[i].rotation.x=s*.35;}
  }
  function manualHomeDoor(item){autoDoors.delete(item);item.familyManualUntil=Infinity;}
  function releaseHomeDoor(item,time){item.familyManualUntil=time+8;}
  function updateFamily(minute,time,selected,dt,player,floor,careStage,mounted,settings,playerAnimation){
    const near=Math.hypot(player.x+9,player.z+10)<40;
    const people=family.filter(p=>p.floor===1&&!p.climb&&p.id!==selected).map(p=>p.model.avatar.position);if(floor===1)people.push(player);
    if(near)for(const d of homeDoors){
      if(playerAnimation?.item===d||time<(d.familyManualUntil??0))continue;
      const angle=d.pivot.rotation.y,record=autoDoors.get(d);
      const approach=family.some(p=>p.id!==selected&&p.floor===1&&p.path.length&&Math.hypot(p.model.avatar.position.x-d.x,p.model.avatar.position.z-d.z)<1.7&&p.path.slice(0,10).some(q=>Math.hypot(q.x-d.x,q.z-d.z)<.65));
      if(approach&&!record&&!d.door.open&&doorSweepClear(d,angle,d.openAngle,people))autoDoors.set(d,{last:time,open:true});
      const a=autoDoors.get(d);if(!a)continue;
      if(approach){a.last=time;a.open=true;}
      const nearby=people.some(p=>Math.hypot(p.x-d.x,p.z-d.z)<1.8);
      if(!nearby&&time-a.last>settings.doorWait)a.open=false;
      const target=a.open?d.openAngle:d.closedAngle;
      const next=angle+Math.sign(target-angle)*Math.min(Math.abs(target-angle),dt*2.5);
      if(doorSweepClear(d,angle,next,people))d.pivot.rotation.y=next;
      if(Math.abs(d.pivot.rotation.y-target)<.001){d.door.open=a.open;if(!a.open)autoDoors.delete(d);}
    }
    for(const p of family){
      const model=p.model,a=model.avatar,escort=p.id==='mother'&&careStage===1,active=p.id!==selected||escort;
      a.visible=active&&(escort?floor!==0:p.climb?(floor===p.floor||floor===p.climb.item.next):floor===p.floor);
      p.action.hidden=!a.visible||escort||Boolean(p.climb);p.action.floor=p.floor;
      if(!a.visible||escort||p.climb||p.path.length||!active){p.props.root.visible=false;p.action.activity=null;p.activityTime=0;model.head.rotation.x=0;}
      if(escort){if(!p.escorting&&p.stop?.seat&&!p.path.length)a.position.set(p.stop.x,.095,p.stop.z);p.escorting=true;p.path=[];p.stop=p.goal=p.stair=p.climb=null;model.crouch(0);model.seat(false);a.position.y=.095;for(const foot of model.feet)foot.position.y=.12;continue;}
      if(p.escorting){p.escorting=false;p.floor=1;a.position.set(p.x,.095,p.z);p.wait=1;}
      if(!near){p.props.root.visible=false;continue;}
      // Finish a started stair traversal even if the player switches to that family member.
      if(p.climb){
        const q=p.climb;q.t=Math.min(1,q.t+dt/settings.stairSeconds);const pose=familyStairPose(q.item,q.t);
        a.position.set(pose.x,pose.y,pose.z);a.rotation.y=stairLanding(q.item).z>q.item.z?0:Math.PI;walkPose(p,true,dt);
        if(q.t===1){p.floor=q.item.next;const end=stairLanding(q.item);a.position.set(end.x,height(p.floor),end.z);p.climb=null;p.stair=null;p.wait=0;}
        continue;
      }
      if(!active)continue;
      const others=family.filter(q=>q!==p&&q.id!==selected&&!q.escorting&&!q.climb&&q.floor===p.floor).map(q=>q.model.avatar.position);if(floor===p.floor)others.push(player);
      if(p.stop?.seat&&mounted?.kind==='bench'&&floor===p.floor&&Math.hypot(mounted.seatX-p.stop.seat.x,mounted.seatZ-p.stop.seat.z)<.7){if(!p.path.length)a.position.set(p.stop.x,height(p.floor),p.stop.z);p.stop=p.goal=p.stair=null;p.path=[];p.wait=0;}
      if(p.path.length){
        const next=homeStep(a.position,p.path[0],dt,settings.speed,(x,z)=>householdBlocked(x,z,p.floor),others);
        if(next.moved){a.position.x=next.x;a.position.z=next.z;a.rotation.y=next.angle;p.stuck=0;}else if(!next.arrived)p.stuck+=dt;
        walkPose(p,next.moved,dt);a.position.y=height(p.floor);
        if(next.arrived)p.path.shift();
        if(p.stuck>4){p.path=[];p.stop=p.goal=p.stair=null;p.wait=1;p.stuck=0;}
        else if(!p.path.length&&!p.stair){p.stop=p.goal;p.goal=null;p.wait=(p.stop?.activity?settings.activitySeconds:settings.wait)*(.75+(p.index%3)*.17);}
      }else if(p.stair){
        const item=p.stair,landing=stairLanding(item);
        const busy=family.some(q=>q!==p&&q.climb&&q.climb.item.flight===item.flight)||playerAnimation?.item?.flight===item.flight||others.some(q=>Math.hypot(q.x-item.x,q.z-item.z)<.65)||family.some(q=>q!==p&&q.floor===item.next&&Math.hypot(q.model.avatar.position.x-landing.x,q.model.avatar.position.z-landing.z)<.65)||(floor===item.next&&Math.hypot(player.x-landing.x,player.z-landing.z)<.65);
        if(!busy){p.climb={item,t:0};p.stuck=0;}
        else if((p.stuck+=dt)>5){p.goal=p.stair=null;p.wait=2;p.stuck=0;}
      }else{
        p.wait-=dt;const seat=p.stop?.seat;
        if(seat&&p.wait>0){a.position.set(seat.x,seat.y,seat.z);a.rotation.y=0;model.crouch(0);model.seat(true);}
        else{if(seat)a.position.set(p.stop.x,height(p.floor),p.stop.z);if(p.wait<=0){if(p.stop?.activity)p.previousActivity=p.stop.activity;p.stop=null;}walkPose(p,false,dt);model.arms[0].rotation.x=Math.sin(time*.9+p.index)*.12;}
        displayActivity(p,p.wait>0?p.stop?.activity:null,dt);
        if(p.wait<=0){
          const routine=familyActivityOrder(p.id,minute,p.index+Math.floor(time/12),p.previousActivity);
          const candidates=[...routine,...(p.id==='mother'?homeStops:[...homeStops,...upperHomeStops])];
          const choices=candidates.filter(s=>((s.floor??1)!==p.floor||Math.hypot(s.x-a.position.x,s.z-a.position.z)>.9)&&!family.some(q=>q!==p&&[q.stop,q.goal].some(a=>a&&(a.floor??1)===(s.floor??1)&&Math.hypot(a.x-s.x,a.z-s.z)<.75))&&(!s.seat||!(mounted?.kind==='bench'&&floor===(s.floor??1))));
          const attempt=s=>floorRoute(a.position,p.floor,s,homeStairs,(x,z,f)=>householdBlocked(x,z,f,true));
          let route=p.goal?attempt(p.goal):null;if(!route)p.goal=null;
          if(!route)for(let k=0;k<choices.length;k++){const s=choices[k];route=attempt(s);if(route){p.goal=s;break;}}
          if(route){p.path=route.path;p.stair=route.stair;p.stuck=0;}else p.wait=2;
        }
      }
      model.head.rotation.y=Math.sin(time*.65+p.index)*.12;if(!p.action.activity)model.head.rotation.x=0;
      p.action.x=p.stop?.seat&&!p.path.length?p.stop.x:a.position.x;p.action.z=p.stop?.seat&&!p.path.length?p.stop.z:a.position.z;
    }
  }
  mark('studySchool',-24.8,-15.1,{life:true,range:1.0});
  mark('parkTask',-10.35,15.7,{life:true,range:1.18});
  for(const [id,x,z] of [[1,-10.1,13.8],[2,-12.7,12.7],[3,-8.25,15.95]]) {
    const litter=box(scene,x,.10,z,.16,.13,.25,0xb0ddce);
    litter.rotation.y=id*.52;
    mark('parkCollect',x,z,{range:.85,life:true,litter,id});
  }
  box(scene,-8.1,.48,16.95,.64,.94,.63,0x3d7063);
  box(scene,-8.1,.93,16.95,.71,.096,.68,0x68a491);
  block(-8.1,16.95,.71,.68);
  mark('parkBin',-8.1,16.16,{range:.85,life:true});
  mark('libraryTask',18.45,11.9,{life:true,range:.96});

  box(scene, 9,.06,12.8,4.6,.05,3.0,0x58a69d);
  for (const x of [7.5,9,10.5]) box(scene,x,.093,12.8,.06,.012,2.85,0xf0d29b);
  box(scene, 9,.55,11.6,.7,1.1,.42,0x9e653c);
  mark('listen',9,12.6);
  const sheikh=mountCityCharacter(scene,'teacher');
  sheikh.avatar.position.set(6.7,.06,11.1);
  sheikh.avatar.scale.setScalar(1.17);
  mark('lessonCircle',6.7,12.05,{range:1.45,life:true});
  box(scene,6.75,.09,11.95,1.85,.09,1.85,0xc49b52);
  const cartRig=new THREE.Group();
  scene.add(cartRig);
  const metal=0x94acac;
  box(cartRig,0,.46,0,.63,.06,.82,metal);
  for(const x of [-.32,.32]) {
    box(cartRig,x,.62,0,.035,.29,.83,metal);
    for(const z of [-.31,.31]) round(cartRig,new THREE.SphereGeometry(.095,10,8),x,.10,z,0x344543);
  }
  for(const z of [-.42,.42]) box(cartRig,0,.62,z,.65,.29,.038,metal);
  box(cartRig,0,.87,-.5,.71,.055,.065,0xad643e);
  cartRig.position.set(34.8,.0,-8.45);
  for(const x of [6.1,11.9]) {
    box(scene,x,1.26,16.37,.94,2.05,.16,0x347c75);
    box(scene,x,1.35,16.46,.72,1.61,.065,0x94ccc0);
  }
  for (const x of [5.2,12.8]) {
    round(scene,new THREE.CylinderGeometry(.23,.29,3.24,12),x,1.62,16.75,0xffe5b3);
    round(scene,new THREE.SphereGeometry(.24,14,10),x,3.31,16.75,0x428a7b);
  }
  for(const z of [11.65,12.7,13.75]) box(scene,9,.098,z,5.1,.024,.025,0xffda86);

  box(scene, -11,.035,12.4,10,.08,10,0xeac685);
  const swing = new THREE.Group();
  swing.position.set(-12,2.9,10.9);
  scene.add(swing);
  for (const dx of [-1.1,1.1]) for (const dz of [-.58,.58]) {
    const foot = box(scene,-12+dx,1.42,10.9+dz,.14,2.95,.14,0x6384a4);
    foot.rotation.x = dz > 0 ? -.26 : .26;
  }
  box(scene,-12,2.9,10.9,2.7,.18,.17,0xf1a746);
  box(swing,-.37,-1.03,0,.055,2.08,.055,0x5d6068);
  box(swing,.37,-1.03,0,.055,2.08,.055,0x5d6068);
  box(swing,0,-2.04,0,.95,.13,.53,0xc45e4a);
  mark('swing',-12,11.6,{rig:swing});

  const slide = box(scene,-8.8,1.02,12.8,1.05,.12,3.05,0xe37055);
  slide.rotation.x = .60;
  for (let i=0;i<6;i++) box(scene,-8.8,.25+i*.27,11.08-i*.08,1,.08,.20,0x549ca1);
  mark('slide',-8.8,11.2);

  box(scene,-12.2,.58,15.2,2.1,.16,.62,0xac7143);
  box(scene,-12.2,1.0,14.96,2.1,.60,.10,0xac7143);
  for(const x of [-13,-11.4]) box(scene,x,.24,15.2,.16,.49,.43,0x667661);
  mark('bench',-12.2,15.9,{seatX:-12.2,seatZ:15.16,seatY:.73});

  for(const [kind,x,z,color] of [['carousel',-19,15,0x529ba0],['seesaw',-6.7,17.8,0xdc8850]]) {
    const rig=new THREE.Group();
    rig.position.set(x,.55,z);
    scene.add(rig);
    if(kind==='carousel') {
      round(rig,new THREE.CylinderGeometry(1.24,1.24,.16,24),0,-.17,0,color);
      round(rig,new THREE.CylinderGeometry(.09,.13,1.4,12),0,.47,0,0xf4c163);
      for(const dx of [-.72,.72]) box(rig,dx,.09,0,.43,.13,.47,0xdf865b);
    } else {
      box(rig,0,0,0,2.7,.16,.34,color);
      box(rig,0,-.28,0,.24,.55,.38,0x538e84);
      for(const dx of [-1.1,1.1]) box(rig,dx,.10,0,.36,.10,.40,0x6488a0);
    }
    mark(kind,x,z+.8,{rig});
  }

  for (const [x,z] of [[-14,7],[-16,15],[-6,17],[-18,-10],[15,-14],[14,5],[-5,22],[6,20],[26.4,10.5]]) {
    round(scene,new THREE.CylinderGeometry(.16,.24,1.7,9),x,.83,z,0x816144);
    block(x,z,.43,.43);
    round(scene,new THREE.DodecahedronGeometry(1.39),x,2.14,z,0x559452);
    round(scene,new THREE.DodecahedronGeometry(.92),x+.48,2.65,z-.32,0x7ca857);
  }

  function vehicle(kind,x,z,color,extra={}) {
    const rig = new THREE.Group();
    rig.position.set(x,0,z);
    scene.add(rig);
    if(kind === 'car' || kind === 'taxi') {
      box(rig,0,.30,0,1.75,.32,2.85,color);
      box(rig,0,.61,1.02,1.75,.36,.81,color);
      box(rig,0,.61,-1.18,1.75,.36,.48,color);
      box(rig,0,.53,-.18,.16,.16,1.68,color);
      box(rig,0,1.48,-.18,1.48,.10,1.65,color);
      const glass=new THREE.MeshStandardMaterial({color:0xa9dbe8,transparent:true,opacity:.24,roughness:.18,depthWrite:false,side:THREE.DoubleSide});
      function windowPane(x,y,z,w,h,d,parent=rig) {
        const pane=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),glass);
        pane.position.set(x,y,z);parent.add(pane);
      }
      const doors=[];
      rig.userData.doors=doors;
      for(const side of [-1,1]) {
        for(const z of [-.96,-.18,.60]) box(rig,side*.71,1.14,z,.085,.64,.085,color);
        for(const [row,z] of [[0,.60],[1,-.18]]) {
          const pivot=new THREE.Group();
          pivot.position.set(side*.81,.46,z);
          rig.add(pivot);
          box(pivot,0,.20,-.39,.12,.40,.74,color);
          windowPane(-side*.06,.68,-.39,.025,.56,.70,pivot);
          box(pivot,-side*.06,.96,-.39,.05,.055,.73,color);
          box(pivot,side*.075,.34,-.64,.035,.045,.15,0x38444b);
          doors.push({side,row,pivot});
        }
        for(const z of [-.58,.22]) {
          box(rig,side*.36,.85,z,.56,.12,.53,0x38444b);
          box(rig,side*.36,1.04,z-.23,.56,.43,.12,0x38444b);
        }
      }
      for(const z of [-.96,.60]) windowPane(0,1.14,z,1.36,.56,.025);
      const wheel=round(rig,new THREE.TorusGeometry(.16,.025,8,18),-.36,1.13,.52,0x242b30);
      wheel.rotation.x=-.45;
      if(kind==='taxi') {
        box(rig,0,1.59,-.22,.57,.17,.30,0xf3c34e);
        for(const x of [-.88,.88]) box(rig,x,.65,0,.034,.16,1.55,0x3d4a43);
        const riders=['librarian','grocer','teacher','pharmacist','baker','mohammad','habiba'].map(name=>{
          const rider=mountCityCharacter(rig,name);
          rider.avatar.position.set(.36,.78,-.58);
          rider.avatar.scale.setScalar(.48);
          rider.seat(true);
          rider.avatar.visible=false;
          return rider;
        });
        rig.userData.riderCharacters=riders;
        rig.userData.riders=riders.map(r=>r.avatar);
        rig.userData.rider=riders[0].avatar;
      }
      for(const dx of [-.88,.88]) for(const dz of [-.83,.87]) {
        const wheel=round(rig,new THREE.CylinderGeometry(.33,.33,.25,15),dx,.32,dz,0x252d34);
        wheel.rotation.z=Math.PI/2;
      }
    } else if(kind === 'bike') {
      for(const dz of [-.65,.65]) {
        const wheel=round(rig,new THREE.TorusGeometry(.30,.065,8,16),0,.34,dz,0x2a3337);
        wheel.rotation.y=Math.PI/2;
      }
      box(rig,0,.58,0,.12,.13,1.15,color);
      box(rig,0,.86,-.23,.32,.10,.32,0x34353f);
      box(rig,0,.91,.55,.56,.07,.10,color);
    } else {
      const shell=new THREE.Group(), cabin=new THREE.Group();
      rig.add(shell,cabin);
      const hull=round(shell,new THREE.CapsuleGeometry(1.74,15.2,10,30),0,1.79,0,color);
      hull.rotation.x=Math.PI/2;
      const windshield=round(shell,new THREE.SphereGeometry(1,24,12),0,2.13,8.24,0x385d70);
      windshield.scale.set(1.22,.54,.76);
      box(rig,0,.8,-.4,13,.18,2.3,0xe9eeec);
      box(rig,0,2.27,-8,.24,2.28,1.7,0x3d838c);
      box(rig,0,1.12,-8,5,.16,.93,0xe9eeec);
      for(const side of [-1,1]) {
        for(let z=-7;z<=7;z+=1)
          box(shell,side*1.72,1.92,z,.10,.34,.46,0x426f82);
        const motor=round(rig,new THREE.CylinderGeometry(.52,.52,1.46,22),side*3.1,.56,.1,0xb9cacd);
        motor.rotation.x=Math.PI/2;
      }
      box(cabin,0,.39,0,3.38,.21,17.8,0x4f7376);
      box(cabin,0,.504,0,1.12,.026,17.6,0x729a9a);
      box(cabin,0,3.04,0,3.36,.23,17.8,0xdce8e5);
      for(const side of [-1,1]) {
        box(cabin,side*1.64,1.75,0,.18,2.82,17.8,0xe5ebe1);
        box(cabin,side*1.37,2.63,0,.43,.32,17.6,0xc0d9d5);
        box(cabin,side*.30,2.86,0,.055,.028,17,0xffe0a3);
        for(let z=-7.7;z<=7.5;z+=1.45) box(cabin,side*1.54,1.92,z,.055,.48,.63,0x91bfcd);
      }
      box(cabin,0,1.75,-8.93,3.4,2.8,.2,0xbdd2ce);
      box(cabin,0,1.75,8.93,3.4,2.8,.2,0xbdd2ce);
      const passengers=[];
      const orders=[['water','meal'],['pepsi'],['water','water'],['meal'],['pepsi','meal'],['water']];
      for(let row=0;row<6;row++) {
        const z=-6.9+row*1.58, occupied=row%2===0?1:-1;
        for(const side of [-1,1]) {
          box(cabin,side*1.01,.79,z,.77,.17,.61,0x3c6162);
          box(cabin,side*1.01,1.15,z-.29,.77,.83,.16,0x4f7c7d);
          box(cabin,side*.64,1.02,z,.075,.075,.55,0x709294);
        }
        const rider=mountCityCharacter(cabin,['librarian','grocer','teacher','pharmacist','baker','librarian'][row]);
        rider.avatar.scale.setScalar(.66);
        rider.avatar.position.set(occupied*1.01,.90,z-.04);
        rider.crouch(0);
        rider.seat(true);
        passengers.push({z,side:occupied,rider,order:orders[row]});
      }
      box(cabin,0,1.14,8.35,2.96,.32,.6,0x294554);
      box(cabin,0,1.33,8.14,1,.07,.37,0x66c8a2);

      function supply(parent,kind,x,y,z) {
        if(kind==='meal') {
          box(parent,x,y,z,.27,.102,.22,0xd7a35b);
          box(parent,x,y+.06,z,.29,.037,.24,0xffe2a2);
        } else {
          round(parent,new THREE.CylinderGeometry(.071,.068,.21,12),x,y,z,kind==='water'?0x72bed7:0x325c99);
          round(parent,new THREE.CylinderGeometry(.041,.051,.047,12),x,y+.12,z,0xf0f6ed);
          round(parent,new THREE.CylinderGeometry(.073,.073,.061,12),x,y-.016,z,kind==='water'?0xc6eef4:0xcf5b58);
        }
      }
      const stations=[{kind:'water',z:4.7,side:-1},{kind:'pepsi',z:6.12,side:1},{kind:'meal',z:7.30,side:-1}];
      for(const {kind,z,side} of stations) {
        const x=side*1.20;
        box(cabin,x,1.36,z,.68,1.72,1.13,0x395f63);
        box(cabin,x-side*.37,1.45,z,.045,1.37,1.04,kind==='meal'?0x9d7049:0x65979f);
        for(let row=0;row<3;row++) {
          const y=1+row*.39;
          box(cabin,x-side*.42,y-.12,z,.18,.046,1.0,0xd6e2db);
          for(let i=-1;i<=1;i++) supply(cabin,kind,x-side*.45,y,z+i*.26);
        }
      }
      const tray=new THREE.Group();
      const cargo=new THREE.Group();
      cabin.add(tray);tray.add(cargo);
      box(tray,0,0,0,.64,.04,.46,0xca9c65);
      const payGoods=new THREE.Group();
      cabin.add(payGoods);
      payGoods.visible=false;
      function paymentGoods(items) {
        payGoods.traverse(mesh=>mesh.geometry?.dispose());
        payGoods.clear();
        items.forEach((kind,index)=>supply(payGoods,kind,index*.19,.12,0));
      }
      const payCoin=round(cabin,new THREE.CylinderGeometry(.094,.094,.018,18),0,0,0,0xffcc49);
      payCoin.visible=false;
      tray.visible=false;cabin.visible=false;
      function loadTray(items) {
        cargo.traverse(mesh=>mesh.geometry?.dispose());
        cargo.clear();
        const columns={water:0,pepsi:0,meal:0};
        for(const kind of items) {
          const layer=columns[kind]++;
          supply(cargo,kind,{water:-.20,pepsi:0,meal:.18}[kind],.105+layer*(kind==='meal'?.119:.26),0);
        }
        tray.visible=items.length>0;
      }
      mark(kind,x,z,{rig,cabin,shell,tray,loadTray,passengers,stations,payCoin,payGoods,paymentGoods,range:3.35});
      return;
    }
    mark(kind,x,z,{rig,...extra});
    return items.at(-1);
  }
  vehicle('car',-1.5,5.7,0xd7764a,{carId:'starter'});
  vehicle('taxi',3.8,-1.6,0xe9ae3d);
  locations.push({title:'taxiJob',x:3.8,z:-1.6});
  vehicle('bike',-5.1,5.7,0x2e9b87);
  box(scene, 19,-.04,-10,8,.07,30,0x666b73);
  for(let i=-24;i<=4;i+=3) box(scene,19,.012,i,.17,.023,1.55,0xf6e5a4);
  vehicle('plane',19,-14,0xf0d18f);
  for(const airport of airports){
    const {id,x,z}=airport;
    if(id!=='central'&&!id.startsWith('regional')){
      box(scene,x,-.035,z,12,.08,34,0x626b73);
      for(let dz=-15;dz<=15;dz+=3)box(scene,x,.014,z+dz,.18,.025,1.45,0xf1e2af);
      for(const side of [-1,1])for(let dz=-15;dz<=15;dz+=5)box(scene,x+side*5.7,.11,z+dz,.14,.18,.14,0xeedc9a);
      box(scene,x+10,.025,z+1,8,.08,8,0xd2c5aa);
      buildingRoof(scene,x+12,z,3.25,6,7,0x78968f,'commercial');
      for(const dx of [-2.8,2.8])for(const dz of [-3.1,3.1]){box(scene,x+12+dx,1.55,z+dz,.24,3.1,.24,0x798f86);block(x+12+dx,z+dz,.26,.26);}
      box(scene,x+12,.60,z-1.8,3.2,1.2,.65,0xb69870);block(x+12,z-1.8,3.2,.65);
    }
    const px=id==='central'?9:x+12,pz=id==='central'?-5:z+1.3;
    mark('airportDesk',px,pz,{life:false,airport:id,range:1.75});
    locations.push({title:'airport_'+id,x:px,z:pz,travel:true,outer:id.startsWith('regional')});
  }

  // Vehicle showroom and three adjacent service bays, away from the main junction.
  const serviceLocations=[];
  const ownedModels=[
    {id:'compact',x:39,z:18,color:0x5a8da0},
    {id:'sedan',x:44,z:18,color:0x5c605e},
    {id:'utility',x:49,z:18,color:0xb78e52}
  ];
  box(scene,44,.02,18,17,.07,10,0xd1c4a7);
  buildingRoof(scene,44,20,3.25,17,6,0x687e78,'commercial');
  for(const x of [35.8,52.2])for(const z of [17.3,22.7]){box(scene,x,1.6,z,.22,3.2,.22,0x687e78);block(x,z,.23,.23);}
  for(const m of ownedModels){
    const car=vehicle('car',m.x,m.z,m.color,{carId:m.id,sale:true});
    car.rig.rotation.y=Math.PI;car.homePose={x:m.x,z:m.z,angle:Math.PI};
    box(scene,m.x,.07,m.z,3.2,.13,4.6,0xc0b18f);
  }
  mark('carShowroom',44,13.9,{life:true,range:1.6});locations.push({title:'carShowroom',x:44,z:13.9});
  for(const [kind,x,color] of [['fuel',36,0x7f9a7f],['wash',44,0x5a8caa],['repair',51,0xb78d5c]]){
    const z=34;
    box(scene,x,.025,z,6.5,.08,9,0xa4a9a2);
    buildingRoof(scene,x,z,3.1,6.4,8.2,color,'awning');
    for(const dx of [-3,3])for(const dz of [-3.9,3.9]){box(scene,x+dx,1.5,z+dz,.18,3,.18,color);block(x+dx,z+dz,.20,.20);}
    for(const dx of [-2.55,2.55])box(scene,x+dx,.11,z,.10,.04,7.9,0xf2df9e);
    if(kind==='fuel'){box(scene,x-2.6,.85,z, .60,1.65,.60,0xf2ead6);block(x-2.6,z,.60,.60);box(scene,x-2.6,1.1,z+.32,.35,.35,.045,0x3f545c);}
    if(kind==='wash')for(const dx of [-2.5,2.5])box(scene,x+dx,1.4,z,.22,2.65,.35,0x5aafbf);
    if(kind==='repair'){box(scene,x+2.4,.75,z,.50,1.5,1.5,0xa46b50);block(x+2.4,z,.50,1.5);}
    const point={title:'garage_'+kind,x,z:z-4.8,kind,serviceX:x,serviceZ:z};
    locations.push(point);serviceLocations.push(point);mark(point.title,point.x,point.z,{life:true,range:1.25,service:kind});
  }
  function serviceAt(x,z){return serviceLocations.find(p=>Math.abs(x-p.serviceX)<2.3&&Math.abs(z-p.serviceZ)<3.5);}
  const marker = round(scene,new THREE.TorusGeometry(.51,.075,8,20),0,.09,0,0xffe068);
  marker.rotation.x=-Math.PI/2;
  marker.visible=false;

  buildDistricts(scene,{box,block,mark,locations,buildingRoof});
  const farm=buildFarm(scene,{box,round,block,mark,locations,buildingRoof});
  const property=buildProperty(scene,{box,block,mark,locations,buildingRoof,cameraWalls});
  for(const spec of [{kind:'bakery',x:-20,z:8.35,keys:['dough','oven','breadPack']},{kind:'library',x:20,z:11.35,keys:['bookReturn','bookSort','bookDesk']},{kind:'post',x:-47,z:-50,keys:['postCollect','postSort','postDeliver']}]){
    mark('jobDesk',spec.x,spec.z+2.65,{life:true,range:1.1,jobKind:spec.kind});
    if(spec.kind==='bakery')mark('jobPoint',spec.x+2.15,spec.z+.1,{life:true,range:1.05,jobPoint:'breadServe'});
    if(spec.kind==='post')for(const [i,key] of ['postBlue','postGreen','postOrange'].entries()){
      const px=spec.x+[-3,1,5][i],pz=spec.z+6.7;
      box(scene,px,.56,pz,.62,1.12,.55,[0x658cae,0x6c9675,0xc99152][i]);block(px,pz,.62,.55);
      mark('jobPoint',px,pz+.72,{life:true,range:1.1,jobPoint:key});
    }
    spec.keys.forEach((key,i)=>{
      const x=spec.x+[-2.7,0,2.7][i],z=spec.z+(spec.kind==='post'?3.4:1.5);
      box(scene,x,.48,z-.5,.78,.96,.50,0xc7a87b);block(x,z-.5,.78,.5);
      if(key==='oven'){box(scene,x,1.34,z-.50,.73,.68,.45,0x666e70);box(scene,x,1.32,z-.265,.58,.38,.04,0x343a3c);box(scene,x,1.55,z-.23,.32,.04,.06,0xc8c9bc);}
      else if(key==='dough'){const bowl=round(scene,new THREE.SphereGeometry(.23,12,8),x,1.07,z-.5,0xe4d6b6);bowl.scale.y=.40;round(scene,new THREE.CylinderGeometry(.055,.055,.43,8),x+.18,1.04,z-.4,0xa87d4e).rotation.z=Math.PI/2;}
      else if(spec.kind==='library'){for(let n=0;n<4;n++)box(scene,x-.22+n*.13,1.05+n*.025,z-.5,.12,.18,.3,[0x5d87a6,0xa35d54,0x678c65,0xc4a358][n]);}
      else{for(let n=0;n<3;n++)box(scene,x-.23+n*.23,1.07,z-.5,.18,.16,.25,0xd1ad79);}
      mark('jobPoint',x,z+.18,{life:true,range:.95,jobPoint:key});
    });
  }
  for(const [x,z] of [[-9,-8],[-9,-13],[-13,-8],[-5,-8],[-13,-13],[-5,-13]]){
    const lamp=box(scene,x,2.60,z,.42,.11,.42,0xffdfaa);house.add(lamp);lamp.material=lamp.material.clone();lamps.push(lamp.material);
  }
  function updateLamps(daylight){for(const mat of lamps){mat.emissive.setHex(0xffcc73);mat.emissiveIntensity=.15+(1-daylight)*1.35;}}
  function updateRoofs(p){for(const room of roomRoofs)room.roof.visible=roofVisible(room,p,room.roof.visible);}
  const footprints={car:[1.02,1.47],taxi:[1.02,1.47],bike:[.36,.99],plane:[1.8,9.25]};
  const vehicles=items.filter(item=>footprints[item.kind]);
  const traffic=[];
  const routes=[loopRoute(-55,0,-22,0),loopRoute(0,55,0,62),loopRoute(-111,-55,-87,-58),loopRoute(55,111,-87,-58),loopRoute(-111,-55,62,87),loopRoute(55,111,62,87)];
  const palette=[0x5c7fa1,0xa66549,0x77977b,0xb4a486,0x8a769a,0x78828a];
  for(let i=0;i<12;i++){
    const route=routes[i%routes.length],rig=new THREE.Group(),color=palette[i%palette.length];
    scene.add(rig);rig.visible=false;
    box(rig,0,.48,0,1.75,.65,2.85,color);
    box(rig,0,1.08,-.18,1.42,.61,1.50,0x63808a);
    box(rig,0,1.43,-.18,1.48,.13,1.65,color);
    for(const side of [-1,1]){
      for(const z of [-.83,.87]){
        const wheel=round(rig,new THREE.CylinderGeometry(.33,.33,.25,12),side*.88,.32,z,0x252d34);wheel.rotation.z=Math.PI/2;
      }
      box(rig,side*.58,.62,1.43,.31,.18,.07,0xffe8af);
      box(rig,side*.58,.62,-1.43,.31,.18,.07,0xb94741);
    }
    const item={kind:'car',rig,traffic:true,active:false,route,distance:route.total*(i<6?.14:.64),speed:0};
    traffic.push(item);vehicles.push(item);
  }
  const collidable=item=>(item.kind!=='plane'||item.rig.position.y<1)&&(!item.traffic||item.active);
  const shape=(item,x=item.rig.position.x,z=item.rig.position.z,a=item.rig.rotation.y)=>rect(x,z,a,...footprints[item.kind]);
  function vehicleAt(x,z) {
    const person=rect(x,z,0,.25,.25);
    return vehicles.some(item=>collidable(item)&&overlaps(person,shape(item)));
  }
  function vehicleBlocked(item,p) {
    const body=shape(item,p.x,p.z,p.angle);
    const ex=Math.abs(body.ux)*body.hx+Math.abs(body.vx)*body.hz,ez=Math.abs(body.uz)*body.hx+Math.abs(body.vz)*body.hz;
    if(Math.abs(body.x)+ex>bounds.x||Math.abs(body.z)+ez>bounds.z||terrainVehicleBlocked(p.x,p.z,p.angle,body.hx,body.hz))return true;
    for(const b of blockers) {
      let obstacle;
      if(!b.leaf&&(Math.abs(b.x-body.x)>b.w/2+ex||Math.abs(b.z-body.z)>b.d/2+ez))continue;
      if(b.leaf) {
        const {pivot,width}=b.leaf,a=pivot.rotation.y;
        obstacle=rect(pivot.position.x+Math.cos(a)*width/2,pivot.position.z-Math.sin(a)*width/2,a,width/2,.10);
      } else obstacle=rect(b.x,b.z,0,b.w/2,b.d/2);
      if(overlaps(body,obstacle))return true;
    }
    return vehicles.some(other=>other!==item&&collidable(other)&&Math.abs(other.rig.position.x-body.x)<ex+10&&Math.abs(other.rig.position.z-body.z)<ez+10&&overlaps(body,shape(other)));
  }
  function updateTraffic(dt,player,count,maxSpeed){
    const pedestrian=player&&rect(player.x,player.z,0,.48,.48);
    for(let i=0;i<traffic.length;i++){
      const item=traffic[i],rig=item.rig;
      if(i>=count){item.active=false;rig.visible=false;continue;}
      const blocked=p=>vehicleBlocked(item,p)||(pedestrian&&overlaps(shape(item,p.x,p.z,p.angle),pedestrian));
      if(!item.active){
        // Find a free point before making a car visible; never spawn on a player or another car.
        let spawn=null;
        for(let j=0;j<16;j++){
          const distance=item.distance+j*5,pose=routePose(item.route,distance);
          if(!blocked(pose)){spawn={distance,pose};break;}
        }
        if(!spawn)continue;
        item.distance=spawn.distance;item.active=true;item.speed=0;
        rig.position.set(spawn.pose.x,0,spawn.pose.z);rig.rotation.y=spawn.pose.angle;rig.visible=true;
      }
      const step=trafficAdvance(item.route,item.distance,item.speed,dt,maxSpeed*(.84+(i%3)*.08),blocked);
      const pose={x:rig.position.x,z:rig.position.z,angle:rig.rotation.y};
      const next=sweep(pose,step.pose.x-pose.x,step.pose.z-pose.z,step.pose.angle,blocked);
      if(next.hit){item.speed=0;continue;}
      item.distance=step.distance;item.speed=step.speed;
      rig.position.set(next.x,0,next.z);rig.rotation.y=next.angle;
    }
  }
  // Local pedestrians on short pavement paths, with collision checks and distance-based visibility.
  const walkers=[];
  for(const [i,x,z] of [[0,-18,3],[1,12,4],[2,29,4],[3,-40,-9],[4,62,12],[5,-91,12],[6,65,-48],[7,-45,-45]]){
    const model=mountCityCharacter(scene,['father','mother','youngMan','youngWoman','mohammad','habiba'][i%6]);
    model.avatar.scale.setScalar(.88);model.avatar.position.set(x,0,z);model.avatar.visible=false;
    walkers.push({model,x,z,direction:i%2?1:-1,offset:0});
  }
  function updatePedestrians(dt,time,player,quality){
    const limit=[3,6,8][quality];
    walkers.forEach((p,i)=>{
      const a=p.model.avatar;
      const near=i<limit&&Math.hypot(a.position.x-player.x,a.position.z-player.z)<45;
      a.visible=near;if(!near)return;
      const next=p.offset+p.direction*dt*.8,px=p.x+next,pz=p.z;
      const blocked=Math.abs(next)>3.5||blockers.some(b=>!b.leaf&&Math.abs(px-b.x)<b.w/2+.38&&Math.abs(pz-b.z)<b.d/2+.38)||vehicleAt(px,pz)||Math.hypot(px-player.x,pz-player.z)<.85;
      if(blocked)p.direction*=-1;else p.offset=next;
      a.position.x=p.x+p.offset;a.rotation.y=p.direction*Math.PI/2;
      p.model.feet.forEach((foot,j)=>foot.position.z=Math.sin(time*6+j*Math.PI)*.10);
      p.model.arms.forEach((arm,j)=>arm.rotation.x=Math.sin(time*6+j*Math.PI)*.18);
    });
  }
  return {towns,outerWorld,marine,transport,sports,animals,surfaceHeight,gradeBlocked,items,marker,cartRig,mother,updateFamily,manualHomeDoor,releaseHomeDoor,familyStairBusy(item){return family.some(p=>p.climb?.item.flight===item.flight);},farm,property,supermarketWork,serviceAt,updatePedestrians,floors,house,facade,interiors,locations,bounds,classroom:{update(session,time,settings,player,floor){classrooms.forEach(c=>c.update(session,time,settings,player,floor));}},cameraWalls,updateRoofs,updateLamps,vehicleAt,vehicleBlocked,updateTraffic,obstructed(x,z,floor=1) {
    const building=property.at(x,z);
    if(floor>1&&building)return property.blocked(building,x,z,floor);
    if(floors.blocked(x,z,floor)) return true;
    if(floor!==1) return x < -14.8 || x > -3.2 || z < -15.2 || z > -5.8;
    return terrainBlocked(x,z,.26) || blockers.some(block => {
      if(!block.leaf) return Math.abs(x-block.x)<block.w/2+.26 && Math.abs(z-block.z)<block.d/2+.26;
      const {pivot,width}=block.leaf;
      const angle=pivot.rotation.y;
      const dx=x-pivot.position.x, dz=z-pivot.position.z;
      const along=dx*Math.cos(angle)-dz*Math.sin(angle);
      const across=dx*Math.sin(angle)+dz*Math.cos(angle);
      return along>-.26 && along<width+.22 && Math.abs(across)<.34;
    });
  }};
}
