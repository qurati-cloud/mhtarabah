import * as THREE from '../runner/vendor/three.module.min.js';
import {freightCrates} from './industry.mjs?v=360-rahhala';
import {stations,regionalAirports,railRects} from './transport.mjs?v=351-rahhala';
import {sectorAt} from './atlas.mjs?v=347-rahhala';
export function transportModels(scene){
 const geo=new THREE.BoxGeometry(1,1,1),wheel=new THREE.CylinderGeometry(.46,.46,.25,12),mats=new Map();
 const mat=c=>{if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.8}));return mats.get(c);};
 function box(g,x,y,z,w,h,d,c){const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;}
 function wheels(g,zs,w){for(const z of zs)for(const x of [-w/2,w/2]){const m=new THREE.Mesh(wheel,mat(0x323b41));m.rotation.z=Math.PI/2;m.position.set(x,.47,z);g.add(m);}}
 const rigs={},truckCrates=[];
 for(const mode of ['train','bus','truck']){const g=new THREE.Group();g.visible=false;scene.add(g);rigs[mode]=g;
  if(mode==='train'){for(let i=0;i<3;i++){const z=-i*7;box(g,0,1.28,z,2.65,1.7,6.6,i?0xd9c399:0x488f83);box(g,0,2.18,z,2.8,.18,6.7,0x4c666b);for(const side of [-1,1])for(let k=-2;k<=2;k++)box(g,side*1.34,1.62,z+k, .06,.62,.72,0x8db9cc);wheels(g,[z-2.2,z+2.2],2.2);}}
  else if(mode==='bus'){box(g,0,1.4,0,2.5,2.1,6.6,0xd9b65e);box(g,0,1.9,3.32,2.2,.8,.06,0x8eb8c8);for(const side of [-1,1])for(let k=-2;k<=2;k++)box(g,side*1.27,1.9,k, .06,.65,.72,0x8eb8c8);wheels(g,[-2,2],2.4);}
  else{box(g,0,1.1,2.3,2.55,1.5,2.2,0x658da0);box(g,0,1.55,3.42,2.1,.65,.06,0x99c1cf);box(g,0,.86,-1.2,2.7,.36,4.5,0x7c7062);for(let i=0;i<4;i++)for(const x of [-.64,.64])truckCrates.push(box(g,x,1.35,-2.7+i*.95,1.15,.75,.86,0xc9a66e));wheels(g,[2.3,-.3,-2.7],2.45);}
 }
 function build(group,i,j,rects){const owns=(x,z)=>{const p=sectorAt(x,z);return p.i===i&&p.j===j;};
  for(const r of rects)for(const rail of railRects(r))box(group,(rail.x0+rail.x1)/2,.065,(rail.z0+rail.z1)/2,rail.x1-rail.x0,.07,rail.z1-rail.z0,0xa7b0b2);
  for(const p of stations)if(owns(p.x,p.z)){box(group,p.x,.04,p.z,8,.08,7,0xb9b3a5);box(group,p.x+9,1.35,p.z+5,6,2.7,4,0xe5d3b1);box(group,p.x+9,2.8,p.z+5,6.5,.35,4.5,0x638b80);box(group,p.x+9,1.1,p.z+2.96,2.3,1.2,.07,0x8caeba);}
  for(const p of regionalAirports)if(owns(p.x,p.z)){box(group,p.x,-.03,p.z,12,.08,42,0x626b73);for(let dz=-18;dz<=18;dz+=3)box(group,p.x,.025,p.z+dz,.18,.025,1.5,0xf1e2af);box(group,p.x+12,1.5,p.z+5,6,3,4,0xded1b8);box(group,p.x+12,3.1,p.z+5,6.5,.35,4.5,0x5d8b87);}
 }
 return {rigs,build,setFreightCargo(qty){const n=qty===null?8:freightCrates(qty);truckCrates.forEach((mesh,i)=>mesh.visible=i<n);}};
}
