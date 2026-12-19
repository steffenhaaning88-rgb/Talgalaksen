// The holo answer panel used by every game.
//
//   const panel = createAnswerPanel({ mode: kadet.answerMode });
//   const res = await panel.ask(problem);   // { ok, value, raw, ms, usedHint, notSimplest }
//
// 'type' mode: number pad with minus, comma and fraction keys (and the real keyboard).
// 'choose' mode: four answer buttons (keys 1–4).
// After a wrong answer it shows the right answer, the tip and the worked steps,
// and waits for "Videre". After a right answer it closes by itself.

import { checkAnswer, makeChoices } from '../math/index.js';
import { sfx } from './sound.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Show "3/4" as a stacked fraction inside text. */
export const pretty = (s) => esc(s).replace(/(−?\d+)\/(\d+)/g, '<span class="frac"><span>$1</span><span>$2</span></span>');

/** Read a problem aloud with the device's Danish voice (if it has one). */
export function speak(text) {
  try {
    const sy = window.speechSynthesis; if (!sy) return false;
    const t = String(text).replace(/<[^>]+>/g, '').replace(/(\d+)\/(\d+)/g, '$1 over $2').replace(/×|·/g, ' gange ').replace(/÷/g, ' divideret med ').replace(/(?<=[\dx)])\s*:\s*(?=[\d(−-])/g, ' divideret med ')
      .replace(/−/g, ' minus ').replace(/\+/g, ' plus ').replace(/=/g, ' er lig med ').replace(/\?/g, ' hvad? ').replace(/√/g, 'kvadratroden af ').replace(/²/g, ' i anden').replace(/³/g, ' i tredje').replace(/%/g, ' procent').replace(/°C/g, ' grader');
    sy.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'da-DK'; u.rate = 0.9;
    const v = sy.getVoices().find((x) => x.lang?.toLowerCase().startsWith('da')); if (v) u.voice = v;
    sy.speak(u); return true;
  } catch { return false; }
}
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

const PRAISE = ['Rigtigt!', 'Flot!', 'Præcis!', 'Tal-Kraften er stærk!', 'Super!', 'Pletskud!', 'Sådan!'];

