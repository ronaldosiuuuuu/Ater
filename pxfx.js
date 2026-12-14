"use strict";
/* 스킬 효과의 도트 그림(r3). fxs.js 바로 뒤에 읽는다. 도트 화면(PXS.live)일 때 fxs.js의 drawFx가 모양을 고르기 직전에 여기를 먼저 부른다.
   그리는 법: 반투명 · 번짐 없이 꽉 찬 덩어리로. 흰 몸 + 속성 색 그림자 + 어두운 속성 색, 사라질 때는 흐려지지 않고 가늘어지며 깎여 나간다.
   돌려주는 값: true = 여기서 다 그렸다 · false = 옛 그림에 맡긴다(오래 남는 장판 · 손대지 않은 모양).
   난수는 쓰지 않는다(흔들림은 hsh). 옛 그림이 난수를 쓰던 곳은 같은 차례로 그대로 둔다(부채꼴 blast는 fxs.js의 fxBlastPuff · 직선 rail은 옛 그림) */
const PFW='#ffffff',PFT=6.2832;
const pfOn=()=>typeof PXS!=='undefined'&&!!PXS&&PXS.live;
const pfSh=(c,k)=>typeof pxShade==='function'&&c[0]==='#'&&c.length===7?pxShade(c,k):c;
const pfCl=(v,a,b)=>v<a?a:v>b?b:v;
/* 두 값의 Math.hypot과 똑같은 값(브라우저가 쓰는 셈을 그대로 옮겼다 · 굽는 칸마다 부르니 훨씬 가볍게) */
const pfHy=(x,y)=>{ const ax=x<0?-x:x,ay=y<0?-y:y,m=ax>ay?ax:ay; if(m===0) return 0; if(m===Infinity||ax!==ax||ay!==ay) return Math.hypot(x,y); const a=ax/m,b=ay/m; return Math.sqrt(a*a+b*b)*m; };
/* 굽힌 그림 찍기(pfLitDraw와 같은 자리 · 같은 점). ri = 가운데에서 이 반지름 안은 비어 있다(고리): 빈 속 네모를 빼고 네 토막으로 옮겨 층에 옮기는 넓이를 줄인다 */
function pfDraw(cv,x,y,ri){ if(!cv) return; const W=cv.width,H=cv.height,h=ri>0?Math.floor(ri/1.4143):0; if(h<8||(W&1)||(H&1)){ pfLitDraw(cv,x,y); return; }
  const u=1/PXU,sm=g.imageSmoothingEnabled,X=Math.round(x*PXU-W/2),Y=Math.round(y*PXU-H/2),a=W/2-h,c=H/2-h,R=[[0,0,W,c],[0,c+2*h,W,H-c-2*h],[0,c,a,2*h],[a+2*h,c,W-a-2*h,2*h]]; g.imageSmoothingEnabled=false;
  for(const r of R) if(r[2]>0&&r[3]>0) g.drawImage(cv,r[0],r[1],r[2],r[3],(X+r[0])*u,(Y+r[1])*u,r[2]*u,r[3]*u); g.imageSmoothingEnabled=sm; }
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
function pfSpike(x0,y0,x1,y1,w,col){ const dx=x1-x0,dy=y1-y0,L=pfHy(dx,dy)||1,px=-dy/L*w/2,py=dx/L*w/2,mx=x0+dx*.3,my=y0+dy*.3; g.fillStyle=col; g.beginPath(); g.moveTo(x0,y0); g.lineTo(mx+px,my+py); g.lineTo(x1,y1); g.lineTo(mx-px,my-py); g.closePath(); g.fill(); }
function pfBand(x0,y0,x1,y1,w,col){ const dx=x1-x0,dy=y1-y0,L=pfHy(dx,dy)||1,px=-dy/L*w/2,py=dx/L*w/2; g.fillStyle=col; g.beginPath(); g.moveTo(x0+px,y0+py); g.lineTo(x1+px,y1+py); g.lineTo(x1-px,y1-py); g.lineTo(x0-px,y0-py); g.closePath(); g.fill(); }
/* 지그재그 띠(번개 · 균열) */
function pfZig(x0,y0,x1,y1,w,amp,n,seed,col){ const dx=x1-x0,dy=y1-y0,L=pfHy(dx,dy)||1,px=-dy/L,py=dx/L,P=[]; for(let i=0;i<=n;i++){ const u=i/n,o=i&&i<n?(hsh(i+seed)-.5)*2*amp:0; P.push([x0+dx*u+px*o,y0+dy*u+py*o,w*(1-u*.6)/2]); }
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

/* ── 부채꼴 ── (A: 빛 계산 도트. 모양 · 면의 방향 · 재질을 칸마다 정하고 명암은 pxlit.js가 셈한다.
   한 이펙트는 6장(pfaFr)으로 끊어 움직이고, 장마다 한 번 굽혀 둔다(열쇠 = 모양 · 반지름 · 폭 · 방향 32칸 · 휘두른 쪽 · 장 · 색).
   사라질 때는 꼬리부터 3점 덩어리로 깎인다. 난수는 쓰지 않는다(흔들림은 hsh) */
const PFA_N=6,pfaFr=(q,n)=>Math.min((n||PFA_N)-1,Math.max(0,Math.floor(q*(n||PFA_N))));
/* 덩어리 깎기: cs점 칸마다 hsh < amt면 비운다 */
/* 칸은 줄 차례로 훑으니 바로 앞 칸과 같은 덩어리면 hsh 값을 다시 셈하지 않는다(같은 값) */
let pfaEk=NaN,pfaEv=0;
const pfaE=(X,Y,amt,sd,cs)=>{ if(!(amt>0)) return false; const k=Math.floor(X/cs)*57.31+Math.floor(Y/cs)*131.7+sd; if(k!==pfaEk){ pfaEk=k; pfaEv=hsh(k); } return pfaEv<amt; };
/* hsh(정수 칸 번호 + sd) 꼴의 값을 sd마다 모아 둔다(날 테 · 빛줄 굵기 · 불길 가장자리의 흔들림 · 같은 값) */
const pfaHM=new Map();
const pfaHs=(k,sd)=>{ let a=pfaHM.get(sd); if(!a){ if(pfaHM.size>256) pfaHM.clear(); a=[]; pfaHM.set(sd,a); } let v=a[k]; if(v===undefined){ v=hsh(k+sd); a[k]=v; } return v; };
/* 불혀 높이 hsh(혀 번호 × 7.3 + sd + 장 × .5)를 혀 번호마다 한 번만(같은 값) */
const pfaHv=(H,tj,sd,fr)=>{ let v=H.get(tj); if(v===undefined){ v=hsh(tj*7.3+sd+fr*.5); H.set(tj,v); } return v; };
/* 굽혀 그리기: (ax,ay) = 층 도트 기준점, 상자 [x0,y0)–[x1,y1)는 기준점에서 잰 도트, fn(X,Y)는 기준점에서 잰 칸 가운데 */
function pfaPut(key,ax,ay,x0,y0,x1,y1,fn,R){ x0=Math.floor(x0); y0=Math.floor(y0); x1=Math.ceil(x1); y1=Math.ceil(y1); const W=Math.max(1,x1-x0),H=Math.max(1,y1-y0),cx=x0+W/2,cy=y0+H/2;
  pfDraw(pfLit(key+'|'+x0+','+y0+','+W+','+H,W,H,(x,y)=>fn(x+cx,y+cy),R),(ax+cx)/PXU,(ay+cy)/PXU); }
/* 부채꼴(가운데 a · 반각 half)의 정확한 상자: 두 끝과 그 사이의 동서남북 꼭짓점. m = 남길 칸 */
function pfArcBB(Ro,Ri,a,half,m){ const T=[a-half,a+half]; for(let k=-12;k<=12;k++){ const t=k*Math.PI/2; if(t>a-half&&t<a+half) T.push(t); } let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(const t of T){ const c=Math.cos(t),s=Math.sin(t); for(const r of [Ro,Ri]){ const X=c*r,Y=s*r; if(X<x0) x0=X; if(X>x1) x1=X; if(Y<y0) y0=Y; if(Y>y1) y1=Y; } } return [x0-m,y0-m,x1+m,y1+m]; }
/* 부채꼴 상자: 바깥 · 안쪽 반지름의 호를 훑는다 */
function pfaArcBox(Ro,Ri,b0,dir,span,m){ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(let k=0;k<=24;k++){ const t=b0+dir*span*k/24,c=Math.cos(t),s=Math.sin(t); for(const rr of [Ro,Ri]){ const X=c*rr,Y=s*rr; x0=Math.min(x0,X); x1=Math.max(x1,X); y0=Math.min(y0,Y); y1=Math.max(y1,Y); } } m=m||3; return [x0-m,y0-m,x1+m,y1+m]; }
/* 휘두른 각: b0에서 dir 쪽으로 잰 0~1 */
const pfaU=(X,Y,b0,dir,span)=>{ let d=(Math.atan2(Y,X)-b0)*dir; d-=Math.floor(d/PFT)*PFT; return d/span; };
/* 날 한 자루: 바깥 테가 날(가장 밝다) · 가운데가 등(마루) · 안쪽은 안으로 기운 면. 굵기는 앞쪽(머리)에서 가장 두껍고 두 끝은 뾰족하다 */
const PFA_SL={h:[.4,.8,1,1,1,1],t:[0,0,0,.22,.5,.76],k:[.8,1,1,.82,.62,.42],e:[0,0,0,.1,.32,.58],hot:[1,1,1,.5,0,0]};
function pfaBlade(X,Y,R,T,b0,dir,span,fr,F,pw,sd){ const rho=pfHy(X,Y); if(rho>R+.5||rho<R-T-1||rho<R-1-T*F.k[fr]) return null; /* 이 장의 가장 두꺼운 날보다 안쪽은 각도를 셈하지 않아도 빈칸 */ const u=pfaU(X,Y,b0,dir,span),head=F.h[fr],tail=F.t[fr]; if(u>head||u<tail) return null;
  const uu=(u-tail)/Math.max(.001,head-tail),th=T*F.k[fr]*Math.pow(Math.sin(Math.PI*Math.pow(uu,pw)),.55),Ro=R-(uu<.7&&pfaHs(Math.floor(u*span*R/3),sd)>.78?1:0); if(th<1.2||rho>Ro||rho<Ro-th) return null;
  if(pfaE(X,Y,F.e[fr]*(1.3-uu),sd,3)) return null;
  const s01=(rho-(Ro-th))/th,nr=pfCl((s01-.55)*1.9,-.95,.95),cs=X/(rho||1),sn=Y/(rho||1),hot=F.hot[fr];
  if(hot&&Ro-rho<(uu>.55&&th>5?2.4:1.4)&&uu>.25+.45*(1-hot)) return {m:0,e:1};
  return {m:0,nx:cs*nr,ny:sn*nr,s:(s01<.22&&th>3.5?-1:0)+(uu<.18?-.6:0)}; }
/* 튀는 조각(2점 덩어리): 미리 정한 자리 목록 */
function pfaBit(X,Y,B){ for(const b of B) if(X>=b[0]&&X<b[0]+b[2]&&Y>=b[1]&&Y<b[1]+b[2]) return b[3]?{m:0,e:1}:{m:0,s:b[4]||0}; return null; }
function pfaTipBits(R,b0,dir,span,fr,n,sd){ const B=[]; if(fr<2||fr>4) return B; for(let j=0;j<n;j++){ const t=b0+dir*span*(1-.3*hsh(j+sd)),d=R*(1.02+.12*hsh(j*3+sd)*(fr-1)); B.push([Math.round(Math.cos(t)*d),Math.round(Math.sin(t)*d),2,j&1,0]); } return B; }
/* 별(면이 나뉜 뿔): 뿔마다 두 면이 바깥 · 옆을 향한다 */
function pfaStar(X,Y,ro,ri,n,rot){ const rho=pfHy(X,Y); if(rho>ro+.5) return null; let t=(Math.atan2(Y,X)-rot)/PFT*n; t-=Math.floor(t); const tri=1-Math.abs(t*2-1),lim=ri+(ro-ri)*tri*tri; if(rho>lim) return null;
  const cs=X/(rho||1),sn=Y/(rho||1),sg=t<.5?1:-1,k=rho/(ro||1); return {nx:cs*.55*k-sn*sg*.55,ny:sn*.55*k+cs*sg*.55,k}; }
function pxFxArc(f,st,q,a){ g.globalAlpha=1; const {v,c1,c2}=st,r=f.r,thin=!!f.thin,dir=(f.sw||0)<0?-1:1,fr=pfaFr(q),
    ab=Math.round(f.a/PFT*32),an=ab*PFT/32,hb=Math.round(f.half*20)/20,span=hb*2,b0=an-hb*dir,ax=Math.round(f.x*PXU),ay=Math.round(f.y*PXU),RP=Math.round(r*PXU/5)*5,
    R1=pfRamp(c1,4),K='pa|'+v+'|'+(thin?1:0)+'|'+RP+'|'+hb+'|'+ab+'|'+dir+'|'+fr+'|'+c1+'|'+c2,sd=ab*7+RP;
  switch(v){
   case 'claw': { const T=RP*(thin?.13:.18),Rs=[.62,.81,1].map(k=>Math.round(RP*k)),bx=pfaArcBox(RP+1,RP*.62-T-1,b0,dir,span);
     pfaPut(K,ax,ay,bx[0],bx[1],bx[2],bx[3],(X,Y)=>{ for(let j=0;j<3;j++){ const fj=fr-j; if(fj<0) continue; const p=pfaBlade(X,Y,Rs[j],T,b0+dir*.06*j,dir,span*.94,fj,PFA_SL,1.5,sd+j*11); if(p) return p; } return null; },[R1]); return true; }
   case 'scythe': { const T=RP*(thin?.2:.36),F={h:[.45,.85,1,1,1,1],t:[0,0,.04,.3,.56,.8],k:[.85,1,1,.85,.65,.45],e:[0,0,0,.1,.3,.55],hot:[1,1,.8,.3,0,0]},bx=pfaArcBox(RP+3,RP-T-2,b0,dir,span),B=pfaTipBits(RP,b0,dir,span,fr,4,sd),R2=pfRamp(pfSh(c1,.62),3);
     pfaPut(K,ax,ay,bx[0],bx[1],bx[2],bx[3],(X,Y)=>{ const b=pfaBit(X,Y,B); if(b) return b; const p=pfaBlade(X,Y,RP,T,b0,dir,span,fr,F,2.1,sd); if(p) return p;
       /* 날 뒤로 끌리는 어두운 자국(한 장 늦게 따라온다) */ if(fr<=3){ const q2=pfaBlade(X,Y,RP+2,T*.75,b0,dir,span,Math.max(0,fr-1),F,2.1,sd+5); if(q2) return {m:1,nx:q2.nx,ny:q2.ny,s:-.4}; } return null; },[R1,R2]); return true; }
   case 'spray': case 'fan': { const n=v==='fan'?5:8,Wb=(v==='fan'?5:7)*(r>3.5?1.2:1),r1=RP*[.35,.7,1,1,1,1][fr],r0=RP*[0,0,.12,.42,.66,.84][fr],wk=[.9,1,1,.8,.62,.42][fr],T=[];
     for(let j=0;j<n;j++){ const t=b0+dir*span*(j+.5)/n+(hsh(j+3.1)-.5)*.08; T.push([Math.cos(t),Math.sin(t),j]); }
     const mz=fr<2?[Math.cos(an)*16,Math.sin(an)*16,fr?6:9]:null,bx=pfaArcBox(r1+4,0,b0,dir,span,5);
     pfaPut(K,ax,ay,bx[0],bx[1],bx[2],bx[3],(X,Y)=>{ if(mz){ const s=pfaStar(X-mz[0],Y-mz[1],mz[2],mz[2]*.4,5,an); if(s) return s.k<.3?{m:0,e:1}:{m:0,nx:s.nx,ny:s.ny}; }
       for(const sp of T){ const al=X*sp[0]+Y*sp[1]; if(al<r0||al>r1) continue; const c=-X*sp[1]+Y*sp[0],uu=(al-r0)/Math.max(1,r1-r0),hw=Wb*wk*.5*Math.pow(1-uu,.6)*(fr<3?Math.min(1,uu*4+.35):1); if(Math.abs(c)>hw||hw<.7) continue;
         if(pfaE(X,Y,(fr-2)*.18*(1.2-uu),sd+sp[2],2)) continue; const cn=pfCl(c/Math.max(1,hw),-1,1)*.85;
         if(fr>=1&&fr<=2&&uu>.7&&Math.abs(c)<.9) return {m:0,e:1}; return {m:0,nx:-sp[1]*cn,ny:sp[0]*cn,s:sp[2]&1?-1:0}; } return null; },[R1]); return true; }
   case 'blast': { /* 불길: 좁은 아가리에서 부채꼴로 퍼지는 불혀. 속은 뜨거워 스스로 빛나고(앞 장만) · 가운데 몸은 둥근 덩어리처럼 빛을 받고 · 혀끝은 어둡게 핥는다.
       불혀는 장마다 옆으로 밀려 일렁이고, 식으면서 아가리 쪽부터 비고 끝에는 연기 덩어리가 솟아 3점 덩어리로 깎인다 */
     const rr=RP*[.42,.78,1,1,1,.95][fr],in0=rr*[0,0,.05,.2,.45,.7][fr],ero=[0,0,0,.06,.2,.42][fr],cool=[0,0,.06,.18,.4,.6][fr],R2=pfRamp(c2,3),R3=pfRamp('#4f4560',3),
       Nt=Math.max(3,Math.round(hb*rr/6)),ph=fr*.37,psx=-Math.sin(an),psy=Math.cos(an),bx=pfaArcBox(rr*1.12+4,0,an-hb*1.25,1,hb*2.5,10),SM=[],EB=[],HV=new Map();
     if(fr>=4) for(let j=0;j<3;j++){ const t=an+hb*((j+.5)/3*2-1)*.6,d=rr*(.8+.14*hsh(j+sd)),rs=RP*.08+2.5+hsh(j*5+sd)*1.6+(fr-4)*1.2; SM.push([Math.cos(t)*d,Math.sin(t)*d-(fr-4)*3-2,rs]); }
     if(fr>=1&&fr<=4) for(let j=0;j<5;j++){ const t=an+hb*(hsh(j*3+sd+1)*2-1)*.85,d=rr*(1.02+.07*fr*hsh(j*7+sd)); EB.push([Math.round(Math.cos(t)*d),Math.round(Math.sin(t)*d)-fr,j&1?2:3]); }
     pfaPut(K,ax,ay,bx[0],bx[1]-12,bx[2],bx[3],(X,Y)=>{
       for(const s of SM){ const dx=X-s[0],dy=Y-s[1],d=pfHy(dx,dy); if(d>s[2]) continue; if(fr>=5&&d>s[2]*.4&&pfaE(X,Y,.3,sd+3,4)) return null; return {m:2,nx:dx/s[2]*.85,ny:dy/s[2]*.85}; }
       for(const b of EB) if(X>=b[0]&&X<b[0]+b[2]&&Y>=b[1]&&Y<b[1]+b[2]) return fr<=2?{m:1,s:3}:{m:0,s:1};
       const rho=pfHy(X,Y); if(rho>rr*1.12||rho<in0) return null; let dd=Math.atan2(Y,X)-an; dd-=Math.round(dd/PFT)*PFT; const ang=dd/hb,wl=Math.min(1,.28+rho/(rr*.42)),aa=Math.abs(ang)/wl;
       if(aa>1+.14*(pfaHs(Math.floor(rho/5),sd+fr*3)-.5)) return null;
       const t=(ang*.5+.5)*Nt+ph+rho/rr*.4,tj=Math.floor(t),tc=(t-tj)*2-1,pk=Math.pow(1-Math.abs(tc),1.3),hv=.5+.5*pfaHv(HV,tj,sd,fr),E=rr*(.72+.3*hv*pk)*(1-.22*Math.max(0,aa-.55));
       if(rho>E) return null; if(ero&&pfaE(X,Y,ero*(.4+rho/rr),sd,3)) return null;
       const heat=(1-rho/E)*.7+(1-aa)*.3-cool,ed=pfCl((rho-(E-6))/6,0,1)*.7,rx=X/(rho||1),ry=Y/(rho||1),lat=ang*.55+tc*.35*pk;
       if(heat>.6&&fr<=2) return {m:1,e:1};
       const nx=psx*lat+rx*ed,ny=psy*lat+ry*ed; if(heat>.36) return {m:1,nx,ny};
       return {m:0,nx,ny,s:(E-rho<2.2?-1:0)+(fr>=4?-.5:0)}; },[R1,R2,R3]);
     fxBlastPuff(f,st,r*ease(pfCl(q*2,0,1)),3); return true; }
   case 'punch': { /* 주먹: 맞는 자리의 면이 나뉜 별 섬광 → 주먹 쪽으로 퍼지는 굵은 충격파 두 겹(단면이 둥근 띠). 흩어지지 않고 양 끝부터 짧아지며 가늘어진다 */
     const d=(CFG.reach*.3+ease(Math.min(1,(fr+.5)/PFA_N*2))*.5)*PXU,px=Math.round(Math.cos(an)*d),py=Math.round(Math.sin(an)*d),ro=[8,13,14,10,0,0][fr],
       W2=[[0,0,0],[9,4.6,1.1],[12,4.2,1.05],[15,3.6,.92],[18,3,.72],[20,2.4,.48]][fr],R2=pfRamp(c2,3),K2='pa|punch2|'+ab+'|'+fr+'|'+c1+'|'+c2;
     pfaPut(K2,ax+px,ay+py,-24,-24,24,24,(X,Y)=>{ if(ro){ const s=pfaStar(X,Y,ro,ro*.42,6,an+.26); if(s){ if(s.k<.34&&fr<=2) return {m:1,e:1}; if(fr>=3&&s.k<.4) return null; return {m:fr<2?1:0,nx:s.nx,ny:s.ny}; } }
       if(W2[0]){ const rho=pfHy(X,Y); let dd=Math.atan2(Y,X)-an; dd-=Math.round(dd/PFT)*PFT; const w=Math.abs(dd);
         for(let i=0;i<(fr>=2?2:1);i++){ const sR=W2[0]*(i?.62:1),sT=W2[1]*(i?.7:1),wA=W2[2]*(i?.8:1); if(rho>sR||rho<sR-sT||w>wA) continue; const s01=(rho-sR+sT)/sT,nr=(s01-.5)*1.5,tp=wA-w<.12;
           if(fr<=2&&s01>.6&&w<wA*.45) return {m:0,e:1}; return {m:i&&fr<3?1:0,nx:X/rho*nr,ny:Y/rho*nr,s:tp?-1:0}; } } return null; },[R1,R2]); return true; }
   default: { const R=Math.round(RP*(thin?.86:.97)),T=RP*(thin?.32:v==='cut'?.4:.48),bx=pfaArcBox(R+4,R-T-2,b0,dir,span),B=pfaTipBits(R,b0,dir,span,fr,thin?3:5,sd),R2=pfRamp(pfSh(c1,.62),3),gh=!thin&&fr>=1&&fr<=3;
     pfaPut(K,ax,ay,bx[0],bx[1],bx[2],bx[3],(X,Y)=>{ const p=pfaBit(X,Y,B)||pfaBlade(X,Y,R,T,b0,dir,span,fr,PFA_SL,1.45,sd); if(p||!gh) return p;
       /* 한 장 늦게 따라오는 어두운 자국: 휘두른 길을 남긴다 */ const q2=pfaBlade(X,Y,R+2,T*.8,b0,dir,span,fr-1,PFA_SL,1.45,sd+5); return q2?{m:1,nx:q2.nx,ny:q2.ny,s:-.4}:null; },[R1,R2]); return true; } } }

/* ── 원 ── */
/* B(원 · 장판 · 시전 문양 · 예고): 이펙트마다 「모양 · 면의 방향 · 재질」만 정하고 빛은 pfLit가 셈한다(왼쪽 위 앞의 빛).
   시간은 몇 단계로 끊어 멈춰 서고(부드럽게 미끄러지지 않는다), 사라질 때는 두 점 덩어리로 깎여 나간다.
   굽힌 그림의 열쇠에는 갈래 · 크기(0.25칸) · 단계 · 각도 칸 · 색이 들어간다. 난수는 쓰지 않는다(흔들림은 pfbH). */
const pfbH=(a,b,s)=>{ let h=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+Math.imul(s|0,362437)+1442695)>>>0; h=Math.imul(h^(h>>>13),1274126177)>>>0; return ((h^(h>>>16))>>>0)/4294967296; };
const pfbF=(q,n)=>Math.max(0,Math.min(n-1,Math.floor(q*n)));
const pfbP=r=>Math.max(8,Math.round(Math.min(r,7)*4)*PXU/4);
const pfbA=(a,per,n)=>(((Math.round(a/(per/n)))%n)+n)%n;
const pfbW=t=>t-PFT*Math.round(t/PFT);
/* 깎임: 세 점 칸 단위로 lev만큼 비운다(낱점이 아니라 덩어리로 사라진다) */
const pfbGone=(x,y,lev,s)=>lev>0&&pfbH(Math.floor(x/3)+911,Math.floor(y/3)+577,s)<lev;
const pfbM=(c1,c2)=>[pfRamp(c1,4),pfRamp(pfSh(c1,.5),3),pfRamp(c2&&c2[0]==='#'?c2:PFW,3)];
/* 둥근 조각: 공 모양으로 빛을 받는 작은 덩어리(파편 · 돌 부스러기) */
function pfbChunk(C,x,y){ for(const c of C){ const dx=x-c[0],dy=y-c[1],h=c[2]/2; if(dx>-h&&dx<h&&dy>-h&&dy<h) return {m:c[3],nx:dx/h*.8,ny:dy/h*.8}; } return null; }
function pfbChunks(n,r0,r1,sz,s,m,ya){ const C=[]; for(let i=0;i<n;i++){ const t=pfbH(i,3,s)*PFT,d=r0+(r1-r0)*pfbH(i,7,s); C.push([Math.round(Math.cos(t)*d),Math.round(Math.sin(t)*d*(ya||1)),sz+(pfbH(i,9,s)<.3?1:0),i%3?m:1]); } return C; }
/* 터지는 덩어리: 별 모양 테(흔들린 가장자리) · 공의 면 → 가운데가 뚫리면 고리(도넛)의 면. 처음 두 단계만 속이 스스로 빛난다 */
function pfbBoom(x,y,r,q,c1,c2,s0,deb){ const N=7,fi=pfbF(q,N),qq=(fi+.5)/N,Rp=pfbP(r),sb=Math.floor(pfbH(s0|0,1,5)*3),rr=Rp*ease(pfCl(qq*2.4,0,1)),hole=rr*pfCl((qq-.28)/.6,0,1.02),cR=hole>0?(hole+rr*1.06)/2:0,sp=Math.max(2,rr*1.06-cR),lev=fi>=N-2?(fi-N+3)*.3:0,
    C=deb?pfbChunks(8,rr*.9+qq*Rp*.25,rr*1.05+qq*Rp*.45,2,sb*7+3,0):[],Wd=pfbCrop(Math.ceil(Rp*1.6)*2+4,rr*1.21+1,fi<N-1?C:null),
    /* 굽는 동안 한 번만: 테의 들쭉날쭉(18칸) · 구멍 테의 흔들림(27칸). 칸마다 셈하던 값과 같다 */ PR=[],HJ=[]; for(let k=0;k<18;k++) PR.push(k&1?.86:1.08+.12*pfbH(k,sb,11)); for(let k=0;k<28;k++) HJ.push(pfbH(k,5,sb)); const rin=rr*.86-1.5-1e-6;
  pfDraw(pfLit('bB'+Rp+'|'+fi+'|'+sb+'|'+(deb?1:0)+c1,Wd,Wd,(px,py)=>{ const d=Math.sqrt(px*px+py*py); if(d>rr*.85&&fi<N-1){ const ch=pfbChunk(C,px,py); if(ch) return ch; } if(d>rr*1.21+1||d<hole*.85) return null;
    /* 테(가장 안쪽 .86)와 구멍 흔들림(1.11배 안)에서 떨어진 속은 각도를 셈하지 않아도 답이 같다 */ let ro=0; const inner=d<rin&&(hole<=0||d>=hole*1.12);
    if(!inner){ const th=Math.atan2(py,px),u=(th+Math.PI)/PFT*18,j=Math.floor(u)%18,fr=u-Math.floor(u); ro=rr*(PR[j]*(1-fr)+PR[(j+1)%18]*fr);
      if(d>ro) return null; if(hole>0&&d<hole*(1+(HJ[Math.floor(u*1.5)]-.5)*.22)) return null; } if(pfbGone(px,py,lev,sb)) return null;
    if(fi<=1&&d<rr*.34) return {m:0,e:1}; const t=pfCl((d-cR)/sp,-1,1); return {m:!inner&&d>ro-1.5?1:0,nx:px/(d||1)*t*.9,ny:py/(d||1)*t*.9}; },pfbM(c1,c2)),x,y); }
