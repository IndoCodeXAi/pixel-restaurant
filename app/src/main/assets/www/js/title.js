/* title.js — Scene Boot & Title (menu New Game / Continue / dll) */
'use strict';

class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  create() {
    registerTextures(this);
    initSfx();
    this.scene.start('title');
  }
}

class TitleScene extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    const g = this.add.graphics();
    g.fillStyle(GB.i3, 1); g.fillRect(0, 0, 160, 144);
    g.fillStyle(GB.i1, 1); g.fillRect(0, 0, 160, 2); g.fillRect(0, 142, 160, 2);
    g.fillRect(0, 0, 2, 144); g.fillRect(158, 0, 2, 144);
    g.fillStyle(GB.i0, 1); g.fillRect(14, 16, 132, 40);
    g.fillStyle(GB.i1, 1); g.fillRect(16, 18, 128, 36);
    this.add.bitmapText(24, 24, 'f3', 'PIXEL');
    this.add.bitmapText(24, 34, 'f2', 'RESTAURANT');
    this.add.bitmapText(30, 46, 'f2', 'GAME BOY EDITION');
    this.add.image(20, 84, 'table');
    this.add.image(140, 84, 'stove');
    this.add.image(80, 90, 'cust00');
    this.add.image(100, 90, 'chef0');
    this.add.bitmapText(34, 126, 'f0', '(C)2026 INDOCODEXAI');
    this.items = null;
    this.sel = 0;
    this.buildMenu();
  }

  buildMenu() {
    if (this.menuObjs) this.menuObjs.forEach(o => o.destroy());
    const w = new World();
    this.hasSave = w.hasSave();
    this.items = this.hasSave
      ? ['LANJUTKAN', 'GAME BARU', 'CARA MAIN', 'SUARA: ' + (window.muted ? 'MATI' : 'NYALA')]
      : ['GAME BARU', 'CARA MAIN', 'SUARA: ' + (window.muted ? 'MATI' : 'NYALA')];
    this.menuObjs = [];
    this.items.forEach((s, i) => {
      const prefix = i === this.sel ? '>' : ' ';
      this.menuObjs.push(this.add.bitmapText(48, 64 + i * 12, 'f0', prefix + s));
    });
  }

  sfx(n) { if (window.SFX && window.SFX[n]) window.SFX[n].play(); }

  update() {
    for (const b of Input.consume()) {
      const n = this.items.length;
      if (b === 'up') { this.sel = (this.sel + n - 1) % n; this.buildMenu(); this.sfx('blip'); }
      if (b === 'down') { this.sel = (this.sel + 1) % n; this.buildMenu(); this.sfx('blip'); }
      if (b === 'a' || b === 'start') this.choose(this.sel);
    }
  }

  choose(i) {
    const label = this.items[i];
    if (label === 'LANJUTKAN') {
      const w = new World();
      if (w.load()) this.startGame(w);
      else this.toast('SAVE RUSAK');
    } else if (label === 'GAME BARU') {
      const w = new World();
      this.startGame(w);
    } else if (label === 'CARA MAIN') {
      this.dialog = new GbDialog(this, {
        title: 'CARA MAIN', items: [{ label: 'OK' }],
        onPick: () => {}, onClose: () => {}
      });
      this.dialog.objs.forEach(o => o.destroy());
      this.dialog.objs = [];
      const lines = [
        'D-PAD: JALAN',
        'A: AMBIL PESANAN/MASAK',
        '   ANTAR MAKANAN/BELANJA',
        'B: BATAL',
        'START: MENU RESTORAN',
        'SELECT: INFO RESTORAN',
        'JANGAN BIARKAN PELANGGAN',
        'KESABARANNYA HABIS!'];
      lines.forEach((s, k) =>
        this.dialog.objs.push(this.add.bitmapText(16, 44 + k * 9, 'f0', s)));
    } else if (label.indexOf('SUARA') === 0) {
      window.muted = !window.muted;
      if (window.Howl) Howler.mute(window.muted);
      this.buildMenu();
    }
  }

  startGame(w) {
    if (window.SFX && window.SFX.bgm) window.SFX.bgm.play();
    this.scene.start('game', { world: w });
  }

  toast(msg) {
    this.add.bitmapText(40, 100, 'f0', msg);
  }
}
