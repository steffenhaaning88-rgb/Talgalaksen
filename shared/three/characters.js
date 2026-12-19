// Characters: the kadet (three classes), Nul-Legion robots and bosses.
// All are procedural low-poly groups with a simple animate(dt, speed) function.
import * as THREE from 'three';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.25, flatShading: true, ...o });
const glow = (color, i = 2.2) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: i });
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (rt, rb, h, m, s = 8) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, s), m);
const ball = (r, m, w = 10, h = 8) => new THREE.Mesh(new THREE.SphereGeometry(r, w, h), m);
function at(mesh, x, y, z, parent) { mesh.position.set(x, y, z); parent.add(mesh); return mesh; }

/** A limb that rotates around its top (shoulder/hip). */
function limb(len, thick, mat, parent, x, y, round = false) {
  const pivot = new THREE.Group(); pivot.position.set(x, y, 0); parent.add(pivot);
  at(round ? new THREE.Mesh(new THREE.CapsuleGeometry(thick / 2, Math.max(0.01, len - thick), 4, 10), mat) : box(thick, len, thick, mat), 0, -len / 2, 0, pivot); return pivot;
}
const smooth = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.25, ...o });

/** The kadet. `tier` (0–7) changes the armour look; the weapon depends on the class. */
export function makeKadet({ cls = 'stjerneridder', color = 0x4fc3ff, tier = 0, skin = 0xf1c7a1 } = {}) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const suitCols = [0xe8ecf2, 0xd8dde6, 0xc9d3e0, 0x9fb4cc, 0x2b3440, 0xe0c060, 0x8f6fe0, 0xffffff, 0x6fd0ff, 0xd04a6a, 0xffd23f, 0xf4f8ff];
  const suit = smooth(suitCols[tier % suitCols.length], { metalness: Math.min(0.8, 0.25 + tier * 0.05) });
  const trim = smooth(color, { metalness: 0.5 }), dark = smooth(0x2a3140, { roughness: 0.6 }), visor = new THREE.MeshStandardMaterial({ color: 0x0a1a2a, emissive: color, emissiveIntensity: 1.6, roughness: 0.1, metalness: 0.8 });
  const torso = at(new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 0.36, 6, 14), suit), 0, 1.38, 0, body); torso.scale.z = 0.68;
  at(new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.06, 8, 20), trim), 0, 1.05, 0, body).rotation.x = Math.PI / 2; // belt
  const emb = at(new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), glow(color, 1.8)), 0, 1.48, 0.235, body); void emb; // chest emblem
  if (tier >= 2) for (const s of [-1, 1]) { const sp = at(new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), trim), 0.42 * s, 1.72, 0, body); sp.scale.set(1.1, 0.7, 1.2); } // shoulder pads
  if (tier >= 5) at(new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 20), glow(color, 2)), 0, 1.4, -0.35, body).rotation.y = 0;
  const head = new THREE.Group(); head.position.y = 2.0; body.add(head);
  at(ball(0.3, smooth(skin, { metalness: 0 }), 16, 12), 0, 0, 0, head);
  const helmet = at(ball(0.35, suit, 20, 14), 0, 0.06, -0.02, head); helmet.scale.set(1, 0.95, 1.05);
  const vis = at(new THREE.Mesh(new THREE.SphereGeometry(0.33, 20, 10, -0.9, 1.8, 1.2, 0.75), visor), 0, 0.06, 0.03, head); vis.scale.set(1.02, 1, 1.08);
  at(cyl(0.02, 0.02, 0.25, trim, 4), 0.25, 0.35, 0, head);
  const armL = limb(0.7, 0.19, suit, body, -0.44, 1.68, true), armR = limb(0.7, 0.19, suit, body, 0.44, 1.68, true);
  const legL = limb(0.85, 0.23, dark, body, -0.17, 0.95, true), legR = limb(0.85, 0.23, dark, body, 0.17, 0.95, true);
  for (const l of [legL, legR]) { const boot = at(new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.16, 4, 10), trim), 0, -0.86, 0.06, l); boot.rotation.x = Math.PI / 2; }
  for (const a of [armL, armR]) at(ball(0.11, dark, 10, 8), 0, -0.72, 0, a); // gloves
  // weapon in the right hand
  const hand = new THREE.Group(); hand.position.set(0, -0.72, 0.05); armR.add(hand);
  let weapon;
  if (cls === 'stjerneridder') {
    weapon = new THREE.Group(); at(cyl(0.05, 0.05, 0.3, std(0x666c78), 8), 0, 0, 0, weapon);
    const blade = at(cyl(0.045, 0.045, 1.3, new THREE.MeshBasicMaterial({ color: 0xffffff }), 8), 0, 0.8, 0, weapon);
    at(cyl(0.09, 0.09, 1.34, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }), 8), 0, 0.8, 0, weapon);
    blade.name = 'blade'; weapon.rotation.x = Math.PI / 2.4;
  } else if (cls === 'pilot') {
    weapon = new THREE.Group(); at(box(0.12, 0.2, 0.55, std(0x3a404c)), 0, 0, 0.15, weapon); at(cyl(0.04, 0.04, 0.4, std(0x22262e), 6), 0, 0.05, 0.55, weapon).rotation.x = Math.PI / 2;
    at(box(0.06, 0.06, 0.2, glow(color)), 0, 0.12, 0.1, weapon);
  } else {
    weapon = new THREE.Group(); at(box(0.28, 0.28, 0.3, std(0x50555f)), 0, 0, 0, weapon);
    for (let i = 0; i < 3; i++) at(ball(0.06, glow(color, 2.5), 6, 4), -0.08 + i * 0.08, 0.15, 0.12, weapon);
    const orb = at(ball(0.12, glow(color, 3)), 0, 0, 0.25, weapon); orb.name = 'orb';
  }
  hand.add(weapon);
  if (cls === 'pilot' || tier >= 3) { const pack = at(box(0.5, 0.6, 0.25, dark), 0, 1.4, -0.32, body); for (const s of [-1, 1]) at(cyl(0.08, 0.1, 0.3, trim), 0.15 * s, 1.05, -0.35, body); pack.name = 'pack'; }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  let phase = 0, attack = 0;
  return {
    root, weapon, head,
    /** speed 0..1 walking, `t` seconds. */
    animate(dt, speed = 0) {
      phase += dt * (4 + speed * 8);
      const sw = Math.sin(phase) * 0.7 * speed;
      legL.rotation.x = sw; legR.rotation.x = -sw; armL.rotation.x = -sw * 0.8;
      body.position.y = Math.abs(Math.sin(phase)) * 0.06 * speed + Math.sin(phase * 0.25) * 0.01;
      if (attack > 0) { attack = Math.max(0, attack - dt * 3); armR.rotation.x = -2.2 * Math.sin(attack * Math.PI); armR.rotation.z = 0.3 * Math.sin(attack * Math.PI); }
      else { armR.rotation.x = sw * 0.6 - 0.15; armR.rotation.z = 0; }
      const o = weapon.getObjectByName('orb'); if (o) o.scale.setScalar(1 + Math.sin(phase * 3) * 0.15);
    },
    swing() { attack = 1; },
  };
}

