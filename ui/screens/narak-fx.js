/* 떨어지는 나락의 그림(UI.nkfx): 싸움 캔버스 그리기 · 이펙트 · 유물과 석판 아이콘.
   셈은 하지 않는다(G를 읽기만 한다). 난수는 UI.rand만 쓴다. 움직임 줄이기(rm)에서는 입자와 흔들림을 끈다.
   draw(env)   env = {c, cv, G, R, FX, U, OX, OY, shake, rm, stick, dt, tr}   (자리 · G.t는 narak.js가 걸음 사이로 메운 값 · tr은 메우기 전 셈 시각)
   ev(G, FX, e, rm)  싸움 사건 하나 → 이펙트
   start(G, R, FX)   싸움 시작(보스 등장 배너)
   icon(it)          유물 · 석판 아이콘(SVG 글, UI.raw로 넣는다) */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||typeof NK==='undefined'||UI.nkfx) return;
  const TAU=6.2832, rnd=()=>UI.rand(), hyp=Math.hypot;
  /* 구역마다의 빛깔: 바깥 · 바닥 · 바닥 무늬 · 테두리 · 분위기 입자 */
  const ZV=[{bg:'#0a0806',fl:'#1b1611',f2:'#231c14',ed:'#d9a066',amb:'dust',ac:'217,160,102'},
    {bg:'#060b07',fl:'#0f1a12',f2:'#14241a',ed:'#9be36a',amb:'spore',ac:'155,227,106'},
    {bg:'#050a12',fl:'#0c1626',f2:'#102036',ed:'#8fd8ff',amb:'bubble',ac:'143,216,255'},
    {bg:'#0c0706',fl:'#1c1210',f2:'#281814',ed:'#ff6f6f',amb:'ember',ac:'255,138,92'},
    {bg:'#07071a',fl:'#0f1024',f2:'#161834',ed:'#9fb4ff',amb:'wisp',ac:'159,180,255'},
    {bg:'#05050f',fl:'#101022',f2:'#181830',ed:'#fff3a8',amb:'star',ac:'255,243,168'},
    {bg:'#0a0612',fl:'#150c22',f2:'#1f1230',ed:'#c79bff',amb:'rift',ac:'199,155,255'}];
  const h2=(x,y)=>{ let n=(x*374761393+y*668265263)|0; n=(n^(n>>>13))*1274126177|0; return ((n^(n>>>16))>>>0)/4294967296; };
  let WC=null;   /* 제련한 형태의 속성 빛깔(v.0.0.19): 베기 · 투사체에 입힌다 */
  let ST=null;   /* 한 싸움 동안의 그림 상태 */
  const init=(E)=>{ const G=E.G,z=NK.chapOf(Math.max(1,G.f))-1; ST={G,z,V:ZV[z],fl:null,key:'',amb:[],trail:[],flash:0,t:0};
    for(let i=0;i<26;i++) ST.amb.push({x:rnd()*G.W,y:rnd()*G.H,s:.4+rnd()*.8,p:rnd()*TAU}); };
  /* 바닥은 한 번만 그려 둔다 */
  const floor=E=>{ const G=E.G,U=E.U,key=G.W+'x'+G.H+'@'+Math.round(U); if(ST.fl&&ST.key===key) return ST.fl; const V=ST.V,cv=document.createElement('canvas'); cv.width=Math.ceil(G.W*U); cv.height=Math.ceil(G.H*U); const c=cv.getContext('2d');
    c.fillStyle=V.fl; c.fillRect(0,0,cv.width,cv.height);
    for(let y=0;y<Math.ceil(G.H);y++) for(let x=0;x<Math.ceil(G.W);x++){ const r=h2(x+ST.z*31,y); if(r<.36){ c.fillStyle=V.f2; c.globalAlpha=.35+r; c.fillRect(x*U+1,y*U+1,U-2,U-2); c.globalAlpha=1; }
      const r2=h2(x*7+3,y*5+ST.z); c.strokeStyle='rgba('+V.ac+',.10)'; c.lineWidth=Math.max(1,U*.03);
      if(r2<.10){ c.beginPath(); c.moveTo((x+.2)*U,(y+.3)*U); c.lineTo((x+.5)*U,(y+.55)*U); c.lineTo((x+.45)*U,(y+.85)*U); c.stroke(); }                                     /* 금 */
      else if(r2<.16&&(ST.z===1||ST.z===6)){ c.beginPath(); c.moveTo(x*U,(y+.5)*U); c.quadraticCurveTo((x+.5)*U,(y+.1)*U,(x+1)*U,(y+.6)*U); c.stroke(); }                   /* 뿌리 · 틈 */
      else if(r2<.15&&ST.z===3){ c.beginPath(); c.arc((x+.5)*U,(y+.5)*U,U*.22,.4,2.7); c.stroke(); c.beginPath(); c.arc((x+.5)*U,(y+.62)*U,U*.3,.5,2.6); c.stroke(); }     /* 갈비뼈 */
      else if(r2<.14&&ST.z===5){ c.fillStyle='rgba('+V.ac+',.22)'; c.beginPath(); c.arc((x+.3+r*.4)*U,(y+.3+r2*2)*U,U*.04,0,TAU); c.fill(); }                               /* 별 */
      else if(r2<.13&&ST.z===2){ c.strokeRect((x+.25)*U,(y+.25)*U,U*.5,U*.5); } }                                                                                         /* 신전 돌 */
    c.strokeStyle='rgba('+V.ac+',.07)'; c.lineWidth=1; c.beginPath(); for(let x=1;x<G.W;x++){ c.moveTo(x*U,0); c.lineTo(x*U,cv.height); } for(let y=1;y<G.H;y++){ c.moveTo(0,y*U); c.lineTo(cv.width,y*U); } c.stroke();
    const g=c.createRadialGradient(cv.width/2,cv.height/2,Math.min(cv.width,cv.height)*.25,cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.72); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.55)'); c.fillStyle=g; c.fillRect(0,0,cv.width,cv.height);
    ST.fl=cv; ST.key=key; return cv; };
  const ambient=(E)=>{ if(E.rm) return; const c=E.c,G=E.G,U=E.U,V=ST.V,k=V.amb; if(PX.on&&!ST.mc){ const Pz=UI.nkZone&&UI.nkZone.P[ST.z]; if(Pz) ST.mc=[zmix(Pz['1'],Pz.a,.45),zmix(Pz['1'],Pz.b,.5)]; else { const ac=V.ac.split(',').map(Number); ST.mc=[mix(V.fl,ac[0],ac[1],ac[2],.3),mix(V.fl,ac[0],ac[1],ac[2],.5)]; } }
    let na=0; for(const a of ST.amb){ if(PX.on&&++na>14) break; a.p+=E.dt*a.s;
      if(k==='ember'||k==='dust'){ a.y-=E.dt*a.s*(k==='ember'?.9:.25); a.x+=Math.sin(a.p)*E.dt*.3; } else if(k==='bubble'){ a.y-=E.dt*a.s*.6; a.x+=Math.sin(a.p*2)*E.dt*.2; } else if(k==='spore'){ a.y+=Math.sin(a.p)*E.dt*.2; a.x+=E.dt*a.s*.2; } else { a.x+=Math.cos(a.p)*E.dt*.25; a.y+=Math.sin(a.p*.7)*E.dt*.25; }
      if(a.y<0) a.y+=G.H; if(a.y>G.H) a.y-=G.H; if(a.x<0) a.x+=G.W; if(a.x>G.W) a.x-=G.W;
      const x=E.OX+a.x*U,y=E.OY+a.y*U,al=.18+.22*(.5+.5*Math.sin(a.p*1.7));
      if(PX.on){ /* 도트 입자(D15): 화면에 열네 개 · 두 칸 이상(별의 반짝임 한 장만 한 칸) · 빛깔은 바닥 쪽으로 반쯤 섞어 탄과 겹치지 않는다(P2-5) · 밝기 두 단 */ const col=ST.mc[al>.31?1:0],X0=Math.round(x),Y0=Math.round(y);
        if(k==='bubble'){ apRect(c,X0-1,Y0-1,3,1,col); apRect(c,X0-1,Y0+1,3,1,col); apRect(c,X0-1,Y0,1,1,col); apRect(c,X0+1,Y0,1,1,col); }
        else if(k==='star'){ const st=Math.floor(a.p*1.5)%3; if(!st) apRect(c,X0,Y0,1,1,col); else { apRect(c,X0-1,Y0,3,1,col); apRect(c,X0,Y0-1,1,3,col); if(st===2) apRect(c,X0,Y0,1,1,ST.mc[1]); } }
        else if(k==='wisp') apRect(c,X0,Y0,2,3,col); else if(k==='ember') apRect(c,X0,Y0,1,2,ST.mc[Math.floor(a.p*6)&1]);
        else if(k==='rift') apRect(c,X0,Y0,a.s>.8?3:2,1,col); else if(k==='dust') apRect(c,X0,Y0,2,1,col); else apRect(c,X0,Y0,2,2,col); continue; }
      c.fillStyle='rgba('+V.ac+','+al+')';
      if(k==='bubble'){ c.strokeStyle='rgba('+V.ac+','+al+')'; c.lineWidth=1; c.beginPath(); c.arc(x,y,U*.06*a.s,0,TAU); c.stroke(); }
      else if(k==='star'){ const r=U*.05*a.s; c.fillRect(x-r,y-.5,r*2,1); c.fillRect(x-.5,y-r,1,r*2); }
      else if(k==='rift'){ c.fillRect(x,y,U*.14*a.s,1.5); } else { c.beginPath(); c.arc(x,y,U*(k==='wisp'?.07:.035)*a.s,0,TAU); c.fill(); } } };
  /* ── 적 ── */
  const dark='rgba(6,9,23,.82)';
  const eyes=(c,x,y,r,dx,col)=>{ c.fillStyle=col||dark; c.beginPath(); c.arc(x-r*.28+dx*r*.12,y-r*.12,r*.14,0,TAU); c.arc(x+r*.28+dx*r*.12,y-r*.12,r*.14,0,TAU); c.fill(); };
  const MOBD={
    ghoul:(c,x,y,r,m,t,dx,col)=>{ c.fillStyle=col; c.beginPath(); c.arc(x,y-r*.15,r,Math.PI,0); const n=4; for(let i=0;i<=n;i++){ const px=x+r-(2*r*i/n),py=y+r*.75+Math.sin(t*6+i*1.7)*r*.14*(i%2?1:-1); c.lineTo(px,py); } c.closePath(); c.fill(); eyes(c,x,y-r*.1,r,dx); },
    bat:(c,x,y,r,m,t,dx,col)=>{ const f=Math.sin(t*18+m.id)*.6; c.fillStyle=col; for(const s of [-1,1]){ c.beginPath(); c.moveTo(x,y); c.lineTo(x+s*r*2.1,y-r*(.9+f)); c.lineTo(x+s*r*1.5,y+r*.2); c.lineTo(x+s*r*.9,y-r*.1); c.closePath(); c.fill(); } c.beginPath(); c.arc(x,y,r*.75,0,TAU); c.fill(); eyes(c,x,y,r*.8,dx,'#ffd9de'); },
    rusher:(c,x,y,r,m,t,dx,col)=>{ const lean=m.st==='wind'?.25:0; c.save(); c.translate(x,y); c.rotate(dx*lean); c.fillStyle=col; c.beginPath(); c.moveTo(-r,r*.8); c.lineTo(-r*.85,-r*.4); c.quadraticCurveTo(0,-r*1.2,r*.85,-r*.4); c.lineTo(r,r*.8); c.closePath(); c.fill();
      c.fillStyle='#e8ecff'; c.beginPath(); c.moveTo(dx*r*.5,-r*.7); c.lineTo(dx*r*1.5,-r*1.0); c.lineTo(dx*r*.8,-r*.35); c.closePath(); c.fill(); c.restore(); eyes(c,x,y,r,dx); },
    archer:(c,x,y,r,m,t,dx,col)=>{ c.fillStyle=col; c.beginPath(); c.moveTo(x,y-r*1.15); c.lineTo(x+r*.95,y+r*.85); c.lineTo(x-r*.95,y+r*.85); c.closePath(); c.fill(); c.strokeStyle='#e8ecff'; c.lineWidth=Math.max(1.5,r*.12); c.beginPath(); c.arc(x+dx*r*.9,y,r*.8,-1.2*(dx>0?1:-1)+(dx>0?0:Math.PI),1.2*(dx>0?1:-1)+(dx>0?0:Math.PI),dx<0); c.stroke(); eyes(c,x,y+r*.05,r*.8,dx); },
    bomber:(c,x,y,r,m,t,dx,col)=>{ const pu=1+Math.sin(t*14)*.06*(m.st==='wind'?3:1); c.fillStyle=m.st==='wind'&&Math.sin(t*30)>0?'#ff5a6e':col; c.beginPath(); c.arc(x,y,r*pu,0,TAU); c.fill(); c.strokeStyle='#8a6a3a'; c.lineWidth=Math.max(1.5,r*.14); c.beginPath(); c.moveTo(x,y-r); c.quadraticCurveTo(x+r*.5,y-r*1.5,x+r*.3,y-r*1.7); c.stroke(); c.fillStyle='#ffe46b'; c.beginPath(); c.arc(x+r*.3,y-r*1.7,r*(.16+.08*Math.sin(t*25)),0,TAU); c.fill(); eyes(c,x,y,r,dx); },
    hexer:(c,x,y,r,m,t,dx,col)=>{ c.fillStyle=col; c.beginPath(); c.moveTo(x-r,y+r*.9); c.lineTo(x-r*.5,y-r*.3); c.lineTo(x+r*.5,y-r*.3); c.lineTo(x+r,y+r*.9); c.closePath(); c.fill(); c.beginPath(); c.moveTo(x-r*.9,y-r*.25); c.lineTo(x,y-r*1.6); c.lineTo(x+r*.9,y-r*.25); c.closePath(); c.fill();
      c.fillStyle='rgba(229,139,255,.9)'; c.beginPath(); c.arc(x+dx*r*1.05,y+Math.sin(t*4)*r*.15,r*.26,0,TAU); c.fill(); eyes(c,x,y+r*.05,r*.8,dx,'#fff'); },
    brute:(c,x,y,r,m,t,dx,col)=>{ const b=Math.sin(t*3+m.id)*r*.04; c.fillStyle=col; rr(c,x-r,y-r*.7+b,r*2,r*1.6,r*.4); c.fill(); c.beginPath(); c.arc(x+dx*r*.1,y-r*.8+b,r*.45,0,TAU); c.fill(); c.fillStyle='rgba(6,9,23,.25)'; rr(c,x-r*.7,y+r*.1,r*1.4,r*.25,r*.1); c.fill(); eyes(c,x,y-r*.72+b,r*.5,dx); },
    slime:(c,x,y,r,m,t,dx,col)=>{ const s=Math.sin(t*5+m.id)*.12; c.fillStyle=col; c.beginPath(); c.ellipse(x,y+r*.2,r*(1+s),r*(.85-s),0,0,TAU); c.fill(); c.fillStyle='rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(x-r*.35,y-r*.2,r*.22,r*.12,-.5,0,TAU); c.fill(); eyes(c,x,y+r*.15,r,dx); },
    caller:(c,x,y,r,m,t,dx,col)=>{ c.strokeStyle='rgba(255,143,181,.6)'; c.lineWidth=Math.max(1.5,r*.1); c.beginPath(); c.ellipse(x,y-r*1.25,r*.6,r*.2,0,0,TAU); c.stroke(); c.fillStyle=col; c.beginPath(); c.moveTo(x-r*.95,y+r*.9); c.quadraticCurveTo(x,y-r*1.6,x+r*.95,y+r*.9); c.closePath(); c.fill(); eyes(c,x,y,r*.8,dx,'#fff'); },
    turret:(c,x,y,r,m,t,dx,col)=>{ c.fillStyle='#3a2a34'; rr(c,x-r,y-r*.2,r*2,r*1.1,r*.2); c.fill(); c.fillStyle=col; rr(c,x-r*.7,y-r,r*1.4,r*1.2,r*.3); c.fill(); const a=t*1.5; c.fillStyle='#fff'; c.beginPath(); c.arc(x,y-r*.4,r*.36,0,TAU); c.fill(); c.fillStyle='#ff2d4a'; c.beginPath(); c.arc(x+Math.cos(a)*r*.12,y-r*.4+Math.sin(a)*r*.12,r*.18,0,TAU); c.fill(); } };
  MOBD.mite=MOBD.slime;
  function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
  /* 보스: 구역마다 다른 꼴 */
  const BOSSD=[
    (c,x,y,r,m,t,dx,col)=>{ MOBD.brute(c,x,y,r,m,t,dx,col); c.fillStyle='#e3c377'; c.beginPath(); const cy=y-r*1.3; c.moveTo(x-r*.5,cy); c.lineTo(x-r*.5,cy-r*.35); c.lineTo(x-r*.25,cy-r*.12); c.lineTo(x,cy-r*.45); c.lineTo(x+r*.25,cy-r*.12); c.lineTo(x+r*.5,cy-r*.35); c.lineTo(x+r*.5,cy); c.closePath(); c.fill(); },
    (c,x,y,r,m,t,dx,col)=>{ c.strokeStyle=col; c.lineWidth=r*.14; for(let i=0;i<4;i++) for(const s of [-1,1]){ const yy=y-r*.5+i*r*.35,k=Math.sin(t*8+i)*r*.15; c.beginPath(); c.moveTo(x+s*r*.5,yy); c.lineTo(x+s*r*1.2,yy-r*.2+k); c.lineTo(x+s*r*1.45,yy+r*.3+k); c.stroke(); } c.fillStyle=col; c.beginPath(); c.ellipse(x,y,r*.75,r,0,0,TAU); c.fill(); c.fillStyle='rgba(6,9,23,.25)'; for(let i=0;i<3;i++){ c.fillRect(x-r*.6,y-r*.3+i*r*.35,r*1.2,r*.06); }
      c.strokeStyle='#e8ecff'; c.lineWidth=r*.1; for(const s of [-1,1]){ c.beginPath(); c.moveTo(x+s*r*.2,y-r*.85); c.quadraticCurveTo(x+s*r*.6,y-r*1.4,x+s*r*.15,y-r*1.45); c.stroke(); } eyes(c,x,y-r*.5,r*.7,dx,'#ffd9de'); },
    (c,x,y,r,m,t,dx,col)=>{ c.strokeStyle='rgba(143,216,255,.5)'; c.lineWidth=2; for(let i=0;i<2;i++){ const q=(t*.6+i*.5)%1; c.globalAlpha=1-q; c.beginPath(); c.ellipse(x,y+r*.9,r*(.6+q),r*(.2+q*.3),0,0,TAU); c.stroke(); } c.globalAlpha=1; c.fillStyle=col; c.beginPath(); c.moveTo(x-r*.8,y+r); c.lineTo(x-r*.45,y-r*.5); c.arc(x,y-r*.55,r*.45,Math.PI,0); c.lineTo(x+r*.8,y+r); c.closePath(); c.fill();
      c.strokeStyle='#fff3a8'; c.lineWidth=r*.08; c.beginPath(); c.arc(x,y-r*.9,r*.75,0,TAU); c.stroke(); c.strokeStyle='#e8ecff'; c.lineWidth=r*.1; c.beginPath(); c.moveTo(x+dx*r*.95,y-r*1.1); c.lineTo(x+dx*r*.95,y+r); c.stroke(); eyes(c,x,y-r*.5,r*.6,dx); },
    (c,x,y,r,m,t,dx,col)=>{ c.strokeStyle='#e8dcc8'; c.lineWidth=r*.1; for(let i=0;i<3;i++){ c.beginPath(); c.arc(x,y+r*.25+i*r*.22,r*(.75-i*.12),.3,Math.PI-.3); c.stroke(); } c.fillStyle='#e8dcc8'; c.beginPath(); c.moveTo(x-r*.7,y-r*.6); c.quadraticCurveTo(x,y-r*1.3,x+r*.7,y-r*.6); c.lineTo(x+r*.4,y+r*.15); c.lineTo(x-r*.4,y+r*.15); c.closePath(); c.fill();
      for(const s of [-1,1]){ c.beginPath(); c.moveTo(x+s*r*.45,y-r*.85); c.lineTo(x+s*r*1.25,y-r*1.5); c.lineTo(x+s*r*.7,y-r*.6); c.closePath(); c.fill(); } c.fillStyle=col; c.beginPath(); c.arc(x-r*.28,y-r*.5,r*.16,0,TAU); c.arc(x+r*.28,y-r*.5,r*.16,0,TAU); c.fill(); },
    (c,x,y,r,m,t,dx,col)=>{ MOBD.ghoul(c,x,y,r,m,t,dx,'#2a2c55'); c.fillStyle=col; c.beginPath(); c.arc(x-r*.28,y-r*.25,r*.12,0,TAU); c.arc(x+r*.28,y-r*.25,r*.12,0,TAU); c.fill(); c.strokeStyle='#c9b39a'; c.lineWidth=r*.09; c.beginPath(); c.moveTo(x+dx*r*1.1,y+r); c.lineTo(x+dx*r*1.1,y-r*1.3); c.stroke(); c.strokeStyle='#e8ecff'; c.lineWidth=r*.14; c.beginPath(); c.arc(x+dx*r*.35,y-r*1.3,r*.78,dx>0?-.2:Math.PI+.2,dx>0?-2.2:Math.PI+2.2,dx>0); c.stroke(); },
    (c,x,y,r,m,t,dx,col)=>{ c.save(); c.translate(x,y); c.rotate(t*.5); c.fillStyle='rgba(255,243,168,.18)'; for(let i=0;i<8;i++){ c.rotate(TAU/8); c.fillRect(-r*.06,-r*1.9,r*.12,r*.8); } c.fillStyle=col; c.beginPath(); for(let i=0;i<10;i++){ const a=i/10*TAU,q=i%2?r*.5:r*1.1; c[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q); } c.closePath(); c.fill(); c.restore(); c.fillStyle='#05050f'; c.beginPath(); c.arc(x,y,r*.3,0,TAU); c.fill(); },
    (c,x,y,r,m,t,dx,col)=>{ c.strokeStyle=col; c.lineWidth=r*.12; for(let i=0;i<6;i++){ const a=i/6*TAU+t*.3,k=Math.sin(t*3+i)*.4; c.beginPath(); c.moveTo(x+Math.cos(a)*r*.6,y+Math.sin(a)*r*.6); c.quadraticCurveTo(x+Math.cos(a+k)*r*1.2,y+Math.sin(a+k)*r*1.2,x+Math.cos(a+k*2)*r*1.6,y+Math.sin(a+k*2)*r*1.6); c.stroke(); }
      c.fillStyle='#1a0f2b'; c.beginPath(); c.arc(x,y,r*.85,0,TAU); c.fill(); c.strokeStyle=col; c.lineWidth=r*.08; c.stroke(); c.fillStyle='#fff'; c.beginPath(); c.ellipse(x,y,r*.55,r*.32,0,0,TAU); c.fill(); c.fillStyle=col; c.beginPath(); c.arc(x+dx*r*.12,y,r*.22,0,TAU); c.fill(); c.fillStyle='#05050f'; c.beginPath(); c.arc(x+dx*r*.12,y,r*.1,0,TAU); c.fill(); }];
  const drawMob=(E,m)=>{ const c=E.c,G=E.G,U=E.U,x=E.OX+m.x*U,y=E.OY+m.y*U,t=G.t;
    if(PX.on){ /* 도트(D02 · D03): 표시는 모두 도트 칸 · 반투명 없음. 그림은 제 외곽선을 둘러 캐시한 것(pxMob → spr) */ const r=m.r*U*PX.rk;
      if(m.st==='in'){ const q=1-Math.max(0,Math.min(1,(m.tt||0)/.6)); apRing(c,x,y,r*(1.4-.4*q),m.c,1); apRing(c,x,y,r*.8,m.c,1,null,null,null,[3,3,t*3*r*.8]); return; }
      const dx=G.p.x>=m.x?1:-1,bob=E.rm||m.t==='turret'||m.boss?0:Math.round(Math.sin(t*7+m.id*1.3)*r*.06);
      { const lp=LPOS.get(m); if(lp&&E.FX&&!E.rm&&hyp(m.x-lp[0],m.y-lp[1])>1.2) add(E.FX,{k:'pop',x:lp[0],y:lp[1],T:.28,c:m.c}); LPOS.set(m,[m.x,m.y]); }   /* 순간 이동한 자리에 연기(P2-8) */
      if(m.el&&!m.boss){ const a0=E.rm?0:t*2,ec=m.af==='volatile'&&(E.rm||Math.floor(t*6)&1)?'#ff8a5c':'#e3c377'; apRing(c,x,y,r*1.25+1,INKC,3,a0,a0+4.6); apRing(c,x,y,r*1.25,ec,1,a0,a0+4.6); }
      const top=pxMob(c,x,y+bob,r,m,t,dx,m.flash>0?lit(m.c):m.c,1,E.rm);
      if(ST.mzt!==G.t){ ST.mzt=G.t; ST.mz=[]; } ST.mz.push(m);   /* 쓰러질 때 크기를 찾으려고 이번 장면에 그린 적을 적어 둔다 */
      /* 상태 표시(손으로 찍은 작은 그림 · 발밑 한 줄 · 제 잉크 테): 화상 불꽃 · 독 거품(겹친 수) · 둔화 서리 · 출혈 방울 · 표식 조준 · 약화 화살. 움직임 줄이기면 멈춘 첫 장 */
      { const S=[]; if(m.burn>0) S.push('stBurn'); if(m.pois>0) S.push('stPois'); if(m.slow>0) S.push('stFrost'); if(m.bleed>0) S.push('stBleed'); if(m.mark>0) S.push('stMark'); if(m.weak>0) S.push('stWeak');
        if(S.length){ const pn=m.pois>=2?Math.min(9,m.pois|0):0,ws=S.map(k=>{ const A0=efA(k); return A0?A0.w+(k==='stPois'&&pn?4:0):0; }),tw=ws.reduce((u,v)=>u+v+2,-2),by=Math.round(y+r)+8; let sx=Math.round(x)-(tw>>1);
          S.forEach((k,i)=>{ const A0=efA(k); if(!A0) return; const sy=by-(A0.h-1-A0.oy); efSil(c,k,sx+A0.ox,sy); efSpr(c,k,E.rm?0:Math.floor(t*A0.fps+m.id*.7)%A0.fr.length,sx+A0.ox,sy); if(k==='stPois'&&pn) apNum(c,sx+A0.w+1,by-4,pn,'#9be36a',INKC); sx+=ws[i]+2; }); } }
      if(!m.boss&&m.hp<m.max){ const w=Math.max(8,Math.min(24,Math.round(r*1.6))); apBar(c,Math.round(x)-(w>>1)-1,top-5,w,m.hp/m.max,m.pois>0?'#9be36a':m.burn>0?'#ff8a5c':'#ff7d8c','#3a1f2c',INKC); }
      if(m.el&&!m.boss&&m.af){ const ac=AFC[m.af]||'#e3c377',iy=top-(m.hp<m.max?9:5); afIcon(c,Math.round(x),iy,m.af,ac); apLabel(x,iy-4,AFN[m.af]||'',ac,12*Math.max(1,Math.min(3,Math.round(window.devicePixelRatio||1)))); } /* 엘리트 특성(P1-10): 5×5 표시 + 특성 빛깔 이름(화면 글 · 기기 화소 · 12의 배수) */
      return; }
    const r=m.r*U;
    if(m.st==='in'){ const q=1-Math.max(0,Math.min(1,(m.tt||0)/.6)); c.strokeStyle=m.c; c.globalAlpha=.75; c.lineWidth=2; c.beginPath(); c.arc(x,y,r*(1.4-.4*q),0,TAU); c.stroke(); c.setLineDash([4,5]); c.beginPath(); c.arc(x,y,r*.8,t*3,t*3+TAU); c.stroke(); c.setLineDash([]); c.globalAlpha=1; return; }
    const dx=G.p.x>=m.x?1:-1,bob=m.t==='turret'||m.boss?0:Math.sin(t*7+m.id*1.3)*r*.06;
    c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x,y+r*.95,r*.9,r*.28,0,0,TAU); c.fill();
    if(m.boss){ const pu=.5+.5*Math.sin(t*3); c.fillStyle='rgba('+ST.V.ac+','+(.10+.08*pu)+')'; c.beginPath(); c.arc(x,y,r*(1.6+.1*pu),0,TAU); c.fill(); }
    if(m.el&&!m.boss){ c.strokeStyle='rgba(227,195,119,.85)'; c.lineWidth=2; c.beginPath(); c.arc(x,y,r*1.25,t*2,t*2+4.6); c.stroke(); }
    (m.boss?BOSSD[m.bi]||BOSSD[0]:MOBD[m.t]||MOBD.ghoul)(c,x,y+bob,r,m,t,dx,m.flash>0?'#ffffff':m.c);
    if(m.slow>0){ c.strokeStyle='rgba(143,216,255,.9)'; c.lineWidth=2; c.beginPath(); for(let i=0;i<6;i++){ const a=i/6*TAU; c.moveTo(x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9); c.lineTo(x+Math.cos(a)*r*1.2,y+Math.sin(a)*r*1.2); } c.stroke(); }
    if(m.burn>0&&!E.rm){ c.fillStyle='rgba(255,138,92,.85)'; for(let i=0;i<3;i++){ const px=x+Math.sin(t*9+i*2+m.id)*r*.6,py=y-r*(.6+((t*2+i*.33)%1)*.8); c.beginPath(); c.arc(px,py,r*.12,0,TAU); c.fill(); } }
    if(m.pois>0){ c.fillStyle='rgba(155,227,106,.9)'; for(let i=0;i<Math.min(5,m.pois);i++){ c.beginPath(); c.arc(x-r+i*r*.5,y+r*1.3,r*.1,0,TAU); c.fill(); } }
    if(!m.boss&&m.hp<m.max){ c.fillStyle='rgba(6,9,23,.8)'; c.fillRect(x-r,y-r*1.5-6,r*2,4); c.fillStyle=m.pois>0?'#9be36a':m.burn>0?'#ff8a5c':'#ff7d8c'; c.fillRect(x-r,y-r*1.5-6,r*2*Math.max(0,m.hp/m.max),4); }
    if(m.el&&!m.boss&&m.af){ c.font='700 '+Math.round(U*.26)+'px "Galmuri11",sans-serif'; c.textAlign='center'; c.fillStyle='#e3c377'; c.fillText(AFN[m.af]||'',x,y-r*1.5-10); } };
  const AFN={swift:'신속',tough:'강인',regen:'재생',volatile:'폭발'},AFC={swift:'#8fe9ff',tough:'#e3c377',regen:'#9be36a',volatile:'#ff8a5c'};
  const AFI={swift:['1.1..','.1.1.','..1.1','.1.1.','1.1..'],tough:['11111','11111','11111','.111.','..1..'],regen:['..1..','..1..','11111','..1..','..1..'],volatile:['...1.','.111.','11111','11111','.111.']};
  const afIcon=(c,x,y,af,col)=>{ const G=AFI[af]; if(!G) return; const d=(cl,ox,oy)=>{ c.fillStyle=cl; for(let j=0;j<5;j++) for(let i=0;i<5;i++) if(G[j][i]==='1') c.fillRect(x-2+i+ox,y-2+j+oy,1,1); }; d(INKC,-1,0); d(INKC,1,0); d(INKC,0,-1); d(INKC,0,1); d(col,0,0); };
  const LPOS=new WeakMap();
  /* ── 나 ── */
  const WPD={sword:(c,r)=>{ c.strokeStyle='#e8ecff'; c.lineWidth=r*.22; ln(c,r*.5,0,r*2.0,0); c.strokeStyle='#e3c377'; c.lineWidth=r*.2; ln(c,r*.55,-r*.35,r*.55,r*.35); },
    dagger:(c,r)=>{ c.strokeStyle='#e8ecff'; c.lineWidth=r*.18; ln(c,r*.5,-r*.4,r*1.4,-r*.55); ln(c,r*.5,r*.4,r*1.4,r*.55); },
    spear:(c,r)=>{ c.strokeStyle='#c9b39a'; c.lineWidth=r*.14; ln(c,-r*.6,0,r*2.3,0); c.fillStyle='#e8ecff'; c.beginPath(); c.moveTo(r*2.9,0); c.lineTo(r*2.2,-r*.25); c.lineTo(r*2.2,r*.25); c.closePath(); c.fill(); },
    staff:(c,r,t)=>{ c.strokeStyle='#8a6a3a'; c.lineWidth=r*.16; ln(c,r*.2,0,r*1.7,0); c.fillStyle='rgba(199,155,255,.35)'; c.beginPath(); c.arc(r*1.9,0,r*(.5+.08*Math.sin(t*6)),0,TAU); c.fill(); c.fillStyle='#c79bff'; c.beginPath(); c.arc(r*1.9,0,r*.28,0,TAU); c.fill(); },
    bow:(c,r)=>{ c.strokeStyle='#c9b39a'; c.lineWidth=r*.16; c.beginPath(); c.arc(r*.6,0,r*1.0,-1.1,1.1); c.stroke(); c.strokeStyle='rgba(232,236,255,.8)'; c.lineWidth=1.5; ln(c,r*.6+Math.cos(1.1)*r,-Math.sin(1.1)*r,r*.6+Math.cos(1.1)*r,Math.sin(1.1)*r); },
    hammer:(c,r)=>{ c.strokeStyle='#8a6a3a'; c.lineWidth=r*.18; ln(c,r*.3,0,r*1.7,0); c.fillStyle='#b7c0e8'; rr(c,r*1.5,-r*.55,r*.7,r*1.1,r*.12); c.fill(); },
    scythe:(c,r)=>{ c.strokeStyle='#8a6a3a'; c.lineWidth=r*.14; ln(c,-r*.3,0,r*2.0,0); c.strokeStyle='#e8ecff'; c.lineWidth=r*.2; c.beginPath(); c.arc(r*1.5,r*.75,r*.9,-1.6,-.1); c.stroke(); },
    fist:(c,r)=>{ c.fillStyle='#ffd9a8'; c.beginPath(); c.arc(r*1.05,-r*.45,r*.3,0,TAU); c.arc(r*1.05,r*.45,r*.3,0,TAU); c.fill(); }};
  /* 손에 든 무기(D04): 여덟 방향(45도)만 · 늘리지 않는다(제련한 형태는 그림 자체로 커진다). 무기 그림은 손잡이가 왼쪽 아래 · 머리가 오른쪽 위라
     대각선 넷은 그 그림을 정확히 돌리거나 뒤집은 것, 가로세로 넷은 미리 구워 손질한 가로 자세(ui/data/narak-spr-rot.js · UI.nkRot)를 90도씩 돌린 것이다.
     표에 없는 열쇠만 RotSprite(Scale2x 세 번 → 45도 → 칸마다 가장 많은 색 → 외곽선 다시)로 열쇠마다 한 번 만든다. 휘두를 때 무기를 손에서 미는 칸은 WSW(준비 · 타격 · 마무리).
     왼쪽을 볼 때는 오른쪽 자세를 좌우로 뒤집는다(무기가 거꾸로 서지 않게). 위를 볼 때는 몸 뒤에 그린다. 휘두를 때는 세 장(준비 · 타격 · 마무리)
     WAIM: 그림이 가리키는 방향이 왼쪽 위(5)인 무기(활은 시위 → 손잡이 쪽이 앞) · WGRIP: 잡는 점(그림 좌표, 없으면 손잡이 끝에서 머리 쪽 두 칸) · WOFF: 손에서 앞으로 더 내미는 칸 · HAND: 방향마다 손 자리(몸 가운데 기준) */
  const WAIM={bow:5},WGRIP={bow:[4.5,4.5]},WOFF={bow:2},WSW=[-1,2,1],WPB={},FCV={};
  const HAND=[[5,0],[4,2],[2,3],[-4,2],[-5,0],[-4,-2],[2,-3],[4,-2]];
  const FISTG=['.kkk.','kcaak','kabbk','.kkk.'];
  const wpAt=(G,w,x,y)=>x<0||y<0||x>=w||y>=w?0:G[y*w+x];
  const wpComp=(G,w)=>{ const s=new Uint8Array(w*w); let n=0; for(let i=0;i<w*w;i++){ if(!G[i]||s[i]) continue; n++; const st=[i]; s[i]=1;
      while(st.length){ const j=st.pop(),x=j%w,y=(j/w)|0; for(let b=-1;b<=1;b++) for(let a=-1;a<=1;a++){ const X=x+a,Y=y+b; if(X<0||Y<0||X>=w||Y>=w) continue; const q=Y*w+X; if(G[q]&&!s[q]){ s[q]=1; st.push(q); } } } } return n; };
  const wpRot=(A,N,ki,np)=>{ const B=Int16Array.from(A),ek=new Int16Array(np),et=new Int16Array(np);
    /* 원본에서 외곽선을 두른 색만 다시 두른다(활시위처럼 테 없이 그린 가는 줄은 그대로) */ for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const v=A[y*N+x]; if(v<2) continue; for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){ const q=wpAt(A,N,x+d[0],y+d[1]); if(!q) et[v]++; else if(q===ki) ek[v]++; } }
    for(let y=0;y<N;y++) for(let x=0;x<N;x++){ if(A[y*N+x]!==ki) continue; let o=false; for(let b=-1;b<=1&&!o;b++) for(let a=-1;a<=1;a++) if(!wpAt(A,N,x+a,y+b)){ o=true; break; } if(o) B[y*N+x]=0; }
    let H=B,w=N; for(let s=0;s<3;s++){ const W2=w*2,O=new Int16Array(W2*W2); for(let y=0;y<w;y++) for(let x=0;x<w;x++){ const P=H[y*w+x],b=wpAt(H,w,x,y-1),d=wpAt(H,w,x-1,y),f=wpAt(H,w,x+1,y),h=wpAt(H,w,x,y+1); let e0=P,e1=P,e2=P,e3=P;
        if(b!==h&&d!==f){ if(d===b) e0=d; if(b===f) e1=f; if(d===h) e2=d; if(h===f) e3=f; } const i=2*y*W2+2*x; O[i]=e0; O[i+1]=e1; O[i+W2]=e2; O[i+W2+1]=e3; } H=O; w=W2; }
    const S=26,C=13,cs=Math.SQRT1_2,M=N*8,n0=B.reduce((a,v)=>a+(v?1:0),0),k0=wpComp(B,N),cnt=new Int16Array(np); let best=null,bs=1e9,bp=[0,0];
    for(let py=0;py<8;py+=2) for(let px=0;px<8;px+=2){ const O=new Int16Array(S*S); let n=0;
      for(let Y=0;Y<S;Y++) for(let X=0;X<S;X++){ cnt.fill(0); let op=0;
        for(let sy=0;sy<8;sy++){ const v=Y+(sy+.5+py)/8-C; for(let sx=0;sx<8;sx++){ const u=X+(sx+.5+px)/8-C,s=((u+v)*cs+N/2)*8,t=((v-u)*cs+N/2)*8; if(s<0||t<0||s>=M||t>=M) continue; const q=H[(t|0)*M+(s|0)]; if(q){ cnt[q]++; op++; } } }
        if(op>=32){ let m=1; for(let i=2;i<np;i++) if(cnt[i]>cnt[m]) m=i; O[Y*S+X]=m; n++; } }
      let iso=0; for(let i=0;i<S*S;i++){ if(!O[i]) continue; const x=i%S,y=(i/S)|0; let nb=0; for(let b=-1;b<=1;b++) for(let a=-1;a<=1;a++) if((a||b)&&wpAt(O,S,x+a,y+b)) nb++; if(!nb) iso++; }
      const sc=Math.abs(n-n0)+2*iso+4*Math.max(0,wpComp(O,S)-k0); if(sc<bs){ bs=sc; best=O; bp=[px,py]; } }
    const ol=v=>v===ki||(v>1&&ek[v]>=et[v]),R=Int16Array.from(best); for(let y=0;y<S;y++) for(let x=0;x<S;x++){ if(best[y*S+x]) continue; if(ol(wpAt(best,S,x-1,y))||ol(wpAt(best,S,x+1,y))||ol(wpAt(best,S,x,y-1))||ol(wpAt(best,S,x,y+1))) R[y*S+x]=ki; }
    return {G:R,S,ph:bp}; };
  const wpBuild=(S,K,base,key)=>{ const N=16,pal=[null,K],ix={},A=new Int16Array(N*N),fl=WAIM[base]===5; ix[K]=1;
    for(let y=0;y<N;y++){ const row=S.g[y]||''; for(let x=0;x<N;x++){ const ch=row[fl?N-1-x:x]; if(!ch||ch==='.') continue; const col=ch==='k'?K:S.p[ch]; if(!col) continue; if(!ix[col]){ ix[col]=pal.length; pal.push(col); } A[y*N+x]=ix[col]; } }
    /* 구워 둔 가로 자세(ui/data/narak-spr-rot.js · UI.nkRot)가 있으면 그것을 쓴다(돌리는 셈 없음 · 잡는 점도 표에서) */
    const BK=UI.nkRot&&UI.nkRot.R&&UI.nkRot.R[key]; if(BK&&BK.g&&BK.g.length){ const bh=BK.g.length,bw=BK.g[0].length,n=Math.max(bw,bh),R=new Int16Array(n*n);
      BK.g.forEach((row,y)=>{ for(let x=0;x<bw;x++){ const ch=row[x]; if(!ch||ch==='.') continue; const col=ch==='k'?K:S.p[ch]; if(!col) continue; if(!ix[col]){ ix[col]=pal.length; pal.push(col); } R[y*n+x]=ix[col]; } });
      return {pal,A,N,R,S:n,gA:BK.h.slice(),gR:BK.r.slice(),P:{}}; }
    let gx=3,gy=12,bs=1e9; const T=WGRIP[base]; for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const v=A[y*N+x]; if(!v||v===1) continue; const s=T?Math.hypot(x-(fl?N-1-T[0]:T[0]),y-T[1]):x-y; if(s<bs){ bs=s; gx=x; gy=y; } } if(!T){ gx+=2; gy-=2; }
    const r=wpRot(A,N,1,pal.length),cs=Math.SQRT1_2,u=gx+.5-N/2,v=gy+.5-N/2;
    return {pal,A,N,R:r.G,S:r.S,gA:[gx,gy],gR:[Math.floor((u-v)*cs+r.S/2-r.ph[0]/8),Math.floor((u+v)*cs+r.S/2-r.ph[1]/8)],P:{}}; };
  const wpTf=(G,w,f)=>{ const O=new Int16Array(w*w); for(let y=0;y<w;y++) for(let x=0;x<w;x++){ const v=G[y*w+x]; if(!v) continue; const X=f===1?w-1-y:f===2?y:f===3?w-1-x:x,Y=f===1?x:f===2?w-1-x:y; O[Y*w+X]=v; } return O; };
  const wpTg=(p,w,f)=>f===1?[w-1-p[1],p[0]]:f===2?[p[1],w-1-p[0]]:f===3?[w-1-p[0],p[1]]:p;
  /* 자세 하나(방향 o 0 = 오른쪽부터 시계 방향 · 보는 쪽 dx) → {cv, gx, gy}(잡는 점). 오른쪽 자세: 7 그대로 · 1 시계 90 · 0 구운 가로 자세(없으면 RotSprite) · 2 그것을 시계 90 · 6 반시계 90 */
  const wpPose=(wp,fg,o,dx)=>{ const NS=UI.nkSpr; if(!NS||!NS.SPR) return null; let key=wp+String(fg||''); while(key.length>wp.length&&!NS.SPR[key]) key=key.slice(0,-1); const S=NS.SPR[key]; if(!S||!S.g) return null;
    const B=WPB[key]||(WPB[key]=wpBuild(S,NS.K||'#0a0d1c',wp,key)),mr=o===3||o===4||o===5||((o===2||o===6)&&dx<0),oo=mr?(12-o)%8:o,id=oo+(mr?'m':''); if(B.P[id]) return B.P[id];
    const ax=oo===7||oo===1,w=ax?B.N:B.S,f0=oo===1||oo===2?1:oo===6?2:0; let G=wpTf(ax?B.A:B.R,w,f0),g=wpTg(ax?B.gA:B.gR,w,f0); if(mr){ G=wpTf(G,w,3); g=wpTg(g,w,3); }
    const cv=document.createElement('canvas'); cv.width=cv.height=w; const x=cv.getContext('2d'); for(let i=0;i<w*w;i++) if(G[i]){ x.fillStyle=B.pal[G[i]]; x.fillRect(i%w,(i/w)|0,1,1); }
    return (B.P[id]={cv,gx:g[0],gy:g[1]}); };
  /* 맨주먹은 16칸 아이콘 대신 작은 장갑 둘(그 형태의 팔레트) */
  const fistCv=fg=>{ const NS=UI.nkSpr; if(!NS||!NS.SPR) return null; let key='fist'+String(fg||''); while(key.length>4&&!NS.SPR[key]) key=key.slice(0,-1); const S=NS.SPR[key]; if(!S||!S.p) return null; if(FCV[key]) return FCV[key];
    const cv=document.createElement('canvas'); cv.width=5; cv.height=4; const x=cv.getContext('2d'),pl={k:NS.K||'#0a0d1c',a:S.p.a||'#f2d9b8',b:S.p.b||S.p.f||'#c9a27a',c:S.p.c||S.p.a||'#fff3e0'};
    FISTG.forEach((r,j)=>{ for(let i=0;i<5;i++){ const ch=r[i]; if(ch!=='.'){ x.fillStyle=pl[ch]; x.fillRect(i,j,1,1); } } }); return (FCV[key]=cv); };
  /* 무기 하나 그리기: back = 몸 뒤 차례인지(위를 볼 때만 그린다) */
  const drawWp=(c,E,x,y,dx,back)=>{ const G=E.G,p=G.p,wp=G.wp; let a=Math.atan2(p.fy,p.fx),ext=0,sw=-1;
    if(p.swing>0){ const e=1-Math.min(1,p.swing/.16),o0=Math.round(p.sa/(TAU/8)); a=(o0+(e<.34?-1:e<.67?0:1))*TAU/8; ext=e>=.34&&e<.67?1:0; sw=e<.34?0:e<.67?1:2; }
    const o=((Math.round(a/(TAU/8))%8)+8)%8; if((o>=5&&o<=7)!==back) return; const H=HAND[o],mx=(o===2||o===6)&&dx<0?-1:1,ux=Math.round(Math.cos(o*TAU/8)*1.4),uy=Math.round(Math.sin(o*TAU/8)*1.4),hx=Math.round(x)+H[0]*mx+ux*(WOFF[wp]||0),hy=Math.round(y)+H[1]+uy*(WOFF[wp]||0);
    if(wp==='fist'){ const F=fistCv(E.R&&E.R.fg); if(!F) return; const e=ext?3:0; c.drawImage(F,hx-2-uy*3-ux,hy-2+ux*3-uy); c.drawImage(F,hx-2+ux*(1+e),hy-2+uy*(1+e)); return; }
    const P=wpPose(wp,E.R&&E.R.fg,o,dx),so=sw<0?0:WSW[sw]; if(P) c.drawImage(P.cv,hx-P.gx+ux*so,hy-P.gy+uy*so); };
  function ln(c,a,b,d,e){ c.beginPath(); c.moveTo(a,b); c.lineTo(d,e); c.stroke(); }
  const drawMe=E=>{ const c=E.c,G=E.G,U=E.U,p=G.p,x=E.OX+p.x*U,y=E.OY+p.y*U,t=G.t;
    if(PX.on){ /* 도트 주인공(D03 · D04 · D22): 의상마다의 그림 PSPR[의상][프레임]을 의상 팔레트(ppal)로 · 제 외곽선. 대시 d0 · 맞음 h0(처음 0.2초) · 휘두르기 a0 → a1 · 걷기 w0~w3 · 서 있기 i0 ↔ i1(숨 · 움직임 줄이기면 i0).
      무기는 drawWp: 손 자리에 프레임의 앞손 차이 PH를 더해 넘긴다 */
      const r=p.r*U*PX.rk,dx=p.fx<0?-1:1,mv0=ST.mx!==undefined&&(Math.abs(p.x-ST.mx)+Math.abs(p.y-ST.my)>.0005),mv=(ST.mvT=mv0?.1:Math.max(0,(ST.mvT||0)-E.dt))>0,stp=mv?(Math.floor(t*9)&1):-1; ST.mx=p.x; ST.my=p.y;
      const gk=GC[E.R&&E.R.garb]?E.R.garb:'wander',gc=GC[gk],pm=CHR.ppal(gk),PF=PSPR[gk]||PSPR.wander,ht0=ST.hurtT||0,
        fk=p.dt>0?'d0':ht0>0&&ht0>(ST.hurt0||.35)-.2?'h0':p.swing>0?(p.swing>.08?'a0':'a1'):stp>=0?'w'+(Math.floor(t*9)&3):E.rm?'i0':Math.floor(t*2.2)&1?'i1':'i0',fr=PF[fk]||PF.i0,ho=PH[fk]||[0,0];
      /* 대시 잔상: 0.05초마다 한 장 · 단색 실루엣이 망점으로 깎여 사라진다 */
      if(p.dt>0&&!E.rm){ ST.tq=(ST.tq||0)-E.dt; if(ST.tq<=0){ ST.tq=.05; ST.trail.push({x:p.x,y:p.y,t:.25,fr,dx}); } }
      for(const a of ST.trail){ a.t-=E.dt; if(a.t>0&&a.fr) c.drawImage(sprSil(a.fr,a.dx,'#7fe9ff',Math.min(4,Math.ceil(a.t/.25*4))),Math.round(E.OX+a.x*U)-(a.fr[0].length>>1),Math.round(E.OY+a.y*U+r)-a.fr.length); }
      ST.trail=ST.trail.filter(a=>a.t>0).slice(-6);
      if(p.swing>0&&!atkSwing(E,x,y)){ const R0=(p.sr||1.5)*U,w=(p.sw||1.9),q=Math.min(1,p.swing/.16),a1=p.sa+w/2,a0=a1-w*(.3+.7*q),e=1.5/R0;   /* 휘두르기는 장면 그림(atkSwing) · 표가 없을 때만 옛 초승달 */
        apCres(c,x,y,R0+1,R0*(.9-.16*q)-1,a0-e,a1+e,INKC); apCres(c,x,y,R0*.9,R0*(.9-.16*q),a0+w*.06,a1,WC||SLC[G.wp]||'#7fe9ff'); apCres(c,x,y,R0,R0*.9,a0,a1,'#ffffff'); }
      /* 맞은 뒤 무적(P0-5): 사라지지 않고 흰 실루엣으로 깜박인다(대시 · 막기 무적은 그대로). 움직임 줄이기에서는 처음 0.1초만 한 번 */
      const ht=ST.hurtT||0,bl=ht>0&&(E.rm?ht>(ST.hurt0||.35)-.1:!(Math.floor(ht*15)&1));
      drawWp(c,E,x+ho[0]*dx,y+ho[1],dx,true); spr(c,x,y+r,1,fr,bl?'#ffffff':gc[0],dx,1,pm); drawWp(c,E,x+ho[0]*dx,y+ho[1],dx,false);
      if(p.sh>0) apRing(c,x,y,r+2+(Math.sin(t*5)>0?1:0),'#9fb4ff',1);
      return; }
    const r=p.r*U;
    if(p.dt>0&&!E.rm){ ST.tq=(ST.tq||0)-E.dt; if(ST.tq<=0){ ST.tq=1/60; ST.trail.push({x:p.x,y:p.y,t:.25}); } } for(const a of ST.trail){ a.t-=E.dt; if(a.t>0){ c.fillStyle='rgba(127,233,255,'+(a.t*1.4)+')'; c.beginPath(); c.arc(E.OX+a.x*U,E.OY+a.y*U,r*.95,0,TAU); c.fill(); } } ST.trail=ST.trail.filter(a=>a.t>0).slice(-14);
    if(p.swing>0){ const R0=(p.sr||1.5)*U,w=(p.sw||1.9),q=Math.min(1,p.swing/.16); const g=c.createRadialGradient(x,y,R0*.35,x,y,R0); g.addColorStop(0,'rgba(232,236,255,0)'); g.addColorStop(.75,'rgba(232,236,255,'+(.10+.25*q)+')'); g.addColorStop(1,'rgba(127,233,255,'+(.25+.45*q)+')'); c.fillStyle=g; c.beginPath(); c.moveTo(x,y); c.arc(x,y,R0,p.sa-w/2,p.sa+w/2); c.closePath(); c.fill();
      c.strokeStyle='rgba(255,255,255,'+(.5*q)+')'; c.lineWidth=3; c.beginPath(); c.arc(x,y,R0,p.sa-w/2,p.sa+w/2); c.stroke(); }
    c.fillStyle='rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(x,y+r*.95,r*.9,r*.3,0,0,TAU); c.fill();
    c.globalAlpha=p.inv>0?(.5+.3*Math.sin(t*40)):1; const ang=Math.atan2(p.fy,p.fx);
    { const g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r); g.addColorStop(0,'#c8f6ff'); g.addColorStop(1,'#3fb6d8'); c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,TAU); c.fill(); c.strokeStyle='#fff'; c.lineWidth=2; c.stroke();
    c.fillStyle='#16324a'; c.beginPath(); c.arc(x+p.fx*r*.25,y+p.fy*r*.25-r*.05,r*.5,0,TAU); c.fill(); c.fillStyle='#c8f6ff'; c.beginPath(); c.arc(x+p.fx*r*.42-r*.14,y+p.fy*r*.42-r*.05,r*.1,0,TAU); c.arc(x+p.fx*r*.42+r*.14,y+p.fy*r*.42-r*.05,r*.1,0,TAU); c.fill(); }
    c.save(); c.translate(x,y); c.rotate(p.swing>0?p.sa+(1-p.swing/.16)*.9-.45:ang); (WPD[G.wp]||WPD.sword)(c,r,t); c.restore(); c.globalAlpha=1;
    if(p.sh>0){ c.strokeStyle='rgba(159,180,255,.9)'; c.lineWidth=2; c.beginPath(); c.arc(x,y,r+5+Math.sin(t*5),0,TAU); c.stroke(); c.fillStyle='rgba(159,180,255,.10)'; c.fill(); } };
  /* ── 예고(P0-3 · P0-6 · P1-9) ── 그리는 크기 = 셈이 실제로 맞히는 넓이(원: r + 내 반지름 × .5 · 줄: 너비/2 + 내 반지름 × .6, 양 끝도 그만큼 더).
     남은 시간으로 두 단: 기다림(0.55초 넘게) = 옅은 망점 + 점선 테 · 임박 = 짙은 망점 + 차오름 + 밝은 실선 테 · 마지막 0.12초 = 흰 테(빛깔이 아니라 밝기 · 점선/실선으로 읽힌다).
     같은 빛깔 · 같은 농도의 망점은 세계 칸에 붙어 있어 겹쳐도 짙어지지 않는다(합집합). 해가 없는 퍼뜨리기(cast)는 바탕 없이 조여 드는 고리 + 탄이 나갈 방향 눈금(몸 위).
     주인이 죽어 취소된 예고는 그리지 않는다(셈도 맞히지 않는다). 주인 쪽(mine)은 하늘색 */
  const TARM=.55,TWHT=.12,TFC='#ff4060',TPC='#d63a58';
  const tLive=t=>!(t.src&&t.src.hp<=0&&!t.mine);
  const tSt=t=>{ const left=t.T-t.t; return {left,q:Math.min(1,t.t/t.T),arm:left<=TARM,qa:Math.max(0,Math.min(1,1-left/Math.min(TARM,t.T))),wh:left<=TWHT}; };
  const tR=(E,t)=>(t.r+(t.mine?0:E.G.p.r*.5))*E.U;
  const tLine=(E,t)=>{ const U=E.U,pr=t.mine?0:E.G.p.r*.6,a=Math.atan2(t.y2-t.y,t.x2-t.x),L=hyp(t.x2-t.x,t.y2-t.y)*U,w=(t.w/2+pr)*U,ca=Math.cos(a),sa=Math.sin(a),x0=E.OX+t.x*U,y0=E.OY+t.y*U,P=(d,s)=>[x0+ca*d-sa*s,y0+sa*d+ca*s];
    return {L,e:pr*U,quad:(d0,d1)=>[P(d0,-w),P(d1,-w),P(d1,w),P(d0,w)]}; };
  const tRays=t=>t.spread&&t.spread.length?t.spread:[0];
  const tAimLk=t=>t.track?t.t>=t.T-(t.lock||0):t.t>=t.T*.6;
  const tAimQ=(E,t,o,hw)=>{ const U=E.U,a=t.ang+o,L=t.len*U,ca=Math.cos(a),sa=Math.sin(a),x0=E.OX+t.x*U,y0=E.OY+t.y*U,w=hw*U; return [[x0-sa*w,y0+ca*w],[x0+ca*L-sa*w,y0+sa*L+ca*w],[x0+ca*L+sa*w,y0+sa*L-ca*w],[x0+sa*w,y0-ca*w]]; };
  /* 예고의 테(몸 · 이펙트 위): 원 · 줄 테, 겨누기 가운데 줄(따라오는 동안 흐르는 점선 · 고정되면 실선 · 저격은 끝에 조준점), 퍼뜨리기 고리와 눈금, 떨어지는 포탄, 도약 호 */
  const teleEdge=E=>{ const c=E.c,G=E.G,U=E.U,X=x=>E.OX+x*U,Y=y=>E.OY+y*U,mv=E.rm?0:-G.t*24;
    const first={}; for(const t of G.tele) if(t.cast&&tLive(t)){ const id=t.src?t.src.id:'_',o=first[id]; if(!o||t.T-t.t<o.T-o.t) first[id]=t; }   /* 퍼뜨리기 고리는 주인마다 가장 먼저 오는 것 하나만 */
    for(const t of G.tele){ if(!tLive(t)) continue; const s=tSt(t),mine=t.mine,col=mine?(s.wh?'#ffffff':'#7fe9ff'):s.wh?'#ffffff':s.arm?'#ffc2cc':'#ff6e82',dash=s.arm||mine?null:[3,2,mv*.25];
      if(t.cast){ const x=X(t.x),y=Y(t.y); if(first[t.src?t.src.id:'_']===t) apRing(c,x,y,(t.r+.2+(1-s.q)*1.0)*U,col,s.arm?2:1,null,null,null,dash);
        if(s.arm){ const n=t.n||8,R0=(t.r+.25+(1-s.qa)*.6)*U,R1=R0+.3*U; for(let j=0;j<n;j++){ const a=(t.off||0)+j/n*TAU,ca=Math.cos(a),sa=Math.sin(a); apLine(c,x+ca*R0,y+sa*R0,x+ca*R1,y+sa*R1,INKC,4); } for(let j=0;j<n;j++){ const a=(t.off||0)+j/n*TAU,ca=Math.cos(a),sa=Math.sin(a); apLine(c,x+ca*R0,y+sa*R0,x+ca*R1,y+sa*R1,col,2); } }
        continue; }
      if(t.k==='circ'){ const x=X(t.x),y=Y(t.y),R=tR(E,t); apRing(c,x,y,R,col,1,null,null,null,dash);
        if(mine){ const h=(1-s.q)*U*5,mx=x+h*.4,my=y-h; if(!atkSpr(c,'meteor',E.rm?0:Math.floor(G.t*14),mx,my,0,'#ff8a5c',1)){ apLine(c,mx,my,x+h*.65,y-h*1.6,'#c98a5c',2); apDisc(c,mx,my,U*.3,'#ffb478'); } continue; }   /* 내 낙하(운석 · 별): 장면 그림 */
        const sm=t.src; if(!sm||sm.hp<=0) continue;
        if(sm.t==='mortar'||(sm.boss&&t.r===1.4&&!t.follow)){ /* 떨어지는 포탄: 높이가 남은 시간 · 땅의 그림자가 점점 커진다 */ const h=(1-s.q)*U*5,sx=Math.round(x+h*.25),sy=Math.round(y-h); apDisc(c,x,y,Math.max(1,R*.3*s.q),INKC); apLine(c,sx,sy,sx-Math.round(U*.2),sy-Math.round(U*.6),'#8a1f3a',2); if(efA('eShell')) efSpr(c,'eShell',E.rm?0:Math.floor(G.t*10+t.x*3)%3,sx,sy); else { apDisc(c,sx,sy,4,INKC); apDisc(c,sx,sy,3,'#ff9aac'); apDot(c,sx-1,sy-1,2,'#ffffff'); } }   /* 포탄 그림: 손으로 찍은 세 장(구르며 심지가 튄다) */
        else if((sm.t==='leaper'||(sm.boss&&t.r===2.2&&t.then))&&!s.wh){ /* 도약: 주인에서 내려앉을 곳까지 점선 호 */ const x0=X(sm.x),y0=Y(sm.y),mx=(x0+x)/2,my=(y0+y)/2-Math.min(3*U,hyp(x-x0,y-y0)*.45);
          for(let i=1;i<14;i+=2){ const u=i/14,bx=(1-u)*(1-u)*x0+2*u*(1-u)*mx+u*u*x,by=(1-u)*(1-u)*y0+2*u*(1-u)*my+u*u*y; apDot(c,bx,by,4,INKC); apDot(c,bx,by,2,col); } } }
      else if(t.k==='line'){ const g=tLine(E,t),Q=g.quad(-g.e,g.L+g.e); for(let i=0;i<4;i++) apLine(c,Q[i][0],Q[i][1],Q[(i+1)%4][0],Q[(i+1)%4][1],col,1,null,dash); }
      else if(t.k==='aim'){ const lk=tAimLk(t),ac=s.wh?'#ffffff':lk?'#ffc2cc':'#ff6e82',Rs=tRays(t),x0=X(t.x),y0=Y(t.y),L=t.len*U;
        Rs.forEach((o,i)=>{ const a=t.ang+o,outer=Rs.length>3&&(i===0||i===Rs.length-1); apLine(c,x0,y0,x0+Math.cos(a)*L,y0+Math.sin(a)*L,ac,1,null,lk||outer?null:[3,3,mv]); });
        if(lk&&t.len>=12){ const x1=x0+Math.cos(t.ang)*L,y1=y0+Math.sin(t.ang)*L; apRing(c,x1,y1,5,INKC,3); apRing(c,x1,y1,4,ac,1); apDot(c,x1,y1,2,ac); } } } };
  /* 위험 겹(P0-4): 몸 · 내 이펙트 위에 예고 테 → 적 탄(잉크 테) → 내 자리 표시. 이긴 뒤 끝 장면에는 적 탄 · 예고를 그리지 않는다 */
  const wDanger=E=>{ const c=E.c,G=E.G,U=E.U,p=G.p,X=x=>E.OX+x*U,Y=y=>E.OY+y*U,won=G.done&&G.win;
    if(!PX.on){ if(!won) for(const s of G.eshots){ const x=X(s.x),y=Y(s.y); c.fillStyle='rgba(255,90,110,.25)'; c.beginPath(); c.arc(x,y,s.r*U*1.9,0,TAU); c.fill(); c.fillStyle='#ff5a6e'; c.beginPath(); c.arc(x,y,s.r*U,0,TAU); c.fill(); c.fillStyle='#ffd9de'; c.beginPath(); c.arc(x,y,s.r*U*.45,0,TAU); c.fill(); } return; }
    if(!won){ c.save(); c.beginPath(); c.rect(E.OX,E.OY,G.W*U,G.H*U); c.clip(); teleEdge(E); c.restore();
      const pu=E.rm?0:Math.floor(G.t*10)&1; for(const s of G.eshots){ /* 적 탄: 둥근 도트 알(잉크 테 · 짙은 테 · 몸 · 깜박이는 속). 이 모양은 적 탄만 쓴다 */ const x=X(s.x),y=Y(s.y),r=Math.max(1,Math.round(s.r*PX.u)),sp=hyp(s.vx,s.vy);
        /* 손으로 찍은 알(세 장이 반짝인다 · 크기 둘) · 빠른 탄(저격)은 날아가는 쪽으로 긴 바늘. 빛깔은 늘 적 탄의 빨강 · 흰 속 · 짙은 테 */ if(efA('eOrbS')){ const k=sp>9?'eNeedle':r>=4?'eOrbL':'eOrbS',A0=efA(k); efSpr(c,k,E.rm?0:Math.floor(G.t*A0.fps+(s.x+s.y)*2)%A0.fr.length,x,y,k==='eNeedle'?efDir(k,Math.atan2(s.vy,s.vx)):0); continue; }
        apDisc(c,x,y,r+2,INKC); apDisc(c,x,y,r+1,'#8a1f3a'); apDisc(c,x,y,r,'#ff5a6e'); apDisc(c,x,y,Math.max(0,Math.round(r*.45)-1+pu),'#ffd9de'); } }
    if(p.hp<=0) return; const x=Math.round(X(p.x)),y=Math.round(Y(p.y));
    if(!won&&G.eshots.some(s=>hyp(s.x-p.x,s.y-p.y)<2.5)){ apRect(c,x-2,y-2,4,4,INKC); apRect(c,x-1,y-1,2,2,'#ffffff'); }   /* 탄이 가까우면 맞는 점(P2-2) */
    if(G.mobs.some(m=>m.hp>0&&m.st!=='in'&&hyp(m.x-p.x,m.y-p.y)<m.r*(m.boss?1.7:1.3)+.45)||E.FX.length>40){ /* 붐빌 때 머리 위 화살표(P0-5) */ const ty=y-Math.round(1.05*U);
      for(let i=0;i<5;i++) apRect(c,x-4+i,ty-1+i,9-2*i,1,INKC); apRect(c,x,ty+4,1,1,INKC); for(let i=0;i<4;i++) apRect(c,x-3+i,ty+i,7-2*i,1,i?'#8fe9ff':'#ffffff'); } };
  const drawTele=E=>{ const c=E.c,G=E.G,U=E.U,X=x=>E.OX+x*U,Y=y=>E.OY+y*U;
    if(PX.on){ /* 도트 예고(P0-3) 바탕: 망점 두 단(기다림 · 임박) + 임박 동안 차오름. 테 · 퍼뜨리기 고리 · 포탄은 위험 겹(teleEdge) */
      if(G.done&&G.win) return; c.save(); c.beginPath(); c.rect(E.OX,E.OY,G.W*U,G.H*U); c.clip();
      for(const t of G.tele){ if(!tLive(t)||t.cast) continue; const s=tSt(t),mine=t.mine,fc=mine?'#7fe9ff':TFC,pc=mine?'#7fe9ff':TPC;
        if(t.k==='circ'){ const x=X(t.x),y=Y(t.y),R=tR(E,t); apDisc(c,x,y,R,fc,mine||!s.arm?.25:.5); if(s.arm&&s.qa>0) apDisc(c,x,y,R*s.qa,pc,mine?.5:.75);
          if(!mine&&!t.src&&G.mut==='hazard'&&t.T===1.2){ /* 무너지는 바닥(변형): 금 셋 */ const h=h2(Math.round(t.x*10),Math.round(t.y*10))*TAU; for(let i=0;i<3;i++){ const a=h+i*2.1,ca=Math.cos(a),sa=Math.sin(a); apLine(c,x+ca*R*.15,y+sa*R*.15,x+ca*R*.8,y+sa*R*.8,'#140608',1); apLine(c,x+ca*R*.5,y+sa*R*.5,x+Math.cos(a+.6)*R*.75,y+Math.sin(a+.6)*R*.75,'#140608',1); } } }
        else if(t.k==='line'){ const g=tLine(E,t); apPoly(c,g.quad(-g.e,g.L+g.e),fc,mine||!s.arm?.25:.5); if(s.arm&&s.qa>0) apPoly(c,g.quad(-g.e,-g.e+(g.L+2*g.e)*s.qa),pc,.75); }
        else if(t.k==='aim'){ const lk=tAimLk(t); for(const o of tRays(t)) apPoly(c,tAimQ(E,t,o,.28),fc,lk?.5:.25); } }
      c.restore(); return; }
    for(const t of G.tele){ const q=Math.min(1,t.t/t.T),mine=t.mine,pu=.5+.5*Math.sin(G.t*18); c.fillStyle=mine?'rgba(127,233,255,'+(.10+.15*q)+')':'rgba(255,90,110,'+(.12+.22*q)+')'; c.strokeStyle=mine?'rgba(127,233,255,.8)':'rgba(255,110,130,'+(.6+.35*pu*q)+')'; c.lineWidth=2;
      if(t.k==='circ'){ c.beginPath(); c.arc(X(t.x),Y(t.y),t.r*U,0,TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(X(t.x),Y(t.y),t.r*U*q,0,TAU); c.fillStyle=mine?'rgba(127,233,255,.18)':'rgba(255,90,110,.28)'; c.fill();
        if(mine){ c.fillStyle='rgba(255,180,120,.9)'; const h=(1-q)*U*5; c.beginPath(); c.arc(X(t.x)+h*.4,Y(t.y)-h,U*.3,0,TAU); c.fill(); c.strokeStyle='rgba(255,180,120,.5)'; c.lineWidth=U*.2; ln(c,X(t.x)+h*.4,Y(t.y)-h,X(t.x)+h*.65,Y(t.y)-h*1.6); } }
      else if(t.k==='line'){ c.save(); c.translate(X(t.x),Y(t.y)); c.rotate(Math.atan2(t.y2-t.y,t.x2-t.x)); const L=hyp(t.x2-t.x,t.y2-t.y)*U,w=t.w*U; c.fillRect(0,-w/2,L,w); c.fillStyle='rgba(255,90,110,.3)'; c.fillRect(0,-w/2,L*q,w); c.strokeRect(0,-w/2,L,w); c.restore(); }
      else if(t.k==='aim'){ c.setLineDash([6,6]); c.beginPath(); c.moveTo(X(t.x),Y(t.y)); c.lineTo(X(t.x+Math.cos(t.ang)*t.len),Y(t.y+Math.sin(t.ang)*t.len)); c.stroke(); c.setLineDash([]); } } };
  const SLC={sword:'#7fe9ff',dagger:'#c8f6ff',spear:'#9fe8ff',staff:'#c79bff',bow:'#e3c377',hammer:'#ffb36b',scythe:'#c79bff',fist:'#ff8a5c'};
  /* 전투 캐릭터 그림 표(적 · 보스 · 주인공 · 의상 빛깔 GC)는 ui/data/narak-chr-spr.js(UI.nkChr) */
  const CHR=UI.nkChr||{},GC=CHR.GC||{};
  const SHOTC={staff:'#c79bff',bow:'#e3c377',dagger:'#e8ecff',spear:'#9fe8ff'};
  /* 세계 그리기 세 겹: 바닥 · 몸(적 · 탄 · 나) · 이펙트(md 0 모두 · 1 숫자 빼고 · 2 숫자만) */
  const wBg=(E)=>{ const c=E.c,G=E.G,U=E.U,p=G.p,X=x=>E.OX+x*U,Y=y=>E.OY+y*U;
    if(PX.on){ zFx(E); for(const m of G.mobs) if(m.hp>0&&m.st!=='in'){ const r=m.r*U*PX.rk; apOval(c,X(m.x),Y(m.y)+r*.95,r*.8,r*.26,'#06040b'); } const r=p.r*U*PX.rk; apOval(c,X(p.x),Y(p.y)+r*.95,r*.8,r*.26,'#06040b');
      ambient(E); drawTele(E); if(G.S.aura){ const pu=.5+.5*Math.sin(G.t*5); apRing(c,X(p.x),Y(p.y),2.2*U,'#ff8a5c',1,null,null,pu>.5?1:.5); } return; }
    c.drawImage(floor(E),E.OX,E.OY); c.strokeStyle='rgba('+ST.V.ac+',.55)'; c.lineWidth=2; c.strokeRect(E.OX,E.OY,G.W*U,G.H*U); ambient(E); drawTele(E);
    if(G.S.aura){ const pu=.5+.5*Math.sin(G.t*5); c.strokeStyle='rgba(255,138,92,'+(.25+.2*pu)+')'; c.lineWidth=3; c.beginPath(); c.arc(X(p.x),Y(p.y),2.2*U,0,TAU); c.stroke(); c.fillStyle='rgba(255,138,92,.05)'; c.fill(); } };
  const wSp=(E)=>{ const c=E.c,G=E.G,U=E.U,p=G.p,X=x=>E.OX+x*U,Y=y=>E.OY+y*U;
    if(G.S.orbit>=1){ const n=Math.floor(G.S.orbit); for(let i=0;i<n;i++){ const a=G.orb+i/n*TAU,bx=X(p.x+Math.cos(a)*1.5),by=Y(p.y+Math.sin(a)*1.5);
        if(PX.on){ const b=a+G.t*10,cs=Math.cos(b),sn=Math.sin(b),L=U*.3,Wd=U*.1,P=(u,v)=>[bx+u*cs-v*sn,by+u*sn+v*cs]; apPoly(c,[P(0,-L-1.5),P(Wd+1.5,0),P(0,L+1.5),P(-Wd-1.5,0)],INKC); apPoly(c,[P(0,-L),P(Wd,0),P(0,L),P(-Wd,0)],'#e8ecff'); continue; }
        c.save(); c.translate(bx,by); c.rotate(a+G.t*10); c.fillStyle='#e8ecff'; c.beginPath(); c.moveTo(0,-U*.3); c.lineTo(U*.1,0); c.lineTo(0,U*.3); c.lineTo(-U*.1,0); c.closePath(); c.fill(); c.restore(); } }
    const L=G.mobs.slice().sort((a,b)=>a.y-b.y); for(const m of L) if(m.hp>0||m.st==='in') drawMob(E,m);
    const sc0=WC||SHOTC[G.wp]||'#7fe9ff',sc=PSAFE[sc0]||sc0,qq=PX.on?U/PX.u:0;
    for(const s of G.shots){ const x=X(s.x),y=Y(s.y),v=hyp(s.vx,s.vy)||1; if(qq){ /* 내 탄(P0-7 · D10): 날아가는 쪽으로 긴 줄(잉크 테 · 빛깔 몸 · 흰 머리 · 꼬리는 속성 빛깔). 둥근 알은 적 탄만 쓴다 */
        if(atkShot(E,s,x,y,sc)) continue;   /* 장면 그림(무기 · 속성마다) · 표가 없을 때만 아래 줄 */
        const r=Math.max(1,Math.round(s.r*PX.u)),th=Math.max(2,Math.min(4,r)),L=Math.max(5,r*3),ux=s.vx/v,uy=s.vy/v,tx=x-ux*L,ty=y-uy*L;
        apLine(c,tx-ux,ty-uy,x+ux,y+uy,INKC,th+2); apLine(c,tx-ux*4,ty-uy*4,tx-ux,ty-uy,sc0,1); apLine(c,tx,ty,x,y,sc,th); apDot(c,x,y,Math.max(1,th-1),'#ffffff'); continue; }
      c.strokeStyle=sc; c.globalAlpha=.45; c.lineWidth=s.r*U*1.4; ln(c,x,y,x-s.vx/v*U*.7,y-s.vy/v*U*.7); c.globalAlpha=1; c.fillStyle=sc; c.beginPath(); c.arc(x,y,s.r*U,0,TAU); c.fill(); c.fillStyle='#fff'; c.beginPath(); c.arc(x,y,s.r*U*.45,0,TAU); c.fill(); }
    drawMe(E); };
  /* 적 탄(#ff5a6e)과 헷갈리는 내 탄 빛깔은 바꿔 그린다(출혈 · 흡혈 → 분홍 보라 · 불 → 주황 노랑). 베기 · 불꽃은 제 빛깔 그대로 */
  const PSAFE={'#ff6a7c':'#f0a0ff','#ff8a5c':'#ffb347'};
  /* ━━ 손으로 찍은 이펙트 장면(UI.nkEf · ui/data/narak-fx-spr.js) ━━
     efSpr(c,key,fr,x,y,fl,tint,dn): 장면 key의 fr번째 장을 기준점 (x, y)에 찍는다(정수 자리 · 반투명 없음).
       fl = 1 좌우 뒤집기 + 2 상하 뒤집기 + 4 × 시계 90도 횟수(0~3) + 16 오른쪽 아래를 본 그림(frd) · 방향 있는 장면은 efDir(key, 각)이 고른다
       tint = 빛깔 c(또는 [c, c2]) · dn = 남길 농도(1 = 다 · 4×4 망점으로 깎인다). (열쇠 · 장 · fl · 빛깔 · 농도)마다 한 번 굽어 둔다 */
  const EFC=new Map(),EFP=new Map();
  const efA=k=>UI.nkEf&&UI.nkEf.A[k];
  const efDir=(k,a)=>{ const A0=efA(k); if(!A0||!A0.dir) return 0; const o=((Math.round(a/(TAU/8))%8)+8)%8; if(o&1&&A0.frd) return 16+(((o-1)>>1)<<2); return ((Math.round(o/2)%4)<<2); };
  const efPal=(c1,c2)=>{ const id=c1+'|'+c2; let p=EFP.get(id); if(p) return p; p=Object.assign({},UI.nkEf.P,{1:shd(c1,-.55),2:shd(c1,-.28),3:c1,4:shd(c1,.5),5:shd(c2,-.55),6:shd(c2,-.28),7:c2,8:shd(c2,.5)}); EFP.set(id,p); return p; };
  const efCv=(k,fi,fl,tint,lv)=>{ const A0=efA(k); if(!A0) return null; const dg=(fl&16)&&A0.frd,L=dg?A0.frd:A0.fr; fi=Math.max(0,Math.min(L.length-1,fi|0));
    const c1=tint?(typeof tint==='string'?tint:tint[0]||A0.c):A0.c||'#cfd6ee',c2=(tint&&typeof tint!=='string'&&tint[1])||A0.c2||'#fff3a8',id=k+'|'+fi+'|'+fl+'|'+c1+'|'+c2+'|'+lv; let o=EFC.get(id); if(o) return o;
    let rows=L[fi],x0=0,y0=0; if(rows[0][0]==='@'){ const q=rows[0].slice(1).split(','); x0=+q[0]; y0=+q[1]; rows=rows.slice(1); }
    const B=dg&&A0.dg?A0.dg:[A0.w,A0.h,A0.ox,A0.oy],W=B[0],H=B[1],r=(fl>>2)&3,pal=efPal(c1,c2);
    const tf=(px,py)=>{ let X=px,Y=py,w=W,h=H; if(fl&1) X=w-1-X; if(fl&2) Y=h-1-Y; for(let i=0;i<r;i++){ const nx=h-1-Y; Y=X; X=nx; const t=w; w=h; h=t; } return [X,Y]; };
    const cv=document.createElement('canvas'); cv.width=r&1?H:W; cv.height=r&1?W:H; const x=cv.getContext('2d');
    for(let j=0;j<rows.length;j++){ const row=rows[j]; for(let i=0;i<row.length;i++){ const ch=row[i]; if(ch==='.') continue; const sx=x0+i,sy=y0+j; if(lv<16&&BY4[(sy&3)*4+(sx&3)]>=lv) continue; const d=tf(sx,sy); x.fillStyle=pal[ch]||c1; x.fillRect(d[0],d[1],1,1); } }
    const a=tf(B[2],B[3]); o={cv,ax:a[0],ay:a[1]}; if(EFC.size>600) EFC.clear(); EFC.set(id,o); return o; };
  const efSpr=(c,k,fi,x,y,fl,tint,dn)=>{ const lv=dn==null||dn>=.97?16:Math.round(dn*16); if(lv<=0) return; const o=efCv(k,fi,fl||0,tint,lv); if(o) c.drawImage(o.cv,Math.round(x)-o.ax,Math.round(y)-o.ay); };
  /* 작은 표시의 잉크 바탕: 모든 장을 합친 꼴을 한 칸 넓혀 잉크로(장이 바뀌어도 테가 떨리지 않는다) */
  const EFS=new Map();
  const efSil=(c,k,x,y)=>{ let o=EFS.get(k); if(!o){ const A0=efA(k); if(!A0) return; const cv=document.createElement('canvas'); cv.width=A0.w+2; cv.height=A0.h+2; const g=cv.getContext('2d'); g.fillStyle=INKC;
      for(const f0 of A0.fr){ let f=f0,x0=0,y0=0; if(f[0][0]==='@'){ const q=f[0].slice(1).split(','); x0=+q[0]; y0=+q[1]; f=f.slice(1); } f.forEach((row,j)=>{ for(let i=0;i<row.length;i++) if(row[i]!=='.') g.fillRect(x0+i,y0+j,3,3); }); }
      o={cv,ax:A0.ox+1,ay:A0.oy+1}; EFS.set(k,o); } c.drawImage(o.cv,Math.round(x)-o.ax,Math.round(y)-o.ay); };
  /* 이펙트 한 개를 도트 칸으로(D02): 흐려지지 않고 망점으로 깎여 사라진다(dn = 1-q). 숫자 · 배너는 여기서 그리지 않는다 */
  const pxFx1=(c,E,f,q,X,Y)=>{ const U=E.U,dn=1-q;
    switch(f.k){
      case 'ef': { /* 손으로 찍은 장면: 한 번 도는 것은 q로 장을 고르고(끝 장이 깎여 사라진다) · 되풀이(금화 · 상태)와 멈춘 장(움직임 줄이기)은 끝 무렵 망점으로 깎인다 */ const A0=efA(f.key); if(!A0) break; const n=(f.fl&16)&&A0.frd?A0.frd.length:A0.fr.length,still=A0.loop||f.hold!=null,fi=f.hold!=null?f.hold:A0.loop?Math.floor(f.t*A0.fps)%n:Math.min(n-1,Math.floor(q*n)),tt=f.t;
        efSpr(c,f.key,fi,X(f.x+(f.vx||0)*tt),Y(f.y+(f.vy||0)*tt+(f.g||0)*tt*tt),f.fl||0,f.c,still&&q>.7?(1-q)/.3:1); break; }
      case 'as': { /* 공격 장면 그림(맞은 불꽃 · 처치 · 스킬 · 망치 자리): 효과 길이를 장면 수로 나눈다 · 움직임 줄이기는 한 장만 잠깐 */ const A=UI.nkAtk&&UI.nkAtk.A[f.key]; if(!A) break; const n=A.fr.length,fi=f.rm?(q<.6?(A.k||0):-1):Math.min(n-1,Math.floor(q*n)); if(fi>=0) atkSpr(c,f.key,fi,X(f.x),Y(f.y),f.d||0,f.c,1,f.s||1); break; }
      case 'ring': { const R=f.r*U*(.5+.5*q); if(f.fill) apDisc(c,X(f.x),Y(f.y),R,f.c,(1-q)*.35); apRing(c,X(f.x),Y(f.y),R,f.c,q<.5?2:1,null,null,dn); break; }
      case 'sp': apDot(c,X(f.x+f.vx*f.t),Y(f.y+f.vy*f.t+(f.g||0)*f.t*f.t),Math.max(1,Math.round((f.s||4)/2.5*(1-q*.6))),f.c,q>.7?.5:1); break;
      case 'spk': for(let i=0;i<3;i++){ const a=f.a+(i-1)*.6,r0=U*(.15+.5*q),r1=U*(.35+.75*q),ca=Math.cos(a),sa=Math.sin(a); apLine(c,X(f.x)+ca*r0,Y(f.y)+sa*r0,X(f.x)+ca*r1,Y(f.y)+sa*r1,f.c,1,dn); } break;
      case 'arc': { const pts=f.j.map(j=>[X(f.x+(f.x2-f.x)*j[0]+j[1]),Y(f.y+(f.y2-f.y)*j[0]+j[2])]).concat([[X(f.x2),Y(f.y2)]]); for(const w of [2,1]){ let x0=X(f.x),y0=Y(f.y); for(const P of pts){ apLine(c,x0,y0,P[0],P[1],w===2?f.c||'#ffe46b':'#ffffff',w,dn); x0=P[0]; y0=P[1]; } } break; }
      case 'pop': { const n=Math.round(2+q*7),sz=q<.5?3:2,x0=Math.round(X(f.x)),y0=Math.round(Y(f.y)); c.fillStyle=q<.3?'#ffffff':f.c; for(const d of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]) c.fillRect(x0+Math.round(d[0]*n-sz/2),y0+Math.round(d[1]*n-sz/2),sz,sz); if(q<.35) c.fillRect(x0-2,y0-2,4,4); break; }
      case 'plus': { const x=X(f.x+f.vx),y=Y(f.y-q*1.4); apRect(c,x-3,y-1,6,2,f.c,dn); apRect(c,x-1,y-3,2,6,f.c,dn); break; }
      case 'slash': { const ro=f.r*U*(.7+.3*q),w=f.w||1.6; apCres(c,X(f.x),Y(f.y),ro,ro*(.78+.2*q),f.a-w/2,f.a+w/2,f.c,dn); apCres(c,X(f.x),Y(f.y),ro,ro*(.93+.06*q),f.a-w/2,f.a+w/2,'#ffffff',dn); break; }
      case 'cone': { const ro=f.r*U*Math.min(1,.35+q*1.6),w=f.w||1.6; apRing(c,X(f.x),Y(f.y),ro,f.c,ro+1,f.a-w/2,f.a+w/2,(1-q)*.75); apRing(c,X(f.x),Y(f.y),ro*.6,f.c2||'#fff3a8',ro*.6+1,f.a-w/4,f.a+w/4,(1-q)*.75); break; }
      case 'fall': { const k=Math.min(1,q*1.15),fx=Math.round(X(f.x+(1-k)*1.6)),fy=Math.round(Y(f.y-(1-k)*6)); for(let i=4;i>=1;i--){ const s=Math.max(1,4-i); apRect(c,fx+Math.round(i*1.1)-(s>>1),fy-i*4-(s>>1),s,s,f.c); } apRect(c,fx-1,fy,3,1,'#ffffff'); apRect(c,fx,fy-1,1,3,'#ffffff'); break; }
      case 'dia': { const r=f.r*U*(.6+.4*Math.min(1,q*4)),x=X(f.x),y=Y(f.y),P=[[x,y-r*1.3],[x+r*.7,y],[x,y+r*1.3],[x-r*.7,y]]; apPoly(c,P,f.c,(1-q)*.45); for(let i=0;i<4;i++) apLine(c,P[i][0],P[i][1],P[(i+1)%4][0],P[(i+1)%4][1],'#ffffff',1,dn); break; }
      case 'xs': { const r=U*(.3+.6*Math.min(1,q*3)),x=X(f.x),y=Y(f.y),th=q<.5?3:2; apLine(c,x-r,y-r,x+r,y+r,f.c,th,dn); apLine(c,x+r,y-r,x-r,y+r,f.c,th,dn); apLine(c,x-r,y-r,x+r,y+r,'#ffffff',1,dn); apLine(c,x+r,y-r,x-r,y+r,'#ffffff',1,dn); break; }
      case 'pillar': { const w=U*(1-q); apRect(c,X(f.x)-w/2,E.OY,w,Y(f.y)-E.OY,f.c,(1-q)*.5); break; }
      case 'crack': { const s=f.r*Math.min(1,q*3); for(const j of f.j) apLine(c,X(f.x),Y(f.y),X(f.x+j[0]*s),Y(f.y+j[1]*s),f.c,1,dn); break; }
      case 'rush': { /* 돌진 · 줄 공격이 맞는 순간(P1-7): 맞는 넓이의 흰 테 + 가운데 흰 줄이 망점으로 깎여 사라진다(몸을 가리지 않게 속은 비운다) */ const a=Math.atan2(f.y2-f.y,f.x2-f.x),L=hyp(f.x2-f.x,f.y2-f.y)*U,w=f.w*U*.5,ca=Math.cos(a),sa=Math.sin(a),x0=X(f.x),y0=Y(f.y),P=(d,s)=>[x0+ca*d-sa*s,y0+sa*d+ca*s],Q=[P(0,-w),P(L,-w),P(L,w),P(0,w)];
        for(let i=0;i<4;i++) apLine(c,Q[i][0],Q[i][1],Q[(i+1)%4][0],Q[(i+1)%4][1],'#ffffff',q<.4?2:1,dn); apLine(c,x0,y0,x0+ca*L,y0+sa*L,INKC,4,dn); apLine(c,x0,y0,x0+ca*L,y0+sa*L,'#ffffff',2,dn); break; }
      case 'teth': { /* 치유사가 고친 적까지 잇는 줄(P2-8) */ apLine(c,X(f.x),Y(f.y),X(f.x2),Y(f.y2),INKC,3,dn); apLine(c,X(f.x),Y(f.y),X(f.x2),Y(f.y2),'#9be36a',1,dn); break; }
    } };
  const wFx=(E,md)=>{ const c=E.c,G=E.G,U=E.U,p=G.p,X=x=>E.OX+x*U,Y=y=>E.OY+y*U;
    for(const f of E.FX){ if(md&&(f.k==='num')!==(md===2)) continue; const q=f.t/f.T;
      if(PX.on&&md===1){ pxFx1(c,E,f,q,X,Y); continue; }
      c.globalAlpha=Math.max(0,1-q);
      if(f.k==='num'){ if(PX.on){ /* 숫자: 글 그림(크기 12의 배수 · 정수 자리 · 글자 칸 테) · 흐려지지 않고 끝 무렵 깜박이다 사라진다 */ c.globalAlpha=1; if(q>.8&&(Math.floor(q*25)&1)) continue;
          /* P1-1: 크기는 CSS 11~20px 안에서 U × .30(치명타 × 1.35, 처음에 1.25배로 튀어 오른다 · 지속 피해 × .75 · 받은 피해 × 1.15) · 0.6칸 오른다 · 받은 피해는 흰 테 */
          const dk=E.dk||1,b=Math.max(11*dk,Math.min(20*dk,U*.30)),fs=f.hurt?b*1.15:f.dot?b*.75:f.big?b*1.35*(1+.25*Math.max(0,1-q*5)):b; txtAt(c,f.s,f.c,fs,f.hurt?'#ffffff':'#060917',X(f.x+(f.ox||0)),Y(f.y-.5-q*.6),f.big||f.hurt?800:700); continue; }
        const sz=Math.round(U*(f.big?.56:.36)*(f.big?1+.5*Math.max(0,1-q*5):1)); c.font=(f.big?'800 ':'700 ')+sz+'px "Galmuri11",sans-serif'; c.textAlign='center'; c.lineWidth=3; c.strokeStyle='rgba(6,9,23,.9)'; c.strokeText(f.s,X(f.x+(f.ox||0)),Y(f.y-.5-q*.8)); c.fillStyle=f.c; c.fillText(f.s,X(f.x+(f.ox||0)),Y(f.y-.5-q*.8)); }
      else if(f.k==='ring'){ c.strokeStyle=f.c; c.lineWidth=4*(1-q)+1; c.beginPath(); c.arc(X(f.x),Y(f.y),f.r*U*(.5+.5*q),0,TAU); c.stroke(); if(f.fill){ c.globalAlpha=(1-q)*.3; c.fillStyle=f.c; c.fill(); } }
      else if(f.k==='sp'){ const s=(f.s||4)*(1-q*.6); c.fillStyle=f.c; c.fillRect(X(f.x+f.vx*f.t)-s/2,Y(f.y+f.vy*f.t+(f.g||0)*f.t*f.t)-s/2,s,s); }
      else if(f.k==='spk'){ c.strokeStyle=f.c; c.lineWidth=2; const a0=f.a; for(let i=0;i<3;i++){ const a=a0+(i-1)*.6,r0=U*(.15+.5*q),r1=U*(.35+.75*q); ln(c,X(f.x)+Math.cos(a)*r0,Y(f.y)+Math.sin(a)*r0,X(f.x)+Math.cos(a)*r1,Y(f.y)+Math.sin(a)*r1); } }
      else if(f.k==='arc'){ c.strokeStyle=f.c||'#ffe46b'; c.lineWidth=3; c.beginPath(); c.moveTo(X(f.x),Y(f.y)); for(const j of f.j) c.lineTo(X(f.x+(f.x2-f.x)*j[0]+j[1]),Y(f.y+(f.y2-f.y)*j[0]+j[2])); c.lineTo(X(f.x2),Y(f.y2)); c.stroke(); c.strokeStyle='#fff'; c.lineWidth=1; c.stroke(); }
      else if(f.k==='pop'){ const u0=PX.on?U/PX.u:U/16,n=Math.round(2+q*7),sz=q<.5?3:2,x0=Math.round(X(f.x)/u0)*u0,y0=Math.round(Y(f.y)/u0)*u0; c.globalAlpha=1; c.fillStyle=q<.3?'#ffffff':f.c; for(const d of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]) c.fillRect(x0+Math.round(d[0]*n-sz/2)*u0,y0+Math.round(d[1]*n-sz/2)*u0,sz*u0,sz*u0); if(q<.35) c.fillRect(x0-2*u0,y0-2*u0,4*u0,4*u0); }
      else if(f.k==='plus'){ c.fillStyle=f.c; const s=U*.12,x=X(f.x+f.vx),y=Y(f.y-q*1.4); c.fillRect(x-s*1.5,y-s*.5,s*3,s); c.fillRect(x-s*.5,y-s*1.5,s,s*3); }
      else if(f.k==='slash'){ const ro=f.r*U*(.7+.3*q),w=f.w||1.6; c.fillStyle=f.c; c.beginPath(); c.arc(X(f.x),Y(f.y),ro,f.a-w/2,f.a+w/2); c.arc(X(f.x),Y(f.y),ro*(.78+.2*q),f.a+w/2,f.a-w/2,true); c.closePath(); c.fill(); c.fillStyle='#ffffff'; c.beginPath(); c.arc(X(f.x),Y(f.y),ro,f.a-w/2,f.a+w/2); c.arc(X(f.x),Y(f.y),ro*(.93+.06*q),f.a+w/2,f.a-w/2,true); c.closePath(); c.fill(); }
      else if(f.k==='cone'){ const ro=f.r*U*Math.min(1,.35+q*1.6),w=f.w||1.6; c.globalAlpha=(1-q)*.75; c.fillStyle=f.c; c.beginPath(); c.moveTo(X(f.x),Y(f.y)); c.arc(X(f.x),Y(f.y),ro,f.a-w/2,f.a+w/2); c.closePath(); c.fill(); c.fillStyle=f.c2||'#fff3a8'; c.beginPath(); c.moveTo(X(f.x),Y(f.y)); c.arc(X(f.x),Y(f.y),ro*.6,f.a-w/4,f.a+w/4); c.closePath(); c.fill(); }
      else if(f.k==='fall'){ const u0=PX.on?U/PX.u:U/16,k=Math.min(1,q*1.15),fx=X(f.x+(1-k)*1.6),fy=Y(f.y-(1-k)*6); c.globalAlpha=1; c.fillStyle=f.c; for(let i=4;i>=1;i--){ const s=Math.max(1,4-i)*u0; c.fillRect(fx+i*u0*1.1-s/2,fy-i*u0*4-s/2,s,s); } c.fillStyle='#ffffff'; c.fillRect(fx-u0*1.5,fy-u0*.5,u0*3,u0); c.fillRect(fx-u0*.5,fy-u0*1.5,u0,u0*3); }
      else if(f.k==='dia'){ const r=f.r*U*(.6+.4*Math.min(1,q*4)),x=X(f.x),y=Y(f.y); c.fillStyle=f.c; c.globalAlpha=(1-q)*.45; c.beginPath(); c.moveTo(x,y-r*1.3); c.lineTo(x+r*.7,y); c.lineTo(x,y+r*1.3); c.lineTo(x-r*.7,y); c.closePath(); c.fill(); c.globalAlpha=1-q; c.strokeStyle='#ffffff'; c.lineWidth=2; c.stroke(); }
      else if(f.k==='xs'){ const r=U*(.3+.6*Math.min(1,q*3)),x=X(f.x),y=Y(f.y); c.strokeStyle=f.c; c.lineWidth=4*(1-q)+1; ln(c,x-r,y-r,x+r,y+r); ln(c,x+r,y-r,x-r,y+r); c.strokeStyle='#ffffff'; c.lineWidth=1; ln(c,x-r,y-r,x+r,y+r); ln(c,x+r,y-r,x-r,y+r); }
      else if(f.k==='pillar'){ c.fillStyle=f.c; c.globalAlpha=(1-q)*.5; c.fillRect(X(f.x)-U*.5*(1-q),E.OY,U*(1-q),Y(f.y)-E.OY); }
      else if(f.k==='crack'){ c.strokeStyle=f.c; c.lineWidth=2; for(const j of f.j) ln(c,X(f.x),Y(f.y),X(f.x+j[0]*f.r*Math.min(1,q*3)),Y(f.y+j[1]*f.r*Math.min(1,q*3))); } }
    c.globalAlpha=1; };
  /* ── 도트 적(r1 · 크게 다시 찍었다): 직접 찍은 그림. 글자 = 색. 몸 빛깔 다섯 단(e 가장 밝음 · c 밝음 · a 바탕 · b 그늘 · d 짙은 그늘) · k 검정 · w 흰색 · r 빨강 · y 노랑 · g 나무 · s 쇠 · p 보라 · o 뼈 · n 어둠 · f 살 · t 푸른 빛. 대문자는 같은 글자의 그늘 색이다 ── */
  /* 빛은 왼쪽 위에서 온다. 검은 외곽선은 그림마다 캐시할 때(sprCv) 두르니 그림에는 넣지 않는다. 그림은 오른쪽을 보고, 한 점 = 도트 한 칸이다(엘리트는 1.35배 크기로 따로 찍은 그림 `종류_e`를 쓴다) */
  /* 맞은 적은 온통 희게 칠하지 않고 밝게만 한다(r2): 눈 · 무늬가 남아 여럿이 겹쳐도 알아볼 수 있다 */
  const LIT={},lit=h=>LIT[h]||(LIT[h]=(h[0]!=='#'||h.length!==7)?'#ffffff':'#'+[16,8,0].map(sh=>{ const v=(parseInt(h.slice(1),16)>>sh)&255; return Math.round(v+(255-v)*.62).toString(16).padStart(2,'0'); }).join(''));
  const SPAL={k:'#0a0612',w:'#ffffff',r:'#ff5a6e',y:'#ffe46b',g:'#8a6a3a',s:'#e8ecff',p:'#e58bff',o:'#e8dcc8',n:'#2a2238',f:'#f0c8a0',t:'#7fe9ff',l:'#9be36a',h:'#ff8a5c',u:'#9fb4ff',m:'#8a93b8'},SHM={};
  const shd=(col,k)=>{ if(col[0]!=='#'||col.length!==7) return col; const id=col+k; return SHM[id]||(SHM[id]=k<0?mix(col,0,0,0,-k):mix(col,255,255,255,k)); };
  const SPR=CHR.SPR||{};
  /* 그림마다: 맞춰 그린 몸 지름(도트) SPD · 따로 쓰는 색 SPP */
  const SPD=CHR.SPD||{},SPP=CHR.SPP||{};
  const BSPR=CHR.BSPR||[];
  const PSPR=CHR.P||{},PH=CHR.PH||{};
  const BT={b:-.3,d:-.56,c:.36,e:.7};
  const tone=(ch,col,pal)=>{ if(ch==='a') return col; if(BT[ch]) return (pal&&pal[ch])||shd(col,BT[ch]); const v=(pal&&pal[ch])||SPAL[ch]; if(v) return v; const l=ch.toLowerCase(),u=(pal&&pal[l])||SPAL[l]; return u?shd(u,-.4):col; };
  /* ━━ 도트 그리기 도구(단계 A · D01~D04) ━━
     한 싸움 화면 = 도트 캔버스 하나(PX.A). 한 점 = 도트 한 칸이고, 화면에는 정수 배율 PX.k(도트 한 칸 = 기기 화소 k개)로 한 번에 붙인다(번짐 · 소수 배율 없음).
     그리는 동안의 E: U = PX.u(16 = 세계 한 칸의 도트 수) · OX/OY = 경기장 왼쪽 위의 도트 좌표(PX.mx/PX.my · 16의 배수라 세계 칸에 맞는다) · c = 도트 캔버스.
     PX: k 정수 배율 · w/h 도트 캔버스 크기 · ox/oy 도트 캔버스 (0,0)의 기기 화소 자리(흔들림 전) · pad 흔들림 여유(도트) · rk 그림 크기(반지름 × U × rk = 도트)
         · sel 큰 그림(32칸 넘게)의 빛 쪽 외곽선을 맞닿은 색의 짙은 단으로 · txt 글 줄(끄면 숫자 · 이름표 · 배너 글을 그리지 않는다: 시험용)
     도트 붓(좌표 · 굵기 · 크기는 모두 도트 칸 · 소수는 반올림. 반투명 대신 dn(0~1) = 4×4 망점 농도 · 망점은 세계 칸에 붙는다):
       apRect(c,x,y,w,h,col,dn)              네모
       apDot(c,x,y,n,col,dn)                 n×n 점((x,y) = 가운데)
       apLine(c,x0,y0,x1,y1,col,th,dn,dash)  줄(Bresenham · 굵기 th · dash = [켬, 끔, 시작] 도트 칸)
       apRing(c,x,y,r,col,th,a0,a1,dn,dash)  고리(바깥 반지름 r에서 안쪽으로 굵기 th · 각 a0~a1은 캔버스 각(생략 = 한 바퀴) · dash는 둘레를 따라)
       apDisc(c,x,y,r,col,dn) 원판 · apOval(c,x,y,rx,ry,col,dn) 타원판 · apCres(c,x,y,ro,ri,a0,a1,col,dn) 초승달(반지름 ri~ro 사이)
       apPoly(c,[[x,y],…],col,dn)            볼록 다각형
       apBar(c,x,y,w,v,col,bg,ink)           막대(잉크 테 1칸 + 속 1칸 · (x,y) = 테 왼쪽 위 · 속 너비 w · v = 0~1)
       apNum(c,x,y,s,col,ink)                3×5 도트 글자(0-9 + - / . % x :) · (x,y) = 왼쪽 위 · 너비를 돌려준다
       apLabel(x,y,s,col,fs)                 글을 제 해상도 글 줄에 올린다((x,y) = 도트 좌표의 가운데 · 글 바탕선 · fs = 기기 화소 글자 크기)
       txtAt(c,s,col,fs,ink,x,y,wt,left)     제 해상도 글: 크기는 12의 배수(Galmuri11의 칸) · 글자 칸 1칸 테 · 정수 자리 · 캐시(글 줄 md 2와 화면 글에서 쓴다)
       spr(c,x,yf,1,rows,col,dx,f,pal)       그림 한 장(제 외곽선 · 캐시 sprCv) · 몸 맨 윗줄의 y를 돌려준다 · sprSil(rows,dx,col,lv) 단색 실루엣(lv 1~4 = 망점 농도)
       INKC                                   외곽선 · 테의 잉크 색 */
  const BY4=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],DPAT={},DPC=new WeakMap();
  const apFill=(c,col,dn)=>{ if(dn==null||dn>=.97) return col; const l=Math.round(dn*16); if(l<=0) return null; if(l>=16) return col; const id=col+'|'+l; let t=DPAT[id];
    if(!t){ t=document.createElement('canvas'); t.width=t.height=4; const x=t.getContext('2d'); x.fillStyle=col; for(let i=0;i<16;i++) if(BY4[i]<l) x.fillRect(i&3,i>>2,1,1); DPAT[id]=t; }
    let m=DPC.get(c); if(!m){ m={}; DPC.set(c,m); } return m[id]||(m[id]=c.createPattern(t,'repeat')); };
  const apRect=(c,x,y,w,h,col,dn)=>{ const f=apFill(c,col,dn); if(!f) return; const x0=Math.round(x),y0=Math.round(y),x1=Math.round(x+w),y1=Math.round(y+h); if(x1<=x0||y1<=y0) return; c.fillStyle=f; c.fillRect(x0,y0,x1-x0,y1-y0); };
  const apDot=(c,x,y,n,col,dn)=>{ const f=apFill(c,col,dn); if(!f) return; n=Math.max(1,Math.round(n)); c.fillStyle=f; c.fillRect(Math.round(x-n/2),Math.round(y-n/2),n,n); };
  const apLine=(c,x0,y0,x1,y1,col,th,dn,dash)=>{ const f=apFill(c,col,dn); if(!f) return; c.fillStyle=f; th=Math.max(1,Math.round(th||1)); const o=th>>1,P=dash?dash[0]+dash[1]:0,ph=dash?Math.round(dash[2]||0):0;
    x0=Math.round(x0); y0=Math.round(y0); x1=Math.round(x1); y1=Math.round(y1); const dx=Math.abs(x1-x0),dy=-Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1; let e=dx+dy;
    for(let i=0;i<4096;i++){ if(!P||(((i+ph)%P)+P)%P<dash[0]) c.fillRect(x0-o,y0-o,th,th); if(x0===x1&&y0===y1) break; const e2=2*e; if(e2>=dy){ e+=dy; x0+=sx; } if(e2<=dx){ e+=dx; y0+=sy; } } };
  const apAng=(a,a0,a1)=>{ let d=(a-a0)%TAU; if(d<0) d+=TAU; return d<=a1-a0; };
  const apRing=(c,x,y,r,col,th,a0,a1,dn,dash)=>{ const f=apFill(c,col,dn); if(!f) return; c.fillStyle=f; const cx=Math.round(x),cy=Math.round(y); r=Math.round(r); if(r<0) return; th=Math.max(1,Math.min(r+1,Math.round(th||1)));
    const ro=r*r+r,ri=r-th,rq=ri>=0?ri*ri+ri+1:0,arc=a0!=null&&a1!=null&&a1-a0<TAU-1e-6,P=dash?dash[0]+dash[1]:0,ph=dash?(dash[2]||0):0,rm=Math.max(1,r-(th-1)/2);
    for(let j=-r;j<=r;j++){ const jj=j*j; if(jj>ro) continue; const xo=Math.floor(Math.sqrt(ro-jj)),xi=rq>jj?Math.ceil(Math.sqrt(rq-jj)):0;
      if(!arc&&!P){ if(xi===0) c.fillRect(cx-xo,cy+j,xo*2+1,1); else if(xo>=xi){ c.fillRect(cx-xo,cy+j,xo-xi+1,1); c.fillRect(cx+xi,cy+j,xo-xi+1,1); } continue; }
      for(let i=-xo;i<=xo;i++){ if(i>-xi&&i<xi) continue; const a=Math.atan2(j,i); if(arc&&!apAng(a,a0,a1)) continue; if(P){ let s=(a*rm+ph)%P; if(s<0) s+=P; if(s>=dash[0]) continue; } c.fillRect(cx+i,cy+j,1,1); } } };
  const DSC=new Map();   /* 꽉 찬 작은 원판은 한 번 그려 두고 찍는다(같은 래스터) */
  const apDisc=(c,x,y,r,col,dn)=>{ r=Math.round(r); if(r>=1&&r<=16&&(dn==null||dn>=.97)&&typeof col==='string'){ const id=col+'|'+r; let d=DSC.get(id); if(!d){ d=document.createElement('canvas'); d.width=d.height=2*r+1; apRing(d.getContext('2d'),r,r,r,col,r+1); if(DSC.size>400) DSC.clear(); DSC.set(id,d); } c.drawImage(d,Math.round(x)-r,Math.round(y)-r); return; } apRing(c,x,y,r,col,r+1,null,null,dn); };
  const apOval=(c,x,y,rx,ry,col,dn)=>{ const f=apFill(c,col,dn); if(!f) return; c.fillStyle=f; const cx=Math.round(x),cy=Math.round(y),R=Math.max(0,Math.round(ry)),ax=Math.max(0,rx)+.5,ay=R+.5;
    for(let j=-R;j<=R;j++){ const t=1-(j*j)/(ay*ay); if(t<=0) continue; const xo=Math.floor(ax*Math.sqrt(t)); c.fillRect(cx-xo,cy+j,xo*2+1,1); } };
  const apCres=(c,x,y,ro,ri,a0,a1,col,dn)=>{ const o=Math.round(ro); apRing(c,x,y,o,col,Math.max(1,o-Math.round(ri)),a0,a1,dn); };
  const apPoly=(c,P,col,dn)=>{ const f=apFill(c,col,dn); if(!f||P.length<3) return; c.fillStyle=f; let y0=1e9,y1=-1e9; for(const p of P){ if(p[1]<y0) y0=p[1]; if(p[1]>y1) y1=p[1]; }
    for(let y=Math.round(y0);y<=Math.round(y1);y++){ let xl=1e9,xr=-1e9; for(let i=0;i<P.length;i++){ const a=P[i],b=P[(i+1)%P.length]; if((a[1]<=y&&b[1]>y)||(b[1]<=y&&a[1]>y)){ const xx=a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]); if(xx<xl) xl=xx; if(xx>xr) xr=xx; } }
      if(xr<xl) continue; const l=Math.round(xl),rr=Math.round(xr); if(rr>=l) c.fillRect(l,y,rr-l+1,1); } };
  const INKC='#0b0910';
  const apBar=(c,x,y,w,v,col,bg,ink)=>{ x=Math.round(x); y=Math.round(y); w=Math.max(1,Math.round(w)); v=Math.max(0,Math.min(1,v)); c.fillStyle=ink||INKC; c.fillRect(x,y,w+2,3); c.fillStyle=bg||'#3a1f2c'; c.fillRect(x+1,y+1,w,1);
    const n=Math.max(v>0?1:0,Math.round(w*v)); if(n>0){ c.fillStyle=col; c.fillRect(x+1,y+1,n,1); } };
  const F35={0:'111101101101111',1:'010110010010111',2:'111001111100111',3:'111001111001111',4:'101101111001001',5:'111100111001111',6:'111100111101111',7:'111001001010010',8:'111101111101111',9:'111101111001111','+':'000010111010000','-':'000000111000000','/':'001001010100100','.':'000000000000010','%':'101001010100101',x:'000101010101000',':':'000010000010000'};
  const apNum=(c,x,y,s,col,ink)=>{ s=String(s); x=Math.round(x); y=Math.round(y); const g=(cl,ox,oy)=>{ c.fillStyle=cl; let px=x+ox; for(const ch of s){ const b=F35[ch]; if(b) for(let i=0;i<15;i++) if(b[i]==='1') c.fillRect(px+i%3,y+oy+((i/3)|0),1,1); px+=4; } };
    if(ink){ g(ink,-1,0); g(ink,1,0); g(ink,0,-1); g(ink,0,1); } g(col,0,0); return s.length*4-1; };
  const apLabel=(x,y,s,col,fs)=>{ if(s&&PX.lab&&PX.lab.length<80) PX.lab.push([x,y,s,col,fs]); };
  const TXC=new Map();
  const txtCv=(s,col,fs,ink,wt)=>{ fs=Math.max(12,Math.round(fs/12)*12); wt=wt||700; const id=s+'|'+col+'|'+fs+'|'+(ink||'')+'|'+wt; let o=TXC.get(id); if(o) return o;
    const font=wt+' '+fs+'px "Galmuri11",sans-serif',n=fs/12,cv=document.createElement('canvas'); let x=cv.getContext('2d'); x.font=font; const m=x.measureText(s),L=Math.max(0,Math.ceil(m.actualBoundingBoxLeft||0)),A=Math.ceil(m.actualBoundingBoxAscent||fs),D=Math.max(0,Math.ceil(m.actualBoundingBoxDescent||0)),W=Math.ceil(m.actualBoundingBoxRight||m.width)+L;
    cv.width=W+2*n+2; cv.height=A+D+2*n+2; x=cv.getContext('2d'); x.font=font; x.textBaseline='alphabetic'; x.textAlign='left'; const bx=L+n+1,by=A+n+1;
    if(ink){ x.fillStyle=ink; for(const d of [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]]) x.fillText(s,bx+d[0]*n,by+d[1]*n); } x.fillStyle=col; x.fillText(s,bx,by);
    o={cv,w:cv.width,h:cv.height,bl:by,cx:bx}; if(document.fonts&&document.fonts.check&&document.fonts.check(font)){ if(TXC.size>320) TXC.clear(); TXC.set(id,o); } return o; };
  const txtAt=(c,s,col,fs,ink,x,y,wt,left)=>{ s=String(s); if(!s) return; const o=txtCv(s,col,fs,ink,wt); c.drawImage(o.cv,Math.round(left?x-o.cx:x-o.w/2),Math.round(y-o.bl)); };
  /* 그림 캐시(D03): (그림 줄, 빛깔, 방향, 배율, 팔레트)마다 한 번 만든다. 둘레에 그 그림만의 1칸 외곽선을 둘러(겹친 적끼리도 갈린다) 정수 자리에 놓는다.
     뒤처리(자동 명암 · 색 줄이기)는 하지 않는다: 그림 표에 손으로 찍은 명암이 그대로 나온다 */
  const SCV=new WeakMap(),PID=new WeakMap(),SIL=new WeakMap();
  let pidN=0;
  const rgbOf=s=>{ if(s[0]==='#'){ const n=parseInt(s.slice(1,7),16); return [n>>16,n>>8&255,n&255]; } const m=s.match(/\d+/g)||[0,0,0]; return [+m[0],+m[1],+m[2]]; };
  const sprCv=(rows,col,dx,f,pal)=>{ let M=SCV.get(rows); if(!M){ M=new Map(); SCV.set(rows,M); } let pid=0; if(pal){ pid=PID.get(pal); if(!pid){ pid=++pidN; PID.set(pal,pid); } }
    const id=col+'|'+dx+'|'+f+'|'+pid; let cv=M.get(id); if(cv) return cv; if(M.size>24) M.clear();
    const H=rows.length,W=rows[0].length,TW=W*f,TH=H*f,w=TW+2,h=TH+2,fl=col==='#ffffff',C=new Array(W*H).fill(null); cv=document.createElement('canvas'); cv.width=w; cv.height=h; const x=cv.getContext('2d');
    for(let j=0;j<H;j++){ const row=rows[j]; for(let i=0;i<W;i++){ const ch=row[dx>0?i:W-1-i]; if(ch===undefined||ch==='.') continue; const v=fl?'#ffffff':tone(ch,col,pal); C[j*W+i]=v; x.fillStyle=v; x.fillRect(1+i*f,1+j*f,f,f); } }
    const cAt=(xx,yy)=>{ const i=xx-1,j=yy-1; return i<0||j<0||i>=TW||j>=TH?null:C[((j/f)|0)*W+((i/f)|0)]; },sel=PX.sel&&TH>32;
    for(let yy=0;yy<h;yy++) for(let xx=0;xx<w;xx++){ if(cAt(xx,yy)) continue; const R=cAt(xx+1,yy),B=cAt(xx,yy+1),L=cAt(xx-1,yy),T=cAt(xx,yy-1); if(!(R||B||L||T)) continue;
      if(sel&&(R||B)&&!(L||T)){ const q=rgbOf(R||B); x.fillStyle='rgb('+((q[0]*.42)|0)+','+((q[1]*.42)|0)+','+((q[2]*.46)|0)+')'; } else x.fillStyle=INKC; x.fillRect(xx,yy,1,1); }
    M.set(id,cv); return cv; };
  const sprSil=(rows,dx,col,lv)=>{ let M=SIL.get(rows); if(!M){ M=new Map(); SIL.set(rows,M); } const id=dx+'|'+col+'|'+lv; let cv=M.get(id); if(cv) return cv;
    const H=rows.length,W=rows[0].length; cv=document.createElement('canvas'); cv.width=W; cv.height=H; const x=cv.getContext('2d'); x.fillStyle=col;
    for(let j=0;j<H;j++) for(let i=0;i<W;i++){ const ch=rows[j][dx>0?i:W-1-i]; if(ch&&ch!=='.'&&BY4[(j&3)*4+(i&3)]<lv*4) x.fillRect(i,j,1,1); } M.set(id,cv); return cv; };
  /* 그림 한 장 찍기: (x, yf) = 발밑 가운데(도트 좌표). f = 늘리는 배율(정수만 · 1이면 한 점 = 한 칸). q는 옛 자리(늘 1). 몸 맨 윗줄의 y를 돌려준다 */
  const spr=(c,x,yf,q,rows,col,dx,f,pal)=>{ f=Math.max(1,Math.round(f||1)); const X0=Math.round(x)-((rows[0].length*f)>>1),Y0=Math.round(yf)-rows.length*f; c.drawImage(sprCv(rows,col,dx>0?1:-1,f,pal),X0-1,Y0-1); return Y0; };
  const fit=(w,d)=>{ const f=w/d; return f<1.75?1:Math.round(f); };
  /* 몸 그림 고르기(D12 · D13): 'w' 준비 = m.st 'wind' 또는 몸에 붙은 예고(따라오는 · 겨누기 · 퍼뜨리기)가 있는 동안 · 'a' 공격 = 돌진 또는 쏜 직후 0.2초(몸의 예고가 끝난 때 · 준비 없이 쿨타임이 다시 찬 때)
     'h' 맞음(보스만) = 맞기 시작한 0.12초(0.5초에 한 번). 셈은 읽기만 한다(G.tele · m.st · m.cd · m.flash) */
  const MST=new WeakMap(),TCm=new Map(); let TCt=-1;
  const mobSt=(m,t)=>{ if(TCt!==t){ TCt=t; TCm.clear(); const G=ST&&ST.G; if(G) for(const q of G.tele){ const sm=q.src; if(sm&&sm.hp>0&&(q.follow===sm||q.k==='aim'||q.cast||sm.st==='wind')) TCm.set(sm,(TCm.get(sm)||0)+1); } }
    const n=TCm.get(m)||0; let o=MST.get(m); if(!o||t<o.t){ o={t,cd:m.cd,n,at:-1,x:m.x,y:m.y,mv:-9,hu:-1,hn:-1}; MST.set(m,o); }
    if(n<o.n||(m.cd>o.cd+.3&&m.st!=='wind'&&!n)) o.at=t+.2; o.cd=m.cd; o.n=n; o.t=t;
    if(Math.abs(m.x-o.x)+Math.abs(m.y-o.y)>.001) o.mv=t; o.x=m.x; o.y=m.y;
    if(m.boss&&m.flash>0&&t>=o.hn){ o.hu=t+.12; o.hn=t+.5; }
    return {s:t<o.at||m.st==='dash'?'a':m.st==='wind'||n?'w':m.boss&&t<o.hu?'h':'',mv:t-o.mv<.25}; };
  /* 엘리트는 따로 찍은 그림(열쇠 뒤에 _e) · 프레임은 _w(준비) · _a(공격)이 있으면 그것. 걷지 않으면 걷기 그림을 천천히 · 움직임 줄이기(rm)면 첫 장. 보스는 몸 빛깔 c를 셈의 색 대신 쓴다(맞으면 그 빛깔을 밝게) */
  const pxMob=(c,x,y,r,m,t,dx,col,q,rm)=>{ const ms=mobSt(m,t);
    if(m.boss){ const B=BSPR[m.bi]||BSPR[0],F=ms.s&&B[ms.s]?B[ms.s][0]:B.f[rm?0:Math.floor(t*3)%B.f.length],bc=B.c?(col===m.c?B.c:lit(B.c)):col; return spr(c,x,y+r,q,F,bc,dx,fit(2*r/q,B.d),B.p); }
    const k0=SPR[m.t]?m.t:'ghoul',k=m.el&&SPR[k0+'_e']?k0+'_e':k0,S=SPR[k],sp=k0==='bat'?10:k0==='slime'||k0==='mite'?4:6,fly=k0==='bat'||k0==='wisp'||k0==='ghost',
      F=ms.s&&SPR[k+'_'+ms.s]?SPR[k+'_'+ms.s]:rm?S[0]:S[Math.floor(t*(ms.mv||fly?sp:2)+m.id*1.7)%S.length];
    return spr(c,x,y+r,q,F,k0==='bomber'&&m.st==='wind'&&Math.sin(t*30)>0&&col!=='#ffffff'?'#ff5a6e':col,dx,fit(2*r/q,SPD[k]),SPP[k]); };
  const PX={on:true,u:16,k:1,rk:1.25,sel:true,txt:true,pad:4,A:null,w:0,h:0,mx:0,my:0,ox:0,oy:0,lab:[],fl:null,fk:''};
  const mix=(h,r,g,b,k)=>{ const n=parseInt(h.slice(1),16); return 'rgb('+Math.round((n>>16)*(1-k)+r*k)+','+Math.round((n>>8&255)*(1-k)+g*k)+','+Math.round((n&255)*(1-k)+b*k)+')'; };
  /* ── 공격 그림(atkSpr): 내 휘두르기 · 탄 · 맞은 불꽃 · 스킬을 장면마다 찍은 도트 표(UI.nkAtk · ui/data/narak-atk-spr.js)로 그린다 ──
     atkSpr(c,key,fi,x,y,dir,tint,dn,sc): (x,y) = 피벗(도트 좌표) · fi = 장면 · dir 0~7(오른쪽부터 시계 방향 45도씩) · tint = L M D를 물들이는 속성 빛깔
       · dn = 0~1 덩어리 망점(2×2 칸씩 깎인다 · 1 = 꽉 참) · sc = 크기(범위가 커진 휘두르기 · 1/8 단위로 칸 그대로 늘린다).
     방향: 가로세로는 정확히 90도씩 돌리고, 대각선은 손으로 찍은 45도 장면(d)을 돌린다. d가 없으면 RotSprite처럼(Scale2x 세 번 → 45도 → 칸마다 가장 많은 글자) 한 번 만든다.
     외곽선은 캐시할 때 1칸 잉크 테를 두른다. 캐시: 글자 판(열쇠 · 장면 · 방향 · 크기) → 캔버스(빛깔 · 망점 단). 난수는 쓰지 않는다 */
  const ASG=new Map(),ASC=new Map(),ASR={};
  const asDec=(a,f)=>{ if(a.r4){ const q=f.length,N=2*q,g=new Uint8Array(N*N); for(let j=0;j<q;j++) for(let i=0;i<q;i++){ const v=f[j].charCodeAt(i); if(v===46) continue; g[j*N+i]=v; g[i*N+N-1-j]=v; g[(N-1-j)*N+N-1-i]=v; g[(N-1-i)*N+j]=v; } return {w:N,h:N,ox:a.ox,oy:a.oy,g}; }
    const h=f.length,w=f[0].length,g=new Uint8Array(w*h); for(let j=0;j<h;j++) for(let i=0;i<w;i++){ const v=f[j].charCodeAt(i); if(v!==46) g[j*w+i]=v; } return {w,h,ox:a.ox,oy:a.oy,g}; };
  const asR90=G=>{ const {w,h,g}=G,o=new Uint8Array(w*h); for(let y=0;y<h;y++) for(let x=0;x<w;x++) o[x*h+(h-1-y)]=g[y*w+x]; return {w:h,h:w,ox:h-1-G.oy,oy:G.ox,g:o}; };
  const asScl=(G,s)=>{ const W=Math.max(1,Math.round(G.w*s)),H=Math.max(1,Math.round(G.h*s)),o=new Uint8Array(W*H); for(let y=0;y<H;y++){ const sy=Math.min(G.h-1,Math.floor((y+.5)/s)); for(let x=0;x<W;x++) o[y*W+x]=G.g[sy*G.w+Math.min(G.w-1,Math.floor((x+.5)/s))]; } return {w:W,h:H,ox:Math.round((G.ox+.5)*s-.5),oy:Math.round((G.oy+.5)*s-.5),g:o}; };
  const asR45=G=>{ let H=G.g,w=G.w,h=G.h; const at=(A,W,Hh,x,y)=>x<0||y<0||x>=W||y>=Hh?0:A[y*W+x];
    for(let s=0;s<3;s++){ const W2=w*2,H2=h*2,O=new Uint8Array(W2*H2); for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const P=H[y*w+x],b=at(H,w,h,x,y-1),d=at(H,w,h,x-1,y),f=at(H,w,h,x+1,y),hh=at(H,w,h,x,y+1); let e0=P,e1=P,e2=P,e3=P;
        if(b!==hh&&d!==f){ if(d===b) e0=d; if(b===f) e1=f; if(d===hh) e2=d; if(hh===f) e3=f; } const i=2*y*W2+2*x; O[i]=e0; O[i+1]=e1; O[i+W2]=e2; O[i+W2+1]=e3; } H=O; w=W2; h=H2; }
    const c=Math.SQRT1_2,S=Math.ceil((G.w+G.h)*c)+2,o=new Uint8Array(S*S),cnt={},hw=G.w/2,hh=G.h/2;
    for(let Y=0;Y<S;Y++) for(let X=0;X<S;X++){ let op=0,best=0,bn=0; for(const k in cnt) cnt[k]=0;
      for(let sy=0;sy<4;sy++) for(let sx=0;sx<4;sx++){ const u=X+(sx+.5)/4-S/2,v=Y+(sy+.5)/4-S/2,px=(u*c+v*c+hw)*8,py=(-u*c+v*c+hh)*8; if(px<0||py<0||px>=w||py>=h) continue; const q=H[(py|0)*w+(px|0)]; if(!q) continue; op++; const n=cnt[q]=(cnt[q]||0)+1; if(n>bn){ bn=n; best=q; } }
      if(op>=8) o[Y*S+X]=best; }
    const a=G.ox+.5-hw,b=G.oy+.5-hh; return {w:S,h:S,ox:Math.floor(a*c-b*c+S/2),oy:Math.floor(a*c+b*c+S/2),g:o}; };
  const asGrid=(key,fi,dir,sc)=>{ const id=key+'|'+fi+'|'+dir+'|'+sc; let G=ASG.get(id); if(G) return G; const a=UI.nkAtk.A[key];
    if(dir&1){ if(a.d){ G=asDec(a,a.d[fi%a.d.length]); if(sc!==1) G=asScl(G,sc); } else G=asR45(asGrid(key,fi,0,sc)); for(let i=0;i<(dir>>1);i++) G=asR90(G); }
    else if(dir){ G=asGrid(key,fi,0,sc); for(let i=0;i<(dir>>1);i++) G=asR90(G); }
    else { G=asDec(a,a.fr[fi]); if(sc!==1) G=asScl(G,sc); }
    if(ASG.size>1400) ASG.clear(); ASG.set(id,G); return G; };
  const asRamp=t=>ASR[t]||(ASR[t]={76:shd(t,.5),77:t,68:shd(t,-.45)});
  const atkSpr=(c,key,fi,x,y,dir,tint,dn,sc)=>{ const NA=UI.nkAtk; if(!NA||!NA.A[key]) return false; const a=NA.A[key],nf=a.fr.length; fi=((fi|0)%nf+nf)%nf; dir=((dir|0)%8+8)%8; sc=sc&&Math.abs(sc-1)>.12?Math.max(.5,Math.min(2,Math.round(sc*8)/8)):1;
    const lv=dn==null||dn>=.97?8:Math.round(Math.max(0,dn)*8); if(lv<=0) return true; tint=tint||'#7fe9ff'; const id=key+'|'+fi+'|'+dir+'|'+sc+'|'+tint+'|'+lv; let o=ASC.get(id);
    if(!o){ const G=asGrid(key,fi,dir,sc),R=asRamp(tint),w=G.w+2,h=G.h+2,cv=document.createElement('canvas'); cv.width=w; cv.height=h; const x2=cv.getContext('2d'),P=NA.P,on=(i,j)=>i>=0&&j>=0&&i<G.w&&j<G.h&&G.g[j*G.w+i]>0,keep=(i,j)=>lv>=8||BY4[((j>>1)&3)*4+((i>>1)&3)]<lv*2;
      for(let j=-1;j<=G.h;j++) for(let i=-1;i<=G.w;i++){ if(!keep(i+1,j+1)) continue; const v=on(i,j)?G.g[j*G.w+i]:0; if(v){ x2.fillStyle=R[v]||P[String.fromCharCode(v)]||tint; x2.fillRect(i+1,j+1,1,1); } else if(on(i+1,j)||on(i-1,j)||on(i,j+1)||on(i,j-1)){ x2.fillStyle=INKC; x2.fillRect(i+1,j+1,1,1); } }
      o={cv,ox:G.ox+1,oy:G.oy+1}; if(ASC.size>900) ASC.clear(); ASC.set(id,o); }
    c.drawImage(o.cv,Math.round(x)-o.ox,Math.round(y)-o.oy); return true; };
  const asDir=a=>((Math.round(a/(TAU/8))%8)+8)%8;
  /* 속성(제련한 형태의 빛깔 WC) → 지팡이 탄 · 맞은 불꽃의 꼴 */
  const ASEL={'#ff8a5c':['flame','hitF'],'#8fd8ff':['shard','hitI'],'#ffe46b':['spark','hitB'],'#9be36a':['glob','hitP'],'#ff6a7c':['glob','hitP'],'#7ff0d0':['orb','hit']};
  const ASW={sword:['sword',26],dagger:['dagger',19],spear:['spear',42],scythe:['scythe',34],hammer:['ham',22],fist:['fistA',17]};
  /* 휘두르기(drawMe가 몸 뒤에 부른다): p.swing 0.16초를 표의 장면 수로 나눈다. 새로 휘두를 때 망치는 내리친 자리에 금 · 먼지(이펙트), 주먹은 위 · 아래를 번갈아.
     스킬로 한 바퀴(p.sw > 6) 돌면 회오리(검 spin · 낫 reap). 그 휘두르기에서 치명타가 났으면(ev가 ST.cT에 적는다) 치명타 장면 */
  const atkSwing=(E,x,y)=>{ const G=E.G,p=G.p,wp=G.wp,NA=UI.nkAtk; if(!NA) return false; const W=ASW[wp]||ASW.sword,t0=(E.tr!=null?E.tr:G.t)-(.16-p.swing),tint=WC||SLC[wp]||'#7fe9ff';
    if(p.swing>(ST.lsw||0)+1e-6){ ST.sid=(ST.sid||0)+1; if(wp==='hammer'&&p.sw<6&&E.FX){ const rr=(G.w.slam||1.25)*(1+(G.S.area||0)/100),d0=Math.max(0,p.sr-rr); add(E.FX,{k:'as',key:'slam',x:p.x+Math.cos(p.sa)*d0,y:p.y+Math.sin(p.sa)*d0,d:0,c:tint,T:.42,s:rr/1.25,rm:E.rm?1:0}); } }
    ST.lsw=p.swing; const spin=p.sw>6,key0=spin?(wp==='scythe'?'reap':'spin'):wp==='fist'?(ST.sid&1?'fistB':'fistA'):W[0],R0=spin?(wp==='scythe'?46:37):W[1],crit=!spin&&ST.cT!=null&&ST.cT>=t0-1e-4&&NA.A[key0+'C'],key=crit?key0+'C':key0,A=NA.A[key];
    const q=1-Math.min(1,p.swing/.16),n=A.fr.length,fi=E.rm?(q<.6?(A.k||0):-1):Math.min(n-1,Math.floor(q*n)); if(fi<0) return true;
    return atkSpr(E.c,key,fi,x,y,spin?0:asDir(p.sa),tint,1,(p.sr||1.5)*E.U/R0); };
  /* 내 탄: 무기 · 속성마다의 그림(화살 · 지팡이 탄 · 수리검 · 검기 · 창격 · 돌파 · 작은 혼). 날아가는 쪽으로 여덟 방향 */
  const atkShot=(E,s,x,y,tint)=>{ const G=E.G,NA=UI.nkAtk; if(!NA) return false; const key=s.wave?(s.r>=.45?'lance':G.wp==='spear'?'swave':'wave'):G.wp==='bow'?'arrow':G.wp==='staff'?((ASEL[WC]||[])[0]||'orb'):G.wp==='dagger'?'shuri':'mote',A=NA.A[key];
    const fi=E.rm?0:Math.floor(G.t*(A.fps||10)+(s.x+s.y)*3)%A.fr.length,sc=key==='lance'?s.r/.5:key==='wave'?s.r/.4:1;
    return atkSpr(E.c,key,fi,x,y,key==='shuri'?0:asDir(Math.atan2(s.vy,s.vx)),tint,1,sc); };
  /* 사건 → 장면 그림 이펙트(ev가 도트 화면일 때 부른다). 맞은 불꽃은 나에게서 먼 쪽으로 튄다 · 치명타는 큰 별을 덧그린다 · 스킬은 무기마다 */
  const ASHC={fire:'#ff8a5c',frost:'#8fd8ff',bolt:'#ffe46b',skill:'#c8f6ff',blade:'#e8ecff'},ASHK={fire:'hitF',frost:'hitI',bolt:'hitB'};
  const atkHit=(G,FX,e,rm)=>{ const p=G.p,el=e[5]||'',x=e[1],y=e[2],key=ASHK[el]||(el?'hit':(ASEL[WC]||[])[1]||'hit'),tint=ASHC[el]||WC||SLC[G.wp]||'#ffffff',R=rm?1:0;
    add(FX,{k:'as',key,x,y,d:asDir(Math.atan2(y-p.y,x-p.x)),c:tint,T:.2,rm:R});
    if(e[4]){ add(FX,{k:'as',key:'hitC',x,y,d:0,c:'#ffe46b',T:.3,rm:R}); if(ST&&p.swing>0&&!G.w.proj) ST.cT=G.t; }
    if(el==='skill'&&ST&&ST.skw&&G.t-ST.skw[1]<.06){ add(FX,{k:'as',key:ST.skw[0],x,y,d:0,c:SLC[G.wp]||tint,T:ST.skw[0]==='flurry'?.42:.3,rm:R}); ST.skw=null; } };
  const atkSkill=(G,FX,t,rm)=>{ const p=G.p,R=rm?1:0,tint=WC||SLC[G.wp]||'#c8f6ff',last=G.shots[G.shots.length-1],ang=last?Math.atan2(last.vy,last.vx):Math.atan2(p.fy,p.fx),hx=p.x+Math.cos(ang)*.8,hy=p.y+Math.sin(ang)*.8;
    if(t==='quake') add(FX,{k:'as',key:'quake',x:p.x,y:p.y,d:0,c:tint,T:.55,rm:R,s:1+((G.S&&G.S.area)||0)/100});
    else if(t==='leap'||t==='flurry'){ if(ST) ST.skw=[t==='leap'?'xcut':'flurry',G.t]; }
    else if(t==='pierce') add(FX,{k:'as',key:'spearC',x:p.x,y:p.y,d:asDir(ang),c:tint,T:.18,rm:R});
    else if(t==='meteor') add(FX,{k:'as',key:'castB',x:hx,y:hy,d:0,c:tint,T:.3,rm:R});
    else if(t==='volley') add(FX,{k:'as',key:'volley',x:p.x,y:p.y,d:asDir(ang),c:tint,T:.25,rm:R}); };
  /* 활시위 · 지팡이 끝 섬광(셈의 'atk' 사건) */
  const atkCast=(G,FX,rm)=>{ const p=G.p,a=Math.atan2(p.fy,p.fx),R=rm?1:0,tint=WC||SLC[G.wp];
    if(G.wp==='bow') add(FX,{k:'as',key:'bowrel',x:p.x+Math.cos(a)*.35,y:p.y+Math.sin(a)*.35,d:asDir(a),c:tint,T:.16,rm:R});
    else if(G.wp==='staff') add(FX,{k:'as',key:'cast',x:p.x+Math.cos(a)*.85,y:p.y+Math.sin(a)*.85,d:0,c:tint,T:.18,rm:R}); };
  PX.atk=atkSpr;
  /* 도트 바닥(D05 · D06 · D07 · D14). 약속: 돌려주는 캔버스는 도트 캔버스 전체(PX.w × PX.h)를 덮고, 경기장 왼쪽 위가 (PX.mx, PX.my)에 온다(16의 배수 = 세계 칸).
     캐시 열쇠에 구역 · 여백 · 크기 · 층(G.f)을 넣는다(같은 구역도 층마다 바닥이 다르다). 그림 표는 ui/data/narak-zone-spr.js(UI.nkZone).
     굽는 차례: 벽 너머(어둠) → 벽(위 덮개 8칸 · 앞면 16칸 · 옆 · 아래 덮개 8칸) → 벽의 빛 · 소품 → 바닥(큰 명암 셋 · 구역 재질 · 선) → 바닥 무늬 → 빛 웅덩이 → 벽 그림자.
     색은 구역 표의 스물두 가지뿐이다(반투명 · 번짐 없음). 바닥은 어둡고 대비가 낮게 둔다(예고 · 탄 · 그림이 위에서 보이게). 가운데 문양은 없다(예고처럼 보여서).
     움직이는 것: 바닥 장면 넷(초당 4장: 물빛 · 불씨 금 · 핏줄 · 눈 깜박임 · 오수 방울 · 별 조각)은 미리 구워 바꿔 끼우고, 불꽃 · 안개는 wBg가 매 장면 그린다. 움직임 줄이기면 첫 장만 */
  const ZL='kKn0123lpqrstabcdefghi',ZI={}; for(let i=0;i<ZL.length;i++) ZI[ZL[i]]=i;
  const zge=i=>i<8?7:i<13?12:i<17?16:i<20?19:21;
  const zsh=(i,d)=>{ const g=i<8?0:i<13?8:i<17?13:i<20?17:20,e=zge(i),j=i+d; if(j>e) return e; if(j>=g) return j; return g===0?Math.max(0,j):Math.max(0,1-(g-1-j)); };
  const zvn=(x,y,c,s,per)=>{ const X=x/c,Y=y/c,xi=Math.floor(X),yi=Math.floor(Y),fx=X-xi,fy=Y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),w=q=>per?((q%per)+per)%per:q,x0=w(xi)+s*1013,x1=w(xi+1)+s*1013,y0=yi-s*577;
    const a=h2(x0,y0),b=h2(x1,y0),c0=h2(x0,y0+1),d=h2(x1,y0+1); return a+(b-a)*u+(c0-a)*v+(a-b-c0+d)*u*v; };
  let WE=0,WI=0,WX=0,WY=0;
  const zwo=(x,y,c,s)=>{ const xi=Math.floor(x/c),yi=Math.floor(y/c); let d1=1e9,d2=1e9;
    for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++){ const X=xi+i,Y=yi+j,px=(X+.15+.7*h2(X*3+s,Y*7-s))*c,py=(Y+.15+.7*h2(X*5-s,Y*11+s))*c,d=(x-px)*(x-px)+(y-py)*(y-py); if(d<d1){ d2=d1; d1=d; WI=X*7919+Y*31; WX=px; WY=py; } else if(d<d2) d2=d; }
    WE=Math.sqrt(d2)-Math.sqrt(d1); };
  const zrgb=h=>{ const n=parseInt(h.slice(1),16); return [n>>16,n>>8&255,n&255]; };
  const zmix=(a,b,k)=>{ const A=zrgb(a),B=zrgb(b); return 'rgb('+Math.round(A[0]*(1-k)+B[0]*k)+','+Math.round(A[1]*(1-k)+B[1]*k)+','+Math.round(A[2]*(1-k)+B[2]*k)+')'; };
  const ZFC={};
  const zFlames=z=>{ if(ZFC[z]) return ZFC[z]; const Lz=UI.nkZone.L[z],Pz=UI.nkZone.P[z]; return ZFC[z]=Lz.f.map(rows=>{ const cv=document.createElement('canvas'); cv.width=rows[0].length; cv.height=rows.length; const c=cv.getContext('2d');
    rows.forEach((r,y)=>{ for(let x=0;x<r.length;x++){ const ch=r[x]; if(ch==='.') continue; c.fillStyle=Pz[ch]||Pz.k; c.fillRect(x,y,1,1); } }); return cv; }); };
  const zBake=(G,Wf,Hf,mx,my,Wa,Ha,z)=>{ const ZD=UI.nkZone,Zc=ZD.Z[z],Pz=ZD.P[z],S=((G.f|0)*7+z*131+3)%100003,A=new Uint8Array(Wf*Hf),anim=[],lights=[];
    const put=(x,y,i)=>{ if(x>=0&&y>=0&&x<Wf&&y<Hf) A[y*Wf+x]=i; },get=(x,y)=>x<0||y<0||x>=Wf||y>=Hf?0:A[y*Wf+x];
    const inA=(x,y)=>x>=mx&&y>=my&&x<mx+Wa&&y<my+Ha;
    const wx0=mx-8,wx1=mx+Wa+8,wy0=my-24,wy1=my+Ha+8,inW=(x,y)=>x>=wx0&&x<wx1&&y>=wy0&&y<wy1;
    const stamp=(rows,x0,y0,fl,ok)=>{ const w=Math.max(...rows.map(r=>r.length)); for(let j=0;j<rows.length;j++){ const r=rows[j]; for(let i=0;i<w;i++){ const ch=r[fl?w-1-i:i]; if(!ch||ch==='.') continue; const v=ZI[ch]; if(v==null) continue; const x=x0+i,y=y0+j; if(ok&&!ok(x,y)) continue; put(x,y,v); } } };
    const an=(x,y,fr)=>{ if(x>=0&&y>=0&&x<Wf&&y<Hf) anim.push([y*Wf+x,fr,A[y*Wf+x]]); }; /* 장면마다의 값(-1 = 그대로) · 뒤에 다른 것이 덮으면 움직이지 않는다 */
    /* 1. 벽 너머: 잉크 + 드문 두 칸 결 + 구역 표시(뿌리 · 물결 · 불씨 · 푸른 눈 · 별 · 떠 있는 돌) */
    for(let y=0;y<Hf;y++) for(let x=0;x<Wf;x++){ if(inW(x,y)) continue; A[y*Wf+x]=h2((x>>1)+S,(y>>1)-S)<.07?1:0; }
    { const vd=Zc.vd,free=(x,y,w,h)=>{ for(let j=-1;j<=h;j++) for(let i=-1;i<=w;i++){ const X=x+i,Y=y+j; if(X<0||Y<0||X>=Wf||Y>=Hf||inW(X,Y)) return false; } return true; };
      for(let cy=0;cy<Hf;cy+=12) for(let cx=0;cx<Wf;cx+=12){ const q=h2(cx*3+S,cy*5+7),x=cx+Math.floor(h2(cx,cy+S)*7),y=cy+Math.floor(h2(cy,cx-S)*7);
        if(vd==='roots'&&q<.22&&free(x,y,1,9)){ let X=x; for(let j=0;j<9;j++){ put(X,y+j,j<3?9:8); if(h2(X+j,S)<.3) X+=h2(j,X)<.5?-1:1; } }
        else if(vd==='water'&&q<.3&&free(x,y,6,1)){ const w=3+Math.floor(h2(x,S)*4); for(let i=0;i<w;i++) put(x+i,y,17); if(w>4) put(x+1,y,18); }
        else if(vd==='ember'&&q<.08&&free(x,y,2,1)){ put(x,y,20); put(x+1,y,20); }
        else if(vd==='eyes'&&q<.07&&free(x,y,6,1)){ const cl=Math.floor(h2(x+S,y)*16); for(const ex of [x,x+4]) for(const ox of [0,1]){ put(ex+ox,y,ox?14:13); if(cl<4) an(ex+ox,y,[0,1,2,3].map(f=>f===cl?0:-1)); } }
        else if(vd==='stars'&&q<.12&&free(x,y,1,1)){ put(x,y,q<.03?19:17); }
        else if(vd==='rocks'&&q<.06&&free(x,y,6,4)){ stamp(['.qrr.','qrssq','pqrqp','.pp..'],x,y,h2(x,y)<.5); } } }
    /* 2. 벽: 덮개(위 · 옆 · 아래)와 북쪽 앞면 */
    const capI=Zc.wf==='root'?17:9;
    const capPx=(x,y)=>{ const q=h2((x>>1)+S*5,(y>>1)+S); if(Zc.wf==='root') return q<.14?18:q>.88?8:17; return q<.12?zsh(capI,1):q>.92?zsh(capI,-1):capI; };
    for(let y=wy0;y<my-16;y++) for(let x=wx0;x<wx1;x++){ const r=y-wy0; put(x,y,r===0?8:r===7?zsh(capPx(x,y),1):capPx(x,y)); }
    for(let y=my+Ha;y<wy1;y++) for(let x=wx0;x<wx1;x++){ const r=y-my-Ha; put(x,y,r===0?zsh(capI,2):r===7?8:capPx(x,y)); }
    for(let y=wy0;y<wy1;y++){ for(let x=mx-8;x<mx;x++){ const c=x-mx+8; put(x,y,c===0?8:c>=6?zsh(capPx(x,y),c===7?-2:-1):capPx(x,y)); } for(let x=mx+Wa;x<wx1;x++){ const c=x-mx-Wa; put(x,y,c===7?8:c===0?zsh(capI,2):capPx(x,y)); } }
    { const wf=Zc.wf,fy0=my-16,FR=['.aa...aa..','a..a.a..a.','....a....a'];
      for(let yy=0;yy<16;yy++) for(let x=mx;x<mx+Wa;x++){ const ax=x-mx,y=fy0+yy; let v=9;
        if(wf==='brick'){ const c=yy>>2,r=yy&3,o=(ax+(c&1)*4)%8,b=Math.floor((ax+(c&1)*4)/8),hb=h2(b*7+S,c*3); v=r===3||o===7?8:hb<.05?1:r===0?(hb<.5?10:11):hb<.45?9:10; if(yy===0) v=8; if(yy>=14) v=h2(ax+S,yy)<.5?8:1; }
        else if(wf==='root'){ const n=zvn(ax,yy*.35,8,S); v=n>.7?11:n>.6?10:n>.52?9:n>.47?8:h2((ax>>1)+S,yy>>1)<.2?3:2; if(yy===0) v=8; }
        else if(wf==='ashlar'){ if(yy===0) v=8; else if(yy<4) v=FR[yy-1][ax%10]==='a'?13:9; else if(yy<12){ const r=yy-4,o=(ax+(Math.floor(r/8)&1)*8)%16; v=r===0||o===0?8:r===1?11:r===7?9:10; } else v=yy===12?10:yy===15?8:9; }
        else if(wf==='strata'){ const s=yy+(zvn(ax,0,11,S)-.5)*6,b=Math.floor(s/4),f=s-b*4; v=[9,10,9,8][((b%4)+4)%4]; if(f<1&&h2(ax+S,b)<.5) v=zsh(v,1); if(yy===0) v=8; }
        else if(wf==='dressed'){ if(yy===0||yy>=14) v=8; else if(yy===6) v=21; else if(yy===7) v=ax%8===3?21:20; else { const r=yy<6?yy-1:yy-8,o=(ax+(yy<6?0:6))%12; v=o===0||(yy<6?r===0:r===0)?8:r===1?11:10; } }
        else if(wf==='obsid'){ zwo(ax,yy,7,S+1); v=WE<1.2?((ax-WX)+(yy-WY)<0?11:8):9; if(h2(ax+S,yy*3)<.02) v=18; if(yy===0) v=8; }
        else if(wf==='sinew'){ const n=zvn(ax,yy*.3,6,S); v=n>.66?10:n>.5?9:n>.42?8:1; if(yy===0) v=8; }
        put(x,y,v); }
      if(wf==='sinew') for(let ax=7;ax<Wa;ax+=16+Math.floor(h2(ax,S)*15)){ let X=mx+ax; for(let yy=1;yy<15;yy++){ put(X,fy0+yy,13); if(h2(X,yy+S)<.35) X+=h2(yy,X)<.5?-1:1; } } }
    /* 3. 벽의 빛(80~110칸 사이 · 한 화면 다섯 개까지)과 앞면 · 모서리 소품 */
    const Lz=ZD.L[z],ex=[]; if(Wa<112) ex.push(mx+(Wa>>1)); else { let x=mx+34+Math.floor(h2(S,1)*16); while(x<mx+Wa-30&&ex.length<4){ ex.push(x); x+=80+Math.floor(h2(x,S)*31); } }
    const ey=Ha>=200&&ex.length<=3?[my+Math.round(Ha*.5)]:[];
    const glow=(cx,cy,R)=>{ for(let y=cy-R;y<=cy+R;y++) for(let x=cx-R;x<=cx+R;x++){ if(inA(x,y)||!inW(x,y)) continue; const d=Math.hypot(x-cx,y-cy)+(h2(x+S,y)-.5)*3; if(d<R) put(x,y,zsh(get(x,y),d<R*.5?2:1)); } };
    const feat=(k,x0,y0,fl)=>{ const f=ZD.F[k]; if(!f) return; const ok=(x,y)=>!inA(x,y)&&y>=wy0; stamp(f.g,x0,y0,fl,ok); const w=Math.max(...f.g.map(r=>r.length));
      if(f.an) for(const [fr,row,s] of f.an) for(let i=0;i<s.length;i++){ const ch=s[fl?w-1-i:i],x=x0+i,y=y0+row; if(!ch||ch==='.'||!ok(x,y)) continue; const v=ZI[ch]; an(x,y,[0,1,2,3].map(q=>q===fr?v:-1)); }
      if(f.drip){ const dx=x0+(fl?w-1-f.drip[0]:f.drip[0]),d0=y0+f.drip[1]; for(let y=d0;y<my;y++) an(dx,y,[0,1,2,3].map(q=>{ const t=y-d0-q; return t===0?19:t===1?18:-1; })); } };
    for(const x of ex) glow(x,my-8,12); for(const y of ey){ glow(mx-4,y-4,10); glow(mx+Wa+3,y-4,10); }
    { const pts=[mx].concat(ex,[mx+Wa]); for(let i=0;i+1<pts.length;i++){ const a=pts[i],b=pts[i+1]; if(b-a<36) continue; const k=Zc.F[(i+S)%Zc.F.length],f=ZD.F[k]; if(!f) continue; const w=Math.max(...f.g.map(r=>r.length)),x0=Math.round((a+b)/2-w/2)+Math.floor((h2(i,S)-.5)*8); feat(k,Math.max(mx+1,Math.min(mx+Wa-w-1,x0)),my-16+f.y,h2(S,i)<.5); } }
    { const g=ZD.C[Zc.C]; if(g){ const w=Math.max(...g.map(r=>r.length)),ok=(x,y)=>!inA(x,y); stamp(g,mx-w+4,my-g.length,false,ok); stamp(g,mx+Wa-4,my-g.length,true,ok); } }
    for(const x of ex){ const x0=x-(Lz.g[0].length>>1),y0=my-3-Lz.g.length; stamp(Lz.g,x0,y0); lights.push({x:x0+Lz.fx,y:y0+Lz.fy}); }
    for(const y of ey) for(const x of [mx-8,mx+Wa+1]){ const y0=y-Lz.g.length; stamp(Lz.g,x,y0); lights.push({x:x+Lz.fx,y:y0+Lz.fy}); }
    /* 4. 바닥: 큰 명암 셋(약 80칸) + 두세 칸 덩어리 결 + 구역 재질과 선. 좌표는 경기장 기준이라 화면 크기와 상관없이 같은 바닥이다 */
    const BD=new Int8Array(Wa*Ha),WT=new Uint8Array(Wa*Ha),fl=Zc.fl;
    for(let ay=0;ay<Ha;ay++) for(let ax=0;ax<Wa;ax++){ const m=zvn(ax,ay,80,S)*.62+zvn(ax,ay,34,S+7)*.38,b=m<.42?-1:m>.63?1:0; BD[ay*Wa+ax]=b; let v=3+b; const q=h2((ax>>1)+S*3,(ay>>1)-S*5);
      if(q<.09) v++; else if(q>.95) v--; if(h2(Math.floor((ax+1)/3)+S,Math.floor((ay+2)/3)+S*2)<.04) v++; v=Math.max(2,Math.min(5,v));
      if(fl==='marble'){ const r=ay>>4,o=(ax+(r&1)*16)%32,sb=h2(Math.floor((ax+(r&1)*16)/32)+S,r); if(sb<.2) v=Math.max(2,v-1); else if(sb>.85) v=Math.min(5,v+1); if((ay&15)===0||o===0) v=zsh(v,-1); else if((ay&15)===15||o===31) v=zsh(v,1); else if(Math.abs(zvn(ax,ay,13,S+9)-.5)<.018) v=zsh(v,1);
        if(b<0&&zvn(ax,ay,28,S+4)<.5){ WT[ay*Wa+ax]=1; v=zvn(ax,ay,28,S+4)<.38?17:18; } }
      else if(fl==='slate'){ const r=ay>>4,o=(r&1)*8,cx=Math.floor((ax+o)/16),m2=h2(cx>>1,r+S)<.45,cs=m2?(cx&~1)*16:cx*16,lx=ax+o-cs,ly=ay&15; if(ly===0||lx===0) v=zsh(v,-1); else if((ly===1||lx===1)&&h2(cs+S,r)<.55) v=zsh(v,1); }
      else if(fl==='ash'){ zwo(ax,ay,20,S); const po=h2(WI&65535,S); if(po<.2) v=Math.max(2,v-1); else if(po>.85) v=Math.min(5,v+1);
        if(WE<1.5&&zvn(ax,ay,10,S+2)>.45){ if(h2(WI&65535,S+5)<.14&&WE<1){ WT[ay*Wa+ax]=2; v=6; } else v=zsh(v,-2); }
        if(b>0&&h2((ax>>1)+S,(ay>>1)+3)<.025) v=20; if(b<0&&zvn(ax,ay,16,S+3)<.33) v=zvn(ax,ay,16,S+3)<.26?1:2; }
      else if(fl==='glass'){ zwo(ax,ay,18,S); const po=h2(WI&65535,S); if(po<.3) v=Math.max(2,v-1); else if(po>.8) v=Math.min(5,v+1); if(WE<1.6) v=zsh(v,(ax-WX)+(ay-WY)<0?1:-1); }
      else if(fl==='flesh'){ zwo(ax,ay,16,S); if(WE<.9) v=zsh(v,-2); else if(WE<1.9) v=zsh(v,-1); else if(ax-WX<-1&&ay-WY<-1&&Math.hypot(ax-WX,ay-WY)<5) v=zsh(v,1);
        if(b>0&&zvn(ax,ay,14,S+8)>.7){ WT[ay*Wa+ax]=3; v=h2((ax>>1)+S*7,(ay>>1))<.14?18:17; } }
      else if(fl==='loam'){ if(b>0&&zvn(ax,ay,20,S+5)>.55){ WT[ay*Wa+ax]=4; v=h2((ax>>1)+S,(ay>>1))<.12?18:17; } }
      else if(fl==='flag'){ if(b<0&&zvn(ax,ay,22,S+3)<.26){ WT[ay*Wa+ax]=5; v=h2((ax>>1)+S,(ay>>1)+9)<.015?19:17; } }
      put(mx+ax,my+ay,v); }
    const fA=(ax,ay)=>ax>=0&&ay>=0&&ax<Wa&&ay<Ha,wt=(ax,ay)=>fA(ax,ay)?WT[ay*Wa+ax]:0,fp=(ax,ay,v)=>{ if(fA(ax,ay)) put(mx+ax,my+ay,v); },fg=(ax,ay)=>get(mx+ax,my+ay);
    /* 가장자리: 물 · 오수 · 이끼 웅덩이의 윗가장자리 */
    for(let ay=0;ay<Ha;ay++) for(let ax=0;ax<Wa;ax++){ const w=wt(ax,ay); if(!w||w===2) continue; if(w===3){ if(!wt(ax,ay-1)) fp(ax,ay,18); continue; } const up=wt(ax,ay-1)===w,dn=wt(ax,ay+1)===w; if(w===1){ if(!up) fp(ax,ay,1); else if(!wt(ax,ay-2)) fp(ax,ay,17); } else if(w===5){ if(!up) fp(ax,ay,18); } else if(w===4){ if(!up) fp(ax,ay,19); else if(!dn) fp(ax,ay,17); } }
    /* 구역 선: 금(z1 · z4) · 뿌리(z2) · 갈라진 유리와 구덩이(z6) · 핏줄과 틈(z7) · 마른 풀(z5) */
    const area=Wa*Ha,nl=Math.max(2,Math.round(area/9000));
    const crack=(ax,ay,len,dir)=>{ let x=ax,y=ay; for(let i=0;i<len;i++){ if(wt(x,y)) break; fp(x,y,zsh(fg(x,y),-2)); if(fA(x+1,y+1)&&!wt(x+1,y+1)&&i%2) fp(x+1,y+1,zsh(fg(x+1,y+1),1)); if(i%2) y++; else x+=dir; } };
    if(fl==='flag'||fl==='ash') for(let i=0;i<nl*2;i++){ const ax=Math.floor(h2(i,S+21)*Wa),ay=Math.floor(h2(S+21,i)*Ha); crack(ax,ay,8+Math.floor(h2(i,i+S)*11),h2(i*3,S)<.5?1:-1); }
    if(fl==='flag'){ /* 판석: 줄마다 높이 12~18 · 돌마다 너비 14~26 · 이음은 한 단 어둡게 · 윗가장자리 한 단 밝게. 오수 자리와 큰 어둠 칸은 돌이 빠진 다진 바닥 */
      let y=0,r=0; while(y<Ha){ const h=12+Math.floor(h2(r+S,77)*7); let x=-Math.floor(h2(r,S)*16),k=0; while(x<Wa){ const w=14+Math.floor(h2(x+S*3,r*13)*13),miss=h2(k+S,r+5)<.55&&BD[Math.min(Ha-1,y+(h>>1))*Wa+Math.max(0,Math.min(Wa-1,x+(w>>1)))]<0;
          if(!miss) for(let yy=y;yy<y+h&&yy<Ha;yy++) for(let xx=Math.max(0,x);xx<x+w&&xx<Wa;xx++){ if(wt(xx,yy)) continue; if(yy===y+h-1||xx===x+w-1) fp(xx,yy,zsh(fg(xx,yy),-1)); else if(yy===y) fp(xx,yy,zsh(fg(xx,yy),1)); }
          else for(let yy=y;yy<y+h&&yy<Ha;yy++) for(let xx=Math.max(0,x);xx<x+w&&xx<Wa;xx++) if(!wt(xx,yy)&&h2((xx>>1)+S,(yy>>1)+k)<.025) fp(xx,yy,20);
          x+=w; k++; } y+=h; r++; } }
    if(fl==='loam') for(let i=0;i<Math.min(5,nl+1);i++){ const hz=i%2===0,len=60+Math.floor(h2(i,S+31)*80); let x=hz?(h2(i,S)<.5?0:Wa-1):Math.floor(h2(i,S+2)*Wa),y=hz?Math.floor(h2(S+2,i)*Ha):(h2(S,i)<.5?0:Ha-1); const dx=hz?(x?-1:1):0,dy=hz?0:(y?-1:1);
        for(let s=0;s<len;s++){ const w=Math.max(2,4-Math.floor(s/len*3)); for(let k=0;k<w;k++){ const v=k===0?10:k===w-1?8:9; if(hz) fp(x,y+k,v); else fp(x+k,y,v); } x+=dx; y+=dy; if(h2(s+i*97,S)<.14){ if(hz) y+=h2(s,i)<.5?-1:1; else x+=h2(s,i)<.5?-1:1; } if(h2(s*7+i,S+3)<.04){ let rx=x,ry=y; for(let t=0;t<5;t++){ rx+=hz?dx:1; ry+=hz?1:dy; fp(rx,ry,9); } } } }
    if(fl==='slate') for(let ay=1;ay<Ha-3;ay+=16) for(let ax=0;ax<Wa;ax+=4) if(h2(ax+S,ay)<.07) stamp(['g.g','.g.','fgf'],mx+ax,my+ay-2,false,inA);
    if(fl==='glass'){ const nc=Math.min(3,1+Math.floor(area/18000)),C=[]; for(let i=0;i<40&&C.length<nc;i++){ const r=9+Math.floor(h2(i,S+41)*7),cx=r+3+Math.floor(h2(S+41,i)*(Wa-2*r-6)),cy=r+10+Math.floor(h2(i*5,S)*(Ha-2*r-14)); if(C.every(c=>Math.hypot(c[0]-cx,c[1]-cy)>c[2]+r+24)) C.push([cx,cy,r]); }
      for(const [cx,cy,r] of C){ for(let ay=cy-r-2;ay<=cy+r+2;ay++) for(let ax=cx-r-2;ax<=cx+r+2;ax++){ const dx=ax-cx,dy=ay-cy,d=Math.hypot(dx,dy),dt=(dx+dy)/(d*1.414+.01); if(d<r*.45) fp(ax,ay,2); else if(d<r) fp(ax,ay,dt>.2?4:dt<-.2?1:3); else if(d<r+1.6) fp(ax,ay,dt<0?5:3); }
        const nr=3+Math.floor(h2(cx,S)*3); for(let k=0;k<nr;k++){ const a=h2(k+cx,S+cy)*TAU,L=8+Math.floor(h2(cy,k+S)*14); for(let t=r+2;t<r+2+L;t++){ const x=Math.round(cx+Math.cos(a)*t),y=Math.round(cy+Math.sin(a)*t); fp(x,y,17); if(fA(x+1,y+1)&&fg(x+1,y+1)!==17) fp(x+1,y+1,zsh(fg(x+1,y+1),-1)); } } }
      for(let i=0;i<8;i++){ const x=4+Math.floor(h2(i,S+51)*(Wa-8)),y=10+Math.floor(h2(S+51,i)*(Ha-14)),ph=i&3; for(const [ox,oy] of [[0,0],[1,0],[0,1],[1,1]]){ fp(x+ox,y+oy,13); an(mx+x+ox,my+y+oy,[0,1,2,3].map(f=>f===ph?(ox||oy?15:16):13)); } } }
    if(fl==='flesh'){ for(let i=0;i<Math.min(3,nl);i++){ const cx=10+Math.floor(h2(i,S+61)*(Wa-20)),cy=14+Math.floor(h2(S+61,i)*(Ha-24)),L=10+Math.floor(h2(i,i)*7),a=(h2(i*3,S)-.5)*1.2;
        for(let t=-L/2;t<L/2;t++){ const x=Math.round(cx+Math.cos(a)*t),y=Math.round(cy+Math.sin(a)*t),wd=Math.abs(t)<L/2-3?2:1; for(let k=0;k<wd;k++) fp(x,y+k,0); fp(x,y-1,14); fp(x,y+wd,13); } }
      for(let i=0;i<Math.min(5,nl+2);i++){ let x=Math.floor(h2(i,S+71)*Wa),y=Math.floor(h2(S+71,i)*Ha),dx=h2(i,S)<.5?1:-1,dy=h2(S,i)<.5?1:-1; const L=30+Math.floor(h2(i*9,S)*40);
        for(let s=0;s<L;s++){ if(!fA(x,y)) break; fp(x,y,13); an(mx+x,my+y,[0,1,2,3].map(f=>((s>>2)&3)===f?14:13)); for(const [ox,oy] of [[1,0],[-1,0],[0,1],[0,-1]]){ const X=x+ox,Y=y+oy; if(fA(X,Y)&&fg(X,Y)!==13&&fg(X,Y)!==14&&fg(X,Y)<8) fp(X,Y,1); } if(h2(s+i*31,S)<.5) x+=dx; else y+=dy; if(h2(s*3+i,S+1)<.08) dx=-dx; } } }
    if(fl==='ash') for(let ay=0;ay<Ha;ay++) for(let ax=0;ax<Wa;ax++) if(WT[ay*Wa+ax]===2){ const ph=((ax+ay)>>2)&3; an(mx+ax,my+ay,[0,1,2,3].map(f=>f===ph?13:6)); }
    if(fl==='marble'){ for(let ay=0;ay<Ha;ay++) for(let ax=0;ax<Wa;ax++){ if(WT[ay*Wa+ax]!==1||!wt(ax,ay-1)||!wt(ax,ay-2)) continue; const b=fg(ax,ay),fr=[0,1,2,3].map(f=>Math.abs(zvn(ax+f*3,ay*1.6-f*2,9,S+11)-.5)<.025?19:b); if(fr[0]!==b) fp(ax,ay,fr[0]); if(fr.some(v=>v!==fr[0])) an(mx+ax,my+ay,fr); } }
    /* 5. 바닥 무늬: 6~12개 · 서로 3칸 넘게 · 같은 무늬는 5칸 넘게 · 좌우 뒤집기 */
    { const n=Math.max(6,Math.min(12,Math.round(area/5000))),Dl=Zc.D,tw=Dl.reduce((a,d)=>a+d[1],0),got=[];
      for(let t=0;t<120&&got.length<n;t++){ const x=6+Math.floor(h2(t,S+81)*(Wa-20)),y=12+Math.floor(h2(S+81,t)*(Ha-26)); let r=h2(t*7,S+82)*tw,k=Dl[0][0]; for(const d of Dl){ r-=d[1]; if(r<0){ k=d[0]; break; } }
        if(got.some(g=>Math.hypot(g[0]-x,g[1]-y)<(g[2]===k?80:48))) continue; got.push([x,y,k]); const g=ZD.D[k]; if(g) stamp(g,mx+x,my+y,h2(t,S+83)<.5,(X,Y)=>inA(X,Y)&&!wt(X-mx,Y-my)); } }
    /* 6. 빛 웅덩이: 바닥 제 빛깔의 넓은 단 셋(가장자리는 결로 흔든다) · 맥동하지 않는다 */
    { const PC=ex.map(x=>[x-mx,0]).concat(...ey.map(y=>[[0,y-my],[Wa-1,y-my]]));
      for(let ay=0;ay<Math.min(Ha,48);ay++) for(let ax=0;ax<Wa;ax++){ let d=1e9; for(const p of PC) d=Math.min(d,Math.hypot(ax-p[0],(ay-p[1])*1.15)); if(d>48) continue; d+=(zvn(ax,ay,7,S+13)-.5)*10; const s=d<16?3:d<29?2:d<43?1:0; if(!s) continue; const v=fg(ax,ay); fp(ax,ay,v<8?zsh(v,s):zsh(v,1)); }
      if(ey.length) for(let ay=0;ay<Ha;ay++) for(let ax=0;ax<Wa;ax++){ if(ax>48&&ax<Wa-49) continue; let d=1e9; for(const p of PC) if(p[1]>0) d=Math.min(d,Math.hypot((ax-p[0])*1.15,ay-p[1])); if(d>48) continue; d+=(zvn(ax,ay,7,S+13)-.5)*10; const s=d<16?3:d<29?2:d<43?1:0; if(!s) continue; const v=fg(ax,ay); fp(ax,ay,v<8?zsh(v,s):zsh(v,1)); } }
    /* 7. 벽 그림자(빛은 왼쪽 위): 위 벽 밑 0~2줄 두 단 · 3~6줄 한 단(아랫가장자리를 흔든다) · 왼쪽 벽 옆 4칸 한 단 */
    for(let ax=0;ax<Wa;ax++){ const dp=4+Math.floor(h2((ax>>2)+S,9)*4); for(let ay=0;ay<dp;ay++) fp(ax,ay,zsh(fg(ax,ay),ay<3?-2:-1)); }
    for(let ay=7;ay<Ha;ay++) for(let ax=0;ax<4;ax++) fp(ax,ay,zsh(fg(ax,ay),-1));
    /* 8. 장면 넷으로 굽는다 */
    const T=ZL.split('').map(ch=>zrgb(Pz[ch]||Pz.k)),NF=anim.length?4:1,fr=[];
    for(let f=0;f<NF;f++){ const cv=document.createElement('canvas'); cv.width=Wf; cv.height=Hf; const c=cv.getContext('2d'),im=c.createImageData(Wf,Hf),d=im.data; const src=A.slice(); for(const [p,q,b0] of anim) if(A[p]===b0&&q[f]>=0) src[p]=q[f];
      for(let i=0,j=0;i<src.length;i++,j+=4){ const t=T[src[i]]; d[j]=t[0]; d[j+1]=t[1]; d[j+2]=t[2]; d[j+3]=255; } c.putImageData(im,0,0); fr.push(cv); }
    let fog=null; if(Zc.amb==='wisp'){ /* z5 안개: 불투명한 두 단 띠 · 128칸마다 이어지게 굽고 wBg가 0.25초에 한 칸씩 민다 */ fog=document.createElement('canvas'); fog.width=Wa+128; fog.height=Ha; const c=fog.getContext('2d'),c1=Pz['1'],c2=Pz['2'];
      for(let y=0;y<Ha;y++) for(let x=0;x<Wa+128;x++){ const n=zvn(x,y*2.6,32,S+91,4)*.7+zvn(x,y*2.6,16,S+92,8)*.3; if(n>.66){ c.fillStyle=n>.74?c2:c1; c.fillRect(x,y,1,1); } } }
    return {fr,lights,fog,z,mx,my,Wa,Ha}; };
  const pxFloor=E=>{ const G=E.G,u=PX.u,Wf=PX.w,Hf=PX.h,mx=PX.mx,my=PX.my,key=G.W+'x'+G.H+'@'+u+'z'+ST.z+'m'+mx+','+my+'s'+Wf+'x'+Hf+'f'+(G.f|0);
    if(!(PX.fl&&PX.fk===key)){ const Wa=Math.ceil(G.W*u),Ha=Math.ceil(G.H*u);
      if(UI.nkZone) PX.zb=zBake(G,Wf,Hf,mx,my,Wa,Ha,ST.z); else { const cv=document.createElement('canvas'); cv.width=Wf; cv.height=Hf; const c=cv.getContext('2d'); c.fillStyle='#0b0910'; c.fillRect(0,0,Wf,Hf); c.fillStyle=ST.V.fl; c.fillRect(mx,my,Wa,Ha); PX.zb={fr:[cv],lights:[],fog:null,z:ST.z}; }
      PX.fl=PX.zb.fr[0]; PX.fk=key; }
    const F=PX.zb.fr; return F.length>1&&!E.rm?F[Math.floor(ST.t*4)%F.length]:F[0]; };
  /* 벽의 불꽃 · z5 안개(wBg가 바닥 바로 뒤에 부른다): 매 장면 작은 그림 몇 장만 · 움직임 줄이기면 멈춘 첫 장 */
  const zFx=E=>{ const zb=PX.zb; if(!zb||!UI.nkZone) return; const c=E.c,t=E.rm?0:ST.t;
    if(zb.fog){ const o=Math.floor(t*4)%128; c.drawImage(zb.fog,o,0,zb.Wa,zb.Ha,E.OX,E.OY,zb.Wa,zb.Ha); }
    if(zb.lights.length){ const Lz=UI.nkZone.L[zb.z],F=zFlames(zb.z),fi=Lz.q[Math.floor(t*Lz.fps)%Lz.q.length]; for(const l of zb.lights) c.drawImage(F[fi],l.x,l.y); } };
  /* 도트 그리기(D01): 바닥 · 그림자 · 예고 · 적 · 탄 · 나 · 이펙트 · 화면 덧칠을 한 도트 캔버스(PX.A)에 도트 칸으로 그리고, 정수 배율 PX.k로 한 번에 붙인다.
     도트 캔버스는 화면 전체 + 흔들림 여유(PX.pad)를 덮는다(경기장 밖은 pxFloor의 벽). 흔들림도 도트 칸 단위. 매 장면 화소를 읽어 오는 뒤처리는 없다.
     글(숫자 · 이름표 · 배너 글 · 콤보)은 그 위에 제 해상도로(글자 크기 12의 배수 · 정수 자리) */
  const drawPx=(E,vg)=>{ const c=E.c,cv=E.cv,u=PX.u,ki=Math.floor(E.U/u+1e-6),fr=ki<1||Math.abs(E.U/u-ki)>1e-3,k=fr?E.U/u:ki,pad=PX.pad,OX=Math.round(E.OX),OY=Math.round(E.OY),mx=Math.ceil((OX/k+pad)/u)*u,my=Math.ceil((OY/k+pad)/u)*u,ox=OX-mx*k,oy=OY-my*k,aw=Math.ceil((cv.width-ox)/k)+pad,ah=Math.ceil((cv.height-oy)/k)+pad;
    PX.k=k; PX.fr=fr; PX.mx=mx; PX.my=my; PX.ox=ox; PX.oy=oy; PX.w=aw; PX.h=ah; PX.lab=[];
    if(!PX.A) PX.A=document.createElement('canvas'); if(PX.A.width!==aw||PX.A.height!==ah){ PX.A.width=aw; PX.A.height=ah; } const a=PX.A.getContext('2d');
    let sx=0,sy=0; if(E.shake>0&&!E.rm){ const q=shk(); sx=Math.max(-pad,Math.min(pad,Math.round(q[0]*E.shake*8))); sy=Math.max(-pad,Math.min(pad,Math.round(q[1]*E.shake*8))); }
    const E2=Object.assign({},E,{c:a,U:u,OX:mx,OY:my}); a.setTransform(1,0,0,1,0,0); a.globalAlpha=1; a.imageSmoothingEnabled=false; a.drawImage(pxFloor(E2),0,0); wBg(E2); wSp(E2); wFx(E2,1); wDanger(E2); a.globalAlpha=1;
    /* 화면 덧칠(흔들려도 화면에 붙어 있게 흔들림만큼 거꾸로 놓는다): 맞았을 때 · 체력이 낮을 때의 붉은 테(두 단 · 단계로 바뀌고 흐려지지 않는다) · 배너 띠(망점) · 조이스틱 */
    const bx=Math.round(ox+sx*k),by=Math.round(oy+sy*k),L=-bx/k,T=-by/k,SW=cv.width/k,SH=cv.height/k;
    const lv=E.rm?(E.low?1:0):vg>.55?2:vg>.2?1:0;   /* 움직임 줄이기: 맞았을 때 번쩍임은 없고 체력이 낮으면 한 단짜리 테만 그대로 */ if(lv){ const b=Math.max(2,Math.round(Math.min(SW,SH)/90)),fr=(i,col)=>{ const x0=Math.round(L)+b*i,y0=Math.round(T)+b*i,w=Math.round(SW)-2*b*i,h=Math.round(SH)-2*b*i; apRect(a,x0,y0,w,b,col); apRect(a,x0,y0+h-b,w,b,col); apRect(a,x0,y0+b,b,h-2*b,col); apRect(a,x0+w-b,y0+b,b,h-2*b,col); };
      if(lv===2){ fr(0,'#ff3c50'); fr(1,'#8a1f3a'); } else fr(0,'#8a1f3a'); }
    { const f=E.ban; if(f){ const q=f.t/f.T,al=Math.round(Math.max(0,Math.min(1,q*6,(1-q)*4))*8)/8; if(al>0){ const hh=banH(cv.height,k),yy=Math.round((E.OY-by)/k)+3;   /* 배너(P1-3): 한 번에 하나 · 경기장 맨 위(위 띠 바로 밑) */
      apRect(a,L-1,yy,SW+2,hh,'#060917',al>=.75?.75:.5); if(al>=.5){ apRect(a,L-1,yy,SW+2,1,f.c); apRect(a,L-1,yy+hh-1,SW+2,1,f.c); } } } }
    if(E.G.done) apRect(a,Math.floor(L)-1,Math.floor(T)-1,Math.ceil(SW)+3,Math.ceil(SH)+3,'#060917',.5);   /* 끝 장면: 망점으로 어둡게 */
    const s=E.stick; if(s){ const X0=(s.cx-bx)/k,Y0=(s.cy-by)/k,R=s.R/k,kx=X0+s.x*R,ky=Y0+s.y*R; apRing(a,X0,Y0,R,'#7fe9ff',1,null,null,.5); apDisc(a,kx,ky,R*.42,'#7fe9ff',.35); apRing(a,kx,ky,R*.42,'#7fe9ff',1); }
    c.setTransform(1,0,0,1,0,0); c.globalAlpha=1;
    if(!fr||k>=5){ c.imageSmoothingEnabled=false; c.drawImage(PX.A,bx,by,aw*k,ah*k); }   /* 정수 배율 · 소수라도 5배 이상이면 칸 그대로(칸 너비가 1화소 다른 것은 보이지 않는다) */
    else { /* 5배 미만의 소수 배율: 정수로 내리면 경기장이 너무 작아질 때(narak.js size). 올림 정수 배(K)로 칸 그대로 키운 판을 만든 뒤 화면에는 k/K만큼만 부드럽게 줄인다(선명한 겹선형 · 가장자리만 살짝 섞인다) */
      const K=Math.max(1,Math.ceil(k-1e-3)); if(!PX.B) PX.B=document.createElement('canvas'); if(PX.B.width!==aw*K||PX.B.height!==ah*K){ PX.B.width=aw*K; PX.B.height=ah*K; } const b=PX.B.getContext('2d'); b.imageSmoothingEnabled=false; b.drawImage(PX.A,0,0,aw*K,ah*K);
      c.imageSmoothingEnabled=true; c.imageSmoothingQuality='high'; c.drawImage(PX.B,bx,by,aw*k,ah*k); }
    if(PX.txt){ wFx(Object.assign({},E,{U:u*k,OX:mx*k+bx,OY:my*k+by,dk:cv.width/(cv.clientWidth||cv.width)}),2); c.globalAlpha=1; for(const l of PX.lab) txtAt(c,l[2],l[3],l[4],'#060917',l[0]*k+bx,l[1]*k+by); }
    c.globalAlpha=1; c.imageSmoothingEnabled=true; };
  /* 화면 글(제 해상도 · 흔들리지 않는다): 배너 글 · 콤보 · 끝 */
  const banH=(H,k)=>Math.max(14,Math.round(H/k*.08));   /* 배너 띠 높이(도트) */
  const pxText=E=>{ const c=E.c,cv=E.cv,G=E.G,w=cv.width,k=PX.k,dk=cv.width/(cv.clientWidth||cv.width); if(!PX.txt) return; let y0=E.OY;
    { const f=E.ban; if(f){ const q=f.t/f.T,al=Math.round(Math.max(0,Math.min(1,q*6,(1-q)*4))*8)/8,hh=banH(cv.height,k)*k,yy=E.OY+3*k; y0=yy+hh;
      if(al>=.5){ txtAt(c,f.s,f.c,hh*.42,'#060917',w/2+(E.rm?0:(1-Math.min(1,q*6))*w*.2),yy+hh*(f.s2?.5:.64),800); if(f.s2) txtAt(c,f.s2,'#b7c0e8',hh*.2,'#060917',w/2,yy+hh*.84,600); } } }
    if(G.combo>=5){ const kk=Math.min(1,(G.comboT||0)/2.5); /* 끝나 가면 흐려지지 않고 깜박인다 */ if(!(kk<.25&&(Math.floor(G.t*8)&1))) { const fs=Math.min(w*.05,26*dk); txtAt(c,G.combo+' 콤보',G.combo>=30?'#ff8a5c':G.combo>=15?'#e3c377':'#e8ecff',fs,'#060917',E.OX+10*dk,y0+fs+8*dk,800,1); } }   /* 콤보(P1-4): 경기장 왼쪽 위 안 · 배너가 있으면 그 밑 */
    if(G.done){ txtAt(c,G.win?'승리':'쓰러졌다',G.win?'#e3c377':'#ff7d8c',w/10,'#060917',w/2,cv.height/2,800); } };
  /* 흔들림 자리는 초당 60번만 새로 뽑는다(120Hz 화면에서 두 배로 떨리지 않게) */
  const shk=()=>{ if(!ST.shq||ST.t-ST.shT>=1/60-1e-4||ST.t<ST.shT){ ST.shT=ST.t; ST.shq=[rnd()-.5,rnd()-.5]; } return ST.shq; };
  const draw=E=>{ if(!ST||ST.G!==E.G) init(E); const c=E.c,G=E.G,U=E.U,cv=E.cv,p=G.p,V=ST.V; ST.t+=E.dt;
    c.setTransform(1,0,0,1,0,0); c.globalAlpha=1;
    ST.flash=Math.max(0,ST.flash-E.dt*3); ST.hurtT=Math.max(0,(ST.hurtT||0)-E.dt); const lo=p.hp>0&&p.hp<p.max*.3,low=lo?(.5+.5*Math.sin(G.t*5)):0, vg=Math.max(ST.flash,low*.6);
    /* 배너는 한 번에 하나(P1-3): 맨 앞의 것만 시간이 가고 뒤의 것은 기다린다 */ let ban=null; for(const f of E.FX) if(f.k==='banner'){ if(ban) f.t=0; else if(f.t<f.T) ban=f; }
    /* 줄 공격이 맞는 순간의 흰 띠(P1-7): 끝까지 간 줄 예고가 사라졌을 때(주인이 죽어 취소된 것 · 장벽처럼 넓은 것은 빼고) */
    { const cur=new Set(G.tele); if(ST.lt&&!G.done) for(const t of ST.lt) if(!cur.has(t)&&t.k==='line'&&t.dmg&&!t.mine&&t.t>=t.T&&(t.then||t.w<=1)&&!(t.src&&t.src.hp<=0)) add(E.FX,{k:'rush',x:t.x,y:t.y,x2:t.x2,y2:t.y2,w:t.w,T:.18}); ST.lt=cur; }
    E.ban=ban; E.low=lo;
    if(PX.on){ drawPx(E,vg); pxText(E); return; }
    c.fillStyle=V.bg; c.fillRect(0,0,cv.width,cv.height);
    if(E.shake>0&&!E.rm){ const q=shk(); c.translate(q[0]*E.shake*U*.5,q[1]*E.shake*U*.5); }
    wBg(E); wSp(E); wFx(E,0); wDanger(E);
    c.globalAlpha=1; c.setTransform(1,0,0,1,0,0);
    /* 화면 덧칠(옛 벡터 그림): 맞았을 때 · 체력이 낮을 때 · 배너 · 콤보 */
    if(vg>0&&!E.rm){ const g=c.createRadialGradient(cv.width/2,cv.height/2,Math.min(cv.width,cv.height)*.3,cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.7); g.addColorStop(0,'rgba(255,60,80,0)'); g.addColorStop(1,'rgba(255,60,80,'+(.45*vg)+')'); c.fillStyle=g; c.fillRect(0,0,cv.width,cv.height); }
    for(const f of E.FX) if(f.k==='banner'){ const q=f.t/f.T,a=Math.min(1,q*6,(1-q)*4),w=cv.width,hh=cv.height*.11,yy=cv.height*.3; c.globalAlpha=Math.max(0,a); c.fillStyle='rgba(6,9,23,.72)'; c.fillRect(0,yy-hh/2,w,hh); c.fillStyle=f.c; c.fillRect(0,yy-hh/2,w,2); c.fillRect(0,yy+hh/2-2,w,2);
        c.textAlign='center'; c.font='800 '+Math.round(hh*.42)+'px "Galmuri11",serif'; c.fillText(f.s,w/2+(1-Math.min(1,q*6))*w*.2,yy+(f.s2?-hh*.02:hh*.14)); if(f.s2){ c.font='600 '+Math.round(hh*.2)+'px "Galmuri11",sans-serif'; c.fillStyle='#b7c0e8'; c.fillText(f.s2,w/2,yy+hh*.32); } c.globalAlpha=1; }
    if(G.combo>=5){ const k=Math.min(1,(G.comboT||0)/2.5); c.textAlign='left'; c.font='800 '+Math.round(cv.width*.05)+'px "Galmuri11",sans-serif'; c.globalAlpha=.35+.65*k; c.lineWidth=4; c.strokeStyle='rgba(6,9,23,.9)'; const tx=cv.width*.04,ty=cv.height*.14; c.strokeText(G.combo+' 콤보',tx,ty); c.fillStyle=G.combo>=30?'#ff8a5c':G.combo>=15?'#e3c377':'#e8ecff'; c.fillText(G.combo+' 콤보',tx,ty); c.globalAlpha=1; }
    const s=E.stick; if(s){ c.strokeStyle='rgba(127,233,255,.5)'; c.lineWidth=2; c.beginPath(); c.arc(s.cx,s.cy,s.R,0,TAU); c.stroke(); c.fillStyle='rgba(127,233,255,.35)'; c.beginPath(); c.arc(s.cx+s.x*s.R,s.cy+s.y*s.R,s.R*.42,0,TAU); c.fill(); }
    if(G.done){ c.fillStyle='rgba(6,9,23,.55)'; c.fillRect(0,0,cv.width,cv.height); c.fillStyle=G.win?'#e3c377':'#ff7d8c'; c.font='800 '+Math.round(cv.width/10)+'px "Galmuri11",serif'; c.textAlign='center'; c.fillText(G.win?'승리':'쓰러졌다',cv.width/2,cv.height/2); } };
  /* ── 사건 → 이펙트 ── */
  /* 이펙트 넣기(P1-2): 평소 160개까지. 넘치면 배너 · 큰 글 · 받은 피해는 입자를 밀어내고 들어간다. 채운 고리는 한 번에 6개까지(P1-11).
     배너는 줄을 선다: 같은 글이 기다리고 있으면 넣지 않고, 새 웨이브 배너는 기다리던 웨이브 배너를 바꾼다 */
  const add=(FX,o)=>{ o.t=0;
    if(o.k==='banner'){ const bi=FX.findIndex(f=>f.k==='banner'); if(bi>=0){ if(o.wv) for(let i=FX.length-1;i>bi;i--) if(FX[i].k==='banner'&&FX[i].wv) FX.splice(i,1); if(FX.some((f,i)=>i>bi&&f.k==='banner'&&f.s===o.s)||FX.filter(f=>f.k==='banner').length>=4) return null; } }
    if(o.k==='ring'&&o.fill){ let n=0; for(const f of FX) if(f.k==='ring'&&f.fill) n++; if(n>=6) o.fill=0; }
    if(o.k==='ef'&&o.big){ let n=0; for(const f of FX) if(f.k==='ef'&&f.big) n++; if(n>=6) return null; }   /* 큰 장면은 한 번에 여섯까지(세트 효과가 겹쳐 화면을 덮지 않게) */
    if(FX.length<160){ FX.push(o); return o; }
    if(o.k==='banner'||o.big||o.hurt){ const i=FX.findIndex(f=>f.k==='sp'||f.k==='spk'||f.k==='pop'); if(i>=0) FX[i]=o; else FX.push(o); return o; }
    return null; };
  let SEEN={},MQ=[];   /* 세트 · 무기 효과 이름은 한 전투에 처음 한 번만(P1-11) · 치유사가 고친 자리(다음 'call' 때 줄로 잇는다) */
  const jag=n=>{ const L=[]; for(let i=1;i<n;i++) L.push([i/n,(rnd()-.5)*.5,(rnd()-.5)*.5]); return L; };
  const burst=(FX,x,y,c,n,v,rm)=>{ if(rm) return; for(let i=0;i<n;i++){ const a=rnd()*TAU,s=v*(.4+rnd()*.8); add(FX,{k:'sp',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,T:.35+rnd()*.25,c,s:3+rnd()*4}); } };
  const HC={fire:'#ff8a5c',bolt:'#ffe46b',frost:'#8fd8ff',skill:'#c8f6ff'};
  const ev=(G,FX,e,rm)=>{ const k=e[0];
    if(k==='hit'){ if(e[6]){ /* 지속 피해(셈이 0.5초마다 모아 보낸다): 작게 · 맞은 적의 상태 빛깔 · 불꽃 없음 */ let m=null,bd=1.5; for(const q of G.mobs){ const d=Math.abs(q.x-e[1])+Math.abs(q.y-e[2]); if(d<bd){ bd=d; m=q; } }
        add(FX,{k:'num',x:e[1],y:e[2],ox:(rnd()-.5)*.6,T:.5,s:String(e[3]),c:m&&m.burn>0?'#ff8a5c':m&&m.pois>0?'#9be36a':m&&m.bleed>0?'#f0a0ff':G.S&&G.S.aura?'#ff8a5c':'#c8c8d8',dot:1}); return; }
      const col=e[4]?'#ffe46b':HC[e[5]]||'#fff';
      if(!e[4]){ /* 같은 자리에 잇달아 맞으면 숫자 하나로 더한다(P1-1 · 치명타는 따로) */ const f=FX.find(f=>f.k==='num'&&f.hv!=null&&f.t<.25&&f.c===col&&Math.abs(f.x-e[1])<.35&&Math.abs(f.y-e[2])<.35); if(f){ f.hv+=e[3]; f.s=String(f.hv); f.t=Math.min(f.t,.08); return; } }
      add(FX,{k:'num',x:e[1],y:e[2],ox:(rnd()-.5)*.5,T:e[4]?.7:.5,s:e[4]?e[3]+'!':String(e[3]),c:col,big:e[4],hv:e[4]?null:e[3]}); if(PX.on&&UI.nkAtk) atkHit(G,FX,e,rm); else if(!rm){ add(FX,{k:'spk',x:e[1],y:e[2],a:rnd()*TAU,T:.18,c:col}); if(e[4]) add(FX,{k:'ring',x:e[1],y:e[2],r:.7,T:.2,c:'#ffe46b'}); } }
    else if(k==='hurt'){ add(FX,{k:'num',x:e[1]-.45,y:e[2]-.65,T:.8,s:'-'+e[3],c:'#ff4d6a',hurt:1}); if(ST){ ST.flash=1; ST.hurtT=ST.hurt0=.35; }   /* 받은 피해는 머리 왼쪽 위(몸을 가리지 않게) */ burst(FX,e[1],e[2],'#ff7d8c',6,4,rm); }
    else if(k==='kill'){ if(PX.on&&UI.nkAtk){ burst(FX,e[1],e[2],e[3],4,5,rm); add(FX,{k:'as',key:'kill',x:e[1],y:e[2],d:0,c:e[3],T:.34,rm:rm?1:0}); } else { burst(FX,e[1],e[2],e[3],10,5,rm); if(!rm) add(FX,{k:'pop',x:e[1],y:e[2],T:.28,c:e[3]}); add(FX,{k:'ring',x:e[1],y:e[2],r:.9,T:.3,c:e[3]}); } deathFx(FX,e,rm); if(e[4]){ add(FX,{k:'num',x:e[1],y:e[2]-.3,T:.7,s:'+'+e[4],c:'#e3c377'}); if(!rm) for(let i=0;i<3;i++) efx(FX,'coin',e[1],e[2],{vx:(rnd()-.5)*3,vy:-3-rnd()*2,g:9,T:.6}); } }
    else if(k==='boom'||k==='nova'){ /* 폭발: 손으로 찍은 불덩이(작은 것 · 큰 것) · 서리는 얼음 조각 */ efx(FX,k==='nova'?'nova':e[3]>1.3?'boomL':'boomS',e[1],e[2],{fl:(rnd()*4)|0},rm); if(k==='boom'&&!rm) add(FX,{k:'crack',x:e[1],y:e[2],r:e[3],T:.5,c:'rgba(255,138,92,.6)',j:[0,1,2,3,4].map(i=>[Math.cos(i*1.26+rnd()),Math.sin(i*1.26+rnd())])}); }
    else if(k==='tfx'){ add(FX,{k:'ring',x:e[2],y:e[3],r:e[4]||.6,T:.22,c:'#ff7d8c',fill:1}); if(e[1]==='circ'&&e[4]>=2&&!rm) add(FX,{k:'crack',x:e[2],y:e[3],r:e[4],T:.4,c:'#ff7d8c',j:[0,1,2,3,4].map(i=>[Math.cos(i*1.26+e[2]),Math.sin(i*1.26+e[2])])}); }   /* 큰 내려찍기는 바닥이 갈라진다 */
    else if(k==='arc') add(FX,{k:'arc',x:e[1],y:e[2],x2:e[3],y2:e[4],T:.18,j:jag(4)});
    else if(k==='bolt'){ add(FX,{k:'arc',x:e[1]+(rnd()-.5),y:e[2]-9,x2:e[1],y2:e[2],T:.25,j:jag(6)}); efx(FX,'boltHit',e[1],e[2],{fl:(rnd()*4)|0},rm); }
    else if(k==='atk'){ if(PX.on&&UI.nkAtk) atkCast(G,FX,rm); }
    else if(k==='skill'){ const p=G.p,t=G.w.sk[4]; if(PX.on&&UI.nkAtk) atkSkill(G,FX,t,rm); else if(t==='spin'||t==='reap') add(FX,{k:'ring',x:p.x,y:p.y,r:t==='reap'?2.9:2.3,T:.3,c:t==='reap'?'#c79bff':'#c8f6ff',fill:1}); else if(t==='quake'&&!rm) add(FX,{k:'crack',x:p.x,y:p.y,r:3.2,T:.6,c:'rgba(255,220,160,.8)',j:[0,1,2,3,4,5,6].map(i=>[Math.cos(i*.9+rnd()*.4),Math.sin(i*.9+rnd()*.4)])}); else add(FX,{k:'ring',x:p.x,y:p.y,r:1.2,T:.25,c:'#c8f6ff'}); }
    else if(k==='sfx') SX(FX,e[1],e[2],e[3],e[4],e[5],rm);
    else if(k==='dash') burst(FX,e[1],e[2],'#7fe9ff',6,3,rm);
    else if(k==='heal'){ /* 물약: 발밑에서 거품이 오르고 십자가 떠오른다 */ efx(FX,'potion',e[1],e[2]+.35,null,rm); if(!rm) for(let i=0;i<4;i++) efx(FX,'plus',e[1]+(rnd()-.5)*1.2,e[2]-.2,{vy:-1.4-rnd()*.6,T:.55+rnd()*.25}); add(FX,{k:'num',x:e[1],y:e[2]-.5,T:.8,s:'회복',c:'#9be36a',big:1}); }
    else if(k==='revive'){ if(ST){ ST.hurtT=ST.hurt0=2; } efx(FX,'lvup',e[1],e[2]+.35,{T:.8},rm); efx(FX,'shield',e[1],e[2],{c:'#e3c377',T:.6},rm); }
    else if(k==='dead'){ efx(FX,'puffL',e[1],e[2],{c:'#7fe9ff',T:.6},rm); burst(FX,e[1],e[2],'#7fe9ff',10,6,rm); }
    else if(k==='dodge') add(FX,{k:'num',x:e[1],y:e[2]-.4,T:.6,s:'회피',c:'#7ff0d0'}); else if(k==='exec'){ add(FX,{k:'num',x:e[1],y:e[2]-.4,T:.6,s:'처형',c:'#c79bff',big:1}); efx(FX,'exec',e[1],e[2],null,rm); }
    else if(k==='lvup'){ add(FX,{k:'banner',T:1.4,s:'레벨 업',s2:'Lv.'+e[3]+' · 전투가 끝나면 권능을 고른다',c:'#e3c377'}); efx(FX,'lvup',e[1],e[2]+.35,{T:.75},rm); }
    else if(k==='call'){ efx(FX,'portal',e[1],e[2]+.3,{c:'#ff8fb5'},rm); for(const q of MQ) add(FX,{k:'teth',x:e[1],y:e[2],x2:q[0],y2:q[1],T:.3}); MQ=[]; }
    else if(k==='bosspat') bossFx(FX,e,rm);   /* 패턴 이름은 보스 체력 줄 밑(화면 글)에 뜬다 */
    else if(k==='wave'&&e[1]>1) add(FX,{k:'banner',T:1.3,s:'웨이브 '+e[1]+' / '+e[2],c:'#7fe9ff',wv:1});
    /* 방을 비웠을 때 몸에서 동전이 튀던 연출은 없앴다(v.0.0.24) */ };
  /* 손으로 찍은 장면 하나 넣기: 시간은 장 수 / 초당 장 수 · 큰 것(40×40칸 넘게)은 한 번에 여섯까지 · 움직임 줄이기면 가운데 장 하나에 멈추고 움직이지 않는다 */
  const efx=(FX,key,x,y,o,rm)=>{ const A0=efA(key); if(!A0) return null; const f=Object.assign({k:'ef',key,x,y,T:A0.fr.length/A0.fps},o||{}); if(A0.w*A0.h>=1600) f.big=1; if(rm){ f.hold=Math.floor(A0.fr.length*.4); f.vx=f.vy=f.g=0; } return add(FX,f); };
  /* 적이 쓰러짐: 몸 빛깔 조각이 부서져 떨어지고 연기(크기마다 셋) · 보스는 큰 폭발도. 크기는 지난 장면에 그린 적에서 찾는다 */
  const deathFx=(FX,e,rm)=>{ let m=null,bd=1.2; if(ST&&ST.mz) for(const q of ST.mz){ const d=Math.abs(q.x-e[1])+Math.abs(q.y-e[2]); if(q.hp<=0&&d<bd){ bd=d; m=q; } } const r=m?m.r*(m.el?1.35:1):.4,key=m&&m.boss||r>.5?'puffL':r>.33?'puffM':'puffS';
    efx(FX,key,e[1],e[2],{c:e[3],fl:(rnd()*2)|0},rm); if(m&&m.boss) efx(FX,'boomL',e[1],e[2],null,rm); };
  /* 보스 패턴 장식(패턴 이름은 체력 줄 밑 화면 글): 소환 = 바닥의 문 · 도약 = 흙먼지 · 장벽 = 솟는 돌 · 그 밖 = 포효 가시 */
  const bossFx=(FX,e,rm)=>{ const n=String(e[3]||'').split(':')[0],ec=ST?ST.V.ed:'#ff9a6a',x=e[1],y=e[2];
    if(n==='summon') efx(FX,'portal',x,y+.9,{c:ec,T:.7},rm); else if(n==='leap') efx(FX,'leap',x,y+.6,null,rm); else if(n==='wall'){ for(let i=-1;i<=1;i++) efx(FX,'wall',x+i*.9,y+.7+Math.abs(i)*.2,{T:.5+Math.abs(i)*.08},rm); } else efx(FX,'roar',x,y,{c:ec},rm); };
  /* 세트 고유 효과 · 무기 고유 동작의 전용 이펙트(v.0.0.19). 셈이 ['sfx', 이름, x, y, a, b]를 보낸다 */
  const SX=(FX,k,x,y,a,b,rm)=>{ const T=(s,c,yy)=>{ if(SEEN[s]) return; SEEN[s]=1; add(FX,{k:'num',x,y:(yy==null?y:yy)-.6,T:.7,s,c}); };
    /* 손으로 찍은 장면(UI.nkEf) 하나씩: 같은 이름의 장면을 그 자리에 · 방향 있는 것(칼날 · 숨결 · 바람 · 돌진)은 a 쪽으로. 효과 이름 글은 한 전투에 처음 한 번만 */
    const F=(key,o)=>efx(FX,key,x,y,o,rm);
    switch(k){
      case 'ash': F('ash',{fl:(rnd()*4)|0}); break;
      case 'freeze': F('freeze',{y:y+.35}); T('빙결','#8fd8ff'); break;
      case 'storm': F('storm',{fl:(rnd()*4)|0}); break;
      case 'venom': F('venom',{fl:(rnd()*4)|0}); T('독 폭발','#9be36a'); break;
      case 'blade': F('blade',{fl:efDir('blade',a)}); break;
      case 'guard': F('guard'); T('방벽','#8fb4ff'); break;
      case 'life': F('life',{x:x+(rnd()-.5)*.5,y:y-.3}); break;
      case 'after': F('after'); break;
      case 'after2': F('after2',{fl:(rnd()*2)|0}); break;
      case 'coin': F('coinb'); break;
      case 'abyss': F('abyss'); if(!SEEN.abyss){ SEEN.abyss=1; add(FX,{k:'num',x,y:y-.9,T:1,s:'심연의 입',c:'#c79bff',big:1}); } break;
      case 'starfall': F('starfall',{y:y+.3}); break;
      case 'breath': F('breath',{fl:efDir('breath',a)}); T('용의 숨결','#ff8a5c'); break;
      case 'hunt': F('hunt'); T('추적','#ffb36b'); break;
      case 'fury': F('fury',{y:y+.4}); T('격노','#ff5a6e'); break;
      case 'blood': F('blood',{fl:(rnd()*2)|0}); break;
      case 'earth': F('earth'); T('바위 갑옷','#d8b98a'); break;
      case 'wind': F('wind',{fl:efDir('wind',a)}); break;
      case 'arcane': F('arcane'); T('쿨타임 -2초','#c79bff'); break;
      case 'shadow': add(FX,{k:'arc',x,y,x2:a,y2:b,T:.2,j:jag(3),c:'#6a5a9a'}); efx(FX,'shadow',a,b,{fl:(rnd()*2)|0},rm); if(!SEEN.shadow){ SEEN.shadow=1; add(FX,{k:'num',x:a,y:b-.6,T:.7,s:'그림자 반격',c:'#b6a6ee'}); } break;
      case 'holy': F('holy',{y:y+.45}); break;
      case 'curse': F('curse',{fl:(rnd()*2)|0}); break;
      case 'soul': F('soul',{y:y+.4}); break;
      case 'block': F('block'); T('막기','#8fb4ff'); break;
      case 'counter': F('counter'); T('반격','#ff7d8c'); break;
      case 'ignite': F('ignite',{fl:(rnd()*2)|0}); break;
      case 'haste': F('haste',{y:y+.4}); T('가속','#ffe46b'); break;
      case 'shield': F('shield'); break;
      case 'recharge': F('recharge'); T('대시 충전','#7fe9ff'); break; case 'skr': F('skr'); T('스킬 쿨타임 절반','#c79bff'); break;
      case 'soulshot': F('soulshot',{y:y+.3}); break;
      case 'third': F('third'); break;
      case 'dashatk': F('dashatk',{fl:efDir('dashatk',a)}); T('돌진 일격','#7fe9ff'); break;
      case 'twin': F('twin',{fl:(rnd()*4)|0}); break;
      case 'knock': F('knock',{fl:(rnd()*2)|0}); break;
      case 'spin': F('spin',{c:WC?(PSAFE[WC]||WC):undefined,fl:(rnd()*2)|0}); break;
      case 'quake': F('quake',{fl:(rnd()*2)|0}); break;
      case 'heal5': if(!rm) for(let i=0;i<2;i++) F('plus',{x:x+(rnd()-.5)*1,vy:-1.5,T:.6}); else F('plus'); break;
      case 'mend': F('mend'); if(MQ.length<8) MQ.push([x,y]); break;
      case 'trail': F('trail',{y:y+.1,fl:(rnd()*2)|0}); break; } };
  const wcOf=R=>{ try{ const e={}; for(const nd of NK.fgPath(R.wp,R.fg)) for(const k in nd.e) e[k]=1; return e.burn||e.burnx||e.aura||e.f_ignite?'#ff8a5c':e.chill||e.slowd||e.f_frost?'#8fd8ff':e.chain||e.bolt||e.f_bolt5?'#ffe46b':e.poison||e.poisonx||e.f_venom?'#9be36a':e.ls||e.bleed?'#ff6a7c':e.soul||e.f_soul?'#7ff0d0':null; }catch(_){ return null; } };
  /* 보스 패턴 이름(v.0.0.20): 패턴을 쓸 때 머리 위에 뜬다 */
  const PATN={charge3:'돌진',radial:'탄막',radial2:'연속 탄막',aim:'조준 사격',rain:'낙하',spokes:'방사선',summon:'소환',leap:'도약 강타',spiral:'나선 탄막',wall:'장벽',chase:'추격 폭발',fan:'부채 사격',cage:'포위'};
  const start=(G,R,FX)=>{ ST=null; SEEN={}; MQ=[]; WC=wcOf(R); if(G.mut&&NK.sim.MUT[G.mut]) add(FX,{k:'banner',T:3,s:'변형 · '+NK.sim.MUT[G.mut][0],s2:NK.sim.MUT[G.mut][1],c:'#ff8fb5'}); if(G.k==='boss'){ const z=NK.chapOf(R.floor)-1; add(FX,{k:'banner',T:2.2,s:NK.ZONE[z][2],s2:'제'+(z+1)+'구역 · '+NK.ZONE[z][0],c:ZV[z].ed}); } else if(G.k==='elite') add(FX,{k:'banner',T:1.4,s:'엘리트',c:'#e3c377'}); };
  /* ── 아이콘 ── 유물은 이름에서 고른 그림, 석판은 건드리는 칸의 모양 */
  const S0='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  const MO={blade:'<path d="M5 19l2.5-2.5M7 14l3 3M9.5 14.5L19 5l.5 3.5-9 9z"/>',ring:'<circle cx="12" cy="14" r="6"/><path d="M9.5 6.5L12 4l2.5 2.5L12 9z"/>',amulet:'<path d="M6 4c0 6 3 8 6 9 3-1 6-3 6-9"/><path d="M12 13l3 3.5-3 3.5-3-3.5z"/>',
    feather:'<path d="M5 19c1-8 6-13 14-14-1 8-6 13-14 14z"/><path d="M5 19L14 10"/>',flask:'<path d="M10 4h4M10.5 4v5L6 18a1.5 1.5 0 0 0 1.4 2h9.2A1.5 1.5 0 0 0 18 18l-4.500-9V4"/><path d="M8 15h8"/>',eye:'<path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z"/><circle cx="12" cy="12" r="2.500"/>',
    heart:'<path d="M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z"/>',gem:'<path d="M7 4h10l4 5-9 11L3 9z"/><path d="M3 9h18M9.500 4L12 9l2.500-5"/>',book:'<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M9 9h6M9 13h4"/>',
    shield:'<path d="M12 3l8 3v6c0 4.500-3.500 7.500-8 9-4.500-1.500-8-4.500-8-9V6z"/><path d="M12 8v7"/>',helm:'<path d="M5 13a7 7 0 0 1 14 0v5h-4v-4h-2v4H5z"/><path d="M12 6V3"/>',spike:'<path d="M12 3l2.500 14H9.500z"/><path d="M8 20h8"/>',
    bell:'<path d="M6 16a6 6 0 0 1 12 0v1H6z"/><path d="M12 7V4M10.500 20h3"/>',crown:'<path d="M4 18h16M4 18L3 8l5 4 4-7 4 7 5-4-1 10"/>',fang:'<path d="M7 5c0 6 2 11 5 15 3-4 5-9 5-15z"/>',dust:'<path d="M6 8l1 2 2 1-2 1-1 2-1-2-2-1 2-1zM16 5l.800 1.700 1.700.800-1.700.800L16 10l-.800-1.700-1.700-.800 1.700-.800zM14 14l1.200 2.300 2.300 1.200-2.300 1.200L14 21l-1.200-2.300-2.300-1.200 2.300-1.200z"/>',
    flame:'<path d="M12 21c-4 0-6.500-2.700-6.500-6 0-4 3.500-5.500 4.500-11 4 2.500 8.500 6 8.500 11 0 3.300-2.500 6-6.500 6z"/><path d="M12 21c-1.500 0-2.500-1-2.500-2.500 0-1.700 1.500-2.500 2.500-4.500 1 2 2.500 2.800 2.500 4.500 0 1.500-1 2.500-2.500 2.500z"/>',star:'<path d="M12 3l2.600 5.600 6.100.700-4.500 4.200 1.200 6L12 16.500 6.600 19.500l1.200-6L3.300 9.300l6.100-.700z"/>',
    knot:'<path d="M5 12c0-5 5-5 7 0s7 5 7 0-5-5-7 0-7 5-7 0z"/>',coin:'<circle cx="12" cy="12" r="8"/><path d="M9.500 9.500h5M9.500 14.500h5M12 7.500v9"/>',glove:'<path d="M7 20v-9l-2-2 1.500-1.500L9 10V5h2v5h1V4h2v6h1V6h2v9l-2 5z"/>',boot:'<path d="M8 4h5v9l6 3v4H6V11z"/><path d="M6 17h13"/>',
    drop:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',bone:'<path d="M6 6a2 2 0 1 1 3 2l7 7a2 2 0 1 1 2 3 2 2 0 1 1-3-2L8 9a2 2 0 1 1-2-3z"/>',horn:'<path d="M5 20c0-9 5-15 14-16-3 4-2 8-6 12-2 2-5 3-8 4z"/>',wing:'<path d="M4 6c8 0 14 3 16 10-3-1-5-1-7 1-1-3-3-4-5-4 1-2 0-5-4-7z"/>',
    leaf:'<path d="M5 19C5 10 10 5 19 5c0 9-5 14-14 14z"/><path d="M5 19l9-9"/>',skull:'<path d="M5 11a7 7 0 0 1 14 0c0 2.500-1 4-2.500 5v3h-9v-3C6 15 5 13.500 5 11z"/><circle cx="9.500" cy="11" r="1.500"/><circle cx="14.500" cy="11" r="1.500"/>',key:'<circle cx="8" cy="8" r="4"/><path d="M11 11l9 9M16 16l2-2M18.500 18.500l1.500-1.500"/>',
    mask:'<path d="M4 6c5-2 11-2 16 0 0 8-3 13-8 14-5-1-8-6-8-14z"/><path d="M7.500 10.500h3M13.500 10.500h3"/>',chain:'<rect x="4" y="9" width="8" height="6" rx="3"/><rect x="12" y="9" width="8" height="6" rx="3"/>',glass:'<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',orb:'<circle cx="12" cy="11" r="7"/><path d="M8 20h8M9 9a3.500 3.500 0 0 1 3-2"/>',
    bolt:'<path d="M13 3L5 14h6l-1 7 9-12h-6z"/>',snow:'<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 7l2.500-2.500M9.500 19.500L12 17l2.500 2.500"/>',claw:'<path d="M6 20c-1-7 0-12 3-16 0 5 1 8 3 11M11 20c-.500-6 .500-10 3-14 0 5 1 8 3 11M16 20c0-4 1-7 3-9"/>',scale:'<path d="M12 4l7 4v8l-7 4-7-4V8z"/><path d="M12 4v16M5 8l7 4 7-4"/>'};
  const KW=[[/검|칼날|도끼|날$|창날|칼/,'blade'],[/반지|가락지|고리/,'ring'],[/목걸이|부적|펜던트|훈장|인장/,'amulet'],[/깃털|깃/,'feather'],[/병|비약|물약|에스툼|잔|향로|술/,'flask'],[/눈|안광|망원경/,'eye'],[/심장|고동|피/,'heart'],[/책|서$|금서|두루마리|문서|일지|악보/,'book'],[/방패|갑옷|흉갑|갑/,'shield'],[/투구|관$|두건/,'helm'],[/못|바늘|송곳|가시|침|화살|촉/,'spike'],[/방울|종$/,'bell'],[/왕관|관冠/,'crown'],[/송곳니|이빨|엄니/,'fang'],[/가루|재$|포자|먼지|모래/,'dust'],[/불씨|불꽃|숯|횃불|화염|등불|초$|촛/,'flame'],[/별|성좌|유성|운석/,'star'],[/매듭|끈|실$|띠|리본/,'knot'],[/동전|금화|주화|골드|주머니|지갑|저울/,'coin'],[/장갑|주먹|손$|손톱|손가락/,'glove'],[/장화|신발|걸음|발$|박차|발굽/,'boot'],[/방울$|이슬|눈물|물방울|독$/,'drop'],[/뼈|갈비/,'bone'],[/뿔/,'horn'],[/날개/,'wing'],[/잎|뿌리|가지|씨앗|꽃|버섯|이끼/,'leaf'],[/해골|두개골|머리/,'skull'],[/열쇠|자물쇠/,'key'],[/가면|탈$/,'mask'],[/사슬|족쇄|쇠고랑/,'chain'],[/모래시계|시계/,'glass'],[/구슬|수정|보주|진주|구$/,'orb'],[/벼락|번개|뇌/,'bolt'],[/얼음|고드름|서리|만년빙|눈송이|성에/,'snow'],[/발톱|톱$/,'claw'],[/비늘|역린|껍질/,'scale'],[/조각|파편|돌$|석$|원석|보석|결정/,'gem']];
  const FD={fire:'flame',frost:'snow',bolt:'bolt',venom:'drop',blade:'blade',guard:'shield',life:'heart',swift:'feather',greed:'coin',abyss:'eye',star:'star',dragon:'scale',hunt:'feather',fury:'flame',blood:'drop',earth:'shield',wind:'feather',arcane:'star',shadow:'eye',holy:'star',curse:'eye',soul:'heart'};
  const memo={};
  const motif=a=>{ if(memo[a.id]) return memo[a.id]; const hit=KW.find(x=>x[0].test(a.n)); return memo[a.id]=(hit&&hit[1])||FD[a.f]||'gem'; };
  /* 석판 아이콘: 16×16 도트 석판. 돌빛은 등급마다(회색 · 파랑 · 보라 · 금) [밝은 면, 바탕, 그늘, 홈 바닥, 빈 칸]이고 빛은 왼쪽 위에서 든다.
     3×3 무늬는 3점 칸, 5×5 무늬는 2점 칸(틈 1점)으로 새긴다. 가운데 = 보석 · 오르는 칸 = 금빛 세 단 · 내리는 칸 = 잿빛 붉은 X · 빈 칸 = 홈. 둥근 모서리 · 번짐은 쓰지 않는다 */
  const SLB={o:'#120a1c',st:[0,['#b8bccc','#878ca2','#5c6074','#2a2a38','#72768b'],['#a8bcf4','#6c86cc','#465896','#1e2448','#596fb1'],['#ccaaf4','#9672d0','#62449a','#261a42','#7c5bb5'],['#d8b066','#8c6428','#5c4018','#24180a','#745220']],gem:['#ffffff','#7fe0ff','#2c80c4'],p:[0,'#c8963c','#ffcc48','#fff6c8'],mn:'#d0584a'},SLM={};
  const icon=it=>{ if(!it) return ''; if(it.t==='a'){ const a=NK.A[it.id]; return a?S0+MO[motif(a)]+'</svg>':''; }
    const t=NK.T[it.id]; if(!t) return ''; const q=(it.r|0)&3,mk=it.id+':'+q; if(SLM[mk]) return SLM[mk];
    const C=NK.rotC(t.c,q),row=q%2?t.col:t.row,col=(q%2?t.row:t.col)||t.top,far=C.some(c=>Math.abs(c[0])>1||Math.abs(c[1])>1)||row||col,n=far?5:3,h=(n-1)/2;
    const M=new Map(); if(row) for(let x=0;x<n;x++) if(x!==h) M.set(x+','+h,1); if(col) for(let y=0;y<n;y++) if(y!==h) M.set(h+','+y,1); for(const c of C){ const x=h+c[0],y=h+c[1]; if(x>=0&&y>=0&&x<n&&y<n) M.set(x+','+y,c[2]); }
    const S=SLB.st[t.r]||SLB.st[1],z=n===3?3:2,off=n===3?[3,7,11]:[1,4,7,10,13];
    const G=[...Array(16)].map((_,y)=>[...Array(16)].map((_,x)=>x===0||y===0||x===15||y===15?SLB.o:n===3&&(x===14||y===14)?S[2]:x===1||y===1?S[0]:n===3?S[3]:S[1]));
    G[0][0]=G[0][15]=G[15][0]=G[15][15]='';
    for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const v=M.get(i+','+j)||0,me=i===h&&j===h;
      for(let b=0;b<z;b++) for(let a=0;a<z;a++) G[off[j]+b][off[i]+a]=me?SLB.gem[a+b===0?0:a+b>=z?2:1]:v>0?SLB.p[Math.min(3,v)]:v<0&&(z===2||a===b||a+b===2)?SLB.mn:n===3?S[2]:S[4]; }
    const P={}; for(let y=0;y<16;y++) for(let x=0;x<16;){ const c=G[y][x]; let w=1; while(x+w<16&&G[y][x+w]===c) w++; if(c) P[c]=(P[c]||'')+'M'+x+' '+y+'h'+w+'v1h-'+w+'z'; x+=w; }
    return SLM[mk]='<svg class="nk-rel" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">'+Object.keys(P).map(c=>'<path fill="'+c+'" d="'+P[c]+'"/>').join('')+'</svg>'; };
  UI.nkfx={draw,ev,start,icon,motif,ZV,px:PX,patName:s=>PATN[String(s).split(':')[0]]||''};
})();
