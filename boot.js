/* 켤 때 주소에서 읽은 것(맨 먼저 잡아 둔다). 함께 하기(net.js)가 읽는 동안 주소 뒤를 지우므로, 그 뒤에 읽히는 파일은 location.search 대신 이것을 본다.
   room: 초대 링크(?room=코드)의 방 코드(영문 · 숫자 4~6자, 대문자로. 없으면 빈 글) · go: 앱 바로가기(manifest.json의 shortcuts)가 여는 화면(adv · abyss · net. 없으면 빈 글 · ui/platform.js가 쓴다) · bc: 같은 기기 탭끼리 하는 시험 함께 하기(?bc) · auto: 자동 시험 브라우저(navigator.webdriver)
   제목 · 패치 내역 · 마지막 탭 · 처음 화면은 auto · bc면 건너뛰고, room이면 함께 탭의 「들어가기」로 바로 간다 */
const BOOTQ=(function(){ var s='',m=null,g=null,auto=false; try{ s=String(location.search||''); }catch(x){} m=/[?&]room=([A-Za-z0-9]{4,6})/.exec(s); g=/[?&]go=(adv|abyss|net)(?:&|$)/.exec(s); try{ auto=!!navigator.webdriver; }catch(x){}
  /* 처음 불러오기 게이지(index.html의 #ae-load · 모양은 ui/load.css): 파일(<script>)이 하나 읽힐 때마다 0~70%, 다 읽힌 뒤의 준비(warmRun)가 70~100%.
     LDN은 index.html의 <script> 수(대강 맞으면 된다 · 실제 수가 더 많으면 그 수를 쓴다). 막대는 뒤로 가지 않는다 */
  var LDN=132,ld={n:0,p:-1,ph:-1,bar:null,tx:null},wq=[],wp=null;
  function ldShow(p,ph){ p=Math.max(ld.p,Math.min(100,Math.round(p))); if(p===ld.p&&ph===ld.ph) return; ld.p=p; ld.ph=ph;
    if(!ld.bar){ ld.bar=document.getElementById('ae-ldbar'); ld.tx=document.getElementById('ae-ldt'); }
    if(ld.bar) ld.bar.value=p; if(ld.tx) ld.tx.textContent=(ph?'준비하는 중':'불러오는 중')+' · '+p+'%'; }
  function ldOne(e){ var t=e.target; if(!t||t.tagName!=='SCRIPT'||ld.ph>0) return; ld.n++; ldShow(70*Math.min(1,ld.n/Math.max(LDN,document.scripts.length)),0); }
  try{ document.addEventListener('load',ldOne,true); document.addEventListener('error',ldOne,true); document.addEventListener('DOMContentLoaded',function(){ if(ld.ph<1) ldShow(70,0); }); }catch(x){}
  /* 준비 일감: warm(일, 무게)로 넣고 warmRun()이 한 번만 돌린다(Promise · 다시 불러도 같은 것). 일은 작게 쪼개 넣는다: 한 번에 8ms를 넘기면 다음 장면으로 미룬다.
     일이 Promise를 돌려주면 기다리는 동안 다음 일을 돌린다. 오류는 넘긴다. 다 해도 못 해도 2.5초면 끝낸다(느린 기기가 멈추지 않게).
     일은 셈 난수(Math.random)와 게임 자료를 건드리지 않는다(그림 캐시 채우기 · 글꼴 받기 같은 것만) */
  function warm(fn,w){ if(typeof fn==='function') wq.push([fn,+w>0?+w:1]); }
  function warmRun(){ if(wp) return wp; wp=new Promise(function(ok){ var i=0,bqDone=0,bqWait=0,bqEnd=false,
      bqTot=function(){ var t=0; for(var j=0;j<wq.length;j++) t+=wq[j][1]; return t||1; },
      bqFin=function(){ if(bqEnd) return; bqEnd=true; ldShow(100,1); ok(); },
      bqOne=function(w){ bqDone+=w; ldShow(70+30*bqDone/bqTot(),1); },
      bqNext=function(){ try{ var sc=window.scheduler;   /* 되는 브라우저는 scheduler.yield로 잇는다: 누름 · 그리기에 먼저 자리를 내주고 곧바로 이어서 한다(장면을 기다리지 않아 준비가 빨리 끝난다) */
          if(sc&&typeof sc.yield==='function'&&!document.hidden){ sc.yield().then(bqStep,bqStep); return; }
          if(typeof requestAnimationFrame==='function'&&!document.hidden) requestAnimationFrame(bqStep); else setTimeout(bqStep,0); }catch(x){ setTimeout(bqStep,0); } },
      bqStep=function(){ if(bqEnd) return; var t0=performance.now();
        while(i<wq.length){ var q=wq[i++],r=null; try{ r=q[0](); }catch(x){ r=null; }
          if(r&&typeof r.then==='function'){ bqWait++; (function(w){ var f=function(){ bqWait--; bqOne(w); if(i>=wq.length&&!bqWait) bqFin(); }; r.then(f,f); })(q[1]); } else bqOne(q[1]);
          if(performance.now()-t0>8){ bqNext(); return; } }
        if(!bqWait) bqFin(); };
    ldShow(70,1); setTimeout(bqFin,2500); bqNext(); }); return wp; }
  return Object.freeze({room:m?m[1].toUpperCase():'',go:g?g[1]:'',bc:/[?&]bc\b/.test(s),auto:auto,warm:warm,warmRun:warmRun}); })();
