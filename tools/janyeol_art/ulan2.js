'use strict';
// Ulan, the whole move set: sheathed (서장 · 1장), the scabbard fight (2장), his own sword and its break (3장),
// the greatsword in every body state (4장 ~ 6장: two arms / one arm / the dead right leg), the flashback (young, a child in his arm).
const { V, Cv, shade } = require('./core');
const { human, sword, up } = require('./rig');
const { pack, newCv } = require('./chars');
const { ULAN, limpMark, earOf } = require('./ulan');

const dirA = a => [Math.sin(a), Math.cos(a)];
const TAU = Math.PI * 2;

// ---------- weapons ----------
// own sword: a plain arming sword, shorter and narrower than the greatsword
function armSword(cv, G, d, o = {}) {
  const p = V.perp(d), at = s => V.add(G, V.mul(d, s));
  cv.ell(at(-2.6), 1.0, 1.0, 'iron', {});
  cv.cap(at(-2.2), at(1.0), 0.8, 0.8, 'grip', { pat: c => ((Math.round(c.lx + c.ly)) & 1) ? 1 : -1 });
  const L = o.len || 16, w = 1.05, b0 = 1.8;
  const pts = [V.add(at(b0), V.mul(p, w)), V.add(at(b0 + L * 0.84), V.mul(p, w * 0.9)), at(b0 + L), V.add(at(b0 + L * 0.84), V.mul(p, -w * 0.9)), V.add(at(b0), V.mul(p, -w))];
  cv.poly(pts, 'steel', { form: 'ridge', axis: [at(b0), at(b0 + L)], amb: 0.42 });
  cv.cap(V.add(at(1.5), V.mul(p, 2.6)), V.add(at(1.5), V.mul(p, -2.6)), 0.75, 0.75, 'iron', {});
  return { tip: at(b0 + L), base: at(b0) };
}
// the stump: grip and a finger of blade, the cut mirror-smooth (a bright straight edge)
function stumpSword(cv, G, d) {
  const p = V.perp(d), at = s => V.add(G, V.mul(d, s));
  cv.ell(at(-2.6), 1.0, 1.0, 'iron', {});
  cv.cap(at(-2.2), at(1.0), 0.8, 0.8, 'grip', { pat: c => ((Math.round(c.lx + c.ly)) & 1) ? 1 : -1 });
  const L = 4.2, w = 1.05, b0 = 1.8, e = b0 + L;
  cv.poly([V.add(at(b0), V.mul(p, w)), V.add(at(e + 0.7), V.mul(p, w)), V.add(at(e - 0.7), V.mul(p, -w)), V.add(at(b0), V.mul(p, -w))], 'steel', { form: 'ridge', axis: [at(b0), at(e)], amb: 0.42 });
  cv.cap(V.add(at(1.5), V.mul(p, 2.6)), V.add(at(1.5), V.mul(p, -2.6)), 0.75, 0.75, 'iron', {});
  cv.line(V.add(at(e + 0.7), V.mul(p, w)), V.add(at(e - 0.7), V.mul(p, -w)), 'steel', 4, { noOutline: 1 });
  return { tip: at(e) };
}
// the sword still in its scabbard, held by the hilt (2장: 검을 뽑지 않고)
function sheathWpn(cv, G, d) {
  const p = V.perp(d), at = s => V.add(G, V.mul(d, s));
  cv.ell(at(-2.6), 1.0, 1.0, 'iron', {});
  cv.cap(at(-2.2), at(1.0), 0.8, 0.8, 'grip', { pat: c => ((Math.round(c.lx + c.ly)) & 1) ? 1 : -1 });
  cv.cap(V.add(at(1.5), V.mul(p, 2.6)), V.add(at(1.5), V.mul(p, -2.6)), 0.75, 0.75, 'iron', {});
  cv.cap(at(2.4), at(18.6), 1.45, 1.25, 'leath', { pat: c => (Math.abs(c.u - 0.35) < 0.03 || Math.abs(c.u - 0.7) < 0.03 ? -1 : 0) });
  cv.cap(at(2.2), at(3.6), 1.6, 1.6, 'iron', { lift: 1 });
  cv.cap(at(17.4), at(19.4), 1.35, 1.0, 'iron', {});
  return { tip: at(19.4) };
}
// the scabbard worn at the hip (empty = the sword is out)
function hipSheath(cv, J, o, empty) {
  const l = o.lean || 0, r = v => V.rot(v, [0, 0], l);
  const m = V.add(J.H, r([0.6, -0.6])), d = V.nrm(V.rot([-0.9, 0.44], [0, 0], -(o.shA || 0)));
  cv.cap(m, V.add(m, V.mul(d, 14)), 1.2, 1.0, 'leath', { pat: c => (Math.abs(c.u - 0.4) < 0.03 ? -1 : 0) });
  cv.cap(V.add(m, V.mul(d, 12.8)), V.add(m, V.mul(d, 14.6)), 1.1, 0.85, 'iron', {});
  cv.cap(V.sub(m, V.mul(d, 0.6)), V.add(m, V.mul(d, 0.8)), 1.5, 1.5, 'iron', { lift: 1 });
  if (!empty) {
    const q = V.mul(d, -1), pp = V.perp(q), at = s => V.add(m, V.mul(q, s));
    cv.cap(V.add(at(1.3), V.mul(pp, 2.4)), V.add(at(1.3), V.mul(pp, -2.4)), 0.7, 0.7, 'iron', {});
    cv.cap(at(1.8), at(5.0), 0.8, 0.8, 'grip', { pat: c => ((Math.round(c.lx + c.ly)) & 1) ? 1 : -1 });
    cv.ell(at(5.6), 1.0, 1.0, 'iron', {});
    return at(3.4);
  }
  return m;
}

