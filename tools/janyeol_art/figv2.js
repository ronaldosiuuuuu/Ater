'use strict';
// 그리기 틀 v2 (BIBLE.md §6): 사람 몸은 3D 구성체(거리장)로 짓고, 원근 카메라로 투영해,
// 면이 빛을 받는 정도를 2~3단으로 끊어 칠한다(그림자 경계 = 면이 꺾이는 곳). 열쇠 빛 쪽으로 그림자 광선을 쏘아
// 떨어지는 그림자를 만든다. 얼굴 선(눈꺼풀 · 눈썹 · 입선 · 주름)은 표면 위에 아주 얇게 솟은 「선 재질」로 붙어
// 머리와 함께 돌아간다. 그다음 정리 패스(외톨이 칸 · 겹침 그림자 · 윤곽)와 손으로 적은 도장(stamp)을 얹는다.
// 오프라인 도구다. 게임 코드는 이 파일을 읽지 않는다.
const { R2 } = require('./pal2');

// ---------- 작은 벡터 ----------
const v3 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), nrm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
};
const D2R = Math.PI / 180;
// 회전 행렬: yaw(Y축) · pitch(X축) · roll(Z축), 도 단위. 행렬 M은 몸 → 세상, 그 전치가 세상 → 몸.
function rotM(yaw = 0, pitch = 0, roll = 0) {
  const cy = Math.cos(yaw * D2R), sy = Math.sin(yaw * D2R), cp = Math.cos(pitch * D2R), sp = Math.sin(pitch * D2R), cr = Math.cos(roll * D2R), sr = Math.sin(roll * D2R);
  const Ry = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]], Rx = [[1, 0, 0], [0, cp, -sp], [0, sp, cp]], Rz = [[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]];
  return mm(Ry, mm(Rx, Rz));
}
function mm(A, B) { const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]; return C; }
const mv = (M, p) => [M[0][0] * p[0] + M[0][1] * p[1] + M[0][2] * p[2], M[1][0] * p[0] + M[1][1] * p[1] + M[1][2] * p[2], M[2][0] * p[0] + M[2][1] * p[1] + M[2][2] * p[2]];
const mtv = (M, p) => [M[0][0] * p[0] + M[1][0] * p[1] + M[2][0] * p[2], M[0][1] * p[0] + M[1][1] * p[1] + M[2][1] * p[2], M[0][2] * p[0] + M[1][2] * p[1] + M[2][2] * p[2]];
// 틀(frame): 원점 o와 회전 M. 몸의 한 부분(머리 · 손)을 제 좌표로 짓고 세상에 놓는다.
const frame = (o, M) => ({ o, M, p: q => v3.add(o, mv(M, q)), d: q => mv(M, q), sub: (q, M2) => frame(v3.add(o, mv(M, q)), mm(M, M2)) });

