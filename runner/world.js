import * as THREE from './vendor/three.module.min.js';
import { laneWidth, obstacles, powerups, attractedPlayer } from './simulation.js';
import {roadX,forkOffset,climateAt,trackFeatures, nextSigns, adSignOpacity, roadSignOpacity, adLines, adForDistance, railwayScene} from './track.js';

import {districtCount, districtModel, roadsidePhrases, makeTextPanel, roadsideBoard, advertisingBoard, advertisingHeight, advertisingAllowed} from './district.js';

const box = new THREE.BoxGeometry(1, 1, 1);
const sphere = new THREE.SphereGeometry(1, 18, 12);
const wheel = new THREE.CylinderGeometry(1, 1, 1, 12);
const disk = new THREE.CircleGeometry(1, 20);
const materials = new Map();
const material = color => {
  if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({color, roughness: 0.78}));
  return materials.get(color);
};
function part(parent, geometry, color, x, y, z, width, height, depth) {
  const mesh = new THREE.Mesh(geometry, typeof color === 'number' ? material(color) : color);
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  parent.add(mesh);
  return mesh;
}
const block = (parent, color, x,y,z,w,h,d) => part(parent, box, color, x,y,z,w,h,d);
const oval = (parent, color, x,y,z,w,h,d) => part(parent, sphere, color, x,y,z,w,h,d);
const shadowMat = new THREE.MeshBasicMaterial({color: 0x102229, transparent: true, opacity: 0.23, depthWrite: false});
const starMat = new THREE.MeshStandardMaterial({
  color: 0xffc335, metalness: 0.35, roughness: 0.34, emissive: 0x9c5503, emissiveIntensity: 0.35
});
const goldenMat = new THREE.MeshStandardMaterial({
  color:0xfff2ac, emissive:0xffc432, emissiveIntensity:1.25, metalness:.18, roughness:.24
});
const goldenSpark = new THREE.MeshBasicMaterial({color:0xfff6cf,fog:false});
const starShape = new THREE.Shape();
for (let i = 0; i < 10; i++) {
  const angle = Math.PI / 2 + i * Math.PI / 5;
  const radius = i % 2 ? 0.19 : 0.42;
  const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
  if (i) starShape.lineTo(x, y); else starShape.moveTo(x, y);
}
starShape.closePath();
const starGeo = new THREE.ExtrudeGeometry(starShape, {depth: 0.12, bevelEnabled: true,
  bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, steps: 1});
const ringGeo = new THREE.TorusGeometry(0.47, 0.012, 6, 24);
const ringMat = new THREE.MeshBasicMaterial({color: 0xffd479});

function shadow(parent, width, length) {
  const mark = part(parent, disk, shadowMat, 0, 0.018, 0, width, length, 1);
  mark.rotation.x = -Math.PI / 2;
  return mark;
}

function tree(group, x, z, variant) {
  block(group, 0x8c6349, x, .7, z, .23, 1.4, .23);
  oval(group, variant ? 0x548d62 : 0x447d55, x, 1.74, z, .78, .92, .69);
  oval(group, 0x70a46c, x-.31, 1.87, z, .51, .62, .53);
}

function waterfrontSegment(index,region=0) {
  const segment = new THREE.Group();
  block(segment, 0x515967, 0, -.13, 0, 9.4, .24, 24);
  for (const side of [-1, 1]) {
    block(segment, 0xf0e0ba, side * 5.77, -.04, 0, 2.14, .29, 24);
    block(segment, 0xcfd5ce, side * 4.75, .09, 0, .19, .17, 24);
    block(segment, 0xeddfbf, side * 1.43, .002, -6, .045, .015, 4.5);
    block(segment, 0xeddfbf, side * 1.43, .002, 6, .045, .015, 4.5);
    for (const z of [-7.2, 5.5]) {
      block(segment, 0x355a64, side * 5.2, 1.05, z, .12, 2.1, .12);
      block(segment, 0xffecb4, side * 5.2, 2.12, z, .36, .16, .31);
    }
  }
  block(segment, [0x25859e,0x64854d,0xd4b078,0xe1e8eb,0x789477][region], -12.25, -.29, 0, 11.1, .12, 24);
  block(segment, 0x9ed5d6, -7.2, .36, 0, .15, .1, 24);
  for (const z of [-9,-3,3,9]) {
    block(segment, 0xd2dfd9, -7.2, .19, z, .15, .42, .14);
    block(segment, index % 2 ? 0x75b4bf : 0x5faab9, -10.6, -.221, z, 2.2, .018, .21);
  }
  if(region===0){tree(segment,-6.37,-3.7,index%2);}else if(region===1){for(let j=0;j<5;j++)tree(segment,-8-j%2*3,-10+j*4,j%2);}else if(region===2){for(let j=0;j<3;j++)oval(segment,0xc39b65,-11,-.1,-8+j*8,4,1.6,3);}else if(region===3){for(let j=0;j<3;j++){oval(segment,0x8499a5,-12,1,-8+j*8,4,4,4);oval(segment,0xe9f1f5,-12,3,-8+j*8,2.2,2,2.2);}}else{for(let j=0;j<3;j++){block(segment,0xc6ae8c,-10,1,-8+j*8,3,2,3);block(segment,0x8c6150,-10,2.1,-8+j*8,3.3,.25,3.3);}}
  tree(segment, 6.2, 6, index % 2);
  return segment;
}

