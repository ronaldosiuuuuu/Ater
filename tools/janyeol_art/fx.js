'use strict';
const { V, Cv, shade, crop, RAMPS, CH } = require('./core');
const { flame } = require('./others');
const { arrowAt } = require('./chars');

// small helper: a canvas, draw, shade, crop with anchor at given world point
function sprite(frames, w, h, ax, ay, fps, opt) {
  const g = frames.map(fn => { const cv = new Cv(w, h, ax, ay); fn(cv); return shade(cv, opt); });
  return { w, h, ax, ay, f: g, fps };
}
// deterministic hash
const hsh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// ---------------- rift: a palm-sized crack in the air, broken glass, black with violet edges ----------------
function rift() {
  const R = [12.0, 5.2, 8.0, 4.0, 7.0, 4.6, 11.0, 4.4, 7.6, 3.8, 6.6, 4.8, 9.0, 4.2];
  const frames = [];
  for (let f = 0; f < 4; f++) {
    frames.push(cv => {
      const c = [0, 0]; const pts = [];
      for (let i = 0; i < R.length; i++) { const a = i / R.length * Math.PI * 2 - Math.PI / 2 + 0.08; const r = 1.2 * R[i] * (1 + 0.08 * Math.sin(f * Math.PI / 2 + i * 1.7)); pts.push([Math.cos(a) * r * 0.78, Math.sin(a) * r * 1.0]); }
      // fracture lines out of the long points (glass cracks), growing and settling
      const tips = [0, 6, 2, 12, 10];
      tips.forEach((i, k) => {
        const p = pts[i], d = V.nrm(p), ext = 3 + ((f + k) % 4 === 0 ? 3 : (f + k) % 2 ? 1 : 2);
        const bend = V.rot(d, [0, 0], (k % 2 ? 0.35 : -0.3));
        const q = V.add(p, V.mul(d, ext * 0.6)), q2 = V.add(q, V.mul(bend, ext * 0.6));
        cv.line(p, q, 'rift', 3, { noOutline: 1 }); cv.line(q, q2, 'rift', 2, { noOutline: 1 });
      });
      cv.poly(pts, 'rift', { step: 0, noSeam: 1 });
      // edge glow: pixels of the rift that touch outside get violet, a second ring darker violet
      const inR = (x, y) => { const q = cv.get(x, y); return q && q.P.mat === 'rift' && q.P.step === 0; };
      const mark = [];
      for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) if (inR(x, y)) {
        let e = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!inR(x + dx, y + dy)) e = 1;
        if (e) mark.push([x, y, (x + y + f) % 5 === 0 ? 3 : 2]);
      }
      for (const [x, y, s] of mark) cv.get(x, y).step = s;
      for (let y = 0; y < cv.h; y++) for (let x = 0; x < cv.w; x++) if (inR(x, y) && cv.get(x, y).step == null) {
        let e = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = cv.get(x + dx, y + dy); if (q && q.step >= 2) e = 1; }
        if (e) cv.get(x, y).step = 1;
      }
      // glints walking round the rim
      const gi = [0, 3, 6, 9].map(i => (i + f * 2) % R.length);
      for (const i of gi.slice(0, 2)) { const p = V.mul(pts[i], 0.92); cv.dot(p, 'rift', 4, { noOutline: 1 }); }
      // hair-thin black threads hanging from the bottom
      for (const [x0, len, ph] of [[-2, 14, 0], [1, 18, 1], [3, 11, 2]]) {
        let p = [x0, 5];
        for (let i = 0; i < len; i++) { const sw = Math.round(Math.sin((i + f * 2 + ph * 3) * 0.55) * 1.2); const q = [x0 + sw, 6 + i]; cv.dot(q, 'thread', i % 6 === 3 ? 2 : 0, { noOutline: 1 }); p = q; }
      }
    });
  }
  return sprite(frames, 30, 48, 15, 17, 6, { selective: false });
}

