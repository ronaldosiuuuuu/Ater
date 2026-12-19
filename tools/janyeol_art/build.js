'use strict';
// 잔열 도트 표 ui/data/janyeol-spr.js 를 뽑는다.
//   node tools/janyeol_art/build.js            → 파일을 다시 쓴다
//   node tools/janyeol_art/build.js --check    → 뽑은 것이 지금 파일과 다르면 실패(exit 1). 관문(tools/gate.sh)이 돌린다
//   node tools/janyeol_art/build.js --out 파일 → 다른 곳에 쓴다
const fs = require('fs'), path = require('path');
const { PAL } = require('./core');
const MODS = require('./mods');
const S = MODS.all();
// 어둠 속 단원(미라 · 도른 · 페이 · 단장)의 전투 · 컷 그림에도 위 · 왼쪽 테빛(뒷줄 *_still과 같은 것) — 굴 어둠에서 몸이 벽에 묻히지 않게
{ const { rimLight } = require('./others'), seen = new Set(); for (const k in S) if (/^(mira|dorn|fei|boss)_/.test(k) && !/_still$/.test(k) && S[k].px !== 2 && !seen.has(S[k])) { seen.add(S[k]); S[k].f = S[k].f.map(rimLight); } }
const ROOT = path.resolve(__dirname, '..', '..');
const CHECK = process.argv.includes('--check');
const OUTF = process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : path.join(ROOT, 'ui', 'data', 'janyeol-spr.js');
// palette: only chars actually used; the most used colours get one-byte ASCII letters (smaller file)
const freq = new Map(); for (const k in S) for (const f of S[k].f) for (const r of f) for (const c of r) if (c !== '.') freq.set(c, (freq.get(c) || 0) + 1);
for (const c of freq.keys()) if (c !== 'k' && !PAL[c]) throw new Error('char without colour ' + c);
const ASC = [...'abcdefghijlmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!#$%&*+-/:;<=>?@^_~|(){}[],"`'];
const EXT = [...'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõöøùúûüýþÿΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩαβγδεζηθικλμνξοπρστυφχψωАБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдежзийклмнопрстуфхцчшщъыьэюяĀāĂăĄąĆćĈĉĊċČčĎďĐđĒēĔĕĖėĘęĚěĜĝĞğĠġĢģĤĥĦħĨĩĪīĬĭĮį'];
const byFreq = [...freq.entries()].filter(([c]) => c !== 'k').sort((a, b) => b[1] - a[1]).map(([c]) => c);
const MAP = { k: 'k', '.': '.' }; const pal = {}; byFreq.forEach((c, i) => { const n = i < ASC.length ? ASC[i] : i - ASC.length < EXT.length ? EXT[i - ASC.length] : String.fromCharCode(0x1E00 + i - ASC.length - EXT.length); if (!n || i - ASC.length - EXT.length > 255) throw new Error('too many colours'); MAP[c] = n; pal[n] = PAL[c]; });
pal.k = PAL.k;
{ const done = new Set(); for (const k in S) { const s = S[k]; if (done.has(s)) continue; done.add(s); s.f = s.f.map(f => f.map(r => { let o = ''; for (const c of r) o += MAP[c]; return o; })); } } // 같은 그림을 두 열쇠가 나눠 쓰면 한 번만 바꾼다
// order: the old names first (the screen of v.0.0.39 reads them), then the rest by group
const OLD = ['ulan_idle','ulan_walk','ulan_atk','ulan_atk1','ulan_roll','ulan_hit','ulan_down','ulan_talk','ulan_idle1','ulan_walk1',
  'ibel_idle','ibel_shout','ibel_point','yor_idle','yor_draw','yor_shoot','yor_smile','yor_smile_old','mira_still','dorn_still','fei_still','boss_still','priest_fall','priest_down',
  'rift','arrow','ember','knot','blade_glow','blade_broken','blade_tip','stars_ceiling','cave_back','cave_floor','mine_cart','torch_wall',
  'bust_ulan','bust_ibel','bust_yor','bust_yor_old','bust_boss','bust_noin'];
