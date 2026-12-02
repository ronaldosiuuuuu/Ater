"use strict";
/* ════════════════ 1.8.14 화면 다듬기 · 함께 하기 무작위 표시 · 익명 통계 · 편의 ════════════════ */

/* ── 1. 창 머리를 하나로: 왼쪽 정렬 글씨였던 창(멈춤 · 조합 · 카드 · 대전표)을 다른 창처럼 가운데 머리로 ── */
{ const H=[['pause','PAUSE'],['build','CUSTOM'],['forge','CARD FORGE'],['bench','BENCH']];
  for(const [id,en] of H){ const w=document.querySelector('#'+id+' .wrap'); if(!w) continue; const t=w.querySelector(':scope>p.title'),s=w.querySelector(':scope>p.sub'); if(!t) continue;
    const box=document.createElement('div'); box.innerHTML=head(en,esc(t.textContent),s?esc(s.textContent):''); const hd=box.firstElementChild; hd.style.gridColumn='1 / -1';
    t.replaceWith(hd); if(s) s.remove(); }
  /* 모양(CSS)은 ui/legacy.css로 옮겼다 */
  const SHUT=/^(닫기|닫 기|그만둔다|나중에)$/;
  const mark=root=>{ (root.querySelectorAll?root:document).querySelectorAll('.overlay .dock button.go').forEach(b=>{ if(SHUT.test(b.textContent.trim())) b.classList.add('shut'); }); };
  mark(document); new MutationObserver(ms=>{ for(const m of ms) for(const n of m.addedNodes) if(n.nodeType===1&&(n.matches('.overlay')||n.querySelector&&n.querySelector('.dock'))) mark(n.parentNode||document); }).observe(document.body,{childList:true,subtree:true}); }

/* ── 3. 알림이 잇달아 오면 한 칸에 합친다(앞 것이 떠 있는 동안 두 줄까지) ── */
{ let lastT=0,lastS=''; const t0=toast; toast=function(t,ms){ const n=performance.now(),el=$('toast');
    if(el&&el.classList.contains('on')&&n-lastT<1600&&lastS&&t&&t!==lastS&&!lastS.includes('\n')){ lastS=lastS+'\n'+t; lastT=n; return t0(lastS,Math.max(ms||2200,2600)); }
    lastT=n; lastS=t||''; place(); return t0(t,ms); };
  /* 알림 자리: 4.0부터 메뉴 · 창의 알림은 위쪽에 뜬다(game/v1.3-1.5.js layoutTop · ui/legacy.css 「알림 위쪽」). 여기서는 남은 아래 자리(bottom)만 걷는다 */
  const place=()=>{ const el=$('toast'); if(!el||running) return; el.style.bottom=''; };
  /* 3.4.1은 여기서 맨 위에 보이는 창의 단추 줄(.overlay .dock) 바로 위로 옮겼다(bottom). 위쪽 자리(top)와 함께 걸리면 알림 칸이 위에서 단추 줄까지 늘어나
     다음 layoutTop(0.15초)까지 카드와 단추를 덮으므로 이제는 옮기지 않는다 */
  const t1=toast; toast=function(t,ms){ const r=t1(t,ms); place(); return r; }; }

/* ── 함께 하기: 다른 사람이 「무작위」로 골랐으면 방 목록 · 준비 칸 · 알림 · 판 시작 편성에 「무작위」로 ── */
if(typeof CAPS!=='undefined') CAPS.rnd=6;
onMsg('host',{pre(pid,d){ if(d&&d.t==='rnd'&&NET.host){ const p=NET.players.find(x=>x.pid===pid); if(p){ const v=d.v===true; if(!!p.rnd!==v){ p.rnd=v; lobbyOut(); } } return true; } }});
{ let sent=null; onMsg('client',{post(d){ if(!d||d.t!=='lobby'||!NET.client||!NET.tx) return; const mine=NET.players.find(p=>p.pid===NET.pid); const v=!!sel.meRnd;
    if(mine&&!!mine.rnd!==v&&sent!==v){ sent=v; NET.tx.send({t:'rnd',v}); setTimeout(()=>{ sent=null; },1500); } }}); }