const groundedFoot=p=>p.y===0||p.support;
function disposeAvatar(model){const shared=new Set([box,sphere,wheel,disk,ringGeo,starGeo]);const sharedM=new Set([...materials.values(),shadowMat,starMat,goldenMat,goldenSpark,ringMat]);model.group.traverse(o=>{if(o.geometry&&!shared.has(o.geometry))o.geometry.dispose();if(o.material&&!sharedM.has(o.material))o.material.dispose();});}
function applyClothingStyle(model,style){const width=style==='formal'?1.10:style==='sportwear'?.91:style==='classic'?1.04:1;model.robeMesh.scale.x=width;model.robeMesh.scale.z=.72*(style==='formal'?1.06:1);model.hem.scale.x=width;model.hem.scale.z=model.robeMesh.scale.z;for(const [id,detail] of Object.entries(model.styleDetails))detail.visible=id===style;}
function styleShoe(foot,color,style){const shoe=foot.userData.shoe;if(!shoe)return;shoe.material.color.set(color||'#30343b');shoe.scale.set(style==='shoe_formal'?.09:.105,style==='shoe_boot'?.13:.075,style==='shoe_formal'?.22:.19);if(foot.userData.sole)foot.userData.sole.visible=style==='shoe_sport'||style==='shoe_boot';}
function ridePose(kind){return ({bike:{height:.48,foot:.30,z:.04},motorcycle:{height:.48,foot:.35,z:.20},scooter:{height:.26,foot:.48,z:.10},suv:{height:.56,foot:.35,z:0},pickup:{height:.49,foot:.35,z:0},sport:{height:.29,foot:.35,z:0}})[kind]||{height:.38,foot:.35,z:0};}
function makeAvatar(avatar, selectedRide=null) {
  const skin = 0xb97853, girl = avatar === 'habiba';
  const cloth = girl ? 0x9857a7 : 0x193a6b;
  const trim = girl ? 0xd998d4 : 0xecb752;
  const group = new THREE.Group();
  const ground = shadow(group, .43, .56);
  const body = new THREE.Group();
  group.add(body);
  const torso = new THREE.Group();
  body.add(torso);
  const robe = new THREE.CylinderGeometry(.27, girl ? .45 : .41, 1.16, 18);
  const robeMesh=part(torso, robe, cloth, 0, .795, 0, 1, 1, .72);
  oval(torso, girl ? trim : 0x352825, 0, 1.63, .02, .255, .274, .225);
  oval(torso, skin, 0, 1.61, -.1, .202, .21, .13);
  if (girl) {
    oval(torso, trim, 0, 1.39, .028, .265, .17, .21);
    oval(torso, cloth, .04, 1.24, .159, .175, .16, .076);
  } else {
    part(torso,new THREE.CylinderGeometry(.218,.245,.17,24),0xf2eee0,0,1.81,.008,1,1,.95);
    oval(torso,0xf2eee0,0,1.89,.008,.218,.052,.207);
  }
  const hem=part(torso,new THREE.CylinderGeometry(girl?.45:.41,girl?.45:.41,.045,24),trim,0,.245,0,1,1,.72);
  if(!girl){block(torso,trim,0,1.14,-.19,.035,.34,.018);for(let i=0;i<3;i++)oval(torso,trim,0,1.25-i*.10,-.21,.024,.024,.014);}
  const styleDetails={};for(const style of ['classic','formal','sportwear']){const detail=new THREE.Group();torso.add(detail);detail.visible=false;styleDetails[style]=detail;if(style==='classic'){block(detail,trim,0,.83,.23,.045,.62,.025);}if(style==='formal'){for(const side of [-1,1])block(detail,trim,side*.17,.95,.22,.035,.52,.025);block(detail,trim,0,.45,.26,.48,.035,.025);}if(style==='sportwear'){for(const side of [-1,1])block(detail,0xe5e9ea,side*.22,.68,.20,.035,.86,.025);}}
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(side * .29, 1.31, .02);
    torso.add(arm);
    oval(arm, cloth, 0, -.19, 0, .128, .26, .125);
    oval(arm, trim, 0, -.34, 0, .106, .045, .106);
    oval(arm, skin, 0, -.408, 0, .075, .084, .075);
    arms.push(arm);
  }
  const trail = oval(body, 0x56d9f5, 0, .33, .33, .22, .32, .16);
  const aura = part(body, ringGeo, new THREE.MeshBasicMaterial({color:0x84e8af}), 0, .84, 0, 1.62, 1.96, 1);
  const feet=[];for(const side of [-1,1]){const foot=new THREE.Group();body.add(foot);foot.position.set(side*.17,.12,.02);const shoe=oval(foot,0x30343b,0,0,0,.105,.075,.19);shoe.material=shoe.material.clone();foot.userData.shoe=shoe;const sole=oval(foot,0x999999,0,-.052,0,.11,.025,.195);foot.userData.sole=sole;feet.push(foot)}
  const rides={};
  for(const kind of ['bike','scooter','car','sport','motorcycle','suv','sedan','hatchback','pickup']){
    if(selectedRide!==null&&kind!==selectedRide)continue;
    const ride=new THREE.Group();body.add(ride);rides[kind]=ride;ride.visible=false;
    const car=['car','sport','suv','sedan','hatchback','pickup'].includes(kind), sport=kind==='sport', bike=kind==='bike';
    const paint=sport?0xc83b42:kind==='motorcycle'?0x404b68:car?0x287ab5:0x329c88;
    ride.userData.paint=paint;ride.userData.jets=[];for(const x of car?[-.29,.29]:[0]){const jet=new THREE.Group();jet.position.set(x,.23,0);ride.add(jet);jet.visible=false;const outer=part(jet,new THREE.ConeGeometry(.15,.64,16),new THREE.MeshBasicMaterial({color:0xff7924,transparent:true,opacity:.88,depthWrite:false}),0,-.30,0,1,1,1);outer.rotation.z=Math.PI;outer.renderOrder=2;const inner=part(jet,new THREE.ConeGeometry(.075,.43,12),new THREE.MeshBasicMaterial({color:0xffed9a,transparent:true,opacity:.95,depthWrite:false}),0,-.18,0,1,1,1);inner.rotation.z=Math.PI;inner.renderOrder=3;ride.userData.jets.push(jet);}ride.userData.wheels=[];ride.userData.pedals=[];
    for(const z of [-.55,.55])for(const side of car?[-1,1]:[0]){
      const axle=new THREE.Group();axle.position.set(side*.43,.24,z);ride.add(axle);
      const wheel=part(axle,new THREE.CylinderGeometry(.23,.23,car?.17:.09,24),0x242932,0,0,0,1,1,1);wheel.rotation.z=Math.PI/2;
      const hub=part(axle,new THREE.CylinderGeometry(.14,.14,car?.18:.10,16),0xbfc9cf,0,0,0,1,1,1);hub.rotation.z=Math.PI/2;
      for(let j=0;j<3;j++){const spoke=block(axle,0x59636b,0,0,0,.19,.035,.29);spoke.rotation.x=j*Math.PI/3;}
      ride.userData.wheels.push(axle);
    }
    block(ride,paint,0,.35,0,car?1.05:.18,.20,1.35);
    if(car){
      block(ride,0x343b42,0,.31,-.78,.86,.12,.08);block(ride,0x343b42,0,.31,.78,.86,.12,.08);for(const side of [-1,1]){block(ride,0x34414b,side*.55,.58,-.12,.12,.075,.14);block(ride,0xb5c0c7,side*.53,.48,.13,.025,.045,.14);}
      oval(ride,paint,0,.48,-.48,.54,sport?.18:.25,.36);
      oval(ride,paint,0,.48,.48,.54,.17,.36);
      block(ride,0x263a49,0,.58,.15,.69,.16,.40);
      for(const side of [-1,1]){block(ride,0xffefbd,side*.34,.48,-.77,.22,.10,.05);block(ride,0xb62b35,side*.34,.48,.77,.22,.10,.05);}
      if(kind==='suv'){block(ride,paint,0,.67,.12,1.04,.45,1.12);block(ride,0x344d60,0,.91,.12,.92,.22,.96);block(ride,paint,0,1.05,.12,1,.08,1.02);for(const side of [-1,1])block(ride,0x30343b,side*.42,1.12,.12,.06,.06,.95);}else if(kind==='sedan'){oval(ride,0x344d60,0,.72,.02,.46,.28,.43);block(ride,paint,0,.91,.02,.66,.06,.48);}else if(kind==='hatchback'){block(ride,paint,0,.65,.30,.94,.38,.66);block(ride,0x344d60,0,.86,.26,.85,.22,.58);block(ride,paint,0,.99,.26,.91,.07,.65);}else if(kind==='pickup'){block(ride,0x30343b,0,.49,.43,.75,.07,.55);for(const side of [-1,1])block(ride,paint,side*.46,.62,.43,.10,.24,.62);block(ride,paint,0,.62,.75,.92,.24,.08);block(ride,0x344d60,0,.79,-.15,.78,.30,.43);}else if(sport){block(ride,paint,0,.72,.65,.98,.07,.20);for(const side of [-1,1])block(ride,paint,side*.34,.62,.65,.06,.22,.06);}if(kind==='sedan'||kind==='car'){block(ride,paint,0,.52,.67,.88,.09,.23);}if(kind==='hatchback'){block(ride,0x344d60,0,.83,.61,.72,.22,.045);}if(kind==='suv'){block(ride,0x30343b,0,.40,-.81,.76,.15,.06);}if(kind==='pickup'){block(ride,0x30343b,0,.43,.76,.76,.06,.10);}if(sport){for(const side of [-1,1])block(ride,0x30343b,side*.49,.37,.05,.07,.12,.48);}const steering=part(ride,ringGeo,0x303a42,0,.82,-.29,.32,.32,1);steering.rotation.x=-.5;
    }else{
      block(ride,0x424955,0,.66,-.48,.09,.72,.09);
      block(ride,0x424955,0,1,-.48,.58,.08,.08);
      if(kind!=='scooter'){oval(ride,0x303740,0,.65,.18,.17,.07,.20);oval(ride,paint,0,.49,-.04,.17,.19,.28);}
      if(kind==='scooter'){block(ride,paint,0,.34,.10,.38,.09,.86);oval(ride,paint,0,.49,-.45,.23,.20,.23);}if(kind==='motorcycle'){oval(ride,paint,0,.61,-.13,.31,.24,.38);block(ride,0x9da5ad,0,.38,.12,.31,.24,.36);oval(ride,0xffe9b2,0,.78,-.58,.15,.14,.07);block(ride,0xaeb7be,.19,.29,.30,.08,.09,.58);}if(kind==='scooter'){block(ride,0x30343b,0,.40,.12,.30,.035,.65);}if(kind==='motorcycle'){block(ride,0x30343b,0,.70,.21,.26,.07,.27);}if(bike){const frame=block(ride,paint,0,.48,.05,.08,.08,.76);frame.rotation.x=.35;for(const side of [-1,1]){const pedal=new THREE.Group();pedal.position.set(side*.17,.30,.04);ride.add(pedal);block(pedal,0x414a53,0,.12,0,.045,.24,.045);block(pedal,0x252d35,side*.07,.24,0,.18,.045,.10);ride.userData.pedals.push(pedal);}}
    }
  }
  for(const [kind,ride] of Object.entries(rides)){const paint=ride.userData.paint;ride.userData.paintMaterials=[];ride.traverse(o=>{if(o.isMesh&&o.material?.color?.getHex()===paint){o.material=o.material.clone();ride.userData.paintMaterials.push(o.material)}});}
  const clothing=[];torso.traverse(o=>{if(o.isMesh&&o.material?.color?.getHex()===cloth){o.material=o.material.clone();clothing.push(o.material)}});return {group, body, torso, arms, ground, trail, aura,clothing,cloth,rides,feet,styleDetails,robeMesh,hem};
}

