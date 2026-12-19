'use strict';
// 인물 아홉의 얼굴 틀(BIBLE.md §5)과 표정. 얼굴 설정도(모델 시트) · 대화 얼굴 · 근접 판이 모두 이 표를 읽는다.
//   node tools/janyeol_art/faces2.js 출력폴더   → 인물마다 설정도 PNG(앞 · ¾ · 옆 + 표정 셋, 1배와 3배)
const { Scene, frame, rotM, trace, light, despeckle, merge, islands, overlapShade, outline, toRGBA, v3 } = require('./figv2');
const { buildHead, faceMats, curve } = require('./head2');

// ---------- 머리칼 · 수염 도우미(머리 좌표) ----------
// 두개를 덮는 머리칼 껍질: 앞머리선 · 옆선을 평면으로 자른다
function cap(H, C, m, o = {}) {
  const c = C.cran ? C.cran.c : [0, 0.1, -0.05], r = (C.cran ? C.cran.r : [0.36, 0.41, 0.43]).map(v => v + (o.th || 0.03));
  const front = o.front != null ? o.front : 0.2; // 이마 위 머리선 높이
  const n = v3.nrm([0, 1, -(o.slope || 0.55)]);
  const cl = [[n[0], n[1], n[2], v3.dot(n, [0, front, 0.38])]];
  if (o.nape != null) cl.push([0, 1, 0, o.nape]);
  return H.ell([c[0], c[1] + (o.dy != null ? o.dy : 0.025), c[2] - (o.back != null ? o.back : 0.02)], r, m, { clip: cl, k: o.k || 0.05 });
}
// 뭉치(끝이 가는 머리 다발): 점 목록을 이어 원뿔대로
function lock(H, pts, r0, r1, m, o = {}) { for (let i = 0; i + 1 < pts.length; i++) { const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1); H.cone(pts[i], pts[i + 1], r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, m, { k: o.k != null ? o.k : 0.03, cast: o.cast != null ? o.cast : 0 }); } }

