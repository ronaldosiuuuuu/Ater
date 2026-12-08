"use strict";
/* 스킬 효과의 도트 그림(r3). fxs.js 바로 뒤에 읽는다. 도트 화면(PXS.live)일 때 fxs.js의 drawFx가 모양을 고르기 직전에 여기를 먼저 부른다.
   그리는 법: 반투명 · 번짐 없이 꽉 찬 덩어리로. 흰 몸 + 속성 색 그림자 + 어두운 속성 색, 사라질 때는 흐려지지 않고 가늘어지며 깎여 나간다.
   돌려주는 값: true = 여기서 다 그렸다 · false = 옛 그림에 맡긴다(오래 남는 장판 · 손대지 않은 모양).
   난수는 쓰지 않는다(흔들림은 hsh). 옛 그림이 난수를 쓰던 곳은 같은 차례로 그대로 둔다(부채꼴 blast는 fxs.js의 fxBlastPuff · 직선 rail은 옛 그림) */
const PFW='#ffffff',PFT=6.2832;
const pfOn=()=>typeof PXS!=='undefined'&&!!PXS&&PXS.live;
const pfSh=(c,k)=>typeof pxShade==='function'&&c[0]==='#'&&c.length===7?pxShade(c,k):c;
const pfCl=(v,a,b)=>v<a?a:v>b?b:v;
/* 초승달: 바깥 호는 반지름 r, 안쪽은 가운데가 th만큼 두껍고 두 끝이 뾰족하다 */
function pfCres(x,y,r,a0,a1,th,col){ if(th<=0||a0===a1) return; const N=Math.max(8,Math.ceil(Math.abs(a1-a0)*r*4)); g.fillStyle=col; g.beginPath();
  for(let i=0;i<=N;i++){ const t=a0+(a1-a0)*i/N; g.lineTo(x+Math.cos(t)*r,y+Math.sin(t)*r); }
  for(let i=N;i>=0;i--){ const u=i/N,t=a0+(a1-a0)*u,ri=r-th*Math.pow(Math.sin(Math.PI*u),.75); g.lineTo(x+Math.cos(t)*ri,y+Math.sin(t)*ri); }
  g.closePath(); g.fill(); }
/* 고리(가운데가 뚫린 원판) · 별(뾰족한 테) · 네모 조각 */
function pfRing(x,y,ro,ri,col){ if(ro<=0) return; g.fillStyle=col; g.beginPath(); g.arc(x,y,ro,0,PFT); if(ri>.02){ g.moveTo(x+ri,y); g.arc(x,y,Math.min(ri,ro),PFT,0,true); } g.fill(); }
function pfStar(x,y,ro,ri,n,rot,col,seed,hole){ g.fillStyle=col; g.beginPath(); for(let i=0;i<n*2;i++){ const t=rot+i*Math.PI/n,rr=i&1?ri:ro*(.82+.3*hsh(i+seed)); g.lineTo(x+Math.cos(t)*rr,y+Math.sin(t)*rr); } g.closePath(); if(hole>.02){ g.moveTo(x+hole,y); g.arc(x,y,hole,PFT,0,true); } g.fill(); }
function pfBit(x,y,n,col){ const u=1/PXU; g.fillStyle=col; g.fillRect(Math.round(x*PXU-n/2)*u,Math.round(y*PXU-n/2)*u,n*u,n*u); }
function pfBits(x,y,r0,r1,n,q,seed,c1,a0,a1){ for(let i=0;i<n;i++){ const t=a1===undefined?hsh(i*3+seed)*PFT:a0+(a1-a0)*hsh(i*3+seed),d=r0+(r1-r0)*q*(.5+.5*hsh(i*7+seed)); if(q>.35+.6*hsh(i+seed*5)) continue; pfBit(x+Math.cos(t)*d,y+Math.sin(t)*d,q<.3?2:1,i&1?PFW:c1); } }
/* 길쭉한 마름모(찌르기 · 베기 선) */
function pfSpike(x0,y0,x1,y1,w,col){ const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,px=-dy/L*w/2,py=dx/L*w/2,mx=x0+dx*.3,my=y0+dy*.3; g.fillStyle=col; g.beginPath(); g.moveTo(x0,y0); g.lineTo(mx+px,my+py); g.lineTo(x1,y1); g.lineTo(mx-px,my-py); g.closePath(); g.fill(); }
function pfBand(x0,y0,x1,y1,w,col){ const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,px=-dy/L*w/2,py=dx/L*w/2; g.fillStyle=col; g.beginPath(); g.moveTo(x0+px,y0+py); g.lineTo(x1+px,y1+py); g.lineTo(x1-px,y1-py); g.lineTo(x0-px,y0-py); g.closePath(); g.fill(); }
/* 지그재그 띠(번개 · 균열) */
function pfZig(x0,y0,x1,y1,w,amp,n,seed,col){ const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy)||1,px=-dy/L,py=dx/L,P=[]; for(let i=0;i<=n;i++){ const u=i/n,o=i&&i<n?(hsh(i+seed)-.5)*2*amp:0; P.push([x0+dx*u+px*o,y0+dy*u+py*o,w*(1-u*.6)/2]); }
  g.fillStyle=col; g.beginPath(); for(const p of P) g.lineTo(p[0]+px*p[2],p[1]+py*p[2]); for(let i=P.length-1;i>=0;i--){ const p=P[i]; g.lineTo(p[0]-px*p[2],p[1]-py*p[2]); } g.closePath(); g.fill(); }
