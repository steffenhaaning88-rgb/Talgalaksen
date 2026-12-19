// New problems for 5.–7. klasse. Every generator takes (grade, difficulty) and
// returns a problem in the same shape as Tal-Riget's generator, plus a few extra
// fields: `kind` ('number' | 'fraction'), `steps` (the worked solution shown after
// a wrong answer) and `tol` (allowed rounding error, e.g. for π).
// All numbers are chosen so that the answer comes out "nice" at each grade.

import { rnd, pick, gcd, lcm, fmt, fmtP, frac, fAdd, fSub, fMul, fDiv, fVal, fStr, clean, sup } from './num.js';

const H = { easy: 0, medium: 1, hard: 2 };
/** Build a number problem. */
function num(topic, cat, question, answer, tip, steps = [], extra = {}) {
  const a = clean(answer);
  return { question, answer: a, displayAnswer: fmt(a), category: cat, statCat: topic, topic, kind: 'number', tip, steps,
    allowDecimal: !Number.isInteger(a) || !!extra.allowDecimal, allowNegative: a < 0 || !!extra.allowNegative, ...extra };
}
/** Build a fraction problem (any equal fraction, decimal or mixed number is accepted). */
function fr(topic, cat, question, f, tip, steps = [], extra = {}) {
  return { question, answer: fVal(f), fraction: f, displayAnswer: fStr(f), category: cat, statCat: topic, topic,
    kind: f.d === 1 ? 'number' : 'fraction', tip, steps, allowDecimal: f.d !== 1, allowNegative: f.n < 0, ...extra };
}
const F = (f) => fStr(f);

// ---------------------------------------------------------------- brøker
const brok = {
  5(h) {
    const t = pick(h === 0 ? ['af'] : h === 1 ? ['af', 'same', 'same'] : ['same', 'forkort', 'af2']);
    if (t === 'af' || t === 'af2') {
      const d = pick([2, 3, 4, 5, 10]), n = t === 'af' ? 1 : rnd(2, d - 1) || 1, k = rnd(2, 9), tot = d * k;
      return num('brok', 'Brøk af et tal', `${n}/${d} af ${tot} = ?`, n * k,
        `Find først 1/${d}: ${tot} ÷ ${d} = ${k}.${n > 1 ? ` Gang så med ${n}.` : ''}`,
        [`1/${d} af ${tot} = ${tot} ÷ ${d} = ${k}`, ...(n > 1 ? [`${n}/${d} af ${tot} = ${n} × ${k} = ${n * k}`] : [])]);
    }
    if (t === 'same') {
      const d = pick([5, 6, 7, 8, 9, 10, 12]), a = rnd(1, d - 2), b = rnd(1, d - a - 1 || 1), minus = h > 0 && Math.random() < 0.4;
      const [x, y] = minus ? [Math.max(a, b) + 1, Math.min(a, b)] : [a, b], res = frac(minus ? x - y : x + y, d);
      return fr('brok', 'Brøker med samme nævner', `${x}/${d} ${minus ? '−' : '+'} ${y}/${d} = ?`, res,
        `Nævneren (${d}) bliver den samme. Regn kun med tællerne: ${x} ${minus ? '−' : '+'} ${y}.`,
        [`${x}/${d} ${minus ? '−' : '+'} ${y}/${d} = ${minus ? x - y : x + y}/${d}`, ...(res.d !== d ? [`Forkortet: ${F(res)}`] : [])]);
    }
    const base = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [1, 5], [3, 5]]), k = rnd(2, 4);
    return num('brok', 'Forkort brøken', `${base[0] * k}/${base[1] * k} = ?/${base[1]}`, base[0],
      `Hvad er ${base[1] * k} divideret med for at give ${base[1]}? Divider tælleren med det samme tal.`,
      [`${base[1] * k} ÷ ${k} = ${base[1]}`, `${base[0] * k} ÷ ${k} = ${base[0]}`]);
  },
  6(h) {
    const t = pick(h === 0 ? ['gangHel', 'dec'] : h === 1 ? ['diffEasy', 'gangHel', 'dec'] : ['diffEasy', 'diffEasy', 'gangHel']);
    if (t === 'diffEasy') {
      const d1 = pick([2, 3, 4, 5]), m = pick([2, 3]), d2 = d1 * m, a = frac(rnd(1, d1 - 1), d1), b = frac(rnd(1, d2 - 1), d2);
      const minus = h === 2 && fVal(a) > fVal(b) && Math.random() < 0.5, res = minus ? fSub(a, b) : fAdd(a, b);
      return fr('brok', 'Brøker med forskellig nævner', `${F(a)} ${minus ? '−' : '+'} ${F(b)} = ?`, res,
        `Forlæng ${F(a)} så den får nævneren ${d2}: gang tæller og nævner med ${d2 / a.d}.`,
        [`${F(a)} = ${a.n * (d2 / a.d)}/${d2}`, `${a.n * (d2 / a.d)}/${d2} ${minus ? '−' : '+'} ${b.n * (d2 / b.d)}/${d2} = ${F(res)}`]);
    }
    if (t === 'gangHel') {
      const d = pick([2, 3, 4, 5, 6, 8]), n = rnd(1, d - 1), k = h === 0 ? d * rnd(1, 4) : rnd(2, 9), res = frac(n * k, d);
      return fr('brok', 'Brøk gange helt tal', `${n}/${d} × ${k} = ?`, res,
        `Gang kun tælleren: ${n} × ${k} = ${n * k}. Nævneren bliver ${d}.`, [`${n}/${d} × ${k} = ${n * k}/${d}`, ...(res.d !== d ? [`= ${F(res)}`] : [])]);
    }
    const f = pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [7, 10], [1, 20], [3, 20], [1, 8]]);
    return num('brok', 'Brøk som decimaltal', `Skriv ${f[0]}/${f[1]} som decimaltal`, f[0] / f[1],
      `Divider tælleren med nævneren: ${f[0]} ÷ ${f[1]}. Tip: Forlæng evt. til nævneren 10, 100 eller 1000.`, [`${f[0]} ÷ ${f[1]} = ${fmt(f[0] / f[1])}`]);
  },
  7(h) {
    const t = pick(h === 0 ? ['diff', 'mulF'] : h === 1 ? ['diff', 'mulF', 'divH'] : ['diff', 'mulF', 'divF', 'divH']);
    const r = (d) => frac(rnd(1, d - 1), d);
    if (t === 'diff') {
      let d1 = pick([2, 3, 4, 5, 6]), d2 = pick([3, 4, 5, 7, 8].filter((x) => x !== d1));
      const a = r(d1), b = r(d2), minus = Math.random() < 0.5, res = minus ? fSub(a, b) : fAdd(a, b), L = lcm(a.d, b.d);
      return fr('brok', 'Brøker med forskellig nævner', `${F(a)} ${minus ? '−' : '+'} ${F(b)} = ?`, res,
        `Find en fælles nævner, fx ${L}. Forlæng begge brøker, og regn så med tællerne.`,
        [`${F(a)} = ${a.n * L / a.d}/${L} og ${F(b)} = ${b.n * L / b.d}/${L}`, `${a.n * L / a.d}/${L} ${minus ? '−' : '+'} ${b.n * L / b.d}/${L} = ${F(res)}`]);
    }
    if (t === 'mulF') {
      const a = r(pick([2, 3, 4, 5])), b = r(pick([3, 4, 5, 6, 7])), res = fMul(a, b);
      return fr('brok', 'Brøk gange brøk', `${F(a)} × ${F(b)} = ?`, res, 'Gang tæller med tæller og nævner med nævner. Forkort til sidst.',
        [`${F(a)} × ${F(b)} = ${a.n * b.n}/${a.d * b.d}`, `= ${F(res)}`]);
    }
    if (t === 'divH') {
      const a = r(pick([2, 3, 4, 5, 6])), k = rnd(2, 5), res = fDiv(a, frac(k));
      return fr('brok', 'Brøk divideret med helt tal', `${F(a)} ÷ ${k} = ?`, res, `At dividere med ${k} er det samme som at gange nævneren med ${k}.`,
        [`${F(a)} ÷ ${k} = ${a.n}/${a.d * k}`, `= ${F(res)}`]);
    }
    const a = r(pick([2, 3, 4, 5])), b = r(pick([2, 3, 4, 5])), res = fDiv(a, b);
    return fr('brok', 'Brøk divideret med brøk', `${F(a)} ÷ ${F(b)} = ?`, res, `Gang med den omvendte brøk: ${F(a)} × ${b.d}/${b.n}.`,
      [`${F(a)} × ${b.d}/${b.n} = ${a.n * b.d}/${a.d * b.n}`, `= ${F(res)}`]);
  },
};