const WPN = {
  gs: (cv, G, d) => sword(cv, G, d),
  sw: armSword, bk: stumpSword, sc: sheathWpn,
};

// ---------- style variants ----------
const YOUNG = Object.assign({}, ULAN, {
  face(cv, hp, o) {
    const ex = 2.1;
    if (o.blink) cv.dot(hp(ex, 0.0), 'skin', 1); else { cv.dot(hp(ex, -0.4), 'black', 0); cv.dot(hp(ex, 0.6), 'black', 0); }
    cv.dot(hp(ex - 0.2, -1.4), 'hairU', 1); cv.dot(hp(ex + 0.8, -1.4), 'hairU', 1);
    cv.dot(hp(4.2, 0.7), 'skin', 2);
    if (o.mouth === 'open') { cv.dot(hp(3.0, 2.5), 'black', 0); cv.dot(hp(3.0, 3.3), 'black', 0); } else cv.dot(hp(3.0, 2.6), 'skin', 1);
  },
  hair: 'messy',
});

// ---------- the frame ----------
// o: human() pose + { wpn:{k,G,d|a,two,layer,smear}, sheath:1|'empty', dead:1 (right leg gone, drags), carry: child in the near arm, post }
function fr(o) {
  const cv = newCv(); const pts = {};
  const P = Object.assign({ hip: [0, -17], lean: 0.08, nF: [3.6, -1.6], fF: [-4.2, -1.6] }, o);
  const S = o.young ? YOUNG : ULAN;
  const w = o.wpn;
  // 절대 자리로 적은 쥔 곳(G)도 몸과 같이 늘린다(rig의 scalePose와 같은 기준점)
  const sAt = g => { if (!g || !S.poseK || S.poseK === 1) return g; const f = [P.nF, P.fF].filter(Boolean), px = f.length ? f.reduce((a, p) => a + p[0], 0) / f.length : 0; return [px + (g[0] - px) * S.poseK, g[1] * S.poseK]; };
  if (w) {
    const d = w.d || dirA(w.a), G = sAt(w.G);
    if (!P.nH) P.nH = w.G; // 손은 human이 늘린다
    if (!P.limp && !P.fH && w.two !== false && w.k === 'gs') { P.fH = V.sub(w.G, V.mul(d, 2.7 / (S.poseK || 1))); P.farFront = true; }
    const draw = cv => { if (w.smear) smear(cv, w.smear); const r = WPN[w.k](cv, G, d); pts.tip = r.tip; pts.hilt = G; };
    const prev = P.mid;
    if (w.layer === 'back') { const pb = P.back; P.back = (cv, J) => { if (pb) pb(cv, J); draw(cv); }; }
    else if (w.layer === 'front') { const pf = P.front; P.front = (cv, J) => { if (pf) pf(cv, J); draw(cv); }; }
    else P.mid = (cv, J) => { if (prev) prev(cv, J); draw(cv); };
  }
  if (o.sheath) { const prev = P.mid; P.mid = (cv, J) => { const h = hipSheath(cv, J, P, o.sheath === 'empty'); if (o.sheath !== 'empty') pts.grip = h; if (prev) prev(cv, J); }; }
  if (o.carry) { const pf = P.preArm; P.preArm = (cv, J) => { if (pf) pf(cv, J); child(cv, o.carry); }; }
  const J = human(cv, S, P);
  if (P.limp) limpMark(cv, J);
  if (o.post) o.post(cv, J, pts);
  pts.head = J.Hc; pts.ear = earOf(J); if (J.nL) pts.knee = J.nL.kn; if (J.nA) pts.hand = J.nA.wr;
  return { g: shade(cv), pts };
}
// a child (the girl, three or so) held on the near forearm, her head on his shoulder; c = [x,y] her seat
function child(cv, c) {
  const cx = c[0], cy = c[1];
  cv.cap([cx - 1.6, cy], [cx + 1.8, cy + 0.6], 1.4, 1.2, 'pants', {}); // legs over the arm
  cv.ell([cx + 0.2, cy - 3.8], 3.0, 3.8, 'apron', { amb: 0.45 });
  const h = cv.ell([cx + 0.6, cy - 9.4], 3.0, 3.0, 'skin', { amb: 0.7 });
  cv.paint(q => q.P === h && (q.ly < -0.4 || q.lx < -0.6) ? { mat: 'hairI', adj: 0 } : null);
  cv.dot([cx + 2.4, cy - 9.6], 'black', 0); cv.dot([cx + 2.2, cy - 7.8], 'skin', 1);
  cv.cap([cx + 1.4, cy - 4.4], [cx + 2.6, cy - 6.0], 0.9, 0.8, 'skin', {}); // her hand clutching
}

// crescent smear (same as ulan.js)
function smear(cv, s) {
  const { c, a0, a1, r1 } = s;
  for (let y = -90; y < 0; y++) for (let x = -60; x < 70; x++) {
    const dx = x + 0.5 - c[0], dy = y + 0.5 - c[1], r = Math.hypot(dx, dy); const a = Math.atan2(dy, dx);
    let f = null; for (const k of [-2, -1, 0, 1, 2]) { const t = (a + k * TAU - a0) / (a1 - a0); if (t >= 0 && t <= 1) { f = t; break; } }
    if (f == null) continue;
    const ri = r1 - (s.th0 || 2) - (s.th1 || 14) * Math.pow(f, 1.3);
    if (r > r1 || r < ri) continue;
    const edge = r1 - r < 1.6, st = f > 0.72 ? 4 : f > 0.42 ? 3 : f > 0.18 ? 2 : 1;
    const P = cv.part({ mat: s.mat || 'steel', step: Math.max(0, Math.min(4, st + (edge ? 1 : 0)) - (s.dim || 0)), noOutline: 1, noLine: 1, noSeam: 1 });
    cv.put(x + cv.ox, y + cv.oy, { P, n: [0, 0, 1] });
  }
}

