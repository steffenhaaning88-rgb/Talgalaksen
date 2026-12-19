// Tests for the shared Kadet-ID, with a fake localStorage. Run: npm test
import assert from 'node:assert/strict';
const mem = new Map();
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };

const P = await import('../shared/profile.js');
const { makeProblem } = await import('../shared/math/index.js');

assert.equal(P.loadKadet(), null);
const k = P.newKadet({ name: '  Ida  ', grade: 6, cls: 'pilot' });
assert.equal(k.name, 'Ida');
P.saveKadet(k);
assert.equal(P.loadKadet().grade, 6);

// answers update stats, xp and bond
const p = makeProblem({ grade: 6, topic: 'procent' });
const r = P.kadetAnswer(k, p, true, { streak: 3 });
assert.ok(r.gained > 0);
assert.equal(k.mathStats.categories.procent.correct, 1);
P.kadetAnswer(k, p, false);
assert.equal(k.mathStats.categories.procent.wrong, 1);
assert.equal(k.mathStats.recentErrors.length, 1);
assert.equal(P.weekSummary(k).at(-1).correct, 1);
assert.equal(P.loadKadet().total, 2);

// a damaged save never crashes
mem.set(P.KADET_KEY, '{not json'); assert.equal(P.loadKadet(), null);
assert.equal(P.normalizeKadet({ robots: ['nope'], robot: 'nope', mathStats: 'x' }).robot, 'bip10');

// import a Tal-Riget 3D hero, stats included
mem.set('talrigets3d_save_v1', JSON.stringify({ name: 'Bo', grade: 4, heroClass: 'troldmand', level: 9, answerMode: 'type', mathStats: { categories: { gange: { correct: 5, wrong: 9 } }, tables: { 7: { correct: 1, wrong: 6 } } } }));
const h = P.findTalRigetHero(); assert.equal(h.name, 'Bo');
const k2 = P.kadetFromTalRiget(h);
assert.equal(k2.cls, 'mekaniker'); assert.equal(k2.mathStats.tables[7].wrong, 6); assert.equal(k2.answerMode, 'type'); assert.equal(k2.xp, 200);

// export / import round trip
const back = P.importKadet(P.exportKadet(k2)); assert.equal(back.name, 'Bo');
assert.throws(() => P.importKadet('{"a":1}'));

// robots
assert.ok(P.unlockRobot(k2, 'skru')); assert.ok(!P.unlockRobot(k2, 'skru')); assert.ok(!P.unlockRobot(k2, 'fake'));
assert.equal(P.bondLevel(0), 0); assert.equal(P.bondLevel(60), 2); assert.equal(P.bondLevel(9999), 5);
console.log('profile ok ✓');
