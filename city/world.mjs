import {buildDistricts,cityRoads} from './districts.mjs?v=316';
import * as THREE from '../runner/vendor/three.module.min.js';
import {buildFloors} from './floors.mjs?v=310';
import {mountCityCharacter} from './character.mjs?v=308';
import {buildHouse} from './house.mjs?v=310';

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
  const items = [];
  const interiors=[];
  const scale=Math.sqrt(10);
  const bounds={x:47*scale,z:43*scale};
  const width=bounds.x*2, depth=bounds.z*2;
  const locations=[{title:'home',x:-9,z:-5.5},{title:'park',x:-11,z:12},{title:'airfield',x:19,z:-14}];
  const mark = (kind, x, z, extra = {}) => items.push({kind, x, z, ...extra});
  const wall = (x, z, w, d, color, height = 2.65) => {
    const mesh = box(scene, x, height / 2, z, w, height, d, color);
    blockers.push({x,z,w,d});
    return mesh;
  };

  for(const [x0,x1,z0,z1] of [[-bounds.x-2,-15.25,-bounds.z-2,bounds.z+2],[-2.75,bounds.x+2,-bounds.z-2,bounds.z+2],
    [-15.25,-2.75,-bounds.z-2,-15.53],[-15.25,-2.75,-5.45,bounds.z+2]]) {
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
    box(pivot,half,1.11,0,width-.07,2.22,.15,color);
    box(pivot,half,1.43,.081,width-.33,.84,.018,color);
    round(pivot,new THREE.SphereGeometry(.069,10,8),width-.25,1.04,.123,0xffd16b);
    const bounds = rotation ? block(x,z,.20,width) : block(x,z,width,.20);
    bounds.leaf={pivot,width};
    mark('door',x,z,{pivot,door:bounds,title,width,openAngle:rotation+Math.PI*.48*swing});
  }

  function room(x, z, color, doorColor, title) {
    const front = z + 3.5;
    locations.push({title,x,z:front});
    box(scene, x, .015, z, 9, .08, 7.4, 0xe9cfa0);
    const occluders=[
      wall(x,z-3.5,9,.26,color),
      wall(x-4.4,z,.26,7,color),
      wall(x+4.4,z,.26,7,color),
      wall(x-2.83,front,3.15,.24,color,1.3),
      wall(x+2.83,front,3.15,.24,color,1.3),
      box(scene,x,2.76,front,8.9,.32,.42,doorColor)
    ];
    interiors.push({x,z,occluders});
    door(x,front,2.35,doorColor,title);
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
  box(facade,-9,6.72,-12.8,2.36,.18,3.64,0xbe805f);
  for(const x of [-10.13,-7.87]) box(facade,x,6.16,-12.8,.11,1.12,3.63,stone);
  for(const x of [-10.71,-7.29]) {
    box(facade,x,.12,-4.85,.54,.34,.61,0xa4644e);
    round(facade,new THREE.IcosahedronGeometry(.36,1),x,.48,-4.85,0x538c58);
  }
  for(const y of [.39,2.46,3.1,5.11]) for(const x of [-12.67,-5.33])
    box(facade,x,y,-5.18,4.82,.025,.015,0xbaa17d);
  room(9, -9, 0xe4ae80, 0x814542, 'shop');
  room(9, 13, 0xffeed0, 0x347c75, 'mosque');
  round(scene, new THREE.SphereGeometry(1.35, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    9, 3, 12.8, 0x489a82);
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
    {kind:'school',service:'teach',x:-27,z:-16,color:0xe6cb91,person:'teacher'},
    {kind:'clinic',service:'clinic',x:-23,z:-30,color:0xa5c1bb,person:'teacher'},
    {kind:'pharmacy',service:'pharmacy',x:-12,z:-29,color:0x9fb987,person:'pharmacist'}
  ]) {
    const {x,z,kind,service,color,person}=place;
    room(x,z,color,0x426c64,kind);
    box(scene,x+2,.53,z-.72,2.1,1.06,.70,0xad8964);
    block(x+2,z-.72,2.1,.70);
    const clerk=mountCityCharacter(scene,person);
    clerk.avatar.position.set(x+2,.055,z-1.45);
    clerk.avatar.scale.setScalar(1.18);
    block(x+2,z-1.45,.62,.52);
    mark(kind==='supermarket'?'checkoutCart':service,x+2,z+.15,{range:1.42,life:true});
    if(kind==='supermarket') {
      mark('takeCart',x+2.8,z+2.55,{range:1.12,life:true});
      for(const [key,dx,dz] of [['apples',-3,-.5],['rice',-1.25,-.5],['milk',-3,.8],['soap',-1.25,.8]]) {
        mark('cart-'+key,x+dx,z+dz,{range:.72,life:true});
        box(scene,x+dx,.88,z+dz-.42,.54,.13,.17,0xe3bd65);
      }
    }
    if(kind==='school') {
      box(scene,x-1.7,1.56,z-3.30,3.9,1.27,.12,0x466759);
      for(const dx of [-2.9,-1.45]) for(const dz of [-.6,1.16]) {
        box(scene,x+dx,.63,z+dz,.96,.13,.61,0xba966a);
        box(scene,x+dx,.32,z+dz,.13,.66,.39,0x667a71);
        block(x+dx,z+dz,.96,.61);
      }
    } else {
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
  const mother=mountCityCharacter(scene,'librarian');
  mother.avatar.position.set(-9.55,.095,-8.45);
  mother.avatar.scale.setScalar(1.13);
  mark('mother',-9.30,-8.18,{life:true,range:1.08});
  mark('studySchool',-26.2,-17.8,{life:true,range:1.2});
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

  function vehicle(kind,x,z,color) {
    const rig = new THREE.Group();
    rig.position.set(x,0,z);
    scene.add(rig);
    if(kind === 'car' || kind === 'taxi') {
      box(rig,0,.49,0,1.75,.69,2.85,color);
      box(rig,0,1,-.22,1.36,.47,1.12,0x95d5df);
      if(kind==='taxi') {
        box(rig,0,1.32,-.22,.57,.17,.30,0xf3c34e);
        for(const x of [-.88,.88]) box(rig,x,.65,0,.034,.16,1.55,0x3d4a43);
        const rider=mountCityCharacter(rig,'librarian');
        rider.avatar.position.set(.35,.86,-.36);
        rider.avatar.scale.setScalar(.57);
        rider.avatar.visible=false;
        rig.userData.rider=rider.avatar;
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
      const hull=round(shell,new THREE.CapsuleGeometry(.98,4.7,8,24),0,1.23,0,color);
      hull.rotation.x=Math.PI/2;
      box(rig,0,.72,0,9,.17,1.5,0xe9eeec);
      box(rig,0,1.81,-2.99,.23,1.65,1.15,0x3d838c);
      box(rig,0,1.18,-2.99,3.6,.14,.65,0xe9eeec);
      for(const side of [-1,1]) {
        for(let z=-2.1;z<=2.2;z+=.66)
          box(shell,side*.94,1.44,z,.12,.27,.29,0x426f82);
        const motor=round(rig,new THREE.CylinderGeometry(.36,.36,.93,18),side*2.25,.51,.23,0xb9cacd);
        motor.rotation.x=Math.PI/2;
      }
      box(cabin,0,.37,0,2.3,.20,6.05,0x577577);
      for(const side of [-1,1]) {
        box(cabin,side*1.12,.67,0,.12,.5,5.7,0x91bcc5);
        for (const z of [-1.85,-.85,.15]) {
          box(cabin,side*.72,.84,z,.49,.16,.45,0x3d655f);
          box(cabin,side*.72,1.14,z-.24,.49,.65,.13,0x507f75);
          if(side>0) {
            round(cabin,new THREE.SphereGeometry(.16,14,10),side*.72,1.64,z,0xd6a077);
            box(cabin,side*.72,1.13,z,.32,.56,.24,0x766593);
            box(cabin,side*.72,.95,z+.18,.31,.17,.33,0x766593);
          }
        }
      }
      box(cabin,0,1.08,2.47,1.93,.27,.50,0x294554);
      box(cabin,0,1.26,2.43,.72,.06,.30,0x66c8a2);
      const tray=new THREE.Group();
      cabin.add(tray);
      box(tray,0,0,0,.45,.035,.30,0xca9c65);
      round(tray,new THREE.CylinderGeometry(.06,.05,.15,12),.11,.09,0,0xfaf1d9);
      round(tray,new THREE.SphereGeometry(.08,12,8),-.09,.08,0,0xce8057);
      tray.visible=false;
      cabin.visible=false;
      mark(kind,x,z,{rig,cabin,shell,tray,range:3.35});
      return;
    }
    mark(kind,x,z,{rig});
  }
  vehicle('car',-1.5,5.7,0xd7764a);
  vehicle('taxi',3.8,-1.6,0xe9ae3d);
  locations.push({title:'taxiJob',x:3.8,z:-1.6});
  vehicle('bike',-5.1,5.7,0x2e9b87);
  box(scene, 19,-.04,-10,6.3,.07,22,0x666b73);
  for(let i=-20;i<=-2;i+=3) box(scene,19,.012,i,.17,.023,1.55,0xf6e5a4);
  vehicle('plane',19,-14,0xf0d18f);

  const marker = round(scene,new THREE.TorusGeometry(.51,.075,8,20),0,.09,0,0xffe068);
  marker.rotation.x=-Math.PI/2;
  marker.visible=false;

  buildDistricts(scene,{box,block,mark,locations});
  return {items,marker,cartRig,mother,floors,house,facade,interiors,locations,bounds,obstructed(x,z,floor=1) {
    if(floors.blocked(x,z,floor)) return true;
    if(floor!==1) return x < -14.8 || x > -3.2 || z < -15.2 || z > -5.8;
    return Math.abs(x)>bounds.x || Math.abs(z)>bounds.z || blockers.some(block => {
      if(!block.open) return Math.abs(x-block.x)<block.w/2+.26 && Math.abs(z-block.z)<block.d/2+.26;
      const {pivot,width}=block.leaf;
      const angle=pivot.rotation.y;
      const dx=x-pivot.position.x, dz=z-pivot.position.z;
      const along=dx*Math.cos(angle)-dz*Math.sin(angle);
      const across=dx*Math.sin(angle)+dz*Math.cos(angle);
      return along>-.26 && along<width+.22 && Math.abs(across)<.34;
    });
  }};
}
