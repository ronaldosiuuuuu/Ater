/* 홈의 시트 둘(UI.sheet): 판 설정 시트(#ae-setv)와 「누구로 싸울까」 고르기 시트(#ae-pickv).
   두 시트는 새 칸을 만들지 않고 옛 칸을 잠깐 옮겨 담는다. 열 때 옛 노드를 시트 안으로 옮기고, 닫을 때 제자리에 돌린다.
   그래서 옛 누름 처리기 · 다시 그리기(drawSel · drawMaps · drawSum …)와 노드 id는 그대로 돈다. 셈 · 저장 꼴은 건드리지 않는다.
   판 설정 시트: 홈 「판 설정」 줄(#acc-mode · #acc-map · #acc-diff)을 누르면 열린다. 방식 → 인원 → 규칙 · 맵 · 컴퓨터 실력 차례.
                 맨 위 「최근」 칩은 내가 싸운 판 설정 셋(화면 칸 aetherUI의 pre)이고, 누르면 그 단추들을 손으로 누른 것과 같다.
                 방에서 손님이면 판 설정 줄 대신 「방장이 정한 판」 한 줄만 보인다(ui/screens.css · 홈).
   고르기 시트:   홈 나 · 상대 칸을 누르면 열린다. 캐릭터 탭의 고르는 칸(#hint · #roster · 찾기 줄 · #list …)을 옮겨 담는다.
                 고르는 칸(slot)은 열 때 정하고, 닫으면 'me'로 돌린다. 나 · 상대 한 칸을 고르면 저절로 닫힌다(팀원 칸은 그대로 둔다).
   UI.sheet.setup(줄 id)  판 설정 시트를 연다(그 줄로 내려간다) · UI.sheet.pick('me'|'foe')  고르기 시트를 연다
   UI.sheet.close(id)     그 시트를 닫는다(옮긴 노드를 돌린다). 창 표(ui/bridge.js)의 닫는 법이 이것을 부른다 */
