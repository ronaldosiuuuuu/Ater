'use strict';
// cuts2: 5장 · 6장 근접 판(3차) — cuts.js와 같은 160×90 판(그림은 120 너비 자리에 적고 넓힌다).
//   cu_pair_flame(5장 「화르륵ㅡ」): 둘이 한 자루를 쥔다 — 왼쪽 울란(죽은 팔을 이벨 어깨에 걸쳤다) · 오른쪽 이벨(울란 겨드랑이 밑에 어깨를 넣었다)
//     ember = 식은 잿빛 검 · red = 날이 붉게 달아오름 · white = 하얗게, 둘의 얼굴이 아래에서 밝다
//   cu_ibel_reach(5장): 이벨의 손끝이 왼쪽 단장 쪽으로 뻗는다 — reach = 단장의 어깨 · 얼굴 윤곽이 불티로 흩어지는 중 · ember = 손끝에 따뜻한 불티 하나만
//   cu_embers(6장 「굴 천장에 별처럼 떠 있던 불티들이」): stars = 천장에 떠 있는 불티 다섯 · fall = 줄지어 내려옴 · cross = 울란 가슴으로 · 등 뒤 이벨이 받친 대검에 불이 오른다
const core = require('./core'); const { CH, RAMPS } = core;
const B = require('./busts');
const C = require('./cuts');
const { WCv, grid, shade, rows, panel, wall, W0, H } = C;
const { head, paintHair, hsh, isSkin, stepOf, isOn } = B;
const P = (g, x, y, m, s) => B.P(g, Math.round(x), Math.round(y), m, s);
const stamp = (g, x, y, r, map) => B.stamp(g, Math.round(x), Math.round(y), r, map);
const isM = (g, x, y, m) => { x = Math.round(x); y = Math.round(y); return isOn(g, x, y) && stepOf(g, x, y, m) !== undefined; };
const st = (g, x, y, m) => stepOf(g, Math.round(x), Math.round(y), m);