// 짧은 머리 다발을 두개 위에 고루 눕힌다(정해진 자리 · 난수 없음). dir: 머리칼이 눕는 쪽(뒤 = 1)
function tufts(H, Cn, m, dir = 1, o = {}) {
  const c = Cn.cran ? Cn.cran.c : [0, 0.1, -0.05], r = Cn.cran ? Cn.cran.r : [0.36, 0.41, 0.43];
  const rows = o.rows || [[70, 5], [45, 7], [20, 8], [-5, 8]]; // [위도(도), 개수]
  rows.forEach(([lat, n], ri) => { for (let i = 0; i < n; i++) {
    const lon = -150 + (300 / (n - 1 || 1)) * i + (ri % 2 ? 12 : 0); // 0 = 앞
    const la = lat * Math.PI / 180, lo = lon * Math.PI / 180;
    const p = [c[0] + Math.sin(lo) * Math.cos(la) * (r[0] + 0.03), c[1] + Math.sin(la) * (r[1] + 0.03), c[2] + Math.cos(lo) * Math.cos(la) * (r[2] + 0.03)];
    if (p[2] > 0.18 && p[1] < 0.3) continue; // 이마는 비운다
    const q = [p[0] * 1.06, p[1] + (o.drop || 0.02) - 0.05 * dir * (1 - Math.abs(Math.sin(la))), p[2] - 0.07 * dir * Math.cos(lo)];
    H.cone(p, q, o.r0 || 0.05, o.r1 || 0.022, m, { k: 0.025 });
  } });
}
// 머리칼 뭉치 덮개: 두개 위에 고르게 흩은 점(피보나치 구)마다, 가마(crown)에서 퍼져 나가 중력으로 휘는 끝이 가는 다발을 눕힌다.
// 다발끼리 겹치는 틈 · 끝이 실루엣을 깨고, 다발마다 빛 쪽 · 그늘 쪽이 생긴다(한 덩이 모자가 되지 않게). 난수 없음.
// o: crown(가마, 머리 좌표) · n(점 수) · len(다발 길이) · r(굵기) · grav(중력 섞음 0~1) · keep(p → 덮을 자리인가) · th(두개에서 뜬 높이)
function mane(H, Cn, m, o = {}) {
  const c = Cn.cran ? Cn.cran.c : [0, 0.1, -0.05], r = Cn.cran ? Cn.cran.r : [0.36, 0.41, 0.43];
  const N = o.n || 46, crown = o.crown || [0, 0.5, -0.1], ga = Math.PI * (3 - Math.sqrt(5));
  const base = cap(H, Cn, m, { front: o.front != null ? o.front : 0.22, slope: o.slope || 0.5, th: o.capTh || 0.0, nape: o.nape, k: 0.03 }); // 밑바탕(빈틈을 막는다)
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + 0.5) / N * 2, rad = Math.sqrt(1 - y * y), th = ga * i;
    const u = [Math.cos(th) * rad, y, Math.sin(th) * rad];
    const p = [c[0] + u[0] * (r[0] + (o.th || 0.01)), c[1] + u[1] * (r[1] + (o.th || 0.01)), c[2] + u[2] * (r[2] + (o.th || 0.01))];
    if (o.keep && !o.keep(p)) continue;
    if (!o.keep && (p[1] < (p[2] > 0.15 ? 0.2 : p[2] > -0.1 ? 0.02 : -0.2))) continue;
    const nrm = v3.nrm([u[0] / r[0], u[1] / r[1], u[2] / r[2]]);
    let f = v3.sub(p, crown); f = v3.sub(f, v3.mul(nrm, v3.dot(f, nrm))); f = v3.nrm(v3.add(v3.nrm(f), [0, -(o.grav || 0.3), 0]));
    if (o.flow) f = v3.nrm(o.flow(p, f));
    const L = (o.len || 0.22) * (0.85 + 0.3 * ((i * 7) % 5) / 4), R = (o.r || 0.075) * (0.85 + 0.3 * ((i * 3) % 4) / 3);
    const a = v3.add(p, v3.mul(nrm, R * 0.35)), b = v3.add(v3.add(a, v3.mul(f, L * 0.55)), v3.mul(nrm, R * 0.05)), e = v3.add(v3.add(b, v3.mul(v3.nrm(v3.add(f, [0, -(o.droop || 0.35), 0])), L * 0.45)), v3.mul(nrm, -R * 0.4));
    const a0 = v3.add(a, v3.mul(f, -L * 0.12)); // 뿌리는 가늘게(머리선에서 공처럼 보이지 않게)
    H.cone(a0, a, R * 0.45, R, m, { k: 0.012, cast: 0 }); H.cone(a, b, R, R * 0.7, m, { k: 0.012, cast: 0 }); H.cone(b, e, R * 0.7, R * 0.18, m, { k: 0.012, cast: 0 });
  }
  return base;
}
// 머리칼 결: 정수리 쪽에서 내려다보며 (x, z) 점을 따라 한 단 어두운 선을 긋는다(뭉치를 가르는 틈)
function strands(H, m, list, o = {}) { for (const L of list) H.line(curve(L.map(q => [q[0], 0.9, q[1]]), 3), o.r || 0.012, m + 'Line', { dir: [0, -1, 0], lift: 0.6 }); }
// ---------- 인물 ----------
const C = {};
// 울란: 서른 중반의 용병. 짧게 친 검은 머리 · 짧은 수염 · 각진 턱 · 굵은 목 · 회청 눈. 파란 망토와 가죽 띠.
C.ulan = {
  name: 'ULAN', skin: 'skin', hair: 'hairK', brow: 'hairK', iris: 'irisB', cloth: 'cloak', irisR: 0.62, noUpperLip: 1,
  jaw: { w: 0.275, h: 0.13, flare: 1, rr: 0.06 }, chin: { w: 0.12, h: 0.075, z: 0.21 }, neck: { r0: 0.215, r1: 0.26 },
  nose: { tip: [0, -0.125, 0.44], r1: 0.052 }, browR: 0.024,
  build(H, E) {
    mane(H, this, 'hairK', { crown: [0, 0.42, -0.3], n: 96, len: 0.1, r: 0.052, grav: 0.1, droop: 0.06, front: 0.22, keep: p => p[1] > (p[2] > 0.2 ? 0.24 : p[2] > -0.05 ? 0.1 : -0.18) });
    // 옆머리(구레나룻으로 수염에 이어진다)
    for (const s of [-1, 1]) H.ell([s * 0.315, 0.06, 0.06], [0.055, 0.16, 0.1], 'hairK', { k: 0.02, rot: [0, 0, s * -6] });
    // 짧게 친 머리의 뭉치: 정수리에서 뒤 · 옆으로 눕는 짧은 다발(실루엣이 매끈한 모자가 되지 않게)
    // 관자놀이: 머리선이 옆에서 내려온다
    for (const s of [-1, 1]) H.ell([s * 0.29, 0.17, 0.16], [0.07, 0.1, 0.1], 'hairK', { k: 0.03 });
    // 짧은 앞머리 뭉치 몇 개(이마 쪽으로 흩어진)
    lock(H, [[-0.12, 0.36, 0.3], [-0.06, 0.26, 0.38]], 0.06, 0.025, 'hairK');
    lock(H, [[0.05, 0.38, 0.29], [0.1, 0.27, 0.37]], 0.06, 0.022, 'hairK');
    lock(H, [[0.18, 0.33, 0.27], [0.23, 0.24, 0.32]], 0.05, 0.02, 'hairK');
    // 짧은 수염: 턱선을 따라 말굽꼴(턱끝 · 양쪽 턱 · 콧수염)
    H.ell([0, -0.4, 0.2], [0.15, 0.1, 0.11], 'beard', { k: 0.03, cast: 0 });
    for (const s of [-1, 1]) { H.cone([s * 0.29, -0.05, 0.05], [s * 0.25, -0.28, 0.12], 0.045, 0.06, 'beard', { k: 0.03, cast: 0 }); H.cone([s * 0.25, -0.28, 0.12], [s * 0.1, -0.39, 0.23], 0.06, 0.07, 'beard', { k: 0.03, cast: 0 }); }
    H.cone([-0.1, -0.205, 0.355], [0.1, -0.205, 0.355], 0.022, 0.022, 'beard', { k: 0.02, cast: 0 });
    H.cone([-0.1, -0.205, 0.355], [-0.12, -0.25, 0.32], 0.02, 0.014, 'beard', { k: 0.02, cast: 0 });
    H.cone([0.1, -0.205, 0.355], [0.12, -0.25, 0.32], 0.02, 0.014, 'beard', { k: 0.02, cast: 0 });
  },
};

