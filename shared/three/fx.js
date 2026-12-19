// Shared visual polish: bloom post-processing, gradient skies, floating
// particles, ground details, animated liquids and impact effects.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const lowEnd = typeof navigator !== 'undefined' && ((navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) < 820) || (navigator.hardwareConcurrency || 8) <= 2);
let quality = (() => { try { return localStorage.getItem('talgalaksen_quality') || (lowEnd ? 'lav' : 'høj'); } catch { return 'høj'; } })();
export const getQuality = () => quality;
export function setQuality(q) { quality = q; try { localStorage.setItem('talgalaksen_quality', q); } catch { /* ignore */ } }

/** Bloom: bright things (lasers, crystals, neon, engines) glow softly. */
export function createPost(renderer, { strength = 0.55, radius = 0.5, threshold = 0.82 } = {}) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (quality === 'lav') return { render: (s, c) => renderer.render(s, c), setSize() {}, enabled: false };
  const size = renderer.getSize(new THREE.Vector2());
  const composer = new EffectComposer(renderer);
  const rp = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), strength, radius, threshold);
  composer.addPass(rp); composer.addPass(bloom); composer.addPass(new OutputPass());
  return {
    enabled: true, bloom,
    render(scene, camera) { rp.scene = scene; rp.camera = camera; composer.render(); },
    setSize(w, h) { composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); },
  };
}

/** A big sphere with a vertical colour gradient (and optional sun glow) instead of a flat background colour. */
export function makeSky(top, bottom, { sunDir = new THREE.Vector3(0.4, 0.5, -0.6), sunColor = 0xfff2d0, sunSize = 0.0, radius = 420 } = {}) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(top) }, bottom: { value: new THREE.Color(bottom) }, sunDir: { value: sunDir.clone().normalize() }, sunColor: { value: new THREE.Color(sunColor) }, sunSize: { value: sunSize } },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir; uniform vec3 sunColor; uniform float sunSize; varying vec3 vDir;
      void main(){ float h = clamp(vDir.y * 0.5 + 0.5, 0.0, 1.0); vec3 c = mix(bottom, top, smoothstep(0.42, 0.95, h));
        float s = max(dot(normalize(vDir), sunDir), 0.0); c += sunColor * (pow(s, 600.0) * 4.0 * sunSize + pow(s, 12.0) * 0.25 * sunSize);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), mat); m.renderOrder = -1; m.frustumCulled = false;
  return m;
}

/** Slowly drifting particles around a point: dust, snow, spores, embers or fireflies. */
export function makeParticles(kind, color = 0xffffff, count = 400, spread = 60) {
  const geo = new THREE.BufferGeometry(), p = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) { p.set([(Math.random() - 0.5) * spread, Math.random() * 18, (Math.random() - 0.5) * spread], i * 3); seed[i] = Math.random() * 100; }
  geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const fall = { snow: -1.2, dust: -0.15, ember: 1.4, spore: 0.3, firefly: 0.05 }[kind] ?? 0;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: kind === 'dust' || kind === 'snow' ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, color: { value: new THREE.Color(color) }, center: { value: new THREE.Vector3() }, fall: { value: fall }, spread: { value: spread }, size: { value: kind === 'snow' ? 7 : kind === 'firefly' ? 9 : 5 } },
    vertexShader: `uniform float time; uniform vec3 center; uniform float fall; uniform float spread; uniform float size; attribute float seed; varying float vA;
      void main(){ vec3 p = position; p.y = mod(p.y + fall * time + 18.0, 18.0); p.x += sin(time * 0.6 + seed) * 1.5; p.z += cos(time * 0.5 + seed * 1.3) * 1.5;
        p.xz = center.xz + mod(p.xz - center.xz + spread * 0.5, spread) - spread * 0.5; p.y += center.y - 2.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_PointSize = size * (40.0 / -mv.z); gl_Position = projectionMatrix * mv; vA = 0.55 + 0.45 * sin(time * 2.0 + seed); }`,
    fragmentShader: 'uniform vec3 color; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(color, (1.0 - d * 2.0) * vA * 0.8); }',
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false;
  pts.userData.update = (t, c) => { mat.uniforms.time.value = t; if (c) mat.uniforms.center.value.copy(c); };
  return pts;
}

