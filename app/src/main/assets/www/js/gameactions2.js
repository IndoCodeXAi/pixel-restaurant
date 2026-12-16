/* gameactions2.js — lanjutan metode GameScene */
GameScene.prototype.openBuyFurn = function () {
  const w = this.world;
  const items = Object.keys(FURNITURE).map(k => ({
    label: FURNITURE[k].nama, info: formatRp(FURNITURE[k].harga)
  }));
  this.dialog = new GbDialog(this.ui, {
    title: 'BELI FURNITUR', items, footer: 'PILIH LALU TEMPATKAN',
    onPick: (i) => {
      const k = Object.keys(FURNITURE)[i];
      const def = FURNITURE[k];
      if (w.money < def.harga) { this.toast('UANG TIDAK CUKUP!'); return; }
      this.placeMode = { defId: k, def };
      this.toast('PILIH TILE DEPANMU (A=PASANG)');
    }
  });
};

GameScene.prototype.openSellFurn = function () {
  const w = this.world;
  const items = w.furn.map(f => ({
    label: f.def.nama + ' ' + f.id, info: f.gx + ',' + f.gy
  }));
  if (!items.length) { this.toast('TIDAK ADA FURNITUR.'); return; }
  this.dialog = new GbDialog(this.ui, {
    title: 'JUAL FURNITUR (50%)', items,
    onPick: (i) => {
      w.sellFurn(w.furn[i]);
      this.rebuildFurn();
      this.sfx('buy');
    }
  });
};

GameScene.prototype.openExpand = function () {
  const w = this.world;
  if (w.expansions >= EXPANSION_COST.length) { this.toast('AREA SUDAH MAKSIMAL!'); return; }
  const cost = EXPANSION_COST[w.expansions];
  this.dialog = new GbDialog(this.ui, {
    title: 'PERLUAS RESTORAN', items: [{ label: 'PERLUAS!', info: formatRp(cost) }],
    onPick: () => {
      if (w.money < cost) { this.toast('UANG KURANG! BUTUH ' + formatRp(cost)); return; }
      w.money -= cost;
      w.expansions++;
      w.buildGrid();
      this.buildTiles();
      this.sfx('buy');
      this.toast('AREA BARU TERBUKA!');
    }
  });
};

GameScene.prototype.openInfo = function () {
  const w = this.world;
  const lines = [
    'SALDO: ' + formatRp(w.money),
    'HARI ' + w.day + '  JAM ' + w.timeStr(),
    'PELANGGAN HARI INI: ' + w.todayCustomers,
    'REPUTASI: ' + Math.round(w.rep) + '/100',
    'LEVEL ' + w.level + '  XP ' + Math.round(w.xp) + '/' + w.level * 50,
    'PENDAPATAN HARI INI: ' + formatRp(w.todayRevenue),
    'TOTAL PELANGGAN: ' + w.customersServed,
    'UNTUNG BERSIH: ' + formatRp(w.totalProfit)
  ];
  this.dialog = new GbDialog(this.ui, {
    title: 'INFO RESTORAN', items: [{ label: 'OK' }],
    onPick: () => {}, onClose: () => {}
  });
  this.dialog.objs.forEach(o => o.destroy());
  this.dialog.objs = [];
  lines.forEach((s, k) =>
    this.dialog.objs.push(this.ui.add.bitmapText(16, 28 + k * 7, 'f0', s)));
};

GameScene.prototype.showDaySummary = function () {
  const s = this.world.pendingSummary;
  const total = s.salary + s.op;
  const lines = [
    'PENDAPATAN: ' + formatRp(s.revenue),
    'PELANGGAN: ' + s.customers,
    'GAJI KARYAWAN: -' + formatRp(s.salary),
    'OPERASIONAL: -' + formatRp(s.op),
    'SALDO AKHIR: ' + formatRp(this.world.money),
    total > this.world.money ? 'GAGAL BAYAR! REP-5, KARYAWAN RESIGN' : 'AMAN. HARI BARU DIMULAI'
  ];
  this.dialog = new GbDialog(this.ui, {
    title: 'REKAP HARI ' + this.world.day, items: [{ label: 'LANJUT KE HARI BARU' }],
    onPick: () => {
      this.world.finishDay();
      this.buildTiles();
    }
  });
  this.dialog.objs.forEach(o => o.destroy());
  this.dialog.objs = [];
  lines.forEach((ln, k) =>
    this.dialog.objs.push(this.ui.add.bitmapText(14, 30 + k * 8, 'f0', ln)));
};

