// Turn-based battles, same rules as Tal-Rigets Helte:
//   ⚔️ Angreb  – a normal problem, normal damage
//   ⚡ Kraft   – a hard problem, 1.8× damage
//   🛡️ Skjold  – an easy problem, blocks most of the next hit and heals a little
//   🧪 Medpakke – heals half your HP (no problem, does not use your turn)
// A wrong answer lets the enemy attack and shows how to solve the problem.
// Bosses raise an energy shield at half HP that only breaks after N right answers in a row.
import { makeProblem } from '../shared/math/index.js';
import { kadetAnswer } from '../shared/profile.js';
import { CLASSES } from '../shared/theme.js';
import { toast } from '../shared/ui/answerPanel.js';
import { sfx } from '../shared/ui/sound.js';

const css = `
.bt { position: fixed; left: 50%; top: 12px; transform: translateX(-50%); width: min(620px, calc(100vw - 20px)); z-index: 18; padding: 12px 14px; }
.bt-row { display: flex; gap: 14px; align-items: center; justify-content: space-between; }
.bt-side { flex: 1; } .bt-side.r { text-align: right; }
.bt-name { font-weight: 800; } .bt-sub { color: var(--muted); font-size: .8rem; }
.hp { height: 12px; border-radius: 99px; background: #1a0a12; border: 1px solid var(--line); overflow: hidden; margin-top: 4px; }
.hp > i { display: block; height: 100%; transition: width .35s; } .hp.hero > i { background: linear-gradient(90deg, #2bd47a, #8affc3); } .hp.foe > i { background: linear-gradient(90deg, #ff3b5c, #ff9a6a); }
.bt-log { text-align: center; margin-top: 8px; font-size: .95rem; min-height: 1.3em; }
.bt-shield { text-align: center; color: var(--kraft); font-weight: 800; margin-top: 4px; }
.bt-acts { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); display: grid; grid-template-columns: repeat(2, minmax(140px, 1fr)); gap: 10px; z-index: 19; width: min(440px, calc(100vw - 20px)); }
.bt-acts button { padding: 14px 10px; font-size: 1.05rem; text-align: left; }
.bt-acts small { display: block; color: var(--muted); font-weight: 400; font-size: .75rem; margin-top: 2px; }
.dmg { position: fixed; font-size: 2rem; font-weight: 900; pointer-events: none; z-index: 25; animation: dmgUp 1s ease-out forwards; text-shadow: 0 2px 8px #000; }
@keyframes dmgUp { to { transform: translateY(-70px); opacity: 0; } }`;
let styled = false;

/**
 * Run one battle. Resolves to 'win', 'lose' or 'flee'.
 * ctx: { kadet, G, stats() → hero stats, panel, fx: { heroAttack, enemyHit, enemyAttack, heroHit } (all optional, may return promises), focus }
 */