// 바스트(48×48)의 얼굴 자리로 적은 점을 판 자리로: 가운데 c · 배율 k · 거울 mir(왼쪽을 본다)
const mapB = (c, k, mir) => p => [c[0] + (p[0] - 23) * k * (mir ? -1 : 1), c[1] + (p[1] - 14.8) * k];
const unB = (c, k, mir) => (x, y) => [23 + (x - c[0]) / k * (mir ? -1 : 1), 14.8 + (y - c[1]) / k];
// 옆얼굴 하나(울란 · 이벨 같은 뼈대): 바스트 울란의 턱 · 코 · 귀를 옮긴다
function face(cv, c, k, mir, skin) {
  const T = mapB(c, k, mir);
  return head(cv, { c: T([23, 14.8]), rx: 9.6 * k, ry: 10.4 * k, skin,
    jaw: [[14, 16], [14.4, 23], [17.6, 29.6], [23.5, 33.6], [29.6, 32.8], [32.8, 28.4], [33.8, 21], [32.4, 12.5]].map(T),
    nose: [[32, 14.5], [35.2, 21.6], [34.6, 23], [32, 23]].map(T), ear: T([16.8, 20]) });
}
// 날 칠하기: 검의 강철 칸을 단계(mode)에 따라 다시 칠한다 — 가운데 줄(cx)에서 멀수록 어둡게
function bladePaint(g, cx, y0, y1, half, mode) {
  for (let y = y0; y <= y1; y++) for (let x = Math.floor(cx - half - 1); x <= Math.ceil(cx + half + 1); x++) {
    if (!isM(g, x, y, 'steel')) continue; const s = st(g, x, y, 'steel'), d = Math.abs(x + 0.5 - cx) / half;
    if (mode === 'ember') { // 식은 쇠: 강철 빛 그대로 한 단계 어둡게 · 가운데 능선 한 줄 · 그을음 얼룩 · 날 끝 가장자리에만 꺼져 가는 붉은 줄
      const edge = d > 0.82, ridge = Math.abs(x + 0.5 - cx) < 0.9;
      if (edge) { if ((y + (x > cx ? 5 : 0)) % 13 < 2) P(g, x, y, 'ember', 2); else P(g, x, y, 'steel', 0); }
      else if (ridge) P(g, x, y, 'steel', 2);
      else P(g, x, y, 'steel', (x + 0.5 < cx ? 2 : 1) - (hsh(x >> 1, y >> 3, 41) > 0.8 ? 1 : 0)); }
    else { // 달아오른 날: 가운데 능선 · 빛 쪽(왼쪽) 면은 밝고 그늘 면은 한 단계 어둡게 · 양쪽 날 가장자리는 가는 어두운 선 + 빛 쪽 날끝 한 줄 · 위로 갈수록 천천히 식은 얼룩
      const left = x + 0.5 < cx, edgeL = x + 0.5 - (cx - half) < 1.1, edgeR = (cx + half) - (x + 0.5) < 1.1, ridge = Math.abs(x + 0.5 - cx) < 0.8, cool = hsh(x >> 2, y >> 3, 43) > 0.78 && ((x + y) & 1) ? 1 : 0;
      if (mode === 'red') { // 세로 줄 대신: 면은 한 빛(3) · 그늘 쪽만 바둑판으로 한 단계 내리고 · 손잡이 쪽이 더 뜨겁다(길이 방향 열) · 날끝 두 줄만 따로
        const t = (y - y0) / Math.max(1, y1 - y0), hot = t > 0.68 || (t > 0.56 && ((x + y) & 1)) ? 1 : 0, shadeR = !left && d > 0.4 && ((x + y) & 1) ? 1 : 0;
        P(g, x, y, 'ember', edgeL ? 4 + hot : edgeR ? 2 : 3 + hot - shadeR + (ridge && !hot && (y & 1) ? 1 : 0)); }
      else P(g, x, y, edgeL || ridge ? 'white' : edgeR ? 'fire' : 'fire', edgeL || ridge ? 0 : edgeR ? 5 : left ? 7 : 6 - cool); }
  }
}
// 날을 핥는 불혀(양쪽 가장자리) — 단계가 오를수록 크고 많다. 흰 심 · 노랑 · 주황 · 검붉은 끝
function tongues(g, cx, y0, y1, half, n, big, seed) {
  for (let y = y1; y >= y0; y -= 4) for (const sd of [-1, 1]) {
    const h0 = hsh(y, sd + 3, seed); if (h0 > n) continue;
    const L = Math.round((big ? 5 : 3) + h0 * (big ? 6 : 3)), x0 = cx + sd * (half + 0.5);
    for (let i = 0; i < L; i++) { const t = i / L, x = x0 + sd * (Math.sin(t * 2.6 + h0 * 6) * 1.4 + t * 1.6), yy = y - i;
      P(g, x, yy, 'fire', t < 0.3 ? 6 : t < 0.6 ? 5 : t < 0.85 ? 4 : 2); if (t < 0.55) P(g, x - sd, yy, 'fire', t < 0.25 ? 7 : 6); }
  }
}
// 바위 벽을 빛 쪽으로 들어 올린다(검빛이 벽에 번진다) — 거리 r 안 · 바깥 가장자리는 바둑판으로
function glowWall(g, cx, cy, rx, ry, lift, warm) {
  for (let y = 0; y < H; y++) for (let x = -20; x < W0 + 20; x++) {
    if (!isM(g, x, y, 'rock')) continue; const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); if (d >= 1) continue;
    if (d > 0.75 && ((x + y) & 1)) continue; const s = st(g, x, y, 'rock');
    if (warm && d < 0.4 && ((x ^ y) & 1) === 0) P(g, x, y, 'ember', d < 0.18 ? 1 : 0); else P(g, x, y, 'rock', Math.min(4, s + lift - (d > 0.6 ? 1 : 0)));
  }
}

