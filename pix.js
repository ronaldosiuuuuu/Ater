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
    x.stroke=function(p){ const m=x.getTransform(),k=Math.sqrt(Math.abs(m.a*m.d-m.b*m.c))/PXK,w=x.lineWidth*k; if(w<.95){ const o=x.lineWidth; x.lineWidth=1/k; p?P.stroke.call(x,p):P.stroke.call(x); x.lineWidth=o; return; } p?P.stroke.call(x,p):P.stroke.call(x); }; } }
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
