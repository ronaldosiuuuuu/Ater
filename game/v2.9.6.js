"use strict";
/* ════════════════ 2.9.6 등반: 같은 권능을 다시 집으면 처음 한 번은 시너지도 +1 ════════════════
   전에는 같은 권능을 다시 집어도 레벨만 +2였고 시너지 점수는 그대로였다(보상 칸의 「시너지 a→b」 미리 보기는 오르는 것처럼 보여 주기까지 했다).
   이제 권능마다 처음 한 번은 그 권능이 주는 시너지가 1점 더 오른다. 두 번째부터는 레벨만 오른다.
   · 표시: TW.sd = {권능 이름표:1} — 사람마다 따로(함께 등반 주머니 BAGK에 넣는다). 손님에게는 twme.sd(이름표 목록)로 알려 준다.
   · 셈: synCount가 목록에서 겹친 것을 걸러 내고, sd에 있는 권능의 시너지를 한 번 더 센다.
     보상 칸 미리 보기는 「목록에 같은 권능이 두 번 들어온 것」을 아직 안 받은 덤으로 보고 센다(이미 받은 권능이면 변화 없음으로 나온다). */
function sdFix(B){ const s=B&&B.sd&&typeof B.sd==='object'&&!Array.isArray(B.sd)?B.sd:{},o={}; for(const id of (B&&Array.isArray(B.pw)?B.pw:[])) if(hasK(s,id)&&s[id]) o[id]=1; if(B) B.sd=o; return o; }
/* 지금 셈하는 사람의 표시: 손님 기기는 방장이 알려 준 목록, 그 밖에는 지금 든 주머니 */
function sdNow(){ try{ if(NET.client){ const L=NET.twMe&&NET.twMe.sd; return Array.isArray(L)?L:[]; } return typeof TW!=='undefined'&&TW&&TW.sd?Object.keys(TW.sd).filter(k=>TW.sd[k]):[]; }catch(x){ return []; } }
{ const sc=synCount; synCount=function(ids,key,free){ const seen=new Set(),dup=new Set(),u=[]; for(const id of ids||[]){ if(seen.has(id)){ dup.add(id); continue; } seen.add(id); u.push(id); }
    const n=sc.call(this,u,key,free); try{ const sd=sdNow(); for(const id of u) if(typeof id==='string'&&id[0]!=='@'&&(dup.has(id)||sd.includes(id))) for(const s of synOf(id)) n[s]=(n[s]||0)+1; }catch(x){} return n; }; }
/* 권능을 얻을 때: 이미 가진 권능이면 처음 한 번 표시를 남긴다. 버려진 권능의 표시는 지운다 */
{ const g0=gain; gain=function(r){ let dup=false; try{ dup=!!(r&&r.t==='pw'&&typeof TW!=='undefined'&&TW&&TW.pw.includes(r.id)); }catch(x){} const out=g0.apply(this,arguments);
    try{ if(typeof TW!=='undefined'&&TW){ sdFix(TW); if(dup&&TW.pw.includes(r.id)&&!TW.sd[r.id]&&synOf(r.id).length){ TW.sd[r.id]=1; if(Array.isArray(TW.picks)&&TW.picks.length) TW.picks[TW.picks.length-1]+=' · 시너지 +1'; } } }catch(x){ console.error('겹친 권능 시너지',x); } return out; }; }
/* 이어 하기 · 함께 등반 주머니 */
BAGK.push('sd');
{ const ts=towerStart; towerStart=function(){ const r=ts.apply(this,arguments); try{ if(typeof TW!=='undefined'&&TW){ sdFix(TW); if(TW.co) for(const k of Object.keys(TW.co)) sdFix(TW.co[k]); } }catch(x){} return r; }; }
{ const cf=coFix; coFix=function(){ const keep={}; try{ if(TW&&TW.co&&typeof TW.co==='object') for(const k of Object.keys(TW.co)){ const b=TW.co[k]; if(b&&typeof b==='object') keep[k]=b.sd; } }catch(x){} const r=cf.apply(this,arguments); try{ for(const k of Object.keys(TW.co||{})){ TW.co[k].sd=keep[k]; sdFix(TW.co[k]); } }catch(x){} return r; }; }
{ const cs=coState; coState=function(p){ const d=cs.apply(this,arguments); try{ d.sd=Object.keys(sdFix(coBag(coSeatP(p)))); }catch(x){ d.sd=[]; } return d; }; }
{ const cm=coAsMe; coAsMe=function(fn){ return cm.call(this,()=>{ const o={}; for(const id of (NET.twMe&&Array.isArray(NET.twMe.sd)?NET.twMe.sd:[])) o[id]=1; TW.sd=o; return fn(); }); }; }
/* 보상 · 상인 칸: 이미 가진 권능이면 시너지 덤을 받을 수 있는지 한 줄로 알린다 */
function sdNote(box,list,attr){ if(!box||!Array.isArray(list)) return; const sd=sdNow(),mine=NET.client?((NET.twMe&&NET.twMe.pw)||[]):((typeof TW!=='undefined'&&TW&&TW.pw)||[]);
  box.querySelectorAll('['+attr+']').forEach(b=>{ if(b.querySelector('.sd296')) return; const it=list[+b.getAttribute(attr)]; if(!it||it.t!=='pw'||!mine.includes(it.id)||!synOf(it.id).length) return; const p=document.createElement('p'); p.className='sd296'; p.style.cssText='margin:4px 0 0;font-size:12.5px;color:'+(sd.includes(it.id)?'var(--muted)':'var(--ok)'); p.textContent=sd.includes(it.id)?'이미 시너지 덤을 받은 권능이다 · 레벨만 오른다':'같은 권능 · 처음 한 번은 시너지 +1 ('+synOf(it.id).join(' · ')+')'; b.appendChild(p); }); }
{ const ts=towerScreen; towerScreen=function(lost){ const r=ts.apply(this,arguments); try{ if(!lost&&typeof TW!=='undefined'&&TW){ if(TW.rew) sdNote($('tw-body'),TW.rew,'data-rw'); else if(TW.shop) sdNote($('tw-body'),TW.shop,'data-buy'); } }catch(x){} return r; }; }
{ const cm=coMine; coMine=function(){ const r=cm.apply(this,arguments); try{ const d=NET.twMe; if(d){ if(d.rew) sdNote($('co-mine'),d.rew,'data-crw'); else if(d.shop) sdNote($('co-mine'),d.shop,'data-cbuy'); } }catch(x){} return r; }; }
