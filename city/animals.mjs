import {inWorld} from './atlas.mjs?v=347-rahhala';
export const animalSpecies=[
 {id:'cat',x:-1140,z:-400,price:15,product:null},
 {id:'bird',x:-1140,z:-370,price:10,product:null},
 {id:'chicken',x:-1140,z:400,price:12,product:'eggs'},
 {id:'duck',x:-1140,z:430,price:15,product:'duckEggs'},
 {id:'cow',x:850,z:520,price:60,product:'milkFarm'},
 {id:'sheep',x:880,z:520,price:35,product:'wool'},
 {id:'goat',x:910,z:520,price:30,product:'goatMilk'},
 {id:'horse',x:950,z:-520,price:80,product:null},
 {id:'zebra',x:-1140,z:-1040,price:0,product:null,reserve:true}
].map(a=>({...a,title:'animal_'+a.id,w:14,d:14,entry:{x:a.x,z:a.z+10}}));
export const animalServices=[{id:'vet',title:'animalVet',x:-1140,z:0},{id:'market',title:'animalMarket',x:850,z:560}];
export const animalPlaces=[...animalSpecies.map(a=>({title:a.title,x:a.entry.x,z:a.entry.z,outer:true,travel:true})),...animalServices.map(a=>({...a,outer:true,travel:true}))];
export const animalPoints=[...animalSpecies.map(a=>({kind:'animalPen',speciesId:a.id,x:a.entry.x,z:a.entry.z,range:3,life:true})),...animalServices.map(a=>({kind:'animalService',serviceId:a.id,x:a.x,z:a.z,range:3,life:true}))];
export const animalProducts=['eggs','duckEggs','milkFarm','wool','goatMilk'];
export const capacity=6;
export function animalFlat(x,z){let d=Infinity;for(const a of [...animalSpecies,...animalServices])d=Math.min(d,Math.hypot(x-a.x,z-a.z));const t=Math.max(0,Math.min(1,(d-19)/12));return t*t*(3-2*t);}
export function animalBlocked(x,z,margin=0){return animalSpecies.some(a=>Math.abs(x-a.x)<a.w/2+margin&&Math.abs(z-a.z)<a.d/2+margin)||animalServices.some(a=>Math.abs(x-a.x-6)<3+margin&&Math.abs(z-a.z)<2.5+margin);}
const bounded=(v,max)=>Number.isSafeInteger(v)&&v>=0?Math.min(max,v):0;
const safeName=v=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,24);
export function cleanAnimals(saved){
 const animals=[],ids=new Set(),stock={};for(const p of animalProducts)stock[p]=bounded(saved?.stock?.[p],9999);
 for(const a of Array.isArray(saved?.animals)?saved.animals:[]){if(!a||typeof a.id!=='string'||!a.id||a.id.length>100||/[\u0000-\u001f\u007f]/.test(a.id)||ids.has(a.id)||!animalSpecies.some(s=>s.id===a.species&&!s.reserve)||!['male','female'].includes(a.sex)||animals.filter(x=>x.species===a.species).length>=capacity)continue;
 ids.add(a.id);animals.push({id:a.id,species:a.species,sex:a.sex,name:safeName(a.name),young:a.young===true,care:bounded(a.care,100000),fed:a.fed===true,ready:bounded(a.ready,3),bredAt:bounded(a.bredAt,100000),checkups:bounded(a.checkups,100000)});}
 return {animals,stock,reserveSeen:saved?.reserveSeen===true};
}
export function adoptAnimal(s,species,sex,name,id,young=false){
 if(!animalSpecies.some(a=>a.id===species&&!a.reserve)||!['male','female'].includes(sex)||typeof id!=='string'||!id||id.length>100||/[\u0000-\u001f\u007f]/.test(id)||s.animals.some(a=>a.id===id)||s.animals.filter(a=>a.species===species).length>=capacity)return null;
 const a={id,species,sex,name:safeName(name),young,care:0,fed:false,ready:0,bredAt:0,checkups:0};s.animals.push(a);return a;
}
export function renameAnimal(s,id,name){const a=s.animals.find(a=>a.id===id);if(!a)return false;a.name=safeName(name);return true;}
export function careAnimal(s,id,kind){const a=s.animals.find(a=>a.id===id);if(!a||!['feed','brush','play','vet'].includes(kind))return false;if(kind==='feed'&&a.fed)return false;
 a.care=Math.min(100000,a.care+1);if(kind==='vet')a.checkups=Math.min(100000,a.checkups+1);if(kind==='feed'){a.fed=true;if(!a.young&&a.sex==='female'&&animalSpecies.find(p=>p.id===a.species)?.product)a.ready=1;}else if(kind!=='vet'&&a.fed&&!a.ready)a.fed=false;
 if(a.young&&a.care>=5){a.young=false;a.fed=false;}return true;
}
export function collectAnimal(s,id){const a=s.animals.find(a=>a.id===id),p=animalSpecies.find(p=>p.id===a?.species)?.product;if(!a||a.young||a.sex!=='female'||!p||a.ready<1||s.stock[p]>=9999)return false;s.stock[p]++;a.ready=0;a.fed=false;return true;}
export function breedAnimal(s,id,other,idNew,name,sex){const a=s.animals.find(a=>a.id===id),b=s.animals.find(a=>a.id===other);if(!a||!b||a===b||a.species!==b.species||a.sex===b.sex||a.young||b.young||a.care-a.bredAt<5||b.care-b.bredAt<5)return null;const baby=adoptAnimal(s,a.species,sex,name,idNew,true);if(!baby)return null;a.bredAt=a.care;b.bredAt=b.care;return baby;}
export function sellAnimalProduct(s,p,qty,price){if(!animalProducts.includes(p)||!Number.isSafeInteger(qty)||qty<1||s.stock[p]<qty||!Number.isSafeInteger(price)||price<0)return null;s.stock[p]-=qty;return qty*price;}