/* 굽는 칸 줄이기: 실제로 칠하는 반지름(원 r0 · 조각 C) 밖은 비어 있으니 두 점을 남기고 잘라 낸다. 짝수 너비를 지키고 가운데가 그대로라 찍히는 자리 · 모양이 같다 */
function pfbCrop(W0,r0,C){ let m=r0; if(C) for(const c of C){ const e=Math.max(Math.abs(c[0]),Math.abs(c[1]))+c[2]/2; if(e>m) m=e; } return Math.min(W0,2*Math.ceil(m)+6); }
/* 조각들이 놓인 거리의 띠(제곱): 이 띠 밖의 칸은 조각을 훑지 않는다 */
function pfbRing(C){ let a=1e9,b=-1; for(const c of C){ const h=c[2]/2,dc=Math.sqrt(c[0]*c[0]+c[1]*c[1]),r0=Math.max(0,dc-h*1.415-.01),r1=dc+h*1.415+.01; if(r0<a) a=r0; if(r1>b) b=r1; } return [a*a,b*b]; }
/* 도넛 고리 한 바퀴(또는 토막): 면은 고리의 단면을 따라 돈다 */
function pfbTorus(px,py,R,hw){ const d=Math.sqrt(px*px+py*py),t=(d-R)/hw; if(t<-1||t>1) return null; return [px/(d||1)*t*.88,py/(d||1)*t*.88,t,d]; }
/* 칼 모양(떨어지는 큰 칼 · 심판의 검): 가운데 마루를 두고 양쪽 면이 비스듬히 선다 */
function pfbSword(key,L,gw,c1,c2,lev){ const bl=Math.round(L*PXU),W=Math.round(gw*PXU)+6,H=bl+18; lev=lev||0;
  return pfLit('bS'+key+bl+'|'+W+'|'+lev+c1,W,H,(px,py)=>{ if(pfbGone(px,py,lev,5)) return null; const y=py+H/2; /* 0 = 칼끝(아래) 기준으로 위로 */ const fromTip=H-y;
    if(fromTip<bl){ const hw=fromTip<9?Math.max(.5,fromTip*.55):Math.max(2,5-fromTip/bl*1.2); if(Math.abs(px)>hw) return null; if(Math.abs(px)<.6) return {m:2,s:1,nx:0,ny:-.2}; return {m:0,nx:Math.sign(px)*.72,ny:-.1}; }
    if(fromTip<bl+4){ if(Math.abs(px)>W/2-1) return null; return {m:1,nx:0,ny:(fromTip-bl-2)/2*-.8}; }
    if(fromTip<bl+13){ if(Math.abs(px)>1.6) return null; return {m:1,nx:px/2,ny:0}; }
    if(fromTip<bl+18){ const dy=fromTip-bl-15.5; if(px*px+dy*dy>6.5) return null; return {m:2,nx:px/3,ny:-dy/3}; } return null; },pfbM(c1,c2)); }
