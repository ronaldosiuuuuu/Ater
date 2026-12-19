'use strict';
// cuts: 감정 장면 전용 근접 그림(cu_*). 120×90 한 장짜리 판(배경까지 그린다) · 화면은 정수 배로 키워 가운데에 띄운다.
// 방법(pixelcore): 판 = 뒤 벽(어둠) · 인물 · 앞 소품 세 겹. 모양마다 꼴(form)을 주고 빛은 계산한다 — 빛은 판마다 하나의 등불(횃불 · 검빛)이
// 낮게 비추고 나머지는 거의 검다(흰 안개 없음). 얼굴의 눈 · 입 · 눈물만 빛을 받은 뒤 손으로 찍는다(stamp).
// 장 이름은 fn 목록(화면이 이름으로 고른다). 모든 판의 발 자리 = 아래 가운데(ax 60 · ay 90).
const core = require('./core'); const { V, Cv, CH, RAMPS } = core;
const B = require('./busts');
const { head, paintHair, isOn, hsh, isSkin, stepOf, blotch } = B;
const P = (g, x, y, m, s) => B.P(g, Math.round(x), Math.round(y), m, s);
const stamp = (g, x, y, r, map) => B.stamp(g, Math.round(x), Math.round(y), r, map);

// 3차: 판을 160×90(16:9)으로 넓혔다 — 화면은 2배로 320×180을 꽉 채운다. 그림은 예전처럼 120 너비의 자리(W0)에 적고,
// 넓은 판으로 옮길 때 가운데(30~90)는 그대로 20칸 밀고 양옆 30칸 띠(벽 · 바닥 · 어깨 끝)만 가로로 늘인다(MX). 얼굴 · 손은 늘어나지 않는다.
const W0 = 120, W = 160, H = 90, EZ = 30, SL = (EZ + (W - W0) / 2) / EZ;
const MX = x => x <= EZ ? x * SL : x >= W0 - EZ ? (W0 - EZ + (W - W0) / 2) + (x - (W0 - EZ)) * SL : x + (W - W0) / 2;
const IMX = x => x <= EZ * SL ? x / SL : x >= W - EZ * SL ? (W0 - EZ) + (x - (W - EZ * SL)) / SL : x - (W - W0) / 2;
class WCv extends Cv { constructor() { super(W, H, 0, 0); this.xf = p => [MX(p[0]), p[1]]; } paint(fn) { return super.paint((c, x, y) => fn(c, IMX(x + 0.5) - 0.5, y)); } }
const cellX = i => Math.floor(MX(+i + 0.5));
const RH = { get: (t, k) => k === 'length' ? W0 : (typeof k === 'string' && /^-?\d+$/.test(k)) ? t[cellX(k)] : t[k], set: (t, k, v) => { if (typeof k === 'string' && /^-?\d+$/.test(k)) { const a = Math.round(MX(+k)), b = Math.max(a + 1, Math.round(MX(+k + 1))); for (let i = a; i < b; i++) if (i >= 0 && i < W) t[i] = v; } else t[k] = v; return true; } }; // 늘인 띠에서는 한 칸을 그 폭만큼 채운다(빈틈 없이)
const grid = rs => { const real = B.grid(rs), w = real.map(r => new Proxy(r, RH)); w.__real = real; return w; };
const shade = (cv, o) => core.shade(cv, o && o.lamps ? Object.assign({}, o, { lamps: o.lamps.map(l => Object.assign({}, l, { x: MX(l.x) })) }) : o);
const rows = g => (g.__real || g).map(r => r.join(''));
const panel = (frames, fn, fps) => ({ w: W, h: H, ax: W >> 1, ay: H, fps: fps || 4, f: frames, fn });

// 뒤 벽: 판 전체를 덮는 거친 바위(어둠 속에서 등불 쪽만 조금 드러난다)
function wall(cv, mat, seed) {
  cv.poly([[-4, 0], [W0 + 4, 0], [W0 + 4, H], [-4, H]], mat || 'rock', { form: 'flat', noOutline: 1, noLine: 1, amb: 0.05, k: 1.6,
    pat: c => { const x = c.px | 0, y = c.py | 0, f = Math.floor(x / 9) + Math.floor((y + (Math.floor(x / 9) & 1) * 4) / 7) * 17; return (hsh(f, 3, seed || 1) > 0.5 ? 0 : -1) + ((y + (Math.floor(x / 9) & 1) * 4) % 7 === 0 ? -1 : 0); } });
}
// 빛 단계 아래로(그림자): 마스크 안의 칸을 같은 재질 n단계 어둡게
function dim(g, mask, n) { for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) { if (!mask(x, y) || !isOn(g, x, y) || g[y][x] === 'k') continue; for (const m in RAMPS) { const R = RAMPS[m]; for (let s = 0; s < R.length; s++) if (CH[m][s] === g[y][x]) { g[y][x] = CH[m][Math.max(0, s - n)]; return dimNext(); } } } }
function dimNext() {}
function darkenAll(g, mask, n) { for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) { if (!mask(x, y) || !isOn(g, x, y) || g[y][x] === 'k') continue; const c = g[y][x]; let done = false; for (const m in RAMPS) { if (done) break; for (let s = 0; s < RAMPS[m].length; s++) if (CH[m][s] === c) { g[y][x] = CH[m][Math.max(0, s - n)]; done = true; break; } } } }

// 확대 대리(zoom): 판의 자리(120×90)로 적은 모양을 초점 f 둘레로 k배 키워 그린다(반지름도 함께). 얼굴 찍기는 Z.p로 옮긴 자리에.
function zoom(cv, k, f, off) {
  const o2 = off || [0, 0], p = a => [f[0] + (a[0] - f[0]) * k + o2[0], f[1] + (a[1] - f[1]) * k + o2[1]];
  return { p, k,
    cap: (a, b, r0, r1, m, o) => cv.cap(p(a), p(b), r0 * k, r1 * k, m, o),
    ell: (c, rx, ry, m, o) => cv.ell(p(c), rx * k, ry * k, m, o),
    poly: (pts, m, o) => cv.poly(pts.map(p), m, Object.assign({}, o, o && o.axis ? { axis: o.axis.map(p) } : {})),
    head: o => head(cv, Object.assign({}, o, { c: p(o.c), rx: o.rx * k, ry: o.ry * k, jaw: o.jaw.map(p), nose: o.nose && o.nose.map(p), ear: o.ear && p(o.ear) })),
  };
}

