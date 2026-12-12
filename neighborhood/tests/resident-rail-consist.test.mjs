import test from 'node:test';
import assert from 'node:assert/strict';
import {
  railTrainCapacity, railCarriageCapacity, railCarriageCount,
  residentRailConsistSeat, residentRailConsistBoardingOrder,
  residentRailConsistPosition, residentRailSeatPosition, residentRailState
} from '../model.js';

test('the two-carriage passenger layout maps every seat exactly once', () => {
  assert.equal(railCarriageCount, 2);
  assert.equal(railTrainCapacity, railCarriageCapacity * railCarriageCount);
  const seats = Array.from({length: railTrainCapacity}, (_, index) => residentRailConsistSeat(index));
  assert.equal(seats.length, 32);
  assert.equal(new Set(seats.map(seat => seat.carriageIndex + ':' + seat.seatIndex)).size, 32);
  assert.equal(seats.filter(seat => seat.carriageIndex === 0).length, 16);
  assert.equal(seats.filter(seat => seat.carriageIndex === 1).length, 16);
  assert.equal(residentRailConsistSeat(-1), null);
  assert.equal(residentRailConsistSeat(railTrainCapacity), null);
});

test('boarding windows cover every resident once and rotate without duplicates', () => {
  for (let population = 0; population <= 32; population++) {
    for (let cycle = 0; cycle < Math.max(1, population); cycle++) {
      const order = residentRailConsistBoardingOrder(population, cycle);
      assert.equal(order.length, population);
      assert.equal(new Set(order).size, population);
      assert.deepEqual([...order].sort((a, b) => a - b),
        Array.from({length: population}, (_, index) => index));
    }
  }
  assert.deepEqual(residentRailConsistBoardingOrder(33, 0),
    Array.from({length: 32}, (_, index) => index));
  assert.deepEqual(residentRailConsistBoardingOrder(32, NaN), []);
});

test('seat world positions stay finite and distinct in all cardinal train headings', () => {
  for (const heading of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const positions = Array.from({length: railTrainCapacity}, (_, index) =>
      residentRailConsistPosition([8, 8], index, heading));
    assert.ok(positions.every(position => Number.isFinite(position.x) && Number.isFinite(position.z)));
    assert.equal(new Set(positions.map(position => position.x.toFixed(5) + ':' + position.z.toFixed(5))).size, 32);
    assert.ok(residentRailSeatPosition(0, heading));
  }
});


test('residents transition continuously between station paths and assigned train seats', () => {
  const access = {toStart:[[5,8],[6,8]], fromEnd:[[10,8],[9,8]]};
  const tracks = [[6,8],[7,8],[8,8],[9,8],[10,8]];
  const approach = residentRailState(access, tracks, 7299, 0);
  const boarding = residentRailState(access, tracks, 7650, 0);
  const seated = residentRailState(access, tracks, 8000, 0);
  assert.equal(approach.activity, 'walking');
  assert.equal(boarding.activity, 'boarding');
  assert.equal(boarding.riding, true);
  assert.equal(boarding.moving, true);
  assert.ok(Math.hypot(boarding.seatPosition.x - approach.x, boarding.seatPosition.z - approach.z) < 1);
  assert.ok(seated);
  assert.equal(seated.activity, 'riding');
  assert.ok(Math.hypot(seated.seatPosition.x - boarding.seatPosition.x, seated.seatPosition.z - boarding.seatPosition.z) < 1);
  const alighting = residentRailState(access, tracks, 18350, 0);
  const walkingHome = residentRailState(access, tracks, 18701, 0);
  assert.equal(alighting.activity, 'alighting');
  assert.equal(alighting.riding, true);
  assert.equal(walkingHome.activity, 'walking');
  assert.equal(walkingHome.riding, false);
  assert.ok(Math.hypot(walkingHome.x - alighting.x, walkingHome.z - alighting.z) < 1);
});