// ---------- gaits ----------
function walk(i, n, o = {}) {
  const p = i / n, c = Math.cos(TAU * p), s = Math.sin(TAU * p), A = o.stride || 5.6, lift = o.lift || 3.4;
  const foot = (cc, ss) => [A * cc, -1.6 - Math.max(0, ss) * lift];
  return { hip: [0, -16.9 + 0.5 * Math.cos(2 * TAU * p) - (o.hipY || 0)], nF: foot(c, s), nFa: -0.4 * c, fF: foot(-c, -s), fFa: 0.4 * c, sway: 0.6 * Math.sin(TAU * p + 1), ph: p, c, s };
}
function run(i, n, o = {}) {
  const p = i / n, c = Math.cos(TAU * p), s = Math.sin(TAU * p), A = o.stride || 8.2, lift = o.lift || 6.5;
  const foot = (cc, ss) => [A * cc + 1, -1.6 - Math.max(0, ss) * lift - Math.max(0, cc) * 0.8];
  return { hip: [1.2, -16.2 + 0.8 * Math.cos(2 * TAU * p + Math.PI)], lean: 0.3, nF: foot(c, s), nFa: -0.5 * c + 0.2, fF: foot(-c, -s), fFa: 0.5 * c + 0.2, sway: -2.2 + 0.8 * s, ph: p, c, s };
}
// free arms swinging opposite to the legs (relative to the shoulder, after lean)
function arms(g, amp, bent) {
  const sh = V.add(g.hip, V.mul(up(g.lean || 0.08), 12)), c = g.c;
  if (bent) return { nH: V.add(sh, [-5 * c + 2.6, 8.2 - Math.abs(c) * 1.4]), fH: V.add(sh, [5 * c + 1.4, 8.2 - Math.abs(c) * 1.4]), nPref: 'down', fPref: 'down' };
  return { nH: V.add(sh, [-amp * c + 1.2, 11.2 - Math.abs(c) * 0.6]), fH: V.add(sh, [amp * c - 0.2, 11.2 - Math.abs(c) * 0.6]) };
}
const M = (...a) => Object.assign({}, ...a);