// ================================================================ 이벨의 부탁(3장 · 쓰러진 광차 뒤에 주저앉아)
// 광차 옆판에 등을 기대고 무릎을 세워 앉았다(끝까지 일어서지 않는다). 등에는 대검(자루가 어깨 위로) · 오른쪽 아래 바닥에 떨어진 횃불이 유일한 빛.
// sit = 이마를 팔에 묻는다 · tremble = 어깨가 들썩인다 · tear = 고개를 조금 들고 턱 끝에 눈물 · wipe = 소매로 눈을 훔친다 · look = 젖은 눈으로 오른쪽(울란)을 똑바로 본다
function ibelPlea(mode) {
  const cv = new WCv();
  const sh = mode === 'tremble' ? -1.4 : 0; // 들썩임
  wall(cv, 'rock', 4);
  const Z = zoom(cv, 1.32, [70, 58]);
  // 광차 옆판(왼쪽): 판자 · 쇠띠 둘
  Z.poly([[-20, 12], [36, 16], [38, 100], [-20, 100]], 'woodD', { form: 'flat', amb: 0.18, k: 1.4, pat: c => ((c.px | 0) % 10 === 0 ? -1 : 0) + (hsh((c.px | 0) >> 3, (c.py | 0) >> 2, 5) > 0.8 ? -1 : 0) });
  Z.poly([[-20, 26], [36.4, 29], [36.6, 33], [-20, 30]], 'iron', { form: 'bevel', bevel: 1.2, amb: 0.2 });
  Z.poly([[-20, 66], [37.4, 67], [37.6, 71], [-20, 70]], 'iron', { form: 'bevel', bevel: 1.2, amb: 0.2 });
  // 바닥(흙)
  Z.poly([[30, 88], [140, 84], [140, 110], [30, 110]], 'ground', { form: 'flat', noOutline: 1, noLine: 1, amb: 0.1, k: 1.3, pat: c => (hsh((c.px | 0) >> 1, c.py | 0, 31) > 0.86 ? -1 : 0) });
  // 대검: 등 뒤로 비스듬히, 자루는 왼쪽 어깨 위
  Z.cap([41, 18 + sh], [44, 28 + sh], 1.3, 1.3, 'grip', {});
  Z.cap([37.4, 29 + sh], [49.4, 27.4 + sh], 1.1, 1.1, 'iron', {});
  Z.poly([[42.4, 30 + sh], [46.8, 29.4 + sh], [52, 92], [47, 92]], 'steel', { form: 'ridge', axis: [[44, 30], [49, 92]], amb: 0.1 });
  // 몸: 엉덩이는 바닥 · 등은 옆판에 · 앞치마
  const SH = [56, 53 + sh];
  Z.cap([47, 84], SH, 8.6, 8.8, 'dress', { amb: 0.2, k: 1.4 });
  Z.poly([[57, 57 + sh], [65, 59 + sh], [66, 84], [53, 87]], 'apron', { form: 'bevel', bevel: 2, amb: 0.2 });
  // 다리(먼 쪽 · 가까운 쪽): 무릎을 세웠다
  Z.cap([50, 85], [76, 61], 5.6, 5.0, 'pants', { amb: 0.12, dim: 1 }); Z.cap([76, 61], [82, 88], 4.6, 3.8, 'pants', { amb: 0.12, dim: 1 });
  Z.cap([52, 86], [83, 63], 6.2, 5.6, 'pants', { amb: 0.2 });
  Z.cap([83, 63], [90, 87], 5.2, 4.2, 'pants', { amb: 0.2 });
  Z.poly([[84, 84], [99, 86], [100, 92], [84, 92]], 'boot', { form: 'bevel', amb: 0.2 });
  // 머리: 자리 · 숙인 정도(얼굴 부품이 내려간다)
  const HP = { sit: [72, 53, 0.9], tremble: [72, 52, 0.9], tear: [67, 40, 0.24], wipe: [66, 40, 0.2], look: [65, 36, -0.02] }[mode];
  const c = [HP[0], HP[1] + sh], fy = HP[2] * 6;
  const q = (dx, dy) => [c[0] + dx * 0.86, c[1] + dy * 0.86];
  // 꽁지머리(뒤)
  Z.cap(q(-9, -6), q(-14, 6), 2.6, 2.2, 'hairI', { amb: 0.15 });
  Z.cap(q(-14, 6), q(-14, 15), 2.2, 1.4, 'hairI', { amb: 0.15 });
  Z.cap(q(-1, 9), [SH[0] + 1, SH[1] - 1], 3.4, 3.8, 'skin', { amb: 0.0, k: 1.6 }); // 목
  const Hd = Z.head({ c, rx: 9.0, ry: 9.6, skin: 'skin',
    jaw: [q(-9, 1), q(-8, 7), q(-4, 12 + fy * 0.4), q(1, 14 + fy * 0.5), q(6, 13 + fy * 0.5), q(9.6, 9 + fy * 0.4), q(10.6, 2 + fy * 0.3), q(9.4, -4)],
    nose: [q(9.6, 1 + fy), q(12, 5 + fy), q(11.2, 6 + fy), q(9.6, 6 + fy)],
    ear: q(-5, 3 + fy * 0.3) });
  const bow = mode === 'sit' || mode === 'tremble';
  const hc = Z.p(c), hk = Z.k * 0.86;
  paintHair(cv, Hd, (x, y) => { const lx = (x - hc[0]) / hk, ly = (y - hc[1]) / hk; return ly < -5 + fy * 0.9 + Math.max(0, 4 - lx) * 0.1 || (lx < -3 && ly < 6) || (bow && lx > 0 && ly < 7 + lx * 0.3); }, 'hairI', 0);
  // 팔(머리 뒤에 그린다: 숙인 얼굴의 아래쪽을 가린다)
  if (mode === 'wipe') { // 가까운 팔을 들어 소매로 눈을 훔친다
    Z.cap([SH[0] + 2, SH[1] + 2], [76, 61], 3.6, 3.2, 'dress', { amb: 0.2 });
    Z.cap([76, 61], q(5, 2), 3.4, 3.0, 'dress', { amb: 0.25 });
    Z.ell(q(3, 1), 2.4, 2.0, 'skin', { amb: 0.2 });
  } else if (bow) { // 무릎을 끌어안은 두 팔 위에 이마를 묻었다
    Z.cap([SH[0] + 2, SH[1] + 2], [66, 69], 3.6, 3.2, 'dress', { amb: 0.2 });
    Z.cap([66, 69], [85, 61], 3.4, 3.0, 'dress', { amb: 0.2 });
    Z.ell([86, 61], 2.4, 2.2, 'skin', { amb: 0.2 });
  } else {
    Z.cap([SH[0] + 2, SH[1] + 2], [67, 71], 3.6, 3.2, 'dress', { amb: 0.2 });
    Z.cap([67, 71], [85, 65], 3.0, 2.4, 'skin', { amb: 0.15 });
    Z.ell([86, 64], 2.4, 2.2, 'skin', { amb: 0.2 });
  }
  // 바닥에 떨어진 횃불(오른쪽 아래)
  Z.cap([90, 90], [100, 83], 1.5, 1.3, 'wood', { amb: 0.3 });
  const tf = Z.p([100, 81]);
  const LAMP = [{ x: tf[0], y: tf[1] - 6, r: 160, s: 2.3, p: 1.2 }];
  let g = grid(shade(cv, { L: [0.2, -0.3, 0.3], amb: -0.36, lamps: LAMP }));
  // 횃불 불꽃(판 밖으로 조금 잘려도 된다)
  stamp(g, tf[0] - 4, tf[1] - 12, ['    a   ', '   aa a ', '  abba  ', ' abccba ', ' abcdcb ', 'abcddcba', ' abccba ', '  abba  '], { a: ['ember', 1], b: ['ember', 2], c: ['ember', 3], d: ['ember', 4] });
  // 앞머리: 이마에 흘러내린 가닥
  { const b0 = Z.p(q(-2, -6 + fy * 0.8)); stamp(g, b0[0], b0[1], ['  a a  a  ', ' bbbbbbbbb', ' bb bbb bb', '  b  b   b', '      b   '], { a: ['hairI', 3], b: ['hairI', 1] }); }
  // 얼굴
  const e = Z.p(q(3.6, 1 + fy)), ex = Math.round(e[0]), ey = Math.round(e[1]);
  const m = Z.p(q(6.4, 9.2 + fy * 0.6)), mx = Math.round(m[0]), my = Math.round(m[1]);
  if (bow) { stamp(g, ex - 1, ey + 1, ['kkkk'], { k: ['k', 0] }); }
  else if (mode === 'wipe') stamp(g, mx - 1, my, ['kkk', ' k '], { k: ['k', 0] });
  else {
    const look = mode === 'look';
    // 젖은 눈: 눈동자 위에 빛 한 점 · 아래 눈꺼풀이 젖어 빛난다
    stamp(g, ex - 2, ey - 3, look ? ['  BBB  B', '        ', ' kkkkk  ', ' kwiik k', '  iiWe  ', '   eee  '] : ['  BBB   ', '        ', '        ', ' kkkkk  ', '  kiik  ', '   eee  '],
      { B: ['hairI', 0], k: ['k', 0], w: ['white', 0], i: ['hairI', 2], W: ['white', 0], e: ['eyeU', 1] });
    stamp(g, mx - 1, my, look ? ['kkk'] : ['kkk', ' k '], { k: ['k', 0] });
    for (let i = 0; i < 6; i++) P(g, ex + 1 - (i > 3 ? 1 : 0), ey + 3 + i, 'eyeU', 1); // 눈물 자국
    if (mode === 'tear') { const t = Z.p(q(2, 14.6 + fy * 0.5)); stamp(g, t[0], t[1], ['w', 'W', 'w'], { w: ['eyeU', 1], W: ['tblue', 3] }); }
  }
  blotch(g, [ex - 3, ey + 6], 2.4, 1.6, 21); // 뺨의 그을음
  if (mode === 'tremble') { const s0 = Z.p([SH[0] + 7, SH[1] - 4]); P(g, s0[0], s0[1], 'dress', 3); P(g, s0[0] + 1, s0[1] - 2, 'dress', 2); }
  return rows(g);
}

