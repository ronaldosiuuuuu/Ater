'use strict';
// 실루엣 + 테빛 화가(리메이크 2단계 · 주인 결정 1): 큰 그림(근접 판 · 대화 얼굴 · 제목)은 몸 · 얼굴 대부분을 거의 검은 덩어리로 두고,
// 형태는 불(화혼제 · 횃불 · 불티)이나 균열의 보라에서 오는 강한 테빛과 큰 값 덩어리 두세 개로만 말한다.
// 얼굴은 빛이 닿는 몇 칸(눈 반짝 · 악문 이 · 땀 · 눈물 줄)만 손으로 찍는다(stamp).
//
// 쓰는 법: const p = new Sil(W, H); 모양은 320×180 「설계 칸」으로 적는다(p.S = W/320 배로 찍힌다).
//   p.fill(색)                          바탕
//   p.glow(x, y, r, 램프, 위 단, 아래 단, o)  띠로 끊은 둥근 번짐(경계에서만 고정 무늬 디더)
//   p.shape(점들, 색, o)                 겹 하나(앞에 그린 것이 뒤). o.smooth(곡선) · o.rim(받을 빛 이름 목록 · false) · o.air(테빛을 가리지 않는 모양)
//   p.stroke(점들, 굵기0, 굵기1, 색, o)    가늘어지는 획(실 · 머리칼 · 날의 날카로운 끝) — 모양 하나로 등록된다
//   p.light({...}) 뒤 p.rims()           빛마다: 방향빛 {d:[x,y]} 또는 점빛 {x,y,r} · 램프 · 위 단 top · 굵기 w(설계 칸) · 둘째 띠 w2
//   p.flame(...) · p.embers(...)          불(결정적 잡음 hsh만 · Math.random 없음)
//   p.stamp(x, y, 줄들, 뜻)               손으로 찍는 칸(출력 칸 그대로 · 배율과 상관없이 정확히 그 칸)
//   p.rows()                             표에 넣을 글자 줄
// 색은 [램프, 단] (pal2.js의 R2 램프 · 월드 그림과 같은 빛깔이라 팔레트 글자가 늘지 않는다).
const core = require('./core');
const { R2 } = require('./pal2');
const RN = Object.keys(R2); const RI = {}; RN.forEach((n, i) => { RI[n] = i; });
for (const m of RN) if (!core.RAMPS['w2_' + m]) core.RAMPS['w2_' + m] = R2[m];
const enc = c => (c == null ? -1 : RI[c[0]] * 8 + Math.max(0, Math.min(R2[c[0]].length - 1, c[1])));
const ramp = v => RN[v >> 3], step = v => v & 7;

// 결정적 잡음
function hsh(x, y, s = 0) { let h = (x | 0) * 374761393 + (y | 0) * 668265263 + (s | 0) * 2147483647; h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vn(x, y, s = 0) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hsh(ix, iy, s), b = hsh(ix + 1, iy, s), c = hsh(ix, iy + 1, s), d = hsh(ix + 1, iy + 1, s); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; }
function fbm(x, y, s = 0, o = 3) { let t = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { t += vn(x * f, y * f, s + i * 17) * a; n += a; a *= 0.5; f *= 2; } return t / n; }
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];

// 닫힌 Catmull-Rom 곡선(점마다 지나간다) · 열린 곡선
function crs(pts, closed = true, n = 10) {
  const o = [], N = pts.length, P = i => closed ? pts[(i + N) % N] : pts[Math.max(0, Math.min(N - 1, i))];
  const segs = closed ? N : N - 1;
  for (let i = 0; i < segs; i++) { const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t;
      o.push([0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]); } }
  if (!closed) o.push(pts[N - 1]);
  return o;
}
// 점 표 쓰기: 'M' 없이 [x,y] · ['s',x,y](부드러운 점) — 각진 점과 곡선 점을 섞는다
// 각진 점은 그대로, 's' 점이 이어지는 구간은 곡선으로 메운다
function path(spec, closed = true) {
  const pts = spec.map(p => (p[0] === 's' ? { p: [p[1], p[2]], s: 1 } : { p: [p[0], p[1]], s: 0 }));
  if (!pts.some(q => q.s)) return pts.map(q => q.p);
  const o = [], N = pts.length;
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const a = pts[i], b = pts[(i + 1) % N];
    if (!a.s && !b.s) { o.push(a.p); continue; }
    const p0 = pts[(i - 1 + N) % N].p, p3 = pts[(i + 2) % N].p;
    const q0 = a.s ? p0 : a.p, q3 = b.s ? p3 : b.p;
    for (let k = 0; k < 8; k++) { const t = k / 8, t2 = t * t, t3 = t2 * t, A = a.p, B = b.p;
      o.push([0.5 * (2 * A[0] + (-q0[0] + B[0]) * t + (2 * q0[0] - 5 * A[0] + 4 * B[0] - q3[0]) * t2 + (-q0[0] + 3 * A[0] - 3 * B[0] + q3[0]) * t3),
        0.5 * (2 * A[1] + (-q0[1] + B[1]) * t + (2 * q0[1] - 5 * A[1] + 4 * B[1] - q3[1]) * t2 + (-q0[1] + 3 * A[1] - 3 * B[1] + q3[1]) * t3)]); }
  }
  if (!closed) o.push(pts[N - 1].p);
  return o;
}

