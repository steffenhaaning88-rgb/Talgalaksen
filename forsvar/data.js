// Galakseforsvaret: weapons, buildings, blueprint topics, enemy waves.
import { PLANETS } from '../shared/theme.js';

/**
 * Weapons. `topic(grade)` is the math the blueprint asks for (so every weapon trains something).
 * dmg per hit, rate = seconds between shots, pack = ammo per ammo pack, cost = ⚡ per pack.
 */
export const WEAPONS = [
  { id: 'blaster', name: 'Grundblaster', key: 1, dmg: 13, rate: 0.32, spread: 0.004, pellets: 1, ammo: Infinity, color: 0x5fd4ff, desc: 'Uendelige skud. Svag, men altid klar.' },
  { id: 'plasma', name: 'Plasmariffel', key: 2, dmg: 10, rate: 0.09, spread: 0.018, pellets: 1, auto: true, pack: 60, cost: 6, color: 0x4dff9a, steps: 4,
    topic: (g) => (g <= 3 ? 'plus' : g === 4 ? 'gange' : 'brok'), desc: 'Skyder hurtigt, så længe du holder knappen nede.' },
  { id: 'spred', name: 'Spredekanon', key: 3, dmg: 9, rate: 0.8, spread: 0.09, pellets: 8, pack: 10, cost: 6, color: 0xffcf4a, steps: 5,
    topic: (g) => (g <= 4 ? 'gange' : g === 5 ? 'decimal' : 'negative'), desc: 'Rammer mange fjender tæt på.' },
  { id: 'ion', name: 'Ionlanse', key: 4, dmg: 75, rate: 1.1, spread: 0, pellets: 1, pierce: true, pack: 8, cost: 8, color: 0xb98cff, steps: 6,
    topic: (g) => (g <= 3 ? 'minus' : g === 4 ? 'division' : 'procent'), desc: 'Gennemborer alle fjender på en lige linje.' },
  { id: 'nova', name: 'Nova-granater', key: 5, dmg: 90, rate: 0.9, radius: 6, pack: 3, cost: 8, color: 0xff5c7a, steps: 6, grenade: true,
    topic: (g) => (g <= 3 ? 'blandet' : g === 4 ? 'blandet' : 'ligning'), desc: 'Kastes og eksploderer i et stort område.' },
];

/** Things you can build. Barricade cost is solved as a geometry/multiplication problem at grade 5+ (see main.js). */
export const BUILDS = [
  { id: 'mur', name: 'Energimur', cost: 10, hp: 220, desc: 'Blokerer fjender på jorden. Dronerne flyver over.' },
  { id: 'kanon', name: 'Auto-kanon', cost: 25, hp: 140, dmg: 7, rate: 0.35, range: 20, desc: 'Skyder selv på fjender i nærheden.' },
];
export const SHOP = { medpak: { name: 'Medpakke', cost: 8 }, repair: { name: 'Reparér kernen (+25 %)', cost: 15 } };

/** ⚡ for a right answer, by difficulty. A streak of 3+ gives +1, 6+ gives +2. */
export const ENERGY = { easy: 3, medium: 4, hard: 6 };

// enemy types: shape for makeEnemy, hp multiplier, speed, damage per hit, flying
export const ETYPES = {
  blob: { shape: 'blob', hp: 1, speed: 2.4, dmg: 6, r: 0.9 },
  crawler: { shape: 'crawler', hp: 0.8, speed: 3.6, dmg: 5, r: 0.9 },
  walker: { shape: 'walker', hp: 1.3, speed: 2.6, dmg: 8, r: 0.8 },
  drone: { shape: 'drone', hp: 0.9, speed: 3.1, dmg: 6, r: 0.8, fly: true },
  brute: { shape: 'brute', hp: 3.2, speed: 1.7, dmg: 16, r: 1.4 },
};

export const ARENAS = PLANETS.map((p) => ({ ...p, waves: 8 }));

/** The enemies of wave w (1-based) on arena n (1-based). */
export function waveList(n, w, waves) {
  const base = 30 + 14 * (n - 1);
  const list = [];
  const count = 5 + Math.round(w * 1.6 + n * 0.6);
  const pool = ['blob', 'crawler', ...(w >= 2 ? ['walker'] : []), ...(w >= 3 ? ['drone'] : []), ...(w >= 5 ? ['brute'] : [])];
  for (let i = 0; i < count; i++) list.push({ type: pool[Math.floor(Math.random() * pool.length)], hp: base * (1 + 0.12 * (w - 1)) });
  if (w === waves) list.push({ type: 'brute', boss: true, hp: base * 14 });
  return list;
}
