// Generates thousands of problems at every grade, difficulty and topic and checks
// that each one is well-formed and that its own answer is accepted. Run: npm test
import assert from 'node:assert/strict';
import { makeProblem, checkAnswer, topicsFor, makeChoices, emptyStats, recordAnswer, weakSpot, GRADES, DIFFICULTIES } from '../shared/math/index.js';
import { readValues } from '../shared/math/num.js';

let n = 0, fails = 0;
const bad = (p, why) => { fails++; if (fails < 25) console.error('✗', why, JSON.stringify({ q: p.question, a: p.answer, d: p.displayAnswer, g: p.grade, t: p.topic })); };

for (const grade of GRADES) for (const difficulty of DIFFICULTIES) for (const { id } of [{ id: null }, ...topicsFor(grade)]) {
  for (let i = 0; i < 400; i++) {
    const p = makeProblem({ grade, difficulty, topic: id, adaptive: false }); n++;
    const text = [p.question, p.tip, p.displayAnswer, ...(p.steps || [])].join(' | ');
    if (/undefined|NaN|Infinity|\bnull\b|\[object/.test(text)) bad(p, 'bad text');
    if (!Number.isFinite(p.answer)) bad(p, 'answer not finite');
    if (!checkAnswer(p, p.displayAnswer).ok) bad(p, 'own answer rejected');
    if (!p.allowNegative && p.answer < 0) bad(p, 'negative not allowed');
    if (p.kind === 'number' && !p.allowDecimal && !Number.isInteger(p.answer)) bad(p, 'decimal answer not allowed');
    if (Math.abs(p.answer) > 1e7) bad(p, 'answer too big');
    if (p.fraction) {
      if (p.fraction.d > 200) bad(p, 'denominator too big');
      const { n: a, d } = p.fraction; if (!checkAnswer(p, `${a * 2}/${d * 2}`).ok) bad(p, 'equal fraction rejected');
      if (d !== 1 && checkAnswer(p, `${a + 1}/${d}`).ok) bad(p, 'wrong fraction accepted');
    }
    if (checkAnswer(p, String(p.answer + 1)).ok && (p.tol ?? 0) < 1) bad(p, 'wrong answer accepted');
    if (id && grade >= 5 && p.topic !== id) bad(p, `topic ${p.topic} instead of ${id}`);
    if (i % 20 === 0) {
      const ch = makeChoices(p);
      if (ch.length !== 4 || new Set(ch).size !== 4) bad(p, 'choices: ' + ch.join(' ; '));
      if (ch.filter((c) => checkAnswer(p, c).ok).length !== 1) bad(p, 'choices need exactly one right: ' + ch.join(' ; '));
    }
  }
}

// parsing
assert.deepEqual(readValues('3,5'), [3.5]);
assert.deepEqual(readValues('−4'), [-4]);
assert.deepEqual(readValues('1 1/2'), [1.5]);
assert.ok(readValues('1.500').includes(1500) && readValues('1.500').includes(1.5));
assert.deepEqual(readValues('abc'), []);
assert.deepEqual(readValues('3/0'), []);
const half = makeProblem({ grade: 5, topic: 'brok' });
assert.equal(typeof checkAnswer(half, '').empty, 'boolean');

// adaptive: a weak topic is found and asked for more often
const s = emptyStats();
for (let i = 0; i < 10; i++) recordAnswer(s, { statCat: 'procent' }, i < 3);
for (let i = 0; i < 10; i++) recordAnswer(s, { statCat: 'brok' }, true);
assert.equal(weakSpot(s, 6).id, 'procent');
let pct = 0; for (let i = 0; i < 2000; i++) if (makeProblem({ grade: 6, stats: s }).topic === 'procent') pct++;
assert.ok(pct / 2000 > 0.3, 'weak topic should come up more often, got ' + pct / 2000);

console.log(`${n} problems checked, ${fails} problems failed`);
if (fails) process.exit(1);
console.log('math ok ✓');
