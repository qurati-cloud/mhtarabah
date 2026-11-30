import {progress,updateProgress} from '../auth/progress.js';
const key='mh_adventure_3d_v1';
export function normalize(v){const levels={};for(const [k,s] of Object.entries(v?.levels||{})){const n=Number(k);if(Number.isInteger(n)&&n>=1&&n<=1000)levels[n]=Math.max(0,Math.floor(Number(s)||0));}return {unlocked:Math.max(1,Math.min(1000,Math.floor(Number(v?.unlocked)||1))),levels,totalStars:Object.values(levels).reduce((a,b)=>a+b,0)};}
export function readAdventure(){try{return normalize(JSON.parse(progress.getItem(key)||'null'));}catch{return normalize(null);}}
export function finishStage(v,n,stars){const s=normalize(v);if(!Number.isInteger(n)||n<1||n>s.unlocked)throw Error('Locked stage');s.levels[n]=Math.max(s.levels[n]||0,Math.max(0,Math.floor(Number(stars)||0)));s.unlocked=Math.min(1000,Math.max(s.unlocked,n+1));return normalize(s);}
export const saveStage=(n,stars)=>updateProgress(key,v=>finishStage(v,n,stars));
