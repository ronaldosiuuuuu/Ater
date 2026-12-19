'use strict';
const { V, Cv, shade, crop } = require('./core');
const { human, up } = require('./rig');

const OX = 60, OY = 84, CW = 130, CH_ = 96;
function dropT(g) {
  let last = -1; g.forEach((r, y) => { if (/[^.]/.test(r)) last = y; });
  const sh = (OY - 1) - last; if (sh === 0) return { g, sh };
  const blank = '.'.repeat(g[0].length); const out = g.map(() => blank);
  g.forEach((r, y) => { const yy = y + sh; if (yy >= 0 && yy < g.length) out[yy] = r; }); return { g: out, sh };
}
// frames: [{g, pts:{name:[x,y] world}}] -> sprite with per-frame metadata in sprite px
function pack(frames, fps, keepGround) {
  const fr = frames.map(f => { const r = keepGround ? { g: f.g, sh: 0 } : dropT(f.g); return { g: r.g, pts: f.pts || {}, sh: r.sh }; });
  const c = crop(fr.map(f => f.g), OX, OY, 0, 0);
  const s = { w: c.w, h: c.h, ax: c.ax, ay: c.ay, f: c.f, fps };
  const keys = new Set(); fr.forEach(f => Object.keys(f.pts).forEach(k => keys.add(k)));
  for (const k of keys) s[k] = fr.map(f => f.pts[k] ? [Math.round(f.pts[k][0] + OX - c.dx - 0.5), Math.round(f.pts[k][1] + OY - c.dy + f.sh - 0.5)] : null);
  return s;
}
const newCv = () => new Cv(CW, CH_, OX, OY);

// ---------------- Yor ----------------
const YOR = {
  torso: 11.6, neck: 1.6, head: [3.8, 4.2], ua: 6, fa: 5.6, th: 8.2, sh: 8.2, chest: 4.7, waist: 3.9, chestFwd: 0.5,
  armR: [1.9, 1.7, 1.5], legR: [2.3, 2.0, 1.6], foot: 3.6, hand: 1.5, neckR: 1.6, hair: 'messy', belt: 'leath',
  mats: { skin: 'skin', hair: 'hairY', torso: 'coat', arm: 'coat', fore: 'skin', leg: 'pants', boot: 'boot' },
  face(cv, hp, o) {
    const ex = 2.0;
    if (o.smile) { cv.dot(hp(ex - 0.4, -0.2), 'black', 0); cv.dot(hp(ex + 0.6, -0.2), 'black', 0); }
    else { cv.dot(hp(ex, -0.4), 'black', 0); cv.dot(hp(ex, 0.6), 'black', 0); }
    cv.dot(hp(ex - 0.2, -1.5), 'hairY', 0); cv.dot(hp(ex + 0.8, -1.6), 'hairY', 0);
    cv.dot(hp(4.3, 0.6), 'skin', 2);
    // half-shaved stubble: the back of the jaw is rough, the chin was done
    for (const [x, y] of [[-0.6, 2.0], [0.4, 2.4], [-0.6, 3.0], [0.4, 3.4], [1.4, 3.6], [1.4, 2.6], [-1.4, 2.6]]) cv.dot(hp(x, y), o.old ? 'white' : 'hairY', o.old ? 0 : 1);
    if (o.smile) { cv.dot(hp(1.4, 2.0), 'black', 0); cv.dot(hp(2.4, 2.6), 'white', 0); cv.dot(hp(3.4, 2.4), 'white', 0); cv.dot(hp(4.0, 1.9), 'black', 0); }
    else if (o.mouth === 'grim') cv.dot(hp(3.0, 2.6), 'black', 0);
    else cv.dot(hp(3.0, 2.6), 'skin', 1);
  },
  cloak(cv, J, o) { // quiver on the back + ragged coat tails behind
    const l = o.lean || 0, r = v => V.rot(v, [0, 0], l);
    const q0 = V.add(J.Sp, r([-4.4, -2.5])), q1 = V.add(J.H, r([-4.6, 1.5]));
    for (const [dx, c] of [[-0.6, 'str'], [0.8, 'white'], [2.0, 'str']]) cv.cap(V.add(q0, r([dx, -2.2])), V.add(q0, r([dx * 0.6, 0.4])), 0.6, 0.6, c, { step: 0, noSeam: 1 });
    cv.cap(q0, q1, 1.9, 1.6, 'leath', { pat: cc => (Math.round(cc.u * 9) % 4 === 0 ? -1 : 0) });
    const sw = o.sway || 0;
    cv.poly([V.add(J.H, r([-3.8, -2])), V.add(J.H, [-5.4 + sw, 6]), V.add(J.H, [-4.4 + sw, 7.6]), V.add(J.H, [-3.2 + sw, 6.4]), V.add(J.H, [-2.2 + sw, 8.4]), V.add(J.H, [-0.8, 6]), V.add(J.H, r([1, -1]))], 'coat', { dim: 1, tilt: [-0.1, 0.1] });
  },
  torsoDeco(cv, J, o) { // coat skirt in front of the hips, ragged hem
    const l = o.lean || 0, r = v => V.rot(v, [0, 0], l);
    cv.poly([V.add(J.H, r([-3.8, -1])), V.add(J.H, r([3.6, -1])), V.add(J.H, r([3.4, 4.6])), V.add(J.H, r([2.2, 3.8])), V.add(J.H, r([1.2, 5.4])), V.add(J.H, r([-0.6, 4.2])), V.add(J.H, r([-2.0, 5.6])), V.add(J.H, r([-3.8, 4.4]))], 'coat', { tilt: [0, 0.15] });
    // company sash
    cv.line(V.add(J.Sp, r([2.6, 1.2])), V.add(J.H, r([-3.0, -2.8])), 'leath', 1, { noOutline: 1, noLine: 1 });
  },
};

