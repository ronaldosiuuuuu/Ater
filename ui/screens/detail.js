/* 캐릭터 상세(UI.detail): 옛 창 #info(engine.js info(key)가 채운다)를 한 시트로 다시 늘어놓는다.
   차례: 이름 머리(옛 #i-ttl · #i-title · #i-sub) → 요약(문장 · 등급 · 평가 · 숙련 막대) → 고르기(나로 · 상대로 · 즐겨찾기 · 재림 켜기)
        → 성장(재림 · 완성 조건과 단추, 파편) → 탭 셋(스킬 · 원문 · 세계관).
   옛 노드(#i-text · #i-guide · #i-map · #i-note · #i-lore · #i-close)는 id 그대로 탭 칸 안으로 옮길 뿐이다. info(key)는 그대로 부른다.
   어느 캐릭터인지는 옛 info가 쓴 이름 글로 찾는다(창이 열리거나 이름이 바뀔 때).
   고르기는 옛 pickCh를, 재림 켜기는 옛 #reb를, 재림 · 완성은 옛 누름 처리기([data-re2] · [data-dn], game/v1.0-1.2.js · v1.3-1.5.js)를 그대로 쓴다.
   방 안 손님에게는 「상대로」가 없다(UI.vm.ROLE). 셈 · 저장 꼴은 건드리지 않는다 */
