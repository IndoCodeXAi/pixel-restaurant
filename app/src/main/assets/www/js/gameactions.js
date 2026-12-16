/* gameactions.js — metode GameScene: interaksi, dialog, HUD, sinkron sprite */
'use strict';

GameScene.prototype.playerTile = function () {
  const p = this.world.player;
  return { x: Math.floor(p.x / TILE), y: Math.floor(p.y / TILE) };
};

GameScene.prototype.nearFurn = function (defId, maxDist) {
  const p = this.world.player;
  let best = null, bd = maxDist || 14;
  for (const f of this.world.furn) {
    if (f.defId !== defId) continue;
    const fx = f.gx * TILE + 8, fy = f.gy * TILE + 8;
    const d = Math.hypot(p.x - fx, p.y - fy);
    if (d < bd) { bd = d; best = f; }
  }
  return best;
};

GameScene.prototype.nearCustomer = function () {
  const p = this.world.player;
  let best = null, bd = 16;
  for (const c of this.world.customers) {
    if (c.state === 'ordered' || c.state === 'lookMenu') {
      const d = Math.hypot(p.x - c.x, p.y - c.y);
      if (d < bd) { bd = d; best = c; }
    }
  }
  return best;
};

GameScene.prototype.updatePlayer = function (dt, btns) {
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
  } else { p.frame = 0; p.animT = 0; }
  for (const b of btns) {
    if (b === 'a') this.interact();
    if (b === 'b') this.cancelAction();
    if (b === 'start') this.openMainMenu();
    if (b === 'select') this.openInfo();
  }
};

GameScene.prototype.canWalkTo = function (nx, ny) {
  const w = this.world;
  for (const [ox, oy] of [[-5, -3], [5, -3], [-5, 2], [5, 2]]) {
    const tx = Math.floor((nx + ox) / TILE);
    const ty = Math.floor((ny + oy) / TILE);
    if (!w.walkable(tx, ty)) return false;
  }
  return true;
};

GameScene.prototype.interact = function () {
  const w = this.world, p = w.player;
  if (p.serving) {
    const c = this.nearCustomer();
    if (c && c.ticket && c.ticket.menuId === p.serving.menuId) {
      this.readyDishGone(p.serving.dish);
      w.deliverTo(c, c.ticket);
      p.serving = null;
      return;
    }
    this.toast('ANTAR KE MEJA PELANGGAN!');
    return;
  }
  const stove = this.nearFurn('kompor');
  if (stove && !w.stoveBusy[stove.id]) {
    const waiting = w.tickets.filter(t => t.state === 'waiting');
    if (!waiting.length) { this.toast('TIDAK ADA PESANAN.'); return; }
    const items = waiting.map(t => ({
      label: MENUS[t.menuId].nama,
      info: w.canCook(t.menuId) ? 'BAHAN OK' : 'BAHAN KURANG'
    }));
    this.dialog = new GbDialog(this, {
      title: 'MASAK PESANAN:', items,
      onPick: (i) => {
        const t = waiting[i];
        if (!w.canCook(t.menuId)) { this.toast('BAHAN KURANG! BELANJA DI RAK'); return; }
        w.startCook(t.menuId, stove, t);
      }
    });
    return;
  }
  if (stove) { this.toast('KOMPOR SEDANG DIPAKAI.'); return; }
  const counter = this.nearFurn('counter');
  if (counter) {
    const dish = w.readyDishes.find(d => d.gx === counter.gx && d.gy === counter.gy);
    if (dish) {
      const t = w.tickets.find(t => t.state === 'ready' && t.menuId === dish.menuId);
      p.serving = { menuId: dish.menuId, ticket: t || null, dish };
      w.readyDishes = w.readyDishes.filter(d => d !== dish);
      this.sfx('blip');
      return;
    }
    this.toast('COUNTER KOSONG.');
    return;
  }
  const shelf = this.nearFurn('rak');
  if (shelf) { this.openShop(); return; }
  const cust = this.nearCustomer();
  if (cust && cust.order) {
    this.toast(MENUS[cust.order].nama + ' UNTUK PELANGGAN');
    return;
  }
  this.toast('...');
};

