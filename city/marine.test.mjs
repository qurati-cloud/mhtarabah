import assert from 'node:assert/strict';import {ports,islands,modes,seaWater,seaGround,marineAllowed,marineStep,canDock,cleanMarine,discoverSea,visitPort,species,findSpecies} from './marine.mjs';
for(const p of ports){assert(!seaWater(p.x,p.z));for(const mode of modes)assert(marineAllowed(p.wx,p.wz,mode));assert.equal(canDock(p.wx,p.wz).id,p.id);}
for(const a of islands){assert(!seaWater(a.x,a.z));for(const m of modes)assert(!marineAllowed(a.x,a.z,m));assert(seaGround(a.x,a.z)>0);}
for(const mode of modes)for(let i=0;i<80;i++){const p=marineStep({x:1211,z:0},Math.cos(i)*300,Math.sin(i)*300,mode);assert(marineAllowed(p.x,p.z,mode));}
const s=cleanMarine(null);for(const p of species){assert(marineAllowed(p.x,p.z,'diver'));assert.equal(findSpecies(p.x,p.z,p.y).id,p.id);assert(discoverSea(s,p.id));assert(!discoverSea(s,p.id));}
for(const p of ports){assert(visitPort(s,p.id));assert(!visitPort(s,p.id));}assert.equal(cleanMarine(s).seen.length,5);
