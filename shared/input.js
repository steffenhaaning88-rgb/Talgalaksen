// Keyboard + mouse + touch input shared by the 3D games.
//   const input = createInput(canvas);
//   input.move   → { x, y } in −1..1 (WASD/arrows or the left touch joystick)
//   input.look   → { dx, dy } mouse/touch drag since last frame (call input.endFrame() each frame)
//   input.down('Space'), input.pressed('KeyE') (true once per press)
export const isTouch = typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

export function createInput(canvas, { joystick = true } = {}) {
  const held = new Set(), once = new Set();
  const state = { move: { x: 0, y: 0 }, look: { dx: 0, dy: 0 }, enabled: true };
  addEventListener('keydown', (e) => { if (!state.enabled || e.target.tagName === 'INPUT') return; if (!held.has(e.code)) once.add(e.code); held.add(e.code); });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  // mouse drag to look (right or left button on the canvas)
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') { drag = { x: e.clientX, y: e.clientY }; try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer lock is active */ } } });
  canvas.addEventListener('pointermove', (e) => { if (drag && e.pointerType === 'mouse') { state.look.dx += e.clientX - drag.x; state.look.dy += e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; } });
  canvas.addEventListener('pointerup', () => (drag = null));

  // touch: left half = joystick, right half = look
  let stick = null, el = null, knob = null; const touchLook = new Map();
  if (isTouch && joystick) {
    el = document.createElement('div'); el.id = 'joy';
    el.style.cssText = 'position:fixed;left:24px;bottom:24px;width:120px;height:120px;border-radius:50%;border:2px solid rgba(120,200,255,.45);background:rgba(10,20,40,.35);z-index:15;touch-action:none';
    knob = document.createElement('div');
    knob.style.cssText = 'position:absolute;left:35px;top:35px;width:50px;height:50px;border-radius:50%;background:rgba(95,212,255,.6)';
    el.appendChild(knob); document.body.appendChild(el);
    const upd = (t) => { const r = el.getBoundingClientRect(), cx = r.left + 60, cy = r.top + 60; let x = (t.clientX - cx) / 50, y = (t.clientY - cy) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } state.move.x = x; state.move.y = -y; knob.style.transform = `translate(${x * 35}px,${y * 35}px)`; };
    el.addEventListener('touchstart', (e) => { e.preventDefault(); stick = e.changedTouches[0].identifier; upd(e.changedTouches[0]); }, { passive: false });
    el.addEventListener('touchmove', (e) => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === stick) upd(t); }, { passive: false });
    const end = (e) => { for (const t of e.changedTouches) if (t.identifier === stick) { stick = null; state.move.x = state.move.y = 0; knob.style.transform = ''; } };
    el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
    canvas.addEventListener('touchstart', (e) => { for (const t of e.changedTouches) touchLook.set(t.identifier, { x: t.clientX, y: t.clientY }); }, { passive: true });
    canvas.addEventListener('touchmove', (e) => { for (const t of e.changedTouches) { const p = touchLook.get(t.identifier); if (p) { state.look.dx += t.clientX - p.x; state.look.dy += t.clientY - p.y; touchLook.set(t.identifier, { x: t.clientX, y: t.clientY }); } } }, { passive: true });
    canvas.addEventListener('touchend', (e) => { for (const t of e.changedTouches) touchLook.delete(t.identifier); });
  }

  return Object.assign(state, {
    down: (code) => state.enabled && held.has(code),
    pressed: (code) => { if (state.enabled && once.has(code)) { once.delete(code); return true; } return false; },
    /** Read keyboard into move (keeps the joystick value when no key is held). */
    update() {
      if (stick !== null) return;
      const k = (a, b) => (held.has(a) || held.has(b) ? 1 : 0);
      state.move.x = state.enabled ? k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') : 0;
      state.move.y = state.enabled ? k('KeyW', 'ArrowUp') - k('KeyS', 'ArrowDown') : 0;
    },
    endFrame() { state.look.dx = state.look.dy = 0; once.clear(); },
    showStick(v) { if (el) el.style.display = v ? '' : 'none'; },
  });
}
