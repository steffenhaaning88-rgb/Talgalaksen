// Tiny synthesized sound effects (no files to download). Call sfx('right') etc.
let ctx = null, muted = false;
try { muted = localStorage.getItem('talgalaksen_mute') === '1'; } catch { /* ignore */ }

function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, { type = 'sine', vol = 0.15, slide = 0, delay = 0 } = {}) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.2, delay = 0) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + delay, len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const s = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 900; s.buffer = buf; g.gain.value = vol;
  s.connect(f).connect(g).connect(a.destination); s.start(t);
}

const SFX = {
  tick: () => tone(880, 0.03, { type: 'square', vol: 0.03 }),
  hint: () => tone(660, 0.15, { type: 'triangle', vol: 0.08, slide: 300 }),
  right: () => { tone(660, 0.12, { type: 'triangle' }); tone(990, 0.18, { type: 'triangle', delay: 0.09 }); },
  wrong: () => { tone(220, 0.25, { type: 'sawtooth', vol: 0.07, slide: -90 }); },
  laser: () => tone(1400, 0.18, { type: 'sawtooth', vol: 0.06, slide: -1100 }),
  boom: () => { noise(0.5, 0.35); tone(90, 0.4, { type: 'sine', vol: 0.2, slide: -50 }); },
  rankup: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.12, delay: i * 0.11 })),
  beep: () => { tone(1200, 0.06, { type: 'square', vol: 0.04 }); tone(1600, 0.06, { type: 'square', vol: 0.04, delay: 0.08 }); },
};
export function sfx(name) { if (!muted) try { SFX[name]?.(); } catch { /* audio not allowed yet */ } }
export const isMuted = () => muted;
export function setMuted(m) { muted = !!m; try { localStorage.setItem('talgalaksen_mute', muted ? '1' : '0'); } catch { /* ignore */ } }
