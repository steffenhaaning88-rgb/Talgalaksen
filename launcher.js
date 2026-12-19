import { registerPWA } from './shared/pwa.js';
// Start page: create or pick the shared kadet, then choose a game.
import * as THREE from 'three';
import { makePlanet, makeStarfield, makeShip, makeRobot, tickRobot } from './shared/three/models.js';
import { createPost } from './shared/three/fx.js';
import { STORY, CLASSES, PLANETS, ROBOTS, GAMES, SKINS, rankFor } from './shared/theme.js';
import { makeProblem, topicsFor, weakSpot, topicName } from './shared/math/index.js';
import { createAnswerPanel, toast } from './shared/ui/answerPanel.js';
import { sfx } from './shared/ui/sound.js';
import { loadKadet, saveKadet, newKadet, findTalRigetHero, kadetFromTalRiget, exportKadet, importKadet, weekSummary, kadetAnswer, dailyStatus, finishDaily } from './shared/profile.js';
import { GRADES } from './shared/math/index.js';

// ---------- background (optional: the page also works without 3D) ----------
let showRobot = () => {};
try {
  const canvas = document.getElementById('bg');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  const post = createPost(renderer, { strength: 0.6, radius: 0.5, threshold: 0.82 });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.1, 2000);
  camera.position.set(0, 0, 40);
  scene.add(new THREE.AmbientLight(0x6677aa, 0.6));
  const sun = new THREE.DirectionalLight(0xfff2dd, 2.2); sun.position.set(-30, 20, 30); scene.add(sun);
  scene.add(makeStarfield());
  const planet = makePlanet(PLANETS[Math.floor(Math.random() * PLANETS.length)], 14); planet.position.set(16, -10, -20); scene.add(planet);
  const ship = makeShip({ color: 0xffb340 }); ship.scale.setScalar(1.3); scene.add(ship);
  let robot = null;
  function resize() { renderer.setSize(innerWidth, innerHeight, false); post.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const t = clock.getElapsedTime();
    planet.rotation.y = t * 0.05;
    ship.position.set(-14 + Math.sin(t * 0.3) * 4, 6 + Math.sin(t * 0.7) * 1.2, 0); ship.rotation.set(0.25, 0.9 + Math.sin(t * 0.3) * 0.2, Math.sin(t * 0.6) * 0.25);
    if (robot) tickRobot(robot, t);
    post.render(scene, camera);
  });
  showRobot = function (id) {
    if (robot) scene.remove(robot);
    robot = makeRobot(ROBOTS.find((r) => r.id === id) || ROBOTS[0]); robot.scale.setScalar(3); robot.position.set(-15, -9, 4); robot.userData.baseY = -9; scene.add(robot);
  }


} catch (err) { document.getElementById('bg').remove(); console.warn('3D-baggrund er slået fra:', err); }
// ---------- page ----------
document.getElementById('crawl').innerHTML = STORY.crawl.map((l) => `<p>${l}</p>`).join('');
const $k = document.getElementById('kadet'), $g = document.getElementById('games');
let kadet = loadKadet();

function renderGames() {
  const list = [{ id: 'sim', name: 'Træningssimulatoren', desc: 'Skyd asteroider ved at regne. Her kan du prøve alle emner fra 2. til 7. klasse.', status: 'klar' }, ...GAMES];
  $g.innerHTML = list.map((g) => `<a class="game holo" href="./${g.id}/">
    <span class="chip" style="align-self:flex-start;color:${g.status === 'klar' ? 'var(--good)' : 'var(--muted)'}">${g.status === 'klar' ? 'Klar' : g.status === 'snart' ? 'Under bygning' : 'Kommer senere'}</span>
    <h3>${g.name}</h3><p>${g.desc}</p></a>`).join('');
}

