// Archery: draw, aim, release. Wind, distance, moving boards and balloons.
import {THREE,clamp,lerp,damp} from '../core.js';
function face(){const cv=document.createElement('canvas');cv.width=cv.height=256;const x=cv.getContext('2d');['#f5f5f5','#2b2b2b','#3b8fd6','#dc3f3f','#ffd23f'].forEach((q,i)=>{x.fillStyle=q;x.beginPath();x.arc(128,128,126*(1-i*.2),0,7);x.fill();});x.strokeStyle='#8a6a00';x.lineWidth=2;x.beginPath();x.arc(128,128,12,0,7);x.stroke();const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;return tx;}
export default c=>{
 const {scene,camera,mesh,rnd,t,num,hard,input,level}=c;input.stick=false;
 const ground=mesh('disc',c.theme.ground,0,0,-40,190);ground.rotation.x=-Math.PI/2;const lane=mesh('box',new THREE.Color(c.theme.ground).offsetHSL(0,0,.07).getHex(),0,-.02,-40,20,.06,90);
 const trees=[];for(let i=0;i<70;i++){const s=rnd()<.5?-1:1;trees.push([s*(14+rnd()*34),0,8-rnd()*110,1+rnd()*1.4]);}for(let i=0;i<24;i++)trees.push([-46+i*4,0,-88-rnd()*14,1.8+rnd()]);c.trees(trees,c.themeIndex===2);
 for(const z of [-20,-35,-50,-65])for(const s of [-1,1])mesh('box',0xffffff,s*9.5,.5,z,.5,1,.08);
 const tex=face(),boards=[],balloons=[],arrows=[];
 function board(x,z,r,move){const g=new THREE.Group();scene.add(g);const d=mesh('cyl',0xc9a36a,0,0,-.16,r,.28,r,g);d.rotation.x=Math.PI/2;const f=new THREE.Mesh(new THREE.CircleGeometry(r*.97,40),new THREE.MeshStandardMaterial({map:tex,roughness:.9}));f.position.z=.01;g.add(f);for(const s of [-1,1]){const leg=mesh('cyl',0x7a5637,s*r*.55,-r*.75-.2,-.3,.07,r+1.3,.07,g);leg.rotation.z=s*.16;}const y=r+.75;g.position.set(x,y,z);const o={g,x,y,z,r,move,ph:rnd()*6,on:true};boards.push(o);return o;}
 function balloon(x,y,z,col){const g=new THREE.Group();scene.add(g);mesh('ball',col,0,0,0,.42,.5,.42,g,{roughness:.25});mesh('cyl',0xffffff,0,-.95,0,.01,.9,.01,g);g.position.set(x,y,z);balloons.push({g,x,y,z,ph:rnd()*6,on:true});}
 // bow in front of the camera
 const bow=new THREE.Group();camera.add(bow);scene.add(camera);bow.position.set(.34,-.3,-1.15);bow.rotation.z=-.22;
 const curve=new THREE.CatmullRomCurve3([[0,-.62,.16],[0,-.42,-.03],[0,-.12,-.1],[0,.12,-.1],[0,.42,-.03],[0,.62,.16]].map(p=>new THREE.Vector3(...p)));mesh(new THREE.TubeGeometry(curve,30,.021,8),0x8d4f22,0,0,0,1,1,1,bow);mesh('cyl',0x2d2d2d,0,0,-.1,.032,.22,.032,bow);
 const string=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,.62,.16),new THREE.Vector3(0,0,.16),new THREE.Vector3(0,-.62,.16)]),new THREE.LineBasicMaterial({color:0xffffff}));bow.add(string);
 function arrowMesh(parent){const g=new THREE.Group();parent.add(g);const s=mesh('cyl',0xe8c98f,0,0,-.35,.011,.8,.011,g);s.rotation.x=Math.PI/2;const h=mesh('cone',0x5a6470,0,0,-.79,.026,.1,.026,g);h.rotation.x=-Math.PI/2;for(let i=0;i<3;i++){const f=mesh('box',[0xe5483b,0xffffff,0x3b8fd6][i],0,0,0,.004,.075,.16,g);f.position.set(Math.sin(i*2.09)*.04,Math.cos(i*2.09)*.04,-.02);f.rotation.z=-i*2.09;}return g;}
 const nocked=arrowMesh(bow);
 const sight=document.createElement('div');sight.className='sp-sight';document.querySelector('.sp-pads').before(sight);
 const total=12;let shot=0,draw=0,held=false,ax=0,ay=.02,fly=null,wait=0,wind=0,round=0,sum=0,done=false,hot=0,left=c.duration(75),camK=0,kd=false;
 const G=9.8,tmp=new THREE.Vector3(),q=new THREE.Vector3();
 const pw=c.meter(t('power'),'#ff8a3c');
 function setRound(){
  boards.splice(0).forEach(b=>b.g.removeFromParent());balloons.splice(0).forEach(b=>b.g.removeFromParent());arrows.splice(0).forEach(a=>a.removeFromParent());round++;
  const z=-(15+round*5.5+hard*17),mv=hard*.9+(round-1)*.28,r=lerp(1.45,1.02,Math.min(1,hard));
  board(round===2?-2.6:0,z,r,level>1||round>1?mv:0);if(round>=2)board(round===2?2.8:-4,z-6,r*.85,mv*1.2);if(round>=3)board(4.2,z-11,r*.8,mv*1.5);
  for(let i=0;i<1+round;i++)balloon((rnd()*2-1)*6,2.8+rnd()*2.6,z+5+rnd()*5,[0xff5b5b,0x57c26b,0x4aa3ff,0xffb52e][i%4]);
  wind=level<2&&round<2?0:(rnd()*2-1)*(1.2+hard*4.2);c.say(t('distance')+' '+num(-z)+' '+t('m'),1.1);
 }
 const dirOf=(o,x,y)=>o.set(Math.sin(x)*Math.cos(y),Math.sin(y),-Math.cos(x)*Math.cos(y));
 function release(){if(!held)return;held=false;if(draw<.3||fly||done){draw=0;return;}
  const sway=Math.max(0,draw-1)*.012;dirOf(tmp,ax+Math.sin(c.time*5)*sway,ay+Math.cos(c.time*4)*sway);const sp=lerp(30,56,Math.min(1,draw));const a=arrowMesh(scene);a.position.copy(camera.position);a.position.y-=.12;a.scale.setScalar(1.5);fly={a,v:tmp.clone().multiplyScalar(sp),t:0};shot++;draw=0;c.sound.whoosh();c.sound.hit(.5);nocked.visible=false;}
 input.handlers={down(){if(!fly&&!done){held=true;draw=.05;}},move(n){if(!n.held)return;const s=camera.aspect<.8?.33:.5;ax=clamp(ax+n.dx*s*camera.aspect*.7,-.42,.42);ay=clamp(ay+n.dy*s*.62,-.13,.34);},up:release,cancel(){held=false;draw=0;},key(k){if(k==='Space'&&!fly&&!done){held=true;kd=true;draw=.05;}}};
 function strike(pt,label,pts,cls){fly.stuck=true;wait=.75;c.add(pts,pt,label);}
 function step(dt){const v=fly.v,p=fly.a.position,z0=p.z,old=q.copy(p);v.y-=G*.62*dt;v.x+=wind*.62*dt;p.addScaledVector(v,dt);fly.t+=dt;fly.a.lookAt(tmp.copy(p).sub(v));
  for(const b of balloons)if(b.on&&z0>=b.g.position.z&&p.z<=b.g.position.z+.4){if(Math.hypot(p.x-b.g.position.x,p.y-b.g.position.y)<.56){b.on=false;b.g.visible=false;c.add(80,b.g.position,t('balloon'));c.burst(b.g.position,22,[0xff5b5b,0xffffff,0xffd23f],6,.14);c.sound.hit(1.8);}}
  for(const b of boards){const bz=b.g.position.z;if(z0>bz&&p.z<=bz){const k=(z0-bz)/(z0-p.z);const x=lerp(old.x,p.x,k)-b.g.position.x,y=lerp(old.y,p.y,k)-b.g.position.y,d=Math.hypot(x,y)/b.r;if(d<=1){const ring=d<.1?10:Math.max(1,10-Math.floor(d*10));b.g.attach(fly.a);fly.a.position.set(x,y,.35);arrows.push(fly.a);sum+=ring;hot=ring>=9?hot+1:0;b.kick=1;
    const far=1+(-bz-15)/50;if(ring>=9){c.say(t('bullseye'),.8,'good');c.slowmo(.35);c.burst(tmp.set(b.g.position.x+x,b.g.position.y+y,bz+.3),26,undefined,5,.13);c.sound.good();}else c.sound.hit(.8);if(ring<5)c.miss();strike(b.g.position,num(ring),ring*10*far);fly=null;return;}}}
  if(p.y<.02||p.z<-95||fly.t>4){if(p.y<.02){p.y=.02;arrows.push(fly.a);}else fly.a.removeFromParent();c.miss();c.sound.thud();c.say(t('miss'),.6,'bad');wait=.6;fly=null;hot=0;}
 }
 function cam(dt){camera.position.set(0,1.75,0);dirOf(tmp,ax,ay);camera.lookAt(tmp.add(camera.position));c.view(lerp(46,28,camK),lerp(38,24,camK));const pull=Math.min(1,draw)*.3;string.geometry.attributes.position.setZ(1,.16+pull);string.geometry.attributes.position.needsUpdate=true;nocked.position.set(0,0,.16+pull);bow.position.x=camera.aspect<.8?.2:.36;}
 setRound();cam(0);
 return {idle(dt){cam(dt);},after(dt){cam(dt);},
  update(dt){
   left-=dt;if(kd&&!input.keys.has('Space')){kd=false;release();}
   if(held)draw=Math.min(2.6,draw+dt*1.25);if(kd||(!held&&!input.down)){ax=clamp(ax+input.x*dt*.35,-.42,.42);ay=clamp(ay+input.y*dt*.3,-.13,.34);}
   camK=damp(camK,held?Math.min(1,draw):0,5,dt);pw.set(Math.min(1,draw));
   for(const b of boards){b.g.position.x=b.x+Math.sin(c.time*.9+b.ph)*b.move*2.1;b.g.position.y=b.y+(level>7?Math.sin(c.time*1.3+b.ph)*.35*b.move:0);b.kick=Math.max(0,(b.kick||0)-dt*3);b.g.rotation.x=-b.kick*.12;}
   for(const b of balloons)b.g.position.set(b.x+Math.sin(c.time*.7+b.ph)*(1+hard*2),b.y+Math.sin(c.time*1.4+b.ph)*.35,b.z);
   if(fly){for(let i=0;i<3&&fly;i++)step(dt/3);}else if(wait>0){wait-=dt;if(wait<=0){if(shot>=total||left<=0)end();else{nocked.visible=true;if(shot%4===0)setRound();}}}
   if(!fly&&wait<=0&&left<=0)end();
   const sway=held&&draw>1?(draw-1)*9:0;sight.style.transform=`translate(calc(-50% + ${Math.sin(c.time*5)*sway}px),calc(-50% + ${Math.cos(c.time*4)*sway}px)) scale(${1.5-Math.min(1,draw)*.7})`;
   cam(dt);c.info(t('arrows')+' '+num(Math.max(0,total-shot))+' · ⏱ '+num(Math.max(0,Math.ceil(left)))+(Math.abs(wind)>.2?' · '+t('wind')+(wind>0?' → ':' ← ')+num(Math.abs(wind)*3):''));
  },
  bot(){if(fly||wait>0||done)return {};const b=boards[0],d=-b.g.position.z,T=d/56;const x=b.x+Math.sin((c.time+T)*.9+b.ph)*b.move*2.1;if(!held){held=true;draw=.05;}ax=Math.atan2(x-.5*wind*.62*T*T,d);ay=Math.atan2(b.g.position.y-1.63+.5*G*.62*T*T,d);if(draw>=1)release();return {};}
 };
 function end(){if(done)return;done=true;const avg=sum/total,s=avg>=7?3:avg>=5?2:avg>=2.8?1:0;c.say(num(sum)+' / '+num(total*10),1.6,s?'good':'bad');c.end(s);}
};
