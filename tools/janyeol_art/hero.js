'use strict';
// 근접 판 시범작 K10 「균열 시점의 울란」(cu_hero 다시) — 960×540, 그리기 틀 v2.
//   node tools/janyeol_art/hero.js 출력.png [배율 1|0.25] [장 a|flare]
//
// 샷 · 값 계획(손):
//   기능: 절망(균열)이 처음으로 상대를 「제대로 마주 보는」 순간. 관객이 균열의 눈이 된다.
//   크기: WS~MS 사이(무릎 위가 다 들어오고 장화는 아래로 잘린다). 카메라: 균열 속, 울란의 무릎 아래 높이에서 올려다봄(worm's eye),
//         지평선 화면 아래 1/5, 수직선이 위로 모인다. 울란은 렌즈를 정면으로 노려본다.
//   화혼제: 남은 오른손으로 렌즈 쪽으로 들이민다 — 주먹은 화면 왼쪽 위, 날 끝은 오른쪽 아래 렌즈 앞에서 화면 밖으로 잘린다(가장 밝은 것).
//           (균열 쪽에서 본 맞숏이므로 K9의 「왼쪽 울란 → 오른쪽 균열」이 뒤집혀 그의 오른손이 화면 왼쪽에 온다.)
//   몸: 늘어진 왼팔(손가락 풀림) · 체중은 오른다리 · 망토가 균열 쪽 바람에 끌려 화면 오른쪽 앞으로 찢겨 날린다.
//   초점: 얼굴(위 삼분점) → 주먹 → 날의 흰 심. 가장 밝은 곳(날의 흰 심)과 가장 어두운 곳(균열의 속)이 렌즈 앞에서 만난다.
//   빛: 열쇠 = 날의 불(아래에서 턱 밑 · 눈썹 밑 · 광대에), 반대 온도의 테빛 = 균열 보라(실루엣 가장자리만), 나머지는 굴의 어둠.
//   4값 썸네일(80×45 글자, 0 검정 → 3 흰빛):
//     0000000000000000000000000000000000000000000000000000000000000000000000000000000
//     0001111111111111111111111111111111111111111111111111111111111111111111111111000  ← 균열 입술(보라 테)이 테두리
//     0011111111111111111111111111111211111111111111111111111111111111111111111111100
//     0111111111111111111111111111122221111111111111111111111111111111111111111111110  ← 얼굴(2)
//     011111111111111111111111111111211111111111111111111111111111111111111111111110
//     01111111122221111111111111111111111111111111111111111111111111111111111111111   ← 주먹(2)
//     011111111223332211111111111111111111111111111111111111111111111111111111111110
//     0111111111111233333322211111111111111111111111111111111111111111111111111111110  ← 날(3)이 오른쪽 아래로
//     0111111111111111112333333332221111111111111111111111111111111111111111111111110
//     0001111111111111111111111223333333333000000000000000000000000000000000000000000  ← 날 끝이 테두리 밖 균열의 검정과 만난다
const fs = require('fs');
const F2 = require('./figv2');
const { v3, rotM, mm, frame, Scene, trace, light, despeckle, merge, islands, overlapShade, toRGBA } = F2;
const { R2 } = require('./pal2');
const { buildHead } = require('./head2');
const { C, EX } = require('./faces2');
const B = require('./body2');
const { Sheet } = require('./sheetkit');

const OUT = process.argv[2] || 'hero.png', SC = +(process.argv[3] || 1), FN = process.argv[4] || 'a';
const W = Math.round(960 * SC), H = Math.round(540 * SC);

