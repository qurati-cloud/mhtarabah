export function jobRank(n,step=4){return Math.min(3,Math.floor(Math.max(0,n)/Math.max(1,step)));}

export function cleanJobs(saved){const counts={};for(const key of ['stock','cash','bakery','library','post'])counts[key]=Number.isSafeInteger(saved?.counts?.[key])?Math.max(0,saved.counts[key]):0;const p=saved?.active;let active=null;if(p&&typeof p.id==='string'&&Object.hasOwn(counts,p.kind)&&Array.isArray(p.steps)&&p.steps.length>=1&&p.steps.length<=12&&p.steps.every(s=>typeof s==='string')&&Number.isInteger(p.index)&&p.index>=0&&p.index<=p.steps.length&&Number.isSafeInteger(p.wage)&&p.wage>=0&&p.wage<=10000)active={id:p.id,kind:p.kind,steps:p.steps,index:p.index,wage:p.wage};return {counts,active};}

export function beginJob(j,kind,steps,wage,id){if(j.active||!Object.hasOwn(j.counts,kind)||!steps.length||!Number.isSafeInteger(wage)||wage<0)return false;j.active={id,kind,steps:[...steps],index:0,wage};return true;}

export function advanceJob(j,point){const a=j.active;if(!a||a.steps[a.index]!==point)return false;a.index++;return true;}

export function completeJob(j,id){const a=j.active;if(!a||a.id!==id||a.index!==a.steps.length)return null;j.counts[a.kind]++;j.active=null;return {kind:a.kind,wage:a.wage};}
