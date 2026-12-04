export function normalize(text) {
  return text.normalize('NFKC')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[\p{M}\p{Cf}ـ]/gu, '')
    .replace(/[^\p{L}]+/gu, ' ')
    .trim();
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

export function checkSpeech(words, cursor, transcript, confident, provisional = false) {
  const normalized = normalize(transcript);
  if (!normalized) return {cursor, outcome: 'uncertain'};
  const tokens = normalized.split(' ');
  let position = 0;
  while (position < tokens.length && cursor < words.length) {
    const word = words[cursor];
    const token = tokens[position];
    // Uthmani spelling may combine several words that recognizers emit separately.
    const joined = word.speechParts > 1 &&
      tokens.slice(position, position + word.speechParts).join('') === word.expected;
    if (token !== word.expected && !joined) {
      if (confident && !provisional) word.attempts.push(token);
      return {cursor, outcome: confident ? 'retry' : 'uncertain'};
    }
    if (!provisional) word.state = word.attempts.length ? 'corrected' : 'firstTry';
    cursor++;
    position += joined ? word.speechParts : 1;
  }
  return {cursor, outcome: 'listening'};
}
