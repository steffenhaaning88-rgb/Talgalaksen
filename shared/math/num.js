// Small number helpers shared by the math engine: random numbers, Danish number
// formatting, fractions and parsing what the child typed.

export const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);

/** Round away floating-point noise (0.1 + 0.2 → 0.3). */
export const clean = (x) => Math.round(x * 1e6) / 1e6;

/** Danish number: comma as decimal mark, real minus sign, at most `dec` decimals. */
export function fmt(x, dec = 6) {
  const v = clean(x);
  const s = Number.isInteger(v) ? String(Math.abs(v)) : String(Math.abs(Math.round(v * 10 ** dec) / 10 ** dec)).replace('.', ',');
  return (v < 0 ? '−' : '') + s;
}
/** Like fmt, but puts negative numbers in brackets: 4 − (−6). */
export const fmtP = (x) => (x < 0 ? `(${fmt(x)})` : fmt(x));

// ---- fractions --------------------------------------------------------------
export const frac = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return { n: n / g, d: d / g }; };
export const fAdd = (a, b) => frac(a.n * b.d + b.n * a.d, a.d * b.d);
export const fSub = (a, b) => frac(a.n * b.d - b.n * a.d, a.d * b.d);
export const fMul = (a, b) => frac(a.n * b.n, a.d * b.d);
export const fDiv = (a, b) => frac(a.n * b.d, a.d * b.n);
export const fVal = (f) => f.n / f.d;
/** "3/4", "2" or "1 1/2" (mixed number for improper fractions). */
export function fStr(f, mixed = false) {
  if (f.d === 1) return fmt(f.n);
  if (mixed && Math.abs(f.n) > f.d) { const w = Math.trunc(f.n / f.d), r = Math.abs(f.n % f.d); return `${fmt(w)} ${r}/${f.d}`; }
  return `${f.n < 0 ? '−' : ''}${Math.abs(f.n)}/${f.d}`;
}

// ---- parsing what the child typed -------------------------------------------
/**
 * Returns every number the text could mean. Danish uses "," for decimals, but
 * children often type "." on a computer keyboard, so "1.500" may be 1500 or 1,5.
 * Fractions ("3/4", "1 1/2", "−3/4") are understood too. Returns [] for nonsense.
 */
export function readValues(raw) {
  let s = String(raw ?? '').trim().replace(/[−–—]/g, '-').replace(/\s+/g, ' ');
  if (!s) return [];
  const sign = s.startsWith('-') ? -1 : 1;
  if (sign < 0) s = s.slice(1).trim();
  const mixed = s.match(/^(\d+) (\d+)\s*\/\s*(\d+)$/);
  if (mixed) { const d = +mixed[3]; return d ? [sign * (+mixed[1] + +mixed[2] / d)] : []; }
  const fr = s.match(/^(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)$/);
  if (fr) { const d = parseFloat(fr[2].replace(',', '.')); return d ? [sign * parseFloat(fr[1].replace(',', '.')) / d] : []; }
  const out = new Set();
  if (/^\d+(,\d+)?$/.test(s)) out.add(parseFloat(s.replace(',', '.')));
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) out.add(parseFloat(s.replace(/\./g, '').replace(',', '.')));
  if (/^\d*\.\d+$|^\d+\.$/.test(s)) out.add(parseFloat(s));
  return [...out].map((v) => sign * v);
}

/** Exponent as superscript: sup(3) → "³". */
export const sup = (n) => String(n).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c] ?? c).join('');
