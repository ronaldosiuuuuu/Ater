'use strict';
// busts: 48x48 dialogue portraits, three-quarter view facing right, two frames (neutral, talking).
// Masses are built from shapes with a form and shaded by the key; the face marks (eyes, brows, scar, mouth) are laid on after.
const { V, Cv, shade, CH } = require('./core');

const BW = 48, BH = 48;
const nrm3 = a => { const n = Math.hypot(...a); return a.map(x => x / n); };
const KEY = nrm3([0.5, -0.62, 0.6]); // from the front (right), above

// grid helpers (after shading)
function grid(rows) { return rows.map(r => r.split('')); }
function ch(m, s) { if (m === 'k') return 'k'; const R = CH[m]; return s < 0 ? R[require('./core').RAMPS[m].length + s] : R[s]; }
function P(g, x, y, m, s) { if (y < 0 || y >= g.length || x < 0 || x >= g[0].length) return; g[y][x] = ch(m, s); }
function isOn(g, x, y) { return y >= 0 && y < g.length && x >= 0 && x < g[0].length && g[y][x] !== '.'; }
// a stamp: rows of chars, map char -> [mat, step] ; ' ' or '.' = leave
function stamp(g, x0, y0, rows, map) { rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = r[x]; if (c === ' ' || c === '.') continue; const m = map[c]; if (m) P(g, x0 + x, y0 + y, m[0], m[1]); } }); }

// the head: cranium + jaw + nose + ear as one skin mass; returns the parts
function head(cv, o) {
  const c = o.c, rx = o.rx, ry = o.ry, k = o.k || 1;
  const parts = [];
  parts.push(cv.ell(c, rx, ry, o.skin, { amb: 0.38, k: 1.25 }));
  const J = o.jaw; // jaw polygon in absolute coords
  parts.push(cv.poly(J, o.skin, { form: 'round', amb: 0.36, k: 1.25, tilt: [0.18, 0.1] }));
  if (o.nose) parts.push(cv.poly(o.nose, o.skin, { form: 'bevel', bevel: 1.2, amb: 0.42, k: 1.2, tilt: [0.5, 0], seam: 0 }));
  if (o.ear) parts.push(cv.ell(o.ear, 1.8, 2.8, o.skin, { amb: 0.2, k: 1.3, ang: 0.15 }));
  return parts;
}
function paintHair(cv, parts, fn, mat, adj) {
  const set = new Set(parts);
  cv.paint((c, x, y) => (set.has(c.P) && fn(x, y)) ? { mat, adj: adj || 0 } : null);
}

// deterministic hash + smooth noise for stubble / soot clusters
const hsh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const isSkin = (g, x, y, m) => isOn(g, x, y) && [0, 1, 2, 3, 4].some(s => CH[m || 'skin'][s] === g[y][x]);
const stepOf = (g, x, y, m) => [0, 1, 2, 3, 4].find(s => CH[m || 'skin'][s] === g[y][x]);
// stubble: inside a mask, drop the skin one step and lay 2-px dark clusters
function stubble(g, mask, hair, seed, dens) {
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) {
    if (!mask(x, y) || !isSkin(g, x, y)) continue;
    const s = stepOf(g, x, y); const v = hsh(x >> 1, y, seed) * 0.6 + hsh(x, y, seed + 1) * 0.4;
    if (v < dens) P(g, x, y, hair, s >= 3 ? 2 : 1); else P(g, x, y, 'skin', Math.max(0, s - 1));
  }
}

