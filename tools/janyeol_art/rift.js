'use strict';
// 3차 · 균열을 「상대」로: 가는 금 한 줄이 아니라 찢어진 입 — 들쭉날쭉한 검은 입술(이빨) · 보랏빛 테 · 안쪽 깊이(멀어지는 보랏빛 점이 흘러간다) ·
// 입을 가로지르는 실 · 가장자리에서 늘어져 흔들리는 실. 빛은 균열 자신이 낸다(테가 가장 밝다).
//   rift_tall(72×150 · 천장에서 바닥까지 · 6장 기본 4장) · rift_tall2(끊기 때 · 더 벌어지고 떤다) · rift_close(닫힘 4장: 좁아져 실금) — 발 자리 아래 가운데(ax 36 · ay 149)
//   rift_maw(76×76 · 5장 단장 머리 위 허공 · ax 38 · ay 75) fn: idle0 · idle1 · gather(실을 모은다 · 안이 밝아진다) · lash(내뻗는다) · recoil(흰 말에 움찔 · 오므라든다)
const { CH, RAMPS } = require('./core');
const C = (m, s) => { const n = RAMPS[m].length; return CH[m][Math.max(0, Math.min(n - 1, s | 0))]; };
const G = (w, h) => Array.from({ length: h }, () => new Array(w).fill('.'));
const rows = g => g.map(r => r.join(''));
const hsh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const P = (g, x, y, m, s) => { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= g.length || x < 0 || x >= g[0].length) return; g[y][x] = m === 'k' ? 'k' : C(m, s); };
const at = (g, x, y) => { x = Math.round(x); y = Math.round(y); return y >= 0 && y < g.length && x >= 0 && x < g[0].length ? g[y][x] : null; };
const sm = (y, s, sc) => { const a = Math.floor(y / sc), t = y / sc - a, u = t * t * (3 - 2 * t); return hsh(a, 0, s) * (1 - u) + hsh(a + 1, 0, s) * u; }; // 부드러운 잡음

