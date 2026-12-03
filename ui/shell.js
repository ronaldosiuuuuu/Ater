/* 셸(UI): 메뉴의 뼈대. 위 띠 · 아래 탭 다섯 · 쌓는 화면의 작은 머리(←) · 탭 배지 · 탭마다 스크롤 기억 · 방 안 세 갈래 · 방 알약과 임시 방 시트.
   index.html이 ui/vm.js 뒤 · ui/screens/* 앞에서 읽는다. 파일 전체를 즉시 실행 함수로 감싸고 UI.* 말고는 밖에 내지 않는다.
   셈 · 저장 꼴 · 함께 하기 메시지는 건드리지 않는다(옛 함수 goPage · chatSheet · readyToggle · missionScreen을 부르기만 한다).

   아래 탭: 홈(play) · 모험(adv) · 캐릭터(chars) · 뽑기(bag) · 함께(net). 옛 탭 넷(유희 · 나락 · 기록 · 설정)의 단추는 숨긴 채 남긴다([data-p]를 찾는 옛 코드).
   옛 탭이 가는 곳: 유희 · 나락 → 모험 탭 안 · 기록 → 위 띠의 Lv 고리 · 설정 → 위 띠의 톱니. 그 쪽을 열면 위에 「← 모험」 같은 작은 머리가 붙는다.
   배치(창 크기로 정한다, ui/screens.css): 좁음 = 위 띠 + 아래 탭 · 낮은 가로 = 왼쪽 레일 + 오른쪽 행동 칸 · 중간 = 레일 + 두 단 · 넓음 = 옆줄 + 두세 단.
   UI.shell.draw()     위 띠 · 배지 · 방 자리를 다음 틀에 다시 그린다
   UI.shell.room(열기) 임시 방 시트를 연다(false면 닫는다)
   UI.shell.back()     쌓는 화면이면 그 탭으로 돌아가고 true(뒤로 · Esc 한 겹이 부른다) · UI.shell.moved()  「무엇이 어디로 갔나」를 띄운다
   키보드(자판 기기): 1~5 탭 · / 찾기 · Enter 싸우기 · 결과에서 R 다시 */