function build() {
  const S = {};
  const put = (name, frames, fps, extra) => { S[name] = Object.assign(pack(frames, fps), extra || {}); };
  // ===================== sheathed (서장 · 1장 · 2장 walking) =====================
  put('ulan_s_idle', [fr({ sheath: 1, nH: [2.6, -18.4], fH: [-1.6, -18.0] }), fr({ sheath: 1, tl: 11.2, hemY: 0.6, nH: [2.6, -17.6], fH: [-1.6, -17.2], blink: 1 })], 3);
  put('ulan_s_talk', [fr({ sheath: 1, nH: [2.6, -18.4], fH: [-1.6, -18.0], mouth: 'open', tilt: -0.1 }), fr({ sheath: 1, nH: [2.6, -18.4], fH: [-1.6, -18.0], tilt: -0.04 })], 4);
  put('ulan_s_walk', [0, 1, 2, 3].map(i => { const g = walk(i, 4); return fr(M({ sheath: 1, lean: 0.1 }, g, arms(g, 3.4))); }), 8);
  put('ulan_s_run', [0, 1, 2, 3, 4, 5].map(i => { const g = run(i, 6); return fr(M({ sheath: 1, shA: 0.25 }, g, arms(g, 0, 1))); }), 12);
  // the hand goes to the scabbard (서장: 손이 먼저 허리의 검집을 잡았다)
  put('ulan_s_grip', [fr({ sheath: 1, nH: [2.4, -17.6], fH: [-1.6, -18.0] }), fr({ sheath: 1, lean: 0.02, tilt: -0.08, nH: [-0.6, -18.2], nPref: 'down', fH: [-1.6, -18.0] })], 6);
  // crouched by the hearth, the palm held over the coals (two frames: the hand lowers)
  put('ulan_palm', [
    fr({ sheath: 1, hip: [-1, -10.6], lean: 0.42, tilt: 0.2, nF: [4.6, -1.6], fF: [-4.6, -1.6], fFa: 0.9, nH: [12.0, -13.6], fH: [3.0, -11.6], nPref: 'down' }),
    fr({ sheath: 1, hip: [-1, -10.4], lean: 0.46, tilt: 0.26, nF: [4.6, -1.6], fF: [-4.6, -1.6], fFa: 0.9, nH: [12.4, -11.6], fH: [3.0, -11.4], nPref: 'down' }),
  ], 2);
  // the fingertip touches the blade on the bench, and comes back
  put('ulan_touch', [
    fr({ sheath: 1, lean: 0.2, tilt: 0.16, nH: [10.6, -21.0], nPref: 'down', fH: [-1.2, -18.0] }),
    fr({ sheath: 1, lean: 0.1, tilt: 0.06, nH: [6.0, -24.0], nPref: 'down', fH: [-1.2, -18.0] }),
  ], 3);
  // ===================== scabbard fight (2장) =====================
  const cI = (o, G, a) => fr(M({ wpn: { k: 'sc', G, a, two: false } }, o));
  put('ulan_c_idle', [
    cI({ hip: [0, -16.4], lean: 0.12, nF: [5.2, -1.6], fF: [-4.8, -1.6], fH: [5.4, -23.6], fPref: 'down' }, [6.4, -19.6], 2.0),
    cI({ hip: [0, -16.0], lean: 0.12, tl: 11.6, nF: [5.2, -1.6], fF: [-4.8, -1.6], fH: [5.4, -23.0], fPref: 'down' }, [6.4, -19.0], 2.0),
  ], 3);
  // 손잡이에 손만 얹는다(2장 · 공격을 누르고 있을 때): 검집째 허리 앞에 비껴 들고 — 0장 오른손이 손잡이를 덮는다 · 1장 손을 뗀다. 칼날은 한 점도 나오지 않는다
  { const d = V.nrm([-0.74, 0.62]), G = [7.2, -20.4], wp = { wpn: { k: 'sc', G, d, two: false } };
    put('ulan_c_hilt', [
      fr(M(wp, { hip: [0, -16.4], lean: 0.12, nF: [5.2, -1.6], fF: [-4.8, -1.6], fH: V.add(G, V.mul(d, 4.6)), fPref: 'down', nH: V.sub(G, V.mul(d, 0.9)), nPref: 'down', nFist: true, mouth: 'grit' })),
      fr(M(wp, { hip: [0, -16.2], lean: 0.08, nF: [5.2, -1.6], fF: [-4.8, -1.6], fH: V.add(G, V.mul(d, 4.6)), fPref: 'down', nH: [6.4, -12.6], nPref: 'down' })),
    ], 2); }
  put('ulan_c_walk', [0, 1, 2, 3].map(i => { const g = walk(i, 4, { stride: 4.6 }); return cI(M(g, { lean: 0.14, fH: [4.8 - g.c, -22.8], fPref: 'down' }), [6.2, g.hip[1] - 2.4], 2.0); }), 8);
  // 흘리기: the scabbard up across the body, the spear slides off it to the back, the counter step
  put('ulan_c_parry', [
    cI({ hip: [-0.6, -16.4], lean: 0.02, nF: [4.6, -1.6], fF: [-5.0, -1.6], fH: [2.4, -26.0], nPref: 'down' }, [3.0, -24.6], 2.55),
    cI({ hip: [0.6, -16.0], lean: -0.06, tilt: -0.1, nF: [5.0, -1.6], fF: [-5.6, -1.6], fH: [4.6, -21.6], nPref: 'up' }, [1.6, -30.6], 3.6),
    cI({ hip: [1.8, -16.0], lean: 0.18, nF: [7.4, -1.6], fF: [-4.8, -1.6], fH: [5.4, -23.4], fPref: 'down' }, [6.6, -21.0], 2.1),
  ], 10);
  // 잡아당기기: the free hand shoots out to the shaft, then hauls it back past the hip
  put('ulan_c_pull', [
    cI({ hip: [1.2, -16.0], lean: 0.24, nF: [7.4, -1.6], fF: [-4.6, -1.6], fH: [12.6, -24.2], fFist: true }, [3.4, -21.0], 2.4),
    cI({ hip: [-1.2, -16.4], lean: -0.12, tilt: -0.08, nF: [5.6, -1.6], fF: [-5.4, -1.6], fFa: 0.3, fH: [-2.6, -21.6], mouth: 'grit' }, [4.4, -21.6], 2.2),
  ], 8);
  // 팔꿈치: step in, the near elbow driven up into the jaw
  put('ulan_c_elbow', [
    cI({ hip: [0, -16.2], lean: 0.1, nF: [5.0, -1.6], fF: [-4.8, -1.6], nH: [2.4, -27.6], nPref: 'down', fH: [4.6, -22.6] }, [2.4, -27.6], 3.4),
    cI({ hip: [3.0, -15.6], lean: 0.3, tilt: 0.06, nF: [9.4, -1.6], fF: [-4.4, -1.6], fFa: 0.4, nH: [4.6, -30.6], nPref: 'up', fH: [6.4, -21.4], mouth: 'grit' }, [4.6, -30.6], 3.6),
  ], 10);
  // 명치 찌르기: the chape pulled back, then driven straight out over a shoulder
  put('ulan_c_thrust', [
    cI({ hip: [-0.8, -16.4], lean: 0.0, nF: [4.6, -1.6], fF: [-5.4, -1.6], nH: [-1.6, -24.0], nPref: 'down', fH: [4.2, -23.6] }, [-1.6, -24.0], 1.58),
    cI({ hip: [3.4, -15.8], lean: 0.26, nF: [10.0, -1.6], fF: [-5.2, -1.6], fFa: 0.4, nH: [11.6, -25.4], nPref: 'down', fH: [3.6, -22.0], mouth: 'grit' }, [11.6, -25.4], 1.62),
    cI({ hip: [2.4, -16.0], lean: 0.18, nF: [8.0, -1.6], fF: [-5.0, -1.6], nH: [8.4, -23.6], fH: [4.6, -22.8] }, [8.4, -23.6], 1.75),
  ], 10);
  // 올려치기: low and back, a rising arc, the scabbard high
  put('ulan_c_upper', [
    cI({ hip: [-0.8, -15.2], lean: 0.24, nF: [5.6, -1.6], fF: [-5.4, -1.6], nH: [-3.2, -14.6], nPref: 'down', fH: [4.4, -22.4] }, [-3.2, -14.6], 0.6),
    cI({ hip: [2.4, -16.4], lean: 0.06, tilt: -0.14, nF: [8.0, -1.6], fF: [-5.0, -1.6], nH: [8.6, -28.6], nPref: 'down', fH: [4.6, -23.0], mouth: 'grit' }, [8.6, -28.6], 3.0),
    cI({ hip: [2.4, -16.8], lean: -0.04, tilt: -0.1, nF: [8.0, -1.6], fF: [-5.0, -1.6], nH: [5.2, -35.6], nPref: 'up', fH: [4.6, -24.0] }, [5.2, -35.6], 3.3),
  ], 10);
  // 겨드랑이에 끼고 돌기: both elbows clamped back, then the turn (the body twists, the far shoulder comes round)
  put('ulan_c_trap', [
    fr({ hip: [0.6, -16.4], lean: 0.06, nF: [5.0, -1.6], fF: [-5.0, -1.6], nH: [-1.6, -20.4], fH: [-2.2, -20.8], nPref: 'back', fPref: 'back', mouth: 'grit',
      post: (cv, J, pts) => { pts.pinN = V.add(J.Sp, [1.2, 3.0]); } }),
    fr({ hip: [0.6, -16.4], lean: -0.2, tilt: -0.1, nF: [4.0, -1.6], fF: [-4.0, -1.6], fFa: 0.5, nH: [-3.6, -22.2], fH: [1.4, -21.6], nPref: 'back', mouth: 'grit', sway: 2.2,
      post: (cv, J, pts) => { pts.pinN = V.add(J.Sp, [1.2, 3.0]); } }),
    fr({ hip: [0.6, -16.2], lean: -0.36, tilt: -0.2, nF: [3.0, -1.6], fF: [-4.6, -1.6], fFa: 0.5, nH: [-5.0, -23.0], fH: [0.6, -23.4], nPref: 'back', sway: 3.4,
      post: (cv, J, pts) => { pts.pinN = V.add(J.Sp, [1.2, 3.0]); } }),
  ], 8);
  put('ulan_c_hit', [cI({ hip: [-1.6, -17.0], lean: -0.32, tilt: -0.3, nF: [2.6, -1.6], fF: [-6.4, -1.6], mouth: 'open', sway: 1.6, fH: [2.4, -21.6] }, [3.2, -21.6], 1.9)], 1);
  put('ulan_c_down', [downC()], 1);
  put('ulan_c_roll', rollC(), 12);
  // ===================== own sword drawn (3장) =====================
  const wI = (o, G, a, k) => fr(M({ sheath: 'empty', wpn: { k: k || 'sw', G, a, two: false } }, o));
  put('ulan_w_idle', [
    wI({ hip: [0, -16.6], lean: 0.1, nF: [5.0, -1.6], fF: [-4.8, -1.6], fH: [3.8, -21.6], fPref: 'down' }, [6.2, -21.0], 1.7),
    wI({ hip: [0, -16.2], lean: 0.1, tl: 11.6, nF: [5.0, -1.6], fF: [-4.8, -1.6], fH: [3.8, -21.0], fPref: 'down' }, [6.2, -20.4], 1.72),
  ], 3);
  put('ulan_w_walk', [0, 1, 2, 3].map(i => { const g = walk(i, 4, { stride: 5 }); return wI(M(g, { lean: 0.12, fH: [3.6 - g.c, -21.0], fPref: 'down' }), [6.2, g.hip[1] - 4.0], 1.72); }), 8);
  // the arrow is met: the sword swung across (a cut) — frame 1 is the moment the blade goes through
  put('ulan_w_block', [
    wI({ hip: [-0.4, -16.4], lean: 0.0, nF: [4.6, -1.6], fF: [-5.0, -1.6], nH: [2.4, -28.4], nPref: 'down', fH: [4.0, -22.6] }, [2.4, -28.4], 2.7),
    wI({ hip: [1.2, -16.2], lean: 0.16, nF: [6.4, -1.6], fF: [-5.0, -1.6], nH: [9.0, -23.0], nPref: 'down', fH: [4.4, -22.6], mouth: 'open' }, [9.0, -23.0], 1.25),
  ], 10);
  // what is left: the stump held up to the eye
  put('ulan_w_broken', [
    wI({ hip: [0, -16.8], lean: 0.02, tilt: 0.12, nF: [4.0, -1.6], fF: [-4.6, -1.6], nH: [6.8, -27.0], nPref: 'down', fH: [-1.2, -18.0] }, [6.8, -27.0], 2.6, 'bk'),
  ], 1);
  // he lays the stump down and holds out his hand (그거, 이리 줘)
  put('ulan_reach', [
    fr({ sheath: 'empty', lean: 0.12, tilt: 0.04, nH: [11.4, -22.4], nPref: 'down', fH: [-1.0, -18.0], mouth: 'open' }),
    fr({ sheath: 'empty', lean: 0.12, tilt: 0.04, nH: [11.0, -22.0], nPref: 'down', fH: [-1.0, -18.0] }),
  ], 3);
  // hiding: crouched low behind the cart, the stump in the hand, breathing
  put('ulan_hide', [
    fr({ sheath: 'empty', hip: [0, -8.4], lean: 0.52, tilt: -0.1, nF: [4.4, -1.6], fF: [-3.8, -1.6], fFa: 0.7, nH: [6.0, -12.6], fH: [4.4, -14.0], farFront: true, nPref: 'down' }),
    fr({ sheath: 'empty', hip: [0, -8.2], lean: 0.48, tilt: -0.14, tl: 11.4, nF: [4.4, -1.6], fF: [-3.8, -1.6], fFa: 0.7, nH: [6.0, -12.4], fH: [4.4, -13.6], farFront: true, nPref: 'down' }),
  ], 2);
  // climbing down a ladder (facing the rungs, hands high, feet low; four steps)
  put('ulan_climb', [0, 1, 2, 3].map(i => {
    const k = i % 2 ? 1 : -1;
    return fr({ sheath: 1, hip: [-1.2, -18.0 + (i % 2) * 0.6], lean: -0.06, tilt: -0.2, nF: [2.6, -1.6 - (k > 0 ? 4 : 0)], nFa: -0.2, fF: [2.2, -1.6 - (k < 0 ? 4 : 0)], nH: [5.6, -32.4 + (k > 0 ? 3.6 : 0)], fH: [5.2, -32.4 + (k < 0 ? 3.6 : 0)], nPref: 'back', fPref: 'back', farFront: true });
  }), 4);
  // ===================== greatsword extras (4장 ~ 6장) =====================
  const gI = (o, G, a, two) => fr(M({ wpn: { k: 'gs', G, a, two, layer: o.layer } }, o));
  put('ulan_run', [0, 1, 2, 3, 4, 5].map(i => { const g = run(i, 6); return gI(M(g, {}), [7.0, g.hip[1] - 2.2], 1.25); }), 12);
  put('ulan_run1', [0, 1, 2, 3, 4, 5].map(i => { const g = run(i, 6); return gI(M(g, { limp: 1, limpA: 0.5 + 0.2 * g.c, limpB: 0.3 }), [6.0, g.hip[1] - 2.0], 1.05, false); }), 12);
  // guard: the blade held flat across (two hands only)
  put('ulan_block', [
    gI({ hip: [-0.6, -16.0], lean: -0.04, nF: [5.0, -1.6], fF: [-5.4, -1.6], nPref: 'down', fPref: 'down' }, [4.6, -26.0], 2.75),
    gI({ hip: [-1.6, -15.6], lean: -0.14, tilt: -0.1, nF: [4.2, -1.6], fF: [-6.2, -1.6], nPref: 'down', fPref: 'down', mouth: 'grit', sway: 1.2 }, [3.6, -25.6], 2.8),
  ], 6);
  // 타올라라: the blade raised before the face, the tip up (heat is drawn along hilt → tip)
  put('ulan_lift', [
    gI({ hip: [0, -17.0], lean: 0.02, tilt: -0.06, nF: [4.6, -1.6], fF: [-4.8, -1.6], mouth: 'grit' }, [4.8, -24.6], 3.08),
    gI({ hip: [0, -17.2], lean: 0.0, tilt: -0.1, nF: [4.6, -1.6], fF: [-4.8, -1.6], mouth: 'grit', tl: 12.2 }, [4.8, -25.6], 3.1),
  ], 4);
  put('ulan_lift1', [
    gI({ hip: [0, -17.0], lean: 0.02, tilt: -0.06, nF: [4.6, -1.6], fF: [-4.8, -1.6], mouth: 'grit', limp: 1, limpA: 0.1 }, [5.0, -24.6], 3.04, false),
    gI({ hip: [0, -17.2], lean: 0.0, tilt: -0.1, nF: [4.6, -1.6], fF: [-4.8, -1.6], mouth: 'grit', limp: 1, limpA: 0.06, tl: 12.2 }, [5.0, -25.4], 3.06, false),
  ], 4);
  // 무의미하다: the tip sinks to the floor by itself, the shoulders drop
  put('ulan_sag', [
    gI({ hip: [0, -16.6], lean: 0.18, tilt: 0.24, nF: [3.4, -1.6], fF: [-3.8, -1.6], blink: 1 }, [5.0, -17.6], 0.62),
    gI({ hip: [0, -16.2], lean: 0.26, tilt: 0.36, nF: [3.4, -1.6], fF: [-3.8, -1.6], blink: 1, tl: 11.4 }, [4.6, -16.4], 0.5),
  ], 2);
  put('ulan_sag1', [
    gI({ hip: [0, -16.6], lean: 0.18, tilt: 0.24, nF: [3.4, -1.6], fF: [-3.8, -1.6], blink: 1, limp: 1, limpA: 0.04 }, [4.6, -17.6], 0.6, false),
    gI({ hip: [0, -16.2], lean: 0.26, tilt: 0.36, nF: [3.4, -1.6], fF: [-3.8, -1.6], blink: 1, limp: 1, limpA: 0.0, tl: 11.4 }, [4.4, -16.4], 0.48, false),
  ], 2);
  // burning a knot: the heated tip held in (a steady press, the arms shake)
  put('ulan_burn', [
    gI({ hip: [2.0, -16.0], lean: 0.2, nF: [8.0, -1.6], fF: [-5.0, -1.6], fFa: 0.4, mouth: 'grit' }, [10.6, -24.0], 1.62),
    gI({ hip: [2.2, -15.8], lean: 0.22, nF: [8.0, -1.6], fF: [-5.0, -1.6], fFa: 0.4, mouth: 'grit', sway: -0.8 }, [10.8, -23.6], 1.6),
  ], 12);
  put('ulan_burn1', [
    gI({ hip: [2.0, -16.0], lean: 0.2, nF: [8.0, -1.6], fF: [-5.0, -1.6], fFa: 0.4, mouth: 'grit', limp: 1, limpA: 0.3 }, [10.6, -24.0], 1.55, false),
    gI({ hip: [2.2, -15.8], lean: 0.22, nF: [8.0, -1.6], fF: [-5.0, -1.6], fFa: 0.4, mouth: 'grit', limp: 1, limpA: 0.34, sway: -0.8 }, [10.8, -23.6], 1.53, false),
  ], 12);
  // Fei's embrace: kneeling on the dead leg, the sword arm wrapped round her, the blade laid at her back
  put('ulan_hug', [
    gI({ hip: [-1.0, -9.6], lean: 0.3, tilt: 0.3, nF: [5.0, -1.6], fF: [-6.0, -1.6], fFa: 1.2, limp: 1, limpA: 0.0, blink: 1 }, [8.4, -19.0], 1.45, false),
    gI({ hip: [-1.0, -9.4], lean: 0.34, tilt: 0.36, nF: [5.0, -1.6], fF: [-6.0, -1.6], fFa: 1.2, limp: 1, limpA: 0.0, blink: 1 }, [8.0, -18.4], 1.5, false),
  ], 2);
  // down on one knee, the sword planted, one arm (after the leg goes)
  put('ulan_kneel1', [
    gI({ hip: [-0.6, -9.8], lean: 0.12, tilt: 0.14, nF: [5.0, -1.6], fF: [-6.4, -1.6], fFa: 1.3, limp: 1, limpA: 0.04, mouth: 'grit' }, [6.4, -16.6], 0.12, false),
    gI({ hip: [-0.6, -10.0], lean: 0.16, tilt: 0.2, nF: [5.0, -1.6], fF: [-6.4, -1.6], fFa: 1.3, limp: 1, limpA: 0.04, tl: 11.6 }, [6.4, -16.2], 0.12, false),
  ], 2);
  put('ulan_kneel', [
    gI({ hip: [-0.6, -9.8], lean: 0.12, tilt: 0.14, nF: [5.0, -1.6], fF: [-6.4, -1.6], fFa: 1.3, mouth: 'grit' }, [6.4, -16.6], 0.12),
    gI({ hip: [-0.6, -10.0], lean: 0.16, tilt: 0.2, nF: [5.0, -1.6], fF: [-6.4, -1.6], fFa: 1.3, tl: 11.6 }, [6.4, -16.2], 0.12),
  ], 2);
  // 6장: crawling on one arm and one leg, the sword dragged in the hand
  put('ulan_crawl', [0, 1, 2, 3].map(i => {
    const k = Math.cos(TAU * i / 4);
    const cv0 = fr0(cv => {
      const a = 1.3;
      cv.xf = p => V.add(V.rot(p, [0, 0], a), [-14, -4.0]); cv.xa = a;
      return { limp: 1, limpA: -1.5, limpB: -0.3, hip: [0, -17], lean: 0.0, tilt: -1.0, nF: [2.0 + k * 2.4, -5.4 + k * 2.6], nFa: -0.8, fF: [-1, -0.6], fFa: 1.2, mouth: 'grit', nPref: 'fwd', wpn: { k: 'gs', G: [5.6 + k * 1.2, -38.6 - k * 2.4], dw: [1, 0.12], two: false, layer: 'back' } };
    });
    return cv0;
  }), 4);
  // the flat of the blade on the chest, kneeling (6장: 대검의 넓은 면을 가슴에)
  put('ulan_chest', [
    gI({ hip: [-0.6, -9.8], lean: 0.02, tilt: -0.04, nF: [5.0, -1.6], fF: [-6.4, -1.6], fFa: 1.3, limp: 1, limpA: 0.0, layer: 'front' }, [4.0, -24.6], 3.14, false),
    gI({ hip: [-0.6, -10.0], lean: 0.0, tilt: -0.12, nF: [5.0, -1.6], fF: [-6.4, -1.6], fFa: 1.3, limp: 1, limpA: 0.0, tl: 12.0, mouth: 'grit' }, [4.0, -25.0], 3.14, false),
  ], 2);
  // burning, still swinging: one arm, the dead leg dragging; three beats of a heave
  put('ulan_heave', [
    gI({ hip: [-1.0, -15.8], lean: -0.04, nF: [4.6, -1.6], fF: [-6.4, -0.8], fFa: 1.0, limp: 1, limpA: -0.2, mouth: 'grit' }, [-5.4, -22.6], -1.0, false),
    gI({ hip: [2.4, -15.4], lean: 0.3, nF: [8.4, -1.6], fF: [-5.8, -0.6], fFa: 1.0, limp: 1, limpA: 0.6, mouth: 'open', sway: -1.8 }, [12.0, -26.0], 1.9, false),
    gI({ hip: [3.0, -15.0], lean: 0.36, nF: [8.8, -1.6], fF: [-6.0, -0.6], fFa: 1.0, limp: 1, limpA: 0.4, mouth: 'grit', sway: -2.2 }, [11.0, -31.0], 2.5, false),
  ], 8);
  // one step at a time on the dead leg, the sword as a crutch (6장: 한 걸음을 나아간다)
  put('ulan_limp', [0, 1, 2, 3].map(i => {
    const st = [[0, 0], [1.2, 0.8], [2.6, 0.2], [1.4, -0.4]][i];
    return gI({ hip: [st[0] * 0.5, -15.8 - st[1] * 0.4], lean: 0.28, tilt: 0.1, nF: [3.6 + st[0], -1.6], fF: [-6.0 + st[0] * 0.4, -0.8], fFa: 1.1, limp: 1, limpA: 0.06, mouth: i % 2 ? 'grit' : null }, [8.6 + st[0] * 0.4, -14.4], 0.24, false);
  }), 4);
  // the sword thrown back to her (two frames: the turn, the release)
  put('ulan_throw', [
    gI({ hip: [0, -9.8], lean: -0.1, tilt: -0.2, nF: [5.0, -1.6], fF: [-6.4, -1.6], fFa: 1.3, limp: 1, limpA: 0.0, mouth: 'grit', layer: 'back' }, [-6.0, -18.6], -1.3, false),
    fr({ hip: [0, -9.8], lean: -0.2, tilt: -0.1, nF: [5.0, -1.6], fF: [-6.4, -1.6], fFa: 1.3, limp: 1, limpA: 0.0, nH: [-10.4, -16.4], nPref: 'down' }),
  ], 6);
  // the rift's edge hugged with the right arm, the body leaning into it (the rift is drawn in front by the screen)
  put('ulan_embrace', [
    fr({ hip: [1.0, -15.6], lean: 0.34, tilt: 0.2, nF: [6.4, -1.6], fF: [-5.6, -0.8], fFa: 1.1, limp: 1, limpA: 0.6, nH: [10.6, -30.6], nPref: 'up', mouth: 'grit' }),
    fr({ hip: [1.6, -15.2], lean: 0.42, tilt: 0.26, nF: [7.0, -1.6], fF: [-5.8, -0.6], fFa: 1.1, limp: 1, limpA: 0.8, nH: [10.8, -28.8], nPref: 'up', mouth: 'open' }),
  ], 3);
  // ===================== the flashback: twenty years younger, a child on the arm, running =====================
  put('ulan_flee_child', [0, 1, 2, 3, 4, 5].map(i => { const g = run(i, 6); return fr(M(g, { young: 1, sheath: 1, carry: [7.2, g.hip[1] - 6.0], nH: [6.6, g.hip[1] - 6.4], fH: [4.4 + 4 * g.c, g.hip[1] - 7.0], nPref: 'down', fPref: 'down' })); }), 12);
  put('ulan_young_idle', [fr({ young: 1, sheath: 1, nH: [2.6, -18.4], fH: [-1.6, -18.0] }), fr({ young: 1, sheath: 1, tl: 11.2, nH: [2.6, -17.6], fH: [-1.6, -17.2], blink: 1 })], 3);
  return S;
}
// a frame drawn under a canvas transform: f(cv) sets cv.xf and returns the pose
function fr0(f) {
  const cv = newCv(); const pts = {};
  const P = Object.assign({ hip: [0, -17], lean: 0.08 }, f(cv));
  const w = P.wpn; if (w) { const k0 = ULAN.poseK || 1, f0 = [P.nF, P.fF].filter(Boolean), px0 = f0.length ? f0.reduce((a, p) => a + p[0], 0) / f0.length : 0, G = [px0 + (w.G[0] - px0) * k0, w.G[1] * k0]; if (!P.nH) P.nH = w.G; P.back = cv => { const xf = cv.xf, xa = cv.xa, Gw = xf(G); cv.xf = null; cv.xa = 0; const d = V.nrm(w.dw || [1, 0.12]); const r = sword(cv, Gw, d); pts.tip = r.tip; pts.hilt = Gw; cv.xf = xf; cv.xa = xa; }; }
  human(cv, ULAN, P);
  // drop to the ground
  const g = shade(cv);
  return { g, pts };
}
function downC() {
  const cv = newCv(); const a = -1.48;
  cv.xf = p => V.add(V.rot(p, [0, 0], a), [14, -4.4]); cv.xa = a;
  human(cv, ULAN, { hip: [0, -17], lean: -0.05, tilt: -0.25, nF: [2.5, -1.6], nFa: 0.2, fF: [-1.5, -3.5], fFa: 0.5, nH: [7, -22], fH: [-4, -24], fPref: 'back', sway: 2, blink: 1 });
  cv.xf = null; cv.xa = 0; sheathWpn(cv, [-6, -1.6], [-1, 0.02]);
  return { g: shade(cv) };
}
function rollC() {
  const out = [];
  for (const t of [{ th: 0.15, k: 0.5 }, { th: 1.95, k: 1 }, { th: 3.6, k: 1 }, { th: 5.55, k: 0.55 }]) {
    const k = t.k, cv = newCv();
    const P = { hip: [0, -8], lean: 0.9 + k * 0.7, tilt: 0.5 + 0.5 * k, nF: [5.2 - k * 1.5, -4.0 - k * 5.5], nFa: -0.6 * k, fF: [3.0 - k * 1.5, -3.0 - k * 6.5], fFa: -0.3, nPref: 'down', sway: -2.5, hemY: -3 * k, tl: 11 - 2 * k };
    const Sp = V.add(P.hip, V.mul(up(P.lean), P.tl)); const C = V.lerp(P.hip, Sp, 0.45);
    cv.xf = p => V.sub(V.rot(p, C, t.th), [C[0], 0]); cv.xa = t.th;
    const g = V.add(P.hip, V.add(V.mul(up(P.lean), 6.0), [2.6, 2.2]));
    P.nH = g; P.fH = V.add(g, [0.6, 1.8]); P.farFront = true;
    P.mid = cv => sheathWpn(cv, g, V.nrm([-Math.sin(P.lean) - 0.2, Math.cos(P.lean)]));
    human(cv, ULAN, P);
    out.push({ g: shade(cv) });
  }
  return out;
}

module.exports = { build, fr, walk, run, arms, armSword, sheathWpn, hipSheath, stumpSword, child, smear };
