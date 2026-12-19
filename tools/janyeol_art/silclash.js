'use strict';
// K9 「화혼제 대 절망」(cu_clash) — 960×540 · 실루엣 + 테빛(sil.js).
//   node tools/janyeol_art/silclash.js 출력폴더 [장,장]
//
// 축: 균열은 언제나 화면 오른쪽, 울란은 왼쪽에서 오른쪽 위로 민다(오르는 대각선 = 버팀). 옆에서 조금 낮게 본 MS.
// 승패는 그림의 기하로 읽힌다: ① 맞닿은 점의 가로 자리 ② 불빛 / 보라빛이 차지하는 넓이 ③ 울란 머리의 높이.
//   push(밀어붙임 · 「내 평생이다!」): 맞닿은 점이 오른쪽(0.62) · 균열이 4할로 움츠림 · 머리가 위 삼분점 · 고함 · 불이 화면의 6할.
//   hold(맞섬): 맞닿은 점이 가운데쯤 · 반반.
//   drag(끌려감): 맞닿은 점이 왼쪽(0.45) · 균열이 6할로 부풂 · 머리가 낮다 · 보라 빛이 몸 절반을 덮고 실 여섯이 팔과 날을 감는다.
//   recover(다시 밂): hold 자세에 실 하나가 끊겨 말려 튄다 · 불티가 터진다.
// 값: 울란과 균열의 입술 = 검은 덩어리 / 굴 = 어둠 / 균열 안쪽은 깊이 겹(가운데로 갈수록 밝아 흰 점) / 가장 밝은 것 = 맞닿은 자리의 흰 불꽃.
// 빛: 울란의 앞(오른쪽) 가장자리는 균열의 보라 테, 아래쪽 · 팔 밑은 날의 불(따뜻한 테). 얼굴 안은 어둠, 눈에 불빛 한 점 · 고함치는 이.
const { Sil, path, hsh, fbm, bay, review, savePng, panel, R2 } = require('./sil');
const RN = Object.keys(R2), RI = n => RN.indexOf(n);
const W = 960, H = 540;

// 자세 표(설계 칸 320×180 · MS: 허벅지 위). o = 가까운 어깨 자리 · ang = 몸의 기울기(+는 앞으로) · hand = 칼 쥔 손 · rift = 균열이 차지하는 가로 몫
//   맞닿은 점(칼끝) = 균열 입술의 왼쪽 끝. 칼은 손에서 그 점으로 향한다.
const POSE = {
  push:    { rift: 0.40, ty: 66, o: [62, 104], ang: 0.62, head: [0, 0],   hand: [112, 104],  yell: 1, thr: 2, fire: 1.0, lit: 0.62 },
  hold:    { rift: 0.50, ty: 80, o: [54, 112], ang: 0.5,  head: [0, 2],   hand: [100, 114], yell: 0, thr: 4, fire: 0.7, lit: 0.5 },
  drag:    { rift: 0.60, ty: 98, o: [40, 128], ang: 0.22, head: [-2, 6],  hand: [84, 126], yell: 0, thr: 6, fire: 0.4, lit: 0.38, lean: 1 },
  recover: { rift: 0.50, ty: 76, o: [56, 108], ang: 0.56, head: [0, 0],   hand: [102, 110], yell: 1, thr: 3, fire: 0.85, lit: 0.52, snap: 1 },
};

