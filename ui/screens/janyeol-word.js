/* 잔열 · 5장 단장과의 말의 전투 화면(UI.jy.scene('word')) · 5장 컷신 두 장(c5_open · c5_flame)의 자리(UI.jy.cut). 셈은 game/janyeol-word.js(JY.MODE.word · 숫자 JY.WN), 대본은 game/janyeol-d5.js.
   이펙트 일부는 pixelfx(MIT, Patch · Hugo Duprez)를 옮겼다: 균열의 가로 베기(slash-wipe의 달군 날끝 → 식어 가는 띠 → 뒤에 남는 점선 자취)를 이 모드의 보랏빛으로 칠했다.
     그 밖의 이펙트는 ui/data/janyeol-spr.js에 구운 pixelfx 장(flame_true · fx_hit_spark · ember_soul)을 쓴다. 히트스톱은 그 act의 멈춤 길이(3~5장)를 따른다.
   말은 또렷한 도트 글자로 그린다: Galmuri11 12px(그 크기에서 픽셀이 딱 맞는다)를 작은 캔버스에 찍고 반투명 점을 없앤 뒤(문턱) 테두리 · 그림자를 입혀 둔다(글과 빛깔마다 한 번).
     낮은 해상도 버퍼에 그려 정수 배로 키우므로 어느 화면 크기에서도 번지지 않는다.
   자리(월드 x): 이벨에게 기댄 둘 56~128 · 단장 206(가슴 x 202, y 122) · 베기는 단장의 등 뒤 214에서 왼쪽으로 · 윗줄 y 112 · 아랫줄 y 140. 균열은 단장 머리 위 허공(배경이 그린다).
   흐름: enter → 말 다섯(닿으면 jyDanjang에 악기가 하나씩) → 침묵(w_silence) → 선택지 w_true → 흰 말(베기가 비켜 간다) → w_flame(진짜 불꽃) → 공격을 누르고 있어 실 세 겹 → kit.done. */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||!UI.jy||typeof UI.jy.scene!=='function'||typeof JY==='undefined'||!JY.MODE||!JY.MODE.word) return;
  const h=UI.h, K=UI.jy.kit, W=JY.WN;
  const T=k=>JY.txt(k)||[];
  const DX=206, HX=202, HY=122, ROW=['yor','mira','dorn','fei','chief'];
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const sm=t=>{ t=clamp(t,0,1); return t*t*(3-2*t); };

  /* ── 또렷한 글자 ── */
  const FONT='12px "Galmuri11"';
  const GC={};
  let fontOk=false;
  const fontReady=()=>{ if(fontOk) return true; try{ fontOk=!document.fonts||document.fonts.check(FONT); }catch(e){ fontOk=true; } return fontOk; };
  const hexA=c=>[parseInt(c.slice(1,3),16),parseInt(c.slice(3,5),16),parseInt(c.slice(5,7),16)];
  /* st: [위 빛깔, 아래 빛깔, 테두리, 그림자] */
  const STY={angry:['#ffe29a','#ff9a3c','#2a0c04','#5a1a08'],hot:['#ffffff','#ffd27a','#3a0e04','#7a2a0a'],grey:['#8d8088','#6d6068','#120b10','#000000'],
    pale:['#cfc4ca','#a89aa2','#140c12','#000000'],white:['#ffffff','#fff1d6','#5a1f06','#a8460f']};
  const glyph=(text,sty)=>{ const key=sty+'|'+text, c0=GC[key]; if(c0) return c0; const ok=fontReady(); const S=STY[sty]||STY.angry;
    const m=document.createElement('canvas').getContext('2d'); m.font=FONT; const tw=Math.ceil(m.measureText(text).width);
    const w=tw+4, hh=17, a=document.createElement('canvas'); a.width=w; a.height=hh; const g=a.getContext('2d'); g.font=FONT; g.textBaseline='top'; g.fillStyle='#fff'; g.fillText(text,2,2);
    const D=g.getImageData(0,0,w,hh), d=D.data, on=new Uint8Array(w*hh); for(let i=0;i<w*hh;i++) on[i]=d[i*4+3]>=110?1:0;
    const top=hexA(S[0]), bot=hexA(S[1]), ln=hexA(S[2]), sh=hexA(S[3]), O=g.createImageData(w,hh), o=O.data;
    const set=(i,c)=>{ o[i*4]=c[0]; o[i*4+1]=c[1]; o[i*4+2]=c[2]; o[i*4+3]=255; };
    for(let y=0;y<hh;y++) for(let x=0;x<w;x++){ const i=y*w+x; if(on[i]) continue; let nb=0, sd=0;
      for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++){ const xx=x+dx,yy=y+dy; if(xx<0||yy<0||xx>=w||yy>=hh) continue; if(on[yy*w+xx]) nb=1; }
      if(!nb&&x>=1&&y>=2&&on[(y-2)*w+x-1]) sd=1; if(nb) set(i,ln); else if(sd) set(i,sh); }
    for(let y=0;y<hh;y++){ const k=clamp((y-3)/10,0,1), c=[0,1,2].map(j=>Math.round(top[j]+(bot[j]-top[j])*k)); for(let x=0;x<w;x++) if(on[y*w+x]) set(y*w+x,c); }
    g.clearRect(0,0,w,hh); g.putImageData(O,0,0); const r={c:a,w,h:hh}; if(ok) GC[key]=r; return r; };
  const gput=(X,gl,x,y,al)=>{ if(!gl) return; if(al!=null) X.globalAlpha=clamp(al,0,1); X.drawImage(gl.c,Math.round(x),Math.round(y)); X.globalAlpha=1; };

  /* ── 자리 상태(장면 · 컷신이 함께 쓴다) ── */
  const st={px:W.x0, open:0, rise:0, heat:3, white:0, wT:0, thr:3, eyes:-1, eT:0, reach:0, rT:0, ember:0, emT:0, gone:0, pile:[], halves:[], landF:null, trail:null, bends:[], fall:[], flash:0, tFire:0};
  const reset=()=>Object.assign(st,{px:W.x0,open:0,rise:0,heat:3,white:0,wT:0,thr:3,eyes:-1,eT:0,reach:0,rT:0,ember:0,emT:0,gone:0,pile:[],halves:[],landF:null,trail:null,bends:[],fall:[],flash:0,tFire:0});
  const words=()=>(JY.WORD&&JY.WORD.glyph)||['단장.','왜 나만','다 컸었어','나를 남겼어야지','대답해!'];
  const trueW=()=>(JY.WORD&&JY.WORD.true)||['..빌려 간 돈은','안 갚아도 돼.'];
  /* 이 장에서 단원들은 이미 불티가 되었고, 단장은 앞줄에 따로 그린다(배경의 뒤 줄 그림은 끈다) */
  const stage5=c=>{ const S=K.S; if(S&&S.f) for(const w of ['yor','mira','dorn','fei','boss']) S.f['won_'+w]=1; if(c&&c.cut) c.cut.thr=0; };
  /* 쌓인 말(바닥에 떨어진 글자 덩이): i번째 자리 */
  const pileAt=()=>[DX-44,FL0()-1];
  /* 닿은 말은 잠깐 발치에 누웠다가(PH) 부서져(PC) 잿빛 더미가 된다. 더미는 말이 늘 때마다 높아진다 */
  const PH=1.3, PC=.7;
  const heap=(X,c,n,pale)=>{ if(n<=0) return; const cx=Math.round(c.sx(DX-40)), y0=FL0()-1, wd=12+n*4, ht=1+n*1.4;
    for(let j=0;j<n*34;j++){ const dx=Math.round((hsh(j,7)-.5)*2*wd), top=Math.max(1,Math.round((1-Math.abs(dx)/(wd+1))*ht)), dy=Math.floor(hsh(j,13)*top);
      X.fillStyle=pale?(j%5?'#7d7788':'#bdb5ca'):(j%5?'#403b48':'#67616f'); X.fillRect(cx+dx,y0-dy,1,1); } };
  const FL0=()=>K.FL;
  /* 카메라가 볼 자리 */
  K.at('w_pair',()=>[st.px+8,K.FL-30,1]); K.at('w_ibel',()=>[st.px+2,K.FL-26,1]); K.at('w_boss',()=>[DX,K.FL-34,1]); K.at('w_chest',()=>[HX,HY,1]); K.at('w_wall',()=>[st.px-40,K.FL-60,1]);

  /* ── 그리기 조각 ── */
  let G=null, prevG=null;
  const pairPose=()=>{ if(st.reach) return null; if(G&&G.ph==='fight'){ const p=G.p; if(p.du>.5) return ['pair_lean_duck',null]; if(p.sayT>0) return ['pair_lean_say',null]; if(p.st==='walk') return ['pair_lean_walk',null]; } return ['pair_lean',null]; };
  const bossPose=()=>{ if(st.gone) return null; if(st.eyes>=0) return ['boss_eyes',st.eyes]; if(st.thr>0) return ['boss_threads',3-st.thr]; return ['boss_free',0]; };
  /* 균열 → 가슴의 실(겹마다 한 가닥) */
  const threads=(X,c)=>{ if(st.thr<=0||st.gone) return; const rx=c.sx(206,.86), ry=58;
    for(let k=0;k<st.thr;k++){ const x1=rx+(k-1)*2, y1=ry+3, x2=c.sx(HX)+(k-1), y2=HY+(k-1)*2, L=Math.hypot(x2-x1,y2-y1), sw=Math.sin(c.now*1.3+k)*1.5;
      for(let i=0;i<=L;i++){ const t=i/L, q=t*(1-t)*4, x=x1+(x2-x1)*t+sw*q, y=y1+(y2-y1)*t+3*q; X.fillStyle=(i+k*3)%7===0?'#6b3aa0':'#07040b'; X.fillRect(Math.round(x),Math.round(y),1,1); } } };
  /* 벽에 길게 드리운 둘의 그림자(진짜 불꽃 뒤) */
  let shC=null;
  const shadow=(X,c,n,x,a)=>{ const sp=K.spr(n); if(!sp) return; if(!shC) shC=document.createElement('canvas');
    shC.width=sp.w; shC.height=sp.h; const g=shC.getContext('2d'); g.clearRect(0,0,sp.w,sp.h); g.drawImage(sp.fr[0].n,0,0);
    g.globalCompositeOperation='source-in'; g.fillStyle='#000'; g.fillRect(0,0,sp.w,sp.h); g.globalCompositeOperation='source-over';
    const k=3; X.globalAlpha=a; X.drawImage(shC,Math.round(x-sp.ax*k-34),Math.round(c.FL-8-sp.h*k),sp.w*k,sp.h*k); X.globalAlpha=1; };
  /* 날에 오른 불: 자루 → 날끝 한 줄을 달군 빛깔로 */
  const blade=(X,c,n,x,y)=>{ const tp=c.pt(n,'tip',null,x,y,1), hl=c.pt(n,'hilt',null,x,y,1); if(!tp||!hl) return; const L=Math.hypot(tp[0]-hl[0],tp[1]-hl[1])|0, wt=st.white>0;
    for(let i=4;i<=L;i++){ const t=i/L, px=Math.round(hl[0]+(tp[0]-hl[0])*t), py=Math.round(hl[1]+(tp[1]-hl[1])*t), f=.5+.5*Math.sin(c.now*9+i*.7);
      X.fillStyle=wt?(f>.5?'#ffffff':'#fff0c8'):(t>.8?'#ffd27a':f>.6?'#ff9a4a':'#e0582a'); X.fillRect(px,py,1,1); }
    if(!c.rm&&K.rand()<(wt?.5:.25)){ const t=K.rand(); c.part(hl[0]+(tp[0]-hl[0])*t+c.camX,hl[1]+(tp[1]-hl[1])*t,(K.rand()-.5)*8,-12-K.rand()*14,.7+K.rand()*.6,wt?(K.rand()<.5?'#ffffff':'#ffe6b0'):(K.rand()<.5?'#ff9a4a':'#ffd27a')); } };
  /* 사람들: 단장 · 실 · 둘(이벨에게 기댄 울란) */
  const people=(X,c)=>{ stage5(c); const z=c.cut; if(z) z.ux=st.px;
    if(st.white>0){ shadow(X,c,'pair_lean',c.sx(st.px),.28*st.white); }
    const bp=bossPose(); if(bp){ c.put(bp[0],c.sx(DX),c.FL,-1,bp[1]); }
    if(st.ember&&!st.gone){ const k=c.now-st.emT; c.put('boss_free',c.sx(DX),c.FL,-1,0,clamp(1-k/1.1,0,1)); }
    threads(X,c);
    if(st.reach){ c.put('ulan_kneel1',c.sx(st.px-4),c.FL,1); c.put('ibel_reach',c.sx(st.px+14),c.FL,1); const hp=c.pt('ibel_reach','hand',0,c.sx(st.px+14),c.FL,1); if(hp&&c.now-st.rT<3){ c.put('ember',hp[0],hp[1],1); } }
    else { const pp=pairPose(), up=st.rise>0?Math.round(4*(1-sm((c.now-st.rise)/.7))):0, hit=G&&G.p.st==='hit', bl=G&&G.p.inv>0&&!hit&&!c.rm&&Math.floor(c.now*20)%2;
      const x=c.sx(st.px)+(hit?Math.round(Math.sin(c.now*60)):0); c.put(pp[0],x,c.FL+up,1,pp[1],bl?.5:1); blade(X,c,pp[0],x,c.FL+up); }
    /* 실을 태우는 불(공격을 누르고 있는 동안 · 다 탄 뒤 잠깐) */
    if(G&&(G.ph==='burn'||G.ph==='end')||st.tFire>0){ const k=G&&G.ph==='burn'?clamp(.45+G.prog/W.layerT,.45,1):G&&G.ph==='end'?1:.5; c.put('flame_true',c.sx(HX)+1,HY+26,1,null,k); }
    /* 불티가 된 단장 */
    if(st.ember){ const k=c.now-st.emT, y=k<1.4?HY-4-Math.sin(k*3)*2:HY-4-(k-1.4)*(k-1.4)*60; if(y>-60) c.put('ember_soul',c.sx(DX),Math.round(y),1); } };

  /* ── 위 겹(어둠 위): 베기 · 말 · 떨어진 말 · 불 ── */
  const laneY=l=>W.lane[l|0];
  /* 베기의 띠(pixelfx slash-wipe의 식어 가는 띠를 옮겼다): 날끝 x0에서 뒤(오른쪽)로 갈수록 식는다 */
  const RAMP=['#f6eeff','#d8c2ff','#a77ef0','#7442c8','#4a1e8e','#2a0e52','#14071f'];
  const smear=(X,c,y,x0,x1,age)=>{ const Ls=26; for(let x=Math.max(Math.floor(x0),-4);x<=Math.min(x1,c.VW+c.camX+4);x++){ const d=x-x0, sxp=Math.round(c.sx(x));
      if(sxp<-2||sxp>c.VW+2) continue; let col; if(d<1) col=RAMP[0]; else if(d<2) col=RAMP[1]; else { const q=(d-2)/Ls+age*3; col=q<.3?RAMP[2]:q<.55?RAMP[3]:q<.8?RAMP[4]:q<1.1?RAMP[5]:RAMP[6]; }
      X.fillStyle=col; X.fillRect(sxp,y-1,1,3); if(d<4){ X.fillStyle='rgba(216,194,255,.5)'; X.fillRect(sxp,y-2,1,1); X.fillRect(sxp,y+2,1,1); } } };
  const sweepFx=(X,c)=>{ if(!G) return; const s=G.sw;
    /* 균열이 내리뻗은 실(등 뒤) */
    const rxs=c.sx(206,.86), ox=c.sx(W.RX);
    const drop=(y,a)=>{ X.fillStyle='rgba(20,8,34,'+a.toFixed(2)+')'; for(let yy=64;yy<y;yy++){ const t=(yy-64)/(y-64); X.fillRect(Math.round(rxs+(ox-rxs)*t+Math.sin(yy*.3+c.now*4)*(1-t)),yy,1,1); } };
    if(G.ph==='fight'&&(s.pv||s.ph==='strike')){ const y=laneY(s.lane), tell=s.ph==='tell', reach=W.RX-s.L, rs=Math.max(c.sx(reach),-2);
      drop(y,tell?.9:.45);
      /* 미리 보기: 등 뒤의 매듭이 그 줄로 빛나고 · 베기가 닿을 끝에 작은 표시 */
      const fl=c.rm?1:.6+.4*Math.sin(c.now*10); X.fillStyle='rgba(190,120,255,'+(.35*fl+.2).toFixed(2)+')'; X.fillRect(ox-1,y-2,3,5);
      if(!tell&&s.ph==='rest'){ X.fillStyle='rgba(170,110,240,.35)'; for(let x=Math.round(rs);x<ox;x+=6) X.fillRect(x,y,2,1); }
      if(s.lane===1&&reach>c.camX-4){ X.fillStyle=tell?'#ff5a6a':'rgba(255,110,120,.6)'; X.fillRect(Math.round(rs),y-5,1,9); X.fillRect(Math.round(rs)-1,y+4,3,1); }
      if(tell){ const k=1-s.t/W.tell, bl=!c.rm&&k>.6&&Math.floor(c.now*18)%2; X.fillStyle='rgba(255,70,90,'+((.4+.5*k)*(bl?.5:1)).toFixed(2)+')'; for(let x=Math.round(rs);x<ox;x+=2) X.fillRect(x,y,1,1); } }
    /* 지난 베기의 자취 */
    const tr=st.trail; if(tr){ const age=c.now-tr.t0; if(age>.45) st.trail=null; else { const y=laneY(tr.lane), reach=W.RX-tr.L, e=reach+(W.RX-reach)*(1-sm(age/.08));
        if(age<.12) smear(X,c,y,Math.max(reach,e),W.RX,age); else { X.fillStyle='rgba(167,126,240,'+(.7*(1-age/.45)).toFixed(2)+')'; for(let x=Math.max(reach,c.camX-2);x<W.RX;x++) if((x+y)%3===0) X.fillRect(Math.round(c.sx(x)),y,1,1); } } }
    /* 흰 말을 비켜 가는 베기 */
    for(const b of st.bends){ const age=c.now-b.t0; if(age>.4) continue; const y=laneY(b.lane), wx=G.tw?G.tw.x:b.x, bw=tw()+10, l0=wx-bw-4, l1=wx+8;
      const a=1-age/.4, reach=c.camX-4; for(let x=Math.max(reach,-8);x<W.RX;x++){ let yy=y; if(x>l0&&x<l1){ const t=(x-l0)/(l1-l0); yy=y+Math.round(Math.sin(t*Math.PI)*(b.lane===0?-8:8)); }
        const near=x>l0&&x<l1; X.fillStyle=age<.1?(near?'#ffe6b0':RAMP[2]):'rgba(116,66,200,'+a.toFixed(2)+')'; X.fillRect(Math.round(c.sx(x)),yy,1,age<.1?2:1); } }
    st.bends=st.bends.filter(b=>c.now-b.t0<.4); };
  let twW=0; const tw=()=>twW;
  const wordFx=(X,c)=>{
    /* 쌓인 말 */
    const pale=!!(G&&(G.ph==='hush'||G.cho)); let lying=0, ash=0;
    st.pile.forEach(p=>{ const age=c.now-(p.t0!=null?p.t0:-99); if(age>=PH+PC*.6) ash++; });
    heap(X,c,ash,pale);
    st.pile.forEach(p=>{ const age=c.now-(p.t0!=null?p.t0:-99); if(age>=PH+PC) return; const g=glyph(words()[p.i],pale?'pale':'grey'), q=pileAt(0), x=Math.round(c.sx(q[0])-g.w/2), y=q[1]-g.h+3-lying*(g.h-3); lying++;
      if(age<PH||c.rm){ gput(X,g,x,y,c.rm?clamp((PH+PC-age)/PC,0,1):.95); return; }
      const k=(age-PH)/PC; for(let col=0;col<g.w;col+=2){ const th=hsh(col,p.i*31+7)*.7; if(k<th){ X.drawImage(g.c,col,0,2,g.h,x+col,y,2,g.h); continue; } const f=(k-th)/.3; if(f>=1) continue; X.globalAlpha=1-f; X.drawImage(g.c,col,0,2,g.h,x+col,Math.min(y+Math.round(f*f*14),FL0()-g.h+3),2,g.h); X.globalAlpha=1; } });
    /* 떨어지는 말(닿은 뒤 가슴에서 발치로) */
    for(const f of st.fall){ const k=(c.now-f.t0)/.55, q=pileAt(); if(k>=1){ f.done=1; continue; } const g=glyph(words()[f.i],k<.3?'hot':'grey'), x=HX+(q[0]-HX)*sm(k), y=HY+(q[1]-HY)*k*k;
      gput(X,g,c.sx(x)-g.w/2,y-g.h+3); }
    st.fall=st.fall.filter(f=>{ if(f.done){ st.pile.push({i:f.i,t0:c.now}); return false; } return true; });
    /* 날아가는 말 */
    if(G&&G.w){ const w=G.w, g=glyph(words()[w.i],'angry'), y0=laneY(w.lane), k=sm((w.x-178)/22), y=y0+(HY-y0)*k, jit=!c.rm&&w.i>=4?Math.round(Math.sin(c.now*40)):0, x=Math.max(2,c.sx(w.x)+4-g.w);
      c.blot(X,'255,120,40',x+g.w/2,y,g.w*.55,.18); gput(X,g,x,Math.round(y-g.h/2)+jit);
      if(!c.rm&&K.rand()<.5) c.part(w.x-g.w+c.camX+2,y+(K.rand()-.5)*6,-20-K.rand()*20,(K.rand()-.5)*8,.35,K.rand()<.5?'#ff9a4a':'#ffd27a'); }
    /* 잘린 말: 베기를 따라 위아래 두 쪽으로 갈라져 떨어진다 */
    for(const hf of st.halves){ const k=c.now-hf.t0; if(k>1) continue; const g=hf.g, half=Math.floor(g.h/2), a=clamp(1-(k-.4)/.6,0,1);
      for(const top of [1,0]){ const vy=top?-30:10, y=hf.y+(top?0:half)+vy*k+90*k*k, x=c.sx(hf.x)+(top?-1:1)*k*6; X.globalAlpha=a; X.drawImage(g.c,0,top?0:half,g.w,top?half:g.h-half,Math.round(x),Math.round(y),g.w,top?half:g.h-half); X.globalAlpha=1; }
      if(k<.08){ X.fillStyle='#f6eeff'; X.fillRect(Math.round(c.sx(hf.x))-2,Math.round(hf.y+half),g.w+4,1); } }
    st.halves=st.halves.filter(hf=>c.now-hf.t0<=1);
    /* 흰 말(마지막 말) */
    if(G&&G.tw&&G.ph==='true'){ const L=trueW(), gs=L.map(t=>glyph(t,'white')), wmax=Math.max(...gs.map(g=>g.w)); twW=wmax; const br=c.rm?1:.85+.15*Math.sin(c.now*3), x=Math.max(2,c.sx(G.tw.x)+4-wmax), y=HY-gs[0].h-1;
      c.blot(X,'255,200,120',x+wmax/2,HY,wmax*.75,.35*br); gs.forEach((g,i)=>gput(X,g,x+(wmax-g.w)/2,y+i*(g.h-3)));
      if(!c.rm&&K.rand()<.4) c.part(G.tw.x-wmax+c.camX+K.rand()*wmax,HY+(K.rand()-.5)*20,(K.rand()-.5)*6,-10-K.rand()*12,.9,'#fff2d0'); }
    /* 닿는 순간 가슴이 붉게 한 번 */
    if(st.landF!=null){ const k=c.now-st.landF; if(k<.6){ c.put('knot_chest',c.sx(HX),HY,1,Math.min(2,3-st.thr)); c.blot(X,'255,60,40',c.sx(HX),HY,14,.5*(1-k/.6)); } else st.landF=null; }
    /* 실 태우기: 가슴의 매듭 둘레에 차오르는 고리 */
    if(G&&G.ph==='burn'){ const k=clamp(G.prog/W.layerT,0,1), n=24, cx=c.sx(HX), cy=HY; for(let i=0;i<n;i++){ const on=i/n<k, a=i/n*Math.PI*2-Math.PI/2; X.fillStyle=on?'#fff2d0':'rgba(255,200,140,.28)'; X.fillRect(Math.round(cx+Math.cos(a)*11),Math.round(cy+Math.sin(a)*11),1,1); } } };

  const lightHoles=(hole,c)=>{ const x=c.sx(st.px)+10, wt=st.white;
    hole(x,c.FL-26,(G&&G.ph==='burn'?44:34)+wt*60,.55+wt*.4); hole(c.sx(HX),HY,16+(st.landF!=null?10:0)+(G&&(G.ph==='burn'||G.ph==='end')?26:0),.5);
    if(G&&G.tw&&G.ph==='true') hole(c.sx(G.tw.x)-20,HY,30,.6); if(st.ember) hole(c.sx(DX),HY-10,22,.6); };

  /* ── 위 띠: 한 말 다섯 칸 ── */
  let hudK='';
  const hudDraw=el=>{ if(!G){ el.textContent=''; hudK=''; return; } const n=G.said, ph=G.ph, key=n+'|'+(ph==='fight'?0:1)+'|'+G.layer;
    if(key===hudK) return; hudK=key; const ws=words();
    el.innerHTML=UI.h`<div class="jy-wd" aria-label="${'한 말 '+n+' / 5'}"><span class="jy-wdl">한 말</span>${ws.map((t,i)=>h`<i class="${i<n?'on':i===n&&ph==='fight'?'nx':''}">${i<n?t:'· · ·'}</i>`)}${ph==='burn'||ph==='end'?h`<span class="jy-wdl">실 ${String(G.layer)}겹</span>`:''}</div>`; };

  /* ── 도움말 ── 앞의 몇 번과, 잘리거나 맞은 바로 뒤에만 */
  let hintK='', help=0;
  const hintSet=k=>{ if(k===hintK) return; hintK=k; const g=K.gk;
    K.hint(!k?'':k==='talk'?h`${g('talk')} 단장에게 말을 보낸다`:k==='top'?h`실이 윗줄을 벤다 · ${g('down')} 숙인 채 ${g('talk')} → 말이 아랫줄로 지나간다`
      :k==='bot'?h`실이 아랫줄을 벤다 · 붉은 끝 밖으로 물러나 ${g('talk')} → 말이 윗줄로 간다`:k==='fly'?h`실이 온다 · 윗줄이면 ${g('down')} 숙이고 · 아랫줄이면 뒤로 물러난다`
      :k==='burn'?h`${g('atk')} 누르고 있기 — 실이 한 겹씩 탄다`:''); };
  const hintOf=()=>{ if(!G) return ''; if(G.ph==='burn') return 'burn'; if(G.ph!=='fight') return ''; if(G.said>=3&&help<=0) return ''; const s=G.sw;
    if(G.w) return s.pv?(s.lane===0?'top':'bot'):'fly'; if(!s.pv) return 'talk'; return s.lane===0?'top':'bot'; };

  /* ── 사건 → 소리 · 대사 · 효과 ── */
  const PAD_F=[{k:'l'},{k:'r'},{k:'d',t:'숙이기',a:'숙이기'},{k:'talk',t:'말하기',cls:'talk'}], PAD_B=[{k:'atk',t:'태우기',cls:'atk'}], PAD_N=[];
  let warnN=[0,0], cutI=0, owI=0, downing=0; const nx={f:null};
  const sayOne=(key,i)=>{ const L=T(key); if(!L.length) return; K.say([L[Math.min(i,L.length-1)]],key); };
  const onEv=()=>{ if(!G) return; const c={now:K.now};
    for(const e of G.ev){ const k=e.k;
      if(k==='send'){ K.sfx('jyWord',e.i); sayOne('w_say',e.i); }
      else if(k==='land'){ K.sfx('jyHeart'); K.sfx('jyWord',e.i+5); st.landF=K.now; st.fall.push({i:e.i,n:e.i,t0:K.now}); K.layer(ROW[e.i],1,1.5); K.shake(1,.2,1,0); K.vib(.1,.2,60);
        nx.f=()=>{ sayOne('w_land',e.i); if(e.i===1){ const L=T('w_still'); if(L.length) K.say(L,'w_still'); } }; }
      else if(k==='cutword'){ const w=words()[e.i], g=glyph(w,'angry'), y=laneY(e.lane); st.halves.push({g,x:e.x+4-g.w,y:y-Math.floor(g.h/2),t0:K.now}); K.sfx('jyWordCut'); K.hitstop(3); K.shake(1,.15,-1,0);
        for(let i=0;i<14;i++) K.part(e.x-(K.rand()*g.w)+4,y+(K.rand()-.5)*4,(K.rand()-.5)*60,-20-K.rand()*40,.5+K.rand()*.4,K.rand()<.5?'#d8c2ff':'#ffd27a',1);
        const L=T('w_cut'), j=cutI<4?cutI:1+(cutI%3); cutI++; if(L.length) K.say([L[Math.min(j,L.length-1)]],'w_cut'); help=2; }
      else if(k==='sweepTell'){ K.sfx('jyTremble',.4); }
      else if(k==='warn'){ if(warnN[e.lane]<3||help>0){ warnN[e.lane]++; const L=T('w_hit'), near=G&&G.w&&G.w.lane===0&&G.w.x<st.px+100; if(L[e.lane]&&!near) K.say([L[e.lane]],'w_hit'); } }
      else if(k==='sweep'){ K.sfx('jySweep'); st.trail={lane:e.lane,L:e.L,t0:K.now}; if(help>0) help--; }
      else if(k==='hit'){ K.sfx('jyThud'); K.hitstop(5); K.shake(3,.3,-1,0); K.flash(.25); K.vib(.5,.5,160); K.pips(G.pip,G.pip0);
        const px=G.p.x; for(let i=0;i<10;i++) K.part(px+(K.rand()-.5)*10,laneY(e.lane),(K.rand()-.5)*50,-10-K.rand()*30,.4,'#d8c2ff',1);
        if(e.left>0){ const L=T('w_ow'); if(L.length) K.say([L[Math.min(owI++,L.length-1)]],'w_ow'); } help=2; }
      else if(k==='down'){ downing=1; }
      else if(k==='idle'){ const L=T('w_idle'); if(L.length) K.say(L,'w_idle'); }
      else if(k==='silence'){ K.mstop(); K.pad(PAD_N); K.quiet(); K.pips(null); hintSet(''); }
      else if(k==='cho'){ /* 아래 step에서 연다 */ }
      else if(k==='bend'){ st.bends.push({lane:e.lane,x:e.x,t0:K.now}); K.sfx('jySweep'); if(e.n===1) K.sfx('jyWordTrue'); for(let i=0;i<6;i++) K.part(e.x-K.rand()*tw(),laneY(e.lane),(K.rand()-.5)*30,(K.rand()-.5)*20,.4,'#ffe6b0'); }
      else if(k==='true'){ K.sfx('jyWordTrue'); K.flash(.5); K.hitstop(4); nx.f=()=>K.play('w_flame',{lb:true,then:()=>{ K.cam.look('',1); K.cam.to(Math.round((st.px+DX)/2)); }}); }
      else if(k==='flame'){ K.pad(PAD_B); }
      else if(k==='layer'){ K.sfx('jyLayer'); st.thr=Math.max(0,2-e.n); K.shake(1,.2,0,-1); K.flash(.2); sayOne('w_layer',e.n);
        for(let i=0;i<18;i++) K.part(HX+(K.rand()-.5)*12,HY+(K.rand()-.5)*14,(K.rand()-.5)*30,-20-K.rand()*40,.8+K.rand()*.6,K.rand()<.5?'#ffffff':'#ffd27a'); if(e.n>=2){ K.pad(PAD_N); hintSet(''); } }
      void c; } };

  let G0seed=0, botI=null;
  UI.jy.scene('word',{
    pad:PAD_F,
    enter(sc,S,kit,o){ reset(); stage5(null); G0seed=o.seed>>>0; botI=null; G=JY.mnew('word',o.seed,{id:sc.id||'c5_danjang'},S); prevG=null; st.px=G.p.x;
      warnN=[0,0]; cutI=0; owI=0; nx.f=null; downing=0; help=0; hintK='-'; hudK='';
      kit.cam.bounds(400); kit.cam.set(140); kit.ibel(st.px); kit.pips(G.pip,G.pip0); kit.pad(PAD_F); hintSet('talk');
      kit.layers({yor:0,mira:0,dorn:0,fei:0,chief:0},.6);
      try{ if(document.fonts) document.fonts.load(FONT).then(()=>{ fontOk=true; }); }catch(e){} },
    step(dt,inp,kit){ if(!G) return; if(downing){ if(downing===1){ downing=2; kit.quiet(); kit.play('w_down',{then:()=>{ G=null; kit.down({}); }}); } return; }
      JY.mstep(G,dt,inp); onEv(); st.px=G.p.x; kit.ibel(st.px);
      if(nx.f){ const f=nx.f; nx.f=null; f(); }
      if(G&&G.cho){ const key=G.cho, L=JY.cho(key); G.cho='open'; const go=()=>kit.choice(L,{title:'끝맺음',bust:'ulan',keep:1,then:i=>{ G.cho=key; if(!JY.msay(G,i)) return; kit.line('울란',L[i].t); kit.pad(PAD_N); kit.cam.look('',1); kit.cam.to(140); }});
        kit.play('w_silence',{lb:true,then:go}); return; }
      if(G) hintSet(hintOf());
      const d=G&&JY.mdone(G); if(d==='win'){ const r=JY.MODE.word.result(G); hintSet(''); kit.pips(null); G=null; kit.done({tro:r.tro,flag:r.flag}); } },
    draw(X,c){ st.ld=c.now; people(X,c); },
    over(X,c){ sweepFx(X,c); wordFx(X,c); },
    lights:lightHoles,
    hud:hudDraw,
    exit(){ G=null; hintSet(''); K.pips(null); hintK='-'; },
    bot(){ if(!G||G.cho) return {}; if(!botI) botI=JY.MODE.word.bot(G0seed^0x5bd1e995,{}); return botI.inp(G); },
    peek(){ return G?{ph:G.ph,said:G.said,cuts:G.cuts,hits:G.hits,pip:G.pip,x:Math.round(G.p.x),duck:G.p.du,w:G.w?{i:G.w.i,lane:G.w.lane,x:Math.round(G.w.x)}:null,sw:{ph:G.sw.ph,lane:G.sw.lane,L:G.sw.L,pv:G.sw.pv},layer:G.layer,cho:G.cho}:null; } });

  /* ── 컷신의 자리: c5_open(단장 앞에 선다) · c5_flame(진짜 불꽃 뒤) ── */
  /* 오래(0.5초 넘게) 그리지 않았다가 다시 그리면 새로 들어온 것이다(장 선택 · 다시 보기) */
  const fresh=c=>{ const f=c.now-(st.ld||-9)>.5; st.ld=c.now; return f; };
  const cutDef={draw(X,c){ G=null; people(X,c); }, over(X,c){ wordFx(X,c); }, lights:lightHoles};
  UI.jy.cut('c5_open',{draw(X,c){ if(fresh(c)){ reset(); st.thr=3; } cutDef.draw(X,c); }, over:cutDef.over, lights:cutDef.lights});
  UI.jy.cut('c5_flame',{draw(X,c){ if(fresh(c)){ reset(); st.white=1; st.heat=4; st.pile=[0,1,2,3,4].map(i=>({i})); } st.thr=0; cutDef.draw(X,c); }, over:cutDef.over, lights:cutDef.lights, tintA:.45});
  /* 대본 표시 */
  K.beat('lean',()=>{ stage5(null); st.rise=K.now; st.px=W.x0; });
  K.beat('true_flame',()=>{ st.white=1; st.heat=4; st.wT=K.now; K.flash(1); K.shake(2,.4,0,-1); K.vib(.4,.6,400); K.music('jyFlame');
    for(let i=0;i<40;i++) K.part(st.px+10+(K.rand()-.5)*20,K.FL-30+(K.rand()-.5)*30,(K.rand()-.5)*60,-30-K.rand()*60,1+K.rand(),K.rand()<.5?'#ffffff':'#ffd27a'); });
  K.beat('eyes',()=>{ st.open=1; st.thr=0; st.eyes=0; st.eT=K.now; const t0=K.now; const go=(n,ms)=>setTimeout(()=>{ if(st.eT===t0) st.eyes=n; },ms); go(1,800); go(2,1600); });
  K.beat('reach',()=>{ st.reach=1; st.rT=K.now; st.eyes=-1; });
  K.beat('danjang_ember',()=>{ st.ember=1; st.emT=K.now; K.sfx('jyEmberFall',4); K.trophy('t_grown'); setTimeout(()=>{ st.gone=1; },1100); });
})();
