/* world.js — Simulasi: tilemap, pelanggan NPC, memasak, ekonomi, karyawan,
   progres & unlock, siklus siang-malam, save/load localStorage */
'use strict';

const MAPW = 20, MAPH = 15, TILE = 8;
const HUD_H = 24;
const OY = HUD_H;                       // offset area peta di layar 160x144
const START_MONEY = 150000;
const GAME_MIN_PER_SEC = 1.6;
const DAY_START = 480, DAY_SOFT_END = 1320, DAY_FORCE_END = 1380;
const BASE_OP_COST = 10000;

class World {
  constructor() {
    this.rng = mulberry32((Date.now() & 0xffffffff) >>> 0);
    this.resetCore();
  }

  resetCore() {
    this.money = START_MONEY;
    this.day = 1;
    this.minutes = DAY_START;
    this.rep = 50;
    this.xp = 0;
    this.level = 1;
    this.totalRevenue = 0;
    this.totalProfit = 0;
    this.customersServed = 0;
    this.todayRevenue = 0;
    this.todayCustomers = 0;
    this.stock = { beras: 4, mie: 4, telur: 4, bumbu: 4, teh: 2, ayam: 0, kopi: 0, gula: 0 };
    this.priceMul = {};
    Object.keys(MENUS).forEach(k => { this.priceMul[k] = 1; });
    this.kitchenLevel = 1;
    this.expansions = 0;
    this.furn = [];
    this.furnAt = {};
    this.employees = [];
    this.customers = [];
    this.tickets = [];
    this.readyDishes = [];
    this.stoveBusy = {};
    this.spawnTimer = 6;
    this.dayEnded = false;
    this.pendingSummary = null;
    this.pendingLevelUp = false;
    this.nextCustId = 1;
    this.buildGrid();
    this.addFurn('meja', 4, 7);
    this.addFurn('meja', 8, 7);
    this.addFurn('kompor', 14, 2);
    this.addFurn('counter', 14, 4);
    this.addFurn('kasir', 10, 11);
    this.addFurn('rak', 17, 2);
    this.player = { x: 10.5 * TILE, y: 9.5 * TILE, dir: 'd', frame: 0, animT: 0, serving: null };
  }

  doorRow() {
    return Math.min(11 + 2 * this.expansions, MAPH - 1);
  }

  buildGrid() {
    const bottom = this.doorRow();
    const g = [];
    for (let y = 0; y < MAPH; y++) {
      g.push([]);
      for (let x = 0; x < MAPW; x++) {
        let v = 0;   // 0 lantai, 1 dinding, 2 pintu, 3 lantai dapur, 4 keset, 5 terkunci
        if (y === 0 || x === 0 || x === MAPW - 1 || y === bottom) v = 1;
        else if (x >= 12 && x <= 18 && y >= 1 && y <= 5) v = 3;
        else if (y > bottom) v = 5;
        g[y].push(v);
      }
    }
    g[bottom][10] = 2;          // pintu masuk
    g[bottom - 1][10] = 4;      // keset
    this.grid = g;
  }

  doorCell() { return { x: 10, y: this.doorRow() }; }

  addFurn(defId, gx, gy) {
    const def = FURNITURE[defId];
    const inst = { id: 'f' + (this.furn.length + 1), defId, gx, gy, def };
    this.furn.push(inst);
    this.furnAt[gx + ',' + gy] = inst;
    return inst;
  }

  sellFurn(inst) {
    this.money += Math.round(inst.def.harga * 0.5);
    this.furn = this.furn.filter(f => f !== inst);
    delete this.furnAt[inst.gx + ',' + inst.gy];
    if (this.pendingLevelUp === undefined) this.pendingLevelUp = false;
  }

