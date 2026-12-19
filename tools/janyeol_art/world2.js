'use strict';
// 월드 스프라이트 2배 밀도(px:2, BIBLE.md §1 · §6): 그리기 틀 v2(figv2)로 자세(FK)를 잡아 옆 ¾에서 비춘 뒤 칸 정리 · 윤곽.
// 키 6머리(머리 한 칸 = 약 14칸). 엔진은 px:2 항목을 1:1로 찍는다(w · h · ax · ay · 이름 점은 이 그림 자기 칸).
//   node tools/janyeol_art/world2.js 출력폴더   → 그림마다 PNG(1× · 4×)와 한 장 모음
// 표로 넣는 길: require('./world2').sprites() → { 열쇠: {w,h,ax,ay,fps,f,px:2,점…} } (mods.js가 부른다)
const F2 = require('./figv2');
const { v3, rotM, frame, Scene, trace, light, despeckle, merge, islands, outline } = F2;
const { R2 } = require('./pal2');
const { buildHead } = require('./head2');
const { C, EX, cap } = require('./faces2');
// 작은 머리(14칸)용 머리털: 매끈한 덩이 + 구레나룻(곱슬 다발은 이 크기에서 얼룩이 된다)
const SMALLHAIR = { ulan: { build(H) { cap(H, this, 'hairK', { front: 0.3, th: 0.05, slope: 0.4 }); for (const s of [-1, 1]) H.ell([s * 0.3, 0.06, 0.06], [0.06, 0.16, 0.1], 'hairK', { k: 0.02 }); } } };
const B = require('./body2');
const WR = require('./wrim'), { rimShade } = WR;

const PXH = 14;            // 머리 한 칸의 화면 칸 수
const K6 = 5 / 6;          // 7머리 뼈대 → 6머리(머리는 그대로, 몸만 줄인다)
const DIM6 = {}; for (const k in B.DIM) DIM6[k] = B.DIM[k] * (/^(neck|headUp)$/.test(k) ? 1 : K6);
// 빛: 왼쪽 위 앞에서 오는 열쇠 + 뒤쪽 보라 테빛(굴 · 균열)
const KEY = { dir: v3.nrm([0.55, -0.8, 0.2]), s: 1.1, shadow: 1, maxT: 3 };
const RIM = { dir: v3.nrm([0.5, -0.2, 0.9]), rim: 1, th: 0.3, fr: 0.72, ramp: 'cloak', step: 4 };
// 카메라: 오른쪽(+z 앞)을 보는 인물을 그의 오른쪽 · 조금 앞 · 조금 위에서 본다
const CAMD = v3.nrm([-0.86, 0.16, 0.48]);

// 월드 재질: 두 톤 얼굴(살은 밝은 · 그늘 두 단 + 짙은 윤곽), 옷은 세 단
const WM = {
  skin: { ramp: 'skin', bands: [0.42], lift: 3 }, skinS: { ramp: 'skin', bands: [0.42], lift: 3 },
  coat: { ramp: 'cloth', bands: [0.3, 0.75], lift: 2 }, sleeve: { ramp: 'cloth', bands: [0.3, 0.75], lift: 2 }, pants: { ramp: 'cloth', bands: [0.3, 0.75], lift: 1 },
  boot: { ramp: 'leath', bands: [0.35, 0.8], lift: 1 }, leath: { ramp: 'leath', bands: [0.4], lift: 2 }, cloak: { ramp: 'cloak', bands: [0.3, 0.8], lift: 1 },
  iron: { ramp: 'iron', bands: [0.4], lift: 2 }, grip: { ramp: 'leath', bands: [0.4], lift: 2 }, gripBand: { ramp: 'leath', fn: () => ['leath', 1] },
  blade: { ramp: 'steel', bands: [0.3, 0.8], lift: 2, noShadow: 1 }, fuller: { ramp: 'steel', fn: () => ['steel', 5] },
  bladeHot: { ramp: 'ember', noShadow: 1, noRim: 1, fn: (c, s) => ['ember', s > 1 ? 5 : 4] },
};
function wmats(Cn) {
  const FM = require('./faces2').mats(Cn), M = Object.assign({}, FM, WM);
  // 얼굴 줄(눈썹 · 눈매 · 입)과 머리털은 짙은 한 단으로 모은다(14칸 머리에서는 점 하나 · 줄 하나)
  for (const k in FM) if (/hair|brow|beard|stub/i.test(k)) M[k] = { ramp: FM[k].ramp, bands: [0.45], lift: 2 };
  return M;
}