// ---------------------------------------------------------------- decimaltal
const decimal = {
  5(h) {
    const t = pick(h === 0 ? ['plus', 'gangH'] : ['plus', 'gangH', 'divH']);
    if (t === 'plus') {
      const a = rnd(12, 95) / 10, b = rnd(105, 690) / 100, minus = h > 0 && Math.random() < 0.5;
      const [x, y] = minus ? [Math.max(a, b), Math.min(a, b)] : [a, b], res = minus ? x - y : x + y;
      return num('decimal', 'Plus og minus med decimaltal', `${fmt(x)} ${minus ? '−' : '+'} ${fmt(y)} = ?`, res,
        'Stil kommaerne under hinanden. Tilføj evt. et 0, så begge tal har lige mange decimaler.', [`${fmt(x)} ${minus ? '−' : '+'} ${fmt(y)} = ${fmt(res)}`]);
    }
    if (t === 'gangH') {
      const a = rnd(12, h === 0 ? 49 : 89) / 10, k = rnd(2, 9);
      return num('decimal', 'Decimaltal gange helt tal', `${fmt(a)} × ${k} = ?`, a * k,
        `Regn ${Math.round(a * 10)} × ${k} uden komma, og sæt så kommaet én plads fra højre.`, [`${Math.round(a * 10)} × ${k} = ${Math.round(a * 10) * k}`, `${fmt(a)} × ${k} = ${fmt(a * k)}`]);
    }
    const k = rnd(2, 9), q = rnd(11, 49) / 10, a = q * k;
    return num('decimal', 'Decimaltal divideret med helt tal', `${fmt(a)} ÷ ${k} = ?`, q,
      `Regn ${Math.round(a * 10)} ÷ ${k} uden komma, og sæt kommaet ind igen bagefter.`, [`${Math.round(a * 10)} ÷ ${k} = ${Math.round(q * 10)}`, `${fmt(a)} ÷ ${k} = ${fmt(q)}`]);
  },
  6(h) {
    const t = pick(h === 0 ? ['ti', 'gangD'] : ['ti', 'gangD', 'gangD']);
    if (t === 'ti') {
      const p = pick([10, 100, 1000]), a = rnd(105, 9875) / 100, div = Math.random() < 0.5, res = div ? a / p : a * p, n = String(p).length - 1;
      return num('decimal', 'Gange og dividere med 10, 100, 1000', `${fmt(a)} ${div ? '÷' : '×'} ${p} = ?`, res,
        `Flyt kommaet ${n} plads${n > 1 ? 'er' : ''} til ${div ? 'venstre' : 'højre'}.`, [`${fmt(a)} ${div ? '÷' : '×'} ${p} = ${fmt(res, 5)}`]);
    }
    const a = rnd(2, h === 2 ? 45 : 12) / 10 * (h === 2 ? 1 : 1), b = rnd(2, 9) / 10 + (h > 0 ? rnd(1, 3) : 0);
    const ia = Math.round(a * 10), ib = Math.round(b * 10);
    return num('decimal', 'Decimaltal gange decimaltal', `${fmt(a)} × ${fmt(b)} = ?`, a * b,
      `Regn ${ia} × ${ib} uden komma. Svaret skal have lige så mange decimaler som de to tal tilsammen (2).`, [`${ia} × ${ib} = ${ia * ib}`, `${fmt(a)} × ${fmt(b)} = ${fmt(a * b)}`]);
  },
  7(h) {
    const t = pick(h === 0 ? ['afrund', 'divD'] : ['divD', 'divD', 'afrund', 'gangD']);
    if (t === 'afrund') {
      const a = rnd(10001, 99999) / 1000, d = pick([0, 1, 2]), res = Math.round(a * 10 ** d) / 10 ** d;
      return num('decimal', 'Afrunding', `Afrund ${fmt(a)} til ${d === 0 ? 'et helt tal' : d === 1 ? 'én decimal' : 'to decimaler'}`, res,
        `Se på cifferet lige efter den plads, du afrunder til: 5 eller mere runder op, 4 eller mindre runder ned.`, [`${fmt(a)} ≈ ${fmt(res)}`], { allowDecimal: true });
    }
    if (t === 'gangD') return decimal[6](2);
    const b = pick([0.2, 0.4, 0.5, 0.25, 0.8, 1.5, 0.3, 0.6]), q = rnd(3, 24), a = clean(b * q);
    return num('decimal', 'Divider med decimaltal', `${fmt(a)} ÷ ${fmt(b)} = ?`, q,
      `Gang begge tal med 10 eller 100, så du dividerer med et helt tal.`, [`${fmt(a)} ÷ ${fmt(b)} = ${fmt(a * 100)} ÷ ${fmt(b * 100)} = ${q}`]);
  },
};

