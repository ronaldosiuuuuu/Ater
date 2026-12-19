'use strict';
// cu_tear(고해상 640×360 · hi 2) — 6장 끝 「이벨의 눈물이…」 · 「뜨거웠다.」
// 기능: 둘의 거리(가까움 · 조용함). 위에서 내려다본 CU 투샷: 울란은 이벨의 무릎에 누워 화면 왼쪽 아래(정수리는 오른쪽 · 턱은 왼쪽 · 눈은 감았다).
// 이벨은 오른쪽 위에서 고개를 숙여 그를 내려다본다. 빛 하나 = 위쪽 굴 틈의 찬 밤빛(틈 너머 북극성 한 점). 따뜻한 것은 눈물이 닿은 자리 한 점뿐.
// 얼굴에 덩어리를 얹지 않는다: 눈 · 눈꺼풀 · 눈썹 · 수염 · 입은 선과 면으로, 코는 얼굴 높이의 1/5 이하. 이벨의 손은 그의 머리칼 위(얼굴을 덮지 않는다).
// fn: lap(눈물이 이벨 아래 눈꺼풀에 맺힘) · drop(떨어지는 한 방울) · warm(그의 뺨에 닿은 자리만 아주 작게 따뜻한 빛).
const { HR, sm, limb, hsh, panelHR } = require('./hr');
const W = 640, H = 360;
const rotP = (c, a) => p => { const s = Math.sin(a), co = Math.cos(a); return [c[0] + p[0] * co - p[1] * s, c[1] + p[0] * s + p[1] * co]; };
const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const bay = (x, y) => (B4[y & 3][x & 3] + 0.5) / 16;
const nz2 = (x, y, sd) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hsh(i, j, sd) * (1 - a) + hsh(i + 1, j, sd) * a) * (1 - b) + (hsh(i, j + 1, sd) * (1 - a) + hsh(i + 1, j + 1, sd) * a) * b; };

