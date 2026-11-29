"use strict";
/* ════════════════ 2.7.8 함께 등반: 팀 정보 · 상인 준비 · 화면 정리 ════════════════
   · 「함께하는 사람」 칸의 줄마다 체력 막대 · 증표 · 권능 수 · 높은 시너지가 보인다. 줄을 누르면 그 사람의 권능(레벨) · 장비 · 시너지 창이 뜬다.
     방장은 제 자료로 그리고, 손님에게는 twme의 mates로 보낸다(game/v1.8.4.js의 fix가 거른다 · 보기만 한다).
   · 상인: 손님이 「상인 다 봤다」를 누르면(twc a:'done') 방장과 다른 사람에게 「다 봤음」으로 보인다. 모두 다 보면 방장의 「떠난다」 단추가 초록 테두리가 된다.
   · 정리: 글로만 적던 「함께하는 사람」 줄(이름: 시너지)은 칸으로 옮겼으니 뺀다. 아래 game/v2.7.5.js의 coRows · coStatHtml을 갈아 끼운다. */
{ const st=document.createElement('style'); st.textContent='#co-stat .cr{flex-wrap:wrap;cursor:pointer;row-gap:3px}#co-stat .cr:active{opacity:.75}#co-stat .cr .ci{flex:1 0 100%;display:flex;align-items:center;gap:8px;font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden}#co-stat .cr .hb{flex:0 0 74px;height:6px;border-radius:3px;background:rgba(255,255,255,.1);overflow:hidden}#co-stat .cr .hb i{display:block;height:100%;background:#4be38a;border-radius:3px}#co-stat .cr .hb.low i{background:var(--foe)}#co-stat .cr .ci b{flex:none;color:var(--ink);font-weight:600}#co-stat .cr .ci span{overflow:hidden;text-overflow:ellipsis}#co-stat .cs.shop{border-color:var(--aether);color:var(--aether)}#co-stat p.ch{font-size:11.5px;color:var(--muted);margin:4px 0 0;padding:0;border:0;background:none;box-shadow:none;border-radius:0}'
   +'#tw-shopout.co-ready{box-shadow:0 0 0 2px #4be38a,0 0 18px rgba(75,227,138,.45)}#co-mine #co-done{width:100%;margin:6px 0 8px}#co-mine #co-done.on{border-color:#4be38a;color:#8ff0b0}#sywin .mt-l{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 10px}#sywin .mt-l span{font-size:12.5px;padding:2px 9px;border-radius:999px;border:1px solid var(--line);background:var(--deep);white-space:nowrap}#sywin .mt-l span b{color:var(--gold)}'; document.head.appendChild(st); }
const COST={wait:['wait','고르는 중'],ok:['ok','준비됨'],shop:['shop','상인 보는 중'],done:['ok','다 봤음'],fork:['','길 고르는 중']};
/* 방장: 사람마다 {이름 · 캐릭터 · 방장인가 · 체력 · 증표 · 권능 · 레벨 · 장비 · 상태 · 높은 시너지} */
function coMates(forPid){ const L=[],ph=coPhase(); if(!coOn()) return L;
  for(const p of NET.players){ const m={name:p.name||(p.host?'방장':'손님'),host:p.host?1:0,me:forPid?(p.pid===forPid?1:0):(p.host?1:0)};
    const fill=()=>{ const mx=twMax(); m.key=TW.key; m.max=Math.round(mx); m.hp=Math.round(Math.max(0,Math.min(mx,TW.hp==null?mx:TW.hp))); m.gold=TW.gold|0; m.pw=TW.pw.slice(0,80); plFix(TW); m.pl=Object.assign({},TW.pl); m.gear=Object.assign({},TW.gear); m.cap=plCap(TW.floor); try{ m.sy=coTop(twCount(),twIds())||''; }catch(x){ m.sy=''; } };
    if(p.host){ fill(); m.st=ph==='rew'?'wait':ph==='next'?'ok':ph==='shop'?'shop':ph==='fork'?'fork':''; }
    else { const seat=coSeatP(p),B=coBag(seat); coWith(seat,coKeyP(p),fill); m.st=B.rew?'wait':(ph==='shop'&&B.shop?(B.sd?'done':'shop'):'ok'); }
    L.push(m); } return L.slice(0,5); }
