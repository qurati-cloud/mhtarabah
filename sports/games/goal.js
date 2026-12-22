// Goal frame, net and textures shared by the two ball games.
export function goalFrame(c,x,z,ry,W=7.3,Ht=2.6){
 const {THREE,scene,mesh}=c,g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 for(const s of [-1,1])mesh('cyl',0xffffff,s*W/2,Ht/2,0,.075,Ht,.075,g);
 mesh('cyl',0xffffff,0,Ht,0,.075,W+.15,.075,g).rotation.z=Math.PI/2;
 const v=[],D=1.7,line=(...a)=>v.push(...a);
 for(let i=0;i<=18;i++){const q=(i/18-.5)*W;line(q,0,-D,q,Ht,-D*.55,q,Ht,-D*.55,q,Ht,0);}
 for(let i=0;i<=7;i++){const y=i/7*Ht,d=D-(y/Ht)*D*.45;line(-W/2,y,-d,W/2,y,-d,-W/2,y,0,-W/2,y,-d,W/2,y,0,W/2,y,-d);}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
 const net=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55}));g.add(net);g.net=net;return g;
}
export function makeBall(c,r=.24){
 const {THREE,scene}=c,cv=document.createElement('canvas');cv.width=128;cv.height=64;const x=cv.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,128,64);x.fillStyle='#23272d';
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){x.beginPath();x.arc(i*32+(j%2)*16+8,10+j*22,6.5,0,7);x.fill();}
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 const b=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),new THREE.MeshStandardMaterial({map:tex,roughness:.5}));scene.add(b);return b;
}
export function pitch(c,w,l,cz=0){
 const {mesh,theme}=c,g=mesh('disc',theme.ground,0,-.06,cz,190);g.rotation.x=-Math.PI/2;
 const A=c.themeIndex===2?0x79b98f:c.themeIndex===4?0x3a7f5a:0x5fae57,n=10;
 for(let i=0;i<n;i++){const m=mesh('box',i%2?A:new c.THREE.Color(A).offsetHSL(0,0,.045).getHex(),0,-.03,cz-l/2+(i+.5)*l/n,w,.06,l/n);m.receiveShadow=false;}
}