function tear(fn, f) {
  const R = HR(W, H), { P, at, bump, ln, stroke, shape } = R;
  // ── 뒤: 굴(거의 검정) · 위 왼쪽의 찢긴 틈 너머 밤하늘 · 북극성 ──
  const gapY = x => 40 + Math.sin(x / 23) * 9 + Math.sin(x / 7.3) * 4 + (hsh(x >> 3, 0, 81) - 0.5) * 8 - Math.max(0, 1 - Math.abs(x - 180) / 150) * 36;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const n = nz2(x / 34, y / 26, 82), gy = gapY(x);
    if (x > 40 && x < 330 && y < gy) { const d = (gy - y) / 60; P(x, y, 'tblue', 0); if (d < 0.25 && bay(x, y) < 0.5) P(x, y, 'violX', 1); continue; }
    if (x > 40 && x < 330 && y < gy + 3) { P(x, y, 'rock', 2); continue; }   // 틈 입술(빛을 받은 바위 테)
    const lit = Math.max(0, 1 - Math.hypot((x - 200) / 360, (y - 40) / 240)); P(x, y, 'rock', Math.max(0, Math.min(1, Math.floor(lit * 2.2 + (n - 0.5) * 0.8 + bay(x, y) * 0.5)))); }
  // 먼 별 몇 · 북극성(십자 반짝임)
  for (let i = 0; i < 14; i++) { const x = 60 + hsh(i, 1, 83) * 260, y = 4 + hsh(i, 2, 83) * 40; if (y < gapY(Math.round(x)) - 3) P(x, y, 'tblue', hsh(i, 3, 83) > 0.6 ? 2 : 1); }
  { const S = [150, 20], tw = f & 1 ? 1 : 0; P(S[0], S[1], 'white', 0); P(S[0] + 1, S[1], 'tblue', 3); P(S[0], S[1] + 1, 'tblue', 3); P(S[0] + 1, S[1] + 1, 'tblue', 3);
    for (let k = 2; k < 7 + tw * 2; k++) { const s = k < 4 ? 3 : 2; P(S[0] - k + 1, S[1], 'tblue', s); P(S[0] + k, S[1], 'tblue', s); P(S[0], S[1] - k + 1, 'tblue', s); P(S[0], S[1] + k, 'tblue', s); } }
  // 틈에서 내려오는 찬 빛줄기(아주 옅게 · 디더)
  for (let y = 40; y < H; y++) for (let x = 0; x < W; x++) { const c = 180 + (y - 40) * 0.55, w = 60 + (y - 40) * 0.5, e = Math.abs(x - c) / w; if (e > 1) continue; const r = at(x, y); if (r && r[0] === 'rock' && r[1] < 2 && bay(x, y) < (1 - e) * 0.35) P(x, y, 'rock', r[1] + 1); }

  const cl = { fig: 1, amb: 0.02, line: 1 };
  // 옆얼굴 틀: 왼쪽을 보는 선 얼굴(머리 높이 1 · 가운데 0) → 화면(회전 a · 크기 h · 가운데 c)
  const pf = (c, h, a) => (x, y) => { const s = Math.sin(a), co = Math.cos(a); return [c[0] + (x * co - y * s) * h, c[1] + (x * s + y * co) * h]; };
  const PL = (T, pts) => pts.map(p => T(p[0], p[1]));
  // ── 울란(누웠다: 얼굴은 위 · 정수리는 오른쪽 · 턱은 왼쪽) ──
  const UC = [330, 262], UH = 170, U = pf(UC, UH, Math.PI / 2);
  // 몸(망토) · 목: 화면 왼쪽으로 빠진다
  shape(sm([[-20, 248], [70, 238], [170, 256], [236, 286], [240, 340], [200, 380], [-20, 380]], 5), 'coatX', Object.assign({ round: 40, k: 1.1, max: 3 }, cl));
  shape(sm([[0, 296], [80, 278], [150, 300], [170, 360], [0, 360]], 5), 'coatX', Object.assign({ round: 26, k: 1.05, seam: 2, max: 3 }, cl));
  // ── 이벨: 무릎 · 몸통(오른쪽 · 앞으로 숙였다) ──
  shape(sm([[180, 360], [230, 330], [330, 316], [460, 312], [560, 318], [640, 330], [640, 360]], 5), 'dressX', Object.assign({ round: 40, k: 1.2, tilt: [0, -0.25] }, cl));
  shape(sm([[392, 150], [440, 136], [500, 150], [570, 200], [620, 280], [640, 340], [530, 330], [440, 312], [404, 260], [380, 200]], 5), 'dressX', Object.assign({ round: 46, k: 1.25 }, cl));
  // 이벨 뒷머리: 등으로 길게 떨어진다
  const IC = [318, 96], IH = 124, I = pf(IC, IH, -0.75);
  { const n = I(0.36, 0.2), t = I(0.3, -0.36); shape(sm([t, [t[0] + 40, t[1] + 10], [n[0] + 70, n[1] + 60], [n[0] + 84, n[1] + 150], [n[0] + 50, n[1] + 200], [n[0] + 20, n[1] + 130], [n[0] - 6, n[1] + 40], n], 5), 'hairIX', Object.assign({ round: 14, k: 0.95, pat: (x, y) => (Math.sin(x * 0.5 + y * 0.08) > 0.72 ? 0.12 : 0) }, cl)); }
  shape(sm(PL(I, [[-0.08, 0.4], [0.14, 0.3], [0.2, 0.72], [-0.02, 0.78]]), 3), 'skinN', { fig: 1, amb: 0.0, round: 12, k: 1.05, line: 0 });   // 이벨 목
  // 울란 목 · 얼굴 · 귀 · 머리칼 · 수염
  shape(sm(PL(U, [[-0.12, 0.44], [0.14, 0.32], [0.2, 0.78], [-0.1, 0.8]]), 3), 'skinN', { fig: 1, amb: 0.0, round: 16, k: 1.15, line: 0 });
  const faceU = [[-0.27, -0.34], [-0.33, -0.2], [-0.36, -0.06], [-0.33, 0.0], [-0.36, 0.045], [-0.415, 0.165], [-0.38, 0.2], [-0.36, 0.235], [-0.37, 0.27], [-0.35, 0.3], [-0.36, 0.33], [-0.35, 0.4], [-0.3, 0.5],
    [-0.1, 0.5], [0.04, 0.42], [0.13, 0.28], [0.17, 0.08], [0.13, -0.2], [-0.04, -0.36]];
  shape(sm(PL(U, faceU), 3), 'skinN', Object.assign({ round: 26, k: 1.0 }, cl));
  shape(sm(PL(U, [[0.03, 0.01], [0.1, -0.02], [0.14, 0.05], [0.13, 0.14], [0.06, 0.15], [0.05, 0.08]]), 3), 'skinN', Object.assign({ round: 5, k: 1.45, seam: 2 }, cl));   // 귀
  shape(sm(PL(U, [[-0.28, -0.32], [-0.2, -0.45], [0.02, -0.52], [0.26, -0.46], [0.42, -0.24], [0.47, 0.04], [0.42, 0.3], [0.26, 0.44], [0.17, 0.3], [0.17, 0.14], [0.12, 0.08], [0.11, -0.06], [0.04, -0.16], [-0.12, -0.28]]), 4), 'hairX',
    Object.assign({ round: 16, k: 1.0, max: 3, pat: (x, y) => (Math.sin(x * 0.45 + y * 0.2) > 0.75 ? 0.08 : 0) }, cl));
  // 수염: 광대 밑 · 턱 · 입 둘레(입술은 비운다)
  const lipU = (x, y) => { const q = [x - UC[0], y - UC[1]], lx = q[1] / UH, ly = -q[0] / UH; return !(lx < -0.31 && ly > 0.265 && ly < 0.335); };
  shape(sm(PL(U, [[-0.27, 0.1], [-0.33, 0.2], [-0.38, 0.235], [-0.385, 0.36], [-0.37, 0.48], [-0.3, 0.56], [-0.12, 0.56], [0.02, 0.48], [0.1, 0.34], [0.12, 0.2], [0.07, 0.17], [-0.02, 0.24], [-0.14, 0.24], [-0.22, 0.16]]), 4), 'hairX',
    { fig: 1, round: 8, amb: 0.04, k: 1.0, max: 3, line: 1, seam: 1, clip: lipU, pat: (x, y) => (Math.sin(x * 0.9 + y * 0.35) > 0.82 ? 0.08 : 0) });
  shape(sm([[176, 258], [214, 268], [238, 296], [236, 318], [200, 306], [170, 290]], 4), 'coatX', Object.assign({ round: 10, k: 1.1, seam: 2, max: 3 }, cl));   // 깃(목을 덮는다)
  // ── 이벨 머리(고개를 숙여 왼쪽 아래를 본다): 얼굴 · 머리칼(앞머리) · 앞으로 떨어지는 한 가닥 ──
  const faceI = [[-0.25, -0.36], [-0.31, -0.2], [-0.33, -0.06], [-0.305, 0.0], [-0.325, 0.05], [-0.385, 0.165], [-0.345, 0.2], [-0.33, 0.235], [-0.345, 0.27], [-0.32, 0.3], [-0.335, 0.335], [-0.31, 0.4], [-0.25, 0.47],
    [-0.1, 0.49], [0.05, 0.4], [0.14, 0.22], [0.16, 0.0], [0.1, -0.25], [-0.05, -0.38]];
  shape(sm(PL(I, faceI), 3), 'skinN', Object.assign({ round: 22, k: 0.95 }, cl));
  shape(sm(PL(I, [[-0.3, -0.16], [-0.3, -0.34], [-0.14, -0.5], [0.12, -0.52], [0.36, -0.36], [0.46, -0.08], [0.42, 0.22], [0.3, 0.4], [0.16, 0.3], [0.13, 0.04], [0.06, -0.16], [-0.1, -0.24], [-0.2, -0.2]]), 4), 'hairIX',
    Object.assign({ round: 14, k: 0.9, pat: (x, y) => (Math.sin(x * 0.4 - y * 0.3) > 0.75 ? 0.12 : 0) }, cl));
  // ── 이벨의 팔 · 손: 어깨에서 그의 정수리 쪽 머리칼 위로(손가락은 풀려 이마 쪽을 향한다 · 얼굴은 덮지 않는다) ──
  const sh0 = [438, 196], el = [450, 262], wr = [404, 262];
  shape(limb(sh0, el, 20, 16, 3, 2), 'dressX', Object.assign({ round: 14, k: 1.15 }, cl));
  shape(limb(el, wr, 15, 10, 2, 3), 'dressX', Object.assign({ round: 12, k: 1.15 }, cl));
  const hd = [-0.96, -0.28], hn = [0.28, -0.96], hq = (a, b) => [wr[0] + hd[0] * a + hn[0] * b, wr[1] + hd[1] * a + hn[1] * b];
  shape(sm([hq(-4, -11), hq(18, -13), hq(28, -6), hq(28, 9), hq(12, 12), hq(-4, 9)], 3), 'skinN', Object.assign({ round: 8, k: 1.0 }, cl));
  for (const [o, L2, bend] of [[-8.5, 22, 3], [-2, 26, 3.5], [4.5, 24, 3.5], [10, 18, 3]]) { const a = hq(26, o), m = hq(26 + L2 * 0.55, o + bend), b = hq(26 + L2, o + bend * 2.4);
    shape(limb(a, m, 3.4, 3.1, 0, 0, 6), 'skinN', Object.assign({ round: 3.5, k: 1.0, seam: 2 }, cl)); shape(limb(m, b, 3.1, 2.6, 0, 0, 6), 'skinN', Object.assign({ round: 3, k: 1.0, seam: 2 }, cl)); }
  shape(limb(hq(4, -12), hq(20, -20), 4.0, 3.2, 0, 0, 6), 'skinN', Object.assign({ round: 4, k: 1.0, seam: 2 }, cl));   // 엄지(위)
  // ── 칠하기: 위 왼쪽 굴 틈의 찬 빛 · 아주 옅은 반사 ──
  R.paint({ amb: 0.05, lights: [{ x: 200, y: -40, z: 140, r: 600, s: 2.1, p: 0.95 }, { x: 330, y: 330, z: 120, r: 220, s: 0.25, p: 1.2 }],
    rim: [{ x: 150, y: -300, z: 0, r: 2000, th: 0.5, mat: 'tblue', s0: 1, w: 2.0, out: 1 }] });

  const skinAt = (x, y) => { const r = at(x, y); return r && r[0] === 'skinN'; }, dk = (x, y, s) => skinAt(x, y) && P(x, y, 'skinN', s);
  const ls = (T, pts) => sm(PL(T, pts), 4, 1);
  // ── 울란: 감은 눈(눈꺼풀 곡선 · 앞으로 내린 속눈썹) · 눈두덩 그늘 · 눈썹 · 광대 밑 그늘 · 입술 · 흉터 · 귓속 ──
  stroke(ls(U, [[-0.315, 0.004], [-0.29, 0.02], [-0.255, 0.026], [-0.22, 0.018]]), 1.3, 1.0, (x, y) => P(x, y, 'k', 0));
  for (const [x0, l] of [[-0.31, 0.03], [-0.295, 0.034], [-0.28, 0.03]]) ln(U(x0, 0.014), U(x0 - 0.02, 0.014 + l), (x, y) => P(x, y, 'k', 0));
  stroke(ls(U, [[-0.3, -0.012], [-0.265, -0.004], [-0.235, -0.006]]), 0.6, 0.6, (x, y) => dk(x, y, 4));   // 눈꺼풀 둥근 면의 빛
  stroke(ls(U, [[-0.335, -0.06], [-0.3, -0.075], [-0.26, -0.074], [-0.22, -0.064]]), 1.8, 0.8, (x, y) => P(x, y, 'hairX', 1));
  stroke(ls(U, [[-0.27, 0.12], [-0.18, 0.15], [-0.08, 0.16]]), 1.0, 0.6, (x, y) => dk(x, y, 2));
  stroke(ls(U, [[-0.36, 0.3], [-0.31, 0.302], [-0.28, 0.298]]), 0.9, 0.9, (x, y) => P(x, y, 'skinN', 1));   // 다문 입
  stroke(ls(U, [[-0.35, 0.318], [-0.31, 0.322]]), 0.6, 0.6, (x, y) => { if (skinAt(x, y)) P(x, y, 'skinN', 6); });
  stroke(ls(U, [[-0.33, 0.05], [-0.33, 0.12], [-0.38, 0.19]]), 0.6, 0.6, (x, y) => { if (skinAt(x, y)) P(x, y, 'skinN', 7); });   // 콧날 빛
  { const p = U(-0.375, 0.19); P(p[0], p[1], 'skinN', 1); P(p[0] + 1, p[1], 'skinN', 2); }   // 콧구멍
  stroke(ls(U, [[-0.2, 0.04], [-0.17, 0.11], [-0.15, 0.17]]), 0.9, 0.7, (x, y) => { const r = at(x, y); if (r && r[0] === 'skinN') P(x, y, 'skinN', Math.min(7, r[1] + 2)); });   // 흉터
  stroke(ls(U, [[0.06, 0.03], [0.11, 0.02], [0.125, 0.08], [0.1, 0.13]]), 0.8, 0.8, (x, y) => dk(x, y, 1)); stroke(ls(U, [[0.075, 0.07], [0.09, 0.1]]), 0.7, 0.7, (x, y) => dk(x, y, 1));   // 귓속
  stroke(ls(U, [[-0.28, -0.34], [-0.2, -0.3], [-0.12, -0.28]]), 0.7, 0.7, (x, y) => { const r = at(x, y); if (r && r[0] === 'hairX') P(x, y, 'hairX', 3); });
  // ── 이벨: 내리깐 눈(무거운 윗꺼풀 · 아래쪽 눈동자 쐐기 · 젖은 아래 테) · 안쪽이 들린 눈썹 · 떨리는 입 ──
  { const sock = []; for (let y = -0.05; y <= 0.05; y += 0.002) for (let x = -0.31; x <= -0.15; x += 0.002) { const e = ((x + 0.23) / 0.08) ** 2 + ((y + 0.005) / 0.045) ** 2; if (e > 1) continue; const p = I(x, y), r = at(p[0], p[1]); if (r && r[0] === 'skinN') P(p[0], p[1], 'skinN', Math.max(1, r[1] - 1)); } }
  for (let y = 0.0; y <= 0.04; y += 0.0015) for (let x = -0.3; x <= -0.2; x += 0.0015) { const t = (x + 0.3) / 0.1, top = 0.012 + t * 0.004, bot = 0.036 - t * 0.012; if (y < top || y > bot) continue; const p = I(x, y);
    P(p[0], p[1], x < -0.27 ? 'hairIX' : 'ashX', x < -0.27 ? 1 : 4); }
  stroke(ls(I, [[-0.305, 0.012], [-0.27, 0.006], [-0.235, 0.008], [-0.2, 0.016]]), 1.6, 1.2, (x, y) => P(x, y, 'k', 0));
  for (const [x0, l] of [[-0.3, 0.032], [-0.285, 0.036], [-0.27, 0.032]]) ln(I(x0, 0.012), I(x0 - 0.016, 0.012 + l), (x, y) => P(x, y, 'k', 0));
  stroke(ls(I, [[-0.3, 0.04], [-0.26, 0.038], [-0.22, 0.03]]), 0.6, 0.6, (x, y) => P(x, y, 'tblue', 2));   // 젖은 아래 테
  { const p = I(-0.285, 0.024); P(p[0], p[1], 'white', 0); }
  stroke(ls(I, [[-0.325, -0.09], [-0.28, -0.08], [-0.22, -0.066], [-0.16, -0.06]]), 1.8, 1.0, (x, y) => P(x, y, 'hairIX', 1));
  stroke(ls(I, [[-0.32, 0.3], [-0.285, 0.304], [-0.26, 0.3]]), 0.8, 0.8, (x, y) => P(x, y, 'skinN', 1));
  stroke(ls(I, [[-0.32, 0.322], [-0.29, 0.326]]), 0.6, 0.6, (x, y) => { if (skinAt(x, y)) P(x, y, 'skinN', 7); });
  stroke(ls(I, [[-0.31, 0.06], [-0.32, 0.13], [-0.36, 0.18]]), 0.6, 0.6, (x, y) => { if (skinAt(x, y)) P(x, y, 'skinN', 7); });
  { const p = I(-0.345, 0.19); P(p[0], p[1], 'skinN', 2); }
  stroke(ls(I, [[-0.22, 0.12], [-0.14, 0.16]]), 0.6, 0.6, (x, y) => dk(x, y, 5));   // 볼 빛
  // 이벨 머리칼 결: 정수리에서 뒤 · 아래로 흐르는 어두운 결 몇 + 앞머리 끝을 갈라 놓는다
  for (let i = 0; i < 9; i++) { const a0 = -0.26 + i * 0.075, q = ls(I, [[a0, -0.48 + Math.abs(a0) * 0.2], [a0 + 0.06, -0.3], [a0 + 0.16, -0.1], [a0 + 0.24, 0.1]]);
    stroke(q, 0.7, 0.5, (x, y) => { const r = at(x, y); if (r && r[0] === 'hairIX') P(x, y, 'hairIX', Math.max(0, r[1] - 2)); }); }
  { const r0 = I(0.36, 0.2); for (let i = 0; i < 6; i++) { const x0 = r0[0] + 8 + i * 11; ln([x0, r0[1] + 10 + i * 4], [x0 + 6 + i * 2, r0[1] + 150 + i * 6], (x, y) => { const r = at(x, y); if (r && r[0] === 'hairIX') P(x, y, 'hairIX', Math.max(0, r[1] - 2)); }); } }
  // ── 눈물: 이벨의 눈 → 턱 끝에서 떨어져 → 그의 뺨 ──
  const eye = I(-0.26, 0.042).map(Math.round), chin = I(-0.27, 0.48).map(Math.round), cheek = U(-0.2, 0.2).map(Math.round);
  const drop = (c, r, st) => { for (let y = Math.floor(-r * st) - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) { const yy = y < 0 ? y / st : y, d = Math.hypot(x, yy) / r; if (d > 1) continue;
      P(c[0] + x, c[1] + y, 'tblue', d > 0.78 ? 1 : (x < 0 && yy < 0) ? 4 : d < 0.45 ? 2 : 3); } P(c[0] - Math.round(r * 0.4), c[1] - Math.round(r * 0.2), 'white', 0); };
  if (fn === 'lap') { drop([eye[0] - 1, eye[1] + 3], 2.6, 1.5); }
  if (fn === 'drop') { ln(eye, chin, (x, y, t) => { if (skinAt(x, y) && t > 0.1) P(x, y, 'tblue', 2); });   // 볼을 타고 내려온 자국
    const m = [chin[0] + (cheek[0] - chin[0]) * 0.6, chin[1] + (cheek[1] - chin[1]) * 0.6]; drop(m.map(Math.round), 3.6, 2.4);
    for (let i = 1; i < 5; i++) P(m[0] - (cheek[0] - chin[0]) * 0.07 * i, m[1] - (cheek[1] - chin[1]) * 0.07 * i - 6, 'tblue', i % 2 ? 2 : 1); }
  if (fn === 'warm') { ln(eye, chin, (x, y, t) => { if (skinAt(x, y) && t > 0.1) P(x, y, 'tblue', 1); });
    for (let y = -5; y <= 5; y++) for (let x = -7; x <= 7; x++) { const d = Math.hypot(x / 7, y / 5); if (d > 1) continue; const X = cheek[0] + x, Y = cheek[1] + y; if (!skinAt(X, Y)) continue;
      if (d < 0.3) P(X, Y, 'tblue', d < 0.15 ? 3 : 2); else if (bay(X, Y) < (1 - d) * 1.1) P(X, Y, 'skinX', d < 0.65 ? 6 : 5); }
    P(cheek[0] - 1, cheek[1] - 1, 'white', 0);
    ln([cheek[0] + 2, cheek[1] + 3], [cheek[0] + 8, cheek[1] + 15], (x, y, t) => { if (skinAt(x, y)) P(x, y, 'tblue', t < 0.5 ? 2 : 1); }); }
  return { g: R.G, pts: { cheek, eye } };
}
function build() {
  const fns = ['lap', 'drop', 'warm']; const fr = fns.map((fn, i) => tear(fn, i));
  const S = { cu_tear: panelHR(fr.map(o => o.g), fns, 2, W, H) };
  return S;
}
module.exports = { build, tear };
