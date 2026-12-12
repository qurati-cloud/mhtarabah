import test from 'node:test';
import assert from 'node:assert/strict';
import {
  railTrainCapacity, railCarriageCapacity, residentRailBoardingOrder,
  residentRailState, residentRailConsistPosition
} from '../model.js';

const access = {
  toStart: [[5,8],[6,8]],
  fromEnd: [[10,8],[9,8],[8,8],[7,8],[6,8],[5,8]]
};
const tracks = [[6,8],[7,8],[8,8],[9,8],[10,8]];

test('the 16-seat timetable rotates fairly through every resident population', () => {
  for (let population = 1; population <= 32; population++) {
    const visited = new Set();
    for (let cycle = 0; cycle <= population; cycle++) {
      const order = residentRailBoardingOrder(population, cycle);
      assert.equal(order.length, Math.min(population, railCarriageCapacity));
      assert.equal(new Set(order).size, order.length);
      for (const index of order) visited.add(index);
    }
    assert.deepEqual([...visited].sort((a,b)=>a-b),
      Array.from({length:population},(_,index)=>index));
  }
  assert.deepEqual(residentRailBoardingOrder(32, NaN), []);
});

test('all 32 assigned seats preserve boarding and alighting continuity', () => {
  for (let seat = 0; seat < railTrainCapacity; seat++) {
    const approach = residentRailState(access, tracks, 7299, seat);
    const boarding = residentRailState(access, tracks, 7650, seat);
    const seated = residentRailState(access, tracks, 8000, seat);
    const alighting = residentRailState(access, tracks, 18350, seat);
    const walking = residentRailState(access, tracks, 18701, seat);
    assert.equal(approach.activity, 'walking');
    assert.equal(boarding.activity, 'boarding');
    assert.equal(seated.activity, 'riding');
    assert.equal(alighting.activity, 'alighting');
    assert.equal(walking.activity, 'walking');
    assert.equal(boarding.carriageIndex, Math.floor(seat / railCarriageCapacity));
    assert.ok(Math.hypot(boarding.x-approach.x, boarding.z-approach.z) < 1);
    assert.ok(Math.hypot(seated.seatPosition.x-boarding.seatPosition.x,
      seated.seatPosition.z-boarding.seatPosition.z) < 1);
    assert.ok(Math.hypot(walking.x-alighting.x, walking.z-alighting.z) < 1);
  }
});

test('invalid seat assignments are rejected without corrupting a valid resident trip', () => {
  for (const seat of [-1, 32, 1.5, NaN]) {
    assert.equal(residentRailState(access, tracks, 9000, seat), null);
  }
  const valid = residentRailState(access, tracks, 9000, 31);
  assert.equal(valid.activity, 'riding');
  assert.equal(valid.carriageIndex, 1);
  const anchor = residentRailConsistPosition([8,8],31,valid.heading);
  assert.ok(anchor);
  assert.ok(Number.isFinite(anchor.x) && Number.isFinite(anchor.z));
});

test('resident rail state rejects disconnected station access paths', () => {
  const disconnected = {...access,toStart:[[4,8],[5,8]]};
  assert.equal(residentRailState(disconnected,tracks,9000,0),null);
  assert.equal(residentRailState(access,[[6,8],[7,8],[7,9],[6,9],[6,8]],9000,0),null);
});
