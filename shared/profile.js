// Kadet-ID: one profile shared by every Tal-Galaksen game.
// All games live under the same https://<user>.github.io address, so they share
// the browser's storage. Each game keeps its own progress in kadet.games[gameId].

import { emptyStats, recordAnswer, GRADES } from './math/index.js';
import { CLASSES, ROBOTS, SKINS as SKINS_DAYS, rankFor } from './theme.js';

export const KADET_KEY = 'talgalaksen_kadet_v1';
const TALRIGET_KEYS = ['talrigets3d_save_v1', 'talrigets_helte_save_v1'];
const VERSION = 1;

const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ignore */ } },
};

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function newKadet({ name = '', grade = 3, cls = 'stjerneridder', answerMode = 'choose', difficulty = 'medium' } = {}) {
  return {
    v: VERSION, created: Date.now(), name: String(name).trim().slice(0, 20) || 'Kadet',
    grade: GRADES.includes(+grade) ? +grade : 3, cls: CLASSES[cls] ? cls : 'stjerneridder', answerMode, difficulty,
    xp: 0, robot: 'bip10', robots: ['bip10'], robotBond: { bip10: 0 }, skins: [], skin: null,
    correct: 0, total: 0, bestStreak: 0, mathStats: emptyStats(), weekLog: {},
    daily: { last: null, streak: 0, shieldUsedWeek: null }, games: {}, importedFrom: null,
  };
}

/** Make an old or damaged save safe to use (never throws). */
export function normalizeKadet(d) {
  const base = newKadet(d || {});
  if (!d || typeof d !== 'object') return base;
  const k = { ...base, ...d, v: VERSION };
  const ms = emptyStats();
  for (const [cat, c] of Object.entries(d.mathStats?.categories || {})) ms.categories[cat] = { correct: +c?.correct || 0, wrong: +c?.wrong || 0 };
  for (let i = 1; i <= 10; i++) { const t = d.mathStats?.tables?.[i]; if (t) ms.tables[i] = { correct: +t.correct || 0, wrong: +t.wrong || 0 }; }
  ms.recentErrors = Array.isArray(d.mathStats?.recentErrors) ? d.mathStats.recentErrors.slice(0, 15) : [];
  k.mathStats = ms;
  if (!Array.isArray(k.robots) || !k.robots.length) k.robots = ['bip10'];
  k.robots = k.robots.filter((r) => ROBOTS.some((x) => x.id === r));
  if (!k.robots.includes(k.robot)) k.robot = k.robots[0] || 'bip10';
  if (typeof k.games !== 'object' || !k.games) k.games = {};
  return k;
}

export function loadKadet() {
  const raw = store.get(KADET_KEY);
  if (!raw) return null;
  try { return normalizeKadet(JSON.parse(raw)); } catch { return null; }
}
export const saveKadet = (k) => store.set(KADET_KEY, JSON.stringify(k));
export const deleteKadet = () => store.del(KADET_KEY);

/** A hero from Tal-Rigets Helte (3D or 2D) on this site, or null. */
export function findTalRigetHero() {
  for (const key of TALRIGET_KEYS) {
    const raw = store.get(key); if (!raw) continue;
    try {
      const d = JSON.parse(raw), h = d.hero || d; // the 2D game nests the hero
      if (!h || (!h.name && !h.mathStats)) continue;
      return { key, name: h.name || 'Regnehelt', grade: +h.grade || 3, heroClass: h.heroClass, answerMode: h.answerMode, level: h.level || 1, mathStats: h.mathStats || null };
    } catch { /* ignore broken saves */ }
  }
  return null;
}

/** Start a kadet from a Tal-Riget hero. Their math statistics come along, so the new game knows what is hard. */
export function kadetFromTalRiget(hero) {
  const cls = Object.values(CLASSES).find((c) => c.talriget === hero.heroClass)?.id || 'stjerneridder';
  const k = newKadet({ name: hero.name, grade: hero.grade, cls, answerMode: hero.answerMode || 'choose' });
  if (hero.mathStats) k.mathStats = normalizeKadet({ mathStats: hero.mathStats }).mathStats;
  k.xp = Math.min(400, (hero.level - 1) * 25); // a small head start, not more
  k.importedFrom = hero.key;
  return k;
}

/**
 * Register an answer. Updates stats, the week log, XP and the robot's bond, and saves.
 * Returns what changed, so a game can show it (new rank, new bond level …).
 */