// ================================================================ 단장(3장 굳은 얼굴 · 5장 「..많이 컸구나.」)
// 얼굴을 정면으로, 어깨까지. 빛은 아래에서 오는 검빛 하나(3장은 횃불의 붉은빛 · 5장은 하얗게 달아오른 검빛) — 흰 안개 없음.
// still = 이십 년 굳은 얼굴(빈 눈 · 검은 실) · mouth = 이름을 부르려는 입 모양 · eyes_ulan / eyes_sword / eyes_ibel = 눈동자만 왼쪽 → 아래 → 오른쪽
// smile = 이벨을 본 채 입가만 아주 조금. 5장 장들은 실이 불타 끊겼다(가슴의 매듭 자리에 불티).
function danjang(mode) {
  const cv = new WCv();
  const late = /^eyes|smile/.test(mode);
  wall(cv, 'rock', 9);
  const cx = 60, cy = 41, SK = late ? 'skin' : 'skinD'; // 5장: 잿빛 살이 잠깐 산 사람의 빛을 되찾는다
  // 어깨 · 외투 · 쇠 견갑(판 아래로 잘린다)
  cv.poly([[-4, 90], [-4, 82], [4, 80], [24, 74], [46, 70], [74, 70], [96, 74], [116, 80], [124, 82], [124, 90]], 'coatD', { form: 'round', amb: 0.2, k: 1.35, tilt: [0, 0.1] });
  cv.ell([14, 86], 18, 9, 'iron', { ang: -0.3, amb: 0.2, k: 1.35, pat: c => (c.ly > 4 ? -1 : 0) });
  cv.ell([106, 86], 18, 9, 'iron', { ang: 0.3, amb: 0.2, k: 1.35, pat: c => (c.ly > 4 ? -1 : 0) });
  cv.cap([cx, 60], [cx, 74], 11, 12, SK, { amb: -0.1, k: 1.6, dim: 2 }); // 목(수염 그늘)
  cv.ell([cx - 21, cy + 3], 3, 5, SK, { amb: 0 }); cv.ell([cx + 21, cy + 3], 3, 5, SK, { amb: 0 }); // 귀
  // 머리(정면): 둥근 머리 · 각진 턱 · 가운데 코
  // 한 덩이 달걀꼴(정면에서 턱 다각형을 따로 붙이면 아래 빛에 띠가 진다)
  const Hd = [cv.ell([cx, cy + 3], 21, 27, SK, { amb: 0.3, k: 1.3 }), cv.poly([[cx - 2.4, cy - 3], [cx + 2.4, cy - 3], [cx + 4.4, cy + 8], [cx, cy + 10], [cx - 4.4, cy + 8]], SK, { form: 'bevel', bevel: 1.4, amb: 0.42, k: 1.2, seam: 0 })];
  paintHair(cv, Hd, (x, y) => y < cy - 15 + Math.abs(x - cx) * 0.14 || ((x < cx - 18 || x > cx + 18) && y < cy - 3), 'hairB', 0);
  const lamp = late ? [{ x: cx + 4, y: 112, r: 140, s: 2.4, p: 1.0 }] : [{ x: cx - 34, y: 108, r: 130, s: 1.6, p: 1.2 }];
  let g = grid(shade(cv, { L: [0, 0.55, 0.6], amb: late ? -0.28 : -0.4, lamps: lamp }));
  // 수염: 턱과 뺨 아래만(얼굴 안)
  for (let y = cy + 6; y < cy + 32; y++) for (let x = cx - 22; x <= cx + 22; x++) {
    if (!isSkin(g, x, y, SK)) continue; const ax = Math.abs(x - cx);
    if (y < cy + 7 + Math.max(0, 16 - ax) * 0.6 && ax < 18) continue; // 뺨 위는 맨살
    if (ax < 6 && y > cy + 12 && y < cy + 15) continue; // 입 자리
    const st = stepOf(g, x, y, SK); P(g, x, y, 'hairB', Math.min(3, (st >= 3 ? 2 : 1) + (hsh(x, y >> 1, 8) > 0.78 ? 1 : 0) - (hsh(x >> 1, y, 9) < 0.18 ? 1 : 0)));
  }
  // 눈썹 · 눈
  const EL = cx - 9, ER = cx + 9, EY = cy - 3;
  const brow = mode === 'eyes_ibel' || mode === 'smile' ? ['  BBBB ', ' B    B'] : ['BBBBBB ', '      B'];
  stamp(g, EL - 3, EY - 4, brow, { B: ['hairB', 0] }); stamp(g, ER - 3, EY - 4, brow.map(r => [...r].reverse().join('')), { B: ['hairB', 0] });
  const eye = (x0, look) => {
    if (!late) { // 빈 눈: 움푹 꺼진 검은 자리, 빛이 없다
      stamp(g, x0 - 4, EY - 1, [' ssssss ', 'sddddddS', 'sddkkddS', ' ssssss '], { s: [SK, 1], S: [SK, 1], d: [SK, 0], k: ['k', 0] }); return; }
    const ix = look === 'l' ? -2 : look === 'r' ? 1 : -1, down = look === 'd';
    stamp(g, x0 - 4, EY - 2, down ? [' kkkkkk ', 'kkkkkkkk', 'kwwwwwwk', ' ssssss '] : [' kkkkkk ', 'kwwwwwwk', 'kwwwwwwk', 'kwwwwwwk', ' ssssss '], { k: ['k', 0], w: ['white', 0], s: [SK, 2] });
    const px = x0 + ix, py = EY - 1 + (down ? 1 : 0);
    stamp(g, px - 1, py, down ? ['YYY', 'YPY'] : ['YYY', 'YPY', 'YYY'], { Y: ['eyeY', 1], P: ['k', 0] });
    if (!down) P(g, px + 1, py, 'white', 0); // 눈에 빛이 든다
  };
  const lk = { eyes_ulan: 'l', eyes_sword: 'd', eyes_ibel: 'r', smile: 'r' }[mode];
  eye(EL, lk); eye(ER, lk);
  if (mode === 'smile') { P(g, EL + 2, EY + 3, 'tblue', 3); P(g, ER + 1, EY + 3, 'tblue', 3); P(g, ER + 1, EY + 4, 'tblue', 2); P(g, ER + 1, EY + 6, 'tblue', 2); } // 젖은 아래 눈꺼풀
  // 입(수염 속)
  const MY = cy + 13;
  if (mode === 'mouth') stamp(g, cx - 3, MY - 1, [' kkkkk ', 'kkkkkkk', ' kkkk '], { k: ['k', 0] });
  else if (mode === 'smile') stamp(g, cx - 5, MY - 1, ['k        k', ' kkkkkkkk '], { k: ['hairB', 0] });
  else stamp(g, cx - 4, MY, ['kkkkkkkk'], { k: ['hairB', 0] });
  // 검은 실(3장): 위에서 내려와 얼굴을 가로질러 가슴의 매듭으로
  if (!late) {
    const thr = [[[92, 0], [84, 44], [62, 80]], [[102, 0], [94, 46], [66, 80]], [[24, 0], [32, 52], [57, 80]]];
    thr.forEach(pts => { for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); for (let i = 0; i <= n; i++) { const x = Math.round(a[0] + (b[0] - a[0]) * i / n), y = Math.round(a[1] + (b[1] - a[1]) * i / n); P(g, x, y, 'thread', (x * 3 + y) % 9 === 0 ? 2 : 0); P(g, x + 1, y, 'thread', 0); } } });
    stamp(g, cx - 3, 78, ['  tt  ', ' tTTt ', 'tTttTt', ' tTTt ', '  tt  '], { t: ['thread', 0], T: ['thread', 2] });
  } else { // 실이 다 탔다: 가슴 자리에 꺼져 가는 불티 몇
    for (const [x, y, v] of [[58, 80, 3], [61, 78, 4], [64, 82, 2], [55, 85, 2], [67, 76, 3]]) P(g, x, y, 'ember', v);
  }
  // 바닥에서 오르는 불티(5장)
  if (late) for (const [x, y, v] of [[20, 80, 3], [100, 70, 2], [12, 52, 2], [108, 40, 3], [30, 30, 2], [92, 20, 2]]) P(g, x, y, 'ember', v);
  return rows(g);
}

