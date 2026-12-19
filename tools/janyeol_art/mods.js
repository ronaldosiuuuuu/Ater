'use strict';
// every sprite module, in one table
const list = [
  () => require('./ulan').build(), () => require('./others').buildIbel(), () => require('./chars').buildYor(), () => require('./others').buildCompany(),
  () => require('./others').buildPriest(), () => require('./fx').buildFx(), () => require('./extra').buildExtra(), () => require('./busts').buildBusts(),
  () => require('./ulan2').build(),
];
const opt = ['ibel2', 'cast', 'more', 'guards', 'busts2', 'bg', 'props', 'pfx', 'icons', 'cuts'];
function all() {
  const S = {};
  for (const f of list) Object.assign(S, f());
  for (const m of opt) { let mod; try { mod = require('./' + m); } catch (e) { if (e.code === 'MODULE_NOT_FOUND' && e.message.includes("'./" + m + "'")) continue; throw e; } Object.assign(S, mod.build()); }
  try { Object.assign(S, require('./props').overlays(S)); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
  return S;
}
// art.md names that are the same picture as another sprite (the build writes them as S[a]=S[b] at load)
const ALIAS = {
  ulan_scab_idle: 'ulan_c_idle', ulan_scab_parry: 'ulan_c_parry', ulan_scab_elbow: 'ulan_c_elbow', ulan_scab_thrust: 'ulan_c_thrust', ulan_scab_upper: 'ulan_c_upper',
  ulan_run_ibel: 'pair_flee', pair_lean_idle: 'pair_lean', ulan_hand_burn: 'fx_hand_burn', ulan_sever_fx: 'ulan_sever_finger',
  guard_spear_thrust: 'guard_thrust', guard_sword_slash: 'guard_slash', hood_prone: 'cult_prone', bust_ulan_old: 'bust_ulan',
  flame_mem: 'fx_pillar', mem_overlay_pass: 'ov_pass', mem_overlay_dan: 'ov_dan', mem_overlay_yor: 'ov_yor', mem_overlay_mira: 'ov_mira', mem_overlay_dorn: 'ov_dorn', mem_overlay_fei: 'ov_fei',
};
module.exports = { all, ALIAS };
