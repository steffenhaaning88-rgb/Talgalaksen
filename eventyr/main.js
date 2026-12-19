import { requireWebGL } from '../shared/webgl.js';
if (!requireWebGL('../')) throw new Error('WebGL mangler');
import { registerPWA } from '../shared/pwa.js';
// Galakse-Eventyret: ties space mode, planet mode, battles, shop, story and saving together.
import * as THREE from 'three';
import { createSpace } from './space.js';
import { createPlanet } from './planet.js';
import { newEventyr, heroStats, robotBonus, xpNeed, weapons, armors, MEDKIT_PRICE, STORY_LINES, SHIP_UPGRADES, planetById } from './data.js';
import { loadKadet, newKadet, saveKadet, unlockRobot, bondLevel } from '../shared/profile.js';
import { CLASSES, ROBOTS, PLANETS, SECTORS, STORY, rankFor } from '../shared/theme.js';
import { topicsFor, topicName } from '../shared/math/index.js';
import { createAnswerPanel, toast } from '../shared/ui/answerPanel.js';
import { createInput, isTouch } from '../shared/input.js';
import { createPost } from '../shared/three/fx.js';
import { sfx } from '../shared/ui/sound.js';

// ---------- save ----------
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kadet = loadKadet() || (() => { const k = newKadet({ name: 'Kadet' }); saveKadet(k); return k; })();
const G = Object.assign(newEventyr(), kadet.games.eventyr || {});
G.ore = G.ore || 0; G.ship = G.ship || [];
kadet.games.eventyr = G;
const save = () => { kadet.games.eventyr = G; saveKadet(kadet); };
const stats = () => heroStats(G, kadet.cls, kadet);
if (G.hp == null || G.hp > stats().maxHp) G.hp = stats().maxHp;
function gainXp(n) { const rb = robotBonus(kadet); if (rb.kind === 'xp') n = Math.round(n * (1 + rb.amount / 100)); G.xp += n; let up = false; while (G.xp >= xpNeed(G.level)) { G.xp -= xpNeed(G.level); G.level++; up = true; } if (up) { G.hp = stats().maxHp; sfx('rankup'); } return up; }

