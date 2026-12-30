import test from 'node:test';
import assert from 'node:assert/strict';
import {normalize, anchorOf, countIn} from '../awrad/voice.js';

test('each fixed dhikr gets a distinctive anchor word', () => {
  assert.equal(anchorOf('سبحان الله'), 'سبحان');
  assert.equal(anchorOf('الحمد لله'), 'الحمد');
  assert.equal(anchorOf('لا إله إلا الله'), 'اله');
  assert.equal(anchorOf('الله أكبر'), 'اكبر');
  assert.equal(anchorOf('أستغفر الله'), 'استغفر');
  assert.equal(anchorOf('اللهم صل على سيدنا محمد'), 'سيدنا');
  assert.equal(anchorOf('الله'), 'الله');
});

test('counts repetitions in what the recognizer hears, with or without diacritics', () => {
  assert.equal(countIn('سبحان الله سبحان الله سبحان الله', anchorOf('سبحان الله')), 3);
  assert.equal(countIn('سُبْحَانَ اللَّهِ وسبحان الله', anchorOf('سبحان الله')), 2);
  assert.equal(countIn('لا اله الا الله لا إله إلا الله', anchorOf('لا إله إلا الله')), 2);
  assert.equal(countIn('الله اكبر الله أكبر', anchorOf('الله أكبر')), 2);
  assert.equal(countIn('استغفر الله استغفر الله العظيم', anchorOf('أستغفر الله')), 2);
  assert.equal(countIn('الحمد لله', anchorOf('سبحان الله')), 0);
  assert.equal(countIn('', 'سبحان'), 0);
});

test('normalize unifies hamza and taa marbuta forms', () => {
  assert.equal(normalize('إِلَٰهَ'), 'اله');
  assert.equal(normalize('الصلاة'), 'الصلاه');
});