// ---------------------------------------------------------------- 바스트 그림을 판에 붙인다(대화 바스트와 같은 얼굴 · 같은 손맛)
// 칸 글자 → [재질, 단계] 거꾸로 찾기
const REV = (() => { const m = {}; for (const k in RAMPS) for (let i = 0; i < RAMPS[k].length; i++) { const c = CH[k][i]; if (!(c in m)) m[c] = [k, i]; } return m; })();
let BUSTS = null;
const bust = k => { if (!BUSTS) BUSTS = Object.assign({}, require('./busts').buildBusts(), require('./busts2').build()); return BUSTS[k]; };
// g = 판 grid(넓은 판 실제 칸) · x0,y0 = 실제 칸 자리 · mir = 거울(왼쪽을 본다) · lamps(실제 칸 자리) · rim = 빛 쪽(+1 오른쪽 · -1 왼쪽)과 단계
function pasteBust(G, key, fi, x0, y0, o) {
  const s = bust(key), f = s.f[fi], R = G.__real || G, w = s.w, h = s.h; o = o || {};
  const at = (x, y) => (x >= 0 && y >= 0 && x < w && y < h) ? f[y][o.mir ? w - 1 - x : x] : '.';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y); if (c === '.') continue; const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || Y >= R.length || X >= R[0].length) continue;
    let out = c;
    if (c !== 'k' && REV[c]) { const [m, s0] = REV[c], N = RAMPS[m].length; let add = 0;
      for (const L of o.lamps || []) { const d = Math.hypot(L.x - X, L.y - Y); if (d < L.r) add += L.s * Math.pow(1 - d / L.r, L.p || 1.3); }
      if (o.rim) { const side = o.rim[0]; if (at(x + side, y) === 'k' || at(x + side, y) === '.' || at(x + side * 2, y) === 'k') add += o.rim[1]; }
      if (o.dark) add -= o.dark;
      if (o.filt) { const r = o.filt(X, Y, c, x, y); if (r === null) continue; if (r !== undefined) { R[Y][X] = r; continue; } }
      const s1 = Math.max(0, Math.min(N - 1, s0 + Math.round(add))); out = CH[m][s1]; }
    R[Y][X] = out;
  }
}
// 앞 그림(검 · 손)만 따로 칠해서 위에 덮는다
function overlay(G, F) { const R = G.__real || G, Q = F.__real || F; for (let y = 0; y < R.length; y++) for (let x = 0; x < R[0].length; x++) if (Q[y][x] !== '.') R[y][x] = Q[y][x]; }
const blank = () => { const cv = new WCv(); return cv; };

