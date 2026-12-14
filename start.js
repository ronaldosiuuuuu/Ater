/* 처음 준비(boot.js의 BOOTQ.warm · warmRun): 다 읽힌 뒤 시작 화면이 「눌러서 시작」을 띄우기 전에 조금씩 나눠 한다(게이지 70~100%).
   캐시를 미리 채울 뿐이다: 그려지는 모양 · 셈 난수(Math.random) · 게임 자료는 바꾸지 않는다. 자동 시험(BOOTQ.auto)에서는 돌리지 않는다
   ① 도트 글꼴 Galmuri11 ② 고른 · 함께 고른 · 최근 · 즐겨찾기 캐릭터의 도트 틀(pxCharF)과 얼굴(pxPortrait) ③ 고른 맵의 도트 바닥(pxFloor: 첫 전투 첫 장면이 가장 무겁던 곳) */
try{ (function(){ const wmAdd=BOOTQ.warm,wmKs=[],wmPx=()=>typeof pxOn==='function'&&pxOn();
  const wmPut=k=>{ if(typeof k!=='string'||!CH[k]) return; for(const q of [k,baseKey(k)]) if(wmKs.indexOf(q)<0) wmKs.push(q); };
  if(document.fonts&&document.fonts.load) wmAdd(()=>Promise.all(['400 12px "Galmuri11"','700 12px "Galmuri11"'].map(f=>document.fonts.load(f).catch(()=>0))),4);
  try{ wmPut(sel.me); wmPut(sel.foe); (sel.al||[]).forEach(wmPut); (sel.fo||[]).forEach(wmPut); recent.forEach(wmPut); if(typeof QOL!=='undefined'&&QOL.fav) QOL.fav.slice(0,12).forEach(wmPut); }catch(x){}
  wmKs.slice(0,32).forEach(k=>wmAdd(()=>{ const X=typeof PXC!=='undefined'?PXC[k]:null; if(X&&X.f&&wmPx()) for(const fr in X.f){ pxCharF(X,k,fr,false); pxCharF(X,k,fr,true); } if(typeof pxPortrait==='function') pxPortrait(k); },1));
  /* 바닥은 판이 시작될 때의 맵 · 크기(engine.js mapSet: 가로 화면이면 눕힌다)로 잠깐 맞춰 한 번 칠해 두고 곧바로 되돌린다. 무작위 맵이거나 판 중이면 하지 않는다 */
  wmAdd(()=>{ const M=MAPS[OPT.map]; if(!M||running||!wmPx()||typeof pxFloor!=='function') return; if(!PXS) PXS=pxInit(); const m0=MAP,w0=W,h0=H,ls=arenaLand();
    try{ MAP=M; W=ls?M.h:M.w; H=ls?M.w:M.h; pxFloor(); } finally { MAP=m0; W=w0; H=h0; } },4); })(); }catch(x){}
/* 홈 화면 앱(PWA): https(또는 localhost)로 열었을 때만 서비스 워커를 건다. 파일을 그냥 연 경우에는 아무 일도 하지 않는다. */
try{ if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)) addEventListener('load',()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); });
{ let ask=null; const b=document.getElementById('instb');
  const alone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true,web=/^https?:$/.test(location.protocol),ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  b.hidden=alone();
  addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); ask=e; b.hidden=false; });
  b.onclick=async()=>{ if(ask){ ask.prompt(); try{ await ask.userChoice; }catch(x){} ask=null; return; }
    toast(!web?'파일로 바로 연 상태에서는 앱으로 깔 수 없다. 인터넷 주소(https)로 연 뒤 그 주소에서 누른다':ios?'아이폰·아이패드: 사파리 아래의 공유 버튼 → 홈 화면에 추가':'브라우저 메뉴(⋮) → 앱 설치 또는 홈 화면에 추가',6000); };
  addEventListener('appinstalled',()=>{ b.hidden=true; toast('홈 화면에 깔았다.'); });
  /* 새 판이 받아지면: 싸우는 중이 아니면 바로 다시 열고, 싸우는 중이면 끝난 뒤에 알린다 */
  if('serviceWorker' in navigator&&web){ let had=!!navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange',()=>{ if(!had){ had=true; return; } if(!running&&!(typeof NET!=='undefined'&&(NET.host||NET.client))) location.reload(); else toast('새 버전을 받았다 · '+(running?'이 경기가 끝나고':'방을 나간 뒤')+' 다시 열면 바뀐다',5000); });
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden) navigator.serviceWorker.getRegistration().then(r=>{ if(r) r.update(); }).catch(()=>{}); }); } }
/* 다 읽혔다: 부팅 막(ui/legacy.css)을 걷고, 기다리던 쪽(제목 · 들어올 때 흐름)에 UI 사건 'ready'로 알린다. 위에서 오류가 나도(쿠키를 막아 서비스 워커를 읽지 못하는 브라우저 등) 꼭 한다 */
}finally{ document.body.classList.add('ready'); if(window.UI) UI.emit('ready'); if(!BOOTQ.auto) BOOTQ.warmRun(); }