// ---------- 거리장 기본체 ----------
// 모두 {t, m(재질), k(부드러운 합침 반경), sub(빼기), clip([[nx,ny,nz,d]] = 그 쪽 반공간만 남김), line(선 재질: 가장 위에 칠함)}
function sdRoundCone(p, a, b, r1, r2) { // iq
  const ba = v3.sub(b, a), l2 = v3.dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pa = v3.sub(p, a), y = v3.dot(pa, ba), z = y - l2;
  const xv = v3.sub(v3.mul(pa, l2), v3.mul(ba, y)), x2 = v3.dot(xv, xv), y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
function prim(o) {
  const P = Object.assign({ k: 0 }, o);
  if (P.t === 'ell' || P.t === 'box') { P.Mi = P.M || rotM(P.yaw, P.pitch, P.roll); }
  // 경계 구(빠르게 건너뛰기)
  if (P.t === 'sph') { P.bc = P.c; P.br = P.r; }
  else if (P.t === 'ell') { P.bc = P.c; P.br = Math.max(...P.r); }
  else if (P.t === 'cone') { P.bc = v3.lerp(P.a, P.b, 0.5); P.br = v3.len(v3.sub(P.b, P.a)) / 2 + Math.max(P.ra, P.rb); }
  else if (P.t === 'box') { P.bc = P.c; P.br = v3.len(P.h) + (P.rr || 0); }
  P.br += P.k + 0.001;
  return P;
}
function dPrim(P, p) {
  let d;
  if (P.t === 'sph') d = v3.len(v3.sub(p, P.c)) - P.r;
  else if (P.t === 'ell') { const q = mtv(P.Mi, v3.sub(p, P.c)), r = P.r; const k0 = Math.hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]), k1 = Math.hypot(q[0] / (r[0] * r[0]), q[1] / (r[1] * r[1]), q[2] / (r[2] * r[2])); d = k1 > 0 ? k0 * (k0 - 1) / k1 : -Math.min(...r); }
  else if (P.t === 'cone') d = sdRoundCone(p, P.a, P.b, P.ra, P.rb);
  else if (P.t === 'box') { const q = mtv(P.Mi, v3.sub(p, P.c)), rr = P.rr || 0; const dx = Math.abs(q[0]) - P.h[0] + rr, dy = Math.abs(q[1]) - P.h[1] + rr, dz = Math.abs(q[2]) - P.h[2] + rr; d = Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0) - rr; }
  if (P.clip) for (const c of P.clip) { const e = c[3] - (c[0] * p[0] + c[1] * p[1] + c[2] * p[2]); if (e > d) d = e; }
  return d;
}
const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

class Scene {
  constructor() { this.P = []; this.lines = []; }
  add(o) { const P = prim(o); (o.line ? this.lines : this.P).push(P); return P; }
  sph(c, r, m, o = {}) { return this.add(Object.assign({ t: 'sph', c, r, m }, o)); }
  ell(c, r, m, o = {}) { return this.add(Object.assign({ t: 'ell', c, r, m }, o)); }
  cone(a, b, ra, rb, m, o = {}) { return this.add(Object.assign({ t: 'cone', a, b, ra, rb, m }, o)); }
  box(c, h, m, o = {}) { return this.add(Object.assign({ t: 'box', c, h, m }, o)); }
  // 선 재질: 표면을 따라 이어진 점들(세상 좌표)을 얇은 관으로. 굵기 r(세상 단위)
  stroke(pts, r, m, o = {}) { for (let i = 0; i + 1 < pts.length; i++) this.add(Object.assign({ t: 'cone', a: pts[i], b: pts[i + 1], ra: Array.isArray(r) ? r[i] : r, rb: Array.isArray(r) ? r[i + 1] : r, m, line: 1 }, o)); }
  // 거리 + 재질. need: 재질을 알아야 하면 1
  map(p, need, shadow, list) {
    let d = 1e9, best = 1e9, m = null, pr = null;
    for (const P of (list || this.P)) {
      const lb = v3.len(v3.sub(p, P.bc)) - P.br;
      if (P.sub) { if (lb > 0) continue; const di = dPrim(P, p); d = smax(d, -di, P.k); if (need && -di > best) best = -di; continue; } // 판 곳 안: 앞의 재질은 판 벽까지의 거리로
      if (shadow && P.cast === 0) continue;
      if (lb > d + 0.0005 && lb > best) continue;
      const di = dPrim(P, p);
      if (need && di < best) { best = di; m = P.m; pr = P; }
      d = smin(d, di, P.k);
    }
    if (shadow) return d;
    for (const P of (list ? this.Lsub || this.lines : this.lines)) { // 선은 합치지 않고 맨 위에 — 표면에서 조금만 솟는다
      const lb = v3.len(v3.sub(p, P.bc)) - P.br; if (lb > d) continue;
      const di = dPrim(P, p); if (di < d) { d = di; if (need) { m = P.m; pr = P; best = di; } }
    }
    return need ? { d, m, P: pr } : d;
  }
}