// 이벨: 대장장이 단장의 딸, 열두 살쯤. 머리가 크고 얼굴이 아래로 모인다. 붉은 갈색 머리를 뒤로 묶고 앞머리가 이마를 덮는다. 초록 옷.
C.ibel = {
  name: 'IBEL', soft: 1, noEar: 1, bodyW: 0.72, skin: 'skin', hair: 'hairR', brow: 'hairR', iris: 'irisH', irisR: 0.66, cloth: 'dress', browR: 0.017,
  cran: { c: [0, 0.12, -0.04], r: [0.37, 0.4, 0.42] }, face: { c: [0, -0.1, 0.1], r: [0.25, 0.27, 0.28] },
  jaw: { y: -0.31, w: 0.2, h: 0.1, d: 0.17, rr: 0.09, z: 0.05 }, chin: { y: -0.42, w: 0.1, h: 0.065, z: 0.17 },
  cheek: { x: 0.19, y: -0.12, z: 0.2, r: [0.11, 0.09, 0.1] }, ridge: { y: 0.03, r: 0.035, z: 0.3 },
  nose: { top: [0, -0.01, 0.34], tip: [0, -0.15, 0.41], r0: 0.022, r1: 0.036, wing: 0.035 },
  eye: { x: 0.13, y: -0.055, z: 0.27, r: 0.072, sock: 0.08 }, mouth: { y: -0.29, w: 0.07 }, neck: { r0: 0.15, r1: 0.16 },
  ear: { y: -0.08, r: [0.045, 0.1, 0.07] },
  build(H) {
    mane(H, this, 'hairR', { crown: [0.03, 0.52, 0.05], n: 52, len: 0.24, r: 0.08, grav: 0.45, droop: 0.35, front: 0.18, keep: p => p[1] > (p[2] > 0.15 ? 0.14 : -0.05) });
    // 앞머리: 이마를 덮는 뭉치 넷(가운데가 갈라진다)
    // 이마에 붙은 앞머리: 넓은 뭉치 셋(가운데에서 갈라진다), 끝이 눈썹 위에서 가늘어진다
    lock(H, [[-0.04, 0.4, 0.27], [-0.1, 0.24, 0.34], [-0.13, 0.11, 0.33]], 0.075, 0.025, 'hairR', { k: 0.05 });
    lock(H, [[-0.16, 0.37, 0.25], [-0.24, 0.2, 0.28], [-0.28, 0.06, 0.25]], 0.07, 0.025, 'hairR', { k: 0.05 });
    lock(H, [[0.06, 0.4, 0.27], [0.12, 0.25, 0.34], [0.15, 0.13, 0.33]], 0.07, 0.025, 'hairR', { k: 0.05 });
    lock(H, [[0.18, 0.36, 0.25], [0.25, 0.2, 0.28], [0.29, 0.05, 0.24]], 0.065, 0.025, 'hairR', { k: 0.05 });
    // 귀 앞으로 흘러내린 옆머리
    for (const s of [-1, 1]) lock(H, [[s * 0.33, 0.12, 0.1], [s * 0.35, -0.1, 0.12], [s * 0.32, -0.28, 0.1]], 0.06, 0.02, 'hairR');
    // 정수리 뒤에서 묶어 늘어뜨린 꼬리
    H.sph([0, 0.2, -0.43], 0.08, 'hairR', { k: 0.04 });
    lock(H, [[0, 0.2, -0.47], [0.02, 0.0, -0.56], [0.0, -0.25, -0.52], [-0.03, -0.5, -0.44]], 0.085, 0.025, 'hairR', { k: 0.02 });
    H.cone([-0.05, 0.22, -0.46], [0.05, 0.22, -0.46], 0.03, 0.03, 'leath', { k: 0.0 }); // 묶은 끈
  },
};
// 요르: 진홍 외투의 궁수. 좁은 얼굴 · 높은 광대 · 매부리코 · 아침에 깎다 만 수염 · 뒤로 넘겨 묶은 밝은 갈색 머리.
C.yor = {
  name: 'YOR', skin: 'skin', hair: 'hairL', brow: 'hairL', iris: 'irisH', cloth: 'coatR', beardR: 'hairL',
  cran: { r: [0.34, 0.41, 0.43] }, jaw: { w: 0.235, h: 0.12, rr: 0.05, z: 0.05 }, chin: { w: 0.1, h: 0.07, z: 0.21 },
  cheek: { x: 0.2, y: 0.0, z: 0.19, r: [0.09, 0.06, 0.09] }, nose: { top: [0, 0.06, 0.36], tip: [0, -0.13, 0.48], r0: 0.032, r1: 0.04, wing: 0.042 },
  eye: { r: 0.058 }, browR: 0.018,
  build(H) {
    mane(H, this, 'hairL', { crown: [0.04, 0.52, 0.12], n: 40, len: 0.26, r: 0.08, grav: 0.3, droop: 0.25, front: 0.26, flow: (p, f) => v3.add(f, [0, 0, -0.3]), keep: p => p[1] > (p[2] > 0.2 ? 0.28 : p[2] > -0.05 ? 0.1 : -0.16) });
    // 뒤로 넘긴 머리 결(앞에서 뒤로 눕는 뭉치)
    for (const x of [-0.2, -0.07, 0.07, 0.2]) lock(H, [[x, 0.34, 0.24], [x * 1.15, 0.45, 0.0], [x * 1.05, 0.36, -0.3]], 0.05, 0.035, 'hairL');
    lock(H, [[0, 0.22, -0.42], [0.02, 0.02, -0.52], [0.0, -0.18, -0.48]], 0.06, 0.02, 'hairL'); // 짧은 꽁지
    lock(H, [[0.15, 0.3, 0.3], [0.24, 0.12, 0.34], [0.27, 0.0, 0.3]], 0.03, 0.012, 'hairL'); // 이마로 빠진 한 가닥
    // 깎다 만 수염: 턱 아래 · 볼에 얇게(뭉치 무늬가 그대로 털 결)
    
  },
};
// 미라: 창잡이. 길고 검푸른 머리를 낮게 묶었다. 곧은 코 · 다문 입 · 단단한 눈. 어른 여자.
C.mira = {
  name: 'MIRA', soft: 1, noEar: 1, bodyW: 0.85, skin: 'skin', hair: 'hairB', brow: 'hairB', iris: 'irisB', cloth: 'cloth', browR: 0.016,
  cran: { r: [0.35, 0.4, 0.42] }, face: { r: [0.25, 0.29, 0.29] }, jaw: { w: 0.215, h: 0.11, rr: 0.07, z: 0.05 }, chin: { w: 0.09, h: 0.065, z: 0.2 },
  cheek: { x: 0.19, y: -0.03, z: 0.19, r: [0.09, 0.06, 0.09] }, ridge: { r: 0.038 },
  nose: { top: [0, 0.05, 0.35], tip: [0, -0.13, 0.45], r0: 0.026, r1: 0.04, wing: 0.038 }, eye: { r: 0.062 }, mouth: { w: 0.075 }, neck: { r0: 0.15, r1: 0.17 },
  build(H) {
    mane(H, this, 'hairB', { crown: [0, 0.48, 0.28], n: 34, len: 0.44, r: 0.09, grav: 0.6, droop: 0.5, front: 0.24, flow: (p, f) => v3.add(f, [0, -0.2, -0.35]), keep: p => p[1] > (p[2] > 0.2 ? 0.26 : -0.1) });
    // 가운데 가르마에서 양쪽으로 쓸어내린 머리 · 귀를 덮고 목 뒤에서 묶는다
    for (const s of [-1, 1]) { lock(H, [[s * 0.03, 0.42, 0.25], [s * 0.22, 0.32, 0.25], [s * 0.34, 0.1, 0.14], [s * 0.33, -0.12, 0.0]], 0.06, 0.04, 'hairB'); lock(H, [[s * 0.33, -0.12, 0.0], [s * 0.2, -0.35, -0.25]], 0.05, 0.04, 'hairB'); }
    H.sph([0, -0.34, -0.36], 0.07, 'hairB', { k: 0.03 });
    lock(H, [[0, -0.36, -0.4], [0.02, -0.6, -0.44], [0.0, -0.9, -0.4]], 0.075, 0.035, 'hairB', { k: 0.02 });
    H.cone([-0.05, -0.38, -0.4], [0.05, -0.38, -0.4], 0.026, 0.026, 'leath');
  },
};
// 도른: 방패잡이. 크고 넓은 턱 · 덥수룩한 수염 · 처진 졸린 눈꺼풀 · 큰 코 · 짧은 곱슬머리.
C.dorn = {
  name: 'DORN', bodyW: 1.15, skin: 'skin', hair: 'hairK', brow: 'hairK', iris: 'irisH', cloth: 'cloth', beardR: 'hairK', browR: 0.026, noUpperLip: 1,
  cran: { r: [0.37, 0.4, 0.43] }, jaw: { w: 0.31, h: 0.14, flare: 1, rr: 0.07 }, chin: { w: 0.14, h: 0.08 }, neck: { r0: 0.25, r1: 0.3 },
  nose: { top: [0, 0.05, 0.35], tip: [0, -0.14, 0.47], r0: 0.04, r1: 0.068, wing: 0.06 }, eye: { r: 0.06 }, ear: { r: [0.055, 0.12, 0.085] },
  cheek: { r: [0.11, 0.08, 0.1] },
  build(H) {
    mane(H, this, 'hairK', { crown: [0, 0.5, -0.1], n: 90, len: 0.1, r: 0.06, grav: 0.1, droop: 0.1, front: 0.27, keep: p => p[1] > (p[2] > 0.2 ? 0.28 : p[2] > -0.05 ? 0.12 : -0.16) });
    // 큰 수염: 턱 전체 · 콧수염이 입을 덮는다
    H.ell([0, -0.4, 0.17], [0.27, 0.19, 0.2], 'beard', { k: 0.05, cast: 0 });
    for (const s of [-1, 1]) H.cone([s * 0.31, -0.02, 0.02], [s * 0.24, -0.34, 0.15], 0.06, 0.09, 'beard', { k: 0.05, cast: 0 });
    H.ell([0, -0.21, 0.36], [0.14, 0.035, 0.05], 'beard', { k: 0.03, rot: [0, 0, 0] });
    for (const s of [-1, 1]) H.cone([s * 0.12, -0.21, 0.35], [s * 0.15, -0.28, 0.31], 0.03, 0.018, 'beard', { k: 0.02, cast: 0 });
  },
};
// 페이: 열여섯. 둥근 얼굴 · 젖은 큰 눈 · 헝클어진 밝은 갈색 머리. 아직 앳되다.
C.fei = {
  name: 'FEI', soft: 1, bodyW: 0.85, skin: 'skin', hair: 'hairL', brow: 'hairL', iris: 'irisH', irisR: 0.64, cloth: 'cloth', browR: 0.017,
  cran: { r: [0.37, 0.41, 0.43] }, face: { c: [0, -0.08, 0.1], r: [0.27, 0.29, 0.28] }, jaw: { w: 0.22, h: 0.11, rr: 0.1, z: 0.04 }, chin: { w: 0.1, h: 0.06, z: 0.18 },
  cheek: { x: 0.18, y: -0.1, z: 0.19, r: [0.12, 0.1, 0.11] }, ridge: { r: 0.035 },
  nose: { top: [0, 0.02, 0.34], tip: [0, -0.14, 0.42], r0: 0.025, r1: 0.04, wing: 0.038 }, eye: { y: -0.03, r: 0.07, sock: 0.078 }, mouth: { y: -0.27, w: 0.075 }, neck: { r0: 0.16, r1: 0.18 },
  build(H) {
    mane(H, this, 'hairL', { crown: [0.05, 0.55, -0.15], n: 44, len: 0.2, r: 0.085, grav: 0.4, droop: 0.3, front: 0.2, keep: p => p[1] > (p[2] > 0.15 ? 0.16 : p[2] > -0.1 ? -0.02 : -0.22) });
    // 헝클어진 뭉치: 방향이 제각각인 짧은 다발
    const L = [[[-0.05, 0.42, 0.3], [-0.14, 0.24, 0.4]], [[0.1, 0.43, 0.28], [0.06, 0.24, 0.4]], [[0.22, 0.36, 0.26], [0.3, 0.2, 0.32]], [[-0.22, 0.36, 0.25], [-0.31, 0.16, 0.3]],
      [[0.0, 0.5, 0.0], [0.1, 0.6, 0.05]], [[-0.15, 0.48, -0.1], [-0.25, 0.56, -0.15]], [[0.2, 0.44, -0.15], [0.32, 0.5, -0.2]], [[0.34, 0.15, 0.0], [0.42, 0.0, 0.05]], [[-0.34, 0.15, 0.0], [-0.42, -0.02, 0.04]], [[0.0, 0.2, -0.45], [0.05, -0.05, -0.5]]];
    for (const l of L) lock(H, l, 0.07, 0.022, 'hairL');
  },
};
// 단장: 크고 단단한 몸 · 센 수염이 섞인 넓은 턱수염 · 무거운 눈썹뼈 · 짧은 머리. 실에 붙들린 동안은 눈이 비어 있다.
C.boss = {
  name: 'CHIEF', bodyW: 1.15, skin: 'skin', hair: 'hairK', brow: 'hairW', iris: 'irisH', cloth: 'leath', beardR: 'hairW', browR: 0.028, noUpperLip: 1,
  cran: { r: [0.37, 0.41, 0.43] }, jaw: { w: 0.3, h: 0.14, flare: 1, rr: 0.06 }, chin: { w: 0.13, h: 0.08 }, neck: { r0: 0.26, r1: 0.31 },
  ridge: { r: 0.062, z: 0.31 }, nose: { top: [0, 0.05, 0.35], tip: [0, -0.13, 0.46], r0: 0.038, r1: 0.06, wing: 0.055 }, eye: { r: 0.058, z: 0.265 },
  build(H) {
    mane(H, this, 'hairK', { crown: [0, 0.4, -0.3], n: 70, len: 0.12, r: 0.06, grav: 0.1, droop: 0.1, front: 0.3, keep: p => p[1] > (p[2] > 0.2 ? 0.3 : p[2] > -0.05 ? 0.14 : -0.16) });
    for (const s of [-1, 1]) H.ell([s * 0.31, 0.1, 0.02], [0.06, 0.14, 0.12], 'hairW', { k: 0.03 }); // 센 옆머리
    H.ell([0, -0.43, 0.16], [0.26, 0.2, 0.2], 'beard', { k: 0.05, cast: 0 });
    for (const s of [-1, 1]) H.cone([s * 0.31, 0.0, 0.0], [s * 0.25, -0.35, 0.14], 0.06, 0.09, 'beard', { k: 0.05, cast: 0 });
    H.ell([0, -0.205, 0.36], [0.15, 0.04, 0.05], 'beard', { k: 0.03, cast: 0 });
    lock(H, [[0, -0.55, 0.22], [0.02, -0.68, 0.2]], 0.1, 0.05, 'beard'); // 수염 끝
  },
};
// 노인: 검은 두건 속 얼굴. 흰 수염이 두건 밖으로 흘러나오고 한쪽 눈만 붉게 보인다.
C.noin = {
  name: 'OLD MAN', skin: 'skinC', hair: 'hairW', brow: 'hairW', iris: 'redeye', irisR: 0.7, glowEye: 1, cloth: 'robe', beardR: 'hairW', noUpperLip: 1,
  cran: { r: [0.35, 0.4, 0.42] }, jaw: { w: 0.24, h: 0.12, rr: 0.06 }, cheek: { r: [0.08, 0.06, 0.09] }, nose: { top: [0, 0.05, 0.35], tip: [0, -0.15, 0.47], r0: 0.03, r1: 0.045, wing: 0.042 },
  eye: { r: 0.058 }, browR: 0.022,
  build(H) {
    H.ell([0, -0.42, 0.18], [0.22, 0.2, 0.17], 'beard', { k: 0.05, cast: 0 });
    lock(H, [[0, -0.5, 0.22], [0.03, -0.78, 0.2], [0.0, -1.0, 0.16]], 0.15, 0.05, 'beard', { k: 0.04, cast: 0 });
    for (const s of [-1, 1]) H.cone([s * 0.27, -0.1, 0.05], [s * 0.2, -0.4, 0.15], 0.05, 0.07, 'beard', { k: 0.04, cast: 0 });
    H.ell([0, -0.205, 0.36], [0.14, 0.035, 0.05], 'beard', { k: 0.03, cast: 0 });
    // 두건: 머리를 감싼 큰 덩이, 얼굴 앞만 열려 있다(앞쪽 평면으로 자름)
    // 두건: 머리를 감싼 덩이 + 뒤로 처진 끝 + 어깨로 흘러내린 자락. 앞은 위로 갈수록 앞으로 나온 평면으로 잘라 이마를 가린다(챙 그늘)
    const cut = [[0, 0.55, -1, -0.24]];
    H.ell([0, 0.1, -0.04], [0.47, 0.56, 0.5], 'robe', { clip: cut, k: 0.03 });
    H.cone([0, 0.45, -0.25], [0, 0.2, -0.72], 0.2, 0.05, 'robe', { k: 0.12 });
    for (const s of [-1, 1]) H.cone([s * 0.3, -0.1, -0.05], [s * 0.6, -0.9, -0.05], 0.18, 0.26, 'robe', { k: 0.12, clip: cut });
  },
};
// 어른 이벨(종장): 대장장이가 된 이벨. 같은 얼굴이 길어지고 턱이 선다. 머리를 높이 묶고, 가죽 앞치마.
C.ibel_old = {
  name: 'IBEL (GROWN)', soft: 1, bodyW: 0.85, skin: 'skin', hair: 'hairR', brow: 'hairR', iris: 'irisH', irisR: 0.6, cloth: 'leath', browR: 0.018,
  cran: { r: [0.35, 0.4, 0.42] }, face: { r: [0.25, 0.3, 0.29] }, jaw: { w: 0.215, h: 0.115, rr: 0.07, z: 0.05 }, chin: { w: 0.095, h: 0.068, z: 0.2 },
  cheek: { x: 0.19, y: -0.04, z: 0.19, r: [0.09, 0.07, 0.09] }, ridge: { r: 0.038 },
  nose: { top: [0, 0.04, 0.35], tip: [0, -0.13, 0.44], r0: 0.024, r1: 0.038, wing: 0.036 }, eye: { r: 0.064 }, mouth: { w: 0.072 }, neck: { r0: 0.15, r1: 0.17 },
  build(H) {
    mane(H, this, 'hairR', { crown: [0, 0.5, 0.25], n: 34, len: 0.4, r: 0.085, grav: 0.5, droop: 0.35, front: 0.24, flow: (p, f) => v3.add(f, [0, 0, -0.5]), keep: p => p[1] > (p[2] > 0.2 ? 0.26 : -0.08) });
    for (const s of [-1, 1]) lock(H, [[s * 0.04, 0.42, 0.26], [s * 0.2, 0.42, 0.05], [s * 0.1, 0.45, -0.2]], 0.05, 0.04, 'hairR');
    H.sph([0, 0.4, -0.32], 0.11, 'hairR', { k: 0.03 }); // 높이 묶은 매듭
    lock(H, [[0, 0.42, -0.4], [0.03, 0.2, -0.55], [0.0, -0.1, -0.52]], 0.08, 0.02, 'hairR', { k: 0.02 });
    lock(H, [[0.27, 0.16, 0.22], [0.32, -0.05, 0.22], [0.3, -0.22, 0.18]], 0.03, 0.01, 'hairR'); // 빠져나온 한 가닥
  },
};

