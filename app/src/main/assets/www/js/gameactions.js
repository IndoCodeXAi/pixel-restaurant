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
    this.dialog = new GbDialog(this.ui, {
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
  this.dialog = new GbDialog(this.ui, {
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
    'ZOOM: x' + (window.zoomLevel || 1.25), 'SUARA', 'KE MENU UTAMA'
  ];
  this.dialog = new GbDialog(this.ui, {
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
          const zs = [1, 1.25, 1.5, 2];
          const i0 = zs.indexOf(window.zoomLevel || 1.25);
          window.zoomLevel = zs[(i0 + 1) % zs.length];
          this.cameras.main.setZoom(window.zoomLevel);
          this.toast('ZOOM: x' + window.zoomLevel);
          this.openMainMenu();
          return;
        }
        case 9: {
          window.muted = !window.muted;
          if (window.Howl) Howler.mute(window.muted);
          this.toast('SUARA: ' + (window.muted ? 'MATI' : 'NYALA'));
          this.openMainMenu();
          return;
        }
        case 10: {
          w.save();
          window.WORLD = null;
          if (window.SFX && window.SFX.bgm) window.SFX.bgm.stop();
          this.scene.stop('ui');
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
  this.dialog = new GbDialog(this.ui, {
    title: 'ATUR HARGA', items, footer: 'A=PILIH  B=KELUAR',
    onPick: (i) => {
      const k = unlocked[i];
      this.dialog = new GbDialog(this.ui, {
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
  this.dialog = new GbDialog(this.ui, {
    title: 'KARYAWAN', items,
    onPick: (i) => {
      const k = Object.keys(EMPLOYEES)[i];
      if (w.hasEmployee(k)) {
        this.dialog = new GbDialog(this.ui, {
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
