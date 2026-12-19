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
  roedkloeft: [['Klippekravler', 'crawler', 0xffd27a, 0x8a3a20], ['Kløftdrone', 'drone', 0xffd27a, 0x5a2a1a], ['Stenvandrer', 'walker', 0xffd27a, 0x9a4a2a], ['brute', 0xffd27a, 0x7a3018]],
  svampeskov: [['Sporeklat', 'blob', 0xff7ad8, 0xc05aa8], ['Svampekravler', 'crawler', 0x7ad8ff, 0x5a4a7a], ['Lysdrone', 'drone', 0xff7ad8, 0x3a2a5a], ['blob', 0xff7ad8, 0x8a3a8a]],
  lunaris: [['Kratertusse', 'blob', 0x9fdcff, 0x8a8a96], ['Månedrone', 'drone', 0x9fdcff, 0x5a5a66], ['Støvkolos', 'brute', 0x9fdcff, 0x7a7a86], ['brute', 0x9fdcff, 0x6a6a76]],
  junglia: [['Lianeklat', 'blob', 0xffe14a, 0x3f8a4a], ['Junglekravler', 'crawler', 0xffe14a, 0x2f5a2a], ['Papegøjedrone', 'drone', 0xff5a3a, 0x2f6a3a], ['brute', 0xffe14a, 0x2a5a2a]],
  glasdyner: [['Glasklump', 'blob', 0x2fd0ff, 0x7fc4c4], ['Glasskorpion', 'crawler', 0x2fd0ff, 0x4a8a8a], ['Spejldrone', 'drone', 0x2fd0ff, 0x3a6a6a], ['crawler', 0x2fd0ff, 0x5aa8a8]],
  stormhjul: [['Lynklat', 'blob', 0xfff27a, 0xff9a5a], ['Vindvandrer', 'walker', 0xff8a3d, 0xe8d8ff], ['Tordendrone', 'drone', 0xfff27a, 0x8a6aaa], ['drone', 0xfff27a, 0xaa7a5a]],
  ruinia: [['Stenvogter', 'walker', 0x5fd4ff, 0xa89a6a], ['Ruinkravler', 'crawler', 0x5fd4ff, 0x8a7a4a], ['Runedrone', 'drone', 0x5fd4ff, 0x6a5a3a], ['brute', 0x5fd4ff, 0x8a7a5a]],
  frostspejl: [['Spejlklat', 'blob', 0xb98cff, 0xd8d0ff], ['Frostvandrer', 'walker', 0xb98cff, 0xc8c0ff], ['Isdrone', 'drone', 0xb98cff, 0x8a80cf], ['walker', 0xb98cff, 0xa8a0ef]],
  neonby: [['Neonvandrer', 'walker', 0x00f0ff, 0x2a2440], ['Neondrone', 'drone', 0xff2ad0, 0x1a1828], ['Gadekravler', 'crawler', 0x00f0ff, 0x2a2840], ['brute', 0x00f0ff, 0x1a1830]],
  marskalbasen: [['Minus-soldat', 'walker', 0x5fa8ff, 0x2a3040], ['Minus-drone', 'drone', 0x5fa8ff, 0x1a2030], ['Minus-kolos', 'brute', 0x5fa8ff, 0x2a3040], ['brute', 0x5fa8ff, 0x101828]],
  askeland: [['Askeklat', 'blob', 0xff3a1a, 0x5a5050], ['Askekravler', 'crawler', 0xff3a1a, 0x3a3434], ['Gløddrone', 'drone', 0xff3a1a, 0x2a2424], ['crawler', 0xff3a1a, 0x4a3a3a]],
  violmyr: [['Violslim', 'blob', 0xd06aff, 0x5a3a6a], ['Myrdrone', 'drone', 0xd06aff, 0x2a1a3a], ['Sumpvandrer', 'walker', 0xd06aff, 0x3a2a4a], ['blob', 0xd06aff, 0x4a2a5a]],
  rubinkloeft: [['Rubinklat', 'blob', 0xff3a6a, 0xa02a4a], ['Rubinvandrer', 'walker', 0xff3a6a, 0x6a1a2a], ['Glimtdrone', 'drone', 0xff3a6a, 0x4a0a1a], ['brute', 0xff3a6a, 0x7a1a2a]],
  skrottaagen: [['Skrotklat', 'blob', 0xff6a3a, 0x7a5a40], ['Skrotvandrer', 'walker', 0xff6a3a, 0x5a3a30], ['Rustdrone', 'drone', 0xff6a3a, 0x3a2a20], ['brute', 0xff6a3a, 0x4a3020]],
  dybkulde: [['Kuldeklat', 'blob', 0x3a8aff, 0xa8c8e8], ['Isvandrer', 'walker', 0x3a8aff, 0x8aa8c8], ['Frostkolos', 'brute', 0x3a8aff, 0x6a88a8], ['walker', 0x3a8aff, 0xc8e0f8]],
  skyggejungle: [['Skyggeklat', 'blob', 0x7aff5a, 0x1f3a22], ['Skyggekravler', 'crawler', 0x7aff5a, 0x10200f], ['Natdrone', 'drone', 0x7aff5a, 0x0f1a10], ['crawler', 0x7aff5a, 0x0a140a]],
  blodmaane: [['Kraterklat', 'blob', 0xff4a4a, 0x8a5a5a], ['Månesoldat', 'walker', 0xff4a4a, 0x6a3a3a], ['Rød drone', 'drone', 0xff4a4a, 0x4a2020], ['brute', 0xff4a4a, 0x5a2a2a]],
  kaoscity: [['Kaos-betjent', 'walker', 0xff2a6a, 0x2a1020], ['Kaos-drone', 'drone', 0xff2a6a, 0x1a0610], ['Kaos-kolos', 'brute', 0xff2a6a, 0x2a1020], ['walker', 0xff2a6a, 0x3a1030]],
  tidsruiner: [['Tidsklat', 'blob', 0xffcf4a, 0x6a5a3a], ['Urkravler', 'crawler', 0xffcf4a, 0x4a3a2a], ['Pendul-drone', 'drone', 0xffcf4a, 0x3a2a1a], ['brute', 0xffcf4a, 0x5a4a2a]],
  kaostronen: [['Kaos-garde', 'walker', 0xff0040, 0x1a1020], ['Kaos-jæger', 'drone', 0xff0040, 0x100810], ['Kaos-titan', 'brute', 0xff0040, 0x1a1020], ['brute', 0xff0040, 0x050208]],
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
  roedkloeft: 'Kløfterne er mine, og ekkoet svarer kun på rigtige tal!',
  svampeskov: 'Mine sporer gør dig søvnig … medmindre du regner dig vågen.',
  lunaris: 'På månen er alt let. Undtagen at slå mig!',
  junglia: 'Mine lianer vikler sig om dårlige svar.',
  glasdyner: 'Glas er skarpt. Ligesom mine tal.',
  stormhjul: 'Mærk lynet! Kun en klar hjerne kan regne i tordenvejr.',
  ruinia: 'I tusind år har jeg vogtet disse ruiner. Vis mig, at du kender de gamle tal.',
  frostspejl: 'Spejl, spejl … hvem regner bedst i hele galaksen? Ikke dig!',
  neonby: 'Velkommen til min by. Her betaler man med rigtige svar!',
  marskalbasen: 'Jeg er Marskal Minus. Alt, du har, vil jeg trække fra!',
  askeland: 'Asken husker alle de kadetter, der kom før dig.',
  violmyr: 'Sssså du vover dig ud i myren? Lad os ssse dine tal.',
  rubinkloeft: 'Min krop er af rubin. Dine svar må være lige så hårde!',
  skrottaagen: 'Jeg er bygget af hundrede rumskibe. Hvad er du bygget af?',
  dybkulde: 'Her er så koldt, at selv tallene fryser fast.',
  skyggejungle: 'Du kan ikke se mig … men jeg kan se dine fejl.',
  blodmaane: 'Månen er rød i aften. Det betyder kamp!',
  kaoscity: 'Jeg er Kejserens klon. Lige så stærk, lige så klog!',
  tidsruiner: 'Porten åbner sig kun for den, der regner rigtigt. Ingen har gjort det i tusind år.',
  kaostronen: 'Kadet. Du har jagtet mig gennem tre solsystemer. Her ender din rejse!',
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
    kaos: 'Kejserens forpost. Kaos selv venter på dig her.',
    roedkloeft: 'Velkommen til Den Ydre Ring! Marskal Minus har gemt en krystal mellem de røde kløfter.',
    svampeskov: 'Svampene lyser i mørket. Pas på sporerne.',
    lunaris: 'Lav tyngdekraft! Dine skridt er lange her.',
    junglia: 'Det damper i junglen. Noget bevæger sig mellem lianerne.',
    glasdyner: 'Sandet er lavet af blåt glas, og det knaser under dine støvler.',
    stormhjul: 'Platformene svæver over en kæmpe gasplanet. Lynene slår ned hele tiden.',
    ruinia: 'Ruiner fra en gammel civilisation, der elskede tal. Runerne lyser stadig.',
    frostspejl: 'Isen er så klar, at du kan se dig selv i den.',
    neonby: 'En hel by af lys. Robotterne her arbejder for Marskal Minus.',
    marskalbasen: 'Den Ydre Rings hovedkvarter. Marskal Minus venter.',
    askeland: 'Kejserens Rige. Asken falder som sne.',
    violmyr: 'Lilla tåge. Hold dig til stierne.',
    rubinkloeft: 'Røde krystaller så store som huse. De gløder svagt.',
    skrottaagen: 'Rester af tusind rumskibe i en rød tåge.',
    dybkulde: 'Termometeret på dit skib viser noget, du aldrig har set før.',
    skyggejungle: 'Det er mørkt, selv om det er dag.',
    blodmaane: 'Den røde måne. Kejserens soldater øver sig her.',
    kaoscity: 'Kejserens neon-hovedstad. Alle skilte viser hans ansigt.',
    tidsruiner: 'Tiden går langsomt her. Porten til Kejserens trone er tæt på.',
    kaostronen: 'Kaos-Tronen. Den sidste krystal. Den sidste kamp.',
  },
  endings: {
    3: { title: 'Tre krystaller!', text: 'Hyperrumsmotorerne begynder at summe igen. Stjerneakademiet sender en hilsen: "Godt gået, kadet! Men Kejser Kaos har stadig syv krystaller …"' },
    6: { title: 'Halvvejs gennem galaksen', text: 'Seks krystaller lyser i dit lastrum. Nul-Legionen er i panik. Kejser Kaos har trukket sig tilbage til sit citadel.' },
    10: { title: 'Kaos flygter!', text: 'Du besejrede Kejser Kaos, men i sidste øjeblik flygtede han gennem et ormehul med resten af krystallerne. Kerne-systemet er frit. Næste stop: Den Ydre Ring, hvor hans Marskal Minus venter.' },
    15: { title: 'Halvvejs gennem Den Ydre Ring', text: 'Femten krystaller! Marskal Minus sender flere og flere soldater. Tip: Mine Tal-malm i asteroidebæltet, og byg Warp-motor II i værkstedet, så du kan nå Kejserens Rige.' },
    20: { title: 'Marskal Minus er faldet!', text: 'Den Ydre Ring er fri. Nu mangler kun Kejserens Rige. Byg Warp-motor II, hvis du ikke allerede har gjort det. Der kommer du ikke uden.' },
    25: { title: 'Tæt på tronen', text: 'Kejserens soldater flygter. Fem krystaller tilbage.' },
    30: { title: 'Galaksen er reddet!', text: 'Kejser Kaos er endelig besejret, og alle 30 Tal-Krystaller er tilbage. Hyperrumsmotorerne brummer igen i alle tre solsystemer. Du er nu en sand mester af Tal-Kraften!' },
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
/** Sector 3 has gold-glowing elite enemies: tougher, but worth much more. */
export function eliteOf(e) {
  return { ...e, name: `Elite-${e.name.toLowerCase()}`, elite: true, color: 0xffcf4a, hp: Math.round(e.hp * 1.8), atk: Math.round(e.atk * 1.25), xp: e.xp * 3, credits: e.credits * 3 };
}
export function bossFor(planet) {
  const n = planet.num, [shape, color, body] = ROSTER[planet.id][3];
  return { name: planet.boss, shape, color, body, boss: true, focus: planet.focus, topics5: planet.topics5, line: BOSS_LINES[planet.id],
    hp: Math.round((32 + 30 * (n - 1)) * 4.2), atk: Math.round((7 + 5.5 * (n - 1)) * 1.35), xp: 80 + 45 * n, credits: 40 + 30 * n,
    combo: n >= 21 ? 4 : n >= 7 ? 3 : 2, phase2: n === 10 || n === 20 || n >= 25 };
}

const WNAMES = {
  stjerneridder: ['Øve-klinge', 'Plasmaklinge', 'Dobbeltklinge', 'Solklinge', 'Frostklinge', 'Stjerneklinge', 'Krystalklinge', 'Lynklinge', 'Runeklinge', 'Rubinklinge', 'Tidsklinge', 'Uendelighedsklinge'],
  pilot: ['Øve-blaster', 'Blaster', 'Tvillingeblaster', 'Solblaster', 'Frostriffel', 'Stjernekanon', 'Krystalriffel', 'Lynriffel', 'Runekanon', 'Rubinkanon', 'Tidskanon', 'Uendelighedskanon'],
  mekaniker: ['Øve-handske', 'Gnisthandske', 'Volthandske', 'Solhandske', 'Frosthandske', 'Stjernehandske', 'Krystalhandske', 'Lynhandske', 'Runehandske', 'Rubinhandske', 'Tidshandske', 'Uendelighedshandske'],
};
const ANAMES = ['Kadetdragt', 'Pilotdragt', 'Skjolddragt', 'Stjernerustning', 'Frostrustning', 'Kosmosrustning', 'Krystalrustning', 'Lynrustning', 'Runerustning', 'Rubinrustning', 'Tidsrustning', 'Uendelighedsrustning'];
const PRICE = [0, 40, 110, 220, 380, 600, 900, 1400, 2100, 3000, 4200, 6000], WATK = [0, 4, 9, 15, 22, 30, 40, 54, 70, 90, 115, 145], AHP = [0, 12, 26, 44, 64, 88, 115, 150, 195, 250, 320, 400], ADEF = [0, 2, 4, 7, 10, 14, 18, 24, 31, 39, 48, 58];
const REQ = [1, 2, 3, 4, 5, 7, 9, 12, 15, 19, 23, 27];
/** The planet number you must have reached before a tier can be bought. */
export const tierReq = (t) => REQ[t] ?? 30;
/** Upgrades for the ship, paid with Tal-malm (mined in space) and credits. */
export const SHIP_UPGRADES = [
  { id: 'skjold1', name: 'Skibsskjold I', desc: 'Nul-jagerne gør 40 % mindre skade.', ore: 6, credits: 150 },
  { id: 'laser2', name: 'Dobbeltlasere', desc: 'Hvert rigtigt svar i en luftkamp skyder 2 jagere ned.', ore: 10, credits: 300 },
  { id: 'warp2', name: 'Warp-motor II', desc: 'Kan hyperspringe til Kejserens Rige (sektor 3).', ore: 15, credits: 500, needSector: 2 },
  { id: 'skjold2', name: 'Skibsskjold II', desc: 'Nul-jagerne gør 75 % mindre skade.', ore: 14, credits: 600, needs: 'skjold1' },
  { id: 'scanner', name: 'Malm-scanner', desc: 'Hver malm-asteroide giver dobbelt så meget malm.', ore: 8, credits: 250 },
];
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
    planets: {}, at: { mode: 'space', planet: 'sandor' }, introSeen: false, endingsSeen: [], kills: 0, ore: 0, ship: [] };
}
export const planetById = (id) => PLANETS.find((p) => p.id === id);