// the bow: grip B, string drawn to N (null = relaxed), bend, cant (rad); returns tips
function bow(cv, B, N, bend, cant, hand) {
  const pts = []; const R = 11.5;
  for (let i = 0; i <= 14; i++) { const t = -1 + i / 7; const p = [B[0] - bend * t * t + 0.4, B[1] + t * R]; pts.push(V.rot(p, B, cant)); }
  for (let i = 0; i < pts.length - 1; i++) { const th = 0.95 - Math.abs(i - 7) / 7 * 0.45; cv.cap(pts[i], pts[i + 1], th, th, 'wood', { amb: 0.4 }); }
  // horn nocks
  cv.dot(pts[0], 'wood', 3); cv.dot(pts[14], 'wood', 3);
  const top = pts[0], bot = pts[14];
  if (N) { cv.line(top, N, 'str', 0, { noOutline: 1, noLine: 1 }); cv.line(N, bot, 'str', 0, { noOutline: 1, noLine: 1 }); }
  else { const m = V.add(V.lerp(top, bot, 0.5), [hand || 0, 0]); cv.line(top, m, 'str', 0, { noOutline: 1, noLine: 1 }); cv.line(m, bot, 'str', 0, { noOutline: 1, noLine: 1 }); }
  return { top, bot };
}
function arrowAt(cv, N, d, len) {
  const tip = V.add(N, V.mul(d, len)); const p = V.perp(d);
  cv.line(N, tip, 'wood', 2, {});
  cv.dot(V.add(tip, V.mul(d, 1)), 'steel', 4); cv.dot(tip, 'steel', 3);
  cv.dot(V.add(N, V.add(V.mul(d, 1), V.mul(p, -1))), 'str', 0); cv.dot(V.add(N, V.add(V.mul(d, 2), V.mul(p, -1))), 'str', 0);
  return tip;
}
// black thread from the near wrist upward (toward the rift)
function threadUp(cv, W, len, lean) {
  const top = V.add(W, [-len * 0.18, -len]);
  cv.line(W, top, 'thread', 0, { noOutline: 1, noLine: 1, noSeam: 1 });
  // a few violet glints along it so it reads against the dark
  for (let i = 3; i < len; i += 5) cv.dot(V.lerp(W, top, i / len), 'thread', 2, { noOutline: 1, noLine: 1 });
  // knot at the wrist
  cv.dot(V.add(W, [0, -1]), 'thread', 0, { noOutline: 1 }); cv.dot(V.add(W, [-1, -1]), 'thread', 1, { noOutline: 1 }); cv.dot(V.add(W, [1, 0]), 'thread', 0, { noOutline: 1 });
}

