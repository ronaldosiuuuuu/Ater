/* 잔열 화면(UI.jy · 맛보기 판): 모험 탭의 「잔열」 카드 → 창 #jyv 하나에서 제목 → 컷신 → 요르와의 전투 → 끝 컷신 → 맛보기 끝 카드.
   셈은 game/janyeol.js(JY)가 하고, 대사는 game/janyeol-data.js(JY.TXT · JY.CHO), 도트는 ui/data/janyeol-spr.js(UI.jySpr)에서 읽는다. 셋 중 무엇이 없어도 대신 글 · 네모로 돈다.
   그리기: 낮은 해상도의 버퍼(가로 192~320 · 세로 168~216)에 옆에서 본 굴을 그리고, 캔버스 자체를 정수 배로 키워 붙인다(CSS image-rendering:pixelated).
     세로 화면은 그림을 위에 두고 아래 빈자리에 말하는 사람의 얼굴 · 자막 · 선택지를 둔다. 셈은 1초에 60걸음(JY.step은 늘 1/60), 그림은 OPT.cap까지.
     히트스톱 · 느린 화면 · 게임 속도(보조 모드)는 화면의 걸음 모으기(acc)에만 곱한다: 셈은 그대로라 같은 입력이면 같은 판이 된다.
   연출: 대본의 {cut:'look'}(정수 배 확대 · 다음 look까지) · 'beat'(쉼) · 'sfx' · 'music' · 'tint'(기억의 빛깔) 표시를 읽는다. 모르는 표시는 건너뛴다.
   조작: ←→ · A D 이동 · J · Z 공격 · K · X · Space 구르기 · E 말하기 · 1~3 · ↑↓ Enter 말 고르기 · Enter 대사 넘기기 · L 로그 · A 자동(컷신) · Esc 길게 건너뛰기 · P · Esc 일시정지.
   터치: 아래 버튼(◀ ▶ · 말하기 · 구르기 · 공격)은 전투 중에만 · 게임패드: 왼쪽 스틱 · 십자 · A 공격 · B 구르기 · Y 말하기 · Start 일시정지(선택지에서 B는 아무것도 고르지 않는다).
   버튼 표시는 마지막에 쓴 기기(키보드 · 터치 · Xbox · PS · Nintendo)를 따른다.
   저장 칸 aetherJanyeol(본 이야기 · 클리어 · 최고 기록 · 도전 수 · 이어하기 자리 ck · 별 · 설정 o). 혼자서만 한다. 모양은 ui/janyeol.css */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||typeof JY==='undefined'||!JY.newFight||UI.jy) return;
  const $=id=>document.getElementById(id), h=UI.h, ic=n=>UI.icon?UI.icon(n):'';
  const later=e=>setTimeout(()=>{ throw e; },0);
  const auto=()=>typeof BOOTQ!=='undefined'&&!!BOOTQ.auto;
  const snd=(k,a)=>{ try{ if(typeof sfx==='function') sfx(k,a); }catch(e){} };
  const sndP=(k,p)=>{ try{ if(typeof sfxPan==='function') sfxPan(k,0,p); else snd(k); }catch(e){} };
  const music=id=>{ try{ if(typeof bgmPlay==='function'&&!auto()&&OPT.bgf!==0) bgmPlay(id); }catch(e){} };
  const mstop=()=>{ try{ if(typeof bgmStop==='function') bgmStop(); }catch(e){} };
  const duck=(lv,s)=>{ try{ if(typeof bgmDuck==='function'&&!auto()) bgmDuck(lv,s); }catch(e){} };
  const rm=()=>document.body.classList.contains('rm');
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const N=JY.N, FL=N.floor, KEY='aetherJanyeol';
  const Nn=()=>G&&G.n||N;
  const T=k=>JY.txt(k)||[], C=k=>JY.cho(k)||[];
  const mmss=s=>{ s=Math.max(0,Math.round(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };

  /* ── 저장 · 설정(o) ── 읽을 때 꼴을 거른다 */
  const OPTN={sp:['느림','보통','빠름','즉시'],au:['끔','켬'],fs:['작게','보통','크게'],bg:['없음','50%','80%'],vib:['끔','켬'],sh:['끔','켬'],gs:['100%','90%','80%','70%']};
  const OPTL={sp:'글자 속도',au:'자동 넘김',fs:'자막 크기',bg:'자막 배경',vib:'진동',sh:'화면 흔들림',gs:'게임 속도'};
  const ASN={v:['100%','85%','70%'],te:['보통','길게','더 길게'],tk:['보통','길게','더 길게'],de:['보통','약하게','아주 약하게'],ear:['끔','켬'],nd:['끔','켬']};
  const ASL={v:'요르 · 실 화살 속도',te:'예고 길이',tk:'말하기 틈',de:'절망 세기',ear:'귀를 잃어도 예고 보기',nd:'쓰러지지 않음'};
  const CPS=[24,38,70,0], GSV=[1,.9,.8,.7], ASV={v:[1,.85,.7],te:[1,1.25,1.5],tk:[1,1.3,1.6],de:[1,.6,.3]};
  const en=(v,n,d)=>Number.isInteger(v)&&v>=0&&v<n?v:d;
  const optOf=o=>{ o=o&&typeof o==='object'&&!Array.isArray(o)?o:{}; const a=o.as&&typeof o.as==='object'&&!Array.isArray(o.as)?o.as:{}, OP=typeof OPT!=='undefined'?OPT:{};
    return {sp:en(o.sp,4,1),au:en(o.au,2,0),fs:en(o.fs,3,1),bg:en(o.bg,3,1),vib:en(o.vib,2,OP.vib===0?0:1),sh:en(o.sh,2,OP.shake===0?0:1),gs:en(o.gs,4,0),
      as:{v:en(a.v,3,0),te:en(a.te,3,0),tk:en(a.tk,3,0),de:en(a.de,3,0),ear:en(a.ear,2,0),nd:en(a.nd,2,0)}}; };
  const load=()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} const n=(v,mx)=>Number.isFinite(v)&&v>=0?Math.min(mx,Math.floor(v)):0;
    if(!o||typeof o!=='object'||Array.isArray(o)) o={};
    return {v:1,ok:o.ok?1:0,seen:o.seen?1:0,clear:n(o.clear,1e6),best:n(o.best,36e4),tries:n(o.tries,1e7),ck:o.ck==='fight'?'fight':'',stars:o.stars?1:0,o:optOf(o.o)}; };
  let M=load();
  /* 잠금: 아직 만드는 중인 모드라 코드를 넣은 사람만 한다. 원문은 두지 않고 암호값(보상 코드와 같은 codeKey)만 둔다 */
  const LOCKH='de201852300224f8b94353fb', unlocked=()=>!!M.ok;
  const save=()=>{ if(typeof PFLOCK!=='undefined'&&PFLOCK) return; try{ localStorage.setItem(KEY,JSON.stringify(M)); }catch(e){} };
  const tryKey=v=>{ try{ if(typeof codeKey==='function'&&codeKey(v)===LOCKH){ M.ok=1; save(); return true; } }catch(e){} return false; };
  const asOn=()=>{ const a=M.o.as; return !!(a.v||a.te||a.tk||a.de||a.ear||a.nd||M.o.gs); };
  const assist=()=>{ const a=M.o.as; if(!(a.v||a.te||a.tk||a.de||a.ear||a.nd)) return undefined; const o={}; if(a.v) o.speed=ASV.v[a.v]; if(a.te) o.tele=ASV.te[a.te]; if(a.tk) o.talk=ASV.tk[a.tk]; if(a.de) o.desp=ASV.de[a.de]; if(a.ear) o.earVis=true; if(a.nd) o.noDown=true; return o; };

  /* ── 기기마다의 버튼 표시 ── kb · touch · xbox · ps · nin(Nintendo: 오른쪽이 A) */
  const GL={kb:{atk:'J',roll:'K',talk:'E',next:'Enter',ok:'Enter',pause:'Esc',skip:'Esc',log:'L',auto:'A',retry:'R'},
    touch:{atk:'공격',roll:'구르기',talk:'말하기',next:'탭',ok:'탭',pause:'Ⅱ',skip:'건너뛰기',log:'로그',auto:'자동',retry:'다시'},
    xbox:{atk:'A',roll:'B',talk:'Y',next:'A',ok:'A',pause:'≡',skip:'B',log:'Y',auto:'X',retry:'A'},
    ps:{atk:'✕',roll:'○',talk:'△',next:'✕',ok:'✕',pause:'OPTIONS',skip:'○',log:'△',auto:'□',retry:'✕'},
    nin:{atk:'A',roll:'B',talk:'Y',next:'A',ok:'A',pause:'+',skip:'B',log:'Y',auto:'X',retry:'A'}};
  /* 패드의 버튼 번호(표준 배치): 확인 · 뒤로 · 말하기(Y) · 자동(X) */
  const PADI={xbox:{ok:0,bk:1,tk:3,al:2},ps:{ok:0,bk:1,tk:3,al:2},nin:{ok:1,bk:0,tk:2,al:3}};
  let dev='kb';
  const gl=a=>(GL[dev]||GL.kb)[a]||'';
  const gk=a=>h`<kbd class="jy-g" data-a="${a}">${gl(a)}</kbd>`;

  /* ── 도트 그림(UI.jySpr) · 없으면 네모 ── */
  const PH={ulan:[32,40,'#5b4a44'],ibel:[20,28,'#a8744a'],yor:[30,40,'#4f5a44'],mira:[28,42,'#5a4a5a'],dorn:[32,40,'#4a5060'],fei:[22,30,'#5a5446'],boss:[30,44,'#4a4048'],priest:[30,14,'#2a2030'],rift:[16,20,'#2a0a40'],arrow:[14,3,'#cfc8d8'],ember:[2,2,'#ff9a4a'],knot:[5,5,'#ff5a2a'],blade:[6,6,'#ff7a3a'],cave:[32,32,'#1a1420'],mine:[24,16,'#3a2a20'],torch:[6,12,'#ffb04a'],stars:[1,1,'#ffb060']};
  const phOf=n=>PH[n.split('_')[0]]||(n==='cave_back'||n==='cave_floor'?PH.cave:n==='mine_cart'?PH.mine:n==='torch_wall'?PH.torch:[12,12,'#555']);
  const cache={};
  const spr=n=>{ const D=UI.jySpr,S=D&&D.S&&D.S[n]; if(!S||!Array.isArray(S.f)||!S.f.length) return null; const c=cache[n]; if(c&&c.S===S) return c;
    const pal=Object.assign({},D.pal||{},S.pal||{}),fr=[];
    for(const rows of S.f){ if(!Array.isArray(rows)||!rows.length) continue; const w=S.w||rows[0].length,hh=S.h||rows.length,a=document.createElement('canvas'),b=document.createElement('canvas'); a.width=b.width=w; a.height=b.height=hh;
      const x=a.getContext('2d'),y=b.getContext('2d'),im=x.createImageData(w,hh),D2=im.data;
      rows.forEach((r,py)=>{ if(typeof r!=='string') return; let i=0; for(const ch of r){ if(i>=w) break; if(ch!=='.'&&ch!==' '){ const col=pal[ch]; if(col&&col.length>=7){ const o=(py*w+i)*4; D2[o]=parseInt(col.slice(1,3),16); D2[o+1]=parseInt(col.slice(3,5),16); D2[o+2]=parseInt(col.slice(5,7),16); D2[o+3]=col.length>=9?parseInt(col.slice(7,9),16):255; } } i++; } });
      x.putImageData(im,0,0); y.translate(w,0); y.scale(-1,1); y.drawImage(a,0,0); fr.push({n:a,m:b}); }
    if(!fr.length) return null; return cache[n]={S,fr,w:fr[0].n.width,h:fr[0].n.height,ax:S.ax!=null?S.ax:fr[0].n.width>>1,ay:S.ay!=null?S.ay:fr[0].n.height,fps:S.fps||4}; };
  let X=null, now=0;
  const fiOf=(s,fi)=>fi==null?Math.floor(now*s.fps)%s.fr.length:Math.max(0,Math.min(s.fr.length-1,fi|0));
  /* 그림 하나: 발 가운데(x, y) 기준 · face -1이면 거울 · fi 장 번호(없으면 시간으로) */
  const put=(n,x,y,face,fi,al)=>{ const s=spr(n); x=Math.round(x); y=Math.round(y); if(al!=null){ if(al<=0) return s; X.globalAlpha=al; }
    if(s){ const f=s.fr[fiOf(s,fi)]; if(face<0) X.drawImage(f.m,x-(s.w-s.ax),y-s.ay); else X.drawImage(f.n,x-s.ax,y-s.ay); }
    else { const p=phOf(n); X.fillStyle=p[2]; X.fillRect(x-(p[0]>>1),y-p[1],p[0],p[1]); X.fillStyle='rgba(0,0,0,.35)'; X.fillRect(x-(p[0]>>1),y-p[1],p[0],Math.min(2,p[1])); }
    if(al!=null) X.globalAlpha=1; return s; };
  const nfr=n=>{ const s=spr(n); return s?s.fr.length:1; };
  /* 그림에 적힌 자리(tip 검 끝 · wrist 손목 · flame 불 · heart 가슴)를 화면 자리로. 없으면 null */
  const pt=(n,key,fi,x,y,face)=>{ const s=spr(n),A=s&&s.S[key]; if(!Array.isArray(A)||!A.length) return null; const q=Array.isArray(A[0])?A[Math.min(A.length-1,fiOf(s,fi))]:A; return [x+(q[0]-s.ax)*(face<0?-1:1),y+(q[1]-s.ay)]; };
  const has=n=>!!spr(n);

  /* ── 창 ── */
  { const d=document.createElement('div'); d.className='overlay jy'; d.id='jyv'; d.hidden=true; d.setAttribute('role','dialog'); d.setAttribute('aria-label','잔열');
    d.innerHTML=UI.h`<div class="jy-stage" id="jy-stage"><canvas id="jy-cv" aria-hidden="true"></canvas>
      <div class="jy-view" id="jy-view"><i class="jy-lb t"></i><i class="jy-lb b"></i>
        <div class="jy-hud" id="jy-hud" hidden>
          <div class="jy-heat" id="jy-heat" data-s="0"><span class="jy-hl">잔열</span><i class="jy-hb"><u id="jy-hf"></u><i class="jy-lose" id="jy-lose"></i><i class="jy-hp" id="jy-hp"></i><s style="left:${N.heat.st[1]+'%'}"></s><s style="left:${N.heat.st[2]+'%'}"></s><em style="left:${N.heat.cap+'%'}"></em></i><b id="jy-hn"></b></div>
          <div class="jy-burn" id="jy-burn" hidden><span>매듭</span><i><u id="jy-bf"></u></i><b id="jy-bn">0%</b></div>
          <div class="jy-body" id="jy-bodyst"><span data-p="arm">왼팔</span><span data-p="ear">왼쪽 귀</span></div>
          <small class="jy-time" id="jy-time"></small>
          <button type="button" class="jy-pzb" data-jy="pause" aria-label="일시정지">${ic('pause')}</button></div>
        <p class="jy-hint" id="jy-hint" hidden></p>
        <div class="jy-bub" id="jy-bub" hidden><b></b><span></span></div>
        <i class="jy-iedge" id="jy-iedge" hidden></i>
        <p class="jy-think" id="jy-think" hidden></p>
        <p class="jy-thk" id="jy-thk" hidden></p>
        <p class="jy-line" id="jy-line" hidden><b></b><span></span></p>
        <button type="button" class="jy-tp" id="jy-tp" data-jy="talk" hidden><b>말하기</b><kbd class="jy-g" id="jy-tpk">E</kbd></button>
        <div class="jy-chap" id="jy-chap" hidden><small>4장</small><i></i><b>굴</b></div>
        <div class="jy-bt" id="jy-bt" hidden><b>요르</b></div>
        <div class="jy-sub" id="jy-sub" hidden><canvas class="jy-bust" id="jy-bust" width="48" height="48" aria-hidden="true"></canvas><div class="jy-st"><b></b><p></p></div><small id="jy-subk"></small></div>
        <p class="jy-sh" id="jy-sh" hidden></p>
        <div class="jy-cho" id="jy-cho" hidden></div>
        <div class="jy-log" id="jy-log" hidden></div>
        <div class="jy-card" id="jy-card" hidden></div></div></div>
      <div class="jy-cbar" id="jy-cbar" hidden><button type="button" class="ghost" data-jy="log">로그</button><button type="button" class="ghost" data-jy="auto" id="jy-auto" aria-pressed="false">자동</button><button type="button" class="ghost jy-skip" data-jy="skip" id="jy-skip">건너뛰기</button><button type="button" class="ghost" data-jy="menu" aria-label="메뉴">≡</button><button type="button" class="jy-nx" data-jy="adv">다음 ▶</button></div>
      <div class="jy-pad" id="jy-pad"><div class="jy-pl"><button type="button" data-jyb="l" aria-label="왼쪽">◀</button><button type="button" data-jyb="r" aria-label="오른쪽">▶</button></div>
        <div class="jy-pr"><button type="button" data-jyb="talk" class="talk" id="jy-b-talk">말하기</button><button type="button" data-jyb="roll">구르기</button><button type="button" data-jyb="atk" class="atk">공격</button></div></div>`;
    document.body.appendChild(d); }
  const V=()=>$('jyv');

  /* ── 상태 ── */
  let VW=320, VH=180, mode='title', paused=false, G=null, lastG=null, raf=0, last=0, acc=0, ft=0, cv=null, bx=null, lit=null, lx=null, sc=1;
  let camX=40, camT=40, camY=0, camYT=0, FX=[], stars=[], winT=0, downT=0, prev=null, ibX=30, kpos=null, vt={z:1,tx:0,ty:0};
  const cut={};
  const inp={l:0,r:0,atk:0,roll:0,talk:0}, keys={}, pad={b:[],ax:0,ay:0};
  let CS=null, LOG=[], logOpen=false, cardK='', cardStack=[], chosen=[], cf=0;
  let lineQ=[], lineT=0, bubQ=[], bubT=0, thinkT=0, thkT=0, hintK='', chapT=0, btT=0, shT=0, cueT=0;
  let hs=0, slowT=0, slowK=1, shk={a:0,t:1,T:1,dx:1,dy:0}, holdT=0, escHeld=0, btnHeld=0, padHeld=0;
  let downs=0, lastBurn=0, lastHeat=0, said={}, droopV=0, rp=null;
  let vig=null;
  const perf={fps:0,drawMs:0,stepMs:0,steps:0,fr:0,t0:0};
  const putTxt=(el,s,t)=>{ if(!el) return; const b=el.querySelector('b'),p=el.querySelector('span,p'); if(b) b.textContent=s; if(p) p.textContent=t; };
  const who=s=>s==='울란*'?'':s;
  const tier=l=>l.voice==='desp'?'desp':l.st==='narr'?'nar':l.st==='inner'?'in':l.st==='say'?'say':!l.s?'nar':l.s==='울란*'?'in':'say';
  const R=UI.rand?()=>UI.rand():(()=>{ let z=7; return ()=>(z=(z*1103515245+12345)>>>0)/4294967296; })();

  /* ── 크기 ── 정수 배를 먼저 고르고, 그 배수에 맞게 보이는 폭(VW)과 높이(VH)를 늘인다. 정수 배가 안 들어가는 아주 작은 화면만 소수 배 */
  const size=()=>{ const v=V(),st=$('jy-stage'); if(!cv||!st||!v||v.hidden) return; const dpr=Math.min(3,window.devicePixelRatio||1),port=v.clientHeight>v.clientWidth*1.05;
    v.classList.toggle('port',port); if(!port) st.style.height='';
    const W=Math.max(2,Math.round(v.clientWidth*dpr)); let Hd,s,vw,vh;
    if(port){ Hd=Math.floor(v.clientHeight*.5*dpr); s=Math.max(1,Math.floor(W/192)); while(s>1&&168*s>Hd) s--; vw=clamp(Math.floor(W/s),192,320); vh=clamp(Math.floor(Hd/s),168,216); }
    else { Hd=Math.max(2,Math.round(st.clientHeight*dpr)); s=Math.max(1,Math.floor(Math.min(W/320,Hd/168))); vw=clamp(Math.floor(W/s),240,Math.min(360,N.W)); vh=clamp(Math.floor(Hd/s),168,192); }
    let f=s; if(vw*s>W||vh*s>Hd) f=Math.min(W/vw,Hd/vh);
    if(port){ st.style.height=Math.ceil(vh*f)/dpr+'px'; Hd=Math.round(st.clientHeight*dpr); }
    if(vw!==VW||vh!==VH||cv.width!==vw||cv.height!==vh){ VW=vw; VH=vh; cv.width=VW; cv.height=VH; bx=cv.getContext('2d'); bx.imageSmoothingEnabled=false; lit=null; vig=null; }
    sc=f; const gw=VW*f,gh=VH*f,x=Math.round((W-gw)/2)/dpr,y=Math.round((Hd-gh)/2)/dpr;
    for(const el of [cv,$('jy-view')]){ el.style.left=x+'px'; el.style.top=y+'px'; el.style.width=gw/dpr+'px'; el.style.height=gh/dpr+'px'; }
    $('jy-view').style.setProperty('--u',(f/dpr).toFixed(3));
    const r=st.getBoundingClientRect(),vr=v.getBoundingClientRect(); v.style.setProperty('--sb',Math.round(r.top-vr.top+y+gh/dpr)+'px'); };

  /* ── 빛 · 입자 ── 빛 무늬(둥근 번짐)는 한 번만 만들어 두고 늘려 찍는다(장마다 그러데이션을 새로 만들지 않는다) */
  const hsh=(a,b)=>{ let x=Math.imul(a|0,374761393)+Math.imul(b|0,668265263); x=Math.imul(x^x>>>13,1274126177); return ((x^x>>>16)>>>0)/4294967296; };
  const flick=i=>.82+.1*Math.sin(now*11+i*2.3)+.08*Math.sin(now*23.7+i*5.1);
  const part=(x,y,vx,vy,T2,c,k)=>{ if(FX.length>(rm()?60:260)) return; FX.push({x,y,vx,vy,t:0,T:T2,c,k:k||0}); };
  const GLW={};
  const glow=col=>{ if(GLW[col]) return GLW[col]; const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32); r.addColorStop(0,'rgba('+col+',1)'); r.addColorStop(1,'rgba('+col+',0)'); g.fillStyle=r; g.fillRect(0,0,64,64); return GLW[col]=c; };
  const blot=(ctx,col,x,y,r,a)=>{ if(a<=0||r<=0) return; ctx.globalAlpha=Math.min(1,a); ctx.drawImage(glow(col),Math.round(x-r),Math.round(y-r),Math.round(r*2),Math.round(r*2)); ctx.globalAlpha=1; };
  const vigOf=()=>{ if(vig) return vig; vig={}; for(const [k,col] of [['v','50,12,90'],['m','30,18,8']]){ const c=document.createElement('canvas'); c.width=VW; c.height=VH; const g=c.getContext('2d'),r=g.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.3,VW/2,VH/2,Math.max(VW,VH)*.65); r.addColorStop(0,'rgba('+col+',0)'); r.addColorStop(1,'rgba('+col+',1)'); g.fillStyle=r; g.fillRect(0,0,VW,VH); vig[k]=c; } return vig; };

  /* ── 장면 자리(월드 x) ── */
  const P={ibel:30,mira:150,boss:206,dorn:266,fei:334,rift:[206,58],torch:[22,118,232,322,390],cart:52};
  const BP=.86;   /* 뒤 줄(멈춘 단원 · 균열)의 시차 */
  const sx=(x,p)=>x-camX*(p==null?1:p);
  const KNOT={mira:[6,-14],dorn:[2,-30],fei:[0,-20],boss:[0,-26]};
  const ulX=()=>G?G.u.x:(cut.ux||96), yoX=()=>G?G.y.x:N.yor.x0;
  /* 카메라가 볼 자리: [화면 x(카메라 기준), 월드 y] */
  const focus=at=>{ switch(at){ case 'ulan': return [sx(ulX()),FL-28]; case 'ibel': return [sx(ibX),FL-20]; case 'yor': return [sx(yoX()),FL-30]; case 'boss': return [sx(P.boss,BP),FL-28];
      case 'rift': return [sx(P.rift[0],BP),P.rift[1]]; case 'priest': return [sx(P.boss+30,BP),cut.prayer&&cut.pf!=null?FL-12:FL-22]; case 'company': return [sx((P.mira+P.fei)/2,BP),FL-26];
      case 'ceiling': return [VW/2,30]; case 'knot': return kpos?[kpos[0],kpos[1]]:[sx(yoX()),FL-21]; case 'pair': return [sx((ulX()+yoX())/2),FL-24]; default: return [VW/2,FL-30]; } };
  const worldOf=at=>({ulan:[ulX(),1],ibel:[ibX,1],yor:[yoX(),1],boss:[P.boss,BP],rift:[P.rift[0],BP],priest:[P.boss+30,BP],company:[(P.mira+P.fei)/2,BP],pair:[(ulX()+yoX())/2,1]})[at];
  const camTo=at=>{ const w=worldOf(at); if(!w) return; camT=clamp((w[0]-VW/2)/w[1],0,N.W-VW); };

  /* 실: 균열에서 x2,y2까지 늘어진 검은 실(점으로 찍는다) */
  const thread=(x1,y1,x2,y2,amt,seed,col)=>{ const L=Math.hypot(x2-x1,y2-y1),n=Math.max(4,Math.floor(L*amt)),sag=Math.min(18,L*.12),sw=Math.sin(now*1.3+seed)*2;
    for(let i=0;i<=n;i++){ const t=i/Math.max(1,Math.floor(L)),q=t*(1-t)*4; if(t>amt) break; const x=x1+(x2-x1)*t+sw*q,y=y1+(y2-y1)*t+sag*q; X.fillStyle=col||((i+seed*3)%7===0?'#6b3aa0':'#07040b'); X.fillRect(Math.round(x),Math.round(y),1,1); } };

  /* ── 그리기 ── 월드 y는 0~180 기준. 버퍼가 더 높으면 위아래로 굴을 더 그린다 */
  let ceilG=null;
  const drawBack=()=>{ X.fillStyle='#0d0a12'; X.fillRect(-4,-140,VW+8,VH+300);
    const bw=spr('cave_back'),p=.5,ox=-Math.round(camX*p)%32;
    if(bw){ for(let y=-128;y<FL;y+=32) for(let x=ox-32;x<VW+32;x+=32) X.drawImage(bw.fr[0].n,x,y); }
    else { for(let y=-128;y<FL;y+=8) for(let x=ox-32;x<VW+32;x+=8){ const v=hsh(Math.floor((x-ox)/8)+Math.floor(camX*p/8),y/8); X.fillStyle=v<.33?'#15101c':v<.66?'#120e18':'#191320'; X.fillRect(x,y,8,8); } }
    if(!ceilG){ ceilG=X.createLinearGradient(0,-140,0,70); ceilG.addColorStop(0,'rgba(5,3,9,1)'); ceilG.addColorStop(.6,'rgba(5,3,9,.85)'); ceilG.addColorStop(1,'rgba(5,3,9,0)'); }
    X.fillStyle=ceilG; X.fillRect(-4,-140,VW+8,210);
    P.torch.forEach(t=>{ const x=sx(t,.7); if(x<-10||x>VW+10) return; put('torch_wall',x,86,1); });
    put('mine_cart',sx(P.cart,BP),FL-6,-1,0,.8);
    const rx=sx(P.rift[0],BP),ry=P.rift[1];
    { const px=sx(P.boss+30,BP),pf=has('priest_fall');
      if(!cut.prayer) put(pf?'priest_fall':'priest_down',px,FL-6,-1,0,.9); else
      if(pf&&cut.pf==null) put('priest_fall',px,FL-6,-1,0,.9); else if(pf&&now-cut.pf<.14*nfr('priest_fall')) put('priest_fall',px,FL-6,-1,Math.floor((now-cut.pf)/.14),.9); else put('priest_down',px,FL-6,-1,0,.9); }
    const fig=[['mira_still',P.mira,1],['boss_still',P.boss,1],['dorn_still',P.dorn,-1],['fei_still',P.fei,-1]];
    for(const [n,x,f] of fig) put(n,sx(x,BP),FL-6,f,0,.92);
    const ra=.5+.5*Math.sin(now*3); X.fillStyle='rgba(120,40,200,'+(.08+.06*ra).toFixed(3)+')'; X.fillRect(rx-14,ry-14,28,28);
    put('rift',rx,ry,1);
    if(cut.thr>0){ const k={mira:P.mira,boss:P.boss,dorn:P.dorn,fei:P.fei}; let i=0; for(const m in k){ const o=KNOT[m],hp=m==='boss'?pt('boss_still','heart',0,sx(k[m],BP),FL-6,1):null; thread(rx,ry,hp?hp[0]:sx(k[m],BP)+o[0],hp?hp[1]:FL-6+o[1],cut.thr,i++); } }
    /* 뒤 줄을 안개로 한 겹 누른다(앞의 둘과 떨어져 보이게) */
    { const bk=cut.z>1&&/^(priest|boss|company|rift)$/.test(cut.at)&&mode!=='fight'; X.fillStyle=bk?'rgba(13,10,18,.12)':'rgba(13,10,18,.4)'; } X.fillRect(-4,-140,VW+8,FL+140);
    const fl=spr('cave_floor'); if(fl){ const o=-Math.round(camX)%32; for(let y=FL;y<FL+112;y+=fl.h) for(let x=o-32;x<VW+32;x+=32) X.drawImage(fl.fr[0].n,x,y); X.fillStyle='rgba(5,3,9,.45)'; X.fillRect(-4,FL+fl.h,VW+8,112); }
    else { X.fillStyle='#1c1622'; X.fillRect(-4,FL,VW+8,112); X.fillStyle='#2a2230'; X.fillRect(-4,FL,VW+8,1); for(let x=-Math.round(camX)%12;x<VW;x+=12){ X.fillStyle='#16111b'; X.fillRect(x,FL+4+(hsh(x+Math.round(camX),3)*8|0),5,1); } } };
  const cracks=()=>{ if(!G) return; for(const c of G.cracks){ const x=Math.round(sx(c.x)),age=G.t-c.t,a=age<.15?1:.75; X.fillStyle='rgba(4,2,8,'+a+')'; X.fillRect(x-18,FL+3,36,1); X.fillStyle='rgba(214,220,255,'+(a*.8).toFixed(2)+')'; X.fillRect(x-17,FL+2,34,1); if(age<.25&&!rm()){ X.fillStyle='rgba(255,255,255,.8)'; X.fillRect(x-20,FL+1,40,1); } } };
  /* 말하기 거리: 요르가 화살을 챙기는 동안 바닥에 희미한 불씨 점선 */
  const talkMark=()=>{ if(!G||G.done||mode!=='fight'||G.y.st!=='reload'||G.y.said) return; const R2=Nn().talk.range,x0=Math.round(sx(G.y.x-R2)),x1=Math.round(sx(G.y.x+R2)),on=G.talkOk,a=on?.85:.35+(rm()?0:.15*Math.sin(now*6));
    X.fillStyle='rgba(255,'+(on?170:120)+',60,'+a.toFixed(2)+')'; for(let x=x0;x<=x1;x+=4) X.fillRect(x,FL+1,2,1); X.fillRect(x0,FL-1,1,3); X.fillRect(x1,FL-1,1,3); };
  const ulanPose=()=>{ const u=G?G.u:{st:'idle',arm:1},a=u.arm?'':'1',U=Nn().u;
    if(mode==='cho'||(CS&&CS.talk)) return ['ulan_talk',0];
    if(G&&G.win) return [has('ulan_idle'+a)?'ulan_idle'+a:'ulan_idle',null]; if(u.st==='down') return ['ulan_down',0]; if(u.st==='hit') return ['ulan_hit',0];
    if(u.st==='roll') return ['ulan_roll',Math.floor(clamp(1-u.sT/U.roll.t,0,.999)*nfr('ulan_roll'))];
    if(u.st==='atk'){ const A=u.arm?U.atk:U.atk1,n='ulan_atk'+(u.arm?'':'1'); return [n,Math.floor(clamp(1-u.sT/A.t,0,.999)*nfr(n))]; }
    if(u.st==='walk') return [has('ulan_walk'+a)?'ulan_walk'+a:'ulan_walk',null];
    return [has('ulan_idle'+a)?'ulan_idle'+a:'ulan_idle',null]; };
  const tipOf=(n,fi,x,face)=>{ const p=pt(n,'tip',fi,x,FL,face); let tx,ty; if(p){ tx=p[0]; ty=p[1]; } else { const s=spr(n),k=/atk/.test(n)?(fi|0)/Math.max(1,(s?s.fr.length:3)-1):-1; tx=x+(k<0?16:6+16*k)*face; ty=FL+(k<0?-8:-34+30*k); }
    if(((G&&G.u.droop>0)||droopV>0)&&!/atk/.test(n)) ty+=4; return [tx,ty]; };
  const yorPose=()=>{ const y=G?G.y:{st:'idle'}; if(cut.smile) return ['yor_smile',0];
    if(y.st==='draw') return ['yor_draw',Math.floor(clamp(1-y.sT/(y.T||Nn().yor.draw),0,.999)*nfr('yor_draw'))]; if(y.st==='shoot') return ['yor_shoot',null]; return ['yor_idle',null]; };
  const lerp=(a,b,t)=>a==null?b:a+(b-a)*t;

  const drawFore=al=>{ const u=G?G.u:null,y=G?G.y:null,ux=G?lerp(prev&&prev.ux,u.x,al):cut.ux||96,yx=G?lerp(prev&&prev.yx,y.x,al):N.yor.x0;
    if(!cut.big){ const ib=sx(ibX),sh=bubQ.length||bubT>0; if(ib>-12&&ib<VW+12) put(sh&&has('ibel_point')&&mode==='cut'?'ibel_point':sh?'ibel_shout':'ibel_idle',ib,FL,ib<sx(ux)?1:-1); }
    if(!cut.gone&&cut.yor!==0){ const [yn,yf]=yorPose(),yy=FL-(y?y.hop|0:0),face=y?y.face:-1,fx=sx(yx)+(y&&y.fl>0?face*-1:0)-(cut.push|0)*face;
      const fade=cut.fadeY!=null?cut.fadeY:1;
      if(cut.smile&&cut.age>0&&has('yor_smile_old')){ put(yn,fx,yy,face,yf,fade*(1-cut.age)); put('yor_smile_old',fx,yy,face,0,fade*cut.age); }
      else put(yn,fx,yy,face,yf,fade);
      if(cueT>0&&y){ X.fillStyle='#fff6c8'; X.fillRect(Math.round(fx+face*8)-1,yy-30,3,12); }
      const wp=pt(yn,'wrist',yf,fx,yy,face),kx=wp?wp[0]:fx+face*7,ky=wp?wp[1]:yy-21,rx=sx(P.rift[0],BP),ry=P.rift[1]; kpos=[kx,ky];
      if(cut.thr>0&&!cut.snap) thread(rx,ry,kx,ky,cut.thr,9);
      if(G&&G.knot&&!cut.snap){ const pul=.6+.4*Math.sin(now*8),bg=cut.kb>0?2:0; X.fillStyle='rgba(255,110,40,'+(.18*pul).toFixed(3)+')'; X.fillRect(kx-4-bg,ky-4-bg,9+bg*2,9+bg*2); put('knot',kx,ky,1,Math.min(2,Math.floor(G.burn/34))); } }
    if(cut.ulan!==0){ const [un,uf]=ulanPose(),face=u?u.face:1,x=sx(ux),blink=u&&u.inv>0&&u.st!=='hit'&&!rm()&&Math.floor(now*20)%2; put(un,x,FL,face,uf,blink?.45:1);
      const st=G?G.stage:cut.ember?1:0,[tx,ty]=tipOf(un,uf,x,face);
      if(cut.broken&&has('blade_broken')){ put('blade_broken',tx-face*8,ty+2,face,0); if(R()<.2) part(tx-face*2+camX,ty,(R()-.5)*10,-8-R()*8,.4,'#ffd27a',1); }
      if(cut.tipF!=null&&now-cut.tipF<1.1){ const k=now-cut.tipF; put('blade_tip',tx+face*(6+k*10),Math.min(FL-2,ty+k*k*120),face,Math.floor(k*10)%Math.max(1,nfr('blade_tip'))); }
      if(st>0||cut.ember){ put('blade_glow',tx,ty,face,Math.min(2,st)); if(R()<(st>=2?.5:st>=1?.22:.05)*(rm()?.3:1)) part(tx+camX,ty,(R()-.5)*8,-10-R()*16,.8+R()*.8,R()<.5?'#ff9a4a':'#ffd27a'); } } };

  const drawArrows=al=>{ if(!G) return; const y=G.y,bx2=sx(lerp(prev&&prev.yx,y.x,al))+y.face*8,by=FL-N.arrow.h-(y.hop|0);
    for(const a of G.arrows){ const px=prev&&prev.ar?prev.ar.get(a):null,x=sx(lerp(px,a.x,al)),ah=a.h!=null?a.h:N.arrow.h; if(!a.passed){ for(let i=0,L=Math.abs(x-bx2);i<L;i+=2) if((i>>1)%5!==2){ X.fillStyle='#08040c'; X.fillRect(Math.round(Math.min(x,bx2)+i),by+((i>>3)%2),1,1); } }
      put('arrow',x,FL-ah,a.d,0); }
    /* 예고: 시위를 당기는 동안 조준선 · 화면 가장자리 표시(귀가 끊기면 왼쪽의 것이 사라진다 · 보조 모드에서는 남긴다) */
    if(y.st==='draw'){ const k=clamp(1-y.sT/(y.T||Nn().yor.draw),0,1),left=y.x<G.u.x,deaf=!G.u.ear&&left&&!(G.as&&G.as.earVis);
      if(!deaf){ const fl=!rm()&&k>.75&&Math.floor(now*16)%2,a=(.15+.6*k)*(fl?1.4:1),x0=bx2,x1=sx(G.u.x); X.fillStyle='rgba(190,120,255,'+Math.min(.9,a).toFixed(2)+')'; for(let x=Math.min(x0,x1);x<Math.max(x0,x1);x+=3) X.fillRect(Math.round(x),by,2,1);
        X.fillStyle='#ffdf6a'; const ex=Math.round(sx(y.x)),ey=FL-46-(y.hop|0); X.fillRect(ex,ey,1,4); X.fillRect(ex,ey+5,1,1);
        const edge=left?2:VW-4; X.fillStyle='rgba(255,220,110,'+(.4+.5*k).toFixed(2)+')'; for(let i=0;i<5;i++) X.fillRect(edge+(left?i>>1:-(i>>1)),FL-30+i*2-4,2,1); } } };

  const drawFx=dt=>{ for(const f of FX){ f.t+=dt; f.x+=f.vx*dt; f.y+=f.vy*dt; if(f.k===1) f.vy+=60*dt; if(f.k===2){ f.vy*=.985; f.vx+=Math.sin(now*2+f.T*9)*2*dt; }
      const a=Math.max(0,1-f.t/f.T),x=Math.round(f.x-camX),y=Math.round(f.y); X.globalAlpha=f.k===3?Math.min(1,a*1.5):a; X.fillStyle=f.c; X.fillRect(x,y,f.k===3?2:1,1); }
    X.globalAlpha=1; FX=FX.filter(f=>f.t<f.T&&f.y>-140); };

  /* 빛: 어둠 한 겹에 횃불 · 이벨의 횃불 · 검 끝 · 균열 자리를 뚫는다. 어둠 겹은 월드 높이 -120부터 덮는다 */
  const LY0=-120;
  const light=()=>{ const LH=VH+260; if(!lit||lit.width!==VW||lit.height!==LH){ lit=document.createElement('canvas'); lit.width=VW; lit.height=LH; lx=lit.getContext('2d'); }
    const d=(G&&G.u.droop>0?.08:0)+(cut.dark||0)*.5; lx.globalCompositeOperation='source-over'; lx.clearRect(0,0,VW,LH); lx.fillStyle='rgba(4,2,9,'+Math.min(.94,.5+d).toFixed(2)+')'; lx.fillRect(0,0,VW,LH);
    lx.globalCompositeOperation='destination-out'; const o=-LY0, hole=(x,y,r,a)=>blot(lx,'0,0,0',x,y+o,r,a);
    P.torch.forEach((t,i)=>hole(sx(t,.7),70,46*flick(i),.85)); { const f=pt('ibel_idle','flame',0,sx(ibX),FL,1); hole(f?f[0]:sx(ibX)+5,f?f[1]:FL-24,34*flick(7),.8); } hole(sx(P.rift[0],BP),P.rift[1],22,.5);
    if(G||cut.ember){ const st=G?G.stage:1,shrink=cut.alone?.6:1; hole(sx(ulX()),FL-20,(26+st*14)*shrink,.55+st*.15); if(!cut.gone) hole(sx(yoX()),FL-20,22,.35); }
    else hole(sx(cut.ux||96),FL-20,24,.4);
    /* 컷신에서 가까이 잡은 사람은 희미하게 비춘다(어둠 속에서도 얼굴이 보이게) */
    if(cut.z>1&&cut.at&&cut.at!=='ceiling'&&mode!=='fight'){ const f=focus(cut.at); hole(f[0],f[1],cut.z>=3?30:38,.6); }
    X.drawImage(lit,0,LY0);
    X.globalCompositeOperation='lighter'; P.torch.forEach((t,i)=>blot(X,'255,140,50',sx(t,.7),70,30,.16*flick(i)));
    if(G&&G.stage>0) blot(X,'255,90,30',sx(G.u.x),FL-22,40,.1*G.stage);
    X.globalCompositeOperation='source-over'; };
  /* 천장의 불티 별: 어둠 위에 그려 빛나게 한다 */
  const drawStars=()=>{ if(!stars.length) return; X.globalCompositeOperation='lighter'; const big=has('stars_ceiling');
    stars.forEach((s,i)=>{ const a=rm()?.85:.55+.45*Math.sin(now*2+s.p),x=Math.round(sx(s.x,.5));
      if(big&&i%4===0){ put('stars_ceiling',x,s.y,1,Math.floor(now*2+s.p)%3,a); return; }
      X.fillStyle='rgba(255,'+(140+(s.p*40|0)%60)+',70,'+a.toFixed(2)+')'; X.fillRect(x,s.y,1,1); if(a>.8){ X.fillStyle='rgba(255,180,90,.4)'; X.fillRect(x-1,s.y,3,1); X.fillRect(x,s.y-1,1,3); } });
    X.globalCompositeOperation='source-over'; };

  /* 화면 틀: 확대 z(정수) · 옮김 tx, ty(정수) */
  const view=()=>{ const oy0=Math.round((VH-180)*.5),oy=oy0+Math.round(camY),z=cut.big?1:Math.max(1,Math.min(3,cut.z|0||1)); if(z<=1) return {z:1,tx:0,ty:oy};
    const f=focus(cut.at),fx=cut.fxp||.5; let tx=Math.round(VW*fx-f[0]*z),ty=Math.round(VH*.52-f[1]*z);
    tx=clamp(tx,VW-VW*z,0); ty=clamp(ty,VH-(VH-oy0)*z,(oy0+100)*z); return {z,tx,ty}; };
  const draw=(dt,al)=>{ X=bx; if(!X) return; const t0=performance.now(); X.setTransform(1,0,0,1,0,0); X.fillStyle='#050308'; X.fillRect(0,0,VW,VH);
    vt=view(); let ox=0,oy=0; if(shk.t<shk.T){ const r=1-shk.t/shk.T,m=shk.a*r*r*Math.sin(shk.t*60); ox=Math.round(shk.dx*m); oy=Math.round(shk.dy*m); shk.t+=dt; }
    X.setTransform(vt.z,0,0,vt.z,vt.tx+ox,vt.ty+oy);
    if(cut.big){ X.fillStyle='#09060d'; X.fillRect(-4,-140,VW+8,VH+300); blot(X,'255,150,60',VW/2,100,90,.25);
      X.save(); X.translate(Math.round(VW/2),150); X.scale(3,3); put('ibel_idle',0,0,1);
      if(cut.tear!=null&&!rm()){ const k=((now-cut.tear)%1.6)/1.6; X.fillStyle='rgba(200,220,255,.9)'; X.fillRect(2,Math.round(-21+k*9),1,1); } X.restore(); }
    else { drawBack(); cracks(); talkMark(); drawFore(al); drawArrows(al); drawFx(dt); light(); drawStars(); }
    X.setTransform(1,0,0,1,0,0);
    /* 요르의 웃음: 가까이(얼굴 그림이 있으면 그것을 정수 배로) */
    if(cut.smile&&!cut.gone&&cut.z>=3&&cut.at==='yor'&&has('bust_yor')){ const k=Math.max(1,Math.floor(VH*.62/48)),w=48*k,x=Math.round(VW/2-w/2),y=Math.round(VH*.48-w*.55),a=cut.age||0,old=has('bust_yor_old');
      X.fillStyle='rgba(4,2,9,.72)'; X.fillRect(0,0,VW,VH); const b=spr('bust_yor'); X.globalAlpha=old?1-a:1; X.drawImage(b.fr[0].n,x,y,w,w); if(old){ X.globalAlpha=a; X.drawImage(spr('bust_yor_old').fr[0].n,x,y,w,w); } X.globalAlpha=1; }
    if(G&&(G.u.droop>0||thinkT>0)&&!cut.big){ const k=G.u.droop>0?G.u.droop/Nn().desp.droop:thinkT/2.6; X.globalAlpha=Math.min(.75,.75*k); X.drawImage(vigOf().v,0,0); X.globalAlpha=1; }
    if(cut.tint==='memory'){ X.globalCompositeOperation='saturation'; X.fillStyle='rgba(128,128,128,.75)'; X.fillRect(0,0,VW,VH); X.globalCompositeOperation='multiply'; X.fillStyle='rgba(235,190,140,.9)'; X.fillRect(0,0,VW,VH); X.globalCompositeOperation='source-over'; X.globalAlpha=.8; X.drawImage(vigOf().m,0,0); X.globalAlpha=1; }
    if(cut.flash>0){ const mx=rm()?.3:1; X.fillStyle='rgba(255,255,255,'+Math.min(mx,cut.flash).toFixed(2)+')'; X.fillRect(0,0,VW,VH); cut.flash=Math.max(0,cut.flash-dt*(rm()?3:1.6)); }
    if(cut.fade>0){ X.fillStyle='rgba(0,0,0,'+Math.min(1,cut.fade).toFixed(2)+')'; X.fillRect(0,0,VW,VH); }
    if(drawHooks.length&&devOn()){ for(const fn of drawHooks){ try{ X.save(); X.setTransform(vt.z,0,0,vt.z,vt.tx,vt.ty); fn(X,{G,camX,VW,VH,scale:sc,ox:vt.tx,oy:vt.ty,z:vt.z,FL,N:Nn()}); }catch(e){ later(e); } finally{ X.restore(); } } }
    perf.drawMs=perf.drawMs*.9+(performance.now()-t0)*.1; };
  /* 월드 자리 → #jy-view 안 % */
  const pctOf=(x,y)=>[(x*vt.z+vt.tx)/VW*100,(y*vt.z+vt.ty)/VH*100];

  /* ── 말하는 사람의 얼굴(bust_*: 48×48 · 0 보통 · 1 말함. 없으면 서 있는 그림의 머리를 잘라 쓴다) ── */
  const BUST={'울란':'ulan','울란*':'ulan','이벨':'ibel','요르':'yor','단장':'boss','노인':'noin'};
  const BFB={ulan:'ulan_idle',ibel:'ibel_idle',yor:'yor_idle',boss:'boss_still',noin:'priest_fall'};
  const bustTo=(c,bk,talk)=>{ if(!c) return false; const g=c.getContext('2d'); g.imageSmoothingEnabled=false; g.clearRect(0,0,c.width,c.height); if(!bk) return false;
    const nm=bk==='yor'&&cut.age>=.5&&has('bust_yor_old')?'yor_old':bk;
    const b=spr('bust_'+nm); if(b){ const f=b.fr[Math.min(b.fr.length-1,talk?1:0)]; g.drawImage(f.n,0,0,b.w,b.h,0,0,c.width,c.height); return true; }
    const s=BFB[bk]&&spr(BFB[bk]); if(!s) return false; const f=s.fr[0].n,w=Math.min(s.w,24),x0=Math.max(0,Math.round(s.ax-w/2)); g.drawImage(f,x0,0,w,w,0,0,c.width,c.height); return true; };

  /* ── 컷신 ── */
  const BEAT={
    cave:()=>{ Object.assign(cut,{thr:0,prayer:0,dark:.2,big:0,ulan:1,ember:0,ux:70,uxT:70,fade:0,pf:null,tint:'',z:1,at:'',broken:0,tipF:null}); camT=12; },
    prayer:()=>{ cut.prayer=1; cut.dark=.35; snd('jyDesp'); },
    threads:()=>{ cut.thrGo=1; if(cut.pf==null) cut.pf=now-1; snd('dark'); },
    escape:()=>{ kick(2,.25,-1,0); cut.dark=.7; cut.uxT=40; cut.broken=1; cut.tipF=now; snd('jySever'); vib(.5,.3,160); },
    plea:()=>{ cut.big=1; },
    take_sword:()=>{ cut.big=0; cut.tear=null; cut.broken=0; cut.dark=.3; cut.uxT=96; camT=24; snd('item'); },
    ember:()=>{ cut.ember=1; snd('jyHeat'); },
    shatter:()=>{ mstop(); cut.flash=rm()?.3:1.2; cut.snap=1; kick(3,.3,1,0); snd('jyShatter'); vib(.6,.6,700); for(let i=0;i<40;i++) part(G?G.y.x+G.y.face*7:200,FL-21,(R()-.5)*90,(R()-.8)*70,.6+R()*.8,'#ffffff',1); },
    smile:()=>{ cut.smile=1; cut.smileN=0; cut.age=0; cut.ageGo=0; },
    embers:()=>{ cut.burnY=1; cut.ageGo=0; cut.age=1; snd('jyEmber'); },
    chapter:()=>{ chapShow(); },
    _alone:()=>{ cut.alone=1; },
    card:()=>{} };
  const beat=id=>{ const f=BEAT[id]; if(f) try{ f(); }catch(e){ later(e); } };
  /* 대본의 표시 하나(줄이 아닌 것). 쉬어야 하면 초를 돌려준다 */
  const mark=(l,quiet)=>{ const c=l.cut;
    if(c==='look'){ const z=Math.max(1,Math.min(3,(+l.z)|0||1)); cut.at=String(l.at||''); cut.z=z; cut.fxp=0; if(cut.at==='ceiling') camYT=40; else { camYT=0; camTo(cut.at); } if(quiet){ camX=camT; camY=camYT; } return 0; }
    if(c==='beat'||c==='hold') return quiet?0:Math.max(.05,(+l.ms||(+l.t||0)*1000||600)/1000);
    if(c==='sfx'){ if(!quiet&&typeof l.k==='string') snd(l.k); return 0; }
    if(c==='music'){ if(quiet) return 0; if(l.k==='stop') mstop(); else if(l.k==='duck') duck(.3,1.6); else if(typeof l.k==='string') music(l.k); return 0; }
    if(c==='tint'){ cut.tint=l.k==='memory'?'memory':''; return 0; }
    if(quiet&&(c==='shatter'||c==='escape')){ if(c==='shatter'){ cut.snap=1; } else { cut.dark=.7; cut.ux=cut.uxT=40; cut.broken=1; } return 0; }
    beat(c); return 0; };
  /* 전투 중 떠 있던 짧은 대사 · 외침 · 생각을 걷는다 */
  const quiet=()=>{ lineQ=[]; bubQ=[]; lineT=bubT=thinkT=thkT=0; for(const id of ['jy-line','jy-bub','jy-think','jy-thk','jy-iedge','jy-tp']) $(id).hidden=true; };
  /* 컷신을 끝내지 않고 버릴 때(장면 건너뛰기 · 새 전투) 화면을 되돌린다 */
  const csDrop=()=>{ CS=null; holdT=0; escHeld=btnHeld=padHeld=0; skipRing(0); $('jy-sub').hidden=true; $('jy-cbar').hidden=true; $('jy-sh').hidden=true; V().classList.remove('cine','cs','reply'); };
  /* L: 줄 목록 · o.then 끝나면 · o.lb 위아래 띠 · o.talk 울란이 말하는 그림 · o.auto 저절로 넘김(전투 중 대답) · o.noSkip */
  const play=(L,o)=>{ o=o||{}; const list=(L||[]).slice(); CS={L:list,i:-1,t0:now,then:o.then,talk:o.talk,stopAt:o.stopAt,auto:o.auto,noSkip:!!o.noSkip,wait:0,ts:null,doneAt:0,intro:!!o.intro,looks:list.some(l=>l&&l.cut==='look')};
    mode='cut'; if(!o.noSkip) quiet(); const v=V(); v.classList.toggle('cine',o.lb!==false); v.classList.add('cs'); $('jy-cbar').hidden=false; v.classList.toggle('reply',!!o.noSkip); $('jy-hud').hidden=!G||o.lb!==false; $('jy-hint').hidden=true; hintK='-'; relabel(); next(); };
  const tsOf=l=>{ const t=String(l.t||''),cps=CPS[M.o.sp],out=[]; let a=0; const dots=/^[.\s·…]+$/.test(t);
    if(dots){ for(const ch of t){ if(ch!==' ') a+=.45; out.push(a); } return {ts:out,dots}; }
    if(!cps) return {ts:t.split('').map(()=>0),dots}; const d=1/cps;
    for(let i=0;i<t.length;i++){ const ch=t[i],nx=t[i+1]||''; a+=d; out.push(a); if(!nx) break;
      if((ch==='.'&&nx==='.')||ch==='ㅡ'||ch==='—'||ch==='…') a+=nx==='.'?.15:.3; else if(/[.?!]/.test(ch)&&/[\s'"」]/.test(nx)) a+=.18; else if(ch===','&&nx===' ') a+=.08; }
    return {ts:out,dots}; };
  const showLine=l=>{ const el=$('jy-sub'),tr=tier(l); el.hidden=false; el.className='jy-sub '+tr; el.querySelector('b').textContent=l.voice==='desp'?'':who(l.s); el.querySelector('p').textContent='';
    const ok=bustTo($('jy-bust'),l.voice==='desp'?'':BUST[l.s]||'',1); el.classList.toggle('hasb',ok&&tr==='say');
    const r=tsOf(l); CS.ts=r.ts; CS.dots=r.dots; if(r.dots) duck(.05,(r.ts[r.ts.length-1]||1)+.6); else if(l.s&&l.s!=='울란*'&&!CS.auto) snd('page');
    if(l.voice==='desp'){ duck(.35,1.4); snd('jyDesp'); vib(0,.3,80); }
    if(CS.intro){ if(cut.prayer&&cut.pf==null&&/쓰러/.test(l.t||'')) cut.pf=now; if(cut.big&&/눈물/.test(l.t||'')) cut.tear=now; }
    if(cut.smile){ cut.smileN=(cut.smileN|0)+1; if(cut.smileN===2) cut.ageGo=1; }
    if(!CS.looks&&!CS.auto){ const sp=l.s; if(sp==='단장'||sp==='노인') camTo('boss'); else if(sp==='이벨') camTo('ibel'); else if(sp==='울란') camTo('ulan'); }
    LOG.push({s:l.voice==='desp'?'':who(l.s),t:l.t,c:tr}); if(LOG.length>240) LOG.splice(0,LOG.length-240); };
  const next=()=>{ if(!CS) return; CS.wait=0; CS.doneAt=0; for(;;){ CS.i++; const l=CS.L[CS.i]; if(!l) return endCut(); if(l.cut){ if(CS.stopAt&&l.cut===CS.stopAt) return endCut(CS.L.slice(CS.i+1)); const w=mark(l); if(w){ CS.wait=now+w; CS.ts=null; $('jy-sub').hidden=true; return; } continue; } if(!l.t) continue; break; }
    CS.t0=now; showLine(CS.L[CS.i]); };
  const typed=()=>{ if(!CS) return 1; if(CS.wait){ if(now>=CS.wait) next(); return 0; } const l=CS.L[CS.i]; if(!l||!l.t||!CS.ts) return 1;
    const e=(now-CS.t0)*(rm()&&!CS.dots&&CPS[M.o.sp]?4:1),ts=CS.ts; let n=0; while(n<ts.length&&ts[n]<=e) n++; if(n>=ts.length) n=l.t.length; const p=$('jy-sub').querySelector('p'),s=l.t.slice(0,n); if(p.textContent!==s) p.textContent=s;
    const dn=n>=l.t.length; if(dn&&!CS.doneAt){ CS.doneAt=now; const bk=BUST[l.s]; if(bk&&l.voice!=='desp') bustTo($('jy-bust'),bk,0); }
    if(dn){ const w=CS.auto?Math.max(.9,.5+l.t.length*.03):(M.o.au?1.2+l.t.length*.06:-1); if(w>=0&&now-CS.doneAt>w){ next(); return 0; } }
    return dn; };
  const adv=()=>{ if(mode!=='cut'||!CS||paused||logOpen) return; if(CS.wait){ CS.wait=now; return; } const l=CS.L[CS.i]; if(l&&l.t&&!typed()){ CS.t0=-1e9; typed(); return; } next(); };
  const endCut=rest=>{ const c=CS; CS=null; $('jy-sub').hidden=true; $('jy-cbar').hidden=true; V().classList.remove('cine','cs','reply'); holdT=0; skipRing(0); if(G&&!G.done) $('jy-hud').hidden=false; if(c&&c.then) c.then(rest||[]); };
  const skip=()=>{ if(!CS||CS.noSkip) return; for(let i=CS.i+1;i<CS.L.length;i++){ const l=CS.L[i]; if(l&&l.cut){ if(CS.stopAt&&l.cut===CS.stopAt){ const r=CS.L.slice(i+1); CS.i=CS.L.length; return endCut(r); } mark(l,1); } } cut.flash=0; if(cut.smile){ cut.age=1; } CS.i=CS.L.length; endCut(); };
  const skipRing=p=>{ const b=$('jy-skip'); if(b) b.style.setProperty('--p',p.toFixed(3)); };
  const skipHint=()=>{ const el=$('jy-sh'); if(!el||!CS||CS.noSkip) return; el.textContent=gl('skip')+' 길게 눌러 건너뛰기'; el.hidden=false; shT=1.4; };
  const chapShow=()=>{ const el=$('jy-chap'); el.hidden=false; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); chapT=2.6; };

  /* ── 로그 ── */
  const logShow=v=>{ const el=$('jy-log'); logOpen=!!v; if(!v){ el.hidden=true; return; } holdT=0; escHeld=btnHeld=padHeld=0; skipRing(0);
    el.innerHTML=UI.h`<div class="jy-lh"><b>로그</b><button type="button" class="ghost" data-jy="logx">닫기 ${gk('log')}</button></div><ol>${LOG.map(l=>h`<li class="${l.c}">${l.s?h`<b>${l.s}</b>`:''}<span>${l.t}</span></li>`)}</ol>`;
    el.hidden=false; const o=el.querySelector('ol'); if(o) o.scrollTop=o.scrollHeight; const b=el.querySelector('button'); if(b) try{ b.focus({preventScroll:true}); }catch(e){} };

  /* ── 진동 · 히트스톱 · 흔들림 ── 흔들림은 방향 있는 감쇠(최대 3점) · 설정 「화면 흔들림」 · 모션 줄이기에서 꺼진다 */
  const vib=(s,w,ms)=>{ if(!M.o.vib||auto()) return; try{ if(typeof rumble==='function') rumble(s,w,ms); }catch(e){} try{ if(dev==='touch'){ if(typeof buzz==='function') buzz(ms); else if(navigator.vibrate) navigator.vibrate(ms); } }catch(e){} };
  const kick=(px,T2,dx,dy)=>{ if(!M.o.sh||rm()) return; px=Math.min(3,px); const cur=shk.t<shk.T?shk.a*(1-shk.t/shk.T):0; if(px<cur) return; const L=Math.hypot(dx||0,dy||0)||1; shk={a:px,t:0,T:T2,dx:(dx||0)/L,dy:(dy||0)/L}; };
  const stopF=(f,sl,k)=>{ hs=Math.max(hs,f/60); if(sl){ slowT=Math.max(slowT,sl); slowK=k||.7; } };

  /* ── 한 판 ── */
  const hud=()=>{ if(!G) return; const hf=$('jy-hf'),hn=$('jy-hn'),he=$('jy-heat'); if(hf) hf.style.width=G.heat.toFixed(1)+'%'; if(he) he.dataset.s=String(G.stage); if(hn) hn.textContent=N.heat.names[G.stage];
    const hp=$('jy-hp'); if(hp){ const p=G.hb&&Number.isFinite(G.hb.p)?G.hb.p:null; hp.hidden=p==null||Math.abs(p-G.heat)<.5; if(p!=null) hp.style.left=clamp(p,0,100).toFixed(1)+'%'; }
    const b=$('jy-burn'); if(b){ b.hidden=!G.knot; const p=Math.round(100*G.burn/N.burn.max); $('jy-bf').style.width=p+'%'; $('jy-bn').textContent=p+'%'; }
    const bs=$('jy-bodyst'); if(bs) for(const s of bs.children){ const p=s.dataset.p; s.classList.toggle('cut',p==='arm'?!G.u.arm:!G.u.ear); }
    const t=$('jy-time'); if(t) t.textContent=mmss(G.t);
    const tp=$('jy-tp'),on=!!G.talkOk&&mode==='fight'; if(tp) tp.hidden=!on; const tb=$('jy-b-talk'); if(tb) tb.classList.toggle('on',on);
    const k=mode!=='fight'?'':!G.knot?(G.u.sev?'':'roll'):G.stage<1?(G.y.st==='reload'&&!G.y.said?'near':'talk'):G.burn<N.burn.max*.25?'burn':'';
    if(k!==hintK){ hintK=k; const el=$('jy-hint'); el.hidden=!k; el.innerHTML=UI.h`${k==='roll'?h`실 화살은 막을 수도 벨 수도 없다 · ${gk('roll')} 구르기로 피한다`:k==='talk'?h`검이 식어 있다 · 요르가 화살을 챙길 때 다가가 ${gk('talk')} 말하기`:k==='near'?h`지금이다 · 바닥의 불씨 안으로 붙어 ${gk('talk')} 말하기`:k==='burn'?h`달아오른 검으로 요르의 오른쪽 손목을 벤다 · ${gk('atk')} 공격`:''}`; } };
  const say=(L,key)=>{ if(/^sever_/.test(key||'')){ lineQ=[]; bubQ=[]; lineT=0; bubT=0; } for(const l of L||[]){ if(!l||!l.t) continue; if(l.s==='이벨') bubQ.push(l.t); else lineQ.push({s:l.s,t:l.t,k:key,voice:l.voice}); } if(lineQ.length>6) lineQ=lineQ.filter((l,i)=>i>=lineQ.length-6||!/burn_hit|heat/.test(l.k)); };
  const lineTick=dt=>{ lineT-=dt; if(lineT<=0){ const el=$('jy-line'); const l=lineQ.shift(); if(l){ el.hidden=false; el.classList.toggle('in',l.s==='울란*'); putTxt(el,l.voice==='desp'?'':who(l.s),l.t); lineT=1.1+l.t.length*.045; } else el.hidden=true; }
    bubT-=dt; if(bubT<=0){ const el=$('jy-bub'),t=bubQ.shift(); if(t){ el.hidden=false; putTxt(el,'이벨',t); bubT=1.1+t.length*.045; snd('ui'); } else el.hidden=true; }
    { const el=$('jy-bub'),eg=$('jy-iedge'),ixs=sx(ibX),off=ixs<6; eg.hidden=!(off&&!el.hidden); const p=pctOf(off?4:ixs,FL-34);
      if(!el.hidden){ const L=clamp(p[0]-4,1,64); el.style.left=L+'%'; el.style.bottom=clamp(100-p[1],8,80)+'%'; } if(!eg.hidden) eg.style.top=p[1]+'%'; }
    if(thinkT>0){ thinkT-=dt; const el=$('jy-think'); if(thinkT<=0) el.hidden=true; else if(G){ const p=pctOf(sx(G.u.x),FL-50); el.style.left=clamp(p[0],18,82)+'%'; el.style.top=clamp(p[1],8,70)+'%'; } }
    if(thkT>0){ thkT-=dt; const el=$('jy-thk'); if(thkT<=0) el.hidden=true; else if(G){ const p=pctOf(sx(G.u.x),FL-50); el.style.left=clamp(p[0],18,82)+'%'; el.style.top=clamp(p[1]+10,14,82)+'%'; } } };
  /* 사건: 배열 [이름, 값…]에 이름 있는 칸(k · x · s …)이 함께 달려 온다 */
  const lineKey=(key,i)=>{ const L=T(key); if(!L.length) return; if(key==='burn_hit'||key==='think_resist'||key==='reload_hint'){ const j=(i|0)%L.length; say(L.slice(j,j+1),key); return; } if(said['l_'+key]&&key==='retry_half') return; said['l_'+key]=1; say(L,key); };
  const onEv=()=>{ if(!G||!G.ev) return; const u=G.u; for(const e of G.ev){ const k=e.k||e[0];
      if(k==='warn'){ const p=u.ear?clamp((G.y.x-u.x)/160,-.7,.7):1; sndP('jyWarn',p); }
      else if(k==='cue'){ cueT=2/60; }
      else if(k==='shoot') snd('jyShot');
      else if(k==='crack'){ snd('jyCrack'); for(let i=0;i<6;i++) part((e.x!=null?e.x:u.x)+(R()-.5)*30,FL+1,(R()-.5)*20,-R()*20,.4,'#cfd6ff',1); }
      else if(k==='roll') snd('dash');
      else if(k==='swing') snd('swing');
      else if(k==='hit'){ const b=e.big|0; if(e.on==='u'){ stopF(8,.3,.7); kick(3,.2,G.y.x>=u.x?-1:1,0); } else if(!G.win){ stopF(b>=2?6:b>=1?4:2); kick(b>=1?1:.6,.08,e.dir||u.face||1,0); } }
      else if(k==='sever'){ snd('jySever'); cut.flash=Math.max(cut.flash||0,rm()?.15:.25); vib(.8,.5,300); if(e.p!=='down'&&e.p!=='graze') for(let i=0;i<14;i++) part(e.x!=null?e.x:u.x,FL-24,(R()-.5)*50,(R()-.5)*40,.5,'#1a0a28',1); }
      else if(k==='down'){ kick(3,.3,0,1); vib(.9,.6,400); }
      else if(k==='clang'){ snd('jyCold'); for(let i=0;i<5;i++) part(e.x!=null?e.x:G.y.x,FL-22,(R()-.5)*60,-R()*40,.3,'#e8e0d0',1); }
      else if(k==='cold'){ snd('jyCold'); for(let i=0;i<4;i++) part(e.x!=null?e.x:G.y.x,FL-22,(R()-.5)*30,-R()*20,.5,'#7a6a80',2); }
      else if(k==='burn'){ const st=e.s!=null?e.s:G.stage; snd('jyBurn'); cut.kb=.034; cut.push=Math.min(3,(cut.push||0)+3); vib(0,.25,50);
        const x=G.y.x+G.y.face*7; for(let i=0;i<10+st*4;i++) part(x,FL-21,(R()-.5)*50,-10-R()*40,.5+R()*.6,R()<.4?'#ffe0a0':'#ff7a3a',R()<.5?2:1); for(let i=0;i<4;i++) part(x,FL-22,(R()-.5)*8,-8-R()*10,1.2,'#3a3040',2); }
      else if(k==='knot') snd('ok');
      else if(k==='reload'){ snd('jyReload'); if(G.stage<1||!said.rl){ said.rl=1; lineKey('reload_hint',e.i|0); } }
      else if(k==='desp'){ const L=T('despair'),l=L[e.i|0]||L[0]; const el=$('jy-think'); if(l){ el.textContent=l.t; el.hidden=false; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); thinkT=2.6; }
        snd('jyDesp'); duck(.35,1.4); vib(0,.3,70); setTimeout(()=>vib(0,.22,70),240);
        const lo=$('jy-lose'),d2=lastHeat-G.heat; if(lo&&d2>0){ lo.style.left=G.heat.toFixed(1)+'%'; lo.style.width=d2.toFixed(1)+'%'; lo.classList.remove('play'); void lo.offsetWidth; lo.classList.add('play'); }
        if(G.stage>=1&&!G.u.sev) say(T('heat_drop'),'heat'); }
      else if(k==='thinkTalk'){ const el=$('jy-thk'); el.innerHTML=UI.h`${gk('talk')} ${'밀어낸다'}`; el.hidden=false; thkT=(+e.t||.6)/(GSV[M.o.gs]||1); }
      else if(k==='resist'){ thinkT=Math.min(thinkT,.3); thkT=0; $('jy-thk').hidden=true; snd('jyResist'); lineKey('think_resist',e.i|0); }
      else if(k==='stage'){ const s=e.s!=null?e.s:G.stage,up=(e.dir!=null?e.dir:e[2])>0; if(up&&s>0){ snd('jyHeat'); say(T(s>=2?'heat2':'heat1'),'heat'); vib(.2,.3,120); for(let i=0;i<20;i++) part(G.u.x+G.u.face*14,FL-10,(R()-.5)*40,-20-R()*40,.8,'#ffb060',2); } }
      else if(k==='line') lineKey(e.key!=null?e.key:e[1],e.i!=null?e.i:e[2]);
      else if(k==='cho') openCho(e.key!=null?e.key:e[1]);
      else if(k==='shatter'){ if(!said.win){ said.win=1; mstop(); stopF(18,.6,.5); cut.at='knot'; cut.z=3; cut.fxp=0; cut.flash=rm()?.3:.9; kick(3,.3,u.face,0); vib(.6,.6,700); } } }
    lastHeat=G.heat; };
  const openCho=key=>{ mode='cho'; snd('jyTalk'); const L=C(key),el=$('jy-cho'); $('jy-tp').hidden=true; for(const id of ['jy-hud','jy-hint','jy-line','jy-bub','jy-think','jy-thk','jy-iedge']) $(id).hidden=true; hintK='-';
    const v=V(); v.classList.add('cine','choing'); cut.at='pair'; cut.z=2; camTo('pair');
    /* 가로 화면: 선택지는 두 사람의 반대편에 붙인다 */
    const port=v.classList.contains('port'),pr=(ulX()+yoX())/2-camT>VW*.55; el.classList.toggle('left',!port&&pr); cut.fxp=port?.5:pr?.7:.3;
    const ord=L.map((c,i)=>i); for(let i=ord.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); const t=ord[i]; ord[i]=ord[j]; ord[j]=t; } chosen=ord; cf=0;
    el.innerHTML=UI.h`<div class="jy-ch"><canvas class="jy-bust" width="48" height="48" aria-hidden="true"></canvas><p>${'요르에게 — 무슨 말을 할까'}</p></div>${ord.map((i,d)=>h`<button type="button" data-jy="say" data-i="${String(i)}"><kbd>${String(d+1)}</kbd><span>${L[i].t}</span></button>`)}`;
    el.hidden=false; bustTo(el.querySelector('canvas'),'yor',0); choFocus(0); };
  const choFocus=d=>{ const bs=[...$('jy-cho').querySelectorAll('button')]; if(!bs.length) return; cf=(d+bs.length)%bs.length; bs.forEach((b,i)=>b.classList.toggle('fo',i===cf)); try{ bs[cf].focus({preventScroll:true}); }catch(e){} };
  const pick=i=>{ if(mode!=='cho'||!G||!G.cho||paused) return; const c=C(G.cho)[i]; if(!c) return; if(!JY.say(G,i)) return; $('jy-cho').hidden=true; V().classList.remove('choing'); onEv();
    if(!(+c.heat>0)) droopV=1.6; play(c.reply,{lb:true,talk:1,noSkip:1,auto:1,then:()=>{ mode='fight'; cut.z=1; cut.at=''; last=0; hintK='-'; hud(); }}); };

  const begin=(retry,o)=>{ o=o||{}; M.tries++; save(); const seed=(o.seed!=null?o.seed:Math.floor(R()*4294967296))>>>0,b0=o.burn0!=null?o.burn0:retry&&lastBurn>=N.burn.half?lastBurn:0,as=o.assist!==undefined?o.assist:assist(),op={retry:retry?1:0};
    if(b0) op.burn0=b0; if(as) op.assist=as;
    G=JY.newFight(seed,op); lastG=G; if(devPatch.length&&devOn()&&G.n) for(const [p,v] of devPatch) setPath(G.n,p,v);
    if(CS) csDrop(); prev=null; acc=0; last=0; FX=[]; hs=0; slowT=0; holdT=0; said={}; droopV=0; lastHeat=G.heat; rp=o.rp||null; cueT=0;
    Object.assign(cut,{thr:1,prayer:1,dark:.25,big:0,ulan:1,ember:0,snap:0,smile:0,gone:0,fadeY:null,burnY:0,yor:1,fade:0,flash:0,z:1,at:'',tint:'',age:0,ageGo:0,alone:0,kb:0,push:0,pf:now-9,broken:0,tipF:null});
    const ct=clamp((G.u.x+G.y.x)/2-VW/2,0,N.W-VW); camT=ct; if(!o.ease) camX=ct; camYT=0;
    lineQ=[]; bubQ=[]; lineT=bubT=0; hintK='-'; winT=downT=0; ['jy-line','jy-bub','jy-think','jy-thk','jy-card','jy-cho','jy-iedge'].forEach(id=>{ $(id).hidden=true; }); cardK=''; V().classList.remove('carding','endc');
    $('jy-hud').hidden=false; mode='fight'; paused=false; V().classList.add('fight'); V().classList.remove('choing'); music('jyfight'); relabel(); hud();
    if(!retry&&!o.noTitle){ const el=$('jy-bt'); el.hidden=false; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); btT=2.2; } };
  const toFight=retry=>{ if(retry){ begin(1,{burn0:0}); return; } Object.assign(cut,{thr:1,prayer:1,dark:.25,ember:1,ux:N.u.x0,uxT:N.u.x0,big:0,pf:now-9,broken:0}); G=null;
    play(T('fight_start'),{then:()=>{ M.ck='fight'; save(); begin(0,{ease:1}); }}); };
  /* 한 걸음의 입력: {l, r 누르고 있음 · atkP, rollP, talkP 새로 누름}. 셈이 걸음마다 6비트로 적어 둔다(JY.record) */
  const step=dt=>{ if((mode!=='fight')||paused||!G) return;
    if(cueT>0) cueT-=dt; if(hs>0){ hs-=dt; return; } let k2=(GSV[M.o.gs]||1)*(rp?rp.sp:1); if(slowT>0){ slowT-=dt; k2*=slowK; }
    acc+=dt*k2; let n=0; const ax=pad.ax,t0=performance.now(),cap=rp?Math.max(5,Math.ceil(rp.sp*3)):5;
    while(!G.done&&acc>=1/60-1e-7&&n++<cap){ acc-=1/60; prev={ux:G.u.x,yx:G.y.x,ar:new Map(G.arrows.map(a=>[a,a.x]))};
      if(rp){ const m=rp.M[rp.i]; if(m==null){ rp=null; continue; } if(m&32){ break; } rp.i++; JY.step(G,1/60,m); }
      else { const l=keys.l||inp.l||pad.l||ax<-.35, r=keys.r||inp.r||pad.r||ax>.35;
        JY.step(G,1/60,{l:!!l,r:!!r,atkP:!!inp.atk,rollP:!!inp.roll,talkP:!!inp.talk}); inp.atk=inp.roll=inp.talk=0; }
      perf.steps++; onEv(); if(mode!=='fight'||hs>0) break; }
    perf.stepMs=perf.stepMs*.9+(performance.now()-t0)*.1;
    if(n>cap) acc=0; hud();
    if(rp&&mode==='cho'&&G.cho){ const m=rp.M[rp.i]; if(m!=null&&(m&32)){ rp.i++; const i=m&31; setTimeout(()=>pick(i),300/rp.sp); } }
    if(G.done&&mode==='fight'){ if(G.win){ winT+=dt; if(winT>.7) won(); } else { downT+=dt; if(downT>1.1) downed(); } } };
  const downed=()=>{ mode='down'; downs++; lastBurn=G.burn; $('jy-tp').hidden=true; $('jy-thk').hidden=true;
    if(downs>1||rp){ card('down'); return; }
    play(T('down'),{then:()=>{ mode='down'; card('down'); }}); };
  const won=()=>{ mode='win'; const t=G.t; if(!rp){ M.clear++; M.stars=1; M.ck=''; if(!M.best||t<M.best) M.best=Math.round(t); save(); } rp=null; $('jy-hud').hidden=true; $('jy-tp').hidden=true; $('jy-line').hidden=true; $('jy-thk').hidden=true; $('jy-bub').hidden=true; lineQ=[]; bubQ=[];
    endScene(); };
  const endScene=()=>{ let L=T('win').slice(); if(G&&!G.u.arm){ const a=T('win_arm'); if(a.length){ let j=-1; L.forEach((l,i)=>{ if(l&&l.t) j=i; }); if(j>=0) L[j]=a[0]; } }
    { let j=-1; L.forEach((l,i)=>{ if(l&&l.t) j=i; }); if(j>=0) L.splice(j,0,{cut:'_alone'}); }
    play(L,{then:()=>play(T('next'),{stopAt:'card',then:rest=>{ mode='end'; card('end',rest); }})}); };

  /* ── 카드(잠김 · 제목 · 장 선택 · 설정 · 보조 · 조작 · 일시정지 · 쓰러짐 · 끝) ── */
  const fsOk=()=>!!(document.fullscreenEnabled&&document.documentElement.requestFullscreen)&&!document.fullscreenElement;
  /* 전체 화면 · 가로: 게임의 화면 방향 도우미(goOri)를 먼저 부르고, 설정이 「자동」이라 아무 일도 없었으면 여기서 전체 화면 · 가로 고정을 해 본다 */
  const goFull=async()=>{ try{ if(typeof goOri==='function') await goOri(); }catch(e){} try{ if(!document.fullscreenElement&&document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({navigationUI:'hide'}); }catch(e){}
    try{ if(screen.orientation&&screen.orientation.lock&&dev==='touch') await screen.orientation.lock('landscape'); }catch(e){} setTimeout(()=>{ size(); if(cardK) card(cardK); },300); };
  const optRow=(k,lab,list,v)=>h`<button type="button" class="jy-or" data-jy="opt" data-k="${k}"><span>${lab}</span><b>◀ ${list[v]} ▶</b></button>`;
  const ctlH=()=>{ const rows=dev==='touch'?[['이동','◀ ▶'],['공격','공격'],['구르기','구르기'],['말하기','말하기'],['대사 넘기기','화면 탭 · 다음'],['건너뛰기','건너뛰기 길게']]
      :dev==='kb'?[['이동','← → · A D'],['공격','J · Z'],['구르기','K · X · Space'],['말하기','E'],['대사 넘기기','Enter · Space'],['로그 · 자동','L · A'],['건너뛰기','Esc 길게'],['일시정지','Esc · P']]
      :[['이동','왼쪽 스틱 · 십자'],['공격',gl('atk')],['구르기',gl('roll')],['말하기',gl('talk')],['대사 넘기기',gl('next')],['로그 · 자동',gl('log')+' · '+gl('auto')],['건너뛰기',gl('skip')+' 길게'],['일시정지',gl('pause')]];
    return h`<ul class="jy-ctl">${rows.map(r=>h`<li><span>${r[0]}</span><kbd class="jy-g">${r[1]}</kbd></li>`)}</ul>
      <ul class="jy-how"><li><b>잔열</b>때리거나 맞아서는 오르지 않는다. 요르가 화살을 챙길 때 다가가 말을 건다</li><li><b>약점 태우기</b>이벨이 부른 자리를 달아오른 검으로 벤다</li><li><b>단절</b>실 화살은 구르기로만 피한다. 맞으면 몸이 끊긴다</li><li><b>절망</b>생각이 끼어들 때 바로 말하기를 누르면 밀어낸다</li></ul>`; };
  const CHS=[['서장','대장간'],['1장','설원 길'],['2장','폐광 입구'],['3장','갱도'],['4장','굴'],['5장','단장'],['6장','절망'],['종장','대장간']];
  const card=(k,rest)=>{ const el=$('jy-card'); let html='',cls='';
    if(k==='lock'){ html=h`<div class="jy-tc sm"><small>${'잠김'}</small><h2>잔열</h2><p>${'아직 만드는 중인 모드다. 코드를 넣어야 플레이할 수 있다'}</p><input id="jy-code" class="jy-code" type="text" maxlength="40" autocomplete="off" placeholder="코드" aria-label="코드"><p class="jy-err" id="jy-err" hidden>${'코드가 맞지 않는다'}</p><div class="jy-btns"><button type="button" class="go" data-jy="unlock" data-main="1">확인</button><button type="button" class="ghost" data-jy="close">닫기</button></div></div>`; }
    else if(k==='title'){ cls='title'; const tl=T('title')[0];
      html=h`<div class="jy-ttl"><div class="jy-logo"><small>맛보기 · 4장 요르</small><h1>잔열</h1>${tl?h`<p class="jy-tag">${tl.t}</p>`:''}</div>
        <div class="jy-menu">${M.ck?h`<button type="button" class="go" data-jy="cont" data-main="1">이어하기<small>${'요르와의 전투'}</small></button>`:''}
          ${M.ck?h`<button type="button" class="ghost" data-jy="start">${M.seen?'처음부터':'시작하기'}</button>`:h`<button type="button" class="go" data-jy="start" data-main="1">${M.seen?'처음부터':'시작하기'}</button>`}
          <button type="button" class="ghost" data-jy="chap">장 선택</button><button type="button" class="ghost" data-jy="opts">설정</button>
          ${fsOk()&&dev==='touch'?h`<button type="button" class="ghost" data-jy="full">전체 화면</button>`:''}<button type="button" class="ghost" data-jy="close">닫기</button></div>
        ${M.clear?h`<p class="jy-rec">${'클리어 '+M.clear+'회 · 최고 기록 '+mmss(M.best)}</p>`:''}</div>`; }
    else if(k==='chap'){ html=h`<div class="jy-tc"><h2>장 선택</h2><ol class="jy-chs">${CHS.map((c,i)=>i===4?h`<li class="on"><b>${c[0]}</b><span>${c[1]} — 요르</span><div class="jy-btns l"><button type="button" class="go" data-jy="start" data-main="1">이야기부터</button><button type="button" class="ghost" data-jy="fight">전투부터</button>${M.clear?h`<button type="button" class="ghost" data-jy="endrep">끝 장면 다시 보기</button>`:''}</div></li>`:h`<li class="lk"><b>${c[0]}</b><span>${i<4?'· · ·':c[1]}</span><small>다음 업데이트</small></li>`)}</ol><div class="jy-btns"><button type="button" class="ghost" data-jy="bk">돌아가기</button></div></div>`; }
    else if(k==='opts'){ const o=M.o; html=h`<div class="jy-tc sm"><h2>설정</h2><div class="jy-ol">${['sp','au','fs','bg','vib','sh'].map(q=>optRow(q,OPTL[q],OPTN[q],o[q]))}
        <button type="button" class="jy-or" data-jy="assist"><span>보조 모드</span><b>${asOn()?'켬':'끔'} ▶</b></button>${fsOk()?h`<button type="button" class="jy-or" data-jy="full"><span>전체 화면 · 가로</span><b>▶</b></button>`:''}</div>
        <div class="jy-btns"><button type="button" class="go" data-jy="bk" data-main="1">돌아가기</button></div></div>`; }
    else if(k==='assist'){ const a=M.o.as; html=h`<div class="jy-tc sm"><h2>보조 모드</h2><p class="jy-keys">${'불이익은 없다. 끝 카드에 「보조 모드」라고만 적는다 · 게임 속도 말고는 다음 전투부터'}</p><div class="jy-ol">${optRow('gs',OPTL.gs,OPTN.gs,M.o.gs)}${['v','te','tk','de','ear','nd'].map(q=>optRow('as.'+q,ASL[q],ASN[q],a[q]))}</div>
        <div class="jy-btns"><button type="button" class="go" data-jy="bk" data-main="1">돌아가기</button></div></div>`; }
    else if(k==='ctl'){ html=h`<div class="jy-tc"><h2>조작</h2>${ctlH()}<div class="jy-btns"><button type="button" class="go" data-jy="bk" data-main="1">돌아가기</button></div></div>`; }
    else if(k==='down'){ cls='band'; const lost=[!G||G.u.arm?'':'왼팔',!G||G.u.ear?'':'왼쪽 귀','다리'].filter(Boolean).join(' · '),p=G?Math.round(100*G.burn/N.burn.max):0,half=G&&G.burn>=N.burn.half;
      const L=T('down'),ll=downs>1&&L.length?L[L.length-1]:null;
      html=h`<div class="jy-tc sm"><h2>쓰러졌다</h2>${ll?h`<p class="jy-tag">${ll.t}</p>`:''}<p>${'끊긴 곳: '+lost+' · 매듭 '+p+'% · '+mmss(G?G.t:0)}</p><p>${half?'끊긴 곳은 돌아오고, 탄 매듭은 절반에서 다시 한다':'끊긴 곳은 돌아온다 · 전투를 처음부터 다시 한다'}</p>
        <div class="jy-btns"><button type="button" class="go" data-jy="retry" data-main="1">다시 ${gk('retry')}</button><button type="button" class="ghost" data-jy="close">나가기</button></div></div>`; }
    else if(k==='end'){ cls='band'; cut.z=1; cut.at=''; camYT=40; const L=(rest||[]).filter(l=>l&&l.t).map(l=>l.t),t0=L[0]||'맛보기 끝',more=L.slice(1);
      html=h`<div class="jy-tc"><small>잔열</small><h2>${t0}</h2>${more.map(t=>h`<p>${t}</p>`)}<p class="jy-rec">${'이번 기록 '+mmss(G?G.t:0)+' · 최고 '+mmss(M.best)+(G&&!G.u.arm?' · 팔 하나를 내주고':'')+(asOn()?' · 보조 모드':'')}</p>
        <div class="jy-btns"><button type="button" class="go" data-jy="close" data-main="1">닫기</button><button type="button" class="ghost" data-jy="fight">전투 다시 하기</button></div></div>`; }
    else if(k==='pause'){ const f=mode==='fight'||mode==='cho';
      html=h`<div class="jy-tc sm"><h2>일시정지</h2><div class="jy-menu"><button type="button" class="go" data-jy="resume" data-main="1">계속하기</button>${f?h`<button type="button" class="ghost" data-jy="retry">전투 처음부터</button>`:''}<button type="button" class="ghost" data-jy="start">이야기 다시 보기</button>
        <button type="button" class="ghost" data-jy="opts">설정</button><button type="button" class="ghost" data-jy="ctl">조작</button>${fsOk()?h`<button type="button" class="ghost" data-jy="full">전체 화면</button>`:''}<button type="button" class="ghost" data-jy="close">나가기</button></div></div>`; }
    el.className='jy-card '+cls; el.innerHTML=UI.h`${html}`; el.hidden=false; el.dataset.k=k; cardK=k;
    V().classList.toggle('carding',k!=='end'&&k!=='down'); V().classList.toggle('endc',k==='end'||k==='down'); const b=el.querySelector('[data-main]')||el.querySelector('button'); if(b) try{ b.focus({preventScroll:true}); }catch(e){} };
  const sub=k=>{ cardStack.push(cardK); card(k); };
  const back1=()=>{ const k=cardStack.pop()||(paused?'pause':'title'); card(k); };
  const cardHide=()=>{ $('jy-card').hidden=true; cardK=''; cardStack=[]; V().classList.remove('carding','endc'); };
  const refocus=fn=>{ const el=$('jy-card'),fo=[...el.querySelectorAll('button')].indexOf(document.activeElement); fn(); const bs=el.querySelectorAll('button'); if(fo>=0&&bs[fo]) try{ bs[fo].focus({preventScroll:true}); }catch(e){} };
  const optCycle=(k,d)=>{ const sk=String(k).split('.'),isA=sk[0]==='as',f=isA?sk[1]:k,list=isA?ASN[f]:OPTN[f]; if(!list) return; const o=isA?M.o.as:M.o; o[f]=((o[f]|0)+(d||1)+list.length)%list.length; M.o=optOf(M.o); save(); applyOpt(); refocus(()=>card(cardK)); };
  const applyOpt=()=>{ const v=V(); if(!v) return; v.style.setProperty('--jy-fs',['.86','1','1.18'][M.o.fs]); v.dataset.bg=String(M.o.bg); const au=$('jy-auto'); if(au){ au.classList.toggle('on',!!M.o.au); au.setAttribute('aria-pressed',M.o.au?'true':'false'); } };
  const pause=v=>{ if(!['fight','cho','cut'].includes(mode)||(G&&G.done&&mode==='fight')) return; const want=v==null?!paused:!!v; if(want===paused) return; if(want&&cardK) return; paused=want;
    if(paused){ for(const k in keys) keys[k]=0; inp.l=inp.r=0; holdT=0; skipRing(0); escHeld=btnHeld=padHeld=0; if(logOpen) logShow(false); if(mode==='cho') $('jy-cho').hidden=true; cardStack=[]; card('pause'); }
    else { cardHide(); last=0; if(mode==='cho'){ $('jy-cho').hidden=false; choFocus(cf); } } };
  const story=()=>{ cardHide(); paused=false; G=null; rp=null; mode='cut'; V().classList.remove('fight','choing'); music('jycave'); stars=M.stars?starsOf():[]; BEAT.cave(); camX=camT; camY=camYT=0; for(const id of ['jy-hud','jy-line','jy-bub','jy-think','jy-thk','jy-tp','jy-cho','jy-iedge','jy-bt']) $(id).hidden=true;
    chapShow(); play(T('intro'),{intro:1,then:()=>{ M.seen=1; save(); toFight(0); }}); };
  const starsOf=()=>{ const a=[]; let z=977; const r=()=>(z=(z*1103515245+12345)>>>0)/4294967296; for(let i=0;i<26;i++) a.push({x:N.yor.x0+(r()-.5)*120,y:6+Math.floor(r()*30),p:r()*6}); return a; };
  /* 끝 장면 다시 보기: 이긴 판을 하나 꾸며(셈은 돌리지 않는다) 끝 컷신만 튼다 */
  const endReplay=()=>{ cardHide(); paused=false; G=JY.newFight(1,{}); G.win=1; G.done=1; G.knot=1; G.burn=N.burn.max; G.heat=Math.max(G.heat,N.heat.st[1]); G.stage=1; mode='win'; said={win:1}; stars=[]; V().classList.add('fight');
    Object.assign(cut,{thr:1,prayer:1,dark:.25,big:0,ulan:1,ember:0,snap:0,smile:0,gone:0,fadeY:null,burnY:0,yor:1,fade:0,flash:0,z:1,at:'',tint:'',age:0,alone:0,pf:now-9,broken:0,tipF:null}); camX=camT=clamp((G.u.x+G.y.x)/2-VW/2,0,N.W-VW); $('jy-hud').hidden=true; endScene(); };

  /* ── 장면 돌리기 ── */
  const capMs=()=>{ const v=typeof OPT!=='undefined'?+OPT.cap:0; return v===30||v===60?1000/v-2:0; };
  let lastTouch=0, padIdle=false;
  const loop=ts=>{ raf=0; const v=V(); if(!v||v.hidden) return; raf=requestAnimationFrame(loop); if(!last){ last=ts; ft=ts; return; } { const cm=capMs(); if(cm&&ts-ft<cm) return; ft=ts; }
    const dt=Math.min(.1,(ts-last)/1000); last=ts; perf.fr++; if(ts-perf.t0>=1000){ perf.fps=Math.round(perf.fr*1000/Math.max(1,ts-perf.t0)); perf.fr=0; perf.t0=ts; }
    try{ gpad(); }catch(e){ later(e); }
    if(shT>0){ shT-=dt; if(shT<=0) $('jy-sh').hidden=true; }
    if(paused||logOpen) return; now+=dt;
    try{ if(CS&&!CS.noSkip&&(escHeld||btnHeld||padHeld)){ holdT+=dt; skipRing(Math.min(1,holdT/.8)); if(holdT>=.8){ holdT=0; escHeld=btnHeld=padHeld=0; skipRing(0); skip(); } }
      step(dt); if(mode==='cut') typed();
      if(cut.thrGo&&cut.thr<1) cut.thr=Math.min(1,cut.thr+dt*.6);
      if(cut.uxT!=null&&cut.ux!==cut.uxT){ const d=cut.uxT-cut.ux; cut.ux=Math.abs(d)<.5?cut.uxT:cut.ux+Math.sign(d)*Math.min(Math.abs(d),dt*70); }
      if(cut.kb>0) cut.kb-=dt; if(cut.push>0) cut.push=Math.max(0,cut.push-dt*20); if(droopV>0) droopV-=dt;
      if(cut.ageGo&&cut.age<1) cut.age=Math.min(1,cut.age+dt);
      if(cut.burnY){ cut.fadeY=Math.max(0,(cut.fadeY==null?1:cut.fadeY)-dt*.5); if(G&&R()<.9){ for(let i=0;i<3;i++) part(G.y.x+(R()-.5)*14,FL-R()*40,(R()-.5)*10,-24-R()*30,3+R()*2,R()<.5?'#ff7a3a':'#ffb060',2); } if(cut.fadeY<=0&&!cut.gone){ cut.gone=1; for(let i=0;i<26;i++) stars.push({x:(G?G.y.x:200)+(R()-.5)*120,y:6+Math.floor(R()*30),p:R()*6}); } }
      if(G&&(mode==='fight'||mode==='down')&&cut.z<=1) camT=clamp((G.u.x+G.y.x)/2-VW/2+(G.y.st==='draw'?12*G.y.face:0),0,N.W-VW);
      camX+=(camT-camX)*Math.min(1,dt*4); camY+=(camYT-camY)*Math.min(1,dt*(rm()?6:1.2));
      /* 이벨: 전투 중에는 카메라 왼쪽 자리를 따라온다(그림만 · 셈과 상관없다) */
      { let t=P.ibel; if(G&&mode!=='title'){ const ux=G.u.x,toY=G.y.x>=ux?1:-1; t=camX+Math.max(14,VW*.07); if(Math.abs(t-ux)<30) t=ux-34*toY; t=clamp(t,camX+8,camX+VW-8); } ibX+=(t-ibX)*Math.min(1,dt*3); if(!G) ibX=P.ibel; }
      if(G&&(mode!=='cut'||(CS&&CS.noSkip))) lineTick(dt);
      if(chapT>0){ chapT-=dt; if(chapT<=0) $('jy-chap').hidden=true; } if(btT>0){ btT-=dt; if(btT<=0) $('jy-bt').hidden=true; }
      if(v.classList.contains('touch')){ const idle=mode==='fight'&&performance.now()-lastTouch>3000&&!v.classList.contains('port'); if(idle!==padIdle){ padIdle=idle; $('jy-pad').classList.toggle('idle',idle); } }
      const al=mode==='fight'&&G&&!G.done?clamp(acc*60,0,1):1; draw(dt,al); }catch(e){ later(e); } };

  /* ── 조작 ── */
  const relabel=()=>{ const tk=$('jy-tpk'); if(tk) tk.textContent=gl('talk'); const sk=$('jy-subk'); if(sk) sk.textContent=gl('next'); hintK='-'; if(G&&mode==='fight') hud(); applyOpt();
    /* 카드는 다시 그리지 않고(누르는 도중에 버튼이 바뀌면 누름이 사라진다) 버튼 표시 글자만 바꾼다 */
    const v=V(); if(v) for(const k of v.querySelectorAll('kbd.jy-g[data-a]')) k.textContent=gl(k.dataset.a); };
  const setDev=d=>{ if(d===dev) return; dev=d; const v=V(); if(v){ v.dataset.dev=d; if(d==='touch') v.classList.add('touch'); } relabel(); };
  const ours=()=>{ const v=V(); if(!v||v.hidden) return false; try{ const t=UI.reg&&UI.reg.top?UI.reg.top():''; if(t&&t!=='jyv') return false; }catch(e){} return true; };
  const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
  const cardNav=d=>{ const el=$('jy-card'); if(el.hidden) return false; const bs=[...el.querySelectorAll('button:not([disabled]),input')]; if(!bs.length) return false; let i=bs.indexOf(document.activeElement); i=i<0?0:(i+d+bs.length)%bs.length; try{ bs[i].focus({preventScroll:true}); }catch(e){} return true; };
  const toggleAuto=()=>{ M.o.au=M.o.au?0:1; save(); applyOpt(); if(CS) CS.doneAt=now; };
  document.addEventListener('keydown',e=>{ if(!ours()||e.ctrlKey||e.metaKey||e.altKey) return; const c=e.code,a=document.activeElement,tg=a&&a.tagName; if(c!=='Escape') setDev('kb');
    if(a&&a.id==='jy-code'&&(c==='Enter'||c==='NumpadEnter')){ e.preventDefault(); const b=document.querySelector('#jy-card [data-jy="unlock"]'); if(b) b.click(); return; } if(tg==='INPUT'||tg==='TEXTAREA') return;
    if(logOpen){ if(c==='KeyL'||c==='Enter'){ e.preventDefault(); logShow(false); } return; }
    if(mode==='fight'&&!paused&&!cardK){ if(KM[c]){ keys[KM[c]]=1; e.preventDefault(); return; } if(e.repeat) return;
      if(c==='KeyJ'||c==='KeyZ'){ inp.atk=1; e.preventDefault(); } else if(c==='KeyK'||c==='KeyX'||c==='Space'){ inp.roll=1; e.preventDefault(); } else if(c==='KeyE'){ inp.talk=1; e.preventDefault(); } else if(c==='KeyP'){ pause(true); e.preventDefault(); } return; }
    if(!$('jy-card').hidden){ if(c==='ArrowDown'||c==='ArrowUp'){ e.preventDefault(); cardNav(c==='ArrowDown'?1:-1); return; }
      if((c==='ArrowLeft'||c==='ArrowRight')&&a&&a.dataset&&a.dataset.jy==='opt'){ e.preventDefault(); optCycle(a.dataset.k,c==='ArrowLeft'?-1:1); return; }
      if(cardK==='down'&&c==='KeyR'){ e.preventDefault(); const b=$('jy-card').querySelector('[data-jy="retry"]'); if(b) b.click(); return; }
      if(c==='KeyP'&&paused){ e.preventDefault(); pause(false); return; }
      if((c==='Enter'||c==='NumpadEnter')&&!(tg==='BUTTON'&&V().contains(a))){ const b=$('jy-card').querySelector('[data-main]'); if(b){ e.preventDefault(); b.click(); } } return; }
    if(e.repeat) return;
    if(mode==='cho'){ const m=/^(Digit|Numpad)([1-9])$/.exec(c); if(m){ e.preventDefault(); const i=chosen[+m[2]-1]; if(i!=null) pick(i); return; }
      if(c==='ArrowDown'||c==='ArrowUp'||c==='KeyS'||c==='KeyW'){ e.preventDefault(); choFocus(cf+(c==='ArrowDown'||c==='KeyS'?1:-1)); return; }
      if(c==='Enter'||c==='Space'||c==='NumpadEnter'){ e.preventDefault(); const i=chosen[cf]; if(i!=null) pick(i); return; } if(c==='KeyP'){ e.preventDefault(); pause(true); } return; }
    if(mode==='cut'){ if(c==='Enter'||c==='Space'||c==='NumpadEnter'){ e.preventDefault(); adv(); return; } if(c==='KeyL'){ e.preventDefault(); logShow(true); return; } if(c==='KeyA'&&CS&&!CS.noSkip){ e.preventDefault(); toggleAuto(); return; } if(c==='KeyP'){ e.preventDefault(); pause(true); return; } } });
  document.addEventListener('keyup',e=>{ const k=KM[e.code]; if(k) keys[k]=0;
    if(e.code==='Escape'&&escHeld){ escHeld=0; if(holdT<.8&&CS) skipHint(); holdT=0; skipRing(0); } });
  const blurAll=()=>{ for(const k in keys) keys[k]=0; inp.l=inp.r=0; escHeld=btnHeld=0; };
  addEventListener('blur',blurAll);
  const hidePause=()=>{ blurAll(); if(!V().hidden&&['fight','cho','cut'].includes(mode)&&!cardK&&!rp) pause(true); };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) hidePause(); });
  addEventListener('pagehide',hidePause);
  /* 터치 버튼: ◀ ▶는 누르는 동안 · 나머지는 누른 걸음에 · 건너뛰기는 길게 */
  document.addEventListener('pointerdown',e=>{ if(!ours()) return; const inJ=e.target&&e.target.closest&&e.target.closest('#jyv'); if(inJ){ if(e.pointerType==='touch'){ setDev('touch'); lastTouch=performance.now(); } else if(e.pointerType==='mouse'&&dev==='touch') setDev('kb'); }
    const sk=e.target&&e.target.closest?e.target.closest('#jy-skip'):null; if(sk){ btnHeld=1; holdT=0; return; }
    const b=e.target&&e.target.closest?e.target.closest('#jyv [data-jyb]'):null; if(!b) return; const k=b.dataset.jyb; e.preventDefault(); try{ b.setPointerCapture(e.pointerId); }catch(x){} b.classList.add('dn');
    if(mode==='cut'){ adv(); return; } if(mode!=='fight'||paused) return; inp[k]=1; });
  for(const ev of ['pointerup','pointercancel','lostpointercapture']) document.addEventListener(ev,e=>{ if(btnHeld){ btnHeld=0; if(holdT<.8&&CS&&ev==='pointerup') skipHint(); holdT=0; skipRing(0); }
    const b=e.target&&e.target.closest?e.target.closest('#jyv [data-jyb]'):null; if(!b) return; b.classList.remove('dn'); const k=b.dataset.jyb; if(k==='l'||k==='r') inp[k]=0; });
  /* 게임패드: 마지막에 누른 패드의 버튼 표시를 쓴다. 선택지는 십자 ↑↓ · 확인으로 고르고, 뒤로(B)는 아무것도 고르지 않는다 */
  const gpad=()=>{ if(!navigator.getGamepads) return; let gp=null; try{ for(const g of navigator.getGamepads()) if(g&&g.connected){ gp=g; break; } }catch(e){ return; } if(!gp) return;
    const id=gp.id||'', f=/xbox|xinput|045e/i.test(id)?'xbox':/054c|dualsense|dualshock|playstation|wireless controller/i.test(id)?'ps':/057e|pro controller|joy-?con|nintendo|switch/i.test(id)?'nin':'xbox', I=PADI[f];
    const bt=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),was=pad.b,nw=[bt(I.ok),bt(I.bk),bt(I.al),bt(I.tk),bt(9),bt(14),bt(15),bt(12),bt(13)],dn=i=>nw[i]&&!was[i]; pad.b=nw;
    const ax=gp.axes&&gp.axes[0]||0, ay=gp.axes&&gp.axes[1]||0; pad.ax=ax; pad.l=nw[5]; pad.r=nw[6];
    const ydir=dn(8)||(ay>.6&&pad.ay<=.6)?1:dn(7)||(ay<-.6&&pad.ay>=-.6)?-1:0; pad.ay=ay;
    if(nw.some((v,i)=>v&&!was[i])||Math.abs(ax)>.5) setDev(f);
    if(logOpen){ if(dn(0)||dn(1)||dn(3)) logShow(false); return; }
    if(!$('jy-card').hidden){ if(ydir) cardNav(ydir); const a=document.activeElement; if((dn(5)||dn(6))&&a&&a.dataset&&a.dataset.jy==='opt') optCycle(a.dataset.k,dn(5)?-1:1);
      if(dn(0)){ if(a&&V().contains(a)&&a.tagName==='BUTTON') a.click(); else { const b=$('jy-card').querySelector('[data-main]'); if(b) b.click(); } }
      else if(dn(1)){ if(cardK==='pause') pause(false); else if(['opts','assist','ctl','chap'].includes(cardK)) back1(); } else if(dn(4)&&paused) pause(false); return; }
    if(mode==='fight'){ if(dn(4)){ pause(true); return; } if(dn(0)) inp.atk=1; if(dn(1)||dn(2)) inp.roll=1; if(dn(3)) inp.talk=1; return; }
    if(mode==='cut'){ if(dn(0)) adv(); if(dn(3)) logShow(true); if(dn(2)&&CS&&!CS.noSkip) toggleAuto(); if(dn(4)) pause(true); padHeld=nw[1]&&CS&&!CS.noSkip?1:0; if(!nw[1]&&was[1]&&holdT>0&&holdT<.8){ skipHint(); holdT=0; skipRing(0); } return; }
    if(mode==='cho'){ if(ydir) choFocus(cf+ydir); if(dn(0)){ const i=chosen[cf]; if(i!=null) pick(i); } if(dn(4)) pause(true); return; } };
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#jyv [data-jy]'):null;
    if(!t){ if(mode==='cut'&&!paused&&e.target&&e.target.closest&&e.target.closest('#jy-stage')&&!e.target.closest('button')&&!e.target.closest('.jy-log')) adv(); return; }
    const A=t.dataset.jy; try{
      if(A==='unlock'){ const i=$('jy-code'); if(i&&tryKey(i.value)){ i.value=''; card('title'); } else { const er=$('jy-err'); if(er) er.hidden=false; } return; }
      if(!unlocked()&&A!=='close') return;
      if(A==='start') story(); else if(A==='fight'){ cardHide(); paused=false; rp=null; stars=M.stars?starsOf():[]; toFight(1); } else if(A==='cont'){ cardHide(); stars=M.stars?starsOf():[]; Object.assign(cut,{ember:1,ux:N.u.x0}); begin(0); }
      else if(A==='close') close(); else if(A==='endrep') endReplay();
      else if(A==='retry'){ cardHide(); paused=false; begin(1); } else if(A==='resume') pause(false); else if(A==='pause'||A==='menu') pause(true);
      else if(A==='chap'||A==='opts'||A==='assist'||A==='ctl') sub(A); else if(A==='bk') back1();
      else if(A==='opt') optCycle(t.dataset.k,1); else if(A==='full') goFull();
      else if(A==='skip'){ if(e.detail===0){ if(CS&&!CS.noSkip) skip(); } } else if(A==='adv') adv(); else if(A==='log') logShow(true); else if(A==='logx') logShow(false); else if(A==='auto') toggleAuto();
      else if(A==='say') pick(+t.dataset.i); else if(A==='talk'){ if(mode==='fight') inp.talk=1; } }catch(x){ later(x); } });
  addEventListener('resize',()=>{ if(!V().hidden) size(); });
  try{ if(typeof ResizeObserver==='function') new ResizeObserver(()=>{ if(!V().hidden) size(); }).observe(V()); }catch(e){}

  /* ── 열기 · 닫기 ── */
  const open=()=>{ const v=V(); if(!v) return; M=load(); v.hidden=false; cv=$('jy-cv'); bx=cv.getContext('2d'); applyOpt();
    const coarse=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches); v.classList.toggle('touch',coarse); dev=coarse?'touch':'kb'; v.dataset.dev=dev;
    G=null; rp=null; mode='title'; paused=false; CS=null; FX=[]; stars=M.stars?starsOf():[]; logOpen=false; cardStack=[]; downs=0; lastBurn=0; v.classList.remove('fight','cine','cs','choing','carding','endc','reply'); BEAT.cave(); cut.thr=1; cut.prayer=1; cut.pf=now-9; cut.ember=1; camX=camT=clamp((P.boss-150)/BP,0,N.W-VW); camY=camYT=0;
    ['jy-hud','jy-sub','jy-cho','jy-line','jy-bub','jy-think','jy-thk','jy-tp','jy-cbar','jy-hint','jy-chap','jy-bt','jy-log','jy-iedge','jy-sh'].forEach(id=>{ $(id).hidden=true; }); size();
    if(!unlocked()){ card('lock'); setTimeout(()=>{ const i=$('jy-code'); if(i) try{ i.focus({preventScroll:true}); }catch(e){} },60); } else card('title'); music('jycave'); last=0; if(!raf) raf=requestAnimationFrame(loop); requestAnimationFrame(size); };
  const close=()=>{ const v=V(); if(!v||v.hidden) return; v.hidden=true; if(raf) cancelAnimationFrame(raf); raf=0; G=null; CS=null; rp=null; mode='title'; paused=false; logOpen=false; cardK='';
    try{ if(typeof bgmBack==='function') bgmBack(['jycave','jyfight']); }catch(e){} if(UI.emit) UI.emit('tower'); };

  /* ── 개발 훅(ui/screens/janyeol-dev.js · 개발 칸 jy:1 · ?jydev일 때만 돈다) ── */
  const devOn=()=>{ try{ if(UI.store&&UI.store.get('dev').jy===1) return true; }catch(e){} try{ return typeof BOOTQ!=='undefined'&&!!BOOTQ.jydev; }catch(e){ return false; } };
  let drawHooks=[], devPatch=[];
  const clone=o=>JSON.parse(JSON.stringify(o));
  const setPath=(o,path,v)=>{ const ps=String(path).split('.'); for(let i=0;i<ps.length-1;i++){ if(!o||typeof o[ps[i]]!=='object') return false; o=o[ps[i]]; } const l=ps[ps.length-1]; if(!o||!(l in o)||typeof o[l]!=='number') return false; o[l]=v; return true; };
  const BEATS=[['title','제목'],['intro','컷신 처음'],['intro:prayer','기도'],['intro:threads','실'],['intro:escape','도망'],['intro:plea','이벨의 부탁'],['intro:take_sword','대검'],['intro:ember','잔불'],['fight_start','전투 앞'],['fight','전투'],['win','끝 컷신'],['win:smile','요르의 웃음'],['win:embers','불티'],['next','다음!'],['end','끝 카드'],['down','쓰러짐']];
  const jump=k=>{ if(V().hidden) open(); if(!unlocked()) return false; cardHide(); paused=false; logShow(false); csDrop(); quiet(); rp=null; if(typeof k==='number') k=(BEATS[k]||[])[0]; const [key,at]=String(k).split(':');
    if(key==='title'){ G=null; mode='title'; card('title'); return true; } if(key==='fight'){ stars=[]; toFight(1); return true; }
    if(key==='end'){ endReplay(); skip(); if(CS) skip(); return true; } if(key==='down'){ begin(1,{noTitle:1,burn0:0}); G.done=1; G.down=1; downed(); return true; }
    if(key==='win'||key==='next') endReplay(); else if(key==='intro') story(); else if(key==='fight_start') toFight(0); else return false;
    if(key==='next') skip(); if(at&&CS){ for(let i=CS.i+1;i<CS.L.length;i++){ const l=CS.L[i]; if(l&&l.cut===at){ CS.i=i-1; next(); return true; } if(l&&l.cut) mark(l,1); } } return true; };
  const dev2={ onDraw(fn){ if(typeof fn!=='function') return ()=>{}; drawHooks.push(fn); return ()=>{ drawHooks=drawHooks.filter(f=>f!==fn); }; },
    setN(path,val){ if(!devOn()||!Number.isFinite(+val)) return false; const t=clone(JY.N); if(!setPath(t,path,+val)) return false; devPatch=devPatch.filter(p=>p[0]!==String(path)); devPatch.push([String(path),+val]); return true; },
    getN(){ const n=clone(lastG&&lastG.n||JY.N); for(const [p,v] of devPatch) setPath(n,p,v); return n; }, resetN(){ devPatch=[]; },
    beats(){ return BEATS.map(b=>({k:b[0],label:b[1]})); }, jump,
    /* 기록을 진짜 그림으로 다시 돌린다(speed 배속). 선택지도 기록대로 고른다 */
    replay(r,speed){ if(!r||typeof JY.recDecode!=='function') return false; if(V().hidden) open(); if(!unlocked()) return false; cardHide(); logShow(false); csDrop();
      const o=r.o||{}; begin(o.retry?1:0,{seed:r.seed>>>0,burn0:+o.burn0||0,assist:r.assist||null,noTitle:1,rp:{M:JY.recDecode(r.inputs),i:0,sp:clamp(+speed||1,.25,8)}}); return true; } };
  UI.jy={ open, close, isOpen:()=>!V().hidden,
    back:()=>{ if(logOpen){ logShow(false); return; }
      if(cardK){ if(cardK==='pause'){ pause(false); return; } if(['opts','assist','ctl','chap'].includes(cardK)){ back1(); return; } if(cardK==='down') return; close(); return; }
      if(mode==='fight'||mode==='cho'){ pause(true); return; }
      if(mode==='cut'&&CS){ if(!CS.noSkip){ escHeld=1; holdT=0; } return; } close(); },
    info:()=>({clear:M.clear,best:M.best,seen:M.seen,ok:M.ok}),
    /* 마지막 전투의 입력 기록(JY.replay로 다시 돌릴 수 있다) */
    record:()=>{ if(!lastG||typeof JY.record!=='function') return null; try{ return JY.record(lastG); }catch(e){ return null; } },
    dev:dev2,
    /* 점검용(tools): 지금 상태 */
    peek:()=>({mode,paused,dev,card:cardK,log:logOpen,VW,VH,scale:sc,z:vt.z,G:G?{t:G.t,heat:G.heat,stage:G.stage,burn:G.burn,sev:G.u.sev,knot:G.knot,talkOk:G.talkOk,cho:G.cho||null,done:G.done,win:G.win,ux:G.u.x,yx:G.y.x,yst:G.y.st,ust:G.u.st,think:!!G.think,thinkTalk:thkT>0,arrows:G.arrows.map(a=>[a.x,a.d,a.passed])}:null,
      line:CS?CS.i:-1,cs:CS?{n:CS.L.length,wait:!!CS.wait,auto:!!CS.auto}:null,choice:mode==='cho'?chosen.slice():null,replay:!!rp,
      perf:{fps:perf.fps,draw:+perf.drawMs.toFixed(2),drawMs:+perf.drawMs.toFixed(2),step:+perf.stepMs.toFixed(3),n:perf.steps,backing:VW+'x'+VH}}) };
})();