// ---------------------------------------------------------------- procent
const procent = {
  5(h) {
    const p = pick(h === 0 ? [10, 50] : [10, 25, 50, 20]), tot = (p === 25 ? 4 : p === 20 ? 5 : p === 50 ? 2 : 10) * rnd(2, h === 2 ? 40 : 15);
    const div = 100 / p;
    return num('procent', 'Procent af et tal', `${p} % af ${tot} = ?`, tot / div,
      `${p} % er det samme som 1/${div}. Divider ${tot} med ${div}.`, [`${p} % = 1/${div}`, `${tot} ÷ ${div} = ${tot / div}`]);
  },
  6(h) {
    if (h > 0 && Math.random() < 0.45) {
      const b = pick([20, 25, 40, 50, 200, 80]), pct = pick([5, 10, 15, 20, 25, 30, 40, 60, 75]).valueOf(), a = b * pct / 100;
      if (!Number.isInteger(a)) return procent[6](h);
      return num('procent', 'Hvor mange procent?', `Hvor mange procent er ${a} af ${b}?`, pct,
        `Divider delen med det hele (${a} ÷ ${b}) og gang med 100.`, [`${a} ÷ ${b} = ${fmt(a / b)}`, `${fmt(a / b)} × 100 = ${pct} %`]);
    }
    const p = pick([5, 15, 30, 35, 40, 60, 75, 12]), tot = 20 * rnd(2, 30), res = tot * p / 100;
    if (!Number.isInteger(res) && h < 2) return procent[6](h);
    return num('procent', 'Procent af et tal', `${p} % af ${tot} = ?`, res,
      `Find først 1 % ved at dividere med 100: ${fmt(tot / 100)}. Gang så med ${p}.`, [`1 % af ${tot} = ${fmt(tot / 100)}`, `${p} % = ${p} × ${fmt(tot / 100)} = ${fmt(res)}`]);
  },
  7(h) {
    const t = pick(h === 0 ? ['op', 'rabat'] : ['op', 'rabat', 'aendring']);
    if (t === 'aendring') {
      const start = pick([40, 50, 80, 120, 200, 250, 400]), pct = pick([10, 15, 20, 25, 30, 40, 50]), up = Math.random() < 0.6;
      const end = start * (up ? 100 + pct : 100 - pct) / 100;
      if (!Number.isInteger(end)) return procent[7](h);
      return num('procent', 'Procentvis ændring', `Prisen ændres fra ${start} kr. til ${end} kr. Hvor mange procent ${up ? 'stiger' : 'falder'} den?`, pct,
        `Find ændringen (${Math.abs(end - start)} kr.), og divider med startprisen (${start} kr.).`, [`Ændring: ${Math.abs(end - start)} kr.`, `${Math.abs(end - start)} ÷ ${start} = ${fmt(pct / 100)} = ${pct} %`]);
    }
    const start = 20 * rnd(3, 25), pct = pick([5, 10, 15, 20, 25, 30, 40]), up = t === 'op', end = start * (up ? 100 + pct : 100 - pct) / 100;
    if (!Number.isInteger(end)) return procent[7](h);
    return num('procent', up ? 'Procentvis stigning' : 'Rabat', up ? `En rumskibsmotor koster ${start} kr. Prisen stiger ${pct} %. Hvad koster den nu?` : `Et skjold koster ${start} kr. Der er ${pct} % rabat. Hvad koster det nu?`, end,
      `Find ${pct} % af ${start} og ${up ? 'læg det til' : 'træk det fra'}. Eller gang med ${fmt((100 + (up ? pct : -pct)) / 100)}.`, [`${pct} % af ${start} = ${start * pct / 100}`, `${start} ${up ? '+' : '−'} ${start * pct / 100} = ${end}`]);
  },
};