// ---------------------------------------------------------------- Ulan
function ulan(talk) {
  const cv = new Cv(BW, BH, 0, 0);
  // cloak over the shoulders (cold dark blue), steel pauldron on the far shoulder, a gambeson V at the chest
  cv.poly([[1, 48], [3, 41], [10, 36], [18, 34], [29, 34], [37, 36], [44, 40], [47, 48]], 'cloak', { form: 'round', amb: 0.3, k: 1.35, tilt: [-0.1, 0.12] });
  cv.poly([[21, 37], [31, 36], [34, 48], [19, 48]], 'gamb', { form: 'bevel', bevel: 2, amb: 0.28 });
  cv.ell([8.5, 41], 7.4, 4.6, 'steel', { ang: -0.38, amb: 0.12, k: 1.55 });
  cv.cap([4, 44], [13.5, 38.5], 0.9, 0.9, 'iron', { step: 1, noSeam: 1 });
  // neck
  cv.cap([22.5, 27], [22, 37], 4.6, 4.8, 'skin', { amb: 0.0, k: 1.6 });
  // high collar wrapped round the neck
  cv.poly([[14, 34], [16.5, 30], [22, 35], [29.5, 34], [33, 30], [35, 35], [29, 39.5], [19, 39.5]], 'cloak', { form: 'round', amb: 0.36, k: 1.3, tilt: [0, -0.1] });
  const H = head(cv, {
    c: [23, 14.8], rx: 9.6, ry: 10.4, skin: 'skin',
    jaw: [[14, 16], [14.4, 23], [17.6, 29.6], [23.5, 33.6], [29.6, 32.8], [32.8, 28.4], [33.8, 21], [32.4, 12.5]],
    nose: [[32, 14.5], [35.2, 21.6], [34.6, 23], [32, 23]],
    ear: [16.8, 20],
  });
  // cropped dark hair: cap over the top and the back, a short ragged front
  paintHair(cv, H, (x, y) => (y < 8.8 + Math.max(0, 28 - x) * 0.1 && !(x > 31 && y > 7)) || (x < 18.2 && y < 18 - Math.max(0, x - 15.5) * 1.6) || (x < 14.8 && y < 24), 'hairU', 0);
  let g = grid(shade(cv, { L: KEY }));
  // hair texture: a few lighter strands toward the light, the ragged fringe
  stamp(g, 18, 5, [
    '    aa  a   ',
    '  aa  aa  a ',
    ' a   a  a   '], { a: ['hairU', 3] });
  stamp(g, 27, 8, ['b bb b', ' b  b '], { b: ['hairU', 1] });
  // stubble over the jaw, chin and upper lip
  stubble(g, (x, y) => (y >= 25 && x >= 17 && y > 33 - (x - 14) * 0.9) || (y >= 23 && y <= 24 && x >= 29 && x <= 32), 'hairU', 3, 0.3);
  // brow ridge (heavy, low), sunken near eye, far eye behind the nose bridge
  stamp(g, 25, 15, [
    'BBBBBB B',
    ' sssss  ',
    ' lwpi  i',
    '  sss   '], { B: ['hairU', 0], s: ['skin', 1], l: ['k', 0], w: ['skin', 4], p: ['k', 0], i: ['eyeU', 0] });
  P(g, 28, 17, 'eyeU', 1); P(g, 32, 17, 'eyeU', 1);
  // the scar: from the brow, over the eye, down the cheek
  stamp(g, 25, 12, [
    'c      ',
    'c      ',
    ' c     ',
    '       ',
    '       ',
    '       ',
    ' dc    ',
    '  c    ',
    '  dc   ',
    '   c   ',
    '   c   '], { c: ['scar', 0], d: ['skin', 1] });
  // nostril, nasolabial line, cheek hollow
  P(g, 33, 22, 'skin', 0); P(g, 31, 23, 'skin', 1); P(g, 30, 24, 'skin', 1);
  // mouth: a hard line; talking opens it (dark gap, a tooth edge)
  if (talk) stamp(g, 27, 25, ['kkkkk', 'kttkk', ' kkk '], { k: ['k', 0], t: ['str', 0] });
  else stamp(g, 27, 26, ['kkkkk', ' sss '], { k: ['skin', 0], s: ['skin', 2] });
  // the strap of the scabbard across the gambeson
  for (let i = 0; i < 11; i++) { P(g, 32 - i, 38 + i, 'leath', 1); P(g, 33 - i, 38 + i, 'leath', 2); }
  P(g, 27, 43, 'iron', 3); P(g, 26, 44, 'iron', 2);
  return g.map(r => r.join(''));
}