/* 이름 뒤에 붙는 조사를 받침에 맞게 고른다: josa('에이','이/가') → '가', josa('척후병','으로/로') → '으로' */
function josa(w,p){ var a=p.split('/'),s=String(w==null?'':w).replace(/[^가-힣0-9A-Za-z]+$/,''),ch=s.slice(-1),c=ch.charCodeAt(0),j=0;   /* j: 0 받침 없음 · 8 ㄹ받침 · 그 밖 받침 */
  if(c>=0xAC00&&c<=0xD7A3) j=(c-0xAC00)%28; else if('178'.indexOf(ch)>=0&&ch) j=8; else if('036'.indexOf(ch)>=0&&ch) j=1; else if(/[mnMN]/.test(ch)) j=1; else if(/[lL]/.test(ch)) j=8;
  if(a[0]==='으로') return (j&&j!==8)?a[0]:a[1]; return j?a[0]:a[1]; }
/* 1.8.0 기록 초기화: 브라우저마다 한 번. 진행 기록 · 닉네임은 지우고, 조합 캐릭터 · 화면 · 소리 설정은 남긴다 */
(function(){ try{ if(localStorage.getItem('aetherWipe')!=='1.8.0'){ ['aetherProfile','aetherTower','aetherGuide','aetherName','aetherSeen'].forEach(function(k){ localStorage.removeItem(k); });
  var d=JSON.parse(localStorage.getItem('aether1')||'null'); if(d&&d.sel){ d.sel.me='ei'; d.sel.meR=false; d.sel.foe='vira'; d.sel.al=[null,null,null,null]; d.recent=[]; localStorage.setItem('aether1',JSON.stringify(d)); }
  localStorage.setItem('aetherWipe','1.8.0'); } }catch(x){} })();
/* 다 읽힌 뒤 살피기: 새 판 파일 몇 개를 못 받아 모양(ui/tokens.css · ui/legacy.css)이나 바탕(ui/base.js)이 빠졌으면, 망이 있을 때 한 번만 새 워커를 다시 받게 하고 다시 연다.
   다시 연 뒤에도(또는 망이 없어) 모양이 빠졌으면 쉬운 글과 「다시 열기」를 맨 위에 띄우고, 망이 다시 이어지면 저절로 다시 연다.
   바탕만 빠졌으면 글은 띄우지 않는다(게임은 바탕 없이도 돈다). 초대 링크 · 시험 열기면 저절로 다시 열지 않는다(초대 코드를 잃지 않게) */
(function(){ var href=''; try{ href=String(location.href); }catch(x){}
  addEventListener('load',function(){ var css=true,nt='',bg='',nv=null,d,p,k,go=function(){ try{ if(BOOTQ.room&&href) location.replace(href); else location.reload(); }catch(x){} };
    try{ bg=getComputedStyle(document.body).backgroundColor; css=!!bg&&bg!=='transparent'&&bg!=='rgba(0, 0, 0, 0)'; }catch(x){}
    if(css&&window.UI) return;
    try{ nv=performance.getEntriesByType('navigation')[0]; nt=nv?String(nv.type):''; }catch(x){}
    if(nt==='navigate'&&navigator.onLine!==false&&!BOOTQ.room&&!BOOTQ.bc&&!BOOTQ.auto){
      try{ navigator.serviceWorker.getRegistration().then(function(r){ if(r) r.update(); }).catch(function(){}); }catch(x){}
      setTimeout(function(){ location.reload(); },800); return; }
    if(css) return;
    d=document.createElement('dialog'); d.setAttribute('role','alert');
    p=document.createElement('p'); p.textContent='새 버전 파일을 다 받지 못했다. 인터넷에 이어지면 자동으로 다시 연다.';
    k=document.createElement('button'); k.type='button'; k.textContent='다시 열기'; k.addEventListener('click',go);
    d.appendChild(p); d.appendChild(k); document.body.appendChild(d);
    try{ d.showModal(); }catch(x){ d.setAttribute('open',''); document.body.insertBefore(d,document.body.firstChild); try{ scrollTo(0,0); }catch(y){} }
    addEventListener('online',go); }); })();
/* 초대 링크(?room=코드)로 열었으면 주소에서 room만 곧바로 지운다(다른 값은 남긴다). 엔진이 뒤로 가기 기록을 쌓기 전에 지워야
   뒤로 가기 · 다시 열기로 초대 흐름이 다시 돌지 않는다. 코드는 위의 BOOTQ에 잡아 두었다 */
if(BOOTQ.room) try{ history.replaceState(history.state,'',location.pathname+String(location.search).replace(/([?&])room=[^&]*(&|$)/,function(m,a,b){ return b?a:''; }).replace(/[?&]$/,'')+location.hash); }catch(x){}
