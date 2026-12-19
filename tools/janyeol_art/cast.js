'use strict';
// the company woken by the threads (미라 · 도른 · 페이 · 단장 · 요르 굳은 모습), the five guards and the hooded faithful, the old man.
// Also the company alive, in colour, for the flashbacks (…_mem) and the captain carrying the greatsword.
const { V, Cv, shade } = require('./core');
const { human, sword, up } = require('./rig');
const { pack, newCv, YOR, bow, threadUp } = require('./chars');
const { STY, COMP, face0, buildPriestStyle, torch } = require('./others');
const U2 = require('./ulan2');

const TAU = Math.PI * 2;
const M = (...a) => Object.assign({}, ...a);
const D2 = (a) => [Math.sin(a), Math.cos(a)];

function spear(cv, G, d, o = {}) {
  const at = s => V.add(G, V.mul(d, s)), p = V.perp(d), L = o.len || 30, back = o.back || 10;
  cv.cap(at(-back), at(L), 0.75, 0.75, o.wood || 'woodD', {});
  cv.poly([V.add(at(L - 0.6), V.mul(p, 1.3)), at(L + 6.0), V.add(at(L - 0.6), V.mul(p, -1.3))], 'steel', { form: 'ridge', axis: [at(L), at(L + 6)] });
  cv.cap(V.add(at(L - 0.6), V.mul(p, 1.0)), V.add(at(L - 0.6), V.mul(p, -1.0)), 0.6, 0.6, 'iron', {});
  return at(L + 6);
}
function blade(cv, G, d, len) { // a short sword (guards)
  const p = V.perp(d), at = s => V.add(G, V.mul(d, s));
  cv.cap(at(-2), at(1), 0.75, 0.75, 'grip', {});
  cv.poly([V.add(at(1.6), V.mul(p, 1.0)), V.add(at(1.6 + len * 0.85), V.mul(p, 0.9)), at(1.6 + len), V.add(at(1.6 + len * 0.85), V.mul(p, -0.9)), V.add(at(1.6), V.mul(p, -1.0))], 'steel', { form: 'ridge', axis: [at(1.6), at(1.6 + len)], amb: 0.3 });
  cv.cap(V.add(at(1.3), V.mul(p, 2.2)), V.add(at(1.3), V.mul(p, -2.2)), 0.7, 0.7, 'iron', {});
  return at(1.6 + len);
}
function shield(cv, c, sq, mat) {
  cv.ell(c, 5.0 * (sq || 1), 10.0, mat || 'woodD', { pat: cc => (Math.floor(cc.lx + 10) % 3 === 0 ? -1 : 0) });
  cv.ell(c, 1.7 * (sq || 1), 1.9, 'iron', {});
  cv.paint(cc => (cc.P.mat === (mat || 'woodD') && Math.abs(cc.ly) > 8.6 && Math.abs(cc.lx) < 5) ? { mat: 'iron' } : null);
}
// generic frame for a style; hooks via o.draw(cv, J, pts) in 'front' and o.under(cv,J,pts) in 'behindTorso'
function F(S, o) {
  const cv = newCv(); const pts = {};
  const P = M({ hip: [0, -17.2], lean: 0.04, nF: [3.2, -1.6], fF: [-3.8, -1.6] }, o);
  if (o.draw) { const pf = P.front; P.front = (cv, J) => { if (pf) pf(cv, J); o.draw(cv, J, pts); }; }
  if (o.under) P.behindTorso = (cv, J) => o.under(cv, J, pts);
  if (o.mid2) { const pm = P.mid; P.mid = (cv, J) => { if (pm) pm(cv, J); o.mid2(cv, J, pts); }; }
  if (o.bk) P.back = (cv, J) => o.bk(cv, J, pts);
  const J = human(cv, S, P);
  if (o.knot) { const k = o.knot(J); pts.knot = k; if (o.thr !== 0) threadUp(cv, k, o.thr || 26); }
  if (o.post) o.post(cv, J, pts);
  pts.head = J.Hc;
  return { g: shade(cv), pts };
}
const walk = (i, n, k) => U2.walk(i, n, k);
const run = (i, n, k) => U2.run(i, n, k);
// alive (flashback) colours of a grey style
const alive = (S, m) => Object.assign({}, S, { mats: Object.assign({}, S.mats, { skin: 'skin' }, m) });