// 자리 옮김 대리: 바스트 판(48×48)에 적은 모양을 판 자리 T(a)로 옮겨 그린다(배율 k · 회전 r)
function place(cv, T, k, r) {
  return { p: T, k,
    cap: (a, b, r0, r1, m, o) => cv.cap(T(a), T(b), r0 * k, r1 * k, m, o),
    ell: (c, rx, ry, m, o) => cv.ell(T(c), rx * k, ry * k, m, Object.assign({}, o, { ang: ((o && o.ang) || 0) + (r || 0) })),
    poly: (pts, m, o) => cv.poly(pts.map(T), m, o),
  };
}
// ================================================================ 노인(3장 · 사제 두건 · 이마에 붉은 눈이 그려져 있다)
// rise = 엎드렸다 고개를 든다 · talk = 턱으로 가리키며 비웃는다 · pray = 균열을 향해 두 팔을 벌린다 · fall = 기도가 끊기고 옆으로 픽 쓰러진다
// 빛: 오른쪽 위의 균열(보랏빛)과 아래 횃불 — 두건 속 얼굴은 반쯤 그늘
function noinCu(mode) {
  const cv = new WCv();
  wall(cv, 'rock', 13);
  const k = mode === 'pray' ? 1.5 : 1.75, rot = mode === 'fall' ? 1.05 : mode === 'rise' ? 0.18 : mode === 'talk' ? -0.16 : 0;
  const O = mode === 'pray' ? [60, 46] : mode === 'fall' ? [52, 58] : [58, 50], piv = [24, 30];
  const T = a => { const d = [a[0] - piv[0], a[1] - piv[1]], c = Math.cos(rot), s2 = Math.sin(rot); return [O[0] + (d[0] * c - d[1] * s2) * k, O[1] + (d[0] * s2 + d[1] * c) * k]; };
  const Z = place(cv, T, k, rot);
  if (mode === 'pray') { // 두 팔(소매가 넓게 늘어진다) · 앙상한 손
    Z.cap([10, 36], [-4, 20], 4.6, 3.4, 'robe', { amb: 0.34 }); Z.cap([-4, 20], [-8, 8], 3.0, 2.2, 'robe', { amb: 0.34 }); Z.ell([-8.6, 5.4], 2.0, 2.8, 'pale', { amb: 0.5 });
    Z.cap([36, 36], [50, 20], 4.6, 3.4, 'robe', { amb: 0.34 }); Z.cap([50, 20], [55, 8], 3.0, 2.2, 'robe', { amb: 0.34 }); Z.ell([55.6, 5.4], 2.0, 2.8, 'pale', { amb: 0.5 });
  }
  Z.poly([[2, 60], [4, 40], [12, 33], [22, 31], [32, 33], [40, 38], [44, 60]], 'robe', { form: 'round', amb: 0.26, k: 1.35, tilt: [-0.1, 0.1] });
  Z.ell([20, 17], 13, 14.5, 'robe', { amb: 0.24, k: 1.4 });
  const Hd = [Z.ell([25, 19], 8, 9.6, 'pale', { amb: 0.38, k: 1.25 }), Z.poly([[18, 19], [18.6, 26], [22, 32], [26.6, 34.4], [30.6, 32.6], [32.6, 27], [33, 20], [31.6, 15]], 'pale', { form: 'round', amb: 0.36, k: 1.25, tilt: [0.18, 0.1] }),
    Z.poly([[31.6, 17.6], [35.6, 25.4], [34.8, 26.4], [32, 26.2]], 'pale', { form: 'bevel', bevel: 1.2, amb: 0.42, k: 1.2, seam: 0 })];
  Z.poly([[9, 11], [14, 4], [23, 2], [32, 5], [37, 11], [36.6, 13.8], [31, 12.2], [27, 13.2], [23.6, 17], [22, 26], [21, 33], [17, 36], [11, 30]], 'robe', { form: 'round', amb: 0.32, k: 1.3, tilt: [0.1, -0.1] });
  const LAMP = [{ x: 112, y: 6, r: 120, s: 1.4, p: 1.2 }, { x: 40, y: 100, r: 90, s: 0.9, p: 1.4 }];
  let g = grid(shade(cv, { L: [0.3, -0.2, 0.5], amb: -0.36, lamps: LAMP }));
  const at = a => T(a).map(Math.round);
  // 두건 이마의 붉은 눈(그린 것)
  { const e = at([24, 7]); stamp(g, e[0] - 3, e[1] - 1, [' rrrrr ', 'rRRkRRr', ' rrrrr '], { r: ['redeye', 0], R: ['redeye', 2], k: ['k', 0] }); }
  // 눈 · 주름 · 입
  const e = at([28, 18]);
  if (mode === 'fall') stamp(g, e[0] - 2, e[1], ['kkkk'], { k: ['k', 0] }); // 감긴 눈
  else stamp(g, e[0] - 2, e[1] - 1, [' kkkk', ' wRRk', '  ss '], { k: ['k', 0], w: ['pale', 2], R: ['redeye', mode === 'talk' ? 2 : 1], s: ['pale', 0] });
  const m = at([29, 28]);
  if (mode === 'talk') stamp(g, m[0] - 2, m[1] - 1, ['kkkkk', 'kRRRk', ' kkk '], { k: ['k', 0], R: ['redeye', 0] });
  else if (mode === 'pray') stamp(g, m[0] - 2, m[1] - 1, [' kkk ', 'kkkkk', ' kkk '], { k: ['k', 0] });
  else if (mode === 'fall') stamp(g, m[0] - 1, m[1], ['kk', ' k'], { k: ['k', 0] });
  else stamp(g, m[0] - 2, m[1], ['kkkk'], { k: ['pale', 0] });
  // 흰 수염 가닥
  for (const [x, y, l] of [[26, 33, 6], [28, 34, 8], [30, 33, 4]]) for (let i = 0; i < l; i++) { const q = at([x - i * 0.25, y + i * 0.9]); P(g, q[0], q[1], 'hairW', i < 3 ? 2 : 1); }
  // 균열의 빛(pray): 오른쪽 위 가장자리에 보랏빛 금 한 줄
  if (mode === 'pray' || mode === 'fall') for (let y = 0; y < 30; y++) { const x = 114 + Math.round(Math.sin(y * 0.7) * 1.5); P(g, x, y, 'rift', y % 5 ? 2 : 3); P(g, x + 1, y, 'rift', 1); }
  return rows(g);
}

