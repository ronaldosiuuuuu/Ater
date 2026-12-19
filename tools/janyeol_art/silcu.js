'use strict';
// 잔열 근접 패널(얼굴 · 사물) — 640×360(hi 2) · 실루엣 + 테빛(sil.js).
//   node tools/janyeol_art/silcu.js 출력폴더 [열쇠,열쇠…]   → 장마다 PNG와 검토 판
//
// 방향: 얼굴은 칠하지 않는다. 옆얼굴(또는 ¾)의 검은 덩어리에 빛 하나가 이마 · 코 · 입술 · 턱 줄을 긋고,
//   눈에는 빛 한 점 · 눈물 한 줄 · 이 한 줄만 손으로 찍는다. 빛깔 하나 = 그 장면의 감정(불 = 잔열 · 보라 = 균열 · 찬 새벽 = 끝).
//   바탕은 넓은 띠 번짐(낟알 없음) → 휴대폰 자료가 작다. 장 사이는 작은 차이만 둔다(같은 구도).
// 옛 cuts*.js · cutear.js의 같은 열쇠를 덮어쓴다(장 이름은 대본이 부르는 그대로).
const { Sil, hsh, fbm, bay, review, savePng, panel, R2 } = require('./sil');
const RN = Object.keys(R2);
const W = 640, H = 360, TAU = Math.PI * 2;
const MAT = new Set(['skin', 'skinC', 'hairK', 'hairR', 'hairB', 'hairL', 'hairW', 'cloak', 'cloth', 'coatR', 'dress', 'leath', 'robe', 'wood', 'iron', 'steel']);

// 빛을 걸고 테를 긋는다. 빛의 mat:1 = 재질 제 램프의 밝은 단으로(불빛 · 새벽빛), 아니면 빛 램프 그대로(균열 보라)
function lightUp(p, lights) {
  for (const [n, L] of Object.entries(lights)) p.light(n, L);
  for (const s of p.sh) if (s && s.c >= 0) { const nm = s.mat || RN[s.c >> 3]; if (!MAT.has(nm)) continue; s.ramps = s.ramps || {}; for (const [n, L] of Object.entries(lights)) if (L.mat) s.ramps[n] = nm; }
  p.rims();
}

// ── 옆얼굴 머리 · 어깨(오른쪽을 보는 단위 좌표: 머리 높이 1 · 귀 근처가 0,0) ──
// o: x,y(설계 칸) · u(머리 높이) · f(+1 오른쪽을 본다 · −1 왼쪽) · tilt(+ = 고개 숙임) · m(입 벌림 0~1) · hair · hr(머리 램프) · beard · br · cloth · hood · ear · body
// 사람마다의 옆얼굴(단위: 머리 높이). sk 뒤통수 깊이 · cr 정수리 높이 · bw 눈썹뼈 · nl 코 길이 · nh 매부리 · nb 코끝 처짐 · lp 입술 · cj 턱 내밂 · jd 턱 아래 깊이 · jw 턱각(뒤로) · nk 목 굵기 · eb 눈썹 높이(표정: + 내려감 · − 올라감)
const PROF = {
  ulan:  { sk: 1.00, cr: 1.00, bw: 0.03, nl: 0.02, nh: 0.01, nb: 0.00, lp: 0.00, cj: 0.02, jd: 0.02, jw: 0.02, nk: 0.05 },
  yor:   { sk: 0.94, cr: 1.04, bw: 0.02, nl: 0.06, nh: 0.05, nb: 0.03, lp: -0.01, cj: -0.01, jd: -0.03, jw: -0.02, nk: -0.04 },
  dorn:  { sk: 1.06, cr: 0.92, bw: 0.05, nl: 0.00, nh: 0.00, nb: 0.03, lp: 0.01, cj: 0.06, jd: 0.07, jw: 0.08, nk: 0.14 },
  mira:  { sk: 0.98, cr: 1.02, bw: 0.00, nl: 0.04, nh: 0.00, nb: -0.01, lp: 0.02, cj: 0.01, jd: -0.02, jw: -0.02, nk: -0.06 },
  fei:   { sk: 1.08, cr: 1.10, bw: -0.03, nl: -0.06, nh: -0.01, nb: -0.02, lp: 0.01, cj: -0.05, jd: -0.04, jw: -0.04, nk: -0.06, round: 1 },
  boss:  { sk: 1.05, cr: 0.98, bw: 0.05, nl: 0.03, nh: 0.02, nb: 0.02, lp: 0.00, cj: 0.03, jd: 0.03, jw: 0.05, nk: 0.09 },
  noin:  { sk: 0.96, cr: 1.02, bw: 0.04, nl: 0.07, nh: 0.04, nb: 0.04, lp: -0.03, cj: 0.04, jd: -0.04, jw: -0.05, nk: -0.08 },
  ibel:  { sk: 1.06, cr: 1.06, bw: -0.02, nl: -0.04, nh: -0.01, nb: -0.01, lp: 0.01, cj: -0.03, jd: -0.03, jw: -0.04, nk: -0.06, round: 1 },
  ibelA: { sk: 1.00, cr: 1.00, bw: 0.00, nl: 0.01, nh: 0.00, nb: 0.00, lp: 0.01, cj: 0.00, jd: -0.01, jw: -0.01, nk: -0.03 },
};
const FACE = (m, q, eb = 0) => [[-0.40 * q.sk, -0.04], ['s', -0.37 * q.sk, -0.32 * q.cr], ['s', -0.16, -0.52 * q.cr], [0.10, -0.53 * q.cr], ['s', 0.29 - (q.round ? 0.02 : 0), -0.41 * q.cr + (q.round ? -0.03 : 0)],
  [0.37 + q.bw, -0.235 + eb * 0.5], [0.40 + q.bw, -0.16 + eb], [0.35, -0.10 + eb * 0.4], [0.37 + q.nh * 0.4, -0.05], ...(q.nh > 0.02 ? [[0.42 + q.nh, -0.01]] : []),
  [0.48 + q.nl, 0.08 + q.nb], [0.475 + q.nl, 0.115 + q.nb], [0.43, 0.135 + q.nb * 0.5], [0.42, 0.17], [0.445 + q.lp, 0.20], [0.415, 0.225 + m * 0.02], [0.44 + q.lp, 0.26 + m], [0.39 + q.cj * 0.5, 0.30 + m],
  ...(q.round ? [['s', 0.42 + q.cj, 0.36 + m], ['s', 0.30, 0.44 + m]] : [[0.42 + q.cj, 0.37 + m + q.jd * 0.3], ['s', 0.34 + q.cj * 0.6, 0.45 + m + q.jd]]),
  [0.10 - q.jw, 0.46 + m * 0.6 + q.jd], [0.16 + q.nk * 0.5, 0.80], [-0.24 - q.nk, 0.80], ['s', -0.25 - q.nk * 0.6, 0.5], ['s', -0.33 * q.sk, 0.24]];
const HAIR = {
  short: [[-0.44, 0.02], ['s', -0.43, -0.34], ['s', -0.22, -0.60], [0.06, -0.62], ['s', 0.28, -0.52], [0.36, -0.33], [0.22, -0.40], [0.10, -0.36], ['s', -0.06, -0.28], [-0.13, -0.08], [-0.27, 0.12]],
  messy: null,   // 아래 mess()가 만든다(작은 다발이 앞 · 위로 엇갈려 뻗친다)
  long: [[0.32, -0.30], ['s', 0.22, -0.58], ['s', -0.20, -0.62], ['s', -0.46, -0.30], [-0.52, 0.30], ['s', -0.50, 0.80], [-0.56, 1.25], [-0.16, 1.25], ['s', -0.20, 0.70], ['s', -0.16, 0.20], [-0.06, -0.10], ['s', 0.06, -0.33], [0.26, -0.36]],
  curly: null,   // 아래 curl()이 만든다
  grey: [[-0.43, 0.0], ['s', -0.42, -0.30], ['s', -0.26, -0.50], [-0.06, -0.54], [-0.02, -0.46], [-0.16, -0.40], ['s', -0.20, -0.20], [-0.16, 0.0], [-0.28, 0.14]],
  hood: [[0.46, -0.36], ['s', 0.30, -0.70], ['s', -0.20, -0.80], ['s', -0.62, -0.40], [-0.70, 0.30], ['s', -0.66, 0.90], [-0.70, 1.30], [0.30, 1.30], ['s', 0.18, 0.80], [0.20, 0.48], ['s', 0.10, 0.10], [0.16, -0.24], ['s', 0.30, -0.46], [0.50, -0.30]],
};
const curl = () => { const pts = []; for (let i = 0; i <= 15; i++) { const a = Math.PI * 0.95 + i / 15 * Math.PI * 1.05, r = 0.56 + (i % 2) * 0.08; pts.push([Math.cos(a) * r * 0.9 - 0.02, Math.sin(a) * r * 0.95 - 0.06]); }
  return pts.concat([[0.30, -0.30], [0.12, -0.34], ['s', -0.06, -0.26], [-0.14, -0.04], [-0.28, 0.16], [-0.46, 0.12]]); };