// ---------------- arrow with a thread trailing ----------------
function arrow() {
  return sprite([cv => {
    const N = [-9, 0]; arrowAt(cv, N, [1, 0], 17);
    for (let i = 1; i < 14; i++) cv.dot([N[0] - i, Math.round(Math.sin(i * 0.7) * 0.9)], 'thread', i % 5 === 2 ? 2 : 0, { noOutline: 1 });
  }], 32, 7, 22, 3, 1);
}
// ---------------- embers: rising spark that fades ----------------
function ember() {
  return sprite([
    cv => { cv.dot([0, 0], 'ember', 5, { noOutline: 1 }); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) cv.dot([x, y], 'ember', 3, { noOutline: 1 }); },
    cv => { cv.dot([0, 0], 'ember', 4, { noOutline: 1 }); cv.dot([1, 0], 'ember', 2, { noOutline: 1 }); cv.dot([0, 1], 'ember', 2, { noOutline: 1 }); },
    cv => { cv.dot([0, 0], 'ember', 2, { noOutline: 1 }); },
  ], 5, 5, 2, 2, 6);
}
// ---------------- knot: the black knot at the wrist, burning ----------------
function knot() {
  const fr = [];
  // tangle of black thread (a 5x5 cluster with a loose end), an ember rim that eats round it
  const T = [[-1, -2], [0, -2], [-2, -1], [-1, -1], [0, -1], [1, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2], [2, -2], [3, -3]];
  const ring = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; ring.push([Math.round(Math.cos(a) * 3), Math.round(Math.sin(a) * 3)]); }
  for (let f = 0; f < 3; f++) fr.push(cv => {
    const n = [5, 9, 16][f];
    for (let i = 0; i < n; i++) { const [x, y] = ring[(i * 3 + f * 5) % 16]; cv.dot([x, y], 'ember', Math.min(4, 1 + f + (i % 3 === 0 ? 1 : 0)), { noOutline: 1 }); }
    T.forEach(([x, y], i) => cv.dot([x, y], 'thread', (i === 4 || i === 12) && f ? 2 : 0, { noOutline: 1 }));
    // the burning point on the knot itself
    for (const [x, y] of [[[1, -1]], [[1, -1], [1, 0]], [[1, -1], [1, 0], [0, -1], [-1, 0]]][f]) cv.dot([x, y], 'ember', f === 2 ? 5 : 4, { noOutline: 1 });
  });
  return sprite(fr, 9, 9, 4, 4, 10);
}
// ---------------- blade glow: ember at the sword tip ----------------
function bladeGlow() {
  const fr = [];
  for (let f = 0; f < 3; f++) fr.push(cv => {
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
      const r = Math.hypot(x * 0.9, y) + (hsh(x + 5, y + 5, f) - 0.5) * 1.1;
      const s = r < 1.0 ? 5 : r < 1.9 ? 4 : r < 2.8 ? 3 : r < 3.6 ? 2 : r < 4.2 && hsh(x, y, f + 7) > 0.55 ? 1 : -1;
      if (s >= 0) cv.dot([x, y], 'ember', s, { noOutline: 1 });
    }
  });
  return sprite(fr, 9, 9, 4, 4, 8);
}

