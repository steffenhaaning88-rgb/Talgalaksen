// The 3D view of the colony on Nova Terra: a reddish plain, the lander and
// habitat in the middle, and a slot for every building the missions add.
import * as THREE from 'three';
import { fbm, makeAsteroid } from '../shared/three/models.js';
import { makeKadet } from '../shared/three/characters.js';
import { makeRobot, tickRobot } from '../shared/three/models.js';
import { ROBOTS } from '../shared/theme.js';
import { createPost, makeSky, makeParticles, makeGroundDetail } from '../shared/three/fx.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.2, flatShading: true, ...o });
const glow = (color, i = 1.5) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: i });
export const TILE = 2;
// where each building goes (tile coordinates from the centre)
export const SLOTS = { pad: [-9, -6], solar: [8, -7], ice: [10, 4], algae: [-4, 8], dome: [-11, 6], rover: [4, 9], lab: [0, -11], weather: [15, -1], truss: [0, 0], insul: [0, 0], siren: [-15, -2], lamps: [0, 0] };

export function buildColony(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const post = createPost(renderer, { strength: 0.45, radius: 0.45, threshold: 0.88 });
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xe9a77a); scene.fog = new THREE.Fog(0xe9a77a, 90, 240);
  scene.add(makeSky(0x8a6a9a, 0xe9a77a, { sunSize: 1, sunDir: new THREE.Vector3(0.5, 0.45, 0.4), radius: 280 }));
  const dust = makeParticles('dust', 0xf0c8a0, 600, 120); scene.add(dust);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.5, 600);
  scene.add(new THREE.HemisphereLight(0xfff0e0, 0x8a4a30, 1.5));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.4); sun.position.set(40, 60, 25); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, far: 200 }); scene.add(sun);
  // ground
  const geo = new THREE.PlaneGeometry(300, 300, 120, 120); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, cols = [], a = new THREE.Color(0xc0643a), b = new THREE.Color(0x9a4a2a), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), d = Math.hypot(x, z), n = fbm(x * 0.04, 0, z * 0.04, 7); pos.setY(i, d < 40 ? 0 : (n - 0.4) * 10 + (d - 40) * 0.12); c.copy(a).lerp(b, fbm(x * 0.15, 1, z * 0.15, 8)); cols.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 })); ground.receiveShadow = true; scene.add(ground);
  scene.add(makeGroundDetail('pebble', 0x8a4a2a, () => 0, { count: 2500, radius: 70, avoid: (x, z) => Math.hypot(x, z) < 8 }));
  for (let i = 0; i < 60; i++) { const r = makeAsteroid(0.6 + Math.random() * 2.5); r.material = std(0x8a4a2a); const ang = Math.random() * 6.28, d = 30 + Math.random() * 60; r.position.set(Math.cos(ang) * d, 0.2, Math.sin(ang) * d); r.scale.y = 0.6; r.castShadow = true; scene.add(r); }
  // two moons in the sky
  for (const [r, x, y, col] of [[14, -120, 70, 0xf5e6d0], [6, -60, 95, 0xd8c8ff]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), new THREE.MeshBasicMaterial({ color: col, fog: false })); m.position.set(x, y, -220); scene.add(m); }
  // lander + habitat in the centre
  const base = new THREE.Group(); scene.add(base);
  const hab = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 7, 16), std(0xeef2f6)); hab.rotation.z = Math.PI / 2; hab.position.set(0, 3.2, 0); base.add(hab);
  for (const s of [-1, 1]) { const cap = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), std(0xd8dee6)); cap.rotation.z = s * Math.PI / 2; cap.position.set(-3.5 * s, 3.2, 0); base.add(cap); }
  for (let i = 0; i < 4; i++) { const w = new THREE.Mesh(new THREE.CircleGeometry(0.5, 12), glow(0x9fdcff, 1)); w.position.set(-2.4 + i * 1.6, 4.2, 3.22); base.add(w); }
  const lander = new THREE.Group(); lander.position.set(0, 0, -8); base.add(lander);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 6, 8), std(0xdfe6ee)); cone.position.y = 5.5; lander.add(cone);
  for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.4), std(0x5a6070)); const a2 = i * Math.PI / 2 + 0.78; l.position.set(Math.cos(a2) * 1.8, 1.6, Math.sin(a2) * 1.8); l.rotation.set(Math.sin(a2) * 0.35, 0, -Math.cos(a2) * 0.35); lander.add(l); }
  base.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  const buildings = {}, crew = [], fx = [];
  function slotPos(id) { const [x, z] = SLOTS[id]; return new THREE.Vector3(x * TILE, 0, z * TILE); }

  /** Add a building. `opts` lets the pad use the rectangle the child built. */
  function addBuilding(id, opts = {}) {
    if (buildings[id]) scene.remove(buildings[id]);
    const g = new THREE.Group(), p = slotPos(id); g.position.copy(p);
    if (id === 'pad') {
      const l = opts.l || 4, w = opts.w || 3;
      for (let i = 0; i < l; i++) for (let j = 0; j < w; j++) { const t = new THREE.Mesh(new THREE.BoxGeometry(TILE * 0.96, 0.2, TILE * 0.96), std((i + j) % 2 ? 0x5a6070 : 0x6b7280, { metalness: 0.6 })); t.position.set((i - (l - 1) / 2) * TILE, 0.1, (j - (w - 1) / 2) * TILE); g.add(t); }
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.25), glow(0xffcf4a, 2)); lamp.position.set(x * l * TILE / 2, 0.4, z * w * TILE / 2); g.add(lamp); }
    } else if (id === 'solar') {
      for (let i = 0; i < 6; i++) { const p2 = new THREE.Group(); p2.position.set((i % 3) * 3.2 - 3.2, 0, Math.floor(i / 3) * 3.4 - 1.7); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4), std(0x5a6070)); pole.position.y = 0.7; p2.add(pole);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 1.8), new THREE.MeshStandardMaterial({ color: 0x1a3a7a, metalness: 0.8, roughness: 0.2, emissive: 0x0a1a40 })); panel.position.y = 1.5; panel.rotation.x = -0.5; p2.add(panel); g.add(p2); }
      const bat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.2), std(0x3a404c, { metalness: 0.6 })); bat.position.set(5.6, 0.7, 0); g.add(bat); const led = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 0.05), glow(0x4dff9a, 2)); led.position.set(5.6, 1.1, 0.62); g.add(led);
    } else if (id === 'ice') {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.2, 7, 8), std(0xd8dee6)); tower.position.y = 3.5; g.add(tower);
      const drill = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 8), std(0x5a6070)); drill.position.y = 0.2; drill.rotation.x = Math.PI; drill.name = 'drill'; g.add(drill);
      const tank = new THREE.Mesh(new THREE.SphereGeometry(1.8, 14, 10), new THREE.MeshStandardMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.75, roughness: 0.1 })); tank.position.set(3.2, 1.8, 0); g.add(tank);
    } else if (id === 'algae') {
      for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.4, 14), new THREE.MeshStandardMaterial({ color: 0x3fbf5a, emissive: 0x1f6f2a, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 })); t.position.set(i * 2.2 - 3.3, 1.7, 0); g.add(t);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.3, 14), std(0xd8dee6)); cap.position.set(i * 2.2 - 3.3, 3.5, 0); g.add(cap); }
    } else if (id === 'dome') {
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.2, 0.3, 24), std(0x6b4a30)); floor.position.y = 0.15; g.add(floor);
      for (let i = 0; i < 26; i++) { const pl = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1 + Math.random(), 6), std(0x4fae4a)); const a3 = Math.random() * 6.28, d = Math.random() * 5; pl.position.set(Math.cos(a3) * d, 0.8, Math.sin(a3) * d); g.add(pl); }
      const glass = new THREE.Mesh(new THREE.SphereGeometry(6.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.25, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false })); g.add(glass);
    } else if (id === 'rover') {
      const r = new THREE.Group(); r.name = 'roverBody'; g.add(r);
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 1.6), std(0xeef2f6)); body.position.y = 1; r.add(body);
      for (const x of [-0.9, 0, 0.9]) for (const z of [-0.9, 0.9]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.3, 10), std(0x2a2d36)); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.4, z); r.add(wh); }
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2), std(0x5a6070)); mast.position.set(0.8, 2, 0); r.add(mast); const cam = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.3), glow(0x5fd4ff, 1)); cam.position.set(0.8, 2.6, 0); r.add(cam);
      const garage = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 3.4), std(0xd8dee6)); garage.position.set(-4, 1.3, 0); g.add(garage);
    } else if (id === 'lab') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, 4), std(0xeef2f6)); box.position.y = 1.6; g.add(box);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(6.05, 0.4, 4.05), glow(0xb98cff, 1.2)); stripe.position.y = 2.6; g.add(stripe);
      const dish = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2.5), std(0xd8dee6, { side: THREE.DoubleSide })); dish.position.set(1.5, 4.6, 0); dish.rotation.x = Math.PI * 0.75; dish.name = 'dish'; g.add(dish);
    } else if (id === 'weather') {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 8), std(0xd8dee6)); mast.position.y = 4; g.add(mast);
      const cups = new THREE.Group(); cups.position.y = 8.2; cups.name = 'cups'; g.add(cups);
      for (let i = 0; i < 3; i++) { const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.06), std(0x5a6070)); arm.rotation.y = i * 2.09; arm.position.set(Math.cos(i * 2.09) * 0.7, 0, -Math.sin(i * 2.09) * 0.7); cups.add(arm);
        const cup = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6, 0, Math.PI), std(0xff7a2f)); cup.position.set(Math.cos(i * 2.09) * 1.4, 0, -Math.sin(i * 2.09) * 1.4); cup.rotation.y = i * 2.09; cups.add(cup); }
      const boxW = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1), std(0xeef2f6)); boxW.position.set(1.2, 0.7, 0); g.add(boxW);
      const scr = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.05), glow(0x5fd4ff, 1.4)); scr.position.set(1.2, 0.9, 0.52); g.add(scr);
    } else if (id === 'truss') {
      const m = std(0x8a93a3, { metalness: 0.7 });
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, x = Math.cos(a) * 6.5, z = Math.sin(a) * 5; const tri = new THREE.Group(); tri.position.set(x, 0, z); tri.rotation.y = -a;
        const beam = (x1, y1, x2, y2) => { const len = Math.hypot(x2 - x1, y2 - y1), b = new THREE.Mesh(new THREE.BoxGeometry(0.15, len, 0.15), m); b.position.set(0, (y1 + y2) / 2, (x1 + x2) / 2); b.rotation.x = -Math.atan2(x2 - x1, y2 - y1); tri.add(b); };
        beam(-1, 0, 1, 0.01); beam(-1, 0, 0, 5); beam(1, 0, 0, 5); g.add(tri); }
    } else if (id === 'insul') {
      const foil = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.45, 6.4, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xffcf4a, metalness: 0.9, roughness: 0.25, side: THREE.DoubleSide })); foil.rotation.z = Math.PI / 2; foil.position.y = 3.2; g.add(foil);
    } else if (id === 'siren') {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 9), std(0x5a6070)); t.position.y = 4.5; g.add(t);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.9, 12), std(0xeef2f6)); head.position.y = 9.4; g.add(head);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), glow(0xff5c7a, 2)); lamp.position.y = 10.2; lamp.name = 'beacon'; g.add(lamp);
      const sock = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.4, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xff7a2f, side: THREE.DoubleSide })); sock.rotation.z = Math.PI / 2; sock.position.set(1.4, 8, 0); sock.name = 'sock'; g.add(sock);
    } else if (id === 'lamps') {
      for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, r = 26; const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2), std(0x5a6070)); post.position.set(Math.cos(a) * r, 1.1, Math.sin(a) * r); g.add(post);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), glow(0xfff2b0, 2.2)); bulb.position.set(Math.cos(a) * r, 2.3, Math.sin(a) * r); g.add(bulb); }
    }
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.scale.setScalar(0.01); scene.add(g); buildings[id] = g;
    const t0 = performance.now(); fx.push(() => { const k = Math.min(1, (performance.now() - t0) / 700); g.scale.setScalar(0.01 + 0.99 * (1 - (1 - k) ** 3)); return k < 1; });
    return g;
  }

  /** Drive the rover to a tile (x, y) and back. */
  function driveRover([x, y]) {
    const r = buildings.rover?.getObjectByName('roverBody'); if (!r) return;
    const target = new THREE.Vector3(x * TILE, 0, -y * TILE), t0 = performance.now();
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.8), glow(0xffcf4a, 2)); marker.position.copy(buildings.rover.position).add(target).setY(1.2); scene.add(marker);
    fx.push(() => { const k = Math.min(1, (performance.now() - t0) / 2500); const e = k < 0.5 ? k * 2 : 2 - k * 2; r.position.copy(target).multiplyScalar(e); r.rotation.y = Math.atan2(target.x, target.z) - Math.PI / 2 + (k > 0.5 ? Math.PI : 0); marker.rotation.y += 0.05; if (k >= 1) scene.remove(marker); return k < 1; });
  }

  function addCrew(kadet, cls) {
    for (let i = 0; i < 3; i++) { const k = makeKadet({ cls: i ? ['pilot', 'mekaniker'][i - 1] : cls, color: [0x5fd4ff, 0xffb340, 0x7dff8a][i], tier: 1 }); k.root.scale.setScalar(0.9); scene.add(k.root); crew.push({ k, t: Math.random() * 10, home: new THREE.Vector3((i - 1) * 4, 0, 6), target: new THREE.Vector3() }); }
    const robot = makeRobot(ROBOTS.find((r) => r.id === kadet.robot) || ROBOTS[0]); robot.position.set(3, 0, 5); scene.add(robot); crew.robot = robot;
  }

  // camera: orbit around the base by dragging; wheel or pinch to zoom
  const cam = { yaw: 0.6, pitch: 0.75, dist: 70 }; let drag = null;
  canvas.addEventListener('pointerdown', (e) => (drag = { x: e.clientX, y: e.clientY }));
  addEventListener('pointerup', () => (drag = null));
  addEventListener('pointermove', (e) => { if (!drag) return; cam.yaw -= (e.clientX - drag.x) * 0.006; cam.pitch = Math.max(0.3, Math.min(1.35, cam.pitch + (e.clientY - drag.y) * 0.004)); drag = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('wheel', (e) => { cam.dist = Math.max(30, Math.min(120, cam.dist + e.deltaY * 0.05)); }, { passive: true });
  function resize() { renderer.setSize(innerWidth, innerHeight, false); post.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', resize); resize();
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    const dt = Math.min(0.05, clock.getDelta()), t = clock.elapsedTime;
    camera.position.set(Math.sin(cam.yaw) * Math.cos(cam.pitch) * cam.dist, Math.sin(cam.pitch) * cam.dist, Math.cos(cam.yaw) * Math.cos(cam.pitch) * cam.dist); camera.lookAt(0, 0, 0);
    for (const c of crew) { c.t -= dt; if (c.t < 0) { c.t = 3 + Math.random() * 5; const ids = Object.keys(buildings); const to = ids.length && Math.random() < 0.7 ? slotPos(pickOne(ids)).add(new THREE.Vector3(3, 0, 3)) : c.home; c.target.copy(to); }
      const p = c.k.root.position, d = c.target.clone().sub(p).setY(0), l = d.length(); if (l > 0.3) { p.addScaledVector(d.normalize(), Math.min(l, dt * 3)); c.k.root.rotation.y = Math.atan2(d.x, d.z); } c.k.animate(dt, l > 0.3 ? 0.6 : 0); }
    if (crew.robot) { crew.robot.userData.baseY = 0.3; tickRobot(crew.robot, t); }
    const drill = buildings.ice?.getObjectByName('drill'); if (drill) drill.rotation.y += dt * 8;
    const dish = buildings.lab?.getObjectByName('dish'); if (dish) dish.rotation.y = t * 0.5;
    const cups = buildings.weather?.getObjectByName('cups'); if (cups) cups.rotation.y += dt * 4;
    const beacon = buildings.siren?.getObjectByName('beacon'); if (beacon) beacon.material.emissiveIntensity = 1 + Math.max(0, Math.sin(t * 5)) * 2.5;
    const sock = buildings.siren?.getObjectByName('sock'); if (sock) sock.rotation.x = Math.sin(t * 3) * 0.15;
    for (let i = fx.length - 1; i >= 0; i--) if (!fx[i]()) fx.splice(i, 1);
    dust.userData.update(t, new THREE.Vector3(0, 0, 0));
    post.render(scene, camera);
  });
  const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
  return { addBuilding, driveRover, addCrew, buildings };
}
