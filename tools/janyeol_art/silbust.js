'use strict';
// 잔열 대사 흉상 — 80×80 · 실루엣 + 테빛 + 눈의 빛 한 점(sil.js · silcu.js의 옆얼굴 틀).
//   node tools/janyeol_art/silbust.js 출력폴더   → 흉상 모음 PNG(1배 · 3배)
//
// 말하는 사람마다 뒤에 그 사람의 빛깔로 둥근 뒷빛(불 = 울란 · 이벨 · 동료들, 찬빛 = 요르, 보라 = 단장 · 균열)을 깔고
// 오른쪽(대사 쪽)을 보는 옆얼굴의 검은 덩어리에 테를 긋는다. 장 0 = 평소 · 1 = 말함(입이 열린다) · 나머지는 옛 장 이름 그대로.
const { Sil, review, savePng, panel } = require('./sil');
const { head, eye, mouth, brow, lightUp } = require('./silcu');
const W = 80, H = 80;

// 사람 표: 머리 모양 · 빛깔 · 뒷빛
const WHO = {
  ulan: { who: 'ulan', hair: 'short', hr: 'hairK', beard: 'short', cloth: 'cloak', ear: 1, light: 'fire' },
  ulan_old: { who: 'ulan', hair: 'short', hr: 'hairW', beard: 'short', br: 'hairW', cloth: 'cloak', ear: 1, light: 'fire', tilt: 0.1 },
  ulan_fire: { who: 'ulan', hair: 'short', hr: 'hairK', beard: 'short', cloth: 'cloak', ear: 1, light: 'fire', hot: 1 },
  ibel: { who: 'ibel', hair: 'messy', hr: 'hairR', cloth: 'dress', ear: 1, light: 'fire', u: 44, y: 38 },
  ibel_cry: { who: 'ibel', hair: 'messy', hr: 'hairR', cloth: 'dress', ear: 1, light: 'fire', u: 44, y: 38, tilt: 0.14 },
  ibel_old: { who: 'ibelA', hair: 'long', hr: 'hairR', cloth: 'leath', nose: -0.03, light: 'fire' },
  yor: { who: 'yor', hair: 'short', hr: 'hairL', cloth: 'coatR', ear: 1, light: 'cold' },
  yor_old: { who: 'yor', hair: 'short', hr: 'hairW', beard: 'short', br: 'hairW', cloth: 'coatR', ear: 1, light: 'cold', tilt: 0.1 },
  boss: { who: 'boss', hair: 'short', hr: 'hairW', beard: 'big', br: 'hairW', cloth: 'leath', ear: 1, light: 'rift' },
  boss_eyes: { who: 'boss', hair: 'short', hr: 'hairW', beard: 'big', br: 'hairW', cloth: 'leath', ear: 1, light: 'rift' },
  noin: { who: 'noin', hair: 'hood', hr: 'robe', beard: 'long', br: 'hairW', cloth: 'robe', light: 'fire', mark: 1 },
  guest: { who: 'noin', hair: 'hood', hr: 'cloth', cloth: 'cloth', light: 'cold' },
  mira: { who: 'mira', hair: 'long', hr: 'hairB', cloth: 'cloak', nose: -0.03, light: 'rift' },
  dorn: { who: 'dorn', hair: 'short', hr: 'hairL', beard: 'big', br: 'hairL', cloth: 'leath', ear: 1, light: 'fire' },
  fei: { who: 'fei', hair: 'curly', hr: 'hairL', cloth: 'cloth', ear: 1, nose: -0.04, light: 'fire', u: 44, y: 38 },
  guard: { who: 'ulan', hair: 'hood', hr: 'iron', cloth: 'iron', light: 'cold' },
};
const LIGHT = {
  fire: { bg: ['leath', 4, 1], key: { ramp: 'leath', top: 6, mat: 1 }, gl: ['ember', 5], lid: ['skin', 3] },
  cold: { bg: ['snow', 3, 1], key: { ramp: 'snow', top: 4 }, gl: ['snow', 6], lid: ['snow', 3] },
  rift: { bg: ['rift', 3, 1], key: { ramp: 'rift', top: 5 }, gl: ['rift', 6], lid: ['rift', 3] },
};
// 장 → 표정: 입(shut/open/grin/smile) · 눈(open/narrow/closed/wide/down) · 눈물 · 고개
const EXP = {
  '': { m: 'shut', e: 'open', b: 'flat' }, talk: { m: 'open', e: 'open', mo: 0.03, b: 'flat' }, grit: { m: 'grin', e: 'narrow', b: 'anger', eb: 0.02 }, pain: { m: 'open', e: 'closed', mo: 0.02, tl: 0.12, b: 'sad' },
  grin: { m: 'grin', e: 'narrow', b: 'flat' }, eyes: { m: 'shut', e: 'wide', b: 'up' }, cry: { m: 'shut', e: 'down', tear: 1, tl: 0.12, b: 'sad', eb: -0.02 }, crytalk: { m: 'open', e: 'down', tear: 1, mo: 0.03, tl: 0.12, b: 'sad', eb: -0.02 },
  shout: { m: 'open', e: 'wide', mo: 0.07, tl: -0.1, b: 'anger', eb: 0.02 }, smile: { m: 'smile', e: 'narrow', b: 'sad' }, nod: { m: 'shut', e: 'down', tl: 0.18, b: 'flat' }, alive: { m: 'smile', e: 'open', warm: 1, b: 'flat' },
  shut: { m: 'shut', e: 'closed', tl: 0.1, b: 'flat' }, warm: { m: 'smile', e: 'open', warm: 1, b: 'sad' }, fear: { m: 'open', e: 'wide', mo: 0.03, b: 'up', eb: -0.02 },
};
function bust(who, fn) {
  const w = WHO[who], L = LIGHT[w.light], x = EXP[fn] || EXP[''], warm = x.warm || w.hot;
  const p = new Sil(W, H, { S: 1, nr: 2 });
  p.fill(['rock', 1]);
  // 뒷빛 원판(그 사람의 빛깔) — 머리 뒤 · 조금 왼쪽
  const bg = warm && w.light !== 'fire' ? ['leath', 4, 1] : L.bg;
  p.soft(30, 30, 40, bg[0], bg[1] - 1 + (w.hot ? 1 : 0), { k0: 0.7 });
  const u = w.u || 45;
  const h = head(p, { x: 36, y: w.y || 39, u, f: 1, who: w.who, eb: x.eb || 0, tilt: (w.tilt || 0) + (x.tl || 0), m: x.mo || 0, hair: w.hair, hr: w.hr, beard: w.beard, br: w.br, cloth: w.cloth, ear: w.ear });
  const key = Object.assign({ d: [1, -0.25], w: 2.2, w2: 4, mid: 2, dim: 0, cut: 0.15, fdim: 2 }, warm && w.light !== 'fire' ? { ramp: 'leath', top: 5, mat: 1 } : L.key);
  lightUp(p, { key, back: { d: [-1, -0.5], ramp: bg[0], top: bg[1] - 1, w: 1.2, dim: 0, outer: 1, cut: 0.4 } });
  const gl = warm && w.light !== 'fire' ? ['ember', 5] : L.gl, lid = warm && w.light !== 'fire' ? ['skin', 3] : L.lid;
  if (w.hair !== 'hood') brow(p, h, x.b || 'flat', lid, { w: 0.06 });
  eye(p, h, x.e, gl, { lid, tear: x.tear ? ['snow', 5] : null, k: 2 });
  mouth(p, h, x.m, { lip: lid, teeth: lid[0] === 'skin' ? ['skin', 5] : [lid[0], 5], k: 2 });
  if (w.mark) { const q = h.T([0.24, -0.5]); p.stamp(q[0] - 1.5, q[1] - 1, ['.r.', 'rwr', '.r.'], { r: ['redeye', 2], w: ['redeye', 4] }); }
  p.clean(1); return p;
}
// 균열: 얼굴이 없다 — 찢긴 틈 하나가 입처럼 열린다(talk = 더 벌어짐)
function riftBust(fn) {
  const p = new Sil(W, H, { S: 1 }); p.fill(['rift', 1]); const o = fn === 'talk' ? 1 : 0;
  p.soft(40, 40, 40, 'rift', 2, { k0: 0.6 });
  p.each((x, y) => { const dx = (x - 40) / 30, top = 40 - (1 - dx * dx) * (5 + o * 6), bot = 40 + (1 - dx * dx) * (3 + o * 5); if (Math.abs(dx) > 1) return;
    if (y > top && y < bot) return ['rift', y - top < 1.5 || bot - y < 1.5 ? 5 : Math.abs(dx) < 0.07 ? 6 : Math.abs(dx) < 0.3 ? 4 : 3]; if (y > top - 2 && y <= top) return ['rift', 0]; });
  p.stamp(38, 38, ['.a.', 'aba', '.a.'], { a: ['rift', 5], b: ['rift', 6] });
  return p;
}
const FN = { ulan: ['', 'talk', 'grit', 'pain'], ulan_old: ['', 'talk'], ulan_fire: ['', 'talk', ''], ibel: ['', 'talk', 'cry', 'crytalk', 'shout', 'smile'], ibel_cry: ['cry', 'talk'], ibel_old: ['', 'talk'],
  yor: ['', 'talk', 'grin'], yor_old: ['', 'talk'], boss: ['', 'talk', 'eyes'], boss_eyes: ['', 'talk'], noin: ['', 'talk'], guest: ['', 'talk'], mira: ['', 'talk', 'nod', 'alive'],
  dorn: ['', 'talk', 'shut', 'alive'], fei: ['', 'talk', 'cry', 'warm'], guard: ['', 'talk', 'fear'] };
