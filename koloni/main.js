import { requireWebGL } from '../shared/webgl.js';
if (!requireWebGL('../')) throw new Error('WebGL mangler');
import { registerPWA } from '../shared/pwa.js';
// Kolonien: build the first research base on Nova Terra. The math is part of
// the building; each finished part has a "Hvorfor?" card with science.
import { buildColony, SLOTS } from './world.js';
import { CHAPTERS } from './missions.js';
import { loadKadet, newKadet, saveKadet, kadetAnswer } from '../shared/profile.js';
import { createAnswerPanel, toast, pretty } from '../shared/ui/answerPanel.js';
import { sfx } from '../shared/ui/sound.js';
import { fmt, shuffle } from '../shared/math/num.js';

const $ = (id) => document.getElementById(id);
const kadet = loadKadet() || (() => { const k = newKadet({ name: 'Kadet' }); saveKadet(k); return k; })();
const K = Object.assign({ v: 1, done: {}, pad: null, ch: 0 }, kadet.games.koloni || {}); kadet.games.koloni = K;
const ALL = CHAPTERS.flatMap((c) => c.missions);
const chDone = (i) => CHAPTERS[i].missions.every((m) => K.done[m.id]);
const chOpen = (i) => i === 0 || chDone(i - 1);
let MISSIONS = CHAPTERS[Math.min(K.ch, CHAPTERS.length - 1)].missions;
const save = () => { kadet.games.koloni = K; saveKadet(kadet); };
const panel = createAnswerPanel({ mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
const world = buildColony($('c'));
world.addCrew(kadet, kadet.cls);
for (const m of ALL) if (K.done[m.id]) world.addBuilding(m.building, m.id === 'pad' ? K.pad || {} : {});
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function side() {
  MISSIONS = CHAPTERS[K.ch].missions;
  const next = MISSIONS.find((m) => !K.done[m.id]);
  $('side').innerHTML = `<h1>🪐 Kolonien</h1><div style="display:flex;align-items:center;gap:6px;margin:4px 0 8px"><button class="btn" id="chPrev" style="padding:.2em .6em" ${K.ch > 0 ? '' : 'disabled'}>◀</button><span style="flex:1;font-size:.85rem;color:var(--muted)">${CHAPTERS[K.ch].title} · ${kadet.grade}. kl.</span><button class="btn" id="chNext" style="padding:.2em .6em" ${K.ch + 1 < CHAPTERS.length && chOpen(K.ch + 1) ? '' : 'disabled'}>▶</button></div>
    ${MISSIONS.map((m) => { const d = K.done[m.id], n = m === next; return `<button class="mis ${d ? 'done' : ''} ${n ? 'next' : ''}" data-m="${m.id}" ${d || n ? '' : 'disabled'}><span class="ic">${d ? '✅' : m.icon}</span><span><b>${m.title}</b><small>${d ? 'Bygget · tryk for at øve igen' : n ? 'Næste opgave' : 'Låst'}</small></span></button>`; }).join('')}
    <div style="display:flex;gap:8px;margin-top:8px"><a class="btn" href="../" style="text-decoration:none">🏠</a>${chDone(K.ch) ? '<span class="chip" style="color:var(--good);align-self:center">Kapitlet er klaret!</span>' : ''}</div>`;
  $('chPrev').onclick = () => { K.ch--; save(); side(); }; $('chNext').onclick = () => { K.ch++; save(); side(); };
  $('side').querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => openMission(MISSIONS.find((m) => m.id === b.dataset.m))));
  const res = { strøm: '⚡ Strøm', vand: '💧 Vand', ilt: '🫧 Ilt', mad: '🌱 Mad' };
  $('res').innerHTML = Object.entries(res).map(([k, label]) => { const on = ALL.some((m) => m.res === k && K.done[m.id]); return `<span class="${on ? 'on' : 'off'}">${label} ${on ? '✓' : '–'}</span>`; }).join('');
}

let busy = false;
function card(html, top = false) { $('card').className = `card holo ${top ? 'top' : ''}`; $('card').innerHTML = html; }
const closeCard = () => $('card').classList.add('hidden');

