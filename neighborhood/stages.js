// Independent locally saved stages; preserve the original save slot.
export const stageCount=1000;
export const stageKey=n=>n===1?'mh-neighborhood-v1':'mh-neighborhood-stage-'+n;
export function normalizeStage(n){return Number.isInteger(n)&&n>=1&&n<=stageCount?n:1;}
export function readStage(storage,n){try{return JSON.parse(storage.getItem(stageKey(normalizeStage(n)))||'{}')||{};}catch{return {};}}
export function unlockedStage(storage){try{return normalizeStage(Number(storage.getItem('mh-neighborhood-unlocked')||1));}catch{return 1;}}
export function completeStage(storage,n){n=normalizeStage(n);if(n>unlockedStage(storage))return unlockedStage(storage);const next=Math.max(unlockedStage(storage),Math.min(stageCount,n+1));storage.setItem('mh-neighborhood-unlocked',String(next));return next;}
export function chooseStage(storage,n){if(!Number.isInteger(n)||n<1||n>stageCount)return false;if(n>unlockedStage(storage))return false;storage.setItem('mh-neighborhood-current',String(n));return true;}
export const stageThemes=['الحارة','الغابة','الصحراء','الساحل','الثلج','المدينة'];
export function stageTheme(n){return n===1?0:Math.floor((normalizeStage(n)-2)/5)%stageThemes.length;}
export function stageGoal(n){n=normalizeStage(n);if(n===1)return null;const step=n-2,tier=Math.floor(step/5),kind=['bridge','homes','roads','trees','rails'][step%5];const difficulty=tier/199;const count=kind==='bridge'?1+Math.floor(difficulty*11):kind==='homes'?1+Math.floor(difficulty*23):5+Math.floor(difficulty*79);return {kind,count,theme:stageThemes[stageTheme(n)]};}
export function groundColor(theme,x,z){const palettes=[['#9caf77','#aabe85'],['#658b59','#729c60'],['#d4b47b','#e4c48b'],['#d5c299','#e4d5b3'],['#d9e7e9','#eef5f6'],['#919e9b','#a7b2ac']];const colors=palettes[theme]||palettes[0];return colors[(x+z)%2];}
export const skies=['#a9d5d6','#a9c9d0','#ead2a6','#a7dceb','#c9dcea','#b6cddd'];

 
// Conservative structural feasibility check for every generated stage.
// Limits are upper bounds of the 24x24 board, not a claim of automated playthrough.
const stageCapacity={bridge:24,homes:288,roads:576,trees:576,rails:576};
export function stageFeasibility(n){
 n=normalizeStage(n);
 const theme=stageTheme(n),objectives=stageObjectives(n);
 const checks=objectives.map(objective=>({
  kind:objective.kind,count:objective.count,
  capacity:stageCapacity[objective.kind]||0,
  valid:Number.isInteger(objective.count)&&objective.count>0&&
   objective.count<=(stageCapacity[objective.kind]||0)
 }));
 return {stage:n,theme,playable:theme>=0&&theme<stageThemes.length&&checks.every(check=>check.valid),checks};
}

// Keep original primary targets; add complementary tasks in later stages.
export function stageObjectives(n){
 const primary=stageGoal(n);if(!primary)return [];
 const objectives=[primary];if(n<201)return objectives;
 const kinds=['bridge','homes','roads','trees','rails'];
 const i=kinds.indexOf(primary.kind),tier=Math.floor((n-201)/100);
 const extra=kinds[(i+1+tier%4)%5];
 const target=kind=>kind==='bridge'?1:kind==='homes'?1+Math.floor(tier/3):3+tier*2;
 objectives.push({kind:extra,count:target(extra)});
 if(n>=701){const third=kinds.find(k=>k!==primary.kind&&k!==extra&&k!=='bridge');objectives.push({kind:third,count:target(third)});}
 return objectives;
}