// ---------------------------------------------------------------- negative tal
const negative = {
  5(h) {
    if (Math.random() < 0.6) {
      const t = -rnd(1, h === 0 ? 6 : 12), up = rnd(2, 15), warm = Math.random() < 0.6 || h === 0, res = warm ? t + up : t - up;
      return num('negative', 'Temperatur', `Termometeret viser ${fmt(t)} °C. Det bliver ${up} grader ${warm ? 'varmere' : 'koldere'}. Hvad viser det nu?`, res,
        `Tænk på en tallinje: ${warm ? 'varmere er opad (mod højre)' : 'koldere er nedad (mod venstre)'}.`, [`${fmt(t)} ${warm ? '+' : '−'} ${up} = ${fmt(res)}`], { allowNegative: true });
    }
    const a = rnd(2, 9), b = rnd(a + 1, a + 9);
    return num('negative', 'Under nul', `${a} − ${b} = ?`, a - b, `Fra ${a} ned til 0 er ${a}. Så mangler du ${b - a} mere under nul.`, [`${a} − ${a} = 0`, `0 − ${b - a} = ${fmt(a - b)}`], { allowNegative: true });
  },
  6(h) {
    const a = rnd(-12, 12) || -5, b = rnd(-12, 12) || 4, op = pick(h === 0 ? ['+', '−'] : ['+', '−', '−']), res = op === '+' ? a + b : a - b;
    const tip = op === '−' && b < 0 ? 'Minus et negativt tal er det samme som plus: − (−4) = + 4.' : 'Brug tallinjen: plus går mod højre, minus mod venstre.';
    return num('negative', 'Regn med negative tal', `${fmt(a)} ${op} ${fmtP(b)} = ?`, res, tip,
      [op === '−' && b < 0 ? `${fmt(a)} − ${fmtP(b)} = ${fmt(a)} + ${-b}` : `Start i ${fmt(a)} og gå ${Math.abs(b)} ${(op === '+') === (b > 0) ? 'til højre' : 'til venstre'}`, `= ${fmt(res)}`], { allowNegative: true });
  },
  7(h) {
    const t = pick(h === 0 ? ['gang', 'div'] : ['gang', 'div', 'mix']);
    const sgnTip = 'Samme fortegn giver plus, forskelligt fortegn giver minus.';
    if (t === 'gang') {
      const a = rnd(2, 12) * pick([1, -1]), b = rnd(2, 12) * pick([-1, -1, 1]);
      return num('negative', 'Gange med negative tal', `${fmtP(a)} · ${fmtP(b)} = ?`, a * b, sgnTip, [`${Math.abs(a)} · ${Math.abs(b)} = ${Math.abs(a * b)}`, `Fortegn: ${a * b < 0 ? 'minus' : 'plus'} → ${fmt(a * b)}`], { allowNegative: true });
    }
    if (t === 'div') {
      const b = rnd(2, 9) * pick([1, -1]), q = rnd(2, 12) * pick([1, -1]), a = b * q;
      return num('negative', 'Division med negative tal', `${fmtP(a)} : ${fmtP(b)} = ?`, q, sgnTip, [`${Math.abs(a)} : ${Math.abs(b)} = ${Math.abs(q)}`, `Fortegn: ${q < 0 ? 'minus' : 'plus'} → ${fmt(q)}`], { allowNegative: true });
    }
    const a = -rnd(2, 6), b = rnd(2, 7) * pick([1, -1]), c = rnd(-15, 15), res = a * b + c;
    return num('negative', 'Regn med negative tal', `${fmtP(a)} · ${fmtP(b)} + ${fmtP(c)} = ?`, res, 'Gang først. ' + sgnTip,
      [`${fmtP(a)} · ${fmtP(b)} = ${fmt(a * b)}`, `${fmt(a * b)} + ${fmtP(c)} = ${fmt(res)}`], { allowNegative: true });
  },
};

// ---------------------------------------------------------------- geometri
const geometri = {
  5(h) {
    const l = rnd(3, h === 0 ? 10 : 15), b = rnd(2, l), t = pick(h === 0 ? ['areal', 'omkreds'] : ['areal', 'omkreds', 'mangler']);
    if (t === 'areal') return num('geometri', 'Areal af rektangel', `En landingsplads er ${l} m lang og ${b} m bred. Hvad er arealet i m²?`, l * b, 'Areal = længde × bredde.', [`${l} × ${b} = ${l * b} m²`]);
    if (t === 'omkreds') return num('geometri', 'Omkreds af rektangel', `Et energihegn skal gå hele vejen rundt om en base, der er ${l} m × ${b} m. Hvor mange meter hegn skal der bruges?`, 2 * (l + b), 'Omkreds = alle sider lagt sammen: 2 × (længde + bredde).', [`2 × (${l} + ${b}) = 2 × ${l + b} = ${2 * (l + b)} m`]);
    return num('geometri', 'Find den manglende side', `Et rektangel har arealet ${l * b} m². Længden er ${l} m. Hvad er bredden?`, b, 'Areal = længde × bredde. Så er bredde = areal ÷ længde.', [`${l * b} ÷ ${l} = ${b} m`]);
  },
  6(h) {
    const t = pick(h === 0 ? ['trekant', 'kasse'] : ['trekant', 'kasse', 'parallel']);
    if (t === 'trekant') { const g = rnd(2, 12) * 2, hh = rnd(3, 14); return num('geometri', 'Areal af trekant', `En trekant har grundlinjen ${g} cm og højden ${hh} cm. Hvad er arealet i cm²?`, g * hh / 2, 'Areal af en trekant = ½ × grundlinje × højde.', [`½ × ${g} × ${hh} = ${g * hh / 2} cm²`]); }
    if (t === 'parallel') { const g = rnd(4, 15), hh = rnd(3, 12); return num('geometri', 'Areal af parallelogram', `Et parallelogram har grundlinjen ${g} m og højden ${hh} m. Hvad er arealet i m²?`, g * hh, 'Areal af parallelogram = grundlinje × højde (ikke den skrå side!).', [`${g} × ${hh} = ${g * hh} m²`]); }
    const l = rnd(2, 10), b = rnd(2, 8), hh = rnd(2, 6);
    return num('geometri', 'Rumfang af kasse', `En fragtcontainer er ${l} m lang, ${b} m bred og ${hh} m høj. Hvad er rumfanget i m³?`, l * b * hh, 'Rumfang = længde × bredde × højde.', [`${l} × ${b} × ${hh} = ${l * b * hh} m³`]);
  },
  7(h) {
    const t = pick(h === 0 ? ['cirkelO', 'trapez'] : ['cirkelO', 'cirkelA', 'trapez', 'liter']);
    if (t === 'cirkelO') { const r = rnd(2, 15), d = 2 * r, res = Math.round(3.14 * d * 100) / 100; return num('geometri', 'Omkreds af cirkel', `En rund radarskærm har diameteren ${d} cm. Hvad er omkredsen? (Brug π ≈ 3,14)`, res, 'Omkreds = π × diameter.', [`3,14 × ${d} = ${fmt(res)} cm`], { tol: 0.06 }); }
    if (t === 'cirkelA') { const r = rnd(2, 12), res = Math.round(3.14 * r * r * 100) / 100; return num('geometri', 'Areal af cirkel', `En rund landingsplatform har radius ${r} m. Hvad er arealet i m²? (Brug π ≈ 3,14)`, res, 'Areal = π × radius × radius.', [`${r} × ${r} = ${r * r}`, `3,14 × ${r * r} = ${fmt(res)} m²`], { tol: 0.06 }); }
    if (t === 'liter') { const l = rnd(2, 9) * 10, b = rnd(2, 6) * 10, hh = rnd(2, 5) * 10; return num('geometri', 'Rumfang i liter', `En vandtank er ${l} cm × ${b} cm × ${hh} cm. Hvor mange liter kan den rumme? (1 liter = 1000 cm³)`, l * b * hh / 1000, 'Find rumfanget i cm³, og divider med 1000.', [`${l} × ${b} × ${hh} = ${l * b * hh} cm³`, `${l * b * hh} ÷ 1000 = ${fmt(l * b * hh / 1000)} liter`]); }
    const a = rnd(3, 12), b = a + rnd(2, 8), hh = rnd(2, 10) * 2;
    return num('geometri', 'Areal af trapez', `Et trapez har de parallelle sider ${a} m og ${b} m og højden ${hh} m. Hvad er arealet i m²?`, (a + b) * hh / 2, 'Areal = ½ × højde × (summen af de parallelle sider).', [`½ × ${hh} × (${a} + ${b}) = ${hh / 2} × ${a + b} = ${(a + b) * hh / 2} m²`]);
  },
};

