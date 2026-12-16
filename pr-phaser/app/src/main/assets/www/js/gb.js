/* gb.js — Palet Game Boy DMG, font retro 3x5, tekstur prosedural, RNG deterministik */
'use strict';

const GB = {
  C0: '#0f380f', C1: '#306230', C2: '#8bac0f', C3: '#9bbc0f',
  i0: 0x0f380f, i1: 0x306230, i2: 0x8bac0f, i3: 0x9bbc0f
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GLYPHS = {
  '0':'111 101 101 101 111','1':'010 110 010 010 111','2':'111 001 111 100 111',
  '3':'111 001 111 001 111','4':'101 101 111 001 001','5':'111 100 111 001 111',
  '6':'111 100 111 101 111','7':'111 001 001 010 010','8':'111 101 111 101 111',
  '9':'111 101 111 001 111',
  'A':'111 101 111 101 101','B':'110 101 110 101 110','C':'111 100 100 100 111',
  'D':'110 101 101 101 110','E':'111 100 111 100 111','F':'111 100 111 100 100',
  'G':'111 100 101 101 111','H':'101 101 111 101 101','I':'111 010 010 010 111',
  'J':'001 001 001 101 111','K':'101 101 110 101 101','L':'100 100 100 100 111',
  'M':'101 111 111 101 101','N':'110 101 101 101 101','O':'111 101 101 101 111',
  'P':'111 101 111 100 100','Q':'111 101 101 111 001','R':'111 101 111 110 101',
  'S':'111 100 111 001 111','T':'111 010 010 010 010','U':'101 101 101 101 111',
  'V':'101 101 101 101 010','W':'101 101 111 111 101','X':'101 101 010 101 101',
  'Y':'101 101 111 010 010','Z':'111 001 010 100 111',
  '.':'000 000 000 000 010',',':'000 000 000 010 100',':':'000 010 000 010 000',
  '!':'010 010 010 000 010','?':'111 001 011 000 010','-':'000 000 111 000 000',
  '+':'000 010 111 010 000','/':'001 001 010 100 100',"'":'010 010 000 000 000',
  '(':'010 100 100 100 010',')':'010 001 001 001 010',' ':'000 000 000 000 000'
};
const FONT_CHARS = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:!?-+/()'";

function buildFontTexture(color) {
  const cw = 4, ch = 6, perRow = 10;
  const rows = Math.ceil(FONT_CHARS.length / perRow);
  const cv = document.createElement('canvas');
  cv.width = cw * perRow; cv.height = ch * rows;
  const g = cv.getContext('2d');
  g.clearRect(0, 0, cv.width, cv.height);
  g.fillStyle = color;
  for (let i = 0; i < FONT_CHARS.length; i++) {
    const gl = GLYPHS[FONT_CHARS[i]];
    if (!gl) continue;
    const bx = (i % perRow) * cw, by = Math.floor(i / perRow) * ch;
    const lines = gl.split(' ');
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 3; x++)
        if (lines[y][x] === '1') g.fillRect(bx + x, by + y, 1, 1);
  }
  return cv;
}

function makeCanvas(w, h) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  return cv;
}
// '0123' = indeks palet GB, '.' = transparan
function artCanvas(w, h, art, scale) {
  const s = scale || 1;
  const cv = makeCanvas(w * s, h * s);
  const g = cv.getContext('2d');
  const cols = [GB.C0, GB.C1, GB.C2, GB.C3];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = art[y][x];
      if (c === '.') continue;
      g.fillStyle = cols[+c];
      g.fillRect(x * s, y * s, s, s);
    }
  return cv;
}

