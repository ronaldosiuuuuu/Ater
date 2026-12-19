'use strict';
// hr: 고해상 근접 판(640×360 이상 · 주인 규칙 「그림은 도트 수 제한 없음」)을 그리는 작은 화가.
// 모양(닫힌 다각형 · 매끈한 곡선 · 굵기가 변하는 팔다리)을 겹쳐 놓고, 모양마다 거리장으로 둥근 부피를 만든 뒤
// 빛 하나(점광 · 화혼제 불)와 반대 색의 테빛(균열 보라)으로 단계를 끊어 칠한다. 앞 모양이 뒤 모양에 닿는 자리에는 한 단계 어두운 경계,
// 인물 바깥에는 한 칸 윤곽. 칠한 뒤에는 칸 단위 붓(px · ln · dots)으로 얼굴 · 주름 · 불티를 손으로 얹는다. 난수 없음(hsh).
const core = require('./core'); const { CH, RAMPS } = core;
const hsh = require('./busts').hsh;
const REV = (() => { const m = {}; for (const k in RAMPS) for (let i = 0; i < RAMPS[k].length; i++) { const c = CH[k][i]; if (!(c in m)) m[c] = [k, i]; } return m; })();
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// 닫힌 Catmull-Rom(점들을 지나는 매끈한 테)
function sm(pts, n, open) { n = n || 6; const out = [], L = pts.length;
  const at = i => open ? pts[Math.max(0, Math.min(L - 1, i))] : pts[(i + L) % L];
  for (let i = 0; i < (open ? L - 1 : L); i++) { const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); } }
  if (open) out.push(pts[L - 1]); return out; }
// 팔다리 하나: a → b, 굵기 r0 → r1, 양쪽 배 불룩 bl · br(곧은 쪽 · 굽은 쪽), 끝은 둥글게
function limb(a, b, r0, r1, bl, br, n) { n = n || 12; const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]) || 1, u = [d[0] / L, d[1] / L], v = [-u[1], u[0]];
  const L1 = [], R1 = [];
  for (let i = 0; i <= n; i++) { const t = i / n, c = lerp(a, b, t), r = r0 + (r1 - r0) * t, s = Math.sin(Math.PI * t);
    L1.push([c[0] + v[0] * (r + (bl || 0) * s), c[1] + v[1] * (r + (bl || 0) * s)]); R1.push([c[0] - v[0] * (r + (br || 0) * s), c[1] - v[1] * (r + (br || 0) * s)]); }
  const cap = (c, r, sgn) => { const o = []; for (let k = 1; k < 8; k++) { const q = Math.PI * k / 8 - Math.PI / 2; const cx = Math.cos(q) * sgn, sy = Math.sin(q);
    o.push([c[0] + u[0] * cx * r + v[0] * sy * r * -sgn, c[1] + u[1] * cx * r + v[1] * sy * r * -sgn]); } return o; };
  return [...L1, ...cap(b, r1, 1).reverse().reverse(), ...R1.reverse(), ...cap(a, r0, -1)]; }
