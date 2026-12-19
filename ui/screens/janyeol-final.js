/* 잔열 · 6장 「절망」 화면(UI.jy.scene('final') · 배경 fin6 · fin6_ash · 대본 표시 f6_*). 셈은 game/janyeol-final.js(JY.MODE.final) · 대본은 game/janyeol-d6.js.
   굴(400px)을 옆에서 본다: 왼쪽 = 나가는 길(이벨) · 오른쪽 = 단장이 서 있던 자리. 울란 x = 96 + 14 × 걸음(걸음 = 13단위) · 균열은 울란 앞 40px.
   그림 상태 V는 컷신(c6_open · c6_end)과 전투가 함께 쓴다: 대본의 {cut:'f6_…'}가 V를 바꾸고, 배경 fin6의 draw가 V로 굴 · 균열 · 이벨 · 울란 · 빛을 그린다.
   셈의 사건(G.ev)을 걸음마다 읽는다: play는 줄을 세워 차례로 kit.play(그동안 셈이 멈춘다) · line · teach · burn은 흘림 줄(kit.say) · 나머지는 그림 · 소리.
   아래 줄: B는 기억 카드 줄(왼쪽 불 칸 = 지금 타는 카드 · 오른쪽 = 손에 든 카드, 가운데가 고른 것) · D는 불티 칸 여섯. 위 띠(#jy-shud)는 걸음 12칸 · 고른 카드 · 균열의 자세. */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||!UI.jy||typeof UI.jy.scene!=='function'||!UI.jy.kit||typeof JY==='undefined'||!JY.MODE||!JY.MODE.final) return;
  const K=UI.jy.kit, MF=JY.MODE.final, F=JY.FIN||MF.F, h=UI.h;
  const T=k=>(JY.txt&&JY.txt(k))||(JY.TXT&&JY.TXT[k])||[];
  const MEM=id=>(JY.MEM&&JY.MEM[id])||null;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,k)=>a+(b-a)*k;
  const WHO=['yor','mira','dorn','fei','chief'];
  const HOLE_X=.8, HOLE_Y=18;           /* 굴 저 끝 구멍: 화면 폭의 0.8 자리(시차 0) */
  const UX=s=>F.A.to+14*s;              /* 걸음 → 울란 x */

  /* ── 그림 상태 ── */
  const V={};
  const reset=()=>Object.assign(V,{ux:150,uxT:150,pose:'down',pf:0,ib:60,ibT:60,ipose:'sit',rx:300,rxT:300,ry:70,ryT:70,rk:'small',rw:1,rshake:0,rrec:0,
    dk:.8,dkT:.8,lit:0,sword:1,gs:null,ceil:0,ceilT:0,star:0,starT:0,ash:0,white:0,fl:null,bc:null,cutX:null,tellT:0,tellD:0,tellX:0,snips:[],falls:[],slot:-1,sev:[],
    autoFl:null,tearT:null,throwT:null,closeT:null,igT:null,hush:0,beat:0,earlyT:-9,push:0,on:0,step:0,lap:0,row:0});
  reset();
  /* 화면 쪽 시계(사건이 남긴 시간) */
  let now=0;

  /* ── 장면 · 줄 ── */
  let G=null, B0T=null, Q=[], busy=0, picking=0, kind={}, hintKey='', hudKey='', lastLy='', said={}, fortyT=-9, chestHeld=0, chestW=0, cutN=0, bigT=0;
  const big=t=>{ const v=document.getElementById('jy-view'); if(!v) return; let el=document.getElementById('jy-f6big'); if(!el){ el=document.createElement('div'); el.id='jy-f6big'; el.className='f6big'; el.setAttribute('aria-live','polite'); v.appendChild(el); }
    el.textContent=String(t||''); el.hidden=!t; el.classList.remove('play'); void el.offsetWidth; if(t) el.classList.add('play'); bigT=t?2.4:0; };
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
    if(bw) for(let y=-128;y<c.FL;y+=32) for(let x=ox-32;x<c.VW+32;x+=32) X.drawImage(bw.fr[0].n,x,y);
    const g=X.createLinearGradient(0,-140,0,70); g.addColorStop(0,'rgba(5,3,9,1)'); g.addColorStop(.6,'rgba(5,3,9,.85)'); g.addColorStop(1,'rgba(5,3,9,0)'); X.fillStyle=g; X.fillRect(-4,-140,c.VW+8,210);
    for(const t of [22,232,390]){ const x=c.sx(t,.7); if(x>-12&&x<c.VW+12) c.put('torch_wall',x,86,1); }
    c.put('mine_cart',c.sx(18,.86),c.FL-6,-1,0,.8);
    X.fillStyle='rgba(13,10,18,.35)'; X.fillRect(-4,-140,c.VW+8,c.FL+140);
    const fl=K.spr('cave_floor'); if(fl){ const o=-Math.round(c.camX)%32; for(let y=c.FL;y<c.FL+112;y+=fl.h) for(let x=o-32;x<c.VW+32;x+=32) X.drawImage(fl.fr[0].n,x,y); X.fillStyle='rgba(5,3,9,.45)'; X.fillRect(-4,c.FL+fl.h,c.VW+8,112); }
    else { X.fillStyle='#1c1622'; X.fillRect(-4,c.FL,c.VW+8,112); } };
  /* 천장의 불티(별처럼 떠 있다 · D에서 밝아지고 다섯이 내려온다) */
  const CE=Array.from({length:30},(_,i)=>[24+K.hsh(i,61)*352,6+K.hsh(i,62)*34,K.hsh(i,63)*6.28]);
  /* 밝아지면 천장의 불티가 조금씩 내려온다(카드 줄이 있을 때도 보이게) */
  const ceilPt=i=>{ const q=CE[[3,9,14,20,26][i]]; return [q[0],q[1]+28*V.ceil,q[2]]; };
  const ceiling=(X,c)=>{ if(V.ceil<=.01) return; X.globalCompositeOperation='lighter';
    CE.forEach((q0,i)=>{ const q=[q0[0],q0[1]+28*V.ceil,q0[2]], x=Math.round(c.sx(q[0],.6)),a=V.ceil*(c.rm?.85:.55+.45*Math.sin(c.now*2+q[2])); if(x<-4||x>c.VW+4) return;
      const gone=V.falls.some(f=>f.ci===i); if(gone) return; const keyI=[3,9,14,20,26].indexOf(i);
      if(keyI>=0&&K.has('ember_soul')) c.put('ember_soul',x,q[1]+4,1,null,Math.min(1,a+.2));
      else if(i%4===0&&K.has('stars_ceiling')) c.put('stars_ceiling',x,q[1]+4,1,Math.floor(c.now*2+q[2])%3,a);
      else { X.fillStyle='rgba(255,'+(150+(i*13)%60)+',70,'+a.toFixed(2)+')'; X.fillRect(x,Math.round(q[1]),1,1); } });
    X.globalCompositeOperation='source-over'; };
  /* 균열 */
  const riftDraw=(X,c)=>{ if(V.rk==='none') return; const sh=V.rshake>0&&!c.rm?Math.round(Math.sin(c.now*47)*2*Math.min(1,V.rshake)):0, x=Math.round(c.sx(V.rx)+sh+V.rrec*6);
    if(V.rk==='small'){ const ra=.5+.5*Math.sin(c.now*3); X.fillStyle='rgba(120,40,200,'+(.08+.06*ra).toFixed(3)+')'; X.fillRect(x-14,Math.round(V.ry)-14,28,28); c.put('rift',x,V.ry,1); return; }
    if(V.rk==='close'&&now-(V.closeT||now)>1.1) V.rk='scar';
    let n=V.rk==='close'?'rift_close':V.rk==='scar'?'rift_scar':G&&G.ph==='B'&&G.st==='snip'?'rift_tall2':'rift_tall', fi=null;
    if(V.rk==='close'){ const e=now-(V.closeT||now); fi=Math.min(K.nfr('rift_close')-1,Math.floor(e*4)); }
    X.save(); X.translate(x,c.FL-1); if(V.rw<.999){ X.scale(Math.max(.15,V.rw),1); } c.put(n,0,0,1,fi); X.restore();
    /* 다음 자세 예고: 가장자리에 그 자세의 조각이 깜박인다 */
    if(G&&G.ph==='B'&&G.nst){ const on=c.rm||Math.floor(c.now*6)%2===0; if(on){ if(G.nst==='tear') for(let k=0;k<3;k++) c.put('rift_tear',x-10+k*10,8+k*36,1);
        else for(let k=0;k<4;k++) c.put('rift_snip',x+(k%2?11:-11),30+k*28,k%2?-1:1); } } };
  /* 이벨 */
  const ibelDraw=(X,c)=>{ const x=c.sx(V.ib),p=V.ipose; if(p==='none'||p==='lap') return;
    const n=p==='sit'?'ibel_sit':p==='look'?'ibel_sit_look':p==='reach'?'ibel_reach':p==='drag'?'ibel_drag':p==='brace'?'ibel_brace':'ibel_idle';
    c.put(K.has(n)?n:'ibel_idle',x,c.FL,1,p==='drag'?Math.floor(c.now*4)%4:null); };
  /* 울란: 자세 이름 → [그림, 장, 얼굴] */
  const pose=c=>{ const p=V.pose;
    if(p==='down') return ['ulan_down',0,1];
    if(p==='crawl') return ['ulan_crawl',V.pf%4,-1];
    if(p==='kneel') return ['ulan_kneel_sword',chestHeld?2:0,1];
    if(p==='burn') return ['ulan_burning',null,1];
    if(p==='push'){ const on=G&&G.fl; return ['ulan_push',on?1+Math.floor(c.now*8)%3:0,1]; }
    if(p==='throw') return ['ulan_throw',Math.min(1,Math.floor((now-(V.throwT||now))*6)),1];
    if(p==='bare') return ['ulan_reach',1,1];
    if(p==='look') return [K.has('ulan_look_back')?'ulan_look_back':'ulan_look_back1',null,1];
    if(p==='reach') return ['ulan_reach',clamp(V.step,0,2),1];
    if(p==='lap') return ['pair_lap',0,1];
    return ['ulan_idle',null,1]; };
  const heartOf=c=>{ const [n,fi,f]=pose(c),x=c.sx(V.ux); const q=K.pt(n,'heart',fi,x,c.FL,f)||K.pt(n,'hand',fi,x,c.FL,f); return q||[x+4,c.FL-28]; };
  const ulanDraw=(X,c)=>{ const [n,fi,f]=pose(c), x=c.sx(V.ux)+(V.pose==='reach'&&G&&G.ph==='E'?Math.round(G.sH*5):0);
    if(n==='pair_lap'&&!K.has('pair_lap')){ c.put('ulan_lap',x,c.FL,1); c.put('ibel_lap',x-6,c.FL,1); return; }
    c.put(n,x,c.FL,f,fi);
    /* 이벨의 눈물: 울란의 뺨 위로 한 방울씩 */
    if(n==='pair_lap'&&V.tearT!=null){ const q=K.pt('pair_lap','tear',0,x,c.FL,1); if(q){ const e=(now-V.tearT)%2.2, k=Math.min(1,e/.7);
      if(e<1.2){ X.fillStyle='rgba(210,228,255,'+(e<.9?.95:.95*(1-(e-.9)/.3)).toFixed(2)+')'; X.fillRect(Math.round(q[0]),Math.round(q[1]+k*7),1,e<.7?1:2); }
      if(e>.7&&e<1.2){ X.globalCompositeOperation='lighter'; c.blot(X,'255,190,120',q[0],q[1]+8,6,.5*(1-(e-.7)/.5)); X.globalCompositeOperation='source-over'; } } }
    /* 끊긴 자리: 손가락 · 손목 · 팔꿈치에 불이 대신 들어찬다 */
    if(V.sev.length&&n==='ulan_reach'){ const hp=K.pt(n,'hand',fi,x,c.FL,f); if(hp) V.sev.forEach((s,i)=>{ const e=now-s.t, sp='ulan_sever_'+s.p; if(e<.6&&K.has(sp)) c.put(sp,hp[0]-i*3,hp[1]+4+i*5,1,Math.floor(e*10)); else if(K.has('fx_hand_burn')) c.put('fx_hand_burn',hp[0]-i*3,hp[1]+10+i*5,1,null,.9); }); }
    if(V.gs){ const e=now-V.gs.t, k=Math.min(1,e/1.3), gx=lerp(V.gs.x0,V.gs.x1,1-(1-k)*(1-k)); if(gx>-60) c.put(K.has('blade_melt')?'blade_melt':'prop_gs',c.sx(gx),c.FL-2,-1,null); } };
  /* 불: 몸에서 균열 쪽으로 뻗는 기둥(좋았던 날 = 크고 빠르게 · 삼켜 온 날 = 낮고 오래) */
  const flameDraw=(X,c)=>{ const f=V.fl; X.globalCompositeOperation='lighter';
    if(f){ const e=now-f.t, x=c.sx(V.ux)+18, good=f.kind==='good';
      if(good){ const n=K.nfr('flame_mem'); const fi=e*10<n?Math.floor(e*10):n-3+Math.floor(e*10)%3; c.put('flame_mem',x,c.FL,1,clamp(fi,0,n-1),f.vivid?1:.9); c.blot(X,'255,170,60',x,c.FL-36,44,.35); }
      else { c.put('flame_mem_lo',x,c.FL,1,null,.95); c.blot(X,'255,100,40',x,c.FL-18,30,.28); }
      if(!c.rm&&Math.floor(c.now*30)%2===0) K.part(V.ux+18+(K.rand()-.5)*10,c.FL-20-K.rand()*30,30+K.rand()*40,-10-K.rand()*20,.6,good?'#ffd27a':'#e0672a',2); }
    if(V.autoFl&&now-V.autoFl<1){ const x=c.sx(V.ux)+18,n=K.nfr('flame_mem'),fi=clamp(Math.floor((now-V.autoFl)*10),0,n-1); c.put('flame_mem',x,c.FL,1,fi,.9); }
    /* 가슴에 댄 대검: 누르고 있는 만큼 날이 달아오른다 */
    if(G&&G.ph==='A2'&&V.pose==='kneel'){ const tot=G.chestL.reduce((a,b)=>a+b,0)+F.chest.tail, k=clamp(G.cp/tot,0,1), x=c.sx(V.ux), q=K.pt('ulan_kneel_sword','hilt',chestHeld?2:0,x,c.FL,1)||[x+4,c.FL-30];
      c.blot(X,'255,120,40',q[0],q[1],8+k*26,(chestHeld?.35:.15)+k*.4); if(chestHeld&&!c.rm&&K.rand()<.3+k) K.part(q[0]+c.camX+(K.rand()-.5)*6,q[1]-K.rand()*20,(K.rand()-.5)*8,-12-K.rand()*16,.8,'#ffb347',2); }
    /* 불이 붙은 몸 · 진짜 불꽃(E 이후) */
    if(V.lit>0&&V.pose!=='down'&&V.pose!=='lap'){ const hp=heartOf(c); c.blot(X,'255,120,40',hp[0],hp[1],18+V.lit*16,.22*V.lit);
      if(G&&['E','F','F2','Gp','G'].includes(G.ph)&&K.has('flame_true')) c.put('flame_true',hp[0],hp[1]+28,1,null,.55+.45*(G.ph==='G'?Math.max(V.push,.4):.6)); }
    X.globalCompositeOperation='source-over'; };
  /* 자르기 그림: 찢기 예고(가는 세로 줄이 굵어진다) · 찢기(세로 칼날) · 가위질 */
  const cutsDraw=(X,c)=>{ X.globalCompositeOperation='lighter';
    if(V.tellD>0&&G&&G.fl&&G.fl.tearIn!=null){ const k=clamp(1-G.fl.tearIn/V.tellD,0,1), x=Math.round(c.sx(V.ux)+18), w=k<.5?1:k<.85?2:3;
      X.fillStyle='rgba(200,170,255,'+(.25+.6*k).toFixed(2)+')'; X.fillRect(x-(w>>1),0,w,c.FL); }
    if(V.cutX!=null&&now-V.cutX.t<.35){ const e=now-V.cutX.t, x=Math.round(c.sx(V.cutX.x)), y=Math.min(c.FL,e*900);
      for(let yy=0;yy<y;yy+=16) c.put('rift_tear',x,yy,1); X.fillStyle='rgba(255,255,255,'+(1-e/.35).toFixed(2)+')'; X.fillRect(x-1,0,2,Math.round(y)); }
    for(const s of V.snips){ const e=now-s.t; if(e<.3) c.put('rift_snip',c.sx(s.x),s.y,s.f,Math.floor(e*10)); }
    V.snips=V.snips.filter(s=>now-s.t<.3);
    X.globalCompositeOperation='source-over'; };
  /* 불티: 천장에서(다섯) · 등 뒤에서(이벨) 울란의 가슴으로 건너온다 */
  const fallsDraw=(X,c)=>{ if(!V.falls.length) return; X.globalCompositeOperation='lighter'; const hp=heartOf(c);
    for(const f of V.falls){ const k=clamp((now-f.t)/.9,0,1); if(k>=1) continue; const x0=c.sx(f.x,f.p),x=lerp(x0,hp[0],k),y=lerp(f.y,hp[1],k)-Math.sin(k*Math.PI)*(f.p<1?0:22);
      c.put('ember_soul',x,y+4,1); c.blot(X,'255,180,80',x,y,10,.6); if(!c.rm&&K.rand()<.5) K.part(x+c.camX,y,(K.rand()-.5)*12,(K.rand()-.5)*12,.5,'#ffd27a',2); }
    X.globalCompositeOperation='source-over'; };
  /* 북극성: 굴 저 끝 구멍 */
  const holeDraw=(X,c)=>{ if(V.star<=.01&&!(G&&['F','F2','Gp','G'].includes(G.ph))) return; const x=Math.round(c.VW*HOLE_X), a=Math.max(V.star,.15);
    if(K.has('hole')) c.put('hole',x,HOLE_Y+13,1,null,Math.min(1,.4+a)); if(V.star>.05){ X.globalCompositeOperation='lighter'; if(K.has('fx_star')) c.put('fx_star',x,HOLE_Y+12,1,null,V.star); c.blot(X,'200,220,255',x,HOLE_Y,14+10*V.star,.35*V.star); X.globalCompositeOperation='source-over'; } };
  const bgDraw=(X,c)=>{ const dt=Math.min(.05,c.dt||0); now+=dt;
    /* 부드럽게 따라간다 */
    const ek=Math.min(1,dt*(c.rm?12:5)); V.ux=lerp(V.ux,V.uxT,ek); V.ib=lerp(V.ib,V.ibT,Math.min(1,dt*1.6)); V.rx=lerp(V.rx,V.rxT,Math.min(1,dt*3)); V.ry=lerp(V.ry,V.ryT,Math.min(1,dt*2));
    V.dk=lerp(V.dk,V.dkT,Math.min(1,dt*1.5)); V.ceil=lerp(V.ceil,V.ceilT,Math.min(1,dt*.8)); V.star=lerp(V.star,V.starT,Math.min(1,dt*.7)); V.rshake=Math.max(0,V.rshake-dt*.6); V.rrec=Math.max(0,V.rrec-dt*.8);
    if(V.pose==='throw'&&now-V.throwT>.5) V.pose=G&&G.ph==='B'?'bare':'burn';
    if(V.ipose==='brace') V.ibT=V.uxT-12;
    K.ibel(V.ib);
    back(X,c); ceiling(X,c); holeDraw(X,c); riftDraw(X,c); ibelDraw(X,c); ulanDraw(X,c);
    /* 어둠: 횃불 · 이벨 · 울란의 불 · 균열 · 구멍 자리를 뚫는다 */
    const hp=heartOf(c), fk=V.fl?(V.fl.kind==='good'?1:.6):0, holes=[];
    for(const t of [22,232,390]) holes.push([c.sx(t,.7),70,44,.85]);
    holes.push([c.sx(V.ib),c.FL-20,26,.55]); holes.push([hp[0],hp[1],26+V.lit*30+fk*34,.55+.3*Math.max(V.lit,fk)]);
    if(V.rk!=='none') holes.push([c.sx(V.rx),V.rk==='small'?V.ry:c.FL-70,V.rk==='small'?22:40,.45]);
    if(V.star>.05) holes.push([c.VW*HOLE_X,HOLE_Y,30,.7*V.star]); if(V.ceil>.05) for(let i=0;i<5;i++){ const q=ceilPt(i); holes.push([c.sx(q[0],.6),q[1],14,.5*V.ceil]); }
    darkness(X,c,V.dk,holes);
    flameDraw(X,c); cutsDraw(X,c); fallsDraw(X,c);
    /* 균열의 보랏빛 · 마흔 번째 뒤 가장자리 떨림 */
    if(V.rk==='tall'){ X.globalCompositeOperation='lighter'; c.blot(X,'120,50,220',c.sx(V.rx),c.FL-70,30+(G&&G.forty?10*Math.abs(Math.sin(c.now*20)):0),.18); X.globalCompositeOperation='source-over'; } };
  const bgFore=(X,c)=>{ if(V.ash&&UI.jySpr&&UI.jySpr.part) UI.jySpr.part.ash(X,c,c.rm?24:70); };
  K.bg('fin6',{w:400,draw:bgDraw,fore:bgFore}); K.bg('fin6_ash',{w:400,draw:bgDraw,fore:bgFore});

  /* ── 대본 표시(f6_*) · 볼 자리 ── */
  const FIG={f6_ulan:()=>[V.ux+(V.pose==='crawl'?-10:4),V.pose==='crawl'||V.pose==='down'?K.FL-12:K.FL-30,1], f6_ibel:()=>[V.ib,K.FL-16,1],
    f6_rift:()=>[V.rx,V.rk==='small'?V.ry:K.FL-80,1], f6_ceil:()=>[V.ux+30,34,1], f6_hole:()=>[K.VW*HOLE_X,HOLE_Y,0], f6_lap:()=>[V.ux-4,K.FL-10,1]};
  for(const k in FIG) K.at(k,FIG[k]);
  const BEATS={
    f6_open:()=>{ reset(); V.pose='down'; V.ux=V.uxT=150; V.rk='small'; V.rx=V.rxT=300; V.ry=V.ryT=66; V.dk=V.dkT=.78; K.cam.bounds(400); K.cam.set(200); },
    f6_rift_move:()=>{ V.rxT=F.A.rx0; V.ryT=K.FL-44; K.sfx('jyTremble',1); },
    f6_crawl:()=>{ V.pose='crawl'; K.sfx('jyStepStone'); },
    f6_sword_chest:()=>{ V.pose='kneel'; V.uxT=F.A.to; K.sfx('jyTouch'); },
    f6_ignite:()=>{ V.pose='burn'; V.lit=1; V.dkT=.35; V.igT=now; K.sfx('jyIgnite',1); K.flash(.8); K.shake(3,.5,0,1); K.vib(.4,.8,500); ly({desp:.7,forge:1,company:0,star:0},.4);
      for(let i=0;i<40;i++){ const a=i/40*6.28; K.part(V.ux+Math.cos(a)*6,K.FL-28,Math.cos(a)*70,Math.sin(a)*40,.7,i%2?'#ffd27a':'#ff7a1a',1); } },
    f6_bright:()=>{ V.dkT=.08; K.flash(.6); K.sfx('jyBurnLong'); },
    f6_tear_open:()=>{ V.rk='tall'; V.rxT=V.uxT+40; K.sfx('jyTear',1); K.shake(4,.4,0,1); K.flash(.5); K.vib(.6,.4,300); },
    f6_drag:()=>{ V.gs=null; /* 던진 대검은 이제 이벨이 끈다(바닥에 하나 더 남지 않게) */ V.ipose='drag'; V.ib=Math.min(V.ib,V.ux-150); V.ibT=V.ux-26; K.sfxPan('jyDrag',1); },
    f6_brace:()=>{ V.ipose='brace'; V.ib=V.ibT=V.ux-12; K.sfx('jyThud'); },
    f6_ceiling:()=>{ V.ceilT=1; V.dkT=.5; K.sfx('jyStars'); ly({desp:.4,forge:.5,company:.25,star:0},2); },
    f6_hush:()=>{ V.hush=1; ly({desp:0,forge:0,company:0,star:0},.3); K.duck(.05,3); },
    f6_hole:()=>{ V.starT=1; },
    f6_shake:()=>{ V.rshake=2; K.shake(2,.8,1,0); K.sfx('jyTremble',1); },
    f6_answer:()=>{ V.lit=1; ly({desp:.15,forge:.6,company:.6,star:.8},2); K.flash(.25); },
    f6_close:()=>{ V.rk='close'; V.rw=.7; V.closeT=now; V.white=0; K.flash(1); K.shake(5,.8,0,1); K.vib(.8,1,900); V.push=0; V.on=0; },
    f6_ash:()=>{ V.ash=1; V.pose='down'; V.lit=0; V.dkT=.45; V.fl=null; },
    f6_end:()=>{ V.ash=1; V.rk='scar'; V.pose='down'; V.lit=0; V.dk=V.dkT=.45; V.fl=null; V.star=V.starT=1; V.ceil=V.ceilT=0; V.push=0; if(V.uxT<200) V.ux=V.uxT=UX(12); V.ib=V.ibT=V.ux-90; V.ipose='sit'; V.rx=V.rxT=V.ux+40; K.cam.bounds(400); K.cam.set(V.ux); },
    f6_lap:()=>{ V.pose='lap'; V.ipose='lap'; V.dkT=.28; },
    f6_tear_drop:()=>{ V.tearT=now; K.sfx('jyTear2'); K.duck(.1,4); }
  };
  for(let j=0;j<3;j++) BEATS['f6_auto'+j]=()=>{ V.autoFl=now; K.sfx('jyBurnGood'); K.shake(1,.2,1,0); };
  for(const k in BEATS) K.beat(k,BEATS[k]);

  /* ── 사건 → 그림 · 소리 ── */
  const ev=e=>{ const k=e.k;
    if(k==='play'){ Q.push(e); return; }
    if(k==='crawl'){ V.uxT=e.x; V.pf++; K.sfx('jyStepStone'); K.shake(1,.12,-1,0); return; }
    if(k==='early'){ V.earlyT=now; return; }
    if(k==='hold'){ chestHeld=e.on; if(!e.on&&G&&G.ci<G.chestL.length-1){ const L=T('fin_chest_hold'); if(L.length){ say1(L[chestW%L.length]); chestW++; } } else if(e.on) K.sfx('jyTouch'); return; }
    if(k==='chest'){ const l=T('fin_chest').filter(x=>x&&x.t)[e.i]; say1(l,'f6c'); return; }
    if(k==='ignite'){ V.pose='burn'; V.lit=1; return; }
    if(k==='ck'){ K.ck({f6:'B'}); return; }
    /* 가르치기: 조작 정보는 위의 안내 띠로만(이벨은 말리는 말만 한다 · 대본의 이벨 줄은 흘리지 않는다) */
    if(k==='teach'){ if(!said['t_'+e.st]){ said['t_'+e.st]=1;
        const TIP={tear:'세로로 찢는 자세 · 지금 타는 불길은 곧 통째로 잘린다 → 빨리 타는 기억(좋았던 날)을 태운다',snip:'실을 끊는 자세 · 타는 시간이 조금씩 깎인다 → 오래 타는 기억(삼켜 온 날)을 태운다'};
        if(TIP[e.st]&&K.tip) K.tip((said.tAny?'':'버티기 = 불이 오래 탄다 · 끊기 = 빨리 세게 탄다 — ')+TIP[e.st],6); said.tAny=1; } return; }
    if(k==='tell'){ K.sfx('jyTear',0); return; }
    if(k==='stance'){ K.sfx(e.st==='tear'?'jyTremble':'jySnip',e.st==='tear'?1:0); hudKey=''; return; }
    if(k==='line'){ if(e.key==='fin_40'){ { const L4=T('fin_40').filter(x=>x&&x.t), b4=L4.find(x=>x.t==='내 평생이다!')||L4.find(x=>x.s==='울란'); big(b4?b4.t:''); } fortyT=now; K.tempo(96); K.flash(.5); K.shake(3,.5,1,0); }
      K.say(T(e.key),e.key==='fin_throw'?'f6t':'f6'); return; }
    if(k==='burn'){ const m=MEM(e.id); V.fl={id:e.id,kind:e.kind,vivid:e.vivid,t:now}; V.bc={id:e.id,kind:e.kind,t:now}; K.sfx(e.kind==='good'?'jyBurnGood':'jyBurnLong'); if(m&&m.who!=null) K.sfx('jyMem',m.who);
      if(m&&m.burn) K.say([{s:'',t:m.burn}],'heat_f6'); K.shake(e.kind==='good'?2:1,.25,1,0); hudKey=''; return; }
    if(k==='tearTell'){ V.tellD=e.d; return; }
    if(k==='tear'){ V.cutX={x:V.ux+18,t:now}; K.sfx('jyTear',1); K.hitstop(3); K.shake(3,.25,0,1); cutN++; if(cutN%3===1){ const L=T('fin_cut'); say1(L[Math.floor(cutN/3)%L.length],'heat_f6'); } return; }
    if(k==='snip'){ V.snips.push({x:V.ux+12+K.rand()*12,y:K.FL-14-K.rand()*44,f:K.rand()<.5?1:-1,t:now}); K.sfx('jySnip'); return; }
    if(k==='cutFlame'){ V.fl=null; if(V.bc) V.bc.cut=now; V.tellD=0; hudKey=''; return; }
    if(k==='burnEnd'){ if(V.fl&&!K.rm()) for(let i=0;i<14;i++) K.part(V.ux+18+(K.rand()-.5)*14,K.FL-10-K.rand()*40,(K.rand()-.3)*30,-20-K.rand()*30,1.1,i%2?'#ffb347':'#8a8580',2);
      V.fl=null; V.bc=null; V.tellD=0; hudKey=''; return; }
    if(k==='forty'){ return; }
    if(k==='recoil'){ V.rrec=1.4; K.sfx('jyRecoil'); K.shake(2,.4,1,0); return; }
    if(k==='throw'){ V.pose='throw'; V.throwT=now; V.sword=0; V.gs={x0:V.ux-6,x1:V.ib-50,t:now}; K.sfx('jyThud'); K.sfxPan('jyDrag',1); return; }
    if(k==='look'){ V.pose=e.on?'look':'bare'; if(e.on){ K.duck(.4,1); V.fl=null; V.bc=null; } return; }
    if(k==='fail'){ V.fl=null; V.bc=null; K.flash(.2); K.sfx('jyRecoil'); hudKey=''; return; }
    if(k==='bottom'){ V.fl=null; V.bc=null; V.row=0; V.lit=.6; ly({desp:.8,forge:.25,company:0,star:0},2); hudKey=''; return; }
    if(k==='ember'){ const i=e.i, nm=T('fin_names').filter(x=>x&&x.t); big(i<5?(nm[i]&&nm[i].t):(nm[6]&&nm[6].t)); V.slot=i;
      if(i<5){ const q=ceilPt(i); V.falls.push({x:q[0],y:q[1],p:.6,t:now,ci:[3,9,14,20,26][i]}); K.layer(WHO[i],1,1.2); } else V.falls.push({x:V.ib,y:K.FL-24,p:1,t:now,ci:-1});
      K.sfx('jyEmberFall',i); V.lit=Math.min(1,V.lit+.1); ly({desp:Math.max(0,.4-i*.08),forge:.5+i*.08,company:Math.min(1,.25+(i+1)*.15),star:0},1.2); hudKey=''; return; }
    if(k==='and'){ const nm=T('fin_names').filter(x=>x&&x.t); big(nm[5]&&nm[5].t); K.duck(.3,1.6); return; }
    if(k==='steps'){ V.pose='reach'; V.step=0; V.row=0; V.slot=-1; say1(T('fin_steps')[0],'f6'); hudKey=''; return; }
    if(k==='reach'){ if(e.i===0) say1(T('fin_steps')[1],'f6'); return; }
    if(k==='walk'){ V.uxT=UX(G?G.units/F.unit:9+e.i+1); V.rxT=V.uxT+40; V.rw=Math.max(.3,1-(e.i+1)*.22); V.step=Math.min(2,e.i+1); K.sfx('jyStepLast'); return; }
    if(k==='sever'){ V.sev.push({p:e.p,t:now}); const L=T('fin_steps'); say1(L[2+e.i],'f6'); if(e.i===2){ say1(L[5],'f6'); say1(L[6],'f6'); }
      K.sfx('jySever'); K.hitstop(5,.4,.4); K.flash(.35); K.shake(3,.3,1,0); K.vib(.7,.5,250); return; }
    if(k==='call'){ V.rw=.15; V.lit=.5; return; }
    if(k==='answer'){ return; }
    if(k==='glast'){ const L=T('fin_last'); say1(L[e.i],'f6'); return; }
    if(k==='push'){ V.push=e.p; V.on=e.on; return; }
    if(k==='close'){ V.white=0; return; } };

  /* ── 장면 ── */
  const PA=[{k:'l',t:'◀',a:'기어간다'}], PA2=[{k:'atk',t:'가슴에',cls:'atk'}], PB=[{k:'l',t:'◀',a:'왼쪽 기억'},{k:'r',t:'▶',a:'오른쪽 기억'},{k:'atk',t:'태우기',cls:'atk'}],
    PD=[{k:'atk',t:'불티',cls:'atk'}], PE=[{k:'r',t:'한 걸음 ▶',a:'한 걸음'}], PF=[{k:'talk',t:'대답',cls:'atk'}], PG=[{k:'atk',t:'밀어 넣는다',cls:'atk'}], P0=[];
  const padOf=ph=>ph==='A'?PA:ph==='A2'?PA2:ph==='B'?PB:ph==='D'?PD:ph==='E'?PE:ph==='F'?PF:ph==='G'?PG:P0;
  const dir=w=>{ const g=K.glyph('move'),p=String(g).split(' '); return p.length>1?(w<0?p[0]:p[p.length-1]):(g+(w<0?' ←':' →')); };
  const kb=t=>h`<kbd class="jy-g">${t}</kbd>`;
  const hintOf=()=>{ if(!G) return ''; const ph=G.ph;
    if(ph==='A') return h`${kb(dir(-1))} 박자에 맞춰 바닥을 민다`;
    if(ph==='A2') return h`${K.gk('atk')} 누르고 있으면 대검을 가슴에 댄다`;
    if(ph==='B'){ if(G.endB) return ''; if(G.lookW>0) return h`${K.gk('atk')} 태운다 · ${kb(dir(1))} 선택`;
      return h`${kb(dir(-1))} ${kb(dir(1))} 기억 선택 · ${K.gk('atk')} 태운다`; }
    if(ph==='D') return G.ei<5||G.andD&&G.ei===5?h`${K.gk('atk')} 불티를 받는다`:'';
    if(ph==='E') return G.si<3?h`${kb(dir(1))} 길게 · 한 걸음`:'';
    if(ph==='F') return h`${K.gk('talk')} 대답한다`;
    if(ph==='G') return h`${K.gk('atk')} 길게 · 밀어 넣는다`;
    return ''; };
  const steps=()=>{ const u=G?G.units/F.unit:0; return Array.from({length:12},(_,i)=>h`<i class="${(i>=9?'l3 ':'')+(u>=i+1?'on':u>i?'half':'')}"></i>`); };
  const STN={tear:'세로로 찢기',snip:'실 끊기'};
  const hudOf=()=>{ const ph=G.ph;
    if(ph==='A') return h`<div class="f6h f6a"><span class="f6beat${G.crawlN%2?'':' on'}">팔</span><span class="f6beat${G.crawlN%2?' on':''}">다리</span><i class="f6cd"><u></u></i></div>`;
    if(ph==='A2') return h`<div class="f6h f6a"><span class="f6lab">가슴에</span><i class="f6cd wide"><u></u></i></div>`;
    if(ph==='B'){ const id=G.hand[G.cur], m=MEM(id), kd=id?MF.kindOf(G.o,id):'', fl=G.fl&&MEM(G.fl.id);
      return h`<div class="f6h f6b"><div class="f6st">${steps()}</div>
        <div class="f6card ${kd}">${G.endB?h`<b>${'남은 기억'}</b><small>${G.hand.length+'장'}</small>`:fl?h`<b>${fl.t}</b><small>${'타는 중'}</small>`:m?h`<b>${m.t}</b><small>${kd==='good'?'좋았던 날 · 빠르게 탄다':'삼켜 온 날 · 오래 탄다'}</small>`:h`<b>${'남은 기억 없음'}</b><small>${''}</small>`}</div>
        <div class="f6stn"><span class="${'now '+G.st}">${STN[G.st]}</span>${G.nst?h`<em>▸</em><span class="${'nx '+G.nst}">${STN[G.nst]}</span>`:''}<small>${'남은 '+G.hand.length}</small></div></div>`; }
    if(ph==='D'||ph==='E') return h`<div class="f6h f6b"><div class="f6st">${steps()}</div>${ph==='E'&&G.si<3?h`<span class="f6lab">${'한 걸음'}</span><i class="f6cd"><u></u></i>`:''}</div>`;
    if(ph==='G') return h`<div class="f6h f6a"><span class="f6lab">${'밀어 넣는다'}</span><i class="f6cd wide"><u></u></i></div>`;
    return null; };
  const hudKeyOf=()=>{ if(!G) return ''; const ph=G.ph; if(ph==='A') return 'A'+(G.crawlN%2); if(ph==='A2'||ph==='G') return ph;
    if(ph==='B') return ['B',G.cur,G.hand.length,G.st,G.nst,G.fl?G.fl.id:'',G.endB,Math.floor(G.units/F.unit*2),K.mode].join('|');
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
  const rowDraw=(X,c)=>{ if(!G) return; const ph=G.ph, show=K.mode==='scene'||K.mode==='cho';
    V.row=lerp(V.row,show&&(ph==='B'||ph==='D')?1:0,Math.min(1,(c.dt||0)*8)); if(V.row<.02) return;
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
        const id=G.hand[i], kd=MF.kindOf(G.o,id), match=!G.o.ember&&((kd==='good'&&G.st==='tear')||(kd==='held'&&G.st==='snip'));
        const sel=d===0, x=x0+d*sp, yy=y-(sel?4:0);
        card(X,id,x,yy,{a:G.endB?.35:sel?1:.62,glow:!G.endB&&match?(.18+.12*Math.sin(c.now*5)):0});
        if(sel&&!G.endB){ X.strokeStyle='#ffe8b0'; X.lineWidth=1; X.strokeRect(x-18.5,yy-46.5,37,49); X.fillStyle='#ffe8b0'; X.fillRect(x-1,y+1,3,1); X.fillRect(x,y,1,1); } } }
    else if(ph==='D'){ const sp=Math.min(38,Math.floor((c.VW-16)/6)), x0=Math.round(c.VW/2-sp*2.5);
      for(let i=0;i<6;i++){ const x=x0+i*sp, lit=i<G.ei, next=i===G.ei&&(i<5||G.andD);
        X.globalAlpha=lit?1:next?.75:.35; K.put('ember_slot',x,y,1,i); X.globalAlpha=1;
        if(lit){ X.globalCompositeOperation='lighter'; K.blot(X,'255,170,70',x,y-24,22,.4); X.globalCompositeOperation='source-over'; }
        if(next&&(c.rm||Math.floor(c.now*3)%2===0)){ X.strokeStyle='#ffe8b0'; X.strokeRect(x-17.5,y-45.5,35,47); } } }
    X.restore(); };
  const whiteDraw=(X,c)=>{ if(!G||G.ph!=='G'&&!(G.ph==='end'&&V.push>0)) return; const a=Math.min(.82,V.push*.8)*(V.on?1:.8); if(a<=0) return;
    X.save(); X.setTransform(1,0,0,1,0,0); X.fillStyle='rgba(255,248,232,'+a.toFixed(3)+')'; X.fillRect(0,0,c.VW,c.VH); X.restore();
    if(!c.rm&&V.on) for(let i=0;i<3;i++) K.part(V.ux+10,K.FL-20-K.rand()*50,60+K.rand()*80,(K.rand()-.5)*30,.7,i%2?'#fff4d8':'#ffb347',2); };

  /* 장면 정의 */
  let lastPad=null;
  /* 터치 버튼은 누르고 있는 동안 바꾸지 않는다(누른 버튼이 사라지면 뗀 것을 모른다) */
  const setPad=I=>{ const p=K.mode==='scene'&&G?padOf(G.ph):P0; if(p!==lastPad&&!(I&&(I.l||I.r||I.atk))){ lastPad=p; K.pad(p); } };
  const setRowCls=on=>{ const v=document.getElementById('jyv'); if(v) v.classList.toggle('f6row',!!on); };
  UI.jy.scene('final',{
    pad:P0,
    enter(sc,S,kit,o){ const atB=!!(o&&o.sub&&o.sub.f6==='B');
      G=JY.mnew('final',o.seed,atB?{atB:1}:{},S); B0T=MF.bot(o.seed,{}); Q=[]; busy=0; picking=0; said={}; hintKey=''; hudKey=''; lastLy=''; lastPad=null; chestHeld=0; chestW=0; cutN=0; fortyT=-9;
      if(atB){ reset(); V.pose='push'; V.ux=V.uxT=F.A.to; V.rk='tall'; V.rx=V.rxT=F.A.to+40; V.lit=1; V.dk=V.dkT=.12; V.ib=V.ibT=60; V.ipose='look'; V.sword=1; }
      else { if(V.pose!=='crawl'){ reset(); V.pose='crawl'; } V.ux=V.uxT=G.ux; V.rk='small'; V.rxT=G.rx; V.ryT=K.FL-44; V.ipose='sit'; V.ib=V.ibT=60; }
      kit.cam.bounds(400); kit.cam.y(0); kit.cam.set(V.ux+30); ly(atB?{desp:.7,forge:.3,company:0,star:0}:{desp:.9,forge:0,company:0,star:0},.4);
      if(atB) kit.say([{s:'울란*',t:'..아니. 아직 태울 것이 있다.'}],'f6'); },
    step(dt,inp,kit){ if(!G) return; if(picking) return;
      JY.mstep(G,dt,inp); for(const e of G.ev) ev(e);
      /* 셈이 지금 그리는 자리 */
      if(G.ph==='A'){ V.uxT=G.ux; V.rxT=G.rx; }
      if(G.ph==='B'||G.ph==='D'){ V.uxT=UX(Math.min(12,G.units/F.unit)); if(V.rk==='tall') V.rxT=V.uxT+40-(V.rrec>0?0:0); if(G.ph==='B'&&V.pose==='burn') V.pose=G.thrown?'bare':'push'; }
      if(G.ph==='B'&&!G.looking&&V.pose==='look') V.pose='bare';
      /* 불의 세기 = forge 겹 */
      if(G.ph==='B'){ const f=G.fl; ly({desp:G.forty?.5:.7,forge:f?(f.kind==='good'?1:.55):.15,company:0,star:0},.3); }
      if(G.ph==='E'&&G.si<3&&G.sH>0) ly({desp:.3,forge:.6+G.sH*.4,company:1,star:0},.3);
      if(G.ph==='G'){ const p=G.pushP; ly({desp:Math.max(0,.15-p*.15),forge:.6+.4*p,company:.6+.4*p,star:.8+.2*p},.2); }
      /* 카메라 */
      const cy=(G.ph==='B'||G.ph==='D')&&K.mode==='scene'?-30:0; kit.cam.y(cy);
      kit.cam.to(G.ph==='A'||G.ph==='A2'?Math.max(K.VW/2,Math.min(V.ux+40,V.ib+K.VW/2-14)):G.ph==='D'?V.ux+20:V.ux+50);
      setRowCls(G.ph==='B'||G.ph==='D');
      /* 이름: 선택지 하나 */
      if(G.cho&&!busy&&!Q.length&&!picking){ picking=1; kit.choice(JY.cho('fin_name').map(c=>({t:c.t})),{keep:1,title:'이름을 대라, 필멸자.',bust:'ulan',then:i=>{ picking=0; if(G) JY.msay(G,i|0); }}); return; }
      pump();
      if(!busy&&!Q.length&&JY.mdone(G)==='win'){ const r=MF.result(G); setRowCls(0); kit.done(Object.assign({r:'win'},r)); return; }
      if(K.mode==='scene'){ const hk=G.ph+'|'+K.glyph('atk')+K.glyph('move')+'|'+(G.ph==='B'?(G.lookW>0?1:0)+''+G.endB:G.ph==='D'?G.ei+''+G.andD:G.ph==='E'?G.si:'');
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
    exit(){ G=null; Q=[]; busy=0; picking=0; setRowCls(0); K.hint(''); big(''); lastPad=null; },
    bot(){ if(!G||!B0T) return null; const I=B0T.inp(G)||{}; return {l:!!I.l,r:!!I.r,u:0,d:0,atk:!!(I.atk||I.atkP),roll:0,atkP:!!I.atkP,rollP:0,talkP:!!I.talkP,actP:0}; },
    peek(){ return G?{ph:G.ph,ux:G.ux,crawl:G.crawlN,units:+G.units.toFixed(1),step:+(G.units/F.unit).toFixed(2),hand:G.hand.length,cur:G.cur,st:G.st,nst:G.nst,fl:G.fl?G.fl.id:null,burned:G.burned.length,cuts:G.cuts,
      ei:G.ei,si:G.si,push:+G.pushP.toFixed(2),cho:G.cho,q:Q.length,busy,fails:G.fails,thrown:G.thrown,looked:G.looked,kept:G.kept.length}:null; } });
})();
