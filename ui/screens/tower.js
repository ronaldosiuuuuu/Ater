/* 등반 화면 틀(UI.tw, 6단계 앞쪽): 등반 창(#tower의 #tw-body)이 그려질 때마다 맨 위에 상태 띠를 더한다.
   상태 띠 = 「등반 · 캐릭터 · 최고 n층」 줄 → 체력 막대 · 증표 · 권능 칸 → 탑 진행 줄(층 열 칸, 5층마다 보스 · 15층마다 마왕) → 진행 글.
   이기고 돌아오면 머리에 등급 도장, 그 밑에 「① 보상 → ② 부름 → ③ 길」 단계 줄. 쓰러지면 요약 칩을 「이번 등반」 카드로 묶는다.
   값은 UI.vm.towerVM()(혼자 · 방장 · 손님이 같은 꼴)에서 읽는다. 옛 그리기(towerScreen · coopInfo · coMine)는 감싸지 않고,
   #tw-body가 바뀐 것을 지켜보다 다 그린 뒤에 붙인다(그래서 손님에게 보내는 카드 목록 · 옛 덧칠 자리 찾기는 앞과 같다).
   옛 상태 줄(p.sub · 체력 막대 · 권능 칸 딱지 · 보스까지 딱지)은 노드를 두고 CSS로만 가린다(ui/screens.css 「등반」).
   이야기 · 도전 · 뽑기 결과도 같은 창을 쓰므로 머리 작은 글이 「TOWER」인 때만 붙인다. 셈 · 저장 · 메시지는 건드리지 않는다.
   UI.tw.frame()  지금 #tw-body에 틀을 다시 붙인다(보통은 저절로 붙는다) */
