'use strict';
// 몸 짓기(BIBLE.md §6): 관절 방향으로 자세를 잡는 뼈대(FK)와, 그 뼈대에 붙는 덩이(흉곽 달걀 · 골반 상자 ·
// 끝이 가는 두 마디 팔다리 · 손 · 장화). 단위는 머리 높이 H, 바닥 y = 0. 몸 좌표는 +x = 인물의 왼쪽, +y 위, +z 앞.
// 방향(u · f · t · s)은 「부모 틀에서의 단위 방향」으로 적는다: 팔은 가슴 틀, 다리는 골반 틀.
const { v3, rotM, mm, mv, frame } = require('./figv2');
const { buildHead } = require('./head2');

// 몸 치수(울란 = 7H 어른 남자)
const DIM = { pelvisY: 3.75, abd: 0.7, chest: 0.72, neck: 0.72, headUp: 0.6, shX: 0.98, shY: 0.5, up: 1.45, fore: 1.25, hipX: 0.44, thigh: 1.85, shin: 1.75, foot: 0.95 };

// 자세 → 관절 자리(세상 좌표)와 틀
function joints(P, D = DIM) {
  const at = P.at || [0, D.pelvisY, 0];
  const Mp = rotM(P.yaw || 0, (P.lean || 0) * 0.35, P.side || 0);
  const Mc = mm(Mp, rotM(P.twist || 0, (P.lean || 0) * 0.65, P.sideC || 0));
  const pel = at, chest = v3.add(v3.add(pel, mv(Mp, [0, D.abd, 0])), mv(Mc, [0, D.chest, 0]));
  const neck = v3.add(chest, mv(Mc, [0, D.neck, -0.05]));
  const Mh = mm(Mc, rotM(...(P.head || [0, 0, 0])));
  const head = v3.add(neck, mv(Mh, [0, D.headUp, 0.06]));
  const J = { Mp, Mc, Mh, pel, chest, neck, head };
  for (const [s, k] of [[-1, 'R'], [1, 'L']]) {
    const A = P['arm' + k] || {}, sh = v3.add(chest, mv(Mc, v3.add([s * D.shX, D.shY, -0.08], A.shrug || [0, 0, 0])));
    const el = v3.add(sh, mv(Mc, v3.mul(v3.nrm(A.u || [s * 0.15, -1, 0]), D.up)));
    const wr = v3.add(el, mv(Mc, v3.mul(v3.nrm(A.f || [s * 0.05, -1, 0.15]), D.fore)));
    J['sh' + k] = sh; J['el' + k] = el; J['wr' + k] = wr;
    const L = P['leg' + k] || {}, hip = v3.add(pel, mv(Mp, [s * D.hipX, -0.12, 0]));
    const kn = v3.add(hip, mv(Mp, v3.mul(v3.nrm(L.t || [s * 0.05, -1, 0]), D.thigh)));
    const an = v3.add(kn, mv(Mp, v3.mul(v3.nrm(L.s || [0, -1, -0.02]), D.shin)));
    const to = v3.add(an, mv(Mp, v3.mul(v3.nrm(L.foot || [0, -0.15, 1]), D.foot)));
    J['hip' + k] = hip; J['kn' + k] = kn; J['an' + k] = an; J['to' + k] = to;
  }
  return J;
}

