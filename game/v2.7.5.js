"use strict";
/* ════════════════ 2.7.5 등반 그만두기 막기 · 함께 등반 소통 ════════════════
   1) 등반 싸움을 중간에 그만두면 진 것으로 친다(예전에는 싸움 전 체력 그대로 같은 층을 다시 할 수 있었다).
      싸우던 중에 앱이 꺼졌다가 이어 하면 체력이 TWB.quitHp만큼만 남는다(TW.mid = 싸우는 중 표시).
   2) 함께 등반 화면 맨 위에 「함께하는 사람」 칸: 사람마다 고르는 중 · 준비됨, 지금 방장이 무엇을 하는지, 마지막 채팅, 채팅 열기 · 빠른 말.
      누가 고르기를 마치면 알림이 뜨고, 모두 마치면 방장의 「올라간다」 단추가 초록 테두리로 바뀐다.
      방장이 손님에게 보내는 twme에 ph(방장이 지금 하는 일)를 싣는다(game/v1.8.4.js의 fix가 거른다). */

/* ── 1) 그만두기 = 패배 ── */
{ const sr=showResult; showResult=function(){ try{ if(typeof TW!=='undefined'&&TW&&TW.on&&over&&!over.winner&&!NET.client){ const f=ents.find(e=>e.team===1&&!e.dead)||ents.find(e=>e.team===1)||foe; if(f){ over.winner=f; over.quit=true; } } }catch(x){} return sr.apply(this,arguments); }; }
{ const tg=towerGo; towerGo=function(){ const r=tg.apply(this,arguments); try{ if(typeof TW!=='undefined'&&TW&&TW.on&&!NET.client&&!TW.mid){ TW.mid=1; twStore(); } }catch(x){} return r; }; }
{ const st=twSettle; twSettle=function(w){ try{ if(typeof TW!=='undefined'&&TW&&TW.on&&!TW.fin) delete TW.mid; }catch(x){} return st.apply(this,arguments); }; }
{ const ts=towerStart; towerStart=function(resume){ const r=ts.apply(this,arguments); try{ if(resume&&typeof TW!=='undefined'&&TW&&TW.mid){ delete TW.mid; const k=TWB.quitHp; TW.hp=Math.max(1,Math.round((TW.hp==null?twMax():TW.hp)*k)); if(TW.php) for(const s of Object.keys(TW.php)) if(TW.php[s]!=null) TW.php[s]=Math.max(1,Math.round(TW.php[s]*k)); try{ if(TW.co&&typeof coWith==='function'){ TW.php=TW.php||{}; for(const s of Object.keys(TW.co)) if(TW.php[s]==null){ let mx=0; coWith(s,TW.co[s].key||TW.key,()=>{ mx=twMax(); }); if(mx>0) TW.php[s]=Math.max(1,Math.round(mx*k)); } } }catch(x){} twStore(); toast('싸우던 중에 나갔던 등반이다 · 체력이 '+Math.round(k*100)+'%만 남았다',4600); if(!$('tower').hidden&&!running) towerScreen(); } }catch(x){ console.error('등반 이어 하기 2.7.5',x); } return r; }; }
/* 멈춤 창의 그만두기 단추에 알린다 */
setInterval(()=>{ try{ const b=$('p-quit'); if(!b||!b.offsetParent) return; const live=typeof TW!=='undefined'&&TW&&TW.on&&running&&!NET.client; if(live&&b.textContent==='그만두기') b.textContent='그만두기 (등반이 여기서 끝난다)'; else if(live&&b.textContent==='한 번 더 누르면 그만둔다') b.textContent='한 번 더 누르면 등반이 끝난다'; else if(!live&&/등반이/.test(b.textContent)) b.textContent='그만두기'; }catch(x){} },300);

