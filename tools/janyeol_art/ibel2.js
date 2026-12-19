'use strict';
// Ibel, every move: the forge (hammer · flint), the road (the greatsword on her back), the mine (torch, hiding, crying),
// the end (dragging and bracing the sword, the lap, the ash, laying the sword on the coals) — she is played in 종장.
// pair_* = Ulan and Ibel in one picture (he leans on her · they run · his head on her lap).
const { V, Cv, shade } = require('./core');
const { human, sword, up } = require('./rig');
const { pack, newCv } = require('./chars');
const { IBEL, torch, flame } = require('./others');
const { ULAN } = require('./ulan');
const U2 = require('./ulan2');

const TAU = Math.PI * 2;
const M = (...a) => Object.assign({}, ...a);

// the hammer: wooden haft, an iron head
function hammer(cv, G, d) {
  const p = V.perp(d), at = s => V.add(G, V.mul(d, s));
  cv.cap(at(-1.4), at(6.2), 0.65, 0.7, 'wood', {});
  cv.cap(V.add(at(6.4), V.mul(p, 1.8)), V.add(at(6.4), V.mul(p, -2.4)), 1.35, 1.35, 'iron', { lift: 1 });
  return at(6.4);
}
// a small leather pouch at the hip (은화 / 재)
function pouch(cv, J, o) { const c = V.add(J.H, V.rot([2.6, 0.8], [0, 0], o.lean || 0)); cv.ell(c, 1.7, 2.0, 'leath', { amb: 0.4 }); cv.dot(V.add(c, [0, -1.8]), 'str', 0, { noOutline: 1 }); return c; }
// the greatsword slung on the back, hilt over the far shoulder
function gsBack(cv, J, o) {
  const l = o.lean || 0, r = v => V.rot(v, [0, 0], l);
  // 같은 대검(prop_gs와 같은 길이 34): 자루가 머리 위로 솟고 날은 종아리까지 내려온다 = 「대검이 저 애 키보다 길다」
  const G = V.add(J.Sp, r([-1.6, -8.4])), d = V.nrm(V.rot([-0.3, 1], [0, 0], l));
  cv.cap(V.add(J.Sp, r([1.0, -0.6])), V.add(J.H, r([-2.8, 0.8])), 0.55, 0.55, 'leath', { step: 1, noSeam: 1 });
  const s = sword(cv, G, d, { len: 34 });
  return { hilt: G, tip: s.tip };
}

