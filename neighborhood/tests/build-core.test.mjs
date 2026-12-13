import test from 'node:test';
import assert from 'node:assert/strict';
import {
  stageCount, normalizeStage, stageGoal, stageObjectives, stageTheme,
  stageKey, unlockedStage, chooseStage, completeStage, stageFeasibility
} from '../stages.js';
import { size, levels, key, pieces, loadBoard, height, surface, path, water, facilityAt, rankResidentFacilities, reachableResidentFacilities, availableResidentRoutes, claimFacilitySeat, residentIsSeated, residentGroundOffset, residentWalkCycle, residentRenderPosition, residentRenderCell, residentHeading, spreadResidentPositions, residentRouteChoices, residentDisplayPosition, residentActivity, railTransitState, residentRailState, residentRailSeatOffset, residentRailSeatPosition, residentRailWorldPosition, railCarriageCapacity, residentPopulationCapacity, residentRailBoardingOrder, railCarriageCount, railTrainCapacity, residentRailConsistSeat, residentRailConsistBoardingOrder, residentRailConsistPosition, residentRailCarriagePosition, railPathPositionAtDistance, residentRailCarriagePathPosition, residentRailConsistPathPosition } from '../model.js';

test('the stage catalog is bounded and every playable stage has valid objectives', () => {
  assert.equal(stageCount, 1000);
  assert.equal(normalizeStage(0), 1);
  assert.equal(normalizeStage(1001), 1);
  assert.equal(normalizeStage(1000), 1000);
  assert.equal(stageGoal(1), null);
  for (let n = 2; n <= stageCount; n++) {
    const goal = stageGoal(n);
    const objectives = stageObjectives(n);
    assert.ok(goal && ['bridge', 'homes', 'roads', 'trees', 'rails'].includes(goal.kind), `stage ${n} goal`);
    assert.ok(objectives.length >= 1 && objectives.length <= 3, `stage ${n} objective count`);
    for (const objective of objectives) {
      assert.ok(Number.isInteger(objective.count) && objective.count > 0, `stage ${n} objective count value`);
      assert.ok(['bridge', 'homes', 'roads', 'trees', 'rails'].includes(objective.kind), `stage ${n} objective kind`);
    }
    assert.ok(stageTheme(n) >= 0 && stageTheme(n) <= 5, `stage ${n} theme`);
  }
});

test('all 1000 stages have a concrete non-overlapping construction witness',()=>{
 for(let stage=1;stage<=stageCount;stage++){
  const result=stageFeasibility(stage);
  assert.equal(result.stage,stage);
  assert.equal(result.playable,true,'stage '+stage+' has no construction witness: '+JSON.stringify(result.checks));
  assert.ok(result.theme>=0&&result.theme<6);
  assert.ok(result.checks.length<=3);
  const occupied=new Set();
  for(const item of result.witness){
   assert.ok(['bridge','homes','roads','trees','rails'].includes(item.kind));
   assert.deepEqual(item.pieces,item.kind==='bridge'?['wood','wood','wood']:item.kind==='homes'?['door','roof']:[({roads:'road',trees:'tree',rails:'rail'})[item.kind]]);
   const cells=item.kind==='bridge'?item.at:[item.at,...(item.kind==='homes'?[item.entrance]:[])];
   for(const point of cells){
    assert.ok(Array.isArray(point)&&point.length===2&&point.every(v=>Number.isInteger(v)&&v>=0&&v<24),'stage '+stage+' invalid witness cell');
    const id=point.join(',');
    assert.ok(!occupied.has(id),'stage '+stage+' overlapping placement '+id);
    occupied.add(id);
    if(item.kind!=='bridge')assert.ok(point[0]<7||point[0]>9,'stage '+stage+' dry placement on water');
   }
   if(item.kind==='bridge'){
    assert.equal(item.at.length,3);
    assert.deepEqual(item.at.map(point=>point[0]),[7,8,9]);
   }
   if(item.kind==='homes'){
    assert.deepEqual(item.entrance,[item.at[0],item.at[1]+1]);
    assert.ok(item.at[1]<23);
   }
  }
  for(const check of result.checks){
   assert.ok(check.count>0&&check.count<=check.capacity,'stage '+stage+' '+check.kind+' exceeds board capacity');
   assert.equal(check.witnessCount,check.count,'stage '+stage+' '+check.kind+' witness count');
   assert.equal(result.witness.filter(item=>item.kind===check.kind).length,check.count);
  }
 }
});

test('stage unlock progression cannot skip locked stages or regress progress', () => {
  const values = new Map();
  const storage = { getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)) };
  assert.equal(unlockedStage(storage), 1);
  assert.equal(chooseStage(storage, 2), false);
  assert.equal(completeStage(storage, 1), 2);
  assert.equal(chooseStage(storage, 2), true);
  assert.equal(completeStage(storage, 2), 3);
  assert.equal(completeStage(storage, 1), 3);
  assert.equal(values.get('mh-neighborhood-current'), '2');
  assert.equal(stageKey(1), 'mh-neighborhood-v1');
  assert.equal(stageKey(2), 'mh-neighborhood-stage-2');
});

