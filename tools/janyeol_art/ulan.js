'use strict';
const { V, Cv, shade, crop } = require('./core');
const { human, sword, up } = require('./rig');

const OX = 60, OY = 84, CW = 130, CH_ = 96;
const dirA = a => [Math.sin(a), Math.cos(a)];

const ULAN = {
  // 2단계(WORLD): 3D로 세운 울란(전투 핵심 동작)과 같은 키로 — 이벨이 울란의 9할이 되게 몸을 1.1배(포즈는 poseK가 같이 늘린다)
  torso0: 12.0, poseK: 1.1, torso: 13.2, neck: 1.5, ua: 6.6, fa: 6.2, th: 8.8, sh: 8.8, chest: 5.7, waist: 4.5, chestFwd: 0.8,
  armR: [2.35, 2.05, 1.8], legR: [2.8, 2.35, 1.8], foot: 4.1, hand: 1.7, neckR: 2.0,
  hair: 'crop', belt: 'leath', head: [4.05, 4.35], limpOff: [-3.9, 0.65],
  mats: { skin: 'skin', hair: 'hairU', torso: 'gamb', arm: 'gamb', fore: 'leath', limpFore: 'ash', leg: 'pants', boot: 'boot' },
  torsoPat: c => (c.ly > -2 && c.ly < 2 && Math.abs(c.lx) < 2 ? 0 : 0),
  // weathered face: eye, scar, brow, stubble-less jaw
  face(cv, hp, o) {
    const ex = 2.1;
    if (o.blink) cv.dot(hp(ex, 0.0), 'skin', 1); else { cv.dot(hp(ex, -0.4), 'black', 0); cv.dot(hp(ex, 0.6), 'black', 0); }
    cv.dot(hp(ex - 0.2, -1.4), 'hairU', 1); cv.dot(hp(ex + 0.8, -1.4), 'hairU', 1); // brow
    cv.dot(hp(4.2, 0.7), 'skin', 2); // nose
    cv.line(hp(0.4, -0.2), hp(1.3, 2.4), 'scar', 0); // scar down the cheek
    if (o.mouth === 'open') { cv.dot(hp(3.0, 2.5), 'black', 0); cv.dot(hp(3.0, 3.3), 'black', 0); }
    else if (o.mouth === 'grit') { cv.dot(hp(3.0, 2.5), 'skin', 0); cv.dot(hp(2.0, 2.5), 'skin', 0); }
    else cv.dot(hp(3.0, 2.6), 'skin', 1);
    cv.dot(hp(-0.6, 3.6), 'skin', 0); // jaw shadow
  },
  cloak(cv, J, o) {
    const { H, Sp } = J, sw = o.sway || 0, l = o.lean || 0, r = v => V.rot(v, [0, 0], l * 0.8);
    const pts = [V.add(Sp, r([1.0, -2.2])), V.add(Sp, r([-4.6, -1.4])), V.add(H, r([-6.6 + sw * 0.6, 3])), V.add(H, [-7.8 + sw * 1.4, 10.5 + (o.hemY || 0)]), V.add(H, [-5.2 + sw * 1.2, 12.2 + (o.hemY || 0)]), V.add(H, [-2.5 + sw, 11 + (o.hemY || 0)]), V.add(H, r([0.5, 2]))];
    cv.poly(pts, 'cloak', { form: 'bevel', bevel: 2.4, tilt: [-0.15, 0], pat: c => (((Math.floor(c.lx + 40)) % 3 === 0 && c.ly > -2) ? -1 : 0) });
  },
  mantle(cv, J, o) {
    const l = o.lean || 0; const c = V.add(J.Sp, V.rot([-1.0, 0.4], [0, 0], l));
    cv.ell(c, 4.6, 3.1, 'cloak', { ang: l * 0.6, lift: 0, pat: cc => (cc.ly > 1.6 ? -1 : 0) });
    // strap of the scabbard across the chest
    cv.line(V.add(J.Sp, V.rot([2.8, 1.6], [0, 0], l)), V.add(J.H, V.rot([-3.4, -3.2], [0, 0], l)), 'leath', 0, { noOutline: 1, noLine: 1 });
  },
};