async function openMission(m) {
  if (busy) return; busy = true;
  const pz = m.make(kadet.grade);
  if (window.__testMode) window.__pz = pz;
  try {
    let result = null;
    if (pz.type === 'rect') result = await rectPuzzle(m, pz);
    else if (pz.type === 'grid') result = await gridPuzzle(m, pz);
    else result = await numPuzzle(m, pz);
    if (!result) return;
    const first = !K.done[m.id];
    world.addBuilding(m.building, m.id === 'pad' ? result : {});
    if (m.id === 'pad') K.pad = result;
    if (m.id === 'rover') setTimeout(() => world.driveRover(pz.target), 400);
    sfx('rankup');
    await whyCard(m);
    K.done[m.id] = true; save(); side();
    if (first && chDone(K.ch)) finale(K.ch);
  } finally { busy = false; }
}

// ------------------------------------------------------------ rectangle puzzle (landing pad)
function rectPuzzle(m, pz) {
  return new Promise((resolve) => {
    const W = 12, H = 9; let l = 1, w = 1, tries = 0;
    const draw = (msg = '') => {
      card(`<h2>${m.icon} ${m.title}</h2><p>${m.story}</p><p>${pz.text}</p>
        <div class="grid" id="grid" style="grid-template-columns:repeat(${W},auto)">${Array.from({ length: W * H }, (_, i) => { const x = i % W, y = Math.floor(i / W); return `<div data-x="${x}" data-y="${y}" class="${x < l && y < w ? 'on' : ''}"></div>`; }).join('')}</div>
        <div class="ctrl"><div class="stepper">Længde <button class="btn" data-d="l-">−</button><b>${l}</b><button class="btn" data-d="l+">+</button></div>
        <div class="stepper">Bredde <button class="btn" data-d="w-">−</button><b>${w}</b><button class="btn" data-d="w+">+</button></div>
        <button class="btn primary" id="ok">Byg pladsen</button><button class="btn" id="cancel">Luk</button></div>
        <p id="fb" style="text-align:center;min-height:1.4em">${msg}</p><p style="color:var(--muted);font-size:.85rem;text-align:center">Tryk på et felt i gitteret for at trække pladsen ud til det, eller brug + og −.</p>`);
      $('card').querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { const [k, s] = [b.dataset.d[0], b.dataset.d[1]]; if (k === 'l') l = Math.max(1, Math.min(W, l + (s === '+' ? 1 : -1))); else w = Math.max(1, Math.min(H, w + (s === '+' ? 1 : -1))); sfx('tick'); draw(); }));
      $('grid').onpointerdown = (e) => { const c = e.target.closest('[data-x]'); if (!c) return; l = +c.dataset.x + 1; w = +c.dataset.y + 1; sfx('tick'); draw(); };
      $('cancel').onclick = () => { closeCard(); resolve(null); };
      $('ok').onclick = () => {
        const area = l * w * pz.scale * pz.scale, per = 2 * (l + w) * pz.scale;
        const okA = Math.abs(area - pz.area) < 1e-6, okP = !pz.perim || Math.abs(per - pz.perim) < 1e-6, okS = !pz.minSide || (l >= pz.minSide && w >= pz.minSide);
        const ok = okA && okP && okS; tries++;
        kadetAnswer(kadet, { statCat: pz.stat, category: 'Kolonien · landingsplads', question: `Rektangel med areal ${fmt(pz.area)}${pz.perim ? ` og omkreds ${fmt(pz.perim)}` : ''}`, displayAnswer: `${l} × ${w}`, grade: kadet.grade, difficulty: 'medium' }, ok);
        if (ok) { closeCard(); resolve({ l, w }); return; }
        sfx('wrong');
        const unit = pz.scale === 1 ? '' : ' m²', punit = pz.scale === 1 ? '' : ' m';
        const why = !okA ? `Din plads har arealet <b>${fmt(area)}${unit}</b>, men det skal være <b>${fmt(pz.area)}${unit}</b>.` : !okS ? 'Arealet passer, men pladsen er for smal. Begge sider skal være mindst ' + pz.minSide + '.' : `Arealet passer! Men omkredsen er <b>${fmt(per)}${punit}</b>, og den skal være <b>${fmt(pz.perim)}${punit}</b>. Prøv en anden form med samme areal.`;
        draw(`${why}${tries >= 2 && pz.scale !== 1 ? ` <br>💡 Hver plade er ${fmt(pz.scale * pz.scale)} m². Hvor mange plader skal der så bruges?` : tries >= 2 ? ' <br>💡 Arealet er længde × bredde.' : ''}`);
      };
    };
    draw();
  });
}