test('saved construction rejects malformed, unsupported, out-of-bounds and unsupported-height blocks', () => {
  const board = loadBoard([
    ['1,1,0', 'wood'], ['1,1,1', 'brick'], ['1,1,3', 'stone'],
    ['24,1,0', 'wood'], ['2,2,0', 'unknown'], ['not-a-cell', 'wood'],
    ['2,2,0'], null
  ]);
  assert.equal(board.size, 2);
  assert.equal(board.get(key(1, 1, 0)), 'wood');
  assert.equal(board.get(key(1, 1, 1)), 'brick');
  assert.equal(board.has(key(1, 1, 3)), false);
  assert.ok(height(board, 1, 1) <= levels);
  assert.ok(Object.hasOwn(pieces, 'wood'));
  assert.equal(size, 24);
});

test('ground and path rules keep water impassable until a supported crossing is built', () => {
  assert.equal(water(8, 8), true);
  assert.equal(surface(new Map(), 8, 8), null);
  assert.deepEqual(path(new Map(), [6, 8], [10, 8]), []);
  const bridge = new Map();
  for (const x of [7, 8, 9]) bridge.set(key(x, 8, 0), 'wood');
  assert.ok(surface(bridge, 8, 8) !== null);
  assert.ok(path(bridge, [6, 8], [10, 8]).length > 0);
});


test('reachable resident facilities search past the nearest blocked destinations before applying the cap',()=>{
 const facilities=Array.from({length:32},(_,index)=>({type:'tree',point:[1,1],id:'blocked-'+index}));
 facilities.push({type:'bench',point:[2,1],at:[2,0],id:'reachable'});
 const result=reachableResidentFacilities([0,0],facilities,
  facility=>facility.id==='reachable'?[[1,0],[2,0]]:[],32);
 assert.equal(result.length,1);
 assert.equal(result[0].facility.id,'reachable');
 assert.deepEqual(result[0].path,[[1,0],[2,0]]);
 assert.deepEqual(reachableResidentFacilities([0,0],facilities,()=>[],32),[]);
 assert.deepEqual(reachableResidentFacilities([0,0],facilities,null,32),[]);
});

test('resident facility lookup only activates on exposed built facilities beside walkable ground',()=>{
 const board=new Map();board.set(key(5,5,0),'bench');
 assert.deepEqual(facilityAt(board,[5,6]),{type:'bench',at:[5,5]});
 board.set(key(5,5,1),'wood');assert.equal(facilityAt(board,[5,6]),null);
 board.set(key(5,5,1),'bench');assert.deepEqual(facilityAt(board,[5,6]),{type:'bench',at:[5,5]});
 assert.equal(facilityAt(board,null),null);
});


test('crowd spacing ignores malformed occupants when calculating deterministic offsets',()=>{
 const pair=spreadResidentPositions([{x:4,z:4,moving:true},{x:4,z:4,moving:true}]);
 const withInvalid=spreadResidentPositions([null,{x:NaN,z:4,moving:true},{x:4,z:4,moving:true},{x:4,z:4,moving:true}]);
 assert.deepEqual(withInvalid.slice(2),pair);
 assert.equal(withInvalid[0],null);
 assert.ok(Number.isNaN(withInvalid[1].x));
 assert.deepEqual(spreadResidentPositions([null,undefined,7],0),[null,undefined,7]);
 const seated=spreadResidentPositions([{x:4,z:4,sitting:true},{x:4,z:4,moving:true},null]);
 assert.deepEqual(seated[1],spreadResidentPositions([{x:4,z:4,sitting:true},{x:4,z:4,moving:true}])[1]);
});

test('resident headings face cardinal routes and reverse correctly',()=>{
 assert.equal(residentHeading([2,2],[3,2]),Math.PI/2);
 assert.equal(residentHeading([2,2],[1,2]),-Math.PI/2);
 assert.equal(residentHeading([2,2],[2,3]),0);
 assert.equal(residentHeading([2,2],[2,1]),Math.PI);
 assert.equal(residentHeading([2,2],[3,2],true),-Math.PI/2);
 assert.equal(residentHeading([2,2],[2,2]),null);
 assert.equal(residentHeading(null,[2,2]),null);
});

test('resident seat reservations enforce one occupant per exposed bench and allow distinct benches',()=>{
 const occupied=new Set();
 const benchA={type:'bench',at:[5,5]}, benchB={type:'bench',at:[6,5]};
 assert.equal(claimFacilitySeat(occupied,benchA),true);
 assert.equal(claimFacilitySeat(occupied,benchA),false);
 assert.equal(claimFacilitySeat(occupied,benchB),true);
 assert.equal(claimFacilitySeat(occupied,{type:'fountain',at:[7,5]}),false);
 assert.equal(claimFacilitySeat(occupied,null),false);
 assert.equal(occupied.size,2);
});