// IBEL frame: o = pose + { item: 'torch'|'hammer'|'flint'|'gs'|'gsH'(held two hands, horizontal)|null, sl: 'gs', pouch, cry, mouth, ... }
function ib(o) {
  const cv = newCv(); const pts = {};
  const P = M({ hip: [0, -12.6], lean: 0.04, nF: [2.2, -1.2], fF: [-2.4, -1.2], fH: [-0.8, -10.4], nH: [2.2, -10.6] }, o);
  const S = o.old ? OLD : IBEL;
  // 절대 자리로 적은 쥔 곳(gsG)도 포즈와 같이 늘린다(rig의 scalePose와 같은 기준점)
  const gsAt = g => { if (!g || !S.poseK) return g; const f = [P.nF, P.fF].filter(Boolean), px = f.length ? f.reduce((a, p) => a + p[0], 0) / f.length : 0; return [px + (g[0] - px) * S.poseK, g[1] * S.poseK]; };
  if (o.sl === 'gs') { const pb = P.back; P.back = (cv, J) => { if (pb) pb(cv, J); const r = gsBack(cv, J, P); pts.tip = r.tip; pts.hilt = r.hilt; }; }
  if (o.pouch) { const pm = P.mid; P.mid = (cv, J) => { if (pm) pm(cv, J); pts.pouch = pouch(cv, J, P); }; }
  const pf = P.front;
  P.front = (cv, J) => {
    if (pf) pf(cv, J);
    const w = J.nA ? J.nA.wr : null;
    if (o.item === 'torch' && w) { pts.flame = V.add(torch(cv, w, V.nrm(o.td || [0.3, -1]), o.tf || 0), [0, -2]); cv.ell(w, S.hand, S.hand, 'skin', {}); }
    if (o.item === 'hammer' && w) { hammer(cv, w, V.nrm(o.hd || [0.6, -1])); cv.ell(w, S.hand, S.hand, 'skin', {}); }
    if (o.item === 'flint' && w && J.fA) { cv.ell(w, 1.0, 0.8, 'iron', { lift: 1 }); cv.ell(J.fA.wr, 1.1, 0.9, 'rock', { step: 3 }); pts.flame = V.lerp(w, J.fA.wr, 0.5); }
    if (o.item === 'cry' && w) { cv.ell(V.add(w, [0.4, -0.4]), 1.4, 1.2, 'dress', {}); }
    if (o.item === 'gsH' && w) { const r = sword(cv, V.add(w, [-0.8, 0]), V.nrm(o.gd || [1, -0.02]), { len: 34 }); pts.tip = r.tip; pts.hilt = w; if (J.fA) cv.ell(J.fA.wr, S.hand, S.hand, 'skin', {}); cv.ell(w, S.hand, S.hand, 'skin', {}); }
  };
  if (o.item === 'gsUp') { const pm = P.behindTorso; P.behindTorso = (cv, J) => { if (pm) pm(cv, J); const G = gsAt(o.gsG); const r = sword(cv, G, V.nrm(o.gd || [0, -1]), { len: 34 }); pts.tip = r.tip; pts.hilt = G; }; }
  if (o.item === 'gsDrag') { const pm = P.back; P.back = (cv, J) => { if (pm) pm(cv, J); const G = gsAt(o.gsG); const r = sword(cv, G, V.nrm(o.gd || [-1, 0.06]), { len: 34 }); pts.tip = r.tip; pts.hilt = G; }; }
  const J = human(cv, S, P);
  pts.head = J.Hc;
  if (J.nA) pts.hand = J.nA.wr;
  if (o.post) o.post(cv, J, pts);
  return { g: shade(cv), pts };
}
// the frame-story smith (액자): 얼굴을 보이지 않는다 — 고개를 화로 쪽으로 돌린 뒷모습(lookBack), 묶어 올린 머리에 흰 가닥 둘,
// 이벨보다 두꺼운 어깨와 허리 · 가죽 토시 · 등에 엇갈린 앞치마 끈. 끝에서 「아, 이벨이었구나」 하고 알아볼 만큼만(머리 빛깔 · 키 · 앞치마).
const OLD = Object.assign({}, IBEL, {
  torso0: 9.6, poseK: 1.12, torso: 9.8, chest: 4.4, waist: 3.8, armR: [1.75, 1.55, 1.4], legR: [2.0, 1.7, 1.35], hand: 1.45, neckR: 1.6, hair: 'away',
  mats: { skin: 'skin', hair: 'hairI', torso: 'dress', arm: 'dress', fore: 'leath', leg: 'pants', boot: 'boot' },
  headDeco(cv, hp) { // 뒤로 묶어 올린 머리(쪽) · 흰 가닥
    cv.ell(hp(-3.4, -2.2), 2.2, 2.0, 'hairI', { lift: -1 }); cv.line(hp(-0.6, -3.5), hp(-2.6, -2.6), 'hairW', 1, { noOutline: 1 });
  },
  face(cv, hp, o) { cv.dot(hp(0.4, 0.8), 'skin', 1); }, // 돌린 고개: 귀 자리만
  torsoDeco(cv, J, o) { // 등의 엇갈린 끈 · 허리 뒤 매듭 · 앞으로 드리운 앞치마 자락
    const l = o.lean || 0, r = v => V.rot(v, [0, 0], l);
    cv.poly([V.add(J.Sp, r([1.6, 1.4])), V.add(J.Sp, r([4.0, 1.8])), V.add(J.H, r([4.6, 0])), V.add(J.H, r([5.0, 7.0])), V.add(J.H, r([1.0, 7.4])), V.add(J.H, r([1.2, 0.4]))], 'apron', { tilt: [0.1, 0] });
    cv.line(V.add(J.Sp, r([-2.0, 0.6])), V.add(J.H, r([-3.0, 0.6])), 'apron', 0, { noOutline: 1, noLine: 1 });
    cv.ell(V.add(J.H, r([-4.0, 0.6])), 1.3, 1.0, 'apron', { lift: 0 });
  },
});
// face states for Ibel: cry (tears, shut eyes), wail (mouth open wide, head back)
const IBC = Object.assign({}, IBEL, {
  face(cv, hp, o) {
    cv.line(hp(1.2, 0.0), hp(2.6, 0.4), 'black', 0, { noOutline: 1 });
    cv.dot(hp(2.4, 1.4), 'eyeU', 1, { noOutline: 1 }); cv.dot(hp(2.2, 2.4), 'eyeU', 1, { noOutline: 1 });
    cv.dot(hp(4.0, 0.8), 'skin', 3);
    if (o.mouth === 'open') { cv.dot(hp(2.8, 2.6), 'black', 0); cv.dot(hp(3.4, 2.6), 'black', 0); cv.dot(hp(2.8, 3.4), 'redeye', 0); }
    else cv.line(hp(2.4, 2.8), hp(3.4, 2.4), 'skin', 0, { noOutline: 1 });
    cv.dot(hp(0.4, 1.0), 'skin', 1);
    cv.dot(hp(2.6, -1.9), 'hairI', 1); cv.dot(hp(1.6, -2.2), 'hairI', 2);
  },
});
function ibc(o) { const keep = IBEL.face; IBEL.face = IBC.face; try { return ib(o); } finally { IBEL.face = keep; } }

