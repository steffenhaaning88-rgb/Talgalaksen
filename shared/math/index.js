// The shared math engine for all Tal-Galaksen games (2.–7. klasse).
//
//   import { makeProblem, checkAnswer, recordAnswer } from '../shared/math/index.js';
//   const p = makeProblem({ grade: 5, difficulty: 'medium', stats: kadet.mathStats });
//   const r = checkAnswer(p, '3/4');        // { ok, value, notSimplest }
//   recordAnswer(kadet.mathStats, p, r.ok);
//
// 2.–4. klasse uses Tal-Riget's original generator unchanged, so problems,
// tips and statistics match Tal-Rigets Helte. 5.–7. klasse uses upper.js.

import { legacyProblem, legacyWeakSpot } from './legacy.js';
import { UPPER_TOPICS, upperTopicsFor, upperProblem } from './upper.js';
import { readValues, pick, rnd, gcd } from './num.js';

export const GRADES = [2, 3, 4, 5, 6, 7];
export const DIFFICULTIES = ['easy', 'medium', 'hard'];
export const LEGACY_TOPICS = { plus: 'Plus', minus: 'Minus', gange: 'Gange', division: 'Division', blandet: 'Blandet' };

/** The topics a child can practise at a grade, as [{ id, name }]. */
export function topicsFor(grade) {
  if (grade <= 4) return (grade === 2 ? ['plus', 'minus', 'gange', 'blandet'] : Object.keys(LEGACY_TOPICS)).map((id) => ({ id, name: LEGACY_TOPICS[id] }));
  return upperTopicsFor(grade).map((id) => ({ id, name: UPPER_TOPICS[id].name }));
}
export const topicName = (id) => LEGACY_TOPICS[id] || UPPER_TOPICS[id]?.name || id;

/** Empty statistics, compatible with Tal-Riget's mathStats (extra categories are added as they are used). */
export function emptyStats() {
  const categories = {}; [...Object.keys(LEGACY_TOPICS), ...Object.keys(UPPER_TOPICS)].forEach((k) => (categories[k] = { correct: 0, wrong: 0 }));
  const tables = {}; for (let i = 1; i <= 10; i++) tables[i] = { correct: 0, wrong: 0 };
  return { categories, tables, recentErrors: [] };
}

/** The topic (or times table) the child gets wrong most often, or null. Same 85 % rule as Tal-Riget. */
export function weakSpot(stats, grade) {
  if (!stats) return null;
  if (grade <= 4) return legacyWeakSpot(stats, grade);
  const weak = upperTopicsFor(grade).map((id) => {
    const c = stats.categories?.[id]; if (!c || !c.wrong) return null;
    const total = c.correct + c.wrong; return c.correct / total < 0.85 ? { kind: 'category', id, acc: c.correct / total, total } : null;
  }).filter(Boolean);
  weak.sort((a, b) => a.acc - b.acc || b.total - a.total);
  return weak[0] || null;
}

// Boss/zone "focus" ids from Tal-Riget, mapped to the new topics for 5.–7. klasse.
const FOCUS_UPPER = {
  plus_minus_easy: ['negative', 'decimal'], mult_div: ['storetal', 'decimal'], minus_missing: ['ligning'], tables: ['storetal', 'potens'],
  div_half_double: ['brok', 'procent'], seq_decimal: ['decimal', 'brok'], order_ops: ['hierarki'], equations: ['ligning'],
};

let nextId = 1;
/**
 * Make one problem.
 * @param {object} o
 * @param {number} o.grade 2–7
 * @param {'easy'|'medium'|'hard'} [o.difficulty]
 * @param {string} [o.topic]  force a topic id (see topicsFor). A topic id can also be one of Tal-Riget's focus ids or a list of ids.
 * @param {object} [o.stats]  mathStats, used to give weak topics more often (adaptive)
 * @param {boolean} [o.adaptive=true]
 * @param {number} [o.table]  2.–4. klasse: force a times table
 * @param {boolean} [o.review=true] 5.–7. klasse: now and then mix in a hard 4.-klasse problem
 */
