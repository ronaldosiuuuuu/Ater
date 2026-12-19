'use strict';
// props, landmarks, the rift and threads at full size, memory cards, ember slots, the greatsword at each heat stage,
// the 1장 memory overlays (faded pictures made from the cast's own frames), and the art.md alias names.
const { V, Cv, shade, crop, RAMPS, CH, PAL } = require('./core');
const { sword } = require('./rig');
const { flame } = require('./others');

const hsh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const C = (m, s) => { const n = RAMPS[m].length; s = s < 0 ? n + s : s; return CH[m][Math.max(0, Math.min(n - 1, s | 0))]; };
// shaded sprite from canvas drawers: one fn per frame, canvas w×h with origin (ax,ay) = foot
function sprite(frames, w, h, ax, ay, fps, opt) { const g = frames.map(fn => { const cv = new Cv(w, h, ax, ay); fn(cv); return shade(cv, opt); }); return { w, h, ax, ay, f: g, fps }; }
// crop every frame to the union box, keep the anchor
function tight(s, pad = 0) { const c = crop(s.f, s.ax, s.ay, 0, pad); const o = Object.assign({}, s, { w: c.w, h: c.h, ax: c.ax, ay: s.ay - c.dy, f: c.f }); for (const k in s) if (Array.isArray(s[k]) && k !== 'f') o[k] = s[k].map(p => p && [p[0] - c.dx, p[1] - c.dy]); return o; }
// raw char grid helpers
const G = (w, h) => Array.from({ length: h }, () => new Array(w).fill('.'));
const P = (g, x, y, m, s) => { x = Math.round(x); y = Math.round(y); if (y < 0 || y >= g.length || x < 0 || x >= g[0].length) return; g[y][x] = m === 'k' ? 'k' : C(m, s); };
const on = (g, x, y) => y >= 0 && y < g.length && x >= 0 && x < g[0].length && g[y][x] !== '.';
const rows = g => g.map(r => r.join(''));
const outline = (g, ch) => { const o = []; for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) if (!on(g, x, y) && (on(g, x + 1, y) || on(g, x - 1, y) || on(g, x, y + 1) || on(g, x, y - 1))) o.push([x, y]); for (const [x, y] of o) g[y][x] = ch || 'k'; return g; };
const lum = c => { const h = PAL[c]; if (!h) return 0; return (0.3 * parseInt(h.slice(1, 3), 16) + 0.55 * parseInt(h.slice(3, 5), 16) + 0.15 * parseInt(h.slice(5, 7), 16)) / 255; };