const base = { hip: [0, -17], lean: 0.08, nF: [3.6, -1.6], fF: [-4.2, -1.6] };

function frame(o, sw) {
  const cv = new Cv(CW, CH_, OX, OY); let tip = null;
  const P = Object.assign({}, base, o);
  if (sw) {
    const d = sw.d || dirA(sw.a), G = sw.G;
    if (!P.nH) P.nH = G;
    if (!P.limp && !P.fH && sw.two !== false) { P.fH = V.sub(G, V.mul(d, 2.7)); P.farFront = true; }
    const prev = P.mid, pre = P.preArm;
    const drawS = (cv) => { if (sw.smear) smear(cv, sw.smear); tip = sword(cv, G, d).tip; };
    if (sw.layer === 'back') P.back = (cv, J) => { drawS(cv); };
    else P.mid = (cv, J) => { if (prev) prev(cv, J); drawS(cv); };
  }
  if (o.pre) o.pre(cv);
  const J = human(cv, ULAN, P);
  if (P.limp) limpMark(cv, J);
  if (o.post) o.post(cv, J);
  return { g: shade(cv), tip: tip ? [tip[0], tip[1]] : null, ear: earOf(J), knee: J.nL && J.nL.kn };
}

// the cut where the arm went numb (B6): a thread band across the upper arm, the arm below it ash-grey and dead
function limpMark(cv, J) {
  const s = J.limp.s2, e = J.limp.e2, m = V.add(s, V.mul(V.sub(e, s), 0.35)), d = V.nrm(V.sub(e, s)), n = [-d[1], d[0]];
  cv.line(V.add(m, V.mul(n, -2.0)), V.add(m, V.mul(n, 2.0)), 'thread', 1, { noOutline: 1, noLine: 1 });
  cv.line(V.add(V.add(m, V.mul(d, 1)), V.mul(n, -1.6)), V.add(V.add(m, V.mul(d, 1)), V.mul(n, 1.6)), 'thread', 0, { noOutline: 1, noLine: 1 });
}
// 왼쪽 귀 자리(머리 가운데에서 조금 뒤 · 아래): 귀 · 다리를 잃은 표시를 화면이 겹쳐 그릴 자리
function earOf(J) { return V.add(J.Hc, [-1.8, 0.6]); }

// crescent smear around pivot c from angle a0 to a1 (screen angles, rad), radii r0..r1, clipped above ground
function smear(cv, s) {
  const { c, a0, a1, r0, r1 } = s; const n = Math.abs(a1 - a0);
  for (let y = -90; y < 0; y++) for (let x = -60; x < 70; x++) {
    const dx = x + 0.5 - c[0], dy = y + 0.5 - c[1], r = Math.hypot(dx, dy); let a = Math.atan2(dy, dx);
    // fraction along the sweep (0 old -> 1 newest)
    let f = null;
    for (const k of [-2, -1, 0, 1, 2]) { const aa = a + k * Math.PI * 2; const t = (aa - a0) / (a1 - a0); if (t >= 0 && t <= 1) { f = t; break; } }
    if (f == null) continue;
    const ri = r1 - (s.th0 || 2) - (s.th1 || 14) * Math.pow(f, 1.3);
    if (r > r1 || r < ri) continue;
    const edge = r1 - r < 1.6;
    const st = f > 0.72 ? 4 : f > 0.42 ? 3 : f > 0.18 ? 2 : 1;
    const P = cv.part({ mat: s.mat || 'steel', step: Math.min(4, st + (edge ? 1 : 0)) - (s.dim || 0), noOutline: 1, noLine: 1, noSeam: 1 });
    cv.put(x + cv.ox, y + cv.oy, { P, n: [0, 0, 1] });
  }
}

