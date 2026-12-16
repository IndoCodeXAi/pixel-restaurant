'use strict';
class GameScene extends Phaser.Scene {
constructor() { super('game'); }
create(data) {
this.world = data.world || new World();
window.WORLD = this.world;
this.dialog = null;
this.placeMode = null;
this.customerImgs = new Map();
this.empImgs = new Map();
this.dishImgs = new Map();
this.bars = this.add.graphics().setDepth(700);
this.buildTiles();
this.playerImg = this.add.image(0, 0, 'pld0').setDepth(500);
this.servingImg = this.add.image(0, 0, 'food_nasi').setDepth(501).setVisible(false);
const cam = this.cameras.main;
cam.setBounds(0, OY, MAPW * TILE, MAPH * TILE);
cam.setZoom(window.zoomLevel || 1.25);
cam.startFollow(this.playerImg, true, 0.15, 0.15);
if (!this.scene.isActive('ui')) this.scene.launch('ui');
this.ui = this.scene.get('ui');
if (window.SFX && window.SFX.bgm && !window.SFX.bgm.playing()) window.SFX.bgm.play();
}
sfx(n) { this.world.sfx(n); }
toast(msg) { if (this.ui && this.ui.toast) this.ui.toast(msg); }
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
}
}
