/* 잔열 · 6장 기억을 태우는 마지막 전투(JY.MODE.final). 셈만 한다(화면은 ui/screens/janyeol-final.js · 대본은 game/janyeol-d6.js · DESIGN c6-절망.md 5절).
   규칙은 소설 문장 하나다: 「좋았던 날들은 빠르게 타고, 삼켜 온 날들은 오래도록 타 버렸다.」
   v.0.0.46 길항: 손에 남는 동작은 둘이다 — 공격을 누르고 있으면 민다(타는 기억을 불로 밀어 넣는다) · 받아내기(짧게 = 받아치기 · 길게 = 버티기)로 균열의 자르기를 받는다.
   단계 G.ph (대본은 사건 {k:'play',key}로 화면에 넘긴다. 셈은 그동안 멈추지 않아도 되게 다음 단계로 바로 옮긴다)
     A   기어서 막아서기: l을 박자에 맞춰 누를 때마다 바닥을 민다(F.A.push · 다음 밀기까지 F.A.cd). 균열이 왼쪽으로 다가온다. 실패 없음
     A2  밀어 넣기: 공격을 누르고 있는 동안만 fin_chest가 한 줄씩 흐른다(줄 길이로 잰다). 다 흐른 뒤 F.chest.tail초 더 → 화아악
     B   길항(체크포인트 · 3단계):
         불(타는 기억 한 장)이 있고 공격을 누르고 있으면 걸음이 오른다(좋았던 날 = 빠르고 세게 · 삼켜 온 날 = 오래 · 약하게 · 선명한 기억은 F.vivid배).
         불이 꺼지면 고르기 G.pick: 셋(← 좋았던 날 · ↑ 선명한 기억 · → 삼켜 온 날) 가운데 하나. 화면은 느려진다. F.pick.T초 안에 안 고르면 기본(선명 > 좋았던 > 삼켜 온).
         균열의 자르기: 예고(tell) 뒤 내리친다. 단계마다 잇단 수(ch)가 늘어난다(1 → 2 → 2~3). 받아내기를 맞춰(F.tear.perfect초 안 · 늦어도 F.tear.late초) 누르면 받아치기
           → 균열이 비틀거린다(F.tear.stag초 동안 미는 힘 두 배) · 누르고 있으면 버티기(불이 조금 깎인다) · 받지 못하면 좋았던 날은 잘리고 삼켜 온 날은 반이 깎인다.
         맞섬 cl(-1 끌려감 ~ +1 밀어붙임)은 미는 힘 대 균열이 당기는 힘으로 오간다. drag 밑이면 끌려가며 걸음을 잃는다.
         마흔 번째 자르기(G.cuts ≥ F.fortyN) 또는 F.fortyAt 걸음 = 「내 평생이다!」: 그 뒤로는 고르지 않고 기억이 줄지어 탄다(누르고 있는 동안만 · F.after) · 균열은 더 자르지 않는다.
         F.throwAt 걸음에서 대검을 던지고 F.look.win초 동안 ←를 누르면 돌아본다(그동안 걸음이 멈춘다). 창이 끝나면 바닥(D).
         마흔 번째 전에 카드가 바닥나고 불도 없으면 B 처음으로(두 번 지면 균열이 느려진다). 그 뒤는 실패 없음
     C · D  바닥이 보인다 → 이벨이 받친다 → 불티 여섯: 하나씩 가슴에 닿는다 · 닿은 뒤 F.ember.wait초 안에 공격 = 그 사람의 몸짓으로 함께 민다(ok) · 기다려도 건너온다(실패 없음) · 다섯째 뒤 「그리고...」는 저절로
     E   세 걸음: r을 F.step.hold초 누르고 있으면 한 걸음 · 손가락 → 손목 → 팔꿈치
     F   「ㅡ용사여.」 · 말하기 = 대답 → 이름(선택 G.cho 'fin_name' · 칸 하나)
     G   마지막 밀기: 공격을 F.push.T초 누르고 있으면(쌓인다) 닫힌다 → 'win'
   기억: make가 S.mem(+ 반드시 얻는 카드)을 손에 든다(G.hand · 기억 표 차례 · 「끝내 하지 못한 말들」은 맨 끝). 태운 것은 result의 burned(장 선택에서 잿빛).
   사건 G.ev: crawl · early · chest · hold · ignite · auto · teach · pick({opts,def}) · picked · burn · push({on}) · brace · rtell(균열 예고 {a,t,n}) · rhit({r:'cut'|'block'|'parry'|'miss',half,i,n}) · stag · phase · haul · drag
     · cutFlame · burnEnd · line · recoil · forty · after(마흔 번째 뒤 한 장이 타고 잘림) · throw · look · fail · bottom · efall · ember(+ok) · and · walk · sever · call · glast · close · play · ck */
