'use strict';
// 잃은 몸(B6 · 3차): 울란 그림마다 같은 크기 · 같은 발 자리 · 같은 장 수의 「덧그림」 둘을 만든다 — 바뀌는 칸만 칠하고 나머지는 빈칸.
//   <열쇠>_ie = 왼쪽 귀를 잃음: 정수리에서 귀를 지나 턱 뒤로 감은 때 묻은 붕대(머리 꼴을 따라 칠한다 · 귀 자리에 검붉게 밴 얼룩)
//   <열쇠>_il = 다리를 잃음: 무릎을 두 줄로 감은 붕대(다리 꼴을 따라 · 앞쪽에 얼룩 한 점)
// 화면은 몸 그림을 그린 바로 뒤 같은 자리 · 같은 face · 같은 장으로 덧그린다. 윤곽(k)은 건드리지 않아 실루엣이 그대로다.
const { CH, PAL } = require('./core');
const lum = c => { const h = PAL[c]; if (!h) return 0; return (0.3 * parseInt(h.slice(1, 3), 16) + 0.55 * parseInt(h.slice(3, 5), 16) + 0.15 * parseInt(h.slice(5, 7), 16)) / 255; };
const ON = (f, x, y) => y >= 0 && y < f.length && x >= 0 && x < f[0].length && f[y][x] !== '.';
const BODY = (f, x, y) => ON(f, x, y) && f[y][x] !== 'k';
function earFrame(f, e) {
  const H = f.length, W = f[0].length, o = Array.from({ length: H }, () => Array(W).fill('.'));
  if (!e) return o.map(r => r.join(''));
  const ex = e[0] + 0.5, ey = e[1] + 0.5;
  // 귀 높이를 둘러 감은 띠(두 칸 · 앞쪽이 조금 올라간다): 뒤통수 윤곽부터 귀 앞 두 칸까지 — 눈 · 얼굴은 덮지 않는다
  const lineY = x => ey - 0.6 - (x + 0.5 - ex) * 0.28;
  const inBand = (x, y) => { const d = y + 0.5 - lineY(x); return d >= -1.0 && d < 1.0 && x + 0.5 >= ex - 5 && x + 0.5 <= ex + 2.6; };
  let back = null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!BODY(f, x, y) || !inBand(x, y)) continue;
    const top = y + 0.5 < lineY(x), edgeB = !BODY(f, x - 1, y);
    let s = top ? 3 : 2; if (x + 0.5 > ex + 1.2) s--; if (edgeB) s = top ? 2 : 1;
    o[y][x] = CH.dust[s]; if (edgeB && !top && (!back || x < back[0])) back = [x, y];
  }
  // 뒤로 늘어진 끝 두 칸(바람 없이 아래로)
  if (back) for (const [dx, dy] of [[-1, 1], [-1, 2]]) { const x = back[0] + dx, y = back[1] + dy; if (x >= 0 && y < H && !ON(f, x, y)) o[y][x] = CH.dust[1]; }
  // 귀 자리: 검붉게 밴 얼룩
  const bx = Math.round(e[0]), by = Math.round(e[1]);
  for (const [x, y, s] of [[bx, by, 1], [bx + 1, by, 2], [bx, by - 1, 2]]) if (y >= 0 && o[y] && o[y][x] !== '.') o[y][x] = CH.coat[s];
  return o.map(r => r.join(''));
}
function legFrame(f, k) {
  const H = f.length, W = f[0].length, o = Array.from({ length: H }, () => Array(W).fill('.'));
  if (!k) return o.map(r => r.join(''));
  const kx = Math.round(k[0]), ky = Math.round(k[1]);
  for (const [yy, top] of [[ky - 1, 1], [ky + 1, 0]]) {
    // 무릎 줄을 따라 이어진 다리 칸(무릎에서 양옆으로 윤곽까지 · 3칸 안)
    if (!BODY(f, kx, yy)) continue; let a = kx, b = kx;
    while (a - 1 >= kx - 3 && BODY(f, a - 1, yy)) a--; while (b + 1 <= kx + 3 && BODY(f, b + 1, yy)) b++;
    for (let x = a; x <= b; x++) { let s = top ? 2 : 1; if (x === a) s++; if (x === b) s = Math.max(1, s - 1); o[yy][x] = CH.dust[Math.min(3, s)]; }
  }
  // 두 줄 사이(무릎 줄)는 피가 밴 틈 한 점만 · 나머지는 바지 그대로(감은 붕대 두 겹으로 읽힌다)
  if (BODY(f, kx + 1, ky) && o[ky - 1][kx + 1] !== '.') o[ky][kx + 1] = CH.coat[2];
  return o.map(r => r.join(''));
}
// 설정 바로잡기(조율자 · 대본 확인): 단절은 몸을 자르거나 다치게 하지 않는다 — 귀는 소리를 잃을 뿐, 왼팔은 피 없이 늘어지고, 오른다리는 말을 듣지 않을 뿐이다.
// 그래서 붕대 · 얼룩 · 무릎 감개는 모두 뺐다(주인이 싫어한 「얼굴 · 무릎에 붙은 것」). 열쇠(_ne · _nl · _nel)는 화면이 찾으니 남기되 몸 그림과 똑같다.
// 잃은 것은 몸짓(늘어진 팔 · 끄는 다리)과 소리로만 보인다.
const NO_MARK = true;
function build(S) {
  const out = {};
  for (const n in S) { const s = S[n]; if (!/^ulan_/.test(n) || !(s.ear || s.knee)) continue;
    const pick = (A, i) => !A ? null : Array.isArray(A[0]) ? A[Math.min(A.length - 1, i)] : A;
    const mk = (fn, A) => ({ w: s.w, h: s.h, ax: s.ax, ay: s.ay, fps: s.fps, f: s.f.map((f, i) => fn(f, pick(A, i))) });
    const blank = f => f.map(r => '.'.repeat(r.length));
    if (s.ear) out[n + '_ie'] = mk(NO_MARK ? blank : earFrame, s.ear);
    if (s.knee) out[n + '_il'] = mk(NO_MARK ? blank : legFrame, s.knee);
    // BOSS가 쓰는 통째 그림: 몸 + 덧그림을 합친 것(같은 크기 · 발 자리 · 장 · 이름표 자리)
    const merge = (...ov) => { const c = Object.assign({}, s, { base: n }); c.f = s.f.map((rowsF, i) => rowsF.map((row, y) => row.split('').map((ch, x) => { let r = ch; for (const O of ov) if (O) { const q = O.f[i][y][x]; if (q !== '.') r = q; } return r; }).join(''))); return c; };
    const E = out[n + '_ie'], L = out[n + '_il'];
    if (/_n(e|l|el)$/.test(n) || S[n].pose) continue; // 몸짓 판(pose:1)은 그대로 둔다
    if (E) out[n + '_ne'] = merge(E);
    if (L && !S[n + '_nl']) out[n + '_nl'] = merge(L);
    if ((E || L) && !S[n + '_nel']) out[n + '_nel'] = merge(E, L);
  }
  if (!process.env.JY_OVERLAY) for (const k in out) if (/_i[el]$/.test(k)) delete out[k]; // 통째 그림만 싣는다(덧그림은 크기만 늘린다)
  return out;
}
module.exports = { build };