/* 큰 베기: 색 초승달이 뒤따르고 흰 초승달이 앞선다. 휘두른 뒤에는 꼬리부터 깎여 나간다 */
function pfSlash(x,y,r,a0,a1,q,c1,th,seed){ const sp=a1-a0,head=a0+sp*pfCl(q*3.2,0,1),tail=a0+sp*pfCl((q-.3)/.7,0,1),k=1-q*.45,dk=pfSh(c1,.5),lag=sp*.2;
  pfCres(x,y,r*1.16,tail-lag*1.7,head-lag*.9,th*k*1.05,dk); pfCres(x,y,r*1.1,tail-lag*1.1,head-lag*.45,th*k*1.15,c1); pfCres(x,y,r,tail,head,th*k,PFW);
  if(q<.75) pfBits(x,y,r*.75,r*1.3,6,q,seed,c1,a0,a1); }
/* 터지는 원판: 색 별 테 → 흰 원판 → 안쪽 색 칼날. 가운데부터 뚫리며 고리가 되어 사라진다 */
function pfBoom(x,y,r,q,c1,seed,blades){ const rr=r*ease(pfCl(q*2.4,0,1)),hole=rr*pfCl((q-.28)/.6,0,1.02),dk=pfSh(c1,.5); if(hole>=rr) { pfBits(x,y,r*.7,r*1.3,8,q,seed,c1); return; }
  pfStar(x,y,rr*1.3,Math.max(hole,rr*.9),9,seed+.4,dk,seed+2,hole); pfStar(x,y,rr*1.2,Math.max(hole,rr*.86),9,seed,c1,seed,hole); pfStar(x,y,rr*1.04,Math.max(hole*1.04,rr*.84),9,seed+.17,PFW,seed+5,Math.min(rr*.83,hole*1.04));
  if(blades&&q<.5){ const n=blades,rot=seed+q*2.2; for(let i=0;i<n;i++){ const b=rot+i*PFT/n; pfCres(x,y,rr*.86,b,b+PFT/n*.8,rr*.3*(1-q*1.6),i&1?dk:c1); } pfRing(x,y,rr*.2*(1-q*2),0,dk); }
  pfBits(x,y,r*.7,r*1.35,9,q,seed,c1); }
function pfPoly(P,col){ g.fillStyle=col; g.beginPath(); for(const q of P) g.lineTo(q[0],q[1]); g.closePath(); g.fill(); }
function pfRingT(x,y,r,th,c1){ pfRing(x,y,r+th*.35,Math.max(0,r-th*.85),c1); pfRing(x,y,r,Math.max(0,r-th*.5),PFW); }

/* ── 부채꼴 ── */
function pxFxArc(f,st,q,a){ g.globalAlpha=1; const {v,c1,c2}=st,a0=f.a-f.half,a1=f.a+f.half,r=f.r,thin=f.thin,x=f.x,y=f.y,sd=f.t0*13,dk=pfSh(c1,.5),dir=(f.sw||0)<0?-1:1,b0=dir>0?a0:a1,b1=dir>0?a1:a0;
  switch(v){
   case 'claw': for(let i=0;i<3;i++){ const qi=pfCl(q*1.25-i*.09,0,1),rr=r*(.6+i*.2); if(qi<=0||qi>=1) continue; const sp=b1-b0,head=b0+sp*pfCl(qi*3,0,1),tail=b0+sp*pfCl((qi-.3)/.7,0,1); pfCres(x,y,rr*1.06,tail-sp*.16,head-sp*.04,r*(thin?.13:.17),c1); pfCres(x,y,rr,tail,head,r*(thin?.1:.13),PFW); } return true;
   case 'scythe': { const sp=b1-b0,head=b0+sp*pfCl(q*2.8,0,1),tail=b0+sp*pfCl((q-.35)/.65,0,1),k=1-q*.4,th=r*(thin?.2:.36); pfCres(x,y,r*1.05,tail-sp*.2,head-sp*.05,th*k,dk); pfCres(x,y,r,tail,head,th*k,c1); pfCres(x,y,r*.99,tail,head,th*k*.35,PFW); if(q<.7) pfBits(x,y,r*.7,r*1.2,4,q,sd,c1,a0,a1); return true; }
   case 'spray': case 'fan': { const n=v==='fan'?5:8,k=pfCl(q*2.6,0,1),w=(v==='fan'?.16:.24)*(1-q*.7); for(let i=0;i<n;i++){ const t=a0+(a1-a0)*(i+.5)/n+(hsh(i+f.t0)-.5)*.08,r0=r*pfCl((q-.25)/.75,0,.95),r1=r*(.3+.7*k); if(r1<=r0) continue; pfSpike(x+Math.cos(t)*r0,y+Math.sin(t)*r0,x+Math.cos(t)*r1,y+Math.sin(t)*r1,w*1.7,i&1?c1:dk); pfSpike(x+Math.cos(t)*r0,y+Math.sin(t)*r0,x+Math.cos(t)*r1*.94,y+Math.sin(t)*r1*.94,w,PFW); }
     if(q<.4) pfStar(x+Math.cos(f.a)*.8,y+Math.sin(f.a)*.8,.42*(1-q*2),.16*(1-q*2),5,sd,PFW,sd); return true; }
   case 'blast': { const rr=r*ease(pfCl(q*2,0,1)),in0=rr*pfCl((q-.3)/.6,0,1),N=9; if(in0<rr){ const wedge=(ro,ri,col,jag)=>{ g.fillStyle=col; g.beginPath(); for(let i=0;i<=N;i++){ const t=a0+(a1-a0)*i/N; const rj=ro*(jag?(i&1?1.1:.9):1); g.lineTo(x+Math.cos(t)*rj,y+Math.sin(t)*rj); } for(let i=N;i>=0;i--){ const t=a0+(a1-a0)*i/N; g.lineTo(x+Math.cos(t)*ri,y+Math.sin(t)*ri); } g.closePath(); g.fill(); };
       wedge(rr*1.08,in0,c1,1); wedge(rr*.94,Math.min(rr*.94,in0*1.08+.02),PFW,0); wedge(rr*.5*(1-q),0,c2,0); }
     pfBits(x,y,r*.6,r*1.2,6,q,sd,c1,a0,a1); fxBlastPuff(f,st,rr,3); return true; }
   case 'punch': { const d=CFG.reach*.3+ease(Math.min(1,q*2))*.5,px=x+Math.cos(f.a)*d,py=y+Math.sin(f.a)*d,k=1-q; pfStar(px,py,.55*ease(pfCl(q*3,0,1)),.22*k,6,f.a,c1,sd); pfStar(px,py,.4*ease(pfCl(q*3,0,1))*k,.12*k,6,f.a+.5,PFW,sd+3); pfCres(px,py,.5+q*.3,f.a-1,f.a+1,.14*k,PFW); return true; }
   default: pfSlash(x,y,r*(thin?.86:.95),b0,b1,q,c1,r*(thin?.27:v==='cut'?.3:.4),sd); return true; } }