var JY=(typeof JY!=='undefined'&&JY)?JY:(typeof module!=='undefined'?require('./janyeol.js'):{});
(J=>{ 'use strict';
  const F={
    A:{x0:150, to:96, push:4, cd:.34, rx0:276, rv:14, gap:40},
    chest:{per:.6, perC:.04, tail:1.0},   /* 14줄 ≈ 23초(전문가: 33초는 길다) */
    unit:13, need:117, all:156,
    /* 불(기억 한 장): dur 타는 초 · push 누르고 있는 동안 미는 힘(초당) */
    good:{dur:4.2, push:2.3}, held:{dur:8.4, push:1.15}, vivid:1.2, forty:1.25, fortyN:40, cuts0:18,
    pick:{T:1.3, gap:.25},
    /* 맞섬(길항) cl: -1 = 균열에 끌려감 · +1 = 울란이 밀어붙임. 미는 힘 대 균열이 당기는 힘으로 오가고, 맞는 순간마다 크게 출렁인다 */
    cl:{k:1.1, damp:.55, pull:[.3,.38,.46], tellPull:.45, flame:.75, burn:.25, cut:-.45, miss:-.3, parry:.42, block:-.06, drag:-.75, haul:[0,-1.1,-.6], haulT:2.8, haulP:1.1, dragV:.7, brace:.35},
    tear:{perfect:.24, late:.08, stag:1.5, loss:4, block:.5, parryU:1.2},
    /* 균열의 단계(걸음 at부터): cd 다음 자르기까지[최소, 최대] · tell 예고 · ch 잇단 수(고르는 표) · gap 잇단 수 사이. E는 잔불 */
    rift:{ph:[{at:0,cd:[1.9,2.5],tell:1.0,ch:[1]},{at:2.2,cd:[1.6,2.2],tell:.85,ch:[1,2]},{at:3.6,cd:[1.3,1.8],tell:.72,ch:[2,2,3]}], gap:.55,
      E:{cd:.9,tell:.85}, help:{cd:1.4,tell:1.25,hit:1.5,loss:.4}, first:1.4, firstTell:1.4},
    rest:{v:.8, vE:1.2, help:.4}, gap:.3, auto:6,
    after:{rate:6.5, dur:.9},
    lines:[[2,'fin_futile'],[4,'fin_scorch'],[6,'fin_bottomless'],[7,'fin_ibel']], fortyAt:5, throwAt:8, look:{win:4},
    fail:{t:2, v:30}, ember:{fall:1.5, win:.42, wait:1.8, gap:.7, and:1.5, end:1.2}, step:{hold:1.0, gap:.8, end:1.0}, push:{T:2.4}};
  J.FIN=F;
  const AUTO=['m_eve','m_wood','m_lots'], SEV=['finger','wrist','elbow'];
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const rnd=G=>{ G.rs=(Math.imul(G.rs,1664525)+1013904223)>>>0; return G.rs/4294967296; };
  const txtLines=k=>((J.TXT&&J.TXT[k])||[]).filter(l=>l&&typeof l.t==='string'&&l.t);
  /* 카드 한 장의 갈래 · 타는 시간 · 미는 힘 */
  const kindOf=(o,id)=>{ const m=J.MEM[id]||{}; return m.flag&&o[m.flag==='debt_free'?'debt':m.flag]&&m.k2?m.k2:(m.kind==='good'?'good':'held'); };
  const cardOf=(o,id)=>{ const m=J.MEM[id]||{}, k=kindOf(o,id), b=F[k], r=k==='good'&&m.push?m.push/12:1;
    const dur=b.dur+(k==='held'&&m.swDur?m.swDur*Math.min(m.swMax||4,o.sw|0):0); return {kind:k,dur,push:b.push*r}; };
  /* 손에 드는 카드: 기억 표 차례 · 반드시 얻는 카드(get cut · own)는 늘 든다 · last는 맨 끝 */
  const handOf=o=>{ const have=new Set(o.mem||[]), ids=Object.keys(J.MEM);
    const a=ids.filter(id=>{ const m=J.MEM[id]; return have.has(id)||m.get==='cut'||m.get==='own'; });
    return a.filter(id=>!J.MEM[id].last).concat(a.filter(id=>J.MEM[id].last)); };
  const autoOf=(o,hand)=>{ const out=[]; for(const id of AUTO) if(hand.includes(id)) out.push(id);
    for(const id of hand){ if(out.length>=3) break; if(!out.includes(id)&&kindOf(o,id)==='good') out.push(id); } return out.slice(0,3); };
  const ev=(G,e)=>{ G.ev.push(e); };
  const play=(G,key,x)=>ev(G,Object.assign({k:'play',key},x||{}));
  /* 고르기 칸 셋: 0 좋았던 날 · 1 선명한 기억 · 2 삼켜 온 날(없으면 null) · 기본은 선명 > 좋았던 > 삼켜 온 */
  const pickOpts=G=>{ const o=G.o, last=id=>J.MEM[id]&&J.MEM[id].last, H=G.hand.filter(id=>!last(id)).concat(G.hand.filter(last));
    const viv=H.find(id=>o.mv.includes(id))||null, g=H.find(id=>id!==viv&&kindOf(o,id)==='good')||null, h=H.find(id=>id!==viv&&kindOf(o,id)==='held')||null;
    const opts=[g,viv,h], def=viv?1:g?0:2; return {opts,def}; };

  /* B의 처음(체크포인트 · 지면 여기로) */
  const toB=G=>{ const o=G.o; G.hand=handOf(o); G.burned=[]; G.auto=autoOf(o,G.hand);
    for(const id of G.auto){ G.hand.splice(G.hand.indexOf(id),1); G.burned.push(id); }
    G.units=G.auto.length*F.auto; G.fl=null; G.gap=.4; G.pick=null; G.pushing=0; G.ra=null; G.rcd=F.rift.first; G.rn=0; G.rph=0; G.stag=0; G.brace=0; G.braceT=0; G.cl=0; G.drag=0; G.haulT=0;
    G.cuts=F.cuts0; G.forty=0; G.said={}; G.thrown=0; G.lookW=0; G.looking=0; G.looked=0; G.endB=0; G.failT=0; G.parry=0; G.parW=0; G.idleT=0; G.teach={};
    G.ph='B'; G.ux=F.A.to; };
  const make=(seed,o,S)=>{ o=Object.assign({},o||{});
    if(S){ if(!o.mem) o.mem=(S.mem||[]).slice(0,60); if(!o.mv) o.mv=(S.mv||[]).slice(0,60); const f=S.f||{}; if(o.debt==null) o.debt=f.debt_free?1:0; if(o.sw==null) o.sw=clamp(f.sw|0,0,4); if(o.ember==null) o.ember=S.ember?1:0; }
    o.mem=Array.isArray(o.mem)?o.mem.filter(x=>typeof x==='string'):[]; o.mv=Array.isArray(o.mv)?o.mv.filter(x=>typeof x==='string'):[];
    const G={seed,o,t:0,ev:[],rs:(seed>>>0)||1,ph:'A',ux:F.A.x0,rx:F.A.rx0,cd:0,pl:0,pr:0,pu:0,crawlN:0,cp:0,ci:-1,held:0,
      hand:handOf(o),burned:[],auto:[],units:0,fl:null,gap:0,pick:null,pushing:0,ra:null,rcd:0,rn:0,rph:0,stag:0,brace:0,braceT:0,cl:0,drag:0,haulT:0,cuts:0,forty:0,said:{},thrown:0,lookW:0,looking:0,looked:0,
      endB:0,failT:0,fails:0,parry:0,parW:0,idleT:0,teach:{},ei:0,eT:0,eF:0,eA:0,eOk:0,andT:0,andD:0,si:0,sH:0,sT:0,cho:null,pushP:0,lastI:-1,win:0,tro:[],kept:[],
      all:0};
    G.all=G.hand.length>=Object.keys(J.MEM).length?1:0; if(G.all) G.tro.push('t_all');
    G.chestL=txtLines('fin_chest').map(l=>F.chest.per+l.t.length*F.chest.perC);
    if(o.atB){ toB(G); G.gap=.8; }
    return G; };

  const unitsStep=G=>Math.floor(G.units/F.unit+1e-6);
  const endFlame=(G,how)=>{ const f=G.fl; if(!f) return; G.fl=null; G.gap=G.forty?.08:F.gap; ev(G,{k:how,id:f.id,kind:f.kind,age:f.age}); };
  const burnId=(G,id,after)=>{ const i=G.hand.indexOf(id); if(i<0) return; G.hand.splice(i,1); G.burned.push(id);
    const c=cardOf(G.o,id), vivid=G.o.mv.includes(id), dur=after?F.after.dur*(c.kind==='good'?1:1.5):c.dur;
    G.fl={id,kind:c.kind,left:dur,dur,push:c.push,age:0,vivid,after:after?1:0};
    clK(G,F.cl.burn*(c.kind==='good'?1.4:1)); ev(G,{k:'burn',id,kind:c.kind,vivid,dur,after:after?1:0}); };
  const help=G=>G.fails>=2&&!G.o.ember;
  const mul=G=>(G.fl&&G.fl.vivid?F.vivid:1)*(G.forty?F.forty:1)*(help(G)?F.rift.help.hit:1)*(G.stag>0?2:1);
  /* 균열의 단계 · 다음 자르기 */
  const rph=G=>{ const s=G.units/F.unit; let i=0; F.rift.ph.forEach((p,j)=>{ if(s>=p.at) i=j; }); return i; };
  const riftNext=G=>{ const o=G.o, P=F.rift.ph[G.rph], hp=help(G);
    const n=G.rn===0?1:P.ch[Math.floor(rnd(G)*P.ch.length)]|0||1;
    const tell=G.rn===0&&!o.ember?F.rift.firstTell:o.ember?F.rift.E.tell:hp?F.rift.help.tell:P.tell;
    const hit=[]; for(let i=0;i<n;i++) hit.push(tell+i*F.rift.gap*(hp?1.3:1));
    G.ra={k:n>1?'chain':'tear',t:0,hit,hi:0,allP:1}; G.rn++; ev(G,{k:'rtell',a:G.ra.k,t:tell,n}); };
  const cdOf=G=>{ const P=F.rift.ph[G.rph], o=G.o; if(o.ember) return F.rift.E.cd; const c=P.cd[0]+rnd(G)*(P.cd[1]-P.cd[0]); return help(G)?c+F.rift.help.cd:c; };
  const riftStep=(G,dt)=>{
    if(G.stag>0){ G.stag-=dt; if(G.stag<=0){ G.stag=0; ev(G,{k:'stag',on:0}); } }
    if(!G.ra){ if(G.endB||G.forty||G.lookW>0||G.stag>0) return; G.rcd-=dt; if(G.rcd<=0) riftNext(G); return; }
    const A=G.ra; A.t+=dt;
    if(A.hi>=A.hit.length) return;
    const T0=A.hit[A.hi]; if(A.t<T0) return;
    let r;
    if(G.parW>0) r='parry';
    else if(G.brace) r='block';
    else if(A.t<T0+F.tear.late) return;   /* 막 늦게 누른 받아내기도 받아치기로 친다 */
    else r=G.fl?'cut':'miss';
    G.cuts++; const f=G.fl; let half=0;
    if(r==='parry'){ G.parry++; G.units+=F.tear.parryU*(G.fl&&G.fl.vivid?F.vivid:1); }
    else { A.allP=0;
      if(r==='block'){ if(f) f.left-=F.tear.block*(f.kind==='held'?.5:1); }
      else { G.units=Math.max(0,G.units-(f?F.tear.loss:F.tear.loss*.5)*(help(G)?F.rift.help.loss:1)); if(f&&f.kind==='held'&&f.left>.6){ f.left*=.5; half=1; } } }
    clK(G,F.cl[r]); ev(G,{k:'rhit',r,n:G.cuts,i:A.hi,last:A.hi>=A.hit.length-1?1:0,half});
    if(r==='cut'&&!half) endFlame(G,'cutFlame'); else if(G.fl&&G.fl.left<=0) endFlame(G,'burnEnd');
    A.hi++;
    if(A.hi>=A.hit.length){ if(A.allP){ G.stag=F.tear.stag+.3*(A.hit.length-1); ev(G,{k:'stag',on:1,n:A.hit.length}); } G.ra=null; G.rcd=cdOf(G); }
    else ev(G,{k:'rtell',a:'next',t:A.hit[A.hi]-A.t,n:1}); };

  const clK=(G,v)=>{ G.cl=clamp(G.cl+(+v||0),-1,1); };
  /* 맞섬: 미는 힘(누르고 있는 불 · 고른 기억의 세기 · 버티기) - 균열이 당기는 힘(단계 · 예고 중) · 끌려가면 걸음을 잃는다 */
  const clStep=(G,dt)=>{ if(G.endB||G.lookW>0){ G.cl+=(0-G.cl)*Math.min(1,dt*2); return; }
    if(G.forty){ G.cl+=((G.pushing?1:.55)-G.cl)*Math.min(1,dt*2); if(G.drag){ G.drag=0; ev(G,{k:'drag',on:0}); } return; }
    const f=G.fl, A=G.ra, P=F.cl;
    let u=G.pushing&&f?P.flame*(f.kind==='good'?1.25:.8)*mul(G):0; if(G.brace) u+=P.brace;
    let r=P.pull[G.rph]*(G.stag>0?.2:1)*(help(G)?.6:1);
    if(A&&A.hi<A.hit.length) r+=P.tellPull*clamp(A.t/A.hit[A.hi],0,1);
    if(G.haulT>0){ r+=P.haulP*clamp(G.haulT/P.haulT,0,1); G.haulT-=dt; }
    G.cl=clamp(G.cl+((u-r)*P.k-G.cl*P.damp)*dt,-1,1);
    const dr=G.drag?(G.cl<P.drag+.2?1:0):(G.cl<=P.drag?1:0);
    if(dr!==G.drag){ G.drag=dr; ev(G,{k:'drag',on:dr}); }
    if(dr) G.units=Math.max(0,G.units-P.dragV*dt); };

  const stepB=(G,dt,I,lP,rP,uP)=>{ const o=G.o, em=o.ember;
    if(!em&&!G.teach.b){ G.teach.b=1; ev(G,{k:'teach',st:'b'}); }
    /* 대검을 던진 뒤: 돌아보기(그동안 걸음은 저절로 오른다 · 돌아보면 멈춘다) */
    if(G.lookW>0){ G.lookW-=dt;
      if(I.l){ if(!G.looking){ G.looking=1; G.looked=1; ev(G,{k:'look',on:1}); if(G.fl) endFlame(G,'cutFlame'); } }
      else { if(G.looking){ G.looking=0; ev(G,{k:'look',on:0}); } G.units=Math.min(F.need,G.units+(F.need-F.throwAt*F.unit)/F.look.win*dt); }
      if(G.lookW<=0){ G.lookW=0; if(G.looking){ G.looking=0; ev(G,{k:'look',on:0}); } G.units=Math.max(G.units,F.need); ev(G,{k:'line',key:G.looked?'fin_back':'fin_noback'}); } }
    /* 받아내기 · 버티기(구르기 · ↓도 같다) */
    const br=!!(I.grd||I.roll||I.d)&&!G.looking&&!G.endB&&!G.pick&&!G.forty; if(br!==!!G.brace){ G.brace=br?1:0; G.braceT=0; if(br) ev(G,{k:'brace'}); } if(G.brace) G.braceT+=dt;
    /* 톡: 누른 순간부터 F.tear.perfect초 동안 받아치기 창이 열린다(떼도 닫히지 않는다) */
    G.parW=Math.max(0,G.parW-dt); if((I.grdP||I.rollP)&&!G.looking&&!G.endB&&!G.pick&&!G.forty) G.parW=F.tear.perfect;
    /* 단계: 오를 때 균열이 한 번 크게 끌어당긴다 */
    if(!G.forty){ const ph=rph(G); if(ph!==G.rph){ G.rph=ph; ev(G,{k:'phase',i:ph}); if(F.cl.haul[ph]){ G.cl=clamp(Math.min(G.cl+F.cl.haul[ph],F.cl.haul[ph]*.85),-1,1); G.haulT=F.cl.haulT; ev(G,{k:'haul',i:ph}); } } }
    /* 고르기 */
    if(G.pick){ const P=G.pick; P.t+=dt; let c=null;
      if(lP) c=0; else if(uP) c=1; else if(rP) c=2; else if((I.atkP||I.actP)&&P.t>.12) c=P.def;
      if(c!=null&&!P.opts[c]) c=null;
      if(c==null&&P.t>=F.pick.T*(help(G)?1.5:1)) c=P.def;
      if(c!=null){ const id=P.opts[c]; G.pick=null; ev(G,{k:'picked',i:c,id,auto:P.t>=F.pick.T?1:0}); burnId(G,id,0); } }
    else if(!G.fl&&!G.endB&&G.hand.length&&!(G.lookW>0)){ G.gap-=dt;
      if(G.gap<=0){ if(G.forty) burnId(G,G.hand[0],1);
        else { const q=pickOpts(G); if(q.opts.some(x=>x)){ G.pick={t:0,opts:q.opts,def:q.def}; ev(G,{k:'pick',opts:q.opts.slice(),def:q.def}); } } } }
    /* 민다: 불이 있고 누르고 있을 때만 */
    const pu=!!(I.atk&&G.fl&&!G.brace&&!G.looking&&!G.endB&&!(G.lookW>0))?1:0; if(pu!==G.pushing){ G.pushing=pu; ev(G,{k:'push',on:pu}); }
    const f=G.fl;
    if(f){ f.age+=dt;
      if(f.after){ if(pu){ G.units+=F.after.rate*dt; f.left-=dt; if(f.left<=0){ ev(G,{k:'after',id:f.id,kind:f.kind}); endFlame(G,'cutFlame'); } } }
      else { if(pu) G.units+=f.push*mul(G)*dt; f.left-=dt; if(f.left<=0) endFlame(G,'burnEnd'); } }
    else if(!G.endB&&!G.forty&&!G.pick){ const v=em?F.rest.vE:help(G)?F.rest.help:F.rest.v; G.units=Math.max(0,G.units-v*dt); }
    /* 불이 있는데 밀지 않는다: 세 번 넘게(마흔 번째 뒤는 바로) 알려 준다 */
    if(f&&!pu&&!G.brace&&!G.ra){ G.idleT+=dt; if(G.idleT>(G.forty?1.2:3)&&!G.teach['i'+G.forty]){ G.teach['i'+G.forty]=1; ev(G,{k:'teach',st:G.forty?'after':'push'}); } } else G.idleT=0;
    if(!G.forty) riftStep(G,dt); else if(G.stag>0){ G.stag=0; ev(G,{k:'stag',on:0}); }
    clStep(G,dt);
    /* 걸음마다의 줄 · 마흔 번째 · 던지기 */
    const s=unitsStep(G);
    for(const [at,key] of F.lines) if(s>=at&&!G.said[key]&&(at<F.fortyAt||G.forty)){ G.said[key]=1; ev(G,{k:'line',key}); if(key==='fin_bottomless') ev(G,{k:'recoil'}); }
    if(!G.forty&&!G.ra&&((G.cuts>=F.fortyN&&s>=F.fortyAt-1)||s>=F.fortyAt)){ G.forty=1; G.cl=1; G.pick=null; G.brace=0; if(G.drag){ G.drag=0; ev(G,{k:'drag',on:0}); } if(G.cuts>=F.fortyN) G.tro.push('t_forty'); ev(G,{k:'forty',cuts:G.cuts}); ev(G,{k:'line',key:'fin_40'}); }
    if(G.forty&&s>=F.throwAt&&!G.thrown){ G.thrown=1; G.lookW=F.look.win; G.units=Math.max(G.units,F.throwAt*F.unit); ev(G,{k:'throw'}); ev(G,{k:'line',key:'fin_throw'}); }
    /* 마흔 번째 뒤 손이 비면 던지기까지 저절로 */
    if(G.forty&&!G.thrown&&!G.fl&&!G.hand.length){ G.units=Math.min(F.throwAt*F.unit,G.units+F.after.rate*dt); }
    if(G.units>=F.need&&!G.endB&&!(G.lookW>0)&&G.thrown){ G.endB=1; G.ra=null; G.pick=null; }
    if(G.endB){ if(G.fl) endFlame(G,'burnEnd'); G.units=Math.max(G.units,F.need); G.kept=G.hand.slice();
      if(G.kept.length>5) G.tro.push('t_keep'); if(G.thrown&&!G.looked) G.tro.push('t_noback'); if(G.parry>=8) G.tro.push('t_match');
      G.ph='D'; G.eT=.4; G.pushing=0; ev(G,{k:'bottom',kept:G.kept.length}); play(G,'fin_bottom'); play(G,'fin_embers'); return; }
    /* 바닥: 카드도 불도 없다(마흔 번째 전) */
    if(!G.fl&&!G.pick&&!G.hand.length&&!G.forty){ G.failT+=dt; G.units=Math.max(0,G.units-F.fail.v*dt);
      if(G.failT>=F.fail.t){ G.fails++; const fl=G.fails; ev(G,{k:'fail',n:fl}); play(G,'fin_fail'); toB(G); G.fails=fl; G.gap=.8; } } };

  const step=(G,dt,I)=>{ I=I||{}; G.t+=dt; const lP=!!I.l&&!G.pl, rP=!!I.r&&!G.pr, uP=!!I.u&&!G.pu; G.pl=!!I.l; G.pr=!!I.r; G.pu=!!I.u; if(G.win||G.cho) return;
    switch(G.ph){
      case 'A': G.cd-=dt; G.rx=Math.max(G.ux+F.A.gap,G.rx-F.A.rv*dt);
        if(lP){ if(G.cd<=0){ G.ux=Math.max(F.A.to,G.ux-F.A.push); G.cd=F.A.cd; G.crawlN++; ev(G,{k:'crawl',x:G.ux,i:G.crawlN&1}); } else ev(G,{k:'early'}); }
        if(G.ux<=F.A.to){ G.ph='A2'; play(G,'fin_block'); play(G,'fin_rage'); }
        return;
      case 'A2': { const h=!!I.atk; if(h!==!!G.held){ G.held=h?1:0; ev(G,{k:'hold',on:G.held}); }
        if(h) G.cp+=dt; let a=0,i=-1; for(let j=0;j<G.chestL.length;j++){ if(G.cp>=a) i=j; a+=G.chestL[j]; }
        if(i>G.ci){ G.ci=i; ev(G,{k:'chest',i}); }
        if(G.cp>=a+F.chest.tail){ toB(G); ev(G,{k:'ignite',auto:G.auto.slice()}); play(G,'fin_ignite',{auto:G.auto.slice()}); ev(G,{k:'ck'}); }
        return; }
      case 'B': stepB(G,dt,I,lP,rP,uP); return;
      /* 불티: 하나씩 천장에서 F.ember.fall초 동안 내려와 가슴에 닿는다 · 닿기 직전(win)부터 닿은 뒤 F.ember.wait초 안에 공격 = 그 사람의 몸짓으로 함께 민다 · 안 눌러도 건너온다(실패 없음) */
      case 'D': G.eT-=dt;
        if(G.ei<5||(G.ei===5&&G.andD)){ if(!G.eF){ if(G.eT<=0){ G.eF=1; G.eA=0; G.eOk=0; ev(G,{k:'efall',i:G.ei,t:F.ember.fall}); } }
          else { G.eA+=dt; const d=G.eA-F.ember.fall;
            if(!G.eOk&&I.atkP&&d>=-F.ember.win) G.eOk=1;
            if(G.eOk||d>(G.ei===5?0:F.ember.wait)){ ev(G,{k:'ember',i:G.ei,ok:G.eOk?1:0}); G.ei++; G.eF=0; G.eT=G.ei===6?F.ember.end:G.ei===5?0:F.ember.gap; if(G.ei===5) G.andT=F.ember.and; } } }
        else if(G.ei===5&&!G.andD){ G.andT-=dt; if(G.andT<=0){ G.andD=1; ev(G,{k:'and'}); G.eT=.5; } }
        else if(G.ei>=6&&G.eT<=0){ G.ph='E'; G.sT=0; ev(G,{k:'steps'}); }
        return;
      case 'E': G.sT-=dt;
        if(G.si<3){ if(G.sT<=0){ if(I.r){ if(G.sH===0) ev(G,{k:'reach',i:G.si}); G.sH+=dt; } else G.sH=Math.max(0,G.sH-dt*2);
            if(G.sH>=F.step.hold){ G.sH=0; G.units+=F.unit; ev(G,{k:'walk',i:G.si}); ev(G,{k:'sever',p:SEV[G.si],i:G.si}); G.si++; G.sT=G.si<3?F.step.gap:F.step.end; } } }
        else if(G.sT<=0){ G.ph='F'; ev(G,{k:'call'}); play(G,'fin_nothing'); play(G,'fin_call'); }
        return;
      case 'F': if(I.talkP){ G.ph='F2'; ev(G,{k:'answer'}); play(G,'fin_answer'); G.cho='fin_name'; } return;
      case 'Gp': G.ph='G'; play(G,'fin_named'); return;
      case 'G': if(I.atk){ G.pushP=Math.min(1,G.pushP+dt/F.push.T); const i=Math.min(3,Math.floor(G.pushP*4)); if(i>G.lastI){ G.lastI=i; ev(G,{k:'glast',i}); } }
        ev(G,{k:'push',p:G.pushP,on:!!I.atk});
        if(G.pushP>=1){ G.ph='end'; G.win=1; ev(G,{k:'close'}); play(G,'fin_close'); }
        return; } };
  const say=(G,i)=>{ if(G.cho!=='fin_name'||(i|0)!==0) return false; G.cho=null; G.ph='Gp'; return true; };
  J.MODE=J.MODE||{};
  J.MODE.final={v:1, F, make, step, say, done:G=>G.win?'win':null,
    result:G=>({burned:G.burned.slice(),tro:Array.from(new Set(G.tro)),set:{sword:'melt',stance:'crawl'}}),
    /* 사람 같은 봇: 불이 있으면 공격을 누르고 있다 · 자르기 예고가 오면 놓고 받아내기를 톡(반응 0.05~0.25초 앞 · 일곱에 하나는 일찍 눌러 버티기가 되고 열둘에 하나는 늦는다)
       · 고르기는 0.2~0.8초 뒤(화면이 느려 실제로는 넉넉하다) 형편에 맞게(잇단 수가 오면 삼켜 온 날 · 비틀거리면 좋았던 날) · 열에 하나는 기본.
       o.bot 'random'이면 받아내지 않고 늘 누르고만 있다(점검용 · 이래서는 끝내 바닥난다) · 'idle'이면 아무것도 안 누른다 */
    bot:(bs,bo)=>{ let z=(bs>>>0)||7; const r=()=>(z=(Math.imul(z,1103515245)+12345)>>>0)/4294967296; const mode=bo&&bo.bot||'';
      let wait=0, tap=0, ph='', raRef=null, plan=[], tapT=0, pickRef=null, pickAt=0, pickC=-1;
      return { pick:()=>0, inp(G){ const I={}; tap++;
        if(mode==='idle') return I;
        if(G.ph!==ph){ ph=G.ph; wait=.3+r()*.3; }
        if(wait>0){ wait-=1/60; return I; }
        if(G.ph==='A'){ if(G.cd<=-.02&&tap%2===0) I.l=true; return I; }
        if(G.ph==='A2'){ I.atk=true; return I; }
        if(G.ph==='B'){ if(G.endB) return I;
          if(G.lookW>0) return I;
          if(mode==='random'){ I.atk=true; if(G.pick&&tap%30===0) I.atkP=true; return I; }
          if(G.pick){ if(G.pick!==pickRef){ pickRef=G.pick; pickAt=.2+r()*.6; const A=G.ra, o=G.pick.opts; let c=G.pick.def;
              if(r()>=.1){ if(A&&A.hit.length>1&&o[2]) c=2; else if(G.stag>0&&o[0]) c=0; else if(o[1]) c=1; else c=r()<.5&&o[0]?0:o[2]?2:0; if(!o[c]) c=G.pick.def; }
              pickC=c; }
            if(G.pick.t>=pickAt){ if(pickC===0) I.l=true; else if(pickC===1) I.u=true; else I.r=true; } return I; }
          const A=G.ra;
          if(A!==raRef){ raRef=A; plan=A?A.hit.map(t=>{ const u=r(); const e1=mode==='sloppy'?.25:1/6, e2=mode==='sloppy'?.25:1/7; return u<e1?t-.45-r()*.3:u<e1+e2?t+.12+r()*.15:t-.02-r()*.24; }):[]; }
          if(A&&A.hi<A.hit.length){ const at=plan[A.hi];
            if(A.t>=at){ I.grd=true; if(tapT===0){ I.grdP=true; } tapT++; const early=at<A.hit[A.hi]-.3; if(!early&&tapT>3){ I.grd=false; } return I; }
            tapT=0; if(A.hit[A.hi]-A.t<.5) return I; }
          else tapT=0;
          if(G.fl) I.atk=true;
          return I; }
        if(G.ph==='D'){ if(G.eF&&G.eA>=F.ember.fall-.1&&G.eA<=F.ember.fall+.6&&tap%4===0) I.atkP=true; return I; }
        if(G.ph==='E'){ I.r=true; return I; }
        if(G.ph==='F'){ I.talkP=true; return I; }
        if(G.ph==='G'){ I.atk=true; return I; }
        return I; } }; } };
  J.MODE.final.kindOf=kindOf; J.MODE.final.cardOf=cardOf; J.MODE.final.handOf=handOf; J.MODE.final.pickOpts=pickOpts;
})(JY);
if(typeof module!=='undefined') module.exports=JY;
