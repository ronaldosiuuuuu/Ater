/* 화면 다리(UI): 옛 화면 사슬과 새 화면(ui/)을 잇는 맨 바깥 한 겹.
   index.html이 game/ 줄 맨 뒤(game/v3.0.0.js 다음) · story2.js 앞에서 읽는다. 그래서 여기서 쓰는 옛 함수(chatSheet · yhClose · on …)는
   모든 판 덩어리가 다 읽힌 뒤의 것이다. 새 game/ 덩어리 파일은 이 파일보다 앞에 둔다.
   하는 일
   1. 창 표: 창 29종 + 설정에서 여는 넷(#build · #forge · #bench · #welcome)을 창 등록부(UI.reg)에 올린다 — 띠 · 닫는 법 · 뒤로로 닫는지 · 판 시작 때 남기는지
   2. 뒤로 가기 · Esc 맨 바깥 한 겹: 열린 등록 창이 있으면 맨 위 하나만 닫고 끝낸다(밑의 창 · 탭은 그대로). 없으면 쌓는 화면은 그 탭으로(UI.shell.back), 그 밖은 옛 사슬(backStep)이 그대로 돈다
   3. 판이 시작되면(on('begin')) 열린 창을 모두 닫는다. 손님 판 시작(clientStart)은 game/v1.7.1-1.8.3.js에서 UI.closeAll을 부른다
   4. 소리 켜기: 손을 뗄 때 · click · 자판에서 엔진의 audioOn을 다시 불러, 손가락 기기에서도 첫 누름 뒤 소리가 난다
   옛 함수를 감싸지 않는다(ui/ 규칙). 즉시 실행 함수 안에만 두고 밖에는 UI.*만 낸다 */
