/* 도트 그리기(5.3.0): 전투 화면을 낮은 해상도의 층에 그린 뒤 외곽선 · 명암을 입혀 큰 점으로 올린다.
   층 A = 바닥 · B = 바닥 위 효과(반투명은 점무늬로) · S = 캐릭터 · 투사체 · 지형(검은 외곽선).
   글자와 이름표는 적어 두었다가 원래 해상도로 다시 그린다.
   셈에는 손대지 않는다: 그리는 대상만 바꾸고(pxTo), 그리기 속 난수 횟수는 그대로다. 끄는 곳은 OPT.px. */
const PXU=20,PXK=2,PXBODY=1.2; let PXS=null,pxK=0;
const pxOn=()=>OPT.px!==0;
/* fit()이 부른다: 화면 한 칸이 도트 PXU개의 정수 배가 되게 배율을 맞춘다 */
function pxDpr(d,c){ if(!pxOn()) return d; let n=Math.max(2,Math.round(d*c/PXU)); if(n*PXU/c<d*.92) n++; while(n>1&&n*PXU/c>3.2) n--; return n*PXU/c; }
function pxMk(read){ const c=document.createElement('canvas'),x=c.getContext('2d',read?{willReadFrequently:true}:undefined); return {c,x}; }
function pxHook(x,S,F,thin){ const P=CanvasRenderingContext2D.prototype;
  Object.defineProperty(x,'shadowBlur',{configurable:true,get(){ return 0; },set(v){}});
  const rec=(op,a)=>{ const m=x.getTransform(); S.txt.push({op,a,F:F(),m,font:x.font,fs:x.fillStyle,ss:x.strokeStyle,lw:x.lineWidth,lj:x.lineJoin,ta:x.textAlign,tb:x.textBaseline,ga:x.globalAlpha}); };
  x.fillText=function(){ rec('f',[...arguments]); }; x.strokeText=function(){ rec('s',[...arguments]); };
  x.drawImage=function(src){ if(src instanceof HTMLCanvasElement&&!src.__px){ rec('i',[...arguments]); return; } return P.drawImage.apply(x,arguments); };
  if(thin){ /* 캐릭터 층: 한 점보다 가는 먹선은 긋지 않는다(외곽선은 뒤에서 입힌다). 다른 가는 선은 한 점 굵기로 */
    x.stroke=function(p){ const m=x.getTransform(),k=Math.sqrt(Math.abs(m.a*m.d-m.b*m.c))/PXK,w=x.lineWidth*k;
      if(thin===1&&w>=.6&&!x.getLineDash().length){ /* 효과 층(r2): 실선은 두 점 굵기로 올리고 어두운 밑선을 깔아 또렷하게 한다 */ const o=x.lineWidth,ss=x.strokeStyle,ga=x.globalAlpha,W=Math.max(2,Math.round(w))/k; x.lineWidth=W+2/k; x.strokeStyle='#0a0612'; x.globalAlpha=ga*.55; p?P.stroke.call(x,p):P.stroke.call(x); x.lineWidth=W; x.strokeStyle=ss; x.globalAlpha=ga; p?P.stroke.call(x,p):P.stroke.call(x); x.lineWidth=o; return; }
      if(w<.95){ const o=x.lineWidth; x.lineWidth=1/k; p?P.stroke.call(x,p):P.stroke.call(x); x.lineWidth=o; return; } p?P.stroke.call(x,p):P.stroke.call(x); }; } }
function pxInit(){ const S={txt:[],live:false}; S.A=pxMk(true); S.B=pxMk(true); S.S=pxMk(true); S.T=pxMk(true); S.TB=pxMk(true); /* 모두 메모리에서 그린다: 층이 작아 빠르고, 읽어 올 때 그래픽 장치를 기다리지 않는다 */ for(const L of [S.A,S.B,S.S,S.T,S.TB]){ L.c.__px=1; L.x.imageSmoothingEnabled=false; }
  pxHook(S.A.x,S,()=>S.F); pxHook(S.B.x,S,()=>S.F/PXK,1); pxHook(S.S.x,S,()=>S.F/PXK,2); return S; }
function pxBegin(){ if(!pxOn()||typeof document==='undefined') return null; const S=PXS||(PXS=pxInit()); if(S.live) pxRestore();
  const lw=Math.max(1,Math.ceil(VW*PXU)),lh=Math.max(1,Math.ceil(VH*PXU)); if(S.lw!==lw||S.lh!==lh){ S.lw=lw; S.lh=lh; for(const L of [S.A,S.T,S.TB]){ L.c.width=lw; L.c.height=lh; L.x.imageSmoothingEnabled=false; } for(const L of [S.B,S.S]){ L.c.width=lw*PXK; L.c.height=lh*PXK; } }
  S.g0=g; S.cell0=cell; S.dpr0=dpr; S.F=dpr*cell/PXU; S.txt.length=0; S.ox=0; S.oy=0; S.live=true; pxK=dpr*cell;
  for(const L of [S.B,S.S]){ L.x.setTransform(1,0,0,1,0,0); L.x.globalAlpha=1; L.x.globalCompositeOperation='source-over'; L.x.clearRect(0,0,L.c.width,L.c.height); }
  pxSwap(S.A.x,PXU,1); return S; }