GameScene.prototype.updatePlaceMode = function (btns, dt) {
  const w = this.world, p = w.player;
  let dx = 0, dy = 0;
  if (Input.held.up) dy -= 1;
  if (Input.held.down) dy += 1;
  if (Input.held.left) dx -= 1;
  if (Input.held.right) dx += 1;
  const moving = dx !== 0 || dy !== 0;
  if (moving) {
    if (dx && dy) { dx *= 0.7; dy *= 0.7; }
    const speed = 3 * TILE * dt;
    const nx = p.x + dx * speed, ny = p.y + dy * speed;
    if (this.canWalkTo(nx, p.y)) p.x = nx;
    if (this.canWalkTo(p.x, ny)) p.y = ny;
    p.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
    p.animT += dt;
    p.frame = (p.animT * 6) % 2 < 1 ? 0 : 1;
  } else p.frame = 0;
  if (!this.ghost) this.ghost = this.add.image(0, 0, this.placeMode.def.sprite).setAlpha(0.6).setDepth(600);
  const t = this.playerTile();
  const dx2 = p.dir === 'l' ? -1 : p.dir === 'r' ? 1 : 0;
  const dy2 = p.dir === 'u' ? -1 : p.dir === 'd' ? 1 : 0;
  const gx = t.x + dx2, gy = t.y + dy2;
  this.ghost.setPosition(gx * TILE + 8, OY + gy * TILE + 8);
  this.ghost.setVisible(true);
  const valid = gy > 0 && gy < w.doorRow() && gx > 0 && gx < MAPW - 1 &&
    !w.furnAt[gx + ',' + gy] && w.grid[gy][gx] !== 1 && w.grid[gy][gx] !== 2 && w.grid[gy][gx] !== 5;
  for (const b of btns) {
    if (b === 'a') {
      if (!valid) { this.toast('TIDAK BISA MENARUH DI SINI!'); break; }
      if (w.money < this.placeMode.def.harga) { this.toast('UANG TIDAK CUKUP!'); break; }
      w.money -= this.placeMode.def.harga;
      w.addFurn(this.placeMode.defId, gx, gy);
      this.rebuildFurn();
      this.sfx('buy');
      this.placeMode = null;
      this.ghost.destroy(); this.ghost = null;
      break;
    }
    if (b === 'b') {
      this.placeMode = null;
      if (this.ghost) { this.ghost.destroy(); this.ghost = null; }
      break;
    }
  }
};

GameScene.prototype.syncSprites = function () {
  const w = this.world;
  const p = w.player;
  this.playerImg.setTexture('pl' + p.dir + p.frame);
  this.playerImg.setPosition(p.x, OY + p.y);
  this.playerImg.setDepth(OY + p.y + 5);
  if (p.serving) {
    this.servingImg.setTexture('food_' + p.serving.menuId).setVisible(true);
    this.servingImg.setPosition(p.x, OY + p.y - 12);
  } else this.servingImg.setVisible(false);
  const seenC = new Set();
  for (const c of w.customers) {
    let img = this.customerImgs.get(c.id);
    if (!img) { img = this.add.image(0, 0, 'cust00'); this.customerImgs.set(c.id, img); }
    const movingF = (c.state === 'walkTable' || c.state === 'walkPay' ||
      c.state === 'leaving' || c.state === 'angry' || c.state === 'enter');
    const frame = movingF ? ((this.time.now / 200) % 2 < 1 ? 0 : 1) : 0;
    img.setTexture('cust' + c.variant + frame);
    img.setPosition(c.x, OY + c.y);
    img.setDepth(OY + c.y + 3);
    seenC.add(c.id);
  }
  for (const [id, img] of this.customerImgs) {
    if (!seenC.has(id)) { img.destroy(); this.customerImgs.delete(id); }
  }
  const seenE = new Set();
  for (const e of w.employees) {
    let img = this.empImgs.get(e.type);
    if (!img) { img = this.add.image(0, 0, e.type + '0'); this.empImgs.set(e.type, img); }
    const movingF = (e.state === 'goStove' || e.carrying);
    const frame = movingF ? ((this.time.now / 200) % 2 < 1 ? 0 : 1) : 0;
    img.setTexture(e.type + frame);
    img.setPosition(e.x, OY + e.y);
    img.setDepth(OY + e.y + 3);
    seenE.add(e.type);
  }
  const seenD = new Set();
  for (const d of w.readyDishes) {
    const key = d.gx + ',' + d.gy;
    let img = this.dishImgs.get(key);
    if (!img) { img = this.add.image(0, 0, 'food_nasi').setDepth(650); this.dishImgs.set(key, img); }
    img.setTexture('food_' + d.menuId);
    img.setPosition(d.gx * TILE + 8, OY + d.gy * TILE + 2);
    seenD.add(key);
  }
  for (const [key, img] of this.dishImgs) {
    if (!seenD.has(key)) { img.destroy(); this.dishImgs.delete(key); }
  }
  this.bars.clear();
  for (const c of w.customers) {
    if (c.state === 'ordered') {
      const bx = c.x - 6, by = OY + c.y - 11;
      this.bars.fillStyle(GB.i0, 1); this.bars.fillRect(bx, by, 12, 3);
      this.bars.fillStyle(c.patience > 40 ? GB.i1 : GB.i0, 1);
      this.bars.fillRect(bx + 1, by + 1, Math.round((c.patience / 100) * 10), 1);
    }
  }
  for (const k of Object.keys(w.stoveBusy)) {
    const s = w.stoveBusy[k];
    const inst = w.furn.find(f => f.id === k);
    if (!inst) continue;
    const bx = inst.gx * TILE, by = OY + inst.gy * TILE - 4;
    this.bars.fillStyle(GB.i0, 1); this.bars.fillRect(bx, by, 16, 3);
    this.bars.fillStyle(GB.i2, 1);
    this.bars.fillRect(bx + 1, by + 1, Math.round((s.t / s.dur) * 14), 1);
  }
};