// ================================================================ 둘이 한 자루를(5장)
function pairFlame(mode) {
  const hot = mode === 'white' ? 2 : mode === 'red' ? 1 : 0;
  const BX = 60, HALF = 5.6, RX = C.MX(BX); // 검 가운데(실제 칸 80)
  // 뒤: 벽
  const cv = new WCv(); wall(cv, 'rock', 71);
  let g = grid(shade(cv, { L: [0, 0.45, 0.55], amb: [-0.44, -0.36, -0.3][hot], lamps: [{ x: BX, y: 40, r: [60, 90, 130][hot], s: [0.4, 1.2, 2.2][hot], p: 1.3 }] }));
  if (hot) glowWall(g, BX, 34, hot === 2 ? 46 : 26, 80, hot === 2 ? 2 : 1, hot === 2);
  // 가운데: 울란(왼쪽 · 오른쪽을 본다) · 이벨(오른쪽 · 거울 · 조금 낮게 = 울란 겨드랑이 밑)
  const LL = [{ x: RX, y: 60, r: [40, 70, 95][hot], s: [0.6, 1.6, 2.6][hot], p: 1.2 }, { x: RX, y: 30, r: [0, 60, 80][hot] || 1, s: [0, 0.8, 1.6][hot], p: 1.4 }];
  pasteBust(g, 'bust_ulan', hot === 2 ? 2 : 0, RX - 47, 42, { lamps: LL, rim: hot ? [1, hot] : null, dark: hot ? 0 : 0.6 });
  pasteBust(g, 'bust_ibel', 2, RX + 1, 47, { mir: 1, lamps: LL, rim: hot ? [-1, hot] : null, dark: hot ? 0 : 0.6 });
  // 앞: 대검 · 코등이 · 자루 · 손(울란의 큰 손 위 · 이벨의 두 손 아래)
  const fv = new WCv();
  fv.poly([[BX - HALF, -6], [BX + HALF, -6], [BX + HALF, 63], [BX - HALF, 63]], 'steel', { form: 'ridge', axis: [[BX, -6], [BX, 63]], amb: 0.15 });
  fv.cap([47, 65], [73, 65], 1.9, 1.9, 'iron', { amb: 0.25 });
  fv.cap([BX, 67], [BX, 96], 2.6, 2.6, 'grip', { amb: 0.2 });
  // 손: 자루를 감아 쥔 주먹 셋(위 = 울란 · 왼쪽에서 · 아래 둘 = 이벨 · 오른쪽에서). 주먹 = 둥근 덩이 + 손목 + 위로 걸친 엄지 —
  // 칠한 뒤 손가락 네 마디를 가로 금으로 나누고 손가락 끝 쪽 가장자리를 어둡게(눈 · 입처럼 보이는 점은 찍지 않는다)
  const FIST = [[71.5, -1, 'cloak', 5.2], [80.5, 1, 'dress', 4.6], [89, 1, 'dress', 4.6]];
  for (const [cy, sd, sl, hw] of FIST) {
    fv.cap([BX + sd * 22, cy + 10], [BX + sd * 7, cy + 1], hw, hw * 0.8, sl, { amb: 0.22 }); // 소매 · 손목
    fv.poly([[BX - 5.6, cy - 3.6], [BX + 5.6, cy - 3.6], [BX + 6.4, cy - 1], [BX + 6.2, cy + 3.4], [BX + 4.6, cy + 4.4], [BX - 4.6, cy + 4.4], [BX - 6.2, cy + 3.4], [BX - 6.4, cy - 1]], 'skin', { form: 'round', amb: 0.24, k: 1.3 });
    fv.cap([BX + sd * 4.6, cy - 2.6], [BX - sd * 1.6, cy - 4.4], 1.9, 1.5, 'skin', { amb: 0.32 }); // 엄지(위로 걸쳐 감음)
  }
  const F = grid(shade(fv, { L: [0, 0.45, 0.55], amb: [-0.4, -0.3, -0.2][hot], lamps: [{ x: BX, y: 50, r: [70, 90, 120][hot], s: [0.6, 1.4, 2.4][hot], p: 1.1 }] }));
  for (const [cy, sd] of FIST) {
    for (const dy of [-1, 1, 3]) for (let x = -4; x <= 4; x++) { const X = BX - sd * x, Y = cy + dy; const r = F[Math.round(Y)] && REV[F[Math.round(Y)][Math.round(X)]]; if (r && r[0] === 'skin') P(F, X, Y, 'skin', Math.max(0, r[1] - 1)); } // 손가락 사이 금(가로)
    for (let dy = -2; dy <= 4; dy++) { const X = BX - sd * 6, r = F[cy + dy] && REV[F[cy + dy][Math.round(X)]]; if (r && r[0] === 'skin') P(F, X, cy + dy, 'skin', Math.max(0, r[1] - 1)); } // 손가락 끝 가장자리
  }
  bladePaint(F, BX, -1, 63, HALF, mode);
  overlay(g, F);
  if (hot) tongues(g, BX, 2, 60, HALF, hot === 2 ? 0.85 : 0.5, hot === 2, 61);
  else for (const [x, y] of [[57, 40], [62, 31], [58, 18], [61, 50]]) P(g, x, y, 'ember', 2); // 숯불 몇 점
  // 불티(오르는): 단계가 높을수록 많다
  for (let i = 0; i < [3, 9, 18][hot]; i++) { const x = 34 + hsh(i, 1, 77) * 52, y = 4 + hsh(i, 2, 77) * 50; if (isM(g, x, y, 'rock') || isM(g, x, y, 'ember')) P(g, x, y, 'fire', 4 + (i % 3)); }
  return rows(g);
}

