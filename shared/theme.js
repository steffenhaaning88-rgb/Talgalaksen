// The Tal-Galaksen universe: names and data shared by all three games.
// Everything here is our own invention (inspired by classic space adventures),
// so the games can be published freely.

export const TITLE = 'Tal-Galaksen';

export const STORY = {
  crawl: [
    'For længe siden, i en galakse fyldt med tal …',
    'Tal-Krystallerne driver alle hyperrumsmotorer i galaksen. Uden dem kan ingen rejse mellem stjernerne.',
    'Nu har den onde KEJSER KAOS og hans Nul-Legion stjålet krystallerne og gemt dem på ti planeter.',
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
  { id: 'koloni', name: 'Kolonien', desc: 'Byg den første forskningsbase på en ny planet med matematik, natur/teknologi og fysik/kemi.', status: 'senere' },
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
