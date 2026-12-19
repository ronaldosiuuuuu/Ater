'use strict';
// 큰 근접 판(320×180 · 화면 1배로 가득) 도우미 — cuts3(단장) · cuts4(페이 · 화혼제 · 노인 · 눈물)가 함께 쓴다.
// 방법(pixelcore): 판 = 뒤 벽 · 인물 · 앞 소품의 겹. 벽과 인물은 따로 칠한다(인물만 윤곽을 얻고, 벽은 등불에 링이 지지 않게 약한 빛만).
// 모양마다 꼴(form)을 주고 빛은 계산한다 — 손으로 찍는 것은 눈 · 입 · 눈물 · 주름 같은 작은 부품뿐.
const core = require('./core'); const { Cv, CH, RAMPS, shade } = core;
const B = require('./busts');
const W = 320, H = 180;
const REV = (() => { const m = {}; for (const k in RAMPS) for (let i = 0; i < RAMPS[k].length; i++) { const c = CH[k][i]; if (!(c in m)) m[c] = [k, i]; } return m; })();
const inB = (x, y) => y >= 0 && y < H && x >= 0 && x < W;
const P = (g, x, y, m, s) => { x = Math.round(x); y = Math.round(y); if (!inB(x, y)) return; g[y][x] = m === 'k' ? 'k' : CH[m][Math.max(0, Math.min(RAMPS[m].length - 1, s))]; };
const matOf = (g, x, y) => { x = Math.round(x); y = Math.round(y); if (!inB(x, y)) return null; return REV[g[y][x]] || null; };
const bump = (g, x, y, n, only) => { const r = matOf(g, x, y); if (!r || (only && !only.includes(r[0]))) return; P(g, x, y, r[0], r[1] + n); };
const stamp = (g, x0, y0, rows, map, only) => rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === ' ') return; const m = map[c]; if (!m) return; if (only && !only(x0 + x, y0 + y)) return; P(g, x0 + x, y0 + y, m[0], m[1]); }));
const line = (g, a, b, fn) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))); for (let i = 0; i <= n; i++) fn(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, i / n); };
const hsh = B.hsh;
// 벽 · 인물 두 겹을 칠해 합친다. wall(cv) · fig(cv)는 모양을 놓는 함수. 벽 빛은 인물 빛보다 약하게(링이 덜 진다).
function render(o) {
  const wv = new Cv(W, H, 0, 0), fv = new Cv(W, H, 0, 0);
  o.wall(wv); o.fig(fv);
  const g = B.grid(shade(wv, { L: o.L, amb: o.wallAmb != null ? o.wallAmb : o.amb - 0.06, lamps: (o.lamps || []).map(l => Object.assign({}, l, { s: l.s * (o.wallK != null ? o.wallK : 0.4) })) }));
  const F = B.grid(shade(fv, { L: o.L, amb: o.amb, lamps: o.lamps }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (F[y][x] !== '.') g[y][x] = F[y][x];
  return g;
}
// 빛 단계 경계 풀기: 재질 mats의 칸이 아래(dy) · 옆(dx) 칸과 단계가 다르면 한 줄 바둑판으로 섞는다(띠 · 링이 덜 보인다)
function soften(g, mats) {
  for (let y = H - 2; y >= 0; y--) for (let x = 0; x < W - 1; x++) { const a = matOf(g, x, y); if (!a || !mats.includes(a[0])) continue;
    const b = matOf(g, x, y + 1), c = matOf(g, x + 1, y);
    if (b && b[0] === a[0] && b[1] !== a[1] && ((x + y) & 1)) P(g, x, y, a[0], b[1]);
    else if (c && c[0] === a[0] && c[1] !== a[1] && ((x + y) & 1) && Math.abs(c[1] - a[1]) === 1) P(g, x, y, a[0], c[1]); }
}
// 눈 하나: 가운데 (x,y) · 폭 w · 높이 h · 기울기 ang · 눈동자 쏠림 look [-1..1, -1..1] · 홍채 빛깔 iris · 젖음 wet · 내려 감음 lid(0..1) · 살 재질 sk
function eye(g, x, y, o) {
  const w = o.w || 14, h = o.h || 6, a = o.ang || 0, ca = Math.cos(a), sa = Math.sin(a), sk = o.sk || 'skin';
  const lid = o.lid || 0, ir = o.ir || Math.max(2.2, h * 0.5), iris = o.iris || 'eyeU';
  const loc = (px, py) => { const dx = px + 0.5 - x, dy = py + 0.5 - y; return [dx * ca + dy * sa, -dx * sa + dy * ca]; };
  const top = u => -h / 2 * Math.sqrt(Math.max(0, 1 - (2 * u / w) ** 2)) * (1 - 0.15 * Math.sign(u) * (o.tear || 0)) + lid * h;
  const bot = u => h / 2 * Math.sqrt(Math.max(0, 1 - (2 * u / w) ** 2)) * 0.8;
  const ix = (o.look ? o.look[0] : 0) * (w / 2 - ir - 0.5), iy = (o.look ? o.look[1] : 0) * (h / 2 - 0.6);
  const R = Math.ceil(w / 2 + 3);
  for (let py = Math.floor(y - R); py <= y + R; py++) for (let px = Math.floor(x - R); px <= x + R; px++) {
    const [u, v] = loc(px, py); if (Math.abs(u) > w / 2 + 1) continue;
    const t = top(u), b = bot(u);
    if (v >= t - 1.6 && v < t && Math.abs(u) < w / 2 + 0.5) { P(g, px, py, 'k', 0); continue; } // 윗눈꺼풀 선(두 칸)
    if (v >= t && v <= b && Math.abs(u) <= w / 2) {
      const di = Math.hypot(u - ix, v - iy);
      if (di <= ir * 0.42) P(g, px, py, 'k', 0);
      else if (di <= ir) P(g, px, py, iris, v < iy - ir * 0.2 ? 0 : 1);
      else if (v < t + 1.2) P(g, px, py, 'ashc', o.scl ? 1 : 2); else if (o.scl) P(g, px, py, o.scl[0], o.scl[1] + (u > w * 0.2 || v > b - 1 ? -1 : 0)); else P(g, px, py, 'white', 0); // 윗눈꺼풀 그늘 · 흰자(scl = 어두운 판에서 덜 하얗게)
      continue; }
    if (v > b && v <= b + 1.2 && Math.abs(u) < w / 2 - 1) { if (o.wet) P(g, px, py, 'tblue', 3); else bump(g, px, py, -1, [sk]); }
  }
  if (!o.dull && lid < 0.7) { const hx = x + (ix + ir * 0.35) * ca - (iy - ir * 0.4) * sa, hy = y + (ix + ir * 0.35) * sa + (iy - ir * 0.4) * ca; P(g, hx, hy, 'white', 0); if (w >= 14) P(g, hx + 1, hy, 'white', 0); }
}
// 눈물 줄기: 점들을 따라(위 밝고 아래 방울)
const tearRun = (g, pts) => { for (let k = 0; k < pts.length - 1; k++) line(g, pts[k], pts[k + 1], (x, y) => P(g, x, y, 'tblue', ((x + y) & 3) ? 2 : 3)); const e = pts[pts.length - 1]; stamp(g, e[0] - 1, e[1], [' a ', 'aba', ' a '], { a: ['tblue', 2], b: ['tblue', 4] }); };
// 벽: 거친 바위 덩이
function rockWall(cv, seed, cw, chh) { cw = cw || 18; chh = chh || 14;
  cv.poly([[-2, -2], [W + 2, -2], [W + 2, H + 2], [-2, H + 2]], 'rock', { form: 'flat', noOutline: 1, noLine: 1, amb: 0.05, k: 1.6,
    pat: c => { const x = c.px | 0, y = c.py | 0, bx = Math.floor(x / cw), yy = y + (bx & 1) * (chh >> 1), by = Math.floor(yy / chh); return (hsh(bx, by, seed) > 0.5 ? 0 : -1) + (yy % chh === 0 || x % cw === 0 ? -1 : 0); } }); }
const panel = (f, fn, fps) => ({ w: W, h: H, ax: W >> 1, ay: H, fps: fps || 2, f: f.map(g => g.map(r => r.join(''))), fn });
module.exports = { W, H, REV, P, matOf, bump, stamp, line, hsh, render, soften, eye, tearRun, rockWall, panel, Cv, CH, RAMPS };