for (const k of OLD) if (!S[k]) throw new Error('missing old sprite ' + k);
const ORDER = OLD.concat(Object.keys(S).filter(k => !OLD.includes(k)));
const BASE = ['w', 'h', 'ax', 'ay', 'fps', 'f', 'dx', 'dy', 'pts', 'sh', 'g', 'base'];
// LZ: all frames of a sprite as one string; a copy of an earlier stretch = '¤' + distance (3 base-36) + length (2 base-36).
// Runs of one colour are copies at distance 1; the same pixels in the frame before are copies at distance w×h.
const ESC = '\u00a4';
function lz(str) {
  const n = str.length, head = new Map(), prev = new Int32Array(n); let o = '';
  const key = i => str.substr(i, 4);
  const add = i => { if (i + 4 > n) return; const k = key(i); prev[i] = head.has(k) ? head.get(k) : -1; head.set(k, i); };
  for (let i = 0; i < n;) {
    let bl = 0, bd = 0;
    if (i + 4 <= n) { let j = head.has(key(i)) ? head.get(key(i)) : -1, tries = 0;
      while (j >= 0 && tries++ < 96) { const d = i - j; if (d >= 46656) break; let l = 0; while (l < 1295 && i + l < n && str[j + l] === str[i + l]) l++; if (l > bl) { bl = l; bd = d; if (l >= 1295) break; } j = prev[j]; } }
    if (bl >= 7) { o += ESC + bd.toString(36).padStart(3, '0') + bl.toString(36).padStart(2, '0'); for (let k = 0; k < bl; k++) add(i + k); i += bl; }
    else { o += str[i]; add(i); i++; }
  }
  if (/['\\\n]/.test(o)) throw new Error('bad char in frame');
  return o;
}
function unlz(z) { let o = ''; for (let i = 0; i < z.length;) { if (z[i] === ESC) { const d = parseInt(z.substr(i + 1, 3), 36), l = parseInt(z.substr(i + 4, 2), 36); let st = o.length - d; let piece = ''; for (let k = 0; k < l; k++) piece += (st + k < o.length ? o[st + k] : piece[st + k - o.length]); o += piece; i += 6; } else o += z[i++]; } return o; }
const js = v => JSON.stringify(v);
const key = k => /^[A-Za-z_$][\w$]*$/.test(k) ? k : js(k);
const HEAD = fs.readFileSync(__dirname + '/head.txt', 'utf8');
let out = HEAD + `(function(){ 'use strict';
if (typeof UI === 'undefined' || UI.jySpr) return;
/* 펼치기(b가 있으면 그 그림 위에 '.'이 아닌 칸만 덮는다): ¤ + 거리(36진수 세 자리) + 길이(두 자리) = 앞에서 그만큼 떨어진 곳의 글자들을 그 길이만큼 베낀다. 장은 처음 읽힐 때 줄(h × w 글자) 목록으로 펼친다(f). */
const E=z=>{ const a=[]; for(let i=0;i<z.length;){ if(z[i]==='\\u00a4'){ const d=parseInt(z.substr(i+1,3),36),l=parseInt(z.substr(i+4,2),36),s=a.length-d; for(let k=0;k<l;k++) a.push(a[s+k]); i+=6; } else a.push(z[i++]); } return a.join(''); };
const L=(o)=>{ Object.defineProperty(o,'f',{configurable:true,enumerable:true,get(){ let t=E(o.z); if(o.b){ const b=S[o.b].f.map(f=>f.join('')).join(''); let m=''; for(let i=0;i<t.length;i++) m+=t[i]==='.'?b[i]:t[i]; t=m; } const n=o.w*o.h,v=[]; for(let f=0;f*n<t.length;f++){ const r=[]; for(let y=0;y<o.h;y++) r.push(t.slice(f*n+y*o.w,f*n+(y+1)*o.w)); v.push(r); } Object.defineProperty(o,'f',{value:v,enumerable:true}); return v; }}); return o; };
const S={
`;
let raw = 0;
for (const k of ORDER) {
  const s = S[k];
  for (const f of s.f) { if (f.length !== s.h) throw new Error(k + ' rows'); for (const r of f) if (r.length !== s.w) throw new Error(k + ' width ' + r.length + ' vs ' + s.w); raw += s.w * s.h; }
  const meta = Object.keys(s).filter(m => !BASE.includes(m) && s[m] != null).map(m => `,${key(m)}:${js(s[m])}`).join('');
  let whole = s.f.map(f => f.join('')).join(''), bz = '';
  if (s.base) { // 바탕 그림과 다른 칸만 싣는다('.' = 바탕 그대로) — 잃은 몸 그림(<울란>_ne · _nl · _nel)
    const B = S[s.base]; const bw = B.f.map(f => f.join('')).join(''); if (bw.length !== whole.length) throw new Error('base size ' + k);
    let d = ''; for (let i = 0; i < whole.length; i++) { if (whole[i] !== bw[i] && whole[i] === '.') throw new Error('base hole ' + k); d += whole[i] === bw[i] ? '.' : whole[i]; } whole = d; bz = `,b:${js(s.base)}`;
  }
  const z = lz(whole); if (unlz(z) !== whole) throw new Error('lz round trip ' + k);
  out += `${key(k)}:L({w:${s.w},h:${s.h},ax:${s.ax},ay:${s.ay},fps:${s.fps}${meta}${bz},z:'${z}'}),\n`;
}
out += `};
UI.jySpr = {
pal: ${js(pal).replace(/"([^"]+)":/g, (m, k) => key(k) + ':')},
S
};
/* 같은 그림의 다른 이름(art.md 이름) */
${Object.entries(MODS.ALIAS).flatMap(([a, b]) => [[a, b], ...['_ne', '_nl', '_nel'].map(x => [a + x, b + x])]).filter(([a, b]) => S[b] && !S[a]).map(([a, b]) => `S.${a}=S.${b};`).join('')}
`;
out += fs.readFileSync(__dirname + '/painter.js', 'utf8').replace(/^\/\*[\s\S]*?\*\/\n/, '');
out += `{ const B=PAINTER(UI.jySpr); UI.jySpr.bg=B.defs; UI.jySpr.part=B.part; UI.jySpr.bgW=B.W; UI.jySpr.bgMeta=B.meta; }
`;
out += `})();
`;
if (CHECK) {
  const cur = fs.existsSync(OUTF) ? fs.readFileSync(OUTF, 'utf8') : '';
  if (cur !== out) { let i = 0; while (i < cur.length && cur[i] === out[i]) i++; console.log('janyeol art: ' + path.relative(ROOT, OUTF) + ' differs from the generator at byte ' + i + ' (run node tools/janyeol_art/build.js)'); process.exit(1); }
  console.log('janyeol art: ok', ORDER.length, 'sprites'); process.exit(0);
}
fs.writeFileSync(OUTF, out);
console.log('wrote', OUTF, out.length, 'bytes (raw px', raw, ')', Object.keys(pal).length, 'colors', ORDER.length, 'sprites');
