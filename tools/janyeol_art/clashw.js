'use strict';
// clashw: 6장 맞대결의 세상 크기 그림(ART 3차 10). 울란 · 균열 · 맞닿는 자리 이펙트. 모두 같은 장 이름 push · hold · drag · recover.
//   clash_ulan: 남은 오른팔 하나로 불붙은 화혼제를 앞(오른쪽)으로 곧게 밀어 넣는 자세 · 몸은 원래 옷빛(테빛 없음 · 화면이 열기를 얹는다) · 날만 불.
//     tip = 맞닿는 자리(날 끝) · hilt · head · hand. drag는 앞발이 밀려 뒤꿈치가 미끄러진 자국과 흙먼지.
//   rift_clash: 72×150 · ax 36 · ay 149(rift6과 같은 발 자리). 아래쪽이 크게 벌어진 입(울란 날 높이). hit = 장마다 맞닿는 자리.
//     push 움찔하며 오므라들고 입술이 타 들어간다 · hold 입술에서 실 넷이 맞닿는 자리로 팽팽 · drag 입술이 부풀어 실 여섯이 날을 감아 당긴다 · recover 실 하나가 끊겨 튄다
//   fx_clash_lo / _mid / _hi: 48×48 · ax 24 · ay 24(= 맞닿는 자리) · 4장 되풀이 fps 12 — 흰 번쩍(누를수록 크다) · 갈려 튀는 불티(뒤 · 위로) · 재 · 보랏빛 튐
//   fx_thread_snap: 32×24 · ax 16 · ay 12 · 5장 한 번 fps 14 — 팽팽한 실이 가운데서 끊겨 두 끝이 휘어 튄다
const { CH, RAMPS } = require('./core');
const { pack, OX, OY } = require('./chars');
const U2 = require('./ulan2');
const WS = require('./wstyle');
const { riftFrame } = require('./rift');
const C = (m, s) => { const n = RAMPS[m].length; return CH[m][Math.max(0, Math.min(n - 1, s | 0))]; };
const hsh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const Gd = (w, h) => Array.from({ length: h }, () => new Array(w).fill('.'));
const Pg = (g, x, y, m, s) => { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= g.length || x < 0 || x >= g[0].length) return; g[y][x] = m === 'k' ? 'k' : C(m, s); };
const M = (...a) => Object.assign({}, ...a);
const STEEL = new Set(RAMPS.steel.map((_, i) => CH.steel[i]));
const FN = ['push', 'hold', 'drag', 'recover'];

// 세상 크기 불혀(작다): 뿌리 b · 방향 d · 길이 L · 흔들림 ph
// Q = 그림 배율(1 = 옛 표 · 2 = 다시 칠한 2배 짝). 불 · 먼지는 Q×Q 덩이로 찍어 옛 크기의 불혀를 그대로 둔다
const PQ = (g, x, y, m, s, Q) => { for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) Pg(g, Math.round(x) * Q + i, Math.round(y) * Q + j, m, s); };
function tg(g, b, d, L, ph, Q) { const n = Math.max(2, Math.round(L)); for (let i = 0; i < n; i++) { const t = i / n, w = Math.sin(t * 3.6 + ph) * 0.9 * t, x = b[0] + d[0] * i - d[1] * w, y = b[1] + d[1] * i + d[0] * w;
  PQ(g, x, y, 'fire', t < 0.25 ? 7 : t < 0.5 ? 6 : t < 0.75 ? 5 : 3, Q); if (t < 0.35) PQ(g, x + 1, y, 'fire', 6, Q); } }