// ================================================================ 화혼제(종장 · 액자 · 크레디트): 거의 녹아 일그러진 대검이 식은 숯 위에 누워 있다
// prop_gs_melt와 같은 꼴(물결 · 이 빠진 자리 둘 · 처진 끝 덩이 · 굳은 방울 · 휜 코등이)을 근접 크기로. 새 쇠처럼 빛나지 않는다: 그을음과 패인 자리,
// 빛은 아래 숯의 붉은 틈 몇 개뿐. 장 둘(숯의 붉은 틈이 숨 쉬듯 바뀐다).
function hwahon(f) {
  const cv = new WCv();
  wall(cv, 'rock', 21);
  const k = 2.55, O = [14, 64], a = -0.08;
  const T = q => { const c = Math.cos(a), s2 = Math.sin(a); return [O[0] + (q[0] * c - q[1] * s2) * k, O[1] + (q[0] * s2 + q[1] * c) * k]; };
  // 숯 바닥
  for (let i = 0; i < 16; i++) { const x = 4 + i * 7.4 + hsh(i, 1, 41) * 3, y = 76 + hsh(i, 2, 41) * 6; cv.ell([x, y], 6 + hsh(i, 3, 41) * 3, 4 + hsh(i, 4, 41) * 2, 'iron', { amb: 0.1, k: 1.3 }); }
  cv.poly([[-4, 84], [W0 + 4, 82], [W0 + 4, H], [-4, H]], 'iron', { form: 'flat', noOutline: 1, noLine: 1, amb: 0.02, pat: c => (hsh((c.px | 0) >> 1, (c.py | 0) >> 1, 43) > 0.8 ? -1 : 0) });
  // 자루 · 코등이
  cv.ell(T([-3.8, 0]), 1.3 * k, 1.3 * k, 'iron', {});
  cv.cap(T([-3.2, 0]), T([1.4, 0]), 1.05 * k, 1.05 * k, 'grip', { pat: c => ((Math.round(c.lx * 0.3 + c.ly * 0.3)) & 1) ? 1 : -1 });
  const top = [], bot = [];
  for (let x = 0; x <= 27; x += 0.5) {
    const wv = Math.sin(x * 0.3) * 0.45 + (x > 16 ? (x - 16) * 0.1 : 0);
    const nick = (x >= 8.5 && x <= 10.5) ? 0.9 * Math.sin((x - 8.5) / 2 * Math.PI) : 0, nickB = (x >= 18.5 && x <= 19.5) ? 0.8 : 0;
    const w = 2.1 - (x > 18 ? (x - 18) * 0.04 : 0);
    top.push(T([2.4 + x, -w + wv + nick])); bot.push(T([2.4 + x, w + wv - nickB]));
  }
  cv.poly(top.concat(bot.reverse()), 'iron', { form: 'ridge', axis: [T([2.4, 0]), T([30, 1.0])], lift: 0, amb: 0.3, k: 1.3 });
  cv.ell(T([31.6, 1.6]), 3.4 * k, 2.7 * k, 'iron', { amb: 0.26, k: 1.3 });
  cv.ell(T([35.2, 2.8]), 2.2 * k, 2.0 * k, 'iron', { amb: 0.24, k: 1.3 });
  cv.cap(T([33.6, 3.4]), T([33.2, 5.8]), 0.9 * k, 0.7 * k, 'iron', { amb: 0.22 });
  cv.cap(T([2.0, 3.6]), T([2.0, -3.6]), 0.95 * k, 0.95 * k, 'iron', {});
  cv.cap(T([2.0, -3.6]), T([3.0, -4.6]), 0.7 * k, 0.7 * k, 'iron', {});
  const cr = [[18, 76], [37, 74], [55, 78], [71, 75], [93, 77], [108, 74]];
  const lamps = cr.map(([x, y], i) => ({ x, y, r: 34, s: ((i + f) % 3 === 0) ? 1.0 : 0.6, p: 1.6 }));
  let g = grid(shade(cv, { L: [-0.4, -0.6, 0.6], amb: -0.4, lamps }));
  // 그을음 · 패인 자리(2칸 덩이) — 날 위 고정 자리
  const ir = [0, 1, 2, 3, 4].map(i => CH.iron[i]);
  for (const [u, v] of [[14, -0.6], [15, 0.4], [21, 1.0], [24, -0.4], [27, 0.6], [12, 1.2], [29, -1]]) { const q = T([2.4 + u, v]).map(Math.round); for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) { const x = q[0] + dx, y = q[1] + dy; if (!isOn(g, x, y)) continue; const i = ir.indexOf(g[y][x]); if (i > 0) g[y][x] = ir[i - 1]; } }
  // 숯 틈: 붉은 점(숨 쉰다)
  cr.forEach(([x, y], i) => { const v = (i + f) % 3; P(g, x, y, 'fire', v === 0 ? 4 : 3); P(g, x + 1, y, 'fire', v === 0 ? 3 : 2); if (v === 0) P(g, x, y - 1, 'fire', 2); });
  // 녹은 끝 덩이 아래쪽에만 남은 열(아주 조금 붉다)
  { const q = T([33.4, 5.4]).map(Math.round); P(g, q[0], q[1], 'fire', 1); P(g, q[0] + 1, q[1], 'fire', 1); }
  return rows(g);
}