const coMatesNow=()=>NET.host?coMates():(NET.client&&NET.twMe&&Array.isArray(NET.twMe.mates)?NET.twMe.mates:[]);
function coStatHtml(){ const R=coMatesNow(); if(R.length<2) return ''; const ph=NET.host?coPhase():(NET.twMe&&NET.twMe.ph)||'',ok=R.filter(m=>m.st==='ok'||m.st==='done').length,need=R.filter(m=>!m.host||ph==='rew'||ph==='next').length,gold=R.reduce((a,m)=>a+(m.gold|0),0),m0=NET.chatLog&&NET.chatLog.length?NET.chatLog[NET.chatLog.length-1]:null;
  const head2=ph==='shop'?(R.filter(m=>!m.host&&m.st==='done').length===R.filter(m=>!m.host).length?'모두 상인을 다 봤다':'상인 · 다 본 사람 '+R.filter(m=>!m.host&&m.st==='done').length+' / '+R.filter(m=>!m.host).length):ph==='fork'?'방장이 길을 고르는 중':(ok>=R.length?'모두 준비됨':'준비 '+ok+' / '+R.length);
  return '<div id="co-stat"><h3>함께하는 사람 <span class="'+(/모두/.test(head2)?'all':'')+'">'+esc(head2)+'</span></h3>'
   +R.map((m,i)=>{ const s=COST[m.st]||['',''],r=m.max>0?Math.max(0,Math.min(1,m.hp/m.max)):0; return '<div class="cr" data-mate="'+i+'" role="button" tabindex="0"><b>'+esc(m.name)+(m.host?' <small>방장</small>':'')+(m.me?' <small>나</small>':'')+'</b>'+(s[1]?'<span class="cs '+s[0]+'">'+s[1]+'</span>':'')
     +'<div class="ci"><div class="hb'+(r<.35?' low':'')+'"><i style="width:'+Math.round(r*100)+'%"></i></div><b>'+(m.hp|0)+' / '+(m.max|0)+'</b><span>증표 '+(m.gold|0)+' · 권능 '+m.pw.length+'/'+(m.cap|0)+(m.sy?' · '+esc(m.sy):'')+'</span></div></div>'; }).join('')
   +'<p class="ch">줄을 누르면 그 사람의 권능 · 장비가 보인다 · 팀 증표 합 '+gold+'</p>'
   +'<div class="cc" id="co-last">'+(m0?'💬 <b>'+esc(m0.name||'')+'</b> '+esc(m0.text):'<em>아직 채팅이 없다</em>')+'</div><div class="cb"><button type="button" id="co-chat">채팅 열기</button><button type="button" data-coq="준비됐다">준비됐다</button><button type="button" data-coq="잠깐만">잠깐만</button></div></div>'; }
/* 한 사람의 권능 · 장비 창(이름 · 글은 esc) */
function coMateWin(i){ const m=coMatesNow()[i]; if(!m) return; const c=CH[m.key]||CH.ei,pw=m.pw.filter(id=>POWERS[id]),G=['w','a','t'].map(s=>GEAR[m.gear[s]]).filter(Boolean);
  syWin.open(head('TOWER',esc(m.name),esc(c.name)+(m.host?' · 방장':''))
   +'<div class="mt-l"><span>체력 <b>'+(m.hp|0)+' / '+(m.max|0)+'</b></span><span>증표 <b>'+(m.gold|0)+'</b></span><span>권능 <b>'+pw.length+' / '+(m.cap|0)+'칸</b></span></div>'+(m.sy?'<p class="note">시너지: '+esc(m.sy)+'</p>':'')
   +'<h2>권능 <small style="font-size:13px;color:var(--muted)">'+pw.length+'개</small></h2>'+(pw.length?pw.map(id=>{ const P=POWERS[id],lv=m.pl[id]|0,g=pGrade(P.lv); return '<div class="bcard pl-has" style="border-left-color:'+(GGC[g]||'var(--gold)')+'"><b>'+gBadge(g)+' '+esc(P.name)+'</b>'+(lv?'<span class="pl-corner'+(lv>=PLMAX?' max':'')+'">Lv.'+lv+'</span>':(PLFLAT.has(id)?'<span class="pl-corner flat">레벨 없음</span>':''))+'<p class="note">'+(lv?plTextHtml(P.text,lv,0,P).split('\n').filter(l=>l[0]!=='#').join(' '):esc(String(P.text||'').split('\n').filter(l=>l[0]!=='#').join(' ')))+'</p></div>'; }).join(''):'<p class="note">아직 가진 권능이 없다.</p>')
   +'<h2>장비 <small style="font-size:13px;color:var(--muted)">'+G.length+' / 3칸</small></h2>'+(G.length?G.map(g=>'<div class="bcard" style="border-left-color:'+(GGC[g.grade]||'var(--gold)')+'"><b>'+gBadge(g.grade)+' '+esc(GSLOT[g.slot])+' · '+esc(g.name)+'</b><p class="note">'+esc((POWERS['@'+g.id]||{}).text||'')+'</p></div>').join(''):'<p class="note">아직 낀 장비가 없다.</p>')); }