/** Thousands of tiny instanced details (grass tufts, pebbles, ice shards) scattered over a height function. */
export function makeGroundDetail(kind, color, heightAt, { count = 2500, radius = 90, avoid = () => false } = {}) {
  let geo;
  if (kind === 'grass') { geo = new THREE.ConeGeometry(0.05, 0.55, 3); geo.translate(0, 0.27, 0); }
  else if (kind === 'shard') { geo = new THREE.ConeGeometry(0.15, 0.7, 4); geo.translate(0, 0.3, 0); }
  else { geo = new THREE.DodecahedronGeometry(0.22, 0); }
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true });
  const mesh = new THREE.InstancedMesh(geo, mat, count), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3(), col = new THREE.Color();
  let n = 0;
  for (let i = 0; i < count * 3 && n < count; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * radius, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (avoid(x, z)) continue;
    const k = 0.6 + Math.random() * (kind === 'grass' ? 0.8 : 0.9);
    pos.set(x, heightAt(x, z), z); q.setFromEuler(new THREE.Euler((Math.random() - 0.5) * 0.4, Math.random() * 6.28, (Math.random() - 0.5) * 0.4)); s.set(k, k * (kind === 'grass' ? 0.8 + Math.random() : 1), k);
    m.compose(pos, q, s); mesh.setMatrixAt(n, m); mesh.setColorAt(n, col.set(color).offsetHSL(0, 0, (Math.random() - 0.5) * 0.15)); n++;
  }
  mesh.count = n; mesh.receiveShadow = true;
  return mesh;
}

/** Make a flat liquid plane wave gently (water or lava). */
export function animateLiquid(mesh) {
  const g = new THREE.PlaneGeometry(600, 600, 120, 120); mesh.geometry.dispose(); mesh.geometry = g;
  const base = g.attributes.position.array.slice();
  mesh.userData.update = (t) => {
    const a = g.attributes.position.array;
    for (let i = 0; i < a.length; i += 3) a[i + 2] = Math.sin(base[i] * 0.08 + t * 1.2) * 0.25 + Math.cos(base[i + 1] * 0.07 + t * 0.9) * 0.25;
    g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  };
}

/** An expanding ring on the ground or in the air (hits, explosions, landings). */
export function shockwave(scene, at, color = 0xffffff, size = 6, dur = 0.5) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.6, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.position.copy(at); m.rotation.x = -Math.PI / 2; scene.add(m);
  const light = new THREE.PointLight(color, 40, size * 3); light.position.copy(at).add(new THREE.Vector3(0, 1, 0)); scene.add(light);
  let t = 0;
  return { update(dt) { t += dt; const k = t / dur; m.scale.setScalar(1 + k * size); m.material.opacity = 1 - k; light.intensity = 40 * (1 - k); if (k >= 1) { scene.remove(m, light); m.geometry.dispose(); return false; } return true; } };
}

/** Which ground details and air particles suit a planet kind. */
export function envFor(def) {
  const det = { forest: ['grass', 0x7ab85a], jungle: ['grass', 0x5aa85a], swamp: ['grass', 0x7a8a5a], mushroom: ['grass', 0x8a7aaa], ocean: ['grass', 0x7aba7a], ice: ['shard', 0xdff4ff], crystal: ['shard', def.accent], desert: ['pebble', 0xb08050], canyon: ['pebble', 0x8a3a20], moon: ['pebble', 0x6a6a74], scrap: ['pebble', 0x5a4a40], ruins: ['pebble', 0x9a8a60], lava: ['pebble', 0x241818] }[def.kind];
  const part = { desert: ['dust', 0xf0d0a0], canyon: ['dust', 0xf0b080], moon: ['dust', 0xcfd0e0], ruins: ['dust', 0xf0e0b0], scrap: ['dust', 0xb09070], ice: ['snow', 0xffffff], forest: ['firefly', 0xd8ff6a], jungle: ['firefly', 0xfff27a], swamp: ['spore', def.accent], mushroom: ['spore', def.accent], lava: ['ember', 0xff7a2a], crystal: ['firefly', def.accent], cloud: ['spore', 0xffffff], station: ['firefly', def.accent], neon: ['firefly', def.accent], ocean: ['spore', 0xcff8ff] }[def.kind];
  return { det, part };
}
