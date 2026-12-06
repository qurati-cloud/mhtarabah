export function newNeeds(saved={}){const keys=['hunger','thirst','energy','hygiene','rest'];return Object.fromEntries(keys.map(k=>[k,Number.isFinite(saved?.[k])?Math.max(35,Math.min(100,saved[k])):100]));}

export function tickNeeds(needs,minutes,activity,rate=1){const t=Math.max(0,Math.min(120,minutes))*Math.max(0,Math.min(3,rate));const factors={hunger:.035,thirst:.065,energy:.04,hygiene:.025,rest:.03};for(const k of Object.keys(factors)){const n=factors[k]*(activity==='running'?1.7:1);needs[k]=Math.max(35,Math.min(100,needs[k]+(activity==='sleep'&&['energy','rest'].includes(k)?t*.24:-t*n)));}return needs;}

export function restoreNeeds(needs,action){const gains={eat:{hunger:32},drink:{thirst:40},washHands:{hygiene:25},shower:{hygiene:50},rest:{rest:20,energy:8},sleep:{energy:35,rest:35},breakfast:{hunger:40,thirst:15},lunch:{hunger:50,thirst:15},dinner:{hunger:45,thirst:15}};for(const [k,v] of Object.entries(gains[action]??{}))needs[k]=Math.min(100,needs[k]+v);return needs;}
