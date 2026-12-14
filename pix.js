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
      if(thin===1&&w>=.6&&!x.getLineDash().length){ /* 효과 층(r2): 실선은 두 점 굵기로 올리고 어두운 밑선을 깔아 또렷하게 한다 */ const o=x.lineWidth,ss=x.strokeStyle,ga=x.globalAlpha; /* 밑선 · 실선을 합쳐도 투명도가 효과 층의 지우는 문턱(14/255) 아래면 어차피 남지 않으니 긋지 않는다 */ if(ga<.034) return; const W=Math.max(2,Math.round(w))/k; x.lineWidth=W+2/k; x.strokeStyle='#0a0612'; x.globalAlpha=ga*.55; p?P.stroke.call(x,p):P.stroke.call(x); x.lineWidth=W; x.strokeStyle=ss; x.globalAlpha=ga; p?P.stroke.call(x,p):P.stroke.call(x); x.lineWidth=o; return; }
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
/* 경기장 바닥(r 경기장 도트): 맵마다 · 크기마다 한 번 굽고 판 동안 그대로 쓴다(한 장면에 그림 한 장만 옮긴다).
   굽는 법: 되풀이되는 바닥 조각(P×Q 점)을 하나 만들어 빛을 셈하고 경기장에 깐다. 그 위에 벽 쪽 띠 · 고리 · 소품만 따로 찍는다(빨리 굽게).
   조각은 칸마다 높이 h · 재질 m · 단계 밀기 s를 정하고, h의 기울기로 얻은 면의 방향에 왼쪽 위 앞에서 오는 빛을 비춰 재질 색 단계를 고른다(명암을 손으로 칠하지 않는다).
   조각은 무늬 대비를 낮춰 효과와 캐릭터가 잘 보이게 하고, 소품은 벽 가까이에만 놓는다. 벽 밑은 단계로 어둡게 한다.
   난수를 쓰지 않는다(hash). 맵마다 그리는 법은 PXAR 한 칸이다(없는 맵은 시험장 바닥). */
function pxaRamp(c,lo,hi){ const o=[]; for(let i=0;i<6;i++){ const t=i/5,k=lo+(hi-lo)*t,w=t*t*12+t*3;
  o.push([Math.max(0,Math.min(255,Math.round(c[0]*k+w+4*t-3*(1-t)))),Math.max(0,Math.min(255,Math.round(c[1]*k+w+2*t-2*(1-t)))),Math.max(0,Math.min(255,Math.round(c[2]*k+w-3*t+5*(1-t))))]); } return o; }
const pxaMix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
/* 밝기는 a 그대로(k배) 두고 빛깔만 b 쪽으로: 바닥 재질이 밝아져 캐릭터를 덮지 않게 */
function pxaHue(a,b,t,k){ const L=q=>q[0]*.3+q[1]*.59+q[2]*.11,m=pxaMix(a,b,t),s=L(a)*(k||1)/Math.max(1,L(m)); return [m[0]*s,m[1]*s,m[2]*s]; }
const pxaHs=(a,b,s)=>{ let x=(Math.imul(a|0,374761393)+Math.imul(b|0,668265263)+s)|0; x=Math.imul(x^(x>>>13),1274126177); return ((x^(x>>>16))>>>0)/4294967296; };
const PXAL=(()=>{ const n=Math.sqrt(.48*.48+.58*.58+.66*.66); return [-.48/n,-.58/n,.66/n]; })();
/* 되풀이 조각 하나(P×Q). 모든 좌표는 감긴다(오른쪽 끝 다음은 왼쪽 끝) */
function pxaTile(P,Q,seed,pal){ const n=P*Q,c={w:P,h:Q,n,H:new Float32Array(n),M:new Uint8Array(n),S:new Float32Array(n)};
  const hs=c.hs=(a,b)=>pxaHs(a,b,seed);
  c.ramp=(col,lo,hi)=>pal.push(pxaRamp(col,lo==null?.62:lo,hi==null?1.9:hi))-1;
  /* 값 잡음: 크기 s 점(조각에 딱 맞게 고른다) */
  const LT=new Map(); /* 크기마다 격자 값을 한 번만 셈한다 */
  let s1=-1,G1=null,s2=-1,G2=null;
  c.vn=(x,y,s)=>{ let G=s===s1?G1:s===s2?G2:LT.get(s); if(!G){ const gx=Math.max(1,Math.round(P/s)),gy=Math.max(1,Math.round(Q/s)),v=new Float32Array((gx+1)*(gy+1)); for(let j=0;j<=gy;j++) for(let i=0;i<=gx;i++) v[j*(gx+1)+i]=hs(i%gx,j%gy); G={gx,gy,v,kx:gx/P,ky:gy/Q}; LT.set(s,G); } if(s!==s1){ s2=s1; G2=G1; s1=s; G1=G; }
    let a=x*G.kx,b=y*G.ky; a-=Math.floor(a/G.gx)*G.gx; b-=Math.floor(b/G.gy)*G.gy; const ia=a|0,ib=b|0,fa=a-ia,fb=b-ib,sa=fa*fa*(3-2*fa),sb=fb*fb*(3-2*fb),r=G.gx+1,q=ib*r+ia,V=G.v;
    return (V[q]*(1-sa)+V[q+1]*sa)*(1-sb)+(V[q+r]*(1-sa)+V[q+r+1]*sa)*sb; };
  c.f=(x,y,s)=>c.vn(x,y,s)*.62+c.vn(x+37,y+11,s/2)*.38;
  c.all=fn=>{ for(let y=0,k=0;y<Q;y++) for(let x=0;x<P;x++,k++) fn(x,y,k); };
  c.put=(x,y,m,ht,s)=>{ const k=((Math.round(y)%Q+Q)%Q)*P+((Math.round(x)%P+P)%P); c.M[k]=m; c.H[k]=ht; c.S[k]=s; };
  return c; }
