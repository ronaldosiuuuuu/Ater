/* 잔열 · 5장 단장과의 말의 전투(JY.MODE.word): 움직이지 않는 단장 앞에서 칼이 아니라 말이 싸움이다. 화면은 ui/screens/janyeol-word.js, 대본은 game/janyeol-d5.js(w_*).
   다리를 잃은 울란은 이벨에게 기대어 한 몸으로 움직인다(구르기 없음 · 함께 숙이기). 말하기를 누르면 차례의 말(다섯)이 글자 덩이로 단장의 가슴까지 날아간다.
   날아가는 말은 둘의 몸을 따른다: 서 있으면 윗줄(머리 높이), 숙이고 있으면 아랫줄(발 높이)로 옮겨 간다. 말을 지켜 가슴까지 보내는 것이 이 싸움의 동사다.
   균열은 단장의 등 뒤에서 실로 벤다(말 하나가 닿을 때마다 화가 올라 새 수가 늘어난다):
     sweep 한 줄 베기(윗줄은 끝까지 · 아랫줄은 길이가 정해져 있다) · snip 가슴 앞의 짧은 끊기(몸에는 닿지 않고 그 줄의 말만 노린다) ·
     dbl 두 줄을 잇달아 · lash 둘이 선 자리에 위에서 내리꽂는 실(옆으로 비켜 선다) · combo 두 수를 엮어서(마지막 말에서).
   베기와 같은 줄에 있던 말은 잘려 떨어진다(다시 보내야 한다). 몸에 닿으면 칸 하나 · 칸이 다 떨어지면 처음부터.
   말이 닿으면 균열이 움찔하며 잠깐 쉰다(그 사이 숨). 다섯 말이 다 닿아도 실은 타지 않는다. 침묵 → 고를 말 하나(JY.CHO.w_true) → 흰 말은 균열의 베기가 모두 비켜 간다 →
   진짜 불꽃 → 공격을 누르고 있으면 둘이 단장에게 한 걸음씩 다가가며 실이 한 겹씩 탄다(세 겹 · 겹마다 더 오래).
   셈만 한다(node로도 읽힌다) · 난수는 판의 씨앗(G.rs) · 입력은 JY.unmask2 꼴 {l,r,d 누르고 있음 · atk 누르고 있음 · talkP 누름}.
   숫자는 JY.WN 한 곳(잔불은 WN.ember 배율). 사건 G.ev: send · land · still · recoil · phase · cutword · save(말이 베기를 비켜 감) · warn · sweepTell · sweep · hit · down · idle · silence · cho · sayTrue · true · bend · flame · layer · tug · win. */