/* 카메라가 정해진 뒤: 층마다 같은 자리(도트 단위로 맞춘다)에서 그리게 한다 */
function pxCam(){ const S=PXS,m=g.getTransform(),e=Math.round(m.e),f=Math.round(m.f); S.ox=e; S.oy=f; S.A.x.setTransform(PXU,0,0,PXU,e,f); for(const L of [S.B,S.S]) L.x.setTransform(PXU*PXK,0,0,PXU*PXK,e*PXK,f*PXK); }
function pxTo(n){ const S=PXS,a=g.globalAlpha,L=n===2?S.S:n===1?S.B:S.A; pxSwap(L.x,PXU,n?PXK:1); L.x.globalAlpha=a; }
/* 캐릭터는 도트 칸에 맞춰 세운다(움직일 때 모양이 흔들리지 않게). 그린 뒤 제자리로 */
function pxSnap(e){ const S=PXS; S.se=e; S.sx=e.x; S.sy=e.y; e.x=Math.round(e.x*PXU)/PXU; e.y=Math.round(e.y*PXU)/PXU; }
function pxUnsnap(){ const S=PXS; if(S&&S.se){ S.se.x=S.sx; S.se.y=S.sy; S.se=null; } }
/* 체력 줄: 테 한 점 + 속 두 점 */
function pxBar(e,by,rr,col){ const u=PXU,w=Math.max(12,Math.round((e.rad?e.rad*2.4:1.2)*u)),x=Math.round(e.x*u-w/2)/u,y=Math.round((by-rr-.42)*u)/u,f=Math.max(0,Math.min(1,e.hp/e.max)),fw=e.hp>0?Math.max(1,Math.round(w*f)):0;
  g.fillStyle='#1a2146'; g.fillRect(x,y,w/u,2/u); g.fillStyle=col; g.fillRect(x,y,fw/u,2/u); g.fillStyle='rgba(255,255,255,.45)'; g.fillRect(x,y,fw/u,1/u); }

/* ───── 바닥: 맵마다 한 번 그려 둔다 ───── */
function pxHex(c){ if(c[0]==='#'){ const h=c.length===4?c.replace(/[0-9a-f]/gi,'$&$&'):c; return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]; } const m=c.match(/[\d.]+/g)||[10,12,30]; return [+m[0],+m[1],+m[2]]; }
function pxRgb(c,k,add){ const a=add||0; return 'rgb('+Math.max(0,Math.min(255,Math.round(c[0]*k+a)))+','+Math.max(0,Math.min(255,Math.round(c[1]*k+a)))+','+Math.max(0,Math.min(255,Math.round(c[2]*k+a)))+')'; }
function pxFloor(){ const S=PXS,TH=MAP.theme,key=OPT.map+'|'+W+'x'+H+'|'+TH.floor+TH.edge+(MAP.rings||'').toString(); if(S.fk!==key){ S.fk=key; const u=PXU,c=S.fc||(S.fc=document.createElement('canvas')),x=c.getContext('2d'); c.__px=1; c.width=W*u; c.height=H*u;
    const fl=pxHex(TH.floor),ed=pxHex(TH.edge),rg=pxHex('rgb('+TH.ring+')'); let sd=(W*73856093^H*19349663^(fl[0]<<16|fl[1]<<8|fl[2]))>>>0; const rnd=()=>{ sd=(sd*1664525+1013904223)>>>0; return sd/4294967296; };
    x.fillStyle=pxRgb(fl,.6); x.fillRect(0,0,c.width,c.height);
    /* 돌바닥: 칸마다 판석 하나. 밝기는 이웃끼리 비슷하게(덩어리로), 위 · 왼쪽 모서리는 밝게, 아래 · 오른쪽 줄눈은 어둡게 */
    const hs=(a,b)=>{ let h=(a*374761393+b*668265263+sd)>>>0; h=((h^(h>>>13))*1274126177)>>>0; return ((h^(h>>>16))>>>0)/4294967296; },
      vn=(a,b)=>{ const ia=Math.floor(a),ib=Math.floor(b),fa=a-ia,fb=b-ib,sa=fa*fa*(3-2*fa),sb=fb*fb*(3-2*fb); return (hs(ia,ib)*(1-sa)+hs(ia+1,ib)*sa)*(1-sb)+(hs(ia,ib+1)*(1-sa)+hs(ia+1,ib+1)*sa)*sb; },
      slab=(X,Y,w,h,k)=>{ x.fillStyle=pxRgb(fl,k); x.fillRect(X,Y,w-1,h-1); x.fillStyle=pxRgb(fl,k*1.3,5); x.fillRect(X,Y,w-1,1); x.fillRect(X,Y,1,h-1); x.fillStyle=pxRgb(fl,k*.8); x.fillRect(X+1,Y+h-2,w-2,1); x.fillRect(X+w-2,Y+1,1,h-2); };
    for(let gy=0;gy<H;gy++) for(let gx=0;gx<W;gx++){ const n=vn(gx/3.2,gy/3.2),k=(n<.36?.86:n<.68?1:1.15)+(hs(gx+91,gy+17)-.5)*.06,X=gx*u,Y=gy*u,r=hs(gx+7,gy+131);
      if(r<.07){ slab(X,Y,u/2,u,k); slab(X+u/2,Y,u/2,u,k*1.05); } else if(r<.13){ slab(X,Y,u,u/2,k*1.04); slab(X,Y+u/2,u,u/2,k); } else slab(X,Y,u,u,k);
      const q=hs(gx+311,gy+53); if(q<.07){ /* 금 */ x.fillStyle=pxRgb(fl,k*.55); let cx=X+4+Math.floor(hs(gx,gy+9)*8),cy=Y+3; for(let t=0;t<9;t++){ x.fillRect(cx,cy,1,1); cy++; if(hs(gx+t,gy-t)<.5) cx+=hs(gx-t,gy+t)<.5?1:-1; } }
      else if(q<.13){ /* 자갈 */ const px=X+4+Math.floor(hs(gx+3,gy)*10),py=Y+5+Math.floor(hs(gx,gy+3)*9); x.fillStyle=pxRgb(fl,k*1.55,10); x.fillRect(px,py,2,1); x.fillStyle=pxRgb(fl,k*.6); x.fillRect(px,py+1,2,1); }
      else if(q<.17){ /* 이끼 · 얼룩: 맵 테두리 빛깔 */ const px=X+3+Math.floor(hs(gx+5,gy)*9),py=Y+4+Math.floor(hs(gx,gy+5)*9); x.fillStyle=pxRgb([fl[0]*.7+ed[0]*.3,fl[1]*.7+ed[1]*.3,fl[2]*.7+ed[2]*.3],k*1.05); x.fillRect(px,py,3,2); x.fillRect(px+1,py-1,2,1); x.fillRect(px+3,py+1,1,1); } }
    /* 고리: 한 점 건너 한 점 */
    x.fillStyle=pxRgb(rg,.55); for(const r of (MAP.rings||[5,9])){ const n=Math.ceil(r*u*6.283/2); for(let i=0;i<n;i++){ const a=i/n*6.283; x.fillRect(Math.round(W/2*u+Math.cos(a)*r*u),Math.round(H/2*u+Math.sin(a)*r*u),1,1); } }
    /* 가장자리: 어두운 두 점 + 밝은 한 점 */
    x.fillStyle=pxRgb(ed,.45); x.fillRect(0,0,c.width,3); x.fillRect(0,c.height-3,c.width,3); x.fillRect(0,0,3,c.height); x.fillRect(c.width-3,0,3,c.height);
    x.fillStyle=TH.edge; x.fillRect(1,1,c.width-2,1); x.fillRect(1,c.height-2,c.width-2,1); x.fillRect(1,1,1,c.height-2); x.fillRect(c.width-2,1,1,c.height-2); }
  CanvasRenderingContext2D.prototype.drawImage.call(S.A.x,S.fc,0,0,W,H); }

