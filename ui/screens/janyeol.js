/* 잔열 화면(UI.jy · 맛보기 판): 모험 탭의 「잔열」 카드 → 창 #jyv 하나에서 제목 → 컷신 → 요르와의 전투 → 끝 컷신 → 맛보기 끝 카드.
   셈은 game/janyeol.js(JY)가 하고, 대사는 game/janyeol-data.js(JY.TXT · JY.CHO), 도트는 ui/data/janyeol-spr.js(UI.jySpr)에서 읽는다. 셋 중 무엇이 없어도 대신 글 · 네모로 돈다.
   그리기: 낮은 해상도(320×180)의 버퍼에 옆에서 본 굴을 그린 뒤 정수 배로 키워 붙인다. 셈은 1초에 60걸음, 그림은 걸음 사이를 메워 120장까지(설정 「장면 수」 OPT.cap).
   조작: ←→ · A D 이동 · J · Z 공격 · K · X · Space 구르기 · E 말하기 · 1~3 말 고르기 · Enter 대사 넘기기 · P · Esc 일시정지(Esc는 ui/bridge.js의 뒤로가 UI.jy.back을 부른다).
   터치: 아래 버튼(◀ ▶ · 말하기 · 구르기 · 공격) · 게임패드: 왼쪽 스틱 · 십자 · A 공격 · B 구르기 · Y 말하기 · Start 일시정지.
   저장 칸 aetherJanyeol(본 이야기 · 클리어 · 최고 기록 · 도전 수). 혼자서만 한다. 모양은 ui/janyeol.css */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||typeof JY==='undefined'||!JY.newFight||UI.jy) return;
  const $=id=>document.getElementById(id), h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const later=e=>setTimeout(()=>{ throw e; },0);
  const auto=()=>typeof BOOTQ!=='undefined'&&!!BOOTQ.auto;
  const snd=(k,a)=>{ try{ if(typeof sfx==='function') sfx(k,a); }catch(e){} };
  const sndP=(k,p)=>{ try{ if(typeof sfxPan==='function') sfxPan(k,0,p); else snd(k); }catch(e){} };
  const music=id=>{ try{ if(typeof bgmPlay==='function'&&!auto()&&OPT.bgf!==0) bgmPlay(id); }catch(e){} };
  const rm=()=>document.body.classList.contains('rm');
  const N=JY.N, VH=180, FL=N.floor, KEY='aetherJanyeol';
  const T=k=>JY.txt(k), C=k=>JY.cho(k);
  const mmss=s=>{ s=Math.max(0,Math.round(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };

  /* ── 저장 ── */
  const load=()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} const n=(v,mx)=>Number.isFinite(v)&&v>=0?Math.min(mx,Math.floor(v)):0;
    if(!o||typeof o!=='object'||Array.isArray(o)) o={}; return {v:1,ok:o.ok?1:0,seen:o.seen?1:0,clear:n(o.clear,1e6),best:n(o.best,36e4),tries:n(o.tries,1e7)}; };
  let M=load();
  /* 잠금: 아직 만드는 중인 모드라 코드를 넣은 사람만 한다. 원문은 두지 않고 암호값(보상 코드와 같은 codeKey)만 둔다 */
  const LOCKH='de201852300224f8b94353fb', unlocked=()=>!!M.ok;
  const tryKey=v=>{ try{ if(typeof codeKey==='function'&&codeKey(v)===LOCKH){ M.ok=1; save(); return true; } }catch(e){} return false; };
  const save=()=>{ if(typeof PFLOCK!=='undefined'&&PFLOCK) return; try{ localStorage.setItem(KEY,JSON.stringify(M)); }catch(e){} };

  /* ── 도트 그림(UI.jySpr) · 없으면 네모 ── */
  const PH={ulan:[32,40,'#5b4a44'],ibel:[20,28,'#a8744a'],yor:[30,40,'#4f5a44'],mira:[28,42,'#5a4a5a'],dorn:[32,40,'#4a5060'],fei:[22,30,'#5a5446'],boss:[30,44,'#4a4048'],priest:[30,14,'#2a2030'],rift:[16,20,'#2a0a40'],arrow:[14,3,'#cfc8d8'],ember:[2,2,'#ff9a4a'],knot:[5,5,'#ff5a2a'],blade:[6,6,'#ff7a3a'],cave:[32,32,'#1a1420'],mine:[24,16,'#3a2a20'],torch:[6,12,'#ffb04a']};
  const phOf=n=>PH[n.split('_')[0]]||(n==='blade_glow'?PH.blade:n==='cave_back'||n==='cave_floor'?PH.cave:n==='mine_cart'?PH.mine:n==='torch_wall'?PH.torch:[12,12,'#555']);
  const cache={};
  const spr=n=>{ const D=UI.jySpr,S=D&&D.S&&D.S[n]; if(!S||!Array.isArray(S.f)||!S.f.length) return null; const c=cache[n]; if(c&&c.S===S) return c;
    const pal=Object.assign({},D.pal||{},S.pal||{}),fr=[];
    for(const rows of S.f){ if(!Array.isArray(rows)||!rows.length) continue; const w=S.w||rows[0].length,hh=S.h||rows.length,a=document.createElement('canvas'),b=document.createElement('canvas'); a.width=b.width=w; a.height=b.height=hh;
      const x=a.getContext('2d'),y=b.getContext('2d'),im=x.createImageData(w,hh),D2=im.data;
      rows.forEach((r,py)=>{ if(typeof r!=='string') return; for(let i=0;i<r.length&&i<w;i++){ const ch=r[i]; if(ch==='.'||ch===' ') continue; const col=pal[ch]; if(!col||col.length<7) continue; const o=(py*w+i)*4; D2[o]=parseInt(col.slice(1,3),16); D2[o+1]=parseInt(col.slice(3,5),16); D2[o+2]=parseInt(col.slice(5,7),16); D2[o+3]=col.length>=9?parseInt(col.slice(7,9),16):255; } });
      x.putImageData(im,0,0); y.translate(w,0); y.scale(-1,1); y.drawImage(a,0,0); fr.push({n:a,m:b}); }
    if(!fr.length) return null; return cache[n]={S,fr,w:fr[0].n.width,h:fr[0].n.height,ax:S.ax!=null?S.ax:fr[0].n.width>>1,ay:S.ay!=null?S.ay:fr[0].n.height,fps:S.fps||4}; };
  /* 그림 하나: 발 가운데(x, y) 기준 · face -1이면 거울 · fi 장 번호(없으면 시간으로) */
  let X=null, now=0;
  const put=(n,x,y,face,fi,al)=>{ const s=spr(n); x=Math.round(x); y=Math.round(y); if(al!=null) X.globalAlpha=al;
    if(s){ const f=s.fr[fiOf(s,fi)]; if(face<0) X.drawImage(f.m,x-(s.w-s.ax),y-s.ay); else X.drawImage(f.n,x-s.ax,y-s.ay); }
    else { const p=phOf(n); X.fillStyle=p[2]; X.fillRect(x-(p[0]>>1),y-p[1],p[0],p[1]); X.fillStyle='rgba(0,0,0,.35)'; X.fillRect(x-(p[0]>>1),y-p[1],p[0],2); }
    if(al!=null) X.globalAlpha=1; return s; };
  const nfr=n=>{ const s=spr(n); return s?s.fr.length:1; };
  const fiOf=(s,fi)=>fi==null?Math.floor(now*s.fps)%s.fr.length:Math.max(0,Math.min(s.fr.length-1,fi|0));
  /* 그림에 적힌 자리(tip 검 끝 · wrist 손목 · flame 불 · heart 가슴 · head 화살촉)를 화면 자리로. 없으면 null */
  const pt=(n,key,fi,x,y,face)=>{ const s=spr(n),A=s&&s.S[key]; if(!Array.isArray(A)||!A.length) return null; const q=Array.isArray(A[0])?A[Math.min(A.length-1,fiOf(s,fi))]:A; return [x+(q[0]-s.ax)*(face<0?-1:1),y+(q[1]-s.ay)]; };
  const has=n=>!!spr(n);

  /* ── 창 ── */
  { const d=document.createElement('div'); d.className='overlay jy'; d.id='jyv'; d.hidden=true; d.setAttribute('role','dialog'); d.setAttribute('aria-label','잔열');
    d.innerHTML=UI.h`<div class="jy-stage" id="jy-stage"><canvas id="jy-cv" aria-hidden="true"></canvas>
      <div class="jy-view" id="jy-view"><i class="jy-lb t"></i><i class="jy-lb b"></i>
        <div class="jy-hud" id="jy-hud" hidden>
          <div class="jy-heat" id="jy-heat" data-s="0"><span class="jy-hl">잔열</span><i class="jy-hb"><u id="jy-hf"></u><s style="left:${N.heat.st[1]+'%'}"></s><s style="left:${N.heat.st[2]+'%'}"></s><em style="left:${N.heat.cap+'%'}"></em></i><b id="jy-hn"></b></div>
          <div class="jy-burn" id="jy-burn" hidden><span>매듭</span><i><u id="jy-bf"></u></i><b id="jy-bn">0%</b></div>
          <div class="jy-body" id="jy-bodyst"><span data-p="arm">왼팔</span><span data-p="ear">왼쪽 귀</span></div>
          <small class="jy-time" id="jy-time"></small>
          <button type="button" class="jy-pzb" data-jy="pause" aria-label="일시정지(Esc)">${ic('pause')}</button></div>
        <p class="jy-hint" id="jy-hint" hidden></p>
        <div class="jy-bub" id="jy-bub" hidden><b></b><span></span></div>
        <p class="jy-think" id="jy-think" hidden></p>
        <p class="jy-line" id="jy-line" hidden><b></b><span></span></p>
        <button type="button" class="jy-tp" id="jy-tp" data-jy="talk" hidden><b>말하기</b><kbd>E</kbd></button>
        <div class="jy-sub" id="jy-sub" hidden><b></b><p></p><small>Enter</small></div>
        <button type="button" class="ghost jy-skip" id="jy-skip" data-jy="skip" hidden>건너뛰기</button>
        <div class="jy-cho" id="jy-cho" hidden></div>
        <div class="jy-card" id="jy-card" hidden></div></div></div>
      <div class="jy-pad" id="jy-pad"><div class="jy-pl"><button type="button" data-jyb="l" aria-label="왼쪽">◀</button><button type="button" data-jyb="r" aria-label="오른쪽">▶</button></div>
        <div class="jy-pr"><button type="button" data-jyb="talk" class="talk" id="jy-b-talk">말하기</button><button type="button" data-jyb="roll">구르기</button><button type="button" data-jyb="atk" class="atk">공격</button></div></div>`;
    document.body.appendChild(d); }
  const V=()=>$('jyv');

  /* ── 상태 ── */
  let VW=320, mode='title', paused=false, G=null, raf=0, last=0, acc=0, ft=0, cv=null, cx=null, buf=null, bx=null, lit=null, lx=null, rect={x:0,y:0,s:1,cs:1};
  let camX=40, camT=40, shake=0, FX=[], stars=[], cut={k:'cave',t0:0,thr:0,dark:0,flash:0,big:0}, scene='cave', winT=0, downT=0, prev=null;
  const inp={l:0,r:0,atk:0,roll:0,talk:0}, keys={}, pad={l:0,r:0,b:[]};
  let CS=null;   /* 컷신: {L 줄, i, t0, done, then, open} */
  let lineQ=[], lineT=0, bubQ=[], bubT=0, thinkT=0, hintK='';
  const putTxt=(el,s,t)=>{ if(!el) return; const b=el.querySelector('b'),p=el.querySelector('span,p'); if(b) b.textContent=s; if(p) p.textContent=t; };
  const who=s=>s==='울란*'?'':s;   /* 울란의 속말은 이름 없이 기울여 쓴다 */

  /* ── 크기: 버퍼(320×180)를 정수 배로(정수로 내리면 90% 밑으로 작아질 때는 소수 배로 채운다) ── */
  const size=()=>{ const st=$('jy-stage'); if(!cv||!st) return; const r=st.getBoundingClientRect(),dpr=Math.min(3,window.devicePixelRatio||1); cv.width=Math.max(2,Math.round(r.width*dpr)); cv.height=Math.max(2,Math.round(r.height*dpr));
    /* 세로 화면: 무대가 높으면 보이는 폭을 줄여(200~320) 그림을 크게 */
    const nv=Math.max(200,Math.min(320,Math.round(VH*r.width/Math.max(1,r.height)))); if(nv!==VW){ VW=nv; if(buf){ buf.width=VW; bx=buf.getContext('2d'); bx.imageSmoothingEnabled=false; } lit=null; }
    const f=Math.min(cv.width/VW,cv.height/VH),fl=Math.floor(f+1e-6),s=fl>=1&&fl/f>=.9?fl:f,w=VW*s,hh=VH*s; rect={x:Math.round((cv.width-w)/2),y:Math.round((cv.height-hh)/2),s,cs:s/dpr};
    const v=$('jy-view'); if(v){ v.style.left=rect.x/dpr+'px'; v.style.top=rect.y/dpr+'px'; v.style.width=w/dpr+'px'; v.style.height=hh/dpr+'px'; v.style.setProperty('--u',(w/dpr/VW).toFixed(3)); } };

  /* ── 빛 · 입자 ── */
  const hsh=(a,b)=>{ let x=Math.imul(a|0,374761393)+Math.imul(b|0,668265263); x=Math.imul(x^x>>>13,1274126177); return ((x^x>>>16)>>>0)/4294967296; };
  const flick=i=>.82+.1*Math.sin(now*11+i*2.3)+.08*Math.sin(now*23.7+i*5.1);
  const part=(x,y,vx,vy,T,c,k)=>{ if(FX.length>(rm()?60:260)) return; FX.push({x,y,vx,vy,t:0,T,c,k:k||0}); };
  const R=UI.rand?()=>UI.rand():(()=>{ let z=7; return ()=>(z=(z*1103515245+12345)>>>0)/4294967296; })();

  /* ── 장면 자리(월드 x) ── */
  const P={ibel:30,mira:150,boss:206,dorn:266,fei:334,rift:[206,58],torch:[22,118,232,322,390],cart:52};
  const BP=.86;   /* 뒤 줄(멈춘 단원 · 균열)의 시차 */
  const sx=(x,p)=>x-camX*(p==null?1:p);
  const KNOT={mira:[6,-14],dorn:[2,-30],fei:[0,-20],boss:[0,-26]};   /* 다음 장의 매듭 자리(맛보기에서는 실만 이어 둔다) */

  /* 실: 균열에서 x2,y2까지 늘어진 검은 실(점으로 찍는다) */
  const thread=(x1,y1,x2,y2,amt,seed,col)=>{ const L=Math.hypot(x2-x1,y2-y1),n=Math.max(4,Math.floor(L*amt)),sag=Math.min(18,L*.12),sw=Math.sin(now*1.3+seed)*2;
    for(let i=0;i<=n;i++){ const t=i/Math.max(1,Math.floor(L)),q=t*(1-t)*4; if(t>amt) break; const x=x1+(x2-x1)*t+sw*q,y=y1+(y2-y1)*t+sag*q; X.fillStyle=col||((i+seed*3)%7===0?'#6b3aa0':'#07040b'); X.fillRect(Math.round(x),Math.round(y),1,1); } };

  /* ── 그리기 ── */
  const drawBack=()=>{ X.fillStyle='#0d0a12'; X.fillRect(0,0,VW,VH);
    /* 뒷벽(시차 .5) */
    const bw=spr('cave_back'),p=.5,ox=-Math.round(camX*p)%32;
    if(bw){ for(let y=0;y<FL;y+=32) for(let x=ox-32;x<VW+32;x+=32) X.drawImage(bw.fr[0].n,x,y); }
    else { for(let y=0;y<FL;y+=8) for(let x=ox-32;x<VW+32;x+=8){ const v=hsh(Math.floor((x-ox)/8)+Math.floor(camX*p/8),y/8); X.fillStyle=v<.33?'#15101c':v<.66?'#120e18':'#191320'; X.fillRect(x,y,8,8); } }
    /* 천장 쪽 어둠 · 불티 별 */
    const g=X.createLinearGradient(0,0,0,70); g.addColorStop(0,'rgba(5,3,9,.85)'); g.addColorStop(1,'rgba(5,3,9,0)'); X.fillStyle=g; X.fillRect(0,0,VW,70);
    for(const s of stars){ const a=.55+.45*Math.sin(now*2+s.p); X.fillStyle='rgba(255,'+(140+(s.p*40|0)%60)+',70,'+a.toFixed(2)+')'; X.fillRect(Math.round(sx(s.x,.5)),s.y,1,1); if(a>.9){ X.fillStyle='rgba(255,180,90,.35)'; X.fillRect(Math.round(sx(s.x,.5))-1,s.y,3,1); X.fillRect(Math.round(sx(s.x,.5)),s.y-1,1,3); } }
    /* 횃불(시차 .7) */
    P.torch.forEach((t,i)=>{ const x=sx(t,.7); if(x<-10||x>VW+10) return; put('torch_wall',x,86,1); });
    /* 광차 · 균열 · 멈춘 단원 */
    put('mine_cart',sx(P.cart,BP),FL-6,-1,0,.8);
    const rx=sx(P.rift[0],BP),ry=P.rift[1];
    if(cut.prayer) put('priest_down',sx(P.boss+30,BP),FL-6,-1,0,.9);
    const fig=[['mira_still',P.mira,1],['boss_still',P.boss,1],['dorn_still',P.dorn,-1],['fei_still',P.fei,-1]];
    for(const [n,x,f] of fig) put(n,sx(x,BP),FL-6,f,0,.92);
    /* 균열과 실 */
    const ra=.5+.5*Math.sin(now*3); X.fillStyle='rgba(120,40,200,'+(.08+.06*ra).toFixed(3)+')'; X.fillRect(rx-14,ry-14,28,28);
    put('rift',rx,ry,1);
    if(cut.thr>0){ const k={mira:P.mira,boss:P.boss,dorn:P.dorn,fei:P.fei}; let i=0; for(const m in k){ const o=KNOT[m],hp=m==='boss'?pt('boss_still','heart',0,sx(k[m],BP),FL-6,1):null; thread(rx,ry,hp?hp[0]:sx(k[m],BP)+o[0],hp?hp[1]:FL-6+o[1],cut.thr,i++); } }
    /* 뒤 줄을 안개로 한 겹 누른다 */
    X.fillStyle='rgba(13,10,18,.28)'; X.fillRect(0,0,VW,FL);
    /* 바닥 */
    const fl=spr('cave_floor'); if(fl){ const o=-Math.round(camX)%32; for(let x=o-32;x<VW+32;x+=32) X.drawImage(fl.fr[0].n,x,FL); }
    else { X.fillStyle='#1c1622'; X.fillRect(0,FL,VW,VH-FL); X.fillStyle='#2a2230'; X.fillRect(0,FL,VW,1); for(let x=-Math.round(camX)%12;x<VW;x+=12){ X.fillStyle='#16111b'; X.fillRect(x,FL+4+(hsh(x+Math.round(camX),3)*8|0),5,1); } } };
  const cracks=()=>{ if(!G) return; for(const c of G.cracks){ const x=Math.round(sx(c.x)),age=G.t-c.t,a=age<.15?1:.75; X.fillStyle='rgba(4,2,8,'+a+')'; X.fillRect(x-18,FL+3,36,1); X.fillStyle='rgba(214,220,255,'+(a*.8).toFixed(2)+')'; X.fillRect(x-17,FL+2,34,1); if(age<.25){ X.fillStyle='rgba(255,255,255,.8)'; X.fillRect(x-20,FL+1,40,1); } } };
  /* 울란의 그림 이름과 장 */
  const ulanPose=()=>{ const u=G?G.u:{st:'idle',arm:1},a=u.arm?'':'1';
    if(mode==='cho'||(CS&&CS.talk)) return ['ulan_talk',0];
    if(G&&G.win) return [has('ulan_idle'+a)?'ulan_idle'+a:'ulan_idle',null]; if(u.st==='down') return ['ulan_down',0]; if(u.st==='hit') return ['ulan_hit',0];
    if(u.st==='roll') return ['ulan_roll',Math.floor((1-u.sT/N.u.roll.t)*nfr('ulan_roll'))];
    if(u.st==='atk'){ const A=u.arm?N.u.atk:N.u.atk1,n='ulan_atk'+(u.arm?'':'1'); return [n,Math.floor((1-u.sT/A.t)*nfr(n))]; }
    if(u.st==='walk') return [has('ulan_walk'+a)?'ulan_walk'+a:'ulan_walk',null];
    return [has('ulan_idle'+a)?'ulan_idle'+a:'ulan_idle',null]; };
  /* 검 끝(그림의 tip이 있으면 그것, 없으면 대강) */
  const tipOf=(n,fi,x,face)=>{ const p=pt(n,'tip',fi,x,FL,face); let tx,ty; if(p){ tx=p[0]; ty=p[1]; } else { const s=spr(n),k=/atk/.test(n)?(fi|0)/Math.max(1,(s?s.fr.length:3)-1):-1; tx=x+(k<0?16:6+16*k)*face; ty=FL+(k<0?-8:-34+30*k); }
    if(G&&G.u.droop>0&&!/atk/.test(n)) ty+=4; return [tx,ty]; };
  const yorPose=()=>{ const y=G?G.y:{st:'idle'}; if(cut.smile) return ['yor_smile',0]; if(y.st==='draw') return ['yor_draw',Math.floor((1-y.sT/(G.u.ear?N.yor.draw:N.yor.draw1))*nfr('yor_draw'))]; if(y.st==='shoot') return ['yor_shoot',null]; return ['yor_idle',null]; };

  const drawFore=al=>{ const u=G?G.u:null,y=G?G.y:null,ux=G?lerp(prev&&prev.ux,u.x,al):cut.ux||96,yx=G?lerp(prev&&prev.yx,y.x,al):N.yor.x0;
    /* 이벨 */
    if(!cut.big){ const ib=sx(P.ibel); put(bubQ.length||bubT>0?'ibel_shout':'ibel_idle',ib,FL,1); }
    /* 요르 */
    if(!cut.gone&&cut.yor!==0){ const [yn,yf]=yorPose(),yy=FL-(y?y.hop|0:0),face=y?y.face:-1,fx=sx(yx)+(y&&y.fl>0?face*-1:0);
      const fade=cut.fadeY!=null?cut.fadeY:1; put(yn,fx,yy,face,yf,fade);
      /* 매듭(오른쪽 손목) · 실 */
      const wp=pt(yn,'wrist',yf,fx,yy,face),kx=wp?wp[0]:fx+face*7,ky=wp?wp[1]:yy-21,rx=sx(P.rift[0],BP),ry=P.rift[1];
      if(cut.thr>0&&!cut.snap) thread(rx,ry,kx,ky,cut.thr,9);
      if(G&&G.knot&&!cut.snap){ const pul=.6+.4*Math.sin(now*8); X.fillStyle='rgba(255,110,40,'+(.18*pul).toFixed(3)+')'; X.fillRect(kx-4,ky-4,9,9); put('knot',kx,ky,1,Math.min(2,Math.floor(G.burn/34))); } }
    /* 울란 */
    if(cut.ulan!==0){ const [un,uf]=ulanPose(),face=u?u.face:1,x=sx(ux),blink=u&&u.inv>0&&u.st!=='hit'&&Math.floor(now*20)%2; put(un,x,FL,face,uf,blink?.45:1);
      const st=G?G.stage:cut.ember?1:0; if(st>0||cut.ember){ const [tx,ty]=tipOf(un,uf,x,face); put('blade_glow',tx,ty,face,Math.min(2,st)); if(R()<(st>=2?.5:st>=1?.22:.05)*(rm()?.3:1)) part(tx+camX,ty,(R()-.5)*8,-10-R()*16,.8+R()*.8,R()<.5?'#ff9a4a':'#ffd27a'); } } };
  const lerp=(a,b,t)=>a==null?b:a+(b-a)*t;

  const drawArrows=al=>{ if(!G) return; const y=G.y,bx2=sx(lerp(prev&&prev.yx,y.x,al))+y.face*8,by=FL-N.arrow.h-(y.hop|0);
    for(const a of G.arrows){ const px=prev&&prev.ar?prev.ar.get(a):null,x=sx(lerp(px,a.x,al)); if(!a.passed){ for(let i=0,L=Math.abs(x-bx2);i<L;i+=2) if((i>>1)%5!==2){ X.fillStyle='#08040c'; X.fillRect(Math.round(Math.min(x,bx2)+i),by+((i>>3)%2),1,1); } }
      put('arrow',x,FL-N.arrow.h,a.d,0); }
    /* 예고: 시위를 당기는 동안 조준선 · 화면 가장자리 표시(귀가 끊기면 왼쪽의 것이 사라진다) */
    if(y.st==='draw'){ const T=G.u.ear?N.yor.draw:N.yor.draw1,k=1-y.sT/T,left=y.x<G.u.x,deaf=!G.u.ear&&left;
      if(!deaf){ const a=(.15+.6*k)*(k>.75&&Math.floor(now*16)%2?1.4:1),x0=bx2,x1=sx(G.u.x); X.fillStyle='rgba(190,120,255,'+Math.min(.9,a).toFixed(2)+')'; for(let x=Math.min(x0,x1);x<Math.max(x0,x1);x+=3) X.fillRect(Math.round(x),by,2,1);
        X.fillStyle='#ffdf6a'; const ex=Math.round(sx(y.x)),ey=FL-46-(y.hop|0); X.fillRect(ex,ey,1,4); X.fillRect(ex,ey+5,1,1);
        const edge=left?2:VW-4; X.fillStyle='rgba(255,220,110,'+(.4+.5*k).toFixed(2)+')'; for(let i=0;i<5;i++) X.fillRect(edge+(left?i>>1:-(i>>1)),FL-30+i*2-4,2,1); } } };

  const drawFx=dt=>{ for(const f of FX){ f.t+=dt; f.x+=f.vx*dt; f.y+=f.vy*dt; if(f.k===1) f.vy+=60*dt; if(f.k===2){ f.vy*=.985; f.vx+=Math.sin(now*2+f.T*9)*2*dt; }
      const a=Math.max(0,1-f.t/f.T),x=Math.round(f.x-camX),y=Math.round(f.y); X.globalAlpha=f.k===3?Math.min(1,a*1.5):a; X.fillStyle=f.c; X.fillRect(x,y,f.k===3?2:1,1); }
    X.globalAlpha=1; FX=FX.filter(f=>f.t<f.T&&f.y>-4); };

  /* 빛: 어둠 한 겹에 횃불 · 이벨의 횃불 · 검 끝 · 균열 자리를 뚫는다 */
  const light=()=>{ if(!lit){ lit=document.createElement('canvas'); lit.width=VW; lit.height=VH; lx=lit.getContext('2d'); }
    const d=(G&&G.u.droop>0?.08:0)+(cut.dark||0)*.5; lx.globalCompositeOperation='source-over'; lx.clearRect(0,0,VW,VH); lx.fillStyle='rgba(4,2,9,'+Math.min(.92,.5+d).toFixed(2)+')'; lx.fillRect(0,0,VW,VH);
    lx.globalCompositeOperation='destination-out';
    const hole=(x,y,r,a)=>{ const g=lx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,'rgba(0,0,0,'+a+')'); g.addColorStop(1,'rgba(0,0,0,0)'); lx.fillStyle=g; lx.fillRect(x-r,y-r,r*2,r*2); };
    P.torch.forEach((t,i)=>hole(sx(t,.7),70,46*flick(i),.85)); { const f=pt('ibel_idle','flame',0,sx(P.ibel),FL,1); hole(f?f[0]:sx(P.ibel)+5,f?f[1]:FL-24,34*flick(7),.8); } hole(sx(P.rift[0],BP),P.rift[1],22,.5);
    if(G||cut.ember){ const st=G?G.stage:1,u=G?G.u:{x:cut.ux||96}; hole(sx(u.x),FL-20,26+st*14,.55+st*.15); hole(sx(G?G.y.x:N.yor.x0),FL-20,22,.35); }
    else hole(sx(cut.ux||96),FL-20,24,.4);
    X.drawImage(lit,0,0);
    X.globalCompositeOperation='lighter'; P.torch.forEach((t,i)=>{ const x=sx(t,.7),g=X.createRadialGradient(x,70,0,x,70,30); g.addColorStop(0,'rgba(255,140,50,'+(.16*flick(i)).toFixed(3)+')'); g.addColorStop(1,'rgba(255,140,50,0)'); X.fillStyle=g; X.fillRect(x-30,40,60,60); });
    if(G&&G.stage>0){ const x=sx(G.u.x),g=X.createRadialGradient(x,FL-22,0,x,FL-22,40); g.addColorStop(0,'rgba(255,90,30,'+(.1*G.stage).toFixed(2)+')'); g.addColorStop(1,'rgba(255,90,30,0)'); X.fillStyle=g; X.fillRect(x-40,FL-62,80,80); }
    X.globalCompositeOperation='source-over'; };

  const draw=(dt,al)=>{ X=bx; const sh=rm()?0:shake; X.save(); if(sh>0) X.translate(Math.round((R()-.5)*sh*14),Math.round((R()-.5)*sh*8));
    if(cut.big){ /* 이벨의 부탁: 가까이 */ X.fillStyle='#09060d'; X.fillRect(0,0,VW,VH); const g=X.createRadialGradient(VW/2,100,0,VW/2,100,90); g.addColorStop(0,'rgba(255,150,60,.25)'); g.addColorStop(1,'rgba(255,150,60,0)'); X.fillStyle=g; X.fillRect(0,0,VW,VH);
      X.save(); X.translate(VW/2,150); X.scale(3,3); put('ibel_idle',0,0,1); X.restore(); }
    else { drawBack(); cracks(); drawFore(al); drawArrows(al); drawFx(dt); light(); }
    X.restore();
    if(G&&G.u.droop>0){ X.fillStyle='rgba(40,20,70,'+(.22*G.u.droop/N.desp.droop).toFixed(3)+')'; X.fillRect(0,0,VW,VH); }
    if(cut.flash>0){ X.fillStyle='rgba(255,255,255,'+Math.min(1,cut.flash).toFixed(2)+')'; X.fillRect(0,0,VW,VH); cut.flash=Math.max(0,cut.flash-dt*1.6); }
    if(cut.fade>0){ X.fillStyle='rgba(0,0,0,'+Math.min(1,cut.fade).toFixed(2)+')'; X.fillRect(0,0,VW,VH); }
    /* 화면에 붙인다 */
    cx.imageSmoothingEnabled=false; cx.fillStyle='#050308'; cx.fillRect(0,0,cv.width,cv.height); cx.drawImage(buf,0,0,VW,VH,rect.x,rect.y,VW*rect.s,VH*rect.s); };

  /* ── 컷신 ── */
  const BEAT={
    cave:()=>{ Object.assign(cut,{thr:0,prayer:0,dark:.2,big:0,ulan:1,ember:0,ux:70,fade:0}); camT=12; },
    prayer:()=>{ cut.prayer=1; cut.dark=.35; snd('jyDesp'); },
    threads:()=>{ cut.thrGo=1; snd('dark'); },
    escape:()=>{ shake=.5; cut.dark=.7; cut.ux=40; snd('jySever'); },
    plea:()=>{ cut.big=1; },
    take_sword:()=>{ cut.big=0; cut.dark=.3; cut.ux=96; camT=24; snd('item'); },
    ember:()=>{ cut.ember=1; snd('jyHeat'); },
    shatter:()=>{ cut.flash=1.2; cut.snap=1; shake=.35; snd('jyShatter'); for(let i=0;i<40;i++) part(G?G.y.x+G.y.face*7:200,FL-21,(R()-.5)*90,(R()-.8)*70,.6+R()*.8,'#ffffff',1); },
    smile:()=>{ cut.smile=1; },
    embers:()=>{ cut.burnY=1; snd('jyEmber'); },
    card:()=>{} };
  const beat=id=>{ const f=BEAT[id]; if(f) try{ f(); }catch(e){ later(e); } };
  /* L: 줄 목록 · o.then 끝나면 · o.lb 위아래 띠 · o.talk 울란이 말하는 그림 */
  const play=(L,o)=>{ o=o||{}; CS={L:(L||[]).slice(),i:-1,t0:now,done:0,then:o.then,talk:o.talk,stopAt:o.stopAt,auto:o.auto}; mode='cut'; V().classList.toggle('cine',o.lb!==false); $('jy-skip').hidden=!!o.noSkip; $('jy-hud').hidden=!G||o.lb!==false; next(); };
  const next=()=>{ if(!CS) return; for(;;){ CS.i++; const l=CS.L[CS.i]; if(!l) return endCut(); if(l.cut){ if(CS.stopAt&&l.cut===CS.stopAt) return endCut(CS.L.slice(CS.i+1)); beat(l.cut); continue; } break; }
    CS.t0=now; const l=CS.L[CS.i],el=$('jy-sub'); el.hidden=false; el.classList.toggle('in',l.s==='울란*'); el.classList.toggle('nar',!l.s); el.querySelector('b').textContent=who(l.s); el.querySelector('p').textContent=''; if(l.s&&l.s!=='울란*') snd('page'); };
  const typed=()=>{ if(!CS) return 1; const l=CS.L[CS.i]; if(!l||!l.t) return 1; const n=Math.floor((now-CS.t0)*(rm()?400:38)); $('jy-sub').querySelector('p').textContent=l.t.slice(0,n);
    if(CS.auto&&now-CS.t0>l.t.length/38+1.4){ next(); return 0; } return n>=l.t.length; };   /* auto: 전투 중 대답은 다 찍히고 1.4초 뒤 저절로 넘어간다 */
  const adv=()=>{ if(mode!=='cut'||!CS) return; const l=CS.L[CS.i]; if(l&&l.t&&!typed()){ CS.t0=-1e9; typed(); return; } next(); };
  const endCut=rest=>{ const c=CS; CS=null; $('jy-sub').hidden=true; $('jy-skip').hidden=true; V().classList.remove('cine'); if(G&&!G.done) $('jy-hud').hidden=false; if(c&&c.then) c.then(rest||[]); };
  const skip=()=>{ if(!CS) return; for(let i=CS.i+1;i<CS.L.length;i++){ const l=CS.L[i]; if(l&&l.cut){ if(CS.stopAt&&l.cut===CS.stopAt){ const r=CS.L.slice(i+1); CS.i=CS.L.length; return endCut(r); } beat(l.cut); } } cut.flash=0; CS.i=CS.L.length; endCut(); };

  /* ── 한 판 ── */
  const hud=()=>{ if(!G) return; const hf=$('jy-hf'),hn=$('jy-hn'),he=$('jy-heat'); if(hf) hf.style.width=G.heat.toFixed(1)+'%'; if(he) he.dataset.s=String(G.stage); if(hn) hn.textContent=N.heat.names[G.stage];
    const b=$('jy-burn'); if(b){ b.hidden=!G.knot; const p=Math.round(100*G.burn/N.burn.max); $('jy-bf').style.width=p+'%'; $('jy-bn').textContent=p+'%'; }
    const bs=$('jy-bodyst'); if(bs) for(const s of bs.children){ const p=s.dataset.p; s.classList.toggle('cut',p==='arm'?!G.u.arm:!G.u.ear); }
    const t=$('jy-time'); if(t) t.textContent=mmss(G.t);
    const tp=$('jy-tp'),on=!!G.talkOk&&mode==='fight'; if(tp) tp.hidden=!on; const tb=$('jy-b-talk'); if(tb) tb.classList.toggle('on',on);
    const k=!G.knot?(G.u.sev?'':'roll'):G.stage<1?'talk':G.burn<N.burn.max*.25?'burn':''; if(k!==hintK){ hintK=k; const el=$('jy-hint'); el.hidden=!k; const tc=V().classList.contains('touch'); el.textContent=k==='roll'?'실 화살은 막을 수도 벨 수도 없다 · '+(tc?'구르기 버튼으로':'구르기(K · Space)로')+' 피한다':k==='talk'?'검이 식어 있다 · 요르가 화살을 챙길 때 다가가 '+(tc?'말하기':'말하기(E)'):k==='burn'?'달아오른 검으로 요르의 오른쪽 손목을 벤다':''; } };
  const say=(L,key)=>{ if(/^sever_/.test(key||'')){ lineQ=[]; bubQ=[]; lineT=0; bubT=0; } for(const l of L||[]){ if(!l||!l.t) continue; if(l.s==='이벨') bubQ.push(l.t); else lineQ.push({s:l.s,t:l.t,k:key}); } if(lineQ.length>6) lineQ=lineQ.filter((l,i)=>i>=lineQ.length-6||!/burn_hit|heat/.test(l.k)); };
  const lineTick=dt=>{ lineT-=dt; if(lineT<=0){ const el=$('jy-line'); const l=lineQ.shift(); if(l){ el.hidden=false; el.classList.toggle('in',l.s==='울란*'); putTxt(el,who(l.s),l.t); lineT=1.1+l.t.length*.045; } else el.hidden=true; }
    bubT-=dt; if(bubT<=0){ const el=$('jy-bub'),t=bubQ.shift(); if(t){ el.hidden=false; putTxt(el,'이벨',t); bubT=1.1+t.length*.045; snd('ui'); } else el.hidden=true; }
    { const el=$('jy-bub'); if(!el.hidden) el.style.left=Math.max(2,Math.min(70,(sx(P.ibel)/VW*100)))+'%'; }
    if(thinkT>0){ thinkT-=dt; if(thinkT<=0) $('jy-think').hidden=true; } };
  const onEv=()=>{ const u=G.u; for(const e of G.ev){ const k=e[0];
      if(k==='warn'){ const p=u.ear?Math.max(-.7,Math.min(.7,(G.y.x-u.x)/160)):1; sndP('jyWarn',p); }
      else if(k==='shoot') snd('jyShot');
      else if(k==='crack'){ snd('jyCrack'); for(let i=0;i<6;i++) part(e[1]+(R()-.5)*30,FL+1,(R()-.5)*20,-R()*20,.4,'#cfd6ff',1); }
      else if(k==='dodge'){}
      else if(k==='roll') snd('dash');
      else if(k==='swing') snd('swing');
      else if(k==='sever'){ snd('jySever'); shake=.35; cut.flash=.25; if(e[1]!=='down') for(let i=0;i<14;i++) part(e[2],FL-24,(R()-.5)*50,(R()-.5)*40,.5,'#1a0a28',1); }
      else if(k==='down'){ shake=.5; }
      else if(k==='clang'){ snd('jyCold'); for(let i=0;i<5;i++) part(e[1],FL-22,(R()-.5)*60,-R()*40,.3,'#e8e0d0',1); }
      else if(k==='cold'){ snd('jyCold'); for(let i=0;i<4;i++) part(e[1],FL-22,(R()-.5)*30,-R()*20,.5,'#7a6a80',2); }
      else if(k==='burn'){ snd('jyBurn'); shake=Math.max(shake,.08); const x=G.y.x+G.y.face*7; for(let i=0;i<10+e[2]*4;i++) part(x,FL-21,(R()-.5)*50,-10-R()*40,.5+R()*.6,R()<.4?'#ffe0a0':'#ff7a3a',R()<.5?2:1); for(let i=0;i<4;i++) part(x,FL-22,(R()-.5)*8,-8-R()*10,1.2,'#3a3040',2); }
      else if(k==='knot'){ snd('ok'); }
      else if(k==='desp'){ const L=T('despair'),l=L[e[1]]||L[0]; if(l){ const el=$('jy-think'); el.textContent=l.t; el.hidden=false; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); thinkT=2.6; } snd('jyDesp'); if(G.stage>=1&&!G.u.sev) say(T('heat_drop'),'heat'); }
      else if(k==='stage'){ if(e[2]>0){ snd('jyHeat'); say(T(e[1]>=2?'heat2':'heat1'),'heat'); for(let i=0;i<20;i++) part(G.u.x+G.u.face*14,FL-10,(R()-.5)*40,-20-R()*40,.8,'#ffb060',2); } }
      else if(k==='line') say((T(e[1])||[]).slice(e[1]==='burn_hit'?e[2]%Math.max(1,T(e[1]).length):0,e[1]==='burn_hit'?e[2]%Math.max(1,T(e[1]).length)+1:99),e[1]);
      else if(k==='cho'){ openCho(e[1]); }
      else if(k==='shatter'){ } } };
  const openCho=key=>{ mode='cho'; snd('jyTalk'); V().classList.add('cine'); const L=C(key),el=$('jy-cho'); $('jy-tp').hidden=true;
    el.innerHTML=UI.h`<p>${'요르에게 — 무슨 말을 할까'}</p>${L.map((c,i)=>h`<button type="button" data-jy="say" data-i="${String(i)}"><kbd>${String(i+1)}</kbd><span>${c.t}</span></button>`)}`; el.hidden=false; const b=el.querySelector('button'); if(b) try{ b.focus({preventScroll:true}); }catch(e){} };
  const pick=i=>{ if(mode!=='cho'||!G||!G.cho) return; const key=G.cho,c=C(key)[i]; if(!c) return; if(!JY.say(G,i)) return; $('jy-cho').hidden=true; onEv();
    play(c.reply,{lb:true,talk:1,noSkip:1,auto:1,then:()=>{ mode='fight'; last=0; hud(); }}); };

  const begin=retry=>{ M.tries++; save(); G=JY.newFight(Math.floor(R()*4294967296),{retry}); prev=null; acc=0; last=0; FX=[]; Object.assign(cut,{thr:1,prayer:1,dark:.25,big:0,ulan:1,ember:0,snap:0,smile:0,gone:0,fadeY:null,burnY:0,yor:1,fade:0,flash:0}); camX=camT=Math.max(0,Math.min(N.W-VW,(G.u.x+G.y.x)/2-VW/2));
    lineQ=[]; bubQ=[]; lineT=bubT=0; hintK='-'; winT=downT=0; ['jy-line','jy-bub','jy-think','jy-card','jy-cho'].forEach(id=>{ $(id).hidden=true; });
    $('jy-hud').hidden=false; mode='fight'; paused=false; V().classList.add('fight'); music('jyfight'); hud(); };
  const toFight=retry=>{ if(retry){ begin(1); return; } Object.assign(cut,{thr:1,prayer:1,dark:.25,ember:1,ux:N.u.x0}); play(T('fight_start'),{then:()=>begin(0)}); };
  const step=dt=>{ if(mode!=='fight'||paused||!G) return;
    let mx=(keys.l||inp.l||pad.l?-1:0)+(keys.r||inp.r||pad.r?1:0); if(pad.ax&&Math.abs(pad.ax)>.35) mx=Math.sign(pad.ax);
    acc+=dt; let n=0;
    while(!G.done&&acc>=1/60-1e-7&&n++<5){ acc-=1/60; prev={ux:G.u.x,yx:G.y.x,ar:new Map(G.arrows.map(a=>[a,a.x]))};
      JY.step(G,1/60,{mx,atk:inp.atk,roll:inp.roll,talk:inp.talk}); inp.atk=inp.roll=inp.talk=0; onEv(); if(mode!=='fight') break; }
    if(n>=5) acc=0; hud();
    if(G.done&&mode==='fight'){ if(G.win){ winT+=dt; if(winT>.7) won(); } else { downT+=dt; if(downT>1.1) downed(); } } };
  const downed=()=>{ mode='down'; music('jycave'); $('jy-tp').hidden=true; play(T('down'),{noSkip:0,then:()=>{ mode='down'; card('down'); }}); };
  const won=()=>{ mode='win'; const t=G.t; M.clear++; if(!M.best||t<M.best) M.best=Math.round(t); save(); $('jy-hud').hidden=true; $('jy-tp').hidden=true; $('jy-line').hidden=true; lineQ=[]; music('jycave');
    let L=T('win').slice(); if(!G.u.arm){ const a=T('win_arm'); if(a.length){ let j=-1; L.forEach((l,i)=>{ if(l&&l.t) j=i; }); if(j>=0) L[j]=a[0]; } }
    play(L,{then:()=>play(T('next'),{stopAt:'card',then:rest=>{ mode='end'; card('end',rest); }})}); };
  const card=(k,rest)=>{ const el=$('jy-card'); V().classList.remove('cine'); let html='';
    if(k==='lock'){ html=h`<div class="jy-tc sm"><small>${'잠김'}</small><h2>잔열</h2><p>${'아직 만드는 중인 모드다. 코드를 넣어야 플레이할 수 있다'}</p><input id="jy-code" class="jy-code" type="text" maxlength="40" autocomplete="off" placeholder="코드" aria-label="코드"><p class="jy-err" id="jy-err" hidden>${'코드가 맞지 않는다'}</p><div class="jy-btns"><button type="button" class="go" data-jy="unlock" data-main="1">확인</button><button type="button" class="ghost" data-jy="close">닫기</button></div></div>`; }
    else if(k==='title'){ const tl=T('title')[0]; html=h`<div class="jy-tc"><small>맛보기 · 4장 요르</small><h1>잔열</h1>${tl?h`<p class="jy-tag">${tl.t}</p>`:''}
        <div class="jy-btns"><button type="button" class="go" data-jy="start" data-main="1">${M.seen?'이야기부터 다시':'시작하기'}</button>${M.seen?h`<button type="button" class="ghost" data-jy="fight">바로 전투</button>`:''}<button type="button" class="ghost" data-jy="close">닫기</button></div>
        <ul class="jy-how"><li><b>잔열</b>때리거나 맞아서는 오르지 않는다. 요르가 화살을 챙길 때 다가가 말을 건다</li><li><b>약점 태우기</b>이벨이 부른 자리를 달아오른 검으로 벤다</li><li><b>단절</b>실 화살은 구르기로만 피한다. 맞으면 몸이 끊긴다</li></ul>
        <p class="jy-keys">이동 ←→ · A D / 공격 J · Z / 구르기 K · X · Space / 말하기 E / 일시정지 Esc · P</p>
        ${M.clear?h`<p class="jy-rec">${'클리어 '+M.clear+'회 · 최고 기록 '+mmss(M.best)}</p>`:''}</div>`; }
    else if(k==='down') html=h`<div class="jy-tc sm"><h2>쓰러졌다</h2><p>${'끊긴 곳은 돌아온다 · 전투를 처음부터 다시 한다'}</p><div class="jy-btns"><button type="button" class="go" data-jy="retry" data-main="1">다시</button><button type="button" class="ghost" data-jy="close">나가기</button></div></div>`;
    else if(k==='end'){ const L=(rest||[]).filter(l=>l&&l.t).map(l=>l.t),t0=L[0]||'맛보기 끝',more=L.slice(1);
      html=h`<div class="jy-tc"><small>잔열</small><h2>${t0}</h2>${more.map(t=>h`<p>${t}</p>`)}<p class="jy-rec">${'이번 기록 '+mmss(G?G.t:0)+' · 최고 '+mmss(M.best)+(G&&!G.u.arm?' · 팔 하나를 내주고':'')}</p>
        <div class="jy-btns"><button type="button" class="go" data-jy="close" data-main="1">닫기</button><button type="button" class="ghost" data-jy="fight">전투 다시 하기</button></div></div>`; }
    else if(k==='pause') html=h`<div class="jy-tc sm"><h2>일시정지</h2><p class="jy-keys">이동 ←→ · A D / 공격 J · Z / 구르기 K · X · Space / 말하기 E</p><div class="jy-btns"><button type="button" class="go" data-jy="resume" data-main="1">계속하기</button><button type="button" class="ghost" data-jy="retry">처음부터</button><button type="button" class="ghost" data-jy="close">나가기</button></div></div>`;
    el.innerHTML=UI.h`${html}`; el.hidden=false; el.dataset.k=k; const b=el.querySelector('[data-main]'); if(b) try{ b.focus({preventScroll:true}); }catch(e){} };
  const pause=v=>{ if(mode!=='fight'||!G||G.done) return; paused=v==null?!paused:!!v; if(paused){ card('pause'); for(const k in keys) keys[k]=0; inp.l=inp.r=0; } else { $('jy-card').hidden=true; last=0; } };
  const story=()=>{ $('jy-card').hidden=true; G=null; V().classList.remove('fight'); music('jycave'); BEAT.cave(); camX=camT; play(T('intro'),{then:()=>{ M.seen=1; save(); toFight(0); }}); };

  /* ── 장면 돌리기 ── */
  const capMs=()=>{ const v=typeof OPT!=='undefined'?+OPT.cap:0; return v===30||v===60?1000/v-2:0; };
  const loop=ts=>{ raf=0; const v=V(); if(!v||v.hidden) return; raf=requestAnimationFrame(loop); if(!last){ last=ts; ft=ts; return; } { const cm=capMs(); if(cm&&ts-ft<cm) return; ft=ts; }
    const dt=Math.min(.1,(ts-last)/1000); last=ts; try{ gpad(); }catch(e){ later(e); } if(mode==='fight'&&paused) return; now+=dt;
    try{ step(dt); if(mode==='cut') typed(); if(cut.thrGo&&cut.thr<1) cut.thr=Math.min(1,cut.thr+dt*.6);
      if(cut.burnY){ cut.fadeY=Math.max(0,(cut.fadeY==null?1:cut.fadeY)-dt*.5); if(G&&R()<.9){ for(let i=0;i<3;i++) part(G.y.x+(R()-.5)*14,FL-R()*40,(R()-.5)*10,-24-R()*30,3+R()*2,R()<.5?'#ff7a3a':'#ffb060',2); } if(cut.fadeY<=0&&!cut.gone){ cut.gone=1; for(let i=0;i<26;i++) stars.push({x:(G?G.y.x:200)+(R()-.5)*120,y:6+Math.floor(R()*30),p:R()*6}); } }
      if(G&&mode==='fight') camT=Math.max(0,Math.min(N.W-VW,(G.u.x+G.y.x)/2-VW/2)); camX+=(camT-camX)*Math.min(1,dt*4); shake=Math.max(0,shake-dt);
      if(G) lineTick(dt);
      const al=mode==='fight'&&G&&!G.done?Math.max(0,Math.min(1,acc*60)):1; draw(dt,al); }catch(e){ later(e); } };

  /* ── 조작 ── */
  const ours=()=>{ const v=V(); if(!v||v.hidden) return false; try{ const t=UI.reg&&UI.reg.top?UI.reg.top():''; if(t&&t!=='jyv') return false; }catch(e){} return true; };
  const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
  document.addEventListener('keydown',e=>{ if(!ours()||e.ctrlKey||e.metaKey||e.altKey) return; const c=e.code,a=document.activeElement,tg=a&&a.tagName; if(a&&a.id==='jy-code'&&(c==='Enter'||c==='NumpadEnter')){ e.preventDefault(); const b=document.querySelector('#jy-card [data-jy="unlock"]'); if(b) b.click(); return; } if(tg==='INPUT'||tg==='TEXTAREA') return;
    if(mode==='fight'&&!paused){ if(KM[c]){ keys[KM[c]]=1; e.preventDefault(); return; } if(e.repeat) return;
      if(c==='KeyJ'||c==='KeyZ'){ inp.atk=1; e.preventDefault(); } else if(c==='KeyK'||c==='KeyX'||c==='Space'){ inp.roll=1; e.preventDefault(); } else if(c==='KeyE'){ inp.talk=1; e.preventDefault(); } else if(c==='KeyP'){ pause(true); e.preventDefault(); } return; }
    if(e.repeat) return;
    if(mode==='cho'){ const m=/^(Digit|Numpad)([1-9])$/.exec(c); if(m){ e.preventDefault(); pick(+m[2]-1); } return; }
    if(mode==='cut'&&(c==='Enter'||c==='Space'||c==='NumpadEnter')){ e.preventDefault(); adv(); return; }
    if(mode==='fight'&&paused&&c==='KeyP'){ e.preventDefault(); pause(false); return; }
    if((c==='Enter'||c==='NumpadEnter')&&!$('jy-card').hidden&&!(tg==='BUTTON'&&V().contains(a))){ const b=$('jy-card').querySelector('[data-main]'); if(b){ e.preventDefault(); b.click(); } } });
  document.addEventListener('keyup',e=>{ const k=KM[e.code]; if(k) keys[k]=0; });
  addEventListener('blur',()=>{ for(const k in keys) keys[k]=0; });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden&&mode==='fight'&&!V().hidden) pause(true); });
  /* 터치 버튼: ◀ ▶는 누르는 동안 · 나머지는 한 번 */
  document.addEventListener('pointerdown',e=>{ const b=e.target&&e.target.closest?e.target.closest('#jyv [data-jyb]'):null; if(!b) return; const k=b.dataset.jyb; e.preventDefault(); try{ b.setPointerCapture(e.pointerId); }catch(x){} b.classList.add('dn');
    if(mode==='cut'){ adv(); return; } if(mode!=='fight'||paused) return; if(k==='l'||k==='r') inp[k]=1; else inp[k]=1; });
  for(const ev of ['pointerup','pointercancel','lostpointercapture']) document.addEventListener(ev,e=>{ const b=e.target&&e.target.closest?e.target.closest('#jyv [data-jyb]'):null; if(!b) return; b.classList.remove('dn'); const k=b.dataset.jyb; if(k==='l'||k==='r') inp[k]=0; });
  /* 게임패드(있으면): 왼쪽 스틱 · 십자 · A 공격 · B 구르기 · Y 말하기 · Start 일시정지 · 컷신은 A로 넘긴다 */
  const gpad=()=>{ if(!navigator.getGamepads) return; let gp=null; try{ for(const g of navigator.getGamepads()) if(g&&g.connected){ gp=g; break; } }catch(e){ return; } if(!gp) return;
    const bt=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),was=pad.b,now2=[bt(0),bt(1),bt(2),bt(3),bt(9),bt(14),bt(15),bt(12),bt(13)],dn=i=>now2[i]&&!was[i]; pad.b=now2;
    pad.ax=gp.axes&&gp.axes[0]||0; pad.l=now2[5]; pad.r=now2[6];
    if(mode==='fight'){ if(dn(4)){ pause(); return; } if(paused){ if(dn(0)) pause(false); return; } if(dn(0)) inp.atk=1; if(dn(1)||dn(2)) inp.roll=1; if(dn(3)) inp.talk=1; return; }
    if(mode==='cut'&&dn(0)) adv(); else if(mode==='cho'){ if(dn(0)) pick(0); else if(dn(1)) pick(1); else if(dn(3)) pick(2); } else if(dn(0)||dn(4)){ const b=$('jy-card').querySelector('[data-main]'); if(b&&!$('jy-card').hidden) b.click(); } };
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#jyv [data-jy]'):null;
    if(!t){ if(mode==='cut'&&e.target&&e.target.closest&&e.target.closest('#jy-stage')&&!e.target.closest('button')) adv(); return; }
    const A=t.dataset.jy; try{
      if(A==='unlock'){ const i=$('jy-code'); if(i&&tryKey(i.value)){ i.value=''; card('title'); } else { const e=$('jy-err'); if(e) e.hidden=false; } return; }
      if(!unlocked()&&A!=='close') return;
      if(A==='start') story(); else if(A==='fight'){ $('jy-card').hidden=true; toFight(1); } else if(A==='close') close();
      else if(A==='retry'){ $('jy-card').hidden=true; begin(1); } else if(A==='resume') pause(false); else if(A==='pause') pause(true);
      else if(A==='skip') skip(); else if(A==='say') pick(+t.dataset.i); else if(A==='talk'){ if(mode==='fight') inp.talk=1; } }catch(x){ later(x); } });
  addEventListener('resize',()=>{ if(!V().hidden) size(); });

  /* ── 열기 · 닫기 ── */
  const open=()=>{ const v=V(); if(!v) return; M=load(); v.hidden=false; cv=$('jy-cv'); cx=cv.getContext('2d'); if(!buf){ buf=document.createElement('canvas'); buf.width=VW; buf.height=VH; bx=buf.getContext('2d'); }
    v.classList.toggle('touch',!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches)); G=null; mode='title'; paused=false; CS=null; FX=[]; stars=[]; V().classList.remove('fight','cine'); BEAT.cave(); cut.thr=1; cut.prayer=1; camX=camT;
    ['jy-hud','jy-sub','jy-cho','jy-line','jy-bub','jy-think','jy-tp','jy-skip','jy-hint'].forEach(id=>{ $(id).hidden=true; }); size(); if(!unlocked()){ card('lock'); setTimeout(()=>{ const i=$('jy-code'); if(i) try{ i.focus({preventScroll:true}); }catch(e){} },60); } else card('title'); music('jycave'); last=0; if(!raf) raf=requestAnimationFrame(loop); };
  const close=()=>{ const v=V(); if(!v||v.hidden) return; v.hidden=true; if(raf) cancelAnimationFrame(raf); raf=0; G=null; CS=null; mode='title';
    try{ if(typeof bgmBack==='function') bgmBack(['jycave','jyfight']); }catch(e){} if(UI.emit) UI.emit('tower'); };
  UI.jy={ open, close, isOpen:()=>!V().hidden,
    back:()=>{ if(mode==='fight'){ pause(); return; } if(mode==='cut'&&CS&&!$('jy-skip').hidden){ skip(); return; } if(mode==='cho') return; close(); },
    info:()=>({clear:M.clear,best:M.best,seen:M.seen,ok:M.ok}),
    /* 점검용(tools): 지금 상태 */
    peek:()=>({mode,paused,G:G?{t:G.t,heat:G.heat,stage:G.stage,burn:G.burn,sev:G.u.sev,knot:G.knot,talkOk:G.talkOk,done:G.done,win:G.win,ux:G.u.x,yx:G.y.x,yst:G.y.st,arrows:G.arrows.map(a=>[a.x,a.d,a.passed])}:null,line:CS?CS.i:-1}) };
})();
