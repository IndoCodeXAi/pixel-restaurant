/* dialog.js — Dialog gaya Game Boy (panel, pilihan, navigasi D-Pad) */
'use strict';

class GbDialog {
  constructor(scene, opts) {
    this.scene = scene;
    this.opts = opts;
    this.sel = 0;
    this.objs = [];
    this.container = scene.add.container(0, 0).setDepth(900);
    const g = scene.add.graphics();
    const X = 10, Y = 30, W = 140, H = 88;
    g.fillStyle(GB.i0, 1); g.fillRect(X, Y, W, H);
    g.fillStyle(GB.i3, 1); g.fillRect(X + 2, Y + 2, W - 4, H - 4);
    g.fillStyle(GB.i0, 1); g.fillRect(X + 2, Y + 2, W - 4, 11);
    this.container.add(g);
    this.panel = { X: X + 6, Y: Y, W: W - 12, H: H };
    this.refresh();
  }

  destroy() {
    this.container.destroy();
    this.objs = [];
  }

  refresh() {
    this.objs.forEach(o => o.destroy());
    this.objs = [];
    const o = this.opts;
    const tx = this.panel.X, ty = this.panel.Y;
    this.objs.push(this.scene.add.bitmapText(tx, ty + 3, 'f3', o.title || ''));
    const items = o.items || [];
    const start = Math.max(0, Math.min(this.sel - 3, items.length - 6));
    for (let i = start; i < Math.min(items.length, start + 6); i++) {
      const row = i - start;
      const it = items[i];
      const prefix = (i === this.sel) ? '>' : ' ';
      this.objs.push(this.scene.add.bitmapText(tx, ty + 16 + row * 9, 'f0', prefix + it.label));
      if (it.info)
        this.objs.push(this.scene.add.bitmapText(tx + 4, ty + 22 + row * 9, 'f0', it.info));
    }
    if (o.footer) {
      const fh = this.panel.H - 12;
      this.objs.push(this.scene.add.bitmapText(tx, ty + fh, 'f0', o.footer));
    }
  }

  handle(btns) {
    const o = this.opts;
    for (const b of btns) {
      const n = (o.items || []).length;
      if (b === 'up' && this.sel > 0) { this.sel--; this.refresh(); this.scene.sfx && this.scene.sfx('blip'); }
      if (b === 'down' && this.sel < n - 1) { this.sel++; this.refresh(); this.scene.sfx && this.scene.sfx('blip'); }
      if (b === 'a') {
        const i = this.sel;
        this.destroy();
        if (o.onPick) o.onPick(i);
        return;
      }
      if (b === 'b') {
        this.destroy();
        if (o.onClose) o.onClose();
        return;
      }
    }
  }
}
