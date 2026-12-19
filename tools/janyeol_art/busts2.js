'use strict';
// more faces (48×48, three-quarter right): emotion frames on the old busts, and the rest of the speaking cast.
// frame meaning per bust is written in `fn` (names), so the screen can pick 'talk', 'cry', 'grit' …
const { V, Cv, shade, CH, RAMPS } = require('./core');
const B = require('./busts');
const { BW, BH, KEY, head, paintHair, grid, stamp, P, isOn, stubble, blotch, darken, hsh, isSkin, stepOf } = B;
const { emberize } = require('./more');

const rows = g => g.map(r => r.join(''));
const G = s => s.map(r => r.split(''));
const sp = (frames, fn, fps) => ({ w: BW, h: BH, ax: BW >> 1, ay: BH, fps: fps || 6, f: frames, fn });

// ---------- overlays on old faces ----------
// put back plain shaded skin over a box by copying each column from a clean row of the same face
function heal(g, x0, y0, x1, y1, src, test) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (isOn(g, x, y) && g[y][x] !== 'k' && (!test || test(x, y))) g[y][x] = g[src + ((y - y0) & 1)][x]; }
function ulanEmo(kind) {
  const g = G(B.ulan(0));
  const K = { k: ['k', 0], B: ['hairU', 0], b: ['hairU', 1], s: ['skin', 1], S: ['skin', 0], L: ['skin', 4], w: ['white', 0], t: ['str', 0], i: ['eyeU', 1], I: ['eyeU', 0], d: ['skin', 2] };
  heal(g, 25, 14, 31, 18, 11, (x, y) => x < 32 || y < 15);
  if (kind === 'grit') { // 이를 악문다: brows driven down to the nose, the eye a hard slit under them, the lip pulled off clenched teeth
    stamp(g, 24, 12, [
      '        s ',
      'BB       s',
      ' BBBb    ',
      '  dBBBBBB',
      '  kkkkk B',
      '  kLiIk k',
      '   sssd i',
      '    s    '], K);
    stamp(g, 25, 23, [
      '  s   s ',
      ' kkkkkkk',
      'kkwtwtwk',
      ' kkkkkkk',
      '        '], K);
    P(g, 32, 21, 'skin', 1); P(g, 31, 22, 'skin', 0); P(g, 30, 23, 'skin', 1); // the snarl creasing the nose
  }
  if (kind === 'pain') { // 고통: eyes screwed shut with creases fanning out, inner brows pulled up, the mouth wrenched open
    stamp(g, 23, 11, [
      '    d d d ',
      '        BB',
      '  BBBBBBB ',
      'BBB     s ',
      's  sSSSs  ',
      ' s kkkkk k',
      's  sSSs   ',
      ' s       ',
      '  s      '], K);
    stamp(g, 25, 23, [
      '  kkkkk ',
      ' kttttt k',
      ' kkkkkkk',
      'k kkkkk k',
      '   kkk  '], K);
    stamp(g, 21, 10, ['i', 'L', 'i'], K); // a bead of sweat at the temple
  }
  for (const [x, y] of [[25, 12], [25, 13], [26, 14], [26, 19], [27, 20], [27, 21], [28, 22]]) P(g, x, y, 'scar', 0); // the scar runs over whatever the face is doing
  return rows(g);
}
function ibelEmo(kind) {
  const g = G(B.ibel(kind === 'crytalk' || kind === 'shout' ? 1 : 0));
  if (kind === 'cry' || kind === 'crytalk') {
    stamp(g, 25, 16, [' kkkkk  k', '   ss    '], { k: ['k', 0], s: ['skin', 2] });
    for (let i = 0; i < 6; i++) P(g, 29 - (i > 3 ? 1 : 0), 19 + i, 'eyeU', 1);
    P(g, 28, 26, 'eyeU', 1); P(g, 26, 22, 'skin', 4);
    stamp(g, 24, 13, ['  B   B'], { B: ['hairI', 0] });
  }
  if (kind === 'shout') stamp(g, 27, 24, ['kkkk', 'krrk', 'kkkk'], { k: ['k', 0], r: ['redeye', 0] });
  if (kind === 'smile') { stamp(g, 27, 25, ['k   k', ' kkk '], { k: ['k', 0] }); stamp(g, 26, 16, ['  kkk  '], { k: ['k', 0] }); }
  return rows(g);
}
function yorGrin() { const g = G(B.yor(0, 0)); stamp(g, 26, 24, ['k    k', ' kwwk ', '  kk  '], { k: ['k', 0], w: ['str', 0] }); stamp(g, 25, 16, ['  kkk '], { k: ['k', 0] }); return rows(g); }
function bossEyes(talk) { // 단장의 눈이 돌아온다: brows lift into an arch, the sockets fill with light, a real eye (iris, catch-light, wet lid) looks out
  const g = G(B.boss(talk));
  heal(g, 24, 13, 33, 18, 11, (x, y) => isSkin(g, x, y, 'skinD') || g[y][x] === g[14][x]);
  stamp(g, 24, 12, [
    '   BBB    B',
    '  B   B  B ',
    '   kkkk    ',
    '  kwYck  k ',
    '   sYPs  k ',
    '  s  w     ',
    '    s s    '], { B: ['hairB', 0], s: ['skinD', 1], k: ['k', 0], w: ['white', 0], Y: ['eyeY', 1], P: ['eyeY', 0], c: ['white', 0] });
  if (!talk) stamp(g, 27, 24, ['k     k', ' kkkkk '], { k: ['hairB', 0] }); // the beard-line mouth lifts at the corners
  return rows(g);
}
function ulanFire(talk, f) { // 6장: the man burns from the chest outward — cracks of ember in the coat, a rim of fire on the right edge, sparks off the hair
  const q = G(B.ulan(talk));
  const H = q.length, W = q[0].length;
  const on = (x, y) => isOn(q, x, y) && q[y][x] !== 'k';
  const src = q.map(r => r.slice());
  // rim: the last lit pixel of every row (light from the fire in front)
  for (let y = 4; y < H; y++) { let last = -1; for (let x = 0; x < W; x++) if (src[y][x] !== '.' && src[y][x] !== 'k') last = x; if (last > 0) { P(q, last, y, 'ember', y > 32 ? 4 : 3); if (y > 30) P(q, last - 1, y, 'ember', 2); } }
  // cracks: two jagged lines from the heart (≈24,42) outward, growing with f
  const cr = [[[24, 42], [21, 39], [22, 36], [18, 34]], [[24, 42], [28, 40], [31, 41], [34, 38]], [[24, 42], [23, 45], [26, 47]], [[24, 42], [19, 44], [14, 43]]];
  cr.forEach((L, i) => { if (i > 1 + f) return; for (let j = 0; j + 1 < L.length; j++) { const [x0, y0] = L[j], [x1, y1] = L[j + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let t = 0; t <= n; t++) { const x = Math.round(x0 + (x1 - x0) * t / n), y = Math.round(y0 + (y1 - y0) * t / n); if (on(x, y)) { P(q, x, y, 'ember', j ? 4 : 5); if (on(x, y - 1) && j < 1) P(q, x, y - 1, 'ember', 2); } } } });
  P(q, 24, 42, 'white', 0); P(q, 23, 42, 'ember', 5); P(q, 24, 41, 'ember', 5);
  for (let i = 0; i < 9; i++) { const x = 12 + (i * 7 + f * 3) % 26, y = 2 + ((i * 5 + f * 4) % 9); if (!isOn(q, x, y)) P(q, x, y, 'ember', i % 3 ? 4 : 5); }
  return rows(q);
}
// ---------- new faces ----------
function mira(mode) { // spear-woman: long dark hair tied low, a straight nose, a stern mouth; grey (the threads hold her)
  const skin = mode >= 3 ? 'skin' : 'skinD';
  const cv = new Cv(BW, BH, 0, 0);
  cv.cap([12, 14], [8, 30], 3.2, 2.4, 'hairM', { amb: 0.3 }); cv.cap([8, 30], [9, 44], 2.4, 1.6, 'hairM', { amb: 0.3 });
  cv.poly([[3, 48], [5, 41], [12, 36.6], [19, 35], [28, 35], [35, 37], [41, 41], [44, 48]], 'coatD', { form: 'round', amb: 0.32, k: 1.3, tilt: [-0.1, 0.1] });
  cv.cap([22, 27], [22, 36], 3.8, 4.0, skin, { amb: 0.0, k: 1.6 });
  cv.poly([[15, 35], [18, 32], [22, 36], [29, 35.4], [32, 32], [34, 36], [29, 40], [19, 40]], 'gamb', { form: 'round', amb: 0.36, k: 1.3 });
  const H = head(cv, { c: [23, 16], rx: 9.4, ry: 10.4, skin, jaw: [[14.4, 17], [15, 23.6], [18.4, 29.6], [23.4, 32], [28.6, 31], [31.8, 27], [32.8, 20], [31.6, 13]], nose: [[31.4, 15.6], [34.6, 22.4], [33.8, 23.4], [31.4, 23.4]], ear: [17, 21] });
  paintHair(cv, H, (x, y) => (y < 9.4 + Math.max(0, 27 - x) * 0.06) || (x < 18.6 && y < 20 - Math.max(0, x - 16) * 1.5) || (x < 16 && y < 27), 'hairM', 0);
  const g = grid(shade(cv, { L: KEY }));
  stamp(g, 18, 6, ['  a   a  a', ' a  a   a ', 'a    a    '], { a: ['hairM', 3] });
  stamp(g, 25, 15, ['BBBBB  B', ' sss    ', ' lkpk  k', '  ss    '], { B: ['hairM', 0], s: [skin, 1], l: ['k', 0], k: ['k', 0], p: [mode >= 3 ? 'eyeU' : 'k', 0] });
  P(g, 32, 22, skin, 0); P(g, 30, 23, skin, 1);
  if (mode === 1) stamp(g, 27, 25, ['kkkk', ' kk '], { k: ['k', 0] });
  else if (mode === 2 || mode === 3) stamp(g, 27, 25, ['k   ', ' kkk'], { k: ['k', 0] }); // the corner of the mouth lifts (the nod)
  else stamp(g, 27, 26, ['kkkk'], { k: [skin, 0] });
  // a thin scar on the chin, the shaft of the spear behind the shoulder
  P(g, 25, 29, skin, 4); P(g, 26, 30, skin, 4);
  for (let y = 0; y < 34; y++) { P(g, 41 + (y > 30 ? 0 : 0), y, 'woodD', y % 7 === 0 ? 1 : 2); P(g, 42, y, 'woodD', 1); }
  return rows(g);
}
function dorn(mode) { // shield-man: wide jaw, a broad beard, heavy-lidded sleepy eyes, the shield's rim at the shoulder
  const skin = mode >= 3 ? 'skin' : 'skinD';
  const cv = new Cv(BW, BH, 0, 0);
  cv.poly([[0, 48], [1, 40], [9, 34.6], [19, 33], [30, 33], [39, 35], [46, 40], [48, 48]], 'coatD', { form: 'round', amb: 0.32, k: 1.3, tilt: [-0.1, 0.12] });
  cv.ell([4, 40], 9, 14, 'woodD', { amb: 0.3, pat: c => (Math.floor(c.ly + 20) % 4 === 0 ? -1 : 0) });
  cv.cap([23, 26], [23, 36], 5.8, 6.0, skin, { amb: 0.0, k: 1.6 });
  const H = head(cv, { c: [23.6, 15], rx: 10.2, ry: 10.2, skin, jaw: [[13.6, 15], [13.6, 24], [16.6, 31], [23.6, 35], [30.6, 34], [34.4, 29], [34.8, 21], [33.4, 12]], nose: [[33, 15], [36.6, 22.4], [35.6, 24], [33, 24]], ear: [16.6, 20] });
  paintHair(cv, H, (x, y) => (y < 7.6 + Math.max(0, 28 - x) * 0.1 && !(x > 31 && y > 6)) || (x < 17 && y < 15 - Math.max(0, x - 15) * 1.6) || (x < 14 && y < 20), 'hairB', 0);
  const g = grid(shade(cv, { L: KEY }));
  for (let y = 21; y < 40; y++) for (let x = 14; x < 37; x++) { if (!isOn(g, x, y)) continue; if (y < 33 - (x - 13) * 0.6 && y < 23 + Math.max(0, 18 - x)) continue; if (x >= 29 && x <= 34 && y >= 24 && y <= 26) continue; if (y > 37 - Math.abs(x - 26) * 0.4) continue; P(g, x, y, 'hairB', (hsh(x, y >> 1, 3) > 0.65 ? 2 : 1)); }
  for (let y = 33; y < 41; y++) for (let x = 19; x < 34; x++) if (y < 41 - Math.abs(x - 26) * 0.6 && !isOn(g, x, y)) P(g, x, y, 'hairB', 1);
  // the sleepy eye: the lid low over it
  stamp(g, 25, 14, ['BBBBBB  B', ' ssssss  ', ' skkkks k', '  sss    '], { B: ['hairB', 0], s: [skin, 1], k: ['k', 0] });
  if (mode === 2) stamp(g, 26, 16, [' kkkk   ', '        '], { k: ['k', 0] }); // eyes shut (asleep / at peace)
  if (mode === 1) stamp(g, 29, 25, ['kkkk', 'kkkk', ' kk '], { k: ['k', 0] }); else stamp(g, 29, 25, ['kkkk'], { k: ['hairB', 0] });
  P(g, 35, 23, skin, 0);
  return rows(g);
}
function fei(mode) { // sixteen: a round face, big wet eyes, messy hair, a dirty cheek
  const skin = mode >= 3 ? 'skin' : 'skinD';
  const cv = new Cv(BW, BH, 0, 0);
  cv.poly([[6, 48], [8, 42], [14, 37.6], [21, 36], [28, 36], [34, 38], [39, 42], [41, 48]], 'coatD', { form: 'round', amb: 0.32, k: 1.3, tilt: [-0.1, 0.1] });
  cv.cap([22, 28], [22, 37], 3.6, 3.8, skin, { amb: 0.0, k: 1.6 });
  const H = head(cv, { c: [23, 17.6], rx: 9.6, ry: 10.0, skin, jaw: [[14, 18], [14.6, 24], [18, 29.4], [23.4, 31.6], [28.4, 30.4], [31.4, 26.6], [32, 20], [31, 14]], nose: [[31, 18.6], [33.4, 23], [32.8, 23.8], [31, 23.8]], ear: [17, 22] });
  paintHair(cv, H, (x, y) => (y < 12.2 + Math.max(0, 27 - x) * 0.08 && !(x > 30 && y > 11)) || (x < 18.6 && y < 21 - Math.max(0, x - 16) * 1.5) || (x < 15.6 && y < 26), 'hairF', 0);
  const g = grid(shade(cv, { L: KEY }));
  stamp(g, 14, 5, ['   b  b  bb   ', '  bb bb b  b b', ' b b  b   b  b', '  a   a  a    '], { b: ['hairF', 1], a: ['hairF', 3] });
  stamp(g, 24, 16, ['  BBB  B', ' lkkkk k', ' lwiip i', '  wiWp  '], { B: ['hairF', 0], l: ['k', 0], k: ['k', 0], w: ['white', 0], i: ['hairF', 2], p: ['k', 0], W: ['white', 0] });
  blotch(g, [24.4, 24.4], 2.6, 1.6, 21);
  if (mode === 2 || mode === 1) { for (let i = 0; i < 5; i++) P(g, 29, 20 + i, 'eyeU', 1); P(g, 28, 25, 'eyeU', 1); }
  if (mode === 3) stamp(g, 24, 17, [' kkkk  k', '        ', '        '], { k: ['k', 0] }); // eyes shut, at peace (형, 따뜻해)
  if (mode === 1) stamp(g, 27, 25, ['kkkk', 'krrk', ' kk '], { k: ['k', 0], r: ['redeye', 0] });
  else if (mode === 3) stamp(g, 27, 26, ['k  k', ' kk '], { k: ['k', 0] });
  else stamp(g, 27, 26, [' kkk', 'k   '], { k: ['k', 0] });
  return rows(g);
}
function guard(mode) { // a hood, the face in its shadow (no picture on the hood)
  const cv = new Cv(BW, BH, 0, 0);
  cv.poly([[2, 48], [4, 40], [12, 33], [22, 31], [32, 33], [40, 38], [44, 48]], 'robeN', { form: 'round', amb: 0.26, k: 1.35, tilt: [-0.1, 0.1] });
  cv.ell([20, 17], 13, 14.5, 'robeN', { amb: 0.24, k: 1.4 });
  head(cv, { c: [25, 19], rx: 8, ry: 9.6, skin: 'pale', jaw: [[18, 19], [18.6, 26], [22, 32], [26.6, 34.4], [30.6, 32.6], [32.6, 27], [33, 20], [31.6, 15]], nose: [[31.6, 17.6], [35.6, 25.4], [34.8, 26.4], [32, 26.2]] });
  cv.poly([[9, 11], [14, 4], [23, 2], [32, 5], [37, 11], [36.6, 13.8], [31, 12.2], [27, 13.2], [23.6, 17], [22, 26], [21, 33], [17, 36], [11, 30]], 'robeN', { form: 'round', amb: 0.32, k: 1.3, tilt: [0.1, -0.1] });
  const g = grid(shade(cv, { L: KEY }));
  darken(g, (x, y) => y < 23, 2, 'pale'); darken(g, (x, y) => x < 26, 1, 'pale');
  stamp(g, 26, 18, ['kkk  k', ' kp  p'], { k: ['k', 0], p: ['pale', 2] });
  if (mode === 1) stamp(g, 28, 28, ['kkk', 'kkk'], { k: ['k', 0] }); else stamp(g, 28, 29, ['kkk'], { k: ['pale', 0] });
  if (mode === 2) stamp(g, 26, 17, ['kk  kk', ' kp  p', '      ', '  kkk '], { k: ['k', 0], p: ['white', 0] }); // fear: eyes wide
  return rows(g);
}
function guest(mode) { // the customer in the frame: a traveller's hat, a scarf, an ordinary face
  const cv = new Cv(BW, BH, 0, 0);
  cv.poly([[4, 48], [6, 41], [12, 37], [20, 35], [28, 35], [35, 37], [40, 41], [43, 48]], 'cloak', { form: 'round', amb: 0.3, k: 1.3, tilt: [-0.1, 0.1] });
  cv.cap([22, 28], [22, 37], 3.8, 4.0, 'skin', { amb: 0, k: 1.6 });
  cv.poly([[14, 35], [17, 31], [23, 35.6], [30, 34.6], [33, 31], [35, 35], [30, 40], [18, 40]], 'apron', { form: 'round', amb: 0.4, k: 1.25 });
  head(cv, { c: [23, 17], rx: 9.2, ry: 10.0, skin: 'skin', jaw: [[14.4, 17], [15, 23.6], [18.4, 29], [23.4, 31.6], [28.6, 30.6], [31.6, 26.6], [32.4, 20], [31.4, 13]], nose: [[31.2, 16.6], [34.4, 22.6], [33.6, 23.6], [31.2, 23.6]], ear: [17, 21] });
  cv.poly([[6, 12.6], [12, 10], [16, 3], [24, 1.4], [31, 3], [33, 9.6], [40, 11.6], [38, 13.6], [10, 14.6]], 'woodD', { form: 'round', amb: 0.4, k: 1.3 });
  const g = grid(shade(cv, { L: KEY }));
  stamp(g, 25, 16, ['BBBB  B', ' lkp  k', '  ss   '], { B: ['hairY', 1], l: ['k', 0], k: ['k', 0], p: ['eyeY', 1], s: ['skin', 2] });
  stubble(g, (x, y) => y >= 24 && x >= 17 && y > 32 - (x - 14) * 0.9, 'hairY', 31, 0.25);
  if (mode === 1) stamp(g, 27, 25, ['kkkk', ' kk '], { k: ['k', 0] }); else stamp(g, 27, 26, ['kkkk'], { k: ['skin', 1] });
  return rows(g);
}
function ibelOld() { // the smith of the frame: the face is not shown — a shoulder, the jaw line lit by the fire, the apron strap, all else dark
  const cv = new Cv(BW, BH, 0, 0);
  cv.poly([[0, 48], [2, 38], [10, 32], [22, 30], [34, 32], [44, 38], [48, 48]], 'dress', { form: 'round', amb: 0.0, k: 1.6, tilt: [0.3, 0.1] });
  cv.cap([24, 22], [24, 33], 5, 5.4, 'skin', { amb: -0.2, k: 1.8 });
  cv.ell([22, 13], 10, 11, 'hairI', { amb: -0.2, k: 1.8 });
  cv.poly([[30, 34], [36, 33], [38, 48], [32, 48]], 'apron', { form: 'bevel', amb: 0.1 });
  cv.ell([14, 9], 4.6, 4.2, 'hairI', { amb: -0.1, k: 1.6 });
  const g = grid(shade(cv, { L: [0.75, 0.3, 0.55] }));
  for (let y = 3; y < 24; y++) for (let x = 10; x < 33; x++) if (isOn(g, x, y) && g[y][x] !== 'k' && hsh(x >> 1, y, 9) > 0.86) { P(g, x, y, 'ash', 1); P(g, x + 1, y + 1, 'ash', 0); };
  // the firelit rim: right edge of the jaw, the neck and the shoulder, in ember light
  for (let y = 0; y < BH; y++) { let last = -1; for (let x = 0; x < BW; x++) if (g[y][x] !== '.' && g[y][x] !== 'k') last = x; if (last > 0 && y > 14) { P(g, last, y, 'ember', y < 34 ? 3 : 2); if (y > 20 && y < 33) P(g, last - 1, y, 'skin', 2); } }
  return rows(g);
}
function rift(f, open) { // no face: a black vertical tear, its edges trembling; speaking opens it
  const cv = new Cv(BW, BH, 0, 0);
  const w = open ? 4.2 : 2.2;
  const pts = []; for (let i = 0; i <= 12; i++) { const y = 1 + i * 3.8, j = ((i * 7 + f * 3) % 5 - 2) * 0.5; pts.push([24 + j - w * Math.sin(i / 12 * Math.PI) - (i % 2) * 0.6, y]); }
  const rp = []; for (let i = 12; i >= 0; i--) { const y = 1 + i * 3.8, j = ((i * 5 + f * 2) % 5 - 2) * 0.5; rp.push([24 + j + w * Math.sin(i / 12 * Math.PI) + (i % 2) * 0.6, y]); }
  cv.poly(pts.concat(rp), 'rift', { step: 0, noOutline: 1, noSeam: 1 });
  const g = grid(shade(cv, { selective: false }));
  // trembling edge pixels and splinter cracks
  for (let y = 0; y < BH; y++) { let a = -1, b = -1; for (let x = 0; x < BW; x++) if (g[y][x] !== '.') { if (a < 0) a = x; b = x; } if (a < 0) continue; P(g, a - 1, y, 'rift', (y + f) % 3 ? 2 : 3); P(g, b + 1, y, 'rift', (y + f + 1) % 3 ? 2 : 3); if ((y * 7 + f) % 11 === 0) { for (let k = 2; k < 6; k++) P(g, a - k, y - (k >> 1), 'rift', k < 4 ? 2 : 1); } if ((y * 5 + f) % 13 === 0) { for (let k = 2; k < 6; k++) P(g, b + k, y + (k >> 1), 'rift', k < 4 ? 2 : 1); } }
  for (const [x, y] of [[15, 9], [34, 20], [13, 33], [35, 40]]) P(g, x + (f % 2), y, 'rift', 4);
  return rows(g);
}

