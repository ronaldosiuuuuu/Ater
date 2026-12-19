'use strict';
// 월드 스프라이트의 「실루엣 + 테빛」 칠하기(2단계 · 주인 결정 1).
// 몸은 어두운 덩이로 두고(재질 램프의 0~3단 · 불 쪽 면만 한 단 밝다), 모양은 가장자리의 테빛이 말한다:
//   따뜻한 테빛 = 인물 앞쪽 위(제 칼 · 마주한 불)에서, 찬 테빛 = 등 뒤(굴 · 균열의 보랏빛)에서.
// 테빛은 화면 칸에서 찾는다: 빛 쪽 이웃 칸이 비었거나 훨씬 뒤에 있으면(깊이가 뛴다) 그 칸은 가장자리다.
// 얼굴은 따로 그리지 않는다: 옆얼굴 가장자리(이마 · 코 · 턱)에 테빛이 몇 칸 앉고, 눈에 빛점 하나.
// 오프라인 도구다. 게임 코드는 이 파일을 읽지 않는다.
const { v3 } = require('./figv2');
const { R2 } = require('./pal2');

// 테빛 램프(월드 전용 · 이 모듈이 R2에 올린다). 따뜻한 쪽은 불빛, 찬 쪽은 균열 쪽 보랏빛(진한 보라 예약색보다 흐리다)
const RIMR = {
  wRimW: ['#3a1a14', '#7a3a22', '#c26a3a', '#f0a466', '#ffdcae'],
  wRimC: ['#1c1830', '#2e2850', '#4a4280', '#7468b0'],
};
for (const k in RIMR) if (!R2[k]) R2[k] = RIMR[k];

// 기본 빛 방향(몸 좌표 · 인물은 +z를 본다 · 카메라는 그의 오른쪽 앞): 빛을 「향하는」 방향
const WARM = v3.nrm([0.45, 0.55, 0.8]);   // 앞 · 위 · 조금 먼 쪽(카메라 반대편)에서 스친다
const COOL = v3.nrm([0.35, 0.25, -0.9]);  // 등 뒤

// 재질 → 어두운 몸에서 쓸 단(램프가 7단이면 0~6). base = 그늘, lit = 불 쪽 면
const BASE = {
  skin: [1, 2, 3], skinS: [1, 2, 3], skinC: [1, 2, 3],
  cloth: [1, 1, 2], cloak: [1, 2, 3], coatR: [1, 2, 3], dress: [1, 2, 3], robe: [1, 1, 2], leath: [0, 1, 2], wood: [1, 2, 3], iron: [1, 2, 3],
  steel: [2, 3, 4], hairK: [0, 1, 2], hairR: [1, 2, 3], hairB: [0, 1, 2], hairL: [1, 2, 3], hairW: [1, 2, 3], rock: [1, 2, 3], snow: [2, 3, 4],
};
// 테빛이 앉을 때 재질마다 고르는 색: 살 · 칼날은 제 램프의 밝은 단(따뜻한 살빛 · 쇠빛), 나머지는 공통 테빛 램프
const RIMOWN = { skin: [4, 5, 6], skinS: [4, 5, 6], steel: [4, 5, 6] };

// 투영된 화면 방향(빛을 향하는 쪽): 칸 (dx, dy) 단위 벡터
function screenDir(C, origin, d) {
  const a = C.proj(origin), b = C.proj(v3.add(origin, v3.mul(d, 0.5)));
  const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l];
}

/* 칠하기. img = figv2.trace 결과, M = 재질 표(c.m → {ramp, fn?}), o:
     warm / cool: 몸 좌표의 빛 방향(위 기본값) · warmK / coolK: 0이면 끈다 · thr: 깊이 뜀(머리 단위)
     hot(c): 스스로 빛나는 칸이면 [램프, 단]을 돌려준다(달군 칼날 등) */
