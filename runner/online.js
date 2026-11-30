import {creditRound,queueRound,outfit,vehicle,vehicleColor,outfitStyle,shoeColor,shoeStyle} from './shop.js';
window.mhGameTextDefaults={"online1":"تحدي الفريق","online2":"تحدي المنافس","online3":"اجمعا النجوم وحققا رقمًا مشتركًا.","online4":"يفوز من يصمد مدة أطول.","online5":"اختر ملف الطفل أولًا لحفظ إحصاءات التجربة.","online6":"إحصاءات تجريبية على هذا الجهاز، غير معتمدة للتصنيف العام.","online7":"اختر منافسًا للعب.","online8":"بانتظار منافس...","online9":"غادر المنافس.","online10":"انقطع الاتصال أو توقفت اللعبة. ابدأ جولة جديدة.","online11":"انتهت الجولة بعد انقطاع المنافس، دون احتساب نتيجة.","online12":"فزت بالسباق!","online13":"فاز المنافس!","online14":"تعادل اللاعبان!","online15":"خرجت من السباق، بانتظار نتيجة المنافس.","online16":"السباق جارٍ","online17":"ينبغي تسجيل الدخول بحساب موثق للعب عبر الإنترنت.","online18":"أنا!","online19":"لاعب ينتظر · ","online20":"المنافس: ","online21":"استعد: ","online22":"حُفظت المستويات.","online23":"حُفظت العبارات.","online24":"أدخل عبارة صحيحة.","online25":"الحد الأقصى ٤٠ عبارة.","online26":"صلاحيات قاعدة البيانات غير مفعّلة. ينبغي نشر قواعد Realtime Database الجديدة في Firebase.","online27":"تعذّر الاتصال أو تنفيذ الطلب: ","online28":"خطأ في الاتصال","online29":"عدد المباريات: {matches} | المباريات الرابحة: {wins} | نسبة الفوز: {rate}٪","online30":"أعلى نتيجة للفريق: {distance} · ★ {stars}","online31":"أنت: {distance} م · ★ {stars} | المنافس: {peerDistance} م · ★ {peerStars}","online32":"نتيجة الفريق: {distance} م · ★ {stars}"};
Object.assign(window.mhGameTextDefaults,{"online33":"تعذّر حفظ النجوم","online34":"تعذّر حفظ بعض النجوم في الكاراج.","online35":"أوقف ولي الأمر التحديات عبر الإنترنت.","online36":"ينبغي أن يبدأ المستوى الأول بصفر، وأن تزيد الحدود تدريجيًا.","online37":"اسم المستوى","online38":"عدد الانتصارات","online39":"اللون"});
function gameText(id){return window.mhGameTextValues?.[location.pathname.split('/').pop()+':message:'+id] ?? window.mhGameTextDefaults[id];}
function formatGameText(template,values){return template.replace(/\{([a-zA-Z]+)\}/g,(match,key)=>Object.hasOwn(values,key)?String(values[key]):match);}
import {defaultRanks,rankFor,summarize,teamScore} from '../challenge/ranks.js';
import {connect} from '../auth/firebase.js';
import {settingsFor,watchSettings} from '../auth/parental.js';
import {firebaseConfig} from '../auth/firebase-config.js';
import {makeRun,move,step} from './simulation.js';
import {createWorld} from './world.js';
import {createCanvasWorld} from './fallback.js';
const el=id=>document.getElementById(id);
const status=t=>el('status').textContent=t;
const defaults=['السلام عليكم','هل أنت مستعد؟','هيا نبدأ','أحسنت!','مبارك الفوز','نلعب مرة أخرى؟','شكرًا لك','إلى اللقاء'];
let api,db,user,room,slot,run,graphics,offset=0,phrases={},remote=null,peer=null,unsub=[],epoch=0,lastSent=0,finished=false,playing=false,frameId=0,clock=0,seen=0,waiting=false,reportedOut=false;
let walletLast=0,walletStars=0,walletPending=false,walletFailures=0,walletQueued=0;
let selectedMode='versus', matchMode='versus', ranks=defaultRanks, statsKey=null, history=[], teamBest={distance:0,stars:0}, ownFinal=null, peerLeft=false;
const path=p=>api.ref(db,p);
const modeName=m=>m==='team'?gameText("online1"):gameText("online2");
function selectMode(m){if(room)return;selectedMode=m;el('versusMode').setAttribute('aria-pressed',String(m==='versus'));el('teamMode').setAttribute('aria-pressed',String(m==='team'));el('modeInfo').textContent=m==='team'?gameText("online3"):gameText("online4");}
el('versusMode').onclick=()=>selectMode('versus');el('teamMode').onclick=()=>selectMode('team');
function refreshCard(){
 const card=el('playerCard');card.hidden=false;card.replaceChildren();
 if(!statsKey){card.textContent=gameText("online5");return;}
 const s=summarize(history),rank=rankFor(s.wins,ranks);
 const title=document.createElement('strong');title.textContent=rank.icon+' '+rank.label;title.style.color=rank.color;
 const details=document.createElement('p');details.textContent=formatGameText(gameText("online29"),{matches:s.matches,wins:s.wins,rate:s.rate});
 const best=document.createElement('p');best.textContent=formatGameText(gameText("online30"),{distance:Math.floor(teamBest.distance),stars:teamBest.stars});
 const note=document.createElement('small');note.textContent=gameText("online6");
 card.append(title,details,best,note);
}
function loadStats(conn){
 const profile=localStorage.getItem('mh-selected-profile');
 if(!profile||localStorage.getItem('mh-selected-owner')!==user.uid){refreshCard();return;}
 return conn.data.getDoc(conn.data.doc(conn.db,'families',user.uid,'profiles',profile)).then(s=>{
 if(!s.exists()||s.data().deleting){refreshCard();return;}
 statsKey='mh-challenge-preview:'+user.uid+':'+profile;
 try{const data=JSON.parse(localStorage.getItem(statsKey)||'{}');history=Array.isArray(data.history)?data.history:[];teamBest=data.teamBest||teamBest;}catch{}
 refreshCard();
 }).catch(()=>refreshCard());
}
function saveOutcome(result,p,other){
 if(!statsKey||!room||peerLeft)return;
 if(matchMode==='team'){const score=teamScore(p,other);teamBest={distance:Math.max(teamBest.distance,score.distance),stars:Math.max(teamBest.stars,score.stars)};}
 else if(!history.some(r=>r.id===room))history.push({id:room,mode:'versus',result,game:'obstacles'});
 try{localStorage.setItem(statsKey,JSON.stringify({history,teamBest}));}catch{}
 refreshCard();
}
function renderRanks(){
 const rows=el('rankRows');rows.replaceChildren();
 for(const r of ranks){const row=document.createElement('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:8px 0';for(const [type,value,label] of [['text',r.label,gameText("online37")],['number',r.min,gameText("online38")],['color',r.color,gameText("online39")]]){const i=document.createElement('input');i.type=type;i.value=value;i.setAttribute('aria-label',label);if(type==='number'){i.min=0;i.max=1000000;i.step=1;}if(type==='text')i.maxLength=40;row.append(i);}rows.append(row);}
}
el('saveRanks').onclick=async()=>{
 const next=[...el('rankRows').children].map((row,i)=>{const [label,min,color]=row.querySelectorAll('input');return {label:label.value.trim(),min:Number(min.value),color:color.value,icon:defaultRanks[i].icon};});
 if(next.length!==7||next[0].min!==0||next.some((r,i)=>!r.label||!Number.isInteger(r.min)||r.min<0||r.min>1000000||(i>0&&r.min<=next[i-1].min))){status(gameText("online36"));return;}
 try{await api.set(path('challengeRanks'),Object.fromEntries(next.map((r,i)=>[String(i),r])));status(gameText("online22"));}catch(e){notice(e);}
};
const now=()=>Date.now()+offset;
const notice=e=>{console.warn(e);status(/permission.denied|permission_denied/i.test(String(e?.code)+' '+String(e?.message)) ? gameText("online26") : gameText("online27")+(e?.code||gameText("online28")));};
const seeded=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
const listen=(p,fn)=>unsub.push(api.onValue(path(p),s=>fn(s.val()),notice));
const button=(label,fn)=>{const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b;};
function renderPhrases(){
 el('phrases').replaceChildren();
 if(!settingsFor(user.uid).chat)return;
 Object.entries(phrases).sort((a,b)=>a[1].order-b[1].order).filter(([,v])=>v.enabled).forEach(([id,v])=>el('phrases').append(button(v.text,()=>{if(room&&slot&&settingsFor(user.uid).chat)api.set(path('races/'+room+'/chat/'+slot),{phrase:id,at:api.serverTimestamp()}).catch(notice);})));
}
function editRows(){
 const rows=el('phraseRows');rows.replaceChildren();
 const list=Object.entries(phrases).sort((a,b)=>a[1].order-b[1].order);
 for(const [id,v] of list){
  const row=document.createElement('div');row.dataset.id=id;
  const input=document.createElement('input');input.maxLength=80;input.value=v.text;
  const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=v.enabled;enabled.setAttribute('aria-label','إظهار العبارة');
  row.append(input,enabled,button('↑',()=>{if(row.previousElementSibling)rows.insertBefore(row,row.previousElementSibling);}),button('↓',()=>{if(row.nextElementSibling)rows.insertBefore(row.nextElementSibling,row);}),button('حذف',()=>row.remove()));rows.append(row);
 }
}
function addRow(){const row=document.createElement('div');row.dataset.id=crypto.randomUUID();const input=document.createElement('input');input.maxLength=80;input.placeholder='العبارة';const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=true;row.append(input,enabled,button('↑',()=>{if(row.previousElementSibling)row.parentNode.insertBefore(row,row.previousElementSibling);}),button('↓',()=>{if(row.nextElementSibling)row.parentNode.insertBefore(row.nextElementSibling,row);}),button('حذف',()=>row.remove()));el('phraseRows').append(row);}
async function leave(){
 const old=room,side=slot;room=null;slot=null;waiting=false;playing=false;finished=false;cancelAnimationFrame(frameId);unsub.splice(0).forEach(fn=>fn());
 el('track').hidden=el('chat').hidden=true;el('lobby').hidden=false;el('invite').disabled=false;el('cancel').hidden=true;el('messages').replaceChildren();remote=peer=null;peerLeft=false;ownFinal=null;
 if(old){if(side==='host')await api.remove(path('raceLobby/'+old)).catch(()=>{});await api.set(path('races/'+old+'/left/'+side),true).catch(()=>{});}
 status(gameText("online7"));
}
async function invite(){
 if(room||!settingsFor(user.uid).allowed)return;el('invite').disabled=true;
 const id=api.push(path('races')).key;const seed=crypto.getRandomValues(new Uint32Array(1))[0];
 try{await api.set(path('races/'+id),{host:user.uid,seed,mode:selectedMode,created:api.serverTimestamp()});
 room=id;slot='host';waiting=true;matchMode=selectedMode;
 await api.onDisconnect(path('races/'+id+'/left/host')).set(true);
 await api.set(path('raceLobby/'+id),{created:api.serverTimestamp(),mode:matchMode});
 await api.onDisconnect(path('raceLobby/'+id)).remove();
 el('cancel').hidden=false;status(gameText("online8"));
 watchRoom();
 }catch(e){await leave();notice(e);}
}
async function join(id){
 if(room)return;el('invite').disabled=true;
 try{await api.set(path('races/'+id+'/guest'),{uid:user.uid,at:api.serverTimestamp()});room=id;slot='guest';
 await api.onDisconnect(path('races/'+id+'/left/guest')).set(true);
 await api.remove(path('raceLobby/'+id)).catch(()=>{});
 watchRoom();
 }catch(e){el('invite').disabled=false;notice(e);}
}
function watchRoom(){
 const id=room,other=slot==='host'?'guest':'host';
 listen('races/'+id,v=>{
 if(!v||room!==id)return;
 if(v.left?.[other]){peerLeft=true;if(!playing){leave();status(gameText("online9"));return;}peer={...(peer||{}),out:true};}
 if(v.guest&&!playing&&!finished&&!v.left?.[other]){waiting=false;matchMode=v.mode==='team'?'team':'versus';epoch=v.guest.at+5000;start(v.seed);}
 peer=v.left?.[other]?{...(v.state?.[other]||{}),out:true}:v.state?.[other]||null;
 const msg=v.chat?.[other];if(settingsFor(user.uid).chat&&msg&&msg.at>seen){seen=msg.at;const phrase=phrases[msg.phrase];if(phrase?.enabled){const p=document.createElement('p');p.textContent=gameText("online20")+phrase.text;el('messages').append(p);while(el('messages').children.length>8)el('messages').firstChild.remove();}}
 });
}
function start(seed){
 walletLast=0;walletStars=0;walletPending=false;walletFailures=0;walletQueued=0;playing=true;finished=false;seen=0;clock=0;lastSent=0;remote=null;reportedOut=false;ownFinal=null;peerLeft=false;
 el('lobby').hidden=true;el('track').hidden=el('chat').hidden=false;
 try{if(!graphics){const c=el('world');let ctx;try{ctx=c.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});}catch{}if(ctx)try{graphics=createWorld(c,ctx);}catch{}if(!graphics){c.hidden=true;el('worldFallback').hidden=false;graphics=createCanvasWorld(el('worldFallback'));}}graphics.resize();
 run=makeRun(['mohammad','habiba'],seeded(seed));run.players.forEach(p=>{p.x=0;p.lane=0;});const local=run.players[slot==='host'?0:1];local.outfit=outfit(local.avatar);local.outfitStyle=outfitStyle(local.avatar);local.shoeColor=shoeColor(local.avatar);local.shoeStyle=shoeStyle(local.avatar);local.vehicle=vehicle(local.avatar);local.vehicleColor=vehicleColor(local.avatar);run.players[slot==='host'?1:0].out=true;graphics.reset(run);
 frameId=requestAnimationFrame(tick);
 }catch(e){leave();notice(e);}
}
const starKey=o=>[Math.round(o.distance*1000),o.lane,Math.round(o.y*1000)].join(':');
function tick(){
 if(!playing||!room)return;
 if(!settingsFor(user.uid).allowed){leave().then(()=>{el('lobby').hidden=true;status(gameText("online35"));});return;}
 const me=slot==='host'?0:1,other=1-me,p=run.players[me];
 const elapsed=Math.max(0,(now()-epoch)/1000);
 if(now()<epoch){el('onlineHud').textContent=gameText("online21")+Math.ceil((epoch-now())/1000);graphics.draw(run,0);frameId=requestAnimationFrame(tick);return;}
 if(elapsed-clock>3){leave();status(gameText("online10"));return;}
 const remoteStars=new Set(matchMode==='team'&&typeof peer?.collected==='string'?peer.collected.split(','):[]);for(const o of run.objects)if(o.kind==='star'&&remoteStars.has(starKey(o)))o.taken|=1<<other;
 while(clock+1/90<=elapsed){step(run,1/90);clock+=1/90;for(const o of run.objects)if(o.kind==='star'&&remoteStars.has(starKey(o)))o.taken|=1<<other;}
 if(p.stars>walletQueued){queueRound('online:'+room+':'+slot,p.stars);walletQueued=p.stars;}
 if(p.stars>walletStars&&!walletPending&&walletFailures<3&&(now()-walletLast>=2000||p.out&&walletFailures===0)){const id='online:'+room+':'+slot,earned=p.stars;walletLast=now();walletPending=true;creditRound(id,earned).then(()=>{walletStars=earned;walletFailures=0;}).catch(e=>{walletFailures++;console.warn(e);status(gameText("online33"));}).finally(()=>{walletPending=false;});}
 const snapshot={x:p.x,y:p.y,slide:p.slide,glide:p.glide,out:p.out,stars:p.stars,distance:p.distance,at:api.serverTimestamp()};
 if(!reportedOut&&now()-lastSent>=200||p.out&&!reportedOut){lastSent=now();if(p.out)reportedOut=true;const isFinal=p.out;api.set(path('races/'+room+'/state/'+slot),{...snapshot,vehicle:p.vehicle||'none',outfit:p.outfit||'',paint:p.vehicleColor||'',style:p.outfitStyle||'default',shoe:p.shoeColor||'#30343b',shoeStyle:p.shoeStyle||'shoe_original',collected:run.objects.filter(o=>o.kind==='star'&&(o.taken&(1<<me))).map(starKey).join(',').slice(0,4096)}).catch(()=>api.set(path('races/'+room+'/state/'+slot),snapshot)).then(()=>{if(isFinal)ownFinal=true;}).catch(e=>{if(isFinal)reportedOut=false;notice(e);});}
 const ghost=run.players[other];
 if(peer){const original={...ghost};Object.assign(ghost,peer,{avatar:original.avatar,shield:0,support:null,vehicle:peer.vehicle||'none',outfit:peer.outfit||null,outfitStyle:peer.style||'default',vehicleColor:peer.paint||null,shoeColor:peer.shoe||'#30343b',shoeStyle:peer.shoeStyle||'shoe_original'});graphics.draw(run,run.time);Object.assign(ghost,original);}else graphics.draw(run,run.time);
 el('onlineHud').textContent=formatGameText(gameText("online31"),{distance:Math.floor(p.distance),stars:p.stars,peerDistance:Math.floor(peer?.distance||0),peerStars:peer?.stars||0});
 if(p.out&&peer?.out&&ownFinal&&!walletPending&&(walletStars>=p.stars||walletFailures>=3)){finished=true;playing=false;const a=p.distance,b=peer.distance||0;const result=a>b?'win':a<b?'loss':'draw';if(peerLeft){status(gameText("online11"));return;}saveOutcome(result,p,peer);if(matchMode==='team'){const score=teamScore(p,peer);status(formatGameText(gameText("online32"),{distance:Math.floor(score.distance),stars:score.stars}));}else status(result==='win'?gameText("online12"):result==='loss'?gameText("online13"):gameText("online14"));if(walletStars<p.stars){const warning=document.createElement('p');warning.textContent=gameText("online34");el('messages').append(warning);}return;}
 status(p.out?gameText("online15"):gameText("online16"));
 frameId=requestAnimationFrame(tick);
}
function command(c){if(playing&&now()>=epoch&&run)move(run.players[slot==='host'?0:1],c);}
// Match the ordinary runner's direct touchscreen controls.
let onlineSwipe;
for (const canvas of [el('world'), el('worldFallback')]) {
 canvas.style.touchAction='none';
 canvas.addEventListener('pointerdown', e=>{
  if(!playing || now()<epoch || onlineSwipe || !e.isPrimary)return;
  onlineSwipe={id:e.pointerId,x:e.clientX,y:e.clientY,used:false};
  canvas.setPointerCapture(e.pointerId);
  e.preventDefault();
 });
 canvas.addEventListener('pointermove', e=>{
  if(!onlineSwipe || onlineSwipe.id!==e.pointerId || onlineSwipe.used)return;
  const dx=e.clientX-onlineSwipe.x,dy=e.clientY-onlineSwipe.y;
  if(Math.max(Math.abs(dx),Math.abs(dy))<24)return;
  onlineSwipe.used=true;
  command(Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'jump':'down'));
  e.preventDefault();
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  canvas.addEventListener(type,e=>{if(onlineSwipe?.id===e.pointerId)onlineSwipe=undefined;});
 }
}
document.querySelectorAll('[data-move]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();command(b.dataset.move);}));
window.addEventListener('keydown',e=>{if(!playing||e.repeat||/INPUT|TEXTAREA/.test(e.target.tagName))return;const c={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'down',Space:'jump',KeyA:'left',KeyD:'right',KeyW:'jump',KeyS:'down'}[e.code];if(c){e.preventDefault();command(c);}});
el('invite').onclick=invite;el('cancel').onclick=leave;el('leave').onclick=()=>{finished=false;leave();};
el('addPhrase').onclick=addRow;
el('savePhrases').onclick=async()=>{const next={};for(const [order,row] of [...el('phraseRows').children].entries()){const [input,enabled]=row.querySelectorAll('input');const text=input.value.trim();if(!text||text.length>80){status(gameText("online24"));return;}next[row.dataset.id]={text,enabled:enabled.checked,order};}if(Object.keys(next).length>40){status(gameText("online25"));return;}try{await api.set(path('racePhrases'),next);status(gameText("online23"));}catch(e){notice(e);}};
try{
 const conn=await connect();user=conn?.auth.currentUser;
 if(!user?.emailVerified){status(gameText("online17"));}
 else{
 api=await import('https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js');db=api.getDatabase(conn.auth.app,firebaseConfig.databaseURL);
 let supervisionReady=false;
 try{await watchSettings(conn,v=>{if(!v.chat){el('messages').replaceChildren();el('phrases').replaceChildren();}else renderPhrases();if(!supervisionReady)return;if(!v.allowed){if(room)leave().finally(()=>{el('lobby').hidden=true;status(gameText("online35"));});else{el('lobby').hidden=true;status(gameText("online35"));}}else if(!room){el('lobby').hidden=false;status(gameText("online7"));}},()=>status('تعذّرت مزامنة الإشراف الأبوي.'));}catch(e){console.warn('Supervision rules not deployed or unavailable',e);}
 api.onValue(path('.info/serverTimeOffset'),s=>offset=s.val()||0);
 await loadStats(conn);
 api.onValue(path('challengeRanks'),s=>{const value=s.val();const list=value?Object.values(value):defaultRanks; ranks=list.length===7&&list[0].min===0&&list.every((r,i)=>r.label&&Number.isInteger(r.min)&&(!i||r.min>list[i-1].min))?list:defaultRanks;refreshCard();if(!el('rankEditor').hidden)renderRanks();},notice);
 api.onValue(path('racePhrases'),s=>{phrases=s.val()||{};renderPhrases();if(!el('editor').hidden)editRows();},notice);
 api.onValue(api.query(path('raceLobby'),api.orderByChild('created'),api.startAt(now()-120000),api.limitToLast(30)),s=>{el('offers').replaceChildren();s.forEach(c=>{if(c.key===room||c.val().created<now()-120000)return;const row=document.createElement('div');row.append(document.createTextNode(gameText("online19")+modeName(c.val().mode)),button(gameText("online18"),()=>{finished=false;join(c.key);}));el('offers').append(row);});},notice);
 supervisionReady=true;
 el('lobby').hidden=!settingsFor(user.uid).allowed;status(settingsFor(user.uid).allowed?gameText("online7"):gameText("online35"));
 if(user.email==='quraaty@gmail.com'){el('editor').hidden=false;el('rankEditor').hidden=false;renderRanks();editRows();const snap=await api.get(path('racePhrases'));if(!snap.exists()){const initial={};defaults.forEach((text,order)=>initial['p'+order]={text,order,enabled:true});await api.set(path('racePhrases'),initial);}}
 }
}catch(e){notice(e);}
