// Three-a-side match with goalkeepers.
import {THREE,clamp,damp} from '../core.js';
import {goalFrame,makeBall,pitch} from './goal.js';
export default c=>{
 const {scene,camera,mesh,rnd,t,num,hard,input}=c,W=13,L=20,GW=3.5,GH=2.5;
 pitch(c,W*2+5,L*2+7);
 const line=(x,z,w,l)=>mesh('box',0xffffff,x,.012,z,w,.02,l);
 line(0,L,W*2,.12);line(0,-L,W*2,.12);line(W,0,.12,L*2);line(-W,0,.12,L*2);line(0,0,W*2,.12);
 const ring=mesh('ring',0xffffff,0,.012,0,3.2,3.2,.2);ring.rotation.x=Math.PI/2;
 for(const s of [-1,1]){line(0,s*(L-5),13,.12);line(6.5,s*(L-2.5),.12,5);line(-6.5,s*(L-2.5),.12,5);}
 const goals=[goalFrame(c,0,-L,Math.PI*0,GW*2,GH),goalFrame(c,0,L,Math.PI,GW*2,GH)];
 // low boards keep the ball in play
 for(const s of [-1,1])for(let i=0;i<8;i++)mesh('box',[0x2d6fd0,0xf2b632,0xd94f4f,0x2f8f5b][i%4],s*(W+1),.4,-L+(i+.5)*L/4,.15,.8,L/4-.1);
 for(const s of [-1,1])for(const x of [-1,1])for(let i=0;i<3;i++)mesh('box',[0xf2b632,0x2d6fd0,0xd94f4f][i],x*(GW+1.6+i*3),.4,s*(L+1),2.9,.8,.15);
 c.stand(-W-6,0,34,Math.PI/2);c.stand(W+6,0,34,-Math.PI/2);
 const trees=[];for(let i=0;i<46;i++){const q=i/46*6.28;trees.push([Math.cos(q)*(38+rnd()*16),0,Math.sin(q)*(42+rnd()*16),1+rnd()]);}c.trees(trees,c.themeIndex===2);
 const ball=makeBall(c,.26),bs=c.shadow(.28),B={p:ball.position,v:new THREE.Vector3(),owner:null,free:0,last:null,hot:0};
 const foe=c.rivals[c.level%6],TEAM=[];
 function player(side,role,x,z){const p=c.person(side?foe:null);if(side)p.avatar.rotation.y=0;const o={c:p,side,role,home:[x,z],p:p.avatar.position,v:new THREE.Vector3(),face:side?0:Math.PI,slide:0,cool:0,stun:0,think:rnd(),run:0,sh:c.shadow(.42),dive:0};o.p.set(x,0,z);p.avatar.rotation.order='YXZ';TEAM.push(o);return o;}
 const mine=[player(0,'f',0,3),player(0,'l',-6,8),player(0,'r',6,8)],myKeep=player(0,'k',0,L-.8);
 const them=[player(1,'f',0,-4),player(1,'l',-6,-9),player(1,'r',6,-9)],foeKeep=player(1,'k',0,-L+.8);
 let me=mine[0],left=c.duration(90),gA=0,gB=0,power=0,reset=0,charge=0,stealCd=0,over=false,golden=false;
 const mark=mesh('ring',0xffe14d,0,.05,0,.62,.62,.4);mark.rotation.x=Math.PI/2;const arrow=mesh('cone',0xffe14d,0,2.4,0,.16,.32,.16);arrow.rotation.x=Math.PI;
 const pw=c.meter(t('power'),'#ff8a3c'),bolts=[];
 const board=document.createElement('div');board.className='sp-board';document.querySelector('.sp-pads').before(board);
 const kick=(v,who,hot=0)=>{B.owner=null;B.free=.28;B.last=who;B.v.copy(v);B.hot=hot;c.sound.hit(hot?1.5:1);who.cool=.35;};
 const tmp=new THREE.Vector3(),d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function shoot(p,tx,ty,speed,hot){tmp.set(tx-p.p.x,0,(p.side?L:-L)-p.p.z);const d=tmp.length(),T=d/speed;tmp.divideScalar(T);tmp.y=(ty-.26+.5*14*T*T)/T;kick(tmp,p,hot);}
 function pass(p,to,lead=.35){tmp.set(to.p.x+to.v.x*lead-p.p.x,0,to.p.z+to.v.z*lead-p.p.z);const d=tmp.length();tmp.normalize().multiplyScalar(clamp(d*1.7,9,19));tmp.y=d>12?3:.6;kick(tmp,p);B.to=to;}
 const shootB=c.button('main',t('shoot'),'⚽',['Space'],{press(){if(B.owner===me)charge=.001;else tackle();},release(){if(!charge)return;if(B.owner===me){
   const k=clamp(charge/.7,0,1),sup=power>=1&&k>.35;const aim=input.x||clamp(-me.p.x*.12,-.5,.5);
   shoot(me,clamp(aim*GW*.93+(rnd()-.5)*.6,-GW+.25,GW-.25),.5+k*1.65,17+k*9+(sup?9:0),sup?1:0);if(sup){power=0;c.say(t('power'),.9,'good');c.slowmo(.5);c.shake(.4);}
  }charge=0;}});
 const passB=c.button('pass',t('pass'),'➤',['Enter','NumpadEnter'],{press(){if(B.owner===me){
   let best,bv=-1e9;for(const m of mine)if(m!==me){const open=Math.min(...them.map(o=>d2(o.p,m.p)));const dir=(m.p.x-me.p.x)*input.x-(m.p.z-me.p.z)*input.y;const v=open*1.2+(me.p.z-m.p.z)*.35+dir*.5;if(v>bv){bv=v;best=m;}}
   pass(me,best);me=best;c.bonus(5,best.p);}else me=nearest(mine,B.p,me);}});
 const slideB=c.button('slide',t('slide'),'⤳',['KeyX','ShiftLeft'],{press(){if(B.owner?.side===0||me.slide>0||me.stun>0||me.cool>0)return;
  const dx=B.p.x-me.p.x,dz=B.p.z-me.p.z,d=Math.hypot(dx,dz)||1,aim=d<6;me.sx=aim?dx/d:Math.sin(me.face);me.sz=aim?dz/d:Math.cos(me.face);me.face=Math.atan2(me.sx,me.sz);me.slide=.6;me.won=false;c.sound.whoosh();}});
 const keepB=c.button('keeper',t('rush'),'🧤',['KeyC']);
 const nearest=(l,p,skip)=>l.filter(o=>o!==skip).reduce((a,b)=>d2(a.p,p)<d2(b.p,p)?a:b);
 function tackle(){if(stealCd>0)return;stealCd=.7;me.lunge=.22;c.sound.whoosh();}
 function own(p){B.owner=p;B.to=null;if(p.side===0&&p.role!=='k'){me=p;}else if(p.side===0){p.hold=.7;}else if(p.role==='k')p.hold=.8;}
 function goal(side){
  if(side===0){gA++;const pts=c.add(200,new THREE.Vector3(0,1.5,-L),t('goal'));c.say(t('goal'),1.6,'good');power=Math.min(1,power+.25);for(let i=0;i<3;i++)c.burst(tmp.set((i-1)*4,2,-L),16,undefined,8,.2);c.sound.cheer();}
  else{gB++;c.miss();c.say(t('goal_them'),1.5,'bad');c.sound.bad();}
  c.shake(.5);reset=1.7;B.owner=null;B.scored=side;
 }
 function kickoff(){for(const o of TEAM){o.p.set(o.home[0],0,o.home[1]);o.v.set(0,0,0);o.stun=0;o.cool=0;o.slide=0;}B.p.set(0,.26,B.scored===0?-2.4:1.6);B.v.set(0,0,0);B.owner=null;B.free=0;B.hot=0;me=mine[0];c.say(t('kickoff'),.7);c.sound.whistle();B.scored=null;}
 B.p.set(0,.26,1.6);
 const base=6.9,foeSpeed=5+hard*1.5;
 function go(o,x,z,speed,dt){const dx=x-o.p.x,dz=z-o.p.z,d=Math.hypot(dx,dz),k=Math.min(1,d/.8);if(o.stun>0)speed*=.25;o.v.x=damp(o.v.x,d>.05?dx/d*speed*k:0,9,dt);o.v.z=damp(o.v.z,d>.05?dz/d*speed*k:0,9,dt);}
 function move(o,dt){
  o.p.x=clamp(o.p.x+o.v.x*dt,-W,W);o.p.z=clamp(o.p.z+o.v.z*dt,-L+(o.role==='k'?.3:.2),L-(o.role==='k'?.3:.2));const s=Math.hypot(o.v.x,o.v.z);
  if(s>.6){const want=Math.atan2(o.v.x,o.v.z);let q=want-o.face;q=Math.atan2(Math.sin(q),Math.cos(q));o.face+=q*Math.min(1,11*dt);}else if(o.role==='k'){o.face=o.side?0:Math.PI;}
  if(o.slide>0){o.slide-=dt;c.burst(tmp.set(o.p.x,.1,o.p.z),1,[0x8fce7f,0xd9f2cf],2,.12);if(o.slide<=0&&!o.won){o.stun=.45;o.cool=.5;}}
  o.c.avatar.rotation.x=damp(o.c.avatar.rotation.x,o.slide>0?-1.15:0,16,dt);o.c.avatar.rotation.y=o.face;o.cool-=dt;o.stun-=dt;
  if(o.dive>0){o.dive-=dt;o.c.avatar.rotation.z=o.diveDir*Math.min(1,o.dive*4)*1.2;o.c.arms.forEach(a=>a.rotation.x=-2.8);}else{o.c.avatar.rotation.z=0;o.c.run(dt,s/7);}
  o.sh.position.set(o.p.x,.03,o.p.z);
 }
 function keeper(k,dt){
  if(k===myKeep&&keepB.held&&B.owner!==k&&k.cool<=0){
   const far=L-11;go(k,clamp(B.p.x,-8,8),Math.max(far,B.p.z),7.4,dt);
   if(d2(k.p,B.p)<1.25&&B.p.y<2.4&&!(B.owner?.side===0)&&(B.owner||B.v.length()<17||rnd()<.5)){if(B.owner){B.owner.stun=1;B.owner.cool=1.2;}own(k);c.add(40,k.p,t('saved'));c.say(t('saved'),.8,'good');c.sound.hit(.8);}
   return;}
  const gz=k.side?-L:L,out=k.side?1:-1,near=Math.abs(B.p.z-gz);
  let x=clamp(B.p.x*.55,-GW+.6,GW-.6);
  const coming=!B.owner&&B.v.z*-out>6;
  if(coming){const T=(k.p.z-B.p.z)/B.v.z;x=clamp(B.p.x+B.v.x*T,-GW,GW);}
  const sp=k.side?2.6+hard*3.1:4.6;go(k,x,gz+out*(near<9&&B.owner?1.5:.8),sp,dt);
  if(B.owner===k){k.hold-=dt;go(k,0,gz+out*1.6,3,dt);if(k.hold<=0){const list=k.side?them:mine,to=list.reduce((a,b)=>{const f=o=>Math.min(...(k.side?mine:them).map(q=>d2(q.p,o.p)));return f(a)>f(b)?a:b;});pass(k,to);if(!k.side)me=to;}return;}
  if(!B.owner&&B.free<=0||(!B.owner&&B.last?.side!==k.side)){const dx=B.p.x-k.p.x,dz=Math.abs(B.p.z-k.p.z);const reach=(k.side?.85+hard*.38:1.3)-(B.hot?.45:0);
   if(dz<.75&&Math.abs(dx)<reach&&B.p.y<2.5&&k.cool<=0){
    const fast=B.v.length();if(Math.abs(dx)>.5||B.p.y>1.5){k.dive=.6;k.diveDir=-Math.sign(dx)*(k.side?1:-1)*-1;}
    if(B.hot&&rnd()<.7){k.stun=1;k.cool=1;return;}
    if(fast>15&&rnd()<.55){B.v.x+=Math.sign(dx||1)*(5+rnd()*5);B.v.z*=-.35;B.v.y=3;B.last=k;k.cool=.7;c.sound.hit(.7);}else own(k);
    if(fast>10){c.say(t('saved'),.8,k.side?'bad':'good');if(!k.side)c.add(40,k.p,t('saved'));}
   }}
 }
 function cam(dt,snap){const portrait=camera.aspect<.8;const z=clamp(B.p.z,-L+3,L-2),x=B.p.x*(portrait?.75:.45);tmp.set(x,portrait?13.5:11.5,z+(portrait?12:12.5));if(snap)camera.position.copy(tmp);else camera.position.lerp(tmp,1-Math.exp(-4*dt));camera.lookAt(camera.position.x*.94,0,camera.position.z-(portrait?14:14.5));c.view(48,44);}
 const hud=()=>{board.textContent=t('you')+' '+num(gA)+' - '+num(gB)+' '+t('them');c.info('⏱ '+num(Math.max(0,Math.ceil(left))));};
 function visuals(){mark.position.set(me.p.x,.05,me.p.z);arrow.position.set(me.p.x,2.35+Math.sin(performance.now()/160)*.1,me.p.z);bs.position.set(B.p.x,.04,B.p.z);bs.scale.setScalar(.28*(1-clamp(B.p.y/9,0,.6)));}
 cam(0,true);hud();for(const o of TEAM)move(o,.001);visuals();
 return {
  idle(dt){cam(dt,true);},resize(){cam(0,true);},after(dt){for(const o of TEAM){o.v.multiplyScalar(.9);move(o,dt);if(!o.side===(gA>=gB)&&!o.dive)o.c.arms.forEach(a=>a.rotation.x=-2.7+Math.sin(performance.now()/120)*.3);}cam(dt);},
  update(dt){
   if(reset>0){reset-=dt;const g=goals[B.scored];B.p.addScaledVector(B.v,dt*.25);B.v.y-=9*dt;if(B.p.y<.26)B.p.y=.26;for(const o of TEAM){go(o,o.home[0],o.home[1],4,dt);move(o,dt);}cam(dt);hud();if(reset<=0){if(left<=0)finish();else kickoff();}return;}
   left-=dt;if(left<10&&left>0&&Math.ceil(left)!==Math.ceil(left+dt))c.sound.tick();if(left<=0&&!over){finish();return;}
   stealCd-=dt;B.free-=dt;if(charge)charge+=dt;const has=B.owner===me;shootB.label(has||B.owner?.side===0?t('shoot'):t('tackle'));passB.label(has?t('pass'):t('switch'));{const defend=!(B.owner?.side===0);slideB.show(defend);keepB.show(defend);}
   pw.set(charge?Math.min(1,charge/.7):power);pw.label(charge?t('shoot'):t('power'));
   // my player
   let sp=base*(has?.93:1)*(me.fast>0?1.35:1);me.fast=(me.fast||0)-dt;if(me.lunge>0){me.lunge-=dt;sp*=2;}
   const m=Math.hypot(input.x,input.y);if(me.slide>0){const q=5+me.slide*11;me.v.x=me.sx*q;me.v.z=me.sz*q;}else if(m>.12)go(me,me.p.x+input.x*4,me.p.z-input.y*4,sp*Math.min(1,m*1.2),dt);else if(me.lunge>0&&B.owner)go(me,B.p.x,B.p.z,sp,dt);else if(B.to===me||(!B.owner&&d2(me.p,B.p)<3))go(me,B.p.x,B.p.z,sp*.9,dt);else go(me,me.p.x,me.p.z,0,dt);
   // team mates
   const attack=B.owner?B.owner.side===0:B.last?.side===0;
   mine.forEach((o,i)=>{if(o===me)return;if(o.slide>0){o.v.multiplyScalar(.95);return;}const lane=[0,-7,7][i]||(me.p.x>0?-5:5);let z=attack?clamp(me.p.z-5-i*1.5,-L+4,L):clamp(B.p.z+5,-L,L-4),x=lane*.9;const n=nearest(them,o.p);if(d2(n.p,o.p)<2.5)x+=Math.sign(o.p.x-n.p.x)*2.5;go(o,clamp(x,-W+1,W-1),z,base*.82,dt);});
   // opponents
   const chaser=nearest(them,B.p);
   them.forEach((o,i)=>{
    if(B.owner===o){o.think-=dt;const press=nearest(mine,o.p),pd=d2(press.p,o.p),toGoal=L-o.p.z;let x=o.p.x*.75+Math.sin(c.time*1.3+i)*3,z=L;if(pd<3.4&&press.p.z>o.p.z)x+=Math.sign(o.p.x-press.p.x||1)*5;go(o,clamp(x,-W+1,W-1),z,foeSpeed*.9,dt);
     if(o.think<0){o.think=.35+rnd()*.5;if(toGoal<8+hard*4&&Math.abs(o.p.x)<9&&rnd()<.45+hard*.4)shoot(o,(rnd()*2-1)*GW*(1.35-hard*.4),.4+rnd()*1.9,14+hard*7,0);else if(pd<2.6&&rnd()<.4+hard*.35)pass(o,them.filter(q=>q!==o)[rnd()<.5?0:1]);}
    }else if(B.owner?.side===1||(!B.owner&&B.last?.side===1&&o!==chaser)){go(o,[0,-7,7][i],clamp((B.owner||B).p.z+4+i,-L+4,L-3),foeSpeed*.85,dt);}
    else if(o===chaser)go(o,B.p.x+B.v.x*.15,B.p.z+B.v.z*.15,foeSpeed*(B.owner?.92:1),dt);
    else{const man=mine[(i+1)%3];go(o,(man.p.x+B.p.x*.2)/1.2,clamp((man.p.z+B.p.z)/2-4,-L+3,L-6),foeSpeed*.8,dt);}
   });
   keeper(foeKeep,dt);keeper(myKeep,dt);
   for(let i=0;i<TEAM.length;i++)for(let j=i+1;j<TEAM.length;j++){const a=TEAM[i],b=TEAM[j],dx=a.p.x-b.p.x,dz=a.p.z-b.p.z,d=Math.hypot(dx,dz)||.01;if(d<.75){const k=(.75-d)/d/2;a.p.x+=dx*k;a.p.z+=dz*k;b.p.x-=dx*k;b.p.z-=dz*k;}}
   TEAM.forEach(o=>move(o,dt));
   if(B.owner){
    const o=B.owner,r=o.role==='k'?.45:.62;tmp.set(o.p.x+Math.sin(o.face)*r,o.role==='k'?1:.26,o.p.z+Math.cos(o.face)*r);const px=B.p.x,pz=B.p.z;B.p.lerp(tmp,1-Math.exp(-18*dt));ball.rotation.x+=(B.p.z-pz)*4;ball.rotation.z-=(B.p.x-px)*4;B.v.set(o.v.x,0,o.v.z);
    if(o.role!=='k'){for(const q of (o.side?mine:them)){if(q.cool>0||q.stun>0||d2(q.p,B.p)>.85+(q.slide>0?.8:q.lunge>0?.55:0))continue;
      if(q.side===1){q.cool=1.15-hard*.35;if(rnd()<.3+hard*.35){own(q);o.stun=.45;o.cool=.9;q.think=.5;c.miss();c.say(t('lost'),.7,'bad');c.sound.hit(.5);charge=0;break;}}
      else if(q===me&&(q.slide>0||q.lunge>0||rnd()<dt*1.4)){q.won=true;own(q);o.stun=q.slide>0?1.3:.9;o.cool=1.1;power=Math.min(1,power+.2);c.add(25,q.p,t('steal'));c.sound.hit(.7);break;}}}
   }else{
    B.v.y-=14*dt;B.p.addScaledVector(B.v,dt);if(B.p.y<.26){B.p.y=.26;B.v.y=Math.abs(B.v.y)>1.5?-B.v.y*.5:0;const f=Math.exp(-.85*dt*(B.v.y?1:1.5));B.v.x*=f;B.v.z*=f;}
    ball.rotation.x+=B.v.z*dt*3;ball.rotation.z-=B.v.x*dt*3;if(B.hot)c.burst(B.p,2,[0xff8a3c,0xffd23f],2,.2);
    if(Math.abs(B.p.x)>W+.6){B.p.x=Math.sign(B.p.x)*(W+.6);B.v.x*=-.6;c.sound.hit(.4);}
    if(Math.abs(B.p.z)>L){if(Math.abs(B.p.x)<GW&&B.p.y<GH){goal(B.p.z<0?0:1);B.v.multiplyScalar(.5);}else if(Math.abs(B.p.x)<GW+.35&&B.p.y<GH+.3){B.v.z*=-.6;B.p.z=Math.sign(B.p.z)*L*.995;c.sound.hit(1.6);c.say(t('post'),.8);c.shake(.3);}else if(Math.abs(B.p.z)>L+.6&&B.p.y<1.2||Math.abs(B.p.z)>L+4){const k=B.p.z<0?foeKeep:myKeep;B.p.set(k.p.x,.3,k.p.z);own(k);}}
    if(!B.owner&&reset<=0&&B.p.y<1.5){let q,bd=.95;for(const o of TEAM){if(o.role==='k'||o.cool>0||o.stun>0||(B.free>0&&o===B.last))continue;const d=d2(o.p,B.p);if(d<bd){bd=d;q=o;}}
     if(q&&B.v.length()<24){const prev=B.last;if(q.side===0&&prev?.side===0&&prev!==q&&B.to===q){power=Math.min(1,power+.14);c.add(10,q.p,t('pass'));}own(q);q.think=.4+rnd()*.4;}}
   }
   if(!bolts.length&&rnd()<dt*.13){const m=mesh(new THREE.OctahedronGeometry(.42),0xffe14d,(rnd()*2-1)*(W-2),.9,(rnd()*2-1)*(L-5),1,1,1,scene,{emissive:0xb87800});bolts.push(m);}
   for(const b of [...bolts]){b.rotation.y+=dt*3;if(d2(b.position,me.p)<1){me.fast=4;c.add(20,b.position,'⚡');c.sound.coin();b.removeFromParent();bolts.length=0;}}
   visuals();cam(dt);hud();
  },
  bot(){const has=B.owner===me;if(has){const near=nearest(them,me.p);return {x:clamp(-me.p.x*.1+(near.p.z<me.p.z?Math.sign(me.p.x-near.p.x)*.7:0),-1,1),y:1,hold:me.p.z<-L+11&&charge<.5?['main']:[],press:me.p.z>-L+11&&d2(near.p,me.p)<1.6?['pass']:[]};}
   const dx=B.p.x-me.p.x,dz=B.p.z-me.p.z,d=Math.hypot(dx,dz)||1;return {x:dx/d,y:-dz/d,press:d<1.6&&B.owner?.side===1?['main']:[]};}
 };
 function finish(){over=true;c.sound.whistle();const d=gA-gB;if(d>0)c.bonus(d*100,null,t('win'));c.say(num(gA)+' - '+num(gB),1.6,d>=0?'good':'bad');c.end(d>=2?3:d===1?2:d===0?1:0);}
};
