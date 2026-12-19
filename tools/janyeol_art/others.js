'use strict';
const { V, Cv, shade, RAMPS, CH } = require('./core');
const { human, up } = require('./rig');
const { pack, newCv, OX, OY, threadUp } = require('./chars');

// flame: ember ramp, tongue shape, phase f; base point b, height h
function flame(cv, b, h, f, wide) {
  const w = wide || 2.6;
  const sway = [0, 0.8, -0.6, 0.4][f % 4];
  const tip = V.add(b, [sway, -h]);
  const outer = [V.add(b, [-w, 0.4]), V.add(b, [-w * 0.9 + sway * 0.3, -h * 0.45]), V.add(tip, [-0.4, 0]), V.add(b, [w * 0.9 + sway * 0.5, -h * 0.5]), V.add(b, [w, 0.4]), V.add(b, [0, 1.6])];
  cv.poly(outer, 'ember', { step: 2, noOutline: 1, noSeam: 1, noLine: 1 });
  cv.poly([V.add(b, [-w * 0.6, 0.2]), V.add(b, [sway * 0.4 - 0.3, -h * 0.7]), V.add(b, [w * 0.6, 0.2])], 'ember', { step: 3, noOutline: 1, noSeam: 1, noLine: 1 });
  cv.ell(V.add(b, [0, -0.6]), w * 0.4, 1.4, 'ember', { step: 4, noOutline: 1, noSeam: 1, noLine: 1 });
  cv.dot(V.add(b, [0, -0.4]), 'ember', 5, { noOutline: 1 });
  // a spark above
  cv.dot(V.add(tip, [[1, -1, 2, 0][f % 4], -2 - (f % 2)]), 'ember', 3, { noOutline: 1 });
  return tip;
}
function torch(cv, hand, d, f) { // stick from the hand toward d, wrapped head, flame
  const top = V.add(hand, V.mul(d, 6.5)), bot = V.sub(hand, V.mul(d, 2.5));
  cv.cap(bot, top, 0.8, 0.9, 'wood', {});
  cv.cap(V.sub(top, V.mul(d, 1.2)), V.add(top, V.mul(d, 0.6)), 1.4, 1.4, 'apron', { lift: -1 });
  const b = V.add(top, V.mul(d, 1.2));
  flame(cv, b, 6.5, f, 2.4);
  return b;
}

