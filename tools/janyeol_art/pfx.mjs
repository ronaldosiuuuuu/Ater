// Bake pixelfx effects (MIT, Patch · Hugo Duprez) into small recoloured sprite frames for 잔열.
// node tools/janyeol_art/pfx.mjs  → pfx.json (구운 결과는 저장소에 두고, 효과를 바꿀 때만 다시 굽는다)  (read by pfx.js; the build turns steps into palette chars)
// Each pixel: box-averaged down by `k`, alpha < .22 dropped, alpha < .62 → the A ramp, colour by luminance onto the ramp.
import { writeFileSync } from 'node:fs';
const FX = new URL('../../.claude/skills/pixelfx/tools/lib/fxlib.mjs', import.meta.url).href;
const { loadEffect, renderFrames } = await import(FX);

const JOBS = [
  // name, effect, k (downscale), ramp, frames (max), fps, opts, lumGamma, crop {x0,y0,x1,y1} in source px (optional)
  ['fx_campfire', 'fire/campfire', 2, 'fire', 8, 10, {}, 0.9],
  ['fx_coals', 'fire/campfire', 2, 'fire', 6, 6, {}, 1.6, null, { coalsOnly: 1 }],
  ['fx_hit_spark', 'impacts/hit-spark', 2, 'fire', 6, 14, {}, 0.8],
  ['fx_flint', 'impacts/hit-spark', 4, 'fire', 4, 14, {}, 0.7],
  ['fx_parry', 'impacts/parry', 2, 'sfx', 8, 14, {}, 0.8],
  ['fx_blunt', 'impacts/blunt-hit', 2, 'dust', 7, 12, {}, 0.9],
  ['fx_thrust', 'melee/thrust', 2, 'sfx', 6, 14, {}, 0.8],
  ['fx_uppercut', 'melee/uppercut', 2, 'dust', 7, 14, {}, 0.8],
  ['fx_dissolve', 'spawn/dissolve-burn', 2, 'fire', 10, 8, {}, 0.9],
  ['fx_soul', 'spawn/soul-rise', 2, 'fire', 10, 8, {}, 1.0],
  ['fx_burning', 'status/burning', 2, 'fire', 6, 10, {}, 0.9],
  ['fx_hand_burn', 'status/burning', 4, 'fire', 6, 10, {}, 0.9],
  ['fx_spirit', 'fire/spirit-flame', 2, 'tblue', 8, 10, {}, 0.9],
  ['fx_charge', 'lightning/charge-up', 2, 'fire', 10, 10, {}, 0.9],
  ['fx_firering', 'fire/fire-ring', 2, 'fire', 10, 10, {}, 0.9],
  ['fx_pillar', 'fire/flame-pillar', 3, 'fire', 10, 10, {}, 0.9],
  ['fx_star', 'pickups/power-star', 2, 'tblue', 6, 8, {}, 0.9],
  ['fx_shatter', 'ice/ice-shatter', 2, 'sfx', 8, 12, {}, 0.9],
  ['flame_mem_lo', 'fire/campfire', 2, 'fire', 8, 8, {}, 1.7],
  ['flame_true', 'fire/spirit-flame', 1, 'tblue', 8, 10, {}, 0.75],
];
const RAMPN = { fire: 8, sfx: 5, dust: 4, tblue: 5, rift: 5, gold: 5 };
const HASA = { fire: 1, sfx: 1, dust: 1, tblue: 1, rift: 1, gold: 1 };
const out = {};
for (const [name, id, k, ramp, maxF, fps, opts, gam, crop, flags = {}] of JOBS) {
  const fx = await loadEffect(id);
  const r = renderFrames(fx, { bg: 'none', actor: false, options: opts, seed: 7 });
  const [OX, OY] = fx.meta.origin;
  const pick = []; const n = r.n; const m = Math.min(maxF, n);
  // spread the picks over the lively part (skip the very first empty frames)
  let first = 0; for (; first < n; first++) { const a = r.frames[first].clear; let any = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 40) { any = 1; break; } if (any) break; }
  const cnt = fi => { const a = r.frames[fi].clear; let c = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 90) c++; return c; };
  let last = n - 1; const peak = Math.max(...r.frames.map((_, i) => cnt(i))); while (last > first && cnt(last) < peak * 0.04) last--;
  for (let i = 0; i < m; i++) pick.push(Math.min(n - 1, first + Math.round(i * (last - first) / Math.max(1, m - 1))));
  const W = Math.floor(r.w / k), H = Math.floor(r.h / k), N = RAMPN[ramp];
  const frames = pick.map(fi => {
    const a = r.frames[fi].clear; const rows = [];
    for (let y = 0; y < H; y++) { let row = '';
      for (let x = 0; x < W; x++) {
        let R = 0, G = 0, B = 0, A = 0;
        for (let yy = 0; yy < k; yy++) for (let xx = 0; xx < k; xx++) { const i = ((y * k + yy) * r.w + x * k + xx) * 4, al = a[i + 3] / 255; R += a[i] * al; G += a[i + 1] * al; B += a[i + 2] * al; A += al; }
        const al = A / (k * k);
        if (al < 0.36) { row += '.'; continue; }
        R /= A; G /= A; B /= A;
        if (flags.coalsOnly && y * k < OY - 14) { row += '.'; continue; }
        const l = Math.pow((0.3 * R + 0.55 * G + 0.15 * B) / 255, gam);
        const s = Math.max(0, Math.min(N - 1, Math.round(l * (N - 1))));
        row += al < 0.72 && HASA[ramp] ? String.fromCharCode(97 + s) : String(s);
      }
      rows.push(row); }
    return rows;
  });
  // crop to the union box
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  frames.forEach(f => f.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] !== '.') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
  const fr = frames.map(f => f.slice(y0, y1 + 1).map(row => row.slice(x0, x1 + 1)));
  out[name] = { ramp, fps, w: x1 - x0 + 1, h: y1 - y0 + 1, ax: Math.round(OX / k) - x0, ay: Math.round(OY / k) - y0, f: fr, src: id, loop: !!fx.meta.loop };
  console.log(name, id, out[name].w + 'x' + out[name].h, fr.length + 'f');
}
writeFileSync(new URL('./pfx.json', import.meta.url), JSON.stringify(out));
