const catalog=[{"id":"care","goal":2,"place":"home"},{"id":"harvest","goal":1,"place":"farmFields"},{"id":"animal","goal":1,"place":"farmAnimals"},{"id":"work","goal":1,"place":"supermarket"},{"id":"flight","goal":1,"place":"airport_central"},{"id":"family","goal":1,"place":"home"},{"id":"sale","goal":1,"place":"farmSell"}];
export function dailyPlan(day){let hash=0;for(const c of String(day))hash=(hash*31+c.charCodeAt(0))>>>0;return [catalog[hash%catalog.length],catalog[(hash+2)%catalog.length],catalog[(hash+4)%catalog.length]];}

export function cleanDaily(saved,day){const result={day,counts:{},claimed:[]};if(saved?.day!==day)return result;for(const m of catalog){const n=saved.counts?.[m.id];if(Number.isSafeInteger(n)&&n>=0)result.counts[m.id]=Math.min(1000,n);}result.claimed=Array.isArray(saved.claimed)?[...new Set(saved.claimed.filter(id=>dailyPlan(day).some(m=>m.id===id)))]:[];return result;}

export function recordDaily(state,id){if(!catalog.some(m=>m.id===id))return false;state.counts[id]=Math.min(1000,(state.counts[id]||0)+1);return true;}

export function claimDaily(state,id){const m=dailyPlan(state.day).find(m=>m.id===id);if(!m||state.claimed.includes(id)||(state.counts[id]||0)<m.goal)return false;state.claimed.push(id);return true;}

export function guidance(from,to,heading=0){const dx=to.x-from.x,dz=to.z-from.z,distance=Math.hypot(dx,dz),angle=Math.atan2(dx,dz)-heading;return {distance,bearing:Math.atan2(Math.sin(angle),Math.cos(angle)),arrived:distance<2};}
