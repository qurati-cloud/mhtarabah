import {checkSpeech, makeQuiz, prepareSpeech} from './model.mjs';

const byId = id => document.getElementById(id);
const ar = value => new Intl.NumberFormat('ar-u-nu-arab', {useGrouping: false}).format(value);
const defaults = window.mhPageTextDefaults;
const text = (key, values = {}) => {
  const template = window.mhGameTextValues?.['quran-quiz.html:dynamic:' + key] ?? defaults[key];
  return template.replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token);
};
let statusKey;
function status(key) {
  statusKey = key;
  const message = byId('status');
  const exercise = byId('exercise');
  if (!exercise.hidden && session && !session.studying) {
    const actions = byId('test-actions');
    if (message.parentElement !== actions) actions.prepend(message);
  } else if (message.parentElement !== exercise.parentElement) {
    exercise.before(message);
  }
  message.textContent = key ? text(key) : '';
}

const setup = byId('setup');
const surah = byId('surah');
const first = byId('first');
const last = byId('last');
const recognitionType = window.SpeechRecognition ?? window.webkitSpeechRecognition;
const languages = ['ar', 'ar-SA'];
let surahs, session, recognition, language, preparing = false;

const embedded = window.self !== window.top ||
  /(?:;\s*wv\)|\bChatGPT\b)/i.test(navigator.userAgent);
const deniedPolicy = document.permissionsPolicy ?? document.featurePolicy;

function showBrowserHelp() {
  byId('browser-help').hidden = false;
  byId('browser-url').value = location.href;
}

byId('copy-browser-url').onclick = async () => {
  const input = byId('browser-url');
  try {
    await navigator.clipboard.writeText(input.value);
    status('copiedBrowserUrl');
  } catch {
    input.focus();
    input.select();
  }
};

if (embedded) showBrowserHelp();

function verseOptions() {
  const count = surahs[surah.selectedIndex].verseCount;
  first.replaceChildren(...Array.from({length: count}, (_, i) => new Option(ar(i + 1), i + 1)));
  endOptions(Math.min(count, 7));
}

function endOptions(selected = Number(last.value)) {
  const count = surahs[surah.selectedIndex].verseCount;
  const start = Number(first.value);
  last.replaceChildren(...Array.from({length: count - start + 1}, (_, i) => new Option(ar(i + start), i + start)));
  last.value = Math.max(start, Math.min(selected, count));
}

function renderPage(previewEnd = session.cursor) {
  const fragment = document.createDocumentFragment();
  for (const [index, word] of session.words.entries()) {
    const slot = document.createElement('span');
    const provisional = !session.studying && index >= session.cursor && index < previewEnd;
    const revealed = session.studying || provisional || ['firstTry', 'corrected'].includes(word.state);
    slot.className = 'slot';
    slot.classList.toggle('revealed', revealed);
    slot.classList.toggle('current', !session.studying && index === previewEnd);
    slot.classList.toggle('provisional', provisional);
    slot.classList.toggle('skipped', word.state === 'skipped');
    const glyph = document.createElement('span');
    glyph.className = 'glyph';
    glyph.textContent = word.display;
    slot.append(glyph);
    fragment.append(slot, ' ');
    if (word.last) {
      const marker = document.createElement('span');
      marker.className = 'slot';
      marker.classList.toggle('revealed', (revealed && !provisional) || word.state === 'skipped');
      const numeral = document.createElement('span');
      numeral.className = 'glyph';
      numeral.textContent = '﴿' + ar(word.verse) + '﴾';
      marker.append(numeral);
      fragment.append(marker, ' ');
    }
  }
  byId('mushaf').replaceChildren(fragment);
}

let startTimer;
function stop() {
  clearTimeout(startTimer);
  const previous = recognition;
  recognition = null;
  previous?.abort();
  if (previous && session && !session.studying) renderPage();
  byId('listen').hidden = false;
  byId('stop').hidden = true;
}

function renderReport() {
  const {words} = session;
  const correct = words.filter(word => word.state === 'firstTry').length;
  byId('score').textContent = text('score', {correct: ar(correct), total: ar(words.length)});
  byId('review').replaceChildren(...words.map(word => {
    const item = document.createElement('li');
    const result = word.state === 'pending' ? (word.attempts.length ? 'missed' : 'unattempted') : word.state;
    item.textContent = text('result', {verse: ar(word.verse), word: word.display, status: text(result)});
    if (word.attempts.length) {
      const detail = document.createElement('div');
      detail.textContent = text('heard', {word: [...new Set(word.attempts)].join('، ')});
      item.append(detail);
    }
    return item;
  }));
}