/**
 * A Nul-Legion robot or alien creature. shape: drone | walker | crawler | brute | blob
 * Returns { root, animate(dt, speed), hit() }. `boss` adds a crown of spikes and a glow.
 */
export function makeEnemy({ shape = 'walker', color = 0xff3b5c, body = 0x3a3f4a, scale = 1, boss = false } = {}) {
  const root = new THREE.Group(), g = new THREE.Group(); root.add(g);
  const m = std(body, { metalness: 0.5 }), acc = std(color), eye = glow(color, 2.6);
  const legs = []; let spin = null;
  if (shape === 'drone') {
    at(ball(0.55, m, 12, 10), 0, 1.4, 0, g);
    at(new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.06, 6, 20), acc), 0, 1.4, 0, g).rotation.x = Math.PI / 2;
    at(ball(0.18, eye), 0, 1.45, 0.47, g);
    spin = at(box(1.6, 0.04, 0.12, acc), 0, 2.0, 0, g); at(cyl(0.03, 0.03, 0.4, m), 0, 1.85, 0, g);
  } else if (shape === 'walker') {
    at(box(0.8, 0.7, 0.6, m), 0, 1.5, 0, g); at(box(0.6, 0.14, 0.05, eye), 0, 1.6, 0.31, g);
    at(box(0.9, 0.1, 0.65, acc), 0, 1.2, 0, g);
    for (const s of [-1, 1]) { const l = limb(1.1, 0.16, m, g, 0.3 * s, 1.15); at(box(0.3, 0.1, 0.4, acc), 0, -1.1, 0.05, l); legs.push(l); at(cyl(0.06, 0.06, 0.6, acc, 6), 0.55 * s, 1.5, 0.25, g).rotation.x = Math.PI / 2; }
  } else if (shape === 'crawler') {
    at(ball(0.6, m, 10, 8), 0, 0.8, 0, g).scale.set(1.2, 0.6, 1.4); at(ball(0.13, eye), 0.18, 0.95, 0.75, g); at(ball(0.13, eye), -0.18, 0.95, 0.75, g);
    for (let i = 0; i < 6; i++) { const s = i < 3 ? -1 : 1, z = ((i % 3) - 1) * 0.45, p = new THREE.Group(); p.position.set(0.55 * s, 0.8, z); g.add(p); at(box(0.8, 0.08, 0.08, acc), 0.4 * s, -0.2, 0, p).rotation.z = -0.6 * s; legs.push(p); }
  } else if (shape === 'brute') {
    at(box(1.4, 1.2, 0.9, m), 0, 2.0, 0, g); at(box(1.0, 0.25, 0.1, eye), 0, 2.3, 0.46, g); at(box(1.5, 0.2, 1.0, acc), 0, 1.4, 0, g);
    for (const s of [-1, 1]) { const a = limb(1.2, 0.35, m, g, 0.9 * s, 2.4); at(box(0.5, 0.5, 0.5, acc), 0, -1.25, 0, a); legs.push(a); const l = limb(1.3, 0.38, m, g, 0.4 * s, 1.35); legs.push(l); }
  } else { // blob creature
    const b = at(ball(0.8, std(body, { metalness: 0, roughness: 0.4, transparent: true, opacity: 0.9 }), 14, 10), 0, 0.8, 0, g); b.scale.y = 0.8; b.name = 'blob';
    at(ball(0.16, std(0xffffff)), 0.25, 1.1, 0.6, g); at(ball(0.16, std(0xffffff)), -0.25, 1.1, 0.6, g);
    at(ball(0.08, std(0x111111)), 0.25, 1.1, 0.74, g); at(ball(0.08, std(0x111111)), -0.25, 1.1, 0.74, g);
  }
  if (boss) {
    const top = shape === 'brute' ? 2.7 : shape === 'drone' ? 2.0 : shape === 'crawler' ? 1.2 : 2.0;
    for (let i = 0; i < 5; i++) { const sp = at(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 5), glow(color, 1.8)), Math.cos(i / 5 * Math.PI * 2) * 0.35, top, Math.sin(i / 5 * Math.PI * 2) * 0.35, g); sp.rotation.z = Math.cos(i) * 0.2; }
    const aura = at(new THREE.Mesh(new THREE.RingGeometry(1.4, 1.9, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })), 0, 0.05, 0, root);
    aura.rotation.x = -Math.PI / 2; aura.name = 'aura';
  }
  root.scale.setScalar(scale);
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  let t = Math.random() * 10, flash = 0;
  const mats = []; g.traverse((o) => { if (o.isMesh && o.material.emissive) mats.push([o.material, o.material.emissive.clone()]); });
  return {
    root,
    animate(dt, speed = 0) {
      t += dt;
      if (spin) spin.rotation.y += dt * 20;
      if (shape === 'drone') g.position.y = Math.sin(t * 2) * 0.15;
      else if (shape === 'blob') { const b = g.getObjectByName('blob'); b.scale.set(1 + Math.sin(t * 4) * 0.08, 0.8 - Math.sin(t * 4) * 0.08, 1); g.position.y = Math.abs(Math.sin(t * (2 + speed * 4))) * 0.3 * (0.4 + speed); }
      else legs.forEach((l, i) => (l.rotation.x = Math.sin(t * (3 + speed * 7) + i * Math.PI) * (0.2 + speed * 0.5)));
      const a = root.getObjectByName('aura'); if (a) { a.rotation.z += dt; a.material.opacity = 0.3 + Math.sin(t * 3) * 0.15; }
      if (flash > 0) { flash = Math.max(0, flash - dt * 4); for (const [mt, e] of mats) mt.emissive.copy(e).lerp(new THREE.Color(0xffffff), flash); }
    },
    hit() { flash = 1; },
  };
}