// ================================================================ 이벨의 손끝(5장)
// 오른쪽 아래에서 이벨의 팔이 왼쪽으로 뻗는다. 왼쪽 위에는 단장의 어깨 · 머리 윤곽이 남아 있다(reach) — 몸은 불티로 흩어지는 중.
// ember: 단장은 없다. 손끝 위에 불티 하나만 따뜻하게(손가락이 조금 오므라든다).
function ibelReach(mode) {
  const gone = mode === 'ember';
  const cv = new WCv(); wall(cv, 'rock', 83);
  const TIP = [33, 44], RT = [C.MX(TIP[0]), TIP[1]];
  let g = grid(shade(cv, { L: [0, 0.45, 0.55], amb: -0.42, lamps: [{ x: TIP[0], y: TIP[1], r: 36, s: 0.5, p: 1.6 }] }));
  const LL = [{ x: RT[0], y: RT[1], r: 70, s: gone ? 0.9 : 1.4, p: 1.3 }];
  // 왼쪽: 단장(오른쪽을 본다) — 손 쪽 가장자리부터 불티로 흩어진다
  if (!gone) { const x0 = 12, y0 = 42;
    pasteBust(g, 'bust_boss_eyes', 0, x0, y0, { lamps: LL, rim: [1, 1], filt: (X, Y, c, x, y) => {
      const v = hsh(x >> 1, y >> 1, 92), edge = x - (28 + hsh(y >> 2, 3, 91) * 8 - (47 - y) * 0.12);
      if (edge > 4 + v * 10) return null; // 이미 흩어졌다
      if (edge > v * 9) return c === 'k' ? CH.ember[1] : CH.ember[v > 0.6 ? 3 : 2]; // 타 들어가는 가장자리
    } });
    for (let i = 0; i < 30; i++) { const t = hsh(i, 5, 93), X = x0 + 30 + t * 34, Y = y0 + 4 + hsh(i, 7, 93) * 40 - t * 22; const R = g.__real; if (R[Math.round(Y)]) R[Math.round(Y)][Math.round(X)] = i % 5 ? CH.ember[2 + (i % 3)] : CH.fire[7]; }
  }
  // 오른쪽: 이벨(거울 · 왼쪽을 본다 · 우는 얼굴)
  pasteBust(g, 'bust_ibel', 2, 100, 42, { mir: 1, lamps: LL, rim: [-1, 1] });
  // 앞: 뻗은 팔 · 손(손가락 넷 · 엄지)
  const fv = new WCv();
  const HX = TIP[0] + 5, HY = TIP[1] + 4, curl = gone ? 1.6 : 0;
  fv.cap([92, 92], [62, 62], 5.0, 4.0, 'dress', { amb: 0.24 });
  fv.cap([62, 62], [HX + 8, HY + 3], 3.2, 2.6, 'skin', { amb: 0.24 });
  fv.ell([HX + 5, HY + 1.4], 4.2, 3.0, 'skin', { amb: 0.3, ang: 0.5 });
  for (const [dy, l] of [[-2.0, 6.4], [-0.3, 7.4], [1.4, 6.8], [2.9, 5.4]]) fv.cap([HX + 3, HY + dy], [HX + 3 - l + curl * (l > 7 ? 1 : 0.6), HY + dy - l * 0.42 + curl], 1.15, 0.95, 'skin', { amb: 0.32 });
  fv.cap([HX + 6, HY + 3.4], [HX + 1, HY + 5.6], 1.3, 1.0, 'skin', { amb: 0.3 });
  const F = grid(shade(fv, { L: [-0.3, -0.1, 0.5], amb: -0.36, lamps: [{ x: TIP[0], y: TIP[1], r: 60, s: 1.4, p: 1.2 }] }));
  overlay(g, F);
  // 손끝의 불티
  const [tx, ty] = [TIP[0] + 2, TIP[1] - 1];
  if (gone) stamp(g, tx - 3, ty - 6, ['   a   ', '  aba  ', ' abcba ', 'abcWcba', ' abcba ', '  aba  ', '   a   '], { a: ['ember', 2], b: ['ember', 3], c: ['ember', 4], W: ['white', 0] });
  else stamp(g, tx - 1, ty - 2, [' a ', 'aba', ' a '], { a: ['ember', 3], b: ['ember', 5] });
  return rows(g);
}

