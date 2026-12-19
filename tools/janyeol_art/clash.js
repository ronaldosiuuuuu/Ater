'use strict';
// clash(ART 3차 10 · 주인 요청 「화혼제를 들고 울란이 절망과 맞서는걸 진짜 길항하는 느낌」 · 「균열 시점에서 보이는 울란 · 잔열의 투사」)
// 계획(pixelcore): 큰 판은 겹 셋(뒤 바위 · 인물 · 앞 균열/실). 빛은 둘: 화혼제 불(따뜻 · 가장 세다) · 균열(보라 · 테만). 인물만 윤곽을 얻는다.
// 불(pixelfx): 흰 심은 가장 뜨거운 몇 칸 · 노랑 → 주황 → 검붉은 끝으로 단계를 끊는다 · 번진 테는 그리지 않는다 · 불혀는 뒤(울란 쪽)로 눕는다.
//   cu_clash(320×180 · fn push · hold · drag · recover): 날이 균열의 입술을 파고드는 근접 — 오른쪽 균열 · 가운데 불붙은 날 · 왼쪽 힘쓰는 울란 얼굴 · 팔을 감은 실
//   cu_hero(320×180 · fn a · b · step): 균열 안에서 내다본 울란 — 아래에서 올려다본 큰 실루엣 · 불붙은 화혼제 · 잃은 귀(붕대) · 늘어진 팔 · 감은 무릎 · 앞의 찢긴 테와 실
//   clash_ulan(월드 · fn push · hold · drag · recover) · rift_clash(72×150 · 같은 fn · hit = 맞닿는 자리) · fx_clash_lo/mid/hi(48×48 · 가운데 = 맞닿는 자리) · fx_thread_snap
const A = require('./art320');
const { W, H, P, matOf, bump, stamp, line, hsh, render, soften, eye, rockWall, panel, CH, RAMPS } = A;
const B = require('./busts');
const { riftFrame } = require('./rift');
const rot = (C, a) => p => { const c = Math.cos(a), s = Math.sin(a); return [C[0] + p[0] * c - p[1] * s, C[1] + p[0] * s + p[1] * c]; };
const REVC = A.REV;
const mOf = (g, x, y) => { const r = matOf(g, x, y); return r ? r[0] : null; };
// 불혀 하나: 뿌리 b에서 방향 d로 길이 L · 폭 w · 장마다 흔들림 ph. 끝으로 갈수록 가늘고 어둡다(흰 심 → 노랑 → 주황 → 검붉은 끝)
function tongue(g, b, d, L, w, ph, core) {
  const n = Math.max(2, Math.round(L)), nx = -d[1], ny = d[0];
  for (let i = 0; i < n; i++) { const t = i / n, wig = Math.sin(t * 4.2 + ph) * 1.3 * t, cx = b[0] + d[0] * i + nx * wig, cy = b[1] + d[1] * i + ny * wig, ww = Math.max(0.5, w * (1 - t * 0.85));
    for (let k = -Math.ceil(ww); k <= Math.ceil(ww); k++) { if (Math.abs(k) > ww) continue; const e = Math.abs(k) / (ww + 0.01);
      const s = t < 0.2 ? (core && e < 0.4 ? 7 : 6) : t < 0.45 ? (e < 0.5 ? 6 : 5) : t < 0.72 ? (e < 0.5 ? 5 : 4) : t < 0.9 ? 3 : 2;
      P(g, cx + nx * k, cy + ny * k, 'fire', s); } }
}
// 불티 · 재: 점 하나(꼬리 한 칸)
const spark = (g, x, y, dx, dy, s) => { P(g, x, y, 'fire', s); P(g, x - dx, y - dy, 'fire', Math.max(2, s - 2)); };
// 불붙은 날(근접 판): 쇠 칸을 열로 다시 칠한다 — 가운데 등날은 흰 심, 면은 노랑 · 가장자리는 주황, 맞닿는 끝일수록 뜨겁다
function heatBlade(g, a, b, half, k) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (mOf(g, x, y) !== 'steel') continue;
    const px = x + 0.5 - a[0], py = y + 0.5 - a[1], t = (px * d[0] + py * d[1]) / L, e = Math.abs(px * -d[1] + py * d[0]) / half;
    if (t < -0.02 || t > 1.08 || e > 1.25) continue; const heat = Math.min(1, 0.55 + t * 0.6) * k, ridge = e < 0.22;
    let s = ridge ? (heat > 0.75 ? 7 : 6) : e < 0.7 ? (heat > 0.8 ? 6 : 5) : 4; if (e > 0.88) s = 3; if (!ridge && ((x + y) & 1) && e > 0.55 && e < 0.7) s--;
    P(g, x, y, 'fire', s); }
}
// 근접 판의 균열(찢긴 틈): 가운데 줄 mid(y) · 반폭 hw(y). 안은 보랏빛이 깊이 겹친 결(가운데가 가장 밝다) · 테는 가장 밝은 보라 · 밖은 검은 이빨 입술 · 그 밖은 보랏빛이 바위에 번진다.
function tearCU(g, mid, hw, f, seed, x0, x1) {
  for (let y = 0; y < H; y++) { const m = mid(y), w = hw(y); if (w <= 0.3) continue;
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, x1); x++) { const side = x + 0.5 < m ? 0 : 1, ww = w * (0.8 + 0.4 * ((a => { const i = Math.floor(a), t = a - i, q = t * t * (3 - 2 * t); return hsh(i, side, seed) * (1 - q) + hsh(i + 1, side, seed) * q; })(y / 14))), u = Math.abs(x + 0.5 - m) / ww;
      const per = 5 + Math.floor(hsh(y >> 3, side, seed + 1) * 5), tt = ((y + side * 3) % per) / per, tooth = (tt < 0.65 ? tt / 0.65 : (1 - tt) / 0.35) * (0.25 + 0.3 * hsh(y >> 2, side, seed + 2)), lip = 1.12 + tooth;
      if (u > lip + 0.5) continue;
      if (u > lip) { const q = matOf(g, x, y); if (q && q[0] === 'rock' && ((x + y) & 1)) P(g, x, y, 'rift', u < lip + 0.22 ? 1 : 0); continue; }
      if (u > 1.0) { P(g, x, y, u > lip - 0.08 ? 'thread' : 'black', u > lip - 0.08 ? 1 : 0); continue; }
      if (u > 0.84) { P(g, x, y, 'rift', u > 0.93 ? 3 : 4); continue; }
      const gr = Math.sin((x - m) * 0.9 + y * 0.45 + f * 0.8), streak = gr > 0.985 && hsh(x >> 2, y >> 2, seed + f) > 0.5;
      P(g, x, y, 'rift', streak ? 2 : u < 0.3 ? (((x + y) & 1) ? 1 : 0) : u < 0.7 ? 0 : ((x + y) & 1) ? 1 : 2); } }
}
// 균열 그림을 판에 붙인다(빈칸 · 연한 번짐 칸은 건너뛰거나 겹친다)
const RIFTA = new Set(RAMPS.riftA.map((_, i) => CH.riftA[i]));
function pasteRift(g, R, x0, y0, flip) { R.forEach((r, y) => [...r].forEach((c, x) => { if (c === '.') return; const X = flip ? x0 + r.length - 1 - x : x0 + x, Y = y0 + y; if (Y < 0 || Y >= H || X < 0 || X >= W) return;
  if (RIFTA.has(c)) { const q = matOf(g, X, Y); if (q && q[0] === 'rock') P(g, X, Y, 'rock', q[1] + 1); return; } g[Y][X] = c; })); }