/* 조각에 빛을 비춘다(cm: 무늬 대비 0~1). 값 = 재질×8 + 단계 */
function pxaLight(c,cm){ const P=c.w,Q=c.h,Hf=c.H,v=new Uint8Array(c.n),[lx,ly,lz]=PXAL,g=2.4*(.75+.25*cm);
  for(let y=0,k=0;y<Q;y++){ const up=(y?y-1:Q-1)*P,dn=(y<Q-1?y+1:0)*P; for(let x=0;x<P;x++,k++){ const nx=(Hf[x?k-1:k+P-1]-Hf[x<P-1?k+1:k-P+1])*.5,ny=(Hf[up+x]-Hf[dn+x])*.5,dot=(nx*lx+ny*ly+lz)/Math.sqrt(nx*nx+ny*ny+1),s=2+(dot-lz)*g+c.S[k]*cm;
    v[k]=s<0?0:s>5?5:Math.round(s); } }
  /* 낱점 정리: 상하좌우와 모두 다른 칸은 이웃에서 가장 많은 단계로 */
  const o=v.slice(); for(let y=0,k=0;y<Q;y++){ const up=(y?y-1:Q-1)*P,dn=(y<Q-1?y+1:0)*P; for(let x=0;x<P;x++,k++){ const s=v[k],a=v[x?k-1:k+P-1],b=v[x<P-1?k+1:k-P+1],e=v[up+x],f=v[dn+x]; if(a===s||b===s||e===s||f===s) continue; o[k]=a===b||a===e||a===f?a:b===e||b===f?b:e===f?e:a; } }
  for(let k=0;k<c.n;k++) o[k]+=c.M[k]*8; return o; }
/* 판석 · 벽돌 · 널: 칸 크기 tw×th(조각을 나누어떨어지게), 홀수 줄은 off만큼 밀린다. 줄눈 gap · 모서리 기울기 bev · 칸마다 밝기 tone */
function pxaTiles(c,o){ const {tw,th}=o,gap=o.gap||1,bev=o.bev||1,tn=o.tone==null?.8:o.tone,P=c.w; c.all((x,y,k)=>{ const ty=Math.floor(y/th),xo=(x+((ty&1)?Math.round((o.off||0)*tw):0))%P;
    let tx=Math.floor(xo/tw),lx=xo-tx*tw,W0=tw; const ly=y-ty*th;
    if(o.split&&c.hs(tx,ty+313)<o.split){ const hw=W0>>1; if(lx>=hw){ lx-=hw; tx+=4096; } W0=hw; }
    const e=Math.min(lx,ly,W0-1-lx,th-1-ly); c.M[k]=o.m;
    if(e<gap){ c.H[k]=0; c.S[k]=o.gs==null?-.5:o.gs; if(o.gm!=null) c.M[k]=o.gm; return; }
    c.H[k]=Math.min(e-gap+1,bev); const r=c.hs(tx,ty+77); c.S[k]=r<.16?-tn:r>.88?tn:0; }); }
/* 조각돌: 칸(cs)마다 씨앗 하나, 점마다 가장 가까운 씨앗 둘로 나눈다. 줄눈 gap · 둥근 정도 dome(음수면 가운데가 오목) · 빠진 돌 hole */
function pxaVoro(c,o){ const cs=o.cs,gap=o.gap||1,tn=o.tone==null?.8:o.tone,gw=Math.round(c.w/cs),gh=Math.round(c.h/cs),PX=new Float32Array(gw*gh),PY=new Float32Array(gw*gh);
  for(let j=0;j<gh;j++) for(let i=0;i<gw;i++){ PX[j*gw+i]=(i+.12+.76*c.hs(i,j+501))*cs; PY[j*gw+i]=(j+.12+.76*c.hs(i+501,j))*cs; }
  c.all((x,y,k)=>{ const gx=Math.floor(x/cs),gy=Math.floor(y/cs); let d1=1e9,d2=1e9,id=0;
    for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++){ let ax=gx+i,ay=gy+j,ox=0,oy=0; if(ax<0){ ax+=gw; ox=-c.w; } else if(ax>=gw){ ax-=gw; ox=c.w; } if(ay<0){ ay+=gh; oy=-c.h; } else if(ay>=gh){ ay-=gh; oy=c.h; }
      const q=ay*gw+ax,px=PX[q]+ox-x,py=PY[q]+oy-y,d=px*px+py*py; if(d<d1){ d2=d1; d1=d; id=q; } else if(d<d2) d2=d; }
    d1=Math.sqrt(d1); d2=Math.sqrt(d2); const e=(d2-d1)/2; c.M[k]=o.m;
    if(e<gap){ c.H[k]=0; c.S[k]=o.gs==null?-.5:o.gs; if(o.gm!=null) c.M[k]=o.gm; return; }
    const r=c.hs(id,77); if(o.hole&&r<o.hole){ c.M[k]=o.gm; c.H[k]=0; c.S[k]=0; return; }
    c.H[k]=Math.min(e-gap+1,o.bev||2)+(o.dome||0)*(1-d1/cs); c.S[k]=r<.2?-tn:r>.86?tn:0; }); }