const mess = () => { const pts = [[-0.30, 0.16], [-0.46, 0.10]]; const N = 13;
  for (let i = 0; i <= N; i++) { const t = i / N, a = Math.PI * (0.92 + t * 1.02), r = (i % 2 ? 0.58 : 0.66 + 0.08 * Math.sin(i * 2.3)), lean = 0.10 * t;
    pts.push([Math.cos(a) * r * 0.86 + lean - 0.02, Math.sin(a) * r - 0.05]); if (i % 2 === 0 && i < N) pts.push([Math.cos(a + 0.06) * (r - 0.12) * 0.86 + lean + 0.03, Math.sin(a + 0.06) * (r - 0.12) - 0.05]); }
  return pts.concat([[0.40, -0.30], [0.30, -0.26], [0.34, -0.17], [0.22, -0.25], [0.08, -0.31], ['s', -0.06, -0.24], [-0.14, -0.04]]); };
const BEARD = {
  short: m => [[-0.10, 0.04], [0.04, 0.24], [0.30, 0.30], [0.36, 0.25 + m * 0.4], [0.45, 0.27 + m], [0.43, 0.40 + m], ['s', 0.34, 0.52 + m], [0.10, 0.50 + m * 0.6], ['s', -0.08, 0.32]],
  big: m => [[-0.12, 0.0], [0.06, 0.22], [0.30, 0.28], [0.38, 0.24 + m * 0.4], [0.47, 0.28 + m], [0.50, 0.40 + m], [0.55, 0.52 + m], [0.49, 0.56 + m], [0.53, 0.68 + m], [0.44, 0.70 + m], [0.42, 0.84 + m], [0.33, 0.76 + m], [0.26, 0.86 + m], [0.20, 0.72], ['s', 0.06, 0.62], ['s', -0.08, 0.44], [-0.16, 0.20]],
  long: m => [[-0.06, 0.06], [0.08, 0.24], [0.32, 0.30], [0.40, 0.24 + m * 0.4], [0.47, 0.28 + m], [0.46, 0.50 + m], ['s', 0.40, 0.86 + m], [0.30, 1.16 + m], [0.22, 1.0], ['s', 0.06, 0.70], [-0.06, 0.40]],
};
function head(p, o) {
  const f = o.f || 1, u = o.u, ca = Math.cos(o.tilt || 0), sa = Math.sin(o.tilt || 0), m = o.m || 0, g = o.g || 'head';
  const T = q => { const x = q[0] * ca - q[1] * sa, y = q[0] * sa + q[1] * ca; return [o.x + f * x * u, o.y + y * u]; };
  const TS = spec => spec.map(q => (q[0] === 's' ? ['s', ...T([q[1], q[2]])] : T(q)));
  const B = (spec, c, x = {}) => p.blob(TS(spec), c, Object.assign({ g }, x));
  if (o.body !== false) {   // 어깨 · 가슴(머리와 따로 테를 받는다)
    const bx = o.bx || 0; const BT = q => [o.x + f * (q[0] + bx) * u, o.y + q[1] * u];
    p.blob([[-1.0, 2.2], ['s', -0.95, 1.1], ['s', -0.62, 0.74], [-0.24, 0.56], [0.18, 0.60], ['s', 0.58, 0.78], ['s', 0.88, 1.2], [1.0, 2.2]].map(q => (q[0] === 's' ? ['s', ...BT([q[1], q[2]])] : BT(q))), [o.cloth || 'cloth', 0], { g: 'body', rw: 0.8 });
  }
  const q = PROF[o.who || 'ulan'] || PROF.ulan, eb = o.eb || 0;
  B(FACE(m, q, eb), [o.skin || 'skin', 0]);
  if (o.hair === 'messy' || o.hair === 'tuft') {   // 헝클어진 머리: 둥근 바탕 위에 굵기가 다른 다발들이 제각기 뻗친다(지그재그 테두리가 아니라 다발)
    B([[-0.44 * q.sk, 0.08], ['s', -0.46 * q.sk, -0.30], ['s', -0.24, -0.60 * q.cr], [0.06, -0.62 * q.cr], ['s', 0.28, -0.50], [0.36, -0.30], [0.22, -0.36], ['s', 0.04, -0.33], [-0.12, -0.10], [-0.28, 0.14]], ['hairK', 0], { mat: o.hr || 'hairK' });
    // 다발은 고르게 둘러 세우지 않는다: 뒤로 쓸린 굵은 덩이 셋 · 정수리에서 엇갈린 둘 · 이마로 흘러내린 앞머리 둘(길이 · 굵기가 다 다르다)
    const TU = [[-0.40, -0.22, -2.85, 0.34, 0.20], [-0.30, -0.46, -2.45, 0.28, 0.18], [-0.44, 0.02, -2.95, 0.22, 0.12],
      [-0.08, -0.60, -2.05, 0.18, 0.13], [0.06, -0.60, -1.30, 0.12, 0.09],
      [0.20, -0.50, 0.55, 0.22, 0.12], [0.30, -0.40, 1.05, 0.16, 0.08]];
    TU.forEach(([x, y, a, l, w], i) => { const bend = (i < 5 ? 0.32 : -0.25) * (0.7 + 0.3 * hsh(i, 1, 171)), L2 = l * (0.85 + 0.2 * hsh(i, 2, 171));
      const m1 = [x + Math.cos(a) * L2 * 0.5, y + Math.sin(a) * L2 * 0.5], e = [x + Math.cos(a + bend) * L2, y + Math.sin(a + bend) * L2];
      p.stroke([T([x * 0.9, y * 0.9]), ['s', ...T(m1)], T(e)], w * u * 1.25, 0.05 * u, ['hairK', 0], { curve: 1, g, mat: o.hr || 'hairK' }); });
  } else if (o.hair === 'curly') {   // 곱슬: 둥근 바탕 + 작은 둥근 덩이들
    B([[-0.44 * q.sk, 0.10], ['s', -0.48 * q.sk, -0.30], ['s', -0.24, -0.62 * q.cr], [0.06, -0.64 * q.cr], ['s', 0.28, -0.52], [0.34, -0.32], [0.20, -0.36], ['s', 0.04, -0.32], [-0.12, -0.08], [-0.28, 0.14]], ['hairK', 0], { mat: o.hr || 'hairK' });
    for (let i = 0; i < 12; i++) { const a = Math.PI * (0.95 + i / 11 * 0.82), r = 0.6 + 0.04 * hsh(i, 1, 173), cc = T([Math.cos(a) * r * 0.86 + 0.0, Math.sin(a) * r * 0.98 - 0.06]), rr = (0.085 + 0.03 * hsh(i, 2, 173)) * u;
      p.ell(cc[0], cc[1], rr, rr * 0.9, ['hairK', 0], { g, mat: o.hr || 'hairK' }); }
  } else if (o.hair) B(HAIR[o.hair], [o.hair === 'hood' ? (o.hr || 'robe') : 'hairK', 0], { mat: o.hr || 'hairK' });
  if (o.ear) B([[-0.10, -0.06], ['s', -0.02, -0.08], [0.0, 0.04], ['s', -0.04, 0.14], [-0.12, 0.10]], [o.skin || 'skin', 0]);
  if (o.beard) B(BEARD[o.beard](m), ['hairK', 0], { mat: o.br || o.hr || 'hairK' });
  return { T, f, u, q, eb, eye: T([0.29, -0.10 + eb * 0.3]), mouth: T([0.42, 0.235 + m * 0.5]), nose: T([0.47, 0.06]), cheek: T([0.24, 0.08]), brow: T([0.30, -0.19]) };
}
// 눈(손으로 찍는다 · 출력 칸): open · narrow · closed · wide. 빛 한 점 gl = [램프,단]
function eye(p, h, kind, gl, o = {}) {
  const k = o.k || (h.u >= 90 ? 3 : h.u >= 60 ? 2 : 1), M = { d: ['hairK', 0], w: ['eye', 1], g: gl, l: o.lid || ['skin', 2], t: o.tear || ['snow', 5] };
  const R = { open: ['.dddd.', 'dwwgd.', '.lll..'], narrow: ['.ddddd', 'ddwgd.', '.ll...'], closed: ['......', 'ddddd.', '.lll..'], wide: ['.dddd.', 'dwwgdd', 'dwwwd.', '.lll..'], down: ['.ddddd', 'dddwg.', '.ll...'] }[kind];
  const rows = R.slice(); if (o.tear) rows.push('...t..', '...t..', '..tt..');
  const w = rows[0].length * k / p.S, x = h.f > 0 ? h.eye[0] - w * 0.6 : h.eye[0] - w * 0.4;
  p.stamp(x, h.eye[1] - k * 1.2 / p.S, rows, M, { k, flip: h.f < 0 });
}
// 눈썹: 빛이 닿는 아래 테 한 줄(표정이 실루엣 밖에서도 읽힌다). kind: flat · anger(안쪽이 내려감) · sad(안쪽이 올라감) · up(놀람)
function brow(p, h, kind, c, o = {}) {
  const dy = { flat: [0, 0], anger: [0.035, -0.02], sad: [-0.035, 0.015], up: [-0.03, -0.03] }[kind] || [0, 0];
  const a = h.T([0.36, -0.17 + h.eb * 0.6 + dy[0]]), b = h.T([0.20, -0.18 + h.eb * 0.4 + dy[1]]);
  p.stroke([a, b], (o.w || 0.045) * h.u, (o.w || 0.045) * h.u * 0.6, ['hairK', 0], { rim: false, air: 1 });
  const a2 = h.T([0.355, -0.155 + h.eb * 0.6 + dy[0]]), b2 = h.T([0.24, -0.163 + h.eb * 0.4 + dy[1] * 0.8]);
  p.stroke([a2, b2], Math.max(1 / p.S, 0.012 * h.u), 0.5 / p.S, c, { rim: false, air: 1 });
}
// 손: 손바닥 + 손가락 넷(손가락마다 따로 테를 받는다) + 엄지. kind: fist(말아 쥠) · open(펼침) · hook(시위를 건 갈고리) · drape(늘어뜨림)
//   (x,y) 손목 · ang 손이 뻗는 쪽 · s 크기(설계 칸 · 손 길이) · c 재질
function hand(p, x, y, ang, s, kind, c, o = {}) {
  const ca = Math.cos(ang), sa = Math.sin(ang), fl = o.flip ? -1 : 1, g0 = o.g || 'hand' + Math.round(x * 7 + y);
  const P = (u, v) => [x + (u * ca - v * fl * sa) * s, y + (u * sa + v * fl * ca) * s];   // u 손 길이 쪽 · v 엄지 쪽(−)
  p.blob([P(0, -0.22), ['s', ...P(0.22, -0.3)], P(0.5, -0.27), P(0.56, 0.0), P(0.52, 0.27), ['s', ...P(0.25, 0.3)], P(0, 0.2)], [c, 0], { g: g0 + 'p' });
  const F = [-0.2, -0.065, 0.075, 0.21], LN = [0.34, 0.38, 0.36, 0.28];
  F.forEach((v, i) => { let pts;
    if (kind === 'fist') pts = [P(0.48, v), ['s', ...P(0.64, v + 0.02)], P(0.62, v + 0.04), P(0.50, v + 0.06)];
    else if (kind === 'hook') pts = [P(0.48, v), ['s', ...P(0.70, v + 0.02)], P(0.76, v + 0.12)];
    else if (kind === 'drape') pts = [P(0.48, v), ['s', ...P(0.66, v + 0.05)], P(0.80, v + 0.16 + i * 0.02)];
    else pts = [P(0.48, v), P(0.50 + LN[i], v * (1.6 + 0.2 * i))];
    p.stroke(pts, 0.13 * s, kind === 'fist' ? 0.12 * s : 0.08 * s, [c, 0], { curve: 1, g: g0 + 'f' + i }); });
  const th = kind === 'open' ? [P(0.12, -0.24), ['s', ...P(0.30, -0.45)], P(0.46, -0.58)] : kind === 'fist' ? [P(0.12, -0.24), ['s', ...P(0.36, -0.36)], P(0.52, -0.28)] : [P(0.12, -0.24), ['s', ...P(0.32, -0.38)], P(0.48, -0.34)];
  p.stroke(th, 0.16 * s, 0.1 * s, [c, 0], { curve: 1, g: g0 + 't' });
  return P;
}
// 입: 다문 · 미소(입꼬리) · 이(악물거나 웃음) · 벌림 — 빛 쪽 한 줄만
function mouth(p, h, kind, o = {}) {
  const k = o.k || (h.u >= 90 ? 3 : h.u >= 60 ? 2 : 1), M = { k: ['mouth', 0], m: ['mouth', 2], t: o.teeth || ['mouth', 4], l: o.lip || ['skin', 3] };
  const R = { shut: ['kkkk.', '.ll..'], smile: ['...kk', 'kkkk.', '.ll..'], grin: ['..kkk', 'kttk.', '.ll..'], open: ['kkkk.', 'kmmk.', 'kkk..', '.ll..'] }[kind];
  const w = R[0].length * k / p.S, x = h.f > 0 ? h.mouth[0] - w * 0.85 : h.mouth[0] - w * 0.15;
  p.stamp(x, h.mouth[1] - k / p.S, R, M, { k, flip: h.f < 0 });
}
const bgFill = (p, c) => p.fill(c);
// 바탕 빛: 화면 밖(x,y)에 둔 넓은 빛 — 과녁 같은 동심원이 보이지 않게 큰 호의 일부만 화면에 든다
const bgl = (p, x, y, rp, hi, lo, o = {}) => p.soft(x, y, o.r || 320, rp, Math.max(lo, hi - 1), Object.assign({ k0: 0.62 }, o));