function build() {
  const o = {};
  for (const [k, fn] of Object.entries(FN)) o['bust_' + k] = panel(fn.map(f => bust(k, k === 'ibel_cry' && f === 'talk' ? 'crytalk' : f)), fn, 1, { fps: 2 });
  o.bust_rift = panel(['', 'talk', ''].map(riftBust), ['', 'talk', ''], 1, { fps: 2 });
  for (const v of Object.values(o)) { v.ax = 40; v.ay = 80; }
  return o;
}
module.exports = { build, bust };
if (require.main === module) {
  const out = process.argv[2] || '.'; require('fs').mkdirSync(out, { recursive: true });
  const list = []; for (const [k, fn] of Object.entries(FN)) fn.forEach(f => list.push({ name: k + '_' + (f || '0'), p: bust(k, f) }));
  list.push({ name: 'rift_0', p: riftBust('') }, { name: 'rift_talk', p: riftBust('talk') });
  // 모음: 1배 줄 + 3배 줄
  const core = require('./core'), cols = 10, rows = Math.ceil(list.length / cols), k = 3, TW = cols * (W * k + 4), TH = rows * (H * k + 4);
  const buf = Buffer.alloc(TW * TH * 4);
  list.forEach(({ p }, i) => { const c = p.rgba(), ox = (i % cols) * (W * k + 4), oy = ((i / cols) | 0) * (H * k + 4);
    for (let y = 0; y < H * k; y++) for (let x = 0; x < W * k; x++) c.copy(buf, ((oy + y) * TW + ox + x) * 4, (((y / k) | 0) * W + ((x / k) | 0)) * 4, (((y / k) | 0) * W + ((x / k) | 0)) * 4 + 4); });
  require('fs').writeFileSync(out + '/busts_3x.png', core.png(TW, TH, buf));
  console.log(list.map(l => l.name).join(' '));
}