/* ── 원 ── */
function pxFxCircle(f,st,q,a){ g.globalAlpha=1; const {v,c1,c2}=st,r=f.r,x=f.x,y=f.y,sd=f.t0*13,dk=pfSh(c1,.5),D=f.dur||.28;
  switch(v){
   case 'spin': { const rot=q*PFT*1.1+sd,k=1-q*.5,n=r>2.2?3:2; for(let i=0;i<n;i++){ const b=rot+i*PFT/n,len=PFT/n*.86*pfCl(q*4,0.2,1); pfCres(x,y,r*.98,b-.3,b+len-.12,r*.3*k,dk); pfCres(x,y,r*.94,b-.14,b+len-.04,r*.3*k,c1); pfCres(x,y,r*.9,b,b+len,r*.26*k,PFW); } if(q<.7) pfBits(x,y,r*.6,r*1.15,6,q,sd,c1); return true; }
   case 'burst': case 'geyser': pfBoom(x,y,r,q,c1,sd,5);
     if(v==='geyser'){ const h=q*3.5*(1-q)*4; for(let i=0;i<7;i++){ const t=i*.9+f.t0,d=r*(.2+hsh(i)*.7),gx=x+Math.cos(t)*d,gy=y+Math.sin(t)*d*.9; pfBand(gx,gy,gx,gy-h,.2,c1); pfBand(gx,gy,gx,gy-h*.9,.09,PFW); } } return true;
   case 'nova': { const rr=r*(.35+.65*ease(q)),th=r*.34*(1-q); pfRing(x,y,rr+th*.3,Math.max(0,rr-th),c1); pfRing(x,y,rr,Math.max(0,rr-th*.6),PFW); if(q<.35){ pfRing(x,y,r*.4*(1-q*2.8),0,PFW); } pfBits(x,y,r*.5,r*1.2,8,q,sd,c1); return true; }
   case 'quake': { const rr=r*Math.min(1,q*1.8),k=1-q; pfRingT(x,y,rr,r*.16*k+.03,c1); for(let i=0;i<7;i++){ const t=i*.898+f.t0*3,L=rr*(.55+.4*hsh(i+sd)); pfZig(x,y,x+Math.cos(t)*L,y+Math.sin(t)*L,.26*k+.05,.14,4,i*5+sd,dk); pfZig(x,y,x+Math.cos(t)*L*.92,y+Math.sin(t)*L*.92,.12*k+.03,.14,4,i*5+sd,PFW); } if(q<.5) pfBits(x,y,r*.3,r,7,q,sd,c1); return true; }
   case 'bolt': { if(q<.7){ const k=1-q/.7,w=(r>2.5?.5:.34)*k+.05; let px=x,py=y; for(let s=1;s<=7;s++){ const nx=x+(hsh(s+f.t0*9)-.5)*1.1,ny=y-s*1.1; pfBand(px,py,nx,ny,w*1.9,c1); px=nx; py=ny; } px=x; py=y; for(let s=1;s<=7;s++){ const nx=x+(hsh(s+f.t0*9)-.5)*1.1,ny=y-s*1.1; pfBand(px,py,nx,ny,w,PFW); px=nx; py=ny; } }
     pfBoom(x,y,r,q,c1,sd,0); return true; }
   case 'shout': for(let i=0;i<3;i++){ const u=(q+i*.22)%1,th=r*.16*(1-u)*(1-q*.6); if(th<.02) continue; for(let s=0;s<4;s++){ const b=s*PFT/4+i*.5+sd; pfCres(x,y,r*u*1.04+.05,b-.06,b+1.25,th*1.5,c1); pfCres(x,y,r*u+.05,b,b+1.15,th,PFW); } } return true;
   case 'vortex': { const k=1-q*.4; for(let i=0;i<3;i++){ for(let s=1;s<=3;s++){ const b=i*2.094+q*5+s*.9,rr=r*s/3.1; pfCres(x,y,rr*1.04,b-.1,b+1.05,r*.13*k,c1); pfCres(x,y,rr,b,b+.95,r*.09*k,PFW); } } return true; }
   case 'hex': { const k=1-q*.5,tri=(rot,col,w)=>{ for(let s=0;s<3;s++){ const t0=s*2.094+rot,t1=t0+2.094; pfBand(x+Math.cos(t0)*r*.9,y+Math.sin(t0)*r*.9,x+Math.cos(t1)*r*.9,y+Math.sin(t1)*r*.9,w,col); } }; tri(q,dk,.22*k); tri(q,c1,.13*k); tri(q+1.047,dk,.22*k); tri(q+1.047,PFW,.1*k); pfRingT(x,y,r*.3*(1-q),.1,c1); return true; }
   case 'rain': { for(let i=0;i<10;i++){ const t=hsh(i+f.t0)*PFT,d=r*Math.sqrt(hsh(i*7+f.t0)),ph=(q*1.6+hsh(i)*.6)%1,px=x+Math.cos(t)*d,py=y+Math.sin(t)*d; if(ph<.8){ const top=py-(1-ph)*2.6; pfBand(px+.2,top-.7,px+.05,top,.14,c1); pfBand(px+.2,top-.5,px+.05,top,.07,PFW); } else { pfRingT(px,py,.1+(ph-.8)*1.6,.07,c1); } } return true; }
   case 'bloom': { const rr=r*ease(q),k=1-q*.6; for(let i=0;i<8;i++){ const t=i*.785+q,px=x+Math.cos(t)*rr*.6,py=y+Math.sin(t)*rr*.6,ex=px+Math.cos(t)*r*.3*k,ey=py+Math.sin(t)*r*.3*k,bx=px-Math.cos(t)*r*.14*k,by=py-Math.sin(t)*r*.14*k; pfSpike(bx,by,ex,ey,r*.26*k,i&1?c1:dk); pfSpike(bx,by,ex,ey,r*.12*k,PFW); } pfRing(x,y,r*.16*k,0,c2); return true; }
   case 'blade': { const fall=Math.min(1,q/.35),top=y-(1-fall)*5,L=r*.9,k=pfCl(a*1.6,0,1),sw=(m,col)=>pfPoly([[x,top+.25+m],[x+.24+m,top-.3],[x+.2+m,top-L-1.2],[x,top-L-1.6-m],[x-.2-m,top-L-1.2],[x-.24-m,top-.3]],col);
     if(k>.15){ sw(.12,dk); sw(.05,c1); sw(0,PFW); pfBand(x,top,x,top-L-1.3,.07,c1); }
     if(fall>=1){ const rr=r*Math.min(1,(q-.35)*2.6); pfRingT(x,y,rr,r*.2*a+.04,c1); pfBits(x,y,r*.3,r*1.1,7,(q-.35)/.65,sd,c1); } return true; }
   case 'judge': { const rr=r*(2.6-1.6*q),top=y-6*(1-q*q)-.3,sw=(m,col)=>pfPoly([[x,top+.3+m],[x+.16+m,top-.2],[x+.16+m,top-1.5+m],[x+.42+m,top-1.5+m],[x+.42+m,top-1.72-m],[x+.12+m,top-1.72-m],[x+.1+m,top-2.2-m],[x-.1-m,top-2.2-m],[x-.12-m,top-1.72-m],[x-.42-m,top-1.72-m],[x-.42-m,top-1.5+m],[x-.16-m,top-1.5+m],[x-.16-m,top-.2]],col);
     for(let i=0;i<6;i++){ const b=i*PFT/6+q*2; pfCres(x,y,rr,b,b+PFT/6*(.35+.5*q),.1+.08*q,c1); } sw(.11,dk); sw(.05,c1); sw(0,PFW); if(q>.85) pfStar(x,y,r*.6,r*.2,7,sd,PFW,sd); return true; }
   default: if(f.dur){ const n=Math.max(6,Math.min(14,Math.round(r*3))),rot=now*.5+sd,th=.1,pul=.5+.5*Math.sin(now*6); for(let i=0;i<n;i++){ const b=rot+i*PFT/n; pfCres(x,y,r,b,b+PFT/n*.55,th*1.6,dk); pfCres(x,y,r-.02,b+.02,b+PFT/n*.5,th,i&1?c1:PFW); }
       const ri=Math.max(.12,r*(1-q)); for(let i=0;i<4;i++){ const b=-rot*1.6+i*PFT/4; pfCres(x,y,ri,b,b+PFT/4*.6,.06+.04*pul,c1); } return true; }
     pfBoom(x,y,r,q,c1,sd,0); return true; } }

