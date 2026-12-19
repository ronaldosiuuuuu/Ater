'use strict';
// 3차 · 6장 「불티」: 굴 천장에 별처럼 떠 있던 불티가 하나씩 내려와 울란에게 건너온다(소설 1045~1056).
// 넷은 서로 다른 불이다 — 보면 누구 것인지 알 수 있게 꼴 · 빛깔을 가른다:
//   ember_archer(사수 · 요르) = 위로 선 금빛 불혀 + 아래 깃 두 점 · ember_spear(창술사 · 미라) = 길쭉한 주홍 마름모(창끝)
//   ember_shield(방패잡이 · 도른) = 넓고 둥근 검붉은 원판에 금빛 테(방패 가운데 쇠) · ember_small(가장 작으나 가장 밝은 · 페이) = 작은 흰 심에 긴 빛살 넷
//   ember_dan(단장) = 크고 낮게 타는 진홍 숯덩이(필요할 때)
// 장: <열쇠> = 매달려 반짝이는 되풀이 4장(15×15 · 가운데 발 자리) · <열쇠>_fall = 내려오는 꼬리 3장(15×34 · 불티 자리 = 발 자리, 꼬리는 위로)
// fx_ember_in = 가슴에 닿아 스며드는 한 번(31×31 · 6장 fps 12) · fx_ember_mark = 가슴에 남는 작은 불씨 넷 자리(아래 설명)
const { CH, RAMPS } = require('./core');
const C = (m, s) => { const n = RAMPS[m].length; s = s < 0 ? 0 : s; return CH[m][Math.min(n - 1, s | 0)]; };
const G = (w, h) => Array.from({ length: h }, () => new Array(w).fill('.'));
const rows = g => g.map(r => r.join(''));
const hsh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
// 칠하기: 더 밝은 칸만 덮는다(겹쳐 그려도 심이 흐려지지 않게)
const RANK = {}; for (const m of ['fire', 'fireA', 'gold', 'goldA', 'ember', 'white', 'sepia', 'riftA', 'coat', 'tblue']) RAMPS[m].forEach((_, i) => { RANK[CH[m][i]] = (m.endsWith('A') ? 0 : 10) + i + (m === 'white' ? 20 : 0); });
const P = (g, x, y, m, s) => { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= g.length || x < 0 || x >= g[0].length) return; const c = C(m, s), o = g[y][x]; if (o === '.' || (RANK[c] || 0) >= (RANK[o] || 0)) g[y][x] = c; };

