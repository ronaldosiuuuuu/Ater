'use strict';
// 모음 그림(컨택트 시트) 도우미: RGBA 바탕에 그림을 배율대로 붙이고, 3×5 글자로 이름을 적는다. 오프라인 도구.
const { png } = require('./core');
const F = { // 3×5 글꼴(대문자 · 숫자 · 몇 기호)
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '-': '000000111000000', '/': '001001010100100', '.': '000000000000010', ':': '000010000010000', '%': '101001010100101', '(': '010100100100010', ')': '010001001001010', '+': '000010111010000', '=': '000111000111000', '_': '000000000000111', ' ': '000000000000000',
};
class Sheet {
  constructor(W, H, bg = [13, 10, 18]) { this.W = W; this.H = H; this.b = Buffer.alloc(W * H * 4); this.fill(0, 0, W, H, bg); }
  px(x, y, c) { if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; const i = (y * this.W + x) * 4; this.b[i] = c[0]; this.b[i + 1] = c[1]; this.b[i + 2] = c[2]; this.b[i + 3] = 255; }
  fill(x0, y0, w, h, c) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) this.px(x, y, c); }
  // rgba: Buffer w×h; 알파 0 칸은 건너뛴다
  blit(rgba, w, h, x0, y0, sc = 1, bg) { if (bg) this.fill(x0, y0, w * sc, h * sc, bg); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (!rgba[i + 3]) continue; const c = [rgba[i], rgba[i + 1], rgba[i + 2]]; for (let a = 0; a < sc; a++) for (let q = 0; q < sc; q++) this.px(x0 + x * sc + q, y0 + y * sc + a, c); } }
  text(s, x, y, c = [200, 190, 180], sc = 1) { for (const ch of String(s).toUpperCase()) { const g = F[ch] || F[' ']; for (let r = 0; r < 5; r++) for (let q = 0; q < 3; q++) if (g[r * 3 + q] === '1') this.fill(x + q * sc, y + r * sc, sc, sc, c); x += 4 * sc; } }
  save(file) { require('fs').writeFileSync(file, png(this.W, this.H, this.b)); return file; }
}
// 회색조 · 축소(스퀸트): rgba → 1/n 크기 평균 회색
function squint(rgba, w, h, n) { const W = Math.floor(w / n), H = Math.floor(h / n), o = Buffer.alloc(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0, c = 0; for (let a = 0; a < n; a++) for (let q = 0; q < n; q++) { const i = ((y * n + a) * w + x * n + q) * 4; if (!rgba[i + 3]) continue; s += 0.299 * rgba[i] + 0.587 * rgba[i + 1] + 0.114 * rgba[i + 2]; c++; } const v = c ? Math.round(s / c) : 0; const j = (y * W + x) * 4; o[j] = o[j + 1] = o[j + 2] = v; o[j + 3] = 255; } return { b: o, w: W, h: H }; }
module.exports = { Sheet, squint };
