'use strict';
// the rest of the cast list in design/art.md (names as written there), built on the same rigs.
const { V, Cv, shade, CH, RAMPS, PAL } = require('./core');
const { human, sword, up } = require('./rig');
const { pack, newCv, threadUp, OX, OY } = require('./chars');
const { ULAN } = require('./ulan');
const { IBEL, STY, COMP, torch } = require('./others');
const U2 = require('./ulan2');
const I2 = require('./ibel2');
const C2 = require('./cast');
const WS = require('./wstyle'), KH = WS.RS.K || 2; // 뒤처리한 그림의 2배 짝(wstyle.derive)
const DV = (src, out, fn) => { WS.derive(src, out, fn); return out; };

const TAU = Math.PI * 2;
const M = (...a) => Object.assign({}, ...a);
const lum = c => { const h = PAL[c]; if (!h) return 0; const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); return (0.3 * r + 0.55 * g + 0.15 * b) / 255; };
// 불이 붙은 몸(3차): 몸을 불덩이로 칠하지 않는다 — 모양(윤곽 · 명암 · 얼굴)은 남기고, 반지름 안의 몸은 숯빛으로 식히고
// 윤곽 안쪽 테 · 재질이 갈리는 금(옷 주름 · 팔 · 띠)에 불씨 빛을 넣는다. 얼굴 · 손(살갗)은 아래에서 불빛을 받은 살로.
// k 0..1 불이 얼마나 올랐나 · white = 가슴 한가운데 하얀 심(작게)
const MATOF = (() => { const m = {}; for (const n in RAMPS) RAMPS[n].forEach((_, i) => { const c = CH[n][i]; if (!m[c]) m[c] = [n, i]; }); return m; })();
function emberize(g, cx, cy, r, k, white, seed, q) { q = q || 1; const lk = q > 1 ? 1.7 : 1; // q = 그림 배율(2배 짝은 2: 심 크기는 그대로 · 낮게 칠한 몸의 밝기를 옛 단계로 돌려 읽는다)
  const jit = (x, y) => seed == null ? 0 : (((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) >>> 0) % 5 === 0 ? 1 : 0; // 테가 장마다 다르게 일렁인다
  const H = g.length, W = g[0].length, at = (x, y) => (y >= 0 && y < H && x >= 0 && x < W) ? g[y][x] : '.';
  return g.map((row, y) => [...row].map((c, x) => {
    if (c === '.' || c === 'k') return c;
    const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r; if (d > 1) return c;
    const l = Math.min(1, lum(c) * lk), mo = MATOF[c] || WS.charMat(c), mat = mo ? mo[0] : '';
    const heat = k * (1 - d * 0.7);                                   // 0..1
    const dp = d * r / q; if (white && dp < 3.6) return CH.ember[dp < 1.6 ? 5 : dp < 2.6 ? 4 : 3];
    const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => at(x + a, y + b));
    const rim = nb.some(q => q === 'k' || q === '.');
    const seam = !rim && nb.some(q => q !== 'k' && q !== '.' && q !== c && Math.abs(lum(q) - lum(c)) > 0.09 / lk && ((MATOF[q] || WS.charMat(q) || [''])[0]) !== mat);
    if (mat === 'skin' || mat === 'skinD' || mat === 'eyeU' || mat === 'scar') return CH.ember[Math.min(4, Math.max(2, Math.round(1.6 + l * 2.6 + heat)))];
    if (rim) return CH.ember[Math.min(4, Math.max(1, Math.round(1 + heat * 3) + jit(x, y)))];
    if (seam) return CH.ember[Math.min(3, Math.max(1, Math.round(0.6 + heat * 2.6)))];
    // 숯: 원래의 밝기 차례를 따뜻한 잿빛 다섯 칸에 그대로 옮긴다(모양이 남는다)
    return CH.coatD[Math.min(4, Math.max(0, Math.round(l * 7 + heat * 0.8)))];
  }).join(''));
}
function shiftCanvas(cvx) { return cvx; }
// 불씨 칠 + 2배 짝(좌표 · 반지름은 KH배)
const emberizeH = (g, cx, cy, r, k, white, seed) => DV(g, emberize(g, cx, cy, r, k, white, seed), h => emberize(h, cx * KH, cy * KH, r * KH, k, white, seed, KH));