function renderKadet() {
  if (!kadet) return renderCreate();
  const r = rankFor(kadet.xp), c = CLASSES[kadet.cls], week = weekSummary(kadet), wc = week.reduce((a, d) => a + d.correct, 0), ww = week.reduce((a, d) => a + d.wrong, 0);
  showRobot(kadet.robot);
  $k.innerHTML = `<div class="card holo">
    <div class="row" style="justify-content:space-between">
      <div><div style="font-size:1.4rem;font-weight:800">${c.em} ${esc(kadet.name)}</div>
        <div style="color:var(--muted)">${r.name} · ${c.name} · ${kadet.grade}. klasse</div></div>
      <div class="row"><button class="btn" id="edit">Indstillinger</button><button class="btn" id="exp">Gem som fil</button></div>
    </div>
    <div style="margin:12px 0 4px;color:var(--muted);font-size:.9rem">${r.next ? `${r.toNext} stjernepoint til <b style="color:var(--text)">${r.next}</b>` : 'Højeste rang!'}</div>
    <div class="bar"><i style="width:${Math.round(r.progress * 100)}%"></i></div>
    <div class="row" style="margin-top:12px">${(() => { const d = dailyStatus(kadet); return `<button class="btn ${d.done ? '' : 'gold'}" id="daily">📅 Dagens Udfordring ${d.done ? '✓' : ''} · 🔥 ${d.streak}</button>`; })()}<button class="btn" id="overview">📊 Overblik for voksne</button></div>
    <div style="margin-top:10px;color:var(--muted);font-size:.9rem">Denne uge: <b style="color:var(--good)">${wc}</b> rigtige og <b style="color:var(--bad)">${ww}</b> forkerte · Robot-makker: <b style="color:var(--text)">${ROBOTS.find((x) => x.id === kadet.robot)?.name}</b></div>
  </div>`;
  document.getElementById('edit').onclick = () => renderCreate(kadet);
  document.getElementById('daily').onclick = runDaily;
  document.getElementById('overview').onclick = showOverview;
  document.getElementById('exp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportKadet(kadet)], { type: 'application/json' })); a.download = `kadet-${kadet.name}.json`; a.click(); };
}

function renderCreate(existing = null) {
  const hero = !existing && findTalRigetHero();
  const f = existing ? { ...existing } : { name: '', grade: 3, cls: 'stjerneridder', answerMode: 'choose' };
  $k.innerHTML = `<div class="card holo">
    <div style="font-size:1.3rem;font-weight:800;color:var(--gold)">${existing ? 'Kadet-indstillinger' : 'Velkommen til Stjerneakademiet!'}</div>
    ${hero ? `<div class="row" style="margin:12px 0;padding:10px;border:1px dashed var(--gold);border-radius:12px">
      <span>Vi fandt helten <b>${esc(hero.name)}</b> fra Tal-Rigets Helte.</span><button class="btn gold" id="imp">Fortsæt som ${esc(hero.name)}</button></div>` : ''}
    <label class="lbl">Dit kadet-navn</label><input type="text" id="name" maxlength="20" value="${esc(f.name)}" placeholder="Skriv dit navn" />
    <label class="lbl">Klassetrin</label><div class="row grades">${GRADES.map((g) => `<button class="btn ${g === f.grade ? 'on' : ''}" data-g="${g}">${g}.</button>`).join('')}</div>
    <label class="lbl">Vælg din klasse</label><div class="classes">${Object.values(CLASSES).map((c) => `<button class="cls ${c.id === f.cls ? 'on' : ''}" data-c="${c.id}"><b>${c.em} ${c.name}</b><p>${c.desc}</p></button>`).join('')}</div>
    <label class="lbl">Sådan svarer du</label><div class="row modes">
      <button class="btn ${f.answerMode !== 'type' ? 'on' : ''}" data-m="choose">Vælg mellem 4 svar</button>
      <button class="btn ${f.answerMode === 'type' ? 'on' : ''}" data-m="type">Skriv selv svaret</button></div>
    ${existing && (existing.skins || []).length ? `<label class="lbl">Farve</label><div class="row skins"><button class="btn ${!f.skin ? 'on' : ''}" data-s="">Klassens farve</button>${SKINS.filter((x) => existing.skins.includes(x.id)).map((x) => `<button class="btn ${f.skin === x.id ? 'on' : ''}" data-s="${x.id}" style="color:#${x.color.toString(16).padStart(6, '0')}">${x.name}</button>`).join('')}</div>` : ''}
    <div class="row" style="margin-top:18px;justify-content:space-between">
      <label class="btn" style="font-weight:400">Hent kadet fra fil<input type="file" id="file" accept=".json" hidden /></label>
      <div class="row">${existing ? '<button class="btn" id="cancel">Annullér</button>' : ''}<button class="btn primary" id="go">${existing ? 'Gem' : 'Start som kadet ➜'}</button></div>
    </div></div>`;
  const on = (sel, key, attr, conv = (x) => x) => $k.querySelectorAll(sel).forEach((b) => (b.onclick = () => { f[key] = conv(b.dataset[attr]); $k.querySelectorAll(sel).forEach((x) => x.classList.toggle('on', x === b)); }));
  on('[data-g]', 'grade', 'g', Number); on('[data-c]', 'cls', 'c'); on('[data-m]', 'answerMode', 'm'); on('[data-s]', 'skin', 's', (x) => x || null);
  document.getElementById('imp')?.addEventListener('click', () => { kadet = kadetFromTalRiget(hero); saveKadet(kadet); renderKadet(); });
  document.getElementById('cancel')?.addEventListener('click', renderKadet);
  document.getElementById('file').onchange = async (e) => { try { kadet = importKadet(await e.target.files[0].text()); renderKadet(); } catch (err) { alert(err.message); } };
  document.getElementById('go').onclick = () => {
    f.name = document.getElementById('name').value;
    if (existing) Object.assign(kadet, { name: f.name.trim() || kadet.name, grade: f.grade, cls: f.cls, answerMode: f.answerMode, skin: f.skin || null });
    else kadet = newKadet(f);
    saveKadet(kadet); renderKadet();
  };
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
renderKadet(); renderGames();

// ---------- Dagens Udfordring ----------
let panel = null;
async function runDaily() {
  const st = dailyStatus(kadet);
  if (st.done) { toast(`Du har allerede klaret dagens udfordring. 🔥 ${st.streak} dage i træk!`); return; }
  panel = panel || createAnswerPanel({});
  $k.innerHTML = `<div class="card holo"><div style="font-size:1.3rem;font-weight:800;color:var(--gold)">📅 Dagens Udfordring</div>
    <p>5 opgaver. Får du mindst 3 rigtige, fortsætter din streak (🔥 ${st.streak}).${st.willUseShield ? ' Dit streak-skjold redder i går!' : ''}</p><div id="dprog" style="font-size:1.6rem;letter-spacing:.2em">○○○○○</div></div>`;
  scrollTo({ top: 0, behavior: 'smooth' });
  let right = 0; const marks = [];
  for (let i = 0; i < 5; i++) {
    const p = makeProblem({ grade: kadet.grade, difficulty: i < 2 ? 'easy' : i < 4 ? 'medium' : 'hard', stats: kadet.mathStats });
    const r = await panel.ask(p, { mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
    kadetAnswer(kadet, p, r.ok); if (r.ok) right++; marks.push(r.ok ? '🟢' : '🔴');
    const el = document.getElementById('dprog'); if (el) el.textContent = marks.join('') + '○'.repeat(5 - marks.length);
  }
  const res = finishDaily(kadet, right);
  sfx(res.passed ? 'rankup' : 'beep');
  const skins = res.newSkins.map((id) => SKINS.find((x) => x.id === id).name);
  $k.innerHTML = `<div class="card holo" style="text-align:center"><div style="font-size:1.5rem;font-weight:900;color:${res.passed ? 'var(--good)' : 'var(--bad)'}">${res.passed ? 'Udfordringen er klaret!' : 'Ikke helt i dag …'}</div>
    <p style="font-size:1.4rem">${marks.join(' ')}</p><p>${right} af 5 rigtige. ${res.passed ? `🔥 ${res.streak} ${res.streak === 1 ? 'dag' : 'dage'} i træk · +25 stjernepoint` : 'Du kan prøve igen i dag.'}</p>
    ${skins.length ? `<p style="color:var(--gold);font-weight:800">🎨 Ny farve vundet: ${skins.join(', ')}! Vælg den under Indstillinger.</p>` : ''}
    <p style="color:var(--muted);font-size:.9rem">Farver vindes ved ${SKINS.map((x) => `${x.days} dage`).join(', ')} i træk.</p><button class="btn primary" id="back">OK</button></div>`;
  document.getElementById('back').onclick = renderKadet;
}

// ---------- overview for parents and teachers ----------
function showOverview() {
  const week = weekSummary(kadet), max = Math.max(5, ...week.map((d) => d.correct + d.wrong));
  const days = ['søn', 'man', 'tir', 'ons', 'tor', 'fre', 'lør'];
  const rows = topicsFor(kadet.grade).map(({ id, name }) => { const c = kadet.mathStats.categories[id] || { correct: 0, wrong: 0 }, n = c.correct + c.wrong, pct = n ? Math.round((c.correct / n) * 100) : null;
    return `<tr><td>${name}</td><td style="width:45%"><div class="bar" style="height:8px"><i style="width:${pct ?? 0}%;background:${pct == null ? 'transparent' : pct >= 85 ? 'var(--good)' : pct >= 60 ? 'var(--gold)' : 'var(--bad)'}"></i></div></td><td style="text-align:right">${pct == null ? '–' : pct + ' %'}</td><td style="text-align:right;color:var(--muted)">${n}</td></tr>`; }).join('');
  const tables = kadet.grade <= 4 ? Object.entries(kadet.mathStats.tables).filter(([, t]) => t.correct + t.wrong > 0).map(([n, t]) => `<span class="chip" style="color:${t.correct / (t.correct + t.wrong) >= 0.85 ? 'var(--good)' : 'var(--gold)'}">${n}-tabel ${Math.round((t.correct / (t.correct + t.wrong)) * 100)} %</span>`).join(' ') : '';
  const w = weakSpot(kadet.mathStats, kadet.grade);
  $k.innerHTML = `<div class="card holo"><div class="row" style="justify-content:space-between"><div style="font-size:1.3rem;font-weight:800;color:var(--gold)">📊 Overblik: ${esc(kadet.name)} (${kadet.grade}. klasse)</div><button class="btn" id="back">Tilbage</button></div>
    <label class="lbl">Opgaver de sidste 7 dage</label>
    <div style="display:flex;gap:8px;align-items:flex-end;height:110px">${week.map((d) => `<div style="flex:1;text-align:center"><div style="height:${((d.correct + d.wrong) / max) * 80}px;display:flex;flex-direction:column;justify-content:flex-end;border-radius:6px;overflow:hidden"><div style="height:${d.wrong / Math.max(1, d.correct + d.wrong) * 100}%;background:var(--bad)"></div><div style="flex:1;background:var(--good)"></div></div><small style="color:var(--muted)">${days[new Date(d.day + 'T12:00').getDay()]}<br>${d.correct + d.wrong}</small></div>`).join('')}</div>
    <label class="lbl">Emner (rigtige i procent)</label><table style="width:100%;border-collapse:collapse">${rows}</table>
    ${tables ? `<label class="lbl">Tabeller</label><div class="row">${tables}</div>` : ''}
    <p>${w ? `Spillene giver ekstra træning i: <b style="color:var(--gold)">${w.kind === 'table' ? w.table + '-tabellen' : topicName(w.id)}</b>.` : 'Ingen svage emner endnu.'} I alt ${kadet.correct} rigtige af ${kadet.total} opgaver · bedste stime ${kadet.bestStreak} i træk · Dagens Udfordring: 🔥 ${dailyStatus(kadet).streak}</p>
    ${kadet.mathStats.recentErrors.length ? `<label class="lbl">Seneste fejl</label><table style="width:100%">${kadet.mathStats.recentErrors.slice(0, 8).map((e) => `<tr><td>${esc(e.q)}</td><td style="text-align:right;color:var(--muted)">svar: ${esc(e.a)}</td></tr>`).join('')}</table>` : ''}
    <p style="color:var(--muted);font-size:.85rem">Alt gemmes kun i denne browser. Brug "Gem som fil" for at flytte kadetten til en anden computer.</p></div>`;
  document.getElementById('back').onclick = renderKadet;
}

registerPWA('./');