// 손: 손목에서 아래팔 방향(z)과 손등 방향(roll)으로 틀을 세워 주먹 · 편 손 · 늘어진 손을 짓는다
function handFrame(J, k, rollDeg = 0, bend = 0) {
  const el = J['el' + k], wr = J['wr' + k], z = v3.nrm(v3.sub(wr, el));
  let up = Math.abs(z[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let x = v3.nrm(v3.cross(up, z)), y = v3.cross(z, x);
  const r = rollDeg * Math.PI / 180, cx = v3.add(v3.mul(x, Math.cos(r)), v3.mul(y, Math.sin(r))), cy = v3.cross(z, cx);
  const M = [[cx[0], cy[0], z[0]], [cx[1], cy[1], z[1]], [cx[2], cy[2], z[2]]];
  const Mb = bend ? mm(M, rotM(0, bend, 0)) : M;
  return frame(wr, Mb);
}
// 주먹(칼자루를 쥠): 손바닥 상자 + 손가락 네 줄(손마디가 계단처럼) + 엄지가 검지 위를 감싼다. 손 틀: z = 손가락 쪽, y = 손등 쪽, x = 엄지 쪽
function fist(S, F, m, o = {}) {
  const sc = o.sc || 1, k = 0.02;
  S.box(F.p([0, 0, 0.2 * sc]), [0.2 * sc, 0.09 * sc, 0.2 * sc], m, { M: F.M, rr: 0.07 * sc, k: 0.06 }); // 손바닥
  for (let i = 0; i < 4; i++) { // 검지(i=0, 엄지 쪽) → 새끼(i=3)
    const x = (0.14 - i * 0.095) * sc, l = (1 - i * 0.12) * sc, r = (0.058 - i * 0.004) * sc;
    const k1 = F.p([x, 0.03 * sc, 0.4 * sc]), k2 = F.p([x, -0.1 * sc, (0.48 + 0.0 * l) * sc]), k3 = F.p([x, -0.22 * sc, 0.38 * sc]);
    S.sph(k1, r * 1.12, m, { k }); S.cone(k1, k2, r, r * 0.95, m, { k }); S.cone(k2, k3, r * 0.95, r * 0.85, m, { k });
  }
  // 엄지: 손바닥 엄지 쪽 둔덕에서 검지 · 중지 마디 위로
  const t0 = F.p([0.2 * sc, -0.05 * sc, 0.12 * sc]), t1 = F.p([0.24 * sc, -0.15 * sc, 0.3 * sc]), t2 = F.p([0.12 * sc, -0.17 * sc, 0.42 * sc]);
  S.sph(t0, 0.09 * sc, m, { k: 0.05 }); S.cone(t0, t1, 0.075 * sc, 0.065 * sc, m, { k }); S.cone(t1, t2, 0.065 * sc, 0.055 * sc, m, { k });
  // 손목
  S.cone(F.p([0, 0, -0.1 * sc]), F.p([0, 0, 0.08 * sc]), 0.13 * sc, 0.16 * sc, m, { k: 0.05 });
}
// 풀린 손(늘어진 왼팔): 손가락이 살짝 굽어 아래로
function limpHand(S, F, m, o = {}) {
  const sc = o.sc || 1, k = 0.02;
  S.box(F.p([0, 0, 0.2 * sc]), [0.19 * sc, 0.07 * sc, 0.2 * sc], m, { M: F.M, rr: 0.06 * sc, k: 0.06 });
  for (let i = 0; i < 4; i++) { const x = (0.13 - i * 0.088) * sc, r = (0.05 - i * 0.004) * sc, c = 0.1 + i * 0.05;
    const a = F.p([x, 0, 0.4 * sc]), b = F.p([x, -c * 0.6 * sc, (0.62 - i * 0.03) * sc]), e = F.p([x, -c * 1.6 * sc, (0.76 - i * 0.05) * sc]);
    S.cone(a, b, r, r * 0.9, m, { k }); S.cone(b, e, r * 0.9, r * 0.75, m, { k }); }
  S.cone(F.p([0.18 * sc, -0.03 * sc, 0.12 * sc]), F.p([0.26 * sc, -0.12 * sc, 0.38 * sc]), 0.07 * sc, 0.05 * sc, m, { k: 0.03 });
  S.cone(F.p([0, 0, -0.1 * sc]), F.p([0, 0, 0.08 * sc]), 0.12 * sc, 0.15 * sc, m, { k: 0.05 });
}

// 화혼제: 넓은 날 · 짧은 십자 가드 · 가죽 감은 긴 자루 · 둥근 자루 끝. F = 자루 쥔 자리 틀(z = 날 끝 쪽, x = 날의 넓은 쪽)
function sword(S, F, o = {}) {
  const L = o.len || 4.0, w = o.w || 0.24, th = 0.045;
  const g0 = o.g0 || 0.38; // 쥔 자리에서 가드까지
  // 날: 넓은 판 + 끝을 두 평면으로 깎는다
  const bc = F.p([0, 0, g0 + L / 2]), tip = F.p([0, 0, g0 + L]);
  const nx = F.d([1, 0, 0]), nz = F.d([0, 0, 1]);
  const cut = s => { const n = v3.nrm(v3.add(v3.mul(nx, -s), v3.mul(nz, -0.55))); return [n[0], n[1], n[2], v3.dot(n, tip)]; };
  S.box(bc, [w, th, L / 2], o.blade || 'blade', { M: F.M, rr: 0.012, clip: [cut(1), cut(-1)] });
  // 홈(fuller): 날 가운데 얇은 선
  S.add({ t: 'cone', a: F.p([0, th * 0.95, g0 + 0.15]), b: F.p([0, th * 0.95, g0 + L * 0.72]), ra: 0.035, rb: 0.03, m: o.fuller || 'fuller', line: 1 });
  S.add({ t: 'cone', a: F.p([0, -th * 0.95, g0 + 0.15]), b: F.p([0, -th * 0.95, g0 + L * 0.72]), ra: 0.035, rb: 0.03, m: o.fuller || 'fuller', line: 1 });
  // 가드 · 자루 · 감개 · 자루 끝
  S.box(F.p([0, 0, g0 - 0.06]), [o.guard || 0.62, 0.09, 0.08], 'iron', { M: F.M, rr: 0.03 });
  S.cone(F.p([0, 0, g0 - 0.1]), F.p([0, 0, -0.85]), 0.085, 0.08, 'grip', {});
  for (let i = 0; i < 6; i++) { const z = g0 - 0.18 - i * 0.18; S.add({ t: 'cone', a: F.p([0, 0, z]), b: F.p([0, 0, z - 0.06]), ra: 0.1, rb: 0.1, m: 'gripBand', line: 1 }); }
  S.sph(F.p([0, 0, -0.92]), 0.14, 'iron', {});
  return { tip, base: F.p([0, 0, g0]), axis: nz, wide: nx };
}

// 울란의 몸(옷 포함). J = joints(P), o: {limpL, earGone, hand: 'grip'}
function ulanBody(S, J, P, o = {}) {
  const { Mp, Mc } = J, cl = 'coat', sk = 'skin';
  // 흉곽 · 배 · 골반(누비 외투)
  S.ell(J.chest, [0.8, 0.86, 0.55], cl, { M: Mc, k: 0.1 });
  S.cone(v3.add(J.pel, mv(Mp, [0, 0.1, 0])), v3.add(J.chest, mv(Mc, [0, -0.35, 0])), 0.6, 0.66, cl, { k: 0.15 });
  S.box(v3.add(J.pel, mv(Mp, [0, -0.08, 0])), [0.66, 0.36, 0.4], 'pants', { M: Mp, rr: 0.2, k: 0.12 });
  // 띠: 허리띠 + 어깨에서 엉덩이로 비스듬한 칼띠
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, b = (i + 1) / 16 * Math.PI * 2; S.add({ t: 'cone', a: v3.add(J.pel, mv(Mp, [Math.sin(a) * 0.69, 0.28, Math.cos(a) * 0.45])), b: v3.add(J.pel, mv(Mp, [Math.sin(b) * 0.69, 0.28, Math.cos(b) * 0.45])), ra: 0.07, rb: 0.07, m: 'leath', line: 1 }); }
  { const pts = [[-0.55, 0.62, 0.42], [-0.1, 0.25, 0.56], [0.35, -0.2, 0.55], [0.62, -0.6, 0.36]].map(q => v3.add(J.chest, mv(Mc, q))); S.stroke(pts, 0.06, 'leath'); }
  // 목 · 등세모근 · 삼각근
  S.cone(J.neck, v3.add(J.neck, mv(Mc, [0, 0.42, 0.04])), 0.3, 0.26, sk, { k: 0.06 });
  for (const k of ['R', 'L']) { S.cone(v3.add(J.neck, mv(Mc, [0, 0.12, -0.05])), J['sh' + k], 0.24, 0.22, cl, { k: 0.12 }); S.sph(J['sh' + k], 0.33, cl, { k: 0.08 }); }
  // 팔: 윗팔(이두 · 삼두 어긋남) · 아래팔(팔꿈치 밑이 가장 넓은 쐐기) · 손목 잘록
  for (const k of ['R', 'L']) {
    const sh = J['sh' + k], el = J['el' + k], wr = J['wr' + k];
    S.cone(sh, el, 0.27, 0.2, cl, { k: 0.06 });
    S.sph(el, 0.2, cl, { k: 0.05 });
    const fm = v3.lerp(el, wr, 0.28);
    S.cone(el, fm, 0.2, 0.22, k === 'R' ? 'sleeve' : cl, { k: 0.05 }); S.cone(fm, wr, 0.21, 0.14, k === 'R' ? 'sleeve' : cl, { k: 0.05 });
    // 소매 끝(가죽 토시)
    S.cone(v3.lerp(el, wr, 0.6), v3.lerp(el, wr, 0.92), 0.19, 0.16, 'leath', { k: 0.02 });
  }
  // 다리 · 장화
  for (const k of ['R', 'L']) {
    const hip = J['hip' + k], kn = J['kn' + k], an = J['an' + k], to = J['to' + k];
    S.cone(hip, kn, 0.4, 0.27, 'pants', { k: 0.1 }); S.sph(kn, 0.26, 'pants', { k: 0.05 });
    S.cone(kn, v3.lerp(kn, an, 0.35), 0.26, 0.27, 'boot', { k: 0.05 }); S.cone(v3.lerp(kn, an, 0.35), an, 0.27, 0.19, 'boot', { k: 0.05 });
    S.cone(an, to, 0.2, 0.16, 'boot', { k: 0.08 }); S.ell(v3.lerp(an, to, 0.15), [0.2, 0.14, 0.26], 'boot', { M: Mp, k: 0.06 });
  }
}

module.exports = { DIM, joints, handFrame, fist, limpHand, sword, ulanBody };