function tileFloor() {
  const cv = makeCanvas(8, 8), g = cv.getContext('2d');
  g.fillStyle = GB.C3; g.fillRect(0, 0, 8, 8);
  g.fillStyle = GB.C2;
  g.fillRect(0, 7, 8, 1); g.fillRect(7, 0, 1, 8);
  return cv;
}
function tileFloorK() {
  const cv = makeCanvas(8, 8), g = cv.getContext('2d');
  g.fillStyle = GB.C2; g.fillRect(0, 0, 8, 8);
  g.fillStyle = GB.C1;
  g.fillRect(0, 3, 8, 1); g.fillRect(3, 0, 1, 8);
  return cv;
}
function tileWall() {
  const cv = makeCanvas(8, 8), g = cv.getContext('2d');
  g.fillStyle = GB.C1; g.fillRect(0, 0, 8, 8);
  g.fillStyle = GB.C0;
  g.fillRect(0, 3, 8, 1); g.fillRect(0, 7, 8, 1);
  g.fillRect(3, 0, 1, 3); g.fillRect(6, 4, 1, 3);
  g.fillStyle = GB.C2; g.fillRect(0, 0, 8, 1);
  return cv;
}
function tileDoor() {
  const cv = makeCanvas(8, 8), g = cv.getContext('2d');
  g.fillStyle = GB.C1; g.fillRect(0, 0, 8, 8);
  g.fillStyle = GB.C0; g.fillRect(1, 1, 6, 7);
  g.fillStyle = GB.C2; g.fillRect(2, 2, 4, 2);
  return cv;
}
function tileMat() {
  const cv = makeCanvas(8, 8), g = cv.getContext('2d');
  g.fillStyle = GB.C2; g.fillRect(0, 0, 8, 8);
  g.fillStyle = GB.C1;
  for (let y = 0; y < 8; y += 2) g.fillRect(1, y, 6, 1);
  return cv;
}
function tileClosed() { // area restoran belum dibeli (di luar dinding)
  const cv = makeCanvas(8, 8), g = cv.getContext('2d');
  g.fillStyle = GB.C0; g.fillRect(0, 0, 8, 8);
  g.fillStyle = GB.C1;
  g.fillRect(0, 0, 4, 4); g.fillRect(4, 4, 4, 4);
  return cv;
}

function fTable() {
  const cv = makeCanvas(16, 16), g = cv.getContext('2d');
  g.fillStyle = GB.C2;
  g.fillRect(4, 0, 8, 3); g.fillRect(4, 13, 8, 3);   // 2 kursi
  g.fillStyle = GB.C1;
  g.fillRect(4, 2, 8, 1); g.fillRect(4, 13, 8, 1);
  g.fillStyle = GB.C1; g.fillRect(1, 4, 14, 8);
  g.fillStyle = GB.C3; g.fillRect(2, 5, 12, 6);
  g.fillStyle = GB.C2; g.fillRect(2, 10, 12, 1);
  return cv;
}
function fStove() {
  const cv = makeCanvas(16, 16), g = cv.getContext('2d');
  g.fillStyle = GB.C1; g.fillRect(0, 2, 16, 14);
  g.fillStyle = GB.C3; g.fillRect(1, 3, 14, 12);
  g.fillStyle = GB.C0;
  g.fillRect(3, 5, 4, 4); g.fillRect(9, 5, 4, 4);
  g.fillStyle = GB.C2; g.fillRect(3, 11, 10, 2);
  g.fillStyle = GB.C0;
  g.fillRect(4, 11, 1, 2); g.fillRect(8, 11, 1, 2); g.fillRect(12, 11, 1, 2);
  return cv;
}
function fCounter() {
  const cv = makeCanvas(16, 16), g = cv.getContext('2d');
  g.fillStyle = GB.C1; g.fillRect(0, 0, 16, 14);
  g.fillStyle = GB.C2; g.fillRect(1, 1, 14, 4);
  g.fillStyle = GB.C3; g.fillRect(1, 6, 14, 7);
  g.fillStyle = GB.C1; g.fillRect(1, 10, 14, 1);
  return cv;
}
function fCash() {
  const cv = makeCanvas(16, 16), g = cv.getContext('2d');
  g.fillStyle = GB.C1; g.fillRect(0, 4, 16, 12);
  g.fillStyle = GB.C3; g.fillRect(1, 5, 14, 10);
  g.fillStyle = GB.C0; g.fillRect(3, 6, 6, 4);
  g.fillStyle = GB.C2; g.fillRect(10, 7, 4, 2);
  g.fillStyle = GB.C1; g.fillRect(1, 11, 14, 1);
  return cv;
}
function fShelf() {
  const cv = makeCanvas(16, 16), g = cv.getContext('2d');
  g.fillStyle = GB.C1; g.fillRect(0, 0, 16, 16);
  g.fillStyle = GB.C2; g.fillRect(1, 1, 14, 6); g.fillRect(1, 9, 14, 6);
  g.fillStyle = GB.C0;
  g.fillRect(3, 3, 3, 3); g.fillRect(9, 3, 4, 3);
  g.fillRect(3, 11, 4, 3); g.fillRect(10, 11, 3, 3);
  return cv;
}
function fPlant() {
  const cv = makeCanvas(16, 16), g = cv.getContext('2d');
  g.fillStyle = GB.C1; g.fillRect(5, 9, 6, 6);
  g.fillStyle = GB.C0; g.fillRect(5, 12, 6, 1);
  g.fillStyle = GB.C2;
  g.fillRect(4, 3, 8, 6); g.fillRect(6, 1, 4, 3);
  g.fillStyle = GB.C0; g.fillRect(7, 4, 2, 4);
  return cv;
}
function fRug() {
  const cv = makeCanvas(16, 16), g = cv.getContext('2d');
  g.fillStyle = GB.C2; g.fillRect(0, 0, 16, 16);
  g.fillStyle = GB.C1;
  g.fillRect(0, 0, 16, 1); g.fillRect(0, 15, 16, 1);
  g.fillRect(0, 0, 1, 16); g.fillRect(15, 0, 1, 16);
  g.fillRect(4, 7, 8, 2);
  return cv;
}