function build() {
  const S = {};
  const put = (n, fr, fps, keep) => { S[n] = pack(fr, fps, keep); };
  const fr = U2.fr;
  const sI = o => fr(M({ sheath: 1, nH: [2.6, -18.4], fH: [-1.6, -18.0] }, o));
  // ---------------- 울란: before the greatsword ----------------
  put('ulan_old_idle', [sI({}), sI({ tl: 11.2, hemY: 0.6, nH: [2.6, -17.6], fH: [-1.6, -17.2], blink: 1 })], 3);
  put('ulan_old_talk', [sI({ mouth: 'open', tilt: -0.1 }), sI({ tilt: -0.04 })], 4);
  put('ulan_old_walk', [0, 1, 2, 3].map(i => { const g = U2.walk(i, 4); return fr(M({ sheath: 1, lean: 0.1 }, g, U2.arms(g, 3.4))); }), 8);
  put('ulan_old_run', [0, 1, 2, 3, 4, 5].map(i => { const g = U2.run(i, 6); return fr(M({ sheath: 1, shA: 0.25 }, g, U2.arms(g, 0, 1))); }), 12);
  const palmA = { sheath: 1, hip: [-1, -10.6], lean: 0.42, tilt: 0.2, nF: [4.6, -1.6], fF: [-4.6, -1.6], fFa: 0.9, fH: [3.0, -11.6], nPref: 'down' };
  put('ulan_palm', [
    fr(M(palmA, { nH: [12.0, -13.6] })),
    fr(M(palmA, { nH: [12.4, -11.6], lean: 0.46, tilt: 0.26 })),
    fr(M(palmA, { nH: [12.4, -11.6], lean: 0.46, tilt: 0.26, post: (cv, J) => { const w = J.nA.wr; cv.dot(V.add(w, [1.4, 0.6]), 'ember', 3, { noOutline: 1 }); cv.dot(V.add(w, [0.4, 1.0]), 'ember', 2, { noOutline: 1 }); } })),
  ], 2);
  put('ulan_touch', [
    fr({ sheath: 1, lean: 0.2, tilt: 0.16, nH: [10.6, -21.0], nPref: 'down', fH: [-1.2, -18.0] }),
    fr({ sheath: 1, lean: 0.1, tilt: 0.06, nH: [6.0, -24.0], nPref: 'down', fH: [-1.2, -18.0], post: (cv, J) => { cv.dot(V.add(J.nA.wr, [1.2, -0.2]), 'ember', 2, { noOutline: 1 }); } }),
  ], 3);
  put('ulan_coin', [
    sI({ nH: [7.4, -21.6], nPref: 'down', tilt: 0.14, post: (cv, J, p) => { cv.ell(V.add(J.nA.wr, [0.6, -1.2]), 1.8, 2.0, 'leath', { amb: 0.5 }); p.hand = J.nA.wr; } }),
    sI({ nH: [5.4, -20.0], nPref: 'down', tilt: 0.2, post: (cv, J, p) => { cv.ell(V.add(J.nA.wr, [0.6, -1.0]), 1.8, 2.0, 'leath', { amb: 0.5 }); p.hand = J.nA.wr; } }),
  ], 2);
  put('ulan_hilt', [sI({ nH: [-0.4, -18.4], nPref: 'down', tilt: -0.06 }), sI({ nH: [2.4, -18.0] })], 4);
  put('ulan_look_back', [sI({ lookBack: 1, lean: 0.04 }), sI({ lookBack: 1, lean: 0.02, mouth: 'open' })], 2);
  put('ulan_look_back1', [ // 6장: no sheath, one arm, the dead leg
    fr({ lookBack: 1, lean: 0.12, limp: 1, limpA: 0.1, fF: [-5.0, -0.8], fFa: 1.1, wpn: { k: 'gs', G: [6.0, -18.6], a: 0.7, two: false } }),
    fr({ lookBack: 1, lean: 0.14, limp: 1, limpA: 0.1, fF: [-5.0, -0.8], fFa: 1.1, mouth: 'open', wpn: { k: 'gs', G: [6.0, -18.4], a: 0.7, two: false } }),
  ], 2);
  // scabbard set (2장)
  const cI = (o, G, a) => fr(M({ wpn: { k: 'sc', G, a, two: false } }, o));
  put('ulan_scab_strike', [
    cI({ hip: [-0.6, -16.4], lean: 0.0, nF: [4.6, -1.6], fF: [-5.2, -1.6], nH: [-0.8, -26.6], nPref: 'down', fH: [4.6, -22.0] }, [-0.8, -26.6], 3.4),
    cI({ hip: [3.0, -15.6], lean: 0.3, nF: [9.6, -1.6], fF: [-5.0, -1.6], fFa: 0.4, nH: [10.4, -22.6], nPref: 'down', fH: [4.6, -21.4], mouth: 'grit' }, [10.4, -22.6], 1.5),
    cI({ hip: [2.4, -15.8], lean: 0.22, nF: [8.4, -1.6], fF: [-5.0, -1.6], nH: [8.4, -18.6], fH: [4.4, -21.6] }, [8.4, -18.6], 0.9),
  ], 10);
  put('ulan_scab_pull', [
    cI({ hip: [0.4, -16.2], lean: 0.12, nF: [5.6, -1.6], fF: [-4.8, -1.6], fH: [7.6, -23.6] }, [3.4, -21.0], 2.2),
    cI({ hip: [1.2, -16.0], lean: 0.24, nF: [7.4, -1.6], fF: [-4.6, -1.6], fH: [12.6, -24.2] }, [3.4, -21.0], 2.4),
    cI({ hip: [-1.2, -16.4], lean: -0.12, tilt: -0.08, nF: [5.6, -1.6], fF: [-5.4, -1.6], fFa: 0.3, fH: [-2.6, -21.6], mouth: 'grit' }, [4.4, -21.6], 2.2),
  ], 8);
  const trap = (i) => { const T = [[0.06, 0, 0, -1.6, -2.2], [-0.1, -0.06, 1.0, -2.6, -0.4], [-0.24, -0.12, 2.2, -3.6, 1.0], [-0.36, -0.2, 3.4, -5.0, 0.6]][i];
    return fr({ hip: [0.6, -16.4], lean: T[0], tilt: T[1], nF: [5.0 - i * 0.6, -1.6], fF: [-5.0 + i * 0.2, -1.6], fFa: i ? 0.5 : 0, nH: [T[3], -20.6 - i * 0.6], fH: [T[4] - 0.6, -21.0 - i * 0.4], nPref: 'back', fPref: 'back', mouth: 'grit', sway: T[2],
      post: (cv, J, p) => { p.hand = V.add(J.Sp, [1.2, 3.0]); } }); };
  put('ulan_scab_clamp', [0, 1, 2, 3].map(trap), 8);
  // own sword: raise → the cut → the stump (3장)
  const wI = (o, G, a, k) => fr(M({ sheath: 'empty', wpn: { k: k || 'sw', G, a, two: false } }, o));
  put('ulan_block_old', [
    wI({ hip: [-0.4, -16.4], lean: 0.0, nF: [4.6, -1.6], fF: [-5.0, -1.6], nH: [2.4, -28.4], nPref: 'down', fH: [4.0, -22.6] }, [2.4, -28.4], 2.7),
    wI({ hip: [1.2, -16.2], lean: 0.16, nF: [6.4, -1.6], fF: [-5.0, -1.6], nH: [9.0, -23.0], nPref: 'down', fH: [4.4, -22.6], mouth: 'open' }, [9.0, -23.0], 1.25),
    wI({ hip: [1.2, -16.2], lean: 0.12, nF: [6.4, -1.6], fF: [-5.0, -1.6], nH: [8.4, -23.4], nPref: 'down', fH: [4.4, -22.6], mouth: 'open' }, [8.4, -23.4], 1.35, 'bk'),
  ], 8);
  put('ulan_handout', [
    fr({ sheath: 'empty', lean: 0.12, tilt: 0.04, nH: [11.4, -22.4], nPref: 'down', fH: [-1.0, -18.0], mouth: 'open' }),
    fr({ sheath: 'empty', lean: 0.12, tilt: 0.04, nH: [11.0, -22.0], nPref: 'down', fH: [-1.0, -18.0] }),
  ], 3);
  // hiding behind the cart, his arms round her (two in one picture)
  put('ulan_hide', [0, 1].map(k => { const cv = newCv(); const pts = {};
    human(cv, IBEL, { hip: [5.6, -5.0], lean: 0.5, tilt: 0.3, nF: [9.6, -1.2], fF: [8.8, -1.2], nH: [10.0, -8.6], fH: [9.0, -8.4], farFront: true, nPref: 'down', fPref: 'down', blink: 1 });
    human(cv, ULAN, { hip: [0, -8.4 - k * 0.2], lean: 0.56, tilt: -0.1 - k * 0.04, tl: 12 - k * 0.6, nF: [4.4, -1.6], fF: [-3.8, -1.6], fFa: 0.7, nH: [9.6, -11.4], fH: [8.4, -13.6], farFront: false, nPref: 'down', mouth: k ? 'open' : null,
      mid: cv => U2.hipSheath(cv, { H: [0, -8.4] }, { lean: 0.56 }, true) });
    return { g: shade(cv), pts }; }), 2);
  // greatsword · 4장
  const gI = (o, G, a, two) => fr(M({ wpn: { k: 'gs', G, a, two, layer: o.layer } }, o));
  put('ulan_low', [
    gI({ hip: [-1.0, -15.6], lean: 0.1, nF: [5.0, -1.6], fF: [-5.6, -1.6], limp: 1, limpA: -0.2, mouth: 'grit', layer: 'back' }, [-5.4, -17.0], -1.2, false),
    gI({ hip: [3.0, -13.0], lean: 0.5, tilt: 0.1, nF: [10.4, -1.6], fF: [-6.0, -1.6], fFa: 0.5, limp: 1, limpA: 0.7, mouth: 'open', sway: -2 }, [12.4, -10.6], 1.62, false),
    gI({ hip: [3.4, -13.4], lean: 0.44, nF: [10.4, -1.6], fF: [-6.0, -1.6], fFa: 0.5, limp: 1, limpA: 0.4, mouth: 'grit', sway: -2.4 }, [11.6, -12.0], 1.25, false),
  ], 10);
  put('ulan_disarm', [
    gI({ hip: [-1.0, -16.8], lean: -0.1, tilt: -0.2, nF: [3.6, -1.6], fF: [-5.0, -1.6], limp: 1, limpA: -0.1, mouth: 'open' }, [6.8, -19.6], 0.5, false),
    gI({ hip: [-0.6, -16.6], lean: 0.0, tilt: -0.1, nF: [3.6, -1.6], fF: [-5.0, -1.6], limp: 1, limpA: 0.0, mouth: 'grit' }, [7.6, -18.0], 0.2, false),
  ], 6);
  // pinned under the shield (the shield is drawn by the screen over him), struggling — 3 frames
  put('ulan_pinned', [0, 1, 2].map(i => { const cv = newCv(); const a = -1.5 + [0, 0.04, -0.03][i]; cv.xf = p => V.add(V.rot(p, [0, 0], a), [14, -4.6]); cv.xa = a;
    human(cv, ULAN, { hip: [0, -17], lean: -0.05, tilt: -0.2 + i * 0.1, nF: [2.5 + i, -1.6], fF: [-1.5, -3.5], limp: 1, limpA: -0.6 - i * 0.2, nH: [8 - i, -27], nPref: 'up', mouth: 'grit' }); return { g: shade(cv) }; }), 8);
  put('ulan_wriggle', [0.0, 1.6, 3.4].map((th, i) => { const cv = newCv(); const C = [0, -8]; cv.xf = p => V.add(V.rot(p, C, th + 1.2), [i * 3, 0]); cv.xa = th + 1.2;
    human(cv, ULAN, { hip: [0, -8], lean: 1.4, tilt: 0.9, nF: [3.6, -9.4], nFa: -0.6, fF: [1.6, -9.6], fFa: -0.3, limp: 1, limpA: 0.6, nH: [6, -14], nPref: 'down', hemY: -3, tl: 9 }); return { g: shade(cv) }; }), 10);
  put('ulan_turn_away', [
    gI({ lookBack: 1, lean: -0.08, tilt: 0.1, limp: 1, limpA: 0.2, nF: [3.0, -1.6], fF: [-5.4, -1.6], blink: 1 }, [4.0, -18.4], 0.5, false),
    gI({ lookBack: 1, lean: -0.16, tilt: 0.18, limp: 1, limpA: 0.3, nF: [3.0, -1.6], fF: [-6.4, -1.6], fFa: 0.4 }, [3.0, -18.0], 0.42, false),
  ], 2);
  const hugO = { hip: [-1.0, -9.6], lean: 0.3, tilt: 0.3, nF: [5.0, -1.6], fF: [-6.0, -1.6], fFa: 1.2, limp: 1, limpA: 0.0, blink: 1 };
  put('ulan_hug', [
    gI(M(hugO, {}), [8.4, -19.0], 1.45, false),
    gI(M(hugO, { lean: 0.34, tilt: 0.36 }), [8.0, -18.4], 1.5, false),
    gI(M(hugO, { lean: 0.38, tilt: 0.42, mouth: 'grit' }), [7.8, -18.0], 1.55, false),
  ], 2);
  // 5장: the pair, more states
  // (pair_lean_idle = pair_lean in ibel2) · duck · say
  S.pair_lean_duck = pack([0, 1].map(k => leanPair({ duck: 1, k })), 2);
  S.pair_lean_say = pack([0, 1].map(k => leanPair({ say: 1, k })), 4);
  S.pair_lean_thrust = pack([0, 1, 2].map(t => leanPair({ thrust: [0, 0.6, 1][t] })), 6); S.pair_lean_thrust.fn = ['ready', 'push', 'in'];
  // 6장
  const kO = { hip: [-0.6, -9.8], nF: [5.0, -1.6], fF: [-6.4, -1.6], fFa: 1.3, limp: 1, limpA: 0.0 };
  put('ulan_kneel_sword', [
    // 손은 가슴 높이: 코등이가 얼굴을 가로지르지 않게(「얼굴에 붙은 것」으로 읽혔다)
    gI(M(kO, { lean: 0.02, tilt: -0.04, layer: 'front' }), [8.6, -18.2], 3.14, false),
    gI(M(kO, { lean: 0.0, tilt: -0.12, tl: 12.0, mouth: 'grit', layer: 'front' }), [8.6, -18.6], 3.14, false),
    gI(M(kO, { lean: -0.04, tilt: -0.2, tl: 12.2, mouth: 'open', layer: 'front' }), [8.2, -19.0], 3.1, false),
  ], 2);
  // burning: the fire runs from the blade into the chest and over the whole body (0 → 5)
  { const base = gI(M(kO, { hip: [-0.6, -12.4], nF: [5.0, -1.6], fF: [-6.4, -1.6], lean: -0.02, tilt: -0.16, tl: 12.2, mouth: 'grit', layer: 'front' }), [8.6, -19.4], 3.14, false);
    const hx = 1.6 + OX, hy = -22 + OY;
    const pts = { heart: [1.6, -22], tip: base.pts.tip, hilt: base.pts.hilt };
    // ulan_ignite = 불이 가슴에서 온몸으로 번지는 한 번(0 → 5, 장 번호로 고른다) · ulan_burning = 다 붙은 뒤 숨 쉬듯 일렁이는 되풀이(장 없이 그려도 깜빡이지 않는다)
    put('ulan_ignite', [0, 1, 2, 3, 4, 5].map(i => ({ g: i === 0 ? base.g : emberizeH(base.g, hx, hy, 4 + i * 5.2, 0.4 + i * 0.12, i >= 3), pts })), 6);
    put('ulan_burning', [0.86, 0.94, 1.0, 0.92].map((k, i) => ({ g: emberizeH(base.g, hx, hy, 30, k, true, i + 1), pts })), 6); }
  // push: heaving the melting sword up through the fire (4)
  { const fs = [
      gI({ hip: [-1.0, -15.8], lean: -0.04, nF: [4.6, -1.6], fF: [-6.4, -0.8], fFa: 1.0, limp: 1, limpA: -0.2, mouth: 'grit' }, [-4.4, -20.6], -0.6, false),
      gI({ hip: [1.0, -15.6], lean: 0.16, nF: [6.4, -1.6], fF: [-6.0, -0.6], fFa: 1.0, limp: 1, limpA: 0.3, mouth: 'grit', sway: -1 }, [6.4, -24.0], 2.4, false),
      gI({ hip: [2.4, -15.4], lean: 0.3, nF: [8.4, -1.6], fF: [-5.8, -0.6], fFa: 1.0, limp: 1, limpA: 0.6, mouth: 'open', sway: -1.8 }, [10.0, -30.0], 2.8, false),
      gI({ hip: [2.8, -15.2], lean: 0.34, nF: [8.8, -1.6], fF: [-6.0, -0.6], fFa: 1.0, limp: 1, limpA: 0.4, mouth: 'open', sway: -2.2 }, [9.4, -33.0], 3.0, false),
    ];
    put('ulan_push', fs.map(f => ({ g: emberizeH(f.g, OX + 2, OY - 22, 26, 0.7, true), pts: f.pts })), 8); }
  // reach: the right arm hugs the rift's edge (3)
  const rO = (i) => ({ hip: [1.0 + i * 0.6, -15.6 + i * 0.4], lean: 0.34 + i * 0.08, tilt: 0.2 + i * 0.06, nF: [6.4 + i * 0.6, -1.6], fF: [-5.6, -0.8], fFa: 1.1, limp: 1, limpA: 0.6, nH: [10.6 - i * 0.6, -30.6 + i * 1.4], nPref: 'up', mouth: i === 1 ? 'open' : 'grit' });
  put('ulan_reach', [0, 1, 2].map(i => { const f = fr(rO(i)); return { g: emberizeH(f.g, OX + 2, OY - 24, 30, 0.8, true), pts: f.pts }; }), 3);
  put('ulan_reach_cold', [0, 1, 2].map(i => fr(rO(i))), 3);
  // ---------------- 6장 울란(3차 · FINAL 요청): 한 팔 · 녹아 가는 대검 · 원래 옷빛 그대로 ----------------
  // 불은 몸을 칠하지 않는다: 가슴의 갈라진 틈 · 끊긴 팔 자리(먼 어깨)에서만 새어 나오고, 윤곽에 테빛 — 앞(오른쪽 = 균열 쪽)은 보랏빛, 등(왼쪽)은 주황.
  // 대검은 손잡이에서 멀수록 달아오른다(검 끝은 녹아 붉다).
  const heatLight = (f, k) => { const g = f.g.map(r => [...r]), H = g.length, W = g[0].length, on = (x, y) => y >= 0 && y < H && x >= 0 && x < W && g[y][x] !== '.';
    const src = f.g, steel = new Set([0, 1, 2, 3, 4].map(i => CH.steel[i])), skinS = new Set([0, 1, 2, 3, 4].map(i => CH.skin[i]));
    const hd = f.pts.head ? [f.pts.head[0] + OX, f.pts.head[1] + OY] : null, ch = hd ? [hd[0] - 0.4, hd[1] + 8.6] : null;
    const hi = f.pts.hilt ? [f.pts.hilt[0] + OX, f.pts.hilt[1] + OY] : null, tp = f.pts.tip ? [f.pts.tip[0] + OX, f.pts.tip[1] + OY] : null;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = src[y][x]; if (c === '.' || c === 'k') continue;
      if (steel.has(c) && hi && tp) { const L = Math.hypot(tp[0] - hi[0], tp[1] - hi[1]) || 1, t = ((x + 0.5 - hi[0]) * (tp[0] - hi[0]) + (y + 0.5 - hi[1]) * (tp[1] - hi[1])) / (L * L);
        const h = Math.max(0, Math.min(1, (t - 0.35) / 0.65)) * k; if (h > 0.08) { const l = lum(c); g[y][x] = CH.ember[Math.max(1, Math.min(4, Math.round(1 + h * 2.6 + l * 1.2)))]; } continue; }
      const outR = !on(x + 1, y) || src[y][x + 1] === 'k', outL = !on(x - 1, y) || src[y][x - 1] === 'k';
      if (skinS.has(c)) { if (outL) g[y][x] = CH.ember[3]; continue; }               // 얼굴 · 손: 등 쪽 테만 주황(얼굴 앞은 균열빛을 받지 않는다 — 눈 · 코가 남게)
      if (outR) g[y][x] = CH.rift[lum(c) > 0.25 ? 3 : 2];
      else if (outL) g[y][x] = CH.ember[lum(c) > 0.22 ? 3 : 2];
      if (ch) { const dx = x + 0.5 - ch[0], dy = y + 0.5 - ch[1], d = Math.hypot(dx, dy);
        const crack = d < 4.2 * k && (Math.abs(dx * 0.8 - dy) < 0.7 || Math.abs(dx + dy * 0.5) < 0.6 || d < 1.2);
        if (crack) g[y][x] = CH.ember[d < 1.2 ? 5 : d < 2.4 ? 4 : 3]; }
    }
    // 끊긴 팔 자리: 먼 어깨에서 새어 나오는 불(세 칸 덩이 + 위로 한 점)
    if (hd) { const sx = Math.round(hd[0] - 2.6), sy = Math.round(hd[1] + 6.4); for (const [dx, dy, v] of [[0, 0, 4], [1, 0, 3], [0, 1, 3], [0, -1, 2]]) if (on(sx + dx, sy + dy) && src[sy + dy][sx + dx] !== 'k') g[sy + dy][sx + dx] = CH.ember[v]; }
    return { g: g.map(r => r.join('')), pts: f.pts }; };
  // 맨 판(FINAL 요청): 테빛 · 칼 열기 · 가슴 불덩이 없이 원래 옷빛만. 가슴 틈 두 칸만 어둡게 — 열기는 화면이 코드로 얹는다.
  const plainF = (f) => { const g = f.g.map(r => [...r]), hd = f.pts.head;
    if (hd) { const cx = Math.round(hd[0] - 0.4 + OX), cy = Math.round(hd[1] + 8.6 + OY);
      for (const [dx, dy] of [[0, 0], [0, 1]]) { const y = cy + dy, x = cx + dx; if (g[y] && g[y][x] && g[y][x] !== '.' && g[y][x] !== 'k') g[y][x] = CH.coat[0]; } }
    const out = g.map(r => r.join(''));
    DV(f.g, out, h => { if (!hd) return h; const G = h.map(r => [...r]), cx = Math.round(hd[0] - 0.4 + OX) * KH, cy = Math.round(hd[1] + 8.6 + OY) * KH;
      for (let y = cy; y < cy + 2 * KH; y++) for (let x = cx; x < cx + KH; x++) if (G[y] && G[y][x] && G[y][x] !== '.' && G[y][x] !== 'k') G[y][x] = CH.coat[0]; return G.map(r => r.join('')); });
    return { g: out, pts: f.pts }; };
  const fO = { nF: [5.4, -1.6], fF: [-6.2, -0.8], fFa: 1.0, limp: 1, mouth: 'grit' };
  put('ulan_f_stand', [
    plainF(gI(M(fO, { hip: [0.2, -16.0], lean: 0.12, limpA: 0.2 }), [8.6, -20.6], 0.9, false)),
    plainF(gI(M(fO, { hip: [0.2, -15.7], lean: 0.14, limpA: 0.24, tl: 11.6 }), [8.6, -20.2], 0.92, false)),
  ], 3);
  put('ulan_f_swing', [
    plainF(gI(M(fO, { hip: [-1.0, -15.8], lean: -0.06, nF: [4.6, -1.6], limpA: -0.2 }), [-4.6, -24.0], -1.1, false)), // 들어
    plainF(gI(M(fO, { hip: [2.4, -15.4], lean: 0.3, nF: [8.4, -1.6], limpA: 0.6, mouth: 'open', sway: -1.8 }), [12.0, -27.0], 1.5, false)), // 내리
    plainF(gI(M(fO, { hip: [3.0, -15.0], lean: 0.38, nF: [9.0, -1.6], limpA: 0.5, sway: -2.2 }), [11.6, -18.6], 0.55, false)), // 맞음
    plainF(gI(M(fO, { hip: [1.0, -15.8], lean: 0.18, nF: [6.4, -1.6], limpA: 0.3 }), [8.8, -20.6], 0.95, false)), // 돌아옴
  ], 10);
  put('ulan_f_brace', [
    plainF(gI(M(fO, { hip: [0.4, -15.6], lean: 0.22, nF: [6.0, -1.6], limpA: 0.1, layer: 'front' }), [10.0, -18.6], 3.14, false)),
    plainF(gI(M(fO, { hip: [0.8, -15.4], lean: 0.26, nF: [6.4, -1.6], limpA: 0.14, sway: -0.6, layer: 'front' }), [10.4, -18.2], 3.12, false)),
  ], 8);
  put('ulan_f_bare', [0, 1].map(i => plainF(fr(rO(i)))), 3);
  // the severed places filling with fire (finger → wrist → elbow), 8×8 each, 3 frames flicker
  for (const [nm, sz] of [['ulan_sever_finger', 2.2], ['ulan_sever_wrist', 3.0], ['ulan_sever_elbow', 3.6]]) {
    S[nm] = { w: 8, h: 8, ax: 4, ay: 4, fps: 10, f: [0, 1, 2].map(f => { const cv = new Cv(8, 8, 4, 4);
      cv.ell([0, 0], sz, sz * 0.9, 'ember', { step: 2, noOutline: 1 }); cv.ell([0.3 * (f - 1), -0.4], sz * 0.6, sz * 0.6, 'ember', { step: 4, noOutline: 1 }); cv.dot([0, -0.4], 'ember', 5, { noOutline: 1 }); cv.dot([(f - 1), -sz - 0.6], 'ember', 3, { noOutline: 1 });
      return shade(cv, { selective: false }); }) };
  }
  // the lap, split in two pictures that line up (draw both at the same x, y)
  { const lap = (who, k) => { const cv = newCv();
      if (who === 'i') { const keep = IBEL.face; IBEL.face = cryFace; human(cv, IBEL, { hip: [-11.6, -6.8], lean: 0.5, tilt: 0.5, nF: [-17.6, -1.2], nFa: 1.2, fF: [-18.2, -1.2], fFa: 1.2, nH: [-4.6, -8.8], fH: [-5.8, -9.4], farFront: true, nPref: 'down', fPref: 'down', abs: ['nH', 'fH'] }); IBEL.face = keep; }
      else { const a = -1.5; cv.xf = p => V.add(V.rot(p, [0, 0], a), [27, -3.4]); cv.xa = a; human(cv, ULAN, { hip: [0, -17], tilt: 0.2, nF: [2.0, -1.6], fF: [-1.6, -2.4], fFa: 0.6, limp: 1, limpA: -0.3, nH: [5.0, -12.0], nPref: 'down', blink: 1 }); }
      let g = shade(cv);
      const ash = G => G.map(r => [...r].map(c => c === '.' || c === 'k' ? c : CH.ash[Math.min(2, Math.floor(lum(c) * 6))]).join(''));
      if (who === 'u' && k) g = DV(g, ash(g), ash);
      return { g, pts: who === 'i' ? { tear: k ? [-4.6, -10.4] : [-4.4, -13.4] } : {} }; };
    put('ulan_lap', [lap('u', 0), lap('u', 1)], 1, true); put('ibel_lap', [lap('i', 0), lap('i', 1)], 2, true); }
  // ---------------- 이벨 ----------------
  const ib = I2.ib;
  // greatsword slung tip-up (art.md: the tip shows 6px over her head)
  const slung = (cv, J, o, pts) => { const l = o.lean || 0, r = v => V.rot(v, [0, 0], l); const G = V.add(J.H, r([-2.6, 1.6])), d = V.nrm(V.rot([-0.16, -1], [0, 0], l)); cv.cap(V.add(J.Sp, r([0.8, -0.6])), V.add(J.H, r([-2.6, 0.6])), 0.5, 0.5, 'leath', { step: 1, noSeam: 1 }); const s = sword(cv, G, d, { len: 29 }); pts.tip = s.tip; pts.hilt = G; };
  const ibs = (o) => { const pts0 = {}; const r = ib(M(o, { back: (cv, J) => slung(cv, J, M({ lean: 0.04 }, o), pts0) })); Object.assign(r.pts, pts0); return r; };
  put('ibel_hammer', [ib({ item: 'hammer', lean: 0.1, nH: [8.4, -15.4], nPref: 'down', hd: [1, -0.2], mouth: 'open' }), ib({ item: 'hammer', lean: 0.1, nH: [8.4, -15.2], nPref: 'down', hd: [1, -0.15] })], 4);
  put('ibel_flint', [
    ib({ item: 'flint', lean: 0.08, nH: [5.2, -15.4], fH: [4.4, -13.0], farFront: true, nPref: 'down', fPref: 'down' }),
    ib({ item: 'flint', lean: 0.08, nH: [4.8, -12.6], fH: [4.6, -13.2], farFront: true, nPref: 'down', fPref: 'down', post: (cv, J, p) => { const q = p.flame; cv.dot(V.add(q, [1.4, -1]), 'ember', 4, { noOutline: 1 }); cv.dot(V.add(q, [2.4, -2]), 'ember', 3, { noOutline: 1 }); } }),
    ib({ item: 'flint', lean: 0.08, nH: [5.0, -13.6], fH: [4.4, -13.0], farFront: true, nPref: 'down', fPref: 'down' }),
  ], 6);
  put('ibel_walk_sword', [0, 1, 2, 3].map(i => { const g = U2.walk(i, 4, { stride: 3.6, lift: 2.4 }); const o = M(g, { hip: [0, -12.5 + 0.4 * Math.cos(2 * TAU * i / 4)], lean: 0.08, pouch: 1 }); o.nF = [g.nF[0], g.nF[1] + 0.4]; o.fF = [g.fF[0], g.fF[1] + 0.4]; const sh = V.add(o.hip, V.mul(up(0.08), 7.6)); o.nH = V.add(sh, [-2.4 * g.c + 0.8, 7.0]); o.fH = V.add(sh, [2.4 * g.c - 0.4, 7.0]); return ibs(o); }), 8);
  put('ibel_carry', [0, 1, 2, 3].map(i => { const g = U2.walk(i, 4, { stride: 3.2, lift: 2.0 }); const o = M(g, { hip: [0, -12.4 + 0.3 * Math.cos(2 * TAU * i / 4)], lean: 0.14, tilt: 0.16, pouch: 1 }); o.nF = [g.nF[0], g.nF[1] + 0.4]; o.fF = [g.fF[0], g.fF[1] + 0.4]; o.nH = [2.6, -12.4]; o.fH = [-0.6 + g.c, -10.6]; o.nPref = 'down'; return ibs(o); }), 6);
  put('ibel_turn', [ibs({ pouch: 1, lookBack: 1, mouth: 'open', nH: [1.4, -10.8], fH: [-0.6, -10.6] }), ibs({ pouch: 1, lookBack: 1, nH: [1.4, -10.8], fH: [-0.6, -10.6] })], 3);
  put('ibel_laugh', [0, 1].map(k => ibs({ pouch: 1, tilt: -0.16, mouth: 'open', nH: [2.2, -11.0], fH: [-0.6, -10.6], post: (cv, J, p) => { const m = V.add(J.Hc, [4.6, 2.6]); for (let j = 0; j < 3; j++) cv.dot(V.add(m, [1.2 + j * 1.3 + k, -0.6 * j - k]), 'hairW', 4 - (j > 1 ? 1 : 0), { noOutline: 1 }); } })), 3);
  // behind the rock: only the head and a hand show over its top (crop to 22×22)
  put('ibel_rock', [0, 1].map(k => ib({ hip: [0, -9.0], lean: 0.18, tilt: -0.1 - k * 0.06, nF: [3.0, -1.2], fF: [-2.6, -1.2], nH: [5.4, -16.6], fH: [4.6, -16.0], farFront: true, nPref: 'down', fPref: 'down', mouth: k ? 'open' : null })), 2);
  { const s = S.ibel_rock; const top = 0, h = 14; s.f = s.f.map(f => DV(f, f.slice(top, top + h), H2 => H2)); s.ay = h; s.h = h; for (const k in s) if (Array.isArray(s[k]) && Array.isArray(s[k][0]) && k !== 'f') s[k] = s[k].map(q => q ? [q[0], q[1] - top] : q); }
  put('ibel_torch', [0, 1, 2].map(i => ib({ item: 'torch', tf: i, nH: [4.6, -16.4 + (i === 1 ? 0.4 : 0)], td: [0.2, -1], blink: i === 2 ? 1 : 0 })), 6);
  put('ibel_tremble', [0, 1].map(k => ib({ hip: [-1.6 + k * 0.6, -3.2], lean: 0.34, tilt: 0.3, nF: [4.6, -1.2], fF: [3.6, -1.2], nFa: 0, fFa: 0, nH: [4.6 + k * 0.4, -7.4], fH: [3.8, -7.0], farFront: true, nPref: 'down', fPref: 'down', blink: 1 })), 12);
  put('ibel_cry', [0, 1, 2].map(i => { const r = ib({ lean: 0.08, tilt: 0.24 + i * 0.03, nH: [2.6, -10.8], fH: [-0.6, -10.6], post: (cv, J, p) => { const c = V.add(J.Hc, V.rot([2.6, 4.4], [0, 0], J.hA)); p.tear = V.add(c, [0, i === 1 ? 2.6 : i === 2 ? 5.4 : 0]); cv.dot(p.tear, 'eyeU', 1, { noOutline: 1 }); } }); return r; }), 4);
  put('ibel_give', [
    ib({ item: 'gsH', gd: [0.3, -1], lean: 0.02, nH: [3.4, -13.6], fH: [2.0, -14.2], farFront: true, nPref: 'down', fPref: 'down' }),
    ib({ item: 'gsH', lean: 0.12, tilt: 0.12, nH: [7.4, -12.4], fH: [6.0, -12.6], farFront: true, nPref: 'down', fPref: 'down' }),
  ], 2);
  put('ibel_call_far', [0, 1, 2].map(i => ib({ lean: 0.16, tilt: -0.36, mouth: i < 2 ? 'open' : null, nH: [5.0, -21.6], fH: [4.4, -21.0], farFront: true, nPref: 'down', fPref: 'down', nF: [3.2, -1.2], fF: [-3.0, -1.2], tl: 7.6 + (i === 1 ? 0.4 : 0) })), 6);
  put('ibel_ash', [0, 1, 2, 3].map(i => ibs({ pouch: 1, hip: [0, -6.8], lean: 0.4 - i * 0.04, tilt: 0.36, nF: [-3.8, -1.2], nFa: 1.2, fF: [-4.4, -1.2], fFa: 1.2, nH: [5.4, -7.0 + i * 1.2], fH: [4.4, -6.0], farFront: true, nPref: 'down', fPref: 'down',
    post: (cv, J, p) => { cv.ell([4.6, -5.0], 1.8, 2.2, 'leath', { amb: 0.4 }); for (let j = 0; j < 3; j++) cv.dot([5.4 + (j % 2), -9.0 + i * 1.2 + j * 1.1], 'ash', 2, { noOutline: 1 }); p.pouch = [4.6, -5.0]; } })), 4);
  put('ibel_look', [ib({ pouch: 1, lean: 0.06, tilt: 0.2, nH: [2.0, -10.4], fH: [-0.6, -10.4] }), ib({ pouch: 1, lean: 0.06, tilt: 0.2, nH: [2.0, -10.4], fH: [-0.6, -10.4], blink: 1 })], 1);
  put('ibel_weep', [0, 1, 2].map(i => { const keep = IBEL.face; IBEL.face = cryFace; const r = ib({ lean: 0.2 + [0, 0.1, 0.04][i], tilt: [0.3, 0.44, 0.2][i], mouth: 'open', hip: [0, -12.6 + [0, -0.4, 0][i]], nH: [3.4, -16.4 + [0, 1, 0][i]], fH: [2.6, -16.0 + [0, 1, 0][i]], farFront: true, nPref: 'down', fPref: 'down' }); IBEL.face = keep; return r; }), 5);
  // ---------------- 미라 · 도른 · 페이 · 단장 (art.md names) ----------------
  const { MIRA, DORN, FEI, BOSS } = STY;
  const F = (Sty, o) => { const cv = newCv(); const pts = {}; const P = M({ hip: [0, -17.2], lean: 0.04, nF: [3.2, -1.6], fF: [-3.8, -1.6] }, o);
    if (o.mid2) { const pm = P.mid; P.mid = (cv, J) => { if (pm) pm(cv, J); o.mid2(cv, J, pts); }; }
    if (o.draw) { const pf = P.front; P.front = (cv, J) => { if (pf) pf(cv, J); o.draw(cv, J, pts); }; }
    const J = human(cv, Sty, P); if (o.knot) { const k = o.knot(J); pts.knot = k; if (o.thr !== 0) threadUp(cv, k, o.thr || 26); } if (o.post) o.post(cv, J, pts); return { g: shade(cv), pts }; };
  const mk = J => V.add(J.fL.an, [0, -0.6]);
  const up41 = (cv) => C2.spear(cv, [7.2, -1.0], [0, -1], { len: 41, back: 0 });
  put('mira_reset', [F(MIRA, { knot: mk, nH: [6.0, -25.0], fH: [6.4, -20.6], farFront: true, mid2: up41 }), F(MIRA, { knot: mk, nH: [6.0, -24.6], fH: [6.4, -20.2], farFront: true, tl: 11.2, mid2: up41, mouth: 'open' })], 3);
  put('mira_nod', [0, 1, 2].map(i => F(MIRA, { knot: mk, thr: 0, nH: [6.0, -25.0], fH: [6.4, -20.6], farFront: true, tilt: [0, 0.34, 0.06][i], mid2: up41 })), 3);
  const dk = J => V.add(J.Hc, V.rot([-3.0, 4.6], [0, 0], J.hA));
  const dorn = (o, c, sq) => F(DORN, M({ knot: dk, draw: (cv, J, pts) => { C2.shield(cv, c, sq); pts.hilt = c; } }, o));
  put('dorn_walk', [0, 1, 2, 3].map(i => { const g = U2.walk(i, 4, { stride: 4.6 }); g.lean = 0.16; return dorn(M(g, { nH: [6.6, g.hip[1] - 3.6], fH: [5.6, g.hip[1] - 4.6] }), [8.6, g.hip[1] - 4.4]); }), 6);
  put('dorn_inhale', [dorn({ nH: [5.0, -21.0], fH: [4.0, -22.0] }, [7.0, -21.5]), dorn({ nH: [5.0, -22.0], fH: [4.0, -23.0], tl: 12.4, tilt: -0.24, mouth: 'open' }, [7.0, -22.4])], 2);
  put('dorn_stuck', [0, 1].map(k => dorn({ hip: [2.6 + k * 0.6, -15.6], lean: 0.44, tilt: 0.3, nF: [7.0, -1.6], fF: [-5.0 - k, -1.6], fFa: 0.5, nH: [10.6, -21.0], fH: [9.6, -22.0], sway: k ? -1.6 : 1 }, [13.6, -20.5], 0.45)), 6);
  put('dorn_turn', [0, 1, 2].map(i => dorn({ lookBack: i < 2 ? 1 : 0, lean: [-0.06, -0.1, 0.04][i], nH: [5.0 - i, -21.0], fH: [4.0 - i, -22.0] }, [7.0 - i * 1.6, -21.5], [1, 0.6, 0.35][i])), 3);
  put('dorn_slam', [
    dorn({ hip: [0, -17.4], lean: -0.08, tilt: -0.1, nH: [5.0, -27.0], fH: [4.0, -28.0], nPref: 'down', fPref: 'down' }, [6.4, -29.0], 0.9),
    dorn({ hip: [2.0, -13.6], lean: 0.6, tilt: 0.2, nF: [6.0, -1.6], fF: [-5.4, -1.6], fFa: 0.5, nH: [11.0, -10.6], fH: [10.0, -11.6] }, [13.0, -9.6], 0.9),
    dorn({ hip: [2.4, -14.2], lean: 0.54, tilt: 0.16, nF: [6.0, -1.6], fF: [-5.4, -1.6], fFa: 0.5, nH: [11.2, -11.2], fH: [10.2, -12.2] }, [13.2, -10.2], 0.9),
  ], 10);
  // the shield falling over (prop, 3)
  S.shield_fall = { w: 34, h: 22, ax: 17, ay: 22, fps: 10, f: [0, 0.75, 1.5].map(a => { const cv = new Cv(34, 22, 17, 22); cv.xf = p => V.rot(p, [6, 0], a); cv.xa = a; C2.shield(cv, [6, -10.2]); return shade(cv); }) };
  const fk = J => V.add(V.lerp(J.H, J.Sp, 0.55), V.rot([-3.6, 0], [0, 0], (J.hA || 0) * 0.5));
  put('fei_crouch', [F(FEI, { knot: fk, hip: [-1.0, -6.0], lean: 0.62, tilt: 0.5, nF: [4.2, -1.4], nFa: 0, fF: [2.6, -1.4], nH: [6.6, -10.6], fH: [5.6, -11.0], farFront: true }),
    F(FEI, { knot: fk, hip: [-1.0, -6.4], lean: 0.56, tilt: 0.56, tl: 10.6, nF: [4.2, -1.4], nFa: 0, fF: [2.6, -1.4], nH: [6.6, -11.0], fH: [5.6, -11.4], farFront: true })], 3);
  // prone, both arms round his right leg (the leg belongs to the Ulan sprite just right of her)
  put('fei_grab', [0, 1, 2].map(i => { const cv = newCv(); const pts = {}; const a = 1.3; cv.xf = p => V.add(V.rot(p, [0, 0], a), [-12, -3.0]); cv.xa = a;
    const J = human(cv, FEI, { hip: [0, -15], tilt: -1.3 + i * 0.1, nF: [2.0, -2.4], nFa: -0.4, fF: [-0.6, -0.6], fFa: 1.0, nH: [3.0, -29.6 - i * 0.6], fH: [5.6, -29.0 - i * 0.6], nPref: 'fwd', fPref: 'fwd' });
    const kn = cv.xf(fk(J)); cv.xf = null; cv.xa = 0; threadUp(cv, kn, 24); pts.knot = kn; pts.back = kn; return { g: shade(cv), pts }; }), 3);
  put('fei_hold', [0, 1].map(k => F(FEI, { knot: fk, thr: k ? 0 : 24, hip: [-1.0, -8.6], lean: 0.32, tilt: 0.5, nF: [-5.0, -1.4], nFa: 1.2, fF: [-5.6, -1.4], fFa: 1.2, nH: [5.0, -12.0], fH: [4.6, -10.6], farFront: true, nPref: 'down', fPref: 'down', blink: k })), 2);
  // the captain: the threads at the heart, three layers → two → one; then the eyes
  const bossFace = (eyes, warm, look) => Object.assign({}, BOSS, { face(cv, hp, o) {
    if (eyes) { const lx = [2.6, 2.4, 2.0][look || 0], ly = [0.0, 0.6, 1.0][look || 0]; cv.dot(hp(lx, ly - 0.4), 'black', 0); cv.dot(hp(lx, ly + 0.4), warm ? 'eyeY' : 'black', 1); } else { cv.dot(hp(2.2, -0.4), 'black', 0); cv.dot(hp(2.2, 0.6), 'black', 0); }
    cv.dot(hp(4.2, 0.6), 'skinD', 2); cv.dot(hp(1.8, -1.5), 'hairB', 0); cv.dot(hp(2.8, -1.5), 'hairB', 0);
    for (const [x, y] of [[0.0, 2.0], [1.0, 2.6], [2.0, 3.2], [3.0, 3.6], [4.0, 3.2], [0.0, 3.0], [1.0, 3.8], [2.0, 4.2], [-1.0, 2.4], [3.4, 2.2]]) cv.dot(hp(x, y), 'hairB', 2);
  } });
  const bossBase = { hip: [0, -19.6], lean: 0.0, nF: [3.4, -1.8], fF: [-3.8, -1.8], nH: [5.8, -28.4], fH: [5.4, -26.8], farFront: true, nPref: 'down', fPref: 'down' };
  const knotsAt = (cv, h, n) => { const L = [[[0, 0, 0], [1, 0, 1], [-1, 1, 0], [0, 1, 2], [1, -1, 0], [-1, -1, 1], [2, 1, 0]], [[0, -2, 0], [1, -2, 1], [-1, -2, 2], [2, -2, 0]], [[0, 2, 0], [1, 2, 2], [-1, 2, 1], [2, 2, 0], [-2, 2, 0]]];
    for (let j = 0; j < n; j++) for (const [dx, dy, s] of L[j]) cv.dot(V.add(h, [dx - 2.2, dy]), 'thread', s, { noOutline: 1 }); };
  put('boss_threads', [3, 2, 1].map(n => F(bossFace(0), M(bossBase, { draw: (cv, J, pts) => { const h = [4.4, -27.8]; pts.heart = h; knotsAt(cv, h, n); threadUp(cv, V.add(h, [-2.8, -1]), 24); for (let j = 1; j < n; j++) threadUp(cv, V.add(h, [-2.0 + j, -1 + j]), 18 + j * 3); cv.ell([5.8, -28.4], 1.8, 1.8, 'skinD', {}); } }))), 1);
  put('boss_eyes', [0, 1, 2].map(i => F(bossFace(1, 1, i), M(bossBase, { tilt: [0.0, 0.14, 0.26][i], draw: (cv, J, pts) => { pts.heart = [4.4, -27.8]; cv.ell([5.8, -28.4], 1.8, 1.8, 'skinD', {}); } }))), 1);
  // ---------------- guards (art.md names) ----------------
  const GS = S; // filled from cast.js (guard_idle etc.) through the rename table in mods
  // two who knock heads and sit (one picture, 3 frames): stepping in → the knock → sat down
  return S;
}
// Ibel crying face (from ibel2)
const cryFace = function (cv, hp, o) {
  cv.line(hp(1.2, 0.0), hp(2.6, 0.4), 'black', 0, { noOutline: 1 });
  cv.dot(hp(2.4, 1.4), 'eyeU', 1, { noOutline: 1 }); cv.dot(hp(2.2, 2.4), 'eyeU', 1, { noOutline: 1 });
  cv.dot(hp(4.0, 0.8), 'skin', 3);
  if (o.mouth === 'open') { cv.dot(hp(2.8, 2.6), 'black', 0); cv.dot(hp(3.4, 2.6), 'black', 0); cv.dot(hp(2.8, 3.4), 'redeye', 0); }
  else cv.line(hp(2.4, 2.8), hp(3.4, 2.4), 'skin', 0, { noOutline: 1 });
  cv.dot(hp(2.6, -1.9), 'hairI', 1); cv.dot(hp(1.6, -2.2), 'hairI', 2);
};
// the pair leaning: duck = both bent low; say = his head up, the mouth open
function leanPair(o) {
  const cv = newCv(); const pts = {}; const k = o.k || 0;
  const dk = o.duck ? 1 : 0;
  if (o.thrust != null) { // 찌르기(5장): 둘이 한 자루를 앞으로 곧게 밀어 넣는다 — 이벨은 울란 겨드랑이 밑에서 자루 끝을 두 손으로 민다
    const t = o.thrust, G = [8 + t * 4, -19.4 + t * 0.4];
    human(cv, IBEL, { hip: [-3.6 + t * 2.4, -12.4], lean: 0.3 + t * 0.14, tilt: 0.1, nF: [1.4 + t * 2, -1.2], fF: [-6.4, -1.2], nH: [G[0] - 3.6, G[1] + 1.4], fH: [G[0] - 4.8, G[1] + 0.6], nPref: 'down', fPref: 'down', blink: 0 });
    const uP = { hip: [1.6 + t * 2.4, -16.0], lean: 0.24 + t * 0.12, tilt: 0.18, nF: [5.2 + t * 2.6, -1.6], fF: [-4.4, -0.6], fFa: 1.2, limp: 1, limpA: -0.4, limpB: -0.3, mouth: 'grit', tl: 12 };
    uP.nH = G; uP.mid = cv2 => { const r = sword(cv2, G, V.nrm([1, 0.03])); pts.tip = r.tip; pts.hilt = G; };
    const J = human(cv, ULAN, uP); pts.head = J.Hc;
    return { g: shade(cv), pts };
  }
  human(cv, IBEL, { hip: [-3.4, -12.2 + dk * 3.4], lean: 0.16 + dk * 0.5, tilt: dk * 0.3, nF: [-1.2, -1.2], fF: [-5.8, -1.2], nH: [2.6, -15.6 + dk * 4], fH: [-0.6, -18.4 + dk * 4], nPref: 'down', fPref: 'down', blink: k });
  const uP = { hip: [1.4, -16.2 + dk * 3.6], lean: 0.14 + dk * 0.55, tilt: o.say ? -0.24 : 0.16 + dk * 0.3, nF: [4.4, -1.6], fF: [-4.6, -0.6], fFa: 1.2, limp: 1, limpA: -0.4, limpB: -0.3, mouth: o.say && !k ? 'open' : 'grit', tl: 12 };
  const G = [9.0, -14.6 + dk * 3]; uP.nH = G; uP.mid = cv => { const r = sword(cv, G, V.nrm([0.5 + dk, 1])); pts.tip = r.tip; pts.hilt = G; };
  const J = human(cv, ULAN, uP); pts.head = J.Hc;
  return { g: shade(cv), pts };
}
module.exports = { build, emberize, lum };
