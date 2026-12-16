/* ui.js — UIScene: HUD, dialog & toast (kamera tanpa zoom, canvas 160x90) */
'use strict';
class UIScene extends Phaser.Scene {
  constructor() { super('ui'); }
  create() {
    this.dialog = null;
    const g = this.add.graphics().setDepth(800);
    g.fillStyle(GB.i3, 1); g.fillRect(0, 0, 160, 16);
    g.fillStyle(GB.i1, 1); g.fillRect(0, 14, 160, 2);
    this.hudMoney = this.add.bitmapText(2, 2, 'f0', '').setDepth(801);
    this.hudTime = this.add.bitmapText(122, 2, 'f0', '').setDepth(801);
    this.hudDay = this.add.bitmapText(76, 2, 'f0', '').setDepth(801);
    this.hearts = [];
    for (let i = 0; i < 5; i++) this.hearts.push(this.add.image(6 + i * 8, 10, 'heart1').setDepth(801));
    this.hudLevel = this.add.bitmapText(52, 8, 'f0', '').setDepth(801);
    this.hudTickets = this.add.bitmapText(92, 8, 'f0', '').setDepth(801);
    this.add.image(120, 11, 'ticket').setDepth(801);
    this.hudServing = this.add.image(134, 11, 'food_nasi').setDepth(801).setVisible(false);
    this.toastTxt = this.add.bitmapText(80, 42, 'f0', '').setOrigin(0.5).setDepth(850).setAlpha(0);
  }
  sfx(n) { if (window.SFX && window.SFX[n]) window.SFX[n].play(); }
  toast(msg) {
    this.toastTxt.setText(msg).setAlpha(1);
    this.tweens.killTweensOf(this.toastTxt);
    this.tweens.add({ targets: this.toastTxt, alpha: 0, delay: 900, duration: 400 });
  }
  update() {
    const w = window.WORLD;
    if (!w) return;
    this.hudMoney.setText(formatRp(w.money));
    this.hudTime.setText(w.timeStr());
    this.hudDay.setText('H' + w.day);
    this.hudLevel.setText('LV' + w.level);
    this.hudTickets.setText('x' + w.tickets.length);
    const filled = Math.ceil(w.rep / 20);
    this.hearts.forEach((h, i) => h.setTexture(i < filled ? 'heart1' : 'heart0'));
    this.hudServing.setVisible(!!w.player.serving);
    if (w.player.serving) this.hudServing.setTexture('food_' + w.player.serving.menuId);
  }
}