function charSprite(kind, frame) {
  const cv = makeCanvas(16, 16), g = cv.getContext('2d');
  const y = frame === 1 ? 1 : 0;
  g.fillStyle = GB.C1; g.fillRect(4, 1 + y, 8, 7);
  g.fillStyle = GB.C3; g.fillRect(5, 2 + y, 6, 5);
  g.fillStyle = GB.C0; g.fillRect(6, 4 + y, 1, 1); g.fillRect(9, 4 + y, 1, 1);
  if (kind === 'chef') { g.fillStyle = GB.C3; g.fillRect(3, 0 + y, 10, 2); g.fillStyle = GB.C2; g.fillRect(3, 2 + y, 10, 1); }
  if (kind === 'waiter') { g.fillStyle = GB.C1; g.fillRect(4, 0 + y, 8, 2); }
  if (kind === 'cashier') { g.fillStyle = GB.C2; g.fillRect(4, 0 + y, 8, 1); }
  if (kind === 'hat') { g.fillStyle = GB.C0; g.fillRect(4, 0 + y, 8, 2); }
  if (kind === 'curly') { g.fillStyle = GB.C2; g.fillRect(3, 0 + y, 10, 3); g.fillStyle = GB.C3; g.fillRect(4, 0 + y, 8, 1); }
  if (kind === 'tall') { g.fillStyle = GB.C2; g.fillRect(6, 0 + y, 4, 2); }
  g.fillStyle = GB.C1; g.fillRect(4, 8 + y, 8, 5);
  g.fillStyle = GB.C2; g.fillRect(5, 9 + y, 6, 3);
  if (kind === 'waiter') { g.fillStyle = GB.C0; g.fillRect(6, 9 + y, 4, 3); }
  if (kind === 'cashier') { g.fillStyle = GB.C0; g.fillRect(7, 8 + y, 2, 4); }
  g.fillStyle = GB.C1;
  g.fillRect(3, 8 + y, 1, 3); g.fillRect(12, 8 + y, 1, 3);
  g.fillStyle = GB.C0;
  if (frame === 0) { g.fillRect(5, 13 + y, 2, 2); g.fillRect(9, 13 + y, 2, 2); }
  else { g.fillRect(4, 13 + y, 2, 2); g.fillRect(10, 13 + y, 2, 2); }
  return cv;
}

