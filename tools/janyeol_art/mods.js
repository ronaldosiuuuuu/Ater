'use strict';
// every sprite module, in one table
const list = [
  () => require('./ulan').build(), () => require('./others').buildIbel(), () => require('./chars').buildYor(), () => require('./others').buildCompany(),
  () => require('./others').buildPriest(), () => require('./fx').buildFx(), () => require('./extra').buildExtra(), () => require('./busts').buildBusts(),
  () => require('./ulan2').build(),
];
const opt = ['ibel2', 'cast', 'more', 'guards', 'busts2', 'bg', 'props', 'pfx', 'icons', 'cuts', 'embers', 'rift', 'cuts2', 'cuts3', 'cuts4', 'clash', 'cuhr', 'cutear'];
function all() {
  const S = {};
  for (const f of list) Object.assign(S, f());
  for (const m of opt) { let mod; try { mod = require('./' + m); } catch (e) { if (e.code === 'MODULE_NOT_FOUND' && e.message.includes("'./" + m + "'")) continue; throw e; } Object.assign(S, mod.build()); }
  try { Object.assign(S, require('./props').overlays(S)); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
  Object.assign(S, require('./injury').build(S)); // 잃은 귀 · 다리 덧그림(<열쇠>_ie · _il)
  // 리메이크(px:2): 2배 밀도로 다시 그린 울란 · 균열 네 단계가 옛 그림을 덮는다(world2.js · rift2.js)
  Object.assign(S, require('./world2').sprites2());
  // 다시 그린 그림의 옛 잃은 몸 판(옛 크기 · 바탕 차분)은 새 그림을 그대로 쓴다(귀는 먼 쪽이라 보이지 않는다)
  for (const k in S) { const m = /^(ulan_\w+?)_(ne|nl|nel)$/.exec(k); if (m && S[m[1]] && S[m[1]].px === 2 && S[k].px !== 2) S[k] = Object.assign({}, S[m[1]], { pose: 1 }); }
  return S;
}
// art.md names that are the same picture as another sprite (the build writes them as S[a]=S[b] at load)
const ALIAS = {
  ulan_scab_idle: 'ulan_c_idle', ulan_scab_parry: 'ulan_c_parry', ulan_scab_elbow: 'ulan_c_elbow', ulan_scab_thrust: 'ulan_c_thrust', ulan_scab_upper: 'ulan_c_upper',
  ulan_run_ibel: 'pair_flee', pair_lean_idle: 'pair_lean', ulan_hand_burn: 'fx_hand_burn', ulan_sever_fx: 'ulan_sever_finger',
  guard_spear_thrust: 'guard_thrust', guard_sword_slash: 'guard_slash', hood_prone: 'cult_prone', bust_ulan_old: 'bust_ulan',
  cu_danjang_w: 'cu_danjang', ember_yor: 'ember_archer', ember_mira: 'ember_spear', ember_dorn: 'ember_shield', ember_fei: 'ember_small', ember_chief: 'ember_dan',
  ember_yor_fall: 'ember_archer_fall', ember_mira_fall: 'ember_spear_fall', ember_dorn_fall: 'ember_shield_fall', ember_fei_fall: 'ember_small_fall', ember_chief_fall: 'ember_dan_fall', mem_overlay_pass: 'ov_pass', mem_overlay_dan: 'ov_dan', mem_overlay_yor: 'ov_yor', mem_overlay_mira: 'ov_mira', mem_overlay_dorn: 'ov_dorn', mem_overlay_fei: 'ov_fei',
};
module.exports = { all, ALIAS };