// soot: dark clusters laid over skin inside a mask
function soot(g, mask, seed, dens) {
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) {
    if (!mask(x, y) || !isSkin(g, x, y)) continue; const s = stepOf(g, x, y);
    const v = hsh(x >> 1, y >> 1, seed) * 0.7 + hsh(x, y, seed + 3) * 0.3;
    if (v < dens) P(g, x, y, 'rock', s >= 3 ? 4 : 3); else if (v < dens + 0.15) P(g, x, y, 'skin', Math.max(0, s - 1));
  }
}
// a soot smudge: a short thick stroke over skin, two dark steps, its core the ash colour
function smudge(g, a, b, r) {
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) {
    if (!isSkin(g, x, y)) continue; const p = [x + 0.5, y + 0.5], ab = V.sub(b, a); let t = V.dot(V.sub(p, a), ab) / (V.dot(ab, ab) || 1); t = Math.max(0, Math.min(1, t));
    const d = V.len(V.sub(p, V.add(a, V.mul(ab, t)))); if (d > r + 0.6) continue;
    const s = stepOf(g, x, y); if (d < r * 0.7) P(g, x, y, 'ash', s >= 3 ? 2 : s >= 2 ? 1 : 0); else if (hsh(x, y, 5) > 0.35) P(g, x, y, 'skin', Math.max(0, s - 1));
  }
}
// a soot blotch: an uneven patch, darker skin with an ash core, its edge broken
function blotch(g, c, rx, ry, seed) {
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) {
    if (!isSkin(g, x, y)) continue; const d = Math.hypot((x + 0.5 - c[0]) / rx, (y + 0.5 - c[1]) / ry); const n = hsh(x, y, seed);
    if (d > 1.15 || (d > 0.6 && n < (d - 0.6) * 1.6)) continue;
    const s = stepOf(g, x, y); if (d < 0.45 && n > 0.25) P(g, x, y, 'ash', s >= 3 ? 2 : 1); else P(g, x, y, 'skin', Math.max(0, s - 1 - (d < 0.8 ? 1 : 0)));
  }
}
// lower every skin px inside a mask by n steps (shadow under a hood, a brow)
function darken(g, mask, n, m) { for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) if (mask(x, y) && isSkin(g, x, y, m)) P(g, x, y, m || 'skin', Math.max(0, stepOf(g, x, y, m) - n)); }