// ---------- 자세 ----------
const P = {
  at: [0, 3.7, 0], yaw: 0, lean: 10, twist: 16, side: -3, sideC: 4,
  head: [-4, 14, -3],
  armR: { u: [-0.3, -0.62, 0.72], f: [0.05, -0.55, 0.85], shrug: [0, 0.04, 0.1] },
  armL: { u: [0.18, -1, -0.06], f: [0.06, -1, 0.12], shrug: [0, -0.08, 0] },
  legR: { t: [-0.22, -1, 0.22], s: [-0.06, -1, -0.12], foot: [-0.1, -0.1, 1] },
  legL: { t: [0.3, -1, -0.32], s: [0.08, -1, -0.4], foot: [0.2, -0.2, 1] },
};
const J = B.joints(P);
const S = new Scene();
B.ulanBody(S, J, P);
// 머리
const Fh = frame(J.head, J.Mh);
const Cu = Object.assign({}, C.ulan, { earGone: 1 });
buildHead(S, Fh, Cu, Object.assign({}, EX.ulan.grit, { mouth: { open: 0.22, wide: 0.55, teeth: 2 }, gaze: [0.04, -0.5], lid: -0.12, lidLow: 0.05, browIn: 0, browUp: -0.55, browOut: 0.25 }), { noNeck: 1 });
// 오른손 주먹 + 화혼제(날은 렌즈 아래 왼쪽 → 화면 오른쪽 아래로 잘리게)
const CAM = { pos: [0.7, 1.0, 3.6], at: [0.1, 5.6, 0], fov: 29 };
const C0 = F2.camera(Object.assign({ W, H }, CAM));
const target = (() => { const R = C0.ray(W * 0.99, H * 1.0); return v3.add(R.o, v3.mul(R.d, 4.6)); })(); // 날 끝이 향하는 곳(렌즈 바로 옆 아래)
// 주먹 틀: x = 칼자루 축(검지 쪽이 날), z = 손가락이 감아 도는 쪽(아래팔에 수직), 손목 = 아래팔 끝. 자루는 주먹의 말린 손가락 속을 지난다
const fore = v3.nrm(v3.sub(J.wrR, J.elR));
const ax = v3.nrm(v3.sub(target, J.wrR));
const fz = v3.nrm(v3.sub(fore, v3.mul(ax, v3.dot(fore, ax)))), fy = v3.cross(fz, ax);
const FhR = frame(J.wrR, [[ax[0], fy[0], fz[0]], [ax[1], fy[1], fz[1]], [ax[2], fy[2], fz[2]]]);
B.fist(S, FhR, 'skin');
const grip = FhR.p([0, -0.1, 0.34]);
const vw = v3.nrm(v3.sub(CAM.pos, grip)), eOn = v3.nrm(v3.sub(vw, v3.mul(ax, v3.dot(vw, ax)))), fOn = v3.nrm(v3.cross(ax, eOn));
const ROT = 0.42; // 날을 렌즈 쪽으로 거의 날 세운 채(넓은 면이 조금만 보이게)
const wide = v3.nrm(v3.add(v3.mul(eOn, Math.cos(ROT)), v3.mul(fOn, Math.sin(ROT)))), yv = v3.cross(ax, wide);
const Fs = frame(grip, [[wide[0], yv[0], ax[0]], [wide[1], yv[1], ax[1]], [wide[2], yv[2], ax[2]]]);
const SW = B.sword(S, Fs, { len: 4.4, w: 0.16, g0: 0.3, guard: 0.36 });
// 외투 깃(세운 깃 두 쪽)
for (const sx of [-1, 1]) S.cone(v3.add(J.chest, F2.mv(J.Mc, [sx * 0.15, 0.75, 0.32])), v3.add(J.chest, F2.mv(J.Mc, [sx * 0.42, 0.6, 0.28])), 0.14, 0.12, 'coat', { k: 0.05 });
// 늘어진 왼손
B.limpHand(S, B.handFrame(J, 'L', 0, 10), 'skin');
// 망토: 두 어깨 뒤에서 나와 균열 쪽(화면 오른쪽 앞)으로 끌려 날리는 얇은 천 띠 다섯 — 띠마다 꺾임이 달라 주름이 되고, 끝은 찢겨 갈라진다
{
  const strip = (pts, w, th) => { for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], z = v3.nrm(v3.sub(b, a)); let x = v3.nrm(v3.cross([0, 0, 1], z)); if (!isFinite(x[0])) x = [1, 0, 0]; const y = v3.cross(z, x); const tw = (i % 2 ? 0.5 : -0.4);
    const xx = v3.nrm(v3.add(v3.mul(x, Math.cos(tw)), v3.mul(y, Math.sin(tw)))), yy = v3.cross(z, xx);
    S.box(v3.lerp(a, b, 0.5), [w[i], th, v3.len(v3.sub(b, a)) / 2 + 0.06], 'cloak', { M: [[xx[0], yy[0], z[0]], [xx[1], yy[1], z[1]], [xx[2], yy[2], z[2]]], rr: 0.03, k: 0.08 }); } };
  const base = [-0.7, -0.3, 0.1, 0.5, 0.85].map(x => v3.add(J.chest, F2.mv(J.Mc, [x, 0.5, -0.5])));
  base.forEach((a, i) => {
    const t = i / (base.length - 1), wob = [0.2, -0.15, 0.25, -0.1, 0.12][i];
    const p1 = v3.add(a, [0.5 + t * 0.4, -0.9 + wob, -0.45]);
    const p2 = v3.add(p1, [1.5 + t * 0.6, -0.4 + wob, 0.25 + t * 0.2]);
    const p3 = v3.add(p2, [1.2 + t * 0.5, -0.2 + wob * 1.4, 0.3 + t * 0.3]);
    const p4 = v3.add(p3, [0.8, wob - 0.1, 0.3]);
    strip([a, p1, p2, p3, p4], [0.36, 0.4, 0.32, 0.14], 0.04);
  });
}
// 땅 · 먼 갱도 벽