// ================================================================ 불티 다섯(6장)
// 왼쪽: 울란(천장 쪽을 본다) · 오른쪽 뒤: 이벨이 대검을 세워 받친다 · 위: 굴 천장에 박힌 불티 다섯
// stars = 천장에서 반짝임 · fall = 꼬리를 끌며 내려오는 중 · cross = 가슴에 닿아 몸 안에서 불이 피고 대검을 타고 오른다
const EMB = [ // 천장 자리(넓은 판 실제 칸) · 빛깔(사수 호박 · 창술사 주홍 · 방패잡이 검붉은 · 가장 작은 흰 금 · 단장 진홍)
  { x: 70, y: 10, c: ['fire', 6], r: 2 }, { x: 92, y: 6, c: ['fire', 4], r: 2 }, { x: 118, y: 12, c: ['ember', 2], r: 3 }, { x: 138, y: 5, c: ['white', 0], r: 1 }, { x: 104, y: 18, c: ['ember', 1], r: 3 }];
function emberMote(R, x, y, e, glow) {
  x = Math.round(x); y = Math.round(y); const [m, s] = e.c, Rr = e.r + (glow ? 1 : 0);
  const set = (X, Y, mm, ss) => { if (R[Y] && X >= 0 && X < R[0].length) R[Y][X] = CH[mm][ss]; };
  for (let dy = -Rr - 2; dy <= Rr + 2; dy++) for (let dx = -Rr - 2; dx <= Rr + 2; dx++) { const d = Math.hypot(dx, dy);
    if (d <= e.r * 0.5) set(x + dx, y + dy, m === 'white' ? 'white' : 'fire', m === 'white' ? 0 : 7);
    else if (d <= e.r + 0.3) set(x + dx, y + dy, m, s); else if (d <= Rr + 1.2 && ((dx + dy) & 1)) set(x + dx, y + dy, 'ember', 0); }
  if (e.r === 1) for (const [dx, dy, v] of [[0, -3, 5], [0, 3, 5], [-3, 0, 5], [3, 0, 5], [0, -2, 7], [0, 2, 7], [-2, 0, 7], [2, 0, 7]]) set(x + dx, y + dy, 'fire', v); // 가장 작은 것: 빛살 넷
}
function embersCu(mode) {
  const cross = mode === 'cross';
  const cv = new WCv(); wall(cv, 'rock', 101);
  let g = grid(shade(cv, { L: [0.1, -0.5, 0.5], amb: -0.42, lamps: [{ x: 75, y: 4, r: 90, s: 0.8, p: 1.3 }] }));
  const R = g.__real, HEART = [60, 84];
  const LL = cross ? [{ x: HEART[0], y: HEART[1], r: 60, s: 2.2, p: 1.2 }] : [{ x: 100, y: 0, r: 90, s: mode === 'fall' ? 1.4 : 0.9, p: 1.3 }];
  // 이벨(뒤 · 어둡게) · 앞에 세운 대검
  pasteBust(g, 'bust_ibel', 0, 104, 46, { mir: 1, lamps: LL, dark: 0.8 });
  const fv = new WCv();
  const SB = 77; // 날 가운데(판 자리 · 실제 칸 ~97)
  fv.poly([[SB - 3.4, 92], [SB - 3.4, 30], [SB, 24], [SB + 3.4, 30], [SB + 3.4, 92]], 'steel', { form: 'ridge', axis: [[SB, 92], [SB, 24]], amb: 0.12 });
  fv.cap([SB - 9, 86], [SB + 9, 86], 1.7, 1.7, 'iron', { amb: 0.2 });
  fv.ell([SB + 4, 80], 3.4, 2.8, 'skin', { amb: 0.2 }); fv.ell([SB - 3.6, 74], 3.2, 2.6, 'skin', { amb: 0.2 });
  const F = grid(shade(fv, { L: [0.1, -0.5, 0.5], amb: -0.36, lamps: [{ x: 60, y: 84, r: cross ? 60 : 1, s: cross ? 1.6 : 0, p: 1.2 }] }));
  overlay(g, F);
  // 울란(왼쪽 · 오른쪽 위를 본다)
  pasteBust(g, 'bust_ulan', 0, 34, 42, { lamps: LL, rim: [1, cross ? 2 : 1] });
  if (cross) { // 날을 타고 불이 오른다(자루에서 끝까지)
    for (let y = 0; y < 90; y++) for (let x = 80; x < 120; x++) { const c = R[y][x], rv = REV[c]; if (!rv || rv[0] !== 'steel') continue; R[y][x] = rv[1] >= 3 ? CH.white[0] : CH.fire[rv[1] >= 2 ? 7 : 5]; }
    tongues(g, SB, 26, 84, 3.4, 0.8, 1, 33);
  }
  // 천장 · 내려오는 길 · 가슴
  if (mode === 'stars') EMB.forEach((e, i) => emberMote(R, e.x, e.y + 8 + (i & 1), e, 1));
  else if (mode === 'fall') EMB.forEach((e, i) => { const t = [0.4, 0.32, 0.22, 0.48, 0.12][i], sx = e.x, sy = e.y + 8, x = sx + (HEART[0] - sx) * t, y = sy + (HEART[1] - 8 - sy) * t;
    for (let k = 1; k < 12; k++) { const q = t - k * 0.025; if (q < 0) break; const X = Math.round(sx + (HEART[0] - sx) * q), Y = Math.round(sy + (HEART[1] - 8 - sy) * q); if (R[Y]) R[Y][X] = CH[e.c[0]][Math.max(0, e.c[1] - (k > 5 ? 2 : 1))]; }
    emberMote(R, x, y, e, 1); });
  else {
    const [hx, hy] = HEART; // 가슴 안에서 피어오른 불: 턱 밑(y 80) 아래에만 · 얼굴은 빛만 받는다
    for (let y = 80; y < 90; y++) for (let x = hx - 13; x <= hx + 13; x++) { const d = Math.hypot((x - hx) / 12, (y - hy) / (y < hy ? 5 : 7)); if (d >= 1) continue;
      if (d > 0.7 && ((x + y) & 1)) continue; R[y][x] = d < 0.25 ? CH.white[0] : CH.fire[d < 0.5 ? 7 : d < 0.75 ? 6 : 4]; }
    for (const [x, y] of [[66, 66], [67, 67], [63, 50], [64, 50], [69, 59]]) { const r = REV[R[y][x]]; if (r && r[0] === 'skin') R[y][x] = CH.fire[6]; } // 볼 · 이마에 주황 하이라이트
    EMB.forEach((e, i) => { const X = hx - 4 + i * 2, Y = hy + 4 + (i & 1); R[Y][X] = CH[e.c[0]][e.c[1]]; }); // 다섯 빛깔이 가슴에서 한 점씩
  }
  return rows(g);
}

module.exports = { build() {
  const S = {};
  const PF = ['ember', 'red', 'white']; S.cu_pair_flame = panel(PF.map(pairFlame), PF, 3);
  const IR = ['reach', 'ember']; S.cu_ibel_reach = panel(IR.map(ibelReach), IR, 2);
  const EM = ['stars', 'fall', 'cross']; S.cu_embers = panel(EM.map(embersCu), EM, 3);
  return S;
} };
