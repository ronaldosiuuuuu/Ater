'use strict';
// memory card pictures (memories.md: mem_icon_<id without m_>), 16×16, drawn by hand. Light from the top-left.
const { CH, RAMPS } = require('./core');
const M = { w: ['white', 0], Y: ['gold', 4], y: ['gold', 3], h: ['gold', 2], H: ['gold', 1], o: ['fire', 6], O: ['fire', 5], r: ['fire', 4], R: ['fire', 3], d: ['fire', 2], D: ['fire', 1],
  S: ['steel', 4], s: ['steel', 3], t: ['steel', 2], T: ['steel', 1], b: ['wood', 3], B: ['wood', 2], c: ['wood', 1], n: ['skin', 4], N: ['skin', 3], m: ['skin', 2],
  g: ['ashc', 2], G: ['ashc', 1], q: ['ashc', 0], u: ['snowc', 2], U: ['snowc', 4], v: ['snowc', 0], V: ['snowc', 1], l: ['leath', 3], L: ['leath', 2], x: ['black', 0], p: ['thread', 2] };
const I = {
  fiery: [ // a sword with fire running up the blade
    '..........kk....', '.........kOok...', '........kOokk...', '.......kOrOk....', '......kOrSk.....', '.....kRrSsk.....', '....kRrSsk......', '...kkRSsk.......',
    '..kBkkTk........', '.kBbkTk.........', 'kBbkkk..........', 'kBk.k...........', 'kk..............', '..o.............', '.o.O............', '................'],
  coins: [ // seven silver coins, stacked and one lying
    '................', '................', '.....kkkkk......', '....kSSSssk.....', '....ktsssTk.....', '....kSSSssk.....', '....ktsssTk.....', '....kSSSssk.....',
    '....ktsssTk.....', '....kSSSssk.....', '....ktsssTk.....', '....kSSSssk.kkk.', '....ktsssTkksSsk', '....kkkkkkk.kTk.', '.............k..', '................'],
  verdict: [ // a judgement sheet, one line blacked out
    '...kkkkkkkkkk...', '...kYYYYYYYYk...', '...kYHHHHHHyk...', '...kYyyyyyyyk...', '...kYHHHHHyyk...', '...kYyyyyyyyk...', '...kYHHHHHHyk...', '...kYyyyyyyyk...',
    '...kYxxxxxxxk...', '...kYxxxxxxyk...', '...kYyyyyyyyk...', '...kYyyyyRRyk...', '...kYyyyyRRhk...', '...kYyyyyyhhk...', '...kkkkkkkkkk...', '................'],
  ibelyear: [ // the anvil and a hammer resting on it, the fire gone out
    '................', '..........kk....', '.........kbBk...', '........kbBk....', '...kkkkkkBkkk...', '...kStttkssssk..', '...kkkkkksTTTk..', '................',
    '..kkkkkkkkkkk...', '.kSSSSSssssssk..', '..kktttttTTkkk..', '....ktttTTk.....', '....ktttTTk.....', '...kkkkkkkkk....', '..kBBBBBBcccck..', '..kkkkkkkkkkkk..'],
  shut: [ // a pouch tied shut
    '................', '......kkk.......', '.....kYyk.k.....', '......kHkkYk....', '.....kkkkkk.....', '....klllllLk....', '...kllllllLLk...', '..kllllllLLLLk..',
    '..klllllLLLLLk..', '..kllllLLLLLLk..', '..klllLLLLLLLk..', '..kLLLLLLLLLck..', '...kLLLLLLLck...', '....kkkkkkkk....', '................', '................'],
  pass: [ // a narrow pass between cliffs, one flame in it, shadows beyond
    'qq............qq', 'Gqq..........qqG', 'GGq..........qGG', 'gGGq........qGGg', 'gGGq........qGGg', 'ggGGq......qGGgg', 'ggGGq..o...qGGgg', 'gggGq.oOo..qGggg',
    'gggGq.kOk.qGGggg', 'ggggGq.b..xxqggg', 'ggggGq.b.xRxxqgg', 'gggggGqbxxxxxqgg', 'ggggggqqqqqqqqgg', 'GGGGGGGGGGGGGGGG', 'qqqqqqqqqqqqqqqq', '................'],
  eve: [ // a burnt village under a red evening, carried up in someone's arms
    'RRRRRRRRRRRRRRRR', 'RrrRRRRRRRRRRRRR', 'rrOrrRRRRRRRRRRR', 'rOoOrRRRRRRkkRRR', 'rrOrrRRRRRknnkRR', 'RrrRRRRRRRkNNkRR', 'RRRRRRRRRkNNNNkR', 'RRRRRRRRkNkkkkNk',
    'RRkRRRRRkNkmmkNk', 'RkxkRkRRkNkmmkNk', 'kxxxkxkRRkkmmkkR', 'xxxxxxxkRRRkkRRR', 'xxdxxxxxkRRRRRRR', 'xxxxxxdxxkkkkkkk', 'xxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxx'],
  wood: [ // the first wooden sword
    '.............kk.', '............kbBk', '...........kbBk.', '..........kbBk..', '.........kbBk...', '........kbBk....', '.......kbBk.....', '......kbBk......',
    '...kk.kbBk......', '...kbkbBk.......', '....kbBk........', '....kBkbk.......', '...kBk.kk.......', '..kBk...........', '..kk............', '................'],
  debt: [ // a purse turned out, one coin
    '................', '................', '.....kkkkkk.....', '....kllllllk....', '....kLkkkkLk....', '...kLk....kLk...', '...kLk....kLk...', '...klLkkkkLLk...',
    '...kllllLLLLk...', '...kllllLLLLk...', '....kLLLLLLk.kkk', '.....kkkkkk.kSsk', '............kTsk', '.............kk.', '................', '................'],
  drink: [ // a wooden cup, foam over the lip
    '................', '....kkkkkkk.....', '...kUUUwUUUk....', '...kUuUUuUUk....', '...kbbbbbBBkkk..', '...kbbbbbBBkBk..', '...kkkkkkkkk.k..', '...kbbbbbBBk.k..',
    '...kbbbbbBBkBk..', '...kbbbbbBBkk...', '...kkkkkkkkk....', '...kbbbbbBBk....', '...kbbbbbBck....', '....kkkkkkk.....', '................', '................'],
  hand: [ // the back of a hand, a spear shaft across it, a red mark
    '................', 'kk..............', 'kbkk............', '.kBbkk..........', '..kkBbkk........', '....kkBbkk......', '...knnkkBbkk....', '..knnnnnkkBbkk..',
    '.knnnRRnnnkkBbk.', '.knnRRRRnnNkkkk.', '.knnnRRnnnNk....', '..knnnnnnNNk....', '..kNkNkNkNk.....', '...k.k.k.k......', '................', '................'],
  lots: [ // straws held in a fist, one short
    '................', '...k.k..k.......', '..kYkYk.kYk.....', '..kYkYk.kYk.....', '..kYkYkkkYk.....', '..kYkYkYkYk.....', '..kykykYkyk.....', '..kykykykyk.....',
    '.knnnnnnnnnk....', 'knnnnnnnnnNk....', 'knNnNnNnNNNk....', 'knnnnnnnnNNk....', '.knnnnnnNNk.....', '..kkkkkkkk......', '................', '................'],
  crybaby: [ // a tear, half drawn
    '.......k........', '......kUk.......', '......kUk.......', '.....kUuUk......', '.....kUuuk......', '....kUUuuuk.....', '....kUuuuVk.....', '...kUwuuuuVk....',
    '...kUwuuuuVk....', '...kUuuuuVVk....', '....kuuuVVk.....', '.....kkkkk......', '................', '................', '................', '................'],
  dusk: [ // the sun going down behind the snow ridge
    'vvvvvvvvvvvvvvvv', 'VVVVVVVVVVVVVVVV', 'RRRRRRRRRRRRRRRR', 'RRRRRRkkkkRRRRRR', 'rrrrrkOOOOkrrrrr', 'rrrrkOooooOkrrrr', 'OOOkOoooooOOkOOO', 'OOkOOoooooOOOkOO',
    'uuuuuuuuuuuuuuuu', 'uUuuuUUuuuuUuuuU', 'VuuVVuuVVuuuVVuu', 'VVVVVVVVVVVVVVVV', 'vvVVvvVVVvvVVVvv', 'vvvvvvvvvvvvvvvv', '................', '................'],
  scab: [ // a sheathed sword, never drawn
    '.............kk.', '............kTSk', '...........kTSk.', '..........kTsk..', '.........klLk...', '........klLk....', '.......klLk.....', '......klLk......',
    '..kk.klLk.......', '..kSkklk........', '...kSkk.........', '...kbkSk........', '..kbk.kk........', '.kBk............', '.kk.............', '................'],
  mine: [ // the mine mouth between raw timbers
    '................', '.kkkkkkkkkkkkkk.', '.kbbbbbbbbbbbBk.', '.kkkkkkkkkkkkkk.', '..kbk.....kbk...', '..kbkxxxxxkbk...', '..kbkxxxxxkbk...', '..kbkxxxxxkbk...',
    '..kbkxxxxxkbk...', '..kbkxxxxxkbk...', '..kbkxxxxxkbk...', '..kbkxxxxxkbk...', '.qkbkxxxxxkbkq..', 'qqqqqtqqqtqqqqq.', 'GGGGGGGGGGGGGGGG', '................'],
  late: [ // the greatsword, long and heavy
    '..............k.', '.............kSk', '............kSsk', '...........kSsk.', '..........kSsk..', '.........kSsk...', '........kSsk....', '.......kSsk.....',
    '......kSsk......', '..kk.kSsk.......', '..kSkkSk........', '...kSkk.........', '...kBkSk........', '..kBk.kk........', '.kBk............', '.kk.............'],
  grin: [ // the bow, a coin in the air over it
    '..........kk....', '.........kSsk...', '.........kTsk...', '..........kk....', '..kk............', '..kbk...........', '...kbk..........', '....kbk.........',
    '....kbkwwwwwwww.', '....kbk.........', '...kbk..........', '..kbk...........', '..kk............', '................', '................', '................'],
  half: [ // half a blade, snapped clean
    '................', '................', '................', '................', '................', '.......kwk......', '......kSsk......', '.....kSsk.......',
    '....kSsk........', '..kkkSk.........', '..kSkkk.........', '...kSk..........', '...kBkSk........', '..kBk.kk........', '.kBk............', '.kk.............'],
  nod: [ // the spear planted upright
    '.......kk.......', '......kSsk......', '......kSsk......', '.......kk.......', '......kkkk......', '.......kbk......', '.......kbk......', '.......kbk......',
    '.......kbk......', '.......kbk......', '.......kbk......', '.......kBk......', '.......kBk......', '.....kkkBkkk....', '....qGGGGGGGq...', '................'],
  sleep: [ // a night without sleep: the moon and stars over a dark ridge
    'vvvvvvvvvvvvvvvv', 'vvvvvUvvvvvvvvvv', 'vvvvvvvvvvkkkvvv', 'vvUvvvvvvkUUkvvv', 'vvvvvvvvkUuvvvvv', 'vvvvvvvvkUuvvvvv', 'vvvvvvvvkUUkvvvv', 'vvvvvUvvvkkkvvvv',
    'vvvvvvvvvvvvvvUv', 'vvvvvvvvvvvvvvvv', 'vvvVVvvvvvvVVvvv', 'vvVVVVvvvVVVVVvv', 'VVVVVVVVVVVVVVVV', 'xxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxx', '................'],
  warm: [ // a small flame held in two hands
    '.......k........', '......kOk.......', '......kOk.......', '.....kOoOk......', '.....kOooOk.....', '....kROooOk.....', '....kRrOoRk.....', '.kk..kRrRk..kk..',
    'knnk..kkk..knnk.', 'knnnkk...kknnNk.', '.knnnnkkkknnNk..', '..knnnnnnnnNk...', '...kNNNNNNNk....', '....kkkkkkk.....', '................', '................'],
  grown: [ // the true flame, white
    '.......kk.......', '......kwwk......', '......kwwk......', '.....kwwwwk.....', '.....kwwwwk.....', '....kwwUwwwk....', '....kwUUUwwk....', '...kwwUuUUwwk...',
    '...kwUUuuUwwk...', '...kwUuuuUUwk...', '...kwUUuUUwwk...', '....kwUUUwwk....', '.....kwwwwk.....', '......kkkk......', '................', '................'],
  slap: [ // an open palm, struck
    '................', '...k.k.k.k......', '..knkNknkNk.....', '..knkNknkNk.....', '..knkNknkNk..k..', '..knkNknkNk.kNk.', '..knnnnnnNkkNk..', '..knnnnnnnNNk...',
    '..knnnnnnnNk....', '..knnnnnnNNk....', '...knnnnNNk.....', '....knnNNk......', '....knnNNk..R.R.', '....kkkkkk..RR..', '..........R..R..', '................'],
  unsaid: [ // a speech bubble with nothing in it but three dots
    '................', '..kkkkkkkkkkk...', '.kYYYYYYYYYYyk..', '.kYyyyyyyyyyhk..', '.kYyyyyyyyyyhk..', '.kYyHyyHyyHyhk..', '.kYyyyyyyyyyhk..', '.kYyyyyyyyyyhk..',
    '.kyhhhhhhhhhHk..', '..kkkkhkkkkkk...', '......khk.......', '......kk........', '.....kk.........', '................', '................', '................'],
};
function build() {
  const S = {};
  for (const id in I) { const rows = I[id]; if (rows.length !== 16 || rows.some(r => r.length !== 16)) throw new Error('icon size ' + id + ' ' + rows.map(r => r.length).join(','));
    S['mem_icon_' + id] = { w: 16, h: 16, ax: 8, ay: 15, fps: 1, f: [rows.map(r => [...r].map(c => c === '.' ? '.' : c === 'k' ? 'k' : (() => { const m = M[c]; if (!m) throw new Error('icon char ' + c + ' in ' + id); const n = RAMPS[m[0]].length; return CH[m[0]][Math.min(n - 1, m[1])]; })()).join(''))] }; }
  return S;
}
module.exports = { build };
