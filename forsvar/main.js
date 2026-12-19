import { requireWebGL } from '../shared/webgl.js';
if (!requireWebGL('../')) throw new Error('WebGL mangler');
import { registerPWA } from '../shared/pwa.js';
// Galakseforsvaret: a first-person defence game. Defend the Kraftkerne against
// waves of the Nul-Legion. Ammo, new weapons and barricades are made in the
// Fabrikator by solving math problems.
import * as THREE from 'three';
import { buildArena, makeWall, makeTurret, ARENA_R, PORTALS } from './arena.js';
import { WEAPONS, BUILDS, SHOP, ENERGY, ETYPES, ARENAS, waveList } from './data.js';
import { makeEnemy } from '../shared/three/characters.js';
import { makeBurst } from '../shared/three/models.js';
import { loadKadet, newKadet, saveKadet, kadetAnswer } from '../shared/profile.js';
import { makeProblem, topicName } from '../shared/math/index.js';
import { createAnswerPanel, toast } from '../shared/ui/answerPanel.js';
import { createInput, isTouch } from '../shared/input.js';
import { createPost, shockwave } from '../shared/three/fx.js';
import { sfx } from '../shared/ui/sound.js';
import { rnd, pick, fmt } from '../shared/math/num.js';

const $ = (id) => document.getElementById(id);
const kadet = loadKadet() || (() => { const k = newKadet({ name: 'Kadet' }); saveKadet(k); return k; })();
const S = Object.assign({ v: 1, unlocked: 1, stars: {}, owned: ['blaster'], bp: {}, slow: 0.2 }, kadet.games.forsvar || {});
kadet.games.forsvar = S;
const save = () => { kadet.games.forsvar = S; saveKadet(kadet); };

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true });
renderer.setPixelRatio(Math.min(isTouch ? 1.5 : 2, devicePixelRatio));
renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const camera = new THREE.PerspectiveCamera(75, 1, 0.05, 500); camera.rotation.order = 'YXZ';
const post = createPost(renderer, { strength: 0.5, radius: 0.45, threshold: 0.86 });
const input = createInput(renderer.domElement);
const panel = createAnswerPanel({ mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
function resize() { renderer.setSize(innerWidth, innerHeight, false); post.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

// viewmodel (the gun in your hands)
const vm = new THREE.Group(); camera.add(vm); vm.scale.setScalar(0.5);
const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.6), new THREE.MeshStandardMaterial({ color: 0x3a404c, metalness: 0.6, roughness: 0.4 })); vm.add(gunBody);
const gunGlow = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.45), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x5fd4ff, emissiveIntensity: 0.9 })); gunGlow.position.set(0, 0.1, -0.05); vm.add(gunGlow);
const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.35, 8), new THREE.MeshStandardMaterial({ color: 0x22262e })); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.02, -0.45); vm.add(barrel);
const flash = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); flash.position.set(0, 0.02, -0.66); flash.visible = false; vm.add(flash);

// ---------------------------------------------------------------- game state
let A = null, R = null; // arena (3D) and run state
const P = { pos: new THREE.Vector3(), vel: new THREE.Vector3(), yaw: 0, pitch: 0, onGround: true, hp: 100, maxHp: 100, down: 0, weapon: 'blaster', fireCd: 0, kick: 0, hurt: 0, bob: 0 };
let enemies = [], builds = [], fxs = [], grenades = [], placing = null, fabOpen = false, firing = false, timeScale = 1;

function startRun(arenaIdx) {
  const def = ARENAS[arenaIdx];
  A = buildArena(def); A.scene.add(camera);
  enemies = []; builds = []; fxs = []; grenades = [];
  R = { idx: arenaIdx, def, wave: 0, waves: def.waves, state: 'break', breakT: 30, energy: 12, core: 400, coreMax: 400, coreHurt: 0, queue: [], spawnT: 0, ammo: {}, inv: { mur: 1, kanon: 0, medpak: 1 }, kills: 0, streak: 0 };
  for (const w of WEAPONS) R.ammo[w.id] = w.ammo === Infinity ? Infinity : S.owned.includes(w.id) ? w.pack : 0;
  P.pos.set(0, 0, 9); P.yaw = Math.PI; P.pitch = -0.05; P.hp = P.maxHp; P.weapon = 'blaster';
  $('menu').classList.add('hidden'); $('hud').classList.remove('hidden'); $('cross').style.display = 'block'; $('touch').classList.toggle('hidden', !isTouch);
  input.showStick(isTouch); setWeapon('blaster');
  msg(`${def.name}`, `Forsvar Kraftkernen i ${def.waves} bølger. Tryk <b>F</b> for Fabrikatoren${isTouch ? ' (⚡)' : ''} og <b>Enter</b> for at starte.`, 5);
  lockPointer();
}

