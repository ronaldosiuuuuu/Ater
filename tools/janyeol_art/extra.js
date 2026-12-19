'use strict';
// second pass: the roll redone, the aged Yor, the cut sword, the old man falling, Ibel pointing, ceiling stars, the rift as broken glass
const { V, Cv, shade, crop, CH } = require('./core');
const { human, sword, up } = require('./rig');
const { pack, newCv, OX, OY, YOR, bow } = require('./chars');
const { ULAN } = require('./ulan');
const { torch } = require('./others');

const hsh = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function sprite(frames, w, h, ax, ay, fps, opt) {
  const g = frames.map(fn => { const cv = new Cv(w, h, ax, ay); fn(cv); return shade(cv, opt); });
  return { w, h, ax, ay, f: g, fps };
}
function drop(g) {
  let last = -1; g.forEach((r, y) => { if (/[^.]/.test(r)) last = y; });
  const sh = (OY - 1) - last; if (!sh) return g;
  const blank = '.'.repeat(g[0].length); const out = g.map(() => blank);
  g.forEach((r, y) => { const yy = y + sh; if (yy >= 0 && yy < g.length) out[yy] = r; }); return out;
}

// ---------------- Ulan's roll: a tight ball, knees to the chest, the sword flat along the back ----------------
// local frame of the ball (before turning): centre (0,0), the head forward-up, the back round to the left.
function ballBody(cv) {
  // the sword first (behind): pommel by the knees, the blade laid along the back, the tip out past the shoulders
  const G = [3.6, 3.2], d = V.nrm([-0.92, -0.4]);
  sword(cv, G, d, { len: 20 });
  // the cloak wrapped round the back
  cv.ell([-1.2, -0.6], 7.4, 7.0, 'cloak', { amb: 0.3, pat: c => (c.ly > 3 ? -1 : 0) });
  // the far leg (darker), then the body block, the near leg folded tight
  cv.cap([0.4, 1.6], [5.6, -1.4], 2.3, 2.1, 'pants', { dim: 1 });
  cv.cap([5.6, -1.4], [3.4, 4.6], 2.1, 1.7, 'pants', { dim: 1 });
  cv.ell([0.6, -1.2], 5.0, 4.6, 'gamb', { amb: 0.3 });
  cv.cap([0.8, 2.4], [6.4, 0.2], 2.5, 2.2, 'pants', {});
  cv.cap([6.4, 0.2], [3.6, 5.6], 2.2, 1.8, 'pants', {});
  cv.cap([3.0, 5.4], [5.6, 6.6], 1.9, 1.6, 'boot', {});
  // head tucked down onto the knees
  const hd = cv.ell([4.2, -4.6], 3.4, 3.6, 'skin', { amb: 0.55 });
  cv.paint(c => c.P === hd && (c.ly < -0.6 || c.lx < -0.8) ? { mat: 'hairU', adj: -1 } : null);
  // the near arm round the knees, the hand on the grip
  cv.cap([-0.6, -3.0], [3.8, -0.2], 1.9, 1.7, 'gamb', {});
  cv.cap([3.8, -0.2], [4.2, 3.0], 1.7, 1.5, 'leath', {});
  cv.ell([3.8, 3.2], 1.5, 1.5, 'skin', {});
}
function roll() {
  const out = [];
  const A = [0.0, Math.PI / 2, Math.PI, Math.PI * 1.5];
  for (const a of A) {
    const cv = new Cv(130, 96, OX, OY); const C = [0, -8];
    cv.xf = p => V.add(V.rot(p, [0, 0], a), C); cv.xa = a;
    ballBody(cv);
    out.push(drop(shade(cv)));
  }
  const c = crop(out, OX, OY, 0, 0);
  return { w: c.w, h: c.h, ax: c.ax, ay: c.ay, f: c.f, fps: 12 };
}