// 실: 점들을 따라 두 칸 굵기 · 검보라 몸 · 가끔 보랏빛 마디 · 아래에 그림자 한 줄(인물 위를 지날 때 깊이)
function thread(g, pts, sag, seed, glow) {
  const seg = []; for (let k = 0; k < pts.length - 1; k++) seg.push([pts[k], pts[k + 1]]);
  seg.forEach(([a, b], si) => line(g, a, b, (x, y, t) => { const yy = y + Math.sin(t * Math.PI) * sag;
    const under = matOf(g, x, yy + 2); if (under && under[0] !== 'rock' && under[0] !== 'thread' && under[0] !== 'rift') P(g, x, yy + 2, under[0], under[1] - 1);
    P(g, x, yy, 'thread', 0); P(g, x, yy + 1, 'thread', 1); if (hsh(Math.round(x) >> 2, si, seed) > (glow ? 0.55 : 0.8)) P(g, x, yy, 'rift', glow ? 3 : 2); }));
}
// 맞닿는 자리의 번쩍임: 흰 원판 r · 둘레 노랑 · 주황 테 · 날카로운 빛살 n개(장마다 돈다)
function flare(g, c, r, n, ph, hot) {
  for (let y = -r - 3; y <= r + 3; y++) for (let x = -r - 3; x <= r + 3; x++) { const d = Math.hypot(x, y); if (d > r + 2.5) continue; P(g, c[0] + x, c[1] + y, d < r * 0.55 ? 'white' : 'fire', d < r * 0.55 ? 0 : d < r ? 7 : d < r + 1.3 ? 6 : 5); }
  for (let i = 0; i < n; i++) { const a = ph + i * Math.PI * 2 / n + (hsh(i, 1, 9) - 0.5) * 0.5, L = r + 4 + hsh(i, 2, 9 + n) * r * (hot ? 2.2 : 1.4);
    for (let s = r; s < L; s++) { const t = (s - r) / (L - r); P(g, c[0] + Math.cos(a) * s, c[1] + Math.sin(a) * s, 'fire', t < 0.3 ? 7 : t < 0.7 ? 6 : 4); } }
}

