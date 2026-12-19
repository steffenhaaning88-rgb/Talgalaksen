// Game data for Galakse-Eventyret: enemies, bosses, gear, story.
import { PLANETS, CLASSES, ROBOTS } from '../shared/theme.js';
import { bondLevel } from '../shared/profile.js';

// [name, shape, colour, body colour] for the three enemy types on each planet, then the boss.
const ROSTER = {
  sandor: [['Sandhopper', 'blob', 0xffb347, 0xd9a35b], ['Nul-drone', 'drone', 0xff3b5c, 0x4a4036], ['Ørkenkravler', 'crawler', 0xff7a2f, 0x8a6a40], ['crawler', 0xff7a2f, 0xb08040]],
  frosthjem: [['Isklump', 'blob', 0x9fe8ff, 0xcfefff], ['Frost-drone', 'drone', 0x7fd4ff, 0x5a6b7a], ['Snemekanik', 'walker', 0x7fd4ff, 0xdfe7ef], ['brute', 0x7fd4ff, 0xbfdcef]],
  mosvang: [['Mosslim', 'blob', 0xb6ff6a, 0x5f9a4a], ['Barkkravler', 'crawler', 0xb6ff6a, 0x5a4030], ['Nul-vandrer', 'walker', 0xff3b5c, 0x45503f], ['brute', 0xb6ff6a, 0x4a5a30]],
  gloedekrater: [['Magmaklat', 'blob', 0xff7a1f, 0xff5a1f], ['Glødedrone', 'drone', 0xff5a1f, 0x3a2a2a], ['Lavakravler', 'crawler', 0xffb02e, 0x2a1a18], ['brute', 0xff5a1f, 0x3a2420]],
  skyhavn: [['Skydrone', 'drone', 0xffc6f0, 0xe8e0ff], ['Vindvandrer', 'walker', 0xff8ad8, 0xf0f0ff], ['Tordenklat', 'blob', 0xfff27a, 0xb8b0ff], ['drone', 0xffc6f0, 0xc8b8ff]],
  rustringen: [['Skrotkravler', 'crawler', 0xffd23f, 0x7a5a40], ['Rustvandrer', 'walker', 0xffd23f, 0x8a5a3a], ['Nul-drone Mk2', 'drone', 0xff3b5c, 0x5a5048], ['brute', 0xffd23f, 0x6b4a35]],
  dybhav: [['Vandklat', 'blob', 0x5ff0ff, 0x2f8fbf], ['Dykkerdrone', 'drone', 0x5ff0ff, 0x2a4a5a], ['Krabbekravler', 'crawler', 0xff6a4a, 0xc04a30], ['crawler', 0x5ff0ff, 0x1f5a7a]],
  krystalia: [['Krystalklat', 'blob', 0xe0b0ff, 0xb98cff], ['Prismedrone', 'drone', 0xffffff, 0x7a5aaf], ['Krystalvandrer', 'walker', 0xb98cff, 0x5a3f8f], ['walker', 0xff8cff, 0x9a6adf]],
  moerkemyr: [['Sumpslim', 'blob', 0xc9ff4a, 0x4a5a2a], ['Tågedrone', 'drone', 0xc9ff4a, 0x2a3326], ['Myrkravler', 'crawler', 0xc9ff4a, 0x3b4a2c], ['blob', 0xc9ff4a, 0x2f3f20]],
  kaos: [['Nul-soldat', 'walker', 0xff3b5c, 0x22252e], ['Nul-drone X', 'drone', 0xff3b5c, 0x1a1c22], ['Nul-kolos', 'brute', 0xff3b5c, 0x2a2d36], ['brute', 0xff3b5c, 0x101016]],
};

const BOSS_LINES = {
  sandor: 'Grrr! Ingen kadet har nogensinde regnet sig forbi mig i sandet!',
  frosthjem: 'Brrr … dine tal fryser til is, før de når mig!',
  mosvang: 'Mine rødder går dybere end din matematik, lille kadet.',
  gloedekrater: 'Min motor koger! Kan din hjerne holde varmen?',
  skyhavn: 'Stormen adlyder kun mig. Lad os se, om du kan regne i blæsten!',
  rustringen: 'Alt herude er mit skrot … også din krystal!',
  dybhav: 'Dybet er stille. Kun den, der regner rigtigt, kommer forbi.',
  krystalia: 'Mine krystaller synger falsk, når nogen regner forkert. Lad os høre dig.',
  moerkemyr: 'Hihihi … i tågen kan ingen se, om dit svar er rigtigt. Undtagen mig!',
  kaos: 'Så du har samlet ni krystaller. Imponerende. Men ingen besejrer KAOS!',
};

export const STORY_LINES = {
  arrive: {
    sandor: 'To sole brænder over Sandor. Nul-dronerne har gravet en Tal-Krystal ned et sted i ørkenen.',
    frosthjem: 'Alt er frosset på Frosthjem. Krystallens lys skinner svagt under isen.',
    mosvang: 'Kæmpetræerne på Mosvang hvisker. Noget har viklet sig om krystallen.',
    gloedekrater: 'Lavaen bobler. Pas på, hvor du træder!',
    skyhavn: 'Byen svæver over skyerne. Stormen hyler.',
    rustringen: 'Skrot så langt øjet rækker. Nul-Legionen har en base herude.',
    dybhav: 'Flydende byer på et hav uden ende. Krystallen ligger dybt nede.',
    krystalia: 'Krystallerne synger her. Én af dem synger falsk …',
    moerkemyr: 'Tågen er tæt. Følg de lysende svampe.',
    kaos: 'Kejserens rumstation. Den sidste krystal. Den sidste kamp.',
  },
  endings: {
    3: { title: 'Tre krystaller!', text: 'Hyperrumsmotorerne begynder at summe igen. Stjerneakademiet sender en hilsen: "Godt gået, kadet! Men Kejser Kaos har stadig syv krystaller …"' },
    6: { title: 'Halvvejs gennem galaksen', text: 'Seks krystaller lyser i dit lastrum. Nul-Legionen er i panik. Kejser Kaos har trukket sig tilbage til sit citadel.' },
    10: { title: 'Galaksen er reddet!', text: 'Kejser Kaos er besejret, og alle ti Tal-Krystaller er tilbage. Hyperrumsmotorerne brummer igen over hele galaksen. Du er nu en sand mester af Tal-Kraften!' },
  },
};

