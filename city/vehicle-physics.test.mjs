import assert from 'node:assert/strict';
import {rect,overlaps,sweep} from './vehicle-physics.mjs';
const obstacle=rect(0,0,0,1,1.5),blocked=p=>overlaps(rect(p.x,p.z,p.angle,.9,1.45),obstacle);
for(const [x,z,dx,dz] of [[0,-10,0,20],[0,10,0,-20],[-10,0,20,0],[10,0,-20,0]]){const p=sweep({x,z,angle:0},dx,dz,0,blocked);assert(p.hit&&!blocked(p));}
assert(overlaps(rect(0,0,Math.PI/4,.9,1.45),rect(1,0,0,.9,1.45)));
assert(!overlaps(rect(0,0,0,.9,1.45),rect(3,0,0,.9,1.45)));
assert(sweep({x:0,z:-15,angle:0},0,30,0,p=>overlaps(rect(p.x,p.z,p.angle,.9,1.45),rect(0,0,0,4,.03))).hit);
assert(sweep({x:1.8,z:0,angle:0},0,0,Math.PI/2,p=>overlaps(rect(p.x,p.z,p.angle,.4,1.6),obstacle)).hit);
assert(!sweep({x:10,z:10,angle:0},1,1,.2,blocked).hit);
console.log('9 vehicle geometry checks passed');