  timeStr() {
    const h = Math.floor(this.minutes / 60), m = Math.floor(this.minutes % 60);
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  update(dt) {
    if (this.dayEnded) return;
    this.minutes += dt * GAME_MIN_PER_SEC;
    if (this.minutes >= DAY_FORCE_END ||
        (this.minutes >= DAY_SOFT_END && this.tickets.length === 0 && this.customers.length === 0)) {
      this.startDayEnd();
      return;
    }
    this.updateSpawning(dt);
    this.updateCustomers(dt);
    this.updateEmployees(dt);
    this.updateStoves(dt);
  }

  // ---------- spawning ----------
  updateSpawning(dt) {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;
    const seats = this.furn.filter(f => f.defId === 'meja' && this.tableFree(f));
    if (seats.length) {
      const chance = Math.min(0.9, 0.3 + this.rep / 150);
      if (this.rng() < chance) this.spawnCustomer();
      this.spawnTimer = Math.max(5, 15 - this.rep * 0.08) + this.rng() * 5;
    } else {
      this.spawnTimer = 2;
    }
  }

  tableFree(f) {
    return this.customers.filter(c =>
      c.seat === f && c.state !== 'angry' && c.state !== 'leaving').length < f.def.kapasitas;
  }

  spawnCustomer() {
    const seats = this.furn.filter(f => f.defId === 'meja' && this.tableFree(f));
    if (!seats.length) return;
    const d = this.doorCell();
    const unlocked = Object.keys(MENUS).filter(k => MENUS[k].unlock <= this.level);
    const variants = Math.min(4, 1 + Math.floor(this.level / 2));
    const cust = {
      id: this.nextCustId++,
      variant: Math.floor(this.rng() * variants),
      x: d.x * TILE + 4, y: d.y * TILE + 4,
      state: 'enter', patience: 100, maxPatience: 55 + this.rng() * 55,
      seat: null, order: null, eatT: 0,
      money: 20000 + Math.round(this.rng() * 30000 + this.rep * 300),
      satisfaction: 70,
      path: [], px: 0, dir: 'u',
      fav: unlocked[Math.floor(this.rng() * unlocked.length)]
    };
    this.customers.push(cust);
  }

  // ---------- pathfinding ----------
  walkable(x, y) {
    if (x < 0 || y < 0 || x >= MAPW || y >= MAPH) return false;
    const v = this.grid[y][x];
    if (v === 1 || v === 5) return false;
    const f = this.furnAt[x + ',' + y];
    if (f && f.defId !== 'karpet') return false;
    return true;
  }

  findPath(sx, sy, tx, ty) {
    if (!this.walkable(tx, ty)) return null;
    const key = (x, y) => y * MAPW + x;
    const prev = {}, seen = {}, q = [key(sx, sy)];
    seen[key(sx, sy)] = true;
    const DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    while (q.length) {
      const cur = q.shift();
      const cx = cur % MAPW, cy = Math.floor(cur / MAPW);
      if (cx === tx && cy === ty) {
        const path = [];
        let k = cur;
        while (k !== key(sx, sy)) {
          path.push({ x: k % MAPW, y: Math.floor(k / MAPW) });
          k = prev[k];
        }
        return path.reverse();
      }
      for (const dxy of DIRS) {
        const nx = cx + dxy[0], ny = cy + dxy[1], nk = key(nx, ny);
        if (seen[nk] || nx < 0 || ny < 0 || nx >= MAPW || ny >= MAPH) continue;
        if (!(nx === tx && ny === ty) && !this.walkable(nx, ny)) continue;
        seen[nk] = true; prev[nk] = cur; q.push(nk);
      }
    }
    return null;
  }

  setPath(ent, tx, ty) {
    const sx = Math.floor(ent.x / TILE), sy = Math.floor(ent.y / TILE);
    ent.path = this.findPath(sx, sy, tx, ty) || [];
    ent.px = 0;
  }

  followPath(ent, speed, dt) {
    if (!ent.path || ent.px >= ent.path.length) return true;
    const cell = ent.path[ent.px];
    const tx = cell.x * TILE + 4, ty = cell.y * TILE + 4;
    const dx = tx - ent.x, dy = ty - ent.y;
    const dist = Math.hypot(dx, dy);
    const step = speed * TILE * dt;
    if (dist <= step) { ent.x = tx; ent.y = ty; ent.px++; }
    else {
      ent.x += dx / dist * step; ent.y += dy / dist * step;
      ent.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
    }
    return false;
  }

  // ---------- pelanggan ----------
  updateCustomers(dt) {
    const door = this.doorCell();
    for (const c of this.customers) {
      switch (c.state) {
        case 'enter': {
          const seats = this.furn.filter(f => f.defId === 'meja' && this.tableFree(f));
          if (!seats.length) { this.angryLeave(c); break; }
          const t = seats[Math.floor(this.rng() * seats.length)];
          c.seat = t;
          const sy = (t.gy - 1 >= 0 && this.walkable(t.gx, t.gy - 1)) ? t.gy - 1 : t.gy + 1;
          this.setPath(c, t.gx, sy);
          c.state = 'walkTable';
          break;
        }
        case 'walkTable':
          if (this.followPath(c, 2.2, dt)) { c.state = 'lookMenu'; c.menuT = 3 + this.rng() * 4; }
          break;
        case 'lookMenu':
          c.menuT -= dt;
          if (c.menuT <= 0) {
            c.order = c.fav;
            const t = { id: 't' + c.id, menuId: c.order, cust: c, state: 'waiting' };
            this.tickets.push(t);
            c.ticket = t;
            c.state = 'ordered';
            c.waitT = 0;
            this.sfx('blip');
          }
          break;
        case 'ordered':
          c.waitT += dt;
          c.patience = Math.max(0, 100 - (c.waitT / c.maxPatience) * 100);
          if (c.patience <= 0) {
            if (c.ticket) this.tickets = this.tickets.filter(t => t !== c.ticket);
            c.ticket = null;
            this.angryLeave(c);
          }
          break;
        case 'eating':
          c.eatT += dt;
          c.satisfaction = Math.min(100, 70 + c.eatT * 2);
          if (c.eatT > 8 + (c.id % 5)) {
            if (this.hasEmployee('kasir')) {
              this.payCustomer(c);
            } else {
              const cc = this.cashCell();
              this.setPath(c, cc.x, cc.y);
              c.state = 'walkPay';
              c.payT = 0;
            }
          }
          break;
        case 'walkPay':
          if (this.hasEmployee('kasir')) { this.payCustomer(c); break; }
          if (this.followPath(c, 2.2, dt)) {
            c.payT += dt;
            if (c.payT > 1.2) this.payCustomer(c);
          }
          break;
        case 'leaving':
        case 'angry':
          if (this.followPath(c, 2.4, dt)) {
            this.customers = this.customers.filter(x => x !== c);
          }
          break;
      }
    }
  }

  cashCell() {
    const f = this.furn.find(f => f.defId === 'kasir');
    return f ? { x: f.gx, y: f.gy + 1 } : { x: 10, y: 12 };
  }

  angryLeave(c) {
    c.state = 'angry';
    c.satisfaction = 0;
    this.rep = Math.max(0, this.rep - 3);
    const d = this.doorCell();
    this.setPath(c, d.x, d.y);
    this.sfx('angry');
  }

  payCustomer(c) {
    const menu = MENUS[c.order];
    const mul = 0.8 + (c.satisfaction / 100) * 0.4;
    let pay = Math.round(menu.harga * this.priceMul[c.order] * mul);
    pay = Math.min(pay, c.money);
    this.money += pay;
    this.todayRevenue += pay;
    this.totalRevenue += pay;
    this.xp += menu.xp;
    this.customersServed++;
    this.todayCustomers++;
    this.rep = Math.min(100, this.rep + (c.satisfaction >= 80 ? 1 : 0.3));
    c.state = 'leaving';
    c.seat = null;
    const d = this.doorCell();
    this.setPath(c, d.x, d.y);
    this.sfx('coin');
    this.checkLevelUp();
  }

  checkLevelUp() {
    const need = this.level * 50;
    if (this.xp >= need) {
      this.xp -= need;
      this.level++;
      this.rep = Math.min(100, this.rep + 5);
      this.pendingLevelUp = true;
    }
  }

  // ---------- memasak ----------
  updateStoves(dt) {
    const spd = 1 + (this.kitchenLevel - 1) * 0.25;
    for (const k of Object.keys(this.stoveBusy)) {
      const s = this.stoveBusy[k];
      s.t += dt * spd;
      if (s.t >= s.dur) {
        const inst = this.furn.find(f => f.id === k);
        this.finishDish(s, inst ? inst.gx : 10, inst ? inst.gy : 5);
        delete this.stoveBusy[k];
      }
    }
  }

  finishDish(s, gx, gy) {
    if (s.ticket && this.tickets.indexOf(s.ticket) >= 0) s.ticket.state = 'ready';
    const counters = this.furn.filter(f => f.defId === 'counter');
    let cell = null;
    for (const c of counters) {
      if (!this.readyDishes.find(d => d.gx === c.gx && d.gy === c.gy)) { cell = c; break; }
    }
    this.readyDishes.push({ menuId: s.menuId, gx: cell ? cell.gx : gx, gy: cell ? cell.gy : gy });
    this.sfx('blip');
  }

  canCook(menuId) {
    const m = MENUS[menuId];
    if (m.unlock > this.level) return false;
    for (const k of Object.keys(m.bahan)) {
      if ((this.stock[k] || 0) < m.bahan[k]) return false;
    }
    return true;
  }

  freeStove() {
    return this.furn.find(f => f.defId === 'kompor' && !this.stoveBusy[f.id]);
  }

  startCook(menuId, stoveInst, ticket) {
    const m = MENUS[menuId];
    for (const k of Object.keys(m.bahan)) this.stock[k] -= m.bahan[k];
    this.stoveBusy[stoveInst.id] = { menuId, t: 0, dur: m.masak, ticket: ticket || null };
    if (ticket) ticket.state = 'cooking';
    this.sfx('sizzle');
  }

  // ---------- karyawan ----------
  hasEmployee(type) { return this.employees.some(e => e.type === type); }

  updateEmployees(dt) {
    for (const e of this.employees) {
      e.animT = (e.animT || 0) + dt;
      if (e.type === 'koki') this.tickChef(e, dt);
      if (e.type === 'pelayan') this.tickWaiter(e, dt);
    }
  }

  tickChef(e, dt) {
    if (e.state === 'goStove') {
      if (this.followPath(e, 2.2, dt)) {
        const t = this.tickets.find(t => t.state === 'waiting');
        const stove = e.targetStove && !this.stoveBusy[e.targetStove.id] ? e.targetStove : this.freeStove();
        if (t && stove && this.canCook(t.menuId)) {
          this.startCook(t.menuId, stove, t);
          e.state = 'idle';
        } else {
          e.state = 'idle';
        }
      }
      return;
    }
    const t = this.tickets.find(t => t.state === 'waiting');
    if (!t) return;
    const stove = this.freeStove();
    if (!stove || !this.canCook(t.menuId)) return;
    e.targetStove = stove;
    e.state = 'goStove';
    const adj = { x: stove.gx, y: stove.gy + 1 };
    this.setPath(e, adj.x, adj.y);
  }

  tickWaiter(e, dt) {
    if (e.carrying) {
      const c = e.carrying.cust;
      if (!c || c.state !== 'ordered') {
        this.readyDishes.push(e.carrying.dish);
        e.carrying = null;
        return;
      }
      const t = c.seat || { gx: 6, gy: 7 };
      const seatCell = { x: t.gx, y: t.gy - 1 };
      if (Math.hypot(e.x - (seatCell.x * TILE + 4), e.y - (seatCell.y * TILE + 4)) < TILE * 1.2) {
        this.deliverTo(c, e.carrying.ticket);
        this.readyDishes = this.readyDishes.filter(d => d !== e.carrying.dish);
        e.carrying = null;
        e.state = 'idle';
      } else {
        if (!e.path || e.px >= e.path.length) this.setPath(e, seatCell.x, seatCell.y);
        this.followPath(e, 2.4, dt);
      }
      return;
    }
    const dish = this.readyDishes.find(d => {
      const t = this.tickets.find(t => t.state === 'ready' && t.menuId === d.menuId);
      return t && t.cust && t.cust.state === 'ordered';
    });
    if (dish) {
      const t = this.tickets.find(t => t.state === 'ready' && t.menuId === dish.menuId &&
        t.cust && t.cust.state === 'ordered');
      e.carrying = { dish, cust: t.cust, ticket: t };
      this.readyDishes = this.readyDishes.filter(d => d !== dish);
      t.state = 'delivering';
    }
  }

  deliverTo(cust, ticket) {
    cust.state = 'eating';
    cust.eatT = 0;
    if (ticket) {
      ticket.state = 'done';
      this.tickets = this.tickets.filter(x => x !== ticket);
    }
    cust.satisfaction = Math.min(100, cust.satisfaction + 15);
    this.sfx('blip');
  }

  // ---------- akhir hari ----------
  startDayEnd() {
    this.dayEnded = true;
    const salary = this.employees.reduce((s, e) => s + EMPLOYEES[e.type].gaji, 0);
    this.pendingSummary = {
      revenue: this.todayRevenue,
      customers: this.todayCustomers,
      salary,
      op: BASE_OP_COST + this.furn.length * 500,
      served: this.customersServed
    };
    this.sfx('dayend');
  }

  finishDay() {
    const s = this.pendingSummary;
    const total = s.salary + s.op;
    if (this.money < total) {
      this.money = 0;
      this.rep = Math.max(0, this.rep - 5);
      this.employees = [];
    } else {
      this.money -= total;
      this.totalProfit -= total;
    }
    this.day++;
    this.minutes = DAY_START;
    this.todayRevenue = 0;
    this.todayCustomers = 0;
    this.customers = [];
    this.tickets = [];
    this.readyDishes = [];
    this.stoveBusy = {};
    this.dayEnded = false;
    this.pendingSummary = null;
    this.spawnTimer = 8;
    const d = this.doorCell();
    this.player.x = d.x * TILE + 4;
    this.player.y = (d.y - 2) * TILE + 4;
    this.player.serving = null;
    this.buildGrid();
    this.save();
  }

  hire(type) {
    const def = EMPLOYEES[type];
    if (this.money < def.rekrut || this.hasEmployee(type)) return false;
    this.money -= def.rekrut;
    const d = this.doorCell();
    this.employees.push({
      type, x: d.x * TILE + 4, y: (d.y - 1) * TILE + 4,
      dir: 'u', frame: 0, path: [], px: 0, state: 'idle', carrying: null
    });
    this.sfx('buy');
    return true;
  }

  fire(type) {
    this.employees = this.employees.filter(e => e.type !== type);
  }

  opCostNow() { return BASE_OP_COST + this.furn.length * 500; }

  // ---------- save / load ----------
  save() {
    try {
      const data = {
        v: 2, money: this.money, day: this.day, minutes: this.minutes,
        rep: this.rep, xp: this.xp, level: this.level,
        totalRevenue: this.totalRevenue, totalProfit: this.totalProfit,
        customersServed: this.customersServed,
        stock: this.stock, priceMul: this.priceMul,
        kitchenLevel: this.kitchenLevel, expansions: this.expansions,
        furn: this.furn.map(f => ({ defId: f.defId, gx: f.gx, gy: f.gy })),
        employees: this.employees.map(e => ({ type: e.type, x: e.x, y: e.y }))
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      return true;
    } catch (e) { return false; }
  }

  hasSave() {
    try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; }
  }

  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      this.resetCore();
      this.money = d.money; this.day = d.day; this.minutes = d.minutes;
      this.rep = d.rep; this.xp = d.xp; this.level = d.level;
      this.totalRevenue = d.totalRevenue || 0;
      this.totalProfit = d.totalProfit || 0;
      this.customersServed = d.customersServed || 0;
      this.stock = d.stock; this.priceMul = d.priceMul;
      this.kitchenLevel = d.kitchenLevel || 1;
      this.expansions = d.expansions || 0;
      this.buildGrid();
      this.furn = []; this.furnAt = {};
      d.furn.forEach(f => this.addFurn(f.defId, f.gx, f.gy));
      this.employees = (d.employees || []).map(e => ({
        type: e.type, x: e.x, y: e.y, dir: 'u', frame: 0,
        path: [], px: 0, state: 'idle', carrying: null, animT: 0
      }));
      return true;
    } catch (e) { return false; }
  }

  sfx(name) { if (window.SFX && window.SFX[name]) window.SFX[name].play(); }
}
window.World = World;