// ---------- renderer ----------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
renderer.setPixelRatio(Math.min(isTouch ? 1.5 : 2, devicePixelRatio));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
const post = createPost(renderer, { strength: 0.5, radius: 0.45, threshold: 0.86 });
const input = createInput(renderer.domElement);
const panel = createAnswerPanel({ mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
const $ = (id) => document.getElementById(id);

// ---------- HUD ----------
function hud() {
  const st = stats(), r = rankFor(kadet.xp), cls = CLASSES[kadet.cls];
  $('hudL').innerHTML = `<b>${cls.em} ${esc(kadet.name)}</b> <span style="color:var(--muted)">· Lvl ${G.level} · ${r.name}</span>
    <div class="bar hp"><i style="width:${(G.hp / st.maxHp) * 100}%"></i></div>
    <div style="display:flex;justify-content:space-between;color:var(--muted);font-size:.8rem"><span>❤️ ${G.hp}/${st.maxHp}</span><span>XP ${G.xp}/${xpNeed(G.level)}</span></div>
    <div class="bar xp"><i style="width:${(G.xp / xpNeed(G.level)) * 100}%"></i></div>
    <div>🪙 ${G.credits} &nbsp; 🧪 ${G.medkits} &nbsp; 💎 ${G.crystals.length}/30${G.ore || G.unlocked.length > 10 ? ` &nbsp; ⛏️ ${G.ore}` : ''}</div>`;
}
let promptAct = null, promptText = '';
function setPrompt(p) {
  const t = p?.text || '';
  if (t === promptText) { promptAct = p?.act || null; return; }
  promptText = t; promptAct = p?.act || null;
  const el = $('prompt'); el.classList.toggle('hidden', !p || panel.open);
  el.innerHTML = p ? `${p.text}${p.act && !isTouch ? '<kbd>E</kbd>' : ''}` : '';
  el.style.cursor = p?.act ? 'pointer' : 'default';
}
$('prompt').onclick = () => promptAct?.();
const setFlash = (v) => ($('flash').style.opacity = v);

// ---------- modal helpers ----------
function modal(html, onClose) {
  $('modalBox').innerHTML = html; $('modal').classList.remove('hidden'); input.enabled = false;
  const close = () => { $('modal').classList.add('hidden'); input.enabled = true; onClose?.(); };
  $('modalBox').querySelectorAll('[data-close]').forEach((b) => (b.onclick = close));
  return close;
}
const closeBtn = '<button class="btn primary" data-close style="margin-top:14px;width:100%">Luk</button>';
function dialog(name, html) { modal(`<h2>💬 ${name}</h2><p style="line-height:1.55">${html}</p>${closeBtn}`); }

function openShop() {
  const draw = (tab = 'w') => {
    const reach = G.unlocked.length;
    const ws = weapons(kadet.cls), as = armors();
    const row = (x, kind) => {
      const own = (kind === 'w' ? G.weapon : G.armor) >= x.t, locked = x.req > reach, cur = (kind === 'w' ? G.weapon : G.armor) === x.t;
      return `<div class="item ${own ? 'own' : ''} ${locked ? 'locked' : ''}"><div><b>${x.name}</b><small>${kind === 'w' ? `Angreb +${x.atk}` : `HP +${x.hp} · Forsvar +${x.def}`}${locked ? ` · kræver planet ${x.req}` : ''}</small></div>
        ${cur ? '<span class="chip" style="color:var(--good)">Bruges</span>' : own ? '<span class="chip">Ejet</span>' : `<button class="btn ${G.credits >= x.price && !locked ? 'gold' : ''}" data-buy="${kind}${x.t}" ${G.credits < x.price || locked ? 'disabled' : ''}>🪙 ${x.price}</button>`}</div>`;
    };
    modal(`<h2>🛒 Købmand Mønt</h2><p style="color:var(--muted);margin-top:0">“Bip-bup! Det bedste udstyr i galaksen. Du har 🪙 ${G.credits}.”</p>
      <div class="tabs"><button class="btn ${tab === 'w' ? 'on' : ''}" data-tab="w">${CLASSES[kadet.cls].weapon}er</button><button class="btn ${tab === 'a' ? 'on' : ''}" data-tab="a">Rustning</button><button class="btn ${tab === 'm' ? 'on' : ''}" data-tab="m">Medpakker</button><button class="btn ${tab === 's' ? 'on' : ''}" data-tab="s">🚀 Rumskib</button></div>
      <div class="list">${tab === 's' ? `<p style="color:var(--muted);margin:0">Rumskibs-værkstedet bruger <b>Tal-malm</b> (⛏️ ${G.ore}), som du miner i asteroidebæltet ude i rummet.</p>` + SHIP_UPGRADES.map((u) => { const own = G.ship.includes(u.id), lock = u.needs && !G.ship.includes(u.needs), can = !own && !lock && G.ore >= u.ore && G.credits >= u.credits;
        return `<div class="item ${own ? 'own' : ''} ${lock ? 'locked' : ''}"><div><b>${u.name}</b><small>${u.desc}${lock ? ' · kræver ' + SHIP_UPGRADES.find((x) => x.id === u.needs).name : ''}</small></div>${own ? '<span class="chip" style="color:var(--good)">Bygget</span>' : `<button class="btn ${can ? 'gold' : ''}" data-ship="${u.id}" ${can ? '' : 'disabled'}>⛏️ ${u.ore} + 🪙 ${u.credits}</button>`}</div>`; }).join('') : tab === 'w' ? ws.map((x) => row(x, 'w')).join('') : tab === 'a' ? as.map((x) => row(x, 'a')).join('') :
        `<div class="item"><div><b>🧪 Medpakke</b><small>Giver halvdelen af dit HP i kamp. Du har ${G.medkits}.</small></div><button class="btn ${G.credits >= MEDKIT_PRICE ? 'gold' : ''}" data-buy="m" ${G.credits < MEDKIT_PRICE ? 'disabled' : ''}>🪙 ${MEDKIT_PRICE}</button></div>`}</div>${closeBtn}`, () => { hud(); save(); });
    $('modalBox').querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => draw(b.dataset.tab)));
    $('modalBox').querySelectorAll('[data-ship]').forEach((b) => (b.onclick = () => { const u = SHIP_UPGRADES.find((x) => x.id === b.dataset.ship); G.ore -= u.ore; G.credits -= u.credits; G.ship.push(u.id); sfx('rankup'); toast(`🚀 ${u.name} er bygget!`); hud(); save(); draw('s'); }));
    $('modalBox').querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => {
      const k = b.dataset.buy;
      if (k === 'm') { G.credits -= MEDKIT_PRICE; G.medkits++; }
      else { const t = +k.slice(1), list = k[0] === 'w' ? ws : as, x = list[t]; G.credits -= x.price; if (k[0] === 'w') G.weapon = t; else { G.armor = t; G.hp = stats().maxHp; } planet.refreshHero(); toast(`✨ Du har nu ${x.name}!`); }
      sfx('rankup'); hud(); save(); draw(k === 'm' ? 'm' : k[0]);
    }));
  };
  draw();
}