GameScene.prototype.readyDishGone = function (dish) {
  if (dish) this.world.readyDishes = this.world.readyDishes.filter(d => d !== dish);
};

GameScene.prototype.cancelAction = function () {
  const p = this.world.player;
  if (p.serving) {
    const c = this.world.furn.find(f => f.defId === 'counter' &&
      !this.world.readyDishes.find(d => d.gx === f.gx && d.gy === f.gy));
    this.world.readyDishes.push({
      menuId: p.serving.menuId, gx: c ? c.gx : Math.floor(p.x / TILE), gy: c ? c.gy : Math.floor(p.y / TILE)
    });
    if (p.serving.ticket) p.serving.ticket.state = 'ready';
    p.serving = null;
    this.toast('MAKANAN DILETAKKAN.');
  }
};

GameScene.prototype.openShop = function () {
  const w = this.world;
  const items = Object.keys(INGREDIENTS).map(k => ({
    label: INGREDIENTS[k].nama + ' x' + (w.stock[k] || 0),
    info: formatRp(INGREDIENTS[k].harga)
  }));
  this.dialog = new GbDialog(this, {
    title: 'BELANJA BAHAN', items, footer: 'A=BELI 1  B=KELUAR',
    onPick: (i) => {
      const k = Object.keys(INGREDIENTS)[i];
      const harga = INGREDIENTS[k].harga;
      if (w.money < harga) { this.toast('UANG TIDAK CUKUP!'); return; }
      w.money -= harga;
      w.stock[k] = (w.stock[k] || 0) + 1;
      this.sfx('buy');
      this.openShop();
    }
  });
};

GameScene.prototype.openMainMenu = function () {
  const w = this.world;
  const items = [
    'SIMPROGRES', 'BELANJA BAHAN', 'HARGA MENU', 'KARYAWAN',
    'BELI FURNITUR', 'JUAL FURNITUR', 'UPGRADE DAPUR', 'PERLUAS AREA',
    'SUARA', 'KE MENU UTAMA'
  ];
  this.dialog = new GbDialog(this, {
    title: 'MENU RESTORAN', items,
    onPick: (i) => {
      switch (i) {
        case 0: {
          const ok = w.save();
          this.toast(ok ? 'PROGRES TERSIMPAN!' : 'GAGAL MENYIMPAN');
          break;
        }
        case 1: this.openShop(); break;
        case 2: this.openPrices(); break;
        case 3: this.openEmployees(); break;
        case 4: this.openBuyFurn(); break;
        case 5: this.openSellFurn(); break;
        case 6: {
          const cost = upgradeDapurCost(w.kitchenLevel);
          if (w.money < cost) { this.toast('UANG KURANG! BUTUH ' + formatRp(cost)); return; }
          w.money -= cost;
          w.kitchenLevel++;
          this.sfx('buy');
          this.toast('DAPUR LV' + w.kitchenLevel + '! MASAK LEBIH CEPAT');
          break;
        }
        case 7: this.openExpand(); break;
        case 8: {
          window.muted = !window.muted;
          if (window.Howl) Howler.mute(window.muted);
          this.toast('SUARA: ' + (window.muted ? 'MATI' : 'NYALA'));
          break;
        }
        case 9: {
          w.save();
          if (window.SFX && window.SFX.bgm) window.SFX.bgm.stop();
          this.scene.start('title');
          break;
        }
      }
    }
  });
};