// ---------------------------------------------------------------- pointer lock & look
const locked = () => document.pointerLockElement === renderer.domElement;
function lockPointer() { if (!isTouch && R && !fabOpen) try { renderer.domElement.requestPointerLock()?.catch?.(() => {}); } catch { /* ignore */ } }
renderer.domElement.addEventListener('mousedown', (e) => {
  if (!R || fabOpen) return;
  if (!locked() && !isTouch) { lockPointer(); return; }
  if (placing) { if (e.button === 0) placeBuild(); if (e.button === 2) placing.rot ^= 1; return; }
  if (e.button === 0) firing = true;
});
addEventListener('mouseup', (e) => { if (e.button === 0) firing = false; });
addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('mousemove', (e) => { if (!R || fabOpen || !locked()) return; P.yaw -= e.movementX * 0.0022; P.pitch = Math.max(-1.45, Math.min(1.45, P.pitch - e.movementY * 0.0022)); });
addEventListener('keydown', (e) => {
  if (!R) return;
  if (e.code === 'KeyF' || (e.code === 'Escape' && fabOpen)) { e.preventDefault(); toggleFab(); return; }
  if (fabOpen || panel.open) return;
  const w = WEAPONS.find((x) => `Digit${x.key}` === e.code); if (w) setWeapon(w.id);
  if (e.code === 'KeyB') togglePlacing();
  if (e.code === 'KeyR' && placing) placing.rot ^= 1;
  if (e.code === 'KeyE' && placing) placeBuild();
  if (e.code === 'KeyQ') useMedpak();
  if (e.code === 'Enter' && R.state === 'break') startWave();
  if (e.code === 'Escape' && placing) togglePlacing();
});
addEventListener('wheel', (e) => { if (!R || fabOpen) return; const own = WEAPONS.filter((w) => S.owned.includes(w.id)); const i = own.findIndex((w) => w.id === P.weapon); setWeapon(own[(i + (e.deltaY > 0 ? 1 : -1) + own.length) % own.length].id); }, { passive: true });
// touch buttons
const tb = (id, down, up) => { const el = $(id); el.addEventListener('touchstart', (e) => { e.preventDefault(); down(); }, { passive: false }); el.addEventListener('touchend', (e) => { e.preventDefault(); up?.(); }, { passive: false }); };
tb('tFire', () => (placing ? placeBuild() : (firing = true)), () => (firing = false));
tb('tJump', () => jump()); tb('tFab', () => toggleFab()); tb('tBuild', () => togglePlacing()); tb('tStart', () => R?.state === 'break' && startWave());
tb('tWpn', () => { const own = WEAPONS.filter((w) => S.owned.includes(w.id)); const i = own.findIndex((w) => w.id === P.weapon); setWeapon(own[(i + 1) % own.length].id); });

// ---------------------------------------------------------------- weapons
function setWeapon(id) {
  if (!S.owned.includes(id)) { toast(`🔒 ${WEAPONS.find((w) => w.id === id).name} skal låses op i Fabrikatoren.`); return; }
  P.weapon = id; const w = WEAPONS.find((x) => x.id === id);
  gunGlow.material.emissive.setHex(w.color); gunBody.scale.set(id === 'spred' ? 1.4 : 1, 1, id === 'ion' ? 1.4 : 1); sfx('tick'); hud();
}
const tmp = new THREE.Vector3(), ray = new THREE.Ray();
function fire() {
  const w = WEAPONS.find((x) => x.id === P.weapon);
  if (P.fireCd > 0) return;
  if (R.ammo[w.id] <= 0) { P.fireCd = 0.4; sfx('beep'); msg('', `Ingen ammunition til ${w.name}. Lav mere i Fabrikatoren (F)!`, 1.6); if (!w.auto) firing = false; return; }
  P.fireCd = w.rate; if (w.ammo !== Infinity) R.ammo[w.id]--; P.kick = 0.06; flash.visible = true; setTimeout(() => (flash.visible = false), 50); sfx('laser');
  if (!w.auto) firing = false;
  const origin = camera.getWorldPosition(new THREE.Vector3()), dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  if (w.grenade) { grenades.push({ pos: origin.clone().addScaledVector(dir, 1), vel: dir.clone().multiplyScalar(22).add(new THREE.Vector3(0, 5, 0)), t: 0, w }); hud(); return; }
  let hitAny = false;
  for (let i = 0; i < w.pellets; i++) {
    const d = dir.clone().add(new THREE.Vector3((Math.random() - 0.5) * w.spread * 2, (Math.random() - 0.5) * w.spread * 2, (Math.random() - 0.5) * w.spread * 2)).normalize();
    ray.set(origin, d);
    const hits = [];
    for (const e of enemies) { if (e.dead) continue; const c = e.M.root.position.clone(); c.y += e.h; const dist = ray.distanceToPoint(c); if (dist < e.r) { const along = c.sub(origin).dot(d); if (along > 0 && along < 140) hits.push({ e, along }); } }
    hits.sort((a, b) => a.along - b.along);
    const targets = w.pierce ? hits : hits.slice(0, 1);
    for (const h of targets) { damage(h.e, w.dmg); hitAny = true; }
    const end = targets.length ? origin.clone().addScaledVector(d, targets[targets.length - 1].along) : origin.clone().addScaledVector(d, 80);
    tracer(vm.localToWorld(new THREE.Vector3(0, 0.02, -0.66)), end, w.color, w.pierce ? 0.09 : 0.035);
  }
  if (hitAny) { $('cross').classList.add('hit'); setTimeout(() => $('cross').classList.remove('hit'), 90); }
  hud();
}
function tracer(from, to, color, w = 0.04) {
  const len = from.distanceTo(to); if (len < 0.1) return;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, len, 5, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.copy(from).lerp(to, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()); A.scene.add(m);
  let t = 0; fxs.push({ update(dt) { t += dt; m.material.opacity = 1 - t / 0.12; if (t > 0.12) { A.scene.remove(m); m.geometry.dispose(); return false; } return true; } });
}
function explode(at, w) {
  fxs.push(makeBurst(A.scene, at, w.color, 40)); fxs.push(shockwave(A.scene, at, w.color, w.radius, 0.5)); sfx('boom');
  for (const e of enemies) if (!e.dead && e.M.root.position.distanceTo(at) < w.radius) damage(e, w.dmg * (1 - e.M.root.position.distanceTo(at) / (w.radius * 1.4)));
}
function damage(e, d) {
  e.hp -= d; e.M.hit();
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; R.kills++; fxs.push(shockwave(A.scene, e.M.root.position.clone().add(new THREE.Vector3(0, 0.3, 0)), e.color, e.boss ? 12 : 3, e.boss ? 0.9 : 0.35)); fxs.push(makeBurst(A.scene, e.M.root.position.clone().add(new THREE.Vector3(0, e.h, 0)), e.color, e.boss ? 60 : 20)); sfx('boom');
    A.scene.remove(e.M.root); R.energy += e.boss ? 20 : 1; hud();
  }
}

