import * as THREE from '../runner/vendor/three.module.min.js';
import {natureAreas,natureStructures,biomeAt,natureBlocked} from './nature.mjs?v=370-rahhala';
import {surfaceHeight,terrainBlocked,roadDistance} from './terrain.mjs?v=370-rahhala';
import {sectorAt} from './atlas.mjs?v=347-rahhala';
export function natureBuilder(){
 const mats=new Map(),cube=new THREE.BoxGeometry(1,1,1),cone=new THREE.ConeGeometry(1,1,7),sphere=new THREE.SphereGeometry(1,9,6),cylinder=new THREE.CylinderGeometry(1,1,1,9);
 const mat=c=>{if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.92}));return mats.get(c);};
 const part=(g,geo,c,x,y,z,w,h,d)=>{const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;};
 const box=(g,c,x,y,z,w,h,d)=>part(g,cube,c,x,y,z,w,h,d);
 const ball=(g,c,x,y,z,w,h,d)=>part(g,sphere,c,x,y,z,w,h,d);
 function tree(g,x,z,kind,h){const y=surfaceHeight(x,z);part(g,cylinder,0x8e6848,x,y+h*.3,z,.15,h*.6,.15);
 if(kind==='oasis'){for(let k=0;k<6;k++){const a=k*Math.PI/3,m=ball(g,0x4c8555,x+Math.sin(a)*.7,y+h*.9,z+Math.cos(a)*.7,.32,.12,1.1);m.rotation.y=a;}}
 else if(kind==='snow'||kind==='forest'){for(let k=0;k<3;k++)part(g,cone,kind==='snow'?0xdce8e7:0x356e42,x,y+h*(.45+k*.19),z,h*(.31-k*.065),h*.57,h*(.31-k*.065));}
 else ball(g,0x659b50,x,y+h*.8,z,h*.38,h*.36,h*.38);}
 function structure(g,b,id){const {x,z,w,d,style}=b,y=surfaceHeight(x,z);
 if(['house','cabin','market'].includes(style)){box(g,id==='snow'?0xa68768:0xe3ccab,x,y+1.35,z,w,2.7,d);const roof=part(g,cone,id==='snow'?0xe6eff0:0x9b664e,x,y+3.1,z,w*.75,1.6,d*.75);roof.rotation.y=Math.PI/4;box(g,0x79583e,x,y+.95,z+d/2+.04,1.05,1.9,.10);for(const side of [-1,1])box(g,0x8db5c4,x+side*w*.28,y+1.55,z+d/2+.05,.7,.65,.10);}
 else if(style==='tent'||style==='shade'){const roof=part(g,cone,style==='tent'?0xc59e62:0xe5c68d,x,y+1.35,z,w*.65,2.7,d*.65);roof.rotation.y=Math.PI/4;box(g,0x8a7356,x,y+.08,z,w,.16,d);}
 else if(style==='garden'){box(g,0x986b45,x,y+.08,z,w,.16,d);for(let i=0;i<3;i++)for(let j=0;j<4;j++)ball(g,0x67934b,x-1.5+i*1.5,y+.35,z-1.2+j*.8,.27,.3,.27);}
 else if(style==='orchard'||style==='palm'){for(const dx of [-1.5,1.5])tree(g,x+dx,z,id==='oasis'?'oasis':'village',3.2);}
 else if(style==='well'){part(g,cylinder,0xb0a28b,x,y+.45,z,1.2,.9,1.2);part(g,cylinder,0x6aadb9,x,y+.92,z,.82,.05,.82);for(const dx of [-1,1])box(g,0x917451,x+dx,y+1.5,z,.13,2.7,.13);box(g,0xb6915a,x,y+2.7,z,2.5,.16,1.4);}
 else if(style==='snowman'){for(let i=0;i<3;i++)ball(g,0xf4f7f9,x,y+[.55,1.3,1.93][i],z,[.7,.53,.36][i],[.7,.53,.36][i],[.7,.53,.36][i]);ball(g,0xd18a43,x,y+1.94,z+.38,.12,.08,.19);}
 else if(style==='lookout'){for(const dx of [-2,2])for(const dz of [-1.5,1.5])box(g,0x8b6d47,x+dx,y+1.5,z+dz,.18,3,.18);box(g,0xb89b70,x,y+2.9,z,4.6,.22,3.8);box(g,0x9b815b,x,y+3.8,z-1.7,4.6,.15,.15);}
 else if(style==='picnic'){box(g,0xa98961,x,y+.85,z,3.6,.18,1.7);for(const dx of [-1.4,1.4])box(g,0x8e7352,x+dx,y+.4,z,.18,.8,1.5);}
 else if(style==='clean'){for(const dx of [-1,1])box(g,0x5b9371,x+dx,y+.65,z,.8,1.3,.8);}
 else {box(g,0xc2b291,x,y+.08,z,w,.16,d);for(let i=0;i<4;i++)ball(g,0x8b8776,x-1.5+i,y+.2,z,.24,.15,.18);}
 }
 return function buildNature(g,i,j,rects,rand){
 const owns=(x,z)=>{const s=sectorAt(x,z);return s.i===i&&s.j===j;};
 for(const a of natureAreas)if(!a.town)for(const b of natureStructures(a))if(owns(b.x,b.z))structure(g,b,a.id);
 for(const r of rects){const a=biomeAt((r.x0+r.x1)/2,(r.z0+r.z1)/2);if(!a)continue;const n=a.id==='forest'?48:a.id==='snow'?20:a.id==='oasis'?9:15;for(let k=0;k<n;k++){const x=r.x0+rand()*(r.x1-r.x0),z=r.z0+rand()*(r.z1-r.z0);if(!biomeAt(x,z)||roadDistance(x,z)<6||terrainBlocked(x,z)||natureBlocked(x,z,2)||natureAreas.some(p=>Math.hypot(x-p.x,z-p.z)<40))continue;tree(g,x,z,a.id,2.7+rand()*2.8);}}
 };
}