// ---------------- Yor, old: white hair and beard, a little bent, the smile ----------------
function yorOld() {
  const S = Object.assign({}, YOR, {
    mats: Object.assign({}, YOR.mats, { hair: 'hairW' }),
    face(cv, hp) {
      // eyes closed into creases, the brows white, a full white beard, the mouth showing in it
      cv.line(hp(1.4, 0.0), hp(2.6, 0.4), 'skin', 0, { noOutline: 1 });
      cv.dot(hp(1.8, -1.4), 'hairW', 2); cv.dot(hp(2.8, -1.5), 'hairW', 2);
      cv.dot(hp(4.3, 0.6), 'skin', 2);
      for (let y = 1.6; y <= 4.6; y += 1) for (let x = -1.2; x <= 4.2; x += 1) if (x < 1 || y > 2.4) cv.dot(hp(x, y), 'hairW', y > 3.5 ? 1 : 2);
      cv.dot(hp(4.0, 5.4), 'hairW', 1); cv.dot(hp(2.8, 5.6), 'hairW', 2);
      cv.dot(hp(2.0, 2.6), 'black', 0); cv.dot(hp(3.0, 2.8), 'black', 0); cv.dot(hp(3.8, 2.4), 'black', 0);
    },
  });
  const cv = newCv();
  human(cv, S, { hip: [0, -16.4], lean: 0.14, tilt: -0.1, nF: [3.0, -1.6], fF: [-3.6, -1.6], fH: [1.4, -15.0], nH: [3.4, -15.6], farFront: true });
  return pack([{ g: shade(cv) }], 1);
}

// ---------------- the cut sword: hilt and half a blade, the break a jagged edge; the cut-off half spinning ----------------
function brokenBlade(cv, G, d, L, jag) {
  const p = V.perp(d), at = s => V.add(G, V.mul(d, s));
  cv.ell(at(-3.8), 1.3, 1.3, 'iron', {});
  cv.cap(at(-3.2), at(1.4), 1.05, 1.05, 'grip', { pat: c => ((Math.round(c.lx * 0.9 + c.ly * 0.9)) & 1) ? 1 : -1 });
  const b0 = 2.4, w = 1.75, e = b0 + L;
  const pts = [V.add(at(b0), V.mul(p, w)), V.add(at(e), V.mul(p, w * 0.97)), V.add(at(e - 1.6), V.mul(p, 0.5)), V.add(at(e + 0.8), V.mul(p, -0.4)), V.add(at(e - 0.6), V.mul(p, -w * 0.97)), V.add(at(b0), V.mul(p, -w))];
  cv.poly(pts, 'steel', { form: 'ridge', axis: [at(b0), at(e)], amb: 0.42 });
  cv.cap(V.add(at(2.0), V.mul(p, 3.6)), V.add(at(2.0), V.mul(p, -3.6)), 0.95, 0.95, 'iron', {});
  // the bright fresh edge at the break
  cv.dot(V.add(at(e - 0.4), V.mul(p, 1.0)), 'steel', 4, { noOutline: 1 }); cv.dot(V.add(at(e + 0.4), V.mul(p, -0.4)), 'steel', 4, { noOutline: 1 });
  return at(e);
}
function bladeBroken() {
  // lying flat, pointing right; anchor = under the middle of the grip; tip = the break
  const cv = new Cv(40, 12, 8, 8); const end = brokenBlade(cv, [0, -2], [1, 0], 11);
  const s = { w: 40, h: 12, ax: 8, ay: 8, fps: 1, f: [shade(cv)] };
  // crop to the drawn box
  const c = crop(s.f, 8, 8, -3, 0);
  return { w: c.w, h: c.h, ax: c.ax, ay: c.h, fps: 1, f: c.f, tip: [[Math.round(end[0] + 8 - c.dx), Math.round(end[1] + 8 - c.dy)]] };
}
function bladeTip() {
  // the cut-off half: jagged base, the point; four turns while it falls (anchor = its middle)
  const fr = [];
  for (let f = 0; f < 4; f++) fr.push(cv => {
    const a = -0.3 + f * Math.PI / 2 * 0.5; const d = [Math.cos(a), Math.sin(a)], p = V.perp(d), at = s => V.mul(d, s);
    const w = 1.6, L = 15;
    cv.poly([V.add(at(-L / 2), V.mul(p, w)), V.add(at(-L / 2 + 1.4), V.mul(p, 0.3)), V.add(at(-L / 2 - 0.6), V.mul(p, -0.4)), V.add(at(-L / 2 + 0.6), V.mul(p, -w)), V.add(at(L * 0.3), V.mul(p, -w * 0.85)), at(L / 2), V.add(at(L * 0.3), V.mul(p, w * 0.85))], 'steel', { form: 'ridge', axis: [at(-L / 2), at(L / 2)], amb: 0.42 });
  });
  return sprite(fr, 21, 21, 10, 10, 12);
}

