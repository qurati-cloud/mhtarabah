import test from 'node:test';
import assert from 'node:assert/strict';
import {childStorage, childIdentity} from '../auth/child-storage.js';

function memory(seed = {}) {
  const m = new Map(Object.entries(seed));
  return { get length() { return m.size; }, key: i => [...m.keys()][i] ?? null,
    getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), map: m };
}

test('guests keep using the device-wide keys unchanged', () => {
  const s = memory({'mh-colors-v1': '{"level":4}'});
  const d = childStorage('colors', ['mh-colors-v1'], s);
  assert.equal(d.identity, '');
  assert.equal(d.getItem('mh-colors-v1'), '{"level":4}');
  d.setItem('mh-colors-v1', '{"level":5}');
  assert.equal(s.getItem('mh-colors-v1'), '{"level":5}');
});

test('each child gets separate progress and legacy progress goes to the first child only', () => {
  const s = memory({'mh-colors-v1': '{"level":9}', 'mh-selected-owner': 'famA', 'mh-selected-profile': 'kid1'});
  const first = childStorage('colors', ['mh-colors-v1'], s);
  assert.equal(first.getItem('mh-colors-v1'), '{"level":9}');
  first.setItem('mh-colors-v1', '{"level":10}');
  assert.equal(s.getItem('mh-colors-v1'), '{"level":9}', 'legacy save is never overwritten or deleted');
  assert.equal(s.getItem('mh-colors-v1@famA/kid1'), '{"level":10}');
  s.setItem('mh-selected-profile', 'kid2');
  const second = childStorage('colors', ['mh-colors-v1'], s);
  assert.equal(second.getItem('mh-colors-v1'), null, 'second child starts fresh');
  second.setItem('mh-colors-v1', '{"level":1}');
  s.setItem('mh-selected-profile', 'kid1');
  assert.equal(childStorage('colors', ['mh-colors-v1'], s).getItem('mh-colors-v1'), '{"level":10}');
});

test('prefix groups cover stage keys and ignore unrelated keys', () => {
  const s = memory({'mh-neighborhood-stage-7': 'x', 'other': 'y', 'mh-selected-owner': 'o', 'mh-selected-profile': 'p'});
  const d = childStorage('neighborhood', ['mh-neighborhood-'], s);
  assert.equal(d.getItem('mh-neighborhood-stage-7'), 'x');
  d.setItem('other', 'z');
  assert.equal(s.getItem('other'), 'z');
  assert.equal(childIdentity(memory({'mh-selected-owner': '../x', 'mh-selected-profile': 'p'})), '');
});
