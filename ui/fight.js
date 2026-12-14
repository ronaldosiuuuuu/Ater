/* 싸움 HUD(UI.fight): 위 한 줄 체력(나 · 가운데 ≡ · 상대)의 가운데 칸과, 체력 줄에 보일 「화면용 상대」를 맡는다.
   - 셈의 foe(engine.js)는 그대로 두고, 체력 줄에는 자주 바뀌지 않는 상대를 보인다(2대2 이상에서 이름이 깜빡이지 않게).
     보이던 상대가 쓰러지거나 사라지면 바로, 아니면 새 상대가 1.5초 넘게 이어지고 마지막으로 바꾼 지 3.4초가 지났을 때만 바꾼다.
   - 가운데 칸(.ae-hmid)은 ≡ 단추(#menu, 화면에 고정된 단추)가 놓일 자리를 비워 두고 그 아래 판 시간을 쓴다.
   - 한 시계: 떠 있는 칸 엿보기(layoutTop · 데스카운트 · 주시 줄 · 스킬 준비 반짝임 · 지연 시간)는 따로 돌던 시계 다섯 대신 0.25초마다 내는 UI 사건 'hud:tick' 하나를 듣는다(시계는 game/v1.3-1.5.js layoutTop 자리).
   - 멈춤 시트(#pause · #p-* 노드 그대로): 아래에서 올라오는 반투명 시트. 열고 닫힐 때 UI 사건 'pz'(참 · 거짓)를 낸다(걸린 상태 · 보유 단추가 듣는다).
     머리 밑에 판 정보 한 줄, 그만두기는 처음 누르면 무엇을 잃는지 보이고 다시 눌러 확정한다(engine.js가 _arm으로 센다). 손님은 반 높이 「메뉴 · 싸움은 계속된다」.
   - 끝 도장: 판이 끝나는 순간 경기장 가운데에 「승리」 · 「패배」 도장을 0.9초 찍는다(결과 창은 그대로 0.9초 뒤).
   - 모양은 ui/screens.css 「싸움 HUD」 · 「멈춤 시트」 덩어리. 셈 · 난수 · 저장은 건드리지 않는다. */
