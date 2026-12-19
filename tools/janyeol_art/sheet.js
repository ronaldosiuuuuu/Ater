'use strict';
// render sprites to a contact sheet PNG: one row per sprite, frames side by side, at scale; plus a 1x strip at the left.
const fs = require('fs');
const { png, hex } = require('./core');
function sheet(pal, S, names, file, sc = 4, bg = '#0d0a12') {
  const pad = 6; const rows = names.map(n => S[n]);
  const W = Math.max(...rows.map(s => s.w * (sc + 1) * s.f.length + pad * (s.f.length + 2) + s.w * s.f.length)) + 20;
  const H = rows.reduce((a, s) => a + s.h * sc + pad * 2, 0) + 4;
  const buf = Buffer.alloc(W * H * 4); const B = hex(bg);
  for (let i = 0; i < W * H; i++) { buf[i * 4] = B[0]; buf[i * 4 + 1] = B[1]; buf[i * 4 + 2] = B[2]; buf[i * 4 + 3] = 255; }
  const C = {}; for (const k in pal) C[k] = hex(pal[k]);
  const set = (x, y, c) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; };
  let y0 = pad;
  for (const s of rows) {
    let x0 = pad;
    // 1x frames
    for (const f of s.f) { f.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') set(x0 + x, y0 + y, C[r[x]]); }); x0 += s.w + 2; }
    x0 += pad;
    for (const f of s.f) {
      // frame box tint + anchor marker
      for (let y = 0; y < s.h * sc; y++) for (let x = 0; x < s.w * sc; x++) set(x0 + x, y0 + y, [22, 17, 28]);
      f.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) set(x0 + x * sc + b, y0 + y * sc + a, C[r[x]]); });
      for (let b = -2; b <= 2; b++) set(x0 + s.ax * sc + b, y0 + s.ay * sc, [80, 200, 120]);
      if (s.tip) { const t = s.tip[s.f.indexOf(f)]; if (t) set(x0 + t[0] * sc + 1, y0 + t[1] * sc + 1, [0, 255, 255]); }
      x0 += s.w * sc + pad;
    }
    y0 += s.h * sc + pad * 2;
  }
  fs.writeFileSync(file, png(W, H, buf));
}
module.exports = { sheet };