/* ── 직선 ── */
function pxFxSeg(f,st,q,a){ g.globalAlpha=1; const {v,c1,c2}=st,dx=f.x1-f.x0,dy=f.y1-f.y0,L=Math.hypot(dx,dy)||1,nx=dx/L,ny=dy/L,px=-ny,py=nx,w=f.w,p=Math.min(1,q*3),ex=f.x0+dx*p,ey=f.y0+dy*p,sd=f.t0*13,dk=pfSh(c1,.5),k=1-q,t0=pfCl((q-.3)/.7,0,1),sx=f.x0+dx*t0*p,sy=f.y0+dy*t0*p;
  switch(v){
   case 'thrust': { const tw=Math.max(.5,w); pfSpike(sx-nx*.2,sy-ny*.2,ex+nx*.3,ey+ny*.3,tw*1.25*(.3+k*.7),dk); pfSpike(sx-nx*.1,sy-ny*.1,ex+nx*.16,ey+ny*.16,tw*.95*(.3+k*.7),c1); pfSpike(sx,sy,ex,ey,tw*.55*(.3+k*.7),PFW); } if(q<.6) pfBits(ex,ey,.1,.9,4,q,sd,c1,Math.atan2(dy,dx)-.6,Math.atan2(dy,dx)+.6); return true;
   case 'beam': { const ww=w*(1-q*.75); pfBand(f.x0,f.y0,f.x1,f.y1,ww*1.15+.06,dk); pfBand(f.x0,f.y0,f.x1,f.y1,ww*.9,c1); pfBand(f.x0,f.y0,f.x1,f.y1,ww*.5,PFW); pfRing(f.x0,f.y0,ww*.8,0,PFW); if(q<.5) pfStar(f.x1,f.y1,ww*1.3,ww*.5,6,sd,c1,sd); return true; }
   case 'tracer': { const b=Math.max(0,p-.6),bx=f.x0+dx*b,by=f.y0+dy*b; if(q<.85){ pfBand(bx,by,ex,ey,.2*k+.05,c1); pfBand(f.x0+dx*Math.max(b,p-.3),f.y0+dy*Math.max(b,p-.3),ex,ey,.1*k+.04,PFW); } if(p>=1&&q<.6) pfStar(f.x1,f.y1,.4*k,.14*k,5,sd,PFW,sd); return true; }
   case 'dash': { pfSpike(f.x1,f.y1,sx,sy,w*.5*k+.06,dk); pfSpike(f.x1,f.y1,sx,sy,w*.3*k+.04,c1); for(let i=1;i<=4;i++){ const u=i/5; if(u<t0) continue; const cx=f.x0+dx*u,cy=f.y0+dy*u,an=Math.atan2(dy,dx); pfCres(cx,cy,.42,an-1.1,an+1.1,.16*k,PFW); } return true; }
   case 'windcut': for(const s of [-.3,0,.3]){ const b=Math.max(0,p-.5),bx=f.x0+dx*b+px*s,by=f.y0+dy*b+py*s,cx=ex+px*s,cy=ey+py*s; pfSpike(cx,cy,bx,by,(s?.14:.2)*k+.04,c1); pfSpike(cx,cy,bx+(cx-bx)*.3,by+(cy-by)*.3,(s?.07:.1)*k+.03,PFW); } return true;
   case 'rail': { const u=ease(q),bx=f.x0+dx*u,by=f.y0+dy*u,kk=pfCl(k*2,0,1); pfBand(f.x0,f.y0,bx,by,w*.34*k+.05,dk); pfBand(f.x0,f.y0,bx,by,w*.16*k+.03,PFW);
     if(kk>0){ const hx=nx*.45,hy=ny*.45,bw=w*.6*kk; pfBand(bx-hx*1.2,by-hy*1.2,bx+hx*1.2,by+hy*1.2,bw+.16,dk); pfBand(bx-hx,by-hy,bx+hx,by+hy,bw,'#8a6a3a'); pfBand(bx-hx,by-hy,bx-hx*.4,by-hy*.4,bw,'#5a4526'); pfBand(bx+hx*.5,by+hy*.5,bx+hx,by+hy,bw*.7,c1); pfBand(bx+hx*.7,by+hy*.7,bx+hx,by+hy,bw*.3,PFW); }
     fxRailPuff(bx,by); return true; }
   case 'grab': { const an=Math.atan2(dy,dx); pfBand(sx,sy,ex,ey,.26*k+.06,dk); pfBand(sx,sy,ex,ey,.16*k+.04,c1); pfBand(sx,sy,ex,ey,.06*k+.02,PFW); pfCres(ex,ey,.5,an-2.1,an+2.1,.24*k+.05,dk); pfCres(ex,ey,.46,an-2,an+2,.17*k+.03,c1); pfCres(ex,ey,.44,an-1.6,an+1.6,.07*k+.02,PFW); return true; }
   case 'whip': { const N=18,P=[]; for(let i=0;i<=N;i++){ const u=p*i/N,s=Math.sin(u*9+now*18)*.32*(1-u*.4); P.push([f.x0+dx*u+px*s,f.y0+dy*u+py*s]); }
     for(const L of [[.36,dk,0],[.22,c1,0],[.09,PFW,6]]) for(let i=L[2];i<N;i++){ const t=1-i/N*.55; pfBand(P[i][0],P[i][1],P[i+1][0],P[i+1][1],(L[0]*k+.04)*t,L[1]); }
     if(q<.6) pfStar(P[N][0],P[N][1],.3*k,.1*k,5,sd,PFW,sd); return true; }
   default: { const o=(hsh(f.t0*31)-.5)*w*.4,ax=sx+px*o,ay=sy+py*o,bx=ex-px*o,by=ey-py*o,wd=Math.max(.3,w*.62)*(.25+k*.75),sh=wd*.4; pfSpike(bx+nx*.15+px*sh*1.7,by+ny*.15+py*sh*1.7,ax-nx*.3+px*sh,ay-ny*.3+py*sh,wd*1.1,dk); pfSpike(bx+nx*.08+px*sh,by+ny*.08+py*sh,ax-nx*.15+px*sh*.5,ay-ny*.15+py*sh*.5,wd*1.15,c1); pfSpike(bx,by,ax,ay,wd,PFW); if(q<.6) pfBits((ax+bx)/2,(ay+by)/2,.2,L*.5,5,q,sd,c1); return true; } } }

