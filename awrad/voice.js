// Voice counter for the general awrad counter: counts each time the chosen
// phrase is heard, using the browser's free built-in speech recognition.
const STOP = new Set(['الله', 'لله', 'اللهم', 'لا', 'الا', 'و', 'يا', 'على', 'من', 'في', 'به', 'له']);

export function normalize(text) {
  return String(text || '').normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uFEFF]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// The word that marks one repetition: the longest word that is not a common
// filler. "سبحان الله" → سبحان, "لا إله إلا الله" → اله, "الله أكبر" → اكبر.
export function anchorOf(phrase) {
  const words = normalize(phrase).split(' ').filter(Boolean);
  const candidates = words.filter(w => !STOP.has(w));
  const pool = candidates.length ? candidates : words;
  return pool.reduce((a, b) => (b.length > a.length ? b : a), '');
}

export function countIn(transcript, anchor) {
  if (!anchor) return 0;
  return normalize(transcript).split(' ').filter(w => w === anchor || (anchor.length >= 4 && w.endsWith(anchor) && w.length <= anchor.length + 2)).length;
}

export const supported = () => !!(globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition);

// onCount(added) is called with how many new repetitions were heard.
export function createVoiceCounter({ phrase, onCount, onState }) {
  const Recognition = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  if (!Recognition) return null;
  const anchor = anchorOf(phrase);
  let recognition = null, listening = false, counted = [], wake = null, failures = 0;
  const state = s => onState?.(s);
  function start() {
    if (listening) return;
    listening = true; failures = 0; begin();
    navigator.wakeLock?.request('screen').then(w => { wake = w; }).catch(() => {});
  }
  function begin() {
    counted = [];
    recognition = new Recognition();
    recognition.lang = 'ar-SA'; recognition.continuous = true; recognition.interimResults = true; recognition.maxAlternatives = 1;
    recognition.onstart = () => state('listening');
    recognition.onresult = event => {
      failures = 0;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const n = countIn(event.results[i][0].transcript, anchor);
        if (n > (counted[i] || 0)) { const added = n - (counted[i] || 0); counted[i] = n; onCount(added); }
      }
    };
    recognition.onerror = event => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed' || event.error === 'audio-capture') { stop(); state('denied'); }
      else if (event.error !== 'no-speech' && event.error !== 'aborted') failures++;
    };
    // Chrome ends sessions after silence or a while; keep listening until stopped.
    recognition.onend = () => {
      if (!listening) return;
      if (failures > 5) { stop(); state('error'); return; }
      setTimeout(() => { if (listening) try { begin(); } catch { stop(); state('error'); } }, 150);
    };
    try { recognition.start(); } catch { stop(); state('error'); }
  }
  function stop() {
    listening = false;
    try { recognition?.abort(); } catch {}
    recognition = null;
    wake?.release?.().catch(() => {}); wake = null;
    state('stopped');
  }
  return { start, stop, get listening() { return listening; }, anchor };
}