// ---------------------------------------------------------------- statistik
const list = (a) => a.map(fmt).join(', ');
const statistik = {
  5(h) {
    if (h === 0 || Math.random() < 0.6) {
      const n = h === 0 ? 3 : pick([4, 5]), avg = rnd(4, 30), a = Array.from({ length: n }, () => avg);
      for (let i = 0; i < n - 1; i++) { const d = rnd(1, Math.min(6, avg - 1)); a[i] += d; a[i + 1] -= d; }
      const s = a.reduce((x, y) => x + y, 0);
      return num('statistik', 'Gennemsnit', `En robot samlede disse mængder krystaller: ${list(a)}. Hvad er gennemsnittet?`, avg, `Læg alle tallene sammen, og divider med hvor mange tal der er (${n}).`, [`${a.join(' + ')} = ${s}`, `${s} ÷ ${n} = ${avg}`]);
    }
    const a = Array.from({ length: 6 }, () => rnd(2, 40)), mx = Math.max(...a), mn = Math.min(...a);
    return num('statistik', 'Variationsbredde', `Temperaturer: ${list(a)}. Hvad er forskellen på den største og den mindste?`, mx - mn, 'Find det største og det mindste tal, og træk dem fra hinanden.', [`${mx} − ${mn} = ${mx - mn}`]);
  },
  6(h) {
    const t = pick(h === 0 ? ['median', 'typetal'] : ['median', 'typetal', 'snit']);
    if (t === 'snit') return statistik[5](2);
    if (t === 'typetal') {
      const m = rnd(2, 12), a = [m, m, m, rnd(1, 15), rnd(1, 15), rnd(1, 15), rnd(1, 15)].map((x, i) => (i > 2 && x === m ? x + 1 : x));
      const cnt = {}; a.forEach((x) => (cnt[x] = (cnt[x] || 0) + 1)); const best = Math.max(...Object.values(cnt));
      if (Object.values(cnt).filter((c) => c === best).length > 1) return statistik[6](h);
      const shuffled = a.sort(() => Math.random() - 0.5);
      return num('statistik', 'Typetal', `Skud der ramte målet i hver runde: ${list(shuffled)}. Hvad er typetallet?`, +Object.keys(cnt).find((k) => cnt[k] === best), 'Typetallet er det tal, der optræder flest gange.', [`${Object.keys(cnt).find((k) => cnt[k] === best)} optræder ${best} gange`]);
    }
    const n = pick([5, 7]), a = Array.from({ length: n }, () => rnd(1, 50)), s = a.slice().sort((x, y) => x - y);
    return num('statistik', 'Median', `Hvad er medianen af: ${list(a)}?`, s[(n - 1) / 2], 'Sorter tallene fra mindst til størst. Medianen er tallet i midten.', [`Sorteret: ${list(s)}`, `Midten: ${s[(n - 1) / 2]}`]);
  },
  7(h) {
    const t = pick(h === 0 ? ['medianLige', 'mangler'] : ['medianLige', 'mangler', 'snitDec']);
    if (t === 'medianLige') {
      const a = Array.from({ length: 6 }, () => rnd(1, 60)), s = a.slice().sort((x, y) => x - y), m = (s[2] + s[3]) / 2;
      return num('statistik', 'Median (lige antal)', `Hvad er medianen af: ${list(a)}?`, m, 'Ved et lige antal tal er medianen gennemsnittet af de to midterste.', [`Sorteret: ${list(s)}`, `(${s[2]} + ${s[3]}) ÷ 2 = ${fmt(m)}`]);
    }
    if (t === 'mangler') {
      const n = 5, avg = rnd(6, 20), a = Array.from({ length: n - 1 }, () => rnd(Math.max(1, avg - 6), avg + 6)), need = avg * n - a.reduce((x, y) => x + y, 0);
      if (need < 0) return statistik[7](h);
      return num('statistik', 'Find det manglende tal', `Fire tal er ${list(a)}. Hvad skal det femte tal være, for at gennemsnittet bliver ${avg}?`, need, `Hvis gennemsnittet er ${avg} for 5 tal, skal summen være ${avg} × 5 = ${avg * 5}.`, [`Summen skal være ${avg * 5}`, `${avg * 5} − ${a.reduce((x, y) => x + y, 0)} = ${need}`]);
    }
    const a = Array.from({ length: 4 }, () => rnd(10, 60) / 10), s = clean(a.reduce((x, y) => x + y, 0)), m = Math.round(s / 4 * 100) / 100;
    return num('statistik', 'Gennemsnit med decimaltal', `Springtider i sekunder: ${list(a)}. Hvad er gennemsnittet? (Afrund til 2 decimaler)`, m, 'Læg tallene sammen, og divider med 4.', [`Sum: ${fmt(s)}`, `${fmt(s)} ÷ 4 ≈ ${fmt(m)}`], { tol: 0.006 });
  },
};