var JY=(typeof JY!=='undefined'&&JY)?JY:(typeof module!=='undefined'?require('./janyeol.js'):{});
(J=>{ 'use strict';
  const WN=J.WN={
    /* 자리(월드 x): 둘이 오가는 칸 · 단장 가슴(말이 닿는 곳) · 균열의 베기가 시작하는 곳(단장의 등 뒤) · 두 줄의 높이 · 말이 줄을 옮기는 빠르기 */
    x0:84, xmin:48, xmax:124, v:40, hw:7, mouth:10, H:200, RX:214, lane:[112,140], duckT:.12, wy:150, band:10,
    /* 말: 차례마다 빠르기(px/초) · 잘린 뒤 다시 보낼 때까지 · 흰 말 */
    sp:[30,27,25,23,21], resend:.45, vTrue:24,
    /* 단계(한 말 수 0~4)마다: 베기 사이[짧게, 길게] · 수의 무게 · 아랫줄 길이 고르기 */
    ph:[{gap:[2.0,2.4],pat:{sweep:1},Lbot:[90,116]},
      {gap:[1.7,2.1],pat:{sweep:1.6,snip:1.4},Lbot:[90,116]},
      {gap:[1.5,1.9],pat:{sweep:1.2,snip:1,dbl:1.4},Lbot:[90,116,140]},
      {gap:[1.35,1.7],pat:{sweep:1,snip:1,dbl:1,lash:1.6},Lbot:[90,116,140]},
      {gap:[1.1,1.45],pat:{sweep:.8,snip:1,dbl:1.2,lash:1,combo:1.6},Lbot:[116,140]}],
    Ltop:240, Lsnip:[44,58],
    /* 예고 길이: 베기 · 끊기 · 잇는 둘째 · 내리꽂기 · 엮은 수 사이 */
    tell:.62, snipTell:.56, dblTell:.42, dblGap:.28, lashTell:.75, lashW:8, strike:.1, prev:1.8, first:2.4, landBeat:1.8,
    /* 맞음 · 칸 · 쉼 */
    stun:.6, inv:1.2, pips:3, idle:7, teach:1.5, selfSay:16,
    /* 말 모으기: 최대(초) · 큰 말의 문턱 · 큰 말의 빠르기 배 */
    chg:{max:1.2, big:.55, slow:.8},
    hush:.9, trueGap:.42, flame:.4, layerT:[.9,1.25,1.8], layerRest:.45, burnX:172, burnV:18, tug:.55, endT:1.6,
    /* 잔불(어려움) */
    ember:{gap:.88, prev:1.25, pips:3, sp:.92, tell:.86}};
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const rnd=G=>J.rnd(G);
  const ev=(G,k,o)=>{ G.ev.push(Object.assign({k},o||{})); };
  const em=G=>G.o.ember?WN.ember:null;
  const phOf=G=>WN.ph[clamp(G.said,0,4)];
  const tk=(G,t)=>t*(em(G)?em(G).tell:1)*(G.said===0?WN.teach:1);
  const laneY=l=>WN.lane[l|0];
  const pickLane=G=>{ const h=G.sw.hist; let l=rnd(G)<.5?0:1; if(h.length>=2&&h[h.length-1]===h[h.length-2]&&h[h.length-1]===l) l=1-l; return l; };
  const pickBot=G=>{ const A=phOf(G).Lbot; return A[Math.floor(rnd(G)*A.length)%A.length]; };
  const gapOf=G=>{ const g=phOf(G).gap, k=em(G)?em(G).gap:1; return (g[0]+(g[1]-g[0])*rnd(G))*k; };
  const prevOf=G=>em(G)?em(G).prev:WN.prev;
  const sweepOf=(G,lane,L)=>({k:'sweep',lane,L:lane===0?WN.Ltop:(L||pickBot(G)),tell:tk(G,WN.tell)});
  const snipOf=(G,lane)=>({k:'snip',lane,L:WN.Lsnip[rnd(G)<.5?0:1],tell:tk(G,WN.snipTell)});
  const lashOf=G=>({k:'lash',lane:-1,L:0,tell:tk(G,WN.lashTell)});
  /* 수 고르기: 단계의 무게대로 · 같은 수가 셋 잇달아 나오지 않게 */
  const pickPat=G=>{ const P=phOf(G).pat, ks=Object.keys(P); let tot=0; for(const k of ks) tot+=P[k]; let r=rnd(G)*tot, k=ks[ks.length-1]; for(const q of ks){ r-=P[q]; if(r<0){ k=q; break; } }
    const h=G.sw.ph2; if(h.length>=2&&h[h.length-1]===k&&h[h.length-2]===k&&ks.length>1) k=ks[(ks.indexOf(k)+1)%ks.length]; h.push(k); if(h.length>4) h.shift(); return k; };
  const build=(G,k)=>{ const a=pickLane(G);
    if(k==='snip') return [snipOf(G,a)];
    if(k==='dbl'){ const s2=sweepOf(G,1-a,1-a===1?116:0); s2.tell=tk(G,WN.dblTell); return [sweepOf(G,a,a===1?116:0),s2]; }
    if(k==='lash') return [lashOf(G)];
    if(k==='combo'){ const c=Math.floor(rnd(G)*3)%3;
      if(c===0){ const s2=snipOf(G,1); s2.tell=tk(G,WN.dblTell+.06); return [sweepOf(G,0),s2]; }          /* 윗줄 베기 → 일어서며 아랫줄 끊기 */
      if(c===1){ const s2=sweepOf(G,1,116); s2.tell=tk(G,WN.dblTell+.12); return [lashOf(G),s2]; }        /* 내리꽂기 → 비켜 선 자리에 아랫줄 */
      const s2=snipOf(G,0); s2.tell=tk(G,WN.dblTell+.06); return [sweepOf(G,1,116),s2]; }                 /* 아랫줄 베기 → 숙이며 윗줄 끊기 */
    return [sweepOf(G,a)]; };
  /* 다음 수를 정한다(쉬는 시간 뒤에 줄 q의 첫 칸부터) */
  const plan=(G,first,wait)=>{ const s=G.sw; s.q=build(G,first?'sweep':pickPat(G)); for(const c of s.q) c.id=s.uid=(s.uid|0)+1; s.cur=null; s.ph='rest'; s.t=wait!=null?wait:first?WN.first:Math.max(.25,gapOf(G)-s.q[0].tell); s.hitP=0; s.hitW=0; show(G); };
  /* 화면 · 봇이 읽는 「보이는 수」: 예고 중이면 그것 · 쉬는 중이면 다음 칸 */
  const show=G=>{ const s=G.sw, c=s.cur||s.q[0]; if(c){ s.k=c.k; s.lane=c.lane; s.L=c.L; s.cx=c.cx!=null?c.cx:null; } };

  const make=(seed,o,S)=>{ o=Object.assign({id:'c5_danjang'},o||{}); if(o.ember==null) o.ember=S&&S.ember?1:0; o.ember=o.ember?1:0;
    const G={seed:seed>>>0,o,t:0,ev:[],rs:(seed>>>0)||1,ph:'fight',
      p:{x:WN.x0,dk:0,du:0,st:'idle',sT:0,inv:0,face:1,sayT:0},
      pip:o.ember?WN.ember.pips:WN.pips, pip0:o.ember?WN.ember.pips:WN.pips,
      said:0, cuts:0, sends:0, hits:0, idle:0, idled:0, cd:0, w:null, tw:null,
      sw:{ph:'rest',t:0,k:'sweep',lane:0,L:0,cx:null,q:[],cur:null,n:0,hist:[],ph2:[],pv:0,hitP:0,hitW:0},
      cho:null, hT:0, layer:3, prog:0, tugT:0, eT:0, win:0};
    plan(G,1); return G; };

  /* 말이 그 줄에 있는가(줄을 옮기는 도중 가운데쯤이면 어느 줄에도 없다) */
  const onLane=(w,l)=>Math.abs(w.y-laneY(l))<=WN.band;
  const strikeHits=(G,s)=>{ const p=G.p, c=s.cur;
    if(c.k==='lash'){ if(!s.hitP&&p.inv<=0&&Math.abs(p.x-c.cx)<WN.lashW+WN.hw){ s.hitP=1; hurt(G,-1,'lash'); } return; }
    const reach=WN.RX-c.L;
    if(c.k==='sweep'&&!s.hitP&&p.inv<=0&&G.ph==='fight'){ const on=c.lane===0?p.du<1:p.x+WN.hw>=reach; if(on){ s.hitP=1; hurt(G,c.lane,c.k); if(G.ph!=='fight') return; } }
    const w=G.w; if(w&&!s.hitW&&!s.sv&&!onLane(w,c.lane)&&w.x+4>=reach){ s.sv=1; ev(G,'save',{i:w.i,x:w.x,y:w.y,lane:c.lane}); }
    if(w&&!s.hitW&&onLane(w,c.lane)&&w.x+4>=reach&&w.big&&!w.half){ s.hitW=1; w.half=1; w.big=0; ev(G,'halfword',{i:w.i,x:w.x,y:w.y}); }   /* 큰 말은 반만 잘리고 계속 간다 */
    else if(w&&!s.hitW&&onLane(w,c.lane)&&w.x+4>=reach){ s.hitW=1; G.cuts++; ev(G,'cutword',{i:w.i,lane:c.lane,x:w.x,y:w.y,n:G.cuts-1,pat:c.k}); G.w=null; G.cd=WN.resend; } };
  const hurt=(G,lane,k)=>{ const p=G.p; if(G.said>0) G.pip--; G.hits++;   /* 첫 말이 닿기 전(가르치기)은 맞아도 칸이 줄지 않는다 */ p.st='hit'; p.sT=WN.stun; p.inv=WN.inv; ev(G,'hit',{lane,pat:k,x:p.x,left:G.pip,n:G.said});
    if(G.pip<=0){ G.ph='down'; G.w=null; ev(G,'down',{}); } };

  const stepFight=(G,dt,I)=>{ const p=G.p, s=G.sw;
    /* 몸: 맞으면 잠깐 멈칫 · 숙이기(누르고 있는 동안) · 숙이면 걷지 못한다 */
    if(p.inv>0) p.inv-=dt; if(G.cd>0) G.cd-=dt; if(p.sayT>0) p.sayT-=dt;
    if(p.st==='hit'){ p.sT-=dt; if(p.sT<=0) p.st='idle'; p.dk=0; p.du=Math.max(0,p.du-dt/WN.duckT); }
    else { p.dk=I.d||I.grd?1:0; p.du=clamp(p.du+(p.dk?1:-1)*dt/WN.duckT,0,1);
      const mx=(I.r?1:0)-(I.l?1:0); if(mx&&!p.dk&&p.du<=0){ p.x=clamp(p.x+mx*WN.v*dt,WN.xmin,WN.xmax); p.st='walk'; } else if(p.st==='walk') p.st='idle';
      /* 말 모으기: 부르기를 누르고 있으면 말이 커지고(chg) 놓으면 날아간다. 큰 말(chg ≥ big)은 느리지만 한 번 베여도 반만 잘린다.
         누르고 있음 없이 누름만 오면(봇 · 옛 기록) 바로 작은 말 */
      const can=!G.w&&G.cd<=0;
      if(can&&I.talk){ if(!(G.chg>0)){ G.chg=1e-3; ev(G,'charge',{on:1}); } G.chg=Math.min(WN.chg.max,G.chg+dt); G.idle=0; }
      const rel=G.chg>0&&!I.talk, tap=I.talkP&&!I.talk;
      if(can&&(rel||tap)){ const c=rel?G.chg:0, big=c>=WN.chg.big?1:0, i=G.said, k=(em(G)?em(G).sp:1)*(big?WN.chg.slow:1), ln=p.du>.5?1:0; G.chg=0;
        G.w={i,x:p.x+WN.mouth,x0:p.x+WN.mouth,y:laneY(ln),v:WN.sp[i]*k,big,c}; G.sends++; G.idle=0; p.sayT=.5; ev(G,'send',{i,lane:ln,x:G.w.x,big,c}); }
      else if(!can&&G.chg>0&&!I.talk) G.chg=0; }
    /* 말: 몸의 자세를 따라 줄을 옮긴다 */
    const w=G.w; if(w){ w.x+=w.v*dt; const ty=laneY(p.du>.5?1:0); w.y+=clamp(ty-w.y,-WN.wy*dt,WN.wy*dt);
      if(w.x>=WN.H){ G.w=null; const i=w.i; G.said++; G.idle=0; ev(G,'land',{i,lane:w.y>126?1:0});
        if(G.said===2) ev(G,'still',{});
        if(G.said>=5){ G.ph='hush'; G.hT=WN.hush; s.ph='off'; s.pv=0; s.q=[]; s.cur=null; ev(G,'silence',{}); return; }
        /* 균열이 움찔한다: 걸려 있던 수를 거두고 잠깐 쉰 뒤 새 단계의 수로 */
        ev(G,'recoil',{n:G.said}); ev(G,'phase',{n:G.said}); plan(G,0,WN.landBeat); s.pv=0; return; } }
    else { G.idle+=dt; if(G.idle>WN.idle&&G.idled<=G.said){ G.idled=G.said+1; ev(G,'idle',{i:G.said}); }
      /* 첫 말을 끝내 꺼내지 못하면 울란이 스스로 입을 연다(막힘 없음) */
      if(G.said===0&&G.idle>WN.selfSay&&G.cd<=0&&!(G.chg>0)){ const p=G.p, ln=p.du>.5?1:0; G.w={i:0,x:p.x+WN.mouth,x0:p.x+WN.mouth,y:laneY(ln),v:WN.sp[0],big:0,c:0}; G.sends++; G.idle=0; p.sayT=.5; ev(G,'send',{i:0,lane:ln,x:G.w.x,self:1}); } }
    /* 베기 */
    s.t-=dt;
    if(s.ph==='rest'&&s.t<=0&&s.q.length){ const c=s.cur=s.q.shift(); s.ph='tell'; s.t=c.tell; s.hitP=0; s.hitW=0; s.sv=0;
      if(c.k==='lash') c.cx=clamp(p.x,WN.xmin,WN.xmax);
      show(G); s.n0=(s.n0|0)+1; ev(G,'sweepTell',{pat:c.k,lane:c.lane,L:c.L,cx:c.cx,n:s.n0});
      const reach=WN.RX-c.L, danger=c.k==='lash'?Math.abs(p.x-c.cx)<WN.lashW+WN.hw:c.k==='snip'?false:c.lane===0?!p.dk:p.x+WN.hw>=reach;
      if(danger) ev(G,'warn',{lane:c.lane,pat:c.k}); }
    else if(s.ph==='tell'&&s.t<=0){ const c=s.cur; s.ph='strike'; s.t=WN.strike; s.n++; if(c.lane>=0){ s.hist.push(c.lane); if(s.hist.length>4) s.hist.shift(); } ev(G,'sweep',{pat:c.k,lane:c.lane,L:c.L,cx:c.cx,n:s.n}); }
    if(s.ph==='strike'){ strikeHits(G,s); if(G.ph!=='fight') return; if(s.t<=0){ if(s.q.length){ s.ph='rest'; s.t=WN.dblGap; s.cur=null; show(G); } else plan(G,0); } }
    s.pv=s.ph==='tell'||s.ph==='strike'||(s.ph==='rest'&&s.q.length&&s.t<=prevOf(G)-s.q[0].tell)?1:0; };

  const stepTrue=(G,dt)=>{ const s=G.sw, w=G.tw; w.x+=w.v*dt; s.t-=dt;
    if(s.t<=0&&w.x<WN.H-14){ s.t=WN.trueGap; s.n++; const lane=rnd(G)<.5?0:1; s.lane=lane; s.L=WN.Ltop; ev(G,'bend',{lane,x:w.x,n:s.n}); }
    if(w.x>=WN.H){ G.ph='flame'; G.hT=WN.flame; ev(G,'true',{}); } };

  const stepBurn=(G,dt,I)=>{ const p=G.p, need=WN.layerT[3-G.layer]||1;
    G.tugT-=dt; if(G.tugT<=0){ G.tugT=WN.tug; ev(G,'tug',{n:3-G.layer,on:I.atk?1:0}); }
    if(I.atk){ G.prog+=dt; if(G.prog>0) p.x=Math.min(WN.burnX,p.x+WN.burnV*dt); p.st='push';
      if(G.prog>=need){ G.layer--; ev(G,'layer',{n:2-G.layer}); G.prog=-WN.layerRest; if(G.layer<=0){ G.ph='end'; G.eT=WN.endT; p.st='idle'; } } }
    else { p.st='idle'; if(G.prog>0) G.prog=Math.max(0,G.prog-dt*.6); else if(G.prog<0) G.prog=Math.min(0,G.prog+dt); } };

  const step=(G,dt,I)=>{ I=I||{}; G.t+=dt; if(G.win||G.ph==='down'||G.cho) return;
    if(G.ph==='fight'){ stepFight(G,dt,I); return; }
    if(G.ph==='hush'){ G.hT-=dt; if(G.hT<=0){ G.cho='w_true'; ev(G,'cho',{key:'w_true'}); } return; }
    if(G.ph==='true'){ stepTrue(G,dt); return; }
    if(G.ph==='flame'){ G.hT-=dt; if(G.hT<=0){ G.ph='burn'; G.prog=0; G.tugT=WN.tug; ev(G,'flame',{}); } return; }
    if(G.ph==='burn'){ stepBurn(G,dt,I); return; }
    if(G.ph==='end'){ G.eT-=dt; if(G.eT<=0){ G.win=1; ev(G,'win',{}); } } };

  const say=(G,i)=>{ if(G.cho!=='w_true'||(i|0)!==0) return false; G.cho=null; G.ph='true'; G.p.du=0; G.p.dk=0; G.tw={x:G.p.x+WN.mouth,x0:G.p.x+WN.mouth,v:WN.vTrue}; G.sw.ph='true'; G.sw.t=WN.trueGap*.6; G.sw.pv=0; ev(G,'sayTrue',{}); return true; };
  const done=G=>G.win?'win':G.ph==='down'?'down':null;
  const result=G=>({tro:G.cuts===0?['t_answer']:[],flag:{won_boss:1},t:G.t,cuts:G.cuts,hits:G.hits});
  const hash=G=>J.fnv(JSON.stringify([G.ph,G.said,G.cuts,G.hits,G.pip,G.layer,Math.round(G.p.x*100),Math.round(G.t*1000),G.sw.n,G.rs,G.w?Math.round(G.w.x*100):-1,G.w?Math.round(G.w.y*100):-1,G.win]));

  /* 사람처럼 하는 봇: 다음 수가 보이면 잠깐(반응 시간) 뒤에 알아챈다. 열에 하나쯤은 미리 보기를 놓치고 예고를 보고서야 움직인다.
     윗줄 베기 = 숙인다 · 아랫줄 베기 = 그 길이 밖으로 물러선다 · 끊기 = 말이 다른 줄로 가도록 자세를 바꾼다 · 내리꽂기 = 옆으로 비켜 선다. 실 태우기는 공격을 누르고 있는다 */
  const bot=(bseed,o)=>{ let z=(bseed>>>0)||7; const r=()=>{ z=(z+0x6D2B79F5)>>>0; let t=z; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
    const sl=o&&o.sloppy?1:0, pm=sl?.3:.12, rt=sl?[.34,.36]:[.24,.26], sendLag=sl?[.2,.6]:[.1,.4];
    let seen=-1, at=-1, miss=0, home=82+r()*16, lashGo=0, sendAt=-1;
    return {pick:()=>0, inp:G=>{ const p=G.p, s=G.sw, I={};
      if(G.ph==='burn') return {atk:1};
      if(G.ph!=='fight'||p.st==='hit') return I;
      const c=s.cur||(s.ph==='rest'?s.q[0]:null), key=c?c.id:'';
      if(c&&key!==seen&&s.pv){ seen=key; at=-1; miss=s.cur?0:(r()<pm); }
      const vis=s.pv&&c&&(!miss||s.ph!=='rest'); if(vis&&at<0) at=G.t+rt[0]+r()*rt[1];
      const know=vis&&at>=0&&G.t>=at;
      let duck=0, mv=0;
      if(know){
        if(c.k==='sweep'){ if(c.lane===0) duck=1; else { const safe=WN.RX-c.L-WN.hw-3; if(p.x>safe) mv=-1; } }
        else if(c.k==='snip'){ if(G.w) duck=c.lane===0?1:0; }
        else if(c.k==='lash'&&c.cx!=null){ const d=p.x-c.cx; if(Math.abs(d)<WN.lashW+WN.hw+2){ if(!lashGo) lashGo=(c.cx+WN.lashW+WN.hw+3<=WN.xmax)?1:-1; mv=lashGo; } }
        if(c.k!=='lash') lashGo=0; }
      else { lashGo=0; if(p.x<home-2) mv=1; else if(p.x>home+8) mv=-1; }
      /* 다음이 아랫줄 베기이고 끝이 닿을 자리라면 미리 숙이지 않는다(숙이면 걷지 못한다) */
      if(duck) I.d=1; else if(mv>0) I.r=1; else if(mv<0) I.l=1;
      /* 말 보내기: 칸이 비면 잠깐 뒤에 */
      if(!G.w&&G.cd<=0){ if(sendAt<0) sendAt=G.t+sendLag[0]+r()*sendLag[1]; if(G.t>=sendAt){ I.talkP=1; sendAt=-1; } }
      return I; }}; };

  J.MODE=J.MODE||{};
  J.MODE.word={v:2, make, step, say, done, result, hash, bot};
})(JY);
if(typeof module!=='undefined') module.exports=JY;