// ================================================================ 요르의 오른손(4장 절정 직전 「세 번째 화살을 메기는..」)
// 시위를 끝까지 당긴 손: 세 손가락이 시위에 걸리고 화살 오늬가 검지와 중지 사이. 마디마다 굳은살(누런 두 칸 덩이), 손목에 검은 매듭 끈.
// 빛은 왼쪽 아래 횃불 하나. 장 둘: draw(당김) · shake(한 칸 떨림)
function yorHand(f) {
  const cv = new WCv();
  wall(cv, 'rock', 33);
  const d = f ? 0.7 : 0; const Z = zoom(cv, 1.45, [86, 48], [-16, 0]);
  // 시위: 손에서 꺾인다
  const N = [76 + d, 46];
  Z.cap([60, -4], N, 0.7, 0.7, 'str', { amb: 0.5 }); Z.cap(N, [60, 94], 0.7, 0.7, 'str', { amb: 0.5 });
  // 화살대 · 깃
  Z.cap([-4, 47], [N[0] + 2, 46], 1.3, 1.3, 'wood', { amb: 0.3 });
  Z.poly([[52, 45], [66, 45.4], [70, 40], [58, 40.6]], 'ashc', { form: 'bevel', bevel: 1, amb: 0.3 });
  Z.poly([[52, 47.4], [66, 47], [70, 52.4], [58, 51.8]], 'ashc', { form: 'bevel', bevel: 1, amb: 0.2 });
  // 손목 · 팔(오른쪽 밖으로)
  Z.cap([96 + d, 50], [126, 60], 8.6, 10.4, 'skin', { amb: 0.22, k: 1.3 });
  Z.cap([113, 56], [130, 63], 10.6, 12, 'leath', { amb: 0.18 }); // 소매 끝
  // 손등
  Z.ell([88 + d, 48], 11, 9.6, 'skin', { amb: 0.26, k: 1.35, ang: 0.15 });
  // 손가락 셋: 시위를 감아 쥐었다(마디 둘)
  for (const [y, r] of [[39, 2.9], [46, 3.1], [53, 2.9]]) { Z.cap([86 + d, y], [77 + d, y + 0.4], r, r, 'skin', { amb: 0.3 }); Z.cap([77 + d, y + 0.4], [76 + d, y + 3.4], r * 0.9, r * 0.8, 'skin', { amb: 0.3 }); }
  // 엄지: 아래로 접혔다
  Z.cap([90 + d, 56], [84 + d, 61], 3.2, 2.8, 'skin', { amb: 0.3 });
  // 손목의 검은 매듭 끈(두 바퀴 + 매듭)
  Z.cap([101 + d, 40.4], [104 + d, 60.4], 1.3, 1.3, 'black', { amb: 0.5 });
  Z.cap([104.6 + d, 41], [107.6 + d, 61], 1.3, 1.3, 'black', { amb: 0.5 });
  Z.ell([103 + d, 63], 2.4, 2.0, 'black', { amb: 0.5 }); Z.cap([103 + d, 64], [101 + d, 70], 0.8, 0.6, 'black', {}); Z.cap([104 + d, 64], [107 + d, 69], 0.8, 0.6, 'black', {});
  let g = grid(shade(cv, { L: [-0.5, 0.3, 0.6], amb: -0.34, lamps: [{ x: 30, y: 96, r: 150, s: 1.7, p: 1.1 }] }));
  // 굳은살: 손가락 첫 마디 앞 · 손가락 끝(시위가 닿는 자리) — 누런 두 칸 덩이
  for (const [x, y] of [[79, 38], [79, 45], [79, 52], [75.4, 42], [75.4, 49], [75.4, 56], [84, 60]]) { const q = Z.p([x + d, y]); P(g, q[0], q[1], 'eyeY', 0); P(g, q[0] + 1, q[1], 'eyeY', 1); P(g, q[0], q[1] + 1, 'eyeY', 0); }
  // 매듭 끈의 윗면 한 줄(검은 끈이 어둠에 묻히지 않게)
  for (let i = 0; i < 20; i += 2) for (const x0 of [101, 104.6]) { const q = Z.p([x0 - 0.9 + i * 0.15 + d, 40.6 + i]); P(g, q[0], q[1], 'ashc', 0); }
  // 시위에 눌린 마디 주름
  for (const y of [42, 49, 56]) { const q = Z.p([82 + d, y]); P(g, q[0], q[1], 'skin', 0); P(g, q[0] + 1, q[1], 'skin', 0); P(g, q[0] + 2, q[1], 'skin', 0); }
  // 손등 힘줄 두 줄(밝게)
  for (let i = 0; i < 8; i++) { const q = Z.p([91 + i * 0.7 + d, 44 - i * 0.35]), r = Z.p([91 + i * 0.7 + d, 50.5 - i * 0.2]); P(g, q[0], q[1], 'skin', 3); P(g, r[0], r[1], 'skin', 3); }
  return rows(g);
}