// 표정(울란): 기본 · 이를 악묾(힘) · 비탄 · 외침
const EX = {
  ulan: {
    base: { lid: 0.18, browIn: 0.25 },
    grit: { lid: 0.42, lidLow: 0.35, browIn: 1, browUp: -0.3, mouth: { open: 0.35, wide: 0.6, teeth: 2 }, crease: ['brow', 'naso', 'nose', 'eye'], gaze: [0, 0.15] },
    grief: { lid: 0.34, browIn: -1.1, browUp: 0.2, lidTilt: 1, mouth: { corner: -0.8 }, crease: ['under'], gaze: [0, -0.2] },
    shout: { lid: 0.15, browIn: 1.1, browUp: -0.1, mouth: { open: 1, wide: 0.3, teeth: 1 }, crease: ['brow', 'naso', 'nose'] },
  },
  ibel: {
    base: { lid: 0.08, browUp: 0.1, gaze: [0, 0.05] },
    smile: { lid: 0.3, lidLow: 0.45, browUp: 0.2, mouth: { corner: 1, w: 1.1, open: 0.15, teeth: 1 } },
    cry: { lid: 0.45, lidLow: 0.3, browIn: -1.2, browUp: 0.2, lidTilt: 1, mouth: { open: 0.55, wide: 0.4, corner: -1 }, crease: ['under'] },
    plead: { lid: 0.02, browIn: -0.9, browUp: 0.3, mouth: { open: 0.4 }, gaze: [0, 0.2] },
  },
  yor: {
    base: { lid: 0.3, browIn: 0.3, mouth: { corner: 0.4, side: 0.8 } },
    grin: { lid: 0.45, lidLow: 0.5, browUp: 0.15, mouth: { open: 0.3, wide: 0.7, corner: 1, teeth: 2 }, crease: ['eye', 'naso'] },
    aim: { lid: 0.42, lidLow: 0.25, browIn: 0.8, mouth: { corner: -0.2 }, gaze: [0.1, 0] },
    pain: { lid: 0.55, lidLow: 0.3, browIn: -0.6, browUp: 0.2, lidTilt: 0.6, mouth: { open: 0.3, wide: 0.5, teeth: 2 }, crease: ['brow', 'naso'] },
  },
  mira: {
    base: { lid: 0.25, browIn: 0.35 },
    nod: { lid: 0.35, lidLow: 0.2, browUp: 0.1, mouth: { corner: 0.55, side: 0.5 } },
    anger: { lid: 0.3, browIn: 1.1, browUp: -0.2, mouth: { open: 0.3, wide: 0.5, teeth: 2 }, crease: ['brow', 'nose'] },
    sorrow: { lid: 0.45, browIn: -0.9, browUp: 0.1, lidTilt: 0.7, mouth: { corner: -0.6 }, gaze: [0, -0.3] },
  },
  dorn: {
    base: { lid: 0.52, browIn: -0.1, browOut: -0.3, gaze: [0, -0.05] },
    laugh: { lid: 0.7, lidLow: 0.5, browUp: 0.3, mouth: { open: 0.7, wide: 0.6, teeth: 1 }, crease: ['eye'] },
    roar: { lid: 0.2, browIn: 1.2, browUp: -0.2, mouth: { open: 1, wide: 0.4, teeth: 2 }, crease: ['brow', 'nose'] },
    sorrow: { lid: 0.6, browIn: -1, lidTilt: 0.8, mouth: { corner: -0.5 } },
  },
  fei: {
    base: { lid: 0.05, browIn: -0.5, browUp: 0.2 },
    cry: { lid: 0.35, lidLow: 0.25, browIn: -1.3, browUp: 0.3, lidTilt: 1, mouth: { open: 0.6, wide: 0.5, corner: -1, teeth: 1 } },
    grin: { lid: 0.35, lidLow: 0.45, browUp: 0.25, mouth: { open: 0.3, wide: 0.5, corner: 1, teeth: 1 } },
    shout: { lid: 0.0, browIn: 0.9, mouth: { open: 0.9 }, crease: ['brow'] },
  },
  boss: {
    base: { lid: 0.35, hollow: 1, browIn: 0.2 },
    laugh: { lid: 0.55, lidLow: 0.45, browUp: 0.3, mouth: { open: 0.6, wide: 0.5, teeth: 1 }, crease: ['eye'] },
    speak: { lid: 0.3, browIn: -0.5, browUp: 0.15, mouth: { open: 0.25 } },
    sorrow: { lid: 0.5, browIn: -1, lidTilt: 0.8, crease: ['under'] },
  },
  noin: {
    base: { lid: 0.35, browIn: 0.4, one: 1 },
    glare: { lid: 0.2, browIn: 1.1, one: 1, crease: ['brow'] },
    speak: { lid: 0.4, browIn: 0.2, one: 1, mouth: { open: 0.25 } },
    smile: { lid: 0.55, lidLow: 0.3, one: 1, mouth: { corner: 0.8 } },
  },
  ibel_old: {
    base: { lid: 0.2, browIn: 0.1 },
    smile: { lid: 0.35, lidLow: 0.4, browUp: 0.15, mouth: { corner: 1, open: 0.12, teeth: 1 } },
    tears: { lid: 0.4, lidLow: 0.2, browIn: -0.9, browUp: 0.1, lidTilt: 0.7, mouth: { corner: 0.4 } },
    call: { lid: 0.05, browIn: -0.4, browUp: 0.3, mouth: { open: 0.6 } },
  },
};