// small gaits (her stride is shorter)
const wk = (i, n) => { const g = U2.walk(i, n, { stride: 3.6, lift: 2.4 }); g.hip = [0, -12.5 + 0.4 * Math.cos(2 * TAU * i / n)]; g.nF[1] += 0.4; g.fF[1] += 0.4; return g; };
const rn = (i, n) => { const g = U2.run(i, n, { stride: 5.6, lift: 4.4 }); g.hip = [0.8, -12.0 + 0.6 * Math.cos(2 * TAU * i / n + Math.PI)]; g.nF[1] += 0.4; g.fF[1] += 0.4; g.lean = 0.26; return g; };
const swing = (g, a) => { const sh = V.add(g.hip, V.mul(up(g.lean || 0.04), 7.6)); return { nH: V.add(sh, [-a * g.c + 0.8, 7.4 - Math.abs(g.c) * 0.5]), fH: V.add(sh, [a * g.c - 0.4, 7.4 - Math.abs(g.c) * 0.5]) }; };
const bent = (g) => { const sh = V.add(g.hip, V.mul(up(g.lean), 7.6)); return { nH: V.add(sh, [-3.4 * g.c + 2.2, 5.6]), fH: V.add(sh, [3.4 * g.c + 1.0, 5.6]), nPref: 'down', fPref: 'down' }; };

