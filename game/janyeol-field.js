/* 잔열 · 걷기 장면의 셈(JY.MODE.field): 서장 대장간(c0_forge) · 1장 설원 길(c1_snow) · 3장 갱도(c3_tunnel) · 3장 도망(c3_escape) · 종장 이벨(c7_ash · c7_road · c7_forge).
   화면은 ui/screens/janyeol-field.js. node로도 읽힌다. 난수는 판의 씨앗으로만(rng) · 이야기 상태 S에서 읽은 것은 make가 G.o에 적는다(리플레이는 G.o로 다시 만든다).
   틀: make(seed,o,S) → G · step(G,dt,입력) · say(G,i) 선택지 · done(G) → null|'next'|'down' · result(G) → {mem,vivid,flag,tro} · bot(bseed,o) → {inp(G),pick(G)}
     입력은 JY.unmask2 꼴({l,r,u,d,mx,my,atk 누르고 있음,roll,atkP,rollP,talkP,actP}). 「누르고 있기」는 공격 버튼(atk)이다(행동 버튼은 누른 걸음만 안다).
   사건 G.ev(화면이 읽는다): {k:'play',key} 대본을 튼다(셈은 그동안 멈춘 것과 같다 — 화면은 대본 동안 step을 부르지 않는다) · {k:'reply',cho,i} 고른 말의 대답 ·
     {k:'line',key,i} 흘리는 줄 · {k:'mem',id,vivid} 기억 카드 · {k:'tro',id} · {k:'sfx',n,a} · 장면마다의 연출 사건(아래 각 장면).
   G.cho = 고를 선택지 열쇠(JY.CHO) · G.choL = 고를 수 있는 원래 번호들. 모든 대본 · 줄은 game/janyeol-d0.js. 숫자는 DESIGN c0 · c1 · c3 · c7 문서. */
