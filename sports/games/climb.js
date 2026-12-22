// Climbing wall: reach the summit before the fog does.
import {THREE,clamp,lerp,damp} from '../core.js';
export default c=>{
 const {scene,camera,mesh,rnd,t,num,hard,input,level}=c,STEP=1.25,COL=1.35,rows=Math.round((26+level*2.6)*Math.sqrt(c.settings.time)),side=3;input.stick=false;
 const rockC=[0x9a7f63,0xb0764e,0x8e9cab,0xa9805f,0x5a6486][c.themeIndex],top=rows*STEP+1;
 const g0=mesh('disc',c.theme.ground,0,-.1,0,160);g0.rotation.x=-Math.PI/2;
 const wallG=new THREE.PlaneGeometry(11.5,top+3,14,Math.ceil(top/1.5)),pa=wallG.attributes.position;for(let i=0;i<pa.count;i++)pa.setZ(i,(rnd()-.5)*.55);wallG.computeVertexNormals();
 mesh(wallG,c.mat(rockC,{flatShading:true}),0,top/2-.6,-.55);for(const s of [-1,1]){const list=[];for(let y=0;y<top+4;y+=2.6)list.push([s*(6.6+rnd()),y,-1.4+rnd(),2+rnd(),2.2,1.8,rnd()*3]);c.instances(new THREE.IcosahedronGeometry(1,0),new THREE.Color(rockC).offsetHSL(0,0,-.07).getHex(),list,{flatShading:true});}
 const tr=[];for(let i=0;i<40;i++)tr.push([(rnd()<.5?-1:1)*(9+rnd()*26),0,3-rnd()*30,1+rnd()*1.5]);c.trees(tr,c.themeIndex===2);const clouds=[];for(let i=0;i<34;i++)clouds.push([(rnd()<.5?-1:1)*(10+rnd()*28),6+rnd()*top,-10-rnd()*18,2.5+rnd()*3,1.1+rnd(),1.6]);c.instances('ball',0xffffff,clouds,{transparent:true,opacity:.82});
 const hg=new THREE.IcosahedronGeometry(.27,1),holds=[],KC={n:[0x3f8fd8,0xe0574f,0x48b06a,0x9a62c9],gold:0xffc929,crack:0xc9b59a,ice:0xaee6ff};
 function hold(row,col,type){const q=new THREE.Group();scene.add(q);q.position.set(col*COL+(rnd()-.5)*.28,row*STEP+1.6,0);const m=mesh(hg,type==='n'?KC.n[(row+col+9)%4]:KC[type],0,0,0,1.15,.85,.8,q,type==='gold'?{emissive:0x9a6a00}:type==='ice'?{transparent:true,opacity:.75}:undefined);m.rotation.set(rnd()*3,rnd()*3,rnd()*3);if(type==='crack')for(let i=0;i<2;i++){const l=mesh('box',0x4a3a2a,(i-.5)*.16,0,.22,.03,.36,.04,q);l.rotation.z=.5-i;}holds.push({g:q,row,col,type,on:true,life:1});}
 // A guaranteed route, then extra holds around it.
 let cur=0;for(let r=0;r<rows;r++){const used=new Set([cur]);hold(r,cur,r>3&&rnd()<.1+hard*.16?'crack':'n');for(let k=0;k<2;k++)if(rnd()<.72-hard*.22){const col=clamp(cur+Math.floor(rnd()*5)-2,-side,side);if(!used.has(col)){used.add(col);const q=rnd();hold(r,col,q<.2?'gold':q<.2+hard*.3?'ice':q<.3+hard*.45?'crack':'n');}}cur=clamp(cur+Math.floor(rnd()*3)-1,-side,side);}
 const ledge=mesh('box',c.themeIndex===2?0xffffff:0x6da75a,0,top+.35,-1.2,12,.9,3.4);const flag=new THREE.Group();scene.add(flag);flag.position.set(1.2,top+.8,-.6);mesh('cyl',0xffffff,0,1.2,0,.05,2.4,.05,flag);const cloth=mesh('box',0xffc929,.6,2,0,1.2,.7,.04,flag);
 const p=c.person();p.busy=true;p.avatar.rotation.y=Math.PI;const pos=p.avatar.position;
 const glow=mesh('ring',0xffffff,0,-9,.25,.42,.42,.6,scene,{emissive:0xffffff,transparent:true,opacity:.8}),reachRings=[0,1,2,3,4,5].map(()=>mesh('ring',0xffe14d,0,-9,.2,.36,.36,.5,scene,{emissive:0xaa8800}));
 const fog=new THREE.Group();scene.add(fog);for(let i=0;i<26;i++)mesh('ball',0xd6deee,-7+i%13*1.15,-(i>12?1.2:.1)+rnd()*.4,.2+rnd()*1.3,1.3,.75,1,fog,{transparent:true,opacity:.8});const fogB=mesh('box',0xc4cfe4,0,-7,.4,18,12,2.2,fog,{transparent:true,opacity:.86});
 let at=null,moving=null,lives=3,fogY=-5,done=false,last=0,chain=0,rocks=[],rockT=5,best=-1,shield=0,fall=0,side2=0;
 const stand=h=>new THREE.Vector3(h.g.position.x,h.g.position.y-1.72,.42);pos.set(0,0,.6);
 const ray=new THREE.Raycaster(),v=new THREE.Vector3();
 const can=h=>{if(!h.on||h===at)return false;const y=at?at.row:-1,x=at?at.g.position.x:pos.x;return h.row-y<=2&&h.row-y>=-1&&Math.abs(h.g.position.x-x)<(h.row-y===2?2:3.05);};
 function grab(h){
  if(moving||done||fall>0)return;if(!can(h)){c.sound.tick();return;}
  moving={from:pos.clone(),to:stand(h),h,k:0};side2^=1;const quick=c.time-last<.95;last=c.time;
  c.sound.hit(.45);if(h.row>best){const up=h.row-best;best=h.row;if(!quick)c.miss();c.add(10*up,h.g.position,up>1?t('jump'):'');}
  if(h.type==='gold'&&!h.got){h.got=true;c.add(60,h.g.position);c.sound.coin();c.burst(h.g.position,14,[0xffc929,0xffffff],4,.12);h.g.children[0].material=c.mat(0xd9c48a);}
 }
 function slip(msg){if(shield>0||done)return;lives--;shield=1.6;c.miss();c.shake(.6);c.sound.bad();c.say(t(msg),.8,'bad');moving=null;
  if(lives<=0){finish(false);return;}const target=(at?at.row:0)-2,list=holds.filter(h=>h.on&&h.row<=Math.max(0,target)+1&&h.row>=Math.max(0,target)-2&&h.type!=='crack');const h=list.sort((a,b)=>Math.abs(a.g.position.x-pos.x)-Math.abs(b.g.position.x-pos.x))[0]||holds[0];fogY=Math.min(fogY,h.g.position.y-5);moving={from:pos.clone(),to:stand(h),h,k:0,fell:true};}
 function finish(ok){if(done)return;done=true;const k=(best+1)/rows;if(ok){c.bonus(200+lives*80,pos,t('summit'));c.say(t('summit'),1.6,'good');for(let i=0;i<4;i++)c.burst(v.set((i-1.5)*2,top+2,1),18,undefined,7,.18);}c.end(ok?(lives===3?3:2):k>.65?1:0);}
 input.handlers={down(n){ray.setFromCamera(n,camera);let b=null,bd=.75;for(const h of holds)if(h.on&&Math.abs(h.g.position.y-pos.y)<7){const d=ray.ray.distanceToPoint(h.g.position)+(can(h)?0:.4);if(d<bd){bd=d;b=h;}}if(b)grab(b);},
  key(code,dir){const list=holds.filter(can);if(!list.length)return;const d=dir||[0,1];const x=at?at.g.position.x:pos.x,y=at?at.g.position.y:.4;let b,bv=-1e9;for(const h of list){const dx=h.g.position.x-x,dy=h.g.position.y-y,l=Math.hypot(dx,dy)||1,s=(dx*d[0]+dy*d[1])/l+(dy>0?.25:0);if(s>bv){bv=s;b=h;}}if(b&&bv>.2)grab(b);}};
 function cam(dt,snap){const y=pos.y+2.4;v.set(pos.x*.35,y+.7,camera.aspect<.8?11:9.5);if(snap)camera.position.copy(v);else camera.position.lerp(v,1-Math.exp(-5*dt));camera.lookAt(camera.position.x*.8,camera.position.y+.6,0);c.view(52,42);}
 function pose(dt){const k=moving?Math.sin(moving.k*Math.PI):0;p.arms.forEach((a,i)=>{a.rotation.x=damp(a.rotation.x,at||moving?-2.75-(i===side2?k*.4:0):0,14,dt);a.rotation.z=(i?1:-1)*(.14+(i===side2?0:.12));});p.feet.forEach((f,i)=>{f.position.y=.12+(i===side2?.26*k+.08:.02);f.position.z=.05;});}
 cam(0,true);
 return {idle(dt){cam(dt,true);},resize(){cam(0,true);},after(dt){if(done&&best>=rows-1&&lives>0){pos.lerp(v.set(0,top+.8,-.4),1-Math.exp(-5*dt));p.avatar.rotation.y=damp(p.avatar.rotation.y,0,5,dt);p.arms.forEach(a=>a.rotation.x=-2.8);}cam(dt);cloth.rotation.y=Math.sin(performance.now()/200)*.2;},
  update(dt){
   shield-=dt;p.avatar.visible=shield<=0||Math.sin(c.time*30)>-.3;
   if(moving){moving.k=Math.min(1,moving.k+dt/(moving.fell?.4:.2));const e=1-(1-moving.k)**2;pos.lerpVectors(moving.from,moving.to,e);pos.z+=Math.sin(moving.k*Math.PI)*.25;if(moving.k>=1){at=moving.h;moving=null;at.touched=c.time;if(at.row>=rows-1)finish(true);}}
   if(at&&!moving&&!done){if(at.type==='crack'){at.life-=dt/(1.35-hard*.45);at.g.position.x+=Math.sin(c.time*60)*.008;if(at.life<=0){at.on=false;at.vy=0;slip('slip');}}else if(at.type==='ice'){pos.y-=dt*.35;if(c.time-at.touched>1.5-hard*.4){slip('slip');}}}
   for(const h of holds)if(!h.on&&h.g.visible){h.vy=(h.vy||0)-12*dt;h.g.position.y+=h.vy*dt;h.g.rotation.z+=dt*5;if(h.g.position.y<fogY-2)h.g.visible=false;}
   // falling rocks announce their column first
   rockT-=dt;if(rockT<0&&level>1){rockT=4.6-hard*2.4+rnd()*2;const m=mesh(new THREE.IcosahedronGeometry(.5,0),0x6b5a4a,clamp(pos.x+(rnd()<.6?0:(rnd()*2-1)*3),-4.4,4.4),pos.y+13,.55,1,1,1,scene,{flatShading:true});const w=mesh('cone',0xff4d3d,m.position.x,pos.y+6,.6,.28,.5,.28,scene,{emissive:0x991100});w.rotation.x=Math.PI;rocks.push({m,w,wait:1.05,vy:0});c.say(t('rock'),.8,'bad');c.sound.tick();}
   for(const r of [...rocks]){if(r.wait>0){r.wait-=dt;r.w.position.y=pos.y+5.6;r.w.visible=Math.sin(c.time*22)>-.2;r.m.position.y=pos.y+13;continue;}r.w.visible=false;r.vy-=13*dt;r.m.position.y+=r.vy*dt;r.m.rotation.x+=dt*6;if(Math.abs(r.m.position.x-pos.x)<.72&&Math.abs(r.m.position.y-(pos.y+1))<1.1&&!r.hit){r.hit=true;c.burst(r.m.position,14,[0x6b5a4a,0xc9a86a],5,.2);slip('slip');}if(r.m.position.y<fogY-3){r.m.removeFromParent();r.w.removeFromParent();rocks.splice(rocks.indexOf(r),1);if(!r.hit)c.bonus(15,pos);}}
   fogY+=dt*(.62+hard*.78);fogY=Math.max(fogY,pos.y-9);fog.position.y=fogY;fog.position.x=Math.sin(c.time)*.4;fog.children.forEach((q,i)=>{if(q!==fogB)q.position.y=-(i>12?1.2:.1)+Math.sin(c.time*1.4+i)*.18;});
   if(fogY>pos.y+.7){shield=0;fogY-=5;slip('fog');}else if(fogY>pos.y-2&&!this.warn){this.warn=true;c.say(t('fog'),.9,'bad');}else if(fogY<pos.y-4)this.warn=false;
   const near=done||moving?[]:holds.filter(can);reachRings.forEach((r,i)=>{const h=near[i];if(h){r.position.copy(h.g.position);r.position.z=.15;r.scale.setScalar(.38+Math.sin(c.time*6+i)*.03);}else r.position.y=-20;});
   for(const h of holds)if(h.type==='gold'&&!h.got)h.g.rotation.y+=dt*2;cloth.rotation.y=Math.sin(c.time*5)*.2;
   pose(dt);cam(dt);c.info(t('height')+' '+num(Math.max(0,best+1))+'/'+num(rows)+' · '+t('lives')+' '+num(Math.max(0,lives)));
  },
  bot(){if(moving||done||c.time-last<.45)return {};const bad=rocks.map(r=>r.m.position.x);const l=holds.filter(h=>can(h)&&h.row>(at?at.row:-1)&&holds.some(q=>q.row===h.row+1&&Math.abs(q.g.position.x-h.g.position.x)<3||h.row===rows-1));const h=l.sort((a,b)=>(bad.some(x=>Math.abs(x-a.g.position.x)<.8)?1:0)-(bad.some(x=>Math.abs(x-b.g.position.x)<.8)?1:0)||(b.type==='gold')-(a.type==='gold')||a.row-b.row)[0];if(h)grab(h);return {};}
 };
};
