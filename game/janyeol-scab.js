/* 잔열 · 검집의 셈(JY.MODE.scab): 2장 폐광 입구에서 비망교 보초 다섯을 검을 뽑지 않고 검집으로 제압한다(3장에서 같은 흘리기로 옛 검이 잘리는 순간은 field c3_escape가 맡는다).
   화면은 ui/screens/janyeol-scab.js. 숫자는 JY.N.scab 한 곳(DESIGN c2-입구.md 4절 · c3-갱도.md 5절 ①). node로도 읽힌다.
   틀: make(seed,o,S) → G · step(G,dt,입력) · done(G) → null|'win'|'down' · result(G) · hash(G) · bot(bseed,o).
   o.id: 'c2_guards'. o.ember 잔불 · o.tele 도움(예고 배 1~1.5) · o.nd 쓰러지지 않음 · o.slow 처음 판(가르치기: 화면이 느리게 그린다 · 셈은 그대로).
   난수는 판의 씨앗(G.rs)으로: 보초가 다가오는 빠르기 ±10% · 처음 찌르기까지의 틈에만 쓴다.

   ── 2장 합(차례대로) ── 소설 293–319
     1 첫 놈(창 A): 다가와 「멈춰라!」 → 찌른다. 풀이 = 흘리기(act) → 잡아당기기(보초 반대쪽 방향) → 팔꿈치가 저절로 → 쓰러짐.
     2 둘째(칼 B): 첫 놈이 쓰러지기 시작하면 그 뒤에서 뛰어들며 벤다. 울란이 쓰러지는 첫 놈과 붙어 있으면(N.scab.shield) 칼이 첫 놈 몸에 박힌다 → 공격 = 어깨 너머 찌르기.
        아니면 흘리기 → 휘청 → 공격(찌르기).
     3 셋째 · 넷째(나란한 창 P): 함께 찌른다. 찌르는 순간을 구르기 무적으로 지나 두 창끝 사이에 들어서면 행동 = 끼고 돌기 → 서로 머리를 박고 주저앉는다.
        흘리기로는 한 자루만 흘리고 다른 한 자루에 맞는다.
     4 마지막(칼 E): 뒷걸음질 · 가까이 가면 「너, 너는 대체 뭐야.」 → 말하기 = 돌아보기 → 「호위.」 → 공격 = 턱 올려치기. 돌아보기 전의 공격은 나가지 않는다.
   흘림 없이 친 검집은 보초가 자루로 받아낸다(울란이 밀린다). 같은 보초(A · B)를 흘림 없이 세 번 연달아 치면 휘청 → 공격으로 쓰러뜨린다(느린 길).
   맞으면 칸 하나(셋 · 잔불 둘). 다 잃으면 쓰러진다(전투 처음부터). 공격을 N.scab.u.hold초 넘게 누르고 있으면 손이 손잡이에 갔다가 놓는다(뽑지 않는다).
   사건 G.ev: {k, …}. 화면이 그림 · 소리 · 대본(line key)을 단다. */
