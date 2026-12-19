// The Tal-Galaksen universe: names and data shared by all three games.
// Everything here is our own invention (inspired by classic space adventures),
// so the games can be published freely.

export const TITLE = 'Tal-Galaksen';

export const STORY = {
  crawl: [
    'For længe siden, i en galakse fyldt med tal …',
    'Tal-Krystallerne driver alle hyperrumsmotorer i galaksen. Uden dem kan ingen rejse mellem stjernerne.',
    'Nu har den onde KEJSER KAOS og hans Nul-Legion stjålet krystallerne og gemt dem på tredive planeter i tre solsystemer.',
    'Kun en kadet fra Stjerneakademiet, der mestrer TAL-KRAFTEN, kan bringe dem tilbage …',
  ],
  villain: { name: 'Kejser Kaos', army: 'Nul-Legionen', soldiers: 'Nul-droner' },
  academy: 'Stjerneakademiet',
  power: 'Tal-Kraften',
};

/** The three classes. `talriget` is the matching class in Tal-Rigets Helte (for importing a hero). */
export const CLASSES = {
  stjerneridder: { id: 'stjerneridder', name: 'Stjerneridder', weapon: 'Plasmaklinge', power: 'Kraftslag', desc: 'Kæmper tæt på med plasmaklingen. Mange livspoint og stærkt skjold.', em: '🗡️', color: 0x4fc3ff, bonusHp: 22, bonusAtk: 2, talriget: 'ridder' },
  pilot: { id: 'pilot', name: 'Pilot', weapon: 'Blaster', power: 'Salve', desc: 'Skarp skytte og den bedste til at flyve. Ekstra skud.', em: '🚀', color: 0xffb340, bonusHp: 14, bonusAtk: 4, talriget: 'bueskytte' },
  mekaniker: { id: 'mekaniker', name: 'Robotmester', weapon: 'Gadget-handske', power: 'Overload', desc: 'Bygger gadgets og får ekstra kraft af svære opgaver.', em: '🔧', color: 0x7dff8a, bonusHp: 6, bonusAtk: 6, talriget: 'troldmand' },
};

/** Ranks, earned with stjernepoint (XP) in any of the games. */
export const RANKS = [
  { xp: 0, name: 'Kadet' }, { xp: 150, name: 'Pilot-elev' }, { xp: 400, name: 'Stjernepilot' }, { xp: 900, name: 'Løjtnant' },
  { xp: 1700, name: 'Kaptajn' }, { xp: 3000, name: 'Kommandør' }, { xp: 5000, name: 'Admiral' }, { xp: 8000, name: 'Galakse-mester' },
];
export function rankFor(xp) {
  let i = 0; while (i + 1 < RANKS.length && xp >= RANKS[i + 1].xp) i++;
  const next = RANKS[i + 1];
  return { index: i, name: RANKS[i].name, next: next?.name || null, progress: next ? (xp - RANKS[i].xp) / (next.xp - RANKS[i].xp) : 1, toNext: next ? next.xp - xp : 0 };
}

/** Robot companions (the pets of Tal-Riget). One is won on each planet; Bip-10 is the starter. */
export const ROBOTS = [
  { id: 'bip10', name: 'Bip-10', desc: 'Din første makker. Bipper glad, når du regner rigtigt.', body: 0xdfe7ef, accent: 0x3fa9ff, shape: 'dome', bonus: 'xp' },
  { id: 'skru', name: 'Skru', desc: 'En lille sandrobot fra Sandor med boremaskine-næse.', body: 0xd9a35b, accent: 0xff7a2f, shape: 'box', bonus: 'gold', planet: 'sandor' },
  { id: 'frost', name: 'Frost-E', desc: 'Kan køle varme motorer ned. Fra Frosthjem.', body: 0xcfefff, accent: 0x7fd4ff, shape: 'dome', bonus: 'def', planet: 'frosthjem' },
  { id: 'kvist', name: 'Kvist', desc: 'En mosgroet robot, der passer planter.', body: 0x6c9a5a, accent: 0xb6ff6a, shape: 'tall', bonus: 'hp', planet: 'mosvang' },
  { id: 'gnist', name: 'Gnist', desc: 'Glødende robot fra lavaplaneten. Lidt hidsig.', body: 0x3a2a2a, accent: 0xff5a1f, shape: 'box', bonus: 'atk', planet: 'gloedekrater' },
  { id: 'fnug', name: 'Fnug', desc: 'Svæver på en lille propel. Fra Skyhavn.', body: 0xffffff, accent: 0xffc6f0, shape: 'disc', bonus: 'xp', planet: 'skyhavn' },
  { id: 'rust', name: 'Rusty', desc: 'Samlet af gamle rumskibsdele i Rustringen.', body: 0x9b6b4a, accent: 0xffd23f, shape: 'tall', bonus: 'gold', planet: 'rustringen' },
  { id: 'boble', name: 'Boble', desc: 'Undervandsrobot med lygte. Fra Dybhav.', body: 0x2f6f9f, accent: 0x5ff0ff, shape: 'dome', bonus: 'def', planet: 'dybhav' },
  { id: 'prisme', name: 'Prisme', desc: 'Lavet af levende krystal. Funkler i alle farver.', body: 0xb98cff, accent: 0xffffff, shape: 'disc', bonus: 'atk', planet: 'krystalia' },
  { id: 'myg', name: 'Myg', desc: 'Lille og hurtig. Kan finde vej i tågen.', body: 0x4a5a3a, accent: 0xc9ff4a, shape: 'box', bonus: 'hp', planet: 'moerkemyr' },
  { id: 'nova', name: 'Nova', desc: 'Kejserens gamle robot, nu på din side.', body: 0x22252e, accent: 0xff3b5c, shape: 'tall', bonus: 'atk', planet: 'kaos' },
];