// ================================================================ cu_clash
// 왼쪽: 울란(3/4 · 오른쪽을 본다) · 남은 오른팔이 자루를 쥐고 · 날이 오른쪽 위로 뻗어 균열 입술에 박힌다. 빛은 날에서(아래 오른쪽 · 따뜻) · 균열 테(오른쪽 · 보라).
const CLASH = {
  push: { lean: 5, a: 0.1, cx: 246, cy: 90, open: 0.9, rec: 0.35, fl: 1.25, fr: 7, thr: 1, mouth: 'roar', lid: 0.35 },
  hold: { lean: 0, a: 0.05, cx: 238, cy: 94, open: 1.1, rec: 0, fl: 1.0, fr: 5, thr: 3, mouth: 'grit', lid: 0.45 },
  drag: { lean: -6, a: -0.06, cx: 228, cy: 99, open: 1.5, rec: 0, fl: 0.7, fr: 3, thr: 6, mouth: 'grim', lid: 0.6 },
  recover: { lean: 2, a: 0.07, cx: 236, cy: 95, open: 1.2, rec: 0.1, fl: 1.1, fr: 6, thr: 2, mouth: 'grit', lid: 0.4, snap: 1 },
};
function clash(mode, fi) {
  const o = CLASH[mode], K = 1.3, C = [104 + o.lean, 80 + Math.abs(o.lean) * 0.2], M0 = rot(C, o.a), M = p => M0([p[0] * K, p[1] * K]), SK = 'skin';
  const hand = [180 + o.lean * 0.5, 150], tipC = [o.cx, o.cy], L0 = Math.hypot(tipC[0] - hand[0], tipC[1] - hand[1]), d = [(tipC[0] - hand[0]) / L0, (tipC[1] - hand[1]) / L0], nrm = [-d[1], d[0]];
  const guard = [hand[0] + d[0] * 10, hand[1] + d[1] * 10], tipF = [hand[0] + d[0] * (L0 + 18), hand[1] + d[1] * (L0 + 18)];
  const g = render({ L: [0.5, 0.25, 0.62], amb: -0.36, lamps: [{ x: 214, y: 120, r: 250, s: 2.4, p: 1.0 }, { x: 300, y: 70, r: 200, s: 0.6, p: 1.4 }], wallK: 0.3,
    wall: cv => rockWall(cv, 71, 20, 15),
    fig: cv => {
      // 몸: 망토 어깨 덩이(등 쪽은 화면 밖으로) · 누빔 가슴 · 등 견갑 두 장 · 높은 깃
      cv.poly([[-6, 182], [-6, 150], [30, 138], [70, 132], [104, 136], [134, 144], [156, 162], [164, 182]], 'cloak', { form: 'bevel', bevel: 16, amb: 0.08, k: 1.4 });
      cv.poly([[98, 150], [138, 150], [150, 182], [100, 182]], 'gamb', { form: 'bevel', bevel: 6, amb: 0.1, k: 1.35 });
      cv.poly([[-6, 140], [22, 132], [48, 138], [44, 154], [-6, 160]], 'steel', { form: 'bevel', bevel: 4, amb: 0.0, k: 1.45 });
      cv.poly([[-6, 156], [18, 150], [40, 156], [36, 168], [-6, 172]], 'steel', { form: 'bevel', bevel: 4, amb: -0.05, k: 1.45 });
      cv.cap([C[0] - 2, 118], [C[0] + 4, 146], 16, 17, SK, { amb: -0.1, k: 1.5 }); // 목
      cv.poly([[C[0] - 30, 146], [C[0] - 18, 128], [C[0] + 2, 142], [C[0] + 22, 128], [C[0] + 32, 140], [C[0] + 20, 156], [C[0] - 18, 158]], 'cloak', { form: 'round', amb: 0.3, k: 1.3 });
      // 팔: 어깨 → 팔꿈치(아래로 굽힘) → 가죽 팔목 보호대 → 주먹
      cv.cap([138, 150], [160, 174], 16, 14, 'gamb', { amb: 0.18, k: 1.4 }); cv.cap([160, 174], [hand[0] - d[0] * 8, hand[1] - d[1] * 8 + 4], 12, 10, 'leath', { amb: 0.22, k: 1.4 });
      // 자루 · 코등이 · 날
      cv.cap([hand[0] - d[0] * 18, hand[1] - d[1] * 18], guard, 4, 3.8, 'grip', { amb: 0.2 });
      cv.ell([hand[0] - d[0] * 20, hand[1] - d[1] * 20], 5, 5, 'iron', { amb: 0.2 });
      cv.cap([guard[0] - nrm[0] * 15, guard[1] - nrm[1] * 15], [guard[0] + nrm[0] * 15, guard[1] + nrm[1] * 15], 3.2, 3.2, 'iron', { amb: 0.24 });
      const bw = 8.5; cv.poly([[guard[0] + nrm[0] * bw, guard[1] + nrm[1] * bw], [tipF[0] + nrm[0] * (bw - 1.5), tipF[1] + nrm[1] * (bw - 1.5)], [tipF[0] - nrm[0] * (bw - 1.5), tipF[1] - nrm[1] * (bw - 1.5)], [guard[0] - nrm[0] * bw, guard[1] - nrm[1] * bw]], 'steel', { form: 'bevel', bevel: 3, amb: 0.3 });
      cv.ell(hand, 10, 9, SK, { amb: 0.3, k: 1.3 });
      for (let i = 0; i < 4; i++) { const t = -5 + i * 3.6, p = [hand[0] + d[0] * t - nrm[0] * 7, hand[1] + d[1] * t - nrm[1] * 7]; cv.cap([p[0] + nrm[0] * 7, p[1] + nrm[1] * 7], p, 2.7, 2.4, SK, { amb: 0.3 }); }
      cv.cap([hand[0] + nrm[0] * 6 - d[0] * 2, hand[1] + nrm[1] * 6 - d[1] * 2], [hand[0] + d[0] * 6 + nrm[0] * 3, hand[1] + d[1] * 6 + nrm[1] * 3], 3.1, 2.7, SK, { amb: 0.3 });
      // 머리(3/4 · 오른쪽 · K배)
      cv.xf = M; cv.xa = o.a;
      const jaw = cv.poly([[-24, 0], [-22, 16], [-13, 30], [1, 38], [15, 36], [25, 24], [29, 8], [28, -6]], SK, { form: 'round', amb: 0.3, k: 1.3, tilt: [0.2, -0.15] });
      const Hd = [cv.ell([0, -6], 27 * K, 31 * K, SK, { amb: 0.3, k: 1.3, noLine: 1 }), jaw,
        cv.poly([[16, 0], [23, 12], [21, 15], [15, 15]], SK, { form: 'bevel', bevel: 4, amb: 0.3, k: 1.3, noLine: 1 })];
      cv.ell([-21, 4], 5 * K, 8.5 * K, SK, { amb: 0.1, k: 1.35 });
      B.paintHair(cv, Hd.slice(0, 1), (x, y) => { const c = Math.cos(-o.a), s = Math.sin(-o.a), u = ((x - C[0]) * c - (y - C[1]) * s) / K, v = ((x - C[0]) * s + (y - C[1]) * c) / K; return v < -21 + Math.max(0, -u) * 0.12 || (u < -16 && v < 6); }, 'hairU', 0);
      for (const [b, t, w] of [[[-4, -34], [-22, -30], 9], [[4, -36], [-6, -42], 9], [[10, -34], [22, -36], 8], [[16, -28], [27, -20], 7], [[-14, -28], [-27, -14], 8], [[-20, -18], [-28, -2], 6]]) {
        const dx = t[0] - b[0], dy = t[1] - b[1], Ln = Math.hypot(dx, dy), nx = -dy / Ln * w / 2, ny = dx / Ln * w / 2; cv.poly([[b[0] + nx, b[1] + ny], [b[0] + dx * 0.5 + nx * 0.8, b[1] + dy * 0.5 + ny * 0.8], t, [b[0] + dx * 0.5 - nx * 0.8, b[1] + dy * 0.5 - ny * 0.8], [b[0] - nx, b[1] - ny]], 'hairU', { form: 'round', amb: 0.3, k: 1.4 }); }
      cv.xf = null; cv.xa = 0;
    } });
  soften(g, [SK, 'cloak', 'gamb', 'hairU', 'leath']);
  const m = p => M(p).map(Math.round), onFace = (x, y) => { const q = [x - C[0], y - C[1]]; return Math.hypot(q[0] / 42, (q[1] + 2) / 54) < 1; };
  // 머리칼 결
  for (let y = 0; y < H; y++) for (let x = 40; x < 180; x++) { const r = matOf(g, x, y); if (r && r[0] === 'hairU' && hsh(x >> 1, y, 52) > 0.78) P(g, x, y, 'hairU', r[1] + (hsh(x, y, 53) > 0.5 ? 1 : -1)); }
  // 얼굴: 짙은 눈썹이 안으로 몰려 내려온다 · 미간 주름 · 좁힌 눈 · 흉터 · 수염 · 이를 악문 입 · 땀
  for (const [p0, p1] of [[[-16, -14], [2, -9]], [[12, -10], [26, -14]]]) line(g, m(p0), m(p1), (x, y, t) => { for (let k = 0; k < 5 - (t < 0.12 || t > 0.9 ? 2 : 0); k++) P(g, x, y + k, 'hairU', k ? 0 : 1); });
  for (const [u, v] of [[5, -16], [5, -14], [5.6, -12], [8, -16], [8, -14]]) { const q = m([u, v]); bump(g, q[0], q[1], -1, [SK]); bump(g, q[0], q[1] + 1, -1, [SK]); }
  eye(g, ...m([-5, -2]), { w: 18, h: 9, ang: o.a, look: [0.75, 0], iris: 'eyeU', lid: o.lid, sk: SK, scl: ['ashc', 2] });
  eye(g, ...m([19, -3]), { w: 12, h: 7, ang: o.a, look: [0.8, 0], iris: 'eyeU', lid: o.lid, sk: SK, scl: ['ashc', 2] });
  for (let i = 0; i < 9; i++) { const q = m([-5 + i * 1.3, 5 + (i > 4 ? 0.8 : 0)]); bump(g, q[0], q[1], -1, [SK]); } // 눈 밑 그늘
  line(g, m([-17, -20]), m([-1, 14]), (x, y, t) => { if (t > 0.33 && t < 0.5) return; if (mOf(g, x, y) === SK) { P(g, x, y, 'scar', 0); bump(g, x, y + 1, -2, [SK]); } }); // 흉터(눈썹에서 눈을 건너 뺨으로 · 비스듬히)
  for (let i = 0; i < 12; i++) { const q = m([11 + i * 0.4, 17 + i * 0.9]); bump(g, q[0], q[1], -1, [SK]); } // 팔자 주름
  for (let i = 0; i < 12; i++) { const q = m([-19 + i * 0.25, 16 + i * 1.6]); bump(g, q[0], q[1], -1, [SK]); } // 턱의 힘줄
  for (let y = 0; y < H; y++) for (let x = 40; x < 180; x++) { if (mOf(g, x, y) !== SK) continue; const q = [x - C[0], y - C[1]], c = Math.cos(-o.a), s = Math.sin(-o.a), u = (q[0] * c - q[1] * s) / K, v = (q[0] * s + q[1] * c) / K;
    if ((v > 21 || (v > 17.5 && u > 5 && u < 24)) && v < 42) { const r = matOf(g, x, y); if (hsh(x >> 1, y >> 1, 77) > 0.5 || (v > 30 && hsh(x >> 1, y, 76) > 0.35)) P(g, x, y, 'hairU', r[1] >= 3 ? 3 : r[1] >= 2 ? 2 : 1); else if ((x + y) & 1) P(g, x, y, SK, r[1] - 1); } } // 수염(덩이로 · 사이는 살이 한 단계 어둡다)
  { const q = m([13, 27]);
    if (o.mouth === 'roar') stamp(g, q[0] - 11, q[1] - 6, ['   kkkkkkkkkkkkkkk ', ' kkktttttttttttkkk  ', 'kkkkkkkkkkkkkkkkkkk ', 'kkkkkRRRRRRRRkkkkk  ', 'kkkkRRRRRRRRRRkkk   ', ' kkkkkkkkkkkkkkk    ', '   kkttttttttkk     ', '     kkkkkkkk       '], { k: ['k', 0], t: ['str', 0], R: ['redeye', 0] });
    else if (o.mouth === 'grim') stamp(g, q[0] - 10, q[1] - 3, ['kk  kkkkkkkkkk      ', ' kkkttktttkttkkk    ', '  kktttkttttktkkk   ', '   kkkkkkkkkkkkk    ', '    sssssssssss     '], { k: ['k', 0], t: ['str', 0], s: [SK, 1] });
    else stamp(g, q[0] - 10, q[1] - 3, ['  kkkkkkkkkkkkkk   ', 'kkkttktttkttkttkk  ', ' kkttkttkttktttk   ', '  kkkkkkkkkkkkkk   ', '    sssssssssss    '], { k: ['k', 0], t: ['str', 0], s: [SK, 1] }); }
  for (const [u, v] of [[-10, -19], [22, -17]]) { const q = m([u, v]); if (mOf(g, q[0], q[1]) !== SK) continue; P(g, q[0], q[1], 'tblue', 3); P(g, q[0], q[1] + 1, 'tblue', 2); } // 땀
  // 옷 주름 · 견갑 못 · 보호대 끈 · 주먹 마디
  for (const [x, y, h] of [[60, 150, 12], [92, 160, 14], [128, 160, 10]]) for (let k = 0; k <= h; k++) bump(g, Math.round(x + k * 0.3), y + k, -1, ['cloak', 'gamb']);
  for (const [x, y] of [[10, 140], [30, 138], [8, 160], [26, 158]]) { P(g, x, y, 'iron', 3); P(g, x + 1, y + 1, 'iron', 0); }
  for (let i = 0; i < 3; i++) { const t = 0.35 + i * 0.22, x = 160 + (hand[0] - d[0] * 8 - 160) * t, y = 174 + (hand[1] - d[1] * 8 + 4 - 174) * t; for (let k = -9; k <= 9; k++) bump(g, Math.round(x + k * 0.35), Math.round(y + k * 0.25 - Math.abs(k) * 0.3), -1, ['leath']); }
  for (let i = 0; i < 3; i++) { const t = -3 + i * 3.6; line(g, [hand[0] + d[0] * t - nrm[0] * 8, hand[1] + d[1] * t - nrm[1] * 8], [hand[0] + d[0] * t + nrm[0] * 2, hand[1] + d[1] * t + nrm[1] * 2], (x, y) => bump(g, x, y, -1, [SK])); }
  heatBlade(g, guard, tipF, 8.5, o.fl);
  // 균열: 번개처럼 꺾인 가운데 줄 · 맞닿는 높이에서 가장 넓다 · drag/hold면 입술이 날 쪽으로 부푼다
  { const sm = (y, sd) => { const a = Math.floor(y / 16), t = y / 16 - a, u = t * t * (3 - 2 * t); return hsh(a, sd, 17) * (1 - u) + hsh(a + 1, sd, 17) * u; };
    const hw0 = 24 * o.open * (1 - 0.3 * o.rec), bul = mode === 'drag' ? 10 : mode === 'hold' ? 4 : 0, gs = y => Math.exp(-(((y - o.cy) / 30) ** 2));
    const mid = y => o.cx + hw0 * 0.95 + (sm(y, 1) - 0.5) * 16 + Math.sin(y * 0.04 + fi * 0.3) * 3 - bul * gs(y), hw = y => hw0 * (0.3 + 0.7 * Math.exp(-(((y - o.cy) / 75) ** 2))) * (0.85 + 0.3 * sm(y + 40, 2)) + bul * gs(y);
    tearCU(g, mid, hw, fi, 13, 150, W); }
  // 날이 입술을 파고든 자리: 입술이 타 들어간다(push · recover) / 보랏빛이 짙어진다(hold · drag)
  for (let y = -18; y <= 18; y++) for (let x = -8; x <= 12; x++) { const X = o.cx + x, Y = o.cy + y, mm = mOf(g, X, Y); if (mm !== 'rift' && mm !== 'thread' && mm !== 'black') continue; const e = Math.hypot(x / 12, y / 18); if (e > 1) continue;
    if (mode === 'push' || mode === 'recover') P(g, X, Y, e < 0.45 ? 'fire' : 'ember', e < 0.45 ? 6 : e < 0.75 ? 4 : 2); else if (e < 0.7) P(g, X, Y, 'rift', 4); }
  // 불혀: 날 윗날에서 뒤(왼쪽 위)로 눕는다 — 누를수록 길다
  for (let t = 0.12; t < 1.04; t += 0.04) { const b = [guard[0] + (tipC[0] - guard[0]) * t + nrm[0] * -8, guard[1] + (tipC[1] - guard[1]) * t + nrm[1] * -8], h = hsh(Math.round(t * 100), fi, 5);
    const dir = [-0.45 - h * 0.2, -0.9]; const dl = Math.hypot(dir[0], dir[1]); tongue(g, b, [dir[0] / dl, dir[1] / dl], (7 + h * 13) * o.fl * (0.5 + t * 0.8), 2.4 + o.fl, fi * 1.7 + t * 9, t > 0.7); }
  // 실: 균열에서 나와 팔 · 어깨 · 가슴을 감고 당긴다(얼굴은 지나지 않는다)
  const TH = [[[o.cx + 8, o.cy + 30], [196, 160], [160, 172], [130, 182]], [[o.cx + 6, o.cy - 30], [190, 128], [150, 150], [118, 160]], [[o.cx + 10, o.cy + 50], [200, 182]],
    [[o.cx + 12, o.cy - 48], [196, 112], [166, 138], [150, 182]], [[o.cx + 8, o.cy + 10], [210, 150], [176, 166], [140, 176]], [[o.cx + 14, o.cy - 8], [214, 136], [184, 146], [166, 160]]];
  TH.slice(0, o.thr).forEach((pts, i) => { if (pts.some(p => onFace(p[0], p[1]))) return; thread(g, pts, mode === 'drag' ? 0.5 : 3, 30 + i, mode === 'drag'); });
  if (o.snap) for (const [x, y] of [[206, 118], [210, 122]]) { line(g, [x, y], [x - 9, y - 7 - (x & 3)], (X, Y) => { P(g, X, Y, 'thread', 1); P(g, X, Y + 1, 'thread', 0); }); P(g, x - 9, y - 8, 'rift', 4); }
  // 맞닿는 자리 번쩍임 · 갈려 튀는 불티(뒤 · 위로) · 재
  flare(g, tipC, Math.round(3 + o.fr * 1.0), o.fr + 3, fi * 0.7, mode === 'push');
  for (let i = 0; i < 16 + o.fr * 5; i++) { const h1 = hsh(i, 1, 81 + fi), h2 = hsh(i, 2, 81 + fi), a = -Math.PI * (0.55 + h1 * 0.55), r = 10 + h2 * (40 + o.fr * 10), x = tipC[0] + Math.cos(a) * r, y = tipC[1] + Math.sin(a) * r + (r * r) * 0.004;
    if (onFace(x, y)) continue; if (i % 5 === 4) { P(g, x, y, 'ashc', 0); P(g, x + 1, y, 'ashc', 1); } else spark(g, x, y, Math.cos(a), Math.sin(a), h2 > 0.6 ? 7 : 6); }
  return g;
}