test('resident facility lookup skips occupied benches and finds a second available seat',()=>{
 const board=new Map();
 board.set(key(5,5,0),'bench');board.set(key(5,7,0),'bench');
 const occupied=new Set(['5,5']);
 assert.deepEqual(facilityAt(board,[5,6],occupied),{type:'bench',at:[5,7]});
 assert.equal(facilityAt(board,[5,6],new Set(['5,5','5,7'])),null);
 assert.deepEqual(facilityAt(board,[5,6],new Set()),{type:'bench',at:[5,7]});
});

test('resident render anchor is shared and follows the exact trailing-carriage seat',()=>{
 const rider={riding:true,x:8,z:8,seatIndex:17,heading:Math.PI/2,seatPosition:{x:6.25,z:8.75}};
 assert.deepEqual(residentRenderPosition(rider),{x:6.25,z:8.75});
 const fallback={riding:true,x:8,z:8,seatIndex:17,heading:Math.PI/2};
 assert.deepEqual(residentRenderPosition(fallback),residentRailConsistPosition([8,8],17,Math.PI/2));
 assert.deepEqual(residentRenderPosition({x:2,z:3}),{x:2.29,z:3.29});
 assert.equal(residentRenderPosition({riding:true,x:2,z:3,seatIndex:99,heading:0}),null);
 assert.equal(residentRenderPosition(null),null);
});

test('train passengers are grouped by their own carriage seat cell for correct draw depth',()=>{
 const lead={riding:true,x:8.1,z:8.1,seatPosition:{x:8.2,z:8.2}};
 const rear={riding:true,x:8.1,z:8.1,seatPosition:{x:6.9,z:8.2}};
 assert.deepEqual(residentRenderCell(lead),[8,8]);
 assert.deepEqual(residentRenderCell(rear),[6,8]);
 assert.deepEqual(residentRenderCell({x:3.2,z:4.8}),[3,5]);
 assert.equal(residentRenderCell({riding:true,x:2,z:2,seatIndex:99,heading:0}),null);
 assert.equal(residentRenderCell(null),null);
});

test('residents and passengers both use seated poses in every renderer',()=>{
  assert.equal(residentIsSeated({sitting:true}),true);
  assert.equal(residentIsSeated({riding:true,activity:'riding'}),true);
  assert.equal(residentIsSeated({moving:true,riding:false}),false);
  assert.equal(residentIsSeated(null),false);
});

test('resident ground anchors lift seated bench users and train passengers to seat height',()=>{
  assert.equal(residentGroundOffset({sitting:true}),.55);
  assert.equal(residentGroundOffset({riding:true,moving:true}),.55);
  assert.equal(residentGroundOffset({moving:true}),0);
  assert.equal(residentGroundOffset(null),0);
});

test('walking animation never bobs or swings seated bench users or moving train passengers',()=>{
 assert.equal(residentWalkCycle({moving:true,riding:true},550),0);
 assert.equal(residentWalkCycle({moving:true,sitting:true},550),0);
 assert.equal(residentWalkCycle({moving:false,riding:false},550),0);
 assert.equal(residentWalkCycle({moving:true,riding:false},0),0);
 assert.ok(Math.abs(residentWalkCycle({moving:true,riding:false},Math.PI*55)-1)<1e-12);
 assert.equal(residentWalkCycle({moving:true},550,0),0);
});

test('resident crowd spacing separates co-located models deterministically without mutating route records',()=>{
 const source=[{x:4.2,z:7.4,index:0},{x:4.2,z:7.4,index:1},{x:4.2,z:7.4,index:2}];
 const first=spreadResidentPositions(source),second=spreadResidentPositions(source);
 assert.equal(first.length,3);assert.deepEqual(first,second);
 assert.deepEqual(source,[{x:4.2,z:7.4,index:0},{x:4.2,z:7.4,index:1},{x:4.2,z:7.4,index:2}]);
 assert.equal(new Set(first.map(person=>person.x+','+person.z)).size,3);
 assert.ok(first.every(person=>Math.hypot(person.x-4.2,person.z-7.4)<0.23));
 assert.deepEqual(spreadResidentPositions([{x:1,z:2}]),[{x:1,z:2}]);
 assert.deepEqual(spreadResidentPositions(null),[]);
});


test('resident facility ranking retains destinations beyond the former eight-item cutoff',()=>{
 const facilities=Array.from({length:14},(_,i)=>({type:'bench',point:[5+i,6]}));
 const ranked=rankResidentFacilities([5,5],facilities,32);
 assert.equal(ranked.length,14);
 assert.equal(ranked[13],facilities[13]);
 assert.deepEqual(rankResidentFacilities([5,5],facilities,4),facilities.slice(0,4));
 assert.deepEqual(rankResidentFacilities(null,facilities),[]);
 assert.deepEqual(rankResidentFacilities([5,5],[{type:'door',point:[5,6]}]),[]);
});


