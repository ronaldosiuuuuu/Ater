'use strict';
// Composed-scene renderer for QA: a tiny fake canvas (fillRect, drawImage, globalAlpha, ImageData) + the real painter.
// node qa.js  → $JY_ART_OUT(기본 임시 폴더)/scenes/*.png  (every chapter's key frames at 320×180, scaled ×3)
const fs = require('fs');
const { PAL, png } = require('./core');
const S = require('./mods').all(); for (const [a, b] of Object.entries(require('./mods').ALIAS)) if (!S[a] && S[b]) S[a] = S[b];
const D = { pal: PAL, S };
const parseCol = s => { if (s[0] === '#') return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), s.length >= 9 ? parseInt(s.slice(7, 9), 16) / 255 : 1];
  const m = s.match(/rgba?\(([^)]+)\)/); const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p[3] == null ? 1 : p[3]]; };
class Ctx { constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); this.fillStyle = '#000'; this.globalAlpha = 1; this.tx = 0; this.ty = 0; }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData(im) { this.d.set(im.data); }
  px(x, y, r, g, b, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h || a <= 0) return; const o = (y * this.w + x) * 4; this.d[o] = this.d[o] * (1 - a) + r * a; this.d[o + 1] = this.d[o + 1] * (1 - a) + g * a; this.d[o + 2] = this.d[o + 2] * (1 - a) + b * a; this.d[o + 3] = 255; }
  fillRect(x, y, w, h) { const c = parseCol(this.fillStyle); for (let yy = Math.round(y + this.ty); yy < Math.round(y + this.ty + h); yy++) for (let xx = Math.round(x + this.tx); xx < Math.round(x + this.tx + w); xx++) this.px(xx, yy, c[0], c[1], c[2], c[3] * this.globalAlpha); }
  drawImage(src, x, y) { const s = src.ctx; x = Math.round(x + this.tx); y = Math.round(y + this.ty); for (let yy = 0; yy < s.h; yy++) for (let xx = 0; xx < s.w; xx++) { const o = (yy * s.w + xx) * 4; if (s.d[o + 3]) this.px(x + xx, y + yy, s.d[o], s.d[o + 1], s.d[o + 2], s.d[o + 3] / 255 * this.globalAlpha); } } }
global.document = { createElement: () => { const c = { width: 0, height: 0, getContext() { if (!c.ctx || c.ctx.w !== c.width) c.ctx = new Ctx(c.width, c.height); return c.ctx; } }; return c; } };
const src = fs.readFileSync(__dirname + '/painter.js', 'utf8');
const PAINTER = new Function('S', src + '\nreturn PAINTER(S);');
const BGP = PAINTER(D);
// sprite drawing like the screen's put()
function put(X, n, x, y, face, fi, al) { const s = S[n]; if (!s) { console.log('missing sprite', n); return; } const f = s.f[fi == null ? 0 : fi % s.f.length]; x = Math.round(x); y = Math.round(y);
  for (let r = 0; r < f.length; r++) { let cx = 0; for (const ch of f[r]) { if (ch !== '.') { const c = parseCol(PAL[ch] || '#ff00ff'); const px = face < 0 ? x - (s.w - s.ax) + (s.w - 1 - cx) : x - s.ax + cx; X.px(px + X.tx, y - s.ay + r + X.ty, c[0], c[1], c[2], c[3] * (al == null ? 1 : al) * X.globalAlpha); } cx++; } } }
function bust(X, n, fi, x, y) { const s = S[n]; const f = s.f[fi]; for (let r = 0; r < f.length; r++) { let cx = 0; for (const ch of f[r]) { if (ch !== '.') { const c = parseCol(PAL[ch]); X.px(x + cx, y + r, c[0], c[1], c[2], c[3]); } cx++; } } }
function scene(file, o) {
  const VW = o.VW || 320, VH = o.VH || 180; const X = new Ctx(VW, VH); X.fillStyle = '#050308'; X.fillRect(0, 0, VW, VH);
  const camX = o.camX || 0, sx = (x, p) => x - camX * (p == null ? 1 : p);
  const c = { VW, VH, FL: 152, camX, now: o.t || 0.7, sx, rm: false, put: (n, x, y, face, fi, al) => put(X, n, x, y, face, fi, al) };
  const d = BGP.defs[o.bg]; if (d) d.draw(X, c); else if (o.bg) console.log('no bg', o.bg);
  if (o.under) o.under(X, c);
  for (const a of o.actors || []) put(X, a[0], sx(a[1], a[5] == null ? 1 : a[5]), a[2] == null ? 152 : a[2], a[3] == null ? 1 : a[3], a[4] || 0, a[6]);
  if (d) d.fore(X, c);
  if (o.over) o.over(X, c);
  if (o.dark) { for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) { const dd = Math.hypot(x - o.dark[0], y - o.dark[1]) / o.dark[2]; const a = Math.min(0.94, Math.max(0, (dd - 0.6) * 1.6)); X.px(x, y, 3, 2, 5, a); } }
  if (o.bust) { X.fillStyle = 'rgba(5,3,8,.82)'; X.fillRect(2, 2, 52, 52); bust(X, o.bust[0], o.bust[1] || 0, 4, 4); }
  const k = 3, W = VW * k, H = VH * k, b = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((y / k | 0) * VW + (x / k | 0)) * 4, j = (y * W + x) * 4; b[j] = X.d[i]; b[j + 1] = X.d[i + 1]; b[j + 2] = X.d[i + 2]; b[j + 3] = 255; }
  const OD = (process.env.JY_ART_OUT || require('os').tmpdir() + '/janyeol_art') + '/scenes'; fs.mkdirSync(OD, { recursive: true }); fs.writeFileSync(OD + '/' + file + '.png', png(W, H, b)); }
module.exports = { scene, S, BGP, put };
if (require.main === module) { const only = process.argv[2]; const SC = require('./scenes'); for (const k in SC) if (!only || k.includes(only)) { scene(k, SC[k]); console.log('scene', k); } }
