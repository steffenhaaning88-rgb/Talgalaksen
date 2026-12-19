// Builds the walkable world of one planet: terrain, sky, props, landing pad,
// camp, energy gate and boss arena. Every planet has the same layout
// (pad in the south, boss in the north) so children quickly learn their way.
import * as THREE from 'three';
import { fbm, makeShip, makeAsteroid } from '../shared/three/models.js';
import { makeSky, makeParticles, makeGroundDetail, animateLiquid, envFor } from '../shared/three/fx.js';

export const R = 95; // walkable radius
export const LAYOUT = { pad: new THREE.Vector3(0, 0, 72), camp: new THREE.Vector3(-34, 0, 50), gateZ: -48, arena: new THREE.Vector3(0, 0, -72) };

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, flatShading: true, ...o });
const glow = (color, i = 2) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: i });

// how bumpy each kind of planet is
const AMP = { desert: 5, ice: 6, forest: 4, lava: 5, cloud: 2.5, scrap: 3, ocean: 3, crystal: 5, swamp: 2, station: 0, canyon: 4, mushroom: 3, moon: 3.5, jungle: 4, ruins: 2.5, neon: 0 };
export const DARK = ['lava', 'station', 'swamp', 'crystal', 'scrap', 'mushroom', 'moon', 'neon'];

