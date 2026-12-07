import assert from 'node:assert/strict';
import {coreBounds,worldBounds,sectorRects,sectorKeys,regionAt,regions,safePosition,roadRects,mapMode,mapExtent,insideCore,inWorld,sectorSize} from './atlas.mjs';
assert.equal(worldBounds.x/coreBounds.x,10);assert.equal(worldBounds.z/coreBounds.z,10);
let area=0;
for(let i=-20;i<20;i++)for(let j=-20;j<20;j++)for(const r of sectorRects(i,j)){
 assert(r.x1>r.x0&&r.z1>r.z0);assert(inWorld(r.x0,r.z0)&&inWorld(r.x1,r.z1));assert(!insideCore((r.x0+r.x1)/2,(r.z0+r.z1)/2));area+=(r.x1-r.x0)*(r.z1-r.z0);
 for(const road of roadRects(r))assert(road.x0>=r.x0&&road.x1<=r.x1&&road.z0>=r.z0&&road.z1<=r.z1);
}
assert(Math.abs(area-(worldBounds.x*worldBounds.z-coreBounds.x*coreBounds.z)*4)<.001);
for(let x=-1400;x<=1400;x+=53)for(let z=-1300;z<=1300;z+=71){assert(sectorKeys(x,z,1).length<=9);assert(sectorKeys(x,z,2).length<=25);assert.equal(new Set(sectorKeys(x,z,2)).size,sectorKeys(x,z,2).length);}
for(const p of regions){assert(inWorld(p.x,p.z,1));assert(!insideCore(p.x,p.z));assert.equal(regionAt(p.x,p.z).title,p.title);assert.equal(mapMode(p),'world');assert(safePosition({...p,facing:0}));}
assert.equal(safePosition({x:0,z:0,facing:0},()=>true),null);assert.equal(safePosition({x:Infinity,z:0,facing:0}),null);assert.equal(safePosition({x:worldBounds.x,z:0,facing:0}),null);assert.equal(mapMode({x:0,z:0}),'center');assert.equal(mapMode({x:110,z:0}),'city');assert.equal(mapExtent('world').x,worldBounds.x);
