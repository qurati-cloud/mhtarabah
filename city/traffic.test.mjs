import assert from 'node:assert/strict';
import {loopRoute,routePose,trafficAdvance} from './traffic.mjs';
const loop=loopRoute(-55,0,-22,0),p=routePose(loop,0);
assert(loop.total>100);assert.equal(routePose(loop,loop.total).x,p.x);assert.notEqual(routePose(loop,-1).z,p.z);assert(trafficAdvance(loop,0,0,.1,4,()=>false).speed>0);assert.equal(trafficAdvance(loop,0,3,.1,4,()=>true).speed,0);assert.equal(trafficAdvance(loop,0,3,.1,4,()=>true).distance,0);assert(trafficAdvance(loop,0,3,.1,4,()=>false).distance>0);
console.log('7 traffic checks passed');