// ------------------------------------------------------------ coordinate puzzle (rover)
function gridPuzzle(m, pz) {
  return new Promise((resolve) => {
    const r = pz.range, neg = pz.neg, cell = Math.min(32, Math.floor((Math.min(innerWidth, 620) - 60) / ((neg ? 2 * r : r) + 1)));
    const lo = neg ? -r : 0, n = neg ? 2 * r : r, size = (n + 1) * cell + 30, X = (v) => 20 + (v - lo) * cell, Y = (v) => size - 20 - (v - lo) * cell;
    let pick = null;
    const draw = (msg = '') => {
      let g = '';
      for (let v = lo; v <= lo + n; v++) { g += `<line x1="${X(v)}" y1="${Y(lo)}" x2="${X(v)}" y2="${Y(lo + n)}" stroke="${v === 0 ? '#8fa6c4' : '#24365a'}" stroke-width="${v === 0 ? 2 : 1}"/><line x1="${X(lo)}" y1="${Y(v)}" x2="${X(lo + n)}" y2="${Y(v)}" stroke="${v === 0 ? '#8fa6c4' : '#24365a'}" stroke-width="${v === 0 ? 2 : 1}"/>`;
        if (pz.mode === 'coords' && v !== 0) g += `<text x="${X(v)}" y="${Y(0) + 14}" fill="#8fa6c4" font-size="10" text-anchor="middle">${v}</text><text x="${X(0) - 6}" y="${Y(v) + 4}" fill="#8fa6c4" font-size="10" text-anchor="end">${v}</text>`; }
      for (let x = lo; x <= lo + n; x++) for (let y = lo; y <= lo + n; y++) g += `<circle cx="${X(x)}" cy="${Y(y)}" r="${cell / 2.6}" fill="transparent" data-p="${x},${y}" style="cursor:pointer"/>`;
      g += `<text x="${X(0)}" y="${Y(0) + 6}" font-size="18" text-anchor="middle">🏠</text>`;
      if (pick) g += `<text x="${X(pick[0])}" y="${Y(pick[1]) + 6}" font-size="18" text-anchor="middle" pointer-events="none">🚙</text>`;
      card(`<h2>${m.icon} ${m.title}</h2><p>${m.story}</p><p>${pz.text}</p>
        <svg width="${size}" height="${size}" style="display:block;margin:0 auto;max-width:100%;touch-action:none">${g}</svg>
        <div class="ctrl"><button class="btn primary" id="ok" ${pick ? '' : 'disabled'}>Send roveren${pick && pz.mode === 'coords' ? ` til (${pick[0]}, ${pick[1]})` : ''}</button><button class="btn" id="cancel">Luk</button></div><p style="text-align:center;min-height:1.4em">${msg}</p>`);
      $('card').querySelectorAll('[data-p]').forEach((c) => (c.onpointerdown = () => { pick = c.dataset.p.split(',').map(Number); sfx('tick'); draw(); }));
      $('cancel').onclick = () => { closeCard(); resolve(null); };
      $('ok').onclick = () => {
        const ok = pick[0] === pz.target[0] && pick[1] === pz.target[1];
        kadetAnswer(kadet, { statCat: pz.stat, category: 'Kolonien · koordinater', question: `Find (${pz.target.join(', ')})`, displayAnswer: `(${pz.target.join(', ')})`, grade: kadet.grade, difficulty: 'medium' }, ok);
        if (ok) { closeCard(); resolve(pick); return; }
        sfx('wrong');
        draw(pz.mode === 'steps' ? `Det felt ligger ${pick[0]} til højre og ${pick[1]} op. Prøv igen!` : `Du valgte (${pick[0]}, ${pick[1]}). Husk: først x (vandret), så y (lodret).`);
      };
    };
    draw();
  });
}