/* ── 투사체: 흰 몸 + 색 꼬리 + 어두운 테. 손대지 않은 모양(도끼 · 원반 · 잎 · 해골 …)은 false ── */
function pxFxProj(p,st,v,py,a,big){ g.globalAlpha=1; const {c1}=st,dk=pfSh(c1,.5),x=p.x,c=Math.cos(a),s=Math.sin(a),at=(d,o)=>[x+c*d-s*o,py+s*d+c*o],sd=(p.t0||0)*7+(p.sx||0)*3,
   sp=(d0,d1,w,col)=>{ const A=at(d0,0),B=at(d1,0); pfSpike(A[0],A[1],B[0],B[1],w,col); },tk=((now*14)|0)&1;
  switch(v){
   case 'arrow': case 'bigarrow': case 'bolt': case 'stake': { const L=(v==='bigarrow'?1.7:v==='arrow'?1.05:v==='stake'?.9:.7)*big,w=(v==='stake'?.2:v==='bigarrow'?.2:.13)*big,A=at(-L*.6,0),B=at(L*.25,0),T=at(-L*(1.3+tk*.15),0);
     pfSpike(A[0],A[1],T[0],T[1],w*1.5,c1); pfBand(A[0],A[1],B[0],B[1],w+.1,dk); pfBand(A[0],A[1],B[0],B[1],w*.5,v==='stake'?'#b98a55':PFW); sp(L*.62,L*.02,w*3.4,dk); sp(L*.55,L*.08,w*2.4,v==='stake'?PFW:c1); return true; }
   case 'bullet': { sp(.16*big,-1.5*big,.3*big,dk); sp(.1*big,-1.25*big,.2*big,c1); sp(.14*big,-.5*big,.13*big,PFW); return true; }
   case 'dog': { const run=((now*10)|0)&1,b=run?-1:0,fl=c<0; pfSpr(x,py+b/PXU,PF_DOG[run],{o:dk,w:PFW,c:c1,k:'#1a1d2a'},fl,big); return true; }
   case 'robot': { const b=tk?-1:0; pfSpr(x,py+b/PXU,PF_BOT,{o:dk,w:PFW,c:c1,k:'#1a1d2a',a:(now*6|0)&1?'#ff5a2a':PFW},false,big); return true; }
   case 'chain': { sp(.46*big,-.5*big,.5*big,dk); sp(.4*big,-.4*big,.36*big,c1); sp(.34*big,-.1*big,.16*big,PFW); const H=at(-.18*big,.2*big),H2=at(-.18*big,-.2*big),M=at(-.02*big,0); pfSpike(H[0],H[1],M[0],M[1],.14*big,dk); pfSpike(H2[0],H2[1],M[0],M[1],.14*big,dk); return true; }
   case 'shard': { sp(.5*big,-.75*big,.46*big,dk); sp(.42*big,-.6*big,.34*big,c1); sp(.36*big,-.2*big,.17*big,PFW); return true; }
   case null: case undefined: case 'orb': { const r=.24*big,T=at(-r*(3.2+tk*.5),0),B=at(-r*.3,0); pfSpike(B[0],B[1],T[0],T[1],r*1.9,dk); pfSpike(B[0],B[1],at(-r*2.4,0)[0],at(-r*2.4,0)[1],r*1.3,c1); pfRing(x,py,r*1.3,0,dk); pfRing(x,py,r*1.05,0,c1); pfRing(x-c*r*.1,py-s*r*.1-r*.12,r*.6,0,PFW); pfBit(T[0]+(hsh(sd+tk)-.5)*.3,T[1]+(hsh(sd+tk+3)-.5)*.3,1,PFW); return true; }
   case 'axe': { const t=a+now*16,cc=Math.cos(t),ss=Math.sin(t),L=(d,o)=>[x+(cc*d-ss*o)*big,py+(ss*d+cc*o)*big],H=L(-.34,0),T=L(.34,0); pfBand(H[0],H[1],T[0],T[1],.16*big,dk); pfBand(H[0],H[1],T[0],T[1],.08*big,'#b98a55');
     pfPoly([L(.06,-.02),L(.16,-.46),L(.52,-.36),L(.4,-.06),L(.52,.2),L(.24,.16),L(.06,.06)],dk); pfPoly([L(.12,-.04),L(.2,-.38),L(.45,-.31),L(.34,-.06),L(.44,.14),L(.24,.1),L(.12,.03)],PFW); pfPoly([L(.34,-.3),L(.45,-.31),L(.34,-.06),L(.44,.14),L(.34,.1),L(.27,-.06)],c1); return true; }
   case 'leaf': { const t=a+Math.sin(now*14)*.6,cc=Math.cos(t),ss=Math.sin(t); pfSpike(x+cc*.42*big,py+ss*.42*big,x-cc*.42*big,py-ss*.42*big,.44*big,dk); pfSpike(x+cc*.36*big,py+ss*.36*big,x-cc*.36*big,py-ss*.36*big,.32*big,c1); pfBand(x+cc*.3*big,py+ss*.3*big,x-cc*.3*big,py-ss*.3*big,.05*big,PFW); return true; }
   case 'knife': { const t=a+now*9,cc=Math.cos(t),ss=Math.sin(t),P=d=>[x+cc*d*big,py+ss*d*big],A=P(.42),B=P(-.04),C=P(-.3); pfSpike(B[0],B[1],A[0],A[1],.3*big,dk); pfSpike(B[0],B[1],P(.36)[0],P(.36)[1],.18*big,PFW); pfBand(C[0],C[1],B[0],B[1],.16*big,dk); pfBand(C[0],C[1],B[0],B[1],.08*big,c1); return true; }
   case 'disc': { const t=now*12,r=.38*big; pfRing(x,py,r*1.18,0,dk); pfRing(x,py,r,0,'#9aa7c2'); pfRing(x,py,r,r*.78,PFW); for(let i=0;i<2;i++){ const b=t+i*1.5708,cc=Math.cos(b)*r*.9,ss=Math.sin(b)*r*.9; pfBand(x-cc,py-ss,x+cc,py+ss,.08*big,c1); } pfRing(x,py,r*.3,0,PFW); return true; }
   case 'skull': { const r=.28*big,u=1/PXU; pfSpike(x-c*r*.4,py-s*r*.4,x-c*r*3.2,py-s*r*3.2,r*1.7,dk); pfSpike(x-c*r*.4,py-s*r*.4,x-c*r*2.4,py-s*r*2.4,r*1.1,c1); pfRing(x,py,r*1.2,0,dk); pfRing(x,py,r,0,PFW); g.fillStyle=dk; g.fillRect(x-r*.6,py-r*.35,r*.42,r*.42); g.fillRect(x+r*.18,py-r*.35,r*.42,r*.42); g.fillRect(x-r*.3,py+r*.35,r*.6,Math.max(u,r*.2)); pfBand(x-r*.5,py+r*.9,x+r*.5,py+r*.9,r*.5,PFW); return true; }
   default: return false; } }

