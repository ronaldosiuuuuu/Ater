"use strict";
/* ════════════════ 2.7.6 화면 높이 다시 맞추기 ════════════════
   일부 휴대폰(세로로 긴 접는 폰 등)에서 전체 화면으로 바뀐 뒤에도 게임 화면이 예전 높이(주소창 · 상태 줄이 있던 때)에 머물러
   조작 단추 아래가 비고 경기장이 그만큼 덜 보였다(함께 하기 손님 화면에서 알려졌다).
   · 화면 크기가 바뀌거나 전체 화면이 바뀔 때, 그리고 싸우는 동안 가끔, 게임 화면 높이와 실제 화면 높이를 견줘 어긋나면 실제 높이로 맞추고 경기장을 다시 잰다. */
/* (2.7.7: 100dvh로 잡던 것은 뺐다. 원래대로 100%를 쓰고, 어긋날 때만 아래에서 맞춘다) */
function vhFix(){ try{ const app=$('app'),root=document.documentElement; if(!app) return; const vv=window.visualViewport,full=!!document.fullscreenElement;
    /* 2.7.7: 브라우저가 알려 주는 보이는 높이만 믿는다. 기기 화면 전체 높이(screen.height)는 쓰지 않는다(설치한 앱에서는 카메라 구멍 자리가 빠져 그만큼 길게 잡혀 아래가 잘렸다) */
    const ih=window.innerHeight||0,vh=vv?Math.round(vv.height*(vv.scale||1)):0,typing=!!(document.activeElement&&/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName)),want=ih>0?(!typing&&vh>ih+12?vh:ih):vh;
    /* 2.8.2: 글을 쓰는 동안에도 맞춘다. 다만 그때는 자판을 뺀 높이(visualViewport)가 아니라 화면 자체의 높이(innerHeight)만 본다 */
    const have=app.getBoundingClientRect().height,set=root.style.height;
    if(want>0&&Math.abs(have-want)>12&&(full||running)&&window.innerWidth<=540){   /* 휴대폰 세로 폭에서만(게임 화면이 폭 520까지만 쓰는 꼴) */ root.style.height=want+'px'; document.body.style.height=want+'px'; }
    else if(set&&!full&&!running){ root.style.height=''; document.body.style.height=''; }
    else if(set&&want>0&&Math.abs(parseFloat(set)-want)>12){ root.style.height=want+'px'; document.body.style.height=want+'px'; }
    /* 경기장 그림이 놓인 자리와 크기가 다르면 다시 잰다 */ if(running){ const s=$('stage'),c=$('cv'); if(s&&c&&(Math.abs(c.clientHeight-s.clientHeight)>2||Math.abs(c.clientWidth-s.clientWidth)>2)){ fit(); try{ draw(); }catch(x){} } } }catch(x){} }
{ let t=0; const soon=()=>{ clearTimeout(t); vhFix(); t=setTimeout(()=>{ vhFix(); setTimeout(vhFix,700); },220); };
  addEventListener('resize',soon); addEventListener('orientationchange',soon); document.addEventListener('fullscreenchange',soon); if(window.visualViewport) visualViewport.addEventListener('resize',soon);
  on('begin',()=>{ soon(); setTimeout(vhFix,1500); }); /* 싸우는 동안 · 높이를 고쳐 둔 동안 1초마다 다시 본다(4.0: 따로 돌던 1초 시계를 떠 있는 칸 시계 'hud:tick' 네 번에 한 번으로) */
  let n=0; UI.on('hud:tick',()=>{ if(++n<4) return; n=0; if(running||document.documentElement.style.height) vhFix(); }); }
