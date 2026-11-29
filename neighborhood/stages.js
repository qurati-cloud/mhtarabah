// Independent locally saved stages; preserve the original save slot.
export const stageCount=1000;
export const stageKey=n=>n===1?'mh-neighborhood-v1':'mh-neighborhood-stage-'+n;
export function normalizeStage(n){return Number.isInteger(n)&&n>=1&&n<=stageCount?n:1;}
export function readStage(storage,n){try{return JSON.parse(storage.getItem(stageKey(normalizeStage(n)))||'{}')||{};}catch{return {};}}
export function unlockedStage(storage){try{return normalizeStage(Number(storage.getItem('mh-neighborhood-unlocked')||1));}catch{return 1;}}
export function completeStage(storage,n){const next=Math.min(stageCount,normalizeStage(n)+1);storage.setItem('mh-neighborhood-unlocked',String(Math.max(unlockedStage(storage),next)));return next;}
export function chooseStage(storage,n){n=normalizeStage(n);if(n>unlockedStage(storage))return false;storage.setItem('mh-neighborhood-current',String(n));return true;}
export const stageThemes=['الحارة','الحديقة','المرفأ','القرية','المدينة'];
// Progressively demanding construction objectives, not just renamed copies.
export function stageGoal(n){n=normalizeStage(n);if(n===1)return null;const step=n-2;return {kind:['bridge','homes','roads','trees','rails'][step%5],count:Math.min(12,1+Math.floor(step/5)),theme:stageThemes[step%5]};}