// ---------------------------------------------------------------- ligninger
const ligning = {
  5(h) {
    const x = rnd(3, h === 0 ? 30 : 60), t = pick(h === 0 ? ['plus', 'minus'] : ['plus', 'minus', 'gang']);
    if (t === 'plus') { const a = rnd(5, 50); return num('ligning', 'Ligning (x + a)', `x + ${a} = ${x + a}   Find x`, x, `Træk ${a} fra på begge sider.`, [`x = ${x + a} − ${a} = ${x}`]); }
    if (t === 'minus') { const a = rnd(5, 40); return num('ligning', 'Ligning (x − a)', `x − ${a} = ${x}   Find x`, x + a, `Læg ${a} til på begge sider.`, [`x = ${x} + ${a} = ${x + a}`]); }
    const a = rnd(3, 12), xx = rnd(2, 12); return num('ligning', 'Ligning (a · x)', `${a} · x = ${a * xx}   Find x`, xx, `Divider med ${a} på begge sider.`, [`x = ${a * xx} : ${a} = ${xx}`]);
  },
  6(h) {
    if (h > 0 && Math.random() < 0.35) { const a = rnd(2, 9), b = rnd(2, 12); return num('ligning', 'Ligning (x : a)', `x : ${a} = ${b}   Find x`, a * b, `Gang med ${a} på begge sider.`, [`x = ${b} · ${a} = ${a * b}`]); }
    const a = rnd(2, 9), x = rnd(1, 12), b = rnd(1, 30), minus = h === 2 && Math.random() < 0.5 && a * x > b;
    const c = minus ? a * x - b : a * x + b;
    return num('ligning', 'Ligning (a · x + b)', `${a}x ${minus ? '−' : '+'} ${b} = ${c}   Find x`, x, `${minus ? `Læg ${b} til` : `Træk ${b} fra`} på begge sider først. Divider så med ${a}.`, [`${a}x = ${c} ${minus ? '+' : '−'} ${b} = ${a * x}`, `x = ${a * x} : ${a} = ${x}`]);
  },
  7(h) {
    const t = pick(h === 0 ? ['parentes', 'begge'] : ['parentes', 'begge', 'begge']);
    if (t === 'parentes') { const a = rnd(2, 6), b = rnd(1, 9), x = rnd(1, 10); return num('ligning', 'Ligning med parentes', `${a}(x + ${b}) = ${a * (x + b)}   Find x`, x, `Divider først med ${a}, eller gang parentesen ud.`, [`x + ${b} = ${a * (x + b)} : ${a} = ${x + b}`, `x = ${x + b} − ${b} = ${x}`]); }
    const c = rnd(1, 5), a = c + rnd(1, 5), x = h === 2 ? rnd(-6, 10) || 3 : rnd(1, 10), b = rnd(-15, 15), d = (a - c) * x + b;
    const s = (v) => (v < 0 ? `− ${-v}` : `+ ${v}`);
    return num('ligning', 'x på begge sider', `${a}x ${s(b)} = ${c}x ${s(d)}   Find x`, x, `Samle x på den ene side: træk ${c}x fra på begge sider. Saml så tallene på den anden side.`,
      [`${a - c}x ${s(b)} = ${fmt(d)}`, `${a - c}x = ${fmt(d - b)}`, `x = ${fmt(d - b)} : ${a - c} = ${fmt(x)}`], { allowNegative: h === 2 });
  },
};