function build() {
  const S = {};
  const U = B.ulan, I = B.ibel;
  S.bust_ulan = sp([U(0), U(1), ulanEmo('grit'), ulanEmo('pain')], ['', 'talk', 'grit', 'pain']);
  S.bust_ulan_old = sp([U(0), U(1)], ['', 'talk']);
  S.bust_ulan_fire = sp([ulanFire(0, 0), ulanFire(1, 1), ulanFire(0, 2)], ['', 'talk', '']);
  S.bust_ibel = sp([I(0), I(1), ibelEmo('cry'), ibelEmo('crytalk'), ibelEmo('shout'), ibelEmo('smile')], ['', 'talk', 'cry', 'crytalk', 'shout', 'smile']);
  S.bust_ibel_cry = sp([ibelEmo('cry'), ibelEmo('crytalk')], ['cry', 'talk']);
  S.bust_ibel_old = sp([ibelOld()], ['']);
  S.bust_yor = sp([B.yor(0, 0), B.yor(1, 0), yorGrin()], ['', 'talk', 'grin']);
  S.bust_boss = sp([B.boss(0), B.boss(1), bossEyes(0)], ['', 'talk', 'eyes']);
  S.bust_boss_eyes = sp([bossEyes(0), bossEyes(1)], ['', 'talk']);
  S.bust_mira = sp([mira(0), mira(1), mira(2), mira(3)], ['', 'talk', 'nod', 'alive']);
  S.bust_dorn = sp([dorn(0), dorn(1), dorn(2), dorn(3)], ['', 'talk', 'shut', 'alive']);
  S.bust_fei = sp([fei(0), fei(1), fei(2), fei(3)], ['', 'talk', 'cry', 'warm']);
  S.bust_guard = sp([guard(0), guard(1), guard(2)], ['', 'talk', 'fear']);
  S.bust_guest = sp([guest(0), guest(1)], ['', 'talk']);
  S.bust_rift = sp([rift(0, 0), rift(1, 1), rift(2, 0)], ['', 'talk', ''], 8);
  return S;
}
module.exports = { build };