function openBook(tab = 'gear') {
  const st = stats();
  const tabs = [['gear', 'Udstyr'], ['robots', 'Robotter'], ['map', 'Planeter'], ['stats', 'Statistik'], ['settings', 'Indstillinger']];
  let body = '';
  if (tab === 'gear') body = `<div class="grid2"><div class="item"><div><small>Angreb</small><b>${st.atk}</b></div></div><div class="item"><div><small>Forsvar</small><b>${st.def}</b></div></div><div class="item"><div><small>Livspoint</small><b>${st.maxHp}</b></div></div><div class="item"><div><small>Level</small><b>${G.level}</b></div></div></div>
    <div class="list" style="margin-top:10px"><div class="item"><div><small>${CLASSES[kadet.cls].weapon}</small><b>${st.weapon}</b></div></div><div class="item"><div><small>Rustning</small><b>${st.armor}</b></div></div><div class="item"><div><small>Besejrede fjender</small><b>${G.kills}</b></div></div></div>`;
  if (tab === 'robots') body = `<p style="color:var(--muted);margin-top:0">Din robot-makker følger dig og får bånd-point for hvert rigtigt svar. Du vinder en ny robot for hver boss.</p><div class="list">${ROBOTS.map((r) => { const own = kadet.robots.includes(r.id), lv = bondLevel(kadet.robotBond[r.id] || 0);
    const bonusTxt = { atk: 'angreb', hp: 'livspoint', def: 'forsvar', gold: 'credits', xp: 'XP' }[r.bonus];
    return `<div class="item ${own ? 'own' : 'locked'}"><div><b>${own ? r.name : '???'}</b><small>${own ? `${r.desc} · Bånd-level ${lv} · giver ekstra ${bonusTxt}${kadet.robot === r.id && robotBonus(kadet).amount ? ` (${robotBonus(kadet).text})` : ''}` : `Vindes på ${planetById(r.planet)?.name || '?'}`}</small></div>${own ? (kadet.robot === r.id ? '<span class="chip" style="color:var(--good)">Med dig</span>' : `<button class="btn" data-robot="${r.id}">Vælg</button>`) : ''}</div>`; }).join('')}</div>`;
  if (tab === 'map') body = `<p style="color:var(--muted);margin:0 0 6px">⛏️ Tal-malm: ${G.ore} · Rumskib: ${G.ship.map((id) => SHIP_UPGRADES.find((u) => u.id === id).name).join(', ') || 'ingen opgraderinger endnu'}</p><div class="list">${PLANETS.map((p) => `<div class="item ${G.unlocked.includes(p.id) ? (G.crystals.includes(p.id) ? 'own' : '') : 'locked'}"><div><b>${p.num}. ${p.name} ${G.crystals.includes(p.id) ? '💎' : G.unlocked.includes(p.id) ? '' : '🔒'}</b><small>${p.sub} · Boss: ${G.unlocked.includes(p.id) ? p.boss : '???'}</small></div></div>`).join('')}</div>`;
  if (tab === 'stats') body = `<table style="width:100%">${topicsFor(kadet.grade).map(({ id, name }) => { const c = kadet.mathStats.categories[id] || { correct: 0, wrong: 0 }, n = c.correct + c.wrong; return `<tr><td>${name}</td><td style="text-align:right">${n ? Math.round((c.correct / n) * 100) + ' %' : '–'}</td><td style="text-align:right;color:var(--muted)">${n} opg.</td></tr>`; }).join('')}</table>
    <p style="color:var(--muted)">I alt ${kadet.correct} rigtige af ${kadet.total} · Bedste stime: ${kadet.bestStreak}</p>`;
  if (tab === 'settings') body = `<div class="list"><div class="item"><div><b>Klassetrin</b><small>Opgaverne passer til klassetrinnet</small></div><select id="setGrade">${[2, 3, 4, 5, 6, 7].map((g) => `<option value="${g}" ${g === kadet.grade ? 'selected' : ''}>${g}. klasse</option>`).join('')}</select></div>
    <div class="item"><div><b>Sværhed</b></div><select id="setDiff"><option value="easy">Let</option><option value="medium">Mellem</option><option value="hard">Svær</option></select></div>
    <div class="item"><div><b>Svar</b></div><select id="setMode"><option value="choose">Vælg mellem 4</option><option value="type">Skriv selv</option></select></div></div>`;
  modal(`<h2>📘 Kadetbog</h2><div class="tabs">${tabs.map(([id, n]) => `<button class="btn ${id === tab ? 'on' : ''}" data-t="${id}">${n}</button>`).join('')}</div>${body}${closeBtn}`, () => { hud(); save(); });
  $('modalBox').querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => openBook(b.dataset.t)));
  $('modalBox').querySelectorAll('[data-robot]').forEach((b) => (b.onclick = () => { kadet.robot = b.dataset.robot; saveKadet(kadet); planet.refreshHero(); openBook('robots'); }));
  if (tab === 'settings') {
    $('setDiff').value = kadet.difficulty || 'medium'; $('setMode').value = kadet.answerMode === 'type' ? 'type' : 'choose';
    $('setGrade').onchange = (e) => { kadet.grade = +e.target.value; saveKadet(kadet); };
    $('setDiff').onchange = (e) => { kadet.difficulty = e.target.value; saveKadet(kadet); };
    $('setMode').onchange = (e) => { kadet.answerMode = e.target.value; saveKadet(kadet); };
  }
}

