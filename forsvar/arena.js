// The arena for Galakseforsvaret: a planet surface with the Kraftkerne (core) in
// the middle, the Fabrikator next to it and three portals where the Nul-Legion arrives.
import * as THREE from 'three';
import { fbm } from '../shared/three/models.js';
import { PROP } from '../eventyr/world.js';
import { makeSky, makeParticles, makeGroundDetail, envFor } from '../shared/three/fx.js';

export const ARENA_R = 62;
export const PORTALS = [0, 2.1, 4.2].map((a) => new THREE.Vector3(Math.cos(a) * 52, 0, Math.sin(a) * 52));

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.1, flatShading: true, ...o });
const glow = (color, i = 2) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: i });

export function buildArena(def) {
  const scene = new THREE.Scene();
  const dark = ['lava', 'station', 'swamp', 'crystal', 'scrap', 'mushroom', 'moon', 'neon'].includes(def.kind);
  const heightAt = (x, z) => { const d = Math.hypot(x, z); return d < ARENA_R ? 0 : (d - ARENA_R) * 0.6 + (fbm(x * 0.05, 0, z * 0.05, def.num) - 0.4) * 8; };
  // ground
  const geo = new THREE.PlaneGeometry(260, 260, 90, 90); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cols = [], a = new THREE.Color(def.ground).offsetHSL(0, 0, dark ? 0.1 : 0), b = a.clone().offsetHSL(0, 0.05, -0.1), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, heightAt(x, z)); c.copy(a).lerp(b, fbm(x * 0.07, 2, z * 0.07, def.num)); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground);
  // light & sky
  const sky = new THREE.Color(def.sky), horizon = sky.clone().lerp(new THREE.Color(def.ground), 0.15), zenith = dark ? sky.clone().multiplyScalar(0.35) : sky.clone().offsetHSL(0.02, 0.15, -0.18);
  scene.background = horizon.clone(); scene.add(makeSky(zenith, horizon, { sunSize: dark ? 0 : 1, sunDir: new THREE.Vector3(0.4, 0.55, 0.3), radius: 230 }));
  scene.fog = new THREE.Fog(horizon, 70, 210);
  const env = envFor(def);
  if (env.det) scene.add(makeGroundDetail(env.det[0], env.det[1], (x, z) => (Math.hypot(x, z) < ARENA_R ? 0 : 0), { count: env.det[0] === 'grass' ? 6000 : 1500, radius: ARENA_R - 1, avoid: (x, z) => Math.hypot(x, z) < 15 || PORTALS.some((p) => Math.hypot(p.x - x, p.z - z) < 6) }));
  const particles = env.part ? makeParticles(env.part[0], env.part[1], 450, 70) : null; if (particles) scene.add(particles);
  scene.add(new THREE.HemisphereLight(dark ? 0xaabbee : 0xffffff, def.ground, dark ? 2.0 : 1.4));
  const sun = new THREE.DirectionalLight(0xfff0e0, 2.3); sun.position.set(30, 60, 20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, far: 200 }); scene.add(sun);
  // props outside the arena
  let seed = def.num * 31; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    const ang = rng() * Math.PI * 2, r = ARENA_R - 4 + rng() * 40, x = Math.cos(ang) * r, z = Math.sin(ang) * r;
    if (PORTALS.some((p) => p.distanceTo(new THREE.Vector3(x, 0, z)) < 12)) continue;
    const p = PROP[def.kind]?.(def, 1, rng); if (!p) continue;
    p.mesh.position.set(x, heightAt(x, z), z); p.mesh.rotation.y = rng() * 6; p.mesh.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(p.mesh);
  }
  // base floor
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(14, 14.5, 0.3, 12), std(0x3a404c, { metalness: 0.5 })); floor.position.y = 0.15; floor.receiveShadow = true; scene.add(floor);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(13.5, 0.15, 6, 48), glow(0x5fd4ff, 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.32; scene.add(ring);
  // the core
  const core = new THREE.Group(); scene.add(core);
  core.add(new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3, 1.2, 10), std(0x2a2f3a, { metalness: 0.6 })));
  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.5), new THREE.MeshStandardMaterial({ color: 0x5fd4ff, emissive: 0x5fd4ff, emissiveIntensity: 1.8, transparent: true, opacity: 0.9 })); crystal.position.y = 3.2; crystal.name = 'crystal'; core.add(crystal);
  const rings = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.2 + i * 0.4, 0.07, 6, 32), glow(0x5fd4ff, 2)); r.position.y = 3.2; core.add(r); rings.push(r); }
  const coreLight = new THREE.PointLight(0x5fd4ff, 60, 30); coreLight.position.y = 4; core.add(coreLight);
  // fabrikator terminal
  const fab = new THREE.Group(); fab.position.set(6, 0, 5); fab.rotation.y = -0.8; scene.add(fab);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 1.2), std(0x3a404c, { metalness: 0.5 })); desk.position.y = 0.55; fab.add(desk);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 0.1), glow(0xffcf4a, 1.2)); screen.position.set(0, 1.9, -0.4); screen.rotation.x = -0.2; fab.add(screen);
  // portals
  const portals = PORTALS.map((p) => {
    const g = new THREE.Group(); g.position.copy(p); g.lookAt(0, 0, 0); scene.add(g);
    const fr = new THREE.Mesh(new THREE.TorusGeometry(4, 0.45, 8, 32), new THREE.MeshStandardMaterial({ color: 0x22252e, emissive: 0xff3b5c, emissiveIntensity: 0.9, metalness: 0.6, flatShading: true })); fr.position.y = 4.4; g.add(fr);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(3.6, 32), new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); disc.position.y = 4.4; disc.name = 'disc'; g.add(disc);
    return g;
  });
  return {
    scene, sun, heightAt, core, crystal, rings, fab, portals, particles,
    animate(t, coreHurt = 0, at = null) {
      particles?.userData.update(t, at);
      crystal.rotation.y = t; crystal.position.y = 3.2 + Math.sin(t * 2) * 0.2;
      rings.forEach((r, i) => { r.rotation.x = t * (0.6 + i * 0.3); r.rotation.y = t * (0.4 + i * 0.2); });
      crystal.material.emissive.setHex(coreHurt > 0 ? 0xff3b5c : 0x5fd4ff);
      portals.forEach((p, i) => { const d = p.getObjectByName('disc'); d.rotation.z = t * (1 + i * 0.2); d.material.opacity = 0.45 + Math.sin(t * 3 + i) * 0.15; });
    },
  };
}

/** Energy wall mesh (4 m wide). */
export function makeWall() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.6, 0.4), std(0x3a404c, { metalness: 0.6 })); p.position.set(2 * s, 1.3, 0); g.add(p); }
  const f = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 0.25), new THREE.MeshStandardMaterial({ color: 0x5fd4ff, emissive: 0x5fd4ff, emissiveIntensity: 0.8, transparent: true, opacity: 0.55 })); f.position.y = 1.2; f.name = 'field'; g.add(f);
  return g;
}
/** Auto-turret mesh. `head` turns toward the target. */
export function makeTurret() {
  const g = new THREE.Group();
  g.add(Object.assign(new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 1, 8), std(0x3a404c, { metalness: 0.6 })), {}));
  g.children[0].position.y = 0.5;
  const head = new THREE.Group(); head.position.y = 1.4; head.name = 'head'; g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), std(0x5a6070, { metalness: 0.6 })));
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.2, 6), std(0x22262e)); b.rotation.x = Math.PI / 2; b.position.set(0.2 * s, 0, 0.7); head.add(b); }
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.15), glow(0x4dff9a, 3)); eye.position.set(0, 0.25, 0.45); head.add(eye);
  return g;
}
