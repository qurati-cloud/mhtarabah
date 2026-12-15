import test from 'node:test';
import assert from 'node:assert/strict';
import {checkSpeech, makeQuiz} from '../quran-quiz/model.mjs';

const surah = {number: 112, verses: [
  [['قُلۡ', 'هُوَ', 'ٱللَّهُ', 'أَحَدٌ'], ['قل', 'هو', 'الله', 'أحد']],
  [['ٱللَّهُ', 'ٱلصَّمَدُ'], ['الله', 'الصمد']]
]};

test('correct recitation advances', () => {
  const words = makeQuiz(surah, 1, 2);
  const r = checkSpeech(words, 0, 'قل هو الله احد', true);
  assert.equal(r.cursor, 4);
  assert.equal(words[0].state, 'firstTry');
});

test('a mistake stops, then the correct word resumes', () => {
  const words = makeQuiz(surah, 1, 2);
  let r = checkSpeech(words, 0, 'قل هو الله واحد', true);
  assert.equal(r.cursor, 3);
  assert.equal(r.outcome, 'retry');
  r = checkSpeech(words, r.cursor, 'احد الله الصمد', true);
  assert.equal(r.cursor, 6);
  assert.equal(words[3].state, 'corrected');
});

test('resumes when the phone repeats the earlier wrong words', () => {
  const words = makeQuiz(surah, 1, 2);
  let r = checkSpeech(words, 0, 'قل هو الله واحد', true);
  assert.equal(r.cursor, 3);
  r = checkSpeech(words, r.cursor, 'قل هو الله واحد قل هو الله احد الله الصمد', true);
  assert.equal(r.cursor, 6);
  assert.equal(words[3].state, 'corrected');
});

test('wrong words alone do not advance', () => {
  const words = makeQuiz(surah, 1, 2);
  const r = checkSpeech(words, 0, 'كتاب قلم', true);
  assert.equal(r.cursor, 0);
});