(()=>{ 'use strict';
  if(!window.UI||UI.tw) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const later=e=>setTimeout(()=>{ throw e; },0);
  const fmt=n=>(Number(n)||0).toLocaleString();
  const T={};

  const isTower=b=>{ const s=b&&b.querySelector(':scope>header.brand small'); return !!s&&/^TOWER/.test(s.textContent||''); };
  const phaseOf=(b,v)=>b.querySelector('#tw-new')&&!b.querySelector('#tw-again')?'home':b.querySelector('#tw-again')?'lost':b.querySelector(':scope>[data-rw]')||b.querySelector('[data-crw]')?'rew':b.querySelector(':scope>[data-buy]')||b.querySelector('[data-cbuy]')?'shop':b.querySelector(':scope>[data-path]')?'fork':v.ph;

  /* 상태 띠 */
  const top=v=>{ const r=v.max>0?Math.max(0,Math.min(1,v.hp/v.max)):0, lv=r<.3?'low':r<.6?'mid':'';
    const rail=v.rail.map(x=>h`<i class="ae-tw-fl ${x.st} ${x.boss?'boss':''} ${x.boss===2?'lord':''}" title="${x.f}층${x.boss?(x.boss===2?' 마왕':' 보스'):''}">${x.boss?UI.raw(ic(x.boss===2?'skull':'crown')):''}</i>`);
    const b=v.boss, first=v.rail.length?v.rail[0].f:1, last=v.rail.length?v.rail[v.rail.length-1]:null;
    const mid=v.ph==='rew'?h`<b>${v.cleared}층 돌파</b> · 다음 ${v.floor}층`:v.ph==='fight'?h`<b>${v.floor}층</b> 싸우는 중`:h`<b>${v.floor}층</b>${v.next&&v.next.name?' · '+v.next.name:''}`;
    const goal=b?(b.left?h`${b.lord?'마왕':'보스'}까지 <b>${b.left}층</b>`:h`<b>${b.lord?'마왕':'보스'} 층</b>`):'';
    return h`<p class="ae-tw-who">${UI.raw(ic('tower'))}<b>등반</b><span>${v.name}${v.best?' · 최고 '+v.best+'층':''}</span></p>
      <div class="ae-tw-r1">
        <div class="ae-tw-hp ${lv}" role="img" aria-label="${'체력 '+Math.round(r*100)+'%'}"><i></i><span>체력 ${fmt(v.hp)} / ${fmt(v.max)}</span></div>
        <span class="ae-tw-res gold" title="증표">${UI.raw('<i class="ae-tw-dia" aria-hidden="true"></i>')}${fmt(v.gold)}<small>증표</small></span>
        <span class="ae-tw-res ${v.cap&&v.pw>=v.cap?'full':''}" title="권능 칸">${v.pw}/${v.cap}<small>권능</small></span>
      </div>
      <div class="ae-tw-rail" role="img" aria-label="${(last?first+'층부터 '+last.f+'층까지 · 지금 '+v.floor+'층':'')}">${rail}</div>
      <div class="ae-tw-rl"><span>${first}층</span><span class="m">${UI.raw(mid)}</span><span class="g">${UI.raw(goal)}</span></div>`; };

  const STEPS=['보상','부름','길'];
  const steps=v=>h`<ol class="ae-tw-steps" aria-label="선택 단계">${STEPS.map((s,i)=>h`${i?UI.raw('<li class="ln" aria-hidden="true"></li>'):''}<li class="${i+1===v.step?'on':i+1<v.step?'done':''}"><span>${i+1}</span>${s}${i===0&&v.ph==='rew'&&v.rewN>1?' ×'+v.rewN:''}</li>`)}</ol>`;


  /* 카드 아이콘 · 위험 눈금: 카드 머리 글(<b>)로 종류를 읽는다(혼자 · 방장 · 손님이 같은 글을 본다) */
  const PATH=[[/^휴식처$/,'heart',0,'휴식처'],[/^상인$/,'bag',0,'상인'],[/^평범한 길/,'sword',1,''],[/^무리의 길/,'swords',2,''],[/^험한 길/,'flame',3,''],[/^저주받은 길/,'skull',3,'']];
  const KIND=[[/권능 · /,'rune'],[/무기 · /,'sword'],[/(갑옷|방어구) · /,'shield'],[/(장신구|장식) · /,'gem'],[/^물약 · /,'heart'],[/인장/,'medal']];
  const deco=b=>{ for(const c of b.querySelectorAll('.bcard')){ if(c.querySelector(':scope>.ae-tw-pic')) continue; const t=((c.querySelector(':scope>b')||{}).textContent||'').trim(); if(!t) continue;
      let icon='star',risk=-1; const pa=c.matches('[data-rw],[data-buy],[data-crw],[data-cbuy]')?null:PATH.find(x=>x[0].test(t));
      if(pa){ icon=pa[1]; risk=pa[2]; } else { const k=KIND.find(x=>x[0].test(t)); if(k) icon=k[1]; }
      const pic=document.createElement('span'); pic.className='ae-tw-pic'+(risk>=3?' hard':risk===0?' calm':''); pic.setAttribute('aria-hidden','true'); pic.innerHTML=UI.h`${UI.raw(ic(icon))}`; c.prepend(pic); c.classList.add('ae-tw-pc');
      if(risk>0){ const r=document.createElement('span'); r.className='ae-tw-risk'; r.setAttribute('aria-label','위험 '+risk+' / 3'); r.innerHTML=UI.h`${[1,2,3].map(i=>UI.raw(i<=risk?'<i class="on"></i>':'<i></i>'))}`; const bb=c.querySelector(':scope>b'); if(bb) bb.after(r); }
      /* 시너지 변화 줄(「시너지: 질풍 3→4 ↑1단계 · …」)을 칩으로 */
      for(const p of c.querySelectorAll(':scope>p.sy-note')){ if(p.classList.contains('ae-tw-sy')) continue; const raw=(p.textContent||'').replace(/^시너지:\s*/,''); const L=raw.split(' · ').map(x=>x.trim()).filter(Boolean); if(!L.length) continue;
        p.classList.add('ae-tw-sy'); p.replaceChildren(...L.map(x=>{ const e=document.createElement('span'); e.className='ae-tw-syc'+(/↑/.test(x)?' up':''); e.textContent=x; return e; })); }
      /* 권능 레벨 딱지(Lv.n · Lv.a→b) 곁에 점 다섯 */
      const lv=c.querySelector(':scope>.pl-corner'); const m=lv&&/Lv\.(\d)(?:\s*→\s*(?:Lv\.)?(\d))?/.exec(lv.textContent||'');
      if(m&&!lv.querySelector('.ae-tw-pips')){ const a=+m[1],z=+(m[2]||m[1]); const d=document.createElement('span'); d.className='ae-tw-pips'; d.setAttribute('aria-hidden','true'); d.innerHTML=UI.h`${[1,2,3,4,5].map(i=>UI.raw('<i class="'+(i<=a?'on':i<=z?'up':'')+'"></i>'))}`; lv.appendChild(d); } } };
  /* 상인: 살 수 있는 것을 위로(카드와 곁의 「스킬 설명」을 한 묶음으로 옮긴다. 손님에게 가는 목록은 자료에서 만들므로 DOM 차례와 상관없다) */
  const shopSort=b=>{ const cards=[...b.querySelectorAll(':scope>[data-buy]')]; if(cards.length<2||b.querySelector(':scope>.ae-tw-gh')) return;
    const G=cards.map(c=>{ const g=[c]; let n=c.nextElementSibling; while(n&&n.matches('[data-syct]')){ g.push(n); n=n.nextElementSibling; } return g; });
    const ok=G.filter(g=>!g[0].disabled), no=G.filter(g=>g[0].disabled); if(!ok.length||!no.length) return;
    const mk=document.createElement('i'); mk.hidden=true; G[0][0].before(mk);
    for(const g of ok) mk.before(...g); const hd=document.createElement('p'); hd.className='ae-tw-gh'; hd.textContent='팔림 · 증표 부족'; mk.before(hd); for(const g of no) mk.before(...g); mk.remove(); };
  /* 주시: 고를 것(부름 · 초대)이 없으면 「주시 · 지켜보는 존재 n · 소식 n」 한 줄로 접는다(누르면 펼침) */
  const FOLD={open:false};
  const jwFold=(b,call)=>{ const box=b.querySelector('#jw-box'); if(!box) return; const h3=box.querySelector(':scope>h3'); if(!h3) return;
    const can=!call&&!box.querySelector('.jw-tr,.fresh')&&!box.classList.contains('fresh');
    box.classList.toggle('ae-jw-fold',can&&!FOLD.open);
    let t=box.querySelector(':scope>.ae-jw-t'); box.classList.toggle('ae-jw-on',can); if(!can){ if(t) t.remove(); return; }
    if(!t){ const n=box.querySelectorAll(':scope>.ln,:scope>.jw-more').length, g=(/가호 (\d+)개/.exec((box.querySelector('[data-jw="view"]')||{}).textContent||'')||[])[1]|0;
      t=document.createElement('button'); t.type='button'; t.className='ae-jw-t'; t.innerHTML=UI.h`${UI.raw(ic('eye'))}<b>주시</b><span>${g?'가호 '+g+' · ':''}소식 ${n}</span>${UI.raw(ic('down'))}`; h3.after(t);
      t.addEventListener('click',()=>{ FOLD.open=!FOLD.open; box.classList.toggle('ae-jw-fold',!FOLD.open); t.setAttribute('aria-expanded',String(FOLD.open)); }); }
    t.setAttribute('aria-expanded',String(FOLD.open)); };
  /* 등반 첫 화면: 규칙 · 보상 목록을 하나로 접고, 시너지 · 지난 등반을 앞으로. 캐릭터 바꾸기 · 「새로 오르기」 두 번 눌러 확인 */
  const home=b=>{ const hs=[...b.querySelectorAll(':scope>h3.tw25-h')].filter(x=>/^(규칙|보상)$/.test((x.textContent||'').trim()));
    if(hs.length&&!b.querySelector(':scope>details.ae-tw-rules')){ const d=document.createElement('details'); d.className='ae-tw-rules'; const sm=document.createElement('summary'); sm.textContent='등반 규칙과 보상 보기'; d.appendChild(sm); hs[0].before(d);
      for(const x of hs){ const ul=x.nextElementSibling; d.appendChild(x); if(ul&&ul.matches('ul.tw25-ul')) d.appendChild(ul); } }
    for(const p of b.querySelectorAll(':scope>p.note')) if(!p.closest('details')){ const d=b.querySelector(':scope>details.ae-tw-rules'); if(d) d.appendChild(p); }
    const dock=b.querySelector(':scope>.dock');
    if(dock&&!$('ae-tw-chg')&&window.UI&&UI.sheet&&!(NET.host||NET.client)){ const k=safe(()=>kOf('me'),''), nm=safe(()=>CH[k].name,'');
      b.dataset.aeK=k; const r=document.createElement('div'); r.id='ae-tw-chg'; r.className='ae-tw-who2'; r.innerHTML=UI.h`<span>${UI.raw(ic('person'))}<b>${nm}</b>${josa(nm,'으로/로')} 오른다</span><button type="button" class="ae-btn ae-btn--ghost" data-ae-twchg="1">캐릭터 바꾸기</button>`; dock.before(r); }
    const nw=$('tw-new'); if(nw&&$('tw-res')&&!nw.dataset.aeArm) nw.dataset.aeArm='0'; };
  /* 「새로 오르기」: 이어 할 등반이 있으면 한 번 더 눌러야 지운다(옛 누름 처리 앞에서 첫 누름만 막는다) */
  document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('#tw-new'); if(!t||t.dataset.aeArm!=='0') return;
    e.stopPropagation(); e.preventDefault(); t.dataset.aeArm='1'; t.dataset.aeTx=t.textContent; t.classList.add('ae-tw-arm'); t.textContent='한 번 더 누르면 진행 중인 등반을 지우고 새로 시작한다';
    setTimeout(()=>{ if(t.isConnected&&t.dataset.aeArm==='1'){ t.dataset.aeArm='0'; t.classList.remove('ae-tw-arm'); t.textContent=t.dataset.aeTx||t.textContent; } },4000); },true);
  document.addEventListener('click',e=>{ const t=e.target.closest&&e.target.closest('[data-ae-twchg]'); if(!t) return; try{ UI.sheet.pick('me'); }catch(x){ later(x); } });
  /* 고르기 시트에서 캐릭터를 바꾸면 등반 첫 화면을 다시 그린다(셈 없음) */
  UI.on('sel',()=>{ const b=$('tw-body'),tw=$('tower'); if(b&&tw&&!tw.hidden&&b.querySelector('#tw-new')&&!b.querySelector('#tw-again')&&b.dataset.aeK&&b.dataset.aeK!==safe(()=>kOf('me'),'')&&typeof towerHome==='function') try{ towerHome(); }catch(x){ later(x); } });

  let busy=false, mo=null;
  const put=(b,id,cls,html,where)=>{ let el=$(id); if(!el){ el=document.createElement('div'); el.id=id; }
    el.className=cls; el.innerHTML=UI.h`${html}`; if(el.parentElement!==b||where==='first'&&b.firstElementChild!==el) (where==='first'?b.prepend(el):b.appendChild(el)); return el; };
  const drop=id=>{ const e=$(id); if(e) e.remove(); };

  T.frame=()=>{ const b=$('tw-body'); if(!b) return; busy=true;
    try{
      const tw=$('tower'); if(tw) tw.classList.toggle('ae-tw-on',isTower(b));
      if(!isTower(b)){ b.classList.remove('ae-tw','ae-tw-rew','ae-tw-shop','ae-tw-fork','ae-tw-lost','ae-tw-next','ae-tw-home','ae-tw-call'); for(const id of ['ae-tw-top','ae-tw-steps']) drop(id); return; }
      const v=UI.vm.towerVM(), ph=phaseOf(b,v);
      b.classList.add('ae-tw');
      for(const p of b.querySelectorAll('p.sub')) if(/체력 [\d,]+ \/ [\d,]+/.test(p.textContent||'')) p.classList.add('ae-tw-old');
      for(const p of ['rew','shop','fork','lost','next','home']) b.classList.toggle('ae-tw-'+p,ph===p);
      const call=!!b.querySelector('#jw-box [data-jw^="call:"],#jw-box [data-jw^="inv:"]');
      b.classList.toggle('ae-tw-call',call);
      if(ph==='home'){ home(b); }
      if(ph==='shop') shopSort(b);
      deco(b); jwFold(b,call);
      if(ph==='lost'||ph==='home'||!v.floor){ drop('ae-tw-top'); drop('ae-tw-steps'); }
      else { const el=put(b,'ae-tw-top','ae-tw-top',top(v),'first'); const r=v.max>0?Math.max(0,Math.min(1,v.hp/v.max)):0; const bar=el.querySelector('.ae-tw-hp>i'); if(bar) bar.style.setProperty('--w',Math.round(r*100)+'%');
        const step=ph==='rew'?1:call?2:ph==='fork'?3:0;
        if(step){ v.step=step; v.ph=ph==='rew'?'rew':v.ph; put(b,'ae-tw-steps','ae-tw-steps-w',steps(v)); } else drop('ae-tw-steps'); }
      /* 머리: 이기고 돌아왔으면 등급 도장(옛 머리 작은 글 「TOWER · S」의 S) */
      const hd=b.querySelector(':scope>header.brand');
      if(hd){ let st=hd.querySelector('.ae-tw-stamp'); const m=/TOWER · ([SABCD])\b/.exec((hd.querySelector('small')||{}).textContent||'');
        if(ph==='rew'&&m){ if(!st){ st=document.createElement('span'); st.className='ae-stamp ae-tw-stamp'; st.setAttribute('aria-label','등급 '+m[1]); hd.prepend(st); } st.textContent=m[1]; }
        else if(st) st.remove(); }
      /* 쓰러진 화면: 요약 칩을 「이번 등반」 카드로 */
      if(ph==='lost'){ const s=b.querySelector(':scope>.sum294'); if(s&&!s.querySelector('.ae-tw-runh')){ const t=document.createElement('b'); t.className='ae-tw-runh'; t.textContent='이번 등반'; s.prepend(t); s.classList.add('ae-tw-run'); }
        /* 캐릭터 · 걸린 시간 줄과 시너지 요약(#sy-sum)도 카드 안으로 */
        if(s){ const p=b.querySelector(':scope>p.sub'),y=$('sy-sum'); if(p) s.appendChild(p); if(y&&y.parentElement===b) s.appendChild(y); } }
    }catch(e){ later(e); }
    finally{ if(mo) mo.takeRecords(); busy=false; } };

  /* #tw-body가 바뀌면(옛 그리기가 다 끝난 뒤 한 번) 틀을 붙인다 */
  const watch=()=>{ const b=$('tw-body'); if(!b||typeof MutationObserver==='undefined') return;
    mo=new MutationObserver(()=>{ if(!busy) T.frame(); }); mo.observe(b,{childList:true,subtree:true}); };
  if($('tw-body')) watch(); else UI.on('ready',watch);
  UI.tw=T;
})();