// ---------------------------------------------------------------- regnearternes hierarki
const hierarki = {
  5(h) {
    if (h === 0 || Math.random() < 0.5) { const a = rnd(2, 20), b = rnd(2, 15), c = rnd(2, 9); return num('hierarki', 'Parenteser først', `(${a} + ${b}) × ${c} = ?`, (a + b) * c, 'Regn altid det i parentesen først.', [`${a} + ${b} = ${a + b}`, `${a + b} × ${c} = ${(a + b) * c}`]); }
    let a = rnd(3, 9), b = rnd(3, 9), c = rnd(2, 6), d = rnd(2, 6); if (a * b < c * d) [a, b, c, d] = [c, d, a, b];
    return num('hierarki', 'Gange før minus', `${a} × ${b} − ${c} × ${d} = ?`, a * b - c * d, 'Gange kommer før plus og minus.', [`${a} × ${b} = ${a * b} og ${c} × ${d} = ${c * d}`, `${a * b} − ${c * d} = ${a * b - c * d}`]);
  },
  6(h) {
    const b = rnd(5, 15), c = rnd(1, b - 2), k = rnd(2, 9), a = (b - c) * k, d = rnd(1, 20);
    if (Math.random() < 0.5) return num('hierarki', 'Parentes og division', `${a} : (${b} − ${c}) + ${d} = ?`, k + d, 'Parentes først, så division, til sidst plus.', [`${b} − ${c} = ${b - c}`, `${a} : ${b - c} = ${k}`, `${k} + ${d} = ${k + d}`]);
    const x = rnd(10, 40), y = rnd(2, 9), z = rnd(2, 9), w = rnd(1, x);
    return num('hierarki', 'Regnearternes rækkefølge', `${x} + ${y} × ${z} − ${w} = ?`, x + y * z - w, 'Gange før plus og minus. Plus og minus regnes fra venstre mod højre.', [`${y} × ${z} = ${y * z}`, `${x} + ${y * z} − ${w} = ${x + y * z - w}`]);
  },
  7(h) {
    if (Math.random() < 0.5) { const a = rnd(2, 5), b = rnd(2, 5) * pick([1, -1]), c = rnd(1, 20); return num('hierarki', 'Potens før gange', `${a} · ${fmtP(b)}² + ${c} = ?`, a * b * b + c, 'Rækkefølge: parenteser, potenser, gange/division, plus/minus.', [`${fmtP(b)}² = ${b * b}`, `${a} · ${b * b} = ${a * b * b}`, `${a * b * b} + ${c} = ${a * b * b + c}`]); }
    const a = rnd(2, 12), b = rnd(2, 12), c = rnd(2, 5), res = (a - b) ** 2 * c;
    return num('hierarki', 'Parentes og potens', `(${a} − ${b})² · ${c} = ?`, res, 'Parentes først, så potens, så gange.', [`${a} − ${b} = ${fmt(a - b)}`, `${fmtP(a - b)}² = ${(a - b) ** 2}`, `${(a - b) ** 2} · ${c} = ${res}`]);
  },
};

// ---------------------------------------------------------------- potenser og rødder
const potens = {
  6(h) {
    const t = pick(h === 0 ? ['kvad', 'ti'] : ['kvad', 'ti', 'to']);
    if (t === 'kvad') { const a = rnd(2, h === 0 ? 10 : 15); return num('potens', 'Kvadrattal', `${a}² = ?`, a * a, `${a}² betyder ${a} · ${a}.`, [`${a} · ${a} = ${a * a}`]); }
    if (t === 'ti') { const n = rnd(2, 6); return num('potens', 'Titalspotenser', `10${sup(n)} = ?`, 10 ** n, `10${sup(n)} er et 1-tal med ${n} nuller efter.`, [`10${sup(n)} = ${10 ** n}`]); }
    const b = pick([2, 3]), n = b === 2 ? rnd(3, 7) : rnd(2, 4); return num('potens', 'Potenser', `${b}${sup(n)} = ?`, b ** n, `Gang ${b} med sig selv ${n} gange.`, [`${Array(n).fill(b).join(' · ')} = ${b ** n}`]);
  },
  7(h) {
    const t = pick(h === 0 ? ['rod', 'pyth'] : ['rod', 'pyth', 'neg', 'sci']);
    if (t === 'rod') { const a = rnd(2, 15); return num('potens', 'Kvadratrod', `√${a * a} = ?`, a, `Hvilket tal ganget med sig selv giver ${a * a}?`, [`${a} · ${a} = ${a * a}, så √${a * a} = ${a}`]); }
    if (t === 'pyth') { const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]]); return num('potens', 'Kvadrater lagt sammen', `√(${a}² + ${b}²) = ?`, c, 'Regn kvadraterne ud, læg dem sammen og tag kvadratroden.', [`${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}`, `√${c * c} = ${c}`]); }
    if (t === 'neg') { const a = rnd(2, 9), n = pick([2, 3]); return num('potens', 'Potens af negativt tal', `(−${a})${sup(n)} = ?`, (-a) ** n, n === 2 ? 'Minus gange minus giver plus.' : 'Tre minusser ganget sammen giver minus.', [`(−${a}) · `.repeat(n).slice(0, -3) + ` = ${fmt((-a) ** n)}`], { allowNegative: true }); }
    const k = rnd(12, 98) / 10, n = rnd(2, 5); return num('potens', 'Store tal med titalspotens', `${fmt(k)} · 10${sup(n)} = ?`, k * 10 ** n, `Flyt kommaet ${n} pladser til højre.`, [`${fmt(k)} · 10${sup(n)} = ${fmt(k * 10 ** n)}`]);
  },
};