function build() {
  const S = {};
  const put = (name, frames, fps) => { S[name] = pack(frames, fps); };
  // ---- the forge (서장) ----
  put('ibel_idle0', [ib({ item: 'hammer', nH: [3.6, -10.4], hd: [0.2, -1] }), ib({ item: 'hammer', nH: [3.6, -10.0], hd: [0.2, -1], tl: 7.0, blink: 1, tail: 0.4 })], 3);
  put('ibel_hpoint', [ib({ item: 'hammer', lean: 0.1, nH: [8.4, -15.4], nPref: 'down', hd: [1, -0.2], mouth: 'open' }), ib({ item: 'hammer', lean: 0.1, nH: [8.4, -15.2], nPref: 'down', hd: [1, -0.15] })], 4);
  put('ibel_talk', [ib({ mouth: 'open', tilt: -0.08, nH: [2.6, -10.8] }), ib({ tilt: -0.04, nH: [2.6, -10.8] })], 4);
  put('ibel_talk_up', [ib({ mouth: 'open', tilt: -0.3, lean: -0.02, nH: [2.6, -10.8] }), ib({ tilt: -0.26, lean: -0.02, nH: [2.6, -10.8] })], 4); // looking up at someone tall
  put('ibel_flint', [
    ib({ item: 'flint', lean: 0.08, nH: [5.2, -14.8], fH: [4.4, -13.0], farFront: true, nPref: 'down', fPref: 'down' }),
    ib({ item: 'flint', lean: 0.08, nH: [4.8, -12.6], fH: [4.6, -13.2], farFront: true, nPref: 'down', fPref: 'down' }),
  ], 6);
  put('ibel_pouch', [ib({ pouch: 1, lean: 0.08, nH: [7.4, -13.6], nPref: 'down', mouth: 'open' }), ib({ pouch: 1, lean: 0.08, nH: [7.6, -13.4], nPref: 'down' })], 3); // holds out the pouch (짤랑)
  put('ibel_walk0', [0, 1, 2, 3].map(i => { const g = wk(i, 4); return ib(M({ lean: 0.06 }, g, swing(g, 2.4))); }), 8);
  put('ibel_run0', [0, 1, 2, 3, 4, 5].map(i => { const g = rn(i, 6); return ib(M(g, bent(g))); }), 12);
  // ---- the road (1장): the greatsword on her back ----
  put('ibel_gs_idle', [ib({ sl: 'gs', pouch: 1 }), ib({ sl: 'gs', pouch: 1, tl: 7.0, blink: 1, tail: 0.4 })], 3);
  put('ibel_gs_walk', [0, 1, 2, 3].map(i => { const g = wk(i, 4); return ib(M({ sl: 'gs', pouch: 1, lean: 0.08 }, g, swing(g, 2.4))); }), 8);
  put('ibel_gs_run', [0, 1, 2, 3, 4, 5].map(i => { const g = rn(i, 6); return ib(M({ sl: 'gs', pouch: 1 }, g, bent(g))); }), 12);
  put('ibel_gs_turn', [ib({ sl: 'gs', pouch: 1, tilt: -0.1, mouth: 'open', nH: [1.4, -10.8], fH: [-0.6, -10.6] }), ib({ sl: 'gs', pouch: 1, tilt: -0.06, nH: [1.4, -10.8], fH: [-0.6, -10.6] })], 4); // stopped, talking back over the shoulder (the screen mirrors her)
  // ---- the mine (2장 · 3장) ----
  put('ibel_peek', [
    ib({ sl: 'gs', hip: [0, -7.6], lean: 0.42, tilt: -0.24, nF: [3.0, -1.2], fF: [-2.6, -1.2], fFa: 0.8, nH: [6.0, -11.6], fH: [5.0, -10.6], farFront: true, nPref: 'down', fPref: 'down' }),
    ib({ sl: 'gs', hip: [0, -7.8], lean: 0.36, tilt: -0.3, nF: [3.0, -1.2], fF: [-2.6, -1.2], fFa: 0.8, nH: [6.0, -11.8], fH: [5.0, -10.8], farFront: true, nPref: 'down', fPref: 'down', mouth: 'open' }),
  ], 2);
  put('ibel_walk', [0, 1, 2, 3].map(i => { const g = wk(i, 4); return ib(M({ sl: 'gs', item: 'torch', tf: i, nH: [4.4, -16.2 + 0.4 * g.c], fH: V.add([0, 0], [0.4 * g.c - 0.6, -10.4]) }, g)); }), 8);
  put('ibel_run', [0, 1, 2, 3, 4, 5].map(i => { const g = rn(i, 6); return ib(M({ sl: 'gs', item: 'torch', tf: i, td: [0.5, -1] }, g, bent(g), { nH: [5.4, -17.0] })); }), 12);
  put('ibel_cry', [
    ibc({ sl: 'gs', item: 'cry', lean: 0.08, tilt: 0.24, nH: [3.4, -17.6], nPref: 'down', fH: [-0.4, -10.6] }),
    ibc({ sl: 'gs', item: 'cry', lean: 0.1, tilt: 0.28, nH: [3.2, -17.2], nPref: 'down', fH: [-0.4, -10.2], tl: 7.2 }),
  ], 3);
  put('ibel_cry0', [ // no sword (종장 · the forge)
    ibc({ item: 'cry', lean: 0.08, tilt: 0.24, nH: [3.4, -17.6], nPref: 'down', fH: [-0.4, -10.6] }),
    ibc({ item: 'cry', lean: 0.1, tilt: 0.28, nH: [3.2, -17.2], nPref: 'down', fH: [-0.4, -10.2], tl: 7.2 }),
  ], 3);
  put('ibel_wail', [
    ibc({ lean: -0.04, tilt: -0.36, mouth: 'open', nH: [2.0, -10.2], fH: [-1.0, -10.0] }),
    ibc({ lean: -0.02, tilt: -0.3, mouth: 'open', nH: [2.0, -10.6], fH: [-1.0, -10.4], tl: 7.2 }),
  ], 4);
  // sitting on the tunnel floor, knees up, shaking (3장: 이벨은 일어서지 않았다) — two frames shiver
  put('ibel_sit', [
    ibc({ sl: 'gs', hip: [-1.6, -3.2], lean: 0.3, tilt: 0.2, nF: [4.6, -1.2], fF: [3.6, -1.2], nFa: 0, fFa: 0, nH: [4.6, -7.4], fH: [3.8, -7.0], farFront: true, nPref: 'down', fPref: 'down' }),
    ibc({ sl: 'gs', hip: [-1.4, -3.2], lean: 0.34, tilt: 0.24, nF: [4.6, -1.2], fF: [3.6, -1.2], nFa: 0, fFa: 0, nH: [4.8, -7.6], fH: [3.8, -7.2], farFront: true, nPref: 'down', fPref: 'down' }),
  ], 8);
  put('ibel_sit_look', [ // looks up at him, wiping her face with the sleeve, then straight at him
    ibc({ sl: 'gs', item: 'cry', hip: [-1.6, -3.2], lean: 0.1, tilt: -0.1, nF: [4.6, -1.2], fF: [3.6, -1.2], nH: [3.0, -12.2], nPref: 'down', fH: [3.8, -7.0] }),
    ib({ sl: 'gs', hip: [-1.6, -3.2], lean: 0.06, tilt: -0.18, nF: [4.6, -1.2], fF: [3.6, -1.2], nH: [4.6, -7.4], fH: [3.8, -7.0], farFront: true, nPref: 'down', fPref: 'down', mouth: 'open' }),
  ], 2);
  put('ibel_kneel', [
    ibc({ hip: [0, -6.8], lean: 0.2, tilt: 0.3, nF: [-3.8, -1.2], nFa: 1.2, fF: [-4.4, -1.2], fFa: 1.2, nH: [3.6, -6.8], fH: [2.6, -6.4], farFront: true, nPref: 'down', fPref: 'down' }),
    ibc({ hip: [0, -6.6], lean: 0.26, tilt: 0.36, nF: [-3.8, -1.2], nFa: 1.2, fF: [-4.4, -1.2], fFa: 1.2, nH: [3.6, -6.6], fH: [2.6, -6.2], farFront: true, nPref: 'down', fPref: 'down' }),
  ], 2);
  // the greatsword held out flat in both hands (그거, 이리 줘)
  put('ibel_offer', [ib({ item: 'gsH', lean: 0.12, tilt: 0.12, nH: [7.4, -12.4], fH: [6.0, -12.6], farFront: true, nPref: 'down', fPref: 'down' })], 1);
  put('ibel_reach', [ib({ lean: 0.2, tilt: -0.1, nH: [9.6, -16.6], nPref: 'down', fH: [-0.6, -10.6], mouth: 'open' })], 1);
  put('ibel_torchdrop', [ // the torch falls from her hand (..아빠?)
    ib({ lean: -0.04, tilt: -0.12, nH: [3.6, -13.6], nPref: 'down', mouth: 'open' }),
  ], 1);
  // ---- the end (6장) ----
  put('ibel_drag', [0, 1, 2, 3].map(i => {
    const k = Math.cos(TAU * i / 4);
    return ib({ item: 'gsDrag', gsG: [-4.2 + k, -3.2], gd: [-1, 0.08], hip: [-2.0, -6.4], lean: 1.15, tilt: -0.7, nF: [-5.4 + k * 1.2, -1.2], nFa: 1.4, fF: [-6.6 - k * 1.2, -1.2], fFa: 1.4, nH: [7.0 + k * 1.6, -1.2], fH: [-4.0, -3.2], nPref: 'up' });
  }), 4);
  // bracing the upright sword at his back with her shoulder (he is to her right)
  put('ibel_brace', [
    ib({ item: 'gsUp', gsG: [4.6, -9.0], gd: [0.12, -1], hip: [-1.0, -11.4], lean: 0.42, tilt: 0.1, nF: [2.0, -1.2], fF: [-4.6, -1.2], fFa: 0.5, nH: [4.4, -9.0], fH: [4.0, -13.4], farFront: true, nPref: 'down', fPref: 'down' }),
    ib({ item: 'gsUp', gsG: [4.8, -9.0], gd: [0.14, -1], hip: [-0.8, -11.2], lean: 0.46, tilt: 0.16, nF: [2.0, -1.2], fF: [-4.8, -1.2], fFa: 0.5, nH: [4.6, -9.0], fH: [4.2, -13.2], farFront: true, nPref: 'down', fPref: 'down', mouth: 'open' }),
  ], 2);
  // ---- 종장: played. the greatsword on the back bare, the ash in the pouch ----
  put('ibel_scoop', [
    ib({ sl: 'gs', hip: [0, -6.8], lean: 0.5, tilt: 0.3, nF: [-3.8, -1.2], nFa: 1.2, fF: [-4.4, -1.2], fFa: 1.2, nH: [6.4, -2.0], fH: [5.0, -2.6], farFront: true, nPref: 'down', fPref: 'down' }),
    ib({ sl: 'gs', pouch: 1, hip: [0, -6.8], lean: 0.32, tilt: 0.3, nF: [-3.8, -1.2], nFa: 1.2, fF: [-4.4, -1.2], fFa: 1.2, nH: [4.4, -7.6], fH: [3.8, -7.0], farFront: true, nPref: 'down', fPref: 'down' }),
  ], 2);
  put('ibel_lay', [ // the sword lifted from the back, held flat, bent over the hearth, laid down
    ib({ item: 'gsH', gd: [1, -0.05], lean: 0.12, nH: [6.0, -13.8], fH: [4.2, -14.0], farFront: true, nPref: 'down', fPref: 'down' }),
    ib({ item: 'gsH', gd: [1, 0.02], lean: 0.46, tilt: 0.24, hip: [-0.6, -12.0], nF: [3.0, -1.2], fF: [-3.4, -1.2], nH: [8.4, -9.6], fH: [6.6, -9.8], farFront: true, nPref: 'down', fPref: 'down' }),
    ib({ lean: 0.4, tilt: 0.3, hip: [-0.6, -12.0], nF: [3.0, -1.2], fF: [-3.4, -1.2], nH: [8.6, -8.8], fH: [6.8, -9.0], farFront: true, nPref: 'down', fPref: 'down' }),
  ], 3);
  put('ibel_stare', [ib({ pouch: 1, lean: 0.06, tilt: 0.2, nH: [2.0, -10.4], fH: [-0.6, -10.4] }), ib({ pouch: 1, lean: 0.06, tilt: 0.2, nH: [2.0, -10.4], fH: [-0.6, -10.4], blink: 1 })], 1);
  // ---- the frame: the smith, years on ----
  put('ibel_old_idle', [ib({ old: 1, hip: [0, -15.2], nF: [2.8, -1.4], fF: [-3.0, -1.4], nH: [3.0, -13.0], fH: [-1.0, -12.8] }), ib({ old: 1, hip: [0, -15.0], nF: [2.8, -1.4], fF: [-3.0, -1.4], nH: [3.0, -12.6], fH: [-1.0, -12.4], tl: 9.0, blink: 1 })], 3);
  put('ibel_old_talk', [ib({ old: 1, hip: [0, -15.2], nF: [2.8, -1.4], fF: [-3.0, -1.4], nH: [3.0, -13.0], fH: [-1.0, -12.8], mouth: 'open' }), ib({ old: 1, hip: [0, -15.2], nF: [2.8, -1.4], fF: [-3.0, -1.4], nH: [3.0, -13.0], fH: [-1.0, -12.8] })], 4);
  put('ibel_old_shovel', [0, 1, 2].map(i => {
    const A = [[[0.4, -14.4], [5.4, -6.0], 0.3], [[2.0, -13.0], [8.6, -9.6], 0.36], [[3.6, -19.4], [10.0, -17.0], 0.12]][i];
    return ib({ old: 1, hip: [0, -14.8], lean: A[2], nF: [3.4, -1.4], fF: [-3.4, -1.4], fH: A[0], nH: V.lerp(A[0], A[1], 0.55), farFront: true, nPref: 'down', fPref: 'down',
      post: (cv, J, pts) => { const d = V.nrm(V.sub(A[1], A[0])); cv.cap(V.sub(A[0], V.mul(d, 1.5)), A[1], 0.6, 0.6, 'wood', {}); const p = V.perp(d); cv.poly([V.add(A[1], V.mul(p, 2.2)), V.add(V.add(A[1], V.mul(d, 4)), V.mul(p, 1.6)), V.add(V.add(A[1], V.mul(d, 4)), V.mul(p, -1.6)), V.add(A[1], V.mul(p, -2.2))], 'iron', { form: 'flat' }); if (i < 2) for (const q of [[1, 0.6], [2.2, -0.4], [3, 0.5]]) cv.dot(V.add(V.add(A[1], V.mul(d, q[0])), V.mul(p, q[1])), 'rock', 4, { noOutline: 1 }); pts.tip = V.add(A[1], V.mul(d, 4)); } });
  }), 6);
  // ===================== pairs =====================
  S.pair_lean = pairLean();
  S.pair_lean_walk = pairLeanWalk();
  S.pair_flee = pairFlee();
  S.pair_lap = pairLap();
  S.ibel_lap_ash = lapAsh();
  return S;
}