/**
 * The ten planets. `focus` is the math the planet's boss asks (2.–4. klasse uses
 * Tal-Riget's focus ids; 5.–7. klasse maps them to the new topics). `sky`/`ground`
 * are colours for the 3D scenes; `kind` picks the biome builder.
 */
export const PLANETS = [
  { id: 'sandor', num: 1, name: 'Sandor', sub: 'Ørkenplaneten med to sole', kind: 'desert', sky: 0xf2b872, ground: 0xd9a35b, accent: 0xff7a2f, focus: 'plus_minus_easy', boss: 'Sandormen Gruff' },
  { id: 'frosthjem', num: 2, name: 'Frosthjem', sub: 'Isplanet med frosne kløfter', kind: 'ice', sky: 0xbfe3ff, ground: 0xeaf6ff, accent: 0x7fd4ff, focus: 'tables', boss: 'Isgiganten Brrr' },
  { id: 'mosvang', num: 3, name: 'Mosvang', sub: 'Skovmåne med kæmpetræer', kind: 'forest', sky: 0x9fd6a8, ground: 0x4f7f43, accent: 0xb6ff6a, focus: 'minus_missing', boss: 'Rodmonsteret' },
  { id: 'gloedekrater', num: 4, name: 'Glødekrater', sub: 'Lavaplanet med floder af ild', kind: 'lava', sky: 0x4a1a14, ground: 0x2a1a18, accent: 0xff5a1f, focus: 'mult_div', boss: 'Magma-Mekken' },
  { id: 'skyhavn', num: 5, name: 'Skyhavn', sub: 'Svævende by over skyerne', kind: 'cloud', sky: 0xffd7f0, ground: 0xf4f0ff, accent: 0xffc6f0, focus: 'div_half_double', boss: 'Stormfyrsten' },
  { id: 'rustringen', num: 6, name: 'Rustringen', sub: 'Skrotbase i asteroidebæltet', kind: 'scrap', sky: 0x2a2530, ground: 0x6b5545, accent: 0xffd23f, focus: 'seq_decimal', boss: 'Skrotkongen' },
  { id: 'dybhav', num: 7, name: 'Dybhav', sub: 'Vandplanet med flydende byer', kind: 'ocean', sky: 0x1d5f8a, ground: 0x2f6f9f, accent: 0x5ff0ff, focus: 'order_ops', boss: 'Dybets Vogter' },
  { id: 'krystalia', num: 8, name: 'Krystalia', sub: 'Planet af syngende krystaller', kind: 'crystal', sky: 0x2b1d4f, ground: 0x5a3f8f, accent: 0xb98cff, focus: 'equations', boss: 'Krystal-Dronningen' },
  { id: 'moerkemyr', num: 9, name: 'Mørkemyr', sub: 'Tågesump med lysende svampe', kind: 'swamp', sky: 0x263326, ground: 0x3b4a2c, accent: 0xc9ff4a, focus: 'order_ops', boss: 'Tågeheksen' },
  { id: 'kaos', num: 10, name: 'Kaos-Citadellet', sub: 'Kejserens rumstation', kind: 'station', sky: 0x0b0b14, ground: 0x22252e, accent: 0xff3b5c, focus: 'equations', boss: 'Kejser Kaos' },
];

