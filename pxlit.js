"use strict";
/* 스킬 이펙트 도트의 빛 계산(r 스킬 도트). pxfx.js 바로 앞에 읽는다.
   이펙트 하나를 「모양 · 면의 방향 · 재질」로 정해 두면, 도트 칸마다 왼쪽 위 앞에서 오는 빛을 셈해
   재질의 색 단계(어두움 → 밝음)에 맞춰 찍는다. 명암은 손으로 칠하지 않는다.
   pfLit(열쇠, 너비, 높이, fn, 색단계들) → 굽힌 캔버스(같은 열쇠는 다시 셈하지 않는다)
     fn(x,y): 칸 가운데 기준 좌표(도트 단위, 오른쪽 · 아래가 +). 비면 null.
       아니면 {m:재질 번호, nx,ny:면의 방향(-1~1, 생략하면 정면), e:1이면 스스로 빛남(가장 밝은 단계), s:-1~+1 단계 밀기}
     색단계들: [[어두움 … 밝음], …] 재질마다 하나
   pfLitDraw(캔버스, x, y): 월드 좌표 (x,y)에 캔버스 가운데를 도트 칸에 맞춰 놓는다(번짐 없이)
   pfRamp(색, n): 속성 색 하나로 n단계(기본 4) 색 단계를 만든다(어두운 쪽은 차갑게 · 밝은 쪽은 따뜻하게)
   난수를 쓰지 않는다(지문이 그대로여야 한다). 흔들림이 필요하면 fn 안에서 hsh를 쓴다. */
const PLC=new Map(),PLR=new Map(),PLK=[-.48,-.58,.66],PLN=Math.hypot(PLK[0],PLK[1],PLK[2]);
/* 굽힌 그림 보관: 오래 안 쓴 것부터 버린다(LRU). 휴대폰에 맞춰 칸 수와 바이트 둘 다 한도를 둔다. 열쇠마다 바이트는 너비 × 높이 × 4 */
const PL_MAXN=1400,PL_MAXB=32*1024*1024; let plBytes=0;
/* 색 글 → RGBA 한 칸(Uint32, 기계의 바이트 차례 그대로). 1×1 캔버스에 실제로 칠해 읽으므로 fillRect와 같은 값이 나온다. 잘못된 색은 null */
const PLCOL=new Map(); let plPx=null;
function plRgba(c){ let v=PLCOL.get(c); if(v!==undefined) return v; if(!plPx){ const cv=document.createElement('canvas'); cv.width=cv.height=1; plPx=cv.getContext('2d',{willReadFrequently:true}); }
  const x=plPx; x.fillStyle='#000001'; x.fillStyle=c; const a=x.fillStyle; x.fillStyle='#000002'; x.fillStyle=c;
  if(a==='#000001'&&x.fillStyle==='#000002'){ v=null; } else { x.clearRect(0,0,1,1); x.fillRect(0,0,1,1); v=new Uint32Array(x.getImageData(0,0,1,1).data.buffer)[0]; }
  if(PLCOL.size>4096) PLCOL.clear(); PLCOL.set(c,v); return v; }
function pfRamp(c,n){ n=n||4; const id='r'+c+n; let out=PLR.get(id); if(out) return out;
  const shd=(k)=>typeof pxShade==='function'&&c[0]==='#'&&c.length===7?pxShade(c,k):c; out=[];
  for(let i=0;i<n;i++){ const t=n===1?1:i/(n-1); out.push(shd(.38+t*1.02)); }
  out.push('#ffffff'); if(PLR.size>512) PLR.clear(); PLR.set(id,out); return out; }
function plPut(key,cv){ const b=cv.width*cv.height*4; PLC.set(key,cv); plBytes+=b;
  while(PLC.size>PL_MAXN||(plBytes>PL_MAXB&&PLC.size>1)){ const k0=PLC.keys().next().value,c0=PLC.get(k0); PLC.delete(k0); plBytes-=c0.width*c0.height*4; } }