function build() {
  const S = {}; const tips = {};
  const mk = (name, frames, fps, extra) => { frames = frames.map(f => { const r = dropT(f.g), sh = q => q ? [q[0], q[1] + r.sh] : null; return { g: r.g, tip: sh(f.tip), ear: sh(f.ear), knee: sh(f.knee) }; }); const c = crop(frames.map(f => f.g), OX, OY, 0, 0); S[name] = Object.assign({ w: c.w, h: c.h, ax: c.ax, ay: c.ay, f: c.f, fps }, extra || {}); for (const k of ['tip', 'ear', 'knee']) { const t = frames.map(f => f[k] ? [Math.round(f[k][0] + OX - c.dx - (k === 'tip' ? 0 : 0.5)), Math.round(f[k][1] + OY - c.dy - (k === 'tip' ? 0 : 0.5))] : null); if (t.some(Boolean)) S[name][k] = t; } };
  const G0 = [6.2, -19.6], A0 = 0.98;
  // idle: breath = torso 1px shorter, grip 1px lower, hem settles
  mk('ulan_idle', [frame({}, { G: G0, a: A0 }), frame({ tl: 11.2, hemY: 0.6, blink: 0 }, { G: [6.2, -18.6], a: A0 })], 3);
  // talk: tip planted, chin up, mouth open
  mk('ulan_talk', [frame({ tilt: -0.18, mouth: 'open', lean: 0.02 }, { G: [5.8, -19.4], a: 0.8 })], 1);
  // walk: contact / passing / contact / passing, sword carried low, cloak lags
  const WK = [
    { hip: [0, -16.4], nF: [5.6, -1.6], nFa: -0.35, fF: [-5.4, -2.1], fFa: 0.45, lean: 0.12, sway: 0.6 },
    { hip: [0, -17.4], nF: [0.6, -1.6], fF: [-1.4, -5.0], fFa: 0.2, lean: 0.1, sway: -0.6 },
    { hip: [0, -16.4], fF: [5.6, -1.6], fFa: -0.35, nF: [-5.4, -2.1], nFa: 0.45, lean: 0.12, sway: 0.4 },
    { hip: [0, -17.4], fF: [0.6, -1.6], nF: [-1.4, -5.0], nFa: 0.2, lean: 0.1, sway: -0.9 },
  ];
  mk('ulan_walk', WK.map(w => frame(w, { G: [6.4, w.hip[1] - 2.4], a: 1.0 })), 8);
  // one-armed idle / walk: far arm limp, sword in the near hand, tip dragging low
  mk('ulan_idle1', [frame({ limp: 1, limpA: 0.16 }, { G: [5.6, -19.4], a: 0.86 }), frame({ limp: 1, limpA: 0.12, tl: 11.2, hemY: 0.6 }, { G: [5.6, -18.4], a: 0.84 })], 3);
  const LA = [0.42, 0.18, -0.12, 0.1];
  mk('ulan_walk1', WK.map((w, i) => frame(Object.assign({ limp: 1, limpA: LA[i], limpB: LA[i] * 0.6 }, w), { G: [5.8, w.hip[1] - 2.2], a: 0.88 })), 8);
  // 오른다리가 말을 듣지 않는 몸(단절 · 붕대 없음): 먼 다리(오른다리)는 무릎이 펴진 채 뒤에 끌리고 발끝이 바닥을 긁는다 · 무게는 왼다리에 · 몸은 조금 더 숙인다.
  // <열쇠>_nl = _nel(귀는 몸에 보이지 않는다) · pose:1 = 화면이 이 몸짓 판을 쓴다
  const DW = [ // 걷기: 왼다리만 내딛고 오른다리는 끌려 따라온다
    { hip: [0, -16.0], nF: [5.6, -1.6], nFa: -0.35, fF: [-6.0, -0.8], fFa: 1.0, lean: 0.18, sway: 0.6 },
    { hip: [0.6, -16.6], nF: [2.4, -1.6], fF: [-4.6, -0.8], fFa: 1.0, lean: 0.16, sway: -0.4 },
    { hip: [1.2, -16.4], nF: [-0.6, -1.6], fF: [-2.6, -1.0], fFa: 0.9, lean: 0.2, sway: 0.2 },
    { hip: [0.6, -16.2], nF: [1.6, -3.8], nFa: -0.2, fF: [-4.0, -0.8], fFa: 1.0, lean: 0.22, sway: -0.8 },
  ];
  const IDL = { hip: [0.4, -16.2], fF: [-5.4, -0.8], fFa: 1.0, lean: 0.14 };
  for (const sfx of ['_nl', '_nel']) {
    mk('ulan_idle' + sfx, [frame(Object.assign({}, IDL), { G: G0, a: A0 }), frame(Object.assign({ tl: 11.2, hemY: 0.6, blink: 0 }, IDL), { G: [6.2, -18.6], a: A0 })], 3, { pose: 1 });
    mk('ulan_walk' + sfx, DW.map(w => frame(w, { G: [6.4, w.hip[1] - 2.4], a: 1.0 })), 8, { pose: 1 });
    mk('ulan_idle1' + sfx, [frame(Object.assign({ limp: 1, limpA: 0.16 }, IDL), { G: [5.6, -19.4], a: 0.86 }), frame(Object.assign({ limp: 1, limpA: 0.12, tl: 11.2, hemY: 0.6 }, IDL), { G: [5.6, -18.4], a: 0.84 })], 3, { pose: 1 });
    mk('ulan_walk1' + sfx, DW.map((w, i) => frame(Object.assign({ limp: 1, limpA: LA[i], limpB: LA[i] * 0.6 }, w), { G: [5.8, w.hip[1] - 2.2], a: 0.88 })), 8, { pose: 1 });
  }
  // two-handed attack: windup overhead -> smear -> follow-through
  const wd = V.nrm([-0.55, -0.83]), sd = V.nrm([0.98, -0.18]), fd = V.nrm([0.78, 0.62]);
  const piv = [4, -28];
  mk('ulan_atk', [
    frame({ hip: [-1.2, -16.2], lean: -0.16, tilt: 0.1, nF: [5.2, -1.6], nFa: -0.1, fF: [-5.6, -1.6], mouth: 'grit', nPref: 'fwd', fPref: 'fwd' }, { G: [-0.4, -35.2], d: wd }),
    frame({ hip: [3.2, -15.2], lean: 0.3, nF: [10.4, -1.6], fF: [-6.4, -1.6], fFa: 0.4, mouth: 'open', sway: -1.6, nPref: 'up', fPref: 'up' }, { G: [13.2, -27.0], d: sd, smear: { c: piv, a0: Math.atan2(wd[1], wd[0]), a1: Math.atan2(sd[1], sd[0]) - 0.05, r0: 8, r1: 34.5 } }),
    frame({ hip: [4.4, -13.6], lean: 0.46, tilt: 0.1, nF: [11.4, -1.6], fF: [-7.2, -1.6], fFa: 0.5, mouth: 'grit', sway: -2.2 }, { G: [12.4, -19.4], d: fd, smear: { c: [5, -24], a0: Math.atan2(fd[1], fd[0]) - 0.42, a1: Math.atan2(fd[1], fd[0]) - 0.1, r0: 20, r1: 30.5, th0: 1.2, th1: 1.6, dim: 2 } }),
  ], 12);
  // one-handed: a low backhand heave -> sweeping smear -> blade up-front ; far arm flops
  const bd = V.nrm([-0.95, 0.32]), hd = V.nrm([0.96, -0.12]), ud = V.nrm([0.8, -0.6]);
  mk('ulan_atk1', [
    frame({ hip: [-1.2, -16.6], lean: -0.04, nF: [4.6, -1.6], fF: [-5.0, -1.6], limp: 1, limpA: -0.2, limpB: -0.1, mouth: 'grit', nPref: 'down' }, { G: [-6.2, -21.2], d: bd, two: false, layer: 'back' }),
    frame({ hip: [3.0, -15.8], lean: 0.24, nF: [10.0, -1.6], fF: [-6.0, -1.6], fFa: 0.4, limp: 1, limpA: 0.55, limpB: 0.3, mouth: 'open', sway: -1.4 }, { G: [12.4, -24.4], d: hd, two: false, smear: { c: [4, -25], a0: 2.0, a1: Math.atan2(hd[1], hd[0]) + 0.05, r0: 8, r1: 31, th1: 11 } }),
    frame({ hip: [3.6, -15.6], lean: 0.18, nF: [10.0, -1.6], fF: [-6.4, -1.6], fFa: 0.4, limp: 1, limpA: 0.3, limpB: 0.5, mouth: 'grit', sway: -2.2 }, { G: [11.4, -28.2], d: ud, two: false, smear: { c: [3, -27], a0: Math.atan2(ud[1], ud[0]) + 0.42, a1: Math.atan2(ud[1], ud[0]) + 0.1, r0: 22, r1: 33, th0: 1.2, th1: 1.6, dim: 2 } }),
  ], 10);
  mk('ulan_roll', rollFrames(), 12);
  mk('ulan_hit', [frame({ hip: [-1.6, -17.2], lean: -0.32, tilt: -0.3, nF: [2.6, -1.6], fF: [-6.4, -1.6], mouth: 'open', sway: 1.6, nPref: 'down' }, { G: [3.4, -22.4], a: 1.4 })], 1);
  mk('ulan_down', [downFrame()], 1);
  return S;
}

