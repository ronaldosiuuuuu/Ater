'use strict';
// 균열 네 단계(px:2, BIBLE.md §3 예약색: 진한 보라는 균열에만). 화면 그림이 아니라 표: 칸마다 [램프, 단].
//   R1 쉼: 허공에 뜬 작은 세로 틈 · R2 얼굴: 세로 입(입술 겹 · 흰 조각 이빨) · R3 찢김: 천장에서 바닥까지 갈라진 틈(곁가지 금)
//   R4 흉터: 닫힌 뒤 그을린 자국(불에 탄 가장자리, 보라는 꺼져 간다)
// 난수 없이 hsh로만 흔든다(프레임 = 테빛 깜빡임).
const hsh = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); const a = hsh(xi, yi), b = hsh(xi + 1, yi), c = hsh(xi, yi + 1), d = hsh(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const BAY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];

// 세로 틈 하나: 가운데 선 x(t) · 반폭 w(t) (t = 0 위 → 1 아래)
function slit(W, H, o, fr) {
  const g = new Array(W * H).fill(null), cx = W / 2;
  const mid = t => cx + (vn(t * 3 + 11, 1.7) - 0.5) * o.wob + (o.lean || 0) * (t - 0.5) * W;
  const half = t => { const s = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (t - o.t0) / (o.t1 - o.t0))))), o.pw || 0.8); return o.w0 * s * (0.75 + 0.5 * vn(t * 9 + 3, 4.1)); };
  for (let y = 0; y < H; y++) {
    const t = y / (H - 1), m = mid(t), hw = half(t);
    for (let x = 0; x < W; x++) {
      const d = Math.abs(x + 0.5 - m) - hw, i = y * W + x; // d < 0 속 · 0 근처 테
      const jag = (vn(x * 0.35 + fr * 0.7, y * 0.2) - 0.5) * 2.2;
      const e = d + jag;
      if (hw <= 0.3 && e > 0) continue;
      if (e < -2.2) { g[i] = ['rift', hw > 4 && e < -hw * 0.55 ? 0 : 1]; continue; }
      if (e < -0.8) { g[i] = ['rift', o.lips ? 2 : 6]; continue; }
      if (e < 0.6) { g[i] = ['rift', 5 + (hsh(y + fr * 7, 3) > 0.8 ? 1 : 0)]; continue; }
      if (e < 2.2 + o.glow) { const k = (2.2 + o.glow - e) / (1.6 + o.glow) * 16; if (k > BAY[y % 4][x % 4]) g[i] = ['rift', e < 1.4 ? 4 : 3]; }
    }
    // R2: 입술 안쪽 흰 조각(이빨) — 테 안쪽 가장자리에 띄엄띄엄
    if (o.teeth && hw > 3 && y % 5 === 0 && hsh(y, 9) > 0.35) for (const s of [-1, 1]) { const x = Math.round(m + s * (hw - 1.8)); for (let k = 0; k < 2; k++) { const j = (y + k) * W + x; if (y + k < H && x >= 0 && x < W) g[j] = ['rift', 6]; } }
  }
  return g;
}
// 곁가지 금(R3): 틈에서 옆으로 뻗는 가는 금
function cracks(g, W, H, n, seed) {
  for (let c = 0; c < n; c++) {
    let x = W / 2 + (hsh(c, seed) - 0.5) * 6, y = 10 + hsh(c, seed + 1) * (H - 20), dir = hsh(c, seed + 2) > 0.5 ? 1 : -1, dy = (hsh(c, seed + 3) - 0.5) * 0.9;
    const L = 10 + hsh(c, seed + 4) * W * 0.4;
    for (let s = 0; s < L; s++) { x += dir; y += dy + (vn(s * 0.3, c) - 0.5) * 0.8; const X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= W || Y >= H) break; const i = Y * W + X; if (!g[i] || g[i][1] >= 3) g[i] = ['rift', s < L * 0.5 ? 5 : 3]; }
  }
}
// R4 흉터: 닫힌 금 + 그을린 가장자리(ember 0~2) + 꺼져 가는 보라 점
function scar(W, H, fr) {
  const g = new Array(W * H).fill(null), cx = W / 2;
  for (let y = 0; y < H; y++) { const t = y / (H - 1), m = cx + (vn(t * 3 + 11, 1.7) - 0.5) * 10, s = Math.sin(Math.PI * t), hw = 1 + 9 * Math.pow(s, 0.7);
    for (let x = 0; x < W; x++) { const d = Math.abs(x + 0.5 - m), i = y * W + x, n = vn(x * 0.3, y * 0.15);
      if (d < 1) { g[i] = ['rift', hsh(y, fr) > 0.92 ? 4 : 1]; continue; }
      const e = d / hw + (n - 0.5) * 0.6;
      if (e < 0.35) g[i] = ['ember', 0]; else if (e < 0.7) g[i] = ['rock', 1]; else if (e < 1.0 && (e - 0.7) * 50 < BAY[y % 4][x % 4]) g[i] = ['rock', 2];
      if (e < 0.6 && s > 0.3 && hsh(x * 7 + y, 5 + fr) > 0.985) g[i] = ['ember', 2]; // 남은 불티
    } }
  return g;
}
// 실: 틈 아래에서 늘어진 몇 가닥(R1 · R2)
function threads(g, W, H, n, top, fr) {
  for (let c = 0; c < n; c++) { let x = W / 2 + (hsh(c, 21) - 0.5) * 8; const L = H * (0.15 + 0.2 * hsh(c, 22));
    for (let s = 0; s < L; s++) { const X = Math.round(x + Math.sin(s * 0.12 + c + fr * 0.5) * 1.2), Y = Math.round(top + s); if (Y >= H || X < 0 || X >= W) break; const i = Y * W + X; if (!g[i]) g[i] = ['rift', s < L * 0.6 ? 4 : 3]; } }
}
const STAGE = {
  rift_r1: { W: 40, H: 72, ax: 20, ay: 36, fn: fr => { const g = slit(40, 72, { w0: 6, t0: 0.08, t1: 0.82, wob: 4, glow: 1.5 }, fr); threads(g, 40, 72, 3, 58, fr); return g; } },
  rift_r2: { W: 72, H: 150, ax: 36, ay: 75, fn: fr => { const g = slit(72, 150, { w0: 13, t0: 0.04, t1: 0.9, wob: 8, glow: 2.5, lips: 1, teeth: 1, pw: 0.6 }, fr); threads(g, 72, 150, 5, 130, fr); return g; } },
  rift_r3: { W: 96, H: 200, ax: 48, ay: 200, fn: fr => { const g = slit(96, 200, { w0: 15, t0: -0.05, t1: 1.05, wob: 14, glow: 3, pw: 0.35, lean: 0.12 }, fr); cracks(g, 96, 200, 7, 40 + fr); return g; } },
  rift_r4: { W: 96, H: 200, ax: 48, ay: 200, fn: fr => scar(96, 200, fr) },
};
function build() {
  const out = {};
  for (const k in STAGE) { const s = STAGE[k], frames = [0, 1, 2, 3].map(fr => s.fn(fr)); out[k] = { W: s.W, H: s.H, ax: s.ax, ay: s.ay, frames }; }
  return out;
}
module.exports = { build, STAGE };
