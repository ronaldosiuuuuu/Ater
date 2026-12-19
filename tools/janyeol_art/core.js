// core: palette, canvas with per-pixel form (normal), computed shading, seams, selective outline, PNG out.
'use strict';
const zlib = require('zlib');

// ---------- palette: material ramps dark -> light ----------
const RAMPS = {
  skin:   ['#3a1f18','#6e3f2c','#a8694a','#cf9670','#ecc29c'],
  hairU:  ['#110c0b','#231915','#3a2a23','#574038'],
  cloak:  ['#0e121c','#19212f','#263449','#3a4f6c','#587296'],
  gamb:   ['#16171b','#25272e','#393c45','#53575f','#70747e'],
  coatD:  ['#110d10','#1c161a','#282024','#352b2f','#45393b'],
  skinD:  ['#2e2523','#4d403a','#6e5f55','#8e7d70','#ae9d8e'],
  robeN:  ['#0a080c','#141016','#1f1922','#2c2430','#3b313f'],
  hairW:  ['#4c4844','#7a756e','#aaa49a','#d8d2c6','#f4f0e6'],
  woodD:  ['#1c1714','#322a23','#4a3f34','#625547'],
  ash:    ['#3e3431','#5e4e47','#7e6a5e'],
  eyeU:   ['#3a4a5c','#7d93a8'],
  eyeY:   ['#3a2c1e','#6e5232'],
  leath:  ['#22140e','#3c2518','#5c3a22','#82573a'],
  pants:  ['#181412','#2a221e','#3d322c','#54463d'],
  boot:   ['#120c0b','#281b15','#433027'],
  steel:  ['#262b37','#475062','#737e92','#aab4c4','#e2e8f2'],
  grip:   ['#26120b','#4e2d1a','#7a4a2a'],
  iron:   ['#1b1a20','#36333d','#57535f','#85808e'],
  ember:  ['#3a0e0a','#8a1e12','#d8441c','#ff8a3a','#ffd27a','#fff4d8'],
  coat:   ['#1f0d13','#3a1820','#58262c','#7a383a','#9a524c'],
  hairY:  ['#1c130f','#3a281c','#5a412e','#7a5d44'],
  wood:   ['#26170e','#4e321c','#7a552f','#a67f4c'],
  hairI:  ['#200e0d','#451e19','#6e3428','#964d35'],
  dress:  ['#121a19','#1f2d2a','#30443e','#475f55'],
  apron:  ['#2a2117','#4e3e28','#73603c','#9a855a'],
  hairM:  ['#0f1016','#1f2230','#343a4e','#4c5470'],
  hairF:  ['#2a1c10','#4c3420','#72522f','#987244'],
  hairB:  ['#120e0e','#272020','#3e3434','#585050'],
  robe:   ['#0d0a0f','#1a151e','#29222f','#3b3343'],
  pale:   ['#4a3a38','#86706a','#c4b0a6'],
  redeye: ['#6a0e1c','#c0263a','#ff6a72'],
  thread: ['#07030b','#2c1442','#5c2c8e'],
  rift:   ['#000000','#2a0c4e','#6a2cc0','#a874ff','#f2eaff'],
  rock:   ['#09070c','#100c14','#17121d','#211a29','#2e2438'],
  ground: ['#140e11','#21181b','#33282a','#4a3b37','#62504a'],
  scar:   ['#c98a7a'],
  white:  ['#fffaf0'],
  str:    ['#cfc6b2'],
  black:  ['#000000'],
  // effect ramps (art.md 빛깔 묶음) — pixelfx bakes are recoloured onto these
  fire:   ['#2a1a14','#6b4a3a','#c8401c','#e05a20','#ff7a1a','#ffb347','#ffd070','#fff4d8'],
  fireA:  ['#2a1a1499','#6b4a3a88','#c8401c99','#e05a2099','#ff7a1aaa','#ffb347aa','#ffd070aa','#fff4d8aa'],
  smoke:  ['#1a141299','#3b2a2277','#5e544e55'],
  snowc:  ['#26304a','#6a7a94','#9fb0c4','#c7b8d8','#e8eef2'],
  ashc:   ['#5e5a56','#8a8580','#b8b2ac'],
  gold:   ['#3a2a14','#7a5a2a','#b08850','#d8b07a','#f4dcae'],
  sepia:  ['#2e1a10','#5c3520','#8c5a34','#c08c56','#e8c48c','#fbe6bc'],
  goldA:  ['#3a2a1499','#7a5a2a99','#b0885099','#d8b07aaa','#f4dcaeaa'],
  sfx:    ['#2a3038','#5a6676','#9aa6b6','#d4dce6','#ffffff'],
  sfxA:   ['#2a303899','#5a667699','#9aa6b699','#d4dce6aa','#ffffffaa'],
  dust:   ['#3b2a22','#6a5040','#9a8068','#c8b49a'],
  dustA:  ['#3b2a2288','#6a504088','#9a806888','#c8b49a88'],
  tblue:  ['#2a3a5a','#5a7aa8','#a8c4ec','#e4f0ff','#ffffff'],
  tblueA: ['#2a3a5a88','#5a7aa899','#a8c4ec99','#e4f0ffaa','#ffffffaa'],
  bark:   ['#0e0a08','#1c1410','#2e2218','#443222','#5c4630'],
  riftA:  ['#00000099','#2a0c4e99','#6a2cc099','#a874ffaa','#f2eaffaa'],
  // 고해상 근접 판(hr.js): 그늘은 보랏빛 어둠 → 빛은 불빛 주황으로 이어지는 한 줄 램프(빛 하나 = 화혼제 불)
  skinX:  ['#100912','#24131c','#421e20','#6e2e24','#a24c2e','#d27840','#f4a862','#ffd8a0'],
  hairX:  ['#060408','#0f0a10','#1a1216','#2c1a18','#4a2a1c','#73401f'],
  coatX:  ['#07060b','#0e0b13','#18121c','#251a20','#3a2420','#5a3422','#84502c'],
  ashX:   ['#0e0b12','#221c22','#3a3234','#5a5050','#82766e','#aa9c8e'],
  clothX: ['#0c0a0e','#1c1618','#33282a','#54403a','#7e6250','#a88a6c'],
  leathX: ['#0a0608','#1a0e0c','#2e1a12','#4a2a18','#70401e','#9a5e2a'],
  steelX: ['#0c0c14','#1c1c28','#34343e','#585660','#8a8282','#c4b6a6'],
  violX:  ['#12061e','#2a0c4e','#4a1a86','#7a3cd0','#b088ff','#e8dcff'],
  // 밤빛(굴 틈의 찬 빛 · cu_tear): 살 · 이벨 머리 · 옷
  skinN:  ['#0b0912','#181220','#2a1e2c','#43303a','#634448','#86605c','#ab8378','#d4ad9c'],
  hairIX: ['#0c0608','#1c0d0d','#351814','#56271e','#7a3a28','#9c5434'],
  dressX: ['#080c0e','#101818','#1a2826','#283c38','#3a5450','#56726a'],
};
const OUT = '#07050a';
// shared ramps (same colours, fewer palette chars)
RAMPS.grip = RAMPS.leath.slice(0, 3); RAMPS.hairF = RAMPS.hairY; RAMPS.hairB = RAMPS.hairU; RAMPS.robe = RAMPS.robeN;
RAMPS.boot = RAMPS.hairU.slice(0, 3); RAMPS.black = [OUT];
// char pool (no '.', no quotes/backslash). 'k' = outline.
const POOL = 'abcdefghijlmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&*+-/:;<=>?@^_~|(){}[],"`' + 'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõöøùúûüýþÿ'
  + 'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρστυφχψωАБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдежзийклмнопрстуфхцчшщъыьэюяĀāĂăĄąĆćĈĉĊċČčĎďĐđĒēĔĕĖėĘęĚěĜĝĞğĠġĢģĤĥĦħĨĩĪīĬĭĮįİıĲĳĴĵĶķĸĹĺĻļĽľĿŀŁłŃńŅņŇňŉŊŋŌōŎŏŐőŒœŔŕŖŗŘřŚśŜŝŞşŠšŢţŤťŦŧŨũŪūŬŭŮůŰűŲųŴŵŶŷŸŹźŻżŽž';