(()=>{ 'use strict';
  if(!window.UI||UI.fight) return;
  const $=id=>document.getElementById(id);
  const S={shown:null,cand:null,candAt:0,swAt:0};   /* 새 판이면 보이던 상대가 ents에 없으므로 저절로 바뀐다 */
  const alive=o=>!!o&&!o.dead&&(typeof ents==='undefined'||ents.indexOf(o)>=0);

  const foe=calc=>{
    const t=performance.now();
    if(!calc) return S.shown||calc;
    if(!alive(S.shown)||S.shown.team===(typeof me!=='undefined'&&me?me.team:-1)){ S.shown=calc; S.cand=null; S.swAt=t; return calc; }
    if(calc===S.shown){ S.cand=null; return calc; }
    if(S.cand!==calc){ S.cand=calc; S.candAt=t; }
    if(t-S.candAt>=1500&&t-S.swAt>=3400){ S.shown=calc; S.cand=null; S.swAt=t; }
    return S.shown; };

  /* 가운데 칸: #hud 안 상대 줄과 내 줄 사이(모양 차례는 CSS가 나 · 가운데 · 상대로 둔다) */
  const mid=(()=>{ const hud=$('hud'); if(!hud) return null; const d=document.createElement('div'); d.className='ae-hmid'; d.setAttribute('aria-hidden','true');
    const tm=document.createElement('b'); tm.className='tm'; d.appendChild(tm); const me2=$('hb-me'); hud.insertBefore(d,me2&&me2.parentNode===hud?me2:null); return tm; })();
  /* 손님 지연 시간(#ping28, game/v2.8.0.js)은 가운데 칸 바로 밑에 둔다(오른쪽 위에 두면 상대 이름을 덮는다). 칸 밖으로 뜨므로 #hud 높이는 그대로 */
  { const pg=$('ping28'); if(pg&&mid) mid.parentNode.appendChild(pg); }
  let sec=-1;
  const tick=()=>{ if(!mid) return; const n=typeof now==='number'&&isFinite(now)?Math.max(0,Math.floor(now)):0; if(n===sec) return; sec=n; mid.textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0'); };
  if(typeof on==='function') on('draw:screen',tick);
  UI.on('fight',v=>{ if(v){ sec=-1; S.shown=null; tick(); } });

  /* 끝 도장: 판이 끝난 순간(over가 생긴 첫 그림) 한 번. 그만두기 · 무승부(이긴 편 없음)는 찍지 않는다 */
  let endSeen=null;
  const stamp=()=>{ if(typeof over==='undefined'||!over||over===endSeen) return; endSeen=over; const w=over.winner; if(!w||typeof me==='undefined'||!me) return;
    const st=$('stage'); if(!st) return; const old=$('ae-endst'); if(old) old.remove();
    const win=w.team===me.team,d=document.createElement('div'); d.id='ae-endst'; d.className='ae-endst'+(win?' win':' lose'); d.setAttribute('aria-hidden','true');
    d.innerHTML=UI.h`<b>${win?'승리':'패배'}</b>`; st.appendChild(d); setTimeout(()=>d.remove(),1000); };
  if(typeof on==='function') on('draw:screen',stamp);
  UI.on('fight',v=>{ if(v){ endSeen=null; const o=$('ae-endst'); if(o) o.remove(); } });

  /* 멈춤 시트 */
  const pz=$('pause');
  if(pz){ pz.classList.add('ae-sheetv','ae-pz');
    const wrap=pz.querySelector('.wrap'),quit=$('p-quit');
    const info=document.createElement('p'); info.className='ae-pzi'; info.id='ae-pzi';
    const ask=document.createElement('div'); ask.className='ae-pzq'; ask.id='ae-pzq'; ask.hidden=true; ask.setAttribute('role','alert');
    if(wrap){ const hd=wrap.querySelector(':scope>header'); if(hd) hd.after(info); else wrap.prepend(info); if(quit) quit.before(ask); }
    const live=()=>typeof running!=='undefined'&&running;
    const towerOn=()=>typeof TW!=='undefined'&&TW&&TW.on&&!NET.client;
    const modeName=()=>{ try{ if(practice) return '연습'; if(towerOn()) return '등반 '+TW.floor+'층'; if(NET.client&&NET.twFight) return '함께 등반'; if(typeof RAID==='function'&&RAID()) return '레이드'; if(mode===7) return '태그매치'; const n=typeof TN==='function'?TN():1; return n+' 대 '+n; }catch(x){ return ''; } };
    const loss=()=>{ const L=[];
      if(NET.client) L.push('이 판에서 빠진다. 방의 전투는 계속된다');
      else if(towerOn()) L.push('패배로 처리되고 등반이 여기서 끝난다');
      else if(practice) L.push('연습 판을 끝낸다');
      else { L.push('이 판은 승리로 인정되지 않고 끝난다'); if(NET.host) L.push('방의 판도 함께 끝난다'); }
      return L; };
    const guestHead=g=>{ const hd=wrap&&wrap.querySelector(':scope>header'); if(!hd) return; const h1=hd.querySelector('h1'),p=hd.querySelector('p'),sm=hd.querySelector('small');
      if(h1){ if(!h1._t0) h1._t0=h1.textContent; h1.textContent=g?'메뉴':h1._t0; } if(p){ if(p._t0==null) p._t0=p.textContent; p.textContent=g?'전투는 계속된다':p._t0; } if(sm){ if(!sm._t0) sm._t0=sm.textContent; sm.textContent=g?'MENU':sm._t0; } };
    const reset=()=>{ ask.hidden=true; if(quit){ quit._arm=0; quit.textContent='그만두기'; quit.classList.remove('ae-arm'); } };
    const open=()=>{ const g=!!NET.client; pz.classList.toggle('ae-pzg',g); guestHead(g);
      const n=typeof now==='number'&&isFinite(now)?Math.max(0,Math.floor(now)):0,map=typeof MAP!=='undefined'&&MAP&&MAP.name?MAP.name:'';
      info.textContent=[modeName(),map,Math.floor(n/60)+':'+String(n%60).padStart(2,'0')].filter(Boolean).join(' · '); reset(); };
    UI.on('pz:quit',()=>{ ask.replaceChildren(); const h=document.createElement('b'); h.textContent='그만두면'; ask.appendChild(h);
      for(const t of loss()){ const li=document.createElement('span'); li.textContent=t; ask.appendChild(li); }
      const no=document.createElement('button'); no.type='button'; no.className='ghost'; no.textContent='계속하기'; no.onclick=reset; ask.appendChild(no);
      ask.hidden=false; if(quit){ quit.textContent=towerOn()?'그만둔다 · 등반 끝':'그만둔다'; quit.classList.add('ae-arm'); }
      /* 확인 칸과 다시 누를 버튼이 시트 아래로 밀려 보이지 않던 것: 시트 안에서만 보이는 자리까지 굴린다 */
      const sc=wrap&&quit; if(sc){ const r=quit.getBoundingClientRect(),q=wrap.getBoundingClientRect(); if(r.bottom>q.bottom) wrap.scrollTop+=r.bottom-q.bottom+8; } });
    let was=!pz.hidden;
    UI.on('reg',e=>{ if(!e.open.includes('pause')&&!e.shut.includes('pause')) return; const v=!pz.hidden&&live(); if(v===was) return; was=v; if(v) open(); else reset(); UI.emit('pz',v); }); }   /* 멈춤 창이 열리고 닫힐 때(창 등록부 사건) */

  UI.fight={foe};
})();
