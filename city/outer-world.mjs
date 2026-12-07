import * as THREE from '../runner/vendor/three.module.min.js';
import {sectorKeys,sectorRects,sectorAt,roadRects,regionAt,regions,outerRoads} from './atlas.mjs?v=347-rahhala';
export function createOuterWorld(scene){
 const active=new Map(),root=new THREE.Group();scene.add(root);
 const cube=new THREE.BoxGeometry(1,1,1),grassGeo=new THREE.ConeGeometry(.22,.4,4),mats=new Map();
 const mat=color=>{if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:1}));return mats.get(color);};
 function surface(group,r,y,height,color){const m=new THREE.Mesh(cube,mat(color));m.scale.set(r.x1-r.x0,height,r.z1-r.z0);m.position.set((r.x0+r.x1)/2,y,(r.z0+r.z1)/2);group.add(m);}
 function build(key){
  const [i,j]=key.split(':').map(Number),group=new THREE.Group(),rects=sectorRects(i,j);
  let seed=(Math.imul(i,73856093)^Math.imul(j,19349663))>>>0;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const decorations=[];
  for(const r of rects){
   const region=regionAt((r.x0+r.x1)/2,(r.z0+r.z1)/2);
   surface(group,r,-.17,.24,region?.color??0x9cba71);
   for(const road of roadRects(r))surface(group,road,road.kind==='road'?-.035:.012,road.kind==='road'?.07:.025,road.kind==='road'?0x56626b:0xffe4a4);
   for(let k=0;k<24;k++){const x=r.x0+rand()*(r.x1-r.x0),z=r.z0+rand()*(r.z1-r.z0);
    if(outerRoads.vertical.some(v=>Math.abs(x-v)<5)||outerRoads.horizontal.some(v=>Math.abs(z-v)<5)||regions.some(p=>Math.hypot(x-p.x,z-p.z)<9))continue;
    decorations.push({x,z,s:.6+rand()*.7});
   }
  }
  if(decorations.length){const mesh=new THREE.InstancedMesh(grassGeo,mat(0x638e4c),decorations.length),obj=new THREE.Object3D();decorations.forEach((p,n)=>{obj.position.set(p.x,.12,p.z);obj.scale.setScalar(p.s);obj.updateMatrix();mesh.setMatrixAt(n,obj.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);}
  for(const p of regions){const at=sectorAt(p.x,p.z);if(at.i!==i||at.j!==j)continue;
   surface(group,{x0:p.x-4,x1:p.x+4,z0:p.z-4,z1:p.z+4},.018,.04,0xe1d0a4);
   for(const x of [p.x-3.6,p.x+3.6]){surface(group,{x0:x-.08,x1:x+.08,z0:p.z-3.7,z1:p.z-3.5},.75,1.5,0x718b75);}
  }
  root.add(group);return group;
 }
 let signature='';
 function update(position,quality=1){const keys=sectorKeys(position.x,position.z,quality===2?2:1),next=new Set(keys),sig=keys.join('|');if(sig===signature)return;signature=sig;
  for(const [key,group] of active)if(!next.has(key)){root.remove(group);group.traverse(m=>{if(m.isInstancedMesh)m.dispose();});active.delete(key);}
  for(const key of keys)if(!active.has(key))active.set(key,build(key));
 }
 return {update,get count(){return active.size;}};
}
