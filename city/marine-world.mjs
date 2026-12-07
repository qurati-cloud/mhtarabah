import * as THREE from '../runner/vendor/three.module.min.js';
import {ports,species,coast,islands} from './marine.mjs?v=350-rahhala';
import {sectorAt} from './atlas.mjs?v=347-rahhala';
export function marineModels(scene){
 const mats=new Map(),boxGeo=new THREE.BoxGeometry(1,1,1),sphereGeo=new THREE.SphereGeometry(1,12,8),coneGeo=new THREE.ConeGeometry(1,1,8),cylGeo=new THREE.CylinderGeometry(1,1,1,12),waterGeo=new THREE.PlaneGeometry(1,1);waterGeo.rotateX(-Math.PI/2);
 const mat=c=>{if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.72}));return mats.get(c);};
 function part(g,geo,c,x,y,z,w,h,d){const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;}
 const box=(g,c,x,y,z,w,h,d)=>part(g,boxGeo,c,x,y,z,w,h,d),ball=(g,c,x,y,z,w,h,d)=>part(g,sphereGeo,c,x,y,z,w,h,d);
 const waterMat=new THREE.MeshStandardMaterial({color:0x3998b6,roughness:.35,side:THREE.FrontSide});
 const rigs={};for(const mode of ['boat','ship','sub','diver']){const g=new THREE.Group();g.visible=false;scene.add(g);rigs[mode]=g;
 if(mode==='diver'){ball(g,0xe8b74c,0,.3,0,.24,.18,.5);box(g,0x467681,0,.32,.18,.5,.22,.28);for(const x of [-.2,.2])box(g,0x345d68,x,-.05,-.6,.24,.08,.5);}
 else if(mode==='sub'){ball(g,0xe5bd45,0,0,0,1.05,.76,2.1);ball(g,0x567f91,0,.4,1.1,.78,.55,.8);box(g,0xe5bd45,0,.9,-.3,.55,1,.65);box(g,0x345d68,0,0,-2,.18,.85,.2);}
 else{const ship=mode==='ship',w=ship?3.2:1.3,len=ship?7:3.4;ball(g,ship?0x456b88:0xc69b52,0,.1,0,w*.6,.58,len*.65);box(g,0xf2e7cd,0,.5,0,w,.16,len);box(g,ship?0xf1eee2:0xb68d60,0,ship?1.3:.75,-len*.12,w*.75,ship?1.5:.45,len*.35);if(ship){box(g,0x507f9c,0,2.05,-.8,w*.68,.35,1.2);box(g,0x8a7362,0,2.7,-1,.5,1,.5);}}
 }
 function build(g,i,j,rects){const owns=(x,z)=>{const s=sectorAt(x,z);return s.i===i&&s.j===j;};
 for(const r of rects){const lo=Math.max(coast,r.x0);if(lo<r.x1){const w=new THREE.Mesh(waterGeo,waterMat);w.position.set((lo+r.x1)/2,-.16,(r.z0+r.z1)/2);w.scale.set(r.x1-lo,1,r.z1-r.z0);g.add(w);}}
 for(const p of ports)if(owns(p.x,p.z)){const x=(p.x+p.wx)/2,z=p.z,len=Math.abs(p.x-p.wx);box(g,0xb9976e,x,.45,z,len, .25,4.5);for(let k=0;k<len;k+=3)for(const s of [-1,1])box(g,0x826348,Math.min(p.x,p.wx)+k,-.8,z+s*1.8,.22,2.6,.22);box(g,0xe4d5b5,p.x,1.1,z-4,4,2.2,3);box(g,0x6d9188,p.x,2.35,z-4,4.5,.35,3.5);}
 for(const a of islands)if(owns(a.x,a.z)){for(let k=0;k<5;k++){const x=a.x+Math.cos(k*1.25)*12,z=a.z+Math.sin(k*1.25)*12;part(g,cylGeo,0x8f6c46,x,2,z,.19,2.8,.19);for(let t=0;t<6;t++){const a=t*Math.PI/3;const leaf=ball(g,0x588c50,x+Math.cos(a)*1.1,3.55,z+Math.sin(a)*1.1,1.5,.15,.35);leaf.rotation.y=-a;}}box(g,0xd8c5a0,a.x,1.7,a.z+6,5,2.2,4);box(g,0x9a6c49,a.x,3,a.z+6,5.6,.4,4.6);}
 for(const p of species)if(owns(p.x,p.z)){const x=p.x,y=p.y,z=p.z;if(p.id==='coral'){for(let k=0;k<7;k++)part(g,coneGeo,0xd77f70,x+Math.sin(k)*.8,y-.5,z+Math.cos(k)*.8,.25,.9,.25);}else if(p.id==='star'){for(let k=0;k<5;k++){const a=k*Math.PI*2/5;const arm=ball(g,0xdb994e,x+Math.cos(a)*.45,y,z+Math.sin(a)*.45,.53,.1,.2);arm.rotation.y=-a;}}else{const turtle=p.id==='turtle',dolphin=p.id==='dolphin';ball(g,turtle?0x5e885b:dolphin?0x728caa:0xe6ad52,x,y,z,turtle?.8:.36,turtle?.28:.35,dolphin?1.2:.7);if(turtle){ball(g,0x779b61,x,y,z+.75,.25,.18,.3);for(const dx of [-.7,.7])for(const dz of [-.3,.3])ball(g,0x71976a,x+dx,y-.05,z+dz,.42,.08,.23);}else{part(g,coneGeo,dolphin?0x728caa:0xe9ca65,x,y,z-.85,.45,.35,.22).rotation.x=Math.PI/2;}}}
 }
 return {build,rigs};
}
