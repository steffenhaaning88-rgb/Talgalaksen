// Kolonien, kapitel 1: "Landingen på Nova Terra".
// Each mission builds one part of the base. The math is part of the building
// (a rectangle to lay out, a point to drive to, a number to work out from a
// drawing), followed by a "Hvorfor?" card with natur/teknologi or fysik/kemi.
// All numbers are scaled to the grade (2.–7. klasse).
import { rnd, pick, fmt } from '../shared/math/num.js';

const G = (g) => Math.max(2, Math.min(7, g));

/** A number problem in the same shape as the math engine's, so it can use the answer panel and statistics. */
function nump(grade, question, answer, statCat, category, tip, steps, extra = {}) {
  return { question, answer, displayAnswer: fmt(answer), statCat, topic: statCat, category, tip, steps, kind: 'number', allowDecimal: !Number.isInteger(answer) || grade >= 4, allowNegative: answer < 0 || grade >= 5, grade, difficulty: 'medium', tol: extra.tol ?? 1e-6, ...extra };
}

export const MISSIONS = [
  {
    id: 'pad', title: 'Landingspladsen', icon: '🛬', building: 'pad', res: null,
    story: 'Fragtskibene skal kunne lande sikkert. Byg en landingsplads af metalplader på jorden.',
    make(g) {
      g = G(g);
      if (g === 2) { const a = pick([6, 8, 10, 12]); return { type: 'rect', area: a, perim: null, scale: 1, unit: 'plader', text: `Landingspladsen skal bestå af præcis <b>${a} plader</b> og være et rektangel.`, stat: 'gange' }; }
      if (g === 3) { const a = pick([12, 15, 16, 18, 20, 24]); return { type: 'rect', area: a, perim: null, scale: 1, unit: 'plader', text: `Landingspladsen skal have et areal på <b>${a} plader</b>. Den skal være et rektangel, men ikke en lang, tynd stribe: begge sider skal være mindst 3.`, minSide: 3, stat: 'gange' }; }
      if (g === 4) { const [l, w] = pick([[4, 3], [6, 2], [5, 4], [6, 4], [8, 3]]); return { type: 'rect', area: l * w, perim: 2 * (l + w), scale: 1, unit: 'plader', text: `Pladsen skal have arealet <b>${l * w} plader</b> og omkredsen <b>${2 * (l + w)}</b> (hegnet hele vejen rundt).`, stat: 'geometri' }; }
      const s = g === 5 ? 2 : g === 6 ? 2.5 : 1.5; const [l, w] = pick([[4, 3], [5, 2], [6, 3], [5, 4], [6, 4]]);
      return { type: 'rect', area: l * w * s * s, perim: 2 * (l + w) * s, scale: s, unit: 'm²', text: `Hver plade er <b>${fmt(s)} m × ${fmt(s)} m</b>. Pladsen skal have arealet <b>${fmt(l * w * s * s)} m²</b> og omkredsen <b>${fmt(2 * (l + w) * s)} m</b>.`, stat: 'geometri' };
    },
    why: (g) => g <= 4
      ? { title: 'Hvorfor skal pladsen være flad og stærk?', text: 'Når et rumskib lander, presser det hårdt på jorden. Metalpladerne fordeler trykket ud på et større areal, så skibet ikke synker ned i det løse sand.', q: 'Hvorfor synker man mindre i sne med snesko?', choices: ['Fordi vægten fordeles på et større areal', 'Fordi sneskoene er lette', 'Fordi sneen bliver varm'], answer: 0 }
      : { title: 'Tryk = kraft ÷ areal', text: 'Tryk er hvor meget kraft der er på hvert stykke areal. Samme skib på et større areal giver et mindre tryk, så jorden ikke giver efter. Derfor har landingsben store fødder.', q: 'Et skib står først på 4 m² og derefter på 8 m². Hvad sker der med trykket?', choices: ['Det bliver halvt så stort', 'Det bliver dobbelt så stort', 'Det er det samme'], answer: 0 },
  },
  {
    id: 'sol', title: 'Solpaneler', icon: '☀️', building: 'solar', res: 'strøm',
    story: 'Basen skal have strøm. Nova Terra har en stærk sol, så vi sætter solpaneler op.',
    make(g) {
      g = G(g);
      if (g <= 3) { const per = g === 2 ? pick([2, 5, 10]) : rnd(3, 9), n = rnd(3, 8); return { type: 'num', visual: { kind: 'panels', n, per }, p: nump(g, `Hvert solpanel giver ${per} kW. Basen skal bruge ${per * n} kW. Hvor mange solpaneler skal vi sætte op?`, n, g === 2 ? 'gange' : 'division', 'Strøm · division', `Hvor mange gange går ${per} op i ${per * n}?`, [`${per * n} ÷ ${per} = ${n}`]) }; }
      if (g === 4) { const per = rnd(4, 9), n = rnd(6, 12), use = per * n - rnd(1, per - 1); return { type: 'num', visual: { kind: 'panels', n, per }, p: nump(g, `Hvert panel giver ${per} kW. Basen bruger ${use} kW. Hvor mange paneler skal der mindst til?`, n, 'division', 'Strøm · division med rest', `${use} ÷ ${per} går ikke op. Rund op, ellers mangler der strøm!`, [`${use} ÷ ${per} = ${Math.floor(use / per)} rest ${use % per}`, `Der skal ${n} paneler til`]) }; }
      const kw = pick([1.5, 2, 2.5, 4]), night = pick([8, 10, 12, 14]), hours = g >= 6 ? night : 10;
      if (g === 5) return { type: 'num', visual: { kind: 'battery', kw, hours }, p: nump(g, `Om natten (${hours} timer) bruger basen ${fmt(kw)} kW hele tiden. Hvor mange kWh skal batteriet kunne gemme?`, kw * hours, 'decimal', 'Energi · kWh', 'Energi (kWh) = effekt (kW) × tid (timer).', [`${fmt(kw)} kW × ${hours} t = ${fmt(kw * hours)} kWh`]) };
      const eff = pick([20, 25]), need = kw * hours, sun = need * 100 / eff;
      if (g === 6) return { type: 'num', visual: { kind: 'battery', kw, hours }, p: nump(g, `Om natten (${hours} timer) bruger basen ${fmt(kw)} kW. Batteriet skal desuden have 25 % ekstra i reserve. Hvor mange kWh skal det kunne gemme?`, need * 1.25, 'procent', 'Energi · procent', 'Find først energien til natten. Læg så 25 % til.', [`${fmt(kw)} × ${hours} = ${fmt(need)} kWh`, `${fmt(need)} × 1,25 = ${fmt(need * 1.25)} kWh`]) };
      return { type: 'num', visual: { kind: 'battery', kw, hours }, p: nump(g, `Natten varer ${hours} timer, og basen bruger ${fmt(kw)} kW. Solpanelerne omdanner kun ${eff} % af sollyset til strøm. Hvor mange kWh sollys skal panelerne modtage for at lade batteriet op?`, sun, 'procent', 'Energi · nyttevirkning', `Batteriet skal have ${fmt(need)} kWh. Det er ${eff} % af sollyset. Find 100 %.`, [`Behov: ${fmt(kw)} × ${hours} = ${fmt(need)} kWh`, `${eff} % = ${fmt(need)} kWh → 1 % = ${fmt(need / eff)} kWh`, `100 % = ${fmt(sun)} kWh`]) };
    },
    why: (g) => g <= 4
      ? { title: 'Fra sollys til strøm', text: 'Solpaneler laver lys om til elektrisk energi. Om natten er der ingen sol, så energien gemmes i et batteri om dagen.', q: 'Hvorfor har basen brug for et batteri?', choices: ['Så der er strøm om natten', 'Så panelerne bliver varme', 'Så solen skinner mere'], answer: 0 }
      : { title: 'Energi skifter form', text: 'Energi kan ikke opstå eller forsvinde. Den skifter bare form: lysenergi → elektrisk energi → kemisk energi i batteriet → lys og varme i basen. Et solpanel udnytter kun en del af lyset; resten bliver til varme. Det kaldes nyttevirkningen.', q: 'Et panel har en nyttevirkning på 20 %. Hvad sker der med resten af lysets energi?', choices: ['Den bliver mest til varme', 'Den forsvinder helt', 'Den bliver til ilt'], answer: 0 },
  },
  {
    id: 'vand', title: 'Vand fra isen', icon: '🧊', building: 'ice', res: 'vand',
    story: 'Under overfladen ligger is. Vores isbor smelter den til drikkevand.',
    make(g) {
      g = G(g);
      if (g <= 3) { const t = -rnd(2, g === 2 ? 8 : 15); return { type: 'num', visual: { kind: 'thermo', t }, p: nump(g, `Termometeret i isen viser ${fmt(t)} °C. Hvor mange grader skal isen varmes op, før den når 0 °C og begynder at smelte?`, -t, 'minus', 'Temperatur · under nul', `Tæl fra ${fmt(t)} op til 0 på termometeret.`, [`Fra ${fmt(t)} til 0 er ${-t} grader`], { allowNegative: false }) }; }
      if (g === 4) { const t = -rnd(10, 30), r = pick([2, 3, 5]); const tt = Math.ceil(-t / r) * r === -t ? t : -Math.round(-t / r) * r; return { type: 'num', visual: { kind: 'thermo', t: tt }, p: nump(g, `Isen er ${fmt(tt)} °C. Varmeren hæver temperaturen ${r} grader i minuttet. Hvor mange minutter går der, før isen når 0 °C?`, -tt / r, 'division', 'Temperatur · tid', `Først: hvor mange grader er der op til 0? Divider så med ${r}.`, [`${-tt} grader op til 0`, `${-tt} ÷ ${r} = ${-tt / r} minutter`]) }; }
      const t = -rnd(20, 60), target = g >= 6 ? pick([4, 10, 20]) : 0, r = pick([2, 4, 5]);
      const total = target - t, mins = total / r;
      if (!Number.isInteger(mins)) return this.make(g);
      return { type: 'num', visual: { kind: 'thermo', t }, p: nump(g, `Isen er ${fmt(t)} °C. Vandet skal ende på ${target} °C${target ? ' (behagelig drikketemperatur)' : ''}. Varmeren hæver ${r} °C i minuttet. Hvor mange minutter tager det? (Vi ser bort fra tiden det tager at smelte.)`, mins, g >= 6 ? 'negative' : 'negative', 'Negative tal · temperatur', `Temperaturforskellen er ${target} − (${fmt(t)}).`, [`${target} − (${fmt(t)}) = ${total} grader`, `${total} ÷ ${r} = ${mins} minutter`]) };
    },
    why: (g) => g <= 4
      ? { title: 'Is, vand og damp', text: 'Vand findes som is (fast), vand (flydende) og damp (gas). Is smelter, når det bliver varmere end 0 °C.', q: 'Hvad sker der med is, når det bliver varmere end 0 °C?', choices: ['Det smelter til vand', 'Det bliver hårdere', 'Det bliver til sand'], answer: 0 }
      : { title: 'Tilstandsformer og tryk', text: 'I is sidder vandmolekylerne fast i et mønster. Når de får energi (varme), bevæger de sig hurtigere, og isen smelter. På Jorden koger vand ved 100 °C, men ved lavere lufttryk koger det ved en lavere temperatur. Derfor skal kolonien have en trykkabine til vandet.', q: 'Hvorfor koger vand ved en lavere temperatur højt oppe på et bjerg?', choices: ['Fordi lufttrykket er lavere', 'Fordi der er mere ilt', 'Fordi vandet er salt'], answer: 0 },
  },
  {
    id: 'ilt', title: 'Algetanke til ilt', icon: '🫧', building: 'algae', res: 'ilt',
    story: 'Astronauterne skal have ilt at ånde. Grønne alger i tanke laver ilt, når de får lys.',
    make(g) {
      g = G(g);
      const crew = g <= 3 ? rnd(2, 5) : rnd(4, 9);
      if (g <= 3) { const per = g === 2 ? 2 : pick([2, 3]); return { type: 'num', visual: { kind: 'tanks', crew, per }, p: nump(g, `Hver astronaut skal bruge ${per} algetanke. Der er ${crew} astronauter. Hvor mange tanke skal vi bygge?`, crew * per, 'gange', 'Ilt · gange', `${crew} astronauter med ${per} tanke hver.`, [`${crew} × ${per} = ${crew * per}`]) }; }
      const need = pick([550, 600, 750, 800]), tank = pick([100, 150, 200, 250]), total = crew * need, n = Math.ceil(total / tank);
      if (g <= 5) return { type: 'num', visual: { kind: 'tanks', crew, per: null }, p: nump(g, `En astronaut bruger ${need} liter ilt i timen. Der er ${crew} astronauter. En algetank laver ${tank} liter ilt i timen. Hvor mange tanke skal der mindst til?`, n, 'storetal', 'Ilt · gange og division', `Find først hele holdets forbrug. Divider så med ${tank}, og rund op.`, [`${crew} × ${need} = ${total} liter`, `${total} ÷ ${tank} = ${fmt(total / tank)}`, `Rund op: ${n} tanke`]) };
      const pct = pick([20, 21]); const air = Math.round(total * 100 / pct);
      return { type: 'num', visual: { kind: 'tanks', crew, per: null }, p: nump(g, `Luften i basen skal have ${pct} % ilt, cirka som på Jorden. Holdet bruger ${total} liter ilt i timen. Hvor mange liter luft svarer det til?`, air, 'procent', 'Ilt · procent', `${total} liter er ${pct} % af luften. Find 1 %, og gang med 100.`, [`1 % = ${total} ÷ ${pct} = ${fmt(total / pct)} liter`, `100 % = ${fmt(air)} liter`], { tol: 1 }) };
    },
    why: (g) => g <= 5
      ? { title: 'Fotosyntese', text: 'Planter og alger bruger lys, vand og kuldioxid (CO₂) til at lave sukker og ilt. Astronauterne ånder ilten ind og ånder CO₂ ud, som algerne så kan bruge igen. Det er et kredsløb!', q: 'Hvad skal algerne have for at lave ilt?', choices: ['Lys, vand og kuldioxid', 'Mørke og salt', 'Kun varme'], answer: 0 }
      : { title: 'Fotosyntesen som kemisk reaktion', text: 'Kuldioxid + vand → glukose + ilt (med lysenergi). Med kemiske formler: 6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂. Ved forbrænding i kroppen (respiration) går reaktionen den anden vej og frigiver energi.', q: 'Hvor mange ilt-molekyler (O₂) dannes, når der bruges 6 CO₂?', choices: ['6', '12', '1'], answer: 0 },
  },
  {
    id: 'drivhus', title: 'Drivhuset', icon: '🌱', building: 'dome', res: 'mad',
    story: 'Vi skal dyrke mad. Et drivhus med en glaskuppel holder på varmen og lukker sollyset ind.',
    make(g) {
      g = G(g);
      if (g === 2) { const s = pick([2, 3, 5]), start = s; return { type: 'num', visual: { kind: 'sprouts' }, p: nump(g, `Kartoffelplanterne vokser. Højden i cm de første dage: ${start}, ${start + s}, ${start + 2 * s}, ? Hvad bliver højden næste dag?`, start + 3 * s, 'plus', 'Talfølge', `Hvor meget vokser de hver dag? +${s}.`, [`${start + 2 * s} + ${s} = ${start + 3 * s}`]) }; }
      if (g <= 4) { const l = rnd(4, 9), w = rnd(3, 7), per = pick([2, 3, 4]); return { type: 'num', visual: { kind: 'beds', l, w }, p: nump(g, `Drivhusets bed er ${l} m langt og ${w} m bredt. Der kan stå ${per} planter på hver m². Hvor mange planter er der plads til?`, l * w * per, 'gange', 'Areal · gange', 'Find arealet (længde × bredde), og gang med antal planter pr. m².', [`${l} × ${w} = ${l * w} m²`, `${l * w} × ${per} = ${l * w * per} planter`]) }; }
      if (g === 5) { const start = pick([40, 50, 80]), p = pick([10, 25, 50]); const after = start * (1 + p / 100); return { type: 'num', visual: { kind: 'sprouts' }, p: nump(g, `Der er ${start} kg kartofler. Høsten vokser ${p} % fra én høst til den næste. Hvor mange kg giver næste høst?`, after, 'procent', 'Procent · vækst', `${p} % af ${start} lægges til.`, [`${p} % af ${start} = ${fmt(start * p / 100)}`, `${start} + ${fmt(start * p / 100)} = ${fmt(after)} kg`]) }; }
      if (g === 6) { const start = pick([100, 200, 400]), p = pick([10, 20, 50]); const a2 = start * (1 + p / 100) ** 2; return { type: 'num', visual: { kind: 'sprouts' }, p: nump(g, `Algekulturen vejer ${start} g. Den vokser ${p} % om dagen. Hvor mange gram vejer den efter 2 dage?`, a2, 'procent', 'Procent · vækst over flere dage', `Vækst på ${p} % betyder gang med ${fmt(1 + p / 100)}. Gør det to gange.`, [`Dag 1: ${start} × ${fmt(1 + p / 100)} = ${fmt(start * (1 + p / 100))}`, `Dag 2: ${fmt(start * (1 + p / 100))} × ${fmt(1 + p / 100)} = ${fmt(a2)} g`]) }; }
      const r = pick([3, 4, 5, 6]), a = Math.round(3.14 * r * r * 100) / 100;
      return { type: 'num', visual: { kind: 'circle', r }, p: nump(g, `Drivhuset er en rund kuppel med radius ${r} m. Hvor mange m² gulv er der? (Brug π ≈ 3,14)`, a, 'geometri', 'Geometri · cirkel', 'Areal af en cirkel = π · r².', [`${r}² = ${r * r}`, `3,14 · ${r * r} = ${fmt(a)} m²`], { tol: 0.06 }) };
    },
    why: (g) => g <= 4
      ? { title: 'Hvad skal planter bruge?', text: 'Planter skal have lys, vand, luft og næring fra jorden. Glaskuplen lukker sollyset ind og holder på varmen, så planterne ikke fryser.', q: 'Hvorfor er det varmt i et drivhus?', choices: ['Glasset holder varmen inde', 'Planterne laver varme', 'Jorden er varm'], answer: 0 }
      : { title: 'Drivhuseffekten', text: 'Sollyset går gennem glasset og varmer jorden og planterne. Glasset holder den varme luft inde, så varmen ikke blæser væk. Jordens atmosfære virker på en lignende måde: drivhusgasser som CO₂ holder på en del af den varmestråling, som jorden sender ud.', q: 'Hvad holder i Jordens atmosfære på varmen, ligesom glasset i et drivhus?', choices: ['Drivhusgasser som CO₂', 'Ilt fra planterne', 'Skyernes skygge'], answer: 0 },
  },
  {
    id: 'rover', title: 'Roveren', icon: '🚙', building: 'rover', res: null,
    story: 'Roveren skal hente mineraler ude på sletten. Fortæl den, hvor den skal køre hen.',
    make(g) {
      g = G(g);
      const range = g >= 6 ? 6 : g >= 4 ? 8 : 6, neg = g >= 6;
      const x = neg ? rnd(-range, range) || 3 : rnd(1, range), y = neg ? rnd(-range, range) || -2 : rnd(1, range);
      return { type: 'grid', target: [x, y], neg, range, mode: g <= 3 ? 'steps' : 'coords', text: g <= 3 ? `Mineralerne ligger <b>${x} ${x === 1 ? 'felt' : 'felter'} til højre</b> og <b>${y} ${y === 1 ? 'felt' : 'felter'} op</b> fra basen. Klik på feltet.` : `Mineralerne ligger i punktet <b>(${x}, ${y})</b>. Klik på punktet.`, stat: g <= 3 ? 'plus' : neg ? 'negative' : 'geometri' };
    },
    why: (g) => g <= 4
      ? { title: 'Kort og retninger', text: 'På et kort bruger man retninger og afstande for at finde vej. Basen er midten, og roveren tæller felter til siden og op.', q: 'Hvad hedder retningen mod højre på et kort, når nord er op?', choices: ['Øst', 'Vest', 'Syd'], answer: 0 }
      : { title: 'Signaler i rummet', text: 'Roveren styres med radiosignaler. Radiobølger bevæger sig med lysets hastighed, cirka 300.000 km i sekundet. Langt ude i rummet tager det derfor tid, før roveren får beskeden. På Mars kan det tage mellem 3 og 22 minutter.', q: 'Hvor langt når et radiosignal på 2 sekunder?', choices: ['Ca. 600.000 km', 'Ca. 300 km', 'Ca. 150.000 km'], answer: 0 },
  },
  {
    id: 'lab', title: 'Tyngdekraft-laboratoriet', icon: '🧪', building: 'lab', res: null,
    story: 'På Nova Terra er tyngdekraften svagere end på Jorden. Laboratoriet skal måle, hvor meget.',
    make(g) {
      g = G(g);
      if (g <= 3) { const h = pick([10, 20, 30, 40]); return { type: 'num', visual: { kind: 'jump', h }, p: nump(g, `På Jorden kan du hoppe ${h} cm op. På Nova Terra kan du hoppe dobbelt så højt. Hvor højt kan du hoppe her?`, 2 * h, 'gange', 'Dobbelt', 'Dobbelt så højt = gange med 2.', [`${h} × 2 = ${2 * h} cm`]) }; }
      if (g <= 5) { const m = pick([30, 35, 40, 45, 50]); return { type: 'num', visual: { kind: 'scale', m }, p: nump(g, `Tyngdekraften på Nova Terra er 0,4 af Jordens. Du har massen ${m} kg. Hvad viser en badevægt fra Jorden, hvis du stiller dig på den her?`, m * 0.4, 'decimal', 'Decimaltal · tyngdekraft', 'Gang med 0,4 (det samme som 4 tiendedele).', [`${m} × 0,4 = ${fmt(m * 0.4)} kg`]) }; }
      const m = pick([30, 40, 50, 60]), gN = 9.8, gT = 3.9, F = m * gT;
      return { type: 'num', visual: { kind: 'scale', m }, p: nump(g, `Tyngdekraften (tyngdeaccelerationen) er ${fmt(gT)} m/s² på Nova Terra og ${fmt(gN)} m/s² på Jorden. Hvor stor er tyngdekraften i newton på en astronaut med massen ${m} kg her? (F = m · g)`, F, 'decimal', 'Fysik · tyngdekraft', 'Brug F = m · g med g for Nova Terra.', [`F = ${m} · ${fmt(gT)} = ${fmt(F)} N`], { tol: 0.06 }) };
    },
    why: (g) => g <= 4
      ? { title: 'Tyngdekraft', text: 'Tyngdekraften trækker alt ned mod planeten. På små planeter er den svagere, så man kan hoppe højere og føle sig lettere.', q: 'Hvorfor kan man hoppe højere på Nova Terra?', choices: ['Tyngdekraften er svagere', 'Luften er tykkere', 'Skoene er bedre'], answer: 0 }
      : { title: 'Masse og tyngde er ikke det samme', text: 'Masse (kg) er hvor meget stof der er i dig, og den er den samme overalt. Tyngdekraften (newton) er hvor hårdt planeten trækker i dig. Den afhænger af planeten: F = m · g. En badevægt måler i virkeligheden kraften og regner om, som om du stod på Jorden.', q: 'Du rejser fra Jorden til Nova Terra. Hvad sker der med din masse?', choices: ['Den er den samme', 'Den bliver mindre', 'Den bliver større'], answer: 0 },
  },
];

