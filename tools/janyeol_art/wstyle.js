'use strict';
// 옛 2D 리그 그림(rig.js · chars · ulan2 · ibel2 · more · cast · others · extra)을 2배 밀도 「실루엣 + 테빛」으로 다시 뽑는다(2단계).
// 길: 옛 그림판(Cv)이 그리는 모든 덩이를 2배 크기의 그림자 판(hi)에도 함께 그린다(같은 부분 · 같은 법선).
//   shade(cv)는 옛 1배 글자 표를 그대로 돌려주고(옛 모듈의 자르기 · 점 · 덧칠이 그대로 돈다), 2배 판은 따로
//   실루엣 + 테빛으로 칠해 「1배 표의 모양 → 2배 표」로 적어 둔다. 다 뽑은 뒤 convert(S)가 최종 그림마다
//   같은 모양의 2배 표를 찾아 같은 자리로 잘라 px:2 그림으로 바꾼다(점 · ax · ay는 두 배).
// 오프라인 도구다. 게임 코드는 이 파일을 읽지 않는다.
const core = require('./core');
const { Cv, RAMPS, CH } = core;
const { R2 } = require('./pal2');
require('./wrim'); // 테빛 램프를 R2에 올린다

const RS = { on: false, K: 2 };
// ---------- 그림자 판 ----------
function hiOf(cv) {
  if (cv.hi === undefined) cv.hi = RS.on ? new Cv(cv.w * RS.K, cv.h * RS.K, cv.ox * RS.K, cv.oy * RS.K) : null;
  const h = cv.hi; if (!h) return null;
  h.xa = cv.xa; const K = RS.K; h.xf = p => { if (cv.xf) p = cv.xf(p); return [p[0] * K, p[1] * K]; };
  h.ox = cv.ox * K; h.oy = cv.oy * K; return h;
}
const P0 = { cap: Cv.prototype.cap, ell: Cv.prototype.ell, poly: Cv.prototype.poly, dot: Cv.prototype.dot, line: Cv.prototype.line, paint: Cv.prototype.paint };
// 그림자 판에 같은 부분(P)으로 그린다: part()를 잠깐 바꿔 끼우고, 놓는 칸의 lx · ly는 세상 단위로 되돌린다
function mirror(cv, P, fn) {
  const h = hiOf(cv); if (!h) return;
  const K = RS.K, sp = h.part, put = h.put;
  h.part = () => P; h.put = function (x, y, o) { if (o && o.lx != null) { o.lx /= K; o.ly /= K; } return put.call(this, x, y, o); };
  // T는 xf 뒤에 ox를 더한다: xf가 두 배를 하므로 T = 2·(xf(p)) + 2·ox
  try { fn(h); } finally { h.part = sp; h.put = put; }
}
Cv.prototype.cap = function (a, b, r0, r1, mat, o = {}) { const P = P0.cap.call(this, a, b, r0, r1, mat, o); mirror(this, P, h => P0.cap.call(h, a, b, r0 * RS.K, r1 * RS.K, mat, o)); return P; };
Cv.prototype.ell = function (c, rx, ry, mat, o = {}) { const P = P0.ell.call(this, c, rx, ry, mat, o); mirror(this, P, h => P0.ell.call(h, c, rx * RS.K, ry * RS.K, mat, o)); return P; };
Cv.prototype.poly = function (pts, mat, o = {}) { const P = P0.poly.call(this, pts, mat, o); mirror(this, P, h => P0.poly.call(h, pts, mat, Object.assign({}, o, { bevel: (o.bevel || 2.2) * RS.K }))); return P; };
Cv.prototype.dot = function (p, mat, step, o = {}) { const P = P0.dot.call(this, p, mat, step, o); mirror(this, P, h => P0.dot.call(h, p, mat, step, o)); return P; };
Cv.prototype.line = function (a, b, mat, step, o = {}) { const P = P0.line.call(this, a, b, mat, step, o); mirror(this, P, h => P0.line.call(h, a, b, mat, step, o)); return P; };
Cv.prototype.paint = function (fn) { P0.paint.call(this, fn); const h = this.hi; if (h) P0.paint.call(h, (c, x, y) => fn(c, Math.floor(x / RS.K), Math.floor(y / RS.K))); };