// ---------------- the old man: kneeling in prayer -> tipping -> down (the last frame is priest_down) ----------------
const { buildPriestStyle } = require('./others');
function priestFall() {
  const PR = buildPriestStyle();
  const kneel = { hip: [0, -9.6], lean: 0.18, tilt: 0.3, nF: [-5.4, -1.6], nFa: 1.2, fF: [-6.4, -1.6], fFa: 1.2, nH: [5.0, -19.6], fH: [4.6, -20.4], farFront: true, nPref: 'down', fPref: 'down' };
  const frames = [];
  { const cv = newCv(); human(cv, PR, kneel); frames.push({ g: shade(cv) }); }
  { const cv = newCv(); const a = -0.72, piv = [-3, -1]; cv.xf = p => V.rot(p, piv, a); cv.xa = a; human(cv, PR, Object.assign({}, kneel, { lean: 0.05, tilt: -0.1, nH: [6, -14], fH: [3.4, -12] })); frames.push({ g: shade(cv) }); }
  { const cv = newCv(); const a = -1.52; cv.xf = p => V.add(V.rot(p, [0, 0], a), [16, -4.6]); cv.xa = a; human(cv, PR, { hip: [0, -17], lean: 0.15, tilt: 0.35, nF: [2, -1.6], fF: [-1, -1.6], nH: [9, -18], fH: [8, -16], farFront: true, nPref: 'down' }); frames.push({ g: shade(cv) }); }
  return pack(frames, 6);
}

// ---------------- Ibel pointing: the near arm straight out at the dark, the torch held back in the other hand ----------------
const { IBEL } = require('./others');
function ibelPoint() {
  const frames = [];
  for (const [f, mo, ext] of [[0, 0, 0], [2, 1, 0.6]]) {
    const cv = newCv(); const pts = {};
    const P = { hip: [0, -12.6], lean: 0.1, tilt: -0.08 - mo * 0.08, nF: [3.0, -1.2], fF: [-2.8, -1.2], nH: [10.6 + ext, -17.6], nPref: 'down', fH: [-3.6, -12.6], mouth: mo ? 'open' : null };
    P.behindTorso = (cv, J) => { if (J.fA) pts.flame = torch(cv, J.fA.wr, V.nrm([-0.25, -1]), f); };
    P.front = (cv, J) => { const w = J.nA.wr; const d = V.nrm(V.sub(w, J.sN)); cv.cap(V.add(w, V.mul(d, 0.8)), V.add(w, V.mul(d, 2.6)), 0.55, 0.5, 'skin', {}); };
    human(cv, IBEL, P);
    pts.flame = pts.flame ? V.add(pts.flame, [0, -2]) : null;
    frames.push({ g: shade(cv), pts });
  }
  return pack(frames, 4);
}

// ---------------- an ember-star on the ceiling: three twinkles ----------------
function starsCeiling() {
  const fr = [];
  for (let f = 0; f < 3; f++) fr.push(cv => {
    const arm = [1, 2, 3][f];
    for (let i = 1; i <= arm; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) cv.dot([dx * i, dy * i], 'ember', i === arm ? 2 : 3 + (f === 2 && i === 1 ? 1 : 0), { noOutline: 1 });
    if (f === 2) for (const [dx, dy] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) cv.dot([dx, dy], 'ember', 2, { noOutline: 1 });
    cv.dot([0, 0], 'ember', f === 0 ? 4 : 5, { noOutline: 1 });
  });
  return sprite(fr, 9, 9, 4, 4, 4);
}

