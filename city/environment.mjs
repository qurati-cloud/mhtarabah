import * as THREE from '../runner/vendor/three.module.min.js';
import {weatherAt,qualityStep} from './environment-state.mjs?v=342-city';
export function bindEnvironment(scene,renderer,text,resize){
  const key='mh-city-environment-v1';
  let prefs={mode:'auto',sound:false};
  try{const p=JSON.parse(localStorage.getItem(key));if(['auto','low','high'].includes(p?.mode))prefs.mode=p.mode;prefs.sound=p?.sound===true;}catch{}
  let quality=1,seconds=0,frames=0,actual={kind:'clear',cover:0};
  const count=480,positions=new Float32Array(count*6);
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3).setUsage(THREE.DynamicDrawUsage));
  const rain=new THREE.LineSegments(geometry,new THREE.LineBasicMaterial({color:0xbcd6e2,transparent:true,opacity:.55,depthWrite:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
  const random=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);};
  const cloud=new THREE.Group();scene.add(cloud);
  const mat=new THREE.MeshBasicMaterial({color:0xadbcc9,transparent:true,opacity:.35,depthWrite:false});
  const sphere=new THREE.SphereGeometry(1,10,7);
  for(let i=0;i<12;i++){const m=new THREE.Mesh(sphere,mat);m.position.set((i%4)*17-26,25+random(i,1)*4,Math.floor(i/4)*20-24);m.scale.set(7+random(i,2)*5,1.6,4);cloud.add(m);}
  cloud.visible=false;
  let ctx=null,gain=null,source=null,filter=null;
  function save(){try{localStorage.setItem(key,JSON.stringify(prefs));}catch{}}
  function activateAudio(){
    if(!prefs.sound)return;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      if(!ctx){ctx=new Audio();const len=ctx.sampleRate*3,buffer=ctx.createBuffer(1,len,ctx.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<len;i++)data[i]=Math.random()*2-1;source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=500;gain=ctx.createGain();gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);source.start();}
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
    }catch{}
  }
  function setSound(value){prefs.sound=Boolean(value);save();if(prefs.sound)activateAudio();else if(gain)gain.gain.setTargetAtTime(0,ctx.currentTime,.15);}
  function setQuality(next){if(quality===next)return;quality=next;renderer.setPixelRatio(Math.min(devicePixelRatio,[.8,1.15,1.65][quality]));resize();}
  function setMode(mode){if(!['auto','low','high'].includes(mode))return;prefs.mode=mode;save();if(mode!=='auto')setQuality(mode==='low'?0:2);}
  document.addEventListener('pointerdown',()=>{if(prefs.sound&&(!ctx||ctx.state==='suspended'))activateAudio();},{passive:true});
  if(prefs.mode!=='auto')setQuality(prefs.mode==='low'?0:2);else renderer.setPixelRatio(Math.min(devicePixelRatio,1.15));
  function sample(day,minute){const raw=Number(text('weatherPeriod'));const period=Number.isFinite(raw)&&raw>=60&&raw<=720?raw:180;actual=String(text('weatherEnabled'))==='0'?{kind:'clear',cover:0}:weatherAt(day,minute,period);return actual;}
  function update(dt,wallDt,time,position,indoors,quiet){
    if(!document.hidden&&wallDt>0&&wallDt<1){seconds+=wallDt;frames++;if(seconds>=5){const next=qualityStep(quality,frames/seconds,prefs.mode);setQuality(next);seconds=0;frames=0;}}
    const cover=actual.cover,raining=actual.kind==='rain';
    cloud.visible=cover>.1&&quality>0&&!indoors;cloud.position.set(position.x+Math.sin(time*.025)*9,0,position.z);mat.opacity=cover*.48;
    rain.visible=raining&&cover>.2&&!indoors;
    if(rain.visible){const n=[90,240,480][quality];geometry.setDrawRange(0,n*2);for(let i=0;i<n;i++){const x=position.x+(random(i,3)-.5)*25,z=position.z+(random(i,4)-.5)*25,y=((random(i,5)*16-time*12)%16+16)%16;const j=i*6;positions[j]=x;positions[j+1]=y;positions[j+2]=z;positions[j+3]=x-.13;positions[j+4]=y+.63;positions[j+5]=z-.05;}geometry.attributes.position.needsUpdate=true;}
    if(gain&&ctx){const raw=Number(text('ambientVolume')),volume=Number.isFinite(raw)?Math.max(0,Math.min(1,raw/100)):.25;const target=prefs.sound&&!quiet&&!document.hidden?volume*(raining?.16:.045)*(indoors?.2:1):0;gain.gain.setTargetAtTime(target,ctx.currentTime,.2);filter.frequency.setTargetAtTime(raining?1800:300,ctx.currentTime,.2);}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&gain)gain.gain.setTargetAtTime(0,ctx.currentTime,.08);});
  return {sample,update,setSound,setMode,get prefs(){return {...prefs};},get quality(){return quality;},get weather(){return actual;}};
}
