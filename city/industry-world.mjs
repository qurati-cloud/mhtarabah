import * as THREE from '../runner/vendor/three.module.min.js';
import {sites,blocks} from './industry.mjs?v=354-rahhala';
import {sectorAt} from './atlas.mjs?v=347-rahhala';
export function industryBuilder(){
const cube=new THREE.BoxGeometry(1,1,1),cyl=new THREE.CylinderGeometry(.5,.5,1,12),mats=new Map();
function part(g,c,x,y,z,w,h,d,geo=cube){if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.85}));const m=new THREE.Mesh(geo,mats.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;}
return (group,i,j)=>{for(const s of sites){const a=sectorAt(s.x,s.z);if(a.i!==i||a.j!==j)continue;const g=new THREE.Group();g.position.set(s.x,0,s.z);group.add(g);
part(g,0xc6c5b6,0,.02,0,17,.06,13);part(g,0xcdbda0,0,.025,8,5,.05,4);
for(const b of blocks(s).slice(0,5))part(g,s.color,b.x-s.x,1.7,b.z-s.z,b.w,3.4,b.d);
part(g,s.color,0,3.55,-4.75,16.6,.3,3);part(g,0xe0b96a,0,3.05,6,6,.45,.35);part(g,0x66747b,0,.55,-3.8,5,1.1,1.7);part(g,0xacc3c6,0,1.22,-3.8,4.7,.20,1.55);
for(const side of [-1,1]){part(g,0x9b805f,side*6,.48,-.5,2,.96,4);for(let k=0;k<3;k++)part(g,0xb5a27e,side*6,1.25,-1.7+k*1.2,1.4,.58,.85);}
if(s.id==='mill')part(g,0x9da4a6,0,1.9,-4,1.55,1.35,1.55,cyl);
else if(s.id==='dairy')for(const x of [-1.45,1.45])part(g,0xc7d9db,x,1.9,-3.8,1.25,1.45,1.25,cyl);
else if(s.id==='bakery'){part(g,0x636b6c,0,1.95,-3.8,2.9,1.25,1.45);part(g,0xe3a45a,0,1.95,-3.04,1.9,.55,.08);}
else if(s.id==='textile'||s.id==='tailor')for(const x of [-1.5,0,1.5])part(g,0xc7b6dd,x,1.6,-3.8,.7,1.2,.7,cyl).rotation.z=Math.PI/2;
else if(s.id==='cannery')for(const x of [-1.6,-.5,.5,1.6])part(g,0xc8cbd0,x,1.5,-3.8,.52,.55,.52,cyl);
else for(const x of [-1.5,0,1.5])part(g,0xd2ad73,x,1.48,-3.8,.95,.55,.85);
part(g,0xd5a84e,0,.045,8,1.8,.03,1.8);
}};}
