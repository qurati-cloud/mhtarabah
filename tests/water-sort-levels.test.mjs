import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pour, won, capacity, palette} from '../colors/model.js';

const levels = JSON.parse(readFileSync(new URL('../colors/levels.json', import.meta.url)));

test('water sort ships 1000 stages and every stored solution actually solves its stage', () => {
  assert.equal(levels.length, 1000);
  levels.forEach((level, i) => {
    const counts = new Map();
    for (const tube of level.b) {
      assert.ok(tube.length <= capacity, `stage ${i + 1} tube overflow`);
      for (const c of tube) { assert.ok(Number.isInteger(c) && c >= 0 && c < palette.length); counts.set(c, (counts.get(c) || 0) + 1); }
    }
    for (const [c, n] of counts) assert.equal(n, capacity, `stage ${i + 1} colour ${c} must fill exactly one tube`);
    assert.equal(won(level.b), false, `stage ${i + 1} must not start solved`);
    let board = level.b;
    for (const [a, b] of level.s) { board = pour(board, a, b); assert.ok(board, `stage ${i + 1} has an illegal stored move`); }
    assert.ok(won(board), `stage ${i + 1} stored solution must finish the puzzle`);
  });
});

test('difficulty does not fall back to the opening stages at the end', () => {
  const colours = l => new Set(l.b.flat()).size;
  const avg = (a, f) => a.reduce((s, l) => s + f(l), 0) / a.length;
  assert.ok(avg(levels.slice(-100), colours) > avg(levels.slice(0, 100), colours));
  assert.ok(avg(levels.slice(-100), l => l.s.length) > avg(levels.slice(0, 100), l => l.s.length));
});
