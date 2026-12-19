'use strict';
// 머리 짓기(BIBLE.md §5): 머리 높이 H = 1(정수리 0.5 → 턱 −0.5). +x = 인물의 왼쪽(정면일 때 화면 오른쪽), +y 위, +z 얼굴 앞.
// 두개(달걀) + 얼굴 덩이 + 턱 상자 + 턱끝 + 광대 + 눈썹뼈 + 코 쐐기 + 귀. 눈은 눈구멍을 파고 눈알을 넣고 눈꺼풀을 덮는다.
// 입은 다물면 선, 벌리면 실제로 파서 안쪽 어둠과 이를 넣는다. 그래서 앞 · ¾ · 옆 어디서 보아도 같은 얼굴이다.
const { v3, rotM, mm, frame } = require('./figv2');

// 머리 좌표로 기본체를 놓는 손잡이
function HB(S, F) {
  const P = q => F.p(q), M = r => r ? mm(F.M, rotM(...r)) : F.M;
  const clip = cl => cl && cl.map(c => { const n = F.d([c[0], c[1], c[2]]); const nl = Math.hypot(c[0], c[1], c[2]); const nn = v3.mul(n, 1 / nl); return [nn[0], nn[1], nn[2], c[3] / nl + v3.dot(nn, F.o)]; });
  const o2 = o => Object.assign({}, o, { clip: clip(o.clip), hf: F });
  const H = {
    S, F,
    ell: (c, r, m, o = {}) => S.ell(P(c), r, m, Object.assign(o2(o), { M: M(o.rot) })),
    sph: (c, r, m, o = {}) => S.sph(P(c), r, m, o2(o)),
    cone: (a, b, ra, rb, m, o = {}) => S.cone(P(a), P(b), ra, rb, m, o2(o)),
    box: (c, h, m, o = {}) => S.box(P(c), h, m, Object.assign(o2(o), { M: M(o.rot) })),
    // 머리 앞(+z)에서 −z로 쏘아 표면 점을 찾는다(머리 좌표)
    snap(x, y, dir, z0) {
      // (x, y): 앞에서 −z로 · (x, y, z) + dir: 그 점에서 dir 반대쪽 1.2만큼 물러나 dir로
      let t = 0; const dd = dir || [0, 0, -1];
      const start = z0 != null ? [x - dd[0] * 1.2, y - dd[1] * 1.2, z0 - dd[2] * 1.2] : [x, y, 1.2];
      for (let i = 0; i < 200; i++) { const q = v3.add(start, v3.mul(dd, t)), d = S.map(P(q), 0); if (d < 0.002) return q; t += Math.max(d * 0.8, 0.002); if (t > 3) break; }
      return null;
    },
    // 표면을 따라 선을 긋는다: pts = [[x,y],…](머리 좌표) · r = 굵기(하나 또는 점마다) · lift = 표면에서 솟는 양(굵기 배)
    line(pts, r, m, o = {}) {
      const rr = Array.isArray(r) ? r : pts.map(() => r), lift = o.lift != null ? o.lift : 0.45;
      const W = []; pts.forEach((p, i) => { const q = H.snap(p[0], p[1], o.dir, p[2]); if (!q) return; const n = o.dir ? v3.mul(o.dir, -1) : [0, 0, 1]; W.push(P(v3.add(q, v3.mul(n, rr[i] * lift - (o.sink || 0))))); });
      if (W.length >= 2) S.stroke(W, rr.slice(0, W.length), m, o.dd ? { dd: o.dd } : {});
      if (W.length === 1) S.add({ t: 'sph', c: W[0], r: rr[0], m, line: 1 });
    },
  };
  return H;
}
// 부드러운 곡선: 점 목록을 이어 n개로(캣멀롬)
function curve(pts, n = 8) {
  const o = []; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; o.push([0, 1].map(j => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); } }
  o.push(pts[pts.length - 1]); return o;
}

// 기본 얼굴 틀(어른 남자). 인물마다 덮어쓴다.
const BASE = {
  skin: 'skin', hair: 'hairK', iris: 'irisB', brow: 'hairK',
  cran: { c: [0, 0.1, -0.05], r: [0.36, 0.41, 0.43] },
  face: { c: [0, -0.06, 0.12], r: [0.27, 0.3, 0.3] },
  jaw: { y: -0.3, w: 0.26, h: 0.12, d: 0.2, z: 0.06, rr: 0.07, k: 0.12, flare: 0 },
  chin: { y: -0.42, z: 0.2, w: 0.11, h: 0.07, d: 0.09 },
  cheek: { x: 0.2, y: -0.04, z: 0.19, r: [0.1, 0.07, 0.1] },
  ridge: { y: 0.075, z: 0.31, r: 0.05, w: 0.24 },
  nose: { top: [0, 0.06, 0.35], tip: [0, -0.125, 0.465], r0: 0.03, r1: 0.05, wing: 0.05 },
  eye: { x: 0.125, y: -0.005, z: 0.272, r: 0.064, sock: 0.074 },
  mouth: { y: -0.255, w: 0.085, lip: 0.05 },
  ear: { x: 0.355, y: -0.04, z: -0.02, r: [0.05, 0.115, 0.08] },
  neck: { r0: 0.18, r1: 0.2, z: -0.07 },
};
const merge = (a, b) => { const o = Object.assign({}, a); for (const k in b) o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k]) ? merge(a[k], b[k]) : b[k]; return o; };