function burnG(rows, pts, k, fi, dust, Q) {
  const g = rows.map(r => [...r]), hi = [pts.hilt[0] + OX, pts.hilt[1] + OY], tp = [pts.tip[0] + OX, pts.tip[1] + OY], L = Math.hypot(tp[0] - hi[0], tp[1] - hi[1]), d = [(tp[0] - hi[0]) / L, (tp[1] - hi[1]) / L];
  const isSteel = Q === 1 ? c => STEEL.has(c) : c => { const m = WS.charMat(c); return !!m && m[0] === 'steel'; };
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) { if (!isSteel(g[y][x])) continue; const X = (x + 0.5) / Q, Y = (y + 0.5) / Q, t = ((X - hi[0]) * d[0] + (Y - hi[1]) * d[1]) / L; if (t < 0.12) continue;
    const e = Math.abs((X - hi[0]) * -d[1] + (Y - hi[1]) * d[0]); g[y][x] = C('fire', e < 0.6 ? 7 : e < 1.3 ? 6 : 5); }
  // 불혀: 날 윗날에서 뒤(왼쪽) 위로 눕는다
  for (let t = 0.2; t <= 1.0; t += 0.09) { const h = hsh(Math.round(t * 50), fi, 3), b = [hi[0] + d[0] * L * t, hi[1] + d[1] * L * t - 1.2]; const dir = [-0.5 - h * 0.3, -0.85]; const dl = Math.hypot(dir[0], dir[1]);
    tg(g, b, [dir[0] / dl, dir[1] / dl], (3 + h * 5) * k * (0.6 + t * 0.6), fi * 1.9 + t * 7, Q); }
  // 날 끝: 흰 심 두 칸
  PQ(g, tp[0], tp[1], 'white', 0, Q); PQ(g, tp[0] - d[0], tp[1] - d[1], 'fire', 7, Q);
  if (dust) { const fx = Math.round(dust[0] + OX), fy = OY - 1; // 밀린 앞발: 뒤꿈치 앞(오른쪽)으로 미끄러진 자국 · 흙먼지
    for (let i = 1; i <= 8; i++) PQ(g, fx + i, fy, 'ground', i % 3 ? 2 : 1, Q);
    for (const [dx, dy, s] of [[3, -2, 2], [5, -3, 1], [7, -2, 2], [6, -5, 1], [9, -4, 0], [2, -4, 1]]) PQ(g, fx + dx + (fi & 1), fy + dy, 'dust', s, Q); }
  return g.map(r => r.join(''));
}
function burn(fr, k, fi, dust) { const out = burnG(fr.g, fr.pts, k, fi, dust, 1); WS.derive(fr.g, out, h => burnG(h, fr.pts, k, fi, dust, WS.RS.K || 2)); return { g: out, pts: fr.pts }; }
function ulanClash() {
  const P0 = { two: false, limp: 1, fH: [-3.4, -9.4] };
  const pose = {
    push: [{ hip: [1.0, -12.4], lean: 0.78, tilt: 0.2, nF: [9.8, -1.6], fF: [-12.8, -1.6], fFa: 0.2, limpA: 0.9, mouth: 'open', sway: -2.6 }, [13.6, -17.0], 1.58, 1.3],
    hold: [{ hip: [1.4, -12.8], lean: 0.62, tilt: 0.12, nF: [9.4, -1.6], fF: [-11.6, -1.6], fFa: 0.25, limpA: 0.7, mouth: 'grit', sway: -2.0 }, [12.6, -17.2], 1.6, 1.0],
    drag: [{ hip: [-1.2, -14.6], lean: 0.02, tilt: -0.3, nF: [9.0, -1.6], fF: [-6.0, -1.6], fFa: 0.3, limpA: -0.1, mouth: 'open', sway: 0.6 }, [11.0, -18.4], 1.74, 0.65],
    recover: [{ hip: [0.8, -12.0], lean: 0.7, tilt: 0.18, nF: [9.0, -1.6], fF: [-12.2, -1.6], fFa: 0.22, limpA: 0.8, mouth: 'grit', sway: -2.4 }, [11.8, -15.0], 1.56, 0.9],
  };
  const frs = FN.map((m, i) => { const [o, G, a, k] = pose[m]; const f = U2.fr(M(P0, o, { wpn: { k: 'gs', G, a, two: false, layer: 'front' } })); delete f.pts.ear; delete f.pts.knee; return burn(f, k, i, m === 'drag' ? o.nF : null); });
  const s = pack(frs, 8); s.fn = FN.slice(); return s;
}