// ---------------------------------------------------------------- Ibel (the captain's girl, soot on her face, a tied tail)
function ibel(talk) {
  const cv = new Cv(BW, BH, 0, 0);
  // the tail of hair tied at the back of the crown, falling down behind the neck
  cv.cap([13.6, 10], [9.4, 17], 2.8, 2.6, 'hairI', { amb: 0.3 });
  cv.cap([9.4, 17], [9, 26], 2.6, 2.0, 'hairI', { amb: 0.3 });
  cv.cap([9, 26], [10.6, 33], 2.0, 1.0, 'hairI', { amb: 0.3 });
  // dark dress, the leather apron bib
  cv.poly([[2, 48], [4, 40], [11, 35.6], [19, 34.2], [27, 34.2], [34, 35.6], [41, 39.6], [44, 48]], 'dress', { form: 'round', amb: 0.32, k: 1.3, tilt: [-0.1, 0.1] });
  cv.cap([22, 29], [22, 35], 4.3, 4.6, 'skin', { amb: 0.0, k: 1.6 });
  cv.poly([[18.5, 39.5], [31, 38.6], [33, 48], [17.5, 48]], 'apron', { form: 'bevel', bevel: 1.6, amb: 0.3 });
  const H = head(cv, {
    c: [23, 16], rx: 9.4, ry: 10.6, skin: 'skin',
    jaw: [[14, 17], [14.8, 24], [18.6, 29.6], [24, 32.4], [28.4, 31.6], [31.4, 27.6], [32.6, 20.4], [31.8, 13]], // 어른 얼굴: 턱이 길고 뾰족하다
    nose: [[32, 18.8], [34, 22.6], [33.4, 23.4], [32, 23.4]],
    ear: [17, 20.8],
  });
  // hair: cap down the back to the nape, bangs over the brow
  paintHair(cv, H, (x, y) => (y < 10.6 + Math.max(0, 27 - x) * 0.05) || (x < 18.4 && y < 18.6 - Math.max(0, x - 16) * 1.6) || (x < 15.6 && y < 26), 'hairI', 0);
  let g = grid(shade(cv, { L: KEY }));
  // bangs: strands dropping over the forehead, lighter strands
  stamp(g, 22, 8, [
    '   a  a a  ',
    '  bbbbbbbbb',
    '  bb bbb bb',
    '   b  b   b',
    '       b   '], { a: ['hairI', 3], b: ['hairI', 1] });
  stamp(g, 15, 8, [' a  a', 'a  a ', '  a  '], { a: ['hairI', 3] });
  // 어른 눈: 가늘고 길게(빛 한 점) · 곧은 눈썹 · 광대 아래 그늘
  stamp(g, 25, 15, [
    ' BBBBB  B',
    ' lkkkk  k',
    ' lwiWp  i',
    '  ssss   '], { B: ['hairI', 0], l: ['k', 0], k: ['k', 0], w: ['white', 0], i: ['hairI', 2], p: ['k', 0], W: ['white', 0], s: ['skin', 2] });
  // soot on the cheek, the nose and the jaw
  blotch(g, [24.6, 23.6], 3.4, 2.2, 11); blotch(g, [20.6, 27.4], 2, 1.4, 12); blotch(g, [29.4, 12.6], 1.8, 1.2, 13);
  P(g, 32, 23, 'skin', 0);
  // mouth: small; talking = a round open mouth
  if (talk) stamp(g, 28, 25, ['kkk', 'kk '], { k: ['k', 0] });
  else stamp(g, 28, 26, ['kkk'], { k: ['skin', 1] });
  // apron strap
  for (let i = 0; i < 8; i++) P(g, 31 - (i >> 2), 33 + i, 'apron', 2);
  P(g, 30, 41, 'iron', 3);
  return g.map(r => r.join(''));
}

