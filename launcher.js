// Start page: create or pick the shared kadet, then choose a game.
import * as THREE from 'three';
import { makePlanet, makeStarfield, makeShip, makeRobot, tickRobot } from './shared/three/models.js';
import { STORY, CLASSES, PLANETS, ROBOTS, GAMES, rankFor } from './shared/theme.js';
import { loadKadet, saveKadet, newKadet, findTalRigetHero, kadetFromTalRiget, exportKadet, importKadet, weekSummary } from './shared/profile.js';
import { GRADES } from './shared/math/index.js';

// ---------- background ----------
const canvas = document.getElementById('bg');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.1, 2000);
camera.position.set(0, 0, 40);
scene.add(new THREE.AmbientLight(0x6677aa, 0.6));
const sun = new THREE.DirectionalLight(0xfff2dd, 2.2); sun.position.set(-30, 20, 30); scene.add(sun);
scene.add(makeStarfield());
const planet = makePlanet(PLANETS[Math.floor(Math.random() * PLANETS.length)], 14); planet.position.set(16, -10, -20); scene.add(planet);
const ship = makeShip({ color: 0xffb340 }); ship.scale.setScalar(1.3); scene.add(ship);
let robot = null;
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const t = clock.getElapsedTime();
  planet.rotation.y = t * 0.05;
  ship.position.set(-14 + Math.sin(t * 0.3) * 4, 6 + Math.sin(t * 0.7) * 1.2, 0); ship.rotation.set(0.25, 0.9 + Math.sin(t * 0.3) * 0.2, Math.sin(t * 0.6) * 0.25);
  if (robot) tickRobot(robot, t);
  renderer.render(scene, camera);
});
function showRobot(id) {
  if (robot) scene.remove(robot);
  robot = makeRobot(ROBOTS.find((r) => r.id === id) || ROBOTS[0]); robot.scale.setScalar(3); robot.position.set(-15, -9, 4); robot.userData.baseY = -9; scene.add(robot);
}

// ---------- page ----------
document.getElementById('crawl').innerHTML = STORY.crawl.map((l) => `<p>${l}</p>`).join('');
const $k = document.getElementById('kadet'), $g = document.getElementById('games');
let kadet = loadKadet();

function renderGames() {
  const live = { sim: true };
  const list = [{ id: 'sim', name: 'Træningssimulatoren', desc: 'Skyd asteroider ved at regne. Her kan du prøve alle emner fra 2. til 7. klasse.', status: 'klar' }, ...GAMES];
  $g.innerHTML = list.map((g) => `<a class="game holo" href="./${g.id}/" ${!live[g.id] && !kadet ? '' : ''}>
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
    <div style="margin-top:10px;color:var(--muted);font-size:.9rem">Denne uge: <b style="color:var(--good)">${wc}</b> rigtige og <b style="color:var(--bad)">${ww}</b> forkerte · Robot-makker: <b style="color:var(--text)">${ROBOTS.find((x) => x.id === kadet.robot)?.name}</b></div>
  </div>`;
  document.getElementById('edit').onclick = () => renderCreate(kadet);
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
    <div class="row" style="margin-top:18px;justify-content:space-between">
      <label class="btn" style="font-weight:400">Hent kadet fra fil<input type="file" id="file" accept=".json" hidden /></label>
      <div class="row">${existing ? '<button class="btn" id="cancel">Annullér</button>' : ''}<button class="btn primary" id="go">${existing ? 'Gem' : 'Start som kadet ➜'}</button></div>
    </div></div>`;
  const on = (sel, key, attr, conv = (x) => x) => $k.querySelectorAll(sel).forEach((b) => (b.onclick = () => { f[key] = conv(b.dataset[attr]); $k.querySelectorAll(sel).forEach((x) => x.classList.toggle('on', x === b)); }));
  on('[data-g]', 'grade', 'g', Number); on('[data-c]', 'cls', 'c'); on('[data-m]', 'answerMode', 'm');
  document.getElementById('imp')?.addEventListener('click', () => { kadet = kadetFromTalRiget(hero); saveKadet(kadet); renderKadet(); });
  document.getElementById('cancel')?.addEventListener('click', renderKadet);
  document.getElementById('file').onchange = async (e) => { try { kadet = importKadet(await e.target.files[0].text()); renderKadet(); } catch (err) { alert(err.message); } };
  document.getElementById('go').onclick = () => {
    f.name = document.getElementById('name').value;
    if (existing) Object.assign(kadet, { name: f.name.trim() || kadet.name, grade: f.grade, cls: f.cls, answerMode: f.answerMode });
    else kadet = newKadet(f);
    saveKadet(kadet); renderKadet();
  };
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
renderKadet(); renderGames();
