export function normalize(text) {
  return text.normalize('NFKC')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[\p{M}\p{Cf}ـ]/gu, '')
    .replace(/[^\p{L}]+/gu, ' ')
    .trim()
    .replace(/(^| )([وبفل]?ال)رحمان(?= |$)/g, '$1$2رحمن');
}

export function makeQuiz(surah, start, end) {
  return surah.verses.slice(start - 1, end).flatMap(([display, plain], verseIndex) =>
    display.map((word, index) => ({
      display: word,
      expected: normalize(plain[index]).replaceAll(' ', ''),
      speechParts: normalize(plain[index]).split(' ').length,
      verse: start + verseIndex,
      last: index === display.length - 1,
      attempts: [],
      state: 'pending'
    }))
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
  if (tokens[position] === word.expected) return 1;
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

export function checkSpeech(words, cursor, transcript, confident, provisional = false) {
  const normalized = normalize(transcript);
  if (!normalized) return {cursor, outcome: 'uncertain'};
  const tokens = normalized.split(' ');
  let position = cursor < words.length ? repeatedPrefix(words, cursor, tokens) : 0;
  while (position < tokens.length && cursor < words.length) {
    const word = words[cursor];
    const length = wordLength(word, tokens, position);
    if (!length) {
      if (confident && !provisional) word.attempts.push(tokens[position]);
      return {cursor, outcome: confident ? 'retry' : 'uncertain'};
    }
    if (!provisional) word.state = word.attempts.length ? 'corrected' : 'firstTry';
    cursor++;
    position += length;
  }
  return {cursor, outcome: 'listening'};
}