/* ───── 뒤 손질 ───── */
/* 효과 층: 투명도와 색을 층지게 한다(넓은 반투명은 점무늬 대신 고른 빛으로) */
const PXQC=new Uint8Array(256),PXQA=new Uint8Array(256); for(let i=0;i<256;i++){ PXQC[i]=Math.min(255,Math.round(i/20)*20); PXQA[i]=i<14?0:i>=200?255:Math.max(28,Math.round(i/40)*40); }
function pxBand(L){ const w=L.c.width,h=L.c.height,im=L.x.getImageData(0,0,w,h),d=im.data,q=new Uint32Array(d.buffer); let any=false; for(let p=0,n=q.length;p<n;p++){ if(!q[p]) continue; const i=p<<2; any=true; d[i+3]=PXQA[d[i+3]]; d[i]=PXQC[d[i]]; d[i+1]=PXQC[d[i+1]]; d[i+2]=PXQC[d[i+2]]; } if(any) L.x.putImageData(im,0,0); return any; }
function pxDown(src,L){ const S=PXS,t=L.x; t.setTransform(1,0,0,1,0,0); t.clearRect(0,0,S.lw,S.lh); t.imageSmoothingEnabled=false; CanvasRenderingContext2D.prototype.drawImage.call(t,src.c,0,0,S.lw,S.lh); }
/* 캐릭터 층: 또렷한 가장자리 + 검은 외곽선 + 왼쪽 위 빛 · 오른쪽 아래 그늘 */
function pxOutline(L){ const w=L.c.width,h=L.c.height,im=L.x.getImageData(0,0,w,h),d=im.data,q=new Uint32Array(d.buffer),n=w*h,A=PXS.al&&PXS.al.length===n+2*w+2?PXS.al:(PXS.al=new Uint8Array(n+2*w+2)),o=w+1; let any=false;
  for(let i=0;i<n;i++){ if(q[i]&&d[i*4+3]>=110){ A[i+o]=1; d[i*4+3]=255; any=true; } else { A[i+o]=0; q[i]=0; } } if(!any) return false;
  for(let y=0,i=0;y<h;y++) for(let x=0;x<w;x++,i++){ const k=i+o,up=A[k-w],dn=A[k+w],lf=x>0&&A[k-1],rt=x<w-1&&A[k+1]; if(A[k]){ if(up&&dn&&lf&&rt) continue; const j=i*4,s=d[j]+d[j+1]+d[j+2]; if(s>690||s<60) continue;
        if(!up||!lf){ d[j]=Math.min(255,d[j]+38); d[j+1]=Math.min(255,d[j+1]+38); d[j+2]=Math.min(255,d[j+2]+42); } else { d[j]=d[j]*.62|0; d[j+1]=d[j+1]*.6|0; d[j+2]=d[j+2]*.7|0; } }
      else if(up||dn||lf||rt) q[i]=0xff0e0405; }
  L.x.putImageData(im,0,0); return true; }
