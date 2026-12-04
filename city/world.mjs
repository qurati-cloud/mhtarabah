import * as THREE from '../runner/vendor/three.module.min.js';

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
  const mark = (kind, x, z, extra = {}) => items.push({kind, x, z, ...extra});
  const wall = (x, z, w, d, color, height = 2.65) => {
    const mesh = box(scene, x, height / 2, z, w, height, d, color);
    blockers.push({x,z,w,d});
    return mesh;
  };

  box(scene, 0, -.17, 0, 62, .24, 60, 0x9cba71);
  box(scene, 0, -.035, 0, 5.4, .07, 55, 0x56626b);
  box(scene, 0, -.035, 0, 58, .07, 5.4, 0x56626b);
  for (let i = -26; i <= 26; i += 4) {
    if (Math.abs(i) < 3) continue;
    box(scene, 0, .013, i, .10, .025, 1.7, 0xffe4a4);
    box(scene, i, .013, 0, 1.7, .025, .10, 0xffe4a4);
  }
  for (const edge of [-3.2, 3.2]) {
    box(scene, edge, .015, 0, .9, .07, 54, 0xe8d6ac);
    box(scene, 0, .015, edge, 56, .07, .9, 0xe8d6ac);
  }

  function room(x, z, color, doorColor, title) {
    const front = z + 3.5;
    box(scene, x, .015, z, 9, .08, 7.4, 0xe9cfa0);
    wall(x, z - 3.5, 9, .26, color);
    wall(x - 4.4, z, .26, 7, color);
    wall(x + 4.4, z, .26, 7, color);
    wall(x - 2.83, front, 3.15, .24, color, 1.3);
    wall(x + 2.83, front, 3.15, .24, color, 1.3);
    box(scene, x, 2.76, front, 8.9, .32, .42, doorColor);
    const pivot = new THREE.Group();
    pivot.position.set(x - 1.18, 0, front);
    scene.add(pivot);
    box(pivot, 1.17, 1.13, 0, 2.3, 2.26, .16, doorColor);
    round(pivot, new THREE.SphereGeometry(.09, 10, 8), 2.05, 1.1, .13, 0xffd16b);
    const door = {x,z:front,w:2.35,d:.20,open:false};
    blockers.push(door);
    mark('door', x, front, {pivot, door, title});
  }

  room(-9, -9, 0xffe1a3, 0x9e573d, 'home');
  room(9, -9, 0xe4ae80, 0x814542, 'shop');
  room(9, 13, 0xffeed0, 0x347c75, 'mosque');
  round(scene, new THREE.SphereGeometry(1.35, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    9, 3, 12.8, 0x489a82);
  round(scene, new THREE.CylinderGeometry(.44, .51, 4.9, 12), 13.2, 2.45, 9.6, 0xeee1bc);
  round(scene, new THREE.ConeGeometry(.55, 1.1, 12), 13.2, 5.27, 9.6, 0x347c75);

  box(scene, -11.3, .24, -10.8, 1.55, .43, 2.8, 0xf5ece6);
  box(scene, -11.3, .52, -11.2, 1.45, .17, 1.5, 0x668eaa);
  mark('sleep', -10.25, -10.65, {seatX:-11.3, seatZ:-10.8});
  box(scene, -7.1, .61, -9.9, 1.5, .11, 1.4, 0xac7047);
  for (const x of [-7.67,-6.53]) for (const z of [-10.45,-9.35]) box(scene,x,.30,z,.10,.60,.10,0x815036);
  const meal = round(scene, new THREE.SphereGeometry(.13, 10, 8), -7.46,.79,-9.7,0xd56c44);
  const cup = round(scene, new THREE.CylinderGeometry(.10,.08,.24,10), -6.75,.78,-9.7,0x54a6ca);
  mark('eat', -7.46, -9.15, {prop:meal});
  mark('drink', -6.75, -9.15, {prop:cup});

  for (const [kind,x,y,color] of [['shelfHigh',7,1.82,0xe47650],['shelfMiddle',9,1.05,0x65a8ad],['shelfLow',11,.43,0xe2a531]]) {
    box(scene, x, y - .2, -10.4, 1.7, .13, .72, 0x81583e);
    box(scene, x - .78, .72, -10.7, .13, 1.45, .15, 0xa27b53);
    const prop = box(scene, x, y, -10.35, .35,.28,.32,color);
    mark(kind,x,-9.5,{prop});
  }

  box(scene, 9,.06,12.8,4.6,.05,3.0,0x58a69d);
  for (const x of [7.5,9,10.5]) box(scene,x,.093,12.8,.06,.012,2.85,0xf0d29b);
  box(scene, 9,.55,11.6,.7,1.1,.42,0x9e653c);
  mark('listen',9,12.6);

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
  mark('bench',-12.2,15.9,{seatX:-12.2,seatZ:15.24});

  for (const [x,z] of [[-16,8],[-16,15],[-6,17],[-18,-10],[-9,-15],[15,-14],[14,5],[-5,22],[6,20],[20,9]]) {
    round(scene,new THREE.CylinderGeometry(.16,.24,1.7,9),x,.83,z,0x816144);
    round(scene,new THREE.DodecahedronGeometry(1.39),x,2.14,z,0x559452);
    round(scene,new THREE.DodecahedronGeometry(.92),x+.48,2.65,z-.32,0x7ca857);
  }

  function vehicle(kind,x,z,color) {
    const rig = new THREE.Group();
    rig.position.set(x,0,z);
    scene.add(rig);
    if(kind === 'car') {
      box(rig,0,.49,0,1.75,.69,2.85,color);
      box(rig,0,1,-.22,1.36,.47,1.12,0x95d5df);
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
      const hull=round(rig,new THREE.CapsuleGeometry(.47,2.4,6,12),0,.87,0,color);
      hull.rotation.x=Math.PI/2;
      box(rig,0,.77,.15,5.1,.14,.98,0xe9eeec);
      box(rig,0,1.19,-1.2,.13,.8,.55,0x3d838c);
      box(rig,0,1.18,.63,.55,.18,.64,0x89c4d4);
    }
    mark(kind,x,z,{rig});
  }
  vehicle('car',-1.5,5.7,0xd7764a);
  vehicle('bike',-5.1,5.7,0x2e9b87);
  box(scene, 19,-.04,-10,6.3,.07,22,0x666b73);
  for(let i=-20;i<=-2;i+=3) box(scene,19,.012,i,.17,.023,1.55,0xf6e5a4);
  vehicle('plane',19,-14,0xf0d18f);

  const marker = round(scene,new THREE.TorusGeometry(.51,.075,8,20),0,.09,0,0xffe068);
  marker.rotation.x=-Math.PI/2;
  marker.visible=false;

  return {items,marker,obstructed(x,z) {
    return Math.abs(x)>29 || Math.abs(z)>27 || blockers.some(block =>
      !block.open && Math.abs(x-block.x)<block.w/2+.26 && Math.abs(z-block.z)<block.d/2+.26);
  }};
}