// ---------- 카메라 · 그리기 ----------
// cam: {pos, at, up, fov(세로 시야각, 도) | ortho(세로로 보이는 세상 높이), W, H, shift:[x,y](화면 칸 단위 렌즈 이동)}
function camera(c) {
  const f = v3.nrm(v3.sub(c.at, c.pos)), r = v3.nrm(v3.cross(f, c.up || [0, 1, 0])), u = v3.cross(r, f);
  const sh = c.shift || [0, 0];
  const C = Object.assign({}, c, { f, r, u });
  C.ray = (x, y) => {
    const nx = (x + 0.5 - c.W / 2 - sh[0]) / c.H, ny = -(y + 0.5 - c.H / 2 - sh[1]) / c.H;
    if (c.ortho) return { o: v3.add(c.pos, v3.add(v3.mul(r, nx * c.ortho), v3.mul(u, ny * c.ortho))), d: f };
    const t = Math.tan(c.fov * D2R / 2) * 2;
    return { o: c.pos, d: v3.nrm(v3.add(f, v3.add(v3.mul(r, nx * t), v3.mul(u, ny * t)))) };
  };
  // 세상 점 → 화면 칸 (x, y, 깊이)
  C.proj = p => {
    const q = v3.sub(p, c.pos), z = v3.dot(q, f), x = v3.dot(q, r), y = v3.dot(q, u);
    if (c.ortho) return [x / c.ortho * c.H + c.W / 2 + sh[0], -y / c.ortho * c.H + c.H / 2 + sh[1], z];
    const t = Math.tan(c.fov * D2R / 2) * 2;
    return [x / (z * t) * c.H + c.W / 2 + sh[0], -y / (z * t) * c.H + c.H / 2 + sh[1], z];
  };
  C.foot = t => c.ortho ? c.ortho / c.H : Math.tan(c.fov * D2R / 2) * 2 * t / c.H; // 한 칸의 세상 크기
  return C;
}

// 장면을 쏜다: 칸마다 {m, n, p, t, P} (안 맞으면 null)
function trace(S, cam, opt = {}) {
  const C = camera(cam), W = cam.W, H = cam.H, out = new Array(W * H).fill(null);
  const tmax = opt.tmax || 50, ss = opt.step || 0.9;
  // 칸 묶음(타일)마다 그 위에 투영되는 기본체만 골라 둔다(큰 판을 빨리)
  const T = 16, TW = Math.ceil(W / T), TH = Math.ceil(H / T), tiles = Array.from({ length: TW * TH }, () => []), tl = Array.from({ length: TW * TH }, () => []);
  const place = (P, arr) => { const q = v3.sub(P.bc, cam.pos), z = v3.dot(q, C.f); let x0 = 0, x1 = TW - 1, y0 = 0, y1 = TH - 1;
    if (z - P.br > 0.05) { const pc = C.proj(P.bc), rr = cam.ortho ? P.br / cam.ortho * H : P.br / ((z - P.br) * Math.tan(cam.fov * D2R / 2) * 2) * H + 2; x0 = Math.max(0, Math.floor((pc[0] - rr) / T)); x1 = Math.min(TW - 1, Math.floor((pc[0] + rr) / T)); y0 = Math.max(0, Math.floor((pc[1] - rr) / T)); y1 = Math.min(TH - 1, Math.floor((pc[1] + rr) / T)); }
    else if (z + P.br < 0) return;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) arr[ty * TW + tx].push(P); };
  for (const P of S.P) place(P, tiles); for (const P of S.lines) place(P, tl);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (opt.mask && !opt.mask(x, y)) continue;
    const ti = ((y / T) | 0) * TW + ((x / T) | 0), LS = tiles[ti]; S.Lsub = tl[ti];
    if (!LS.length && !S.Lsub.length) continue;
    const R = C.ray(x, y); let t = opt.tmin || 0, hit = false;
    for (let i = 0; i < 200; i++) {
      const p = v3.add(R.o, v3.mul(R.d, t)), d = S.map(p, 0, 0, LS), eps = C.foot(t) * 0.35;
      if (d < eps) { hit = true; break; }
      t += d * ss; if (t > tmax) break;
    }
    if (!hit) continue;
    const p = v3.add(R.o, v3.mul(R.d, t)), mm2 = S.map(p, 1, 0, LS), e = C.foot(t) * (opt.neps || 1.6); // 법선은 한 칸보다 넓게 재어 면이 잔물결 없이 끊기게
    const M0 = q => S.map(q, 0, 0, LS);
    const n = v3.nrm([M0(v3.add(p, [e, 0, 0])) - M0(v3.sub(p, [e, 0, 0])), M0(v3.add(p, [0, e, 0])) - M0(v3.sub(p, [0, e, 0])), M0(v3.add(p, [0, 0, e])) - M0(v3.sub(p, [0, 0, e]))]);
    out[y * W + x] = { m: mm2.m, P: mm2.P, n, p, t, v: R.d };
  }
  S.Lsub = null;
  return { W, H, px: out, C };
}