// ============================================================================ kapitel 2: Stormen
export const STORM = [
  {
    id: 'baro', title: 'Barometeret', icon: '🌡️', building: 'weather',
    story: 'Vejrstationen måler lufttrykket hver dag. Når trykket falder, kommer der ofte storm.',
    make(g) {
      g = G(g); const d = { 2: 2, 3: 3, 4: 3, 5: 4, 6: 5, 7: 6 }[g], start = 1016, vals = [0, 1, 2, 3, 4].map((i) => start - i * d);
      if (g <= 3) return { type: 'num', visual: { kind: 'graph', vals }, p: nump(g, `Lufttrykket var ${vals.slice(0, 4).join(', ')} … Hvor meget falder det hver dag?`, d, 'minus', 'Talfølge · minus', 'Træk to tal fra hinanden, der står ved siden af hinanden.', [`${vals[0]} − ${vals[1]} = ${d}`]) };
      if (g <= 5) return { type: 'num', visual: { kind: 'graph', vals }, p: nump(g, `Lufttrykket falder lige meget hver dag: ${vals.slice(0, 4).join(', ')} hPa. Hvad bliver det på dag 7, hvis det fortsætter?`, start - 6 * d, 'storetal', 'Talfølge · forudsige', `Det falder ${d} hPa om dagen. Fra dag 1 til dag 7 er der 6 dage.`, [`Fald pr. dag: ${d} hPa`, `${start} − 6 · ${d} = ${start - 6 * d} hPa`]) };
      const limit = start - d * rnd(7, 10);
      return { type: 'num', visual: { kind: 'graph', vals }, p: nump(g, `Trykket falder ${d} hPa om dagen fra ${start} hPa (dag 1). Stormen kommer, når trykket når ${limit} hPa. På hvilken dag sker det?`, 1 + (start - limit) / d, 'ligning', 'Lineær sammenhæng', `Løs ${start} − ${d} · (dag − 1) = ${limit}.`, [`Faldet skal være ${start - limit} hPa`, `${start - limit} : ${d} = ${(start - limit) / d} dage efter dag 1`, `Dag ${1 + (start - limit) / d}`]) };
    },
    why: (g) => g <= 4
      ? { title: 'Lufttryk og vejr', text: 'Luften har en vægt og trykker på alt. Når lufttrykket falder, kommer der tit blæst og regn. Når det stiger, bliver vejret ofte roligt.', q: 'Lufttrykket falder hurtigt. Hvilket vejr kommer der nok?', choices: ['Blæst og storm', 'Stille solskin', 'Ingen forskel'], answer: 0 }
      : { title: 'Hvorfor giver lavtryk storm?', text: 'Luft strømmer fra højt tryk mod lavt tryk. Jo større forskel på trykket over en kort afstand, jo hurtigere strømmer luften. Det er det, vi mærker som vind. Et dybt lavtryk kan derfor give storm.', q: 'Hvilken vej strømmer luften?', choices: ['Fra højtryk mod lavtryk', 'Fra lavtryk mod højtryk', 'Kun opad'], answer: 0 },
  },
  {
    id: 'vind', title: 'Vindmåleren', icon: '🌬️', building: 'weather',
    story: 'Vindmålerens kopper drejer rundt, når det blæser. Hvor hurtigt blæser det?',
    make(g) {
      g = G(g);
      if (g <= 3) { const turns = rnd(3, 9), m = 2; return { type: 'num', visual: { kind: 'anemo', turns }, p: nump(g, `Kopperne drejede ${turns} gange rundt på et sekund. Hver omgang er ${m} meter. Hvor mange meter blæste vinden på det sekund?`, turns * m, 'gange', 'Gange', `${turns} omgange med ${m} meter hver.`, [`${turns} × ${m} = ${turns * m} m`]) }; }
      const secs = pick([5, 10, 20]), v = rnd(4, g >= 6 ? 30 : 15), dist = v * secs;
      if (g <= 5) return { type: 'num', visual: { kind: 'anemo', turns: dist / 2 }, p: nump(g, `Vinden flyttede en lille ballon ${dist} meter på ${secs} sekunder. Hvor mange meter i sekundet blæser det?`, v, 'division', 'Fart = strækning ÷ tid', 'Fart er hvor langt man kommer på 1 sekund.', [`${dist} ÷ ${secs} = ${v} m/s`]) };
      return { type: 'num', visual: { kind: 'anemo', turns: dist / 2 }, p: nump(g, `Vindmåleren viser ${v} m/s. Hvor mange km/t er det? (1 m/s = 3,6 km/t)`, v * 3.6, 'forhold', 'Enheder · fart', 'Gang med 3,6, fordi en time har 3600 sekunder og en km er 1000 m.', [`${v} · 3,6 = ${fmt(v * 3.6)} km/t`]) };
    },
    why: (g) => g <= 4
      ? { title: 'Vind er luft, der bevæger sig', text: 'Vinden skubber til kopperne, så de drejer. Jo hurtigere kopperne drejer, jo mere blæser det.', q: 'Kopperne drejer dobbelt så hurtigt. Hvad betyder det?', choices: ['Det blæser dobbelt så meget', 'Det blæser halvt så meget', 'Det er stille'], answer: 0 }
      : { title: 'Fart og enheder', text: 'Fart er strækning delt med tid. 1 m/s betyder 1 meter hvert sekund. På en time (3600 sekunder) bliver det 3600 meter = 3,6 km. Derfor er 1 m/s = 3,6 km/t. Over 24,5 m/s kalder man det storm.', q: 'Vinden er 10 m/s. Hvor langt flytter luften sig på et minut?', choices: ['600 meter', '10 meter', '60 meter'], answer: 0 },
  },
  {
    id: 'truss', title: 'Stærke vægge', icon: '🔺', building: 'truss',
    story: 'Stormen kan vælte svage vægge. Vi forstærker basen med rammer af metalbjælker.',
    make(g) {
      g = G(g); const walls = g <= 3 ? rnd(2, 5) : rnd(4, 9), per = g <= 3 ? 1 : rnd(2, 4);
      if (g <= 3) return { type: 'num', visual: { kind: 'truss', n: walls }, p: nump(g, `Hver væg får én trekant-ramme. En trekant har 3 bjælker. Der er ${walls} vægge. Hvor mange bjælker skal vi bruge?`, walls * 3, 'gange', 'Gange', `${walls} trekanter med 3 bjælker hver.`, [`${walls} × 3 = ${walls * 3}`]) };
      if (g <= 6) return { type: 'num', visual: { kind: 'truss', n: walls }, p: nump(g, `Der er ${walls} vægge med ${per} trekant-rammer på hver. Hver trekant bruger 3 bjælker på ${fmt(g >= 5 ? 1.5 : 2)} m. Hvor mange meter bjælke skal der bruges?`, walls * per * 3 * (g >= 5 ? 1.5 : 2), g >= 5 ? 'decimal' : 'gange', 'Gange i flere trin', 'Find antal trekanter, så antal bjælker, så antal meter.', [`${walls} · ${per} = ${walls * per} trekanter`, `${walls * per} · 3 = ${walls * per * 3} bjælker`, `${walls * per * 3} · ${fmt(g >= 5 ? 1.5 : 2)} = ${fmt(walls * per * 3 * (g >= 5 ? 1.5 : 2))} m`]) };
      const a = pick([3, 6, 9, 12]), b = pick([4, 8, 12, 16]), c = Math.sqrt(a * a + b * b);
      if (!Number.isInteger(c)) return this.make(g);
      return { type: 'num', visual: { kind: 'truss', n: 3 }, p: nump(g, `En retvinklet trekant-ramme er ${a} dm høj og ${b} dm bred. Hvor lang skal den skrå bjælke være? (Pythagoras: a² + b² = c²)`, c, 'potens', 'Pythagoras', 'Kvadrér de to korte sider, læg dem sammen, og tag kvadratroden.', [`${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}`, `√${c * c} = ${c} dm`]) };
    },
    why: (g) => g <= 4
      ? { title: 'Trekanter er stærke', text: 'En firkant af bjælker kan blive skubbet skæv, men en trekant kan ikke ændre form uden at en bjælke knækker. Derfor bruger man trekanter i broer, tårne og tage.', q: 'Hvilken form holder bedst på sin form, når vinden skubber?', choices: ['Trekant', 'Firkant', 'Cirkel af snor'], answer: 0 }
      : { title: 'Hvorfor er trekanten stiv?', text: 'Når tre sider har en bestemt længde, kan der kun laves én trekant. Vinklerne er låst. En firkant med de samme fire sider kan derimod blive til mange forskellige former (et parallelogram). Ingeniører deler derfor konstruktioner op i trekanter. Det kaldes et gitter eller en truss.', q: 'Hvordan gør man en firkantet ramme stiv?', choices: ['Sætter en skrå bjælke ind, så der bliver trekanter', 'Gør bjælkerne længere', 'Maler den'], answer: 0 },
  },
  {
    id: 'isol', title: 'Isolering', icon: '🧥', building: 'insul',
    story: 'Under stormen er der ingen sol. Basen skal holde på varmen gennem den lange nat.',
    make(g) {
      g = G(g);
      if (g <= 3) { const t = 20, d = pick([2, 3, 4]), h = rnd(2, 5); return { type: 'num', visual: { kind: 'thermo', t: t - d * h }, p: nump(g, `Inde i basen er der ${t} grader. Uden isolering falder det ${d} grader i timen. Hvor varmt er der efter ${h} timer?`, t - d * h, 'minus', 'Minus i flere trin', `Det falder ${d} grader ${h} gange.`, [`${d} × ${h} = ${d * h}`, `${t} − ${d * h} = ${t - d * h} grader`]) }; }
      const t = 20, d = pick([3, 4, 5, 6]), h = rnd(6, 10), end = t - d * h;
      if (g <= 5) return { type: 'num', visual: { kind: 'thermo', t: end }, p: nump(g, `Inde i basen er der ${t} °C. Uden isolering falder temperaturen ${d} °C i timen. Hvad er temperaturen efter ${h} timer?`, end, 'negative', 'Negative tal', `Find hele faldet først: ${d} · ${h}.`, [`Fald: ${d} · ${h} = ${d * h} °C`, `${t} − ${d * h} = ${fmt(end)} °C`]) };
      const pct = pick([60, 75, 80]), slow = d * (100 - pct) / 100;
      return { type: 'num', visual: { kind: 'thermo', t: t - slow * h }, p: nump(g, `Uden isolering falder temperaturen ${d} °C i timen. Isoleringen gør varmetabet ${pct} % mindre. Hvad er temperaturen efter ${h} timer, når den starter på ${t} °C?`, t - slow * h, 'procent', 'Procent · varmetab', `Med isolering er tabet kun ${100 - pct} % af ${d} °C i timen.`, [`${100 - pct} % af ${d} = ${fmt(slow)} °C i timen`, `${fmt(slow)} · ${h} = ${fmt(slow * h)} °C`, `${t} − ${fmt(slow * h)} = ${fmt(t - slow * h)} °C`]) };
    },
    why: (g) => g <= 4
      ? { title: 'Varme vil ud i kulden', text: 'Varme bevæger sig altid fra det varme mod det kolde. Isolering, f.eks. uld, skum eller luft i små lommer, bremser varmen, så den bliver inde længere. Det er derfor, en dynejakke holder dig varm.', q: 'Hvorfor holder en dynejakke på varmen?', choices: ['Luften i dunene bremser varmen', 'Jakken laver selv varme', 'Den er tung'], answer: 0 }
      : { title: 'Varmeledning', text: 'Varme er molekyler, der bevæger sig. Hurtige molekyler støder ind i langsomme og giver energi videre. Metal leder varme godt, mens luft leder varme dårligt. Isolering består derfor tit af materialer med mange små lommer af stillestående luft.', q: 'Hvilket materiale isolerer bedst?', choices: ['Skum med små luftlommer', 'En massiv metalplade', 'Et tyndt glas'], answer: 0 },
  },
  {
    id: 'chance', title: 'Stormvarsling', icon: '🎲', building: 'siren',
    story: 'Sirenen skal advare holdet. Men hvor sandsynligt er det, at stormen kommer i morgen?',
    make(g) {
      g = G(g);
      if (g <= 4) { const n = 10, s = rnd(1, 9); return { type: 'num', visual: { kind: 'days', n, s }, p: nump(g, `De sidste ${n} dage har der været storm ${s} gange. På hvor mange af dagene var der IKKE storm?`, n - s, 'minus', 'Minus', `Træk stormdagene fra alle dagene.`, [`${n} − ${s} = ${n - s} dage`]) }; }
      if (g === 5) { const n = 20, s = pick([2, 4, 5, 6, 8, 10, 15]); return { type: 'num', visual: { kind: 'days', n, s }, p: nump(g, `Der var storm på ${s} af de sidste ${n} dage. Hvor mange procent af dagene var det?`, (s / n) * 100, 'procent', 'Procent', `Hvor mange procent er ${s} af ${n}? Gang først op til 100 dage.`, [`${s}/${n} = ${s * 5}/100 = ${s * 5} %`]) }; }
      const n = pick([20, 25, 40, 50]), s = Math.round(n * pick([0.2, 0.3, 0.4, 0.6])), days = pick([10, 30]);
      return { type: 'num', visual: { kind: 'days', n, s }, p: nump(g, `Der var storm på ${s} af de sidste ${n} dage. Hvor mange stormdage kan vi forvente de næste ${days} dage, hvis det fortsætter sådan?`, (s / n) * days, 'forhold', 'Sandsynlighed · forventning', `Find først den relative hyppighed ${s}/${n}. Gang så med ${days}.`, [`${s} : ${n} = ${fmt(s / n)}`, `${fmt(s / n)} · ${days} = ${fmt((s / n) * days)} dage`]) };
    },
    why: (g) => g <= 4
      ? { title: 'Sikkert, sandsynligt eller umuligt?', text: 'Nogle ting sker helt sikkert, andre er umulige, og mange ting er måske. Hvis det har stormet mange af de sidste dage, er det mere sandsynligt, at det også stormer i morgen.', q: 'Det har stormet 9 af de sidste 10 dage. Hvordan er chancen for storm i morgen?', choices: ['Stor', 'Umulig', 'Helt sikker'], answer: 0 }
      : { title: 'Hyppighed og sandsynlighed', text: 'Den relative hyppighed er hvor ofte noget er sket ud af alle gange. Jo flere gange man har målt, jo bedre passer hyppigheden med sandsynligheden. Men selv en sandsynlighed på 90 % betyder ikke, at det er sikkert.', q: 'Der var storm 3 af 10 dage. Hvad er den relative hyppighed?', choices: ['0,3 (30 %)', '3 (300 %)', '0,03 (3 %)'], answer: 0 },
  },
  {
    id: 'kreds', title: 'Nødlys', icon: '💡', building: 'lamps',
    story: 'Hvis strømmen går, skal nødlysene virke. Vi bygger et kredsløb med et batteri og lamper.',
    make(g) {
      g = G(g);
      if (g <= 3) { const rows = rnd(2, 4), per = rnd(2, 5); return { type: 'num', visual: { kind: 'lamps', n: rows * per }, p: nump(g, `Der skal ${per} lamper på hver af de ${rows} gange i basen. Hvor mange lamper skal vi bruge?`, rows * per, 'gange', 'Gange', `${rows} gange med ${per} lamper.`, [`${rows} × ${per} = ${rows * per}`]) }; }
      if (g <= 5) { const n = rnd(6, 15), w = pick([2, 3, 4, 5]), h = pick([5, 8, 10]); return { type: 'num', visual: { kind: 'lamps', n }, p: nump(g, `Der er ${n} nødlamper, og hver bruger ${w} W. Hvor mange Wh skal batteriet have, hvis de skal lyse i ${h} timer?`, n * w * h, 'storetal', 'Energi · Wh', 'Find først den samlede effekt (W). Gang så med timerne.', [`${n} · ${w} = ${n * w} W`, `${n * w} W · ${h} t = ${n * w * h} Wh`]) }; }
      if (g === 6) { const u = pick([6, 12, 24]), i = pick([0.5, 1, 1.5, 2]); return { type: 'num', visual: { kind: 'lamps', n: 4 }, p: nump(g, `En lampe får ${u} volt og en strøm på ${fmt(i)} ampere. Hvor mange watt bruger den? (P = U · I)`, u * i, 'decimal', 'Fysik · effekt', 'Effekt = spænding · strøm.', [`P = ${u} · ${fmt(i)} = ${fmt(u * i)} W`]) }; }
      const u = pick([6, 12, 24]), r = pick([2, 3, 4, 6, 8]); return { type: 'num', visual: { kind: 'lamps', n: 4 }, p: nump(g, `Batteriet giver ${u} V. Lampens modstand er ${r} Ω. Hvor stor bliver strømmen i ampere? (Ohms lov: U = R · I)`, u / r, 'ligning', 'Fysik · Ohms lov', `Isolér I: I = U : R.`, [`I = ${u} : ${r} = ${fmt(u / r)} A`]) };
    },
    why: (g) => g <= 4
      ? { title: 'Et lukket kredsløb', text: 'Strøm kan kun løbe, når der er en hel ring fra batteriets ene pol, gennem lampen og tilbage til den anden pol. Hvis ledningen er brudt, slukker lampen. En kontakt åbner og lukker ringen.', q: 'Hvorfor slukker lampen, når man trykker på kontakten?', choices: ['Kredsløbet bliver brudt', 'Batteriet bliver tømt', 'Lampen bliver kold'], answer: 0 }
      : { title: 'Serie og parallel', text: 'I en serieforbindelse løber strømmen gennem lamperne én efter én, så går én pære, slukker alle. I en parallelforbindelse har hver lampe sin egen vej, så de andre bliver ved med at lyse. Derfor er nødlys forbundet parallelt.', q: 'Hvorfor kobler man nødlys parallelt?', choices: ['Så resten lyser, selv om én pære går', 'Så de bruger mindre strøm i alt', 'Så batteriet bliver tungere'], answer: 0 },
  },
];

export const CHAPTERS = [
  { id: 'landing', title: 'Kapitel 1: Landingen på Nova Terra', missions: MISSIONS },
  { id: 'storm', title: 'Kapitel 2: Stormen', missions: STORM },
];