test('resident route selection skips claimed benches but keeps alternate destinations',()=>{
 const near={path:[[1,1],[2,1]],facility:{type:'bench',at:[2,2]}};
 const far={path:[[1,1],[1,2],[1,3]],facility:{type:'bench',at:[1,4]}};
 const market={path:[[1,1],[0,1]],facility:null};
 const occupied=new Set(['2,2']);
 assert.deepEqual(availableResidentRoutes([near,far,market],occupied),[far,market]);
 assert.deepEqual(availableResidentRoutes([near],new Set(['2,2'])),[]);
 assert.deepEqual(availableResidentRoutes([near,far],new Set()),[near,far]);
 assert.deepEqual(availableResidentRoutes([[1,1],[2,1]],occupied),[[1,1],[2,1]]);
 assert.deepEqual(availableResidentRoutes(null,occupied),[]);
 const malformedSeat={path:[[1,1],[2,1]],facility:{type:'bench'}};
 assert.deepEqual(availableResidentRoutes([malformedSeat,market],new Set()),[market]);
 assert.deepEqual(availableResidentRoutes([{path:near.path,facility:{type:'fountain'}}],new Set()),[{path:near.path,facility:{type:'fountain'}}]);
});


test('resident destination facility carries the bench cell used by seat reservation',()=>{
 const destination={point:[5,6],type:'bench',at:[5,5]};
 const occupied=new Set();
 assert.equal(claimFacilitySeat(occupied,destination),true);
 assert.equal(claimFacilitySeat(occupied,destination),false);
 assert.deepEqual([...occupied],['5,5']);
 assert.equal(claimFacilitySeat(occupied,{...destination,type:'fountain'}),false);
});


test('resident route normalization keeps residents safe when no reachable path exists',()=>{
 assert.deepEqual(residentRouteChoices([], {path:[],facility:null}),[]);
 assert.deepEqual(residentRouteChoices(null, {path:[],facility:null}),[]);
 const route={path:[[2,2],[3,2]],facility:null};
 assert.deepEqual(residentRouteChoices([],route),[route]);
 assert.deepEqual(residentRouteChoices([route],null),[route]);
 assert.deepEqual(residentRouteChoices([{path:{},facility:null},route],null),[route]);
 assert.deepEqual(residentRouteChoices([],[[2,2],[3,2]]),[{path:[[2,2],[3,2]],facility:null}]);
});


test('resident route normalization falls back when every generated alternative is malformed',()=>{
 const fallback={path:[[4,4],[4,5]],facility:{type:'bench',at:[4,6]}};
 assert.deepEqual(residentRouteChoices([{path:[],facility:null},{path:[[1,1]],facility:null},{path:'broken'}],fallback),[fallback]);
 assert.deepEqual(residentRouteChoices([{path:[[1,1],[2,1]],facility:null}],fallback),[{path:[[1,1],[2,1]],facility:null}]);
 assert.deepEqual(residentRouteChoices([{path:[[1,1],[2,1]],facility:null}],null),[{path:[[1,1],[2,1]],facility:null}]);
 assert.deepEqual(residentRouteChoices([{path:[],facility:null}],{path:[],facility:null}),[]);
});

test('crowd spacing moves a lone walker away from a seated resident without moving the seat occupant',()=>{
 const seated={x:8,z:6,sitting:true,seat:'bench-1'};
 const walker={x:8,z:6,moving:true};
 const result=spreadResidentPositions([seated,walker]);
 assert.deepEqual(result[0],seated);
 assert.ok(Math.hypot(result[1].x-8,result[1].z-6)>0.1);
 assert.deepEqual([walker.x,walker.z],[8,6],'input walker is not mutated');
});
test('crowd spacing preserves a lone unanchored resident and safely ignores invalid coordinates',()=>{
 const lone={x:3,z:4,moving:true};
 assert.deepEqual(spreadResidentPositions([lone]),[lone]);
 const invalid={x:NaN,z:Infinity,moving:true};
 const result=spreadResidentPositions([{x:1,z:1,sitting:true},invalid]);
 assert.ok(Number.isNaN(result[1].x));
 assert.equal(result[1].z,Infinity);
});

test('seated residents render on their reserved bench cell instead of the approach tile',()=>{
 const bench={type:'bench',at:[8,6]};
 assert.deepEqual(residentDisplayPosition([7,6],bench,true),{x:8,z:6});
 assert.deepEqual(residentDisplayPosition([7,6],{type:'fountain',at:[8,6]},false),{x:7,z:6});
 assert.deepEqual(residentDisplayPosition([7,6],bench,false),{x:7,z:6});
 assert.equal(residentDisplayPosition(null,bench,true),null);
});


test('rail seat geometry rejects invalid passenger indices and non-finite headings',()=>{
 for(const index of [-1,railCarriageCapacity,1.5,NaN]){
  assert.equal(residentRailSeatOffset(index),null);
  assert.equal(residentRailSeatPosition(index,0),null);
  assert.equal(residentRailWorldPosition([4,8],index,0),null);
 }
 for(const heading of [NaN,Infinity,-Infinity]){
  assert.equal(residentRailSeatPosition(0,heading),null);
  assert.equal(residentRailWorldPosition([4,8],0,heading),null);
 }
 for(let index=0;index<railCarriageCapacity;index++){
  const position=residentRailWorldPosition([4,8],index,Math.PI/2);
  assert.ok(Number.isFinite(position.x)&&Number.isFinite(position.z));
 }
});