// ---------- 옛 재질 → 새 램프 ----------
// [램프, 덜어 낼 단] · 'fix:램프:단' = 정한 색 · 'glow' = 스스로 빛남(옛 램프 그대로 밝게) · null = 옛 색 그대로
const MAT = {
  skin: ['skin', 0], skinD: ['skin', 1], skinX: ['skin', 0], skinN: ['skinC', 0], pale: ['skinC', 0], scar: ['skin', 0], eyeU: ['skin', 0], eyeY: ['skin', 0],
  hairU: ['hairK', 0], hairB: ['hairK', 0], hairX: ['hairK', 0], hairW: ['hairW', 0], hairY: ['hairL', 0], hairF: ['hairL', 0], hairI: ['hairR', 0], hairIX: ['hairR', 0], hairM: ['hairB', 0],
  cloak: ['cloak', 1], coatD: ['cloth', 0], coat: ['coatR', 0], coatX: ['cloth', 0], gamb: ['cloth', 0], clothX: ['cloth', 0], pants: ['cloth', 1], ash: ['cloth', 0], ashX: ['cloth', 0], str: ['cloth', 0],
  robe: ['robe', 0], robeN: ['robe', 0], wood: ['wood', 0], woodD: ['wood', 1], bark: ['wood', 1], leath: ['leath', 0], leathX: ['leath', 0], boot: ['leath', 1], grip: ['leath', 0], apron: ['leath', 0], gold: ['leath', 0],
  steel: ['steel', 0], steelX: ['steel', 0], iron: ['iron', 0], dress: ['dress', 0], dressX: ['dress', 0], rock: ['rock', 0], ground: ['rock', 0], snowc: ['snow', 0], ashc: ['hairW', 0],
  black: 'fix:robe:0', white: 'fix:eye:4',
  ember: 'glow', fire: 'glow', fireA: 'glow', redeye: 'glow', thread: 'glow', rift: 'glow', riftA: 'glow', violX: 'glow',
};
const BASE = { skin: [1, 2, 2], skinC: [1, 2, 3], cloth: [1, 1, 2], cloak: [1, 2, 3], coatR: [1, 2, 3], dress: [1, 2, 3], robe: [1, 1, 2], leath: [0, 1, 2], wood: [1, 2, 3], iron: [1, 2, 3],
  steel: [2, 3, 4], hairK: [0, 1, 2], hairR: [0, 1, 1], hairB: [0, 1, 2], hairL: [1, 2, 3], hairW: [1, 2, 3], rock: [1, 2, 3], snow: [2, 3, 4] };
const RIMOWN = { skin: [4, 5, 6], skinC: [4, 5, 6], steel: [4, 5, 6] };
const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// 칸 하나의 색 → 글자(새 램프는 'w2_' 이름으로 core에 올린다)
function chNew(r, s) { const k = 'w2_' + r; if (!RAMPS[k]) { RAMPS[k] = R2[r]; CH[k] = new Proxy([], { get: (t, i) => (typeof i === 'string' && /^\d+$/.test(i)) ? core.chOf(k, +i) : t[i] }); } return core.chOf(k, Math.max(0, Math.min(R2[r].length - 1, s))); }
function chOld(m, s) { return core.chOf(m, Math.max(0, Math.min(RAMPS[m].length - 1, s))); }

