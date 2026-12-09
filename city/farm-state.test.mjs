import assert from 'node:assert/strict';
import {cleanFarm,plant,water,harvest,feed,collect,sellStock} from './farm-state.mjs';
const f=cleanFarm(null);assert.equal(f.plots.length,8);assert(plant(f,0,'wheat',100));assert(!plant(f,0,'tomato',100));assert(!harvest(f,0,1000,10,3));assert(water(f,0,100));assert(!water(f,0,101));assert(!harvest(f,0,109,10,3));assert(harvest(f,0,110,10,3));assert.equal(f.stock.wheat,3);assert(!harvest(f,0,110,10,3));assert(feed(f,'cow',110));assert(!collect(f,'cow',119,10));assert(collect(f,'cow',120,10));assert(!collect(f,'cow',121,10));assert.equal(sellStock(f,'wheat',2,5),10);assert.equal(f.stock.wheat,1);assert.equal(sellStock(f,'wheat',2,5),0);

import {farmContractOffer,acceptFarmContract,fulfillFarmContract} from './farm-state.mjs';
for(const kind of ['grower','keeper'])for(let rank=0;rank<4;rank++){
 const a=cleanFarm(null);
 for(let i=0;i<9;i++){
  const o=farmContractOffer(a,kind,rank,3,7,5,'order-'+i);
  assert.equal(o.qty,3+rank);assert.equal(o.reward,o.qty*7+5);
  assert(acceptFarmContract(a,o));assert(!acceptFarmContract(a,o));assert.equal(fulfillFarmContract(a,o.id),null);
  a.stock[o.product]=o.qty+2;assert.equal(fulfillFarmContract(a,'wrong'),null);
  const saved=cleanFarm(JSON.parse(JSON.stringify(a)));assert.equal(saved.contracts.active.id,o.id);
  assert.equal(fulfillFarmContract(a,o.id).reward,o.reward);assert.equal(a.stock[o.product],2);
  assert.equal(fulfillFarmContract(a,o.id),null);assert.equal(a.contracts.counts[kind],i+1);
 }
}
assert.equal(farmContractOffer(cleanFarm(null),'unknown',0,3,5,1,'a'),null);
assert.equal(farmContractOffer(cleanFarm(null),'grower',0,-1,5,1,'a'),null);

for(const id of ['', '   ', 'x'.repeat(101), 'bad'+String.fromCharCode(0)+'id', 'bad'+String.fromCharCode(127)+'id']){
 const offer=farmContractOffer(cleanFarm(null),'grower',0,2,4,1,id);
 assert.equal(offer,null);
 const restored=cleanFarm({contracts:{active:{id,kind:'grower',product:'wheat',qty:1,reward:5}}});
 assert.equal(restored.contracts.active,null);
}
for(const id of ['x'.repeat(100),'طلب-مزرعة-١']){
 const offer=farmContractOffer(cleanFarm(null),'grower',0,2,4,1,id);
 assert.equal(offer.id,id);
 const restored=cleanFarm({contracts:{active:offer}});
 assert.equal(restored.contracts.active.id,id);
}
