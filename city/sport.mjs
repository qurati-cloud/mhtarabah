import {inWorld} from './atlas.mjs?v=347-rahhala';
const definitions=[
 ['wheel',-900,-200,22,22,0,[]],
 ['football',850,180,34,48,5.5,[[0,-13],[-8,-3],[8,7],[0,17]]],
 ['carRace',950,180,54,54,14,[[-17,-17],[17,-17],[17,17],[-17,17],[-17,-17]]],
 ['horseRace',-900,-120,54,38,9,[[-17,-10],[17,-10],[17,10],[-17,10],[-17,-10]]],
 ['swim',-1000,-200,22,38,5,[[0,-14],[0,14],[-5,14],[-5,-14]]],
 ['ski',75,-1120,28,58,10,[[0,-23],[-7,-12],[7,0],[-7,12],[0,23]]],
 ['climb',-900,-300,24,36,3.5,[[0,-13],[-5,-5],[5,3],[0,13]]]
];
export const sportSites=definitions.map(([id,x,z,w,d,speed,points])=>({id,title:'sport_'+id,x,z,w,d,speed,points:points.map(([dx,dz])=>({x:x+dx,z:z+dz})),outer:true,travel:true,entry:{x,z:z-d/2-4}}));
export const sportPoints=sportSites.map(a=>({kind:'sportStart',sportId:a.id,x:a.entry.x,z:a.entry.z,range:3,life:true}));
export const sportDestinations=sportSites.map(a=>({...a,x:a.entry.x,z:a.entry.z}));
export function sportFlat(x,z){let value=1;for(const a of sportSites){const dx=Math.max(0,Math.abs(x-a.x)-a.w/2-8),dz=Math.max(0,Math.abs(z-a.z)-a.d/2-9),t=Math.min(1,Math.hypot(dx,dz)/14);value=Math.min(value,t*t*(3-2*t));}return value;}
export function sportBlocked(x,z,margin=0){return sportSites.some(a=>a.id==='swim'&&Math.abs(x-a.x)<a.w/2+margin&&Math.abs(z-a.z)<a.d/2+margin);}
export function sportStep(a,p,dx,dz){const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));return {x:clamp(p.x+dx,a.x-a.w/2+1,a.x+a.w/2-1),z:clamp(p.z+dz,a.z-a.d/2+1,a.z+a.d/2-1)};}
export function startSport(id){const a=sportSites.find(a=>a.id===id);return a?{id,index:0,elapsed:0,finished:false}:null;}
export function tickSport(s,p,dt,duration=30){if(s.finished)return false;const a=sportSites.find(a=>a.id===s.id);if(!a)return false;s.elapsed+=Math.max(0,Math.min(.1,dt));if(a.id==='wheel'){s.finished=s.elapsed>=duration;return s.finished;}const goal=a.points[s.index];if(goal&&Math.hypot(p.x-goal.x,p.z-goal.z)<2.2){s.index++;s.finished=s.index>=a.points.length;}return s.finished;}
export function sportHeight(a,p){if(a.id==='swim')return -.25;if(a.id==='climb')return Math.max(0,(p.z-a.z+13)*.22);if(a.id==='ski')return Math.max(0,(a.z+23-p.z)*.10);return 0;}
export function cleanSports(saved){const out={};for(const a of sportSites){const s=saved?.[a.id];if(s&&Number.isSafeInteger(s.count)&&s.count>=0&&Number.isFinite(s.best)&&s.best>0)out[a.id]={count:s.count,best:s.best};}return out;}
export function recordSport(s,id,elapsed){if(!sportSites.some(a=>a.id===id)||!Number.isFinite(elapsed)||elapsed<=0||elapsed>3600)return null;const previous=s[id],best=Math.min(previous?.best??Infinity,elapsed);s[id]={count:(previous?.count??0)+1,best};return {first:!previous,record:!previous||elapsed<previous.best,best};}
export function roadHandling(kind,fast,factor,old,dt){const bike=kind==='bike',max=(bike?(fast?10.5:7.5):(fast?13:8.5))*factor;return {speed:Math.min(max,old+dt*(bike?11:8)),turn:bike?4.5:3.2};}