// ---------- 빛 ----------
const bladePts = [0.15, 0.4, 0.75].map(t => v3.lerp(SW.base, SW.tip, t));
const lights = [
  { pos: v3.add(bladePts[0], [0, 0.25, 0]), s: 2.0, r: 5.5, fall: 1.6, shadow: 1 },
  { pos: v3.add(bladePts[1], [0, 0.25, 0]), s: 1.3, r: 5.0, fall: 1.8 },
  { pos: v3.add(bladePts[2], [0, 0.25, 0]), s: 0.9, r: 4.0, fall: 2 },
  { dir: v3.nrm([-0.2, 0.15, -1]), rim: 1, th: 0.4, fr: 0.7, ramp: 'rift', step: 4 },
];
const mats = {
  skin: { ramp: 'skin', bands: [0.18, 0.5, 1.0, 1.7], lift: 1 }, coat: { ramp: 'cloth', bands: [0.25, 0.7, 1.5], lift: 0 }, pants: { ramp: 'cloth', bands: [0.2, 0.6, 1.3], lift: 0 },
  sleeve: { ramp: 'cloth', bands: [0.2, 0.6, 1.3], lift: 1 }, cloak: { ramp: 'cloak', bands: [0.25, 0.8, 1.6], lift: 0 }, boot: { ramp: 'leath', bands: [0.2, 0.6, 1.2], lift: 0 },
  leath: { ramp: 'leath', bands: [0.2, 0.6, 1.2], lift: 1 }, iron: { ramp: 'iron', bands: [0.2, 0.7, 1.4], lift: 1 }, grip: { ramp: 'leath', bands: [0.3, 0.8], lift: 1 }, gripBand: { ramp: 'leath', fn: (c, s) => ['leath', Math.max(0, s - 2)] },
  blade: { ramp: 'ember', noRim: 1, noShadow: 1, fn: (c, s) => ['ember', v3.dot(c.n, v3.mul(c.v, -1)) > 0.8 ? 5 : 4] }, fuller: { ramp: 'ember', fn: () => ['ember', 6] },
  floor: { ramp: 'rock', bands: [0.05, 0.25, 0.7], lift: 1, noRim: 1 }, wall: { ramp: 'rock', bands: [0.1, 0.5], lift: 0, noRim: 1 },
};
const FM = require('./faces2').mats(Cu); for (const k in FM) if (!mats[k]) mats[k] = FM[k];
mats.skin = { ramp: 'skin', bands: [0.16, 0.45, 0.95, 1.7], lift: 1 };

const t0 = Date.now();
const cam = Object.assign({ W, H }, CAM);
const img = trace(S, cam, { tmax: 60 });
const g = light(S, img, lights, mats, { amb: 0.04, ao: 0.06, aoK: 0.6 });
overlapShade(g, img, W, H, 0.015);
despeckle(g, W, H, 1);
const keepL = (c, i) => { const p = img.px[i] && img.px[i].P; return !!(p && p.line) || /^(eye|mouth|iris|ember)/.test(c[0]); };
merge(g, W, H, Math.round(9 * SC * SC) + 2, keepL, Math.round(30 * SC * SC) + 2);
islands(g, W, H, Math.round(40 * SC * SC) + 2, keepL);
console.log('render', ((Date.now() - t0) / 1000).toFixed(1) + 's');

