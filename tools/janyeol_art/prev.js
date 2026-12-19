'use strict';
// node prev.js out.png scale name|/regex/ ...  — frames side by side on dark and on mid backgrounds, anchors marked
const fs = require('fs');
const { PAL, png } = require('./core');
const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), s.length >= 9 ? parseInt(s.slice(7, 9), 16) : 255];
const S = require('./mods').all();
const [out, scs, ...names] = process.argv.slice(2); const sc = +scs;
let list = []; for (const n of names) { if (n.startsWith('/')) { const re = new RegExp(n.slice(1, -1)); list.push(...Object.keys(S).filter(k => re.test(k))); } else list.push(n); }
if (!list.length) list = Object.keys(S);
const pad = 6; let W = 0, H = pad;
const bgs = [[24, 19, 30], [118, 104, 96]];
for (const n of list) { const s = S[n]; if (!s) { console.log('no', n); continue; } W = Math.max(W, pad + s.f.length * 2 * (s.w * sc + pad) + 200); H += s.h * sc + pad + 10; }
W = Math.min(W, 8000);
const b = Buffer.alloc(W * H * 4);
const blend = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4, a = c[3] / 255; b[i] = b[i] * (1 - a) + c[0] * a; b[i + 1] = b[i + 1] * (1 - a) + c[1] * a; b[i + 2] = b[i + 2] * (1 - a) + c[2] * a; b[i + 3] = 255; };
const fill = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) blend(x, y, c.length > 3 ? c : [...c, 255]); };
fill(0, 0, W, H, [13, 10, 18]);
let y = pad;
for (const n of list) { const s = S[n]; if (!s) continue; let x = pad;
  for (const bg of bgs) s.f.forEach((f, fi) => { if (x + s.w * sc > W) return; fill(x, y, s.w * sc, s.h * sc, bg);
    f.forEach((r, yy) => { [...r].forEach((c, xx) => { if (c === '.') return; const col = hex(PAL[c]); for (let a = 0; a < sc; a++) for (let q = 0; q < sc; q++) blend(x + xx * sc + q, y + yy * sc + a, col); }); });
    fill(x + s.ax * sc - 2, y + s.ay * sc - 1, 5, 1, [80, 220, 120]);
    for (const m of ['tip', 'hilt', 'hand', 'wrist', 'flame', 'heart', 'knot', 'grip']) { const A = s[m]; if (!A) continue; const q = Array.isArray(A[0]) ? A[fi] : A; if (q) fill(x + q[0] * sc, y + q[1] * sc, Math.max(2, sc >> 1), Math.max(2, sc >> 1), m === 'tip' ? [0, 255, 255] : m === 'hilt' ? [255, 0, 255] : [255, 255, 0]); }
    x += s.w * sc + pad; });
  y += s.h * sc + pad + 10; }
fs.writeFileSync(out, png(W, H, b)); console.log('ok', out, W, H, list.length);
