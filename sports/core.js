import * as THREE from '../runner/vendor/three.module.min.js';
import {mountCityCharacter} from '../city/character.mjs';
import {t,num} from './texts.js';
import {multiplier,hardness,random,OUTFITS} from './model.js';
export {THREE};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,damp=(a,b,r,dt)=>lerp(a,b,1-Math.exp(-r*dt));
const el=(tag,cls,parent,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;parent?.append(e);return e;};
export const THEMES=[
 {sky:0x9fdcff,fog:0xc9ecfa,ground:0x77b861,leaf:0x3f8f55,sun:0xfff0cc,amb:0x7d9a6c},
 {sky:0xffc78a,fog:0xffdcb4,ground:0xb9a35c,leaf:0x9a7a35,sun:0xffc27a,amb:0x9a7250},
 {sky:0x8fb8f2,fog:0xdce9fb,ground:0xdde8f0,leaf:0x5d8f86,sun:0xffffff,amb:0x9fb1c4},
 {sky:0xf5b7a0,fog:0xf7d8c8,ground:0xd9b37a,leaf:0x6f9a50,sun:0xffd2a0,amb:0xa58460},
 {sky:0x1f3163,fog:0x33487d,ground:0x3f6f5e,leaf:0x2f6d5c,sun:0xbfd2ff,amb:0x56679a}
];

// Short non-musical effects only.
function makeSound(){
 let ac,muted=false,noise;
 const start=()=>{try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();}catch{}};
 function hiss(len,freq,vol,type='bandpass',end=freq){
  if(!ac||muted)return;
  if(!noise){noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime;
  s.buffer=noise;f.type=type;f.frequency.setValueAtTime(freq,n);f.frequency.exponentialRampToValueAtTime(Math.max(30,end),n+len);
  g.gain.setValueAtTime(vol,n);g.gain.exponentialRampToValueAtTime(.001,n+len);
  s.connect(f).connect(g).connect(ac.destination);s.start(n,Math.random());s.stop(n+len);
 }
 function blip(a,b,len,vol,type='sine'){
  if(!ac||muted)return;
  const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=type;
  o.frequency.setValueAtTime(a,n);o.frequency.exponentialRampToValueAtTime(b,n+len);
  g.gain.setValueAtTime(vol,n);g.gain.exponentialRampToValueAtTime(.001,n+len);
  o.connect(g).connect(ac.destination);o.start(n);o.stop(n+len);
 }
 return {start,get muted(){return muted;},set muted(v){muted=v;},
  hit(p=1){blip(190*p,60,.13,.35);hiss(.06,1800,.25);},coin(){blip(900,1500,.09,.12);},
  good(){hiss(.35,900,.12,'bandpass',2600);blip(500,900,.12,.1);},bad(){blip(170,70,.28,.22,'triangle');},
  cheer(){hiss(1.6,1100,.32,'bandpass',750);},whoosh(){hiss(.3,500,.3,'bandpass',2400);},
  whistle(){blip(2300,2150,.32,.09,'square');},tick(){blip(700,650,.06,.12);},splash(){hiss(.28,2400,.22,'lowpass',400);},thud(){blip(110,40,.2,.4);}};
}