function clash(fn) {
  const P = POSE[fn], p = new Sil(W, H), S = p.S, t = fn === 'hold' ? 0.4 : fn === 'drag' ? 0.7 : fn === 'recover' ? 0.2 : 0;
  const XL = 320 * (1 - P.rift), ct = [XL + 3, P.ty];          // 균열 입술의 왼쪽 끝 = 맞닿은 점
  // ── 바탕: 굴의 어둠 · 울란 뒤에 불빛 판 하나 · 균열 쪽은 보라 판 하나(동심원 띠 없음) ──
  p.fill(['rock', 1]);
  const smoke = (x, y) => (fbm(x / 60 + t, y / 40, 5, 2) - 0.5) * 0.25;
  p.soft(P.o[0] - 10, P.o[1] - 30, 150, 'leath', 2 + Math.round(P.fire), { k0: 0.5, sx: 1.2, warp: smoke });
  p.soft(XL + 70, 90, 150 + P.rift * 100, 'rift', 2, { k0: 0.6, sy: 1.1 });
  const BGC = new Int16Array(p.c);

  // ── 균열: 옆으로 찢긴 「입」. 입꼬리 = 맞닿은 점(칼이 입꼬리를 문다).
  //    두꺼운 검은 입술(안쪽 끝만 보라로 달았다) · 입술을 따라 안쪽으로 뻗은 이빨 같은 조각들 · 위아래 입술 사이에 늘어진 실 · 안은 깊은 목구멍(평평한 어둠 두 겹) ──
  const span = 320 - ct[0], Hu = 120 + P.rift * 60, Hd = 50 + P.rift * 50;
  const topY = x => { const u = Math.max(0, (x - ct[0]) / span); return ct[1] - Hu * Math.pow(u, 0.62) * 0.7 + (fbm(x / 18, 1, 52, 2) - 0.5) * 6 + Math.sin(t * 6.28 + x / 25) * 0.6; };
  const botY = x => { const u = Math.max(0, (x - ct[0]) / span); return ct[1] + Hd * Math.pow(u, 0.7) * 0.8 + (fbm(x / 16, 3, 53, 2) - 0.5) * 4; };
  p.each((x, y, i, c) => { const X = x / S, Y = y / S; if (X < ct[0] - 2) return;
    const tY = topY(X), bY = botY(X), lu = 12 + (X - ct[0]) * 0.12, ld = 6 + (X - ct[0]) * 0.05;
    if (Y < tY - lu || Y > bY + ld) return;
    if (Y < tY) { const q = (tY - Y) / lu; return q < 0.08 ? ['rift', 5] : q < 0.18 ? ['rift', 3] : q > 0.85 ? ['rift', 2] : ['rift', 0]; }   // 위 입술(검은 살 · 안쪽 끝이 달았다 · 바깥 끝에 보라 테)
    if (Y > bY) { const q = (Y - bY) / ld; return q < 0.12 ? ['rift', 4] : q > 0.8 ? ['rift', 2] : ['rift', 0]; }                            // 아래 입술
    const m = (Y - tY) / Math.max(1, bY - tY), d = Math.abs(m - 0.5) * 2, u = (X - ct[0]) / span;
    const e = ((u - 0.78) / 0.5) ** 2 + (d / 0.62) ** 2 + (fbm(X / 14, Y / 10, 83, 2) - 0.5) * 0.4; return ['rift', e < 0.55 ? 0 : 1];                                                                                // 목구멍: 안쪽 깊은 곳이 가장 어둡다
  }, [ct[0] - 4, 0, 320, 180]);
  // 이빨: 입술에서 안쪽으로 뻗은 조각(밑동은 검고 끝이 보라로 빛난다) · 입꼬리 쪽은 작고 안쪽은 크다
  for (let i = 0; i < 14; i++) { const top = i % 2 === 0, u = 0.06 + (i >> 1) / 7 * 0.86 + hsh(i, 1, 81) * 0.04, X = ct[0] + span * u, len = (7 + 24 * u) * (0.7 + 0.5 * hsh(i, 2, 81)) * (top ? 1 : 0.75), w = (3 + 8 * u) * (0.8 + 0.4 * hsh(i, 3, 81));
    const y0 = top ? topY(X) - 1 : botY(X) + 1, dir = top ? 1 : -1, lean = (hsh(i, 4, 81) - 0.5) * len * 0.6;
    const id = p.shape([[X - w / 2, y0 - dir * 2], [X + w / 2, y0 - dir * 2], [X + lean, y0 + dir * len]], ['rift', 0], { rim: false, g: 'tooth' + i });
    p.each((x, y, j) => { if (p.id[j] !== id) return; const f = (y / S - y0) * dir / len; return ['rift', f > 0.7 ? 6 : f > 0.45 ? 4 : f > 0.25 ? 2 : 0]; }, [X - w, Math.min(y0, y0 + dir * len) - 3, X + w + Math.abs(lean), Math.max(y0, y0 + dir * len) + 3]); }
  // 입 안에 늘어진 실(위아래 입술 사이 · 침처럼)
  for (let i = 0; i < 4; i++) { const u = 0.3 + i * 0.17, X = ct[0] + span * u, tY = topY(X), bY = botY(X), sw = (hsh(i, 5, 81) - 0.5) * 10;
    p.stroke([[X, tY + 4], ['s', X + sw, (tY + bY) / 2 + 6], [X + sw * 0.3, bY - 3]], 1.4, 0.8, ['rift', 3], { curve: 1, air: 1, rim: false }); }
  const edge = y => ct[0];

  // ── 울란(옆 ¾ · 오른쪽을 본다 · 허벅지 위 MS) ──
  const g = 'u', ca = Math.cos(P.ang), sa = Math.sin(P.ang);
  const K = 1.45, L = q => [P.o[0] + (q[0] * ca + q[1] * sa) * K, P.o[1] + (-q[0] * sa + q[1] * ca) * K];   // 몸 틀(가까운 어깨 원점 · x 앞 · y 아래) → 화면: 앞으로 ang만큼 숙인다
  const Ls = spec => spec.map(q => (q[0] === 's' ? ['s', ...L([q[1], q[2]])] : L(q)));
  const B = (spec, c, o) => p.blob(Ls(spec), c, Object.assign({ g }, o || {})), Bw = (spec, c, o) => p.blob(spec, c, Object.assign({ g }, o || {}));
  const SK = (spec, a, b, c, o) => p.stroke(spec, a, b, c, Object.assign({ curve: 1, g }, o || {}));
  const fl = Math.sin(t * 6.28) * 3, fl2 = Math.sin(t * 6.28 + 1.4) * 3;
  // 망토: 맞닿은 자리에서 터지는 불바람에 뒤(왼쪽 위)로 크게 날린다
  Bw([L([-4, -8]), ['s', ...L([-26, -20 + fl])], ['s', P.o[0] - 60, P.o[1] - 70 + fl], [P.o[0] - 110, P.o[1] - 82 + fl2 * 1.5], ['s', P.o[0] - 84, P.o[1] - 52 + fl], [P.o[0] - 120, P.o[1] - 30 + fl2 * 1.5], ['s', P.o[0] - 80, P.o[1] - 18], ['s', P.o[0] - 70, P.o[1] + 20 + fl], L([-30, 44]), L([-16, 16])], ['cloak', 0], { g: 'cape' });
  // 몸통(누비옷): 넓은 등 · 가슴이 앞으로 · 아래는 화면 밖
  B([[-22, -2], ['s', -10, -12], [8, -12], ['s', 24, -4], [30, 14], ['s', 28, 40], [26, 70], [24, 120], [-40, 120], [-36, 70], ['s', -34, 30], ['s', -30, 8]], ['cloth', 0]);
  B([[-36, 62], [26, 62], [27, 68], [-37, 68]], ['leath', 0], { rw: 0.4 });                                        // 허리띠
  // 목 · 머리(옆얼굴 · 턱을 내밀고 칼끝을 본다)
  const hd = L([20 + P.head[0], -30 + P.head[1]]), Y = P.yell; let hx = hd[0], hy = hd[1];
  const HK = 1.15, Hm = spec => spec.map(q => (q[0] === 's' ? ['s', hx + (q[1] - hx) * HK, hy + (q[2] - hy) * HK] : [hx + (q[0] - hx) * HK, hy + (q[1] - hy) * HK]));
  SK([L([8, -8]), [hx - 4 * HK, hy + 8 * HK]], 15 * HK, 13 * HK, ['skin', 0], { g: 'head' });
  Bw(Hm([[hx - 13, hy - 4], ['s', hx - 7, hy - 15], [hx + 6, hy - 16], ['s', hx + 13, hy - 9], [hx + 15, hy - 3], [hx + 19, hy + 1], [hx + 15.5, hy + 4], [hx + 16, hy + 7 + Y], [hx + 13.5, hy + 9 + Y * 4], [hx + 14, hy + 13 + Y * 5], ['s', hx + 7, hy + 17 + Y * 4], [hx - 3, hy + 16 + Y], ['s', hx - 12, hy + 7]]), ['skin', 0], { g: 'head', rw: 0.8 });
  Bw(Hm([[hx - 16, hy + 2], [hx - 17, hy - 9], [hx - 12, hy - 17], [hx - 14, hy - 21], ['s', hx - 4, hy - 22], [hx + 2, hy - 25], ['s', hx + 9, hy - 20], [hx + 15, hy - 15], [hx + 9, hy - 13], ['s', hx, hy - 11], [hx - 7, hy - 5], [hx - 12, hy + 5]]), ['hairK', 0], { g: 'head' });
  Bw(Hm([[hx + 1, hy + 7], [hx + 9, hy + 9 + Y], ['s', hx + 13, hy + 14 + Y * 4], [hx + 7, hy + 19 + Y * 4], ['s', hx - 3, hy + 17 + Y], [hx - 9, hy + 9]]), ['hairK', 0], { g: 'head' });   // 짧은 수염 · 턱
  // 칼 쥔 팔(먼 쪽 · 오른팔): 가슴 뒤에서 나와 손까지 쭉 · 팔꿈치는 거의 폈다
  const sh = L([10, -2]), [hdx, hdy] = P.hand, el = [(sh[0] + hdx) / 2 + 1, (sh[1] + hdy) / 2 + 5];
  SK([sh, ['s', ...el], [hdx - 4, hdy + 1]], 19, 13, ['cloth', 0], { g: 'arm' });
  // 늘어진 왼팔(가까운 쪽): 어깨에서 힘없이 아래로(손은 화면 아래 밖)
  const s2 = L([-6, 4]);
  SK([s2, ['s', s2[0] + 8, s2[1] + 36], [s2[0] + 6 + (P.lean || 0) * 4, s2[1] + 80]], 20, 15, ['cloth', 0], { g: 'arm2' });
  // 주먹
  require('./silcu').hand(p, hdx - 9, hdy + 1, Math.atan2(ct[1] - hdy, ct[0] - hdx) - 0.4, 20, 'fist', 'skin', { g: 'fist' });
  // 화혼제: 손 → 맞닿은 점 · 넓은 날 · 짧은 가드 · 가죽 감은 자루
  const bdx = ct[0] - hdx, bdy = ct[1] - hdy, bl = Math.hypot(bdx, bdy), bu = [bdx / bl, bdy / bl], bn = [-bu[1], bu[0]];
  const ba = (s, w) => [hdx + bu[0] * s + bn[0] * w, hdy + bu[1] * s + bn[1] * w];
  p.blob([ba(-16, -2), ba(-19, 0), ba(-16, 2), ba(-5, 2), ba(-5, -2)], ['leath', 0], { air: 1, g });
  p.blob([ba(6, -10), ba(8.5, -10.5), ba(9.5, -7), ba(9.5, 7), ba(8.5, 10.5), ba(6, 10)], ['iron', 0], { air: 1, g });
  const bw = 4.6;
  p.shape([ba(9, -bw), ba(bl - 8, -bw * 0.92), ba(bl + 3, 0), ba(bl - 8, bw * 0.92), ba(9, bw)], ['ember', 5], { air: 1, rim: false, paint: (x, y) => {
    const q = [x - hdx, y - hdy], s = q[0] * bu[0] + q[1] * bu[1], w = Math.abs(q[0] * bn[0] + q[1] * bn[1]) / bw; return ['ember', w < 0.4 ? 6 : w < 0.8 ? 5 : 4]; } });

  // ── 실: 입술에서 나와 날 · 손 · 어깨를 감는다(drag에서 여섯) ──
  for (let i = 0; i < P.thr; i++) { const sy = ct[1] + (i - (P.thr - 1) / 2) * 22, sx = edge(sy) - 2;
    const tgt = i % 3 === 0 ? [hdx + 2, hdy] : i % 3 === 1 ? ba(bl * (0.35 + 0.1 * i / P.thr), 0) : L([16, 8 + i]);
    p.stroke([[sx, sy], ['s', (sx + tgt[0]) / 2, (sy + tgt[1]) / 2 + 10 + i * 2], tgt], 1.8, 1, ['rift', 3], { curve: 1, air: 1, rim: false }); }
  if (P.snap) { const a = [ct[0] - 26, ct[1] - 20];   // 끊긴 실: 두 토막이 말려 튄다
    p.stroke([[ct[0] - 2, ct[1] - 40], ['s', a[0] + 12, a[1] - 14], ['s', a[0] + 2, a[1] - 18], [a[0] + 5, a[1] - 24]], 2, 0.7, ['rift', 4], { curve: 1, air: 1, rim: false });
    p.stroke([[hdx + 4, hdy + 4], ['s', a[0] - 12, a[1] + 22], ['s', a[0] - 4, a[1] + 28], [a[0] - 9, a[1] + 32]], 2, 0.7, ['rift', 4], { curve: 1, air: 1, rim: false }); }

  // ── 날의 불: 칼에서 울란 쪽(위 왼쪽)으로 끌리며 오른다 ──
  { const src = []; for (let s = 6; s <= bl - 2; s += 4) src.push(ba(s, -bw * 0.5));
    p.fire(src, q => (8 + 30 * Math.sin(Math.PI * Math.min(1, q / 0.8))) * (q > 0.8 ? 0 : 1) * (0.45 + P.fire * 0.8), { up: [-0.7, -1], t, seed: 5, hi: 6, sc: 6, base: 5, side: 0.5 }); }
  // 맞닿은 자리: 흰 불꽃과 보라가 부딪쳐 튄다(가장 밝은 자리)
  if (0) p.glow(ct[0] - 4, ct[1], 14 + P.fire * 12, 'ember', 4, 2, { ex: 1.8, bg: false, only: (x, y, i) => (!p.id[i] || p.sh[p.id[i]].air), dz: 0.35 });
  p.stamp(ct[0] - 6, ct[1] - 4.5, ['......a......', '.....aba.....', '...aabcbaa...', 'aabbcccccbbaa', '...aabcbaa...', '.....aba.....', '......a......'], { a: ['ember', 5], b: ['ember', 6], c: ['rift', 6] }, { k: 3 });
  p.embers(20, [ct[0] - 40, ct[1] - 12, ct[0] + 4, ct[1] + 12], { seed: 17 + Math.round(t * 10), big: 0.75, k: 0.6 });
  p.embers(10, [ct[0] - 4, ct[1] - 10, ct[0] + 26, ct[1] + 10], { seed: 19 + Math.round(t * 10), big: 0.7, k: 0.6, ramp: 'rift' });

  // ── 빛 ──
  p.light('rift', { d: [1, -0.05], ramp: 'rift', top: 4 + (P.rift > 0.55 ? 1 : 0), w: 1.3 + P.rift * 1.8, w2: P.rift > 0.55 ? 7 : 3, mid: 2, dim: 0, outer: 1, cut: 0.2 });
  p.light('fire', { x: ct[0] - 14, y: ct[1] - 4, r: 120 + P.fire * 60, w: 2.4, w2: 6, ramp: 'leath', top: 6, mid: 2, dim: 3, bands: 3, cut: 0.05 });
  p.light('back', { d: [-1, -0.7], ramp: 'leath', top: 3, w: 1, dim: 0, outer: 1, cut: 0.5 });
  for (const s of p.sh) if (s && s.c >= 0) { const nm = RN[s.c >> 3]; if (nm === 'skin' || nm === 'cloak' || nm === 'hairK' || nm === 'cloth') s.ramps = { fire: nm, back: nm }; }
  // 팔과 몸 사이의 빛 틈: 팔(칼 쥔 팔 · 주먹) 둘레 몇 칸의 몸통을 뒤의 불빛 판 빛깔로 되돌린다(팔이 몸과 떨어져 읽힌다)
  { const armIds = new Set(); p.sh.forEach((s, i) => { if (s && s.g === 'arm') armIds.add(i); });
    const R0 = Math.round(1.1 * S), out = new Int16Array(p.c), ID = new Int32Array(p.id);
    for (let y = R0; y < H - R0; y++) for (let x = R0; x < W - R0; x++) { const i = y * W + x, s = p.sh[p.id[i]]; if (!s || s.g !== 'u' || armIds.has(p.id[i])) continue; let near = false;
      for (let b = -R0; b <= R0 && !near; b++) for (let a = -R0; a <= R0; a++) if (a * a + b * b <= R0 * R0 && armIds.has(p.id[i + b * W + a])) { near = true; break; }
      if (near) { out[i] = BGC[i] >= 0 && (BGC[i] >> 3) === RI('leath') ? BGC[i] : (2 + Math.round(P.fire)) + RI('leath') * 8; ID[i] = 0; } }
    p.c = out; p.id.set(ID); }
  p.rims();
  // 얼굴: 눈에 불빛 한 점 · 눈썹은 안쪽이 내려간 쐐기 · 고함이면 이가 보인다
  p.stroke([[hx + 3 * HK, hy - 6.5 * HK], [hx + 13 * HK, hy - 3.6 * HK]], 2.6, 1.4, ['hairK', 0], { air: 1, rim: false });
  p.stamp(hx + 7.5 * HK, hy - 3.4 * HK, ['ddeeeobd', '..ddddd.'], { d: ['hairK', 0], b: ['ember', 5], o: ['ember', 4], e: ['eye', 2] }, { k: 1 });
  if (Y) p.stamp(hx + 11 * HK, hy + 9.6 * HK, ['ttttt..', 'mmmmmt.', 'mmmmm..', 'mmmm...', 'ttttm..'], { t: ['mouth', 4], m: ['mouth', 0] });
  else p.stamp(hx + 11.6 * HK, hy + 9.6 * HK, ['tttttt', 'mmmmm.'], { t: ['mouth', 3], m: ['mouth', 0] });
  // 끌려갈 때: 보라가 얼굴 · 몸의 앞 절반을 덮는다
  if (P.lean) p.each((x, y, i, c) => { const sh2 = p.sh[p.id[i]]; if (!sh2 || (sh2.g !== 'u' && sh2.g !== 'head')) return; if (c >= 0 && RN[c >> 3] === 'ember') return; if (x / S > hx - 2 + (y / S - hy) * 0.25 && (c & 7) <= 2) return ['rift', bay(x, y) < 0.5 ? 2 : 1]; });
  p.clean(1);
  return p;
}
const FN = ['push', 'hold', 'drag', 'recover'];
// cu_clash_eye(끌려갈 때 · 640×360): 울란의 눈 언저리 ECU — 오른쪽(균열)에서 보라가 쏟아져 얼굴 앞 절반을 덮고, 실 셋이 뺨을 가로질러 당긴다. 눈은 꺾이지 않고 노려본다(불빛 한 점).
//   a · b = 실이 당기는 두 장
function clashEye(fn) {
  const { head, eye, brow, lightUp } = require('./silcu'); const p = new Sil(640, 360, { nr: 2.6 }), b = fn === 'b' ? 1 : 0;
  p.fill(['rift', 1]); p.soft(380, 90, 260, 'rift', 3, { k0: 0.5 }); p.soft(-60, 200, 170, 'leath', 2, { k0: 0.6 });
  const h = head(p, { x: 120, y: 92, u: 210, f: 1, who: 'ulan', eb: 0.03, tilt: 0.06 + b * 0.03, hair: 'short', beard: 'short', ear: 1, body: false });
  lightUp(p, { rift: { d: [1, -0.1], ramp: 'rift', top: 5, w: 3, w2: 7, mid: 2, dim: 0, cut: 0.15, fdim: 2 }, fire: { d: [-0.6, 0.8], ramp: 'leath', top: 4, w: 1.4, dim: 0, cut: 0.3, mat: 1 } });
  // 보라가 얼굴 앞 절반을 덮는다(테를 뺀 안쪽 어둠만 · 순서 디더 한 띠)
  p.each((x, y, i, c) => { if (!p.id[i] || (c & 7) > 1) return; const X = x / p.S, Y = y / p.S, e = (X - (h.eye[0] - 10 - b * 8) - (Y - h.eye[1]) * 0.3) / 20; if (e > 1) return ['rift', 2]; if (e > 0 && bay(x, y) < e) return ['rift', 2]; });
  brow(p, h, 'anger', ['rift', 4], { w: 0.04 });
  eye(p, h, 'narrow', ['ember', 5], { lid: ['rift', 4], k: 7 });
  for (let i = 0; i < 3; i++) { const y0 = h.eye[1] + 14 + i * 16, sw = (i - 1) * 6 + b * 4;
    p.stroke([[330, y0 - 10 - b * 6], ['s', 220, y0 + sw], [h.eye[0] - 30 - i * 8, y0 + 8 + i * 4]], 3, 1.4, ['rift', 4], { curve: 1, air: 1, rim: false }); }
  p.clean(1); return p;
}
// cu_clash_edge(마흔 번째 직전 · 640×360): 균열 입술의 가장자리 ECU — 검은 살 위로 보라 테 한 줄이 가늘게 떨린다 · 이빨 하나 · 날 끝의 불티가 닿은 자리.
//   a · b = 떨림 두 장(가장자리의 굴곡만 바뀐다)
function clashEdge(fn) {
  const p = new Sil(640, 360, { nr: 2.6 }), b = fn === 'b' ? 1 : 0, S = p.S;
  p.fill(['rock', 0]); p.soft(30, 40, 120, 'leath', 2, { k0: 0.5 });
  const ey = X => 92 + (X - 160) * 0.18 + Math.sin(X / 7 + b * 2.1) * (0.8 + b * 0.9) + (fbm(X / 20, 1, 91, 2) - 0.5) * 8;
  p.each((x, y) => { const X = x / S, Y = y / S, e = ey(X); if (Y < e - 1.2) return; if (Y < e) return ['rift', 6]; if (Y < e + 1.4) return ['rift', 4]; if (Y < e + 5) return ['rift', 2]; return ['rift', Y < e + 60 ? 0 : 1]; });
  // 이빨 하나(가장자리에서 위로)
  const tx = 214; p.shape([[tx - 8, ey(tx) + 2], [tx + 8, ey(tx + 8) + 2], [tx + 3, ey(tx) - 40]], ['rift', 0], { rim: false, paint: (x, y) => ['rift', y < ey(tx) - 28 ? 5 : y < ey(tx) - 16 ? 3 : 0] });
  // 맞닿은 자리: 날 끝(왼쪽에서) · 흰 불꽃 · 불티
  p.stroke([[-10, 40], [70, ey(70) - 2]], 7, 3, ['ember', 4], { air: 1, rim: false }); p.stroke([[-10, 40], [70, ey(70) - 2]], 2.4, 1, ['ember', 6], { air: 1, rim: false });
  p.stamp(66, ey(70) - 6, ['...a...', '..aba..', 'aabcbaa', '..aba..', '...a...'], { a: ['ember', 5], b: ['ember', 6], c: ['ember', 6] }, { k: 3 });
  p.embers(18, [50, 50, 130, 100], { seed: 93 + b, k: 0.6 }); p.embers(8, [70, 80, 160, 110], { seed: 95 + b, k: 0.6, ramp: 'rift' });
  return p;
}
function build() { return { cu_clash: panel(FN.map(clash), FN, 3, { fps: 4 }), cu_clash_eye: panel(['a', 'b'].map(clashEye), ['a', 'b'], 2, { fps: 4 }), cu_clash_edge: panel(['a', 'b'].map(clashEdge), ['a', 'b'], 2, { fps: 8 }) }; }
module.exports = { build, clash };
if (require.main === module) {
  const out = process.argv[2] || '.'; require('fs').mkdirSync(out, { recursive: true });
  const ps = (process.argv[3] ? process.argv[3].split(',') : FN).map(f => ({ name: f, p: clash(f) }));
  for (const { name, p } of ps) savePng(p, `${out}/clash_${name}.png`);
  review(ps, `${out}/clash_review.png`);
  for (const f of ['a', 'b']) { savePng(clashEye(f), `${out}/clash_eye_${f}.png`); savePng(clashEdge(f), `${out}/clash_edge_${f}.png`); }
}