function pxFxCircle(f,st,q,a){ g.globalAlpha=1; const {v,c1,c2}=st,r=f.r,x=f.x,y=f.y,sd=f.t0*13,Rp=pfbP(r),M=pfbM(c1,c2),sb=Math.floor(pfbH(Math.floor(f.t0*61),2,3)*4),Wd=Math.ceil(Rp*1.12)*2+6;
  switch(v){
   case 'spin': { /* 도는 칼날: 앞날이 두껍고 꼬리로 가늘어지는 초승달. 바깥 날은 바깥을, 안쪽 날은 안쪽을 본다(마루) */
     const N=6,fi=pfbF(q,N),qq=(fi+.5)/N,n=r>2.2?3:2,per=PFT/n,off=pfbA(q*PFT*1.1+sd,per,24/n)*PFT/24,len=per*.86*pfCl(qq*4,.2,1),th=Math.max(3,Rp*.36*(1-qq*.45)),cut=fi>=N-2?(fi-N+3)*.3:0;
     pfDraw(pfLit('bsp'+Rp+'|'+n+'|'+fi+'|'+Math.round(off*100)+c1,pfbCrop(Wd,Rp+.5,null),pfbCrop(Wd,Rp+.5,null),(px,py)=>{ const d=Math.sqrt(px*px+py*py); if(d>Rp||d<Rp-th) return null; /* 날 두께(th)를 벗어나면 아래 t가 0~1 밖이라 어차피 빈칸 */ let rel=(Math.atan2(py,px)-off)%per; if(rel<0) rel+=per; const u=rel/len; if(u>1) return null;
       if(u<cut) return null; const tk=th*Math.pow(u,.6)*Math.min(1,(1-u)*6+.2),t=(Rp-d)/tk; if(t<0||t>1||tk<.8) return null; const ox=px/d,oy=py/d;
       if(u>.86&&t<.3&&fi<4) return {m:0,e:1}; return t<.42?{m:u<.22?1:0,nx:ox*.75,ny:oy*.75}:{m:u<.22?1:0,nx:-ox*.5,ny:-oy*.5,s:-.4}; },M),x,y,Rp-th-1); return true; }
   case 'burst': case 'geyser': pfbBoom(x,y,r,q,c1,c2,f.t0*61,1);
     if(v==='geyser'){ const N=7,fi=pfbF(q,N),qq=(fi+.5)/N,hp=Math.round(qq*2.4*(1-qq)*4*PXU/4)*4; if(hp>=4){ /* 물기둥: 원기둥의 면(왼쪽이 밝다) · 머리는 둥근 물마루 */
       const cv=pfLit('bgy'+hp+c1,8,hp+8,(px,py)=>{ const yy=py+(hp+8)/2; if(yy<6){ const dy=yy-3.5; if(px*px*.8+dy*dy>8) return null; return {m:2,nx:px/3,ny:dy/3}; } if(px<-1.6||px>1.6) return null; return {m:0,nx:px/2,ny:0,s:yy>hp?-.6:0}; },M);
       for(let i=0;i<7;i++){ const t=i*.9+f.t0,d=r*(.2+hsh(i)*.7); pfDraw(cv,x+Math.cos(t)*d,y+Math.sin(t)*d*.9-(hp+8)/2/PXU+.2); } } } return true;
   case 'nova': { /* 퍼지는 고리: 단면이 둥근 도넛. 갓 터졌을 때만 속줄이 스스로 빛나고, 가운데 섬광 */
     const N=7,fi=pfbF(q,N),qq=(fi+.5)/N,rr=Rp*(.35+.65*ease(qq)),hw=Math.max(1.5,Rp*.17*(1-qq)),fl=Rp*.4*(1-qq*2.8),lev=fi>=N-2?(fi-N+3)*.3:0,C=pfbChunks(8,rr+hw,rr+hw+3+qq*Rp*.25,2,sb+5,0);
     const Wn=pfbCrop(Wd+Math.ceil(Rp*.6),Math.max(rr+hw,fl)+1,fi<N-1?C:null),cq=pfbRing(C);
     pfDraw(pfLit('bnv'+Rp+'|'+fi+'|'+sb+c1,Wn,Wn,(px,py)=>{ if(fi<N-1){ const d2=px*px+py*py; if(d2>=cq[0]&&d2<=cq[1]){ const ch=pfbChunk(C,px,py); if(ch) return ch; } } if(fl>1&&px*px+py*py<fl*fl) return px*px+py*py<fl*fl*.4?{m:0,e:1}:{m:0,nx:px/fl,ny:py/fl};
       const T=pfbTorus(px,py,rr,hw); if(!T||pfbGone(px,py,lev,sb)) return null; if(fi<=2&&T[2]>-.35&&T[2]<.05) return {m:0,e:1}; return {m:Math.abs(T[2])>.82?1:0,nx:T[0],ny:T[1]}; },M),x,y); return true; }
   case 'quake': { /* 땅 갈라짐: 금은 움푹 들어가(양쪽 벽이 서로를 본다) 어두운 재질 · 금 가장자리는 솟은 입술 · 바깥으로 낮은 흙 고리와 돌 부스러기 */
     const N=6,fi=pfbF(q,N),qq=(fi+.5)/N,rr=Rp*Math.min(1,qq*1.8),k=1-qq,hw=Math.max(1.5,Rp*.08*k+1),lev=fi>=N-2?(fi-N+3)*.3:0,CR=[],C=fi<4?pfbChunks(10,rr*.85,rr*1.1,3,sb*3+1,0):[];const MQ=[M[0],M[1],M[2],pfRamp(pfSh(c1,.2),2)];
     for(let i=0;i<7;i++) CR.push([i*.898+sb*.37,rr*(.55+.4*hsh(i+sb*11)),i]);
     const Wq=pfbCrop(Wd,rr+hw+1,C),cq=pfbRing(C);
     pfDraw(pfLit('bqg'+Rp+'|'+fi+'|'+sb+c1,Wq,Wq,(px,py)=>{ const d2=px*px+py*py; if(d2>=cq[0]&&d2<=cq[1]){ const ch=pfbChunk(C,px,py); if(ch) return ch; } const d=Math.sqrt(px*px+py*py); if(d>rr+hw+1) return null; if(pfbGone(px,py,lev,sb)) return null;
       const T=pfbTorus(px,py,rr,hw); if(T) return {m:0,nx:T[0],ny:T[1],s:-.3};
       if(d>2){ const th=Math.atan2(py,px); for(const c of CR){ if(d>c[1]) continue; const kn=d/7,j=Math.floor(kn),fr=kn-j,of=((pfbH(j,c[2],sb)-.5)*(1-fr)+(pfbH(j+1,c[2],sb)-.5)*fr)*7*Math.min(1,d/6),ac=d*pfbW(th-c[0])-of,w=(3.4*k+1.8)*(1-d/c[1]*.55);
         /* 움푹 팬 홈: 바닥은 가장 어두운 재질 · 양쪽 벽은 홈 안쪽을 본다(왼쪽 위 빛을 마주 보는 벽만 밝고, 반대쪽 벽은 그늘) */
         const s=Math.sign(ac)||1,wx=s*Math.sin(c[0]),wy=-s*Math.cos(c[0]);
         if(Math.abs(ac)<w/2) return {m:3,nx:wx*.45,ny:wy*.45,s:Math.abs(ac)<w/4?-1:0};
         if(Math.abs(ac)<w/2+1.6) return {m:0,nx:wx*.9,ny:wy*.9,s:wx*-.48+wy*-.58>0?.4:-.6}; } } return null; },MQ),x,y); return true; }
   case 'bolt': { if(q<.7){ /* 번개: 빛 그 자체라 속은 스스로 빛나고, 둘레는 속성 색 한 겹 · 어두운 한 겹. 두 모양을 번갈아 멈춰 선다 */
       const N=4,fi=pfbF(q/.7,N),cw=(r>2.5?4:3)-(fi>=2?1:0),SEG=22,H=SEG*7+4,W=Math.round(1.2*PXU)+14,sv=sb*2+(fi&1),P=[0];
       for(let s=1;s<=7;s++) P.push((hsh(s+sv*9.7)-.5)*1.1*PXU);
       pfDraw(pfLit('bbo'+cw+'|'+sv+c1,W,H,(px,py)=>{ const yy=H/2-py-2; if(yy<0) return null; const kn=yy/SEG,j=Math.min(6,Math.floor(kn)),fr=kn-j,cx=P[j]*(1-fr)+P[j+1]*fr,dd=Math.abs(px-cx);
         if(dd<cw/2) return {m:0,e:1}; if(dd<cw/2+1.5) return {m:0,nx:0,ny:0,s:1}; if(dd<cw/2+2.5) return {m:1,nx:0,ny:0}; return null; },M),x,y-H/2/PXU+.1); }
     pfbBoom(x,y,r,q,c1,c2,f.t0*61,0); return true; }
   case 'shout': { /* 외침: 세 겹의 끊긴 도넛 고리가 차례로 퍼진다 */
     const N=8,fi=pfbF(q,N),qq=(fi+.5)/N,R3=[];
     for(let i=0;i<3;i++){ const u=(qq+i*.22)%1; if(u<.94&&Rp*u>3) R3.push([Rp*u*1.02+1,Math.max(2,Rp*.15*(1-u*.7)*(1-qq*.4)),i*.5+sb*.4,u]); }
     let r0=0; for(const R of R3) r0=Math.max(r0,R[0]+R[1]); const Ws=pfbCrop(Wd,r0,null);
     pfDraw(pfLit('bsh2'+Rp+'|'+fi+'|'+sb+c1,Ws,Ws,(px,py)=>{ for(const R of R3){ const T=pfbTorus(px,py,R[0],R[1]); if(!T) continue; let rel=(Math.atan2(py,px)-R[2])%(PFT/4); if(rel<0) rel+=PFT/4; if(rel>1.2-R[3]*.5) continue; return {m:rel<.25||R[3]>.75?1:0,nx:T[0],ny:T[1]}; } return null; },M),x,y); return true; }
   case 'vortex': { /* 소용돌이: 세 갈래 팔이 안으로 감긴다. 팔마다 가운데 마루, 한쪽 면은 빛 쪽 · 다른 쪽은 그늘 */
     const N=4,fi=pfbF(q,N),k=1-((fi+.5)/N)*.4,off=pfbA(q*5,PFT/3,8)*PFT/24,lev=fi>=N-1?.3:0;
     pfDraw(pfLit('bvx'+Rp+'|'+fi+'|'+Math.round(off*100)+c1,pfbCrop(Wd,Rp,null),pfbCrop(Wd,Rp,null),(px,py)=>{ const d=Math.sqrt(px*px+py*py); if(d>Rp) return null; if(d<Rp*.12) return d<Rp*.07?{m:0,e:1}:{m:1,nx:px/(Rp*.12),ny:py/(Rp*.12)};
       const ph=Math.atan2(py,px)-off-d/Rp*2.4; let rel=ph%(PFT/3); if(rel<0) rel+=PFT/3; rel-=PFT/6; const ac=d*rel,w=(Rp*.1*k+1.5)*(.35+.65*d/Rp); if(Math.abs(ac)>w) return null; if(pfbGone(px,py,lev,3)) return null;
       const s=Math.sign(ac),pa=Math.atan2(py,px)+Math.PI/2; return {m:d>Rp*.8?1:0,nx:Math.cos(pa)*s*.7,ny:Math.sin(pa)*s*.7}; },M),x,y); return true; }
   case 'hex': { /* 저주 문양: 두 삼각형(마루 진 홈) · 갓 그렸을 때만 홈 속이 빛난다 · 가운데 작은 고리가 조여 든다 */
     const N=5,fi=pfbF(q,N),qq=(fi+.5)/N,k=1-qq*.5,rb=Math.round(q*16)/16,Rc=Rp*.9,w=Math.max(2,5*k),ri=Rp*.3*(1-qq),lev=fi>=N-1?.35:0;
     const HC=[],HS=[]; for(let tr=0;tr<2;tr++) for(let e=0;e<3;e++){ const ph=rb+tr*PFT/6+e*PFT/3+PFT/6; HC.push(Math.cos(ph)); HS.push(Math.sin(ph)); }
     const Wh=pfbCrop(Wd,Math.max(Math.sqrt((Rc/2+w/2)**2+(Rc*.866+w/2)**2),ri+1.6)+1,null);
     pfDraw(pfLit('bhx'+Rp+'|'+fi+'|'+rb+c1+c2,Wh,Wh,(px,py)=>{ if(pfbGone(px,py,lev,7)) return null; for(let tr=0;tr<2;tr++) for(let e=0;e<3;e++){ const cs=HC[tr*3+e],sn=HS[tr*3+e],s=px*cs+py*sn-Rc/2;
         if(Math.abs(s)>w/2||Math.abs(-px*sn+py*cs)>Rc*.866+w/2) continue; if(fi<=1&&Math.abs(s)<.6) return {m:2,e:1}; const sg=Math.sign(s)||1; return {m:tr?2:0,nx:cs*sg*.7,ny:sn*sg*.7}; }
       if(ri>2){ const T=pfbTorus(px,py,ri,1.6); if(T) return {m:0,nx:T[0],ny:T[1]}; } return null; },M),x,y); return true; }
   case 'rain': { /* 쏟아지는 빗방울(길쭉한 원기둥) · 닿으면 바닥에 눕힌 작은 고리 */
     const N=10,fi=pfbF(q,N),qq=(fi+.5)/N,drop=pfLit('brd'+c1,4,10,(px,py)=>{ const yy=py+5; if(yy>8){ if(px*px+(yy-8)*(yy-8)>3) return null; } else if(Math.abs(px)>1.5) return null; return yy<2?{m:2,e:1}:{m:0,nx:px/1.8,ny:-.1}; },M);
     for(let i=0;i<10;i++){ const t=hsh(i+f.t0)*PFT,d=r*Math.sqrt(hsh(i*7+f.t0)),ph=(qq*1.6+hsh(i)*.6)%1,px=x+Math.cos(t)*d,py=y+Math.sin(t)*d;
       if(ph<.8) pfDraw(drop,px+.1,py-(1-ph)*2.6-.25); else { const sr=2+Math.round((ph-.8)*15); pfDraw(pfLit('brs'+sr+c1,sr*2+4,sr+4,(qx,qy)=>{ const T=pfbTorus(qx,qy/.55,sr,1.3); return T?{m:0,nx:T[0],ny:T[1]}:null; },M),px,py); } } return true; }
   case 'bloom': { /* 꽃: 꽃잎 여덟(가운데 잎맥이 오목하고 양쪽 잎이 비스듬히 선다) · 가운데 공 모양 꽃술 */
     const N=6,fi=pfbF(q,N),qq=(fi+.5)/N,rr=Rp*ease(qq),k=1-qq*.6,rb=Math.round(q*12)/12,pl=Rp*.44*k,pw=Rp*.13*k,cr=Math.max(1.5,Rp*.16*k),lev=fi>=N-1?.35:0;
     const Wb=pfbCrop(Wd,Math.max(cr,Math.abs(rr*.6-Rp*.14*k)+pl+Math.max(.6,pw))+1,null);
     pfDraw(pfLit('bbl'+Rp+'|'+fi+'|'+rb+c1+c2,Wb,Wb,(px,py)=>{ const d=Math.sqrt(px*px+py*py); if(d<cr) return {m:2,nx:px/cr*.8,ny:py/cr*.8}; if(pfbGone(px,py,lev,9)) return null;
       const th=Math.atan2(py,px),j=Math.round((th-rb)/(PFT/8)),ta=rb+j*PFT/8,ca=Math.cos(ta),sa=Math.sin(ta),al=px*ca+py*sa-(rr*.6-Rp*.14*k),ac=-px*sa+py*ca,u=al/pl;
       if(u<0||u>1||pl<2) return null; const hw=Math.max(.6,pw*Math.pow(Math.sin(Math.PI*u),.7)); if(Math.abs(ac)>hw) return null; if(Math.abs(ac)<.6) return {m:((j%2)+2)%2,s:-1,nx:ca*.3,ny:sa*.3};
       const sg=Math.sign(ac); return {m:((j%2)+2)%2,nx:-sa*sg*.6+ca*(u-.5)*.5,ny:ca*sg*.6+sa*(u-.5)*.5}; },M),x,y); return true; }
   case 'blade': { /* 하늘에서 꽂히는 큰 칼(마루 진 칼날 · 코등이 · 손잡이) → 땅에 닿으면 도넛 고리와 돌 부스러기 */
     const fall=Math.round(Math.min(1,q/.35)*5)/5,top=y-(1-fall)*5,L=r*.9+1.2;
     if(a>.06){ const sw=pfbSword('bl',L,.8,c1,c2,a<.3?Math.round((.3-a)*13)/4:0); pfDraw(sw,x,top+.25-sw.height/2/PXU); }
     if(fall>=1){ const N=6,fi=pfbF((q-.35)/.65,N),qq=(fi+.5)/N,rr=Rp*Math.min(1,qq*1.7),hw=Math.max(1.5,Rp*.1*(1-qq)+1),lev=fi>=N-2?(fi-N+3)*.3:0,C=fi<4?pfbChunks(7,rr*.6,rr*1.1,2,sb+2,0):[];
       const Wr=pfbCrop(Wd,rr+hw,C),cq=pfbRing(C);
       pfDraw(pfLit('bbr'+Rp+'|'+fi+'|'+sb+c1,Wr,Wr,(px,py)=>{ const d2=px*px+py*py; if(d2>=cq[0]&&d2<=cq[1]){ const ch=pfbChunk(C,px,py); if(ch) return ch; } const T=pfbTorus(px,py,rr,hw); if(!T||pfbGone(px,py,lev,sb)) return null; return {m:Math.abs(T[2])>.8?1:0,nx:T[0],ny:T[1]}; },M),x,y); } return true; }
   case 'judge': { /* 심판: 바깥에서 조여 드는 도넛 토막 여섯 · 위에서 내려오는 십자 검 · 닿는 순간 네 갈래 섬광 */
     const N=8,fi=pfbF(q,N),qq=(fi+.5)/N,rr=Rp*(2.6-1.6*qq),hw=Math.max(1.5,(.1+.08*qq)*PXU*.5+.5),len=PFT/6*(.35+.5*qq),off=pfbA(q*2,PFT/6,8)*PFT/48,W2=Math.ceil(rr+hw+2)*2,top=y-6*(1-q*q)-.3;
     pfDraw(pfLit('bjr'+Rp+'|'+fi+'|'+Math.round(off*100)+c1,W2,W2,(px,py)=>{ const T=pfbTorus(px,py,rr,hw); if(!T) return null; let rel=(Math.atan2(py,px)-off)%(PFT/6); if(rel<0) rel+=PFT/6; if(rel>len) return null; return {m:rel>len-.08?2:0,nx:T[0],ny:T[1],e:rel>len-.05&&fi>4?1:0}; },M),x,y,rr-hw);
     const sw=pfbSword('jd',1.9,.9,c1,c2); pfDraw(sw,x,top+.3-sw.height/2/PXU);
     if(q>.85){ const sz=Math.round(Rp*.6); pfDraw(pfLit('bjs'+sz+c1,sz*2+2,sz*2+2,(px,py)=>{ const ax=Math.abs(px),ay=Math.abs(py),w=Math.max(.6,2.2*(1-Math.max(ax,ay)/sz)); if(ax>sz||ay>sz) return null; if(ax<w&&ay<sz||ay<w&&ax<sz) return ax<w*.5||ay<w*.5?{m:2,e:1}:{m:0,s:1}; return null; },M),x,y); } return true; }
   default: if(f.dur){ /* 오래 남는 범위: 도는 도넛 토막(속성 색과 밝은 색 번갈아) · 안쪽에서 조여 드는 네 토막 */
       const n=Math.max(6,Math.min(14,Math.round(r*3))),per=PFT/n,off=pfbA(now*.5+sd,per,6)*per/6,pul=Math.floor(now*6/Math.PI)&1,Re=Math.round(r*PXU),W1=Re*2+8;
       pfDraw(pfLit('bdr'+Re+'|'+n+'|'+Math.round(off*100)+'|'+pul+c1+c2,W1,W1,(px,py)=>{ const T=pfbTorus(px,py,Re-1,pul?2.2:1.8); if(!T) return null; let rel=(Math.atan2(py,px)-off)%per; if(rel<0) rel+=per; if(rel>per*.55) return null; const j=Math.floor((((Math.atan2(py,px)-off)%PFT+PFT)%PFT)/per)%2; return {m:Math.abs(T[2])>.75?1:j?2:0,nx:T[0],ny:T[1]}; },M),x,y,Re-1-(pul?2.2:1.8));
       const ri=Math.max(3,Math.round(r*(1-q)*PXU/2)*2),o2=pfbA(-now*.8+sd,PFT/4,6)*PFT/24;
       pfDraw(pfLit('bdi'+ri+'|'+Math.round(o2*100)+c1,ri*2+6,ri*2+6,(px,py)=>{ const T=pfbTorus(px,py,ri,1.4); if(!T) return null; let rel=(Math.atan2(py,px)-o2)%(PFT/4); if(rel<0) rel+=PFT/4; return rel<PFT/4*.6?{m:0,nx:T[0],ny:T[1]}:null; },M),x,y,ri-1.4); return true; }
     pfbBoom(x,y,r,q,c1,c2,f.t0*61,0); return true; } }