// ================================================================ cu_hero: 균열 안에서 내다본 울란(낮은 눈높이 · 정면 · 이쪽을 노려본다)
// 겹: 먼 굴(불티 빛) · 울란(무릎 위로 · 화면 높이를 채운다) · 앞 균열 테(왼쪽 · 오른쪽 · 위 모서리)와 늘어진 실. 빛: 화혼제(왼쪽 아래 · 따뜻 · 가장 세다) + 뒤의 불티 테빛(윤곽).
// 팔다리를 둥근 관 대신 모난 천 덩이로(가운데 띠 빛이 관처럼 보이지 않게): 네모 + 마디 원
function limb(cv, a, b, r0, r1, mat, o) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
  cv.poly([[a[0] + nx * r0, a[1] + ny * r0], [b[0] + nx * r1, b[1] + ny * r1], [b[0] - nx * r1, b[1] - ny * r1], [a[0] - nx * r0, a[1] - ny * r0]], mat, Object.assign({ form: 'bevel', bevel: Math.max(3, r1 * 0.6) }, o)); }
function hero(fi) {
  const step = fi === 2, sc = step ? 1.07 : 1, wv = fi === 1 ? 1 : fi === 2 ? 2 : 0, SK = 'skin';
  const S = p => [160 + (p[0] - 160) * sc, 186 + (p[1] - 186) * sc], R0 = r => r * sc, R = R0, RH = r => r * sc * 1.2;
  const hd = S([160, 40]), HK = 1.2;
  const hand = S([98, 124]), tip = S([30, 186]), L0 = Math.hypot(tip[0] - hand[0], tip[1] - hand[1]), d = [(tip[0] - hand[0]) / L0, (tip[1] - hand[1]) / L0], nrm = [-d[1], d[0]];
  const guard = [hand[0] + d[0] * R(9), hand[1] + d[1] * R(9)];
  const g = render({ L: [-0.35, 0.45, 0.55], amb: -0.5, lamps: [{ x: 40, y: 150, r: 300, s: 2.8, p: 1.1 }, { x: 160, y: 260, r: 230, s: 0.8, p: 1.3 }], wallK: 0.25,
    wall: cv => rockWall(cv, 83, 26, 20),
    fig: cv => {
      // 망토: 어깨 뒤로 넓게 펼쳐져 오른쪽(바람)으로 날린다 · 아랫단은 찢겨 들쭉날쭉
      const hem = []; for (let i = 0; i <= 14; i++) { const x = 24 + i * 20 + wv * 2, y = 186 - (i % 2 ? 10 : 0) - Math.sin(i * 1.3 + wv) * 4; hem.push(S([x, y])); }
      cv.poly([S([112, 66]), S([70, 84]), S([38, 130 + wv]), S([20, 186]), ...hem.slice(1, -1), S([306, 178 - wv * 2]), S([296, 128 - wv * 3]), S([262, 88]), S([208, 66])], 'cloak', { form: 'bevel', bevel: 22, amb: -0.12, k: 1.45 });
      // 다리(넓게 벌려 선다 · 화면 아래로 나간다) · 무릎 붕대(화면 오른쪽)
      limb(cv, S([144, 128]), S([118, 200]), R(17), R(14), 'pants', { amb: 0.05, k: 1.4 }); limb(cv, S([178, 128]), S([206, 200]), R(17), R(14), 'pants', { amb: 0.05, k: 1.4 });
      // 몸통(누빔옷) · 띠 · 가슴 끈
      cv.poly([S([120, 68]), S([200, 68]), S([194, 100]), S([186, 132]), S([134, 132]), S([126, 100])], 'gamb', { form: 'bevel', bevel: 12, amb: 0.02, k: 1.45 });
      cv.poly([S([118, 124]), S([202, 124]), S([204, 136]), S([116, 136])], 'leath', { form: 'bevel', bevel: 2, amb: 0.2 });
      cv.poly([S([182, 70]), S([192, 72]), S([136, 128]), S([126, 124])], 'leath', { form: 'bevel', bevel: 2, amb: 0.15 });
      // 견갑(화면 오른쪽 어깨 · 두 장)
      cv.poly([S([186, 64]), S([212, 62]), S([232, 76]), S([228, 92]), S([196, 88])], 'steel', { form: 'bevel', bevel: 4, amb: 0.0, k: 1.45 });
      cv.poly([S([196, 86]), S([228, 90]), S([226, 102]), S([200, 100])], 'steel', { form: 'bevel', bevel: 3, amb: -0.05, k: 1.45 });
      // 목 · 깃
      cv.cap(S([160, 52]), S([160, 74]), R(13), R(15), SK, { amb: -0.1, k: 1.5 });
      cv.poly([S([128, 72]), S([142, 58]), S([160, 72]), S([178, 58]), S([192, 72]), S([178, 86]), S([142, 86])], 'cloak', { form: 'round', amb: 0.25, k: 1.3 });
      // 오른팔(화면 왼쪽): 어깨 → 팔꿈치 → 자루를 쥔 손(낮게) · 가죽 보호대
      limb(cv, S([126, 72]), S([104, 102]), R(14), R(12), 'gamb', { amb: 0.08, k: 1.4 }); cv.ell(S([104, 102]), R(11), R(11), 'gamb', { amb: 0.08, k: 1.4 }); limb(cv, S([104, 102]), [hand[0] + 2, hand[1] - 5], R(11), R(9), 'leath', { amb: 0.15, k: 1.4 });
      // 잃은 왼팔(화면 오른쪽): 힘없이 늘어진 소매 · 팔뚝을 천으로 감았다 · 축 처진 손
      limb(cv, S([206, 92]), S([212, 128]), R(12), R(10), 'gamb', { amb: -0.05, k: 1.4 }); limb(cv, S([212, 126]), S([214, 152]), R(9), R(7.5), 'dust', { amb: -0.02, k: 1.35 });
      cv.ell(S([215, 156]), R(6), R(7), SK, { amb: -0.05, k: 1.3 });
      for (let i = 0; i < 4; i++) cv.cap(S([211 + i * 2.4, 160]), S([210 + i * 2.6, 167 - (i === 0 ? 1 : 0)]), 1.6, 1.4, SK, { amb: -0.05 });
      // 자루 · 코등이 · 날
      cv.cap([hand[0] - d[0] * R(16), hand[1] - d[1] * R(16)], guard, R(3.6), R(3.4), 'grip', { amb: 0.2 });
      cv.ell([hand[0] - d[0] * R(17), hand[1] - d[1] * R(17)], R(3.4), R(3.4), 'iron', { amb: 0.2 });
      cv.cap([guard[0] - nrm[0] * R(14), guard[1] - nrm[1] * R(14)], [guard[0] + nrm[0] * R(14), guard[1] + nrm[1] * R(14)], R(3), R(3), 'iron', { amb: 0.24 });
      const bw = R(8.5); cv.poly([[guard[0] + nrm[0] * bw, guard[1] + nrm[1] * bw], [tip[0] + nrm[0] * (bw - 2), tip[1] + nrm[1] * (bw - 2)], [tip[0] - nrm[0] * (bw - 2), tip[1] - nrm[1] * (bw - 2)], [guard[0] - nrm[0] * bw, guard[1] - nrm[1] * bw]], 'steel', { form: 'bevel', bevel: 3, amb: 0.3 });
      cv.ell(hand, R(9.5), R(8.5), SK, { amb: 0.3, k: 1.3 });
      for (let i = 0; i < 4; i++) { const t = -4.5 + i * 3.2, p = [hand[0] + d[0] * t + nrm[0] * 7, hand[1] + d[1] * t + nrm[1] * 7]; cv.cap([p[0] - nrm[0] * 6, p[1] - nrm[1] * 6], p, 2.5, 2.2, SK, { amb: 0.3 }); }
      // 머리(정면 · 턱을 조금 든다)
      const jaw = cv.poly([[hd[0] - RH(19), hd[1]], [hd[0] - RH(17), hd[1] + RH(13)], [hd[0] - RH(9), hd[1] + RH(24)], [hd[0] + RH(9), hd[1] + RH(24)], [hd[0] + RH(17), hd[1] + RH(13)], [hd[0] + RH(19), hd[1]]], SK, { form: 'round', amb: 0.32, k: 1.3 });
      const Hd = [cv.ell([hd[0], hd[1] - RH(4)], RH(20), RH(24), SK, { amb: 0.32, k: 1.3, noLine: 1 }), jaw,
        cv.poly([[hd[0] - 2, hd[1] - RH(7)], [hd[0] + 2, hd[1] - RH(7)], [hd[0] + RH(4), hd[1] + RH(7)], [hd[0] - RH(4), hd[1] + RH(7)]], SK, { form: 'bevel', bevel: 3, amb: 0.25, k: 1.3, noLine: 1 })];
      cv.ell([hd[0] - RH(20), hd[1] + 1], RH(3.5), RH(7), SK, { amb: 0.1, k: 1.35 }); // 남은 오른귀(화면 왼쪽)
      B.paintHair(cv, Hd.slice(0, 1), (x, y) => { const dx = x - hd[0], dy = y - hd[1]; return dy < -RH(17) + Math.abs(dx) * 0.14 || (Math.abs(dx) > RH(16) && dy < -RH(3)); }, 'hairU', 0);
      for (const [b, t, w] of [[[-6, -24], [-19, -22], 8], [[2, -26], [-3, -31], 8], [[8, -25], [19, -23], 8], [[-13, -20], [-21, -9], 6], [[13, -20], [21, -9], 6], [[0, -22], [5, -15], 6]]) {
        const bb = [hd[0] + RH(b[0]), hd[1] + RH(b[1])], tt = [hd[0] + RH(t[0]), hd[1] + RH(t[1])], dx = tt[0] - bb[0], dy = tt[1] - bb[1], Ln = Math.hypot(dx, dy), nx = -dy / Ln * w / 2, ny = dx / Ln * w / 2;
        cv.poly([[bb[0] + nx, bb[1] + ny], [bb[0] + dx * 0.5 + nx * 0.8, bb[1] + dy * 0.5 + ny * 0.8], tt, [bb[0] + dx * 0.5 - nx * 0.8, bb[1] + dy * 0.5 - ny * 0.8], [bb[0] - nx, bb[1] - ny]], 'hairU', { form: 'round', amb: 0.3, k: 1.4 }); }
      // 잃은 귀(화면 오른쪽): 정수리에서 귀를 지나 턱 밑으로 감은 천(얼굴 앞은 덮지 않는다)
      cv.poly([[hd[0] + RH(9), hd[1] - RH(23)], [hd[0] + RH(15), hd[1] - RH(22)], [hd[0] + RH(22), hd[1] + RH(2)], [hd[0] + RH(19), hd[1] + RH(14)], [hd[0] + RH(14), hd[1] + RH(19)], [hd[0] + RH(12), hd[1] + RH(14)], [hd[0] + RH(16), hd[1] + RH(2)], [hd[0] + RH(12), hd[1] - RH(12)]], 'dust', { form: 'round', amb: 0.12, k: 1.35 });
      // 무릎 붕대
      cv.poly([S([182, 166]), S([214, 158]), S([218, 168]), S([186, 178])], 'dust', { form: 'round', amb: 0.1, k: 1.35 });
    } });
  soften(g, [SK, 'cloak', 'gamb', 'pants', 'hairU', 'dust']);
  const at = (u, v) => [Math.round(hd[0] + RH(u)), Math.round(hd[1] + RH(v))];
  // 망토 주름(세로 · 바람 쪽으로 휜다) · 누빔 줄 · 감은 천 결
  for (const x0 of [52, 76, 96, 226, 248, 270, 288]) for (let y = 90; y < 186; y++) { const x = S([x0 + (y - 90) * (x0 > 160 ? 0.14 : -0.1) + Math.sin(y * 0.05 + wv) * 2, y]); if (hsh(x0, y >> 2, 3) > 0.15) bump(g, x[0], x[1], -1, ['cloak']); bump(g, x[0] + 1, x[1], 1, ['cloak']); }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = matOf(g, x, y); if (!r) continue;
    if (r[0] === 'dust' && y % 3 === 0 && ((x + (y >> 1)) % 6)) P(g, x, y, 'dust', r[1] - 1);
    if (r[0] === 'gamb' && (y % 8 === 0 || ((x + y) % 16 === 0)) && hsh(x >> 1, y, 5) > 0.25) P(g, x, y, 'gamb', r[1] - 1); }
  // 얼굴: 낮고 굵은 눈썹 · 이쪽을 곧게 보는 눈 · 흉터 · 수염 · 굳게 다문 입 · 콧방울
  for (const s of [-1, 1]) line(g, at(s * 15, -9), at(s * 3, -6.5), (x, y, t) => { for (let k = 0; k < 3 + (t > 0.3 && t < 0.85 ? 1 : 0); k++) P(g, x, y + k, 'hairU', k ? 0 : 1); });
  for (const s of [-1, 1]) { const e = at(s * 8.5, -1.5); eye(g, e[0], e[1], { w: 11, h: 5, look: [0, 0], iris: 'eyeU', lid: 0.3, sk: SK, scl: ['ashc', 1], dull: 1 }); P(g, e[0] + 1, e[1] - 1, 'ember', 5); }
  for (let i = 0; i < 4; i++) { const q = at(-1.5 + (i & 1) * 3, -10 + i); bump(g, q[0], q[1], -1, [SK]); } // 미간
  for (const s of [-1, 1]) { const q = at(s * 3, 7); P(g, q[0], q[1], SK, 0); P(g, q[0] + s, q[1], SK, 1); }
  line(g, at(-14, -15), at(-5, 12), (x, y, t) => { if (t > 0.36 && t < 0.56) return; if (mOf(g, x, y) === SK) { P(g, x, y, 'scar', 0); bump(g, x + 1, y, -2, [SK]); } });
  for (let y = 0; y < H; y++) for (let x = 120; x < 200; x++) { if (mOf(g, x, y) !== SK) continue; const u = (x - hd[0]) / sc / 1.2, v = (y - hd[1]) / sc / 1.2; if (v > 8 && v < 25 && Math.abs(u) < 18 && !(v < 11 && Math.abs(u) < 5)) { const r = matOf(g, x, y); if (hsh(x >> 1, y >> 1, 79) > 0.55 || (v > 18 && hsh(x >> 1, y, 78) > 0.4)) P(g, x, y, 'hairU', r[1] >= 3 ? 3 : 2); else if ((x + y) & 1) P(g, x, y, SK, r[1] - 1); } }
  { const q = at(0, 14); stamp(g, q[0] - 6, q[1], ['kkkkkkkkkkkkk', ' ssssssssss  '], { k: ['k', 0], s: [SK, 1] }); }
  { const q = at(18, 3); stamp(g, q[0] - 1, q[1] - 1, ['cc', 'cc'], { c: ['coat', 2] }); } // 귀 자리 천에 밴 자국(작게)
  // 화혼제: 날은 열 · 윗날에서 불혀가 위로 오른다(숨 쉰다)
  heatBlade(g, guard, tip, R(8.5), fi === 1 ? 1.1 : 1.0);
  for (let t = 0.1; t < 0.98; t += 0.045) { const b = [guard[0] + (tip[0] - guard[0]) * t + nrm[0] * R(7.5), guard[1] + (tip[1] - guard[1]) * t + nrm[1] * R(7.5)], h = hsh(Math.round(t * 100), fi, 15);
    tongue(g, b, [0.1 - h * 0.25, -0.97], (9 + h * 15) * (fi === 1 ? 1.2 : 1) * (1.15 - t * 0.45), 3.2, fi * 2.1 + t * 11, t < 0.4); }
  // 뒤 벽에 닿은 불빛: 실루엣 둘레의 바위가 밝아지고 칼 쪽(왼쪽 아래)은 붉다 — 실루엣이 어둠에서 떨어져 보이게
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = matOf(g, x, y); if (!r || r[0] !== 'rock') continue; const e = Math.hypot((x - 160) / 130, (y - 96) / 96), ds = Math.hypot(x - 46, y - 150);
    const bay = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y & 3) * 4 + (x & 3)] / 16, wk = 1 - ds / 90;
    if (wk > bay + 0.25) P(g, x, y, 'ember', wk > bay + 0.6 ? 1 : 0); else if (1 - e > bay * 0.9) P(g, x, y, 'rock', r[1] + (1 - e > bay * 0.9 + 0.35 ? 2 : 1)); }
  // 테빛: 윤곽의 왼쪽(불 쪽) · 위쪽은 불티 빛, 오른쪽 윤곽은 균열빛(얼굴 살은 건드리지 않는다)
  const FIG = new Set(['cloak', 'gamb', 'pants', 'hairU', 'steel', 'dust', 'leath']), G0 = g.map(r => r.slice());
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const r = matOf(G0, x, y); if (!r || !FIG.has(r[0])) continue; const l = matOf(G0, x - 1, y), u = matOf(G0, x, y - 1), rr = matOf(G0, x + 1, y);
    const out = q => !q || q[0] === 'rock'; if (out(l)) P(g, x, y, 'ember', x < 160 ? 4 : 3); else if (out(u)) P(g, x, y, 'ember', 3); else if (out(rr)) P(g, x, y, 'rift', 3); }
  // 불티 소용돌이(장마다 돈다 · 얼굴은 비켜 간다)
  for (let i = 0; i < 54; i++) { const h1 = hsh(i, 1, 31), h2 = hsh(i, 2, 31), a = h1 * 6.283 + fi * 0.45 * (h2 > 0.5 ? 1 : -1), r = 50 + h2 * 120, x = 160 + Math.cos(a) * r * 1.15, y = 96 + Math.sin(a) * r * 0.6 - fi * 3 * h2;
    if (Math.hypot(x - hd[0], y - hd[1]) < 30) continue; spark(g, x, y, -Math.sin(a), Math.cos(a) * 0.5, h2 > 0.75 ? 6 : h2 > 0.4 ? 5 : 4); }
  // 앞: 우리가 있는 균열 안 — 화면 가장자리는 균열의 속(보랏빛 결), 입은 찢긴 검은 입술 + 가장 밝은 테
  const smA = (a, sd) => { const i = Math.floor(a), t = a - i, q = t * t * (3 - 2 * t); return hsh(i, sd, 41) * (1 - q) + hsh(i + 1, sd, 41) * q; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const dx = (x - 160) / 156, dy = (y - 118) / 124, ang = Math.atan2(dy, dx), r = Math.hypot(dx, dy);
    const jag = (smA(ang * 9 + 20, 1) - 0.5) * 0.12 + (smA(ang * 30 + 40, 2) - 0.5) * 0.06 + (((ang * 40) % 1 + 1) % 1 < 0.35 ? 0.025 : 0) + wv * 0.004, e = r - (1 + jag);
    if (e < -0.06) continue;
    if (e < 0) { P(g, x, y, e > -0.035 ? 'black' : 'thread', 0); continue; }
    if (e < 0.015) { P(g, x, y, 'rift', 4); continue; } if (e < 0.03) { P(g, x, y, 'rift', 3); continue; }
    const gr = Math.sin(ang * 60 + r * 30 + fi * 0.6) > 0.9 && hsh(x >> 2, y >> 2, 5 + fi) > 0.45; P(g, x, y, 'rift', gr ? 2 : e < 0.09 ? (((x + y) & 1) ? 1 : 2) : e < 0.2 ? 1 : ((x + y) & 1) ? 0 : 1); }
  // 앞에 늘어진 굵은 실(입술에서 늘어져 흔들린다)
  for (const [x0, y0, len, s] of [[36, 20, 60, 1], [286, 30, 80, 2], [250, 8, 34, 3], [70, 6, 26, 4]]) for (let y = 0; y < len; y++) { const x = x0 + Math.sin(y * 0.07 + fi * 0.7 + s) * 5 * (y / len); for (let k = -1; k <= 1; k++) P(g, x + k, y0 + y, 'thread', k ? 0 : 1); if (y % 11 === s) P(g, x, y0 + y, 'rift', 3); }
  return g;
}

module.exports = { build() {
  const S = {};
  const CF = ['push', 'hold', 'drag', 'recover'];
  S.cu_clash = panel(CF.map((m, i) => clash(m, i)), CF, 4);
  S.cu_hero = panel([0, 1, 2].map(hero), ['a', 'b', 'step'], 3);
  Object.assign(S, require('./clashw').build());
  return S;
} };