// ---------- 2D 겹: 날의 불 · 균열 테두리 · 실 · 천장 불티 ----------
const hsh = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y) => vn(x, y) * 0.55 + vn(x * 2.1, y * 2.1) * 0.3 + vn(x * 4.3, y * 4.3) * 0.15;
const pb = img.C.proj(SW.base);
let pt = pb; for (let k = 1; k <= 200; k++) { const q = img.C.proj(v3.lerp(SW.base, SW.tip, k / 200)); if (!(q[2] > 0.35)) break; pt = q; if (q[0] < -W || q[0] > 2 * W || q[1] > 2 * H) break; }
console.log('proj head', img.C.proj(J.head).map(Math.round), 'crown', img.C.proj(v3.add(J.head,[0,0.5,0])).map(Math.round), 'chin', img.C.proj(v3.add(J.head,[0,-0.5,0])).map(Math.round), 'base', pb.map(Math.round), 'tip', pt.map(Math.round), 'wrR', img.C.proj(J.wrR).map(Math.round));
// 바탕: 하늘(갱도 천장 어둠)은 rock 0~1단 + 고정 디더, 천장 별자리 불티 다섯(멀리 작게)
const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (g[i]) continue;
  // 갱도 천장: 위(멀리)는 가장 어둡고, 아래(지평 쪽)로 한 단 밝아진다. 큰 바위 덩이 몇 개만(잡음은 크게), 경계는 4×4 고정 디더
  const v = 0.15 + Math.pow(y / H, 1.6) * 1.1 + (fbm(x / (200 * SC), y / (120 * SC)) - 0.5) * 0.5;
  const lv = Math.floor(v * 2), fr = v * 2 - lv, st = lv + (fr * 16 > bayer[y % 4][x % 4] + 8 ? 1 : 0);
  g[i] = ['rock', Math.max(0, Math.min(2, st))]; }
