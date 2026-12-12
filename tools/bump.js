/* 판 번호 · 패치 노트를 한 번에 적는다. 새 판을 낼 때 여섯 곳(VER · APPV · PATCH · CHANGELOG · README 배지 · sw.js V)을 손으로 고치지 않는다.
   node tools/bump.js                       지금 판 · 다음 판 · 다음 커밋 제목만 알려 준다
   node tools/bump.js v.0.0.2 "[신규] …" "[개선] …"   지금이 v.0.0.1이면 여섯 곳을 v.0.0.2로 바꾸고 줄을 맨 위 판에 넣는다(판 번호는 v.큰.작은.고침 · r8까지는 r + 차례였다).
                                            지금이 이미 r7이면 번호는 그대로 두고 r7 머리 밑에 줄만 더한다(같은 줄은 다시 넣지 않는다)
   node tools/bump.js r7 --from <파일>       줄을 파일에서 읽는다(한 줄에 하나 · 빈 줄과 #로 시작하는 줄은 건너뛴다)
   node tools/bump.js --check               여섯 곳의 판 번호가 서로 맞는지 본다(어긋나면 1로 끝난다)
   · 줄은 분류([신규] [개선] [밸런스] [버그 수정] [안정성] [이벤트])로 시작해야 한다. 판은 지금 판이나 그다음 판만 받는다.
   · 끝나면 게임 자료(docs/gamedata/: 판 번호가 들어 있다)를 다시 뽑고, 다음 커밋 제목(「r7 업데이트 (2)」 꼴)을 알려 준다. */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const KIND = ['[신규]', '[개선]', '[밸런스]', '[버그 수정]', '[안정성]', '[이벤트]'];
const F = {
  ver: 'game/core.js', appv: 'net.js', patch: 'game/v1.0-1.2.js', log: 'CHANGELOG.md', readme: 'README.md', sw: 'sw.js',
};
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);
const die = (m) => { console.error(m); process.exit(1); };

