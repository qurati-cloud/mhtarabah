import {progress,updateProgress} from '../auth/progress.js';
import {settings} from './settings.js';
const key='mh_adventure_3d_v1';
export const prices=Object.fromEntries(['hammer','hook','parachute','repair','diving','mechanism'].map(k=>[k,settings[k]]));
const num=v=>Math.max(0,Math.floor(Number(v)||0));
export function periods(now=new Date()){const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Beirut',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const get=k=>day.find(p=>p.type===k).value;const date=get('year')+'-'+get('month')+'-'+get('day');const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return {date,week:d.toISOString().slice(0,10)};}
export function normalize(v){const levels={},ratings={},stock={};for(const [k,s] of Object.entries(v?.levels||{})){const n=Number(k);if(Number.isInteger(n)&&n>=1&&n<=1000){levels[n]=num(s);ratings[n]=Math.min(3,num(v?.ratings?.[n]||1));}}for(const k of Object.keys(prices))stock[k]=num(v?.stock?.[k]);const totalStars=Object.values(levels).reduce((a,b)=>a+b,0);return {unlocked:Math.max(1,Math.min(1000,num(v?.unlocked)||1)),levels,ratings,totalStars,balance:v?.balance===undefined?totalStars:num(v.balance),stock,daily:v?.daily||{},weekly:v?.weekly||{}};}
const owner=localStorage.getItem('mh-selected-owner'),profile=localStorage.getItem('mh-selected-profile');
const queueKey=profile&&owner?key+':pending:'+owner+':'+profile:key+':pending:guest';
function pending(){try{return JSON.parse(localStorage.getItem(queueKey)||'[]');}catch{return [];}}
function apply(v,entries){for(const e of entries)v=finishStage(v,e.n,e.stars,e.total,e.period);return normalize(v);}
export function readAdventure(){try{return apply(JSON.parse(progress.getItem(key)||'null'),pending());}catch{return normalize(null);}}
export function finishStage(v,n,stars,total=0,period=periods()){const s=normalize(v);if(!Number.isInteger(n)||n<1||n>s.unlocked)throw Error('Locked stage');const first=!Object.hasOwn(s.levels,n),gain=Math.max(0,num(stars)-(s.levels[n]||0));s.levels[n]=Math.max(s.levels[n]||0,num(stars));s.ratings[n]=Math.max(s.ratings[n]||0,1+(total>0&&stars>=total*.5?1:0)+(total>0&&stars>=total*.85?1:0));s.balance+=gain;s.unlocked=Math.min(1000,Math.max(s.unlocked,n+1));for(const [field,id,target,reward] of [['daily',period.date,settings.dailyTarget,settings.dailyReward],['weekly',period.week,settings.weeklyTarget,settings.weeklyReward]]){let m=s[field];if(m.id!==id)m={id,count:0,paid:false,seen:{}};m.seen=m.seen||{};if(!m.seen[n]){m.seen[n]=true;m.count=num(m.count)+1;}if(m.count>=target&&!m.paid){s.balance+=reward;m.paid=true;}s[field]=m;}return normalize(s);}
let syncing=null;
export function syncPending(){if(syncing)return syncing;const entries=pending();if(!entries.length)return Promise.resolve(true);syncing=updateProgress(key,v=>apply(v,entries)).then(()=>{const remaining=pending().filter(e=>!entries.some(a=>a.id===e.id));localStorage.setItem(queueKey,JSON.stringify(remaining));return true;}).catch(e=>{console.warn('Adventure sync pending',e);return false;}).finally(()=>{syncing=null;});return syncing;}
export async function saveStage(n,stars,total){const period=periods(),entries=pending();const next=finishStage(readAdventure(),n,stars,total,period);entries.push({id:Date.now()+'-'+Math.random(),n,stars,total,period});localStorage.setItem(queueKey,JSON.stringify(entries));void syncPending();return next;}
window.addEventListener('online',()=>void syncPending());void syncPending();
export function buy(v,k){const s=normalize(v);if(!Object.hasOwn(prices,k)||s.balance<prices[k])throw Error('Insufficient stars');s.balance-=prices[k];s.stock[k]++;return s;}
export const buyTool=k=>updateProgress(key,v=>buy(v,k));
export const takeTool=k=>updateProgress(key,v=>{const s=normalize(v);if(!Object.hasOwn(prices,k)||!s.stock[k])throw Error('No tool');s.stock[k]--;return s;});
