// One track engine, four different races: cars, horses, swimming and skiing.
import {THREE,clamp,lerp,damp} from '../core.js';
const KIND={
 cars:{loop:true,R:118,laps:2,half:7,speed:37,accel:15,steer:12,push:.0055,rivals:5,cam:[8.2,4.2,9],color:0x4a5158},
 horses:{loop:true,R:78,laps:1.45,half:6.5,speed:17,accel:9,steer:7.5,push:.006,rivals:5,cam:[7.2,4,8],color:0xc49a63},
 swim:{loop:false,len:330,half:6.5,speed:6.2,accel:5,steer:4.6,push:0,rivals:4,cam:[5.6,4.3,6],color:0x2f9fc4},
 ski:{loop:false,len:1050,half:12,speed:25,accel:7,steer:12.5,push:.0035,rivals:3,cam:[7.5,4.4,10],color:0xf4f9fd}
};
export default kind=>c=>{
 const K=KIND[kind],{scene,camera,mesh,rnd,t,num,hard,input}=c,H=K.half;
 const swim=kind==='swim',ski=kind==='ski',horse=kind==='horses',car=kind==='cars';
 // --- path
 const pts=[],N=K.loop?520:Math.ceil(K.len/2.5)+60;
 const a=.10+rnd()*.13,b=.05+rnd()*.10,p1=rnd()*6,p2=rnd()*6;
 if(K.loop)for(let i=0;i<N;i++){const q=i/N*Math.PI*2,r=K.R*(1+a*Math.sin(2*q+p1)+b*Math.sin(3*q+p2));pts.push(new THREE.Vector3(Math.cos(q)*r,0,Math.sin(q)*r));}
 else for(let i=0;i<N;i++){const z=-i*2.5+20;pts.push(new THREE.Vector3(ski?Math.sin(i*.030+p1)*22+Math.sin(i*.071+p2)*6-Math.sin(p1)*22:0,ski?-(i*2.5)*.17:0,z));}
 const S=[0];for(let i=1;i<=N;i++)S.push(S[i-1]+(i<N||K.loop?pts[i%N].distanceTo(pts[i-1]):0));
 const total=K.loop?S[N]:S[N-1],start=K.loop?0:20;
 const dist=(K.loop?total*K.laps:K.len*(.8+.35*Math.min(1,hard)))*c.settings.time;
 const O={p:new THREE.Vector3(),f:new THREE.Vector3(),r:new THREE.Vector3(),pitch:0};
 function at(s,out=O){
  s+=start;s=K.loop?((s%total)+total)%total:clamp(s,0,total-.01);
  let lo=0,hi=N;while(hi-lo>1){const m=lo+hi>>1;if(S[m]<=s)lo=m;else hi=m;}
  const A=pts[lo%N],B=pts[K.loop?(lo+1)%N:Math.min(N-1,lo+1)],A0=pts[K.loop?(lo+N-1)%N:Math.max(0,lo-1)],B1=pts[K.loop?(lo+2)%N:Math.min(N-1,lo+2)],k=(s-S[lo])/Math.max(.001,S[lo+1]-S[lo]);
  out.p.lerpVectors(A,B,k);out.f.set(lerp(B.x-A0.x,B1.x-A.x,k),0,lerp(B.z-A0.z,B1.z-A.z,k)).normalize();out.r.set(-out.f.z,0,out.f.x);return out;
 }
 const place=(obj,s,lat,y=0,turn=0)=>{at(s);obj.position.copy(O.p).addScaledVector(O.r,lat);obj.position.y+=y;obj.rotation.set(0,Math.atan2(O.f.x,O.f.z)+turn,0);return obj;};
 // --- ground and ribbons
 function ribbon(l1,l2,y,color,every,opt){
  const v=[],idx=[],step=K.loop?1:1,M=K.loop?N:N-2,o={p:new THREE.Vector3(),f:new THREE.Vector3(),r:new THREE.Vector3()};
  for(let i=0;i<=M;i+=step){at(S[i%N]-start+(i===N?-.001:0),o);if(i===N)at(-start,o);for(const l of [l1,l2])v.push(o.p.x+o.r.x*l,o.p.y+y,o.p.z+o.r.z*l);}
  for(let i=0;i<M;i++)if(!every||i%(every*2)<every){const q=i*2;idx.push(q,q+2,q+1,q+1,q+2,q+3);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();
  const m=mesh(g,c.mat(color,{side:THREE.DoubleSide,...opt}));m.frustumCulled=false;return m;
 }
 const th=c.theme;
 if(ski){ribbon(-95,-H-.8,-.04,c.themeIndex===4?0xb9cbe6:0xe8f1f8);ribbon(H+.8,95,-.04,c.themeIndex===4?0xb9cbe6:0xe8f1f8);ribbon(-H-1,H+1,0,0xffffff);ribbon(-H-1.2,-H-.9,.04,0x4b8fd6,3);ribbon(H+.9,H+1.2,.04,0xd65b4b,3);}
 else{
  const g=mesh('disc',swim?0xe3d5b4:th.ground,0,-.08,swim?-170:0,swim?420:340);g.rotation.x=-Math.PI/2;
  if(swim){
   ribbon(-H-1.6,H+1.6,.0,0xcfd8dc);ribbon(-H-.6,H+.6,.03,K.color,0,{roughness:.2,metalness:.1});
   for(const l of [-H/3*1.0,H/3*1.0]){ribbon(l-.08,l+.08,.07,0xf2f2f2,2);ribbon(l-.09,l+.09,.075,0xe05656,4);}
  }else{
   ribbon(-H-1.1,H+1.1,-.03,car?0xf4f4f4:0xffffff);if(car){ribbon(-H-1.1,-H,.0,0xd8473f,2);ribbon(H,H+1.1,.0,0xd8473f,2);}
   ribbon(-H,H,.02,K.color);if(car)ribbon(-.12,.12,.04,0xffffff,3);
  }
 }
 // --- scenery (nothing on the path itself)
 const far=(x,z,min)=>{let d=1e9;for(let i=0;i<N;i+=4)d=Math.min(d,(pts[i].x-x)**2+(pts[i].z-z)**2);return d>min*min;};
 const spots=[];
 if(K.loop){for(let i=0;i<420&&spots.length<150;i++){const q=rnd()*6.28,r=Math.sqrt(rnd())*(K.R*2);const x=Math.cos(q)*r,z=Math.sin(q)*r;if(far(x,z,H+6))spots.push([x,0,z,.8+rnd()*1.3]);}}
 else for(let s=0;s<total-60;s+=ski?7:9)for(const side of [-1,1]){const l=side*(H+(ski?4:7)+rnd()*(ski?30:16));at(s);spots.push([O.p.x+O.r.x*l,O.p.y,O.p.z+O.r.z*l,.8+rnd()*1.1]);}
 c.trees(spots,ski||c.themeIndex===2);
 if(!ski){at(6);const ang=Math.atan2(O.f.x,O.f.z);for(const side of [-1,1]){at(14);c.stand(O.p.x+O.r.x*side*(H+9),O.p.z+O.r.z*side*(H+9),24,ang+(side>0?-Math.PI/2:Math.PI/2));}}
 if(!swim){const hills=[];for(let i=0;i<18;i++){const q=i/18*6.28;hills.push(ski?[Math.cos(q)*210,-60-i%3*20,-i*62,60+rnd()*40,90+rnd()*50,60]:[Math.cos(q)*285,-6,Math.sin(q)*285,55+rnd()*40,40+rnd()*55,55]);}c.instances('cone',c.themeIndex===2||ski?0xcfdfec:0x7f9c8f,hills);}
 // start and finish arches
 function arch(s,color){const g=new THREE.Group();mesh('cyl',0xf0f0f0,-H-1.4,3,0,.22,6,.22,g);mesh('cyl',0xf0f0f0,H+1.4,3,0,.22,6,.22,g);mesh('box',color,0,6,0,H*2+3.2,1.2,.3,g);for(let i=0;i<10;i++)mesh('box',i%2?0x222222:0xffffff,(i-4.5)*(H*2+3)/10,6,.17,(H*2+3)/10,.5,.02,g);scene.add(g);place(g,s,0);}
 arch(0,0x3a8f65);arch(dist,0xd94f4f);
 // --- racers
 function makeCar(color,person){
  const g=new THREE.Group();scene.add(g);
  mesh('box',color,0,.55,0,1.9,.5,3.9,g);mesh('box',color,0,.72,1.35,1.6,.22,1.3,g);mesh('box',0x20262c,0,.86,-.25,1.35,.24,1.7,g);
  mesh('box',0x9fd8ee,0,1.08,.62,1.4,.42,.07,g).rotation.x=-.45;mesh('box',color,0,1.25,-1.8,1.9,.1,.5,g);for(const x of [-.7,.7])mesh('box',0x222222,x,1,-1.8,.08,.45,.3,g);
  for(const x of [-.6,.6]){mesh('ball',0xfff3b0,x,.62,1.98,.2,.14,.08,g);mesh('box',0xd62f2f,x,.66,-1.97,.4,.13,.04,g);}
  g.wheels=[];for(const x of [-1,1])for(const z of [-1.25,1.25]){const w=mesh('cyl',0x1c1e20,x,.38,z,.4,.34,.4,g);w.rotation.z=Math.PI/2;g.wheels.push(w);}
  person.avatar.removeFromParent();g.add(person.avatar);person.avatar.scale.setScalar(.8);person.seat(true);person.avatar.position.set(0,.55,-.45);person.arms.forEach((r,i)=>{r.rotation.x=-1.25;r.rotation.z=(i?-1:1)*.12;});
  person.busy=true;return g;
 }
 function makeHorse(color,person){
  const g=new THREE.Group();scene.add(g);const dark=new THREE.Color(color).multiplyScalar(.45).getHex();
  mesh('ball',color,0,1.35,0,.42,.46,1.0,g);mesh('ball',color,0,1.42,-.62,.42,.45,.5,g);
  const neck=new THREE.Group();neck.position.set(0,1.6,.75);g.add(neck);neck.rotation.x=.55;mesh('cyl',color,0,.4,0,.2,.95,.25,neck);mesh('ball',color,0,.92,.2,.17,.2,.4,neck);mesh('ball',dark,0,.85,.52,.12,.13,.13,neck);mesh('box',dark,0,.55,-.24,.08,.95,.16,neck);for(const x of [-.09,.09])mesh('cone',color,x,1.18,0,.06,.2,.06,neck);
  const tail=mesh('ball',dark,0,1.25,-1.15,.1,.45,.12,g);tail.rotation.x=.4;mesh('box',0x8d3b3b,0,1.76,-.05,.72,.1,.7,g);
  g.legs=[];for(const [x,z] of [[-.22,.65],[.22,.65],[-.22,-.65],[.22,-.65]]){const l=new THREE.Group();l.position.set(x,1.15,z);g.add(l);mesh('cyl',color,0,-.3,0,.11,.65,.12,l);mesh('cyl',dark,0,-.82,0,.08,.55,.08,l);g.legs.push(l);}
  g.neck=neck;person.avatar.removeFromParent();g.add(person.avatar);person.avatar.scale.setScalar(.82);person.seat(true);person.avatar.position.set(0,1.62,-.12);person.arms.forEach(r=>r.rotation.x=-.95);person.busy=true;return g;
 }
 function makeSwimmer(person){const g=new THREE.Group();scene.add(g);person.avatar.removeFromParent();g.add(person.avatar);person.avatar.rotation.x=1.36;person.avatar.position.set(0,-.36,-.85);person.busy=true;return g;}
 function makeSkier(person){const g=new THREE.Group();scene.add(g);person.avatar.removeFromParent();g.add(person.avatar);person.avatar.position.y=.1;for(const x of [-.17,.17]){mesh('box',0xe2503f,x,.05,.12,.13,.05,1.9,g);mesh('box',0xe2503f,x,.14,1.1,.13,.05,.3,g).rotation.x=-.6;}person.crouch(.28);person.arms.forEach((r,i)=>{r.rotation.x=-.6;const pole=mesh('cyl',0x555555,0,-.55,-.25,.015,1.1,.015,r);pole.rotation.x=.9;});person.busy=true;return g;}
 const colors=[0xf2b632,0x3c79c9,0xc8453c,0x2f8f5b,0x6b4fa3,0x2b8aa8],coats=[0x8a5230,0x5b3a26,0xc9a06a,0xe9e3d8,0x3a2e2a,0xa8683c];
 const make=(i,p)=>car?makeCar(colors[i],p):horse?makeHorse(coats[i],p):swim?makeSwimmer(p):makeSkier(p);
 const me={s:0,lat:swim?0:0,v:0,y:0,vy:0,hop:0,obj:null,p:c.person()};me.obj=make(0,me.p);
 const rivals=[];
 for(let i=0;i<K.rivals;i++){const p=c.person(c.rivals[i%6]),r={p,obj:make(i+1,p),s:(car||horse)?3+Math.floor(i/2)*(car?6:4.5)+3:1,lat:(i%2?1:-1)*(swim?[4.6,4.6,2.6,2.6][i]:H*.45+(i%3)*.8),v:0,skill:.86+hard*.12+i*.021-(i===K.rivals-1?-.01:0),want:0,think:rnd()*2,y:0};r.want=r.lat;rivals.push(r);}
 const shadows=[me,...rivals].map(()=>c.shadow(car?1.5:horse?1.1:swim?.01:.6));
 // --- things on the track
 const items=[],gem=new THREE.OctahedronGeometry(.42),pool={};
 const add=(type,s,lat,obj,w,extra={})=>{place(obj,s,lat,extra.y||0);scene.add(obj);items.push({type,s,lat,obj,w,on:true,...extra});};
 const g3=()=>new THREE.Group();
 function star(s,lat,y=.9,type='star'){const m=mesh(gem,type==='gold'?0xff9f1c:0xffd23f,0,0,0,type==='gold'?1.6:1,undefined,undefined,scene,{emissive:0xb87800,roughness:.3});add(type,s,lat,m,1.25,{y});}
 function row(s,lat,n,gap,curve=0){for(let i=0;i<n;i++)star(s+i*gap,clamp(lat+Math.sin(i/n*3.1)*curve,-H+1,H-1),swim?.35:.9);}
 function boost(s,lat){const g=g3();const m=mesh('box',0x18c5b5,0,.06,0,2.6,.05,3.2,g,{emissive:0x0a7a70});for(let i=0;i<3;i++){for(const x of [-1,1]){const a=mesh('box',0xffffff,x*.42,.11,-.9+i*.9,.95,.03,.2,g);a.rotation.y=x*.7;}}add('boost',s,lat,g,1.7);}
 function hurdle(s,lat,w){const g=g3();for(const x of [-w,w])mesh('cyl',0xffffff,x,.55,0,.08,1.1,.08,g);for(let i=0;i<6;i++)mesh('box',i%2?0xffffff:0xe2503f,(i-2.5)*w/3,.78,0,w/3,.22,.1,g);mesh('box',0x3f8a4a,0,.3,0,w*2,.55,.3,g);add('hurdle',s,lat,g,w+.3,{h:.75});}
 function cone(s,lat){const g=g3();mesh('cone',0xf27324,0,.5,0,.42,1,.42,g);mesh('cyl',0xffffff,0,.45,0,.26,.16,.26,g);mesh('box',0xf27324,0,.05,0,.95,.08,.95,g);add('cone',s,lat,g,1.35);}
 function oil(s,lat){const m=mesh('disc',0x16181c,0,0,0,1.5,1.5,1,scene,{roughness:.1,metalness:.5});const g=g3();m.removeFromParent();g.add(m);m.rotation.x=-Math.PI/2;m.position.y=.06;add('oil',s,lat,g,1.6);}
 function log(s,lat,w){const g=g3(),l=mesh('cyl',0x8b5a34,0,.14,0,.34,w*2,.34,g);l.rotation.z=Math.PI/2;for(const x of [-w,w])mesh('ball',0xe8c98f,x,.14,0,.1,.33,.33,g);add('log',s,lat,g,w+.35);}
 function buoy(s,lat){const g=g3();mesh('ball',0xe5483b,0,.25,0,.55,.55,.55,g);mesh('cyl',0xffffff,0,.3,0,.57,.16,.57,g);mesh('cone',0xffd23f,0,1,0,.15,.5,.15,g);add('buoy',s,lat,g,1.05,{phase:rnd()*6});}
 function rock(s,lat){const g=g3();mesh(new THREE.IcosahedronGeometry(1,0),0x7b8791,0,.4,0,1.1,.9,1,g);mesh('ball',0xffffff,0,1,0,.75,.35,.7,g);add('rock',s,lat,g,1.5);}
 function pine(s,lat){const g=g3();mesh('cyl',0x7a5637,0,.6,0,.25,1.2,.25,g);mesh('cone',0x2f7a58,0,2.2,0,1.3,2.6,1.3,g);mesh('cone',0xffffff,0,3.3,0,.8,1.6,.8,g);add('rock',s,lat,g,1.2);}
 function ramp(s,lat){const g=g3(),m=mesh('box',0x57a8ee,0,.45,0,4.4,.25,4.6,g);m.rotation.x=-.3;mesh('box',0xffffff,0,.62,.1,.5,.25,4.5,g).rotation.x=-.3;add('ramp',s,lat,g,2.4);}
 function gate(s,lat,i){const g=g3(),w=2.7;for(const x of [-w,w]){mesh('cyl',0xffffff,x,1,0,.05,2,.05,g);mesh('box',i%2?0x2d6fd0:0xe14b3c,x*.86,1.65,0,.75,.6,.05,g);}add('gate',s,lat,g,w,{pass:true});}
 const lanes=()=>(rnd()*2-1)*(H-1.6);
 if(car){let s=60;while(s<dist-30){const q=rnd();if(q<.42)row(s,lanes(),6,3.2,rnd()*4-2);else if(q<.56)boost(s,lanes());else if(q<.8-hard*.0){const n=1+Math.floor(hard*2.4*rnd());const base=lanes();for(let i=0;i<n;i++)cone(s,clamp(base+i*2.4,-H+1,H-1));}else oil(s,lanes());s+=26-hard*9+rnd()*14;}}
 if(horse){let s=34;let i=0;while(s<dist-14){if(i++%2===0){if(rnd()<.35+hard*.4)hurdle(s,0,H-.4);else{const side=rnd()<.5?-1:1;hurdle(s,side*H*.45,H*.5);}star(s+0,lanes()*.5,2.5,'gold');}else row(s,lanes(),4,2.4,rnd()*2);s+=17-hard*4+rnd()*6;}}
 if(swim){let s=16,i=0;while(s<dist-8){const q=i++%3;if(q===0)row(s,lanes(),4,2,rnd()*2);else if(q===1)log(s,rnd()<.45+hard*.4?0:lanes()*.5,rnd()<.5+hard*.4?H-.2:3);else{const n=1+Math.floor(rnd()*2+hard);for(let j=0;j<n;j++)buoy(s+j,lanes());}s+=10.5-hard*2.5+rnd()*3;}}
 if(ski){let s=45,l=0,i=0;while(s<dist-25){l=clamp(l+(rnd()*2-1)*(4+hard*6),-H+3.4,H-3.4);if(i%6===4){ramp(s,l);row(s+9,l,4,3);items.slice(-4).forEach((o,k)=>{o.y=2.6+Math.sin((k+1)/5*3.1)*1.2;place(o.obj,o.s,o.lat,o.y);});s+=32;}else{gate(s,l,i);if(rnd()<.35+hard*.6)(rnd()<.5?pine:rock)(s+9,l+(rnd()<.5?-1:1)*(3.6+rnd()*3)*(Math.abs(l)>H-6?-Math.sign(l):1)*1);if(rnd()<.3)star(s+7,l,1,'gold');}i++;s+=24-hard*5;}}
 items.sort((x,y)=>x.s-y.s);
 // --- controls
 let nitro=0,boostT=0,stun=0,energy=1,air=1,under=false,spin=0,spun=0,marker=0,strokeCd=0,finished=false,place0=0,lap=0,dustT=0,comboGap=0,lane=0;
 const meterA=car?c.meter(t('nitro'),'#18c5b5'):horse?c.meter(t('stamina'),'#f0a330'):swim?c.meter(t('air'),'#4ab8f0'):null;
 if(car)c.button('main',t('boost'),'⚡',['Space'],{press(){if(nitro>=.34){nitro-=.34;boostT=1.7;c.sound.whoosh();c.shake(.25);}}});
 if(horse){c.button('jump',t('jump'),'⤒',['Space','ArrowUp'],{press(){if(me.y<=.01){me.vy=7.4;c.sound.whoosh();}}});c.button('run',t('gallop'),'»',['Enter','NumpadEnter','ShiftLeft','ShiftRight','KeyX']);}
 let ring;
 if(swim){
  ring=document.createElement('div');ring.className='sp-timing';ring.append(document.createElement('b'),document.createElement('i'));document.querySelector('.sp-pads').before(ring);
  c.button('main',t('stroke'),'≋',['Space'],{press(){if(strokeCd>0)return;strokeCd=.22;const e=Math.abs(marker);me.p.kick=1;
   if(e<.16){me.v=Math.min(K.speed*1.75,me.v+3.1);c.add(15,me.obj.position,t('perfect'));c.burst(me.obj.position,10,[0xffffff,0x9fe3ff],3,.1);}
   else if(e<.36){me.v=Math.min(K.speed*1.5,me.v+1.7);c.add(6,me.obj.position,t('good'));}else{me.v*=.86;c.miss();}
   c.sound.splash();}});
  c.button('dive',t('dive'),'⤓',['Enter','NumpadEnter','ArrowDown','ShiftLeft','KeyX']);
 }
 if(ski)c.button('main',t('spin'),'⟳',['Space'],{press(){if(me.y>.35&&spin<=0){spin=.55;}}});
 input.stick=false;c.button('left',t('left'),'◀',null,{left:true});c.button('right',t('right'),'▶',null,{left:true});
 const rank=()=>1+rivals.filter(r=>(r.done||1e9)<(me.done||1e9)||(!me.done&&!r.done&&r.s>me.s)).length;
 const world=new THREE.Vector3(),eye=new THREE.Vector3(),look=new THREE.Vector3();
 function hurt(strength=.45,time=.55){if(stun>0)return;me.v*=strength;stun=time;c.miss();c.shake(.7);c.sound.bad();c.say(t('crash'),.6,'bad');c.burst(me.obj.position,14,[0xffffff,0xff7a59],5);}
 function touch(o){
  const ds=me.s-o.s,near=Math.abs(me.lat-o.lat)<o.w+(car?.75:.25);
  if(o.pass){if(ds<0)return;o.on=false;if(near&&me.y<3){c.add(20,o.obj.position,t('gate'));c.sound.coin();c.burst(world.copy(o.obj.position).setY(o.obj.position.y+1.5),8);me.v=Math.min(K.speed*1.45,me.v+1.4);}else{c.miss();c.sound.tick();}return;}
  if(o.type==='boost'||o.type==='ramp'){if(Math.abs(ds)>2||!near||me.y>.5)return;o.on=false;if(o.type==='ramp'){me.vy=9.2;me.y=.7;spun=0;c.sound.whoosh();c.pop(t('jump'),me.obj.position);}else{boostT=Math.max(boostT,1.1);c.sound.whoosh();c.add(10,me.obj.position);}return;}
  if(Math.abs(ds)>(car?2:swim?.9:1.1)||!near)return;
  if(o.type==='star'||o.type==='gold'){if(Math.abs(me.y+(swim?.3:1.3)-(o.y||.9))>1.75)return;o.on=false;o.obj.visible=false;c.add(o.type==='gold'?40:10,o.obj.position);c.sound.coin();c.burst(o.obj.position,7,[0xffd23f,0xffffff],4,.1);nitro=Math.min(1,nitro+.055);energy=Math.min(1,energy+.06);return;}
  if(o.type==='hurdle'){if(ds<-.3)return;o.on=false;if(me.y>o.h-.2){c.add(25,me.obj.position,t('perfect'));energy=Math.min(1,energy+.1);}else{hurt();o.obj.rotation.x=1.3;}return;}
  if(o.type==='log'){if(under)  {o.on=false;c.add(25,me.obj.position,t('perfect'));}else{o.on=false;hurt(.25,.8);}return;}
  if(o.type==='oil'){o.on=false;hurt(.75,.7);spin=.7;return;}
  if(me.y>1.6||(o.type==='buoy'&&under))return;
  o.on=false;if(o.type==='cone')o.fly=1;hurt(o.type==='rock'?.2:.45);
 }
 function sync(r,i,dt,time){
  const sh=shadows[i],lean=r===me?-(input.x)*.06:0;
  place(r.obj,r.s,r.lat,(r.y||0)+(swim?(r.under?-.55:.05+Math.sin(time*3+i)*.05):0),(r.turn||0));
  if(car){r.obj.wheels.forEach(w=>w.rotation.x+=r.v*dt*2.4);r.obj.rotation.z=lean*.9;}
  else if(horse){const k=time*(6+r.v*.55)+i;r.obj.legs.forEach((l,j)=>l.rotation.x=(r.y>.1?(j<2?-.9:.9):Math.sin(k+(j%2)*.5+(j<2?0:2.6))*.75*Math.min(1,r.v/8)));r.obj.position.y+=Math.abs(Math.sin(k*.5+.6))*.12*Math.min(1,r.v/8);r.obj.neck.rotation.x=.55+Math.sin(k)*.09;r.obj.rotation.x=r.y>.05?-clamp((r.vy||0)*.05,-.35,.35):0;}
  else if(swim){r.kick=0;const k=time*(3+r.v*.9)+i*2;r.p.arms.forEach((m,j)=>{m.rotation.x=-1.57+Math.sin(k+(j?Math.PI:0))*1.5;});}
  else{r.obj.rotation.z=lean*3;r.obj.rotation.x=.16;}
  sh.position.copy(r.obj.position);at(r.s);sh.position.y=O.p.y+.05;
 }
 const rot=o=>{o.obj.rotation.y+=.05;};
 function cam(dt,snap){
  const [back,up,ahead]=K.cam;at(me.s-back);eye.copy(O.p).addScaledVector(O.r,me.lat*.72);eye.y+=up+me.y*.35;at(me.s+ahead);look.copy(O.p).addScaledVector(O.r,me.lat*.55);look.y+=1+me.y*.3;
  if(snap)camera.position.copy(eye);else{camera.position.lerp(eye,1-Math.exp(-9*dt));}
  camera.lookAt(look);c.view(54+(boostT>0?8:0)+me.v/K.speed*4,50);
 }
 [me,...rivals].forEach((r,i)=>sync(r,i,0,0));cam(0,true);
 return {
  idle(dt){[me,...rivals].forEach((r,i)=>sync(r,i,dt,c.time));cam(dt,true);},
  resize(){cam(0,true);},
  after(dt){me.v=damp(me.v,K.speed*.4,1.5,dt);me.s+=me.v*dt;for(const r of rivals)r.s+=r.v*.6*dt;[me,...rivals].forEach((r,i)=>sync(r,i,dt,performance.now()/1000));cam(dt);},
  update(dt){
   const time=c.time;stun=Math.max(0,stun-dt);boostT=Math.max(0,boostT-dt);strokeCd-=dt;
   let top=K.speed*(1+hard*.16);
   if(boostT>0)top*=1.42;
   if(horse){const run=c.input.keys.has('ShiftLeft')||runB().held;if(run&&energy>.02&&!me.tired){top*=1.34;energy-=dt*.2;if(energy<=.03)me.tired=true;}else{energy=Math.min(1,energy+dt*.11);if(energy>.35)me.tired=false;if(me.tired)top*=.78;}meterA.set(energy);}
   if(swim){
    marker=Math.sin(time*(2.7+hard*1.5));ring.lastChild.style.left=50+marker*46+'%';
    under=diveB().held&&air>.02&&!me.choke;if(under){air-=dt*.36;}else{air=Math.min(1,air+dt*.3);}if(air<=.03){me.choke=true;}if(me.choke&&air>.4)me.choke=false;meterA.set(air);me.under=under;
    me.v=damp(me.v,K.speed*.62*(boostT>0?1.5:1),.75,dt);
   }else me.v+=clamp(top-me.v,-K.accel*1.4*dt,K.accel*dt);
   if(car)meterA.set(nitro);
   at(me.s);const f1=O.f.clone();at(me.s+4);const curv=(O.f.x*-f1.z+O.f.z*f1.x)/4;
   const grip=me.y>.2?.45:stun>0?.4:1;
   me.lat+=(input.x*K.steer*grip*clamp(me.v/K.speed+.25,.3,1.15)-curv*me.v*me.v*K.push*20)*dt;
   me.turn=damp(me.turn||0,-input.x*(car?.2:.25),10,dt);
   const edge=H-(car?.7:.3);if(Math.abs(me.lat)>edge){me.lat=clamp(me.lat,-edge-1.4,edge+1.4);me.lat=damp(me.lat,Math.sign(me.lat)*edge,3,dt);if(!swim){me.v=Math.max(me.v*(1-.9*dt),K.speed*.45);if((dustT-=dt)<0){dustT=.09;c.burst(me.obj.position,3,[ski?0xffffff:0xc9a86a],3,.16);}}}
   if(me.y>0||me.vy>0){me.vy-=(ski?11:20)*dt;me.y+=me.vy*dt;if(me.y<=0){me.y=0;me.vy=0;c.sound.thud();if(ski&&spin>.12)hurt(.5);else if(ski)c.burst(me.obj.position,12,[0xffffff],5,.2);}}
   if(spin>0){spin-=dt;me.turn=(ski?spin/.55:spin/.7)*Math.PI*2;if(spin<=0){me.turn=0;if(ski){spun++;c.add(50*spun,me.obj.position,t('spin'));c.sound.good();}}}
   me.s+=me.v*dt;
   for(const o of items){if(!o.on){if(o.fly){o.obj.position.y+=o.fly*dt*6;o.fly-=dt*2.4;o.obj.rotation.z+=dt*8;}continue;}if(o.s-me.s>90)break;if(o.type==='star'||o.type==='gold')rot(o);if(o.s<me.s-4)continue;if(o.s-me.s<5)touch(o);}
   rivals.forEach((r,i)=>{
    if(!r.done){
     r.think-=dt;if(r.think<0){r.think=.8+rnd()*1.4;r.want=swim?r.lat:clamp((rnd()*2-1)*(H-1.4),-H+1,H-1);for(const o of items)if(o.on&&!o.pass&&o.type!=='star'&&o.s>r.s&&o.s<r.s+22&&Math.abs(o.lat-r.want)<o.w+1)r.want=clamp(o.lat+(r.want>o.lat?1:-1)*(o.w+1.6),-H+1,H-1);}
     const gap=r.s-me.s,elastic=clamp(1-gap*(car?.0035:swim?.02:.007),.84,1.13);
     const goal=K.speed*(swim?.98:ski?.9:1.05)*(1+hard*.16)*r.skill*elastic*(1+Math.sin(time*.5+i*2)*.03);
     r.v+=clamp(goal-r.v,-K.accel*dt,K.accel*.9*dt);r.lat=damp(r.lat,r.want,.9,dt);r.s+=r.v*dt;r.turn=clamp((r.lat-r.want)*.05,-.25,.25);
     if(horse){for(const o of items)if(o.type==='hurdle'&&Math.abs(o.s-r.s-2.6)<.5&&Math.abs(o.lat-r.lat)<o.w&&r.y<=0&&!r.vy)r.vy=7.2;if(r.vy||r.y>0){r.vy-=20*dt;r.y+=r.vy*dt;if(r.y<=0){r.y=0;r.vy=0;}}}
     const dl=me.lat-r.lat,ds=me.s-r.s,w=car?2.1:horse?1.1:1,l=car?3.8:horse?2.3:1.6;
     if(Math.abs(dl)<w&&Math.abs(ds)<l&&me.y<1.2&&!under&&stun<=0){const side=Math.sign(dl)||1;me.lat+=side*(w-Math.abs(dl))*.5;r.lat-=side*(w-Math.abs(dl))*.5;if(Math.abs(dl)<w*.6&&ds<0){me.v=Math.min(me.v,r.v*.9);r.v+=1;}c.shake(.2);if(!r.bump||time-r.bump>.6){r.bump=time;c.sound.hit(.6);}}
     if(r.s>=dist)r.done=time;
    }else{r.v=damp(r.v,0,1,dt);r.s+=r.v*dt;}
   });
   const now=rank();if(place0&&now<place0){c.add(60,me.obj.position,t('overtake'));c.sound.good();}place0=now;
   if(K.loop){const L=Math.floor(me.s/total);if(L>lap){lap=L;if(dist-me.s<=total+1)c.say(t('finalLap'),1.2);}}
   c.info(t('place')+' '+num(now)+'/'+num(rivals.length+1)+' · '+num(Math.max(0,dist-me.s))+' '+t('m'));
   [me,...rivals].forEach((r,i)=>sync(r,i,dt,time));cam(dt);
   if(boostT>0&&!swim&&(dustT-=dt)<0){dustT=.05;world.copy(me.obj.position);world.y+=.5;c.burst(world,2,[0x18c5b5,0xffffff],2,.16);}
   if(swim&&(dustT-=dt)<0){dustT=.16;c.burst(me.obj.position,2,[0xffffff,0xbfeaff],2,.09);}
   if(me.s>=dist&&!finished){finished=true;me.done=time;const pl=rank();c.bonus([500,300,180,90,50,20][pl-1],me.obj.position,t('place')+' '+num(pl));c.say(t('finish'),1.5,'good');c.burst(camera.position.clone().lerp(me.obj.position,.7),50,undefined,9,.2);c.end(pl===1?3:pl===2?2:pl===3?1:0);}
  },
  bot(){ // used by the automated check only
   const o=items.find(o=>o.on&&o.s>me.s+1&&o.s<me.s+(car?32:16)&&(o.type==='star'||o.type==='gate'||o.type==='boost'||o.type==='ramp'));
   const bad=items.find(o=>o.on&&!o.pass&&['cone','oil','rock','buoy'].includes(o.type)&&o.s>me.s&&o.s<me.s+(car?24:12)&&Math.abs(o.lat-me.lat)<o.w+1.2);
   let want=o?o.lat:0;if(bad)want=bad.lat+(bad.lat>0?-1:1)*(bad.w+2.2);
   const log=items.find(o=>o.on&&(o.type==='log'||o.type==='hurdle')&&o.s>me.s-.8&&o.s<me.s+(horse?3.6:2.4));
   return {x:clamp((want-me.lat)*.7,-1,1),press:car?nitro>.4&&boostT<=0&&['main']||[]:horse?[...(log&&log.s-me.s<me.v*.2+.6&&me.y<=0?['jump']:[]),...(energy>.4?['run']:[])]:swim?[...(log?['dive']:[]),...(Math.abs(marker)<.14&&strokeCd<=0?['main']:[])]:me.y>1.2&&spin<=0&&spun<1?['main']:[]};
  }
 };
 function runB(){return c.buttonOf('run');}function diveB(){return c.buttonOf('dive');}
};
