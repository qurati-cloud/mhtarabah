import * as THREE from '../runner/vendor/three.module.min.js';
import {sportSites,sportHeight} from './sport.mjs?v=352-rahhala';
import {sectorAt} from './atlas.mjs?v=347-rahhala';
export function sportModels(scene){
 const cube=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(1,12,8),cyl=new THREE.CylinderGeometry(1,1,1,12),mats=new Map();
 const mat=c=>{if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.75}));return mats.get(c);};
 function part(g,geo,c,x,y,z,w,h,d){const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;}
 const box=(g,c,x,y,z,w,h,d)=>part(g,cube,c,x,y,z,w,h,d),ball=(g,c,x,y,z,w,h,d)=>part(g,sphere,c,x,y,z,w,h,d);
 const rigs={};for(const id of ['carRace','horseRace','football','ski','swim','wheel']){const g=new THREE.Group();g.visible=false;scene.add(g);rigs[id]=g;
 if(id==='carRace'){box(g,0xcf7645,0,.42,0,1.75,.55,2.8);box(g,0x7da4b4,0,.87,-.2,1.3,.38,1.15);for(const x of [-.84,.84])for(const z of [-.94,.94])part(g,cyl,0x30393e,x,.35,z,.35,.25,.35).rotation.z=Math.PI/2;}
 else if(id==='horseRace'){ball(g,0xa4744d,0,1.05,0,.48,.55,1);ball(g,0xa4744d,0,1.7,.65,.25,.55,.3);ball(g,0x986341,0,2,1,.24,.3,.43);for(const x of [-.29,.29])for(const z of [-.65,.65])box(g,0x8a5e40,x,.49,z,.17,.98,.18);box(g,0x535e63,0,1.58,0,.62,.12,.65);}
 else if(id==='football'){ball(g,0xf0edda,0,.24,.6,.24,.24,.24);}
 else if(id==='ski'){for(const x of [-.19,.19])box(g,0x5c90a7,x,.03,0,.13,.07,1.6);}
 else if(id==='swim'){ball(g,0xe7c15c,0,0,0,.5,.13,.74);}
 else box(g,0xe0a95f,0,.65,0,1.6,1.3,1.1);
 }
 function build(g,i,j,rects){const owns=(x,z)=>{const p=sectorAt(x,z);return p.i===i&&p.j===j;};
  for(const a of sportSites)if(owns(a.x,a.z)){const {x,z,w,d}=a,color={football:0x6f9e5f,carRace:0x636b72,horseRace:0xc9ac78,swim:0x5aabc6,ski:0xe5eff4,climb:0xa3a398,wheel:0xd9cbad}[a.id];
    box(g,color,x,a.id==='swim'?.005:.02,z,w,.07,d);
    if(a.id==='football'){for(const end of [-1,1]){for(const dx of [-4,4])box(g,0xf4f1dd,x+dx,1.5,z+end*(d/2-2),.14,3,.14);box(g,0xf4f1dd,x,3,z+end*(d/2-2),8.2,.14,.14);}box(g,0xf5efdb,x,.07,z,w,.02,.10);}
    if(a.id==='wheel'){for(const dx of [-4,4])box(g,0x718c8b,x+dx,4,z,.45,8,.7);const ring=new THREE.Mesh(new THREE.TorusGeometry(6,.15,6,32),mat(0x65948f));ring.position.set(x,8,z);ring.userData.ownedGeometry=true;g.add(ring);for(let k=0;k<8;k++){const t=k*Math.PI/4;box(g,[0xb6c98c,0xd69b55,0x7dabbc][k%3],x+6*Math.cos(t),8+6*Math.sin(t),z,1.3,1.1,1);}}
    if(a.id==='ski'||a.id==='climb'){const geo=new THREE.BufferGeometry();const y0=sportHeight(a,{z:z-d/2}),y1=sportHeight(a,{z:z+d/2});geo.setAttribute('position',new THREE.Float32BufferAttribute([x-w/2,y0+.05,z-d/2,x+w/2,y0+.05,z-d/2,x-w/2,y1+.05,z+d/2,x+w/2,y1+.05,z+d/2],3));geo.setIndex([0,2,1,1,2,3]);geo.computeVertexNormals();const m=new THREE.Mesh(geo,mat(color));m.userData.ownedGeometry=true;g.add(m);}
    for(let n=0;n<a.points.length;n++){const p=a.points[n],y=sportHeight(a,p);box(g,0xf2d48c,p.x,y+.14,p.z,2.4,.08,2.4);for(const dx of [-1.2,1.2])box(g,0xe6a44b,p.x+dx,y+.8,p.z,.1,1.4,.1);}
    for(const dx of [-w/2,w/2])box(g,0xe6ded0,x+dx,.28,z,.13,.5,d);
    box(g,0xd1bf99,a.entry.x,.03,a.entry.z,5,.07,5);
  }}
 return {rigs,build};
}
