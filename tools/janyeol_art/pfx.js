'use strict';
// pixelfx bakes (pfx.mjs → pfx.json) turned into palette chars. 이펙트 일부는 pixelfx(MIT, Patch · Hugo Duprez)를 옮겼다.
const fs = require('fs');
const { CH } = require('./core');
function build() {
  const S = {}; const J = JSON.parse(fs.readFileSync(__dirname + '/pfx.json', 'utf8'));
  for (const n in J) {
    const o = J[n], R = CH[o.ramp], RA = CH[o.ramp + 'A'] || R;
    S[n] = { w: o.w, h: o.h, ax: o.ax, ay: o.ay, fps: o.fps, loop: o.loop ? 1 : 0, f: o.f.map(f => f.map(row => [...row].map(c => c === '.' ? '.' : c >= 'a' ? RA[c.charCodeAt(0) - 97] : R[+c]).join(''))) };
  }
  return S;
}
module.exports = { build };
