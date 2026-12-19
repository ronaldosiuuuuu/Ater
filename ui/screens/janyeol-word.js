/* 잔열 · 5장 단장과의 말의 전투 화면(UI.jy.scene('word')) · 5장 컷신 두 장(c5_open · c5_flame)의 자리(UI.jy.cut). 셈은 game/janyeol-word.js(JY.MODE.word · 숫자 JY.WN), 대본은 game/janyeol-d5.js.
   이펙트 일부는 pixelfx(MIT, Patch · Hugo Duprez)를 옮겼다: 균열의 가로 베기(slash-wipe의 달군 날끝 → 식어 가는 띠 → 뒤에 남는 점선 자취)를 이 모드의 보랏빛으로 칠했다.
     그 밖의 이펙트는 ui/data/janyeol-spr.js에 구운 pixelfx 장(flame_mem · fx_hit_spark · ember_soul)을 쓴다.
   말은 또렷한 도트 글자로 그린다: Galmuri11 12px(그 크기에서 픽셀이 딱 맞는다)를 작은 캔버스에 찍고 반투명 점을 없앤 뒤(문턱) 테두리 · 그림자를 입혀 둔다(글과 빛깔마다 한 번).
     낮은 해상도 버퍼에 그려 정수 배로 키우므로 어느 화면 크기에서도 번지지 않는다. 마지막 말 「대답해!」와 흰 말은 두 배로 찍는다.
   자리(월드 x): 이벨에게 기댄 둘 48~124 · 단장 206(가슴 x 202, y 122) · 베기는 단장의 등 뒤 214에서 왼쪽으로 · 윗줄 y 112 · 아랫줄 y 140.
     균열은 단장의 등 뒤 허공에 바닥부터 천장까지 선 틈이다(그림 rift6이 있으면 그것 · 없으면 rift_tall/rift_tall2). 단계가 오를수록 벌어지고, 수를 모을 때 그 줄 높이가 밝아지며, 말이 닿으면 움찔한다.
   흐름: enter → 말 다섯(닿을 때마다 단계가 올라 균열의 수가 늘고 jyDanjang에 악기가 하나씩) → 침묵(w_silence) → 선택지 w_true → 무게 있는 줄 → 흰 말(느린 화면 · 베기가 비켜 간다)
     → w_flame(진짜 불꽃) → 공격을 누르고 있으면 둘이 단장에게 다가가며 실 세 겹(겹마다 카메라가 다가간다) → kit.done. */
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
  /* 글자 찍기: k배(정수) · 가운데 x · 가운데 y */
  const gput=(X,gl,x,y,al,k)=>{ if(!gl) return; k=k||1; if(al!=null) X.globalAlpha=clamp(al,0,1); X.drawImage(gl.c,Math.round(x),Math.round(y),gl.w*k,gl.h*k); X.globalAlpha=1; };

  /* ── 자리 상태(장면 · 컷신이 함께 쓴다) ── */
  const st={};
  const reset=()=>Object.assign(st,{px:W.x0,rise:0,white:0,wT:0,hot:0,thr:3,eyes:-1,eT:0,reach:0,rT:0,ember:0,emT:0,gone:0,pile:[],halves:[],landF:null,trail:null,bends:[],fall:[],slam:null,lashT:null,
    rfOpen:.25,rfO:.25,rfRec:-9,rfGat:0,ph:0,phT:-9,tugT:-9,burnF:0,snap:-9,ld:st.ld});
  reset();
  const words=()=>(JY.WORD&&JY.WORD.glyph)||['단장.','왜 나만','다 컸었어','나를 남겼어야지','대답해!'];
  const trueW=()=>(JY.WORD&&JY.WORD.true)||['..빌려 간 돈은','안 갚아도 돼.'];
  /* 이 장에서 단원들은 이미 불티가 되었고, 단장은 앞줄에 따로 그린다(배경의 뒤 줄 그림은 끈다) */
  const stage5=c=>{ const S=K.S; if(S&&S.f) for(const w of ['yor','mira','dorn','fei','boss']) S.f['won_'+w]=1; if(c&&c.cut) c.cut.thr=0; };
  const FL0=()=>K.FL;
  const pileAt=()=>[DX-44,FL0()-1];
  /* 닿은 말은 잠깐 발치에 누웠다가(PH) 부서져(PC) 잿빛 더미가 된다. 더미는 말이 늘 때마다 높아진다 */
  const PH=1.3, PC=.7;
  const heap=(X,c,n,pale)=>{ if(n<=0) return; const cx=Math.round(c.sx(DX-40)), y0=FL0()-1, wd=12+n*4, ht=1+n*1.4;
    for(let j=0;j<n*34;j++){ const dx=Math.round((hsh(j,7)-.5)*2*wd), top=Math.max(1,Math.round((1-Math.abs(dx)/(wd+1))*ht)), dy=Math.floor(hsh(j,13)*top);
      X.fillStyle=pale?(j%5?'#7d7788':'#bdb5ca'):(j%5?'#403b48':'#67616f'); X.fillRect(cx+dx,y0-dy,1,1); } };
  /* 카메라가 볼 자리 */
  K.at('w_pair',()=>[st.px+8,K.FL-30,1]); K.at('w_ibel',()=>[st.px+2,K.FL-26,1]); K.at('w_boss',()=>[DX,K.FL-34,1]); K.at('w_chest',()=>[HX,HY,1]); K.at('w_wall',()=>[st.px-40,K.FL-60,1]);
  K.at('w_mid',()=>[Math.round((st.px+HX)/2)+6,K.FL-34,1]); K.at('w_reach',()=>[st.px+26,K.FL-24,1]); K.at('w_rift',()=>[DX+2,K.FL-50,1]);

  /* ── 그리기 조각 ── */
  let G=null;
  const pairPose=()=>{ if(st.reach) return null; if(G&&G.ph==='fight'){ const p=G.p; if(p.du>.5) return ['pair_lean_duck',null]; if(p.sayT>0) return ['pair_lean_say',null]; if(p.st==='walk') return ['pair_lean_walk',null]; }
    /* 태우기: 대검을 앞으로 곧게 내밀고 이벨이 함께 민다(그림 pair_lean_thrust가 있으면) · 날끝이 가슴 매듭에 닿으면 in */
    if(G&&(G.ph==='burn'||G.ph==='end')&&TH()){ return ['pair_lean_thrust',G.ph==='end'||st.touch?2:G.p.st==='push'?1:0]; }
    if(G&&G.ph==='burn'&&G.p.st==='push') return ['pair_lean_walk',null]; return ['pair_lean',null]; };
  /* 단장의 불티(모가 난 작은 숯 ember_dan)가 있으면 그것 */
  const EMB=()=>UI.jySpr&&UI.jySpr.S&&('ember_dan' in UI.jySpr.S);
  const TH=()=>UI.jySpr&&UI.jySpr.S&&('pair_lean_thrust' in UI.jySpr.S);
  /* 둘을 그릴 x: 내민 날끝이 매듭(HX)을 넘지 않게 멈춘다 */
  const pairX=(c,pp)=>{ const x=c.sx(st.px); if(pp[0]!=='pair_lean_thrust'){ st.touch=0; return x; } const t=c.pt(pp[0],'tip',pp[1],0,c.FL,1), kx=c.sx(HX); if(!t) return x; const lim=kx-t[0]; st.touch=x>=lim-1?1:0; return Math.min(x,lim); };
  const bossPose=()=>{ if(st.gone) return null; if(st.eyes>=0) return ['boss_eyes',st.eyes]; if(st.thr>0) return ['boss_threads',3-st.thr]; return ['boss_free',0]; };
  const RFX=c=>Math.round(c.sx(206,.86));
  /* 균열: 단장의 등 뒤에 선 틈. 단계마다 벌어지고(rfOpen) · 수를 모을 때 밝아지고(rfGat) · 말이 닿으면 움찔한다(rfRec) */
  const rift=(X,c)=>{ if(st.gone&&!G) return; const x=RFX(c), e=c.now-st.rfRec, rec=e<.5?1-e/.5:0; st.rfO+=(st.rfOpen-st.rfO)*Math.min(1,(c.dt||.016)*3);
    const o=clamp(st.rfO*(1-.55*rec),0,1.2);
    const R6=UI.jySpr&&UI.jySpr.S&&('rift6' in UI.jySpr.S)&&K.spr('rift6');   /* 6장 균열 그림이 있으면 같은 것(없는 이름을 묻지 않게 in으로 본다) */
    if(R6){ const fn=R6.fn||[], fi=n=>{ const i=fn.indexOf(n); return i>=0?i:null; }; let f=rec>0?fi('stag'):st.rfGat>.5?fi('tell'):(G&&G.sw.ph==='strike')?fi(G.sw.k==='snip'?'snip':'tear'):fi(Math.floor(c.now*2)%2?'idle1':'idle0'); c.put('rift6',x,c.FL,1,f); }
    else { const n=o>.55||st.rfGat>.5?'rift_tall2':'rift_tall'; c.put(n,x,c.FL,1,null); if(o>.75) c.put('rift_tall2',x+1,c.FL,-1,null,.6); }
    /* 틈의 테두리 빛: 단계가 오를수록 · 모을 때 그 줄 높이로 몰린다 */
    { const top=c.FL-148, bot=c.FL-2, gy=G&&G.ph==='fight'&&G.sw.pv&&G.sw.lane>=0?W.lane[G.sw.lane]:null;
      for(let y=top;y<bot;y+=2){ const t=(y-top)/(bot-top), wv=Math.sin(t*Math.PI), hw=Math.round(2+wv*(3+6*o)+Math.sin(y*.21+c.now*2.2)*1.2);
        const near=gy!=null?Math.max(0,1-Math.abs(y-gy)/14):0, a=(.08+.18*o+.6*near*st.rfGat)*(1-.5*rec);
        if(a<.05) continue; X.fillStyle=near*st.rfGat>.4?'rgba(246,238,255,'+a.toFixed(2)+')':'rgba(167,126,240,'+a.toFixed(2)+')'; X.fillRect(x-hw-1,y,1,1); X.fillRect(x+hw,y,1,1); }
      if(rec>0){ X.fillStyle='rgba(246,238,255,'+(.6*rec).toFixed(2)+')'; for(let y=top;y<bot;y+=3) X.fillRect(x-1+Math.round(Math.sin(y)*2),y,1,2); } } };
  /* 균열 → 가슴의 실(겹마다 한 가닥) */
  const threads=(X,c)=>{ if(st.thr<=0||st.gone) return; const rx=RFX(c), ry=HY-30;
    for(let k=0;k<st.thr;k++){ const x1=rx+(k-1)*2, y1=ry+(k-1)*6, x2=c.sx(HX)+(k-1), y2=HY+(k-1)*2, L=Math.hypot(x2-x1,y2-y1)||1, tug=c.now-st.tugT<.25?Math.sin((c.now-st.tugT)*40)*2:0, sw=Math.sin(c.now*1.3+k)*1.5+tug;
      for(let i=0;i<=L;i++){ const t=i/L, q=t*(1-t)*4, x=x1+(x2-x1)*t+sw*q, y=y1+(y2-y1)*t+3*q; X.fillStyle=(i+k*3)%7===0?'#6b3aa0':'#07040b'; X.fillRect(Math.round(x),Math.round(y),1,1); } } };
  /* 벽에 길게 드리운 둘의 그림자(진짜 불꽃 뒤) */
  let shC=null;
  const shadow=(X,c,n,x,a)=>{ const sp=K.spr(n); if(!sp) return; if(!shC) shC=document.createElement('canvas');
    /* 벽에 드리운 그림자: 실루엣은 정수 배(2배)로 또렷하게 · 아래(발)는 짙고 위로 갈수록 옅어진다 · 번지게 하지 않는다(덩어리처럼 보였다) */
    const k=2, w=sp.w*k, hh=sp.h*k; shC.width=w; shC.height=hh; const g=shC.getContext('2d'); g.imageSmoothingEnabled=false; g.clearRect(0,0,w,hh); g.drawImage(sp.fr[0].n,0,0,w,hh);
    g.globalCompositeOperation='source-in'; const gr=g.createLinearGradient(0,0,0,hh); gr.addColorStop(0,'rgba(8,4,6,.35)'); gr.addColorStop(.6,'rgba(8,4,6,.8)'); gr.addColorStop(1,'rgba(8,4,6,.95)'); g.fillStyle=gr; g.fillRect(0,0,w,hh); g.globalCompositeOperation='source-over';
    X.save(); X.globalAlpha=a; X.drawImage(shC,Math.round(x-sp.ax*k-46),Math.round(c.FL-2-hh)); X.restore(); };
  /* 날에 오른 불: 자루 → 날끝 한 줄을 달군 빛깔로(red 붉게 · white 하얗게) · 날 둘레에 불꽃 한 겹 */
  const FIRE=['#ffffff','#fff0c8','#ffd27a','#ff9a4a','#e0582a','#9a2a14'];
  const blade=(X,c,n,x,y,fi)=>{ if(!st.hot) return; const tp=c.pt(n,'tip',fi==null?null:fi,x,y,1), hl=c.pt(n,'hilt',fi==null?null:fi,x,y,1); if(!tp||!hl) return; const L=Math.hypot(tp[0]-hl[0],tp[1]-hl[1])|0, wt=st.hot>=2, fr=Math.floor(c.now*12);
    const amp=(wt?7:5)*(G&&G.ph==='burn'&&G.p.st==='push'?1.4:1);
    for(let i=3;i<=L;i++){ const t=i/L, px=Math.round(hl[0]+(tp[0]-hl[0])*t), py=Math.round(hl[1]+(tp[1]-hl[1])*t), f=.5+.5*Math.sin(c.now*9+i*.7);
      /* 불길: 날의 점마다 위로 솟는 짧은 기둥(아래 흰빛 → 위 붉게) · 뿌리 쪽이 더 높다 */
      if(!c.rm){ const hgt=Math.round(amp*(.45+.55*hsh(i,fr))*(1-.45*t)); for(let j=1;j<=hgt;j++){ const q=j/(hgt+1), ci=Math.min(5,Math.floor(q*5)+(wt?0:1)); X.fillStyle=FIRE[ci]; X.fillRect(px+((j+i+fr)%3===0?1:0),py-j,1,1); } }
      X.fillStyle=wt?(f>.5?'#ffffff':'#fff0c8'):(t>.8?'#ffd27a':f>.6?'#ff9a4a':'#e0582a'); X.fillRect(px,py,1,1); }
    if(!c.rm&&K.rand()<(wt?.8:.45)){ const t=K.rand(); c.part(hl[0]+(tp[0]-hl[0])*t+c.camX,hl[1]+(tp[1]-hl[1])*t-4,(K.rand()-.5)*10,-18-K.rand()*22,.7+K.rand()*.7,wt?(K.rand()<.5?'#ffffff':'#ffe6b0'):(K.rand()<.5?'#ff9a4a':'#ffd27a')); } };
  /* 사람들: 균열 · 단장 · 실 · 둘(이벨에게 기댄 울란) */
  const people=(X,c)=>{ stage5(c); const z=c.cut; if(z) z.ux=st.px;
    if(st.white>0){ const wx=c.sx(st.px)-40; c.blot(X,'255,170,90',wx,c.FL-70,120,.2*st.white); c.blot(X,'255,220,170',c.sx(st.px)+12,c.FL-30,70,.25*st.white); if(!st.reach) shadow(X,c,'pair_lean',c.sx(st.px),.85*st.white); }
    rift(X,c);
    const bp=bossPose(); if(bp){ c.put(bp[0],c.sx(DX),c.FL,-1,bp[1]); }
    if(st.ember&&!st.gone){ const k=c.now-st.emT; c.put('boss_free',c.sx(DX),c.FL,-1,0,clamp(1-k/1.1,0,1)); }
    threads(X,c);
    if(st.reach){ c.put('ulan_kneel1',c.sx(st.px-4),c.FL,1); c.put('ibel_reach',c.sx(st.px+14),c.FL,1); const hp=c.pt('ibel_reach','hand',0,c.sx(st.px+14),c.FL,1); if(hp&&c.now-st.rT<3){ if(EMB()) c.put('ember_dan',hp[0],hp[1]-2,1,Math.floor(c.now*6)%4); else c.put('ember',hp[0],hp[1],1); } }
    else { const pp=pairPose(), up=st.rise>0?Math.round(4*(1-sm((c.now-st.rise)/.7))):0, hit=G&&G.p.st==='hit', bl=G&&G.p.inv>0&&!hit&&!c.rm&&Math.floor(c.now*20)%2;
      const x=pairX(c,pp)+(hit?Math.round(Math.sin(c.now*60)):0); c.put(pp[0],x,c.FL+up,1,pp[1],bl?.5:1); blade(X,c,pp[0],x,c.FL+up,pp[1]); }
    /* 실을 태우는 불(공격을 누르고 있는 동안 · 다 탄 뒤 잠깐) */
    if(G&&(G.ph==='burn'||G.ph==='end')){ const need=W.layerT[3-G.layer]||1, k=G.ph==='burn'?clamp(G.prog/need,0,1):1, on=G.ph==='end'||G.p.st==='push';
      const pp=pairPose(), x0=pairX(c,pp), tp=c.pt(pp[0],'tip',pp[1],x0,c.FL,1)||[x0+24,c.FL-6], kx=c.sx(HX), ky=HY;
      /* 날끝에서 매듭까지 불길이 한 줄로 건너간다(누르고 있는 동안) */
      if(on){ const L=Math.hypot(kx-tp[0],ky-tp[1])||1, n=Math.round(L); for(let i=0;i<n;i+=1){ const t=i/n, wv=Math.sin(t*9-c.now*14)*(1.5+2*k)*Math.sin(t*Math.PI), x=Math.round(tp[0]+(kx-tp[0])*t), y=Math.round(tp[1]+(ky-tp[1])*t+wv);
          X.fillStyle=t>.85?'#ffffff':(i+Math.floor(c.now*30))%4?'#ffd27a':'#ff9a4a'; X.fillRect(x,y,1,1+(k>.5?1:0)); }
        if(!c.rm&&K.rand()<.8){ const t=K.rand(); c.part(tp[0]+(kx-tp[0])*t+c.camX,tp[1]+(ky-tp[1])*t,(K.rand()-.5)*20,-10-K.rand()*30,.5+K.rand()*.5,K.rand()<.4?'#ffffff':'#ffb060'); } }
      const kk=G.ph==='end'?1:clamp(.25+.5*k+.12*(3-G.layer),0,1); c.blot(X,'255,200,120',kx,ky,10+14*kk+(3-G.layer)*4,.5*kk); if(G.ph==='end'){ if(st.endAt==null) st.endAt=c.now; const e=c.now-st.endAt, fi=e<.55?Math.min(6,Math.floor(e/.55*7)):7+Math.floor(c.now*8)%3;
        /* 마지막 매듭이 타는 불: 매듭에서 솟아 단장의 머리 위까지(불혀 다발 · 하얀 덩어리 말고 진짜 불) */
        c.put('flame_mem',kx,HY+16,1,fi,1); if(!c.rm&&K.rand()<.5) c.part(kx+(K.rand()-.5)*16+c.camX,HY-20-K.rand()*20,(K.rand()-.5)*12,-20-K.rand()*20,.8,K.rand()<.5?'#ffffff':'#ffd27a'); } else st.endAt=null; }
    /* 불티가 된 단장 */
    if(st.ember){ const k=c.now-st.emT, y=k<1.4?HY-4-Math.sin(k*3)*2:HY-4-(k-1.4)*(k-1.4)*60; if(y>-60){ if(EMB()) c.put('ember_dan',c.sx(DX),Math.round(y),1,Math.floor(c.now*6)%4); else c.put('ember_soul',c.sx(DX),Math.round(y),1); } } };

  /* ── 위 겹(어둠 위): 베기 · 말 · 떨어진 말 · 불 ── */
  const laneY=l=>W.lane[l|0];
  /* 베기의 띠(pixelfx slash-wipe의 식어 가는 띠를 옮겼다): 날끝 x0에서 뒤(오른쪽)로 갈수록 식는다 */
  const RAMP=['#f6eeff','#d8c2ff','#a77ef0','#7442c8','#4a1e8e','#2a0e52','#14071f'];
  const smear=(X,c,y,x0,x1,age,th)=>{ const Ls=26; th=th||3; for(let x=Math.max(Math.floor(x0),Math.floor(c.camX)-4);x<=Math.min(x1,c.VW+c.camX+4);x++){ const d=x-x0, sxp=Math.round(c.sx(x));
      if(sxp<-2||sxp>c.VW+2) continue; let col; if(d<1) col=RAMP[0]; else if(d<2) col=RAMP[1]; else { const q=(d-2)/Ls+age*3; col=q<.3?RAMP[2]:q<.55?RAMP[3]:q<.8?RAMP[4]:q<1.1?RAMP[5]:RAMP[6]; }
      X.fillStyle=col; X.fillRect(sxp,y-(th>>1),1,th); if(d<4){ X.fillStyle='rgba(216,194,255,.5)'; X.fillRect(sxp,y-(th>>1)-1,1,1); X.fillRect(sxp,y+(th>>1)+1,1,1); } } };
  /* 위에서 내리꽂는 실(lash): 세로 띠 */
  const vsmear=(X,c,x,y0,y1,age)=>{ for(let y=y0;y<=y1;y++){ const q=(y1-y)/60+age*3, col=age<.06?RAMP[0]:q<.3?RAMP[1]:q<.6?RAMP[2]:q<.9?RAMP[3]:RAMP[5]; X.fillStyle=col; X.fillRect(x-1,y,3,1); if(age<.08){ X.fillStyle='rgba(216,194,255,.5)'; X.fillRect(x-2,y,1,1); X.fillRect(x+2,y,1,1); } } };
  const sweepFx=(X,c)=>{ if(!G) return; const s=G.sw;
    const ox=c.sx(W.RX), rxs=RFX(c);
    /* 균열에서 그 줄로 내리뻗은 실(등 뒤) */
    const drop=(y,a)=>{ X.fillStyle='rgba(20,8,34,'+a.toFixed(2)+')'; const y0=y-26; for(let yy=y0;yy<y;yy++){ const t=(yy-y0)/(y-y0); X.fillRect(Math.round(rxs+(ox-rxs)*t+Math.sin(yy*.3+c.now*4)*(1-t)),yy,1,1); } };
    st.rfGat=0;
    if(G.ph==='fight'&&(s.pv||s.ph==='strike')){ const tell=s.ph==='tell', k=s.k;
      if(k==='lash'){ /* 내리꽂기: 미리 보기 = 둘의 머리 위에 늘어진 실 · 예고 = 그 자리를 붉은 기둥으로 */
        if(s.cx==null){ const hx=c.sx(G.p.x)+2, fl=c.rm?1:.5+.5*Math.sin(c.now*8); X.fillStyle='rgba(170,110,240,'+(.25+.25*fl).toFixed(2)+')'; for(let y=6;y<c.FL-70;y+=3) X.fillRect(hx+Math.round(Math.sin(y*.2+c.now*3)*2),y,1,2); }
        else if(tell){ const q=1-s.t/(W.lashTell*(G.o.ember?W.ember.tell:1)), x=Math.round(c.sx(s.cx)), hw=W.lashW, bl=!c.rm&&q>.6&&Math.floor(c.now*18)%2;
          X.fillStyle='rgba(255,70,90,'+((.15+.25*q)*(bl?.5:1)).toFixed(2)+')'; X.fillRect(x-hw,c.FL-96,hw*2+1,96);
          X.fillStyle='rgba(255,90,106,'+(.5+.5*q).toFixed(2)+')'; for(let y=c.FL-96;y<c.FL;y+=3){ X.fillRect(x-hw,y,1,1); X.fillRect(x+hw,y,1,1); } X.fillRect(x-hw-2,c.FL,hw*2+5,1);
          if(K.has('fx_tell')) c.put('fx_tell',x,c.FL-100,1,Math.min(5,Math.floor(q*6))); st.rfGat=q; } }
      else { const y=laneY(s.lane), reach=W.RX-s.L, rs=Math.max(c.sx(reach),-2);
        drop(y,tell?.9:.45); st.rfGat=tell?1-s.t/.6:0;
        /* 미리 보기: 등 뒤의 매듭이 그 줄로 빛나고 · 베기가 닿을 끝에 작은 표시 */
        const fl=c.rm?1:.6+.4*Math.sin(c.now*10); X.fillStyle='rgba(190,120,255,'+(.35*fl+.2).toFixed(2)+')'; X.fillRect(ox-1,y-2,3,5);
        if(!tell&&s.ph==='rest'){ X.fillStyle='rgba(170,110,240,.35)'; for(let x=Math.round(rs);x<ox;x+=6) X.fillRect(x,y,2,1); }
        if((s.lane===1||k==='snip')&&reach>c.camX-4){ X.fillStyle=tell?'#ff5a6a':'rgba(255,110,120,.6)'; X.fillRect(Math.round(rs),y-5,1,9); X.fillRect(Math.round(rs)-1,y+4,3,1); X.fillRect(Math.round(rs)-1,y-5,3,1); }
        if(k==='snip'&&K.has('rift_snip')) c.put('rift_snip',Math.round(rs)-6,y,1,Math.floor(c.now*10)%3);
        if(tell){ const q=1-s.t/W.tell, bl=!c.rm&&q>.6&&Math.floor(c.now*18)%2; X.fillStyle='rgba(255,70,90,'+((.4+.5*q)*(bl?.5:1)).toFixed(2)+')'; for(let x=Math.round(rs);x<ox;x+=2) X.fillRect(x,y,1,1); } } }
    /* 지난 수의 자취 */
    const tr=st.trail; if(tr){ const age=c.now-tr.t0; if(age>.45) st.trail=null; else if(tr.k==='lash'){ const x=Math.round(c.sx(tr.cx)), y1=c.FL-1, y0=Math.round(y1-(y1-6)*sm(age/.06)); vsmear(X,c,x,Math.max(6,y0),y1,age); }
      else { const y=laneY(tr.lane), reach=W.RX-tr.L, e=reach+(W.RX-reach)*(1-sm(age/.08));
        if(age<.12) smear(X,c,y,Math.max(reach,e),W.RX,age,tr.k==='snip'?3:3+(G.said>=4?2:0)); else { X.fillStyle='rgba(167,126,240,'+(.7*(1-age/.45)).toFixed(2)+')'; for(let x=Math.max(reach,c.camX-2);x<W.RX;x++) if((x+y)%3===0) X.fillRect(Math.round(c.sx(x)),y,1,1); } } }
    /* 흰 말을 비켜 가는 베기 */
    for(const b of st.bends){ const age=c.now-b.t0; if(age>.5) continue; const y=laneY(b.lane), wx=G.tw?G.tw.x:b.x, bw=twW+10, l0=wx-bw-4, l1=wx+8;
      const a=1-age/.5, reach=c.camX-4; for(let x=Math.max(reach,-8);x<W.RX;x++){ let yy=y; if(x>l0&&x<l1){ const t=(x-l0)/(l1-l0); yy=y+Math.round(Math.sin(t*Math.PI)*(b.lane===0?-12:12)); }
        const near=x>l0&&x<l1; X.fillStyle=age<.12?(near?'#ffe6b0':RAMP[2]):'rgba(116,66,200,'+a.toFixed(2)+')'; X.fillRect(Math.round(c.sx(x)),yy,1,age<.12?2:1); } }
    st.bends=st.bends.filter(b=>c.now-b.t0<.5); };
  let twW=0;
  /* 입에서 나오는 말: 입(둘의 앞) 왼쪽으로 넘친 글자는 아직 말해지지 않은 것이라 그리지 않는다 */
  const mouthX=c=>Math.round(c.sx(st.px+12));
  const clipPut=(X,g,x,y,k,mx)=>{ x=Math.round(x); const cut=Math.max(0,Math.ceil((mx-x)/k)); if(cut>=g.w) return; X.drawImage(g.c,cut,0,g.w-cut,g.h,x+cut*k,Math.round(y),(g.w-cut)*k,g.h*k); };
  const STYOF=i=>i>=3?'hot':'angry';
  const wordFx=(X,c)=>{
    /* 쌓인 말 */
    const pale=!!(G&&(G.ph==='hush'||G.cho)); let lying=0, ash=0;
    st.pile.forEach(p=>{ const age=c.now-(p.t0!=null?p.t0:-99); if(age>=PH+PC*.6) ash++; });
    heap(X,c,ash,pale);
    st.pile.forEach(p=>{ const age=c.now-(p.t0!=null?p.t0:-99); if(age>=PH+PC) return; const g=glyph(words()[p.i],pale?'pale':'grey'), q=pileAt(), x=Math.round(c.sx(q[0])-g.w/2), y=q[1]-g.h+3-lying*(g.h-3); lying++;
      if(age<PH||c.rm){ gput(X,g,x,y,c.rm?clamp((PH+PC-age)/PC,0,1):.95); return; }
      const k=(age-PH)/PC; for(let col=0;col<g.w;col+=2){ const th=hsh(col,p.i*31+7)*.7; if(k<th){ X.drawImage(g.c,col,0,2,g.h,x+col,y,2,g.h); continue; } const f=(k-th)/.3; if(f>=1) continue; X.globalAlpha=1-f; X.drawImage(g.c,col,0,2,g.h,x+col,Math.min(y+Math.round(f*f*14),FL0()-g.h+3),2,g.h); X.globalAlpha=1; } });
    /* 가슴에 박힌 말: 닿는 순간 두 배로 부풀었다가 붉게 식는다 */
    if(st.slam){ const s=st.slam, k=(c.now-s.t0)/.45; if(k>=1){ st.fall.push({i:s.i,t0:c.now}); st.slam=null; } else { const g=glyph(words()[s.i],k<.5?'hot':STYOF(s.i)), z=k<.25?2:1, x=c.sx(HX)-g.w*z/2, y=HY-g.h*z/2;
        gput(X,g,x+(c.rm?0:Math.round(Math.sin(c.now*70)*(1-k)*2)),y,1,z); } }
    /* 떨어지는 말(닿은 뒤 가슴에서 발치로) */
    for(const f of st.fall){ const k=(c.now-f.t0)/.55, q=pileAt(); if(k>=1){ f.done=1; continue; } const g=glyph(words()[f.i],k<.3?'hot':'grey'), x=HX+(q[0]-HX)*sm(k), y=HY+(q[1]-HY)*k*k;
      gput(X,g,c.sx(x)-g.w/2,y-g.h+3); }
    st.fall=st.fall.filter(f=>{ if(f.done){ st.pile.push({i:f.i,t0:c.now}); return false; } return true; });
    /* 날아가는 말: 몸의 자세를 따라 줄을 옮긴다 · 가슴 앞에서 가슴 높이로 빨려 든다 · 마지막 말은 두 배 */
    /* 말 모으기(PLAY 3단계): 누르고 있는 동안 입 앞에서 글자 덩이가 부풀고 · 큰 말 문턱을 넘으면 불빛이 단단해진다 */
    if(G&&G.chg>0&&!G.w){ const W0=JY.WN.chg, q=Math.min(1,G.chg/W0.max), hard=G.chg>=W0.big, g=glyph(words()[Math.min(4,G.said)],STYOF(G.said)), z=hard?2:1, x=c.sx(st.px)+12, y=laneY(G.p.du>.5?1:0);
      c.blot(X,hard?'255,190,90':'255,120,40',x+g.w*z/2,y,8+g.w*z*.5*q,.12+.25*q); X.globalAlpha=.45+.55*q; clipPut(X,g,x,Math.round(y-g.h*z/2)+(c.rm?0:Math.round(Math.sin(c.now*40)*q)),z,mouthX(c)); X.globalAlpha=1; }
    if(G&&G.w){ const w=G.w, big=w.i>=4||w.big?2:1, g=glyph(words()[w.i],STYOF(w.i)), k=sm((w.x-180)/20), y=w.y+(HY-w.y)*k, jit=!c.rm&&w.i>=3?Math.round(Math.sin(c.now*(w.i>=4?50:30))):0, x=Math.max(2,c.sx(w.x)+4-g.w*big);
      c.blot(X,w.i>=4?'255,90,30':'255,120,40',x+g.w*big/2,y,g.w*big*.6,.2+.06*w.i); clipPut(X,g,x,Math.round(y-g.h*big/2)+jit,big,mouthX(c));
      if(!c.rm&&K.rand()<.5+.1*w.i) c.part(w.x-g.w*big+c.camX+2,y+(K.rand()-.5)*6*big,-20-K.rand()*20,(K.rand()-.5)*8,.35,K.rand()<.5?'#ff9a4a':'#ffd27a'); }
    /* 잘린 말: 베기를 따라 위아래 두 쪽으로 갈라져 떨어진다 */
    for(const hf of st.halves){ const k=c.now-hf.t0; if(k>1) continue; const g=hf.g, z=hf.z||1, half=Math.floor(g.h/2), a=clamp(1-(k-.4)/.6,0,1);
      for(const top of [1,0]){ const vy=top?-30:10, y=hf.y+(top?0:half*z)+vy*k+90*k*k, x=c.sx(hf.x)+(top?-1:1)*k*6; X.globalAlpha=a; X.drawImage(g.c,0,top?0:half,g.w,top?half:g.h-half,Math.round(x),Math.round(y),g.w*z,(top?half:g.h-half)*z); X.globalAlpha=1; }
      if(k<.08){ X.fillStyle='#f6eeff'; X.fillRect(Math.round(c.sx(hf.x))-2,Math.round(hf.y+half*z),g.w*z+4,1); } }
    st.halves=st.halves.filter(hf=>c.now-hf.t0<=1);
    /* 흰 말(마지막 말): 두 배로, 천천히 */
    if(G&&G.tw&&G.ph==='true'&&K.mode==='scene'){ const L=trueW(), gs=L.map(t=>glyph(t,'white')), z=1, wmax=Math.max(...gs.map(g=>g.w)); twW=wmax*z; const br=c.rm?1:.85+.15*Math.sin(c.now*3), mx=mouthX(c), x=Math.max(mx,c.sx(G.tw.x)+4-wmax*z), y=HY-gs[0].h*z-2;
      c.blot(X,'255,200,120',Math.max(mx,x)+wmax/2*z,HY,wmax*z*.7,.4*br); gs.forEach((g,i)=>gput(X,g,x+(wmax-g.w)*z/2,y+i*(g.h-3)*z,null,z));
      if(!c.rm&&K.rand()<.6) c.part(G.tw.x-wmax*z+c.camX+K.rand()*wmax*z,HY+(K.rand()-.5)*30,(K.rand()-.5)*6,-10-K.rand()*12,.9,'#fff2d0'); }
    /* 닿는 순간 가슴이 붉게 한 번 */
    if(st.landF!=null){ const k=c.now-st.landF; if(k<.6){ c.put('knot_chest',c.sx(HX),HY,1,Math.min(2,3-st.thr)); c.blot(X,'255,60,40',c.sx(HX),HY,14+st.ph*3,.5*(1-k/.6)); } else st.landF=null; }
    /* 실 태우기: 가슴의 매듭 둘레에 차오르는 고리(겹마다 하나씩 큰 고리) */
    if(G&&G.ph==='burn'){ const need=W.layerT[3-G.layer]||1, k=clamp(G.prog/need,0,1), n=28, cx=c.sx(HX), cy=HY, r=11+(3-G.layer)*3;
      for(let i=0;i<n;i++){ const on=i/n<k, a=i/n*Math.PI*2-Math.PI/2; X.fillStyle=on?'#fff2d0':'rgba(255,200,140,.28)'; X.fillRect(Math.round(cx+Math.cos(a)*r),Math.round(cy+Math.sin(a)*r),1,1); }
      for(let j=0;j<3-G.layer;j++){ X.fillStyle='rgba(255,240,200,.5)'; X.fillRect(cx-8+j*6,cy+r+3,4,1); } }
    /* 실이 끊기는 순간: 하얀 고리가 퍼진다 */
    { const k=c.now-st.snap; if(k>=0&&k<.5){ const r=Math.round(6+k*90), cx=c.sx(HX); X.fillStyle='rgba(255,246,220,'+(1-k/.5).toFixed(2)+')'; for(let i=0;i<48;i++){ const a=i/48*Math.PI*2; X.fillRect(Math.round(cx+Math.cos(a)*r),Math.round(HY+Math.sin(a)*r*.7),2,1); } } }
    /* 마지막 말의 단계: 가장자리를 어둡게 좁힌다(화면 좌표) */
    if(G&&G.ph==='fight'&&G.said>=4&&!c.rm){ const k=sm((c.now-st.phT)/1.2); X.save(); X.setTransform(1,0,0,1,0,0); const b=Math.round(c.VH*.07*k); X.fillStyle='#000'; X.fillRect(0,0,c.VW,b); X.fillRect(0,c.VH-b,c.VW,b); X.restore(); } };

  const lightHoles=(hole,c)=>{ const x=c.sx(st.px)+10, wt=st.white, bk=G&&(G.ph==='burn'||G.ph==='end');
    hole(x,c.FL-26,(bk?60:34)+wt*90,.55+wt*.4); if(wt>0){ hole(x-70,c.FL-70,120*wt,.6*wt); hole(x-150,c.FL-60,80*wt,.3*wt); }
    hole(c.sx(HX),HY,16+(st.landF!=null?10:0)+(bk?40+(3-(G?G.layer:3))*14:0),.5);
    hole(RFX(c),c.FL-70,24+st.rfO*20+st.rfGat*16,.25+st.rfGat*.25);
    if(G&&G.tw&&G.ph==='true') hole(c.sx(G.tw.x)-30,HY,50,.7); if(st.ember) hole(c.sx(DX),HY-10,22,.6); };

  /* ── 위 띠: 한 말 다섯 칸 ── */
  let hudK='';
  const hudDraw=el=>{ if(!G||G.ph==='hush'||G.ph==='true'||G.ph==='flame'){ if(hudK!=='x'){ el.textContent=''; hudK='x'; } return; } const n=G.said, ph=G.ph, key=n+'|'+(ph==='fight'?0:1)+'|'+G.layer;
    if(key===hudK) return; hudK=key; const ws=words();
    if(ph==='burn'||ph==='end'){ el.innerHTML=UI.h`<div class="jy-wd burn" aria-label="${'실 '+G.layer+'겹'}"><span class="jy-wdl">실</span>${['한 겹','또 한 겹','마지막 한 겹'].map((t,i)=>h`<i class="${i<3-G.layer?'on':i===3-G.layer?'nx':''}">${t}</i>`)}</div>`; return; }
    el.innerHTML=UI.h`<div class="jy-wd" aria-label="${'한 말 '+n+' / 5'}"><span class="jy-wdl">한 말</span>${ws.map((t,i)=>h`<i class="${i<n?'on':i===n&&ph==='fight'?'nx':''}">${i<n?t:'· · ·'}</i>`)}</div>`; };

  /* ── 도움말 ── 앞의 몇 번과, 잘리거나 맞은 바로 뒤 · 새 수가 처음 나올 때 */
  let hintK='', help=0, seenPat={};
  const hintSet=k=>{ if(k===hintK) return; hintK=k; const g=K.gk;
    K.hint(!k?'':k==='talk'?h`${g('talk')} 누르고 있다 놓으면 말이 날아간다(오래 모을수록 크고 단단하다) · 말은 둘의 자세를 따라 줄을 옮긴다`:k==='top'?h`윗줄 베기 · ${g('down')} 숙여 몸도 말도 피한다`
      :k==='bot'?h`아랫줄 베기 · 붉은 끝 밖으로 물러선다`:k==='snip'?h`말 끊기 · 붉은 줄에서 말을 비킨다(윗줄 ${g('down')} · 아랫줄 일어서기)`
      :k==='lash'?h`내리꽂기 · 붉은 기둥 밖으로 ${g('move')} 비켜 선다`:k==='fly'?h`말을 지킨다 · 윗줄 ${g('down')} · 아랫줄 일어서기`
      :k==='burn'?h`${g('atk')} 누르고 있기 · 실이 한 겹씩 탄다`:''); };
  const hintOf=()=>{ if(!G) return ''; if(G.ph==='burn') return 'burn'; if(G.ph!=='fight') return ''; const s=G.sw;
    if(s.pv&&(s.k==='snip'||s.k==='lash')&&(seenPat[s.k]|0)<2) return s.k;
    if(G.said>=3&&help<=0) return ''; if(!s.pv) return G.w?'fly':'talk'; if(s.k==='snip'||s.k==='lash') return help>0?s.k:''; return s.lane===0?'top':'bot'; };

  /* ── 사건 → 소리 · 대사 · 효과 ── */
  const PAD_F=[{k:'l'},{k:'r'},{k:'d',t:'숙이기',a:'숙이기'},{k:'talk',t:'부르기',cls:'talk'}], PAD_B=[{k:'atk',t:'태우기',cls:'atk'}], PAD_N=[];
  let warnN=[0,0], cutI=0, owI=0, downing=0; const nx={f:null};
  const sayOne=(key,i)=>{ const L=T(key); if(!L.length) return; K.say([L[Math.min(i,L.length-1)]],key); };
  const burst=(x,y,n,cols,sp)=>{ for(let i=0;i<n;i++) K.part(x+(K.rand()-.5)*8,y+(K.rand()-.5)*8,(K.rand()-.5)*sp,-sp*.3-K.rand()*sp*.6,.6+K.rand()*.6,cols[i%cols.length],1); };
  const onEv=()=>{ if(!G) return;
    for(const e of G.ev){ const k=e.k;
      if(k==='charge'){ K.sfx('jyMem',1); }
      else if(k==='halfword'){ K.sfx('jyWordCut'); K.shake(1,.15,-1,0); K.vib(.15,.15,40); }
      else if(k==='send'){ if(e.big){ K.shake(1.5,.2,1,0); K.vib(.3,.3,90); } K.sfx('jyWord',e.i); sayOne('w_say',e.i); if(e.i>=4){ K.shake(2,.25,1,0); K.vib(.3,.4,120); } }
      else if(k==='land'){ const i=e.i; K.sfx('jyHeart'); K.sfx('jyWord',i+5); st.landF=K.now; st.slam={i,t0:K.now}; st.rfRec=K.now; K.layer(ROW[i],1,1.5);
        K.hitstop(4+i*2); K.shake(1+i*.5,.25+i*.05,1,0); K.vib(.2+i*.1,.3,60+i*30); burst(HX,HY,10+i*6,['#ffd27a','#ff9a4a','#ffffff'],60+i*10);
        if(i>=4){ K.cut({cut:'flash',a:.6,c:'white'}); K.cut({cut:'slow',k:.4,t:1}); }
        nx.f=()=>{ sayOne('w_land',i); if(i===1){ const L=T('w_still'); if(L.length) K.say(L,'w_still'); } }; }
      else if(k==='recoil'){ K.sfx('jyTremble',.3); }
      else if(k==='phase'){ const n=e.n; st.ph=n; st.phT=K.now; st.rfOpen=.25+.2*n; K.sfx('jySweep'); if(n>=2) K.sfx('jyTremble',.5+.1*n);
        K.shake(1+.4*n,.5,0,1); for(let i=0;i<10+n*6;i++) K.part(DX+8+(K.rand()-.5)*12,K.FL-60-K.rand()*80,(K.rand()-.5)*50,(K.rand()-.5)*50,.6+K.rand()*.5,K.rand()<.5?'#a77ef0':'#d8c2ff',1);
        if(n===3) K.cut({cut:'light',c:'violet',a:.3,in:.15,hold:.2,out:.9});
        if(n===4){ K.cut({cut:'light',c:'violet',a:.45,in:.2,hold:.4,out:1.4}); } }
      else if(k==='cutword'){ const w=words()[e.i], z=e.i>=4?2:1, g=glyph(w,STYOF(e.i)), y=e.y!=null?e.y:laneY(e.lane); st.halves.push({g,z,x:e.x+4-g.w*z,y:y-Math.floor(g.h*z/2),t0:K.now}); K.sfx('jyWordCut'); K.hitstop(4); K.shake(1.5,.2,-1,0); K.vib(.2,.4,80);
        for(let i=0;i<16;i++) K.part(e.x-(K.rand()*g.w*z)+4,y+(K.rand()-.5)*4,(K.rand()-.5)*60,-20-K.rand()*40,.5+K.rand()*.4,K.rand()<.5?'#d8c2ff':'#ffd27a',1);
        const L=T('w_cut'), j=cutI<4?cutI:1+(cutI%3); cutI++; if(L.length) K.say([L[Math.min(j,L.length-1)]],'w_cut'); help=2; }
      else if(k==='save'){ K.sfx('jyWord',7); for(let i=0;i<8;i++) K.part(e.x-K.rand()*20,e.y+(K.rand()-.5)*8,(K.rand()-.5)*30,-10-K.rand()*20,.45,K.rand()<.5?'#ffffff':'#ffe6b0',1); }
      else if(k==='sweepTell'){ K.sfx('jyTremble',e.pat==='lash'?.6:.4); if(e.pat==='snip'||e.pat==='lash'){ seenPat[e.pat]=(seenPat[e.pat]|0)+1; } }
      else if(k==='warn'){ const ln=e.lane<0?0:e.lane; if(e.pat!=='lash'&&(warnN[ln]<3||help>0)){ warnN[ln]++; const L=T('w_hit'), near=G&&G.w&&G.w.x<st.px+100; if(L[ln]&&!near) K.say([L[ln]],'w_hit'); } }
      else if(k==='sweep'){ K.sfx('jySweep'); st.trail={k:e.pat,lane:e.lane,L:e.L,cx:e.cx,t0:K.now}; if(help>0) help--;
        if(e.pat==='lash'){ K.sfx('jyThud'); K.shake(2,.2,0,1); for(let i=0;i<10;i++) K.part(e.cx+(K.rand()-.5)*12,K.FL,(K.rand()-.5)*60,-10-K.rand()*40,.5,K.rand()<.5?'#a77ef0':'#3a3040',1); } }
      else if(k==='hit'){ K.sfx('jyThud'); K.hitstop(6); K.shake(3,.3,-1,0); K.flash(.25); K.vib(.5,.5,160); K.pips(G.pip,G.pip0);
        const px=G.p.x; for(let i=0;i<10;i++) K.part(px+(K.rand()-.5)*10,e.lane>=0?laneY(e.lane):K.FL-30,(K.rand()-.5)*50,-10-K.rand()*30,.4,'#d8c2ff',1);
        if(e.left>0){ const L=T('w_ow'); if(L.length) K.say([L[Math.min(owI++,L.length-1)]],'w_ow'); } help=2; }
      else if(k==='down'){ downing=1; }
      else if(k==='idle'){ const L=T('w_idle'); if(L.length) K.say(L,'w_idle'); }
      else if(k==='silence'){ K.mstop(); K.pad(PAD_N); K.quiet(); K.pips(null); hintSet(''); st.rfOpen=.35; }
      else if(k==='bend'){ st.bends.push({lane:e.lane,x:e.x,t0:K.now}); st.rfRec=K.now; K.sfx('jySweep'); if(e.n===1) K.sfx('jyWordTrue'); K.shake(1,.15,0,1);
        for(let i=0;i<8;i++) K.part(e.x-K.rand()*twW,laneY(e.lane),(K.rand()-.5)*30,(K.rand()-.5)*20,.4,'#ffe6b0'); }
      else if(k==='true'){ K.sfx('jyWordTrue'); K.flash(.7); K.hitstop(10); K.shake(3,.4,1,0); K.vib(.6,.6,300); st.rfRec=K.now; st.rfOpen=.15; burst(HX,HY,40,['#ffffff','#fff2d0','#ffd27a'],90);
        K.cut({cut:'light',c:'white',at:'w_chest',a:.9,in:.08,hold:.5,out:1.2,rays:1});
        nx.f=()=>K.play('w_flame',{lb:true,then:()=>{ K.cut({cut:'cam',at:'w_mid',z:1,t:1.2}); }}); }
      else if(k==='flame'){ K.pad(PAD_B); K.music('jyFlame'); }
      else if(k==='tug'){ st.tugT=K.now; if(!e.on) K.sfx('jyTremble',.25); }
      else if(k==='layer'){ const n=e.n; st.thr=Math.max(0,2-n); st.snap=K.now; st.burnF=n+1; K.sfx('jyLayer'); K.sfx('jyHeat'); if(n>=1) K.sfx('jyTrueFlame');
        K.hitstop(6+n*4); K.shake(1.5+n,.3+n*.1,0,-1); K.flash(.25+n*.2); K.vib(.3+n*.2,.5,120+n*100); sayOne('w_layer',n);
        burst(HX,HY,20+n*14,['#ffffff','#ffd27a','#ff9a4a','#6b3aa0'],60+n*20);
        if(n===0) K.cut({cut:'cam',at:'w_mid',z:2,t:.8});
        if(n===1){ K.cut({cut:'cam',at:'w_chest',z:2,t:.9}); K.cut({cut:'slow',k:.5,t:.8}); }
        if(n>=2){ K.cut({cut:'slow',k:.3,t:1.4}); K.cut({cut:'light',c:'white',at:'w_chest',a:1,in:.1,hold:1,out:1.4,rays:1}); st.rfOpen=.05; K.pad(PAD_N); hintSet(''); } } } };

  let G0seed=0, botI=null;
  UI.jy.scene('word',{
    pad:PAD_F,
    enter(sc,S,kit,o){ reset(); stage5(null); G0seed=o.seed>>>0; botI=null; G=JY.mnew('word',o.seed,{id:sc.id||'c5_danjang'},S); st.px=G.p.x;
      warnN=[0,0]; cutI=0; owI=0; nx.f=null; downing=0; help=0; hintK='-'; hudK=''; seenPat={};
      kit.cam.bounds(400); kit.cam.set(136); kit.ibel(st.px); kit.pips(G.pip,G.pip0); kit.pad(PAD_F); hintSet('talk');
      kit.layers({yor:0,mira:0,dorn:0,fei:0,chief:0},.6);
      try{ if(document.fonts) document.fonts.load(FONT).then(()=>{ fontOk=true; }); }catch(e){} },
    step(dt,inp,kit){ if(!G) return; if(downing){ if(downing===1){ downing=2; kit.quiet(); kit.play('w_down',{then:()=>{ G=null; kit.down({}); }}); } return; }
      JY.mstep(G,dt,inp); onEv(); st.px=G.p.x; kit.ibel(st.px);
      if(G&&G.ph==='true'&&G.tw) kit.cam.to(Math.round((G.tw.x+st.px)/2)+20);
      if(nx.f){ const f=nx.f; nx.f=null; f(); }
      if(G&&G.cho){ const key=G.cho, L=JY.cho(key); G.cho='open'; const go=()=>kit.choice(L,{title:'끝맺음',bust:'ulan',keep:1,then:i=>{ G.cho=key; if(!JY.msay(G,i)) return; kit.pad(PAD_N);
          /* 무게 있는 한 줄 → 흰 말이 느리게 날아간다 */
          kit.play([{s:'울란',t:L[i].t,w:'jyWordTrue'}],{lb:true,then:()=>{ kit.cut({cut:'cam',at:'w_mid',z:2,t:1}); kit.cut({cut:'slow',k:.6,t:3}); }}); }});
        kit.play('w_silence',{lb:true,then:go}); return; }
      if(G) hintSet(hintOf());
      const d=G&&JY.mdone(G); if(d==='win'){ const r=JY.MODE.word.result(G); hintSet(''); kit.pips(null); G=null; kit.done({tro:r.tro,flag:r.flag}); } },
    draw(X,c){ st.ld=c.now; people(X,c); },
    over(X,c){ sweepFx(X,c); wordFx(X,c); },
    lights:lightHoles,
    hud:hudDraw,
    exit(){ G=null; hintSet(''); K.pips(null); hintK='-'; },
    bot(){ if(!G||G.cho) return {}; if(!botI) botI=JY.MODE.word.bot(G0seed^0x5bd1e995,{}); return botI.inp(G); },
    peek(){ return G?{ph:G.ph,said:G.said,cuts:G.cuts,hits:G.hits,pip:G.pip,x:Math.round(G.p.x),duck:G.p.du,w:G.w?{i:G.w.i,y:Math.round(G.w.y),x:Math.round(G.w.x)}:null,sw:{ph:G.sw.ph,k:G.sw.k,lane:G.sw.lane,L:G.sw.L,pv:G.sw.pv},layer:G.layer,cho:G.cho}:null; } });

  /* ── 컷신의 자리: c5_open(단장 앞에 선다) · c5_flame(진짜 불꽃 뒤) ── */
  /* 오래(0.5초 넘게) 그리지 않았다가 다시 그리면 새로 들어온 것이다(장 선택 · 다시 보기) */
  const fresh=c=>{ const f=c.now-(st.ld||-9)>.5; st.ld=c.now; return f; };
  const cutDef={draw(X,c){ G=null; people(X,c); }, over(X,c){ wordFx(X,c); }, lights:lightHoles};
  UI.jy.cut('c5_open',{draw(X,c){ if(fresh(c)){ reset(); st.thr=3; } cutDef.draw(X,c); }, over:cutDef.over, lights:cutDef.lights});
  UI.jy.cut('c5_flame',{draw(X,c){ if(fresh(c)){ reset(); st.white=.4; st.hot=2; st.wT=-9; st.rfOpen=.05; st.rfO=.05; st.px=W.burnX; st.pile=[0,1,2,3,4].map(i=>({i})); } st.thr=0; cutDef.draw(X,c); }, over:cutDef.over, lights:cutDef.lights, tintA:.45});
  /* 대본 표시 */
  K.beat('lean',()=>{ stage5(null); st.rise=K.now; st.px=W.x0; });
  K.beat('blade_white',()=>{ st.hot=2; K.shake(2,.4,0,-1); for(let i=0;i<30;i++) K.part(st.px+20+(K.rand()-.5)*20,K.FL-20-K.rand()*30,(K.rand()-.5)*40,-20-K.rand()*50,1+K.rand(),'#ffffff'); });
  K.beat('true_flame',()=>{ st.hot=1; st.white=1; st.wT=K.now; K.flash(1); K.shake(3,.5,0,-1); K.vib(.6,.6,500); K.music('jyFlame');
    for(let i=0;i<60;i++) K.part(st.px+10+(K.rand()-.5)*24,K.FL-30+(K.rand()-.5)*36,(K.rand()-.5)*70,-30-K.rand()*70,1+K.rand(),K.rand()<.5?'#ffffff':'#ffd27a'); });
  K.beat('eyes',()=>{ st.thr=0; st.eyes=0; st.eT=K.now; const t0=K.now; const go=(n,ms)=>setTimeout(()=>{ if(st.eT===t0) st.eyes=n; },ms); go(1,800); go(2,1600); });
  K.beat('reach',()=>{ st.reach=1; st.rT=K.now; st.eyes=-1; });
  K.beat('danjang_ember',()=>{ st.ember=1; st.emT=K.now; K.sfx('jyEmberFall',4); K.trophy('t_grown'); setTimeout(()=>{ st.gone=1; },1100); });
})();