// 자세 → 그림 한 칸
function shot(P, o = {}) {
  const Cn = Object.assign({}, C[o.who || 'ulan'], SMALLHAIR[o.who || 'ulan'] || {}, o.C || {});
  const J = B.joints(P, DIM6), S = new Scene();
  B.ulanBody(S, J, P);
  buildHead(S, frame(J.head, J.Mh), Cn, Object.assign({}, EX[o.who || 'ulan'][o.ex || 'base'], o.E || {}), { noNeck: 1 });
  // 오른손 · 칼
  let sw = null;
  if (o.sword !== false) {
    const fore = v3.nrm(v3.sub(J.wrR, J.elR)), ax = v3.nrm(o.swd || [0, -0.35, 1]);
    const fz0 = v3.sub(fore, v3.mul(ax, v3.dot(fore, ax))), fz = v3.len(fz0) > 0.1 ? v3.nrm(fz0) : v3.nrm(v3.cross(ax, [1, 0, 0])), fy = v3.cross(fz, ax);
    const Fh = frame(J.wrR, [[ax[0], fy[0], fz[0]], [ax[1], fy[1], fz[1]], [ax[2], fy[2], fz[2]]]);
    B.fist(S, Fh, 'skin');
    const grip = Fh.p([0, -0.1, 0.34]), side = v3.nrm(v3.cross(ax, CAMD)), wide = v3.nrm(v3.cross(side, ax));
    const yv = v3.cross(ax, side);
    sw = B.sword(S, frame(grip, [[side[0], yv[0], ax[0]], [side[1], yv[1], ax[1]], [side[2], yv[2], ax[2]]]), { len: 3.4, w: 0.17, g0: 0.3, guard: 0.38, blade: o.hot ? 'bladeHot' : 'blade' });
  } else B.fist(S, B.handFrame(J, 'R', 90), 'skin');
  if (o.limpL) B.limpHand(S, B.handFrame(J, 'L', 0, 10), 'skin'); else B.fist(S, B.handFrame(J, 'L', -90), 'skin', { sc: 0.95 });
  if (o.cloak !== false) cloak(S, J, o.wind || 0);
  // 카메라(정사영): 화면 높이 o.h 칸 = o.h / PXH 머리
  const W = o.w || 96, H = o.h || 96, foot = o.foot || 4;
  const look = [o.cx || 0.3, (H / 2 - foot) / PXH, o.cz || 0.4];
  const cam = { W, H, ortho: H / PXH, at: look, pos: v3.add(look, v3.mul(CAMD, 30)) };
  if (o.roll) { const r = o.roll * Math.PI / 180, f = v3.mul(CAMD, -1), rr = v3.nrm(v3.cross(f, [0, 1, 0])), uu = v3.cross(rr, f); cam.up = v3.add(v3.mul(uu, Math.cos(r)), v3.mul(rr, Math.sin(r))); }
  const img = trace(S, cam, { tmax: 60 });
  // 실루엣 + 테빛(wrim.js): 몸은 어둡게, 앞쪽 위 가장자리에 불빛, 등 쪽 가장자리에 보랏빛
  const M = wmats(Cn);
  const g = rimShade(img, M, { warm: o.warm, cool: o.cool, warmK: o.warmK, coolK: o.coolK, org: [0, 3, 0],
    hot: (c, Mm) => Mm.fn && /^(bladeHot|fuller|gripBand)$/.test(c.m) ? Mm.fn(c, v3.dot(c.n, WR.WARM) > 0.3 ? 2 : 1) : null });
  const keep = (c) => /^(eye|iris|mouth|ember|wRim)/.test(c[0]) || (c[0] === 'skin' && c[1] >= 4) || (c[0] === 'steel' && c[1] >= 4);
  merge(g, W, H, 3, keep, 6); islands(g, W, H, 5, keep);
  // 눈: 빛을 향한 얼굴이면 눈에 빛점 하나(얼굴은 이것과 테빛 몇 칸이 전부다)
  if (o.eye !== false && !o.eyeShut) { const ep = img.C.proj(F2.frame(J.head, J.Mh).p([-0.12, 0.0, 0.33])), ex = Math.round(ep[0]), ey = Math.round(ep[1]);
    const c0 = ex >= 0 && ey >= 0 && ex < W && ey < H ? img.px[ey * W + ex] : null;
    if (c0 && /^skin/.test(c0.m)) g[ey * W + ex] = ['wRimW', o.eyeK == null ? 3 : o.eyeK]; }
  WR.rimClean(g, W, H);
  WR.rimOutline(g, W, H);
  const C2 = img.C, P2 = p => { const q = C2.proj(p); return [Math.round(q[0]), Math.round(q[1])]; };
  return { g, W, H, pts: { tip: sw ? P2(sw.tip) : null, hilt: sw ? P2(sw.base) : null, head: P2(J.head), hand: P2(J.wrR), knee: P2(J.knL), ear: P2(v3.add(J.head, F2.mv(J.Mh, [-0.45, 0.02, -0.05]))), foot: o.roll || o.bottom ? null : P2([0, 0, 0]) } };
}
// 망토: 등 뒤 두 어깨에서 늘어지는 얇은 천(바람 wind > 0 이면 뒤로 날린다)
function cloak(S, J, wind) {
  const base = [-0.55, -0.18, 0.2, 0.55].map(x => v3.add(J.chest, F2.mv(J.Mc, [x, 0.45, -0.5])));
  base.forEach((a, i) => {
    const wob = [0.06, -0.05, 0.04, -0.03][i];
    const p1 = v3.add(a, [0, -0.9 * K6, -0.25 - wind * 0.4]), p2 = v3.add(p1, [wob, -0.9 * K6 + wind * 0.3, -0.12 - wind * 0.6]), p3 = v3.add(p2, [wob, -0.7 * K6 + wind * 0.3, -0.05 - wind * 0.6]);
    const pts = [a, p1, p2, p3];
    for (let k = 0; k + 1 < pts.length; k++) { const A = pts[k], Bp = pts[k + 1], z = v3.nrm(v3.sub(Bp, A)), x = v3.nrm(v3.cross([0, 0, 1], z)), y = v3.cross(z, x);
      S.box(v3.lerp(A, Bp, 0.5), [[0.3, 0.32, 0.26][k], 0.05, v3.len(v3.sub(Bp, A)) / 2 + 0.05], 'cloak', { M: [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]], rr: 0.03, k: 0.06 }); }
  });
}

