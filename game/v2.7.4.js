"use strict";
/* ════════════════ 2.7.4 채팅 비우기 · 채팅 줄 세우기 · 등반 그만두기 되돌리기 ════════════════
   1) 채팅 기록이 한도(CHATMAX)에 닿으면 다음 말이 올 때 한 번 싹 비우고 새로 쌓는다(예전에는 가장 오래된 것부터 하나씩 밀려났다).
      채팅 창에 「지금 몇 개 / 한도」와 「비우기」 단추가 있다. 비우기는 내 기기의 기록만 지운다(남의 화면은 그대로).
   2) 손님이 0.6초 안에 연달아 보낸 말은 방장이 받지 않고 버렸다(알림도 없었다). 이제 보내는 쪽에서 줄을 세워 0.7초 간격으로 보낸다.
   3) 등반 싸움을 중간에 그만두면 그 싸움에서 자란 값(포식 등) · 쓴 물약 · 늘어난 최대 체력을 싸움 전으로 되돌린다(예전에는 남았다). */
const CHATMAX=30;
/* 한도에 닿았으면 비우고 알림 한 줄을 남긴 뒤 새 말을 받는다 */
function chatWipe(why){ NET.chatLog.length=0; NET.unread=0; if(why) NET.chatLog.push({name:'알림',text:why,team:(typeof myP==='function'&&myP()?myP().team:0),sys:true}); }
{ const cs=window.chatShow; window.chatShow=m=>{ if(m&&m.text&&NET.chatLog.length>=CHATMAX) chatWipe('채팅이 '+CHATMAX+'개가 되어 비웠다'); return cs(m); }; }
/* 채팅 창: 개수 · 비우기 단추(한 번 더 눌러야 지운다) */
{ const st=document.createElement('style'); st.textContent='#chatv #cv-cnt{margin-left:auto;font:600 12px var(--body);color:var(--muted);white-space:nowrap}#chatv #cv-cnt.full{color:var(--gold)}#chatv .cvh #cv-clr{margin-left:0;width:auto;padding:0 12px;font-size:13px}#chatv .cvh #cv-x{margin-left:0}'; document.head.appendChild(st);
  const sh=chatSheet; chatSheet=function(open){ const r=sh.apply(this,arguments); try{ const d=document.getElementById('chatv'); if(!d) return r; const x=d.querySelector('#cv-x');
      if(x&&!d.querySelector('#cv-clr')){ const c=document.createElement('span'); c.id='cv-cnt'; const b=document.createElement('button'); b.type='button'; b.id='cv-clr'; b.textContent='비우기'; x.before(c,b); }
      const c=d.querySelector('#cv-cnt'); if(c){ const n=NET.chatLog.filter(m=>!m.sys).length; c.textContent=n+' / '+CHATMAX; c.classList.toggle('full',NET.chatLog.length>=CHATMAX-3); } }catch(e){ console.error('채팅 창 2.7.4',e); } return r; };
  /* 원래 창의 단추 처리(닫기 · 빠른 문구 · 보내기)보다 먼저 받는다 */
  document.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('#cv-clr'):null; if(!b) return; e.stopPropagation(); e.stopImmediatePropagation();
    if(!b.dataset.armed){ b.dataset.armed='1'; b.textContent='한 번 더'; setTimeout(()=>{ if(b.isConnected){ delete b.dataset.armed; b.textContent='비우기'; } },2400); return; }
    chatWipe(''); if(typeof chatBar==='function') chatBar(); if(typeof roomCard==='function') try{ roomCard(); }catch(x){} chatSheet(true); toast('채팅을 비웠다 · 내 화면에서만 지워진다',2000); },true); }
/* 줄 세워 보내기: 방장은 간격 제한이 없으니 그대로, 손님은 0.7초 간격 */
{ const send0=chatSend,Q=[]; let last=0,timer=null; const GAP=700;
  const pump=()=>{ timer=null; if(!Q.length) return; if(!(NET.client&&NET.tx)){ Q.length=0; return; } const wait=GAP-(performance.now()-last); if(wait>0){ timer=setTimeout(pump,wait+5); return; } last=performance.now(); send0(Q.shift()); if(Q.length) timer=setTimeout(pump,GAP+5); };
  chatSend=function(text){ if(NET.host||!NET.client) return send0.apply(this,arguments); const t=cleanText(text,80); if(!t||!NET.tx) return; if(Q.length>=6) return toast('채팅이 밀려 있다 · 잠시 뒤에 보낸다',1800); Q.push(t); if(!timer) pump(); };
  const nl=netLeave; netLeave=function(q){ Q.length=0; if(timer){ clearTimeout(timer); timer=null; } return nl.apply(this,arguments); }; }

/* ── 등반 싸움을 그만두면 싸움 전으로: 자란 값 · 물약 · 단련된 최대 체력 ── */
{ let SNAP=null; const KEYS=['grow','pot','hpB'],copy=B=>{ const o={}; for(const k of KEYS) o[k]=B[k]===undefined?undefined:JSON.parse(JSON.stringify(B[k])); return o; },put=(B,o)=>{ for(const k of KEYS){ if(o[k]===undefined) delete B[k]; else B[k]=o[k]; } };
  const tg=towerGo; towerGo=function(){ try{ if(typeof TW!=='undefined'&&TW&&!TW.on&&TW.next&&!NET.client){ SNAP={tw:TW,floor:TW.floor,me:copy(TW),co:{}}; if(TW.co&&typeof TW.co==='object') for(const s of Object.keys(TW.co)) SNAP.co[s]=copy(TW.co[s]); } }catch(x){ SNAP=null; } return tg.apply(this,arguments); };
  const sr=showResult; showResult=function(){ const quit=typeof TW!=='undefined'&&TW&&TW.on&&over&&!over.winner,S=SNAP; const r=sr.apply(this,arguments);
    try{ if(quit&&S&&typeof TW!=='undefined'&&TW===S.tw&&TW.floor===S.floor&&!TW.on){ put(TW,S.me); if(TW.co) for(const s of Object.keys(S.co)) if(TW.co[s]) put(TW.co[s],S.co[s]); twStore(); if(typeof coTellAll==='function') coTellAll(); if(!$('tower').hidden) towerScreen(); try{ potBtn(); }catch(x){} } }catch(x){ console.error('등반 그만두기 되돌리기',x); } return r; }; }