// 하나의 불티 꼴(가운데 cx,cy · 장 f · 밝기 k 0..1)
const KIND = {
  archer(g, cx, cy, f, k) { // 금빛 불혀(위로 선다) · 아래 깃 두 점
    const lean = [0, 1, 0, -1][f % 4] * 0.5;
    for (let y = -6; y <= 3; y++) for (let x = -3; x <= 3; x++) {
      const t = (y + 6) / 9, w = 0.4 + Math.sin(t * Math.PI * 0.95) * 2.3 * (y > 1 ? 0.8 : 1), xx = x - lean * (1 - t);
      const d = Math.abs(xx) / w; if (d > 1) { if (d < 1.5 && y > -4) P(g, cx + x, cy + y, 'goldA', 1); continue; }
      P(g, cx + x, cy + y, d < 0.38 && y > -3 ? 'white' : 'gold', d < 0.38 && y > -3 ? 0 : d < 0.7 ? 4 : 3);
    }
    for (const s of [-1, 1]) { P(g, cx + s * 2, cy + 4, 'gold', 3); P(g, cx + s * 3, cy + 5, 'gold', 2); if (f % 2) P(g, cx + s * 4, cy + 6, 'goldA', 2); }
  },
  spear(g, cx, cy, f, k) { // 주홍 창끝 마름모(위아래로 길다)
    const L = 6 + (f % 2), Wd = 2.2;
    for (let y = -L; y <= L; y++) for (let x = -3; x <= 3; x++) {
      const d = Math.abs(x) / Wd + Math.abs(y) / L; if (d > 1) { if (d < 1.35) P(g, cx + x, cy + y, 'fireA', 4); continue; }
      P(g, cx + x, cy + y, 'fire', d < 0.3 ? 7 : d < 0.55 ? 6 : d < 0.8 ? 4 : 3);
    }
    P(g, cx, cy - L - 1, 'fire', 5); if (f === 1) P(g, cx, cy - L - 2, 'fireA', 5); // 끝에서 튀는 한 점
  },
  shield(g, cx, cy, f, k) { // 넓은 원판 · 금빛 테 · 검붉은 둘레(묵직하게 천천히 숨)
    const R = 3.3 + [0, 0.2, 0.35, 0.2][f % 4];
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
      const d = Math.hypot(x, y) / R; if (d > 1) { if (d < 1.28) P(g, cx + x, cy + y, 'fireA', 2); continue; }
      const ring = d > 0.66 && d < 0.86;
      P(g, cx + x, cy + y, ring ? 'gold' : d < 0.3 ? 'gold' : 'ember', ring ? 3 : d < 0.3 ? 4 : d < 0.66 ? 3 : 1);
    }
    P(g, cx, cy, 'white', 0);
  },
  small(g, cx, cy, f, k) { // 가장 작으나 가장 밝은: 흰 심 + 긴 빛살 넷(길이가 숨 쉰다) + 사이 빛살
    const L = [5, 6, 7, 6][f % 4];
    for (let i = 1; i <= L; i++) { const s = i < 2 ? ['white', 0] : i < L - 2 ? ['fire', 7] : ['fire', 6];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P(g, cx + dx * i, cy + dy * i, s[0], s[1]); }
    for (let i = 1; i <= (f % 2 ? 2 : 3); i++) for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) P(g, cx + dx * i, cy + dy * i, i === 1 ? 'fire' : 'fireA', i === 1 ? 7 : 6);
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) P(g, cx + x, cy + y, 'white', 0);
  },
  dan(g, cx, cy, f, k) { // 작은 숯 한 덩이: 검붉은 몸에 금 간 자리만 달아오르고 가운데가 천천히 숨 쉰다(과자처럼 둥근 판이 아니게 모가 났다)
    const R = ['   aab  ', ' abbcba ', 'abcdecb ', ' bcedcba', '  abbba ', '   aa   '];
    const hot = [0, 1, 1, 0][f % 4];
    R.forEach((r, y) => [...r].forEach((c, x) => { if (c === ' ') return; const X = cx - 4 + x, Y = cy - 3 + y;
      if (c === 'a') P(g, X, Y, 'ember', 0); else if (c === 'b') P(g, X, Y, 'ember', 1); else if (c === 'c') P(g, X, Y, 'ember', 2 + hot);
      else if (c === 'd') P(g, X, Y, 'fire', 5 + hot); else P(g, X, Y, 'fire', 6 + hot); }));
    if (f % 4 === 2) P(g, cx + 1, cy - 4, 'fireA', 3); // 위로 뜨는 작은 불똥
  },
};
// 짙은 테 한 겹(어둠 위에서도 떠 보이게 · 'lighter'로 그리면 테는 보이지 않는다)
const ring = g => { const o = g.map(r => r.slice()); for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => g[y + b] && g[y + b][x + a] && g[y + b][x + a] !== '.' && (RANK[g[y + b][x + a]] || 0) >= 10)) o[y][x] = 'k'; return o; };
const NAMES = ['archer', 'spear', 'shield', 'small', 'dan'];
// 꼬리: 위로 길게, 꼴마다 빛깔(사수 금 · 창 주홍 · 방패 검붉음 · 작은 것 흰빛)
const TAIL = { archer: ['gold', 4, 'goldA'], spear: ['fire', 5, 'fireA'], shield: ['ember', 3, 'fireA'], small: ['fire', 7, 'fireA'], dan: ['ember', 2, 'fireA'] };

