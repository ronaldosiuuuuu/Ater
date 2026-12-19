/* 배경 그리기(painter). 이 글은 빌드가 ui/data/janyeol-spr.js의 즉시 실행 함수 안에 그대로 붙인다(node 점검에서는 eval로 읽는다).
   PAINTER(S) → { defs, layers(id) }
     defs[id] = { w, draw(X,c), fore(X,c) }  : 화면의 kit.bg(id, def)에 그대로 넘긴다. c = 화면의 그리기 자리(VW,VH,FL,camX,now,sx,put,rm …).
     layers(id) → [{ par, P(되풀이 폭|0), y0(월드 y), w, h, d(RGBA) }] : 점검 도구가 PNG로 뽑을 때 쓴다.
   한 장(층)은 처음 그릴 때 한 번만 픽셀로 만들어 캔버스에 담아 둔다(재질 + 빛 단계 → 팔레트). 난수 없이 hsh로만 흩뿌린다. */
function PAINTER(S) {
  var Y0 = -60, LH = 280, FLR = 152 - Y0;
  // 갱도의 갈림길(월드 x): side 'up' = 옆굴이 위로 오르는 비탈 · 'down' = 아래로 내려가는 비탈. 곧장은 언제나 오른쪽으로 이어지는 큰 굴(레일)이다. 끝(무너진 돌무더기)은 rubble부터.
  var FORKS = { tunnel: [{ x: 300, side: 'up' }, { x: 640, side: 'down' }, { x: 900, side: 'up' }] }; // 층의 0번째 줄 = 월드 y -60 · 바닥(월드 152) = 212번째 줄
  var hsh = function (x, y, s) { var n = (x * 374761393 + y * 668265263 + (s | 0) * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  var vn = function (x, y, c, s, P) { var gx = x / c, gy = y / c, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0, w = function (i, j) { if (P) i = ((i % P) + P) % P; return hsh(i, j, s); }, sm = function (t) { return t * t * (3 - 2 * t); };
    var a = w(x0, y0), b = w(x0 + 1, y0), c2 = w(x0, y0 + 1), d = w(x0 + 1, y0 + 1); return a + (b - a) * sm(fx) + (c2 - a) * sm(fy) + (a - b - c2 + d) * sm(fx) * sm(fy); };
  var BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var bay = function (x, y) { return (BY[(y & 3) * 4 + (x & 3)] + 0.5) / 16; };
  var RGB = {}; var rgb = function (h) { if (RGB[h]) return RGB[h]; return RGB[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; };
  // ---- 재질(어두움 → 밝음) ----
  var R = {
    stone: ['#0d080b', '#181013', '#24191b', '#332423', '#46332e', '#5c463c', '#76594a'],
    mortar: ['#08050a', '#100b0e', '#1a1215', '#251a1b', '#33251f'],
    plank: ['#0f0908', '#1d120d', '#2e1d14', '#432a1b', '#5c3b25', '#7a5132', '#9a6a42'],
    brick: ['#120807', '#24100c', '#3a1913', '#55241a', '#723223', '#91442e', '#b05a3a'],
    iron: ['#09090d', '#141419', '#212128', '#33333c', '#4a4a56', '#68687a', '#9090a4'],
    dirt: ['#0c0809', '#17100f', '#241916', '#33241e', '#453226', '#5a4232', '#725640'],
    soot: ['#050304', '#0b0708', '#130d0d', '#1d1514'],
    coalbed: ['#140806', '#2a0e08', '#4a160c', '#7a2210', '#b03a16', '#e0672a'],
    rock: ['#0b0909', '#151110', '#211c19', '#2b2724', '#3a332e', '#4d443c', '#655a4e'],
    timber: ['#0e0906', '#1c130c', '#2e1f12', '#45301c', '#5a3f28', '#76552f', '#94703c'],
    bark: ['#0a0706', '#16100c', '#241a12', '#35271b', '#4a3826', '#5e4a34'],
    wood: ['#0e0906', '#1e140c', '#311f12', '#48301c', '#624226', '#7e5832'],
    rail: ['#0a0a0e', '#1a1a20', '#2e2e36', '#4a4a56', '#70707e', '#a0a0b0'],
    cloth: ['#0c0a0e', '#17131a', '#241e28', '#342b38', '#463a4a'],
    glass: ['#0a1020', '#14203a', '#22345a', '#3a5280'],
    roof: ['#070a12', '#0d1220', '#151c30', '#1f2842'],
    snowI: ['#141a2a', '#26304a', '#3a4662', '#5a6a88', '#7e8eaa', '#9fb0c4', '#c7d2e0', '#e8eef2'],
    black: ['#030204'],
    glow: ['#140806', '#2a0e08', '#4a160c', '#7a2210', '#b03a16', '#e0672a', '#ff9a3a', '#ffd27a'],
    wet: ['#10151c', '#1e2832', '#33424f', '#56697a', '#8aa2b6'],
    ashbed: ['#0e0c0c', '#1c1918', '#2c2826', '#433d39', '#5f5853', '#817972', '#a69e96'],
  };
  // ---- 빛을 받는 그림판: 칸마다 재질 · 기울기(더하는 단계) · 스스로 빛남 ----
  var MI = {}, MN = []; function mIdx(m) { var i = MI[m]; if (i == null) { i = MI[m] = MN.length; MN.push(m); } return i; } // 재질 이름 ↔ 번호(칸마다 글을 두지 않는다)
  function Pane(w, h) { this.w = w; this.h = h; this.m = new Uint8Array(w * h); this.o = new Int8Array(w * h); this.e = new Float32Array(w * h); this.d = new Uint8ClampedArray(w * h * 4); this.mask = new Uint8Array(w * h); }
  Pane.prototype.set = function (x, y, m, o, e) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; var i = y * this.w + x; this.m[i] = mIdx(m); this.o[i] = o || 0; this.e[i] = e || 0; this.mask[i] = 1; };
  Pane.prototype.rect = function (x0, y0, x1, y1, m, f0) { var f = typeof f0 === 'number' ? (function (k0) { return function () { return k0; }; })(f0) : f0; for (var y = Math.max(0, y0 | 0); y < Math.min(this.h, y1); y++) for (var x = Math.max(0, x0 | 0); x < Math.min(this.w, x1); x++) { var r = f ? f(x, y) : 0; if (r === null) continue; this.set(x, y, typeof r === 'object' ? r.m : m, typeof r === 'object' ? r.o : r, typeof r === 'object' ? r.e : 0); } };
  Pane.prototype.poly = function (pts, m, f0) { var f = typeof f0 === 'number' ? (function (k1) { return function () { return k1; }; })(f0) : f0; var y0 = 1e9, y1 = -1e9, i; for (i = 0; i < pts.length; i++) { y0 = Math.min(y0, pts[i][1]); y1 = Math.max(y1, pts[i][1]); }
    for (var y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, Math.ceil(y1)); y++) { var xs = [], yy = y + 0.5; for (i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort(function (p, q) { return p - q; }); for (i = 0; i + 1 < xs.length; i += 2) for (var x = Math.max(0, Math.round(xs[i])); x < Math.min(this.w, Math.round(xs[i + 1])); x++) { var r = f ? f(x, y) : 0; if (r === null) continue; if (typeof r === 'object') this.set(x, y, r.m, r.o, r.e); else this.set(x, y, m, r); } } };
  Pane.prototype.line = function (x0, y0, x1, y1, m, o) { var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0; for (var i = 0; i <= n; i++) { var t = n ? i / n : 0; this.set(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), m, o); } };
  Pane.prototype.ell = function (cx, cy, rx, ry, m, f) { for (var y = Math.floor(cy - ry); y <= cy + ry; y++) for (var x = Math.floor(cx - rx); x <= cx + rx; x++) { var dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = dx * dx + dy * dy; if (d > 1) continue; var r = f ? f(x, y, dx, dy, d) : 0; if (r === null) continue; if (typeof r === 'object') this.set(x, y, r.m, r.o, r.e); else this.set(x, y, m, r); } };
  // 빛: amb + 등불(가까울수록 · 단계로 끊는다) + 칸의 기울기 + 스스로 빛남 → 재질 단계. tint로 등불 쪽 빛깔을 조금 섞는다.
  Pane.prototype.lit = function (L) {
    var w = this.w, h = this.h, lamps = L.lamps || [], amb = L.amb == null ? 0.3 : L.amb, ex = L.extra;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var i = y * w + x; if (!this.mask[i]) continue; var m = MN[this.m[i]], ramp = R[m] || L.R && L.R[m]; if (!ramp) continue;
      var l = amb, tr = 0, tg = 0, tb = 0, tw = 0;
      for (var k = 0; k < lamps.length; k++) { var q = lamps[k], dx = (x - q.x) / (q.sx || 1), dy = y - q.y, d = Math.sqrt(dx * dx + dy * dy) / q.r; if (d >= 1) continue; var v = (1 - d) * (1 - d) * q.k; l += v; if (q.c) { var cc = rgb(q.c); tr += cc[0] * v; tg += cc[1] * v; tb += cc[2] * v; tw += v; } }
      if (ex) l += ex(x, y);
      l += this.e[i];
      var n = ramp.length, s = l * (n - 1) + this.o[i] + (bay(x, y) - 0.5) * (L.dither == null ? 0.3 : L.dither); // 디더는 단계 경계의 좁은 띠에만(B7: 바둑판이 벽 · 바닥 전체에 깔리지 않게 · 하늘 band는 그대로)
      s = Math.max(0, Math.min(n - 1, Math.round(s)));
      var c = rgb(ramp[s]), o = i * 4, mix = tw ? Math.min(0.35, tw * 0.5) : 0;
      if (mix && L.tint !== false) { c = [c[0] + (tr / tw - c[0]) * mix * (s / (n - 1)), c[1] + (tg / tw - c[1]) * mix * (s / (n - 1)), c[2] + (tb / tw - c[2]) * mix * (s / (n - 1))]; }
      this.d[o] = c[0]; this.d[o + 1] = c[1]; this.d[o + 2] = c[2]; this.d[o + 3] = 255; }
    return this;
  };
  // 그냥 칠하기(하늘 등): 단계 띠 + 디더
  function band(P, x0, y0, x1, y1, cols, tf, a) { for (var y = Math.max(0, y0); y < Math.min(P.h, y1); y++) for (var x = Math.max(0, x0); x < Math.min(P.w, x1); x++) { var t = tf(x, y); if (t === null) continue; var n = cols.length, s = Math.max(0, Math.min(n - 1, Math.floor(t * n + bay(x, y) - 0.5))), c = rgb(cols[s]), o = (y * P.w + x) * 4;
    var al = a == null ? 1 : a; P.d[o] = P.d[o] * (1 - al) + c[0] * al; P.d[o + 1] = P.d[o + 1] * (1 - al) + c[1] * al; P.d[o + 2] = P.d[o + 2] * (1 - al) + c[2] * al; P.d[o + 3] = 255; } }
  function dot(P, x, y, hex, a) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= P.w || y >= P.h) return; var c = rgb(hex), o = (y * P.w + x) * 4, al = a == null ? 1 : a; P.d[o] = P.d[o] * (1 - al) + c[0] * al; P.d[o + 1] = P.d[o + 1] * (1 - al) + c[1] * al; P.d[o + 2] = P.d[o + 2] * (1 - al) + c[2] * al; P.d[o + 3] = Math.max(P.d[o + 3], al * 255); }
  // 이미 칠한 그림에 그림표(S)의 한 장을 찍는다(바닥 가운데 기준 · face -1이면 거울)
  var PALC = null;
  function stamp(P, n, x, y, fi, face, al, map) { var s = S.S[n]; if (!s) return; var f = s.f[fi || 0]; if (!PALC) PALC = S.pal;
    for (var r = 0; r < f.length; r++) { var row = f[r], cx = 0; for (var ch of row) { if (ch !== '.') { var col = PALC[ch]; if (col) { var px = face < 0 ? x + (s.w - 1 - s.ax) - cx : x - s.ax + cx, py = y - s.ay + r, a2 = col.length >= 9 ? parseInt(col.slice(7, 9), 16) / 255 : 1; dot(P, px, py, map ? map(col) : col.slice(0, 7), a2 * (al == null ? 1 : al)); } } cx++; } } }
  // 먼 산 색: 산의 빛 단계 → 하늘 쪽으로 바랜 색
  function fade(hex, to, t) { var a = rgb(hex), b = rgb(to); return '#' + [0, 1, 2].map(function (i) { var v = Math.round(a[i] + (b[i] - a[i]) * t); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }

  // 깎인 바위 면(보로노이 칸마다 기울기 하나): 돌아오는 값은 단계 더하기(-3~+2), 칸 사이 금은 -2
  function facet(x, y, cs, seed, sy) { sy = sy || 1; var gx = Math.floor(x / cs), gy = Math.floor(y / (cs * sy)), b1 = 1e9, b2 = 1e9, bi = 0, bj = 0, bx = 0, by = 0, cx2 = 0, cy2 = 0;
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) { var cx = (gx + i + hsh(gx + i, gy + j, seed)) * cs, cy = (gy + j + hsh(gx + i, gy + j, seed + 1)) * cs * sy, d = Math.hypot(x - cx, (y - cy) / sy);
      if (d < b1) { b2 = b1; cx2 = bx; cy2 = by; b1 = d; bi = gx + i; bj = gy + j; bx = cx; by = cy; } else if (d < b2) { b2 = d; cx2 = cx; cy2 = cy; } }
    var n = hsh(bi, bj, seed + 2), g = ((bx - x) + (by - y)) / (cs * 1.2);
    if (b2 - b1 < 1.2) { var lr = (cx2 - bx) + (cy2 - by) * 1.4; return lr > 0 ? -2 : (hsh(bi, bj, seed + 3) > 0.5 ? 1 : 0); }
    return Math.round((n - 0.5) * 2.4 + g * 1.4); }
  // =====================================================================================
  // 대장간(로엔): forge · forge_night · forge_cold · forge_now (넓이 400)
  // =====================================================================================
  function forgePane(kind) {
    var W = 400, P = new Pane(W, LH), F = FLR;
    var HX = 196; // 화로 가운데
    // 벽: 돌을 쌓은 줄(높이 9 · 가로 14~22) · 모서리 비스듬히 · 그을음
    for (var y = 0; y < F; y++) { var row = Math.floor((y + 3) / 9), yy = (y + 3) % 9; for (var x = 0; x < W; x++) {
      var off = (row * 11) % 18, bx = Math.floor((x + off) / 18), xx = (x + off) % 18, wob = Math.floor(hsh(bx, row, 3) * 5) - 2;
      if (yy === 0 || (xx + wob + 18) % 18 === 0) { P.set(x, y, 'mortar', yy === 0 ? 0 : -1); continue; }
      var o = (yy === 1 ? 1 : yy === 8 ? -1 : 0) + ((xx + wob + 18) % 18 === 1 ? 1 : 0) + (vn(x, y, 6, 4) > 0.72 ? -1 : 0) + (hsh(bx, row, 9) > 0.8 ? -1 : 0);
      // 화로 위 그을음
      var sd = Math.abs(x - HX) < 44 - (F - y) * 0.06 && y < F - 30 ? 1 : 0;
      if (sd) { var dd = Math.abs(x - HX) / 44; o -= (dd < 0.55 ? 2 : 1) + (vn(x, y, 8, 8) > 0.6 ? 1 : 0); } P.set(x, y, 'stone', o); } }
    // 천장 들보 · 기둥
    P.rect(0, 0, W, 64, 'plank', function (x, y) { return y < 56 ? null : (y === 56 ? 1 : y === 63 ? -2 : (x % 37 === 0 ? -1 : 0) + (vn(x, y, 4, 2) > 0.7 ? -1 : 0)); });
    P.rect(0, 0, W, 56, 'soot', function (x, y) { return (vn(x, y, 7, 5) > 0.5 ? 0 : -1); });
    for (var bx2 = 20; bx2 < W; bx2 += 64) P.rect(bx2, 0, bx2 + 6, 58, 'plank', function (x, y) { return x === bx2 ? 1 : x === bx2 + 5 ? -2 : 0; });
    [[6, 13], [W - 14, W - 7]].forEach(function (p) { P.rect(p[0], 56, p[1], F, 'plank', function (x, y) { return x === p[0] ? 1 : x === p[1] - 1 ? -2 : (y % 23 === 0 ? -1 : 0); }); });
    // 문(왼쪽): 문틀 · 문턱 · 바깥
    var D0 = 22, D1 = 58, DT = F - 70;
    P.rect(D0 - 4, DT - 5, D1 + 4, F, 'plank', function (x, y) { return (x < D0 || x >= D1 || y < DT) ? ((x === D0 - 4 || y === DT - 5) ? 1 : (x === D1 + 3 ? -2 : 0)) : null; });
    P.rect(D0 - 6, F - 3, D1 + 6, F + 2, 'plank', function (x, y) { return y === F - 3 ? 2 : y >= F ? -2 : 0; }); // 문턱
    // 창(오른쪽 위): 로엔의 지붕들
    var WX0 = 300, WX1 = 344, WY0 = 76, WY1 = 106;
    P.rect(WX0 - 3, WY0 - 3, WX1 + 3, WY1 + 4, 'plank', function (x, y) { return (x < WX0 || x >= WX1 || y < WY0 || y >= WY1) ? (y >= WY1 ? 1 : x < WX0 ? 0 : -1) : null; });
    P.rect(WX0 + 21, WY0, WX0 + 23, WY1, 'plank', -1); P.rect(WX0, WY0 + 14, WX1, WY0 + 16, 'plank', -1);
    // 화로: 벽돌 바탕 · 불 아가리 · 갓 · 굴뚝
    var B0 = HX - 42, B1 = HX + 42, BT = F - 34;
    P.rect(B0, BT, B1, F, 'brick', function (x, y) { var r2 = Math.floor((y - BT) / 5), xx = (x - B0 + (r2 & 1) * 5) % 10, yy = (y - BT) % 5; if (yy === 0 || xx === 0) return { m: 'mortar', o: 1 }; return (yy === 1 ? 1 : yy === 4 ? -1 : 0) + (hsh(Math.floor((x - B0 + (r2 & 1) * 5) / 10), r2, 5) > 0.75 ? -1 : 0) + (x === B0 ? 1 : 0); });
    P.rect(B0 - 3, BT - 4, B1 + 3, BT, 'stone', function (x, y) { return y === BT - 4 ? 2 : y === BT - 1 ? -1 : 0; }); // 화덕 머리돌
    // 불 아가리 속: 안쪽 벽(내화 벽돌, 위로 갈수록 그을음) · 비스듬한 옆벽 · 받침쇠 둘 · 숯 더미(달아오른 것은 틈이 빛난다 · 식은 것은 잿빛)
    var wallE = kind === 'night' ? 0.5 : kind === 'past' ? 0.08 : 0, hot = kind !== 'cold', OT = BT + 4, IB = F - 8, IL = HX - 18, IR = HX + 18, IT = BT + 9;
    P.rect(HX - 26, OT, HX + 26, F - 4, 'soot', function (x, y) { return y < OT + 2 ? 1 : 0; });
    P.rect(IL, IT, IR, IB, 'brick', function (x, y) { var r2 = Math.floor((y - IT) / 3), xx = (x - IL + (r2 & 1) * 3) % 6; if ((y - IT) % 3 === 0 || xx === 0) return { m: 'mortar', o: -1 }; var o = -1 - Math.floor((IB - y) / 6) + (hsh(Math.floor((x - IL + (r2 & 1) * 3) / 6), r2, 150) > 0.7 ? -1 : 0); return { m: 'brick', o: o, e: hot ? Math.max(0, wallE - (IB - y) / 34) : 0 }; });
    var side = function (sgn) { return function (x, y) { var d = Math.abs(x - HX) - 18, my = (y - OT - d * 0.55); return { m: (Math.floor(my) % 4 === 0) ? 'mortar' : 'brick', o: (sgn < 0 ? -3 : -2) - Math.floor((F - y) / 10), e: hot ? Math.max(0, wallE * 0.8 - (F - y) / 40) : 0 }; }; };
    P.poly([[HX - 26, OT], [IL, IT], [IL, IB], [HX - 26, F - 4]], 'brick', side(-1));
    P.poly([[HX + 26, OT], [IR, IT], [IR, IB], [HX + 26, F - 4]], 'brick', side(1));
    P.rect(HX - 26, IB, HX + 26, F - 4, 'stone', function (x, y) { return { m: hot ? 'brick' : 'ashbed', o: hot ? -2 : 1, e: hot ? wallE * 0.6 : 0 }; }); // 화덕 바닥
    [HX - 15, HX + 15].forEach(function (ax) { P.rect(ax - 1, F - 16, ax + 1, F - 4, 'iron', function (x, y) { return y === F - 16 ? 2 : x === ax - 1 ? 1 : -1; }); P.rect(ax - 3, F - 6, ax + 3, F - 4, 'iron', function (x, y) { return y === F - 6 ? 1 : -1; }); });
    P.rect(HX - 17, F - 13, HX + 17, F - 12, 'iron', 0); // 쇠살대
    var LO = { now: -4, past: -5, night: -1 }[kind], EO = { now: -1, past: -2, night: 0 }[kind], EE = { now: 0, past: 0, night: 0.32 }[kind];
    P.ell(HX, F - 5, 21, 9, 'glow', function (x, y, dx, dy) { if (y > F - 5) return null; var f = facet(x, y, 4.2, 151, 0.7), edge = f <= -2, top = -dy;
      if (kind === 'past') { var live = edge && hsh(x >> 1, y, 158) > 0.72; return live ? { m: 'glow', o: -2 + (hsh(x, y, 159) > 0.6 ? 1 : 0), e: 0.06 } : { m: hsh(x >> 2, y >> 1, 152) > 0.7 ? 'soot' : 'ashbed', o: (top > 0.55 ? 0 : -1) + (edge ? -2 : 0) + (f > 0 ? 1 : 0) - 1 }; } // 숯이 다 죽어 간다: 잿빛 숯 사이 틈 몇 곳만 붉다
      if (!hot) return { m: hsh(x >> 2, y >> 1, 152) > 0.78 ? 'soot' : 'ashbed', o: (top > 0.55 ? 2 : 1) + (edge ? -3 : 0) + (f > 0 ? 1 : 0) + (hsh(x, y, 153) > 0.92 ? 1 : 0) - 1 };
      return { m: 'glow', o: edge ? EO : LO + (f > 0 ? 1 : 0) + (top > 0.7 ? -1 : 0), e: edge ? EE + (hsh(x, y, 154) > 0.7 ? 0.12 : 0) : 0 }; });
    if (!hot) P.rect(HX - 24, F - 5, HX + 28, F - 3, 'ashbed', function (x, y) { return hsh(x, y, 156) > 0.45 ? (y === F - 5 ? 1 : 0) : null; }); // 넘친 재
    // 갓(쇠): 위로 좁아진다 · 굴뚝 벽돌
    P.poly([[HX - 50, BT - 50], [HX + 50, BT - 50], [HX + 22, BT - 92], [HX - 22, BT - 92]], 'iron', function (x, y) { // 갓: 판을 이은 줄 · 리벳 띠 둘 · 아래로 흘러내린 그을음 · 밑동은 화로 불빛을 받는다
      var u = (BT - 50 - y) / 42, sx = (x - HX) / (22 + 28 * (1 - u)), seam = Math.round(sx * 2.5), sxe = sx * 2.5 - seam, band = (y === BT - 64 || y === BT - 78), riv = (y === BT - 65 || y === BT - 79) && (x & 3) === 1;
      var o = (y > BT - 53 ? 1 : 0) + (x < HX - 30 + (BT - 50 - y) * 0.6 ? 1 : 0) - (u > 0.7 ? 1 : 0) + (Math.abs(sxe) < 0.05 ? -2 : Math.abs(sxe) < 0.1 && sxe > 0 ? 1 : 0) + (band ? -1 : riv ? 2 : 0) - (vn(x, y * 0.25, 10, 157) > 0.7 && u < 0.6 ? 1 : 0);
      return { m: 'iron', o: o, e: kind === 'cold' ? 0 : Math.max(0, (kind === 'now' ? 0.05 : kind === 'past' ? 0.04 : 0.22) - u * 0.5) }; });
    P.rect(HX - 52, BT - 52, HX + 52, BT - 48, 'iron', function (x, y) { return y === BT - 52 ? 2 : -1; });
    P.rect(HX - 18, 0, HX + 18, BT - 92, 'brick', function (x, y) { var r2 = Math.floor(y / 5), xx = (x - HX + 18 + (r2 & 1) * 5) % 10; return (y % 5 === 0 || xx === 0) ? { m: 'mortar', o: 0 } : (x < HX - 14 ? 1 : x > HX + 14 ? -1 : 0) - 1; });
    // 망치걸이(벽): 쇠못과 망치 셋 · 집게
    var RX = 76;
    P.rect(RX, 98, RX + 54, 102, 'plank', function (x, y) { return y === 98 ? 1 : y === 101 ? -1 : 0; });
    [0, 16, 32].forEach(function (dx, i) { var x = RX + 8 + dx; P.rect(x, 102, x + 2, 124 + i * 2, 'wood', function (xx) { return xx === x ? 1 : 0; }); P.rect(x - 4, 122 + i * 2, x + 6, 128 + i * 2, 'iron', function (xx, yy) { return yy === 122 + i * 2 ? 2 : xx === x - 4 ? 1 : 0; }); });
    P.line(RX + 48, 102, RX + 44, 128, 'iron', 1); P.line(RX + 50, 102, RX + 52, 128, 'iron', 0);
    // 모루와 그루터기
    var AX = 262;
    P.rect(AX - 8, F - 16, AX + 8, F, 'wood', function (x, y) { return (x === AX - 8 ? 1 : x === AX + 7 ? -2 : 0) + ((y - F) % 4 === 0 ? -1 : 0); });
    P.poly([[AX - 14, F - 24], [AX + 18, F - 24], [AX + 13, F - 20], [AX + 7, F - 19], [AX + 6, F - 16], [AX - 6, F - 16], [AX - 7, F - 19], [AX - 12, F - 20]], 'iron', function (x, y) { return y < F - 22 ? 2 : y > F - 18 ? -1 : 0; });
    P.poly([[AX + 18, F - 24], [AX + 26, F - 23], [AX + 18, F - 21]], 'iron', function () { return 1; });
    // 작업대 둘을 이어 붙인 자리 · 연장 · 통
    var T0 = 304, T1 = 386, TY = F - 26;
    P.rect(T0, TY, T1, TY + 4, 'plank', function (x, y) { return y === TY ? 2 : y === TY + 3 ? -1 : (x === T0 + 41 ? -2 : 0); });
    [T0 + 2, T0 + 38, T0 + 44, T1 - 6].forEach(function (x) { P.rect(x, TY + 4, x + 4, F, 'plank', function (xx) { return xx === x ? 0 : -1; }); });
    P.rect(T0 + 4, F - 8, T1 - 4, F - 6, 'plank', -1);
    P.rect(T0 + 10, TY - 3, T0 + 26, TY, 'iron', function (x, y) { return y === TY - 3 ? 1 : 0; }); // 줄 · 쇳조각
    P.rect(T0 + 52, TY - 8, T0 + 62, TY, 'wood', function (x, y) { return (x === T0 + 52 ? 1 : 0) + (y === TY - 8 ? 1 : 0); }); // 통
    if (kind === 'night') { P.rect(T0 + 66, TY - 5, T0 + 72, TY, 'iron', function (x, y) { return y === TY - 5 ? 2 : 0; }); } // 등잔 바탕
    if (kind === 'cold') { P.rect(T0 + 30, TY - 3, T0 + 44, TY, 'iron', function (x, y) { return y === TY - 3 ? 2 : 0; }); P.rect(T0 + 36, TY - 7, T0 + 38, TY - 3, 'wood', 1); } // 이벨의 망치
    // 벽의 낡은 대검(지금): 날 가로 · 자루 왼쪽
    if (kind === 'now') { var GY = 84, G0 = 232, G1 = 296;
      P.rect(G0 - 2, GY - 3, G0 + 1, GY + 4, 'iron', 1); P.rect(G0 - 10, GY - 1, G0 - 2, GY + 2, 'wood', function (x) { return (x & 1) ? 0 : -1; }); P.rect(G0 - 12, GY - 1, G0 - 10, GY + 2, 'iron', 1);
      // 화혼제: 거의 녹아 버린 날(물결 · 처진 끝 · 녹아 붙은 덩이 · 이 빠진 자리) — 새 쇠처럼 곧지 않다
      var mtop = [], mbot = []; for (var mx = G0 + 1; mx <= G1 - 12; mx++) { var u0 = (mx - G0) / (G1 - G0), wv = Math.sin(mx * 0.3) * 0.6 + (u0 > 0.5 ? (u0 - 0.5) * 7 : 0), nk = (mx === G0 + 14 || mx === G0 + 15) ? 1 : 0, nb = (mx === G0 + 30) ? 1 : 0; mtop.push([mx, GY - 2 + wv + nk]); mbot.push([mx, GY + 3 + wv - nb]); }
      P.poly(mtop.concat(mbot.reverse()), 'iron', function (x, y) { return (y < GY + (x - G0) * 0.05 ? 2 : 0) + ((hsh(x >> 1, y, 77) > 0.8) ? -1 : 0); });
      P.ell(G1 - 9, GY + 4.6, 4.2, 3.2, 'iron', function (x, y, dx, dy) { return (dy < -0.3 ? 1 : dy > 0.4 ? -2 : 0) + (hsh(x, y, 78) > 0.85 ? -1 : 0); });
      P.ell(G1 - 4, GY + 6.4, 2.4, 2.0, 'iron', function (x, y, dx, dy) { return dy < 0 ? 0 : -2; });
      P.rect(G1 - 6, GY + 8, G1 - 4, GY + 11, 'iron', function (x, y) { return y === GY + 10 ? -2 : -1; });
      P.rect(G0 + 12, GY - 6, G0 + 14, GY - 2, 'iron', 0); P.rect(G1 - 22, GY - 6, G1 - 20, GY - 2, 'iron', 0); } // 걸이 못
    // 바닥: 다진 흙 · 작은 돌 · 쇳가루
    P.rect(0, F, W, LH, 'dirt', function (x, y) { var d = y - F; return (d === 0 ? 2 : d === 1 ? 1 : 0) + (vn(x * 0.5, y * 2, 4, 21) > 0.74 ? -1 : 0) + (hsh(x, y, 22) > 0.985 ? 1 : 0) + ((hsh(x >> 1, y, 23) > 0.992) ? 2 : 0) - Math.floor(d / 22); });
    // 빛
    var L = { amb: 0.22, lamps: [] };
    if (kind === 'past') { L.amb = 0.17; L.lamps.push({ x: HX, y: F - 8, r: 70, k: 0.26, c: '#b03a16', sx: 1.6 }); L.lamps.push({ x: 40, y: F - 40, r: 60, k: 0.12, c: '#9fb0c4' }); }
    if (kind === 'night') { L.amb = 0.07; L.lamps.push({ x: T0 + 69, y: TY - 9, r: 90, k: 0.62, c: '#ffb347', sx: 1.3 }); L.lamps.push({ x: HX, y: F - 6, r: 84, k: 0.34, c: '#e0672a', sx: 1.7 }); }
    if (kind === 'cold') { L.amb = 0.26; L.tint = true; L.lamps.push({ x: 40, y: F - 34, r: 90, k: 0.22, c: '#e8eef2' });
      L.extra = function (x, y) { // 문으로 들어온 아침빛: 문에서 오른쪽 아래로 긴 띠(바닥 · 벽)
        if (y >= F) { var a = (x - D1) / 220; if (a < 0 || a > 1) return 0; var w = 6 + a * 18, cy = F + 3 + a * 10; return Math.abs(y - cy) < w ? 0.42 * (1 - a) : 0; } return 0; }; }
    if (kind === 'now') { L.amb = 0.2; L.lamps.push({ x: HX, y: F - 12, r: 230, k: 0.85, c: '#ffb347', sx: 1.5 }); }
    P.lit(L);
    // 바깥(문 · 창): 하늘과 눈, 지붕
    var sky = kind === 'cold' ? ['#7e8eaa', '#9fb0c4', '#c7d2e0'] : kind === 'now' ? ['#070a14', '#0e1424', '#141c30'] : ['#0a0e1c', '#141c30', '#26304a'];
    band(P, D0, DT, D1, F - 3, sky, function (x, y) { return (y - DT) / 70; });
    band(P, D0, F - 18, D1, F - 3, kind === 'cold' ? ['#c7d2e0', '#e8eef2'] : ['#26304a', '#3a4662'], function (x, y) { var g = F - 18 + Math.sin(x * 0.2) * 2; return y < g ? null : (y - g) / 16; });
    band(P, WX0, WY0, WX1, WY1, sky, function (x, y) { return (y - WY0) / 30; });
    for (var rx = WX0 - 6; rx < WX1; rx += 13) { var rh = 8 + Math.floor(hsh(rx, 1, 30) * 8), top = WY1 - rh; band(P, WX0, top - 6, WX1, WY1, kind === 'cold' ? ['#8a98b0', '#c7d2e0'] : ['#0d1220', '#1f2842'], function (x, y) { var c = rx + 6, dd = Math.abs(x - c); if (x < rx || x > rx + 12) return null; if (y < top - 6 + dd * 0.9) return null; return y < top - 3 + dd * 0.9 ? 0.99 : 0.1; }); }
    if (kind === 'cold') for (var i = 0; i < 40; i++) dot(P, D1 + 10 + hsh(i, 1, 40) * 200, F - 60 + hsh(i, 2, 40) * 60, '#e8eef2', 0.35); // 먼지가 빛 속에 뜬다
    return { P: P, HX: HX, T0: T0, TY: TY };
  }
  // =====================================================================================
  // 별 하늘(액자)
  // =====================================================================================
  function starPane() { var W = 320, P = new Pane(W, LH);
    band(P, 0, 0, W, LH, ['#04060e', '#070a14', '#0a0e1c', '#0e1424', '#141c30', '#1c2640'], function (x, y) { return Math.min(0.999, Math.max(0, (y - 20) / 200)); });
    for (var i = 0; i < 260; i++) { var x = hsh(i, 1, 50) * W | 0, y = hsh(i, 2, 50) * 190 | 0, b = hsh(i, 3, 50); dot(P, x, y, b > 0.92 ? '#e8eef2' : b > 0.7 ? '#9fb0c4' : '#5a6a88', b > 0.92 ? 1 : 0.8); }
    // 은하수(옅은 띠)
    for (var x2 = 0; x2 < W; x2++) for (var y2 = 0; y2 < 200; y2++) { var c = 120 - x2 * 0.35, d = Math.abs(y2 - c); if (d < 26 && hsh(x2, y2, 52) > 0.9 + d / 300 && vn(x2, y2, 9, 52) > 0.4) dot(P, x2, y2, hsh(x2, y2, 53) > 0.7 ? '#5a6a88' : '#26304a', 0.7); }
    // 능선과 로엔 지붕 실루엣
    var ridge = function (x) { return FLR - 28 - vn(x, 0, 40, 53) * 30 - vn(x, 0, 11, 54) * 8; };
    band(P, 0, 0, W, LH, ['#0a0e1c', '#0d1220'], function (x, y) { return y < ridge(x) ? null : (y - ridge(x)) / 40; });
    // 로엔의 지붕들: 폭 · 높이 · 지붕 기울기가 제각각 · 굴뚝 · 눈 얹힌 처마 · 몇 집은 창에 불빛
    var houses = []; for (var rx = 4; rx < W - 6; ) { var rw = 16 + (hsh(rx, 3, 55) * 16 | 0), rh = 8 + (hsh(rx, 2, 55) * 9 | 0), pitch = 0.45 + hsh(rx, 4, 55) * 0.4; houses.push([rx, rw, rh, pitch]); rx += rw + 3 + (hsh(rx, 1, 55) * 14 | 0); }
    houses.forEach(function (h, hi) { var x0 = h[0], w = h[1], wall = FLR - 6 - h[2], cx = x0 + w / 2, peak = wall - w / 2 * h[3];
      for (var x = x0 - 1; x <= x0 + w + 1; x++) for (var y = Math.floor(peak); y < FLR; y++) { var roofY = peak + Math.abs(x - cx) * h[3]; if (y < roofY) continue; if ((x < x0 || x > x0 + w) && y > roofY + 1) continue;
        var col = y < roofY + 1.2 ? (x < cx ? '#3a4662' : '#26304a') : (x - cx > 0 && y < wall ? '#0d1220' : '#080b14'); dot(P, x, y, col, 1); }
      if (hsh(hi, 5, 56) > 0.35) { var chx = Math.round(cx + (hsh(hi, 6, 56) - 0.5) * w * 0.5), cht = Math.round(peak + Math.abs(chx - cx) * h[3]) - 5; for (var y2 = cht; y2 < cht + 6; y2++) { dot(P, chx, y2, '#080b14', 1); dot(P, chx + 1, y2, '#080b14', 1); } dot(P, chx, cht - 1, '#2a3550', 1); dot(P, chx + 1, cht - 1, '#2a3550', 1);
        for (var k = 0; k < 7; k++) dot(P, chx + Math.round(Math.sin(k * 0.9 + hi) * 1.5 + k * 0.6), cht - 3 - k * 2, '#1c2640', 0.55 - k * 0.06); }
      if (hsh(hi, 7, 56) > 0.3) { var wx = Math.round(x0 + 3 + hsh(hi, 8, 56) * (w - 8)), wy = wall + 3; dot(P, wx, wy, '#ffb347', 1); dot(P, wx + 1, wy, '#e0672a', 1); dot(P, wx, wy + 1, '#e0672a', 1); dot(P, wx + 1, wy + 1, '#7a2210', 1); } });
    band(P, 0, FLR - 6, W, LH, ['#141c30', '#0e1424', '#0a0e1c', '#070a14', '#05070d'], function (x, y) { return Math.min(0.99, (y - FLR + 6) / 60); }); // 눈 덮인 마을 바닥: 지붕 밑은 밝고 앞으로 올수록 어둡다
    return { P: P }; }
  // =====================================================================================
  // 설원(1장 · 종장): 하늘(0) · 먼 능선(0.15) · 가까운 능선(0.4) · 길(1.0) · 앞 눈 더미(1.3)
  // =====================================================================================
  var TOD = {
    dawn: { sky: ['#26304a', '#3a3a5e', '#6a5a7e', '#c7b8d8', '#e89a6a', '#f0b88a'], far: '#6a5a7e', farT: '#c7b8d8', near: '#3a3a5e', nearT: '#7e7aa0', snow: ['#26304a', '#4a4a6a', '#7e7aa0', '#b8a8c8', '#e0c0c0', '#f0d8d0'], tree: '#1a1a2e', amb: 0.52 },
    day: { sky: ['#5a6a88', '#7e8eaa', '#9fb0c4', '#c7d2e0', '#e8eef2'], far: '#7e8eaa', farT: '#e8eef2', near: '#5a6a88', nearT: '#c7d2e0', snow: ['#3a4662', '#5a6a88', '#9fb0c4', '#c7d2e0', '#e8eef2', '#ffffff'], tree: '#1f2638', amb: 0.62 },
    dusk: { sky: ['#1a1430', '#2a2040', '#5a3050', '#a04a4a', '#e0784a', '#e89a6a'], far: '#4a2a48', farT: '#c86a5a', near: '#2a2040', nearT: '#6a3a50', snow: ['#1a1430', '#3a2a48', '#6a4a68', '#a87a88', '#e0a08a', '#f0c0a0'], tree: '#120c1c', amb: 0.46 },
    night: { sky: ['#04060e', '#070a14', '#0a0e1c', '#0e1424', '#141c30'], far: '#141c30', farT: '#3a4662', near: '#0e1424', nearT: '#26304a', snow: ['#0a0e1c', '#141c30', '#26304a', '#3a4662', '#5a6a88', '#7e8eaa'], tree: '#05070d', amb: 0.4, stars: 1 },
  };
  function snowPanes(t) { var T = TOD[t], out = [];
    // 하늘(되풀이 360 · 시차 0)
    var sk = new Pane(360, LH); band(sk, 0, 0, 360, LH, T.sky, function (x, y) { return Math.min(0.999, Math.max(0, (y - 0) / (FLR - 20))); });
    if (T.stars) for (var i = 0; i < 120; i++) dot(sk, hsh(i, 1, 60) * 360, hsh(i, 2, 60) * 150, hsh(i, 3, 60) > 0.85 ? '#e8eef2' : '#5a6a88', 0.9);
    if (t === 'dawn' || t === 'dusk') { var sunx = t === 'dawn' ? 250 : 90; for (var y = 0; y < LH; y++) for (var x = 0; x < 360; x++) { var d = Math.hypot((x - sunx) / 3, y - (FLR - 40)); if (d < 40) dot(sk, x, y, T.sky[T.sky.length - 1], 0.25 * (1 - d / 40)); } }
    out.push({ par: 0, P: 360, pane: sk });
    // 먼 능선: 톱날 봉우리(봉우리마다 왼쪽 면은 밝고 오른쪽 면은 어둡다) · 눈 덮인 꼭대기와 골짜기 줄
    var FW = 480, far = new Pane(FW, LH), PK = [];
    for (var pk = 0; pk < 11; pk++) PK.push([pk * FW / 11 + hsh(pk, 1, 61) * 24, FLR - 44 - hsh(pk, 2, 61) * 50, 0.7 + hsh(pk, 3, 61) * 0.7]);
    var cl = T.sky[T.sky.length - 2], litC = fade(T.farT, cl, 0.25), shC = fade(T.far, cl, 0.35), snowS = fade(T.farT, T.far, 0.45);
    for (var x3 = 0; x3 < FW; x3++) for (var y3 = 0; y3 < FLR + 2; y3++) { var best = null, bh = 1e9;
      for (var q2 = 0; q2 < PK.length; q2++) for (var wr = -1; wr <= 1; wr++) { var p0 = PK[q2], dx3 = x3 - (p0[0] + wr * FW), top3 = p0[1] + Math.abs(dx3) * p0[2]; if (y3 >= top3 && top3 < bh) { bh = top3; best = [dx3, p0]; } }
      if (!best) continue; var dep = y3 - bh, left = best[0] < 0, gully = Math.abs(((best[0] * 0.5 + dep * 0.25) % 6 + 6) % 6 - 3) < 0.6 && dep < 30;
      var snowy = dep < 6 + hsh(x3 >> 1, 0, 64) * 4 || (gully && dep < 26);
      dot(far, x3, y3, snowy ? (left ? litC : snowS) : (left ? fade(shC, litC, 0.25) : shC), 1); }
    out.push({ par: 0.15, P: FW, pane: far });
    // 가까운 능선: 둥근 언덕 · 침엽수 실루엣
    var NW = 640, near = new Pane(NW, LH), hn = function (x) { return FLR - 18 - vn(x, 0, 64, 71, NW / 64) * 28 - vn(x, 0, 16, 72, NW / 16) * 6; };
    for (var x4 = 0; x4 < NW; x4++) { var tp = hn(x4); for (var y4 = Math.floor(tp); y4 < FLR + 4; y4++) dot(near, x4, y4, y4 - tp < 2 ? T.nearT : fade(T.near, T.nearT, (y4 - tp < 5 ? 0.3 : 0) + (vn(x4, y4 * 2, 16, 73, NW / 16) > 0.7 ? 0.12 : 0)), 1); }
    for (var k = 0; k < 34; k++) { var tx = (hsh(k, 1, 74) * NW) | 0, th = 10 + (hsh(k, 2, 74) * 14 | 0), base = hn(tx) + 3; for (var j = 0; j < th; j++) { var hw = Math.max(0, Math.floor((j / th) * 4.5) - (j % 3 === 0 ? 1 : 0)); for (var q = -hw; q <= hw; q++) dot(near, (tx + q + NW) % NW, base - th + j, T.tree, 1); if (j > 2 && j % 3 === 0) dot(near, tx - hw, base - th + j - 1, T.nearT, 0.7); } dot(near, tx, base + 1, T.tree, 1); }
    out.push({ par: 0.4, P: NW, pane: near });
    // 길: 눈 바닥(되풀이 320) · 바퀴/발자국 자국의 길 띠 · 바람 무늬
    var RW = 320, rd = new Pane(RW, LH);
    for (var y5 = FLR - 10; y5 < LH; y5++) for (var x5 = 0; x5 < RW; x5++) { var g = FLR - 10 + vn(x5, 0, 40, 81, RW / 40) * 6; if (y5 < g) continue; var dd2 = y5 - g, n5 = T.snow.length;
      var s = n5 - 2 + (dd2 < 1 ? 1 : 0) - (dd2 > 26 ? 1 : 0) - (dd2 > 48 ? 1 : 0);
      if (dd2 > 1 && hsh(x5 >> 3, y5, 85) > 0.86 && (x5 & 7) < 6) s -= 1; // 바람 무늬(가는 줄)
      var py = FLR + 4; if (Math.abs(y5 - py) < 4) s -= 1; if ((y5 === py - 3 || y5 === py + 3) && hsh(x5 >> 2, y5, 84) > 0.25) s -= 1; // 길 · 바큇자국
      if (Math.abs(y5 - py) < 3 && ((x5 + (y5 & 1) * 4) % 11 === 0)) s -= 1; // 발자국
      s = Math.max(0, Math.min(n5 - 1, s)); dot(rd, x5, y5, T.snow[s], 1); }
    out.push({ par: 1, P: RW, pane: rd });
    return out; }
  function snowFore(t) { var T = TOD[t], FW = 560, P = new Pane(FW, LH);
    for (var x = 0; x < FW; x++) { var top = FLR + 20 - Math.max(0, vn(x, 0, 56, 91, FW / 56) - 0.45) * 60; for (var y = Math.floor(top); y < LH; y++) { var s = y - top < 2 ? T.snow.length - 1 : T.snow.length - 3 - (y - top > 8 ? 1 : 0); dot(P, x, y, T.snow[Math.max(0, s)], 1); } }
    return P; }
  // =====================================================================================
  // 설원 2(2단계 · 2배 밀도 K=2): 노스필 고개. 값 계획 = 하늘 · 먼 산은 차고 어둡다 → 인물이 서는 눈밭 띠가 가장 밝다(어두운 인물이 실루엣으로 선다).
  // 따뜻한 색은 쓰지 않는다(불만 따뜻하다). 층: 하늘(0) · 먼 산(0.12) · 능선과 죽은 나무(0.35) · 눈밭(1) · 앞 눈 더미와 바위(1.3, 화면 아래 가장자리만)
  // =====================================================================================
  var TOD2 = {
    day: { sky: ['#2a3550', '#36435f', '#46546f', '#58677f', '#6c7b90', '#8290a2', '#98a5b4'], mtn: ['#2c3348', '#3a4258', '#4e5870', '#6a7690', '#8b97ae', '#b0bccd', '#d4dce6'], hill: ['#1a1f2e', '#232a3a', '#2e3748', '#3c475a'], tree: '#141822',
      snow: ['#5a6780', '#6f7d95', '#8593aa', '#9eabbf', '#b8c3d3', '#d0d8e3', '#e4e9ef'], fore: ['#1c2232', '#2a3244', '#3e4a60', '#6a7890'], flake: ['#e4e9ef', '#b8c3d3'] },
    // 새벽(종장): 지평선에 해가 막 든다 — 밤의 남빛 위로 낮은 금빛 한 띠 · 봉우리 눈만 그 빛을 받는다
    dawn: { sky: ['#1c2234', '#28304a', '#3a4460', '#525c78', '#77788e', '#b0a0a0', '#e0c4a0'], mtn: ['#262a3e', '#343a52', '#464e68', '#5e6882', '#7e88a0', '#b4b0b8', '#e4d6cc'], hill: ['#151a28', '#1e2434', '#283042', '#343e52'], tree: '#10131c',
      snow: ['#4e5872', '#626d88', '#78839c', '#929cb2', '#aeb6c8', '#c9cfdb', '#e0e4eb'], fore: ['#181d2c', '#242b3c', '#363f56', '#5c6680'], flake: ['#e0e4eb', '#aeb6c8'] },
    dusk: { sky: ['#0b0f1c', '#111829', '#182238', '#202d48', '#2c3c5a', '#3a4c6c', '#4c5f80'], mtn: ['#141a2a', '#1b2336', '#253049', '#33405c', '#465474', '#5c6c8e', '#7888a8'], hill: ['#0b0e18', '#10141f', '#161c2a', '#1e2636'], tree: '#080a12',
      snow: ['#2a3550', '#36435f', '#46546f', '#58677f', '#6c7b90', '#8290a2', '#98a5b4'], fore: ['#0a0d16', '#121725', '#1c2336', '#2e3850'], flake: ['#98a5b4', '#6c7b90'] },
    night: { sky: ['#03050b', '#060912', '#0a0e1a', '#0e1424', '#121a2e', '#172038', '#1c2842'], mtn: ['#0a0e18', '#0e1320', '#141b2c', '#1c253a', '#26324c', '#32405e', '#425272'], hill: ['#05070d', '#080b13', '#0c1019', '#121722'], tree: '#040508',
      snow: ['#141c30', '#1a2440', '#222e4c', '#2c3a5a', '#384868', '#46587a', '#56688a'], fore: ['#04060b', '#080b14', '#0e1320', '#18203a'], flake: ['#56688a', '#384868'], stars: 1 },
  };
  function hiPane(w, h) { return { w: w, h: h, d: new Uint8ClampedArray(w * h * 4) }; } // 빛 셈 없이 칠만 하는 판(2배 밀도 층은 칸이 많아 Pane의 빛 칸을 만들지 않는다)
  function snowPanes2(t) { var T = TOD2[t], K = 2, out = [], H = LH * K, F = FLR * K;
    var col = function (P, x, y, c) { dot(P, x, y, c, 1); };
    var dith = function (x, y, v, n) { return Math.max(0, Math.min(n - 1, Math.floor(v * n + bay(x, y) - 0.5))); };
    // 하늘: 위가 가장 어둡고 지평선 쪽으로 차가운 빛띠 · 길게 누운 구름 줄(어둡다)
    var SW = 360, sk = hiPane(SW, LH), F1 = FLR; // 하늘은 부드러운 띠라 1배로 칠한다(셈을 줄인다)
    for (var y = 0; y < F1; y++) for (var x = 0; x < SW; x++) { var v = Math.pow(Math.min(1, y / (F1 - 20)), 1.6), str = y > F1 * 0.35 && y < F1 * 0.75 && vn(x, y * 9, 60, 13, SW / 60) * 0.7 + vn(x, y * 3, 15, 12, SW / 15) * 0.3 > 0.62 ? 0.1 : 0;
      col(sk, x, y, T.sky[dith(x, y, Math.max(0, v - str), T.sky.length)]); }
    if (T.stars) for (var i = 0; i < 160; i++) { var sx = Math.floor(hsh(i, 1, 160) * SW), sy = Math.floor(hsh(i, 2, 160) * F1 * 0.7), b = hsh(i, 3, 160); col(sk, sx, sy, b > 0.9 ? '#d8e0ea' : b > 0.6 ? '#7a88a2' : '#3c4864'); if (b > 0.97) { col(sk, sx + 1, sy, '#5a6680'); col(sk, sx - 1, sy, '#5a6680'); col(sk, sx, sy - 1, '#5a6680'); col(sk, sx, sy + 1, '#5a6680'); } }
    out.push({ par: 0, P: SW, pane: sk, K: 1 });
    // 먼 산: 큰 덩이 하나(고개 너머의 산줄기) + 작은 봉우리들 · 왼쪽 면이 빛 쪽 · 눈 덮인 위 · 아래는 바위 줄무늬 · 하늘 쪽으로 바랜다
    var MW = 1200, mt = hiPane(MW, H), PKS = [[160, 0.62, 0.9], [420, 0.4, 0.75], [700, 0.7, 1.2], [930, 0.48, 0.8], [1110, 0.56, 0.95]];
    var mh = function (x) { var top = 1e9; for (var q = 0; q < PKS.length; q++) for (var w = -1; w <= 1; w++) { var p = PKS[q], dx = Math.abs(x - p[0] - w * MW), h = F - 60 - p[1] * 200 + dx * p[2] * 0.55 + (vn(x, 0, 24, 31 + q, MW / 24) - 0.5) * 26 + (vn(x, 0, 6, 41, MW / 6) - 0.5) * 6; if (h < top) top = h; } return top; };
    var MH = []; for (var x2 = 0; x2 < MW; x2++) MH.push(mh(x2));
    var SL = function (x) { x = ((Math.round(x) % MW) + MW) % MW; return MH[(x + 9) % MW] - MH[(x - 9 + MW) % MW]; };
    for (var x3 = 0; x3 < MW; x3++) { var tp = MH[x3]; for (var y3 = Math.floor(tp); y3 < F - 24; y3++) { var d = y3 - tp, n = T.mtn.length; // 아래 24칸은 언덕이 덮는다
      var lit = SL(x3 + d * (0.35 + (vn(x3, y3, 16, 54, MW / 16) - 0.5) * 0.9)) > 0 ? 1 : 0; // 능선 경계는 비스듬히 · 들쭉날쭉(세로 줄이 되지 않게) // 오른쪽으로 내려가는 면(왼쪽을 봄) = 빛 쪽
      var snowy = d < 66 && d < 26 + vn(x3, y3, 20, 51, MW / 20) * 40 && (vn(x3 * 0.6 + d * 0.9, d * 1.2, 10, 52) > 0.35 || d < 10);
      var s = snowy ? (lit ? n - 2 : n - 4) : (lit ? 2 : 1); if (snowy && d < 3) s += 1;
      var haze = Math.min(1, Math.max(0, (y3 - (F - 120)) / 140)); s = Math.round(s * (1 - haze * 0.35) + (n - 3) * haze * 0.35); // 아래로 갈수록 안개(하늘빛)
      col(mt, x3, y3, T.mtn[Math.max(0, Math.min(n - 1, s + (bay(x3, y3) > 0.8 && !snowy ? -1 : 0)))]); } }
    out.push({ par: 0.12, P: MW, pane: mt, K: K });
    // 가까운 능선: 낮고 어두운 언덕 · 바위 · 죽은 나무(가지가 꺾인 채 · 같은 꼴이 되풀이되지 않게 높이 · 가지 · 기울기를 섞는다)
    var NW = 1280, hl = hiPane(NW, H), hh = function (x) { return F - 20 - vn(x, 0, 160, 71, NW / 160) * 36 - vn(x, 0, 40, 72, NW / 40) * 12; };
    for (var x4 = 0; x4 < NW; x4++) { var t4 = hh(x4); for (var y4 = Math.floor(t4); y4 < F + 8; y4++) { var d4 = y4 - t4; var sn = vn(x4 * 0.8 + d4 * 0.6, d4, 14, 76, 0) > 0.42 - Math.max(0, 8 - d4) * 0.06; col(hl, x4, y4, sn ? T.mtn[d4 < 2 ? 5 : d4 < 9 ? 4 : 3] : T.hill[d4 < 3 ? 3 : vn(x4, y4, 12, 73) > 0.66 ? 1 : 2]); } } // 눈 덮인 언덕(중간 밝기): 어두운 인물의 머리 · 어깨가 그 위에서 읽힌다
    for (var k = 0; k < 16; k++) { var tx = Math.floor(hsh(k, 1, 74) * NW), th = 26 + Math.floor(hsh(k, 2, 74) * 38), lean = (hsh(k, 3, 74) - 0.5) * 0.25, base = hh(tx) + 4;
      for (var j = 0; j < th; j++) { var xx = Math.round(tx + lean * j), ww = j < th * 0.3 ? 2 : 1; for (var q2 = 0; q2 < ww; q2++) col(hl, (xx - q2 + NW) % NW, base - j, T.tree); }
      var nb = 3 + Math.floor(hsh(k, 4, 74) * 4); for (var b2 = 0; b2 < nb; b2++) { var by = base - Math.floor(th * (0.35 + 0.6 * hsh(k * 7 + b2, 5, 74))), dir = hsh(k * 7 + b2, 6, 74) > 0.5 ? 1 : -1, bl = 4 + Math.floor(hsh(k * 7 + b2, 7, 74) * 9);
        var bx0 = Math.round(tx + lean * (base - by)); for (var u = 1; u <= bl; u++) col(hl, (bx0 + dir * u + NW) % NW, by - Math.floor(u * (0.3 + 0.5 * hsh(k, b2, 75))), T.tree); } }
    out.push({ par: 0.35, P: NW, pane: hl, K: K });
    // 눈밭(놀이 층): 인물 뒤 띠가 가장 밝다 · 앞으로 올수록 한 단씩 어둡다 · 바람 무늬(가는 사선) · 길(바큇자국 두 줄 · 발자국)
    var RW = 640, rd = hiPane(RW, H), g0 = F - 22;
    var TOP5 = []; for (var xq = 0; xq < RW; xq++) TOP5.push(g0 + (vn(xq, 0, 80, 81, RW / 80) - 0.5) * 14);
    for (var y5 = g0 - 14; y5 < H; y5++) for (var x5 = 0; x5 < RW; x5++) { var top5 = TOP5[x5]; if (y5 < top5) continue; var d5 = y5 - top5, n5 = T.snow.length;
      var s5 = n5 - 1 - (d5 < 2 ? 0 : d5 < 40 ? 1 : d5 < 70 ? 2 : d5 < 110 ? 3 : 4);
      if (d5 > 1 && d5 < 40 && bay(x5, y5) > 0.7 && d5 > 30) s5 -= 1;
      if (d5 > 6) { var rip = ((x5 * 0.5 + y5 * 2.2 + vn(x5, y5, 40, 82, RW / 40) * 30) % 23); if (rip < 1.2 && vn(x5, y5, 32, 83, RW / 32) > 0.5) s5 -= 1; } // 바람 무늬
      var py = F + 6; if (Math.abs(y5 - py) < 7) s5 -= 1; if ((y5 === py - 4 || y5 === py + 4) && vn(x5, 0, 16, 84, RW / 16) > 0.3) s5 -= 1; // 길 · 바큇자국
      if (Math.abs(y5 - py) < 3 && ((x5 + (y5 & 2) * 6) % 23) < 2) s5 -= 1; // 발자국
      col(rd, x5, y5, T.snow[Math.max(0, Math.min(n5 - 1, s5))]); }
    out.push({ par: 1, P: RW, pane: rd, K: K });
    return out; }
  // 앞 층: 화면 아래 가장자리의 눈 더미 · 눈 덮인 바위(어둡게 · 띄엄띄엄 · 발을 가리지 않는다)
  function snowFore2(t) { var T = TOD2[t], K = 2, FW = 1120, H = LH * K, F = FLR * K, P = hiPane(FW, H);
    for (var x = 0; x < FW; x++) { var h = Math.max(0, vn(x, 0, 112, 91, FW / 112) - 0.55) * 140 + Math.max(0, vn(x, 0, 28, 92, FW / 28) - 0.6) * 20; if (h < 2) continue; var top = H - 70 + 40 - h;
      for (var y = Math.floor(top); y < H; y++) { var d = y - top; dot(P, x, y, T.fore[d < 2 ? 3 : d < 5 ? 2 : (bay(x, y) > 0.85 ? 0 : 1)], 1); } }
    return P; }
  // =====================================================================================
  // 폐광 입구(2장): 벼랑 · 검은 아가리 · 껍질도 안 벗긴 새 기둥 · 횃불 둘 · 왼쪽 바위
  // =====================================================================================
  function gatePane() { var W = 400, P = new Pane(W, LH), F = FLR, MX = 256, MW = 30, MT = F - 62;
    var cliff = function (x) { return 26 + Math.pow(Math.max(0, 160 - x) / 48, 1.6) * 70 + vn(x, 0, 9, 101) * 16 + vn(x, 0, 3, 99) * 4; };
    for (var y = 0; y < F; y++) for (var x = 0; x < W; x++) { if (y < cliff(x)) continue;
      P.set(x, y, 'rock', facet(x, y, 22, 102, 0.55) + (hsh(x, y, 97) > 0.93 ? 1 : 0) + (y - cliff(x) < 2 ? 1 : 0)); }
    // 눈 쌓인 바위턱
    for (var x2 = 118; x2 < W; x2++) { var c = cliff(x2); for (var k = 0; k < 3; k++) P.set(x2, c + k - 1, 'snowI', 5 - k); }
    // 아가리(검정) · 둘레 그늘
    P.poly([[MX - MW, F], [MX - MW, MT + 12], [MX - MW + 6, MT + 2], [MX, MT - 2], [MX + MW - 6, MT + 2], [MX + MW, MT + 12], [MX + MW, F]], 'black', function () { return 0; });
    // 기둥(껍질 그대로 · 마디 · 도끼 자국) 둘 · 들보
    [[MX - MW - 8, MX - MW], [MX + MW, MX + MW + 8]].forEach(function (p) { P.rect(p[0], MT - 6, p[1], F, 'bark', function (x, y) { var e = x === p[0] ? 1 : x === p[1] - 1 ? -2 : 0; var knot = hsh(x >> 1, y >> 2, 105) > 0.93 ? -2 : 0; var ridge2 = (x - p[0]) % 3 === 0 ? -1 : 0; return e + knot + ridge2 + (hsh(x, y, 106) > 0.9 ? 1 : 0); }); P.rect(p[0], MT - 6, p[1], MT - 4, 'timber', 3); });
    P.rect(MX - MW - 12, MT - 12, MX + MW + 12, MT - 5, 'bark', function (x, y) { return (y === MT - 12 ? 2 : y === MT - 6 ? -2 : 0) + ((x % 5 === 0) ? -1 : 0) + (hsh(x >> 2, y, 107) > 0.9 ? -1 : 0); });
    P.rect(MX - MW - 12, MT - 12, MX - MW - 10, MT - 5, 'timber', 4); P.rect(MX + MW + 10, MT - 12, MX + MW + 12, MT - 5, 'timber', 4); // 갓 벤 하얀 단면
    // 바닥: 눈 · 갱도로 들어가는 짓밟힌 길(앞(아래)으로 올수록 넓어진다 · 가장자리는 디더 · 눈 둔덕) · 레일 끝
    for (var y3 = F; y3 < LH; y3++) for (var x3 = 0; x3 < W; x3++) { var tw = MW - 4 + (y3 - F) * 1.4 + vn(x3 >> 1, y3, 5, 98) * 5, ad = Math.abs(x3 - MX + (y3 - F) * 0.5), trod = ad < tw - 2 || (ad < tw + 2 && bay(x3, y3) > (ad - tw + 2) / 4), lip = !trod && ad < tw + 4; P.set(x3, y3, trod ? 'dirt' : 'snowI', trod ? (y3 === F ? 2 : 0) + (vn(x3, y3, 4, 108) > 0.6 ? 1 : 0) - (y3 > F + 20 ? 1 : 0) + (hsh(x3, y3, 112) > 0.93 ? 2 : 0) : lip ? 6 : (y3 === F ? 6 : y3 < F + 3 ? 5 : 4) + (hsh(x3 >> 3, y3, 109) > 0.88 && (x3 & 7) < 6 ? -1 : 0) - (y3 > F + 30 ? 1 : 0)); }
    P.rect(MX - 10, F, MX + 10, F + 2, 'rail', 2);
    // 빛: 밤 · 횃불 둘
    P.lit({ amb: 0.16, lamps: [{ x: MX - MW - 14, y: MT + 18, r: 80, k: 0.62, c: '#f0a040', sx: 1.2 }, { x: MX + MW + 14, y: MT + 18, r: 80, k: 0.62, c: '#f0a040', sx: 1.2 }] });
    // 하늘 · 먼 산(왼쪽 위)
    band(P, 0, 0, W, F, ['#04060e', '#070a14', '#0a0e1c', '#0e1424', '#141c30'], function (x, y) { return y >= cliff(x) ? null : Math.min(0.99, y / (F - 10)); });
    for (var i = 0; i < 70; i++) { var sx0 = hsh(i, 1, 110) * W, sy0 = hsh(i, 2, 110) * 120; if (sy0 < cliff(sx0)) dot(P, sx0, sy0, hsh(i, 3, 110) > 0.8 ? '#e8eef2' : '#5a6a88', 0.85); }
    band(P, 0, 0, 160, F, ['#0a0e1c', '#141c30'], function (x, y) { var top = F - 30 - vn(x, 0, 30, 111) * 30; return y < top || y >= cliff(x) ? null : (y - top < 2 ? 0.99 : 0); });
    return { P: P, torches: [MX - MW - 14, MX + MW + 14], TY: MT + 26 }; }
  function gateFore() { var W = 400, P = new Pane(W, LH), F = FLR; // 이벨이 숨는 바위(앞)
    P.poly([[30, F + 2], [34, F - 18], [46, F - 30], [64, F - 33], [80, F - 26], [92, F - 12], [96, F + 2]], 'rock', function (x, y) { var sl = (x - 63) / 33; return Math.round(-sl * 1.6) + (y < F - 26 ? 1 : 0) + (vn(x, y, 4, 120) > 0.68 ? 1 : 0) - (vn(x, y, 9, 121) < 0.25 ? 1 : 0); });
    P.poly([[40, F - 25], [48, F - 31], [64, F - 34], [78, F - 28], [66, F - 30], [52, F - 29]], 'snowI', function () { return 5; });
    P.rect(26, F, 100, F + 4, 'snowI', function (x, y) { return y === F ? 6 : 4; });
    P.lit({ amb: 0.18, lamps: [{ x: 210, y: F - 34, r: 200, k: 0.22, c: '#f0a040' }] }); return P; }
  // =====================================================================================
  // 갱도(3장): 받침기둥 · 레일 · 갈림길(위 · 아래 비탈) · 끝의 무너진 돌무더기
  // =====================================================================================
  function tunnelPane(W, cart) { var P = new Pane(W, LH), F = FLR, CT = FLR - 118;
    var RF = new Float32Array(W); for (var xr = 0; xr < W; xr++) RF[xr] = CT + vn(xr, 0, 18, 131) * 10;
    var roof = function (x) { return RF[Math.max(0, Math.min(W - 1, x | 0))]; };
    // 천장: 기울어진 바위 켜(켜마다 밝기 하나 · 켜 사이 어두운 줄) · 천장 끝은 빛을 받아 테가 선다
    var SH = new Float32Array(W); for (var xs = 0; xs < W; xs++) SH[xs] = xs * 0.07 + vn(xs, 0, 46, 161) * 7;
    for (var y = 0; y < F; y++) for (var x = 0; x < W; x++) { var r = RF[x];
      if (y < r) { var lv = (y + SH[x]) / 6, li = Math.floor(lv), fr = lv - li, d0 = r - y;
        P.set(x, y, 'rock', (fr < 0.17 ? -2 : (hsh(li, 0, 162) * 3 | 0) - 1) + (d0 < 2 ? 2 : d0 < 4 ? 1 : 0) + (hsh(x >> 2, li, 163) > 0.9 ? -1 : 0) - (y < CT - 26 ? 1 : 0)); continue; }
      P.set(x, y, 'rock', facet(x, y, 18, 132, 0.6) - (y > F - 8 ? 1 : 0) - (y < r + 6 ? 1 : 0) + (hsh(x, y, 96) > 0.94 ? 1 : 0)); }
    // 천장 널(받침기둥 사이를 덮은 판자 · 군데군데 빠졌다)
    for (var lx = 0; lx < W; lx += 9) { if (hsh(lx, 1, 164) < 0.22) continue; var ly = CT - 3 + (hsh(lx, 2, 164) * 2 | 0), sag = hsh(lx, 3, 164) > 0.85 ? 2 : 0;
      P.rect(lx, ly - 1, lx + 8, ly + 3, 'timber', function (x, y) { return (y === ly - 1 ? -1 : y === ly + 2 ? 1 : 0) + (x === lx ? 1 : x === lx + 7 ? -2 : 0) + (hsh(x, y, 165) > 0.9 ? -1 : 0); });
      if (sag) P.line(lx + 1, ly + 3, lx + 7, ly + 5, 'timber', -1); }
    // 매달린 뿌리 · 돌고드름 · 그 밑으로 흘러내린 물기
    for (var k = 0; k < W / 26; k++) { var hx = Math.floor(hsh(k, 1, 166) * W), ht = roof(hx) | 0, kind2 = hsh(k, 2, 166);
      if (kind2 < 0.4) { var len = 8 + (hsh(k, 3, 166) * 16 | 0), px = hx; for (var j = 0; j < len; j++) { px += (hsh(k, j, 167) > 0.7 ? 1 : hsh(k, j, 167) < 0.2 ? -1 : 0); P.set(px, ht + j, 'bark', j < 3 ? 3 : 2 - (j > len - 4 ? 1 : 0)); if (j > 3 && hsh(k, j, 168) > 0.82) { var bxr = px, bl = 3 + (hsh(k, j, 169) * 5 | 0), dir = hsh(k, j, 170) > 0.5 ? 1 : -1; for (var q = 1; q <= bl; q++) P.set(bxr + dir * q, ht + j + (q >> 1), 'bark', 1); } } }
      else { var dl = 3 + (hsh(k, 4, 166) * 6 | 0), dw = dl > 6 ? 2 : 1; for (var j2 = 0; j2 < dl; j2++) { var ww = Math.max(0, Math.round(dw * (1 - j2 / dl))); for (var q2 = -ww; q2 <= ww; q2++) P.set(hx + q2, ht + j2, q2 > 0 || j2 < dl - 2 ? 'rock' : 'wet', q2 > 0 ? 0 : q2 < 0 ? 2 : 3); }
        P.set(hx, ht + dl + 1, 'wet', 3); // 맺힌 물방울
        var sl2 = 6 + (hsh(k, 5, 166) * 30 | 0); for (var j3 = dl + 3; j3 < dl + 3 + sl2 && ht + j3 < F; j3++) if (hsh(hx, j3, 171) > 0.45 && kind2 > 0.7) P.set(hx + ((j3 >> 3) & 1), ht + j3, 'wet', 1); } }
    // 젖은 바위의 작은 반짝임
    for (var k2 = 0; k2 < W * 0.18; k2++) { var wx = Math.floor(hsh(k2, 1, 172) * W), wy = Math.floor(roof(wx) + 2 + hsh(k2, 2, 172) * (F - roof(wx) - 12)); if (facet(wx, wy, 18, 132, 0.6) > 0) P.set(wx, wy, 'wet', 2 + (hsh(k2, 3, 172) > 0.85 ? 1 : 0)); }
    // 갈림길: 위로 가는 비탈 · 아래로 가는 비탈(검은 굴 + 비탈 바닥 줄)
    // 갈림길(FORKS · bgMeta.tunnel.forks와 같은 값): 갈림마다 「옆굴(뒤 벽의 입구 · 위로 또는 아래로 가는 비탈)」과 「곧장(레일이 이어지는 큰 굴)」 둘.
    // 옆굴은 틀(기둥 둘 · 들보)과 안쪽 비탈 줄로, 곧장은 바닥의 갈림 레일과 두 갈래 팻말(옆굴 쪽 · 곧장 쪽)로 읽힌다.
    var forks = cart ? [] : FORKS.tunnel.map(function (q) { return [q.x, q.side === 'up' ? -1 : 1]; });
    forks.forEach(function (f) { var fx = f[0], up = f[1] < 0;
      P.poly([[fx - 22, F], [fx - 22, F - 40], [fx - 12, F - 50], [fx + 12, F - 50], [fx + 22, F - 40], [fx + 22, F]], 'rock', function (x, y) { var e = Math.min(x - fx + 22, fx + 22 - x, y - F + 50); return e < 3 ? -2 : -4; }); // 옆굴 안: 입구 둘레는 바위가 조금 보이고 안은 어둡다
      // 안으로 들어가는 굴: 소실점(오르막은 위 · 내리막은 아래)을 향해 줄어드는 받침틀 셋 · 바닥 두 줄 · 가운데 레일
      var vx = fx + 4, vy = up ? F - 36 : F - 4, L0 = fx - 21, R0 = fx + 21, T0 = F - 50, B0 = F, lp = function (a, b, t) { return a + (b - a) * t; };
      for (var e2 = 0; e2 <= 1; e2++) { var ex = e2 ? R0 : L0; for (var t3 = 0; t3 < 1; t3 += 0.02) P.set(Math.round(lp(ex, vx, t3)), Math.round(lp(B0 - 1, vy, t3)), 'rock', 2 - Math.floor(t3 * 3)); }
      for (var t4 = 0; t4 < 0.9; t4 += 0.015) { var rx2 = Math.round(lp(fx, vx, t4)), ry2 = Math.round(lp(B0 - 1, vy, t4)); P.set(rx2 - 1, ry2, 'rail', 3 - Math.floor(t4 * 3)); P.set(rx2 + 2, ry2, 'rail', 3 - Math.floor(t4 * 3)); }
      [0.3, 0.52, 0.7].forEach(function (t, k) { var l = Math.round(lp(L0, vx, t)), r = Math.round(lp(R0, vx, t)), tp = Math.round(lp(T0, vy, t)), bt = Math.round(lp(B0, vy, t)), w = k < 2 ? 2 : 1, o = 1 - k;
        P.rect(l, tp, l + w, bt, 'timber', o); P.rect(r - w, tp, r, bt, 'timber', o - 1); P.rect(l, tp, r, tp + w, 'timber', o); });
      if (up) for (var i = 0; i < 6; i++) { var t5 = 0.1 + i * 0.12, y5 = Math.round(lp(B0 - 1, vy, t5)); P.rect(Math.round(lp(L0, vx, t5)) + 1, y5, Math.round(lp(R0, vx, t5)) - 1, y5 + 1, 'timber', 1 - Math.floor(i / 2)); } // 오르막의 디딤목
      P.rect(fx - 25, F - 52, fx - 21, F, 'timber', function (x) { return x === fx - 25 ? 1 : 0; }); P.rect(fx + 21, F - 52, fx + 25, F, 'timber', function (x) { return x === fx + 21 ? 1 : -1; }); P.rect(fx - 27, F - 56, fx + 27, F - 51, 'timber', function (x, y) { return y === F - 56 ? 2 : -1; });
      // 두 갈래 팻말: 기둥 하나에 판 둘(위 판 = 옆굴 쪽(왼쪽 위로 비스듬히) · 아래 판 = 곧장(오른쪽으로 수평)) · 판 끝이 뾰족하다 · 분필 자국
      var sx = fx + 36; P.rect(sx, F - 36, sx + 2, F, 'timber', function (x) { return x === sx ? 2 : 0; });
      for (var t = 0; t < 12; t++) { var by = F - 30 - Math.round(t * 0.45 * (up ? 1 : -0.2)), bx = sx - t; P.rect(bx, by + (t > 9 ? t - 9 : 0) * 0.5, bx + 1, by + 5 - (t > 9 ? (t - 9) : 0) * 0.5, 'wood', (t === 0 ? 1 : 2) + (t > 9 ? 1 : 0)); }
      P.set(sx - 5, F - 29 - (up ? 2 : 0), up ? 'wet' : 'wet', 4); P.set(sx - 7, F - 29 - (up ? 3 : 0), 'wet', 4);
      for (var t2 = 0; t2 < 13; t2++) { var bx2 = sx + 2 + t2, cut = t2 > 10 ? (t2 - 10) * 0.5 : 0; P.rect(bx2, F - 22 + cut, bx2 + 1, F - 17 - cut, 'wood', t2 === 12 ? 3 : 2); }
      P.set(sx + 7, F - 20, 'wet', 4); P.set(sx + 9, F - 20, 'wet', 4); P.set(sx + 8, F - 21, 'wet', 4); });
    // 받침기둥(96마다): 기둥 둘 + 들보 · 쐐기
    for (var bx = 40; bx < W - 40; bx += 96) { if (forks.some(function (f) { return Math.abs(f[0] - bx) < 50; })) continue;
      P.rect(bx - 3, CT + 6, bx + 3, F, 'timber', function (x, y) { return (x === bx - 3 ? 1 : x === bx + 2 ? -2 : 0) + (hsh(x, y >> 2, 136) > 0.9 ? -1 : 0); });
      P.rect(bx - 14, CT + 2, bx + 14, CT + 8, 'timber', function (x, y) { return (y === CT + 2 ? 2 : y === CT + 7 ? -2 : 0) + ((x - bx) % 7 === 0 ? -1 : 0); });
      P.poly([[bx + 3, CT + 8], [bx + 9, CT + 8], [bx + 3, CT + 14]], 'timber', function () { return 0; }); P.poly([[bx - 3, CT + 8], [bx - 9, CT + 8], [bx - 3, CT + 14]], 'timber', function () { return -1; }); }
    // 바닥 · 레일(받침목 · 쇠줄)
    for (var y2 = F; y2 < LH; y2++) for (var x2 = 0; x2 < W; x2++) P.set(x2, y2, 'dirt', (y2 === F ? 2 : 0) + (vn(x2, y2, 4, 137) > 0.66 ? 1 : 0) - (y2 > F + 14 ? 1 : 0) - (hsh(x2, y2, 138) > 0.97 ? 1 : 0));
    for (var sx2 = 4; sx2 < W; sx2 += 10) P.rect(sx2, F + 1, sx2 + 6, F + 4, 'wood', function (x, y) { return y === F + 1 ? 1 : -1; });
    P.rect(0, F, W, F + 1, 'rail', 3); P.rect(0, F + 3, W, F + 4, 'rail', 2);
    forks.forEach(function (f) { var fx = f[0]; for (var i = 0; i < 40; i++) { var x = fx - 40 + i, y1 = F + 1 - Math.round(i * i / 900), y2 = F + 3 - Math.round(i * i / 520); P.set(x, y1, 'rail', 4); P.set(x, y2, 'rail', 3); } P.rect(fx - 42, F, fx - 38, F + 4, 'iron', 2); }); // 갈림 레일: 옆굴로 꺾여 들어가는 짧은 쇠줄 · 전철기
    // 끝: 20년 전에 무너진 돌무더기
    if (!cart) { var RX0 = W - 120; for (var i = 0; i < 70; i++) { var cx = RX0 + 20 + hsh(i, 1, 139) * 100, cy = F + 2 - Math.pow(hsh(i, 2, 139), 0.6) * (80 * Math.min(1, (cx - RX0) / 70)), rr = 4 + hsh(i, 3, 139) * 9;
      P.ell(cx, cy, rr, rr * 0.75, 'rock', function (x, y, dx, dy) { return Math.round((-dx - dy) * 1.8) + (vn(x, y, 3, 140) > 0.7 ? 1 : 0); }); }
      P.rect(RX0 + 4, CT + 2, RX0 + 10, F, 'timber', function (x, y) { return (x === RX0 + 4 ? 1 : -1) - (y > F - 40 ? 1 : 0); }); P.line(RX0 + 10, CT + 4, RX0 + 52, CT + 40, 'timber', -1); P.line(RX0 + 10, CT + 5, RX0 + 52, CT + 41, 'timber', -2); }
    // 쓰러진 광차
    if (cart) { var CX = 190; // 옆으로 쓰러진 광차: 바닥이 이쪽을 보고, 아가리는 오른쪽 · 바퀴가 허공에
      P.poly([[CX - 22, F + 1], [CX - 24, F - 26], [CX + 2, F - 30], [CX + 6, F - 2]], 'wood', function (x, y) { return (x < CX - 20 ? 1 : 0) + ((y - F) % 6 === 0 ? -1 : 0) + (y < F - 27 ? 1 : 0); });
      P.poly([[CX + 6, F - 2], [CX + 2, F - 30], [CX + 20, F - 24], [CX + 24, F + 1]], 'black', 0);
      P.line(CX + 2, F - 30, CX + 20, F - 24, 'wood', 1); P.line(CX + 20, F - 24, CX + 24, F + 1, 'wood', -1);
      [F - 22, F - 8].forEach(function (yy) { P.line(CX - 23, yy, CX + 4, yy - 3, 'iron', 1); });
      [[CX - 27, F - 22], [CX - 26, F - 7]].forEach(function (w) { P.ell(w[0], w[1], 4.2, 4.2, 'iron', function (x, y, dx, dy, d) { return d < 0.25 ? -2 : Math.round(-dx - dy); }); });
      for (var j = 0; j < 16; j++) P.ell(CX + 26 + hsh(j, 1, 141) * 34, F - 1 - hsh(j, 2, 141) * 4, 2 + hsh(j, 3, 141) * 2.4, 1.8, 'rock', function (x, y, dx, dy) { return Math.round(-dy * 2 - dx); }); }
    P.lit({ amb: 0.27, lamps: [], extra: function (x, y) { return y < 70 ? -0.1 : y > FLR - 70 && y < FLR ? 0.04 : 0; } }); return { P: P }; } // 놀이 띠(인물 뒤)를 한 단 밝게: 횃불 밖에서도 벽의 결이 남는다

  // =====================================================================================
  // 4장 무대 넷(b4_yor · b4_mira · b4_dorn · b4_fei)과 굴 벽(cave_wall) · 2배 밀도(K=2) · 바닥 포함(drawBack이 이것만 그린다)
  //   값 계획: 천장 · 앞 층은 가장 어둡다 → 인물 뒤 띠(놀이 띠)는 중간 밝기 → 바닥 윗면이 가장 밝은 선. 빛은 실제 불(횃불 · 화로)과 균열(보라) · 얼음 틈(푸른 하늘빛)에서만.
  //   요르 = 길고 낮은 갱도(멀리까지 트인 사선 · 받침틀이 줄지어 멀어진다) · 미라 = 높은 얼음 동굴(벼랑 끝 바위턱 · 위의 틈에서 내리는 빛 기둥 · 고드름)
  //   도른 = 낮고 넓은 방(굵은 돌기둥 · 판자 방벽 · 큰 화로 하나) · 페이 = 좁은 틈(가까운 벽 · 구멍 · 뿌리 · 균열빛 실금)
  // =====================================================================================
  var AK = 2, AW = 400, ATOP = 96; // ATOP: 이 줄 위(월드 y < -12)는 화면에 나오지 않아 칠하지 않는다 // 칸 밀도 · 한 판의 넓이(월드) — 되풀이 층이라 무대 넓이와 상관없다
  // 되풀이 판에 맞춘 깎인 면: 칸 번호를 판 넓이(AW·AK)로 감는다(이음매가 없다 · cs는 800을 나누는 수)
  // 칸 가운데는 (cs · seed · sy)마다 한 번만 셈해 둔다(한 칸마다 다시 셈하면 무대 하나에 0.5초가 든다)
  var FWC = {};
  // 2×2 칸마다 한 번(값은 반 칸 격자에 적어 둔다 · 금은 두 칸 굵기 = 월드 한 칸)
  function facetW(x, y, cs, seed, sy) { x = Math.floor(x); y = Math.floor(y); var hx = x >> 1, hy = y >> 1, HW = AW * AK >> 1, HH = LH * AK >> 1; if (hx < 0 || hy < 0 || hy >= HH) return facetW0(x, y, cs, seed, sy); hx = hx % HW;
    var key = cs + ':' + seed + ':' + (sy || 1), V = FWV[key] || (FWV[key] = new Int8Array(HW * HH).fill(127)), q = hy * HW + hx; if (V[q] === 127) V[q] = facetW0(hx * 2, hy * 2, cs, seed, sy); return V[q]; }
  var FWV = {};
  function facetW0(x, y, cs, seed, sy) { sy = sy || 1; var n = Math.round(AW * AK / cs), key = cs + ':' + seed + ':' + sy, C = FWC[key], ch = cs * sy;
    if (!C) { var m = Math.ceil(LH * AK / ch) + 3; C = FWC[key] = { m: m, cx: new Float32Array(n * m), cy: new Float32Array(n * m), v: new Float32Array(n * m), c: new Uint8Array(n * m) };
      for (var a = 0; a < n; a++) for (var b = 0; b < m; b++) { var gy0 = b - 1, q = b * n + a; C.cx[q] = (a + hsh(a, gy0, seed)) * cs; C.cy[q] = (gy0 + hsh(a, gy0, seed + 1)) * ch; C.v[q] = hsh(a, gy0, seed + 2); C.c[q] = hsh(a, gy0, seed + 4) > 0.4 ? 1 : 0; } }
    var gx = Math.floor(x / cs), gy = Math.floor(y / ch), b1 = 1e18, b2 = 1e18, bq = 0, bx = 0, by = 0, cx2 = 0, cy2 = 0;
    for (var j = -1; j <= 1; j++) { var row = gy + j + 1; if (row < 0 || row >= C.m) continue; for (var i = -1; i <= 1; i++) { var gi = gx + i, a2 = ((gi % n) + n) % n, q2 = row * n + a2, cx = C.cx[q2] + (gi - a2) * cs, cy = C.cy[q2], dx = x - cx, dy = (y - cy) / sy, d = dx * dx + dy * dy;
      if (d < b1) { b2 = b1; cx2 = bx; cy2 = by; b1 = d; bq = q2; bx = cx; by = cy; } else if (d < b2) { b2 = d; cx2 = cx; cy2 = cy; } } }
    var r1 = Math.sqrt(b1), r2 = Math.sqrt(b2), g = ((bx - x) + (by - y)) / (cs * 1.2);
    if (r2 - r1 < 1.1 * AK && C.c[bq]) { var lr = (cx2 - bx) + (cy2 - by) * 1.4; return lr > 0 ? -2 : 1; } // 금은 칸의 절반 남짓에만(돌바닥 무늬가 되지 않게)
    return Math.round((C.v[bq] - 0.5) * 1.6 + g * 2.0); }
  function apane(w) { return new Pane(w * AK, LH * AK); }
  // 깎인 바위 벽: 칸마다 기울기 + 위로 갈수록 어둡게(천장) · 바닥 쪽은 조금 밝게
  function rockWall(P, x0, x1, top, bot, cs, seed, dk) { var F = FLR * AK; for (var y = Math.max(ATOP, top | 0); y < bot; y++) for (var x = x0; x < x1; x++) { var o = facetW(x, y, cs, seed, 0.55) + (vn(x, y * 3, 40, seed + 9, AW * AK / 40) > 0.62 ? -1 : 0) - (y < F - 150 * AK / 2 ? 1 : 0) - (dk || 0); P.set(x, y, 'rock', o); } }
  function floorBand(P, W, mat, seed, edge) { var F = FLR * AK; for (var y = F; y < LH * AK; y++) for (var x = 0; x < W; x++) { var d = y - F; P.set(x, y, mat, (d < 2 ? 3 : d < 4 ? 1 : 0) - (d > 24 ? 1 : 0) - (d > 60 ? 1 : 0) + (vn(x, y, 6, seed) > 0.68 ? 1 : 0) - (hsh(x >> 1, y >> 1, seed) > 0.95 ? 1 : 0)); }
    if (edge) for (var k = 0; k < W / 40; k++) { var px = Math.floor(hsh(k, 1, seed + 1) * W), pw = 4 + Math.floor(hsh(k, 2, seed + 1) * 10); P.ell(px, F + 1, pw, 3, mat, function (x, y, dx, dy) { return Math.round(-dy * 2) + 1; }); } }
  function arena(kind) { var F = FLR * AK, H = LH * AK, W = AW * AK, out = [], L;
    if (kind === 'yor') { // 길고 낮은 갱도: 먼 층 = 줄어드는 받침틀들(소실점 오른쪽 멀리 · 끝에 균열빛) · 놀이 층 = 낮은 천장 널 · 받침틀 · 레일
      var far = apane(AW); rockWall(far, 0, W, 0, F, 40, 301, 1);
      var CTf = F - 112;
      for (var i = 0; i < 6; i++) { var bx = i * W / 6 + 30, h = 112 - i * 0; far.rect(bx - 4, CTf, bx + 4, F, 'timber', function (x) { return x < bx - 2 ? 1 : -1; }); far.rect(bx - 30, CTf - 6, bx + 30, CTf + 2, 'timber', function (x, y) { return y < CTf - 4 ? 1 : -1; }); }
      far.rect(0, 0, W, CTf - 6, 'rock', function (x, y) { return facetW(x, y, 50, 302, 0.5) - 2; });
      far.lit({ amb: 0.24, lamps: [{ x: W * 0.75, y: F - 60, r: 260, k: 0.22, c: '#8a5cd8', sx: 2.2 }, { x: W * 0.25, y: F - 70, r: 180, k: 0.28, c: '#f0a040', sx: 1.4 }] });
      out.push({ par: 0.45, P: W, pane: far, K: AK });
      var pl = apane(AW), CT = F - 150; // 낮은 천장(화면 위 1/3)
      for (var y = 0; y < CT + 8; y++) for (var x = 0; x < W; x++) { var e = CT + vn(x, 0, 32, 311, W / 32) * 14 - y; if (e < 0) continue; pl.set(x, y, 'rock', (e < 3 ? 1 : -1) + (facetW(x, y, 40, 312, 0.5) > 0 ? 0 : -1)); }
      for (var b = 0; b < 2; b++) { var cx = b * W / 2 + W / 4; pl.rect(cx - 6, CT, cx + 6, F, 'timber', function (x, y) { return (x < cx - 3 ? 2 : x > cx + 3 ? -2 : 0) + (hsh(x, y >> 3, 313) > 0.9 ? -1 : 0); });
        pl.rect(cx - 70, CT - 4, cx + 70, CT + 10, 'timber', function (x, y) { return (y < CT - 1 ? 2 : y > CT + 7 ? -2 : 0) + ((x - cx) % 13 === 0 ? -1 : 0); });
        pl.poly([[cx + 6, CT + 10], [cx + 22, CT + 10], [cx + 6, CT + 26]], 'timber', -1); pl.poly([[cx - 6, CT + 10], [cx - 22, CT + 10], [cx - 6, CT + 26]], 'timber', 0);
        pl.rect(cx + 8, F - 120, cx + 12, F - 104, 'iron', 1); } // 받침틀에 박힌 횃불 꽂이
      floorBand(pl, W, 'dirt', 315, 0);
      for (var sx2 = 0; sx2 < W; sx2 += 20) pl.rect(sx2, F + 2, sx2 + 12, F + 8, 'wood', function (x, y) { return y === F + 2 ? 1 : -1; });
      pl.rect(0, F, W, F + 2, 'rail', 4); pl.rect(0, F + 6, W, F + 8, 'rail', 3);
      pl.lit({ amb: 0.3, lamps: [{ x: W / 4 + 10, y: F - 124, r: 150, k: 0.55, c: '#f0a040', sx: 1.3 }, { x: 3 * W / 4 + 10, y: F - 124, r: 150, k: 0.55, c: '#f0a040', sx: 1.3 }] });
      flame(pl, W / 4 + 10, F - 124); flame(pl, 3 * W / 4 + 10, F - 124);
      out.push({ par: 1, P: W, pane: pl, K: AK });
    }
    if (kind === 'mira') { // 높은 얼음 동굴: 먼 층 = 서리 낀 높은 벽 · 고드름 · 위의 틈에서 내리는 푸른 빛 기둥 / 놀이 층 = 벼랑 끝 바위턱(바닥 뒤는 아래로 꺼진 어둠)
      var fr = apane(AW); for (var y = 0; y < F; y++) for (var x = 0; x < W; x++) { var fo = facetW(x, y, 50, 322, 1.6), fy = fo > 0 && vn(x, y, 100, 321, W / 100) > 0.35; fr.set(x, y, fy ? 'snowI' : 'rock', (fy ? fo - 2 : fo) - (y < 160 ? 1 : 0)); } // 서리는 빛을 받는 면(위 · 왼쪽)에만
      for (var k = 0; k < 40; k++) { var ix = Math.floor(hsh(k, 1, 323) * W), il = 10 + Math.floor(hsh(k, 2, 323) * 40), iy = 120 + Math.floor(hsh(k, 3, 323) * 30); for (var j = 0; j < il; j++) { var ww = Math.max(0, Math.round(3 * (1 - j / il))); for (var q = -ww; q <= ww; q++) fr.set(ix + q, iy + j, 'snowI', q < 0 ? 4 : 2); } }
      for (var y2 = F - 44; y2 < F; y2++) for (var x2 = 0; x2 < W; x2++) fr.set(x2, y2, 'snowI', -4 + Math.round((y2 - F + 44) / 44 * 1.5 + (vn(x2, y2 * 4, 60, 327, W / 60) - 0.5) * 1.4)); // 벼랑 아래: 푸른 안개(검게 두면 인물 다리가 묻힌다)
      var sh = [W * 0.3, W * 0.78];
      fr.lit({ amb: 0.26, lamps: [{ x: sh[0], y: 120, r: 330, k: 0.5, c: '#a8c4ec', sx: 0.45 }, { x: sh[1], y: 120, r: 280, k: 0.4, c: '#a8c4ec', sx: 0.45 }], extra: function (x, y) { return y > F - 44 ? -0.05 : 0; } });
      sh.forEach(function (cx, n) { for (var y = 0; y < F - 30; y++) { var w2 = 26 + y * 0.12; for (var x = Math.floor(cx - w2); x < cx + w2; x++) { var e = 1 - Math.abs(x - cx) / w2; if (e > 0) dot(fr, ((x % W) + W) % W, y, '#c7d2e0', Math.min(0.18, e * 0.22) * (1 - y / F)); } } }); // 빛 기둥(얇게)
      out.push({ par: 0.4, P: W, pane: fr, K: AK });
      var pl2 = apane(AW);
      for (var x3 = 0; x3 < W; x3++) { var top = F - 4 + Math.round(vn(x3, 0, 20, 324, W / 20) * 3); for (var y3 = top; y3 < H; y3++) { var d = y3 - top; pl2.set(x3, y3, 'rock', (d < 2 ? 3 : d < 5 ? 1 : 0) + (d > 6 ? facetW(x3, y3, 40, 325, 0.5) : 0) - (d > 40 ? 1 : 0)); } if (hsh(x3 >> 2, 1, 326) > 0.7) pl2.set(x3, top, 'snowI', 5); } // 바위턱 위 서리
      for (var c2 = 0; c2 < 3; c2++) { var cx2 = c2 * W / 3 + 60, len = 160 + c2 * 40; for (var j2 = 0; j2 < len; j2 += 3) { pl2.set(cx2 + ((j2 / 3) & 1), j2 + 60, 'iron', 2); pl2.set(cx2 + 1 - ((j2 / 3) & 1), j2 + 61, 'iron', 1); } } // 위에서 늘어진 쇠사슬(옛 갱도의 승강 줄)
      pl2.lit({ amb: 0.34, lamps: [{ x: sh[0], y: F, r: 160, k: 0.35, c: '#a8c4ec', sx: 1.4 }, { x: sh[1], y: F, r: 140, k: 0.3, c: '#a8c4ec', sx: 1.4 }] });
      out.push({ par: 1, P: W, pane: pl2, K: AK });
    }
    if (kind === 'dorn') { // 낮고 넓은 방: 굵은 돌기둥 · 판자 방벽 · 가운데 큰 화로(따뜻한 빛 웅덩이 하나)
      var fd = apane(AW); rockWall(fd, 0, W, 0, F, 30, 331, 0);
      fd.lit({ amb: 0.22, lamps: [{ x: W / 2, y: F - 30, r: 300, k: 0.5, c: '#f0a040', sx: 1.6 }] });
      out.push({ par: 0.5, P: W, pane: fd, K: AK });
      var pd = apane(AW), CTd = F - 170;
      for (var y4 = 0; y4 < CTd + 20; y4++) for (var x4 = 0; x4 < W; x4++) { var e4 = CTd + vn(x4, 0, 50, 332, W / 50) * 20 - y4; if (e4 < 0) continue; pd.set(x4, y4, 'rock', (e4 < 3 ? 1 : -3) + facetW(x4, y4, 50, 333, 0.6)); }
      [W * 0.12, W * 0.88].forEach(function (cx, n) { var w0 = 28; for (var y = CTd; y < F; y++) { var ww = w0 + Math.round(Math.pow(1 - (y - CTd) / (F - CTd), 3) * 30) + Math.round((vn(y, n, 8, 334) - 0.5) * 6); for (var x = Math.round(cx - ww); x < cx + ww; x++) pd.set(((x % W) + W) % W, y, 'rock', (x < cx - ww + 4 ? 2 : x > cx + ww - 6 ? -2 : 0) + facetW(x, y, 25, 335, 1.4)); } }); // 굵은 돌기둥(위가 넓게 퍼진다)
      for (var pb = 0; pb < 9; pb++) { var bx2 = W * 0.26 + pb * 14 + (pb > 4 ? W * 0.3 : 0), bh = 44 + Math.floor(hsh(pb, 1, 336) * 30), tl = (hsh(pb, 2, 336) - 0.5) * 0.2; for (var j3 = 0; j3 < bh; j3++) { var xx = Math.round(bx2 + tl * j3); pd.rect(xx, F - j3 - 1, xx + 12, F - j3, 'plank', (xx === Math.round(bx2 + tl * j3) ? 0 : 0) + (j3 > bh - 3 ? 2 : 0)); pd.set(xx, F - j3 - 1, 'plank', 2); pd.set(xx + 11, F - j3 - 1, 'plank', -2); } } // 판자 방벽 둘
      pd.rect(W * 0.26 - 4, F - 40, W * 0.26 + 9 * 14 + W * 0.3, F - 36, 'timber', 1);
      floorBand(pd, W, 'dirt', 337, 1);
      var bz = W / 2; pd.poly([[bz - 22, F], [bz - 16, F - 26], [bz + 16, F - 26], [bz + 22, F]], 'soot', function (x, y) { return (x < bz - 8 ? 1 : x > bz + 8 ? -2 : 0) + (y < F - 23 ? 1 : 0) + ((y - F) % 8 === 0 ? -1 : 0); }); // 화로 통
      for (var q2 = -14; q2 <= 14; q2++) for (var r2 = 0; r2 < 6; r2++) if (Math.abs(q2) < 15 - r2 * 2) pd.set(bz + q2, F - 27 - r2, 'coalbed', 3 + (r2 < 2 ? 2 : 1) - (Math.abs(q2) > 10 ? 1 : 0), 0.6);
      pd.lit({ amb: 0.28, lamps: [{ x: bz, y: F - 34, r: 230, k: 0.75, c: '#f0a040', sx: 1.5 }] });
      flame(pd, bz, F - 32, 1);
      out.push({ par: 1, P: W, pane: pd, K: AK });
    }
    if (kind === 'fei') { // 좁은 틈: 벽이 가깝다 · 구멍(작은 이가 숨는 굴) · 뿌리 · 벽의 실금에서 새는 보랏빛
      var ff = apane(AW); rockWall(ff, 0, W, 0, F, 12, 341, 0);
      for (var h2 = 0; h2 < 22; h2++) { var hx = Math.floor(hsh(h2, 1, 342) * W), hy = F - 30 - Math.floor(hsh(h2, 2, 342) * 200), hr = 6 + hsh(h2, 3, 342) * 14; ff.ell(hx, hy, hr, hr * 0.7, 'rock', function (x, y, dx, dy, d) { return d > 0.7 ? (dy < 0 ? -1 : 2) : -5; }); }
      var cracks = []; for (var c3 = 0; c3 < 5; c3++) { var px = hsh(c3, 1, 343) * W, py = F - 20 - hsh(c3, 2, 343) * 220; cracks.push([px, py]); for (var j4 = 0; j4 < 60; j4++) { px += (hsh(c3, j4, 344) - 0.5) * 3; py += 1.6; ff.set(px, py, 'rock', -4, 0.9); ff.set(px + 1, py, 'rock', -3, 0.5); } }
      ff.lit({ amb: 0.33, lamps: cracks.map(function (p) { return { x: p[0], y: p[1] + 50, r: 110, k: 0.3, c: '#8a5cd8', sx: 0.8 }; }) });
      out.push({ par: 0.7, P: W, pane: ff, K: AK });
      var pf = apane(AW), CTe = F - 190;
      for (var x5 = 0; x5 < W; x5++) { var t5 = CTe + vn(x5, 0, 25, 345, W / 25) * 40; for (var y5 = 0; y5 < t5; y5++) pf.set(x5, y5, 'rock', (t5 - y5 < 3 ? 1 : -2)); }
      for (var rk = 0; rk < 26; rk++) { var rx = Math.floor(hsh(rk, 1, 346) * W), rl = 30 + Math.floor(hsh(rk, 2, 346) * 90), px5 = rx; for (var j5 = 0; j5 < rl; j5++) { px5 += hsh(rk, j5, 347) > 0.75 ? 1 : hsh(rk, j5, 347) < 0.2 ? -1 : 0; pf.set(px5, CTe + 10 + j5, 'bark', j5 < 4 ? 3 : 2 - (j5 > rl - 6 ? 1 : 0)); if (j5 < rl * 0.5) pf.set(px5 + 1, CTe + 10 + j5, 'bark', 1); } } // 뿌리
      floorBand(pf, W, 'dirt', 348, 1);
      pf.lit({ amb: 0.3, lamps: [] });
      out.push({ par: 1, P: W, pane: pf, K: AK });
    }
    if (kind === 'wall') { // 굴 벽(드는 곳: 굴 장면의 벽 타일 대신 · 바닥은 그리지 않는다)
      var fw = apane(AW); rockWall(fw, 0, W, 0, F + 20, 40, 351, 0);
      for (var c4 = 0; c4 < 6; c4++) { var cx4 = hsh(c4, 1, 352) * W, cy4 = 60 + hsh(c4, 2, 352) * 260; for (var j6 = 0; j6 < 50; j6++) { cx4 += (hsh(c4, j6, 353) - 0.5) * 4; cy4 += 1.8; fw.set(cx4, cy4, 'rock', -4); } }
      fw.lit({ amb: 0.3, lamps: [], extra: function (x, y) { return y < 140 ? -0.12 : y > F - 140 ? 0.03 : 0; } });
      out.push({ par: 0.5, P: W, pane: fw, K: AK });
    }
    if (kind !== 'wall') out.push({ par: 1.15, P: AW * AK * 1.4 | 0, pane: arenaFore(kind), K: AK });
    return out; }
  // 불(횃불 · 화로): 빛 칸 위에 불꽃 모양을 덧칠(움직이지 않는 심 · 일렁임은 화면이 얹는다)
  function flame(P, x, y, big) { var s = big ? 2 : 1; for (var j = 0; j < 12 * s; j++) { var w = Math.round((1 - j / (12 * s)) * 4 * s); for (var q = -w; q <= w; q++) { var e = 1 - Math.abs(q) / (w + 1); dot(P, x + q, y - j, e > 0.7 && j < 6 * s ? '#ffd27a' : e > 0.4 ? '#ff9a3a' : '#e0672a', 1); } } }
  function arenaFore(kind) { var W = AW * AK * 1.4 | 0, H = LH * AK, F = FLR * AK, P = hiPane(W, H), cols = kind === 'mira' ? ['#06080e', '#0c1220', '#1a2440'] : ['#050304', '#0b0708', '#150e0e'];
    for (var x = 0; x < W; x++) { var t = 70 + Math.max(0, vn(x, 0, 112, 361 + kind.length, W / 112) - 0.45) * 260; for (var y = 0; y < t; y++) dot(P, x, y, cols[t - y < 3 ? 2 : t - y < 8 ? 1 : 0], 1); // 위 가장자리: 늘어진 바위(화면 위를 어둡게 닫는다)
      var b = Math.max(0, vn(x, 0, 80, 371 + kind.length, W / 80) - 0.6) * 160; if (b > 2) for (var y2 = Math.floor(H - 40 - b); y2 < H; y2++) dot(P, x, y2, cols[y2 - (H - 40 - b) < 3 ? 2 : 0], 1); }
    return P; }
  // ---- 층 목록 ----
  var MAKERS = {
    forge: function () { return [{ par: 1, pane: forgePane('past').P }]; },
    forge_night: function () { return [{ par: 1, pane: forgePane('night').P }]; },
    forge_cold: function () { return [{ par: 1, pane: forgePane('cold').P }]; },
    forge_now: function () { return [{ par: 1, pane: forgePane('now').P }]; },
    star: function () { return [{ par: 0, pane: starPane().P }]; },
    snow_dawn: function () { return snowPanes2('dawn'); }, snow: function () { return snowPanes2('day'); }, snow_dusk: function () { return snowPanes2('dusk'); }, snow_night: function () { return snowPanes2('night'); },
    mine_gate: function () { return [{ par: 1, pane: gatePane().P }]; },
    tunnel: function () { return [{ par: 1, pane: tunnelPane(1200, 0).P }]; },
    tunnel_cart: function () { return [{ par: 1, pane: tunnelPane(320, 1).P }]; },
    b4_yor: function () { return arena('yor'); }, b4_mira: function () { return arena('mira'); }, b4_dorn: function () { return arena('dorn'); }, b4_fei: function () { return arena('fei'); }, cave_wall: function () { return arena('wall'); },
  };
  var FORE = {
    snow_dawn: function () { return [{ par: 1.3, P: 1120, K: 2, pane: snowFore2('dawn') }]; }, snow: function () { return [{ par: 1.3, P: 1120, K: 2, pane: snowFore2('day') }]; },
    snow_dusk: function () { return [{ par: 1.3, P: 1120, K: 2, pane: snowFore2('dusk') }]; }, snow_night: function () { return [{ par: 1.3, P: 1120, K: 2, pane: snowFore2('night') }]; },
    mine_gate: function () { return [{ par: 1, pane: gateFore() }]; },
  };
  var WID = { forge: 400, forge_night: 400, forge_cold: 400, forge_now: 400, star: 320, snow_dawn: 3200, snow: 3200, snow_dusk: 3200, snow_night: 3200, mine_gate: 400, tunnel: 1200, tunnel_cart: 320, b4_yor: 400, b4_mira: 400, b4_dorn: 400, b4_fei: 400, cave_wall: 400 };
  // 설원 길 위의 눈에 띄는 것(월드 x · 그림 이름)
  var LMK = [[520, 'lm_sign'], [1180, 'lm_stream'], [1720, 'lm_rock'], [2260, 'lm_tree'], [2780, 'lm_tree2']];
  function layers(id, fore) { var mk = (fore ? FORE : MAKERS)[id]; if (!mk) return []; return mk().map(function (L) { var p = L.pane; return { par: L.par, P: L.P || 0, K: L.K || 1, y0: Y0, w: p.w, h: p.h, d: p.d }; }); } // K = 칸 밀도(2 = 월드 한 칸에 두 칸 · P · w는 그 칸 단위)
  // ---- 화면 쪽: 캔버스로 한 번만 굽고, 시차대로 붙인다 ----
  var CV = {};
  function canv(id, fore) { var key = id + (fore ? '#f' : ''); if (CV[key]) return CV[key];
    var Ls = layers(id, fore).map(function (L) { var c = document.createElement('canvas'); c.width = L.w; c.height = L.h; var x = c.getContext('2d'); var im = x.createImageData(L.w, L.h); im.data.set(L.d); x.putImageData(im, 0, 0); return { par: L.par, P: L.P / L.K, K: L.K, y0: L.y0, w: L.w / L.K, h: L.h / L.K, cv: c }; });
    return CV[key] = Ls; }
  function blit(X, c, Ls) { for (var i = 0; i < Ls.length; i++) { var L = Ls[i], x0 = Math.round(c.sx(0, L.par)); if (L.P) { var s = ((x0 % L.P) + L.P) % L.P - L.P; for (var x = s; x < c.VW + L.P; x += L.P) { if (L.K > 1) X.drawImage(L.cv, x, L.y0, L.w, L.h); else X.drawImage(L.cv, x, L.y0); } } else if (L.K > 1) X.drawImage(L.cv, x0, L.y0, L.w, L.h); else X.drawImage(L.cv, x0, L.y0); } }
  var hs = function (a, b) { return hsh(a | 0, b | 0, 77); };
  // 눈 · 재 입자(난수 없이 시간과 번호로): 바람 세기 wind
  function flakes(X, c, n, col, wind, speed, sz) { var t = c.now, W = c.VW + 40; for (var i = 0; i < n; i++) { var sp = speed * (0.6 + hs(i, 1) * 0.8), y = ((hs(i, 2) * 260 + t * sp) % 260) - 60, x = ((hs(i, 3) * W + t * wind * sp * 0.5 + Math.sin(t * 1.3 + i) * 3 - c.camX * (0.8 + hs(i, 4) * 0.6)) % W + W) % W - 20;
    X.fillStyle = col[i % col.length]; var s = sz && hs(i, 5) > 0.8 ? 2 : 1; X.fillRect(Math.round(x), Math.round(y), s, s); } }
  function sparks(X, c, x0, y0, n) { var t = c.now; for (var i = 0; i < n; i++) { var T = 1.6 + hs(i, 7) * 1.4, k = ((t + hs(i, 8) * T) % T) / T, x = x0 + (hs(i, 9) - 0.5) * 30 + Math.sin(t * 3 + i) * 4 * k, y = y0 - k * (60 + hs(i, 10) * 50);
    X.fillStyle = k < 0.3 ? '#fff4d8' : k < 0.6 ? '#ffb347' : '#e0672a'; X.globalAlpha = 1 - k; X.fillRect(Math.round(x), Math.round(y), 1, 1); } X.globalAlpha = 1; }
  var D = {};
  function def(id, extra) { D[id] = { w: WID[id], light: extra && extra.light, draw: function (X, c) { blit(X, c, canv(id)); if (extra && extra.draw) extra.draw(X, c); }, fore: function (X, c) { if (FORE[id]) blit(X, c, canv(id, 1)); if (extra && extra.fore) extra.fore(X, c); } }; }
  def('forge', { draw: function (X, c) { var x = c.sx(196); c.put('coal_dying', x, 207 + Y0 + 0, 1); } }); // 서장: 「숯이 다 죽어 가거든」 — 활활 타는 불은 액자 · 종장 끝에만
  def('forge_night', { draw: function (X, c) { var x = c.sx(373), y = 152 - 26 - 5; X.fillStyle = '#ffb347'; X.fillRect(Math.round(x), y - 3, 1, 3); X.fillStyle = '#fff4d8'; X.fillRect(Math.round(x), y - 2, 1, 1); if (Math.sin(c.now * 7) > 0.6) { X.fillStyle = '#e0672a'; X.fillRect(Math.round(x), y - 4, 1, 1); } } });
  def('forge_cold', { fore: function (X, c) { var t = c.now; for (var i = 0; i < 26; i++) { var x = c.sx(70 + hs(i, 11) * 200 + Math.sin(t * 0.4 + i) * 6), y = 100 + hs(i, 12) * 50 + Math.sin(t * 0.3 + i * 2) * 5; X.fillStyle = 'rgba(232,238,242,' + (0.25 + 0.2 * Math.sin(t + i)).toFixed(2) + ')'; X.fillRect(Math.round(x), Math.round(y), 1, 1); } } });
  def('forge_now', { draw: function (X, c) { var x = c.sx(196); c.put('fx_campfire', x, 150, 1); sparks(X, c, x, 128, c.rm ? 0 : 14); /* 대검 날의 아주 작은 주황 점 */ var gx = c.sx(270), a = 0.55 + 0.45 * Math.sin(c.now * 2.2); X.fillStyle = 'rgba(255,122,26,' + a.toFixed(2) + ')'; X.fillRect(Math.round(gx), 24, 1, 1); } });
  def('star', { draw: function (X, c) { var x = Math.round(c.sx(232, 0)), y = 38, k = c.rm ? 0.8 : 0.6 + 0.4 * Math.sin(c.now * 1.7); X.fillStyle = '#ffffff'; X.fillRect(x, y, 1, 1); X.globalAlpha = k; X.fillStyle = '#e4f0ff'; X.fillRect(x - 1, y, 3, 1); X.fillRect(x, y - 1, 1, 3); X.globalAlpha = k * 0.6; X.fillStyle = '#a8c4ec'; X.fillRect(x - 3, y, 2, 1); X.fillRect(x + 2, y, 2, 1); X.fillRect(x, y - 3, 1, 2); X.fillRect(x, y + 2, 1, 2); X.globalAlpha = 1; } });
  ['snow_dawn', 'snow', 'snow_dusk', 'snow_night'].forEach(function (id) { def(id, {
    draw: function (X, c) { /* 먼 능선 위의 새 기둥(폐광) · 길 위 표지 */ var fx = c.sx(3050 * 0.15 + 210, 0.15); if (fx > -10 && fx < c.VW + 10) { X.fillStyle = id === 'snow_night' ? '#0e1424' : '#3a2a20'; X.fillRect(Math.round(fx), 104, 1, 6); X.fillRect(Math.round(fx) + 3, 104, 1, 6); X.fillRect(Math.round(fx) - 1, 103, 6, 1); }
      for (var i = 0; i < LMK.length; i++) { var x = c.sx(LMK[i][0]); if (x < -80 || x > c.VW + 80) continue; c.put(LMK[i][1] + (id === 'snow_night' ? '' : ''), x, 156, 1); } },
    fore: function (X, c) { flakes(X, c, c.rm ? 30 : 90, id === 'snow_night' ? ['#9fb0c4', '#5a6a88'] : ['#ffffff', '#e8eef2', '#c7d2e0'], id === 'snow_dusk' ? 26 : 14, 22, 1); } }); });
  def('mine_gate', { draw: function (X, c) { [256 - 44, 256 + 44].forEach(function (tx) { c.put('torch_wall', c.sx(tx), 152 - 62 + 30, 1); }); } });
  def('tunnel', { fore: function (X, c) { flakes(X, c, c.rm ? 0 : 18, ['#4d443c', '#3a332e'], 0, 8, 0); } });
  def('tunnel_cart', {});
  ['b4_yor', 'b4_mira', 'b4_dorn', 'b4_fei', 'cave_wall'].forEach(function (id) { def(id, {}); });
  // 입자(화면의 장면이 부른다): 눈 · 재 · 화로 불티
  var part = {
    snow: function (X, c, n, wind) { flakes(X, c, n == null ? 90 : n, ['#ffffff', '#e8eef2', '#c7d2e0'], wind == null ? 14 : wind, 22, 1); },
    ash: function (X, c, n) { flakes(X, c, n == null ? 60 : n, ['#b8b2ac', '#8a8580', '#5e5a56'], 3, 9, 0); },
    sparks: function (X, c, x, y, n) { sparks(X, c, x, y, n == null ? 12 : n); },
  };
  return { defs: D, layers: layers, part: part, LMK: LMK, Y0: Y0, W: WID, meta: { tunnel: { forks: FORKS.tunnel, rubble: 1200 - 120, signDx: 36, mouth: [-22, 22] }, tunnel_cart: { cart: 190 } } };
}
