// rig: a side-view human built from capsules/ellipses, posed by joint targets (IK), facing +x.
'use strict';
const { V } = require('./core');

function ik(S, T, L1, L2, pref) {
  const d0 = V.sub(T, S); let d = V.len(d0); const u = V.nrm(d0);
  d = Math.max(Math.abs(L1 - L2) + 0.05, Math.min(L1 + L2 - 0.05, d));
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const m = V.add(S, V.mul(u, a)), p = V.perp(u);
  const e1 = V.add(m, V.mul(p, h)), e2 = V.sub(m, V.mul(p, h));
  const score = e => pref === 'fwd' ? e[0] : pref === 'back' ? -e[0] : pref === 'up' ? -e[1] : e[1] - e[0] * 0.3;
  const e = score(e1) >= score(e2) ? e1 : e2;
  return [e, V.add(S, V.mul(u, d))];
}
const up = a => [Math.sin(a), -Math.cos(a)];

// hair shapes in head-local coords (x forward, y down), rx/ry head radii
const HAIR = {
  short: (x, y) => y < -1.6 || (x < -0.6 && y < 1.8) || (x < -2.2 && y < 3),
  crop: (x, y) => y < -2.0 || (x < -1.2 && y < 1.2),
  long: (x, y) => y < -1.4 || (x < -0.4 && y < 4.5),
  messy: (x, y) => y < -1.7 || (x < -0.9 && y < 1.8) || (y < -0.8 && x > 1.9 && x < 3.1),
  hood: (x, y) => y < -0.6 || x < 0.4,
  away: (x, y) => !(x > 1.5 && y > 0.6) && !(x > 2.6 && y > -0.4), // 고개를 돌려 얼굴이 안 보인다: 턱과 뺨 가장자리만 남는다
  none: () => false,
};