// 머리칼 뭉치: 머리 좌표에서 세로로 늘인 세포(Worley) 무늬의 틈을 한 단 어둡게, 세포 가운데는 빛 쪽에서 한 단 밝게
const hsh = (x, y, z) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function worley(q) { let f1 = 9, f2 = 9; const ix = Math.floor(q[0]), iy = Math.floor(q[1]), iz = Math.floor(q[2]);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const X = ix + a, Y = iy + b, Z = iz + c; const px = X + hsh(X, Y, Z), py = Y + hsh(Y, Z, X), pz = Z + hsh(Z, X, Y); const d = Math.hypot(px - q[0], py - q[1], pz - q[2]); if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d; }
  return [f1, f2]; }
function clumps(h, o = {}) { const cell = o.cell || 0.13, sy = o.sy || 0.5; return (c, s) => {
  const F = c.P && c.P.hf; const q0 = F ? require('./figv2').mtv(F.M, require('./figv2').v3.sub(c.p, F.o)) : c.p;
  const [f1, f2] = worley([q0[0] / cell, q0[1] / cell * sy, q0[2] / cell]);
  if (f2 - f1 < 0.09) return [h, Math.max(0, s - 1)];
  if (f1 < 0.22 && s >= 3) return [h, Math.min(6, s + 1)];
  return null; }; }
