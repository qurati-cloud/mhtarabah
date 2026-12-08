import * as THREE from '../runner/vendor/three.module.min.js';
import {sites,blocks,machineKinds,machinePose,shiftOffsets} from './industry.mjs?v=360-rahhala';
import {sectorAt} from './atlas.mjs?v=347-rahhala';
export function industryBuilder(){
const cube=new THREE.BoxGeometry(1,1,1),cyl=new THREE.CylinderGeometry(.5,.5,1,12),mats=new Map();
function part(g,c,x,y,z,w,h,d,geo=cube){if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.85}));const m=new THREE.Mesh(geo,mats.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;}
const rigs=new Map();
function build(group,i,j){for(const s of sites){const a=sectorAt(s.x,s.z);if(a.i!==i||a.j!==j)continue;const g=new THREE.Group();g.position.set(s.x,0,s.z);group.add(g);
part(g,0xc6c5b6,0,.02,0,17,.06,13);part(g,0xcdbda0,0,.025,8,5,.05,4);
for(const b of blocks(s).slice(0,5))part(g,s.color,b.x-s.x,1.7,b.z-s.z,b.w,3.4,b.d);
part(g,s.color,0,3.55,-4.75,16.6,.3,3);part(g,0xe0b96a,0,3.05,6,6,.45,.35);part(g,0x66747b,0,.55,-3.8,5,1.1,1.7);part(g,0xacc3c6,0,1.22,-3.8,4.7,.20,1.55);
for(const side of [-1,1]){part(g,0x9b805f,side*6,.48,-.5,2,.96,4);for(let k=0;k<3;k++)part(g,0xb5a27e,side*6,1.25,-1.7+k*1.2,1.4,.58,.85);}
if(s.id==='mill')part(g,0x9da4a6,0,1.9,-4,1.55,1.35,1.55,cyl);
else if(s.id==='dairy')for(const x of [-1.45,1.45])part(g,0xc7d9db,x,1.9,-3.8,1.25,1.45,1.25,cyl);
else if(s.id==='bakery'){part(g,0x636b6c,0,1.95,-3.8,2.9,1.25,1.45);part(g,0xe3a45a,0,1.95,-3.04,1.9,.55,.08);}
else if(s.id==='textile'||s.id==='tailor')for(const x of [-1.5,0,1.5])part(g,0xc7b6dd,x,1.6,-3.8,.7,1.2,.7,cyl).rotation.z=Math.PI/2;
else if(s.id==='cannery')for(const x of [-1.6,-.5,.5,1.6])part(g,0xc8cbd0,x,1.5,-3.8,.52,.55,.52,cyl);
else if(s.id==='juice'||s.id==='water'){for(const x of [-1.5,0,1.5]){part(g,s.id==='juice'?0xe6a45e:0x79b5be,x,1.7,-3.8,.55,.9,.55,cyl);part(g,0xe9e4d9,x,2.19,-3.8,.23,.14,.23,cyl);}part(g,0x87959d,0,2.55,-3.8,4,.2,.65);}
else if(s.id==='chocolate'){part(g,0x79533d,0,1.7,-3.8,3.6,.6,1.2);for(const x of [-1.2,0,1.2])part(g,0xb58364,x,2,-3.8,.9,.1,.8);}
else if(s.id==='furniture'){part(g,0x947047,0,1.5,-3.8,3,.28,1.3);for(const x of [-1.1,1.1])part(g,0x947047,x,1.1,-3.8,.22,.8,.22);part(g,0xc8a77e,0,1.95,-4.1,3,.65,.17);}
else if(s.id==='paper'){for(const x of [-1.1,1.1])part(g,0xf2eee1,x,1.65,-3.8,1.2,.85,1.2,cyl).rotation.z=Math.PI/2;part(g,0xdfe4e7,0,2.05,-3.8,2.7,.12,1);}
else if(s.id==='recycle'){part(g,0x53796a,0,1.85,-3.8,2.8,1.1,1.4);part(g,0x344f48,0,1.94,-3.08,1.9,.45,.12);for(const x of [-1.85,1.85])part(g,0xb7c8a1,x,1.5,-3.8,.7,.5,.8);}
else if(s.id==='toys'){for(const [i,x] of [-1.3,0,1.3].entries()){part(g,[0xd66f60,0x6aaac2,0xe2b750][i],x,1.58,-3.8,.8,.5,.85);for(const dz of [-.32,.32])part(g,0x454a4c,x,1.31,-3.8+dz,.35,.3,.18,cyl).rotation.x=Math.PI/2;}}
else if(s.id==='construction'){for(let k=0;k<3;k++)for(const x of [-1.5,0,1.5])part(g,0xaaa79c,x,1.43+k*.36,-3.8,.95,.3,.85);}
else if(s.id==='auto'){part(g,0x477b9d,0,1.65,-3.8,3.6,.65,1.35);part(g,0x9fc1d3,0,2.1,-3.8,1.7,.55,1.1);for(const x of [-1.15,1.15])for(const dz of [-.6,.6])part(g,0x41484c,x,1.35,-3.8+dz,.55,.55,.26,cyl).rotation.x=Math.PI/2;}
else if(s.id==='glass'){for(const x of [-1.3,0,1.3]){part(g,0x82bec4,x,1.7,-3.8,.75,.9,.75,cyl);part(g,0xb9d8db,x,2.18,-3.8,.8,.12,.8,cyl);}}
else for(const x of [-1.5,0,1.5])part(g,0xd2ad73,x,1.48,-3.8,.95,.55,.85);
part(g,0xd5a84e,0,.045,8,1.8,.03,1.8);
if(s.input){
 const markers={};for(const [stage,[x,z]] of Object.entries(shiftOffsets)){markers[stage]=part(g,0xe3bb63,x,.052,z,1.35,.035,1.35);}
 const belt=part(g,0x3b4e54,0,1.34,-2.85,4.1,.18,.55);
 const roller=part(g,0x8ca6af,0,1.64,-3.01,1.05,.23,1.05,cyl);roller.rotation.x=Math.PI/2;
 const piston=part(g,0xc0c5ba,0,2.42,-3.3,.35,.55,.35,cyl);
 const goods=Array.from({length:3},(_,n)=>part(g,s.color,-1.5+n*1.3,1.55,-2.85,.38,.28,.38));
 const lamp=part(g,0xffce62,2.1,2.3,-3.6,.19,.25,.19,cyl);
 // Lightweight articulated adult worker, stationed beside the side shelving.
 const npc=new THREE.Group();npc.position.set(-4.4,0,-1.65);g.add(npc);
 part(npc,0x526f80,0,.77,0,.46,.9,.34);part(npc,0xc28d68,0,1.42,0,.33,.36,.30,cyl);part(npc,0xe4b65a,0,1.64,0,.43,.12,.40,cyl);
 const arms=[-1,1].map(side=>{const a=new THREE.Group();a.position.set(side*.29,1.08,0);npc.add(a);part(a,0x526f80,0,-.19,0,.16,.39,.17);part(a,0xc28d68,0,-.41,0,.14,.15,.14);return a;});
 for(const x of [-.13,.13]){part(npc,0x3c4850,x,.25,0,.18,.48,.21);part(npc,0x2f373d,x,.07,.06,.2,.14,.30);}
 rigs.set(s.id,{group,site:s,markers,roller,piston,goods,lamp,npc,arms,belt});
}
}}
function remove(group){for(const [id,r] of rigs)if(r.group===group)rigs.delete(id);}
function update(position,time,state,active){
 for(const [id,r] of rigs){
  const near=Math.hypot(position.x-r.site.x,position.z-r.site.z)<24;r.npc.visible=near;
  const run=active?.site===id,phase=run?active.phase:0,kind=machineKinds[id],pose=machinePose(active?.stage,phase);
  const processing=run&&active.stage==='process',motion=processing?pose.spin:0;
  r.roller.rotation.z=['grind','mix','weave','sew','press'].includes(kind)?motion:0;
  r.piston.position.y=2.42-(processing&&['press','fill','assemble','shape','bake','sort'].includes(kind)?pose.lift:0);
  r.goods.forEach((mesh,i)=>{mesh.visible=processing||Boolean(state?.stock?.[id]?.[r.site.output]);mesh.position.x=-1.5+i*1.3+(processing?.65*pose.travel:0);});
  r.lamp.visible=processing;for(const [stage,mesh] of Object.entries(r.markers))mesh.visible=state?.shift?.site===id&&['prepare','process','inspect','pack'][state.shift.step]===stage;
  if(near){r.npc.rotation.y=Math.PI/2+Math.sin(time*.6)*.12;r.arms[0].rotation.x=-.25+Math.sin(time*2)*.15;r.arms[1].rotation.x=-.65+Math.sin(time*3)*.22;}
 }
}
return {build,remove,update};
}