// 표정 기본값
const EX0 = { browIn: 0, browUp: 0, browOut: 0, lid: 0.12, lidLow: 0.0, gaze: [0, 0], lidTilt: 0, mouth: { w: 1, open: 0, corner: 0, teeth: 0, wide: 0, side: 0 }, crease: [], tear: 0 };

// 머리 하나를 장면에 짓는다. F = 머리 틀(frame), C = 인물 틀, E = 표정
function buildHead(S, F, C, E, opt = {}) {
  C = merge(BASE, C); E = merge(EX0, E || {});
  const H = HB(S, F), sk = C.skin, k = 0.06;
  // 목 · 어깨 위(흉상)
  if (!opt.noNeck) {
    // 목: 뒤는 두개 밑에서, 앞은 턱 밑에서 시작해 앞으로 기운 기둥 + 목빗근 두 줄(귀 뒤 → 목 아래 오목)
    H.cone([0, -0.22, C.neck.z - 0.04], [0, -0.82, C.neck.z + 0.06], C.neck.r0, C.neck.r1, sk, { k: 0.05 });
    if (!C.soft) for (const s of [-1, 1]) H.cone([s * 0.24, -0.1, -0.06], [s * 0.04, -0.78, 0.15], 0.045, 0.05, sk, { k: 0.06 });
  }
  // 두개 · 얼굴 · 턱
  H.ell(C.cran.c, C.cran.r, sk, { k: 0 });
  H.ell(C.face.c, C.face.r, sk, { k: 0.13 });
  const J = C.jaw; H.box([0, J.y, J.z], [J.w, J.h, J.d], sk, { rr: J.rr, k: J.k, rot: [0, -6, 0] });
  if (J.flare) for (const s of [-1, 1]) H.ell([s * (J.w - 0.02), J.y + 0.02, J.z - 0.08], [0.06, 0.08, 0.08], sk, { k: 0.08 }); // 턱 모서리(깨문 턱 근육)
  const Ch = C.chin; H.ell([0, Ch.y, Ch.z], [Ch.w, Ch.h, Ch.d], sk, { k: 0.08 });
  for (const s of [-1, 1]) H.ell([s * C.cheek.x, C.cheek.y, C.cheek.z - 0.01], C.cheek.r, sk, { k: C.soft ? 0.16 : 0.11, rot: [s * 20, 0, 0] });
  // 눈썹뼈: 가운데에서 살짝 앞으로 솟은 두 관
  const R = C.ridge; for (const s of [-1, 1]) H.cone([s * 0.02, R.y + 0.005, R.z + 0.03], [s * R.w, R.y + 0.01, R.z - 0.06], R.r, R.r * 0.8, sk, { k: 0.07 });
  // 코: 쐐기(콧등 관) + 코끝 + 콧방울
  const N = C.nose; H.cone(N.top, N.tip, N.r0, N.r1, sk, { k: 0.05 });
  for (const s of [-1, 1]) H.sph([s * N.wing, N.tip[1] + 0.01, N.tip[2] - 0.05], 0.042, sk, { k: 0.04 });
  // 입술 덩이(윗입술 · 아랫입술)
  const Mo = C.mouth; if (!C.noUpperLip) H.ell([0, Mo.y + 0.028, 0.33 + (C.lipZ || 0) + 0.02], [0.09 * Mo.w / 0.085, 0.028, 0.045], sk, { k: 0.06 });
  if (!C.child) H.ell([0, Mo.y - 0.03, 0.31 + (C.lipZ || 0) + 0.02], [0.075 * Mo.w / 0.085, 0.028, 0.045], sk, { k: 0.06 });
  // 귀
  if (!C.noEar) for (const s of [-1, 1]) { if (C.earGone === s) continue; H.ell([s * C.ear.x, C.ear.y, C.ear.z], C.ear.r, sk, { k: 0.03, rot: [s * -25, 0, s * 8] }); }
  // 눈구멍
  const e = C.eye;
  for (const s of [-1, 1]) H.sph([s * e.x, e.y + 0.008, e.z + 0.045], e.sock, sk, { sub: 1, k: 0.04 });
  // 벌린 입: 파고, 안쪽 어둠과 이
  const open = E.mouth.open || 0, mw = Mo.w * (E.mouth.w || 1) * (1 + (E.mouth.wide || 0) * 0.5);
  const my = Mo.y - open * 0.03 + (E.mouth.side || 0) * 0;
  if (open > 0) {
    H.ell([0, my - 0.005, 0.34], [mw * 1.05, 0.018 + open * 0.05, 0.1], sk, { sub: 1, k: 0.025 });
    H.ell([0, my - 0.01, 0.2], [mw * 1.1, 0.04 + open * 0.06, 0.12], 'mouthIn', {});
    if (E.mouth.teeth) { H.box([0, my + open * 0.032, 0.255], [mw * 0.78, 0.016, 0.05], 'teeth', { rr: 0.012 }); if (E.mouth.teeth > 1) H.box([0, my - open * 0.04, 0.245], [mw * 0.7, 0.014, 0.05], 'teeth', { rr: 0.012 }); }
  }
  // 눈알 · 눈꺼풀
  const gz = E.gaze;
  for (const s of [-1, 1]) {
    const c = [s * e.x, e.y, e.z];
    const g = v3.nrm([gz[0] + s * 0.04, gz[1], 1]);
    H.sph(c, e.r, E.hollow || (E.one && s < 0) ? 'eyeHollow' : 'eyeball', { gaze: F.d(g), ec: F.p(c), er: e.r, iris: C.iris, irisR: C.irisR || 0.5, side: s });
    // 윗꺼풀: 눈알보다 조금 큰 구를 기운 평면으로 잘라 위쪽만. lid 0 = 활짝 · 1 = 감음
    const tilt = (E.lidTilt || 0) * s * -1; // + = 바깥쪽 끝이 처짐(슬픔)
    const lidH = e.r * (0.55 - 1.45 * (E.lid || 0));
    const nU = v3.nrm([Math.sin(tilt * 0.6) * 1, 1, -0.35]);
    H.sph(c, e.r * 1.09, sk, { clip: [[nU[0], nU[1], nU[2], v3.dot(nU, c) + lidH]], k: 0.01 });
    // 아랫꺼풀
    const lowH = e.r * (0.82 - 1.2 * (E.lidLow || 0));
    const nL = v3.nrm([0, -1, 0.3]);
    H.sph(c, e.r * (C.child ? 1.02 : 1.05), sk, { clip: [[nL[0], nL[1], nL[2], v3.dot(nL, c) + lowH]], k: 0.01 });
  }
  if (C.build) C.build(H, E, C); // 머리칼 · 수염 · 모자 · 흉터 …
  // ---- 선(표면 위) ----
  const ex = e.x, ey = e.y;
  for (const s of [-1, 1]) {
    // 윗꺼풀 선: 눈 위 가장자리, 바깥으로 갈수록 굵다
    const lidY = ey + e.r * (0.55 - 1.45 * (E.lid || 0)) * 0.92, tl = (E.lidTilt || 0) * 0.03;
    const lp = [[s * (ex - e.r * 0.95), lidY - 0.012 - tl * -1 * 0], [s * (ex - e.r * 0.3), lidY + 0.006], [s * (ex + e.r * 0.35), lidY + 0.004], [s * (ex + e.r * 1.0), lidY - 0.014 - tl]];
    H.line(curve(lp, 3), curve(lp, 3).map((_, i, a) => 0.0075 + 0.006 * (s > 0 ? i / a.length : 1 - i / a.length)), 'lash', { lift: 0.2 });
    // 눈썹: 눈썹뼈 위 털 획(안쪽 끝이 굵다)
    const bU = E.browUp || 0, bI = E.browIn || 0, bO = E.browOut || 0;
    const by = C.ridge.y + 0.035 + bU * 0.04;
    const bp = [[s * 0.045, by - bI * 0.05 + 0.004], [s * 0.12, by + 0.016 - bI * 0.02 + bO * 0.01], [s * 0.2, by + 0.006 + bO * 0.035], [s * 0.255, by - 0.022 + bO * 0.045]];
    H.line(curve(bp, 3), curve(bp, 3).map((_, i, a) => (C.browR || 0.02) * (1 - 0.55 * i / a.length)), 'browHair', { lift: 0.5 });
  }
  // 입선 · 입꼬리
  if (!open) {
    const cr = (E.mouth.corner || 0) * 0.03, sd = (E.mouth.side || 0) * 0.02;
    const mp = [[-mw, my + cr - sd], [-mw * 0.45, my - 0.006], [0, my - 0.004], [mw * 0.45, my - 0.006], [mw, my + cr + sd]];
    H.line(curve(mp, 3), 0.0105, 'lipLine', { lift: 0.3 });
  }
  // 주름(힘 · 울음)
  for (const c of E.crease || []) {
    if (c === 'brow') for (const s of [-1, 1]) H.line([[s * 0.03, C.ridge.y + 0.06], [s * 0.022, C.ridge.y + 0.0]], 0.008, 'crease', { lift: 0.2 });
    if (c === 'naso') for (const s of [-1, 1]) H.line(curve([[s * (C.nose.wing + 0.035), C.nose.tip[1] + 0.01], [s * (mw + 0.035), my + 0.0], [s * (mw + 0.03), my - 0.05]], 3), 0.009, 'crease', { lift: 0.2 });
    if (c === 'nose') H.line([[-0.03, C.ridge.y - 0.005], [0.03, C.ridge.y - 0.005]], 0.008, 'crease', { lift: 0.2 });
    if (c === 'eye') for (const s of [-1, 1]) for (const d of [0, 1]) H.line([[s * (ex + e.r * 1.25), ey + 0.01 - d * 0.03], [s * (ex + e.r * 1.6), ey + 0.025 - d * 0.05]], 0.0075, 'crease', { lift: 0.2 });
    if (c === 'under') for (const s of [-1, 1]) H.line(curve([[s * (ex - e.r * 0.8), ey - e.r * 1.25], [s * ex, ey - e.r * 1.45], [s * (ex + e.r * 0.8), ey - e.r * 1.25]], 3), 0.008, 'crease', { lift: 0.2 });
    if (c === 'old') for (const s of [-1, 1]) { H.line([[s * 0.06, 0.24], [s * 0.2, 0.25]], 0.007, 'crease', { lift: 0.2 }); H.line([[s * 0.05, 0.19], [s * 0.18, 0.2]], 0.007, 'crease', { lift: 0.2 }); }
  }
  if (E.tear) for (const s of (E.tear > 1 ? [-1, 1] : [1])) H.line(curve([[s * (ex + 0.01), ey - e.r * 1.1], [s * (ex + 0.03), ey - 0.14], [s * (ex + 0.02), ey - 0.24]], 3), [0.011, 0.011, 0.012, 0.012, 0.013, 0.013, 0.012], 'tear', { lift: 0.4 });
  return H;
}

