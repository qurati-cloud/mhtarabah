import {shopState,openShop,outfit,creditRound,queueRound,pendingStarCount,vehicle,vehicleColor,availableTools,consumeTool,toolDuration,outfitStyle,shoeColor,shoeStyle} from './shop.js';
import { progress, updateProgress } from '../auth/progress.js';
import { connect, connectRunnerGuest } from '../auth/firebase.js';
import { makeRun, move, runningSpeed, step } from './simulation.js';

import { createCanvasWorld } from './fallback.js';

const el = id => document.getElementById(id);
const track = el('track');
const modes = [...document.querySelectorAll('[data-mode]')];
const avatars = [...document.querySelectorAll('[data-avatar]')];
const number = new Intl.NumberFormat('ar', {maximumFractionDigits: 0});
const recordKey = 'mh_runner_record_v1';
const blank = {distance: 0, stars: 0};
let mode = 'solo';
let avatar = 'mohammad';
let state = 'menu';
let run, graphics,roundId;
const phraseSource = el('runner-road-phrases');
const readPhrases = () => [...phraseSource.children].map(entry=>entry.textContent.trim()).filter(Boolean);
new MutationObserver(()=>{
  if (run) run.roadPhrases = readPhrases();
}).observe(phraseSource,{subtree:true,childList:true,characterData:true});
let walletSaving=Promise.resolve(),walletError=false,walletErrorDetail='';
let lastWallet=0;
let last = 0, lastSave = 0, saving = Promise.resolve();
let records = {};
const globalRecords = {};
let leaderboard;
try { records = JSON.parse(progress.getItem(recordKey) || '{}') || {}; } catch {}
const saved = {};
const isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
const selection = () => mode === 'solo' ? [avatar] : ['mohammad','habiba'];

function syncMenu() {
  modes.forEach(button => button.setAttribute('aria-pressed', button.dataset.mode === mode));
  avatars.forEach(button => {
    button.setAttribute('aria-pressed', mode === 'duo' || button.dataset.avatar === avatar);
    button.disabled = mode === 'duo';
  });
  el('soloHelp').hidden = mode !== 'solo';
  el('duoHelp').hidden = mode !== 'duo';
  showBest();
  if (graphics && state !== 'menu') {
    run = makeRun(selection());
  run.players.forEach(p=>{p.outfit=outfit(p.avatar);p.outfitStyle=outfitStyle(p.avatar);p.shoeColor=shoeColor(p.avatar);p.shoeStyle=shoeStyle(p.avatar);p.vehicle=vehicle(p.avatar);p.vehicleColor=vehicleColor(p.avatar)});
  run.roadPhrases = readPhrases();
    graphics.reset(run);
    graphics.draw(run, 0);
  }
}

function showBest() {
  el('walletBalance').textContent = number.format(shopState().balance);
  const best = records[mode] || blank;
  el('bestDistance').textContent = number.format(best.distance);
  el('bestStars').textContent = number.format(best.stars);
  const global = globalRecords[mode];
  el('worldDistance').textContent = global ? number.format(global.distance) : '—';
  el('worldStars').textContent = global ? number.format(global.stars) : '—';
}

function scores() {
  return {distance: Math.floor(Math.max(...run.players.map(player => player.distance))),
    stars: run.players.reduce((total, player) => total + player.stars, 0)};
}
function maximum(a = blank, b = blank) {
  return {distance: Math.max(a.distance, b.distance), stars: Math.max(a.stars, b.stars)};
}
async function publishGlobal(currentMode, score) {
  const connection = leaderboard;
  if (!connection) return;
  const known = globalRecords[currentMode];
  if (known && known.distance >= score.distance && known.stars >= score.stars) return;
  if (!score.distance && !score.stars) return;
  const {data, db} = connection.auth.currentUser?.emailVerified
    ? connection : await connectRunnerGuest();
  await data.runTransaction(db, async transaction => {
    const ref = data.doc(db, 'runnerWorldRecords', currentMode);
    const current = (await transaction.get(ref)).data() || blank;
    const best = maximum(current, score);
    if (best.distance !== current.distance || best.stars !== current.stars) transaction.set(ref, best);
  });
}