// ════════ 얼굴 근접 ════════
// 단장: 균열 줄기 안에 붙잡힌 늙은 단장(회색 수염 · 가죽 옷). 앞(왼쪽)에서 균열의 보라가 옆얼굴을 긋는다.
//   still 눈 감음 · mouth 입술이 어떤 이름의 모양으로 · eyes_ulan 눈을 떠 정면(울란) · eyes_sword 칼로 내려봄 · eyes_ibel 이벨(조금 위 · 부드럽게) · smile 웃음 · ember 불티가 온다(빛이 따뜻해진다)
function danjang(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), warm = fn === 'smile' || fn === 'ember';
  bgFill(p, ['rift', 1]);
  bgl(p, -30, 60, 'rift', warm ? 3 : 4, 2, { r: 290, sy: 0.8 });
  if (warm) bgl(p, -20, 170, 'leath', fn === 'ember' ? 4 : 3, 1, { r: 220 });
  // 줄기의 실(뒤): 몸을 감고 위로
  for (const [x0, x1, w] of [[240, 280, 5], [300, 262, 4], [214, 300, 3]]) p.stroke([[x0, 190], ['s', (x0 + x1) / 2 + 10, 90], [x1, -10]], w, w * 0.5, ['rift', 1], { curve: 1, g: 'thr' });
  const tilt = { eyes_sword: 0.2, eyes_ibel: -0.08, still: 0.06, mouth: 0.06 }[fn] || 0;
  const h = head(p, { x: 196, y: 84, u: 96, f: -1, who: 'boss', eb: fn === 'still' || fn === 'mouth' ? 0.02 : 0, tilt, m: fn === 'mouth' ? 0.04 : 0, hair: 'short', hr: 'hairW', beard: 'big', br: 'hairW', cloth: 'leath', ear: 1, bx: -0.1 });
  // 몸을 감은 실(앞)
  p.stroke([[150, 190], ['s', 210, 150], [330, 140]], 5, 3, ['rift', 1], { curve: 1 });
  lightUp(p, {
    rift: { d: [-1, -0.25], ramp: 'rift', top: warm ? 4 : 5, w: 2.4, w2: 5, mid: 2, dim: 0, cut: 0.2, fdim: 2, bands: 2 },
    back: { d: [1, -0.6], ramp: 'rift', top: 3, w: 0.9, dim: 0, outer: 1, cut: 0.5 },
    ...(warm ? { ember: { d: [-0.6, 0.8], ramp: 'leath', top: fn === 'ember' ? 6 : 5, w: 1.4, dim: 0, cut: 0.3, mat: 1 } } : {}),
  });
  const gl = warm ? ['ember', 5] : ['rift', 6];
  if (fn === 'still' || fn === 'mouth') eye(p, h, 'closed', gl, { lid: ['rift', 3] });
  else if (fn === 'smile') eye(p, h, 'narrow', gl, { lid: ['skin', 3] });
  else eye(p, h, fn === 'eyes_sword' ? 'down' : 'open', gl, { lid: warm ? ['skin', 3] : ['rift', 3], tear: fn === 'eyes_ibel' ? ['rift', 6] : null });
  if (fn === 'mouth') mouth(p, h, 'open', { lip: ['rift', 4] });
  if (fn === 'smile') mouth(p, h, 'smile', { lip: ['skin', 3] });
  if (fn === 'ember') { p.embers(26, [20, 40, 150, 170], { seed: 31, big: 0.7, k: 0.6 }); p.embers(8, [140, 100, 230, 170], { seed: 33, big: 0.9, k: 0.7 }); }
  p.clean(1); return p;
}
// 도른: 큰 수염 · 잠든 옆얼굴(고개가 떨어졌다) · 낮은 모닥불이 아래 오른쪽에서. ember = 불티 하나가 가슴에 내려앉는다
function dorn(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), E = fn === 'ember';
  bgFill(p, ['rock', 1]); bgl(p, 360, 200, 'leath', E ? 4 : 3, 1);
  const h = head(p, { x: 132, y: 78, u: 104, f: 1, who: 'dorn', tilt: 0.3, hair: 'short', hr: 'hairL', beard: 'big', br: 'hairL', cloth: 'leath', ear: 1 });
  lightUp(p, { fire: { d: [0.9, 0.55], ramp: 'leath', top: E ? 6 : 5, w: 2.4, w2: 5, mid: 2, dim: 0, cut: 0.15, mat: 1 }, back: { d: [-1, -0.4], ramp: 'rock', top: 4, w: 0.8, dim: 0, outer: 1, cut: 0.5 } });
  eye(p, h, 'closed', ['ember', 5], { lid: ['skin', 3] });
  if (E) { p.soft(196, 160, 30, 'leath', 4, { k0: 0.3, bg: false, only: (x, y, i) => p.id[i] && p.sh[p.id[i]].g === 'body', dz: 0.3 }); p.stamp(194, 158, ['.a.', 'aba', '.a.'], { a: ['ember', 4], b: ['ember', 6] }, { k: 2 }); p.embers(10, [190, 120, 300, 175], { seed: 41, k: 0.6 }); }
  p.clean(1); return p;
}
// 미라: 긴 검푸른 머리 · 왼쪽을 본다 · 찬 균열빛이 앞에서. nod = 고개를 한 번 끄덕인다(눈을 내리깐다) · ember = 불티의 따뜻함
function mira(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), E = fn === 'ember';
  bgFill(p, ['rock', 1]); bgl(p, -40, 60, E ? 'leath' : 'rift', 3, 1);
  const h = head(p, { x: 196, y: 82, u: 104, f: -1, who: 'mira', tilt: fn === 'nod' ? 0.22 : 0.04, hair: 'long', hr: 'hairB', cloth: 'cloak' });
  lightUp(p, { key: { d: [-1, -0.2], ramp: E ? 'leath' : 'rift', top: E ? 6 : 5, w: 2.4, w2: 5, mid: 2, dim: 0, cut: 0.2, mat: E ? 1 : 0 }, back: { d: [1, -0.5], ramp: 'rift', top: 3, w: 0.8, dim: 0, outer: 1, cut: 0.5 } });
  eye(p, h, fn === 'nod' ? 'down' : 'open', E ? ['ember', 5] : ['rift', 6], { lid: E ? ['skin', 3] : ['rift', 3] });
  if (E) { mouth(p, h, 'smile', { lip: ['skin', 3] }); p.embers(18, [20, 30, 130, 160], { seed: 51, k: 0.6 }); }
  p.clean(1); return p;
}
// 요르: 모래빛 머리 · 붉은 외투 · 오른쪽을 본다(활잡이의 곧은 옆얼굴). still 굳은 얼굴 · grin 입꼬리만 · age 나이 든 얼굴(잿빛 머리 · 고개가 조금 떨어짐) · ember
function yor(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), E = fn === 'ember', A = fn === 'age';
  bgFill(p, ['rock', 1]); bgl(p, 360, 50, E ? 'leath' : 'snow', E ? 4 : 2, E ? 1 : 0);
  const h = head(p, { x: 128, y: 82, u: 104, f: 1, who: 'yor', tilt: A ? 0.12 : 0, hair: 'short', hr: A ? 'hairW' : 'hairL', beard: A ? 'short' : null, br: 'hairW', cloth: 'coatR', ear: 1 });
  lightUp(p, { key: { d: [1, -0.15], ramp: E ? 'leath' : 'snow', top: E ? 6 : 4, w: 2.4, w2: 5, mid: 2, dim: 0, cut: 0.2, mat: E ? 1 : 0 }, back: { d: [-1, -0.6], ramp: 'leath', top: 3, w: 0.8, dim: 0, outer: 1, cut: 0.5 } });
  eye(p, h, fn === 'grin' ? 'narrow' : 'open', E ? ['ember', 5] : ['snow', 6], { lid: E ? ['skin', 3] : ['snow', 3] });
  mouth(p, h, fn === 'grin' ? 'grin' : 'shut', { lip: E ? ['skin', 3] : ['snow', 3], teeth: ['snow', 5] });
  if (A) p.stroke([h.T([0.22, 0.12]), h.T([0.30, 0.2])], 0.6, 0.4, ['snow', 3], { rim: false });
  if (E) p.embers(20, [190, 30, 310, 160], { seed: 61, k: 0.6 });
  p.clean(1); return p;
}
// 페이: 곱슬 밝은 갈색 머리 · 어린 얼굴이 위(울란)를 올려다보며 소매를 움켜쥔다. grab · warm(따뜻한 빛) · ember(불티) · sob(고개를 숙이고 운다)
function fei(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), S = fn === 'sob', Wm = fn === 'warm' || fn === 'ember';
  bgFill(p, ['rock', 1]); bgl(p, 330, -30, 'leath', Wm ? 4 : 3, 1);
  // 울란의 소매(오른쪽 위에서 내려온 망토 자락)
  p.blob([[330, -10], [226, -10], ['s', 212, 30], [206, 70], [214, 96], ['s', 228, 120], [246, 150], [238, 166], [262, 190], [330, 190]], ['cloak', 0], { g: 'ulan' });
  p.stroke([[300, -10], ['s', 270, 60], [262, 160]], 3, 1, ['cloak', 1], { curve: 1, rim: false, g: 'ulan' });
  const h = head(p, { x: 112, y: 96, u: 90, f: 1, who: 'fei', eb: S ? -0.02 : 0, tilt: S ? 0.34 : -0.2, hair: 'curly', hr: 'hairL', cloth: 'cloth', ear: 1 });
  // 움켜쥔 손(소매 가장자리를 꽉 · 마디 넷)
  const hx = 200, hy = S ? 128 : 112;
  p.stroke([[150, 160], ['s', 176, hy + 18], [hx - 4, hy + 4]], 11, 8, ['cloth', 0], { curve: 1 });
  hand(p, hx - 6, hy + 4, -0.5, 24, 'fist', 'skin', { g: 'fh' });
  lightUp(p, { key: { d: [0.8, -0.7], ramp: 'leath', top: Wm ? 6 : 5, w: 2.4, w2: 5, mid: 2, dim: 0, cut: 0.2, mat: 1 }, back: { d: [-1, 0.1], ramp: 'rock', top: 4, w: 0.8, dim: 0, outer: 1, cut: 0.5 } });
  eye(p, h, S ? 'closed' : 'wide', ['ember', Wm ? 6 : 5], { lid: ['skin', 3], tear: S || fn === 'grab' ? ['ember', 5] : null });
  if (S) mouth(p, h, 'open', { lip: ['skin', 3] });
  brow(p, h, S ? 'sad' : 'up', ['skin', 3]);
  if (fn === 'ember') p.embers(22, [150, 20, 300, 140], { seed: 71, k: 0.6 });
  p.clean(1); return p;
}
// 이벨(아이): 헝클어진 붉은 머리 · 무릎을 끌어안고 앉았다 · 왼쪽(울란)을 본다. 불빛은 앞 아래(화혼제)에서.
//   sit · tremble(어깨가 움츠러든다) · tear(눈물 한 줄) · wipe(팔로 눈을 훔친다) · look(고개를 들어 똑바로)
function ibelPlea(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), Tr = fn === 'tremble' ? 1 : 0;
  bgFill(p, ['rock', 1]); bgl(p, -40, 190, 'leath', 4, 1);
  const tilt = { look: -0.18, tear: 0.14, wipe: 0.18, tremble: 0.1 }[fn] || 0.05;
  const hy = 84 + Tr * 3, hx = 200 - Tr;
  // 웅크린 등(뒤) — 머리보다 먼저
  p.blob([[330, 190], [330, 150], ['s', 290, 120], [hx + 18, hy + 34 + Tr * 3], [hx - 6, hy + 50], [hx - 24, 190]], ['dress', 0], { g: 'back', rw: 0.8 });
  const h = head(p, { x: hx, y: hy, u: 82, f: -1, who: 'ibel', eb: fn === 'tremble' || fn === 'tear' ? -0.02 : 0, tilt, hair: 'messy', hr: 'hairR', ear: 1, body: false });
  // 무릎(턱 바로 밑까지 끌어올렸다) · 정강이 · 무릎을 감은 팔
  p.blob([[hx - 78, 190], ['s', hx - 84, 160], [hx - 74, hy + 46], ['s', hx - 58, hy + 34], [hx - 36, hy + 40], ['s', hx - 26, hy + 60], [hx - 18, 190]], ['dress', 0], { g: 'knee', rw: 0.9 });
  if (fn === 'wipe') p.stroke([[hx + 4, hy + 70], ['s', hx - 30, hy + 40], h.T([0.33, -0.04])], 14, 10, ['dress', 0], { curve: 1, g: 'arm' });
  else p.stroke([[hx + 6, hy + 66 + Tr * 2], ['s', hx - 40, hy + 72], [hx - 84, hy + 62]], 14, 11, ['dress', 0], { curve: 1, g: 'arm' });
  { if (fn === 'wipe') { const q = h.T([0.30, 0.02]); hand(p, q[0] + 10, q[1] + 10, -2.3, 24, 'fist', 'skin', { g: 'ph' }); } else hand(p, hx - 78, hy + 60, 2.2, 26, 'drape', 'skin', { g: 'ph', flip: true }); }
  lightUp(p, { fire: { d: [-0.85, 0.5], ramp: 'leath', top: 5, w: 2.4, w2: 5, mid: 2, dim: 0, cut: 0.15, mat: 1 }, back: { d: [1, -0.4], ramp: 'rock', top: 4, w: 0.8, dim: 0, outer: 1, cut: 0.5 } });
  if (fn !== 'wipe') eye(p, h, fn === 'look' ? 'wide' : fn === 'tear' ? 'down' : 'open', ['ember', 5], { lid: ['skin', 3], tear: fn === 'tear' || fn === 'look' ? ['ember', 5] : null });
  mouth(p, h, fn === 'look' ? 'shut' : fn === 'tremble' ? 'open' : 'shut', { lip: ['skin', 3] });
  p.clean(1); return p;
}
// 노인(두건 · 흰 수염 · 붉은 눈 표식): 엎드린 두건들 사이에서 고개를 든다. rise · talk · pray · fall
function noin(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), F = fn === 'fall';
  bgFill(p, ['rock', 1]); bgl(p, -40, 130, 'leath', 4, 1);
  // 뒤의 엎드린 두건들(낮은 둔덕 셋)
  for (const [x, w] of [[30, 60], [262, 70], [310, 50]]) p.blob([[x - w / 2, 182], ['s', x - w * 0.4, 150], [x, 140], ['s', x + w * 0.4, 150], [x + w / 2, 182]], ['robe', 0], { g: 'bow' + x });
  const tilt = { rise: -0.08, talk: -0.05, pray: 0.42, fall: -0.7 }[fn];
  const h = head(p, { x: F ? 176 : 168, y: F ? 108 : fn === 'pray' ? 92 : 80, u: 96, f: -1, who: 'noin', tilt, m: fn === 'talk' ? 0.05 : 0, hair: 'hood', hr: 'robe', beard: 'long', br: 'hairW', cloth: 'robe' });
  lightUp(p, { torch: { d: [-1, 0.25], ramp: 'leath', top: 5, w: 2.4, w2: 5, mid: 2, dim: 0, cut: 0.15, mat: 1 }, back: { d: [0.8, -0.6], ramp: 'rock', top: 4, w: 0.8, dim: 0, outer: 1, cut: 0.5 } });
  // 두건 이마의 붉은 눈 표식
  { const q = h.T([0.24, -0.5]); p.stamp(q[0] - 2, q[1] - 1.5, ['.rr.', 'rwwr', '.rr.'], { r: ['redeye', 2], w: ['redeye', 4] }, { k: 2 }); }
  eye(p, h, fn === 'pray' || F ? 'closed' : 'narrow', ['ember', 5], { lid: ['skin', 3] });
  if (fn !== 'pray') mouth(p, h, fn === 'talk' ? 'open' : 'grin', { lip: ['skin', 3], teeth: ['skin', 4] });
  if (fn === 'pray') p.blob([[118, 182], ['s', 124, 150], [140, 134], [152, 140], ['s', 146, 160], [150, 182]], ['robe', 0], { g: 'hand' });
  p.clean(1); return p;
}