/* ── 맞는 범위 표시(feel.js): 꽉 찬 선으로 두르지 않고 모서리와 토막만 찍는다. 시간이 갈수록 토막이 짧아진다 ── */
function pxFxTele(f,foe,q){ g.globalAlpha=1; const col=foe?'#ff5a6e':'#8fe9ff',dk=foe?'#7a1f33':'#2b6f86',k=1-q*q,th=foe?.11:.08; if(k<=.05) return;
  if(f.k==='circle'){ const n=Math.max(6,Math.min(16,Math.round(f.r*3.2))); for(let i=0;i<n;i++){ const b=i*PFT/n+f.t0,len=PFT/n*.5*k; pfCres(f.x,f.y,f.r+.03,b,b+len,th*1.7,dk); pfCres(f.x,f.y,f.r,b,b+len,th,col); } }
  else if(f.k==='arc'){ const a0=f.a-f.half,a1=f.a+f.half,n=Math.max(3,Math.round(f.half*f.r*1.4)),st=(a1-a0)/n; for(let i=0;i<n;i++){ const b=a0+st*(i+.5-.3*k); pfCres(f.x,f.y,f.r+.03,b,b+st*.6*k,th*1.7,dk); pfCres(f.x,f.y,f.r,b,b+st*.6*k,th,col); }
    for(const t of [a0,a1]){ const c=Math.cos(t),s=Math.sin(t),r0=f.r*(1-.3*k); pfBand(f.x+c*r0,f.y+s*r0,f.x+c*f.r,f.y+s*f.r,th*1.2,dk); pfBand(f.x+c*r0,f.y+s*r0,f.x+c*f.r,f.y+s*f.r,th*.6,col); } }
  else if(f.k==='seg'&&f.x1!==undefined){ const dx=f.x1-f.x0,dy=f.y1-f.y0,L=Math.hypot(dx,dy)||1,nx=dx/L,ny=dy/L,px=-ny*f.w/2,py=nx*f.w/2,c=Math.min(L*.25,.6)*k;
    for(const e of [[f.x0,f.y0,1],[f.x1,f.y1,-1]]) for(const sg of [1,-1]){ const cx=e[0]+px*sg,cy=e[1]+py*sg; pfBand(cx,cy,cx+nx*c*e[2],cy+ny*c*e[2],th*.7,col); pfBand(cx,cy,cx-px*sg*.5*k,cy-py*sg*.5*k,th*.7,col); } } }