const PAL = { k: OUT }; let pi = 0; const BYHEX = { [OUT]: 'k' };
function chOf(m, s) { const col = RAMPS[m][s]; if (BYHEX[col]) return BYHEX[col]; const c = pi < POOL.length ? POOL[pi++] : String.fromCharCode(0x1E00 + (pi++ - POOL.length)); if (pi > POOL.length + 255) throw new Error('pool full'); /* 2단계: 옛 그림 + 다시 칠한 그림이 함께 색을 잡는 동안(빌드는 쓰인 색만 남긴다) */ PAL[c] = col; BYHEX[col] = c; return c; }
const CH = {}; for (const m in RAMPS) CH[m] = new Proxy([], { get: (t, k) => (typeof k === 'string' && /^\d+$/.test(k)) ? chOf(m, +k) : t[k] });

// ---------- vector helpers ----------
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, s) => [a[0] * s, a[1] * s], len: a => Math.hypot(a[0], a[1]),
  nrm: a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; },
  dot: (a, b) => a[0] * b[0] + a[1] * b[1], perp: a => [-a[1], a[0]],
  lerp: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
  dir: ang => [Math.sin(ang), Math.cos(ang)], // ang from straight down, + toward +x
  rot: (p, c, a) => { const s = Math.sin(a), co = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * s, c[1] + x * s + y * co]; },
};
// light from top-left, toward viewer
const L = (() => { const l = [-0.62, -0.68, 0.5]; const n = Math.hypot(...l); return l.map(x => x / n); })();