function pxPut(L){ const S=PXS,x=S.g0,P=CanvasRenderingContext2D.prototype; x.setTransform(1,0,0,1,0,0); x.globalAlpha=1; x.imageSmoothingEnabled=false; P.drawImage.call(x,L.c,0,0,L.c.width*S.F,L.c.height*S.F); }
/* 캐릭터까지 그린 뒤: 세 층을 올리고, 효과 층을 비워 위 효과(조준선 · 예고 · 폭풍)를 받는다 */
function pxMid(){ const S=PXS,P=CanvasRenderingContext2D.prototype,a=S.A.x; pxUnsnap(); pxDown(S.B,S.TB); pxBand(S.TB); pxDown(S.S,S.T); pxOutline(S.T);
  a.setTransform(1,0,0,1,0,0); a.globalAlpha=1; P.drawImage.call(a,S.TB.c,0,0); P.drawImage.call(a,S.T.c,0,0); pxPut(S.A); const m=S.B.x.getTransform(); S.B.x.setTransform(1,0,0,1,0,0); S.B.x.clearRect(0,0,S.B.c.width,S.B.c.height); S.B.x.setTransform(m); S.mid=true; pxSwap(S.B.x,PXU,PXK); S.B.x.globalAlpha=1; }
function pxRestore(){ const S=PXS; pxUnsnap(); pxSwap(S.g0,S.cell0,S.dpr0); S.live=false; S.mid=false; pxK=0; }
function pxEnd(){ const S=PXS,ok=S.mid; pxRestore(); if(!ok) return; try{ pxDown(S.B,S.TB); if(pxBand(S.TB)) pxPut(S.TB); const x=S.g0,P=CanvasRenderingContext2D.prototype; x.imageSmoothingEnabled=true;
    for(const q of S.txt){ const m=q.m,F=q.F; x.setTransform(m.a*F,m.b*F,m.c*F,m.d*F,m.e*F,m.f*F); x.globalAlpha=q.ga; if(q.op==='i'){ P.drawImage.apply(x,q.a); continue; } x.font=q.font; x.fillStyle=q.fs; x.strokeStyle=q.ss; x.lineWidth=q.lw; x.lineJoin=q.lj; x.textAlign=q.ta; x.textBaseline=q.tb; if(q.op==='f') P.fillText.apply(x,q.a); else P.strokeText.apply(x,q.a); }
    x.globalAlpha=1; x.textBaseline='alphabetic'; }catch(err){ console.error(err); } S.txt.length=0;
  /* 뒤에 오는 숫자 · 낱말은 원래 해상도로, 같은 자리에 그린다 */ const k=S.F*PXU; S.g0.setTransform(k,0,0,k,S.ox*S.F,S.oy*S.F); }

/* ───── 캐릭터 도트 스프라이트(r1) ─────
   위에서 본 둥근 몸 대신, 옆에서 본 작은 사람(머리 · 몸통 · 다리)을 도트 칸에 맞춰 그린다. 왼쪽 · 오른쪽은 조준 방향을 따르고,
   위를 조준하면 뒷모습이 된다. 무기는 예전 그림(drawWeapon)을 조준 쪽으로 돌려 손 높이에 붙인다. 난수를 쓰지 않는다. */