function HR(W, H) {
  const S = [], top = new Int32Array(W * H).fill(-1), G = Array.from({ length: H }, () => new Array(W).fill('.'));
  const inB = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const P = (x, y, m, s) => { x = Math.round(x); y = Math.round(y); if (!inB(x, y)) return; G[y][x] = m === 'k' ? 'k' : CH[m][Math.max(0, Math.min(RAMPS[m].length - 1, s))]; };
  const at = (x, y) => { x = Math.round(x); y = Math.round(y); if (!inB(x, y)) return null; return REV[G[y][x]] || (G[y][x] === 'k' ? ['k', 0] : null); };
  const bump = (x, y, n, only) => { const r = at(x, y); if (!r || r[0] === 'k' || (only && !only.includes(r[0]))) return; P(x, y, r[0], r[1] + n); };
  const ln = (a, b, fn) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])))); for (let i = 0; i <= n; i++) fn(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, i / n); };
  // 굵기 있는 붓 선(곡선 점들을 따라 · w0 → w1)
  const stroke = (pts, w0, w1, fn) => { for (let k = 0; k < pts.length - 1; k++) ln(pts[k], pts[k + 1], (x, y, t) => { const T = (k + t) / (pts.length - 1), w = w0 + (w1 - w0) * T;
    for (let dy = -Math.ceil(w); dy <= Math.ceil(w); dy++) for (let dx = -Math.ceil(w); dx <= Math.ceil(w); dx++) if (dx * dx + dy * dy <= w * w + 0.3) fn(x + dx, y + dy, T); }); };
  // 모양 하나: 다각형 pts · 재질 mat · o: { fig(인물 · 바깥 윤곽) · round(부피 반경) · tilt[nx,ny](면 기울기) · flat · line(뒤 모양과 경계) · amb · k · lift · step(고정 단계) · rim{...} · under(뒤에 깔기) · clip(fn) }
  function shape(pts, mat, o) { o = o || {}; const id = S.length;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    x0 = Math.max(0, Math.floor(x0) - 1); y0 = Math.max(0, Math.floor(y0) - 1); x1 = Math.min(W - 1, Math.ceil(x1) + 1); y1 = Math.min(H - 1, Math.ceil(y1) + 1);
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1; const mask = new Uint8Array(bw * bh);
    for (let y = y0; y <= y1; y++) { const py = y + 0.5, xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], c = pts[j]; if ((a[1] > py) !== (c[1] > py)) xs.push(a[0] + (py - a[1]) * (c[0] - a[0]) / (c[1] - a[1])); }
      xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(x0, Math.ceil(xs[k] - 0.5)); x <= Math.min(x1, Math.floor(xs[k + 1] - 0.5)); x++) { if (o.clip && !o.clip(x, y)) continue; mask[(y - y0) * bw + x - x0] = 1; } }
    const sh = { id, mat, o, x0, y0, bw, bh, mask }; S.push(sh);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (mask[(y - y0) * bw + x - x0]) { const i = y * W + x; if (o.under && top[i] >= 0) continue; top[i] = id; }
    return sh; }
  // 거리장(모양 안쪽에서 가장자리까지 · 3-4 체임퍼)
  function dist(sh) { const { bw, bh, mask } = sh, R = 999, d = new Float32Array(bw * bh);
    for (let i = 0; i < d.length; i++) d[i] = mask[i] ? R : 0;
    const g = (x, y) => (x < 0 || y < 0 || x >= bw || y >= bh) ? 0 : d[y * bw + x];
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const i = y * bw + x; if (!d[i]) continue; d[i] = Math.min(d[i], g(x - 1, y) + 1, g(x, y - 1) + 1, g(x - 1, y - 1) + 1.414, g(x + 1, y - 1) + 1.414); }
    for (let y = bh - 1; y >= 0; y--) for (let x = bw - 1; x >= 0; x--) { const i = y * bw + x; if (!d[i]) continue; d[i] = Math.min(d[i], g(x + 1, y) + 1, g(x, y + 1) + 1, g(x + 1, y + 1) + 1.414, g(x - 1, y + 1) + 1.414); }
    // 두 번 흐리게(체임퍼 계단이 가장자리에 줄무늬를 만들지 않게) — 모양 밖은 0 그대로
    for (let pass = 0; pass < 2; pass++) { const e = new Float32Array(d.length);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const i = y * bw + x; if (!mask[i]) continue; let s = 0, n = 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; s += (X < 0 || Y < 0 || X >= bw || Y >= bh) ? 0 : d[Y * bw + X]; n++; } e[i] = s / n; }
      d.set(e); }
    sh.d = d; }
  // 칠하기: L = { lights:[{x,y,z,r,s,p}], amb, rim:[{x,y,z,r,th,mat,s0,w}] }
  function paint(L) {
    for (const sh of S) dist(sh);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const id = top[y * W + x]; if (id < 0) continue; const sh = S[id], o = sh.o, m = o.mat2 ? o.mat2(x, y) || sh.mat : sh.mat, N = RAMPS[m].length;
      if (o.step != null) { P(x, y, m, typeof o.step === 'function' ? o.step(x, y) : o.step); continue; }
      const lx = x - sh.x0, ly = y - sh.y0, D = (a, b) => (a < 0 || b < 0 || a >= sh.bw || b >= sh.bh) ? 0 : sh.d[b * sh.bw + a];
      const R = o.round || 8, d = D(lx, ly), gx = D(lx + 2, ly) - D(lx - 2, ly) + 0.5 * (D(lx + 2, ly + 1) - D(lx - 2, ly + 1) + D(lx + 2, ly - 1) - D(lx - 2, ly - 1)), gy = D(lx, ly + 2) - D(lx, ly - 2) + 0.5 * (D(lx + 1, ly + 2) - D(lx + 1, ly - 2) + D(lx - 1, ly + 2) - D(lx - 1, ly - 2)), gl = Math.hypot(gx, gy) || 1;
      const t = o.flat ? 0 : Math.max(0, 1 - Math.min(d, R) / R); const e = Math.sin(t * Math.PI / 2);
      let nx = -gx / gl * e * 0.95 + (o.tilt ? o.tilt[0] : 0), ny = -gy / gl * e * 0.95 + (o.tilt ? o.tilt[1] : 0); const q = Math.min(0.97, Math.hypot(nx, ny)), qs = q / (Math.hypot(nx, ny) || 1); nx *= qs; ny *= qs; const nz = Math.sqrt(1 - q * q);
      let I = (L.amb || 0) + (o.amb || 0);
      for (const l of L.lights) { const dx = l.x - x, dy = l.y - y, dz = l.z || 30, dd = Math.hypot(dx, dy, dz); if (dd > l.r) continue; const lam = Math.max(0, (nx * dx + ny * dy + nz * dz) / dd);
        I += l.s * lam * Math.pow(1 - dd / l.r, l.p || 1.2); }
      if (o.pat) I += o.pat(x, y);
      let s = Math.floor(Math.max(0, Math.min(0.999, I / (o.k || 1))) * N) + (o.lift || 0); s = Math.max(o.min || 0, Math.min((o.max != null ? o.max : N - 1), s));
      P(x, y, m, s);
      if (o.rim !== 0) for (const r of (L.rim || [])) { if (d > (r.w || 2.2)) continue; if (r.out) { const nl = Math.hypot(nx, ny) || 1; let out = false; for (let k = 1; k <= Math.ceil((r.w || 2.2) + 1); k++) { const X2 = Math.round(x + nx / nl * k), Y2 = Math.round(y + ny / nl * k); if (!inB(X2, Y2)) { out = true; break; } const t2 = top[Y2 * W + X2]; if (t2 < 0 || !S[t2].o.fig) { out = true; break; } } if (!out) continue; } const dx = r.x - x, dy = r.y - y, dd = Math.hypot(dx, dy) || 1; if (dd > r.r) continue; const f = (nx * dx + ny * dy) / dd; if (f > (r.th || 0.45)) P(x, y, r.mat, r.s0 + (f > 0.8 && d < 1.2 ? 1 : 0)); }
    }
    // 경계: 앞 모양이 뒤 모양을 덮는 자리의 뒤 칸을 두 단계 어둡게(접힘 · 겹침)
    const dk = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = top[y * W + x]; if (a < 0) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (!inB(X, Y)) continue; const b = top[Y * W + X]; if (b <= a) continue; const sb = S[b];
        if (sb.o.line === 0 || sb.o.step != null && !sb.o.line) continue; if (sb.mat === S[a].mat && !sb.o.line) continue; dk.push([x, y, sb.o.ink ? 'k' : (sb.o.seam || 2)]); break; } }
    for (const [x, y, n] of dk) { if (n === 'k') P(x, y, 'k', 0); else bump(x, y, -n); }
    // 인물 바깥 윤곽(한 칸)
    const ol = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = top[y * W + x]; if (a >= 0 && S[a].o.fig) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (!inB(X, Y)) continue; const b = top[Y * W + X]; if (b >= 0 && S[b].o.fig && b > a) { ol.push([x, y]); break; } } }
    for (const [x, y] of ol) P(x, y, 'k', 0);
  }
  const reset = () => { S.length = 0; top.fill(-1); };
  return { W, H, G, S, top, P, at, bump, ln, stroke, shape, paint, reset, inB };
}
const panelHR = (frames, fn, fps, W, H) => ({ w: W, h: H, ax: W >> 1, ay: H, fps: fps || 2, hi: Math.round(H / 180), f: frames.map(g => g.map(r => r.join(''))), fn });
module.exports = { HR, sm, limb, lerp, hsh, panelHR, REV };