// 그림자 광선: 점 p에서 빛 쪽으로 무언가에 막히면 1
function occluded(S, p, n, toL, maxT, foot) {
  let t = foot * 2.5; const o = v3.add(p, v3.mul(n, foot * 1.5));
  for (let i = 0; i < 90; i++) { const q = v3.add(o, v3.mul(toL, t)), d = S.map(q, 0, 1); if (d < foot * 0.3) return 1; t += Math.max(d, foot * 0.5); if (t > maxT) return 0; }
  return 0;
}
// 접힘 그늘(AO): 법선 쪽으로 몇 걸음 재어 막힘 정도
function aoAt(S, p, n, s) { let o = 0; for (let i = 1; i <= 4; i++) { const h = s * i, d = S.map(v3.add(p, v3.mul(n, h)), 0); o += Math.max(0, h - d) / h / i; } return o; }

// 빛 칠하기 → 칸마다 [램프, 단] 또는 null
// lights: [{dir:[..] | pos:[..], s:세기, shadow:1, ramp?(테빛 색 램프), rim:1}] · mats: 재질 → {ramp, lift, bands, flat}
function light(S, img, L, mats, opt = {}) {
  const { W, H, px, C } = img, out = new Array(W * H).fill(null);
  for (let i = 0; i < W * H; i++) {
    const c = px[i]; if (!c) continue;
    const M = mats[c.m] || { ramp: c.m };
    const foot = C.foot(c.t);
    let I = opt.amb != null ? opt.amb : 0.12, rim = null, key = 0;
    for (const l of L) {
      let toL, att = 1;
      if (l.dir) toL = v3.nrm(v3.mul(l.dir, -1)); else { const q = v3.sub(l.pos, c.p), dl = v3.len(q); toL = v3.mul(q, 1 / dl); att = l.r ? Math.max(0, 1 - dl / l.r) ** (l.fall || 1) : 1; }
      let nd = v3.dot(c.n, toL);
      if (l.rim) { const fr = 1 - Math.abs(v3.dot(c.n, c.v)); if (nd > (l.th || 0.35) && fr > (l.fr || 0.55)) rim = l; continue; }
      if (nd <= 0) continue;
      if (l.shadow && !M.noShadow && occluded(S, c.p, c.n, toL, l.pos ? v3.len(v3.sub(l.pos, c.p)) : (l.maxT || 6), foot)) { c.sh = 1; continue; }
      const v = nd * (l.s || 1) * att; I += v; key = Math.max(key, v);
    }
    if (opt.ao) { const a = aoAt(S, c.p, c.n, opt.ao); I -= a * (opt.aoK || 0.5); c.ao = a; }
    const R = R2[M.ramp]; const N = R.length;
    const bands = M.bands || opt.bands || (N === 7 ? [0.16, 0.42, 0.78, 1.15] : [0.2, 0.5, 0.9]);
    let s = 0; while (s < bands.length && I > bands[s]) s++;
    s += (M.lift != null ? M.lift : (N === 7 ? 1 : 0));
    if (c.P && c.P.dd) s -= c.P.dd;
    if (M.fn) { const r = M.fn(c, s); if (r) { out[i] = r; continue; } }
    s = Math.max(0, Math.min(N - 1, s));
    if (rim && !M.noRim) { out[i] = [rim.ramp, rim.step != null ? rim.step : 4]; continue; }
    out[i] = [M.ramp, s];
  }
  return out;
}