// S = style (sizes, materials), o = pose
// S.poseK: the style was redrawn bigger than the poses were written for (이벨 v.0.0.43: 아이 비율 → 어른 비율).
// Pose points are scaled about the ground point under the feet, so a pose keeps its place and its shape; o.tl (breathing torso) follows S.torso / S.torso0.
function scalePose(o, k, S) {
  const f = [o.nF, o.fF].filter(Boolean); const px = f.length ? f.reduce((a, p) => a + p[0], 0) / f.length : (o.hip ? o.hip[0] : 0);
  const sc = p => p ? [px + (p[0] - px) * k, p[1] * k] : p;
  const q = Object.assign({}, o); for (const k of ['hip', 'nF', 'fF', 'nH', 'fH']) if (!(o.abs && o.abs.includes(k))) q[k] = sc(o[k]); // o.abs: 이 점들은 그대로(다른 사람과 맞잡은 손 등)
  if (o.tl != null && S.torso0) q.tl = o.tl * S.torso / S.torso0;
  return q;
}
function human(cv, S, o) {
  if (S.poseK && S.poseK !== 1) o = scalePose(o, S.poseK, S);
  const M = S.mats; const H = o.hip, lean = o.lean || 0, tl = (o.tl != null ? o.tl : S.torso);
  const ua = up(lean);
  const Sp = V.add(H, V.mul(ua, tl)); // shoulder center
  const rot = (v, a) => V.rot(v, [0, 0], a);
  const sN = V.add(Sp, rot([S.shN || 0.6, 1.0], lean)), sF = V.add(Sp, rot([S.shF || -1.4, 0.6], lean));
  const hA = lean + (o.tilt || 0);
  const Hc = V.add(Sp, V.mul(up(hA), S.neck + S.head[1]));
  const hipN = V.add(H, rot([0.8, 0], lean)), hipF = V.add(H, rot([-0.8, 0], lean));
  const J = { H, Sp, sN, sF, Hc, hA };
  // legs
  const leg = (hp, ank, footA, dim, mats) => {
    const [kn, an] = ik(hp, ank, S.th, S.sh, 'fwd');
    cv.cap(hp, kn, S.legR[0], S.legR[1], mats.leg, { dim });
    cv.cap(kn, an, S.legR[1], S.legR[2], mats.leg, { dim, seam: 0 });
    const fa = footA || 0;
    const toe = V.add(an, V.rot([S.foot, 0.4], [0, 0], fa));
    cv.cap(V.add(an, V.rot([-0.6, -1.2], [0, 0], fa)), V.add(an, V.rot([0.2, 0.2], [0, 0], fa)), S.legR[2] + 0.2, S.legR[2] + 0.1, mats.boot, { dim });
    cv.cap(V.add(an, V.rot([-0.4, 0.5], [0, 0], fa)), toe, S.legR[2] + 0.1, S.legR[2] - 0.3, mats.boot, { dim });
    return { kn, an, toe };
  };
  const arm = (sh, hand, dim, pref, mats, fist) => {
    const [el, wr] = ik(sh, hand, S.ua, S.fa, pref || 'down');
    cv.cap(sh, el, S.armR[0], S.armR[1], mats.arm, { dim });
    cv.cap(el, wr, S.armR[1], S.armR[2], mats.fore || mats.arm, { dim });
    if (fist !== false) cv.ell(wr, S.hand, S.hand, M.skin, { dim: Math.max(0, dim - 1), lift: 0 });
    return { el, wr };
  };
  if (o.back) o.back(cv, J);
  if (S.cloak) S.cloak(cv, J, o);
  J.fL = leg(hipF, o.fF, o.fFa, 1, M);
  // far arm: limp (hangs behind), or behind torso, or in front (two-handed grip)
  let farFront = o.farFront;
  if (o.limp) {
    const hang = o.limpA || 0.18; // swings back
    const el = V.add(sF, V.mul(V.dir(-hang), S.ua)), wr = V.add(el, V.mul(V.dir(-hang - (o.limpB || 0.08)), S.fa + 0.5));
    const lim = S.limpOff || [-2.2, 0];
    const e2 = V.add(el, lim), w2 = V.add(wr, lim), s2 = V.add(sF, [lim[0] * 0.4, 0]);
    J.limp = { s2, e2, w2 };
    cv.cap(s2, e2, S.armR[0], S.armR[1] - 0.1, M.arm, { dim: 0 });
    cv.cap(e2, w2, S.armR[1] - 0.1, S.armR[2] - 0.1, M.limpFore || M.fore || M.arm, { dim: 0 });
    cv.ell(V.add(w2, V.mul(V.dir(-hang), 0.9)), S.hand - 0.1, S.hand + 0.3, M.skin, { dim: 0, ang: 0 });
  } else if (!farFront && o.fH) J.fA = arm(sF, o.fH, 1, o.fPref, M, o.fFist);
  if (o.behindTorso) o.behindTorso(cv, J);
  // torso
  const waist = V.add(H, rot([0.2, 1.2], lean));
  cv.cap(waist, V.add(Sp, rot([S.chestFwd || 0.6, 0.6], lean)), S.waist, S.chest, M.torso, { pat: S.torsoPat });
  if (S.belt) { const b = V.add(H, rot([0, -1.6], lean)); cv.cap(V.add(b, rot([-S.waist + 0.3, 0.3], lean)), V.add(b, rot([S.waist - 0.2, 0], lean)), 0.8, 0.8, S.belt, { step: 0, noSeam: 1, line: 0 }); cv.dot(V.add(b, rot([S.waist - 1.2, -0.3], lean)), 'iron', 3); }
  if (S.torsoDeco) S.torsoDeco(cv, J, o);
  // head
  cv.cap(V.add(Sp, rot([0.8, 0], lean)), V.add(Hc, V.rot([0.3, S.head[1] - 0.6], [0, 0], hA)), S.neckR || 1.6, S.neckR || 1.6, M.skin, { amb: 0.1 });
  const head = cv.ell(Hc, S.head[0], S.head[1], M.skin, { ang: hA, amb: S.headAmb != null ? S.headAmb : 0.62, k: 1.35 });
  const mb = o.lookBack ? -1 : 1;
  const hp = (x, y) => V.add(Hc, V.rot([x * mb, y], [0, 0], hA));
  const hf = HAIR[S.hair || 'short'];
  cv.paint((c) => c.P !== head ? null : hf(c.lx * mb, c.ly, S.head[0], S.head[1]) ? { mat: M.hair, adj: S.hairAdj != null ? S.hairAdj : -1 } : (c.lx * mb > 0.6 ? { adj: 1 } : null));
  if (S.face) S.face(cv, hp, o, J);
  else {
    const ex = S.head[0] - 1.6;
    if (o.blink) cv.dot(hp(ex, 0.2), M.skin, 1); else { cv.dot(hp(ex, -0.3), 'black', 0); cv.dot(hp(ex, 0.7), 'black', 0); }
    cv.dot(hp(S.head[0] + 0.5, 1.0), M.skin, 3);
    if (o.mouth === 'open') { cv.dot(hp(S.head[0] - 0.5, 2.4), 'black', 0); cv.dot(hp(S.head[0] - 0.5, 3.2), 'redeye', 0); }
    else cv.dot(hp(S.head[0] - 0.6, 2.4), M.skin, 1);
  }
  if (S.headDeco) S.headDeco(cv, hp, o, J);
  J.nL = leg(hipN, o.nF, o.nFa, 0, M);
  if (o.mid) o.mid(cv, J);
  if (farFront && o.fH) J.fA = arm(sF, o.fH, 1, o.fPref, M, o.fFist);
  if (S.mantle) S.mantle(cv, J, o);
  if (o.preArm) o.preArm(cv, J);
  if (o.nH) J.nA = arm(sN, o.nH, 0, o.nPref, M, o.nFist);
  if (o.front) o.front(cv, J);
  return J;
}

// sword: G = near-hand grip point, d = unit dir to tip
function sword(cv, G, d, o = {}) {
  const p = V.perp(d), at = s => V.add(G, V.mul(d, s));
  const Lb = o.len || 26.5;
  cv.ell(at(-3.8), 1.3, 1.3, 'iron', {});
  const gp = cv.cap(at(-3.2), at(1.4), 1.05, 1.05, 'grip', {
    pat: c => ((Math.round(c.lx * 0.9 + c.ly * 0.9)) & 1) ? 1 : -1,
  });
  // blade: tapered
  const b0 = 2.4, w = 1.75;
  const pts = [V.add(at(b0), V.mul(p, w)), V.add(at(b0 + Lb * 0.82), V.mul(p, w * 0.85)), at(b0 + Lb), V.add(at(b0 + Lb * 0.82), V.mul(p, -w * 0.85)), V.add(at(b0), V.mul(p, -w))];
  cv.poly(pts, 'steel', { form: 'ridge', axis: [at(b0), at(b0 + Lb)], lift: 0, amb: 0.42 });
  cv.cap(V.add(at(2.0), V.mul(p, 3.6)), V.add(at(2.0), V.mul(p, -3.6)), 0.95, 0.95, 'iron', {});
  return { tip: at(b0 + Lb), base: at(b0) };
}

module.exports = { human, sword, ik, up, HAIR, scalePose };