function openMap() {
  if (mode !== 'space' || space.busy) { if (mode === 'planet') toast('Flyv ud i rummet fra landingspladsen for at hyperspringe.'); return; }
  modal(`<h2>🌌 Hyperspring</h2><p style="color:var(--muted);margin-top:0">Vælg en planet. Du skal beregne springet med én opgave.</p>
    ${SECTORS.filter((S) => S.n === 1 || PLANETS.some((p) => p.sector === S.n && G.unlocked.includes(p.id))).map((S) => `<h3 style="margin:14px 0 6px;color:var(--holo)">${S.n}. ${S.name}${S.n === 3 && !G.ship.includes('warp2') ? ' · 🔒 kræver Warp-motor II' : ''}</h3>
    <div class="list">${PLANETS.filter((p) => p.sector === S.n).map((p) => { const open = G.unlocked.includes(p.id) && (S.n < 3 || G.ship.includes('warp2')); return `<div class="item ${open ? '' : 'locked'}"><div><b>${p.num}. ${p.name} ${G.crystals.includes(p.id) ? '💎' : ''}</b><small>${G.unlocked.includes(p.id) ? p.sub : 'Låst'}</small></div>${open ? `<button class="btn primary" data-go="${p.id}">Spring ➜</button>` : '🔒'}</div>`; }).join('')}</div>`).join('')}${closeBtn}`);
  $('modalBox').querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { $('modal').classList.add('hidden'); input.enabled = true; space.hyperspace(b.dataset.go); }));
}

function bossWon(def, robotDef, next) {
  sfx('rankup');
  let html = `<h2>💎 ${def.name}s Tal-Krystal!</h2><p>Du besejrede <b>${def.boss}</b> og fik krystallen tilbage.</p>`;
  if (robotDef && unlockRobot(kadet, robotDef.id)) html += `<div class="item own"><div><b>🤖 Ny robot-makker: ${robotDef.name}</b><small>${robotDef.desc}</small></div><button class="btn" id="takeRobot">Tag med</button></div>`;
  if (next) html += next.sector !== def.sector ? `<p>🌌 <b>${SECTORS[next.sector - 1].name}</b> er låst op! Første planet er <b>${next.name}</b>.${next.sector === 3 && !G.ship.includes('warp2') ? ' Du skal bruge <b>Warp-motor II</b> for at komme derhen.' : ''}</p>` : `<p>🔓 <b>${next.name}</b> er nu låst op! Flyv ud i rummet og hyperspring derhen.</p>`;
  const end = STORY_LINES.endings[def.num];
  if (end && !G.endingsSeen.includes(def.num)) { G.endingsSeen.push(def.num); html += `<h2 style="margin-top:16px">✨ ${end.title}</h2><p style="line-height:1.55">${end.text}</p>`; }
  modal(html + closeBtn, () => { hud(); save(); });
  $('takeRobot')?.addEventListener('click', (e) => { kadet.robot = robotDef.id; saveKadet(kadet); planet.refreshHero(); e.target.replaceWith(Object.assign(document.createElement('span'), { className: 'chip', textContent: 'Med dig!' })); });
  save();
}