// ---------- 자세 표(몸 좌표: +x 그의 왼쪽 · +z 앞 · 화면 오른쪽) ----------
const STAND = { at: [0, 3.75 * K6, 0], lean: 4, twist: -8, side: 0, sideC: 0, head: [6, 0, 0] };
const P = (o) => Object.assign({}, STAND, o);
const LEG = (rt, rs, lt, ls) => ({ legR: { t: rt, s: rs, foot: [0, -0.15, 1] }, legL: { t: lt, s: ls, foot: [0, -0.15, 1] } });
const POSES = {
  idle: [0, 1].map(b => P(Object.assign({ at: [0, 3.75 * K6 - b * 0.04, 0], lean: 6 + b, head: [8, 2 + b * 2, 0],
    armR: { u: [-0.25, -1, 0.35], f: [-0.1, -0.5, 1] }, armL: { u: [0.2, -1, -0.1], f: [0.1, -1, 0.3] } }, LEG([-0.05, -1, 0.25], [0, -1, -0.05], [0.08, -1, -0.28], [0.05, -1, -0.2])))),
  walk: [0, 1, 2, 3].map(k => { const a = k / 4 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    return P(Object.assign({ at: [0, 3.75 * K6 - Math.abs(c) * 0.06, 0], lean: 8, twist: -8 + s * 6, head: [8, 0, 0],
      armR: { u: [-0.25, -1, 0.35], f: [-0.1, -0.45, 1] }, armL: { u: [0.2, -1, -0.35 * s], f: [0.1, -1, 0.2 - 0.3 * s] } },
      LEG([0, -1, 0.5 * s], [0, -1, 0.5 * s - 0.45 * Math.max(0, -c)], [0, -1, -0.5 * s], [0, -1, -0.5 * s - 0.45 * Math.max(0, c)]))); }),
};
const LIMP_L = { u: [0.12, -1, 0.05], f: [0.06, -1, 0.1], shrug: [0, -0.1, 0] };
const mk = (base, over) => P(Object.assign({}, base, over));
const ID = POSES.idle[0];
Object.assign(POSES, {
  idle1: POSES.idle.map(p => mk(p, { armL: LIMP_L, sideC: -4, head: [10, 3, -3] })),
  walk1: POSES.walk.map(p => mk(p, { armL: LIMP_L, sideC: -4, lean: 10 })),
  talk: [mk(ID, { head: [2, 4, 0], armR: { u: [-0.25, -1, 0.2], f: [-0.1, -0.8, 0.8] } })],
  // 공격(두 손 · 오른손 주): 들어 올림 → 내려 벰 → 끝
  atk: [
    mk(ID, { lean: -4, twist: -24, head: [4, 6, 0], armR: { u: [-0.4, 0.5, -0.6], f: [0, 0.9, 0.3] }, armL: { u: [0.3, -0.8, 0.3], f: [0, -0.6, 0.8] }, ...LEG([-0.1, -1, 0.35], [0, -1, 0], [0.1, -1, -0.35], [0, -1, -0.3]) }),
    mk(ID, { lean: 20, twist: 14, at: [0, 3.75 * K6 - 0.25, 0.2], head: [14, -4, 0], armR: { u: [-0.2, -0.1, 1], f: [0, -0.15, 1] }, armL: { u: [0.25, -0.5, 0.6], f: [-0.3, -0.2, 1] }, ...LEG([-0.1, -0.85, 0.7], [0, -1, -0.05], [0.1, -0.9, -0.5], [0, -1, -0.6]) }),
    mk(ID, { lean: 26, twist: 22, at: [0, 3.75 * K6 - 0.35, 0.3], head: [18, -6, 0], armR: { u: [-0.2, -0.8, 0.6], f: [0, -1, 0.4] }, armL: { u: [0.2, -0.9, 0.4], f: [-0.2, -0.8, 0.6] }, ...LEG([-0.1, -0.8, 0.75], [0, -1, -0.1], [0.1, -0.9, -0.55], [0, -1, -0.6]) }),
  ],
  // 받아내기(완벽): 칼을 세워 앞에서 비스듬히
  parry: [mk(ID, { lean: -2, twist: 6, at: [0, 3.75 * K6 - 0.15, 0], head: [4, 0, 0], armR: { u: [-0.25, -0.4, 0.8], f: [0.1, 0.4, 0.9] }, armL: { u: [0.3, -0.6, 0.6], f: [-0.4, 0.3, 0.8] }, ...LEG([-0.1, -0.9, 0.45], [0, -1, -0.1], [0.1, -0.9, -0.4], [0, -1, -0.4]) })],
  // 버티기: 무릎을 굽혀 칼을 가로로 받친다(두 프레임 떨림)
  brace: [0, 1].map(b => mk(ID, { lean: 12 + b * 2, at: [0, 3.75 * K6 - 0.55 - b * 0.04, 0], head: [16, 0, 0], armR: { u: [-0.35, -0.3, 0.85], f: [0.15, 0.6, 0.7] }, armL: { u: [0.35, -0.3, 0.8], f: [-0.3, 0.6, 0.7] }, ...LEG([-0.1, -0.6, 0.8], [0, -1, -0.3], [0.1, -0.7, -0.6], [0, -1, -0.5]) })),
  hit: [mk(ID, { lean: -18, twist: -10, at: [-0, 3.75 * K6 - 0.1, -0.2], head: [-20, 8, 6], armR: { u: [-0.4, -0.6, -0.5], f: [-0.2, -0.6, 0.6] }, armL: { u: [0.6, -0.3, -0.4], f: [0.5, 0.2, -0.3] }, ...LEG([-0.1, -1, 0.3], [0, -1, 0], [0.1, -1, -0.45], [0, -1, -0.2]) })],
  // 구르기: 몸을 공처럼 말고 카메라를 돌려 한 바퀴(그림을 돌리지 않고 다시 비춘다)
  roll: [0, 1, 2, 3].map(() => mk(ID, { lean: 60, at: [0, 2.0, 0], head: [40, 0, 0], armR: { u: [-0.3, -0.5, 0.8], f: [0, 0.3, 1] }, armL: { u: [0.3, -0.6, 0.7], f: [0, 0.2, 1] }, ...LEG([-0.15, 0.3, 1], [0, -1, -0.3], [0.15, 0.2, 1], [0, -1, -0.35]) })),
  down: [mk(ID, { lean: 0, head: [-10, 20, 0], armR: { u: [-0.7, 0.45, 0.35], f: [-0.4, 0.9, 0.2] }, armL: { u: [0.5, -0.8, -0.3], f: [0.3, -1, 0.3] }, ...LEG([-0.1, -1, 0.2], [0, -1, 0.3], [0.15, -1, -0.15], [0, -1, 0.2]) })],
  // 절뚝임: 왼다리를 끈다(체중이 오른다리에 오래 머문다)
  limp: [0, 1, 2, 3].map(k => { const s = [0.35, 0.1, -0.2, 0.05][k]; return mk(ID, { lean: 12, sideC: -6, side: 4 - k, head: [12, 0, -4], at: [0, 3.75 * K6 - [0.02, 0.08, 0.04, 0.1][k], 0], armR: { u: [-0.25, -1, 0.35], f: [-0.1, -0.45, 1] }, armL: LIMP_L, ...LEG([0, -1, s], [0, -1, s - 0.1], [0.12, -1, -0.15 + s * 0.3], [0.05, -1, -0.45]) }); }),
});
const SPEC = {
  ulan_idle: { pose: 'idle', fps: 3, swd: [0, -0.5, 1] },
  ulan_walk: { pose: 'walk', fps: 8, swd: [0, -0.5, 1] },
  ulan_idle1: { pose: 'idle1', fps: 3, swd: [0, -0.6, 1], limpL: 1 },
  ulan_walk1: { pose: 'walk1', fps: 8, swd: [0, -0.6, 1], limpL: 1 },
  ulan_talk: { pose: 'talk', fps: 1, swd: [0, -1, 0.35] },
  ulan_atk: { pose: 'atk', fps: 12, w: 170, h: 140, swdF: [[0.2, 0.85, -0.5], [0.45, -0.05, 1], [0.3, -0.75, 0.6]], hotF: [0, 1, 0] },
  ulan_atk1: { pose: 'atk', fps: 10, w: 170, h: 140, swdF: [[0.2, 0.85, -0.5], [0.45, -0.05, 1], [0.3, -0.75, 0.6]], limpL: 1 },
  ulan_parry: { pose: 'parry', fps: 1, h: 130, swd: [0, 1, 0.35], hot: 1 },
  ulan_brace: { pose: 'brace', fps: 10, swd: [0.1, 0.25, 1] },
  ulan_block: { pose: 'brace', fps: 6, swd: [0.1, 0.25, 1] },
  ulan_hit: { pose: 'hit', fps: 1, swd: [0, -0.3, -1], brow: 1, eyeShut: 1 },
  ulan_roll: { pose: 'roll', fps: 12, swd: [0, -0.2, -1], rollF: [0, 90, 180, 270], bottom: 1, cloak: false, sword: false },
  ulan_down: { pose: 'down', fps: 1, w: 150, swd: [-0.35, 0.94, -0.1], roll: 90, eyeShut: 1 },
  ulan_limp: { pose: 'limp', fps: 4, swd: [0, -1, 0.5], limpL: 1 },
};
function grid(fr) { // 글자 표로(램프 'w2_'를 core에 올린다)
  const core = require('./core');
  for (const m in R2) if (!core.RAMPS['w2_' + m]) core.RAMPS['w2_' + m] = R2[m];
  const { W, H, g } = fr, rows = [];
  for (let y = 0; y < H; y++) { let r = ''; for (let x = 0; x < W; x++) { const c = g[y * W + x]; r += c ? core.chOf('w2_' + c[0], Math.max(0, Math.min(R2[c[0]].length - 1, c[1]))) : '.'; } rows.push(r); }
  return rows;
}
// 프레임 묶음 → 표 항목(빈 테두리를 깎고 ax · ay · 점을 그 칸으로 옮긴다)
function pack(frames, fps, ground) {
  // ground: 장마다 맨 아래 칸을 같은 바닥에 붙인다(구르기 · 도는 장이 공중에 뜨지 않게)
  if (ground) { const bot = f => { for (let y = f.H - 1; y >= 0; y--) for (let x = 0; x < f.W; x++) if (f.g[y * f.W + x]) return y; return f.H - 1; }, B = Math.max(...frames.map(bot));
    frames = frames.map(f => { const d = B - bot(f); if (!d) return f; const g = new Array(f.W * f.H).fill(0); for (let y = 0; y + d < f.H; y++) for (let x = 0; x < f.W; x++) g[(y + d) * f.W + x] = f.g[y * f.W + x];
      const pts = {}; for (const k in f.pts) pts[k] = f.pts[k] ? [f.pts[k][0], f.pts[k][1] + d] : f.pts[k]; return Object.assign({}, f, { g, pts }); }); }
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (const f of frames) for (let y = 0; y < f.H; y++) for (let x = 0; x < f.W; x++) if (f.g[y * f.W + x]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  const W = x1 - x0 + 1, H = y1 - y0 + 1, F0 = frames[0];
  let fx = F0.pts.foot; if (!fx) { const r = y1; let a = 1e9, b = -1; for (let x = x0; x <= x1; x++) if (F0.g[r * F0.W + x]) { a = Math.min(a, x); b = Math.max(b, x); } fx = [Math.round((a + b) / 2), y1 + 1]; }
  const out = { w: W, h: H, ax: fx[0] - x0, ay: fx[1] - y0, fps, px: 2, f: [] };
  for (const f of frames) { const sub = { W, H, g: [] }; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) sub.g.push(f.g[(y + y0) * f.W + x + x0]); out.f.push(grid(sub)); }
  for (const k of ['tip', 'hilt', 'head', 'hand', 'knee', 'ear']) if (frames.some(f => f.pts[k])) out[k] = frames.map(f => f.pts[k] ? [f.pts[k][0] - x0, f.pts[k][1] - y0] : null);
  out._raw = frames.map(f => ({ W: f.W, H: f.H, g: f.g, x0, y0, w: W, h: H }));
  return out;
}
function build(only) {
  const out = {};
  const R = require('./rift2').build();
  for (const k in R) { if (only && !only.includes(k)) continue; const r = R[k]; out[k] = { w: r.W, h: r.H, ax: r.ax, ay: r.ay, fps: 6, px: 2, f: r.frames.map(g => grid({ W: r.W, H: r.H, g })), _raw: r.frames.map(g => ({ W: r.W, H: r.H, g, x0: 0, y0: 0, w: r.W, h: r.H })) }; }
  for (const k in SPEC) { if (only && !only.includes(k)) continue; const s = SPEC[k]; out[k] = pack(POSES[s.pose].map((p, i) => shot(p, Object.assign({}, s, s.swdF ? { swd: s.swdF[i] } : {}, s.hotF ? { hot: s.hotF[i] } : {}, s.rollF ? { roll: s.rollF[i] } : {}))), s.fps, s.bottom); }
  return out;
}
let CACHE = null;
function sprites() { if (!CACHE) { CACHE = build(); for (const k in CACHE) delete CACHE[k]._raw; } return CACHE; }