/* ── 2) 함께하는 사람 칸 ── */
{ const st=document.createElement('style'); st.textContent='#co-stat{margin:10px 0;border:1px solid var(--line);border-radius:12px;background:var(--deep);padding:10px 12px}#co-stat h3{margin:0 0 6px;font:700 13px var(--body);color:var(--gold);display:flex;align-items:center;gap:8px}#co-stat h3 span{margin-left:auto;font-weight:600;color:var(--muted)}#co-stat h3 span.all{color:#8ff0b0}'
   +'#co-stat .cr{display:flex;align-items:center;gap:8px;padding:5px 0;font-size:14px;border-top:1px solid rgba(255,255,255,.05)}#co-stat .cr b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#co-stat .cr small{color:var(--muted);font-size:11.5px}#co-stat .cs{flex:0 0 auto;padding:1px 10px;border-radius:999px;font:700 12px var(--body);line-height:1.7;border:1px solid var(--line);color:var(--muted);white-space:nowrap}#co-stat .cs.ok{border-color:#4be38a;color:#8ff0b0;background:rgba(75,227,138,.1)}#co-stat .cs.wait{border-color:var(--gold);color:var(--gold);background:rgba(227,195,119,.1)}'
   +'#co-stat .cc{margin-top:8px;padding-top:8px;border-top:1px solid rgba(255,255,255,.08);font-size:13px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#co-stat .cc em{color:var(--muted);font-style:normal}#co-stat .cb{display:flex;gap:6px;margin-top:8px}#co-stat .cb button{flex:1 1 0;min-width:0;height:36px;min-height:36px;border:1px solid var(--line);border-radius:9px;background:var(--panel);color:var(--ink);font-size:13px;padding:0 4px}#co-stat .cb #co-chat{flex:1.3 1 0;border-color:var(--aether)}'
   +'#tw-go.co-ready{box-shadow:0 0 0 2px #4be38a,0 0 18px rgba(75,227,138,.45)}#tw-go.co-wait{opacity:.72}'; document.head.appendChild(st); }
const COPH={rew:'보상을 고르는 중',shop:'상인을 보는 중',fork:'길을 고르는 중',next:'올라갈 준비를 마쳤다'};
const coPhase=()=>TW.rew?'rew':TW.shop?'shop':TW.fork?'fork':TW.next?'next':'';
/* 사람마다 [이름, 방장인가, 나인가, 상태(ok · wait · ''), 글] */
function coRows(){ const L=[]; if(NET.host&&coOn()){ const ph=coPhase(); for(const p of NET.players){ if(p.host) L.push([p.name||'방장',1,1,ph==='rew'?'wait':ph==='next'?'ok':'',ph==='rew'?'고르는 중':ph==='next'?'준비됨':ph==='shop'?'상인':ph==='fork'?'길 고르는 중':'']); else { const B=coBag(coSeatP(p)),w=!!B.rew; L.push([p.name||'손님',0,0,w?'wait':'ok',w?'고르는 중':(B.shop&&ph==='shop'?'상인':'준비됨')]); } } }
  else if(NET.client&&NET.twMe){ const d=NET.twMe,ph=d.ph||''; for(const p of NET.players){ const mine=p.pid===NET.pid; if(p.host) L.push([p.name||'방장',1,0,ph==='rew'?'wait':ph==='next'?'ok':'',ph==='rew'?'고르는 중':ph==='next'?'준비됨':ph==='shop'?'상인':ph==='fork'?'길 고르는 중':'']); else { const w=mine?!!d.rew:d.wait.includes(p.name||'손님'); L.push([p.name||'손님',0,mine?1:0,w?'wait':'ok',w?'고르는 중':(mine&&d.shop?'상인':'준비됨')]); } } }
  return L; }
function coStatHtml(){ const R=coRows(); if(R.length<2) return ''; const ok=R.filter(r=>r[3]==='ok').length,ph=NET.host?coPhase():(NET.twMe&&NET.twMe.ph)||'',m=NET.chatLog&&NET.chatLog.length?NET.chatLog[NET.chatLog.length-1]:null;
  return '<div id="co-stat"><h3>함께하는 사람 <span class="'+(ok===R.length?'all':'')+'">'+(ph==='rew'||ph==='next'?(ok===R.length?'모두 준비됨':'준비 '+ok+' / '+R.length):'방장이 '+esc(COPH[ph]||'준비하는 중'))+'</span></h3>'
   +R.map(r=>'<div class="cr"><b>'+esc(r[0])+(r[1]?' <small>방장</small>':'')+(r[2]?' <small>나</small>':'')+'</b>'+(r[4]?'<span class="cs '+r[3]+'">'+esc(r[4])+'</span>':'')+'</div>').join('')
   +'<div class="cc" id="co-last">'+(m?'💬 <b>'+esc(m.name||'')+'</b> '+esc(m.text):'<em>아직 채팅이 없다</em>')+'</div><div class="cb"><button type="button" id="co-chat">채팅 열기</button><button type="button" data-coq="준비됐다">준비됐다</button><button type="button" data-coq="잠깐만">잠깐만</button></div></div>'; }
