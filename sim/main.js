import { requireWebGL } from '../shared/webgl.js';
if (!requireWebGL('../')) throw new Error('WebGL mangler');
import { registerPWA } from '../shared/pwa.js';
// Træningssimulatoren: a small game that uses the whole shared core
// (math engine, kadet profile, answer panel, sounds and 3D models).
import * as THREE from 'three';
import { makeShip, makeRobot, tickRobot, makePlanet, makeAsteroid, makeStarfield, makeBurst } from '../shared/three/models.js';
import { CLASSES, ROBOTS, PLANETS, rankFor, kadetColor } from '../shared/theme.js';
import { loadKadet, newKadet, saveKadet, kadetAnswer } from '../shared/profile.js';
import { makeProblem, topicsFor, topicName, GRADES, weakSpot } from '../shared/math/index.js';
import { createAnswerPanel, toast } from '../shared/ui/answerPanel.js';
import { sfx, isMuted, setMuted } from '../shared/ui/sound.js';
import { createPost, shockwave } from '../shared/three/fx.js';

const kadet = loadKadet() || (() => { const k = newKadet({ name: 'Kadet' }); saveKadet(k); return k; })();
const settings = { topic: '', difficulty: kadet.difficulty || 'medium' };

// ---------- scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
const post = createPost(renderer, { strength: 0.7, radius: 0.5, threshold: 0.8 });
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.1, 2000);
camera.position.set(0, 2.4, 15); camera.lookAt(0, -2.6, -20);
scene.add(new THREE.AmbientLight(0x6070a0, 0.7));
const sun = new THREE.DirectionalLight(0xfff0dd, 2.4); sun.position.set(-20, 30, 20); scene.add(sun);
scene.add(makeStarfield());
const planetDef = PLANETS[Math.floor(Math.random() * PLANETS.length)];
const planet = makePlanet(planetDef, 40); planet.position.set(-60, -30, -220); scene.add(planet);
const cls = CLASSES[kadet.cls] || CLASSES.stjerneridder;
const ship = makeShip({ color: kadetColor(kadet) }); ship.position.set(-5.5, 0, 6); ship.scale.setScalar(0.85); scene.add(ship);
let robot = makeRobot(ROBOTS.find((r) => r.id === kadet.robot) || ROBOTS[0]);
robot.position.set(5.5, 0, 6); robot.userData.baseY = 0.2; scene.add(robot);
const shield = new THREE.Mesh(new THREE.SphereGeometry(3.6, 24, 16), new THREE.MeshBasicMaterial({ color: 0x5fd4ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
shield.position.copy(ship.position); shield.scale.set(1.3, 0.6, 1.2); scene.add(shield);

const asteroids = [], effects = [];
function spawnAsteroid(z = -90 - Math.random() * 40) {
  const a = makeAsteroid(1.2 + Math.random() * 1.6);
  a.position.set((Math.random() - 0.5) * 30, (Math.random() - 0.3) * 12, z);
  a.userData.spin = new THREE.Vector3(Math.random(), Math.random(), Math.random()).multiplyScalar(1.2);
  a.userData.speed = 2.2 + Math.random() * 1.8;
  scene.add(a); asteroids.push(a);
}
for (let i = 0; i < 6; i++) spawnAsteroid(-30 - i * 18);

function laser(target) {
  sfx('laser');
  for (const gun of ship.userData.guns) {
    const from = ship.localToWorld(gun.clone()), to = target.position.clone(), len = from.distanceTo(to);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 6, 1, true), new THREE.MeshBasicMaterial({ color: kadetColor(kadet), transparent: true, blending: THREE.AdditiveBlending }));
    beam.position.copy(from).lerp(to, 0.5); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    scene.add(beam); let t = 0;
    effects.push({ update(dt) { t += dt; beam.material.opacity = 1 - t / 0.2; if (t > 0.2) { scene.remove(beam); beam.geometry.dispose(); return false; } return true; } });
  }
}
function destroy(a, color = 0xffb340) {
  effects.push(makeBurst(scene, a.position, color)); effects.push(shockwave(scene, a.position.clone(), color, 4, 0.4));
  scene.remove(a); asteroids.splice(asteroids.indexOf(a), 1); sfx('boom');
  setTimeout(() => spawnAsteroid(), 500);
}
const nearest = () => asteroids.reduce((b, a) => (!b || a.position.z > b.position.z ? a : b), null);

function resize() { renderer.setSize(innerWidth, innerHeight, false); post.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
const clock = new THREE.Clock();
let happy = 0, shieldFlash = 0, paused = true;
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  planet.rotation.y += dt * 0.02;
  ship.position.y = 1.2 + Math.sin(t * 1.3) * 0.25; ship.rotation.z = Math.sin(t * 0.9) * 0.06; shield.position.copy(ship.position);
  ship.children.forEach((c) => { if (c.name === 'plume') c.scale.y = 0.85 + Math.random() * 0.3; });
  happy = Math.max(0, happy - dt); tickRobot(robot, t, happy > 0 ? 1 : 0);
  shieldFlash = Math.max(0, shieldFlash - dt * 2); shield.material.opacity = shieldFlash * 0.5;
  for (const a of asteroids) {
    a.rotation.x += a.userData.spin.x * dt; a.rotation.y += a.userData.spin.y * dt;
    if (!paused) a.position.z += a.userData.speed * dt * (panel.open ? 0.35 : 1);
    if (a.position.z > -8) a.position.z = -8; // they stop in front of the shield: no losing
  }
  for (let i = effects.length - 1; i >= 0; i--) if (!effects[i].update(dt)) effects.splice(i, 1);
  post.render(scene, camera);
});