// 표에 넣을 것: 그림 + 잃은 귀 · 다리 판(pose:1). 귀는 먼 쪽(왼쪽)이라 옆 ¾에서 보이지 않으므로 같은 그림, 다리를 잃으면 절뚝임
function sprites2() {
  const S = Object.assign({}, sprites()), V = {};
  for (const b of ['idle', 'walk', 'idle1', 'walk1']) {
    V['ulan_' + b + '_ne'] = Object.assign({}, S['ulan_' + b], { pose: 1 });
    const lp = S.ulan_limp, sub = /idle/.test(b) ? [0, 2] : [0, 1, 2, 3], pick = a => a && sub.map(i => a[i]);
    const L = { w: lp.w, h: lp.h, ax: lp.ax, ay: lp.ay, fps: /idle/.test(b) ? 2 : 4, px: 2, pose: 1, f: pick(lp.f) };
    for (const k of ['tip', 'hilt', 'head', 'hand', 'knee', 'ear']) if (lp[k]) L[k] = pick(lp[k]);
    V['ulan_' + b + '_nl'] = L; V['ulan_' + b + '_nel'] = L;
  }
  V.rift = S.rift_r1;
  return Object.assign(S, V);
}
module.exports = { shot, POSES, SPEC, build, sprites, sprites2, PXH, DIM6 };