// ------------------------------------------------------------ number puzzle with a drawing
async function numPuzzle(m, pz) {
  for (;;) {
    card(`<h2>${m.icon} ${m.title}</h2><p>${m.story}</p>${visual(pz.visual)}<div style="text-align:center"><button class="btn" id="cancel" style="margin-top:6px">Luk</button></div>`, true);
    let cancelled = false; $('cancel').onclick = () => { cancelled = true; panel.cancel(); };
    const res = await panel.ask({ ...pz.p, id: Math.random() }, { mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
    if (cancelled || res.cancelled) { closeCard(); return null; }
    kadetAnswer(kadet, pz.p, res.ok);
    if (res.ok) { closeCard(); return true; }
    pz = m.make(kadet.grade); toast('Prøv en ny udgave af opgaven!', 'var(--holo)');
  }
}

function visual(v) {
  if (!v) return '';
  const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" style="display:block;margin:6px auto;max-width:100%;height:${Math.min(h, 140)}px">${body}</svg>`;
  if (v.kind === 'panels') return svg(320, 90, Array.from({ length: Math.min(v.n, 10) }, (_, i) => `<g transform="translate(${10 + i * 30},20)"><rect width="26" height="40" rx="3" fill="#1a3a7a" stroke="#5fd4ff"/><line x1="13" y1="0" x2="13" y2="40" stroke="#5fd4ff" stroke-width=".6"/><line x1="0" y1="20" x2="26" y2="20" stroke="#5fd4ff" stroke-width=".6"/></g>`).join('') + `<text x="160" y="82" fill="#8fa6c4" font-size="12" text-anchor="middle">☀️ Hvert panel: ${v.per} kW${v.n > 10 ? ' · (ikke alle vist)' : ''}</text>`);
  if (v.kind === 'battery') return svg(320, 100, `<rect x="90" y="20" width="120" height="60" rx="8" fill="#0b1428" stroke="#4dff9a" stroke-width="3"/><rect x="210" y="38" width="10" height="24" fill="#4dff9a"/><text x="150" y="56" fill="#4dff9a" font-size="16" text-anchor="middle">🔋 ? kWh</text><text x="160" y="96" fill="#8fa6c4" font-size="12" text-anchor="middle">🌙 ${v.hours} timers nat · ${fmt(v.kw)} kW</text>`);
  if (v.kind === 'thermo') { const y0 = 20, h = 100, lo = Math.min(-60, v.t - 5), hi = 30, Y = (t) => y0 + h - ((t - lo) / (hi - lo)) * h;
    let ticks = ''; for (let t = Math.ceil(lo / 10) * 10; t <= hi; t += 10) ticks += `<line x1="150" y1="${Y(t)}" x2="160" y2="${Y(t)}" stroke="#8fa6c4"/><text x="166" y="${Y(t) + 4}" fill="${t === 0 ? '#ffcf4a' : '#8fa6c4'}" font-size="10">${fmt(t)}</text>`;
    return svg(320, 140, `<rect x="135" y="${y0}" width="12" height="${h}" rx="6" fill="#0b1428" stroke="#5fd4ff"/><rect x="137" y="${Y(v.t)}" width="8" height="${y0 + h - Y(v.t)}" fill="#7fd4ff"/><circle cx="141" cy="${y0 + h + 8}" r="10" fill="#7fd4ff"/>${ticks}<text x="100" y="${Y(v.t) + 4}" fill="#e8f3ff" font-size="12" text-anchor="end">🧊 ${fmt(v.t)} °C</text>`); }
  if (v.kind === 'tanks') return svg(320, 90, Array.from({ length: Math.min(v.crew, 9) }, (_, i) => `<text x="${20 + i * 32}" y="40" font-size="22">🧑‍🚀</text>`).join('') + `<text x="160" y="80" fill="#8fa6c4" font-size="12" text-anchor="middle">${v.crew} astronauter</text>`);
  if (v.kind === 'beds') return svg(320, 110, `<rect x="${160 - v.l * 12}" y="${55 - v.w * 6}" width="${v.l * 24}" height="${v.w * 12}" fill="#4f7f43" stroke="#b6ff6a"/><text x="160" y="${60 + v.w * 6 + 14}" fill="#8fa6c4" font-size="12" text-anchor="middle">${v.l} m</text><text x="${150 - v.l * 12}" y="58" fill="#8fa6c4" font-size="12" text-anchor="end">${v.w} m</text>`);
  if (v.kind === 'circle') return svg(320, 120, `<circle cx="160" cy="60" r="50" fill="#4f7f43" fill-opacity=".5" stroke="#b6ff6a"/><line x1="160" y1="60" x2="210" y2="60" stroke="#ffcf4a" stroke-width="2"/><text x="185" y="54" fill="#ffcf4a" font-size="12" text-anchor="middle">r = ${v.r} m</text>`);
  if (v.kind === 'sprouts') return svg(320, 80, [1, 2, 3, 4].map((i) => `<rect x="${60 + i * 40}" y="${70 - i * 14}" width="16" height="${i * 14}" fill="#4fae4a"/><text x="${68 + i * 40}" y="${64 - i * 14}" font-size="14" text-anchor="middle">${i === 4 ? '?' : '🌱'}</text>`).join(''));
  if (v.kind === 'jump') return svg(320, 100, `<text x="90" y="90" font-size="28">🧑‍🚀</text><line x1="130" y1="90" x2="130" y2="50" stroke="#ffcf4a" stroke-width="2" marker-end="url(#a)"/><text x="140" y="70" fill="#ffcf4a" font-size="12">${v.h} cm på Jorden</text><text x="230" y="40" font-size="28">🧑‍🚀</text><text x="230" y="90" fill="#8fa6c4" font-size="12">Nova Terra: ?</text>`);
  if (v.kind === 'scale') return svg(320, 100, `<rect x="110" y="60" width="100" height="16" rx="4" fill="#3a404c"/><rect x="135" y="64" width="50" height="9" rx="2" fill="#0b1428"/><text x="160" y="72" fill="#4dff9a" font-size="9" text-anchor="middle">? kg</text><text x="160" y="52" font-size="30" text-anchor="middle">🧑‍🚀</text><text x="160" y="96" fill="#8fa6c4" font-size="12" text-anchor="middle">Masse: ${v.m} kg</text>`);
  if (v.kind === 'graph') { const lo = Math.min(...v.vals) - 4, hi = Math.max(...v.vals) + 2, X = (i) => 40 + i * 60, Y = (p) => 100 - ((p - lo) / (hi - lo)) * 80;
    return svg(320, 120, `<line x1="30" y1="100" x2="310" y2="100" stroke="#8fa6c4"/><line x1="30" y1="10" x2="30" y2="100" stroke="#8fa6c4"/>` + v.vals.map((p, i) => `${i ? `<line x1="${X(i - 1)}" y1="${Y(v.vals[i - 1])}" x2="${X(i)}" y2="${Y(p)}" stroke="#5fd4ff" stroke-width="2"/>` : ''}<circle cx="${X(i)}" cy="${Y(p)}" r="4" fill="${i < 4 ? '#5fd4ff' : '#ffcf4a'}"/><text x="${X(i)}" y="114" fill="#8fa6c4" font-size="10" text-anchor="middle">dag ${i + 1}</text>${i < 4 ? `<text x="${X(i)}" y="${Y(p) - 8}" fill="#e8f3ff" font-size="10" text-anchor="middle">${p}</text>` : `<text x="${X(i)}" y="${Y(p) - 8}" fill="#ffcf4a" font-size="12" text-anchor="middle">?</text>`}`).join('')); }
  if (v.kind === 'anemo') return svg(320, 110, `<line x1="160" y1="105" x2="160" y2="50" stroke="#8fa6c4" stroke-width="3"/><g transform="translate(160,50)"><animateTransform attributeName="transform" type="rotate" from="0 160 50" to="360 160 50" dur="1s" repeatCount="indefinite" additive="sum"/>${[0, 120, 240].map((a) => `<g transform="rotate(${a})"><line x1="0" y1="0" x2="40" y2="0" stroke="#8fa6c4" stroke-width="2"/><circle cx="44" cy="0" r="7" fill="#ff7a2f"/></g>`).join('')}</g><text x="230" y="60" fill="#8fa6c4" font-size="12">🌬️</text>`);
  if (v.kind === 'truss') return svg(320, 100, Array.from({ length: Math.min(v.n, 6) }, (_, i) => `<polygon points="${20 + i * 48},90 ${60 + i * 48},90 ${40 + i * 48},30" fill="none" stroke="#8a93a3" stroke-width="4" stroke-linejoin="round"/>`).join('') + (v.n > 6 ? '<text x="300" y="70" fill="#8fa6c4" font-size="14">…</text>' : ''));
  if (v.kind === 'days') return svg(320, 80, Array.from({ length: Math.min(v.n, 20) }, (_, i) => `<text x="${12 + (i % 10) * 30}" y="${28 + Math.floor(i / 10) * 32}" font-size="20">${i < Math.round((v.s / v.n) * Math.min(v.n, 20)) ? '🌪️' : '☀️'}</text>`).join('') + (v.n > 20 ? `<text x="160" y="78" fill="#8fa6c4" font-size="10" text-anchor="middle">(viser 20 af ${v.n} dage)</text>` : ''));
  if (v.kind === 'lamps') return svg(320, 70, `<rect x="10" y="22" width="30" height="26" rx="4" fill="#3a404c" stroke="#4dff9a"/><text x="25" y="40" fill="#4dff9a" font-size="12" text-anchor="middle">+−</text><line x1="40" y1="35" x2="310" y2="35" stroke="#ffcf4a" stroke-width="2"/>` + Array.from({ length: Math.min(v.n, 9) }, (_, i) => `<text x="${60 + i * 28}" y="30" font-size="18">💡</text>`).join(''));
  return '';
}

// ------------------------------------------------------------ "Hvorfor?" card
function whyCard(m) {
  return new Promise((resolve) => {
    const w = m.why(kadet.grade), order = shuffle([0, 1, 2]);
    card(`<h2>${m.icon} ${m.title} er bygget!</h2><div class="why"><h3 style="margin:8px 0 4px;color:var(--kraft)">🔬 Hvorfor? ${esc(w.title)}</h3><p>${pretty(w.text)}</p></div>
      <p><b>${esc(w.q)}</b></p><div class="choices">${order.map((i) => `<button class="btn" data-i="${i}">${esc(w.choices[i])}</button>`).join('')}</div><p id="wfb" style="min-height:1.4em"></p>`);
    $('card').querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
      const ok = +b.dataset.i === w.answer;
      $('card').querySelectorAll('[data-i]').forEach((x) => { x.disabled = true; if (+x.dataset.i === w.answer) x.classList.add('right'); else if (x === b) x.classList.add('wrong'); });
      sfx(ok ? 'right' : 'wrong');
      $('wfb').innerHTML = `${ok ? '✅ Rigtigt!' : '💡 Det rigtige svar er markeret med grønt.'} <button class="btn primary" id="cont" style="margin-left:8px">Fortsæt</button>`;
      $('cont').onclick = () => { closeCard(); resolve(ok); };
    }));
  });
}

