'use strict';
// cuhr: 고해상(640×360 · hi 2) 근접 판 — 주인 「화혼제를 들고 울란이 절망과 맞서는 걸 고퀄리티로 · 진짜 길항」 · 「균열 시점에서 보이는 울란 = 잔열의 투사」
// 지침: scratchpad sk2/apply-to-janyeol.md · 스킬 figure-drawing(action-and-strain) · art-direction · shot-framing.
//  cu_clash — 기능: 두 힘의 줄다리기(관계 · 힘). CU · 3/4 옆 · 맞닿는 높이의 카메라. 울란은 왼쪽 3분의 1(머리 약 200칸) · 균열은 오른쪽 3분의 1.
//    힘의 선 하나: 어깨 → 아래팔 → 주먹 → 날 → 맞닿는 자리(아래 왼쪽에서 위 오른쪽). 빛 하나 = 날과 맞닿는 자리의 불(얼굴 오른쪽 앞 · 조금 아래).
//    얼굴은 갈린다(불 쪽 따뜻 · 반대쪽 깊은 그늘). 반대 빛 = 균열 보라(균열을 향한 가장자리만). 균열이 당긴다: 머리칼 · 망토 끝 · 실은 오른쪽으로, 불티는 왼쪽으로.
//    밀 때 = 울란 쪽 면적이 크고 입술이 젖혀짐 · 버팀 = 비김 · 밀릴 때 = 균열이 부풀어 다가오고 실이 팔을 조이며 머리가 낮아진다 · 되찾음 = 실이 끊긴다.
//  잃은 것은 몸짓으로만: 붕대 · 얼룩 없음 · 두 귀 그대로(대본: 단절은 몸을 자르지 않는다).
const { HR, sm, limb, lerp, hsh, panelHR } = require('./hr');
const W = 640, H = 360;
const rotP = (c, a) => p => { const s = Math.sin(a), co = Math.cos(a); return [c[0] + p[0] * co - p[1] * s, c[1] + p[0] * s + p[1] * co]; };
const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const bay = (x, y) => (B4[y & 3][x & 3] + 0.5) / 16;
const nz1 = (a, s) => { const i = Math.floor(a), t = a - i, q = t * t * (3 - 2 * t); return hsh(i, 0, s) * (1 - q) + hsh(i + 1, 0, s) * q; };
const nz2 = (x, y, sd) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hsh(i, j, sd) * (1 - a) + hsh(i + 1, j, sd) * a) * (1 - b) + (hsh(i, j + 1, sd) * (1 - a) + hsh(i + 1, j + 1, sd) * a) * b; };
const nrmz = v => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const rotV = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];

// ── 균열(찢긴 틈 · 깊이 · 테 · 이빨 입술 · 번진 보라) ────────────────────────────
function riftLip(y, side, w0, bulge) { const per = 9 + Math.floor(hsh(y >> 3, side, 21) * 9), tt = ((y + side * 5) % per) / per, tooth = (tt < 0.6 ? tt / 0.6 : (1 - tt) / 0.4) * (0.14 + 0.2 * hsh(y >> 3, side, 22));
  const shred = hsh(y >> 4, side, 23) > 0.75 ? Math.max(0, 1 - Math.abs(((y & 15) - 8) / 8)) * 0.45 : 0; return { w: w0 * (0.86 + 0.28 * nz1(y / 26 + side * 7, 11)) + (side ? 0 : bulge), lip: 1.06 + tooth + shred }; }
function rift(R, mid, hw, f, o) {
  const { P, at } = R; o = o || {};
  for (let y = 0; y < H; y++) { const m = mid(y), w0 = hw(y); if (w0 < 0.5) continue;
    for (let x = Math.max(0, Math.floor(m - w0 * 2.4 - 70)); x < Math.min(W, m + w0 * 2.4 + 70); x++) {
      const side = x < m ? 0 : 1, L = riftLip(y, side, w0, o.bulge ? o.bulge(y) : 0), u = Math.abs(x + 0.5 - m) / L.w;
      if (u > L.lip) { const dd = (u - L.lip) * L.w, r = at(x, y); if (!r || (r[0] !== 'rock' && r[0] !== 'leathX')) continue;
        const spill = Math.max(0, 1 - dd / (30 + L.w * 0.7)); if (spill > 0.18 + bay(x, y) * 0.9) P(x, y, 'violX', spill > 0.72 ? 1 : 0); continue; }
      if (u > 1.0) { P(x, y, 'k', 0); continue; }
      if (u > 0.92) { P(x, y, 'violX', 5); continue; }
      if (u > 0.84) { P(x, y, 'violX', 4); continue; }
      if (u > 0.76) { P(x, y, 'violX', 3 - (bay(x, y) < 0.5 ? 1 : 0)); continue; }
      // 안: 깊이 — 가장자리에서 가운데로 갈수록 깊다. 소실점(vy)으로 빨려 드는 결 · 아주 먼 빛 몇 점
      const depth = 1 - u, vy = o.vy || 160, sw = Math.sin(Math.atan2(y - vy, (x - m) * 3) * 9 + depth * 14 - f * 1.2);
      let s = u > 0.6 ? 2 : u > 0.38 ? 1 : 0; if (u > 0.54 && u < 0.6 && bay(x, y) < 0.5) s = 1; if (u > 0.33 && u < 0.38 && bay(x, y) < 0.5) s = 0;
      if (sw > 0.93 && depth > 0.25 && depth < 0.85) s = Math.min(3, s + 1);
      if (hsh(x >> 1, y >> 1, 31 + (f & 1)) > 0.995 && depth > 0.45) s = 4;
      P(x, y, 'violX', s); } }
}
function thread(R, pts, w, seed, glow) { const { P, ln } = R;
  for (let k = 0; k < pts.length - 1; k++) ln(pts[k], pts[k + 1], (x, y) => { for (let d = 0; d < w; d++) P(x, y + d, 'violX', d === 0 ? 2 : d === w - 1 ? 0 : 1);
    if (((Math.round(x) + k * 3) % 9) === 0 && hsh(Math.round(x), k, seed) > (glow ? 0.35 : 0.7)) { P(x, y, 'violX', 4); P(x + 1, y, 'violX', 3); } }); }
function tongue(R, b, d, L, w, ph) { const { P } = R; const n = Math.max(2, Math.round(L)), nx = -d[1], ny = d[0];
  for (let i = 0; i < n; i++) { const t = i / n, wig = Math.sin(t * 3.4 + ph) * 4 * t, cx = b[0] + d[0] * i + nx * wig, cy = b[1] + d[1] * i + ny * wig, ww = Math.max(0.6, w * (1 - t) * (0.75 + 0.25 * Math.sin(t * 8 + ph)));
    for (let k = -Math.ceil(ww); k <= Math.ceil(ww); k++) { if (Math.abs(k) > ww) continue; const e = Math.abs(k) / (ww + 0.01);
      const s = t < 0.16 ? (e < 0.45 ? 7 : 6) : t < 0.4 ? (e < 0.5 ? 6 : 5) : t < 0.66 ? (e < 0.55 ? 5 : 4) : t < 0.85 ? 3 : 2; P(cx + nx * k, cy + ny * k, 'fire', s); } } }
function flare(R, c, r, n, ph) { const { P } = R;
  for (let i = 0; i < n; i++) { const a = ph + i * Math.PI * 2 / n + (hsh(i, 1, 9) - 0.5) * 0.6, L = r * (1.5 + hsh(i, 2, 9) * 1.6), d = [Math.cos(a), Math.sin(a)];
    for (let j = 0; j < L; j++) { const t = j / L, ww = (1 - t) * (r * 0.16); for (let k = -Math.ceil(ww); k <= Math.ceil(ww); k++) if (Math.abs(k) <= ww) P(c[0] + d[0] * j - d[1] * k, c[1] + d[1] * j + d[0] * k, 'fire', t < 0.35 ? 7 : t < 0.7 ? 6 : 5); } }
  for (let y = -r - 4; y <= r + 4; y++) for (let x = -r - 4; x <= r + 4; x++) { const d = Math.hypot(x, y) / r; if (d > 1.2) continue; P(c[0] + x, c[1] + y, d < 0.5 ? 'white' : 'fire', d < 0.5 ? 0 : d < 0.8 ? 7 : d < 1.0 ? 6 : 5); } }
function embers(R, c, d, n, len, f, seed, spread) { const { P } = R;
  for (let i = 0; i < n; i++) { const r = hsh(i, 0, seed), t = ((r + f * 0.11 * (0.6 + hsh(i, 1, seed))) % 1), dist = 20 + t * len, off = (hsh(i, 2, seed) - 0.5) * spread * (0.25 + t);
    const x = c[0] + d[0] * dist - d[1] * off, y = c[1] + d[1] * dist + d[0] * off + Math.sin(t * 6 + i) * 5; const s = t < 0.3 ? 7 : t < 0.6 ? 6 : 5, big = hsh(i, 3, seed) > 0.7;
    P(x, y, 'fire', s); P(x - d[0] * 2, y - d[1] * 2, 'fire', s - 2); if (big) { P(x + 1, y, 'fire', s - 1); P(x, y + 1, 'fire', s - 1); P(x + 1, y + 1, 'fire', s - 2); } } }