// ================================================================ 어둠 속 예고 · 신호(전투 화면이 겹쳐 그린다: 어둠 위에서도 읽히게 짙은 테두리를 두른다)
// fx_tell: 큰 공격 직전 무기 끝에 번쩍 — 네 갈래 별이 두 장에 걸쳐 커지고(흰 한가운데 한 장) 줄어든다. pixelfx holy/smite의 「자리 표시 반짝임」 차례를 따랐다.
// fx_sob: 어둠 속 페이가 우는 자리 — 눈물 한 방울이 반짝이고 입김이 한 번 오른다(3장).
function tellFrames() {
  const N = 15, c = 7, out = [];
  for (const [r, core] of [[2, 'w'], [4, 'w'], [6, 'W'], [5, 'w'], [3, 'y'], [1, 'y']]) {
    const g = Array.from({ length: N }, () => Array(N).fill('.'));
    const set = (x, y, m, st) => { if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = CH[m][st]; };
    for (let i = -r; i <= r; i++) { const a = Math.abs(i), st = a <= 1 ? 4 : a <= r * 0.5 ? 3 : 2; set(c + i, c, 'fire', st); set(c, c + i, 'fire', st); }
    if (r >= 4) for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) set(c + dx, c + dy, 'fire', 3);
    set(c, c, core === 'y' ? 'fire' : 'white', core === 'y' ? 4 : 0);
    if (core === 'W') for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(c + dx, c + dy, 'white', 0);
    // 짙은 테두리(어둠 위에서도 떠 보이게)
    const o = g.map(row => row.slice());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (g[y][x] === '.') for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < N && yy < N && g[yy][xx] !== '.') { o[y][x] = 'k'; break; } }
    out.push(o.map(r2 => r2.join('')));
  }
  return { w: N, h: N, ax: c, ay: c, fps: 14, f: out };
}
function sobFrames() {
  const out = [];
  for (let f = 0; f < 3; f++) {
    const g = Array.from({ length: 12 }, () => Array(9).fill('.'));
    const set = (x, y, m, st) => { if (x >= 0 && y >= 0 && x < 9 && y < 12) g[y][x] = CH[m][st]; };
    // 눈물: 아래로 한 칸씩
    const ty = 6 + f; set(3, ty, 'tblue', 3); set(3, ty + 1, 'tblue', 2); set(2, ty, 'tblue', 1); if (f === 0) set(3, ty - 1, 'white', 0);
    // 입김: 오른쪽 위로 피어오른다(점점 흐려지는 두 칸 덩이)
    const bx = 5 + f, by = 5 - f * 2, st = 2 - f;
    if (st >= 0) { set(bx, by, 'ashc', st); set(bx + 1, by, 'ashc', st); set(bx, by - 1, 'ashc', st); set(bx + 1, by - 1, 'ashc', Math.max(0, st - 1)); if (f === 0) set(bx + 2, by - 1, 'ashc', 1); }
    out.push(g.map(r => r.join('')));
  }
  return { w: 9, h: 12, ax: 3, ay: 6, fps: 6, f: out };
}

// ================================================================ 페이(4장 「형, 나도 데려가.」): 울란의 다리를 두 손으로 붙들고 올려다보며 운다
// 오른쪽에 울란의 다리(바지 · 장화)가 세로로 서 있고, 왼쪽 아래에서 열여섯 페이가 매달린다. 빛은 왼쪽 아래 횃불 하나.
// grab = 입을 다물고 올려다봄 · sob = 입이 벌어지고 어깨가 들썩, 눈물이 한 칸 더 흐른다
function feiGrab(f) {
  const cv = new WCv();
  wall(cv, 'rock', 57);
  const sh = f ? -1 : 0;
  // 울란의 다리
  cv.cap([92, -6], [90, 70], 9.4, 8.4, 'pants', { amb: 0.18, k: 1.3 });
  cv.poly([[80, 66], [101, 64], [104, 92], [76, 92]], 'boot', { form: 'bevel', bevel: 2, amb: 0.2 });
  // 몸(어깨 · 등): 왼쪽 아래
  cv.poly([[8, 92], [14, 76], [28, 68 + sh], [44, 64 + sh], [58, 66 + sh], [66, 74 + sh], [70, 92]], 'coatD', { form: 'round', amb: 0.2, k: 1.3, tilt: [-0.2, 0.1] });
  // 팔 둘: 다리를 감아 쥔다
  cv.cap([56, 70 + sh], [82, 50], 5.0, 4.0, 'coatD', { amb: 0.22 }); cv.ell([84, 49], 4.2, 3.6, 'skinD', { amb: 0.3 });
  cv.cap([60, 80 + sh], [84, 66], 5.0, 4.0, 'coatD', { amb: 0.22 }); cv.ell([86, 64.6], 4.2, 3.6, 'skinD', { amb: 0.3 });
  // 머리: 올려다본다(얼굴은 오른쪽 위)
  const hc = [56, 50 + sh];
  cv.ell(hc, 15, 17, 'skinD', { amb: 0.2, k: 1.4 });
  // 엉킨 머리칼(뒤 · 위)
  cv.poly([[39, 60 + sh], [36, 50 + sh], [38, 40 + sh], [41, 37 + sh], [42, 32 + sh], [47, 33 + sh], [49, 28 + sh], [54, 31 + sh], [58, 27 + sh], [61, 31 + sh], [66, 30 + sh], [67, 35 + sh], [71, 38 + sh], [66, 39 + sh], [69, 43 + sh], [62, 40 + sh], [57, 42 + sh], [52, 39 + sh], [47, 43 + sh], [45, 52 + sh], [44, 62 + sh]], 'hairF', { form: 'round', amb: 0.26, k: 1.3 });
  let g = grid(shade(cv, { L: [-0.6, 0.4, 0.6], amb: -0.34, lamps: [{ x: 6, y: 96, r: 150, s: 1.35, p: 1.2 }] }));
  const y0 = 50 + sh;
  // 앞머리 가닥: 이마로 흘러내린다
  for (const [x, l] of [[48, 9], [51, 7], [55, 5], [60, 6], [66, 4]]) for (let i = 0; i < l; i++) P(g, x + (i >> 2), 35 + sh + i, 'hairF', i < 2 ? 2 : 1);
  // 눈썹(울 때 안쪽이 올라간다) · 눈(올려다봄) · 젖은 아랫눈꺼풀
  stamp(g, 51, y0 - 7, ['   kk', 'kkk  '], { k: ['k', 0] }); stamp(g, 62, y0 - 7, ['kk   ', '  kkk'], { k: ['k', 0] });
  stamp(g, 52, y0 - 3, ['kkk', 'kwk', 'TTT'], { k: ['k', 0], w: ['white', 0], T: ['tblue', 2] });
  stamp(g, 62, y0 - 3, ['kkk', 'kwk', 'TTT'], { k: ['k', 0], w: ['white', 0], T: ['tblue', 2] });
  P(g, 53, y0 - 2, 'eyeU', 0); P(g, 63, y0 - 2, 'eyeU', 0);
  // 눈물 줄기(뺨을 타고)
  for (let i = 0; i < 6 + f * 2; i++) { P(g, 52 + (i > 3 ? 1 : 0), y0 + i, 'tblue', i % 3 ? 2 : 3); P(g, 64 - (i > 4 ? 1 : 0), y0 + i, 'tblue', i % 3 ? 2 : 3); }
  // 코 · 입
  P(g, 58, y0 + 3, 'skinD', 1); P(g, 59, y0 + 3, 'skinD', 1);
  if (f) stamp(g, 55, y0 + 7, [' kkkk ', 'kRRRRk', ' kkkk '], { k: ['k', 0], R: ['skinD', 0] });
  else stamp(g, 56, y0 + 8, ['kkkk', ' kk '], { k: ['k', 0] });
  return rows(g);
}