/** Enemy stats for a planet number 1–10 and type 0–2. Same rhythm as Tal-Riget: 2–3 hits for a normal enemy. */
export function enemiesFor(planet) {
  const n = planet.num, r = ROSTER[planet.id];
  return r.slice(0, 3).map(([name, shape, color, body], i) => ({
    name, shape, color, body, boss: false,
    hp: Math.round((32 + 30 * (n - 1)) * (1 + 0.22 * i)), atk: Math.round((7 + 5.5 * (n - 1)) * (1 + 0.12 * i)),
    xp: 14 + 11 * (n - 1) + 5 * i, credits: 6 + 6 * (n - 1) + 3 * i,
  }));
}
export function bossFor(planet) {
  const n = planet.num, [shape, color, body] = ROSTER[planet.id][3];
  return { name: planet.boss, shape, color, body, boss: true, focus: planet.focus, line: BOSS_LINES[planet.id],
    hp: Math.round((32 + 30 * (n - 1)) * 4.2), atk: Math.round((7 + 5.5 * (n - 1)) * 1.35), xp: 80 + 45 * n, credits: 40 + 30 * n,
    combo: n >= 7 ? 3 : 2, phase2: n === 10 };
}

const WNAMES = {
  stjerneridder: ['Øve-klinge', 'Plasmaklinge', 'Dobbeltklinge', 'Solklinge', 'Frostklinge', 'Stjerneklinge', 'Krystalklinge', 'Uendelighedsklinge'],
  pilot: ['Øve-blaster', 'Blaster', 'Tvillingeblaster', 'Solblaster', 'Frostriffel', 'Stjernekanon', 'Krystalriffel', 'Uendelighedskanon'],
  mekaniker: ['Øve-handske', 'Gnisthandske', 'Volthandske', 'Solhandske', 'Frosthandske', 'Stjernehandske', 'Krystalhandske', 'Uendelighedshandske'],
};
const ANAMES = ['Kadetdragt', 'Pilotdragt', 'Skjolddragt', 'Stjernerustning', 'Frostrustning', 'Kosmosrustning', 'Krystalrustning', 'Uendelighedsrustning'];
const PRICE = [0, 40, 110, 220, 380, 600, 900, 1300], WATK = [0, 4, 9, 15, 22, 30, 40, 52], AHP = [0, 12, 26, 44, 64, 88, 115, 150], ADEF = [0, 2, 4, 7, 10, 14, 18, 23];
/** The planet number you must have reached before a tier can be bought. */
export const tierReq = (t) => Math.max(1, Math.ceil(t * 1.25));
export const weapons = (cls) => WNAMES[cls].map((name, t) => ({ t, name, atk: WATK[t], price: PRICE[t], req: tierReq(t) }));
export const armors = () => ANAMES.map((name, t) => ({ t, name, hp: AHP[t], def: ADEF[t], price: PRICE[t], req: tierReq(t) }));
export const MEDKIT_PRICE = 15;

export const xpNeed = (level) => Math.round(40 * level ** 1.5);

/** The robot companion's bonus: { kind, level, text }. Each bond level adds a little. */
export function robotBonus(kadet) {
  const r = ROBOTS.find((x) => x.id === kadet?.robot), lv = r ? bondLevel(kadet.robotBond?.[r.id] || 0) : 0;
  const per = { atk: 2, hp: 8, def: 1, gold: 6, xp: 6 }[r?.bonus] || 0;
  const text = { atk: `+${per * lv} angreb`, hp: `+${per * lv} HP`, def: `+${per * lv} forsvar`, gold: `+${per * lv} % credits`, xp: `+${per * lv} % XP` }[r?.bonus] || '';
  return { kind: r?.bonus, level: lv, amount: per * lv, text };
}

export function heroStats(G, cls, kadet = null) {
  const c = CLASSES[cls] || CLASSES.stjerneridder, L = G.level - 1, rb = robotBonus(kadet);
  const add = (k) => (rb.kind === k ? rb.amount : 0);
  return {
    maxHp: 60 + c.bonusHp + L * 16 + AHP[G.armor] + add('hp'), atk: 14 + c.bonusAtk + L * 5 + WATK[G.weapon] + add('atk'), def: ADEF[G.armor] + Math.floor(L * 0.8) + add('def'),
    weapon: WNAMES[cls][G.weapon], armor: ANAMES[G.armor],
  };
}

export function newEventyr() {
  return { v: 1, level: 1, xp: 0, hp: null, credits: 25, weapon: 0, armor: 0, medkits: 2, unlocked: ['sandor'], crystals: [], bosses: [],
    planets: {}, at: { mode: 'space', planet: 'sandor' }, introSeen: false, endingsSeen: [], kills: 0 };
}
export const planetById = (id) => PLANETS.find((p) => p.id === id);