export function createAnswerPanel({ mode = 'choose', parent = document.body, autoCloseMs = 850, showHintButton = true } = {}) {
  const el = document.createElement('div');
  el.className = 'ap holo closed';
  parent.appendChild(el);
  let state = null; // the question being asked

  function render() {
    const p = state.problem;
    const long = p.question.length > 34;
    el.innerHTML = `
      <div class="ap-top"><span class="chip">${esc(p.category)}</span><span style="display:flex;gap:6px;align-items:center">${canSpeak ? '<button class="chip ap-say" title="Læs op" style="cursor:pointer;background:none">🔊</button>' : ''}<span class="chip">${p.grade}. kl.</span></span></div>
      <div class="ap-q ${long ? 'long' : ''}">${pretty(p.question)}</div>
      ${state.mode === 'type' ? `<div class="ap-display" aria-live="polite"></div>
        <div class="ap-keys">
          ${['7', '8', '9', '⌫', '4', '5', '6', '−', '1', '2', '3', 'OK', p.kind === 'fraction' ? '/' : ',', '0', p.kind === 'fraction' ? ',' : ' '].map((k) => keyBtn(k, p)).join('')}
        </div>` : `<div class="ap-choices">${state.choices.map((c, i) => `<button data-c="${i}"><span class="n">${i + 1}</span>${pretty(c)}</button>`).join('')}</div>`}
      ${showHintButton ? `<div style="text-align:center"><button class="btn ap-hintbtn" style="margin-top:10px;padding:.4em 1em;font-size:.9rem">💡 Tip</button></div>` : ''}
      <div class="ap-hint hidden"></div>`;
    if (state.mode === 'type') drawDisplay();
    el.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); press(b.dataset.k); }));
    el.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => choose(+b.dataset.c)));
    el.querySelector('.ap-hintbtn')?.addEventListener('click', showHint);
    el.querySelector('.ap-say')?.addEventListener('click', () => speak(p.question));
  }
  function keyBtn(k, p) {
    if (k === ' ') return '<span></span>';
    if (k === 'OK') return `<button class="ok" data-k="ok" aria-label="Svar">✓</button>`;
    if (k === '−' && !p.allowNegative && p.grade < 5) return '<span></span>';
    if (k === ',' && !p.allowDecimal && p.grade < 4) return '<span></span>';
    return `<button class="${/\d/.test(k) ? '' : 'fn'}" data-k="${k === '⌫' ? 'del' : k}">${k}</button>`;
  }
  function drawDisplay() {
    const d = el.querySelector('.ap-display'); if (!d) return;
    const t = state.typed;
    d.innerHTML = t ? `${pretty(t)}<span class="cursor"></span>` : `<span class="ph">Skriv dit svar</span><span class="cursor"></span>`;
  }
  function press(k) {
    if (!state || state.done) return;
    let t = state.typed;
    if (k === 'ok') return submit(t);
    if (k === 'del') t = t.slice(0, -1);
    else if (k === '−' || k === '-') t = t.startsWith('−') ? t.slice(1) : '−' + t;
    else if (k === ',' || k === '.') { if (!/,\d*$/.test(t) && !t.includes(',')) t += (t === '' || t === '−' ? '0' : '') + ','; }
    else if (k === '/') { if (!t.includes('/') && /\d$/.test(t)) t += '/'; }
    else if (k === ' ') { if (/\d$/.test(t) && !t.includes(' ') && !t.includes('/')) t += ' '; }
    else if (/^\d$/.test(k)) { if (t.replace(/\D/g, '').length < 10) t += k; }
    if (t !== state.typed) sfx('tick');
    state.typed = t; drawDisplay();
  }
  function choose(i) { if (!state || state.done) return; state.picked = i; submit(state.choices[i]); }
  function showHint() {
    if (!state || state.done) return;
    state.usedHint = true; sfx('hint');
    const h = el.querySelector('.ap-hint'); h.classList.remove('hidden'); h.innerHTML = `💡 ${pretty(state.problem.tip)}`;
    el.querySelector('.ap-hintbtn')?.remove();
  }
  function submit(raw) {
    const p = state.problem, r = checkAnswer(p, raw);
    if (r.empty) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return; }
    state.done = true;
    const result = { ok: r.ok, value: r.value, raw, ms: performance.now() - state.t0, usedHint: state.usedHint, notSimplest: r.notSimplest };
    if (state.mode === 'choose') {
      el.querySelectorAll('[data-c]').forEach((b, i) => { if (checkAnswer(p, state.choices[i]).ok) b.classList.add('right'); else if (i === state.picked) b.classList.add('wrong'); b.disabled = true; });
    }
    r.ok ? sfx('right') : sfx('wrong');
    feedback(result);
  }
  function feedback(result) {
    const p = state.problem, fb = document.createElement('div');
    fb.className = `ap-fb ${result.ok ? 'good' : 'bad'}`;
    if (result.ok) {
      fb.innerHTML = `<div class="verdict">${PRAISE[Math.floor(Math.random() * PRAISE.length)]}</div>` +
        (result.notSimplest ? `<div class="tip">Helt rigtigt! Brøken kan også forkortes til ${pretty(p.displayAnswer)}.</div>` : '');
      el.querySelector('.ap-keys, .ap-hintbtn')?.remove();
      el.querySelector('.ap-hint')?.remove();
      el.appendChild(fb);
      const wait = result.notSimplest ? autoCloseMs + 1500 : autoCloseMs;
      setTimeout(() => finish(result), wait);
      return;
    }
    el.innerHTML = '';
    fb.innerHTML = `<div class="ap-top"><span class="chip">${esc(p.category)}</span><span class="chip">${p.grade}. kl.</span></div>
      <div class="ap-q ${p.question.length > 34 ? 'long' : ''}">${pretty(p.question)}</div>
      <div class="verdict">Ikke helt …</div>
      <div class="answer">Svaret er <b>${pretty(p.displayAnswer)}</b>${result.raw ? ` <span style="color:var(--muted)">(du svarede ${pretty(result.raw)})</span>` : ''}</div>
      ${p.steps?.length ? `<ol>${p.steps.map((s) => `<li>${pretty(s)}</li>`).join('')}</ol>` : ''}
      <div class="tip">💡 ${pretty(p.tip)}</div>
      <button class="btn primary ap-next" style="margin-top:6px;min-width:50%">Videre ➜</button>`;
    el.appendChild(fb);
    const next = fb.querySelector('.ap-next'); next.addEventListener('click', () => finish(result)); state.next = () => finish(result);
    setTimeout(() => next.focus(), 50);
  }
  function finish(result) {
    if (!state || state.finished) return;
    state.finished = true; const resolve = state.resolve; state = null;
    el.classList.add('closed'); document.body.classList.remove('panel-open');
    resolve(result);
  }
  function onKey(e) {
    if (!state) return;
    if (state.done) { if ((e.key === 'Enter' || e.key === ' ') && state.next) { e.preventDefault(); state.next(); } return; }
    if (state.mode === 'choose') { const i = +e.key - 1; if (i >= 0 && i < state.choices.length) { e.preventDefault(); choose(i); } return; }
    const map = { Enter: 'ok', Backspace: 'del', '-': '−', ',': ',', '.': ',', '/': '/', ' ': ' ' };
    const k = /^\d$/.test(e.key) ? e.key : map[e.key];
    if (k) { e.preventDefault(); press(k); }
  }
  window.addEventListener('keydown', onKey);

  return {
    /** Ask one problem. Resolves when the child has answered (and read the explanation if wrong). */
    ask(problem, opts = {}) {
      if (state) finish({ ok: false, cancelled: true });
      return new Promise((resolve) => {
        const m = opts.mode || mode;
        state = { problem, mode: m, typed: '', resolve, t0: performance.now(), usedHint: false, done: false,
          choices: m === 'choose' ? makeChoices(problem) : null };
        render(); el.classList.remove('closed'); document.body.classList.add('panel-open');
        if (window.__testMode) window.__lastProblem = problem;
      });
    },
    setMode(m) { mode = m; },
    get open() { return !!state; },
    cancel() { if (state) finish({ ok: false, cancelled: true }); },
    destroy() { window.removeEventListener('keydown', onKey); el.remove(); },
  };
}

/** Small message at the top of the screen. */
export function toast(html, color = 'var(--gold)') {
  let wrap = document.querySelector('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; document.body.appendChild(wrap); }
  const t = document.createElement('div'); t.className = 'toast holo'; t.style.color = color; t.innerHTML = html;
  wrap.appendChild(t); setTimeout(() => t.remove(), 3200);
}