// ---------------------------------------------------------------- 균열
function riftClash() {
  const W = 72, H = 150, CY = 132;
  const base = (f, o) => { // 위는 가는 금(천장에서) · 아래는 크게 벌어진 입(울란 날 높이)
    const up = riftFrame({ W, H, cx: 38, top: 0, bot: 118, hw: 6, f, seed: 5, threads: 1 }), lo = riftFrame(Object.assign({ W, H, cx: 40, top: 76, bot: 196, hw: 17, f, seed: 9, threads: 0 }, o));
    const g = up.map(r => [...r]); lo.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') g[y][x] = c; })); return g; };
  const lipX = (g, y) => { let x = 40; while (x > 0 && g[y][x - 1] !== '.' && !RAMPS.riftA.some((_, i) => CH.riftA[i] === g[y][x - 1])) x--; return x; }; // 가운데에서 왼쪽으로 이어진 몸만(떨어진 금 · 번짐은 빼고)
  const out = [], hits = [];
  FN.forEach((m, f) => {
    const o = { push: { open: 0.85, recoil: 0.4 }, hold: { open: 1.05, tr: 0.5 }, drag: { open: 1.45, tr: 1, lash: -1 }, recover: { open: 1.15, tr: 0.4 } }[m];
    const g = base(f, o); let hx = lipX(g, CY);
    if (m === 'hold' || m === 'drag') { // 입술이 날 쪽으로 부푼다
      const bx = m === 'drag' ? 7 : 3, ry = m === 'drag' ? 13 : 8;
      for (let y = -ry; y <= ry; y++) { const w = bx * Math.sqrt(1 - (y / ry) ** 2); for (let k = 0; k <= Math.ceil(w) + 2; k++) { const x = hx - k + 2, e = w - k + 2; if (e < 0) continue; Pg(g, x, CY + y, e < 1 ? 'k' : e < 2 ? 'rift' : 'rift', e < 1 ? 0 : e < 2 ? 3 : (m === 'drag' ? 1 : 0)); } }
      hx -= bx; }
    if (m === 'push' || m === 'recover') { // 날이 입술을 파고들어 타 들어간 자리
      for (let y = -7; y <= 7; y++) for (let k = 0; k < 6 - Math.abs(y) * 0.6; k++) { const X = hx + k, Y = CY + y; if (g[Y] && g[Y][X] !== '.') Pg(g, X, Y, 'ember', k < 2 ? (Math.abs(y) < 3 ? 4 : 3) : 1); }
      hx += m === 'push' ? 2 : 1; }
    // 실: 입술 위아래에서 맞닿는 자리로(hold 넷 · drag 여섯은 자리를 지나 왼쪽 끝까지 날을 감아 당긴다 · recover 하나 끊김)
    const n = { push: 0, hold: 4, drag: 6, recover: 2 }[m];
    for (let i = 0; i < n; i++) { const up = i % 2 === 0, y0 = CY + (up ? -1 : 1) * (8 + (i >> 1) * 7), x0 = m === 'drag' ? hx + 6 + (i >> 1) * 3 : 46 + (i >> 1) * 5, x1 = m === 'drag' ? 0 : hx, y1 = m === 'drag' ? CY + (up ? -2 : 2) + (i >> 1) * (up ? -1 : 1) : CY;
      const N = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let s = 0; s <= N; s++) { const t = s / N, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; if (m === 'recover' && i === 1 && t > 0.45 && t < 0.7) continue; Pg(g, x, y, 'rift', (s + i) % 4 ? 2 : 4); } }
    if (m === 'recover') for (const [dx, dy] of [[2, -3], [3, -5], [5, -6]]) Pg(g, hx + 4 + dx, CY + 6 + dy, 'thread', 2); // 끊겨 튄 끝
    out.push(g.map(r => r.join(''))); hits.push([hx, CY]);
  });
  return { w: W, h: H, ax: 36, ay: 149, fps: 6, fn: FN.slice(), f: out, hit: hits };
}