(()=>{ 'use strict';
  if(!window.UI||!UI.vm||UI.detail) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const later=e=>setTimeout(()=>{ throw e; },0);
  const CLSI={전사:'sword',수호자:'shield',마법사:'staff',암살자:'dagger',지원가:'leaf',척후병:'bow',신화:'spark'};
  const TABS=[['skill','스킬'],['card','원문'],['lore','세계관']];
  const D={ k:null, t:'skill' };
  const put=(el,html)=>{ if(!el) return; const s=String(html); if(el.__h!==s){ el.__h=s; el.innerHTML=UI.h`${html}`; } };   /* html은 UI.h로 만든 것(그대로 지나간다). 날글이면 esc된다 */

  /* ── 옛 창을 다시 늘어놓는다(한 번) ── */
  const build=()=>{ const v=$('info'),w=v&&v.querySelector('.wrap'),sub=$('i-sub'); if(!w||!sub||$('ae-info')) return;
    v.classList.add('ae-infov');
    const top=document.createElement('div'); top.id='ae-info'; top.className='ae-info';
    const tabs=document.createElement('div'); tabs.className='ae-seg ae-itabs'; tabs.id='ae-itabs'; tabs.setAttribute('role','tablist'); tabs.setAttribute('aria-label','상세 보기');
    tabs.innerHTML=UI.h`${TABS.map(([id,lb])=>h`<button type="button" role="tab" class="ae-itab" data-t="${id}" aria-selected="${String(D.t===id)}">${lb}</button>`)}`;
    const P={}; for(const [id] of TABS){ P[id]=document.createElement('div'); P[id].className='ae-ipane'; P[id].id='ae-ip-'+id; P[id].setAttribute('role','tabpanel'); }
    sub.after(top); top.after(tabs); tabs.after(P.skill); P.skill.after(P.card); P.card.after(P.lore);
    const mv=(n,into)=>{ if(n) into.appendChild(n); };
    const map=$('i-map'),note=$('i-note');
    const h2a=map&&map.previousElementSibling&&map.previousElementSibling.tagName==='H2'?map.previousElementSibling:null;
    const h2b=note&&note.previousElementSibling&&note.previousElementSibling.tagName==='H2'?note.previousElementSibling:null;
    mv($('i-guide'),P.skill); mv(h2a,P.skill); mv(map,P.skill); mv(h2b,P.skill); mv(note,P.skill);
    mv($('i-text'),P.card); mv($('i-lore'),P.lore);
    showTab(); };
  const showTab=()=>{ for(const [id] of TABS){ const p=$('ae-ip-'+id); if(p) p.hidden=D.t!==id; }
    const t=$('ae-itabs'); if(t) t.querySelectorAll('.ae-itab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.t===D.t))); };

  /* ── 지금 보는 캐릭터: 옛 info가 쓴 이름 글로 찾는다 ── */
  const keyNow=()=>safe(()=>{ const name=$('i-ttl').textContent+', '+$('i-title').textContent,sub=$('i-sub').textContent;
    const L=Object.keys(CH).filter(k=>CH[k].name===name); if(L.length<2) return L[0]||null;
    return L.find(k=>sub.indexOf(CH[k].grade+' · '+CH[k].cls)===0)||L[0]; },null);

  /* ── 요약 · 고르기 · 성장 ── */
  const chk=(ok,label)=>h`<li class="${ok?'ok':''}">${ic(ok?'check':'lock')}<span>${label}</span></li>`;
  const grow=(k,c)=>{ if(c.re||c.mon||c.mob||c.kit||c.built||c.custom) return '';
    const own=safe(()=>!!PF.own[k],false),sh=safe(()=>(PF.shard&&PF.shard[k])||0,0),SN=safe(()=>SHARDN,10);
    const shard=h`<p class="ae-gline">${ic('gem')}<span>${'파편 '+sh+' / '+SN+(own?' · '+SN+'개면 중복 하나':' · '+SN+'개면 이 캐릭터를 얻는다')}</span></p>`;
    if(!own) return h`<section class="ae-grow"><h3>성장</h3>${shard}</section>`;
    const n=safe(()=>reNeed(k),null),RW=safe(()=>REWIN,15),r=CH[k+'_r'];
    if(!n) return h`<section class="ae-grow"><h3>성장</h3>${shard}</section>`;
    const list=h`<ul class="ae-need">${chk(n.w>=RW,'원래 캐릭터로 '+n.w+' / '+RW+'승')}${chk(n.d>=n.nd,'중복 '+n.d+' / '+n.nd)}${chk(safe(()=>PF.star,0)>=n.st,'별무리의 흔적 '+safe(()=>PF.star,0)+' / '+n.st)}</ul>`;
    if(r){ const done=safe(()=>!!PF.re[k],false),rt=String(r.name).split(', ')[0];
      return h`<section class="ae-grow"><h3>재림 <small>${rt}</small></h3>${done?h`<p class="ae-gline ok">${ic('check')}<span>재림을 열었다 · 위의 「재림 켜기」로 싸운다</span></p>`:h`${list}<button type="button" class="${'ae-btn '+(n.ok?'ae-btn--main':'ae-btn--ghost')}" data-re2="${k}"${n.ok?'':raw(' aria-disabled="true"')}>${n.ok?'재림한다':'조건이 모자라다'}</button>`}${shard}</section>`; }
    if(safe(()=>canDone(k),false)){ const done=safe(()=>isDone(k),false),hp=safe(()=>DONEHP,50),at=safe(()=>DONEATK,2);
      return h`<section class="ae-grow"><h3>완성 <small>${'체력 +'+hp+' · 기본 공격 +'+at+' · 재사용 대기 10% 줄임'}</small></h3>${done?h`<p class="ae-gline ok">${ic('check')}<span>완성했다</span></p>`:h`${list}<button type="button" class="${'ae-btn '+(n.ok?'ae-btn--main':'ae-btn--ghost')}" data-dn="${k}"${n.ok?'':raw(' aria-disabled="true"')}>${n.ok?'완성한다':'조건이 모자라다'}</button>`}${shard}</section>`; }
    return h`<section class="ae-grow"><h3>성장</h3>${shard}</section>`; };
  const draw=()=>{ const el=$('ae-info'),v=$('info'); if(!el||!v||v.hidden) return; const k=D.k,c=safe(()=>CH[k],null); if(!c){ put(el,''); return; }
    const R=UI.vm.role(),pc=c.mon||c.mob||c.kit,lk=safe(()=>typeof locked==='function'&&locked(k),false),prac=safe(()=>practice,false);
    const me=safe(()=>sel.me===k&&!sel.meRnd,false),foe=safe(()=>sel.foe===k&&!sel.foeRnd,false),fav=safe(()=>QOL.fav.includes(k),false);
    const M=UI.vm.master(c.re?c.base:k),col=safe(()=>GCOL[c.grade],''),rt=safe(()=>typeof rate==='function'?rate(c.re?c.base:k):'','');
    const raid=safe(()=>RAID(),false),human=safe(()=>$('slot-foe').classList.contains('humanfoe'),false);
    const canFoe=!pc&&!c.re&&R.foe&&!raid&&!human,canMe=!pc&&!c.re;
    const rb=!c.re&&CH[k+'_r']&&me&&!safe(()=>locked(k+'_r'),true),rbOn=rb&&safe(()=>!!sel.meR,false);
    const st=lk?h`<em class="ae-tag">아직 없다</em>`:me?h`<em class="ae-tag ae-tag--me">나</em>`:foe?h`<em class="ae-tag ae-tag--foe">상대</em>`:'';
    const mast=pc||lk?'':h`<div class="ae-mast"><span class="ae-st" aria-label="${'숙련 별 '+M.n+'개'}">${[0,1,2].map(i=>raw('<i'+(i<M.n?' class="on"':'')+'>★</i>'))}</span><span>${M.w+'승'+(M.next?' · 다음 ★까지 '+(M.next-M.w)+'승':' · 숙련 끝')}</span><i class="ae-mb"><i style="${'width:'+M.pct+'%'}"></i></i></div>`;
    const getIt=lk&&!prac&&canMe?h`<button type="button" class="ae-btn ae-btn--main" data-a="i-get">${ic('gem')}<span>뽑기에서 데려온다</span></button>`:'';
    const acts=pc?'':h`<div class="ae-iact">${getIt||(canMe?h`<button type="button" class="${'ae-btn '+(me?'ae-btn--ghost':'ae-btn--main')}" data-a="i-me"${me?raw(' aria-pressed="true"'):''}>${me?ic('check'):''}<span>${me?'내 캐릭터다':'나로 고르기'}</span></button>`:'')}${canFoe&&!(lk&&safe(()=>freePlay(),false))?h`<button type="button" class="ae-btn ae-btn--ghost" data-a="i-foe"${foe?raw(' aria-pressed="true"'):''}><span>${foe?'상대다':'상대로'}</span></button>`:''}${!lk&&!c.re?h`<button type="button" class="${'ae-btn ae-btn--icon favb'+(fav?' on':'')}" data-fav="${k}" aria-label="${fav?'즐겨찾기에서 빼기':'즐겨찾기에 넣기'}">${fav?'★':'☆'}</button>`:''}</div>${rb?h`<button type="button" class="ae-switch-row" data-a="i-reb" role="switch" aria-checked="${String(rbOn)}"><span><b>재림 켜기</b><small>${String(CH[k+'_r'].name).split(', ')[0]+' · 체력 +50 · 기본 공격 +2'}</small></span><i class="ae-switch" aria-hidden="true"></i></button>`:''}`;
    put(el,h`<div class="ae-isum" style="${'--g:'+col+';--c:'+String(c.col||'')}"><span class="ae-av">${ic(c.mon?'skull':CLSI[c.cls]||'person')}</span><div><p>${st}<em class="ae-tag ae-g">${c.grade}</em><em class="ae-tag">${c.cls}</em>${c.re?h`<em class="ae-tag">재림</em>`:''}</p>${mast}</div></div>
      ${rt?h`<div class="ae-rate">${raw(rt)}</div>`:''}${acts}${grow(k,c)}`); };

  /* 창이 열리거나 다른 캐릭터로 바뀌면 */
  const sync=()=>{ const v=$('info'); document.body.classList.toggle('ae-info-on',!!v&&!v.hidden); if(!v||v.hidden) return;   /* body.ae-info-on: 넓은 화면에서 도감 오른쪽 칸으로 띄울 때 도감이 비켜선다(ui/screens.css) */ build(); const k=keyNow(); if(k!==D.k){ D.k=k; D.t='skill'; showTab(); const w=v.querySelector('.wrap'); if(w) w.scrollTop=0; }
    try{ draw(); }catch(e){ later(e); }
    if(k&&UI.vm.dexSeen){ const was=safe(()=>UI.vm.dexVM().isNew[k],0); UI.vm.dexSeen(k); if(was){ if(UI.dex) UI.dex.draw(); if(UI.shell&&UI.shell.draw) UI.shell.draw(); } } };
  let raf=0; const soon=()=>{ if(raf) return; raf=(window.requestAnimationFrame||setTimeout)(()=>{ raf=0; sync(); }); };
  if(typeof MutationObserver!=='undefined'){ const v=$('info'),t=$('i-title'),s=$('i-sub');
    if(v) new MutationObserver(soon).observe(v,{attributes:true,attributeFilter:['hidden']});
    for(const n of [t,s]) if(n) new MutationObserver(soon).observe(n,{childList:true,characterData:true,subtree:true}); }
  for(const ev of ['pf','qol','sel','room']) UI.on(ev,()=>{ const v=$('info'); if(v&&!v.hidden) soon(); });

  /* ── 누름 ── */
  const closeInfo=()=>{ const b=$('i-close'); if(b) b.click(); };
  const nm=k=>safe(()=>CH[k].name.split(', ')[1],'');
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#info [data-a],#info .ae-itab'):null; if(!t) return;
    if(t.classList.contains('ae-itab')){ D.t=t.dataset.t; showTab(); return; }
    const A=t.dataset.a,k=D.k; if(!k||!CH[k]) return;
    if(A==='i-me'||A==='i-foe'){ const w=A==='i-me'?'me':'foe'; if(safe(()=>sel[w]===k&&!sel[w+'Rnd'],false)){ closeInfo(); return; }
      try{ slot=w; pickCh(k); }catch(x){ later(x); }
      const ok=safe(()=>sel[w]===k,false); try{ if(slot!=='me'&&!(UI.sheet&&$('ae-pickv')&&!$('ae-pickv').hidden)){ slot='me'; drawSel(); } }catch(x){ later(x); }
      if(ok){ if(typeof toast==='function') toast((w==='me'?'내 캐릭터 · ':'상대 · ')+nm(k),1600); closeInfo(); if(UI.sheet&&$('ae-pickv')&&!$('ae-pickv').hidden) UI.sheet.close('ae-pickv'); }
      return; }
    if(A==='i-reb'){ try{ const s0=slot; slot='me'; const b=$('reb'); if(b&&!b.disabled) b.click(); slot=s0; drawSel(); }catch(x){ later(x); } soon(); return; }
    if(A==='i-get'){ closeInfo(); if(UI.sheet&&$('ae-pickv')&&!$('ae-pickv').hidden) UI.sheet.close('ae-pickv'); if(typeof goPage==='function') goPage('bag'); } });
  /* 조건이 모자란 재림 · 완성 단추: 옛 처리기가 「조건이 모자라다」 알림을 낸다. 누른 뒤 다시 그린다 */
  document.addEventListener('click',e=>{ if(e.target&&e.target.closest&&e.target.closest('#info [data-re2],#info [data-dn]')) setTimeout(soon,0); });

  UI.detail={ draw:soon, key:()=>D.k };
  build();
})();