// ---------------------------------------------------------------- building
function togglePlacing() {
  if (placing) { A.scene.remove(placing.ghost); placing = null; hud(); return; }
  const type = R.inv.mur > 0 ? 'mur' : R.inv.kanon > 0 ? 'kanon' : null;
  if (!type) { toast('Du har ingen barrikader. Byg dem i Fabrikatoren (F)!'); return; }
  startPlacing(type);
}
function startPlacing(type) {
  if (placing) A.scene.remove(placing.ghost);
  const ghost = type === 'mur' ? makeWall() : makeTurret(); ghost.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.45; } });
  A.scene.add(ghost); placing = { type, ghost, rot: 0 }; msg('', `Placér ${BUILDS.find((b) => b.id === type).name}: ${isTouch ? 'tryk 🔫' : 'klik eller E'}. ${type === 'mur' ? 'R drejer.' : ''} B fortryder.`, 3); hud();
}
function placeBuild() {
  if (!placing) return; const p = placing.ghost.position.clone();
  if (p.length() < 4.5 || p.length() > ARENA_R - 2) { toast('Du kan ikke bygge her.'); return; }
  const def = BUILDS.find((b) => b.id === placing.type), mesh = placing.type === 'mur' ? makeWall() : makeTurret();
  mesh.position.copy(p); mesh.rotation.y = placing.ghost.rotation.y; mesh.traverse((o) => { if (o.isMesh) o.castShadow = true; }); A.scene.add(mesh);
  builds.push({ type: placing.type, def, mesh, hp: def.hp, maxHp: def.hp, cd: 0, pos: p, rotY: mesh.rotation.y });
  R.inv[placing.type]--; sfx('rankup');
  if (R.inv[placing.type] <= 0) { A.scene.remove(placing.ghost); placing = null; } hud();
}
function updatePlacing() {
  if (!placing) return;
  const dir = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), p = P.pos.clone().addScaledVector(dir, 5); p.y = 0;
  placing.ghost.position.copy(p); placing.ghost.rotation.y = P.yaw + (placing.rot ? Math.PI / 2 : 0);
}
function useMedpak() { if (R.inv.medpak > 0 && P.hp < P.maxHp) { R.inv.medpak--; P.hp = Math.min(P.maxHp, P.hp + 60); sfx('hint'); hud(); } }