/* ── 장판(zoneFx): 도는 속성 색 토막 ── */
function pxFxZone(z,E){ g.globalAlpha=1; const n=3,rot=now*.6; for(let i=0;i<n;i++){ const b=rot+i*PFT/n; pfCres(z.x,z.y,z.r*.94,b,b+PFT/n*.6,.09,E[0]); pfCres(z.x,z.y,z.r*.94-.03,b+.05,b+PFT/n*.3,.04,PFW); } }

/* ── r5: 남은 투사체(사냥개 · 로봇 · 뿌리 · 사슬) · 벽 · 시전 문양의 도트 그림 ── */
/* 글자로 찍은 작은 도트 표: 한 글자 = 한 점. 가운데를 (x,y)에 둔다. fl이면 좌우를 뒤집는다 */
function pfSpr(x,y,rows,pal,fl,big){ const u=(big||1)/PXU,H=rows.length,W=Math.max(...rows.map(r=>r.length)),ox=Math.round((x-W*u/2)*PXU)/PXU,oy=Math.round((y-H*u/2)*PXU)/PXU;
  for(let j=0;j<H;j++){ const r=rows[j]; for(let i=0;i<r.length;i++){ const col=pal[r[i]]; if(!col) continue; g.fillStyle=col; g.fillRect(ox+(fl?W-1-i:i)*u,oy+j*u,u,u); } } }
const PF_DOG=[[
 '..........oo.oo..',
 '.........owwowwo.',
 'oo.......owwwwwwoo',
 'owo......owwwkwwwwo',
 '.owooooooowwwwwwoo',
 '..owwwwwwwwwwwwo..',
 '..occwwwwwwwwwo...',
 '..occcccccccco....',
 '...occo...occo....',
 '...oo......oo.....'],[
 '..........oo.oo..',
 '.........owwowwo.',
 'oo.......owwwwwwoo',
 'owo......owwwkwwwwo',
 '.owooooooowwwwwwoo',
 '..owwwwwwwwwwwwo..',
 '..occwwwwwwwwwo...',
 '..occcccccccco....',
 '.occo.......occo..',
 '.oo...........oo..']];
const PF_BOT=[
 '.....aa.....',
 '.....oo.....',
 '..oooooooo..',
 '.owwwwwwwwo.',
 '.owccwwccwo.',
 '.owccwwccwo.',
 '.owwwwwwwwo.',
 'oowkkkkkkwoo',
 'ocwwwwwwwwco',
 'oooccccccooo',
 '..occccccco.',
 '..oo....oo..'];
/* 뿌리: 시전자 발밑부터 맞은 곳까지 땅을 따라 굽이치는 줄기 · 끝에 돋는 싹 */
function pxFxRoot(p,c1){ const dx=p.x-p.sx,dy=p.y-p.sy,L=Math.hypot(dx,dy)||1,nx=dx/L,ny=dy/L,N=Math.max(2,Math.floor(L*2.5)),sd=(p.t0||0)*7+(p.sx||0)*3,P=[];
  for(let k=0;k<=N;k++){ const u=k/N,s=(k&1?1:-1)*.14*(k<N?1:0)*(k?1:0); P.push([p.sx+dx*u-ny*s,p.sy+dy*u+nx*s,.12+.1*hsh(k+sd)]); }
  for(let k=1;k<=N;k++){ const A=P[k-1],B=P[k]; pfBand(A[0],A[1],B[0],B[1],B[2]+.1,'#3a2614'); }
  for(let k=1;k<=N;k++){ const A=P[k-1],B=P[k]; pfBand(A[0],A[1],B[0],B[1],B[2],'#8a5a2b'); pfBand(A[0],A[1]-B[2]*.25,B[0],B[1]-B[2]*.25,B[2]*.3,'#c49058'); }
  for(let k=1;k<N;k+=2) pfBit(P[k][0],P[k][1],3,'#3a2614');
  const x=p.x,y=p.y,t=((now*6)|0)&1; pfSpike(x,y+.05,x-.28,y-.32-t*.04,.24,'#2d5a1e'); pfSpike(x,y+.05,x+.28,y-.36+t*.04,.24,'#2d5a1e'); pfSpike(x,y,x-.24,y-.3-t*.04,.15,'#6fd36a'); pfSpike(x,y,x+.24,y-.34+t*.04,.15,'#6fd36a'); pfBand(x,y+.08,x,y-.3,.1,'#2d5a1e'); pfBand(x,y+.06,x,y-.26,.05,'#cfe8b0'); }