function build() {
  const S = {};
  let pts0 = null;
  const put = (n, fr, fps) => { S[n] = pack(fr, fps); };
  const { MIRA, DORN, FEI, BOSS } = STY;
  // ---------------- 미라: spear; the knot at the LEFT ankle (her far foot) ----------------
  const mk = J => V.add(J.fL.an, [0, -0.6]);
  const mira = (o, G, a) => F(MIRA, M({ knot: mk, draw: (cv, J, pts) => { pts.tip = spear(cv, G, D2(a), { len: 24, back: 9 }); cv.ell(J.nA.wr, 1.5, 1.5, 'skinD', {}); if (J.fA) cv.ell(J.fA.wr, 1.5, 1.5, 'skinD', {}); pts.hilt = G; } }, o));
  put('mira_idle', [
    mira({ nH: [5.4, -20.6], fH: [1.0, -21.6], farFront: true, nF: [5.0, -1.6], fF: [-4.6, -1.6], lean: 0.08 }, [5.4, -20.6], 1.4),
    mira({ nH: [5.4, -20.2], fH: [1.0, -21.2], farFront: true, nF: [5.0, -1.6], fF: [-4.6, -1.6], lean: 0.08, tl: 11.2 }, [5.4, -20.2], 1.42),
  ], 3);
  put('mira_step', [0, 1, 2, 3].map(i => { const g = walk(i, 4, { stride: 5 }); return mira(M(g, { lean: 0.12, nH: [5.2, g.hip[1] - 3.6], fH: [0.8, g.hip[1] - 4.6], farFront: true }), [5.2, g.hip[1] - 3.6], 1.42); }), 8);
  put('mira_thrust', [
    mira({ hip: [-1.6, -16.6], lean: -0.04, nF: [4.0, -1.6], fF: [-6.0, -1.6], nH: [-1.4, -21.4], fH: [-5.4, -21.0], farFront: true }, [-1.4, -21.4], 1.57),
    mira({ hip: [4.2, -15.6], lean: 0.28, nF: [11.4, -1.6], fF: [-5.2, -1.6], fFa: 0.4, nH: [10.0, -22.4], fH: [5.0, -22.4], farFront: true }, [10.0, -22.4], 1.57),
    mira({ hip: [2.6, -16.0], lean: 0.18, nF: [9.0, -1.6], fF: [-5.0, -1.6], nH: [6.4, -21.4], fH: [1.8, -21.6], farFront: true }, [6.4, -21.4], 1.52),
  ], 10);
  put('mira_sweep', [
    mira({ hip: [-0.6, -16.4], lean: -0.1, tilt: -0.06, nF: [4.6, -1.6], fF: [-5.4, -1.6], nH: [-2.6, -24.6], fH: [-4.6, -21.6], farFront: true }, [-2.6, -24.6], 2.6),
    mira({ hip: [1.6, -15.0], lean: 0.24, nF: [8.0, -1.6], fF: [-5.6, -1.6], fFa: 0.5, nH: [6.4, -18.4], fH: [1.8, -19.4], farFront: true, sway: -1.6 }, [6.4, -18.4], 1.25),
    mira({ hip: [2.0, -15.4], lean: 0.2, nF: [8.0, -1.6], fF: [-5.4, -1.6], nH: [8.0, -20.6], fH: [3.6, -21.0], farFront: true }, [8.0, -20.6], 0.75),
  ], 10);
  put('mira_rap', [ // the shaft cracks down on his hand (손등)
    mira({ hip: [0.6, -16.8], lean: 0.06, nF: [5.0, -1.6], fF: [-4.6, -1.6], nH: [4.0, -27.6], fH: [0.6, -25.6], farFront: true }, [4.0, -27.6], 2.2),
    mira({ hip: [1.2, -16.4], lean: 0.18, nF: [5.6, -1.6], fF: [-4.6, -1.6], nH: [6.4, -22.4], fH: [2.6, -23.6], farFront: true }, [6.4, -22.4], 1.0),
  ], 8);
  put('mira_nod', [ // spear planted upright, one nod (her end)
    F(MIRA, { knot: mk, thr: 0, nH: [6.0, -25.0], fH: [6.4, -20.6], farFront: true, mid2: (cv) => { spear(cv, [7.2, -1.0], [0, -1], { len: 41, back: 0 }); } }),
    F(MIRA, { knot: mk, thr: 0, nH: [6.0, -25.0], fH: [6.4, -20.6], farFront: true, tilt: 0.3, mid2: (cv) => { spear(cv, [7.2, -1.0], [0, -1], { len: 41, back: 0 }); } }),
  ], 2);
  // ---------------- 도른: round shield; the knot at the nape ----------------
  const dk = J => V.add(J.Hc, V.rot([-3.0, 4.6], [0, 0], J.hA));
  const dorn = (o, c, sq) => F(DORN, M({ knot: dk, draw: (cv, J, pts) => { shield(cv, c, sq); pts.hilt = c; } }, o));
  put('dorn_idle', [dorn({ nH: [5.0, -21.0], fH: [4.0, -22.0] }, [7.0, -21.5]), dorn({ nH: [5.0, -20.6], fH: [4.0, -21.6], tl: 11.4 }, [7.0, -21.1])], 3);
  put('dorn_guard', [
    dorn({ hip: [-0.6, -15.8], lean: 0.22, nF: [5.0, -1.6], fF: [-5.6, -1.6], nH: [6.6, -20.0], fH: [5.6, -21.0] }, [8.6, -20.5]),
    dorn({ hip: [-0.8, -15.4], lean: 0.26, nF: [5.0, -1.6], fF: [-5.8, -1.6], nH: [6.8, -19.6], fH: [5.8, -20.6], tl: 11.4 }, [8.8, -20.0]),
  ], 3);
  put('dorn_bash', [
    dorn({ hip: [-1.6, -16.0], lean: -0.06, nF: [4.0, -1.6], fF: [-6.0, -1.6], nH: [2.4, -21.0], fH: [1.6, -22.0] }, [4.4, -21.5], 0.7),
    dorn({ hip: [4.6, -15.2], lean: 0.36, nF: [11.6, -1.6], fF: [-4.6, -1.6], fFa: 0.5, nH: [12.6, -21.0], fH: [11.4, -22.0] }, [14.6, -21.0]),
    dorn({ hip: [3.0, -15.8], lean: 0.24, nF: [9.4, -1.6], fF: [-5.0, -1.6], nH: [9.6, -20.6], fH: [8.6, -21.4] }, [11.6, -21.0]),
  ], 10);
  put('dorn_charge', [0, 1, 2, 3].map(i => { const g = run(i, 4, { stride: 7 }); g.lean = 0.42; return dorn(M(g, { nH: [8.6, g.hip[1] - 4.4], fH: [7.6, g.hip[1] - 5.2] }), [10.6, g.hip[1] - 4.6]); }), 10);
  // the shield slams down flat (pinning him), then the body goes still
  put('dorn_slam', [
    dorn({ hip: [3.0, -12.6], lean: 0.8, tilt: 0.2, nF: [7.0, -1.6], fF: [-6.0, -1.6], fFa: 0.6, nH: [13.0, -10.6], fH: [12.0, -11.6] }, [15.6, -8.6], 0.55),
  ], 1);
  // ---------------- 페이: sixteen, the leg broken; the knot in the middle of the back ----------------
  const fk = J => V.add(V.lerp(J.H, J.Sp, 0.55), V.rot([-3.6, 0], [0, 0], (J.hA || 0) * 0.5));
  put('fei_cry', [
    F(FEI, { knot: fk, hip: [-1.0, -6.0], lean: 0.62, tilt: 0.5, nF: [4.2, -1.4], nFa: 0, fF: [2.6, -1.4], nH: [6.6, -10.6], fH: [5.6, -11.0], farFront: true }),
    F(FEI, { knot: fk, hip: [-1.0, -6.2], lean: 0.7, tilt: 0.6, nF: [4.2, -1.4], nFa: 0, fF: [2.6, -1.4], nH: [6.8, -10.2], fH: [5.8, -10.6], farFront: true }),
  ], 4);
  // crawling on the elbows, the broken leg dragging straight behind
  put('fei_crawl', [0, 1, 2, 3].map(i => {
    const k = Math.cos(TAU * i / 4);
    return (() => { const cv = newCv(); const pts = {}; const a = 1.28; cv.xf = p => V.add(V.rot(p, [0, 0], a), [-12, -3.0]); cv.xa = a;
      const J = human(cv, FEI, { hip: [0, -15], lean: 0.0, tilt: -1.0, nF: [2.0 + k * 2.6, -4.4 + k * 2.2], nFa: -0.6, fF: [-0.6, -0.6], fFa: 1.0, nH: [3.6 + k * 2.6, -31.0], fH: [6.4 - k * 2.6, -30.6], nPref: 'fwd', fPref: 'fwd' });
      const kn = cv.xf(fk(J)); cv.xf = null; cv.xa = 0; threadUp(cv, kn, 26); pts.knot = kn; return { g: shade(cv), pts }; })();
  }), 6);
  // she has his leg: kneeling, both arms round his shin, face up (형, 나도 데려가) — his leg is drawn by the screen's Ulan to her right
  put('fei_cling', [
    F(FEI, { knot: fk, hip: [-1.0, -8.6], lean: 0.2, tilt: -0.3, nF: [-5.0, -1.4], nFa: 1.2, fF: [-5.6, -1.4], fFa: 1.2, nH: [6.4, -13.0], fH: [6.2, -10.0], farFront: true, nPref: 'down', fPref: 'down' }),
    F(FEI, { knot: fk, hip: [-1.0, -8.4], lean: 0.24, tilt: -0.36, nF: [-5.0, -1.4], nFa: 1.2, fF: [-5.6, -1.4], fFa: 1.2, nH: [6.6, -12.6], fH: [6.4, -9.6], farFront: true, nPref: 'down', fPref: 'down' }),
  ], 3);
  put('fei_warm', [F(FEI, { thr: 0, hip: [-1.0, -8.6], lean: 0.32, tilt: 0.5, nF: [-5.0, -1.4], nFa: 1.2, fF: [-5.6, -1.4], fFa: 1.2, nH: [5.0, -12.0], fH: [4.6, -10.6], farFront: true, nPref: 'down', fPref: 'down', blink: 1 })], 1);
  // ---------------- 단장 ----------------
  const bk = (J) => V.add(J.Sp, [4.0, 1.0]);
  const bossFace = (open, warm, eyes) => Object.assign({}, BOSS, { face(cv, hp, o) {
    const ex = 2.2;
    if (eyes) { cv.dot(hp(ex + 0.4, -0.2), 'black', 0); cv.dot(hp(ex + 0.4, 0.6), warm ? 'eyeY' : 'black', warm ? 1 : 0); } else { cv.dot(hp(ex, -0.4), 'black', 0); cv.dot(hp(ex, 0.6), 'black', 0); }
    cv.dot(hp(4.2, 0.6), warm ? 'skin' : 'skinD', 2); cv.dot(hp(1.8, -1.5), 'hairB', 0); cv.dot(hp(2.8, -1.5), 'hairB', 0);
    for (const [x, y] of [[0.0, 2.0], [1.0, 2.6], [2.0, 3.2], [3.0, 3.6], [4.0, 3.2], [0.0, 3.0], [1.0, 3.8], [2.0, 4.2], [-1.0, 2.4], [3.4, 2.2]]) cv.dot(hp(x, y), 'hairB', 2);
    if (open) { cv.dot(hp(3.0, 2.8), 'black', 0); cv.dot(hp(3.0, 3.6), 'black', 0); cv.dot(hp(2.2, 3.2), 'black', 0); }
  } });
  const bossFr = (Sty, o) => F(Sty, M({ hip: [0, -19.6], lean: 0.0, nF: [3.4, -1.8], fF: [-3.8, -1.8], nH: [5.8, -28.4], fH: [5.4, -26.8], farFront: true, nPref: 'down', fPref: 'down',
    draw: (cv, J, pts) => { const h = [4.4, -27.8]; pts.heart = h; for (const [dx, dy, s] of [[0, 0, 0], [1, 0, 1], [-1, 1, 0], [0, 1, 2], [1, -1, 0], [-1, -1, 1], [2, 1, 0]]) cv.dot(V.add(h, [dx - 2.2, dy]), 'thread', s, { noOutline: 1 }); if (o.thr !== 0) threadUp(cv, V.add(h, [-2.8, -1]), 24); cv.ell([5.8, -28.4], 1.8, 1.8, 'skinD', {}); } }, o));
  put('boss_speak', [bossFr(bossFace(1), {}), bossFr(bossFace(0), {})], 4);
  put('boss_look', [bossFr(bossFace(0, 1, 1), { thr: 0, tilt: 0.18 }), bossFr(bossFace(0, 1, 1), { thr: 0, tilt: 0.3, blink: 0 })], 1); // ..많이 컸구나 (the eyes move, he looks down at her)
  put('boss_free', [bossFr(bossFace(1, 1, 1), { thr: 0, tilt: 0.24 })], 1);
  // the captain alive (회상): the greatsword over the shoulder, walking
  const BOSSA = alive(BOSS, { torso: 'leath', arm: 'leath', fore: 'leath', hair: 'hairB' });
  const carry = (o) => F(BOSSA, M({ hip: [0, -19.6], nPref: 'down', bk: (cv, J, pts) => { const G = V.add(J.Sp, [2.2, 1.6]); const r = sword(cv, G, V.nrm([-0.9, -0.42])); pts.tip = r.tip; pts.hilt = G; } }, o));
  put('boss_carry', [0, 1, 2, 3].map(i => { const g = walk(i, 4, { stride: 6.2 }); g.hip[1] -= 2.6; return carry(M(g, { nH: [3.6, g.hip[1] - 11.0], fH: [-1.2 + 2 * g.c, g.hip[1] - 1.6] })); }), 7);
  put('boss_carry_idle', [carry({ nH: [3.6, -30.6], fH: [-1.2, -18.6] }), carry({ nH: [3.6, -30.2], fH: [-1.2, -18.2], tl: 13.2, blink: 1 })], 3);
  put('boss_carry_talk', [carry({ nH: [3.6, -30.6], fH: [-1.2, -18.6], mouth: 'open', tilt: -0.1 }), carry({ nH: [3.6, -30.6], fH: [-1.2, -18.6], tilt: -0.06 })], 4);
  // ---------------- 요르, frozen (굴의 첫 장면: 활을 든 채 굳은 모습) ----------------
  const YORG = Object.assign({}, YOR, { mats: Object.assign({}, YOR.mats, { skin: 'skinD', torso: 'coatD', arm: 'coatD', fore: 'skinD' }) });
  put('yor_still', [F(YORG, { fH: [-2.6, -17.0], nH: [3.6, -17.8], blink: 0, under: (cv, J) => { bow(cv, V.add(J.fA.wr, [0.6, 0]), null, 2.4, 0.32, 0); } })], 1);
  // ---------------- the company alive in colour (1장 회상 · memory cards) ----------------
  const MIRAA = alive(MIRA, { torso: 'gamb', arm: 'gamb', fore: 'skin', hair: 'hairM' });
  const DORNA = alive(DORN, { torso: 'leath', arm: 'leath', fore: 'leath', hair: 'hairB' });
  const FEIA = alive(FEI, { torso: 'apron', arm: 'apron', fore: 'apron', hair: 'hairF' });
  put('mira_mem', [F(MIRAA, { nH: [6.0, -25.0], fH: [6.4, -20.6], farFront: true, mid2: (cv) => { spear(cv, [7.2, -1.0], [0, -1], { len: 41, back: 0, wood: 'wood' }); } }),
    F(MIRAA, { nH: [6.0, -25.0], fH: [10.6, -23.6], mouth: 'open', farFront: true, mid2: (cv) => { spear(cv, [7.2, -1.0], [0, -1], { len: 41, back: 0, wood: 'wood' }); } })], 3);
  put('dorn_mem', [F(DORNA, { nH: [5.0, -21.0], fH: [4.0, -22.0], draw: (cv) => shield(cv, [7.0, -21.5], 1, 'wood') }), F(DORNA, { nH: [5.0, -20.6], fH: [4.0, -21.6], tl: 11.2, mouth: 'open', draw: (cv) => shield(cv, [7.0, -21.1], 1, 'wood') })], 3);
  // Dorn asleep (the snoring, 제비뽑기): lying on his back, the shield as a pillow
  put('dorn_sleep', [0, 1].map(k => { const cv = newCv(); const a = -1.5; cv.xf = p => V.add(V.rot(p, [0, 0], a), [14, -4.4 - k * 0.4]); cv.xa = a; human(cv, DORNA, { hip: [0, -17], tl: 11.8 + k * 0.6, nF: [2.5, -1.6], fF: [-1.5, -2.6], nH: [5, -20], fH: [4, -21], blink: 1, mouth: k ? 'open' : null }); return { g: shade(cv) }; }), 1);
  put('fei_mem', [F(FEIA, { hip: [0, -15.6], nF: [2.8, -1.4], fF: [-3.2, -1.4], nH: [2.6, -16.2], fH: [-1.0, -16.0] }), F(FEIA, { hip: [0, -15.6], nF: [2.8, -1.4], fF: [-3.2, -1.4], nH: [3.4, -22.6], nPref: 'down', fH: [-1.0, -16.0], mouth: 'open' })], 3);
  put('fei_mem_cry', [F(FEIA, { hip: [-1.0, -6.0], lean: 0.62, tilt: 0.5, nF: [4.2, -1.4], nFa: 0, fF: [2.6, -1.4], nH: [6.6, -10.6], fH: [5.6, -11.0], farFront: true }), F(FEIA, { hip: [-1.0, -6.2], lean: 0.7, tilt: 0.6, nF: [4.2, -1.4], nFa: 0, fF: [2.6, -1.4], nH: [6.8, -10.2], fH: [5.8, -10.6], farFront: true })], 4);
  const YORA = YOR;
  put('yor_mem', [F(YORA, { fH: [-2.6, -17.0], nH: [6.6, -25.6], nPref: 'down', mouth: 'open', under: (cv, J) => { bow(cv, V.add(J.fA.wr, [0.6, 0]), null, 2.4, 0.32, 0); } }),
    F(YORA, { fH: [-2.6, -17.0], nH: [6.6, -25.2], nPref: 'down', smile: 1, under: (cv, J) => { bow(cv, V.add(J.fA.wr, [0.6, 0]), null, 2.4, 0.32, 0); } })], 3); // holding out a hand (술값 좀)
  // ---------------- the old man (노인): head up from the floor, praying with the arms open, talking ----------------
  const PR = buildPriestStyle();
  const kneel = { hip: [0, -9.6], lean: 0.18, tilt: 0.3, nF: [-5.4, -1.6], nFa: 1.2, fF: [-6.4, -1.6], fFa: 1.2, nH: [5.0, -19.6], fH: [4.6, -20.4], farFront: true, nPref: 'down', fPref: 'down' };
  put('priest_bow', [F(PR, M(kneel, { hip: [0, -7.6], lean: 1.2, tilt: 0.3, nH: [9.0, -1.6], fH: [8.0, -1.8] })), F(PR, M(kneel, { hip: [0, -7.6], lean: 1.14, tilt: 0.3, nH: [9.0, -1.6], fH: [8.0, -1.8] }))], 2);
  put('priest_rise', [F(PR, M(kneel, { hip: [0, -7.8], lean: 0.9, tilt: -0.4, nH: [8.6, -1.6], fH: [7.6, -1.8] })), F(PR, M(kneel, { lean: 0.3, tilt: -0.2 }))], 3);
  put('priest_talk', [F(PR, M(kneel, { lean: 0.2, tilt: -0.1, nH: [8.0, -21.4], nPref: 'down', mouth: 'open' })), F(PR, M(kneel, { lean: 0.2, tilt: -0.1, nH: [7.4, -20.6], nPref: 'down' }))], 4);
  put('priest_pray', [F(PR, M(kneel, { lean: -0.06, tilt: -0.3, nH: [9.6, -32.0], fH: [0.6, -33.0], farFront: false, nPref: 'down', fPref: 'down' })), F(PR, M(kneel, { lean: -0.1, tilt: -0.36, nH: [10.0, -32.8], fH: [0.2, -33.6], farFront: false, nPref: 'down', fPref: 'down' }))], 2);
  // ---------------- the guards (비망교 보초): black hoods, the red eye painted on the priest's only ----------------
  const GD = COMP({ torso: 11.6, head: [3.8, 4.1], chest: 4.8, waist: 4.2, hair: 'hood', hairAdj: 0,
    mats: { skin: 'pale', hair: 'robeN', torso: 'robeN', arm: 'robeN', fore: 'leath', leg: 'pants', boot: 'boot' },
    face(cv, hp, o) { if (o.blink) cv.line(hp(1.8, 0.2), hp(2.8, 0.2), 'black', 0, { noOutline: 1 }); else { cv.dot(hp(2.3, -0.2), 'black', 0); cv.dot(hp(2.3, 0.7), 'black', 0); } cv.dot(hp(4.0, 0.8), 'pale', 2); if (o.mouth === 'open') { cv.dot(hp(3.0, 2.6), 'black', 0); cv.dot(hp(3.0, 3.4), 'black', 0); } else cv.dot(hp(3.0, 2.6), 'pale', 0); },
    torsoDeco(cv, J) { cv.poly([V.add(J.H, [-4.4, -2]), V.add(J.H, [4.2, -2]), V.add(J.H, [4.8, 9.6]), V.add(J.H, [1.6, 10.4]), V.add(J.H, [-1.4, 9.4]), V.add(J.H, [-5.0, 10.2])], 'robeN', { tilt: [0, 0.1], pat: c => (Math.floor(c.lx + 10) % 3 === 0 ? -1 : 0) }); },
    headDeco(cv, hp) { cv.cap(hp(-1.6, -3.6), hp(-5.4, 1.6), 1.6, 1.0, 'robeN', { lift: -1 }); } });
  const gS = (o, G, a) => F(GD, M({ draw: (cv, J, pts) => { pts.tip = spear(cv, G, D2(a), { len: 22, back: 8 }); cv.ell(J.nA.wr, 1.5, 1.5, 'pale', {}); if (J.fA && o.farFront) cv.ell(J.fA.wr, 1.5, 1.5, 'pale', {}); pts.hilt = G; } }, o));
  const gB = (o, G, a) => F(GD, M({ draw: (cv, J, pts) => { pts.tip = blade(cv, G, D2(a), 12); cv.ell(J.nA.wr, 1.5, 1.5, 'pale', {}); pts.hilt = G; } }, o));
  const gT = (o) => F(GD, M({ draw: (cv, J, pts) => { if (J.nA) { pts.flame = V.add(torch(cv, J.nA.wr, V.nrm(o.td || [0.3, -1]), o.tf || 0), [0, -2]); cv.ell(J.nA.wr, 1.5, 1.5, 'pale', {}); } } }, o));
  put('guard_idle', [0, 1, 2].map(i => gT({ tf: i, nH: [5.2, -19.6], fH: [5.0, -17.4], farFront: true, nPref: 'down', fPref: 'down', lean: 0.12, tilt: 0.12, td: [0.1, -1] })), 6); // warming at the torch
  put('guard_torch_walk', [0, 1, 2, 3].map(i => { const g = walk(i, 4); return gT(M(g, { tf: i, nH: [4.6, -21.6], fH: [-0.6 + 2 * g.c, -18.0] })); }), 8);
  put('guard_spear', [gS({ nH: [5.0, -20.6], fH: [0.6, -21.6], farFront: true, nF: [5.0, -1.6], fF: [-4.6, -1.6] }, [5.0, -20.6], 1.42), gS({ nH: [5.0, -20.2], fH: [0.6, -21.2], farFront: true, nF: [5.0, -1.6], fF: [-4.6, -1.6], tl: 11.2 }, [5.0, -20.2], 1.44)], 3);
  put('guard_walk', [0, 1, 2, 3].map(i => { const g = walk(i, 4); return gS(M(g, { nH: [5.0, g.hip[1] - 3.6], fH: [0.6, g.hip[1] - 4.6], farFront: true }), [5.0, g.hip[1] - 3.6], 1.42); }), 8);
  put('guard_thrust', [
    gS({ hip: [-1.6, -16.6], lean: -0.04, nF: [4.0, -1.6], fF: [-6.0, -1.6], nH: [-1.4, -21.4], fH: [-5.4, -21.0], farFront: true, mouth: 'open' }, [-1.4, -21.4], 1.57),
    gS({ hip: [4.2, -15.6], lean: 0.28, nF: [11.4, -1.6], fF: [-5.2, -1.6], fFa: 0.4, nH: [10.0, -22.4], fH: [5.0, -22.4], farFront: true, mouth: 'open' }, [10.0, -22.4], 1.57),
    gS({ hip: [3.4, -16.0], lean: 0.2, nF: [10.0, -1.6], fF: [-5.0, -1.6], nH: [8.4, -22.0], fH: [3.6, -22.0], farFront: true }, [8.4, -22.0], 1.57),
  ], 10);
  put('guard_sword', [gB({ nH: [5.0, -19.6], fH: [-1.0, -18.6], nF: [4.6, -1.6], fF: [-4.6, -1.6] }, [5.0, -19.6], 2.1), gB({ nH: [5.0, -19.2], fH: [-1.0, -18.2], nF: [4.6, -1.6], fF: [-4.6, -1.6], tl: 11.2 }, [5.0, -19.2], 2.12)], 3);
  put('guard_slash', [
    gB({ hip: [-1.0, -16.4], lean: -0.1, nF: [4.6, -1.6], fF: [-5.4, -1.6], nH: [-1.6, -31.0], nPref: 'down', fH: [1.0, -20.0], mouth: 'open' }, [-1.6, -31.0], 3.6),
    gB({ hip: [3.4, -15.4], lean: 0.32, nF: [10.0, -1.6], fF: [-5.4, -1.6], fFa: 0.4, nH: [10.6, -19.4], nPref: 'down', fH: [2.0, -20.0], mouth: 'open' }, [10.6, -19.4], 1.0),
    gB({ hip: [3.0, -15.8], lean: 0.24, nF: [9.0, -1.6], fF: [-5.0, -1.6], nH: [8.4, -15.6], fH: [2.4, -20.4] }, [8.4, -15.6], 0.6),
  ], 10);
  // backing away with the sword held out (주춤주춤) — two steps
  put('guard_back', [0, 1].map(i => gB({ hip: [-i * 0.8, -16.8 + i * 0.4], lean: -0.12, tilt: -0.06, nF: [4.0 - i * 2, -1.6], fF: [-4.0 - i * 1.6, -1.6 - i * 1.4], nH: [6.6, -21.6], fH: [1.0, -20.6], mouth: 'open' }, [6.6, -21.6], 1.75 + i * 0.1)), 4);
  // hit: the head snaps back (턱) / folded at the middle (명치)
  put('guard_hit', [gS({ hip: [-1.6, -17.2], lean: -0.32, tilt: -0.5, nF: [2.6, -1.6], fF: [-6.4, -1.6], mouth: 'open', nH: [1.6, -21.6], nPref: 'down' }, [1.6, -21.6], 2.6)], 1);
  put('guard_fold', [F(GD, { hip: [-1.4, -15.6], lean: 0.6, tilt: 0.4, nF: [2.6, -1.6], fF: [-5.4, -1.6], nH: [3.6, -20.6], fH: [3.0, -19.6], farFront: true, nPref: 'down', fPref: 'down', mouth: 'open' })], 1);
  put('guard_down', [(() => { const cv = newCv(); const a = -1.5; cv.xf = p => V.add(V.rot(p, [0, 0], a), [14, -4.4]); cv.xa = a; human(cv, GD, { hip: [0, -17], lean: -0.05, tilt: -0.25, nF: [2.5, -1.6], fF: [-1.5, -3.5], nH: [7, -22], fH: [-4, -24], blink: 1 }); return { g: shade(cv) }; })()], 1);
  // the two who knocked heads: sat down, dazed, swaying (stars drawn by the fx layer)
  put('guard_sit', [0, 1].map(i => F(GD, { hip: [-1.6, -3.4], lean: 0.1 + i * 0.12, tilt: -0.2 + i * 0.3, nF: [5.0, -1.4], nFa: -0.2, fF: [4.0, -1.4], nH: [1.6, -4.0], fH: [0.6, -4.6], nPref: 'down', fPref: 'down', blink: 1 })), 3);
  // the faithful lying face-down round the old man; frame 1 = the breath goes out of them (they slump)
  put('cult_prone', [
    F(GD, { hip: [0, -7.6], lean: 1.2, tilt: 0.3, nF: [-5.4, -1.6], nFa: 1.2, fF: [-6.4, -1.6], fFa: 1.2, nH: [9.0, -1.6], fH: [8.0, -1.8], farFront: true, nPref: 'down', fPref: 'down' }),
    F(GD, { hip: [0, -7.0], lean: 1.26, tilt: 0.34, nF: [-5.4, -1.6], nFa: 1.2, fF: [-6.4, -1.6], fFa: 1.2, nH: [9.0, -1.6], fH: [8.0, -1.8], farFront: true, nPref: 'down', fPref: 'down' }),
  ], 2);
  put('cult_dead', [(() => { const cv = newCv(); const a = -1.56; cv.xf = p => V.add(V.rot(p, [0, 0], a), [14, -4.0]); cv.xa = a; human(cv, GD, { hip: [0, -17], lean: 0.2, tilt: 0.4, nF: [2, -1.6], fF: [-1, -1.6], nH: [9, -18], fH: [8, -16], farFront: true, blink: 1 }); return { g: shade(cv) }; })()], 1);

  // ---- art.md names for the guards (2장) ----
  const rotG = (a, off, o) => { const cv = newCv(); cv.xf = p => V.add(V.rot(p, [0, 0], a), off); cv.xa = a; human(cv, GD, M({ hip: [0, -17], lean: 0, nF: [2.5, -1.6], fF: [-1.5, -1.6], nH: [6, -20], fH: [-3, -21] }, o)); return { g: shade(cv) }; };
  const mirror = (g, cx) => g.map(r => [...r].map((c, x) => { const sx = 2 * cx - x; return sx >= 0 && sx < r.length ? r[sx] : '.'; }).join(''));
  const merge = (a, b) => a.map((r, y) => [...r].map((c, x) => c !== '.' ? c : b[y][x]).join(''));
  const guardIdleSpear = [0, 1].map(i => gS({ nH: [5.0, -20.6 + i * 0.4], fH: [0.6, -21.6 + i * 0.4], farFront: true, nF: [5.0, -1.6], fF: [-4.6, -1.6], hip: [0, -17.2 + i * 0.4] }, [5.0, -20.6 + i * 0.4], 1.42));
  const guardIdleSword = [0, 1].map(i => gB({ nH: [5.0, -19.6 + i * 0.4], fH: [-1.0, -18.6 + i * 0.4], nF: [4.6, -1.6], fF: [-4.6, -1.6], hip: [0, -17.2 + i * 0.4] }, [5.0, -19.6 + i * 0.4], 2.1));
  put('guard_idle_spear', guardIdleSpear, 2);
  put('guard_idle_sword', guardIdleSword, 2);

  put('guard_stagger', [
    gB({ hip: [-1.6, -17.0], lean: -0.3, tilt: -0.45, nF: [2.6, -1.6], fF: [-6.4, -1.6], mouth: 'open', nH: [2.6, -23.6], fH: [-4, -19] }, [2.6, -23.6], 2.8),
    gB({ hip: [-2.8, -16.4], lean: -0.12, tilt: 0.2, nF: [0.6, -1.6], fF: [-7.4, -2.6], mouth: 'open', nH: [3.6, -18.6], fH: [-6, -20] }, [3.6, -18.6], 1.4)], 4);
  put('guard_fall', [
    gB({ hip: [-1.6, -17.0], lean: -0.32, tilt: -0.5, nF: [2.6, -1.6], fF: [-6.4, -1.6], mouth: 'open', nH: [1.6, -22.6], fH: [-5, -19] }, [1.6, -22.6], 2.6),
    rotG(-0.45, [-2, 0], { lean: -0.1, tilt: -0.3, nF: [5, -1.6], fF: [0, -3], nH: [8, -21], fH: [-3, -25], mouth: 'open' }),
    rotG(-1.0, [6, -2.4], { lean: -0.1, tilt: -0.3, nF: [4, -1.6], fF: [-0.5, -4], nH: [8, -23], fH: [-4, -25], mouth: 'open' }),
    rotG(-1.5, [14, -4.4], { lean: -0.05, tilt: -0.25, nF: [2.5, -1.6], fF: [-1.5, -3.5], nH: [7, -22], fH: [-4, -24], blink: 1 }),
  ], 8);
  // two guards lunge at the same man, he ducks, their heads meet (둘이 한 그림)
  const bonk = (oa, ob) => { const A = F(GD, oa).g, B = F(GD, ob || oa).g, out = merge(A, mirror(B, 60)), WS = require('./wstyle'), Q = WS.RS.K || 2;
    // 2배 짝: 거울은 2배 칸에서 sx = 2·(60Q) − x + (Q − 1)
    WS.deriveN([A, B], out, ([a, b]) => merge(a, b.map(r => [...r].map((c, x) => { const sx = 2 * 60 * Q - x + (Q - 1); return sx >= 0 && sx < r.length ? r[sx] : '.'; }).join(''))));
    return { g: out }; };
  put('guard_bonk', [
    bonk({ hip: [-10.6, -16.0], lean: 0.42, tilt: 0.25, nF: [-5.6, -1.6], fF: [-15, -1.6], fFa: 0.4, nH: [-2.0, -19.6], fH: [-5, -18.6], farFront: true, mouth: 'open' }),
    bonk({ hip: [-11.0, -16.6], lean: -0.25, tilt: -0.55, nF: [-6.6, -1.6], fF: [-15.4, -1.6], nH: [-6, -24], fH: [-14, -20], mouth: 'open' }),
    bonk({ hip: [-13.0, -3.4], lean: 0.1, tilt: -0.3, nF: [-8.0, -1.4], nFa: -0.2, fF: [-9.0, -1.4], nH: [-11.4, -4.0], fH: [-12.4, -4.6], nPref: 'down', fPref: 'down', blink: 1 },
         { hip: [-13.0, -3.4], lean: 0.26, tilt: 0.2, nF: [-8.0, -1.4], nFa: -0.2, fF: [-9.0, -1.4], nH: [-11.4, -4.0], fH: [-12.4, -4.6], nPref: 'down', fPref: 'down', blink: 1 }),
  ], 6);
  // backing away, four steps
  put('guard_back', [0, 1, 2, 3].map(i => { const s = [0, 1, 2, 1][i]; return gB({ hip: [-s * 0.8, -16.8 + (i % 2) * 0.4], lean: -0.12, tilt: -0.06, nF: [4.0 - s * 2, -1.6 - (i === 1 ? 1.2 : 0)], fF: [-4.0 - s * 1.6, -1.6 - (i === 3 ? 1.4 : 0)], nH: [6.6, -21.6 + (i % 2) * 0.6], fH: [1.0, -20.6], mouth: i % 2 ? 'open' : '' }, [6.6, -21.6 + (i % 2) * 0.6], 1.75 + (i % 2) * 0.1); }), 6);
  // sitting at a torch stuck in the snow, hands out to it (컷신)
  put('guard_warm', [0, 1].map(i => F(GD, { hip: [-3.6, -3.4], lean: 0.2, tilt: 0.1, nF: [3.0, -1.4], nFa: -0.2, fF: [2.0, -1.4], nH: [5.6, -11.4 + i * 0.4], fH: [4.6, -10.6], nPref: 'down', fPref: 'down', farFront: true, blink: i,
    post: (cv) => { pts0 = V.add(torch(cv, [9.4, -2], [0, -1], i), [0, -2]); } })).map(fr => Object.assign(fr, { pts: Object.assign(fr.pts, { flame: pts0 }) })), 3);

  // ---------------- 액자 손님(서장 · 끝): 넓은 챙 모자 · 목도리 · 길손 망토. 흉상 bust_guest와 같은 빛깔 ----------------
  const GU = COMP({ head: [3.7, 4.1], chest: 4.7, waist: 4.1, hair: 'short',
    mats: { skin: 'skin', hair: 'hairY', torso: 'cloak', arm: 'cloak', fore: 'cloak', leg: 'pants', boot: 'boot' },
    face(cv, hp, o) { cv.dot(hp(2.2, -0.2), 'black', 0); cv.dot(hp(2.2, 0.6), 'black', 0); cv.dot(hp(4.2, 0.8), 'skin', 2); if (o.mouth === 'open') { cv.dot(hp(3.1, 2.6), 'black', 0); cv.dot(hp(3.1, 3.3), 'black', 0); } else cv.dot(hp(3.1, 2.6), 'skin', 1); },
    torsoDeco(cv, J, o) { const l = o.lean || 0, r = v => V.rot(v, [0, 0], l);
      cv.poly([V.add(J.Sp, r([-3.4, -0.6])), V.add(J.Sp, r([3.0, -0.8])), V.add(J.Sp, r([3.6, 2.6])), V.add(J.Sp, r([-3.0, 2.8]))], 'apron', { form: 'round' }); // 목도리
      cv.cap(V.add(J.Sp, r([1.6, 2.0])), V.add(J.Sp, r([2.6, 7.4])), 0.9, 0.7, 'apron', {}); // 늘어진 끝
      cv.poly([V.add(J.H, r([-4.4, -10.4])), V.add(J.H, r([-2.0, -11.0])), V.add(J.H, r([-3.2, 2.4])), V.add(J.H, r([-6.0, 3.6]))], 'cloak', { tilt: [-0.2, 0.1] }); }, // 등에 늘어진 망토
    headDeco(cv, hp) { cv.ell(hp(-0.2, -3.6), 3.6, 2.4, 'woodD', { amb: 0.5 }); cv.cap(hp(-6.2, -2.2), hp(6.4, -2.2), 0.9, 0.7, 'woodD', { lift: 1 }); cv.cap(hp(-3.4, -2.8), hp(3.0, -2.8), 0.5, 0.5, 'leath', {}); } });
  if (!GU.torsoDeco) throw new Error('guest');
  const gu = o => F(GU, o);
  put('guest_idle', [gu({ hip: [0, -17.2], lean: 0.02, nF: [2.8, -1.6], fF: [-3.2, -1.6], nH: [2.0, -10.4], fH: [-1.6, -10.8], nPref: 'down', fPref: 'down' }),
    gu({ hip: [0, -17.0], lean: 0.03, nF: [2.8, -1.6], fF: [-3.2, -1.6], nH: [2.1, -10.2], fH: [-1.5, -10.6], nPref: 'down', fPref: 'down' })], 2);
  put('guest_talk', [gu({ hip: [0, -17.2], lean: 0.04, nF: [2.8, -1.6], fF: [-3.2, -1.6], nH: [7.6, -18.6], nPref: 'down', fH: [-1.6, -10.8], fPref: 'down', mouth: 'open' }),
    gu({ hip: [0, -17.2], lean: 0.04, nF: [2.8, -1.6], fF: [-3.2, -1.6], nH: [7.0, -17.4], nPref: 'down', fH: [-1.6, -10.8], fPref: 'down' })], 4);
  put('guest_walk', [0, 1, 2, 3].map(i => { const g = walk(i, 4, { stride: 4.4 }); return gu(M(g, { lean: 0.06, nH: [1.2 - g.c * 2.6, -10.6], fH: [0.6 + g.c * 2.6, -10.8], nPref: 'down', fPref: 'down' })); }), 7);
  // 돌아선다: 0장 발을 모으고 고개를 숙인다 · 1장 뒤로 한 걸음(화면이 방향을 뒤집어 떠나는 걸음과 잇는다)
  put('guest_turn', [gu({ hip: [0, -17.2], lean: -0.04, tilt: 0.12, nF: [0.8, -1.6], fF: [-1.2, -1.6], nH: [0.4, -10.6], fH: [-0.6, -10.6], nPref: 'down', fPref: 'down' }),
    gu({ hip: [-1.0, -17.0], lean: -0.1, tilt: 0.18, nF: [-0.4, -1.6], fF: [-4.6, -2.6], nH: [-0.8, -10.8], fH: [1.2, -10.6], nPref: 'down', fPref: 'down' })], 3);
  return S;
}
module.exports = { build, spear, blade, shield };