// ================================================================ 잃은 몸의 표시(B6): 화면이 울란 그림의 자리(ear · knee)에 겹쳐 그린다(울란과 같은 face로)
// ov_ear = 왼쪽 귀를 감싼 붕대(검붉게 밴 자리) · ov_leg = 무릎을 감은 붕대. 팔은 그림 자체(…1 열쇠)에 잿빛 팔 · 실 자국으로 들어갔다.
function stampOv(rows, map) { return rows.map(r => [...r].map(c => c === ' ' ? '.' : c === 'k' ? 'k' : CH[map[c][0]][map[c][1]]).join('')); }
function ovEar() {
  const m = { k: ['k', 0], W: ['ashc', 2], w: ['ashc', 1], R: ['redeye', 0] };
  void m; return { w: 4, h: 6, ax: 1, ay: 3, fps: 1, f: [['....', '....', '....', '....', '....', '....']] }; // 설정 바로잡기: 귀는 잘리지 않는다 — 덧그림 없음(빈칸)
}
function ovLeg() {
  const m = { k: ['k', 0], W: ['ashc', 2], w: ['ashc', 1], R: ['redeye', 0] };
  void m; return { w: 6, h: 4, ax: 3, ay: 2, fps: 1, f: [['......', '......', '......', '......']] }; // 설정 바로잡기: 무릎 감개 없음(빈칸)
}
// fx_sob_big: 어둠 속 페이 자리(발 자리 = 바닥) — 웅크린 어깨의 윤곽이 희미하게 떠올라 두 번 들썩이고, 눈물 줄기가 반짝이며 떨어진다(4장 fps 6 · 한 번)
function sobBig() {
  const W2 = 22, H2 = 20, out = [];
  for (let f = 0; f < 4; f++) {
    const g = Array.from({ length: H2 }, () => Array(W2).fill('.'));
    const set = (x, y, mm, st) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W2 && y < H2) g[y][x] = CH[mm][st]; };
    const up = (f === 1 || f === 3) ? 1 : 0, fade = f === 3 ? 0 : 1;
    // 웅크린 몸(어둠보다 한 단계 밝은 덩어리) + 위쪽 테빛 한 줄 — 머리는 무릎 쪽으로 숙였다
    const inB = (x, y) => { const dx = (x + 0.5 - 9) / 7.5, dy = (y + 0.5 - (14 - up)) / 6; const hx = (x + 0.5 - 15.5) / 3.2, hy = (y + 0.5 - (9 - up)) / 3.2; return dx * dx + dy * dy <= 1 && y <= 18 || hx * hx + hy * hy <= 1; };
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) if (inB(x, y)) set(x, y, 'iron', 0);
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) if (inB(x, y) && !inB(x, y - 1)) set(x, y, 'ashc', fade);
    // 눈물 줄기: 머리 앞에서 떨어진다
    for (let i = 0; i <= f; i++) set(18, 10 + i * 2 - up, 'tblue', i === f ? 3 : 2);
    if (f === 0) set(18, 9 - up, 'white', 0);
    // 입김
    if (f < 3) { set(19 + f, 8 - f - up, 'ashc', 1 - (f >> 1)); set(20 + f, 8 - f - up, 'ashc', 0); set(19 + f, 7 - f - up, 'ashc', 0); }
    out.push(g.map(r => r.join('')));
  }
  return { w: W2, h: H2, ax: 11, ay: H2 - 1, fps: 6, f: out };
}

module.exports = { build() {
  const S = {};
  const M = ['sit', 'tremble', 'tear', 'wipe', 'look'];
  S.cu_ibel_plea = panel(M.map(ibelPlea), M, 3);
  S.cu_ibel_plea_look = panel([ibelPlea('look')], ['look'], 1);
  { const D = ['still', 'mouth', 'eyes_ulan', 'eyes_sword', 'eyes_ibel', 'smile']; S.cu_danjang = panel(D.map(danjang), D, 2); }
  { const N = ['rise', 'talk', 'pray', 'fall']; S.cu_noin = panel(N.map(noinCu), N, 2); }
  S.cu_hwahon = panel([0, 1, 2].map(hwahon), ['a', 'b', 'c'], 2); S.cu_hwahon.loop = 1;
  S.cu_yor_hand = panel([0, 1].map(yorHand), ['draw', 'shake'], 6);
  S.fx_tell = tellFrames(); S.fx_sob = sobFrames(); S.fx_sob_big = sobBig(); S.ov_ear = ovEar(); S.ov_leg = ovLeg();
  S.cu_fei_grab = panel([0, 1].map(feiGrab), ['grab', 'sob'], 3);
  return S;
}, W, H, W0, panel, wall, darkenAll, WCv, grid, shade, rows, zoom, MX };