function makeHazard(kind) {
  const group = new THREE.Group();
  if (Object.hasOwn(powerups, kind)) {
    const {color} = powerups[kind];
    const rim = new THREE.MeshBasicMaterial({color});
    part(group, ringGeo, rim, 0, 0, 0, 1.45, 1.45, 1.45);
    if (kind === 'flight') {
      for (const side of [-1,1]) {
        const fin = block(group, color, side*.21, -.05, 0, .44, .13, .18);
        fin.rotation.z = side*.52;
      }
      oval(group, 0xf7fcff, 0, .08, 0, .12, .33, .13);
    } else if (kind === 'magnet') {
      for (const side of [-1,1]) {
        block(group, color, side*.18, .035, 0, .14, .41, .15);
        block(group, 0xf7fcff, side*.18, .26, 0, .14, .11, .15);
      }
      block(group, color, 0, -.20, 0, .43, .14, .15);
    } else if (kind === 'golden') {
      part(group,starGeo,goldenMat,0,.04,-.09,1.28,1.28,1);
      const badge = part(group,new THREE.PlaneGeometry(.59,.20),panelMaterial('×2',false),
        0,-.59,.13,1,1,1);
      badge.material.side = THREE.DoubleSide;
      group.userData.sparkles = [[-.51,.47],[.56,.26],[.44,-.40]].map(([x,y]) =>
        part(group,ringGeo,goldenSpark,x,y,.04,.19,.19,1));
    } else if (kind === 'shoes') {
      for (const side of [-1,1]) {
        oval(group,0xf5eaff,side*.18,0,0,.13,.2,.075);
        block(group,color,side*.18,-.15,.04,.24,.07,.08);
      }
    } else {
      const emblem = block(group, color, 0, 0, 0, .47, .47, .12);
      emblem.rotation.z = Math.PI/4;
    }
    return {group};
  }
  if (kind === 'roadworks') {
    block(group, 0xef823d, 0, .43, 0, 2.25, .86, .85);
    block(group, 0xf4dca0, 0, .64, .438, 2.02, .13, .03);
    block(group, 0x3c414c, 0, .1, 0, 2.27, .17, 1.25);
    for (const side of [-1,1]) oval(group, 0xffc15f, side*.85, .84, 0, .14, .12, .14);
    return {group};
  }
  if (kind === 'star') {
    part(group, starGeo, starMat, 0, 0, -.06, 1, 1, 1);
    part(group, ringGeo, ringMat, 0, 0, 0, 1, 1, 1);
    return {group};
  }
  if(kind==='liftBridge'){block(group,0x647a87,0,.6,0,2.24,1.2,8);block(group,0xd9b05b,0,1.22,0,2.24,.06,8);for(let z=-3.5;z<4;z+=1)block(group,0x485b68,0,1.26,z,2.2,.035,.08);return {group};}
  if(kind==='lowTunnel'){for(const side of [-1,1])block(group,0x526c7c,side*1.1,.82,0,.15,1.64,3.2);block(group,0xe8b45c,0,1.38,0,2.45,.68,3.2);for(const z of [-1.5,1.5])block(group,0x354a58,0,1.38,z,2.45,.16,.12);return {group};}
  if (kind === 'bar' || kind === 'roofBar') {
    for (const side of [-1, 1]) block(group, 0xecb350, side * 1.1, .79, 0, .14, 1.58, .25);
    block(group, 0xfdc85e, 0, 1.35, 0, 2.46, .58, .28);
    for (const i of [-2,-1,0,1,2]) {
      const stripe = block(group, 0x4a3d35, i*.43, 1.35, .152, .15, .46, .03);
      stripe.rotation.z = -.43;
    }
    return {group};
  }
  if(kind==='pit'){block(group,0x202a32,0,.025,0,2.3,.05,2.8);for(const z of [-1.4,1.4])block(group,0xe7ae43,0,.07,z,2.3,.12,.14);return {group};}
  if(kind==='launcher'){block(group,0x274b63,0,.48,0,2.1,.96,14);block(group,0x45b9d0,0,1.05,0,2.1,.2,14);for(let z=-6.3;z<=6.3;z+=.9){const a=block(group,0xffd65a,0,1.16,z,1.65,.035,.22);a.rotation.y=.3;}return {group};}
  if(kind==='truck'){
    const {length,height}=obstacles[kind];const w=2.1;
    shadow(group,1.2,length*.52);
    block(group,0x344653,0,.43,0,w,.36,length);
    block(group,0x547e99,0,1.46,-1.7,w,height-.58,length-3.4);
    block(group,0x7898ad,0,height-.06,-1.7,w,.12,length-3.4);
    block(group,0xc65c42,0,1.46,length/2-1.7,w,height-.58,3.4);
    block(group,0x344e61,0,1.73,length/2-.04,w-.25,.55,.08);
    for(const side of [-1,1]){
      for(const z of [-length/2+2,-length/2+3,-length/2+4,0,length/2-4,length/2-1]){
        const tire=part(group,wheel,0x26323c,side*1.02,.31,z,.30,.24,.30);tire.rotation.z=Math.PI/2;
      }
      for(let z=-length/2+1;z<length/2-4;z+=2)block(group,0x41677e,side*1.055,1.46,z,.035,1.58,.055);
      block(group,0xf5c46a,side*.75,.63,length/2+.04,.28,.18,.08);
    }
    return {group};
  }
  const bus = obstacles[kind].roof;
  const {height, length} = obstacles[kind];
  const width = bus ? 1.96 : 1.76;
  const paint = kind === 'longBus' ? 0xcf7659 : bus ? 0xeac158 : 0x24a897;
  shadow(group, width * .58, length * .57);
  block(group, paint, 0, .52, 0, width, .73, length);
  block(group, paint, 0, (height + .77)/2, bus ? -.04 : -.20, width-.10, height-.77, length-(bus ? .11 : 1.0));
  block(group, 0x3c5c6c, 0, bus ? 1.43 : .94, bus ? length / 2 - .08 : .72, width-.27, bus ? .63 : .23, .055);
  block(group, 0x293d4b, 0, .34, length/2, width*.94, .13, .09);
  for (const side of [-1, 1]) {
    for (const z of [-length*.34, length*.34]) {
      const tire = part(group, wheel, 0x26323c, side*(width/2-.01), .28, z, .26, .22, .26);
      tire.rotation.z = Math.PI/2;
    }
    block(group, 0xe67367, side*width*.34, .64, length/2+.02, .26, .125, .055);
    for (const z of bus ? Array.from({length: Math.floor(length)}, (_,i) => i - (Math.floor(length)-1)/2) : [-.35, .5]) {
      block(group, 0x466c7b, side*(width/2-.04), bus ? 1.46 : .94, z,
        .03, bus ? .58 : .18, bus ? .84 : .63);
    }
  }
  return {group};
}

