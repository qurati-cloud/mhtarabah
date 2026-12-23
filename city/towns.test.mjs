import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {towns,townTitles,structures,roadside,chests,talkers,townBlocked,cleanTowns,openChest,strolls} from './towns.mjs';
import {terrainBlocked,isWater,groundHeight} from './terrain.mjs';
import {naturePoints} from './nature.mjs';
import {inWorld} from './atlas.mjs';
assert.equal(towns.length,4);assert(structures.length>1500);assert(roadside.length>1200);
for(const b of structures){assert(inWorld(b.x,b.z,4));assert(!isWater(b.x,b.z),b.style+' '+b.x+' '+b.z);}
for(let i=0;i<structures.length;i++)for(let j=i+1;j<structures.length;j++){const a=structures[i],b=structures[j];assert(!(Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.z-b.z)<(a.d+b.d)/2),a.style+' overlaps '+b.style);}
// Every person, treasure, tour stop and town street can be reached.
for(const p of [...chests,...talkers,...towns,...naturePoints])assert(!terrainBlocked(p.x,p.z,.3),(p.id??p.kind)+' blocked');
for(const a of towns)for(let z=a.z+36;z<a.z+84;z++)assert(!terrainBlocked(a.x,z,.3));
for(const b of structures.filter(b=>b.town&&towns.some(a=>a.id===b.town)))assert(groundHeight(b.x,b.z)<.05);
const house=structures.find(b=>b.style==='house');assert(townBlocked(house.x,house.z));assert(strolls.length>200);
const s=cleanTowns({chests:['bad',chests[0].id,chests[0].id]});assert.deepEqual(s.chests,[chests[0].id]);assert.equal(openChest(s,chests[0].id),null);
for(const c of chests.slice(1)){const r=openChest(s,c.id);assert(r);assert.equal(r.complete,r.found===chests.length);}
const text=readFileSync(new URL('./messages.js',import.meta.url),'utf8');
for(const t of townTitles){assert(text.includes('  '+t+':'));assert(text.includes('mapIcon_'+t+':'));}
for(const a of towns){assert(text.includes('natureIntro_'+a.id+':'));for(const k of a.steps){assert(text.includes('natureStep_'+k+':'));assert(text.includes('natureInfo_'+k+':'));}for(const i of [0,1])assert(text.includes('townTalk_'+a.id+'_'+i+':'));}
