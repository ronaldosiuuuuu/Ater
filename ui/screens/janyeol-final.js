/* 잔열 · 6장 「절망」 화면(UI.jy.scene('final') · 배경 fin6 · fin6_ash · 대본 표시 f6_*). 셈은 game/janyeol-final.js(JY.MODE.final) · 대본은 game/janyeol-d6.js.
   굴(400px)을 옆에서 본다: 왼쪽 = 나가는 길(이벨) · 오른쪽 = 단장이 서 있던 자리. 울란 x = 96 + 14 × 걸음(걸음 = 13단위) · 균열은 울란 앞 40px.
   그림 상태 V는 컷신(c6_open · c6_end)과 전투가 함께 쓴다: 대본의 {cut:'f6_…'}가 V를 바꾸고, 배경 fin6의 draw가 V로 굴 · 균열 · 이벨 · 울란 · 빛을 그린다.
   울란은 언제나 원래 옷빛 그림(ulan_f_* 가 있으면 그것 · 없으면 ulan_burn1 · ulan_heave · ulan_w_block · ulan_reach_cold)에 열빛을 덧칠한다(heat): 몸을 주황으로 채운 그림은 쓰지 않는다.
   셈의 사건(G.ev)을 걸음마다 읽는다: play는 줄을 세워 차례로 kit.play(그동안 셈이 멈춘다) · line · teach · burn은 흘림 줄(kit.say) · 나머지는 그림 · 소리 · 카메라.
   균열의 공격은 셈의 G.ra(찢기 예고 시각 hit · 실 닿는 시각 at)를 그대로 읽어 그린다: 찢기 = 울란 위로 굵어지는 세로 줄 + 균열 몸이 벌어짐 · 실 = 균열에서 가슴으로 날아오는 검은 바늘.
   v.0.0.46 길항(B): 공격을 누르고 있으면 민다 · 받아내기로 자르기를 받아친다. 카메라 셋(CAMD)이 상태를 따른다 — 미는 동안 균열 시점(cu_hero) · 받아내거나 쉬는 동안 옆 근접(cu_clash) · 끌려가면 눈(cu_clash_eye).
     패널 위에는 DOM 겹 #jy-f6fx(자르기 예고선 · 맞섬의 보라/불빛 가장자리 · 짧은 조작 표시 · 마흔 번째 뒤 흘러가는 기억)와 고르기 #jy-f6pick(카드 셋)을 얹는다. 터치는 화면 아무 데나 누르고 있으면 민다.
   (옛) 아래 줄: B는 기억 카드 줄(왼쪽 불 칸 = 지금 타는 카드 · 오른쪽 = 손에 든 카드, 가운데가 고른 것). 불티(D)는 줄 없이 화면에서: 천장에서 하나씩 내려와 가슴에 닿는 고리를 맞춰 받는다. */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||!UI.jy||typeof UI.jy.scene!=='function'||!UI.jy.kit||typeof JY==='undefined'||!JY.MODE||!JY.MODE.final) return;
  const K=UI.jy.kit, MF=JY.MODE.final, F=JY.FIN||MF.F, h=UI.h;
  const T=k=>(JY.txt&&JY.txt(k))||(JY.TXT&&JY.TXT[k])||[];
  const MEM=id=>(JY.MEM&&JY.MEM[id])||null;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,k)=>a+(b-a)*k;
  const WHO=['yor','mira','dorn','fei','chief'];
  /* 불티 다섯 + 이벨: [그림(없으면 ember_soul), 빛깔] */
  const EMB=[['ember_yor','255,196,96'],['ember_mira','255,128,72'],['ember_dorn','236,150,90'],['ember_fei','255,248,220'],['ember_chief','224,70,44'],['ember_soul','255,214,150']];
  const eSpr=i=>K.has(EMB[i][0])?EMB[i][0]:'ember_soul';
  const HOLE_X=.8, HOLE_Y=18;           /* 굴 저 끝 구멍: 화면 폭의 0.8 자리(시차 0) */
  const UX=s=>F.A.to+14*s;
  /* 그림의 자리(없는 장이면 null) */
  const PT=(...a)=>{ try{ return K.pt(...a); }catch(e){ return null; } };              /* 걸음 → 울란 x */

  /* ── 그림 상태 ── */
  const V={};
  const reset=()=>Object.assign(V,{ux:150,uxT:150,pose:'down',pf:0,ib:60,ibT:60,ipose:'sit',rx:300,rxT:300,ry:70,ryT:70,rk:'small',rw:1,rshake:0,rrec:0,
    dk:.8,dkT:.8,lit:0,sword:1,gs:null,ceil:0,ceilT:0,star:0,starT:0,ash:0,white:0,fl:null,bc:null,cutX:null,snips:[],falls:[],slot:-1,sev:[],
    autoFl:null,tearT:null,throwT:null,closeT:null,igT:null,hush:0,beat:0,earlyT:-9,push:0,on:0,step:0,lap:0,row:0,
    heat:0,heatT:0,swT:-9,swN:0,brT:-9,parT:-9,blkT:-9,hitT:-9,stagT:-9,climb:0,climbT:0,hover:0,hovT:-9,bz:0,clv:0,dragT:-9,haulT:-9,upT:-9,dragS:0,mark:-1,markT:-9,cross:[],rings:[],chestT:-9,tsn:[],rxd:null,cuT:-9});
  reset();
  /* 화면 쪽 시계(사건이 남긴 시간) */
  let now=0;

  /* ── 장면 · 줄 ── */
  let G=null, B0T=null, Q=[], busy=0, picking=0, kind={}, hintKey='', hudKey='', lastLy='', said={}, fortyT=-9, chestHeld=0, chestW=0, cutN=0, bigT=0;
  /* 화면 가득 큰 글(이름 · 외침): kind name · ibel · and · roar(모양은 ui/janyeol-final.css) */
  const big=(t,kind)=>{ const v=document.getElementById('jy-view'); if(!v) return; let el=document.getElementById('jy-f6big'); if(!el){ el=document.createElement('div'); el.id='jy-f6big'; el.setAttribute('aria-live','polite'); v.appendChild(el); }
    el.className='f6big '+(kind||'name'); el.textContent=String(t||''); el.hidden=!t; el.classList.remove('play'); void el.offsetWidth; if(t) el.classList.add('play'); bigT=t?2.4:0; };
  const say1=(l,key)=>{ if(l&&l.t) K.say([l],key||'f6'); };
  /* 불이 붙을 때 저절로 타는 기억 셋: 대본의 f6_auto 자리에 그 카드의 「태울 때」 줄을 끼운다 */
  const igniteList=ids=>{ const out=[]; let j=0; for(const l of T('fin_ignite')){ if(l&&l.cut==='f6_auto'){ const id=ids[j], m=MEM(id); out.push({cut:'f6_auto'+j}); if(m&&m.burn) out.push({s:'',t:m.burn}); j++; } else out.push(l); } return out; };
  const pump=()=>{ if(busy||!Q.length) return; const e=Q.shift(); busy=1; hintKey='';
    const L=e.key==='fin_ignite'?igniteList(e.auto||[]):T(e.key);
    K.play(L,{then:()=>{ busy=0; hintKey=''; hudKey=''; pump(); }}); };

  /* ── 소리 ── 곡 jyFinal의 겹: desp(절망) · forge(불의 세기) · company(단원) · star(북극성) */
  const ly=(o,sec)=>{ const k=JSON.stringify(o); if(k===lastLy) return; lastLy=k; K.layers(o,sec==null?.6:sec); };

  /* ── 배경 fin6 · fin6_ash ── */
  let lc=null, lg=null;
  const darkness=(X,c,a,holes)=>{ const W=c.VW,H=c.VH+260; if(!lc||lc.width!==W||lc.height!==H){ lc=document.createElement('canvas'); lc.width=W; lc.height=H; lg=lc.getContext('2d'); }
    lg.globalCompositeOperation='source-over'; lg.clearRect(0,0,W,H); if(a<=.01) return; lg.fillStyle='rgba(4,2,9,'+Math.min(.95,a).toFixed(3)+')'; lg.fillRect(0,0,W,H);
    lg.globalCompositeOperation='destination-out'; for(const q of holes) c.blot(lg,'0,0,0',q[0],q[1]+120,q[2],q[3]); X.drawImage(lc,0,-120); };
  const back=(X,c)=>{ X.fillStyle='#0d0a12'; X.fillRect(-4,-140,c.VW+8,c.VH+300); const bw=K.spr('cave_back'),ox=-Math.round(c.camX*.5)%32;
    let cw=0; { const CWL=UI.jySpr&&UI.jySpr.bg&&UI.jySpr.bg.cave_wall; if(CWL&&typeof CWL.draw==='function'){ try{ CWL.draw(X,c); cw=1; }catch(e){} } }   /* WORLD 굴 벽 그림 · 없거나 깨지면 옛 타일 */
    if(bw&&!cw) for(let y=-128;y<c.FL;y+=32) for(let x=ox-32;x<c.VW+32;x+=32) X.drawImage(bw.fr[0].n,x,y);
    const g=X.createLinearGradient(0,-140,0,70); g.addColorStop(0,'rgba(5,3,9,1)'); g.addColorStop(.6,'rgba(5,3,9,.85)'); g.addColorStop(1,'rgba(5,3,9,0)'); X.fillStyle=g; X.fillRect(-4,-140,c.VW+8,210);
    for(const t of [22,232,390]){ const x=c.sx(t,.7); if(x>-12&&x<c.VW+12) c.put('torch_wall',x,86,1); }
    c.put('mine_cart',c.sx(18,.86),c.FL-6,-1,0,.8);
    X.fillStyle='rgba(13,10,18,.35)'; X.fillRect(-4,-140,c.VW+8,c.FL+140);
    const fl=K.spr('cave_floor'); if(fl){ const o=-Math.round(c.camX)%32; for(let y=c.FL;y<c.FL+112;y+=fl.h) for(let x=o-32;x<c.VW+32;x+=32) X.drawImage(fl.fr[0].n,x,y); X.fillStyle='rgba(5,3,9,.45)'; X.fillRect(-4,c.FL+fl.h,c.VW+8,112); }
    else { X.fillStyle='#1c1622'; X.fillRect(-4,c.FL,c.VW+8,112); } };
  /* 천장의 불티(별처럼 떠 있다 · D에서 밝아지고 다섯이 내려온다) */
  const CE=Array.from({length:30},(_,i)=>[24+K.hsh(i,61)*352,6+K.hsh(i,62)*34,K.hsh(i,63)*6.28]);
  /* 밝아지면 천장의 불티가 조금씩 내려온다(카드 줄이 있을 때도 보이게) */
  /* 컷신에서 불티 넷이 머무는 자리: 울란 머리 위 별자리(가장 작으나 가장 밝은 것이 가장 높다) */
  const HOV=[[-26,-62],[-11,-74],[16,-72],[2,-86]], hovPt=i=>[V.ux+HOV[i][0],K.FL+HOV[i][1]];
  const ceilPt=i=>{ const q=CE[[3,9,14,20,26][i]]; return [q[0],q[1]+28*V.ceil,q[2]]; };
  const ceiling=(X,c)=>{ if(V.ceil<=.01) return; X.globalCompositeOperation='lighter';
    CE.forEach((q0,i)=>{ const q=[q0[0],q0[1]+28*V.ceil,q0[2]], x=Math.round(c.sx(q[0],.6)),a=V.ceil*(c.rm?.85:.55+.45*Math.sin(c.now*2+q[2])); if(x<-4||x>c.VW+4) return;
      const gone=V.falls.some(f=>f.ci===i); if(gone) return; const keyI=[3,9,14,20,26].indexOf(i);
      if(keyI>=0&&K.has('ember_soul')) c.put('ember_soul',x,q[1]+4,1,null,Math.min(1,a+.2));
      else if(i%4===0&&K.has('stars_ceiling')) c.put('stars_ceiling',x,q[1]+4,1,Math.floor(c.now*2+q[2])%3,a);
      else { X.fillStyle='rgba(255,'+(150+(i*13)%60)+',70,'+a.toFixed(2)+')'; X.fillRect(x,Math.round(q[1]),1,1); } });
    X.globalCompositeOperation='source-over'; };
  /* 열빛 덧칠: 그림의 실루엣(한 빛깔)을 한 번 구워 두고 테두리 · 덧빛으로 쓴다(몸을 덮지 않는다) */
  const SIL={};
  const sil=(n,fi,col,face)=>{ const s=K.spr(n); if(!s) return null; const i=clamp(fi==null?Math.floor(now*s.fps)%s.fr.length:fi|0,0,s.fr.length-1), k=n+'|'+i+'|'+col+'|'+(face<0?1:0); if(SIL[k]) return [SIL[k],s];
    const f0=face<0?s.fr[i].m:s.fr[i].n, c=document.createElement('canvas'); c.width=f0.width; c.height=f0.height; const g=c.getContext('2d'); g.drawImage(f0,0,0); g.globalCompositeOperation='source-in'; g.fillStyle='rgb('+col+')'; g.fillRect(0,0,c.width,c.height); return [SIL[k]=c,s]; };
  const silPut=(X,n,fi,col,x,y,face,a,dx,dy)=>{ const q=sil(n,fi,col,face); if(!q||a<=0) return; const [c,s]=q; X.globalAlpha=Math.min(1,a); const pk=s.px||1; X.drawImage(c,Math.round(face<0?x-(s.w-s.ax):x-s.ax)+(dx||0)/pk,Math.round(y-s.ay)+(dy||0)/pk,s.w,s.h); X.globalAlpha=1; };
  /* 뜨거운 몸: 등 쪽 주황 테 · 균열 쪽 보랏빛 테 · 몸 위로 옅은 열빛(lighter) · 가슴에서 피어오르는 불티 */
  const hotPut=(X,c,n,fi,x,y,face,k0)=>{ const zm=X.getTransform?X.getTransform().a:1, k=/^ulan_f_|^clash_/.test(n)?0:k0*clamp((1.7-zm)/.7,0,1); if(k>.02){ silPut(X,n,fi,'255,140,50',x,y,face,.6*k,-1,0); silPut(X,n,fi,'255,214,140',x,y,face,.35*k,0,-1); silPut(X,n,fi,'150,90,255',x,y,face,.45*k,1,0); }
    K.put(n,x,y,face,fi);
    if(k>.02){ X.globalCompositeOperation='lighter'; silPut(X,n,fi,'255,120,40',x,y,face,.1*k); X.globalCompositeOperation='source-over'; } };
  /* 균열: rift6(있으면) · 자세는 셈의 공격 상태로 고른다 */
  const R6=()=>K.has('rift6'), R6F=n=>{ const S0=UI.jySpr&&UI.jySpr.S&&UI.jySpr.S.rift6, i=S0&&Array.isArray(S0.fn)?S0.fn.indexOf(n):-1; return i>=0?i:null; };
  const riftDraw=(X,c)=>{ V.rxd=null; if(V.rk==='none') return; const A=G&&G.ph==='B'?G.ra:null, tellK=A&&A.k!=='snip'&&A.hi<A.hit.length?clamp(A.t/A.hit[A.hi],0,1):0, stag=G&&G.stag>0;
    const sh=(V.rshake>0||tellK>.6||stag)&&!c.rm?Math.round(Math.sin(c.now*47)*(stag?2:tellK>.6?1:2*Math.min(1,V.rshake))):0, x=Math.round(c.sx(V.rx)+sh+V.rrec*6)+clFx();
    if(V.rk==='small'){ const ra=.5+.5*Math.sin(c.now*3); X.fillStyle='rgba(120,40,200,'+(.08+.06*ra).toFixed(3)+')'; X.fillRect(x-14,Math.round(V.ry)-14,28,28); c.put('rift',x,V.ry,1); return; }
    if(V.rk==='close'&&now-(V.closeT||now)>1.1) V.rk='scar';
    let n, fi=null;
    if(V.rk==='close'){ n='rift_close'; fi=Math.min(K.nfr('rift_close')-1,Math.floor((now-(V.closeT||now))*4)); }
    else if(V.rk==='scar') n='rift_scar';
    else if(CLS()&&K.has('rift_clash')){ /* 맞닿은 자리(hit)를 울란의 검 끝(tip)에 맞춰 놓는다 */
      const fn=CLF(), fi2=sfn('rift_clash',fn), [un,ufi,uf]=pose(c), tp=PT(un,'tip',ufi,c.sx(V.ux)+clFx(),c.FL,uf), hr=PT('rift_clash','hit',fi2,0,c.FL-1,1);
      const rx2=tp&&hr?Math.round(tp[0]-hr[0]):x; V.rxd=rx2+(stag||tellK>.6?sh:0); c.put('rift_clash',V.rxd,c.FL-1,1,fi2);
      if(tellK>0){ X.globalCompositeOperation='lighter'; c.blot(X,'200,170,255',V.rxd,c.FL-80,16+tellK*22,.2+tellK*.45); X.globalCompositeOperation='source-over'; } return; }
    else if(R6()){ n='rift6'; const t=now-V.hitT; fi=stag?R6F('stag'):t<.25?R6F('tear'):A&&A.k==='snip'?R6F('snip'):tellK>0?R6F('tell'):R6F(Math.floor(c.now*1.5)%2?'idle1':'idle0'); }
    else n=A&&A.k==='snip'||(now-V.hitT<.25)?'rift_tall2':'rift_tall';
    X.save(); X.translate(x,c.FL-1); const sw=V.rw*(stag?.82+.06*Math.sin(c.now*30):1)*(1+tellK*.12)*(CLB()?1-.16*Math.max(0,V.clv)+.12*Math.max(0,-V.clv):1); if(Math.abs(sw-1)>.01){ X.scale(Math.max(.15,sw),1); } c.put(n,0,0,1,fi); X.restore();
    /* 예고 중엔 균열 안쪽이 하얗게 차오른다 */
    if(tellK>0){ X.globalCompositeOperation='lighter'; c.blot(X,'200,170,255',x,c.FL-80,16+tellK*22,.2+tellK*.45); X.globalCompositeOperation='source-over'; } };
  /* 이벨(받칠 때는 대검을 타고 오르는 불: V.climb 0~6) */
  const ibelDraw=(X,c)=>{ const x=c.sx(V.ib),p=V.ipose; if(p==='none'||p==='lap') return;
    const n=p==='sit'?'ibel_sit':p==='look'?'ibel_sit_look':p==='reach'?'ibel_reach':p==='drag'?'ibel_drag':p==='brace'?'ibel_brace':'ibel_idle';
    c.put(K.has(n)?n:'ibel_idle',x,c.FL,1,p==='drag'?Math.floor(c.now*4)%4:null);
    if(p==='brace'&&V.climb>0){ const fi=Math.floor(c.now*2)%2, hq=PT('ibel_brace','hilt',fi,x,c.FL,1), tq=PT('ibel_brace','tip',fi,x,c.FL,1); if(!hq||!tq) return;
      const k=clamp(V.climb/6,0,1), e=now-V.climbT, kk=k-(e<.5?(1-e/.5)/6:0), ty=lerp(hq[1],tq[1],kk), tx=lerp(hq[0],tq[0],kk);
      X.globalCompositeOperation='lighter';
      if(K.has('fx_sword_climb')){ const s=K.spr('fx_sword_climb'), hh=Math.round((hq[1]-ty)); if(hh>0){ X.save(); X.beginPath(); X.rect(Math.round(hq[0])-8,Math.round(ty),16,hh+2); X.clip(); c.put('fx_sword_climb',hq[0],hq[1]+1,1); X.restore(); } }
      else { const L=Math.hypot(tx-hq[0],ty-hq[1]); for(let i=0;i<=L;i++){ const q=i/Math.max(1,L), xx=Math.round(lerp(hq[0],tx,q)), yy=Math.round(lerp(hq[1],ty,q)), w=q>.85?0:1, fl=c.rm?0:Math.sin(c.now*18+i*.9)>.2?1:0;
          X.fillStyle=q>.9?'rgba(255,250,230,.95)':'rgba(255,'+(150+Math.round(90*q))+',70,.9)'; X.fillRect(xx-w,yy,1+w*2,1); if(fl&&i%3===0){ X.fillStyle='rgba(255,200,110,.7)'; X.fillRect(xx+(i%2?2:-2),yy-1,1,2); } } }
      c.blot(X,'255,170,70',tx,ty,10+k*10,.5); c.blot(X,'255,150,60',(hq[0]+tx)/2,(hq[1]+ty)/2,14+k*18,.25+.15*k);
      if(!c.rm&&K.rand()<.3+k*.4) K.part(tx+c.camX+(K.rand()-.5)*3,ty,(K.rand()-.5)*10,-14-K.rand()*14,.7,K.rand()<.5?'#ffd27a':'#ff9a4a',2);
      X.globalCompositeOperation='source-over'; } };
  /* 울란: 자세 이름 → [그림, 장, 얼굴] · 6장 전용 그림(ulan_f_*)이 있으면 그것 */
  /* ulan_f_*는 테빛 · 가슴 불덩이 · 주황 무릎이 그림에 박혀 있어 2배로 당기면 「얼굴 · 무릎에 붙은 것」으로 읽힌다 → 깨끗한 그림을 쓰고 열기는 코드로만(ART가 고쳐 주면 FPOSE=1) */
  const FPOSE=0, PICK=(a,b)=>FPOSE&&K.has(a)?a:b;
  const pose=c=>{ const p=V.pose;
    if(p==='down') return ['ulan_down',0,1];
    if(p==='crawl') return ['ulan_crawl',V.pf%4,-1];
    if(p==='kneel'||p==='burn') return ['ulan_kneel_sword',p==='burn'?2:chestHeld?2:0,1];
    if(CLS()) return ['clash_ulan',sfn('clash_ulan',CLF()),1];   /* ART 맞섬 자세: 한 팔로 불붙은 화혼제를 균열에 밀어 넣는다 */
    if((p==='push'||p==='bare')&&G&&G.ph==='B'&&G.drag) return ['ulan_kneel_sword',p==='bare'?0:2,1];   /* 끌려가 한 무릎이 꺾인다 */
    if(p==='push'){ const sw=now-V.swT;
      if(G&&G.brace){ const n=PICK('ulan_f_brace','ulan_burn1'); return [n,n==='ulan_burn1'?0:now-V.brT<.08?0:1,1]; }
      if(sw<.26){ const n=PICK('ulan_f_swing','ulan_heave'), m=K.nfr(n); return [n,Math.min(m-1,Math.floor(sw/.26*m)),1]; }
      { const n=PICK('ulan_f_stand','ulan_burn1'); return [n,n==='ulan_burn1'?0:null,1]; } }
    if(p==='throw') return ['ulan_throw',Math.min(1,Math.floor((now-(V.throwT||now))*6)),1];
    if(p==='bare'){ if(G&&G.brace) return [PICK('ulan_f_bare','ulan_reach_cold'),0,1]; const sw=now-V.swT; return [PICK('ulan_f_bare','ulan_reach_cold'),FPOSE&&K.has('ulan_f_bare')?(sw<.2?1:0):sw<.2?2:1,1]; }
    if(p==='look') return [K.has('ulan_look_back')?'ulan_look_back':'ulan_look_back1',null,1];
    if(p==='reach') return [PICK('ulan_f_reach','ulan_reach_cold'),clamp(V.step,0,2),1];
    if(p==='lap') return ['pair_lap',0,1];
    return ['ulan_idle1',null,1]; };
  const heartOf=c=>{ const [n,fi,f]=pose(c),x=c.sx(V.ux); const q=PT(n,'heart',fi,x,c.FL,f); if(q) return q; const hd=PT(n,'head',fi,x,c.FL,f); return hd?[hd[0]-2*f,hd[1]+12]:[x+2,c.FL-26]; };
  /* 맞섬(길항): 맞닿은 자리가 둘 사이를 오간다 — 울란과 균열이 함께 밀리고(앞뒤 FX칸) 울란 윗몸이 기운다 */
  const POV=K.has('cu_hero')?'cu_hero':'cu_rift_pov', POVF=POV==='cu_hero'?['a','b','step']:['still','still','flare'], BZ=2;   /* 맞대결 동안의 기본 배율: 맞닿은 자리를 화면 가운데에 크게(카드 줄은 불이 붙어 있는 동안 내려간다) */
  const CLB=()=>G&&G.ph==='B'&&!G.endB&&V.rk==='tall'&&(V.pose==='push'||V.pose==='bare');
  const clFx=()=>CLB()?Math.round(V.clv*9):0;
  /* ART 맞섬 그림(clash_ulan · rift_clash · cu_clash)의 장: 민다 · 맞선다 · 끌려간다 · 다시 민다 */
  const CLF=()=>{ if(!G) return 'hold'; if(G.drag) return 'drag'; if(now-V.upT<.9) return 'recover'; if((G&&G.pushing)||now-V.swT<.3||V.clv>.32) return 'push'; return 'hold'; };
  const CLS=()=>CLB()&&V.pose==='push'&&K.has('clash_ulan')&&!(G&&G.endB);
  const sfn=(n,f)=>{ const S0=UI.jySpr&&UI.jySpr.S&&UI.jySpr.S[n], i=S0&&Array.isArray(S0.fn)?S0.fn.indexOf(f):-1; return i>=0?i:0; };
  /* 맞닿은 자리: 바닥의 빛줄(주황 | 보라가 만나는 자리 = 지금의 맞섬) · 검 끝 불꽃 · 몸에 걸린 팽팽한 실 · 끌려갈 때의 흙먼지 */
  const clashDraw=(X,c)=>{ if(!CLB()) return; const [n,fi,f]=pose(c), ux=c.sx(V.ux)+clFx(), rx=V.rxd!=null?V.rxd:c.sx(V.rx)+clFx(), art=n==='clash_ulan';
    const tp=PT(n,'tip',fi,ux,c.FL,f)||PT(n,'hand',fi,ux,c.FL,f)||[ux+16,c.FL-24]; let cx=Math.round(Math.min(tp[0],rx-2)), cy=Math.round(tp[1]);
    const A=G.ra, tellK=A&&A.k!=='snip'&&A.hi<A.hit.length?clamp(A.t/A.hit[A.hi],0,1):0, push=Math.max(0,V.clv), pull=Math.max(0,-V.clv), hot=G.fl?(G.fl.kind==='good'?1:.65):.25;
    V.cw=[cx+c.camX,cy]; const fx=cx+Math.round(V.clv*6);   /* 바닥의 만나는 자리 */
    X.globalCompositeOperation='lighter';
    { const y=c.FL+1, a0=.18+.35*hot, a1=.2+.4*(pull+tellK*.5);
      for(let x=Math.round(ux-6);x<fx;x++){ const u=(x-ux+6)/Math.max(1,fx-ux+6); X.fillStyle='rgba(255,150,60,'+(a0*(.3+.7*u)).toFixed(3)+')'; X.fillRect(x,y,1,1); }
      for(let x=fx;x<rx+22;x++){ const u=1-(x-fx)/Math.max(1,rx+22-fx); X.fillStyle='rgba(150,80,255,'+(a1*(.3+.7*u)).toFixed(3)+')'; X.fillRect(x,y,1,1); }
      X.fillStyle='rgba(255,250,235,.9)'; X.fillRect(fx,y-1,1,3); }
    /* 맞닿은 불꽃: 미는 쪽이 클수록 주황이 크고, 끌릴수록 보라가 덮는다 */
    const pul=c.rm?1:.85+.15*Math.sin(c.now*31);
    const ak=art&&K.has('fx_clash_mid')?.45:1;   /* ART 불꽃이 있으면 번진 빛은 받침으로만 */
    c.blot(X,'255,150,60',cx,cy,(6+10*hot+8*push)*pul,(.35+.35*hot)*ak);
    c.blot(X,'150,80,255',cx+3,cy,(5+12*pull+8*tellK)*pul,(.3+.4*(pull+tellK*.5))*ak);
    if(ak===1){ X.fillStyle='rgba(255,255,245,'+(.6+.4*pul).toFixed(2)+')'; X.fillRect(cx-1,cy-1,2,2); }
    if(ak<1){ X.globalCompositeOperation='source-over'; const lv=push>.5||now-V.swT<.3||now-(V.brkT||-9)<1?'hi':hot>.6||Math.abs(V.clv)>.25||tellK>.5?'mid':'lo'; c.put('fx_clash_'+lv,cx,cy,1,Math.floor(c.now*12)%Math.max(1,K.nfr('fx_clash_'+lv))); X.globalCompositeOperation='lighter'; }
    else if(K.has('fx_clash_spark')) c.put('fx_clash_spark',cx,cy,-1,null,.6+.4*Math.min(1,hot+push));
    if(!c.rm){ const rate=.25+.5*hot+.6*Math.abs(V.clv)+.5*tellK; if(K.rand()<rate) K.part(cx+c.camX,cy,-(20+K.rand()*50)*(.6+push),(K.rand()-.7)*45,.35+K.rand()*.3,K.rand()<.75?'#ffb347':'#fff0c8',1);
      if(K.rand()<.3*(pull+tellK)) K.part(cx+c.camX+2,cy,(10+K.rand()*30),(K.rand()-.5)*40,.4,'#b080ff',1); }
    /* 실: 균열에서 어깨 · 허리 · 무릎으로 팽팽하게(당길수록 진하고 떨린다) */
    const ta=clamp(pull*1.3+tellK*.5+(now-V.haulT<2.6?.6:0),0,1)*(art&&K.has('rift_clash')?.55:1);   /* ART 균열에는 실이 그려져 있다 → 몸에 걸린 실은 가늘게만 */
    if(ta>.05){ const hd=PT(n,'head',fi,ux,c.FL,f)||[ux,c.FL-36], to=[[hd[0]-2,hd[1]+8],[ux-1,c.FL-20],[ux+2,c.FL-8]];
      to.forEach((q,i)=>{ const sx=rx-4+i*2, sy=c.FL-96+i*26, L=Math.hypot(q[0]-sx,q[1]-sy), nn=Math.max(8,Math.round(L)), amp=c.rm?0:(.4+1.4*ta)*Math.sin(c.now*44+i*2.1);
        for(let j=0;j<=nn;j++){ const u=j/nn, w=Math.sin(u*Math.PI)*amp, x=sx+(q[0]-sx)*u, y=sy+(q[1]-sy)*u+w;
          X.fillStyle=(j+Math.floor(c.now*30))%7===0?'rgba(220,190,255,'+ta.toFixed(2)+')':'rgba(150,80,240,'+(.9*ta).toFixed(2)+')'; X.fillRect(Math.round(x),Math.round(y),1,ta>.5&&!art?2:1); }
        if(K.has('fx_thread_taut')) c.put('fx_thread_taut',q[0],q[1],-1,null,ta); }); }
    /* 「내 평생이다!」: 맞닿은 자리에서 터지는 고리 · 불똥 */
    /* 「내 평생이다!」 빛줄기: 화면을 칠하지 않고 맞닿은 자리에서 가는 빛줄만 뻗는다(둘의 윤곽은 그대로 보인다) */
    if(now-(V.brkT||-9)<1.3&&!c.rm){ const e=(now-V.brkT)/1.3, L=30+90*Math.min(1,e*3);
      for(let j=0;j<14;j++){ const an=j/14*6.283+.13*(j%3), ll=L*(j%2?.6:1), aa=(1-e)*(j%2?.35:.6); X.fillStyle='rgba(255,226,170,'+aa.toFixed(2)+')';
        for(let q=6;q<ll;q+=1){ X.fillRect(Math.round(cx+Math.cos(an)*q),Math.round(cy+Math.sin(an)*q*.8),1,1); } } }
    if(now-(V.brkT||-9)<.7){ const e=(now-V.brkT)/.7, r=Math.round(4+e*70), nn=Math.max(20,r*3); X.fillStyle='rgba(255,220,160,'+(.9*(1-e)).toFixed(2)+')';
      for(let j=0;j<nn;j++){ const an=j/nn*6.283; X.fillRect(Math.round(cx+Math.cos(an)*r),Math.round(cy+Math.sin(an)*r*.7),1,1); }
      c.blot(X,'255,240,210',cx,cy,10+30*(1-e),.9*(1-e));
      if(!c.rm&&e<.15) for(let i=0;i<6;i++) K.part(cx+c.camX,cy,(K.rand()-.3)*160,(K.rand()-.6)*120,.7,K.rand()<.5?'#ffb347':'#fff0c8',2); }
    X.globalCompositeOperation='source-over';
    /* 끊긴 실(ART fx_thread_snap): 다시 밀어낼 때 · 실을 끊을 때 */
    if(K.has('fx_thread_snap')){ V.tsn=V.tsn.filter(q=>now-q.t<.4); for(const q of V.tsn) c.put('fx_thread_snap',q.dx!=null?cx+q.dx:c.sx(q.x),q.dx!=null?cy+q.dy:q.y,q.f,Math.min(4,Math.floor((now-q.t)*14))); }
    /* 끌려갈 때: 발이 미끄러진 자국 · 흙먼지 */
    if(G.drag){ X.fillStyle='rgba(20,14,22,.6)'; for(let i=0;i<10;i++) X.fillRect(Math.round(ux-4-i*2),c.FL+1,1,1);
      if(!c.rm&&K.rand()<.5) K.part(ux-4+c.camX,c.FL-1,30+K.rand()*30,-(K.rand()*20),.5,'#8a7a70',1); } };
  const ulanDraw=(X,c)=>{ const [n,fi,f]=pose(c), x=c.sx(V.ux)+(V.pose==='reach'&&G&&G.ph==='E'?Math.round(G.sH*5):0)+(now-V.hitT<.2&&V.pose==='push'?-2:0);
    if(n==='pair_lap'&&!K.has('pair_lap')){ c.put('ulan_lap',x,c.FL,1); c.put('ibel_lap',x-6,c.FL,1); return; }
    const k=V.pose==='down'||V.pose==='crawl'||V.pose==='lap'?0:V.pose==='kneel'?(chestHeld&&G&&G.ph==='A2'?clamp(G.cp/16,0,.8):0):clamp(V.heat,0,1);
    if(n==='clash_ulan'){ const tr=!c.rm&&(Math.abs(V.clv)>.55||G.drag)?Math.round(Math.sin(c.now*38)*.7):0; c.put(n,x+clFx()+tr,c.FL,f,fi); }
    else if(CLB()&&n!=='ulan_kneel_sword'&&now-V.swT>.26){ const xx=x+clFx(), ln=Math.round(V.clv*2.4), cut=c.FL-19;
      /* 허리 위 · 아래를 따로 그려 윗몸만 기울인다(앞 = 민다 · 뒤 = 끌린다) · 떨림은 맞섬이 셀수록 */
      const tr=!c.rm&&Math.abs(V.clv)>.55?Math.round(Math.sin(c.now*38)*.6):0;
      X.save(); X.beginPath(); X.rect(-50,cut,c.VW+100,200); X.clip(); hotPut(X,c,n,fi,xx,c.FL,f,k); X.restore();
      X.save(); X.beginPath(); X.rect(-50,-200,c.VW+100,cut+200); X.clip(); hotPut(X,c,n,fi,xx+ln+tr,c.FL,f,k); X.restore(); }
    else hotPut(X,c,n,fi,x+clFx(),c.FL,f,k);
    /* 이벨의 눈물: 울란의 뺨 위로 한 방울씩 */
    if(n==='pair_lap'&&V.tearT!=null){ const q=PT('pair_lap','tear',0,x,c.FL,1); if(q){ const e=(now-V.tearT)%2.2, kk=Math.min(1,e/.7);
      if(e<1.2){ X.fillStyle='rgba(210,228,255,'+(e<.9?.95:.95*(1-(e-.9)/.3)).toFixed(2)+')'; X.fillRect(Math.round(q[0]),Math.round(q[1]+kk*7),1,e<.7?1:2); }
      if(e>.7&&e<1.2){ X.globalCompositeOperation='lighter'; c.blot(X,'255,190,120',q[0],q[1]+8,6,.5*(1-(e-.7)/.5)); X.globalCompositeOperation='source-over'; } } }
    /* 끊긴 자리: 손가락 · 손목 · 팔꿈치에 불이 대신 들어찬다(작은 불꽃 · 바닥 위 손 자리에) */
    if(V.sev.length&&V.pose==='reach'){ const hp=PT(n,'hand',fi,x,c.FL,f); if(hp) V.sev.forEach((s,i)=>{ if(i<V.sev.length-1&&now-s.t>.6) return; const e=now-s.t, sp='ulan_sever_'+s.p, px=hp[0], py=hp[1]+3;   /* 끊긴 자리마다 불을 몸에 쌓아 두지 않는다(당기면 몸통에 붙은 얼룩으로 읽힌다) · 마지막 것만 손에 남는다 */
      if(e<.6&&K.has(sp)) c.put(sp,px,py,1,Math.floor(e*10)); else if(K.has('fx_hand_burn')) c.put('fx_hand_burn',px,py+6,1,null,.95);
      X.globalCompositeOperation='lighter'; c.blot(X,'255,160,60',px,py,5,.35); X.globalCompositeOperation='source-over'; }); }
    if(V.gs){ const e=now-V.gs.t, kk=Math.min(1,e/1.3), gx=lerp(V.gs.x0,V.gs.x1,1-(1-kk)*(1-kk)); if(gx>-60) c.put(K.has('prop_gs_melt')?'prop_gs_melt':'prop_gs',c.sx(gx),c.FL-2,-1,K.has('prop_gs_melt')?Math.max(0,3-Math.floor(e*2)):null); } };
  /* 불: 타는 기억은 울란의 몸에서 피어오르는 불(좋았던 날 = 크고 밝게 · 삼켜 온 날 = 낮고 오래) · 휘두를 때 검 끝 자리에서 불꽃이 튄다 */
  const flameDraw=(X,c)=>{ const f=V.fl; X.globalCompositeOperation='lighter'; const hp=heartOf(c);
    if(f&&G&&G.fl){ const left=clamp(G.fl.left/G.fl.dur,0,1), good=f.kind==='good', [n,fi,fc]=pose(c), x0=c.sx(V.ux), tq=PT(n,'tip',fi,x0,c.FL,fc), hq=PT(n,'hilt',fi,x0,c.FL,fc)||PT(n,'hand',fi,x0,c.FL,fc);
      const col=good?'255,170,60':'255,110,40', hot=good?'#ffe6a0':'#e0672a';
      if(tq&&hq){ /* 타는 기억은 날을 타고 오른다: 자루에서 검 끝까지 불빛 · 끝에서 불티 */ const L=Math.hypot(tq[0]-hq[0],tq[1]-hq[1]), m=Math.max(2,Math.round(L/6)), reach=.35+.65*left;
        for(let i=0;i<=m;i++){ const q=i/m*reach; c.blot(X,col,lerp(hq[0],tq[0],q),lerp(hq[1],tq[1],q),(good?7:5)*(1-q*.4),(good?.5:.38)*(1-q*.3)); }
        const ex=lerp(hq[0],tq[0],reach), ey=lerp(hq[1],tq[1],reach); c.blot(X,'255,236,190',ex,ey,good?5:3,.7);
        if(!c.rm) for(let i=0;i<(good?3:2);i++) if(K.rand()<.75){ const q=K.rand()*reach; K.part(lerp(hq[0],tq[0],q)+c.camX,lerp(hq[1],tq[1],q),(K.rand()-.5)*12,-20-K.rand()*28*(good?1.3:.8),.45+K.rand()*.4,K.rand()<.5?hot:'#ffb347',2); } }
      else { c.blot(X,col,hp[0]+6,hp[1]-2,(good?12:9)*(.6+.4*left),good?.45:.35); if(!c.rm&&K.rand()<.7) K.part(hp[0]+6+c.camX,hp[1],(K.rand()-.5)*10,-22-K.rand()*24,.5,hot,2); }
      c.blot(X,col,hp[0],hp[1],10,.18); }
    if(V.autoFl&&now-V.autoFl<1){ const e=now-V.autoFl; c.blot(X,'255,190,90',hp[0],hp[1],30*(1-e),.6*(1-e)); }
    /* 가슴에 댄 대검: 누르고 있는 만큼 날이 달아오른다 */
    if(G&&G.ph==='A2'&&V.pose==='kneel'){ const tot=G.chestL.reduce((a,b)=>a+b,0)+F.chest.tail, k=clamp(G.cp/tot,0,1), x=c.sx(V.ux), q=PT('ulan_kneel_sword','hilt',chestHeld?2:0,x,c.FL,1)||[x+4,c.FL-30];
      c.blot(X,'255,120,40',q[0],q[1],8+k*26,(chestHeld?.35:.15)+k*.4); if(chestHeld&&!c.rm&&K.rand()<.3+k) K.part(q[0]+c.camX+(K.rand()-.5)*6,q[1]-K.rand()*20,(K.rand()-.5)*8,-12-K.rand()*16,.8,'#ffb347',2); }
    /* 불이 붙은 몸(D 이후): 가슴에 불씨 하나 · 끊긴 자리마다 불(그림 덧칠은 hotPut) */
    if(V.lit>0&&V.pose!=='down'&&V.pose!=='lap'){ const p=.85+.15*Math.sin(c.now*6); c.blot(X,'255,120,40',hp[0],hp[1],14+V.lit*14,.24*V.lit*p); c.blot(X,'255,240,200',hp[0],hp[1],3+V.lit*3,.7*V.lit);
      if(G&&G.ph==='G'&&V.on&&!c.rm) for(let i=0;i<2;i++) K.part(hp[0]+c.camX,hp[1],40+K.rand()*60,(K.rand()-.5)*40,.5,i?'#fff4d8':'#ffb347',2); }
    X.globalCompositeOperation='source-over'; };
  /* 균열의 공격: 찢기 예고(울란 위로 세로 줄이 굵어진다 · 균열 쪽 경고 반짝임) · 내리찢기 · 실 바늘 */
  const attackDraw=(X,c)=>{ X.globalCompositeOperation='lighter'; const hp=heartOf(c), rx=c.sx(V.rx);
    const A=G&&G.ph==='B'?G.ra:null;
    if(A&&A.k!=='snip'&&A.hi<A.hit.length){ const T0=A.hit[A.hi], k=clamp(A.t/T0,0,1), x=Math.round(hp[0]+2), w=k<.45?1:k<.8?2:3, blink=!c.rm&&k>.8&&Math.floor(c.now*16)%2;
      X.fillStyle='rgba(190,150,255,'+(.18+.55*k)*(blink?1.4:1)+')'; X.fillRect(x-(w>>1),-140,w,c.FL+140);
      if(K.has('fx_tell')) c.put('fx_tell',rx-4,c.FL-110,1,Math.min(K.nfr('fx_tell')-1,Math.floor(k*K.nfr('fx_tell'))));
      /* 막 맞출 때: 가슴 앞 작은 금빛 문 */
      if(k>.72){ X.fillStyle='rgba(255,224,150,'+((k-.72)*2.4).toFixed(2)+')'; X.fillRect(x+5,hp[1]-14,1,24); } }
    if(V.cutX!=null&&now-V.cutX.t<.4){ const e=now-V.cutX.t, x=Math.round(c.sx(V.cutX.x)), y=Math.min(c.FL,e*1100), col=V.cutX.r==='parry'?'255,226,150':V.cutX.r==='block'?'230,220,255':'255,255,255';
      for(let yy=-120;yy<y;yy+=16) c.put('rift_tear',x,yy,1); X.fillStyle='rgba('+col+','+(1-e/.4).toFixed(2)+')'; X.fillRect(x-(V.cutX.r==='cut'?2:1),-140,V.cutX.r==='cut'?4:2,Math.round(y)+140); }
    if(A&&A.k==='snip'){ A.at.forEach((t0,i)=>{ if(A.done[i]) return; const st=t0-F.snip.fly, k=clamp((A.t-st)/F.snip.fly,0,1); if(A.t<st-.25) return;
        const x0=rx-6, y0=c.FL-96+((i*41)%70), x=lerp(x0,hp[0]+7,k), y=lerp(y0,hp[1]+((i%3)-1)*4,k)-Math.sin(k*Math.PI)*8, pre=A.t<st;
        /* 균열에서 늘어진 검은 실(보랏빛 반짝임) · 바늘 머리 */
        X.globalCompositeOperation='source-over'; const L=Math.max(1,Math.round(Math.hypot(x-x0,y-y0)));
        for(let j=0;j<=L;j++){ const q=j/L, sag=Math.sin(q*Math.PI)*(pre?6:3); X.fillStyle=(j+i*3)%6===0?'#9a6ae0':'#08040d'; X.fillRect(Math.round(lerp(x0,x,q)),Math.round(lerp(y0,y,q)+sag),1,(j%2)+1); }
        X.globalCompositeOperation='lighter'; c.blot(X,'170,110,255',x,y,7+k*5,.45+.35*k);
        if(!pre){ X.fillStyle='rgba(235,220,255,.95)'; X.fillRect(Math.round(x)-1,Math.round(y),3,1); X.fillRect(Math.round(x),Math.round(y)-1,1,3); X.fillRect(Math.round(x)+1,Math.round(y),2,1); }
        /* 닿기 직전: 가슴 앞 끊을 자리가 밝아진다 */
        if(k>.72){ const a=(k-.72)*3.5; X.fillStyle='rgba(255,236,190,'+Math.min(1,a).toFixed(2)+')'; X.fillRect(Math.round(hp[0]+7),Math.round(hp[1])-6,1,12); c.blot(X,'255,220,150',hp[0]+7,hp[1],6,.4*a); } }); }
    for(const s of V.snips){ const e=now-s.t; if(e<.3) c.put('rift_snip',c.sx(s.x),s.y,s.f,Math.floor(e*10)); if(e<.16&&s.ok){ X.fillStyle='rgba(255,255,255,'+(1-e/.16).toFixed(2)+')'; X.fillRect(Math.round(c.sx(s.x))-4,Math.round(s.y),9,1); } }
    V.snips=V.snips.filter(s=>now-s.t<.3);
    /* 받아치기 · 막기의 빛 */
    if(now-V.parT<.5){ const e=(now-V.parT)/.5; c.blot(X,'255,214,140',hp[0]+10,hp[1],20+40*e,.8*(1-e)); }
    if(now-V.blkT<.3){ const e=(now-V.blkT)/.3; c.blot(X,'210,200,255',hp[0]+8,hp[1],14+16*e,.5*(1-e)); }
    X.globalCompositeOperation='source-over'; };
  /* 불티: 천장에서 하나씩(D) 가슴으로 내려온다 · 가슴에 고리가 오므라든다(닿는 순간 받는다) · 받으면 몸 안에서 불길이 피어오른다 */
  const fallsDraw=(X,c)=>{ X.globalCompositeOperation='lighter'; const hp=heartOf(c);
    /* 컷신(fin_embers) 동안 천장에서 내려와 울란 둘레에 떠 있는 다섯 */
    if(V.hover>0){ const e=now-V.hovT; for(let i=0;i<4;i++){ if(V.falls.some(f=>f.i===i)||V.cross.some(f=>f.i===i)||(G&&G.ei>i)) continue;
        /* 하나씩(엇갈려) 천장에서 울란 머리 위 자리로 내려온다 · 내려오는 동안은 꼬리 그림(_fall) */
        const q=ceilPt(i), h=hovPt(i), k=clamp((e-i*.45)/1.8,0,1)*V.hover, ee=1-(1-k)*(1-k);
        if(k<=0){ continue; }
        const x=lerp(c.sx(q[0],.6),c.sx(h[0]),ee), y=lerp(q[1],h[1],ee)+(k>=1?Math.sin(c.now*1.6+i*1.3)*1.5:0);
        const mk=V.mark===i||(V.mark===9&&i<3), pul=mk?1+.6*Math.max(0,1-(now-V.markT)/1.2):1, fn=eSpr(i)+'_fall';
        X.globalCompositeOperation='source-over';
        if(k<1&&K.has(fn)) c.put(fn,x,y,1,null); else c.put(eSpr(i),x,y+(K.has(EMB[i][0])?0:4),1,null);
        X.globalCompositeOperation='lighter'; c.blot(X,EMB[i][1],x,y,(i===3?13:9)*pul,(i===3?.7:.45)*pul); } }
    for(const f of V.falls){ const k=clamp((now-f.t)/f.T,0,1), x0=c.sx(f.x0), y0=f.y0, ee=k*k, x=lerp(x0,hp[0],ee)+Math.sin(k*Math.PI)*(f.i%2?-14:14), y=lerp(y0,hp[1],ee);
      { const fn=eSpr(f.i)+'_fall'; X.globalCompositeOperation='source-over'; if(K.has(fn)) c.put(fn,x,y,1,null); else c.put(eSpr(f.i),x,y+(K.has(EMB[f.i][0])?0:4),1,null); X.globalCompositeOperation='lighter'; } c.blot(X,EMB[f.i][1],x,y,8+k*3,.4+.2*k);
      if(!c.rm&&K.rand()<.6) K.part(x+c.camX,y,(K.rand()-.5)*10,-6-K.rand()*10,.6,'rgb('+EMB[f.i][1]+')',2);
      /* 고리: 가슴 둘레에서 오므라든다(닿을 때 가장 작고 밝다) */
      const r=Math.max(2,Math.round(4+(1-k)*26)), a=.25+.7*k, n=Math.max(12,r*3);
      X.fillStyle='rgba('+EMB[f.i][1]+','+a.toFixed(2)+')'; for(let j=0;j<n;j++){ const an=j/n*6.283; X.fillRect(Math.round(hp[0]+Math.cos(an)*r),Math.round(hp[1]+Math.sin(an)*r),1,1); }
      if(k>.86){ X.fillStyle='rgba(255,255,255,'+((k-.86)*5).toFixed(2)+')'; X.fillRect(Math.round(hp[0])-1,Math.round(hp[1])-1,3,3); } }
    for(const f of V.cross){ const e=now-f.t; if(e>1.2) continue; if(K.has('fx_ember_cross')) c.put('fx_ember_cross',hp[0],hp[1]+18,1,Math.min(K.nfr('fx_ember_cross')-1,Math.floor(e*14)),f.ok?1:.75);
      else { const kk=e/1.2; c.blot(X,EMB[f.i][1],hp[0],hp[1]-kk*30,10+(f.ok?24:14)*(1-kk),(f.ok?.9:.6)*(1-kk)); c.blot(X,'255,250,235',hp[0],hp[1],(f.ok?12:7)*(1-kk),.9*(1-kk)); }
      /* 바깥으로 퍼지는 고리 하나 */
      if(e<.5){ const r=Math.round(6+e*90), n=Math.max(16,r*2); X.fillStyle='rgba('+EMB[f.i][1]+','+(.8*(1-e/.5)).toFixed(2)+')'; for(let j=0;j<n;j++){ const an=j/n*6.283; X.fillRect(Math.round(hp[0]+Math.cos(an)*r),Math.round(hp[1]+Math.sin(an)*r*.8),1,1); } } }
    V.cross=V.cross.filter(f=>now-f.t<1.3);
    X.globalCompositeOperation='source-over'; };
  /* 북극성: 굴 저 끝 구멍 */
  const holeDraw=(X,c)=>{ if(V.star<=.01&&!(G&&['F','F2','Gp','G'].includes(G.ph))) return; const x=Math.round(c.VW*HOLE_X), a=Math.max(V.star,.15);
    if(K.has('hole')) c.put('hole',x,HOLE_Y+13,1,null,V.star>.05?.3:Math.min(.7,.3+a*.5));
    if(V.star>.05){ X.globalCompositeOperation='lighter'; c.blot(X,'200,220,255',x,HOLE_Y,14+10*V.star,.35*V.star);
      /* 북극성: 흰 심 + 네 갈래 빛살(위아래가 길다) · 반짝임은 길이로만 */
      const tw=c.rm?1:.85+.15*Math.sin(c.now*3.1), L=[[0,-1,9],[0,1,9],[-1,0,6],[1,0,6]];
      for(const [dx,dy,n0] of L){ const n=Math.round(n0*tw*Math.min(1,V.star*1.4)); for(let j=2;j<=n;j++){ X.fillStyle='rgba(235,242,255,'+(V.star*(1-j/(n+1))).toFixed(2)+')'; X.fillRect(x+dx*j,HOLE_Y+dy*j,1,1); } }
      X.fillStyle='rgba(220,232,255,'+(.8*V.star).toFixed(2)+')'; X.fillRect(x-1,HOLE_Y-1,3,3); X.fillStyle='rgba(255,255,255,'+V.star.toFixed(2)+')'; X.fillRect(x,HOLE_Y,1,1);
      for(const [dx,dy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){ X.fillStyle='rgba(200,215,255,'+(.45*V.star).toFixed(2)+')'; X.fillRect(x+dx*2,HOLE_Y+dy*2,1,1); }
      X.globalCompositeOperation='source-over'; } };
  const bgDraw=(X,c)=>{ const dt=Math.min(.05,c.dt||0); now+=dt;
    /* 부드럽게 따라간다 */
    const ek=Math.min(1,dt*(c.rm?12:5)); V.ux=lerp(V.ux,V.uxT,ek); V.ib=lerp(V.ib,V.ibT,Math.min(1,dt*1.6)); V.rx=lerp(V.rx,V.rxT,Math.min(1,dt*3)); V.ry=lerp(V.ry,V.ryT,Math.min(1,dt*2));
    V.dk=lerp(V.dk,V.dkT,Math.min(1,dt*1.5)); V.ceil=lerp(V.ceil,V.ceilT,Math.min(1,dt*.8)); V.star=lerp(V.star,V.starT,Math.min(1,dt*.7)); V.rshake=Math.max(0,V.rshake-dt*.6); V.rrec=Math.max(0,V.rrec-dt*.8);
    if(V.pose==='throw'&&now-V.throwT>.5) V.pose=G&&G.ph==='B'?'bare':'burn';
    { const want=V.pose==='down'||V.pose==='lap'||V.pose==='crawl'?0:G&&G.ph==='B'?(G.fl?(G.fl.kind==='good'?1:.75):.45):V.lit>0?.55+.45*V.lit:0; V.heat=lerp(V.heat,Math.max(want,now-V.swT<.15?1:0),Math.min(1,dt*6)); }
    if(V.ipose==='brace') V.ibT=V.uxT-12;
    K.ibel(V.ib);
    back(X,c); ceiling(X,c); holeDraw(X,c); riftDraw(X,c); ibelDraw(X,c); ulanDraw(X,c);
    /* 어둠: 횃불 · 이벨 · 울란의 불 · 균열 · 구멍 자리를 뚫는다 */
    const hp=heartOf(c), fk=V.fl?(V.fl.kind==='good'?1:.6):0, holes=[];
    for(const t of [22,232,390]) holes.push([c.sx(t,.7),70,44,.85]);
    holes.push([c.sx(V.ib),c.FL-20,26+V.climb*5,.55+V.climb*.05]); holes.push([hp[0],hp[1],26+V.lit*30+fk*34+V.heat*8,.55+.3*Math.max(V.lit,fk)]); for(const f of V.falls) holes.push([lerp(c.sx(f.x0),hp[0],clamp((now-f.t)/f.T,0,1)),lerp(f.y0,hp[1],clamp((now-f.t)/f.T,0,1)),18,.5]);
    if(V.rk!=='none') holes.push([c.sx(V.rx),V.rk==='small'?V.ry:c.FL-70,V.rk==='small'?22:40,.45]);
    if(V.star>.05) holes.push([c.VW*HOLE_X,HOLE_Y,30,.7*V.star]); if(V.ceil>.05) for(let i=0;i<5;i++){ const q=ceilPt(i); holes.push([c.sx(q[0],.6),q[1],14,.5*V.ceil]); }
    darkness(X,c,V.dk,holes);
    flameDraw(X,c); clashDraw(X,c); attackDraw(X,c); fallsDraw(X,c); ghostDraw(X,c);
    /* 균열의 보랏빛 · 마흔 번째 뒤 가장자리 떨림 */
    if(V.rk==='tall'){ X.globalCompositeOperation='lighter'; c.blot(X,'120,50,220',c.sx(V.rx),c.FL-70,30+(G&&G.forty?10*Math.abs(Math.sin(c.now*20)):0),.18); X.globalCompositeOperation='source-over'; } };
  const bgFore=(X,c)=>{ if(V.ash&&UI.jySpr&&UI.jySpr.part) UI.jySpr.part.ash(X,c,c.rm?24:70); };
  K.bg('fin6',{w:400,draw:bgDraw,fore:bgFore}); K.bg('fin6_ash',{w:400,draw:bgDraw,fore:bgFore});

  /* ── 대본 표시(f6_*) · 볼 자리 ── */
  const FIG={f6_ulan:()=>[V.ux+(V.pose==='crawl'?-10:4),V.pose==='crawl'||V.pose==='down'?K.FL-12:K.FL-30,1], f6_ibel:()=>[V.ib,K.FL-16,1], f6_heart:()=>[V.ux+2,K.FL-34,1], f6_up:()=>[V.ux+14,K.FL-70,1], f6_clash:()=>[V.ux+34+clFx(),K.FL-12,1], f6_hit:()=>V.cw?[V.cw[0],V.cw[1],1]:[V.ux+40,K.FL-19,1], f6_gather:()=>[V.ux+2,K.FL-48,1],
    f6_rift:()=>[V.rx,V.rk==='small'?V.ry:K.FL-80,1], f6_ceil:()=>[V.ux+30,34,1], f6_hole:()=>[K.VW*HOLE_X,HOLE_Y,0], f6_lap:()=>[V.ux-4,K.FL-10,1]};
  for(const k in FIG) K.at(k,FIG[k]);
  const BEATS={
    f6_open:()=>{ reset(); V.pose='down'; V.ux=V.uxT=150; V.rk='small'; V.rx=V.rxT=300; V.ry=V.ryT=66; V.dk=V.dkT=.78; K.cam.bounds(400); K.cam.set(200); },
    f6_rift_move:()=>{ V.rxT=F.A.rx0; V.ryT=K.FL-44; K.sfx('jyTremble',1); },
    f6_crawl:()=>{ V.pose='crawl'; K.sfx('jyStepStone'); },
    f6_sword_chest:()=>{ V.pose='kneel'; V.uxT=F.A.to; K.sfx('jyTouch'); },
    f6_ignite:()=>{ V.pose='burn'; V.lit=1; V.dkT=.35; V.igT=now; K.sfx('jyIgnite',1); fl(.3,'gold'); K.shake(3,.5,0,1); K.vib(.4,.8,500); ly({desp:.7,forge:1,company:0,star:0},.4);
      for(let i=0;i<40;i++){ const a=i/40*6.28; K.part(V.ux+Math.cos(a)*6,K.FL-28,Math.cos(a)*70,Math.sin(a)*40,.7,i%2?'#ffd27a':'#ff7a1a',1); } },
    f6_bright:()=>{ V.dkT=.08; fl(.25,'gold'); K.sfx('jyBurnLong'); },
    f6_tear_open:()=>{ V.rk='tall'; V.rxT=V.uxT+40; K.sfx('jyTear',1); K.shake(4,.4,0,1); fl(.22,'violet'); K.vib(.6,.4,300); },
    f6_drag:()=>{ V.gs=null; /* 던진 대검은 이제 이벨이 끈다(바닥에 하나 더 남지 않게) */ V.ipose='drag'; V.ib=Math.min(V.ib,V.ux-150); V.ibT=V.ux-26; K.sfxPan('jyDrag',1); },
    f6_brace:()=>{ V.ipose='brace'; V.ib=V.ibT=V.ux-12; K.sfx('jyThud'); },
    f6_ceiling:()=>{ V.ceilT=1; V.dkT=.5; K.sfx('jyStars'); ly({desp:.4,forge:.5,company:.25,star:0},2); },
    /* 천장의 다섯이 하나둘 내려와 울란 둘레에 머문다 · 표시(사수 · 창술사 · 방패잡이 = 9 · 가장 작고 밝은 것 = 3) */
    f6_stars_down:()=>{ V.hover=1; V.hovT=now; K.sfx('jyEmberFall',0); ly({desp:.3,forge:.5,company:.5,star:0},3); },
    f6_mark3:()=>{ V.mark=9; V.markT=now; K.sfx('jyEmber'); },
    f6_mark_fei:()=>{ V.mark=3; V.markT=now; K.sfx('jyEmber'); K.layer('fei',.8,1.5); },
    f6_kindle:()=>{ V.lit=Math.max(V.lit,.8); V.heat=1; K.sfx('jyHeart'); ly({desp:.1,forge:.8,company:.9,star:0},2); },
    f6_hush:()=>{ V.hush=1; ly({desp:0,forge:0,company:0,star:0},.3); K.duck(.05,3); },
    f6_hole:()=>{ V.starT=1; },
    f6_shake:()=>{ V.rshake=2; K.shake(2,.8,1,0); K.sfx('jyTremble',1); },
    f6_answer:()=>{ V.lit=1; ly({desp:.15,forge:.6,company:.6,star:.8},2); fl(.25); },
    f6_close:()=>{ V.rk='close'; V.rw=.7; V.closeT=now; V.white=0; fl(.25,'gold'); K.shake(5,.8,0,1); K.vib(.8,1,900); V.push=0; V.on=0; },
    f6_ash:()=>{ V.climb=0; V.sev=[]; V.ash=1; V.pose='down'; V.lit=0; V.dkT=.45; V.fl=null; },
    f6_end:()=>{ V.sev=[]; V.hover=0; V.falls=[]; V.climb=0; V.ash=1; V.rk='scar'; V.pose='down'; V.lit=0; V.dk=V.dkT=.45; V.fl=null; V.star=V.starT=1; V.ceil=V.ceilT=0; V.push=0; if(V.uxT<200) V.ux=V.uxT=UX(12); V.ib=V.ibT=V.ux-90; V.ipose='sit'; V.rx=V.rxT=V.ux+40; K.cam.bounds(400); K.cam.set(V.ux); },
    f6_lap:()=>{ V.pose='lap'; V.ipose='lap'; V.dkT=.28; },
    f6_tear_drop:()=>{ V.tearT=now; K.sfx('jyTear2'); K.duck(.1,4); }
  };
  for(let j=0;j<3;j++) BEATS['f6_auto'+j]=()=>{ V.autoFl=now; K.sfx('jyBurnGood'); K.shake(1,.2,1,0); };
  for(const k in BEATS) K.beat(k,BEATS[k]);

  /* ── 사건 → 그림 · 소리 · 카메라 ── */
  const fl=(a,c)=>K.cut({cut:'flash',a,c:c||'white'});
  const camZ=(z,t,at)=>{ V.cz=z; if(z!==BZ) V.beatT=now; K.cut({cut:'cam',at:at||'f6_ulan',z,t:t==null?.6:t}); };
  /* ── 길항(B)의 겹: 자르기 예고선 · 맞섬 가장자리 · 조작 표시 · 흘러가는 기억(#jy-f6fx) · 고르기 카드(#jy-f6pick) ── 모양은 ui/janyeol-final.css */
  const $v=()=>document.getElementById('jy-view');
  let FX=null;
  const fxUi=()=>{ const v=$v(); if(!v) return null; if(FX&&FX.root.isConnected) return FX;
    const root=document.createElement('div'); root.id='jy-f6fx'; root.className='f6fx'; root.setAttribute('aria-hidden','true');
    root.innerHTML=UI.h`<i class="f6vig"></i><i class="f6tl"></i><i class="f6tl b"></i><p class="f6pr" hidden></p><div class="f6flow"></div>`;
    v.appendChild(root);
    const pk=document.createElement('div'); pk.id='jy-f6pick'; pk.className='f6pick'; pk.hidden=true; v.appendChild(pk);
    FX={root,vig:root.querySelector('.f6vig'),tl:root.querySelectorAll('.f6tl'),pr:root.querySelector('.f6pr'),flow:root.querySelector('.f6flow'),pick:pk,prK:'',pkK:'',tlK:''}; return FX; };
  const fxOff=()=>{ if(!FX) return; FX.root.remove(); FX.pick.remove(); FX=null; };
  const touchDev=()=>{ const j=document.getElementById('jyv'); return !!(j&&j.classList.contains('touch')); };
  /* 짧은 조작 표시(패널 위에서도 보이게 화면 아래 가운데): k = 같은 표시면 다시 그리지 않는다 */
  const prompt=(k,html)=>{ const X=fxUi(); if(!X) return; if(k===X.prK) return; X.prK=k; X.pr.hidden=!k; X.pr.className='f6pr'+(k?' '+k.split('|')[0]:''); if(k) X.pr.innerHTML=UI.h`${html}`; else X.pr.textContent=''; };
  /* 고르기: 칸 셋(0 좋았던 날 · 1 선명한 기억 · 2 삼켜 온 날) */
  const PKN=['좋았던 날','선명한 기억','삼켜 온 날'], PKD=['짧게 · 세게 민다','더 세게 민다','오래 · 잘려도 반만 깎인다'], PKC=['good','vivid','held'];
  const pickShow=P=>{ const X=fxUi(); if(!X) return; const k=P?P.opts.join('|')+'|'+P.def+'|'+touchDev():''; if(k===X.pkK) return; X.pkK=k; X.pick.hidden=!P;
    if(!P){ X.pick.textContent=''; return; }     X.pick.innerHTML=UI.h`<p class="f6pick-t">${'태울 기억'}</p><div class="f6pick-row">${P.opts.map((id,i)=>{ const m=MEM(id); return h`<button type="button" class="${'f6pc '+PKC[i]+(i===P.def?' def':'')}" data-f6p="${String(i)}" ${id?'':UI.raw('disabled')}><kbd class="f6k">${touchDev()?'':['←','↑','→'][i]}</kbd><em>${PKN[i]}</em><b>${m?m.t:'—'}</b><small>${id?PKD[i]:''}</small></button>`; })}</div>`; };
  /* 마흔 번째 뒤: 탄 기억이 화면을 가로질러 흘러가며 탄다 */
  const flowAdd=id=>{ const X=fxUi(), m=MEM(id); if(!X||!m||K.rm()) return; const el=document.createElement('i'); el.className='f6fl '+(MF.kindOf(G?G.o:{},id)==='good'?'good':'held'); el.textContent=m.t; el.style.setProperty('--y',String(18+Math.round(K.hsh(V.flowN=(V.flowN||0)+1,7)*48))+'%');
    X.flow.appendChild(el); setTimeout(()=>el.remove(),2300); };
  /* 자르기 예고선: 예고가 오는 동안 굵어지고 끝에서 깜빡인다 · 맞는 순간 결과 빛깔로 바뀌며 사라진다 */
  const tlAng=n=>-(28+Math.round(K.hsh(n,41)*30))*(n%2?-1:1);
  const tellDraw=()=>{ const X=fxUi(); if(!X||!G) return; const A=G.ph==='B'?G.ra:null, el=X.tl[0], fade=X.tl[1];
    if(A&&A.hi<A.hit.length){ const T0=A.hit[A.hi], st=A.hi?A.hit[A.hi-1]:0, k=clamp((A.t-st)/Math.max(.05,T0-st),0,1), key=G.rn+'.'+A.hi;
      if(X.tlK!==key){ X.tlK=key; el.style.setProperty('--a',tlAng(G.rn*3+A.hi)+'deg'); }
      el.className='f6tl on'+(k>.72&&!K.rm()?' blink':'')+(T0-A.t<=F.tear.perfect?' hot':''); el.style.setProperty('--w',(1+k*4).toFixed(2)); el.style.setProperty('--e',(.25+.75*k).toFixed(2)); }
    else if(el.className!=='f6tl'){ el.className='f6tl'; X.tlK=''; }
    void fade; };
  const tellHit=r=>{ const X=fxUi(); if(!X) return; const el=X.tl[1]; el.style.setProperty('--a',X.tl[0].style.getPropertyValue('--a')||'-40deg'); el.className='f6tl b'; void el.offsetWidth; el.className='f6tl b '+r; };
  /* 맞섬 가장자리: 끌릴수록 보라가 화면 가를 먹고 · 밀수록 아래에서 불빛이 오른다 */
  const vigDraw=()=>{ const X=fxUi(); if(!X||!G) return; const on=G.ph==='B'&&!G.endB, A=G.ra, tk=on&&A&&A.hi<A.hit.length?clamp(A.t/A.hit[A.hi],0,1):0;
    const pv=on?clamp(Math.max(0,-V.clv)*.9+tk*.35+(G.drag?.25:0),0,1):0, pw=on?clamp(Math.max(0,V.clv)*.8+(G.pushing?.15:0)+(G.forty?.3:0),0,1):0;
    X.vig.style.setProperty('--pv',pv.toFixed(2)); X.vig.style.setProperty('--pw',pw.toFixed(2)); };

  /* ── 카메라 셋(CAMD): 상태가 고른다 · 한 번 고르면 0.5초는 둔다(끌려가는 눈은 바로) ── */
  const hasF=(id,f)=>{ const S0=UI.jySpr&&UI.jySpr.S&&UI.jySpr.S[id]; return !!(S0&&Array.isArray(S0.fn)&&S0.fn.includes(f)); };
  const CAMD={id:'',f:'',t:-9,zt:-9,pushOn:-9};
  /* 균열 시점에서 당길 때 화면 가운데에 둘 자리(그림 칸 · 얼굴과 주먹 사이): 그림에 점 aim이 있으면 그것 */
  const POVAT=(()=>{ const S0=UI.jySpr&&UI.jySpr.S&&UI.jySpr.S.cu_hero, q=S0&&S0.pt&&S0.pt.aim; return Array.isArray(q)&&q.length>=2?[+q[0]||470,+q[1]||120]:[470,120]; })();
  const shot=(id,f,tr)=>{ if(!id){ if(CAMD.id){ K.cut({cut:'cu',k:''}); CAMD.id=''; CAMD.f=''; CAMD.t=now; } return; }
    if(f&&!hasF(id,f)) f=null;
    if(CAMD.id===id){ if(f&&CAMD.f!==f){ CAMD.f=f; K.cut({cut:'cu',f}); } return; }
    K.cut({cut:'cu',k:id,f:f||undefined,tr:tr||'cut'}); CAMD.id=id; CAMD.f=f||''; CAMD.t=now; CAMD.zt=-9; };
  const camLost=()=>{ CAMD.id='?'; CAMD.f=''; };
  const direct=()=>{ if(!G||K.mode!=='scene'||busy||Q.length) return;
    const B=G.ph==='B'&&!G.endB&&!(G.lookW>0)&&!G.looking;
    if(!B){ if(CAMD.id) shot(''); return; }
    const pov=K.has('cu_hero')?'cu_hero':null, cl=K.has('cu_clash')?'cu_clash':null, eye=K.has('cu_clash_eye')?'cu_clash_eye':null;
    if(!cl&&!pov){ return; }
    let id=null, f=null;
    if(G.pushing&&CAMD.pushOn<0) CAMD.pushOn=now; if(!G.pushing) CAMD.pushOn=-9;
    const pushing=G.pushing&&now-CAMD.pushOn>(G.forty?.1:.4);
    if(G.drag&&!G.forty){ if(eye){ id=eye; } else { id=cl||pov; f='drag'; } }
    else if(pushing&&pov){ id=pov; f=G.forty||now-V.parT<.5||G.stag>0?'flare':Math.floor(now*5)%2?'b':'a'; }
    else { id=cl||pov; f=CLF(); if(id===pov) f='a'; }
    if(id!==CAMD.id&&CAMD.id&&CAMD.id!=='?'&&now-CAMD.t<.5&&id!==eye) return;
    shot(id,f);
    /* 균열 시점: 밀어붙일수록 울란이 렌즈 쪽으로 다가온다(근접 밀기를 끊이지 않게 이어 건다) */
    if(CAMD.id===pov&&now-CAMD.zt>.22){ CAMD.zt=now; const z=K.rm()?0:.06+.3*Math.max(0,V.clv)+(G.forty?.12:0); K.cut({cut:'cpush',z:Math.round(z*100)/100,at:POVAT,t:.45}); }
    else if(CAMD.id===cl&&now-CAMD.zt>.3){ CAMD.zt=now; const z=K.rm()?0:.06+.22*Math.abs(V.clv); K.cut({cut:'cpush',z:Math.round(z*100)/100,t:.5}); } };
  /* 조작 표시: 패널 위에서도 보이는 한 줄(처음 몇 번 · 틀린 뒤 · 멈춰 있을 때만) */
  let strikes=0, missN=0, lastMiss=-9;
  const promptTick=()=>{ if(!G||K.mode!=='scene'||busy||Q.length){ prompt(''); return; } const ph=G.ph, tch=touchDev();
    const push=tch?h`화면을 누르고 있으면 <b>민다</b>`:h`${K.gk('atk')} 누르고 있으면 <b>민다</b>`;
    if(ph==='B'&&!G.endB&&!(G.lookW>0)){ const A=G.ra;
      if(G.pick){ prompt(''); return; }
      if(A&&A.hi<A.hit.length&&(strikes<4||now-lastMiss<6||G.fails>0)){ const hot=A.hit[A.hi]-A.t<=F.tear.perfect; prompt('grd|'+(hot?1:0),h`${K.gk('grd')} <b>${hot?'지금!':'받아낸다'}</b>`); return; }
      if(G.forty&&!G.pushing&&G.idleT>.6){ prompt('push|f',push); return; }
      if(G.fl&&!G.pushing&&!G.brace&&!A&&G.idleT>1.2){ prompt('push|n',push); return; }
      prompt(''); return; }
    if(ph==='D'&&G.eF&&G.eA>=F.ember.fall-F.ember.win&&G.ei<5){ prompt('emb',tch?h`화면을 눌러 <b>함께 민다</b>`:h`${K.gk('atk')} <b>함께 민다</b>`); return; }
    prompt(''); };
  /* 터치: 길항 · 마지막 밀기 · 가슴에 대기 동안 화면 아무 데나 누르고 있으면 공격을 누르고 있는 것과 같다 */
  let tHold=0, tTap=0;
  const tHoldOk=()=>!!(G&&K.mode==='scene'&&['A2','B','D','G'].includes(G.ph));
  const onDown=e=>{ if(!G||e.pointerType==='mouse') return; const t=e.target;
    const pc=t&&t.closest&&t.closest('#jy-f6pick [data-f6p]'); if(pc){ e.preventDefault(); if(G.pick&&!pc.disabled){ V.pickTap=+pc.dataset.f6p; } return; }
    if(!t||!t.closest||!t.closest('#jy-stage')||t.closest('button,[data-jyb],a,input,#jy-pad,#jy-cbar')) return; if(!tHoldOk()) return; tHold=1; tTap=1; };
  const onUp=()=>{ tHold=0; };
  document.addEventListener('pointerdown',onDown,true);
  for(const n of ['pointerup','pointercancel']) document.addEventListener(n,onUp,true);
  document.addEventListener('click',e=>{ const pc=e.target&&e.target.closest&&e.target.closest('#jy-f6pick [data-f6p]'); if(pc&&G&&G.pick&&!pc.disabled) V.pickTap=+pc.dataset.f6p; });
  /* 불티의 몸짓: 건너온 단원이 제 동작으로 함께 민다(유령빛 실루엣 · 울란 등 뒤에서 균열 쪽으로) */
  const GHO=[['yor_shoot','255,196,96'],['mira_thrust','255,140,80'],['dorn_bash','236,150,90'],['fei_warm','255,248,220'],['boss_free','224,90,50']];
  const ghostDraw=(X,c)=>{ if(!V.ghost||!V.ghost.length) return; V.ghost=V.ghost.filter(g=>now-g.t<1.4);
    for(const g of V.ghost){ const e=(now-g.t)/1.4, q=GHO[g.i]; if(!q||!K.has(q[0])) continue; const n=q[0], fr=Math.max(1,K.nfr(n)), fi=Math.min(fr-1,Math.floor(e*fr*1.6)), x=c.sx(V.ux)-18+Math.round(e*26)+g.i*3, a=(e<.15?e/.15:1-(e-.15)/.85)*.85;
      X.globalCompositeOperation='lighter'; silPut(X,n,fi,q[1],x,c.FL,1,a*.55,-1,0); silPut(X,n,fi,'255,250,235',x,c.FL,1,a*.35,0,0); c.blot(X,q[1],x+6,c.FL-30,26,a*.35); X.globalCompositeOperation='source-over'; } };
  const ev=e=>{ const k=e.k;
    if(k==='play'){ Q.push(e); return; }
    if(k==='crawl'){ V.uxT=e.x; V.pf++; K.sfx('jyStepStone'); K.shake(1,.12,-1,0); return; }
    if(k==='early'){ V.earlyT=now; return; }
    if(k==='hold'){ chestHeld=e.on; if(!e.on&&G&&G.ci<G.chestL.length-1){ const L=T('fin_chest_hold'); if(L.length){ say1(L[chestW%L.length]); chestW++; } } else if(e.on) K.sfx('jyTouch'); return; }
    if(k==='chest'){ const l=T('fin_chest').filter(x=>x&&x.t)[e.i]; say1(l,'f6c'); return; }
    if(k==='ignite'){ V.pose='burn'; V.lit=1; return; }
    if(k==='ck'){ K.ck({f6:'B'}); return; }
    /* 가르치기: 조작 정보는 위의 안내 띠로만(이벨은 말리는 말만 한다) */
    if(k==='teach'){ if(e.st==='b'&&!said.tB&&K.tip){ said.tB=1; K.tip(touchDev()?'화면을 누르고 있으면 민다 · 자르기가 오면 받아내기':'공격을 누르고 있으면 민다 · 자르기가 오면 받아내기',3.2,'f6tB2'); } return; }
    if(k==='phase'){ if(e.i>0){ K.sfx('jyTremble',1); K.shake(3,.5,0,1); V.rshake=1.6; K.cut({cut:'light',c:'violet',at:'f6_rift',a:.5,in:.1,hold:.2,out:.9}); } return; }
    if(k==='rtell'){ V.rt=now; if(e.a==='snip') K.sfx('jyThreadDrop'); else { K.sfx('jyWarn'); if(!said.tT&&K.tip){ said.tT=1; } } hudKey=''; return; }
    if(k==='thread'){ return; }
    if(k==='brace'){ V.brT=now; K.sfx('jyResist'); return; }
    if(k==='swing'){ V.swT=now; V.swN++; V.hitT=now; V.rrec=Math.min(1.2,V.rrec+.35*(e.stag?1.6:1)); K.sfx(e.kind==='good'||e.stag?'jyHeavy':'jySweep'); K.shake(e.stag?3:e.kind==='good'?2:1,.14,1,0); K.vib(.3,.4,50);
      const hp=[V.rx-16,K.FL-40-((V.swN*13)%30)]; if(!K.rm()) for(let i=0;i<(e.stag?14:e.kind==='good'?9:5);i++) K.part(hp[0]+(K.rand()-.5)*6,hp[1]+(K.rand()-.5)*10,30+K.rand()*60,(K.rand()-.6)*50,.35+K.rand()*.3,e.kind==='good'||e.stag?(i%2?'#fff0c8':'#ffb347'):'#e0672a',1);
      if(e.stag) K.hitstop(3); return; }
    if(k==='whiff'){ V.swT=now; K.sfx('jyFizzle'); return; }
    if(k==='rhit'){ V.cutX={x:V.ux+2,t:now,r:e.r}; strikes++; tellHit(e.r); if(e.r==='cut'||e.r==='miss') lastMiss=now;
      if(e.r==='parry'){ V.parT=now; V.rrec=1.6; K.sfx('jyParry'); K.sfx('jyRiftCut',1); K.hitstop(8,.5,.35); K.shake(4,.35,1,0); K.vib(.8,.6,160); K.cut({cut:'light',c:'gold',at:'f6_hit',a:.5,r:44,in:.04,hold:.1,out:.6});
        if(!K.rm()) for(let i=0;i<26;i++){ const a=(i/26)*6.28; K.part(V.ux+8,K.FL-30,Math.cos(a)*90,Math.sin(a)*70,.5,i%2?'#fff4d8':'#ffd27a',1); } }
      else if(e.r==='block'){ V.blkT=now; K.sfx('jyShield'); K.hitstop(4); K.shake(2,.2,-1,0); }
      else { V.hitT=now; K.sfx('jyTear',1); K.hitstop(4); K.shake(4,.3,-1,1); K.vib(.6,.4,200); fl(.14,'violet'); cutN++; if(e.r==='cut'&&cutN%2===1){ const L=T('fin_cut'); say1(L[Math.floor(cutN/2)%L.length],'heat_f6'); } }
      hudKey=''; return; }
    if(k==='stag'){ if(e.on){ V.stagT=now; K.sfx('jyRecoil'); if(!said.tS&&K.tip){ said.tS=1; K.tip('비틀거린다 · 지금 밀면 두 배',2.5,'f6tS2'); } } hudKey=''; return; }
    if(k==='snipCut'){ V.tsn.push({dx:-6-K.rand()*8,dy:-8+K.rand()*10,f:K.rand()<.5?1:-1,t:now}); V.snips.push({x:V.ux+8+K.rand()*6,y:K.FL-30-K.rand()*10,f:K.rand()<.5?1:-1,t:now,ok:1}); K.sfx('jySnip',1); K.hitstop(2); return; }
    if(k==='snip'){ V.snips.push({x:V.ux+4,y:K.FL-28,f:1,t:now}); V.hitT=now; K.sfx('jyRiftCut'); K.shake(1,.12,-1,0); return; }
    /* 마흔 번째 자르기: 소리가 멎고 → 균열 가장자리가 가늘게 떨린다(cu_clash_edge) → 균열 시점에서 「내 평생이다!」 */
    if(k==='forty'){ V.holdCam=now+1.1; K.cut({cut:'music',k:'silence',t:.9}); K.cut({cut:'slow',k:.3,t:1}); K.sfx('jyTremble',0);
      if(K.has('cu_clash_edge')){ shot('cu_clash_edge',null,'cut'); K.cut({cut:'cpush',z:.25,t:1}); } else if(K.has('cu_clash')) shot('cu_clash','hold','cut'); return; }
    if(k==='line'&&e.key==='fin_40'&&!said.f40){ said.f40=1; setTimeout(()=>{ if(!G) return; V.holdCam=now+.9; if(K.has('cu_hero')){ shot('cu_hero','flare','cut'); K.cut({cut:'cpush',z:.3,at:POVAT,t:.8}); } K.cut({cut:'music',k:'swell',t:2.5}); ev({k:'line',key:'fin_40'}); },K.rm()?300:900); return; }
    if(k==='line'){ if(e.key==='fin_40'){ { const L4=T('fin_40').filter(x=>x&&x.t), b4=L4.find(x=>x.t==='내 평생이다!')||L4.find(x=>x.s==='울란'); big(b4?b4.t:'','roar'); } fortyT=now; V.brkT=now; K.tempo(96); K.shake(4,.6,1,0);
        K.cut({cut:'slow',k:.4,t:1.1}); K.cut({cut:'light',c:'ember',at:'f6_hit',a:.45,r:46,in:.06,hold:.4,out:1.1}); if(!K.has('cu_clash')){ camZ(2.6,.25,'f6_clash'); setTimeout(()=>{ if(G&&G.ph==='B') camZ(BZ,.9,'f6_clash'); },1300); } fl(.3,'gold'); K.vib(.9,1,600); }
      if(e.key==='fin_bottomless') K.cut({cut:'light',c:'violet',at:'f6_rift',a:.4,hold:.3,out:1});
      K.say(T(e.key),e.key==='fin_throw'?'f6t':'f6'); return; }
    if(k==='pick'){ V.pickT=now; pickShow(G&&G.pick); K.cut({cut:'slow',k:.22,t:F.pick.T/.22+.5}); K.sfx('jyTouch'); K.duck(.5,1.2); return; }
    if(k==='picked'){ pickShow(null); K.cut({cut:'slow',k:1,t:.1}); return; }
    if(k==='push'){ if(e.on){ V.swT=now; K.vib(.2,.3,40); } return; }
    if(k==='after'){ tellHit('cut'); K.sfx('jyRiftCut',.5); K.shake(1,.12,1,0); return; }
    if(k==='burn'&&e.after){ const m=MEM(e.id); V.fl={id:e.id,kind:e.kind,vivid:e.vivid,t:now}; V.bc={id:e.id,kind:e.kind,t:now}; flowAdd(e.id); K.sfx(e.kind==='good'?'jyBurnGood':'jyBurnLong'); if(m&&m.who!=null) K.sfx('jyMem',m.who); hudKey=''; return; }
    if(k==='burn'){ const m=MEM(e.id); V.fl={id:e.id,kind:e.kind,vivid:e.vivid,t:now}; V.bc={id:e.id,kind:e.kind,t:now}; K.sfx(e.kind==='good'?'jyBurnGood':'jyBurnLong'); if(m&&m.who!=null) K.sfx('jyMem',m.who);
      if(m&&m.burn) K.say([{s:'',t:m.burn}],'heat_f6'); K.shake(e.kind==='good'?2:1,.25,1,0); if(!K.rm()) for(let i=0;i<16;i++) K.part(V.ux+4+(K.rand()-.5)*10,K.FL-26,(K.rand()-.5)*40,-30-K.rand()*40,.6,e.kind==='good'?'#ffe6a0':'#e0672a',2); hudKey=''; return; }
    if(k==='cutFlame'){ V.fl=null; if(V.bc) V.bc.cut=now; hudKey=''; return; }
    if(k==='burnEnd'){ if(V.fl&&!K.rm()) for(let i=0;i<14;i++) K.part(V.ux+4+(K.rand()-.5)*14,K.FL-10-K.rand()*40,(K.rand()-.3)*30,-20-K.rand()*30,1.1,i%2?'#ffb347':'#8a8580',2);
      V.fl=null; V.bc=null; hudKey=''; return; }
    if(k==='forty'){ return; }
    /* 균열이 크게 끌어당긴다 → 끌려간다 → 다시 일어선다 */
    if(k==='bottom'){ V.bz=0; camZ(1,.6); }
    if(k==='haul'){ V.haulT=now; K.sfx('jyThreadDrop'); K.sfx('jyTremble',1); K.shake(e.i===1?5:3,.7,1,0); K.vib(.6,.7,400); V.rshake=2;
      K.cut({cut:'slow',k:.45,t:.9}); K.cut({cut:'light',c:'violet',at:'f6_hit',a:.5,r:50,in:.08,hold:.6,out:1.2,rays:1}); camZ(2.3,.35,'f6_clash'); hudKey=''; hintKey=''; return; }
    if(k==='drag'){ const pn=K.has('cu_clash')||K.has('cu_hero'); if(e.on){ V.dragT=now; K.duck(.4,1); if(!pn) camZ(2.4,.4,'f6_clash'); K.sfx('jyThreadDrop'); }
      else { V.upT=now; for(let i=0;i<2;i++) V.tsn.push({dx:-4-i*6,dy:-6+i*8,f:i?1:-1,t:now+i*.08}); K.sfx('jyHeavy'); K.sfx('jyResist'); K.shake(3,.4,1,0); K.cut({cut:'light',c:'ember',at:'f6_hit',a:.5,r:50,in:.05,hold:.3,out:1,rays:1}); if(!(G&&G.forty)&&!pn) camZ(BZ,.8,'f6_clash'); }
      hudKey=''; hintKey=''; return; }
    if(k==='recoil'){ V.rrec=1.4; K.sfx('jyRecoil'); K.shake(2,.4,1,0); return; }
    if(k==='throw'){ V.pose='throw'; V.throwT=now; V.sword=0; V.gs={x0:V.ux-6,x1:V.ib-50,t:now}; K.sfx('jyThud'); K.sfxPan('jyDrag',1); K.cut({cut:'slow',k:.5,t:.8}); camZ(1.6,.4,'f6_clash'); setTimeout(()=>{ if(G&&G.ph==='B') camZ(BZ,1.2,'f6_clash'); },2600); return; }
    if(k==='look'){ V.pose=e.on?'look':'bare'; if(e.on){ K.duck(.4,1); V.fl=null; V.bc=null; } return; }
    if(k==='fail'){ V.fl=null; V.bc=null; fl(.2); K.sfx('jyRecoil'); hudKey=''; return; }
    if(k==='bottom'){ V.fl=null; V.bc=null; V.row=0; V.lit=.6; ly({desp:.8,forge:.25,company:0,star:0},2); hudKey=''; return; }
    /* 불티: 하나가 내려온다 → 맞춰 받으면 크게 · 못 받아도 건너온다 */
    if(k==='efall'){ const i=e.i; let x0,y0; if(i<5){ const q=ceilPt(i); x0=q[0]+K.camX*.4; y0=q[1]; if(V.hover>0&&i<4){ const h=hovPt(i); x0=h[0]; y0=h[1]; } } else { x0=V.ib; y0=K.FL-30; }
      V.falls.push({i,x0:x0,y0,t:now,T:e.t}); K.sfx('jyEmberFall',Math.min(4,i)); if(i<5) K.layer(WHO[i],.6,e.t); hudKey=''; return; }
    if(k==='ember'){ const i=e.i, nm=T('fin_names').filter(x=>x&&x.t); if(i<5){ (V.ghost=V.ghost||[]).push({i,t:now}); V.rrec=Math.min(1.6,V.rrec+(e.ok?1.2:.6)); K.sfx('jyHeavy'); } V.falls=V.falls.filter(f=>f.i!==i); V.cross.push({i,t:now,ok:e.ok}); V.climb=Math.min(6,i+1); V.climbT=now;
      big(i<5?(nm[i]&&nm[i].t):(nm[6]&&nm[6].t),i===5?'ibel':'name');
      K.sfx('jyCatch'); K.sfx('jyHeart'); if(i<5) K.layer(WHO[i],1,.6); K.vib(.5,e.ok?.8:.4,e.ok?220:120);
      K.cut({cut:'light',c:i===5?'white':'ember',at:'f6_ulan',a:e.ok?.8:.55,in:.05,hold:.35,out:1.2,rays:e.ok?1:0}); K.cut({cut:'slow',k:e.ok?.3:.5,t:e.ok?1.1:.7}); K.shake(e.ok?3:2,.4,0,1);
      camZ(Math.min(2.2,1.4+i*.16),.5);
      V.lit=Math.min(1,V.lit+.1); ly({desp:Math.max(0,.4-i*.08),forge:.5+i*.08,company:Math.min(1,.25+(i+1)*.15),star:0},1.2); hudKey=''; return; }
    if(k==='and'){ const nm=T('fin_names').filter(x=>x&&x.t); big(nm[5]&&nm[5].t,'and'); K.duck(.3,1.6); camZ(1,1.2); K.cut({cut:'cam',at:'f6_ibel',z:1.6,t:1.4}); return; }
    if(k==='steps'){ V.pose='reach'; V.step=0; V.row=0; V.slot=-1; say1(T('fin_steps')[0],'f6'); camZ(1.6,1.2); K.cut({cut:'lb',k:'wide'}); K.cut({cut:'light',c:'ember',at:'f6_ulan',a:.4,hold:1.5,out:1.5}); hudKey=''; return; }
    if(k==='reach'){ if(e.i===0) say1(T('fin_steps')[1],'f6'); return; }
    if(k==='walk'){ V.uxT=UX(G?G.units/F.unit:9+e.i+1); V.rxT=V.uxT+40; V.rw=Math.max(.3,1-(e.i+1)*.22); V.step=Math.min(2,e.i+1); K.sfx('jyStepLast'); camZ(Math.min(2.2,1.6+(e.i+1)*.2),.5); return; }
    if(k==='sever'){ V.sev.push({p:e.p,t:now}); const L=T('fin_steps'); say1(L[2+e.i],'f6'); if(e.i===2){ say1(L[5],'f6'); say1(L[6],'f6'); }
      K.sfx('jySever'); K.hitstop(6,.6,.3); K.cut({cut:'light',c:e.i===2?'white':'ember',at:'f6_ulan',a:.6+e.i*.12,in:.04,hold:.25,out:.9,rays:e.i===2?1:0}); K.shake(3,.3,1,0); K.vib(.7,.5,250); return; }
    if(k==='call'){ V.rw=.15; V.lit=.5; K.cut({cut:'lb',k:'on'}); return; }
    if(k==='answer'){ return; }
    if(k==='glast'){ const L=T('fin_last'); say1(L[e.i],'f6'); camZ(Math.min(2.2,1+e.i*.3),.6); K.shake(1+e.i,.4,1,0); return; }
    if(k==='push'){ V.push=e.p; V.on=e.on; return; }
    if(k==='close'){ V.white=0; K.cut({cut:'slow',k:.25,t:1.6}); camZ(1,1.6); return; } };

  /* ── 장면 ── */
  const PA=[{k:'l',t:'◀',a:'기어간다'}], PA2=[{k:'atk',t:'가슴에',cls:'atk'}], PB=[{k:'grd',t:'받아내기'},{k:'atk',t:'민다',cls:'atk'}],
    PD=[{k:'atk',t:'함께 민다',cls:'atk'}], PE=[{k:'r',t:'한 걸음 ▶',a:'한 걸음'}], PF=[{k:'talk',t:'대답',cls:'atk'}], PG=[{k:'atk',t:'밀어 넣는다',cls:'atk'}], P0=[];
  const padOf=ph=>ph==='A'?PA:ph==='A2'?PA2:ph==='B'?PB:ph==='D'?PD:ph==='E'?PE:ph==='F'?PF:ph==='G'?PG:P0;
  const dir=w=>{ const g=K.glyph('move'),p=String(g).split(' '); return p.length>1?(w<0?p[0]:p[p.length-1]):(g+(w<0?' ←':' →')); };
  const kb=t=>h`<kbd class="jy-g">${t}</kbd>`;
  const hintOf=()=>{ if(!G) return ''; const ph=G.ph;
    if(ph==='A') return h`${kb(dir(-1))} 박자에 맞춰 바닥을 민다`;
    if(ph==='A2') return h`${K.gk('atk')} 누르고 있으면 대검을 가슴에 댄다`;
    if(ph==='B') return '';   /* 길항의 조작 표시는 패널 위 겹(prompt)이 맡는다 */
    if(ph==='D') return '';
    if(ph==='E') return G.si<3?h`${kb(dir(1))} 길게 · 한 걸음`:'';
    if(ph==='F') return h`${K.gk('talk')} 대답한다`;
    if(ph==='G') return h`${K.gk('atk')} 길게 · 밀어 넣는다`;
    return ''; };
  const steps=()=>{ const u=G?G.units/F.unit:0; return Array.from({length:12},(_,i)=>h`<i class="${(i>=9?'l3 ':'')+(u>=i+1?'on':u>i?'half':'')}"></i>`); };
  const ATN={tear:'찢기',dbl:'겹찢기',snip:'실'};
  const hudOf=()=>{ const ph=G.ph;
    if(ph==='A') return h`<div class="f6h f6a"><span class="f6beat${G.crawlN%2?'':' on'}">팔</span><span class="f6beat${G.crawlN%2?' on':''}">다리</span><i class="f6cd"><u></u></i></div>`;
    if(ph==='A2') return h`<div class="f6h f6a"><span class="f6lab">가슴에</span><i class="f6cd wide"><u></u></i></div>`;
    if(ph==='B') return h`<div class="f6h f6b"><div class="f6st">${steps()}</div></div>`;
    if(ph==='D'||ph==='E') return h`<div class="f6h f6b"><div class="f6st">${steps()}</div>${ph==='E'&&G.si<3?h`<span class="f6lab">${'한 걸음'}</span><i class="f6cd"><u></u></i>`:''}</div>`;
    if(ph==='G') return h`<div class="f6h f6a"><span class="f6lab">${'밀어 넣는다'}</span><i class="f6cd wide"><u></u></i></div>`;
    return null; };
  const hudKeyOf=()=>{ if(!G) return ''; const ph=G.ph; if(ph==='A') return 'A'+(G.crawlN%2); if(ph==='A2'||ph==='G') return ph;
    if(ph==='B') return ['B',G.endB,Math.floor(G.units/F.unit*2),K.mode].join('|');
    if(ph==='D'||ph==='E') return ph+Math.floor(G.units/F.unit*2)+'|'+G.si; return ph; };

  /* 아래 줄(낮은 해상도 화면 자리에 그린다) */
  const card=(X,id,x,y,o)=>{ const m=MEM(id), kd=G?MF.kindOf(G.o,id):(m&&m.kind)||'held', fr=kd==='good'?0:1; o=o||{};
    const s=K.spr('mem_card'); if(!s){ X.fillStyle=kd==='good'?'#c8963c':'#5a5560'; X.fillRect(x-17,y-45,34,46); return; }
    if(o.a!=null) X.globalAlpha=o.a; K.put('mem_card',x,y,1,fr); const L=x-s.ax, Tp=y-s.ay;
    if(m&&K.has(m.icon)) K.put(m.icon,L+9+8,Tp+7+15,1); else if(m) { X.fillStyle='#6a5a48'; X.fillRect(L+9,Tp+7,16,16); }
    /* 타는 시간 막대: 좋았던 날 = 짧고 밝게 · 삼켜 온 날 = 길고 어둡게 */
    X.fillStyle=kd==='good'?'#ffd27a':'#a0442a'; if(kd==='good') X.fillRect(x-3,Tp+29,6,2); else X.fillRect(x-11,Tp+29,22,2);
    if(o.glow){ X.globalCompositeOperation='lighter'; K.blot(X,kd==='good'?'255,190,90':'220,90,50',x,y-22,26,o.glow); X.globalCompositeOperation='source-over'; }
    X.globalAlpha=1; };
  const rowDraw=(X,c)=>{ if(!G||true) return;   /* v.0.0.46: 아래 카드 줄은 없앴다(고르기는 #jy-f6pick) · 옛 그리기는 비교용으로 남긴다 */ const ph=G.ph, show=K.mode==='scene'||K.mode==='cho';
    V.row=lerp(V.row,show&&ph==='B'&&!G.endB?(G.fl&&!picking?.42:1):0,Math.min(1,(c.dt||0)*8)); if(V.row<.02) return;
    X.save(); X.setTransform(1,0,0,1,0,0); const y=Math.round(c.VH-4+(1-V.row)*56), touch=document.getElementById('jyv')&&document.getElementById('jyv').classList.contains('touch');
    X.fillStyle='rgba(5,3,8,'+(.55*V.row).toFixed(2)+')'; X.fillRect(0,y-52,c.VW,60);
    if(ph==='B'){ const n=G.hand.length, side=Math.max(1,Math.min(touch?1:3,Math.floor((c.VW-80)/38/2))), sp=38, x0=Math.round(c.VW/2+22);
      /* 불 칸: 지금 타는 카드가 위에서 아래로 타 들어간다(잘리면 통째로 사라진다) */
      const fx=x0-sp*side-44; X.strokeStyle='rgba(255,140,60,.35)'; X.strokeRect(fx-17.5,y-45.5,35,47);
      if(V.bc&&G.fl&&G.fl.id===V.bc.id){ const s=K.spr('mem_card'), k=clamp(G.fl.left/G.fl.dur,0,1), top=y-46+Math.round((1-k)*46);
        X.save(); X.beginPath(); X.rect(fx-18,top,36,y-top+2); X.clip(); card(X,V.bc.id,fx,y-2); X.restore();
        if(s&&k<1) K.put('mem_burn_edge',fx,top,1); X.globalCompositeOperation='lighter'; K.blot(X,'255,150,60',fx,top,20,.5); X.globalCompositeOperation='source-over'; }
      else if(V.bc&&V.bc.cut&&now-V.bc.cut<.2){ X.fillStyle='rgba(255,255,255,'+(1-(now-V.bc.cut)/.2).toFixed(2)+')'; X.fillRect(fx-1,y-50,2,52); }
      if(!n){ X.restore(); return; }
      const seen=new Set(), order=[0]; for(let d=1;d<=side;d++) order.push(d,-d);
      for(const d of order){ const i=((G.cur+d)%n+n)%n; if(seen.has(i)) continue; seen.add(i);
        const id=G.hand[i], kd=MF.kindOf(G.o,id), A=G.ra, match=!G.o.ember&&!G.fl&&((kd==='good'&&G.stag>0)||(kd==='held'&&A&&A.k==='snip'));
        const sel=d===0, x=x0+d*sp, yy=y-(sel?4:0);
        card(X,id,x,yy,{a:G.endB?.35:sel?1:.62,glow:!G.endB&&match?(.18+.12*Math.sin(c.now*5)):0});
        if(sel&&!G.endB){ X.strokeStyle='#ffe8b0'; X.lineWidth=1; X.strokeRect(x-18.5,yy-46.5,37,49); X.fillStyle='#ffe8b0'; X.fillRect(x-1,y+1,3,1); X.fillRect(x,y,1,1); } } }
    X.restore(); };
  const whiteDraw=(X,c)=>{ if(!G||G.ph!=='G'&&!(G.ph==='end'&&V.push>0)) return; const a=Math.min(.82,V.push*.8)*(V.on?1:.8); if(a<=0) return;
    /* 화면을 통째로 하얗게 덮지 않는다: 옅은 바탕 + 울란에서 균열로 뻗는 빛줄기(몸의 윤곽은 남는다) */
    X.save(); X.setTransform(1,0,0,1,0,0); X.fillStyle='rgba(255,248,232,'+Math.min(.16,a*.22).toFixed(3)+')'; X.fillRect(0,0,c.VW,c.VH); X.restore();
    { const ux=c.sx(V.ux)+8, rx=c.sx(V.rx), y=c.FL-34, hh=Math.round(4+10*Math.min(1,V.push)), fl0=c.rm?0:Math.sin(c.now*23)*1.5;
      X.globalCompositeOperation='lighter';
      /* 빛줄기: 울란 쪽은 굵고 균열 쪽으로 가늘어지며 양 끝은 흐려진다(네모 상자로 보이지 않게) */
      const L=Math.max(1,Math.round(rx-ux)); for(let j=0;j<=L;j++){ const u=j/L, fade=Math.min(1,u*6,(1-u)*4+.3), h0=Math.max(1,Math.round(hh*(1-.65*u))), w0=Math.sin(c.now*9+j*.35)*(c.rm?0:1);
        X.fillStyle='rgba(255,196,120,'+(a*.35*fade).toFixed(3)+')'; X.fillRect(Math.round(ux)+j,Math.round(y-h0+fl0+w0),1,h0*2);
        const h1=Math.max(1,Math.round(h0*.35)); X.fillStyle='rgba(255,250,236,'+(a*.6*fade).toFixed(3)+')'; X.fillRect(Math.round(ux)+j,Math.round(y-h1+fl0),1,h1*2); }
      c.blot(X,'255,236,200',ux,y,24+40*Math.min(1,V.push),.6*a); c.blot(X,'255,255,250',rx,y,10+20*Math.min(1,V.push),.6*a);
      X.globalCompositeOperation='source-over'; }
    if(!c.rm&&V.on) for(let i=0;i<3;i++) K.part(V.ux+10,K.FL-20-K.rand()*50,60+K.rand()*80,(K.rand()-.5)*30,.7,i%2?'#fff4d8':'#ffb347',2); };

  /* 장면 정의 */
  let lastPad=null;
  /* 터치 버튼은 누르고 있는 동안 바꾸지 않는다(누른 버튼이 사라지면 뗀 것을 모른다) */
  const setPad=I=>{ const p=K.mode==='scene'&&G?padOf(G.ph):P0; if(p!==lastPad&&!(I&&(I.l||I.r||I.atk))){ lastPad=p; K.pad(p); } };
  const setRowCls=on=>{ const v=document.getElementById('jyv'); if(v) v.classList.toggle('f6row',!!on); };
  UI.jy.scene('final',{
    pad:P0,
    enter(sc,S,kit,o){ const atB=!!(o&&o.sub&&o.sub.f6==='B');
      G=JY.mnew('final',o.seed,atB?{atB:1}:{},S); B0T=MF.bot(o.seed,{}); CAMD.id=''; strikes=0; missN=0; lastMiss=-9; tHold=0; fxUi(); Q=[]; busy=0; picking=0; said={}; hintKey=''; hudKey=''; lastLy=''; lastPad=null; chestHeld=0; chestW=0; cutN=0; fortyT=-9;
      if(atB){ reset(); V.pose='push'; V.ux=V.uxT=F.A.to; V.rk='tall'; V.rx=V.rxT=F.A.to+40; V.lit=1; V.dk=V.dkT=.12; V.ib=V.ibT=60; V.ipose='look'; V.sword=1; }
      else { if(V.pose!=='crawl'){ reset(); V.pose='crawl'; } V.ux=V.uxT=G.ux; V.rk='small'; V.rxT=G.rx; V.ryT=K.FL-44; V.ipose='sit'; V.ib=V.ibT=60; }
      kit.cam.bounds(400); kit.cam.y(0); kit.cam.set(V.ux+30); ly(atB?{desp:.7,forge:.3,company:0,star:0}:{desp:.9,forge:0,company:0,star:0},.4);
      if(atB) kit.say([{s:'울란*',t:'..아니. 아직 태울 것이 있다.'}],'f6'); },
    step(dt,inp,kit){ if(!G) return; if(picking) return;
      /* 터치: 화면을 누르고 있으면 공격을 누르고 있는 것 · 고르기 카드를 누르면 그 방향 */
      if(tHold&&tHoldOk()){ inp.atk=true; if(tTap){ inp.atkP=true; } } tTap=0;
      if(V.pickTap!=null){ const c=V.pickTap; V.pickTap=null; if(G.pick){ inp.l=c===0; inp.u=c===1; inp.r=c===2; } }
      JY.mstep(G,dt,inp); for(const e of G.ev) ev(e);
      /* 셈이 지금 그리는 자리 */
      if(G.ph==='A'){ V.uxT=G.ux; V.rxT=G.rx; }
      if(G.ph==='B'||G.ph==='D'){ V.uxT=UX(Math.min(12,G.units/F.unit)); if(V.rk==='tall') V.rxT=V.uxT+40-(V.rrec>0?0:0); if(G.ph==='B'&&V.pose==='burn') V.pose=G.thrown?'bare':'push'; }
      if(G.ph==='B'&&!G.looking&&V.pose==='look') V.pose='bare';
      /* 불의 세기 = forge 겹 */
      if(G.ph==='B'&&!G.endB&&K.mode==='scene'&&!V.bz&&!busy){ V.bz=1; camZ(BZ,1,'f6_clash'); }
      /* 대사 줄의 카메라가 배율을 되돌려도 맞대결 동안은 맞닿은 자리로 다시 당긴다(장면 박자 뒤 1.8초 · 3초마다) */
      else if(G.ph==='B'&&!G.endB&&K.mode==='scene'&&!busy&&!G.thrown&&now-(V.beatT||-9)>1.8&&now-(V.bzT||-9)>3){ V.bzT=now; camZ(BZ,.8,'f6_clash'); }
      if(G.ph!=='B') V.bz=0;
      if(G.ph==='B'){ V.clv=lerp(V.clv,G.cl||0,Math.min(1,dt*7)); const f=G.fl, q=v=>Math.round(v*10)/10;
        /* 음악도 맞섬을 따른다: 밀면 forge가, 끌리면 desp가 커진다 */
        ly({desp:q(clamp((G.forty?.45:.6)+.4*Math.max(0,-V.clv),0,1)),forge:q(clamp((f?(f.kind==='good'?.85:.5):.15)+.3*Math.max(0,V.clv),0,1)),company:0,star:0},.3);
        if(G.drag&&now-V.dragS>.45){ V.dragS=now; K.sfx('jyDrag'); K.vib(.3,.3,80); } }
      if(G.ph==='E'&&G.si<3&&G.sH>0) ly({desp:.3,forge:.6+G.sH*.4,company:1,star:0},.3);
      if(G.ph==='G'){ const p=G.pushP; ly({desp:Math.max(0,.15-p*.15),forge:.6+.4*p,company:.6+.4*p,star:.8+.2*p},.2); }
      /* 카메라 */
      const cy=(G.ph==='B'||G.ph==='D')&&K.mode==='scene'?-30:0; kit.cam.y(cy);
      kit.cam.to(G.ph==='A'||G.ph==='A2'?Math.max(K.VW/2,Math.min(V.ux+40,V.ib+K.VW/2-14)):G.ph==='D'?V.ux+6:V.ux+44+(CLB()?clFx()+Math.round(V.clv*8):0));
      setRowCls(0);
      /* 이름: 선택지 하나 */
      if(G.cho&&!busy&&!Q.length&&!picking){ picking=1; kit.choice(JY.cho('fin_name').map(c=>({t:c.t})),{keep:1,title:'이름을 대라, 필멸자.',bust:'ulan',then:i=>{ picking=0; if(G) JY.msay(G,i|0); }}); return; }
      pump(); if(busy) camLost();
      if(!(now<(V.holdCam||0))) direct(); promptTick(); tellDraw(); vigDraw(); if(G.pick&&!busy) pickShow(G.pick); else if(!G.pick) pickShow(null);
      if(!busy&&!Q.length&&JY.mdone(G)==='win'){ const r=MF.result(G); setRowCls(0); kit.done(Object.assign({r:'win'},r)); return; }
      if(K.mode==='scene'){ const hk=G.ph+'|'+K.glyph('atk')+K.glyph('move')+'|'+(G.ph==='B'?(G.lookW>0?1:0)+''+G.endB+(G.fl?1:0)+(G.drag?1:0)+K.glyph('roll'):G.ph==='D'?G.ei+''+G.andD+G.eF:G.ph==='E'?G.si:'');
        if(hk!==hintKey){ hintKey=hk; const x=hintOf(); kit.hint(x||''); } }
      setPad(inp); },
    draw(X,c){ rowDraw(X,c); whiteDraw(X,c); },
    hud(el){ if(!G||K.mode!=='scene'){ if(el.childNodes.length){ el.textContent=''; hudKey=''; } return; }
      const k=hudKeyOf(); if(k!==hudKey){ hudKey=k; const x=hudOf(); if(x) el.innerHTML=UI.h`${x}`; else el.textContent=''; }
      const u=el.querySelector('.f6cd u'); if(u){ let p=0; const ph=G.ph;
        if(ph==='A') p=clamp(1-G.cd/F.A.cd,0,1); else if(ph==='A2'){ const tot=G.chestL.reduce((a,b)=>a+b,0)+F.chest.tail; p=clamp(G.cp/tot,0,1); }
        else if(ph==='E') p=clamp(G.sH/F.step.hold,0,1); else if(ph==='G') p=clamp(G.pushP,0,1);
        u.style.transform='scaleX('+p.toFixed(3)+')'; }
      if(G.ph==='A'){ const el2=el.querySelector('.f6a'); if(el2) el2.classList.toggle('early',now-V.earlyT<.25); } },
    exit(){ G=null; Q=[]; busy=0; picking=0; setRowCls(0); K.hint(''); big(''); lastPad=null; tHold=0; fxOff(); CAMD.id=''; strikes=0; },
    bot(){ if(!G||!B0T) return null; const I=B0T.inp(G)||{}; return {l:!!I.l,r:!!I.r,u:!!I.u,d:0,atk:!!(I.atk||I.atkP),roll:!!I.roll,atkP:!!I.atkP,rollP:0,talkP:!!I.talkP,actP:0,grd:!!I.grd,grdP:!!I.grdP}; },
    peek(){ return G?{rt:G.ra&&G.ra.hi<G.ra.hit.length?+(G.ra.hit[G.ra.hi]-G.ra.t).toFixed(3):null,eA:+(G.eA||0).toFixed(2),lookW:+(G.lookW||0).toFixed(2),cam:CAMD.id,pick:G.pick?G.pick.opts.map(x=>x?1:0).join(''):'',pushing:G.pushing|0,forty:G.forty|0,parry:G.parry|0,ph:G.ph,cl:+(G.cl||0).toFixed(2),drag:G.drag|0,ux:G.ux,crawl:G.crawlN,units:+G.units.toFixed(1),step:+(G.units/F.unit).toFixed(2),hand:G.hand.length,cur:G.cur,st:G.st,nst:G.nst,fl:G.fl?G.fl.id:null,burned:G.burned.length,cuts:G.cuts,
      ei:G.ei,si:G.si,eF:G.eF,eA:+(G.eA||0).toFixed(2),ra:G.ra?G.ra.k:'',rp:G.ra?+(G.ra.k==='snip'?G.ra.t/G.ra.at[G.ra.at.length-1]:G.ra.t/G.ra.hit[Math.min(G.ra.hi,G.ra.hit.length-1)]).toFixed(2):0,stag:G.stag>0?1:0,brace:G.brace,push:+G.pushP.toFixed(2),cho:G.cho,q:Q.length,busy,fails:G.fails,thrown:G.thrown,looked:G.looked,kept:G.kept.length}:null; } });
})();