/* ── 직선 ── (A: 빛 계산 도트. 끝점은 도트 단위로 정확히 맞춘다(열쇠 = 모양 · 끝점까지의 도트 · 폭 · 장 · 색). 6장으로 끊어 움직인다) */
/* 긴 직선(특히 비스듬한 것)은 상자 하나로 굽으면 대부분이 빈칸이다. 내용이 놓이는 곳(로컬 [a0,a1] × |c|≤cm 의 목록)만 토막으로 나눠 굽는다.
   토막은 두 점 넉넉히 굽고 안쪽 테 한 점은 찍지 않아(원래 상자의 테는 그대로) 칸 정리까지 원래 상자와 같은 점이 나온다. 이득이 적으면 false */
function pfsTiles(K,ax,ay,b,fn,R,nx,ny,rg){ const X0=Math.floor(b[0]),Y0=Math.floor(b[1]),X1=Math.ceil(b[2]),Y1=Math.ceil(b[3]),A=(X1-X0)*(Y1-Y0); if(A<40000) return false;
  const T=[]; let sum=0;
  for(const r of rg){ const cm=r[2],n=Math.max(1,Math.ceil((r[1]-r[0])/Math.max(24,cm*2))),st=(r[1]-r[0])/n;
    for(let k=0;k<n;k++){ const a0=r[0]+st*k,a1=k===n-1?r[1]:a0+st; let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
      for(const al of [a0,a1]) for(const c of [-cm,cm]){ const X=al*nx-c*ny,Y=al*ny+c*nx; if(X<x0) x0=X; if(X>x1) x1=X; if(Y<y0) y0=Y; if(Y>y1) y1=Y; }
      const t0=Math.max(X0,Math.floor(x0)-2),t1=Math.max(Y0,Math.floor(y0)-2),t2=Math.min(X1,Math.ceil(x1)+2),t3=Math.min(Y1,Math.ceil(y1)+2); if(t2>t0&&t3>t1){ T.push([t0,t1,t2,t3]); sum+=(t2-t0)*(t3-t1); } } }
  if(sum>A*.6) return false;
  const u=1/PXU,sm=g.imageSmoothingEnabled; g.imageSmoothingEnabled=false;
  for(const t of T){ const W=t[2]-t[0],H=t[3]-t[1],cx=t[0]+W/2,cy=t[1]+H/2,cv=pfLit(K+'|'+t[0]+','+t[1]+','+W+','+H,W,H,(x,y)=>fn(x+cx,y+cy),R); if(!cv) continue;
    const l=t[0]>X0?1:0,tp=t[1]>Y0?1:0,w=W-l-(t[2]<X1?1:0),h=H-tp-(t[3]<Y1?1:0); if(w>0&&h>0) g.drawImage(cv,l,tp,w,h,(ax+t[0]+l)*u,(ay+t[1]+tp)*u,w*u,h*u); }
  g.imageSmoothingEnabled=sm; return true; }
