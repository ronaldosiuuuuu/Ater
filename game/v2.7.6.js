"use strict";
/* ════════════════ 2.7.6 화면 높이 다시 맞추기 ════════════════
   일부 휴대폰(세로로 긴 접는 폰 등)에서 전체 화면으로 바뀐 뒤에도 게임 화면이 예전 높이(주소창 · 상태 줄이 있던 때)에 머물러
   조작 단추 아래가 비고 경기장이 그만큼 덜 보였다(함께 하기 손님 화면에서 알려졌다).
   · 높이를 100dvh(지금 보이는 화면 높이)로도 잡는다.
   · 화면 크기가 바뀌거나 전체 화면이 바뀔 때, 그리고 싸우는 동안 가끔, 게임 화면 높이와 실제 화면 높이를 견줘 어긋나면 실제 높이로 맞추고 경기장을 다시 잰다. */
{ const st=document.createElement('style'); st.textContent='@supports (height:100dvh){html,body{height:100dvh}}'; document.head.appendChild(st); }
function vhFix(){ try{ const app=$('app'),root=document.documentElement; if(!app) return; const vv=window.visualViewport,full=!!document.fullscreenElement;
    let want=Math.max(window.innerHeight||0,vv?Math.round(vv.height*(vv.scale||1)):0);
    /* 전체 화면이면 화면 전체가 보이는 높이다(가로 폭이 화면과 같을 때만 믿는다) */ if(full&&window.screen&&Math.abs(screen.width-window.innerWidth)<=2&&screen.height>want&&screen.height-want<420) want=screen.height;
    const typing=document.activeElement&&/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName),have=app.getBoundingClientRect().height,set=root.style.height;
    if(want>0&&!typing&&Math.abs(have-want)>12&&(full||running)){ root.style.height=want+'px'; document.body.style.height=want+'px'; }
    else if(set&&!full&&!running){ root.style.height=''; document.body.style.height=''; }
    else if(set&&Math.abs(parseFloat(set)-want)>12&&!typing){ root.style.height=want+'px'; document.body.style.height=want+'px'; }
    /* 경기장 그림이 놓인 자리와 크기가 다르면 다시 잰다 */ if(running){ const s=$('stage'),c=$('cv'); if(s&&c&&(Math.abs(c.clientHeight-s.clientHeight)>2||Math.abs(c.clientWidth-s.clientWidth)>2)){ fit(); try{ draw(); }catch(x){} } } }catch(x){} }
{ let t=0; const soon=()=>{ clearTimeout(t); vhFix(); t=setTimeout(()=>{ vhFix(); setTimeout(vhFix,700); },220); };
  addEventListener('resize',soon); addEventListener('orientationchange',soon); document.addEventListener('fullscreenchange',soon); if(window.visualViewport) visualViewport.addEventListener('resize',soon);
  on('begin',()=>{ soon(); setTimeout(vhFix,1500); }); setInterval(()=>{ if(running||document.documentElement.style.height) vhFix(); },1000); }
