/* 떨어지는 나락의 그림(UI.nkfx): 싸움 캔버스 그리기 · 이펙트 · 유물과 석판 아이콘.
   셈은 하지 않는다(G를 읽기만 한다). 난수는 UI.rand만 쓴다. 움직임 줄이기(rm)에서는 입자와 흔들림을 끈다.
   draw(env)   env = {c, cv, G, R, FX, U, OX, OY, shake, rm, stick, dt}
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
  const ambient=(E)=>{ if(E.rm) return; const c=E.c,G=E.G,U=E.U,V=ST.V,k=V.amb; for(const a of ST.amb){ a.p+=E.dt*a.s;
      if(k==='ember'||k==='dust'){ a.y-=E.dt*a.s*(k==='ember'?.9:.25); a.x+=Math.sin(a.p)*E.dt*.3; } else if(k==='bubble'){ a.y-=E.dt*a.s*.6; a.x+=Math.sin(a.p*2)*E.dt*.2; } else if(k==='spore'){ a.y+=Math.sin(a.p)*E.dt*.2; a.x+=E.dt*a.s*.2; } else { a.x+=Math.cos(a.p)*E.dt*.25; a.y+=Math.sin(a.p*.7)*E.dt*.25; }
      if(a.y<0) a.y+=G.H; if(a.y>G.H) a.y-=G.H; if(a.x<0) a.x+=G.W; if(a.x>G.W) a.x-=G.W;
      const x=E.OX+a.x*U,y=E.OY+a.y*U,al=.18+.22*(.5+.5*Math.sin(a.p*1.7)); c.fillStyle='rgba('+V.ac+','+al+')';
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
  const drawMob=(E,m)=>{ const c=E.c,G=E.G,U=E.U,x=E.OX+m.x*U,y=E.OY+m.y*U,r=m.r*U*(PX.on?PX.k:1),t=G.t;
    if(m.st==='in'){ const q=1-Math.max(0,Math.min(1,(m.tt||0)/.6)); c.strokeStyle=m.c; c.globalAlpha=.75; c.lineWidth=2; c.beginPath(); c.arc(x,y,r*(1.4-.4*q),0,TAU); c.stroke(); c.setLineDash([4,5]); c.beginPath(); c.arc(x,y,r*.8,t*3,t*3+TAU); c.stroke(); c.setLineDash([]); c.globalAlpha=1; return; }
    const dx=G.p.x>=m.x?1:-1,bob=m.t==='turret'||m.boss?0:Math.sin(t*7+m.id*1.3)*r*.06;
    c.fillStyle='rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x,y+r*.95,r*.9,r*.28,0,0,TAU); c.fill();
    if(m.boss){ const pu=.5+.5*Math.sin(t*3); c.fillStyle='rgba('+ST.V.ac+','+(.10+.08*pu)+')'; c.beginPath(); c.arc(x,y,r*(1.6+.1*pu),0,TAU); c.fill(); }
    if(m.el&&!m.boss){ c.strokeStyle='rgba(227,195,119,.85)'; c.lineWidth=2; c.beginPath(); c.arc(x,y,r*1.25,t*2,t*2+4.6); c.stroke(); }
    const col=m.flash>0?(PX.on?lit(m.c):'#ffffff'):m.c; if(PX.on) pxMob(c,x,y+bob,r,m,t,dx,col,U/PX.u); else (m.boss?BOSSD[m.bi]||BOSSD[0]:MOBD[m.t]||MOBD.ghoul)(c,x,y+bob,r,m,t,dx,col);
    if(m.slow>0){ c.strokeStyle='rgba(143,216,255,.9)'; c.lineWidth=2; c.beginPath(); for(let i=0;i<6;i++){ const a=i/6*TAU; c.moveTo(x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9); c.lineTo(x+Math.cos(a)*r*1.2,y+Math.sin(a)*r*1.2); } c.stroke(); }
    if(m.burn>0&&!E.rm){ c.fillStyle='rgba(255,138,92,.85)'; for(let i=0;i<3;i++){ const px=x+Math.sin(t*9+i*2+m.id)*r*.6,py=y-r*(.6+((t*2+i*.33)%1)*.8); c.beginPath(); c.arc(px,py,r*.12,0,TAU); c.fill(); } }
    if(m.pois>0){ c.fillStyle='rgba(155,227,106,.9)'; for(let i=0;i<Math.min(5,m.pois);i++){ c.beginPath(); c.arc(x-r+i*r*.5,y+r*1.3,r*.1,0,TAU); c.fill(); } }
    if(!m.boss&&m.hp<m.max){ c.fillStyle='rgba(6,9,23,.8)'; c.fillRect(x-r,y-r*1.5-6,r*2,4); c.fillStyle=m.pois>0?'#9be36a':m.burn>0?'#ff8a5c':'#ff7d8c'; c.fillRect(x-r,y-r*1.5-6,r*2*Math.max(0,m.hp/m.max),4); }
    if(m.el&&!m.boss&&m.af){ c.font='700 '+Math.round(U*.26)+'px "Galmuri11",sans-serif'; c.textAlign='center'; c.fillStyle='#e3c377'; c.fillText(AFN[m.af]||'',x,y-r*1.5-10); } };
  const AFN={swift:'신속',tough:'강인',regen:'재생',volatile:'폭발'};
  /* ── 나 ── */
  const WPD={sword:(c,r)=>{ c.strokeStyle='#e8ecff'; c.lineWidth=r*.22; ln(c,r*.5,0,r*2.0,0); c.strokeStyle='#e3c377'; c.lineWidth=r*.2; ln(c,r*.55,-r*.35,r*.55,r*.35); },
    dagger:(c,r)=>{ c.strokeStyle='#e8ecff'; c.lineWidth=r*.18; ln(c,r*.5,-r*.4,r*1.4,-r*.55); ln(c,r*.5,r*.4,r*1.4,r*.55); },
    spear:(c,r)=>{ c.strokeStyle='#c9b39a'; c.lineWidth=r*.14; ln(c,-r*.6,0,r*2.3,0); c.fillStyle='#e8ecff'; c.beginPath(); c.moveTo(r*2.9,0); c.lineTo(r*2.2,-r*.25); c.lineTo(r*2.2,r*.25); c.closePath(); c.fill(); },
    staff:(c,r,t)=>{ c.strokeStyle='#8a6a3a'; c.lineWidth=r*.16; ln(c,r*.2,0,r*1.7,0); c.fillStyle='rgba(199,155,255,.35)'; c.beginPath(); c.arc(r*1.9,0,r*(.5+.08*Math.sin(t*6)),0,TAU); c.fill(); c.fillStyle='#c79bff'; c.beginPath(); c.arc(r*1.9,0,r*.28,0,TAU); c.fill(); },
    bow:(c,r)=>{ c.strokeStyle='#c9b39a'; c.lineWidth=r*.16; c.beginPath(); c.arc(r*.6,0,r*1.0,-1.1,1.1); c.stroke(); c.strokeStyle='rgba(232,236,255,.8)'; c.lineWidth=1.5; ln(c,r*.6+Math.cos(1.1)*r,-Math.sin(1.1)*r,r*.6+Math.cos(1.1)*r,Math.sin(1.1)*r); },
    hammer:(c,r)=>{ c.strokeStyle='#8a6a3a'; c.lineWidth=r*.18; ln(c,r*.3,0,r*1.7,0); c.fillStyle='#b7c0e8'; rr(c,r*1.5,-r*.55,r*.7,r*1.1,r*.12); c.fill(); },
    scythe:(c,r)=>{ c.strokeStyle='#8a6a3a'; c.lineWidth=r*.14; ln(c,-r*.3,0,r*2.0,0); c.strokeStyle='#e8ecff'; c.lineWidth=r*.2; c.beginPath(); c.arc(r*1.5,r*.75,r*.9,-1.6,-.1); c.stroke(); },
    fist:(c,r)=>{ c.fillStyle='#ffd9a8'; c.beginPath(); c.arc(r*1.05,-r*.45,r*.3,0,TAU); c.arc(r*1.05,r*.45,r*.3,0,TAU); c.fill(); }};
  function ln(c,a,b,d,e){ c.beginPath(); c.moveTo(a,b); c.lineTo(d,e); c.stroke(); }
  const drawMe=E=>{ const c=E.c,G=E.G,U=E.U,p=G.p,x=E.OX+p.x*U,y=E.OY+p.y*U,r=p.r*U*(PX.on?PX.k:1),t=G.t;
    if(p.dt>0&&!E.rm){ ST.trail.push({x:p.x,y:p.y,t:.25}); } for(const a of ST.trail){ a.t-=E.dt; if(a.t>0){ c.fillStyle='rgba(127,233,255,'+(a.t*1.4)+')'; c.beginPath(); c.arc(E.OX+a.x*U,E.OY+a.y*U,r*.95,0,TAU); c.fill(); } } ST.trail=ST.trail.filter(a=>a.t>0).slice(-14);
    if(p.swing>0&&PX.on){ const R0=(p.sr||1.5)*U,w=(p.sw||1.9),q=Math.min(1,p.swing/.16),a1=p.sa+w/2,a0=a1-w*(.3+.7*q),cr=(ro,ri,b0,b1,col)=>{ c.fillStyle=col; c.beginPath(); c.arc(x,y,ro,b0,b1); c.arc(x,y,ri,b1,b0,true); c.closePath(); c.fill(); };
      cr(R0*.9,R0*(.9-.16*q),a0+w*.06,a1,SLC[G.wp]||'#7fe9ff'); cr(R0,R0*.9,a0,a1,'#ffffff'); }
    else if(p.swing>0){ const R0=(p.sr||1.5)*U,w=(p.sw||1.9),q=Math.min(1,p.swing/.16); const g=c.createRadialGradient(x,y,R0*.35,x,y,R0); g.addColorStop(0,'rgba(232,236,255,0)'); g.addColorStop(.75,'rgba(232,236,255,'+(.10+.25*q)+')'); g.addColorStop(1,'rgba(127,233,255,'+(.25+.45*q)+')'); c.fillStyle=g; c.beginPath(); c.moveTo(x,y); c.arc(x,y,R0,p.sa-w/2,p.sa+w/2); c.closePath(); c.fill();
      c.strokeStyle='rgba(255,255,255,'+(.5*q)+')'; c.lineWidth=3; c.beginPath(); c.arc(x,y,R0,p.sa-w/2,p.sa+w/2); c.stroke(); }
    c.fillStyle='rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(x,y+r*.95,r*.9,r*.3,0,0,TAU); c.fill();
    c.globalAlpha=p.inv>0?(.5+.3*Math.sin(t*40)):1; const ang=Math.atan2(p.fy,p.fx);
    if(PX.on){ /* 도트 주인공: 두건 · 얼굴 · 망토 · 허리띠 · 다리. 도트 칸에 맞춰 네모로 찍는다 */ const q=U/PX.u,dx=p.fx<0?-1:1,X0=Math.round(x/q)*q,Y0=Math.round((y+r)/q)*q,mv=ST.mx!==undefined&&(Math.abs(p.x-ST.mx)+Math.abs(p.y-ST.my)>.002),stp=mv?(Math.floor(t*9)&1):-1; ST.mx=p.x; ST.my=p.y;
      const B=(ax,ay,w,h,col)=>{ c.fillStyle=col; c.fillRect(X0+(dx>0?ax:-ax-w)*q,Y0+ay*q,w*q,h*q); },gc=GC[E.R&&E.R.garb]||GC.wander;
      B(-3,-3,2,stp===0?2:3,'#16324a'); B(1,-3,2,stp===1?2:3,'#16324a');
      B(-5,-9,10,6,gc[0]); B(-6,-8,1,4+(stp===0?1:0),gc[0]); B(-5,-9,10,1,gc[1]); B(-5,-5,10,1,'#e3c377'); B(-1,-5,2,1,'#fff6d6'); B(2,-8,2,3,'#f0d2b0');
      B(-4,-15,8,6,gc[2]); B(-5,-14,1,3,gc[2]); B(-4,-15,8,1,gc[3]); B(-1,-13,5,4,'#f0d2b0'); B(0,-12,1,2,'#16324a'); B(3,-12,1,2,'#16324a'); B(-4,-10,3,1,gc[1]); }
    else { const g=c.createRadialGradient(x-r*.3,y-r*.3,r*.1,x,y,r); g.addColorStop(0,'#c8f6ff'); g.addColorStop(1,'#3fb6d8'); c.fillStyle=g; c.beginPath(); c.arc(x,y,r,0,TAU); c.fill(); c.strokeStyle='#fff'; c.lineWidth=2; c.stroke();
    c.fillStyle='#16324a'; c.beginPath(); c.arc(x+p.fx*r*.25,y+p.fy*r*.25-r*.05,r*.5,0,TAU); c.fill(); c.fillStyle='#c8f6ff'; c.beginPath(); c.arc(x+p.fx*r*.42-r*.14,y+p.fy*r*.42-r*.05,r*.1,0,TAU); c.arc(x+p.fx*r*.42+r*.14,y+p.fy*r*.42-r*.05,r*.1,0,TAU); c.fill(); }
    c.save(); c.translate(x,y); c.rotate(p.swing>0?p.sa+(1-p.swing/.16)*.9-.45:ang); (WPD[G.wp]||WPD.sword)(c,r,t); c.restore(); c.globalAlpha=1;
    if(p.sh>0){ c.strokeStyle='rgba(159,180,255,.9)'; c.lineWidth=2; c.beginPath(); c.arc(x,y,r+5+Math.sin(t*5),0,TAU); c.stroke(); c.fillStyle='rgba(159,180,255,.10)'; c.fill(); } };
  const drawTele=E=>{ const c=E.c,G=E.G,U=E.U,X=x=>E.OX+x*U,Y=y=>E.OY+y*U;
    for(const t of G.tele){ const q=Math.min(1,t.t/t.T),mine=t.mine,pu=.5+.5*Math.sin(G.t*18); c.fillStyle=mine?'rgba(127,233,255,'+(.10+.15*q)+')':'rgba(255,90,110,'+(.12+.22*q)+')'; c.strokeStyle=mine?'rgba(127,233,255,.8)':'rgba(255,110,130,'+(.6+.35*pu*q)+')'; c.lineWidth=2;
      if(t.k==='circ'){ c.beginPath(); c.arc(X(t.x),Y(t.y),t.r*U,0,TAU); c.fill(); c.stroke(); c.beginPath(); c.arc(X(t.x),Y(t.y),t.r*U*q,0,TAU); c.fillStyle=mine?'rgba(127,233,255,.18)':'rgba(255,90,110,.28)'; c.fill();
        if(mine){ c.fillStyle='rgba(255,180,120,.9)'; const h=(1-q)*U*5; c.beginPath(); c.arc(X(t.x)+h*.4,Y(t.y)-h,U*.3,0,TAU); c.fill(); c.strokeStyle='rgba(255,180,120,.5)'; c.lineWidth=U*.2; ln(c,X(t.x)+h*.4,Y(t.y)-h,X(t.x)+h*.65,Y(t.y)-h*1.6); } }
      else if(t.k==='line'){ c.save(); c.translate(X(t.x),Y(t.y)); c.rotate(Math.atan2(t.y2-t.y,t.x2-t.x)); const L=hyp(t.x2-t.x,t.y2-t.y)*U,w=t.w*U; c.fillRect(0,-w/2,L,w); c.fillStyle='rgba(255,90,110,.3)'; c.fillRect(0,-w/2,L*q,w); c.strokeRect(0,-w/2,L,w); c.restore(); }
      else if(t.k==='aim'){ c.setLineDash([6,6]); c.beginPath(); c.moveTo(X(t.x),Y(t.y)); c.lineTo(X(t.x+Math.cos(t.ang)*t.len),Y(t.y+Math.sin(t.ang)*t.len)); c.stroke(); c.setLineDash([]); } } };
  const SLC={sword:'#7fe9ff',dagger:'#c8f6ff',spear:'#9fe8ff',staff:'#c79bff',bow:'#e3c377',hammer:'#ffb36b',scythe:'#c79bff',fist:'#ff8a5c'};
  /* 의상마다의 주인공 빛깔(r2): [옷 · 옷 밝은 줄 · 두건 · 두건 밝은 줄] */
  const GC={wander:['#2b86b8','#3fb6d8','#8fe9ff','#c8f6ff'],thug:['#7a4a2a','#a86a3a','#c0392b','#e86a5a'],root:['#3a7a3a','#5fae5a','#8a6a3a','#b08a50'],diver:['#1f5a7a','#2f8aa8','#e3c377','#fff3a8'],grave:['#3a3a4a','#5a5a6e','#9aa0b8','#c8cce0'],
    guide:['#6a4a8a','#9a6ac8','#e8dcc8','#ffffff'],star:['#2a2a6a','#4a4ab0','#ffe46b','#fff8c0'],rift:['#4a1a5a','#8a3aa8','#e58bff','#f6c8ff'],fallen:['#3a1a20','#6a2a34','#ff5a6e','#ff9aa8']};
  const SHOTC={staff:'#c79bff',bow:'#e3c377',dagger:'#e8ecff',spear:'#9fe8ff'};
  /* 세계 그리기 세 겹: 바닥 · 몸(적 · 탄 · 나) · 이펙트(md 0 모두 · 1 숫자 빼고 · 2 숫자만) */
  const wBg=(E)=>{ const c=E.c,G=E.G,U=E.U,p=G.p,X=x=>E.OX+x*U,Y=y=>E.OY+y*U;
    if(PX.on){ c.fillStyle='#06040b'; for(const m of G.mobs) if(m.hp>0&&m.st!=='in'){ const r=m.r*U*PX.k; c.beginPath(); c.ellipse(X(m.x),Y(m.y)+r*.95,r*.8,r*.26,0,0,TAU); c.fill(); } const r=p.r*U*PX.k; c.beginPath(); c.ellipse(X(p.x),Y(p.y)+r*.95,r*.8,r*.26,0,0,TAU); c.fill(); }
    if(!PX.on){ c.drawImage(floor(E),E.OX,E.OY); c.strokeStyle='rgba('+ST.V.ac+',.55)'; c.lineWidth=2; c.strokeRect(E.OX,E.OY,G.W*U,G.H*U); } ambient(E); drawTele(E);
    if(G.S.aura){ const pu=.5+.5*Math.sin(G.t*5); c.strokeStyle='rgba(255,138,92,'+(.25+.2*pu)+')'; c.lineWidth=3; c.beginPath(); c.arc(X(p.x),Y(p.y),2.2*U,0,TAU); c.stroke(); c.fillStyle='rgba(255,138,92,.05)'; c.fill(); } };
  const wSp=(E)=>{ const c=E.c,G=E.G,U=E.U,p=G.p,X=x=>E.OX+x*U,Y=y=>E.OY+y*U;
    if(G.S.orbit>=1){ const n=Math.floor(G.S.orbit); for(let i=0;i<n;i++){ const a=G.orb+i/n*TAU,bx=X(p.x+Math.cos(a)*1.5),by=Y(p.y+Math.sin(a)*1.5); c.save(); c.translate(bx,by); c.rotate(a+G.t*10); c.fillStyle='#e8ecff'; c.beginPath(); c.moveTo(0,-U*.3); c.lineTo(U*.1,0); c.lineTo(0,U*.3); c.lineTo(-U*.1,0); c.closePath(); c.fill(); c.restore(); } }
    const L=G.mobs.slice().sort((a,b)=>a.y-b.y); for(const m of L) if(m.hp>0||m.st==='in') drawMob(E,m);
    const sc=SHOTC[G.wp]||'#7fe9ff',qq=PX.on?U/PX.u:0,sq=(x,y,n,col)=>{ c.fillStyle=col; c.fillRect(Math.round(x/qq-n/2)*qq,Math.round(y/qq-n/2)*qq,n*qq,n*qq); };
    for(const s of G.shots){ const x=X(s.x),y=Y(s.y),v=hyp(s.vx,s.vy)||1; if(qq){ const n=Math.max(2,Math.round(s.r*PX.u*2)); for(let i=3;i>=1;i--) sq(x-s.vx/v*i*qq*n*.8,y-s.vy/v*i*qq*n*.8,Math.max(1,n-i),sc); sq(x,y,n+1,sc); sq(x,y,Math.max(1,n-1),'#ffffff'); continue; }
      c.strokeStyle=sc; c.globalAlpha=.45; c.lineWidth=s.r*U*1.4; ln(c,x,y,x-s.vx/v*U*.7,y-s.vy/v*U*.7); c.globalAlpha=1; c.fillStyle=sc; c.beginPath(); c.arc(x,y,s.r*U,0,TAU); c.fill(); c.fillStyle='#fff'; c.beginPath(); c.arc(x,y,s.r*U*.45,0,TAU); c.fill(); }
    for(const s of G.eshots){ const x=X(s.x),y=Y(s.y); if(qq){ const n=Math.max(3,Math.round(s.r*PX.u*2)),pu=Math.floor(G.t*10)&1; sq(x,y,n+2,'#8a1f3a'); c.fillStyle='#ff5a6e'; c.fillRect(Math.round(x/qq-n/2)*qq,Math.round(y/qq-n/2-1)*qq,n*qq,(n+2)*qq); c.fillRect(Math.round(x/qq-n/2-1)*qq,Math.round(y/qq-n/2)*qq,(n+2)*qq,n*qq); sq(x,y,Math.max(1,n-2+pu),'#ffd9de'); continue; }
      c.fillStyle='rgba(255,90,110,.25)'; c.beginPath(); c.arc(x,y,s.r*U*1.9,0,TAU); c.fill(); c.fillStyle='#ff5a6e'; c.beginPath(); c.arc(x,y,s.r*U,0,TAU); c.fill(); c.fillStyle='#ffd9de'; c.beginPath(); c.arc(x,y,s.r*U*.45,0,TAU); c.fill(); }
    drawMe(E); };
  const wFx=(E,md)=>{ const c=E.c,G=E.G,U=E.U,p=G.p,X=x=>E.OX+x*U,Y=y=>E.OY+y*U;
    for(const f of E.FX){ if(md&&(f.k==='num')!==(md===2)) continue; const q=f.t/f.T; c.globalAlpha=Math.max(0,1-q);
      if(f.k==='num'){ const sz=Math.round(U*(f.big?.56:.36)*(f.big?1+.5*Math.max(0,1-q*5):1)); c.font=(f.big?'800 ':'700 ')+sz+'px "Galmuri11",sans-serif'; c.textAlign='center'; c.lineWidth=3; c.strokeStyle='rgba(6,9,23,.9)'; c.strokeText(f.s,X(f.x+(f.ox||0)),Y(f.y-.5-q*.8)); c.fillStyle=f.c; c.fillText(f.s,X(f.x+(f.ox||0)),Y(f.y-.5-q*.8)); }
      else if(f.k==='ring'){ c.strokeStyle=f.c; c.lineWidth=4*(1-q)+1; c.beginPath(); c.arc(X(f.x),Y(f.y),f.r*U*(.5+.5*q),0,TAU); c.stroke(); if(f.fill){ c.globalAlpha=(1-q)*.3; c.fillStyle=f.c; c.fill(); } }
      else if(f.k==='sp'){ const s=(f.s||4)*(1-q*.6); c.fillStyle=f.c; c.fillRect(X(f.x+f.vx*f.t)-s/2,Y(f.y+f.vy*f.t+(f.g||0)*f.t*f.t)-s/2,s,s); }
      else if(f.k==='spk'){ c.strokeStyle=f.c; c.lineWidth=2; const a0=f.a; for(let i=0;i<3;i++){ const a=a0+(i-1)*.6,r0=U*(.15+.5*q),r1=U*(.35+.75*q); ln(c,X(f.x)+Math.cos(a)*r0,Y(f.y)+Math.sin(a)*r0,X(f.x)+Math.cos(a)*r1,Y(f.y)+Math.sin(a)*r1); } }
      else if(f.k==='arc'){ c.strokeStyle=f.c||'#ffe46b'; c.lineWidth=3; c.beginPath(); c.moveTo(X(f.x),Y(f.y)); for(const j of f.j) c.lineTo(X(f.x+(f.x2-f.x)*j[0]+j[1]),Y(f.y+(f.y2-f.y)*j[0]+j[2])); c.lineTo(X(f.x2),Y(f.y2)); c.stroke(); c.strokeStyle='#fff'; c.lineWidth=1; c.stroke(); }
      else if(f.k==='pop'){ const u0=PX.on?U/PX.u:U/16,n=Math.round(2+q*7),sz=q<.5?3:2,x0=Math.round(X(f.x)/u0)*u0,y0=Math.round(Y(f.y)/u0)*u0; c.globalAlpha=1; c.fillStyle=q<.3?'#ffffff':f.c; for(const d of [[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]) c.fillRect(x0+Math.round(d[0]*n-sz/2)*u0,y0+Math.round(d[1]*n-sz/2)*u0,sz*u0,sz*u0); if(q<.35) c.fillRect(x0-2*u0,y0-2*u0,4*u0,4*u0); }
      else if(f.k==='plus'){ c.fillStyle=f.c; const s=U*.12,x=X(f.x+f.vx),y=Y(f.y-q*1.4); c.fillRect(x-s*1.5,y-s*.5,s*3,s); c.fillRect(x-s*.5,y-s*1.5,s,s*3); }
      else if(f.k==='pillar'){ c.fillStyle=f.c; c.globalAlpha=(1-q)*.5; c.fillRect(X(f.x)-U*.5*(1-q),E.OY,U*(1-q),Y(f.y)-E.OY); }
      else if(f.k==='crack'){ c.strokeStyle=f.c; c.lineWidth=2; for(const j of f.j) ln(c,X(f.x),Y(f.y),X(f.x+j[0]*f.r*Math.min(1,q*3)),Y(f.y+j[1]*f.r*Math.min(1,q*3))); } }
    c.globalAlpha=1; };
  /* ── 도트 적(r1): 직접 찍은 그림. 글자 = 색(a 몸 · b 어두운 몸 · c 밝은 몸 · k 검정 · w 흰색 · r 빨강 · y 노랑 · g 나무 · s 쇠 · p 보라 · o 뼈 · n 어둠) ── */
  /* 맞은 적은 온통 희게 칠하지 않고 밝게만 한다(r2): 눈 · 무늬가 남아 여럿이 겹쳐도 알아볼 수 있다 */
  const LIT={},lit=h=>LIT[h]||(LIT[h]=(h[0]!=='#'||h.length!==7)?'#ffffff':'#'+[16,8,0].map(sh=>{ const v=(parseInt(h.slice(1),16)>>sh)&255; return Math.round(v+(255-v)*.62).toString(16).padStart(2,'0'); }).join(''));
  const SPAL={k:'#0a0612',w:'#ffffff',r:'#ff5a6e',y:'#ffe46b',g:'#8a6a3a',s:'#e8ecff',p:'#e58bff',o:'#e8dcc8',n:'#2a2238'},SHM={};
  const shd=(col,k)=>{ if(col[0]!=='#'||col.length!==7) return col; const id=col+k; return SHM[id]||(SHM[id]=k<0?mix(col,0,0,0,-k):mix(col,255,255,255,k)); };
  const SPR={
    ghoul:[['....aaaa....','..aaaaaaaa..','.aaccaaaaaa.','.aacaaaaaaa.','aaakkaakkaaa','aaakkaakkaaa','aaaaaaaaaaaa','aaaaakkaaaaa','baaaaaaaaaab','baaaaaaaaaab','bab.baab.bab','b...b..b...b'],
           ['....aaaa....','..aaaaaaaa..','.aaccaaaaaa.','.aacaaaaaaa.','aaakkaakkaaa','aaakkaakkaaa','aaaaaaaaaaaa','aaaaakkaaaaa','baaaaaaaaaab','baaaaaaaaaab','.bab.bab.bab','..b...b...b.']],
    bat:[['a............a','aa..........aa','aab...aa...baa','aaabaaaaaabaaa','.aaaawaawaaaa.','..baakaakaab..','....aaaaaa....','.....b..b.....'],
         ['..............','......aa......','...baaaaaab...','.aaaawaawaaaa.','aaabakaakabaaa','aab..aaaa..baa','aa....bb....aa','a............a']],
    rusher:[['.........ss.','...aaaa.ss..','..aaaaaass..','.aaccaaaaa..','.aacaakaaka.','aaaaaakaakaa','aaaaaaaaaaaa','aaaaawwwwwaa','baaaaaaaaaab','baaaaaaaaaab','.bbaa..aabb.','.kk......kk.'],
            ['.........ss.','...aaaa.ss..','..aaaaaass..','.aaccaaaaa..','.aacaakaaka.','aaaaaakaakaa','aaaaaaaaaaaa','aaaaawwwwwaa','baaaaaaaaaab','baaaaaaaaaab','..bbaa.aabb.','..kk....kk..']],
    archer:[['.....aa.....','....aaaa....','...aaaaaa...','...akaaka..s','..aakaakaas.','..aaaaaaaa.s','.aaaaaaaaaas','.aabaaaabaas','.aabaaaabas.','aaabaaaabaas','aaaaaaaaaa..','.kk.....kk..']],
    bomber:[['.......y....','......g.....','.....g......','...aaaaaa...','..aaccaaaa..','.aaccaaaaaa.','.aakkaakkaa.','.aakkaakkaa.','.aaaaaaaaab.','..aaaaaabb..','...abbbbb...','..kk....kk..'],
            ['......y.y...','......gy....','.....g......','...aaaaaa...','..aaccaaaa..','.aaccaaaaaa.','.aakkaakkaa.','.aakkaakkaa.','.aaaaaaaaab.','..aaaaaabb..','...abbbbb...','...kk..kk...']],
    hexer:[['.....aa.....','....aaaa....','....aaaa....','...aaaaaa...','..aaaaaaaa..','.bbbbbbbbbb.','...wkwwkw..p','...wwwwww.pp','..aaaaaaaa.p','..aabaabaa..','.aaabaabaaa.','.aaaaaaaaaa.'],
           ['.....aa.....','....aaaa....','....aaaa....','...aaaaaa...','..aaaaaaaa..','.bbbbbbbbbb.','...wkwwkw.pp','...wwwwww..p','..aaaaaaaa..','..aabaabaa..','.aaabaabaaa.','.aaaaaaaaaa.']],
    brute:[['....aaaaaa....','...aaaaaaaa...','...akkaakka...','...aaaaaaaa...','.aaaaawwaaaaa.','aaccaaaaaaaaaa','aacaaaaaaaaaaa','aaaabbbbbbaaaa','aaa.aaaaaa.aaa','aaa.aaaaaa.aaa','bb..aabbaa..bb','....aa..aa....','....kk..kk....']],
    slime:[['....aaaa....','..aaaaaaaa..','.aaccaaaaaa.','.aacaaaaaaa.','aaakkaakkaaa','aaakkaakkaaa','aaaaaaaaaaaa','aaaaaaaaaaab','.baaaaaaabb.'],
           ['...aaaaaa...','.aaccaaaaaa.','aaacaaaaaaaa','aaakkaakkaaa','aaakkaakkaaa','aaaaaaaaaaaa','aaaaaaaaaabb','bbaaaaaabbb.']],
    caller:[['...pppppp...','..p......p..','...pppppp...','.....aa.....','....aaaa....','...aaaaaa...','...awaawa...','..aakaakaa..','..aaaaaaaa..','.aaabaabaaa.','.aaabaabaaa.','aaaaaaaaaaaa']],
    turret:[['...aaaaaa...','..aaaaaaaa..','..aawwwwaa..','..awwrrwwa..','..awwrrwwa..','..aawwwwaa..','..aaaaaaaa..','.nnnnnnnnnn.','nnnnnnnnnnnn','nnbnnnnnnbnn','nnnnnnnnnnnn']] };
  SPR.mite=SPR.slime;
  const BSPR=[
    {f:[['....y.y..y.y....','....yyyyyyyy....','....yryyyyry....','....aaaaaaaa....','...aakkaakkaa...','...aaaaaaaaaa...','.aaaaawwwwaaaaa.','aaccaaaaaaaaaaaa','aacaaaaaaaaaaaaa','aaaabbbbbbbbaaaa','aaaabyybbyybaaaa','aaa.aaaaaaaa.aaa','aaa.aaaaaaaa.aaa','bbb.aaabbaaa.bbb','....aaa..aaa....','....kkk..kkk....']]},
    {f:[['..s..........s..','...s........s...','....s.aaaa.s....','a....aaaaaa....a','.a..aarraarra.a.','..aaaarraarraa..','a.aaaaaaaaaaaa.a','.aaaaawwwwaaaaa.','..aaaaaaaaaaaa..','aaabaaaaaaaabaaa','..aabaaaaaabaa..','.a.aabbbbbbaa.a.','a...aaaaaaaa...a','...a..aaaa..a...','..a..........a..','.a............a.'],
        ['..s..........s..','...s........s...','....s.aaaa.s....','.a...aaaaaa...a.','a...aarraarra..a','..aaaarraarraa..','.aaaaaaaaaaaaaa.','a.aaaawwwwaaaa.a','..aaaaaaaaaaaa..','.aabaaaaaaaabaa.','a.aabaaaaaabaa.a','...aabbbbbbaa...','.a..aaaaaaaa..a.','a..a..aaaa..a..a','...a........a...','..a..........a..']]},
    {f:[['.....yyyyyy.....','....y......y....','.....yyyyyy....s','......aaaa.....s','.....aaaaaa....s','.....akaaka....s','.....aaaaaa...ss','....aaaaaaaa..s.','...aaaccaaaaa.s.','..aaaacaaaaaaas.','..aaaaaaaaaaa.s.','..abaaaaaaaba.s.','.aabaaaaaaabaas.','.aabaaaaaaabaa..','aaaaaaaaaaaaaaa.','ccc.ccc.ccc.ccc.']]},
    {f:[['oo..........oo','.oo........oo.','..oooooooooo..','.oooooooooooo.','.ooaaaooaaaoo.','.ooaaaooaaaoo.','.oooookkooooo.','..oooooooooo..','..okokokokoo..','...oooooooo...','....o.oo.o....','..oooooooooo..','.o..oooooo..o.','..oooooooooo..','.o...oooo...o.']]},
    {p:{b:'#16172e'},f:[['.....nnnn....sss','....nnnnnn..s..s','...nnnnnnnn...gs','...nnaannaan..g.','...nnaannaan..g.','...nnnnnnnn...g.','..nnnnnnnnnn..g.','.nnnnnnnnnnnn.g.','.nnnbnnnnbnnnng.','.nnnbnnnnbnnn.g.','nnnnbnnnnbnnnng.','nnnnnnnnnnnnn.g.','nnnnnnnnnnnnn.g.','nbn.nbnn.nbn..g.','n...n..n...n....'],
        ['.....nnnn....sss','....nnnnnn..s..s','...nnnnnnnn...gs','...nnaannaan..g.','...nnaannaan..g.','...nnnnnnnn...g.','..nnnnnnnnnn..g.','.nnnnnnnnnnnn.g.','.nnnbnnnnbnnnng.','.nnnbnnnnbnnn.g.','nnnnbnnnnbnnnng.','nnnnnnnnnnnnn.g.','nnnnnnnnnnnnn.g.','.nbn.nbn.nbnn.g.','..n...n...n.....']]},
    {f:[['.......yy.......','.......yy.......','..y...aaaa...y..','...y.aaaaaa.y...','....aaaaaaaa....','..aaaccaaaaaaa..','yyaaacaaaaaaaayy','yyaaakkaakkaaayy','..aaakkaakkaaa..','..aaaaaaaaaaaa..','....aaawwaaa....','...y.aaaaaa.y...','..y...aaaa...y..','.......yy.......','.......yy.......'],
        ['................','.......yy.......','......aaaa......','..y..aaaaaa..y..','...yaaaaaaaay...','..aaaccaaaaaaa..','.yaaacaaaaaaaay.','.yaaakkaakkaaay.','..aaakkaakkaaa..','..aaaaaaaaaaaa..','...yaaawwaaay...','..y..aaaaaa..y..','......aaaa......','.......yy.......','................']]},
    {p:{n:'#1a0f2b'},f:[['a....a....a....a','.a...a....a...a.','..a..aaaaaa..a..','...aannnnnnaa...','..annnnnnnnnna..','aannwwwwwwwwnnaa','..nwwwaaaawwwn..','..nwwaakkaawwn..','..nwwwaaaawwwn..','aannwwwwwwwwnnaa','..annnnnnnnnna..','...aannnnnnaa...','..a..aaaaaa..a..','.a...a....a...a.','a....a....a....a'],
        ['.a...a....a...a.','.a....a..a....a.','..a..aaaaaa..a..','...aannnnnnaa...','a.annnnnnnnnna.a','.annwwwwwwwwnna.','..nwwwaaaawwwn..','..nwwaakkaawwn..','..nwwwaaaawwwn..','.annwwwwwwwwnna.','a.annnnnnnnnna.a','...aannnnnnaa...','..a..aaaaaa..a..','.a....a..a....a.','.a...a....a...a.']]} ];
  const spr=(c,x,yf,q,rows,col,dx,sc,pal)=>{ const fl=col==='#ffffff',H=rows.length,k=sc*q,X0=Math.round(x/q)*q,Y0=Math.round(yf/q)*q-H*k;
    for(let j=0;j<H;j++){ const row=rows[j],W=row.length,h0=W>>1; let i=0; while(i<W){ const ch=row[i]; if(ch==='.'){ i++; continue; } let n=1; while(i+n<W&&row[i+n]===ch) n++;
        c.fillStyle=fl?'#ffffff':ch==='a'?col:ch==='b'?((pal&&pal.b)||shd(col,-.42)):ch==='c'?shd(col,.4):((pal&&pal[ch])||SPAL[ch]||col);
        const a=dx>0?i-h0:W-i-n-h0; c.fillRect(X0+a*k,Y0+j*k,n*k,k); i+=n; } } };
  const pxMob=(c,x,y,r,m,t,dx,col,q)=>{ if(m.boss){ const B=BSPR[m.bi]||BSPR[0],F=B.f[B.f.length>1?(Math.floor(t*3)&1):0]; spr(c,x,y+r,q,F,col,dx,Math.max(2,Math.round(2*r/(q*16))),B.p); return; }
    const S=SPR[m.t]||SPR.ghoul,sp=m.t==='bat'?10:m.t==='slime'||m.t==='mite'?4:6,F=S[S.length>1?(Math.floor(t*sp+m.id*1.7)&1):0];
    spr(c,x,y+r,q,F,m.t==='bomber'&&m.st==='wind'&&Math.sin(t*30)>0&&col!=='#ffffff'?'#ff5a6e':col,dx,Math.max(1,Math.round(2*r/(q*F[0].length))),null); };
  /* 도트 그리기: 낮은 해상도 세 겹에 그린 뒤 번짐을 없애고(몸에는 외곽선) 크게 붙인다. 숫자는 제 해상도로 */
  const PX={on:true,u:16,m:2,k:1.25,L:null};
  /* 뒤처리: 몸 겹(ol)은 번짐을 없애고 왼쪽 위 테두리를 밝게 · 오른쪽 아래를 어둡게 한 뒤 1px 외곽선. 나머지 겹의 반투명은 망점으로 */
  const pxPost=(x,w,h,ol)=>{ const im=x.getImageData(0,0,w,h),d=im.data,n=w*h; if(!PX.b||PX.b.length!==n) PX.b=new Uint8Array(n); const o=PX.b;
    if(!ol){ /* 반투명은 납작한 단계 셋으로(가장자리가 번지지 않는다) */ for(let i=0;i<n;i++){ const a=d[i*4+3]; d[i*4+3]=a<18?0:a<96?72:a<176?140:255; } x.putImageData(im,0,0); return; }
    for(let i=0;i<n;i++){ o[i]=d[i*4+3]>=96?1:0; d[i*4+3]=o[i]?255:0; }
    const oc=[5,3,9];
    for(let y=0;y<h;y++) for(let xx=0;xx<w;xx++){ const i=y*w+xx,j=i*4, L=xx>0&&o[i-1],R=xx<w-1&&o[i+1],T=y>0&&o[i-w],B=y<h-1&&o[i+w];
      if(!o[i]){ if(L||R||T||B){ d[j]=oc[0]; d[j+1]=oc[1]; d[j+2]=oc[2]; d[j+3]=255; } continue; }
      let r=Math.round(d[j]/28)*28,g=Math.round(d[j+1]/28)*28,b=Math.round(d[j+2]/28)*28; if(r>255) r=255; if(g>255) g=255; if(b>255) b=255;
      if(r+g+b<690){ const B2=y<h-2&&o[i+w*2],R2=xx<w-2&&o[i+2]; if(!T||!L){ r+=(255-r)*.36; g+=(255-g)*.34; b+=(255-b)*.26; } else if(!B||!R){ r=r*.5+8; g=g*.44+4; b=b*.56+24; } else if(!B2||!R2){ r=r*.74+6; g=g*.7+3; b=b*.78+14; } }
      d[j]=r; d[j+1]=g; d[j+2]=b; }
    x.putImageData(im,0,0); };
  const mix=(h,r,g,b,k)=>{ const n=parseInt(h.slice(1),16); return 'rgb('+Math.round((n>>16)*(1-k)+r*k)+','+Math.round((n>>8&255)*(1-k)+g*k)+','+Math.round((n&255)*(1-k)+b*k)+')'; };
  /* 도트 바닥: 칸마다 납작한 색 두 가지(길 · 풀밭처럼 덩어리로) + 구역 빛깔의 작은 무늬. 번짐 없음 */
  const pxFloor=E=>{ const G=E.G,u=PX.u,key=G.W+'x'+G.H+'@'+u+'z'+ST.z; if(PX.fl&&PX.fk===key) return PX.fl; const V=ST.V,cv=document.createElement('canvas'); cv.width=Math.ceil(G.W*u); cv.height=Math.ceil(G.H*u); const c=cv.getContext('2d'),ac=V.ac.split(',').map(Number);
    const A=V.fl,B=V.f2,A2=mix(V.fl,ac[0],ac[1],ac[2],.05),D=mix(V.fl,0,0,0,.45),T=mix(V.fl,ac[0],ac[1],ac[2],.30);
    const R2=mix(V.fl,ac[0],ac[1],ac[2],.42); PX.oc=[Math.round(ac[0]*.07+4),Math.round(ac[1]*.05+3),Math.round(ac[2]*.07+10)];
    const blob=(x,y)=>(h2(Math.floor(x/3)+ST.z*13,Math.floor(y/3))*.6+h2(Math.floor(x/2)+ST.z*31,Math.floor(y/2))*.4)<.44;
    for(let y=0;y<Math.ceil(G.H);y++) for(let x=0;x<Math.ceil(G.W);x++){ const pa=blob(x,y); c.fillStyle=pa?B:A; c.fillRect(x*u,y*u,u,u);
      if(pa){ c.fillStyle=D; if(!blob(x,y-1)) c.fillRect(x*u,y*u,u,1); if(!blob(x-1,y)) c.fillRect(x*u,y*u,1,u); c.fillStyle=A2; if(!blob(x+1,y)) c.fillRect(x*u+u-1,y*u,1,u); if(!blob(x,y+1)) c.fillRect(x*u,y*u+u-1,u,1); }
      c.fillStyle=D; c.globalAlpha=.32; c.fillRect(x*u,y*u+u-1,u,1); c.fillRect(x*u+u-1,y*u,1,u); if(h2(x*3+ST.z,y*11)<.3){ c.fillRect(x*u+(u>>1),y*u,1,u-1); } c.globalAlpha=1;
      const r2=h2(x*7+3,y*5+ST.z),tx=x*u+2+Math.floor(r2*400)%(u-7),ty=y*u+3+Math.floor(r2*970)%(u-8);
      if(r2<.05){ c.fillStyle=T; c.fillRect(tx,ty+1,1,3); c.fillRect(tx+2,ty,1,4); c.fillRect(tx+4,ty+2,1,2); }
      else if(r2<.09){ c.fillStyle=D; c.fillRect(tx,ty+1,4,2); c.fillRect(tx+1,ty,2,1); c.fillStyle=T; c.fillRect(tx+1,ty,2,1); }
      else if(r2<.12){ c.fillStyle=D; c.fillRect(tx,ty,1,1); c.fillRect(tx+1,ty+1,1,1); c.fillRect(tx+2,ty+2,2,1); c.fillRect(tx+4,ty+3,1,2); } }
    c.fillStyle=D; c.fillRect(0,0,cv.width,2); c.fillRect(0,cv.height-2,cv.width,2); c.fillRect(0,0,2,cv.height); c.fillRect(cv.width-2,0,2,cv.height);
    c.fillStyle=R2; c.fillRect(1,1,cv.width-2,1); c.fillRect(1,cv.height-2,cv.width-2,1); c.fillRect(1,1,1,cv.height-2); c.fillRect(cv.width-2,1,1,cv.height-2);
    /* r2: 벽돌 테 · 횃불 · 가운데 문양(구역마다 다르다). 그림만이고 셈과 상관없다 */
    { const Wp=cv.width,Hp=cv.height,AC='rgb('+ac[0]+','+ac[1]+','+ac[2]+')',BR=mix(V.fl,0,0,0,.62),BR2=mix(V.fl,ac[0],ac[1],ac[2],.22),cx=Wp>>1,cy=Hp>>1,rr=Math.floor(Math.min(Wp,Hp)*.26);
      c.globalAlpha=.16; c.fillStyle=AC; const ring=(r,th)=>{ for(let a=0;a<720;a++){ const t=a/720*TAU; c.fillRect(Math.round(cx+Math.cos(t)*r),Math.round(cy+Math.sin(t)*r),th,th); } }; ring(rr,2); ring(rr*.62,1);
      const sp=4+ST.z%4; for(let i=0;i<sp;i++){ const t=i/sp*TAU+ST.z*.4,x1=cx+Math.cos(t)*rr,y1=cy+Math.sin(t)*rr; c.fillRect(Math.round(x1)-2,Math.round(y1)-2,5,5); for(let k=0;k<rr*.62;k+=2) c.fillRect(Math.round(cx+Math.cos(t)*k),Math.round(cy+Math.sin(t)*k),1,1); }
      c.fillRect(cx-3,cy-3,7,7); c.globalAlpha=1;
      c.fillStyle=BR; c.fillRect(0,0,Wp,5); c.fillRect(0,Hp-5,Wp,5); c.fillRect(0,0,5,Hp); c.fillRect(Wp-5,0,5,Hp);
      c.fillStyle=BR2; for(let x=0;x<Wp;x+=8){ c.fillRect(x+1,1,6,1); c.fillRect(x+((x>>3)&1?1:5),Hp-4,6,1); } for(let y=0;y<Hp;y+=8){ c.fillRect(1,y+1,1,6); c.fillRect(Wp-2,y+5,1,6); }
      c.fillStyle=D; for(let x=4;x<Wp;x+=8){ c.fillRect(x+3,0,1,5); c.fillRect(x-1,Hp-5,1,5); } for(let y=4;y<Hp;y+=8){ c.fillRect(0,y+3,5,1); c.fillRect(Wp-5,y-1,5,1); }
      const torch=(x,y)=>{ c.globalAlpha=.10; c.fillStyle=AC; c.fillRect(x-9,y+2,19,12); c.fillRect(x-6,y+2,13,18); c.globalAlpha=.14; c.fillRect(x-4,y+2,9,9); c.globalAlpha=1; c.fillStyle='#2a1c14'; c.fillRect(x-1,y+1,3,4); c.fillStyle=AC; c.fillRect(x-1,y-2,3,3); c.fillRect(x,y-4,1,2); c.fillStyle='#fff6d6'; c.fillRect(x,y-1,1,2); };
      for(let x=2;x<Math.ceil(G.W)-1;x+=4) torch(Math.round((x+.5)*u),3); }
    PX.fl=cv; PX.fk=key; return cv; };
  const drawPx=E=>{ const c=E.c,G=E.G,U=E.U,u=PX.u,m=PX.m,w=Math.ceil((G.W+m*2)*u),h=Math.ceil((G.H+m*2)*u),s=u/U;
    if(!PX.L||PX.L[0].width!==w||PX.L[0].height!==h) PX.L=[0,1,2].map(()=>{ const k=document.createElement('canvas'); k.width=w; k.height=h; return k; });
    const fns=[wBg,wSp,e=>wFx(e,1)]; for(let i=0;i<3;i++){ const x=PX.L[i].getContext('2d',{willReadFrequently:true}); x.setTransform(1,0,0,1,0,0); x.globalAlpha=1; x.clearRect(0,0,w,h); x.setTransform(s,0,0,s,m*u,m*u); fns[i](Object.assign({},E,{c:x,OX:0,OY:0})); x.setTransform(1,0,0,1,0,0); pxPost(x,w,h,i===1); }
    c.imageSmoothingEnabled=false; c.drawImage(pxFloor(E),E.OX,E.OY,G.W*U,G.H*U); for(const k of PX.L) c.drawImage(k,E.OX-m*U,E.OY-m*U,w/s,h/s); c.imageSmoothingEnabled=true; wFx(E,2); };
  const draw=E=>{ if(!ST||ST.G!==E.G) init(E); const c=E.c,G=E.G,U=E.U,cv=E.cv,p=G.p,V=ST.V,X=x=>E.OX+x*U,Y=y=>E.OY+y*U; ST.t+=E.dt;
    c.setTransform(1,0,0,1,0,0); c.globalAlpha=1; c.fillStyle=V.bg; c.fillRect(0,0,cv.width,cv.height);
    if(E.shake>0&&!E.rm) c.translate((rnd()-.5)*E.shake*U*.5,(rnd()-.5)*E.shake*U*.5);
    if(PX.on) drawPx(E); else { wBg(E); wSp(E); wFx(E,0); }
    c.globalAlpha=1; c.setTransform(1,0,0,1,0,0);
    /* 화면 덧칠: 맞았을 때 · 체력이 낮을 때 · 배너 · 콤보 */
    ST.flash=Math.max(0,ST.flash-E.dt*3); const low=p.hp>0&&p.hp<p.max*.3?(.5+.5*Math.sin(G.t*5)):0, vg=Math.max(ST.flash,low*.6);
    if(vg>0&&!E.rm){ const g=c.createRadialGradient(cv.width/2,cv.height/2,Math.min(cv.width,cv.height)*.3,cv.width/2,cv.height/2,Math.max(cv.width,cv.height)*.7); g.addColorStop(0,'rgba(255,60,80,0)'); g.addColorStop(1,'rgba(255,60,80,'+(.45*vg)+')'); c.fillStyle=g; c.fillRect(0,0,cv.width,cv.height); }
    for(const f of E.FX) if(f.k==='banner'){ const q=f.t/f.T,a=Math.min(1,q*6,(1-q)*4),w=cv.width,hh=cv.height*.11,yy=cv.height*.3; c.globalAlpha=Math.max(0,a); c.fillStyle='rgba(6,9,23,.72)'; c.fillRect(0,yy-hh/2,w,hh); c.fillStyle=f.c; c.fillRect(0,yy-hh/2,w,2); c.fillRect(0,yy+hh/2-2,w,2);
        c.textAlign='center'; c.font='800 '+Math.round(hh*.42)+'px "Galmuri11",serif'; c.fillText(f.s,w/2+(1-Math.min(1,q*6))*w*.2,yy+(f.s2?-hh*.02:hh*.14)); if(f.s2){ c.font='600 '+Math.round(hh*.2)+'px "Galmuri11",sans-serif'; c.fillStyle='#b7c0e8'; c.fillText(f.s2,w/2,yy+hh*.32); } c.globalAlpha=1; }
    if(G.combo>=5){ const k=Math.min(1,(G.comboT||0)/2.5); c.textAlign='left'; c.font='800 '+Math.round(cv.width*.05)+'px "Galmuri11",sans-serif'; c.globalAlpha=.35+.65*k; c.lineWidth=4; c.strokeStyle='rgba(6,9,23,.9)'; const tx=cv.width*.04,ty=cv.height*.14; c.strokeText(G.combo+' 콤보',tx,ty); c.fillStyle=G.combo>=30?'#ff8a5c':G.combo>=15?'#e3c377':'#e8ecff'; c.fillText(G.combo+' 콤보',tx,ty); c.globalAlpha=1; }
    const s=E.stick; if(s){ c.strokeStyle='rgba(127,233,255,.5)'; c.lineWidth=2; c.beginPath(); c.arc(s.cx,s.cy,s.R,0,TAU); c.stroke(); c.fillStyle='rgba(127,233,255,.35)'; c.beginPath(); c.arc(s.cx+s.x*s.R,s.cy+s.y*s.R,s.R*.42,0,TAU); c.fill(); }
    if(G.done){ c.fillStyle='rgba(6,9,23,.55)'; c.fillRect(0,0,cv.width,cv.height); c.fillStyle=G.win?'#e3c377':'#ff7d8c'; c.font='800 '+Math.round(cv.width/10)+'px "Galmuri11",serif'; c.textAlign='center'; c.fillText(G.win?'승리':'쓰러졌다',cv.width/2,cv.height/2); } };
  /* ── 사건 → 이펙트 ── */
  const add=(FX,o)=>{ if(FX.length<220){ o.t=0; FX.push(o); } };
  const jag=n=>{ const L=[]; for(let i=1;i<n;i++) L.push([i/n,(rnd()-.5)*.5,(rnd()-.5)*.5]); return L; };
  const burst=(FX,x,y,c,n,v,rm)=>{ if(rm) return; for(let i=0;i<n;i++){ const a=rnd()*TAU,s=v*(.4+rnd()*.8); add(FX,{k:'sp',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,T:.35+rnd()*.25,c,s:3+rnd()*4}); } };
  const HC={fire:'#ff8a5c',bolt:'#ffe46b',frost:'#8fd8ff',skill:'#c8f6ff'};
  const ev=(G,FX,e,rm)=>{ const k=e[0];
    if(k==='hit'){ const col=e[4]?'#ffe46b':HC[e[5]]||'#fff'; add(FX,{k:'num',x:e[1],y:e[2],ox:(rnd()-.5)*.5,T:e[4]?.8:.6,s:e[4]?e[3]+'!':String(e[3]),c:col,big:e[4]}); if(!rm){ add(FX,{k:'spk',x:e[1],y:e[2],a:rnd()*TAU,T:.18,c:col}); if(e[4]) add(FX,{k:'ring',x:e[1],y:e[2],r:.7,T:.2,c:'#ffe46b'}); } }
    else if(k==='hurt'){ add(FX,{k:'num',x:e[1],y:e[2]-.4,T:.8,s:'-'+e[3],c:'#ff7d8c',big:1}); if(ST) ST.flash=1; burst(FX,e[1],e[2],'#ff7d8c',6,4,rm); }
    else if(k==='kill'){ burst(FX,e[1],e[2],e[3],10,5,rm); if(!rm) add(FX,{k:'pop',x:e[1],y:e[2],T:.28,c:e[3]}); add(FX,{k:'ring',x:e[1],y:e[2],r:.9,T:.3,c:e[3]}); if(e[4]){ add(FX,{k:'num',x:e[1],y:e[2]-.3,T:.7,s:'+'+e[4],c:'#e3c377'}); if(!rm) for(let i=0;i<3;i++) add(FX,{k:'sp',x:e[1],y:e[2],vx:(rnd()-.5)*3,vy:-3-rnd()*2,g:9,T:.5,c:'#e3c377',s:5}); } }
    else if(k==='boom'||k==='nova'){ const c=k==='nova'?'#8fd8ff':'#ff8a5c'; add(FX,{k:'ring',x:e[1],y:e[2],r:e[3],T:.35,c,fill:1}); burst(FX,e[1],e[2],c,12,e[3]*3,rm); if(k==='boom'&&!rm) add(FX,{k:'crack',x:e[1],y:e[2],r:e[3],T:.5,c:'rgba(255,138,92,.6)',j:[0,1,2,3,4].map(i=>[Math.cos(i*1.26+rnd()),Math.sin(i*1.26+rnd())])}); }
    else if(k==='tfx') add(FX,{k:'ring',x:e[2],y:e[3],r:e[4]||.6,T:.22,c:'#ff7d8c',fill:1});
    else if(k==='arc') add(FX,{k:'arc',x:e[1],y:e[2],x2:e[3],y2:e[4],T:.18,j:jag(4)});
    else if(k==='bolt'){ add(FX,{k:'arc',x:e[1]+(rnd()-.5),y:e[2]-9,x2:e[1],y2:e[2],T:.25,j:jag(6)}); add(FX,{k:'ring',x:e[1],y:e[2],r:1,T:.25,c:'#ffe46b',fill:1}); }
    else if(k==='skill'){ const p=G.p,t=G.w.sk[4]; if(t==='spin'||t==='reap') add(FX,{k:'ring',x:p.x,y:p.y,r:t==='reap'?2.9:2.3,T:.3,c:t==='reap'?'#c79bff':'#c8f6ff',fill:1}); else if(t==='quake'&&!rm) add(FX,{k:'crack',x:p.x,y:p.y,r:3.2,T:.6,c:'rgba(255,220,160,.8)',j:[0,1,2,3,4,5,6].map(i=>[Math.cos(i*.9+rnd()*.4),Math.sin(i*.9+rnd()*.4)])}); else add(FX,{k:'ring',x:p.x,y:p.y,r:1.2,T:.25,c:'#c8f6ff'}); }
    else if(k==='dash') burst(FX,e[1],e[2],'#7fe9ff',6,3,rm);
    else if(k==='heal'){ for(let i=0;i<5;i++) add(FX,{k:'plus',x:e[1],y:e[2],vx:(rnd()-.5)*1.2,T:.6+rnd()*.3,c:'#9be36a'}); add(FX,{k:'num',x:e[1],y:e[2]-.5,T:.8,s:'회복',c:'#9be36a',big:1}); }
    else if(k==='revive'){ add(FX,{k:'pillar',x:e[1],y:e[2],T:.8,c:'#e3c377'}); add(FX,{k:'ring',x:e[1],y:e[2],r:2.5,T:.6,c:'#e3c377',fill:1}); }
    else if(k==='dead') burst(FX,e[1],e[2],'#7fe9ff',18,6,rm);
    else if(k==='dodge') add(FX,{k:'num',x:e[1],y:e[2]-.4,T:.6,s:'회피',c:'#7ff0d0'}); else if(k==='exec'){ add(FX,{k:'num',x:e[1],y:e[2]-.4,T:.6,s:'처형',c:'#c79bff',big:1}); add(FX,{k:'ring',x:e[1],y:e[2],r:1,T:.25,c:'#c79bff'}); }
    else if(k==='lvup'){ add(FX,{k:'banner',T:1.4,s:'레벨 업',s2:'Lv.'+e[3]+' · 전투가 끝나면 권능을 고른다',c:'#e3c377'}); add(FX,{k:'ring',x:e[1],y:e[2],r:2.2,T:.5,c:'#e3c377',fill:1}); add(FX,{k:'pillar',x:e[1],y:e[2],T:.6,c:'#e3c377'}); }
    else if(k==='call') add(FX,{k:'ring',x:e[1],y:e[2],r:1.4,T:.4,c:'#ff8fb5'});
    else if(k==='bosspat') add(FX,{k:'ring',x:e[1],y:e[2],r:1.8,T:.35,c:ST?ST.V.ed:'#fff'});
    else if(k==='wave'&&e[1]>1) add(FX,{k:'banner',T:1.3,s:'웨이브 '+e[1]+' / '+e[2],c:'#7fe9ff'});
    else if(k==='clear'&&!rm) for(let i=0;i<24;i++) add(FX,{k:'sp',x:G.p.x,y:G.p.y,vx:(rnd()-.5)*9,vy:-rnd()*8,g:10,T:.9,c:i%2?'#e3c377':'#fff3a8',s:5}); };
  const start=(G,R,FX)=>{ ST=null; if(G.k==='boss'){ const z=NK.chapOf(R.floor)-1; add(FX,{k:'banner',T:2.2,s:NK.ZONE[z][2],s2:'제'+(z+1)+'구역 · '+NK.ZONE[z][0],c:ZV[z].ed}); } else if(G.k==='elite') add(FX,{k:'banner',T:1.4,s:'엘리트',c:'#e3c377'}); };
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
  const FD={fire:'flame',frost:'snow',bolt:'bolt',venom:'drop',blade:'blade',guard:'shield',life:'heart',swift:'feather',greed:'coin',abyss:'eye',star:'star',dragon:'scale'};
  const memo={};
  const motif=a=>{ if(memo[a.id]) return memo[a.id]; const hit=KW.find(x=>x[0].test(a.n)); return memo[a.id]=(hit&&hit[1])||FD[a.f]||'gem'; };
  const icon=it=>{ if(!it) return ''; if(it.t==='a'){ const a=NK.A[it.id]; return a?S0+MO[motif(a)]+'</svg>':''; }
    const t=NK.T[it.id]; if(!t) return ''; const q=(it.r|0)&3,C=NK.rotC(t.c,q),row=q%2?t.col:t.row,col=(q%2?t.row:t.col)||t.top,far=C.some(c=>Math.abs(c[0])>1||Math.abs(c[1])>1)||row||col,n=far?5:3,s=24/n,h=(n-1)/2; let o='<svg viewBox="0 0 24 24" aria-hidden="true">';
    const M=new Map(); if(row) for(let x=0;x<n;x++) if(x!==h) M.set(x+','+h,1); if(col) for(let y=0;y<n;y++) if(y!==h) M.set(h+','+y,1); for(const c of C){ const x=h+c[0],y=h+c[1]; if(x>=0&&y>=0&&x<n&&y<n) M.set(x+','+y,c[2]); }
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const v=M.get(x+','+y),me=x===h&&y===h; o+='<rect x="'+(x*s+.8).toFixed(1)+'" y="'+(y*s+.8).toFixed(1)+'" width="'+(s-1.6).toFixed(1)+'" height="'+(s-1.6).toFixed(1)+'" rx="1.2" class="'+(me?'me':v>0?(v>=3?'p3':v===2?'p2':'p1'):v<0?'mn':'em')+'"/>'; }
    return o+'</svg>'; };
  UI.nkfx={draw,ev,start,icon,motif,ZV,px:PX};
})();