// ---------------------------------------------------------------- the Fabrikator
let fab = { diff: kadet.difficulty || 'medium', project: null, pending: null, streak: 0 };
function toggleFab() {
  if (!R || R.state === 'won' || R.state === 'lost') return;
  fabOpen = !fabOpen; firing = false; document.body.classList.toggle('fab-open', fabOpen);
  if (fabOpen) { document.exitPointerLock?.(); $('fab').classList.remove('hidden'); drawFab(); fabLoop(); timeScale = R.state === 'wave' ? S.slow : 1; input.enabled = false; }
  else { $('fab').classList.add('hidden'); panel.cancel(); timeScale = 1; input.enabled = true; lockPointer(); }
}
function drawFab() {
  const g = kadet.grade, own = (id) => S.owned.includes(id);
  const weaponItems = WEAPONS.filter((w) => w.id !== 'blaster').map((w) => {
    if (own(w.id)) return `<button class="it" data-buy="ammo:${w.id}" ${R.energy < w.cost ? 'disabled' : ''}><b>${w.name}-ammo</b><small>+${w.pack} skud · ⚡ ${w.cost} · har ${R.ammo[w.id]}</small></button>`;
    const prog = S.bp[w.id] || 0, on = fab.project === w.id;
    return `<button class="it bp ${on ? 'on' : ''}" data-bp="${w.id}"><b>📐 Tegning: ${w.name}</b><small>${on ? 'I gang: ' : ''}${w.steps} opgaver i ${topicName(w.topic(g)).toLowerCase()} · ${prog}/${w.steps}</small><div class="prog"><i style="width:${(prog / w.steps) * 100}%"></i></div></button>`;
  }).join('');
  const buildItems = BUILDS.map((b) => `<button class="it" data-build="${b.id}" ${R.energy < b.cost ? 'disabled' : ''}><b>🧱 ${b.name}</b><small>⚡ ${b.cost} + én byggeopgave · har ${R.inv[b.id]}</small></button>`).join('');
  const shopItems = `<button class="it" data-buy="medpak" ${R.energy < SHOP.medpak.cost ? 'disabled' : ''}><b>🧪 Medpakke</b><small>⚡ ${SHOP.medpak.cost} · har ${R.inv.medpak} (Q bruger)</small></button>
    <button class="it" data-buy="repair" ${R.energy < SHOP.repair.cost || R.core >= R.coreMax ? 'disabled' : ''}><b>🔧 ${SHOP.repair.name}</b><small>⚡ ${SHOP.repair.cost}</small></button>`;
  $('fab').className = 'fab holo';
  $('fab').innerHTML = `<div class="row" style="justify-content:space-between"><h2>⚡ Fabrikatoren · ${R.energy} energi</h2><button class="btn" id="fabClose">Luk (F)</button></div>
    <div class="row diff" style="margin-top:6px"><span class="lbl">Sværhed:</span>${['easy', 'medium', 'hard'].map((d) => `<button class="btn ${fab.diff === d ? 'on' : ''}" data-diff="${d}" style="padding:.35em .8em">${{ easy: 'Let', medium: 'Mellem', hard: 'Svær' }[d]} (+${ENERGY[d]}⚡)</button>`).join('')}
    <span class="lbl">${fab.pending ? `🧱 Byggeopgave til ${BUILDS.find((b) => b.id === fab.pending).name}` : fab.project ? `📐 Regner på tegning: ${WEAPONS.find((w) => w.id === fab.project).name}` : 'Hvert rigtigt svar giver energi'}${R.state === 'wave' ? ' · ⏳ tiden går langsomt' : ''}</span></div>
    <div class="items">${weaponItems}${buildItems}${shopItems}</div>`;
  $('fabClose').onclick = toggleFab;
  $('fab').querySelectorAll('[data-diff]').forEach((b) => (b.onclick = () => { fab.diff = b.dataset.diff; drawFab(); panel.cancel(); }));
  $('fab').querySelectorAll('[data-bp]').forEach((b) => (b.onclick = () => { fab.project = fab.project === b.dataset.bp ? null : b.dataset.bp; fab.pending = null; drawFab(); panel.cancel(); }));
  $('fab').querySelectorAll('[data-build]').forEach((b) => (b.onclick = () => { fab.pending = b.dataset.build; drawFab(); panel.cancel(); }));
  $('fab').querySelectorAll('[data-buy]').forEach((b) => (b.onclick = () => {
    const k = b.dataset.buy;
    if (k.startsWith('ammo:')) { const w = WEAPONS.find((x) => x.id === k.slice(5)); R.energy -= w.cost; R.ammo[w.id] += w.pack; }
    else if (k === 'medpak') { R.energy -= SHOP.medpak.cost; R.inv.medpak++; }
    else if (k === 'repair') { R.energy -= SHOP.repair.cost; R.core = Math.min(R.coreMax, R.core + R.coreMax * 0.25); }
    sfx('rankup'); drawFab(); hud();
  }));
}
/** A building task: barricade area at grade 5+, rows × columns of blocks below. */
function buildProblem(type) {
  const g = kadet.grade;
  if (g >= 5) {
    const l = type === 'mur' ? pick([3, 4, 5, 6]) : pick([2, 3]), h = type === 'mur' ? pick([2, 2.5, 3]) : pick([1.5, 2, 2.5]);
    const a = l * h;
    return { question: `${type === 'mur' ? 'Energimuren' : 'Kanonens skjoldplade'} er ${fmt(l)} m lang og ${fmt(h)} m høj. Hvor mange m² energifelt skal der bruges?`, answer: a, displayAnswer: fmt(a), category: 'Byggeopgave · areal', statCat: 'geometri', topic: 'geometri', kind: 'number', tip: 'Areal = længde × højde.', steps: [`${fmt(l)} × ${fmt(h)} = ${fmt(a)} m²`], allowDecimal: true, allowNegative: false, grade: g, difficulty: 'medium', tol: 1e-6 };
  }
  const r = g === 2 ? pick([2, 5, 10]) : rnd(2, 9), c = g === 2 ? rnd(2, 6) : rnd(3, 9);
  return { question: `${type === 'mur' ? 'Muren' : 'Kanonen'} bygges af ${r} rækker med ${c} energiblokke i hver. Hvor mange blokke skal der bruges?`, answer: r * c, displayAnswer: String(r * c), category: 'Byggeopgave · gange', statCat: 'gange', topic: 'gange', table: r <= 10 ? r : null, kind: 'number', tip: `Gang antal rækker med antal blokke: ${r} × ${c}.`, steps: [`${r} × ${c} = ${r * c}`], allowDecimal: false, allowNegative: false, grade: g, difficulty: 'medium', tol: 1e-6 };
}
let fabRunning = false;
async function fabLoop() {
  if (fabRunning) return; fabRunning = true;
  while (fabOpen) {
    const pending = fab.pending, project = fab.project;
    const p = pending ? buildProblem(pending) : makeProblem({ grade: kadet.grade, difficulty: fab.diff, topic: project ? WEAPONS.find((w) => w.id === project).topic(kadet.grade) : null, stats: kadet.mathStats });
    const res = await panel.ask(p, { mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
    if (res.cancelled) continue;
    fab.streak = res.ok ? fab.streak + 1 : 0;
    const out = kadetAnswer(kadet, p, res.ok, { streak: fab.streak });
    if (out.rankUp) { sfx('rankup'); toast(`🎖️ Ny rang: ${out.rankUp}!`); }
    if (res.ok) {
      const gain = (pending ? 2 : ENERGY[fab.diff]) + (fab.streak >= 6 ? 2 : fab.streak >= 3 ? 1 : 0); R.energy += gain;
      toast(`+${gain} ⚡${fab.streak >= 3 ? ` · ${fab.streak} i træk!` : ''}`, 'var(--gold)');
      if (pending) {
        const b = BUILDS.find((x) => x.id === pending);
        if (R.energy >= b.cost) { R.energy -= b.cost; R.inv[pending]++; toast(`🧱 ${b.name} er bygget! Tryk B for at placere den.`, 'var(--good)'); sfx('rankup'); }
        else toast(`Du mangler ⚡ til ${b.name}.`, 'var(--bad)');
        fab.pending = null;
      } else if (project) {
        S.bp[project] = (S.bp[project] || 0) + 1; const w = WEAPONS.find((x) => x.id === project);
        if (S.bp[project] >= w.steps) { S.owned.push(w.id); R.ammo[w.id] += w.pack; fab.project = null; sfx('rankup'); toast(`🔓 ${w.name} er låst op! Tryk ${w.key} for at bruge den.`, 'var(--good)'); }
        save();
      }
    }
    drawFab(); hud();
  }
  fabRunning = false;
}

// ---------------------------------------------------------------- waves
function startWave() {
  if (R.state !== 'break') return;
  R.wave++; R.state = 'wave'; R.queue = waveList(R.idx + 1, R.wave, R.waves); R.spawnT = 1;
  msg(R.wave === R.waves ? '⚠️ SIDSTE BØLGE' : `Bølge ${R.wave}`, R.wave === R.waves ? `${R.def.boss} kommer!` : `${R.queue.length} fjender`, 2.5); sfx('beep'); hud();
}
function spawn(item) {
  const T = ETYPES[item.type], portal = pick(PORTALS);
  const M = makeEnemy({ shape: T.shape, color: item.boss ? R.def.accent : 0xff3b5c, body: item.boss ? 0x22252e : new THREE.Color(R.def.ground).offsetHSL(0, 0, -0.25).getHex(), scale: item.boss ? 2.4 : T.shape === 'brute' ? 1 : 1.2, boss: !!item.boss });
  M.root.position.copy(portal).add(new THREE.Vector3((Math.random() - 0.5) * 4, 0, (Math.random() - 0.5) * 4)); A.scene.add(M.root);
  const scale = item.boss ? 2.4 : T.shape === 'brute' ? 1 : 1.2;
  enemies.push({ M, T, hp: item.hp * T.hp, maxHp: item.hp * T.hp, boss: !!item.boss, name: item.boss ? R.def.boss : null, r: T.r * scale * 1.2, h: (T.fly ? 1.4 : T.shape === 'brute' ? 1.8 : T.shape === 'crawler' ? 0.8 : 1.2) * scale, atkCd: 1, color: R.def.accent, speed: T.speed * (item.boss ? 0.7 : 1) * (0.9 + Math.random() * 0.2), dmg: T.dmg * (item.boss ? 3 : 1) * (1 + 0.08 * (R.idx)) });
}
function updateEnemies(dt) {
  for (const e of enemies) {
    if (e.dead) continue;
    const p = e.M.root.position, toCore = tmp.set(-p.x, 0, -p.z), dCore = toCore.length(); toCore.normalize();
    let speed = 0;
    e.atkCd -= dt;
    const dPlayer = Math.hypot(P.pos.x - p.x, P.pos.z - p.z);
    let blocker = null;
    if (!e.T.fly) for (const b of builds) { if (Math.hypot(b.pos.x - p.x, b.pos.z - p.z) < (b.type === 'mur' ? 2.6 : 1.8) + e.r * 0.6) { blocker = b; break; } }
    if (dPlayer < 2.2 + e.r * 0.5 && P.down <= 0) { if (e.atkCd <= 0) { e.atkCd = 1.1; hurtPlayer(e.dmg); } }
    else if (blocker) { if (e.atkCd <= 0) { e.atkCd = 1; blocker.hp -= e.dmg * 1.5; if (blocker.hp <= 0) removeBuild(blocker); } }
    else if (dCore < 4 + e.r) { if (e.atkCd <= 0) { e.atkCd = 1.2; R.core -= e.dmg; R.coreHurt = 0.3; sfx('beep'); if (R.core <= 0) return lose(); hud(); } }
    else { speed = e.speed; p.addScaledVector(toCore, speed * dt); }
    // keep enemies apart a little
    for (const o of enemies) if (o !== e && !o.dead) { const dx = p.x - o.M.root.position.x, dz = p.z - o.M.root.position.z, d = Math.hypot(dx, dz), m = (e.r + o.r) * 0.6; if (d < m && d > 0) { p.x += (dx / d) * (m - d) * 0.5; p.z += (dz / d) * (m - d) * 0.5; } }
    p.y = e.T.fly ? 2.5 + Math.sin(performance.now() / 500 + e.r) * 0.3 : A.heightAt(p.x, p.z);
    e.M.root.rotation.y = Math.atan2(toCore.x, toCore.z);
    e.M.animate(dt, speed / 4);
  }
  enemies = enemies.filter((e) => !e.dead);
}
function removeBuild(b) { fxs.push(makeBurst(A.scene, b.pos.clone().add(new THREE.Vector3(0, 1, 0)), 0x5fd4ff, 24)); A.scene.remove(b.mesh); builds.splice(builds.indexOf(b), 1); sfx('boom'); }
function updateBuilds(dt) {
  for (const b of builds) {
    if (b.type === 'mur') { const f = b.mesh.getObjectByName('field'); f.material.opacity = 0.25 + 0.4 * (b.hp / b.maxHp); continue; }
    b.cd -= dt; let best = null, bd = b.def.range;
    for (const e of enemies) { const d = e.M.root.position.distanceTo(b.pos); if (d < bd) { bd = d; best = e; } }
    if (best) { const head = b.mesh.getObjectByName('head'); head.lookAt(best.M.root.position.clone().add(new THREE.Vector3(0, best.h, 0)));
      if (b.cd <= 0) { b.cd = b.def.rate; tracer(b.pos.clone().add(new THREE.Vector3(0, 1.4, 0)), best.M.root.position.clone().add(new THREE.Vector3(0, best.h, 0)), 0x4dff9a, 0.04); damage(best, b.def.dmg); } }
  }
}
function hurtPlayer(d) {
  P.hp -= d; P.hurt = 1; sfx('beep');
  if (P.hp <= 0) { P.hp = 0; P.down = 3; msg('Du blev slået ud!', 'Du er tilbage ved kernen om 3 sekunder …', 3); }
  hud();
}
function lose() {
  R.state = 'lost'; firing = false; document.exitPointerLock?.(); if (fabOpen) toggleFab();
  showScreen(`<div class="box holo"><h2 class="title">Kraftkernen faldt …</h2><p>Nul-Legionen nåede kernen i bølge ${R.wave}. Du kan prøve bølgen igen med de samme barrikader og våben.</p>
    <div class="row" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary" id="retry">Prøv bølge ${R.wave} igen</button><button class="btn" id="toMenu">Vælg en anden planet</button></div></div>`);
  $('retry').onclick = () => { enemies.forEach((e) => A.scene.remove(e.M.root)); enemies = []; R.core = R.coreMax; R.wave--; R.state = 'break'; R.breakT = 20; P.hp = P.maxHp; P.pos.set(0, 0, 9); $('menu').classList.add('hidden'); lockPointer(); hud(); };
  $('toMenu').onclick = menu;
}
function win() {
  R.state = 'won'; firing = false; document.exitPointerLock?.(); if (fabOpen) toggleFab();
  const pct = R.core / R.coreMax, stars = pct >= 0.9 ? 3 : pct >= 0.5 ? 2 : 1;
  S.stars[R.def.id] = Math.max(S.stars[R.def.id] || 0, stars); S.unlocked = Math.max(S.unlocked, Math.min(ARENAS.length, R.idx + 2)); save();
  sfx('rankup');
  showScreen(`<div class="box holo"><h2 class="title">${R.def.name} er reddet!</h2><p style="font-size:2rem;margin:6px 0">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</p>
    <p>Du besejrede ${R.kills} fjender og holdt Kraftkernen på ${Math.round(pct * 100)} %.${R.idx + 1 < ARENAS.length ? ` <b>${ARENAS[R.idx + 1].name}</b> er låst op!` : ' Du har forsvaret hele galaksen!'}</p>
    <button class="btn primary" id="toMenu">Videre</button></div>`);
  $('toMenu').onclick = menu;
}

// ---------------------------------------------------------------- player
function jump() { if (P.onGround && R && !fabOpen) { P.vel.y = 7.5; P.onGround = false; } }
function updatePlayer(dt) {
  input.update();
  if (!locked()) { P.yaw -= input.look.dx * 0.005; P.pitch = Math.max(-1.45, Math.min(1.45, P.pitch - input.look.dy * 0.005)); }
  if (P.down > 0) { P.down -= dt; if (P.down <= 0) { P.hp = P.maxHp; P.pos.set(0, 0, 9); hud(); } }
  const mx = input.move.x, mz = input.move.y, sp = (input.down('ShiftLeft') ? 9 : 6) * (P.down > 0 ? 0 : 1);
  const sn = Math.sin(P.yaw), cs = Math.cos(P.yaw), tx = (-sn * mz + cs * mx) * sp, tz = (-cs * mz - sn * mx) * sp;
  P.vel.x += (tx - P.vel.x) * Math.min(1, dt * 12); P.vel.z += (tz - P.vel.z) * Math.min(1, dt * 12);
  if (input.pressed('Space')) jump();
  P.vel.y -= 20 * dt; P.pos.addScaledVector(P.vel, dt);
  // collisions: core, terminal, buildings, edge
  const push = (x, z, r) => { const dx = P.pos.x - x, dz = P.pos.z - z, d = Math.hypot(dx, dz); if (d < r && d > 0) { P.pos.x = x + (dx / d) * r; P.pos.z = z + (dz / d) * r; } };
  push(0, 0, 3.5); push(A.fab.position.x, A.fab.position.z, 1.8);
  for (const b of builds) push(b.pos.x, b.pos.z, b.type === 'mur' ? 1.6 : 1.4);
  const r = Math.hypot(P.pos.x, P.pos.z); if (r > ARENA_R) { P.pos.x *= ARENA_R / r; P.pos.z *= ARENA_R / r; }
  const gh = Math.hypot(P.pos.x, P.pos.z) < 14.5 ? 0.3 : A.heightAt(P.pos.x, P.pos.z);
  if (P.pos.y <= gh) { P.pos.y = gh; P.vel.y = 0; P.onGround = true; }
  const moving = Math.hypot(P.vel.x, P.vel.z); if (P.onGround && moving > 0.5) P.bob += dt * moving * 1.6;
  camera.position.set(P.pos.x, P.pos.y + 1.65 + Math.sin(P.bob * 2) * 0.04, P.pos.z);
  P.kick *= Math.exp(-dt * 12); camera.rotation.set(P.pitch + P.kick, P.yaw, 0);
  vm.position.set(0.24 + Math.cos(P.bob) * 0.008, -0.21 + Math.abs(Math.sin(P.bob)) * 0.008, -0.72 + P.kick * 0.6);
  P.fireCd -= dt; if (firing && P.down <= 0 && !placing) fire();
  P.hurt = Math.max(0, P.hurt - dt * 2); $('hurt').style.opacity = P.hurt;
  A.sun.position.set(P.pos.x + 30, 60, P.pos.z + 20); A.sun.target.position.copy(P.pos);
}

// ---------------------------------------------------------------- HUD
let msgT = 0;
function msg(title, sub = '', secs = 2) { $('hMsg').innerHTML = `${title}${sub ? `<small>${sub}</small>` : ''}`; msgT = secs; }
function hud() {
  if (!R) return;
  const w = WEAPONS.find((x) => x.id === P.weapon), boss = enemies.find((e) => e.boss);
  $('hWave').innerHTML = `<b>${R.def.name}</b><div class="lbl">BØLGE ${R.wave}/${R.waves} · ${R.state === 'wave' ? `${enemies.length + R.queue.length} fjender` : R.state === 'break' ? `pause ${Math.ceil(R.breakT)} s · Enter starter` : ''}</div>`;
  $('hCore').style.width = `${Math.max(0, (R.core / R.coreMax) * 100)}%`;
  $('hBoss').innerHTML = boss ? `👑 ${boss.name}: ${Math.ceil((boss.hp / boss.maxHp) * 100)} %` : '';
  $('hEnergy').innerHTML = `⚡ ${R.energy}<div class="lbl">${isTouch ? '⚡-knappen' : 'F'}: Fabrikator</div>`;
  $('hHpN').textContent = `${Math.ceil(P.hp)}/${P.maxHp}`; $('hHp').style.width = `${(P.hp / P.maxHp) * 100}%`;
  $('hInv').textContent = `🧱 ${R.inv.mur} mur · 🔫 ${R.inv.kanon} kanon · 🧪 ${R.inv.medpak}`;
  $('hWpn').innerHTML = `<b style="color:#${w.color.toString(16).padStart(6, '0')}">${w.name}</b><div style="font-size:1.4rem;font-weight:900">${R.ammo[w.id] === Infinity ? '∞' : R.ammo[w.id]}</div>
    <div class="lbl">${WEAPONS.map((x) => (S.owned.includes(x.id) ? `${x.key}` : '🔒')).join(' · ')}</div>`;
}

// ---------------------------------------------------------------- menu
function showScreen(html) { $('menu').innerHTML = html; $('menu').classList.remove('hidden'); }
function menu() {
  if (A) { A.scene.remove(camera); A = null; } R = null; placing = null; fabOpen = false; document.body.classList.remove('fab-open'); $('fab').classList.add('hidden'); panel.cancel();
  $('hud').classList.add('hidden'); $('cross').style.display = 'none'; $('touch').classList.add('hidden'); input.showStick(false);
  showScreen(`<div class="box holo"><div class="title" style="font-size:2rem">Galakseforsvaret</div>
    <p>Nul-Legionen angriber Kraftkernerne! Forsvar basen med din blaster. Al ammunition, nye våben og barrikader laves i <b>Fabrikatoren</b>, og den kører på energi fra dine regnestykker.</p>
    <p style="color:var(--muted);font-size:.9rem">${isTouch ? 'Venstre: gå · træk til højre: kig · 🔫 skyd · ⚡ Fabrikator · 🧱 byg' : 'WASD: gå · mus: sigt · klik: skyd · Mellemrum: hop · 1–5: våben · F: Fabrikator · B: byg · Q: medpakke · Enter: start bølge'}</p>
    <div class="arenas">${ARENAS.map((a, i) => `<button class="arena ${i < S.unlocked ? '' : 'locked'}" data-a="${i}" ${i < S.unlocked ? '' : 'disabled'}><b>${a.num}. ${a.name}</b><small>${i < S.unlocked ? `${'⭐'.repeat(S.stars[a.id] || 0)}${'☆'.repeat(3 - (S.stars[a.id] || 0))}` : '🔒 Låst'}</small></button>`).join('')}</div>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn" href="../" style="text-decoration:none">🏠 Til start</a>
    <span class="chip">Våben låst op: ${S.owned.length}/${WEAPONS.length}</span><span class="chip">${kadet.name} · ${kadet.grade}. klasse</span></div></div>`);
  $('menu').querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => startRun(+b.dataset.a)));
}