test('resident crowd spacing keeps train passengers anchored to the shared train position',()=>{
 const passengerA={x:4.25,z:8.5,index:0,riding:true,activity:'riding'};
 const passengerB={x:4.25,z:8.5,index:1,riding:true,activity:'riding'};
 const walkerA={x:4.25,z:8.5,index:2,riding:false};
 const walkerB={x:4.25,z:8.5,index:3,riding:false};
 const spaced=spreadResidentPositions([passengerA,passengerB,walkerA,walkerB]);
 assert.deepEqual(spaced[0],passengerA);
 assert.deepEqual(spaced[1],passengerB);
 assert.notDeepEqual(spaced[2],walkerA);
 assert.notDeepEqual(spaced[3],walkerB);
});

test('resident crowd spacing never moves a seated resident away from the reserved seat',()=>{
 const seated={x:8,z:6,index:0,sitting:true,facility:{type:'bench',at:[8,6]}};
 const walkerA={x:8,z:6,index:1,sitting:false};
 const walkerB={x:8,z:6,index:2,sitting:false};
 const spaced=spreadResidentPositions([seated,walkerA,walkerB]);
 assert.deepEqual(spaced[0],seated);
 assert.notDeepEqual(spaced[1],walkerA);
 assert.notDeepEqual(spaced[2],walkerB);
 assert.equal(new Set(spaced.slice(1).map(person=>person.x+','+person.z)).size,2);
 const loneWalker=spreadResidentPositions([seated,walkerA]);
 assert.deepEqual(loneWalker[0],seated);
 assert.notDeepEqual(loneWalker[1],walkerA);
 assert.ok(Math.hypot(loneWalker[1].x-seated.x,loneWalker[1].z-seated.z)>0.1);
});


test('resident route normalization rejects disconnected, diagonal and out-of-bounds paths',()=>{
 const fallback={path:[[4,4],[4,5]],facility:null};
 const malformed=[
  {path:[[1,1],[3,1]],facility:null},
  {path:[[1,1],[2,2]],facility:null},
  {path:[[1,1],[24,1]],facility:null},
  {path:[[1,1],[2,1],[2,3]],facility:null}
 ];
 assert.deepEqual(residentRouteChoices(malformed,fallback),[fallback]);
 assert.deepEqual(residentRouteChoices([{path:[[1,1],[2,1]],facility:null}],fallback),[{path:[[1,1],[2,1]],facility:null}]);
});


test('resident routes require movement and fall back from one-cell generated paths',()=>{
 const fallback={path:[[4,4],[4,5]],facility:{type:'bench',at:[4,6]}};
 assert.deepEqual(residentRouteChoices([{path:[[1,1]],facility:null}],fallback),[fallback]);
 assert.deepEqual(residentRouteChoices([{path:[[1,1],[2,1]],facility:null}],fallback),[{path:[[1,1],[2,1]],facility:null}]);
 assert.deepEqual(residentRouteChoices([{path:[[1,1]]}],null),[]);
});


test('resident facility activity is explicit and stable for both renderers',()=>{
 assert.equal(residentActivity({type:'bench'},true,true,false),'resting');
 assert.equal(residentActivity({type:'fountain'},false,true,false),'fountain');
 assert.equal(residentActivity({type:'tree'},false,true,false),'tree');
 assert.equal(residentActivity(null,false,false,true),'walking');
 assert.equal(residentActivity(null,false,false,false),'home');
 assert.equal(residentActivity(null,false,true,false),'visiting');
});

test('single-carriage boarding rotates fairly across the full resident population',()=>{
 assert.deepEqual(residentRailBoardingOrder(0,0),[]);
 assert.deepEqual(residentRailBoardingOrder(16,0),Array.from({length:16},(_,i)=>i));
 const first=residentRailBoardingOrder(32,0);
 const second=residentRailBoardingOrder(32,1);
 assert.equal(first.length,16);
 assert.equal(second.length,16);
 assert.equal(new Set(first).size,16);
 assert.equal(new Set(second).size,16);
 assert.equal(first.filter(index=>second.includes(index)).length,0);
 assert.deepEqual([...first,...second].sort((a,b)=>a-b),Array.from({length:32},(_,i)=>i));
 assert.deepEqual(residentRailBoardingOrder(32,2),first);
 assert.deepEqual(residentRailBoardingOrder(32,-1),second);
 const smallerFirst=residentRailBoardingOrder(20,0);
 const smallerSecond=residentRailBoardingOrder(20,1);
 assert.deepEqual(smallerFirst,Array.from({length:16},(_,i)=>i));
 assert.deepEqual(smallerSecond,[16,17,18,19,0,1,2,3,4,5,6,7,8,9,10,11]);
 assert.equal(residentRailBoardingOrder(20,2).length,16);
 assert.deepEqual(residentRailBoardingOrder(32,NaN),[]);
});