GameScene.prototype.openPrices = function () {
  const w = this.world;
  const unlocked = Object.keys(MENUS).filter(k => MENUS[k].unlock <= w.level);
  const items = unlocked.map(k => {
    const m = MENUS[k];
    const h = Math.round(m.harga * w.priceMul[k]);
    return { label: m.nama, info: formatRp(h) + ' x' + w.priceMul[k].toFixed(1) };
  });
  this.dialog = new GbDialog(this, {
    title: 'ATUR HARGA', items, footer: 'A=PILIH  B=KELUAR',
    onPick: (i) => {
      const k = unlocked[i];
      this.dialog = new GbDialog(this, {
        title: MENUS[k].nama,
        items: [{ label: 'NAIK +10%' }, { label: 'TURUN -10%' }, { label: 'RESET 100%' }],
        onPick: (j) => {
          if (j === 0) w.priceMul[k] = Math.min(1.5, w.priceMul[k] + 0.1);
          if (j === 1) w.priceMul[k] = Math.max(0.5, w.priceMul[k] - 0.1);
          if (j === 2) w.priceMul[k] = 1;
          this.openPrices();
        }
      });
    }
  });
};

GameScene.prototype.openEmployees = function () {
  const w = this.world;
  const items = Object.keys(EMPLOYEES).map(k => {
    const d = EMPLOYEES[k];
    const ada = w.hasEmployee(k);
    return { label: ada ? d.nama + ' (AKTIF)' : 'REKRUT ' + d.nama,
             info: ada ? 'GAJI ' + formatRp(d.gaji) : formatRp(d.rekrut) + ' ' + d.efek };
  });
  this.dialog = new GbDialog(this, {
    title: 'KARYAWAN', items,
    onPick: (i) => {
      const k = Object.keys(EMPLOYEES)[i];
      if (w.hasEmployee(k)) {
        this.dialog = new GbDialog(this, {
          title: EMPLOYEES[k].nama, items: [{ label: 'KELUARKAN' }, { label: 'BIARKAN' }],
          onPick: (j) => { if (j === 0) { w.fire(k); this.toast('KARYAWAN KELUAR.'); } }
        });
      } else {
        if (w.hire(k)) this.toast(EMPLOYEES[k].nama + ' BERGABUNG!');
        else this.toast('UANG TIDAK CUKUP!');
      }
    }
  });
};

GameScene.prototype.openBuyFurn = function () {
  const w = this.world;
  const items = Object.keys(FURNITURE).map(k => ({
    label: FURNITURE[k].nama, info: formatRp(FURNITURE[k].harga)
  }));
  this.dialog = new GbDialog(this, {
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
  this.dialog = new GbDialog(this, {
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
  this.dialog = new GbDialog(this, {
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
    'KARYAWAN: ' + w.employees.length + ' ORANG',
    'PENDAPATAN HARI INI: ' + formatRp(w.todayRevenue),
    'TOTAL PELANGGAN: ' + w.customersServed,
    'UNTUNG BERSIH: ' + formatRp(w.totalProfit)
  ];
  this.dialog = new GbDialog(this, {
    title: 'INFO RESTORAN', items: [{ label: 'OK' }],
    onPick: () => {}, onClose: () => {}
  });
  this.dialog.objs.forEach(o => o.destroy());
  this.dialog.objs = [];
  lines.forEach((s, k) =>
    this.dialog.objs.push(this.add.bitmapText(16, 40 + k * 9, 'f0', s)));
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
  this.dialog = new GbDialog(this, {
    title: 'REKAP HARI ' + this.world.day, items: [{ label: 'LANJUT KE HARI BARU' }],
    onPick: () => {
      this.world.finishDay();
      this.buildTiles();
    }
  });
  this.dialog.objs.forEach(o => o.destroy());
  this.dialog.objs = [];
  lines.forEach((ln, k) =>
    this.dialog.objs.push(this.add.bitmapText(14, 40 + k * 9, 'f0', ln)));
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

GameScene.prototype.updateHud = function () {
  const w = this.world;
  this.hudMoney.setText(formatRp(w.money));
  this.hudTime.setText(w.timeStr());
  this.hudDay.setText('H' + w.day);
  this.hudLevel.setText('LV' + w.level);
  this.hudTickets.setText('x' + w.tickets.length);
  const filled = Math.ceil(w.rep / 20);
  this.hearts.forEach((h, i) => h.setTexture(i < filled ? 'heart1' : 'heart0'));
  this.hudServing.setVisible(!!w.player.serving);
  if (w.player.serving) this.hudServing.setTexture('food_' + w.player.serving.menuId);
};
