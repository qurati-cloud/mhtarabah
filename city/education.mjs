import {connect} from '../auth/firebase.js';
export function roadLessons(config,texts={}) {
  if(Array.isArray(config?.ads)){
    const all=config.ads.filter(a=>a&&a.enabled!==false);
    const sequence=(Array.isArray(config.sequence)?config.sequence:[]).map(n=>config.ads[n-1]).filter(a=>a&&a.enabled!==false);
    return [...new Map((sequence.length?sequence:all).map(a=>({phrase:[a.line1,a.line2].filter(v=>typeof v==='string'&&v.trim()).join(' ').trim(),audio:typeof a.audio==='string'?a.audio:''})).filter(a=>a.phrase).map(a=>[a.phrase,a])).values()];
  }
  return [...new Set(Array.from({length:30},(_,i)=>texts['runner:roadPhrase:'+(i+1)]).filter(v=>typeof v==='string'&&v.trim()).map(v=>v.trim()))].map(phrase=>({phrase,audio:''}));
}
export async function loadRoadLessons(){
  const {data,db}=await connect();
  const [road,words]=await Promise.all([data.getDoc(data.doc(db,'siteContent','runner-road-boards')),data.getDoc(data.doc(db,'siteContent','texts'))]);
  const value=words.data()?.value??words.data()??{};
  return roadLessons(road.data()?.value,value);
}
export function nextLesson(items,seen){
  const remaining=items.find(a=>!seen.includes(a.phrase));
  return {item:remaining??items[0],seen:remaining?seen:[]};
}
export function numberSetting(value,fallback,min,max){
  if(value==null||String(value).trim()==='')return fallback;
  const n=Number(String(value??'').replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c)));
  return Number.isFinite(n)&&n>=min&&n<=max?Math.floor(n):fallback;
}
export async function loadQuranCatalog(){
  const response=await fetch(new URL('../quran-listen.html',import.meta.url));
  if(!response.ok)throw Error('catalog');
  const page=await response.text(),doc=new DOMParser().parseFromString(page,'text/html');
  const surahs=[...doc.querySelectorAll('#surah option')].map(o=>({id:Number(o.value),name:o.textContent.replace(/^\s*\d+\s*—\s*/,'').trim()}));
  if(surahs.length!==114||surahs.some((s,i)=>s.id!==i+1))throw Error('catalog');
  const match=page.match(/https:\/\/download\.quranicaudio\.com\/qdc\/[a-z_]+\/[a-z_]+\//);
  if(!match)throw Error('source');
  return {surahs,reader:doc.querySelector('#reciter')?.textContent.trim(),base:match[0]};
}