// ════════ 사물 · 장면 ════════
// 이벨이 손을 뻗는다 — 불티가 된 울란 쪽으로. reach(손끝 앞에 불티 무리) · ember(무리는 흩어지고 손 위에 따뜻한 불티 하나)
function ibelReach(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), E = fn === 'ember';
  bgFill(p, ['rock', 0]); bgl(p, 360, 40, 'leath', E ? 3 : 4, 1, { r: E ? 230 : 300 });
  p.stroke([[-10, 190], ['s', 60, 150], ['s', 120, 118], [164, 100]], 26, 14, ['dress', 0], { curve: 1, g: 'arm' });
  const hx = 166, hy = 98;   // 펼친 손(손가락 다섯이 따로)
  hand(p, hx - 8, hy + 2, -0.35, 40, E ? 'drape' : 'open', 'skin', { g: 'rh' });
  lightUp(p, { emb: { d: [1, -0.3], ramp: 'leath', top: E ? 5 : 6, w: 2.4, w2: 5, mid: 2, dim: 0, cut: 0.15, mat: 1 } });
  if (!E) { p.embers(90, [200, 20, 310, 140], { seed: 81, big: 0.75, k: 0.7 }); p.embers(30, [180, 50, 230, 120], { seed: 83, k: 0.6 }); }
  else { p.embers(12, [220, 10, 320, 100], { seed: 85, k: 0.5 }); p.stamp(176, 86, ['.a.', 'aba', '.a.'], { a: ['ember', 4], b: ['ember', 6] }, { k: 2 }); }
  p.clean(1); return p;
}
// 둘의 그림자: 화혼제의 불 앞에 선 울란과 이벨(뒷모습) · 굴 벽에 둘의 그림자가 크게. ember(첫 불) · red(붉게 크게) · white(하얗게 타오름)
function pairFlame(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), k = { ember: 0, red: 1, white: 2 }[fn];
  bgFill(p, ['rock', 1]);
  const fx = 172, fy = 112;
  bgl(p, fx, fy - 10, 'leath', 4 + Math.min(1, k), 1, { r: 170 + k * 40, ex: 0.8, sy: 0.8 });
  // 벽의 그림자 둘(불에서 멀어지며 크게 · 위로 길게)
  // 벽의 그림자 둘: 두 사람 꼴을 불에서 먼 쪽으로 크게(머리가 천장에 닿는다)
  const fig0 = (x, y, s, c, o) => p.blob([[x - 20 * s, 190], ['s', x - 22 * s, y + 60 * s], [x - 14 * s, y + 18 * s], [x - 6 * s, y + 13 * s], ['s', x - 8 * s, y], [x, y - 7 * s], ['s', x + 8 * s, y], [x + 6 * s, y + 13 * s], [x + 14 * s, y + 18 * s], ['s', x + 22 * s, y + 60 * s], [x + 20 * s, 190]], c, o);
  fig0(64, 30 - k * 4, 3.0 + k * 0.2, ['rock', 0], { rim: false, air: 1 }); fig0(268, 70 - k * 4, 1.9 + k * 0.15, ['rock', 0], { rim: false, air: 1 });
  // 둘(뒷모습): 울란(왼쪽 · 큰) · 이벨(오른쪽 · 작은)
  const fig = (x, y, s, g) => { p.blob([[x - 20 * s, 190], ['s', x - 22 * s, y + 60 * s], [x - 14 * s, y + 18 * s], [x - 6 * s, y + 13 * s], ['s', x - 8 * s, y], [x, y - 7 * s], ['s', x + 8 * s, y], [x + 6 * s, y + 13 * s], [x + 14 * s, y + 18 * s], ['s', x + 22 * s, 140], [x + 20 * s, 190]], ['cloak', 0], { g }); };
  fig(120, 82, 1.9, 'u'); fig(222, 120, 1.15, 'i');
  // 불(화혼제 날 끝에서)
  p.stroke([[150, 150], [fx, fy + 8]], 3, 2, ['steel', 2], { air: 1, rim: false });
  p.fire([[fx - 6, fy + 6], [fx, fy], [fx + 6, fy + 4]], 14 + k * 10, { up: [0, -1], seed: 5, hi: k === 0 ? 5 : 6, sc: 4, base: 3 });
  lightUp(p, { fire: { x: fx, y: fy, r: 160, ramp: 'leath', top: k === 2 ? 6 : 5, w: 2.0, w2: 4, mid: 2, dim: 2, bands: 2, p: 0.7, cut: 0.1, mat: 1 } });
  p.embers(20 + k * 20, [fx - 60, fy - 80, fx + 60, fy + 20], { seed: 91 + k, k: 0.6 });
  p.clean(1); return p;
}
// 무릎 베개(K13): 울란의 얼굴이 위를 향해 누웠고(정수리 오른쪽 · 턱 왼쪽) 이벨이 위에서 내려다본다. 위 왼쪽 굴 틈 너머 북극성.
//   lap · open(눈꺼풀이 조금) · drop(눈물이 떨어진다) · warm(뺨에 작은 따뜻함)
function tear(fn) {
  const p = new Sil(W, H, { nr: 2.6 });
  bgFill(p, ['rock', 0]);
  // 굴 틈 · 북극성
  p.blob([[18, 6], [70, 0], [62, 20], [40, 34], [22, 26]], ['snow', 1], { rim: false, air: 1 });
  p.soft(44, 18, 22, 'snow', 2, { k0: 0.3, only: (x, y, i) => p.id[i] }); p.stamp(44, 14, ['..a..', '..a..', 'aabaa', '..a..', '..a..'], { a: ['snow', 4], b: ['snow', 6] }, { k: 2 });
  bgl(p, -40, -40, 'snow', 2, 0, { r: 320 });
  // 이벨(위 · 오른쪽을 보다가 아래로 숙였다)
  const hi = head(p, { x: 214, y: 40, u: 70, f: -1, who: 'ibel', eb: -0.02, tilt: 0.95, hair: 'messy', hr: 'hairR', cloth: 'dress', ear: 1, g: 'ib', body: false });
  p.blob([[250, 30], ['s', 280, 60], [300, 120], [330, 190], [220, 190], ['s', 240, 120]], ['dress', 0], { g: 'ibb' });
  // 무릎(아래 가로 덩어리) · 울란 얼굴(위를 본다: 머리 높이 축이 가로)
  p.blob([[100, 190], ['s', 120, 150], [200, 138], ['s', 280, 140], [330, 160], [330, 190]], ['dress', 0], { g: 'lap' });
  const hu = head(p, { x: 190, y: 128, u: 76, f: 1, tilt: -Math.PI / 2, hair: 'short', hr: 'hairK', beard: 'short', ear: 1, g: 'ul', body: false });
  const W2 = fn === 'warm';
  lightUp(p, { dawn: { d: [-0.7, -0.7], ramp: 'snow', top: 4, w: 1.4, w2: 2.5, mid: 2, dim: 0, cut: 0.2 }, ...(W2 ? { warm: { d: [0.3, -1], ramp: 'skin', top: 4, w: 1.0, dim: 0, cut: 0.4 } } : {}) });
  eye(p, hi, 'down', ['snow', 6], { lid: ['snow', 3], tear: fn === 'drop' || fn === 'warm' ? ['snow', 5] : null });
  eye(p, hu, fn === 'open' || W2 ? 'narrow' : 'closed', W2 ? ['ember', 5] : ['snow', 5], { lid: ['snow', 3] });
  if (fn === 'drop') p.stamp(hu.cheek[0] + 4, hu.cheek[1] - 14, ['a', 'b', 'b'], { a: ['snow', 4], b: ['snow', 6] }, { k: 2 });
  if (W2) p.soft(hu.cheek[0], hu.cheek[1], 9, 'skin', 3, { bg: false, k0: 0.3, only: (x, y, i) => p.id[i] && p.sh[p.id[i]].g === 'ul' });
  p.clean(1); return p;
}
// 버팀(6장): 울란이 균열 바람 속에 몸을 앞으로 숙여 버틴다 · 균열은 오른쪽.
function brace() {
  const p = new Sil(W, H, { nr: 2.6 });
  bgFill(p, ['rift', 1]); bgl(p, 380, 90, 'rift', 4, 1, { r: 300 });
  p.blob([[150, 64], ['s', 120, 40], [60, 30], [10, 22], ['s', 40, 50], [0, 70], ['s', 60, 80], [96, 100], [140, 110]], ['cloak', 0], { g: 'cape' });
  p.blob([[118, 190], [130, 140], ['s', 136, 110], [150, 70], ['s', 172, 58], [196, 64], ['s', 206, 96], [196, 130], [214, 190]], ['cloth', 0], { g: 'body' });
  const h = head(p, { x: 196, y: 50, u: 40, f: 1, tilt: 0.25, hair: 'short', beard: 'short', ear: 1, body: false });
  p.stroke([[190, 74], ['s', 214, 92], [236, 98]], 11, 8, ['cloth', 0], { curve: 1 });
  p.stroke([[236, 98], [300, 80]], 4, 4, ['ember', 4], { air: 1, rim: false });
  p.fire([[240, 97], [270, 89], [300, 80]], 12, { up: [-1, -0.5], seed: 7, sc: 4 });
  lightUp(p, { rift: { d: [1, -0.1], ramp: 'rift', top: 5, w: 2.4, w2: 5, mid: 2, dim: 0, cut: 0.15, fdim: 2 }, fire: { x: 262, y: 90, r: 90, ramp: 'leath', top: 5, w: 1.2, dim: 2, cut: 0.2, mat: 1 } });
  eye(p, h, 'narrow', ['rift', 6], { lid: ['rift', 3], k: 1 });
  p.clean(1); return p;
}
// 북극성(굴 천장의 틈): sky(작은 틈 · 흐린 별) · lit(별이 또렷이) · hole(틈이 넓어져 하늘이 보인다)
function star(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), Ho = fn === 'hole', L = fn !== 'sky';
  bgFill(p, ['rock', 1]);
  const r = Ho ? 1.8 : 1, cx = 182, cy = 74;
  const pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, j = 0.7 + 0.5 * hsh(i, 3, 101); pts.push([cx + Math.cos(a) * 34 * r * j, cy + Math.sin(a) * 18 * r * j]); }
  p.shape(pts, ['snow', 0], { rim: false, air: 1, paint: (x, y) => ['snow', Math.hypot(x - cx, (y - cy) * 1.5) < 18 * r ? 1 : 0] });
  bgl(p, cx, cy, 'rock', 3, 2, { r: 200, ex: 0.8, sy: 0.7, only: (x, y, i) => !p.id[i] });
  p.each((x, y, i) => { if (p.id[i]) return; const X = x / p.S, Y = y / p.S, d = Math.hypot((X - cx) / (34 * r * 1.3), (Y - cy) / (18 * r * 1.3)); if (d < 1.25 && d > 0.95 && fbm(X / 14, Y / 14, 103, 2) > 0.5) return ['rock', 4]; });
  for (let i = 0; i < (Ho ? 14 : 4); i++) { const x = cx + (hsh(i, 1, 107) - 0.5) * 50 * r, y = cy + (hsh(i, 2, 107) - 0.5) * 24 * r; p.stamp(x, y, ['a'], { a: ['snow', 3] }); }
  p.stamp(cx + 6, cy - 7, L ? ['...a...', '...b...', '..bcb..', 'abcccba', '..bcb..', '...b...', '...a...'] : ['.a.', 'aba', '.a.'], { a: ['snow', 3], b: ['snow', 5], c: ['snow', 6] }, { k: 2 });
  p.clean(1); return p;
}
// 괭이: pov(두 손이 자루를 쥐었다 · 굳은 땅 · 새벽) · smith(큰 이벨이 모루에 망치를 든다 · 화덕 빛)
function hoe(fn) {
  const p = new Sil(W, H, { nr: 2.6 });
  if (fn === 'pov') {
    bgFill(p, ['snow', 1]); bgl(p, 160, -200, 'snow', 4, 1, { r: 330, sx: 1.6 });
    p.blob([[-10, 100], ['s', 80, 92], [160, 96], ['s', 240, 92], [330, 98], [330, 190], [-10, 190]], ['rock', 1], { rim: false, air: 1 });
    p.each((x, y, i) => { const Y = y / p.S; if (Y > 100 && ((Y | 0) % 9 === 0) && hsh(x >> 3, Y | 0, 109) > 0.4) return ['rock', 2]; });
    p.stroke([[110, 190], [200, 70]], 9, 7, ['wood', 0], { g: 'hoe' });
    p.blob([[192, 64], [234, 54], [240, 66], [204, 80]], ['iron', 0], { g: 'hoe' });
    for (const [x, y, s] of [[112, 178, 1.25], [156, 128, 1]]) { p.stroke([[x - 40 * s, 196], [x - 4 * s, y + 6 * s]], 26 * s, 20 * s, ['cloth', 0], { g: 'sl' + x }); hand(p, x - 6 * s, y + 6 * s, -1.0, 34 * s, 'fist', 'skin', { g: 'h' + x }); }
    lightUp(p, { dawn: { d: [0.2, -1], ramp: 'snow', top: 4, w: 1.4, dim: 0, cut: 0.2 } });
  } else {
    bgFill(p, ['rock', 1]); bgl(p, 96, 160, 'leath', 4, 1, { r: 260, ex: 0.8 });
    p.fire([[70, 160], [96, 156], [122, 160]], 26, { up: [0, -1], seed: 11, sc: 5, base: 4 });
    p.blob([[150, 190], [160, 150], [176, 140], [240, 140], [244, 152], [224, 156], [226, 190]], ['iron', 0], { g: 'anv' });
    p.blob([[220, 190], ['s', 214, 120], [228, 84], [250, 72], ['s', 276, 80], [284, 120], [290, 190]], ['cloth', 0], { g: 'b' });
    const h = head(p, { x: 238, y: 52, u: 40, f: -1, who: 'ibelA', tilt: 0.25, hair: 'long', hr: 'hairR', ear: 0, body: false, g: 'hd' });
    p.stroke([[240, 84], ['s', 220, 60], [214, 34]], 10, 7, ['cloth', 0], { curve: 1, g: 'arm' });
    p.stroke([[214, 36], [196, 22]], 3, 3, ['wood', 0], { g: 'arm' }); p.blob([[186, 12], [200, 8], [206, 26], [192, 30]], ['iron', 0], { g: 'arm' });
    lightUp(p, { forge: { x: 96, y: 150, r: 220, ramp: 'leath', top: 6, w: 2.4, w2: 5, mid: 2, dim: 2, cut: 0.1, mat: 1 }, back: { d: [1, -0.6], ramp: 'rock', top: 4, w: 0.8, dim: 0, outer: 1, cut: 0.5 } });
    eye(p, h, 'down', ['ember', 5], { lid: ['skin', 3], k: 1 });
    p.embers(30, [50, 80, 200, 170], { seed: 113, k: 0.6 });
  }
  p.clean(1); return p;
}
// 화혼제의 남은 날(종장): 식은 숯 위에 녹아 휜 날. a(식었다) · b(날에 이벨의 얼굴이 흐리게 비친다) · c(날 속 깊이 불씨 하나)
function hwahon(fn) {
  const p = new Sil(W, H, { nr: 2.6 });
  bgFill(p, ['rock', 0]);
  p.each((x, y) => { const X = x / p.S, Y = y / p.S; if (Y < 70) return; const n = fbm(X / 16, Y / 9, 121, 2); return ['rock', n > 0.6 ? 2 : 1]; });   // 숯 더미
  bgl(p, 160, -200, 'snow', 2, 1, { r: 300, sx: 1.6, only: (x, y) => y < 70 * p.S });
  const spine = [[30, 150], ['s', 100, 120], ['s', 170, 112], ['s', 230, 96], [300, 60]];
  const id = p.stroke(spine, 18, 9, ['steel', 1], { curve: 1, paint: (x, y) => ['steel', (fbm(x / 6, y / 6, 123, 2) > 0.6 ? 2 : 1)] });
  lightUp(p, { sky: { d: [-0.3, -1], ramp: 'steel', top: 5, w: 1.0, dim: 0, cut: 0.3 } });
  if (fn === 'b') { const h = { x: 172, y: 104 }; p.each((x, y, i) => { if (p.id[i] !== id) return; const X = x / p.S - h.x, Y = y / p.S - h.y; if (Math.hypot(X / 9, Y / 6) < 1 && !(X > 4 && Y > -1 && Y < 2)) return ['steel', 3]; }); }
  if (fn === 'c') { p.soft(206, 102, 10, 'ember', 2, { bg: false, k0: 0.3, only: (x, y, i) => p.id[i] === id }); p.stamp(205, 100, ['ab', 'bb'], { a: ['ember', 6], b: ['ember', 4] }); }
  p.clean(1); return p;
}
// 천장의 불티(K11): stars(천장의 별자리 다섯) · fall(꼬리를 끌며 내려온다) · cross(울란의 가슴으로 들어간다 · 사선으로 늘어서서 「눈」이 되지 않게)
function embersP(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), k = { stars: 0, fall: 1, cross: 2 }[fn];
  bgFill(p, ['rock', 0]); bgl(p, 160, -160, 'rock', 3, 1, { r: 260, sx: 1.5 });
  const P5 = [[36, 26], [76, 14], [118, 30], [156, 16], [190, 34]];
  if (k > 0) { head(p, { x: 232, y: 84, u: 58, f: -1, tilt: -0.3, hair: 'short', beard: 'short', ear: 1, cloth: 'cloak', g: 'u' }); p.soft(210, 150, k === 2 ? 50 : 30, 'leath', k === 2 ? 3 : 2, { k0: 0.3, bg: false, only: (x, y, i) => p.id[i] }); }
  P5.forEach(([x, y], i) => {
    const tx = 176 + i * 7, ty = 172 - i * 5, q = k === 0 ? 0 : k === 1 ? 0.55 : 0.95;
    const ex = x + (tx - x) * q, ey = y + (ty - y) * q;
    if (k > 0) p.stroke([[x + (tx - x) * q * 0.4, y + (ty - y) * q * 0.4], [ex, ey]], 0.6, 2.6, ['ember', 2], { rim: false, air: 1 });
    p.stamp(ex - 1.5, ey - 1.5, ['.a.', 'aba', '.a.'], { a: ['ember', 4], b: ['ember', 6] }, { k: 2 });
  });
  if (k > 0) lightUp(p, { emb: { d: [-0.3, -1], ramp: 'leath', top: 4 + (k === 2 ? 1 : 0), w: 1.4, dim: 0, cut: 0.2, mat: 1 } });
  p.clean(1); return p;
}
// 요르의 손(활시위를 당긴 손 · 화살 깃): draw(당김) · shake(손끝이 떨린다 · 불티)
function yorHand(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), S = fn === 'shake'; const Z = q => [150 + (q[0] - 150) * 2.1, 100 + (q[1] - 100) * 2.1], ZS = sp => sp.map(q => (q[0] === 's' ? ['s', ...Z([q[1], q[2]])] : Z(q)));
  const blob = (sp, c, o) => p.blob(ZS(sp), c, o), stroke = (sp, a, b, c, o) => p.stroke(ZS(sp), a * 2.1, b * 2.1, c, o);
  bgFill(p, ['rock', 1]); bgl(p, 380, 40, 'leath', 4, 1);
  stroke([[330, 30], ['s', 220, 90], [140, 110]], 1.5, 1.5, ['steel', 3], { rim: false, air: 1 });   // 시위
  stroke([[330, 106], [120, 104]], 2.4, 2.4, ['wood', 0], { g: 'ar' });                         // 화살대
  blob([[118, 98], [132, 104], [118, 110], [100, 112], [108, 104], [100, 96]], ['coatR', 0], { g: 'ar' });   // 깃
  stroke([[-10, 170], ['s', 60, 140], [130, 116]], 30, 22, ['coatR', 0], { curve: 1, g: 'arm' });
  const dx = S ? 2 : 0;
  { const q = Z([126 + dx, 108]); hand(p, q[0], q[1], -0.15, 30 * 2.1 / 2.1 * 1.2, 'hook', 'skin', { g: 'yh', flip: true }); }
  lightUp(p, { key: { d: [1, -0.5], ramp: 'leath', top: 5, w: 1.4, w2: 2.5, mid: 2, dim: 0, cut: 0.2, mat: 1 } });
  if (S) p.embers(14, [140, 60, 260, 130], { seed: 131, k: 0.6 });
  p.clean(1); return p;
}