// ── cu_clash ─────────────────────────────────────────────────────────
const CL = {
  push:    { lx: 12, dy: -6, pitch: 0.16, bite: 34, fl: 20, th: 1, mouth: 'roar', bend: 0.04, bulge: -10, fire: 1.25, hw: 1.0 },
  hold:    { lx: 0, dy: 0, pitch: 0.2, bite: 18, fl: 14, th: 3, mouth: 'bare', bend: 0.1, bulge: 0, fire: 1, hw: 0.9 },
  drag:    { lx: -22, dy: 18, pitch: 0.06, bite: 4, fl: 8, th: 6, mouth: 'pain', bend: 0.38, bulge: 44, fire: 0.62, hw: 0.7 },
  recover: { lx: 6, dy: -2, pitch: 0.17, bite: 20, fl: 16, th: 2, mouth: 'bare', bend: 0.08, bulge: 6, fire: 1.1, snap: 1, hw: 1.05 },
};
function clash(fn, f) {
  const c = CL[fn], R = HR(W, H), { P, at, bump, ln, stroke, shape } = R;
  const RM = y => 548 + 10 * Math.sin(y * 0.017) + (y - 150) * 0.05, RW = y => 6 + 58 * Math.exp(-(((y - 160) / 92) ** 2)) + 5 * Math.exp(-(((y - 30) / 30) ** 2));
  const bul = y => c.bulge * Math.exp(-(((y - 158) / 46) ** 2));
  const CY = 150, CL0 = riftLip(CY, 0, RW(CY), bul(CY)), C = [RM(CY) - CL0.w * 1.02 + 2, CY];
  // 바위(뒤): 큰 덩이 · 불빛은 가까운 데만(가파른 떨어짐)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = nz2(x / 46, y / 34, 5) * 0.7 + nz2(x / 13, y / 11, 6) * 0.3, s = n > 0.56 ? 1 : 0, crack = Math.abs(n - 0.5) < 0.012;
    const d = Math.hypot(x - C[0], (y - C[1]) * 1.15), lit = Math.max(0, 1 - d / (230 * c.fire)) ** 1.7;
    if (lit > 0.06 + bay(x, y) * 0.3) P(x, y, 'leathX', Math.max(0, Math.min(3, 1 + Math.floor(lit * 3) - (s ? 0 : 1) - (crack ? 1 : 0)))); else P(x, y, 'rock', crack ? 0 : s); }
  rift(R, RM, RW, f, { bulge: bul, vy: CY });
  // ── 인물 자리 ──
  const HH = 200, HC = [172 + c.lx, 132 + c.dy], pit = c.pitch, hp = (u, v) => rotP(HC, pit)([u * HH, (v - 0.5) * HH]);
  const F = [368 + c.lx * 0.5 - c.bend * 40, 236 + c.bend * 30];
  const dir = nrmz([C[0] - F[0], C[1] - F[1]]), nrm = [-dir[1], dir[0]];
  const Wr = [F[0] - dir[0] * 46, F[1] - dir[1] * 46], ad = rotV(dir, c.bend), E = [Wr[0] - ad[0] * 150, Wr[1] - ad[1] * 150];
  const SH = [E[0] - 40, E[1] + 70];
  // 망토 · 몸(목 아래 · 화면 아래로 나간다): 가까운 왼어깨는 화면 왼쪽 아래로 처진다(늘어진 왼팔)
  const sway = Math.sin(f * 0.9) * 6;
  shape(sm([[-20, 250], [40, 240 + c.dy * 0.5], [104 + c.lx * 0.5, 236 + c.dy], [160 + c.lx, 252 + c.dy], [238 + c.lx, 262], [300, 300], [330 + sway, 330], [380 + sway * 1.5, 352], [420 + sway * 2, 372], [-20, 372]], 5), 'coatX', { fig: 1, round: 34, amb: 0.08, k: 1.05, line: 1 });
  // 목 · 승모근(칼 쪽 어깨가 귀 쪽으로 몰려 올라간다)
  shape(sm([hp(-0.24, 0.66), hp(0.0, 0.9), hp(0.24, 0.98), [HC[0] + 86, HC[1] + 104], [SH[0] + 10, SH[1] - 60], [SH[0] - 30, SH[1] - 10], [HC[0] - 30, HC[1] + 150], [HC[0] - 110, HC[1] + 128]], 4), 'skinX', { fig: 1, round: 22, amb: 0.0, k: 1.2, line: 0 });
  // 칼 쪽 어깨(가죽 어깨받이 · 앞으로 내민다)
  shape(sm([[SH[0] - 70, SH[1] - 40], [SH[0] - 10, SH[1] - 78], [SH[0] + 50, SH[1] - 58], [SH[0] + 60, SH[1] + 10], [SH[0] - 40, SH[1] + 40]], 4), 'leathX', { fig: 1, round: 18, amb: 0.04, k: 1.0, line: 1 });
  // 위팔(소매) → 아래팔(맨살 · 팔꿈치 밑이 가장 굵다) → 손목
  shape(limb(SH, E, 46, 36, 6, 4), 'clothX', { fig: 1, round: 18, amb: 0.04, k: 1.0, line: 1 });
  const fa = shape(limb(E, Wr, 34, 24, 10, 3), 'skinX', { fig: 1, round: 16, amb: 0.0, k: 1.18, line: 1 });
  // 걷어 올린 소매 단(팔꿈치 · 접힌 천)
  shape(sm([[E[0] - 40 * ad[0] - 40 * -ad[1], E[1] - 40 * ad[1] - 40 * ad[0]], [E[0] + 6 * ad[0] - 44 * -ad[1], E[1] + 6 * ad[1] - 44 * ad[0]], [E[0] + 14 * ad[0] + 42 * -ad[1], E[1] + 14 * ad[1] + 42 * ad[0]], [E[0] - 34 * ad[0] + 46 * -ad[1], E[1] - 34 * ad[1] + 46 * ad[0]]], 3), 'clothX', { fig: 1, round: 10, amb: 0.04, k: 1.0, line: 1 });
  // 머리 · 얼굴(3/4 오른쪽 · 고개를 숙여 이마가 앞선다)
  const mo = c.mouth;
  const face = [[0.04, 0.02], [0.22, 0.06], [0.34, 0.17], [0.4, 0.33], [0.435, 0.41], [0.405, 0.47], [0.42, 0.55], [0.495, 0.68], [0.45, 0.725], [0.405, 0.74], [0.425, 0.79],
    ...(mo === 'roar' ? [[0.36, 0.84], [0.39, 0.95], [0.4, 1.03], [0.3, 1.07]] : mo === 'pain' ? [[0.39, 0.855], [0.415, 0.9], [0.41, 0.97], [0.31, 1.01]] : [[0.415, 0.855], [0.425, 0.9], [0.41, 0.97], [0.31, 1.01]]),
    [0.12, 0.98], [-0.04, 0.88], [-0.16, 0.72], [-0.36, 0.52], [-0.33, 0.2], [-0.16, 0.05]];
  shape(sm(face.map(p => hp(p[0], p[1])), 4), 'skinX', { fig: 1, round: 30, amb: 0.0, k: 1.22, tilt: [0.2, 0.02], line: 1 });
  // 수염(짧고 검다 · 턱을 감싼다 · 콧수염)
  const bd = mo === 'roar' ? [[0.02, 0.62], [0.12, 0.7], [0.22, 0.78], [0.31, 0.765], [0.38, 0.75], [0.44, 0.765], [0.425, 0.795], [0.35, 0.815], [0.33, 0.9], [0.37, 0.96], [0.39, 1.04], [0.29, 1.09], [0.12, 1.01], [-0.04, 0.89], [-0.08, 0.74]]
    : [[0.02, 0.62], [0.12, 0.7], [0.22, 0.775], [0.31, 0.76], [0.38, 0.75], [0.44, 0.765], [0.425, 0.795], [0.35, 0.805], [0.33, 0.86], [0.4, 0.88], [0.425, 0.92], [0.405, 0.985], [0.3, 1.035], [0.12, 0.99], [-0.04, 0.88], [-0.08, 0.74]];
  shape(sm(bd.map(p => hp(p[0], p[1])), 4), 'hairX', { fig: 1, round: 12, amb: 0.06, k: 0.7, line: 0, tilt: [0.25, 0.1], pat: (x, y) => (hsh(x >> 1, y, 17) > 0.8 ? 0.12 : 0) });
  // 머리칼: 머리를 덮는 덩이 하나 + 균열 쪽(오른쪽 위)으로 끌려 들린 다발 넷(끝이 가늘다 · 장마다 흔들림)
  const hk = c.hw, sw2 = k => Math.sin(f * 1.1 + k) * 0.025;
  const hair = [[0.3, 0.2], [0.29, 0.07], [0.14, -0.05], [-0.1, -0.08], [-0.3, 0.0], [-0.41, 0.18], [-0.41, 0.4], [-0.33, 0.57], [-0.2, 0.62], [-0.13, 0.5], [-0.05, 0.4], [0.05, 0.31], [0.18, 0.25]];
  shape(sm(hair.map(p => hp(p[0], p[1])), 4), 'hairX', { fig: 1, round: 22, amb: 0.03, k: 0.9, line: 1 });
  const lock = (r, cp, t, w) => { const q = []; for (let i = 0; i <= 10; i++) { const u = i / 10, a = [(1 - u) * (1 - u) * r[0] + 2 * (1 - u) * u * cp[0] + u * u * t[0], (1 - u) * (1 - u) * r[1] + 2 * (1 - u) * u * cp[1] + u * u * t[1]]; q.push(a); }
    const L1 = [], R1 = []; q.forEach((p, i) => { const nx = q[Math.min(10, i + 1)], pv = q[Math.max(0, i - 1)], d = nrmz([nx[0] - pv[0], nx[1] - pv[1]]), ww = w * (1 - i / 10) ** 0.8; L1.push([p[0] - d[1] * ww, p[1] + d[0] * ww]); R1.push([p[0] + d[1] * ww, p[1] - d[0] * ww]); });
    return [...L1, ...R1.reverse()].map(p => hp(p[0], p[1])); };
  for (const [r, cp, t, w, ph] of [[[-0.26, 0.02], [-0.08, -0.12], [0.1 + 0.1 * hk, -0.16], 0.06, 0], [[-0.06, -0.04], [0.14, -0.14], [0.3 + 0.12 * hk, -0.12], 0.065, 1], [[0.1, 0.0], [0.28, -0.08], [0.42 + 0.1 * hk, -0.02], 0.06, 2], [[0.22, 0.08], [0.34, 0.06], [0.47 + 0.06 * hk, 0.1], 0.045, 3]])
    shape(lock(r, cp, [t[0], t[1] + sw2(ph)], w), 'hairX', { fig: 1, round: 7, amb: 0.04, k: 0.85, line: 1, seam: 1 });
  // 귀(가까운 왼귀 · 그대로 · 머리칼이 위 · 뒤를 감싼다)
  const ear = [[-0.03, 0.5], [0.02, 0.54], [0.03, 0.62], [0.0, 0.72], [-0.06, 0.74], [-0.1, 0.66], [-0.1, 0.55]];
  shape(sm(ear.map(p => hp(p[0], p[1])), 4), 'skinX', { fig: 1, round: 7, amb: 0.0, k: 1.1, line: 1, seam: 2 });
  // 칼: 날(뒤) · 가로막이 · 자루(주먹 속) · 주먹(앞)
  const T = [C[0] + dir[0] * c.bite, C[1] + dir[1] * c.bite], bw = 21, gs = [F[0] + dir[0] * 40, F[1] + dir[1] * 40];
  const bld = shape([[gs[0] + nrm[0] * bw, gs[1] + nrm[1] * bw], [T[0] + nrm[0] * (bw - 3), T[1] + nrm[1] * (bw - 3)], [T[0] - nrm[0] * (bw - 3), T[1] - nrm[1] * (bw - 3)], [gs[0] - nrm[0] * bw, gs[1] - nrm[1] * bw]], 'steelX', { fig: 1, round: 4, line: 1, step: 0 });
  const g0 = [gs[0] + nrm[0] * 62, gs[1] + nrm[1] * 62], g1 = [gs[0] - nrm[0] * 62, gs[1] - nrm[1] * 62];
  shape(limb(g0, g1, 8, 8, 2, 2), 'steelX', { fig: 1, round: 7, k: 0.95, line: 1 });
  shape(limb([gs[0] - dir[0] * 4, gs[1] - dir[1] * 4], [gs[0] + dir[0] * 10, gs[1] + dir[1] * 10], 12, 9, 0, 0), 'steelX', { fig: 1, round: 6, k: 0.95, line: 1 });
  // 주먹(오른손 · 손등과 마디 줄이 이쪽 · 손가락은 아래(+nrm)로 감아 쥔다 · 엄지가 위로 검지를 덮는다)
  const fp = (a, b) => [F[0] + dir[0] * a + nrm[0] * b, F[1] + dir[1] * a + nrm[1] * b];
  shape(sm([fp(-62, -30), fp(-20, -38), fp(28, -36), fp(34, -10), fp(20, 10), fp(-30, 20), fp(-66, 14)], 4), 'skinX', { fig: 1, round: 14, amb: 0.02, k: 1.12, line: 1, tilt: [0.05, -0.12] }); // 손등
  { const lockF = (r, cp, t, w) => { const q = []; for (let i = 0; i <= 10; i++) { const u = i / 10; q.push([(1 - u) * (1 - u) * r[0] + 2 * (1 - u) * u * cp[0] + u * u * t[0], (1 - u) * (1 - u) * r[1] + 2 * (1 - u) * u * cp[1] + u * u * t[1]]); }
      const L1 = [], R1 = []; q.forEach((p, i) => { const nx = q[Math.min(10, i + 1)], pv = q[Math.max(0, i - 1)], d = nrmz([nx[0] - pv[0], nx[1] - pv[1]]), ww = w * (1 - 0.25 * i / 10); L1.push([p[0] - d[1] * ww, p[1] + d[0] * ww]); R1.push([p[0] + d[1] * ww, p[1] - d[0] * ww]); });
      return [...L1, ...R1.reverse()]; };
    // 손가락 넷: 마디(위)에서 자루를 감아 아래로 말려 든다 — 검지가 가장 높고 앞, 새끼가 가장 낮고 짧다(굽은 띠 · 끝은 손바닥 쪽으로 숨는다)
    // 손가락 넷: 자루를 가로질러 감는 짧은 띠(틈 없이 붙는다) · 마디 머리가 위로 층층이(검지가 가장 높다) · 끝은 손바닥 쪽으로 말려 숨는다
    for (const [a, r, k0, k1] of [[-36, 9, -22, 20], [-18, 10, -26, 24], [1, 10.5, -29, 26], [20, 10.5, -32, 26]]) shape(lockF(fp(a, k0), fp(a + 5, (k0 + k1) * 0.5), fp(a - 7, k1), r), 'skinX', { fig: 1, round: 9, amb: 0.02, k: 1.12, line: 1, seam: 2 });
    // 엄지: 손등 쪽에서 나와 검지 · 가운뎃손가락 위를 가로질러 덮는다
    shape(lockF(fp(-44, -30), fp(-4, -44), fp(18, -12), 10.5), 'skinX', { fig: 1, round: 9, amb: 0.03, k: 1.08, line: 1, seam: 3 }); }
  R.paint({ amb: 0.05, lights: [{ x: C[0], y: C[1] + 10, z: 90, r: 560 * c.fire, s: 1.6 * c.fire, p: 1.05 }, { x: gs[0] + 20, y: gs[1] + 30, z: 40, r: 200, s: 0.45 * c.fire, p: 1.4 }],
    rim: [{ x: 700, y: 120, z: 0, r: 1200, th: 0.6, mat: 'violX', s0: 3, w: 2.6 }] });
  // ── 날을 불로 다시 칠한다(끝으로 갈수록 뜨겁다 · 등날 흰 심 · 결은 길이 방향) ──
  const BL = Math.hypot(T[0] - gs[0], T[1] - gs[1]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (R.top[y * W + x] !== bld.id) continue; const px = x + 0.5 - gs[0], py = y + 0.5 - gs[1], t = (px * dir[0] + py * dir[1]) / BL, e = (px * nrm[0] + py * nrm[1]) / bw;
    const ae = Math.abs(e), heat = (0.55 + 0.45 * t) * c.fire; let s = ae < 0.14 ? 7 : ae < 0.5 ? (heat > 0.75 ? 6 : 5) : ae < 0.82 ? (e < 0 ? 5 : 4) : 3;
    if (ae > 0.5 && ae < 0.56 && bay(x, y) < 0.5) s--; if (ae > 0.82 && ae < 0.88 && bay(x, y) < 0.5) s++;
    const hot = ae < 0.14 && t > 0.25 && heat > 0.8; P(x, y, hot ? 'white' : 'fire', hot ? 0 : s); }
  ln([gs[0] + nrm[0] * bw, gs[1] + nrm[1] * bw], [T[0] + nrm[0] * (bw - 3), T[1] + nrm[1] * (bw - 3)], (x, y) => P(x, y, 'fire', 2));
  // 날이 균열에 들어간 부분: 입술이 날을 덮고(검은 입술 다시) 안쪽 날은 보라에 잠겨 어두운 붉은 쇠
  for (let y = Math.floor(C[1] - 40); y < C[1] + 40; y++) for (let x = Math.floor(C[0] - 6); x < C[0] + 60; x++) { const m = RM(y), L = riftLip(y, 0, RW(y), bul(y)), u = Math.abs(x + 0.5 - m) / L.w; if (x > m) continue;
    const r = at(x, y); if (!r || (r[0] !== 'fire' && r[0] !== 'white')) continue; if (u > 1.0 && u < 1.0 + 0.12) P(x, y, 'k', 0); else if (u <= 1.0) P(x, y, 'fire', u > 0.8 ? 3 : u > 0.5 ? 2 : 1); }
  // 불혀(날 위쪽 가장자리 · 터지는 바람에 왼쪽 위로 눕는다)
  const wind = nrmz([-0.8, -0.6]);
  for (let i = 0; i < 6; i++) { const t = 0.05 + i * 0.16, b = [gs[0] + (T[0] - gs[0]) * t * 0.85 - nrm[0] * bw * 0.85, gs[1] + (T[1] - gs[1]) * t * 0.85 - nrm[1] * bw * 0.85];
    tongue(R, b, wind, (18 + 26 * t + 10 * hsh(i, f, 3)) * c.fire, (4 + 3 * t) * Math.min(1.2, c.fire), f * 1.7 + i); }
  // 맞닿는 자리: 입술이 타 들어간다 + 번쩍임(눈보다 작은 흰 심)
  for (let y = Math.floor(C[1] - 50); y < C[1] + 50; y++) for (let x = Math.floor(C[0] - 12); x < C[0] + 20; x++) { const r = at(x, y); if (!r) continue; const d = Math.hypot(x - C[0], (y - C[1]) * 0.55); if (d > 34 * c.fire) continue;
    if (r[0] === 'k' || (r[0] === 'violX' && r[1] >= 3)) P(x, y, 'fire', d < 12 ? 6 : d < 24 ? 5 : 3); }
  flare(R, [C[0] + 2, C[1]], c.fl, 7, f * 0.4 + (fn === 'drag' ? 1 : 0));
  // 실: 틈에서 나와 팔 · 손목 · 어깨로(밀릴수록 많고 팽팽 · 감은 자리는 살이 눌려 어둡다)
  const anchors = [lerp(E, Wr, 0.45), lerp(E, Wr, 0.75), lerp(E, Wr, 0.2), [SH[0] + 30, SH[1] - 40], lerp(E, Wr, 0.6), [HC[0] + 70, HC[1] + 118]];
  for (let i = 0; i < c.th; i++) { const a = anchors[i], oy = 200 + i * 26, o = [RM(oy) - riftLip(oy, 0, RW(oy), bul(oy)).w + 2, oy];
    const sag = fn === 'drag' ? 0 : 14, mid = [lerp(o, a, 0.5)[0], lerp(o, a, 0.5)[1] + sag];
    thread(R, sm([o, mid, a], 10, 1), fn === 'drag' ? 4 : 3, 40 + i, fn === 'drag');
    if (fn !== 'push' && i < 3) { const ax = ad, ap = [-ax[1], ax[0]]; for (let k = -30; k <= 30; k++) { const q = [a[0] + ap[0] * k * 1.0 + ax[0] * k * 0.15, a[1] + ap[1] * k + ax[1] * k * 0.15]; const r = at(q[0], q[1]); if (r && r[0] === 'skinX') { P(q[0], q[1], 'violX', 1); P(q[0] + ax[0] * 2, q[1] + ax[1] * 2, 'skinX', 2); P(q[0] - ax[0] * 2, q[1] - ax[1] * 2, 'skinX', 2); } } } }
  if (c.snap) { const a = [SH[0] + 40, SH[1] - 30], o = [RM(250) - riftLip(250, 0, RW(250), bul(250)).w, 250]; thread(R, [o, lerp(o, a, 0.4)], 3, 77, 1); thread(R, sm([lerp(o, a, 0.62), [lerp(o, a, 0.75)[0], lerp(o, a, 0.75)[1] + 16], a], 6, 1), 3, 78, 1);
    const m = lerp(o, a, 0.51); for (let k = 0; k < 16; k++) P(m[0] + (hsh(k, 1, 5) - 0.5) * 30, m[1] + (hsh(k, 2, 5) - 0.5) * 24, k & 1 ? 'violX' : 'fire', k & 1 ? 4 : 6); }
  // 불티: 맞닿는 자리에서 왼쪽 위로(울란 쪽으로 불어 온다)
  embers(R, C, nrmz([-0.92, -0.38]), 60 * c.fire | 0, 470, f, 7, 160);
  face34(R, hp, c, f, HH);
  // 주먹 마디(네 줄 · 검지가 가장 앞 · 새끼가 가장 아래) · 손등 힘줄 · 엄지 손톱
  for (const [a, k0] of [[-36, -22], [-18, -26], [1, -29], [20, -32]]) { const p = fp(a, k0 + 2); for (let k = -3; k <= 3; k++) { const q = [p[0] + dir[0] * k, p[1] + dir[1] * k]; const r = at(q[0], q[1]); if (r && r[0] === 'skinX') P(q[0], q[1], 'skinX', Math.min(7, r[1] + 1)); } } // 마디 끝(팽팽한 살 · 한 단 밝게)
  for (let i = 0; i < 3; i++) ln(fp(-70 - i * 0, -18 + i * 12), fp(-36, -16 + i * 10), (x, y, t) => { const r = at(x, y); if (r && r[0] === 'skinX' && t > 0.1) { P(x, y, 'skinX', Math.min(7, r[1] + 1)); P(x + nrm[0] * 2, y + nrm[1] * 2, 'skinX', Math.max(1, r[1] - 2)); } });
  { const p = fp(16, -14); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 0], [2, 1]]) P(p[0] + dx, p[1] + dy, 'skinX', 6); }
  // 아래팔 힘줄 · 굴근 덩이(팔꿈치 밑) — 불 쪽 능선은 한 단 밝게
  const ap = [-ad[1], ad[0]];
  for (const o of [-14, 6]) ln([E[0] + ad[0] * 30 + ap[0] * o, E[1] + ad[1] * 30 + ap[1] * o], [Wr[0] - ad[0] * 10 + ap[0] * o * 0.5, Wr[1] - ad[1] * 10 + ap[1] * o * 0.5], (x, y, t) => { if (t > 0.1 && t < 0.9) { bump(x, y, -2, ['skinX']); bump(x - ap[0] * 2, y - ap[1] * 2, 1, ['skinX']); } });
  return R.G;
}
// 얼굴 표정: 3/4 오른쪽 · 힘쓰는 얼굴(action-and-strain §4) · 선마다 「어두운 줄 + 불 쪽 한 단 밝은 능선」
function face34(R, hp, c, f, HH) {
  const { P, at, ln, stroke } = R; const skin = (x, y) => { const r = at(x, y); return r && r[0] === 'skinX'; };
  const pt = (u, v) => hp(u, v), mo = c.mouth, K = HH / 100, dk = (x, y, s) => { if (skin(x, y)) P(x, y, 'skinX', s); };
  const crease = (pts, w, sD, sL) => { const q = sm(pts.map(p => pt(p[0], p[1])), 4, 1); stroke(q, w * K * 0.6, w * K * 0.4, (x, y) => dk(x, y, sD)); if (sL != null) stroke(q.map(p => [p[0] + 1.5 * K, p[1] - 0.5 * K]), 0.7 * K * 0.6, 0.5, (x, y) => { const r = at(x, y); if (r && r[0] === 'skinX' && r[1] > sD + 1) P(x, y, 'skinX', sL); }); };
  // 눈두덩 그늘(눈썹 밑 · 빛을 등진 면) · 먼 쪽 볼 그늘은 칠하기가 한다
  for (let v = 0.43; v < 0.55; v += 0.003) for (let u = 0.06; u < 0.4; u += 0.003) { const p = pt(u, v); if (!skin(p[0], p[1])) continue; const e = ((u - 0.24) / 0.17) ** 2 + ((v - 0.49) / 0.055) ** 2; if (e < 1) { const r = at(p[0], p[1]); P(p[0], p[1], 'skinX', Math.min(r[1], e < 0.5 ? 2 : 3)); } }
  // 가까운 눈: 짓눌린 아몬드(아래 눈꺼풀이 밀려 올라옴 · 높이는 편할 때의 절반) · 홍채는 맞닿는 자리를 본다(오른쪽 위)
  const sq = mo === 'pain' ? 0.7 : mo === 'roar' ? 0.35 : 0.5, ec = [0.25, 0.505], ew = 0.15, eh = 0.055 * (1 - sq * 0.5);
  for (let v = -0.07; v <= 0.07; v += 0.002) for (let u = -ew / 2; u <= ew / 2; u += 0.002) { const k = u / (ew / 2), topv = -eh * Math.sqrt(Math.max(0, 1 - k * k)) * (1 + 0.3 * k) + 0.004, botv = eh * 0.45 * Math.sqrt(Math.max(0, 1 - k * k));
    const p = pt(ec[0] + u, ec[1] + v); if (v < topv - 0.016 || v > botv + 0.012) continue;
    if (v < topv) { P(p[0], p[1], 'k', 0); continue; } if (v > botv) { dk(p[0], p[1], 2); continue; }
    const ix = ew * 0.2 + (mo === 'pain' ? -0.02 : 0), iy = -0.008, di = Math.hypot((u - ix) / 0.03, (v - iy) / 0.034);
    P(p[0], p[1], di < 0.42 ? 'k' : di < 1 ? 'eyeY' : 'ashX', di < 0.42 ? 0 : di < 1 ? (v < iy ? 0 : 1) : (u > 0.02 ? 4 : 3)); }
  { const p = pt(ec[0] + ew * 0.22, ec[1] - 0.018); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) P(p[0] + dx, p[1] + dy, 'white', 0); }
  // 먼 눈(코 뒤로 반 · 작은 아몬드 · 불을 정면으로 받는다)
  for (let v = -0.03; v <= 0.03; v += 0.002) for (let u = 0.395; u < 0.44; u += 0.002) { const k = (u - 0.4175) / 0.0225, top = -0.02 * Math.sqrt(Math.max(0, 1 - k * k)), bot = 0.01 * Math.sqrt(Math.max(0, 1 - k * k)); const p = pt(u, 0.515 + v);
    if (!skin(p[0], p[1])) continue; if (v < top - 0.008 || v > bot + 0.006) continue; P(p[0], p[1], v < top ? 'k' : v > bot ? 'skinX' : 'eyeY', v < top ? 0 : v > bot ? 3 : 0); }
  // 눈썹: 굵고 낮다 · 안쪽 끝이 코 쪽으로 내려와 거의 맞닿는다(아플 때는 안쪽이 들린다)
  const bl = mo === 'pain' ? [[0.06, 0.44], [0.16, 0.425], [0.27, 0.425], [0.35, 0.43], [0.4, 0.425]] : [[0.05, 0.425], [0.15, 0.415], [0.26, 0.43], [0.34, 0.46], [0.405, 0.485]];
  const bq = sm(bl.map(p => pt(p[0], p[1])), 5, 1); stroke(bq, 4.6 * K * 0.6, 2.6 * K * 0.6, (x, y) => P(x, y, 'hairX', 1)); stroke(bq.map(p => [p[0], p[1] - 2.4 * K]), 0.9 * K * 0.6, 0.6, (x, y) => { const r = at(x, y); if (r && r[0] === 'hairX') P(x, y, 'hairX', 4); });
  // 미간 세로 주름 둘 · 콧등 가로 주름
  crease([[0.385, 0.37], [0.38, 0.43]], 1.2, 2, 6); crease([[0.405, 0.38], [0.402, 0.425]], 1.0, 2, 6); crease([[0.36, 0.475], [0.42, 0.485]], 1.0, 2, 6);
  // 눈가 주름 셋 · 눌려 올라온 뺨
  for (let i = 0; i < 3; i++) crease([[0.165, 0.49 + i * 0.018], [0.1, 0.47 + i * 0.03]], 0.9, 2, null);
  crease([[0.17, 0.575], [0.24, 0.585], [0.32, 0.57]], 1.0, 3, 7);
  // 콧방울(들린) · 팔자 주름(코날개에서 입꼬리로 깊게)
  crease([[0.37, 0.68], [0.36, 0.715], [0.39, 0.735]], 1.3, 1, 6);
  crease([[0.355, 0.7], [0.31, 0.75], [0.27, 0.8]], 1.6, 2, 6);
  // 광대 위 불 빛(뺨의 가장 밝은 면 · 칠하기가 이미 밝힌 것을 넓힌다)
  // 입: 고함 = 벌어진 두 줄의 이 · 어두운 속 / 악문 이 = 밝은 띠 하나 + 틈 셋(입술이 젖혀진다) / 아픔 = 아래로 끌린 입꼬리
  if (mo === 'roar') { for (let v = 0.79; v < 0.96; v += 0.002) for (let u = 0.25; u < 0.42; u += 0.002) { const k = (u - 0.335) / 0.085, lo = 0.795 + 0.012 * Math.abs(k), hi = 0.95 - 0.05 * k * k; if (v < lo || v > hi) continue; const p = pt(u, v);
      const tU = v < lo + 0.025, tL = v > hi - 0.02; P(p[0], p[1], tU || tL ? 'ashc' : v < lo + 0.05 ? 'redeye' : 'k', tU ? 2 : tL ? 1 : 0); }
    for (let i = 0; i < 3; i++) crease([[0.28 + i * 0.035, 0.8], [0.28 + i * 0.035, 0.815]], 0.8, 1, null); }
  else { const tw = mo === 'pain' ? 0.03 : 0; for (let v = 0.79; v < 0.86; v += 0.002) for (let u = 0.25; u < 0.42; u += 0.002) { const k = (u - 0.335) / 0.085, lo = 0.8 + tw * Math.abs(k) - 0.006 * (1 - k * k), hi = 0.84 + tw * Math.abs(k) + 0.004 * (1 - k * k); if (v < lo || v > hi) continue; const p = pt(u, v);
      const edge = v < lo + 0.006 || v > hi - 0.005; P(p[0], p[1], edge ? 'k' : 'ashc', edge ? 0 : (u > 0.37 ? 2 : u > 0.3 ? 1 : 0)); }
    for (let i = 0; i < 4; i++) { const u = 0.275 + i * 0.033; ln(pt(u, 0.806 + tw * Math.abs((u - 0.335) / 0.085)), pt(u - 0.004, 0.836 + tw * Math.abs((u - 0.335) / 0.085)), (x, y) => P(x, y, 'k', 0)); }
    ln(pt(0.25, 0.82 + tw), pt(0.415, 0.82 + tw), (x, y) => { const r = at(x, y); if (r && r[0] === 'ashc') P(x, y, 'ashc', 0); }); }
  // 턱 깨물근 불룩(턱 모서리) · 흉터(왼뺨에서 턱으로 · 밝은 줄 하나 + 밑 그늘)
  crease([[0.02, 0.78], [0.06, 0.84], [0.04, 0.9]], 1.0, 2, 5);
  { const q = sm([pt(0.12, 0.6), pt(0.17, 0.66), pt(0.2, 0.72)], 4, 1); stroke(q, 1.1 * K * 0.6, 0.8, (x, y) => { const r = at(x, y); if (r && r[0] === 'skinX') P(x, y, 'skinX', Math.min(7, r[1] + 2)); }); stroke(q.map(p => [p[0] - 1, p[1] + 2]), 0.6, 0.6, (x, y) => dk(x, y, 2)); }
  // 관자놀이 핏줄 하나 · 땀 셋(불을 받아 빛난다)
  { const q = sm([pt(0.14, 0.3), pt(0.11, 0.35), pt(0.13, 0.4)], 5, 1); stroke(q, 1.2, 0.8, (x, y) => { const r = at(x, y); if (r && r[0] === 'skinX') P(x, y, 'skinX', Math.min(7, r[1] + 1)); }); stroke(q.map(p => [p[0] - 1.5, p[1] + 1]), 0.6, 0.5, (x, y) => dk(x, y, 2)); }
  for (const [u, v] of [[0.3, 0.28], [0.35, 0.6], [0.06, 0.4]]) { const p = pt(u, v + ((f >> 1) & 1) * 0.012); if (!skin(p[0], p[1])) continue; P(p[0], p[1], 'white', 0); P(p[0] + 1, p[1], 'fire', 7); P(p[0], p[1] + 1, 'fire', 6); P(p[0] + 1, p[1] + 1, 'fire', 5); P(p[0] - 1, p[1] + 1, 'skinX', 2); P(p[0], p[1] + 2, 'skinX', 2); }
  // 목 힘줄(귀 뒤에서 목 오목으로) · 목 띠 둘
  crease([[-0.04, 0.78], [0.08, 0.95], [0.22, 1.18]], 1.4, 2, 6);
  crease([[0.2, 1.02], [0.26, 1.16]], 1.0, 2, 5); crease([[0.28, 1.0], [0.33, 1.12]], 0.9, 2, 5);
  // 귀 안 홈(C 꼴 하나)
  crease([[-0.02, 0.56], [-0.06, 0.6], [-0.06, 0.66], [-0.03, 0.7]], 1.0, 2, null);
}

