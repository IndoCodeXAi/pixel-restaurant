/* scenes.js — Scene Phaser: Boot, Title, Game + dialog gaya Game Boy */
'use strict';

// ================= Dialog gaya Game Boy =================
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
      const label = prefix + it.label;
      const color = (i === this.sel) ? 'f0' : 'f0';
      this.objs.push(this.scene.add.bitmapText(tx, ty + 16 + row * 9, color, label));
      if (it.info)
        this.objs.push(this.scene.add.bitmapText(tx + 4, ty + 22 + row * 9, 'f0', it.info));
    }
    if (o.footer) {
      const fh = this.panel.H - 12;
      this.objs.push(this.scene.add.bitmapText(tx, ty + fh, 'f0', o.footer));
    }
    // batas
    if (items.length > 6)
      this.objs.push(this.scene.add.bitmapText(this.panel.X + this.panel.W - 6, ty + 16, 'f0',
        (this.sel > 0 ? '\u2191' : ' ') + (this.sel < items.length - 1 ? '\u2193' : ' ')));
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

// ================= Boot =================
class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }
  create() {
    registerTextures(this);
    initSfx();
    this.scene.start('title');
  }
}

// ================= Title =================
class TitleScene extends Phaser.Scene {
  constructor() { super('title'); }
  create() {
    const g = this.add.graphics();
    g.fillStyle(GB.i3, 1); g.fillRect(0, 0, 160, 144);
    g.fillStyle(GB.i1, 1); g.fillRect(0, 0, 160, 2); g.fillRect(0, 142, 160, 2);
    g.fillRect(0, 0, 2, 144); g.fillRect(158, 0, 2, 144);
    // kotak judul
    g.fillStyle(GB.i0, 1); g.fillRect(14, 16, 132, 40);
    g.fillStyle(GB.i1, 1); g.fillRect(16, 18, 128, 36);
    this.add.bitmapText(24, 24, 'f3', 'PIXEL');
    this.add.bitmapText(24, 34, 'f2', 'RESTAURANT');
    this.add.bitmapText(30, 46, 'f2', 'GAME BOY EDITION');
    // meja mini dekoratif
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
      else { this.toast('SAVE RUSAK'); }
    } else if (label === 'GAME BARU') {
      const w = new World();
      this.startGame(w);
    } else if (label === 'CARA MAIN') {
      this.dialog = new GbDialog(this, {
        title: 'CARA MAIN', items: [{ label: 'OK' }], footer: null,
        onPick: () => {}, onClose: () => {}
      });
      // teks cara main digambar manual di refresh footer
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
    if (window.SFX && window.SFX.bgm) {
      window.SFX.bgm.play();
      window.SFX.bgm._loop = true;
    }
    this.scene.start('game', { world: w });
  }

  toast(msg) {
    this.add.bitmapText(40, 100, 'f0', msg);
  }
}