const PXF=new WeakMap(),PXSH={};
function pxShade(col,k){ const id=col+k; return PXSH[id]||(PXSH[id]=pxRgb(pxHex(col),k)); }
function pxChar(e,by,rr,L,el,c,fl,acc,rat){ L=pxLook(e,L); acc=L.acc||acc; const SKIN=L.skin||'#f0d2b0',A=g.globalAlpha,k=Math.max(1,Math.round((e.rad||R)/R)),u=k/PXU,th=Math.atan2(e.aim.y,e.aim.x);
  let st=PXF.get(e); if(!st){ st={f:e.aim.x<0?-1:1,b:0}; PXF.set(e,st); } if(e.aim.x>.18) st.f=1; else if(e.aim.x<-.18) st.f=-1; if(e.aim.y<-.62) st.b=1; else if(e.aim.y>-.45) st.b=0;
  if(PXB[e.key]&&!rat){ pxBoss(e,by,PXB[e.key],el,c,fl,st); return; }
  if(typeof PXMK[e.key]==='string'&&!rat){ pxMon(e,by,PXMK[e.key],el,c,fl,st); return; }
  const f=st.f,back=st.b,mov=!!(e.mv&&(e.mv.x||e.mv.y))&&!e.z,ph=mov?Math.floor(now*9+e.team)%4:0,bob=mov?(ph&1):(Math.sin(now*2.6+e.team*2)>.72?1:0),wv=Math.sin(now*6+e.team*2)>0?1:0;
  const ox=Math.round(e.x*PXU)/PXU,oy=Math.round((by+.47)*PXU)/PXU-19*u;
  const P=(x,y,w,h,col)=>{ g.fillStyle=fl?'#ffffff':col; g.fillRect(ox+(f>0?x:-x-w)*u,oy+y*u,w*u,h*u); };
  const sw=e.swingT!==undefined?(now-e.swingT)/.22:9,cq=e.castFx?(now-e.castFx.t0)/.42:9,rc=e.shotT!==undefined?(now-e.shotT)/.2:9;
  const weapon=(H)=>{ g.save(); g.translate(H?ox+f*(H[0]-8)*u:ox,oy+(H?H[1]-4+bob:12+bob)*u); g.rotate(th); const s=k*.8; g.scale(s,s*.82); g.lineJoin='round'; g.lineCap='round'; drawWeapon(e,L,el,sw,cq,rc); g.restore(); g.globalAlpha=A; };
  if(!rat&&typeof PXC!=='undefined'&&PXC[e.key]){ pxCharC(e,PXC[e.key],back?'b0':mov?'w'+ph:bob?'i1':'i0',ox,oy,u,f,fl,th,bob,A,weapon); return; }
  if(rat){ const y=15; P(-3,y,6,3,'#8a7a70'); P(-2,y-1,4,1,'#8a7a70'); P(3,y+1,2,2,'#9a8a80'); P(4,y+1,1,1,INK); P(2,y-1,1,1,'#c9a0a0'); P(-6,y+2,3,1,'#c9a0a0'); P(-2,y+3,1,1,'#5a4a44'); P(1,y+3,1,1,'#5a4a44'); return; }
  const hair=L.hair||'#999',cd=pxShade(c,.62),cl=pxShade(c,1.18),leg=pxShade(c,.42),boot='#1c1626',hd=pxShade(hair,.7),up=th<-.3&&th>-2.84;
  if(up) weapon();
  const h=bob; /* 머리 · 몸통이 한 칸 내려앉는다 */
  /* 등 뒤 */
  if(acc.includes('tail')){ const t='#aab3c5'; P(-5,14,2,1,t); P(-7,13-wv,2,1,t); P(-8,12-wv,1,1,t); }
  if(acc.includes('ponytail')){ P(-7,4+h,2,3,hair); P(-7-wv,7+h,2,3,hd); }
  if(acc.includes('ribbon')){ P(-7,2+h,2,1,'#ff6fb8'); P(-6,3+h,1,1,'#c94a8c'); P(-7,4+h,2,1,'#ff6fb8'); }
  if(acc.includes('bandana')){ P(-7,4+h,2,1,L.band||'#c0392b'); P(-7-wv,5+h,1,2,L.band||'#c0392b'); }
  if(acc.includes('plume')){ const p=L.plume||'#c0392b'; P(-2,-1+h,3,2,p); P(-5,0+h,3,2,p); P(-7,1+h+wv,2,2,pxShade(p,.75)); }
  if(acc.includes('veil')){ P(-6,7+h,3,6,pxShade(L.hood||hair,.8)); }
  if(acc.includes('scarf')){ const s=L.scarf||cl; P(-6,10+h,3,2,s); P(-8,10+h+wv,2,2,pxShade(s,.8)); }
  if(acc.includes('quiver')){ P(-6,8+h,2,6,'#6b4a2a'); P(-6,7+h,1,1,'#f2fff8'); P(-5,6+h,1,2,'#f2fff8'); }
  if(acc.includes('pack')){ P(-7,9+h,3,5,'#8a6a3a'); P(-7,9+h,3,1,'#b08a4a'); P(-8,11+h,1,1,'#c9d0dc'); }
  if(acc.includes('cape')&&!back){ const cp=L.cape||cd; P(-5,9+h,3,6,cp); P(-6,11+h,1,5,cp); P(-5-wv,15+h,3,2,pxShade(cp,.8)); }
  /* 다리 */
  const robe=acc.includes('robe');
  if(robe){ P(-3,17,2,2,boot); P(1,17,2,2,boot); }
  else { const l1=ph===1?1:0,l2=ph===3?1:0;
    P(-3+l1,15,2,3-l1,leg); P(-3+l1,18-l1,2,1,boot); P(1-l2,15,2,3-l2,leg); P(1-l2,18-l2,2,1,boot); if(!l1) P(-1,18,1,1,boot); }
  /* 몸통 */
  P(-3,9+h,6,6-h,c); P(-3,9+h,1,6-h,cd); P(2,10+h,1,3,cl); P(-3,14,6,1,cd);
  P(-4,9+h,1,3,cd); P(3,9+h,1,3,c);
  if(k>1){ /* 큰 적: 어깨가 벌어진 덩치 */ P(-6,9+h,12,4,c); P(-6,9+h,2,4,cd); P(-6,13,2,3,cd); P(4,13,2,3,c); P(-6,16,2,1,SKIN); P(4,16,2,1,SKIN); P(-2,10+h,4,1,cl); P(-1,11+h,2,1,cl); }
  if(robe){ P(-4,13,8,3,c); P(-4,13,1,3,cd); P(-5,16,10,2,c); P(-5,16,2,2,cd); P(-5,17,10,1,cd); P(0,10+h,1,7-h,cl); }
  else { P(-3,13,6,1,pxShade(c,.5)); P(0,13,1,1,'#e3c377'); }
  if(acc.includes('apron')){ P(-1,11+h,4,4-h,'#5a4a3a'); P(-1,11+h,4,1,'#7a664e'); }
  if(acc.includes('paint')){ P(-1,10+h,1,1,'#ffd9a0'); P(0,11+h,1,1,'#ffd9a0'); P(1,12,1,1,'#ffd9a0'); }
  if(acc.includes('fur')){ P(-5,9+h,10,2,'#5a4028'); P(-5,9+h,2,1,'#7a5a3a'); P(-1,9+h,2,1,'#7a5a3a'); P(3,9+h,2,1,'#7a5a3a'); P(-4,11+h,1,1,'#5a4028'); P(3,11+h,1,1,'#5a4028'); }
  if(acc.includes('scarf')){ const s=L.scarf||cl; P(-3,9+h,7,2,s); P(-3,10+h,7,1,pxShade(s,.8)); }
  if(acc.includes('pauldrons')){ const m=L.metal||'#c9d3e6'; P(-5,9+h,3,2,m); P(-5,10+h,3,1,pxShade(m,.7)); P(2,9+h,3,2,m); P(2,10+h,3,1,pxShade(m,.7)); P(3,9+h,1,1,'#ffffff'); }
  if(acc.includes('cape')&&back){ const cp=L.cape||cd; P(-4,9+h,8,6,cp); P(-5,11+h,10,5,cp); P(-5+wv,16,10,1,pxShade(cp,.8)); P(-1,9+h,1,7,pxShade(cp,.85)); }
  /* 머리 */
  const hood=acc.includes('hood')||acc.includes('veil'),hc=hood?(L.hood||hair):hair,hcd=pxShade(hc,.72);
  P(-3,1+h,6,1,hc); P(-4,2+h,8,1,hc); P(-5,3+h,10,5,hc); P(-4,8+h,8,1,hc); P(-5,3+h,1,5,hcd); P(-4,8+h,2,1,hcd); P(-2,1+h,3,1,pxShade(hc,1.2));
  if(hood){ P(-4,0+h,8,1,hc); P(-6,3+h,1,5,hc); P(5,4+h,1,3,hc); P(-5,8+h,1,2,hcd); }
  if(!back){ const sk=acc.includes('mask')||acc.includes('jester')?(acc.includes('mask')?'#efe9dc':'#ffffff'):SKIN;
    if(hood){ P(-1,4+h,5,4,sk); P(-1,4+h,5,1,pxShade(sk,.9)); P(0,8+h,3,1,sk); }
    else { P(-2,4+h,7,4,sk); P(-1,8+h,5,1,sk); P(-2,4+h,2,1,hair); P(1,3+h,2,1,sk===SKIN?pxShade(hair,.85):hair); P(-2,5+h,1,2,pxShade(sk,.85)); }
    if(!fl){ g.fillStyle=INK; const E=(x)=>g.fillRect(ox+(f>0?x:-x-1)*u,oy+(5+h)*u,u,2*u); E(1); E(3); }
    if(acc.includes('mask')){ P(0,7+h,4,1,'#c9c0ae'); }
    if(acc.includes('goggles')){ P(-5,3+h,10,1,'#6b4420'); P(0,3+h,2,1,'#ffb15e'); P(3,3+h,2,1,'#ffb15e'); } }
  else { P(-3,4+h,6,3,hcd); if(acc.includes('goggles')) P(-5,3+h,10,1,'#6b4420'); }
  if(acc.includes('bandana')){ P(-5,3+h,10,1,L.band||'#c0392b'); }
  if(acc.includes('jester')){ P(-5,1+h,5,3,'#ff5468'); P(0,1+h,5,3,'#5aa8ff'); P(-7,0+h,2,2,'#ff5468'); P(5,0+h,2,2,'#5aa8ff'); P(-8,-1+h+wv,1,1,'#ffe27a'); P(7,-1+h+wv,1,1,'#ffe27a'); }
  if(acc.includes('hat')){ const t=L.hat||'#3a2a6a',td=pxShade(t,.72); P(-7,3+h,14,1,t); P(-6,2+h,12,1,td); P(-4,0+h,8,2,t); P(-3,-2+h,6,2,t); P(-3,-4+h,4,2,t); P(-4,-6+h,3,2,t); P(-6,-6+h+wv,2,1,td); P(-4,1+h,8,1,'#f2d28a'); P(-4,-2+h,1,2,td); }
  if(acc.includes('cowboy')){ P(-7,3+h,14,1,'#8a5a2b'); P(-8,2+h,2,1,'#8a5a2b'); P(6,2+h,2,1,'#8a5a2b'); P(-4,0+h,8,3,'#6b4420'); P(-4,2+h,8,1,'#3a2414'); P(-3,-1+h,6,1,'#6b4420'); }
  if(acc.includes('crown')){ P(-3,0+h,6,1,'#e3c377'); P(-3,-1+h,1,1,'#e3c377'); P(0,-2+h,1,2,'#fff0b0'); P(2,-1+h,1,1,'#e3c377'); P(-1,0+h,1,1,'#ff5468'); }
  if(acc.includes('halo')){ P(-3,-3+h,6,1,'#ffe9a0'); P(-4,-2+h,1,1,'#ffe9a0'); P(3,-2+h,1,1,'#ffe9a0'); P(-3,-1+h,6,1,'#d9b860'); }
  if(acc.includes('horns')){ const b='#e9dcc0'; P(-6,1+h,2,2,b); P(-7,-1+h,1,2,b); P(4,1+h,2,2,b); P(6,-1+h,1,2,b); }
  if(acc.includes('ears')){ P(-5,0+h,2,2,hair); P(-4,-1+h,1,1,hair); P(3,0+h,2,2,hair); P(3,-1+h,1,1,hair); P(-4,1+h,1,1,'#ffb0c0'); P(3,1+h,1,1,'#ffb0c0'); }
  if(acc.includes('sprout')){ P(-1,-1+h,1,2,'#6fbf5a'); P(-3,-2+h,2,1,'#b6f08a'); P(0,-3+h,2,2,'#b6f08a'); }
  if(!up) weapon();
  g.globalAlpha=A; }