// 제목 그림(key_title): 굴 끝 벽에 찢긴 균열(보라) · 그 앞에 등을 보인 울란이 화혼제를 아래로 든다 · 불티가 오른다.
//   왼쪽 아래 1/3은 글자(제목) 자리로 비운다. a · b = 불 · 망토가 흔들리는 두 장
function title(fn) {
  const p = new Sil(W, H, { nr: 2.6 }), t = fn === 'b' ? 0.5 : 0;
  bgFill(p, ['rock', 1]);
  // 균열(먼 벽 · 세로로 찢긴 입): 가운데 오른쪽
  const rx = 236, ry = 66;
  p.each((x, y) => { const X = x / p.S, Y = y / p.S, v = (Y - ry) / 58; if (Math.abs(v) > 1) return; const half = (1 - v * v) * (22 + 4 * Math.sin(v * 9 + t * 6)) + (fbm(Y / 6, 3, 141, 2) - 0.5) * 5, d = Math.abs(X - rx - v * 8);
    if (d < half) return ['rift', d < half * 0.25 ? 6 : d < half * 0.55 ? 5 : d < half * 0.85 ? 4 : 3]; if (d < half + 2) return ['rift', 0]; });
  bgl(p, rx, ry, 'rift', 3, 1, { r: 230, ex: 1.6, sx: 0.7, only: (x, y, i) => (p.c[i] >> 3) === RN.indexOf('rock') });
  // 바닥
  p.blob([[-10, 150], ['s', 100, 146], [200, 140], ['s', 280, 142], [330, 146], [330, 190], [-10, 190]], ['rock', 0], { rim: false, air: 1 });
  bgl(p, rx, 142, 'rift', 3, 1, { r: 120, sy: 0.15, only: (x, y) => y > 139 * p.S });
  // 울란(등 · 오른쪽 아래에서 균열을 본다)
  const fl = Math.sin(t * TAU) * 3;
  p.blob([[150, 190], ['s', 146, 150], [156, 104], ['s', 170, 86], [186, 82], ['s', 204, 88], [210, 110], ['s', 222, 150], [236, 190]], ['cloak', 0], { g: 'u' });
  p.blob([[156, 110], ['s', 138, 140], [120, 176 + fl], [146, 168], [140, 190], [160, 190]], ['cloak', 0], { g: 'u' });
  head(p, { x: 180, y: 70, u: 26, f: 1, tilt: -0.15, hair: 'short', beard: 'short', ear: 1, body: false, g: 'u' });
  // 화혼제: 오른손이 아래로 · 날 끝이 바닥 쪽
  p.stroke([[206, 100], ['s', 214, 120], [218, 134]], 9, 7, ['cloak', 0], { curve: 1, g: 'u' });
  const blade = [[221, 134], [262, 168]];
  p.stroke(blade, 3.4, 2.2, ['ember', 5], { air: 1, rim: false });
  p.fire([[224, 136], [242, 151], [260, 166]], q => 12 + q * 6, { up: [0.15, -1], t, seed: 9, sc: 4, base: 2 });
  lightUp(p, { rift: { d: [0.1, -1], ramp: 'rift', top: 5, w: 1.6, w2: 3, mid: 2, dim: 0, outer: 1, cut: 0.2 }, fire: { x: 240, y: 150, r: 110, ramp: 'leath', top: 5, w: 2, w2: 4, mid: 2, dim: 2, cut: 0.1, mat: 1 } });
  p.embers(40, [180, 40, 300, 170], { seed: 151 + (t ? 1 : 0), k: 0.6 });
  p.embers(14, [190, 20, 240, 120], { seed: 157, k: 0.6, ramp: 'rift' });
  p.clean(1); return p;
}

