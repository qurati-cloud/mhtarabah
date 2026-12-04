import {checkSpeech, makeQuiz} from './model.mjs';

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

function verseOptions() {
  const count = surahs[surah.selectedIndex].verses.length;
  first.replaceChildren(...Array.from({length: count}, (_, i) => new Option(ar(i + 1), i + 1)));
  endOptions(count);
}

function endOptions(selected = Number(last.value)) {
  const count = surahs[surah.selectedIndex].verses.length;
  const start = Number(first.value);
  last.replaceChildren(...Array.from({length: count - start + 1}, (_, i) => new Option(ar(i + start), i + start)));
  last.value = Math.max(start, Math.min(selected, count));
}

function renderPage() {
  const fragment = document.createDocumentFragment();
  for (const [index, word] of session.words.entries()) {
    const slot = document.createElement('span');
    const revealed = session.studying || ['firstTry', 'corrected'].includes(word.state);
    slot.className = 'slot';
    slot.classList.toggle('revealed', revealed);
    slot.classList.toggle('current', !session.studying && index === session.cursor);
    slot.classList.toggle('skipped', word.state === 'skipped');
    const glyph = document.createElement('span');
    glyph.className = 'glyph';
    glyph.textContent = word.display;
    slot.append(glyph);
    fragment.append(slot, ' ');
    if (word.last) {
      const marker = document.createElement('span');
      marker.className = 'slot';
      marker.classList.toggle('revealed', revealed || word.state === 'skipped');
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

async function listen() {
  if (recognition || preparing || !session || session.studying || session.completedAt) return;
  status('checking');
  byId('status').scrollIntoView({block: 'nearest'});
  const current = session;
  preparing = true;
  byId('listen').disabled = true;
  try {
    if (!language) {
      language = await findLanguage();
    }
    if (session !== current || session.completedAt) return;
    if (!language) {
      status('unsupported');
      return;
    }
    const audio = new recognitionType();
    audio.lang = language;
    audio.processLocally = true;
    audio.continuous = true;
    audio.interimResults = false;
    recognition = audio;
    audio.onstart = () => {
      if (recognition !== audio) return;
      clearTimeout(startTimer);
      status('listening');
    };
    audio.onresult = event => {
      if (recognition !== audio) return;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (!result.isFinal) continue;
        const alternative = result[0];
        const checked = checkSpeech(session.words, session.cursor, alternative.transcript, alternative.confidence >= .65);
        session.cursor = checked.cursor;
        renderPage();
        if (session.cursor === session.words.length) {
          finish();
          return;
        }
        status(checked.outcome);
        if (checked.outcome !== 'listening') return;
      }
    };
    audio.onerror = ({error}) => {
      if (recognition !== audio) return;
      stop();
      if (error === 'language-not-supported' || error === 'service-not-allowed') {
        language = null;
        status('unsupported');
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
      else if (statusKey === 'listening') status('paused');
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
      status(error.message === 'speech-check-timeout' ? 'checkTimeout' : language ? 'microphone' : 'unsupported');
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
    words: makeQuiz(selected, start, end), cursor: 0, studying: true
  };
  setup.hidden = true;
  byId('exercise').hidden = false;
  byId('study-actions').hidden = false;
  byId('test-actions').hidden = true;
  renderPage();
  status('study');
  if (focus) byId('hide-verses').focus();
}

setup.addEventListener('submit', event => {
  event.preventDefault();
  openStudy(surahs[surah.selectedIndex], Number(first.value), Number(last.value));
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
  status();
  surah.focus();
};
byId('listen').onclick = listen;
byId('stop').onclick = () => { stop(); status('paused'); };
byId('skip').onclick = () => {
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