export async function runBattle(enemy, ctx) {
  if (!styled) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); styled = true; }
  const { kadet, G, panel } = ctx, fx = ctx.fx || {};
  const cls = CLASSES[kadet.cls];
  const foe = { ...enemy, maxHp: enemy.hp, hp: enemy.hp, shield: false, shieldDone: false, combo: 0, phase2Done: false };
  const ui = document.createElement('div'); ui.className = 'bt holo'; document.body.appendChild(ui);
  const acts = document.createElement('div'); acts.className = 'bt-acts'; document.body.appendChild(acts);
  let streak = 0, guard = false, log = enemy.boss ? `👑 <b>${enemy.name}</b>: “${enemy.line}”` : `En <b>${enemy.name}</b> angriber!`;

  const draw = () => {
    const st = ctx.stats(); G.hp = Math.min(G.hp, st.maxHp);
    ui.innerHTML = `<div class="bt-row">
      <div class="bt-side"><div class="bt-name">${cls.em} ${kadet.name}</div><div class="bt-sub">Level ${G.level} · ${G.hp}/${st.maxHp} HP${guard ? ' · 🛡️' : ''}</div><div class="hp hero"><i style="width:${(G.hp / st.maxHp) * 100}%"></i></div></div>
      <div class="bt-side r"><div class="bt-name">${enemy.boss ? '👑 ' : ''}${foe.name}</div><div class="bt-sub">${foe.hp}/${foe.maxHp} HP</div><div class="hp foe"><i style="width:${(foe.hp / foe.maxHp) * 100}%"></i></div></div></div>
      ${foe.shield ? `<div class="bt-shield">⚡ Energiskjold! ${foe.combo}/${foe.needCombo} rigtige i træk bryder det</div>` : ''}
      <div class="bt-log">${log}${streak >= 2 ? ` · 🔥 ${streak} i træk` : ''}</div>`;
  };
  const pop = (text, color, right) => { const d = document.createElement('div'); d.className = 'dmg'; d.textContent = text; d.style.color = color; d.style.left = right ? '68%' : '28%'; d.style.top = '30%'; document.body.appendChild(d); setTimeout(() => d.remove(), 1000); };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const chooseAction = () => new Promise((resolve) => {
    const canFlee = !enemy.boss;
    acts.innerHTML = `<button class="btn primary" data-a="attack">⚔️ Angreb<small>Almindelig opgave</small></button>
      <button class="btn" data-a="power" style="border-color:var(--kraft)">⚡ ${cls.power}<small>Svær opgave · dobbelt skade</small></button>
      <button class="btn" data-a="guard">🛡️ Skjold<small>Let opgave · tager mindre skade</small></button>
      <button class="btn" data-a="med" ${G.medkits ? '' : 'disabled'}>🧪 Medpakke (${G.medkits})<small>Giver halvdelen af dit HP</small></button>
      ${canFlee ? '<button class="btn" data-a="flee" style="grid-column:span 2;padding:8px">🏃 Træk dig tilbage</button>' : ''}`;
    acts.classList.remove('hidden');
    const keys = (e) => { const m = { 1: 'attack', 2: 'power', 3: 'guard', 4: 'med' }[e.key]; if (m) { const b = acts.querySelector(`[data-a="${m}"]`); if (b && !b.disabled) { removeEventListener('keydown', keys); resolve(m); } } };
    addEventListener('keydown', keys);
    acts.querySelectorAll('button').forEach((b) => (b.onclick = () => { removeEventListener('keydown', keys); resolve(b.dataset.a); }));
  });

  document.body.classList.add('in-battle'); draw(); sfx(enemy.boss ? 'rankup' : 'beep');
  await wait(enemy.boss ? 900 : 300);
  let result = null;
  while (!result) {
    draw();
    const a = await chooseAction(); acts.classList.add('hidden');
    if (a === 'flee') { result = 'flee'; break; }
    if (a === 'med') { const st = ctx.stats(); G.medkits--; const h = Math.round(st.maxHp / 2); G.hp = Math.min(st.maxHp, G.hp + h); log = `🧪 Du får ${h} HP.`; pop(`+${h}`, 'var(--good)'); sfx('hint'); continue; }
    const diff = a === 'power' ? 'hard' : a === 'guard' ? 'easy' : kadet.difficulty === 'easy' ? 'easy' : 'medium';
    const focus = kadet.grade >= 5 ? enemy.topics5 || ctx.topics5 : enemy.focus || ctx.focus;
    const p = makeProblem({ grade: kadet.grade, difficulty: diff, topic: focus || null, stats: kadet.mathStats });
    const res = await panel.ask(p, { mode: kadet.answerMode === 'type' ? 'type' : 'choose' });
    if (res.cancelled) continue;
    streak = res.ok ? streak + 1 : 0;
    const out = kadetAnswer(kadet, p, res.ok, { streak });
    if (out.rankUp) { sfx('rankup'); toast(`🎖️ Ny rang: ${out.rankUp}!`); }
    if (out.bondUp) toast(`🤖 Din robot-makker er nu bånd-level ${out.bondUp}!`, 'var(--good)');
    if (res.ok) {
      if (a === 'guard') { guard = true; const st = ctx.stats(), h = Math.round(st.maxHp * 0.1); G.hp = Math.min(st.maxHp, G.hp + h); pop(`+${h}`, 'var(--good)'); }
      if (foe.shield) {
        foe.combo++; await fx.heroAttack?.(a);
        if (foe.combo >= foe.needCombo) { foe.shield = false; foe.shieldDone = true; log = '💥 Energiskjoldet brister!'; sfx('boom'); const d = Math.round(ctx.stats().atk * 2.2); foe.hp = Math.max(0, foe.hp - d); pop(`−${d}`, 'var(--gold)', true); await fx.enemyHit?.(true); }
        else { log = `Skjoldet sprækker … ${foe.combo}/${foe.needCombo}`; sfx('beep'); }
      } else {
        const st = ctx.stats(), mult = a === 'power' ? 1.8 : a === 'guard' ? 0.6 : 1, bonus = 1 + 0.1 * Math.min(streak - 1, 5);
        const crit = a === 'power' && kadet.cls === 'mekaniker' ? 1.25 : 1;
        const d = Math.max(1, Math.round(st.atk * mult * bonus * crit * (0.9 + Math.random() * 0.2)));
        await fx.heroAttack?.(a);
        foe.hp = Math.max(0, foe.hp - d); pop(`−${d}`, a === 'power' ? 'var(--kraft)' : '#fff', true); fx.enemyHit?.(false);
        log = a === 'power' ? `⚡ ${cls.power}! ${d} i skade.` : `Fuldtræffer! ${d} i skade.`;
        if (kadet.cls === 'pilot' && foe.hp > 0 && Math.random() < 0.35) { const e = Math.round(st.atk * 0.4); foe.hp = Math.max(0, foe.hp - e); setTimeout(() => pop(`−${e}`, 'var(--gold)', true), 250); log += ' Ekstra skud!'; }
      }
      if (enemy.boss && !foe.shieldDone && !foe.shield && foe.hp > 0 && foe.hp <= foe.maxHp / 2) {
        foe.shield = true; foe.combo = 0; foe.needCombo = enemy.combo || 2; log = `⚡ ${foe.name} hæver et energiskjold! Svar rigtigt ${foe.needCombo} gange i træk.`; sfx('hint');
      }
      if (enemy.phase2 && foe.hp <= 0 && !foe.phase2Done) {
        foe.phase2Done = true; foe.hp = Math.round(foe.maxHp * 0.4); foe.shield = true; foe.combo = 0; foe.needCombo = 3; foe.shieldDone = false;
        log = `😈 “Troede du, det var slut?!” ${foe.name} rejser sig igen med et skjold. 3 rigtige i træk!`; sfx('rankup');
      }
      if (foe.hp <= 0) { result = 'win'; break; }
    } else {
      if (foe.shield) foe.combo = 0;
      const st = ctx.stats(); let d = Math.max(2, Math.round(foe.atk - st.def * 0.5) * (0.9 + Math.random() * 0.2) | 0);
      if (guard) { d = Math.max(1, Math.round(d * 0.35)); guard = false; }
      await fx.enemyAttack?.(); G.hp = Math.max(0, G.hp - d); pop(`−${d}`, 'var(--bad)'); fx.heroHit?.();
      log = `${foe.name} rammer dig for ${d}.`;
      if (G.hp <= 0) { result = 'lose'; break; }
    }
    if (a !== 'guard' && res.ok) guard = guard && a === 'guard';
  }
  draw();
  await wait(result === 'win' ? 700 : 400);
  ui.remove(); acts.remove(); document.body.classList.remove('in-battle');
  return result;
}
