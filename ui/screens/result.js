/* 결과 정산(UI.res): 판이 끝나면 결과 창(#res) 안에서 도장 · 등급 → 정산 장부(합계가 세어 오른다) → 경험치 · 레벨업 → 진행(임무 받기 · 숙련 · 연승) → 요약 넷 → 자세히.
   옛 결과 창의 노드(#r-small · #r-title · #r-sub · #r-chart · #r-me · #r-foe · #r-loot · #again · #again2 · #back)는 id 그대로 두고,
   새 칸(#ae-res)을 머리 밑에 더하고 옛 표는 「자세히」 접이 안으로 옮긴다. showResult는 감싸지 않는다(창이 열리는 것을 지켜본다).
   숫자는 판 앞뒤 PF의 차이(UI.vm.resultVM). 지급은 옛 자리에서 한 번만 일어나고 여기서는 읽기만 한다. 임무 받기는 game/flow.js msClaim.
   결과가 떠 있는 동안 알림 칸은 가리고(body.ae-resv), 뜬 글은 받은 소식(aetherUI.log, k:'res')에 남긴다.
   UI.res.eat(글)  늦게 오는 보상 알림(rewardNote)을 결과가 대신 보여 주는 동안이면 받은 소식에 남기고 true */
(()=>{ 'use strict';
  if(!window.UI||UI.res) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const later=e=>setTimeout(()=>{ throw e; },0);
  const num=x=>Number.isFinite(+x)?+x:0;
  const fmt=n=>num(n).toLocaleString();
  const rm=()=>document.body.classList.contains('rm');
  const R={};

  /* ── 판 앞 값 찍기 · 그 판 보상 ── */
  let ctx={snap:null,gain:null,claims:[]};
  let endAt=0,expect=false,shownAt=0;
  if(typeof on==='function'){
    on('begin',()=>{ ctx={snap:UI.vm.pfSnap(),gain:null,claims:[]}; shownAt=0; seen.clear(); });
    on('end',()=>{ endAt=Date.now(); expect=safe(()=>!(typeof TW!=='undefined'&&TW&&TW.on)&&!(typeof TUT!=='undefined'&&TUT&&(TUT.on||TUT.active))&&!practice,false);
      const g=safe(()=>showResult.gain,null); ctx.gain=g&&typeof g==='object'?{c:num(g.c),st:num(g.st)}:null; });
  }

  /* ── 알림 ── */
  const open=()=>{ const r=$('res'); return !!r&&!r.hidden; };
  const keep=t=>{ const s=String(t==null?'':t).trim(); if(!s) return; const at=Date.now(); safe(()=>UI.store.put('ui',u=>{ for(const line of s.split('\n')) if(line) u.log.push({k:'res',t:line.slice(0,120),at}); }),0); };
  const seen=new Set();
  R.eat=t=>{ const n=Date.now(); const ok=open()||(shownAt&&n-shownAt<12000)||(expect&&endAt&&n-endAt<3000); if(!ok) return false; const s=String(t||''); if(!seen.has(s)){ seen.add(s); keep(s); } if(open()) dirty(); return true; };
  /* 결과가 떠 있는 동안 뜬 알림 글(임무 받기 · 그 밖)을 모은다. 가린 것은 body.ae-resv(ui/screens.css) */
  if(typeof MutationObserver!=='undefined'){ const t=$('toast'); if(t) new MutationObserver(()=>{ if(!open()||!t.classList.contains('on')) return; const s=String(t.textContent||'').trim(); if(s&&!seen.has(s)){ seen.add(s); keep(s); } })
    .observe(t,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['class']}); }

  /* ── 뼈대: 머리 밑 새 칸 · 자세히 접이 · 단추 줄 ── */
  const frame=()=>{ const res=$('res'); if(!res) return null; const wrap=res.querySelector('.wrap'); if(!wrap) return null;
    let box=$('ae-res'); if(box) return box;
    const hd=wrap.querySelector('header.brand');
    if(hd&&!$('ae-r-stamp')){ const st=document.createElement('span'); st.id='ae-r-stamp'; st.className='ae-stamp'; st.hidden=true; const t=$('r-title'); if(t) t.after(st);
      const g=document.createElement('p'); g.id='ae-r-grade'; g.className='ae-rgrade'; const vs=document.createElement('p'); vs.id='ae-r-vs'; vs.className='ae-rvs'; const sb=document.createElement('p'); sb.id='ae-r-line'; sb.className='ae-rline';
      const anchor=$('r-sub')||t; if(anchor){ anchor.after(g); g.after(vs); vs.after(sb); } }
    box=document.createElement('div'); box.id='ae-res'; box.className='ae-res';
    if(hd) hd.after(box); else wrap.prepend(box);
    /* 옛 표(준 피해 · 나 · 상대)는 「자세히」 안으로 */
    const det=document.createElement('details'); det.id='ae-r-more'; det.className='ae-rmore';
    const sm=document.createElement('summary'); sm.textContent='자세히 · 스킬별 피해 · 상대 기록'; det.appendChild(sm);
    const chart=$('r-chart'),h2=chart&&chart.previousElementSibling&&chart.previousElementSibling.tagName==='H2'?chart.previousElementSibling:null;
    const loot=$('r-loot');
    for(const n of [h2,chart,$('r-me-h'),$('r-me'),$('r-foe-h'),$('r-foe')]) if(n) det.appendChild(n);
    if(loot) loot.after(det); else box.after(det);
    if(loot) box.after(loot);
    /* 단추 줄: 같은 조합으로 다시(#again) · 상대만 바꾸기 · 캐릭터 바꾸기(#back) · 홈 */
    const dock=wrap.querySelector('.dock');
    if(dock&&!$('ae-r-foe')){ dock.classList.add('ae-rdock');
      const b=document.createElement('button'); b.type='button'; b.className='ghost'; b.id='ae-r-foe'; b.textContent='상대만 바꾸기'; b.hidden=true;
      const hm=document.createElement('button'); hm.type='button'; hm.className='ghost ae-rhome'; hm.id='ae-r-home'; hm.setAttribute('aria-label','홈으로'); hm.innerHTML=UI.h`${ic('home')}`;
      const bk=$('back'); if(bk) bk.before(b); else dock.appendChild(b); dock.appendChild(hm); }
    return box; };

  /* 결과 창을 옛 「캐릭터 바꾸기」처럼 닫되 캐릭터 탭으로 가지 않는다(ui/bridge.js의 뒤로와 같은 길) */
  const quietBack=()=>{ const b=$('back'); if(!b){ const r=$('res'); if(r) r.hidden=true; return; } const ev=new MouseEvent('click',{bubbles:true,cancelable:true,view:window}); ev.uiKeep=1; b.dispatchEvent(ev); };
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#ae-r-foe,#ae-r-home,[data-a="r-claim"]'):null; if(!t) return;
    if(t.id==='ae-r-foe'){ quietBack(); safe(()=>goPage('play'),0); if(UI.sheet&&UI.sheet.pick) safe(()=>UI.sheet.pick('foe'),0); return; }
    if(t.id==='ae-r-home'){ const story=safe(()=>!!showResult.last,false); quietBack(); if(story){ const tw=$('tower'); if(tw&&!tw.hidden){ const x=tw.querySelector('#tw-out'); if(x) x.click(); else tw.hidden=true; } } safe(()=>goPage('play'),0); return; }
    const k=t.dataset.k; if(!k||typeof msClaim!=='function') return; const M=safe(()=>msRoll(),null),m=M?(k[0]==='d'?M.dl:M.wl)[+k.slice(1)]:null; const txt=m?m.txt:'';
    const got=safe(()=>msClaim(k),null); if(got){ ctx.claims.push({txt,c:got.c,s:got.s}); draw(); } });

  /* ── 그리기 ── */
  const coinI=()=>h`<i class="ae-coin" aria-hidden="true"></i>`;
  const val=(c,s,big)=>h`<span class="v">${c?h`<b>${coinI()}<span data-n="${String(c)}">${'+'+fmt(c)}</span></b>`:h`<b class="nil"></b>`}${s?h`<b class="st">${ic('spark')}${'+'+s}</b>`:h`<b class="nil"></b>`}</span>`;
  const ledger=L=>{ if(!L||!L.rows.length&&!L.c&&!L.s) return '';
    return h`<section class="ae-card ae-ledger" aria-label="정산">${L.rows.map(r=>h`<div class="${'lg-r k-'+r.k}"><span class="src">${r.label}${r.em?h` <em>${r.em}</em>`:''}${r.tail?' '+r.tail:''}</span>${val(r.c,r.s)}</div>`)}
      <div class="lg-sum"><span>합계</span><span class="v"><span class="big">${coinI()}<span data-to="${String(L.c)}">${fmt(L.c)}</span></span>${L.s?h`<span class="sm">${ic('spark')}${String(L.s)}</span>`:''}</span></div></section>`; };
  const xpCard=X=>{ if(!X) return '';
    const nx=X.next?h` <span>${'다음 보상 Lv '+X.next.lv+' · 별무리 '+X.next.s}</span>`:'';
    return h`<section class="ae-card ae-rxp"><div class="xp-h"><b>${'경험치 +'+fmt(X.gain)}</b><span class="lvc">${X.up?h`Lv ${String(X.a)} → <em>${String(X.b)}</em>`:'Lv '+X.b}${' · '+fmt(X.cur)+' / '+fmt(X.need)}</span></div>
      <span class="ae-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${String(X.pct)}"><i style="${'--w:'+X.pct+'%'}"></i></span>
      ${X.up?h`<div class="ae-lvup">${ic('spark')}<b>${'레벨 '+X.b}</b>${nx}</div>`:''}</section>`; };
  const progRow=p=>{
    if(p.k==='ms') return h`<div class="pr"><span class="${'pr-ic'+(p.ready||p.claimed?' ok':'')}">${ic(p.ready||p.claimed?'check':'list')}</span><div class="pr-b"><span><b>${(p.week?'이번 주 · ':'임무 · ')+p.txt}</b> ${fmt(p.p)+'/'+fmt(p.n)}</span>${p.ready||p.claimed?'':h`<span class="ae-bar ae-bar--thin"><i style="${'--w:'+Math.round(100*p.p/p.n)+'%'}"></i></span>`}</div>${p.ready?h`<button type="button" class="ae-claim" data-a="r-claim" data-k="${p.id}">${'받기 '+fmt(p.coin)}</button>`:p.claimed?h`<span class="num-t">받음</span>`:h`<span class="num-t">${coinI()}${fmt(p.coin)}</span>`}</div>`;
    if(p.k==='mast') return h`<div class="pr"><span class="pr-ic gd">${ic('star')}</span><div class="pr-b"><span><b>${'숙련 · '+p.name}</b> ${p.next?'★'.repeat(p.n+1)+'까지 '+(p.next-p.w)+'승':'★★★ 다 찼다'}</span><span class="ae-bar ae-bar--thin ae-bar--gold"><i style="${'--w:'+p.pct+'%'}"></i></span></div><span class="num-t">${p.next?p.w+'/'+p.next:String(p.w)}</span></div>`;
    if(p.k==='streak') return h`<div class="pr"><span class="pr-ic wr">${ic('flame')}</span><div class="pr-b"><span><b>${p.n+'연승'}</b>${p.next?' · '+p.next.name+'까지 '+(p.next.n-p.n):''}</span></div></div>`;
    return ''; };
  const sum4=S=>h`<div class="ae-sum4">${S.map(x=>h`<div class="s4"><b>${fmt(x.v)+(x.u||'')}</b><span>${x.l}</span></div>`)}</div>`;

  let last='',drawn=0;
  const draw=()=>{ const box=frame(); if(!box||!open()) return;
    const V=UI.vm.resultVM(ctx);
    document.body.classList.add('ae-resv');
    /* 머리: 도장 · 등급 뜻 · 누구 vs 누구 · 결과 줄 */
    const st=$('ae-r-stamp'); if(st){ st.textContent=V.grade||''; st.hidden=!V.grade; }
    const gr=$('ae-r-grade'); if(gr){ gr.innerHTML=UI.h`${V.grade?h`<b>${V.grade+' 등급'}</b> ${V.gtxt}`:''}`; gr.hidden=!V.grade; }
    const vs=$('ae-r-vs'); if(vs){ const v=V.vs; vs.innerHTML=UI.h`${v.me?h`<em class="c-me">${v.me}</em>${v.meN?' 외 '+v.meN:''} vs <em class="c-foe">${v.foe}</em>${v.foeN?' 외 '+v.foeN:''}${v.how?' · '+v.how:''}`:''}`; }
    const ln=$('ae-r-line'); if(ln){ ln.textContent=V.sub; ln.hidden=!V.sub; }
    const html=String(UI.h`${ledger(V.ledger)}${xpCard(V.xp)}${V.prog.length?h`<section class="ae-card ae-rprog">${V.prog.map(progRow)}</section>`:''}${sum4(V.sum)}`);
    if(html!==last){ const prev={}; box.querySelectorAll('[data-to]').forEach(n=>{ prev.to=num(n.dataset.shown||n.dataset.to); });
      last=html; box.innerHTML=UI.h`${UI.raw(html)}`; count(box,drawn?prev.to:0); drawn++; }
    /* 단추 이름 · 보이기 */
    const role=safe(()=>UI.vm.roomRole(),'solo'),again=$('again');
    if(again&&role==='solo') again.textContent=V.last?'다시 도전':V.kind==='practice'?'다시 연습':'같은 조합으로 다시';
    const fb=$('ae-r-foe'); if(fb) fb.hidden=!(role==='solo'&&!V.last&&V.kind!=='practice');
  };
  /* 합계가 세어 오른다(움직임 줄이기면 끝값). 누르면 끝값으로 */
  let anim=0;
  const count=(box,from)=>{ const el=box.querySelector('[data-to]'); if(!el) return; const to=num(el.dataset.to); el.dataset.shown=String(to); if(rm()||to===from){ el.textContent=fmt(to); return; }
    const t0=performance.now(),D=700,id=++anim; const step=t=>{ if(id!==anim) return; const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3); el.textContent=fmt(Math.round(from+(to-from)*e)); if(k<1) requestAnimationFrame(step); };
    el.textContent=fmt(from); requestAnimationFrame(step); };
  const skip=()=>{ anim++; const el=document.querySelector('#ae-res [data-to]'); if(el) el.textContent=fmt(num(el.dataset.to)); };
  document.addEventListener('pointerdown',e=>{ if(open()&&e.target&&e.target.closest&&e.target.closest('#ae-res')) skip(); },true);

  let pend=0;
  const dirty=()=>{ if(pend) return; pend=setTimeout(()=>{ pend=0; try{ draw(); }catch(e){ later(e); } },60); };
  const shown=()=>{ if(open()){ if(!shownAt){ shownAt=Date.now(); drawn=0; last=''; const d=$('ae-r-more'); if(d) d.open=false; } try{ draw(); }catch(e){ later(e); } }
    else { document.body.classList.remove('ae-resv'); } };
  if(typeof MutationObserver!=='undefined'){ const r=$('res'); if(r) new MutationObserver(shown).observe(r,{attributes:true,attributeFilter:['hidden']}); }
  UI.on('pf',()=>{ if(open()) dirty(); });
  frame();

  R.draw=draw;
  R.ctx=()=>ctx;   /* 점검용(tools/vm_check.py): 이번 판 시작 때 찍은 값 · 그 판 보상 · 결과에서 받은 임무 */
  UI.res=R;
})();