/** The three games, for the launcher. */
export const GAMES = [
  { id: 'eventyr', name: 'Galakse-Eventyret', desc: 'Flyv dit eget rumskib mellem planeterne, land og udforsk dem, og vind Tal-Krystallerne tilbage.', status: 'klar' },
  { id: 'forsvar', name: 'Galakseforsvaret', desc: 'Forsvar basen mod Nul-Legionen. Regn i Fabrikatoren for at lave ammunition, våben og barrikader.', status: 'klar' },
  { id: 'koloni', name: 'Kolonien', desc: 'Byg den første forskningsbase på en ny planet med matematik, natur/teknologi og fysik/kemi.', status: 'klar' },
];

/** Colours won in Dagens Udfordring (days in a row). They change the kadet's trim and ship colour. */
export const SKINS = [
  { id: 'nova', name: 'Nova-orange', color: 0xff8a3d, days: 3 },
  { id: 'aurora', name: 'Aurora-grøn', color: 0x3dffb0, days: 7 },
  { id: 'kosmos', name: 'Kosmos-lilla', color: 0xb05cff, days: 14 },
  { id: 'guld', name: 'Galakse-guld', color: 0xffd23f, days: 30 },
];
/** The colour a kadet uses: their won skin, otherwise the class colour. */
export const kadetColor = (k) => SKINS.find((s) => s.id === k.skin)?.color ?? CLASSES[k.cls]?.color ?? 0x4fc3ff;