connect().then(connection => {
  if (!connection) return;
  leaderboard = connection;
  const {data, db, auth, authApi} = connection;
  for (const category of ['solo','duo']) {
    data.onSnapshot(data.doc(db, 'runnerWorldRecords', category), snapshot => {
      if (!snapshot.metadata.fromCache || snapshot.exists()) {
        globalRecords[category] = snapshot.data() || blank;
        showBest();
      }
    }, error => console.warn('Runner leaderboard unavailable', error));
  }
  authApi.onAuthStateChanged(auth, user => {
    if (!user?.emailVerified) return;
    for (const category of ['solo','duo']) {
      if (records[category]) publishGlobal(category, records[category]).catch(error => console.warn(error));
    }
  });
}).catch(error => console.warn(error));

function saveRecord() {
  if (!run || state === 'menu') return;
  const currentMode = mode;
  const id=roundId,earned=scores().stars;if(id&&earned)queueRound(id,earned);if(id&&earned)walletSaving=walletSaving.then(()=>creditRound(id,earned)).then(()=>{walletError=false},e=>{walletError=true;walletErrorDetail=e?.code||e?.message||String(e);console.warn(e);});
  if(assisted)return;
  const next = maximum(records[currentMode], scores());
  records[currentMode] = next;
  saving = saving.then(async () => {
    const previous = saved[currentMode];
    if (previous && next.distance <= previous.distance && next.stars <= previous.stars) {
      await publishGlobal(currentMode, next).catch(error => console.warn(error));
      return;
    }
    if (!next.distance && !next.stars) return;
    try {
      const remote = await updateProgress(recordKey, current => {
        const entries = current || {};
        return {...entries, [currentMode]: maximum(entries[currentMode], next)};
      });
      const best = remote[currentMode];
      saved[currentMode] = best;
      records[currentMode] = maximum(records[currentMode], best);
      el('recordStatus').hidden = true;
      showBest();
      await publishGlobal(currentMode, best);
    } catch { el('recordStatus').hidden = false; }
  });
}

function paintHud() {
  const speedFactor = el('speedFactor');
  const speed = (runningSpeed(run.time)/runningSpeed(0)).toFixed(1)+'x';
  if (speedFactor.textContent !== speed) speedFactor.textContent = speed;
  run.players.forEach((player, index) => {
    const id = index + 1;
    el('p' + id + 'Distance').textContent = number.format(Math.floor(player.distance));
    el('p' + id + 'Stars').textContent = number.format(player.stars);
    el('p' + id + 'Out').hidden = !player.out;
    const powers = el('p' + id + 'Powers');
    powers.hidden = player.out || ![...powers.children].some(badge=>player[badge.dataset.power]);
    for (const badge of powers.children) {
      const remaining = player[badge.dataset.power];
      badge.hidden = !remaining;
      const count = badge.querySelector('b');
      if (count && remaining) {
        const seconds = number.format(Math.ceil(remaining)) + (badge.dataset.power === 'combo' ? ' / 10' : '');
        if (count.textContent !== seconds) count.textContent = seconds;
      }
    }
  });
}
let toolBusy=false, assisted=false;
const toolBar=document.createElement('div');toolBar.style.cssText='display:flex;gap:5px;flex-wrap:wrap;justify-content:center';el('hud').append(toolBar);
function renderTools(){toolBar.replaceChildren();toolBar.hidden=mode!=='solo'||state!=='playing';if(toolBar.hidden)return;for(const t of availableTools(avatar)){if(!t.count)continue;const b=document.createElement('button');b.textContent=t.name+' ('+t.count+')';b.onclick=async()=>{if(toolBusy||state!=='playing'||mode!=='solo')return;const current=run,p=current.players[0];if(p.out||p[t.id]>0)return;toolBusy=true;assisted=true;try{await consumeTool(avatar,t.id);if(run===current&&!p.out)p[t.id]=toolDuration(t.id);}catch(e){alert(e.message)}finally{toolBusy=false;renderTools()}};toolBar.append(b)}}
async function begin() {
  if(toolBusy||initializing)return;
  if(!await initGraphics())return;assisted=false;roundId=crypto.randomUUID();
  if (!graphics) return;
  run = makeRun(selection());
  run.players.forEach(p=>{p.outfit=outfit(p.avatar);p.outfitStyle=outfitStyle(p.avatar);p.shoeColor=shoeColor(p.avatar);p.shoeStyle=shoeStyle(p.avatar);p.vehicle=vehicle(p.avatar);p.vehicleColor=vehicleColor(p.avatar)});
  run.roadPhrases = readPhrases();
  graphics.reset(run);
  lastSave = 0;
  lastWallet=0;
  last = 0;
  state = 'playing';
  el('menu').hidden = true;
  el('overlay').hidden = true;
  el('hud').hidden = false;
  el('p1Portrait').classList.toggle('habiba', run.players[0].avatar === 'habiba');
  el('p2Hud').hidden = mode !== 'duo';
  el('pad2').hidden = mode !== 'duo';
  el('touchControls').hidden = !isTouch;
  paintHud();renderTools();
  if (isTouch) track.scrollIntoView({block:'nearest'});
  el('pause').focus({preventScroll: true});
}
function overlay(finished) {
  state = finished ? 'finished' : 'paused';renderTools();
  saveRecord();
  el('overlay').hidden = false;
  el('touchControls').hidden = true;
  el('pausedTitle').hidden = finished;
  el('endTitle').hidden = !finished;
  el('resume').hidden = finished;
  el('again').hidden = !finished;
  el('result').hidden = !finished;
  if (finished) {
    const total = scores();
    el('result').textContent = number.format(total.distance) + ' · ★ ' + number.format(total.stars);
  }
  (finished ? el('again') : el('resume')).focus({preventScroll: true});
}