// ---------------------------------------------------------------- Yor (crimson company coat, a half-shaved jaw, hard brown eyes)
function yor(talk, old) {
  const cv = new Cv(BW, BH, 0, 0);
  // fletchings of the quiver behind the shoulder
  for (const [x, c] of [[8.4, 'str'], [10.6, 'white'], [12.8, 'str']]) cv.cap([x - 1.6, 28], [x, 36], 0.6, 0.7, c, { step: 0, noSeam: 1 });
  cv.cap([10, 34], [13.5, 48], 3.2, 3.2, 'leath', { amb: 0.3 });
  // coat: crimson, a turned-down collar, the company sash
  cv.poly([[2, 48], [4, 41.5], [11, 37], [19, 35], [28, 35], [36, 37], [43, 41], [46, 48]], 'coat', { form: 'round', amb: 0.32, k: 1.3, tilt: [-0.1, 0.12] });
  cv.cap([22.4, 27], [22, 37], 4.2, 4.4, 'skin', { amb: 0.0, k: 1.6 });
  cv.poly([[15, 35], [18, 31.5], [23, 37], [30, 36], [33, 31.5], [35, 36], [30, 41], [19, 41]], 'coat', { form: 'round', amb: 0.4, k: 1.25, tilt: [0, -0.15] });
  const H = head(cv, {
    c: [23, 15.4], rx: 9.2, ry: 10.2, skin: 'skin',
    jaw: [[14.5, 16], [15, 23], [18.4, 29.6], [24, 33], [29.4, 32.2], [32.4, 28], [33.4, 21], [32, 13]],
    nose: [[31.6, 14.6], [35.6, 22.2], [34.8, 23.4], [31.6, 23.4]],
    ear: [17, 20.4],
  });
  const hair = old ? 'hairW' : 'hairY';
  // messy hair, longer than Ulan's, falling over the ear at the back
  paintHair(cv, H, (x, y) => (y < 9.8 + Math.max(0, 28 - x) * 0.12 && !(x > 31 && y > 8)) || (x < 19 && y < 20 - Math.max(0, x - 16) * 1.4) || (x < 15.6 && y < 25.5), hair, 0);
  let g = grid(shade(cv, { L: KEY }));
  // tufts sticking out of the silhouette and lighter strands
  stamp(g, 13, 3, [
    '      b   b    ',
    '   b  bb bb  b ',
    '  bb   b  b bb ',
    ' b             '], { b: [hair, 1] });
  stamp(g, 17, 7, ['  a  aa   a', ' a  a  a  a ', 'a  a   a    '], { a: [hair, 3] });
  if (old) {
    // a white beard over the whole jaw and lines round the eyes; the smile of an old man
    stubble(g, (x, y) => (y >= 23 && x >= 16 && y > 31 - (x - 14) * 0.9) || (y >= 23 && x >= 28 && x <= 33), 'hairW', 9, 0.75);
    for (let y = 26; y < 36; y++) for (let x = 18; x < 33; x++) if (y > 33.5 - (x - 15) * 0.5 && y < 36 - Math.max(0, x - 29) && y > 25 && isOn(g, x, y) && !(y >= 35 && x < 22)) P(g, x, y, 'hairW', (hsh(x, y >> 1, 4) > 0.55 ? 3 : 2) - (x < 22 ? 1 : 0));
    stamp(g, 25, 14, [
      ' BBB   B',
      '  BBB  B',
      '        ',
      '  kkk   ',
      ' k   k  ',
      '  s   s ',
      '   ss   '], { B: ['hairW', 3], k: ['k', 0], s: ['skin', 1] });
    stamp(g, 27, 26, ['k   k', ' kkk ', '  w  '], { k: ['k', 0], w: ['hairW', 4] });
    P(g, 30, 13, 'skin', 2); P(g, 28, 12, 'skin', 2); // forehead lines
  } else {
    // half-shaved: the back of the jaw still rough, the chin done that morning
    stubble(g, (x, y) => (y >= 21 && x >= 16 && x <= 25 && y > 31 - (x - 14) * 0.9), 'hairY', 7, 0.4);
    stamp(g, 25, 15, [
      'BBBBBB B',
      ' sssss  ',
      ' lwpp  i',
      '  sss   '], { B: ['hairY', 0], s: ['skin', 1], l: ['k', 0], w: ['skin', 4], p: ['k', 0], i: ['eyeY', 0] });
    P(g, 28, 17, 'eyeY', 1);
    // a crease between the brows, the nostril, the set mouth
    P(g, 31, 15, 'skin', 1); P(g, 33, 22, 'skin', 0); P(g, 31, 23, 'skin', 1);
    if (talk) stamp(g, 27, 25, ['kkkk ', 'krrkk', ' kkk '], { k: ['k', 0], r: ['redeye', 0] });
    else stamp(g, 27, 26, ['kkkkk', ' sss '], { k: ['skin', 0], s: ['skin', 2] });
  }
  if (old && talk) stamp(g, 27, 26, ['kkkkk', 'kkrkk', ' kkk '], { k: ['k', 0], r: ['redeye', 0] });
  // sash across the coat (company leather), a buckle
  for (let i = 0; i < 9; i++) { P(g, 33 - i, 39 + i, 'leath', 1); P(g, 34 - i, 39 + i, 'leath', 2); }
  P(g, 29, 43, 'iron', 3);
  return g.map(r => r.join(''));
}