/* 원기둥 단면: 가로 c(-1~1)가 면의 방향이 된다 */
const pfaCyl=(px,py,cn,s)=>({m:0,nx:px*cn*.9,ny:py*cn*.9,s:s||0});
function pxFxSeg(f,st,q,a){ g.globalAlpha=1; const {v,c1,c2}=st,ax=Math.round(f.x0*PXU),ay=Math.round(f.y0*PXU),DX=Math.round(f.x1*PXU)-ax,DY=Math.round(f.y1*PXU)-ay,L=pfHy(DX,DY)||1,nx=DX/L,ny=DY/L,px=-ny,py=nx,
    fr=pfaFr(q),wb=Math.round(f.w*10)/10,R1=pfRamp(c1,4),K='ps|'+v+'|'+DX+','+DY+'|'+wb+'|'+fr+'|'+c1+'|'+c2,sd=(DX*7+DY*13)%97,
    loc=fn=>(X,Y)=>fn(X*nx+Y*ny,X*px+Y*py,X,Y),
    box=(m,a0,a1)=>{ a0=a0===undefined?0:a0; a1=a1===undefined?L:a1; const xs=[nx*a0,nx*a1],ys=[ny*a0,ny*a1]; return [Math.min(...xs)-m,Math.min(...ys)-m,Math.max(...xs)+m,Math.max(...ys)+m]; },
    put=(b,fn,R,rg)=>{ if(rg&&pfsTiles(K,ax,ay,b,loc(fn),R||[R1],nx,ny,rg)) return; pfaPut(K,ax,ay,b[0],b[1],b[2],b[3],loc(fn),R||[R1]); };
  const HD=[.4,.8,1,1,1,1],TL=[0,0,0,.3,.56,.8];
  switch(v){
   case 'thrust': { const W=Math.max(.5,f.w)*PXU*.72*[.7,1,1,.85,.65,.45][fr],h=HD[fr]*L,t=TL[fr]*L*HD[fr],b=box(W/2+4,t-6,h+6),BA=[],BC=[]; for(let j=0;j<4;j++){ BA.push(h+2+hsh(j+sd)*(fr-1)*5); BC.push((hsh(j*5+sd)-.5)*(6+fr*3)); }
     put(b,(al,c,X,Y)=>{ if(fr>=2&&fr<=4){ for(let j=0;j<4;j++){ const ba=BA[j],bc=BC[j]; if(Math.abs(al-ba)<1&&Math.abs(c-bc)<1) return {m:0,e:j&1}; } }
       if(al<t-4||al>h) return null; const u=(al-t+4)/Math.max(1,h-t+4),hw=W/2*(u<.72?.3+.7*u/.72:(1-u)/.28); if(Math.abs(c)>hw||hw<.6) return null; if(pfaE(X,Y,(fr-2)*.17*(1.2-u),sd,3)) return null;
       if(fr<=2&&(u>.93||(u>.35&&Math.abs(c)<.7))) return {m:0,e:1}; return pfaCyl(px,py,pfCl(c/Math.max(1,hw),-1,1),u<.25?-1:0); }); return true; }
   case 'beam': { const W=f.w*PXU*[.9,1,.95,.75,.5,.28][fr],ero=[0,0,0,.12,.32,.55][fr],b=box(W/2+6);
     put(b,(al,c,X,Y)=>{ const ra=pfHy(al,c),rb=pfHy(al-L,c);
       if(fr<=2&&rb<W*.9){ const s=pfaStar(al-L,c,W*.9,W*.36,6,sd); if(s) return s.k<.35?{m:0,e:1}:{m:0,nx:nx*s.nx-ny*s.ny,ny:ny*s.nx+nx*s.ny}; }
       if(ra<W*.6+2){ const k=ra/(W*.6+2); return k<.25&&fr<=2?{m:0,e:1}:{m:0,nx:al/(W*.6+2)*.9,ny:c/(W*.6+2)*.9,s:0}; }
       if(al<0||al>L) return null; const hw=W/2+(pfaHs(Math.floor(al/4),sd)>.6?1:0)-(pfaHs(Math.floor(al/5),sd*3)>.82?1:0); if(Math.abs(c)>hw) return null;
       if(pfaE(al,0,ero,sd,6)) return null; const cn=c/Math.max(1,hw); if(fr<=2&&Math.abs(cn)<.22) return {m:0,e:1};
       return {m:0,nx:px*cn*.9,ny:py*cn*.9,s:Math.abs(cn)>.85?-1:0}; },null,[[0,L,W/2+1.01],[-W*.6-2.01,W*.6+2.01,W*.6+2.01]].concat(fr<=2?[[L-W*.9-.01,L+W*.9+.01,W*.9+.01]]:[])); return true; }
   case 'tracer': { /* 예광탄: 굵은 빛줄(속은 스스로 빛나고 둘레는 원기둥) · 꼬리로 가늘어진다 · 총구 불꽃 · 맞는 끝의 별 불꽃과 튀는 조각 · 지나간 뒤에는 연기 토막이 3점 덩어리로 깎인다 */
     const hw0=Math.max(1.7,f.w*PXU*.15),h=[.42,.8,1,1,1,1][fr]*L,t=[0,.2,.55,.86,1,1][fr]*L,sr=[0,0,8,10,7,0][fr],mz=fr<=1?[8,5][fr]:0,R3=pfRamp('#6a6478',3),CH=[],b=box(16,-10,L+12);
     if(fr>=2&&fr<=4) for(let j=0;j<5;j++) CH.push([Math.round(L+3+hsh(j+sd)*(fr-1)*5),Math.round((hsh(j*5+sd)-.5)*(8+fr*4))]);
     put(b,(al,c,X,Y)=>{ for(const q of CH) if(al>=q[0]&&al<q[0]+2&&c>=q[1]&&c<q[1]+2) return {m:0,e:fr<=2?1:0,s:fr>2?-1:0};
       if(sr){ const s=pfaStar(al-L,c,sr,sr*.36,5,sd); if(s) return s.k<.4&&fr<=3?{m:0,e:1}:{m:0,nx:nx*s.nx-ny*s.ny,ny:ny*s.nx+nx*s.ny}; }
       if(mz){ const s=pfaStar(al-2,c,mz,mz*.4,4,sd+.4); if(s) return s.k<.45?{m:0,e:1}:{m:0,nx:nx*s.nx-ny*s.ny,ny:ny*s.nx+nx*s.ny}; }
       if(fr>=3&&al>L*.08&&al<L-2){ const k7=al/7,j7=Math.floor(k7),fw=k7-j7,wb=((hsh(j7+sd)-.5)*(1-fw)+(hsh(j7+1+sd)-.5)*fw)*3,sw=2.2+(fr-3)*.6+hsh(j7*3+sd)*.8,dc=c-wb; if(Math.abs(dc)<sw){ if(pfaE(X,Y,(fr-3)*.28,sd+7,3)) return null; const cn=dc/sw*.85; return {m:1,nx:px*cn,ny:py*cn}; } }
       if(al<t||al>h) return null; const u=(al-t)/Math.max(1,h-t),hw=hw0*(.45+.55*u)*(fr>=3?.7:1); if(Math.abs(c)>hw) return null; if(fr<=3&&u>.3&&Math.abs(c)<hw*.5) return {m:0,e:1}; return pfaCyl(px,py,c/hw,u<.35?-1:0); },[R1,R3],[[0,L,Math.max(hw0,5.8)+.01],[-6.6,10.6,8.6],[L-10.6,L+22,14.1]]); return true; }
   case 'dash': { const W=Math.max(.6,f.w*.5)*PXU*[1,1,.9,.75,.6,.45][fr],t=[0,0,.15,.4,.64,.84][fr]*L,b=box(W/2+10);
     put(b,(al,c,X,Y)=>{ for(let j=1;j<=4;j++){ const ca=L*j/5; if(ca<t) continue; const dx=al-ca+8,rho=pfHy(dx,c); if(rho<=9&&rho>=9-3.2*(1-fr*.12)&&Math.abs(c)<8&&dx>0){ const s01=(rho-9+3.2)/3.2; if(fr<=1&&Math.abs(c)<1.5) return {m:0,e:1}; return {m:0,nx:(dx/rho)*(s01-.5)*1.4*nx-(c/rho)*(s01-.5)*1.4*ny,ny:(dx/rho)*(s01-.5)*1.4*ny+(c/rho)*(s01-.5)*1.4*nx}; } }
       if(al<t||al>L+2) return null; const u=al/L,hw=W/2*Math.pow(pfCl(u,0,1),.7); if(Math.abs(c)>hw||hw<.6) return null; if(pfaE(X,Y,(fr-2)*.15*(1.2-u),sd,3)) return null; return pfaCyl(px,py,c/hw,-1+.8*u); }); return true; }
   case 'windcut': { /* 바람 칼날: 맞는 폭만 한 큰 초승달(앞이 볼록 · 가운데가 두껍고 두 끝이 뾰족)이 길을 따라 날아가고, 뒤로 굵은 바람결 세 줄이 토막지며 끌린다 */
     const Rw=Math.max(7,Math.round(f.w*PXU*.5)),Tm=Math.max(3.5,Rw*.48),h=[.32,.62,.9,1,1,1][fr]*L,k=[1,1,1,.85,.66,.46][fr],cx=h-Rw,bk=Math.max(0,h-L*[.3,.52,.66,.56,.4,.22][fr]),b=box(Rw+4,bk-4,h+4);
     put(b,(al,c,X,Y)=>{ const dx=al-cx,rho=pfHy(dx,c),uc=c/Rw,di=pfHy(dx+Rw*.7,c),Ri=Rw*(.95+.45*(1-k));
       if(dx>-Rw*.3&&rho<=Rw&&di>=Ri&&Math.abs(uc)<k){ if(pfaE(X,Y,(fr-2)*.16,sd,3)) return null; const T=Math.max(1,Rw-(Ri-Rw*.7)),s01=pfCl((rho-(Rw-T))/T,0,1),nr=(s01-.45)*1.6,ox=dx/(rho||1),oy=c/(rho||1);
         if(fr<=2&&Rw-rho<1.6&&Math.abs(uc)<.62) return {m:0,e:1}; return {m:0,nx:(ox*nx-oy*ny)*nr,ny:(ox*ny+oy*nx)*nr,s:Math.abs(uc)>.78*k?-1:0}; }
       if(al<bk||al>cx+Rw*.55) return null;
       for(const o of [-.55,0,.55]){ const oc=o*Rw*k,u=(al-bk)/Math.max(1,cx+Rw*.55-bk),hw=(o?1.6:2.6)*k*(.35+.65*u); if(Math.abs(c-oc)>hw) continue; if(hsh(Math.floor((al+fr*5+o*7)/8)*3.1+o*5+sd)<.3) continue; return pfaCyl(px,py,(c-oc)/Math.max(1,hw),u<.4?-1:0); } return null; }); return true; }
   case 'rail': { const N=8,i8=pfaFr(q,N),u=ease((i8+.5)/N),ba=u*L,W=f.w*PXU,cw=Math.max(5,Math.round(W*.6*(i8<N-1?1:.6))),R2=pfRamp('#8a6a3a',4),K8=K+'|'+i8,b=box(cw/2+6,-2,ba+14);
     pfaPut(K8,ax,ay,b[0],b[1],b[2],b[3],loc((al,c,X,Y)=>{ const ca=al-ba;
       if(ca>=-9&&ca<=9&&Math.abs(c)<=cw/2){ /* 짐칸: 네모 상자. 테 2점이 비스듬히 기울어 위 · 왼쪽 테가 밝다 */ const ex=9-Math.abs(ca),ey=cw/2-Math.abs(c);
         if(ca>5) return ca>7.5&&Math.abs(c)<2?{m:0,e:1}:{m:0,nx:ex<2?.7:0,ny:0,s:0}; const lx=ex<2?Math.sign(ca)*.7:0,ly=ey<2?Math.sign(c)*.7:0; return {m:1,nx:lx*nx+ly*px,ny:lx*ny+ly*py,s:(Math.abs(ca)<1&&ey>1)?-1:0}; }
       if(al<0||al>ba-9) return null; const hw=Math.max(1,W*.17*(1-i8/N)); if(Math.abs(c)>hw) return null; return Math.abs(c)<.7?{m:0,e:i8<5?1:0}:pfaCyl(px,py,c/hw,-1); }),[R1,R2]);
     fxRailPuff((ax+nx*ba)/PXU,(ay+ny*ba)/PXU); return true; }
   case 'grab': { /* 붙잡는 손: 쇠고리 팔 끝에 둥근 손바닥과 굽은 손가락 넷(원통 · 끝은 어두운 발톱). 손가락은 장마다 오므라들고, 사라질 때는 팔이 뒤에서부터 깎이고 손은 통째로 작아진다(손가락이 끊기지 않는다) */
     const h=HD[fr]*L,t=TL[fr]*L*HD[fr],sc=[.8,1,1,1,.84,.66][fr],op=[1.2,1.2,1.02,.76,.64,.58][fr],cu=[.2,.25,.6,1.05,1.2,1.25][fr],Pr=4.4*sc,pc=h-11*sc,FG=[],R2=pfRamp(pfSh(c1,.55),3),b=box(18,t-4,h+6);
     for(let j=0;j<4;j++){ const th=(j-1.5)/1.5*op,sg=Math.sign(th)||1,b0=[pc+Math.cos(th)*Pr*.8,Math.sin(th)*Pr*.8],m1=[b0[0]+Math.cos(th)*4.6*sc,b0[1]+Math.sin(th)*4.6*sc],t2=th-sg*cu*(j===1||j===2?.75:1); FG.push([b0,m1,[m1[0]+Math.cos(t2)*4.6*sc,m1[1]+Math.sin(t2)*4.6*sc]]); }
     put(b,(al,c,X,Y)=>{ for(const P of FG){ let bd=1e9,bu=0,be=0,bq=null; for(let k=0;k<2;k++){ const A=P[k],B=P[k+1],ex=B[0]-A[0],ey=B[1]-A[1],l2=ex*ex+ey*ey||1,tt=pfCl(((al-A[0])*ex+(c-A[1])*ey)/l2,0,1),qx=al-A[0]-ex*tt,qy=c-A[1]-ey*tt,d=qx*qx+qy*qy; if(d<bd){ const ll=Math.sqrt(l2); bd=d; bu=(k+tt)/2; be=(-qx*ey+qy*ex)/ll; bq=[-ey/ll,ex/ll]; } }
         const hw=(2.1-1.2*bu)*sc; if(bd>hw*hw) continue; const cn=pfCl(be/hw,-1,1)*.9,la=bq[0]*cn,lc=bq[1]*cn; return {m:bu>.8?1:0,nx:la*nx+lc*px,ny:la*ny+lc*py,s:bu<.15?-.5:0}; }
       const da=al-pc,dp=pfHy(da,c); if(dp<=Pr){ const ka=da/Pr*.8,kc=c/Pr*.8; return {m:0,nx:ka*nx+kc*px,ny:ka*ny+kc*py}; }
       if(al<t||al>pc-Pr+1) return null; const lk=Math.floor(al/5)&1,hw=(lk?3.4:2.3)*(1-fr*.06); if(Math.abs(c)>hw) return null; if(pfaE(al,0,(fr-2)*.22,sd,5)) return null; return pfaCyl(px,py,c/hw,lk?0:-1); },[R1,R2]); return true; }
   case 'whip': { const M=18,h=HD[fr],P=[];  for(let k=0;k<=M;k++){ const u=h*k/M,s=Math.sin(u*9+fr*1.9)*.32*PXU*(1-u*.4); P.push([u*L,s]); } const t=TL[fr]*M|0,tp=P[M],b=box(14);
     put(b,(al,c,X,Y)=>{ if(fr>=2&&fr<=3){ const s=pfaStar(al-tp[0],c-tp[1],fr===2?6:4,2,4,sd); if(s) return s.k<.45?{m:0,e:1}:{m:0,nx:nx*s.nx-ny*s.ny,ny:ny*s.nx+nx*s.ny}; }
       let bd=1e9,bu=0,bc=0; for(let k=t;k<M;k++){ const A=P[k],B=P[k+1],ex=B[0]-A[0],ey=B[1]-A[1],l2=ex*ex+ey*ey||1,tt=pfCl(((al-A[0])*ex+(c-A[1])*ey)/l2,0,1),qx=A[0]+ex*tt-al,qy=A[1]+ey*tt-c,d=qx*qx+qy*qy; if(d<bd){ bd=d; bu=(k+tt)/M; const ll=Math.sqrt(l2); bc=(-(al-A[0])*ey+(c-A[1])*ex)/ll; } }
       const hw=(4.4-2.6*bu)*(1-fr*.08); if(bd>hw*hw) return null; if(pfaE(X,Y,(fr-2)*.14,sd,2)) return null; const cn=pfCl(bc/hw,-1,1); if(bu>.55&&Math.abs(cn)<.35&&fr<=2) return {m:0,e:1}; return pfaCyl(px,py,cn,bu<.3?-1:0); }); return true; }
   default: { const o=Math.round((hsh(Math.round(f.t0*4)*31)-.5)*f.w*.4*PXU),W=Math.max(.3,f.w*.62)*PXU*.8*[.8,1,1,.8,.6,.42][fr],h=[.45,.85,1,1,1,1][fr]*L,t=TL[fr]*L,Ko=K+'|'+o,
       shf=(al)=>o*(1-2*al/L),b=box(W/2+Math.abs(o)+6),BA=[],BC=[]; for(let j=0;j<5;j++){ BA.push(L*(.2+.6*hsh(j+sd))); BC.push((hsh(j*3+sd)-.5)*2*(5+fr*4)); }
     pfaPut(Ko,ax,ay,b[0],b[1],b[2],b[3],loc((al,c,X,Y)=>{ if(fr>=2&&fr<=4){ for(let j=0;j<5;j++){ const ba=BA[j],bc=BC[j]; if(Math.abs(al-ba)<1&&Math.abs(c-bc)<1) return {m:0,e:j&1}; } }
       if(al<t||al>h) return null; const u=(al-t)/Math.max(1,h-t),cc=c-shf(al),hw=W/2*Math.pow(Math.sin(Math.PI*Math.pow(u,.8)),.6); if(Math.abs(cc)>hw||hw<.7) return null; if(pfaE(X,Y,(fr-2)*.17*(1.2-u),sd,3)) return null;
       const cn=cc/Math.max(1,hw); if(fr>=1&&fr<=2&&cn>.55&&u>.2) return {m:0,e:1}; return {m:0,nx:px*(cn-.2)*.95,ny:py*(cn-.2)*.95,s:u<.2?-1:0}; }),[R1]); return true; } } }

/* ── 투사체(r 스킬 도트 C): 모양 · 면의 방향 · 재질을 정해 pfLit로 굽는다. 명암은 칠하지 않고 왼쪽 위 앞의 빛으로 셈한다.
   방향은 16칸 · 움직임은 4~8칸으로 끊어 굽고(같은 칸은 다시 셈하지 않는다) 돌리거나 늘이지 않고 도트 칸에 맞춰 찍는다.
   꼬리는 흐려지지 않고 끝부터 토막으로 깎인다. 스스로 빛나는 칸은 몇 점뿐이다. 손대지 않은 모양은 false ── */
const pfcSteel='#8f9ab0',pfcWood='#8a5a2b',pfcPale='#e6dcc4',pfcBone='#e8e0cc',pfcInk='#2a2433';
const pfcQ=(a,n)=>(((Math.round(a/PFT*n))%n)+n)%n;
const pfcF=(hz,n)=>((now*hz)|0)%n;
const pfcR=(c,n)=>pfRamp(c,n||5);
const pfcSg=v=>v<0?-1:1;
/* 로컬 좌표(u = 나아가는 쪽 · v = 옆, 도트 단위)로 적은 fn을 방향 칸 ab(n칸 가운데)로 돌려 굽는다. 면의 방향(nu,nv)도 함께 돌린다 */
function pfcBake(key,ab,n,ext,fn,R){ const t=ab*PFT/n,c=Math.cos(t),s=Math.sin(t),S=2*Math.ceil(ext)+2;
  return pfLit(key,S,S,(x,y)=>{ const p=fn(x*c+y*s,-x*s+y*c); if(!p) return null; const nu=p.nu||0,nv=p.nv||0; p.nx=nu*c-nv*s; p.ny=nu*s+nv*c; return p; },R); }
/* 다각형 안이면 가장 가까운 테까지의 거리 d와 그쪽(바깥) 방향 (ou,ov) */
function pfcPoly(P,u,v){ let inn=false,d=1e9,ou=0,ov=0; for(let i=0,j=P.length-1;i<P.length;j=i++){ const ax=P[j][0],ay=P[j][1],bx=P[i][0],by=P[i][1];
    if((ay>v)!==(by>v)&&u<(bx-ax)*(v-ay)/(by-ay)+ax) inn=!inn; const ex=bx-ax,ey=by-ay,t=pfCl(((u-ax)*ex+(v-ay)*ey)/(ex*ex+ey*ey||1),0,1),qx=ax+ex*t-u,qy=ay+ey*t-v,dd=pfHy(qx,qy);
    if(dd<d){ d=dd; ou=dd?qx/dd:0; ov=dd?qy/dd:0; } } return inn?{d,ou,ov}:null; }
/* 화살 · 큰 화살 · 볼트 · 말뚝: 원통 자루 + 등날 선 촉(두 면) + 비스듬한 깃 + 토막 꼬리 */
const PFC_AR={arrow:[21,.7,7,2.6,5,2.2,14],bigarrow:[34,1.1,10,3.6,8,3,22],bolt:[14,1.1,5,2.8,3,1.8,16],stake:[18,1.6,6,0,0,0,8]};
function pfcArrow(vr,c1,big,ab,f){ const P=PFC_AR[vr],L=P[0]*big,sw=P[1]*big,hl=P[2]*big,hw=P[3]*big,fl=P[4]*big,vn=P[5]*big,tr=P[6]*big,tip=L*.55,h0=tip-hl,tail=tip-L,stk=vr==='stake';
  return pfcBake('cA'+vr+big+c1+ab+f,ab,16,Math.max(tip,L-tip+tr)+1,(u,v)=>{ const av=Math.abs(v);
    if(u<=tip&&u>=h0-1.6*big){ if(stk){ const hf=sw*(tip-u)/hl+.35; if(u>=h0&&av<=hf) return {m:2,nu:.3,nv:v/Math.max(hf,.8)*.8,s:1}; }
      else { const hf=u>=h0?hw*(tip-u)/hl+.3:0; if(av<=hf) return {m:1,nu:.3,nv:av<.5?0:pfcSg(v)*.7}; if(u<h0&&av>sw+.4&&av<=hw-(h0-u)*1.3) return {m:1,nu:-.2,nv:pfcSg(v)*.6,s:-1}; } }
    if(u>=tail&&u<h0+.5&&av<=sw) return {m:stk?2:0,nv:v/sw*.85,s:stk&&hsh(Math.floor(u/3)+ab)>.6?-1:0};
    if(fl&&u>=tail&&u<=tail+fl&&av>sw-.2){ const t=(u-tail)/fl; if(av<=sw+vn*(1-t*.6)&&(u-tail)>=(av-sw)*.7) return {m:1,nv:pfcSg(v)*.35,s:-1}; }
    if(u<tail-1&&u>=tail-tr&&av<=.6){ const d=(tail-u)/tr,sg=Math.floor((u+f*3)/3.5); if(hsh(sg*7+ab+(stk?5:0))<.15+.7*d) return null; return vr==='bolt'&&d<.18?{m:1,e:1}:{m:1,s:1}; }
    return null; },[pfcR(pfcPale,4),pfcR(c1,5),pfcR(pfcWood,4)]); }
/* 탄환: 둥근 탄두 + 한 줄 예광. 탄두 바로 뒤 몇 점만 스스로 빛나고 뒤로 갈수록 토막 난다 */
function pfcBullet(c1,big,ab,f){ const TL=26*big,rx=2.4*big,ry=1.4*big;
  return pfcBake('cU'+big+c1+ab+f,ab,16,TL+1,(u,v)=>{ const av=Math.abs(v),e=(u/rx)**2+(v/ry)**2;
    if(e<=1) return {m:1,nu:u/rx*.8,nv:v/ry*.8,s:1};
    if(u<-rx+.5&&u>=-TL){ const d=(-u)/TL; if(av>(d<.25?1.1*big:.6)) return null; const sg=Math.floor((u+f*4)/5); if(d>.3&&hsh(sg*5+ab)<(d-.3)*1.3) return null; return d<.2?{m:1,e:1}:{m:1,s:d<.5?1:0}; }
    return null; },[pfcR(c1,5)]); }