export function makeProblem(o = {}) {
  const grade = Math.max(2, Math.min(7, Math.round(o.grade || 3))), difficulty = DIFFICULTIES.includes(o.difficulty) ? o.difficulty : 'medium';
  const adaptive = o.adaptive !== false;
  let p;
  if (grade <= 4) {
    let ghost = null, focus = null;
    if (o.table) ghost = { kind: 'table', table: o.table };
    else if (o.topic && LEGACY_TOPICS[o.topic]) ghost = { kind: 'category', id: o.topic };
    else if (o.topic && FOCUS_UPPER[o.topic]) focus = o.topic;
    p = legacyProblem(grade, difficulty, { mathStats: o.stats || null, adaptive, ghost, focus });
    p = { ...p, topic: p.statCat, kind: 'number', steps: [], allowNegative: false };
  } else {
    const topics = upperTopicsFor(grade);
    let topic = null;
    const want = Array.isArray(o.topic) ? o.topic : o.topic ? [o.topic] : [];
    const direct = want.filter((t) => topics.includes(t) || UPPER_TOPICS[t]);
    const viaFocus = want.flatMap((t) => FOCUS_UPPER[t] || []);
    if (direct.length) topic = pick(direct);
    else if (viaFocus.length && Math.random() < 0.65) topic = pick(viaFocus);
    if (!topic && adaptive && o.stats && Math.random() < 0.35) topic = weakSpot(o.stats, grade)?.id || null;
    if (!topic && o.review !== false && !want.length && Math.random() < 0.1) {
      p = legacyProblem(4, 'hard', { mathStats: o.stats || null, adaptive });
      p = { ...p, topic: p.statCat, kind: 'number', steps: [], allowNegative: false, review: true };
    } else p = upperProblem(grade, difficulty, topic || pick(topics));
  }
  return { id: nextId++, grade, difficulty, tol: 1e-6, ...p };
}

/**
 * Check what the child typed. Accepts Danish and English decimal marks, real and
 * typed minus signs, fractions and mixed numbers. For fraction problems any equal
 * fraction is right; `notSimplest` is true when it could have been reduced further.
 */
export function checkAnswer(problem, raw) {
  const values = readValues(raw);
  if (!values.length) return { ok: false, value: null, empty: !String(raw ?? '').trim() };
  const tol = problem.tol ?? 1e-6;
  const hit = values.find((v) => Math.abs(v - problem.answer) <= tol + 1e-9);
  const ok = hit !== undefined;
  let notSimplest = false;
  const m = String(raw).replace(/[−–—]/g, '-').match(/(\d+)\s*\/\s*(\d+)\s*$/);
  if (ok && m && problem.kind === 'fraction') notSimplest = gcd(+m[1], +m[2]) > 1;
  return { ok, value: ok ? hit : values[0], notSimplest };
}

/** Update mathStats after an answer (same fields as Tal-Riget, so the stats can be shared). */
export function recordAnswer(stats, problem, ok) {
  if (!stats) return;
  const c = stats.categories[problem.statCat] || (stats.categories[problem.statCat] = { correct: 0, wrong: 0 });
  ok ? c.correct++ : c.wrong++;
  if (problem.table && problem.table >= 1 && problem.table <= 10) { const t = stats.tables[problem.table] || (stats.tables[problem.table] = { correct: 0, wrong: 0 }); ok ? t.correct++ : t.wrong++; }
  if (!ok) { stats.recentErrors = [{ q: problem.question, a: problem.displayAnswer, cat: problem.category, t: Date.now() }, ...(stats.recentErrors || [])].slice(0, 15); }
}

/** Three wrong-but-plausible choices + the right one, for multiple-choice mode. */
export function makeChoices(problem, n = 4) {
  const right = problem.answer, set = new Map([[String(right), problem.displayAnswer]]);
  const dec = problem.allowDecimal && !Number.isInteger(right);
  const step = dec ? (Math.abs(right) < 1 ? 0.05 : 0.1) : Math.max(1, Math.round(Math.abs(right) * 0.1));
  let guard = 0;
  while (set.size < n && guard++ < 60) {
    let v = right + pick([-1, 1]) * step * rnd(1, 4);
    if (guard > 30) v = right + rnd(-10, 10);
    if (!problem.allowNegative && v < 0) continue;
    v = Math.round(v * 1000) / 1000;
    const label = problem.fraction && problem.fraction.d !== 1 && guard < 20 ? null : String(v).replace('.', ',').replace('-', '−');
    if (label && !set.has(String(v))) set.set(String(v), label);
    if (problem.fraction && problem.fraction.d !== 1) { // plausible fraction mistakes
      const f = problem.fraction, cand = [`${f.n + 1}/${f.d}`, `${f.n}/${f.d + 1}`, `${Math.max(1, f.n - 1)}/${f.d}`, `${f.d}/${f.n}`];
      for (const c of cand) { const val = readValues(c)[0]; if (set.size < n && Math.abs(val - right) > 1e-9 && ![...set.keys()].some((k) => Math.abs(+k - val) < 1e-9)) set.set(String(val), c); }
    }
  }
  return [...set.values()].sort(() => Math.random() - 0.5);
}

export { UPPER_TOPICS };