// ---------- 한 칸 그리기 ----------
const KEY = { dir: v3.nrm([0.42, -0.62, -0.66]), s: 1.0, shadow: 1, maxT: 3 };
function mats(Cn) {
  const M = faceMats(Cn);
  M[Cn.hair] = { ramp: Cn.hair, lift: 0 }; M.beard = { ramp: Cn.beardR || Cn.hair, lift: 0 };
  M.cloak = { ramp: 'cloak' }; M.cloth = { ramp: 'cloth' }; M.leath = { ramp: 'leath' }; M.coatR = { ramp: 'coatR' }; M.dress = { ramp: 'dress' }; M.robe = { ramp: 'robe' }; M.iron = { ramp: 'iron' }; M.wood = { ramp: 'wood' };
  M.hairK = M.hairK || { ramp: 'hairK', lift: 0 }; M.hairR = M.hairR || { ramp: 'hairR', lift: 0 }; M.hairB = M.hairB || { ramp: 'hairB', lift: 0 }; M.hairL = M.hairL || { ramp: 'hairL', lift: 0 }; M.hairW = M.hairW || { ramp: 'hairW', lift: 0 };
  for (const h of ['hairK', 'hairR', 'hairB', 'hairL', 'hairW']) { M[h + 'Line'] = { ramp: h, fn: (c, s) => [h, Math.max(0, s - 2)] }; M[h] = { ramp: h, lift: 0 }; }
  M.beard = { ramp: Cn.beardR || Cn.hair, lift: 0 };
  M.stubble = { ramp: 'skin', fn: (c, s) => [Cn.skin, Math.max(1, Math.min(4, s - 1))] }; // 깎다 만 수염 = 한 단 어둔 면(점을 찍지 않는다)
  for (const sk of ['skin', 'skinC']) M[sk] = { ramp: sk, bands: Cn.soft ? [0.3, 0.66, 1.28] : [0.24, 0.62, 1.2], lift: Cn.soft ? 2 : 1 }; // 살은 세 면(그늘 · 꺾임 · 빛) + 드문 빛점
  if (Cn.mats) Object.assign(M, Cn.mats);
  return M;
}
// 머리 한 개를 W×H 칸에 그린다. yaw: 0 = 정면 · 35 = ¾(화면 오른쪽을 봄) · 90 = 옆. hp = 머리 높이(칸)
function renderHead(name, ex, yaw, o = {}) {
  const Cn = C[name], E = (EX[name] || {})[ex] || {};
  const S = new Scene();
  const F = frame([0, 0, 0], rotM(yaw, o.pitch || 0, o.roll || 0));
  buildHead(S, F, Cn, E);
  // 어깨 · 옷깃(흉상 아래)
  if (Cn.body) Cn.body(S, F, yaw); else defaultBody(S, Cn);
  const W = o.W || 96, Hh = o.H || 104, hp = o.hp || 66;
  const dist = 6, fov = 2 * Math.atan((Hh / hp) / 2 / dist) / (Math.PI / 180);
  const cam = { pos: [0, -0.18 + (o.camY || 0), dist], at: [0, -0.18 + (o.camY || 0), 0], fov, W, H: Hh, shift: [0, -Hh * 0.13 + (o.dy || 0)] };
  const img = trace(S, cam, { tmax: 12 });
  const g = light(S, img, o.lights || [KEY], mats(Cn), { amb: 0.2, ao: 0.05, aoK: 0.45 });
  overlapShade(g, img, W, Hh, 0.02);
  despeckle(g, W, Hh, 1);
  islands(g, W, Hh, 24, (c, i) => { const P = img.px[i] && img.px[i].P; return !!(P && P.line) || /^(eye|mouth|iris|redeye)/.test(c[0]); });
  merge(g, W, Hh, o.minN || 7, (c, i) => { const P = img.px[i] && img.px[i].P; return !!(P && P.line) || c[0] === 'eye' || c[0] === 'mouth' || /^iris|redeye/.test(c[0]); }, 18); // 같은 재질 안의 작은 얼룩 + 다른 재질에 갇힌 10칸 미만 섬
  if (o.outline !== false) outline(g, W, Hh);
  return { g, W, H: Hh, img };
}
function defaultBody(S, Cn) {
  const m = Cn.cloth || 'cloth', bw = Cn.bodyW || 1;
  // 등세모근이 목에서 어깨 끝으로 비탈져 내려간다 · 망토 깃이 목을 두른다
  for (const s of [-1, 1]) S.cone([s * 0.1, -0.58, -0.1], [s * 0.56 * bw, -0.84, -0.08], 0.16 * bw, 0.2 * bw, m, { k: 0.12 });
  S.ell([0, -0.99, -0.06], [0.6 * bw, 0.26, 0.3 * bw], m, { k: 0.12 });
  if (!Cn.soft) S.cone([-0.22, -0.7, 0.04], [0.22, -0.7, 0.04], 0.09, 0.09, m, { k: 0.06 });
}