var JY=(typeof JY!=='undefined'&&JY)?JY:(typeof module!=='undefined'?require('./janyeol.js'):{});
(J=>{ 'use strict';
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const rngOf=s=>{ let a=(s>>>0)||1; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; };
  const ev=(G,o)=>{ G.ev.push(o); return o; };
  const play=(G,key)=>ev(G,{k:'play',key});
  const line=(G,key,i)=>ev(G,{k:'line',key,i:i|0});
  const memGet=(G,id,vivid)=>{ if(G.o.mem.includes(id)||G.mem.includes(id)) return false; G.mem.push(id); if(vivid) G.vivid.push(id); ev(G,{k:'mem',id,vivid:vivid?1:0}); return true; };
  const tro=(G,id)=>{ if(!G.tro.includes(id)){ G.tro.push(id); ev(G,{k:'tro',id}); } };
  /* 걷기: 입력 가로 mx · 빠르기 sp · 벽 lo/hi */
  const walk=(U,mx,sp,dt,lo,hi)=>{ U.mv=0; if(mx){ U.face=mx; const nx=clamp(U.x+mx*sp*dt,lo,hi); U.mv=Math.abs(nx-U.x)>1e-6?mx:0; U.x=nx; } };

  /* ════ 서장 · 대장간 ════ */
  const C0={W:400,X0:64,SP:60,R:26,door:34,coal:196,blade:322,grip:354,pommel:372,touch:336,ib0:238,ib1:292,
    palm:{rise:24,cap:18,fall:30,short:.6,max:2.4,idle:4},touchAuto:4};
  const c0={
    make(G,o){ G.W=C0.W; G.u={x:C0.X0,face:1,mv:0}; G.ib={x:C0.ib0,face:-1}; G.ph='coal'; G.seen={}; G.poke=0; G.g=0; G.p=null; G.recT=0; G.sw=0; G.auto=0;
      if(o.from==='c0_pouch'){ G.u.x=C0.touch-14; G.ib.x=C0.ib1; G.ph='mine'; G.seen={blade:1,grip:1,pommel:1}; G.pending='pouch'; } },
    pts(G){ const a=[{id:'ibel',x:G.ib.x,w:'이벨'},{id:'door',x:C0.door,w:'문'}];
      if(G.ph==='coal') a.push({id:'coal',x:C0.coal,w:'화로'});
      if(G.ph==='sword'){ for(const [id,w] of [['blade','날'],['grip','손잡이'],['pommel','자루 끝']]) if(!G.seen[id]) a.push({id,x:C0[id],w}); }
      if(G.ph==='touch') a.push({id:'touch',x:C0.touch,w:''});
      return a; },
    step(G,dt,I){ const U=G.u;
      if(G.pending==='pouch'){ G.pending=null; play(G,'c0_mine'); G.cho='c0_reason'; G.choL=[0,1,2]; return; }
      if(G.ph==='palm'){ const P=G.p; U.mv=0; P.t+=dt;
        if(P.fail){ G.g=Math.max(0,G.g-C0.palm.fall*dt); P.ft+=dt; if(P.ft>=.7){ G.ph='sword'; G.ib.x=C0.ib1; G.g=0; play(G,'c0_palm'); ev(G,{k:'palmEnd'}); } return; }
        if(I.atk){ if(!P.on){ P.on=1; P.h=0; ev(G,{k:'press'}); } P.h+=dt; G.g=Math.min(C0.palm.cap,G.g+C0.palm.rise*dt);
          if(P.h>=.5&&!P.l0){ P.l0=1; line(G,'c0_palm_hold',0); } if(P.h>=1.4&&!P.l1){ P.l1=1; line(G,'c0_palm_hold',1); }
          if(P.h>=C0.palm.max) c0.fail(G); }
        else if(P.on){ P.on=0; if(P.h<C0.palm.short&&!P.shortUsed){ P.shortUsed=1; line(G,'c0_palm_short',0); G.g=0; P.idle=0; } else c0.fail(G); }
        else { P.idle+=dt; G.g=Math.max(0,G.g-C0.palm.fall*dt); if(P.idle>=C0.palm.idle) c0.fail(G); }
        return; }
      if(G.ph==='walkTo'){ const d=C0.touch-U.x; if(Math.abs(d)<1.5){ U.x=C0.touch; U.mv=0; U.face=1; c0.touch(G); } else walk(U,Math.sign(d),C0.SP,dt,14,C0.W-14); return; }
      walk(U,I.mx,C0.SP,dt,16,C0.W-16);
      if(G.ph==='touch'){ G.recT+=dt; if(G.recT>=C0.touchAuto){ G.auto=1; G.ph='walkTo'; ev(G,{k:'autoHand'}); return; } }
      G.ib.face=U.x<G.ib.x?-1:1;
      if(I.actP){ const p=c0.near(G); if(p) c0.act(G,p); } },
    near(G){ let b=null,bd=C0.R+1; for(const p of c0.pts(G)){ const d=Math.abs(p.x-G.u.x); if(d<bd){ bd=d; b=p; } } return b; },
    act(G,p){ const U=G.u;
      if(p.id==='ibel'){ line(G,'c0_poke',Math.min(2,G.poke++)); return; }
      if(p.id==='door'){ line(G,'c0_door_out',0); U.x+=14; U.face=1; ev(G,{k:'turn'}); return; }
      if(p.id==='coal'){ U.x=C0.coal-12; U.face=1; G.ph='palm'; G.p={t:0,h:0,on:0,idle:0,fail:0,ft:0,shortUsed:0}; play(G,'c0_coal_in'); ev(G,{k:'palm'}); return; }
      if(G.ph==='sword'&&C0[p.id]&&!G.seen[p.id]){ G.seen[p.id]=1; U.face=p.x>U.x?1:-1; play(G,'c0_x_'+p.id);
        if(Object.keys(G.seen).length>=3){ play(G,'c0_recognize'); G.ph='touch'; G.recT=0; } return; }
      if(p.id==='touch'){ U.face=1; c0.touch(G); } },
    fail(G){ const P=G.p; if(P.fail) return; P.fail=1; P.ft=0; if(G.o.ember) ev(G,{k:'span'}); ev(G,{k:'fizzle'}); },
    touch(G){ G.ph='mine'; ev(G,{k:'touch',auto:G.auto}); play(G,'c0_touch'); play(G,'c0_mine'); G.cho='c0_reason'; G.choL=[0,1,2]; },
    say(G,i){ if(G.cho!=='c0_reason'||!G.choL.includes(i)) return false; G.cho=null; ev(G,{k:'reply',cho:'c0_reason',i}); if(i===0) G.sw=1; G.pick=i; play(G,'c0_pouch'); G.ph='end'; G.fin=1; tro(G,'t_silver'); return true; },
    result(G){ return {flag:Object.assign({cho_c0_reason:G.pick|0},G.sw?{sw:(G.o.sw|0)+1}:{})}; },
    bot(G,B){ if(G.ph==='palm'){ return {atk:G.p.t<1.2}; } const ps=c0.pts(G).filter(p=>p.id!=='ibel'&&p.id!=='door'); if(!ps.length) return {}; const p=ps[0],d=p.x-G.u.x; if(Math.abs(d)<6) return {actP:B.r()<.5}; return d>0?{r:1}:{l:1}; } };

  /* ════ 1장 · 설원 길 ════ */
  const C1={W:2480,END:2380,U0:40,I0:80,usp:54,isp:46,zone:[26,46],lag:90,slow:30,gust:[8,12,2],gustE:[5,8,2.6],
    trig:[{x:60,k:'walk0'},{x:300,k:'pass'},{x:760,k:'dan'}],step:220,fei:260,
    em:{rise:.6,up:30,fall:18,sway:10,per:1.2,wind:30,y0:80,land:148,catchY:110,R:12,lost:120,lostE:80,gap:1.2},
    MEM:{pass:['m_pass'],dan:['m_eve','m_wood','m_debt'],yor:['m_drink'],mira:['m_hand'],dorn:['m_lots'],fei:['m_crybaby']},ALL:8,WHO:['yor','mira','dorn'],
    /* 회상 놀이(PLAY 3단계 · 실패 없음): 그 사람의 첫 불티를 잡으면 짧은 회상이 열린다 = 4장에서 그 사람에게 쓸 몸짓의 예습.
       n 번 신호(cue) · 신호마다 예고 tell초 뒤 창 win초 안에 맞는 입력(key) · 신호 사이 gap · hold면 누르고 있기 총 hold초 · 최대 cap초면 저절로 끝 */
    PLAYM:{m_drink:{who:'yor',key:'rollP',n:3,tell:.9,win:.45,gap:1.1,cap:12},
      m_hand:{who:'mira',key:'grdP',n:3,tell:.8,win:.35,gap:1.0,cap:12},
      m_lots:{who:'dorn',key:'actP',n:3,tell:.7,win:.4,gap:.9,cap:12},
      m_crybaby:{who:'fei',key:'hold',hold:3,cap:12},
      m_eve:{who:'dan',key:'walk',hold:3,cap:12}}};
  const c1={
    make(G,o){ G.W=C1.W; G.u={x:C1.U0,face:1,mv:0}; G.ib={x:C1.I0,face:1,st:'walk',mv:1}; G.ti=0; G.told=[]; G.next=null; G.stop=0; G.embers=[]; G.lostSaid=0; G.vivSaid=0; G.gustSaid=0;
      G.zone=0; G.walkT=0; G.lagSaid=0; G.lagI=0; G.aheadT=-99; G.picked=0; G.gust=0; G.gT=0; G.nextG=c1.gNext(G); G.pre=0; G.waitT=0;
      if(o.from==='c1_t_dan'){ G.ib.x=700; G.u.x=660; G.ti=2; } },
    gNext(G){ const g=G.o.ember?C1.gustE:C1.gust; return G.t+g[0]+(g[1]-g[0])*G.r(); },
    /* 다음 멈춤 자리(이벨의 x): 장 표의 트리거 · 선택 뒤 +220 · 마지막 단원 +260 */
    target(G){ if(G.ti<C1.trig.length) return C1.trig[G.ti].x; return G.next!=null?G.next:C1.END; },
    spawn(G,story,x){ const ids=C1.MEM[story]||[]; let k=0; for(const id of ids){ if(G.o.mem.includes(id)) continue; const dim=story==='fei';
        G.embers.push({id,x:x+(k-(ids.length-1)/2)*14,y:C1.em.y0,st:'wait',t0:G.t+k*C1.em.gap+(dim?.8:0),ph:G.r()*6,dim:dim?1:0,dx:0}); k++; } },
    arrive(G){ const ib=G.ib, X=ib.x;
      if(G.ti<C1.trig.length){ const tg=C1.trig[G.ti++];
        if(tg.k==='walk0') return;   /* 첫 멈춤: 줄 없이 지나간다(원작에 없는 줄은 뺐다) */
        if(tg.k==='pass'){ play(G,'c1_t_pass'); G.sp={st:'pass',x:X+120}; ev(G,{k:'story',s:'pass'}); return; }
        if(tg.k==='dan'){ play(G,'c1_t_dan'); G.sp={st:'dan',x:X+120}; G.cho='c1_who'; G.choL=[0,1,2]; ev(G,{k:'story',s:'dan'}); return; } }
      if(G.phase==='who2'){ const left=[0,1,2].filter(i=>!G.told.includes(C1.WHO[i])); if(left.length>=2){ play(G,'c1_who2'); G.cho='c1_who'; G.choL=left; return; }
        const i=left[0]; play(G,'c1_who3'); c1.tell(G,i); return; }
      if(G.phase==='fei'){ play(G,'c1_fei'); c1.spawnStory(G,'fei',X+120); G.phase='end'; G.next=C1.END; return; }
      if(G.phase==='end'&&X>=C1.END-1) G.fin=1; },
    spawnStory(G,s,x){ G.pend=G.pend||[]; G.pend.push([s,x]); ev(G,{k:'story',s}); },
    tell(G,i){ const who=C1.WHO[i]; G.told.push(who); ev(G,{k:'reply',cho:'c1_who',i}); c1.spawnStory(G,who,G.ib.x+120);
      if(G.told.length<3){ G.phase='who2'; G.next=G.ib.x+C1.step; } else { G.phase='fei'; G.next=G.ib.x+C1.fei; } },
    say(G,i){ if(G.cho!=='c1_who'||!G.choL.includes(i)) return false; G.cho=null; G.choL=null;
      if(G.sp&&G.sp.st==='dan'){ c1.spawnStory(G,'dan',G.sp.x); G.sp=null; } c1.tell(G,i); return true; },
    step(G,dt,I){ const U=G.u, ib=G.ib, E=C1.em;
      if(G.mp){ c1.memStep(G,dt,I); return; }
      /* 대본이 끝난 뒤 첫 걸음: 이야기의 불티를 띄운다 */
      if(G.sp&&!G.cho){ c1.spawnStory(G,G.sp.st,G.sp.x); G.sp=null; }
      if(G.pend&&G.pend.length){ for(const [s,x] of G.pend) c1.spawn(G,s,x); G.pend=[]; }
      /* 바람 */
      const gs=G.o.ember?C1.gustE:C1.gust;
      if(!G.gust&&G.t>=G.nextG-1&&!G.pre){ G.pre=1; ev(G,{k:'gustPre'}); }
      if(!G.gust&&G.t>=G.nextG){ G.gust=1; G.gT=gs[2]; ev(G,{k:'gust'}); ev(G,{k:'sfx',n:'jyWind'}); if(!G.gustSaid){ G.gustSaid=1; ev(G,{k:'gustTip'}); } }
      if(G.gust){ G.gT-=dt; if(G.gT<=0){ G.gust=0; G.pre=0; G.nextG=c1.gNext(G); } }
      const wk=G.gust?.6:1;
      /* 이벨: 다음 자리까지 걷고, 처진 울란을 기다린다 */
      const tgt=c1.target(G), d=ib.x-U.x; ib.mv=0;
      if(d>C1.lag&&ib.st!=='turn'){ ib.st='turn'; ib.face=-1; if(!G.lagSaid){ G.lagSaid=1; line(G,'c1_wait',G.lagI++%3); } }
      if(ib.st==='turn'&&d<=C1.zone[1]){ ib.st='walk'; ib.face=1; G.lagSaid=0; }
      if(ib.st==='walk'){ if(ib.x<tgt){ ib.x=Math.min(tgt,ib.x+C1.isp*wk*dt); ib.mv=1; ib.face=1; } else if(Math.abs(d)<=70||d<0){ ib.st='stop'; c1.arrive(G); } }
      else if(ib.st==='stop'){ if(ib.x<c1.target(G)&&!G.cho) ib.st='walk'; else if(G.phase==='end'&&ib.x>=C1.END-1&&U.x>=ib.x-60) G.fin=1; }
      /* 울란 */
      let sp=C1.usp*wk; if(d<C1.zone[0]&&I.mx>0) sp=Math.min(sp,C1.slow*wk);
      walk(U,I.mx,sp,dt,14,C1.W-14);
      if(d<-4&&I.mx>0&&G.t-G.aheadT>14&&ib.st==='walk'){ G.aheadT=G.t; line(G,'c1_ahead',0); }
      if(ib.mv){ G.walkT+=dt; if(d>=C1.zone[0]&&d<=C1.zone[1]) G.zone+=dt; }
      /* 불티 */
      const lost=G.o.ember?C1.em.lostE:C1.em.lost, fk=G.o.ember?1.3:1;
      let best=null,bd=1e9;
      for(const e of G.embers){ if(e.st==='gone'||e.st==='got') continue;
        if(e.st==='wait'){ if(G.t>=e.t0){ e.st='rise'; e.a=0; ev(G,{k:'emberUp',id:e.id,x:e.x}); } else continue; }
        if(e.st==='rise'){ e.a+=dt; e.y=E.y0-E.up*clamp(e.a/E.rise,0,1); if(e.a>=E.rise){ e.st='fall'; e.a=0; e.bx=e.x; } }
        else if(e.st==='fall'){ e.a+=dt; e.y+=E.fall*fk*dt; e.dx+=(G.gust?E.wind*(e.dim?1.8:1):0)*dt; e.x=e.bx+e.dx+Math.sin((e.a/E.per)*Math.PI*2+e.ph)*E.sway;
          if(e.y>=E.land){ e.y=E.land; e.st='land'; ev(G,{k:'emberLand',id:e.id,x:e.x}); } }
        else if(e.st==='land'){ if(U.x-e.x>lost){ e.st='gone'; ev(G,{k:'emberLost',id:e.id,x:e.x}); if(!G.lostSaid){ G.lostSaid=1; line(G,'c1_lost',0); } continue; } }
        const dx=Math.abs(e.x-U.x); if(dx<=E.R&&((e.st==='fall'&&e.y>=E.catchY)||e.st==='land')&&dx<bd){ bd=dx; best=e; } }
      G.reach=best?best.id:null;
      if(I.actP&&best){ const v=best.st==='fall'; best.st='got'; G.picked++; memGet(G,best.id,v); ev(G,{k:'catch',id:best.id,x:best.x,y:best.y,vivid:v?1:0});
        if(C1.PLAYM[best.id]&&!(G.mpDone||[]).includes(best.id)) c1.memStart(G,best.id);
        if(v&&!G.vivSaid){ G.vivSaid=1; line(G,'c1_vivid',0); } }
      if(G.fin&&!G.end){ G.end=1; const all=Object.values(C1.MEM).reduce((a,b)=>a+b.length,0);
        if(G.picked>=all) tro(G,'t_two'); if(G.walkT>0&&G.zone/G.walkT>.8) tro(G,'t_steps'); } },
    memStart(G,id){ const P=C1.PLAYM[id]; G.mpDone=G.mpDone||[]; G.mpDone.push(id); G.mp={id,who:P.who,t:0,i:0,ph:'gap',pt:.8,ok:0,h:0}; G.u.mv=0; G.ib.mv=0; ev(G,{k:'memStart',id,who:P.who,n:P.n||0,hold:P.hold||0}); },
    memStep(G,dt,I){ const m=G.mp, P=C1.PLAYM[m.id]; m.t+=dt; G.u.mv=0; G.ib.mv=0;
      const end=()=>{ ev(G,{k:'memEnd',id:m.id,who:m.who,ok:m.ok,n:P.n||1}); G.mp=null; };
      if(m.t>=P.cap){ end(); return; }
      if(P.key==='hold'||P.key==='walk'){ const on=P.key==='hold'?!!(I.atk||I.grd||I.d):!!I.r; if(on){ m.h+=dt; if(P.key==='walk') G.u.x=Math.min(G.W-20,G.u.x+C1.usp*.5*dt); }
        const q=Math.floor(m.h/P.hold*4); if(q>m.i){ m.i=q; ev(G,{k:'memTick',id:m.id,who:m.who,q}); } if(m.h>=P.hold){ m.ok=1; end(); } return; }
      m.pt-=dt;
      if(m.ph==='gap'){ if(m.pt<=0){ if(m.i>=P.n){ end(); return; } m.ph='tell'; m.pt=P.tell; ev(G,{k:'memCue',id:m.id,who:m.who,i:m.i,t:P.tell,win:P.win}); } return; }
      if(m.ph==='tell'){ if(I[P.key]&&m.pt<=P.win){ m.ok++; ev(G,{k:'memHit',id:m.id,who:m.who,i:m.i,ok:1}); m.i++; m.ph='gap'; m.pt=P.gap; return; }
        if(I[P.key]&&m.pt>P.win){ ev(G,{k:'memHit',id:m.id,who:m.who,i:m.i,ok:0,early:1}); m.i++; m.ph='gap'; m.pt=P.gap; return; }
        if(m.pt<=-.15){ ev(G,{k:'memHit',id:m.id,who:m.who,i:m.i,ok:0}); m.i++; m.ph='gap'; m.pt=P.gap; } } },
    result(G){ const ord=G.told.map(w=>C1.WHO.indexOf(w)+1).join(''); return {flag:ord?{c1order:+ord}:{}}; },
    bot(G,B){ const U=G.u,E=C1.em; let tx=G.ib.x-36;
      if(G.mp){ const m=G.mp, P=C1.PLAYM[m.id]; if(P.key==='hold') return {atk:1}; if(P.key==='walk') return {r:1}; if(m.ph==='tell'&&m.pt<=P.win-.1) return {[P.key]:1}; return {}; }
      const tgt=G.embers.filter(e=>e.st==='fall'||e.st==='land'||e.st==='rise').sort((a,b)=>a.x-b.x)[0];
      if(tgt&&tgt.x<G.ib.x+160){ tx=tgt.x; if(Math.abs(tgt.x-U.x)<=8&&(tgt.st==='land'||(tgt.st==='fall'&&tgt.y>=E.catchY+B.r()*20))) return {actP:1}; }
      const d=tx-U.x; if(Math.abs(d)<3) return {}; return d>0?{r:1}:{l:1}; } };

  /* ════ 3장 · 갱도(기도 소리를 따라) ════
     갈림길 셋(그림의 자리 · 옆 굴의 방향: 위 · 아래 · 위). 갈림길마다 옆 굴(↑/↓)과 곧은 길(→) 가운데 하나만 기도 소리 쪽이다(씨앗).
     E = 귀 기울이기(옆 굴 쪽 → 곧은 길 쪽 차례로 들어 본다 · 큰 쪽이 맞다). 틀리면 무너진 갈래에 막혀 되돌아온다. */
  const C3={W:1100,SP:60,forks:[300,640,900],dir:[-1,1,-1],dead:120,lines:[100,420,720],listen:[.8,.7,.7],hold:.8,END:1060};
  const c3t={
    make(G){ G.W=1200; G.u={x:30,face:1,mv:0}; G.ib={x:60,face:1}; G.fi=0; G.ok=C3.forks.map(()=>G.r()<.5?1:0); G.br=null; G.deadN=0; G.dead=0; G.li=0; G.lis=null; G.lisSaid=0; G.lastMy=0; G.passed=-1; },
    step(G,dt,I){ const U=G.u, fx=C3.forks[G.fi], sd=C3.dir[G.fi];
      if(G.lis){ const L=G.lis,a=C3.listen; L.t+=dt; const ph=L.t<a[0]?'tilt':L.t<a[0]+a[1]?'side':L.t<a[0]+a[1]+a[2]?'str':'';
        if(ph!==L.ph){ L.ph=ph; if(ph==='side'||ph==='str') ev(G,{k:'listen',ph,dir:sd,loud:(ph==='side'?1:0)===G.ok[G.fi]?1:0}); if(!ph){ G.lis=null; ev(G,{k:'listenEnd'}); } }
        U.mv=0; return; }
      if(G.br){ const B=G.br; B.t+=dt;
        if(B.ph==='in'){ U.mv=1; if(B.t>=.7){ if(B.ok){ G.br=null; U.x=fx+60; G.fi++; ev(G,{k:'fadeIn',out:1}); } else { B.ph='dead'; B.t=0; U.x=fx+20; ev(G,{k:'fadeIn',dead:1}); } } return; }
        if(B.ph==='dead'){ /* 옆 굴 안: 짧은 굴 끝에 돌무더기 */ walk(U,I.mx,C3.SP,dt,fx+10,fx+C3.dead); if(U.x>=fx+C3.dead-1||B.t>4) c3t.deadEnd(G,B); return; }
        if(B.ph==='back'){ if(B.t>.9){ U.face=-1; U.x-=C3.SP*dt; U.mv=-1; } else U.mv=0; if(B.t>=2){ G.br=null; U.x=fx-2; U.face=1; U.mv=0; ev(G,{k:'fadeIn',back:1}); } return; }
        return; }
      /* 곧은 길이 틀렸으면 갈림길 너머 dead에 돌무더기 */
      const wall=G.passed===G.fi?fx+C3.dead:fx!=null?fx:C3.END+20;
      walk(U,I.mx,C3.SP,dt,14,wall);
      G.ib.x+=clamp(U.x+28-G.ib.x,-70*dt,70*dt); G.ib.face=1;
      if(G.li<C3.lines.length&&U.x>=C3.lines[G.li]){ line(G,'c3_walk',G.li); G.li++; }
      if(G.passed===G.fi){ if(U.x>=fx+C3.dead-1){ if(G.ok[G.fi]===0){ G.passed=-1; G.fi++; ev(G,{k:'pass'}); } else { G.br={ph:'back',t:0,str:1}; G.passed=-1; G.atF=-1; G.deadN++; G.dead++; line(G,'c3_dead',G.deadN%3===1?0:G.deadN%3===2?1:2); ev(G,{k:'pillar',x:fx+C3.dead}); ev(G,{k:'sfx',n:'jyDrip'}); } } return; }
      if(fx!=null&&U.x>=fx-1){ if(!G.lisSaid){ G.lisSaid=1; line(G,'c3_listen',0); ev(G,{k:'listenTip'}); }
        /* 갈림길에 닿으면 한 번 멈춘다: →를 뗐다가 다시 눌러야 곧은 길 */
        if(G.atF!==G.fi){ G.atF=G.fi; G.rel=I.mx>0?0:1; G.atT=0; ev(G,{k:'fork',dir:sd}); }
        G.atT=(G.atT||0)+dt; if(I.mx<=0) G.rel=1; else if(G.atT>=C3.hold) G.rel=1; /* →를 계속 누르고 있어도 잠깐 멈춘 뒤에는 곧은 길로 */
        if(I.talkP){ G.lis={t:0,ph:''}; ev(G,{k:'listenStart'}); return; }
        const my=I.u?-1:I.d?1:0;
        if(my&&my===sd&&my!==G.lastMy){ G.br={ph:'in',t:0,ok:G.ok[G.fi]===1}; ev(G,{k:'branch',dir:sd,ok:G.br.ok?1:0}); }
        else if(I.mx>0&&!my&&G.rel){ G.passed=G.fi; ev(G,{k:'straight'}); }
        G.lastMy=my; return; }
      G.lastMy=I.u?-1:I.d?1:0;
      if(fx==null&&U.x>=C3.END&&!G.fin){ G.fin=1; if(!G.dead) tro(G,'t_sound'); ev(G,{k:'arrive'}); } },
    deadEnd(G,B){ G.atF=-1; B.ph='back'; B.t=0; G.deadN++; G.dead++; line(G,'c3_dead',G.deadN%3===1?0:G.deadN%3===2?1:2); ev(G,{k:'pillar',x:G.u.x+10}); ev(G,{k:'sfx',n:'jyDrip'}); },
    result(){ return {}; },
    bot(G,B){ const fx=C3.forks[G.fi]; if(G.lis) return {}; if(G.br) return G.br.ph==='dead'?{r:1}:{};
      if(G.passed===G.fi) return {r:1};
      if(fx!=null&&G.u.x>=fx-1){ if(B.lf!==G.fi){ B.lf=G.fi; B.k=0; return {talkP:1}; } B.k=(B.k|0)+1; if(B.k%3) return {}; /* 사람처럼: 들어 보고도 첫 갈림길에서 가끔 틀린다 */
        let side=G.ok[G.fi]===1; if(B.h&&G.fi===0&&!B.miss&&B.r()<.3){ B.miss=1; side=!side; } return side?(C3.dir[G.fi]<0?{u:1}:{d:1}):{r:1}; }
      return {r:1}; } };
  /* ════ 3장 · 도망(검이 잘린다 · 뛴다 · 숨는다) ════ */
  const C3E={pips:3,pipsE:2,draw:1.4,brkMax:3.2,wrist:2,
    run:{x0:820,end:200,fast:96,slow:40,stop:0,thr:60,gap0:140,drops:5,dropsE:7,warn:.7,warnE:.5,hang:1.2,act:[110,170],lo:260,hi:760,hit:8,stag:.4},
    hide:{cart:190,ux:212,from:340,to:40,sp:36,passes:3,passesE:4,near:80,tr:22,trE:26,cool:6,hush:34,hushNear:24,pause:.6,pre:2,air:{max:100,use:26,back:32,cough:60,lock:1.8}}};
  const c3e={
    make(G,o){ G.pip0=o.ember?C3E.pipsE:C3E.pips; G.pip=G.pip0; G.ph='break'; G.t1=0; G.parry=0; G.lostHide=0; G.gasp=0; G.W=1200; G.u={x:96,face:1,mv:0}; G.short=o.retry?1:0; },
    lose(G,why){ G.pip--; ev(G,{k:'pip',n:G.pip,why}); ev(G,{k:'sfx',n:'jyThreadDrop'}); if(G.pip<=0){ G.down=1; ev(G,{k:'downEv'}); } },
    step(G,dt,I){ if(G.down) return; G.t1+=dt;
      /* 검이 잘린다(대본된 실패): 요르의 화살이 날아오는 동안(예고 draw초) 흘리기를 누르면 그 흘리기에서 검이 잘린다 — 2장의 동사가 처음으로 통하지 않는다.
         누르지 않아도 막히지 않는다: brkMax초가 지나면 저절로(화살이 검에 닿아) 잘린다 */
      if(G.ph==='break'){ if(!G.tell){ G.tell=1; ev(G,{k:'breakTell',t:C3E.draw}); }
        const pr=(I.actP||I.atkP||I.grdP)&&G.t1>=C3E.draw*.35; if(pr) G.parry=1;
        if(pr||G.t1>=C3E.brkMax){ G.ph='wrist'; G.t1=0; ev(G,{k:'break',parry:G.parry}); if(!G.short) play(G,'c3_break'); } return; }
      if(G.ph==='wrist'){ if(I.actP||G.t1>=(G.short?.6:C3E.wrist)){ c3e.runStart(G); } return; }
      if(G.ph==='run') return c3e.run(G,dt,I);
      if(G.ph==='hide') return c3e.hide(G,dt,I);
      if(G.ph==='out'&&G.t1>=1.4) G.fin=1; },
    runStart(G){ const R=C3E.run; G.ph='run'; G.t1=0; G.u={x:R.x0,face:-1,mv:-1}; G.thr=R.x0+R.gap0; G.stag=0; G.drops=[]; G.thrHurt=0; G.runSaid=[0,0];
      const n=G.o.ember?R.dropsE:R.drops; for(let i=0;i<n;i++){ const x=R.hi-(R.hi-R.lo)*(i+.5)/n+(G.r()-.5)*30; G.drops.push({x:Math.round(x),act:R.act[0]+(R.act[1]-R.act[0])*G.r(),st:'idle',t:0,hit:0}); }
      ev(G,{k:'grab'}); },
    run(G,dt,I){ const R=C3E.run, U=G.u, warn=G.o.ember?R.warnE:R.warn;
      if(G.stag>0){ G.stag-=dt; U.mv=0; } else { const sp=I.l?R.fast:I.r?R.stop:R.slow; U.x-=sp*dt; U.mv=sp>0?-1:0; }
      G.thr-=R.thr*dt;
      if(G.thr<U.x+8){ G.thrHurt+=dt; if(!G.runSaid[1]){ G.runSaid[1]=1; line(G,'c3_run',1); } if(G.thrHurt>=1){ G.thrHurt=0; c3e.lose(G,'thr'); if(G.down) return; } } else G.thrHurt=Math.min(G.thrHurt,.7);
      if(G.thr<U.x+40&&!G.runSaid[1]){ G.runSaid[1]=1; line(G,'c3_run',1); }
      for(const d of G.drops){ if(d.st==='idle'&&U.x-d.x<d.act&&U.x>d.x-20){ d.st='warn'; d.t=0; ev(G,{k:'dropWarn',x:d.x}); if(!G.runSaid[0]){ G.runSaid[0]=1; line(G,'c3_run',0); } }
        else if(d.st==='warn'){ d.t+=dt; if(d.t>=warn){ d.st='hang'; d.t=0; ev(G,{k:'drop',x:d.x}); } }
        else if(d.st==='hang'){ d.t+=dt; if(!d.hit&&Math.abs(U.x-d.x)<=R.hit){ d.hit=1; G.stag=R.stag; c3e.lose(G,'drop'); if(G.down) return; } if(d.t>=R.hang){ d.st='up'; ev(G,{k:'dropUp',x:d.x}); } } }
      if(U.x<=R.end){ G.ph='hide'; G.t1=0; G.u={x:C3E.hide.ux,face:-1,mv:0}; c3e.hideStart(G,0); ev(G,{k:'cart'}); } },
    hideStart(G,again){ const H=C3E.hide; G.pass=again?G.pass:1; G.tx=G.pass%2?H.from:H.to; G.tdir=G.pass%2?-1:1; G.tPause=0; G.pre=again?1.2:H.pre; if(!again){ G.tr=0; G.hushT=0; G.hid=0; G.trSaid=0; } G.passStart=1; },
    /* 능동 숨기: 광차 뒤에 앉아 있고(저절로) 실이 가까우면 이벨이 떤다(tr). 이벨의 입을 막고 있는 동안(받아내기 · ↓ 누르고 있기) 떨림이 가라앉지만
       울란의 숨(air)이 준다 · 놓으면 숨이 돌아온다 · 숨이 바닥나면 저절로 놓고 기침(떨림 +cough · 잠깐 못 막음). 떨림 100 = 들킨다(칸 하나).
       = 「붙잡고 있되 너무 오래는 안 된다」 */
    hide(G,dt,I){ const H=C3E.hide, A=H.air, cart=H.cart, last=G.o.ember?H.passesE:H.passes; G.u.mv=0; if(G.air==null){ G.air=A.max; G.airLock=0; }
      const want=!!(I.grd||I.d||I.atk||I.roll); if(G.airLock>0) G.airLock-=dt;
      const cov=want&&G.airLock<=0&&G.air>0; if(cov&&!G.hid) ev(G,{k:'hush'}); G.hid=cov;
      G.air=clamp(G.air+(cov?-A.use:A.back)*dt,0,A.max);
      if(cov&&G.air<=0){ G.hid=false; G.airLock=A.lock; G.tr=Math.min(99,G.tr+A.cough); G.coughs=(G.coughs|0)+1; ev(G,{k:'cough'}); }
      const near=Math.abs(G.tx-cart);
      if(G.pre>0){ G.pre-=dt; if(G.pre<=0&&G.passStart){ G.passStart=0; if(G.pass===1) line(G,'c3_hide',0); if(G.pass===last) line(G,'c3_hide',2); ev(G,{k:'pass',n:G.pass}); } return; }
      if(G.tPause>0) G.tPause-=dt; else G.tx+=G.tdir*H.sp*dt;
      G.tr=clamp(G.tr+(G.hid?-H.hush:near<=H.near?(G.o.ember?H.trE:H.tr):-H.cool)*dt,0,100);
      if(G.tr>=70&&!G.trSaid){ G.trSaid=1; line(G,'c3_hide',1); }
      const fail=why=>{ G.lostHide++; if(why==='gasp') G.gasp++; ev(G,{k:'strike',x:cart,why}); c3e.lose(G,why); if(G.down) return; G.tr=30; G.air=A.max; G.tx=G.pass%2?H.from:H.to; G.pre=1.2; G.tPause=0; };
      if(G.tr>=100){ fail('gasp'); return; }
      const end=G.tdir<0?G.tx<=H.to:G.tx>=H.from;
      if(end){ if(G.pass>=last){ G.ph='out'; G.t1=0; ev(G,{k:'riftOut'}); if(!G.lostHide&&!G.gasp) tro(G,'t_cart'); return; }
        G.pass++; G.tdir=-G.tdir; G.pre=.4; G.passStart=1; } },
    result(){ return {}; },
    bot(G,B){ if(G.ph==='break') return G.t1>=C3E.draw*(B.h?.8:.6)&&!(B.h&&B.r()<.5)?{grdP:1}:{}; if(G.ph==='wrist') return {actP:1};
      /* 사람 흉내(B.h): 반응이 늦고 가끔 놓친다 */
      if(G.ph==='run'){ const U=G.u; for(const d of G.drops){ const ahead=U.x-d.x; if(!B.h){ if(ahead>-4&&ahead<34&&(d.st==='warn'||d.st==='hang')) return {r:1}; continue; }
          if(d.rx==null&&d.st!=='idle'){ d.rx=B.r(); } const seen=d.rx!=null&&(d.st==='hang'||(d.st==='warn'&&d.t>.25+.25*d.rx));
          if(seen&&d.rx>.12&&ahead>-6&&ahead<30+20*d.rx) return {r:1}; } return {l:1}; }
      if(G.ph==='hide'){ const H=C3E.hide, near=Math.abs(G.tx-H.cart), air=G.air==null?100:G.air, cl=near<=H.near+(B.h?0:16);
        /* 실이 가까우면 입을 막고 · 숨이 모자라면 놓는다(사람 흉내는 늦게 막고 가끔 너무 오래 붙든다) */
        if(B.h){ if(B.hold==null) B.hold=0; if(cl&&G.tr>(B.k2==null?(B.k2=10+B.r()*25):B.k2)) B.hold=1; if(air<(B.lo==null?(B.lo=B.r()<.15?2:12+B.r()*10):B.lo)||(!cl&&G.tr<15)){ B.hold=0; B.k2=null; B.lo=null; } return {grd:B.hold}; }
        return {grd:cl&&air>18?1:(G.tr>60&&air>30?1:0)}; } return {}; } };

  /* ════ 종장 · 재(이벨) ════ */
  const C7={sp:34,spG:30,R:16,heap:176,sword:236,pour:2,coins:12,coinT:.12,shoulder:1.2};
  const strap=(G,I)=>{ if((I.atkP||I.rollP||I.talkP)&&!(G.strapT>0)){ G.strapT=.4; ev(G,{k:'strap'}); } if(G.strapT>0) G.strapT-=0.0167; };
  const c7a={
    make(G){ G.W=400; G.u={x:C7.heap-14,face:1,mv:0,kneel:1}; G.ph='heap'; G.p=0; G.ct=0; },
    pts(G){ return G.ph==='heap'?[{id:'pouch',x:C7.heap,w:'주머니'}]:G.ph==='sword'?[{id:'sword',x:C7.sword,w:'대검'}]:[]; },
    step(G,dt,I){ const U=G.u;
      if(G.ph==='coins'){ G.ct+=dt; const n=Math.min(C7.coins,Math.floor(G.ct/C7.coinT)); while((G.cn|0)<n){ G.cn=(G.cn|0)+1; ev(G,{k:'coin',n:G.cn}); } if(G.ct>=C7.coins*C7.coinT+.5){ G.ph='pour'; ev(G,{k:'pourOpen'}); } return; }
      if(G.ph==='pour'){ if(I.atk){ G.p=Math.min(C7.pour,G.p+dt); G.pouring=1; if(G.p>=C7.pour){ G.ph='sword'; G.pouring=0; play(G,'c7_pour'); U.kneel=0; ev(G,{k:'stand'}); } } else G.pouring=0; return; }
      if(G.ph==='shoulder'){ G.ct+=dt; if(G.ct>=C7.shoulder){ G.ph='end'; play(G,'c7_shoulder'); G.fin=1; } return; }
      strap(G,I);
      if(!U.kneel) walk(U,I.mx,C7.sp,dt,20,380); else U.mv=0;
      if(I.actP){ for(const p of c7a.pts(G)) if(Math.abs(p.x-U.x)<=C7.R+4){
        if(p.id==='pouch'){ G.ph='coins'; G.ct=0; play(G,'c7_ash_in'); play(G,'c7_pouch'); ev(G,{k:'pouch'}); }
        if(p.id==='sword'){ G.ph='shoulder'; G.ct=0; U.face=1; ev(G,{k:'shoulder'}); } } } },
    result(){ return {}; },
    bot(G){ if(G.ph==='pour') return {atk:1}; const p=c7a.pts(G)[0]; if(!p) return {}; const d=p.x-G.u.x; if(Math.abs(d)<=8||G.u.kneel) return {actP:1}; return d>0?{r:1}:{l:1}; } };

  /* ════ 종장 · 돌아오는 길(이벨 · 오른쪽 → 왼쪽) ════ */
  const C7R={W:2480,X0:2420,END:50,sp:46,R:28,
    spots:[{id:'why',x:2300,m:['m_dusk']},{id:'fei',x:1580,m:['m_crybaby']},{id:'m3',x:1320},{id:'m2',x:1100},{id:'m1',x:940},{id:'dan',x:820,m:['m_eve','m_wood','m_debt']},{id:'pass',x:420,m:['m_pass']}],
    WHO:{1:['yor','m_drink'],2:['mira','m_hand'],3:['dorn','m_lots']},dusk:1000};
  const c7r={
    spots(G){ const ord=String(G.o.c1order||'123').split('').map(Number).filter(n=>n>=1&&n<=3); while(ord.length<3) for(const n of [1,2,3]) if(!ord.includes(n)) ord.push(n);
      return C7R.spots.map(s=>{ let id=s.id,m=s.m,who=s.id; const k=/^m(\d)$/.exec(s.id); if(k){ const w=C7R.WHO[ord[+k[1]-1]]; who=w[0]; m=[w[1]]; }
        const have=m.filter(x=>G.o.mem.includes(x)), burned=m.filter(x=>G.o.burned.includes(x)), kept=have.filter(x=>!burned.includes(x));
        return {id:who,x:s.x,st:kept.length?'kept':burned.length?'burned':'none',said:0}; }); },
    make(G){ G.W=C7R.W; G.u={x:C7R.X0,face:-1,mv:0}; G.sp=c7r.spots(G); G.gust=0; G.nextG=G.t+9+G.r()*3; G.duskSaid=0; G.inSaid=0; },
    step(G,dt,I){ const U=G.u; if(!G.inSaid){ G.inSaid=1; line(G,'c7_road_in',0); line(G,'c7_road_in',1); }
      if(!G.gust&&G.t>=G.nextG){ G.gust=1; G.gT=2; ev(G,{k:'gust'}); ev(G,{k:'sfx',n:'jyWind'}); } if(G.gust){ G.gT-=dt; if(G.gT<=0){ G.gust=0; G.nextG=G.t+8+G.r()*4; } }
      strap(G,I); walk(U,I.mx,C7R.sp*(G.gust?.7:1),dt,C7R.END-10,C7R.W-14);
      G.near=null; for(const s of G.sp) if(Math.abs(s.x-U.x)<=C7R.R) G.near=s;
      if(I.actP&&G.near){ G.near.said++; ev(G,{k:'recall',id:G.near.id,st:G.near.st}); }   /* 소설은 말없이 걷는다: 그 자리의 그림과 소리만 */
      if(U.x<C7R.dusk&&!G.duskSaid){ G.duskSaid=1; line(G,'c7_road_dusk',0); }
      if(U.x<=C7R.END&&!G.fin){ G.fin=1; ev(G,{k:'door'}); } },
    result(){ return {}; },
    bot(G,B){ if(G.near&&!G.near.said&&B.r()<.3) return {actP:1}; return {l:1}; } };

  /* ════ 종장 · 꺼진 화로 ════ */
  const C7F={sp:30,R:16,flint:330,coal:196,lay:1.5,flintT:1.2,still1:1,still2:3,keep:10};
  const c7f={
    make(G){ G.W=400; G.u={x:44,face:1,mv:0}; G.ph='walk'; G.flint=0; G.ct=0; G.still=0; G.press=0; G.txt=0; G.inSaid=0; },
    pts(G){ return G.ph==='walk'?[{id:'flint',x:C7F.flint,w:'부싯돌'},{id:'coal',x:C7F.coal,w:'화로'}]:[]; },
    step(G,dt,I){ const U=G.u; if(!G.inSaid){ G.inSaid=1; line(G,'c7_forge_in',0); }
      if(G.ph==='flint'){ G.ct+=dt; if(G.ct>=C7F.flintT){ G.ph='walk'; line(G,'c7_flint',0); } return; }
      if(G.ph==='lay'){ G.ct+=dt; if(G.ct>=C7F.lay){ G.ph='look'; G.still=0; ev(G,{k:'look'}); } return; }
      if(G.ph==='look'){ const any=I.l||I.r||I.u||I.d||I.atk||I.roll||I.atkP||I.rollP||I.talkP||I.actP; U.mv=0;
        if(any){ if(G.still>.05) ev(G,{k:'flinch'}); G.still=0; G.press+=dt; if(G.press>=C7F.keep&&!G.txt){ G.txt=1; ev(G,{k:'lookText'}); } return; }
        G.still+=dt; if(G.still>=C7F.still1&&!G.txt){ G.txt=1; ev(G,{k:'lookText'}); }
        if(G.still>=C7F.still1+C7F.still2&&!G.fin){ G.fin=1; ev(G,{k:'glow'}); if(!G.flint) tro(G,'t_look'); } return; }
      strap(G,I); walk(U,I.mx,C7F.sp,dt,20,384);
      if(I.actP){ for(const p of c7f.pts(G)) if(Math.abs(p.x-U.x)<=C7F.R){
        if(p.id==='flint'){ G.flint=1; G.ph='flint'; G.ct=0; ev(G,{k:'flint'}); }
        if(p.id==='coal'){ G.ph='lay'; G.ct=0; U.x=C7F.coal+16; U.face=-1; ev(G,{k:'lay'}); } return; } } },
    result(){ return {}; },
    bot(G){ if(G.ph==='look'||G.ph==='lay'||G.ph==='flint') return {}; const d=C7F.coal-G.u.x; if(Math.abs(d)<=10) return {actP:1}; return d>0?{r:1}:{l:1}; } };

  /* ════ 4장 · 단원 사이의 쉼(c4_rest1~3): 굴 안을 다음 단원 앞까지 절며 걷는다 · 이벨이 한 걸음 뒤를 따른다.
     싸움 넷이 쉼 없이 잇따르지 않게 하는 숨 고르기(이기고 지는 것 없음). 대본 c4_rest1~3(있으면)의 줄은 걸어간 만큼 차례로 흐르고,
     서 있으면 1.6초마다 다음 줄이 흐른다 · 끝 자리에 닿으면 끝 ════ */
  const C4R={sp:32,isp:31,gap:30,still:1.6,P:{c4_rest1:[110,236],c4_rest2:[150,292],c4_rest3:[236,350]}};
  const c4r={
    make(G){ const p=C4R.P[G.id]||[110,260]; G.W=400; G.x0=p[0]; G.end=p[1]; G.u={x:p[0],face:1,mv:0}; G.ib={x:p[0]-C4R.gap,face:1,mv:0}; G.li=0; G.stand=0; G.n=(J.txt(G.id)||[]).filter(l=>l&&l.t).length; },
    step(G,dt,I){ const U=G.u, ib=G.ib; walk(U,I.mx>0?1:I.mx<0?-1:0,C4R.sp,dt,Math.max(20,G.x0-40),G.end);
      const tg=U.x-C4R.gap; ib.mv=0; if(Math.abs(tg-ib.x)>2){ const d=Math.sign(tg-ib.x); ib.x+=d*Math.min(Math.abs(tg-ib.x),C4R.isp*dt); ib.mv=d; ib.face=d; } else ib.face=U.face;
      G.stand=U.mv?0:G.stand+dt; const k=clamp((U.x-G.x0)/Math.max(1,G.end-G.x0),0,1);
      if(G.li<G.n&&(k>=(G.li+.5)/(G.n+1)||G.stand>=C4R.still)){ line(G,G.id,G.li); G.li++; G.stand=0; }
      if(U.x>=G.end-1&&G.li>=G.n&&!G.fin){ G.fin=1; ev(G,{k:'door'}); } },
    result(){ return {}; },
    bot(G){ return {r:1}; } };
  const SC={c0_forge:c0,c1_snow:c1,c3_tunnel:c3t,c3_escape:c3e,c7_ash:c7a,c7_road:c7r,c7_forge:c7f,c4_rest1:c4r,c4_rest2:c4r,c4_rest3:c4r};
  const ID=/^[A-Za-z0-9_]{1,24}$/;
  const make=(seed,o,S)=>{ o=Object.assign({},o||{}); const id=SC[o.id]?o.id:'c0_forge'; o.id=id;
    if(S){ if(!('mem' in o)) o.mem=(S.mem||[]).slice(0,60); if(!('burned' in o)) o.burned=(S.burned||[]).slice(0,60); if(!('ember' in o)) o.ember=S.ember?1:0;
      if(!('sw' in o)) o.sw=(S.f&&S.f.sw)|0; if(!('c1order' in o)) o.c1order=(S.f&&S.f.c1order)|0; }
    o.mem=Array.isArray(o.mem)?o.mem.filter(x=>typeof x==='string'&&ID.test(x)):[]; o.burned=Array.isArray(o.burned)?o.burned.filter(x=>typeof x==='string'&&ID.test(x)):[];
    if(o.from!=null&&!ID.test(String(o.from))) o.from='';
    const G={seed:seed>>>0,o,id,t:0,ev:[],mem:[],vivid:[],tro:[],cho:null,choL:null,fin:0,down:0};
    Object.defineProperty(G,'r',{value:rngOf((seed>>>0)^0x9e3779b9),enumerable:false,writable:true});
    SC[id].make(G,o); return G; };
  const step=(G,dt,I)=>{ if(G.fin||G.down||G.cho) return; G.t+=dt; SC[G.id].step(G,dt,I); };
  const say=(G,i)=>{ const s=SC[G.id]; return typeof s.say==='function'?s.say(G,i|0):false; };
  const result=G=>Object.assign({mem:G.mem.slice(),vivid:G.vivid.slice(),tro:G.tro.slice()},SC[G.id].result(G)||{});
  const hash=G=>J.fnv?J.fnv(JSON.stringify([G.id,G.t,G.u,G.ph||'',G.mem,G.fin,G.down,G.pip,G.picked,G.fi,G.pass,G.tr])):'';
  J.MODE=J.MODE||{};
  J.MODE.field={v:2,make,step,say,hash,result,
    done:G=>G.down?'down':G.fin?'next':null,
    bot:(bseed,o)=>{ const r=rngOf((bseed>>>0)||7), B={r,h:o&&o.bot==='human'?1:0}; return {inp:G=>{ const f=SC[G.id].bot; const I=f?f(G,B)||{}:{}; return I; }, pick:G=>(G.choL&&G.choL.length?G.choL[Math.floor(r()*G.choL.length)]:0)}; },
    /* 화면이 쓰는 표(그림 자리 · 살필 곳) */
    T:{C0,C1,C3,C3E,C7,C7R,C7F,C4R}, pts:G=>{ const s=SC[G.id]; return typeof s.pts==='function'?s.pts(G):[]; }, IDS:Object.keys(SC)};
})(JY);
if(typeof module!=='undefined') module.exports=JY;
