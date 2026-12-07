import * as THREE from '../runner/vendor/three.module.min.js';
import {animalSpecies,animalServices,capacity} from './animals.mjs?v=353-rahhala';
import {sectorAt} from './atlas.mjs?v=347-rahhala';
export function animalModels(){
 const cube=new THREE.BoxGeometry(1,1,1),sphere=new THREE.SphereGeometry(1,10,7),cone=new THREE.ConeGeometry(1,1,7),mats=new Map(),pens=new Map();
 const mat=c=>{if(!mats.has(c))mats.set(c,new THREE.MeshStandardMaterial({color:c,roughness:.92}));return mats.get(c);};
 function part(g,geo,c,x,y,z,w,h,d){const m=new THREE.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;}
 const box=(g,c,x,y,z,w,h,d)=>part(g,cube,c,x,y,z,w,h,d),ball=(g,c,x,y,z,w,h,d)=>part(g,sphere,c,x,y,z,w,h,d);
 function animal(id){const g=new THREE.Group(),legs=[],wings=[];const feather=['bird','chicken','duck'].includes(id),color={cat:0xb99a73,bird:0x71a5b3,chicken:0xd9c6a0,duck:0xf2e8c7,cow:0xece3d0,sheep:0xede4d3,goat:0xb29d83,horse:0x9d714b,zebra:0xe6e3d8}[id];
 if(feather){const s=id==='bird'?.45:id==='chicken'?.85:1;ball(g,color,0,.49*s,0,.36*s,.34*s,.5*s);ball(g,color,0,.76*s,.29*s,.23*s,.24*s,.24*s);box(g,0xe1a64d,0,.73*s,.54*s,.18*s,.10*s,.25*s);for(const x of [-.26,.26])wings.push(ball(g,color,x*s,.49*s,0,.12*s,.22*s,.35*s));for(const x of [-.13,.13])legs.push(box(g,0xbc894c,x*s,.12*s,0,.07*s,.25*s,.08*s));if(id==='chicken')ball(g,0xc65e44,0,.98*s,.29*s,.10,.13,.06);}
 else{const small=id==='cat',tall=id==='horse'||id==='zebra',s=small?.55:tall?1.4:id==='cow'?1.3:1;
 ball(g,color,0,.85*s,0,.43*s,.45*s,.77*s);ball(g,color,0,(tall?1.44:1.12)*s,.60*s,.29*s,.30*s,.36*s);for(const x of [-.27,.27])for(const z of [-.43,.43])legs.push(box(g,id==='zebra'?0x4e5357:color,x*s,.38*s,z*s,.16*s,.76*s,.17*s));
 for(const x of [-.2,.2])part(g,cone,color,x*s,(tall?1.79:1.42)*s,.60*s,.12*s,.31*s,.13*s);
 if(id==='goat'||id==='cow')for(const x of [-.23,.23])part(g,cone,0xa38f70,x*s,1.52*s,.56*s,.06*s,.31*s,.08*s);
 if(id==='sheep')for(let i=0;i<7;i++)ball(g,0xf2ede1,Math.cos(i)*.24*s,.99*s,Math.sin(i)*.53*s,.26*s,.31*s,.29*s);
 if(id==='zebra')for(let z=-.48;z<.6;z+=.25)for(const x of [-.38,.38])box(g,0x444d51,x*s,.86*s,z*s,.10*s,.61*s,.09*s);
 if(id==='cow')for(const x of [-.39,.39])ball(g,0x555353,x*s,.92*s,-.13*s,.065*s,.25*s,.30*s);
 for(const x of [-.21,.21])ball(g,0x343c3e,x*s,(tall?1.49:1.18)*s,.84*s,.043*s,.05*s,.035*s);
 const tail=box(g,color,0,.90*s,-.83*s,.09*s,.10*s,.55*s);tail.rotation.x=.6;
 }
 return {g,legs,wings};
 }
 function build(group,i,j){const owns=(x,z)=>{const p=sectorAt(x,z);return p.i===i&&p.j===j;};
 for(const a of animalSpecies)if(owns(a.x,a.z)){const {x,z,w,d}=a,pen=new THREE.Group();pen.position.set(x,0,z);group.add(pen);box(pen,a.reserve?0xb9bb80:0xb1bf83,0,.03,0,w,.08,d);
 for(const dx of [-w/2,w/2]){for(let p=-6;p<=6;p+=3)box(pen,0x8c7558,dx,.65,p,.16,1.3,.16);for(const y of [.42,.92])box(pen,0xbc9c75,dx,y,0,.15,.12,d);}
 for(const dz of [-d/2,d/2]){for(let p=-6;p<=6;p+=3)box(pen,0x8c7558,p,.65,dz,.16,1.3,.16);for(const y of [.42,.92])box(pen,0xbc9c75,0,y,dz,w,.12,.15);}
 box(pen,0x9e8462,-4,.24,-5,3,.48,1.6);box(pen,0x65a3b5,4,.22,-5,3,.44,1.6);box(pen,0xd4bc93,0,.025,10,4,.06,4);
 const slots=Array.from({length:capacity},(_,k)=>{const aModel=animal(a.id);pen.add(aModel.g);aModel.g.visible=false;return aModel;});pens.set(a.id,{pen,slots});group.userData.animalPenIds??=[];group.userData.animalPenIds.push(a.id);
 }
 for(const a of animalServices)if(owns(a.x,a.z)){box(group,0xe3d9c5,a.x+6,1.4,a.z,6,2.8,5);box(group,a.id==='vet'?0x7aafa4:0xb3a17b,a.x+6,2.9,a.z,6.6,.4,5.6);box(group,0x8cb1bd,a.x+2.96,1.4,a.z, .08,1.3,2.1);box(group,0xd0bea0,a.x,.03,a.z,5,.06,5);}
 }
 function remove(group){for(const id of group.userData.animalPenIds??[])pens.delete(id);}
 function update(state,time){for(const a of animalSpecies){const p=pens.get(a.id);if(!p)continue;const owned=state.animals.filter(x=>x.species===a.id);for(let k=0;k<p.slots.length;k++){const model=p.slots[k],data=owned[k],preview=a.reserve?k<3:owned.length===0&&k===0;model.g.visible=Boolean(data||preview);if(!model.g.visible)continue;const t=time*.65+k*2.1,baseX=(k%3-1)*3.8,baseZ=(Math.floor(k/3)-.5)*5;model.g.position.set(baseX+Math.sin(t)*.62,.08,baseZ+Math.cos(t)*.62);model.g.rotation.y=t;model.g.scale.setScalar(data?.young?.62:1);for(let n=0;n<model.legs.length;n++)model.legs[n].rotation.x=Math.sin(time*4+n*Math.PI)*.16;for(const wing of model.wings)wing.rotation.z=Math.sin(time*4)*.12;}}}
 return {build,remove,update};
}