// ---------- HUD ----------
const $ = (id) => document.getElementById(id);
let streak = 0, score = 0;
function hud() {
  const r = rankFor(kadet.xp);
  $('kname').textContent = `${cls.em} ${kadet.name}`; $('rank').textContent = `${r.name} · ${kadet.grade}. kl.`;
  $('xp').firstElementChild.style.width = `${Math.round(r.progress * 100)}%`;
  $('kraft').firstElementChild.style.width = `${Math.min(100, (streak % 5) * 20 || (streak ? 100 : 0))}%`;
  $('streak').textContent = streak ? `· ${streak} i træk` : ''; $('score').textContent = score;
}

// ---------- quiz loop ----------
const panel = createAnswerPanel({ mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
async function loop() {
  for (;;) {
    const p = makeProblem({ grade: kadet.grade, difficulty: settings.difficulty, topic: settings.topic || null, stats: kadet.mathStats });
    const res = await panel.ask(p, { mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
    if (res.cancelled) continue;
    streak = res.ok ? streak + 1 : 0;
    const out = kadetAnswer(kadet, p, res.ok, { streak, xp: res.ok && res.usedHint ? 1 : null });
    if (res.ok) {
      happy = 0.6; const target = nearest(); if (target) { laser(target); destroy(target); score++; }
      if (streak > 0 && streak % 5 === 0) {
        setTimeout(() => { asteroids.slice().forEach((a, i) => setTimeout(() => { if (asteroids.includes(a)) { laser(a); destroy(a, 0xb98cff); score++; hud(); } }, i * 120)); toast('⚡ KRAFTSKUD!', 'var(--kraft)'); }, 300);
      }
      if (out.gained) toast(`+${out.gained} stjernepoint`, 'var(--holo)');
    } else { shieldFlash = 1; sfx('beep'); }
    if (out.rankUp) { sfx('rankup'); toast(`🎖️ Ny rang: ${out.rankUp}!`); }
    if (out.bondUp) toast(`🤖 ${ROBOTS.find((r) => r.id === kadet.robot).name} er nu bånd-level ${out.bondUp}!`, 'var(--good)');
    hud();
  }
}

// ---------- settings & stats ----------
function fillSettings() {
  $('sGrade').innerHTML = GRADES.map((g) => `<option value="${g}" ${g === kadet.grade ? 'selected' : ''}>${g}. klasse</option>`).join('');
  $('sTopic').innerHTML = `<option value="">Blandet (tilpasser sig)</option>` + topicsFor(kadet.grade).map((t) => `<option value="${t.id}" ${t.id === settings.topic ? 'selected' : ''}>${t.name}</option>`).join('');
  $('sDiff').value = settings.difficulty; $('sMode').value = kadet.answerMode === 'type' ? 'type' : 'choose'; $('sMute').value = isMuted() ? '1' : '0';
}
$('sGrade').onchange = (e) => { kadet.grade = +e.target.value; settings.topic = ''; fillSettings(); };
$('bSet').onclick = () => { $('stats').classList.add('hidden'); fillSettings(); $('settings').classList.toggle('hidden'); };
$('sDone').onclick = () => {
  const before = JSON.stringify([kadet.grade, settings.topic, settings.difficulty, kadet.answerMode]);
  settings.topic = $('sTopic').value; settings.difficulty = $('sDiff').value; kadet.difficulty = settings.difficulty;
  kadet.answerMode = $('sMode').value; setMuted($('sMute').value === '1'); saveKadet(kadet);
  $('settings').classList.add('hidden'); hud();
  if (before !== JSON.stringify([kadet.grade, settings.topic, settings.difficulty, kadet.answerMode])) panel.cancel(); // new question with the new settings
};
$('bStats').onclick = () => {
  $('settings').classList.add('hidden');
  const el = $('stats'); if (!el.classList.contains('hidden')) return el.classList.add('hidden');
  const rows = topicsFor(kadet.grade).map(({ id, name }) => { const c = kadet.mathStats.categories[id] || { correct: 0, wrong: 0 }, n = c.correct + c.wrong;
    return `<tr><td>${name}</td><td style="text-align:right">${n ? `${Math.round((c.correct / n) * 100)} %` : '–'}</td><td style="text-align:right;color:var(--muted)">${n}</td></tr>`; }).join('');
  const w = weakSpot(kadet.mathStats, kadet.grade);
  el.innerHTML = `<b>Statistik · ${kadet.grade}. klasse</b>
    <table style="margin-top:8px"><tr><td style="color:var(--muted)">Emne</td><td style="text-align:right;color:var(--muted)">Rigtige</td><td style="text-align:right;color:var(--muted)">Antal</td></tr>${rows}</table>
    <p style="font-size:.9rem">${w ? `Øver mere på: <b style="color:var(--gold)">${w.kind === 'table' ? `${w.table}-tabellen` : topicName(w.id)}</b>` : 'Ingen svage emner endnu.'}</p>
    ${kadet.mathStats.recentErrors.length ? `<b style="font-size:.9rem">Seneste fejl</b><table>${kadet.mathStats.recentErrors.slice(0, 6).map((e) => `<tr><td>${e.q}</td><td style="text-align:right">${e.a}</td></tr>`).join('')}</table>` : ''}
    <button class="btn" style="margin-top:12px;width:100%" onclick="this.parentElement.classList.add('hidden')">Luk</button>`;
  el.classList.remove('hidden');
};

hud();
$('go').onclick = () => { $('start').remove(); paused = false; sfx('beep'); loop(); };

registerPWA('../');
