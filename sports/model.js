// Pure rules for the sports section: levels, stars, points, saves and settings.
export const GAMES=['football','shots','cars','horses','swim','ski','climb','tennis','table','archery'];
export const LEVELS=15;
export const SAVE_KEY='mh-sports-v1';
export const RANKS=[0,15,45,90,160,250,360];
export const OUTFITS=[
 {id:'classic',cloth:null,price:0},
 {id:'green',cloth:'#2c7a5a',price:300},
 {id:'red',cloth:'#a63a45',price:600},
 {id:'violet',cloth:'#6a4aa0',price:1000},
 {id:'orange',cloth:'#cf7429',price:1600},
 {id:'night',cloth:'#27323f',price:2400},
 {id:'gold',cloth:'#b9902f',price:4000}
];
const int=(v,max=1e9)=>Number.isSafeInteger(v)&&v>=0?Math.min(v,max):0;
const clamp=(v,a,b,d)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
export function cleanSave(raw){
 const s=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{},games={};
 for(const id of GAMES){
  const g=s.games?.[id];
  games[id]={best:int(g?.best),plays:int(g?.plays),stars:Array.from({length:LEVELS},(_,i)=>int(g?.stars?.[i],3))};
 }
 const owned=['classic',...OUTFITS.map(o=>o.id).filter(id=>id!=='classic'&&Array.isArray(s.owned)&&s.owned.includes(id))];
 return {points:int(s.points),games,owned,outfit:owned.includes(s.outfit)?s.outfit:'classic',
  who:s.who==='habiba'?'habiba':'mohammad',mute:s.mute===true,daily:int(s.daily)};
}
export function cleanSettings(raw){
 const s=raw&&typeof raw==='object'?raw:{};
 const order=Array.isArray(s.order)?s.order.filter((id,i,a)=>GAMES.includes(id)&&a.indexOf(id)===i):[];
 for(const id of GAMES)if(!order.includes(id))order.push(id);
 return {order,hidden:Array.isArray(s.hidden)?s.hidden.filter(id=>GAMES.includes(id)):[],
  time:clamp(s.time,.5,2,1),difficulty:clamp(s.difficulty,.5,1.5,1),reward:clamp(s.reward,.1,5,1),
  prices:Object.fromEntries(OUTFITS.map(o=>[o.id,o.id==='classic'?0:Math.round(clamp(s.prices?.[o.id],0,1e6,o.price))]))};
}
export const unlockedLevel=stars=>{let i=0;while(i<LEVELS-1&&stars[i]>0)i++;return i+1;};
export const gameStars=g=>g.stars.reduce((a,b)=>a+b,0);
export const totalStars=save=>GAMES.reduce((n,id)=>n+gameStars(save.games[id]),0);
export function rankIndex(stars){let i=0;while(i<RANKS.length-1&&stars>=RANKS[i+1])i++;return i;}
export const dayNumber=(d=new Date())=>Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5);
export function dailyGame(day,settings){
 const list=GAMES.filter(id=>!settings.hidden.includes(id));
 return list.length?list[day*7%list.length]:null;
}
// 0 at the first level, 1 at the last one.
export const hardness=(level,settings)=>Math.min(1.3,(level-1)/(LEVELS-1)*settings.difficulty+(settings.difficulty-1)*.25);
export const multiplier=combo=>Math.min(5,1+Math.floor(combo/3));
export function finish(save,id,level,{score,stars},day,settings){
 const s=cleanSave(save),g=s.games[id],earnedDaily=dailyGame(day,settings)===id&&s.daily!==day&&stars>0;
 const record=score>g.best;
 let earned=Math.round(int(Math.round(score))/10*settings.reward);
 if(earnedDaily){earned*=2;s.daily=day;}
 g.plays++;g.best=Math.max(g.best,int(Math.round(score)));
 g.stars[level-1]=Math.max(g.stars[level-1],int(stars,3));
 s.points+=earned;
 return {save:s,earned,record,daily:earnedDaily};
}
export function buy(save,id,settings){
 const s=cleanSave(save);
 if(!OUTFITS.some(o=>o.id===id))return null;
 if(!s.owned.includes(id)){const price=settings.prices[id];if(s.points<price)return null;s.points-=price;s.owned.push(id);}
 s.outfit=id;return s;
}
export function random(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