// ── cu_hero: 균열 안에서 올려다본 울란(벌레 눈 · 정면 · 렌즈를 똑바로 본다) ───────────────────────
// 계획: 카메라는 정강이 높이 · 균열 속. 눈높이 선은 화면 아래(무릎 밑) — 몸을 두른 테(띠 · 깃 · 어깨받이 테)는 모두 ∩로 휜다.
//  허벅지부터 위가 화면 높이의 110% · 머리 약 78칸(작은 머리 · 큰 몸 = 기념비). 무게는 오른다리(화면 왼쪽) · 엉덩이와 어깨가 반대로 기운다.
//  오른팔(화면 왼쪽)은 불붙은 화혼제를 낮게 앞으로 · 날끝이 렌즈 쪽(화면 왼쪽 아래)으로 와서 가장 크다. 왼팔(화면 오른쪽)은 처진 어깨에서 곧게 늘어진다(감개 없음).
//  빛 하나 = 날의 불(왼쪽 아래 · 가깝다 · 밑에서 비춘다). 반대 빛 = 균열 테의 보라(화면 오른쪽 윤곽만). 앞 테두리 = 균열의 찢긴 입술(가장 어둡다).
function hero(fn, f) {
  const R = HR(W, H), { P, at, bump, ln, stroke, shape } = R;
  const K = fn === 'step' ? 1.07 : 1, O = [320, 372], X = p => [O[0] + (p[0] - O[0]) * K, O[1] + (p[1] - O[1]) * K];
  const sway = Math.sin(f * 1.3) * 7, sway2 = Math.cos(f * 1.1) * 6;
  // 뒤: 굴 — 소실점(화면 위)으로 모이는 바위 결 · 어둡고 조용하다 · 떠도는 불티 몇
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = Math.atan2(x - 320, y + 260), n = nz2(a * 9, (y + 260) / 60, 8) * 0.7 + nz2(x / 18, y / 14, 9) * 0.3;
    const glow = Math.max(0, 1 - Math.hypot(x - 150, y - 300) / 330) ** 1.8; let s = n > 0.55 ? 1 : 0; if (Math.abs(n - 0.5) < 0.01) s = 0;
    if (glow > 0.08 + bay(x, y) * 0.32) P(x, y, 'leathX', Math.max(0, Math.min(3, Math.floor(glow * 3) + s))); else P(x, y, 'rock', s + (y < 120 && n > 0.62 ? 1 : 0)); }
  // ── 인물(K로 한 걸음 커진다) ──
  const HC = X([326, 74]), HH = 100 * K, tilt = -0.05, hp = (u, v) => rotP(HC, tilt)([u * HH * 0.92, (v - 0.5) * HH]);
  const sL = X([206, 146]), sR = X([446, 160]);
  const cl = { fig: 1, amb: 0.0, line: 1 };
  // 망토: 어깨 뒤에서 양옆으로 크게 부푼 날개 둘(바람 = 균열에서 그를 지나 뒤로) · 끝은 갈래로 찢김
  shape(sm([X([250, 120]), X([150, 96]), X([70 + sway, 30]), X([96 + sway, 110]), X([20 + sway, 140]), X([90 + sway, 200]), X([30 + sway, 270]), X([130, 300]), X([210, 330]), X([226, 200])], 5), 'coatX', Object.assign({ round: 40, k: 0.8, amb: 0.06 }, cl));
  shape(sm([X([400, 124]), X([500 - sway2, 100]), X([590 - sway2, 36]), X([566 - sway2, 120]), X([630 - sway2, 160]), X([570 - sway2, 210]), X([620 - sway2, 280]), X([520, 300]), X([450, 330]), X([440, 200])], 5), 'coatX', Object.assign({ round: 40, k: 0.85, amb: 0.06 }, cl));
  // 다리(허벅지 · 가까워서 크다 · 화면 아래로 나간다): 오른다리(화면 왼쪽)가 기울어 무게를 받는다
  shape(sm([X([240, 262]), X([336, 270]), X([330, 330]), X([318, 400]), X([170, 400]), X([196, 320])], 5), 'coatX', Object.assign({ round: 36, k: 1.25 }, cl));
  shape(sm([X([330, 270]), X([414, 266]), X([450, 320]), X([484, 400]), X([346, 400]), X([336, 330])], 5), 'coatX', Object.assign({ round: 36, k: 1.25 }, cl));
  // 몸통(V: 어깨 넓고 허리 좁다 · 갬비슨)
  shape(sm([sL, X([262, 120]), X([326, 112]), X([396, 122]), sR, X([452, 196]), X([416, 236]), X([400, 284]), X([326, 294]), X([252, 284]), X([238, 236]), X([200, 190])], 5), 'coatX', Object.assign({ round: 44, k: 1.08 }, cl));
  { const q = []; for (let i = 0; i <= 10; i++) { const t = i / 10; q.push(X([226 + t * 210, 214 - Math.sin(t * Math.PI) * 26])); } shape([...q, ...q.slice().reverse().map(p => [p[0], p[1] + 3])], 'coatX', Object.assign({ round: 2, k: 1.2, seam: 2, line: 0 }, { fig: 1, amb: 0 })); } // 가슴 밑면 줄(∩)
  const belt = []; for (let i = 0; i <= 12; i++) { const t = i / 12, x = 244 + t * 164, y = 268 - Math.sin(t * Math.PI) * 16 + (t - 0.5) * 8; belt.push(X([x, y])); }
  shape([...belt, ...belt.slice().reverse().map(p => [p[0], p[1] + 15 * K])], 'leathX', Object.assign({ round: 6, k: 0.95 }, cl));
  shape(sm([X([316, 248]), X([338, 248]), X([340, 268]), X([314, 268])], 3), 'steelX', Object.assign({ round: 4, k: 0.9 }, cl));
  shape(sm([X([222, 150]), X([244, 138]), X([424, 240]), X([406, 254])], 3), 'leathX', Object.assign({ round: 6, k: 0.95 }, cl));
  // 왼어깨받이(화면 오른쪽 · 쇠 · 테가 ∩) — 처진 어깨
  shape(sm([X([396, 132]), X([448, 136]), X([476, 166]), X([470, 204]), X([434, 192]), X([400, 168])], 4), 'steelX', Object.assign({ round: 14, k: 1.0 }, cl));
  for (let k2 = 0; k2 < 2; k2++) { const q = []; for (let i = 0; i <= 8; i++) { const t = i / 8; q.push(X([404 + t * 66, 156 + k2 * 16 + t * 20 - Math.sin(t * Math.PI) * 10])); } shape([...q, ...q.slice().reverse().map(p => [p[0], p[1] + 4])], 'steelX', Object.assign({ round: 2, k: 0.8, seam: 2 }, cl)); }
  // 늘어진 왼팔(화면 오른쪽): 처진 어깨에서 곧게 · 손가락은 풀려 벌어진다(감개 없음)
  const eR = X([468, 244]), wR = X([474, 320]);
  shape(limb(X([452, 180]), eR, 24, 20, 2, 3), 'coatX', Object.assign({ round: 14, k: 1.0 }, cl));
  shape(limb(eR, wR, 19, 16, 1, 4), 'coatX', Object.assign({ round: 12, k: 1.0 }, cl));
  shape(sm([X([460, 312]), X([486, 314]), X([490, 332]), X([462, 334])], 3), 'skinX', Object.assign({ round: 8, k: 1.25 }, cl)); // 손바닥(풀림)
  for (const [a, b2, L2] of [[462, 0, 22], [470, 1, 26], [478, 1, 24], [486, 0, 18]]) shape(limb(X([a, 330]), X([a + 1 + b2, 330 + L2]), 3.6, 3, 0, 0), 'skinX', Object.assign({ round: 3, k: 1.25, seam: 2 }, cl)); // 손가락 넷(아래로 늘어짐)
  shape(limb(X([458, 318]), X([450, 336]), 4, 3, 0, 0), 'skinX', Object.assign({ round: 3, k: 1.25, seam: 2 }, cl)); // 엄지
  // 오른팔(화면 왼쪽): 어깨 → 팔꿈치 → 손(허리 높이 · 앞으로 · 가까워 크다)
  const eL = X([168, 210]), hL = X([176, 284]);
  shape(sm([X([250, 128]), X([196, 132]), X([176, 160]), X([170, 200]), X([186, 214]), X([214, 196]), X([234, 160])], 4), 'coatX', Object.assign({ round: 20, k: 1.0 }, cl)); // 어깨 · 위팔(삼각근이 부푼다)
  shape(limb(eL, hL, 25, 20, 7, 2), 'coatX', Object.assign({ round: 14, k: 0.95 }, cl));
  // 화혼제: 손에서 렌즈 쪽(왼쪽 아래 · 화면 밖)으로 — 가까울수록 넓어진다
  const b0 = X([170, 298]), b1 = X([-6, 382]), bd = nrmz([b1[0] - b0[0], b1[1] - b0[1]]), bn = [-bd[1], bd[0]], bw0 = 13 * K, bw1 = 40 * K;
  const bld = shape([[b0[0] + bn[0] * bw0, b0[1] + bn[1] * bw0], [b1[0] + bn[0] * bw1, b1[1] + bn[1] * bw1], [b1[0] - bn[0] * bw1, b1[1] - bn[1] * bw1], [b0[0] - bn[0] * bw0, b0[1] - bn[1] * bw0]], 'steelX', { fig: 1, round: 4, line: 1, step: 0 });
  shape(limb([b0[0] + bd[0] * 30 + bn[0] * 30 * K, b0[1] + bd[1] * 30 + bn[1] * 30 * K], [b0[0] + bd[0] * 30 - bn[0] * 30 * K, b0[1] + bd[1] * 30 - bn[1] * 30 * K], 6 * K, 7 * K, 1, 1), 'steelX', Object.assign({ round: 5, k: 0.85 }, cl));
  shape(sm([X([150, 272]), X([190, 266]), X([204, 284]), X([198, 306]), X([164, 310]), X([146, 292])], 3), 'skinX', Object.assign({ round: 10, k: 1.08 }, cl));
  for (let i = 0; i < 4; i++) shape(limb(X([152 + i * 2, 276 + i * 8]), X([198 - i, 280 + i * 7]), 4.2, 4, 0, 1), 'skinX', Object.assign({ round: 4, k: 1.08, seam: 3 }, cl)); // 손가락 마디 넷(자루를 감는다)
  shape(limb(X([186, 268]), X([206, 290]), 5, 4, 0, 0), 'skinX', Object.assign({ round: 4, k: 1.05, seam: 3 }, cl)); // 엄지
  // 목(굵다) · 귀 둘(그대로) · 얼굴(정면 · 아래에서: 턱선이 높다) · 수염 · 머리칼
  shape(sm([hp(-0.34, 0.7), hp(0.34, 0.7), X([366, 122]), X([326, 128]), X([286, 122])], 4), 'skinX', { fig: 1, amb: 0.0, round: 14, k: 1.1, line: 0 });
  { const q = []; for (let i = 0; i <= 10; i++) { const t = i / 10; q.push(X([262 + t * 134, 124 - Math.sin(t * Math.PI) * 12])); } shape(sm([...q, X([404, 140]), X([326, 132]), X([252, 140])], 3), 'coatX', Object.assign({ round: 8, k: 0.95 }, cl)); } // 깃(∩)
  for (const sg of [-1, 1]) shape(sm([[0.43, 0.45], [0.49, 0.46], [0.5, 0.55], [0.47, 0.64], [0.42, 0.62]].map(p => hp(p[0] * sg, p[1])), 3), 'skinX', Object.assign({ round: 5, k: 1.1 }, cl));
  const face = [[0, 0], [0.3, 0.05], [0.42, 0.22], [0.45, 0.44], [0.42, 0.6], [0.36, 0.75], [0.22, 0.87], [0.08, 0.92], [0, 0.925], [-0.08, 0.92], [-0.22, 0.87], [-0.36, 0.75], [-0.42, 0.6], [-0.45, 0.44], [-0.42, 0.22], [-0.3, 0.05]];
  shape(sm(face.map(p => hp(p[0], p[1])), 4), 'skinX', Object.assign({ round: 16, k: 1.05 }, cl));
  shape(sm([[-0.4, 0.58], [-0.3, 0.68], [-0.14, 0.74], [0, 0.72], [0.14, 0.74], [0.3, 0.68], [0.4, 0.58], [0.37, 0.76], [0.22, 0.89], [0.08, 0.955], [0, 0.965], [-0.08, 0.955], [-0.22, 0.89], [-0.37, 0.76]].map(p => hp(p[0], p[1])), 4), 'hairX', { fig: 1, round: 8, amb: 0.08, k: 0.7, line: 0, pat: (x, y) => (hsh(x >> 1, y, 17) > 0.8 ? 0.12 : 0) });
  shape(sm([[-0.44, 0.38], [-0.46, 0.14], [-0.3, -0.04], [-0.08, -0.1], [0.12, -0.12 + Math.sin(f) * 0.02], [0.34, -0.06], [0.48, 0.14], [0.46, 0.38], [0.4, 0.22], [0.26, 0.12], [0.06, 0.1], [-0.16, 0.12], [-0.34, 0.2]].map(p => hp(p[0], p[1])), 4), 'hairX', Object.assign({ round: 12, k: 0.9 }, cl));
  const lk = [[-0.24, -0.04, -0.4, -0.22], [-0.04, -0.1, -0.1, -0.3], [0.16, -0.1, 0.2, -0.3], [0.34, -0.02, 0.48, -0.18]];
  for (let i = 0; i < 0; i++) { const [a, b, c2, d] = lk[i], w2 = 0.09; shape(sm([[a - w2, b + 0.05], [c2 + Math.sin(f + i) * 0.03, d], [a + w2, b + 0.07]].map(p => hp(p[0], p[1])), 4), 'hairX', { fig: 1, round: 5, amb: 0.03, k: 0.85, line: 1, seam: 1 }); }
  const L0 = X([150, 320]);
  R.paint({ amb: 0.02, lights: [{ x: L0[0], y: L0[1], z: 50, r: 560, s: 1.7, p: 1.4 }, { x: X([280, 170])[0], y: X([280, 170])[1], z: 110, r: 190, s: 1.5, p: 1.1 }],
    rim: [{ x: 640, y: 180, z: 0, r: 1200, th: 0.62, mat: 'violX', s0: 3, w: 2.4 }] });
  // 날의 불(밑동이 뜨겁다 · 끝은 붉게 식는다 · 위쪽 날에서 불혀가 위로 일어선다)
  const BL = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (R.top[y * W + x] !== bld.id) continue; const px = x + 0.5 - b0[0], py = y + 0.5 - b0[1], t = (px * bd[0] + py * bd[1]) / BL, wv = bw0 + (bw1 - bw0) * t, e = (px * bn[0] + py * bn[1]) / wv, ae = Math.abs(e);
    let s = ae < 0.14 ? 7 : ae < 0.5 ? (t < 0.6 ? 6 : 5) : ae < 0.84 ? (e > 0 ? 5 : 4) : 3; if (ae > 0.5 && ae < 0.56 && bay(x, y) < 0.5) s--; const hot = ae < 0.12 && t < 0.7; P(x, y, hot ? 'white' : 'fire', hot ? 0 : s); }
  for (let i = 0; i < 7; i++) { const t = 0.06 + i * 0.13, b = [b0[0] + (b1[0] - b0[0]) * t + bn[0] * (bw0 + (bw1 - bw0) * t) * 0.9, b0[1] + (b1[1] - b0[1]) * t + bn[1] * (bw0 + (bw1 - bw0) * t) * 0.9];
    tongue(R, b, nrmz([0.25, -1]), (22 + 30 * (1 - t) + 14 * hsh(i, f, 4)), 4 + 3 * (1 - t), f * 1.6 + i * 1.3); }
  embers(R, b0, nrmz([0.5, -1]), 50, 330, f, 13, 220);
  // 얼굴: 눈썹을 내려 모으고 · 눈은 좁혀 렌즈를 본다 · 입은 굳게 · 코밑 · 콧구멍(아래에서 보인다)
  const skin = (x, y) => { const r = at(x, y); return r && r[0] === 'skinX'; }, dk = (x, y, s) => skin(x, y) && P(x, y, 'skinX', s);
  for (let v = 0.38; v < 0.5; v += 0.004) for (let u = -0.38; u < 0.38; u += 0.004) { const p = hp(u, v), e = ((Math.abs(u) - 0.19) / 0.15) ** 2 + ((v - 0.455) / 0.045) ** 2; if (e < 1 && skin(p[0], p[1])) { const r = at(p[0], p[1]); P(p[0], p[1], 'skinX', Math.min(r[1], 2)); } }
  for (const sg of [-1, 1]) { const ec = [0.19 * sg, 0.47], ew = 0.17, eh = 0.035;
    for (let v = -0.05; v <= 0.05; v += 0.003) for (let u = -ew / 2; u <= ew / 2; u += 0.003) { const k = u / (ew / 2) * sg, top = -eh * Math.sqrt(Math.max(0, 1 - k * k)) * (1 - 0.3 * k), bot = eh * 0.5 * Math.sqrt(Math.max(0, 1 - k * k)); const p = hp(ec[0] + u, ec[1] + v);
      if (v < top - 0.014 || v > bot + 0.01) continue; if (v < top) { P(p[0], p[1], 'k', 0); continue; } if (v > bot) { dk(p[0], p[1], 2); continue; }
      const di = Math.hypot((u + 0.018 * sg) / 0.028, v / 0.03); P(p[0], p[1], di < 0.45 ? 'k' : di < 1 ? 'eyeY' : 'ashX', di < 0.45 ? 0 : di < 1 ? 1 : 3); }
    const c0 = hp(ec[0] - 0.012 * sg, ec[1] + 0.008); P(c0[0], c0[1], 'fire', 7);
    const br = sm([[0.07 * sg, 0.43], [0.18 * sg, 0.405], [0.31 * sg, 0.41]].map(p => hp(p[0], p[1])), 4, 1); stroke(br, 2.6 * K, 1.6 * K, (x, y) => P(x, y, 'hairX', 1));
    ln(hp(0.13 * sg, 0.515), hp(0.26 * sg, 0.51), (x, y) => dk(x, y, 6)); }
  for (const o of [-0.018, 0.018]) ln(hp(o, 0.37), hp(o * 0.6, 0.43), (x, y) => { if (skin(x, y)) { P(x, y, 'skinX', 2); P(x + 1, y, 'skinX', 5); } });
  // 코(아래에서: 콧망울 · 콧구멍 둘 · 밑면은 불을 받아 밝다)
  stroke(sm([hp(-0.08, 0.62), hp(0, 0.665), hp(0.08, 0.62)], 4, 1), 1.3, 1.0, (x, y) => dk(x, y, 6));
  for (const sg of [-1, 1]) { const p = hp(0.04 * sg, 0.635); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1 * sg, 0]]) P(p[0] + dx, p[1] + dy, 'skinX', 1); }
  ln(hp(0.02, 0.48), hp(0.04, 0.6), (x, y) => dk(x, y, 3));
  // 입: 굳게 다문 한 줄 · 아랫입술은 불을 받는다 · 입꼬리 조금 내려감
  stroke(sm([hp(-0.13, 0.765), hp(0, 0.755), hp(0.13, 0.765)], 4, 1), 1.2, 1.2, (x, y) => P(x, y, 'k', 0));
  stroke(sm([hp(-0.08, 0.785), hp(0.08, 0.785)], 3, 1), 1.0, 1.0, (x, y) => { const r = at(x, y); if (r && r[0] === 'hairX') P(x, y, 'skinX', 5); });
  // 흉터(왼뺨 · 화면 오른쪽) · 턱 깨물근
  { const q = sm([hp(0.22, 0.55), hp(0.27, 0.63), hp(0.3, 0.7)], 4, 1); stroke(q, 1.0, 0.8, (x, y) => { const r = at(x, y); if (r && r[0] === 'skinX') P(x, y, 'skinX', Math.min(7, r[1] + 2)); }); }
  // 몸의 테 줄(갬비슨 누빔 ∩ · 가슴 밑면)
  for (let k = 0; k < 4; k++) { const yb = 160 + k * 24; const q = []; for (let i = 0; i <= 10; i++) { const t = i / 10; q.push(X([220 + k * 6 + t * (216 - k * 14), yb - Math.sin(t * Math.PI) * 14])); }
    stroke(q, 0.7, 0.7, (x, y) => { const r = at(x, y); if (r && r[0] === 'coatX') P(x, y, 'coatX', Math.max(0, r[1] - 1)); }); }
  // 앞 테두리: 균열의 찢긴 입술(가장 어둡다 · 왼쪽 아래 · 오른쪽 위가 두껍다) · 안쪽 테 보라 · 늘어진 실
  const oc = [312, 176];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = Math.atan2(y - oc[1], x - oc[0]), rr = Math.hypot((x - oc[0]) / 380, (y - oc[1]) / 250);
    const heavy = Math.max(0, Math.cos(a - 1.2)) * 0.1 + Math.max(0, Math.cos(a + 0.75)) * 0.12, ai = Math.floor(a * 9 + 60), at2 = a * 9 + 60 - ai, sp = hsh(ai, 0, 61) > 0.7 ? Math.pow(at2 < 0.4 ? at2 / 0.4 : (1 - at2) / 0.6, 1.5) * (0.03 + 0.06 * hsh(ai, 1, 61)) : 0;
    const lim = 1 - heavy - sp - nz1(a * 4 + 9, 62) * 0.09;
    if (rr < lim - 0.03) continue; if (rr < lim - 0.014) { P(x, y, 'violX', bay(x, y) < 0.5 ? 4 : 3); continue; } if (rr < lim) { P(x, y, 'violX', 5); continue; } if (rr < lim + 0.05) { P(x, y, 'k', 0); continue; }
    const s2 = (rr - lim) > 0.2 ? 0 : (rr - lim) > 0.1 ? (bay(x, y) < 0.5 ? 0 : 1) : 1; P(x, y, 'violX', s2 + (hsh(x >> 1, y >> 1, 63 + f) > 0.996 ? 3 : 0)); }
  for (let i = 0; i < 4; i += 2) { const xa = 120 + i * 110 + hsh(i, 1, 64) * 40, ya = 8, len = 40 + hsh(i, 2, 64) * 60; thread(R, sm([[xa, ya], [xa + 6 + Math.sin(f + i) * 4, ya + len * 0.5], [xa + Math.sin(f * 0.8 + i) * 8, ya + len]], 6, 1), 2, 70 + i, 1); }
  return R.G;
}
// ── cu_hero(2): 열쇠 그림 · 보스 등장 한 장처럼 ─────────────────────────────────────
// 계획(art-direction): 생각 = 「절망의 빛을 등지고 선, 불붙은 사람」. 초점 = 두 눈(가장 밝은 둘째) · 날(가장 밝다). 값: 뒤 = 보랏빛 중간 밝기(그 앞에서 실루엣이 읽힌다) ·
//  인물 = 어둠 + 둘레 보라 테(뒤에서 오는 빛) · 얼굴과 날만 가장 밝다. 실눈 테스트: 밝은 보라 바탕 앞의 검은 V자 몸 · 그 안의 불 대각선 · 얼굴 한 점.
// 몸(figure-drawing): 무게는 왼다리(화면 오른쪽) — 그쪽 엉덩이가 높고 어깨는 낮다(늘어진 왼팔과 같은 쪽) · 오른다리(화면 왼쪽)는 렌즈 쪽으로 내디뎌 가장 크다 ·
//  S선: 내디딘 발 → 엉덩이(오른쪽으로) → 가슴(왼쪽으로) → 머리(조금 왼쪽으로 기울어 렌즈를 내려다본다). 가슴은 줄무늬가 아니라 덩이(가슴 두 덩이 · 배)와 당김 주름.
function heroK(fn, f) {
  const R = HR(W, H), { P, at, bump, ln, stroke, shape } = R;
  const K = fn === 'step' ? 1.07 : 1, O = [310, 380], X = p => [O[0] + (p[0] - O[0]) * K, O[1] + (p[1] - O[1]) * K], XS = pts => pts.map(X);
  const sw = Math.sin(f * 1.3) * 8, sw2 = Math.cos(f * 1.1) * 7;
  // 뒤: 균열의 빛이 그의 뒤에서 굴을 채운다 — 가운데 위가 가장 밝고 가장자리로 어두워진다 · 위 소실점에서 쏟아지는 빛살 · 가장자리는 바위
  const VP = [330, -60];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const g = 1 - Math.hypot((x - 330) / 380, (y - 120) / 300), ang = Math.atan2(x - VP[0], y - VP[1]);
    const ray = Math.sin(ang * 26 + nz1(ang * 8 + 3, 71) * 4 + f * 0.25), n = nz2(x / 30, y / 24, 72);
    let v = g * 3.6 + (ray > 0.8 ? 0.7 : 0) + (n - 0.5) * 0.6; const s = Math.floor(v + bay(x, y) - 0.5);
    if (g < 0.18) P(x, y, 'rock', n > 0.55 ? 1 : 0); else P(x, y, 'violX', Math.max(0, Math.min(3, s))); }
  // 떠도는 재(뒤) — 빛 속의 어두운 점들
  for (let i = 0; i < 70; i++) { const x = hsh(i, 1, 73) * W, y = ((hsh(i, 2, 73) * H) - f * 9 * (0.5 + hsh(i, 3, 73))) % H; P(x, (y + H) % H, 'violX', hsh(i, 4, 73) > 0.6 ? 4 : 1); }
  const cl = { fig: 1, amb: 0.0, line: 1 };
  // 망토: 어깨 뒤에서 화면 오른쪽으로 크게 휘날리는 찢긴 한 덩이 + 왼쪽 작은 자락
  shape(sm(XS([[236, 124], [300, 110], [380, 112], [470, 96 + sw], [560, 54 + sw], [650, 30], [664, 100], [604, 140 + sw], [670, 186], [604, 222 + sw2], [650, 286], [560, 292], [520, 336], [470, 300], [440, 210]]), 5), 'coatX', Object.assign({ round: 40, k: 0.95, amb: 0.04 }, cl));
  shape(sm(XS([[210, 140], [160, 150], [118 - sw2, 200], [150, 226], [122 - sw2, 276], [196, 256], [222, 206]]), 4), 'coatX', Object.assign({ round: 26, k: 0.95, amb: 0.04 }, cl));
  // 다리: 화면 왼쪽(오른다리)은 렌즈 쪽으로 내디뎌 가장 크다 · 화면 오른쪽(왼다리)이 무게를 받는다
  shape(sm(XS([[244, 262], [320, 270], [314, 322], [300, 400], [140, 400], [192, 318]]), 5), 'clothX', Object.assign({ round: 40, k: 1.35 }, cl));
  shape(sm(XS([[318, 266], [404, 254], [424, 310], [444, 400], [322, 400], [324, 320]]), 5), 'clothX', Object.assign({ round: 36, k: 1.35 }, cl));
  // 몸통(V · 갬비슨) · 가슴 두 덩이(아래에서 보아 밑면이 ∩로 둥글다) · 배
  shape(sm(XS([[200, 150], [250, 124], [300, 120], [362, 126], [420, 168], [434, 206], [414, 242], [398, 264], [300, 272], [248, 264], [232, 236], [210, 196]]), 5), 'coatX', Object.assign({ round: 44, k: 1.1 }, cl));
  shape(sm(XS([[250, 226], [300, 214], [356, 216], [396, 232], [392, 262], [300, 270], [252, 262]]), 5), 'coatX', Object.assign({ round: 20, k: 1.1, seam: 2 }, cl));
  shape(sm(XS([[222, 152], [270, 136], [306, 142], [308, 176], [296, 204], [256, 212], [226, 192]]), 5), 'coatX', Object.assign({ round: 26, k: 1.05, seam: 2 }, cl));
  shape(sm(XS([[310, 142], [360, 140], [410, 170], [414, 200], [396, 216], [346, 214], [312, 196]]), 5), 'coatX', Object.assign({ round: 26, k: 1.05, seam: 2 }, cl));
  // 허리띠(∩ · 무게 쪽 엉덩이가 높아 오른쪽이 올라간다) · 버클
  const belt = []; for (let i = 0; i <= 12; i++) { const t = i / 12; belt.push(X([248 + t * 152, 268 - Math.sin(t * Math.PI) * 12 - (t - 0.5) * 16])); }
  shape([...belt, ...belt.slice().reverse().map(p => [p[0], p[1] + 14 * K])], 'leathX', Object.assign({ round: 6, k: 1.0 }, cl));
  shape(sm(XS([[312, 250], [332, 249], [334, 268], [310, 269]]), 3), 'steelX', Object.assign({ round: 4, k: 0.9 }, cl));
  // 가슴 가로띠(오른어깨에서 왼허리로)
  shape(sm(XS([[214, 158], [234, 144], [420, 236], [404, 252]]), 3), 'leathX', Object.assign({ round: 6, k: 1.0 }, cl));
  // 왼어깨받이(화면 오른쪽 · 처진 어깨 · 테 ∩)
  shape(sm(XS([[384, 140], [430, 146], [458, 172], [452, 210], [420, 198], [390, 172]]), 4), 'steelX', Object.assign({ round: 14, k: 1.0 }, cl));
  // 늘어진 왼팔(화면 오른쪽): 처진 어깨에서 곧게 · 손은 풀려 손가락이 아래로
  const eR = X([448, 252]), wR = X([458, 322]);
  shape(limb(X([436, 186]), eR, 24, 20, 2, 3), 'coatX', Object.assign({ round: 14, k: 1.05 }, cl));
  shape(limb(eR, wR, 20, 16, 1, 4), 'coatX', Object.assign({ round: 12, k: 1.05 }, cl));
  shape(sm(XS([[444, 316], [470, 318], [474, 336], [446, 338]]), 3), 'skinX', Object.assign({ round: 8, k: 1.25 }, cl));
  for (const [a, b2, L2] of [[446, 0, 20], [454, 1, 24], [462, 1, 22], [470, 0, 16]]) shape(limb(X([a, 334]), X([a + 1 + b2, 334 + L2]), 3.6, 3, 0, 0), 'skinX', Object.assign({ round: 3, k: 1.25, seam: 2 }, cl));
  // 오른팔(화면 왼쪽): 어깨(삼각근) → 팔꿈치(바깥으로) → 손(배 앞 · 자루를 쥔다)
  const eL = X([158, 222]), hL = X([236, 240]);
  shape(sm(XS([[250, 130], [198, 134], [174, 164], [160, 212], [180, 230], [214, 200], [236, 160]]), 4), 'coatX', Object.assign({ round: 20, k: 1.05 }, cl));
  shape(limb(eL, hL, 24, 18, 5, 2), 'coatX', Object.assign({ round: 14, k: 1.0 }, cl));
  // 목 · 깃(∩) · 귀 둘 · 얼굴 · 수염 · 머리칼
  const HC = X([300, 76]), HH = 98 * K, hp = (u, v) => rotP(HC, -0.07)([u * HH * 0.92, (v - 0.5) * HH]);
  shape(sm([hp(-0.34, 0.7), hp(0.34, 0.7), X([350, 128]), X([300, 134]), X([252, 128])], 4), 'skinX', { fig: 1, amb: 0.0, round: 14, k: 1.1, line: 0 });
  { const q = []; for (let i = 0; i <= 10; i++) { const t = i / 10; q.push(X([236 + t * 132, 128 - Math.sin(t * Math.PI) * 12 + (t - 0.5) * 6])); } shape(sm([...q, X([376, 146]), X([300, 138]), X([228, 144])], 3), 'coatX', Object.assign({ round: 8, k: 1.0 }, cl)); }
  for (const sg of [-1, 1]) shape(sm([[0.43, 0.45], [0.49, 0.46], [0.5, 0.55], [0.47, 0.64], [0.42, 0.62]].map(p => hp(p[0] * sg, p[1])), 3), 'skinX', Object.assign({ round: 5, k: 1.1 }, cl));
  const face = [[0, 0], [0.3, 0.05], [0.42, 0.22], [0.45, 0.44], [0.42, 0.6], [0.36, 0.75], [0.22, 0.87], [0.08, 0.92], [0, 0.925], [-0.08, 0.92], [-0.22, 0.87], [-0.36, 0.75], [-0.42, 0.6], [-0.45, 0.44], [-0.42, 0.22], [-0.3, 0.05]];
  shape(sm(face.map(p => hp(p[0], p[1])), 4), 'skinX', Object.assign({ round: 18, k: 1.0 }, cl));
  shape(sm([[-0.4, 0.58], [-0.3, 0.68], [-0.14, 0.74], [0, 0.72], [0.14, 0.74], [0.3, 0.68], [0.4, 0.58], [0.37, 0.76], [0.22, 0.89], [0.08, 0.955], [0, 0.965], [-0.08, 0.955], [-0.22, 0.89], [-0.37, 0.76]].map(p => hp(p[0], p[1])), 4), 'hairX', { fig: 1, round: 8, amb: 0.08, k: 0.68, line: 0, pat: (x, y) => (hsh(x >> 1, y, 17) > 0.8 ? 0.12 : 0) });
  shape(sm([[-0.46, 0.4], [-0.47, 0.14], [-0.32, -0.04], [-0.06, -0.1], [0.14, -0.1], [0.36, -0.04], [0.5, 0.14], [0.47, 0.4], [0.41, 0.22], [0.26, 0.12], [0.06, 0.1], [-0.16, 0.12], [-0.36, 0.22]].map(p => hp(p[0], p[1])), 4), 'hairX', Object.assign({ round: 12, k: 0.9 }, cl));
  // 바람에 화면 오른쪽 뒤로 날리는 머리 다발 셋(실루엣에서 보인다)
  for (const [r0, t0, w] of []) shape(sm([[r0[0] - w, r0[1] + 0.04], t0, [r0[0] + w * 0.3, r0[1] + 0.1]].map(p => hp(p[0], p[1])), 4), 'hairX', { fig: 1, round: 5, amb: 0.03, k: 0.85, line: 1, seam: 1 });
  // 화혼제: 손에서 렌즈 쪽(왼쪽 아래 · 화면 밖)으로 화면을 가로지르는 긴 대각선 — 가까울수록 넓다
  const b0 = X([232, 252]), b1 = X([-50, 430]), bd = nrmz([b1[0] - b0[0], b1[1] - b0[1]]), bn = [-bd[1], bd[0]], bw0 = 12 * K, bw1 = 52 * K;
  const bld = shape([[b0[0] + bn[0] * bw0, b0[1] + bn[1] * bw0], [b1[0] + bn[0] * bw1, b1[1] + bn[1] * bw1], [b1[0] - bn[0] * bw1, b1[1] - bn[1] * bw1], [b0[0] - bn[0] * bw0, b0[1] - bn[1] * bw0]], 'steelX', { fig: 1, round: 4, line: 1, step: 0 });
  shape(limb([b0[0] + bd[0] * 14 + bn[0] * 30 * K, b0[1] + bd[1] * 14 + bn[1] * 30 * K], [b0[0] + bd[0] * 14 - bn[0] * 30 * K, b0[1] + bd[1] * 14 - bn[1] * 30 * K], 6 * K, 7 * K, 1, 1), 'steelX', Object.assign({ round: 5, k: 0.85 }, cl));
  // 주먹(손등 · 마디 넷 · 엄지가 위로)
  const fq = (a, b) => [hL[0] + bd[0] * a * K + bn[0] * b * K, hL[1] + bd[1] * a * K + bn[1] * b * K];
  shape(sm([fq(-20, -16), fq(6, -20), fq(16, -6), fq(14, 14), fq(-6, 18), fq(-22, 6)], 3), 'skinX', Object.assign({ round: 9, k: 1.05 }, cl));
  for (let i = 0; i < 4; i++) shape(limb(fq(-14 + i * 8, -14), fq(-16 + i * 8, 12), 4.4, 4, 0, 1), 'skinX', Object.assign({ round: 4, k: 1.05, seam: 2 }, cl));
  shape(limb(fq(-18, -18), fq(10, -10), 4.6, 4, 0, 0), 'skinX', Object.assign({ round: 4, k: 1.0, seam: 3 }, cl));
  R.paint({ amb: 0.03, lights: [{ x: X([120, 330])[0], y: X([120, 330])[1], z: 50, r: 520, s: 1.5, p: 1.35 }, { x: X([284, 170])[0], y: X([284, 170])[1], z: 80, r: 190, s: 1.9, p: 1.0 }],
    rim: [{ x: 330, y: -400, z: 0, r: 2000, th: 0.42, mat: 'violX', s0: 4, w: 3.2, out: 1 }, { x: 1100, y: 140, z: 0, r: 2000, th: 0.42, mat: 'violX', s0: 4, w: 3.2, out: 1 }, { x: -500, y: 40, z: 0, r: 2000, th: 0.62, mat: 'violX', s0: 3, w: 2.2, out: 1 }] });
  // 날의 불: 손 쪽이 가장 뜨겁고 흰 심이 길게 · 끝(렌즈 쪽)은 붉게 · 위쪽 날에서 불혀가 위로
  const BL = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (R.top[y * W + x] !== bld.id) continue; const px = x + 0.5 - b0[0], py = y + 0.5 - b0[1], t = (px * bd[0] + py * bd[1]) / BL, wv = bw0 + (bw1 - bw0) * t, e = (px * bn[0] + py * bn[1]) / wv, ae = Math.abs(e);
    let s = ae < 0.16 ? 7 : ae < 0.5 ? (t < 0.65 ? 6 : 5) : ae < 0.84 ? (e > 0 ? 5 : 4) : 3; if (ae > 0.5 && ae < 0.56 && bay(x, y) < 0.5) s--; if (ae > 0.84 && ae < 0.9 && bay(x, y) < 0.5) s++; const hot = ae < 0.14 && t < 0.8; P(x, y, hot ? 'white' : 'fire', hot ? 0 : s); }
  for (let i = 0; i < 8; i++) { const t = 0.05 + i * 0.12, b = [b0[0] + (b1[0] - b0[0]) * t + bn[0] * (bw0 + (bw1 - bw0) * t) * 0.9, b0[1] + (b1[1] - b0[1]) * t + bn[1] * (bw0 + (bw1 - bw0) * t) * 0.9];
    tongue(R, b, nrmz([0.35, -1]), (24 + 40 * (1 - t) * 0.6 + 26 * t + 12 * hsh(i, f, 4)), 4 + 5 * t, f * 1.6 + i * 1.3); }
  embers(R, b0, nrmz([0.6, -1]), 70, 360, f, 13, 260);
  // 얼굴: 아래에서 불을 받는다 — 눈썹을 내려 모으고, 좁힌 눈은 렌즈를 본다(눈마다 불빛 한 점) · 입은 굳게 · 콧구멍 · 흉터(왼뺨)
  const skin = (x, y) => { const r = at(x, y); return r && r[0] === 'skinX'; }, dk = (x, y, s) => skin(x, y) && P(x, y, 'skinX', s);
  for (let v = 0.38; v < 0.5; v += 0.003) for (let u = -0.38; u < 0.38; u += 0.003) { const p = hp(u, v), e = ((Math.abs(u) - 0.19) / 0.16) ** 2 + ((v - 0.45) / 0.05) ** 2; if (e < 1 && skin(p[0], p[1])) { const r = at(p[0], p[1]); P(p[0], p[1], 'skinX', Math.min(r[1], 2)); } }
  for (const sg of [-1, 1]) { const ec = [0.19 * sg, 0.475], ew = 0.2, eh = 0.045;
    for (let v = -0.06; v <= 0.06; v += 0.002) for (let u = -ew / 2; u <= ew / 2; u += 0.002) { const k = u / (ew / 2) * sg, top = -eh * Math.sqrt(Math.max(0, 1 - k * k)) * (1 - 0.35 * k), bot = eh * 0.5 * Math.sqrt(Math.max(0, 1 - k * k)); const p = hp(ec[0] + u, ec[1] + v);
      if (v < top - 0.016 || v > bot + 0.012) continue; if (v < top) { P(p[0], p[1], 'k', 0); continue; } if (v > bot) { dk(p[0], p[1], 3); continue; }
      const di = Math.hypot((u + 0.012 * sg) / 0.034, (v + 0.004) / 0.036); P(p[0], p[1], di < 0.4 ? 'k' : di < 1 ? 'eyeY' : 'ashX', di < 0.4 ? 0 : di < 1 ? (v > 0 ? 1 : 0) : 4); }
    const c0 = hp(ec[0] - 0.006 * sg, ec[1] + 0.012); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) P(c0[0] + dx, c0[1] + dy, 'fire', 7);
    const br = sm([[0.06 * sg, 0.425], [0.18 * sg, 0.4], [0.32 * sg, 0.405]].map(p => hp(p[0], p[1])), 4, 1); stroke(br, 3.2 * K, 2 * K, (x, y) => P(x, y, 'hairX', 0)); stroke(br.map(p => [p[0], p[1] + 3 * K]), 0.8, 0.8, (x, y) => dk(x, y, 6));
    ln(hp(0.12 * sg, 0.525), hp(0.27 * sg, 0.52), (x, y) => dk(x, y, 6)); }
  for (const o of [-0.02, 0.02]) ln(hp(o, 0.36), hp(o * 0.5, 0.43), (x, y) => { if (skin(x, y)) { P(x, y, 'skinX', 2); P(x + 1, y, 'skinX', 5); } });
  stroke(sm([hp(-0.03, 0.655), hp(0.03, 0.655)], 3, 1), 1.0, 1.0, (x, y) => dk(x, y, 7));
  for (const sg of [-1, 1]) { const p = hp(0.045 * sg, 0.64); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) P(p[0] + dx, p[1] + dy, 'skinX', 1); }
  ln(hp(0.02, 0.48), hp(0.045, 0.6), (x, y) => dk(x, y, 3));
  stroke(sm([hp(-0.14, 0.785), hp(-0.06, 0.765), hp(0.06, 0.765), hp(0.14, 0.79)], 4, 1), 1.3, 1.3, (x, y) => P(x, y, 'k', 0));
  stroke(sm([hp(-0.05, 0.795), hp(0.05, 0.795)], 3, 1), 0.9, 0.9, (x, y) => { const r = at(x, y); if (r && r[0] === 'hairX') P(x, y, 'skinX', 6); });
  { const q = sm([hp(0.22, 0.54), hp(0.27, 0.62), hp(0.31, 0.7)], 4, 1); stroke(q, 1.2, 0.9, (x, y) => { const r = at(x, y); if (r && r[0] === 'skinX') P(x, y, 'skinX', Math.min(7, r[1] + 2)); }); stroke(q.map(p => [p[0] - 1.5, p[1] + 1]), 0.6, 0.6, (x, y) => dk(x, y, 2)); }
  // 갬비슨 당김 주름: 무게 쪽 엉덩이에서 칼 쪽 어깨로(대각선 · 어두운 골 + 불 쪽 밝은 능선) · 가슴 밑 ∩
  for (const [a, b, c2] of [[[392, 250], [330, 214], [262, 176]], [[400, 226], [350, 196], [300, 168]], [[380, 262], [330, 240], [270, 228]]]) { const q = sm(XS([a, b, c2]), 6, 1);
    stroke(q, 1.2, 0.6, (x, y) => { const r = at(x, y); if (r && r[0] === 'coatX') P(x, y, 'coatX', Math.max(0, r[1] - 2)); }); stroke(q.map(p => [p[0] - 1.5, p[1] + 1.5]), 0.6, 0.5, (x, y) => { const r = at(x, y); if (r && r[0] === 'coatX') P(x, y, 'coatX', Math.min(6, r[1] + 1)); }); }
  // 앞 테두리: 균열의 찢긴 입술(두 모서리만 · 가장 어둡다) + 늘어진 실 둘
  const oc = [320, 180];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = Math.atan2(y - oc[1], x - oc[0]), rr = Math.hypot((x - oc[0]) / 400, (y - oc[1]) / 260);
    const heavy = Math.max(0, Math.cos(a + 2.4)) * 0.14 + Math.max(0, Math.cos(a - 0.6)) * 0.12, ai = Math.floor(a * 9 + 60), at2 = a * 9 + 60 - ai, sp = hsh(ai, 0, 61) > 0.7 ? Math.pow(at2 < 0.4 ? at2 / 0.4 : (1 - at2) / 0.6, 1.5) * (0.03 + 0.06 * hsh(ai, 1, 61)) : 0;
    const lim = 1.02 - heavy - sp - nz1(a * 4 + 9, 62) * 0.08;
    if (rr < lim - 0.024) continue; if (rr < lim) { P(x, y, 'violX', rr < lim - 0.012 ? 4 : 5); continue; } P(x, y, rr < lim + 0.05 ? 'k' : 'violX', 0); }
  for (let i = 0; i < 2; i++) { const xa = 80 + i * 470, len = 50 + i * 30; thread(R, sm([[xa, 0], [xa + 8 + Math.sin(f + i) * 5, len * 0.5], [xa + Math.sin(f * 0.8 + i) * 10, len]], 6, 1), 3, 70 + i, 1); }
  return R.G;
}
// ── 묶기 ──
function build() {
  const S = {};
  const fns = ['push', 'hold', 'drag', 'recover'];
  S.cu_clash = panelHR(fns.map((fn, i) => clash(fn, i * 2 + 1)), fns, 4, W, H);
  const hf = ['a', 'b', 'step'];
  S.cu_hero = panelHR(hf.map((fn, i) => heroK(fn, i * 2 + 1)), hf, 3, W, H);
  return S;
}
module.exports = { build };
