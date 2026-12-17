/* 잔열 · 4장 단원 셋(미라 · 도른 · 페이)의 보스 셈: JY.BOSS에 한 칸씩 더한다(틀은 game/janyeol.js 맨 위 「보스 표」).
   셋 다 B.step으로 걸음을 통째로 맡는다(울란 · 잔열 · 절망 · 말하기 · 보스). 요르의 셈은 건드리지 않는다. 난수는 판의 씨앗(J.rnd). node로도 읽힌다.
   입력 m(11비트): 1 l · 2 r · 4 u · 8 d · 16 공격 누름 · 32 구르기 누름 · 64 말하기 누름 · 128 행동 누름 · 256 공격 누르고 있음 · 512 구르기 누르고 있음 · 1024 행동 누르고 있음.
   함께 쓰는 규칙(DESIGN c4-단원.md 4절): 칸 G.pip(셋 · 잔불 둘) · 정해진 단절만 끊긴다(미라 숨 · 도른 왼쪽 귀 · 페이는 이긴 뒤 흐름이 오른 다리) · 잔열은 말하기로만 ·
     미지근함(0단계)으로 친 매듭은 타지 않는다(cold) · 다시 할 때 매듭을 절반 넘게 태웠으면 절반부터(newFight의 burn0).
     숨이 끊긴 뒤(body에 breath): 숨 칸 2 · 구를 때마다 하나 · 1.4초마다 하나 찬다 · 칸이 없으면 0.3초 몰아쉰다(u.st 'gasp' · 흘림 breath_out).
   미라(창 · 왼 발목) 가르치는 싸움: 찌르기 · 쓸기 · 두 번 찌르기(말 2번) · 거짓 찌르기(말 3번)를 세 번 묶음으로 하고 창을 세워 짚는다(reset = 말하기 틈).
     찌른 뒤 거둠(y.ank)에 드러난 왼 발목을 베거나, 쉬는 미라의 발목을 낮게 베면(↓ + 공격 · K.low) 탄다. 공격 키를 누르고 있거나(K.mira.rap.hold) 쉬는 미라에게 그냥 휘두르면 손등을 맞는다
     (u.off초 공격 불가 · 칸은 그대로). 잔열이 처음 2단계에 닿은 말 뒤에는 피할 수 없는 찌르기로 숨이 끊긴다(sever breath).
   도른(방패 · 목덜미) 뒤로 돌아가는 싸움: 앞은 다 막힌다(방패 2초에 세 번 = 칸). 코 고는 들숨(inhale) 뒤 돌진 · 닿으면 깔림(pin: ← → 번갈아 여섯 번 = 등 뒤로 굴러 나옴 · 2초 못 하면 칸) ·
     벽에 박힘(stuck) · 돎(turn) · 휘청(reel)이 등이 열린 틈. 첫 돌진은 정해져 있다(피할 수 없다 · 깔린 순간 왼쪽 귀). 말 1번 뒤 방패 내려치기(실 물결 G.waves).
     등 뒤 44px 안이면 말하기 · 같은 틈에는 치거나 말하거나 하나(y.talked).
   페이(등) 싸우지 않는 싸움: 찾기(ph 'find' · 어둠 · 우는 소리 cry는 페이가 울란 오른쪽에 있어야 들린다 · 천장의 실 G.thr은 구르기로 밑을 지난다 · 25초 뒤 이벨이 방향을 외친다) →
     붙들림(ph 'held' · 걸을 수 없다 · ← →를 0.6초 누르면 돌아선다 = 실 조임 +34 · 100이면 칸) · 3초마다 말하기 · 3단계(손잡이까지)면 손 막대가 줄고 ·
     행동을 누르고 있으면 끌어안아 등의 매듭을 태운다(놓으면 탄 것의 절반을 잃는다).
   사건(G.ev · 이름 e.k): 요르와 같은 이름(line · hit · sever · pip · down · burn · cold · clang · stage · desp · thinkTalk · resist · talkok · cho · knot · shatter · win · burnHalf · roll · swing · cancel) 말고
     미라: tele(pat, t) · glint · lunge · sweep · ankle(on) · rap(hit) · disarm · reset(on) · round(n) · low
     도른: inhale(x, aud) · charge · pin · wriggle(n) · free · stuck · turn · slam · wave · shield(n)
     페이: cry(x, aud) · grab · turn(n) · squeeze(v) · hand(v) · drop · hug(on) · snap(x) · hint(i)
     say1(key, i): 대본 key의 i번째 줄 하나만 흘린다.
   화면은 ui/screens/janyeol-b4.js(UI.jy.boss), 대본은 game/janyeol-d4.js. */