/* 소품판: 경기장 크기 그대로(재질은 번호+1로 적는다: 0 = 소품 없음). 소품(돌 · 풀 · 금 · 웅덩이)은 여기에 찍고 찍은 자리만 빛을 셈한다 */
function pxaProps(w,h,seed,pal){ const n=w*h,o={w,h,PM:new Uint8Array(n),PH:new Float32Array(n),SD:new Int8Array(n),box:[],cx:w/2,cy:h/2};
  const hs=o.hs=(a,b)=>pxaHs(a,b,seed),vn=(a,b)=>{ const ia=Math.floor(a),ib=Math.floor(b),fa=a-ia,fb=b-ib; return (hs(ia,ib)*(1-fa)+hs(ia+1,ib)*fa)*(1-fb)+(hs(ia,ib+1)*(1-fa)+hs(ia+1,ib+1)*fa)*fb; };
  o.ramp=(col,lo,hi)=>pal.push(pxaRamp(col,lo==null?.62:lo,hi==null?1.9:hi))-1;
  const at=o.at=(x,y)=>{ x=Math.round(x); y=Math.round(y); return x<4||y<4||x>=w-4||y>=h-4?-1:y*w+x; };
  o.mark=(x,y,r)=>o.box.push([Math.max(1,Math.floor(x-r)),Math.max(1,Math.floor(y-r)),Math.min(w-2,Math.ceil(x+r)),Math.min(h-2,Math.ceil(y+r))]);
  o.put=(x,y,m,ht,s)=>{ const k=at(x,y); if(k<0) return; o.PM[k]=m+1; o.PH[k]=ht; o.SD[k]=s; };
  o.shade=(x,y,d)=>{ const k=at(x,y); if(k>=0&&!o.PM[k]) o.SD[k]=Math.max(-2,Math.min(2,o.SD[k]+d)); };
  /* 둥근 돌: 가장자리가 흔들리는 덩어리, 오른쪽 아래 바닥에 그림자 */
  o.rock=(X,Y,r,m,ht,tone)=>{ const R=Math.ceil(r+2); o.mark(X,Y,R+1); for(let j=-R;j<=R;j++) for(let i=-R;i<=R;i++){ const k=at(X+i,Y+j); if(k<0) continue; const rr=r*(.8+.32*vn(Math.atan2(j,i)*1.6+X*.1,Y*.13)),d2=i*i+j*j;
      if(d2<=rr*rr){ o.PM[k]=m+1; o.PH[k]=Math.max(o.PH[k],(ht||1)*Math.sqrt(rr*rr-d2)+1); o.SD[k]=tone||0; } else if((i-1.5)*(i-1.5)+(j-1.5)*(j-1.5)<=rr*rr&&!o.PM[k]) o.SD[k]=-1; } };
  /* 풀 한 포기: 잎이 부채꼴로 솟고 끝이 밝다 */
  o.tuft=(X,Y,nb,m,len)=>{ o.mark(X,Y-(len||3),(len||3)+nb+2); for(let b=0;b<nb;b++){ const sp=b-(nb-1)/2,ox=Math.round(sp),L=(len||3)+Math.floor(hs(X+b,Y)*2)-(Math.abs(sp)>1?1:0);
      for(let t=0;t<L;t++) o.put(X+ox+Math.round(sp*t/L*1.6),Y-t,m,1+t*.7,t===L-1?1:t===0?-.5:0); o.shade(X+ox+1,Y+1,-1); } };
  /* 금: 한 점 홈(위 · 왼쪽 벽은 어둡고 오른쪽 아래 벽이 빛을 받는다) */
  o.crack=(X,Y,len,dir)=>{ let x=X,y=Y; o.mark(X,Y,len+2); for(let t=0;t<len;t++){ if(at(x,y)<0) break; o.shade(x,y,-2); if(dir){ o.shade(x,y+1,1); x++; if(hs(x,y+t)<.45) y+=hs(y,x)<.5?1:-1; } else { o.shade(x+1,y,1); y++; if(hs(x+t,y)<.45) x+=hs(x,y)<.5?1:-1; } } };
  /* 물웅덩이: 가라앉은 고른 면 + 왼쪽 위에 빛 한 줄 */
  o.pool=(X,Y,rx,ry,m)=>{ o.mark(X,Y,rx+2); for(let j=-ry-1;j<=ry+1;j++) for(let i=-rx-1;i<=rx+1;i++){ const d=(i*i)/(rx*rx)+(j*j)/(ry*ry)+(vn(X+i*.3,Y+j*.3)-.5)*.5,k=at(X+i,Y+j); if(k<0||d>1) continue; o.PM[k]=m+1; o.PH[k]=0; o.SD[k]=d>.6&&i<0&&j<0?-1:0; }
    for(let i=-1;i<=1;i++){ const k=at(X-rx*.3+i,Y-ry*.35); if(k>=0&&o.PM[k]===m+1) o.SD[k]=2; } };
  /* 벽 가까이(i0~i1칸 안쪽)에 nn개를 흩뿌린다. 맵의 기둥 · 발판 · 문은 비켜 간다. fn(점x, 점y, 번호) */
  o.edge=(nn,i0,i1,fn,salt)=>{ const u=PXU,P=2*(w+h),fs=typeof feats!=='undefined'&&Array.isArray(feats)?feats:[]; salt=salt||0;
    for(let i=0;i<nn;i++){ const t=hs(i,7001+salt)*P,d=(i0+(i1-i0)*hs(i,7002+salt))*u; let x,y;
      if(t<w){ x=t; y=d; } else if(t<w+h){ x=w-d; y=t-w; } else if(t<2*w+h){ x=t-w-h; y=h-d; } else { x=d; y=t-2*w-h; }
      const near=(fx,fy,r)=>{ const a=x/u-fx,b=y/u-fy,q=(r||1)+.9; return a*a+b*b<q*q; };
      if(fs.some(f=>near(f.x,f.y,f.r)||(f.x2!==undefined&&near(f.x2,f.y2,f.r)))) continue; fn(Math.round(x),Math.round(y),i); } };
  return o; }
/* 경기장마다: P×Q 조각 하나(tile) · 벽 쪽 띠 조각(band, B점 안쪽) 또는 가운데 길 조각(strip, 긴 쪽을 따라 반너비 sw칸) · 소품(props) · 빛이 죽은 얼룩 수(blot)
   테마 색: fl 바닥 · ed 테두리 · rg 고리 · dt 점 · L 가로 화면(긴 쪽이 가로) */
