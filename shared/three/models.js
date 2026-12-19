// Procedural low-poly space models shared by the games (no model files to load).
import * as THREE from 'three';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.35, flatShading: true, ...o });
const glow = (color, intensity = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity });

// small deterministic value noise, so a planet looks the same every time
function hash(x, y, z, s) { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 13.3) * 43758.5453; return h - Math.floor(h); }
function vnoise(x, y, z, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const f = (t) => t * t * (3 - 2 * t), u = f(xf), v = f(yf), w = f(zf);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz, s);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
export const fbm = (x, y, z, s = 0) => vnoise(x, y, z, s) * 0.55 + vnoise(x * 2.1, y * 2.1, z * 2.1, s + 1) * 0.3 + vnoise(x * 4.3, y * 4.3, z * 4.3, s + 2) * 0.15;

/** The kadet's starfighter. `color` is the class colour (stripes and engine glow). Points along −Z. */
export function makeShip({ color = 0x4fc3ff, hull = 0xdfe6ee } = {}) {
  const g = new THREE.Group();
  const pts = [[0, -2.2], [0.28, -1.8], [0.5, -0.9], [0.62, 0.2], [0.6, 1.2], [0.45, 1.7], [0, 1.75]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), std(hull, { flatShading: false, roughness: 0.3, metalness: 0.6 }));
  body.rotation.x = Math.PI / 2; g.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 2.6), std(color, { metalness: 0.2 })); stripe.position.set(0, 0.6, -0.1); g.add(stripe);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0x0b2740, roughness: 0.05, metalness: 0.9, emissive: 0x0a3a66, emissiveIntensity: 0.6 }));
  cockpit.scale.set(0.9, 0.8, 1.6); cockpit.position.set(0, 0.42, -0.55); g.add(cockpit);
  for (const s of [-1, 1]) {
    const wingShape = new THREE.Shape([new THREE.Vector2(0, 0.9), new THREE.Vector2(2.3, 0.2), new THREE.Vector2(2.4, -0.25), new THREE.Vector2(0, -0.7)]);
    const wing = new THREE.Mesh(new THREE.ExtrudeGeometry(wingShape, { depth: 0.08, bevelEnabled: false }), std(hull));
    wing.rotation.x = -Math.PI / 2; wing.scale.x = s; wing.position.set(0.3 * s, 0, 0.5); wing.rotation.y = s * 0.0; g.add(wing);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 1.0), std(color)); tip.position.set(2.45 * s, 0.1, 0.55); g.add(tip);
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), std(0x333a44)); gun.rotation.x = Math.PI / 2; gun.position.set(2.45 * s, 0.1, -0.35); g.add(gun);
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 1.0, 10), std(0x7c8796)); eng.rotation.x = Math.PI / 2; eng.position.set(0.85 * s, -0.05, 1.35); g.add(eng);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), glow(color, 3)); fl.position.set(0.85 * s, -0.05, 1.86); g.add(fl);
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.4, 10, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    plume.rotation.x = -Math.PI / 2; plume.position.set(0.85 * s, -0.05, 2.55); plume.name = 'plume'; g.add(plume);
  }
  g.userData.guns = [new THREE.Vector3(-2.45, 0.1, -0.9), new THREE.Vector3(2.45, 0.1, -0.9)];
  return g;
}

/** A robot companion from theme.ROBOTS. Animate with tickRobot(robot, time). */
export function makeRobot(def) {
  const g = new THREE.Group(), body = std(def.body, { metalness: 0.5, roughness: 0.35, flatShading: false }), acc = std(def.accent, { roughness: 0.4, flatShading: false }), eye = glow(def.accent, 2.5);
  const shape = def.shape || 'dome';
  if (shape === 'dome') {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.7, 12), body); b.position.y = 0.55; g.add(b);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.43, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), acc); head.position.y = 0.9; g.add(head);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), eye); e.position.set(0, 1.08, 0.35); g.add(e);
    for (const s of [-1, 1]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.6, 0.3), body); leg.position.set(0.52 * s, 0.35, 0); g.add(leg); }
  } else if (shape === 'box') {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.6), body); b.position.y = 0.55; g.add(b);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 0.05), eye); visor.position.set(0, 0.65, 0.31); g.add(visor);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.15, 10), acc); w.rotation.z = Math.PI / 2; w.position.set(0.45 * s, 0.2, 0); g.add(w); }
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 6), acc); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.45, 0.45); g.add(nose);
  } else if (shape === 'tall') {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.0, 8), body); b.position.y = 0.6; g.add(b);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.4), acc); head.position.y = 1.3; g.add(head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), eye); e.position.set(0.12 * s, 1.33, 0.21); g.add(e); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.1), body); arm.position.set(0.36 * s, 0.75, 0); arm.rotation.z = 0.25 * s; g.add(arm); }
  } else {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), body); b.scale.y = 0.55; b.position.y = 0.8; g.add(b);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 20), acc); ring.rotation.x = Math.PI / 2; ring.position.y = 0.8; g.add(ring);
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), eye); e.position.set(0, 0.85, 0.33); g.add(e);
    const prop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.03, 0.1), acc); prop.position.y = 1.15; prop.name = 'prop'; g.add(prop);
  }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 4), body); ant.position.set(0.15, 1.35, 0); g.add(ant);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), eye); bulb.position.set(0.15, 1.55, 0); bulb.name = 'bulb'; g.add(bulb);
  g.userData.def = def;
  return g;
}
export function tickRobot(r, t, happy = 0) {
  r.position.y = (r.userData.baseY ?? 0) + Math.sin(t * 2.2) * 0.08 + happy * Math.abs(Math.sin(t * 12)) * 0.4;
  r.rotation.y = Math.sin(t * 0.7) * 0.4 + happy * t * 8;
  const p = r.getObjectByName('prop'); if (p) p.rotation.y = t * 18;
  const b = r.getObjectByName('bulb'); if (b) b.material.emissiveIntensity = 1.5 + Math.sin(t * 6) * 1;
}