// ---------------------------------------------------------------- loop
const clock = new THREE.Clock(); let hudT = 0;
renderer.setAnimationLoop(() => {
  const realDt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
  if (!R || !A) { input.endFrame(); return; }
  const dt = realDt * timeScale;
  if (R.state === 'break') { R.breakT -= realDt * (fabOpen ? 0 : 1); if (R.breakT <= 0) startWave(); }
  if (R.state === 'wave') {
    R.spawnT -= dt; if (R.queue.length && R.spawnT <= 0) { spawn(R.queue.shift()); R.spawnT = R.queue.length > 8 ? 0.7 : 1.1; }
    if (!R.queue.length && !enemies.length) {
      const bonus = 4 + R.wave; R.energy += bonus;
      if (R.wave >= R.waves) win(); else { R.state = 'break'; R.breakT = 25; msg(`Bølge ${R.wave} klaret!`, `+${bonus} ⚡ · Gå i Fabrikatoren eller tryk Enter for næste bølge`, 3); sfx('rankup'); }
    }
  }
  if (!fabOpen) updatePlayer(realDt); else camera.rotation.set(P.pitch, P.yaw, 0);
  if (R.state === 'wave' || R.state === 'break') { updateEnemies(dt); updateBuilds(dt); }
  for (let i = grenades.length - 1; i >= 0; i--) { const g = grenades[i]; g.vel.y -= 20 * dt; g.pos.addScaledVector(g.vel, dt); g.t += dt; if (!g.m) { g.m = new THREE.Mesh(new THREE.SphereGeometry(0.2), new THREE.MeshBasicMaterial({ color: g.w.color })); A.scene.add(g.m); } g.m.position.copy(g.pos); if (g.pos.y <= A.heightAt(g.pos.x, g.pos.z) + 0.2 || g.t > 3) { A.scene.remove(g.m); explode(g.pos, g.w); grenades.splice(i, 1); } }
  updatePlacing();
  for (let i = fxs.length - 1; i >= 0; i--) if (!fxs[i].update(realDt)) fxs.splice(i, 1);
  R.coreHurt = Math.max(0, R.coreHurt - realDt); A.animate(t, R.coreHurt, P.pos);
  msgT -= realDt; $('hMsg').style.opacity = msgT > 0 ? Math.min(1, msgT) : 0;
  hudT -= realDt; if (hudT <= 0) { hudT = 0.25; hud(); }
  post.render(A.scene, camera);
  input.endFrame();
});
menu();
window.__fs = { get R() { return R; }, S, P, kadet, startRun, startWave, toggleFab, get enemies() { return enemies; } };

registerPWA('../');