document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#co-stat [data-mate]'):null; if(t&&!e.target.closest('button')) coMateWin(+t.dataset.mate); });
/* 손님에게 팀 정보를 보낸다 */
{ const cs=coState; coState=function(p){ const d=cs.apply(this,arguments); try{ d.mates=coMates(p.pid); }catch(x){ console.error('팀 정보',x); d.mates=[]; } return d; }; }
/* 한 사람의 것이 바뀌면 다른 손님 화면의 팀 칸도 바뀌어야 한다: 손님이 고르거나 사면 모두에게 다시 알린다(한꺼번에 몰리지 않게 조금 모아서) */
{ let t=null; const later=()=>{ if(t) return; t=setTimeout(()=>{ t=null; try{ if(coOn()&&!TW.on) coTellAll(); }catch(x){} },250); };
  const ca=coAct; coAct=function(pid,d){ const p=NET.players.find(x=>x.pid===pid);
    if(p&&!p.host&&coOn()&&d&&d.a==='done'){ if(TW.on) return; const B=coBag(coSeatP(p)); if(TW.shop&&B.shop&&!B.sd){ B.sd=1; twStore(); const left=coGuests().filter(q=>{ const b=coBag(coSeatP(q)); return b.shop&&!b.sd; }).length; sfx('ui'); toast((p.name||'손님')+' 님이 상인을 다 봤다'+(left?'':' · 모두 다 봤다'),2400); later(); if(!$('tower').hidden&&!running) towerScreen(); } else coTell(p); return; }
    const r=ca.apply(this,arguments); try{ if(p&&!p.host&&coOn()&&!TW.on&&['rw','rr','buy','lv','free'].includes(d&&d.a)) later(); }catch(x){} return r; }; }
/* 상인이 새로 열리면 「다 봤다」를 지운다 */
{ const tp=towerPath; towerPath=function(i){ try{ if(coOn()&&TW.co) for(const k of Object.keys(TW.co)) TW.co[k].sd=0; }catch(x){}   /* 2.8.1: 손님에게 알리기 전에 먼저 지운다(지난 상인의 「다 봤다」가 새 상인에서 거짓 알림으로 뜨지 않게) */
    const r=tp.apply(this,arguments); try{ if(coOn()&&TW.co) for(const k of Object.keys(TW.co)) if(TW.co[k].shop) TW.co[k].sd=0; if(coOn()){ coTellAll(); if(!$('tower').hidden&&!running&&!TW.on) towerScreen(); } }catch(x){} return r; }; }   /* 손님 상인이 만들어진 뒤에 방장 화면을 한 번 더 그린다 */
/* 방장 화면: 옛 글 줄을 빼고, 상인 「떠난다」 단추에 남은 사람 수 */
{ const ts=towerScreen; towerScreen=function(lost){ const r=ts.apply(this,arguments); try{ if(lost||typeof TW==='undefined'||!TW||!coOn()) return r; const body=$('tw-body');
      body.querySelectorAll('#co-host p.note').forEach(p=>{ if(/^함께하는 사람/.test(p.textContent.trim())) p.remove(); });
      const out=$('tw-shopout'); if(out&&TW.shop){ const G=coGuests().filter(q=>coBag(coSeatP(q)).shop),left=G.filter(q=>!coBag(coSeatP(q)).sd).length; out.classList.toggle('co-ready',!left&&G.length>0); out.textContent=G.length?(left?'떠난다 · '+left+'명이 보는 중':'떠난다 · 모두 다 봤다'):'떠난다'; } }catch(x){ console.error('등반 화면 2.7.8',x); } return r; }; }
/* 손님 화면: 옛 글 줄을 빼고, 상인에 「다 봤다」 단추 */
{ const cm=coMine; coMine=function(){ const r=cm.apply(this,arguments); try{ const box=$('co-mine'),d=NET.twMe; if(!box||!d) return r; box.querySelectorAll('p.note').forEach(p=>{ if(/^함께하는 사람/.test(p.textContent.trim())) p.remove(); });
      if(d.shop&&!box.querySelector('#co-done')){ const mine=(d.mates||[]).find(m=>m.me),done=!!(mine&&mine.st==='done'),cards=box.querySelectorAll('[data-cbuy]'); if(cards.length){ let at=cards[cards.length-1]; if(at.nextElementSibling&&at.nextElementSibling.matches('[data-syct]')) at=at.nextElementSibling; at.insertAdjacentHTML('afterend','<button class="ghost'+(done?' on':'')+'" id="co-done" type="button"'+(done?' disabled':'')+'>'+(done?'다 봤다고 알렸다 · 방장이 떠나기를 기다린다':'상인 다 봤다 (준비됨)')+'</button>'); } } }catch(x){ console.error('손님 화면 2.7.8',x); } return r; }; }
document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#co-done'):null; if(!t||t.disabled||!NET.client||!NET.tx||running) return; NET.tx.send({t:'twc',a:'done'}); t.disabled=true; t.classList.add('on'); t.textContent='다 봤다고 알렸다 · 방장이 떠나기를 기다린다'; });
/* 손님: 누가 상인을 다 보면 알린다 */
onMsg('client',{post(d){ if(!d||!NET.client||d.t!=='twme'||!Array.isArray(d.mates)) return; try{ const was=NET.coShopWas||[],now2=d.mates.filter(m=>m.st==='done'&&!m.me).map(m=>m.name); if(!running&&!$('tower').hidden){ const nw=now2.filter(n=>!was.includes(n)); if(nw.length) toast(nw.join(' · ')+' 님이 상인을 다 봤다',2000); } NET.coShopWas=now2; }catch(x){} }});
