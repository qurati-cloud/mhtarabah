import {connect} from '../auth/firebase.js';
const LIFE='mh-city-life-v1',CLOCK='mh-city-clock-v1',LESSON='mh-city-lesson-progress',POSITION='mh-city-position-v1';
const read=(storage,key)=>{try{return JSON.parse(storage.getItem(key));}catch{return null;}};
export function validEnvelope(value){
  if(!value||typeof value!=='object'||!Number.isSafeInteger(value.revision)||value.revision<0||!value.values||typeof value.values!=='object')return null;
  const values={};for(const [key,v] of Object.entries(value.values))if([LIFE,CLOCK,LESSON,POSITION,'household'].includes(key)&&v&&typeof v==='object')values[key]=v;
  return {revision:value.revision,values};
}
export function decideSave(local,remote){
  if(!local)return remote?'remote':'empty';
  if(!remote)return local.base===0?'local':'conflict';
  if(local.dirty)return local.base===remote.revision?'local':'conflict';
  return remote.revision>=local.base?'remote':'conflict';
}
export async function openCityStorage(text){
  const owner=localStorage.getItem('mh-selected-owner'),profile=localStorage.getItem('mh-selected-profile');
  const status=document.getElementById('city-save-status');
  if(!owner||!profile){if(status)status.textContent=text('saveGuest');return {getItem:k=>localStorage.getItem(k),setItem:(k,v)=>{try{localStorage.setItem(k,v);return true;}catch{if(status)status.textContent=text('saveLocalError');return false;}},writable:()=>true,householdKey:'mh-city-needs-v1:local:guest'};}
  const identity=[owner,profile].map(encodeURIComponent).join(':');
  const key='mh-city-profile-save-v1:'+identity,claim='mh-city-legacy-claimed-v1',householdKey='mh-city-needs-v1:'+identity;
  let old=read(localStorage,key),envelope=validEnvelope(old);
  let local={revision:envelope?.revision??0,values:envelope?.values??{},base:Number.isSafeInteger(old?.base)?old.base:0,dirty:old?.dirty===true};
  let api=null,ref=null,conflict=false,writing=false,timer=null;
  const valid=()=>localStorage.getItem('mh-selected-owner')===owner&&localStorage.getItem('mh-selected-profile')===profile&&(!api||api.auth.currentUser?.uid===owner);
  const message=k=>{if(status)status.textContent=text(k);};
  let lastRaw=localStorage.getItem(key);
  function persist(){
    if(!valid()||conflict)return false;
    if(localStorage.getItem(key)!==lastRaw){conflict=true;message('saveConflict');return false;}
    try{const raw=JSON.stringify(local);localStorage.setItem(key,raw);lastRaw=raw;return true;}catch{message('saveLocalError');return false;}
  }
  try{
    const conn=await Promise.race([connect(),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),3500))]);
    if(conn?.auth.currentUser?.uid!==owner||!conn.auth.currentUser.emailVerified)throw Error('session');
    const profileRef=conn.data.doc(conn.db,'families',owner,'profiles',profile);
    const cloudRef=conn.data.doc(conn.db,'families',owner,'profiles',profile,'progress','mh-city-save-v1');
    const [p,snapshot]=await Promise.race([Promise.all([conn.data.getDocFromServer(profileRef),conn.data.getDocFromServer(cloudRef)]),new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),3500))]);
    if(!p.exists()||p.data().deleting||!valid())throw Error('profile');
    const remote=validEnvelope(snapshot.data()?.value);
    const choice=decideSave(envelope?local:null,remote);
    if(choice==='conflict'){conflict=true;message('saveConflict');}
    else if(choice==='remote'){local={...remote,base:remote.revision,dirty:false};persist();}
    api=conn;ref=cloudRef;
  }catch{message('saveLocal');}
  if(!conflict){
    if(!local.values.household){const previous=read(localStorage,householdKey);if(previous){local.values.household=previous;local.dirty=true;}}
    // Never distribute the old shared balance among children. Only import once, by choice.
    const legacy=read(localStorage,LIFE);
    if(!local.values[LIFE]&&legacy&&!localStorage.getItem(claim)&&window.confirm(text('saveImportLegacy'))){
      local.values[LIFE]=legacy;const c=read(localStorage,CLOCK),lesson=read(localStorage,LESSON);if(c)local.values[CLOCK]=c;if(lesson)local.values[LESSON]=lesson;
      local.dirty=true;if(persist())localStorage.setItem(claim,identity);
    }
    persist();
  }
  async function flush(){
    if(!api||!ref||!local.dirty||writing||conflict||!valid())return;
    writing=true;const base=local.base,snapshot=JSON.parse(JSON.stringify(local.values));
    try{
      const rev=await api.data.runTransaction(api.db,async tx=>{
        const remote=validEnvelope((await tx.get(ref)).data()?.value);
        if((remote?.revision??0)!==base)throw Error('city-revision-conflict');
        const revision=base+1;tx.set(ref,{value:{revision,values:snapshot}});return revision;
      });
      if(!valid())return;
      local.base=rev;local.revision=rev;local.dirty=JSON.stringify(snapshot)!==JSON.stringify(local.values);
      persist();message(local.dirty?'savePending':'saveSynced');
    }catch(e){if(String(e).includes('city-revision-conflict')){conflict=true;message('saveConflict');}else message('saveLocal');}
    finally{writing=false;if(local.dirty&&!conflict)schedule();}
  }
  function schedule(){if(!api||conflict||timer!==null)return;timer=setTimeout(()=>{timer=null;flush();},15000);}
  function getItem(k){
    const field=k===householdKey?'household':k;
    const latest=read(localStorage,key);
    if(latest&&localStorage.getItem(key)!==lastRaw){conflict=true;message('saveConflict');return latest.values?.[field]===undefined?null:JSON.stringify(latest.values[field]);}
    return local.values[field]===undefined?null:JSON.stringify(local.values[field]);
  }
  function writable(){if(!valid()||conflict)return false;if(localStorage.getItem(key)!==lastRaw){conflict=true;message('saveConflict');return false;}return true;}
  function setItem(k,raw){
    if(!writable())return false;
    const field=k===householdKey?'household':k;
    if(![LIFE,CLOCK,LESSON,POSITION,'household'].includes(field))return;
    const value=JSON.parse(raw);if(JSON.stringify(local.values[field])===raw)return true;
    const previous=local.values[field],dirty=local.dirty;local.values[field]=value;local.dirty=true;
    if(persist()){message(api?'savePending':'saveLocal');schedule();return true;}
    if(previous===undefined)delete local.values[field];else local.values[field]=previous;local.dirty=dirty;return false;
  }
  window.addEventListener('storage',e=>{if(['mh-selected-owner','mh-selected-profile'].includes(e.key)&&!valid())location.reload();if(e.key===key&&e.newValue!==lastRaw){conflict=true;message('saveConflict');}});
  window.addEventListener('pagehide',()=>{if(timer!==null)clearTimeout(timer);flush();});
  if(!conflict){message(api?(local.dirty?'savePending':'saveSynced'):'saveLocal');schedule();}
  return {getItem,setItem,writable,householdKey};
}