var JY=(typeof JY!=='undefined'&&JY)?JY:(typeof module!=='undefined'?require('./janyeol.js'):{});
(J=>{ 'use strict';
  if(!J.BOSS||!J.BOSS.yor||!J.N) return;
  const N=J.N, rnd=G=>J.rnd(G), rr=(G,a)=>a[0]+(a[1]-a[0])*rnd(G), clamp=(v,a,b)=>v<a?a:v>b?b:v;
  /* ── 숫자 표(밸런스는 여기만 고친다) ── 시간은 초 · 거리는 px */
  const K={
    low:{t:.70,hit:[.30,.44],reach:40,lunge:2},           /* 낮게 베기(↓ + 공격) */
    breath:{n:2,re:1.4,gasp:.3},
    graceT:.1,                                            /* 열린 틈이 닫힌 뒤에도 받아 주는 시간 */
    mira:{x0:280,ux:110,h0:18,cap:89,knot:130,keep:[64,86],spd:40,gap:[.4,.7],bundle:3,
      lunge:{w:.45,glint:.15,s:.12,r:.62,reach:64,step:10},
      sweep:{w:.55,s:.16,r:.40,reach:72,chase:96},
      dbl:{w:.40,s:.12,g:.28,r:.68,reach:64,step:8},
      feint:{p:.30,h:.30,s:.12,r:.58,reach:64},
      rap:{w:.18,s:.06,reach:62,off:.9,hold:[.25,.18]},
      reset:2.2,talkExt:1.0,range:80,sure:.3,
      pats:[['lunge','sweep'],['lunge','sweep'],['lunge','sweep','dbl'],['lunge','sweep','dbl','feint']]},
    dorn:{x0:300,ux:120,h0:30,cap:89,knot:64,spd:22,turn:[.75,.6,.5],talkTurn:1.0,inhale:.9,think:[1.8,2.8],
      charge:{v:140,d:150,hit:16,over:22},stuck:1.4,rec:.5,skid:1.0,wall:[24,376],
      pin:{t:2.0,n:6,reel:1.1,behind:28,toss:30},first:{t:.25,d:40},
      slam:{w:.6,v:130,life:1.3,rec:.55,near:150},shield:{n:3,t:2,push:6},back:32,range:44},
    fei:{ux:200,h0:62,cap:100,spots:[44,340,372],cry:1.6,hint:25,find:22,
      threads:[40,92,134,176,240,282,322,372],threadsE:[40,70,104,134,176,240,268,300,330,372],
      ty:120,sway:4,swayT:2.4,stand:40,lie:26,
      turn:.6,sq:34,talkEvery:3,callAt:3,hand:{max:100,rate:14,rateE:18},drop:30,hug:40,hintE:40},
    ember:{tele:.85,gap:.75}};

  /* ── 사건 · 줄 · 막대 ── */
  const ev=(G,k,o)=>{ const e=[k]; e.k=k; if(o) for(const q in o){ e[q]=o[q]; } G.ev.push(e); return e; };
  const line=(G,key,i)=>{ key=J.lk(G,key); return ev(G,'line',{key,i:i|0,1:key,2:i|0}); };
  const say1=(G,key,i)=>ev(G,'say1',{key,i:i|0});
  const hud=G=>{ const H=G.n.heat,S=N.heat.st,s=G.stage,hold=Math.max(0,G.hold);
    const p=Math.max(0,G.heat-H.drain*Math.max(0,3-hold)), floor=s>0?S[s]-N.heat.hys:0;
    G.hb={p, cool:s>0?hold+Math.max(0,G.heat-floor)/Math.max(1e-6,H.drain):0, next:S[Math.min(s+1,S.length-1)], hold, floor}; };
  const BD=G=>J.BOSS[G.boss];
  const inv=G=>{ const u=G.u,R=G.n.u.roll; return u.inv>0||(u.st==='roll'&&(R.t-u.sT)>=R.inv[0]&&(R.t-u.sT)<=R.inv[1]); };

  /* 칸 하나를 잃는다(정해진 단절 말고는 끊기지 않는다) · 칸이 없으면 쓰러진다 */
  const graze=(G,dir)=>{ const u=G.u; if(G.done) return; G.pip--; ev(G,'pip',{n:G.pip}); G.hurt=(G.hurt|0)+1;
    if(G.pip<=0&&!(G.as&&G.as.noDown)){ ev(G,'sever',{p:'down',x:u.x,0:'sever',1:'down'}); ev(G,'hit',{x:u.x,y:N.floor-22,dir:dir||0,big:3,on:'u'}); u.st='down'; u.sT=0; G.down=1; G.done=1; G.talkOk=0; ev(G,'down'); return; }
    if(G.pip<=0) G.pip=1;
    ev(G,'sever',{p:'graze',x:u.x}); ev(G,'hit',{x:u.x,y:N.floor-22,dir:dir||0,big:2,on:'u'}); u.st='hit'; u.sT=G.n.u.stun; u.inv=G.n.u.inv; u.hitOn=0; u.buf=null; line(G,'graze',G.hurt); };
  /* 정해진 단절(칸은 그대로) */
  const cut=(G,p,key)=>{ const u=G.u; u[p]=0; (u.cut=u.cut||[]).push(p); (G.lost=G.lost||[]).push(p); u.sev++;
    ev(G,'sever',{p,x:u.x,0:'sever',1:p}); ev(G,'hit',{x:u.x,y:N.floor-22,dir:0,big:3,on:'u'}); u.st='hit'; u.sT=G.n.u.stun; u.inv=G.n.u.inv; u.hitOn=0; u.buf=null; if(p==='breath'){ u.br=K.breath.n; u.brT=0; } if(key) line(G,key,0); };
  /* 매듭을 태운다: amt는 매듭 체력(K.*.knot) 기준 → 막대(0~100)로 바꿔 더한다 */
  const burn=(G,amt,x)=>{ const k=BD(G).knotHP||100, b=amt*100/k; G.burn=Math.min(N.burn.max,G.burn+b); G.burns++; G.knotF=.35;
    ev(G,'burn',{amt:b,s:G.stage,x}); ev(G,'hit',{x,y:N.floor-20,dir:G.u.face,big:G.burn>=N.burn.max?3:G.stage,on:'y'}); if(G.burns%4===1) line(G,'burn_hit',G.burns>>2);
    if(!G.half&&G.burn>=N.burn.half){ G.half=1; line(G,'burn_half',0); ev(G,'burnHalf'); }
    if(G.burn>=N.burn.max){ G.win=1; G.done=1; G.talkOk=0; ev(G,'shatter'); ev(G,'win'); } };
  /* 친 자리가 매듭이 아니거나 검이 식었을 때 */
  const coldOr=(G,x,ok)=>{ if(!ok){ ev(G,'clang',{x,0:'clang',1:x}); ev(G,'hit',{x,y:N.floor-22,dir:G.u.face,big:0,on:'y'}); return false; }
    if(G.stage<1){ ev(G,'cold',{x,0:'cold',1:x}); ev(G,'hit',{x,y:N.floor-22,dir:G.u.face,big:0,on:'y'}); return false; } return true; };

  /* 판 안 사본: 잔불 · 도움 */
  const numsB=(G,id)=>{ const n=JSON.parse(JSON.stringify(K[id])), as=G.as||{}, em=G.o&&G.o.ember; let tele=(as.tele||1)*(em?K.ember.tele:1), spd=as.speed||1;
    const T=o=>{ for(const k of ['w','glint','p','h','s','g']) if(typeof o[k]==='number') o[k]*=k==='s'||k==='g'?1/spd:tele; };
    if(id==='mira'){ for(const a of ['lunge','sweep','dbl','feint']) T(n[a]); n.rap.w*=tele; n.reset*=(as.talk||1); n.spd*=spd; if(em) n.rap.hold=[n.rap.hold[1],n.rap.hold[1]]; }
    if(id==='dorn'){ n.inhale*=tele; n.slam.w*=tele; n.first.t*=tele; n.turn=n.turn.map(v=>v*tele); n.spd*=spd; n.charge.v*=spd; n.slam.v*=spd; n.talkTurn*=(as.talk||1);
      if(em){ n.inhale=.7*(as.tele||1); n.turn=n.turn.map(v=>Math.min(v,.45)); } }
    if(id==='fei'){ if(em){ n.threads=n.threadsE; n.hand.rate=n.hand.rateE; n.hint=n.hintE; } n.talkEvery/=(as.talk||1); n.hand.rate*=(as.speed||1); }
    return n; };

  /* ── 울란: 걷기 · 구르기(숨) · 공격(낮게 베기) · 말하기 · 버퍼 ── 보스가 붙들고 있으면(gate) 건너뛴다 */
  const atkA=G=>{ const u=G.u,U=G.n.u; return u.low?K.low:u.arm?U.atk:U.atk1; };
  const startRoll=(G,mx)=>{ const u=G.u,U=G.n.u; if(!u.breath){ if(u.br<1){ u.st='gasp'; u.sT=K.breath.gasp; u.buf=null; ev(G,'gasp'); if(G.t-(G.gaspL||-99)>6){ G.gaspL=G.t; line(G,'breath_out',0); } return; } u.br--; }
    u.st='roll'; u.sT=U.roll.t; u.rd=mx?mx:-(G.y.x>=u.x?1:-1); u.buf=null; ev(G,'roll'); };
  const ulan=(G,dt,I,mx)=>{ const u=G.u,U=G.n.u,y=G.y,b=BD(G);
    if(u.st==='hit'||u.st==='gasp'||u.st==='wriggle'){ if(u.sT<=0) u.st='idle'; }
    else if(u.st==='roll'){ u.x+=u.rd*U.roll.d/U.roll.t*(u.leg===0?N.leg.roll:1)*dt; if(u.sT<=0){ u.st='idle'; u.rollCd=U.roll.cd; } }
    else if(u.st==='atk'){ const A=atkA(G),e=A.t-u.sT;
      if(e>=A.hit[0]&&e<=A.hit[1]) u.x+=u.face*A.lunge/(A.hit[1]-A.hit[0])*dt;
      if(!u.hitOn&&e>=A.hit[0]&&e<=A.hit[1]&&b.strike){ const dx=(y.x-u.x)*u.face; if(dx>-6&&dx<=A.reach+(b.body||6)){ u.hitOn=1; G.hits++; b.strike(G,A); if(G.done) return; } }
      if(u.buf&&u.buf.k==='roll'&&e>A.hit[1]&&u.rollCd<=0){ G.cancels++; ev(G,'cancel'); u.low=0; startRoll(G,mx); }
      else if(u.sT<=0){ u.st='idle'; u.low=0; } }
    if(u.st==='idle'||u.st==='walk'){ const bk=u.buf&&u.buf.k, used=u.buf&&u.buf.t<G.n.inp.buf, canTalk=(G.talkOk||G.tg>0)&&!y.said;
      if(bk==='roll'&&u.rollCd<=0){ if(used) G.bufUsed++; startRoll(G,mx); }
      else if((bk==='atk'||bk==='low')&&!(u.off>0)){ if(used) G.bufUsed++; u.low=bk==='low'?1:0; u.buf=null; u.st='atk'; u.sT=atkA(G).t; u.hitOn=0; u.face=y.x>=u.x?1:-1; G.swings++; G.swNew=1;
        ev(G,'swing',{arm:u.arm,low:u.low,0:'swing',1:u.arm}); if(u.low) ev(G,'low'); }
      else if(bk==='talk'&&canTalk){ const k=J.roundKey(G); u.buf=null; G.cho=k; G.talkOk=0; G.tg=0; u.st='idle'; ev(G,'cho',{key:k,0:'cho',1:k}); return 'cho'; }
      else { const sp=U.spd*(u.droop?.75:1)*(u.leg===0?N.leg.spd:1)*(b.walkK?b.walkK(G):1); u.x+=mx*sp*dt; u.st=mx?'walk':'idle'; if(!b.faceLock||!b.faceLock(G)) u.face=y.x>=u.x?1:-1; } }
    if(u.buf&&--u.buf.t<=0) u.buf=null; };

  /* ── 한 걸음(B.step) ── */
  const stepB=(G,dt,m)=>{ G.ev=[]; if(G.done||G.cho) return G;
    const I={l:m&1,r:m&2,u:m&4,d:m&8,atkP:m&16,rollP:m&32,talkP:m&64,actP:m&128,atk:m&256,roll:m&512,act:m&1024}, mx=(I.r?1:0)-(I.l?1:0);
    G.t+=dt; if(G.pend.length){ for(const p of G.pend){ if(p[0]==='line') line(G,p[1],0); else ev(G,p[0]); } G.pend=[]; }
    const u=G.u,b=BD(G),Nn=G.n; G.swNew=0;
    u.rollCd=Math.max(0,u.rollCd-dt); u.inv=Math.max(0,u.inv-dt); u.droop=Math.max(0,u.droop-dt); u.sT-=dt; u.off=Math.max(0,(u.off||0)-dt);
    if(!u.breath&&u.br<K.breath.n){ u.brT+=dt; if(u.brT>=K.breath.re){ u.brT=0; u.br++; ev(G,'breath',{n:u.br}); } } else u.brT=0;
    G.aH=I.atk?(G.aH||0)+dt:0; G.stT[Math.min(G.stage,3)]+=dt; if(G.knotF>0) G.knotF-=dt;
    let pT=I.talkP;
    if(G.think&&pT){ G.heat=Math.min(G.cap,G.heat+G.think.d*Nn.desp.keep); u.droop=0; const L=J.txt(J.lk(G,'think_resist')),i=G.resists%Math.max(1,L.length); ev(G,'resist',{i}); G.resists++; G.think=null; pT=0; }
    if(I.rollP) u.buf={k:'roll',t:Nn.inp.buf}; else if(I.atkP) u.buf={k:I.d&&b.low?'low':'atk',t:Nn.inp.buf}; else if(pT) u.buf={k:'talk',t:Nn.inp.buf};
    const held=b.gate&&b.gate(G,dt,I,mx);
    if(!held){ if(ulan(G,dt,I,mx)==='cho') return G; }
    if(G.done) return G;
    u.x=clamp(u.x,14,N.W-14);
    b.ai(G,dt,I,mx); if(G.done) return G;
    const y=G.y; if(b.solid&&b.solid(G)&&Math.abs(y.x-u.x)<(b.gap||18)){ const s=y.x>=u.x?1:-1,mm=((b.gap||18)-Math.abs(y.x-u.x)); u.x=clamp(u.x-s*mm,14,N.W-14); if(Math.abs(y.x-u.x)<(b.gap||18)) y.x=clamp(u.x+s*(b.gap||18),18,N.W-18); }
    /* 절망: 말한 뒤 hold초는 쉬고, 그 뒤 조금씩 식히고, 가끔 생각이 끼어든다 */
    if(G.think){ G.think.t-=dt; if(G.think.t<=0) G.think=null; }
    if(G.hold>0) G.hold=Math.max(0,G.hold-dt);
    else { G.heat=Math.max(0,G.heat-Nn.heat.drain*dt); G.despT-=dt;
      if(G.despT<=0){ G.despT=rr(G,Nn.desp.gap); const d=Math.min(G.heat,Nn.desp.drop); G.heat-=d; u.droop=Nn.desp.droop; const L=J.txt(J.lk(G,'despair')),i=L.length?Math.floor(rnd(G)*L.length):0;
        ev(G,'desp',{i}); G.think={t:Nn.desp.resist,d}; ev(G,'thinkTalk',{t:Nn.desp.resist}); } }
    if(b.heatTick) b.heatTick(G,dt);
    const s=J.stageH(G.heat,G.stage); if(s!==G.stage){ ev(G,'stage',{s,dir:s>G.stage?1:-1}); G.stage=s; }
    const ok=b.talkOpen(G)&&u.st!=='down'?1:0; if(ok!==G.talkOk){ G.talkOk=ok; ev(G,'talkok',{on:ok}); }
    if(ok) G.tg=Nn.inp.talkGrace; else if(G.tg>0) G.tg--;
    if(b.knotVis) G.knot=b.knotVis(G)?1:0;
    hud(G);
    if(G.t>=N.tmax){ G.done=1; G.down=1; ev(G,'down'); }
    return G; };

  /* 말한 뒤 열리는 새 패턴(요르처럼): 다음 묶음의 첫 동작으로 꼭 쓰고 roundN 대사를 띄운다 */
  const unlock=(G,P)=>{ const L=P[Math.min(G.round,P.length-1)], np=L.find(p=>!G.pats[p]); if(np) G.newPat=np; };

  /* ════ 미라 ════ */
  const M_ST={walk:1,reset:1};   /* 쉬는 때(손등을 치는 때) */
  const mira={id:'mira',name:'미라',x0:K.mira.x0,knotHP:K.mira.knot,cap:K.mira.cap,rounds:['mira1','mira2','mira3'],knot:{part:'ankle_l',dx:-4,dy:-4},
    sev:['breath'],storySev:['breath','graze','down'],pats:K.mira.pats,music:'jyMira',draw:'mira',low:1,body:4,gap:18,step:stepB,
    init(G){ init0(G,'mira',['arm']); const y=G.y; Object.assign(y,{x:K.mira.x0,face:-1,st:'walk',sT:1.1,left:K.mira.bundle,act:'',ank:0,ankG:0,hitD:0,ph:0,said:1}); G.knot=1; G.pend.push(['knot']); G.raps=0; },
    solid:G=>G.u.st!=='roll',
    knotVis:G=>!(G.o&&G.o.ember)||G.t<2||G.knotF>0||G.y.ank||G.y.st==='reset',
    talkOpen:G=>G.y.st==='reset'&&!G.y.said&&Math.abs(G.y.x-G.u.x)<=G.k.range,
    onSay(G){ const y=G.y; if(y.st==='reset') y.sT+=G.k.talkExt; y.said=1; unlock(G,G.k.pats); if(G.round===1){ ev(G,'round',{n:1}); line(G,'round1',0); }
      if(G.u.breath&&!G.sureDone&&J.stageOf(Math.min(G.cap,G.heat))>=2) G.surePend=1; },
    strike(G,A){ const y=G.y,u=G.u,x=y.x;
      const ankle=y.ank||y.ankG>0, planted=u.low&&M_ST[y.st];
      if(ankle||planted){ if(coldOr(G,x,1)) burn(G,N.burn.per[G.stage],x); if(!G.done&&planted&&!ankle){ y.st='hop'; y.sT=.32; y.from=y.x; y.to=clamp(y.x+(y.x>=u.x?1:-1)*34,18,N.W-18); ev(G,'hop'); } return; }
      coldOr(G,x,0); if(M_ST[y.st]) G.rapQ=1; },
    ai(G,dt,I){ const y=G.y,u=G.u,k=G.k,dx=u.x-y.x,ad=Math.abs(dx); y.sT-=dt; if(y.ankG>0) y.ankG-=dt;
      const fc=()=>{ y.face=dx>=0?1:-1; };
      const hitU=(reach,sure)=>{ if(y.hitD) return; const d=(u.x-y.x)*y.face; if(sure||(d>-6&&d<=reach&&!inv(G)&&u.st!=='down')){ y.hitD=1; if(sure){ G.sureDone=1; cut(G,'breath','sever_breath'); } else graze(G,y.face); } };
      const go=(st,T)=>{ y.st=st; y.sT=T; y.hitD=0; };
      const ankOff=()=>{ if(y.ank){ y.ank=0; y.ankG=K.graceT; ev(G,'ankle',{on:0}); } };
      /* 손등 치기: 쉬는 때 공격 키를 누르고 있거나 붙어서 그냥 휘두르면 */
      if(M_ST[y.st]&&!G.surePend){ const thr=k.rap.hold[Math.min(1,G.round)]; if(G.aH>thr||G.rapQ||(G.swNew&&!u.low&&ad<k.rap.reach)){ G.rapQ=0; y.prev=y.st==='reset'?{st:'reset',sT:Math.max(.6,y.sT)}:null; fc(); go('rap',k.rap.w); ev(G,'tele',{pat:'rap',t:k.rap.w}); return; } }
      G.rapQ=0;
      switch(y.st){
        case 'walk': { fc(); const wall=y.face>0?y.x<40:y.x>N.W-40;
          if(ad<k.keep[0]&&!wall) y.x-=y.face*k.spd*dt; else if(ad>k.keep[1]) y.x+=y.face*k.spd*1.3*dt; y.x=clamp(y.x,18,N.W-18);
          if(G.surePend){ go('sure',k.sure); ev(G,'tele',{pat:'sure',t:k.sure}); return; }
          if(y.sT<=0){ if(y.left<=0){ go('reset',k.reset); y.said=0; ev(G,'reset',{on:1}); line(G,'reset',0); return; }
            const P=k.pats[Math.min(G.round,k.pats.length-1)]; let pat=G.newPat||P[Math.floor(rnd(G)*P.length)];
            if(G.newPat){ const n=pat==='dbl'?2:pat==='feint'?3:0; G.newPat=null; if(n){ ev(G,'round',{n}); line(G,'round'+n,0); } }
            G.pats[pat]=1; y.act=pat; y.left--; y.ph=0;
            if(pat==='feint'){ go('pull',k.feint.p); ev(G,'tele',{pat:'lunge',t:k.feint.p+k.feint.h,feint:1}); }
            else { const T=k[pat].w; go('wind',T); ev(G,'tele',{pat,t:T}); if(pat==='lunge'||pat==='dbl') y.glint=0; } } break; }
        case 'rap': if(y.sT<=0){ const d=(u.x-y.x)*y.face; if(!inv(G)&&d>-8&&d<=k.rap.reach+8&&u.st!=='down'){ u.off=k.rap.off; if(u.st==='atk'){ u.st='idle'; u.low=0; } u.buf=null; G.raps++; ev(G,'rap',{hit:1,x:u.x});
            ev(G,'disarm'); line(G,G.raps===1?'mira_rap':'mira_rap2',0); } else ev(G,'rap',{hit:0,x:u.x}); G.aH=-.4;
          if(y.prev){ const p=y.prev; y.prev=null; go(p.st,p.sT); } else go('walk',rr(G,k.gap)); } break;
        case 'pull': if(y.sT<=0){ go('pause',k.feint.h); ev(G,'glint'); } break;
        case 'pause': if(y.sT<=0){ go('strike',k.feint.s); ev(G,'lunge',{x:y.x}); } break;
        case 'wind': { const a=k[y.act]||k.lunge;
          if(y.act==='sweep'){ fc(); if(ad>56) y.x=clamp(y.x+y.face*a.chase*dt,18,N.W-18); }
          if((y.act==='lunge'||y.act==='dbl')&&!y.glint&&y.sT<=(k.lunge.glint)){ y.glint=1; ev(G,'glint'); }
          if(y.sT<=0){ go('strike',a.s); ev(G,y.act==='sweep'?'sweep':'lunge',{x:y.x}); } break; }
        case 'sure': fc(); if(y.sT<=0){ go('strike',.12); y.act='sure'; ev(G,'lunge',{x:y.x,sure:1}); y.x=clamp(u.x-y.face*48,18,N.W-18); } break;
        case 'strike': { const a=y.act==='sure'?k.lunge:k[y.act]||k.lunge, st=a.step||0;
          if(st) y.x=clamp(y.x+y.face*st/a.s*dt,18,N.W-18);
          hitU(a.reach,y.act==='sure'); if(G.done) return;
          if(y.sT<=0){ if(y.act==='dbl'&&!y.ph){ y.ph=1; go('wind2',k.dbl.g); return; }
            if(y.act==='sweep') go('rec',a.r); else { go('rec',y.act==='sure'?.7:a.r); y.ank=1; ev(G,'ankle',{on:1}); }
            if(y.act==='sure') G.surePend=0; } break; }
        case 'wind2': fc(); y.x=clamp(y.x+y.face*24*dt,18,N.W-18); if(y.sT<=0){ go('strike',k.dbl.s); ev(G,'lunge',{x:y.x,second:1}); } break;
        case 'rec': if(y.sT<=0){ ankOff(); go('walk',rr(G,k.gap)); } break;
        case 'hop': { const kk=clamp(1-y.sT/.32,0,1); y.x=y.from+(y.to-y.from)*kk; if(y.sT<=0){ go('walk',rr(G,k.gap)*.6); } break; }
        case 'reset': fc(); if(G.surePend&&y.said){ go('sure',k.sure); ev(G,'tele',{pat:'sure',t:k.sure}); ev(G,'reset',{on:0}); return; }
          if(y.sT<=0){ ev(G,'reset',{on:0}); y.left=k.bundle; y.said=1; go('walk',.5); } break; } } };

  /* ════ 도른 ════ */
  const D_OPEN={stuck:1,turn:1,reel:1,skid:1};
  const dorn={id:'dorn',name:'도른',x0:K.dorn.x0,knotHP:K.dorn.knot,cap:K.dorn.cap,rounds:['dorn1','dorn2'],knot:{part:'nape',dx:-6,dy:-40},
    sev:['ear'],storySev:['ear','graze','down'],pats:[['charge'],['charge','slam'],['charge','slam']],music:'jyDorn',draw:'dorn',body:8,gap:20,step:stepB,
    init(G){ init0(G,'dorn',['arm','breath']); const y=G.y; Object.assign(y,{x:K.dorn.x0,face:-1,st:'first0',sT:.7,said:1,op:0,talked:0,run:0,hitD:0}); G.waves=[]; G.shield=[]; G.knot=1; G.pend.push(['knot']); G.pins=0; G.pinN=0; },
    knotVis:G=>!(G.o&&G.o.ember)||G.t<2||G.knotF>0||!!D_OPEN[G.y.st],
    solid:G=>G.u.st!=='roll'&&G.u.st!=='pin'&&G.y.st!=='pin'&&G.y.st!=='charge'&&G.u.st!=='wriggle',
    gate(G,dt,I){ const u=G.u,y=G.y; if(u.st!=='pin') return false;
      const eL=I.l&&!G.pl, eR=I.r&&!G.pr; G.pl=I.l; G.pr=I.r;
      if((eL&&G.pinLast!=='l')||(eR&&G.pinLast!=='r')){ G.pinLast=eL?'l':'r'; G.pinN++; ev(G,'wriggle',{n:G.pinN}); }
      else if(eL||eR) ev(G,'wriggle',{n:G.pinN,miss:1});
      if(G.pinN>=G.k.pin.n){ /* 등 뒤로 굴러 나온다 */ const f=y.face; u.x=clamp(y.x-f*G.k.pin.behind,14,N.W-14); u.st='wriggle'; u.sT=.32; u.inv=.6; u.face=f; y.st='reel'; y.sT=G.k.pin.reel; y.op++; y.said=0; y.talked=0; ev(G,'free',{x:u.x}); return true; }
      if(!G.pinFirst&&u.sT<=0){ const f=y.face; u.x=clamp(y.x+f*G.k.pin.toss,14,N.W-14); u.st='idle'; y.st='walk'; y.sT=1.0; ev(G,'free',{x:u.x,fail:1}); graze(G,f); }
      return true; },
    talkOpen:G=>{ const y=G.y,u=G.u,dx=(u.x-y.x)*y.face; return !!D_OPEN[y.st]&&!y.said&&dx<0&&-dx<=G.k.range; },
    onSay(G){ const y=G.y; if(D_OPEN[y.st]) y.sT+=G.k.talkTurn; y.said=1; y.talked=1; if(G.round===1){ ev(G,'round',{n:1}); line(G,'round1',0); } if(G.round===2){ ev(G,'round',{n:2}); line(G,'round2',0); } },
    strike(G,A){ const y=G.y,u=G.u,dx=(u.x-y.x)*y.face, behind=dx<0;
      if(behind&&D_OPEN[y.st]&&-dx<=G.k.back+6){ if(y.talked){ coldOr(G,y.x,0); return; } if(coldOr(G,y.x,1)) burn(G,N.burn.per[G.stage],y.x-y.face*6); return; }
      if(behind){ coldOr(G,y.x,0); return; }
      /* 앞: 방패 */
      ev(G,'shield',{x:y.x+y.face*10,n:0}); ev(G,'hit',{x:y.x+y.face*10,y:N.floor-26,dir:u.face,big:0,on:'y'}); u.x-=u.face*G.k.shield.push;
      G.shield=G.shield.filter(t=>G.t-t<G.k.shield.t); G.shield.push(G.t); if(G.shield.length>=G.k.shield.n){ G.shield=[]; ev(G,'shield',{x:y.x+y.face*10,n:3,rim:1}); graze(G,-u.face); } },
    ai(G,dt){ const y=G.y,u=G.u,k=G.k,dx=u.x-y.x,ad=Math.abs(dx); y.sT-=dt;
      const behind=dx*y.face<0, tT=()=>k.turn[Math.min(G.round,2)];
      const go=(st,T)=>{ y.st=st; y.sT=T; y.hitD=0; };
      const open=st=>{ y.op++; y.said=0; y.talked=0; };
      /* 실 물결 */
      for(const w of G.waves){ w.x+=w.d*k.slam.v*dt; w.t+=dt; if(!w.hit&&Math.abs(w.x-u.x)<7&&u.st!=='pin'&&u.st!=='down'){ if(inv(G)){ w.hit=1; G.dodges++; ev(G,'dodge'); } else { w.hit=1; graze(G,w.d); if(G.done) return; } } }
      G.waves=G.waves.filter(w=>w.t<k.slam.life&&w.x>-10&&w.x<N.W+10);
      const pin=first=>{ u.st='pin'; u.sT=first?99:k.pin.t; u.buf=null; G.pinN=0; G.pinLast=''; G.pins++; G.pinFirst=first?1:0; G.pl=G.pr=0; y.st='pin'; y.sT=99; y.x=clamp(u.x-y.face*10,18,N.W-18); ev(G,'pin',{x:u.x,first:first?1:0}); ev(G,'hit',{x:u.x,y:N.floor-14,dir:y.face,big:2,on:'u'});
        if(first){ cut(G,'ear','dorn_ear'); u.st='pin'; u.sT=99; u.inv=0; } };
      switch(y.st){
        case 'first0': y.face=dx>=0?1:-1; if(y.sT<=0){ go('first',k.first.t); ev(G,'tele',{pat:'first',t:k.first.t}); } break;
        case 'first': if(y.sT<=0){ y.x=clamp(u.x-y.face*k.first.d,18,N.W-18); y.run=0; go('charge',2); y.first=1; ev(G,'charge',{x:y.x,first:1}); } break;
        case 'walk': {
          if(behind&&u.st!=='pin'){ open(); go('turn',tT()); ev(G,'turn',{x:y.x}); break; }
          y.face=dx>=0?1:-1; if(ad>22) y.x=clamp(y.x+y.face*k.spd*dt,18,N.W-18);
          if(y.sT<=0){ const slam=G.round>=1&&ad<k.slam.near&&(ad<50||rnd(G)<.45);
            if(slam){ go('raise',k.slam.w); ev(G,'tele',{pat:'slam',t:k.slam.w}); }
            else { go('inhale',k.inhale); ev(G,'inhale',{x:y.x,aud:u.ear||y.x>=u.x?1:0,t:k.inhale}); ev(G,'tele',{pat:'charge',t:k.inhale}); } } break; }
        case 'inhale': if(y.sT<=0){ y.run=0; go('charge',3); ev(G,'charge',{x:y.x}); } break;
        case 'charge': { const v=k.charge.v*dt; y.x+=y.face*v; y.run+=v;
          const d=(u.x-y.x)*y.face;
          if(u.st!=='down'&&u.st!=='pin'&&d>-4&&d<k.charge.hit){ if(y.first){ y.first=0; pin(1); return; } if(!inv(G)){ pin(0); return; } }
          if(d<-k.charge.over&&!y.first){ open(); go('skid',k.skid); ev(G,'skid',{x:y.x}); break; }
          if(y.x<k.wall[0]||y.x>k.wall[1]){ y.x=clamp(y.x,k.wall[0],k.wall[1]); open(); go('stuck',k.stuck); ev(G,'stuck',{x:y.x}); break; }
          if(y.run>=k.charge.d) go('crec',k.rec); break; }
        case 'crec': if(y.sT<=0){ if(behind){ open(); go('turn',tT()); ev(G,'turn',{x:y.x}); } else go('walk',rr(G,k.think)); } break;
        case 'raise': y.face=dx>=0?1:-1; if(y.sT<=0){ G.waves.push({x:y.x,d:1,t:0},{x:y.x,d:-1,t:0}); ev(G,'slam',{x:y.x}); go('srec',k.slam.rec); } break;
        case 'srec': if(y.sT<=0) go('walk',rr(G,k.think)*.8); break;
        case 'skid': y.x=clamp(y.x+y.face*24*Math.max(0,y.sT)*dt,18,N.W-18); if(y.sT<=0){ if(behind){ go('turn',tT()); ev(G,'turn',{x:y.x}); } else go('walk',rr(G,k.think)); } break;
        case 'stuck': if(y.sT<=0){ if(behind){ go('turn',tT()); ev(G,'turn',{x:y.x}); } else go('walk',rr(G,k.think)); } break;
        case 'reel': if(y.sT<=0){ if(behind){ go('turn',tT()); ev(G,'turn',{x:y.x}); } else go('walk',rr(G,k.think)); } break;
        case 'turn': if(y.sT<=0){ y.face=dx>=0?1:-1; go('walk',rr(G,k.think)*.7); } break;
        case 'pin': break; } } };

  /* ════ 페이 ════ */
  const fei={id:'fei',name:'페이',x0:K.fei.spots[0],knotHP:100,cap:K.fei.cap,rounds:['fei1','fei2'],knot:{part:'back',dx:-2,dy:-18},
    sev:['leg'],storySev:['graze','graze','down'],pats:[[]],music:'jyFei',draw:'fei',body:30,gap:0,act:1,step:stepB,
    init(G){ init0(G,'fei',['arm','breath','ear']); const k=G.k,y=G.y,i=Math.floor(rnd(G)*k.spots.length); Object.assign(y,{x:k.spots[i],face:1,st:'crouch',sT:0,said:1}); G.u.x=k.ux; G.u.face=1;
      G.ph='find'; G.cryT=.8; G.heard=0; G.hintT=k.hint; G.thr=k.threads.slice(); G.sq=0; G.hand=k.hand.max; G.handOn=0; G.hug=0; G.hug0=0; G.turnH=0; G.turns=0; G.talkT=0; G.knot=0; G.knotOn=0; G.grabT=0; },
    solid:()=>false,
    walkK:G=>G.ph==='find'?.8:1,
    faceLock:G=>G.ph!=='find',
    gate(G,dt,I,mx){ const u=G.u,k=G.k; if(G.ph==='find') return false;
      if(G.ph==='grab'){ G.ph='held'; return true; }
      if(u.st==='hit'){ if(u.sT<=0) u.st='idle'; return true; }
      u.buf=null;
      /* 끌어안기: 3단계 · 매듭을 부른 뒤 · 행동을 누르고 있는 동안 */
      const can=G.stage>=3&&G.knotOn&&G.hand>0;
      if(I.act&&can){ if(!G.hug){ G.hug=1; G.hug0=G.burn; G.hugs=(G.hugs|0)+1; u.st='hug'; ev(G,'hug',{on:1}); if(G.hugs===1||G.hugs%3===0) line(G,'fei_hold',0); }
        G.burnAcc=(G.burnAcc||0)+dt; G.burn=Math.min(N.burn.max,G.burn+k.hug*dt);
        if(G.burnAcc>=.3){ G.burnAcc=0; G.burns++; ev(G,'burn',{amt:k.hug*.3,s:G.stage,x:G.y.x}); if(G.burns%5===1) line(G,'burn_hit',G.burns>>2); }
        if(!G.half&&G.burn>=N.burn.half){ G.half=1; ev(G,'burnHalf'); }
        if(G.burn>=N.burn.max){ G.win=1; G.done=1; G.talkOk=0; ev(G,'shatter'); ev(G,'win'); }
        return true; }
      if(G.hug){ G.hug=0; const lost=(G.burn-G.hug0)/2; G.burn=Math.max(0,G.burn-lost); u.st='idle'; ev(G,'hug',{on:0,lost}); }
      if(I.act&&!can&&I.actP) ev(G,'nohug',{why:!G.knotOn?'knot':G.stage<3?'heat':'hand'});
      /* 돌아서기: ← · →를 0.6초 */
      if(mx){ G.turnH+=dt; if(G.turnH>=k.turn&&!G.turned){ G.turned=1; G.turns++; u.st='turn'; u.sT=.9; u.face=G.y.x>=u.x?-1:1; G.sq+=k.sq; ev(G,'turn',{n:G.turns}); ev(G,'squeeze',{v:G.sq}); if(G.turns<=3) say1(G,'fei_turn',G.turns-1);
          if(G.sq>=100){ G.sq=0; ev(G,'squeeze',{v:0,snap:1}); graze(G,-u.face); } } }
      else { G.turnH=0; G.turned=0; }
      if(u.st==='turn'&&u.sT<=0&&!mx){ u.st='idle'; u.face=G.y.x>=u.x?1:-1; }
      /* 말하기는 받는다(ulan의 말하기 갈래만) */
      if(u.st==='idle'||u.st==='turn'){ if(I.talkP&&(G.talkOk||G.tg>0)&&!G.y.said){ const kk=J.roundKey(G); G.cho=kk; G.talkOk=0; G.tg=0; ev(G,'cho',{key:kk,0:'cho',1:kk}); } }
      return true; },
    talkOpen:G=>G.ph==='held'&&!G.y.said&&G.talkT>=G.k.talkEvery&&!G.hug,
    onSay(G){ G.y.said=1; G.talkT=0; },
    strike(G){ /* 찾는 동안 휘둘러도 어둠만 가른다 */ },
    heatTick(G,dt){ const k=G.k; if(G.ph!=='held') return;
      const s3=J.stageH(G.heat,G.stage)>=3;
      if(s3&&!G.handOn&&G.hand>0){ G.handOn=1; ev(G,'hand',{v:G.hand,on:1}); if(!G.handSaid){ G.handSaid=1; line(G,'fei_hand',0); } }
      if(G.handOn){ G.hand=Math.max(0,G.hand-k.hand.rate*dt); if(!s3&&!G.hug){ G.handOn=0; ev(G,'hand',{v:G.hand,on:0}); }
        if(G.hand<=0){ G.handOn=0; G.heat=Math.max(0,G.heat-k.drop); G.hold=0; G.drops=(G.drops|0)+1; ev(G,'drop'); line(G,'fei_drop',0); if(G.hug){ G.hug=0; const lost=(G.burn-G.hug0)/2; G.burn=Math.max(0,G.burn-lost); G.u.st='idle'; ev(G,'hug',{on:0,lost}); } } }
      if(!s3&&G.hand<=0&&J.stageOf(G.heat)<3) G.handRe=1;
      if(G.handRe&&J.stageOf(G.heat)>=3){ G.handRe=0; G.hand=k.hand.max; } },
    ai(G,dt){ const y=G.y,u=G.u,k=G.k;
      if(G.ph==='find'){ const T=G.t;
        /* 천장의 실: 서서 지나가면 닿는다 · 구르기(낮게)로 밑을 지난다 */
        G.thr.forEach((tx,i)=>{ const bot=k.ty+Math.sin(T*2*Math.PI/k.swayT+i*1.7)*k.sway, top=N.floor-(u.st==='roll'?k.lie:k.stand);
          if(Math.abs(u.x-tx)<4&&top<bot&&u.st!=='hit'&&u.inv<=0){ ev(G,'snap',{x:tx}); graze(G,u.x>=tx?1:-1); u.x=clamp(u.x+(u.x>=tx?10:-10),14,N.W-14); } });
        if(G.done) return;
        G.cryT-=dt; if(G.cryT<=0){ G.cryT=k.cry; const aud=u.ear||y.x>=u.x||(G.as&&G.as.earVis)?1:0; if(aud) G.heard++; ev(G,'cry',{x:y.x,aud,d:y.x-u.x}); }
        G.hintT-=dt; if(G.hintT<=0){ G.hintT=1e9; const i=y.x<u.x?0:1; ev(G,'hint',{i}); say1(G,'fei_hint',i); }
        if(Math.abs(y.x-u.x)<k.find&&u.st!=='hit'){ G.ph='grab'; G.foundT=G.t; u.st='idle'; u.buf=null; u.face=y.x>=u.x?1:-1; y.x=clamp(u.x+u.face*9,14,N.W-14); y.st='grab'; y.face=-u.face; ev(G,'grab',{x:y.x}); }
        return; }
      if(G.ph==='held'){ G.grabT+=dt; G.talkT+=dt;
        if(!G.knotOn&&G.grabT>=k.callAt){ G.knotOn=1; G.knot=1; G.callT=G.t; ev(G,'knot'); line(G,'fei_call',0); }
        if(G.talkT>=k.talkEvery&&G.y.said&&!G.hug){ G.y.said=0; }
        y.st=G.hug?'hold':G.u.st==='turn'?'cry':'grab'; } } };

  /* 판을 만든 뒤 함께 하는 일: 정해진 몸 · 잔열 · 칸 · 사본 숫자 */
  const init0=(G,id,body)=>{ const u=G.u,k=numsB(G,id); G.k=k; Object.defineProperty(G,'k',{value:k,enumerable:false,writable:true});
    for(const p of body){ u[p]=0; if(!(u.cut=u.cut||[]).includes(p)) u.cut.push(p); }
    u.x=k.ux; u.face=1; u.br=K.breath.n; u.brT=0; u.off=0; u.low=0;
    if(!(G.o&&G.o.heat0!=null)) G.heat=k.h0; G.heat=Math.min(G.heat,G.cap); G.stage=J.stageOf(G.heat);
    G.story=1; G.pip=G.pip0=G.o&&G.o.ember?N.story.pipE:N.story.pip; G.hurt=0;
    if(G.o&&G.o.ember) G.n.desp.gap=G.n.desp.gap.map(v=>v*K.ember.gap);
    G.despT=rr(G,G.n.desp.gap); G.arrows=[]; G.y.said=1; hud(G); };

  for(const b of [mira,dorn,fei]) if(!J.BOSS[b.id]||J.BOSS[b.id].sample) J.BOSS[b.id]=b;

  /* ── 자동 조작(점검 · 개발 자동 진행): 사람 같은 봇 · 반응이 늦고 가끔 틀린다 ── */
  const bot=(id,bseed,o)=>{ o=o||{}; let s=(bseed>>>0)||1; const R=()=>{ s=(s+0x6D2B79F5)>>>0; let t=s; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
    const pf=!!o.perfect, mis=pf?0:(o.mis!=null?o.mis:.14); let react=pf?.04:.06+R()*.1, skip=0, holdT=0, lastAud=-1, lastCryD=0, goal=0, turnT=0, hugWait=0;
    const pick=G=>{ const L=J.cho(G.cho); let best=0; L.forEach((c,i)=>{ if((+c.heat||0)>(+L[best].heat||0)) best=i; });
      if(o.worst) return L.reduce((a,c,i)=>(+c.heat||0)<(+L[a].heat||0)?i:a,0); return !pf&&R()<.22?(best+1+Math.floor(R()*2))%L.length:best; };
    const can=u=>u.breath||u.br>0;
    const inp=G=>{ const u=G.u,y=G.y,I={}; const dx=y.x-u.x,ad=Math.abs(dx),dir=dx>=0?1:-1, t=G.t, go=d=>{ I.r=d>0; I.l=d<0; };
      /* 새 공격이 보이면 이번 것을 놓칠지 정한다(사람은 가끔 늦는다) · 반응 시간도 그때마다 흔들린다 */
      for(const e of G.ev) if(e.k==='tele'||e.k==='inhale'||e.k==='slam'||e.k==='charge'&&!e.first){ skip=R()<mis?1:0; if(!pf) react=.06+R()*.12; }
      if(G.think&&!o.noTalk&&R()<(pf?1:.4)){ I.talkP=1; return I; }
      if(holdT>0){ holdT-=1/N.hz; I.atk=1; return I; }
      if(id==='mira'){
        const busy=u.st==='atk'||u.st==='roll'||u.st==='hit'||u.st==='gasp';
        const wind=(y.st==='wind'||y.st==='pause'||y.st==='sure'||y.st==='wind2')?y.sT:y.st==='pull'?y.sT+G.k.feint.h:9;
        if(wind<9){ if(!busy&&!skip&&wind<=.07+react*.5&&can(u)){ I.rollP=1; go(dir); }
          else if(!busy&&skip&&y.st==='pull'&&can(u)&&R()<.05){ I.rollP=1; go(dir); }  /* 속임수에 걸린다 */
          return I; }
        if(y.st==='strike'||y.st==='rap') return I;
        if(y.st==='rec'&&y.ank){ if(ad>34) go(dir); else if(!busy&&!(u.off>0)) I.atkP=1; return I; }
        if(y.st==='reset'){ if(G.talkOk&&!o.noTalk&&G.stage<2){ I.talkP=1; return I; }
          if(G.stage>=1&&ad<36&&!busy&&!(u.off>0)){ I.d=1; I.atkP=1; } else if(G.stage>=1||ad>70) go(dir); return I; }
        if(y.st==='walk'){ if(o.holdy&&!busy&&ad<100){ I.atk=1; return I; }
          if(!pf&&!busy&&ad<80&&R()<.004){ holdT=.32; I.atk=1; return I; }             /* 손목에 힘이 들어간다 */
          if(!pf&&!busy&&ad<56&&R()<.006){ I.atkP=1; return I; }                     /* 붙어서 그냥 휘두른다 */
          if(G.stage>=1&&ad<=40&&!busy&&!(u.off>0)&&R()<.25){ I.d=1; I.atkP=1; } else if(ad>90||(G.stage>=1&&ad>44&&R()<.5)) go(dir); }
        return I; }
      if(id==='dorn'){
        if(u.st==='pin'){ if(R()<(pf?1:.4)){ const L=(G.pinN%2===0); I.l=L; I.r=!L; } return I; }
        const busy=u.st==='atk'||u.st==='roll'||u.st==='hit'||u.st==='gasp'||u.st==='wriggle';
        for(const w of G.waves){ const d=(u.x-w.x)*w.d; if(!w.hit&&!skip&&d>0&&d<16+react*130&&!busy&&can(u)){ I.rollP=1; go(-w.d); return I; } }
        const behind=(u.x-y.x)*y.face<0;
        if(y.st==='charge'){ const d=(u.x-y.x)*y.face; if(!skip&&d>0&&d<24+react*140&&!busy&&can(u)){ I.rollP=1; go(dir); } return I; }
        if((y.st==='stuck'||y.st==='turn'||y.st==='reel'||y.st==='skid')&&behind){ if(ad>26){ go(dir); return I; }
          if(G.talkOk&&!o.noTalk&&!y.talked&&(G.stage<1||(G.heat<70&&R()<.4))){ I.talkP=1; return I; } if(!busy&&!y.talked) I.atkP=1; return I; }
        if(y.st==='stuck'){ go(dir); if(ad<46&&!busy&&can(u)&&R()<.2) I.rollP=1; return I; }
        if(!pf&&!busy&&!behind&&ad<40&&R()<.01){ I.atkP=1; return I; }                 /* 방패를 친다 */
        if(y.st==='inhale'){ if(ad<70) go(-dir); return I; }
        if(y.st==='raise') return I;
        if(ad>70) go(dir); else if(ad<50) go(-dir);
        return I; }
      if(id==='fei'){
        if(G.ph==='find'){ const busy=u.st==='roll'||u.st==='hit'||u.st==='gasp';
          for(const e of G.ev) if(e.k==='cry'&&e.aud){ lastAud=t; lastCryD=e.d; }
          if(lastAud>=0&&t-lastAud<4) goal=lastCryD>0?1:-1; else if(!goal) goal=R()<.5?-1:1; else if(u.x<30) goal=1; else if(u.x>N.W-30) goal=-1;
          const nx=G.thr.find(tx=>(tx-u.x)*goal>0&&(tx-u.x)*goal<16+(pf?0:R()*6));
          if(nx!=null){ if(!busy&&can(u)&&Math.abs(nx-u.x)>5){ I.rollP=1; go(goal); return I; } if(busy) go(goal); return I; }
          go(goal); return I; }
        if(G.ph!=='held') return I;
        if(turnT>0){ turnT-=1/N.hz; I.l=1; return I; }
        if(!pf&&!G.hug&&(o.turn?R()<.01:R()<.0015)){ turnT=.75; I.l=1; return I; }      /* 돌아선다 */
        if(G.talkOk&&!o.noTalk&&!G.hug&&(G.stage<3||G.heat<92)){ I.talkP=1; return I; }
        if(G.stage>=3&&G.knotOn&&G.hand>0){ if(!G.hug&&hugWait<(pf?0:.4+R()*.3)){ hugWait+=1/N.hz; return I; } hugWait=0; I.act=1; if(!G.hug) I.actP=1;
          if(!pf&&G.hug&&R()<.003){ I.act=0; } }
        return I; }
      return I; };
    return {inp,pick}; };
  /* 봇으로 한 판(전투 기록까지) */
  const run=(id,seed,bseed,o,bo)=>{ const G=J.newFight(seed,Object.assign({boss:id},o||{})), b=bot(id,bseed,bo); let n=0; G.rec=[];
    while(!G.done&&n++<N.hz*400){ if(G.cho){ J.say(G,b.pick(G)); continue; } J.step(G,1/N.hz,b.inp(G)); } return G; };
  J.B4={K,bot,run};
})(JY);
if(typeof module!=='undefined') module.exports=JY;