test('carriage centers are separated behind the train and reject invalid carriage indexes',()=>{
 const point=[8,8],spacing=1.15;
 for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const first=residentRailCarriagePosition(point,0,heading,spacing);
  const second=residentRailCarriagePosition(point,1,heading,spacing);
  assert.ok(first&&second);
  assert.ok(Math.abs(Math.hypot(second.x-first.x,second.z-first.z)-spacing)<1e-10);
  assert.equal(first.carriageIndex,0);assert.equal(second.carriageIndex,1);
 }
 assert.equal(residentRailCarriagePosition(point,-1),null);
 assert.equal(residentRailCarriagePosition(point,2),null);
 assert.equal(residentRailCarriagePosition(null,0),null);
 assert.equal(residentRailCarriagePosition(point,0,NaN),null);
});
test('two-carriage consist assigns stable independent seats and positions for all residents',()=>{
 assert.equal(railCarriageCount,2);assert.equal(railTrainCapacity,32);
 const seats=Array.from({length:32},(_,i)=>residentRailConsistSeat(i));
 assert.equal(new Set(seats.map(s=>s.carriageIndex+':'+s.seatIndex)).size,32);
 assert.deepEqual(seats[15],{carriageIndex:0,seatIndex:15});
 assert.deepEqual(seats[16],{carriageIndex:1,seatIndex:0});
 assert.deepEqual(seats[31],{carriageIndex:1,seatIndex:15});
 assert.equal(residentRailConsistSeat(-1),null);assert.equal(residentRailConsistSeat(32),null);
 for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  const positions=Array.from({length:32},(_,i)=>residentRailConsistPosition([8,8],i,heading));
  assert.ok(positions.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)));
  assert.equal(new Set(positions.map(p=>p.x.toFixed(5)+','+p.z.toFixed(5))).size,32);
 }
 assert.equal(residentRailConsistPosition([1,1],0,NaN),null);
});
test('two-carriage boarding order covers up to 32 residents without duplicates',()=>{
 const order=residentRailConsistBoardingOrder(32,0);
 assert.equal(order.length,32);assert.equal(new Set(order).size,32);
 assert.deepEqual(order,Array.from({length:32},(_,i)=>i));
 assert.deepEqual(residentRailConsistBoardingOrder(20,0),Array.from({length:20},(_,i)=>i));
 assert.deepEqual(residentRailConsistBoardingOrder(0,0),[]);
 assert.deepEqual(residentRailConsistBoardingOrder(32,NaN),[]);
});
test('two-carriage boarding assigns every supported resident without duplicate seats',()=>{
 const gcd=(a,b)=>b?gcd(b,a%b):a;
 for(let population=1;population<=residentPopulationCapacity;population++){
  const cycleLength=population<=railTrainCapacity?1:population/gcd(population,railTrainCapacity);
  const rides=Array(population).fill(0);
  for(let cycle=0;cycle<cycleLength;cycle++){
   const order=residentRailConsistBoardingOrder(population,cycle);
   assert.equal(order.length,Math.min(population,railTrainCapacity),'population '+population+', cycle '+cycle);
   assert.equal(new Set(order).size,order.length);
   for(const resident of order)rides[resident]++;
  }
  assert.ok(rides.every(count=>count===rides[0]),'unequal ride frequency for population '+population+': '+rides);
 }
});

test('resident carriage seat offsets are deterministic, distinct and bounded',()=>{
 const seats=Array.from({length:16},(_,index)=>residentRailSeatOffset(index));
 assert.equal(new Set(seats.map(({x,z})=>x+','+z)).size,16);
 assert.ok(seats.every(({x,z})=>Math.abs(x)<=.361&&Math.abs(z)<=.361));
 assert.equal(residentRailSeatOffset(-1),null);
 assert.equal(residentRailSeatOffset(1.5),null);
 assert.equal(residentRailSeatOffset(16),null);
 assert.equal(residentRailSeatOffset(160),null);
});

test('both resident views use the same centered rail seat world position',()=>{
 const center=residentRailWorldPosition([4,7],0,0);
 assert.deepEqual(center,{x:4.5+residentRailSeatPosition(0,0).x,z:7.5+residentRailSeatPosition(0,0).z});
 for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2,Math.PI/4])for(let seat=0;seat<railCarriageCapacity;seat++){
  const world=residentRailWorldPosition([4,7],seat,heading),offset=residentRailSeatPosition(seat,heading);
  assert.ok(Math.abs(world.x-(4.5+offset.x))<1e-12);
  assert.ok(Math.abs(world.z-(7.5+offset.z))<1e-12);
  assert.ok(Math.hypot(world.x-4.5,world.z-7.5)<.5);
 }
 assert.equal(residentRailWorldPosition(null,0),null);
});

