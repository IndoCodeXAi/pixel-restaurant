/* main.js — Input Game Boy, SFX Howler, konfigurasi Phaser */
'use strict';

// ---------- Input ----------
const Input = {
  held: {},
  edges: [],
  press(b) { if (!this.held[b]) this.edges.push(b); this.held[b] = true; },
  release(b) { this.held[b] = false; },
  consume() { const e = this.edges.slice(); this.edges.length = 0; return e; }
};

const KEYMAP = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyX: 'a', KeyZ: 'b', Enter: 'start', ShiftLeft: 'select', ShiftRight: 'select'
};

document.querySelectorAll('.dbtn, .abtn, .sbtn').forEach(el => {
  const b = el.id;
  if (!['up', 'down', 'left', 'right', 'a', 'b', 'start', 'select'].includes(b)) return;
  const down = (e) => { e.preventDefault(); Input.press(b); el.classList.add('on'); };
  const up = (e) => { e.preventDefault(); Input.release(b); el.classList.remove('on'); };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', up);
});
window.addEventListener('keydown', (e) => {
  const b = KEYMAP[e.code];
  if (b) { e.preventDefault(); Input.press(b); }
});
window.addEventListener('keyup', (e) => {
  const b = KEYMAP[e.code];
  if (b) { e.preventDefault(); Input.release(b); }
});
// tombol back Android = B
window.onAndroidBack = () => Input.press('b');
window.onAndroidPause = () => { if (window.Howl) Howler.mute(true); };
window.onAndroidResume = () => { if (window.Howl) Howler.mute(!!window.muted); };

// ---------- SFX Howler ----------
window.muted = false;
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

// ---------- Phaser ----------
const config = {
  type: Phaser.AUTO,
  width: 160,
  height: 144,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#9bbc0f',
  parent: 'screen',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: [BootScene, TitleScene, GameScene]
};
window.game = new Phaser.Game(config);