export function createSession({canvas,stage,ui,id,level,save,settings,onEnd,onExit}){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 let ratio=Math.min(devicePixelRatio||1,1.75);renderer.setPixelRatio(ratio);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.1,900);
 const themeIndex=Math.floor((level-1)/3)%THEMES.length,theme=THEMES[themeIndex];
 scene.background=new THREE.Color(theme.sky);scene.fog=new THREE.Fog(theme.fog,60,320);
 scene.add(new THREE.HemisphereLight(0xffffff,theme.amb,2.1));
 const sun=new THREE.DirectionalLight(theme.sun,2.3);sun.position.set(-30,60,35);scene.add(sun);
 const sound=makeSound();sound.muted=save.mute;sound.start();
 const mats=new Map(),disposers=[];
 const mat=(color,opt)=>{const k=color+JSON.stringify(opt||0);if(!mats.has(k))mats.set(k,new THREE.MeshStandardMaterial({color,roughness:.75,...opt}));return mats.get(k);};
 const G={box:new THREE.BoxGeometry(1,1,1),ball:new THREE.SphereGeometry(1,20,14),cyl:new THREE.CylinderGeometry(1,1,1,16),cone:new THREE.ConeGeometry(1,1,9),disc:new THREE.CircleGeometry(1,28),ring:new THREE.TorusGeometry(1,.09,8,30)};
 function mesh(geo,color,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,parent=scene,opt){
  const m=new THREE.Mesh(typeof geo==='string'?G[geo]:geo,color?.isMaterial?color:mat(color,opt));m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;
 }
 const shadowMat=new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.24,depthWrite:false});
 function shadow(r=.45){const m=new THREE.Mesh(G.disc,shadowMat);m.rotation.x=-Math.PI/2;m.scale.setScalar(r);m.position.y=.03;m.renderOrder=1;scene.add(m);return m;}
 function instances(geo,color,list,opt){
  const im=new THREE.InstancedMesh(typeof geo==='string'?G[geo]:geo,mat(color,opt),Math.max(1,list.length)),o=new THREE.Object3D();
  list.forEach(([x,y,z,sx=1,sy=sx,sz=sx,ry=0],i)=>{o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry;o.updateMatrix();im.setMatrixAt(i,o.matrix);});
  im.count=list.length;im.frustumCulled=false;scene.add(im);return im;
 }
 function trees(spots,snow=false){
  instances('cyl',0x7a5637,spots.map(([x,y,z,s=1])=>[x,y+.8*s,z,.22*s,1.6*s,.22*s]));
  instances('cone',theme.leaf,spots.map(([x,y,z,s=1])=>[x,y+2.6*s,z,1.5*s,2.8*s,1.5*s]));
  instances('cone',snow?0xffffff:new THREE.Color(theme.leaf).offsetHSL(0,0,.07).getHex(),spots.map(([x,y,z,s=1])=>[x,y+3.9*s,z,1.05*s,2.1*s,1.05*s]));
 }
 // Stands are empty coloured seats and flags: no spectators are drawn.
 function stand(x,z,len,ry){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
  for(let r=0;r<4;r++)mesh('box',[0xd95d5d,0xf2b84b,0x4aa3c7,0x65b57a][r],0,.6+r*.8,-r*1.3,len,1.2+r*.1,1.3,g);
  for(let i=0;i<5;i++){const fx=(i-2)*len/5;mesh('cyl',0xe8e8e8,fx,5.4,-5,.06,5,.06,g);mesh('box',[0xffd166,0xef6f6c,0x6cc6ef][i%3],fx+.8,7.3,-5,1.6,1,.05,g);}
 }
 const outfit=OUTFITS.find(o=>o.id===save.outfit),people=[];
 function person(cloth,name=save.who){
  const c=mountCityCharacter(scene,name,cloth?{cloth,shoes:'#33414a'}:(outfit?.cloth?{cloth:outfit.cloth}:null));
  c.phase=Math.random()*6;people.push(c);
  c.run=(dt,speed)=>{ // speed 0..1
   c.phase+=dt*(5+speed*9);const s=Math.sin(c.phase),a=clamp(speed,0,1);
   c.feet.forEach((f,i)=>{const k=i?s:-s;f.position.z=k*.3*a;f.position.y=.12+Math.max(0,Math.cos(c.phase)*(i?1:-1))*.16*a;f.rotation.x=-k*.5*a;});
   if(!c.busy)c.arms.forEach((r,i)=>{r.rotation.x=(i?-s:s)*1.05*a;});
   c.avatar.position.y=(c.baseY||0)+Math.abs(s)*.06*a;
  };
  return c;
 }
 const rivals=['#c8453c','#2f8f5b','#d08a27','#6b4fa3','#2b8aa8','#8a5a3a'];
 // Particles
 const bits=[],bitMesh=new THREE.InstancedMesh(G.box,new THREE.MeshBasicMaterial(),140),bo=new THREE.Object3D(),bc=new THREE.Color();
 bitMesh.frustumCulled=false;scene.add(bitMesh);let bi=0;
 for(let i=0;i<140;i++){bits.push({life:0,p:new THREE.Vector3(),v:new THREE.Vector3(),s:.1});bitMesh.setColorAt(i,bc.set(0xffffff));}
 function burst(p,n=16,colors=[0xffd34e,0xff7a59,0x5ed0ff,0x7ee081],speed=5,size=.13){
  for(let i=0;i<n;i++){const b=bits[bi];b.life=.6+Math.random()*.5;b.p.copy(p);b.v.set((Math.random()-.5)*speed,Math.random()*speed*.9+1,(Math.random()-.5)*speed);b.s=size*(.6+Math.random());bitMesh.setColorAt(bi,bc.set(colors[i%colors.length]));bi=(bi+1)%140;}
  bitMesh.instanceColor.needsUpdate=true;
 }
 // HUD
 ui.replaceChildren();
 const top=el('div','sp-top',ui),scoreBox=el('b','sp-score',el('span','sp-chip',top)),comboBox=el('span','sp-chip sp-combo',top),info=el('span','sp-chip sp-info',top);
 const bar=el('span','sp-tools',top),pauseB=el('button','sp-tool',bar,'❚❚'),muteB=el('button','sp-tool',bar,save.mute?'🔇':'🔊');
 pauseB.type=muteB.type='button';pauseB.setAttribute('aria-label',t('paused'));muteB.setAttribute('aria-label','🔊');
 const banner=el('div','sp-banner',ui),pops=el('div','sp-pops',ui),meters=el('div','sp-meters',ui),pads=el('div','sp-pads',ui),leftPads=el('div','sp-left',ui),knob=el('div','sp-stick',ui);el('i','',knob);
 banner.setAttribute('role','status');
 let bannerTimer=0;
 const say=(text,time=1.1,cls='')=>{banner.textContent=text;banner.className='sp-banner show '+cls;bannerTimer=time;};
 const v=new THREE.Vector3();
 function pop(text,pos,cls=''){
  const s=el('span',cls,pops,text);v.copy(pos||new THREE.Vector3());
  if(pos){v.project(camera);s.style.left=clamp((v.x+1)*50,8,92)+'%';s.style.top=clamp((1-v.y)*50,12,80)+'%';}else{s.style.left='50%';s.style.top='38%';}
  setTimeout(()=>s.remove(),900);while(pops.children.length>7)pops.firstChild.remove();
 }
 const touch=matchMedia('(pointer:coarse)').matches;
 const restStick=()=>{if(input.stick&&touch){knob.style.cssText='display:block';knob.classList.add('rest');}else knob.style.display='none';knob.firstChild.style.transform='';};
 const input={x:0,y:0,down:false,px:0,py:0,keys:new Set(),handlers:{},stick:true};
 let pid=null,ox=0,oy=0,sx=0,sy=0;
 const norm=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2,cx:e.clientX-r.left,cy:e.clientY-r.top,t:performance.now()};};
 const live=()=>state==='play'||state==='count';
 canvas.onpointerdown=e=>{sound.start();if(pid!==null||!live())return;pid=e.pointerId;try{canvas.setPointerCapture(pid);}catch{}const n=norm(e);const k0=input.stick&&touch?knob.getBoundingClientRect():null,c0=canvas.getBoundingClientRect(),kx=k0?k0.left-c0.left+k0.width/2:0,ky=k0?k0.top-c0.top+k0.height/2:0,near=k0&&Math.hypot(n.cx-kx,n.cy-ky)<95;ox=near?kx:n.cx;oy=near?ky:n.cy;sx=sy=0;input.down=true;input.px=n.x;input.py=n.y;
  if(input.stick){knob.classList.remove('rest');knob.style.cssText=`display:block;left:${ox}px;top:${oy}px`;knob.firstChild.style.transform='';if(near)canvas.onpointermove(e);}if(state==='play')input.handlers.down?.(n);};
 canvas.onpointermove=e=>{if(e.pointerId!==pid&&!(pid===null&&e.pointerType==='mouse'))return;const n=norm(e);input.handlers.move?.({...n,dx:n.x-input.px,dy:n.y-input.py,held:pid!==null});input.px=n.x;input.py=n.y;
  if(pid===null)return;let dx=n.cx-ox,dy=n.cy-oy;const d=Math.hypot(dx,dy),R=52;if(d>R){ox+=dx*(1-R/d);oy+=dy*(1-R/d);dx*=R/d;dy*=R/d;}sx=dx/R;sy=-dy/R;if(input.stick){knob.style.left=ox+'px';knob.style.top=oy+'px';knob.firstChild.style.transform=`translate(${dx}px,${dy}px)`;}};
 const up=e=>{if(e.pointerId!==pid)return;pid=null;input.down=false;sx=sy=0;restStick();if(state==='play')input.handlers.up?.(norm(e));else input.handlers.cancel?.();};
 canvas.onpointerup=up;canvas.onpointercancel=e=>{if(e.pointerId===pid){pid=null;input.down=false;sx=sy=0;restStick();input.handlers.cancel?.();}};
 const buttons={};
 function button(key,label,icon,keys,{press,release,cls='',left=false}={}){
  const b=el('button','sp-pad '+cls,left?leftPads:pads);b.type='button';el('span','',b,icon);const small=el('small','',b,label);const cap=keys?.includes('Space')?t('key_space'):keys?.includes('Enter')?t('key_enter'):/^Key/.test(keys?.[0]||'')?keys[0][3]:'';if(cap)el('kbd','',b,cap);
  const o={el:b,held:false,show(on){if(b.hidden===on)b.hidden=!on;if(!on)o.off();},label:x=>{if(small.textContent!==x)small.textContent=x;},on(){if(o.held||state!=='play')return;o.held=true;b.classList.add('on');press?.();},off(){if(!o.held)return;o.held=false;b.classList.remove('on');release?.();}};
  b.onpointerdown=e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId);}catch{}o.on();};b.onpointerup=b.onpointercancel=()=>o.off();b.oncontextmenu=e=>e.preventDefault();
  o.keys=keys;buttons[key]=o;return o;
 }
 function meter(label,color){const m=el('div','sp-meter',meters);const s=el('small','',m,label),i=el('i','',el('div','',m));i.style.background=color;return {set(k){i.style.width=clamp(k,0,1)*100+'%';m.classList.toggle('full',k>=1);},label:x=>s.textContent=x,el:m};}
 const DIR={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,1],KeyW:[0,1],ArrowDown:[0,-1],KeyS:[0,-1]};
 const kd=e=>{if(e.code==='Escape'){e.preventDefault();state==='pause'?resume():pause();return;}if(state==='pause'||state==='end')return;if(DIR[e.code]||['Space','Enter','NumpadEnter'].includes(e.code))e.preventDefault();input.keys.add(e.code);if(e.repeat)return;for(const b of Object.values(buttons))if(b.keys?.includes(e.code))b.on();if(state==='play')input.handlers.key?.(e.code,DIR[e.code]);};
 const ku=e=>{input.keys.delete(e.code);for(const b of Object.values(buttons))if(b.keys?.includes(e.code))b.off();};
 addEventListener('keydown',kd);addEventListener('keyup',ku);
 let state='count',count=3.2,score=0,combo=0,shown=0,time=0,shake=0,game,raf=0,last=0,ended=false,slow=0,frames=0;
 const ctx={THREE,scene,camera,renderer,theme,themeIndex,level,settings,hard:hardness(level,settings),rnd:random(level*7919+id.length*131+id.charCodeAt(0)),who:save.who,rivals,G,mat,mesh,shadow,instances,trees,stand,person,burst,say,pop,input,button,buttonOf:k=>buttons[k],meter,sound,t,num,
  info:x=>{if(info.textContent!==x)info.textContent=x;},duration:s=>Math.round(s*settings.time),
  get combo(){return combo;},get score(){return score;},get time(){return time;},
  add(points,pos,label){combo++;const m=multiplier(combo),p=Math.round(points*m);score+=p;pop((label?label+' ':'')+'+'+num(p),pos,m>1?'hot':'');if(m>multiplier(combo-1)){sound.good();}return p;},
  bonus(points,pos,label){score+=Math.round(points);pop((label?label+' ':'')+'+'+num(points),pos);},
  miss(){if(combo>2)pop('✕',null,'bad');combo=0;},shake:k=>{shake=Math.max(shake,k);},slowmo:s=>{slow=s;},
  view(vertical,horizontal){const a=camera.aspect;camera.fov=clamp(Math.max(vertical,2*Math.atan(Math.tan(horizontal*Math.PI/360)/a)*180/Math.PI),20,96);camera.updateProjectionMatrix();},
  dispose:f=>disposers.push(f),
  end(stars){if(ended)return;ended=true;state='end';sound[stars?'cheer':'bad']();for(const b of Object.values(buttons))b.off();setTimeout(()=>{if(!dead)onEnd({score:Math.round(score),stars:clamp(Math.round(stars),0,3)});},stars?1500:900);}
 };
 let dead=false;
 function resize(){const w=stage.clientWidth||innerWidth,h=stage.clientHeight||innerHeight;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();game?.resize?.();}
 addEventListener('resize',resize);
 const pauseBox=el('div','sp-pause',ui);pauseBox.hidden=true;el('h2','',pauseBox,t('paused'));
 const rb=el('button','sp-main',pauseBox,t('resume')),xb=el('button','',pauseBox,t('exit'));rb.type=xb.type='button';
 let before='play';
 function pause(){if(state!=='play'&&state!=='count')return;before=state;state='pause';pauseBox.hidden=false;input.keys.clear();for(const b of Object.values(buttons))b.off();}
 function resume(){if(state!=='pause')return;state=before;pauseBox.hidden=true;last=0;}
 pauseB.onclick=pause;rb.onclick=resume;xb.onclick=()=>onExit();
 muteB.onclick=()=>{sound.muted=!sound.muted;save.mute=sound.muted;muteB.textContent=sound.muted?'🔇':'🔊';session.onmute?.(sound.muted);};
 const hidden=()=>{if(document.hidden)pause();};document.addEventListener('visibilitychange',hidden);
 function step(dt){
  const k=input.keys;let ax=sx,ay=sy;
  if(k.has('ArrowLeft')||k.has('KeyA'))ax=-1;if(k.has('ArrowRight')||k.has('KeyD'))ax=1;if(k.has('ArrowUp')||k.has('KeyW'))ay=1;if(k.has('ArrowDown')||k.has('KeyS'))ay=-1;
  if(buttons.left?.held)ax=-1;if(buttons.right?.held)ax=1;
  input.x=ax;input.y=ay;
  if(state==='count'){const b=Math.ceil(count);count-=dt;const c=Math.ceil(count);if(count<=0){state='play';say(t('go'),.8);sound.whistle();game.start?.();}else if(c!==b||banner.textContent===''){say(num(Math.min(3,c)),1);sound.tick();}game.idle?.(dt);}
  else if(state==='play'){if(slow>0){slow-=dt;dt*=.35;}time+=dt;game.update(dt);}
  else if(state==='end')game.after?.(dt);
  for(let i=0;i<bits.length;i++){const b=bits[i];if(b.life>0){b.life-=dt;b.v.y-=9*dt;b.p.addScaledVector(b.v,dt);bo.position.copy(b.p);bo.rotation.set(b.life*7,b.life*5,0);bo.scale.setScalar(b.s*clamp(b.life*2,0,1));}else bo.scale.setScalar(0);bo.updateMatrix();bitMesh.setMatrixAt(i,bo.matrix);}
  bitMesh.instanceMatrix.needsUpdate=true;
  if(bannerTimer>0&&(bannerTimer-=dt)<=0)banner.className='sp-banner';
  shown=Math.abs(score-shown)<1?score:lerp(shown,score,.2);const st='★ '+num(shown);if(scoreBox.textContent!==st)scoreBox.textContent=st;
  const m=multiplier(combo),ct=combo>1?'×'+num(m)+' · '+t('combo')+' '+num(combo):'';if(comboBox.textContent!==ct){comboBox.textContent=ct;comboBox.dataset.m=m;}
 }
 function draw(){
  let q;if(shake>.001){q=camera.position.clone();camera.position.x+=(Math.random()-.5)*shake;camera.position.y+=(Math.random()-.5)*shake;shake*=.88;}
  renderer.render(scene,camera);if(q)camera.position.copy(q);
 }
 let slowFrames=0;
 function frame(now){
  raf=requestAnimationFrame(frame);if(!last){last=now;return;}
  const real=(now-last)/1000;last=now;
  if(state==='pause')return;
  step(Math.min(.045,real));draw();
  // Lower the resolution on phones that cannot keep up.
  if(++frames>40&&real<.3){slowFrames=real>.03?slowFrames+1:Math.max(0,slowFrames-1);if(slowFrames>45&&ratio>.8){ratio=Math.max(.8,ratio*.75);slowFrames=0;resize();}}
 }
 const session={ctx,get state(){return state;},step,draw,pause,resume,buttons,
  begin(create){document.activeElement?.blur?.();game=create(ctx);session.game=game;restStick();resize();say(t('ready'),1);raf=requestAnimationFrame(frame);},
  stopLoop(){cancelAnimationFrame(raf);},
  destroy(){dead=true;cancelAnimationFrame(raf);removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('resize',resize);document.removeEventListener('visibilitychange',hidden);
   canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=null;
   disposers.forEach(f=>f());people.forEach(p=>p.dispose());scene.traverse(o=>{o.geometry?.dispose?.();if(o.material)for(const m of [].concat(o.material)){m.map?.dispose?.();m.dispose?.();}});renderer.dispose();renderer.forceContextLoss?.();ui.replaceChildren();}
 };
 return session;
}
