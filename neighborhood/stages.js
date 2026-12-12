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

// Deterministic construction witness for every generated objective set.
// It allocates non-overlapping board cells and reserves each home's entrance.
// This verifies that the authored counts can coexist on the actual 24x24 layout;
// it is not a substitute for a full interactive playthrough/pathfinding test.
const sceneryCells=new Set(['2,3','3,3','15,7','16,7','14,3','2,13','5,12','16,13','6,3','6,4','13,8']);
const cellId=([x,z])=>x+','+z;
function dryCandidates(){
 const cells=[];
 for(let z=0;z<24;z++)for(let x=0;x<24;x++){
  if(x>=7&&x<=9)continue;
  if(x>=17&&z>=15)continue; // avoid elevated terrain in every non-city theme
  if(sceneryCells.has(cellId([x,z])))continue;
  cells.push([x,z]);
 }
 return cells;
}
function constructionWitness(objectives){
 const used=new Set(),witness=[];
 const reserve=point=>{const id=cellId(point);if(used.has(id))return false;used.add(id);return true;};
 const dry=dryCandidates();
 for(const objective of objectives.filter(item=>item.kind==='bridge')){
  let placed=0;
  for(let z=0;z<24&&placed<objective.count;z++){
   const cells=[[7,z],[8,z],[9,z]];
   if(cells.some(point=>used.has(cellId(point))))continue;
   cells.forEach(reserve);witness.push({kind:'bridge',at:cells,pieces:['wood','wood','wood']});placed++;
  }
  if(placed!==objective.count)return null;
 }
 for(const objective of objectives.filter(item=>item.kind==='homes')){
  let placed=0;
  for(const [x,z] of dry){
   const home=[x,z],entrance=[x,z+1];
   if(z>=23||!dry.some(point=>point[0]===entrance[0]&&point[1]===entrance[1]))continue;
   if(used.has(cellId(home))||used.has(cellId(entrance)))continue;
   reserve(home);reserve(entrance);witness.push({kind:'homes',at:home,entrance,pieces:['door','roof']});placed++;
   if(placed===objective.count)break;
  }
  if(placed!==objective.count)return null;
 }
 for(const objective of objectives.filter(item=>!['bridge','homes'].includes(item.kind))){
  let placed=0;
  for(const point of dry){
   if(!reserve(point))continue;
   witness.push({kind:objective.kind,at:point,pieces:[({roads:'road',trees:'tree',rails:'rail'})[objective.kind]]});placed++;
   if(placed===objective.count)break;
  }
  if(placed!==objective.count)return null;
 }
 return witness;
}
export function stageFeasibility(n){
 n=normalizeStage(n);
 const theme=stageTheme(n),objectives=stageObjectives(n),witness=constructionWitness(objectives);
 const dryCapacity=dryCandidates().length;
 const capacity={bridge:24,homes:Math.floor(dryCapacity/2),roads:dryCapacity,trees:dryCapacity,rails:dryCapacity};
 const checks=objectives.map(objective=>{
  const witnessCount=witness?witness.filter(item=>item.kind===objective.kind).length:0;
  return {kind:objective.kind,count:objective.count,capacity:capacity[objective.kind]||0,witnessCount,
   valid:Boolean(witness)&&objective.count<=(capacity[objective.kind]||0)&&witnessCount===objective.count};
 });
 return {stage:n,theme,playable:theme>=0&&theme<stageThemes.length&&Boolean(witness)&&checks.every(check=>check.valid),checks,witness:witness||[]};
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