(()=>{ 'use strict';
  if(!window.UI||UI.shell) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const fmt=n=>{ try{ return Math.round(+n||0).toLocaleString(); }catch(e){ return String(n); } };
  const S={};

  /* 쌓는 화면 → 그 화면이 속한 아래 탭 · 작은 머리 이름 */
  const PARENT={yuhui:['adv','유희'],abyss:['adv','떨어지는 나락'],rec:['play','내 정보'],opts:['play','설정']};
  const TABNAME={play:'홈',adv:'모험',chars:'캐릭터',bag:'뽑기',net:'함께'};
  const NAVICON={play:'home',adv:'adv',chars:'person',bag:'gem',net:'people',yuhui:'cards',abyss:'skull',rec:'trophy',opts:'gear'};
  const cur=()=>{ try{ return typeof page==='string'?page:'play'; }catch(e){ return 'play'; } };

  /* ── 아래 탭 아이콘(홈 · 모험 · 뽑기는 새 그림) ── */
  const navIcons=()=>{ document.querySelectorAll('#nav button[data-p]>i').forEach(i=>{ const n=NAVICON[i.parentNode.dataset.p]; if(!n||!UI.icon||!UI.icon.el) return;
      const u=i.querySelector('use'); if(u&&u.getAttribute('href')==='#ic-'+n) return; i.replaceChildren(UI.icon.el(n)); i.setAttribute('aria-hidden','true'); }); };

  /* ── 위 띠 ── */
  const ring=(lv,f)=>{ const r=19,c=2*Math.PI*r,d=Math.max(0,Math.min(1,f))*c;
    return raw('<svg class="tb-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="'+r+'" class="tb-ring0"/><circle cx="22" cy="22" r="'+r+'" class="tb-ring1" stroke-dasharray="'+d.toFixed(1)+' '+c.toFixed(1)+'"/></svg>'); };
  const roomPill=()=>{ const role=UI.vm.roomRole(); if(role==='solo') return h``;
    let code='',n=0,r=0,m=0,un=0; try{ code=String(NET.code||''); n=NET.players.length; const q=readyN(); r=q[0]; m=q[1]; un=+NET.unread||0; }catch(e){}
    const pill=h`<button type="button" class="ae-pill" data-a="room" data-room-info aria-label="${'방 '+code+' · '+n+'명 · 눌러서 방 보기'}"><b>${role==='host'?raw('<span class="ae-crown">♛</span>'):''}방 ${code}</b><span>${n}명${m?' · 준비 '+r+'/'+m:''}</span></button>`,
      chat=h`<button type="button" class="tb-ic" data-a="chat" aria-label="${'채팅 열기'+(un?' · 안 읽은 '+un:'')}">${ic('chat')}${un?h`<i class="ae-bdg">${Math.min(99,un)}</i>`:''}</button>`;
    return h`${pill}${chat}`; };
  const topbar=()=>{ const el=$('topbar'); if(!el||!UI.vm) return; const v=UI.vm.homeVM(),p=cur(),ms=v.ms.ready;
    const lv=h`<button type="button" class="tb-lv" data-p="rec" aria-label="${'내 정보 · 레벨 '+v.lv}"${p==='rec'?raw(' aria-current="page"'):''}>${ring(v.lv,v.xp/v.need)}<b>${v.lv}</b></button>`,
      me=h`<div class="tb-me"><b>${v.name}</b><small>${v.title||(v.w+v.l?v.w+'승 '+v.l+'패':'첫 판을 기다린다')}</small></div>`,
      rp=roomPill(),
      coin=h`<button type="button" class="tb-cur" data-p="bag" aria-label="${'코인 '+fmt(v.coin)+' · 뽑기로'}">${ic('coin')}<b>${fmt(v.coin)}</b></button>`,
      star=h`<button type="button" class="tb-cur tb-star" data-p="bag" aria-label="${'별무리 '+fmt(v.star)+' · 뽑기로'}">${ic('spark')}<b>${fmt(v.star)}</b></button>`,
      bell=h`<button type="button" class="tb-ic" data-a="bell" aria-label="${'임무'+(UI.vm.role().todo?(ms?' · 받을 보상 '+ms:''):' · 방을 나간 뒤에 본다')}"${UI.vm.role().todo?'':raw(' aria-disabled="true"')}>${ic('bell')}${ms?h`<i class="ae-bdg">${ms}</i>`:''}</button>`,
      gear=h`<button type="button" class="tb-ic" data-p="opts" aria-label="설정"${p==='opts'?raw(' aria-current="page"'):''}>${ic('gear')}</button>`;
    const html=UI.h`${lv}${me}${rp}${coin}${star}${bell}${gear}`;
    if(el.__h!==String(html)){ el.__h=String(html); el.innerHTML=html; } };

  /* ── 탭 배지 · 쌓는 화면의 부모 탭 ── */
  const badges=()=>{ if(!UI.vm) return; const B=UI.vm.badgeVM(),p=cur(),par=PARENT[p]?PARENT[p][0]:p;
    document.querySelectorAll('#nav button[data-p]').forEach(b=>{ const k=b.dataset.p,n=+B[k]||0; let i=b.querySelector(':scope>.ae-bdg');
      if(n&&!i){ i=document.createElement('i'); i.className='ae-bdg'; b.appendChild(i); } if(i){ if(n) i.textContent=n>99?'99+':String(n); else i.remove(); }
      b.classList.toggle('ae-on',k===par); }); };

  /* ── 작은 머리(←): 쌓는 화면 맨 위 ── */
  const subhead=()=>{ const pg=$('pages'); if(!pg) return; let el=$('ae-subh'); const p=cur(),P=PARENT[p];
    if(!el){ el=document.createElement('div'); el.id='ae-subh'; el.className='ae-subh'; pg.insertBefore(el,pg.firstChild); }
    el.hidden=!P; if(!P) return;
    const html=UI.h`<button type="button" class="ae-back" data-p="${P[0]}" aria-label="${TABNAME[P[0]]+'으로 돌아가기'}">${ic('back')}<span>${TABNAME[P[0]]}</span></button><b>${P[1]}</b>`;
    if(el.__h!==String(html)){ el.__h=String(html); el.innerHTML=html; } };

  /* ── 방 안 세 갈래: body에 자리 이름을 단다(모양은 ui/screens.css) ── */
  const role=()=>{ const r=UI.vm?UI.vm.roomRole():'solo',B=document.body; if(!B) return; for(const k of ['solo','host','guest']) B.classList.toggle('ae-'+k,k===r); };

  /* ── 임시 방 시트 ── 사람 · ♛ · 준비 · 채팅 열기(안 읽은 수) · 함께 탭으로. 방을 나가면 저절로 닫힌다 */
  const roomSheet=open=>{ let d=$('ae-roomv'); if(open===false||UI.vm.roomRole()==='solo'){ if(d) d.remove(); return; }
    if(!d){ if(!open) return; d=document.createElement('div'); d.className='overlay ae-sheetv'; d.id='ae-roomv'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','방'); document.body.appendChild(d); }
    let code='',L=[],un=0,mine=null,r=0,m=0,tagOn=false; try{ code=String(NET.code||''); L=NET.players.slice(); un=+NET.unread||0; mine=typeof myP==='function'?myP():null; const q=readyN(); r=q[0]; m=q[1]; tagOn=NET.host?(mode===7&&!practice):NET.hm===7; }catch(e){}
    const nm=k=>{ try{ return typeof pName==='function'?pName(k):''; }catch(e){ return ''; } };
    const sw=p=>!UI.vm||UI.vm.roomRole()!=='host'||p.host?'':h`<button type="button" class="ae-team" data-a="team" data-pid="${String(p.pid||'')}" aria-label="${(p.name||'손님')+' 편 바꾸기'}">${p.team?'우리 편으로':'상대 편으로'} ⇄</button>`;
    const row=p=>h`<li class="${'ae-rp'+(p===mine?' me':'')}"><b>${p.host?raw('<span class="ae-crown">♛</span>'):''}${p.name||'손님'}${p===mine?' · 나':''}</b><span>${nm(p.re&&typeof CH!=='undefined'&&CH[p.key+'_r']?p.key+'_r':p.key)||'고르는 중'}${tagOn&&Array.isArray(p.tag)&&p.tag.length?' + '+p.tag.map(nm).filter(Boolean).join(' + '):''}</span>${p.host?'':h`<em class="${p.ready?'ok':''}">${p.ready?'✔ 준비':'준비 중'}</em>`}${sw(p)}</li>`;
    const guest=UI.vm.roomRole()==='guest',ready=!!(mine&&mine.ready);
    const html=UI.h`<div class="wrap"><div class="ae-sh"><b>방 ${code}</b><span>${L.length}명${m?' · 준비 '+r+'/'+m:''}</span><button type="button" class="tb-ic" data-a="room-x" aria-label="닫기">${ic('x')}</button></div>
      <ul class="ae-rl">${L.map(row)}</ul>
      <div class="ae-sa">
        <button type="button" class="ghost" data-a="chat">${ic('chat')}<span>채팅 열기</span>${un?h`<i class="ae-bdg">${Math.min(99,un)}</i>`:''}</button>
        ${guest?h`<button type="button" class="${ready?'ghost':'go'}" data-a="ready">${ready?'✔ 준비 완료 · 눌러서 풀기':'준비하기'}</button>`:''}
        ${!guest&&L.length<2?h`<button type="button" class="ghost" data-a="invite">${ic('useradd')}<span>초대 링크 보내기</span></button>`:''}
        <button type="button" class="ghost" data-a="pick-me">${ic('person')}<span>내 캐릭터 바꾸기</span></button>
        ${!guest&&L.length>1?h`<div class="ae-qa" role="group" aria-label="방장 빠른 정하기">${[['split','편 고루 나누기'],['same','모두 같은 편'],['raid','함께 레이드'],['tower','함께 등반']].map(([k,t])=>h`<button type="button" class="ghost" data-a="qa" data-qa="${k}">${t}</button>`)}</div>`:''}
        <button type="button" class="ghost" data-a="to-net">${ic('people')}<span>함께 탭으로</span></button>
      </div></div>`;
    if(d.__h!==String(html)){ d.__h=String(html); d.innerHTML=html; } };

  /* ── 다시 그리기(다음 틀에 한 번) ── */
  let raf=0;
  const drawNow=()=>{ raf=0; try{ role(); navIcons(); topbar(); badges(); subhead(); if($('ae-roomv')) roomSheet(true); }catch(e){ setTimeout(()=>{ throw e; },0); } };
  S.draw=()=>{ if(raf) return; raf=(window.requestAnimationFrame||setTimeout)(drawNow); };
  S.room=o=>roomSheet(o!==false);
  for(const ev of ['pf','tower','qol','room','chat','friends','sel','ready']) UI.on(ev,S.draw);

  /* ── 탭마다 스크롤 기억: 옮겨 가면 그 탭에서 보던 자리로. 지금 탭을 다시 누르면 맨 위로 ── */
  const POS={}; let last=cur();
  { const pg=$('pages'); if(pg) pg.addEventListener('scroll',()=>{ POS[cur()]=pg.scrollTop; },{passive:true}); }
  UI.on('page',p=>{ const pg=$('pages'),same=p===last; last=p; if(same) POS[p]=0; const y=POS[p]||0;
    if(pg&&y) (window.requestAnimationFrame||setTimeout)(()=>{ if(cur()===p) pg.scrollTop=y; });
    S.draw(); });

  /* ── 누름 ── */
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#topbar [data-p],#topbar [data-a],#ae-subh [data-p],#ae-roomv [data-a]'):null; if(!t||t.disabled) return;
    const P=t.dataset.p,A=t.dataset.a;
    if(P){ if(typeof goPage==='function') goPage(P); return; }
    if(A==='bell'){ if(t.getAttribute('aria-disabled')==='true'){ if(typeof toast==='function') toast('임무는 방을 나간 뒤에 본다',1800); return; } if(UI.box) UI.box.open(); else if(typeof missionScreen==='function') missionScreen(); return; }
    if(A==='room'){ roomSheet(true); return; }
    if(A==='room-x'){ roomSheet(false); return; }
    if(A==='chat'){ if(typeof chatSheet==='function') chatSheet(true); S.draw(); return; }
    if(A==='ready'){ if(typeof readyToggle==='function') readyToggle(); S.draw(); return; }
    if(A==='invite'){ const b=$('n-share'); if(b) b.click(); return; }
    if(A==='pick-me'){ roomSheet(false); if(typeof goPage==='function'&&cur()!=='play') goPage('play'); if(UI.sheet) UI.sheet.pick('me'); return; }
    if(A==='team'){ const pid=t.dataset.pid; const c=[...document.querySelectorAll('#roomb .rchip')].find(b=>b.dataset.pid===pid); if(c) c.click(); S.draw(); return; }
    if(A==='qa'){ const q=t.dataset.qa; const c=[...document.querySelectorAll('#roomc [data-qa]')].find(b=>b.dataset.qa===q); if(c){ if(q==='raid'||q==='tower') roomSheet(false); c.click(); } S.draw(); return; }
    if(A==='to-net'){ roomSheet(false); if(typeof goPage==='function') goPage('net'); return; } });

  /* ── 뒤로 · Esc: 쌓는 화면(유희 · 나락 · 기록 · 설정)이면 그 화면이 속한 탭으로 한 칸 ── ui/bridge.js의 뒤로 한 겹이 열린 창이 없을 때 부른다 */
  S.back=()=>{ const p=cur(),P=PARENT[p]; if(!P||P[0]===p) return false; try{ if(typeof running!=='undefined'&&running) return false; }catch(e){}
    const sel=$('sel'); if(!sel||sel.hidden) return false; if(typeof goPage==='function') goPage(P[0]); return true; };

  /* ── 키보드 한 곳(자판이 있는 기기: body.kb · body.pc) ── 메뉴에서만, 입력 칸에 초점이 있거나 창 · 시트가 열려 있으면 받지 않는다
     1~5 아래 탭 · / 캐릭터 찾기 · Enter 싸우기(누른 채로 · 1초 안에 다시 누르면 한 번만) · 결과 화면의 R 다시
     싸움 중 자판(engine.js · 태그 Q/E · 물약 F/G)과 제목 화면의 Enter와 겹치지 않는다: 싸움 중(running)과 제목 · 이름 창이 있으면 아무것도 하지 않는다 */
  { const TABS=['play','adv','chars','bag','net']; let lastGo=0;
    const busy=a=>!!a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable);
    addEventListener('keydown',e=>{ const B=document.body; if(!B||!(B.classList.contains('kb')||B.classList.contains('pc'))) return;
      if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing) return;
      try{ if(typeof running!=='undefined'&&running) return; }catch(x){ return; }
      const a=document.activeElement; if(busy(a)) return;
      const top=UI.reg&&UI.reg.top?UI.reg.top():'';
      if(top==='res'){ if(e.code==='KeyR'&&!e.repeat){ const b=$('again'); if(b&&!b.disabled){ e.preventDefault(); b.click(); } } return; }
      if(top||$('title')||$('nickv')) return;
      const sel=$('sel'); if(!sel||sel.hidden) return;
      const d=/^Digit([1-5])$/.exec(e.code);
      if(d&&!e.repeat&&!e.shiftKey){ const p=TABS[+d[1]-1]; if(typeof goPage==='function'){ e.preventDefault(); goPage(p); } return; }
      if(e.key==='/'&&!e.repeat){ e.preventDefault(); if(cur()!=='chars'&&typeof goPage==='function') goPage('chars'); const q=$('q'); if(q) q.focus(); return; }
      if(e.key==='Enter'){ if(a&&a!==B&&a.closest&&a.closest('button,summary,a,[role="button"],[tabindex]')) return;   /* 단추에 초점이 있으면 그 단추가 받는다 */
        const now=Date.now(); if(e.repeat||now-lastGo<1000) { e.preventDefault(); return; }
        const b=$('start'); if(b&&!b.disabled&&b.offsetParent){ lastGo=now; e.preventDefault(); b.click(); } } }); }

  /* ── 「무엇이 어디로 갔나」 한 장: 돌아온 사람에게 한 번(이 기기 aetherUiDev.moved). 초대 링크 · ?bc · 자동 시험에서는 띄우지 않는다 ── */
  const MOVED=[['adv','등반 · 이야기 · 오늘의 도전 · 유희 · 나락','아래 「모험」 탭'],['trophy','내 정보 · 기록','왼쪽 위 레벨 고리'],['gear','설정','오른쪽 위 톱니'],['bell','임무','위 띠의 종 · 홈 「오늘 할 일」'],['person','나 · 상대 고르기','홈 큰 카드를 누른다'],['list','방식 · 맵 · 컴퓨터 실력','홈 「판 설정」 줄 → 시트']];
  const movedSheet=()=>{ if($('ae-movedv')) return; const d=document.createElement('div'); d.className='overlay ae-sheetv'; d.id='ae-movedv'; d.setAttribute('role','dialog'); d.setAttribute('aria-label','무엇이 어디로 갔나');
    const html=UI.h`<div class="wrap"><div class="ae-sh"><b>화면이 새로워졌다</b><span>무엇이 어디로 갔나</span><button type="button" class="tb-ic" data-a="moved-x" aria-label="닫기">${ic('x')}</button></div>
      <ul class="ae-mv">${MOVED.map(([i,a,b])=>h`<li>${ic(i)}<b>${a}</b><span>${b}</span></li>`)}</ul>
      <div class="ae-sa"><button type="button" class="go" data-a="moved-x">알겠다</button></div></div>`;
    d.innerHTML=html; document.body.appendChild(d); };
  const movedClose=()=>{ const d=$('ae-movedv'); if(d) d.remove(); UI.store.put('dev',o=>{ o.moved=Object.assign({},o.moved,{v4:1}); }); };
  S.moved=movedSheet; S.movedClose=movedClose;
  { let tries=0; const want=()=>{ try{ if(BOOTQ.room||BOOTQ.bc||BOOTQ.auto) return false; if(UI.store.get('dev').moved.v4) return false; return typeof PF!=='undefined'&&(PF.w+PF.l)>0; }catch(e){ return false; } };
    const tryShow=()=>{ if(!want()||$('patchv')) return; let busyNow=true;   /* 패치 내역이 뜬 날은 건너뛴다(다음에 켤 때 띄운다: 창이 잇달아 열리지 않게) */ try{ busyNow=!!(UI.reg.top()||$('title')||(typeof running!=='undefined'&&running)); }catch(e){}
      if(busyNow){ if(++tries<120) setTimeout(tryShow,500); return; } movedSheet(); };
    UI.on('title:gone',()=>{ if($('patchv')||$('nickv')||(()=>{ try{ return UI.store.get('dev').pv!==VER; }catch(e){ return true; } })()) return; setTimeout(tryShow,600); }); }   /* 이번에 패치 내역 · 이름 창이 뜨는 날(game/v1.0-1.2.js 들어올 때 흐름)은 건너뛴다 */
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#ae-movedv [data-a="moved-x"]'):null; if(t) movedClose(); });

  UI.shell=S;
  drawNow();
})();
