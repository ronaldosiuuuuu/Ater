/* 새 웹 기능(UI.platform): 되는 브라우저에서만 켜지는 덧붙임. 없는 브라우저에서는 아무 일도 하지 않고 게임은 앞과 같다.
   1. 화면 전환(View Transitions): 아래 탭 · 위 띠 · 작은 머리(←) · 모험 탭의 입구를 눌러 화면을 옮길 때 내용 칸(#pages)이 옆으로 밀리며 바뀐다.
      사람이 누른 그 한 번에만 건다(코드가 부른 goPage는 앞과 같이 바로 옮긴다). 「모션 줄이기」(body.rm) · 전투 중 · 자동 시험에서는 걸지 않는다.
      거는 자리는 game/v2.9.4.js의 goPage.vt 하나다(옛 함수를 감싸지 않는다). 모양은 ui/screens.css 「화면 전환」
   2. 앱 아이콘 배지(Badging): 설치한 앱의 아이콘에 지금 받을 수 있는 임무 보상 수를 띄운다(UI.vm.badgeVM().play · 없으면 지운다)
   3. 앱 바로가기(manifest.json의 shortcuts): 켤 때 주소의 go(boot.js의 BOOTQ.go)가 있으면 그 화면으로 간다
   셈 · 저장 · 난수는 건드리지 않는다 */
(()=>{ 'use strict';
  if(!window.UI||UI.platform) return;
  const $=id=>document.getElementById(id);
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const P={ vt:false, badge:false };

  /* ── 1. 화면 전환 ── */
  const TAB={play:0,adv:1,chars:2,bag:3,net:4}, DEEP={yuhui:'adv',abyss:'adv',rec:'play',opts:'play'};
  const HIT='#nav button[data-p],#topbar [data-p],#ae-subh [data-p],#adv [data-adv="yuhui"],#adv [data-adv="abyss"]';
  if(typeof document.startViewTransition==='function'&&typeof goPage==='function'&&!safe(()=>BOOTQ.auto,false)){
    const root=document.documentElement; let arm=false, n=0;
    /* 사람이 누른 그 한 번 동안만 켠다: 누름이 다 돌면(window까지 올라온 뒤 · 중간에 멈췄으면 다음 차례에) 끈다 */
    addEventListener('click',e=>{ arm=false; if(!e.isTrusted) return; const t=e.target&&e.target.closest?e.target.closest(HIT):null; if(!t||t.disabled) return; arm=true; setTimeout(()=>{ arm=false; },0); },true);
    addEventListener('click',()=>{ arm=false; });
    const off=()=>{ if(--n>0) return; n=0; root.classList.remove('ae-vt'); root.removeAttribute('data-vt'); };
    goPage.vt=(p,run)=>{ if(!arm) return false; arm=false;
      const from=safe(()=>page,''), sel=$('sel');
      if(!from||from===p||!sel||sel.hidden||document.hidden||document.body.classList.contains('rm')||safe(()=>running,false)) return false;
      if(!document.querySelector('section[data-page="'+p+'"]')) return false;
      /* 방향: 쌓는 화면(유희 · 나락 · 내 정보 · 설정)으로 들어가면 앞으로 · 나오면 뒤로, 탭끼리는 놓인 차례대로 */
      const back=DEEP[from]?!DEEP[p]:DEEP[p]?false:(TAB[p]|0)<(TAB[from]|0);
      let done=false; const once=()=>{ if(done) return; done=true; run(); };
      n++; root.classList.add('ae-vt'); root.setAttribute('data-vt',back?'b':'f');
      let tr=null; try{ tr=document.startViewTransition(once); }catch(e){ tr=null; }
      if(!tr||!tr.finished){ off(); once(); return true; }
      tr.finished.then(off,off);
      if(tr.ready) tr.ready.catch(()=>{});
      if(tr.updateCallbackDone) tr.updateCallbackDone.catch(e=>{ setTimeout(()=>{ throw e; },0); });
      return true; };
    P.vt=true;
  }

  /* ── 2. 앱 아이콘 배지 ── */
  if(typeof navigator.setAppBadge==='function'){
    let last=-1, t=0;
    const put=()=>{ t=0; const k=Math.max(0,Math.min(99,safe(()=>+UI.vm.badgeVM().play||0,0))); if(k===last) return; last=k;
      try{ const r=k?navigator.setAppBadge(k):(typeof navigator.clearAppBadge==='function'?navigator.clearAppBadge():navigator.setAppBadge(0)); if(r&&typeof r.catch==='function') r.catch(()=>{}); }catch(e){} };
    const soon=()=>{ if(!t) t=setTimeout(put,0); };
    for(const ev of ['pf','qol','ready']) UI.on(ev,soon);
    UI.on('fight',v=>{ if(!v) soon(); });
    P.badge=true;
  }

  /* ── 3. 앱 바로가기 ── 다 읽힌 뒤 한 번. 초대 링크로 왔거나 방 안이면 가지 않는다 */
  UI.on('ready',()=>{ const g=safe(()=>BOOTQ.go,''); if(!g||safe(()=>BOOTQ.room,'')||safe(()=>UI.vm.roomRole(),'solo')!=='solo'||safe(()=>running,false)) return;
    setTimeout(()=>{ try{ if(typeof goPage==='function'&&safe(()=>page,'')==='play'&&!safe(()=>running,false)) goPage(g); }catch(e){ setTimeout(()=>{ throw e; },0); } },0); });

  UI.platform=P;
})();
