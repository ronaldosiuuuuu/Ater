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
const PLC=new Map(),PLK=[-.48,-.58,.66],PLN=Math.hypot(PLK[0],PLK[1],PLK[2]);
function pfRamp(c,n){ n=n||4; const id='r'+c+n; if(PLC.has(id)) return PLC.get(id);
  const shd=(k)=>typeof pxShade==='function'&&c[0]==='#'&&c.length===7?pxShade(c,k):c,out=[];
  for(let i=0;i<n;i++){ const t=n===1?1:i/(n-1); out.push(shd(.38+t*1.02)); }
  out.push('#ffffff'); PLC.set(id,out); return out; }
function pfLit(key,W,H,fn,R){ const hit=PLC.get(key); if(hit) return hit; if(PLC.size>1400) PLC.clear();
  if(typeof document==='undefined') return null;
  const lx=PLK[0]/PLN,ly=PLK[1]/PLN,lz=PLK[2]/PLN,idx=new Int16Array(W*H).fill(-1),mat=new Int8Array(W*H);
  for(let j=0;j<H;j++) for(let i=0;i<W;i++){ const p=fn(i-W/2+.5,j-H/2+.5); if(!p) continue; const r=R[p.m|0]||R[0],top=r.length-1;
    let v; if(p.e) v=top; else { let nx=p.nx||0,ny=p.ny||0; const q=nx*nx+ny*ny; if(q>1){ const s=1/Math.sqrt(q); nx*=s; ny*=s; } const nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));
      const L=.32+.78*Math.max(0,nx*lx+ny*ly+nz*lz); v=Math.round(L*(top-1)+(p.s||0)); v=v<0?0:v>top-1?top-1:v; }
    idx[j*W+i]=v; mat[j*W+i]=p.m|0; }
  /* 낱점 정리: 상하좌우가 모두 다른 단계인 칸은 이웃 가운데 가장 많은 단계로 */
  const out=idx.slice();
  for(let j=1;j<H-1;j++) for(let i=1;i<W-1;i++){ const k=j*W+i,v=idx[k]; if(v<0) continue; const nb=[idx[k-1],idx[k+1],idx[k-W],idx[k+W]];
    if(nb.some(b=>b===v)||nb.some(b=>b<0)) continue; const cnt={}; let best=v,bn=0; for(const b of nb){ cnt[b]=(cnt[b]||0)+1; if(cnt[b]>bn){ bn=cnt[b]; best=b; } } out[k]=best; }
  const cv=document.createElement('canvas'); cv.width=W; cv.height=H; cv.__px=1; const x=cv.getContext('2d');
  for(let k=0;k<W*H;k++){ const v=out[k]; if(v<0) continue; const r=R[mat[k]]||R[0]; x.fillStyle=r[Math.min(v,r.length-1)]; x.fillRect(k%W,(k/W)|0,1,1); }
  PLC.set(key,cv); return cv; }
function pfLitDraw(cv,x,y){ if(!cv) return; const u=1/PXU,sm=g.imageSmoothingEnabled; g.imageSmoothingEnabled=false;
  g.drawImage(cv,Math.round(x*PXU-cv.width/2)*u,Math.round(y*PXU-cv.height/2)*u,cv.width*u,cv.height*u); g.imageSmoothingEnabled=sm; }
