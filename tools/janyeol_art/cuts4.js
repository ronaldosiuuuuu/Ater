'use strict';
// cuts4: 큰 근접 판(320×180 · 화면 1배로 가득) — 페이(4장) · 화혼제(종장) · 노인(3장) · 눈물(6장 끝).
// 계획(pixelcore 방법): 판마다 겹 셋(뒤 벽 · 인물 · 앞 소품) · 등불 하나(+ 약한 반대쪽 테빛) · 큰 덩어리마다 밝은 면과 그늘 면 ·
// 눈 · 입 · 눈물 · 주름만 손으로 찍는다. 불빛(pixelfx 방법): 흰 심은 가장 뜨거운 곳 몇 칸만, 바깥은 어두운 단계로 끊고, 번진 테는 그리지 않는다.
const A = require('./art320');
const { W, H, P, matOf, bump, stamp, line, hsh, render, soften, eye, tearRun, rockWall, panel, CH } = A;
const B = require('./busts');
const rot = (C, a) => p => { const c = Math.cos(a), s = Math.sin(a); return [C[0] + p[0] * c - p[1] * s, C[1] + p[0] * s + p[1] * c]; };

// ================================================================ 페이(4장 「형, 나도 데려가.」) — 처음부터 다시(ART 3차 9)
// 계획(pixelcore): 겹 셋 = 뒤 바위 · 오른쪽 울란의 다리(세로 기둥) · 페이. 페이는 열여섯 · 둥근 얼굴을 3/4로 돌려 오른쪽 위(울란)를 올려다본다.
// 빛: 왼쪽 아래 횃불 하나(따뜻) + 오른쪽 위 찬 테빛(약하게). 큰 덩어리(머리 · 뭉치 머리칼 · 소매 · 손)마다 둥근 꼴을 줘 빛 쪽과 그늘 쪽이 생긴다.
// 손으로 찍는 것: 눈(제 크기 · 짙은 갈색 홍채 · 젖은 빛 두 점) · 안쪽이 올라간 눈썹 · 떨리는 입 · 눈물 · 소매 주름 · 움켜쥔 바지 주름.
// grab = 입술을 깨물고 떤다 · sob = 입이 벌어지고 어깨가 들썩, 눈물이 더 길다.
function feiGrab(f) {
  const HANDS = [[212, 100], [210, 143]], a = -0.2 - f * 0.03, C = [124, 82 - f * 2], M = rot(C, a), SK = 'skin', CL = 'apron';
  const leaf = (b, t, w, bend) => { const dx = t[0] - b[0], dy = t[1] - b[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, q = (s, k) => [b[0] + dx * s + nx * k, b[1] + dy * s + ny * k];
    bend = bend || 0; return [q(0, w / 2), q(0.35, w * 0.55 + bend), q(0.7, w * 0.32 + bend * 1.2), t, q(0.72, -w * 0.3 + bend * 1.2), q(0.35, -w * 0.5 + bend), q(0, -w / 2)]; };
  // 머리칼 뭉치: [뿌리, 끝, 폭, 휨] (머리 자리 좌표 · 위가 -)
  const CLUMP = [
    [[-6, -36], [-31, -24], 12, 2], [[2, -38], [-10, -50], 10, -2], [[8, -37], [22, -47], 10, 2], [[14, -32], [32, -26], 10, 2], [[-14, -30], [-36, -6], 11, 2],
    [[-22, -18], [-34, 4], 9, 1], [[20, -22], [31, -6], 8, -1],
    [[-12, -34], [-24, -13], 10, 1], [[-2, -35], [-7, -14], 10, -1], [[6, -34], [8, -15], 9, 1], [[14, -30], [21, -14], 8, 1]];
  let Hd;
  const g = render({ L: [-0.5, 0.35, 0.62], amb: -0.26, lamps: [{ x: -24, y: 214, r: 420, s: 2.0, p: 1.05 }, { x: 330, y: -16, r: 250, s: 0.6, p: 1.4 }], wallK: 0.32,
    wall: cv => rockWall(cv, 57),
    fig: cv => {
      // 울란의 다리(바지 · 장화)
      cv.cap([290, -12], [298, 214], 20, 18, 'pants', { amb: -0.05, k: 1.3 }); // 뒤 다리(그늘)
      cv.cap([228, -12], [222, 140], 23, 20, 'pants', { amb: 0.14, k: 1.35 });
      cv.poly([[194, 128], [250, 124], [262, 182], [186, 182]], 'boot', { form: 'bevel', bevel: 4, amb: 0.2 });
      // 페이: 몸통(들썩) · 목 · 깃
      cv.poly([[-4, 182], [6, 152 - f * 3], [52, 134 - f * 3], [96, 126 - f * 3], [136, 128 - f * 2], [166, 140 - f * 2], [182, 182]], CL, { form: 'bevel', bevel: 12, amb: -0.12, k: 1.3 });
      cv.cap([122, 104], [126, 130], 12, 13, SK, { amb: -0.05, k: 1.5, dim: 1 });
      cv.ell([124, 134 - f * 2], 30, 10, 'coatD', { amb: 0.3, k: 1.3 }); // 목도리
      // 머리(3/4 · 젖혔다)
      cv.xf = M; cv.xa = a;
      Hd = [cv.ell([0, -6], 30, 33, SK, { amb: 0.44, k: 1.15 }),
        cv.poly([[-27, 0], [-25, 16], [-17, 29], [-4, 37], [8, 36], [19, 28], [26, 14], [29, -2]], SK, { form: 'round', amb: 0.44, k: 1.15, noLine: 1 }),
        cv.poly([[8, -2], [14, 12], [12, 16], [5, 16]], SK, { form: 'bevel', bevel: 3, amb: 0.3, k: 1.3, noLine: 1 })];
      cv.ell([-28, 6], 4.5, 8.5, SK, { amb: 0.12, k: 1.35 });
      B.paintHair(cv, Hd.slice(0, 1), (x, y) => { const c = Math.cos(-a), s = Math.sin(-a), u = (x - C[0]) * c - (y - C[1]) * s, v = (x - C[0]) * s + (y - C[1]) * c; return v < -22 || (u < -22 && v < 0); }, 'hairF', 0);
      for (const [b, t, w, bd] of CLUMP) cv.poly(leaf(b, t, w, bd), 'hairF', { form: 'round', amb: 0.3, k: 1.4 });
      cv.xf = null; cv.xa = 0;
      // 두 팔: 먼 팔(위 손) · 가까운 팔(아래 손) — 소매는 두툼하게, 손목에서 좁아진다
      cv.cap([156, 128 - f * 2], [180, 112], 13, 11, CL, { amb: 0.22, k: 1.35 }); cv.cap([180, 112], [202, 102], 11, 9, CL, { amb: 0.24, k: 1.35 });
      cv.cap([148, 160 - f * 3], [174, 154], 15, 13, CL, { amb: 0.22, k: 1.35 }); cv.cap([174, 154], [200, 146], 13, 10, CL, { amb: 0.24, k: 1.35 });
      // 손: 손등 · 엄지 · 바지를 감아 쥔 네 손가락(끝은 다리 안쪽으로 말린다)
      for (const [hx, hy] of HANDS) {
        cv.ell([hx - 1, hy], 9.5, 8.5, SK, { amb: 0.3, k: 1.3 });
        cv.cap([hx - 6, hy + 5], [hx + 4, hy + 11], 3.6, 3.1, SK, { amb: 0.3 });
        for (let i = 0; i < 4; i++) { const y = hy - 7.5 + i * 4.6; cv.cap([hx + 4, y], [hx + 15, y + 1], 3.1, 2.8, SK, { amb: 0.32 }); cv.cap([hx + 15, y + 1], [hx + 16, y + 4.5], 2.7, 2.3, SK, { amb: 0.24 }); }
      }
    } });
  soften(g, [SK, CL, 'pants', 'hairF']);
  const m = p => M(p).map(Math.round);
  // 머리칼 결: 뭉치마다 뿌리에서 끝으로 가는 어두운 가닥 두 줄 · 빛 쪽 한 줄
  CLUMP.forEach(([b, t, w], i) => { for (const [o, d] of [[-0.22, -1], [0.18, -1], [-0.05, 1]]) { const dx = t[0] - b[0], dy = t[1] - b[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    line(g, m([b[0] + nx * w * o, b[1] + ny * w * o]), m([b[0] + dx * 0.8 + nx * w * o * 0.4, b[1] + dy * 0.8 + ny * w * o * 0.4]), (x, y, s) => { if (s > 0.15 && hsh(x, y, 70 + i) > 0.3) bump(g, x, y, d, ['hairF']); }); } });
  // 눈썹: 안쪽 끝이 올라간 슬픈 눈썹 · 미간의 근심 주름
  for (const [p0, p1] of [[[-23, -12], [-5, -18]], [[9, -19], [24, -13]]]) line(g, m(p0), m(p1), (x, y, t) => { for (let k = 0; k < 2 + (t > 0.25 && t < 0.85 ? 1 : 0); k++) P(g, x, y + k, 'hairF', k ? 0 : 1); });
  for (const [u, v] of [[-3, -22], [-1, -23], [1, -23], [3, -22], [0, -26], [2, -26]]) { const q = m([u, v]); bump(g, q[0], q[1], -1, [SK]); }
  // 코: 콧등 빛 · 콧방울 그늘 · 콧구멍
  for (let v = -6; v < 10; v++) { const q = m([7, v]); bump(g, q[0], q[1], 1, [SK]); }
  { const q = m([6, 16]); stamp(g, q[0] - 1, q[1], ['kk', ' S'], { k: [SK, 0], S: [SK, 1] }); const r = m([12, 15]); P(g, r[0], r[1], SK, 1); }
  // 눈: 제 크기 · 짙은 갈색 홍채 · 위를 올려다본다 · 아래 눈꺼풀이 젖었다
  const EYE = { ang: a, iris: 'eyeY', wet: 1, sk: SK, tear: 1, scl: ['ashc', 2] };
  eye(g, ...m([-11, -3]), Object.assign({ w: 15, h: 8, ir: 3.6, look: [0.35, -0.7] }, EYE));
  eye(g, ...m([17, -4]), Object.assign({ w: 12, h: 7, ir: 3.2, look: [0.4, -0.7] }, EYE));
  for (const [u, v] of [[-12, -1], [15, -2]]) { const q = m([u, v]); P(g, q[0], q[1] + 1, 'tblue', 3); } // 젖은 빛(아래 두 번째 점)
  // 볼: 울어서 붉어진 뺨 · 왼뺨의 그을음
  for (let i = 0; i < 40; i++) { const u = -22 + (i % 8) * 1.5, v = 6 + (i / 8 | 0) * 1.6, q = m([u, v]); if ((q[0] + q[1]) & 1) P(g, q[0], q[1], 'coat', 4); }
  for (let i = 0; i < 24; i++) { const q = m([-21 + (i % 6) * 2, 14 + (i / 6 | 0) * 2]); if (hsh(i, 3, 61) > 0.45) bump(g, q[0], q[1], -1, [SK]); }
  // 눈물: 눈 밑에서 뺨을 타고(세상 아래로) · sob 때 더 길다
  { const e0 = m([-12, 3]), e1 = m([16, 2]); tearRun(g, [e0, [e0[0] - 1, e0[1] + 9], [e0[0] - 2, e0[1] + 17 + f * 9]]); tearRun(g, [e1, [e1[0] + 1, e1[1] + 10], [e1[0] + 1, e1[1] + 18 + f * 7]]); }
  // 입: grab = 꾹 다문 채 떨리는 입술(가운데가 올라가고 끝이 처진다) · sob = 벌어져 우는 입
  { const q = m([5, 27]);
    if (f) stamp(g, q[0] - 7, q[1] - 4, ['   kkkkkkk   ', ' kkttttttttk  ', 'kkkkkkkkkkkkk ', 'k kkkRRRkkk k ', '   kkkkkkk   ', '   sssssss    '], { k: ['k', 0], t: ['str', 0], R: ['redeye', 0], s: [SK, 4] });
    else stamp(g, q[0] - 7, q[1] - 2, ['    kkkkk     ', 'k kkk   kkk k ', ' k         k  ', '   SSSSSSS    ', '    sssss     '], { k: ['k', 0], S: [SK, 4], s: [SK, 1] }); }
  // 턱 끝의 떨림(살 주름 두 점)
  { const q = m([6, 33]); bump(g, q[0], q[1], -1, [SK]); bump(g, q[0] + 3, q[1], -1, [SK]); }
  // 소매 주름: 팔을 따라 V자로 접힌 줄(어두운 줄 + 위쪽 밝은 줄)
  for (const [x, y, h] of [[170, 120, 6], [186, 108, 5], [164, 154, 7], [182, 150, 6]]) for (let k = -h; k <= h; k++) { const xx = Math.round(x + k * k * 0.07 + k * 0.25), yy = Math.round(y + k); bump(g, xx, yy, -1, [CL]); if (k > -h + 1 && k < h - 1) bump(g, xx - 1, yy, 1, [CL]); }
  for (const [hx, hy] of HANDS) for (let k = -6; k <= 6; k++) bump(g, hx - 11 + (k & 1), hy + k, -1, [CL]); // 소맷부리
  // 손: 손가락 사이 그늘 · 손톱 끝 · 손등 마디
  for (const [hx, hy] of HANDS) {
    for (let i = 0; i < 3; i++) for (let x = hx + 5; x < hx + 16; x++) bump(g, x, Math.round(hy - 7.5 + i * 4.6 + 2.5), -1, [SK]);
    for (let i = 0; i < 4; i++) { const y = Math.round(hy - 7.5 + i * 4.6); bump(g, hx + 4, y, -1, [SK]); bump(g, hx + 16, y + 3, 1, [SK]); }
    // 쥔 바지가 손가락 쪽으로 끌려 들어간 주름
    for (const [dy, L] of [[-9, 10], [-4, 14], [7, 12], [11, 9]]) line(g, [hx + 18, hy + dy * 0.4], [hx + 18 + L, hy + dy], (x, y) => { bump(g, x, y, -1, ['pants']); bump(g, x, y - 1, 1, ['pants']); });
  }
  for (const [x0, y0, x1, y1] of [[44, 156, 58, 182], [88, 146, 92, 172], [146, 150, 154, 176]]) line(g, [x0, y0], [x1, y1], (x, y, t) => { if (t < 0.85 || ((x + y) & 1)) bump(g, x, y, -1, [CL]); }); // 옷 주름
  // 들썩이는 어깨(sob): 어깨 끝의 밝은 선
  if (f) for (let x = 40; x < 96; x += 2) bump(g, x, 129 - Math.round((x - 40) * 0.17), 1, [CL]);
  return g;
}

// ================================================================ 화혼제(종장 · 액자 · 크레디트): 거의 녹아 일그러진 대검이 식은 숯 위에 누워 있다
// 한눈에 「검」으로 읽히게: 왼쪽 자루(감은 가죽 · 둥근 끝) · 휜 코등이 · 판을 가로지르는 긴 날(가운데 능선). 녹은 자리: 물결진 날 · 이 빠진 자리 둘 ·
// 아래로 흘러 굳은 방울 · 처져 녹아 붙은 끝 덩이. 숯: 검은 덩이들 사이 붉은 틈(장마다 숨 쉰다) · 위로 오르는 가는 김 한 줄. 빛: 숯 틈(아래 · 붉게) + 위의 찬 테빛.
function hwahon(f) {
  const wave = x => Math.sin(x * 0.07) * 2.2 + Math.sin(x * 0.19 + 1) * 1.0;
  const Y0 = 98; // 날 가운데 줄
  const g = render({ L: [-0.2, -0.6, 0.6], amb: -0.34, lamps: [{ x: 170, y: 175, r: 220, s: 1.3, p: 1.2 }, { x: 160, y: -60, r: 260, s: 0.9, p: 1.2 }], wallK: 0.3,
    wall: cv => { rockWall(cv, 23, 22, 16); },
    fig: cv => {
      // 숯 바닥: 덩이 여럿(크기 · 자리 다르게)
      for (let i = 0; i < 46; i++) { const x = -10 + i * 7.6 + hsh(i, 1, 5) * 6, y = 132 + hsh(i, 2, 5) * 30 + (i % 3) * 4, r = 6 + hsh(i, 3, 5) * 8;
        cv.ell([x, y], r * 1.3, r, 'iron', { amb: -0.05, k: 1.7, ang: hsh(i, 4, 5) - 0.5 }); }
      cv.poly([[-4, 160], [324, 156], [324, 182], [-4, 182]], 'iron', { form: 'round', amb: -0.25, k: 2.2, noLine: 1, tilt: [0, -0.5] });
      // 자루 · 끝 · 코등이(휘었다)
      cv.ell([22, Y0 + 2], 8, 8, 'iron', { amb: 0.3, k: 1.3 });
      cv.cap([28, Y0 + 1.5], [68, Y0], 6.4, 6.4, 'grip', { amb: 0.25, pat: c => ((Math.round(c.lx * 0.6 + c.ly)) & 3) < 2 ? 1 : -1 });
      cv.poly([[70, Y0 - 26], [78, Y0 - 24], [80, Y0 + 2], [77, Y0 + 30], [70, Y0 + 27], [72, Y0 + 2]], 'iron', { form: 'bevel', bevel: 2.6, amb: 0.3 });
      // 날: 위 · 아래 가장자리가 물결 · 끝은 처져 숯에 녹아 붙은 덩이
      const top = [], bot = [];
      for (let x = 78; x <= 288; x += 3) { const t = (x - 78) / 210, sag = Math.max(0, t - 0.7) * 60, wd = 13 - t * 3 - Math.max(0, t - 0.82) * 20;
        top.push([x, Y0 - wd + wave(x) + sag]); bot.push([x, Y0 + wd + wave(x + 9) * 0.8 + sag]); }
      cv.poly(top.concat(bot.reverse()), 'steel', { form: 'ridge', axis: [[78, Y0], [288, Y0 + 12]], amb: 0.02, k: 1.5 });
      cv.ell([292, Y0 + 30], 13, 9, 'steel', { amb: -0.05, k: 1.6, ang: 0.3 }); // 끝 덩이
      // 흘러 굳은 방울(날 아래로)
      for (const [x, l] of [[118, 5], [176, 4], [214, 8], [246, 6]]) { const y = Y0 + 11 + wave(x + 9) * 0.8 + Math.max(0, (x - 78) / 210 - 0.7) * 60; cv.cap([x, y - 3], [x + 0.5, y + l], 3.4, 3.6, 'steel', { amb: 0.05, k: 1.5 }); }
    } });
  soften(g, ['steel', 'rock', 'iron']);
  // 이 빠진 자리 둘(위 가장자리 V자 홈) · 패인 자리 · 그을음
  for (const [cx0, d] of [[140, 7], [228, 6]]) for (let y = 0; y < d; y++) for (let x = -d + y; x <= d - y; x++) { const yy = Math.round(Y0 - 13 + wave(cx0) + y - 1); P(g, cx0 + x, yy, y === d - 1 ? 'k' : 'rock', 1); if (Math.abs(x) === d - y) P(g, cx0 + x, yy + 1, 'k', 0); }
  for (let i = 0; i < 60; i++) { const x = 90 + hsh(i, 1, 71) * 190, y = Y0 - 8 + hsh(i, 2, 71) * 16; const r = matOf(g, x, y); if (r && r[0] === 'steel') { bump(g, x, y, -2); bump(g, x + 1, y, -1); } }
  // 능선 빛(날 가운데 한 줄 · 물결을 따라)
  for (let x = 82; x < 262; x++) { const y = Math.round(Y0 + wave(x) * 0.9 + Math.max(0, (x - 78) / 210 - 0.7) * 60 - 1); const r = matOf(g, x, y); if (r && r[0] === 'steel' && (x % 23) > 3) P(g, x, y, 'steel', 4); }
  // 숯 틈의 붉은 불빛(장마다 다른 틈이 달아오른다) — 덩이 사이 어두운 칸에만
  // 숯 덩이 사이의 갈라진 틈: 가는 금을 따라 붉게(장마다 달아오르는 틈이 바뀐다)
  for (let i = 0; i < 40; i++) { const x0 = 6 + hsh(i, 1, 91) * 308, y0 = 140 + hsh(i, 2, 91) * 34, an = hsh(i, 5, 91) * 3, L = 4 + hsh(i, 6, 91) * 8;
    const on = (hsh(i, 3 + f, 92) + hsh(i, 9, 92)) / 2; if (on < 0.35) continue; const v = on > 0.7 ? 3 : on > 0.5 ? 2 : 1;
    line(g, [x0, y0], [x0 + Math.cos(an) * L, y0 + Math.sin(an) * L * 0.5], (x, y, t) => { const r = matOf(g, x, y); if (!r || r[0] !== 'iron') return; const vv = Math.max(0, v - (t < 0.2 || t > 0.8 ? 1 : 0)); P(g, x, y, 'ember', vv); if (vv >= 2) P(g, x, y + 1, 'ember', vv - 2); }); }
  // 가는 김(끝 덩이 위로 한 줄 · 장마다 휘는 곳이 오른다)
  for (let i = 0; i < 26; i++) { const y = Y0 + 16 - i * 3, x = 292 + Math.sin(i * 0.5 - f * 1.4) * 4; if (i % 4 !== (f % 4)) { P(g, x, y, 'ashc', i < 10 ? 1 : 0); if (i < 12) P(g, x + 1, y, 'ashc', 0); } }
  return g;
}

// ================================================================ 노인(3장 · 사제 두건 · 이마에 붉은 눈이 그려져 있다)
// rise = 엎드렸다 고개를 든다 · talk = 턱을 들고 비웃는다 · pray = 오른쪽 위 균열을 향해 두 팔을 벌린다(넓은 소매가 늘어지고 앙상한 손가락이 펴진다)
// fall = 기도가 끊기고 옆으로 쓰러진다(눈을 감고). 빛: 오른쪽 위 균열의 보랏빛 + 아래 횃불.
function noin(mode) {
  const a = { rise: 0.12, talk: -0.14, pray: 0, fall: 1.15 }[mode], C = mode === 'fall' ? [150, 120] : mode === 'pray' ? [160, 92] : [160, 96];
  const k = mode === 'pray' ? 0.86 : 1, M = p => { const c = Math.cos(a), s = Math.sin(a); return [C[0] + (p[0] * c - p[1] * s) * k, C[1] + (p[0] * s + p[1] * c) * k]; };
  const T = (cv, fn) => { cv.xf = M; cv.xa = a; fn(); cv.xf = null; cv.xa = 0; };
  const g = render({ L: [0.35, -0.25, 0.5], amb: -0.34, lamps: [{ x: 320, y: -10, r: 300, s: 1.5, p: 1.2 }, { x: 80, y: 200, r: 220, s: 0.9, p: 1.4 }], wallK: 0.3,
    wall: cv => rockWall(cv, 13),
    fig: cv => T(cv, () => {
      if (mode === 'pray') for (const s of [-1, 1]) { // 두 팔: 넓게 늘어진 소매 · 손목 · 펼친 손
        cv.poly([[s * 30, 40], [s * 52, 0], [s * 70, -38], [s * 86, -46], [s * 92, -36], [s * 80, -6], [s * 62, 34], [s * 46, 62]], 'robe', { form: 'round', amb: 0.3, k: 1.35 });
        cv.cap([s * 86, -42], [s * 96, -66], 3.4, 2.8, 'pale', { amb: 0.4 });
        cv.ell([s * 98, -72], 5, 6.4, 'pale', { amb: 0.4, ang: s * 0.3 });
        for (let i = 0; i < 4; i++) cv.cap([s * (96 + i * 2.2), -76], [s * (96 + i * 4.4), -90 + i * 1.6], 1.4, 1.0, 'pale', { amb: 0.45 });
        cv.cap([s * 93, -70], [s * 86, -80], 1.6, 1.2, 'pale', { amb: 0.45 }); }
      // 몸 · 두건(뒤로 길게) · 얼굴(오른쪽을 본다)
      cv.poly([[-70, 92], [-60, 48], [-36, 30], [-6, 26], [24, 30], [46, 44], [56, 92]], 'robe', { form: 'round', amb: 0.26, k: 1.35, tilt: [-0.1, 0.1] });
      cv.ell([-6, -10], 38, 42, 'robe', { amb: 0.24, k: 1.4 });
      const Hd = [cv.ell([6, -6], 20, 24, 'pale', { amb: 0.38, k: 1.25 }),
        cv.poly([[-10, -6], [-9, 10], [-2, 24], [10, 30], [20, 26], [25, 14], [26, -2], [22, -14]], 'pale', { form: 'round', amb: 0.36, k: 1.25, noLine: 1 }),
        cv.poly([[22, -10], [33, 8], [31, 11], [24, 11]], 'pale', { form: 'bevel', bevel: 2.6, amb: 0.4, k: 1.25, noLine: 1 })];
      void Hd;
      cv.poly([[-36, -26], [-24, -44], [-2, -50], [22, -44], [36, -28], [35, -20], [22, -24], [12, -22], [2, -14], [-4, 6], [-8, 30], [-20, 40], [-36, 26]], 'robe', { form: 'round', amb: 0.32, k: 1.3, tilt: [0.1, -0.1] });
    }) });
  soften(g, ['robe', 'pale']);
  const m = p => M(p).map(Math.round);
  // 두건 이마의 그린 붉은 눈(붓자국 · 테 두 겹)
  { const e = m([12, -30]); stamp(g, e[0] - 8, e[1] - 3, ['  rrrrrrrrr  ', ' rRRRRRRRRRr ', 'rRRRkkkkRRRRr', 'rRRkkkkkkRRRr', ' rRRRRRRRRRr ', '  rrrrrrrrr  '], { r: ['redeye', 0], R: ['redeye', 2], k: ['k', 0] }); }
  // 눈 · 주름 · 입
  const e = m([14, -6]);
  if (mode === 'fall') stamp(g, e[0] - 4, e[1], ['kkkkkkk', ' sssss '], { k: ['k', 0], s: ['pale', 1] });
  else eye(g, e[0], e[1], { w: 11, h: 5, ang: a, look: mode === 'talk' ? [0.6, -0.3] : mode === 'pray' ? [0.7, -0.9] : [0.7, -0.6], iris: 'redeye', sk: 'pale', dull: mode !== 'talk' });
  for (const [u, v] of [[6, -1], [7, 1], [5, 3], [2, 6], [8, 12], [9, 14], [10, 16]]) { const q = m([u, v]); bump(g, q[0], q[1], -1, ['pale']); } // 눈가 · 볼 주름
  const mo = m([20, 19]);
  if (mode === 'talk') stamp(g, mo[0] - 6, mo[1] - 2, ['k      kkk', ' kkkkkkRRk', '  kRRRRRk ', '   kkkkk  '], { k: ['k', 0], R: ['redeye', 0] });
  else if (mode === 'pray') stamp(g, mo[0] - 4, mo[1] - 2, [' kkkk ', 'kkRRkk', 'kRRRRk', ' kkkk '], { k: ['k', 0], R: ['redeye', 0] });
  else stamp(g, mo[0] - 4, mo[1], ['kkkkkkk'], { k: ['k', 0] });
  // 목에 감은 염주(작은 흰 알)
  for (let i = 0; i < 9; i++) { const q = m([-8 + i * 3, 34 + Math.abs(i - 4) * 0.8]); P(g, q[0], q[1], 'pale', 4); P(g, q[0] + 1, q[1], 'pale', 2); }
  // 균열(오른쪽 위 · pray · fall)
  if (mode === 'pray' || mode === 'fall') { // 균열: 꺾인 찢긴 틈(검은 속 · 보랏빛 테 · 가끔 흰 점) — 위에서 판 밖으로
    const mid = y => 292 + Math.sin(y * 0.09) * 7 + Math.sin(y * 0.23 + 1) * 3, wd = y => Math.max(0.6, 5 - Math.abs(y - 40) * 0.07);
    for (let y = 0; y < 96; y++) { const c = mid(y), w = wd(y); for (let x = Math.floor(c - w - 2); x <= c + w + 2; x++) { const d = Math.abs(x + 0.5 - c);
      if (d <= w * 0.55) P(g, x, y, (hsh(x, y >> 2, 5) > 0.93) ? 'rift' : 'k', 4); else if (d <= w) P(g, x, y, 'rift', d < w * 0.8 ? 3 : 2); else if (d <= w + 1.5 && ((x + y) & 1)) P(g, x, y, 'rift', 1); } }
    for (const [y0, dx] of [[22, -1], [50, 1], [70, -1]]) line(g, [mid(y0), y0], [mid(y0) + dx * 14, y0 + 8], (x, y) => P(g, x, y, 'rift', 2)); }
  return g;
}

// ================================================================ 이벨의 눈물(6장 끝 「이벨의 눈물이…」 · 「뜨거웠다.」)
// 아래 왼쪽: 이벨 무릎을 베고 누운 울란의 얼굴(옆으로 누운 머리 · 눈을 감았다) · 위 오른쪽: 내려다보는 이벨(머리칼이 늘어진다)
// 맨 위: 굴 천장의 틈 너머 북극성 한 점. lap = 그대로 · drop = 이벨 눈에서 떨어진 눈물 한 방울이 울란 뺨 위에 · warm = 뺨의 그 자리만 아주 작게 따뜻하다.
function tear(mode) {
  // 둘 다 옆얼굴(윤곽이 가장 잘 읽힌다): 울란은 하늘을 보고 누웠다(정수리 왼쪽 · 코가 위) · 이벨은 오른쪽 위에서 고개를 숙여 왼쪽 아래를 본다.
  const ia = -0.62, IC = [204, 70], IM = rot(IC, ia);
  const g = render({ L: [0.25, -0.55, 0.6], amb: -0.36, lamps: [{ x: 230, y: -20, r: 300, s: 1.3, p: 1.2 }, { x: 120, y: 60, r: 120, s: 0.35, p: 1.5 }], wallK: 0.3,
    wall: cv => rockWall(cv, 33),
    fig: cv => {
      // 이벨: 몸통(오른쪽 · 숙였다) · 무릎(아래 가로)
      cv.poly([[188, 108], [204, 96], [240, 88], [292, 96], [324, 120], [324, 182], [214, 182]], 'dress', { form: 'round', amb: 0.24, k: 1.35, tilt: [0.1, -0.1] });
      cv.poly([[14, 182], [40, 156], [140, 150], [236, 156], [286, 182]], 'dress', { form: 'round', amb: 0.12, k: 1.5, tilt: [0, -0.3] });
      // 울란: 몸(망토 · 머리에서 오른쪽으로) · 머리(옆얼굴 · 하늘을 본다)
      cv.poly([[150, 182], [152, 146], [196, 138], [262, 144], [324, 156], [324, 182]], 'cloak', { form: 'round', amb: 0.2, k: 1.4 });
      cv.cap([150, 140], [176, 146], 11, 12, 'skin', { amb: 0.0, k: 1.6, dim: 1 }); // 목
      const U = [cv.ell([94, 132], 28, 21, 'skin', { amb: 0.32, k: 1.3 }),
        cv.poly([[100, 118], [112, 113], [124, 112], [128, 115], [131, 115], [135, 112], [142, 103], [145, 105], [147, 111], [150, 114], [151, 117], [153, 118], [154, 121], [160, 122], [162, 127], [158, 136], [150, 146], [104, 154]], 'skin', { form: 'round', amb: 0.34, k: 1.3, tilt: [0, -0.2] })];
      cv.ell([98, 132], 5.5, 7, 'skin', { amb: 0.12, k: 1.4 }); // 귀
      B.paintHair(cv, U.slice(0, 1), (x, y) => x < 106 || (x < 114 && y < 120), 'hairU', 0);
      // 이벨 머리(돌려 놓는다 · 왼쪽을 보는 옆얼굴)
      cv.xf = IM; cv.xa = ia;
      cv.cap([18, 0], [24, 18], 7.5, 6, 'hairI', { amb: 0.24 }); cv.cap([24, 18], [22, 32], 6, 3, 'hairI', { amb: 0.24 }); // 꽁지머리
      cv.cap([4, 18], [10, 40], 8, 10, 'skin', { amb: 0.15, k: 1.45 }); // 목
      const I = [cv.ell([6, -2], 19, 21, 'skin', { amb: 0.34, k: 1.28 }),
        cv.poly([[-2, -18], [-10, -15], [-13, -8], [-12, -3], [-14, 0], [-20, 7], [-19, 9], [-15, 10], [-16, 13], [-14, 15], [-15, 17], [-12, 21], [-4, 24], [6, 24], [10, 10]], 'skin', { form: 'round', amb: 0.36, k: 1.28 })];
      B.paintHair(cv, I.slice(0, 1), (x, y) => { const c = Math.cos(-ia), sn = Math.sin(-ia), u = (x - IC[0]) * c - (y - IC[1]) * sn, v = (x - IC[0]) * sn + (y - IC[1]) * c; return u > 5 || v < -15 + Math.max(0, u + 4) * 0.4; }, 'hairI', 0);
      cv.xf = null; cv.xa = 0;
      // 이벨의 손: 울란의 가슴 위(망토를 쥐었다)
      cv.cap([256, 118], [218, 146], 7, 6, 'dress', { amb: 0.24 }); cv.ell([212, 148], 7.4, 5.6, 'skin', { amb: 0.32, ang: 0.3 });
    } });
  soften(g, ['skin', 'dress', 'cloak']);
  const im = p => IM(p).map(Math.round);
  // 이벨의 늘어진 앞머리: 이마에서 세상 아래로 떨어지는 가닥
  for (const [u, v, l] of [[-8, -16, 16], [-3, -18, 20], [2, -19, 14]]) { const p0 = im([u, v]); line(g, p0, [p0[0] - 3, p0[1] + l], (x, y, t) => { P(g, x, y, 'hairI', t < 0.3 ? 2 : 1); P(g, x + 1, y, 'hairI', 0); }); }
  // 울란: 감은 눈(눈꺼풀 선 · 속눈썹) · 눈썹 · 흉터 · 수염 · 다문 입
  stamp(g, 122, 113, ['  kkkk ', ' k    k', 'k k k  '], { k: ['k', 0] });
  for (let x = 116; x < 128; x++) P(g, x, 109 + (x > 124 ? 1 : 0), 'hairU', 0);
  line(g, [126, 104], [130, 124], (x, y, t) => { if (t < 0.3 || t > 0.5) P(g, x, y, 'scar', 0); });
  for (let x = 146; x < 158; x++) for (let y = 114; y < 140; y++) { const r = matOf(g, x, y); if (r && r[0] === 'skin' && hsh(x >> 1, y, 3) > 0.62 && y > 119 + (154 - x) * 0.3) P(g, x, y, 'skin', Math.max(0, r[1] - 1)); }
  line(g, [148, 116], [152, 118], (x, y) => P(g, x, y, 'k', 0));
  // 이벨: 젖은 눈(아래를 본다) · 눈썹 · 입
  const ie = im([-10, -3]);
  stamp(g, ie[0] - 3, ie[1] - 2, [' kkkk', 'kwiik', ' TTT '], { k: ['k', 0], w: ['white', 0], i: ['hairI', 1], T: ['tblue', 3] });
  { const b0 = im([-12, -9]), b1 = im([-4, -11]); line(g, b0, b1, (x, y) => { P(g, x, y, 'hairI', 0); P(g, x, y + 1, 'hairI', 0); }); }
  { const q = im([-13, 14]); stamp(g, q[0] - 1, q[1], ['kk'], { k: ['k', 0] }); }
  // 눈물: 맺힘(lap) · 떨어짐(drop: 눈에서 뺨까지 점선 · 뺨 위 방울) · 따뜻함(warm: 닿은 자리만 아주 작게)
  const cheek = [136, 121];
  if (mode === 'lap') stamp(g, ie[0] - 1, ie[1] + 2, [' a ', 'aba', ' a '], { a: ['tblue', 2], b: ['tblue', 4] });
  else {
    if (mode === 'drop') for (let i = 0; i < 9; i++) { const t = 0.15 + i * 0.09, x = ie[0] + (cheek[0] - ie[0]) * t, y = ie[1] + (cheek[1] - ie[1]) * t; if (i % 2 === 0) P(g, x, y, 'tblue', i > 5 ? 3 : 2); }
    stamp(g, cheek[0] - 2, cheek[1] - 3, ['  a  ', ' aba ', 'abcba', ' aba '], { a: ['tblue', 2], b: ['tblue', 3], c: ['tblue', 4] });
    if (mode === 'warm') for (const [dx, dy, m, v] of [[0, 2, 'fire', 6], [-1, 2, 'ember', 3], [1, 2, 'ember', 3], [0, 3, 'ember', 2], [-2, 2, 'ember', 1], [2, 2, 'ember', 1]]) P(g, cheek[0] + dx, cheek[1] + dy, m, v);
  }
  // 천장 틈과 북극성
  { const pts = [[96, -2], [104, 6], [100, 12], [110, 18], [120, 14], [128, 20], [136, 12], [130, 4], [138, -2]];
    for (let y = 0; y < 22; y++) for (let x = 90; x < 142; x++) { let ins = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const p = pts[i], q = pts[j]; if ((p[1] > y) !== (q[1] > y) && x < (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) + p[0]) ins = !ins; } if (ins) P(g, x, y, y < 8 ? 'tblue' : 'rift', y < 8 ? 0 : 1); }
    const sx = 117, sy = 9; P(g, sx, sy, 'white', 0); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P(g, sx + dx, sy + dy, 'tblue', 4); for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) P(g, sx + dx, sy + dy, 'tblue', 2); }
  return g;
}

module.exports = { build() {
  const S = {};
  S.cu_fei_grab = panel([0, 1].map(feiGrab), ['grab', 'sob'], 3);
  S.cu_hwahon = panel([0, 1, 2].map(hwahon), ['a', 'b', 'c'], 2); S.cu_hwahon.loop = 1;
  const N = ['rise', 'talk', 'pray', 'fall']; S.cu_noin = panel(N.map(noin), N, 2);
  const T = ['lap', 'drop', 'warm']; S.cu_tear = panel(T.map(tear), T, 2);
  return S;
} };
