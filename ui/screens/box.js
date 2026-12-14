/* 보상함 · 업적 창(UI.box · UI.ach).
   보상함(#ae-boxv): 위 띠의 종 · 홈 임무 칸(#hub-ms)을 누르면 열린다. 오늘 · 이번 주 임무(진행 막대 · 받기 · 모두 받기 · 남은 시간)와
     받은 소식(결과 · 뽑기 연출 동안 미뤄 둔 알림, 화면 칸 aetherUI의 log 30개)을 한곳에 보인다. 받기 셈은 game/flow.js msClaim · msClaimAll(옛 임무 창과 같은 셈).
     연 때를 aetherUI.seen.news에 적어 「새 소식」을 센다.
   업적 창(#achv): 옛 achScreen이 이것을 부른다(창 id · 닫기 #ach-out · 묶음 #ach-cat · 보기 #ach-tab 그대로).
     「n / 전체」 고리 · 거의 다 된 셋 · 묶음 고리 · 줄마다 진행 막대(ui/data/achprog.js) · 보상. 처음 연 뒤에 이룬 업적은 NEW(aetherUI.seen.ach.at).
   셈 · 저장 꼴은 건드리지 않는다. */
(()=>{ 'use strict';
  if(!window.UI||UI.box) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const num=x=>Number.isFinite(+x)?+x:0;
  const fmt=n=>num(n).toLocaleString();
  const coinI=()=>h`<i class="ae-coin" aria-hidden="true"></i>`;
  const ago=t=>{ const s=Math.max(0,Math.round((Date.now()-num(t))/1000)); return s<60?'방금':s<3600?Math.floor(s/60)+'분 전':s<86400?Math.floor(s/3600)+'시간 전':Math.floor(s/86400)+'일 전'; };
  const B={};

  /* ━━━━ 보상함 ━━━━ */
  const row=m=>h`<div class="${'pr'+(m.c?' got':'')}"><span class="${'pr-ic'+(m.ready||m.c?' ok':'')}">${ic(m.ready||m.c?'check':'list')}</span>
    <div class="pr-b"><span><b>${m.txt}</b> <i class="ae-nw">${fmt(m.p)+' / '+fmt(m.n)}</i></span><span class="ae-bar ae-bar--thin"><i style="${'--w:'+Math.round(100*Math.min(m.p,m.n)/m.n)+'%'}"></i></span></div>
    ${m.ready?h`<button type="button" class="ae-claim" data-a="box-claim" data-k="${m.id}">${'받기 '+fmt(m.coin)}</button>`:m.c?h`<span class="num-t">받음</span>`:h`<span class="num-t">${coinI()}${fmt(m.coin)}${m.star?h` ${ic('spark')}${String(m.star)}`:''}</span>`}</div>`;
  const body=()=>{ const V=UI.vm.boxVM();
    const all=V.ready>=2?h`<button type="button" class="go" data-a="box-all">${'모두 받기 ('+V.ready+')'}</button>`:'';
    const news=V.log.length?h`<ul class="ae-news">${V.log.map(x=>h`<li><span>${x.t}</span><small>${ago(x.at)}</small></li>`)}</ul>`:h`<p class="note">아직 없다. 경기 결과나 뽑기 연출 중에 미뤄 둔 소식이 여기에 남는다.</p>`;
    return h`<div class="wrap"><div class="ae-sh"><b>보상함</b><span>${V.ready?'받을 보상 '+V.ready:'받을 보상 없음'}</span><button type="button" class="tb-ic" data-a="box-x" aria-label="닫기">${ic('x')}</button></div>
      <section class="ae-card ae-bms"><div class="bh"><b>오늘</b><small>${V.dayLeft+' 뒤 초기화된다'}</small></div>${V.day.map(row)}</section>
      <section class="ae-card ae-bms"><div class="bh"><b>이번 주</b><small>${V.weekLeft+' 뒤 초기화된다'}</small></div>${V.week.map(row)}</section>
      <p class="note">연습 경기는 임무에 반영되지 않는다.</p>
      <section class="ae-bnews"><div class="bh"><b>알림 내역</b>${V.fresh?h`<span class="ae-badge">${String(V.fresh)}</span>`:''}</div>${news}</section>
      <div class="ae-sa">${all}<button type="button" class="ghost" data-a="box-x">닫기</button></div></div>`; };
  const draw=()=>{ const d=$('ae-boxv'); if(!d) return; const s=String(body()); if(d.__h===s) return; const sc=d.querySelector('.wrap'),top=sc?sc.scrollTop:0; d.__h=s; d.innerHTML=UI.h`${UI.raw(s)}`; const w=d.querySelector('.wrap'); if(w) w.scrollTop=top; };
  B.open=()=>{ if(UI.vm&&!UI.vm.role().todo){ if(typeof toast==='function') toast('임무는 방을 나간 뒤에 볼 수 있다',1800); return; }
    let d=$('ae-boxv'); if(!d){ d=document.createElement('div'); d.className='overlay ae-sheetv'; d.id='ae-boxv'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','보상함'); document.body.appendChild(d); }
    d.hidden=false; d.__h=''; draw();
    safe(()=>UI.store.put('ui',u=>{ u.seen.news=String(Date.now()); }),0); };
  B.close=()=>{ const d=$('ae-boxv'); if(d) d.remove(); };
  B.isOpen=()=>!!$('ae-boxv');
  UI.on('pf',()=>{ if($('ae-boxv')) draw(); });

  /* 홈 임무 칸(#hub-ms)도 보상함으로(옛 임무 창 대신). 옛 처리기(document)보다 먼저 받는다 */
  window.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#hub-ms'):null; if(!t) return; e.stopPropagation(); e.preventDefault(); B.open(); },true);
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#ae-boxv [data-a]'):null; if(!t) return; const A=t.dataset.a;
    if(A==='box-x'){ B.close(); return; }
    if(A==='box-claim'){ if(typeof msClaim==='function') msClaim(t.dataset.k); draw(); return; }
    if(A==='box-all'){ if(typeof msClaimAll==='function') msClaimAll(); draw(); return; } });
  document.addEventListener('click',e=>{ const d=$('ae-boxv'); if(d&&e.target===d) B.close(); });   /* 시트 밖(가림막)을 누르면 닫는다 */

  /* ━━━━ 업적 창 ━━━━ */
  const A={};
  let tab='all',cat=-1;
  const P=id=>UI.achprog?UI.achprog.of(id):{cur:0,n:1,pct:0,bar:false,done:false};
  const ring=(a,b,cls)=>{ const p=b?Math.round(100*a/b):0; return h`<span class="${'ae-ring '+(cls||'')}" style="${'--p:'+p}" role="img" aria-label="${a+' / '+b}"><b>${String(a)}<small>${'/ '+b}</small></b></span>`; };
  const cats=()=>safe(()=>ACAT.map((c,i)=>({i,name:c[0],L:ACH.filter(a=>acat(a[0])===i)})),[{i:0,name:'전체',L:safe(()=>ACH.slice(),[])}]);
  const seenAt=()=>num(safe(()=>UI.store.get('ui').seen.ach.at,0));
  const arow=(a,since)=>{ const ok=safe(()=>!!PF.ach[a[0]],false),pay=safe(()=>achPay(a[0]),[0,0]),p=P(a[0]),nw=ok&&since&&num(PF.ach[a[0]])>since;
    return h`<div class="${'ae-arow'+(ok?' ok':'')}"><div class="at"><b>${(ok?'◆ ':'◇ ')+a[1]}</b>${nw?h`<span class="ae-tag ae-tag--new">NEW</span>`:''}<span class="rw">${coinI()}${fmt(pay[0])}${pay[1]?h` ${ic('spark')}${String(pay[1])}`:''}</span></div>
      <p>${a[2]}</p>${!ok&&p.bar?h`<div class="ap"><span class="ae-bar ae-bar--thin ae-bar--gold"><i style="${'--w:'+p.pct+'%'}"></i></span><small>${fmt(p.cur)+' / '+fmt(p.n)}</small></div>`:''}</div>`; };
  const abody=()=>{ const all=safe(()=>ACH.slice(),[]),got=all.filter(a=>safe(()=>!!PF.ach[a[0]],false)).length,since=seenAt(),C=cats();
    const near=UI.achprog?UI.achprog.near(3):[];
    const st=a=>tab==='all'||(tab==='done')===safe(()=>!!PF.ach[a[0]],false);
    let list='';
    for(const c of C){ if(cat>=0&&cat!==c.i) continue; const L=c.L.filter(st); if(!L.length&&cat<0) continue; const n=c.L.filter(a=>safe(()=>!!PF.ach[a[0]],false)).length;
      list+=String(h`<h2>${c.name} <small>${n+' / '+c.L.length}</small></h2>${L.length?L.map(a=>arow(a,since)):h`<p class="sub">여기에는 아직 없다.</p>`}`); }
    return h`<div class="wrap"><div class="ae-sh"><b>업적</b><span>${got+' / '+all.length+' 달성'}</span><button type="button" class="tb-ic" data-a="ach-x" aria-label="닫기">${ic('x')}</button></div>
      <section class="ae-card ae-atop">${ring(got,all.length,'big')}<div class="nl">${near.length?near.map(x=>h`<div class="al"><div class="at"><b>${x.name}</b><span>${fmt(x.cur)+'/'+fmt(x.n)}</span><span class="rw">${coinI()}${fmt(x.pay[0])}</span></div><span class="ae-bar ae-bar--thin ae-bar--gold"><i style="${'--w:'+x.pct+'%'}"></i></span></div>`):h`<p class="sub">달성이 가까운 업적이 여기에 표시된다.</p>`}</div></section>
      <div class="ae-acat" id="ach-cat" role="group" aria-label="분류"><button type="button" data-c="-1" aria-pressed="${String(cat<0)}">전체</button>${C.map(c=>{ const n=c.L.filter(a=>safe(()=>!!PF.ach[a[0]],false)).length; return h`<button type="button" data-c="${String(c.i)}" aria-pressed="${String(cat===c.i)}" class="${n===c.L.length&&n?'full':''}">${ring(n,c.L.length)}<span>${c.name}</span></button>`; })}</div>
      <div class="ae-seg2" id="ach-tab" role="group" aria-label="보기"><button type="button" data-t="all" aria-pressed="${String(tab==='all')}">전체</button><button type="button" data-t="todo" aria-pressed="${String(tab==='todo')}">${'미달성 '+(all.length-got)}</button><button type="button" data-t="done" aria-pressed="${String(tab==='done')}">${'달성 '+got}</button></div>
      <div class="ae-alist">${UI.raw(list||String(h`<p class="sub">여기에는 아직 없다.</p>`))}</div>
      <div class="dock"><button class="go shut" id="ach-out" type="button">닫기</button></div></div>`; };
  const adraw=()=>{ const d=$('achv'); if(!d) return; const w=d.querySelector('.wrap'),top=w?w.scrollTop:0; d.innerHTML=UI.h`${abody()}`; const w2=d.querySelector('.wrap'); if(w2) w2.scrollTop=top; };
  A.open=()=>{ const old=$('achv'); if(old) old.remove(); const d=document.createElement('div'); d.className='overlay ae-achv'; d.id='achv'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','업적');
    document.body.appendChild(d); adraw();
    /* 처음 연 날은 그때까지 이룬 것을 모두 본 것으로(NEW가 쏟아지지 않게), 그 뒤로는 닫을 때 적는다 */
    if(!seenAt()) safe(()=>UI.store.put('ui',u=>{ u.seen.ach={at:Date.now()}; }),0); };
  const aclose=()=>{ const d=$('achv'); if(d) d.remove(); safe(()=>UI.store.put('ui',u=>{ u.seen.ach={at:Date.now()}; }),0); };
  document.addEventListener('click',e=>{ const d=$('achv'); if(!d||!d.classList.contains('ae-achv')||!e.target||!e.target.closest) return;
    if(e.target.closest('#ach-out,[data-a="ach-x"]')&&d.contains(e.target)){ aclose(); return; }
    const c=e.target.closest('#ach-cat button'); if(c&&d.contains(c)){ cat=+c.dataset.c; adraw(); const w=d.querySelector('.wrap'); if(w) w.scrollTop=0; return; }
    const t=e.target.closest('#ach-tab button'); if(t&&d.contains(t)){ tab=t.dataset.t; adraw(); const w=d.querySelector('.wrap'); if(w) w.scrollTop=0; } });

  UI.box=B; UI.ach=A;
})();