// ---------------------------------------------------------------- the captain (big, bearded, a hollow stare, threads on him)
function boss(talk) {
  const cv = new Cv(BW, BH, 0, 0);
  cv.poly([[0, 48], [1, 40], [8, 35], [18, 33.4], [30, 33.4], [39, 35.4], [46, 40], [48, 48]], 'coatD', { form: 'round', amb: 0.32, k: 1.3, tilt: [-0.1, 0.12] });
  cv.cap([23, 26], [23, 36], 5.4, 5.6, 'skinD', { amb: 0.0, k: 1.6 });
  // iron mantle plates on both shoulders
  cv.ell([8, 39], 8.4, 5, 'iron', { ang: -0.3, amb: 0.3, k: 1.3, pat: c => (c.ly > 2 ? -1 : 0) });
  cv.ell([40, 39.5], 7.6, 4.6, 'iron', { ang: 0.32, amb: 0.3, k: 1.3, pat: c => (c.ly > 2 ? -1 : 0) });
  const H = head(cv, {
    c: [23, 14.2], rx: 10.2, ry: 10.6, skin: 'skinD',
    jaw: [[13.4, 15], [13.6, 23], [17, 30], [23.5, 34], [30, 33], [33.6, 28], [34.4, 20], [33, 12]],
    nose: [[32.6, 14.6], [36, 21.8], [35.2, 23.2], [32.6, 23.2]],
    ear: [16.4, 19.6],
  });
  paintHair(cv, H, (x, y) => (y < 8 + Math.max(0, 28 - x) * 0.1 && !(x > 31 && y > 6)) || (x < 17.6 && y < 17 - Math.max(0, x - 15) * 1.6) || (x < 14 && y < 23), 'hairB', 0);
  let g = grid(shade(cv, { L: KEY }));
  stamp(g, 17, 4, ['   a  a   a', ' a  a  a  ', 'a   a     '], { a: ['hairB', 3] });
  // full beard: the jaw and chin under a dark mass with strands
  for (let y = 20; y < 37; y++) for (let x = 14; x < 36; x++) {
    if (!isOn(g, x, y)) continue; if (y < 34 - (x - 13) * 0.75 && y < 22 + Math.max(0, 18 - x)) continue;
    if (x >= 28 && x <= 33 && y >= 24 && y <= 26) continue;
    if (!isSkin(g, x, y, 'skinD')) continue;
    const st = stepOf(g, x, y, 'skinD'); P(g, x, y, 'hairB', Math.min(3, (st >= 3 ? 2 : 1) + (hsh(x, y >> 1, 8) > 0.75 ? 1 : 0) - (hsh(x >> 1, y, 9) < 0.2 ? 1 : 0)));
  }
  // beard below the jaw line
  for (let y = 31; y < 39; y++) for (let x = 19; x < 33; x++) if (y < 39 - Math.abs(x - 26) * 0.5 && !isSkin(g, x, y, 'skinD')) P(g, x, y, 'hairB', (hsh(x, y, 2) > 0.6 ? 2 : 1));
  // the hollow stare: sockets sunk dark, no light in them
  stamp(g, 25, 14, [
    'BBBBBB BB',
    ' sddds  d',
    ' sdkkd  k',
    '  sss    '], { B: ['hairB', 0], s: ['skinD', 1], d: ['skinD', 0], k: ['k', 0] });
  P(g, 34, 22, 'skinD', 0);
  // mouth in the beard
  if (talk) stamp(g, 28, 24, ['kkkkk', 'kkkkk', ' kkk '], { k: ['k', 0] });
  else stamp(g, 28, 25, ['kkkkk'], { k: ['hairB', 0] });
  // black threads: from above, across the face and into the chest
  // two black threads drop from above, past the face, into the knot at the heart
  const thr = [[[40, 0], [36, 30], [25, 42]], [[44, 6], [41, 30], [27, 42]]];
  thr.forEach(pts => { for (let k = 0; k < pts.length - 1; k++) { const [a, b] = [pts[k], pts[k + 1]]; const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); for (let i = 0; i <= n; i++) { const x = Math.round(a[0] + (b[0] - a[0]) * i / n), y = Math.round(a[1] + (b[1] - a[1]) * i / n); P(g, x, y, 'thread', (x * 3 + y) % 9 === 0 ? 2 : 0); } } });
  // the knot at the heart
  stamp(g, 22, 41, [' tt ', 'ttTt', ' tt '], { t: ['thread', 0], T: ['thread', 2] });
  return g.map(r => r.join(''));
}

