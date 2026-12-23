import * as THREE from '../runner/vendor/three.module.min.js';
import {towns,structuresIn,blocksNear,talkers,chests,strolls} from './towns.mjs?v=370-rahhala';
import {surfaceHeight,terrainBlocked,roadDistance,groundHeight} from './terrain.mjs?v=370-rahhala';
import {outerRoads,sectorAt,insideCore,worldBounds} from './atlas.mjs?v=347-rahhala';
import {biomeAt,natureStructures} from './nature.mjs?v=370-rahhala';
import {mountCityCharacter} from './character.mjs?v=335-city';
// Everything still in one map square becomes a single mesh, so a full town costs one draw call.
const flat=g=>g.index?g.toNonIndexed():g;
const T={box:flat(new THREE.BoxGeometry(1,1,1)),cone:flat(new THREE.ConeGeometry(1,1,7)),roof:flat(new THREE.ConeGeometry(.7071,1,4).rotateY(Math.PI/4)),ball:flat(new THREE.SphereGeometry(1,8,6)),cyl:flat(new THREE.CylinderGeometry(1,1,1,8)),gable:null};
T.gable=(()=>{const g=new THREE.BufferGeometry(),a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,0,.5],d=[-.5,0,.5],e=[0,1,-.5],f=[0,1,.5];g.setAttribute('position',new THREE.Float32BufferAttribute([a,d,f,a,f,e,b,e,f,b,f,c,d,c,f,a,e,b].flat(),3));g.computeVertexNormals();return g;})();
const color=new THREE.Color(),m4=new THREE.Matrix4(),q4=new THREE.Quaternion(),eul=new THREE.Euler(),pos=new THREE.Vector3(),scl=new THREE.Vector3(),n3=new THREE.Matrix3(),vec=new THREE.Vector3();
const batchMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});
class Batch{
 constructor(){this.p=[];this.n=[];this.c=[];this.origin=[0,0,0,0];}
 at(x,y,z,face){this.origin=[x,y,z,face*Math.PI/2];return this;}
 add(kind,hex,x,y,z,w,h,d,ry=0,rx=0,rz=0){
  const [ox,oy,oz,a]=this.origin,ca=Math.cos(a),sa=Math.sin(a),g=T[kind];
  pos.set(ox+x*ca+z*sa,oy+y,oz-x*sa+z*ca);q4.setFromEuler(eul.set(rx,ry+a,rz,'YXZ'));scl.set(w,h,d);m4.compose(pos,q4,scl);n3.getNormalMatrix(m4);color.setHex(hex);
  const P=g.attributes.position.array,N=g.attributes.normal.array;
  for(let i=0;i<P.length;i+=3){vec.set(P[i],P[i+1],P[i+2]).applyMatrix4(m4);this.p.push(vec.x,vec.y,vec.z);vec.set(N[i],N[i+1],N[i+2]).applyMatrix3(n3).normalize();this.n.push(vec.x,vec.y,vec.z);this.c.push(color.r,color.g,color.b);}
  return this;
 }
 mesh(){if(!this.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.computeBoundingSphere();const m=new THREE.Mesh(g,batchMaterial);m.userData.ownedGeometry=true;return m;}
}
const WALLS={cedar:[0xd9c9a6,0xcdb98f,0xe0d2b4],medina:[0xe3cda3,0xd8b98a,0xeedcb8],harbor:[0xf2efe4,0xcfe3ea,0xf4e2c4],caravan:[0xd9b47c,0xcfa468,0xe2c18d],null:[0xeadbb8,0xd7c3a0,0xe6cfc0]};
const ROOFS=[0xb5533a,0x9c4a36,0xc2683f],AWN=[0xc94f42,0x2f7f9a,0x4f8f55,0xd99a35,0x7d5a9a];
const pickOf=(list,s)=>list[Math.floor(Math.abs(s)*997)%list.length];
function tree(b,x,z,h,kind){ // local coordinates
 b.add('cyl',0x7c5a3c,x,h*.28,z,.16,h*.56,.16);
 if(kind==='palm'){b.add('cyl',0x8e6d45,x,h*.55,z,.17,h*.7,.17);for(let k=0;k<7;k++){const a=k*.9;b.add('ball',0x4c8a4f,x+Math.sin(a)*1,h*.93-.12,z+Math.cos(a)*1,.24,.1,1.15,a,.35);}}
 else if(kind==='pine'){for(let k=0;k<3;k++)b.add('cone',k===2?0x3f7d50:0x2f6b42,x,h*(.42+k*.2),z,h*(.3-k*.065),h*.42,h*(.3-k*.065));}
 else if(kind==='olive'){b.add('ball',0x7f9a64,x,h*.72,z,h*.42,h*.3,h*.4);b.add('ball',0x8daa72,x+.4,h*.86,z+.2,h*.24,h*.2,h*.24);}
 else{b.add('ball',0x5f9a4b,x,h*.76,z,h*.36,h*.34,h*.36);b.add('ball',0x71ad58,x+.35,h*.95,z+.15,h*.22,h*.2,h*.22);}
}
function opening(b,s,w,d,h,door=0x7a5638){ // door, windows, step
 b.add('box',door,0,1.05,d/2+.03,1.15,2.1,.1).add('box',0xcab58f,0,.08,d/2+.5,1.7,.16,1);
 for(const side of [-1,1]){b.add('box',0xf3ead2,side*w*.3,h*.55,d/2+.02,1.1,1.1,.08).add('box',0x7fb2c6,side*w*.3,h*.55,d/2+.06,.86,.86,.06);b.add('box',0x7fb2c6,side*(w/2+.02),h*.55,0,.06,.9,1);}
}
const draw={
 house(b,s,c){const {lw:w,ld:d,h}=s;b.add('box',pickOf(c,s.seed),0,h/2-.6,0,w,h+1.2,d);opening(b,s,w,d,h);if(s.town==='medina')draw.parapet(b,s,c);else b.add('gable',pickOf(ROOFS,s.seed),0,h,0,w+.9,1.9,d+.9);b.add('box',0xa88d6a,w*.28,h+1.5,-d*.2,.55,1.4,.55);b.add('ball',0x5f9a4b,-w*.36,.35,d/2+.75,.45,.4,.4).add('ball',0xd9607a,-w*.36,.62,d/2+.8,.2,.14,.2);},
 parapet(b,s,c){const {lw:w,ld:d,h}=s;for(const k of [-1,1]){b.add('box',0xcdb288,0,h+.25,k*d/2,w+.2,.5,.3).add('box',0xcdb288,k*w/2,h+.25,0,.3,.5,d+.2);}},
 tallHouse(b,s,c){const {lw:w,ld:d}=s,h=5.6+s.seed*1.6;b.add('box',pickOf(c,s.seed),0,h/2-.6,0,w,h+1.2,d);opening(b,s,w,d,3);for(const x of [-w*.27,w*.27]){b.add('box',0x8a5f3b,x,h*.7,d/2+.3,1.5,1.7,.6).add('box',0x5f3f27,x,h*.7,d/2+.62,1.1,1.2,.05);}draw.parapet(b,{...s,h},c);b.add('ball',0xe2cfa4,-w*.2,h,-d*.15,1.3,1.1,1.3);},
 shop(b,s,c){const {lw:w,ld:d,h}=s,a=pickOf(AWN,s.seed);b.add('box',pickOf(c,s.seed),0,h/2-.6,0,w,h+1.2,d).add('box',0x5d4632,0,1.35,d/2+.03,w*.72,2,.1);for(let i=0;i<6;i++)b.add('box',i%2?0xfff6e4:a,(i-2.5)*w/6.2,2.75,d/2+.75,w/6.2,.1,1.6,0,.28);for(let i=0;i<4;i++){b.add('box',0xa97c4c,(i-1.5)*1.6,.35,d/2+.9,1.2,.6,.9);for(let k=0;k<3;k++)b.add('ball',[0xd8432f,0xe8a02d,0x6aa84f,0x8c4f9f][(i+k)%4],(i-1.5)*1.6-.35+k*.35,.74,d/2+.9,.18,.18,.18);}draw.parapet(b,s,c);},
 bakery(b,s,c){draw.shop(b,s,c);b.add('cyl',0x9b5b3d,s.lw*.3,s.h+1,-s.ld*.2,.5,2.4,.5);},
 school(b,s,c){draw.house(b,s,c);b.add('cyl',0xdddddd,s.lw*.45,2.6,s.ld/2+1.3,.06,5.2,.06).add('box',0x4f8f55,s.lw*.45+.6,4.8,s.ld/2+1.3,1.2,.7,.04);},
 bath(b,s,c){const {lw:w,ld:d,h}=s;b.add('box',c[1],0,h/2-.6,0,w,h+1.2,d);opening(b,s,w,d,h);for(const x of [-w*.25,w*.25])for(const z of [-d*.22,d*.22])b.add('ball',0xe9dcc0,x,h,z,1.8,1.4,1.7);},
 khanWing(b,s,c){const {lw:w,ld:d}=s;b.add('box',c[1],0,2.2,0,w,5.6,d);for(let f=0;f<2;f++)for(let i=0;i<4;i++){b.add('box',0x4a3a2c,(i-1.5)*w/4.3,1.1+f*2.3,d/2+.03,1.2,1.4,.1).add('ball',0x4a3a2c,(i-1.5)*w/4.3,1.8+f*2.3,d/2,.6,.5,.1);}draw.parapet(b,{...s,h:5},c);},
 warehouse(b,s,c){const {lw:w,ld:d}=s;b.add('box',0x9aa9ac,0,1.6,0,w,4.4,d).add('gable',0x5f7480,0,3.8,0,w+.4,1.5,d+.4).add('box',0x4b5b63,0,1.4,d/2+.04,3.4,2.8,.1);for(let i=0;i<3;i++)b.add('box',0xb48a56,-w*.32+i*.9,.45,d/2+1.1,.8,.8,.8);},
 boathouse(b,s,c){draw.house(b,s,c);b.add('box',0xffffff,s.lw*.28,.5,s.ld/2+1.7,.95,.5,2.4).add('box',0x2f7f9a,s.lw*.28,.78,s.ld/2+1.7,1.1,.12,2.6);},
 mudHouse(b,s,c){const {lw:w,ld:d,h}=s;b.add('box',c[Math.floor(s.seed*3)]??0xd9b47c,0,h/2-.6,0,w,h+1.2,d);opening(b,s,w,d,h,0x6b4a2d);for(let i=0;i<5;i++)b.add('cyl',0x7c5a3c,(i-2)*w/5.4,h-.35,d/2+.25,.09,.7,.09,0,Math.PI/2);draw.parapet(b,s,c);if(s.seed>.5)b.add('box',c[0],w*.22,h+.9,-d*.18,w*.4,1.9,d*.45);},
 tentBig(b,s){const {lw:w,ld:d}=s,a=s.seed>.5?0x3b3230:0xb7743f;b.add('gable',a,0,.7,0,w,2.6,d).add('box',0xa24a37,0,.04,0,w*.9,.08,d*.95).add('box',a,0,.35,-d/2,w,1.3,.1);for(const x of [-w/2,w/2])for(const z of [-d/2,d/2])b.add('cyl',0x8b6b45,x,.6,z,.07,1.5,.07);for(const x of [-w*.25,0,w*.25])b.add('box',pickOf(AWN,x+s.seed+3),x,.28,-d*.15,1.4,.36,.8);b.add('box',0xf0dfb4,0,1.05,0,w+.04,.16,d+.04);},
 stalls(b,s){const {lw:w,ld:d}=s;for(const z of [-d*.27,d*.27]){const a=pickOf(AWN,s.seed+z);for(const x of [-w/2+.3,w/2-.3])for(const k of [-1.1,1.1])b.add('cyl',0x8b6b45,x,1.15,z+k,.07,2.3,.07);for(let i=0;i<5;i++)b.add('box',i%2?0xfff6e4:a,(i-2)*w/5,2.4,z,w/5,.12,2.9);b.add('box',0xa97c4c,0,.5,z,w*.86,1,1.5);for(let i=0;i<9;i++)b.add('ball',[0xd8432f,0xe8a02d,0x6aa84f,0x8c4f9f,0xc07b3a][i%5],(i-4)*w*.09,1.1,z+(i%2?.3:-.25),.25,.22,.25);}},
 mosque(b,s,c){const {lw:w,ld:d,h}=s;b.add('box',0xf0e6cd,0,h/2-.5,0,w,h+1,d);draw.parapet(b,s,c);b.add('cyl',0xe3d5b4,0,h+.7,0,3.1,1.6,3.1).add('ball',0x4d9a7c,0,h+1.4,0,3,2.7,3).add('cyl',0xe0b94f,0,h+4.4,0,.07,1.2,.07).add('ball',0xe0b94f,0,h+5,0,.2,.2,.2);
  for(let i=0;i<3;i++)b.add('box',0x6d4a2e,(i-1)*3.4,1.4,d/2+.04,1.7,2.8,.1).add('ball',0x6d4a2e,(i-1)*3.4,2.8,d/2,.85,.7,.12);
  const tall=s.style==='grandMosque';for(const x of tall?[-1,1]:[1]){const X=x*(w/2-1.1);b.add('box',0xeadfc3,X,h+2.4,-d/2+1.1,1.9,5,1.9).add('cyl',0xf0e6cd,X,h+6.4,-d/2+1.1,.8,3.4,.8).add('cyl',0xd9c79c,X,h+5.1,-d/2+1.1,1.35,.35,1.35).add('cone',0x4d9a7c,X,h+9.1,-d/2+1.1,.95,2.1,.95);}
  if(tall)for(const x of [-w*.3,w*.3])b.add('ball',0x4d9a7c,x,h+.1,d*.1,1.5,1.4,1.5);},
 grandMosque(b,s,c){draw.mosque(b,s,c);},
 fort(b,s){const {lw:w,ld:d}=s,k=0xcfae78,t=0xc19c63;b.add('box',k,0,2.4,0,w-1,6,d-1).add('box',0x5b4028,0,1.7,d/2-.45,3,3.4,.3).add('box',t,0,3.7,d/2-.45,4.2,.7,.5);for(const x of [-1,1])for(const z of [-1,1]){b.add('cyl',t,x*(w/2-1.4),3.2,z*(d/2-1.4),1.7,8,1.7).add('cyl',k,x*(w/2-1.4),7.4,z*(d/2-1.4),2,.7,2);for(let i=0;i<6;i++)b.add('box',k,x*(w/2-1.4)+Math.sin(i*1.05)*1.75,8.05,z*(d/2-1.4)+Math.cos(i*1.05)*1.75,.6,.7,.6);}for(let i=0;i<7;i++)for(const z of [-1,1])b.add('box',k,(i-3)*w/9,5.8,z*(d/2-.6),.8,.8,.5);b.add('cyl',0xdddddd,0,7.6,0,.07,4.4,.07).add('box',0xc94f42,.9,9.2,0,1.8,1,.05);},
 lighthouse(b){for(let i=0;i<5;i++)b.add('cyl',i%2?0xd8473f:0xfaf6ea,0,1.2+i*2.3,0,1.9-i*.2,2.4,1.9-i*.2);b.add('cyl',0xfaf6ea,0,12.2,0,1,1.2,1).add('cyl',0x40515a,0,12.6,0,1.5,.3,1.5).add('cyl',0xffe28a,0,13.5,0,.8,1.6,.8).add('cone',0xd8473f,0,15,0,1.25,1.4,1.25).add('box',0x6d4a2e,0,1,1.9,1,2,.2);},
 hut(b,s){const {lw:w,ld:d}=s;b.add('box',0xb98e5c,0,1.1,0,w,2.6,d).add('roof',0x8f7a45,0,3.3,0,w*1.35,2,d*1.35).add('box',0x5b4028,0,1,d/2+.03,1,1.9,.1);},
 well(b){b.add('cyl',0xb9ab92,0,.35,0,1.3,1.3,1.3).add('cyl',0x5aa9bd,0,.96,0,1,.1,1);for(const x of [-1.2,1.2])b.add('box',0x86613c,x,1.6,0,.15,2.6,.15);b.add('gable',0x9c5b3a,0,2.8,0,3.2,.8,1.9).add('cyl',0x86613c,0,2.35,0,.09,2.4,.09,0,0,Math.PI/2);},
 orchard(b,s){for(let i=0;i<3;i++)for(let j=0;j<3;j++)tree(b,(i-1)*3.1,(j-1)*2.8,2.5+((i*3+j)%4)*.25,s.seed>.5?'olive':'tree');b.add('box',0xb9ab92,0,.25,-s.ld/2,s.lw,.9,.35);},
 palmGrove(b,s){for(let i=0;i<5;i++)tree(b,[-3,3,0,-2.6,2.8][i],[-2.6,-2.2,.4,2.7,2.5][i],3.8+((i*7)%4)*.5,'palm');b.add('ball',0x8fae5a,1.5,.12,-.5,.9,.25,.9);},
 pines(b,s){for(let i=0;i<7;i++)tree(b,[-3.5,3.4,0,-2,2.3,-.6,3.8][i],[-2.8,-3,.3,2.9,2.2,-2.6,.6][i],3.6+((i*5)%4)*.8,'pine');},
 farmhouse(b,s,c){draw.house(b,s,c);const w=s.lw;b.add('box',0x8a5e3a,w/2+3.6,.06,0,5,.12,s.ld);for(let i=0;i<4;i++)for(let j=0;j<4;j++)b.add('ball',(i+j)%2?0x6fa24b:0xa5b84c,w/2+1.8+i*1.2,.35,(j-1.5)*1.7,.38,.34,.38);for(const z of [-1,1])b.add('box',0xe8dcc0,w/2+3.6,.55,z*(s.ld/2+.2),5.2,.12,.1);},
 fuel(b,s){b.add('box',0xf4f1e6,-3.6,1.3,-1.2,3.6,3.6,4.6).add('box',0x7fb2c6,-1.75,1.5,-1.2,.08,1.4,3).add('box',0xd8473f,1.9,3.9,.4,6.6,.5,5.6).add('box',0xffffff,1.9,4.2,.4,6.7,.14,5.7);for(const x of [0,3.8])b.add('cyl',0xd9d9d9,x,1.9,.4,.16,4,.16).add('box',0xf2b632,x+.8,.75,.4,.8,1.6,.6);},
 kiosk(b,s,c){draw.stalls(b,{...s,lw:4.6,ld:2.4},c);},
 shelter(b){b.add('box',0x6fa8b8,0,1.2,-.8,4.2,2.2,.08).add('box',0x3f6f7a,0,2.45,0,4.6,.16,2.2).add('box',0xa97c4c,0,.5,-.35,3.4,.14,.6);for(const x of [-2,2])b.add('cyl',0x3f6f7a,x,1.2,.8,.07,2.5,.07);},
 windmill(b,s){b.add('cyl',0xf0e6cd,0,2.8,0,2,7,2).add('cone',0x9c4a36,0,7.4,0,2.4,2.3,2.4).add('box',0x7a5638,0,1,1.98,1,2,.2);for(let i=0;i<4;i++){const a=i*Math.PI/2+.4+s.seed;b.add('box',0xfaf3e0,Math.sin(a)*2.2,6+Math.cos(a)*2.2,2.35,.75,3.9,.08,0,0,-a);}b.add('ball',0x7a5638,0,6,2.3,.3,.3,.3);},
 waterTower(b){for(const x of [-1.3,1.3])for(const z of [-1.3,1.3])b.add('box',0x77868b,x,2.4,z,.18,5.8,.18);b.add('cyl',0x9cc3cf,0,6,0,2,2.4,2).add('cone',0x5f8693,0,7.7,0,2.15,1.1,2.15);},
 hay(b){for(let i=0;i<3;i++)b.add('cyl',0xdcb858,(i-1)*2.1,.9,0,.95,1.6,.95,0,Math.PI/2);b.add('cyl',0xe6c56a,1,2.4,0,.9,1.6,.9,0,Math.PI/2).add('box',0x9b6b3f,-3,.6,1.2,.9,1.1,.9);},
 ruins(b){for(let i=0;i<5;i++)b.add('cyl',0xd3c5a4,(i-2)*1.8,[1.6,.7,1.9,1.1,.5][i],-2.5,.42,[4,2,4.6,3,1.6][i],.42);b.add('box',0xd3c5a4,-.9,4.1,-2.5,4.6,.5,1).add('box',0xc6b691,0,.05,0,8,.3,6.4).add('box',0xd3c5a4,2.6,.4,1.4,1.4,.7,.8,.5);},
 greenhouse(b,s){b.add('box',0xc9e6dc,0,1.1,0,s.lw,2.2,s.ld).add('gable',0xddf2ea,0,2.2,0,s.lw,1.3,s.ld);for(let i=0;i<5;i++)b.add('box',0xf6f6f0,(i-2)*s.lw/4.1,1.15,s.ld/2+.02,.12,2.3,.08);},
 cabin(b,s){const {lw:w,ld:d}=s,h=2.9;for(let i=0;i<5;i++)b.add('box',i%2?0x8f6440:0x7f5636,0,i*.62,0,w,.6,d);b.add('box',0x7f5636,0,-.7,0,w,1.2,d).add('gable',s.z<-760?0xf2f6f8:0x9c4a36,0,h-.1,0,w+1.2,2.3,d+1).add('box',0x4f3521,0,1.05,d/2+.04,1.15,2.1,.1);for(const x of [-1,1])b.add('box',0xffe09a,x*w*.3,1.6,d/2+.05,1,.9,.08);b.add('box',0x9a8f84,w*.3,h+1.3,0,.7,2,.7);},
 woodpile(b){for(let r=0;r<3;r++)for(let i=0;i<5-r;i++)b.add('cyl',i%2?0xa57448:0x8f6440,(i-(4-r)/2)*.85,.4+r*.72,0,.4,2.1,.4,0,Math.PI/2);b.add('box',0xf2f6f8,0,2.35,0,2.8,.14,2.2);},
 lookoutTower(b){for(const x of [-1.4,1.4])for(const z of [-1.4,1.4])b.add('box',0x86613c,x,2.6,z,.22,6.2,.22);b.add('box',0xa97c4c,0,5.4,0,3.8,.22,3.8).add('roof',0x7c4a34,0,8,0,4.6,1.4,4.6);for(const k of [-1,1])b.add('box',0xa97c4c,0,6.2,k*1.8,3.8,.14,.12).add('box',0xa97c4c,k*1.8,6.2,0,.12,.14,3.8);for(const x of [-1.5,1.5])b.add('box',0x86613c,x,6.5,-1.5,.15,2.2,.15);}
};
Object.assign(draw,{
 fountain(b){b.add('cyl',0xcbb891,0,.25,0,2.2,.8,2.2).add('cyl',0x63b7cf,0,.62,0,1.9,.1,1.9).add('cyl',0xdccca6,0,1,0,.35,1.5,.35).add('cyl',0xcbb891,0,1.7,0,.95,.18,.95).add('cyl',0x8fd3e4,0,1.8,0,.8,.06,.8).add('ball',0xbfe8f2,0,2.1,0,.16,.55,.16);for(let i=0;i<6;i++)b.add('ball',0xbfe8f2,Math.sin(i*1.05)*1,1.35,Math.cos(i*1.05)*1,.07,.4,.07);},
 bed(b){b.add('box',0xb79c72,0,.2,0,2.4,.55,5).add('box',0x6b5238,0,.44,0,2.1,.1,4.7);for(let i=0;i<8;i++)b.add('ball',i%2?0x5f9a4b:0x71ad58,(i%2-.5)*1,.65,(i-3.5)*.58,.38,.34,.38).add('ball',[0xe8637c,0xf2c84b,0xffffff,0xa77bd0][i%4],(i%2-.5)*1,.98,(i-3.5)*.58,.17,.14,.17);},
 planter(b,s){b.add('box',0xcbb891,0,.25,0,s.lw,.7,s.ld);tree(b,0,0,s.lw>2?4.2:2.7,s.town==='caravan'||s.town==='harbor'?'palm':s.town==='cedar'?'pine':'olive');},
 step(b,s,c){const w=s.w,d=s.d,k=s.step;
  if(k==='spring'){b.add('box',0xb7ad97,0,1.3,-d*.3,w,2.8,1).add('box',0x8f8a7c,0,.35,.4,w*.8,.7,2.2).add('box',0x63b7cf,0,.72,.4,w*.72,.06,1.9);for(const x of [-1.2,0,1.2])b.add('box',0x9fdcea,x,1.1,-.5,.16,1,.16);b.add('ball',0x5f9a4b,-1.6,2.8,-d*.3,1,.5,.6);}
  else if(k==='oliveMill'){b.add('cyl',0xa9a294,0,.4,0,1.9,.9,1.9).add('cyl',0xc3bcae,.8,1.4,0,.85,.4,.85,0,0,Math.PI/2).add('cyl',0x7c5a3c,0,1.7,0,.12,2.2,.12).add('box',0x7c5a3c,.8,1.4,0,3.2,.14,.14);for(const x of [-2,2])b.add('cyl',0xb9713f,x,.55,1.2,.36,.95,.36).add('cyl',0xb9713f,x,.55,-1.2,.36,.95,.36);}
  else if(k==='saj'){draw.kiosk(b,s,c);b.add('cyl',0x7d6a58,0,.4,-1.7,.8,.8,.8).add('ball',0x3a3634,0,.82,-1.7,.72,.26,.72);}
  else if(k==='khan'){const o=b.origin.slice();for(const f of [0,2]){b.at(o[0],o[1],o[2],f);draw.khanWing(b,{...s,lw:w,ld:d},c);}}
  else if(k==='nets'){for(const x of [-2,0,2])b.add('cyl',0x7c5a3c,x,1.2,0,.09,2.5,.09);for(let i=0;i<9;i++)b.add('box',0xd9cfae,-2+i*.5,1.2,0,.04,1.7,.04);for(let i=0;i<6;i++)b.add('box',0xd9cfae,0,.5+i*.3,0,4,.04,.04).add('ball',0xe5703a,-1.9+i*.75,.3,.2,.16,.16,.16);}
  else if(k==='boats'){b.add('box',0xa97c4c,0,1.1,0,1.7,.9,4).add('box',0xc99a63,0,1.6,0,2.1,.14,4.4);for(let i=0;i<4;i++)b.add('box',0x7c5a3c,0,.35,-1.5+i,2,.7,.16);b.add('cyl',0x7c5a3c,0,2.9,.2,.08,2.6,.08);}
  else if(k==='camels'){b.add('box',0xc9a66b,0,2.6,0,w,.16,d);for(const x of [-w/2+.2,w/2-.2])for(const z of [-d/2+.2,d/2-.2])b.add('cyl',0x7c5a3c,x,1.2,z,.09,2.7,.09);b.add('box',0x8b6b45,0,.4,-1.2,3,.7,.8).add('box',0xd9bd62,0,.75,-1.2,2.7,.2,.6);}
  else{draw.kiosk(b,s,c);if(k==='copper')for(let i=0;i<5;i++)b.add('cyl',0xc4713a,(i-2)*.85,1.95,0,.24,.3,.24).add('ball',0xd98a4e,(i-2)*.85,2.1,0,.2,.14,.2);if(k==='weaving')for(let i=0;i<4;i++)b.add('box',[0xa24a37,0x2f7f9a,0xd99a35,0x4f8f55][i],(i-1.5)*1.1,1.5,-1.7,.95,1.9,.06);}
 }
});
export function townBuilder(){
 return function build(group,i,j,rects,rand){
  const batch=new Batch(),owns=(x,z)=>{const s=sectorAt(x,z);return s.i===i&&s.j===j;};
  for(const s of structuresIn(i+':'+j)){batch.at(s.x,surfaceHeight(s.x,s.z),s.z,s.face);draw[s.style]?.(batch,s,WALLS[s.town]??WALLS.null);}
  batch.at(0,0,0,0);
  for(const a of towns){
   const pave={cedar:0xcdbb95,medina:0xd9c08f,harbor:0xd6cdb6,caravan:0xe0c58c}[a.id],patch=(x,z,w,d,c=pave)=>{if(owns(a.x+x,a.z+z))batch.add('box',c,a.x+x,.005,a.z+z,w,.05,d);};
   for(let v=-14;v<88;v+=6){patch(-22,v+3,5,6);patch(22,v+3,5,6);if(v>34)patch(0,v+3,9,6);}
   for(let u=-62;u<=62;u+=6){patch(u,-7,6,5);patch(u,38,6,4.4);patch(u*.45,84,3,6);}
   for(let u=-18;u<=18;u+=6)for(let v=0;v<36;v+=6)patch(u,v+3,6,6,(u/6+v/6)%2?pave:new THREE.Color(pave).offsetHSL(0,0,.05).getHex());
   for(const u of [-19.3,19.3,-24.6,24.6])for(const v of [-4,24,52,80])if(owns(a.x+u,a.z+v)){batch.add('cyl',0x44504e,a.x+u,1.5,a.z+v,.07,3,.07).add('ball',0xffe7a3,a.x+u,3.1,a.z+v,.26,.3,.26);}
   for(const s of natureStructures(a))if(owns(s.x,s.z)){batch.at(s.x,0,s.z,0);draw.step(batch,{...s,step:s.style,town:a.id,lw:s.w,ld:s.d,h:3,seed:.37},WALLS[a.id]);batch.at(0,0,0,0);}
   for(const v of [44,56,68,80])for(let k=0;k<9;k++)if(owns(a.x+(k-4)*1.45,a.z+v)){batch.add('box',AWN[(k+v)%5],a.x+(k-4)*1.45,3.75+Math.abs(k-4)*.13,a.z+v,.62,.55,.04);if(k===0||k===8)batch.add('cyl',0x7c5a3c,a.x+(k-4)*1.5,2.2,a.z+v,.07,4.6,.07);}
   for(const v of [12,26])for(const u of [-1,1])if(owns(a.x+u*19.4,a.z+v))batch.add('box',0xa97c4c,a.x+u*19.4,.5,a.z+v,.7,.14,2.4).add('box',0x5d6b63,a.x+u*19.4,.25,a.z+v,.5,.5,.2);
   for(const u of [-1,1])if(owns(a.x+u*5.2,a.z-10)){batch.add('box',0xcbb488,a.x+u*5.2,2.2,a.z-10,1.3,5,1.3).add('ball',0x4d9a7c,a.x+u*5.2,4.8,a.z-10,.75,.7,.75);if(u===1)batch.add('box',0xd9c59a,a.x,4.4,a.z-10,10.4,.9,1);}
   for(let k=0;k<10;k++){const u=(k%2?1:-1)*66,v=k*10-2;if(owns(a.x+u,a.z+v)&&!(a.id==='harbor'&&u>0))tree(batch,a.x+u,a.z+v,3.4+k%3*.6,a.id==='caravan'?'palm':a.id==='cedar'?'pine':a.id==='harbor'?'palm':'olive');}
   if(a.id==='caravan')for(const [u,v] of [[-12,6],[-9,3],[13,4]])if(owns(a.x+u,a.z+v)){const x=a.x+u,z=a.z+v,k=0xc39a5f;batch.add('ball',k,x,1.55,z,.55,.5,1.1).add('ball',k,x,2.05,z-.1,.36,.5,.42).add('cyl',k,x,2,z+1.15,.16,1.2,.16,0,.5).add('ball',k,x,2.62,z+1.5,.2,.2,.4).add('box',0xa24a37,x,2,z-.1,1.05,.1,.8);for(const p of [-.32,.32])for(const o of [-.65,.65])batch.add('cyl',0xa9824c,x+p,.6,z+o,.1,1.3,.1);}
   if(a.id==='harbor'){for(let k=0;k<5;k++){const x=1192,z=a.z-20+k*24;if(owns(1185,z)){batch.at(0,0,0,0).add('box',0xb08a5d,1194,.35,z,22,.24,3);for(let p=0;p<6;p++)batch.add('cyl',0x7c5a3c,1186+p*3.6,-.7,z+1.3,.14,2.4,.14).add('cyl',0x7c5a3c,1186+p*3.6,-.7,z-1.3,.14,2.4,.14);const c=pickOf(AWN,k*.13+.1);batch.add('box',c,1204,-.1,z+5,6,1.1,2.2).add('box',0xf7f1e0,1204,.55,z+5,6.3,.2,2.5).add('box',0xf7f1e0,1202.6,1.3,z+5,1.8,1.4,1.6).add('cyl',0x86613c,1205.4,2.6,z+5,.08,4,.08);}}}
  }
  // Scattered trees, bushes, rocks and flowers over the whole countryside.
  for(const r of rects){const biome=biomeAt((r.x0+r.x1)/2,(r.z0+r.z1)/2);const n=biome?8:Math.round(26*(r.x1-r.x0)*(r.z1-r.z0)/9216);
   for(let k=0;k<n;k++){const x=r.x0+rand()*(r.x1-r.x0),z=r.z0+rand()*(r.z1-r.z0),kind=rand(),size=rand();
    if(roadDistance(x,z)<7||terrainBlocked(x,z,2.2)||groundHeight(x,z)<-.2||towns.some(a=>Math.hypot(x-a.x,z-a.z-45)<88)||x>1180)continue;
    batch.at(x,surfaceHeight(x,z),z,0);const cold=z<-700,dry=z>740;
    if(kind<.52)tree(batch,0,0,2.7+size*2.6,cold?'pine':dry?'palm':size>.6?'olive':size>.3?'pine':'tree');
    else if(kind<.72)batch.add('ball',dry?0xa3a765:0x6a9c50,0,.3,0,.7+size*.5,.5,.7+size*.4).add('ball',dry?0xb5b573:0x7bb05e,.6,.24,.3,.5,.38,.5);
    else if(kind<.84)batch.add('ball',0x9a978c,0,.2,0,.6+size*.7,.4+size*.3,.7,size*3).add('ball',0xaaa79b,.7,.14,.3,.35,.25,.4);
    else if(!cold)for(let f=0;f<6;f++)batch.add('ball',[0xe8637c,0xf2c84b,0xffffff,0xa77bd0][Math.floor(size*4)],Math.sin(f*2.1)*.8,.28,Math.cos(f*2.1)*.7,.13,.12,.13).add('cyl',0x5f8f45,Math.sin(f*2.1)*.8,.12,Math.cos(f*2.1)*.7,.025,.3,.025);
    else batch.add('ball',0xf4f8fa,0,.1,0,1+size,.3,.9+size);
   }}
  const mesh=batch.mesh();if(mesh){mesh.name='towns';group.add(mesh);}
 };
}
// People, cars and treasure chests appear only around the player.
export function townLife(scene,cameraWalls){
 const names=['father','youngWoman','mohammad','mother','youngMan','habiba','father','youngWoman'],people=[],cube=new THREE.BoxGeometry(1,1,1);
 const wallMaterial=new THREE.MeshBasicMaterial({visible:false}),walls=Array.from({length:26},()=>{const m=new THREE.Mesh(cube,wallMaterial);m.position.y=-500;m.updateMatrixWorld();scene.add(m);cameraWalls.push(m);return m;});
 const person=(name,i)=>{const model=mountCityCharacter(scene,name);model.avatar.visible=false;const adult=name!=='mohammad'&&name!=='habiba';model.avatar.scale.setScalar(adult?.95:.8);people.push(model);return {model,i,spot:null,offset:0,dir:i%2?1:-1,wait:0};};
 let walkers=null,hosts=null,cars=null,lastWall='',tick=0;
 const chestMeshes=new Map();
 function chestMesh(c){const g=new THREE.Group(),mat=h=>new THREE.MeshStandardMaterial({color:h,roughness:.5});const part=(h,x,y,z,w,hh,d)=>{const m=new THREE.Mesh(cube,mat(h));m.position.set(x,y,z);m.scale.set(w,hh,d);g.add(m);return m;};part(0x8a5530,0,.3,0,1.1,.6,.75);const lid=part(0xa3683b,0,.72,0,1.16,.26,.8);part(0xf0c040,0,.55,.4,.22,.26,.08);for(const x of [-.42,.42])part(0xf0c040,x,.45,0,.1,.93,.83);const star=new THREE.Mesh(new THREE.OctahedronGeometry(.28),new THREE.MeshStandardMaterial({color:0xffd34e,emissive:0xc08a10}));star.position.y=1.7;g.add(star);g.position.set(c.x,surfaceHeight(c.x,c.z),c.z);g.userData={star,lid};scene.add(g);return g;}
 function makeCar(i){const g=new THREE.Group(),c=[0xd8473f,0x2f7f9a,0xf2b632,0x4f8f55,0xf4f1e6,0x7d5a9a][i%6],truck=i%3===2;scene.add(g);const part=(h,x,y,z,w,hh,d)=>{const m=new THREE.Mesh(cube,new THREE.MeshStandardMaterial({color:h,roughness:.55}));m.position.set(x,y,z);m.scale.set(w,hh,d);g.add(m);};part(c,0,.62,0,1.8,.62,truck?4.8:3.8);if(truck){part(c,0,1.4,1.5,1.7,1,1.4);part(0xe8dcc0,0,1.55,-.9,1.9,1.4,2.8);part(0x9fd0de,0,1.55,2.22,1.4,.55,.05);}else{part(c,0,1.12,-.2,1.6,.5,2);part(0x9fd0de,0,1.12,-.2,1.66,.36,1.7);}for(const x of [-.85,.85])for(const z of [-1.2,1.2])part(0x22272a,x,.34,z*(truck?1.25:1),.28,.66,.66);for(const x of [-.6,.6]){part(0xfff2b8,x,.68,truck?2.42:1.92,.34,.2,.05);part(0xc92f2f,x,.68,truck?-2.42:-1.92,.34,.2,.05);}g.visible=false;return {g,axis:null,speed:7.5+i%3*1.6,v:0};}
 const outside=(p,m=0)=>!insideCore(p.x-Math.sign(p.x)*m,p.z)||!insideCore(p.x,p.z-Math.sign(p.z)*m);
 function walk(p,dt,player,time){const a=p.model.avatar,s=p.spot;let moving=false;
  const d=Math.hypot(a.position.x-player.x,a.position.z-player.z);
  if(p.wait>0)p.wait-=dt;else if(d>1.5){const next=p.offset+p.dir*dt*1.05,x=s.x+(s.axis==='x'?next:0),z=s.z+(s.axis==='z'?next:0);if(Math.abs(next)>4||terrainBlocked(x,z,.32)){p.dir*=-1;p.wait=.6+(p.i%3)*.7;}else{p.offset=next;a.position.set(x,surfaceHeight(x,z),z);moving=true;}}
  const want=d<=2.6?Math.atan2(player.x-a.position.x,player.z-a.position.z):s.axis==='x'?p.dir*Math.PI/2:p.dir>0?0:Math.PI;let q=want-a.rotation.y;q=Math.atan2(Math.sin(q),Math.cos(q));a.rotation.y+=q*Math.min(1,dt*7);
  const k=time*7+p.i;p.model.feet.forEach((f,j)=>f.position.z=moving?Math.sin(k+j*Math.PI)*.13:0);p.model.arms.forEach((r,j)=>r.rotation.x=d<=2.6&&j===1?-2.5+Math.sin(time*8)*.25:moving?Math.sin(k+(1-j)*Math.PI)*.35:0);}
 function update(dt,time,player,quality,found){
  if(!walkers&&!outside(player,-40))return;
  walkers??=names.map(person);hosts??=[person('father',20),person('mother',21)];cars??=Array.from({length:6},(_,i)=>makeCar(i));
  const active=outside(player,-40);tick-=dt;
  if(tick<0){tick=.5;
   const used=new Set(walkers.filter(p=>p.spot).map(p=>p.spot)),limit=active?[3,5,8][quality]??5:0;
   walkers.forEach((p,i)=>{if(p.spot&&(i>=limit||Math.hypot(p.spot.x-player.x,p.spot.z-player.z)>72)){used.delete(p.spot);p.spot=null;p.model.avatar.visible=false;}});
   const near=active?strolls.filter(s=>!used.has(s)&&Math.hypot(s.x-player.x,s.z-player.z)<66&&!terrainBlocked(s.x,s.z,.35)).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z)):[];
   walkers.forEach((p,i)=>{if(p.spot||i>=limit||!near.length)return;p.spot=near.shift();p.offset=0;const a=p.model.avatar;a.position.set(p.spot.x,surfaceHeight(p.spot.x,p.spot.z),p.spot.z);a.visible=true;});
   const town=towns.find(a=>Math.hypot(a.x-player.x,a.z+20-player.z)<75);hosts.forEach((p,i)=>{const a=p.model.avatar;a.visible=Boolean(town);if(town){const s=talkers.find(k=>k.townId===town.id&&k.index===i);a.position.set(s.x,surfaceHeight(s.x,s.z),s.z);}});
   for(const c of chests){const show=!found.includes(c.id)&&Math.hypot(c.x-player.x,c.z-player.z)<70;if(show&&!chestMeshes.has(c.id))chestMeshes.set(c.id,chestMesh(c));const m=chestMeshes.get(c.id);if(m)m.visible=show;}
  }
  for(const p of walkers)if(p.spot)walk(p,dt,player,time);
  for(const p of hosts){const a=p.model.avatar;if(!a.visible)continue;const d=Math.hypot(a.position.x-player.x,a.position.z-player.z);if(d<9)a.rotation.y=Math.atan2(player.x-a.position.x,player.z-a.position.z);p.model.arms[1].rotation.x=d<9?-2.6+Math.sin(time*7)*.3:0;}
  for(const m of chestMeshes.values())if(m.visible){m.userData.star.rotation.y=time*2;m.userData.star.position.y=1.7+Math.sin(time*3)*.12;}
  const carLimit=active?[2,4,6][quality]??4:0;
  cars.forEach((c,i)=>{const g=c.g;
   if(i>=carLimit){g.visible=false;c.axis=null;return;}
   if(!c.axis||Math.hypot(g.position.x-player.x,g.position.z-player.z)>95){
    c.axis=null;g.visible=false;const options=[...outerRoads.vertical.map(v=>['z',v,Math.abs(v-player.x)]),...outerRoads.horizontal.map(v=>['x',v,Math.abs(v-player.z)])].filter(o=>o[2]<60).sort((a,b)=>a[2]-b[2]);if(!options.length)return;
    const [axis,line]=options[i%Math.min(2,options.length)],dir=i%2?1:-1,along=(axis==='z'?player.z:player.x)-dir*(62+(i*13)%28)*(Math.floor(time*3+i)%3?1:-1);
    const lane=line+(axis==='z'?-dir:dir)*1.65,p=axis==='z'?{x:lane,z:along}:{x:along,z:lane};
    if(!outside(p,6)||p.x>1172||Math.abs(p.z)>worldBounds.z-6||Math.abs(p.x)>worldBounds.x-6||cars.some(o=>o!==c&&o.axis&&Math.hypot(o.g.position.x-p.x,o.g.position.z-p.z)<9))return;
    c.axis=axis;c.dir=dir;c.v=c.speed;g.position.set(p.x,0,p.z);g.rotation.y=axis==='z'?(dir>0?0:Math.PI):dir*Math.PI/2;g.visible=true;}
   const ahead=o=>{const f=c.axis==='z'?(o.z-g.position.z)*c.dir:(o.x-g.position.x)*c.dir,l=c.axis==='z'?Math.abs(o.x-g.position.x):Math.abs(o.z-g.position.z);return f>-1&&f<10&&l<2.3;};
   const stop=ahead(player)||cars.some(o=>o!==c&&o.axis&&ahead(o.g.position));c.v+=Math.max(-22*dt,Math.min(7*dt,(stop?0:c.speed)-c.v));g.position[c.axis]+=c.dir*c.v*dt;
   if(!outside(g.position,4)||g.position.x>1174||Math.abs(g.position.z)>worldBounds.z-5||Math.abs(g.position.x)>worldBounds.x-5){c.axis=null;g.visible=false;}
  });
  const key=Math.round(player.x/3)+':'+Math.round(player.z/3);
  if(key!==lastWall){lastWall=key;const list=blocksNear(player.x,player.z).filter(b=>Math.hypot(b.x-player.x,b.z-player.z)<22).slice(0,walls.length);walls.forEach((m,i)=>{const b=list[i];if(b){m.position.set(b.x,surfaceHeight(b.x,b.z)+2,b.z);m.scale.set(b.w,5,b.d);}else m.position.y=-500;m.updateMatrixWorld();});}
 }
 return {update,get stats(){return {people:walkers?.filter(p=>p.spot).length??0,cars:cars?.filter(c=>c.axis).length??0};}};
}