// two figures in one canvas: f(cv, pts) draws both
function pairFr(f) { const cv = newCv(); const pts = {}; f(cv, pts); return { g: shade(cv), pts }; }
// he hangs on her shoulder (5장): Ulan one-armed, the dead right leg trailing, the sword in his hand; she under his far arm
function leanPose(i, n, walking) {
  const p = walking ? i / n : 0, c = Math.cos(TAU * p), s = Math.sin(TAU * p);
  return pairFr((cv, pts) => {
    // Ibel behind him (she is the far figure), her shoulder under his far side
    const ig = walking ? wk(i, n) : { hip: [0, -12.6], nF: [2.2, -1.2], fF: [-2.4, -1.2] };
    const iP = M(ig, { hip: [-3.4 + ig.hip[0], ig.hip[1] + 0.4], lean: 0.16, nF: [ig.nF[0] - 3.4, ig.nF[1]], fF: [ig.fF[0] - 3.4, ig.fF[1]], nH: [2.6, -15.6], fH: [-0.6, -18.4], nPref: 'down', fPref: 'down', blink: walking ? 0 : (i % 2) });
    human(cv, IBEL, iP);
    const uP = { hip: [1.4, -16.2 + (walking ? 0.4 * s : 0)], lean: 0.14, tilt: 0.16, nF: [4.4 + (walking ? 3 * c : 0), -1.6 - (walking ? Math.max(0, s) * 2.4 : 0)], fF: [-4.6, -0.6], fFa: 1.2, limp: 1, limpA: -0.4, limpB: -0.3, mouth: 'grit', tl: walking ? 12 : 12 - (i % 2) * 0.6 };
    const G = [9.0, -14.6]; uP.nH = G; uP.mid = cv => { const r = sword(cv, G, V.nrm([0.5, 1])); pts.tip = r.tip; pts.hilt = G; };
    const J = human(cv, ULAN, uP);
    cv.line(V.add(J.limp.s2, [-1.4, -1.2]), V.add(J.limp.s2, [0.6, 1.0]), 'thread', 0, { noOutline: 1, noLine: 1 });
    pts.head = J.Hc;
  });
}
function pairLean() { return pack([leanPose(0, 2, false), leanPose(1, 2, false)], 2); }
function pairLeanWalk() { return pack([0, 1, 2, 3].map(i => leanPose(i, 4, true)), 6); }
// running out of the tunnel: he pulls her by the wrist (3장)
function pairFlee() {
  return pack([0, 1, 2, 3, 4, 5].map(i => pairFr((cv, pts) => {
    const ug = U2.run(i, 6), ig = rn((i + 2) % 6, 6);
    const iP = M(ig, { hip: [ig.hip[0] - 12, ig.hip[1]], nF: [ig.nF[0] - 12, ig.nF[1]], fF: [ig.fF[0] - 12, ig.fF[1]], lean: 0.12, tilt: -0.1, fH: [-12.6, -9.6], nH: [-4.2, -15.0], nPref: 'down', fPref: 'down', mouth: 'open', item: 'torch', abs: ['nH'] });
    human(cv, IBEL, iP);
    const uP = M(ug, { fH: [-2.8, -16.6], fPref: 'down', nH: [5.6 + 2 * ug.c, ug.hip[1] - 6.4], nPref: 'down' });
    uP.mid = cv => U2.hipSheath(cv, { H: uP.hip, Sp: [0, 0] }, uP, true);
    human(cv, ULAN, uP);
    cv.ell([-3.6, -15.4], 1.3, 1.2, 'skin', {}); // the hands joined
  })), 12);
}
// he lies with his head on her lap; she kneels, bent over him (6장 끝). frame 1 = her tear falls
function pairLap() {
  return pack([0, 1].map(k => pairFr((cv, pts) => {
    const P = { hip: [-11.6, -6.8], lean: 0.5, tilt: 0.5, nF: [-17.6, -1.2], nFa: 1.2, fF: [-18.2, -1.2], fFa: 1.2, nH: [-4.6, -8.8], fH: [-5.8, -9.4], farFront: true, nPref: 'down', fPref: 'down', abs: ['nH', 'fH'] };
    const keep = IBEL.face; IBEL.face = IBC.face; human(cv, IBEL, P); IBEL.face = keep;
    // Ulan lying on his back, head to the right on her knees
    const a = -1.5; cv.xf = p => V.add(V.rot(p, [0, 0], a), [27, -3.4]); cv.xa = a;
    human(cv, ULAN, { hip: [0, -17], lean: 0.0, tilt: 0.2, nF: [2.0, -1.6], fF: [-1.6, -2.4], fFa: 0.6, limp: 1, limpA: -0.3, nH: [5.0, -12.0], nPref: 'down', blink: 1 });
    cv.xf = null; cv.xa = 0;
    pts.tear = k ? [-4.6, -10.4] : [-4.4, -13.4];
  })), 2);
}
// after: she kneels alone, the ash on her knees (the pouch beside)
function lapAsh() {
  return pack([0, 1].map(k => pairFr((cv, pts) => {
    for (let i = 0; i < 18; i++) { const x = -1 + (i % 9) * 0.9 + (i > 8 ? 0.5 : 0), y = -5.4 - (i > 8 ? 0.8 : 0) - Math.sin((i % 9) / 8 * Math.PI) * 1.2; cv.dot([x, y], 'ash', (i + k) % 3, {}); }
    const P = { hip: [-4.4, -6.8], lean: 0.4, tilt: 0.44 + k * 0.06, nF: [-10.0, -1.2], nFa: 1.2, fF: [-10.4, -1.2], fFa: 1.2, nH: [2.4, -6.6], fH: [1.0, -6.8], farFront: true, nPref: 'down', fPref: 'down', abs: ['nH', 'fH'] };
    const keep = IBEL.face; IBEL.face = IBC.face; human(cv, IBEL, P); IBEL.face = keep;
  })), 1);
}

module.exports = { build, ib, hammer, gsBack, OLD };
