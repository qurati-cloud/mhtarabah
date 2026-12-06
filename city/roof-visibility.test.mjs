import assert from 'node:assert/strict';
import {roofVisible,visibleFloor} from './roof-visibility.mjs';
const room={x:9,z:13,width:8.8,depth:7},p={floor:1,x:9,z:13};
assert(!roofVisible(room,p));assert(roofVisible(room,{...p,x:20}));assert(roofVisible(room,{...p,airborne:true}));assert(roofVisible(room,{...p,vehicle:true}));assert(roofVisible(room,{...p,floor:2}));assert(roofVisible(room,{...p,z:16.5},true));assert(!roofVisible(room,{...p,z:16.5},false));
assert(visibleFloor(3,1,false));assert(!visibleFloor(3,1,true));assert(visibleFloor(2,1,true,2));assert(!visibleFloor(3,1,true,2));assert(visibleFloor(3,3,true));assert(!visibleFloor(0,2,true));assert(visibleFloor(0,1,true,0));
console.log('14 roof visibility checks passed');