const PXAR={
  /* 시험장: 반듯한 한 칸 판석(줄눈이 칸 경계와 같다) · 벽 쪽 한 칸은 리벳 박은 철판 · 가장 깨끗하게 */
  basic:{ P:120, tile(c,T){ pxaTiles(c,{tw:20,th:20,m:c.ramp(T.fl),bev:1,tone:.6}); },
    band:{ B:20, P:40, Q:20, tile(c,T){ const m=c.ramp(pxaHue(T.fl,T.ed,.25,1.1)); pxaTiles(c,{tw:20,th:10,m,bev:1,gs:-.8,tone:.4}); for(const x of [4,24]) for(let j=0;j<2;j++) for(let i=0;i<2;i++){ c.put(x+i,4+j,m,2.4,.4); c.put(x+i,14+j,m,2.4,.4); } } },
    props(o){ o.edge(12,1.4,3,(x,y,i)=>o.crack(x,y,6+i%5,i&1),3); } },
  /* 결투장: 짙은 널마루(긴 쪽으로 깔린다) · 벽 쪽은 테두리 색 깔개 */
  duel:{ P:120, tile(c,T,L){ const wd=c.ramp(pxaHue(T.fl,[150,80,60],.4)); c.all((X,Y,k)=>{ const x=L?X:Y,y=L?Y:X,bw=8,row=Math.floor(y/bw),ly=y-row*bw,len=[40,60,120][Math.floor(c.hs(row,3)*3)],xo=(x+Math.floor(c.hs(row,9)*6)*20)%120,bi=Math.floor(xo/len),lx=xo-bi*len;
      c.M[k]=wd; const e=Math.min(ly,bw-1-ly,lx,len-1-lx); if(e<1){ c.H[k]=0; c.S[k]=-.9; return; }
      const gr=c.vn(x+bi*31,y*8,8),r=c.hs(bi,row); c.H[k]=1; c.S[k]=(gr<.25?-.8:gr>.8?.7:0)+(r<.15?-.6:r>.9?.6:0);
      if((lx===3||lx===len-4)&&(ly===2||ly===bw-3)) c.S[k]=1.6; }); },
    band:{ B:18, P:12, Q:12, tile(c,T){ const rg=c.ramp(pxaHue(T.fl,T.ed,.4,1.15)); c.all((x,y,k)=>{ c.M[k]=rg; c.H[k]=1; const d=Math.abs(x-6)+Math.abs(y-6); c.S[k]=d===4?1:d<2?.6:0; }); } } },
  /* 대평원: 풀밭 · 곳곳에 밟힌 흙 · 벽 쪽은 긴 풀 · 돌 · 꽃 */
  plain:{ P:120, blot:6, tile(c,T){ const gr=c.ramp(pxaHue(T.fl,[60,120,50],.45,1.05)),so=c.ramp(pxaHue(T.fl,[110,90,60],.5,1.05));
      c.all((x,y,k)=>{ c.H[k]=c.f(x,y,10); c.M[k]=gr; const v=c.f(x,y,20); c.S[k]=v<.32?-.6:v>.72?.5:0; if(c.vn(x,y,6)<.12){ c.M[k]=so; c.S[k]=0; } });
      for(let y=4;y<120;y+=8) for(let x=3;x<120;x+=8){ const r=c.hs(x,y),X=x+(r*5|0),Y=y+(c.hs(y,x)*5|0); if(r<.55&&c.M[Y%120*120+X%120]===gr) for(let b=-1;b<=1;b++) for(let t=0;t<3-(b?1:0);t++) c.put(X+b+Math.round(b*t*.6),Y-t,gr,1+t*.7,t===2-(b?1:0)?1:0); } },
    props(o,T){ const gr=o.ramp(pxaHue(T.fl,[60,120,50],.45,1.05)),rk=o.ramp([70,78,84],.45,1.2),fw=o.ramp(T.ed,.5,1.05);
      o.edge(70,.15,1.5,(x,y,i)=>{ o.tuft(x,y,3+(i%3),gr,4); if(i%5===0){ o.put(x+2,y-5,fw,5,1); o.put(x+3,y-5,fw,5,0); o.put(x+2,y-4,fw,4,0); } });
      o.edge(16,.3,1.3,(x,y,i)=>o.rock(x,y,4+(i%3)*1.5,rk,.6),5); } },
  /* 기둥 숲: 큰 신전 판석(두 칸 × 한 칸, 줄마다 반 칸 밀림) · 줄눈에 이끼 · 떨어진 돌 */
  pillars:{ P:160, Q:80, tile(c,T){ const st=c.ramp(pxaHue(T.fl,T.ed,.12)),ms=c.ramp(pxaHue(T.fl,[70,120,70],.5,1.2)); pxaTiles(c,{tw:40,th:20,off:.5,m:st,bev:2,split:.12,tone:.7});
      c.all((x,y,k)=>{ if(c.H[k]===0&&c.vn(x,y,10)>.7){ c.M[k]=ms; c.S[k]=.4; } }); },
    props(o,T){ const rk=o.ramp(pxaHue(T.fl,T.ed,.3,1.4)),ms=o.ramp(pxaHue(T.fl,[70,120,70],.5,1.2));
      o.edge(24,.3,1.6,(x,y,i)=>i%3?o.rock(x,y,3+(i%2)*1.5,rk,.6):o.crack(x,y,10,i&1),7); o.edge(20,.2,1.2,(x,y)=>o.tuft(x,y,3,ms,3),9); } },
  /* 폭풍의 눈: 바람결 같은 물고기 비늘 돌(겹친 반원이 줄지어 선다) · 벽 쪽 돌무더기 */
  storm:{ P:120, blot:6, Q:80, tile(c,T){ const st=c.ramp(T.fl),dk=c.ramp(pxaHue(T.fl,T.ed,.25,1.1)),r=20;
      c.all((x,y,k)=>{ let hit=-1,dd=0,id=0; for(let j=Math.floor(y/10)+2;j>=Math.floor(y/10)-1&&hit<0;j--){ const cy=j*10,ox=(j&1)?20:0; for(let i=Math.floor((x-ox)/40);i<=Math.floor((x-ox)/40)+1;i++){ const cx=i*40+ox,dx=x-cx,dy=y-cy,d=Math.sqrt(dx*dx+dy*dy); if(dy<=0&&d<r){ hit=j; dd=d; id=((i%3+3)%3)*31+((j%8)+8)%8; break; } } }
        const e=r-1-dd; c.M[k]=c.hs(id,5)<.15?dk:st; if(hit<0||e<1){ c.H[k]=0; c.S[k]=-.6; return; } c.H[k]=Math.min(e,2)+(Math.floor(dd/5)&1?0:.6); const v=c.hs(id,40); c.S[k]=v<.2?-.7:v>.85?.6:0; }); },
    props(o,T){ const dk=o.ramp(pxaHue(T.fl,T.ed,.25,1.5)); o.edge(16,.4,1.6,(x,y,i)=>o.rock(x,y,3+(i%2)*1.5,dk,.6),11); o.edge(10,1,2.6,(x,y,i)=>o.crack(x,y,10,i&1),13); } },
  /* 무너진 유적: 깨진 판석(모래가 줄눈과 빠진 자리를 채운다) · 벽 쪽 돌무더기와 금 */
  ruins:{ P:100, blot:6, tile(c,T){ const st=c.ramp(pxaHue(T.fl,[120,110,96],.3)),sd=c.ramp(pxaHue(T.fl,T.ed,.4,1.1)); pxaVoro(c,{cs:25,gap:1.2,m:st,gm:sd,gs:.2,bev:2,dome:.6,hole:.04,tone:.6});
      c.all((x,y,k)=>{ if(c.M[k]===sd&&c.vn(x,y,6)>.68) c.S[k]+=.8; }); },
    props(o,T){ const rk=o.ramp(pxaHue(T.fl,[140,124,100],.4,1.5)); o.edge(30,.2,1.7,(x,y,i)=>{ o.rock(x,y,3.5+(i%3)*1.2,rk,.6); if(i%2){ o.rock(x+7,y+3,2.2,rk,.7); o.rock(x-4,y+5,1.6,rk,.8); } },13); o.edge(12,1,3,(x,y,i)=>o.crack(x,y,9,i&1),15); } },
  /* 오아시스: 바람 물결이 진 모래 · 가운데는 잔잔하게 · 벽 쪽은 돌과 풀 */
  oasis:{ P:120, blot:6, tile(c,T){ const sd=c.ramp(pxaHue(T.fl,[150,128,80],.35,1.35)); c.all((x,y,k)=>{ c.M[k]=sd; c.S[k]=c.vn(x,y,6)<.2?-.5:0; c.H[k]=1.3*Math.sin((x*8+y*6)/120*6.2832+c.f(x,y,40)*5); }); },
    props(o,T){ const gr=o.ramp(pxaHue(T.fl,T.ed,.5,1.15)),rk=o.ramp([110,92,74],.42,1.1); o.edge(22,.2,1.4,(x,y,i)=>o.rock(x,y,3.5+(i%3)*1.3,rk,.6),17); o.edge(36,.1,1.2,(x,y,i)=>o.tuft(x,y,3+(i%2),gr,3+(i%3)),19); } },
  /* 바람골: 바람에 깎여 결이 길게 난 바위(골짜기 긴 쪽으로) · 벽 쪽 자갈과 큰 돌 */
  wind:{ P:120, blot:6, tile(c,T,L){ const rk=c.ramp(pxaHue(T.fl,[70,90,110],.25,1.1)); c.all((x,y,k)=>{ const a=L?x:y,b=L?y:x,ph=((b+c.f(a,b,40)*14)/15%1+1)%1; c.M[k]=rk; c.H[k]=ph<.72?ph*5:(1-ph)*12.9; c.S[k]=ph>.38&&ph<.7&&c.vn(a,b,30)>.45?.6:0; }); },
    props(o,T){ const pb=o.ramp(pxaHue(T.fl,T.dt,.4,1.5)),rk=o.ramp(pxaHue(T.fl,[70,90,110],.2,1.3)); o.edge(60,.1,1.6,(x,y,i)=>o.rock(x,y,1.6+(i%3)*.8,pb,.8),21); o.edge(10,.4,1.6,(x,y)=>o.rock(x,y,5,rk,.55),23); } },
  /* 가시 정원: 짙은 흙 · 가운데 긴 자갈길 · 벽 쪽 가시덤불(가끔 꽃봉오리) */
  thorns:{ P:60, blot:6, tile(c,T){ const so=c.ramp(T.fl); c.all((x,y,k)=>{ c.M[k]=so; const v=c.f(x,y,8); c.S[k]=v<.3?-.7:v>.76?.5:0; }); },
    strip:{ sw:2, P:60, tile(c,T){ pxaVoro(c,{cs:10,gap:1,m:c.ramp(pxaHue(T.fl,[110,100,100],.3,1.2)),gm:c.ramp(T.fl),gs:-.4,bev:1.5,dome:.8,tone:.5}); } },
    props(o,T){ const br=o.ramp(pxaHue(T.fl,[60,110,60],.6,2.4)),bu=o.ramp(T.ed,.45,.95);
      o.edge(40,.1,1.3,(X,Y,i)=>{ let x=X,y=Y; o.mark(X,Y,24); for(let t=0;t<16;t++){ if(o.at(x,y)<0) break; o.put(x,y,br,2,0); o.put(x+1,y,br,1.6,-.3); o.shade(x+1,y+2,-1);
          if(t%4===2){ o.put(x+(t&4?-1:2),y-1,br,2.6,1); } const a=t*.8+i; x+=Math.round(Math.cos(a)*1.5); y+=Math.round(Math.sin(a)*1.5); }
        if(i%3===0){ o.put(X,Y-1,bu,3,.5); o.put(X+1,Y-1,bu,3,0); o.put(X,Y-2,bu,3.2,.8); o.put(X+1,Y-2,bu,3,0); } },25); } },
  /* 차원문 회랑: 육각 철판 · 몇 장에는 리벳 */
  gates:{ P:120, Q:84, tile(c,T){ const mt=c.ramp(pxaHue(T.fl,[90,90,120],.15)),m2=c.ramp(pxaHue(T.fl,T.ed,.25,1.1));
      c.all((x,y,k)=>{ let best=1e9,ox=0,oy=0,id=0; const j0=Math.floor(y/21); for(let j=j0-1;j<=j0+1;j++) for(let i=Math.floor(x/24)-1;i<=Math.floor(x/24)+1;i++){ const cx=i*24+((j&1)?12:0),cy=j*21,dx=x-cx,dy=(y-cy)*1.14,d=Math.max(Math.abs(dx),Math.abs(dx)*.5+Math.abs(dy)*.866); if(d<best){ best=d; ox=dx; oy=dy; id=(((i%5)+5)%5)*7+(((j%4)+4)%4); } }
        const e=12-1.2-best,r=c.hs(id,9); c.M[k]=r<.12?m2:mt; if(e<1){ c.H[k]=0; c.S[k]=-.7; return; } c.H[k]=Math.min(e,2); c.S[k]=r>.88?.6:0; if(r>.55&&r<.75&&Math.abs(ox)<1.2&&Math.abs(oy)<1.2){ c.S[k]=1.4; c.H[k]+=1; } }); } },
  /* 대투기장: 가운데를 도는 갈퀴 자국이 난 모래 · 벽 쪽 한 칸은 석재 벽돌 · 뼈와 돌 */
  colosseum:{ P:120, blot:5, tile(c,T){ const sd=c.ramp(pxaHue(T.fl,[150,120,80],.35,1.25)); c.all((x,y,k)=>{ c.M[k]=sd; c.H[k]=.6*c.f(x,y,12); const v=c.vn(x,y,6); c.S[k]=v<.22?-.5:v>.85?.4:0; }); },
    band:{ B:22, P:40, Q:20, tile(c,T){ pxaTiles(c,{tw:20,th:10,off:.5,m:c.ramp(pxaHue(T.fl,T.ed,.2,1.2)),bev:2,tone:.7}); } },
    props(o,T){ const bn=o.ramp([200,190,170],.32,.8),st=o.ramp(pxaHue(T.fl,T.ed,.2,1.5)); o.edge(10,1.3,2.6,(x,y,i)=>{ o.mark(x,y,6); for(let t=0;t<5;t++) o.put(x+(i&1?t:0),y+(i&1?0:t),bn,1.2,t===0||t===4?.8:0); o.shade(x+(i&1?5:1),y+(i&1?1:5),-1); },27); o.edge(12,1.2,2.4,(x,y)=>o.rock(x,y,2.6,st,.7),29); } },
  /* 수렁 늪지: 젖은 진흙 · 이끼 덩어리 · 벽 쪽 물웅덩이와 갈대 */
  swamp:{ P:120, blot:6, tile(c,T){ const md=c.ramp(pxaHue(T.fl,[70,60,40],.35,1.15)),ms=c.ramp(pxaHue(T.fl,T.ed,.5,1.3)); c.all((x,y,k)=>{ c.M[k]=c.f(x,y,12)>.7?ms:md; c.S[k]=c.vn(x,y,6)<.25?-.6:0; c.H[k]=1.3*c.f(x,y,10); }); },
    props(o,T){ const wt=o.ramp(pxaHue(T.fl,[40,80,90],.5,1.1),.7,2.2),rd=o.ramp(pxaHue(T.fl,[110,120,60],.5,1.9),.5,1.5);
      o.edge(14,.5,1.8,(x,y,i)=>o.pool(x,y,5+(i%3)*2,3+(i%2),wt),31); o.edge(44,.1,1.2,(x,y,i)=>o.tuft(x,y,3+(i%2),rd,5+(i%3)),33); } },
  /* 협곡: 말라 갈라진 붉은 흙(조각마다 가운데가 오목) · 긴 벽 쪽에 바위 */
  canyon:{ P:120, blot:6, tile(c,T){ pxaVoro(c,{cs:20,gap:1,m:c.ramp(pxaHue(T.fl,[170,90,60],.25)),gs:-.9,bev:2,dome:-1.2,tone:.6}); },
    props(o,T,L){ const rk=o.ramp(pxaHue(T.fl,[150,104,84],.4,1.5)); o.edge(26,.1,1.2,(x,y,i)=>{ if(L?(y<o.h*.3||y>o.h*.7):(x<o.w*.3||x>o.w*.7)) o.rock(x,y,4.5+(i%3)*1.6,rk,.6); },35); o.edge(30,.1,1.5,(x,y,i)=>o.rock(x,y,1.8+(i%2)*.8,rk,.8),37); } }
};
const pxaKey=()=>{ const k=Object.keys(MAPS).find(q=>MAPS[q]===MAP); return k&&PXAR[k]?k:'basic'; };
function pxaBake(cv,TH){ const u=PXU,w=W*u,h=H*u,fl=pxHex(TH.floor),ed=pxHex(TH.edge),rg=pxHex('rgb('+TH.ring+')'),dt=pxHex(TH.dot||TH.edge),L=W>H,T={fl,ed,rg,dt},Rc=PXAR[pxaKey()],pal=[];
  const seed=(Math.imul(W,73856093)^Math.imul(H,19349663)^(fl[0]<<16|fl[1]<<8|fl[2]))|0;
  /* 조각(무늬 대비는 조금 낮춰 둔다: 효과와 캐릭터가 먼저 보이게) */
  const mk=(R,s)=>{ const P=R.P,Q=R.Q||R.P,c=pxaTile(P,Q,seed+s,pal); R.tile(c,T,L); return {P,Q,a:pxaLight(c,.62)}; },A=mk(Rc,0),Bd=Rc.band&&mk(Rc.band,1),St=Rc.strip&&mk(Rc.strip,2);
  const o=pxaProps(w,h,seed,pal); if(Rc.props) Rc.props(o,T,L); const ri=o.ramp(rg,.3,.85);
  /* 색표: 재질×8 + 단계 → 한 점 */
  const PL=new Uint32Array(pal.length*8),LE=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
  pal.forEach((r,i)=>r.forEach((q,j)=>{ PL[i*8+j]=LE?(255<<24|q[2]<<16|q[1]<<8|q[0])>>>0:(q[0]<<24|q[1]<<16|q[2]<<8|255)>>>0; }));
  cv.__px=1; cv.width=w; cv.height=h; const x=cv.getContext('2d',{willReadFrequently:true});
  /* 조각마다 벽 밑 단계(0 · 1 · 2 어둡게)와 밝은 단계를 누른 것(얼룩), 넷을 그림으로 만들어 무늬로 깐다(점마다 셈하지 않는다) */
  const pat=Tl=>{ Tl.p=[0,1,2,3].map(dl=>{ const c=document.createElement('canvas'); c.width=Tl.P; c.height=Tl.Q; const cx=c.getContext('2d'),im=cx.createImageData(Tl.P,Tl.Q),Dd=new Uint32Array(im.data.buffer);
    for(let k=0;k<Tl.a.length;k++){ const v=Tl.a[k],s=dl===3?Math.min(v&7,2):(v&7)-dl; Dd[k]=PL[(v&~7)|(s<0?0:s)]; } cx.putImageData(im,0,0); return x.createPattern(c,'repeat'); }); };
  const BB=Bd?Rc.band.B:0,sw=St?Math.round(Rc.strip.sw*u):0,sx0=L?BB:Math.round(w/2-sw),sx1=L?w-BB:Math.round(w/2+sw),sy0=L?Math.round(h/2-sw):BB,sy1=L?Math.round(h/2+sw):h-BB;
  /* 벽 밑 띠: 12점 안은 한 단계, 위 · 왼쪽 6점 안은 두 단계 */
  const RIM=[[[0,0,w,12],[0,h-12,w,h],[0,12,12,h-12],[w-12,12,w,h-12]],[[0,0,w,6],[0,0,6,h]]];
  const reg=(Tl,X0,Y0,X1,Y1)=>{ if(X1<=X0||Y1<=Y0) return; x.fillStyle=Tl.p[0]; x.fillRect(X0,Y0,X1-X0,Y1-Y0);
    RIM.forEach((rs,i)=>{ x.fillStyle=Tl.p[i+1]; for(const [a0,b0,a1,b1] of rs){ const p0=Math.max(X0,a0),q0=Math.max(Y0,b0),p1=Math.min(X1,a1),q1=Math.min(Y1,b1); if(p1>p0&&q1>q0) x.fillRect(p0,q0,p1-p0,q1-q0); } }); };
  pat(A); reg(A,0,0,w,h); if(St){ pat(St); reg(St,sx0,sy0,sx1,sy1); } if(Bd){ pat(Bd); reg(Bd,0,0,w,BB); reg(Bd,0,h-BB,w,h); reg(Bd,0,BB,BB,h-BB); reg(Bd,w-BB,BB,w,h-BB); }
  /* 얼룩: 조각이 되풀이되어 보이지 않게, 벽 그늘 안쪽의 큰 바닥에 밝은 단계를 누른(빛이 죽은) 얼룩을 계단 모양(두 점 줄)으로 깐다 */
  const BM=Rc.blot?new Uint8Array(w*h):null;
  if(BM){ x.fillStyle=A.p[3]; const m0=Math.max(BB,12)+2,n=Math.round(Rc.blot*w*h/(26*38*400)); for(let i=0;i<n;i++){ const r=Math.round((1.4+2.2*o.hs(i,61))*u),X=Math.round(m0+r+o.hs(i,62)*(w-2*m0-2*r)),Y=Math.round(m0+r+o.hs(i,63)*(h-2*m0-2*r));
      for(let yy=-r;yy<r;yy+=2){ const t=(yy+1)/r,hw=Math.round(r*Math.sqrt(Math.max(0,1-t*t))*(.86+.14*Math.sin(yy*.21+i*2.3))),y0=Y+yy; let a0=Math.max(m0,X-hw),a1=Math.min(w-m0,X+hw);
        if(St&&y0+2>sy0&&y0<sy1){ if(L) continue; if(a0<sx1&&a1>sx0){ if(X<w/2) a1=Math.min(a1,sx0); else a0=Math.max(a0,sx1); } } if(a1<=a0||y0<m0||y0+2>h-m0) continue;
        x.fillRect(a0,y0,a1-a0,2); for(let q=y0;q<y0+2;q++) BM.fill(1,q*w+a0,q*w+a1); } } }
  /* 그 자리 바닥의 값(재질×8 + 단계) */
  const fv=(X,Y)=>{ const ey=Math.min(Y,h-1-Y),ex=Math.min(X,w-1-X),Tl=Bd&&(ey<BB||ex<BB)?Bd:St&&X>=sx0&&X<sx1&&Y>=sy0&&Y<sy1?St:A,v=Tl.a[(Y%Tl.Q)*Tl.P+X%Tl.P],dl=(ey<12||ex<12?1:0)+(Y<6||X<6?1:0); let s=(v&7)-dl; if(BM&&BM[Y*w+X]&&s>2) s=2; return (v&~7)|(s<0?0:s); };
  /* 소품: 찍은 상자마다 그 칸만 다시 셈해 옮긴다(바닥의 그늘 · 금은 그 자리 바닥을 단계만 옮긴다) */
  const {PM,PH,SD}=o,[lx,ly,lz]=PXAL;
  for(const [x0,y0,x1,y1] of o.box){ const bw=x1-x0+1,bh=y1-y0+1,im=x.createImageData(bw,bh),Dd=new Uint32Array(im.data.buffer);
    for(let y=y0,i=0;y<=y1;y++) for(let X=x0,k=y*w+x0;X<=x1;X++,k++,i++){ const m=PM[k]-1;
      if(m>=0){ const nx=(PH[k-1]-PH[k+1])*.5,ny=(PH[k-w]-PH[k+w])*.5,dot=(nx*lx+ny*ly+lz)/Math.sqrt(nx*nx+ny*ny+1); let st=Math.round(2+(dot-lz)*2.4+SD[k]); st=st<0?0:st>5?5:st; Dd[i]=PL[m*8+st]; }
      else { const v=fv(X,y); let st=(v&7)+SD[k]; st=st<0?0:st>5?5:st; Dd[i]=PL[(v&~7)|st]; } }
    x.putImageData(im,x0,y0); }
  /* 원 둘레를 한 바퀴 돈다(각도는 회전으로 넘겨 삼각함수를 줄인다). 점마다 f(x, y, 오른쪽 아래 쪽인 정도) */
  const cx0=w/2-.5,cy0=h/2-.5,ring=(R,f)=>{ const N=Math.ceil(R*6.2832*1.3),da=6.2832/N,ca=Math.cos(da),sa=Math.sin(da),K=.7071; let c=1,s=0;
    for(let i=0;i<N;i++){ const px=Math.round(cx0+c*R),py=Math.round(cy0+s*R),cs=(c+s)*K,t=c*ca-s*sa; s=s*ca+c*sa; c=t; if(px>=4&&py>=4&&px<w-4&&py<h-4&&!PM[py*w+px]) f(px,py,cs); } };
  /* 고리: 한 점 줄에 고리 빛깔(오른쪽 아래가 밝다). 빛깔 세 단계라 칠하기 세 번 */
  const rgb=q=>'rgb('+q[0]+','+q[1]+','+q[2]+')',RP=pal[ri],pts=[[],[],[]]; for(const r of (MAP.rings||[5,9])) ring(r*u,(px,py,cs)=>pts[cs>.45?2:cs<-.45?0:1].push(px,py));
  pts.forEach((a,i)=>{ x.fillStyle=rgb(RP[i+1]); for(let j=0;j<a.length;j+=2) x.fillRect(a[j],a[j+1],1,1); });
  /* 테두리: 어두운 두 점 + 밝은 한 점(경기장 끝이 늘 또렷하게) */
  x.fillStyle=pxRgb(ed,.45); x.fillRect(0,0,w,3); x.fillRect(0,h-3,w,3); x.fillRect(0,0,3,h); x.fillRect(w-3,0,3,h);
  x.fillStyle=TH.edge; x.fillRect(1,1,w-2,1); x.fillRect(1,h-2,w-2,1); x.fillRect(1,1,1,h-2); x.fillRect(w-2,1,1,h-2); return cv; }