// ---------------- the greatsword lying flat, at each heat stage (0 cold … 4 white) ----------------
const HEAT = [null, [['fire', 1], ['fire', 2]], [['fire', 2], ['fire', 3], ['fire', 4]], [['fire', 4], ['fire', 5], ['fire', 6]], [['fire', 6], ['fire', 7], ['white', 0]]];
function gsGrid(stage, melt) {
  const cv = new Cv(52, 16, 10, 8); const r = sword(cv, [0, 0], [1, 0], { len: 34 });
  let g = shade(cv).map(r2 => [...r2]);
  const steel = new Set([0, 1, 2, 3, 4, 5, 6].map(i => RAMPS.steel[i] && CH.steel[i]).filter(Boolean));
  const tipX = Math.round(r.tip[0] + 10);
  // melt: the last pixels of the blade round off and drip
  if (melt) for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) { if (!on(g, x, y)) continue; const d = tipX - x; if (d < melt * 3) { const keep = Math.abs(y - 8) <= Math.max(0, (melt * 3 - (melt * 3 - d)) * 0.5) && d >= 0; if (!keep || d < melt) g[y][x] = '.'; } }
  if (melt) { g = rows(g).map(r2 => [...r2]); for (let i = 0; i < melt; i++) { const x = tipX - melt * 3 + 2 + i * 2, y = 10 + i; if (y < g.length) g[y][x] = C('fire', 6 - i); } }
  if (stage > 0) { const H = HEAT[stage]; for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) { const c = g[y][x]; if (!steel.has(c)) continue; const t = (x - 12) / (tipX - 12); const near = stage === 4 ? 1 : Math.max(0, Math.min(1, (t - (1 - stage * 0.3)) / 0.3 + 0.2)); if (near <= 0) continue; const L = lum(c); const k = Math.min(H.length - 1, Math.floor(L * H.length * near + (stage >= 3 ? 0.6 : 0))); g[y][x] = C(H[k][0], H[k][1]); } }
  // heat halo for 3 · 4
  if (stage >= 3) { const add = []; for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) if (!on(g, x, y) && x > 12) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (on(g, x + dx, y + dy) && g[y + dy][x + dx] !== 'k') { add.push([x, y]); break; } } for (const [x, y] of add) g[y][x] = C('fireA', stage === 4 ? 6 : 4); }
  return { g: rows(g), tip: [tipX, 8], hilt: [10, 8] };
}
function greatsword() {
  const st = [0, 1, 2, 3, 4].map(s => gsGrid(s, 0)); const ml = [1, 2, 3].map(m => gsGrid(4, m));
  return {
    prop_gs: { w: 52, h: 16, ax: 26, ay: 12, fps: 1, f: st.map(s => s.g), tip: st.map(s => s.tip), hilt: st.map(s => s.hilt) },
    blade_heat: { w: 52, h: 16, ax: 10, ay: 8, fps: 1, f: st.map(s => s.g), tip: st.map(s => s.tip) },
    blade_melt: { w: 52, h: 16, ax: 10, ay: 8, fps: 4, f: ml.map(s => s.g), tip: ml.map(s => s.tip) },
  };
}
// ---------------- 화혼제(6장 뒤): 거의 녹아 버린 대검 ----------------
// 같은 자루 · 같은 크기(prop_gs와 같은 판 52×16 · 같은 발 자리)라서 그대로 바꿔 끼운다. 날이 물결치듯 휘고 가장자리가 이가 빠졌으며,
// 끝 3분의 1은 녹아 내려 둥근 덩이가 되었다. 겉은 그을린 쇠(검은 얼룩 · 패인 자리). 0 = 식은 것, 1~4 = prop_gs처럼 달아오른다.
function gsMeltGrid(stage) {
  const cv = new Cv(52, 16, 10, 8);
  const at = s => [s, 0];
  cv.ell(at(-3.8), 1.3, 1.3, 'iron', {});
  cv.cap(at(-3.2), at(1.4), 1.05, 1.05, 'grip', { pat: c => ((Math.round(c.lx * 0.9 + c.ly * 0.9)) & 1) ? 1 : -1 });
  // 날: 위 · 아래 가장자리를 따로 적는다(x = 날 밑동에서 센 거리)
  const top = [], bot = [];
  for (let x = 0; x <= 27; x++) {
    const wv = Math.sin(x * 0.3) * 0.45 + (x > 16 ? (x - 16) * 0.1 : 0); // 살짝 물결 · 끝으로 갈수록 처진다
    const nick = (x === 9 || x === 10) ? 0.9 : 0, nickB = (x === 19) ? 0.8 : 0; // 이 빠진 자리 둘
    const w = 2.1 - (x > 18 ? (x - 18) * 0.04 : 0);
    top.push([2.4 + x, -w + wv + nick]); bot.push([2.4 + x, w + wv - nickB]);
  }
  cv.poly(top.concat(bot.reverse()), 'iron', { form: 'ridge', axis: [[2.4, 0], [30, 1.0]], lift: 0, amb: 0.4 });
  // 녹아 내린 끝: 처진 덩이와 흘러내려 굳은 방울
  cv.ell([31.6, 1.6], 3.4, 2.7, 'iron', { amb: 0.34, k: 1.3 });
  cv.ell([35.2, 2.8], 2.2, 2.0, 'iron', { amb: 0.32, k: 1.3 });
  cv.cap([33.6, 3.4], [33.2, 5.6], 0.9, 0.7, 'iron', { amb: 0.3 });
  cv.cap([2.0, 3.6], [2.0, -3.6], 0.95, 0.95, 'iron', {}); // 코등이(한쪽이 휘었다)
  cv.cap([2.0, -3.6], [3.0, -4.6], 0.7, 0.7, 'iron', {});
  let g = shade(cv).map(r => [...r]);
  // 그을음 · 패인 자리: 날 위 고정 자리에 한 단계 어두운 2칸 덩이
  const ir = [0, 1, 2, 3].map(i => C('iron', i));
  for (const [x, y] of [[18, 7], [19, 7], [25, 9], [26, 9], [30, 8], [31, 8], [41, 10], [42, 9], [44, 11]]) if (on(g, x, y) && g[y][x] !== 'k') { const i = ir.indexOf(g[y][x]); g[y][x] = ir[Math.max(0, i - 1)]; }
  if (stage > 0) { // 달아오름: 쇠 단계 → 불 단계(밑동은 덜, 녹은 끝은 가장 뜨겁다)
    const H = HEAT[stage];
    for (let y = 0; y < g.length; y++) for (let x = 12; x < g[0].length; x++) { const i = ir.indexOf(g[y][x]); if (i < 0) continue; const t = (x - 12) / 34, near = stage === 4 ? 1 : Math.max(0, Math.min(1, (t - (1 - stage * 0.3)) / 0.3 + 0.2)); if (near <= 0.15) continue; const h = H[Math.min(H.length - 1, Math.round(i / 3 * (H.length - 1)))]; g[y][x] = C(h[0], h[1]); }
  }
  return { g: rows(g), tip: [46, 12], hilt: [10, 8] };
}
// ---------------- small props (lying on the ground, anchor = bottom centre) ----------------
function props() {
  const S = {};
  S.prop_scabbard = tight(sprite([cv => { cv.cap([-10, -2], [9, -1.4], 1.4, 1.1, 'leath', {}); cv.cap([8.6, -1.4], [10.4, -1.3], 1.2, 1.0, 'iron', {}); cv.cap([-10.6, -2], [-9.4, -2], 1.6, 1.6, 'iron', {}); }], 26, 8, 13, 7, 1));
  S.prop_sword = tight(sprite([cv => { sword(cv, [-11, -1.6], [1, 0.02], { len: 20 }); }], 36, 10, 18, 9, 1));
  S.prop_sword_broken = tight(sprite([cv => { sword(cv, [-8, -1.6], [1, 0.02], { len: 9 }); cv.dot([5.5, -2.6], 'white', 0, { noOutline: 1 }); }], 26, 10, 13, 9, 1));
  S.blade_shard = tight(sprite([0, 1].map(f => cv => { cv.poly([[-3, -1], [3, -2.4], [3.6, -1.2], [-2.6, 0]], 'steel', { form: 'ridge', axis: [[-3, -1], [3.6, -1.6]] }); cv.line([-2.6, -0.4], [3.4, -1.6], 'white', 0, { noOutline: 1 }); if (f) cv.dot([1, -2.8], 'white', 0, { noOutline: 1 }); }), 12, 6, 6, 5, 6));
  Object.assign(S, greatsword());
  // 서장의 죽어 가는 숯(fx_coals와 같은 판 · 같은 발 자리): 잿빛 숯 덩이 여섯, 틈 넷만 붉게 숨 쉬듯 밝아졌다 어두워진다(4장 되풀이)
  { const lumps = [[3, 7, 2.4, 1.6], [7, 6, 2.8, 2.0], [11.5, 6.4, 3.0, 2.2], [16, 6, 2.6, 1.9], [19, 7.4, 2.0, 1.4], [9.5, 3.6, 2.2, 1.6]];
    const cracks = [[7, 5, 0], [11, 7, 1], [12, 5, 2], [16, 7, 3], [4, 7, 2]];
    const f = [0, 1, 2, 3].map(t => { const g = G(22, 10);
      lumps.forEach(([cx, cy, rx, ry], i) => { for (let y = 0; y < 10; y++) for (let x = 0; x < 22; x++) { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy > 1) continue; const lit = dy < -0.3 && dx < 0.3; P(g, x, y, lit ? 'ashc' : 'iron', lit ? 0 : 2); if (dy > 0.5) P(g, x, y, 'iron', 1); } });
      cracks.forEach(([x, y, ph]) => { const v = (t + ph) % 4; P(g, x, y, 'fire', v === 0 ? 4 : v === 1 ? 3 : 2); if (v === 0) P(g, x + 1, y, 'fire', 2); });
      if (t === 1) P(g, 13, 2, 'fire', 3); // 가끔 오르는 불티 하나
      return rows(outline(g)); });
    S.coal_dying = { w: 22, h: 10, ax: 11, ay: 7, fps: 3, loop: 1, f }; }
  { const m = [0, 1, 2, 3, 4].map(gsMeltGrid); S.prop_gs_melt = { w: 52, h: 16, ax: 26, ay: 12, fps: 1, f: m.map(x => x.g), tip: m.map(x => x.tip), hilt: m.map(x => x.hilt) }; }
  S.prop_ash = tight(sprite([0, 1, 2].map(f => cv => { const w = 3 + f * 2.4, h = 1 + f * 0.9; cv.poly([[-w, 0], [-w * 0.5, -h * 0.8], [0, -h - 0.4], [w * 0.6, -h * 0.7], [w, 0]], 'ash', { form: 'round', amb: 0.5 }); for (let i = 0; i < 2 + f * 2; i++) cv.dot([-w + hsh(i, f, 3) * w * 2, -hsh(i, f, 4) * h], 'ashc', 2, { noOutline: 1 }); }), 20, 8, 10, 7, 2));
  S.prop_pouch = tight(sprite([cv => { cv.ell([0, -3], 3.2, 2.8, 'leath', {}); cv.cap([-1.2, -5.8], [1.4, -5.8], 0.9, 0.9, 'leath', { lift: 1 }); cv.line([-1.8, -6.6], [2.2, -6.6], 'apron', 2, { noOutline: 1 }); }], 12, 10, 6, 9, 1));
  S.prop_coin = { w: 6, h: 6, ax: 3, ay: 5, fps: 10, f: [[0, 5], [1, 3], [2, 1], [3, 3]].map(([f, w]) => { const g = G(6, 6); for (let y = 1; y < 5; y++) for (let x = 3 - (w >> 1) - (w > 4 ? 0 : 0); x < 3 - (w >> 1) + w; x++) { const lx = x - (3 - w / 2), ly = y - 1; P(g, x, y, 'steel', lx < 1 && ly < 2 ? 4 : lx > w - 1.5 || ly > 2.5 ? 1 : 3); } if (w >= 3) P(g, 3, 2, 'white', 0); return rows(outline(g)); }) };
  S.prop_flint = tight(sprite([cv => { cv.poly([[-2.4, 0], [-1.6, -2.4], [1.4, -2.8], [2.6, -0.6], [1, 0]], 'rock', { form: 'bevel', bevel: 1, lift: 2 }); cv.cap([3.6, -0.8], [7, -0.8], 0.7, 0.7, 'iron', { lift: 1 }); }], 14, 6, 6, 5, 1));
  S.prop_hammer = tight(sprite([cv => { cv.cap([-7, -1.2], [5, -1.4], 0.9, 0.8, 'wood', {}); cv.poly([[5, -4.4], [9, -4.4], [9.4, 1], [4.6, 1]], 'iron', { form: 'bevel', bevel: 1 }); }], 22, 8, 11, 7, 1));
  S.prop_torch = tight(sprite([0, 1, 2].map(f => cv => { cv.cap([-7, -1], [4, -2.2], 0.9, 1.0, 'wood', {}); cv.cap([4, -2.2], [6, -2.4], 1.4, 1.4, 'apron', { lift: -1 }); flame(cv, [6.6, -2.6], 6, f, 2.0); }), 22, 14, 11, 13, 8));
  S.prop_torch_out = tight(sprite([cv => { cv.cap([-7, -1], [4, -2.2], 0.9, 1.0, 'wood', {}); cv.cap([4, -2.2], [6, -2.4], 1.4, 1.4, 'ash', { lift: -1 }); cv.dot([7, -5], 'ashc', 1, { noOutline: 1 }); }], 22, 10, 11, 9, 1));
  S.prop_bow = tight(sprite([cv => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12 - 0.5; pts.push([t * 24, -1.4 - (0.25 - t * t) * 8]); } for (let i = 0; i < 12; i++) cv.cap(pts[i], pts[i + 1], 0.9, 0.9, 'wood', {}); cv.line(pts[0], pts[12], 'str', 0, { noOutline: 1 }); }], 30, 8, 15, 7, 1));
  S.prop_spear = tight(sprite([cv => { cv.cap([-16, -1.2], [12, -1.2], 0.75, 0.75, 'woodD', {}); cv.poly([[12, -2.6], [18, -1.2], [12, 0.2]], 'steel', { form: 'ridge', axis: [[12, -1.2], [18, -1.2]] }); }], 40, 6, 20, 5, 1));
  S.prop_shield = tight(sprite([cv => { cv.ell([0, -3.4], 10, 3.4, 'woodD', { pat: c => (Math.floor(c.lx + 10) % 3 === 0 ? -1 : 0) }); cv.ell([0.6, -4.4], 1.8, 1.1, 'iron', {}); }], 26, 10, 13, 9, 1));
  S.prop_lamp = tight(sprite([0, 1].map(f => cv => { cv.poly([[-3, 0], [3, 0], [2, -2.4], [-2, -2.4]], 'iron', { form: 'bevel', bevel: 1 }); cv.cap([2.4, -2.4], [3.6, -3.2], 0.5, 0.5, 'iron', {}); flame(cv, [3.4, -3.6], 3 + f, f, 0.9); }), 12, 10, 6, 9, 6));
  // the raw new pillar (bark still on, knots, axe marks) — the one Ulan sees at the mine
  S.prop_pillar = tight(sprite([cv => { cv.cap([0, 0], [0, -58], 3.6, 3.3, 'bark', { pat: c => (Math.floor(c.lx * 1.4 + 9) % 3 === 0 ? -1 : 0) + (hsh(Math.floor(c.lx), Math.floor(c.ly / 3), 5) > 0.92 ? -1 : 0) });
    cv.ell([0, -58.6], 3.2, 1.0, 'wood', { lift: 2 }); for (const y of [-14, -31, -46]) cv.ell([1.2, y], 1.0, 1.3, 'bark', { step: 0 }); cv.line([-2, -40], [2, -37], 'wood', 4, { noOutline: 1 }); }], 14, 66, 7, 64, 1));
  S.prop_anvil = tight(sprite([cv => { cv.poly([[-5, 0], [5, 0], [4.4, -7], [-4.4, -7]], 'wood', { form: 'bevel', bevel: 1, pat: c => (Math.floor(c.ly + 9) % 3 === 0 ? -1 : 0) }); cv.poly([[-8, -13], [9, -13], [7, -10.6], [3.6, -10], [3.4, -7], [-3.4, -7], [-3.6, -10], [-7, -10.6]], 'iron', { form: 'bevel', bevel: 1.2 }); cv.poly([[9, -13], [14, -12.4], [9, -11]], 'iron', {}); }], 30, 18, 15, 17, 1));
  S.prop_rock = tight(sprite([cv => { cv.poly([[-20, 0], [-17, -12], [-9, -20], [3, -22], [13, -17], [19, -7], [21, 0]], 'rock', { form: 'round', lift: 2, pat: c => (hsh(Math.floor(c.lx / 3), Math.floor(c.ly / 3), 9) > 0.8 ? -1 : 0) }); cv.poly([[-12, -17.6], [-4, -21], [6, -21], [12, -17.6], [2, -19]], 'snowc', { step: 4, noSeam: 1 }); }], 46, 26, 23, 25, 1));
  S.prop_cart = S.mine_cart_over = tight(sprite([cv => { cv.poly([[-14, 0], [-16, -20], [4, -24], [6, -2]], 'wood', { form: 'bevel', bevel: 2, pat: c => (Math.floor(c.ly + 20) % 5 === 0 ? -1 : 0) }); cv.poly([[6, -2], [4, -24], [14, -19], [16, 0]], 'black', { step: 0 }); for (const y of [-16, -6]) cv.line([-15, y], [5, y - 3], 'iron', 2, {}); for (const p of [[-19, -16], [-18, -5]]) { cv.ell(p, 3.2, 3.2, 'iron', {}); cv.ell(p, 1.0, 1.0, 'iron', { step: 0 }); } }], 44, 30, 22, 29, 1));
  // landmarks on the snow road
  S.lm_sign = tight(sprite([cv => { cv.cap([-13, -1], [9, -6], 1.2, 1.1, 'woodD', {}); cv.poly([[0, -12], [12, -13], [12.6, -7], [0.6, -6]], 'wood', { form: 'bevel', bevel: 1, pat: c => (Math.floor(c.ly + 20) % 3 === 0 ? -1 : 0) }); cv.poly([[-1, -13.4], [12, -14.6], [12.4, -13], [-0.6, -12]], 'snowc', { step: 4, noSeam: 1 }); cv.poly([[-16, 0], [-10, -2.6], [-2, -3], [6, -1.6], [10, 0]], 'snowc', { step: 3 }); }], 40, 20, 20, 19, 1));
  S.lm_stream = { w: 64, h: 9, ax: 32, ay: 5, fps: 1, f: [(() => { const g = G(64, 9); for (let y = 2; y < 8; y++) for (let x = 0; x < 64; x++) { const e = Math.abs(x - 32) / 32 + Math.abs(y - 4.5) / 6; if (e > 1.15 - hsh(x >> 2, 1, 3) * 0.2) continue; P(g, x, y, 'snowc', y === 2 ? 4 : (x + y * 3) % 17 === 0 ? 4 : hsh(x >> 1, y, 7) > 0.8 ? 1 : 2); }
    for (let i = 0; i < 4; i++) { let x = 12 + i * 12, y = 3; for (let k = 0; k < 5; k++) { if (on(g, x, y)) P(g, x, y, 'snowc', 0); x += 1 + (k & 1); y += k % 3 === 0 ? 1 : 0; } } return rows(g); })()] };
  S.lm_rock = tight(sprite([cv => { cv.poly([[-16, 0], [-13, -10], [-4, -16], [8, -14], [15, -6], [17, 0]], 'rock', { form: 'round', lift: 2 }); cv.poly([[-11, -12], [-3, -16.4], [8, -14.6], [12, -10], [2, -13]], 'snowc', { step: 4, noSeam: 1 }); cv.poly([[-20, 0], [-14, -3], [16, -3], [22, 0]], 'snowc', { step: 3 }); }], 48, 22, 24, 21, 1));
  const tree = (lean, br) => cv => { const top = [lean * 10, -46]; cv.cap([0, 0], top, 2.4, 0.8, 'bark', {}); br.forEach(([t, a, l]) => { const b = V.add([0, 0], V.mul(top, t)), e = V.add(b, [Math.sin(a) * l, -Math.cos(a) * l]); cv.cap(b, e, 1.0, 0.4, 'bark', {}); cv.line(V.add(e, [0, -1]), V.add(e, [1, -1]), 'snowc', 4, { noOutline: 1 }); }); cv.poly([[-8, 0], [-3, -2.6], [4, -2.6], [9, 0]], 'snowc', { step: 3 }); };
  S.lm_tree = tight(sprite([tree(0.1, [[0.4, -0.9, 12], [0.55, 0.8, 11], [0.72, -0.7, 8], [0.85, 0.9, 6]])], 40, 56, 20, 54, 1));
  S.lm_tree2 = tight(sprite([tree(-0.35, [[0.35, 0.9, 13], [0.6, -0.8, 9], [0.8, 0.7, 7]])], 40, 56, 20, 54, 1));
  // the hole far up the tunnel to the surface: a fingernail of night sky and the north star
  S.hole = { w: 64, h: 32, ax: 32, ay: 31, fps: 2, f: [0, 1].map(f => { const g = G(64, 32); for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { const e = Math.hypot((x - 32) / 30, (y - 16) / 15) + (hsh(x >> 2, y >> 2, 11) - 0.5) * 0.18; if (e > 1) continue; if (e > 0.62) P(g, x, y, 'rock', e > 0.85 ? 1 : 2); else P(g, x, y, 'snowc', e < 0.3 ? 0 : 0); }
    for (let i = 0; i < 9; i++) { const x = 24 + hsh(i, 1, 12) * 16 | 0, y = 10 + hsh(i, 2, 12) * 12 | 0; if (on(g, x, y)) P(g, x, y, 'snowc', 2); } P(g, 35, 13, 'white', 0); if (f) { P(g, 34, 13, 'tblue', 3); P(g, 36, 13, 'tblue', 3); P(g, 35, 12, 'tblue', 3); P(g, 35, 14, 'tblue', 3); } return rows(g); }) };
  return S;
}
// ---------------- the rift at full height, threads, knots ----------------
function rifts() {
  const S = {};
  // a vertical tear, ceiling to floor (48×150). tremble: 0 normal, 1 doubled (after the fortieth)
  const tall = (f, tr, w0) => { const g = G(48, 150); const wv = (y, s) => Math.sin(y * 0.21 + f * 1.7 + s) * tr + Math.sin(y * 0.07 + s * 2) * 2 + (hsh(y >> 2, f, s) - 0.5) * tr;
    for (let y = 0; y < 150; y++) { const env = Math.sin(Math.PI * Math.min(1, (y + 4) / 154)), w = Math.max(0.6, w0 * (0.4 + 0.6 * env)), c = 24 + Math.sin(y * 0.04) * 3, a = Math.round(c - w + wv(y, 1)), b = Math.round(c + w + wv(y, 2));
      for (let x = a; x <= b; x++) P(g, x, y, 'rift', 0); P(g, a - 1, y, 'rift', (y + f) % 4 ? 2 : 3); P(g, b + 1, y, 'rift', (y + f + 2) % 4 ? 2 : 3); P(g, a - 2, y, 'riftA', 1); P(g, b + 2, y, 'riftA', 1);
      if ((y * 7 + f * 3) % 19 === 0) for (let k = 2; k < 7; k++) P(g, a - k, y - (k >> 1), 'rift', k < 4 ? 2 : 1);
      if ((y * 5 + f * 3) % 23 === 0) for (let k = 2; k < 7; k++) P(g, b + k, y + (k >> 1), 'rift', k < 4 ? 2 : 1); }
    for (let i = 0; i < 6; i++) { const y = (i * 26 + f * 7) % 150; P(g, 24 + Math.round(Math.sin(y * 0.04) * 3), y, 'rift', 4); } return rows(g); };
  S.rift_tall = { w: 48, h: 150, ax: 24, ay: 149, fps: 8, f: [0, 1, 2, 3].map(f => tall(f, 1.2, 4)) };
  S.rift_tall2 = { w: 48, h: 150, ax: 24, ay: 149, fps: 12, f: [0, 1, 2, 3].map(f => tall(f, 2.8, 5)) };
  // closing: thinner → a hairline → a scorched vertical scar on the rock
  S.rift_close = { w: 48, h: 150, ax: 24, ay: 149, fps: 4, f: [tall(0, 0.8, 2), tall(1, 0.4, 0.8), (() => { const g = G(48, 150); for (let y = 0; y < 150; y++) { const x = 24 + Math.round(Math.sin(y * 0.04) * 3 + Math.sin(y * 0.07) * 2); P(g, x, y, 'thread', 0); if (y % 9 < 5) P(g, x + 1, y, 'riftA', 1); } return rows(g); })()] };
  S.rift_scar = { w: 48, h: 150, ax: 24, ay: 149, fps: 1, f: [(() => { const g = G(48, 150); for (let y = 0; y < 150; y++) { const x = 24 + Math.round(Math.sin(y * 0.04) * 3 + Math.sin(y * 0.07) * 2), w = 1 + (hsh(y >> 3, 1, 21) > 0.5 ? 1 : 0); for (let k = -w - 2; k <= w + 2; k++) P(g, x + k, y, Math.abs(k) <= w ? 'fire' : 'smoke', Math.abs(k) <= w ? 0 : Math.abs(k) - w - 1); } return rows(g); })()] };
  // the vertical tear warning tile (rift_cut_tear): 0 thin flicker, 1 thick, 2 the black blade (tile it down the screen)
  S.rift_tear = { w: 7, h: 16, ax: 3, ay: 0, fps: 12, f: [1, 2, 3].map(k => { const g = G(7, 16); for (let y = 0; y < 16; y++) { if (k === 1 && y % 4 === 3) continue; for (let x = 3 - (k >> 1); x <= 3 + ((k - 1) >> 1) + (k === 3 ? 1 : 0); x++) P(g, x, y, k === 3 ? 'rift' : 'riftA', k === 3 ? 0 : 3); if (k === 3) { P(g, 1, y, 'rift', 2); P(g, 5, y, 'rift', 2); } } return rows(g); }) };
  // scissors of thread at the flame's edge (rift_snip, 10×10)
  S.rift_snip = { w: 10, h: 10, ax: 5, ay: 5, fps: 10, f: [0, 1, 2].map(f => { const g = G(10, 10); const o = [3, 1, 0][f]; for (let i = 0; i < 10; i++) { P(g, i, Math.round(o + i * (9 - 2 * o) / 9), 'thread', i % 4 === 1 ? 2 : 0); P(g, i, Math.round(9 - o - i * (9 - 2 * o) / 9), 'thread', i % 4 === 3 ? 2 : 0); } if (f === 2) P(g, 5, 5, 'rift', 4); return rows(g); }) };
  // a thread falling from the ceiling: 0 dust warning, 1-3 falling
  S.thread_drop = { w: 5, h: 24, ax: 2, ay: 23, fps: 10, f: [0, 1, 2, 3].map(f => { const g = G(5, 24); if (f === 0) { for (let i = 0; i < 6; i++) P(g, (i * 3) % 5, i * 2, 'dust', 2 - (i & 1)); return rows(g); } const L = [8, 16, 24][f - 1]; for (let y = 0; y < L; y++) P(g, 2 + Math.round(Math.sin(y * 0.6 + f) * 0.8), y, 'thread', y % 6 === 4 ? 2 : 0); P(g, 2, L - 1, 'rift', 3); return rows(g); }) };
  // a ripple of thread along the floor (4장 도른): a moving wave of black hairs
  S.thread_wave = { w: 160, h: 8, ax: 80, ay: 7, fps: 12, f: [0, 1, 2, 3].map(f => { const g = G(160, 8); for (let x = 0; x < 160; x++) { const h = Math.max(0, Math.sin(x * 0.18 - f * 1.6) * 3 + 2.6) * (1 - Math.abs(x - 80) / 90); for (let y = 0; y < Math.round(h); y++) P(g, x, 7 - y, 'thread', y === Math.round(h) - 1 && (x + f) % 5 === 0 ? 2 : 0); if (h > 0.5 && x % 7 === f) P(g, x, 7 - Math.round(h), 'rift', 2); } return rows(g); }) };
  // the horizontal sweep (5장): tile it across. 0-1 thin red warning flicker, 2 the black cut
  S.thread_sweep = { w: 32, h: 3, ax: 0, ay: 1, fps: 12, f: [0, 1, 2].map(f => { const g = G(32, 3); for (let x = 0; x < 32; x++) { if (f < 2) { if ((x + f * 3) % 6 < 4) P(g, x, 1, 'fire', 2); } else { P(g, x, 1, 'rift', 0); P(g, x, 0, 'rift', x % 5 ? 1 : 2); P(g, x, 2, 'rift', 1); } } return rows(g); }) };
  // a knot on the chest, its layers: 3 · 2 · 1
  S.knot_chest = { w: 11, h: 11, ax: 5, ay: 5, fps: 1, f: [3, 2, 1].map(n => { const g = G(11, 11); for (let k = 0; k < n; k++) { const r = 2 + k * 1.6; for (let a = 0; a < 24; a++) { const t = a / 24 * Math.PI * 2; P(g, 5 + Math.cos(t + k) * r, 5 + Math.sin(t + k) * r * 0.8, 'thread', (a + k * 5) % 8 === 0 ? 2 : 0); } } P(g, 5, 5, 'rift', 2); return rows(g); }) };
  return S;
}
// ---------------- memory cards, ember slots ----------------
function cards() {
  const S = {};
  const frame = (kind) => { const g = G(34, 46), m = kind ? 'iron' : 'gold', hi = kind ? 4 : 4, mid = kind ? 2 : 2, lo = kind ? 1 : 1;
    for (let y = 0; y < 46; y++) for (let x = 0; x < 34; x++) { const e = Math.min(x, y, 33 - x, 45 - y); if (e === 0) { P(g, x, y, 'k'); continue; }
      if (e <= 2) { P(g, x, y, m, e === 1 ? (x < 17 && y < 23 ? hi : mid) : lo); continue; }
      // inner field: parchment (good) or soot-dark (swallowed)
      P(g, x, y, kind ? 'ash' : 'gold', kind ? (y < 12 && (x + y) % 2 === 0 ? 1 : 0) : (y < 14 ? 1 : 0) + (y < 5 ? 1 : 0)); }
    // corners
    for (const [cx, cy] of [[3, 3], [30, 3], [3, 42], [30, 42]]) { P(g, cx, cy, m, hi); if (!kind) { P(g, cx + (cx < 17 ? 1 : -1), cy, m, mid); P(g, cx, cy + (cy < 23 ? 1 : -1), m, mid); } }
    if (kind) for (let i = 0; i < 7; i++) { const x = 3 + hsh(i, 1, 33) * 28 | 0, y = 3 + hsh(i, 2, 33) * 40 | 0; P(g, x, y, 'fire', 1); } // 그을음 · 녹
    // icon well (16×16 at 9,7) and the name strip (y 30..40)
    for (let y = 6; y < 24; y++) for (let x = 8; x < 26; x++) if (x === 8 || x === 25 || y === 6 || y === 23) P(g, x, y, m, lo);
    for (let x = 5; x < 29; x++) P(g, x, 28, m, lo);
    return rows(g); };
  S.mem_card = { w: 34, h: 46, ax: 17, ay: 45, fps: 1, f: [frame(0), frame(1)], icon: [[9, 7], [9, 7]] };
  // the burning edge: draw the card clipped above this line, then this strip on the line
  S.mem_burn_edge = { w: 36, h: 6, ax: 18, ay: 3, fps: 12, f: [0, 1, 2].map(f => { const g = G(36, 6); for (let x = 0; x < 36; x++) { const h = 1 + Math.round(Math.abs(Math.sin(x * 0.7 + f * 2.1)) * 2 + hsh(x, f, 41) * 1.4); for (let y = 0; y < h; y++) P(g, x, 3 - y, 'fire', 7 - y * 2 - (hsh(x, y + f, 42) > 0.6 ? 1 : 0)); P(g, x, 4, 'fire', 1); P(g, x, 5, 'smoke', 0); if ((x + f * 5) % 9 === 0) P(g, x, 0, 'fire', 6); } return rows(g); }) };
  // ember slots: 요르 · 미라 · 도른 · 페이 · 단장 · 이벨 — one ember light each (페이 smallest but brightest)
  const EMB = [[3.2, 5], [3.0, 5], [3.6, 4], [2.0, 7], [4.2, 5], [3.4, 6]];
  S.ember_slot = { w: 34, h: 46, ax: 17, ay: 45, fps: 1, f: EMB.map(([r, top], i) => { const g = G(34, 46); for (let y = 0; y < 46; y++) for (let x = 0; x < 34; x++) { const e = Math.min(x, y, 33 - x, 45 - y); if (e === 0) P(g, x, y, 'k'); else if (e === 1) P(g, x, y, 'ash', 0); }
    const cx = 17, cy = 18; for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) { const d = Math.hypot(x, y) / r; let s = d < 0.45 ? Math.min(7, top + 1) : d < 1 ? top : d < 1.6 ? top - 2 : d < 2.4 ? top - 4 : -1; if (s < 0) continue; if (d >= 1.6 && hsh(x, y, i) > 0.55) continue; P(g, cx + x, cy + y, 'fire', s); } return rows(g); }) };
  S.ember_soul = { w: 9, h: 9, ax: 4, ay: 4, fps: 6, f: [1.6, 2.4, 3.2, 4.2].map((r, f) => { const g = G(9, 9); for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x, y) / r; if (d > 1) continue; P(g, 4 + x, 4 + y, 'fire', d < 0.35 ? 7 : d < 0.7 ? 5 : 3); } return rows(g); }) };
  return S;
}
// ---------------- 1장 memory overlays (120×60): the cast's own frames, faded to one amber ramp ----------------
function overlays(All) {
  const S = {}, W = 120, H = 60;
  const blit = (g, n, x, y, face, fi) => { const s = All[n]; if (!s) throw new Error('overlay needs ' + n); const f = s.f[fi || 0]; for (let r = 0; r < f.length; r++) { let cx = 0; for (const ch of f[r]) { if (ch !== '.') { const px = face < 0 ? x + (s.w - 1 - s.ax) - cx : x - s.ax + cx, py = y - s.ay + r; if (px >= 0 && py >= 0 && px < W && py < H) g[py][px] = ch; } cx++; } } };
  // 옛 사진처럼: 밝은 바탕판(가장자리는 디더로 흩어진다) 위에 짙은 세피아 인물, 바깥 테는 가장 짙은 색
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bay = (x, y) => (BY[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
  const tone = g => { const ls = []; g.forEach(r => r.forEach(c => { if (c !== '.' && c !== 'k') ls.push(lum(c)); })); ls.sort((a, b) => a - b);
    const rank = l => { let lo2 = 0, hi2 = ls.length; while (lo2 < hi2) { const m = (lo2 + hi2) >> 1; if (ls[m] < l) lo2 = m + 1; else hi2 = m; } return lo2 / Math.max(1, ls.length); };
    const t = g.map(r => r.map(c => { if (c === '.') return c; if (c === 'k') return C('sepia', 0); const l = lum(c); return C('sepia', l < 0.3 ? 1 : l < 0.5 ? 2 : 4); }));
    const ed = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (t[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => t[y + b] && t[y + b][x + a] && t[y + b][x + a] !== '.' && t[y + b][x + a] !== C('sepia', 0))) ed.push([x, y]);
    for (const [x, y] of ed) t[y][x] = C('sepia', 0);
    return t.map((r, y) => r.map((c, x) => { const d = Math.hypot((x - W / 2 + 0.5) / (W / 2), (y - H / 2 + 2) / (H / 2 + 2)), keep = d < 0.72 || (d < 1 && bay(x, y) > (d - 0.72) / 0.28); if (!keep) return '.'; if (c !== '.') return c; return C('sepia', d < 0.55 ? 5 : d < 0.8 ? (bay(x + 1, y) > (d - 0.55) / 0.25 ? 5 : 4) : 4); })); };
  const ground = (g, y, f) => { for (let x = 4; x < W - 4; x++) if (hsh(x >> 1, y, f || 1) > 0.25) g[y][x] = C('gold', 1); };
  const mk = (fn, half, post) => { const g = G(W, H); fn(g); let t = tone(g); if (post) post(t);
    if (half) t = t.map((r, y) => r.map((c, x) => { const cut = 58 + Math.sin(y * 0.5) * 6 + (hsh(x >> 1, y >> 1, 5) - 0.5) * 18; return x > cut ? '.' : x > cut - 10 && bay(x, y) > (cut - x) / 10 ? '.' : c; }));
    return { w: W, h: H, ax: W >> 1, ay: H - 1, fps: 1, f: [t.map(r => r.join(''))] }; };
  // 노스필 고개: a narrow pass, one young man with a flame, a pack of beast-shadows
  S.ov_pass = mk(g => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (x < 24 - y * 0.15 + Math.sin(y * 0.4) * 3 || x > 98 + y * 0.12 + Math.sin(y * 0.3) * 3) g[y][x] = C('rock', 2); }
    blit(g, 'ulan_young_idle', 44, 56, 1, 0); { const fx = 52, fy = 30; for (let y = 0; y < 9; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) <= (9 - y) * 0.3) g[fy - y][fx + x] = C('white', 0); for (let y = 0; y < 14; y++) g[fy + y][fx] = C('wood', 3); }
    for (let i = 0; i < 6; i++) { const bx = 64 + i * 6, by = 56 - (i % 2) * 3; for (let y = 0; y < 10; y++) for (let x = -5; x < 6; x++) if (Math.hypot(x / 5, (y - 5) / 5) < 1 + (y < 3 && (x === -3 || x === 3) ? 0.5 : 0)) g[by - y][bx + x] = C('black', 0); g[by - 7][bx - 2] = C('fire', 5); }
    ground(g, 57, 2); });
  // 단장: the battlefield, a big hand lifting a child who could not walk; that hand puts a sword in the child's hand
  S.ov_dan = mk(g => { blit(g, 'boss_carry', 52, 56, 1, 0); blit(g, 'ulan_flee_child', 74, 56, -1, 0); blit(g, 'prop_sword', 30, 57, 1, 0); for (let i = 0; i < 5; i++) blit(g, 'prop_spear', 12 + i * 22, 58 - (i & 1), i & 1 ? -1 : 1, 0); ground(g, 58, 3); });
  // 요르: a campfire, a grinning archer flicking a coin, a cup
  S.ov_yor = mk(g => { blit(g, 'yor_smile', 84, 57, -1, 0); blit(g, 'prop_coin', 76, 24, 1, 1); blit(g, 'mira_mem', 34, 57, 1, 0); ground(g, 58, 4); }, false, t => { // 모닥불: 엇갈린 장작 둘 · 혀 셋인 불꽃(짙은 테 · 밝은 속)
    const sp = i => C('sepia', i); for (let i = 0; i < 14; i++) { t[56 - (i >> 2)][53 + i] = sp(1); t[53 + (i >> 2)][53 + i] = sp(1); t[57 - (i >> 2)][53 + i] = sp(0); }
    const fl = [[60, 54, 11, 4], [56, 55, 7, 2.6], [64, 55, 8, 3]]; for (const [cx, by, hgt, wd] of fl) for (let y = 0; y < hgt; y++) { const w2 = wd * Math.sin((y + 1) / hgt * Math.PI) * (1 - y / hgt * 0.4); for (let x = Math.floor(cx - w2 - 1); x <= Math.ceil(cx + w2 + 1); x++) { const d = Math.abs(x - cx); if (d <= w2) t[by - y][x] = sp(d < w2 * 0.45 && y < hgt * 0.7 ? 5 : 3); else if (d <= w2 + 1 && t[by - y][x] !== sp(3) && t[by - y][x] !== sp(5)) t[by - y][x] = sp(0); } }
    for (const [x, y] of [[58, 38], [62, 35], [60, 31]]) t[y][x] = sp(2); });
  // 미라: the spear-woman taps the back of a boy's hand (wooden sword) with the shaft
  S.ov_mira = mk(g => { blit(g, 'mira_rap', 48, 57, 1, 1); blit(g, 'ulan_young_idle', 82, 57, -1, 0); ground(g, 58, 5); });
  // 도른: the shield-man snoring, the others sat round him drawing lots
  S.ov_dorn = mk(g => { blit(g, 'dorn_sleep', 60, 57, 1, 0); blit(g, 'yor_mem', 24, 57, 1, 0); blit(g, 'mira_mem', 96, 57, -1, 0); blit(g, 'prop_shield', 60, 59, 1, 0); for (let i = 0; i < 3; i++) g[38 - i * 2][40 + i] = C('white', 0); ground(g, 58, 6); });
  // 페이: sixteen and crying — drawn only half (the story breaks off here)
  S.ov_fei = mk(g => { blit(g, 'fei_mem_cry', 40, 57, 1, 0); blit(g, 'boss_carry', 64, 57, -1, 0); blit(g, 'yor_mem', 20, 57, 1, 0); ground(g, 58, 7); }, true);
  return S;
}
function build(All) {
  const S = Object.assign({}, props(), rifts(), cards());
  return S;
}
module.exports = { build, overlays, tight, sprite };