function pfLit(key,W,H,fn,R){ const hit=PLC.get(key); if(hit){ PLC.delete(key); PLC.set(key,hit); return hit; }
  if(typeof document==='undefined') return null;
  const lx=PLK[0]/PLN,ly=PLK[1]/PLN,lz=PLK[2]/PLN,N=W*H,idx=new Int16Array(N).fill(-1),mat=new Int8Array(N);
  for(let j=0;j<H;j++) for(let i=0;i<W;i++){ const p=fn(i-W/2+.5,j-H/2+.5); if(!p) continue; const m0=p.m|0,r=R[m0]||R[0],top=r.length-1;
    let v; if(p.e) v=top; else { let nx=p.nx||0,ny=p.ny||0; const q=nx*nx+ny*ny; if(q>1){ const s=1/Math.sqrt(q); nx*=s; ny*=s; } const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
      const L=.32+.78*Math.max(0,nx*lx+ny*ly+nz*lz); v=Math.round(L*(top-1)+(p.s||0)); v=v<0?0:v>top-1?top-1:v; }
    idx[j*W+i]=v; mat[j*W+i]=R[m0]?m0:0; }
  /* 낱점 정리: 상하좌우가 모두 다른 단계인 칸은 이웃 가운데 가장 많은 단계로(같은 수면 왼 · 오른 · 위 · 아래 차례로 먼저 찬 것) */
  const out=idx.slice();
  for(let j=1;j<H-1;j++) for(let i=1;i<W-1;i++){ const k=j*W+i,v=idx[k]; if(v<0) continue; const a=idx[k-1],b=idx[k+1],c=idx[k-W],d=idx[k+W];
    if(a===v||b===v||c===v||d===v||a<0||b<0||c<0||d<0) continue;
    let best=a,bn=1; const nb2=b===a?2:1; if(nb2>bn){ bn=nb2; best=b; }
    const nc=1+(c===a)+(c===b); if(nc>bn){ bn=nc; best=c; } const nd=1+(d===a)+(d===b)+(d===c); if(nd>bn){ bn=nd; best=d; } out[k]=best; }
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H; cv.__px=1;
  /* 칸마다 fillRect 대신 한 번에 찍는다. 그리는 쪽 층이 메모리 캔버스라 이것도 메모리에 둔다(그래픽 장치에서 읽어 오지 않게) */
  const x=cv.getContext('2d',{willReadFrequently:true});
  if(N>0){ const im=x.createImageData(W,H),q=new Uint32Array(im.data.buffer),nR=R.length; let S=1; for(let m=0;m<nR;m++){ const r=R[m]||R[0]; if(r.length>S) S=r.length; }
    /* 재질 × 단계 → 색 한 칸 표(잘못된 색은 NaN) */ const LUT=new Float64Array(nR*S);
    for(let m=0;m<nR;m++){ const r=R[m]||R[0],n=r.length; for(let v=0;v<S;v++){ const c=plRgba(r[v<n-1?v:n-1]); LUT[m*S+v]=c===null?NaN:c; } }
    /* 옛 셈과 같게: 잘못된 색은 바로 앞 칸의 색을 그대로 쓴다(처음은 검정) */ let last=new Uint32Array(new Uint8Array([0,0,0,255]).buffer)[0],any=false;
    for(let k=0;k<N;k++){ const v=out[k]; if(v<0) continue; const c=LUT[mat[k]*S+v]; if(c===c) last=c; q[k]=last; any=true; }
    if(any) x.putImageData(im,0,0); }
  plPut(key,cv); return cv; }
function pfLitDraw(cv,x,y){ if(!cv) return; const u=1/PXU,sm=g.imageSmoothingEnabled; g.imageSmoothingEnabled=false;
  g.drawImage(cv,Math.round(x*PXU-cv.width/2)*u,Math.round(y*PXU-cv.height/2)*u,cv.width*u,cv.height*u); g.imageSmoothingEnabled=sm; }
