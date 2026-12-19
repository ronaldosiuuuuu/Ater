'use strict';
// loads ui/data/janyeol-spr.js like the game does, checks every sprite, renders contact sheets + a test scene.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { png, hex } = require('./core');
const FILE = path.resolve(__dirname, '..', '..', 'ui', 'data', 'janyeol-spr.js'), OUTD = process.env.JY_ART_OUT || path.join(require('os').tmpdir(), 'janyeol_art'); fs.mkdirSync(OUTD, { recursive: true });
const src = fs.readFileSync(FILE, 'utf8');
if (/Math\.random/.test(src)) throw new Error('Math.random in sprite file');
const ctx = { UI: {} }; vm.createContext(ctx); vm.runInContext(src, ctx);
const keys = Object.keys(ctx).filter(k => k !== 'UI'); if (keys.length) throw new Error('extra globals: ' + keys);
const T = ctx.UI.jySpr; if (!T || !T.pal || !T.S) throw new Error('UI.jySpr missing');
const MIN = { ulan_idle: 2, ulan_walk: 4, ulan_atk: 3, ulan_atk1: 3, ulan_roll: 4, ulan_hit: 1, ulan_down: 1, ulan_talk: 1, ulan_idle1: 2, ulan_walk1: 4,
  ibel_idle: 2, ibel_shout: 2, yor_idle: 2, yor_draw: 3, yor_shoot: 2, yor_smile: 1, mira_still: 1, dorn_still: 1, fei_still: 1, boss_still: 1, priest_down: 1,
  rift: 4, arrow: 1, ember: 3, knot: 3, blade_glow: 3, cave_back: 1, cave_floor: 1, mine_cart: 1, torch_wall: 3,
  ibel_point: 2, yor_smile_old: 1, priest_fall: 3, blade_broken: 1, blade_tip: 4, stars_ceiling: 3, bust_ulan: 2, bust_ibel: 2, bust_yor: 2, bust_yor_old: 2, bust_boss: 2, bust_noin: 2 };
let bad = 0; const err = m => { bad++; console.log('FAIL', m); };
for (const c in T.pal) { if (c.length !== 1 || c === '.' || c === ' ' || c === "'" || c === '\\') err('pal key ' + c); if (!/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(T.pal[c])) err('pal colour ' + c); }
for (const n in MIN) {
  const s = T.S[n]; if (!s) { err('missing ' + n); continue; }
  if (!(s.f.length >= MIN[n])) err(`${n}: ${s.f.length} frames < ${MIN[n]}`);
  for (const k of ['w', 'h', 'ax', 'ay', 'fps']) if (typeof s[k] !== 'number') err(`${n}.${k}`);
  s.f.forEach((f, i) => {
    if (f.length !== s.h) err(`${n}[${i}] rows ${f.length} != h ${s.h}`);
    f.forEach((r, y) => { if (r.length !== s.w) err(`${n}[${i}] row ${y} len ${r.length} != w ${s.w}`); for (const c of r) if (c !== '.' && !T.pal[c]) err(`${n}[${i}] unknown char ${c}`); });
    if (!f.some(r => /[^.]/.test(r))) err(`${n}[${i}] empty frame`);
  });
  for (const m of ['tip', 'wrist', 'nock', 'head', 'flame', 'heart']) if (s[m] && s[m].length !== s.f.length) err(`${n}.${m} length`);
  // seamless tiles
  if (n === 'cave_back' || n === 'cave_floor') { /* tiling judged by eye on the scene */ }
}
for (const n in T.S) if (!MIN[n]) console.log('extra sprite', n);
console.log(bad ? `${bad} problems` : `OK: ${Object.keys(T.S).length} sprites, ${Object.keys(T.pal).length} colours, ${src.length} bytes`);