// ---------- 정리 패스 ----------
const key = c => c ? c[0] + ':' + c[1] : '';
// 외톨이 칸: 네 이웃 가운데 셋 이상이 같은 색인데 나만 다르면 그 색으로
function despeckle(g, W, H, passes = 2) {
  for (let ps = 0; ps < passes; ps++) {
    const o = g.slice();
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const c = g[y * W + x]; if (!c) continue;
      const nb = [g[y * W + x - 1], g[y * W + x + 1], g[(y - 1) * W + x], g[(y + 1) * W + x]];
      const cnt = {}; let same = 0;
      for (const q of nb) { if (key(q) === key(c)) same++; else if (q) cnt[key(q)] = (cnt[key(q)] || 0) + 1; }
      if (same === 0) { let bk = null, bn = 0; for (const k in cnt) if (cnt[k] > bn) { bn = cnt[k]; bk = k; } if (bk && bn >= 2) { const [r, s] = bk.split(':'); o[y * W + x] = [r, +s]; } }
    }
    for (let i = 0; i < g.length; i++) g[i] = o[i];
  }
}
// 작은 덩어리 합치기: 같은 색으로 이어진 덩어리가 minN 칸보다 작으면 둘레에서 가장 많이 닿은 색으로(선 재질은 keep으로 지킨다)
function merge(g, W, H, minN = 4, keep, minX = 0) {
  const lab = new Int32Array(W * H).fill(-1); const regs = [];
  for (let i = 0; i < W * H; i++) { if (!g[i] || lab[i] >= 0) continue; const k0 = key(g[i]), st = [i], cells = []; lab[i] = regs.length;
    while (st.length) { const j = st.pop(); cells.push(j); const x = j % W, y = (j / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const q = yy * W + xx; if (lab[q] < 0 && g[q] && key(g[q]) === k0) { lab[q] = regs.length; st.push(q); } } }
    regs.push(cells); }
  for (const cells of regs) { if (cells.length >= minN) continue; const c0 = g[cells[0]]; if (keep && keep(c0, cells[0])) continue;
    const cnt = {}; for (const j of cells) { const x = j % W, y = (j / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const q = g[yy * W + xx]; if (!q || key(q) === key(c0)) continue; if (q[0] !== c0[0] && cells.length >= minX) continue; cnt[key(q)] = (cnt[key(q)] || 0) + 1; } }
    let bk = null, bn = 0; for (const k in cnt) if (cnt[k] > bn) { bn = cnt[k]; bk = k; } if (!bk) continue; const [r, st] = bk.split(':'); for (const j of cells) g[j] = [r, +st]; }
}
// 재질 섬: 한 재질로 이어진 덩어리가 minX 칸보다 작고 다른 재질에 둘러싸였으면 둘레 색으로 메운다(머리칼 틈으로 비친 살 같은 이름 없는 점)
function islands(g, W, H, minX = 12, keep) {
  const lab = new Int32Array(W * H).fill(-1); let id = 0;
  for (let i = 0; i < W * H; i++) { if (!g[i] || lab[i] >= 0) continue; const m0 = g[i][0], st = [i], cells = []; lab[i] = id;
    while (st.length) { const j = st.pop(); cells.push(j); const x = j % W, y = (j / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const q = yy * W + xx; if (lab[q] < 0 && g[q] && g[q][0] === m0) { lab[q] = id; st.push(q); } } }
    id++; if (cells.length >= minX || (keep && keep(g[cells[0]], cells[0]))) continue;
    const cnt = {}; let open = false; for (const j of cells) { const x = j % W, y = (j / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) { open = true; continue; } const q = g[yy * W + xx]; if (!q) { open = true; continue; } if (q[0] === m0) continue; cnt[key(q)] = (cnt[key(q)] || 0) + 1; } }
    if (open) continue; let bk = null, bn = 0; for (const k in cnt) if (cnt[k] > bn) { bn = cnt[k]; bk = k; } if (!bk) continue; const [r, sv] = bk.split(':'); for (const j of cells) g[j] = [r, +sv]; }
}
// 겹침: 앞의 것이 뒤의 것을 덮는 경계에서 뒤쪽 칸을 한 단 내린다(떨어지는 그림자 한 단, 검은 선 대신)
function overlapShade(g, img, W, H, rel = 0.04) {
  const px = img.px, o = g.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, c = px[i]; if (!c || !g[i]) continue;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [-1, -1]]) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W) continue; const q = px[yy * W + xx]; if (!q) continue;
      if (q.t < c.t * (1 - rel) && q.P !== c.P && !(q.P && q.P.line)) { o[i] = [g[i][0], Math.max(0, g[i][1] - 1)]; break; }
    }
  }
  for (let i = 0; i < g.length; i++) g[i] = o[i];
}
// 바깥 윤곽: 그림 밖 칸 가운데 그림에 닿은 칸을 이웃 재질의 가장 어두운 단으로(월드 스프라이트)
function outline(g, W, H, opt = {}) {
  const o = g.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (g[i]) continue;
    let nb = null; for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; if (g[yy * W + xx]) { nb = g[yy * W + xx]; break; } }
    if (nb) o[i] = [nb[0], 0];
  }
  for (let i = 0; i < g.length; i++) g[i] = o[i];
  if (opt.selout) { // 빛 쪽(왼쪽 위) 윤곽은 한 단 밝게
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!o[i] || g[i] === null) continue; }
  }
}
// 도장: rows(글자 줄) · map 글자 → [램프, 단] | null(지움) | 함수(밑 칸 → 칸). 중심 (cx, cy)에 놓는다
function stamp(g, W, H, cx, cy, rows, map, o = {}) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length)), x0 = Math.round(cx - (o.ax != null ? o.ax : w / 2)), y0 = Math.round(cy - (o.ay != null ? o.ay : h / 2));
  rows.forEach((r, yy) => [...r].forEach((ch, xx) => {
    if (ch === ' ' || ch === '.') return; const m = map[ch]; if (m === undefined) return;
    const X = o.flip ? x0 + w - 1 - xx : x0 + xx, Y = y0 + yy; if (X < 0 || Y < 0 || X >= W || Y >= H) return;
    const i = Y * W + X; if (o.onlyOn && !g[i]) return;
    g[i] = typeof m === 'function' ? m(g[i]) : m;
  }));
}

// ---------- 그림 → PNG 바이트 · 글자 표 ----------
const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function toRGBA(g, W, H, bg) { const b = Buffer.alloc(W * H * 4); for (let i = 0; i < W * H; i++) { const c = g[i]; let rgb = null; if (c) rgb = hexRGB(R2[c[0]][c[1]]); else if (bg) rgb = bg; if (!rgb) continue; b[i * 4] = rgb[0]; b[i * 4 + 1] = rgb[1]; b[i * 4 + 2] = rgb[2]; b[i * 4 + 3] = 255; } return b; }

module.exports = { v3, rotM, mm, mv, mtv, frame, Scene, camera, trace, light, despeckle, merge, islands, overlapShade, outline, stamp, toRGBA, hexRGB, D2R };
