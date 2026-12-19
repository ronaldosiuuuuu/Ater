'use strict';
// cuts3: 단장 근접(3장 굳은 얼굴 · 5장 「..많이 컸구나.」)을 320×180 큰 판으로 다시 그린다 — 화면 가득(1배)으로 띄우는 판이라 얼굴 부품마다 칸이 넉넉하다.
// 정면 얼굴 · 어깨까지. 빛은 아래에서 하나(3장 = 왼쪽 아래 횃불의 붉은빛 · 5장 = 가운데 아래 하얗게 달아오른 검빛).
// still = 이십 년 굳은 얼굴(꺼진 눈 · 얼굴을 가로지른 검은 실) · mouth = 이름을 부르려는 입 · eyes_ulan / eyes_sword / eyes_ibel = 눈동자만 왼쪽 → 아래 → 오른쪽
// smile = 이벨을 본 채 입가만 아주 조금 · 젖은 눈. 5장 장들은 실이 다 타 끊겼다(가슴에 불티).
const core = require('./core'); const { Cv, CH, RAMPS, shade } = core;
const B = require('./busts');
const { hsh, paintHair } = B;
const W = 320, H = 180;
const REV = (() => { const m = {}; for (const k in RAMPS) for (let i = 0; i < RAMPS[k].length; i++) { const c = CH[k][i]; if (!(c in m)) m[c] = [k, i]; } return m; })();
const P = (g, x, y, m, s) => { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= H || x < 0 || x >= W) return; g[y][x] = m === 'k' ? 'k' : CH[m][Math.max(0, Math.min(RAMPS[m].length - 1, s))]; };
const matOf = (g, x, y) => { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= H || x < 0 || x >= W) return null; return REV[g[y][x]] || null; };
const bump = (g, x, y, n, only) => { const r = matOf(g, x, y); if (!r || (only && !only.includes(r[0]))) return; P(g, x, y, r[0], r[1] + n); };
const stamp = (g, x0, y0, rows, map, only) => rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === ' ') return; const m = map[c]; if (!m) return; if (only && !only(x0 + x, y0 + y)) return; P(g, x0 + x, y0 + y, m[0], m[1]); }));