// ---------------------------------------------------------------- forhold, enheder og hastighed
const forhold = {
  5(h) {
    if (h === 0 || Math.random() < 0.5) {
      const u = pick([['km', 'm', 1000], ['kg', 'g', 1000], ['m', 'cm', 100], ['l', 'dl', 10], ['cm', 'mm', 10], ['l', 'cl', 100]]);
      const v = h === 0 ? rnd(2, 9) : rnd(12, 95) / 10;
      return num('forhold', 'Enheder', `${fmt(v)} ${u[0]} = ? ${u[1]}`, v * u[2], `1 ${u[0]} = ${u[2]} ${u[1]}. Gang med ${u[2]}.`, [`${fmt(v)} × ${u[2]} = ${fmt(v * u[2])} ${u[1]}`]);
    }
    const p1 = pick([2, 3, 4]), m = pick([2, 3]), g = 50 * rnd(2, 8);
    return num('forhold', 'Opskrift', `Til ${p1} astronauter bruges ${g} g rumgrød. Hvor mange gram skal der bruges til ${p1 * m} astronauter?`, g * m, `Der er ${m} gange så mange astronauter, så der skal bruges ${m} gange så meget.`, [`${g} × ${m} = ${g * m} g`]);
  },
  6(h) {
    const t = pick(h === 0 ? ['blanding', 'tid'] : ['blanding', 'tid', 'enhedspris']);
    if (t === 'blanding') { const a = 1, b = rnd(2, 6), s = rnd(2, 8); return num('forhold', 'Blandingsforhold', `Brændstof blandes i forholdet ${a}:${b} (koncentrat:vand). Du har ${s} dl koncentrat. Hvor mange dl vand skal der bruges?`, s * b, `For hver 1 dl koncentrat skal der bruges ${b} dl vand.`, [`${s} × ${b} = ${s * b} dl`]); }
    if (t === 'tid') { const hh = rnd(1, 3), mm = pick([15, 30, 45, 20, 40]); return num('forhold', 'Tid', `Hvor mange minutter er ${hh} time${hh > 1 ? 'r' : ''} og ${mm} minutter?`, hh * 60 + mm, '1 time = 60 minutter.', [`${hh} × 60 + ${mm} = ${hh * 60 + mm} minutter`]); }
    const n = rnd(3, 8), p = rnd(4, 25), m = rnd(2, 12);
    return num('forhold', 'Pris pr. stk.', `${n} energibarer koster ${n * p} kr. Hvad koster ${m} energibarer?`, m * p, 'Find først prisen for 1 stk.', [`1 stk.: ${n * p} : ${n} = ${p} kr.`, `${m} stk.: ${m} · ${p} = ${m * p} kr.`]);
  },
  7(h) {
    const t = pick(h === 0 ? ['fart', 'maalestok'] : ['fart', 'tidfart', 'maalestok']);
    if (t === 'fart') { const v = rnd(4, 18) * 10, tt = rnd(2, 5); return num('forhold', 'Hastighed', `Et svævefartøj flyver ${v * tt} km på ${tt} timer. Hvad er farten i km/t?`, v, 'Fart = strækning ÷ tid.', [`${v * tt} : ${tt} = ${v} km/t`]); }
    if (t === 'tidfart') { const v = pick([40, 60, 80, 120]), mm = pick([15, 30, 45]), res = v * mm / 60; return num('forhold', 'Strækning', `En rover kører ${v} km/t i ${mm} minutter. Hvor mange km kører den?`, res, `${mm} minutter er ${fmt(mm / 60)} time.`, [`${mm} min = ${fmt(mm / 60)} t`, `${v} · ${fmt(mm / 60)} = ${fmt(res)} km`]); }
    const s = pick([10000, 25000, 50000, 100000]), cm = rnd(2, 12), km = cm * s / 100000;
    return num('forhold', 'Målestok', `Et stjernekort har målestokken 1:${s.toLocaleString('da-DK')}. To baser er ${cm} cm fra hinanden på kortet. Hvor mange km er der i virkeligheden?`, km, `1 cm på kortet er ${s.toLocaleString('da-DK')} cm i virkeligheden. 100.000 cm = 1 km.`, [`${cm} · ${s.toLocaleString('da-DK')} = ${(cm * s).toLocaleString('da-DK')} cm`, `= ${fmt(km)} km`]);
  },
};

// ---------------------------------------------------------------- store tal (gange og division)
const storetal = {
  5(h) {
    if (Math.random() < 0.6) { const a = rnd(12, h === 0 ? 30 : 99), b = rnd(11, h === 0 ? 15 : 29); return { ...num('storetal', 'Gange med store tal', `${a} × ${b} = ?`, a * b, `Del op: ${a} × ${Math.floor(b / 10) * 10} + ${a} × ${b % 10}.`, [`${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}`, `${a} × ${b % 10} = ${a * (b % 10)}`, `I alt: ${a * b}`]) }; }
    const d = rnd(3, 12), q = rnd(12, 60); return { ...num('storetal', 'Division med store tal', `${d * q} ÷ ${d} = ?`, q, `Hvor mange gange går ${d} op i ${d * q}? Prøv fx ${d} × 10 = ${d * 10} først.`, [`${d} × ${q} = ${d * q}`]) };
  },
  6(h) { const a = rnd(101, 699), b = rnd(12, 48); return { ...num('storetal', 'Gange med store tal', `${a} × ${b} = ?`, a * b, `Del op: ${a} × ${Math.floor(b / 10) * 10} + ${a} × ${b % 10}.`, [`${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}`, `${a} × ${b % 10} = ${a * (b % 10)}`, `I alt: ${a * b}`]) }; },
  7(h) { const d = rnd(12, 35), q = rnd(21, 99); return { ...num('storetal', 'Division med store tal', `${d * q} ÷ ${d} = ?`, q, `Overslag: ${d} × 10 = ${d * 10}, ${d} × 50 = ${d * 50}. Hvor tæt kommer du?`, [`${d} × ${q} = ${d * q}`]) }; },
};

/** Every topic for 5.–7. klasse, with a Danish name and the grades it is used at. */
export const UPPER_TOPICS = {
  brok: { name: 'Brøker', gen: brok },
  decimal: { name: 'Decimaltal', gen: decimal },
  procent: { name: 'Procent', gen: procent },
  negative: { name: 'Negative tal', gen: negative },
  geometri: { name: 'Geometri', gen: geometri },
  statistik: { name: 'Statistik', gen: statistik },
  ligning: { name: 'Ligninger', gen: ligning },
  hierarki: { name: 'Regnearternes hierarki', gen: hierarki },
  potens: { name: 'Potenser og rødder', gen: potens },
  forhold: { name: 'Forhold og enheder', gen: forhold },
  storetal: { name: 'Store tal', gen: storetal },
};
export const upperTopicsFor = (grade) => Object.keys(UPPER_TOPICS).filter((k) => UPPER_TOPICS[k].gen[grade]);

export function upperProblem(grade, difficulty, topic) {
  const g = Math.max(5, Math.min(7, grade)), h = H[difficulty] ?? 1;
  const gen = UPPER_TOPICS[topic]?.gen;
  // A topic that starts in a later grade (potens in 5. klasse) falls back to the nearest grade it has.
  const fn = gen && (gen[g] || gen[Math.min(...Object.keys(gen).map(Number).filter((x) => x >= g))] || gen[Math.max(...Object.keys(gen).map(Number))]);
  return fn(h);
}