// ---------------- Ibel ----------------
const IBEL = {
  // 어른 비율(v.0.0.43): 울란(42)의 9할 키 · 머리는 키의 5분의 1 · 대장장이 어깨와 팔뚝. 포즈는 예전 크기로 적었고 poseK배로 늘려 읽는다
  torso: 9.4, torso0: 7.6, poseK: 1.34, neck: 1.0, head: [3.5, 3.8], ua: 5.6, fa: 5.2, th: 8.4, sh: 8.2, chest: 3.9, waist: 3.1, chestFwd: 0.5,
  armR: [1.6, 1.4, 1.25], legR: [1.95, 1.65, 1.3], foot: 3.2, hand: 1.35, neckR: 1.45, hair: 'long', shN: 0.5, shF: -1.2,
  mats: { skin: 'skin', hair: 'hairI', torso: 'dress', arm: 'dress', fore: 'skin', leg: 'pants', boot: 'boot' },
  face(cv, hp, o) {
    const ex = 1.9;
    cv.dot(hp(ex, -0.3), 'black', 0); cv.dot(hp(ex, 0.7), 'black', 0); cv.dot(hp(ex - 0.9, -0.3), 'white', 0);
    cv.dot(hp(4.0, 0.8), 'skin', 3);
    if (o.mouth === 'open') { cv.dot(hp(2.8, 2.3), 'black', 0); cv.dot(hp(2.8, 3.1), 'redeye', 0); cv.dot(hp(3.4, 2.4), 'black', 0); }
    else cv.dot(hp(2.9, 2.5), 'skin', 1);
    cv.dot(hp(0.4, 1.0), 'skin', 1); // a smudge of soot on the cheek
    cv.dot(hp(2.6, -1.9), 'hairI', 1); cv.dot(hp(1.6, -2.2), 'hairI', 2); // fringe
  },
  headDeco(cv, hp, o) { // a short tail of hair tied at the back
    cv.cap(hp(-3.2, -0.8), hp(-5.4 - (o.tail || 0), 2.6), 1.3, 0.9, 'hairI', { lift: -1 });
  },
  torsoDeco(cv, J, o) { // leather apron from chest to knee, a bit of soot
    const l = o.lean || 0, r = v => V.rot(v, [0, 0], l);
    cv.poly([V.add(J.Sp, r([0.6, 1.6])), V.add(J.Sp, r([3.2, 1.8])), V.add(J.H, r([3.6, 0])), V.add(J.H, r([4.0, 5.6])), V.add(J.H, r([-0.6, 6.0])), V.add(J.H, r([-0.4, 0.4]))], 'apron', { tilt: [0.1, 0], pat: c => ((c.lx > 0.5 && c.ly > 2 && c.ly < 3.2) ? -1 : 0) });
    cv.line(V.add(J.Sp, r([1.0, 0.4])), V.add(J.Sp, r([-1.6, 1.4])), 'apron', 0, { noOutline: 1, noLine: 1 });
  },
};
function ibelFrame(o, f) {
  const cv = newCv(); const pts = {};
  const P = Object.assign({ hip: [0, -12.6], lean: 0.04, nF: [2.2, -1.2], fF: [-2.4, -1.2], fH: [-0.8, -10.4] }, o);
  P.front = (cv, J) => { const d = V.nrm(o.td || [0.35, -1]); pts.flame = torch(cv, J.nA.wr, d, f); cv.ell(J.nA.wr, IBEL.hand, IBEL.hand, 'skin', {}); };
  human(cv, IBEL, P);
  pts.flame = pts.flame ? V.add(pts.flame, [0, -2]) : null;
  return { g: shade(cv), pts };
}
function buildIbel() {
  const S = {};
  S.ibel_idle = pack([ibelFrame({ nH: [4.6, -16.4], td: [0.2, -1] }, 0), ibelFrame({ nH: [4.6, -15.8], td: [0.2, -1], tl: 7.0, blink: 1, tail: 0.4 }, 2)], 3);
  S.ibel_shout = pack([
    ibelFrame({ lean: 0.22, tilt: -0.25, nH: [5.4, -22.6], td: [0.5, -1], mouth: 'open', fH: [1.2, -12.6], nF: [3.2, -1.2], fF: [-3.0, -1.2], tail: 1.2 }, 1),
    ibelFrame({ lean: 0.26, tilt: -0.2, nH: [6.6, -21.0], td: [0.9, -1], mouth: 'open', fH: [1.6, -13.0], nF: [3.2, -1.2], fF: [-3.0, -1.2], tail: 1.8 }, 3),
  ], 6);
  return S;
}
function rimLight(rows) {
  const g = rows.map(r => [...r]), h = g.length, w = g[0].length, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? '.' : g[y][x];
  const top = CH.ashc[1], side = CH.ashc[0], out = g.map(r => r.slice());
  let y0 = h; for (let y = 0; y < h; y++) if (g[y].some(c => c !== '.')) { y0 = Math.min(y0, y); }
  const skip = new Set([...CH.thread, ...CH.rift, ...(CH.riftA || [])]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (g[y][x] === '.' || skip.has(g[y][x])) continue;
    if ((at(x - 1, y) === '.') + (at(x + 1, y) === '.') + (at(x, y + 1) === '.') >= 2) continue; // 한 칸 굵기의 실 · 끈은 그대로
    if (at(x, y - 1) === '.') out[y][x] = top;
    else if (at(x - 1, y) === '.' && (y - y0) < (h - y0) * 0.75) out[y][x] = side; }
  return out.map(r => r.join(''));
}