export function kadetAnswer(k, problem, ok, { streak = 0, xp = null } = {}) {
  recordAnswer(k.mathStats, problem, ok);
  k.total++; if (ok) k.correct++;
  k.bestStreak = Math.max(k.bestStreak, streak);
  const day = today(), w = k.weekLog[day] || (k.weekLog[day] = { c: 0, w: 0, topics: {} });
  ok ? w.c++ : w.w++; w.topics[problem.statCat] = (w.topics[problem.statCat] || 0) + 1;
  // keep 60 days of log
  const days = Object.keys(k.weekLog).sort(); while (days.length > 60) delete k.weekLog[days.shift()];
  const before = rankFor(k.xp).index, bondBefore = bondLevel(k.robotBond[k.robot] || 0);
  let gained = 0;
  if (ok) {
    gained = xp ?? ({ easy: 2, medium: 3, hard: 5 }[problem.difficulty] || 3) + (problem.grade >= 5 ? 1 : 0);
    k.xp += gained;
    k.robotBond[k.robot] = (k.robotBond[k.robot] || 0) + 1;
  }
  saveKadet(k);
  const after = rankFor(k.xp).index, bondAfter = bondLevel(k.robotBond[k.robot] || 0);
  return { gained, rankUp: after > before ? rankFor(k.xp).name : null, bondUp: bondAfter > bondBefore ? bondAfter : null };
}

/** Robot bond level 0–5 from the number of correct answers with that robot. */
export const bondLevel = (n) => [0, 20, 60, 130, 250, 450].filter((x) => n >= x).length - 1;

export function unlockRobot(k, id) {
  if (!ROBOTS.some((r) => r.id === id) || k.robots.includes(id)) return false;
  k.robots.push(id); k.robotBond[id] = 0; saveKadet(k); return true;
}

/** Answers per day for the last 7 days, oldest first, for a parent/teacher overview. */
export function weekSummary(k, now = new Date()) {
  const out = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(now); d.setDate(d.getDate() - i); const key = today(d), w = k.weekLog[key]; out.push({ day: key, correct: w?.c || 0, wrong: w?.w || 0 }); }
  return out;
}

/** Export/import a kadet as a file (so it can move to another computer). */
export const exportKadet = (k) => JSON.stringify({ format: 'talgalaksen-kadet', ...k }, null, 1);
export function importKadet(text) {
  const d = JSON.parse(text);
  if (d.format !== 'talgalaksen-kadet') throw new Error('Det er ikke en Tal-Galaksen kadet-fil.');
  const k = normalizeKadet(d); delete k.format; saveKadet(k); return k;
}

/**
 * Dagens Udfordring: 5 problems a day, 3 right keeps the streak.
 * One missed day per week is forgiven by the streak shield (as in Tal-Riget).
 */
const dayNum = (s) => Math.round(new Date(s + 'T12:00:00').getTime() / 86400000);
const weekOf = (s) => Math.floor((dayNum(s) + 3) / 7);
export function dailyStatus(k, now = new Date()) {
  const d = k.daily || {}, t = today(now);
  if (d.last === t) return { done: true, streak: d.streak || 0 };
  const gap = d.last ? dayNum(t) - dayNum(d.last) : 0;
  const shieldFree = d.shieldUsedWeek !== weekOf(t);
  const alive = !d.last || gap === 1 || (gap === 2 && shieldFree);
  return { done: false, streak: alive ? d.streak || 0 : 0, willUseShield: gap === 2 && shieldFree };
}
export function finishDaily(k, correct, now = new Date()) {
  const st = dailyStatus(k, now), t = today(now);
  if (st.done) return { streak: st.streak, passed: true, newSkins: [] };
  const passed = correct >= 3;
  k.daily = k.daily || {};
  if (passed) {
    if (st.willUseShield) k.daily.shieldUsedWeek = weekOf(t);
    k.daily.streak = st.streak + 1; k.daily.last = t; k.xp += 25;
  }
  const newSkins = [];
  if (passed) { k.skins = k.skins || []; for (const s of SKINS_DAYS) if (k.daily.streak >= s.days && !k.skins.includes(s.id)) { k.skins.push(s.id); newSkins.push(s.id); } }
  saveKadet(k);
  return { streak: k.daily.streak || 0, passed, newSkins };
}