// ---------- drawing ----------
const C = {}; for (const k in T.pal) C[k] = hex(T.pal[k].slice(0, 7)); // 반투명 빛깔(#rrggbbaa)은 시트에서 불투명으로
function canvas(W, H, bg) { const b = Buffer.alloc(W * H * 4); const B = hex(bg); for (let i = 0; i < W * H; i++) { b[i * 4] = B[0]; b[i * 4 + 1] = B[1]; b[i * 4 + 2] = B[2]; b[i * 4 + 3] = 255; } return { W, H, b }; }
function blit(cv, s, fi, x, y, o = {}) { // x,y = anchor position; flip; dim (0..1 toward black); sc
  const f = s.f[fi % s.f.length], sc = o.sc || 1;
  f.forEach((r, yy) => { for (let xx = 0; xx < r.length; xx++) { const ch = r[xx]; if (ch === '.') continue; let c = C[ch]; if (o.dim) c = c.map(v => Math.round(v * (1 - o.dim) + (o.tint ? o.tint : 0))); const px = o.flip ? (s.w - 1 - xx) : xx; const X = x + (px - (o.flip ? s.w - s.ax : s.ax)) * sc, Y = y + (yy - s.ay) * sc;
    for (let a = 0; a < sc; a++) for (let b2 = 0; b2 < sc; b2++) { const X2 = X + b2, Y2 = Y + a; if (X2 < 0 || Y2 < 0 || X2 >= cv.W || Y2 >= cv.H) continue; const i = (Y2 * cv.W + X2) * 4; cv.b[i] = c[0]; cv.b[i + 1] = c[1]; cv.b[i + 2] = c[2]; } } });
}
function scale(cv, k) { const o = canvas(cv.W * k, cv.H * k, '#000000'); for (let y = 0; y < o.H; y++) for (let x = 0; x < o.W; x++) { const i = ((y / k | 0) * cv.W + (x / k | 0)) * 4, j = (y * o.W + x) * 4; o.b[j] = cv.b[i]; o.b[j + 1] = cv.b[i + 1]; o.b[j + 2] = cv.b[i + 2]; o.b[j + 3] = 255; } return o; }
const save = (cv, f) => fs.writeFileSync(path.join(OUTD, f), png(cv.W, cv.H, cv.b));

// contact sheets at 4x: each sprite a row, frames side by side, 1x copies at the left
function sheetOf(names, file, sc) {
  sc = sc || 4; const pad = 6;
  const rows = names.map(n => T.S[n]);
  const W = Math.max(...rows.map(s => (s.w + 2) * s.f.length + pad * 2 + (s.w * sc + pad) * s.f.length)) + pad;
  const H = rows.reduce((a, s) => a + s.h * sc + pad * 2, 0);
  const cv = canvas(W, H, '#0d0a12'); let y = pad;
  for (const s of rows) {
    let x = pad; for (let i = 0; i < s.f.length; i++) { blit(cv, s, i, x + s.ax, y + s.ay); x += s.w + 2; }
    x += pad;
    for (let i = 0; i < s.f.length; i++) { for (let yy = 0; yy < s.h * sc; yy++) for (let xx = 0; xx < s.w * sc; xx++) { const j = ((y + yy) * W + x + xx) * 4; cv.b[j] = 24; cv.b[j + 1] = 19; cv.b[j + 2] = 30; } blit(cv, s, i, x + s.ax * sc, y + s.ay * sc, { sc }); x += s.w * sc + pad; }
    y += s.h * sc + pad * 2;
  }
  save(cv, file);
}
sheetOf(['ulan_idle', 'ulan_walk', 'ulan_talk', 'ulan_hit', 'ulan_down'], 'sheet_ulan_a.png');
sheetOf(['ulan_atk', 'ulan_roll'], 'sheet_ulan_b.png', 3);
sheetOf(['ulan_idle1', 'ulan_walk1', 'ulan_atk1'], 'sheet_ulan_c.png', 3);
sheetOf(['yor_idle', 'yor_draw', 'yor_shoot', 'yor_smile'], 'sheet_yor.png');
sheetOf(['ibel_idle', 'ibel_shout', 'mira_still', 'dorn_still', 'fei_still', 'boss_still', 'priest_down'], 'sheet_cast.png');
sheetOf(['rift', 'arrow', 'ember', 'knot', 'blade_glow', 'blade_broken', 'blade_tip', 'stars_ceiling', 'torch_wall', 'mine_cart', 'cave_floor', 'cave_back'], 'sheet_fx.png');
sheetOf(['bust_ulan', 'bust_ibel', 'bust_yor', 'bust_yor_old', 'bust_boss', 'bust_noin'], 'sheet_busts.png', 4);
sheetOf(['ulan_roll', 'ibel_point', 'yor_smile_old', 'priest_fall'], 'sheet_new.png', 4);