const rndP=p=>!!(p&&(p.host&&NET.host?sel.meRnd:(p.pid===NET.pid&&NET.client?sel.meRnd:p.rnd)));
const rndFix=root=>{ if(!(NET.host||NET.client)) return;
  root.querySelectorAll('.rchip[data-pid]').forEach(b=>{ const id=b.dataset.pid,p=NET.players.find(x=>(x.pid||'host')===id); const sp=b.querySelector('span'); if(p&&sp&&rndP(p)){ const k=p.re&&CH[p.key+'_r']?p.key+'_r':p.key,nm=pName(k); if(sp.textContent.startsWith(nm)) sp.textContent='무작위'+sp.textContent.slice(nm.length).replace(/ ★$/,''); } }); };
{ const rd14=roomDraw; roomDraw=function(){ const r=rd14.apply(this,arguments); try{ const el=$('roomb'); if(el){ rndFix(el); el.__h=null; } }catch(x){} return r; }; }
{ const dn14=drawNet; drawNet=function(){ const r=dn14.apply(this,arguments); try{ $('n-list').querySelectorAll('.pl').forEach((el,i)=>{ const p=NET.players[i],sp=el.querySelector('span'); if(p&&sp&&rndP(p)) sp.textContent='무작위'; }); }catch(x){} return r; }; }
{ const rf14=roomDiff; roomDiff=function(){ const t1=toast; toast=function(s,ms){ for(const p of NET.players) if(rndP(p)&&p.name){ const k=p.re&&CH[p.key+'_r']?p.key+'_r':p.key; s=String(s).split(p.name+' → '+pName(k)).join(p.name+' → 무작위').split(p.name+' → '+pName(p.key)).join(p.name+' → 무작위'); } return t1(s,ms); };
    try{ return rf14.apply(this,arguments); }finally{ toast=t1; } }; }
{ const ds14=drawSel; drawSel=function(){ const r=ds14.apply(this,arguments); try{ const f=$('slot-foe'); if(f&&f.classList.contains('humanfoe')){ const L=NET.players.filter(p=>p.team===1); f.querySelector('b').textContent=L.map(p=>rndP(p)?'무작위':pName(p.key)).join(' · '); } }catch(x){} return r; }; }

