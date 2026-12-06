export const avatarIds=['mohammad','habiba','youngMan','youngWoman','father','mother'];
export const outfitDefaults={mohammad:['#193c83','#1c2b48'],habiba:['#d83694','#913568'],youngMan:['#3c786b','#373d42'],youngWoman:['#8c659f','#594360'],father:['#75644e','#3e342d'],mother:['#805d84','#392a43']};
export function cleanOutfit(id,value={},defaults=outfitDefaults){
  const base=defaults[id]??outfitDefaults.mohammad;
  const color=(v,fallback)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():fallback;
  return {cloth:color(value?.cloth,base[0]),shoes:color(value?.shoes,base[1]),style:['plain','trimmed','striped'].includes(value?.style)?value.style:'plain'};
}
export const familyTasks=['familyTable','familyTidy','familyReading','familyHelp'];
export function familyDone(state,day,key){return state?.[key]===day;}
export function finishFamily(state,day,key){if(!familyTasks.includes(key)||familyDone(state,day,key))return false;state[key]=day;return true;}