function roadFeature({kind,style,length,wall,trim,start},config) {
  const opening=z=>forkOffset(start+z,1,config)>.15;
  const group = new THREE.Group();
  const color = new THREE.Color(wall).getHex();
  const accent = new THREE.Color(trim).getHex();
  if (kind === 'bridge') {
    block(group, style === 'harbor' ? 0x247e9e : 0x925b46, 0, -.39, -length/2, 40, .6, length);
    block(group, 0x546474, 0, .02, -length/2, 9.65, .14, length);
    for (const side of [-1,1]) {
      for (let z=2; z<length-2; z+=6) block(group,0xffe7a9,side*1.43,.1,-z,.05,.02,2.9);
      for(let z=0;z<length;z+=2)if(side<0||!opening(z+1))block(group,accent,side*4.93,.97,-z-1,.1,.15,Math.min(2,length-z));
      for (let z=1; z<length; z+=4) if(side<0||!opening(z)) block(group, color, side*4.93, .56, -z, .18, 1.12, .17);
      for (const z of [8,length-8]) if(side<0||!opening(z)) block(group, color, side*5.15, 3.15, -z, .52, 6.3, .53);
      for (let z=9; z<length-8; z+=4) {
        const height = 2 + Math.abs(z-length/2)/length*7;
        if(side<0||!opening(z))block(group, accent, side*5.1, height/2, -z, .055, height, .055);
      }
    }
    for (const z of [8,length-8]) block(group, accent, 0, 6.1, -z, 10.7, .23, .42);
    return group;
  }
  const roof = new THREE.Group();
  group.add(roof);
  const transparent = new THREE.MeshStandardMaterial({color:0x8fcfe8,transparent:true,opacity:.29,depthWrite:false});
  for (const side of [-1,1]) {
    for(let z=0;z<length;z+=2){if(side>0&&opening(z+1))continue;const d=Math.min(2,length-z);block(group,color,side*5.28,2.1,-z-d/2,.55,4.2,d);block(group,accent,side*4.97,1.25,-z-d/2,.06,.13,d);}
  }
  if (style === 'arch') {
    const canopy = new THREE.CylinderGeometry(5.3,5.3,length,20,1,true,0,Math.PI);
    const ceiling = new THREE.Mesh(canopy,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide}));
    canopy.rotateZ(Math.PI/2).rotateY(Math.PI/2);
    ceiling.position.set(0,2,-length/2);
    roof.add(ceiling);
  } else {
    block(roof, style === 'glass' ? transparent : color, 0, 6.95, -length/2, 11.2, .35, length);
  }
  for (let z=0; z<=length; z+= style === 'metro' ? 6 : 9) {
    if (style === 'arch') {
      const arch = new THREE.TorusGeometry(5.15,.16,8,26,Math.PI);
      part(roof,arch,accent,0,2,-z,1,1,1);
    } else {
      block(roof,accent,0,6.62,-z,10.8,.2,.28);
      for (const side of [-1,1]) if(side<0||!opening(z)) block(group,accent,side*5.15,4,-z,.23,5,.28);
    }
    for (const side of [-1,1]) block(roof,0xfff0b5,side*3.26,5.9,-z,1.12,.07,.25);
  }
  group.userData.roof = roof;
  return group;
}

function billboardMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.scale(2,2);
  function paint(ad){
  ctx.fillStyle = '#122b48';
  ctx.fillRect(0,0,1024,256);
  ctx.strokeStyle = '#ffd37e';
  ctx.lineWidth = 12;
  ctx.strokeRect(9,9,1006,238);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff8e7';
  ctx.font = 'bold 94px Arial';
  ctx.fillText(ad?.line1??adLines[0],512,105,980);
  ctx.fillStyle = '#ffd37e';
  ctx.font = 'bold 80px Arial';
  ctx.fillText(ad?.line2??adLines[1],512,207,980);
  }
  paint(window.mhRunnerAd);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  let previous;map.userData.refresh=distance=>{const ad=adForDistance(distance);const key=JSON.stringify(ad||null);if(key===previous)return;previous=key;paint(ad);map.needsUpdate=true;if(ad?.image){const img=new Image();img.onload=()=>{if(previous!==key)return;ctx.fillStyle='#122b48';ctx.fillRect(0,0,1024,256);const scale=Math.min(1000/img.width,232/img.height);ctx.drawImage(img,512-img.width*scale/2,128-img.height*scale/2,img.width*scale,img.height*scale);map.needsUpdate=true};img.src=ad.image;}};
  return new THREE.MeshBasicMaterial({map,fog:false,depthTest:true,depthWrite:true});
}
function fadeSign(group, opacity) {
  group.traverse(node=>{
    if (!node.isMesh) return;
    node.material.opacity = opacity;
    const transparent = opacity < 1 || !node.material.depthTest;
    if (node.material.transparent !== transparent) {
      node.material.transparent = transparent;
      node.material.depthWrite = node.material.depthTest && !transparent;
      node.material.needsUpdate = true;
    }
  });
}
function makeBillboard(face) {
  const group = new THREE.Group();
  const {width,height,centerY} = advertisingBoard;
  const postHeight = centerY-height/2;
  const posts = [-1,1].map(side=>block(group,0x315063,side*6.45,postHeight/2,0,.25,postHeight,.36));
  const board = part(group,new THREE.PlaneGeometry(width,height),face.clone(),0,centerY,.05,1,1,1);
  board.renderOrder = 20;
  posts.forEach(post=>{post.material = post.material.clone();});
  group.userData = {posts,board};
  return group;
}

function railway() {
  const track = new THREE.Group();
  block(track,0x6a706b,-12,-.01,0,3.4,.16,168);
  for(const side of [-1,1]) block(track,0xc9d4d7,-12+side*.74,.14,0,.075,.085,168);
  for(let z=-81;z<84;z+=2.5) block(track,0x544b48,-12,.075,z,2.28,.13,.23);
  const station = new THREE.Group();
  block(station,0xd3ba8d,-9.25,.2,0,2.25,.45,34);
  block(station,0xffd46e,-10.25,.45,0,.12,.025,34);
  block(station,0x326770,-8.8,3.1,0,2.4,.19,24);
  for(const z of [-10,0,10]) block(station,0x51828b,-8.1,1.75,z,.19,2.65,.19);
  const train = new THREE.Group();
  for (const z of [-12,0,12]) {
    block(train,0xc9dce1,-12,1.3,z,2.35,2.43,11.6);
    block(train,0x2b7083,-12,2.48,z,2.22,.26,11.25);
    block(train,0x1c576d,-10.81,.67,z,.045,.30,11.4);
    for (const offset of [-4,-2,2,4]) block(train,0x376576,-10.81,1.76,z+offset,.048,.74,1.33);
    block(train,0x2a4f5a,-10.8,1.12,z,.058,1.62,1.3);
  }
  const riders = [0x9d5860,0xffc68c,0x2f6b76,0xb088c6,0x687e63].map((color,i)=>{
    const group = new THREE.Group();
    const x = -10.6;
    oval(group,0xbe8464,0,1.48,0,.14,.17,.14);
    const coat = new THREE.CylinderGeometry(.16,.24,1.02,8);
    part(group,coat,color,0,.83,0,1,1,1);
    const legs = [-1,1].map(side=>block(group,0x405263,side*.09,.24,0,.095,.36,.13));
    station.add(group);
    return {group,x,z:-9+i*4.5,legs};
  });
  return {track,station,train,riders};
}

function districtPrototype(index, labels) {
  const group = new THREE.Group();
  for(const {type,color,x,y,z,w,h,d,text} of districtModel(index)) {
    if (type==='label') {
      if(!labels.has(text)) labels.set(text,panelMaterial(text,false));
      part(group,new THREE.PlaneGeometry(w,h),labels.get(text),x,y,z,1,1,1);
    } else if(type==='box') block(group,color,x,y,z,w,h,d);
    else if(type==='dome') oval(group,color,x,y,z,w,h,d);
    else {
      const sides = type==='roof'?4:12;
      const geometry = new THREE.CylinderGeometry(type==='column'?1:0,1,1,sides);
      if(type==='roof') geometry.rotateY(Math.PI/4);
      const width = type==='roof'?w*1.42:w;
      const depth = type==='roof'?d*1.42:d;
      part(group,geometry,color,x,y,z,width,h,depth);
    }
  }
  return group;
}
function panelMaterial(text, roadside) {
  const map = new THREE.CanvasTexture(makeTextPanel(text,roadside));
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshBasicMaterial({map,fog:!roadside,depthTest:!roadside,depthWrite:!roadside});
}
function roadPanel() {
  const group = new THREE.Group();
  const {width,height,centerY} = roadsideBoard;
  const postHeight = centerY-height/2;
  for(const side of [-1,1]) {
    const post=block(group,0x425658,side*width*.38,postHeight/2,0,.15,postHeight,.19);
    post.material=post.material.clone();
  }
  const face = part(group,new THREE.PlaneGeometry(width,height),
    new THREE.MeshBasicMaterial({color:0x143b42}),0,centerY,.09,1,1,1);
  face.renderOrder = 21;
  return {group,face,text:''};
}

