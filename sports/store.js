import {childStorage} from '../auth/child-storage.js';
import {connect} from '../auth/firebase.js';
import {SAVE_KEY,cleanSave,cleanSettings} from './model.js';
const titles={football:'كرة قدم',shots:'تسديدات',cars:'سباق سيارات',horses:'سباق أحصنة',swim:'سباحة',ski:'تزلج',climb:'تسلق',tennis:'تنس',table:'كرة الطاولة',archery:'رماية بالقوس'};
export const title=id=>window.mhGameTextValues?.['sports:'+id+':title']??titles[id];
const device=childStorage('sports',[SAVE_KEY]);
export function load(){try{return cleanSave(JSON.parse(device.getItem(SAVE_KEY)||'null'));}catch{return cleanSave(null);}}
export function store(save){try{device.setItem(SAVE_KEY,JSON.stringify(save));}catch(e){console.warn('Sports save failed',e);}}
const CACHE='mh-sports-settings';
export function cachedSettings(){try{return cleanSettings(JSON.parse(localStorage.getItem(CACHE)||'null'));}catch{return cleanSettings(null);}}
export async function loadSettings(){
 const {data,db}=await connect(),snap=await data.getDoc(data.doc(db,'siteContent','sports-settings')),value=cleanSettings(snap.data()?.value);
 try{localStorage.setItem(CACHE,JSON.stringify(value));}catch{}return value;
}
export async function saveSettings(value){const {data,db}=await connect();await data.setDoc(data.doc(db,'siteContent','sports-settings'),{value:cleanSettings(value)});}
export async function watchManager(done){
 const {auth,authApi,data,db}=await connect();
 authApi.onAuthStateChanged(auth,async user=>{let ok=false;if(user?.emailVerified)try{ok=user.email==='quraaty@gmail.com'||['admin','editor'].includes((await data.getDoc(data.doc(db,'roles',user.uid))).data()?.role);}catch{}done(ok);});
}