// ---------------- the rift: a hole punched in the air like broken glass ----------------
// a small black hole with sharp corners; straight radial cracks; ring cracks joining them (a spider-web break);
// some facets darkened like glass turned away, the ones toward the light bright-edged; loose shards drift a pixel; threads fall from it.
function rift() {
  const RA = [-1.62, -0.92, -0.2, 0.42, 1.15, 1.7, 2.35, 3.0, 3.75, 4.35];
  const RL = [15, 11, 13, 10, 12, 9, 13, 11, 14, 10];
  const R1 = [5.2, 4.6, 5.6, 4.8, 5.4, 4.4, 5.0, 5.8, 4.6, 5.2], R2 = [9.4, 8.6, 10.2, 8.8, 9.8, 0, 9.2, 10.4, 9.0, 0];
  const HOLE = [[0.2, -4.4], [1.2, -1.6], [3.8, -1.8], [1.8, 0.4], [3.0, 3.2], [0.2, 1.6], [-1.6, 3.8], [-1.6, 0.8], [-4.0, 0.2], [-1.6, -1.0], [-2.6, -3.4], [-0.6, -1.8]];
  const SH = [[[12, -11], [14.6, -7.4], [11.2, -6.6]], [[-13, 7.4], [-10.2, 10.4], [-13.6, 11]], [[8.4, 11.6], [10.8, 13.8], [7.6, 14.8]]];
  const at = (i, r) => [Math.cos(RA[i]) * r * 0.9, Math.sin(RA[i]) * r];
  const toL = i => V.dot(V.nrm([Math.cos(RA[i]), Math.sin(RA[i])]), V.nrm([-0.7, -0.7]));
  const fr = [];
  for (let f = 0; f < 4; f++) fr.push(cv => {
    const n = RA.length, ext = i => (i + f) % 4 === 0 ? 2 : (i + f) % 4 === 2 ? 1 : 0;
    // facets between the hole and the first ring: alternate dark glass and empty air
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; if ((i * 7 + 3) % 3 === 0) continue; const lit = toL(i) + toL(j) > 0.2;
      cv.poly([at(i, 2.2), at(i, R1[i]), at(j, R1[j]), at(j, 2.2)], 'rift', { step: lit ? 2 : 1, noOutline: 1, noSeam: 1 }); }
    // outer facets: only a few pieces, the rest empty
    for (const i of [0, 3, 7]) { const j = (i + 1) % n; if (!R2[i] || !R2[j]) continue; cv.poly([at(i, R1[i]), at(i, R2[i]), at(j, R2[j]), at(j, R1[j])], 'rift', { step: toL(i) > 0 ? 2 : 1, noOutline: 1, noSeam: 1 }); }
    // radial cracks, brighter toward the light
    for (let i = 0; i < n; i++) cv.line(at(i, 2), at(i, RL[i] + ext(i)), 'rift', toL(i) > 0.3 ? 4 : 3, { noOutline: 1 });
    // ring cracks
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; cv.line(at(i, R1[i]), at(j, R1[j]), 'rift', toL(i) > 0 ? 3 : 2, { noOutline: 1 });
      if (R2[i] && R2[j]) cv.line(at(i, R2[i]), at(j, R2[j]), 'rift', 2, { noOutline: 1 }); }
    // the hole itself: black, sharp corners, a thin violet lip
    cv.poly(HOLE.map(p => V.mul(p, 1.15)), 'rift', { step: 1, noOutline: 1, noSeam: 1 });
    cv.poly(HOLE, 'rift', { step: 0, noOutline: 1, noSeam: 1 });
    // glints: a white point running out along one crack each frame
    const gi = (f * 3) % n; cv.dot(at(gi, 4 + f * 2), 'rift', 4, { noOutline: 1 }); cv.dot(at((gi + 5) % n, 7), 'rift', 4, { noOutline: 1 });
    // loose shards drifting a pixel
    SH.forEach((t, k) => { const o = [0, [0, -1, -1, 0][(f + k) % 4]]; const T = t.map(p => V.add(p, o)); cv.poly(T, 'rift', { step: 1, noOutline: 1, noSeam: 1 }); cv.line(T[0], T[1], 'rift', (f + k) % 2 ? 4 : 3, { noOutline: 1 }); });
    // hair-thin black threads hanging out of the hole
    for (const [x0, len, ph] of [[-1, 18, 0], [1, 22, 1], [2, 14, 2]]) for (let i = 0; i < len; i++) { const sw = Math.round(Math.sin((i + f * 2 + ph * 3) * 0.55) * 1.2); cv.dot([x0 + sw, 3 + i], 'thread', i % 6 === 3 ? 2 : 0, { noOutline: 1 }); }
  });
  return sprite(fr, 32, 48, 16, 17, 6, { selective: false });
}

function buildExtra() {
  return { ulan_roll: roll(), yor_smile_old: yorOld(), blade_broken: bladeBroken(), blade_tip: bladeTip(), priest_fall: priestFall(), ibel_point: ibelPoint(), stars_ceiling: starsCeiling(), rift: rift() };
}
module.exports = { buildExtra };