/* 사슬: 시전자와 투사체를 잇는 고리 줄. 둥근 고리와 옆으로 선 고리가 엇갈린다 */
function pxFxChain(x0,y0,x1,y1,c1){ const dx=x1-x0,dy=y1-y0,L=Math.hypot(dx,dy); if(L<.1) return; const N=Math.max(1,Math.floor(L/.2)),ux=dx/N,uy=dy/N;
  for(let i=0;i<N;i++){ const cx=x0+ux*(i+.5),cy=y0+uy*(i+.5); if(i&1){ pfBand(cx-ux*.6,cy-uy*.6,cx+ux*.6,cy+uy*.6,.11,'#262a36'); pfBand(cx-ux*.5,cy-uy*.5,cx+ux*.5,cy+uy*.5,.05,'#c9d2e0'); } else { pfRing(cx,cy,.12,.04,'#262a36'); pfRing(cx,cy,.095,.055,i%4?'#c9d2e0':c1); } } }
/* 벽: 팀 색 벽돌을 쌓는다(테는 어두운 색 · 맨 윗줄은 밝은 색). 빛이 벽돌을 한 칸씩 훑고 지나간다 */
const pfHex=rgb=>'#'+rgb.split(',').map(v=>(+v).toString(16).padStart(2,'0')).join('');
function pxFxWall(w){ const sn=v=>Math.round(v*PXU)/PXU,x0=sn(w.x0),y0=sn(w.y0),x1=sn(w.x1),y1=sn(w.y1),W=x1-x0,H=y1-y0,u=1/PXU; if(W<=0||H<=0) return;
  const base=pfHex(TC[w.team]||'200,200,200'),dk=pfSh(base,.35),md=pfSh(base,.7),lt=pfSh(base,1.25),bw=.5,bh=.25,rows=Math.max(1,Math.round(H/bh)),rh=H/rows,cols=Math.max(1,Math.round(W/bw)),cw=W/cols,sweep=((now*9)|0)%(cols+rows+6);
  g.fillStyle=dk; g.fillRect(x0,y0,W,H);
  for(let j=0;j<rows;j++){ const off=j&1?cw/2:0; for(let i=-1;i<cols;i++){ let bx=x0+off+i*cw,bx1=bx+cw; bx=Math.max(x0,bx); bx1=Math.min(x1,bx1); if(bx1-bx<u*2) continue; const by=y0+j*rh,hot=(i+j)===sweep||(i+j)===sweep-1;
    g.fillStyle=hot?PFW:j===0?lt:md; g.fillRect(sn(bx)+u,sn(by)+u,sn(bx1-bx)-u*2,sn(rh)-u*2); if(!hot){ g.fillStyle=lt; g.fillRect(sn(bx)+u,sn(by)+u,sn(bx1-bx)-u*2,u); } } }
  g.fillStyle=dk; g.fillRect(x0,y0,W,u); g.fillRect(x0,y1-u,W,u); g.fillRect(x0,y0,u,H); g.fillRect(x1-u,y0,u,H); }
/* 시전 문양: 끊긴 도트 고리 두 겹과 별 모양 점. 흐려지지 않고 바깥부터 깎여 나간다(바닥에 눕힌 모양이라 세로를 눌러 그린다) */
function pfSeg(ro,ri,a0,a1,col){ g.fillStyle=col; g.beginPath(); g.arc(0,0,ro,a0,a1); g.arc(0,0,ri,a1,a0,true); g.closePath(); g.fill(); }
function pxFxSigil(r,q){ const x=r.e.x,y=r.e.y+.15,R=(r.ult?2.3:1.5)*(.6+.4*Math.min(1,q*3)),rot=now*2.2,dk=pfSh(r.c,.45),o1=1-pfCl((q-.5)/.3,0,1),o2=1-pfCl((q-.68)/.3,0,1),n=r.ult?8:6,th=.13;
  g.save(); g.globalCompositeOperation='source-over'; g.globalAlpha=1; g.translate(x,y); g.scale(1,.46);
  const ring=(rr,cnt,show,sp,col,gap)=>{ const m=Math.ceil(cnt*show); for(let j=0;j<m;j++){ const b=sp+j*PFT/cnt; pfSeg(rr+th*.6,rr-th*.6,b,b+PFT/cnt*gap,dk); pfSeg(rr+th*.3,rr-th*.3,b+.03,b+PFT/cnt*gap-.03,col); } };
  if(o1>0) ring(R,r.ult?16:12,o1,rot,r.c,.62);
  if(o2>0){ ring(R*.7,n,o2,-rot*1.3,PFW,.5); const m=Math.ceil(n*o2); for(let j=0;j<m;j++){ const an=-rot*1.3+(j+.75)*PFT/n,sx=Math.cos(an)*R*.86,sy=Math.sin(an)*R*.86,s=.16*o2+.05; g.fillStyle=dk; g.beginPath(); for(let k=0;k<8;k++){ const t=k*Math.PI/4,rr=k&1?s*.45:s*1.35; g.lineTo(sx+Math.cos(t)*rr,sy+Math.sin(t)*rr*2); } g.closePath(); g.fill(); g.fillStyle=k2(r); g.beginPath(); for(let k=0;k<8;k++){ const t=k*Math.PI/4,rr=k&1?s*.25:s; g.lineTo(sx+Math.cos(t)*rr,sy+Math.sin(t)*rr*2); } g.closePath(); g.fill(); } }
  g.restore(); }
const k2=r=>r.c2&&r.c2[0]==='#'?r.c2:PFW;