function finale(ch) {
  sfx('rankup');
  if (ch === 0) {
    card(`<h2>🎉 Kolonien kører!</h2><p>Der er strøm, vand, ilt og mad, og roveren har fundet de første mineraler. ${esc(kadet.name)} og holdet har bygget den første forskningsbase på Nova Terra.</p>
      <p>Men barometeret falder … <b>Kapitel 2: Stormen</b> er låst op. En sandstorm er på vej, og basen skal kunne klare den.</p><button class="btn primary" id="cont">Videre til Stormen ➜</button>`);
    $('cont').onclick = () => { closeCard(); K.ch = 1; save(); side(); };
  } else {
    card(`<h2>🌪️ Basen klarede stormen!</h2><p>Vægge af trekanter, isolering, sirene og nødlys holdt hele holdet trygt gennem stormen. ${esc(kadet.name)} er nu en rigtig kolonist på Nova Terra!</p>
      <p style="color:var(--muted)">Flere kapitler kommer.</p><button class="btn primary" id="cont">Juhuu!</button>`);
    $('cont').onclick = closeCard;
  }
}

side();
if (!Object.keys(K.done).length) {
  card(`<h2>🪐 Velkommen til Nova Terra</h2><p>Dit hold er lige landet på en ny planet. Her er der ingen luft at ånde, intet vand i floderne og ingen strøm. Men der er sol, is under jorden og masser af plads.</p>
    <p>Byg kolonien en del ad gangen. Hver del kræver, at I regner rigtigt, og bagefter får du at vide, hvorfor det virker.</p><button class="btn primary" id="go">Start med landingspladsen ➜</button>`);
  $('go').onclick = () => { closeCard(); openMission(MISSIONS[0]); };
}
window.__kol = { K, CHAPTERS, openMission, world };
void SLOTS;

registerPWA('../');