// ---------------- frozen company ----------------
const COMP = (over) => Object.assign({
  torso: 11.6, neck: 1.5, head: [3.8, 4.2], ua: 6, fa: 5.6, th: 8.2, sh: 8.2, chest: 4.9, waist: 4.0, chestFwd: 0.5,
  armR: [2.0, 1.8, 1.6], legR: [2.4, 2.1, 1.7], foot: 3.6, hand: 1.5, neckR: 1.7, hair: 'short', belt: 'leath',
  mats: { skin: 'skinD', hair: 'hairM', torso: 'coatD', arm: 'coatD', fore: 'coatD', leg: 'pants', boot: 'boot' },
  torsoDeco(cv, J, o) {
    const l = o.lean || 0, r = v => V.rot(v, [0, 0], l);
    cv.poly([V.add(J.H, r([-4.0, -1])), V.add(J.H, r([3.8, -1])), V.add(J.H, r([3.6, 5.2])), V.add(J.H, r([1.0, 6.0])), V.add(J.H, r([-1.6, 5.0])), V.add(J.H, r([-4.0, 5.8]))], 'coatD', { tilt: [0, 0.15] });
  },
}, over);
function face0(cv, hp, o, ex) { ex = ex || 2.0; cv.dot(hp(ex, -0.4), 'black', 0); cv.dot(hp(ex, 0.6), 'black', 0); cv.dot(hp(4.2, 0.6), 'skinD', 2); cv.dot(hp(3.0, 2.6), 'skinD', 1); }
function still(S, o, deco) {
  const cv = newCv(); const pts = {};
  const P = Object.assign({ hip: [0, -17.2], lean: 0.02, nF: [3.0, -1.6], fF: [-3.4, -1.6] }, o);
  if (deco) deco(P, pts);
  human(cv, S, P);
  return { g: shade(cv), pts };
}
const STY = {};
function buildCompany() {
  const S = {};
  // Mira: spear planted upright, leaning on it; long dark hair tied low
  const MIRA = STY.MIRA = COMP({ hair: 'long', chest: 4.5, waist: 3.7, head: [3.7, 4.1], mats: { skin: 'skinD', hair: 'hairM', torso: 'coatD', arm: 'coatD', fore: 'skinD', leg: 'pants', boot: 'boot' },
    face(cv, hp, o) { face0(cv, hp, o, 2.0); cv.dot(hp(1.6, -1.5), 'hairM', 0); },
    headDeco(cv, hp) { cv.cap(hp(-3.0, 1.0), hp(-4.2, 7.8), 1.4, 1.0, 'hairM', { lift: -1 }); } });
  S.mira_still = pack([still(MIRA, { nH: [6.0, -25.0], fH: [6.4, -20.6], farFront: true }, (P) => {
    P.mid = (cv) => { cv.cap([7.2, -1.0], [7.2, -42.0], 0.85, 0.85, 'woodD', {}); cv.poly([[6.0, -42], [7.2, -48.5], [8.4, -42]], 'steel', { form: 'ridge', axis: [[7.2, -42], [7.2, -48.5]] }); cv.cap([5.8, -41.6], [8.6, -41.6], 0.7, 0.7, 'iron', {}); };
  })], 1);
  // Dorn: big round shield held in front, heavy, bearded
  const DORN = STY.DORN = COMP({ chest: 5.8, waist: 5.0, torso: 11.8, head: [3.9, 4.2], hair: 'crop', armR: [2.4, 2.1, 1.8], legR: [2.8, 2.4, 1.9],
    mats: { skin: 'skinD', hair: 'hairB', torso: 'coatD', arm: 'coatD', fore: 'coatD', leg: 'pants', boot: 'boot' },
    face(cv, hp, o) { face0(cv, hp, o, 2.1); for (const [x, y] of [[0.4, 2.2], [1.4, 2.8], [2.4, 3.4], [3.2, 3.2], [0.4, 3.2], [1.4, 3.8], [-0.6, 2.6]]) cv.dot(hp(x, y), 'hairB', 1); } });
  S.dorn_still = pack([still(DORN, { nH: [5.0, -21.0], fH: [4.0, -22.0] }, (P) => {
    P.front = (cv) => {
      const c = [7.0, -21.5];
      cv.ell(c, 5.0, 10.0, 'woodD', { pat: cc => (Math.floor(cc.lx + 10) % 3 === 0 ? -1 : 0) });
      cv.ell(c, 1.7, 1.9, 'iron', {});
      cv.paint(cc => (cc.P.mat === 'woodD' && cc.P.id > 0 && Math.abs(cc.ly) > 8.6 && Math.abs(cc.lx) < 5) ? { mat: 'iron' } : null);
    };
  })], 1);
  // Fei: sixteen, crouched in the corner, arms round the knees, head down
  const FEI = STY.FEI = COMP({ torso: 10.2, head: [3.7, 4.0], chest: 4.2, waist: 3.6, th: 7.6, sh: 7.4, armR: [1.7, 1.5, 1.4], legR: [2.1, 1.9, 1.6], hair: 'messy',
    mats: { skin: 'skinD', hair: 'hairF', torso: 'coatD', arm: 'coatD', fore: 'coatD', leg: 'pants', boot: 'boot' },
    face(cv, hp, o) { cv.dot(hp(2.2, 0.4), 'black', 0); cv.dot(hp(4.0, 0.9), 'skinD', 2); } });
  S.fei_still = pack([still(FEI, { hip: [-1.0, -6.0], lean: 0.62, tilt: 0.5, nF: [4.2, -1.4], nFa: 0, fF: [2.6, -1.4], nH: [6.6, -10.6], fH: [5.6, -11.0], farFront: true })], 1);
  // the captain: bigger, beard, hands clasped empty at the chest (gripping a hilt that is not there), threads bound at the heart
  const BOSS = STY.BOSS = COMP({ torso: 13.6, head: [4.2, 4.6], chest: 6.4, waist: 5.2, th: 9.4, sh: 9.2, armR: [2.4, 2.1, 1.9], legR: [2.8, 2.4, 2.0], foot: 4.0, hand: 1.8, neckR: 2.0, hair: 'short',
    mats: { skin: 'skinD', hair: 'hairB', torso: 'coatD', arm: 'coatD', fore: 'leath', leg: 'pants', boot: 'boot' },
    face(cv, hp, o) { face0(cv, hp, o, 2.2); cv.dot(hp(1.8, -1.5), 'hairB', 0); cv.dot(hp(2.8, -1.5), 'hairB', 0); for (const [x, y] of [[0.0, 2.0], [1.0, 2.6], [2.0, 3.2], [3.0, 3.6], [4.0, 3.2], [0.0, 3.0], [1.0, 3.8], [2.0, 4.2], [-1.0, 2.4], [3.4, 2.2]]) cv.dot(hp(x, y), 'hairB', 2); },
    mantle(cv, J, o) { cv.ell(V.add(J.Sp, [-0.8, 0.6]), 4.8, 3.4, 'iron', { pat: cc => (cc.ly > 1.8 ? -1 : 0) }); } });
  S.boss_still = pack([still(BOSS, { hip: [0, -19.6], lean: 0.0, nF: [3.4, -1.8], fF: [-3.8, -1.8], nH: [5.8, -28.4], fH: [5.4, -26.8], farFront: true, nPref: 'down', fPref: 'down' }, (P, pts) => {
    P.front = (cv, J) => { // the knot of threads at the heart, the reversed grip
      const h = [4.4, -27.8]; pts.heart = h;
      for (const [dx, dy, s] of [[0, 0, 0], [1, 0, 1], [-1, 1, 0], [0, 1, 2], [1, -1, 0], [-1, -1, 1], [2, 1, 0]]) cv.dot(V.add(h, [dx - 2.2, dy]), 'thread', s, { noOutline: 1 });
      threadUp(cv, V.add(h, [-2.8, -1]), 24);
      cv.ell([5.8, -28.4], 1.8, 1.8, 'skinD', {});
    };
  })], 1);
  // 뒷줄 대비(굴 공개 B7): 어둠 속 실루엣이 벽에서 떨어지게 위쪽 · 옆 테두리에 차가운 테빛 한 줄(횃불이 위에서 비춘다)
  for (const k of ['mira_still', 'dorn_still', 'fei_still', 'boss_still']) S[k].f = S[k].f.map(f => { const o = rimLight(f); require('./wstyle').derive(f, o, h => h); return o; }); // 2배 그림은 제 테빛을 쓴다
  return S;
}