/* 구슬: 공(빛 받는 껍질 + 가운데 몇 점만 빛남) + 뒤로 작아지는 공 셋 */
function pfcOrb(c1,big,ab,f){ const r=4.8*big,CV=[0,1,2].map(i=>Math.round((hsh(i*3+f)-.5)*2*big));
  return pfcBake('cO'+big+c1+ab+f,ab,16,r*5,(u,v)=>{ const d=pfHy(u,v);
    if(d<=r) return d<r*.34?{m:0,e:1}:{m:0,nu:u/r,nv:v/r};
    for(let i=0;i<3;i++){ const cu=-r*(1.55+1.2*i)-(f&1),cv=CV[i],rr=r*(.6-.16*i),dd=pfHy(u-cu,v-cv); if(dd<=rr) return {m:0,nu:(u-cu)/rr*.8,nv:(v-cv)/rr*.8,s:-i*.6}; }
    return null; },[pfcR(c1,5)]); }
/* 파편: 면이 넷인 수정(앞 두 면 · 뒤 두 면) + 등 한가운데 빛나는 두 점 + 떨어지는 조각 */
function pfcShard(c1,big,ab,f){ const tip=10*big,tail=-14*big,u0=tip-8*big,hw=4.4*big,SV=[0,1,2].map(i=>Math.round((hsh(i*5+f*3+ab)-.5)*4*big));
  return pfcBake('cS'+big+c1+ab+f,ab,16,Math.max(tip,-tail+14*big)+1,(u,v)=>{ const av=Math.abs(v);
    if(u<=tip&&u>=tail){ const hf=u>=u0?hw*(tip-u)/(tip-u0):hw*(u-tail)/(u0-tail); if(av<=hf+.2){ if(Math.abs(u-u0)<1.3&&av<.8) return {m:0,e:1}; return {m:0,nu:u>=u0?.45:-.35,nv:av<.5?0:pfcSg(v)*.62}; } }
    for(let i=0;i<3-(f&1);i++){ const cu=tail-3*big-i*4.5*big-f,cv=SV[i]; if(Math.abs(u-cu)<1.1&&Math.abs(v-cv)<.6) return {m:0,s:1}; }
    return null; },[pfcR(c1,5)]); }
/* 사슬 끝: 미늘 달린 쇠 촉(면 둘 + 깎은 테) + 뒤의 고리. 날 끝 테는 속성 색으로 달아 있다 */
function pfcHook(c1,big,ab){ const k=big,hw=3*k,tip=9*k,u0=tip-6*k,bk=-5*k,P=[[tip,0],[u0,hw],[u0-2.5*k,hw*.55],[bk-.5*k,hw+2*k],[bk+1.2*k,hw*.3],[bk,0],[bk+1.2*k,-hw*.3],[bk-.5*k,-hw-2*k],[u0-2.5*k,-hw*.55],[u0,-hw]];
  return pfcBake('cH'+big+c1+ab,ab,16,Math.max(tip,-bk+6*k)+1,(u,v)=>{ const q=pfcPoly(P,u,v);
    if(q) return q.d<1?{m:1,nu:q.ou*.75,nv:q.ov*.75,s:1}:{m:0,nu:u>u0-2?.3:-.2,nv:Math.abs(v)<.5?0:pfcSg(v)*.45};
    const d=pfHy(u-(bk-2.2*k),v); if(d<=2.2*k&&d>=1*k){ const t=(d-1.6*k)/(.6*k); return {m:0,nu:(u-(bk-2.2*k))/d*t*.8,nv:v/d*t*.8}; }
    return null; },[pfcR(pfcSteel,5),pfcR(c1,5)]); }
/* 도끼: 원통 자루 + 납작한 날(테만 깎였다) · 벼린 날끝은 속성 색. 도는 것은 8칸으로 끊는다 */
const PFC_AX=[[.06,-.02],[.16,-.46],[.52,-.36],[.4,-.06],[.52,.2],[.24,.16],[.06,.06]];
function pfcAxe(c1,big,rb){ const k=PXU*big,P=PFC_AX.map(q=>[q[0]*k,q[1]*k]);
  return pfcBake('cX'+big+c1+rb,rb,8,.62*k,(u,v)=>{ const q=pfcPoly(P,u,v);
    if(q){ if(q.d<1.6){ const edge=q.ou>.2&&u>.3*k; return {m:edge?1:0,nu:q.ou*.8,nv:q.ov*.8,s:edge?1:0}; } return {m:0,nu:(u-.3*k)/(.3*k)*.35,nv:v/(.4*k)*.35}; }
    if(Math.abs(u)<=.36*k&&Math.abs(v)<=1.1*big) return {m:2,nv:v/(1.1*big)*.85,s:Math.abs(u)>.3*k?-1:0};
    return null; },[pfcR(pfcSteel,5),pfcR(c1,5),pfcR(pfcWood,4)]); }
/* 칼: 등날 선 칼날 + 쇠 코등이 + 감은 손잡이(속성 색) */
function pfcKnife(c1,big,rb){ const k=big,bt=8.4*k;
  return pfcBake('cK'+big+c1+rb,rb,8,bt+1,(u,v)=>{ const av=Math.abs(v);
    if(u>=-1*k&&u<=bt){ const hf=2.4*k*(bt-u)/(bt+k)+.3; if(av<=hf) return {m:0,nu:.2,nv:av<.5?0:pfcSg(v)*.65}; }
    if(u>=-2.2*k&&u<-1*k&&av<=2.6*k) return {m:0,nv:v/(2.6*k)*.5,s:-1};
    if(u>=-6.5*k&&u<-2.2*k&&av<=1.3*k) return {m:1,nv:v/(1.3*k)*.85,s:(Math.floor(u)&1)?-1:0};
    return null; },[pfcR(pfcSteel,5),pfcR(c1,5)]); }
/* 잎: 가운데 잎맥에서 접힌 두 면 + 곁맥 · 꼭지. 흔들림은 4칸 */
function pfcLeaf(c1,big,ab){ const L=8.4*big,hw=3.2*big;
  return pfcBake('cF'+big+c1+ab,ab,16,L+3,(u,v)=>{ const av=Math.abs(v);
    if(u>=-L&&u<=L){ const t=(u+L)/(2*L),hf=hw*Math.pow(Math.sin(Math.PI*t),.8); if(av<=hf){ if(av<.5) return {m:0,nu:u/L*.3,s:1}; const vein=av<hf-.8&&(Math.floor(u+av*1.3)%3+3)%3===0; return {m:0,nu:u/L*.3,nv:pfcSg(v)*.55,s:vein?-1:0}; } }
    if(u<-L&&u>=-L-2.5*big&&av<.6) return {m:0,s:-1};
    return null; },[pfcR(c1,5)]); }
/* 원반: 정면으로 보이는 고리(도넛 꼴) + 갈고리 날 넷(속성 색). 날이 도는 것은 8칸 */
function pfcDisc(c1,big,f){ const ro=7.6*big,ri=ro*.42,tm=(ro+ri)/2,ht=(ro-ri)/2,sp=f*PFT/32;
  return pfLit('cD'+big+c1+f,2*Math.ceil(ro+2.8*big)+2,2*Math.ceil(ro+2.8*big)+2,(x,y)=>{ const d=pfHy(x,y);
    if(d>=ri&&d<=ro){ const t=(d-tm)/ht; return {m:0,nx:x/d*t*.95,ny:y/d*t*.95}; }
    if(d>ro&&d<=ro+2.8*big){ const an=Math.atan2(y,x)-sp; for(let i=0;i<4;i++){ const df=((an-i*PFT/4)%PFT+PFT)%PFT; if(df<.55&&d<=ro+2.8*big*(1-df/.55)) return {m:1,nx:x/d*.6,ny:y/d*.6}; } }
    return null; },[pfcR(pfcSteel,5),pfcR(c1,5)]); }
/* 해골: 공 꼴 머리뼈 + 아래를 보는 턱 + 눈구멍 속 속성 색 불빛(두 점) */
function pfcSkull(c1,big){ const r=5.6*big;
  return pfLit('cZ'+big+c1,2*Math.ceil(r)+4,2*Math.ceil(r*1.25)+4,(x,y)=>{ const cy=-r*.2,d=pfHy(x,y-cy),ax=Math.abs(x);
    const eye=pfHy(ax-r*.42,y-cy-r*.05); if(eye<=r*.3) return eye<=r*.13+.3?{m:1,s:9}:{m:2,s:-1};
    if(ax<=.8*big&&y>cy+r*.3&&y<=cy+r*.55) return {m:2};
    if(d<=r) return {m:0,nx:x/r,ny:(y-cy)/r};
    if(ax<=r*.58&&y>cy&&y<=cy+r*1.25){ const teeth=y>cy+r*.95&&y<cy+r*1.12&&(Math.floor(x+r)&1); return {m:teeth?2:0,nx:x/(r*.6)*.5,ny:.55}; }
    return null; },[pfcR(pfcBone,4),pfcR(c1,5),pfcR(pfcInk,2)]); }
/* 해골 뒤의 넋불: 뒤로 갈수록 가늘어지는 불꼬리. 혀 모양 테는 4칸으로 바뀌고 끝은 낱칸으로 깎인다 */
function pfcFlame(c1,big,ab,f){ const r=5.6*big,L=r*3.8;
  return pfcBake('cY'+big+c1+ab+f,ab,16,r*.6+L+1,(u,v)=>{ if(u>-r*.5||u<-r*.5-L) return null; const t=(-u-r*.5)/L,av=Math.abs(v),w=r*1.05*Math.pow(1-t,.7)*(.72+.4*hsh(Math.floor(-u/2.2)+f*5+(v<0?9:0)));
    if(av>w) return null; if(t>.55&&hsh(Math.floor(u)*3+Math.floor(v)*11+f)<(t-.55)*2.2) return null; return {m:0,s:av<w*.4&&t<.45?2:t>.6?-1:0}; },[pfcR(c1,5)]); }
/* 도트 표 하나를 굽는다: 테('o' 같은 칸)에서 떨어진 정도로 면의 방향을 셈해(가장자리만 둥글게) 빛을 받는다. rad = 깎는 너비 */
function pfcSpr(key,rows,M,fl,big,rad,R){ const H=rows.length,W=Math.max(...rows.map(r=>r.length)),sw=Math.ceil(W*big),shh=Math.ceil(H*big),
    at=(i,j)=>{ if(j<0||j>=H) return null; const r=rows[j],ii=fl?W-1-i:i; return ii>=0&&ii<r.length?M[r[ii]]||null:null; };
  return pfLit(key,sw,shh,(x,y)=>{ const i=Math.floor((x+sw/2-.5)/big),j=Math.floor((y+shh/2-.5)/big),p=at(i,j); if(!p) return null; if(p.o) return {m:p.m,s:-9};
    let nx=0,ny=0; for(let dj=-rad;dj<=rad;dj++) for(let di=-rad;di<=rad;di++){ if(!di&&!dj) continue; const q=at(i+di,j+dj); if(!q||q.o){ const w=1/(di*di+dj*dj); nx+=di*w; ny+=dj*w; } }
    const l=pfHy(nx,ny); if(l>0){ const k=Math.min(.85,l*.7)/l; nx*=k; ny*=k; } return {m:p.m,nx,ny,s:p.s||0,e:p.e}; },R); }
function pxFxProj(p,st,v,py,a,big){ g.globalAlpha=1; const {c1}=st,x=p.x,ab=pfcQ(a,16),f=pfcF(12,4); let cv=null;
  switch(v){
   case 'arrow': case 'bigarrow': case 'bolt': case 'stake': cv=pfcArrow(v,c1,big,ab,f); break;
   case 'bullet': cv=pfcBullet(c1,big,ab,f); break;
   case null: case undefined: case 'orb': cv=pfcOrb(c1,big,ab,f); break;
   case 'shard': cv=pfcShard(c1,big,ab,f); break;
   case 'chain': cv=pfcHook(c1,big,ab); break;
   case 'axe': cv=pfcAxe(c1,big,(pfcQ(a,8)+pfcF(12,8))%8); break;
   case 'knife': cv=pfcKnife(c1,big,(pfcQ(a,8)+pfcF(9,8))%8); break;
   case 'leaf': cv=pfcLeaf(c1,big,(ab+[0,1,0,-1][pfcF(8,4)]+16)%16); break;
   case 'disc': cv=pfcDisc(c1,big,pfcF(15,8)); break;
   case 'skull': pfDraw(pfcFlame(c1,big,ab,f),x,py); cv=pfcSkull(c1,big); break;
   case 'dog': { const run=pfcF(10,2),fl=Math.cos(a)<0; pfDraw(pfcSpr('cG'+run+fl+big+c1,PF_DOG[run],{o:{m:1,o:1},w:{m:0},c:{m:1},k:{m:2}},fl,big,2,[pfcR('#e4ecf6',4),pfcR(c1,5),pfcR(pfcInk,2)]),x,py-run/PXU); return true; }
   case 'robot': { const on=pfcF(6,2),b=pfcF(14,2); pfDraw(pfcSpr('cT'+on+big+c1,PF_BOT,{o:{m:1,o:1},w:{m:0},c:{m:1},k:{m:2},a:on?{m:3,s:9}:{m:3,s:-1}},false,big,1,[pfcR('#c8cfdc',4),pfcR(c1,5),pfcR(pfcInk,2),pfcR('#ff5a2a',4)]),x,py-b/PXU); return true; }
   default: return false; }
  pfDraw(cv,x,py); return true; }

/* ── 맞는 범위 표시(feel.js): 꽉 찬 선으로 두르지 않고 도넛 토막과 모서리만 찍는다. 반지름 · 길이는 실제 범위와 한 점까지 같다.
   시간은 네 단계로 끊겨 토막이 짧아지고, 테 바깥 한 점은 어두운 색이라 어떤 바닥에서도 읽힌다 ── */