export function createWorld(canvas, context) {
  const renderer = new THREE.WebGLRenderer({canvas, context});
  renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio,1.5),2.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa7d9df);
  scene.fog = new THREE.Fog(0xa7d9df, 36, 137);
  const camera = new THREE.PerspectiveCamera(59, 1, .10, 205);
  camera.position.set(0, 4.65, 8.2);
  const ambient=new THREE.HemisphereLight(0xf4fcff,0xbd9d76,2.14);scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffe2ae, 2.65);
  sun.position.set(-12, 23, 3);
  scene.add(sun);
  oval(scene, new THREE.MeshBasicMaterial({color: 0xfff0bd, fog:false}), -27, 22, -112, 5.7, 5.7, 5.7);
  for (const [x,y,z,w,h,d] of [[-24,-1,-110,28,10,12],[-8,-2,-124,22,8,12],[20,-5,-133,28,13,14]]) {
    oval(scene, 0x8cab9a, x,y,z,w,h,d);
  }
  const scenery = Array.from({length:5},(_,region)=>Array.from({length:7},(_,i)=>{const group=waterfrontSegment(i,region);group.visible=false;scene.add(group);return group;}));
  const labels = new Map();
  const district = Array.from({length:districtCount},(_,i)=>districtPrototype(i, labels));
  const districtSlots = Array.from({length:7},()=>new THREE.Group());
  const phraseBoards = Array.from({length:2},roadPanel);
  scene.add(...districtSlots,...phraseBoards.map(board=>board.group));
  const rail = railway();
  scene.add(rail.track,rail.station,rail.train);
  const features = new Map();
  
  const signs = Array.from({length:2},()=>{
    const group = makeBillboard(billboardMaterial());
    scene.add(group);
    return group;
  });
  const renderObjects = new Map();
  const pool = new Map();
  let racers = [];
  let cameraX = 0, lift = 0;
  const resize = () => {
    const {clientWidth: width, clientHeight: height} = canvas;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = camera.aspect < 0.92 ? 68 : 57;
    camera.updateProjectionMatrix();
  };
  resize();
  function reset(run) {
    for (const model of racers) {scene.remove(model.group);disposeAvatar(model); }
    for (const [object, model] of renderObjects) recycle(object, model);
    racers = run.players.map(player => {
      const model = makeAvatar(player.avatar,run.players.length===1?(player.vehicle||'none'):null);
      scene.add(model.group);
      return model;
    });
    cameraX = lift = 0;
  }
  function recycle(object, model) {
    scene.remove(model.group);
    if (!pool.has(object.kind)) pool.set(object.kind, []);
    pool.get(object.kind).push(model);
    renderObjects.delete(object);
  }
  const daySky=new THREE.Color(0xa7d9df),nightSky=new THREE.Color(0x344b70),weatherSky=new THREE.Color(0xa5b3bc);
  const weatherPositions=new Float32Array(180*3),weatherGeo=new THREE.BufferGeometry();weatherGeo.setAttribute('position',new THREE.BufferAttribute(weatherPositions,3));const weatherMat=new THREE.PointsMaterial({color:0xe5f4ff,size:.085,transparent:true,opacity:.55,depthWrite:false});const weatherPoints=new THREE.Points(weatherGeo,weatherMat);weatherPoints.frustumCulled=false;scene.add(weatherPoints);
  const forkSign=new THREE.Group();block(forkSign,0x435c68,0,1.2,0,.12,2.4,.12);block(forkSign,0x216d54,0,2.4,0,1.8,.9,.14);const arrow=block(forkSign,0xffffff,0,2.4,-.08,.9,.12,.03);arrow.rotation.z=.45;for(const a of [-1,1]){const tip=block(forkSign,0xffffff,.38,2.58+a*.13,-.1,.4,.10,.04);tip.rotation.z=a*.7;}scene.add(forkSign);
  const forkTiles=Array.from({length:48},()=>{const g=new THREE.Group();block(g,0x515967,0,-.10,0,6.2,.18,4.4);block(g,0xf0d89b,3.02,.01,0,.09,.025,4.4);block(g,0xf0d89b,-3.02,.01,0,.09,.025,4.4);scene.add(g);return g;});
  function draw(run, time) {
    const period=Math.max(600,Math.min(5000,Number(run.challengeConfig?.forkDistance)||1200));const start=Math.floor(run.distance/period)*period+period-500;const signAt=start-85;forkSign.visible=run.challengeConfig?.fork!==false&&signAt-run.distance>-8&&signAt-run.distance<125;forkSign.position.set(4.9,0,run.distance-signAt);
    for(let i=0;i<forkTiles.length;i++){const at=Math.floor(run.distance/4)*4+i*4-12,g=forkTiles[i],off=forkOffset(at,1,run.challengeConfig);g.visible=off>.03;g.position.set(roadX(at,1,run.challengeConfig),.025,run.distance-at);g.rotation.y=-Math.atan2(roadX(at+2,1,run.challengeConfig)-roadX(at-2,1,run.challengeConfig),4);}
    const climate=climateAt(run.distance);daySky.setHex(climate.sky);ambient.groundColor.setHex(climate.ground);weatherPoints.visible=globalThis.mhRunnerChallenges?.weather!==false&&climate.weather!==0;weatherMat.size=climate.weather===2?.13:.055;
    if(weatherPoints.visible){for(let i=0;i<180;i++){weatherPositions[i*3]=((i*7.13)%19)-9.5+Math.sin(time+i)*.15;weatherPositions[i*3+1]=((i*3.71-time*(climate.weather===2?1.2:8))%10+10)%10;weatherPositions[i*3+2]=-((i*11.37)%65);}weatherGeo.attributes.position.needsUpdate=true;}
    const night=(1-Math.cos(run.distance/2600*Math.PI*2))*.5;const mist=Math.max(0,Math.sin(run.distance/1700))*0.38;scene.background.copy(daySky).lerp(nightSky,night*.85).lerp(weatherSky,mist);scene.fog.color.copy(scene.background);scene.fog.far=137-mist*45;ambient.intensity=2.14-night*.85;sun.intensity=2.65-night*1.8;
    const railway = railwayScene(run.distance);
    rail.track.position.z = -58 + run.distance%2.5;
    rail.station.position.z = run.distance-railway.station;
    rail.train.position.z = run.distance-railway.train;
    for (const [i,rider] of rail.riders.entries()) {
      const walking = Math.max(0,railway.unloading-i*.1);
      rider.group.visible = walking>0;
      rider.group.position.set(rider.x+walking*1.7,.45,rider.z+walking*3);
      rider.legs.forEach((leg,j)=>leg.rotation.x=Math.sin(walking*19+j*Math.PI)*.44);
    }
    const upcoming = trackFeatures(run.distance - 14);
    for (const [start,group] of features) {
      if (!upcoming.some(feature=>feature.start === start)) {
        scene.remove(group);
        group.traverse(node=>{
          if (node.geometry && ![box,sphere,wheel].includes(node.geometry)) node.geometry.dispose();
          if (node.material && ![...materials.values()].includes(node.material)) node.material.dispose();
        });
        features.delete(start);
      }
    }
    const mixedHeight = run.players.some(player=>!player.out && player.glide) &&
      run.players.some(player=>!player.out && !player.glide);
    for (const feature of upcoming) {
      if (!features.has(feature.start)) {
        const group = roadFeature(feature,run.challengeConfig);
        scene.add(group);
        features.set(feature.start,group);
      }
      const group = features.get(feature.start);
      group.position.z = run.distance - feature.start;
      group.visible = group.position.z > -145;
      if (group.userData.roof) group.userData.roof.visible = !mixedHeight;
    }
    const ads = nextSigns(run.distance).filter(at=>advertisingAllowed(run,at));
    for (const [i,sign] of signs.entries()) {
      sign.visible = ads[i] !== undefined;
      if (sign.visible) {
        fadeSign(sign,adSignOpacity(run.distance,ads[i]));
        sign.userData.board.material.map.userData.refresh(ads[i]);
        const distance = ads[i]-run.distance;
        const centerY = advertisingHeight(run.players,distance);
        sign.position.z = -distance;
        sign.userData.board.position.y = centerY;
        const postHeight = centerY-advertisingBoard.height/2;
        for(const post of sign.userData.posts) {
          post.position.y = postHeight/2;
          post.scale.y = postHeight;
        }
      }
    }
    const offset = run.distance % 24;
    const segment = Math.floor(run.distance / 24);
    for(const region of scenery)for(const piece of region)piece.visible=false;
    for (let i = 0; i < 7; i++) {
      const region=Math.floor(Math.max(0,run.distance-11+i*24-offset)/1800)%5;
      const piece = scenery[region][(i + segment) % 7];
      piece.position.z = 11 - i * 24 + offset;
      const middle = run.distance - piece.position.z;
      piece.visible = !upcoming.some(({kind,start,length})=>kind === 'bridge' &&
        middle > start+12 && middle < start+length-12);
    }
    for (const [i,slot] of districtSlots.entries()) {
      const index = segment+i;
      const prototype = index%district.length;
      if(slot.userData.prototype !== prototype) {
        slot.clear();
        slot.add(district[prototype].clone(true));
        slot.userData.prototype = prototype;
      }
      slot.position.z = 11-i*24+offset;
      const middle = run.distance-slot.position.z;
      slot.visible = ![-10,0,10].some(d=>forkOffset(middle+d,1,run.challengeConfig)>.03) && !upcoming.some(({kind,start,length})=>kind==='bridge' &&
        middle>start && middle<start+length);
    }
    const phrases = roadsidePhrases(run.distance,run.roadPhrases).filter(sign=>advertisingAllowed(run,sign.at));
    for(const [i,board] of phraseBoards.entries()) {
      const sign=phrases[i];
      board.group.visible = Boolean(sign);
      if(!board.group.visible) continue;
      if(board.text!==sign.text || board.image!==sign.image) {
        board.face.material.map?.dispose();
        board.face.material.dispose();
        board.face.material = panelMaterial(sign.text,true);
        board.text = sign.text;board.image=sign.image;
        if(sign.image){const map=board.face.material.map;const img=new Image();img.onload=()=>{if(board.face.material.map!==map)return;const cv=map.image,ctx=cv.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#173f48';ctx.fillRect(0,0,cv.width,cv.height);const k=Math.min(cv.width/img.width,cv.height/img.height);ctx.drawImage(img,(cv.width-img.width*k)/2,(cv.height-img.height*k)/2,img.width*k,img.height*k);map.needsUpdate=true};img.src=sign.image;}
      }
      fadeSign(board.group,roadSignOpacity(run.distance,sign.at));
      board.group.position.set(sign.x,0,run.distance-sign.at);
      board.group.rotation.y=Math.atan2(camera.position.x-sign.x,camera.position.z-board.group.position.z);
    }
    const objects = new Set(run.objects);
    for (const [object, model] of renderObjects) if (!objects.has(object)) recycle(object, model);
    for (const object of run.objects) {
      if (!renderObjects.has(object)) {
        const model = pool.get(object.kind)?.pop() || makeHazard(object.kind);
        scene.add(model.group);
        renderObjects.set(object, model);
      }
      const {group} = renderObjects.get(object);
      group.position.set(roadX(object.distance,object.lane,run.challengeConfig), object.y || 0, run.distance - object.distance);
      if(object.kind==='star')group.scale.setScalar(object.value===10?1.65:object.value===2?1.2:1);
      if (object.kind === 'star' || Object.hasOwn(powerups, object.kind)) {
        const target = attractedPlayer(run, object);
        if (target) {
          const pull = Math.max(0, 1 - Math.abs(group.position.z) / 11);
          group.position.x += (target.x - group.position.x) * pull;
          group.position.y += (target.y + 1 - group.position.y) * pull;
        }
        group.visible = object.kind === 'star' ? !object.taken : run.players.some((p,i)=>!p.out && !(object.taken & (1<<i)));
        group.rotation.y = object.kind==='golden' ? Math.sin(time*2.2)*.31 : time*2.9+object.distance;
        if (group.userData.sparkles) {
          group.userData.sparkles.forEach((spark,i)=>{
            const pulse=.1+.16*Math.pow(.5+.5*Math.sin(time*6+i*1.9),2);
            spark.scale.set(pulse,pulse,1);
          });
        }
        group.position.y += Math.sin(time * 3 + object.distance) * .11;
      }
    }
    const active = run.players.filter(player => !player.out);
    const center = active.length ? active.reduce((sum, p) => sum + p.x, 0) / active.length : cameraX;
    cameraX += (center * (active.length === 1 ? 1 : .38) - cameraX) * .09;
    lift += (Math.max(0, ...active.map(player => player.glide ? player.y : 0)) - lift) * .09;
    camera.position.set(cameraX, 4.65 + lift*.94, 8.2 + lift*.43);
    camera.lookAt(active.length === 1 ? cameraX : cameraX * .72, 1.78 + lift*.52, -10);
    run.players.forEach((player,index) => {
      const model = racers[index];
      model.group.visible = !player.out;
      for(const m of model.clothing)m.color.set(player.outfit||model.cloth);applyClothingStyle(model,player.outfitStyle);
      const offset = active.length === 1 ? 0 : index === 0 ? -.33 : .33;
      model.group.position.x = player.x + offset;
      model.ground.scale.set(.42/(1 + player.y*.3), .59/(1 + player.y*.3), 1);
      const phase = run.time * (12 + Math.min(9, run.time*.06)) + index * 1.8;
      const gait = Math.sin(phase);
      const slide = player.slide > 0;
      const ride=player.vehicle;for(const [kind,obj] of Object.entries(model.rides))obj.visible=kind===ride;const mounted=!!model.rides[ride];if(mounted){for(const m of model.rides[ride].userData.paintMaterials)m.color.set(player.vehicleColor||model.rides[ride].userData.paint);for(const wheel of model.rides[ride].userData.wheels)wheel.rotation.x=-run.distance/.23;for(const [i,pedal] of model.rides[ride].userData.pedals.entries())pedal.rotation.x=run.distance*2+i*Math.PI;for(const jet of model.rides[ride].userData.jets){const airborne=(player.y>.04||player.glide)&&!player.support;const cfg=window.mhGarageJet||{};jet.visible=airborne&&cfg.enabled!==false;jet.children[0].material.color.set(cfg.outer||'#ff7924');jet.children[1].material.color.set(cfg.inner||'#ffed9a');const thrust=airborne?Math.max(.22,Math.min(1.25,.65+(player.vy||0)*.055)):0;jet.scale.set(1+.12*Math.sin(time*37),thrust*Math.max(.1,Math.min(2,(Number(window.mhGarageJet?.strength)||100)/100))*(.9+.15*Math.sin(time*43)),1);}
      const airborne=(player.y>.04||player.glide)&&!player.support;const motion=model.body.userData;if(motion.wasAirborne&&!airborne)motion.landing=.09;motion.wasAirborne=airborne;motion.landing=(motion.landing||0)*.82;const targetPitch=player.glide?-.10:airborne?Math.max(-.18,Math.min(.18,-(player.vy||0)*.012)):motion.landing*.65;model.rides[ride].rotation.x+=(targetPitch-model.rides[ride].rotation.x)*.18;}const seated=mounted&&ride!=='scooter';const seatHeight=mounted?ridePose(ride).height:0;model.torso.position.y+=(seatHeight-model.torso.position.y)*.22;model.torso.scale.y+=((seated?.75:1)-model.torso.scale.y)*.22;
      for(const [i,foot] of model.feet.entries()){styleShoe(foot,player.shoeColor,player.shoeStyle);const swing=Math.sin(phase+i*Math.PI);foot.visible=!slide&&(!mounted||['bike','motorcycle','scooter'].includes(ride));foot.position.y=mounted?(ride==='bike'?.30+.11*Math.cos(run.distance*2+i*Math.PI):ridePose(ride).foot):.12+(groundedFoot(player)?Math.max(0,swing)*.045:0);foot.position.z=mounted?(ride==='bike'?.04+.11*Math.sin(run.distance*2+i*Math.PI):ridePose(ride).z):swing*.065;}
      model.trail.visible = player.glide;
      model.aura.visible = Boolean(player.shield);
      const grounded = player.y === 0 || player.support;
      model.ground.position.y = (player.support ? player.y : 0) + .018;
      model.body.scale.y += ((slide ? (mounted?.48:.43) : 1-(mounted?(model.body.userData.landing||0):0))-model.body.scale.y)*.32;
      model.body.position.y = player.y + (!mounted && !slide && grounded ? Math.abs(gait) * .062 : 0);
      const torsoPitch=slide?-.48:mounted?(player.glide?-.25:ride==='sport'?-.32:ride==='scooter'?-.08:-.20):-.12;model.torso.rotation.x+=(torsoPitch-model.torso.rotation.x)*.25;
      const lean=Math.max(-.20,Math.min(.20,(player.x - (player.remoteLane ?? player.lane) * laneWidth) * .16));model.body.rotation.z+=(lean-model.body.rotation.z)*.2;
      for (let i = 0; i < 2; i++) {
        const swing = gait * (i ? 1 : -1);
        const armPitch=mounted?(ride==='scooter'?1.05:ride==='bike'?1.15:ride==='motorcycle'?1.12:.85)+Math.max(-.12,Math.min(.12,(player.lane*2.85-player.x)*.035))*(i===0?1:-1):slide?-.62:!grounded?-.81:-swing*.64;model.arms[i].rotation.x+=(armPitch-model.arms[i].rotation.x)*.35;
      }
    });
    renderer.render(scene, camera);
  }
  return {resize, reset, draw};
}

export function createShopPreview(canvas,avatar){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(320,220,false);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xe6f1f1);
 const camera=new THREE.PerspectiveCamera(38,320/220,.1,30);camera.position.set(1.9,1.9,3.1);camera.lookAt(0,1,0);
 scene.add(new THREE.HemisphereLight(0xffffff,0x9b8069,2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(3,5,4);scene.add(light);
 let currentRide='none',model=makeAvatar(avatar,currentRide);scene.add(model.group);model.trail.visible=model.aura.visible=false;
 let angle=0,drag=null;
 function draw(){model.group.rotation.y=angle;renderer.render(scene,camera);}
 canvas.style.touchAction='none';canvas.style.cursor='grab';canvas.tabIndex=0;
 const down=e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';canvas.focus({preventScroll:true});};
 const move=e=>{if(!drag||drag.id!==e.pointerId)return;angle+=(e.clientX-drag.x)*.012;drag.x=e.clientX;draw();};
 const up=e=>{if(drag?.id===e.pointerId){drag=null;canvas.style.cursor='grab';}};
 const key=e=>{if(!canvas.closest('dialog')?.open||!['ArrowLeft','ArrowRight'].includes(e.key)||/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName||''))return;e.preventDefault();e.stopPropagation();angle+=e.key==='ArrowRight'?.18:-.18;draw();};
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('lostpointercapture',up);window.addEventListener('keydown',key,true);draw();
 let shoeColor='#30343b',shoeStyle='shoe_original';return {setShoe(color,kind){shoeColor=color;shoeStyle=kind;for(const foot of model.feet)styleShoe(foot,color,kind);draw();},set(color,vehicle,paint,style='default',shoe=shoeColor,kind=shoeStyle){vehicle=vehicle||'none';if(vehicle!==currentRide){scene.remove(model.group);disposeAvatar(model);currentRide=vehicle;model=makeAvatar(avatar,currentRide);scene.add(model.group);model.trail.visible=model.aura.visible=false;}applyClothingStyle(model,style);for(const m of model.clothing)m.color.set(color||model.cloth);for(const [id,obj] of Object.entries(model.rides)){obj.visible=id===vehicle;for(const m of obj.userData.paintMaterials)m.color.set(paint||obj.userData.paint);}const mounted=!!model.rides[vehicle];camera.position.set(mounted?3.1:1.9,mounted?2.5:1.9,mounted?4.5:3.1);camera.lookAt(0,mounted?.8:1,0);model.torso.position.y=mounted?ridePose(vehicle).height:0;model.torso.scale.y=mounted&&vehicle!=='scooter'?.75:1;for(const arm of model.arms)arm.rotation.x=mounted?(vehicle==='scooter'?1.05:vehicle==='bike'||vehicle==='motorcycle'?1.15:.85):0;for(const foot of model.feet){styleShoe(foot,shoe,kind);foot.visible=!mounted||['bike','motorcycle','scooter'].includes(vehicle);foot.position.y=mounted?ridePose(vehicle).foot:.12;foot.position.z=mounted?ridePose(vehicle).z:0;}draw();},dispose(){window.removeEventListener('keydown',key,true);canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('lostpointercapture',up);scene.remove(model.group);disposeAvatar(model);renderer.dispose();renderer.forceContextLoss();}};
}
