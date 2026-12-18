/* 광장(v.0.0.35): 지금 접속한 플레이어 목록과 전체 채팅. 함께 탭 오른쪽 단(좁은 화면은 아래)에 카드 하나로 붙는다.
   - 게임을 켜 두면 광장에 붙는다(화면을 1분 넘게 숨기면 끊고, 다시 보이면 잇는다). 설정 「접속 상태 보이기」가 끔이면 목록에 내 이름을 띄우지 않는다.
   - 남이 보낸 이름 · 글은 모두 textContent로 넣는다. 보내는 글은 120자 · 1초에 두 번까지(서버도 같은 한도로 거른다).
   - 자동 시험(BOOTQ.auto) · 파일로 연 화면 · 다른 주소에서는 붙지 않는다(개발 기기는 aetherUiDev의 lobby:1로 켠다). */
(function(){
  'use strict';
  if(!window.UI) return;
  const URL_WS='wss://ater-lobby.ronaldosiuuuuu.workers.dev/ws';
  const MAXLOG=100,TTL=2*60*60*1000,MLEN=120,RATE=2,RWIN=1000,HIDE_MS=60000;
  const STN={menu:'메뉴',fight:'대전 중',tower:'등반 중',narak:'떨어지는 나락',tomb:'전사의 무덤',yuhui:'유희',room:'방에서 대기'};
  const $=id=>document.getElementById(id);
  const safe=(f,d)=>{ try{ return f(); }catch(x){ return d; } };
  const dev=()=>safe(()=>UI.store.get('dev').lobby===1,false);
  const allowed=()=>{ if(dev()) return true; if(safe(()=>BOOTQ.auto||BOOTQ.bc,true)) return false;
    return safe(()=>location.protocol==='https:'&&location.hostname==='ronaldosiuuuuu.github.io',false); };
  const nick=()=>{ const n=safe(()=>nickOf(),''); return n&&n!=='나'?n:''; };   /* 닉네임이 없으면 서버가 「플레이어」로 적는다 */
  const hidden=()=>safe(()=>OPT.pres===0,false)?1:0;
  const say=(t,ms)=>safe(()=>toast(t,ms||1800));

  let ws=null,myId='',back=2000,retry=0,hideT=0,ping=0,fighting=false,lastSt='',lastNm='',lastH=-1,stAt=0;
  const users=new Map(); let count=0; const log=[]; const sent=[];

  /* ━━ 지금 하는 일 ━━ */
  const shown=id=>{ const e=$(id); return !!(e&&!e.hidden&&e.getClientRects().length); };
  const stNow=()=>{ if(fighting) return 'fight'; if(shown('nkv')) return 'narak'; if(shown('mdv')) return 'tomb';
    if(safe(()=>NET.host||NET.client,false)) return 'room';
    const p=safe(()=>page,''); if(p==='tower') return 'tower'; if(p==='yuhui') return 'yuhui'; return 'menu'; };

  /* ━━ 연결 ━━ */
  const tx=o=>{ if(ws&&ws.readyState===1) try{ ws.send(JSON.stringify(o)); return true; }catch(x){} return false; };
  const open=()=>{ if(ws||!allowed()||document.hidden) return; if(retry){ clearTimeout(retry); retry=0; }
    let w; try{ w=new WebSocket(URL_WS); }catch(x){ later(); return; } ws=w; draw();
    w.onopen=()=>{ back=2000; lastSt=stNow(); lastNm=nick(); lastH=hidden(); tx({t:'hi',n:lastNm,s:lastSt,h:lastH}); draw();
      if(ping) clearInterval(ping); ping=setInterval(()=>{ tx({t:'ping'}); tick(); prune(); },45000); };
    w.onmessage=e=>{ if(typeof e.data!=='string'||e.data.length>20000) return; let m; try{ m=JSON.parse(e.data); }catch(x){ return; } if(m&&typeof m==='object') got(m); };
    w.onclose=()=>{ if(ws!==w) return; ws=null; if(ping){ clearInterval(ping); ping=0; } users.clear(); count=0; draw(); later(); };
    w.onerror=()=>{}; };
  const shut=()=>{ if(retry){ clearTimeout(retry); retry=0; } if(ping){ clearInterval(ping); ping=0; } const w=ws; ws=null; if(w) try{ w.close(1000); }catch(x){} users.clear(); count=0; draw(); };
  const later=()=>{ if(retry||!allowed()||document.hidden) return; retry=setTimeout(()=>{ retry=0; open(); },back); back=Math.min(30000,back*2); };

  /* ━━ 받은 것 ━━ 서버가 거른 것이지만 꼴은 다시 본다 */
  const str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
  const user=u=>u&&typeof u==='object'?{i:str(u.i,12),n:str(u.n,13)||'플레이어',s:STN[u.s]?u.s:'menu'}:null;
  const entry=e=>e&&typeof e==='object'?{i:str(e.i,12),n:str(e.n,13)||'플레이어',m:str(e.m,MLEN),ts:+e.ts||0}:null;
  const got=m=>{ const t=m.t;
    if(t==='you'){ myId=str(m.i,12); return; }
    if(t==='list'){ users.clear(); for(const u of Array.isArray(m.u)?m.u.slice(0,500):[]){ const x=user(u); if(x&&x.i) users.set(x.i,x); } count=Math.max(0,+m.c||0); drawList(); return; }
    if(t==='hist'){ log.length=0; for(const e of Array.isArray(m.l)?m.l.slice(-MAXLOG):[]){ const x=entry(e); if(x&&x.m&&!(x.ts&&x.ts<=Date.now()-TTL)) log.push(x); } drawLog(true); return; }
    if(t==='join'){ const x=user(m.u); if(x&&x.i) users.set(x.i,x); drawList(); return; }
    if(t==='st'){ const u=users.get(str(m.i,12)); if(u&&STN[m.s]) u.s=m.s; drawList(); return; }
    if(t==='nm'){ const u=users.get(str(m.i,12)); if(u) u.n=str(m.n,13)||u.n; drawList(); return; }
    if(t==='left'){ users.delete(str(m.i,12)); drawList(); return; }
    if(t==='n'){ count=Math.max(0,Math.min(100000,+m.c||0)); drawList(); return; }
    if(t==='msg'){ const x=entry(m.e); if(!x||!x.m) return; log.push(x); while(log.length>MAXLOG) log.shift(); addLine(x); if(!fighting&&!(x.i&&x.i===myId)) try{ if(typeof sfx==='function') sfx('chat'); }catch(e2){} return; }
    if(t==='err'){ if(m.c==='fast') say('너무 빠르다 · 1초에 두 번까지 보낼 수 있다'); } };

  /* ━━ 상태가 바뀌면 알린다(3초에 한 번까지) ━━ */
  /* 두 시간이 지난 말은 화면에서도 지운다(서버도 지운다) */
  const prune=()=>{ const cut=Date.now()-TTL; let k=0; while(k<log.length&&log[k].ts&&log[k].ts<=cut) k++; if(k){ log.splice(0,k); drawLog(true); } };
  const tick=()=>{ if(!ws||ws.readyState!==1) return; const now=Date.now(); if(now-stAt<3000) return;
    const s=stNow(),n=nick(),h=hidden();
    if(n!==lastNm){ lastNm=n; tx({t:'nm',n}); stAt=now; }
    if(s!==lastSt||h!==lastH){ lastSt=s; lastH=h; tx({t:'st',s,h}); stAt=now; } };

  /* ━━ 보내기 ━━ */
  const send=text=>{ const t=String(text||'').replace(/[\u0000-\u001f\u007f\u2028\u2029]/g,' ').replace(/\s+/g,' ').trim().slice(0,MLEN); if(!t) return false;
    if(!ws||ws.readyState!==1){ say('광장에 연결되지 않았다'); return false; }
    const now=Date.now(); while(sent.length&&now-sent[0]>=RWIN) sent.shift();
    if(sent.length>=RATE){ say('너무 빠르다 · 1초에 두 번까지 보낼 수 있다'); return false; }
    sent.push(now); return tx({t:'say',m:t}); };

  /* ━━ 화면 ━━ */
  const hm=ts=>{ if(!ts) return ''; const d=new Date(ts); return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); };
  const card=()=>$('ae-lobby');
  const mount=()=>{ if(card()) return card(); const side=document.querySelector('#net .ae-nside'); if(!side) return null;
    const c=document.createElement('div'); c.id='ae-lobby'; c.className='ae-card ae-lobby';
    c.innerHTML=UI.h`<div class="ae-sech"><h2>전체 채팅</h2><span class="ae-lbst" data-lb="st"></span></div>
<button type="button" class="ae-lbon" data-lb="who" aria-expanded="false"><span>지금 접속 중 <b data-lb="n">0</b>명</span><span class="ae-lbmore">목록 보기</span></button>
<ul class="ae-lbu" data-lb="list" hidden></ul>
<div class="ae-lblog" data-lb="log" role="log" aria-live="polite"></div>
<form class="row ae-lbin" data-lb="form"><input type="text" data-lb="in" maxlength="${MLEN}" autocomplete="off" enterkeyhint="send" placeholder="모두에게 보낼 말 (120자)"><button type="submit" class="go">보내기</button></form>
<small class="ae-lbnote">접속한 모든 플레이어가 보는 채팅이다 · 1초에 두 번까지 보낼 수 있다 · 설정 「접속 상태 보이기」를 끄면 목록에 내 이름이 뜨지 않는다</small>`;
    side.insertBefore(c,side.firstChild);
    c.querySelector('[data-lb="form"]').addEventListener('submit',e=>{ e.preventDefault(); const i=c.querySelector('[data-lb="in"]'); if(send(i.value)) i.value=''; });
    c.querySelector('[data-lb="who"]').addEventListener('click',()=>{ const l=c.querySelector('[data-lb="list"]'),b=c.querySelector('[data-lb="who"]'); l.hidden=!l.hidden; b.setAttribute('aria-expanded',String(!l.hidden)); b.querySelector('.ae-lbmore').textContent=l.hidden?'목록 보기':'목록 닫기'; drawList(); });
    drawLog(true); drawList(); draw(); return c; };
  const draw=()=>{ const c=card(); if(!c) return; const st=c.querySelector('[data-lb="st"]');
    const on=!!(ws&&ws.readyState===1); c.classList.toggle('off',!on);
    st.textContent=!allowed()?'이 화면에서는 쓸 수 없다':on?(hidden()?'연결됨 · 목록에서 숨김':'연결됨'):ws?'연결하는 중…':'연결이 끊겼다 · 다시 잇는 중';
    const i=c.querySelector('[data-lb="in"]'),b=c.querySelector('[data-lb="form"] button'); i.disabled=b.disabled=!on; };
  const drawList=()=>{ const c=card(); if(!c) return; c.querySelector('[data-lb="n"]').textContent=String(count);
    const l=c.querySelector('[data-lb="list"]'); if(l.hidden) return; l.textContent='';
    const L=[...users.values()].sort((a,b)=>(b.i===myId)-(a.i===myId)||a.n.localeCompare(b.n,'ko')).slice(0,200);
    for(const u of L){ const li=document.createElement('li'); if(u.i===myId) li.className='me'; const n=document.createElement('b'); n.textContent=u.n+(u.i===myId?' (나)':''); const s=document.createElement('span'); s.textContent=STN[u.s]; li.append(n,s); l.appendChild(li); }
    const rest=count-L.length; if(rest>0){ const li=document.createElement('li'); li.className='more'; li.textContent='목록을 숨긴 플레이어 '+rest+'명'; l.appendChild(li); } };
  const line=x=>{ const p=document.createElement('p'); if(x.i&&x.i===myId) p.className='me';
    const tm=document.createElement('time'); tm.textContent=hm(x.ts); const n=document.createElement('b'); n.textContent=x.n; const m=document.createElement('span'); m.textContent=x.m;
    p.append(tm,n,m); return p; };
  const drawLog=all=>{ const c=card(); if(!c) return; const g=c.querySelector('[data-lb="log"]'); if(!all) return; g.textContent='';
    if(!log.length){ const p=document.createElement('p'); p.className='empty'; p.textContent='아직 말이 없다 · 첫 인사를 건네 보자'; g.appendChild(p); return; }
    for(const x of log) g.appendChild(line(x)); g.scrollTop=g.scrollHeight; };
  const addLine=x=>{ const c=card(); if(!c) return; const g=c.querySelector('[data-lb="log"]'); const e=g.querySelector('.empty'); if(e) e.remove();
    const near=g.scrollHeight-g.scrollTop-g.clientHeight<40||x.i===myId; g.appendChild(line(x)); while(g.children.length>MAXLOG) g.firstChild.remove(); if(near) g.scrollTop=g.scrollHeight; };

  /* ━━ 사건 ━━ */
  UI.on('ready',()=>{ mount(); open(); });
  UI.on('page',p=>{ if(p==='net') mount(); tick(); });
  UI.on('fight',v=>{ fighting=!!v; stAt=0; tick(); });
  for(const ev of ['room','pf','qol','reg']) UI.on(ev,()=>{ tick(); draw(); });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden){ if(!hideT) hideT=setTimeout(()=>{ hideT=0; if(document.hidden) shut(); },HIDE_MS); }
    else { if(hideT){ clearTimeout(hideT); hideT=0; } open(); } });
  UI.lobby={open,shut,send,state:()=>({on:!!(ws&&ws.readyState===1),count,users:users.size,log:log.length,me:myId})};
})();
