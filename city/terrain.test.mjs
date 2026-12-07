import assert from 'node:assert/strict';
import {river,lake,tunnels,terrainSites,groundHeight,surfaceHeight,isWater,isBridge,terrainBlocked,terrainVehicleBlocked,gradeBlocked} from './terrain.mjs';
import {coreBounds,worldBounds,outerRoads,regions} from './atlas.mjs';
for(const p of [...regions,...terrainSites]){assert(!terrainBlocked(p.x,p.z));assert(Number.isFinite(surfaceHeight(p.x,p.z)));}
for(const z of outerRoads.horizontal){assert(isBridge(river.x,z));assert.equal(surfaceHeight(river.x,z),0);assert(!terrainBlocked(river.x,z));assert(!terrainVehicleBlocked(river.x,z,Math.PI/2,1.02,1.47));assert(terrainBlocked(river.x,z+5));}
assert(isWater(lake.x,lake.z));assert(terrainBlocked(lake.x,lake.z));assert(groundHeight(lake.x,lake.z)<-2);
for(const t of tunnels){assert(!terrainBlocked(t.x,t.z));assert(terrainBlocked(t.x+(t.axis==='z'?4:0),t.z+(t.axis==='x'?4:0)));}
for(let x=-1400;x<=1400;x+=20)for(let z=-1300;z<=1300;z+=20){assert(Number.isFinite(groundHeight(x,z)));assert(surfaceHeight(x,z)>=0);if(Math.abs(x)<=coreBounds.x&&Math.abs(z)<=coreBounds.z)assert.equal(surfaceHeight(x,z),0);}
for(const x of outerRoads.vertical)for(let z=-1300;z<=1300;z+=10)assert.equal(surfaceHeight(x,z),0);
for(const z of outerRoads.horizontal)for(let x=-1400;x<=1400;x+=10)assert.equal(surfaceHeight(x,z),0);
assert(terrainBlocked(worldBounds.x+1,0));assert(!gradeBlocked(0,0,1,0));assert(groundHeight(795,-920)>18);