// ---------- canvas ----------
class Cv {
  constructor(w, h, ox, oy) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.px = new Array(w * h).fill(null); this.pid = 0; this.xf = null; }
  // world (origin at feet center, y down) -> canvas pixel coords
  T(p) { if (this.xf) p = this.xf(p); return [p[0] + this.ox, p[1] + this.oy]; }
  put(x, y, o) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.px[y * this.w + x] = o; }
  get(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null; return this.px[y * this.w + x]; }
  part(o) { return Object.assign({ id: ++this.pid, dim: 0, line: o.noLine ? 0 : 1 }, o); }
  // capsule a->b radius r0->r1
  cap(a, b, r0, r1, mat, o = {}) {
    a = this.T(a); b = this.T(b); const P = this.part(Object.assign({ mat }, o));
    const ab = V.sub(b, a), L2 = V.dot(ab, ab) || 1e-6, R = Math.max(r0, r1);
    const x0 = Math.floor(Math.min(a[0], b[0]) - R - 1), x1 = Math.ceil(Math.max(a[0], b[0]) + R + 1);
    const y0 = Math.floor(Math.min(a[1], b[1]) - R - 1), y1 = Math.ceil(Math.max(a[1], b[1]) + R + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const p = [x + 0.5, y + 0.5]; let t = V.dot(V.sub(p, a), ab) / L2; t = Math.max(0, Math.min(1, t));
      const c = V.add(a, V.mul(ab, t)), d = V.sub(p, c), r = r0 + (r1 - r0) * t, dl = V.len(d);
      if (dl <= r + 0.02) {
        let nx = d[0] / (r + 0.6), ny = d[1] / (r + 0.6); const q = Math.min(0.97, Math.hypot(nx, ny)); const s = q / (Math.hypot(nx, ny) || 1); nx *= s; ny *= s;
        this.put(x, y, { P, n: [nx, ny, Math.sqrt(1 - q * q)], u: t, lx: x - a[0], ly: y - a[1] });
      }
    }
    return P;
  }
  ell(c, rx, ry, mat, o = {}) {
    c = this.T(c); const P = this.part(Object.assign({ mat }, o)); const ang = (o.ang || 0) + (this.xa || 0);
    const s = Math.sin(ang), co = Math.cos(ang);
    for (let y = Math.floor(c[1] - Math.max(rx, ry) - 1); y <= c[1] + Math.max(rx, ry) + 1; y++)
      for (let x = Math.floor(c[0] - Math.max(rx, ry) - 1); x <= c[0] + Math.max(rx, ry) + 1; x++) {
        const dx = x + 0.5 - c[0], dy = y + 0.5 - c[1];
        const lx = dx * co + dy * s, ly = -dx * s + dy * co; // local (unrotated)
        const e = (lx / rx) ** 2 + (ly / ry) ** 2;
        if (e <= 1.0) {
          let nx = dx / (rx + 0.5), ny = dy / (ry + 0.5); const q = Math.min(0.97, Math.hypot(nx, ny)); const k = q / (Math.hypot(nx, ny) || 1);
          this.put(x, y, { P, n: [nx * k, ny * k, Math.sqrt(1 - q * q)], lx, ly });
        }
      }
    return P;
  }
  // polygon; form: 'bevel' (edges turn away), 'round' (bbox dome), 'ridge' (two faces split by axis), 'flat'
  poly(pts, mat, o = {}) {
    pts = pts.map(p => this.T(p)); const P = this.part(Object.assign({ mat }, o));
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of pts) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2 + 0.5, hh = (y1 - y0) / 2 + 0.5;
    const form = o.form || 'bevel', b = o.bevel || 2.2;
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      const p = [x + 0.5, y + 0.5]; let ins = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const a = pts[i], c = pts[j];
        if ((a[1] > p[1]) !== (c[1] > p[1]) && p[0] < (c[0] - a[0]) * (p[1] - a[1]) / (c[1] - a[1]) + a[0]) ins = !ins;
      }
      if (!ins) continue;
      let n;
      if (form === 'round') { let nx = (p[0] - cx) / hw * 0.85, ny = (p[1] - cy) / hh * 0.85; if (o.tilt) { nx += o.tilt[0]; ny += o.tilt[1]; } const q = Math.min(0.97, Math.hypot(nx, ny)); const k = q / (Math.hypot(nx, ny) || 1); n = [nx * k, ny * k, Math.sqrt(1 - q * q)]; }
      else if (form === 'ridge') { const ax = o.axis; const side = Math.sign(V.dot(V.sub(p, this.T(ax[0])), V.perp(V.nrm(V.sub(this.T(ax[1]), this.T(ax[0])))))) || 1; const pp = V.mul(V.perp(V.nrm(V.sub(this.T(ax[1]), this.T(ax[0])))), side * 0.6); n = [pp[0], pp[1], 0.8]; }
      else {
        let best = 1e9, bn = [0, 0];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const a = pts[j], c = pts[i], ab = V.sub(c, a), l2 = V.dot(ab, ab) || 1e-6; let t = V.dot(V.sub(p, a), ab) / l2; t = Math.max(0, Math.min(1, t));
          const q = V.add(a, V.mul(ab, t)), d = V.len(V.sub(p, q)); if (d < best) { best = d; bn = V.nrm(V.sub(p, [cx, cy])); const en = V.nrm(V.perp(ab)); bn = V.dot(en, V.sub(p, [cx, cy])) > 0 ? en : V.mul(en, -1); }
        }
        const t = form === 'flat' ? 0 : Math.max(0, 1 - best / b) * 0.8; let nx = bn[0] * t + (o.tilt ? o.tilt[0] : 0), ny = bn[1] * t + (o.tilt ? o.tilt[1] : 0);
        const q = Math.min(0.97, Math.hypot(nx, ny)); const k = q / (Math.hypot(nx, ny) || 1); n = [nx * k, ny * k, Math.sqrt(1 - q * q)];
      }
      this.put(x, y, { P, n, lx: p[0] - cx, ly: p[1] - cy });
    }
    return P;
  }
  // single pixel with a forced ramp step (relative: step index, or -1 = darkest)
  dot(p, mat, step, o = {}) { p = this.T(p); const P = this.part(Object.assign({ mat, step }, o)); this.put(Math.floor(p[0]), Math.floor(p[1]), { P, n: [0, 0, 1] }); return P; }
  line(a, b, mat, step, o = {}) {
    a = this.T(a); b = this.T(b); const P = this.part(Object.assign({ mat, step }, o));
    let x0 = Math.floor(a[0]), y0 = Math.floor(a[1]); const x1 = Math.floor(b[0]), y1 = Math.floor(b[1]);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
    for (;;) { this.put(x0, y0, { P, n: [0, 0, 1] }); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    return P;
  }
  // recolour existing pixels of a given part through fn(cell,x,y) -> {mat,step}|null
  paint(fn) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const c = this.get(x, y); if (c) { const r = fn(c, x, y); if (r) Object.assign(c, r); } } }
}