// 한 곳에 꼭 한 번 있는 것을 찾는다(없거나 둘 이상이면 손으로 고친 흔적이라 멈춘다)
function once(s, re, what) {
  const all = [...s.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))];
  if (all.length !== 1) die(what + '을(를) 한 곳에서 찾지 못했다(' + all.length + '곳)');
  return all[0];
}
const PATCH_ROW = /^ \['((?:r\d+|v\.\d+\.\d+\.\d+))','(\d{4}-\d{2})',(\[.*\])\],?$/;
function places() {
  const p = read(F.patch), log = read(F.log);
  const first = p.split('\n')[p.split('\n').indexOf('const PATCH=[') + 1] || '';
  return {
    ver: once(read(F.ver), /const VER='((?:r\d+|v\.\d+\.\d+\.\d+))';/, 'game/core.js의 VER')[1],
    appv: Number(once(read(F.appv), /const APPV=(\d+);/, 'net.js의 APPV')[1]),
    patch: (PATCH_ROW.exec(first) || [])[1] || null,
    log: (/^## ((?:r\d+|v\.\d+\.\d+\.\d+)) 업데이트/m.exec(log) || [])[1] || null,
    readme: once(read(F.readme), /badge\/버전-((?:r\d+|v\.\d+\.\d+\.\d+))-/, 'README 배지')[1],
    sw: once(read(F.sw), /const V='aether-((?:r\d+|v\.\d+\.\d+\.\d+))';/, 'sw.js의 V')[1],
  };
}
// 판 번호 꼴은 둘이다: r8까지의 「r + 차례」, 그 뒤의 「v.큰.작은.고침」(v.0.0.1부터 · 주인이 정함)
const sem = (v) => { const m = /^v\.(\d+)\.(\d+)\.(\d+)$/.exec(String(v)); return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null; };
const appvOf = (v) => { const m = sem(v); return m ? 20000 + m[0] * 10000 + m[1] * 100 + m[2] : 10000 + Number(String(v).slice(1)); };   // 함께 하기에서 같은 판인지 보는 숫자(늘 커진다)
const nexts = (v) => { const m = sem(v); return m ? ['v.' + m[0] + '.' + m[1] + '.' + (m[2] + 1), 'v.' + m[0] + '.' + (m[1] + 1) + '.0', 'v.' + (m[0] + 1) + '.0.0'] : ['v.0.0.1']; };   // 받아 주는 다음 판
function check() {
  const P = places(), v = P.ver, bad = [];
  for (const k of ['patch', 'log', 'readme', 'sw']) if (P[k] !== v) bad.push(F[k] + ': ' + P[k]);
  if (P.appv !== appvOf(v)) bad.push(F.appv + ': APPV ' + P.appv + '(' + appvOf(v) + '이어야 한다)');
  return { v, bad };
}
// 다음 커밋 제목: 같은 판 커밋이 이미 있으면 (2) (3) …
function title(v) {
  let n = 0;
  try { n = cp.execFileSync('git', ['log', '--format=%s', '-300'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((s) => s === v + ' 업데이트' || s.startsWith(v + ' 업데이트 (')).length; } catch (e) { n = 0; }
  return v + ' 업데이트' + (n ? ' (' + (n + 1) + ')' : '');
}
const month = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7); // 한국 시각의 달

function addPatch(v, lines, fresh) {
  const s = read(F.patch), L = s.split('\n'), at = L.indexOf('const PATCH=[') + 1;
  if (!at) die(F.patch + '에서 PATCH를 찾지 못했다');
  if (fresh) {
    L.splice(at, 0, " ['" + v + "','" + month() + "'," + JSON.stringify(lines) + '],');
    write(F.patch, L.join('\n'));
    return lines.length;
  }
  const m = PATCH_ROW.exec(L[at]);
  if (!m || m[1] !== v) die(F.patch + ' 맨 위 판이 ' + v + '가 아니다');
  let arr;
  try { arr = JSON.parse(m[3]); } catch (e) { die(F.patch + ' 맨 위 판의 줄을 읽지 못했다(손으로 고친 꼴이 다르다)'); }
  const add = lines.filter((x) => !arr.includes(x));
  if (add.length) { L[at] = " ['" + v + "','" + m[2] + "'," + JSON.stringify(arr.concat(add)) + '],'; write(F.patch, L.join('\n')); }
  return add.length;
}
function addLog(v, lines, fresh) {
  const s = read(F.log), L = s.split('\n');
  const head = L.findIndex((x) => /^## (?:r\d+|v\.\d+\.\d+\.\d+) 업데이트/.test(x));
  if (fresh) {
    const at = head < 0 ? L.length : head;
    L.splice(at, 0, '## ' + v + ' 업데이트 · ' + month(), '', ...lines.map((x) => '- ' + x), '');
    write(F.log, L.join('\n'));
    return lines.length;
  }
  if (head < 0 || !L[head].startsWith('## ' + v + ' 업데이트')) die(F.log + ' 맨 위 판이 ' + v + '가 아니다');
  let end = head + 1;
  while (end < L.length && !/^## /.test(L[end])) end++;
  let last = end - 1;
  while (last > head && !L[last].trim()) last--;
  const have = new Set(L.slice(head + 1, end).filter((x) => x.startsWith('- ')).map((x) => x.slice(2)));
  const add = lines.filter((x) => !have.has(x));
  if (add.length) { L.splice(last + 1, 0, ...add.map((x) => '- ' + x)); write(F.log, L.join('\n')); }
  return add.length;
}
function setVersion(v) {
  const rep = (f, re, to) => { const s = read(F[f]); once(s, re, F[f]); write(F[f], s.replace(re, to)); };
  rep('ver', /const VER='(?:r\d+|v\.\d+\.\d+\.\d+)';/, "const VER='" + v + "';");
  rep('appv', /const APPV=\d+;/, 'const APPV=' + appvOf(v) + ';');
  rep('readme', /badge\/버전-(?:r\d+|v\.\d+\.\d+\.\d+)-/, 'badge/버전-' + v + '-');
  rep('sw', /const V='aether-(?:r\d+|v\.\d+\.\d+\.\d+)';/, "const V='aether-" + v + "';");
}

const args = process.argv.slice(2);
if (args[0] === '--check') {
  const { v, bad } = check();
  if (bad.length) die('판 번호가 어긋났다(VER ' + v + '):\n  ' + bad.join('\n  '));
  console.log('판 번호가 여섯 곳에서 같다: ' + v);
  process.exit(0);
}
const { v: cur, bad } = check();
if (bad.length) die('판 번호가 이미 어긋나 있다(VER ' + cur + '). 먼저 손으로 맞춘다:\n  ' + bad.join('\n  '));
if (!args.length) {
  console.log('지금 판 ' + cur + ' · 다음 판 ' + nexts(cur)[0] + ' · 다음 커밋 제목(지금 판에 덧붙이면): ' + title(cur));
  process.exit(0);
}
const v = args[0];
if (!sem(v) && v !== cur) die('판은 v.0.0.1처럼 적는다');
if (v !== cur && !nexts(cur).includes(v)) die('지금 판(' + cur + ')이나 그다음 판(' + nexts(cur).join(' · ') + ')만 받는다');
let lines = args.slice(1);
const fi = lines.indexOf('--from');
if (fi >= 0) {
  const file = lines[fi + 1];
  if (!file) die('--from 뒤에 파일을 적는다');
  lines = lines.slice(0, fi).concat(fs.readFileSync(file, 'utf8').split('\n')).concat(lines.slice(fi + 2));
}
lines = lines.map((x) => String(x).trim()).filter((x) => x && !x.startsWith('#'));
const wrong = lines.filter((x) => !KIND.some((k) => x.startsWith(k + ' ')));
if (wrong.length) die('분류로 시작하지 않는 줄이 있다(' + KIND.join(' ') + '):\n  ' + wrong.join('\n  '));
if (new Set(lines).size !== lines.length) die('같은 줄이 두 번 있다');
const fresh = v !== cur;
if (fresh && !lines.length) die('새 판에는 패치 노트 줄이 하나 이상 있어야 한다');
if (fresh) setVersion(v);
const a = addPatch(v, lines, fresh), b = addLog(v, lines, fresh);
if (a !== b) die('패치 내역(' + a + '줄)과 CHANGELOG(' + b + '줄)에 넣은 줄 수가 다르다. 두 곳을 손으로 맞춘다');
const after = check();
if (after.bad.length) die('적은 뒤 판 번호가 어긋났다:\n  ' + after.bad.join('\n  '));
console.log((fresh ? cur + ' → ' + v + ': 여섯 곳을 바꾸고 ' : v + '에 ') + '패치 노트 ' + a + '줄을 넣었다' + (lines.length - a ? '(이미 있던 ' + (lines.length - a) + '줄은 건너뛰었다)' : ''));
if (fresh) {
  const r = cp.spawnSync(process.execPath, [path.join(__dirname, 'gamedata.js')], { cwd: ROOT, encoding: 'utf8' });
  console.log(r.status === 0 ? '게임 자료(docs/gamedata/)를 새 판으로 다시 뽑았다' : '게임 자료를 다시 뽑지 못했다: node tools/gamedata.js를 돌린다');
}
console.log('다음 커밋 제목: ' + title(v));