var JY=(typeof JY!=='undefined'&&JY)?JY:(typeof module!=='undefined'?require('./janyeol.js'):{});
(J=>{ 'use strict';
  J.N=J.N||{};
  const SN=J.N.scab=J.N.scab||{
    W:400, floor:152, pip:3, pipE:2, tmax:240,
    u:{x0:120, spd:J.N.u.spd, w:8, strike:{t:.30,hit:[.10,.18],reach:30}, parry:{t:.25,perfect:.15,cd:.20}, block:{t:.14,push:10},
       roll:J.N.u.roll,   /* 울란의 구르기는 모든 전투가 같다(game/janyeol.js N.u) */ pull:{win:.40,t:.22}, elbow:{t:.30}, thrust:{t:.32,hit:.08,reach:44}, clamp:{t:.5,win:.45,zone:34},
       upper:{t:.5,hit:.12,reach:52}, hit:{t:.34,inv:.5,back:14}, hold:.6, hilt:{t:.55}, look:{t:.8}, buf:J.N.inp.buf},
    g:{spd:40, gap:[.6,.9], gap2:.75, stag:.6, fall:.55, block:3, keep:18,
       spear:{near:56,tele:.50,flash:.35,act:.10,reach:56,rec:.45},
       sword:{near:34,tele:.40,flash:.28,act:.08,reach:34,rec:.40},
       pair:{near:64,tele:.55,flash:.38,act:.12,reach:60,rec:.50,back:30},
       lunge:190, shield:24, stuck:.5, back:20, lastNear:50, xmax:384,
       /* 3차: 합마다 가락이 붙는다 — 첫 놈은 겨누는 찌르기 한 번 뒤에 진짜 찌르기 · 둘째는 흘리면 곧장 한 번 더(되베기) · 셋째 넷째는 한 자루씩 두 번 찌른 뒤 함께 · 마지막 놈은 겁에 질려 한 번 휘두른다 */
       jab:{n:1, reel:16, gap:.55, tk:.95}, feint:3, combo:{tele:.34, flash:.24}, beats:2, pjab:{tele:.42, flash:.3, reach:60}, panic:.35},
    ember:{tele:.85, perfect:.11, clampWin:.30, beats:1}};
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const rnd=G=>{ let t=(G.rs=(G.rs+0x6D2B79F5)>>>0); t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
  const ev=(G,k,o)=>{ G.ev.push(Object.assign({k},o||{})); };

  /* ── 판 만들기 ── */
  const make=(seed,o,S)=>{ o=Object.assign({},o||{}); if(S&&S.ember) o.ember=1;
    const em=!!o.ember, tk=clamp(+o.tele||1,1,1.5)*(em?SN.ember.tele:1);
    const G={id:'c2_guards',seed:seed>>>0,rs:(seed>>>0)^0x9e3779b9,o,t:0,ev:[],tk,em,ph:1,pip:em?SN.pipE:SN.pip,pip0:em?SN.pipE:SN.pip,
      u:{x:SN.u.x0,face:1,st:'idle',sT:0,age:0,pcd:0,rcd:0,inv:0,hold:0,held:0,buf:[]},
      g:[mkG('A','spear',232),mkG('B','sword',272),mkG('P','pair',318),mkG('E','sword',356)],
      hits:0,hilts:0,shoulder:0,parries:0,blocks:0,pulls:0,clamps:0,rolls:0,looked:0,said:{},win:0,down:0,endT:0,lookOk:0,upOk:0,clampT:0,teach:{}};
    for(const g of G.g) g.spd=SN.g.spd*(.9+rnd(G)*.2);
    G.g[0].st='walk'; G.g[0].wait=SN.g.gap[0]+(SN.g.gap[1]-SN.g.gap[0])*rnd(G);
    return G; };
  const mkG=(id,kind,x)=>({id,kind,x,x0:x,face:-1,st:'idle',sT:0,T:0,hits:0,wait:0,flash:0,dodge:0,said:0,spd:SN.g.spd,tn:0,jab:0,c2:0,beat:0});
  const KD=g=>SN.g[g.kind];
  const beats=G=>G.em?SN.ember.beats:SN.g.beats;   /* 셋째 넷째가 한 자루씩 찌르는 박자 수(잔불은 하나) */
  const upright=g=>!['fall','down','bonk','sit','up'].includes(g.st);
  const gOf=(G,id)=>G.g.find(g=>g.id===id);

  /* 울란이 움직일 수 있는가 · 쌓아 둔 입력 */
  const free=u=>u.st==='idle'||u.st==='walk';
  const push=(u,k)=>{ u.buf.push({k,n:SN.u.buf}); };
  const take=(u,k)=>{ const i=u.buf.findIndex(b=>b.k===k); if(i<0) return false; u.buf.splice(i,1); return true; };

  /* 지금 상대(울란이 보는 쪽): 서 있는 보초 가운데 가장 앞 */
  const foe=G=>{ const ph=G.ph; const id=ph===1?'A':ph===2?'B':ph===3?'P':'E'; return gOf(G,id); };

  /* 울란이 맞는 순간 */
  const hurt=(G,g)=>{ const u=G.u; if(u.inv>0||u.st==='hit'||u.st==='down') return;
    G.hits++; G.pip=Math.max(G.o.nd?1:0,G.pip-1); u.st='hit'; u.sT=SN.u.hit.t; u.inv=SN.u.hit.inv; const d=g.x>u.x?-1:1; u.x=clamp(u.x+d*SN.u.hit.back,14,SN.W-14); u.buf=[];
    ev(G,'hit',{x:u.x,n:G.hits,pip:G.pip,by:g.id});
    if(G.pip<=0){ u.st='down'; u.sT=9; G.endT=1.1; ev(G,'down',{x:u.x}); } };
  /* 보초의 공격이 닿는 걸음 */
  const land=(G,g)=>{ const u=G.u,K=KD(g),d=(g.x-u.x)*(g.face<0?1:-1);
    if(g.kind==='pair'&&g.beat<beats(G)){ /* 한 자루씩 찌르는 박자: 흘리면(막아도) 넘긴다 · 구르기로 지나도 된다 */ g.beat++;
      if(d<=0||d>SN.g.pjab.reach+SN.u.w){ ev(G,'whiff',{g:g.id,x:g.x}); return; }
      if(u.st==='roll'&&rollInv(u)){ ev(G,'dodge',{g:g.id,x:u.x}); return; }
      if(u.st==='parry'){ const pf=G.em?SN.ember.perfect:SN.u.parry.perfect; if(u.age<=pf+1e-9){ G.parries++; ev(G,'parry',{g:g.id,x:(u.x+g.x)/2,kind:'spear',beat:g.beat}); u.sT=Math.max(u.sT,.16); } else { G.blocks++; ev(G,'block',{g:g.id,x:(u.x+g.x)/2}); u.st='block'; u.sT=SN.u.block.t; } return; }
      hurt(G,g); return; }
    if(g.kind==='pair'){ /* 두 자루가 [끝 · 손] 사이를 한꺼번에 쓴다 */ g.tog=1;
      const inZone=d>2&&d<=K.reach+SN.u.w;
      if(!inZone){ ev(G,'whiff',{g:g.id,x:g.x}); return; }
      if(u.st==='roll'&&rollInv(u)){ g.dodge=1; G.rolls++; ev(G,'dodge',{g:g.id,x:u.x}); return; }
      if(u.st==='parry'){ G.blocks++; ev(G,'parry1',{g:g.id,x:u.x+u.face*14}); }
      hurt(G,g); return; }
    if(d<=0||d>K.reach+SN.u.w){ ev(G,'whiff',{g:g.id,x:g.x}); return; }
    /* 2: 쓰러지는 첫 놈의 몸으로 받기 */
    if(g.id==='B'){ const A=gOf(G,'A'); if(A.st==='fall'&&(A.x-u.x)*(g.x-u.x)>0&&Math.abs(A.x-u.x)<SN.g.shield&&Math.abs(A.x-u.x)<Math.abs(g.x-u.x)){
        g.st='stuck'; g.sT=SN.g.stuck*G.tk; G.shieldT=g.sT; ev(G,'bodyshield',{x:A.x,g:'B'}); return; } }
    if(u.st==='roll'&&rollInv(u)){ ev(G,'dodge',{g:g.id,x:u.x}); return; }
    if(u.st==='parry'){ const pf=G.em?SN.ember.perfect:SN.u.parry.perfect;
      if(u.age<=pf+1e-9){ G.parries++; ev(G,'parry',{g:g.id,x:(u.x+g.x)/2,kind:g.kind});
        if(g.kind==='spear'&&g.jab<SN.g.jab.n){ /* 겨누는 찌르기: 흘려 내면 물러섰다가 더 빨리 다시 찌른다 */ g.jab++; g.st='retreat'; g.sT=.3; g.x=Math.min(SN.g.xmax,g.x+(g.x>u.x?1:-1)*SN.g.jab.reel*.5); ev(G,'deflect',{g:g.id,x:g.x}); }
        else if(g.kind==='spear'){ g.st='caught'; g.sT=SN.u.pull.win*G.tk; ev(G,'caught',{g:g.id}); }
        else if(g.id==='E'){ g.st='back'; g.sT=0; G.lookOk=1; }
        else if(g.id==='B'&&!g.c2){ /* 되베기: 흘리면 곧장 한 번 더 · 둘째도 흘리면 휘청 */ g.c2=1; g.st='tele'; g.T=SN.g.combo.tele*G.tk; g.sT=g.T; g.fl=0; g.flash=0; g.tn++; ev(G,'combo',{g:g.id,x:g.x,T:g.T}); }
        else { g.c2=0; g.st='stagger'; g.sT=SN.g.stag*G.tk; }
        u.st='parry'; u.sT=Math.max(u.sT,.16); return; }
      G.blocks++; ev(G,'block',{g:g.id,x:(u.x+g.x)/2}); u.st='block'; u.sT=SN.u.block.t; u.x=clamp(u.x-(g.x>u.x?1:-1)*SN.u.block.push,14,SN.W-14);
      if(g.kind==='spear'&&g.jab<SN.g.jab.n){ g.jab++; g.st='retreat'; g.sT=.3; ev(G,'deflect',{g:g.id,x:g.x}); return; }
      if(g.id==='E'){ G.lookOk=1; g.st='back'; } return; }
    hurt(G,g); if(g.id==='E'){ G.lookOk=1; g.st='back'; } };
  const rollInv=u=>J.ulan.rollInv(u,SN.u.roll);

  /* 보초 한 걸음 */
  const gStep=(G,g,dt)=>{ const u=G.u,K=KD(g); g.face=g.x>u.x?-1:1; if(g.flash>0) g.flash-=dt;
    const dist=Math.abs(g.x-u.x), toward=g.x>u.x?-1:1;
    if(g.sT>0) g.sT-=dt;
    switch(g.st){
      case 'idle': return;
      case 'walk': { if(g.id==='A'&&!G.said.halt&&dist<70){ G.said.halt=1; ev(G,'line',{key:'c2_halt'}); }
        if(dist>K.near+1) g.x+=toward*g.spd*dt; else if(dist<K.near-SN.g.keep&&!(g.kind==='sword')) g.x-=toward*g.spd*.8*dt; else { g.st='wait'; g.sT=g.wait||SN.g.gap2; g.wait=0; } return; }
      case 'wait': { if(dist>K.near+4){ g.st='walk'; return; } if(dist<K.near-SN.g.keep&&g.kind!=='sword'){ g.x-=toward*g.spd*dt; g.x=Math.min(g.x,SN.g.xmax); }
        if(g.sT<=0){ const pj=g.kind==='pair'&&g.beat<beats(G), jk=g.id==='A'&&g.jab>=SN.g.jab.n?SN.g.jab.tk:1; g.st='tele'; g.T=(pj?SN.g.pjab.tele:K.tele)*jk*G.tk; g.sT=g.T; g.flash=0; g.fl=0; g.tn++; ev(G,'tele',{g:g.id,kind:g.kind,x:g.x,T:g.T,beat:pj?g.beat+1:0,jab:g.id==='A'&&g.jab<SN.g.jab.n?1:0}); } return; }
      case 'tele': { if(g.id==='B'&&G.ph===2){ const want=u.x+(g.x>u.x?1:-1)*K.near; const dx=want-g.x; g.x+=Math.sign(dx)*Math.min(Math.abs(dx),SN.g.lunge*dt); }
        if(!g.fl&&g.sT<=g.T-(g.c2?SN.g.combo.flash:g.kind==='pair'&&g.beat<beats(G)?SN.g.pjab.flash:K.flash)*G.tk){ g.fl=1; g.flash=.18; ev(G,'flash',{g:g.id,kind:g.kind,x:g.x,left:g.sT}); }
        if(g.sT<=0){ /* 첫 보초의 처음 두 수는, 아직 아무것도 누르지 않았다면 찌르는 시늉만 한다(예고를 보여 준 뒤에 진짜로 · 손을 놓아도 8초 만에 눕지 않게) */
          if(g.id==='A'&&!G.acted&&(G.feints|0)<SN.g.feint){ G.feints=(G.feints|0)+1; g.st='rec'; g.sT=K.rec+1.2; ev(G,'feint',{g:g.id,x:g.x,n:G.feints}); return; }
          g.st='act'; g.sT=K.act; ev(G,'strike',{g:g.id,kind:g.kind,x:g.x}); land(G,g); } return; }
      case 'act': if(g.sT<=0){ if(g.id==='E'){ g.st='back'; G.lookOk=1; return; } g.c2=0; g.st='rec'; g.sT=K.rec; } return;
      case 'rec': if(g.sT<=0){ if(g.kind==='pair'&&g.dodge&&G.clampT<=0&&u.st!=='clamp'){ g.dodge=0; g.tog=0; g.beat=beats(G)-1; g.st='retreat'; g.sT=.4; return; } if(g.tog){ g.tog=0; g.beat=beats(G)-1; } g.dodge=0; g.st='wait'; g.sT=SN.g.gap2+(G.acted?0:1.5); } return;   /* 아직 손을 대지 않은 사람에게는 한 박자 더 기다린다 */
      case 'retreat': g.x=Math.min(SN.g.xmax,g.x-toward*(K.back||30)/.4*dt); if(g.sT<=0){ g.st='wait'; g.sT=g.kind==='spear'?SN.g.jab.gap:SN.g.gap2*.8; } return;
      case 'caught': if(g.sT<=0){ g.st='rec'; g.sT=K.rec; ev(G,'free',{g:g.id}); } return;
      case 'pulled': { const want=u.x+(g.x>u.x?1:-1)*14; g.x+=(want-g.x)*Math.min(1,dt*14); return; }
      case 'stagger': if(g.sT<=0){ g.st='rec'; g.sT=.3; g.hits=0; } return;
      case 'stuck': if(g.sT<=0){ g.st='retreat'; g.sT=.4; ev(G,'yank',{g:g.id}); } return;
      case 'block': if(g.sT<=0){ g.st='wait'; g.sT=Math.max(.3,SN.g.gap2*.6); } return;
      case 'fall': if(g.sT<=0){ g.st='down'; } return;
      case 'clamped': return;
      case 'bonk': if(g.sT<=0){ g.st='sit'; } return;
      case 'back': { if(G.ph!==4) return; if(!G.upOk&&!G.looking) g.x=Math.min(SN.g.xmax,g.x+SN.g.back*dt*(dist<120?1:.3));
        if(dist<SN.g.lastNear+6&&!G.said.last){ G.said.last=1; ev(G,'line',{key:'c2_last'}); if(!g.slashed){ g.slashed=1; g.st='wait'; g.sT=SN.g.panic; ev(G,'panic',{g:g.id,x:g.x}); } else G.lookOk=1; } return; }
    } };

  /* 보초를 쓰러뜨린다(다음 합으로) */
  const fell=(G,g,how)=>{ g.st='fall'; g.sT=SN.g.fall; g.flash=0; ev(G,'ko',{g:g.id,x:g.x,how}); };
  const nextPh=G=>{ G.ph++; ev(G,'phase',{n:G.ph});
    if(G.ph===2){ const B=gOf(G,'B'); B.st='tele'; B.T=SN.g.sword.tele*G.tk; B.sT=B.T; B.fl=0; ev(G,'tele',{g:'B',kind:'sword',x:B.x,T:B.T}); }
    if(G.ph===3){ const P=gOf(G,'P'); P.st='walk'; P.wait=.5; }
    if(G.ph===4){ const E=gOf(G,'E'); E.st='back'; } };

  /* 울란의 검집이 닿는 걸음 */
  const strikeLand=(G)=>{ const u=G.u; let best=null,bd=1e9;
    for(const g of G.g){ if(!upright(g)||g.st==='idle'&&g.id!==foe(G).id) continue; const d=(g.x-u.x)*u.face; if(d>0&&d<=SN.u.strike.reach+SN.u.w&&d<bd){ best=g; bd=d; } }
    if(!best){ ev(G,'swish',{x:u.x+u.face*20}); return; }
    const g=best;
    if(g.st==='stagger'||g.st==='stuck'){ return; }   /* 마무리는 thrust가 맡는다 */
    if(g.st==='caught'){ g.st='rec'; g.sT=.35; }
    /* 자루로 받아낸다 */
    ev(G,'shaft',{g:g.id,x:(u.x+g.x)/2}); u.st='block'; u.sT=.12; u.x=clamp(u.x-u.face*6,14,SN.W-14);
    if(g.kind!=='pair'&&g.id!=='E'){ g.hits++; if(g.hits>=SN.g.block){ g.hits=0; g.st='stagger'; g.sT=SN.g.stag*G.tk; ev(G,'stagger',{g:g.id,x:g.x}); return; } }
    if(['wait','walk','rec','retreat'].includes(g.st)){ g.st='block'; g.sT=.25; } };

  /* ── 한 걸음 ── */
  const step=(G,dt,I)=>{ G.t+=dt; const u=G.u; if(I&&(I.actP||I.rollP||I.atkP||I.grdP||I.talkP||I.l||I.r)) G.acted=1;
    for(const b of u.buf) b.n--; u.buf=u.buf.filter(b=>b.n>0);
    if(I.atkP) push(u,'atk'); if(I.rollP) push(u,'roll'); if(I.actP||I.grdP) push(u,'act'); if(I.talkP) push(u,'talk');
    if(G.endT>0){ G.endT-=dt; for(const g of G.g) if(g.sT>0) g.sT-=dt; if(G.endT<=0){ if(u.st==='down') G.down=1; else G.win=1; } return; }
    if(G.t>SN.tmax&&!G.win){ G.down=1; return; }
    u.pcd=Math.max(0,u.pcd-dt); u.rcd=Math.max(0,u.rcd-dt); u.inv=Math.max(0,u.inv-dt); if(G.clampT>0) G.clampT-=dt;
    /* 손잡이: 공격을 오래 누르고 있으면 */
    u.held=I.atk?u.held+dt:0;
    const F=foe(G);
    if(u.sT>0) u.sT-=dt; u.age+=dt;
    /* 상태 끝 */
    if(u.sT<=0&&!free(u)&&u.st!=='down'){ const was=u.st; u.st='idle';
      if(was==='pull'){ const g=G.g.find(x=>x.st==='pulled'); if(g){ u.st='elbow'; u.sT=SN.u.elbow.t; G.pulls++; ev(G,'elbow',{x:g.x,g:g.id}); fell(G,g,'elbow'); if(g.id==='A') nextPh(G); } }
      else if(was==='roll'){ u.rcd=SN.u.roll.cd; const P=gOf(G,'P'); if(G.ph===3&&P.dodge&&['act','rec'].includes(P.st)&&Math.abs(P.x-u.x)<=SN.u.clamp.zone){ G.clampT=(G.em?SN.ember.clampWin:SN.u.clamp.win)*G.tk; ev(G,'clampok',{x:u.x}); } }
      else if(was==='clamp'){ const P=gOf(G,'P'); P.st='bonk'; P.sT=.7; G.clamps++; ev(G,'bonk',{x:P.x}); u.st='idle'; setTimeout0(G,'ph4',.9); }
      else if(was==='look'){ G.looking=0; G.looked=1; G.upOk=1; u.face=1; ev(G,'line',{key:'c2_hoe'}); }
      else if(was==='upper'){ u.st='idle'; } }
    /* 정해 둔 때 */
    if(G.at&&G.at.t<=G.t){ const k=G.at.k; G.at=null; if(k==='ph4') nextPh(G); if(k==='ph3') nextPh(G); }
    /* 맞는 때가 지난 걸음의 셈(공격 · 찌르기 · 올려치기) */
    if(u.st==='strike'){ const e=SN.u.strike.t-u.sT; if(!u.landed&&e>=SN.u.strike.hit[0]){ u.landed=1; strikeLand(G); } }
    if(u.st==='thrust'){ const e=SN.u.thrust.t-u.sT; if(!u.landed&&e>=SN.u.thrust.hit){ u.landed=1; const g=u.tg&&gOf(G,u.tg); if(g&&(g.st==='stagger'||g.st==='stuck')){ fell(G,g,'thrust'); if(g.st==='fall'&&g.id==='B'){ if(u.viaShield) G.shoulder=1; G.at={t:G.t+.9,k:'ph3'}; } else if(g.id==='A'){ nextPh(G); } } } }
    if(u.st==='upper'){ const e=SN.u.upper.t-u.sT; if(!u.landed&&e>=SN.u.upper.hit){ u.landed=1; const E=gOf(G,'E'); fell(G,E,'upper'); G.endT=1.2; ev(G,'win',{x:E.x}); } }
    if(u.st==='roll'){ const P=gOf(G,'P'); let nx=u.x+u.rd*SN.u.roll.d/SN.u.roll.t*dt; u.x=nx; }
    /* 당기기: 흘린 창을 보초 반대쪽으로 */
    { const g=G.g.find(x=>x.st==='caught'); if(g&&(u.st==='parry'||free(u))){ const away=g.x>u.x?I.l:I.r; if(away){ u.st='pull'; u.sT=SN.u.pull.t; u.face=g.x>u.x?1:-1; g.st='pulled'; ev(G,'pull',{x:g.x,g:g.id}); } } }
    /* 새 동작 */
    const canAct=free(u)||(u.st==='strike'&&SN.u.strike.t-u.sT>SN.u.strike.hit[1])||(u.st==='parry'&&u.age>SN.u.parry.t);
    if(canAct&&u.st!=='down'){
      if(u.buf.some(b=>b.k==='roll')&&u.rcd<=0){ take(u,'roll'); const d=I.l?-1:I.r?1:u.face; u.st='roll'; u.sT=SN.u.roll.t; u.rd=d; u.buf=u.buf.filter(b=>b.k!=='act'); ev(G,'roll',{x:u.x,d}); }
      else if(u.buf.some(b=>b.k==='act')){ take(u,'act');
        if(G.clampT>0&&G.ph===3){ const P=gOf(G,'P'); G.clampT=0; u.st='clamp'; u.sT=SN.u.clamp.t; P.st='clamped'; P.sT=9; u.face=P.x>u.x?1:-1; ev(G,'clamp',{x:u.x}); }
        else if(u.pcd<=0||u.st==='parry'){ u.st='parry'; u.sT=SN.u.parry.t; u.age=0; u.pcd=SN.u.parry.t+SN.u.parry.cd; ev(G,'stance',{x:u.x}); } }
      else if(u.buf.some(b=>b.k==='talk')){ take(u,'talk'); if(G.ph===4&&G.lookOk&&!G.looked&&!G.looking){ G.looking=1; u.st='look'; u.sT=SN.u.look.t; u.face=-1; ev(G,'look',{x:u.x}); } }
      else if(u.buf.some(b=>b.k==='atk')){ take(u,'atk');
        const tg=G.g.find(g=>(g.st==='stagger'||g.st==='stuck')&&Math.abs(g.x-u.x)<=SN.u.thrust.reach+SN.u.w);
        if(tg){ u.st='thrust'; u.sT=SN.u.thrust.t; u.landed=0; u.tg=tg.id; u.viaShield=tg.st==='stuck'; u.face=tg.x>u.x?1:-1; ev(G,'thrust0',{x:u.x}); }
        else if(G.ph===4){ const E=gOf(G,'E'); if(G.upOk&&Math.abs(E.x-u.x)<=SN.u.upper.reach){ u.st='upper'; u.sT=SN.u.upper.t; u.landed=0; u.face=E.x>u.x?1:-1; ev(G,'upper0',{x:u.x}); }
          else if(!G.upOk){ ev(G,'nolook',{x:u.x}); } else { u.st='strike'; u.sT=SN.u.strike.t; u.landed=1; ev(G,'swing',{x:u.x}); } }
        else { u.st='strike'; u.sT=SN.u.strike.t; u.landed=0; ev(G,'swing',{x:u.x}); } } }
    /* 손잡이(뽑지 않는다): 공격을 누르고 있는 채로 손이 비면 */
    if(u.held>=SN.u.hold&&free(u)&&!u.hiltDone){ u.hiltDone=1; u.st='hilt'; u.sT=SN.u.hilt.t; G.hilts++; ev(G,'hilt',{x:u.x,n:G.hilts}); }
    if(!I.atk) u.hiltDone=0;
    /* 걷기 */
    if(free(u)){ const mx=(I.r?1:0)-(I.l?1:0); if(mx){ u.x+=mx*SN.u.spd*dt; u.st='walk'; } else u.st='idle'; }
    /* 얼굴: 지금 상대 쪽(돌아보는 동안은 뒤) */
    if(u.st!=='look'&&u.st!=='roll'&&F&&upright(F)) u.face=F.x>=u.x?1:-1;
    /* 몸이 겹치지 않게: 서 있는 보초 앞에서 멈춘다 */
    for(const g of G.g){ if(!upright(g)||g.st==='idle'&&g.id!==F.id||g.st==='pulled') continue; const gap=g.kind==='pair'?10:12; if(g.x>u.x-1&&u.x>g.x-gap) u.x=g.x-gap; }
    u.x=clamp(u.x,14,SN.W-14);
    /* 보초들 */
    for(const g of G.g) gStep(G,g,dt);
    /* 첫 합 앞에서는 B · P · E가 A를 따라 조금 다가선다(구경꾼) */
    if(G.ph===1){ const A=gOf(G,'A'); const B=gOf(G,'B'); const want=A.x+36; if(B.x>want) B.x=Math.max(want,B.x-SN.g.spd*.6*dt); }
  };
  const setTimeout0=(G,k,s)=>{ G.at={t:G.t+s,k}; };

  const done=G=>G.win?'win':G.down?'down':null;
  const result=G=>{
    const tro=[]; if(G.win){ if(!G.hits) tro.push('t_hoe'); if(!G.hilts) tro.push('t_nodraw'); if(G.shoulder) tro.push('t_shoulder'); }
    return {tro,flag:{scab_hits:G.hits,scab_hilt:G.hilts?1:0,scab_shoulder:G.shoulder}}; };
  const hash=G=>J.fnv?J.fnv(JSON.stringify(G,(k,v)=>k==='ev'||k==='rec'||k==='o'?undefined:typeof v==='number'?Math.round(v*1000)/1000:v)):'';

  /* ── 봇 ── 예고를 보고 정해진 풀이를 누른다. o.human: 반응이 늦고 흘리기 타이밍이 흔들린다(사람 같은 봇) */
  const mrand=seed=>{ let s=seed>>>0||1; return ()=>{ let t=(s=(s+0x6D2B79F5)>>>0); t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; };
  const bot=(bseed,o)=>{ o=o||{}; const r=mrand(bseed||7), hu=!!o.human; let plan=null,last=-1;
    const jit=()=>hu?(r()-.5)*(o.jit||.13):0;
    return {inp(G){ const I={};
      const u=G.u, F=foe(G); if(!F) return I; const K=KD(F), d=F.x-u.x, ad=Math.abs(d), toward=d>0?'r':'l', away=d>0?'l':'r';
      if(u.st==='down') return I;
      /* 예고마다 한 번 계획: 닿는 걸음 앞 몇 초에 누를까 */
      const both=F.kind==='pair'&&F.beat>=beats(G);
      if(F.st==='tele'&&(plan==null||plan.tn!==F.tn)){ plan={g:F.id,tn:F.tn,at:G.t+F.sT-(both?.12:.07)+jit()+(hu&&r()<.08?.2:0)}; }
      if(F.st!=='tele'&&F.st!=='act') plan=null;
      if(G.ph===1){ if(F.st==='caught'){ I[away]=1; return I; }
        if(plan&&G.t>=plan.at&&!plan.done){ plan.done=1; I.actP=1; return I; }
        if(F.st==='walk'&&ad>K.near+20) I[toward]=1; return I; }
      if(G.ph===2){ if(F.st==='stuck'||F.st==='stagger'){ if(G.t-last>.15){ last=G.t; I.atkP=1; } return I; }
        if(plan&&G.t>=plan.at&&!plan.done){ plan.done=1; I.actP=1; return I; }
        if((F.st==='wait'||F.st==='walk')&&ad>K.near+4) I[toward]=1; return I; }
      if(G.ph===3){ if(F.st==='bonk'||F.st==='clamped'||F.st==='sit') return I;
        if(G.clampT>0){ I.actP=1; return I; }
        if(F.st==='tele'&&!both){ if(plan&&G.t>=plan.at&&!plan.done){ plan.done=1; I.actP=1; } return I; }
        if(F.st==='tele'){ /* 구르기 무적 한가운데에 닿는 걸음이 오도록 */ const want=F.sT-.17+jit(); if(want<=0&&!plan.done&&ad>36&&ad<100){ plan.done=1; I.rollP=1; I[toward]=1; } return I; }
        if(F.st==='wait'||F.st==='walk'){ if(ad>K.near+14) I[toward]=1; else if(ad<K.near-10) I[away]=1; } return I; }
      if(G.ph===4){ if(G.upOk){ if(ad>SN.u.upper.reach-6) I[toward]=1; else if(G.t-last>.2){ last=G.t; I.atkP=1; } return I; }
        if(G.lookOk&&!G.looked){ if(u.st!=='look'&&G.t-last>.2){ last=G.t; I.talkP=1; } return I; }
        if(F.st==='tele'){ if(plan&&G.t>=plan.at&&!plan.done){ plan.done=1; I.actP=1; } return I; }
        if(ad>SN.g.lastNear-4) I[toward]=1; return I; }
      return I; }}; };

  J.MODE=J.MODE||{};
  J.MODE.scab={v:1, make, step, done, result, hash, bot, N:SN};
})(JY);
if(typeof module!=='undefined') module.exports=JY;
