// Planet mode: walk around a planet, fight the Nul-Legion, open chests,
// crack the code gate and beat the boss to win the planet's Tal-Krystal.
import * as THREE from 'three';
import { buildWorld, LAYOUT, R, makeGenerator } from './world.js';
import { enemiesFor, bossFor, eliteOf, planetById, STORY_LINES } from './data.js';
import { runBattle } from './battle.js';
import { makeKadet, makeEnemy } from '../shared/three/characters.js';
import { makeRobot, tickRobot, makeBurst } from '../shared/three/models.js';
import { shockwave } from '../shared/three/fx.js';
import { CLASSES, ROBOTS, PLANETS, kadetColor } from '../shared/theme.js';
import { makeProblem } from '../shared/math/index.js';
import { kadetAnswer } from '../shared/profile.js';
import { toast } from '../shared/ui/answerPanel.js';
import { sfx } from '../shared/ui/sound.js';

export function createPlanet(ctx) {
  const { input, kadet, G, panel, stats } = ctx;
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
  let W = null, def = null, hero = null, robot = null, foes = [], chests = [], boss = null, scout = null, active = false, busy = false, gens = [];
  const heroPos = new THREE.Vector3(), cam = { yaw: Math.PI, pitch: 0.42, dist: 11 }, fxs = [];
  let heroYaw = Math.PI, respawnTimers = [], battleCam = null, redFlash = 0;
  const PS = () => { const s = G.planets[def.id] || (G.planets[def.id] = { gate: false, chests: [], quest: 0, qn: 0, boss: false }); s.gens = s.gens || []; return s; };
  const gensLeft = () => (def.sector >= 2 ? gens.filter((g) => !g.off).length : 0);

  // ------------------------------------------------------------------ setup
  function enter(id) {
    def = planetById(id); W = buildWorld(def); busy = false; active = true;
    const cls = CLASSES[kadet.cls];
    hero = makeKadet({ cls: kadet.cls, color: kadetColor(kadet), tier: G.armor }); W.scene.add(hero.root);
    robot = makeRobot(ROBOTS.find((r) => r.id === kadet.robot) || ROBOTS[0]); robot.scale.setScalar(0.8); W.scene.add(robot);
    heroPos.set(LAYOUT.pad.x - 4, 0, LAYOUT.pad.z - 12); heroYaw = Math.PI; cam.yaw = 0;
    if (G.hp == null) G.hp = stats().maxHp;
    // scout NPC in the camp
    scout = makeKadet({ cls: 'pilot', color: 0xffcf4a, tier: 1, skin: 0xc68c5a }); scout.root.position.set(LAYOUT.camp.x + 2, W.heightAt(LAYOUT.camp.x + 2, LAYOUT.camp.z + 6), LAYOUT.camp.z + 6); scout.root.rotation.y = Math.PI * 0.8; W.scene.add(scout.root);
    const mark = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshBasicMaterial({ color: 0xffcf4a })); mark.position.y = 3; mark.name = 'mark'; scout.root.add(mark);
    // enemies
    foes = []; for (let i = 0; i < 9; i++) spawnFoe();
    // chests
    chests = []; const rng = W.rng;
    for (let i = 0; i < 3; i++) {
      let x, z, n = 0; do { x = (rng() * 2 - 1) * (R - 15); z = LAYOUT.gateZ + 10 + rng() * (LAYOUT.pad.z - LAYOUT.gateZ - 30); n++; } while ((Math.hypot(x - LAYOUT.camp.x, z - LAYOUT.camp.z) < 25 || Math.abs(x) < 10 || W.blockers.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + 2)) && n < 200);
      const c = makeChest(def.accent); c.position.set(x, W.heightAt(x, z), z); W.scene.add(c);
      chests.push({ m: c, i, open: PS().chests.includes(i) }); if (PS().chests.includes(i)) c.getObjectByName('lid').rotation.x = -1.6;
    }
    if (PS().gate) W.field.visible = false;
    // sector 2 and 3: three generators power the energy gate and must be shut down first
    gens = [];
    if (def.sector >= 2) for (let i = 0; i < 3; i++) {
      const a = -Math.PI / 2 + (i - 1) * 1.15, rr = 55 + i * 6; let x = Math.cos(a + Math.PI) * rr * 0.9 * (i === 1 ? 0 : 1) + (i === 1 ? 0 : 0), z = 0;
      x = [-62, 0, 62][i]; z = [5, 28, -22][i];
      const m = makeGenerator(def.accent); m.position.set(x, W.heightAt(x, z), z); W.scene.add(m);
      const off = PS().gens.includes(i); gens.push({ m, i, off }); if (off) setGenOff(gens[i]);
      W.blockers.push({ x, z, r: 1.8 });
    }
    if (!PS().boss) {
      const b = bossFor(def), m = makeEnemy({ shape: b.shape, color: b.color, body: b.body, scale: 2.4, boss: true });
      m.root.position.set(LAYOUT.arena.x, W.heightAt(LAYOUT.arena.x, LAYOUT.arena.z), LAYOUT.arena.z); W.scene.add(m.root); boss = { d: b, M: m };
    } else { boss = null; W.crystal.visible = false; }
    ctx.onHud(); input.showStick(true);
    setTimeout(() => toast(`🪐 ${def.name}: ${STORY_LINES.arrive[def.id]}`, 'var(--holo)'), 300);
  }
  function exit() { faded.clear(); active = false; foes = []; chests = []; respawnTimers = []; W = null; }

  function spawnFoe() {
    const types = enemiesFor(def), rng = Math.random;
    let x, z, n = 0;
    do { x = (rng() * 2 - 1) * (R - 12); z = LAYOUT.gateZ + 8 + rng() * (LAYOUT.pad.z - LAYOUT.gateZ - 26); n++; }
    while ((Math.hypot(x - LAYOUT.camp.x, z - LAYOUT.camp.z) < 30 || Math.hypot(x - heroPos.x, z - heroPos.z) < 25 || W.blockers.some((b) => Math.hypot(b.x - x, b.z - z) < b.r + 1.5)) && n < 300);
    let d = types[Math.floor(rng() * 3)]; if (def.sector === 3 && rng() < 0.25) d = eliteOf(d);
    const M = makeEnemy({ shape: d.shape, color: d.color, body: d.body, scale: (d.shape === 'brute' ? 1 : 1.25) * (d.elite ? 1.2 : 1), boss: !!d.elite });
    M.root.position.set(x, W.heightAt(x, z), z); W.scene.add(M.root);
    foes.push({ d, M, home: new THREE.Vector3(x, 0, z), target: new THREE.Vector3(x, 0, z), wait: rng() * 3, stun: 0 });
  }
  function makeChest(color) {
    const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0x3a404c, metalness: 0.6, roughness: 0.4, flatShading: true });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.9, 1), m); base.position.y = 0.45; g.add(base);
    const lid = new THREE.Group(); lid.position.set(0, 0.9, -0.5); lid.name = 'lid'; g.add(lid);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.35, 1), m); top.position.set(0, 0.17, 0.5); lid.add(top);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 1.05), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: 2 })); strip.position.y = 0.88; g.add(strip);
    const light = new THREE.PointLight(color, 8, 8); light.position.y = 2; g.add(light);
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return g;
  }

  // ------------------------------------------------------------------ interactions
  function nearest() {
    const hp = heroPos, d = (v) => Math.hypot(v.x - hp.x, v.z - hp.z);
    const opts = [];
    opts.push({ d: d(LAYOUT.pad), text: '🚀 Flyv ud i rummet', act: takeOff, r: 9 });
    opts.push({ d: d({ x: LAYOUT.camp.x + 4, z: LAYOUT.camp.z - 4 }), text: '💚 Med-station (fuldt HP)', act: heal, r: 4 });
    opts.push({ d: d({ x: LAYOUT.camp.x + 8, z: LAYOUT.camp.z + 8 }), text: '🛒 Købmand Mønt', act: () => ctx.openShop(), r: 4.5 });
    opts.push({ d: d(scout.root.position), text: `💬 Spejder Vega${questText() ? ' (mission)' : ''}`, act: talkScout, r: 3.5 });
    if (!PS().gate) opts.push({ d: Math.abs(hp.z - LAYOUT.gateZ) + Math.max(0, Math.abs(hp.x) - 8), text: gensLeft() ? `🔒 Porten får strøm fra ${gensLeft()} generator${gensLeft() > 1 ? 'er' : ''}. Sluk dem først!` : '🔐 Knæk koden til energiporten', act: gensLeft() ? null : crackGate, r: 7 });
    for (const g of gens) if (!g.off) opts.push({ d: d(g.m.position), text: '⚡ Sluk generatoren (2 opgaver)', act: () => shutGen(g), r: 4.5 });
    for (const c of chests) if (!c.open) opts.push({ d: d(c.m.position), text: '📦 Åbn kassen (kodelås)', act: () => openChest(c), r: 3 });
    return opts.filter((o) => o.d < o.r).sort((a, b) => a.d - b.d)[0] || null;
  }
  function setGenOff(g) { g.off = true; g.m.getObjectByName('beam').visible = false; g.m.getObjectByName('light').intensity = 0; const c = g.m.getObjectByName('core'); c.material = c.material.clone(); c.material.emissiveIntensity = 0.1; c.material.color.set(0x333333); }
  async function shutGen(g) {
    await lock(async () => {
      let ok = 0;
      for (let tries = 0; ok < 2 && tries < 8; tries++) {
        toast(`⚡ Generator: opgave ${ok + 1}/2`, 'var(--holo)');
        const p = makeProblem({ grade: kadet.grade, difficulty: 'medium', topic: kadet.grade >= 5 ? def.topics5 : def.focus, stats: kadet.mathStats });
        const res = await ask(p); if (res.cancelled) return;
        kadetAnswer(kadet, p, res.ok); if (res.ok) ok++;
      }
      if (ok >= 2) { setGenOff(g); PS().gens.push(g.i); sfx('boom'); fxs.push(makeBurst(W.scene, g.m.position.clone().add(new THREE.Vector3(0, 5, 0)), def.accent, 30)); toast(gensLeft() ? `Generatoren er slukket! ${gensLeft()} tilbage.` : '⚡ Alle generatorer er slukket! Nu kan du knække porten.', 'var(--good)'); ctx.save(); }
    });
  }
  const ask = (p) => panel.ask(p, { mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
  const mode = () => (kadet.answerMode === 'type' ? 'type' : 'choose');
  async function lock(fn) { if (busy) return; busy = true; input.enabled = false; ctx.onPrompt(null); try { await fn(); } finally { busy = false; input.enabled = true; ctx.onHud(); } }

  function heal() { G.hp = stats().maxHp; sfx('hint'); toast('💚 Du er helt frisk igen!', 'var(--good)'); ctx.onHud(); ctx.save(); }
  function takeOff() { ctx.save(); sfx('beep'); ctx.onLeave(def.id); }
  function questText() {
    const q = PS().quest; return q === 0 ? `Besejr 5 af Nul-Legionens fjender (${PS().qn}/5)` : q === 1 ? `Åbn 2 kasser med kodelås (${PS().qn}/2)` : q === 2 ? `Besejr ${def.boss} bag energiporten` : null;
  }
  function questProgress(kind) {
    const s = PS(), need = [5, 2, 1][s.quest], want = ['kill', 'chest', 'boss'][s.quest];
    if (want !== kind) return; s.qn++;
    if (s.qn >= need) {
      const reward = [{ c: 30, m: 1 }, { c: 50, m: 1 }, { c: 90, m: 2 }][s.quest];
      const cr = Math.round(reward.c * (1 + def.num * 0.4)); G.credits += cr; G.medkits += reward.m;
      toast(`✅ Mission klaret! +${cr} credits og ${reward.m} medpakke${reward.m > 1 ? 'r' : ''}`, 'var(--good)'); sfx('rankup');
      s.quest++; s.qn = 0;
    }
    ctx.onHud();
  }
  function talkScout() {
    const q = questText();
    ctx.dialog('Spejder Vega', q ? `${['Nul-Legionen har overtaget området. ', 'Godt arbejde! Legionen har gemt forsyninger i kasser med kodelås. ', 'Nu mangler kun den store! '][PS().quest]}<br><br><b>Mission:</b> ${q}` : `Du har klaret alle mine missioner på ${def.name}. Tal-Kraften er stærk i dig!`);
  }
  async function openChest(c) {
    await lock(async () => {
      const p = makeProblem({ grade: kadet.grade, difficulty: 'easy', stats: kadet.mathStats });
      toast('🔒 Kodelås: svar rigtigt for at åbne', 'var(--holo)');
      const res = await ask(p); if (res.cancelled) return;
      kadetAnswer(kadet, p, res.ok);
      if (!res.ok) { toast('Låsen bipper rødt. Prøv igen!', 'var(--bad)'); return; }
      c.open = true; PS().chests.push(c.i); sfx('rankup');
      const lid = c.m.getObjectByName('lid'); let t = 0; fxs.push({ update(dt) { t += dt; lid.rotation.x = -1.6 * Math.min(1, t * 2); return t < 0.6; } });
      const cr = 15 + def.num * 12; G.credits += cr; let extra = '';
      if (Math.random() < 0.5) { G.medkits++; extra = ' og en medpakke'; }
      toast(`📦 Du fandt ${cr} credits${extra}!`, 'var(--gold)'); questProgress('chest'); ctx.save();
    });
  }
  async function crackGate() {
    await lock(async () => {
      const topic = kadet.grade <= 4 ? 'minus_missing' : 'ligning';
      let ok = 0; const need = def.sector === 3 ? 4 : 3;
      for (let tries = 0; ok < need && tries < 14; tries++) {
        toast(`🔐 Kode ${ok + 1}/${need}`, 'var(--holo)');
        const p = makeProblem({ grade: kadet.grade, difficulty: 'medium', topic, stats: kadet.mathStats });
        const res = await ask(p); if (res.cancelled) return;
        kadetAnswer(kadet, p, res.ok); if (res.ok) ok++;
      }
      if (ok >= need) { PS().gate = true; W.field.visible = false; sfx('boom'); toast('⚡ Energiporten slukker!', 'var(--good)'); ctx.save(); }
    });
  }

  // ------------------------------------------------------------------ battles
  async function fight(f, isBoss = false) {
    await lock(async () => {
      const M = f.M, d = f.d;
      const dir = new THREE.Vector3(M.root.position.x - heroPos.x, 0, M.root.position.z - heroPos.z).normalize();
      if (isBoss) heroPos.copy(M.root.position).addScaledVector(dir, -9);
      else { M.root.position.set(heroPos.x + dir.x * 4, 0, heroPos.z + dir.z * 4); M.root.position.y = W.heightAt(M.root.position.x, M.root.position.z); }
      heroYaw = Math.atan2(dir.x, dir.z); M.root.rotation.y = Math.atan2(-dir.x, -dir.z);
      const side = new THREE.Vector3(-dir.z, 0, dir.x), mid = heroPos.clone().lerp(M.root.position, 0.5);
      battleCam = { pos: mid.clone().addScaledVector(side, isBoss ? 14 : 7.5).add(new THREE.Vector3(0, isBoss ? 9 : 6.5, 0)).addScaledVector(dir, -4), look: mid.clone().add(new THREE.Vector3(0, isBoss ? 3 : 1.5, 0)) };
      const fx = {
        heroAttack: async (a) => { hero.swing(); sfx(kadet.cls === 'stjerneridder' ? 'hint' : 'laser'); if (kadet.cls !== 'stjerneridder') bolt(a === 'power'); await wait(220); },
        enemyHit: (big) => { M.hit(); fxs.push(shockwave(W.scene, M.root.position.clone().add(new THREE.Vector3(0, isBoss ? 2.5 : 1.2, 0)), big ? 0xffcf4a : kadetColor(kadet), big ? 5 : 2.5, 0.35)); fxs.push(makeBurst(W.scene, M.root.position.clone().add(new THREE.Vector3(0, isBoss ? 3 : 1.4, 0)), big ? 0xffcf4a : kadetColor(kadet), big ? 40 : 16)); },
        enemyAttack: async () => { lunge(M, dir); sfx('beep'); await wait(250); },
        heroHit: () => { redFlash = 1; },
      };
      function bolt(power) {
        const from = heroPos.clone().add(new THREE.Vector3(0, 1.5, 0)), to = M.root.position.clone().add(new THREE.Vector3(0, isBoss ? 3 : 1.4, 0));
        const b = new THREE.Mesh(new THREE.SphereGeometry(power ? 0.45 : 0.25, 8, 6), new THREE.MeshBasicMaterial({ color: power ? 0xb98cff : kadetColor(kadet) })); b.position.copy(from); W.scene.add(b);
        let t = 0; fxs.push({ update(dt) { t += dt * 5; b.position.lerpVectors(from, to, Math.min(1, t)); if (t >= 1) { W.scene.remove(b); return false; } return true; } });
      }
      const res = await runBattle(d, { kadet, G, panel, stats, fx, focus: isBoss ? d.focus : def.focus, topics5: def.topics5 });
      battleCam = null;
      if (res === 'win') {
        fxs.push(makeBurst(W.scene, M.root.position.clone().add(new THREE.Vector3(0, 1, 0)), d.color, isBoss ? 90 : 40)); fxs.push(shockwave(W.scene, M.root.position.clone().add(new THREE.Vector3(0, 0.3, 0)), d.color, isBoss ? 14 : 5, isBoss ? 0.9 : 0.5)); sfx('boom');
        W.scene.remove(M.root);
        const cr = ctx.gainCredits(d.credits); G.kills++; const lv = ctx.gainXp(d.xp);
        toast(`+${d.xp} XP · +${cr} credits${lv ? ` · ⭐ Level ${G.level}!` : ''}`, 'var(--gold)');
        if (isBoss) { boss = null; await bossWon(); }
        else { foes.splice(foes.indexOf(f), 1); respawnTimers.push(35); questProgress('kill'); }
      } else if (res === 'lose') {
        G.hp = stats().maxHp; heroPos.set(LAYOUT.camp.x + 4, 0, LAYOUT.camp.z); toast('💫 Du blev sendt tilbage til lejren. Prøv igen, når du er klar!', 'var(--holo)');
        if (!isBoss) { f.stun = 6; }
      } else { f.stun = 5; heroPos.addScaledVector(dir, -5); }
      ctx.save();
    });
  }
  function lunge(M, dir) { const s = M.root.position.clone(); let t = 0; fxs.push({ update(dt) { t += dt * 4; const k = Math.sin(Math.min(1, t) * Math.PI); M.root.position.copy(s).addScaledVector(dir, -k * 1.6); return t < 1; } }); }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  async function bossWon() {
    const s = PS(); s.boss = true; questProgress('boss');
    // the crystal floats to the hero
    const cr = W.crystal; let t = 0; const t0 = performance.now(), start = cr.getWorldPosition(new THREE.Vector3());
    await new Promise((res) => fxs.push({ update(dt) { t = (performance.now() - t0) / 1000; const target = heroPos.clone().add(new THREE.Vector3(0, 2, 0)); cr.parent.worldToLocal(target); cr.position.lerp(target, Math.min(1, dt * 3)); cr.rotation.y += dt * 4; if (t > 1.5) { cr.visible = false; res(); return false; } return true; } }));
    void start;
    if (!G.crystals.includes(def.id)) G.crystals.push(def.id);
    if (!G.bosses.includes(def.id)) G.bosses.push(def.id);
    const next = PLANETS[def.num]; if (next && !G.unlocked.includes(next.id)) G.unlocked.push(next.id);
    const robotDef = ROBOTS.find((r) => r.planet === def.id);
    ctx.bossWon(def, robotDef, next);
  }

  // ------------------------------------------------------------------ frame
  const tmp = new THREE.Vector3();
  function update(dt, t) {
    if (!active) return;
    input.update();
    cam.yaw -= input.look.dx * 0.006; cam.pitch = Math.max(0.15, Math.min(1.1, cam.pitch + input.look.dy * 0.004));
    if (input.down('KeyQ')) cam.yaw += dt * 2; if (input.down('KeyE') && !nearest()) cam.yaw -= dt * 2;
    // move relative to the camera
    const mx = input.move.x, my = input.move.y, mag = Math.min(1, Math.hypot(mx, my));
    if (!busy && mag > 0.05) {
      const ang = Math.atan2(mx, my) + cam.yaw + Math.PI, sp = (input.down('ShiftLeft') ? 15 : 9.5) * mag;
      const nx = heroPos.x + Math.sin(ang) * sp * dt, nz = heroPos.z + Math.cos(ang) * sp * dt;
      heroPos.x = nx; heroPos.z = nz; heroYaw = lerpAngle(heroYaw, ang, 1 - Math.exp(-dt * 12));
      collide();
    }
    heroPos.y = W.heightAt(heroPos.x, heroPos.z);
    hero.root.position.copy(heroPos); hero.root.rotation.y = heroYaw; hero.animate(dt, busy ? 0 : mag);
    // robot follows
    tmp.set(heroPos.x - Math.sin(heroYaw) * 2 + Math.cos(heroYaw) * 1.8, 0, heroPos.z - Math.cos(heroYaw) * 2 - Math.sin(heroYaw) * 1.8);
    robot.position.x += (tmp.x - robot.position.x) * dt * 3; robot.position.z += (tmp.z - robot.position.z) * dt * 3;
    robot.userData.baseY = W.heightAt(robot.position.x, robot.position.z) + 0.4; tickRobot(robot, t);
    // enemies
    for (const f of foes) {
      const p = f.M.root.position, dh = Math.hypot(p.x - heroPos.x, p.z - heroPos.z);
      let speed = 0;
      if (!busy) {
        f.stun = Math.max(0, f.stun - dt);
        if (dh < 11 && !f.stun && heroPos.z > LAYOUT.gateZ) { f.target.set(heroPos.x, 0, heroPos.z); speed = 5.5; }
        else { f.wait -= dt; if (f.wait < 0) { f.target.set(f.home.x + (Math.random() - 0.5) * 24, 0, f.home.z + (Math.random() - 0.5) * 24); f.wait = 3 + Math.random() * 4; } speed = 2; }
        const dx = f.target.x - p.x, dz = f.target.z - p.z, dl = Math.hypot(dx, dz);
        if (dl > 0.5) { p.x += (dx / dl) * speed * dt; p.z += (dz / dl) * speed * dt; f.M.root.rotation.y = Math.atan2(dx, dz); } else speed = 0;
        p.y = W.heightAt(p.x, p.z);
        if (dh < 2.4 && !f.stun) { fight(f); }
      }
      f.M.animate(dt, speed / 5);
    }
    for (let i = respawnTimers.length - 1; i >= 0; i--) { respawnTimers[i] -= dt; if (respawnTimers[i] <= 0) { respawnTimers.splice(i, 1); spawnFoe(); } }
    for (const g of gens) if (!g.off) { const c = g.m.getObjectByName('core'); c.rotation.y += dt * 2; c.position.y = 5.4 + Math.sin(t * 2 + g.i) * 0.3; }
    if (boss) { boss.M.animate(dt, 0.2); const p = boss.M.root.position; boss.M.root.rotation.y = Math.atan2(heroPos.x - p.x, heroPos.z - p.z); if (!busy && Math.hypot(p.x - heroPos.x, p.z - heroPos.z) < 9) fight(boss, true); }
    // world animation
    W.field.material.opacity = 0.35 + Math.sin(t * 3) * 0.12;
    W.crystal.rotation.y += dt; if (boss) W.crystal.position.y = 4 + Math.sin(t * 2) * 0.3;
    W.arena.children.forEach((c) => { if (c.name === 'spin') c.rotation.y += dt * 2; });
    const mb = W.med.getObjectByName('medbeam'); mb.material.opacity = 0.18 + Math.sin(t * 2) * 0.08; W.med.getObjectByName('medcross').rotation.y += dt;
    scout.animate(dt, 0); scout.root.getObjectByName('mark').visible = !!questText(); scout.root.getObjectByName('mark').rotation.y += dt * 2;
    const liq = W.scene.getObjectByName('liquid'); if (liq) liq.position.y = (def.kind === 'ocean' ? -3.4 : -2.2) + Math.sin(t * 0.8) * 0.15;
    if (liq?.userData.update) liq.userData.update(t);
    W.particles?.userData.update(t, heroPos);
    for (let i = fxs.length - 1; i >= 0; i--) if (!fxs[i].update(dt)) fxs.splice(i, 1);
    // shadows follow the hero
    W.sun.position.set(heroPos.x + 40, 70, heroPos.z + 30); W.sun.target.position.copy(heroPos);
    // camera
    if (battleCam) { battleCam.pos.y = Math.max(battleCam.pos.y, W.heightAt(battleCam.pos.x, battleCam.pos.z) + 2.5); camera.position.lerp(battleCam.pos, 1 - Math.exp(-dt * 4)); camera.lookAt(battleCam.look); }
    else {
      const want = new THREE.Vector3(heroPos.x + Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, heroPos.y + 1.6 + Math.sin(cam.pitch) * cam.dist, heroPos.z + Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist);
      want.y = Math.max(want.y, W.heightAt(want.x, want.z) + 1.2);
      camera.position.lerp(want, 1 - Math.exp(-dt * 8)); camera.lookAt(heroPos.x, heroPos.y + 1.8, heroPos.z);
    }
    fadeOccluders(battleCam ? battleCam.look : heroPos.clone().add(new THREE.Vector3(0, 1.4, 0)));
    redFlash = Math.max(0, redFlash - dt * 2.5); ctx.setFlash(redFlash);
    // prompt
    const n = busy ? null : nearest(); ctx.onPrompt(n ? { text: n.text, act: n.act } : null);
    if (n && input.pressed('KeyE')) n.act?.();
  }
  function collide() {
    const r = Math.hypot(heroPos.x, heroPos.z); if (r > R) heroPos.multiplyScalar(R / r);
    for (const b of W.blockers) { const dx = heroPos.x - b.x, dz = heroPos.z - b.z, d = Math.hypot(dx, dz), m = b.r + 0.6; if (d < m && d > 0) { heroPos.x = b.x + (dx / d) * m; heroPos.z = b.z + (dz / d) * m; } }
    const gz = LAYOUT.gateZ;
    if (!PS().gate && heroPos.z < gz + 1.5) heroPos.z = gz + 1.5;
    if (PS().gate && Math.abs(heroPos.z - gz) < 2 && Math.abs(heroPos.x) > 8) heroPos.z = heroPos.z > gz ? gz + 2 : gz - 2;
  }
  // trees, rocks and crystals between the camera and the hero turn see-through
  const faded = new Set();
  function setFade(mesh, on) {
    mesh.traverse((o) => { if (!o.isMesh) return; if (on) { if (!o.userData.mat0) { o.userData.mat0 = o.material; o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.22; o.material.depthWrite = false; } }
      else if (o.userData.mat0) { o.material.dispose(); o.material = o.userData.mat0; delete o.userData.mat0; } });
  }
  function fadeOccluders(target) {
    const c = camera.position, dx = target.x - c.x, dz = target.z - c.z, len2 = dx * dx + dz * dz || 1, now = new Set();
    for (const b of W.blockers) { if (!b.mesh) continue; const t = ((b.x - c.x) * dx + (b.z - c.z) * dz) / len2; if (t < -0.05 || t > 1.02) continue;
      const px = c.x + dx * t - b.x, pz = c.z + dz * t - b.z; if (Math.hypot(px, pz) < b.r + 0.9) now.add(b.mesh); }
    for (const m of faded) if (!now.has(m)) { setFade(m, false); faded.delete(m); }
    for (const m of now) if (!faded.has(m)) { setFade(m, true); faded.add(m); }
  }
  const lerpAngle = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };

  return {
    camera, enter, exit, update,
    get scene() { return W?.scene; },
    get busy() { return busy; },
    get def() { return def; },
    get foes() { return foes; },
    debugFight(boss) { if (boss && this.boss) return; const f = boss ? null : foes[0]; if (f) { heroPos.set(f.M.root.position.x, 0, f.M.root.position.z + 2); } },
    debugTo(x, z) { heroPos.set(x, 0, z); },
    refreshHero() { if (!W) return; W.scene.remove(hero.root); hero = makeKadet({ cls: kadet.cls, color: kadetColor(kadet), tier: G.armor }); W.scene.add(hero.root); W.scene.remove(robot); robot = makeRobot(ROBOTS.find((r) => r.id === kadet.robot) || ROBOTS[0]); robot.scale.setScalar(0.8); robot.position.copy(heroPos); W.scene.add(robot); },
    resize(a) { camera.aspect = a; camera.updateProjectionMatrix(); },
  };
}