// 그림자 판 칠하기: 몸은 어두운 덩이, 불 쪽 위 가장자리에 따뜻한 테빛, 등 쪽에 보랏빛. 그림 안에 불(횃불 · 불티)이 있으면 그쪽이 따뜻한 빛이다
function shadeHi(h, opt = {}) {
  const { w, h: H } = h, out = Array.from({ length: H }, () => new Array(w).fill('.'));
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= H) ? null : h.px[y * w + x];
  const matOf = c => c.mat || c.P.mat;
  // 그림 안의 불: 무게 중심(불빛 쪽)
  let fx = 0, fy = 0, fn = 0, bx = 0, by = 0, bn = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const c = at(x, y); if (!c) continue; const m = matOf(c); if (/^(fire|fireA|ember)$/.test(m)) { fx += x; fy += y; fn++; } else { bx += x; by += y; bn++; } }
  let dW = [0.6, -0.8];
  if (fn > 3 && bn) { const vx = fx / fn - bx / bn, vy = fy / fn - by / bn, l = Math.hypot(vx, vy); if (l > 4) dW = [vx / l, vy / l]; }
  const Lw = nrm([dW[0], dW[1], 0.55]), dC = [-dW[0] >= 0 ? 0.98 : -0.98, -0.2], Lc = nrm([dC[0], dC[1], 0.3]);
  const ramp = c => { const m = matOf(c), r = MAT[m]; return r; };
  const behind = (c, q, k) => { if (!q) return 1; if (q.P === c.P) return 0;
    if (k === 9) return 0; /* 안쪽 경계: 먼 쪽 팔다리(dim) 앞에 선 가까운 쪽만 */ if (q.P.id < c.P.id && (q.P.dim || 0) > (c.P.dim || 0)) return 1; return 0; };
  const edge = (x, y, c, d, k) => behind(c, at(Math.round(x + d[0] * k), Math.round(y + d[1] * k)), k);
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y); if (!c) continue;
    const m = matOf(c), r = ramp(c), P = c.P;
    if (r === 'glow' || r == null) { // 옛 셈 그대로(불 · 균열 · 실은 스스로 빛난다)
      const N = RAMPS[m].length; let s = c.step != null ? c.step : P.step; if (s != null) s = s < 0 ? N + s : s; else s = Math.floor(Math.max(0, Math.min(0.999, (c.n[2] * 0.7 + 0.45))) * N) + (P.lift || 0);
      if (m === 'thread') s += 1; out[y][x] = chOld(m, s); continue; }
    if (typeof r === 'string') { const [, rr, ss] = r.split(':'); out[y][x] = chNew(rr, +ss); continue; }
    const [rr, dim0] = r, B = BASE[rr] || [1, 2, 3], N = R2[rr].length;
    const nw = c.n[0] * Lw[0] + c.n[1] * Lw[1] + c.n[2] * Lw[2], nc = c.n[0] * Lc[0] + c.n[1] * Lc[1] + c.n[2] * Lc[2];
    const fixed = c.step != null || P.step != null;
    let s = fixed ? Math.min(B[0], 1) : (nw > 0.6 ? B[2] : nw > 0.15 ? B[1] : B[0]);
    s -= dim0 + (P.dim ? 1 : 0); if (N < 7) s -= 1; s = Math.max(0, s);
    let col = chNew(rr, s), rim = 0;
    if (!fixed && !P.noOutline) {
      if (nw > 0.25) { const e1 = edge(x, y, c, dW, 1), e2 = !e1 && nw > 0.5 ? edge(x, y, c, dW, 2) : 0;
        if (e1 || e2) { rim = 1; const own = RIMOWN[rr], lvl = e1 ? (nw > 0.5 ? 2 : 1) : 0; col = own ? chNew(rr, own[lvl] - (P.dim ? 1 : 0)) : chNew('wRimW', Math.max(0, lvl + 2 - (e1 ? 0 : 1) - (P.dim ? 1 : 0))); } }
      if (!rim && nc > 0.3 && !at(Math.round(x + dC[0]), Math.round(y + dC[1]))) col = chNew('wRimC', nc > 0.6 ? 2 : 1);
    }
    out[y][x] = col;
  }
  // 얼굴: 옛 눈 점(검정 점)은 지우고, 머리마다 가장 위의 눈 점 하나만 불빛 눈빛 한 칸으로(얼굴은 테빛 몇 칸과 이 한 점이 전부다)
  const dots = []; for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { const c = at(x, y); if (c && c.P.step != null && matOf(c) === 'black' && at(x - 1, y) && at(x + 1, y) && /^skin/.test(String(MAT[matOf(at(x - 1, y))] && MAT[matOf(at(x - 1, y))][0]))) dots.push([x, y]); }
  const used = new Set();
  for (const [x, y] of dots) { const near = dots.filter(d => Math.abs(d[0] - x) <= 4 && Math.abs(d[1] - y) <= 9); const top = near.reduce((a, b) => (b[1] < a[1] ? b : a));
    if (top[0] === x && top[1] === y && opt.glint !== false) out[y][x] = chNew('wRimW', 3); else out[y][x] = out[y][x - 1]; used.add(x + ',' + y); }
  // 바깥 윤곽: 가장 어두운 단(테빛 칸에 닿은 곳도 어둡게)
  const ol = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < w; x++) { if (at(x, y)) continue; let hit = null;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const q = at(x + dx, y + dy); if (q && !q.P.noOutline) { hit = q; break; } }
    if (!hit) continue; const r = MAT[matOf(hit)]; ol.push([x, y, Array.isArray(r) ? chNew(r[0], 0) : chNew('robe', 0)]); }
  for (const [x, y, ch] of ol) out[y][x] = ch;
  return out.map(r => r.join(''));
}

// ---------- 1배 표 → 2배 표 기록 ----------
const REG = new Map();
const sig = g => { const rows = [], lead = []; let top = -1; g.forEach((r, y) => { const t = r.replace(/^\.+/, ''); if (!/[^.]/.test(r)) return; if (top < 0) top = y; rows.push(t.replace(/\.+$/, '')); lead.push(r.length - t.length); }); return { k: rows.join('\n'), top, lead }; }; // 글자표에 '|' · '/'가 있어 줄 나눔은 줄바꿈으로
const shade0 = core.shade;
core.shade = function (cv, opt) {
  const g = shade0(cv, opt);
  if (cv.hi) { try { const s = sig(g); if (s.k) REG.set(s.k, { hi: shadeHi(cv.hi, opt), top: s.top, lead: s.lead, w: cv.w, h: cv.h }); } catch (e) { if (process.env.WSTYLE_DEBUG) console.error(e); } }
  return g;
};