// ---------------------------------------------------------------- 맞닿는 자리 이펙트
function fxClash(lv) {
  const S = 48, c = 24, r = [1, 2, 3][lv], ns = [7, 12, 18][lv], nr = [4, 5, 6][lv];
  const f = [0, 1, 2, 3].map(fi => { const g = Gd(S, S);
    // 재(느리게 위로)
    for (let i = 0; i < 4 + lv * 2; i++) { const ph = (hsh(i, 9, lv) + fi / 4) % 1; Pg(g, c - 4 - hsh(i, 8, 1) * 16, c - 2 - ph * 18, 'ashc', i % 2); }
    // 불티: 맞닿는 자리에서 뒤(왼쪽) · 위로 갈려 튄다 · 떨어지며 굽는다(4장 되풀이 · 저마다 다른 위상)
    for (let i = 0; i < ns; i++) { const ph = (hsh(i, 1, lv + 3) + fi / 4) % 1, a = Math.PI * (0.62 + hsh(i, 2, lv) * 0.6), sp = 8 + hsh(i, 3, lv) * (10 + lv * 6), x = c + Math.cos(a) * sp * ph, y = c + Math.sin(a) * sp * ph * 0.9 + ph * ph * 8;
      if (ph > 0.92) continue; Pg(g, x, y, 'fire', ph < 0.4 ? 7 : ph < 0.7 ? 6 : 4); Pg(g, x - Math.cos(a), y - Math.sin(a) * 0.9, 'fire', ph < 0.5 ? 5 : 3); }
    // 보랏빛 튐(균열 쪽 · 오른쪽)
    for (let i = 0; i < 2 + lv; i++) { const ph = (hsh(i, 4, lv) + fi / 4) % 1, a = -Math.PI * 0.5 + (hsh(i, 5, lv) - 0.5) * 1.6; Pg(g, c + 2 + Math.cos(a) * 9 * ph + ph * 4, c + Math.sin(a) * 9 * ph, 'rift', ph < 0.5 ? 4 : 3); }
    // 번쩍임: 원판 + 빛살(장마다 돈다 · 길이가 숨 쉰다)
    const rr = r + (fi % 2);
    for (let y = -rr - 2; y <= rr + 2; y++) for (let x = -rr - 2; x <= rr + 2; x++) { const d = Math.hypot(x, y); if (d > rr + 1.6) continue; Pg(g, c + x, c + y, d < rr * 0.6 ? 'white' : 'fire', d < rr * 0.6 ? 0 : d < rr + 0.6 ? 7 : 5); }
    for (let i = 0; i < nr; i++) { const a = fi * 0.35 + i * Math.PI * 2 / nr, L = rr + 3 + hsh(i, fi, 7 + lv) * (4 + lv * 4); for (let s = rr; s < L; s++) Pg(g, c + Math.cos(a) * s, c + Math.sin(a) * s, 'fire', s < L * 0.6 ? 7 : 5); }
    return g.map(row => row.join('')); });
  return { w: S, h: S, ax: c, ay: c, fps: 12, loop: 1, f };
}
function threadSnap() {
  const f = [0, 1, 2, 3, 4].map(fi => { const g = Gd(32, 24), c = [16, 12];
    if (fi === 0) { for (let x = 0; x < 32; x++) Pg(g, x, 12, 'thread', 1); Pg(g, 16, 12, 'rift', 4); Pg(g, 15, 12, 'rift', 3); Pg(g, 17, 12, 'rift', 3); }
    else for (const s of [-1, 1]) { const back = fi * 3, curl = fi * 0.5; for (let k = 0; k < 16; k++) { const t = k / 16, x = c[0] + s * (k + back * 0.3), y = 12 - Math.sin(t * Math.PI * curl) * fi * 1.6 * (1 - t) * s * -1; if (k < back * 0.5) continue; Pg(g, x, y, 'thread', t < 0.3 ? 2 : 1); } }
    if (fi === 1) for (const [x, y, s] of [[16, 12, 0], [15, 11, 4], [17, 13, 4], [14, 13, 3], [18, 10, 3]]) Pg(g, x, y, s ? 'rift' : 'white', s);
    if (fi === 2) for (const [x, y] of [[13, 9], [19, 15], [16, 8]]) Pg(g, x, y, 'rift', 3);
    return g.map(r => r.join('')); });
  return { w: 32, h: 24, ax: 16, ay: 12, fps: 14, f };
}

module.exports = { build() { const on = WS.RS.on; WS.RS.on = !process.env.WSTYLE_OFF; const cu = ulanClash(); WS.RS.on = on; return { clash_ulan: cu, rift_clash: riftClash(), fx_clash_lo: fxClash(0), fx_clash_mid: fxClash(1), fx_clash_hi: fxClash(2), fx_thread_snap: threadSnap() }; } };