test('rail passenger seat positions rotate with the train heading in both renderers',()=>{
 const base=residentRailSeatPosition(0,0);
 const quarter=residentRailSeatPosition(0,Math.PI/2);
 const half=residentRailSeatPosition(0,Math.PI);
 assert.ok(Math.abs(quarter.x-base.z)<1e-10);
 assert.ok(Math.abs(quarter.z+base.x)<1e-10);
 assert.ok(Math.abs(half.x+base.x)<1e-10);
 assert.ok(Math.abs(half.z+base.z)<1e-10);
 for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2,Math.PI/4]){
  const seats=Array.from({length:railCarriageCapacity},(_,index)=>residentRailSeatPosition(index,heading));
  assert.equal(new Set(seats.map(({x,z})=>x.toFixed(8)+','+z.toFixed(8))).size,railCarriageCapacity);
  assert.ok(seats.every(({x,z})=>Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=.361&&Math.abs(z)<=.361));
 }
 assert.equal(residentRailSeatPosition(16,1),null);
 assert.equal(residentRailSeatPosition(2,NaN),null);
});

test('rail timetable rejects malformed, disconnected and out-of-bounds track routes',()=>{
 assert.equal(railTransitState(null,1000),null);
 assert.equal(railTransitState([[1,1]],1000),null);
 assert.equal(railTransitState([[1,1],[3,1]],1000),null);
 assert.equal(railTransitState([[1,1],[2,2]],1000),null);
 assert.equal(railTransitState([[1,1],[24,1]],1000),null);
 assert.equal(railTransitState([[1,1],[2,1],[2,2],[1,1]],1000),null);
 assert.equal(railTransitState([[1,1],[2,1]],NaN),null);
 const validRoute=[[1,1],[2,1],[2,2]];
 assert.deepEqual(railTransitState(validRoute,0).point,[1,1]);
 assert.deepEqual(railTransitState(validRoute,8000).point,[1,1]);
 assert.ok(railTransitState(validRoute,13000).point.every(Number.isFinite));
});

test('resident rail consist enforces its 32-seat capacity and stable carriage identity',()=>{
 const tracks=[[2,2],[3,2],[4,2],[5,2]],access={toStart:[[1,2],[2,2]],fromEnd:[[5,2],[6,2]]};
 assert.equal(railCarriageCapacity,16);
 for(let seat=0;seat<railTrainCapacity;seat++){
  const passenger=residentRailState(access,tracks,13000,seat);
  assert.equal(passenger.riding,true,'seat '+seat+' boards');
  assert.equal(passenger.seatIndex,seat);
  assert.equal(passenger.carriageIndex,Math.floor(seat/railCarriageCapacity));
  assert.equal(passenger.localSeatIndex,seat%railCarriageCapacity);
 }
 assert.equal(residentRailState(access,tracks,13000,railTrainCapacity),null);
 assert.equal(residentRailState(access,tracks,13000,-1),null);
 assert.equal(residentRailState(access,tracks,13000,1.5),null);
});

test('resident rail timetable keeps passenger coordinates synchronized with the train',()=>{
 const tracks=[[2,2],[3,2],[4,2],[5,2]],access={toStart:[[1,2],[2,2]],fromEnd:[[5,2],[6,2]]};
 const train=railTransitState(tracks,13000),passenger=residentRailState(access,tracks,13000);
 assert.equal(passenger.riding,true);assert.deepEqual([passenger.x,passenger.z],train.point);
  const expectedSeat=residentRailConsistPathPosition(train.route,train.distance,0);
 assert.ok(expectedSeat);
 assert.deepEqual([passenger.seatPosition.x,passenger.seatPosition.z],[expectedSeat.x,expectedSeat.z]);
 assert.equal(passenger.carriageIndex,expectedSeat.carriageIndex);
 assert.equal(passenger.localSeatIndex,expectedSeat.seatIndex);
 assert.equal(passenger.heading,expectedSeat.heading);
 assert.deepEqual(Object.keys(passenger.seatPosition).sort(),['x','z']);
 assert.equal(residentRailState(access,tracks,4000).activity,'walking');
 const afterArrival=residentRailState(access,tracks,30000);
 assert.equal(afterArrival.activity,'home');assert.equal(afterArrival.riding,false);
 assert.deepEqual([afterArrival.x,afterArrival.z],[6,2]);
 const beforeNextCycle=residentRailState(access,tracks,39999);
 assert.equal(beforeNextCycle.activity,'home');
 assert.deepEqual([beforeNextCycle.x,beforeNextCycle.z],[6,2]);
 assert.equal(residentRailState(access,tracks,40000).activity,'walking');
 assert.equal(residentRailState(null,tracks,13000),null);
 assert.ok(railTransitState(tracks,31000).point[0]<5);
 // Reject malformed coordinates, diagonal jumps, disconnected access and mismatched stations.
 assert.equal(residentRailState({toStart:[[1,2],[2,3]],fromEnd:access.fromEnd},tracks,13000),null);
 assert.equal(residentRailState({toStart:[[1,2],[24,2]],fromEnd:access.fromEnd},tracks,13000),null);
 assert.equal(residentRailState({toStart:[[1,2],[3,2]],fromEnd:access.fromEnd},tracks,13000),null);
 assert.equal(residentRailState({toStart:[[1,2],[2,2]],fromEnd:[[4,2],[6,2]]},tracks,13000),null);
 assert.equal(residentRailState(access,[[2,2],[4,2],[5,2]],13000),null);
});


