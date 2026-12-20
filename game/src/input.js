// input.js — keyboard + mouse. Arrows/WASD fly, Shift/Ctrl throttle,
// mouse drag steers, wheel throttles, and every system has a key:
// G gear, F flaps, Space drop/photo, C camera, P pause, H help, M mute.
export class Input {
  constructor(canvas, hooks) {
    this.keys = {}; this.hooks = hooks; this.wheel = 0;
    this.mousePitch = 0; this.mouseRoll = 0; this.dragging = false;
    addEventListener('keydown', e => {
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) hooks.key(e.key.toLowerCase());
      this.keys[e.key.toLowerCase()] = true;
    });
    addEventListener('keyup', e => { this.keys[e.key.toLowerCase()] = false; });
    canvas.addEventListener('pointerdown', e => { this.dragging = true; this.lx = e.clientX; this.ly = e.clientY; hooks.click(e); });
    addEventListener('pointerup', () => { this.dragging = false; this.mousePitch = 0; this.mouseRoll = 0; });
    addEventListener('pointermove', e => {
      if (!this.dragging) return;
      this.mouseRoll = Math.max(-1, Math.min(1, (e.clientX - this.lx) / 130));
      this.mousePitch = Math.max(-1, Math.min(1, (this.ly - e.clientY) / 130));
    });
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.wheel += e.deltaY < 0 ? 1 : -1; }, { passive: false });
  }
  frame() {
    const k = this.keys, wheel = this.wheel; this.wheel = 0;
    return {
      pitchUp: k['arrowup'] || k['w'], pitchDown: k['arrowdown'] || k['s'],
      rollLeft: k['arrowleft'] || k['a'], rollRight: k['arrowright'] || k['d'],
      throttleUp: k['shift'], throttleDown: k['control'] || k['x'],
      mousePitch: this.mousePitch, mouseRoll: this.mouseRoll, wheel,
    };
  }
}
export const CONTROLS = [
  ['↑ / W', 'Nose up'], ['↓ / S', 'Nose down'], ['← → / A D', 'Bank & turn'],
  ['Shift / Ctrl', 'Throttle up / down'], ['Mouse drag', 'Steer'], ['Wheel', 'Throttle'],
  ['Space', 'Drop crate / take photo'], ['F', 'Flaps'], ['G', 'Landing gear'],
  ['C', 'Camera: chase / cockpit / tower'], ['P', 'Pause'], ['H', 'Help'],
  ['M', 'Sound on/off'], ['R', 'Restart sortie'], ['Enter', 'Start / confirm'],
  ['1–6', 'Pick chapter'], ['T', 'Season: 144 sortie cards'],
  ['B', 'Refit: 40 in the shop'], ['Esc', 'Back to hangar'],
];