// 최종 그림 → 2배(찾지 못한 장은 null)
function convert1(s) {
  const K = RS.K, PAD = 2, frs = [];
  for (const f of s.f) {
    const q = sig(f); const R = REG.get(q.k); if (!R) return null;
    // 같은 모양: 첫 줄(top)과 첫 줄의 앞 칸 수로 자리 차이를 잰다
    const dy = R.top - q.top, dx = R.lead[0] - q.lead[0];
    frs.push({ R, dx, dy });
  }
  const W = s.w * K + PAD * 2, H = s.h * K + PAD;
  const f2 = frs.map(({ R, dx, dy }) => { const rows = [];
    for (let y = 0; y < H; y++) { let row = ''; const sy = (y - PAD) + dy * K; for (let x = 0; x < W; x++) { const sx = (x - PAD) + dx * K; const r = R.hi[sy]; row += r && sx >= 0 && sx < r.length ? r[sx] : '.'; } rows.push(row); }
    return rows; });
  // 자리가 어긋난 짝(그림 대부분이 창 밖) → 바꾸지 않는다
  for (let i = 0; i < f2.length; i++) { const lo = s.f[i].join('').replace(/\./g, '').length, hi = f2[i].join('').replace(/\./g, '').length; if (hi < lo * K * K * 0.45) { if (process.env.WSTYLE_DEBUG) console.error('wstyle 자리 어긋남', s.__k || '', i, lo, hi, frs[i].dx, frs[i].dy); return null; } }
  const o = Object.assign({}, s, { w: W, h: H, ax: s.ax * K + PAD, ay: s.ay * K + PAD, f: f2, px: 2 }); delete o.base;
  for (const k in s) { const v = s[k]; if (Array.isArray(v) && k !== 'f' && v.some(p => Array.isArray(p) && p.length === 2 && typeof p[0] === 'number')) o[k] = v.map(p => Array.isArray(p) ? [p[0] * K + PAD + 1, p[1] * K + PAD + 1] : p); }
  return o;
}
// 아래가 잘리지 않게: 2배 그림의 바닥(ay) 아래로 빈 줄을 PAD만큼 두지 않는다(발이 땅에 닿는다)
function convert(S, skip) {
  let n = 0; const miss = [];
  for (const k in S) { const s = S[k]; if (!s || s.px === 2 || !Array.isArray(s.f) || (skip && skip(k))) continue; s.__k = k; const o = convert1(s); delete s.__k; if (o) { S[k] = o; n++; } else miss.push(k); }
  return { n, miss };
}
// 뒤처리(불씨 칠 · 자르기 · 재 빛 …)를 거친 그림: 같은 뒤처리를 2배 그림에도 해서 짝을 남긴다.
//   src = 뒤처리 앞 1배 표 · out = 뒤처리 뒤 1배 표 · fn(2배 표) → 2배 표(좌표 · 길이는 RS.K배로). 짝이 없으면 아무것도 하지 않는다
function derive(src, out, fn) {
  const a = sig(src), R = REG.get(a.k); if (!R) return false; const b = sig(out); if (!b.k) return false;
  let hi; try { hi = fn(R.hi.slice()); } catch (e) { if (process.env.WSTYLE_DEBUG) console.error(e); return false; }
  if (process.env.WSTYLE_DBGD) console.error('derive', a.top, a.lead[0], R.top, R.lead[0], b.top, b.lead[0], src.length, src[0].length, R.hi.length, R.hi[0].length);
  REG.set(b.k, { hi, top: R.top - a.top + b.top, lead: [R.lead[0] - a.lead[0] + b.lead[0]], w: R.w, h: R.h }); return true;
}
// 여러 장을 합친 그림(둘이 한 그림 등): srcs 모두 짝이 있어야 한다 · 자리 차이는 첫 장 기준
function deriveN(srcs, out, fn) {
  const Rs = srcs.map(g => ({ a: sig(g), R: REG.get(sig(g).k) })); if (Rs.some(q => !q.R)) return false; const b = sig(out); if (!b.k) return false;
  let hi; try { hi = fn(Rs.map(q => q.R.hi.slice())); } catch (e) { if (process.env.WSTYLE_DEBUG) console.error(e); return false; }
  const { a, R } = Rs[0]; REG.set(b.k, { hi, top: R.top - a.top + b.top, lead: [R.lead[0] - a.lead[0] + b.lead[0]], w: R.w, h: R.h }); return true;
}
// 2배 표의 글자 → [재질, 단](옛 재질표에 없는 w2_ 글자를 뒤처리가 읽을 수 있게)
const CMAT = new Map();
function charMat(c) { if (CMAT.has(c)) return CMAT.get(c); const h = core.PAL[c]; let r = null; if (h) for (const k in R2) { const i = R2[k].indexOf(h); if (i >= 0) { r = [k, i]; break; } } CMAT.set(c, r); return r; }
module.exports = { RS, REG, convert, shadeHi, MAT, derive, deriveN, charMat, chNew };