function danjang(mode) {
  const late = /^eyes|smile/.test(mode);
  const SK = late ? 'skin' : 'skinD', cx = 160, cy = 76;
  const wv = new Cv(W, H, 0, 0), cv = new Cv(W, H, 0, 0);
  // 뒤 벽: 거친 바위 덩이(18×14 칸 · 어긋나게)
  wv.poly([[-2, -2], [W + 2, -2], [W + 2, H + 2], [-2, H + 2]], 'rock', { form: 'flat', noOutline: 1, noLine: 1, amb: 0.05, k: 1.6,
    pat: c => { const x = c.px | 0, y = c.py | 0, bx = Math.floor(x / 18), yy = y + (bx & 1) * 7, by = Math.floor(yy / 14); return (hsh(bx, by, 9) > 0.5 ? 0 : -1) + (yy % 14 === 0 || x % 18 === 0 ? -1 : 0); } });
  // 어깨: 두꺼운 외투 · 양쪽 쇠 견갑(못 셋) · 가슴을 가로지른 가죽 띠
  cv.poly([[-4, H + 2], [-4, 156], [24, 146], [74, 136], [124, 132], [196, 132], [246, 136], [296, 146], [324, 156], [324, H + 2]], 'coatD', { form: 'round', amb: -0.05, k: 1.9, tilt: [0, -0.2] });
  cv.poly([[214, 138], [226, 136], [150, H + 2], [134, H + 2]], 'leath', { form: 'bevel', bevel: 2, amb: 0.2 });
  for (const s of [-1, 1]) {
    cv.ell([cx + s * 124, 168], 46, 22, 'iron', { ang: s * 0.26, amb: 0.0, k: 1.5 });
    cv.ell([cx + s * 118, 160], 36, 12, 'iron', { ang: s * 0.26, amb: 0.08, k: 1.45, noLine: 1 });
  }
  // 목(굵고 짧다 · 수염 그늘)
  cv.poly([[134, 112], [186, 112], [192, 140], [128, 140]], SK, { form: 'round', amb: -0.1, k: 1.6, dim: 2 });
  // 귀
  for (const s of [-1, 1]) { cv.ell([cx + s * 41, cy + 6], 6.5, 13, SK, { amb: 0.1, k: 1.35 }); }
  // 머리: 두개 · 각진 턱 · 광대 · 눈두덩 · 코(속 덩이는 테를 긋지 않아 이음매가 없다)
  const Hd = [cv.ell([cx, cy - 6], 38, 44, SK, { amb: 0.32, k: 1.3 })];
  Hd.push(cv.poly([[123, 98], [124, 106], [132, 124], [148, 136], [172, 136], [188, 124], [196, 106], [197, 98]], SK, { form: 'round', amb: 0.32, k: 1.3, noLine: 1 }));
  Hd.push(cv.poly([[157, cy - 12], [163, cy - 12], [169, cy + 17], [166, cy + 25], [154, cy + 25], [151, cy + 17]], SK, { form: 'bevel', bevel: 4, amb: 0.2, k: 1.35, noLine: 1 })); // 코
  // 머리칼: 짧게 깎은 정수리 · 벗어진 이마 양쪽 · 옆머리
  paintHair(cv, Hd.slice(0, 1), (x, y) => { const dx = Math.abs(x - cx); return y < 38 - Math.max(0, 22 - dx) * 0.1 + Math.max(0, dx - 22) * 0.35 || (dx > 33 && y < cy - 4); }, 'hairB', 0);
  // 수염(콧수염부터 가슴까지 한 덩이 · 앞으로 볼록)
  cv.poly([[121, 86], [126, 104], [140, 106], [150, cy + 24], [160, cy + 23], [170, cy + 24], [180, 106], [194, 104], [199, 86], [203, 112], [199, 140], [188, 160], [172, 174], [148, 174], [132, 160], [121, 140], [117, 112]], 'hairB', { form: 'round', amb: 0.14, k: 1.55, tilt: [0, -0.3] });
  const LAMP = late ? [{ x: cx + 6, y: 236, r: 270, s: 2.4, p: 1.0 }] : [{ x: cx - 80, y: 226, r: 260, s: 1.7, p: 1.15 }];
  const g = B.grid(shade(wv, { L: [0, 0.55, 0.6], amb: late ? -0.36 : -0.46, lamps: [{ x: LAMP[0].x, y: LAMP[0].y, r: LAMP[0].r, s: LAMP[0].s * 0.35, p: 1.6 }] }));
  { const F = B.grid(shade(cv, { L: [0, 0.55, 0.6], amb: late ? -0.28 : -0.42, lamps: LAMP })); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (F[y][x] !== '.') g[y][x] = F[y][x]; }
  // 살의 빛 단계 경계를 한 줄 바둑판으로 풀어 준다(띠가 덜 진다)
  for (let y = H - 2; y >= 0; y--) for (let x = 0; x < W; x++) { const a = matOf(g, x, y), b = matOf(g, x, y + 1); if (a && b && a[0] === SK && b[0] === SK && b[1] !== a[1] && ((x + y) & 1)) P(g, x, y, SK, b[1]); }
  // 눈두덩 그늘(아래 빛이라 눈썹 밑은 밝고 눈썹 위가 어둡다) · 눈구멍
  for (const s of [-1, 1]) for (let y = -7; y <= 3; y++) for (let x = -10; x <= 10; x++) if ((x / 10) ** 2 + (y / 7) ** 2 <= 1 && hsh(x, y, 7) > ((x / 14) ** 2 + (y / 9) ** 2) * 0.9) bump(g, cx + s * 20 + x, cy - 5 + y, -1, [SK]);
  require('./art320').soften(g, ['hairU', 'coatD', 'iron']); // 빛 단계 경계(링)를 바둑판으로 푼다
  // 수염 결: 세로로 흐르는 가닥(밝고 어두운 줄이 엇갈린다) · 끝은 갈라진다
  for (let y = 0; y < H; y++) for (let x = 100; x < 220; x++) { const r = matOf(g, x, y); if (!r || (r[0] !== 'hairB' && r[0] !== 'hairU')) continue; if (y < 58) continue;
    const side = x < cx ? -1 : 1, sx = Math.floor((x + side * (y - 100) * 0.14) / 2), v = hsh(sx, Math.floor((y + (sx % 5) * 4) / 16), 31);
    // 바탕 단계는 빛 계산 대신 고르게(둥근 꼴 + 아래 등불이 수염에 동심원 띠를 만든다): 위는 어둡고 · 아래 끝 몇 칸만 아래 빛을 받는다
    const hB = k => { const q = matOf(g, x, y + k); return q && (q[0] === 'hairB' || q[0] === 'hairU'); }, base = y < cy + 30 ? 0 : (!hB(2) ? 2 : !hB(5) ? 1 : (late ? 1 : 0));
    P(g, x, y, 'hairB', base + (v > 0.9 ? 2 : v > 0.66 ? 1 : v < 0.3 ? -1 : 0)); }
  // 머리칼 결(짧은 털 · 앞쪽 밝게)
  for (let y = 20; y < 80; y++) for (let x = 110; x < 210; x++) { const r = matOf(g, x, y); if (r && (r[0] === 'hairB' || r[0] === 'hairU') && hsh(x, y, 32) > 0.8) P(g, x, y, 'hairB', r[1] + 1); }
  // 이마 주름 셋 · 미간 주름 · 눈 밑 그늘 · 팔자 주름 · 귓바퀴
  for (const [y, a, b] of [[cy - 34, 140, 180], [cy - 29, 136, 184], [cy - 24, 142, 178]]) for (let x = a; x <= b; x++) if (hsh(x >> 2, y, 33) > 0.25) bump(g, x, y + Math.round(Math.sin((x - cx) / 14)), -1, [SK]);
  for (let i = 0; i < 6; i++) { bump(g, cx - 3, cy - 20 + i, -1, [SK]); bump(g, cx + 3, cy - 20 + i, -1, [SK]); }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) bump(g, cx + s * (13 + i), cy + 7 + Math.round(Math.abs(i - 6) * 0.3), -1, [SK]); // 눈 밑
    for (let i = 0; i < 4; i++) { bump(g, cx + s * (30 + i), cy - 3 - i, -1, [SK]); bump(g, cx + s * (30 + i), cy + 1 + i, -1, [SK]); } // 눈가
    for (let i = 0; i < 10; i++) bump(g, cx + s * (9 + i * 0.4), cy + 20 + i, -1, [SK]); // 팔자
    for (let i = 0; i < 14; i++) bump(g, cx + s * 41, cy + i, -2, [SK]); // 귓바퀴 안
  }
  // 콧구멍 · 콧등 빛
  for (const s of [-1, 1]) stamp(g, cx + s * 6 - 2, cy + 22, ['kkk', ' kk'].map(r => s < 0 ? r : [...r].reverse().join('')), { k: [SK, 0] });
  for (let y = cy - 10; y < cy + 16; y++) bump(g, cx + 1, y, 1, [SK]);
  // 눈썹(굵다)
  const raise = mode === 'eyes_ibel' || mode === 'smile';
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const x = cx + s * (8 + i), y = cy - 15 - (raise ? Math.max(0, 6 - i) * 0.6 : -Math.max(0, 5 - i) * 0.3) + (i > 15 ? (i - 15) * 0.5 : 0);
    for (let t = 0; t < 4 - (i > 18 ? 1 : 0); t++) P(g, x, y + t, 'hairB', (t === 0 && hsh(i, s, 4) > 0.5) ? 1 : 0); }
  // 눈(한쪽 16칸)
  const EY = cy - 4, LK = { eyes_ulan: -3, eyes_sword: 0, eyes_ibel: 3, smile: 3, still: 0, mouth: 0 }[mode];
  for (const s of [-1, 1]) {
    const ex = cx + s * 20, x0 = ex - 8;
    if (!late) { // 꺼진 눈: 움푹한 그늘 · 흐린 잿빛 눈동자 · 빛이 없다 · 무거운 눈꺼풀
      for (let y = -6; y <= 5; y++) for (let x = -11; x <= 11; x++) if ((x / 11) ** 2 + (y / 6) ** 2 <= 1) bump(g, ex + x, EY + y, -1, [SK]);
      stamp(g, x0, EY - 2, ['  kkkkkkkkkkkk  ', ' kkkkkkkkkkkkkk ', 'kkddddddddddddkk', ' kdddggggddddk  ', '  ssssssssssss  '], { k: ['k', 0], d: [SK, 0], g: ['ashc', 0], s: [SK, 1] });
      continue;
    }
    const down = mode === 'eyes_sword';
    stamp(g, x0, EY - 3, down ? ['   kkkkkkkkkk   ', ' kkkkkkkkkkkkkk ', 'kkkkkkkkkkkkkkkk', 'kwwwwwwwwwwwwwwk', ' kwwwwwwwwwwwwk ', '  ssssssssssss  ']
      : ['   kkkkkkkkkk   ', ' kkwwwwwwwwwwkk ', 'kwwwwwwwwwwwwwwk', 'kwwwwwwwwwwwwwwk', ' kwwwwwwwwwwwwk ', '  ssssssssssss  '], { k: ['k', 0], w: ['white', 0], s: [SK, 2] });
    // 눈동자(흰자 안에만): 호박빛 홍채 · 검은 동공 · 빛 한 점
    const ix = ex + LK - 3, iy = EY - 2 + (down ? 2 : 0), inW = (x, y) => g[y] && g[y][x] === CH.white[0];
    stamp(g, ix, iy, [' YYYY ', 'YyPPyY', 'YPPPPY', 'YyPPyY', ' YYYY '], { Y: ['eyeY', 0], y: ['eyeY', 1], P: ['k', 0] }, inW);
    if (!down) { P(g, ix + 4, iy + 1, 'white', 0); P(g, ix + 3, iy + 1, 'white', 0); }
    if (mode === 'smile') for (let x = 2; x < 14; x++) P(g, x0 + x, EY + 2, 'tblue', x % 3 ? 3 : 4); // 젖은 아래 눈꺼풀
  }
  if (mode === 'smile') { const tx = cx + 26; for (let i = 0; i < 8; i++) P(g, tx + (i > 4 ? 1 : 0), EY + 4 + i * 1.4, 'tblue', i === 7 ? 4 : 3); } // 눈물 한 줄기
  // 입(수염 속)
  const MY = cy + 37;
  if (mode === 'mouth') stamp(g, cx - 8, MY - 3, ['  kkkkkkkkkkkk  '.slice(2, 18), ' kkkkkkkkkkkkkk', 'kkkrrrrrrrrrrkkk'.slice(0, 16), ' kkrrrrrrrrrrkk ', '  kkkkkkkkkkkk  ', '    ssssssss    '], { k: ['k', 0], r: ['redeye', 0], s: [SK, 2] });
  else if (mode === 'smile') stamp(g, cx - 10, MY - 2, ['kk                kk'.slice(0, 20), '  kkkkkkkkkkkkkkkk  ', '     ssssssssss     '], { k: ['k', 0], s: [SK, 2] });
  else stamp(g, cx - 9, MY, ['  kkkkkkkkkkkkkk  ', ' kssssssssssssssk ', '   SSSSSSSSSSSS   '], { k: ['k', 0], s: [SK, 2], S: [SK, 3] });
  if (!late) {
    // 검은 실: 위에서 내려와 얼굴을 가로질러 가슴의 매듭으로(두 칸 굵기 · 보랏빛 마디)
    const thr = [[[186, 0], [170, 88], [126, 160]], [[206, 0], [190, 92], [134, 160]], [[44, 0], [66, 104], [116, 160]]];
    thr.forEach((pts, ti) => { for (let k = 0; k < pts.length - 1; k++) { const a = pts[k], b = pts[k + 1], n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, y = a[1] + (b[1] - a[1]) * i / n; P(g, x, y, 'thread', (Math.round(y) + ti * 5) % 13 === 0 ? 2 : 0); P(g, x + 1, y, 'thread', (Math.round(y) + ti * 5) % 13 === 0 ? 2 : 1); } } });
    stamp(g, 112, 152, ['   tt   ', ' ttTTtt ', 'tTTttTTt', 'tTtTTtTt', 'tTTttTTt', ' ttTTtt ', '   tt   '], { t: ['thread', 0], T: ['thread', 2] });
  } else { // 실이 다 탔다: 가슴 자리에 꺼져 가는 불티 · 바닥에서 오르는 불티
    for (const [x, y, v] of [[116, 160, 3], [122, 156, 4], [128, 164, 2], [110, 170, 2], [134, 152, 3]]) { P(g, x, y, 'ember', v); P(g, x + 1, y, 'ember', v - 1); }
    for (let i = 0; i < 16; i++) { const x = 20 + hsh(i, 1, 55) * 280, y = 6 + hsh(i, 2, 55) * 150; const r = matOf(g, x, y); if (r && r[0] === 'rock') { P(g, x, y, 'ember', 2 + (i % 3)); if (i % 2) P(g, x, y + 1, 'ember', 1); } }
  }
  return g.map(r => r.join(''));
}

module.exports = { build() {
  const D = ['still', 'mouth', 'eyes_ulan', 'eyes_sword', 'eyes_ibel', 'smile'];
  return { cu_danjang: { w: W, h: H, ax: W >> 1, ay: H, fps: 2, f: D.map(danjang), fn: D } };
} };