const stars = [[0.62, 0.1], [0.7, 0.16], [0.78, 0.09], [0.86, 0.2], [0.93, 0.12]];
for (const [sx, sy] of stars) { const cx = Math.round(sx * W), cy = Math.round(sy * H), r = Math.max(1, Math.round(2 * SC)); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.abs(x) + Math.abs(y); if (d > r) continue; const i = (cy + y) * W + cx + x; if (g[i] && g[i][0] === 'rock') g[i] = ['ember', d === 0 ? 5 : 3]; } }
// 날의 불: 날 칸의 열마다 위 · 아래 끝을 재고, 위 끝에서 화면 위로 혀가 솟는다(가까운 쪽이 크다). 날 칸 자체는 건드리지 않는다.
{
  const isB = i => { const m = img.px[i] && img.px[i].m; return m === 'blade' || m === 'fuller'; };
  const top = new Int32Array(W).fill(-1), bot = new Int32Array(W).fill(-1);
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) if (isB(y * W + x)) { if (top[x] < 0) top[x] = y; bot[x] = y; }
  const dx = pt[0] - pb[0], dy = pt[1] - pb[1], L2 = dx * dx + dy * dy;
  const NT = 7;
  for (let x = 0; x < W; x++) {
    if (top[x] < 0) continue;
    const t = Math.max(0, Math.min(1, ((x - pb[0]) * dx + (top[x] - pb[1]) * dy) / L2)), near = 0.45 + 1.3 * t;
    const ph = t * NT + fbm(t * 5, 2.7) * 0.9, tongue = Math.pow(Math.abs(Math.sin(ph * Math.PI)), 0.8);
    const hgt = (12 + 46 * tongue) * near * SC * (FN === 'flare' ? 1.3 : 1), side = 6 * near * SC;
    for (let y = Math.max(0, Math.floor(top[x] - hgt * 1.4)); y < Math.min(H, bot[x] + side * 1.5); y++) {
      const i = y * W + x; if (isB(i)) continue;
      const d = y < top[x] ? (top[x] - y) / hgt : (y - bot[x]) / side;
      const n = fbm(x / (12 * SC * near) + 3.1, y / (9 * SC * near) + 0.4);
      const f = 1 - d + (n - 0.5) * 0.8 - (y < top[x] ? 0 : 0.1);
      if (f <= 0.15) continue;
      const st = f > 0.85 ? 6 : f > 0.66 ? 5 : f > 0.48 ? 4 : f > 0.32 ? 3 : 2;
      if (img.px[i] && img.px[i].t < Math.hypot(...v3.sub(v3.lerp(SW.base, SW.tip, t), CAM.pos)) - 0.3 && st < 5) continue;
      g[i] = ['ember', st];
    }
  }
}
// 불빛 웅덩이: 날에서 가까운 옷감의 밝은 단은 따뜻한 가죽 램프로(불빛이 물든다)
{
  const segD = q => { const ab = v3.sub(SW.tip, SW.base), t = Math.max(0, Math.min(1, v3.dot(v3.sub(q, SW.base), ab) / v3.dot(ab, ab))); return v3.len(v3.sub(q, v3.add(SW.base, v3.mul(ab, t)))); };
  for (let i = 0; i < W * H; i++) { const c = img.px[i], q = g[i]; if (!c || !q || !/^(coat|pants|sleeve|cloak)$/.test(c.m) || q[0] === 'rift') continue; const d = segD(c.p); if (d < 1.6 && q[1] >= 2) g[i] = ['leath', Math.min(4, q[1] + (d < 0.8 ? 1 : 0))]; }
}
// 균열 테두리: 화면 가장자리의 찢긴 입술. 안쪽(그림이 보이는 곳) = 슈퍼타원 + 잡음, 바깥 = 균열 속(검정 + 깊이 겹 보라 띠)
{
  const cx = W * 0.5, cy = H * 0.5, a = W * 0.53, b = H * 0.56;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x - cx) / a, v = (y - cy) / b, th = Math.atan2(v, u);
    const r = Math.pow(Math.pow(Math.abs(u), 3.2) + Math.pow(Math.abs(v), 3.2), 1 / 3.2);
    const jag = 0.06 * fbm(Math.cos(th) * 3 + 7, Math.sin(th) * 3 + 2) + 0.05 * fbm(Math.cos(th) * 11 + 1, Math.sin(th) * 11 + 5) - 0.02 * (v > 0.6 ? 1 : 0);
    const e = r - (1 - jag);
    const i = y * W + x;
    if (e < -0.03) continue;
    if (e < 0) { if (!(g[i] && g[i][0] === 'ember' && g[i][1] >= 5)) g[i] = ['rift', e > -0.012 ? 6 : 5]; continue; } // 가장 밝은 보라 테
    // 균열 속: 테에서 멀어질수록 어둡게, 안쪽에 겹 띠 둘
    const k = e * 30; const band = (Math.sin(k * 1.3 + fbm(x / 40, y / 40) * 4) > 0.85);
    g[i] = ['rift', k < 0.5 ? 4 : k < 1.2 ? 2 : band ? 2 : k < 3 ? 1 : 0];
  }
}
// 실: 위 테두리에서 늘어진 현수선 둘 — 전경이라 굵고(초점 밖) 어둡다, 가장자리만 보라
{
  const TH = [[0.04, -0.02, 0.36, 0.34, 9], [0.74, -0.02, 1.04, 0.5, 13]];
  for (const [x0, y0, x1, sag, wpx] of TH) {
    const X0 = x0 * W, Y0 = y0 * H, X1 = x1 * W, n = 900, ww = wpx * SC;
    for (let k = 0; k <= n; k++) { const t = k / n, X = X0 + (X1 - X0) * t, Y = Y0 + sag * H * 4 * t * (1 - t), w2 = ww * (0.7 + 0.3 * Math.sin(t * 9));
      for (let q = -w2; q <= w2; q += 0.5) { const xx = Math.round(X), yy = Math.round(Y + q); if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const edge = q < -w2 + 1.5 * SC; g[yy * W + xx] = ['rift', edge ? 4 : Math.abs(q) < w2 * 0.4 ? 0 : 1]; } }
  }
}
const rgba = toRGBA(g, W, H, [0, 0, 0]);
fs.writeFileSync(OUT, require('./core').png(W, H, rgba));
console.log('wrote', OUT, W + 'x' + H, ((Date.now() - t0) / 1000).toFixed(1) + 's');
module.exports = { g, W, H };
