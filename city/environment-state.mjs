export function weatherAt(day,minute,period=180){const t=Math.floor(((day-1)*1440+minute)/Math.max(60,period));const hash=n=>{let x=Math.imul(n+391,1664525)+1013904223;x^=x>>>16;return (x>>>0)%100;};const choose=n=>{const v=hash(n);return v<48?'clear':v<80?'cloudy':'rain';};const phase=(((day-1)*1440+minute)%Math.max(60,period))/Math.max(60,period);const weight=k=>k==='rain'?1:k==='cloudy'?.45:0;const kind=choose(t),previous=choose(t-1),blend=Math.min(1,phase*8);return {kind,cover:weight(previous)+(weight(kind)-weight(previous))*blend};}

export function qualityStep(current,fps,mode){if(mode==='low')return 0;if(mode==='high')return 2;if(fps<24)return Math.max(0,current-1);if(fps>51)return Math.min(2,current+1);return current;}

export function nearBox(px,pz,x,z,w,d,margin){return Math.abs(px-x)<=w/2+margin&&Math.abs(pz-z)<=d/2+margin;}