// o: { W, H, cx, top, bot, hw 최대 반폭, f 장, open 벌어짐 배수, tr 떨림, gather 0..1, lash -1|0|1 (실이 뻗는 쪽), recoil 0..1, threads 개수, seed }
function riftFrame(o) {
  const { W, H, f } = o, g = G(W, H), cx = o.cx, top = o.top, bot = o.bot, L = bot - top, seed = o.seed || 1;
  const open = (o.open == null ? 1 : o.open) * (1 - 0.45 * (o.recoil || 0)), tr = o.tr || 0;
  // 가운데 줄: 번개처럼 꺾인다(10칸마다 마디) + 떨림
  const kink = y => { const a = Math.floor(y / 11), t = y / 11 - a; const k0 = (hsh(a, 1, seed) - 0.5) * 5, k1 = (hsh(a + 1, 1, seed) - 0.5) * 5; return k0 + (k1 - k0) * t; };
  const midX = y => cx + kink(y) + Math.sin(y * 0.11 + f * 0.9) * (0.4 + tr * 1.0) + (tr ? ((hsh(y >> 2, f, seed + 5) - 0.5) * tr * 1.6) : 0);
  const env = y => { const t = (y - top) / L; if (t < 0 || t > 1) return 0; return Math.pow(Math.sin(t * Math.PI), 0.7) * (0.82 + 0.18 * Math.sin(t * 9 + 1)); };
  const hw = y => Math.max(0, o.hw * open * env(y) * (0.8 + 0.4 * sm(y + f * 3, seed, 6)) + (o.gather || 0) * 1.2 * env(y));
  const sideK = (y, side) => 0.75 + 0.5 * sm(y + side * 53, seed + 3 + side, 9); // 양쪽 폭이 다르다(비대칭)
  const saw = (y, side) => { const per = 5 + Math.floor(hsh(Math.floor(y / 7), side, seed + 11) * 4), t = ((y + side * 3 + Math.floor(f / 2)) % per) / per; return t < 0.7 ? t / 0.7 : (1 - t) / 0.3; }; // 찢긴 천 같은 이빨
  // 1) 바깥 빛(어둠 위 보랏빛 번짐) · 2) 입술 이빨(검정, 테 바깥으로 튀어나온 톱니) · 3) 테 · 4) 안
  for (let y = 0; y < H; y++) {
    const w = hw(y), m = midX(y); if (w <= 0.2) { if (env(y) > 0 || (y >= top - 2 && y <= bot + 2)) P(g, m, y, 'rift', w > 0.05 ? 3 : 2); continue; }
    for (let x = 0; x < W; x++) {
      const side0 = x + 0.5 - m < 0 ? 0 : 1, u = (x + 0.5 - m) / (w * sideK(y, side0)), au = Math.abs(u), side = side0;
      const tooth = saw(y, side) * (0.5 + 0.5 * sm(y + side * 29, seed + 13, 5)); // 0..1
      const lip = 1 + 0.18 + tooth * 0.55;      // 입술 바깥 끝
      if (au > lip + 0.45) continue;
      if (au > lip) { if (hsh(x, y, f + seed) < 0.35) P(g, x, y, 'riftA', au < lip + 0.2 ? 1 : 0); continue; }
      if (au > 1) { P(g, x, y, au > lip - 0.12 ? 'thread' : 'rift', au > lip - 0.12 ? 1 : 0); continue; }  // 검은 입술 · 바깥 끝은 짙은 보라
      if (au > 0.8) { const hot = sm(y + side * 19 + f * 4, seed + 9, 5) > 0.72 || o.recoil > 0.5; P(g, x, y, 'rift', hot && au > 0.88 ? 4 : au > 0.9 ? 3 : 2); continue; } // 테(가장 밝다)
      // 안: 테 쪽은 짙은 보라 → 가운데는 검정 · 안쪽 두 번째 금(깊이)
      const inner = Math.abs(au - (0.46 + 0.08 * Math.sin(y * 0.2 + f))) < 0.07;
      const gth = o.gather || 0;
      if (gth) { const core = au < 0.18 ? 4 : au < 0.34 ? 3 : au < 0.55 ? (y % 3 === f % 3 ? 2 : 1) : 0; P(g, x, y, 'rift', inner && core < 2 ? 1 : core); continue; } // 모으는 동안: 가운데 한 줄이 하얗게 달아오른다
      if (o.grain) { const gr = Math.abs(Math.sin((x + 0.5 - m) * 1.9 + y * 0.13 + f)) > 0.93 && hsh(x, y >> 1, seed + f) > 0.3; if (gr && au < 0.75) { P(g, x, y, 'rift', o.grain > 1 && au < 0.2 ? 4 : 3); continue; } } // 안쪽의 하얀 결(예고 · 찢기)
      if (o.slash && au < 0.22) { P(g, x, y, au < 0.1 ? 'white' : 'rift', au < 0.1 ? 0 : 4); continue; }
      P(g, x, y, 'rift', inner ? 1 : au > 0.6 ? 1 : 0);
    }
  }
  // 깊이: 안쪽에서 멀어지는(아래로 흘러가는) 작은 빛점
  for (let i = 0; i < Math.round(L / 6); i++) { const y = top + ((hsh(i, 0, seed) * L + f * (2 + (i % 3))) % L), w = hw(y), m = midX(y); if (w < 2.5) continue;
    const x = m + (hsh(i, 1, seed) - 0.5) * w * 1.1; if (at(g, x, y) === C('rift', 0) || at(g, x, y) === C('rift', 1)) P(g, x, y, 'rift', i % 4 ? 2 : 3); }
  // 갈라져 나간 금: 입술에서 바깥 위/아래로 비스듬히(공간이 깨진 금 · 검은 속 + 보랏빛 가)
  for (let i = 0; i < Math.round(L / 20); i++) { const side = hsh(i, 21, seed) > 0.5 ? 1 : -1, y0 = top + L * (0.08 + 0.84 * hsh(i, 22, seed)), w = hw(y0); if (w < 2) continue;
    const m = midX(y0), x0 = m + side * w * sideK(y0, side > 0 ? 1 : 0) * 1.1, len = (6 + hsh(i, 23, seed) * 12) * open, dy = (hsh(i, 24, seed) - 0.5) * 1.6;
    let x = x0, y = y0; for (let k = 0; k < len; k++) { x += side * 0.9; y += dy + (hsh(k, i, seed + 25) - 0.5) * 0.9; P(g, x, y, k < len * 0.4 ? 'rift' : 'rift', k < len * 0.4 ? 0 : 2); if (k < len * 0.4) { P(g, x, y - 1, 'rift', 3); P(g, x, y + 1, 'rift', 2); } else if (k === Math.floor(len) - 1) P(g, x, y, 'rift', 3); } }
  // 가로지르는 실(입을 꿰매려는 듯 · 처진다) — 장마다 조금씩 흔들린다
  const nT = o.threads == null ? 2 : o.threads;
  for (let i = 0; i < nT; i++) { const y0 = top + L * (0.12 + 0.76 * (i + hsh(i, 2, seed) * 0.6) / nT), w = hw(y0), m = midX(y0); if (w < 2) continue;
    const a = m - w * 0.95, b = m + w * 0.95, sag = 1.5 + hsh(i, 3, seed) * 2.5 + Math.sin(f * 1.6 + i) * 0.8 - (o.gather || 0) * 2;
    const slope = (hsh(i, 6, seed) - 0.5) * 1.4, gap = hsh(i, 7, seed) > 0.4; for (let x = Math.ceil(a); x <= b; x++) { const t = (x - a) / (b - a), y = y0 + Math.sin(t * Math.PI) * sag + (t - 0.5) * slope * w; if (gap && Math.abs(t - 0.55 - Math.sin(f) * 0.05) < 0.1) continue; if ((o.recoil || 0) > 0.5 && Math.abs(t - 0.5) < 0.12) continue; P(g, x, y, 'rift', ((x + i) % 4 === 0) ? 3 : 2); } }
  // 가장자리에서 늘어진 실: 입술 끝에서 바깥 아래로 휘며 흔들린다(lash면 그쪽으로 길게 뻗는다)
  const nH = Math.round(L / 19) + (o.lash ? 4 : 0);
  for (let i = 0; i < nH; i++) { const side = o.lash && i >= nH - 4 ? o.lash : i % 2 ? 1 : -1, y0 = top + L * (o.lash && i >= nH - 4 ? 0.2 + 0.16 * (i - nH + 4) + (hsh(i, 32, seed) - 0.5) * 0.1 : 0.1 + 0.8 * hsh(i, 4, seed)), w = hw(y0); if (w < 1.5) continue;
    const m = midX(y0), x0 = m + side * w * 1.35, lash = o.lash === side ? 1 : 0;
    const len = (lash ? 12 + hsh(i, 5, seed) * 18 : 5 + hsh(i, 5, seed) * 9) * (1 - 0.5 * (o.recoil || 0)) * (o.gather ? 1 - 0.6 * o.gather : 1);
    for (let k = 0; k < len; k++) { const t = k / len, x = x0 + side * (lash ? k * 0.95 : k * 0.18 + Math.sin(t * 2.4 + f * 1.3 + i) * 1.4 * t), y = y0 + (lash ? Math.sin(k * 0.35 + f + i) * 1.6 + k * ((hsh(i, 31, seed) - 0.35) * 0.9) : k);
      P(g, x, y, k < len * 0.5 ? 'rift' : 'thread', k < len * 0.5 ? 2 : 2); if (k < len * 0.35) P(g, x, y + 1, 'thread', 1); }
    if (lash) P(g, x0 + side * len * 0.95, y0, 'rift', 3); }
  // 모으기: 둘레의 실 조각이 입으로 빨려 든다
  if (o.gather) for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2 + f * 0.4, r = 10 + 6 * (1 - o.gather) + (f % 2) * 2, y0 = top + L / 2 + Math.sin(t) * r * 1.4, x0 = cx + Math.cos(t) * r;
    for (let k = 0; k < 3; k++) P(g, x0 + (cx - x0) * k * 0.08, y0 + (top + L / 2 - y0) * k * 0.08, 'thread', 2); }
  return rows(g);
}