/* 직접 찍은 캐릭터 도트(r9): pxchar*.js의 PXC 표. 틀마다 작은 캔버스로 한 번 칠해 두고(번쩍임은 흰 그림을 따로) 크게 올린다.
   칸 (0,0)이 x -8 · y -4 이고 왼쪽을 볼 때는 거울로 뒤집는다. 무기는 예전처럼 손 자리(h)에 붙인다. 난수를 쓰지 않는다 */
const PXCC={};
function pxCharF(X,key,fr,fl){ const id=key+'|'+fr+(fl?'|w':''); let cv=PXCC[id]; if(cv!==undefined) return cv; cv=null;
  try{ const F=X.f[fr]||X.f.i0; if(F&&typeof document!=='undefined'){ cv=document.createElement('canvas'); cv.__px=1; cv.width=16; cv.height=24; const x=cv.getContext('2d'),M={};
      for(let i=0;i<X.p.length;i++) M[X.p[i]]=X.c[i];
      for(let j=0;j<24;j++){ const row=F[j]||''; let i=0; while(i<16){ const ch=row[i]; if(!ch||ch==='.'||!M[ch]){ i++; continue; } let n=1; while(i+n<16&&row[i+n]===ch) n++; x.fillStyle=fl?'#ffffff':M[ch]; x.fillRect(i,j,n,1); i+=n; } } } }catch(err){ cv=null; }
  return PXCC[id]=cv; }