// ---------- modes ----------
const gainCredits = (n) => { const rb = robotBonus(kadet); const v = rb.kind === 'gold' ? Math.round(n * (1 + rb.amount / 100)) : n; G.credits += v; return v; };
const ctx = { input, kadet, G, panel, stats, save, gainXp, gainCredits, dialog, openShop, bossWon, setFlash, onHud: hud, onPrompt: setPrompt, onMap: openMap };
const space = createSpace({ ...ctx, renderer, onLand: (id) => goPlanet(id) });
const planet = createPlanet({ ...ctx, onLeave: (id) => goSpace(id) });
let mode = null;
function goSpace(id) { planet.exit(); mode = 'space'; G.at = { mode: 'space', planet: id }; space.enter(id); setPrompt(null); help(); save(); hud(); }
function goPlanet(id) { space.exit(); mode = 'planet'; G.at = { mode: 'planet', planet: id }; planet.enter(id); setPrompt(null); help(); save(); hud(); }
function help() {
  $('help').innerHTML = isTouch ? '' : mode === 'space'
    ? 'W/S: fart · A/D eller træk med musen: styr · Shift: turbo<br>E: land eller mine malm · H: hyperspring · B: kadetbog'
    : 'WASD: gå · træk med musen: kig rundt · Shift: løb<br>E: brug/tal med · B: kadetbog';
}
$('bMap').onclick = () => (mode === 'space' ? openMap() : toast('Flyv ud i rummet fra landingspladsen for at hyperspringe.'));
$('bBook').onclick = () => openBook();
addEventListener('keydown', (e) => { if (e.code === 'KeyB' && $('modal').classList.contains('hidden') && !panel.open) openBook(); if (e.code === 'Escape' && !$('modal').classList.contains('hidden')) { $('modal').classList.add('hidden'); input.enabled = true; } });

function resize() { renderer.setSize(innerWidth, innerHeight, false); post.setSize(innerWidth, innerHeight); const a = innerWidth / innerHeight; space.resize(a); planet.resize(a); }
addEventListener('resize', resize); resize();
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  $('prompt').classList.toggle('hidden', !promptText || panel.open || !$('modal').classList.contains('hidden'));
  if (mode === 'space') { space.update(dt, t); post.render(space.scene, space.camera); }
  else if (mode === 'planet' && planet.scene) { planet.update(dt, t); post.render(planet.scene, planet.camera); }
  input.endFrame();
});
setInterval(save, 15000);
addEventListener('beforeunload', save);

// ---------- start ----------
function start() { if (G.at.mode === 'planet' && G.unlocked.includes(G.at.planet)) goPlanet(G.at.planet); else goSpace(G.at.planet || 'sandor'); }
if (!G.introSeen) {
  $('crawl').classList.remove('hidden');
  $('crawlText').innerHTML = `<h1>TAL-GALAKSEN</h1>${STORY.crawl.map((l) => `<p>${l}</p>`).join('')}<p>Kadet ${esc(kadet.name)}, din rejse begynder på ørkenplaneten SANDOR …</p>`;
  const done = () => { $('crawl').remove(); G.introSeen = true; save(); start(); toast('🚀 Flyv hen til Sandor og land (tryk E). Brug 🌌 til hyperspring.', 'var(--holo)'); };
  $('skip').onclick = done; setTimeout(() => document.getElementById('crawl') && done(), 40000);
} else start();
void topicName;
window.__ev = { G, kadet, goPlanet, goSpace, planet, space, panel };

registerPWA('../');