// ================= Game =================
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
      // level up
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

  // ---------- pemain ----------
  updatePlayer(dt, btns) {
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
      // sumbu X lalu Y dengan cek tabrakan (kotak 10x6 di kaki)
      const canBe = (nx, ny) => {
        for (const [ox, oy] of [[-5, -3], [5, -3], [-5, 2], [5, 2]]) {
          const tx = Math.floor((nx + ox) / TILE), ty = Math.floor((OY + ny + oy - OY) / TILE);
          if (!w.walkable(tx, ty)) return false;
        }
        return true;
      };
      const nx = p.x + dx * speed * 1.0, ny = p.y + dy * speed;
      if (canBe(nx, p.y)) p.x = nx;
      if (canBe(p.x, ny)) p.y = ny;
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
  }

  playerTile() {
    const p = this.world.player;
    return { x: Math.floor(p.x / TILE), y: Math.floor(p.y / TILE) };
  }

  nearFurn(defId, maxDist) {
    const p = this.world.player;
    let best = null, bd = maxDist || 14;
    for (const f of this.world.furn) {
      if (f.defId !== defId) continue;
      const fx = f.gx * TILE + 8, fy = f.gy * TILE + 8;
      const d = Math.hypot(p.x - fx, p.y - fy);
      if (d < bd) { bd = d; best = f; }
    }
    return best;
  }

  nearCustomer() {
    const p = this.world.player;
    let best = null, bd = 16;
    for (const c of this.world.customers) {
      if (c.state === 'ordered' || c.state === 'lookMenu') {
        const d = Math.hypot(p.x - c.x, p.y - c.y);
        if (d < bd) { bd = d; best = c; }
      }
    }
    return best;
  }

  interact() {
    const w = this.world, p = w.player;
    // antar makanan kalau sedang membawa
    if (p.serving) {
      const c = this.nearCustomer();
      if (c && c.ticket && c.ticket.menuId === p.serving.menuId) {
        this.readyDishGone(p.serving.dish);
        w.deliverTo(c, c.ticket);
        p.serving = null;
        return;
      }
      this.toast('Bawa ke meja pelanggan pesanan!');
      return;
    }
    // stove: pilih pesanan utk dimasak
    const stove = this.nearFurn('kompor');
    if (stove && !w.stoveBusy[stove.id]) {
      const waiting = w.tickets.filter(t => t.state === 'waiting');
      if (!waiting.length) { this.toast('Tidak ada pesanan menunggu.'); return; }
      const items = waiting.map(t => ({
        label: MENUS[t.menuId].nama,
        info: w.canCook(t.menuId) ? 'BAHAN OK' : 'BAHAN KURANG'
      }));
      this.dialog = new GbDialog(this, {
        title: 'MASAK PESANAN:', items,
        onPick: (i) => {
          const t = waiting[i];
          if (!w.canCook(t.menuId)) { this.toast('Bahan kurang! Belanja di rak.'); return; }
          w.startCook(t.menuId, stove, t);
        }
      });
      return;
    }
    if (stove) { this.toast('Kompor sedang dipakai.'); return; }
    // counter: ambil makanan siap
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
      this.toast('Counter kosong.');
      return;
    }
    // rak: belanja bahan
    const shelf = this.nearFurn('rak');
    if (shelf) { this.openShop(); return; }
    const cust = this.nearCustomer();
    if (cust && cust.order) {
      this.toast(MENUS[cust.order].nama + ' UNTUK PELANGGAN');
      return;
    }
    this.toast('...');
  }

  readyDishGone(dish) {
    if (dish) this.world.readyDishes = this.world.readyDishes.filter(d => d !== dish);
  }

  cancelAction() {
    const p = this.world.player;
    if (p.serving) {
      // taruh kembali di counter terdekat
      const c = this.world.furn.find(f => f.defId === 'counter' &&
        !this.world.readyDishes.find(d => d.gx === f.gx && d.gy === f.gy));
      this.world.readyDishes.push({
        menuId: p.serving.menuId, gx: c ? c.gx : Math.floor(p.x / TILE), gy: c ? c.gy : Math.floor(p.y / TILE)
      });
      if (p.serving.ticket) p.serving.ticket.state = 'ready';
      p.serving = null;
      this.toast('Makanan diletakkan.');
    }
  }

  // ---------- dialog-dialog ----------
  openShop() {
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
        if (w.money < harga) { this.toast('Uang tidak cukup!'); return; }
        w.money -= harga;
        w.stock[k] = (w.stock[k] || 0) + 1;
        this.sfx('buy');
        this.openShop(); // refresh
      }
    });
  }

  openMainMenu() {
    const w = this.world;
    const items = [
      'SIMPERMAIN', 'BELANJA BAHAN', 'HARGA MENU', 'KARYAWAN',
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
            if (w.money < cost) { this.toast('Uang kurang! Butuh ' + formatRp(cost)); return; }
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
  }

  openPrices() {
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
          title: MENUS[k].nama, items: [{ label: 'NAIK +10%' }, { label: 'TURUN -10%' }, { label: 'RESET 100%' }],
          onPick: (j) => {
            if (j === 0) w.priceMul[k] = Math.min(1.5, w.priceMul[k] + 0.1);
            if (j === 1) w.priceMul[k] = Math.max(0.5, w.priceMul[k] - 0.1);
            if (j === 2) w.priceMul[k] = 1;
            this.openPrices();
          }
        });
      }
    });
  }

  openEmployees() {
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
            onPick: (j) => { if (j === 0) { w.fire(k); this.toast('Karyawan keluar.'); } }
          });
        } else {
          if (w.hire(k)) this.toast(EMPLOYEES[k].nama + ' bergabung!');
          else this.toast('Uang tidak cukup!');
        }
      }
    });
  }

  openBuyFurn() {
    const w = this.world;
    const items = Object.keys(FURNITURE).map(k => ({
      label: FURNITURE[k].nama, info: formatRp(FURNITURE[k].harga)
    }));
    this.dialog = new GbDialog(this, {
      title: 'BELI FURNITUR', items, footer: 'PILIH LALU TEMPATKAN',
      onPick: (i) => {
        const k = Object.keys(FURNITURE)[i];
        const def = FURNITURE[k];
        if (w.money < def.harga) { this.toast('Uang tidak cukup!'); return; }
        this.placeMode = { defId: k, def };
        this.toast('Pilih tile depanmu (A=pasang)');
      }
    });
  }

  openSellFurn() {
    const w = this.world;
    const items = w.furn.map(f => ({
      label: f.def.nama + ' ' + f.id, info: f.gx + ',' + f.gy
    }));
    if (!items.length) { this.toast('Tidak ada furnitur.'); return; }
    this.dialog = new GbDialog(this, {
      title: 'JUAL FURNITUR (50%)', items,
      onPick: (i) => {
        w.sellFurn(w.furn[i]);
        this.rebuildFurn();
        this.sfx('buy');
      }
    });
  }

  openExpand() {
    const w = this.world;
    if (w.expansions >= EXPANSION_COST.length) { this.toast('Area sudah maksimal!'); return; }
    const cost = EXPANSION_COST[w.expansions];
    this.dialog = new GbDialog(this, {
      title: 'PERLUAS RESTORAN', items: [{ label: 'PERLUAS!', info: formatRp(cost) }],
      onPick: () => {
        if (w.money < cost) { this.toast('Uang kurang! Butuh ' + formatRp(cost)); return; }
        w.money -= cost;
        w.expansions++;
        w.buildGrid();
        this.buildTiles();
        this.sfx('buy');
        this.toast('AREA BARU TERBUKA!');
      }
    });
  }

  openInfo() {
    const w = this.world;
    const lines = [
      'SALDO: ' + formatRp(w.money),
      'HARI ' + w.day + '  JAM ' + w.timeStr(),
      'PELANGGAN HARI INI: ' + w.todayCustomers,
      'REPUTASI: ' + Math.round(w.rep) + '/100',
      'LEVEL ' + w.level + '  XP ' + Math.round(w.xp) + '/' + w.level * 50,
      'PELAYAN: ' + w.employees.length + ' ORANG',
      'PENDAPATAN HARI INI: ' + formatRp(w.todayRevenue),
      'TOTAL PELAYAN: ' + w.customersServed,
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
  }

  showDaySummary() {
    const s = this.world.pendingSummary;
    const total = s.salary + s.op;
    const lines = [
      'PENDAPATAN: ' + formatRp(s.revenue),
      'PELANGGAN: ' + s.customers,
      'GAJI KARYAWAN: -' + formatRp(s.salary),
      'OPERASIONAL: -' + formatRp(s.op),
      'SALDO AKHIR: ' + formatRp(this.world.money),
      total > this.world.money ? 'GAGAL BAYAR! REP-5 KARYAWAN RESIGN' : 'AMAN. HARI BARU DIMULAI'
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
  }

  // ---------- tempatkan furnitur ----------
  updatePlaceMode(btns, dt) {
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
      const canBe = (nx, ny) => {
        for (const [ox, oy] of [[-5, -3], [5, -3], [-5, 2], [5, 2]]) {
          if (!w.walkable(Math.floor((nx + ox) / TILE), Math.floor(ny + oy + OY * 0 + (ny - ny) + Math.floor((ny + oy) / TILE)) * 0 + Math.floor((ny + oy) / TILE))) return false;
        }
        return true;
      };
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
        if (!valid) { this.toast('Tidak bisa menaruh di sini!'); break; }
        if (w.money < this.placeMode.def.harga) { this.toast('Uang tidak cukup!'); break; }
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
  }

  canWalkTo(nx, ny) {
    const w = this.world;
    for (const [ox, oy] of [[-5, -3], [5, -3], [-5, 2], [5, 2]]) {
      const tx = Math.floor((nx + ox) / TILE);
      const ty = Math.floor((ny + oy) / TILE);
      if (!w.walkable(tx, ty)) return false;
    }
    return true;
  }

  // ---------- sinkronisasi sprite ----------
  syncSprites() {
    const w = this.world;
    // pemain
    const p = w.player;
    this.playerImg.setTexture('pl' + p.dir + p.frame);
    this.playerImg.setPosition(p.x, OY + p.y);
    this.playerImg.setDepth(OY + p.y + 5);
    if (p.serving) {
      this.servingImg.setTexture('food_' + p.serving.menuId).setVisible(true);
      this.servingImg.setPosition(p.x, OY + p.y - 12);
    } else this.servingImg.setVisible(false);
    // pelanggan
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
    // karyawan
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
    // hidangan siap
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
    // bar kesabaran & progress masak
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
  }

  updateHud() {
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
  }
}