class Sil {
  constructor(W, H, o = {}) {
    this.W = W; this.H = H; this.S = o.S || W / 320;
    this.c = new Int16Array(W * H).fill(-1);   // 빛깔(램프*8+단)
    this.id = new Int32Array(W * H);            // 모양 번호(0 = 바탕) · 큰 번호가 앞
    this.sh = [null]; this.L = {}; this.nr = o.nr || 1.4;
  }
  X(v) { return v * this.S; }
  set(x, y, c) { if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; this.c[y * this.W + x] = typeof c === 'number' ? c : enc(c); }
  get(x, y) { if (x < 0 || y < 0 || x >= this.W || y >= this.H) return -1; return this.c[y * this.W + x]; }
  fill(c) { this.c.fill(enc(c)); this.id.fill(0); }
  // 띠 번짐: 가운데 위 단 hi → 가장자리 lo. o.only(x,y,i) → 그 칸만 · o.n 띠 수 · o.ex 지수 · o.sx · sy(납작) · o.dz 디더 폭
  glow(x, y, r, rp, hi, lo, o = {}) {
    const S = this.S, cx = x * S, cy = y * S, R = r * S, sx = o.sx || 1, sy = o.sy || 1, n = hi - lo + 1, ex = o.ex || 1.4, dz = o.dz == null ? 0.22 : o.dz;
    const x0 = Math.max(0, Math.floor(cx - R * sx)), x1 = Math.min(this.W - 1, Math.ceil(cx + R * sx)), y0 = Math.max(0, Math.floor(cy - R * sy)), y1 = Math.min(this.H - 1, Math.ceil(cy + R * sy));
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      const i = yy * this.W + xx; if (o.bg !== false && this.id[i] && !this.sh[this.id[i]].air) continue; if (o.only && !o.only(xx, yy, i)) continue;
      let d = Math.hypot((xx + 0.5 - cx) / sx, (yy + 0.5 - cy) / sy) / R; if (o.warp) d += o.warp(xx / S, yy / S); if (d >= 1) continue;
      let v = Math.pow(1 - d, ex) * n, b = Math.floor(v), f = v - b;
      if (f > 1 - dz && bay(xx, yy) < (f - (1 - dz)) / dz) b++;
      if (b <= 0) continue; const s = lo + b - 1; const cur = this.c[i]; if (cur >= 0 && ramp(cur) === 'ember' && rp !== 'ember') continue;
      if (o.over || cur < 0 || ramp(cur) !== rp || step(cur) < s) this.c[i] = enc([rp, Math.min(hi, s)]);
    }
  }
  // 고른 빛 판 하나: 안쪽(r*k0까지)은 한 단 lit로 평평하게, 그 밖에서 r까지는 순서 디더(4×4) 한 띠로만 사그라든다 — 동심원 띠가 생기지 않는다.
  //   o.sx · sy(납작) · o.k0(평평한 안쪽 몫) · o.only · o.bg(false면 모양 위에도) · o.warp(가장자리를 흔든다)
  soft(x, y, r, rp, lit, o = {}) {
    const S = this.S, cx = x * S, cy = y * S, R = r * S, sx = o.sx || 1, sy = o.sy || 1, k0 = o.k0 == null ? 0.55 : o.k0, v = enc([rp, lit]);
    const x0 = Math.max(0, Math.floor(cx - R * sx)), x1 = Math.min(this.W - 1, Math.ceil(cx + R * sx)), y0 = Math.max(0, Math.floor(cy - R * sy)), y1 = Math.min(this.H - 1, Math.ceil(cy + R * sy));
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      const i = yy * this.W + xx; if (o.bg !== false && this.id[i] && !this.sh[this.id[i]].air) continue; if (o.only && !o.only(xx, yy, i)) continue;
      let d = Math.hypot((xx + 0.5 - cx) / sx, (yy + 0.5 - cy) / sy) / R; if (o.warp) d += o.warp(xx / S, yy / S); if (d >= 1) continue;
      if (d > k0 && bay(xx, yy) < (d - k0) / (1 - k0)) continue;
      const cur = this.c[i]; if (cur >= 0 && ramp(cur) === 'ember' && rp !== 'ember') continue; if (cur >= 0 && ramp(cur) === rp && step(cur) >= lit) continue; this.c[i] = v;
    }
  }
  // 모양 하나(겹). pts는 설계 칸 점(곡선 표 path()의 결과 또는 그냥 점)
  shape(pts, c, o = {}) {
    const S = this.S, P = (o.raw ? pts : pts).map(p => [p[0] * S, p[1] * S]);
    const id = this.sh.length; this.sh.push(Object.assign({ c: enc(c), rim: o.rim == null ? true : o.rim, air: !!o.air }, o));
    let y0 = 1e9, y1 = -1e9; for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    y0 = Math.max(0, Math.floor(y0)); y1 = Math.min(this.H - 1, Math.ceil(y1)); const v = enc(c);
    for (let y = y0; y <= y1; y++) { const yc = y + 0.5, xs = [];
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > yc) !== (b[1] > yc)) xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) { const xa = Math.max(0, Math.round(xs[k])), xb = Math.min(this.W - 1, Math.round(xs[k + 1]) - 1);
        for (let x = xa; x <= xb; x++) { const i = y * this.W + x; if (o.clip && !o.clip(x, y, i)) continue; this.c[i] = o.paint ? enc(o.paint(x / S, y / S, x, y)) : v; this.id[i] = id; } } }
    return id;
  }
  // 곡선으로 적은 모양: spec는 path() 꼴
  blob(spec, c, o = {}) { return this.shape(path(spec, true), c, o); }
  // 가늘어지는 획: 열린 점 목록 · 굵기는 설계 칸(최소 출력 1칸)
  stroke(spec, w0, w1, c, o = {}) {
    const pts = Array.isArray(spec[0]) && spec[0][0] === 's' || o.curve ? path(spec, false) : spec;
    const L = [], R = []; let tot = 0; const seg = [0]; for (let i = 1; i < pts.length; i++) { tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(tot); }
    const minw = 0.5 / this.S;
    for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const t = tot ? seg[i] / tot : 0, w = Math.max(minw, (w0 + (w1 - w0) * (o.ease ? o.ease(t) : t)) / 2); L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]); }
    return this.shape(L.concat(R.reverse()), c, o);
  }
  ell(x, y, rx, ry, c, o = {}) { const p = []; const a = o.ang || 0; for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2, ex = Math.cos(t) * rx, ey = Math.sin(t) * ry; p.push([x + ex * Math.cos(a) - ey * Math.sin(a), y + ex * Math.sin(a) + ey * Math.cos(a)]); } return this.shape(p, c, o); }
  light(name, L) { this.L[name] = L; }
  // 테빛: 빛 쪽으로 몇 칸 안에 「뒤의 것(더 작은 번호) · 바탕 · air」이 있으면 그 가장자리가 빛을 받는다.
  // 가장자리의 바깥 방향(법선)이 빛을 얼마나 마주 보는가로 굵기가 가늘어진다(마주 보는 곳은 굵게 · 비스듬한 곳은 가늘게 사라진다).
  // L.outer: 바탕(또는 air)에 닿은 바깥 윤곽만 빛난다(겹친 안쪽 가장자리는 빛나지 않는다)
  rims(names) {
    const W = this.W, H = this.H, S = this.S, out = new Int16Array(this.c);
    const lights = (names || Object.keys(this.L)).map(n => Object.assign({ n }, this.L[n]));
    const NR = Math.max(2, Math.round(this.nr * S)), OFF = []; for (let b = -NR; b <= NR; b++) for (let a = -NR; a <= NR; a++) if (a * a + b * b <= NR * NR && (a || b)) OFF.push([a, b]);
    const open = (sid, qx, qy, outer) => { if (qx < 0 || qy < 0 || qx >= W || qy >= H) return true; const q = this.id[qy * W + qx]; if (q === sid) return false; if (q && this.sh[sid].g && this.sh[q].g === this.sh[sid].g) return false; if (!q || this.sh[q].air) return true; if (outer) return false; return q < sid; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, sid = this.id[i]; if (!sid) continue; const sh = this.sh[sid]; if (!sh.rim) continue; if (this.c[i] >= 0 && ramp(this.c[i]) === 'ember') continue;
      let best = out[i], bs = -1, nrm = null;
      for (const L of lights) {
        if (sh.rim !== true && !sh.rim.includes(L.n)) continue;
        let dx, dy, I = 1;
        if (L.d) { dx = L.d[0]; dy = L.d[1]; }
        else { dx = L.x * S - x; dy = L.y * S - y; const d = Math.hypot(dx, dy); I = Math.max(0, 1 - d / (L.r * S)); if (I <= 0) continue; I = Math.pow(I, L.p || 0.7); }
        const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        const wMax = Math.max(L.w || 2, L.w2 || 0) * S * (sh.rw || 1);
        let k = 0;
        for (let s = 1; s <= wMax + 0.5; s++) { const qx = Math.round(x + dx * s), qy = Math.round(y + dy * s), q = qx < 0 || qy < 0 || qx >= W || qy >= H ? 0 : this.id[qy * W + qx];
          if (q === sid || q && sh.g && this.sh[q].g === sh.g) continue; if (open(sid, qx, qy, L.outer)) k = s; break; }
        if (!k) continue;
        if (!nrm) { let sx = 0, sy = 0; for (const [a, b] of OFF) if (open(sid, x + a, y + b, false)) { sx += a; sy += b; } const l = Math.hypot(sx, sy); nrm = l ? [sx / l, sy / l] : [0, 0]; }
        const face = nrm[0] * dx + nrm[1] * dy, fk = Math.max(0, Math.min(1, (face - (L.cut == null ? 0.25 : L.cut)) / (1 - (L.cut == null ? 0.25 : L.cut))));
        if (fk <= 0) continue;
        const w = (L.w || 2) * S * (sh.rw || 1) * (L.I ? 1 : (0.35 + 0.65 * I)) * Math.pow(fk, L.fp || 0.6), w2 = (L.w2 || 0) * S * (sh.rw || 1) * Math.pow(fk, 0.5);
        let st;
        if (k <= w) { const top = (sh.top != null ? sh.top : L.top), fall = L.fall == null ? 1 : L.fall; st = Math.round(top - (k - 1) / Math.max(1, w / (L.bands || 2)) * fall - (1 - I) * (L.dim || 2) - (1 - fk) * (L.fdim == null ? 1 : L.fdim)); }
        else if (k <= w2) st = L.mid != null ? L.mid - Math.round((1 - I) * 1.5) : -1; else continue;
        const rp = sh.ramps && sh.ramps[L.n] || L.ramp;
        if (st < (L.lo || 1)) continue;
        if (st > bs) { bs = st; best = enc([rp, st]); }
      }
      if (bs >= 0) out[i] = best;
    }
    this.c = out;
  }
  // 불길: 바닥 (x,y)에서 위쪽(ang 방향)으로 h 높이 · w 너비 · seed · 시간 t
  flame(x, y, w, h, o = {}) {
    const S = this.S, ang = o.ang || 0, ca = Math.cos(ang), sa = Math.sin(ang), t = o.t || 0, sd = o.seed || 1, hiS = o.hi == null ? 6 : o.hi;
    const R = Math.max(w, h) * S * 1.2, cx = x * S, cy = y * S;
    for (let yy = Math.floor(cy - R); yy <= cy + R; yy++) for (let xx = Math.floor(cx - R); xx <= cx + R; xx++) {
      if (xx < 0 || yy < 0 || xx >= this.W || yy >= this.H) continue;
      const lx = (xx + 0.5 - cx) / S, ly = (yy + 0.5 - cy) / S; const u = lx * ca + ly * sa, v = -(-lx * sa + ly * ca); // v = 위로
      if (v < -w * 0.25 || v > h) continue; const k = v / h;
      const n = fbm(u / (w * 0.5) * 1.3 + sd * 3, (v - t * h * 1.6) / (w * 0.6), sd, 3);
      const half = w * 0.5 * (1 - Math.pow(Math.max(0, k), 0.8)) * (0.65 + 0.7 * n) * (v < 0 ? Math.sqrt(Math.max(0, 1 + v / (w * 0.25))) : 1);
      const a = Math.abs(u + Math.sin(k * 5 + t * 7 + sd) * w * 0.12 * k) / Math.max(0.01, half); if (a >= 1) continue;
      const heat = (1 - a) * (1 - k * 0.85) + n * 0.25; let s = heat > 0.78 ? hiS : heat > 0.6 ? hiS - 1 : heat > 0.42 ? hiS - 2 : heat > 0.26 ? hiS - 3 : hiS - 4;
      if (o.cool) s -= o.cool; if (s < 1) continue;
      const i = yy * this.W + xx; const cur = this.c[i]; if (o.under && this.id[i] && !this.sh[this.id[i]].air) continue;
      if (cur < 0 || ramp(cur) !== 'ember' || step(cur) < s) this.c[i] = enc(['ember', Math.min(6, s)]); if (o.id) this.id[i] = 0;
    }
  }
  // 불 띠: 원천 선(src · 설계 칸 점들) 위로 up 방향으로 오르는 불. 높이 h(s, 0..1) · 잡음이 혀를 가른다(pixelfx 식: 굵은 잡음을 위로 흘린다)
  // o.up [x,y] 오르는 쪽 · o.t 시간 · o.seed · o.hi 가장 뜨거운 단 · o.sc 잡음 크기(설계 칸) · o.base 원천 아래로 감싸는 두께
  fire(src, h, o = {}) {
    const S = this.S, up = o.up || [0, -1], ul = Math.hypot(up[0], up[1]), U = [up[0] / ul, up[1] / ul], Pp = [-U[1], U[0]];
    const seg = []; let tot = 0; for (let i = 1; i < src.length; i++) { const l = Math.hypot(src[i][0] - src[i - 1][0], src[i][1] - src[i - 1][1]); seg.push([src[i - 1], src[i], tot, l]); tot += l; }
    const hm = typeof h === 'number' ? () => h : h, HM = Math.max(...src.map((_, i) => hm(i / (src.length - 1)))) * 1.1;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of src) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    x0 = Math.max(0, Math.floor((x0 - HM) * S)); x1 = Math.min(this.W - 1, Math.ceil((x1 + HM) * S)); y0 = Math.max(0, Math.floor((y0 - HM) * S)); y1 = Math.min(this.H - 1, Math.ceil((y1 + HM) * S));
    const t = o.t || 0, sd = o.seed || 1, hi = o.hi == null ? 6 : o.hi, sc = o.sc || 7, base = o.base == null ? 1.5 : o.base, side = o.side || 0.6;
    for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
      const X = (xx + 0.5) / S, Y = (yy + 0.5) / S; let bv = 1e9, bs = -1;
      // 칸에서 up 반대쪽으로 곧게 내려 원천 선과 만나는 자리(높이 v · 원천 위 자리 s)
      for (const [a, b, st, l] of seg) { const dx = b[0] - a[0], dy = b[1] - a[1], det = dx * U[1] - dy * U[0]; if (Math.abs(det) < 1e-6) continue;
        const rx = X - a[0], ry = Y - a[1], k = (rx * U[1] - ry * U[0]) / det, v = (dx * ry - dy * rx) / det;
        if (k < -0.02 || k > 1.02) continue; if (v < -base || v > HM) continue; if (Math.abs(v) < Math.abs(bv)) { bv = v; bs = (st + l * Math.max(0, Math.min(1, k))) / tot; } }
      if (bs < 0) continue; const hh = hm(bs); if (bv > hh * 1.2) continue;
      const along = bs * tot, endf = Math.min(bs, 1 - bs) * tot;
      const n = fbm(along / sc + sd * 7, (bv + t * hh * 2.2) / (sc * 2.4), sd, 3), n2 = vn(along / (sc * 0.4) + sd, (bv + t * hh * 3) / (sc * 0.9), sd + 9);
      const hv = Math.max(0, bv) / hh;
      let heat = bv < 0 ? 1 - (-bv / base) * 0.35 : Math.pow(1 - Math.min(1, hv), 0.55) * 1.3;
      heat -= (n * 0.9 + n2 * 0.35 - 0.38) * (0.5 + 0.7 * Math.min(1, hv * 1.4)) + Math.max(0, 1 - endf / (side * 10)) * 0.5;
      let s = heat > 0.98 ? hi : heat > 0.72 ? hi - 1 : heat > 0.47 ? hi - 2 : heat > 0.3 ? hi - 3 : heat > 0.16 ? hi - 4 : -1;
      if (s < 1) continue; const i = yy * this.W + xx; if (o.under && this.id[i] && !this.sh[this.id[i]].air) continue; const cur = this.c[i];
      if (cur < 0 || ramp(cur) !== 'ember' || step(cur) < s) this.c[i] = enc(['ember', Math.min(6, s)]);
    }
  }
  // 불티: n개 · 영역 [x0,y0,x1,y1] · 크기(설계 칸) · seed — 큰 것은 + 꼴, 작은 것은 한 점
  embers(n, box, o = {}) {
    for (let i = 0; i < n; i++) { const r1 = hsh(i, 1, o.seed || 7), r2 = hsh(i, 2, o.seed || 7), r3 = hsh(i, 3, o.seed || 7);
      const x = Math.round((box[0] + (box[2] - box[0]) * r1) * this.S), y = Math.round((box[1] + (box[3] - box[1]) * r2) * this.S);
      if (o.keep && !o.keep(x / this.S, y / this.S)) continue;
      const big = r3 > (o.big == null ? 0.8 : o.big), m = Math.max(1, Math.round(this.S * (o.k || 0.5)));
      const top = r3 > 0.93 ? 5 : r3 > 0.6 ? 4 : 3;
      for (let a = 0; a < m; a++) for (let b = 0; b < m; b++) this.set(x + a, y + b, [o.ramp || 'ember', top]);
      if (big) for (const [dx, dy] of [[-1, 0], [m, 0], [0, -1], [0, m]]) for (let a = 0; a < m; a++) this.set(x + (dx < 0 ? -1 : dx) + (dx === 0 ? a : 0), y + (dy < 0 ? -1 : dy) + (dy === 0 ? a : 0), [o.ramp || 'ember', top - 2]);
    }
  }
  // 손으로 찍는 칸: 줄 글자 → 뜻(글자: [램프,단] | null) · (x,y)는 설계 칸이지만 칸 하나 = 출력 칸 하나 · o.k 배로 키움
  stamp(x, y, rows, map, o = {}) {
    const k = o.k || 1, X0 = Math.round(x * this.S), Y0 = Math.round(y * this.S);
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch === '.' || ch === ' ') continue; const c = map[ch]; if (!c) continue;
      for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const px = X0 + (o.flip ? (r.length - 1 - i) : i) * k + a, py = Y0 + j * k + b; if (o.inside && !o.inside(px, py)) continue; this.set(px, py, c); } } });
  }
  // 칸마다 바꿈 fn(x,y,i,c) → 새 빛깔 | undefined
  each(fn, box) { const S = this.S, x0 = box ? Math.max(0, Math.floor(box[0] * S)) : 0, y0 = box ? Math.max(0, Math.floor(box[1] * S)) : 0, x1 = box ? Math.min(this.W - 1, Math.ceil(box[2] * S)) : this.W - 1, y1 = box ? Math.min(this.H - 1, Math.ceil(box[3] * S)) : this.H - 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * this.W + x, r = fn(x, y, i, this.c[i]); if (r !== undefined) this.c[i] = typeof r === 'number' ? r : enc(r); } }
  // 외톨이 칸 정리: 위아래 · 좌우 이웃이 모두 같은 다른 색이면 그 색으로
  clean(passes = 1) { const W = this.W, H = this.H; for (let p = 0; p < passes; p++) { const o = new Int16Array(this.c);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!this.id[i]) continue; const a = this.c[i - 1], b = this.c[i + 1], u = this.c[i - W], d = this.c[i + W];
      if (a === b && u === d && a === u && a !== this.c[i]) o[i] = a; else if (a === b && a !== this.c[i] && u !== this.c[i] && d !== this.c[i] && (u === a || d === a)) o[i] = a; }
    this.c = o; } }
  rows() { const out = []; for (let y = 0; y < this.H; y++) { let r = ''; for (let x = 0; x < this.W; x++) { const v = this.c[y * this.W + x]; r += v < 0 ? '.' : core.chOf('w2_' + ramp(v), step(v)); } out.push(r); } return out; }
  rgba() { const b = Buffer.alloc(this.W * this.H * 4); for (let i = 0; i < this.W * this.H; i++) { const v = this.c[i]; if (v < 0) continue; const [r, g, bb] = core.hex(R2[ramp(v)][step(v)]); b[i * 4] = r; b[i * 4 + 1] = g; b[i * 4 + 2] = bb; b[i * 4 + 3] = 255; } return b; }
  mask(id) { return (x, y) => this.id[y * this.W + x] === id; }
}