/** A planet from theme.PLANETS, with noise-coloured land, optional rings and a soft atmosphere. */
export function makePlanet(def, radius = 10, detail = 4) {
  const g = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(radius, detail), pos = geo.attributes.position, col = [];
  const a = new THREE.Color(def.ground), b = new THREE.Color(def.accent), c = new THREE.Color(def.sky), v = new THREE.Vector3(), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const n = fbm(v.x * 2.2, v.y * 2.2, v.z * 2.2, def.num || 1);
    v.multiplyScalar(radius * (1 + (n - 0.5) * 0.08)); pos.setXYZ(i, v.x, v.y, v.z);
    tmp.copy(a).lerp(n > 0.58 ? b : c, n > 0.58 ? (n - 0.58) * 2.2 : (0.58 - n) * 0.9); col.push(tmp.r, tmp.g, tmp.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0 })));
  const atm = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.12, 32, 16), new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(def.accent) } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n; void main(){ n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 c; varying vec3 n; void main(){ float i = pow(0.75 - dot(n, vec3(0,0,1.0)), 3.0); gl_FragColor = vec4(c, 1.0) * i; }',
  }));
  g.add(atm);
  if (['scrap', 'crystal', 'cloud', 'station'].includes(def.kind)) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(radius * 1.4, radius * 2.0, 64), new THREE.MeshBasicMaterial({ color: def.accent, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
    ring.rotation.x = Math.PI / 2.4; g.add(ring);
  }
  return g;
}

/** A lumpy asteroid. */
export function makeAsteroid(size = 1, seed = Math.random() * 100) {
  const geo = new THREE.IcosahedronGeometry(size, 1), pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = fbm(v.x * 1.3 + seed, v.y * 1.3, v.z * 1.3); v.multiplyScalar(0.75 + n * 0.55); pos.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, std(new THREE.Color().setHSL(0.07, 0.15, 0.32 + Math.random() * 0.1), { roughness: 0.95, metalness: 0.05 }));
}

/** Thousands of stars on a big sphere, plus a faint nebula colour. */
export function makeStarfield(count = 4000, radius = 900) {
  const g = new THREE.Group(), p = new Float32Array(count * 3), c = new Float32Array(count * 3), col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    p.set([r * Math.cos(th) * radius, u * radius, r * Math.sin(th) * radius], i * 3);
    col.setHSL(Math.random() < 0.3 ? 0.6 : 0.1, 0.5, 0.7 + Math.random() * 0.3); c.set([col.r, col.g, col.b], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.add(new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true })));
  return g;
}

/** A short-lived explosion of glowing fragments. Call update(dt) each frame; returns false when done. */
export function makeBurst(scene, at, color = 0xffb340, n = 24) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.15 + Math.random() * 0.25), new THREE.MeshBasicMaterial({ color: i % 3 ? color : 0xffffff, transparent: true }));
    m.position.copy(at); m.userData.v = new THREE.Vector3().randomDirection().multiplyScalar(4 + Math.random() * 9); scene.add(m); parts.push(m);
  }
  let t = 0;
  return { update(dt) { t += dt; for (const m of parts) { m.position.addScaledVector(m.userData.v, dt); m.rotation.x += dt * 5; m.material.opacity = Math.max(0, 1 - t / 0.9); }
    if (t > 0.9) { parts.forEach((m) => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); return false; } return true; } };
}