function build() {
  const S = {};
  const T = (f, o) => riftFrame(Object.assign({ W: 72, H: 150, cx: 36, top: 0, bot: 149, hw: 12, f, seed: 3 }, o));
  S.rift_tall = { w: 72, h: 150, ax: 36, ay: 149, fps: 6, loop: 1, f: [0, 1, 2, 3].map(f => T(f, {})) };
  S.rift_tall2 = { w: 72, h: 150, ax: 36, ay: 149, fps: 12, loop: 1, f: [0, 1, 2, 3].map(f => T(f, { open: 1.35, tr: 1, threads: 3 })) };
  S.rift_close = { w: 72, h: 150, ax: 36, ay: 149, fps: 4, f: [0.75, 0.42, 0.18, 0.06].map((k, f) => T(f, { open: k, tr: f < 2 ? 1 : 0, recoil: f >= 2 ? 1 : 0, threads: f < 2 ? 2 : 0 })) };
  const Mw = (f, o) => riftFrame(Object.assign({ W: 76, H: 76, cx: 38, top: 2, bot: 73, hw: 8, f, seed: 7, threads: 2 }, o));
  S.rift_maw = { w: 76, h: 76, ax: 38, ay: 75, fps: 3, fn: ['idle0', 'idle1', 'gather', 'lash', 'recoil'],
    f: [Mw(0, {}), Mw(1, { open: 1.12 }), Mw(2, { gather: 1, open: 1.1 }), Mw(3, { open: 1.4, lash: 1, tr: 1 }), Mw(0, { recoil: 1 })] };
  // rift6(FINAL · 5장도 같이 씀): 6장 균열을 「상대」로 — 장 이름 idle0 · idle1 · tell(가장자리가 벌어지고 안에 하얀 결) · tear(크게 찢어 내리침: 가운데 흰 칼날) ·
  // snip(검은 실 여러 가닥이 왼쪽 = 울란 쪽으로 뻗음 · 오른쪽으로는 face -1) · stag(움찔하며 오므라듦 · 테가 하얗게). 72×150 · ax 36 · ay 149
  S.rift6 = { w: 72, h: 150, ax: 36, ay: 149, fps: 6, fn: ['idle0', 'idle1', 'tell', 'tear', 'snip', 'stag'],
    f: [T(0, {}), T(1, { open: 1.08 }), T(2, { open: 1.3, grain: 1, tr: 0.5 }), T(3, { open: 1.65, grain: 2, slash: 1, tr: 1 }), T(1, { open: 1.2, lash: -1, tr: 0.6, threads: 1 }), T(0, { recoil: 1, threads: 0 })] };
  // 움직이는 되풀이(장 번호 없이 그릴 때): 숨 쉬는 4장
  S.rift_maw_idle = { w: 76, h: 76, ax: 38, ay: 75, fps: 5, loop: 1, f: [0, 1, 2, 3].map(f => Mw(f, { open: 1 + 0.08 * Math.sin(f * Math.PI / 2) })) };
  return S;
}
module.exports = { build, riftFrame };