const FOOD_ART = {
  nasi:   ['........','...111..','..1221..','.12321..','.12221..','.11111..','........','........'],
  mie:    ['...0....','..0000..','.111111.','.122221.','.121121.','.111111.','..1111..','........'],
  ayam:   ['.....2..','....22..','...22...','..22....','.221....','22110...','21000...','........'],
  telur:  ['........','..1111..','.122221.','.122221.','.122321.','.111111.','........','........'],
  esteh:  ['..111...','..0.0...','..0.0...','..020...','..020...','..0.0...','..111...','........'],
  kopi:   ['...0....','..121...','..020...','..020...','..020...','..111...','...1....','........']
};
function foodIcon(id) { return artCanvas(8, 8, FOOD_ART[id], 1); }

function heartIcon(full) {
  const art = full
    ? ['11.11.','12212','22222','.222.','..2...','......']
    : ['11.11.','1..01','1..01','.1.1.','..1...','......'];
  return artCanvas(6, 6, art, 1);
}
function ticketIcon() {
  const art = ['1111111','1222221','1212121','1222221','1212121','1222221','1111111'];
  return artCanvas(7, 7, art, 1);
}

function registerTextures(scene) {
  const T = scene.textures;
  T.addCanvas('floor', tileFloor());
  T.addCanvas('floorK', tileFloorK());
  T.addCanvas('wall', tileWall());
  T.addCanvas('door', tileDoor());
  T.addCanvas('mat', tileMat());
  T.addCanvas('closed', tileClosed());
  T.addCanvas('table', fTable());
  T.addCanvas('stove', fStove());
  T.addCanvas('counter', fCounter());
  T.addCanvas('cash', fCash());
  T.addCanvas('shelf', fShelf());
  T.addCanvas('plant', fPlant());
  T.addCanvas('rug', fRug());
  ['plain', 'hat', 'curly', 'tall'].forEach((k, i) => {
    T.addCanvas('cust' + i + '0', charSprite(k, 0));
    T.addCanvas('cust' + i + '1', charSprite(k, 1));
  });
  ['chef', 'waiter', 'cashier'].forEach(k => {
    T.addCanvas(k + '0', charSprite(k, 0));
    T.addCanvas(k + '1', charSprite(k, 1));
  });
  ['u', 'd', 'l', 'r'].forEach(d => {
    T.addCanvas('pl' + d + '0', charSprite('hat', 0));
    T.addCanvas('pl' + d + '1', charSprite('hat', 1));
  });
  Object.keys(FOOD_ART).forEach(id => T.addCanvas('food_' + id, foodIcon(id)));
  T.addCanvas('heart1', heartIcon(true));
  T.addCanvas('heart0', heartIcon(false));
  T.addCanvas('ticket', ticketIcon());
  T.addCanvas('fontCv0', buildFontTexture(GB.C0));
  T.addCanvas('fontCv2', buildFontTexture(GB.C2));
  T.addCanvas('fontCv3', buildFontTexture(GB.C3));
  const base = {
    width: 4, height: 6, chars: FONT_CHARS, charsPerRow: 10,
    'spacing.x': 1, 'spacing.y': 1, lineSpacing: 2
  };
  scene.cache.bitmapFont.add('f0', Phaser.GameObjects.RetroFont.Parse(scene,
    Object.assign({}, base, { image: 'fontCv0' })));
  scene.cache.bitmapFont.add('f2', Phaser.GameObjects.RetroFont.Parse(scene,
    Object.assign({}, base, { image: 'fontCv2' })));
  scene.cache.bitmapFont.add('f3', Phaser.GameObjects.RetroFont.Parse(scene,
    Object.assign({}, base, { image: 'fontCv3' })));
}