// ---------- composed test scene (360 x 200, ground at y = 176), shown at 3x ----------
const S = T.S, W = 360, H = 200, G = 176;
const sc = canvas(W, H, '#0d0a12');
for (let y = 0; y < G; y += 32) for (let x = 0; x < W; x += 32) blit(sc, S.cave_back, 0, x, y);
for (const x of [52, 170, 300]) blit(sc, S.torch_wall, 0, x, 96);
blit(sc, S.rift, 1, 186, 64);
// frozen company in the back row (dimmed a little for depth), the captain in the middle
blit(sc, S.dorn_still, 0, 132, G - 6, { dim: 0.25 }); blit(sc, S.mira_still, 0, 152, G - 6, { dim: 0.25 });
blit(sc, S.boss_still, 0, 186, G - 6, { dim: 0.2 }); blit(sc, S.fei_still, 0, 228, G - 6, { dim: 0.25 });
for (let x = 0; x < W; x += 32) blit(sc, S.cave_floor, 0, x, G - 4);
blit(sc, S.mine_cart, 0, 30, G + 2); blit(sc, S.priest_down, 0, 160, G + 2);
blit(sc, S.ibel_idle, 0, 70, G + 2);
blit(sc, S.ulan_idle, 0, 130, G + 2);
blit(sc, S.yor_draw, 2, 262, G + 2, { flip: true });
blit(sc, S.arrow, 0, 215, 150, { flip: true });
const t = S.ulan_idle.tip[0]; blit(sc, S.blade_glow, 0, 130 - S.ulan_idle.ax + t[0], G + 2 - S.ulan_idle.ay + t[1]);
const w = S.yor_draw.wrist[2]; blit(sc, S.knot, 1, 262 + (S.yor_draw.ax - w[0]), G + 2 - S.yor_draw.ay + w[1]);
for (const [x, y, f] of [[200, 40, 0], [214, 32, 1], [230, 44, 2], [150, 36, 0]]) blit(sc, S.ember, f, x, y);
save(scale(sc, 3), 'scene.png');
// a second scene at 1x then 2x: the one-armed state vs Yor shooting
const s2 = canvas(240, 90, '#0d0a12');
for (let x = 0; x < 240; x += 32) { blit(s2, S.cave_back, 0, x, 0); blit(s2, S.cave_back, 0, x, 32); blit(s2, S.cave_floor, 0, x, 76); }
blit(s2, S.ulan_walk1, 1, 40, 82); blit(s2, S.ulan_atk1, 1, 110, 82); blit(s2, S.ulan_roll, 1, 160, 82); blit(s2, S.yor_shoot, 0, 210, 82, { flip: true });
save(scale(s2, 3), 'scene2.png');
// ---------- a dialogue frame: the 320x180 stage (no dimming: the frozen company is dark in the art itself) + a bust panel at 2x ----------
{
  const W3 = 320, G3 = 156, st = canvas(W3, 180, '#0d0a12');
  for (let y = 0; y < G3; y += 32) for (let x = 0; x < W3; x += 32) blit(st, S.cave_back, 0, x, y);
  for (const [x, f] of [[40, 0], [120, 1], [200, 2], [280, 3], [80, 2], [250, 0]]) blit(st, S.stars_ceiling, f % 3, x, 14 + (x % 17));
  for (const x of [30, 290]) blit(st, S.torch_wall, 0, x, 84);
  blit(st, S.rift, 2, 176, 50);
  blit(st, S.dorn_still, 0, 136, G3 + 2); blit(st, S.mira_still, 0, 154, G3 + 2); blit(st, S.boss_still, 0, 176, G3 + 2); blit(st, S.fei_still, 0, 214, G3 + 2);
  for (let x = 0; x < W3; x += 32) blit(st, S.cave_floor, 0, x, G3 - 4);
  blit(st, S.priest_fall, 2, 200, G3 + 2); blit(st, S.ibel_point, 0, 62, G3 + 2);
  blit(st, S.ulan_idle, 0, 96, G3 + 2); blit(st, S.yor_draw, 1, 250, G3 + 2, { flip: true });
  blit(st, S.blade_broken, 0, 116, G3 + 2);
  // a 2x panel under the stage: two busts facing each other, as a talk scene would use them
  const sc3 = scale(st, 2), out = canvas(640, 360 + 120, '#0a0810');
  for (let y = 0; y < 360; y++) for (let x = 0; x < 640; x++) { const i = (y * 640 + x) * 4; out.b[i] = sc3.b[i]; out.b[i + 1] = sc3.b[i + 1]; out.b[i + 2] = sc3.b[i + 2]; }
  for (let y = 364; y < 476; y++) for (let x = 4; x < 636; x++) { const i = (y * 640 + x) * 4; out.b[i] = 20; out.b[i + 1] = 7; out.b[i + 2] = 22; }
  blit(out, S.bust_ulan, 1, 70, 476, { sc: 2 }); blit(out, S.bust_yor, 0, 570, 476, { sc: 2, flip: true });
  blit(out, S.bust_ibel, 0, 190, 476, { sc: 2 }); blit(out, S.bust_noin, 1, 330, 476, { sc: 2, flip: true }); blit(out, S.bust_boss, 0, 450, 476, { sc: 2, flip: true });
  save(scale(out, 2), 'scene_talk.png');
}
process.exit(bad ? 1 : 0);