module.exports = { C, EX, renderHead, mats, cap, lock, tufts, KEY };

if (require.main === module) {
  const { Sheet } = require('./sheetkit');
  const out = process.argv[2] || '.'; require('fs').mkdirSync(out, { recursive: true });
  const names = process.argv.slice(3).length ? process.argv.slice(3) : Object.keys(C);
  for (const n of names) {
    const views = [['FRONT', 'base', 0], ['3/4', 'base', 35], ['PROFILE', 'base', 90]];
    for (const e of Object.keys(EX[n] || {}).filter(k => k !== 'base').slice(0, 3)) views.push([e.toUpperCase(), e, 32]);
    const cells = views.map(([lab, ex, yaw]) => Object.assign({ lab }, renderHead(n, ex, yaw)));
    const sc = 3, cw = 96, ch = 104, pad = 8;
    const sh = new Sheet(pad + cells.length * (cw * sc + pad), 20 + ch * sc + pad + ch + pad + 10);
    sh.text(C[n].name, pad, 6, [230, 220, 200], 2);
    cells.forEach((c, i) => { const x = pad + i * (cw * sc + pad); sh.blit(toRGBA(c.g, c.W, c.H), c.W, c.H, x, 20, sc, [34, 28, 40]); sh.text(c.lab, x, 20 + ch * sc + 2); sh.blit(toRGBA(c.g, c.W, c.H), c.W, c.H, x, 20 + ch * sc + 10, 1, [34, 28, 40]); });
    console.log(sh.save(require('path').join(out, 'face_' + n + '.png')));
  }
}