function pxCharC(e,X,fr,ox,oy,u,f,fl,th,bob,A,weapon){ const cv=pxCharF(X,e.key,fr,fl),up=th<-.3&&th>-2.84,H=X.h||[8,16];
  if(up) weapon(H);
  if(cv){ const sm=g.imageSmoothingEnabled; g.save(); g.imageSmoothingEnabled=false; g.translate(ox,oy); g.scale(f,1); g.drawImage(cv,-8*u,-4*u,16*u,24*u); g.restore(); g.imageSmoothingEnabled=sm; g.globalAlpha=A; }
  if(!up) weapon(H);
  g.globalAlpha=A; }

/* ───── 몬스터 · 보스 전용 도트(r2) ─────
   사람 꼴이 아닌 적은 직접 찍은 그림을 쓴다. 글자 = 색(a 몸 · b 어두운 몸 · c 밝은 몸 · e 속성 빛 · k 검정 · w 흰색 · r 빨강 · y 금 · o 뼈 · s 쇠 · n 어둠).
   PXMK: 캐릭터 열쇠 → 그림 이름(글) 또는 사람 꼴에 덧입힐 차림(객체: skin 살빛 · acc 장신구). 그림은 오른쪽을 본다. */
function pxLook(e,L){ const M=PXMK[e.key]; if(!M||typeof M==='string') return L; return PXLK[e.key]||(PXLK[e.key]=Object.assign({},L,M,{acc:(L.acc||[]).concat(M.acc||[])})); }
/* 보스 전용 도트(r2): pxmon.js의 PXB 표를 찍는다. m이면 왼쪽 절반만 적힌 것이라 거울로 편다. 숨쉬기는 위쪽 줄을 한 칸 내려 만든다 */
function pxRows(B){ return B.F||(B.F=B.m?B.f.map(r=>r+r.split('').reverse().join('')):B.f); }
function pxCol(ch,B,c,el){ return ch==='a'?c:ch==='b'?pxShade(c,.62):ch==='d'?pxShade(c,.38):ch==='c'?pxShade(c,1.25):ch==='l'?pxShade(c,1.55):ch==='e'?el[0]:(B&&B.x&&B.x[ch])||PXPAL[ch]||c; }
function pxBoss(e,by,B,el,c,fl,st){ const F=pxRows(B),H=F.length,W=F[0].length,rad=e.rad||R,mov=!!(e.mv&&(e.mv.x||e.mv.y)),alt=Math.floor(now*(mov?5:2)+e.team)&1,sp=B.sp==null?Math.round(H*.5):B.sp;
  const k=Math.max(1,Math.floor(2*rad*PXU*1.1/W)),u=k/PXU,ox=Math.round(e.x*PXU)/PXU,oy=Math.round((by+rad*.9)*PXU)/PXU-H*u,f=st.f,h0=W/2;
  for(let j=0;j<H;j++){ const row=F[j],yy=oy+(j+(alt&&j<sp?1:0))*u; let i=0; while(i<W){ const ch=row[i]; if(ch==='.'){ i++; continue; } let n=1; while(i+n<W&&row[i+n]===ch) n++;
      g.fillStyle=fl?'#ffffff':pxCol(ch,B,c,el); g.fillRect(ox+(f>0?i-h0:W-i-n-h0)*u,yy,n*u,u); i+=n; } } }
function pxMon(e,by,name,el,c,fl,st){ const S=PXMS[name],mov=!!(e.mv&&(e.mv.x||e.mv.y)),F=S[S.length>1?(Math.floor(now*(name==='bat'?9:mov?7:2.2)+e.team)&1):0],H=F.length,W=F[0].length;
  const k=Math.max(1,Math.round(2*(e.rad||R)*PXU*.9/W)),u=k/PXU,ox=Math.round(e.x*PXU)/PXU,oy=Math.round((by+(e.rad||R)*.9)*PXU)/PXU-H*u,f=st.f,h0=W>>1,cd=pxShade(c,.6),cl=pxShade(c,1.25);
  for(let j=0;j<H;j++){ const row=F[j]; let i=0; while(i<W){ const ch=row[i]; if(ch==='.'){ i++; continue; } let n=1; while(i+n<W&&row[i+n]===ch) n++;
      g.fillStyle=fl?'#ffffff':ch==='a'?c:ch==='b'?cd:ch==='c'?cl:ch==='e'?el[0]:PXPAL[ch]||c; g.fillRect(ox+(f>0?i-h0:W-i-n-h0)*u,oy+j*u,n*u,u); i+=n; } } }