function rollFrames() {
  const out = [];
  const T = [
    { th: 0.15, tuck: 0.5 }, { th: 1.95, tuck: 1 }, { th: 3.6, tuck: 1 }, { th: 5.55, tuck: 0.55 },
  ];
  for (const t of T) {
    const k = t.tuck;
    const P = {
      hip: [0, -8], lean: 0.9 + k * 0.7, tilt: 0.5 + 0.5 * k,
      nF: [5.2 - k * 1.5, -4.0 - k * 5.5], nFa: -0.6 * k, fF: [3.0 - k * 1.5, -3.0 - k * 6.5], fFa: -0.3,
      nPref: 'down', sway: -2.5, hemY: -3 * k, tl: 11 - 2 * k,
    };
    const Sp = V.add(P.hip, V.mul(up(P.lean), P.tl));
    const C = V.lerp(P.hip, Sp, 0.45);
    const ang = t.th;
    const g = V.add(P.hip, V.add(V.mul(up(P.lean), 6.0), [2.6, 2.2]));
    const d = V.nrm([-Math.sin(P.lean) - 0.2, Math.cos(P.lean)]);
    const cv = new Cv(CW, CH_, OX, OY);
    cv.xf = p => V.sub(V.rot(p, C, ang), [C[0], 0]); cv.xa = ang;
    P.nH = g; P.fH = V.sub(g, V.mul(d, 2.7)); P.farFront = true;
    P.mid = (cv) => { sword(cv, g, d); };
    human(cv, ULAN, P);
    out.push({ g: shade(cv), tip: null });
  }
  // keep every frame's lowest pixel on the ground: shift rows down
  return out.map(f => ({ g: drop(f.g), tip: null }));
}
function dropT(g) { let last = -1; g.forEach((r, y) => { if (/[^.]/.test(r)) last = y; }); return { g: drop(g), sh: (OY - 1) - last }; }
function drop(g) { // move content so the lowest non-empty row is the ground row (OY-1)
  let last = -1; g.forEach((r, y) => { if (/[^.]/.test(r)) last = y; });
  const sh = (OY - 1) - last; if (sh === 0) return g;
  const blank = '.'.repeat(g[0].length); const out = g.map(() => blank);
  g.forEach((r, y) => { const yy = y + sh; if (yy >= 0 && yy < g.length) out[yy] = r; });
  return out;
}

function downFrame() {
  const cv = new Cv(CW, CH_, OX, OY);
  // the sword lies on the ground in front
  sword(cv, [10, -1.4], [1, 0.0]);
  const a = -1.48;
  cv.xf = p => V.add(V.rot(p, [0, 0], a), [14, -4.4]); cv.xa = a;
  human(cv, ULAN, { hip: [0, -17], lean: -0.05, tilt: -0.25, nF: [2.5, -1.6], nFa: 0.2, fF: [-1.5, -3.5], fFa: 0.5, nH: [7, -22], fH: [-4, -24], fPref: 'back', sway: 2, blink: 1 });
  return { g: drop(shade(cv)), tip: null };
}

module.exports = { build, ULAN, limpMark, earOf };