/* 구운 바닥은 열쇠(맵 · 크기 · 색)마다 셋까지 남긴다(화면을 돌려도 다시 굽지 않는다). 그릴 때는 보이는 칸만 옮긴다.
   싸움 밖에서도 부를 수 있다(시작할 때 미리 굽기): MAP · W · H만 정해져 있으면 된다 */
function pxFloor(){ const S=PXS||(PXS=pxInit()),TH=MAP.theme,key=pxaKey()+'|'+W+'x'+H+'|'+TH.floor+TH.edge+(MAP.rings||'').toString();
  if(S.fk!==key){ const C=S.fcs||(S.fcs=[]); let hit=C.find(q=>q.k===key); if(!hit){ hit={k:key,c:pxaBake(C.length>=3?C.shift().c:document.createElement('canvas'),TH)}; C.push(hit); } S.fk=key; S.fc=hit.c; }
  const cx=typeof cam==='object'&&cam&&isFinite(cam.x)?cam.x:0,cy=typeof cam==='object'&&cam&&isFinite(cam.y)?cam.y:0,vw=isFinite(VW)?VW:W,vh=isFinite(VH)?VH:H,u=PXU,
    x0=Math.max(0,Math.floor(cx)-1),y0=Math.max(0,Math.floor(cy)-1),x1=Math.min(W,Math.ceil(cx+vw)+1),y1=Math.min(H,Math.ceil(cy+vh)+1);
  if(x1>x0&&y1>y0) CanvasRenderingContext2D.prototype.drawImage.call(S.A.x,S.fc,x0*u,y0*u,(x1-x0)*u,(y1-y0)*u,x0,y0,x1-x0,y1-y0); }