/* ───── 초상(r2): 캐릭터 도트를 작은 그림(캔버스)으로. 주소(data URL)로 만들지 않는다. 도감 · 홈 · 상세의 동그란 칸에 쓴다. 한 번 그려 두고 다시 쓴다 ───── */
const PXPT={};
function pxPortrait(key){ if(PXPT[key]!==undefined) return PXPT[key]; let out=null;
  try{ const C=CH[key]; if(!C||typeof LOOK==='undefined'||typeof document==='undefined') return PXPT[key]=null;
    const L=LOOK[key]||{el:'steel',w:'sword',hair:'#999',acc:[]},el=EL[L.el]||EL.steel,BS=PXB[key],FR=BS?pxRows(BS):null,N=FR?Math.max(FR.length,FR[0].length)+2:30,cv=document.createElement('canvas'); cv.width=cv.height=N; const x=cv.getContext('2d',{willReadFrequently:true});
    const e={key,c:C,aim:{x:1,y:.35},mv:null,team:0,z:0,r:{ar:4},rad:R,x:.62,y:0,swingN:0},g0=g,c0=cell,d0=dpr,n0=now;
    if(FR){ const W=FR[0].length,H=FR.length,ox=(N-W)>>1,oy=N-1-H; for(let j=0;j<H;j++) for(let i=0;i<W;i++){ const ch=FR[j][i]; if(ch==='.') continue; x.fillStyle=pxCol(ch,BS,C.col,el); x.fillRect(ox+i,oy+j,1,1); } }
    else { pxSwap(x,PXU,1); try{ x.setTransform(PXU,0,0,PXU,0,0); pxChar(e,.74,R,L,el,C.col,false,L.acc||[],false); } finally { pxSwap(g0,c0,d0); now=n0; } }
    x.setTransform(1,0,0,1,0,0); const im=x.getImageData(0,0,N,N),d=im.data,o=new Uint8Array(N*N); for(let i=0;i<N*N;i++){ o[i]=d[i*4+3]>=110?1:0; d[i*4+3]=o[i]?255:0; }
    for(let y=0;y<N;y++) for(let xx=0;xx<N;xx++){ const i=y*N+xx; if(o[i]) continue; if((xx>0&&o[i-1])||(xx<N-1&&o[i+1])||(y>0&&o[i-N])||(y<N-1&&o[i+N])){ d[i*4]=14; d[i*4+1]=5; d[i*4+2]=22; d[i*4+3]=255; } }
    x.putImageData(im,0,0);
    if(FR) out=cv; else { /* 사람꼴은 머리와 어깨만 크게 잘라 쓴다 */ let top=0; for(let y=0;y<N&&!top;y++) for(let xx=9;xx<16;xx++) if(o[y*N+xx]){ top=y; break; } const c2=document.createElement('canvas'); c2.width=c2.height=16; c2.getContext('2d').drawImage(cv,4,Math.max(0,top-2),16,16,0,0,16,16); out=c2; } }catch(err){ out=null; }
  return PXPT[key]=out; }
/* 입자(r2): 도트 칸에 맞춘 네모로 찍는다. 난수를 쓰지 않는다 */
function pxPart(pt,a){ const dt=now-pt.t0,k=1-a*.5,u=1/PXU; let x=pt.x+pt.vx*dt*k,y=pt.y+pt.vy*dt*k; const sh=pt.sh; g.fillStyle=pt.col;
  if(sh==='ember') y-=dt*1.6; else if(sh==='mote') y-=dt*.9; else if(sh==='bubble') y-=dt*1.2; else if(sh==='drop') y+=dt*dt*5; else if(sh==='rock') y+=dt*dt*6; else if(sh==='smoke') y-=dt*.8; else if(sh==='flake') y+=dt*.8; else if(sh==='leaf') y+=dt*.5;
  const X=Math.round(x*PXU)*u,Y=Math.round(y*PXU)*u,B=(ax,ay,w,h)=>g.fillRect(X+ax*u,Y+ay*u,w*u,h*u);
  switch(sh){
   case 'ember': if(a<.5) B(-1,-1,2,2); else B(0,0,1,1); break;
   case 'mote': B(0,0,1,1); break;
   case 'bubble': B(-1,-1,3,1); B(-1,1,3,1); B(-1,0,1,1); B(1,0,1,1); break;
   case 'drop': B(0,-1,1,2); break;
   case 'rock': B(-1,-1,2,2); break;
   case 'smoke': g.globalAlpha*=.5; if(a<.4) B(-1,-1,2,2); else { B(-1,-2,3,1); B(-2,-1,5,3); B(-1,2,3,1); } break;
   case 'spark': case 'streak': { const n=Math.hypot(pt.vx,pt.vy)||1,dx=pt.vx/n,dy=pt.vy/n,L=sh==='spark'?3:6; for(let i=0;i<L;i++) g.fillRect(Math.round((x-dx*i*u)*PXU)*u,Math.round((y-dy*i*u)*PXU)*u,u,u); break; }
   case 'shard': case 'star': B(-1,0,3,1); B(0,-1,1,3); if(a<.5){ g.fillStyle='#ffffff'; B(0,0,1,1); } break;
   case 'flake': B(-1,0,3,1); B(0,-1,1,3); break;
   case 'leaf': if((Math.floor(now*8+pt.t0*9)&1)) B(-1,0,3,1); else B(0,-1,1,3); break;
   default: B(-1,-1,2,2); } }
