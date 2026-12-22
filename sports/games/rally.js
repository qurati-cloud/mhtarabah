// Tennis and table tennis share one rally engine with different courts.
import {THREE,clamp,lerp,damp} from '../core.js';
export default kind=>c=>{
 const table=kind==='table',{scene,camera,mesh,rnd,t,num,hard,input,level}=c;input.stick=false;
 const Q=table?{W:3.1,D:5.4,y:2.1,net:.42,g:15,r:.13,reach:.95,e:.83,T:.86,goal:7,strike:6.6}:{W:5.2,D:10.5,y:0,net:1.05,g:13,r:.17,reach:1.55,e:.74,T:1.3,goal:5,strike:11.4};
 const line=(x,z,w,l,y=Q.y)=>mesh('box',0xffffff,x,y+.016,z,w,.02,l);
 if(table){
  const hall=mesh('box',0xc99e6b,0,-.1,0,44,.2,44);for(let i=0;i<11;i++)mesh('box',0xbb8f5d,-20+i*4,.005,0,.06,.02,44);
  for(let i=0;i<12;i++)mesh('box',[0x2d6fd0,0x245cb0][i%2],-19+i*3.45,1.6,-15,3.4,3.2,.2);mesh('box',0xf1e7d4,0,8,-19,60,17,.3);for(let i=0;i<5;i++)mesh('box',0xffe9a8,-14+i*7,10.5,-18.7,3,1.4,.1,scene,{emissive:0xd9b34f});
  mesh('box',[0x1c6b52,0x1f5aa8,0x7a3b8f,0x8f3b3b,0x24476b][c.themeIndex],0,Q.y-.09,0,Q.W*2,.18,Q.D*2);line(0,Q.D-.05,Q.W*2,.1);line(0,-Q.D+.05,Q.W*2,.1);line(Q.W-.05,0,.1,Q.D*2);line(-Q.W+.05,0,.1,Q.D*2);line(0,0,.04,Q.D*2);
  for(const x of [-1,1])for(const z of [-1,1])mesh('cyl',0x2a3138,x*(Q.W-.5),Q.y/2-.1,z*(Q.D-.8),.12,Q.y-.1,.12);
 }else{
  const g=mesh('disc',c.theme.ground,0,-.1,0,160);g.rotation.x=-Math.PI/2;mesh('box',[0x3f7fb5,0xc26a42,0x3f7fb5,0x4a9a62,0x35598c][c.themeIndex],0,-.03,0,20,.06,36);mesh('box',[0x2f6799,0xd27f55,0x2f6799,0x5bab72,0x284a78][c.themeIndex],0,-.005,0,Q.W*2+.2,.03,Q.D*2+.2);
  line(0,Q.D,Q.W*2,.09);line(0,-Q.D,Q.W*2,.09);for(const s of [-1,1]){line(s*Q.W,0,.09,Q.D*2);line(0,s*Q.D*.54,Q.W*2,.09);}line(0,0,.09,Q.D*1.08);
  c.stand(-15,0,28,Math.PI/2);c.stand(15,0,28,-Math.PI/2);const tr=[];for(let i=0;i<26;i++)tr.push([-40+i*3.2,0,-27-rnd()*9,1.4+rnd()]);c.trees(tr,c.themeIndex===2);for(let i=0;i<8;i++)mesh('box',0x2c5b46,-10.5+i*3,1.3,-19,2.95,2.6,.1);
 }
 const nw=Q.W+.35;for(const s of [-1,1])mesh('cyl',0x333333,s*nw,Q.y+Q.net/2,0,.05,Q.net+.06,.05);const v=[];for(let i=0;i<=40;i++){const x=lerp(-nw,nw,i/40);v.push(x,Q.y,0,x,Q.y+Q.net,0);}for(let i=0;i<=5;i++){const y=Q.y+Q.net*i/5;v.push(-nw,y,0,nw,y,0);}const ng=new THREE.BufferGeometry();ng.setAttribute('position',new THREE.Float32BufferAttribute(v,3));scene.add(new THREE.LineSegments(ng,new THREE.LineBasicMaterial({color:table?0xffffff:0x222222,transparent:true,opacity:.6})));mesh('box',0xffffff,0,Q.y+Q.net,0,nw*2,.07,.04);
 const ball=mesh('ball',table?0xffffff:0xd9f23c,0,0,0,Q.r,Q.r,Q.r,scene,{emissive:table?0x444444:0x556600}),bs=c.shadow(Q.r*1.2);
 const trail=[],tm=Array.from({length:10},(_,i)=>mesh('ball',new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.26*(1-i/10)}),0,-9,0,Q.r*(1-i/13)));
 function racket(parent,color){const g=new THREE.Group();parent.add(g);if(table){const f=mesh('cyl',color,0,.3,0,.33,.05,.36,g);f.rotation.x=Math.PI/2;const b=mesh('cyl',0x222222,0,.3,-.04,.33,.04,.36,g);b.rotation.x=Math.PI/2;mesh('box',0xc99456,0,-.14,0,.12,.4,.08,g);}else{mesh('ring',color,0,.62,0,.27,.34,.4,g);const f=mesh('disc',new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,side:THREE.DoubleSide}),0,.62,0,.26,.33,1,g);mesh('cyl',0x333333,0,.12,0,.03,.42,.03,g);}return g;}
 const foe=c.person(c.rivals[(level+2)%6]),fr=racket(foe.elbows[1],0xd8473f);fr.position.set(0,-.24,.05);fr.rotation.x=Math.PI*.62;const fs=c.shadow(.5);if(table){foe.avatar.scale.setScalar(2);fr.scale.setScalar(.62);}
 let hero,hr,hs,bat;if(table){bat=racket(scene,0xd8473f);bat.scale.setScalar(1.45);}else{hero=c.person();hr=racket(hero.elbows[1],0xffc929);hr.position.set(0,-.24,.05);hr.rotation.x=Math.PI*.62;hs=c.shadow(.5);}
 const goals=[0,1].map(()=>{const m=new THREE.Group();scene.add(m);const a=mesh('ring',0xffc929,0,0,0,table?.45:.95,table?.45:.95,.5,m,{emissive:0xb07a00});a.rotation.x=Math.PI/2;const b=mesh('disc',new THREE.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:.45}),0,0,0,table?.4:.85,undefined,undefined,m);b.rotation.x=-Math.PI/2;m.visible=false;return m;});
 const spotM=mesh('ring',0xffffff,0,-9,0,table?.22:.4,table?.22:.4,.3,scene,{transparent:true,opacity:.7});spotM.rotation.x=Math.PI/2;
 const B={p:ball.position,v:new THREE.Vector3(),dir:0,live:false,bounced:0,spin:0,speed:1,hot:0};
 let me=0,meT=0,foeX=0,foeT=0,pts=[0,0],rally=0,power=0,serve=0,wait=.6,flick=0,flickY=0,swing=0,fswing=0,done=false,armed=false,fumble=false,longest=0,delay=0;
 const pw=c.meter(t('power'),'#ff8a3c');const btn=c.button('main',t('power'),'✹',['Space'],{press(){if(power>=1){armed=true;c.say(t('superReady'),.8,'good');}}});
 const board=document.createElement('div');board.className='sp-board';document.querySelector('.sp-pads').before(board);
 const tmp=new THREE.Vector3();
 function launch(tx,tz,T,spin=0,extra=0){ // ballistic flight that always clears the net
  for(let i=0;i<30;i++){const vz=(tz-B.p.z)/T,tn=-B.p.z/vz,vy=(Q.y+Q.r-B.p.y+.5*Q.g*T*T)/T,yn=B.p.y+vy*tn-.5*Q.g*tn*tn;if(tn<=0||yn>Q.y+Q.net+Q.r+.12){B.v.set((tx-B.p.x)/T-.5*spin*T,vy,vz);break;}T+=.05;}
  B.dir=Math.sign(B.v.z);B.bounced=0;B.spin=spin;B.live=true;B.land=[tx,tz];spotM.position.set(tx,Q.y+.03,tz);
 }
 // where the ball meets a player's line after its bounce
 function arrive(){const tl=(B.land[1]-B.p.z)/(B.v.z||1),q=(B.dir>0?Q.strike:-Q.strike);if(B.bounced)return {x:B.p.x+B.v.x*((q-B.p.z)/B.v.z),t:(q-B.p.z)/B.v.z};const vx=B.v.x+B.spin*tl,t2=(q-B.land[1])/(B.v.z*.94);return {x:B.land[0]+vx*t2,t:tl+t2};}
 function goalsNew(){goals.forEach((g,i)=>{g.visible=i===0||level>5;g.position.set((i?1:-1)*(rnd()*.45+.4)*Q.W*(rnd()<.5?-1:1),Q.y+.02,-Q.D*(.35+rnd()*.5));});}
 function serveBall(){rally=0;armed=false;fumble=false;B.hot=0;const mine=serve===0;B.p.set(mine?me:foeX,Q.y+(table?.7:1.6),mine?Q.strike-.2:-Q.strike+.2);goalsNew();if(mine){launch((rnd()-.5)*Q.W,-Q.D*.6,Q.T*1.15);swing=1;foePlan();}else{launch((rnd()-.5)*Q.W*1.1,Q.D*.62,Q.T*1.15);fswing=1;}c.sound.hit(1);}
 function foePlan(){const a=arrive();const lim=Q.W+1.2;fumble=B.hot||rnd()<lerp(.17,.035,Math.min(1,hard))+rally*.006;foeT=clamp(a.x+(fumble?(rnd()<.5?-1:1)*Q.reach*1.4:(rnd()-.5)*.3),-lim,lim);delay=lerp(.24,.06,Math.min(1,hard));}
 function mineHit(){
  const fx=clamp(flick,-1,1),pow=clamp(flickY,0,1),off=Math.abs(me-B.p.x)/Q.reach,clean=off<.38;rally++;swing=1;let sup=armed&&power>=1;
  const tx=clamp(fx*Q.W*.9+(1-Math.abs(fx))*(me-B.p.x)*-.35+(clean?0:(rnd()-.5)*Q.W*.5),-Q.W*.93,Q.W*.93),tz=-Q.D*(.55+pow*.3+(sup?.05:0));
  const speed=1+Math.min(.42,rally*.022)+pow*.24+(sup?.55:0)+hard*.08;B.p.y=Math.max(B.p.y,Q.y+.3);launch(tx,tz,Q.T/speed,fx*(table?2.4:1.6)*.5);B.hot=sup?1:0;if(sup){power=0;armed=false;c.slowmo(.45);c.shake(.5);c.burst(B.p,22,[0xff8a3c,0xffd23f],7,.16);c.sound.whoosh();}
  power=Math.min(1,power+(clean?.2:.1)+pow*.06);c.add(clean?12:6,B.p,clean?t('perfect'):'');c.sound.hit(1+pow*.6);if(rally===8||rally===16){c.say(t('rally'),.9,'good');c.bonus(50,B.p);}longest=Math.max(longest,rally);foePlan();flick=flickY=0;
 }
 function foeHit(){rally++;fswing=1;const wide=lerp(.35,.88,Math.min(1,hard)),tx=clamp((rnd()*2-1)*Q.W*wide*1.1-(me*.35*hard),-Q.W*.9,Q.W*.9),speed=1+Math.min(.4,rally*.022)+hard*.26*rnd()+hard*.14;B.p.y=Math.max(B.p.y,Q.y+.3);launch(tx,Q.D*(.5+rnd()*.32),Q.T*1.05/speed,(rnd()-.5)*hard*2.4);B.hot=0;c.sound.hit(.9);}
 function point(w){B.live=false;pts[w]++;wait=1.35;serve=w;if(w===0){c.add(80+rally*4,B.p,t('point'));c.say(t('point'),.9,'good');c.sound.cheer();}else{c.miss();c.say(t('pointThem'),.9,'bad');c.sound.bad();}if(pts[w]>=Q.goal){done=true;const d=pts[0]-pts[1];if(w===0)c.bonus(150+d*30,null,t('win'));c.end(w===0?(d>=Math.ceil(Q.goal*.6)?3:2):(pts[0]>=Q.goal-2?1:0));}}
 input.handlers={move(n){if(!n.held&&!table&&n.dx===0)return;const k=Math.max(1,camera.aspect*.9);meT=clamp(meT+n.dx*(table?Q.W*1.25:Q.W*1.45)*Math.min(1.5,k),-Q.W-1,Q.W+1);flick=clamp(flick*.72+n.dx*k*4.2,-1.4,1.4);flickY=clamp(flickY*.72+n.dy*5,-.5,1.4);}};
 function cam(dt,snap){const po=camera.aspect<.8;if(table)tmp.set(me*.32,Q.y+(po?4.6:3.3),Q.D+(po?6.6:5.2));else tmp.set(me*.42,po?7.6:5.6,Q.D+(po?9.4:8));if(snap)camera.position.copy(tmp);else camera.position.lerp(tmp,1-Math.exp(-6*dt));camera.lookAt(camera.position.x*.35,Q.y+(table?.1:-.2),table?-1.6:-1);c.view(table?46:44,table?40:42);}
 function show(dt){
  swing=Math.max(0,swing-dt*4);fswing=Math.max(0,fswing-dt*4);const fz=-Q.strike-(table?1:.3);foe.avatar.position.set(foeX-(table?.75:.45),0,fz);foe.avatar.rotation.y=0;foe.busy=true;foe.run(dt,Math.min(1,Math.abs(foeT-foeX)));foe.arms[1].rotation.x=-1-Math.sin(fswing*3.1)*1.4;foe.arms[1].rotation.z=.35;foe.arms[0].rotation.x=-.4;fs.position.set(foe.avatar.position.x,.04,fz);if(table)fs.scale.setScalar(.95);
  if(table){bat.position.set(me,Q.y+.42+(B.live&&B.dir>0&&B.bounced?clamp(B.p.y-Q.y-.7,-.2,1.1):.1),Q.strike+.15-Math.sin(swing*3.1)*.9);bat.rotation.set(-.35-Math.sin(swing*3.1)*.7,0,clamp(-flick,-1,1)*.5-.15);}
  else{hero.avatar.position.set(me-.45,0,Q.strike+.3);hero.avatar.rotation.y=Math.PI;hero.busy=true;hero.run(dt,Math.min(1,Math.abs(meT-me)*1.4));hero.arms[1].rotation.x=-1-Math.sin(swing*3.1)*1.6;hero.arms[1].rotation.z=.3;hero.arms[0].rotation.x=-.4;hs.position.set(hero.avatar.position.x,.04,Q.strike+.3);hero.avatar.position.x=me+.45;hs.position.x=me+.45;}
  const on=table?Math.abs(B.p.x)<Q.W&&Math.abs(B.p.z)<Q.D:true;bs.position.set(B.p.x,(on?Q.y:0)+.035,B.p.z);tm.forEach((m,i)=>{if(trail[i]){m.position.copy(trail[i]);m.material.color.set(B.hot?0xff8a3c:0xffffff);}else m.position.y=-9;});
  board.textContent=t('you')+' '+num(pts[0])+' - '+num(pts[1])+' '+t('them');c.info(t('combo')+' '+num(rally));pw.set(power);btn.el.classList.toggle('ready',power>=1);
 }
 B.p.set(0,Q.y+.8,Q.strike);show(0);cam(0,true);
 return {idle(dt){show(dt);cam(dt,true);},resize(){cam(0,true);},after(dt){show(dt);cam(dt);},
  update(dt){
   meT=clamp(meT+input.x*0+((input.keys.has('ArrowLeft')||input.keys.has('KeyA'))?-1:(input.keys.has('ArrowRight')||input.keys.has('KeyD'))?1:0)*dt*(table?8:11),-Q.W-1,Q.W+1);if(input.keys.size){if(input.x)flick=damp(flick,input.x*.8,6,dt);if(input.y>0)flickY=.8;}
   me=table?damp(me,meT,26,dt):me+clamp(meT-me,-15*dt,15*dt);flick=damp(flick,0,3.2,dt);flickY=damp(flickY,0,3.2,dt);
   delay-=dt;const fsp=(table?5.2:7)+hard*(table?4.5:6);if(!B.live||B.dir>0)foeT=damp(foeT,0,1.6,dt);if(delay<=0)foeX+=clamp(foeT-foeX,-fsp*dt,fsp*dt);
   if(!B.live){wait-=dt;if(B.p.y>Q.r){B.v.y-=Q.g*dt;B.p.addScaledVector(B.v,dt);if(B.p.y<Q.r)B.p.y=Q.r;}if(wait<=0&&!done)serveBall();}
   else{
    const pz=B.p.z;B.v.y-=Q.g*dt;B.v.x+=B.spin*dt;B.p.addScaledVector(B.v,dt);trail.unshift(B.p.clone());trail.length=Math.min(trail.length,10);if(B.hot)c.burst(B.p,1,[0xff8a3c],2,.15);
    if(B.p.y<Q.y+Q.r&&B.v.y<0&&Math.abs(B.p.z)<Q.D+.2&&Math.abs(B.p.x)<Q.W+.3){B.p.y=Q.y+Q.r;B.v.y*=-Q.e;B.v.z*=.94;B.bounced++;B.spin=0;spotM.position.y=-9;c.sound.hit(.45);
     if(B.bounced===1&&B.dir<0)for(const g of goals)if(g.visible&&Math.hypot(g.position.x-B.p.x,g.position.z-B.p.z)<(table?.62:1.25)){g.visible=false;c.add(60,g.position,'★');c.burst(g.position,18,undefined,5,.13);c.sound.good();power=Math.min(1,power+.25);setTimeout(()=>{if(!done)goalsNew();},900);}}
    if(B.dir>0&&pz<Q.strike&&B.p.z>=Q.strike){if(Math.abs(me-B.p.x)<Q.reach)mineHit();else{c.say(t('miss'),.5,'bad');B.missed=1;}}
    else if(B.dir<0&&pz>-Q.strike&&B.p.z<=-Q.strike){if(Math.abs(foeX-B.p.x)<Q.reach*.95&&!fumble)foeHit();}
    if(B.p.z>Q.strike+2.2)point(1);else if(B.p.z<-Q.strike-2.2)point(0);
   }
   show(dt);cam(dt);
  },
  bot(){if(B.live&&B.dir>0){const a=arrive();meT=clamp(a.x+(rnd()-.5)*.2,-Q.W-1,Q.W+1);if(a.t<.12){flick=(foeX>0?-1:1)*.95;flickY=.7;}}return {press:power>=1&&!armed?['main']:[]};}
 };
};