(()=>{ 'use strict';
  if(!window.UI||typeof UI.reg!=='function') return;   /* ui/base.js가 없으면 아무것도 하지 않는다(옛 사슬 그대로) */
  const $=id=>document.getElementById(id);
  /* 닫기 단추를 누른다: 그 단추에 걸린 정리 · 저장 · 타이머 해제가 그대로 돈다. 단추가 없으면 숨기거나(늘 있는 창) 지운다(열 때 만드는 창) */
  const press=(sel,id,made)=>()=>{ const b=document.querySelector(sel); if(b){ b.click(); return; } const el=$(id); if(!el) return; if(made) el.remove(); else el.hidden=true; };
  const hide=id=>()=>{ const el=$(id); if(el) el.hidden=true; };
  /* 유희 결투가 아직 끝나지 않았다(받기를 기다리는 때 포함) */
  const duel=()=>typeof YS!=='undefined'&&!!YS&&!(YS.v&&YS.v.over);
  /* 끝난 결투 화면을 닫는다: 친구 결투면 나간다고 알린다(옛 뒤로 가기와 같다) */
  const duelEnd=()=>{ try{ if(typeof YS!=='undefined'&&YS&&YS.mode!=='ai'&&typeof yhSend==='function') yhSend({a:'quit',id:YS.id}); }finally{ if(typeof yhClose==='function') yhClose(); else hide('yh')(); } };
  /* 결과 창 뒤로: 「캐릭터 바꾸기」와 같이 닫되 밑의 탭은 그대로 둔다(이야기 · 오늘의 도전이면 그 목록으로 돌아간다).
     uiKeep 표시는 game/v1.3-1.5.js의 「캐릭터 바꾸기는 캐릭터 탭으로」가 본다 */
  const resBack=()=>{ const b=$('back'); if(!b){ hide('res')(); return; } const ev=new MouseEvent('click',{bubbles:true,cancelable:true,view:window}); ev.uiKeep=1; b.dispatchEvent(ev); };

  /* ── 창 표 ──
     [id, 띠, 항목]. 띠는 ui/legacy.css 끝 「층 표」의 이름이다(menu 30 · pause 35 · screen 40 · sheet 50 · dialog 60 · boot 80).
     close = 뒤로 · Esc로 닫는 법(그 창의 닫기 단추) · made = 열 때 만들고 닫을 때 지우는 창
     back:false = 뒤로 · Esc로 닫지 않는다(꼭 거칠 창 · 누르기로만 넘기는 창) · keep = 판이 시작돼도 남긴다(UI.closeAll)
     all = 판이 시작될 때 쓰는 조용한 닫는 법(소리 · 음악 · 탭 바뀜 없이 숨기기만) */
  const T=[
    ['sel',     'menu',   {name:'고르는 화면(메뉴)', base:true}],
    ['title',   'boot',   {name:'제목 화면', made:true, back:false, keep:true}],             /* 다 읽히면 1초 뒤 저절로 · 누르기 · Enter로 넘어간다(game/meta.js) */
    ['nickv',   'dialog', {name:'닉네임 정하기', made:true, back:false, keep:true}],        /* 이름을 정해야 닫힌다(꼭 거칠 창) */
    ['patchv',  'dialog', {name:'패치 내역', made:true, close:press('#pv-ok','patchv',true)}],
    ['pause',   'pause',  {name:'일시정지', close:press('#p-resume','pause'), all:hide('pause')}],   /* 뒤로 = 「계속」 */
    ['res',     'screen', {name:'결과', close:resBack, all:hide('res')}],
    ['info',    'sheet',  {name:'캐릭터 상세', close:press('#i-close','info')}],
    ['tower',   'screen', {name:'등반 · 이야기 · 도전 · 임무 · 뽑기 결과', close:press('#tower #tw-out','tower'), all:hide('tower')}],
    ['twinv',   'sheet',  {name:'보유 권능 및 장비', close:press('#twinv-x','twinv')}],
    ['sywin',   'sheet',  {name:'시너지 · 스킬 설명 · 권능 선택', close:()=>{ if(typeof PLW!=='undefined') PLW=null; press('#sywin-x','sywin')(); }}],   /* 고르던 「버릴 권능」은 없던 일로 */
    ['jwv',     'sheet',  {name:'주시 도감 · 가호 보기', close:press('#jwv [data-jw="close"]','jwv')}],
    ['achv',    'sheet',  {name:'업적', made:true, close:press('#ach-out','achv',true)}],
    ['keysv',   'sheet',  {name:'조작키', made:true, close:press('#kv-out','keysv',true)}],
    ['yh-sheet','sheet',  {name:'유희 덱 편집 · 규칙 · 도감', close:press('#yh-sheet [data-yclose]','yh-sheet')}],
    ['yh',      'sheet',  {name:'유희 결투', keep:duel, close:duelEnd,
                           back:()=>{ if(duel()){ if(typeof toast==='function') toast('결투 중이다 · 나가려면 위의 「그만두기」를 누른다',2200); return; } duelEnd(); }}],   /* 결투 중에는 지킨다. 띠는 시트(50): 친구 결투가 받아들여져 열리면 먼저 열어 둔 시트(캐릭터 상세 · 조작키 · 보유 · 주시 도감) 위에 온다(3.4.1처럼 결투가 위) */
    ['nkv',     'screen', {name:'떨어지는 나락(한 판 · 전투)', made:false, close:()=>{ if(UI.narak) UI.narak.close(); }, back:()=>{ if(UI.narak) UI.narak.back(); }}],   /* ui/screens/narak.js · 닫아도 하던 판은 저장되어 있다 */
    ['mdv',     'screen', {name:'전사의 무덤(한 판)', made:false, close:()=>{ if(UI.tomb) UI.tomb.close(); }, back:()=>{ if(UI.tomb) UI.tomb.back(); }}],   /* ui/screens/mudeom.js · 닫아도 하던 판은 저장되어 있다 */
    ['jyv',     'screen', {name:'잔열(맛보기)', made:false, close:()=>{ if(UI.jy) UI.jy.close(); }, back:()=>{ if(UI.jy) UI.jy.back(); }}],   /* ui/screens/janyeol.js · 전투 중 뒤로 = 일시정지 · 컷신 중 = 건너뛰기 */
    ['chatv',   'sheet',  {name:'채팅', made:true, close:press('#cv-x','chatv',true)}],
    ['ae-roomv','sheet',  {name:'방 시트(사람 · 채팅 · 준비)', made:true, close:press('#ae-roomv [data-a="room-x"]','ae-roomv',true)}],   /* ui/screens/together.js · 방을 나가면 저절로 닫힌다 */
    ['ae-setv', 'sheet',  {name:'판 설정(옛 칸을 옮겨 담는다)', close:()=>{ if(UI.sheet) UI.sheet.close('ae-setv'); }}],    /* ui/screens/sheets.js · 닫으면 옮긴 칸을 제자리로 */
    ['ae-pickv','sheet',  {name:'누구로 싸울까(캐릭터 선택)', close:()=>{ if(UI.sheet) UI.sheet.close('ae-pickv'); }}],
    ['ae-dexv', 'sheet',  {name:'캐릭터 필터 · 무작위', close:()=>{ if(UI.dex) UI.dex.close(); }}],   /* ui/screens/roster.js */
    ['ae-boxv', 'sheet',  {name:'보상함(임무 · 알림 내역)', made:true, close:press('#ae-boxv [data-a="box-x"]','ae-boxv',true)}],   /* ui/screens/box.js */
    ['ae-momentv','dialog',{name:'재림 · 완성 전후 카드', made:true, close:()=>{ if(UI.collect) UI.collect.close(); }}],   /* ui/screens/collect.js */
    ['ae-movedv','dialog',{name:'바뀐 메뉴 위치(한 번)', made:true, close:press('#ae-movedv [data-a="moved-x"]','ae-movedv',true)}],   /* ui/shell.js */
    ['invv',    'banner', {name:'친구 초대 받기(위 띠 카드)', made:true, close:press('#inv-no','invv',true)}],   /* 「나중에」: 놓친 초대로 남긴다(ui/screens/together.js) */
    ['ae-joinv','banner', {name:'초대 링크로 온 방 들어가기(위 띠 카드)', made:true, close:press('#ae-joinv [data-j="no"]','ae-joinv',true)}],
    ['yh-ask',  'dialog', {name:'결투 신청 받기', made:true, close:press('#yh-ask [data-yans="0"]','yh-ask',true)}],   /* 「나중에」: 받지 않는다고 알린다 */
    ['renv',    'dialog', {name:'이름 바꾸기', made:true, close:press('#rn-no','renv',true)}],
    ['resetv',  'dialog', {name:'기록 지우기 확인', made:true, close:press('#reset-no','resetv',true)}],
    ['build',   'screen', {name:'조합 캐릭터 만들기', close:press('#bd-close','build')}],
    ['forge',   'screen', {name:'카드로 만들기', close:press('#f-close','forge')}],
    ['bench',   'screen', {name:'컴퓨터끼리 대전표', close:press('#b-close','bench')}],   /* 돌던 대전표도 멈춘다 */
    ['welcome', 'screen', {name:'조작법 도움말', close:press('#w-close','welcome')}]
  ];
  for(const [id,band,o] of T) UI.reg(id,Object.assign({band,drop:!!o.made},o));
  UI.reg.watch();

  /* ── 뒤로 · Esc 맨 바깥 한 겹 ── ui/base.js가 먼저 잡아 둔 자리(옛 처리기보다 먼저 듣는다)에 넣는다.
     Esc: 입력 칸에 초점이 있어도 그 칸이 열린 창 안이면 맨 위 창을 닫는다. 메뉴의 찾기 칸 · 싸움 채팅 칸처럼 창 밖의 입력 칸이면 옛 처리기에 맡긴다.
     휴대폰 뒤로 가기: 옛 규칙과 같다 — 무엇을 닫았으면 기록을 하나 다시 쌓아(pushState) 다음 뒤로 가기도 받고, 닫을 것이 없으면 옛 사슬로 넘긴다
     (거기서도 없으면 「한 번 더 누르면 닫힌다」). 처리했으면 그 사건을 여기서 멈춰 한 번 누름에 두 겹이 함께 돌지 않게 한다 */
  UI.hooks.esc=ev=>{ if(ev.repeat||ev.isComposing) return;
    const a=document.activeElement;
    if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&!UI.reg.inside(a)) return;
    if(UI.back('esc')||(UI.shell&&UI.shell.back())){ ev.preventDefault(); ev.stopImmediatePropagation(); } };
  UI.hooks.pop=ev=>{ if(!UI.back('back')&&!(UI.shell&&UI.shell.back())) return;
    try{ history.pushState({aether:1},''); }catch(x){}
    ev.stopImmediatePropagation(); };

  /* ── 판이 시작되면 열린 창을 모두 닫는다(결투 중 유희 · 제목 · 이름 창은 남긴다) ── */
  if(typeof on==='function') on('begin',()=>{ UI.closeAll('begin'); });
  /* 싸움이 시작 · 끝나면 UI 사건 'fight'(true · false)를 낸다. 끝은 결과 창(showResult)이 뜰 때도 낸다(game/v1.6-1.7.0.js) */
  if(typeof on==='function'){ on('begin',()=>UI.emit('fight',true)); on('end',()=>UI.emit('fight',false)); }

  /* ── 소리 켜기 ── 휴대폰(특히 아이폰)은 손가락이 닿는 순간(pointerdown)을 사람이 누른 것으로 치지 않아, 그때 만든 소리(AudioContext)가 잠긴 채 남는다.
     그래서 손을 뗄 때(pointerup) · click · 자판을 누를 때마다 엔진의 소리 켜기(audioOn)를 다시 부르고, 소리가 켜지면(running) 이 처리기를 뗀다.
     사람이 한 누름(isTrusted)만 본다. Esc · 누르고 있는 키는 사람이 누른 것으로 치지 않는 브라우저가 있어 넘긴다 */
  { const EV=['pointerup','click','keydown'];
    const ac=()=>{ try{ return typeof AC!=='undefined'?AC:null; }catch(x){ return null; } };
    const off=()=>{ for(const t of EV) removeEventListener(t,wake,true); };
    const done=a=>{ if(a&&a.state==='running') off(); };
    const wake=ev=>{ if(!ev.isTrusted||(ev.type==='keydown'&&(ev.key==='Escape'||ev.repeat))) return;
      if(typeof audioOn!=='function'){ off(); return; }
      try{ audioOn(); }catch(x){}
      const a=ac(); if(!a) return; if(a.state==='running'){ off(); return; }
      try{ const p=a.resume(); if(p&&typeof p.then==='function') p.then(()=>done(a),()=>{}); }catch(x){} };   /* 아이폰의 'interrupted'도 다시 켠다 */
    for(const t of EV) addEventListener(t,wake,true); }

  /* ── 화면 사건에 붙는 소리(r3) ── 알림 · 창 여닫기 효과음, 뽑기 탭 · 함께 탭의 장면 곡. 소리 장치(engine.js)가 없으면 조용히 넘긴다 */
  { const S=(k,a)=>{ try{ if(typeof sfx==='function') sfx(k,a); }catch(x){} };
    const fighting=()=>{ try{ return typeof running!=='undefined'&&running; }catch(x){ return false; } };
    const SKIP=['res','pause','title','yh'];
    UI.on('toast',()=>S('toast'));
    UI.on('reg',e=>{ if(fighting()||!e) return; const o=(e.open||[]).filter(x=>!SKIP.includes(x)),c=(e.shut||[]).filter(x=>!SKIP.includes(x)); if(o.length) S('open'); else if(c.length) S('close'); });
    UI.on('page',p=>{ try{ if(typeof bgmScene!=='function') return; if(p==='bag') bgmScene('gacha'); else if(p==='net') bgmScene('lobby'); else bgmBack(['gacha','lobby']); }catch(x){} }); }
})();