async function saveResult() {
  const completed = session;
  const save = byId('save');
  save.hidden = true;
  status('saving');
  try {
    const {updateProgress} = await import('../auth/progress.js');
    const {id, range, words, completedAt} = completed;
    const result = {
      ...range, completedAt, total: words.length,
      firstTry: words.filter(word => word.state === 'firstTry').length,
      corrected: words.filter(word => word.state === 'corrected').length,
      skipped: words.filter(word => word.state === 'skipped').length
    };
    await updateProgress('mh_quran_memorization_v1', previous => ({
      ...Object.fromEntries(Object.entries(previous ?? {}).filter(([key]) => key !== id).slice(-29)),
      [id]: result
    }));
    if (session === completed) status('saved');
  } catch {
    if (session === completed) {
      status('saveError');
      save.hidden = false;
    }
  }
}

function finish() {
  if (!session || session.completedAt) return;
  stop();
  session.completedAt = Date.now();
  byId('exercise').hidden = true;
  byId('report').hidden = false;
  renderReport();
  byId('score').focus();
  void saveResult();
}

async function findLanguage() {
  if (!recognitionType?.available || !('processLocally' in recognitionType.prototype)) return null;
  const attempts = [];
  for (const lang of languages) {
    const options = {langs: [lang], processLocally: true};
    let timer;
    const availability = await Promise.race([
      recognitionType.available(options),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('speech-check-timeout')), 6000);
      })
    ]).finally(() => clearTimeout(timer));
    if (availability === 'available') return lang;
    if (availability === 'downloadable' || availability === 'downloading') attempts.push(options);
  }
  if (!recognitionType.install) return null;
  for (const options of attempts) {
    status('installing');
    if (await recognitionType.install(options)) return options.langs[0];
  }
  return null;
}

function offerOnline() {
  if (!recognitionType) {
    status('unsupported');
    return;
  }
  byId('listen').hidden = true;
  byId('online-consent').hidden = false;
  status('onlineAvailable');
  byId('accept-online').focus();
}

async function listen(online = false) {
  if (recognition || preparing || !session || session.studying || session.completedAt) return;
  status(online ? 'starting' : 'checking');
  byId('status').scrollIntoView({block: 'nearest'});
  if (embedded || deniedPolicy?.allowsFeature('microphone') === false) {
    showBrowserHelp();
    status('openChrome');
    return;
  }
  const current = session;
  preparing = true;
  byId('listen').disabled = true;
  try {
    if (!online && !language) language = await findLanguage();
    if (session !== current || session.completedAt) return;
    if (!online && !language) {
      offerOnline();
      return;
    }
    byId('online-consent').hidden = true;
    const audio = new recognitionType();
    audio.lang = online ? 'ar-SA' : language;
    if ('processLocally' in audio) audio.processLocally = !online;
    audio.continuous = true;
    audio.interimResults = true;
    audio.maxAlternatives = 3;
    recognition = audio;
    audio.onstart = () => {
      if (recognition !== audio) return;
      clearTimeout(startTimer);
      status(online ? 'onlineListening' : 'listening');
    };
    audio.onresult = event => {
      if (recognition !== audio) return;
      let outcome;
      const partial = [];
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const alternative = result[0];
        if (!alternative?.transcript) continue;
        if (!result.isFinal) {
          partial.push(alternative.transcript);
          continue;
        }
        const preamble = session.cursor === 0 ? session.preamble : null;
        const combined = input => session.pendingLetters && input
          ? session.pendingLetters + ' ' + input : input;
        let recognized = prepareSpeech(alternative.transcript, preamble);
        let candidate = alternative;
        let best = checkSpeech(session.words, session.cursor, combined(recognized.input), false, true).cursor;
        for (let index = 1; index < result.length; index++) {
          const option = result[index];
          const next = prepareSpeech(option.transcript, preamble);
          const matched = checkSpeech(session.words, session.cursor, combined(next.input), false, true).cursor;
          if (matched > best) {
            best = matched;
            recognized = next;
            candidate = option;
          }
        }
        session.preamble = recognized.preamble;
        if (!recognized.input) {
          outcome = 'listening';
          continue;
        }
        let input = combined(recognized.input);
        if (session.pendingLetters) {
          const fresh = checkSpeech(session.words, session.cursor, recognized.input, false, true);
          const continued = checkSpeech(session.words, session.cursor, input, false, true);
          if (fresh.cursor > continued.cursor || (fresh.pending && continued.outcome === 'uncertain')) {
            input = recognized.input;
          }
        }
        const checked = checkSpeech(session.words, session.cursor, input, candidate.confidence >= .65);
        session.pendingLetters = checked.pending ?? '';
        session.cursor = checked.cursor;
        outcome = checked.outcome;
        if (session.cursor === session.words.length) {
          finish();
          return;
        }
      }
      const partialInput = prepareSpeech(partial.join(' '), session.cursor === 0 ? session.preamble : null).input;
      const preview = partialInput
        ? checkSpeech(session.words, session.cursor, [session.pendingLetters, partialInput].filter(Boolean).join(' '), false, true).cursor
        : session.cursor;
      renderPage(preview);
      if (preview > session.cursor) status('matchingSpeech');
      else if (outcome && outcome !== 'listening') status(outcome);
      else if (partial.length) status('checkingSpeech');
      else status(online ? 'onlineListening' : 'listening');
    };
    audio.onerror = ({error}) => {
      if (recognition !== audio) return;
      stop();
      if (error === 'language-not-supported' || error === 'service-not-allowed') {
        if (online) status('onlineUnsupported');
        else {
          language = null;
          offerOnline();
        }
      } else if (error === 'network' && online) {
        status('onlineError');
      } else if (error === 'not-allowed') {
        status('permission');
      } else {
        status(error === 'no-speech' ? 'uncertain' : 'microphone');
      }
    };
    audio.onend = () => {
      if (recognition !== audio) return;
      stop();
      if (statusKey === 'starting') status('startTimeout');
      else if (['listening', 'onlineListening', 'matchingSpeech', 'checkingSpeech'].includes(statusKey)) status('paused');
    };
    status('starting');
    byId('listen').hidden = true;
    byId('stop').hidden = false;
    startTimer = setTimeout(() => {
      if (recognition !== audio) return;
      stop();
      status('startTimeout');
    }, 12000);
    audio.start();
  } catch (error) {
    if (session === current && !current.completedAt) {
      stop();
      if (!online && !language) offerOnline();
      else status(online ? 'onlineUnsupported' : 'microphone');
    }
  } finally {
    preparing = false;
    byId('listen').disabled = false;
  }
}