// shade to a char grid
function shade(cv, opt = {}) {
  const { w, h } = cv; const out = Array.from({ length: h }, () => new Array(w).fill('.'));
  const step = (c) => {
    const P = c.P, R = RAMPS[c.mat || P.mat], N = R.length;
    let s;
    const fs = c.step != null ? c.step : P.step;
    if (fs != null) s = fs < 0 ? N + fs : fs;
    else {
      const LL = opt.L || L; let I = c.n[0] * LL[0] + c.n[1] * LL[1] + c.n[2] * LL[2];
      if (opt.lamps && c.px != null) for (const lp of opt.lamps) { const dx = lp.x - c.px, dy = lp.y - c.py, d = Math.hypot(dx, dy) || 1; if (d > lp.r) continue; const nd = Math.max(0, (c.n[0] * dx + c.n[1] * dy) / d * 0.8 + c.n[2] * 0.35); I += (lp.s || 1) * nd * Math.pow(1 - d / lp.r, lp.p || 1.5); }
      if (opt.amb) I += opt.amb;
      const v = Math.max(0, Math.min(0.999, (I + (P.amb != null ? P.amb : 0.32)) / (P.k || 1.3)));
      s = P.hard ? (v < P.hard[3] ? P.hard[0] : v < P.hard[4] ? P.hard[1] : P.hard[2]) : Math.floor(v * N) + (P.lift || 0); // hard = [어둠, 중간, 밝음, 문턱1, 문턱2]: 빛을 세 단으로 끊는다(굳은 그늘)
      if (P.pat) s += P.pat(c);
      s -= P.dim;
      if (c.dd) s -= c.dd;
      if (c.adj) s += c.adj;
    }
    return Math.max(P.min || 0, Math.min(N - 1, s));
  };
  // seams: a pixel next to a part that is in front (higher id) and outlined gets one step darker
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = cv.get(x, y); if (!c) continue; c.dd = 0;
    if (c.P.step != null || c.P.noSeam) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const q = cv.get(x + dx, y + dy);
      if (q && q.P.id > c.P.id && q.P.line && !q.P.noOutline && q.P.mat !== c.P.mat || (q && q.P.id > c.P.id && q.P.seam)) { c.dd = q.P.seamD || 1; break; }
    }
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = cv.get(x, y); if (c) { c.px = x + 0.5; c.py = y + 0.5; const m = c.mat || c.P.mat; out[y][x] = CH[m][step(c)]; } }
  // outline: empty pixels 4-adjacent to an outlined part
  const isFig = (x, y) => { const c = cv.get(x, y); return c && !c.P.noOutline; };
  const ol = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (cv.get(x, y)) continue;
    let hit = null, side = 0;
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) if (isFig(x + dx, y + dy)) { hit = cv.get(x + dx, y + dy); side |= (dx > 0 || dy > 0) ? 1 : 2; }
    if (!hit) continue;
    // selective: an outline that sits up/left of the figure (lit side) takes the part's darkest step
    const lit = !(side & 2) && opt.selective !== false;
    const m = hit.mat || hit.P.mat;
    ol.push([x, y, lit && RAMPS[m].length > 2 && !hit.P.kOut ? CH[m][0] : 'k']);
  }
  for (const [x, y, ch] of ol) out[y][x] = ch;
  return out.map(r => r.join(''));
}

// crop a set of frames to their union box (+pad) ; returns {w,h,ax,ay,f}
function crop(frames, ox, oy, groundY, pad = 0) {
  let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1;
  for (const f of frames) f.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } });
  x0 -= pad; y0 -= pad; x1 += pad;
  const yb = Math.max(y1, oy + groundY - 1);
  const f = frames.map(fr => fr.slice(y0, yb + 1).map(r => r.slice(x0, x1 + 1)));
  return { w: x1 - x0 + 1, h: yb - y0 + 1, ax: ox - x0, ay: oy + groundY - y0, f, dx: x0, dy: y0 };
}

// ---------- PNG ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function png(w, h, rgba) {
  const chunk = (t, d) => { const len = Buffer.alloc(4); len.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const cr = Buffer.alloc(4); cr.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, cr]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6; ih[10] = 0; ih[11] = 0; ih[12] = 0;
  const raw = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
const hex = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

module.exports = { RAMPS, CH, PAL, V, Cv, shade, crop, png, hex, L, chOf };