// ---------------------------------------------------------------- the old man (black hood, the face in its shadow, one red eye)
function noin(talk) {
  const cv = new Cv(BW, BH, 0, 0);
  // the hood's back mass and the robe on bent shoulders
  cv.poly([[2, 48], [4, 40], [12, 33], [22, 31], [32, 33], [40, 38], [44, 48]], 'robe', { form: 'round', amb: 0.26, k: 1.35, tilt: [-0.1, 0.1] });
  cv.ell([20, 17], 13, 14.5, 'robe', { amb: 0.24, k: 1.4 });
  const H = head(cv, {
    c: [25, 19], rx: 8, ry: 9.6, skin: 'pale',
    jaw: [[18, 19], [18.6, 26], [22, 32], [26.6, 34.4], [30.6, 32.6], [32.6, 27], [33, 20], [31.6, 15]],
    nose: [[31.6, 17.6], [35.6, 25.4], [34.8, 26.4], [32, 26.2]],
  });
  // the hood's front rim over the brow and down the cheek
  cv.poly([[9, 11], [14, 4], [23, 2], [32, 5], [37, 11], [36.6, 13.8], [31, 12.2], [27, 13.2], [23.6, 17], [22, 26], [21, 33], [17, 36], [11, 30]], 'robe', { form: 'round', amb: 0.32, k: 1.3, tilt: [0.1, -0.1] });
  let g = grid(shade(cv, { L: KEY }));
  // shadow of the hood over the upper face
  darken(g, (x, y) => y < 22, 1, 'pale');
  darken(g, (x, y) => y < 19 || x < 25, 1, 'pale');
  // hood folds
  stamp(g, 12, 8, ['  a     a', ' a     a ', 'a     a  ', '     a   ', '    a    '], { a: ['robe', 3] });
  // deep lines: brow, under the eye, the cheek, round the mouth
  stamp(g, 25, 17, [
    ' kkkkk ',
    ' oRRo ',
    '  oo   ',
    ' s   s ',
    '  s  s ',
    ' s     ',
    ' s     '], { k: ['k', 0], R: ['redeye', 2], o: ['redeye', 0], s: ['pale', 0] });
  P(g, 26, 18, 'redeye', 1); P(g, 31, 18, 'k', 0);
  P(g, 33, 25, 'pale', 0);
  // thin white beard wisps from the chin
  for (const [x, y, l] of [[26, 33, 7], [28, 34, 9], [30, 33, 4]]) for (let i = 0; i < l; i++) if (i < 3 || (i + x) % 2) P(g, x - (i / 3 | 0), y + i, 'hairW', i < 3 ? 2 : 1);
  if (talk) stamp(g, 27, 28, ['kkkk', ' kk '], { k: ['k', 0] });
  else stamp(g, 27, 29, ['kkkk'], { k: ['pale', 0] });
  return g.map(r => r.join(''));
}

function sprite(fn) { const f = [fn(0), fn(1)]; return { w: BW, h: BH, ax: BW >> 1, ay: BH, fps: 6, f }; }
function buildBusts() {
  return { bust_ulan: sprite(ulan), bust_ibel: sprite(ibel), bust_yor: sprite(t => yor(t, 0)), bust_boss: sprite(boss), bust_noin: sprite(noin), bust_yor_old: sprite(t => yor(t, 1)) };
}
module.exports = { buildBusts, BW, BH, KEY, head, paintHair, grid, stamp, P, isOn, ch, stubble, soot, smudge, blotch, darken, hsh, isSkin, stepOf, ulan, ibel, yor, boss, noin };
