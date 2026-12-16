'use strict';
class GameScene extends Phaser.Scene {
constructor() { super('game'); }
create(data) {
this.world = data.world || new World();
this.dialog = null;
this.placeMode = null;
this.toasts = [];
this.customerImgs = new Map();
this.empImgs = new Map();
this.dishImgs = new Map();
this.bars = this.add.graphics().setDepth(700);
this.buildTiles();
this.buildHud();
this.playerImg = this.add.image(0, 0, 'pld0').setDepth(500);
this.servingImg = this.add.image(0, 0, 'food_nasi').setDepth(501).setVisible(false);
if (window.SFX && window.SFX.bgm && !window.SFX.bgm.playing()) window.SFX.bgm.play();
}
sfx(n) { this.world.sfx(n); }
buildTiles() {
if (this.tileImgs) this.tileImgs.forEach(t => t.destroy());
this.tileImgs = [];
const keys = ['floor', 'wall', 'door', 'floorK', 'mat', 'closed'];
for (let y = 0; y < MAPH; y++)
for (let x = 0; x < MAPW; x++) {
const v = this.world.grid[y][x];
const img = this.add.image(x * TILE + 4, OY + y * TILE + 4, keys[v]).setDepth(10);
this.tileImgs.push(img);
}
this.rebuildFurn();
}
rebuildFurn() {
if (this.furnImgs) this.furnImgs.forEach(f => f.destroy());
this.furnImgs = new Map();
for (const f of this.world.furn) {
const img = this.add.image(f.gx * TILE + 8, OY + f.gy * TILE + 8, f.def.sprite)
.setDepth(OY + f.gy * TILE + 12);
this.furnImgs.set(f.id, img);
}
}
buildHud() {
const g = this.add.graphics().setDepth(800);
g.fillStyle(GB.i3, 1); g.fillRect(0, 0, 160, HUD_H);
g.fillStyle(GB.i1, 1); g.fillRect(0, HUD_H - 2, 160, 2);
this.hudMoney = this.add.bitmapText(2, 2, 'f0', '').setDepth(801);
this.hudTime = this.add.bitmapText(124, 2, 'f0', '').setDepth(801);
this.hudDay = this.add.bitmapText(70, 2, 'f0', '').setDepth(801);
this.hearts = [];
for (let i = 0; i < 5; i++) {
const h = this.add.image(6 + i * 8, 17, 'heart1').setDepth(801);
this.hearts.push(h);
}
this.hudLevel = this.add.bitmapText(52, 14, 'f0', '').setDepth(801);
this.hudTickets = this.add.bitmapText(96, 14, 'f0', '').setDepth(801);
this.add.image(126, 17, 'ticket').setDepth(801);
this.hudServing = this.add.image(140, 17, 'food_nasi').setDepth(801).setVisible(false);
this.toastTxt = this.add.bitmapText(80, 60, 'f0', '').setOrigin(0.5).setDepth(850).setAlpha(0);
}
toast(msg) {
this.toastTxt.setText(msg).setAlpha(1);
this.tweens.killTweensOf(this.toastTxt);
this.tweens.add({ targets: this.toastTxt, alpha: 0, delay: 900, duration: 400 });
}
update(time, delta) {
const dt = Math.min(0.1, delta / 1000);
const w = this.world;
const btns = Input.consume();
if (this.dialog) {
this.dialog.handle(btns);
} else if (w.dayEnded && w.pendingSummary) {
this.showDaySummary();
} else {
if (w.pendingLevelUp) {
w.pendingLevelUp = false;
this.toast('LEVEL UP! SEKARANG LV' + w.level);
this.sfx('buy');
}
if (this.placeMode) {
this.updatePlaceMode(btns, dt);
} else {
w.update(dt);
this.updatePlayer(dt, btns);
}
}
this.syncSprites();
this.updateHud();
}
}