function pxFxTele(f,foe,q){ g.globalAlpha=1; const col=foe?'#ff5a6e':'#8fe9ff',dk=foe?'#7a1f33':'#2b6f86',k=1-q*q,th=foe?.11:.08; if(k<=.05) return;
  const kq=Math.ceil(k*4)/4,M=[pfRamp(col,3),pfRamp(dk,2)],hw=foe?2.6:2;
  if(f.k==='circle'){ const Rp=Math.round(f.r*PXU),n=Math.max(6,Math.min(16,Math.round(f.r*3.2))),per=PFT/n,off=pfbA(f.t0,per,4)*per/4,len=per*.5*kq,W=Rp*2+8;
    pfDraw(pfLit('bTc'+Rp+'|'+n+'|'+off.toFixed(2)+'|'+kq+(foe?1:0),W,W,(px,py)=>{ const T=pfbTorus(px,py,Rp,hw); if(!T) return null; let rel=(Math.atan2(py,px)-off)%per; if(rel<0) rel+=per; if(rel>len) return null;
      return Math.abs(T[2])>.62?{m:1,nx:T[0],ny:T[1]}:{m:0,nx:T[0]*.6,ny:T[1]*.6,s:.8}; },M),f.x,f.y,Rp-hw); }
  else if(f.k==='arc'){ const Rp=Math.round(f.r*PXU),a0=f.a-f.half,a1=f.a+f.half,n=Math.max(3,Math.round(f.half*f.r*1.4)),st=(a1-a0)/n,r0=Rp*(1-.3*kq),W=Rp*2+8,ea=[a0,a1].map(t=>[Math.cos(t),Math.sin(t)]);
    /* 부채꼴이 놓인 네모만 굽는다(열쇠에 적힌 각도로 재고 · 남는 칸을 넉넉히 둔다). 칸 좌표는 그대로라 찍히는 점이 같다 */
    const B=pfArcBB(Rp+hw+1.5,Math.max(0,Math.min(r0,Rp-hw)-1.5),+f.a.toFixed(2),+f.half.toFixed(2),hw+4),h2=W/2,X0=Math.max(0,Math.floor(h2+B[0])),Y0=Math.max(0,Math.floor(h2+B[1])),X1=Math.min(W,Math.ceil(h2+B[2])),Y1=Math.min(W,Math.ceil(h2+B[3]));
    pfaPut('bTa'+Rp+'|'+f.a.toFixed(2)+'|'+f.half.toFixed(2)+'|'+kq+(foe?1:0),Math.round(f.x*PXU),Math.round(f.y*PXU),X0-h2,Y0-h2,X1-h2,Y1-h2,(px,py)=>{ for(const e of ea){ const al=px*e[0]+py*e[1],ac=-px*e[1]+py*e[0]; if(al>=r0&&al<=Rp+hw&&Math.abs(ac)<=hw) return Math.abs(ac)>hw-1?{m:1,nx:-e[1]*Math.sign(ac),ny:e[0]*Math.sign(ac)}:{m:0,s:.6,nx:e[0]*.3,ny:e[1]*.3}; }
      const T=pfbTorus(px,py,Rp,hw); if(!T) return null; const rel=pfbW(Math.atan2(py,px)-a0); if(rel<0||rel>a1-a0) return null; const i=Math.floor(rel/st),b=st*(i+.5-.3*kq); if(rel<b||rel>b+st*.6*kq) return null;
      return Math.abs(T[2])>.62?{m:1,nx:T[0],ny:T[1]}:{m:0,nx:T[0]*.6,ny:T[1]*.6,s:.8}; },M); }
  else if(f.k==='seg'&&f.x1!==undefined){ const dx=f.x1-f.x0,dy=f.y1-f.y0,L=Math.sqrt(dx*dx+dy*dy)||1,nx=dx/L,ny=dy/L,px=-ny*f.w/2,py=nx*f.w/2,c=Math.min(L*.25,.6)*kq;
    for(const pass of [0,1]) for(const e of [[f.x0,f.y0,1],[f.x1,f.y1,-1]]) for(const sg of [1,-1]){ const cx=e[0]+px*sg,cy=e[1]+py*sg,w=pass?th*.9:th*.9+2/PXU,cl=pass?col:dk; pfBand(cx,cy,cx+nx*c*e[2],cy+ny*c*e[2],w,cl); pfBand(cx,cy,cx-px*sg*.5*kq,cy-py*sg*.5*kq,w,cl); } } }

/* ── 장판(zoneFx): 바닥에 눕힌 도넛 토막 셋이 천천히 돈다(16칸씩 멈춰 서며). 토막 앞머리 안쪽은 밝은 속성 색 ── */
function pxFxZone(z,E){ g.globalAlpha=1; const Rz=Math.round(z.r*.94*PXU),per=PFT/3,off=pfbA(now*.6,per,16)*per/16,W=Rz*2+8,c2=E[1]&&E[1][0]==='#'?E[1]:PFW;
  pfDraw(pfLit('bZ'+Rz+'|'+off.toFixed(2)+E[0]+c2,W,W,(px,py)=>{ const T=pfbTorus(px,py,Rz,2); if(!T) return null; let rel=(Math.atan2(py,px)-off)%per; if(rel<0) rel+=per; if(rel>per*.6) return null;
    return {m:Math.abs(T[2])>.7?1:rel>per*.42&&T[2]<0?2:0,nx:T[0],ny:T[1]}; },pfbM(E[0],c2)),z.x,z.y,Rz-2); }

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
/* 뿌리 한 토막(한 점 간격으로 겹쳐 찍어 줄기를 만든다): 지나가는 방향에 수직으로 둥근 원통의 단면 · dk면 껍질 결(한 단계 어둡게) */
function pfcRootSl(ab,wi,dk,R){ const hw=[1.2,1.6,2.1][wi],t=ab*PFT/16,px=-Math.sin(t),py=Math.cos(t);
  return pfLit('cRl'+ab+wi+dk,2*Math.ceil(hw)+2,2*Math.ceil(hw)+2,(x,y)=>{ if(x*x+y*y>hw*hw) return null; const k=(x*px+y*py)/hw*.85; return {m:0,nx:px*k,ny:py*k,s:dk?-1:0}; },R); }
/* 뿌리: 시전자 발밑부터 맞은 곳까지 땅을 따라 굽이치는 줄기(땅에 누운 원통 · 껍질 결) · 마디의 혹 · 끝에 돋는 싹(가운데에서 접힌 잎 둘) */
function pxFxRoot(p,c1){ const dx=p.x-p.sx,dy=p.y-p.sy,L=pfHy(dx,dy)||1,nx=dx/L,ny=dy/L,M=Math.max(3,Math.floor(L*4)),sd=(p.t0||0)*7+(p.sx||0)*3,P=[],R=[pfcR(pfcWood,5),pfcR('#5fbf4a',4)];
  for(let k=0;k<=M;k++){ const u=k/M,s=Math.sin(k*1.9+sd)*.13*(k<M?1:0)*(k?1:0); P.push([p.sx+dx*u-ny*s,p.sy+dy*u+nx*s,.1+.1*(1-u)+.05*hsh(k+sd)]); }
  let st=0; for(let k=1;k<=M;k++){ const A=P[k-1],B=P[k],ex=B[0]-A[0],ey=B[1]-A[1],n=Math.max(1,Math.round(pfHy(ex,ey)*PXU)),ab=pfcQ(Math.atan2(ey,ex),16),wi=B[2]>.19?2:B[2]>.14?1:0;
    for(let i=0;i<n;i++,st++){ const dk=hsh(Math.floor(st/3)+sd)>.74?1:0; pfDraw(pfcRootSl(ab,wi,dk,R),A[0]+ex*i/n,A[1]+ey*i/n); } }
  const kn=pfLit('cRk',6,6,(x,y)=>{ const d=pfHy(x,y); return d<=2.4?{m:0,nx:x/2.4*.85,ny:y/2.4*.85,s:-1}:null; },R);
  for(let k=2;k<M;k+=3) if(P[k][2]>.15) pfDraw(kn,P[k][0],P[k][1]);
  const t=pfcF(6,2),lf=(x,y,cx,cy,an)=>{ const c=Math.cos(an),s=Math.sin(an),lu=(x-cx)*c+(y-cy)*s,lv=-(x-cx)*s+(y-cy)*c; if((lu/3.4)**2+(lv/1.5)**2>1) return null; const nv=Math.abs(lv)<.45?0:pfcSg(lv)*.6; return {m:1,nx:-nv*s,ny:nv*c,s:Math.abs(lv)<.45?1:0}; };
  pfDraw(pfLit('cRs'+t,16,14,(x,y)=>{ if(Math.abs(x)<=.7&&y>=-4.5&&y<=6) return {m:1,nx:x/.7*.8,s:-1}; return lf(x,y,-3.2,-4.4-t*.7,-2.55)||lf(x,y,3.2,-5.2+t*.7,-.6); },R),p.x,p.y-.25); }
/* 사슬: 시전자와 투사체를 잇는 쇠고리 줄. 정면으로 보이는 고리(도넛 꼴)와 옆으로 선 고리(막대)가 엇갈리고, 네 번째 고리마다 속성 색으로 달아 있다 */
function pxFxChain(x0,y0,x1,y1,c1){ const dx=x1-x0,dy=y1-y0,L=pfHy(dx,dy); if(L<.1) return; const N=Math.max(1,Math.floor(L/.2)),ux=dx/N,uy=dy/N,ab=pfcQ(Math.atan2(dy,dx),32),R=[pfcR(pfcSteel,4),pfcR(c1,5)],
    ring=m=>pfcBake('cL'+ab+m+c1,ab,32,4,(u,v)=>{ const e=pfHy(u/3.1,v/2.3); if(e>1||(u/1.5)**2+(v/.8)**2<1) return null; const t=(e-.74)/.26,l=pfHy(u,v)||1; return {m,nu:u/l*t*.85,nv:v/l*t*.85}; },R),
    bar=pfcBake('cB'+ab,ab,32,4,(u,v)=>(u/3.2)**2+(v/.95)**2<=1?{m:0,nu:u/3.2*.4,nv:v/.95*.85}:null,R);
  for(let i=1;i<N;i+=2) pfDraw(bar,x0+ux*(i+.5),y0+uy*(i+.5));
  for(let i=0;i<N;i+=2) pfDraw(ring(i%4?0:1),x0+ux*(i+.5),y0+uy*(i+.5)); }
/* 벽: 팀 색 벽돌을 쌓는다(벽돌마다 테가 깎이고 면이 조금씩 다른 쪽을 본다 · 모서리가 떨어진 벽돌도 있다).
   빛나는 줄눈이 벽돌 하나씩 훑고 지나가며 그 벽돌을 밝힌다(9칸/초로 끊는다) */
const pfHex=rgb=>'#'+rgb.split(',').map(v=>(+v).toString(16).padStart(2,'0')).join('');
function pxFxWall(w){ const sn=v=>Math.round(v*PXU)/PXU,x0=sn(w.x0),y0=sn(w.y0),x1=sn(w.x1),y1=sn(w.y1),Wp=Math.round((x1-x0)*PXU),Hp=Math.round((y1-y0)*PXU); if(Wp<2||Hp<2) return;
  const base=pfHex(TC[w.team]||'200,200,200'),cols=Math.max(1,Math.round(Wp/10)),rows=Math.max(1,Math.round(Hp/5)),cw=Wp/cols,rh=Hp/rows,f=((now*9)|0)%(cols+rows+6);
  pfDraw(pfLit('cW'+Wp+'x'+Hp+base+f,Wp,Hp,(x,y)=>{ const i=x+Wp/2-.5,j=y+Hp/2-.5; if(i<1||j<1||i>=Wp-1||j>=Hp-1) return {m:1,s:-1};
    const r=Math.floor(j/rh),off=r&1?cw/2:0,ci=Math.floor((i-off)/cw),bx0=Math.max(1,ci*cw+off),bx1=Math.min(Wp-1,(ci+1)*cw+off),by0=r*rh,by1=Math.min(Hp-1,by0+rh),hot=ci+r===f;
    const dl=i-bx0,dr=bx1-1-i,dt=j-by0,db=by1-1-j; if(dl<1||dt<1) return hot?{m:0,e:1}:{m:1,s:-1};
    if(dl<2&&dt<2&&hsh(ci*3+r*5+Wp)>.62) return {m:1,s:-1};
    const mn=Math.min(dl-1,dr,dt-1,db); if(mn<1) return {m:0,nx:mn===dl-1?-.7:mn===dr?.7:0,ny:mn===dt-1?-.7:mn===db?.7:0,s:hot?1:-1};
    return {m:0,nx:(hsh(ci*7+r*13)-.5)*.35,ny:(hsh(ci*11+r*3)-.5)*.35,s:hot?1:-1}; },[pfcR(base,5),pfcR(pfSh(base,.55),3)]),(x0+x1)/2,(y0+y1)/2); }
/* 시전 문양: 바닥에 눕힌(세로를 눌러 그린) 끊긴 도넛 고리 두 겹과 네 갈래 별. 15도씩 끊어 돌며, 흐려지지 않고 토막이 하나씩 빠져 사라진다 */
function pfSeg(ro,ri,a0,a1,col){ g.fillStyle=col; g.beginPath(); g.arc(0,0,ro,a0,a1); g.arc(0,0,ri,a1,a0,true); g.closePath(); g.fill(); }
function pxFxSigil(r,q){ const x=r.e.x,y=r.e.y+.15,Rq=Math.round((r.ult?2.3:1.5)*(.6+.4*Math.min(1,q*3))*PXU/2)*2,o1=1-pfCl((q-.5)/.3,0,1),o2=1-pfCl((q-.68)/.3,0,1),n=r.ult?8:6,cnt=r.ult?16:12,SQ=.46,
    b=((Math.floor(now*2.2/(PFT/24))%24)+24)%24,oo=(b%2)*PFT/24,oi=-(b%4)*PFT/24,m1=Math.ceil(cnt*o1),m2=Math.ceil(n*o2),W=Rq*2+10,H=Math.ceil((Rq+6)*SQ)*2+6,sz=Math.round((.16*o2+.05)*PXU)+2,c2=k2(r);
  if(m1<=0&&m2<=0) return;
  /* 별 자리 · 고리 띠는 굽는 동안 한 번만 셈한다(칸마다 다시 셈하지 않는다 · 결과는 같다) */
  const SX=[],SY=[],R2=Rq*.7,ring=(R,num,show,off,gap,ss,px,gy,d,th)=>{ if(show<=0) return null; const t=(d-R)/2.3; if(t<-1||t>1) return null; let rel=(th-off)%PFT; if(rel<0) rel+=PFT; const j=Math.floor(rel/(PFT/num)); if(j>=show||rel-j*PFT/num>PFT/num*gap) return null;
      return {m:Math.abs(t)>.7?1:0,nx:px/(d||1)*t*.8,ny:gy/(d||1)*t*.5,s:ss}; };
  for(let j=0;j<m2;j++){ const an=oi+(j+.75)*PFT/n; SX.push(Math.cos(an)*Rq*.86); SY.push(Math.sin(an)*Rq*.86*SQ); }
  pfDraw(pfLit('bG'+Rq+'|'+n+'|'+(b%4)+'|'+m1+'|'+m2+'|'+sz+r.c+c2,W,H,(px,py)=>{ const gy=py/SQ,d=Math.sqrt(px*px+gy*gy);
    for(let j=0;j<m2;j++){ const sx=SX[j],sy=SY[j],ax=Math.abs(px-sx),ay=Math.abs(py-sy)*1.4; if(ax>sz||ay>sz) continue; const sm=ax+ay; if(sm<sz) return sm>sz-1.3?{m:1,nx:(px-sx)/sz,ny:(py-sy)/sz}:ax<1&&ay<1.4?{m:2,e:1}:{m:2,nx:(px-sx)/sz*.7,ny:(py-sy)/sz*.7}; }
    const t1=(d-Rq)/2.3,t2=(d-R2)/2.3; if((m1<=0||t1<-1||t1>1)&&(m2<=0||t2<-1||t2>1)) return null; const th=Math.atan2(gy,px);
    return ring(Rq,cnt,m1,oo,.62,.4,px,gy,d,th)||ring(R2,n,m2,oi,.5,-.8,px,gy,d,th); },pfbM(r.c,c2)),x,y); }
const k2=r=>r.c2&&r.c2[0]==='#'?r.c2:PFW;

/* ── 맞는 자리 불꽃(타격 도트): feel.js가 쌓아 두는 타격(imps)을 도트 화면에서는 여기서 속성마다 다른 모양으로 굽는다.
   불(불혀가 솟고 불똥 · 연기) · 얼음(면이 둘인 수정 가시가 튀었다가 부서진다) · 번개(두 모양을 번갈아 서는 갈래 번개) · 독(둥근 방울이 튀고 터져 고리가 된다)
   · 신성(네 갈래 십자 별과 도는 빛 알갱이) · 어둠(검은 속을 감아 드는 초승달 셋 → 한 점으로 오그라든다) · 물(바닥에 눕힌 고리와 튀는 물방울) · 그 밖(면이 나뉜 별 섬광과 튀는 조각).
   5장으로 끊어 멈춰 서고, 사라질 때는 흐려지지 않고 작아지거나 덩어리째 빠진다. 난수는 쓰지 않는다(흔들림은 hsh) */