// ============================================================================ sektor 2 og 3
/** The three star systems. Sector 3 needs the Warp-motor II from the ship workshop. */
export const SECTORS = [
  { n: 1, name: 'Kerne-systemet', sun: 0xffe9a0, corona: 0xffb340 },
  { n: 2, name: 'Den Ydre Ring', sun: 0xcfe9ff, corona: 0x5fa8ff, ruler: 'Marskal Minus' },
  { n: 3, name: 'Kejserens Rige', sun: 0xff7a5a, corona: 0xff2a3a, ruler: 'Kejser Kaos' },
];
// math focus for 5.–7. klasse on each planet (2.–4. klasse uses `focus`)
const T5 = { sandor: ['negative', 'storetal'], frosthjem: ['storetal', 'decimal'], mosvang: ['ligning'], gloedekrater: ['decimal', 'storetal'], skyhavn: ['brok', 'procent'], rustringen: ['decimal', 'forhold'], dybhav: ['hierarki'], krystalia: ['ligning', 'potens'], moerkemyr: ['statistik', 'hierarki'], kaos: ['ligning', 'procent', 'brok'] };
PLANETS.forEach((p) => { p.sector = 1; p.topics5 = T5[p.id]; });
const P = (num, id, name, sub, kind, sky, ground, accent, focus, topics5, boss) => ({ id, num, name, sub, kind, sky, ground, accent, focus, topics5, boss, sector: num <= 20 ? 2 : 3 });
PLANETS.push(
  P(11, 'roedkloeft', 'Rødkløft', 'Røde kløfter og høje klippetårne', 'canyon', 0xf0a070, 0xb4502e, 0xffd27a, 'tables', ['geometri'], 'Kløftkongen'),
  P(12, 'svampeskov', 'Svampeskoven', 'Kæmpesvampe der lyser i mørket', 'mushroom', 0x3a2a5a, 0x5a4a7a, 0xff7ad8, 'minus_missing', ['brok'], 'Sporedronningen'),
  P(13, 'lunaris', 'Lunaris', 'Grå måne med kratere og lav tyngdekraft', 'moon', 0x10121c, 0x9a9aa6, 0x9fdcff, 'mult_div', ['negative', 'potens'], 'Kraterkolossen'),
  P(14, 'junglia', 'Junglia', 'Damplignende jungle med lianer', 'jungle', 0x8fd0a0, 0x2f6a3a, 0xffe14a, 'div_half_double', ['procent'], 'Lianemonsteret'),
  P(15, 'glasdyner', 'Glasdynerne', 'Ørken af blåt glas-sand', 'desert', 0xa8e6e6, 0x7fc4c4, 0x2fd0ff, 'seq_decimal', ['decimal', 'statistik'], 'Glasormen'),
  P(16, 'stormhjul', 'Stormhjulet', 'Platforme over en gas-kæmpe', 'cloud', 0xffb27a, 0xf2e2ff, 0xff8a3d, 'order_ops', ['hierarki', 'forhold'], 'Lynfyrsten'),
  P(17, 'ruinia', 'Ruinia', 'Ruiner fra en glemt tal-civilisation', 'ruins', 0xd8c89a, 0xa89a6a, 0x5fd4ff, 'equations', ['ligning'], 'Den Glemte Vogter'),
  P(18, 'frostspejl', 'Frostspejlet', 'Is så klar som spejle', 'ice', 0xc8c0ff, 0xe8e4ff, 0xb98cff, 'tables', ['potens', 'geometri'], 'Spejlheksen'),
  P(19, 'neonby', 'Neonby', 'En by af lys og robotter', 'neon', 0x140a2a, 0x2a2440, 0x00f0ff, 'mult_div', ['storetal', 'procent'], 'Robotborgmesteren'),
  P(20, 'marskalbasen', 'Marskal-basen', 'Den Ydre Rings hovedkvarter', 'station', 0x0a0f1a, 0x2a3040, 0x5fa8ff, 'equations', ['ligning', 'brok', 'statistik'], 'Marskal Minus'),
  P(21, 'askeland', 'Askeland', 'Grå aske og glødende revner', 'lava', 0x3a3030, 0x4a4444, 0xff3a1a, 'order_ops', ['negative', 'hierarki'], 'Askedragen'),
  P(22, 'violmyr', 'Violmyren', 'Lilla tåge over boblende myr', 'swamp', 0x2a1a3a, 0x3a2a4a, 0xd06aff, 'seq_decimal', ['decimal', 'forhold'], 'Tågeslangen'),
  P(23, 'rubinkloeft', 'Rubinkløfterne', 'Røde krystaller så store som huse', 'crystal', 0x2a0a14, 0x6a1a2a, 0xff3a6a, 'equations', ['potens', 'ligning'], 'Rubinkæmpen'),
  P(24, 'skrottaagen', 'Skrottågen', 'Et kæmpe skrotfelt i en rød tåge', 'scrap', 0x3a1a1a, 0x5a3a30, 0xff6a3a, 'mult_div', ['procent', 'storetal'], 'Skrotkolossen'),
  P(25, 'dybkulde', 'Dybkulde', 'Den koldeste planet i galaksen', 'ice', 0x1a2a4a, 0xa8c8e8, 0x3a8aff, 'minus_missing', ['negative', 'statistik'], 'Iskejserinden'),
  P(26, 'skyggejungle', 'Skyggejunglen', 'En jungle hvor solen aldrig skinner', 'jungle', 0x1a2a1a, 0x1f3a22, 0x7aff5a, 'div_half_double', ['brok', 'geometri'], 'Skyggepanteren'),
  P(27, 'blodmaane', 'Blodmånen', 'En rød måne fuld af kratere', 'moon', 0x1a0a0a, 0x8a5a5a, 0xff4a4a, 'tables', ['geometri', 'potens'], 'Månegeneralen'),
  P(28, 'kaoscity', 'Kaos-City', 'Kejserens neon-hovedstad', 'neon', 0x1a0610, 0x2a1020, 0xff2a6a, 'order_ops', ['hierarki', 'procent'], 'Kaos-Klonen'),
  P(29, 'tidsruiner', 'Tidsruinerne', 'Ruiner hvor tiden står stille', 'ruins', 0x3a2a1a, 0x6a5a3a, 0xffcf4a, 'equations', ['ligning', 'forhold', 'statistik'], 'Portvogteren'),
  P(30, 'kaostronen', 'Kaos-Tronen', 'Kejserens sidste fæstning', 'station', 0x050208, 0x1a1020, 0xff0040, 'equations', ['ligning', 'brok', 'procent', 'potens'], 'Kejser Kaos'),
);
PLANETS[9].sub = 'Kejserens forpost i Kerne-systemet';
// a robot companion for every new planet
const RN = ['Kløfty', 'Spore', 'Krater', 'Lian', 'Glimmer', 'Lyn', 'Runa', 'Spejl', 'Neon', 'Marske', 'Aske', 'Viol', 'Rubin', 'Skrotte', 'Kuldi', 'Skygge', 'Måne', 'Pixel', 'Tik-Tak', 'Zenit'];
const SH = ['box', 'dome', 'disc', 'tall'], BO = ['atk', 'hp', 'def', 'gold', 'xp'];
PLANETS.slice(10).forEach((p, i) => ROBOTS.push({ id: `r${p.num}`, name: RN[i], desc: `En robot-makker fra ${p.name}.`, body: [0xdfe7ef, 0x3a3f4a, 0xb4502e, 0x7fc4c4][i % 4], accent: p.accent, shape: SH[i % 4], bonus: BO[i % 5], planet: p.id }));
export const sectorOf = (id) => PLANETS.find((p) => p.id === id)?.sector || 1;