/* ───── 뒤 손질 ───── */
/* 효과 층: 투명도와 색을 층지게 한다(넓은 반투명은 점무늬 대신 고른 빛으로) */
const PXQC=new Uint8Array(256),PXQA=new Uint8Array(256); for(let i=0;i<256;i++){ PXQC[i]=Math.min(255,Math.round(i/20)*20); PXQA[i]=i<14?0:i>=200?255:Math.max(28,Math.round(i/40)*40); }
function pxBand(L){ const w=L.c.width,h=L.c.height,im=L.x.getImageData(0,0,w,h),d=im.data,q=new Uint32Array(d.buffer); let y0=-1,y1=-1;
  for(let y=0,p=0;y<h;y++){ let r=false; for(let e=p+w;p<e;p++){ if(!q[p]) continue; const i=p<<2; r=true; d[i+3]=PXQA[d[i+3]]; d[i]=PXQC[d[i]]; d[i+1]=PXQC[d[i+1]]; d[i+2]=PXQC[d[i+2]]; } if(r){ if(y0<0) y0=y; y1=y; } }
  /* 칠한 줄 밖은 모두 빈칸: 지우고 칠한 줄만 올린다 */ if(y0>=0){ L.x.setTransform(1,0,0,1,0,0); L.x.clearRect(0,0,w,h); L.x.putImageData(im,0,0,0,y0,w,y1-y0+1); } return y0>=0; }