function coStatDraw(){ try{ const body=$('tw-body'); if(!body||$('tower').hidden) return; const old=$('co-stat'),h=(NET.host?coOn():!!(NET.client&&NET.twMe))&&!running?coStatHtml():''; if(old){ if(h){ if(old.outerHTML!==h) old.outerHTML=h; } else old.remove(); return; } if(!h) return; const hd=body.querySelector('header.brand'); if(hd) hd.insertAdjacentHTML('afterend',h); else body.insertAdjacentHTML('afterbegin',h); }catch(x){ console.error('함께하는 사람 칸',x); } }
{ const ts=towerScreen; towerScreen=function(lost){ const r=ts.apply(this,arguments); try{ if(!lost&&typeof TW!=='undefined'&&TW&&coOn()){ coStatDraw(); const go=$('tw-go'); if(go){ const P=coPending(); go.classList.toggle('co-wait',!!P.length); go.classList.toggle('co-ready',!P.length); go.textContent=P.length?'올라간다 · '+P.length+'명이 고르는 중':'올라간다 · 모두 준비됨'; } } }catch(x){ console.error('등반 화면 2.7.5',x); } return r; }; }
{ const cm=coMine; coMine=function(){ const r=cm.apply(this,arguments); coStatDraw(); return r; }; }
{ const cs=coState; coState=function(p){ const d=cs.apply(this,arguments); try{ d.ph=coPhase(); }catch(x){} return d; }; }
/* 방장: 손님이 고르기를 마치면 알린다 */
{ const ca=coAct; coAct=function(pid,d){ let before=null; try{ before=coOn()&&!TW.on?coPending():null; }catch(x){} const r=ca.apply(this,arguments);
    try{ if(before&&coOn()&&!TW.on){ const now2=coPending(),done=before.filter(n=>!now2.includes(n)); if(done.length){ sfx('ui'); toast(done.join(' · ')+' 님이 고르기를 마쳤다'+(!now2.length&&!TW.rew?' · 모두 준비됐다':''),2600); } coStatDraw(); } }catch(x){} return r; }; }
/* 손님: 받은 상태가 바뀌면 알린다 */
onMsg('client',{post(d){ if(!d||!NET.client||d.t!=='twme') return; try{ const was=NET.coWas||{wait:[],all:true},wait=d.wait.slice(),all=!wait.length&&!d.rew&&d.ph==='next',me0=(NET.players.find(p=>p.pid===NET.pid)||{}).name;
      const done=was.wait.filter(n=>!wait.includes(n)&&n!==me0); if(!running&&!$('tower').hidden){ if(all&&!was.all){ sfx('ui'); toast('모두 준비됐다 · 방장이 올라가면 시작한다',2800); } else if(done.length) toast(done.join(' · ')+' 님이 고르기를 마쳤다',2200); }
      NET.coWas={wait,all}; coStatDraw(); }catch(x){ console.error('함께 등반 알림',x); } }});
/* 채팅: 고르는 동안에도 열 수 있고, 새 말이 오면 칸의 마지막 줄이 바뀐다 */
document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#co-chat,#co-stat [data-coq]'):null; if(!t) return; if(t.id==='co-chat') return chatSheet(true); const q=t.dataset.coq; if(q==='준비됐다'||q==='잠깐만'){ chatSend(q); t.disabled=true; setTimeout(()=>{ if(t.isConnected) t.disabled=false; },1500); } });
{ const cs=window.chatShow; window.chatShow=m=>{ const r=cs(m); try{ if(m&&m.text&&!running&&!$('tower').hidden&&$('co-stat')){ coStatDraw(); const mine=typeof myP==='function'?myP():null,isMe=m.pid?m.pid===(NET.host?'host':NET.pid):false; if(!isMe&&!document.getElementById('chatv')&&!$('sel').hidden) toast('💬 '+(m.name||'')+': '+String(m.text).slice(0,40),2600); } }catch(x){} return r; }; }
