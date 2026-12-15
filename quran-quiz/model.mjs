import {unambiguousUthmani} from './orthography.mjs';

export function normalize(text) {
  return text.normalize('NFKC')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[\p{M}\p{Cf}ـ]/gu, '')
    .replace(/[^\p{L}]+/gu, ' ')
    .trim()
    .replace(/(^| )([وبفل]?ال)رحمان(?= |$)/g, '$1$2رحمن');
}

const openingSurahs = new Set([2, 3, 7, 10, 11, 12, 13, 14, 15, 19, 20, 26, 27, 28,
  29, 30, 31, 32, 36, 38, 40, 41, 42, 43, 44, 45, 46, 50, 68]);
const letterNames = {
  ا: 'الف', ل: 'لام', م: 'ميم', ص: 'صاد', ر: 'را راء', ك: 'كاف', ه: 'ها هاء',
  ي: 'يا ياء', ع: 'عين', ط: 'طا طاء', س: 'سين', ح: 'حا حاء', ق: 'قاف', ن: 'نون'
};

export function makeQuiz(surah, start, end) {
  return surah.verses.slice(start - 1, end).flatMap(([display, plain], verseIndex) =>
    display.map((word, index) => {
      const verse = start + verseIndex;
      const speech = normalize(plain[index]);
      const expected = speech.replaceAll(' ', '');
      const opening = index === 0 && ((verse === 1 && openingSurahs.has(surah.number)) ||
        (surah.number === 42 && verse === 2));
      const written = normalize(word).replaceAll(' ', '');
      const spellingDiffers = written !== expected;
      const spellingIsClear = spellingDiffers && unambiguousUthmani.has(written);
      return {
        display: word,
        expected,
        spelling: spellingIsClear ? written : null,
        ambiguousSpelling: spellingDiffers && !spellingIsClear ? written : null,
        letters: opening ? Array.from(expected, letter => letterNames[letter].split(' ')) : null,
        speechParts: speech.split(' ').length,
        verse,
        last: index === display.length - 1,
        attempts: [],
        state: 'pending'
      };
    })
  );
}

const basmala = ['بسم', 'الله', 'الرحمن', 'الرحيم'];

export function prepareSpeech(transcript, preamble) {
  let input = normalize(transcript);
  if (preamble === null) return {input, preamble};
  input = input.replace(/^باسم(?= الله|$)/, 'بسم');
  if (!input) return {input, preamble};
  const tokens = input.split(' ');
  let consumed = 0;
  while (preamble < basmala.length && tokens[consumed] === basmala[preamble]) {
    preamble++;
    consumed++;
  }
  return {
    input: tokens.slice(consumed).join(' '),
    preamble: preamble === basmala.length || consumed < tokens.length ? null : preamble
  };
}

function wordLength(word, tokens, position) {
  if (tokens[position] === word.expected || tokens[position] === word.spelling ||
      (word.expected.endsWith('ة') && tokens[position] === word.expected.slice(0, -1) + 'ه')) return 1;
  if (word.letters?.every((names, index) => names.includes(tokens[position + index]))) {
    return word.letters.length;
  }
  // Dictation can insert spaces after attached conjunctions and prepositions.
  let prefix = '';
  for (let offset = 0; offset < 3; offset++) {
    const token = tokens[position + offset];
    if (!/^[وفبكل]$/.test(token ?? '')) break;
    prefix += token;
    if (prefix + tokens[position + offset + 1] === word.expected) return offset + 2;
  }
  // A word combined in the Uthmani spelling may be transcribed with spaces.
  if (word.speechParts > 1 &&
      tokens.slice(position, position + word.speechParts).join('') === word.expected) {
    return word.speechParts;
  }
  return 0;
}

function repeatedPrefix(words, cursor, tokens) {
  if (wordLength(words[cursor], tokens, 0)) return 0;
  for (let start = cursor - 1; start >= 0 && words[start].verse === words[cursor].verse; start--) {
    let position = 0;
    for (let index = start; index < cursor; index++) {
      if (!['firstTry', 'corrected'].includes(words[index].state)) break;
      const length = wordLength(words[index], tokens, position);
      if (!length) break;
      position += length;
      if (index === cursor - 1 && (position === tokens.length || wordLength(words[cursor], tokens, position))) {
        return position;
      }
    }
  }
  return 0;
}

function matchFrom(words, cursor, tokens, confident, provisional) {
  let position = cursor < words.length ? repeatedPrefix(words, cursor, tokens) : 0;
  while (position < tokens.length && cursor < words.length) {
    const word = words[cursor];
    const length = wordLength(word, tokens, position);
    if (!length) {
      const remaining = tokens.slice(position);
      if (word.letters && remaining.length < word.letters.length &&
          remaining.every((token, index) => word.letters[index].includes(token))) {
        return {cursor, outcome: 'listening', pending: remaining.join(' ')};
      }
      if (tokens[position] === word.ambiguousSpelling) return {cursor, outcome: 'uncertain'};
      if (confident && !provisional) word.attempts.push(tokens[position]);
      return {cursor, outcome: confident ? 'retry' : 'uncertain', failed: tokens[position]};
    }
    if (!provisional) word.state = word.attempts.length ? 'corrected' : 'firstTry';
    cursor++;
    position += length;
  }
  return {cursor, outcome: 'listening'};
}

export function checkSpeech(words, cursor, transcript, confident, provisional = false) {
  const normalized = normalize(transcript);
  if (!normalized) return {cursor, outcome: 'uncertain'};
  const tokens = normalized.split(' ');
  const direct = matchFrom(words, cursor, tokens, false, true);
  if (direct.cursor > cursor || direct.pending || cursor >= words.length) {
    return matchFrom(words, cursor, tokens, confident, provisional);
  }
  // After a mistake the reciter starts again, and some phones repeat the earlier,
  // wrong words at the start of every later transcript. Resume from the first
  // place in the transcript where the expected words continue.
  let best = 0;
  let bestCursor = cursor;
  for (let offset = 1; offset < tokens.length; offset++) {
    const trial = matchFrom(words, cursor, tokens.slice(offset), false, true);
    if (trial.cursor > bestCursor) {
      best = offset;
      bestCursor = trial.cursor;
    }
  }
  if (!best) return matchFrom(words, cursor, tokens, confident, provisional);
  if (confident && !provisional) {
    const said = new Set(words.slice(0, cursor).flatMap(word => [word.expected, word.spelling]));
    const wrong = tokens.slice(0, best).find(token => !said.has(token));
    if (wrong && !words[cursor].attempts.includes(wrong)) words[cursor].attempts.push(wrong);
  }
  return matchFrom(words, cursor, tokens.slice(best), confident, provisional);
}