const PANELS = {
  key_title: [title, ['a', 'b']],
  cu_danjang: [danjang, ['still', 'mouth', 'eyes_ulan', 'eyes_sword', 'eyes_ibel', 'smile', 'ember']],
  cu_dorn: [dorn, ['sleep', 'ember']], cu_mira: [mira, ['nod', 'ember']], cu_yor: [yor, ['still', 'grin', 'age', 'ember']],
  cu_fei_grab: [fei, ['grab', 'warm', 'ember', 'sob']], cu_ibel_plea: [ibelPlea, ['sit', 'tremble', 'tear', 'wipe', 'look']],
  cu_noin: [noin, ['rise', 'talk', 'pray', 'fall']], cu_ibel_reach: [ibelReach, ['reach', 'ember']], cu_pair_flame: [pairFlame, ['ember', 'red', 'white']],
  cu_tear: [tear, ['lap', 'open', 'drop', 'warm']], cu_brace: [brace, ['lean']], cu_star: [star, ['sky', 'lit', 'hole']], cu_hoe: [hoe, ['pov', 'smith']],
  cu_hwahon: [hwahon, ['a', 'b', 'c']], cu_embers: [embersP, ['stars', 'fall', 'cross']], cu_yor_hand: [yorHand, ['draw', 'shake']],
};
function build() { const o = {}; for (const [k, [fnc, fn]] of Object.entries(PANELS)) o[k] = panel(fn.map(fnc), fn, 2, { fps: 2 }); return o; }
module.exports = { build, head, eye, mouth, brow, hand, lightUp, PANELS };
if (require.main === module) {
  const out = process.argv[2] || '.'; require('fs').mkdirSync(out, { recursive: true });
  const keys = process.argv[3] ? process.argv[3].split(',') : Object.keys(PANELS);
  for (const k of keys) { const [fnc, fn] = PANELS[k]; const ps = fn.map(f => ({ name: f, p: fnc(f) }));
    for (const { name, p } of ps) savePng(p, `${out}/${k}_${name}.png`);
    review(ps, `${out}/${k}_review.png`); }
}
