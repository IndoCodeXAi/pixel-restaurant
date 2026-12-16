/* data.js — Data game: bahan baku, resep menu, furnitur, karyawan, unlock */
'use strict';

const INGREDIENTS = {
  beras: { nama: 'BERAS', harga: 2000 },
  mie:   { nama: 'MIE',   harga: 2000 },
  ayam:  { nama: 'AYAM',  harga: 7000 },
  telur: { nama: 'TELUR', harga: 2500 },
  bumbu: { nama: 'BUMBU', harga: 1000 },
  teh:   { nama: 'TEH',   harga: 1500 },
  kopi:  { nama: 'KOPI',  harga: 3000 },
  gula:  { nama: 'GULA',  harga: 1000 }
};

const MENUS = {
  nasgor:  { nama: 'NASI GORENG', bahan: { beras: 1, bumbu: 1, telur: 1 }, masak: 8,
             harga: 15000, xp: 3, unlock: 1 },
  miegor:  { nama: 'MIE GORENG',  bahan: { mie: 1, bumbu: 1 }, masak: 7,
             harga: 13000, xp: 3, unlock: 1 },
  telurdd: { nama: 'TELUR DADAR', bahan: { telur: 2 }, masak: 5,
             harga: 10000, xp: 2, unlock: 1 },
  esteh:   { nama: 'ES TEH',      bahan: { teh: 1, gula: 1 }, masak: 3,
             harga: 5000, xp: 1, unlock: 1 },
  ayamor:  { nama: 'AYAM GORENG', bahan: { ayam: 1, bumbu: 1 }, masak: 12,
             harga: 22000, xp: 5, unlock: 2 },
  kopsusu: { nama: 'KOPI SUSU',   bahan: { kopi: 1, gula: 1 }, masak: 4,
             harga: 8000, xp: 2, unlock: 3 },
  ayamkg:  { nama: 'AYAM KECAP',  bahan: { ayam: 1, beras: 1, bumbu: 1 }, masak: 14,
             harga: 26000, xp: 6, unlock: 4 },
  migodog: { nama: 'MIE GODOK',   bahan: { mie: 1, telur: 1, bumbu: 1 }, masak: 9,
             harga: 16000, xp: 4, unlock: 5 }
};

const FURNITURE = {
  meja:    { nama: 'MEJA+KURSI', sprite: 'table',   harga: 25000, kapasitas: 2, kat: 'meja' },
  kompor:  { nama: 'KOMPOR',     sprite: 'stove',   harga: 40000, kat: 'dapur', maxLevel: 4 },
  counter: { nama: 'COUNTER',    sprite: 'counter', harga: 20000, kat: 'dapur' },
  kasir:   { nama: 'KASIR',      sprite: 'cash',    harga: 30000, kat: 'kasir' },
  rak:     { nama: 'RAK BAHAN',  sprite: 'shelf',   harga: 15000, kat: 'gudang' },
  tanaman: { nama: 'TANAMAN',    sprite: 'plant',   harga: 8000,  kat: 'dekorasi', rep: 1 },
  karpet:  { nama: 'KARPET',     sprite: 'rug',     harga: 12000, kat: 'dekorasi', rep: 1 }
};

const EMPLOYEES = {
  koki:    { nama: 'KOKI',    sprite: 'chef',    rekrut: 30000, gaji: 20000,
             efek: 'MASAK OTOMATIS' },
  pelayan: { nama: 'PELAYAN', sprite: 'waiter',  rekrut: 25000, gaji: 15000,
             efek: 'ANTAR OTOMATIS' },
  kasir:   { nama: 'KASIR',   sprite: 'cashier', rekrut: 20000, gaji: 12000,
             efek: 'BAYAR DI MEJA' }
};

function upgradeDapurCost(level) { return 50000 * level; }
const EXPANSION_COST = [120000, 250000, 500000];

const SAVE_KEY = 'pixelRestaurantSave_v2';

function formatRp(n) {
  n = Math.max(0, Math.round(n));
  return 'RP' + n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