if (require.main === module) {
  const fs = require('fs'), { png } = require('./core'), dir = process.argv[2] || '.', only = process.argv[3] ? process.argv[3].split(',') : null;
  fs.mkdirSync(dir, { recursive: true });
  const t0 = Date.now(), S = build(only), bg = [24, 20, 30];
  // 한 장 모음: 1× 줄 + 3× 줄
  let tw = 0, th = 0; const items = [];
  for (const k in S) { const s = S[k]; for (let i = 0; i < s.f.length; i++) { const r = s._raw[i]; items.push({ k, i, r }); tw += r.w + 6; th = Math.max(th, r.h); } }
  const Wt = Math.max(tw * 3, 64), Ht = th + 8 + th * 3 + 8, buf = Buffer.alloc(Wt * Ht * 4);
  for (let i = 0; i < Wt * Ht; i++) { buf[i * 4] = bg[0]; buf[i * 4 + 1] = bg[1]; buf[i * 4 + 2] = bg[2]; buf[i * 4 + 3] = 255; }
  let cx = 0, cx3 = 0;
  for (const it of items) { const r = it.r;
    for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const c = r.g[(y + r.y0) * r.W + x + r.x0]; if (!c) continue; const rgb = F2.hexRGB(R2[c[0]][Math.max(0, Math.min(R2[c[0]].length - 1, c[1]))]);
      const put = (X, Y) => { if (X < 0 || Y < 0 || X >= Wt || Y >= Ht) return; const j = (Y * Wt + X) * 4; buf[j] = rgb[0]; buf[j + 1] = rgb[1]; buf[j + 2] = rgb[2]; };
      put(cx + x, 4 + th - r.h + y); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) put(cx3 + x * 3 + a, th + 8 + (th - r.h + y) * 3 + b); }
    cx += r.w + 6; cx3 += (r.w + 6) * 3; }
  fs.writeFileSync(dir + '/world2_sheet.png', png(Wt, Ht, buf));
  console.log('sprites', Object.keys(S).map(k => k + ' ' + S[k].w + 'x' + S[k].h + '×' + S[k].f.length).join(' · '), ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