function yorFrame(o) {
  const cv = newCv(); const pts = {};
  const P = Object.assign({ hip: [0, -17.2], lean: 0.04, nF: [3.2, -1.6], fF: [-3.8, -1.6] }, o);
  const B = o.bowAt; const nock = o.nock;
  P.behindTorso = (cv, J) => {
    if (B) { const t = bow(cv, B, o.drawn ? nock : null, o.bend || 3, o.cant || 0, o.snap || 0); if (J.fA) cv.ell(J.fA.wr, YOR.hand, YOR.hand + 0.2, 'skin', { dim: 0 }); }
  };
  P.preArm = (cv, J) => { if (o.arrow) pts.nock = nock, pts.head = arrowAt(cv, nock, V.nrm(V.sub(B, nock)), V.len(V.sub(B, nock)) + 3.5); };
  P.front = (cv, J) => {
    const w = J.nA ? J.nA.wr : null;
    if (o.bowNear && w) { bow(cv, V.add(w, [0.6, 0]), null, 2.4, o.bowNear, 0); cv.ell(w, YOR.hand, YOR.hand + 0.2, 'skin', {}); }
    if (w) { pts.wrist = w; if (!o.free) threadUp(cv, w, o.thr || 30); }
  };
  if (o.groundBow) P.back = (cv) => { bow(cv, [6, -1.2], null, 2.2, Math.PI / 2 + 0.05, 0); };
  human(cv, YOR, P);
  return { g: shade(cv), pts };
}

function buildYor() {
  const S = {};
  const Sp0 = [0.4, -28.8];
  // idle: bow hangs from the far hand in front of the legs, near hand at the belt
  S.yor_idle = pack([
    yorFrame({ fH: [-2.6, -17.0], nH: [3.6, -17.8], bowNear: 0.32 }),
    yorFrame({ tl: 10.8, fH: [-2.6, -16.2], nH: [3.6, -17.0], bowNear: 0.32, blink: 1 }),
  ], 3);
  // draw: nock -> half -> full (bow arm out, string hand back to the jaw)
  const BA = [10.4, -28.4];
  S.yor_draw = pack([
    yorFrame({ lean: 0.02, fH: BA, bowAt: BA, bend: 3, nH: [7.0, -27.4], nock: [7.4, -27.6], drawn: 1, arrow: 1, nPref: 'down', mouth: 'grim' }),
    yorFrame({ lean: -0.02, fH: [10.8, -28.6], bowAt: [10.8, -28.6], bend: 3.8, nH: [3.6, -28.0], nock: [3.8, -28.2], drawn: 1, arrow: 1, nPref: 'down', mouth: 'grim', nF: [3.8, -1.6], fF: [-4.4, -1.6] }),
    yorFrame({ lean: -0.05, tilt: 0.06, fH: [11.2, -28.8], bowAt: [11.2, -28.8], bend: 5.0, nH: [1.2, -29.4], nock: [1.6, -29.4], drawn: 1, arrow: 1, nPref: 'back', mouth: 'grim', nF: [4.2, -1.6], fF: [-4.8, -1.6] }),
  ], 6);
  // shoot: release (string snaps, hand flies back) -> recover
  S.yor_shoot = pack([
    yorFrame({ lean: -0.06, fH: [11.6, -29.0], bowAt: [11.6, -29.0], bend: 3.2, snap: 1.4, nH: [-3.6, -31.0], nPref: 'up', nF: [4.2, -1.6], fF: [-4.8, -1.6], mouth: 'grim' }),
    yorFrame({ lean: 0.0, fH: [9.8, -26.4], bowAt: [9.8, -26.4], bend: 3.0, snap: -0.6, nH: [-1.6, -24.4], nPref: 'down', nF: [3.8, -1.6], fF: [-4.4, -1.6] }),
  ], 8);
  // smile: thread gone, bow dropped at his feet, empty hands
  S.yor_smile = pack([yorFrame({ smile: 1, free: 1, groundBow: 1, fH: [1.6, -15.6], nH: [3.0, -15.8], tilt: -0.06, lean: 0.0 })], 1);
  return S;
}

module.exports = { buildYor, pack, newCv, dropT, OX, OY, YOR, bow, threadUp, arrowAt };
