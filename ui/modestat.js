/* 모드 통계(UI.modestat): 어떤 모드를 몇 번 · 얼마 동안 했는지를 익명 통계(game/v1.8.14.js의 statSend)로 보낸다.
   보내는 것은 {t:'mode', m:모드, e:'s'}(시작)와 {t:'mode', m:모드, e:'e', s:한 시간(초 · 정수)}(끝) 둘뿐이다. 이름 · 캐릭터 · 결과는 보내지 않는다.
   설정 「익명 통계 보내기」를 끄면 statSend가 보내지 않는다. 손님은 아무것도 보내지 않는다(판 수 hit와 같다).
   모드   duel(혼자 하는 대전) · raid(레이드) · tag(태그매치) · practice(연습) · story(이야기) · daily(오늘의 도전) · mp(방장으로 방에서 한 판)
          tower(등반: 혼자 한 판의 화면이 열려 있는 동안. 층 사이의 전투도 한 번으로 친다) · narak(떨어지는 나락: 한 판 창이 열려 있는 동안) · yuhui(유희: 결투 하나)
   화면 사건(fight · reg · tower · room · yh:over)만 듣는다. 옛 함수를 감싸지 않고 셈 · 저장 · 난수를 건드리지 않는다 */
(()=>{ 'use strict';
  if(!window.UI||UI.modestat) return;
  const $=id=>document.getElementById(id);
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const MAXS=4*3600;   /* 한 번에 적는 시간의 상한(초): 켜 둔 채 잊은 화면이 통계를 흐리지 않게 */
  const live={};       /* 모드 → 시작한 때(ms) */
  const now=()=>safe(()=>performance.now(),0);
  const send=o=>{ try{ if(typeof statSend==='function') statSend(o); }catch(e){} };
  const start=m=>{ if(!m||live[m]!=null) return; live[m]=now(); send({t:'mode',m,e:'s'}); };
  const end=m=>{ if(!m||live[m]==null) return; const s=Math.max(0,Math.min(MAXS,Math.round((now()-live[m])/1000))); delete live[m]; send({t:'mode',m,e:'e',s}); };
  const role=()=>safe(()=>UI.vm.roomRole(),'solo');

  /* ── 전투 한 판 ── 시작할 때의 자리로 갈래를 정한다. 손님 · 첫 판 안내 · 혼자 하는 등반의 층 전투는 세지 않는다(등반은 아래에서 한 판으로 센다) */
  const fightKind=()=>safe(()=>{ const r=role(); if(r==='guest'||NET.client) return ''; if(r==='host') return 'mp';
    if(typeof TUT!=='undefined'&&(TUT.on||TUT.active)) return '';
    if(TW&&TW.on) return '';
    if(SPM) return SPM.kind==='story'?'story':SPM.kind==='daily'?'daily':'';
    if(practice) return 'practice';
    return mode===6?'raid':mode===7?'tag':'duel'; },'');
  let fm='';
  UI.on('fight',v=>{ if(v){ if(fm) end(fm); fm=fightKind(); start(fm); } else if(fm){ end(fm); fm=''; } soon(); });

  /* ── 등반(혼자): 한 판이 살아 있고(TW) 층 전투 중이거나 등반 화면(#tower.ae-tw-on)이 열려 있는 동안 ── */
  const towerOn=()=>safe(()=>role()==='solo'&&!!TW&&(!!TW.on||(()=>{ const t=$('tower'); return !!t&&!t.hidden&&t.classList.contains('ae-tw-on'); })()),false);
  /* ── 나락: 한 판 창(#nkv)이 열려 있는 동안 · 유희: 결투 창(#yh)이 열려 있고 결투가 끝나지 않은 동안 ── */
  const narakOn=()=>safe(()=>{ const v=$('nkv'); return !!v&&!v.hidden; },false);
  const yuhuiOn=()=>safe(()=>{ const v=$('yh'); return !!v&&!v.hidden&&!!YS&&!!YS.v&&!YS.v.over; },false);
  const WATCH=[['tower',towerOn],['narak',narakOn],['yuhui',yuhuiOn]];
  const check=()=>{ for(const [m,on] of WATCH){ if(on()) start(m); else end(m); } };
  /* 사건 뒤 다음 차례에 한 번 본다(등반 화면 표시 ae-tw-on은 그리기가 끝난 뒤에 붙는다) */
  let t=0; const soon=()=>{ if(t) return; t=setTimeout(()=>{ t=0; check(); },0); };
  for(const ev of ['reg','tower','room','yh:over','ready']) UI.on(ev,soon);

  /* 창을 닫거나 다른 곳으로 떠나면 열린 것을 모두 끝으로 적는다 */
  addEventListener('pagehide',()=>{ for(const m of Object.keys(live)) end(m); fm=''; });

  UI.modestat={ live:()=>Object.keys(live) };
})();