test('resident simulation and two-carriage train capacities cover the same 32 residents',()=>{
 assert.equal(residentPopulationCapacity,32);
 assert.equal(railCarriageCapacity,16);
 assert.equal(railTrainCapacity,32);
 assert.equal(residentPopulationCapacity,railTrainCapacity);
 assert.equal(residentRailConsistBoardingOrder(residentPopulationCapacity,0).length,residentPopulationCapacity);
});


test('scheduled resident rail transit uses both carriage seat groups and keeps both views anchored',()=>{
 const access={toStart:[[5,8],[6,8]],fromEnd:[[10,8],[9,8]]};
 const tracks=[[6,8],[7,8],[8,8],[9,8],[10,8]];
 const first=residentRailState(access,tracks,9000,0);
 const last=residentRailState(access,tracks,9000,31);
 assert.ok(first?.riding&&last?.riding);
 assert.equal(first.carriageIndex,0);assert.equal(first.localSeatIndex,0);
 assert.equal(last.carriageIndex,1);assert.equal(last.localSeatIndex,15);
 const base=railTransitState(tracks,9000);
 const lastWorld=last.seatPosition;
 const expected=residentRailConsistPathPosition(base.route,base.distance,31);
 assert.ok(lastWorld&&expected);
 assert.ok(Math.hypot(lastWorld.x-expected.x,lastWorld.z-expected.z)<1e-10);
 assert.equal(residentRailState(access,tracks,9000,32),null);
});


test('player rail camera anchor follows a valid seat in the lead carriage',()=>{
 const point=[8,8],heading=Math.PI/2;
 const seat=residentRailConsistPosition(point,0,heading);
 assert.ok(seat);
 assert.equal(seat.carriageIndex,0);
 assert.equal(seat.seatIndex,0);
 const center=residentRailCarriagePosition(point,0,heading);
 assert.ok(Math.hypot(seat.x-center.x,seat.z-center.z)>0);
 assert.equal(residentRailConsistPosition(point,32,heading),null);
});


test('rail carriages follow curved route samples with stable spacing and reverse direction',()=>{
 const route=[[1,1],[2,1],[3,1],[3,2],[3,3]];
 const head=railPathPositionAtDistance(route,3.5);
 assert.deepEqual(head.point,[3,2.5]);
 const front=residentRailCarriagePathPosition(route,3.5,0);
 const rear=residentRailCarriagePathPosition(route,3.5,1);
 assert.ok(front&&rear);
 assert.ok(Math.abs(front.distance-rear.distance-1.15)<1e-9);
 assert.deepEqual(rear,{x:3.5,z:1.85,heading:0,carriageIndex:1,distance:2.35});
 assert.equal(residentRailCarriagePathPosition(route,3.5,2),null);
 assert.equal(railPathPositionAtDistance(route,NaN),null);
});


test('resident seat world positions follow the curved path and each carriage tangent',()=>{
 const route=[[1,1],[2,1],[3,1],[3,2],[3,3]];
 const front=residentRailConsistPathPosition(route,3.5,0);
 const rear=residentRailConsistPathPosition(route,3.5,16);
 assert.ok(front&&rear);
 assert.equal(front.heading,0);
 assert.equal(rear.heading,0);
 assert.ok(Math.abs(front.distance-rear.distance-1.15)<1e-9);
 assert.notEqual(front.z,rear.z);
 assert.equal(residentRailConsistPathPosition(route,3.5,32),null);
});


test('train heading follows travel direction in both directions',()=>{
 const east=[[4,8],[5,8],[6,8]];
 const west=[...east].reverse();
 const eastbound=railTransitState(east,13000);
 const westbound=railTransitState(west,13000);
 assert.ok(eastbound&&westbound);
 assert.ok(Math.abs(eastbound.heading-Math.PI/2)<1e-10,'eastbound camera faces east');
 assert.ok(Math.abs(westbound.heading+Math.PI/2)<1e-10,'westbound camera faces west');
 const north=railTransitState([[4,8],[4,7],[4,6]],13000);
 const south=railTransitState([[4,6],[4,7],[4,8]],13000);
 assert.ok(Math.abs(north.heading-Math.PI)<1e-10,'northbound heading');
 assert.ok(Math.abs(south.heading)<1e-10,'southbound heading');
 assert.ok(Math.abs(Math.atan2(Math.sin(eastbound.heading-westbound.heading),Math.cos(eastbound.heading-westbound.heading))-Math.PI)<1e-10);
});