(()=>{ 'use strict';
  if(!window.UI||UI.sheet) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const later=e=>setTimeout(()=>{ throw e; },0);
  const S={};

  /* ── 옮겨 담기 ── 시트마다 옮긴 노드와 제자리(부모 · 다음 형제)를 적어 두고, 닫을 때 거꾸로 돌린다 */
  const MOVED={};
  const move=(id,nodes,into)=>{ const L=MOVED[id]||(MOVED[id]=[]); for(const n of nodes){ if(!n||!n.parentNode) continue; L.push([n,n.parentNode,n.nextSibling]); into.appendChild(n); } };
  const restore=id=>{ const L=MOVED[id]||[]; MOVED[id]=[]; for(let i=L.length-1;i>=0;i--){ const [n,p,nx]=L[i]; try{ if(nx&&nx.parentNode===p) p.insertBefore(n,nx); else p.appendChild(n); }catch(e){ later(e); } } };

  const shell=(id,label)=>{ let d=$(id); if(d) return d; d=document.createElement('div'); d.className='overlay ae-sheetv ae-movev'; d.id=id; d.hidden=true;
    d.setAttribute('role','dialog'); d.setAttribute('aria-label',label); document.body.appendChild(d); return d; };
  const isOpen=id=>{ const d=$(id); return !!d&&!d.hidden; };

  /* ━━━━ 판 설정 시트 ━━━━ */
  const ACC=[['acc-mode','방식'],['acc-map','맵'],['acc-diff','컴퓨터 실력']];
  const practiceOn=()=>safe(()=>!!practice,false);
  const CHIPM=[1,3,4,7];   /* 최근 칩에 담는 방식: 단판 · 5판 3선승(킬 선취) · 점령전 · 태그매치(보스 · 연습 · 대돌격은 칸이 많아 담지 않는다) */
  const recentL=()=>safe(()=>UI.store.get('ui').pre,[]).filter(o=>o&&typeof o==='object'&&CHIPM.includes(o.m)&&[1,2,3,5].includes(o.n)&&[0,1,2].includes(o.d)&&typeof o.map==='string'&&typeof o.l==='string');
  const nowSet=()=>safe(()=>({ m:mode, n:teamN, map:OPT.map, d:diff,
    l:[$('acc-mode').querySelector('summary b').textContent,$('acc-map').querySelector('summary b').textContent,'컴퓨터 '+$('acc-diff').querySelector('summary b').textContent].join(' · ') }),null);
  const same=(a,b)=>!!a&&!!b&&a.m===b.m&&a.n===b.n&&a.map===b.map&&a.d===b.d;
  /* 최근 칩 → 그 판 설정의 단추를 차례로 누른다(손으로 누른 것과 같다) */
  const press=sel=>{ const b=document.querySelector(sel); if(!b) return false; b.click(); return true; };
  const applySet=o=>{ if(!o) return; press('#mode [data-m="'+o.m+'"]'); if(o.m!==7) press('#size [data-n="'+o.n+'"]');
    if(o.map==='random'||safe(()=>Object.prototype.hasOwnProperty.call(MAPS,o.map),false)) press('#maps [data-k="'+(window.CSS&&CSS.escape?CSS.escape(o.map):o.map)+'"]');
    press('#diff [data-d="'+o.d+'"]'); };
  const chips=()=>{ const cur=nowSet(),L=recentL().map((o,i)=>[o,i]).filter(([o])=>!same(o,cur)); if(!L.length) return h``;
    return h`<div class="ae-chips" role="group" aria-label="최근 판 설정"><span>최근</span>${L.map(([o,i])=>h`<button type="button" class="ae-chip" data-a="set-pre" data-i="${String(i)}">${o.l}</button>`)}</div>`; };
  const setupHead=()=>{ const el=$('ae-set-h'); if(!el) return; const html=UI.h`<b>판 설정</b><span>${safe(()=>$('sumline').textContent,'')}</span><button type="button" class="tb-ic" data-a="set-x" aria-label="닫기">${ic('x')}</button>`;
    if(el.__h!==String(html)){ el.__h=String(html); el.innerHTML=html; }
    const c=$('ae-set-c'); if(c){ const html=UI.h`${chips()}`; if(c.__h!==String(html)){ c.__h=String(html); c.innerHTML=html; } }
    const df=$('ae-set-acc-diff'); if(df) df.hidden=practiceOn(); };
  S.setup=at=>{ if(UI.vm&&!UI.vm.role().mode) return;   /* 손님은 방장이 정한다 */
    const d=shell('ae-setv','판 설정');
    if(!isOpen('ae-setv')){
      const html=UI.h`<div class="wrap"><div class="ae-sh" id="ae-set-h"></div><div id="ae-set-c"></div>${ACC.map(([id,lb])=>h`<section class="ae-ss" id="${'ae-set-'+id}"><h3>${lb}</h3><div class="ae-ssb"></div></section>`)}<div class="ae-sa"><button type="button" class="ghost" data-a="set-x">이대로 한다</button></div></div>`;
      d.innerHTML=html; d.__h='';
      for(const [id] of ACC){ const a=$(id),box=d.querySelector('#ae-set-'+id+' .ae-ssb'); if(a&&box) move('ae-setv',[a.querySelector(':scope>.accb')],box); }
      d.hidden=false; setupHead(); safe(()=>{ if(typeof drawMaps==='function') drawMaps(); },0); }
    const sec=$('ae-set-'+(at||'acc-mode')); if(sec&&at&&at!=='acc-mode') (window.requestAnimationFrame||setTimeout)(()=>{ try{ sec.scrollIntoView({block:'start'}); }catch(e){} }); };
  const setupClose=()=>{ const d=$('ae-setv'); if(!d) return; restore('ae-setv'); d.hidden=true; d.replaceChildren(); };

  /* 판 설정 줄을 누르면 펼치는 대신 시트를 연다. 옛 코드가 줄을 펼쳐도(함께 레이드 → #acc-mode) 시트로 */
  document.addEventListener('click',e=>{ const s=e.target&&e.target.closest?e.target.closest('#acc-mode>summary,#acc-map>summary,#acc-diff>summary'):null; if(!s) return;
    e.preventDefault(); S.setup(s.parentNode.id); },true);
  for(const [id] of ACC){ const a=$(id); if(a) a.addEventListener('toggle',()=>{ if(!a.open) return; a.open=false; if(UI.vm.role().mode) S.setup(id); }); }

  /* 싸우기를 누를 때 지금 판 설정을 「최근」 맨 앞에 둔다(혼자 · 방장, 연습 · 등반 · 이야기 빼고) */
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#start'):null; if(!t||t.disabled) return;
    if(practiceOn()||!UI.vm.role().mode||safe(()=>TW&&TW.on,false)) return; const o=nowSet(); if(!o||!CHIPM.includes(o.m)) return;
    UI.store.put('ui',u=>{ u.pre=[o].concat((u.pre||[]).filter(x=>!same(x,o))).slice(0,3); }); },true);

  /* ━━━━ 고르기 시트 ━━━━ */
  const SEC=()=>document.querySelector('section[data-page="chars"]');
  let was=null;
  const pickHead=()=>{ const el=$('ae-pick-h'); if(!el) return; const s=safe(()=>slot,'me'),R=UI.vm.role(),raid=safe(()=>RAID(),false),human=safe(()=>$('slot-foe').classList.contains('humanfoe'),false);
    const two=R.foe&&!raid&&!human&&(s==='me'||s==='foe');
    const t=s==='me'?'누구로 싸울까':s==='foe'?'상대 고르기':'팀원 고르기';
    const html=UI.h`<div class="ae-sh"><b>${t}</b><span>${safe(()=>$('hint').textContent,'')}</span><button type="button" class="tb-ic" data-a="pick-x" aria-label="닫기">${ic('x')}</button></div>${two?h`<div class="ae-seg" role="tablist" aria-label="고르는 칸"><button type="button" role="tab" data-a="pk-me" aria-selected="${String(s==='me')}">나</button><button type="button" role="tab" data-a="pk-foe" aria-selected="${String(s==='foe')}">상대</button></div>`:''}`;
    if(el.__h!==String(html)){ el.__h=String(html); el.innerHTML=html; } };
  const setSlot=w=>{ try{ slot=w; const k=sel[w]; if(CH[k]) tab=CH[k].cls; drawSel(); }catch(e){ later(e); } was=safe(()=>sel[w],null); pickHead(); };
  S.pick=w=>{ w=w==='foe'?'foe':'me';
    if(w==='foe'&&safe(()=>RAID(),false)){ if(typeof info==='function') info(OPT.mon); return; }
    const d=shell('ae-pickv','캐릭터 고르기'),sec=SEC(); if(!sec) return;
    if(!isOpen('ae-pickv')){ const html=UI.h`<div class="wrap"><div id="ae-pick-h"></div><div class="ae-pickb" id="ae-pick-b"></div></div>`; d.innerHTML=html;
      move('ae-pickv',[...sec.children],d.querySelector('#ae-pick-b')); d.hidden=false; }
    setSlot(w); const wr=d.querySelector('.wrap'); if(wr) wr.scrollTop=0; };
  const pickClose=()=>{ const d=$('ae-pickv'); if(!d) return; restore('ae-pickv'); d.hidden=true; d.replaceChildren();
    try{ if(slot!=='me'){ slot='me'; drawSel(); } }catch(e){ later(e); } };

  /* 나 · 상대 한 칸을 바꾸면 저절로 닫는다(가지지 않은 캐릭터라 안 바뀌면 그대로). 다른 탭으로 옮기면 닫는다 */
  document.addEventListener('click',e=>{ if(!isOpen('ae-pickv')) return; const t=e.target&&e.target.closest?e.target.closest('#ae-pickv .pick,#ae-pickv #randme,#ae-pickv #rand'):null; if(!t) return;   /* 앞에서 듣는다: 옛 처리기가 목록을 다시 그리면 누른 노드가 시트 밖으로 빠진다 */
    setTimeout(()=>{ const s=safe(()=>slot,'me'); if((s==='me'||s==='foe')&&safe(()=>sel[s],null)!==was) pickClose(); else pickHead(); },0); },true);
  UI.on('page',()=>{ if(isOpen('ae-pickv')) pickClose(); if(isOpen('ae-setv')) setupClose(); });
  UI.on('sel',()=>{ if(isOpen('ae-pickv')) pickHead(); if(isOpen('ae-setv')) setupHead(); });
  UI.on('room',()=>{ if(isOpen('ae-setv')&&!UI.vm.role().mode) setupClose(); if(isOpen('ae-setv')) setupHead(); });

  /* 누름 */
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#ae-setv [data-a],#ae-pickv [data-a]'):null; if(!t||t.disabled) return; const A=t.dataset.a;
    if(A==='set-x'){ setupClose(); return; }
    if(A==='set-pre'){ const o=recentL()[+t.dataset.i]; applySet(o); setupHead(); return; }
    if(A==='pick-x'){ pickClose(); return; }
    if(A==='pk-me'||A==='pk-foe'){ setSlot(A==='pk-me'?'me':'foe'); return; } });
  /* 시트 안 단추를 누르면 머리 요약을 고친다(판 요약 · 최근 칩) */
  document.addEventListener('click',e=>{ if(isOpen('ae-setv')&&e.target&&e.target.closest&&e.target.closest('#ae-setv .ae-ssb')) setTimeout(setupHead,0); });

  S.close=id=>{ if(id==='ae-setv') setupClose(); else if(id==='ae-pickv') pickClose(); };
  S.recent=recentL;
  UI.sheet=S;
  shell('ae-setv','판 설정'); shell('ae-pickv','캐릭터 고르기');
})();