// 재질 표(머리용): 눈알은 시선 쪽에 홍채 · 동공 · 빛점
function faceMats(C, o = {}) {
  C = merge(BASE, C);
  const sk = C.skin;
  return {
    [sk]: { ramp: sk },
    skin: { ramp: 'skin' }, skinC: { ramp: 'skinC' },
    eyeball: { ramp: 'eye', noRim: 1, noShadow: 1, fn(c, s) {
      const P = c.P; const n = v3.nrm(v3.sub(c.p, P.ec)); const d = v3.dot(n, P.gaze);
      const ir = Math.cos((P.irisR || 0.5) * 1.05);
      if (v3.dot(n, v3.nrm(v3.add(P.gaze, [-0.22, 0.26, 0]))) > 0.988) return ['eye', 4]; // 빛점(열쇠 빛 쪽)
      if (d > 0.985) return ['mouth', 0];
      if (d > ir) { // 홍채: 위쪽은 눈꺼풀 그늘
        const up = n[1] - P.gaze[1]; const st = C.glowEye ? (d > 0.93 ? 4 : 3) : (up > 0.1 ? 1 : 2); return [P.iris || 'irisB', st]; }
      return ['eye', Math.max(2, Math.min(3, s - 1))];
    } },
    lash: { ramp: 'mouth', fn: () => ['mouth', 0] },
    eyeHollow: { ramp: 'mouth', fn: (c, s) => ['robe', Math.max(0, Math.min(2, s - 2))] }, // 빈 눈(실에 붙들린 단장 · 노인의 감긴 눈)
    lipLine: { ramp: 'mouth', fn: () => ['mouth', 1] },
    crease: { ramp: sk, fn: (c, s) => [sk, Math.max(1, s - 2)] },
    browHair: { ramp: C.brow, fn: (c, s) => [C.brow, Math.max(0, Math.min(2, s - 2))] },
    mouthIn: { ramp: 'mouth', fn: () => ['mouth', 0] },
    teeth: { ramp: 'mouth', fn: (c, s) => ['mouth', s >= 4 ? 4 : 3] },
    tear: { ramp: 'eye', fn: (c, s) => ['eye', s >= 4 ? 4 : 3] },
  };
}

module.exports = { buildHead, faceMats, HB, curve, BASE, merge };