el('shop').onclick=async()=>{await walletSaving;if(walletError)alert('تعذّر حفظ بعض النجوم. تحقق من الاتصال. '+walletErrorDetail);openShop(avatar,syncMenu);};
el('start').onclick = el('again').onclick = begin;
el('pause').onclick = () => { if (state === 'playing') overlay(false); };
el('resume').onclick = () => {
  state = 'playing';renderTools();
  last = 0;
  el('overlay').hidden = true;
  el('touchControls').hidden = !isTouch;
  el('pause').focus({preventScroll: true});
};
el('change').onclick = () => {
  saveRecord();
  if(toolBusy)return;state = 'menu';renderTools();
  el('overlay').hidden = el('hud').hidden = el('touchControls').hidden = true;
  el('menu').hidden = false;
  syncMenu();
  el('start').focus({preventScroll: true});
};
modes.forEach(button => button.onclick = () => { mode = button.dataset.mode; syncMenu(); });
avatars.forEach(button => button.onclick = () => { avatar = button.dataset.avatar; syncMenu(); });

const arrows = {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'down'};
const wasd = {KeyA:'left',KeyD:'right',KeyW:'jump',KeyS:'down'};
window.addEventListener('keydown', event => {
  if (document.querySelector('dialog[open]') || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
  if (event.code === 'Escape' && state === 'paused') { el('resume').click(); return; }
  if (state !== 'playing') return;
  if (event.code === 'Escape' || event.code === 'KeyP') { overlay(false); return; }
  const command = arrows[event.code] || wasd[event.code] || (event.code === 'Space' ? 'jump' : '');
  if (!command) return;
  event.preventDefault();
  if (event.repeat && command!=='left' && command!=='right') return;
  if(event.repeat && event.timeStamp-(run.lastRepeat||0)<160)return;
  if(event.repeat)run.lastRepeat=event.timeStamp;
  const player = mode === 'duo' && arrows[event.code] ? 1 : 0;
  move(run.players[player], command);
});
for (const [index, id] of ['pad1','pad2'].entries()) {
  const pad = el(id);
  pad.addEventListener('pointerdown', event => {
    const button = event.target.closest('[data-command]');
    if (state !== 'playing' || !button) return;
    event.preventDefault();
    move(run.players[index], button.dataset.command);
  });
  pad.addEventListener('click', event => {
    const button = event.target.closest('[data-command]');
    if (state === 'playing' && event.detail === 0 && !event.pointerType && button) move(run.players[index], button.dataset.command);
  });
}
let swipe;
for (const canvas of [el('world'),el('worldFallback')]) {
canvas.addEventListener('pointerdown', event => {
  if (state !== 'playing' || mode !== 'solo') return;
  swipe = {id: event.pointerId, x: event.clientX, y: event.clientY};
  event.currentTarget.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (!swipe || swipe.used || event.pointerId !== swipe.id) return;
  const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
  if (Math.max(Math.abs(dx),Math.abs(dy)) < 24) return;
  if (state === 'playing') move(run.players[0], Math.abs(dx) > Math.abs(dy)
    ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'jump' : 'down'));
  swipe.used = true;
});
for (const type of ['pointerup','pointercancel','lostpointercapture']) {
  canvas.addEventListener(type, () => { swipe = undefined; });
}
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'playing') overlay(false);
});
function frame(time) {
  if (state === 'playing') {
    let delta = last ? Math.min(0.05, (time - last) / 1000) : 0;
    last = time;
    while (delta > 0) {
      const dt = Math.min(delta, 1/90);
      step(run, dt);
      delta -= dt;
    }
    try{graphics.draw(run, run.time);if(!gpuFailed&&run.time>8)markGpu(false);}catch(e){console.warn(e);try{switchToFallback();graphics.draw(run,run.time);}catch(err){console.warn(err);overlay(false);}}
    paintHud();
    if(roundId&&scores().stars>0&&scores().stars!==run.queuedStars){run.queuedStars=scores().stars;queueRound(roundId,run.queuedStars);}
    if(run.time-lastWallet>=5){lastWallet=run.time;const id=roundId,earned=scores().stars;if(id&&earned)queueRound(id,earned);if(id&&earned)walletSaving=walletSaving.then(()=>creditRound(id,earned)).then(()=>{walletError=false},e=>{walletError=true;walletErrorDetail=e?.code||e?.message||String(e);console.warn(e);});}
    if (run.players.every(player => player.out)) overlay(true);
    else if (run.time - lastSave > 20) {
      lastSave = run.time;
      saveRecord();
    }
  }
  requestAnimationFrame(frame);
}
let initializing=false;
const gpuMarker='mh-runner-gpu-hd-starting-v2';
let gpuFailed=false;markGpu(false);
function markGpu(value){try{if(value)localStorage.setItem(gpuMarker,'1');else localStorage.removeItem(gpuMarker)}catch{}}
function switchToFallback(){const canvas=el('world');canvas.hidden=true;const fallback=el('worldFallback');fallback.hidden=false;graphics=createCanvasWorld(fallback);graphics.resize();if(run)graphics.reset(run);gpuFailed=true;markGpu(false);}
el('world').addEventListener('webglcontextlost',e=>{e.preventDefault();try{switchToFallback()}catch(err){console.warn(err);}});
async function initGraphics(){
 if(graphics)return true;
 if(initializing)return false;
 initializing=true;
 try {
 const canvas=el('world');let context;
 if(!gpuFailed&&!new URLSearchParams(location.search).has('safe'))try{markGpu(true);context=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});}catch{}
 if(context)try{const {createWorld}=await import('./world.js');graphics=createWorld(canvas,context);}catch(e){console.warn(e);}
 if(!graphics){switchToFallback();}
 graphics.resize();
 new ResizeObserver(()=>{if(graphics&&run&&state==='playing'){graphics.resize();}}).observe(track);
 return true;
 }catch(e){console.warn(e);el('graphicsError').hidden=false;return false;}finally{initializing=false;}
}
syncMenu();
const refreshWalletBalance=()=>{const pending=pendingStarCount();el('walletBalance').textContent=number.format(shopState().balance)+(pending?' (+ '+number.format(pending)+' …)':'');el('walletBalance').title=walletErrorDetail;};
window.addEventListener('mh-runner-wallet-updated',refreshWalletBalance);
setInterval(refreshWalletBalance,1000);
requestAnimationFrame(frame);
