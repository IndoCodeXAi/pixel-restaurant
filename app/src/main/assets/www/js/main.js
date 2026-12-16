/* main.js — Input Game Boy (D-Pad geser 8 arah, multi-touch), SFX, konfigurasi Phaser */
'use strict';

const Input = {
  held: {},
  edges: [],
  press(b) { if (!this.held[b]) this.edges.push(b); this.held[b] = true; },
  release(b) { this.held[b] = false; },
  consume() { const e = this.edges.slice(); this.edges.length = 0; return e; },
  setHeld(b, on) {
    if (on && !this.held[b]) this.press(b);
    else if (!on && this.held[b]) this.release(b);
  }
};

const DIRS = ['up', 'down', 'left', 'right'];
const dpadEl = document.getElementById('dpad');
const arrEls = {
  up: document.getElementById('d-up'), down: document.getElementById('d-down'),
  left: document.getElementById('d-left'), right: document.getElementById('d-right')
};
let dpadPointer = null;

function dpadEval(x, y) {
  const r = dpadEl.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const dx = x - cx, dy = y - cy;
  const dead = r.width * 0.09;
  const dist = Math.hypot(dx, dy);
  const nx = dist > dead ? dx / dist : 0;
  const ny = dist > dead ? dy / dist : 0;
  const TH = 0.38;
  Input.setHeld('left', nx < -TH);
  Input.setHeld('right', nx > TH);
  Input.setHeld('up', ny < -TH);
  Input.setHeld('down', ny > TH);
  arrEls.up.classList.toggle('on', ny < -TH);
  arrEls.down.classList.toggle('on', ny > TH);
  arrEls.left.classList.toggle('on', nx < -TH);
  arrEls.right.classList.toggle('on', nx > TH);
}
function dpadClear() {
  DIRS.forEach(b => Input.setHeld(b, false));
  Object.values(arrEls).forEach(el => el.classList.remove('on'));
}
dpadEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (dpadPointer !== null) return;
  dpadPointer = e.pointerId;
  try { dpadEl.setPointerCapture(e.pointerId); } catch (err) {}
  dpadEval(e.clientX, e.clientY);
});
dpadEl.addEventListener('pointermove', (e) => {
  if (e.pointerId !== dpadPointer) return;
  e.preventDefault();
  dpadEval(e.clientX, e.clientY);
});
const dpadEnd = (e) => {
  if (e.pointerId !== dpadPointer) return;
  dpadPointer = null;
  dpadClear();
};
dpadEl.addEventListener('pointerup', dpadEnd);
dpadEl.addEventListener('pointercancel', dpadEnd);

function bindBtn(id) {
  const el = document.getElementById(id);
  const down = (e) => { e.preventDefault(); Input.press(id); el.classList.add('on'); };
  const up = (e) => { e.preventDefault(); Input.release(id); el.classList.remove('on'); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
}
['a', 'b', 'start', 'select'].forEach(bindBtn);

const KEYMAP = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyX: 'a', KeyZ: 'b', Enter: 'start', ShiftLeft: 'select', ShiftRight: 'select'
};
window.addEventListener('keydown', (e) => {
  const b = KEYMAP[e.code];
  if (b) { e.preventDefault(); Input.press(b); }
});
window.addEventListener('keyup', (e) => {
  const b = KEYMAP[e.code];
  if (b) { e.preventDefault(); Input.release(b); }
});
window.onAndroidBack = () => Input.press('b');
window.onAndroidPause = () => { if (window.Howl) Howler.mute(true); };
window.onAndroidResume = () => { if (window.Howl) Howler.mute(!!window.muted); };

window.muted = false;
window.zoomLevel = 1.25;
function initSfx() {
  const mk = (src, opts) => new Howl(Object.assign({ src: [src], format: ['wav'], preload: true }, opts || {}));
  window.SFX = {
    blip: mk('sfx/blip.wav'),
    coin: mk('sfx/coin.wav'),
    angry: mk('sfx/angry.wav'),
    sizzle: mk('sfx/sizzle.wav'),
    buy: mk('sfx/buy.wav'),
    dayend: mk('sfx/dayend.wav'),
    bgm: mk('sfx/bgm.wav', { loop: true, volume: 0.35 })
  };
  Howler.mute(false);
}

const config = {
  type: Phaser.AUTO,
  width: 160,
  height: 90,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#9bbc0f',
  parent: 'screen',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [BootScene, TitleScene, GameScene, UIScene]
};
window.game = new Phaser.Game(config);
