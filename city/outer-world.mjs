import {freightRoadRects} from './industry.mjs?v=360-rahhala';
import {industryBuilder} from './industry-world.mjs?v=370-rahhala';
import {coast} from './marine.mjs?v=370-rahhala';
import {natureBuilder} from './nature-world.mjs?v=370-rahhala';
import {groundHeight,surfaceHeight,terrainColor,terrainBlocked,river,lake,tunnels,terrainSites,isWater} from './terrain.mjs?v=370-rahhala';
import * as THREE from '../runner/vendor/three.module.min.js';
import {sectorKeys,sectorRects,sectorAt,roadRects,regionAt,regions,outerRoads} from './atlas.mjs?v=347-rahhala';
import {towns} from './towns.mjs?v=370-rahhala';
import {townBuilder} from './town-world.mjs?v=370-rahhala';
export function createOuterWorld(scene,marine,transport,sports,animals){
 const active=new Map(),root=new THREE.Group();scene.add(root);const buildNature=natureBuilder(),buildIndustry=industryBuilder(),buildTowns=townBuilder();
 const cube=new THREE.BoxGeometry(1,1,1),grassGeo=new THREE.ConeGeometry(.22,.4,4),mats=new Map();
 const groundMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),waterMat=new THREE.MeshStandardMaterial({color:0x4d9eb3,roughness:.35}),lakeGeo=new THREE.CircleGeometry(1,64);lakeGeo.rotateX(-Math.PI/2);
 function terrainMesh(group,r,color){const nx=Math.max(1,Math.ceil((r.x1-r.x0)/3)),nz=Math.max(1,Math.ceil((r.z1-r.z0)/3)),pos=[],cols=[],indices=[],col=new THREE.Color();for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=r.x0+(r.x1-r.x0)*i/nx,z=r.z0+(r.z1-r.z0)*j/nz,y=groundHeight(x,z);pos.push(x,y-.045,z);col.setHex(terrainColor(x,z,y)??color);cols.push(col.r,col.g,col.b);if(i<nx&&j<nz){const n=j*(nx+1)+i;indices.push(n,n+nx+1,n+1,n+1,n+nx+1,n+nx+2);}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));geo.setIndex(indices);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,groundMat);mesh.userData.ownedGeometry=true;group.add(mesh);}
 const mat=color=>{if(!mats.has(color))mats.set(color,new THREE.MeshStandardMaterial({color,roughness:1}));return mats.get(color);};
 function surface(group,r,y,height,color){const m=new THREE.Mesh(cube,mat(color));m.scale.set(r.x1-r.x0,height,r.z1-r.z0);m.position.set((r.x0+r.x1)/2,y,(r.z0+r.z1)/2);group.add(m);}
 function build(key){
  const [i,j]=key.split(':').map(Number),group=new THREE.Group(),rects=sectorRects(i,j);
  let seed=(Math.imul(i,73856093)^Math.imul(j,19349663))>>>0;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const decorations=[];
  for(const r of rects){
   const region=regionAt((r.x0+r.x1)/2,(r.z0+r.z1)/2);
   terrainMesh(group,r,region?.color??0x9cba71);
   const lo=Math.max(r.x0,river.x-river.half),hi=Math.min(r.x1,river.x+river.half);if(hi>lo)surface(group,{x0:lo,x1:hi,z0:r.z0,z1:r.z1},-1.15,.06,0x4d9eb3);
   if(r.x0<coast-10)for(const road of roadRects({...r,x1:Math.min(r.x1,coast-10)}))surface(group,road,road.kind==='road'?-.035:.012,road.kind==='road'?.07:.025,road.kind==='road'?0x56626b:0xffe4a4);
   for(const road of freightRoadRects(r))surface(group,road,.018,.036,0x676d70);
   for(let k=0;k<24;k++){const x=r.x0+rand()*(r.x1-r.x0),z=r.z0+rand()*(r.z1-r.z0);
    if(outerRoads.vertical.some(v=>Math.abs(x-v)<5)||outerRoads.horizontal.some(v=>Math.abs(z-v)<5)||regions.some(p=>Math.hypot(x-p.x,z-p.z)<9)||towns.some(a=>Math.abs(x-a.x)<66&&z>a.z-16&&z<a.z+104))continue;
    if(terrainBlocked(x,z)||isWater(x,z)||freightRoadRects({x0:x-.1,x1:x+.1,z0:z-.1,z1:z+.1}).length)continue;decorations.push({x,z,y:surfaceHeight(x,z),s:.6+rand()*.7});
   }
  }
  if(decorations.length){const mesh=new THREE.InstancedMesh(grassGeo,mat(0x638e4c),decorations.length),obj=new THREE.Object3D();decorations.forEach((p,n)=>{obj.position.set(p.x,p.y+.12,p.z);obj.scale.setScalar(p.s);obj.updateMatrix();mesh.setMatrixAt(n,obj.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);}
  for(const p of [...regions,...terrainSites]){const at=sectorAt(p.x,p.z);if(at.i!==i||at.j!==j)continue;
   surface(group,{x0:p.x-4,x1:p.x+4,z0:p.z-4,z1:p.z+4},.018,.04,0xe1d0a4);
   for(const x of [p.x-3.6,p.x+3.6]){surface(group,{x0:x-.08,x1:x+.08,z0:p.z-3.7,z1:p.z-3.5},.75,1.5,0x718b75);}
  }
  const owns=(x,z)=>{const s=sectorAt(x,z);return s.i===i&&s.j===j;};
  const solid=(parent,x,z,w,d,y,h,c)=>surface(parent,{x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2},y,h,c);
  if(owns(lake.x,lake.z)){const mesh=new THREE.Mesh(lakeGeo,waterMat);mesh.scale.set(lake.rx,lake.rz,1);mesh.position.set(lake.x,-1.18,lake.z);group.add(mesh);mesh.scale.set(lake.rx,1,lake.rz);}
  for(const z of outerRoads.horizontal)if(owns(river.x,z)){
   solid(group,river.x,z,32,6.4,-.18,.36,0x6a767c);
   for(const side of [-1,1]){solid(group,river.x,z+side*3.08,32,.18,.55,.18,0xd5d9cd);for(let p=-15;p<=15;p+=5)solid(group,river.x+p,z+side*3.08,.18,.18,.32,.64,0xc5c9bf);}
   for(const p of [-9,9])solid(group,river.x+p,z,2,4.8,-1.35,2.4,0x929997);
  }
  for(const t of tunnels)if(owns(t.x,t.z)){const local=new THREE.Group();local.position.set(t.x,0,t.z);local.rotation.y=t.axis==='x'?Math.PI/2:0;group.add(local);const len=t.length;
   for(const side of [-1,1]){solid(local,side*5.1,0,3.4,len,2.45,4.9,0x8e9285);for(let k=-len/2+2;k<len/2;k+=5)solid(local,side*3.43,k,.12,.44,3.55,.14,0xffdf8a);}
   solid(local,0,0,13.6,len,5.02,.5,0x9da38f);solid(local,0,0,11.6,len-2,5.75,1,0x84936c);
   for(const end of [-1,1]){solid(local,0,end*len/2,13.8,.9,4.65,.7,0xc4beac);for(const side of [-1,1])solid(local,side*4.7,end*len/2,2.4,.9,2.3,4.6,0xc4beac);}
  }
  if(owns(lake.x,268)){solid(group,lake.x,268,12,8,2.4,5.5,0x8d9184);solid(group,lake.x,272.16,4,.35,1.8,6,0x6fc5d5);solid(group,lake.x,274.2,4.6,3.7,-1.1,.14,0xb5e1de);}
  for(const r of rects){for(const x of outerRoads.vertical)if(x>=r.x0&&x<r.x1)for(let z=Math.ceil(r.z0/64)*64;z<r.z1;z+=64){if(x>coast-10||isWater(x,z)||terrainBlocked(x+4.4,z))continue;solid(group,x+4.4,z,.14,.14,.85,1.7,0x6d7775);solid(group,x+4.4,z,.64,.2,1.65,.42,0x437b68);}for(const z of outerRoads.horizontal)if(z>=r.z0&&z<r.z1)for(let x=Math.ceil(r.x0/64)*64;x<r.x1;x+=64){if(x>coast-10||isWater(x,z)||terrainBlocked(x,z+4.4))continue;solid(group,x,z+4.4,.14,.14,.85,1.7,0x6d7775);solid(group,x,z+4.4,.64,.2,1.65,.42,0x437b68);}}
  buildNature(group,i,j,rects,rand);buildTowns(group,i,j,rects,rand);marine.build(group,i,j,rects);transport.build(group,i,j,rects);sports.build(group,i,j,rects);animals.build(group,i,j,rects);buildIndustry.build(group,i,j);root.add(group);return group;
 }
 let signature='',pending=[];
 function update(position,quality=1){const keys=sectorKeys(position.x,position.z,quality===2?2:1),next=new Set(keys),sig=keys.join('|');if(sig===signature){const key=pending.shift();if(key&&!active.has(key))active.set(key,build(key));return;}signature=sig;
  for(const [key,group] of active)if(!next.has(key)){root.remove(group);animals.remove(group);buildIndustry.remove(group);group.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.userData.ownedGeometry)m.geometry.dispose();});active.delete(key);}
  // The square under the player is ready at once; the others follow one per frame.
  const here=sectorAt(position.x,position.z),centre=here.i+':'+here.j,first=!active.size,gap=k=>{const [a,b]=k.split(':').map(Number);return Math.abs(a-here.i)+Math.abs(b-here.j);};
  pending=keys.filter(k=>!active.has(k)).sort((a,b)=>gap(a)-gap(b));
  if(first||pending[0]===centre)do{const key=pending.shift();if(key)active.set(key,build(key));}while(first&&pending.length);
 }
 return {update,updateIndustry:buildIndustry.update,get count(){return active.size;}};
}