function pxDown(src,L){ const S=PXS,t=L.x; t.setTransform(1,0,0,1,0,0); t.clearRect(0,0,S.lw,S.lh); t.imageSmoothingEnabled=false; CanvasRenderingContext2D.prototype.drawImage.call(t,src.c,0,0,S.lw,S.lh); }
/* 캐릭터 층: 또렷한 가장자리 + 검은 외곽선 + 왼쪽 위 빛 · 오른쪽 아래 그늘 */
function pxOutline(L){ const w=L.c.width,h=L.c.height,im=L.x.getImageData(0,0,w,h),d=im.data,q=new Uint32Array(d.buffer),n=w*h,A=PXS.al&&PXS.al.length===n+2*w+2?PXS.al:(PXS.al=new Uint8Array(n+2*w+2)),o=w+1; let any=false,y0=h,y1=-1,x0=w,x1=-1;
  for(let y=0,i=0;y<h;y++){ let r0=w,r1=-1; for(let x=0;x<w;x++,i++){ if(q[i]&&d[i*4+3]>=110){ A[i+o]=1; d[i*4+3]=255; if(r0===w) r0=x; r1=x; } else { A[i+o]=0; q[i]=0; } }
    if(r1>=0){ any=true; if(y0===h) y0=y; y1=y; if(r0<x0) x0=r0; if(r1>x1) x1=r1; } }
  if(!any) return false;
  /* 칠한 칸을 둘러싼 네모(한 칸 더) 밖은 할 일이 없다 */ const ya=Math.max(0,y0-1),yb=Math.min(h-1,y1+1),xa=Math.max(0,x0-1),xb=Math.min(w-1,x1+1);
  for(let y=ya;y<=yb;y++) for(let x=xa,i=y*w+xa;x<=xb;x++,i++){ const k=i+o,up=A[k-w],dn=A[k+w],lf=x>0&&A[k-1],rt=x<w-1&&A[k+1]; if(A[k]){ if(up&&dn&&lf&&rt) continue; const j=i*4,s=d[j]+d[j+1]+d[j+2]; if(s>690||s<60) continue;
        if(!up||!lf){ d[j]=Math.min(255,d[j]+38); d[j+1]=Math.min(255,d[j+1]+38); d[j+2]=Math.min(255,d[j+2]+42); } else { d[j]=d[j]*.62|0; d[j+1]=d[j+1]*.6|0; d[j+2]=d[j+2]*.7|0; } }
      else if(up||dn||lf||rt) q[i]=0xff0e0405; }
  /* 네모 밖은 모두 빈칸이니 지우고 네모만 올린다 */ L.x.setTransform(1,0,0,1,0,0); L.x.clearRect(0,0,w,h); L.x.putImageData(im,0,0,xa,ya,xb-xa+1,yb-ya+1); return true; }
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