// ---------------- tiles ----------------
// periodic value noise (period P in cells)
function pnoise(x, y, cell, P, seed) {
  const gx = x / cell, gy = y / cell, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
  const v = (i, j) => hsh(((i % P) + P) % P, ((j % P) + P) % P, seed);
  const s = t => t * t * (3 - 2 * t);
  const a = v(x0, y0), b = v(x0 + 1, y0), c = v(x0, y0 + 1), d = v(x0 + 1, y0 + 1);
  return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy);
}
function litField(w, h, Hf, mat, lo, hi, opt = {}) {
  // height field -> normals -> light -> ramp steps lo..hi
  const rows = [];
  for (let y = 0; y < h; y++) { let r = ''; for (let x = 0; x < w; x++) {
    const hx = Hf((x + 1) % w, y) - Hf((x - 1 + w) % w, y), hy = (opt.wrapY ? Hf(x, (y + 1) % h) - Hf(x, (y - 1 + h) % h) : Hf(x, Math.min(h - 1, y + 1)) - Hf(x, Math.max(0, y - 1)));
    const n = V.nrm([-hx * 2.2, -hy * 2.2]); const nz = 1 / Math.sqrt(1 + (hx * 2.2) ** 2 + (hy * 2.2) ** 2);
    const I = (-hx * 2.2 * -0.62 + -hy * 2.2 * -0.68) * nz + 0.5 * nz; // dot with light
    let v = (I + 0.2) / 1.2 + (opt.bias ? opt.bias(x, y) : 0);
    // ordered threshold keeps clusters: step boundaries by value only
    const N = hi - lo + 1; let s = lo + Math.max(0, Math.min(N - 1, Math.floor(v * N)));
    if (opt.cav && opt.cav(x, y)) s = Math.max(0, s - 1);
    r += CH[mat][s];
  } rows.push(r); }
  return rows;
}
function caveBack() {
  const W = 32, H = 32;
  // blocky broken rock: big lumps (8 px cells) with chipped faces (4 px), a few dark fissures
  const Hf = (x, y) => {
    const big = pnoise(x, y, 8, 4, 11), mid = pnoise(x, y, 4, 8, 12), fine = pnoise(x, y, 2, 16, 13);
    let h = big * 0.62 + mid * 0.28 + fine * 0.1;
    h = Math.round(h * 7) / 7 * 0.7 + h * 0.3; // terraces -> flat faces with edges
    return h;
  };
  const fis = (x, y) => { const v = pnoise(x, y, 8, 4, 31); return Math.abs(v - 0.5) < 0.035; };
  return { w: W, h: H, ax: 0, ay: 0, f: [litField(W, H, Hf, 'rock', 0, 4, { wrapY: true, cav: (x, y) => fis(x, y) || Hf(x, y) < 0.3 })], fps: 1 };
}
function caveFloor() {
  const W = 32, H = 16;
  const top = x => Math.round(1 + pnoise(x, 0, 8, 4, 21) * 2.2);
  const Hf = (x, y) => pnoise(x, y, 4, 8, 22) * 0.55 + pnoise(x, y, 2, 16, 23) * 0.25 + (y < 6 ? (6 - y) * 0.02 : 0);
  const rows = litField(W, H, Hf, 'ground', 0, 3, { bias: (x, y) => -y * 0.035 });
  // carve the top edge, add a lit lip and pebbles
  const out = rows.map((r, y) => r.split('').map((c, x) => {
    const t = top(x);
    if (y < t) return '.';
    if (y === t) return CH.ground[4 - (hsh(x, 1, 3) > 0.7 ? 1 : 0)];
    if (y === t + 1) return CH.ground[3];
    return c;
  }).join(''));
  // pebbles: 2x1 lit tops with a dark underside
  const peb = [[5, 7], [13, 10], [22, 6], [27, 12], [9, 13], [18, 8]];
  const g = out.map(r => r.split(''));
  for (const [x, y] of peb) { g[y][x] = CH.ground[3]; g[y][(x + 1) % W] = CH.ground[2]; g[y + 1][x] = CH.ground[0]; g[y + 1][(x + 1) % W] = CH.ground[0]; }
  return { w: W, h: H, ax: 0, ay: 0, f: [g.map(r => r.join(''))], fps: 1 };
}
function mineCart() {
  return sprite([cv => {
    // wheels
    for (const x of [-7.5, 7.5]) { cv.ell([x, -3.2], 3.2, 3.2, 'iron', {}); cv.ell([x, -3.2], 1.0, 1.0, 'iron', { step: 0 }); }
    // body: a tapering box of planks with iron bands
    cv.poly([[-14, -18], [14, -18], [12, -5], [-12, -5]], 'wood', { form: 'bevel', bevel: 2, pat: c => (Math.floor(c.ly + 20) % 4 === 0 ? -1 : 0) });
    for (const x of [-9, 0, 9]) cv.poly([[x - 1.1, -18], [x + 1.1, -18], [x + 0.9 * (x ? 0.9 : 1), -5], [x - 0.9, -5]], 'iron', { form: 'flat', lift: 0 });
    cv.cap([-14.5, -18.2], [14.5, -18.2], 1.0, 1.0, 'iron', {});
    // ore heap
    cv.poly([[-11, -18], [-6, -21], [-1, -20.5], [4, -22.5], [10, -19.5], [11, -18]], 'rock', { form: 'round', lift: 1 });
  }], 34, 26, 17, 25, 1);
}
function torchWall() {
  const fr = [];
  for (let f = 0; f < 3; f++) fr.push(cv => {
    cv.cap([0, 0], [0, -4], 1.3, 1.1, 'iron', {}); // bracket ring + plate
    cv.poly([[-2, 2], [2, 2], [2, 5], [-2, 5]], 'iron', {});
    cv.cap([0, 5], [0, -9], 0.9, 1.0, 'wood', {});
    cv.cap([0, -9.5], [0, -12], 1.5, 1.5, 'apron', { lift: -1 });
    flame(cv, [0, -12.8], 7.5, [0, 1, 3][f], 2.6);
  });
  const s = sprite(fr, 12, 30, 6, 23, 8); s.flame = [[6, 7], [6, 7], [6, 7]]; return s;
}

// 횃불을 뽑은 뒤의 빈 쇠고리(2장 끝): 같은 판 · 같은 발 자리 · 고리 위에 그을음 자국
function torchWallEmpty() {
  const s = sprite([cv => {
    cv.poly([[-2, 2], [2, 2], [2, 5], [-2, 5]], 'iron', {});
    cv.cap([0, 3.4], [0, -1.2], 0.6, 0.6, 'iron', {}); // 고리를 받치는 쇠
    cv.ell([0, -2.6], 2.1, 1.0, 'iron', { lift: 1 }); cv.ell([0, -2.6], 1.0, 0.45, 'black', {}); // 빈 고리(속이 비었다)
    cv.ell([0, -7], 1.4, 2.6, 'hairU', { step: 0, noOutline: 1 }); cv.ell([0.4, -11], 0.9, 2.0, 'hairU', { step: 1, noOutline: 1 }); // 바위에 남은 그을음
  }], 12, 30, 6, 23, 1); return s;
}
function buildFx() {
  return { rift: rift(), arrow: arrow(), ember: ember(), knot: knot(), blade_glow: bladeGlow(), cave_back: caveBack(), cave_floor: caveFloor(), mine_cart: mineCart(), torch_wall: torchWall(), torch_wall_empty: torchWallEmpty() };
}
module.exports = { buildFx };
