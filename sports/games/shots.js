// Shooting from many places on the pitch, with bends, walls, wind and targets.
import {THREE,clamp,lerp,damp} from '../core.js';
import {goalFrame,makeBall,pitch} from './goal.js';
export default c=>{
 const {scene,camera,mesh,rnd,t,num,hard,input,level}=c,GW=3.65,GH=2.6;input.stick=false;
 pitch(c,60,52,14);const line=(x,z,w,l)=>mesh('box',0xffffff,x,.012,z,w,.02,l);
 line(0,0,60,.12);line(0,13,24,.12);line(12,6.5,.12,13);line(-12,6.5,.12,13);line(0,4.5,13,.12);line(6.5,2.25,.12,4.5);line(-6.5,2.25,.12,4.5);
 const g=goalFrame(c,0,0,0,GW*2,GH);c.stand(0,-9,50,0);c.stand(-32,14,30,Math.PI/2);c.stand(32,14,30,-Math.PI/2);
 const trees=[];for(let i=0;i<30;i++)trees.push([-60+i*4+rnd()*2,0,-20-rnd()*16,1.3+rnd()]);c.trees(trees,c.themeIndex===2);
 const ball=makeBall(c,.25),bs=c.shadow(.27),kp=c.person(c.rivals[level%6]),ks=c.shadow(.45),hero=c.person(),hs=c.shadow(.42);
 kp.avatar.scale.setScalar(1.12);kp.busy=true;
 const wall=[];for(let i=0;i<5;i++){const w=new THREE.Group();scene.add(w);mesh('cyl',0xf2c230,0,.95,0,.27,1.5,.2,w);mesh('ball',0xf2c230,0,1.85,0,.2,.23,.2,w);mesh('cyl',0x333333,0,.1,0,.34,.2,.34,w);mesh('box',0x1f5da8,0,1.1,.2,.36,.5,.05,w);w.visible=false;wall.push(w);}
 const targets=[0,1,2].map(()=>{const q=new THREE.Group();scene.add(q);mesh('ring',0xff3d3d,0,0,0,.5,.5,1,q,{emissive:0x881111});mesh('ring',0xffffff,0,0,0,.33,.33,1,q);mesh('ball',0xffd23f,0,0,0,.14,.14,.05,q,{emissive:0xaa7700});q.visible=false;return q;});
 const flag=new THREE.Group();scene.add(flag);mesh('cyl',0xffffff,0,1.4,0,.04,2.8,.04,flag);const cloth=mesh('box',0xff6a3d,.55,2.5,0,1.1,.5,.03,flag);flag.position.set(-GW-2.6,0,.2);
 const total=10,goal2=4,goal3=7;let shot=0,goals=0,phase='aim',wait=0,spot,vel=0,path=[],T=0,k=0,P0=new THREE.Vector3(),P1=new THREE.Vector3(),P2=new THREE.Vector3(),keepX=0,keepTo=0,keepV=0,react=0,outcome='',wind=0,left=0,golden=false,run=0,aimLimit=0;
 // Every shot starts from another place: near, far, left wing, right wing...
 const places=[[0,11],[-6,12],[7,13],[-11,10],[11,9],[2,18],[-8,18],[9,19],[-14,7],[14,7],[0,23],[-13,15],[13,16],[-4,25],[5,26]];
 const order=[...places].sort(()=>rnd()-.5).sort((a,b)=>0).slice(0);
 const trail=[],tm=[];for(let i=0;i<14;i++){const m=mesh('ball',new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.3*(1-i/14)}),0,-5,0,.2*(1-i/16));tm.push(m);}
 const guide=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineDashedMaterial({color:0xffe14d,dashSize:.4,gapSize:.25,transparent:true,opacity:.9}));guide.frustumCulled=false;scene.add(guide);
 const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,0,1),0),hit=new THREE.Vector3(),tmp=new THREE.Vector3(),dirTo=new THREE.Vector3();
 function next(){
  shot++;if(shot>total){const s=goals>=goal3+Math.min(1,Math.floor(level/8))?3:goals>=goal2+1?2:goals>=goal2-1?1:0;c.say(num(goals)+' / '+num(total),1.6,s?'good':'bad');c.end(s);phase='done';return;}
  spot=order[(shot-1)%order.length];const far=1+hard*.18;spot=[spot[0],Math.min(27,spot[1]*far)];golden=shot===total;ball.material.color.set(golden?0xffc93c:0xffffff);
  ball.position.set(spot[0],.25,spot[1]);ball.rotation.set(0,0,0);phase='aim';path=[];keepX=0;keepTo=0;react=0;outcome='';left=c.duration(9);aimLimit=left;
  const useWall=level>=2&&(shot%2===0||hard>.5)&&spot[1]>10,n=useWall?2+Math.min(3,Math.floor(hard*3.2)):0;dirTo.set(-spot[0],0,-spot[1]).normalize();const d=6.2,off=(rnd()-.5)*1.4;
  wall.forEach((w,i)=>{w.visible=i<n;const l=(i-(n-1)/2)*.62+off;w.position.set(spot[0]+dirTo.x*d-dirTo.z*l,0,spot[1]+dirTo.z*d+dirTo.x*l);w.rotation.y=Math.atan2(-dirTo.x,-dirTo.z);w.userData.fall=0;w.rotation.x=0;});
  targets.forEach((q,i)=>{q.visible=i<(level<5?2:3)&&(shot%3!==0);q.userData={x:[-1,1,0][i]*(GW-.75),y:i===2?GH-.55:.65+rnd()*1.25,m:level>=4?rnd()*.9*Math.min(1,hard+.3):0,ph:rnd()*6};});
  wind=level>=6?(rnd()*2-1)*(1+hard*1.8):0;hero.avatar.position.set(spot[0]-dirTo.x*1.2-dirTo.z*1.5,0,spot[1]-dirTo.z*1.2+dirTo.x*1.5);hero.avatar.rotation.y=Math.atan2(dirTo.x,dirTo.z);
  if(golden)c.say(t('golden'),1.4,'good');place(true);
 }
 function place(snap,dt=0){const d=phase==='fly'?4.4:5.2,far=camera.aspect<.8?1.25:1;tmp.set(spot[0]-dirTo.x*d*far,2.6+spot[1]*.045,spot[1]-dirTo.z*d*far);if(phase==='fly')tmp.lerp(P2,.16*k);if(snap)camera.position.copy(tmp);else camera.position.lerp(tmp,1-Math.exp(-4*dt));camera.lookAt(spot[0]*.18,1.35,0);c.view(42,34);}
 const aimAt=(x,y)=>{ray.setFromCamera({x,y},camera);return ray.ray.intersectPlane(plane,hit)?hit:null;};
 function fire(target,curve,speed){
  P0.copy(ball.position);P2.set(clamp(target.x,-9,9)+wind*.35,clamp(target.y,.25,6),0);
  const d=P0.distanceTo(P2);tmp.set(-(P2.z-P0.z),0,P2.x-P0.x).normalize();P1.addVectors(P0,P2).multiplyScalar(.5).addScaledVector(tmp,clamp(curve,-1,1)*d*.42);P1.y=Math.max(P2.y*.75,.6)+d*.075*(1.6-speed*.6);
  T=d/lerp(15,29,speed);k=0;phase='run';run=.22;
  // The keeper trusts the first direction of the ball, so bends can fool the dive.
  const f=lerp(.18,.5,Math.min(1,hard))+rnd()*.12,q=P0.z/(P0.z-P1.z||1),naive=P0.x+(P1.x-P0.x)*q;keepTo=clamp(lerp(naive,P2.x,f)+(rnd()-.5)*(1.5-Math.min(1,hard)),-GW+.3,GW-.3);react=lerp(.36,.2,Math.min(1,hard));keepV=lerp(4,5.3,Math.min(1.1,hard));left=99;
 }
 input.handlers={
  down(n){if(phase!=='aim')return;path=[n];},
  move(n){if(phase!=='aim'||!n.held||!path.length)return;path.push(n);if(path.length>60)path.splice(1,1);const h=aimAt(n.x,n.y);if(h&&n.y>path[0].y+.05){const mid=path[Math.floor(path.length/2)],a=path[0],ln=Math.hypot(n.x-a.x,n.y-a.y)||1,bend=((mid.x-a.x)*(n.y-a.y)-(mid.y-a.y)*(n.x-a.x))/ln;const ps=[],d=new THREE.Vector3(-(0-spot[1]),0,h.x-spot[0]).normalize(),L=Math.hypot(spot[0]-h.x,spot[1]);for(let i=0;i<=14;i++){const q=i/14;ps.push(new THREE.Vector3(lerp(spot[0],h.x,q)+d.x*Math.sin(q*Math.PI)*clamp(bend*5,-1,1)*L*.21,lerp(.25,Math.max(.25,h.y),q)+Math.sin(q*Math.PI)*.5,lerp(spot[1],0,q)+d.z*Math.sin(q*Math.PI)*clamp(bend*5,-1,1)*L*.21));}guide.geometry.dispose();guide.geometry=new THREE.BufferGeometry().setFromPoints(ps.slice(0,level<4?15:9));guide.computeLineDistances();guide.visible=true;}},
  up(n){guide.visible=false;if(phase!=='aim'||!path.length)return;const a=path[0];if(n.y-a.y<.08){path=[];return;}const mid=path[Math.floor(path.length/2)]||a,ln=Math.hypot(n.x-a.x,n.y-a.y),bend=((mid.x-a.x)*(n.y-a.y)-(mid.y-a.y)*(n.x-a.x))/ln,h=aimAt(n.x,n.y);if(h)fire(h,bend*5,clamp(1.15-(n.t-a.t)/900,.15,1));path=[];},
  cancel(){path=[];guide.visible=false;}
 };
 // keyboard: arrows move a mark, space shoots
 const mark=mesh('ring',0xffe14d,0,1.2,.1,.25,.25,.5);mark.visible=false;let kx=0,ky=1.2;input.handlers.key=code=>{if(code==='Space'&&phase==='aim'){mark.visible=true;fire({x:kx,y:ky},input.x*.6,.75);}else if(code.startsWith('Arrow'))mark.visible=true;};
 const bez=(q,out)=>out.set(0,0,0).addScaledVector(P0,(1-q)**2).addScaledVector(P1,2*q*(1-q)).addScaledVector(P2,q*q);
 function result(o,pts=0){
  outcome=o;phase='after';wait=1.15;
  if(o==='goal'){goals++;let extra=0;for(const q of targets)if(q.visible&&Math.hypot(q.position.x-ball.position.x,q.position.y-ball.position.y)<.68){extra=100;q.visible=false;c.burst(q.position,26,undefined,7,.18);}
   const corner=Math.abs(P2.x)>GW-1?30:0,dist=Math.round(spot[1]*1.5);c.add((60+extra+corner+dist)*(golden?3:1),ball.position,t(extra?'perfect':'goal'));c.say(t('goal'),.9,'good');c.burst(ball.position,18,undefined,6);c.sound.cheer();c.shake(.3);vel=1;}
  else{c.miss();c.say(t(o),.9,o==='post'?'':'bad');c.sound.bad();}
 }
 function keeperPose(dt){const dx=keepTo-keepX,moving=phase==='fly'&&react<=0;kp.avatar.position.set(keepX,moving?Math.min(.55,Math.abs(dx)*.12+P2.y*.12):0,.45);kp.avatar.rotation.y=0;kp.avatar.rotation.z=damp(kp.avatar.rotation.z,moving||phase==='after'&&outcome!=='post'?clamp(-(keepTo)*.34,-1.15,1.15):0,9,dt);kp.arms.forEach((a,i)=>{a.rotation.x=damp(a.rotation.x,moving||phase==='after'?-2.9:-.6,10,dt);a.rotation.z=(i?1:-1)*(moving?.15:.55);});ks.position.set(keepX,.03,.45);}
 const api={
  idle(dt){place(true);keeperPose(dt);},resize(){place(true);},after(dt){keeperPose(dt);},
  update(dt){
   for(const q of targets){const u=q.userData;q.position.set(clamp(u.x+Math.sin(c.time*1.6+u.ph)*u.m,-GW+.5,GW-.5),u.y,.02);q.rotation.z+=dt;}
   cloth.scale.set(.3+Math.min(1,Math.abs(wind)/2)*.9,.5,.03);cloth.position.x=Math.sign(wind||1)*cloth.scale.x/2;cloth.rotation.y=Math.sin(c.time*7)*.12;
   if(phase==='aim'){
    left-=dt;keepX=Math.sin(c.time*(1.2+hard))*(.5+hard*.7);if(mark.visible){kx=clamp(kx+input.x*dt*4,-GW,GW);ky=clamp(ky+input.y*dt*3,.2,GH);mark.position.set(kx,ky,.1);}
    if(left<=0)fire({x:(rnd()-.5)*3,y:1},0,.3);
   }else if(phase==='run'){run-=dt;hero.run(dt,1);hero.avatar.position.lerp(tmp.set(spot[0]-dirTo.z*.85,0,spot[1]+dirTo.x*.85),1-Math.exp(-9*dt));if(run<=0){phase='fly';c.sound.hit(1.2);hero.arms.forEach(a=>a.rotation.x=.8);}}
   else if(phase==='fly'){
    k=Math.min(1,k+dt/T);bez(k,ball.position);ball.rotation.x-=dt*16;ball.rotation.y+=dt*6;trail.unshift(ball.position.clone());trail.length=Math.min(trail.length,14);
    react-=dt;if(react<=0)keepX+=clamp(keepTo-keepX,-keepV*dt,keepV*dt);
    for(const w of wall)if(w.visible&&!w.userData.fall&&Math.hypot(w.position.x-ball.position.x,w.position.z-ball.position.z)<.48&&ball.position.y<2.1){w.userData.fall=1;P0.copy(ball.position);vel=-1;result('wall');break;}
    if(phase==='fly'&&k>=1){const x=Math.abs(ball.position.x),y=ball.position.y;
     if(x<GW+.16&&y<GH+.16&&(x>GW-.1||y>GH-.1)){vel=-1;c.shake(.35);c.sound.hit(1.7);result('post');}
     else if(x<GW&&y<GH){const dx=ball.position.x-keepX,reach=lerp(.66,.95,Math.min(1,hard));if(Math.abs(dx)<reach&&y<lerp(1.9,2.45,Math.min(1,hard))){vel=-1;result('saved');}else result('goal');}
     else{vel=1.4;result('out');}}
   }else if(phase==='after'){
    wait-=dt;const fwd=vel>0?-1:1;ball.position.z+=fwd*dt*(outcome==='goal'?(ball.position.z>-1.3?7:0):vel>0?14:5);ball.position.y=Math.max(.25,ball.position.y-dt*(outcome==='out'?1:4));if(outcome==='goal'&&g.net)g.net.scale.z=1+Math.max(0,wait-.7)*1.1;
    for(const w of wall)if(w.userData.fall)w.rotation.x=damp(w.rotation.x,-.5,6,dt);
    if(wait<=0){trail.length=0;next();}
   }
   if(phase==='done')return;
   tm.forEach((m,i)=>{if(trail[i]&&phase==='fly')m.position.copy(trail[i]);else m.position.y=-5;});
   keeperPose(dt);bs.position.set(ball.position.x,.035,ball.position.z);hs.position.set(hero.avatar.position.x,.03,hero.avatar.position.z);place(false,dt);
   c.info(t('shotsLeft')+' '+num(Math.max(0,total-shot+1))+' · '+t('goal')+' '+num(goals)+(phase==='aim'?' · ⏱ '+num(Math.ceil(left)):'')+(wind?' · '+t('wind')+(wind>0?' → ':' ← ')+num(Math.abs(wind)*10):''));
  },
  bot(){if(phase==='aim'&&aimLimit-left>.7){const q=targets.find(q=>q.visible);fire({x:(q?q.position.x:(rnd()<.5?-1:1)*2.9)-wind*.35,y:q?q.position.y:1.9},(rnd()-.5)*1.4,.9);}return {};}
 };
 next();keeperPose(.1);return api;
};
