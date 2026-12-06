import * as THREE from '../runner/vendor/three.module.min.js';

import {slab} from './floors.mjs?v=335-city';

export function buildHouse(scene, {box, round, wall, block, mark, door}) {
  const originX = -9, originZ = -5.5;
  const plaster = 0xf6e6cb, oak = 0xae7851, sea = 0x45847f, white = 0xfff8e9;
  const b = (x,y,z,w,h,d,color) => box(scene,originX+x,y,originZ+z,w,h,d,color);
  const r = (geometry,x,y,z,color) => round(scene,geometry,originX+x,y,originZ+z,color);
  const w = (x,z,width,depth,color=plaster,height=1.22) =>
    wall(originX+x,originZ+z,width,depth,color,height);
  const obstacle = (x,z,width,depth) => block(originX+x,originZ+z,width,depth);
  const entrance = (x,z,width,title) => door(originX+x,originZ+z,width,oak,title);
  const action = (kind,x,z,extra={}) => mark(kind,originX+x,originZ+z,extra);
  const seat = (kind,x,z,seatX,seatZ) =>
    action(kind,x,z,{seatX:originX+seatX,seatZ:originZ+seatZ,seatY:.76});

  // The rooms form two wings around a straight, unobstructed entrance hall.
  slab(scene,box,-.015,.22,0xe9cda4);
  const rooms = [
    [-3.58,-2.45,0xd1a274], [3.58,-2.45,0xe0e2d2],
    [-3.58,-7.46,0xdbba8b], [3.58,-7.46,0xd1e5e1]
  ];
  for (const [x,z,color] of rooms) b(x,.078,z,4.90,.035,4.83,color);
  for (let i=1;i<=9;i++) {
    for (const x of [-3.58,3.58]) {
      b(x,.098,-i,.4 + (x < 0 ? 4.4 : 4.3),.005,.015,x < 0 ? 0xc19b76 : 0xc4c9bb);
    }
  }

  w(0,-10,12.44,.23,plaster,2.15);
  w(-6.11,-5,.23,10,plaster,1.45);
  w(6.11,-5,.23,10,plaster,1.45);
  for (const x of [-3.65,3.65]) {
    w(x,0,4.94,.25,0xe8d0aa,1.45);
    b(x,.10,.16,4.9,.14,.15,0xb69873);
  }
  b(0,.021,.63,2.7,.05,1.1,0xbfae91);
  b(0,.052,.42,1.15,.05,.45,0x4e8a70);
  entrance(0,0,2.15,'home');

  for (const x of [-3.58,3.58]) w(x,-5,5.02,.18);
  for (const x of [-1.1,1.1]) {
    w(x,-.60,.16,1.2);
    w(x,-3.85,.16,2.3);
    w(x,-8.51,.16,2.97);
  }

  // Interior doors pivot around the jambs and open onto the rooms.
  door(originX-1.1,originZ-5.91,1.48,oak,'bedroom',Math.PI/2,1);
  door(originX+1.1,originZ-5.91,1.48,sea,'bathroom',Math.PI/2);

  function windowAt(x,z,width) {
    b(x,1.57,z,width,1.06,.13,0x986e52);
    b(x,1.57,z+.075,width-.15,.91,.035,0x94c8d8);
    b(x,1.57,z+.105,.075,.91,.045,white);
    b(x,1.59,z+.105,width-.15,.06,.045,white);
    b(x,1.02,z+.13,width+.22,.10,.36,white);
  }
  windowAt(-3.7,-9.86,2.0);
  windowAt(3.7,-9.86,1.43);
  windowAt(-3.65,.084,2.3);
  windowAt(3.65,.084,2.0);

  // Living room: fitted rug, couch, pillows, television, table and floor lamp.
  b(-3.58,.113,-2.55,3.3,.026,2.68,0x35796f);
  b(-3.58,.129,-2.55,2.99,.014,2.40,0x6da299);
  b(-4.35,.42,-3.99,2.30,.54,.87,0xc98660);
  b(-4.35,.81,-4.35,2.30,.69,.20,0xc98660);
  for (const x of [-5.43,-3.26]) b(x,.63,-4.0,.18,.44,.88,0xd8a180);
  for (const x of [-4.95,-4.24,-3.62]) b(x,.71,-4.18,.43,.39,.15,x === -4.24 ? 0xf5d5a0 : 0xe7ad8c);
  obstacle(-4.35,-4.02,2.30,.87);
  seat('bench',-4.35,-3.28,-4.35,-3.95);
  b(-4.56,.34,-2.04,1.20,.11,.62,oak);
  obstacle(-4.56,-2.04,1.2,.62);
  for (const x of [-5.04,-4.08]) b(x,.19,-2.04,.09,.34,.48,0x785746);
  b(-3.40,.29,-.55,2.18,.45,.50,0x82614b);
  b(-3.4,.88,-.54,1.42,.79,.09,0x273839);
  const screen=b(-3.4,.88,-.602,1.32,.70,.026,0x4b6667);
  obstacle(-3.4,-.55,2.18,.50);
  action('television',-3.32,-1.14,{screen,range:1.25});
  for(const x of [-4.42,-2.38]) b(x,.52,-.53,.06,.35,.39,0xcdae82);
  r(new THREE.CylinderGeometry(.19,.24,.15,12),-5.56,.16,-3.08,0x6e5a50);
  r(new THREE.CylinderGeometry(.035,.035,1.04,12),-5.56,.73,-3.08,0xb28a59);
  r(new THREE.CylinderGeometry(.20,.34,.32,16),-5.56,1.33,-3.08,0xffdf9d);

  // Kitchen: cabinetry, oven, fridge, sink, dining chairs and food.
  b(5.55,.62,-2.74,.87,1.05,3.35,sea);
  b(5.49,1.185,-2.74,1.0,.10,3.40,white);
  obstacle(5.55,-2.74,.87,3.35);
  for(const z of [-1.63,-2.45,-3.31]) b(5.08,.88,z,.064,.052,.25,0xd7ae6b);
  b(5.52,1.24,-2.04,.49,.054,.55,0x869b9c);
  b(5.52,1.273,-2.04,.36,.027,.39,0x5b7375);
  r(new THREE.CylinderGeometry(.034,.034,.29,12),5.83,1.39,-2.04,0x9eb4b6);
  b(5.49,1.25,-3.20,.62,.045,.74,0x31393b);
  for(const x of [5.35,5.63]) for(const z of [-3.02,-3.39])
    r(new THREE.CylinderGeometry(.10,.10,.025,12),x,1.28,z,0x59585b);
  b(5.04,.60,-3.22,.043,.53,.70,0x3b4143);
  b(4.53,1.06,-4.39,.93,1.99,.77,white);
  b(4.73,1.45,-3.98,.046,.25,.041,0xa4947d);
  b(4.73,.82,-3.98,.046,.25,.041,0xa4947d);
  obstacle(4.53,-4.39,.93,.77);
  action('fridge',4.53,-3.55,{life:true,range:1.1});
  action('cookMeal',4.64,-3.2,{life:true,range:.85});
  const tableX=3.23, tableZ=-2.73;
  b(tableX,.72,tableZ,1.43,.11,1.11,oak);
  obstacle(tableX,tableZ,1.43,1.11);
  for (const x of [2.66,3.81]) for (const z of [-3.13,-2.32])
    b(x,.39,z,.092,.69,.10,0x765845);
  for (const x of [2.18,4.25]) {
    b(x,.39,tableZ,.39,.12,.43,0x957957);
    obstacle(x,tableZ,.39,.43);
  }
  const meal = r(new THREE.SphereGeometry(.13,12,8),2.87,.85,-2.52,0xdc7654);
  const cup = r(new THREE.CylinderGeometry(.10,.08,.24,12),3.57,.88,-2.52,0x62a6c1);
  r(new THREE.CylinderGeometry(.23,.206,.045,20),2.87,.793,-2.52,white);
  action('eat',2.86,-1.88,{prop:meal,range:1.22});
  action('drink',3.59,-1.88,{prop:cup,range:1.22});

  // Bedroom: wardrobe, bedside table, carpet and an interactive bed.
  b(-3.56,.114,-7.9,3.53,.024,3,0xa99ab4);
  b(-4.52,.29,-8.45,1.66,.43,2.63,0x795c59);
  b(-4.52,.527,-8.45,1.57,.20,2.53,0xf8eee5);
  b(-4.52,.67,-8.06,1.55,.13,1.72,0x819eb4);
  b(-4.52,.69,-9.34,.94,.14,.46,white);
  b(-4.52,.64,-9.73,1.72,1.16,.15,0x836558);
  obstacle(-4.52,-8.45,1.66,2.63);
  seat('sleep',-3.45,-8.2,-4.52,-8.45);
  b(-2.89,.49,-9.17,.62,.77,.7,oak);
  b(-2.89,.96,-9.17,.11,.34,.11,0x7d745c);
  r(new THREE.CylinderGeometry(.13,.22,.23,15),-2.89,1.12,-9.17,0xffdaa3);
  b(-4.44,.98,-5.53,2.0,1.86,.60,0xc99869);
  for(const x of [-4.60,-4.31]) b(x,1.01,-5.21,.06,.27,.05,0x93643e);
  obstacle(-4.44,-5.53,2.0,.60);
  action('wardrobe',-4.44,-4.75,{life:true,range:.9});

  // Bathroom: patterned tiles, sink, mirror, shower and towel rail.
  for(let x=1.46;x<5.9;x+=.56) for(let z=-9.74;z<-5.20;z+=.56)
    b(x,.105,z,.51,.012,.51,((Math.round((x+z)/.56)&1) ? 0xd5ebe7 : 0xbddbd8));
  b(5.41,.59,-8.78,.80,.94,.90,0x75a9a6);
  b(5.41,1.12,-8.78,.87,.11,.96,white);
  r(new THREE.CylinderGeometry(.30,.24,.045,16),5.39,1.187,-8.77,0xa9c5c0);
  obstacle(5.41,-8.78,.80,.90);
  action('washHands',4.60,-8.78,{range:.95});
  b(6.0,1.66,-8.78,.09,.80,.58,0x849ea1);
  b(3.4,.18,-9.0,1.45,.15,1.38,white);
  b(4.13,.89,-9.0,.06,1.31,1.2,0xb2d4de);
  b(3.36,.88,-9.63,1.35,1.29,.065,0xc3dfdf);
  r(new THREE.CylinderGeometry(.06,.06,.12,10),3.45,1.46,-9.53,0x889d9c);
  obstacle(3.4,-9.0,1.45,1.38);
  action('shower',3.4,-8.02,{range:.92});
  b(5.55,.47,-6.23,.60,.62,.54,white);
  r(new THREE.SphereGeometry(.32,12,8),5.35,.33,-6.39,white).scale.y=.65;
  obstacle(5.42,-6.27,.70,.65);
  b(5.94,1.12,-7.0,.11,.48,.43,0xe4ac89);
}