function rimShade(img, M, o = {}) {
  const { W, H, px, C } = img, g = new Array(W * H).fill(null);
  // 빛은 카메라에 붙인다(화면 오른쪽 위 앞 = 인물이 보는 쪽에서 스치는 불 · 왼쪽 = 등 뒤의 보랏빛). 카메라를 굴려도(눕기 · 구르기) 불은 늘 화면 위쪽
  const cam = (a, b, c2) => v3.nrm(v3.add(v3.add(v3.mul(C.r, a), v3.mul(C.u, b)), v3.mul(C.f, c2)));
  const wv = o.warmV || [0.6, 0.8, 0.55], cv = o.coolV || [-0.85, 0.2, 0.6];
  const warm = o.warm || cam(wv[0], wv[1], wv[2]), cool = o.cool || cam(cv[0], cv[1], cv[2]), wk = o.warmK == null ? 1 : o.warmK, ck = o.coolK == null ? 1 : o.coolK, thr = o.thr || 0.35;
  const org = o.org || [0, 3, 0];
  const dW = o.dW || ((l => [wv[0] / l, -wv[1] / l])(Math.hypot(wv[0], wv[1]))), dC = o.dC || ((l => [cv[0] / l, -cv[1] / l])(Math.hypot(cv[0], cv[1])));
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? null : px[y * W + x];
  // 빛 쪽으로 k칸 가면 빈 칸이거나 깊이가 thr보다 멀어지는가
  const edge = (x, y, c, d, k) => { const q = at(Math.round(x + d[0] * k), Math.round(y + d[1] * k)); if (!q) return 1; return q.t - c.t > thr ? 1 : 0; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, c = px[i]; if (!c) continue;
    const Mm = M[c.m] || { ramp: c.m }, ramp = Mm.ramp, R = R2[ramp]; if (!R) continue;
    if (o.hot) { const h = o.hot(c, Mm); if (h) { g[i] = h; continue; } }
    if (Mm.fixed) { g[i] = Mm.fixed; continue; }
    const nw = v3.dot(c.n, warm), nc = v3.dot(c.n, cool);
    const B = BASE[ramp] || [1, 2, 3], N = R.length;
    // 몸: 그늘 한 단 · 불 쪽 면 한 단 더(넓은 면에서 두 단까지). 7단이 아닌 램프는 한 단 내린다
    let s = nw > 0.62 ? B[2] : nw > 0.12 ? B[1] : B[0];
    if (N < 7) s = Math.max(0, s - 1);
    if (Mm.dim) s = Math.max(0, s - Mm.dim);
    let col = [ramp, Math.min(N - 1, s)];
    // 따뜻한 테빛: 빛 쪽 1칸이 가장자리면 밝은 단 · 2칸이면(둥근 면이 빛을 향할 때만) 한 단 낮게
    if (wk > 0 && nw > 0.25 && !Mm.noRim) {
      const e1 = edge(x, y, c, dW, 1), e2 = !e1 && nw > 0.45 && wk > 0.6 ? edge(x, y, c, dW, 2) : 0;
      if (e1 || e2) {
        const own = RIMOWN[ramp], lvl = e1 ? (nw > 0.55 ? 2 : 1) : 0;
        col = own ? [ramp, own[Math.min(own.length - 1, lvl + (wk < 0.6 ? -1 : 0))]] : ['wRimW', Math.max(0, Math.min(4, lvl + 2 - (wk < 0.6 ? 1 : 0) - (e1 ? 0 : 1)))];
      }
    }
    // 찬 테빛: 1칸 · 따뜻한 테빛이 앉지 않은 곳에만
    if (ck > 0 && col[0] !== 'wRimW' && nc > 0.3 && !(RIMOWN[ramp] && col[1] >= RIMOWN[ramp][0]) && nc > 0 && !Mm.noRim && edge(x, y, c, dC, 1)) col = ['wRimC', nc > 0.4 && ck >= 1 ? 2 : 1];
    g[i] = col;
  }
  return g;
}
// 바깥 윤곽: 빈 칸 가운데 몸에 닿은 칸을 그 재질의 가장 어두운 단으로(테빛 칸에 닿으면 테빛 램프의 0단 = 불빛 번짐 대신 어두운 선)
function rimOutline(g, W, H) {
  const o = g.slice();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (g[i]) continue; let nb = null;
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; if (g[yy * W + xx]) { nb = g[yy * W + xx]; break; } }
    if (nb) o[i] = /^wRim/.test(nb[0]) ? ['robe', 0] : [nb[0], 0];
  }
  for (let i = 0; i < g.length; i++) g[i] = o[i];
}
// 외톨이 테빛 칸 지우기(몸 안에 홀로 뜬 테빛 한 칸 = 이름 없는 점)
function rimClean(g, W, H) {
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, c = g[i]; if (!c || !/^wRim/.test(c[0])) continue;
    let n = 0, empty = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const q = g[(y + dy) * W + x + dx]; if (!q) empty++; else if (/^wRim/.test(q[0])) n++; }
    if (n === 0 && empty === 0) { let best = null; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = g[(y + dy) * W + x + dx]; if (q && !/^wRim/.test(q[0])) { best = q; break; } } if (best) g[i] = best; } }
}
module.exports = { rimShade, rimOutline, rimClean, WARM, COOL, RIMR };