// ---------------- the fallen priest ----------------
function buildPriestStyle() {
  return COMP({ torso: 11.0, head: [3.7, 4.0], chest: 4.6, waist: 4.4, hair: 'hood', hairAdj: 0,
    mats: { skin: 'pale', hair: 'robe', torso: 'robe', arm: 'robe', fore: 'robe', leg: 'robe', boot: 'robe' },
    face(cv, hp, o) { cv.dot(hp(2.3, -0.2), 'redeye', 2, { noOutline: 1 }); cv.dot(hp(2.3, 0.8), 'redeye', 0, { noOutline: 1 }); cv.dot(hp(3.3, -0.2), 'redeye', 1, { noOutline: 1 }); cv.dot(hp(4.0, 0.8), 'pale', 2); cv.dot(hp(2.8, 2.6), 'pale', 0); cv.dot(hp(2.2, 3.6), 'hairW', 2); cv.dot(hp(3.0, 4.2), 'hairW', 1); },
    torsoDeco(cv, J) { cv.poly([V.add(J.H, [-4.2, -2]), V.add(J.H, [4.0, -2]), V.add(J.H, [5.0, 15.2]), V.add(J.H, [-5.0, 15.2])], 'robe', { tilt: [0, 0.1], pat: c => (Math.floor(c.lx + 10) % 3 === 0 ? -1 : 0) }); },
  });
}
function buildPriest() {
  const PR = buildPriestStyle();
  const cv = newCv(); const a = -1.52;
  cv.xf = p => V.add(V.rot(p, [0, 0], a), [16, -4.6]); cv.xa = a;
  human(cv, PR, { hip: [0, -17], lean: 0.15, tilt: 0.35, nF: [2, -1.6], fF: [-1, -1.6], nH: [9, -18], fH: [8, -16], farFront: true, nPref: 'down' });
  return { priest_down: pack([{ g: shade(cv) }], 1) };
}

module.exports = { STY, COMP, face0, still, buildIbel, buildCompany, buildPriest, buildPriestStyle, IBEL, flame, torch, rimLight };