surah.addEventListener('change', verseOptions);
first.addEventListener('change', () => endOptions());
function openStudy(selected, start, end, focus = true) {
  stop();
  session = {
    id: crypto.randomUUID(), range: {surah: selected.number, start, end},
    words: makeQuiz(selected, start, end), cursor: 0, studying: true,
    preamble: selected.number === 9 || (selected.number === 1 && start === 1) ? null : 0
  };
  setup.hidden = true;
  byId('surah-title').textContent = selected.name;
  byId('surah-title').hidden = false;
  byId('exercise').hidden = false;
  byId('study-actions').hidden = false;
  byId('test-actions').hidden = true;
  byId('online-consent').hidden = true;
  renderPage();
  status('study');
  if (focus) byId('hide-verses').focus();
}

let corpusRequest;
function loadCorpus() {
  corpusRequest ??= (async () => {
    const response = await fetch('quran-quiz/corpus.json.gz');
    if (!response.ok || !response.body) throw new Error('Verse download failed');
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
  })().catch(error => {
    corpusRequest = null;
    throw error;
  });
  return corpusRequest;
}

setup.addEventListener('submit', async event => {
  event.preventDefault();
  const begin = byId('begin');
  if (begin.disabled) return;
  const selected = surahs[surah.selectedIndex];
  const start = Number(first.value);
  const end = Number(last.value);
  begin.disabled = true;
  try {
    if (!selected.verses) {
      status('loadingVerses');
      const verses = (await loadCorpus())[selected.number];
      if (verses?.length !== selected.verseCount) throw new Error('Incomplete surah');
      selected.verses = verses;
    }
    if (surahs[surah.selectedIndex] === selected &&
        Number(first.value) === start && Number(last.value) === end) {
      openStudy(selected, start, end);
    } else {
      status();
    }
  } catch {
    status('loadError');
  } finally {
    begin.disabled = false;
  }
});
byId('hide-verses').onclick = () => {
  session.studying = false;
  byId('study-actions').hidden = true;
  byId('test-actions').hidden = false;
  renderPage();
  byId('extra-actions').open = false;
  void listen();
};
byId('show-verses').onclick = () => {
  const {surah: number, start, end} = session.range;
  openStudy(surahs.find(item => item.number === number), start, end);
};
byId('change-verses').onclick = () => {
  stop();
  session = null;
  byId('exercise').hidden = true;
  setup.hidden = false;
  byId('surah-title').hidden = true;
  status();
  surah.focus();
};
byId('listen').onclick = () => {
  if (session?.onlineApproved) void listen(true);
  else void listen();
};
byId('accept-online').onclick = () => {
  if (!session || session.studying || session.completedAt) return;
  session.onlineApproved = true;
  void listen(true);
};
byId('decline-online').onclick = () => byId('show-verses').click();
byId('stop').onclick = () => { stop(); status('paused'); };
byId('skip').onclick = () => {
  session.pendingLetters = '';
  session.words[session.cursor++].state = 'skipped';
  if (session.cursor === session.words.length) finish();
  else renderPage();
};
byId('finish').onclick = finish;
byId('save').onclick = saveResult;
byId('restart').onclick = () => {
  session = null;
  byId('report').hidden = true;
  byId('report').querySelector('details').open = false;
  setup.hidden = false;
  byId('surah-title').hidden = true;
  status();
  surah.focus();
};
window.addEventListener('pagehide', stop);

status('loading');
try {
  const response = await fetch('quran-quiz/verses.json');
  if (!response.ok) throw new Error();
  surahs = await response.json();
  for (const item of surahs) surah.add(new Option(item.name, item.number));
  verseOptions();
  byId('begin').disabled = false;
  openStudy(surahs[0], 1, surahs[0].verses.length, false);
} catch {
  status('loadError');
}
