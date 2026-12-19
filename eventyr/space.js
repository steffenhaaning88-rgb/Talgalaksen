// Space mode: fly the ship between the ten planets, jump through hyperspace,
// meet Nul-Legion fighters and land on unlocked planets.
import * as THREE from 'three';
import { makeShip, makePlanet, makeStarfield, makeAsteroid, makeBurst } from '../shared/three/models.js';
import { PLANETS, CLASSES, SECTORS, kadetColor } from '../shared/theme.js';
import { makeProblem } from '../shared/math/index.js';
import { kadetAnswer } from '../shared/profile.js';
import { toast } from '../shared/ui/answerPanel.js';
import { sfx } from '../shared/ui/sound.js';

const PR = 24; // planet radius
/** Position of planet number i (0-based over all 30) inside its own star system. */
export const planetPos = (i) => { const j = i % 10, a = j * 1.05 + 0.4 + Math.floor(i / 10) * 0.5, r = 140 + j * 95; return new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r); };

export function createSpace({ renderer, input, kadet, G, panel, onLand, onHud, onPrompt, onMap, stats }) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x03040a);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.5, 6000);
  scene.add(new THREE.AmbientLight(0x6070a0, 0.6));
  const sunLight = new THREE.PointLight(0xfff0d0, 3, 0, 0); scene.add(sunLight);
  const star = new THREE.Mesh(new THREE.SphereGeometry(45, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); scene.add(star);
  const corona = new THREE.Mesh(new THREE.SphereGeometry(70, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffb340, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(corona);
  let sector = 1;
  const stars = makeStarfield(5000, 3000); scene.add(stars);

  const planets = PLANETS.map((def, i) => {
    const g = makePlanet(def, PR, 4); g.position.copy(planetPos(i)); scene.add(g);
    const orbit = new THREE.Mesh(new THREE.RingGeometry(planetPos(i).length() - 0.4, planetPos(i).length() + 0.4, 160), new THREE.MeshBasicMaterial({ color: 0x5fd4ff, transparent: true, opacity: 0.12, side: THREE.DoubleSide }));
    orbit.rotation.x = -Math.PI / 2; scene.add(orbit);
    const label = document.createElement('div'); label.className = 'plabel'; document.body.appendChild(label);
    return { def, g, label, orbit };
  });
  // an asteroid belt between planet 5 and 6
  const belt = new THREE.Group(); scene.add(belt); const rocks = [];
  for (let i = 0; i < 260; i++) { const a = Math.random() * Math.PI * 2, r = 600 + (Math.random() - 0.5) * 50, m = makeAsteroid(2 + Math.random() * 5); m.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 16, Math.sin(a) * r); belt.add(m); rocks.push(m); }
  // Tal-malm: glowing asteroids in the belt that can be mined by solving a problem
  const oreMat = new THREE.MeshStandardMaterial({ color: 0x3a2a4a, emissive: 0xb98cff, emissiveIntensity: 1.2, flatShading: true });
  const ores = [];
  function placeOre() {
    ores.forEach((o) => { belt.remove(o); rocks.splice(rocks.indexOf(o), 1); }); ores.length = 0;
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + Math.random() * 0.1, r = 600 + (Math.random() - 0.5) * 40, m = makeAsteroid(3 + Math.random() * 2); m.material = oreMat; m.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 10, Math.sin(a) * r); m.userData.ore = true; belt.add(m); ores.push(m); rocks.push(m); }
  }
  placeOre();
  function setSector(n) {
    if (n === sector && planets.every((p) => p.g.visible === (p.def.sector === n))) return;
    sector = n; const S = SECTORS[n - 1];
    star.material.color.setHex(S.sun); corona.material.color.setHex(S.corona); sunLight.color.setHex(S.sun);
    for (const p of planets) { const on = p.def.sector === n; p.g.visible = on; p.orbit.visible = on; if (!on) p.label.style.display = 'none'; }
    placeOre(); enemies.splice(0).forEach((e) => scene.remove(e.m)); enemyTimer = 40;
  }

  const cls = CLASSES[kadet.cls];
  const ship = makeShip({ color: kadetColor(kadet) }); scene.add(ship);
  const shipState = { yaw: 0, speed: 0, vel: new THREE.Vector3(), bank: 0 };
  const style = document.createElement('style');
  style.textContent = `.plabel{position:fixed;transform:translate(-50%,-100%);color:#e8f3ff;font-weight:800;text-shadow:0 2px 6px #000;pointer-events:none;z-index:5;white-space:nowrap;font-size:.95rem;text-align:center}.plabel small{display:block;font-weight:400;color:#8fa6c4}`;
  document.head.appendChild(style);

  const enemies = []; let enemyTimer = 40, busy = false, active = false, warp = 0;

  function placeNear(id) {
    const i = PLANETS.findIndex((p) => p.id === id), p = planetPos(Math.max(0, i)); setSector(PLANETS[Math.max(0, i)].sector);
    const out = p.clone().setLength(p.length() - PR - 36); ship.position.copy(out);
    shipState.yaw = Math.atan2(p.x - out.x, p.z - out.z) + Math.PI; shipState.speed = 0;
  }

  function nearPlanet() {
    let best = null; for (const p of planets) { if (p.def.sector !== sector) continue; const d = p.g.position.distanceTo(ship.position) - PR; if (d < 45 && (!best || d < best.d)) best = { p, d }; } return best?.p || null;
  }

  async function dogfight() {
    busy = true; input.enabled = false; shipState.speed = 0;
    toast('🚨 Nul-jagere angriber!', 'var(--bad)');
    for (const e of enemies) e.attacking = true;
    while (enemies.length && G.hp > 0) {
      const p = makeProblem({ grade: kadet.grade, difficulty: kadet.difficulty || 'medium', stats: kadet.mathStats });
      const res = await panel.ask(p, { mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
      if (res.cancelled) continue;
      kadetAnswer(kadet, p, res.ok);
      if (res.ok) {
        for (let k = 0; k < (G.ship.includes('laser2') ? 2 : 1) && enemies.length; k++) { const e = enemies.shift(); laser(e.m.position); fxs.push(makeBurst(scene, e.m.position, 0xff3b5c, 30)); scene.remove(e.m); sfx('boom'); G.credits += 8 + 3 * G.level; G.xp += 10 + 2 * G.level; }
      } else { const red = G.ship.includes('skjold2') ? 0.25 : G.ship.includes('skjold1') ? 0.6 : 1; G.hp = Math.max(1, G.hp - Math.round(stats().maxHp * 0.08 * red)); sfx('beep'); flash = 1; }
      onHud();
    }
    toast('✨ Jagerne er skudt ned! Du fik credits og XP.', 'var(--good)');
    busy = false; input.enabled = true; enemyTimer = 50 + Math.random() * 40; onHud();
  }
  const fxs = []; let flash = 0;
  function laser(to) {
    sfx('laser');
    for (const gun of ship.userData.guns) {
      const from = ship.localToWorld(gun.clone()), len = from.distanceTo(to);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, len, 6, 1, true), new THREE.MeshBasicMaterial({ color: kadetColor(kadet), transparent: true, blending: THREE.AdditiveBlending }));
      beam.position.copy(from).lerp(to, 0.5); beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()); scene.add(beam);
      let t = 0; fxs.push({ update(dt) { t += dt; beam.material.opacity = 1 - t / 0.25; if (t > 0.25) { scene.remove(beam); return false; } return true; } });
    }
  }

  /** Hyperspace: pick an unlocked planet, solve one problem to compute the jump. */
  async function hyperspace(id) {
    if (busy) return;
    const def = PLANETS.find((p) => p.id === id);
    if (def.sector === 3 && !G.ship.includes('warp2')) { toast('🔒 Du skal bruge Warp-motor II for at nå Kejserens Rige. Den bygges i værkstedet (Købmand Mønt → Rumskib).', 'var(--bad)'); return; }
    busy = true; input.enabled = false;
    for (;;) {
      const p = makeProblem({ grade: kadet.grade, difficulty: 'easy', stats: kadet.mathStats });
      toast(`🌀 Beregn hyperspringet til ${def.name}!`, 'var(--holo)');
      const res = await panel.ask(p, { mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
      if (res.cancelled) continue;
      kadetAnswer(kadet, p, res.ok);
      if (res.ok) break;
      toast('Beregningen var forkert. Prøv en ny!', 'var(--bad)');
    }
    sfx('rankup'); warp = 1.2;
    await new Promise((r) => setTimeout(r, 900));
    placeNear(id); G.at = { mode: 'space', planet: id };
    busy = false; input.enabled = true;
  }

  const tmp = new THREE.Vector3(), camTarget = new THREE.Vector3();
  function update(dt, t) {
    if (!active) return;
    input.update();
    if (!busy) {
      shipState.yaw -= (input.move.x * 1.6 + input.look.dx * 0.004) * dt * (input.look.dx ? 60 : 1);
      const thrust = input.move.y > 0 ? 1 : input.move.y < 0 ? -0.6 : 0, boost = input.down('ShiftLeft') || input.down('Space') ? 2.2 : 1;
      shipState.speed += (thrust * 60 * boost - shipState.speed * 0.9) * dt;
      shipState.speed = Math.max(-15, Math.min(120 * boost, shipState.speed));
    } else shipState.speed *= 0.9;
    shipState.bank += ((-input.move.x * 0.6) - shipState.bank) * dt * 4;
    const fwd = tmp.set(-Math.sin(shipState.yaw), 0, -Math.cos(shipState.yaw));
    ship.position.addScaledVector(fwd, shipState.speed * dt);
    // keep away from planets and the sun
    for (const p of planets) { const d = ship.position.distanceTo(p.g.position); if (d < PR + 6) ship.position.sub(p.g.position).setLength(PR + 6).add(p.g.position); }
    if (ship.position.length() < 90) ship.position.setLength(90);
    if (ship.position.length() > 1300) ship.position.setLength(1300);
    for (const r of rocks) { if (r.position.distanceTo(ship.position) < 7) { ship.position.sub(r.position).setLength(7).add(r.position); shipState.speed *= 0.5; } }
    ship.rotation.set(0, shipState.yaw, shipState.bank);
    ship.position.y = Math.sin(t * 1.2) * 0.3;
    ship.children.forEach((c) => { if (c.name === 'plume') c.scale.y = 0.4 + Math.abs(shipState.speed) / 60 + Math.random() * 0.2; });
    // camera behind the ship
    camTarget.copy(ship.position).addScaledVector(fwd, -16 - shipState.speed * 0.05).add(new THREE.Vector3(0, 6, 0));
    camera.position.lerp(camTarget, 1 - Math.exp(-dt * 5)); camera.lookAt(ship.position.x + fwd.x * 20, 1, ship.position.z + fwd.z * 20);
    if (warp > 0) { warp = Math.max(0, warp - dt); camera.fov = 62 + Math.sin((warp / 1.2) * Math.PI) * 50; camera.updateProjectionMatrix(); stars.scale.z = 1 + warp * 3; } else stars.scale.z = 1;
    planets.forEach((p, i) => { p.g.rotation.y += dt * 0.03 * (1 + i * 0.1); });
    star.scale.setScalar(1 + Math.sin(t * 2) * 0.01); belt.rotation.y += dt * 0.004;
    // enemies
    if (!busy && !nearPlanet()) { enemyTimer -= dt; if (enemyTimer <= 0 && G.unlocked.length > 1) spawnEnemies(); }
    for (const e of enemies) {
      const to = ship.position.clone().sub(e.m.position), d = to.length();
      if (!e.attacking) { e.m.position.addScaledVector(to.normalize(), Math.min(70, d) * dt * 0.9); e.m.lookAt(ship.position); e.m.rotateY(Math.PI); }
      else { e.m.position.add(new THREE.Vector3(Math.sin(t * 2 + e.o) * 0.3, Math.cos(t * 3 + e.o) * 0.1, 0)); e.m.lookAt(ship.position); e.m.rotateY(Math.PI); }
    }
    if (!busy && enemies.length && enemies.some((e) => e.m.position.distanceTo(ship.position) < 40)) dogfight();
    for (let i = fxs.length - 1; i >= 0; i--) if (!fxs[i].update(dt)) fxs.splice(i, 1);
    // labels
    const w = innerWidth, h = innerHeight;
    for (const p of planets) {
      if (p.def.sector !== sector) continue;
      const dist = p.g.position.distanceTo(ship.position), v = p.g.position.clone().add(new THREE.Vector3(0, PR + 6, 0)).project(camera);
      const blocked = planets.some((o) => o !== p && o.def.sector === sector && o.g.position.distanceTo(ship.position) < dist && new THREE.Ray(camera.position, p.g.position.clone().sub(camera.position).normalize()).distanceToPoint(o.g.position) < PR + 4);
      const on = v.z < 1 && Math.abs(v.x) < 1.2 && Math.abs(v.y) < 1.2 && !blocked && dist < 900;
      p.label.style.display = on ? '' : 'none';
      if (on) { const open = G.unlocked.includes(p.def.id), done = G.crystals.includes(p.def.id); p.label.style.left = `${(v.x * 0.5 + 0.5) * w}px`; p.label.style.top = `${(-v.y * 0.5 + 0.5) * h}px`;
        p.label.innerHTML = `${open ? '' : '🔒 '}${p.def.num}. ${p.def.name}${done ? ' 💎' : ''}<small>${open ? p.def.sub : 'Låst'}</small>`; p.label.style.opacity = open ? 1 : 0.55; }
    }
    // landing prompt
    const no = !busy && !nearPlanet() ? nearOre() : null;
    if (no) { onPrompt({ text: '⛏️ Mine Tal-malm', act: () => mine(no) }); if (input.pressed('KeyE')) mine(no); }
    const np = nearPlanet(); if (!no) onPrompt(np && !busy ? (G.unlocked.includes(np.def.id) ? { text: `Land på ${np.def.name}`, act: () => land(np.def.id) } : { text: `${np.def.name} er låst. Find krystallen på planet ${np.def.num - 1} først.` }) : null);
    if (np && !busy && G.unlocked.includes(np.def.id) && input.pressed('KeyE')) land(np.def.id);
    if (!busy && input.pressed('KeyH')) onMap();
    flash = Math.max(0, flash - dt * 2);
  }
  function nearOre() { let best = null, bd = 16; for (const o of ores) { if (!o.userData.ore) continue; const w = o.getWorldPosition(new THREE.Vector3()), d = w.distanceTo(ship.position) - 4; if (d < bd) { bd = d; best = o; } } return best; }
  async function mine(o) {
    if (busy) return; busy = true; input.enabled = false; shipState.speed = 0;
    const p = makeProblem({ grade: kadet.grade, difficulty: kadet.difficulty || 'medium', stats: kadet.mathStats });
    toast('⛏️ Beregn boringen for at udvinde Tal-malm!', 'var(--kraft)');
    const res = await panel.ask(p, { mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
    if (!res.cancelled) {
      kadetAnswer(kadet, p, res.ok);
      if (res.ok) { const n = (G.ship.includes('scanner') ? 2 : 1) * (1 + (Math.random() < 0.3 ? 1 : 0)); G.ore += n; o.userData.ore = false; o.material = new THREE.MeshStandardMaterial({ color: 0x6a5a4a, flatShading: true }); fxs.push(makeBurst(scene, o.getWorldPosition(new THREE.Vector3()), 0xb98cff, 24)); sfx('rankup'); toast(`⛏️ +${n} Tal-malm (har ${G.ore})`, 'var(--kraft)'); }
      else toast('Boringen ramte ved siden af. Prøv igen!', 'var(--bad)');
    }
    busy = false; input.enabled = true; onHud();
  }
  function spawnEnemies() {
    const n = Math.min(5, 2 + Math.floor(G.unlocked.length / 6) + (sector - 1));
    for (let i = 0; i < n; i++) {
      const m = makeShip({ color: 0xff3b5c, hull: 0x2a2d36 }); m.scale.setScalar(0.8);
      const a = shipState.yaw + (Math.random() - 0.5) * 1.5; m.position.copy(ship.position).add(new THREE.Vector3(-Math.sin(a) * 260, 0, -Math.cos(a) * 260)); scene.add(m);
      enemies.push({ m, o: Math.random() * 10, attacking: false });
    }
    enemyTimer = 1e9; sfx('beep');
  }
  function land(id) { if (busy) return; busy = true; sfx('beep'); warp = 0.6; setTimeout(() => { busy = false; onLand(id); }, 500); }

  return {
    scene, camera, update, hyperspace,
    get sector() { return sector; },
    enter(id) { active = true; placeNear(id); planets.forEach((p) => (p.label.style.display = p.def.sector === sector ? '' : 'none')); camera.position.copy(ship.position).add(new THREE.Vector3(0, 40, 60)); input.showStick(true); },
    exit() { active = false; planets.forEach((p) => (p.label.style.display = 'none')); enemies.splice(0).forEach((e) => scene.remove(e.m)); enemyTimer = 40; },
    get busy() { return busy; },
    resize(a) { camera.aspect = a; camera.updateProjectionMatrix(); },
  };
}