// ── 검토 판: 1배 · 1/4 회색(스퀸트) · 실루엣 채움(모양이 있는 칸 = 검정) · 가장 밝은 칸 표시 ──
function review(list, file, o = {}) {
  // list: [{name, p:Sil}]
  const sc = o.sc || 1; const cols = [];
  for (const it of list) { const p = it.p, W = p.W, H = p.H; const g = Buffer.alloc(W * H * 4), s = Buffer.alloc(W * H * 4), c = p.rgba();
    let bi = 0, bv = -1; for (let i = 0; i < W * H; i++) { const l = 0.3 * c[i * 4] + 0.59 * c[i * 4 + 1] + 0.11 * c[i * 4 + 2]; if (l > bv) { bv = l; bi = i; } }
    // 1/4 회색: 4×4 평균 후 다시 키움
    for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { let t = 0, n = 0; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const i = (Math.min(H - 1, y + b) * W + Math.min(W - 1, x + a)) * 4; t += 0.3 * c[i] + 0.59 * c[i + 1] + 0.11 * c[i + 2]; n++; } const l = Math.round(t / n);
      for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const i = ((y + b) * W + x + a) * 4; if (y + b >= H || x + a >= W) continue; g[i] = g[i + 1] = g[i + 2] = l; g[i + 3] = 255; } }
    for (let i = 0; i < W * H; i++) { const f = p.id[i] && !p.sh[p.id[i]].air && !p.sh[p.id[i]].bgish; s[i * 4] = s[i * 4 + 1] = s[i * 4 + 2] = f ? 0 : 235; s[i * 4 + 3] = 255; }
    const bx = bi % W, by = (bi / W) | 0; for (let k = -12; k <= 12; k++) for (const [x, y] of [[bx + k, by], [bx, by + k]]) if (x >= 0 && y >= 0 && x < W && y < H) { const i = (y * W + x) * 4; g[i] = 255; g[i + 1] = 40; g[i + 2] = 40; }
    cols.push({ W, H, imgs: [c, g, s] }); }
  const TW = Math.max(...cols.map(c => c.W)) * 3 + 8, TH = cols.reduce((a, c) => a + c.H + 4, 0);
  const out = Buffer.alloc(TW * TH * 4); let oy = 0;
  for (const c of cols) { c.imgs.forEach((im, k) => { const ox = k * (c.W + 4); for (let y = 0; y < c.H; y++) im.copy(out, ((oy + y) * TW + ox) * 4, y * c.W * 4, (y + 1) * c.W * 4); }); oy += c.H + 4; }
  require('fs').writeFileSync(file, core.png(TW, TH, out));
}
function savePng(p, file, k = 1) { const W = p.W * k, H = p.H * k, c = p.rgba(), b = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) c.copy(b, (y * W + x) * 4, (((y / k) | 0) * p.W + ((x / k) | 0)) * 4, (((y / k) | 0) * p.W + ((x / k) | 0)) * 4 + 4); require('fs').writeFileSync(file, core.png(W, H, b)); }
// 판 묶기: 장들 → 표 항목(hi = 한 게임 칸에 든 그림 칸 수)
function panel(ps, fn, hi, o = {}) { const W = ps[0].W, H = ps[0].H; return Object.assign({ w: W, h: H, ax: W >> 1, ay: H, fps: o.fps || 2, hi, fn, f: ps.map(p => p.rows()) }, o.meta || {}); }

module.exports = { vn, Sil, path, crs, hsh, vn, fbm, bay, review, savePng, panel, enc, R2 };