export function buildWorld(def, seed = def.num) {
  const scene = new THREE.Scene();
  const amp = AMP[def.kind] ?? 4;
  const flat = (x, z) => {
    // 0 = keep the height, 1 = fully flat (pad, camp, arena, the main path and the gate)
    const d = (p, r) => Math.max(0, 1 - Math.hypot(x - p.x, z - p.z) / r);
    const path = Math.max(0, 1 - Math.abs(x + Math.sin(z * 0.05) * 6) / 7) * 0.8;
    const gate = Math.max(0, 1 - Math.abs(z - LAYOUT.gateZ) / 8);
    return Math.min(1, Math.max(d(LAYOUT.pad, 18) * 1.6, d(LAYOUT.camp, 18) * 1.6, d(LAYOUT.arena, 26) * 1.5, path, gate));
  };
  const heightAt = (x, z) => {
    if (!amp) return 0;
    const h = (fbm(x * 0.025, 0.3, z * 0.025, seed) - 0.45) * amp * 2.2;
    const edge = Math.max(0, Math.hypot(x, z) - (R - 8)) * 0.9; // hills at the edge of the world
    return h * (1 - flat(x, z)) + edge;
  };

  // ---- terrain ----
  const size = 240, seg = 120, geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const isDark = ['lava', 'station', 'swamp', 'scrap', 'mushroom', 'moon', 'neon'].includes(def.kind);
  const pos = geo.attributes.position, cols = [], cA = new THREE.Color(def.ground).offsetHSL(0, 0, isDark ? 0.12 : 0), cB = new THREE.Color(def.ground).offsetHSL(0, 0.05, -0.12), cC = new THREE.Color(def.accent), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = heightAt(x, z); pos.setY(i, y);
    const n = fbm(x * 0.08, 1, z * 0.08, seed + 3);
    c.copy(cA).lerp(cB, n); if (def.kind === 'crystal' || def.kind === 'lava') c.lerp(cC, Math.max(0, n - 0.7) * 1.5);
    if (flat(x, z) > 0.75 && def.kind !== 'station') c.lerp(new THREE.Color(def.ground).offsetHSL(0, -0.05, 0.08), 0.35);
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: def.kind === 'station' ? 0.6 : 0 }));
  ground.receiveShadow = true; scene.add(ground);
  if (def.kind === 'station' || def.kind === 'neon') { const grid = new THREE.GridHelper(size, 60, 0xff3b5c, 0x3a3f4a); grid.position.y = 0.02; grid.material.opacity = 0.35; grid.material.transparent = true; scene.add(grid); }

  // ---- sky, light, fog ----
  const sky = new THREE.Color(def.sky), dark = DARK.includes(def.kind);
  // gradient sky: deeper colour overhead, the planet's sky colour at the horizon (which the fog matches)
  const horizon = sky.clone().lerp(new THREE.Color(def.ground), 0.15), zenith = dark ? sky.clone().multiplyScalar(0.35) : sky.clone().offsetHSL(0.02, 0.15, -0.18);
  scene.background = horizon.clone();
  scene.add(makeSky(zenith, horizon, { sunSize: dark ? 0 : 1, sunDir: new THREE.Vector3(0.4, 0.55, 0.3), radius: 400 }));
  scene.fog = new THREE.Fog(horizon, ['swamp', 'mushroom'].includes(def.kind) ? 25 : 60, ['swamp', 'mushroom'].includes(def.kind) ? 130 : 260);
  scene.add(new THREE.HemisphereLight(dark ? 0xaabbee : 0xffffff, def.ground, dark ? 2.0 : 1.4));
  const sun = new THREE.DirectionalLight(def.kind === 'lava' ? 0xffb080 : 0xfff3e0, dark ? 2.3 : 2.4);
  sun.position.set(40, 70, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 }); scene.add(sun, sun.target);
  // sky objects: suns, moons or the planet's neighbours
  const skyObj = (r, color, x, y, z, e = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color, fog: false })); m.position.set(x, y, z); m.material.color.multiplyScalar(e); scene.add(m); return m; };
  if (def.kind === 'desert') { skyObj(9, 0xfff0b0, -120, 90, -220); skyObj(6, 0xffc070, -70, 60, -240); }
  else if (dark) { skyObj(26, def.accent, 140, 110, -260, 0.7); for (let i = 0; i < 300; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.4), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false })); s.position.setFromSphericalCoords(380, Math.random() * 1.2, Math.random() * Math.PI * 2); scene.add(s); } }
  else skyObj(18, 0xffffff, 150, 120, -250, 0.95);

  // ---- props ----
  const props = new THREE.Group(); scene.add(props); const blockers = [];
  const rng = mulberry(seed * 977);
  const free = (x, z, r = 6) => Math.hypot(x, z) < R - 4 && flat(x, z) < 0.25 && Math.hypot(x - LAYOUT.camp.x, z - LAYOUT.camp.z) > 20 + r;
  const place = (mesh, x, z, block = 0) => { mesh.position.set(x, heightAt(x, z), z); mesh.rotation.y = rng() * Math.PI * 2; mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); props.add(mesh); if (block) blockers.push({ x, z, r: block, mesh }); return mesh; };
  const N = { desert: 70, ice: 70, forest: 90, lava: 70, cloud: 50, scrap: 80, ocean: 50, crystal: 80, swamp: 80, station: 50, canyon: 55, mushroom: 80, moon: 60, jungle: 110, ruins: 60, neon: 60 }[def.kind] ?? 60;
  for (let i = 0, tries = 0; i < N && tries < 2000; tries++) {
    const x = (rng() * 2 - 1) * R, z = (rng() * 2 - 1) * R; if (!free(x, z)) continue; i++;
    const s = 0.7 + rng() * 1.1, p = PROP[def.kind]?.(def, s, rng);
    if (p) place(p.mesh, x, z, p.block * s);
  }
  // ring of big rocks at the edge so the world feels closed
  for (let a = 0; a < Math.PI * 2; a += 0.09) { const x = Math.cos(a) * (R + 6), z = Math.sin(a) * (R + 6), r = makeAsteroid(4 + rng() * 4); r.material = std(new THREE.Color(def.ground).offsetHSL(0, 0, -0.15)); place(r, x, z); }
  if (def.kind === 'ocean' || def.kind === 'lava') {
    const liquid = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), def.kind === 'lava' ? new THREE.MeshStandardMaterial({ color: 0x220800, emissive: 0xff4a10, emissiveIntensity: 0.9 }) : new THREE.MeshStandardMaterial({ color: 0x1f7fb0, transparent: true, opacity: 0.8, roughness: 0.15, metalness: 0.3 }));
    liquid.rotation.x = -Math.PI / 2; liquid.position.y = def.kind === 'ocean' ? -3.4 : -2.2; liquid.name = 'liquid'; scene.add(liquid); animateLiquid(liquid);
  }
  // small details on the ground and particles in the air
  const { det: DET, part: PART } = envFor(def);
  if (DET) scene.add(makeGroundDetail(DET[0], DET[1], heightAt, { count: DET[0] === 'grass' ? 7000 : 1800, radius: R, avoid: (x, z) => flat(x, z) > 0.6 }));
  const particles = PART ? makeParticles(PART[0], PART[1], PART[0] === 'snow' ? 900 : 450, 70) : null; if (particles) scene.add(particles);

  // ---- landing pad with the kadet's ship ----
  const pad = new THREE.Group();
  pad.add(new THREE.Mesh(new THREE.CylinderGeometry(9, 9.5, 0.4, 8), std(0x3a404c, { metalness: 0.5 })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.15, 6, 40), glow(0x5fd4ff, 1.5)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.25; pad.add(ring);
  pad.position.copy(LAYOUT.pad); pad.position.y = heightAt(LAYOUT.pad.x, LAYOUT.pad.z) + 0.2; scene.add(pad);
  const parked = makeShip(); parked.scale.setScalar(1.6); parked.position.set(LAYOUT.pad.x + 3, pad.position.y + 1.6, LAYOUT.pad.z + 2); parked.rotation.y = Math.PI * 0.8; scene.add(parked);
  blockers.push({ x: parked.position.x, z: parked.position.z, r: 3.5 });

  // ---- camp: med-station, shop and scout ----
  const camp = new THREE.Group(); camp.position.copy(LAYOUT.camp); camp.position.y = heightAt(LAYOUT.camp.x, LAYOUT.camp.z); scene.add(camp);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(0xdfe6ee, { metalness: 0.3, roughness: 0.5 })); dome.position.set(-6, 0, -2); camp.add(dome);
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3, 0.4), glow(0x5fd4ff, 0.8)); door.position.set(-6, 1.5, 3.9); camp.add(door);
  blockers.push({ x: camp.position.x - 6, z: camp.position.z - 2, r: 6.3 });
  const med = new THREE.Group(); med.position.set(4, 0, -4); camp.add(med);
  med.add(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.4, 12), std(0x3a404c)));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 4, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x4dff9a, transparent: true, opacity: 0.25, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.y = 2.2; beam.name = 'medbeam'; med.add(beam);
  const cross = new THREE.Group(); cross.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.4, 0.2), glow(0x4dff9a, 2)), new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 0.2), glow(0x4dff9a, 2))); cross.position.set(0, 4.8, 0); cross.name = 'medcross'; med.add(cross);
  const stall = new THREE.Group(); stall.position.set(8, 0, 6); camp.add(stall);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 2), std(0x6b5545)); counter.position.y = 0.6; stall.add(counter);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 3), std(def.accent)); awn.position.set(0, 3.4, 0); stall.add(awn);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.4), std(0x3a404c)); p.position.set(2.6 * s, 1.7, 1.2); stall.add(p); }
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), glow([0xffcf4a, 0x5fd4ff, 0xff5c7a, 0x4dff9a][i], 1)); b.position.set(-1.8 + i * 1.2, 1.45, 0); stall.add(b); }
  blockers.push({ x: camp.position.x + 8, z: camp.position.z + 6, r: 3 });
  const camplight = new THREE.PointLight(0x9fdcff, 30, 25); camplight.position.set(0, 6, 0); camp.add(camplight);

  // ---- energy gate (opens with a code) ----
  const gate = new THREE.Group(); gate.position.set(0, heightAt(0, LAYOUT.gateZ), LAYOUT.gateZ); scene.add(gate);
  for (const s of [-1, 1]) { const pil = new THREE.Mesh(new THREE.BoxGeometry(2, 9, 2), std(0x3a404c, { metalness: 0.6 })); pil.position.set(9 * s, 4.5, 0); gate.add(pil); const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 2.2), glow(def.accent, 2)); lamp.position.set(9 * s, 9.2, 0); gate.add(lamp); }
  const field = new THREE.Mesh(new THREE.PlaneGeometry(16, 8.5), new THREE.MeshBasicMaterial({ color: def.accent, transparent: true, opacity: 0.45, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  field.position.y = 4.3; field.name = 'field'; gate.add(field);
  // walls either side of the gate, so the arena can only be reached through it
  const wallMat = std(new THREE.Color(def.ground).offsetHSL(0, 0, -0.2), { metalness: 0.2 });
  for (const s of [-1, 1]) for (let x = 12; x < R + 10; x += 6) { const w = makeAsteroid(4.2, x); w.material = wallMat; w.scale.set(1.3, 1.6, 1); place(w, x * s, LAYOUT.gateZ + (rng() - 0.5) * 2); }

  // ---- boss arena ----
  const arena = new THREE.Group(); arena.position.copy(LAYOUT.arena); arena.position.y = heightAt(LAYOUT.arena.x, LAYOUT.arena.z); scene.add(arena);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(18, 18.5, 0.3, 24), std(new THREE.Color(def.ground).offsetHSL(0, 0, -0.1), { metalness: 0.3 })); floor.position.y = 0.1; floor.receiveShadow = true; arena.add(floor);
  const aring = new THREE.Mesh(new THREE.TorusGeometry(17, 0.2, 6, 48), glow(def.accent, 1.6)); aring.rotation.x = Math.PI / 2; aring.position.y = 0.3; arena.add(aring);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, o = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 6, 6), std(0x3a404c)); o.position.set(Math.cos(a) * 19.5, 3, Math.sin(a) * 19.5); arena.add(o); const t = new THREE.Mesh(new THREE.OctahedronGeometry(0.7), glow(def.accent, 2)); t.position.set(Math.cos(a) * 19.5, 6.8, Math.sin(a) * 19.5); t.name = 'spin'; arena.add(t); }
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.6), new THREE.MeshStandardMaterial({ color: def.accent, emissive: def.accent, emissiveIntensity: 1.6, transparent: true, opacity: 0.9 }));
  crystal.position.set(0, 4, -8); crystal.name = 'crystal'; arena.add(crystal);

  return { scene, sun, heightAt, blockers, gate, field, arena, crystal, camp, med, stall, pad, props, rng, particles };
}

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// --------------------------------------------------------------------------- prop makers
const G = () => new THREE.Group();
const add = (g, m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
export const PROP = {
  desert(def, s, rng) {
    if (rng() < 0.4) { const g = G(); const h = 3 + rng() * 4; add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, h, 7), std(0x7f9a4a)), 0, h / 2, 0); if (rng() < 0.7) { const arm = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.35, 1.8, 6), std(0x7f9a4a)), 0.7, h * 0.6, 0); arm.rotation.z = -0.4; } return { mesh: g, block: 0.9 }; }
    if (rng() < 0.15) { const g = G(); const hull = add(g, new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, 8, 7), std(0x8a8f99, { metalness: 0.5 })), 0, 1, 0); hull.rotation.z = 1.3; add(g, new THREE.Mesh(new THREE.BoxGeometry(5, 0.3, 2), std(0x7a7f88)), 1, 0.3, 2).rotation.y = 0.4; return { mesh: g, block: 4 }; }
    const r = makeAsteroid(1 + rng() * 2.5); r.material = std(0xb07a48); r.scale.y = 0.6; return { mesh: r, block: 1.6 };
  },
  ice(def, s, rng) {
    if (rng() < 0.55) { const g = G(); for (let i = 0; i < 3; i++) { const h = 3 + rng() * 6, sp = add(g, new THREE.Mesh(new THREE.ConeGeometry(0.7 + rng(), h, 5), std(0xbfe8ff, { roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.9 })), (rng() - 0.5) * 2, h / 2, (rng() - 0.5) * 2); sp.rotation.z = (rng() - 0.5) * 0.4; } return { mesh: g, block: 1.8 }; }
    const r = makeAsteroid(1.2 + rng() * 2); r.material = std(0xf4fbff); return { mesh: r, block: 1.8 };
  },
  forest(def, s, rng) {
    if (rng() < 0.65) { const g = G(), h = 6 + rng() * 9; add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.1, h, 7), std(0x5a4030)), 0, h / 2, 0); for (let i = 0; i < 3; i++) add(g, new THREE.Mesh(new THREE.IcosahedronGeometry(2.6 - i * 0.5, 0), std(new THREE.Color(0x3f7f3a).offsetHSL(rng() * 0.05, 0, rng() * 0.1))), 0, h + i * 1.6, 0); return { mesh: g, block: 1.3 }; }
    const g = G(); add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.2, 6), std(0xeee6cc)), 0, 0.6, 0); add(g, new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), std(rng() < 0.5 ? 0xff5a5a : 0xb6ff6a)), 0, 1.1, 0); return { mesh: g, block: 0.6 };
  },
  lava(def, s, rng) {
    if (rng() < 0.3) { const p = new THREE.Mesh(new THREE.CircleGeometry(2 + rng() * 2, 10), glow(0xff5a1f, 1.6)); p.rotation.x = -Math.PI / 2; p.position.y = 0.1; const g = G(); g.add(p); return { mesh: g, block: 0 }; }
    const r = makeAsteroid(1.2 + rng() * 2.6); r.material = std(0x2a1d1a); r.scale.y = 1 + rng(); return { mesh: r, block: 1.8 };
  },
  cloud(def, s, rng) {
    const g = G(); for (let i = 0; i < 4; i++) add(g, new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + rng() * 1.4, 1), std(0xffffff, { roughness: 1 })), (rng() - 0.5) * 3, 0.6 + rng(), (rng() - 0.5) * 3);
    if (rng() < 0.3) { const h = 6 + rng() * 6; add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, h, 8), std(0xe8e0ff)), 0, h / 2, 0); add(g, new THREE.Mesh(new THREE.SphereGeometry(1.3, 10, 8), glow(def.accent, 1.2)), 0, h + 1, 0); }
    return { mesh: g, block: 2 };
  },
  scrap(def, s, rng) {
    const g = G(); const m = std(new THREE.Color(0x6b5545).offsetHSL(0, 0, (rng() - 0.5) * 0.2), { metalness: 0.6 });
    for (let i = 0; i < 4; i++) { const b = add(g, new THREE.Mesh(new THREE.BoxGeometry(1 + rng() * 2, 0.5 + rng() * 1.5, 1 + rng() * 2), m), (rng() - 0.5) * 3, 0.5 + i * 0.5, (rng() - 0.5) * 3); b.rotation.set(rng(), rng(), rng()); }
    if (rng() < 0.25) { add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 7, 5), std(0x3a404c)), 0, 3.5, 0); add(g, new THREE.Mesh(new THREE.SphereGeometry(0.3), glow(0xffd23f, 3)), 0, 7.2, 0); }
    return { mesh: g, block: 2 };
  },
  ocean(def, s, rng) {
    const g = G(), h = 5 + rng() * 4; const tr = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, h, 6), std(0x8a6a4a)), 0, h / 2, 0); tr.rotation.z = (rng() - 0.5) * 0.4;
    for (let i = 0; i < 5; i++) { const l = add(g, new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 0.8), std(0x3f9f5a)), Math.cos(i * 1.26) * 1.3, h, Math.sin(i * 1.26) * 1.3); l.rotation.y = -i * 1.26; l.rotation.z = -0.35; }
    return { mesh: g, block: 0.8 };
  },
  crystal(def, s, rng) {
    const g = G(); const col = [0xb98cff, 0xff8cff, 0x8cd8ff][Math.floor(rng() * 3)];
    for (let i = 0; i < 4; i++) { const h = 2 + rng() * 6, c = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0, 0.6 + rng() * 0.6, h, 6), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6, flatShading: true, transparent: true, opacity: 0.85 })), (rng() - 0.5) * 2.5, h / 2, (rng() - 0.5) * 2.5); c.rotation.set((rng() - 0.5) * 0.6, 0, (rng() - 0.5) * 0.6); }
    return { mesh: g, block: 1.8 };
  },
  swamp(def, s, rng) {
    if (rng() < 0.5) { const g = G(); for (let i = 0; i < 3; i++) { const h = 0.6 + rng() * 1.6; add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h, 5), std(0xd8e0c0)), i * 0.6 - 0.6, h / 2, rng() - 0.5); add(g, new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), glow(0xc9ff4a, 1.4)), i * 0.6 - 0.6, h, rng() - 0.5); } return { mesh: g, block: 0.5 }; }
    const g = G(), h = 5 + rng() * 5; add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, h, 6), std(0x2f2a20)), 0, h / 2, 0);
    for (let i = 0; i < 3; i++) { const b = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 2.5, 4), std(0x2f2a20)), 0, h * (0.5 + i * 0.15), 0); b.rotation.z = 1 + rng(); b.rotation.y = rng() * 6; }
    return { mesh: g, block: 1 };
  },
  canyon(def, s, rng) {
    const g = G(), h = 6 + rng() * 14, w = 3 + rng() * 4; const m = std(new THREE.Color(def.ground).offsetHSL(0, 0, (rng() - 0.5) * 0.12));
    for (let i = 0; i < 4; i++) add(g, new THREE.Mesh(new THREE.CylinderGeometry(w * (1 - i * 0.12), w * (1.05 - i * 0.12), h / 4, 7), m), 0, h / 8 + i * h / 4, 0).rotation.y = i;
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(w * 0.7, w * 0.6, 0.6, 7), std(def.accent)), 0, h + 0.3, 0);
    return { mesh: g, block: w };
  },
  mushroom(def, s, rng) {
    const g = G(), h = 2 + rng() * 9, r = 1 + h * 0.35, col = [0xff7ad8, 0x7ad8ff, 0xb6ff6a][Math.floor(rng() * 3)];
    add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.25 + h * 0.04, 0.35 + h * 0.06, h, 8), std(0xeee6dd)), 0, h / 2, 0);
    add(g, new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.5, flatShading: true })), 0, h - 0.2, 0);
    return { mesh: g, block: 0.6 + h * 0.05 };
  },
  moon(def, s, rng) {
    if (rng() < 0.5) { const g = G(), r = 3 + rng() * 5; const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.8, 6, 18), std(new THREE.Color(def.ground).offsetHSL(0, 0, -0.08))); ring.rotation.x = Math.PI / 2; ring.scale.z = 0.6; ring.position.y = 0.1; g.add(ring); return { mesh: g, block: 0 }; }
    const rock = makeAsteroid(1 + rng() * 2.5); rock.material = std(new THREE.Color(def.ground).offsetHSL(0, 0, -0.15)); return { mesh: rock, block: 1.6 };
  },
  jungle(def, s, rng) {
    const g = G(), h = 7 + rng() * 10; add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, h, 6), std(0x4a3a24)), 0, h / 2, 0);
    for (let i = 0; i < 7; i++) { const l = add(g, new THREE.Mesh(new THREE.ConeGeometry(0.9, 4, 4), std(new THREE.Color(def.ground).offsetHSL(rng() * 0.04, 0.1, 0.08))), Math.cos(i) * 1.6, h - 0.5, Math.sin(i) * 1.6); l.rotation.z = Math.cos(i) * 1.1; l.rotation.x = Math.sin(i) * 1.1; }
    if (rng() < 0.4) add(g, new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), glow(def.accent, 1.5)), 0.6, h - 1.4, 0.4);
    return { mesh: g, block: 0.9 };
  },
  ruins(def, s, rng) {
    const g = G(), m = std(new THREE.Color(def.ground).offsetHSL(0, -0.05, 0.08));
    if (rng() < 0.5) { const h = 3 + rng() * 6; add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, h, 10), m), 0, h / 2, 0); add(g, new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 2), m), 0, h + 0.25, 0); if (rng() < 0.5) add(g, new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), glow(def.accent, 1.6)), 0, h * 0.6, 0.82); return { mesh: g, block: 1 }; }
    for (let i = 0; i < 3; i++) { const b = add(g, new THREE.Mesh(new THREE.BoxGeometry(2 + rng() * 2, 0.8, 1.2), m), (rng() - 0.5) * 3, 0.4 + i * 0.1, (rng() - 0.5) * 3); b.rotation.y = rng() * 3; }
    return { mesh: g, block: 2 };
  },
  neon(def, s, rng) {
    const g = G(), h = 6 + rng() * 16, w = 2 + rng() * 3;
    add(g, new THREE.Mesh(new THREE.BoxGeometry(w, h, w), std(0x1a1828, { metalness: 0.7, roughness: 0.3 })), 0, h / 2, 0);
    for (let y = 2; y < h; y += 2.5) add(g, new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.25, w + 0.05), glow(rng() < 0.5 ? def.accent : 0xff2ad0, 1.8)), 0, y, 0);
    return { mesh: g, block: w * 0.75 };
  },
  station(def, s, rng) {
    const g = G();
    if (rng() < 0.5) { add(g, new THREE.Mesh(new THREE.BoxGeometry(3, 3 + rng() * 4, 3), std(0x2a2d36, { metalness: 0.7 })), 0, 2.5, 0); add(g, new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.3, 3.1), glow(0xff3b5c, 1.8)), 0, 1.2, 0); return { mesh: g, block: 2.3 }; }
    const p = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 10, 8), std(0x4a4f5a, { metalness: 0.7 })), 0, 1, 0); p.rotation.z = Math.PI / 2; return { mesh: g, block: 1.5 };
  },
};

/** Energy generator pylon that powers the boss arena's shield (sector 2 and 3). */
export function makeGenerator(color) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 0.8, 8), std(0x3a404c, { metalness: 0.6 })); base.position.y = 0.4; g.add(base);
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 4, 8), std(0x5a6070, { metalness: 0.6 })); col.position.y = 2.8; g.add(col);
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2 })); core.position.y = 5.4; core.name = 'core'; g.add(core);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 30, 6, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.y = 20; beam.name = 'beam'; g.add(beam);
  const light = new THREE.PointLight(color, 20, 18); light.position.y = 5.4; light.name = 'light'; g.add(light);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