const PFD_EL={fire:'f',hell:'f',forge:'f',powder:'f',ice:'i',snow:'i',royal:'l',blue:'l',spirit:'l',curse:'p',nature:'p',holy:'h',justice:'h',mind:'h',dream:'h',shadow:'d',arcane:'d',blood:'d',water:'w'};
const PFD_K={basic:.8,skill:1,shot:.75,tick:.45};
let pfdCM=null;
const pfdCls=c=>{ if(!pfdCM){ pfdCM={}; if(typeof EL!=='undefined') for(const k in EL) if(!pfdCM[EL[k][0]]) pfdCM[EL[k][0]]=PFD_EL[k]||'x'; } return pfdCM[c]||'x'; };
/* 선분까지의 거리: [거리², 선분 위 0~1, 옆으로 잰 부호 있는 거리] */
function pfdSeg(x,y,ax,ay,bx,by){ const ex=bx-ax,ey=by-ay,l2=ex*ex+ey*ey||1,t=pfCl(((x-ax)*ex+(y-ay)*ey)/l2,0,1),qx=x-ax-ex*t,qy=y-ay-ey*t; return [qx*qx+qy*qy,t,(-qx*ey+qy*ex)/Math.sqrt(l2)]; }
function pfdSpark(cl,R,fr,dq,c1,c2){ const da=dq*PFT/8,dx=Math.cos(da),dy=Math.sin(da),S=Math.ceil(R*2.6)*2+6,sd=dq*3+R,cc=c2&&c2[0]==='#'?c2:PFW,
    M=[pfRamp(c1,4),pfRamp(cc,3),pfRamp(pfSh(c1,.5),3),pfRamp('#584e66',3)],K='pd'+cl+'|'+R+'|'+fr+'|'+(cl==='x'||cl==='i'||cl==='w'?dq:0)+'|'+c1+cc;
  const fn=(()=>{
  if(cl==='f'){ /* 불: 세 갈래 불혀가 위로 솟는다(혀끝은 장마다 옆으로 핥는다) · 속은 스스로 빛남 · 식으면 불똥이 오르고 연기 한 덩이 */
    const gr=[.55,1,1,.66,.3][fr],T=[[-.48,1.0],[0,1.5],[.48,.9]].map((t,j)=>[t[0]*R,t[1]*R*gr,j]),EM=fr>=2?[0,1,2].map(j=>[Math.round((hsh(j+sd)-.5)*R*1.3),Math.round(-R*(.9+.35*fr)-hsh(j*3+sd)*R*.4),j&1?2:3]):[],sm=fr>=3?[0,-R*(.75+.3*fr),R*.32+fr*.5]:null;
    return (x,y)=>{ for(const e of EM) if(x>=e[0]&&x<e[0]+e[2]&&y>=e[1]&&y<e[1]+e[2]) return fr<=3?{m:1,s:3}:{m:0,s:1};
      if(sm){ const ex=x-sm[0],ey=y-sm[1],d=pfHy(ex,ey); if(d<sm[2]&&!(fr>=4&&d>sm[2]*.5&&pfaE(x,y,.35,sd,3))) return {m:3,nx:ex/sm[2]*.85,ny:ey/sm[2]*.85}; }
      const base=R*.35; for(const t of T){ if(t[1]<2) continue; const tt=(base-y)/t[1]; if(tt<0||tt>1) continue; const xc=t[0]+Math.sin(tt*3.2+fr*1.7+t[2])*R*.13*tt,wd=R*.46*Math.pow(tt,.3)*Math.pow(1-tt,.7)+(tt<.25?R*.14:0),ox=x-xc; if(Math.abs(ox)>wd) continue;
        const ln=ox/Math.max(1,wd); if(fr<=2&&Math.abs(ln)<.45&&tt<.55) return {m:1,e:1}; return {m:Math.abs(ln)<.6&&tt<.7?1:0,nx:ln*.8,ny:-.25,s:(Math.abs(ln)>.8?-1:0)+(fr>=3?-.5:0)}; } return null; }; }
  else if(cl==='i'){ /* 얼음: 면이 둘인 수정 가시 여섯(맞은 쪽으로 긴 것) · 속줄은 앞 장만 빛남 → 가시가 두 토막으로 갈라져 밀려나고 끝에는 작은 조각이 떨어진다 */
    const gr=[.55,1,1,1,0][fr],P=[]; for(let j=0;j<6;j++){ const t=da+j*PFT/6+(hsh(j+sd)-.5)*.35,al=.6+.4*Math.max(0,Math.cos(t-da)); P.push([Math.cos(t),Math.sin(t),R*1.15*al*gr*(.8+.25*hsh(j*5+sd)),j]); }
    const SH=fr>=3?[0,1,2,3].map(j=>{ const t=da+j*1.7+sd; return [Math.round(Math.cos(t)*R*(.7+.2*fr)),Math.round(Math.sin(t)*R*.6+(fr-2)*R*.3),2]; }):[];
    return (x,y)=>{ for(const e of SH) if(x>=e[0]&&x<e[0]+e[2]&&y>=e[1]&&y<e[1]+e[2]) return {m:1,s:fr>=4?-1:1};
      if(!gr) return null; for(const p of P){ const off=fr>=3?3:0,u=x*p[0]+y*p[1]-off,v=-x*p[1]+y*p[0],Ls=p[2]; if(u<0||u>Ls) continue; if(fr>=3&&u>Ls*.42&&u<Ls*.6) continue; const hw=R*.2*(u<Ls*.3?u/(Ls*.3):(Ls-u)/(Ls*.7))+.4; if(Math.abs(v)>hw) continue;
        const sg=v<0?-1:1; if(fr<=1&&Math.abs(v)<.7&&u<Ls*.7) return {m:1,e:1}; return {m:0,nx:-p[1]*sg*.75+p[0]*.25,ny:p[0]*sg*.75+p[1]*.25}; }
      if(fr<=1&&x*x+y*y<R*R*.08) return {m:1,e:1}; return null; }; }
  else if(cl==='l'){ /* 번개: 가운데에서 갈래 셋(꺾인 선 · 가지 하나씩). 빛 그 자체라 속은 스스로 빛나고 둘레는 속성 색 · 두 모양을 번갈아 선다 → 바깥 토막만 남았다가 튀는 점 */
    const alt=fr&1,FK=[]; for(let j=0;j<3;j++){ const t=da+Math.PI+(j-1)*1.25+(hsh(j+sd+alt*9)-.5)*.5,P=[[0,0]]; let px=0,py=0; for(let k=1;k<=4;k++){ const tt=t+(hsh(k*7+j*3+alt*13+sd)-.5)*1.1,st=R*(.32+.06*k)*(fr?1:.6); px+=Math.cos(tt)*st; py+=Math.sin(tt)*st; P.push([px,py]); } FK.push(P); }
    const LX=[],LY=[]; for(let j=0;j<4;j++){ const t=da+j*1.6+sd; LX.push(Math.round(Math.cos(t)*R*1.2)); LY.push(Math.round(Math.sin(t)*R*1.2)); }
    return (x,y)=>{ if(fr>=4){ for(let j=0;j<4;j++){ const ex=LX[j],ey=LY[j]; if(x>=ex&&x<ex+2&&y>=ey&&y<ey+2) return {m:1,s:3}; } return null; }
      for(const P of FK){ for(let k=0;k<4;k++){ if(fr>=3&&k<2) continue; const q=pfdSeg(x,y,P[k][0],P[k][1],P[k+1][0],P[k+1][1]),w=(fr<=1?1.6:1.2)*(1-k*.15); if(q[0]<w*w*.36) return {m:1,e:1}; if(q[0]<(w+1)*(w+1)) return {m:0,s:1}; }
        if(fr<=2){ const b=P[2],e=[b[0]+(P[3][1]-b[1])*.6,b[1]-(P[3][0]-b[0])*.6],q=pfdSeg(x,y,b[0],b[1],e[0],e[1]); if(q[0]<.5) return {m:1,e:1}; if(q[0]<2.6) return {m:0,s:1}; } }
      if(fr<=2&&x*x+y*y<R*R*.07) return {m:1,e:1}; return null; }; }
  else if(cl==='p'){ /* 독: 가운데 일그러진 방울 + 튀는 작은 방울 다섯(공의 면) → 방울이 터져 고리가 되고, 가운데는 처지며 작아진다 */
    const B=[]; for(let j=0;j<5;j++){ const t=da+Math.PI+(j-2)*.9+(hsh(j+sd)-.5)*.4,d=R*(.45+.18*fr)*(.8+.3*hsh(j*3+sd)); B.push([Math.cos(t)*d,Math.sin(t)*d+(fr>=3?fr-2:0),R*.2*(.8+.4*hsh(j*7+sd)),j]); }
    const cr=R*[.4,.52,.46,.34,.2][fr];
    return (x,y)=>{ for(const b of B){ const ex=x-b[0],ey=y-b[1],d=pfHy(ex,ey),pop=fr>=2&&(b[3]+fr)%2===0; if(pop){ const rr=b[2]+1.2; if(d<=rr&&d>=rr-1.3) return {m:0,nx:ex/rr*.7,ny:ey/rr*.7}; continue; } if(fr>=4) continue; if(d<=b[2]) return {m:0,nx:ex/b[2]*.85,ny:ey/b[2]*.85}; }
      const ex=x,ey=y-(fr>=3?R*.15:0),t=Math.atan2(ey,ex),rr=cr*(1+.18*Math.sin(t*3+sd)); const d=pfHy(ex,ey*(fr>=3?.8:1)); if(d<=rr) return d<rr*.3&&fr<=1?{m:1,nx:-.3,ny:-.3}:{m:0,nx:ex/rr*.85,ny:ey/rr*.85,s:fr>=3?-.6:0};
      if(fr>=2&&fr<=3&&Math.abs(x-R*.12)<1.2&&y>0&&y<cr+R*.35) return {m:2,nx:(x-R*.12)*.5}; return null; }; }
  else if(cl==='h'){ /* 신성: 네 갈래 십자 별(세로가 길다 · 면이 나뉜다) + 빗금 작은 별 + 둘레를 도는 빛 알갱이 넷 → 별이 오그라들고 알갱이만 남는다 */
    const gk=[.7,1,.85,.5,0][fr],mr=R*(.55+.16*fr),mo=fr*.45;
    const GX=[],GY=[]; for(let j=0;j<4;j++){ const t=mo+j*PFT/4; GX.push(Math.round(Math.cos(t)*mr)); GY.push(Math.round(Math.sin(t)*mr*.8)); }
    return (x,y)=>{ for(let j=0;j<4;j++){ const ex=GX[j],ey=GY[j]; if(fr>=1&&x>=ex-1&&x<ex+1&&y>=ey-1&&y<ey+1) return {m:1,e:fr<=2?1:0,s:fr>2?2:0}; }
      if(!gk) return null; const ax=Math.abs(x),ay=Math.abs(y),Lv=R*1.25*gk,Lh=R*.85*gk,w0=R*.17*gk+.6;
      let inr=(ay<=Lv&&ax<=w0*(1-ay/Lv))||(ax<=Lh&&ay<=w0*(1-ax/Lh)); if(!inr&&fr<=2){ const u=(ax+ay)*.7071,v=Math.abs(ax-ay)*.7071,Ld=R*.5*gk; inr=u<=Ld&&v<=w0*.7*(1-u/Ld); } if(!inr) return null;
      if(ax+ay<w0*1.6&&fr<=2) return {m:1,e:1}; return {m:ax>ay?0:1,nx:Math.sign(x)*.55,ny:Math.sign(y)*.55}; }; }
  else if(cl==='d'){ /* 어둠: 가장 어두운 속(빛을 먹는다)과 속성 색 테 · 바깥에서 감아 드는 초승달 셋 → 한 점으로 오그라든다 */
    const cr=R*[.32,.5,.46,.3,.14][fr],ar=R*[1.1,1,.8,.55,.32][fr],th=R*[.3,.36,.32,.24,.16][fr]+.8;
    return (x,y)=>{ const d=pfHy(x,y); if(d<=cr) return d>cr-1.8?{m:1,nx:x/cr*.8,ny:y/cr*.8}:d>cr-3?{m:0,nx:-x/cr*.6,ny:-y/cr*.6}:{m:3,s:-1};
      if(d<=ar&&d>=ar-th-1){ let t=Math.atan2(y,x)-fr*.55-sd; t-=Math.floor(t/(PFT/3))*(PFT/3); const u=t/(PFT/3*.5); if(u<=1){ const tk=th*Math.sin(Math.PI*u); if(ar-d<=tk) return {m:u>.7?1:0,nx:x/d*.7*(ar-d<tk*.5?1:-1),ny:y/d*.7*(ar-d<tk*.5?1:-1),s:u<.25?-1:0}; } } return null; }; }
  else if(cl==='w'){ /* 물: 바닥에 눕힌 고리(세로를 눌렀다)가 퍼지고 물방울 다섯이 튀어 올랐다 떨어진다 */
    const rr=R*[.35,.6,.8,.95,1.05][fr],D=[]; for(let j=0;j<5;j++){ const t=-Math.PI/2+(j-2)*.55+dx*.35,s=R*(.4+.3*fr),g2=fr>=3?(fr-2)*R*.35:0; D.push([Math.cos(t)*s,Math.sin(t)*s*.9+g2,R*.15*(fr>=4?.7:1)+.6]); }
    return (x,y)=>{ for(const p of D){ const ex=x-p[0],ey=y-p[1],d=pfHy(ex,ey); if(d<=p[2]) return {m:0,nx:ex/p[2]*.85,ny:ey/p[2]*.85}; }
      if(fr>=4) return null; const ey=y*2.2,d=pfHy(x,ey),hw=Math.max(1.2,R*.14*(1-fr*.18)); if(Math.abs(d-rr)<=hw){ const t=(d-rr)/hw; return {m:fr<=1&&Math.abs(t)<.35?1:0,nx:x/(d||1)*t*.8,ny:ey/(d||1)*t*.5}; } return null; }; }
  else { /* 그 밖(쇠 · 짐승 · 흙 · 바람 …): 맞은 쪽에 수직으로 긴 별 섬광(면이 나뉜 뿔) → 가운데가 뚫리며 뿔이 짧아지고, 2점 조각이 맞은 쪽으로 튄다 */
    const ro=R*[.75,1.1,1,.7,0][fr],ri=ro*.4,CH=fr>=2?[0,1,2,3].map(j=>{ const t=da+(hsh(j+sd)-.5)*1.5,d=R*(.6+.35*(fr-1))*(.8+.4*hsh(j*3+sd)); return [Math.round(Math.cos(t)*d),Math.round(Math.sin(t)*d),2]; }):[],hole=fr>=2?ro*[0,0,.3,.55,1][fr]:0;
    return (x,y)=>{ for(const e of CH) if(x>=e[0]&&x<e[0]+e[2]&&y>=e[1]&&y<e[1]+e[2]) return {m:fr<=2?1:0,s:fr>=4?-1:1};
      if(!ro) return null; const u=x*dx+y*dy,v=-x*dy+y*dx,X2=u*1.35,Y2=v*.85; const s=pfaStar(X2*dx-Y2*dy,X2*dy+Y2*dx,ro,ri,8,da+.39); if(!s) return null; if(hole&&pfHy(X2,Y2)<hole) return null;
      if(s.k<.3&&fr<=1) return {m:1,e:1}; return {m:fr<=1?1:0,nx:s.nx,ny:s.ny}; }; }
  })();
  return pfLit(K,S,S,fn,M); }
function pfdImps(){ if(typeof imps==='undefined'||typeof OPT==='undefined'||!OPT.imp) return; const live=pfOn();
  for(const m of imps){ if(m.k==='pxd'){ if(!live){ m.k=m.pk; continue; } } else if(live&&PFD_K[m.k]){ m.pk=m.k; m.k='pxd'; } else continue;
    const q=(now-m.t0)/m.dur; if(q<0||q>=1) continue; const fr=Math.min(4,Math.floor(q*5)),R=Math.max(4,Math.round(10*PFD_K[m.pk]*(m.big?1.35:1))),dq=((Math.round(m.a/PFT*8)%8)+8)%8;
    g.globalAlpha=1; pfDraw(pfdSpark(m.pk==='tick'&&!/[fp]/.test(pfdCls(m.c))?'x':pfdCls(m.c),R,fr,dq,m.c,m.c2),m.x,m.y); } }
/* feel.js가 그리기 전에 먼저 돌도록, 다 읽힌 뒤 「draw:world」 맨 앞에 건다(맡은 타격은 feel.js가 그리지 않게 표시만 바꾼다) */
function pfdHook(){ if(typeof on!=='function'||typeof HOOKS==='undefined') return; on('draw:world',pfdImps); const L=HOOKS['draw:world']; L.unshift(L.pop()); }
if(typeof window!=='undefined'&&window.addEventListener) window.addEventListener('DOMContentLoaded',pfdHook);