function build() {
  const S = {};
  for (const n of NAMES) {
    S['ember_' + n] = { w: 15, h: 15, ax: 7, ay: 7, fps: n === 'shield' || n === 'dan' ? 4 : 7, loop: 1, f: [0, 1, 2, 3].map(f => { const g = G(15, 15); KIND[n](g, 7, 7, f, 1); return rows(ring(g)); }) };
    S['ember_' + n + '_fall'] = { w: 15, h: 34, ax: 7, ay: 26, fps: 12, loop: 1, f: [0, 1, 2].map(f => { const g = G(15, 34); const [m, s, mA] = TAIL[n];
      for (let y = 0; y < 22; y++) { const t = y / 22, wob = Math.round(Math.sin(y * 0.5 + f * 2.1) * 0.6);
        if (hsh(y, f, 7) < 0.25 + t * 0.6 || y > 15) P(g, 7 + wob, 4 + y, t > 0.7 ? m : mA, t > 0.7 ? s - 1 : Math.max(0, s - 2 + Math.round(t * 2)));
        if (y > 12 && hsh(y, f, 9) > 0.55) P(g, 7 + wob + (y & 1 ? 1 : -1), 4 + y, mA, s - 2); }
      for (let i = 0; i < 3; i++) { const yy = 2 + Math.floor(hsh(i, f, 11) * 18); P(g, 7 + (hsh(i, f, 12) > 0.5 ? 2 : -2), yy, mA, s - 1); } // 떨어지는 불똥
      KIND[n](g, 7, 26, f, 1); return rows(g); }) };
  }
  // 스며듦: 닿는 순간 흰 번쩍 → 고리가 퍼지며 엷어진다 → 불똥 몇 점
  S.fx_ember_in = { w: 31, h: 31, ax: 15, ay: 15, fps: 12, f: [0, 1, 2, 3, 4, 5].map(f => { const g = G(31, 31), c = 15;
    if (f === 0) { for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const d = Math.hypot(x, y); if (d <= 3.2) P(g, c + x, c + y, d < 1.6 ? 'white' : 'fire', d < 1.6 ? 0 : 7); } for (let i = 4; i <= 9; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) P(g, c + dx * i, c + dy * i, i < 7 ? 'fire' : 'fireA', i < 7 ? 7 : 6); return rows(g); }
    const R = [0, 5, 8, 11, 13, 14][f], th = f < 3 ? 1.3 : 0.8;
    for (let a = 0; a < 96; a++) { const t = a / 96 * Math.PI * 2; for (let q = -th; q <= th; q += 0.5) { const x = c + Math.cos(t) * (R + q), y = c + Math.sin(t) * (R + q); if (f >= 4 && hsh(a, f, 3) > 0.45) continue; P(g, x, y, f < 3 ? 'fire' : 'fireA', f < 3 ? 7 - f : 6 - f); } }
    if (f < 4) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (Math.hypot(x, y) <= 2.2 - f * 0.4) P(g, c + x, c + y, 'fire', 7);
    for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2 + 0.3, r = R * 0.6 + f; if (f > 1) P(g, c + Math.cos(t) * r, c + Math.sin(t) * r, 'fire', 6); }
    return rows(g); }) };
  // 검날을 타고 오르는 불혀(fx_tongue_s · m · l): 화면이 손잡이 → 검 끝 줄을 따라 단계만큼 촘촘히 세운다. 발 자리 = 불혀 밑(검날 위 한 점).
  // 꼴: 아래가 둥글고 위로 갈수록 가늘어지며 끝이 바람 없이 휘는 불혀 · 심은 희고 겉은 주황 · 끝은 검붉게 꺼진다. 4장 되풀이(키마다 다른 박자)
  for (const [nm, w, h, ph] of [['s', 5, 9, 0], ['m', 7, 13, 1], ['l', 9, 18, 2]]) {
    S['fx_tongue_' + nm] = { w, h, ax: w >> 1, ay: h - 1, fps: 10, loop: 1, f: [0, 1, 2, 3].map(f => { const g = G(w, h), c = (w - 1) / 2;
      const sway = [0, 0.8, 0, -0.8][(f + ph) % 4], hh = h - ([0, 1, 0, 2][(f + ph) % 4]);
      for (let y = 0; y < h; y++) { const t = (h - 1 - y) / (hh - 1); if (t > 1) continue; const wd = (w / 2) * (t < 0.25 ? 0.5 + t * 2 : Math.pow(1 - (t - 0.25) / 0.75, 0.8) * 1.0), xc = c + sway * t * t * 2;
        for (let x = 0; x < w; x++) { const d = Math.abs(x - xc) / Math.max(0.5, wd); if (d > 1) continue;
          const v = t > 0.86 ? (d < 0.5 ? 3 : 2) : d < 0.28 && t > 0.08 && t < 0.5 ? 7 : d < 0.55 ? 6 : d < 0.8 ? 5 : 4; P(g, x, y, 'fire', v); } }
      return rows(g); }) };
  }
  // fx_ember_cross(FINAL): 불티가 가슴으로 들어가며 몸 안에서 불길이 한 번 크게 피어오른다 — 사람 몸 크기, 굵은 기둥이 아니라 가슴에서 위로 가늘게 갈라지는 불혀.
  // 48×64 · 발 자리(24, 63) = 울란 발 · 가슴 = 발에서 28칸 위 · 8장 fps 14 한 번
  { const W = 48, H = 64, cx = 24, cy = 63 - 28;
    S.fx_ember_cross = { w: W, h: H, ax: cx, ay: H - 1, fps: 14, f: [0, 1, 2, 3, 4, 5, 6, 7].map(f => { const g = G(W, H);
      const up = [0.15, 0.45, 0.8, 1.0, 1.0, 0.85, 0.6, 0.35][f], br = [1, 1, 0.95, 0.85, 0.7, 0.55, 0.4, 0.25][f];
      // 가슴의 흰 심(처음 두 장은 크게 번쩍)
      const r0 = [4.5, 3.6, 2.8, 2.4, 2, 1.6, 1.2, 0.8][f]; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= r0) P(g, cx + x, cy + y, d < r0 * 0.5 ? 'white' : 'fire', d < r0 * 0.5 ? 0 : 7); else if (d <= r0 + 1.5 && f < 4) P(g, cx + x, cy + y, 'fireA', 6); }
      // 위로 갈라지는 불혀 다섯(가운데가 가장 길다) — 가슴에서 머리 위까지
      [[0, 1.0, 3.2], [-4, 0.7, 2.2], [4, 0.76, 2.4], [-8, 0.45, 1.6], [8, 0.5, 1.6]].forEach(([dx, hk, wk], i) => { const h = 34 * hk * up; if (h < 2) return;
        for (let k = 0; k < h; k++) { const t = k / h, x0 = cx + dx * (0.4 + t * 0.8) + Math.sin(t * 4 + f * 1.3 + i) * 1.4 * t, wd = wk * (1 - t) * (t < 0.2 ? 0.5 + t * 2.5 : 1), y = cy - k;
          for (let x = Math.floor(x0 - wd - 1); x <= x0 + wd + 1; x++) { const d = Math.abs(x + 0.5 - x0) / Math.max(0.5, wd); if (d > 1) continue; const v = Math.round((d < 0.35 && t < 0.6 ? 7 : d < 0.7 ? 6 : 4) * br + (1 - br) * 2); P(g, x, y, 'fire', Math.max(2, v)); } } });
      // 몸을 따라 아래로 번지는 열(발까지 엷게) · 불똥
      if (f >= 1 && f <= 5) for (let y = cy + 3; y < H - 2; y += 2) { const t = (y - cy) / (H - cy), w = 5 - t * 2; for (const s2 of [-1, 1]) if (hsh(y, f, 61 + s2) > 0.4) P(g, cx + s2 * Math.round(w), y, 'fireA', 5); }
      for (let i = 0; i < 10; i++) { const a = hsh(i, 1, 71) * Math.PI * 2, r = 4 + f * 3 * hsh(i, 2, 71); if (f > 1) P(g, cx + Math.cos(a) * r, cy - Math.abs(Math.sin(a)) * r * 1.4, 'fire', f < 5 ? 6 : 4); }
      return rows(g); }) };
  }
  // fx_sword_climb(FINAL): 대검 날을 타고 오르는 불길 · 아래 굵고 위로 가늘게 · 가운데 흰 줄. 9×52 · 발 자리(4, 51) · 6장 되풀이.
  // 화면이 아래부터 k/5만큼만 잘라 그린다(위 끝이 늘 불혀 끝이 되도록 줄마다 혀 끝 모양을 되풀이한다)
  S.fx_sword_climb = { w: 9, h: 52, ax: 4, ay: 51, fps: 12, loop: 1, f: [0, 1, 2, 3, 4, 5].map(f => { const g = G(9, 52);
    for (let y = 51; y >= 0; y--) { const t = (51 - y) / 51, lick = ((y + f * 3) % 9) / 9, wd = (3.6 - t * 2.2) * (0.6 + 0.4 * Math.sin(lick * Math.PI)), xc = 4 + Math.sin(y * 0.35 + f * 1.05) * (0.4 + t * 0.6);
      for (let x = 0; x < 9; x++) { const d = Math.abs(x + 0.5 - (xc + 0.5)) / Math.max(0.5, wd); if (d > 1) continue; P(g, x, y, d < 0.25 ? 'white' : 'fire', d < 0.25 ? 0 : d < 0.55 ? 6 : d < 0.8 ? 5 : 3); } }
    return rows(g); }) };
  // flame_mem(3차 다시 그림 · 좋았던 날의 기억이 타는 불기둥): 어느 배율에서도 불로 읽히게 — 아래 둥근 불바닥, 위로 갈수록 갈라지는 불혀 다발,
  // 꼭대기는 떨어져 나간 불혀 조각과 불똥. 눈 · 지느러미처럼 읽히는 둥근 덩어리를 만들지 않는다(가장자리는 늘 위로 뾰족).
  // 48×74 · 발 자리(23, 70) · 0~6장 솟아오름 · 7~9장 다 오른 뒤 일렁임(화면은 끝 세 장을 되풀이한다)
  { const W = 48, H = 74, cx = 23, by = 70;
    const col = (g, f, k) => { const top = by - 66 * k;
      // 불혀 다섯 가닥(가운데가 가장 높다): 각 가닥 = 아래 넓고 위로 뾰족, 장마다 좌우로 휜다
      const T = [[0, 1.0, 6.2], [-6, 0.62, 4.2], [6, 0.7, 4.4], [-11, 0.34, 3.0], [11, 0.4, 3.2]];
      T.forEach(([dx, hk, wk], i) => { const h = (by - top) * hk * (0.9 + 0.1 * Math.sin(f * 2.1 + i * 1.7)), x0 = cx + dx * (0.5 + 0.5 * k);
        for (let y = by; y > by - h; y--) { const t = (by - y) / h, sway = Math.sin(t * 3.4 + f * 1.9 + i) * 2.2 * t * t, wd = wk * (t < 0.15 ? 0.7 + t * 2 : Math.pow(1 - (t - 0.15) / 0.85, 0.9));
          for (let x = Math.floor(x0 - wk - 4); x <= x0 + wk + 4; x++) { const d = Math.abs(x + 0.5 - (x0 + sway)) / Math.max(0.6, wd); if (d > 1) continue;
            const hot = i === 0 ? 1 : 0.6, v = t > 0.88 ? 3 : d < 0.3 * hot && t < 0.55 ? 7 : d < 0.55 ? 6 : d < 0.8 ? 5 : 4; P(g, x, y, 'fire', v); } } });
      // 떨어져 나간 불혀 조각 · 불똥
      for (let i = 0; i < 7; i++) { const t = (hsh(i, f, 51) + f * 0.13) % 1, y = Math.round(by - (by - top) * (0.75 + t * 0.4)), x = Math.round(cx + (hsh(i, 2, 52) - 0.5) * 16 * k);
        if (y < 1) continue; P(g, x, y, 'fire', t < 0.5 ? 5 : 3); if (t < 0.4) P(g, x, y + 1, 'fire', 4); }
      // 불바닥
      for (let x = -12; x <= 12; x++) for (let y = -2; y <= 1; y++) { const d = Math.hypot(x / 12, y / 2.5); if (d > 1) continue; P(g, cx + x, by + y, 'fire', d < 0.4 ? 6 : d < 0.75 ? 5 : 3); }
    };
    S.flame_mem = { w: W, h: H, ax: cx, ay: by, fps: 10, f: [0.18, 0.32, 0.48, 0.64, 0.78, 0.9, 1.0, 1.0, 0.97, 1.0].map((k, f) => { const g = G(W, H); col(g, f, k); return rows(g); }) };
  }
  return S;
}
module.exports = { build };