/* ── 익명 통계: 접속 · 판 수와 화면 오류만 보낸다(이름 · 기기 고유값 · IP를 남기지 않는다). 설정에서 끌 수 있다 ── */
const STAT_URL='https://ater-stats.ronaldosiuuuuu.workers.dev';
const statOn=()=>OPT.stat!==0&&/^https:$/.test(location.protocol)&&location.hostname==='ronaldosiuuuuu.github.io'&&!navigator.webdriver;
function statSend(o){ if(!statOn()) return; try{ const b=JSON.stringify(Object.assign({ver:VER,dev:document.body.classList.contains('pc')?'pc':'m'},o)); fetch(STAT_URL,{method:'POST',body:b,headers:{'Content-Type':'application/json'},keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{}); }catch(x){} }
SETTINGS.push({k:'stat',name:'익명 통계 보내기',opts:[[1,'켬'],[0,'끔']],note:'접속 · 판 수와 화면 오류 내용만 보낸다(이름 · 기기 정보 · 기록은 보내지 않는다). 게임을 고치는 데 쓴다.',apply:()=>{}});
if(OPT.stat===undefined) OPT.stat=1;
try{ const d=SAVE1; if(d&&d.OPT&&(d.OPT.stat===0||d.OPT.stat===1)) OPT.stat=d.OPT.stat; }catch(x){}
setTimeout(()=>statSend({t:'hit',k:'v'}),3000);
{ let was=false; setInterval(()=>{ if(running&&!was){ was=true; if(!NET.client) statSend({t:'hit',k:NET.host?'mp':'m'}); } else if(!running) was=false; },1000); }
{ const seen=new Set(); let n=0; const rep=(msg,src,line)=>{ msg=String(msg||'').slice(0,200); const s=String(src||'').split('/').pop().split('?')[0].slice(0,60),k=msg+s+line; if(!msg||seen.has(k)||++n>5) return; seen.add(k); statSend({t:'err',msg,src:s,line:+line||0}); };
  addEventListener('error',e=>{ if(e&&e.message) rep(e.message,e.filename,e.lineno); });
  addEventListener('unhandledrejection',e=>{ const r=e&&e.reason; rep('(약속 실패) '+(r&&r.message||r),r&&r.stack&&(String(r.stack).match(/\/([\w.-]+\.js)/)||[])[1],0); }); }

/* ── 편의: 글자 크기 · 같은 상대로 다시 ── */
SETTINGS.push({k:'uiz',name:'글자 크기(메뉴)',opts:[['s','작게'],['m','보통'],['l','크게']],note:'메뉴와 창의 글자 · 단추 크기를 바꾼다. 싸움 화면은 그대로다.',apply:()=>uizSet()});
function uizSet(){ document.body.classList.toggle('uiS',OPT.uiz==='s'); document.body.classList.toggle('uiL',OPT.uiz==='l'); }
if(OPT.uiz===undefined) OPT.uiz='m';
try{ const d=SAVE1; if(d&&d.OPT&&['s','m','l'].includes(d.OPT.uiz)) OPT.uiz=d.OPT.uiz; }catch(x){}
uizSet(); /* 움직임 줄이기: 켜면 body.rm. 메뉴 · 창의 CSS 움직임만 끈다(싸움 셈은 그대로). 기기에서 움직임 줄이기를 켜 두면 이 설정과 상관없이 줄인다 */ { const mq=window.matchMedia?matchMedia('(prefers-reduced-motion: reduce)'):null,rmSet=()=>document.body.classList.toggle('rm',OPT.rm===1||!!(mq&&mq.matches)); SETTINGS.push({k:'rm',name:'움직임 줄이기',opts:[[1,'켬'],[0,'끔']],note:'메뉴와 창이 미끄러지거나 번지는 움직임을 끈다. 싸움은 그대로다. 기기에서 움직임 줄이기를 켜 두었으면 이 설정과 상관없이 줄인다.',apply:rmSet}); if(OPT.rm===undefined) OPT.rm=0; /* 처음 값은 끔: 기기 설정은 rmSet이 따로 따른다(기기 설정을 끄면 바로 풀린다) */ try{ const d=SAVE1; if(d&&d.OPT&&(d.OPT.rm===0||d.OPT.rm===1)) OPT.rm=d.OPT.rm; }catch(x){} rmSet(); try{ mq.addEventListener('change',rmSet); }catch(x){} } try{ drawOpts(); }catch(x){}
/* 무작위로 정한 판이 끝나면 결과 창에 「같은 상대로 다시」: 방금 나온 캐릭터 그대로 한 판 더 */
{ const b=document.createElement('button'); b.type='button'; b.className='ghost re2'; b.id='again2'; b.textContent='같은 상대로 다시'; b.hidden=true;
  const dock=document.querySelector('#res .dock'); if(dock) dock.insertBefore(b,$('back'));
  let ok2=false,from2=false; { const la2=launch; launch=function(){ ok2=from2||(!NET.client&&!NET.host&&!KEEP&&!(typeof TW!=='undefined'&&TW&&TW.on)&&!(typeof TUT!=='undefined'&&(TUT.on||TUT.active))&&!!(sel.meRnd||sel.foeRnd)); from2=false; return la2.apply(this,arguments); }; }   /* 1.9.11 */
  b.addEventListener('click',()=>{ const m=sel.meRnd,f=sel.foeRnd; sel.meRnd=false; sel.foeRnd=false; from2=true; try{ launch(); }finally{ sel.meRnd=m; sel.foeRnd=f; from2=false; } });
  setInterval(()=>{ const r=$('res'); if(!r||r.hidden) return; b.hidden=!(ok2&&!NET.client&&!KEEP&&!NET.host); },400); }
