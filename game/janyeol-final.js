/* 잔열 · 6장 기억을 태우는 마지막 전투(JY.MODE.final). 셈만 한다(화면은 ui/screens/janyeol-final.js · 대본은 game/janyeol-d6.js · DESIGN c6-절망.md 5절).
   규칙은 소설 문장 하나다: 「좋았던 날들은 빠르게 타고, 삼켜 온 날들은 오래도록 타 버렸다.」
   단계 G.ph (대본은 사건 {k:'play',key}로 화면에 넘긴다. 셈은 그동안 멈추지 않아도 되게 다음 단계로 바로 옮긴다)
     A   기어서 막아서기: l을 박자에 맞춰 누를 때마다 바닥을 민다(F.A.push · 다음 밀기까지 F.A.cd). 균열이 왼쪽으로 다가온다. 실패 없음
     A2  밀어 넣기: 공격을 누르고 있는 동안만 fin_chest가 한 줄씩 흐른다(줄 길이로 잰다). 다 흐른 뒤 F.chest.tail초 더 → 화아악
     B   균열과 맞선다(체크포인트 · 3차): 공격 하나로 두 가지를 한다 — 불이 없으면 고른 기억을 태워 불을 붙이고(좌우로 고른다), 불이 있으면 대검을 휘둘러 균열을 민다(휘두를 때마다 걸음이 오른다).
         버티기(구르기 · ↓)를 누르고 있으면 휘두르지 못하는 대신 균열의 공격을 받아 낸다. 균열은 단계마다 패턴이 늘어난다(F.rift.ph):
           찢기 tear: 세로 줄이 굵어지는 예고(F.rift.ph[].tell) 뒤 내리찢는다. 버티면 막고(불은 조금 깎인다) · 막 맞춰(F.tear.perfect초 안에) 누르면 받아치기 → 균열이 비틀거린다(F.tear.stag초 동안 휘두르기 두 배).
                      버티지 않으면 타는 불이 통째로 잘리고 걸음이 F.tear.loss만큼 밀린다.
           실 끊기 snip: 실 여러 가닥이 차례로 날아온다(F.snip.gap). 닿는 순간 ±F.snip.win초 안에 휘두르면 끊는다. 못 끊으면 불이 그만큼 깎인다(좋았던 날은 많이 · 삼켜 온 날은 조금).
           겹찢기 dbl(3단계): 찢기 둘이 잇달아.
         좋았던 날 = 짧게 타지만 한 번 휘두를 때 크게 민다 · 삼켜 온 날 = 오래 타고 실에 덜 깎이지만 약하게 민다. 불이 없으면 조금씩 밀린다(F.rest).
         8걸음에서 대검을 던지고(그 뒤로는 맨몸으로 민다) F.look.win초 동안 ←를 누르면 돌아본다(불이 꺼지고 밀린다).
         F.need(9걸음)에 닿으면 남은 카드는 타지 않는다. 카드가 바닥나고 불도 없는데 모자라면 B 처음으로(두 번 지면 밀림 · 균열의 빠르기가 준다)
     C · D  바닥이 보인다 → 이벨이 받친다 → 불티 칸 여섯(공격을 누를 때마다 하나 · 다섯째 뒤 「그리고...」는 저절로)
     E   세 걸음: r을 F.step.hold초 누르고 있으면 한 걸음 · 손가락 → 손목 → 팔꿈치
     F   「ㅡ용사여.」 · 말하기 = 대답 → 이름(선택 G.cho 'fin_name' · 칸 하나)
     G   마지막 밀기: 공격을 F.push.T초 누르고 있으면(쌓인다) 닫힌다 → 'win'
   기억: make가 S.mem(+ 반드시 얻는 카드)을 손에 든다(G.hand · 기억 표 차례 · 「끝내 하지 못한 말들」은 맨 끝). 태운 것은 result의 burned(장 선택에서 잿빛).
   사건 G.ev: crawl · early · chest · hold · ignite · auto · teach · burn · swing · whiff · brace · rtell(균열 예고 {a,t}) · rhit(찢기 {r:'cut'|'block'|'parry'|'miss'}) · thread(실 날아옴 {i,at}) · snipCut · snip · stag · phase · cutFlame · burnEnd · line · recoil · forty · throw · look · fail · bottom · ember(+ok 맞춰 받음) · and · walk · sever · call · push · close · play · ck */
var JY=(typeof JY!=='undefined'&&JY)?JY:(typeof module!=='undefined'?require('./janyeol.js'):{});
(J=>{ 'use strict';
  const F={
    A:{x0:150, to:96, push:4, cd:.34, rx0:276, rv:14, gap:40},
    chest:{per:.6, perC:.04, tail:1.0},   /* 14줄 ≈ 23초(전문가: 33초는 길다) */
    unit:13, need:117, all:156,
    /* 불(기억 한 장): dur 타는 초 · push 타는 동안 저절로 미는 힘(초당) · hit 휘두를 때 한 번 미는 힘 */
    good:{dur:2.4, push:.9, hit:1.15}, held:{dur:5.2, push:.35, hit:.5}, vivid:1.2, forty:1.25, fortyN:40,
    sw:{cd:.3, t:.22, stag:2},
    /* 맞섬(길항) cl: -1 = 균열에 끌려감 · +1 = 울란이 밀어붙임. 불의 힘 대 균열이 당기는 힘으로 오가고, 맞는 순간마다 크게 출렁인다.
       cl이 drag 밑이면 끌려가며 걸음을 잃는다(휘둘러 버티면 돌아온다) · 마흔 번째(「내 평생이다!」)에서 한 번에 +1로 꺾인다 */
    cl:{k:1.1, damp:.55, pull:[.45,.55,.65], tellPull:.9, thread:.4, flame:.45, burn:.25, sw:.16, cut:-.45, miss:-.3, parry:.42, block:-.06, snipCut:.07, snip:-.12, drag:-.75, haul:[0,-1.1,-.6], haulT:2.8, haulP:1.1, dragV:.7, brace:.35},
    tear:{perfect:.24, stag:1.5, loss:4, block:.5},
    snip:{gap:.42, fly:.62, win:.17, good:.55, held:.22, cutHit:.5},
    /* 균열의 단계(걸음 at부터): cd 다음 공격까지[최소, 최대] · tell 찢기 예고 · n 실 가닥 · mix 실이 나올 몫 · dbl 겹찢기 몫. E는 잔불 */
    rift:{ph:[{at:0,cd:[2.4,3.0],tell:1.0,n:3,mix:.4,dbl:0},{at:4,cd:[1.7,2.3],tell:.85,n:4,mix:.5,dbl:0},{at:7,cd:[1.4,1.9],tell:.75,n:5,mix:.45,dbl:.35}],
      E:{cd:.8,tell:.82}, help:{cd:1.6,tell:1.25,hit:1.6,loss:.4}, first:1.6},
    rest:{v:1, vE:1.5, help:.5}, gap:.3, auto:6,
    lines:[[2,'fin_futile'],[4,'fin_scorch'],[6,'fin_bottomless'],[7,'fin_ibel']], fortyAt:5, throwAt:8, look:{win:4, v:6},
    fail:{t:2, v:30}, ember:{fall:1.5, win:.42, gap:.7, and:1.5, end:1.2}, step:{hold:1.0, gap:.8, end:1.0}, push:{T:2.4}};
  J.FIN=F;
  const AUTO=['m_eve','m_wood','m_lots'], SEV=['finger','wrist','elbow'];
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const rnd=G=>{ G.rs=(Math.imul(G.rs,1664525)+1013904223)>>>0; return G.rs/4294967296; };
  const txtLines=k=>((J.TXT&&J.TXT[k])||[]).filter(l=>l&&typeof l.t==='string'&&l.t);
  /* 카드 한 장의 갈래 · 타는 시간 · 미는 힘 */
  const kindOf=(o,id)=>{ const m=J.MEM[id]||{}; return m.flag&&o[m.flag==='debt_free'?'debt':m.flag]&&m.k2?m.k2:(m.kind==='good'?'good':'held'); };
  const cardOf=(o,id)=>{ const m=J.MEM[id]||{}, k=kindOf(o,id), b=F[k], r=k==='good'&&m.push?m.push/12:1;
    const dur=b.dur+(k==='held'&&m.swDur?m.swDur*Math.min(m.swMax||4,o.sw|0):0); return {kind:k,dur,push:b.push*r,hit:b.hit*r}; };
  /* 손에 드는 카드: 기억 표 차례 · 반드시 얻는 카드(get cut · own)는 늘 든다 · last는 맨 끝 */
  const handOf=o=>{ const have=new Set(o.mem||[]), ids=Object.keys(J.MEM);
    const a=ids.filter(id=>{ const m=J.MEM[id]; return have.has(id)||m.get==='cut'||m.get==='own'; });
    return a.filter(id=>!J.MEM[id].last).concat(a.filter(id=>J.MEM[id].last)); };
  const autoOf=(o,hand)=>{ const out=[]; for(const id of AUTO) if(hand.includes(id)) out.push(id);
    for(const id of hand){ if(out.length>=3) break; if(!out.includes(id)&&kindOf(o,id)==='good') out.push(id); } return out.slice(0,3); };
  const ev=(G,e)=>{ G.ev.push(e); };
  const play=(G,key,x)=>ev(G,Object.assign({k:'play',key},x||{}));

  /* B의 처음(체크포인트 · 지면 여기로) */
  const toB=G=>{ const o=G.o; G.hand=handOf(o); G.burned=[]; G.auto=autoOf(o,G.hand);
    for(const id of G.auto){ G.hand.splice(G.hand.indexOf(id),1); G.burned.push(id); }
    G.units=G.auto.length*F.auto; G.cur=0; G.fl=null; G.gap=.4; G.ra=null; G.rcd=F.rift.first; G.rn=0; G.rph=0; G.stag=0; G.swCd=0; G.swT=0; G.sws=[]; G.brace=0; G.braceT=0; G.cl=0; G.drag=0; G.haulT=0;
    G.cuts=0; G.forty=0; G.said={}; G.thrown=0; G.lookW=0; G.looking=0; G.looked=0; G.endB=0; G.failT=0; G.parry=0; G.snipN=0; G.teach={};
    G.ph='B'; G.ux=F.A.to; };
  const make=(seed,o,S)=>{ o=Object.assign({},o||{});
    if(S){ if(!o.mem) o.mem=(S.mem||[]).slice(0,60); if(!o.mv) o.mv=(S.mv||[]).slice(0,60); const f=S.f||{}; if(o.debt==null) o.debt=f.debt_free?1:0; if(o.sw==null) o.sw=clamp(f.sw|0,0,4); if(o.ember==null) o.ember=S.ember?1:0; }
    o.mem=Array.isArray(o.mem)?o.mem.filter(x=>typeof x==='string'):[]; o.mv=Array.isArray(o.mv)?o.mv.filter(x=>typeof x==='string'):[];
    const G={seed,o,t:0,ev:[],rs:(seed>>>0)||1,ph:'A',ux:F.A.x0,rx:F.A.rx0,cd:0,pl:0,pr:0,crawlN:0,cp:0,ci:-1,held:0,
      hand:handOf(o),burned:[],auto:[],units:0,cur:0,fl:null,gap:0,ra:null,rcd:0,rn:0,rph:0,stag:0,swCd:0,swT:0,sws:[],brace:0,braceT:0,cl:0,drag:0,haulT:0,cuts:0,forty:0,said:{},thrown:0,lookW:0,looking:0,looked:0,
      endB:0,failT:0,fails:0,parry:0,snipN:0,teach:{},ei:0,eT:0,eF:0,eOk:0,andT:0,andD:0,si:0,sH:0,sT:0,cho:null,pushP:0,lastI:-1,win:0,tro:[],kept:[],
      all:0};
    G.all=G.hand.length>=Object.keys(J.MEM).length?1:0; if(G.all) G.tro.push('t_all');
    G.chestL=txtLines('fin_chest').map(l=>F.chest.per+l.t.length*F.chest.perC);
    if(o.atB){ toB(G); G.gap=.8; }
    return G; };

  const unitsStep=G=>Math.floor(G.units/F.unit+1e-6);
  const endFlame=(G,how)=>{ const f=G.fl; if(!f) return; G.fl=null; G.gap=F.gap; ev(G,{k:how,id:f.id,kind:f.kind,age:f.age}); };
  const burnNow=G=>{ if(!G.hand.length) return; G.cur=clamp(G.cur,0,G.hand.length-1); const id=G.hand.splice(G.cur,1)[0]; G.burned.push(id);
    const c=cardOf(G.o,id), vivid=G.o.mv.includes(id);
    G.fl={id,kind:c.kind,left:c.dur,dur:c.dur,push:c.push,hit:c.hit,age:0,vivid};
    clK(G,F.cl.burn*(c.kind==='good'?1.4:1)); ev(G,{k:'burn',id,kind:c.kind,vivid,dur:c.dur}); if(G.cur>=G.hand.length) G.cur=Math.max(0,G.hand.length-1); };
  const help=G=>G.fails>=2&&!G.o.ember;
  const mul=G=>(G.fl&&G.fl.vivid?F.vivid:1)*(G.forty?F.forty:1)*(help(G)?F.rift.help.hit:1);
  /* 균열의 단계 · 다음 공격 */
  const rph=G=>{ const s=G.units/F.unit; let i=0; F.rift.ph.forEach((p,j)=>{ if(s>=p.at) i=j; }); return i; };
  const riftNext=G=>{ const o=G.o, P=F.rift.ph[G.rph], help=G.fails>=2&&!o.ember;
    let a; if(G.rn===0) a='tear'; else if(G.rn===1) a='snip'; else { const r=rnd(G); a=P.dbl&&r<P.dbl?'dbl':r<P.dbl+P.mix*(1-P.dbl)?'snip':'tear'; }
    const tell=o.ember?F.rift.E.tell:help?F.rift.help.tell:P.tell;
    if(a==='snip'){ const n=P.n, at=[]; for(let i=0;i<n;i++) at.push(F.snip.fly+.25+i*F.snip.gap); G.ra={k:'snip',t:0,at,done:at.map(()=>0)};
      for(let i=0;i<n;i++) ev(G,{k:'thread',i,at:at[i]}); }
    else G.ra={k:a,t:0,hit:[tell].concat(a==='dbl'?[tell+.55]:[]),hi:0};
    G.rn++; ev(G,{k:'rtell',a,t:a==='snip'?F.snip.fly:tell,n:a==='snip'?G.ra.at.length:G.ra.hit.length}); };
  const swing=G=>{ G.swCd=F.sw.cd; G.swT=F.sw.t; G.sws.push(G.t); if(G.sws.length>8) G.sws.shift();
    if(G.fl){ const g=G.fl.hit*mul(G)*(G.stag>0?F.sw.stag:1); G.units+=g; clK(G,F.cl.sw*(G.stag>0?1.6:1)); ev(G,{k:'swing',kind:G.fl.kind,g,stag:G.stag>0?1:0}); }
    else ev(G,{k:'whiff'}); };
  const riftStep=(G,dt,I)=>{ const o=G.o, P=F.rift.ph[G.rph];
    if(G.stag>0){ G.stag-=dt; if(G.stag<=0){ G.stag=0; ev(G,{k:'stag',on:0}); } return; }
    if(!G.ra){ if(G.endB||G.lookW>0) return; G.rcd-=dt; if(G.rcd<=0) riftNext(G); return; }
    const A=G.ra; A.t+=dt;
    if(A.k==='snip'){ for(let i=0;i<A.at.length;i++){ if(A.done[i]) continue; const t0=A.at[i];
        if(G.sws.some(t=>Math.abs((t-G.t)+(A.t-t0))<=F.snip.win)&&A.t>=t0-F.snip.win){ A.done[i]=1; G.snipN++; G.units+=F.snip.cutHit*mul(G); clK(G,F.cl.snipCut); ev(G,{k:'snipCut',i}); continue; }
        if(A.t>=t0+F.snip.win){ A.done[i]=2; G.cuts++; const f=G.fl; const loss=(f?(f.kind==='good'?F.snip.good:F.snip.held):0)*(G.brace?.5:1);
          if(f){ f.left-=loss; } clK(G,F.cl.snip*(G.brace?.5:1)); ev(G,{k:'snip',i,n:G.cuts,br:G.brace?1:0}); if(f&&f.left<=0) endFlame(G,'cutFlame'); } }
      if(A.done.every(x=>x)){ G.ra=null; G.rcd=cdOf(G); } return; }
    /* 찢기 · 겹찢기 */
    if(A.hi<A.hit.length&&A.t>=A.hit[A.hi]){ G.cuts++; let r;
      if(G.brace&&G.braceT<=F.tear.perfect){ r='parry'; G.parry++; }
      else if(G.brace){ r='block'; if(G.fl){ G.fl.left-=F.tear.block; } }
      else { r=G.fl?'cut':'miss'; G.units=Math.max(0,G.units-(G.fl?F.tear.loss:F.tear.loss*.5)*(help(G)?F.rift.help.loss:1)); }
      clK(G,F.cl[r]); ev(G,{k:'rhit',r,n:G.cuts,i:A.hi}); if(r==='cut') endFlame(G,'cutFlame'); else if(G.fl&&G.fl.left<=0) endFlame(G,'burnEnd');
      A.hi++;
      if(r==='parry'&&A.hi>=A.hit.length){ G.stag=F.tear.stag; ev(G,{k:'stag',on:1}); }
      if(A.hi>=A.hit.length){ G.ra=null; G.rcd=cdOf(G); }
      else if(A.k==='dbl') ev(G,{k:'rtell',a:'tear',t:A.hit[A.hi]-A.t,n:1}); } };
  const cdOf=G=>{ const P=F.rift.ph[G.rph], o=G.o; if(o.ember) return F.rift.E.cd; const c=P.cd[0]+rnd(G)*(P.cd[1]-P.cd[0]); return G.fails>=2?c+F.rift.help.cd:c; };

  const clK=(G,v)=>{ G.cl=clamp(G.cl+(+v||0),-1,1); };
  /* 맞섬: 불의 힘(밀기 · 고른 기억의 세기) - 균열이 당기는 힘(단계 · 예고 중 · 실이 걸린 동안) · 끌려가면 걸음을 잃는다 */
  const clStep=(G,dt)=>{ if(G.endB||G.lookW>0){ G.cl+=(0-G.cl)*Math.min(1,dt*2); return; }
    const f=G.fl, A=G.ra, P=F.cl;
    let u=f?P.flame*(f.kind==='good'?1.25:.8)*mul(G):0; if(G.brace) u+=P.brace;
    let r=P.pull[G.rph]*(G.stag>0?.2:1)*(help(G)?.6:1);
    if(A&&A.k!=='snip'&&A.hi<A.hit.length) r+=P.tellPull*clamp(A.t/A.hit[A.hi],0,1);
    if(A&&A.k==='snip') r+=P.thread*A.done.filter(x=>!x).length/Math.max(1,A.at.length);
    if(G.haulT>0){ r+=P.haulP*clamp(G.haulT/P.haulT,0,1); G.haulT-=dt; }
    G.cl=clamp(G.cl+((u-r)*P.k-G.cl*P.damp)*dt,-1,1);
    const dr=G.cl<=P.drag&&!G.forty?1:0;
    if(dr!==G.drag){ G.drag=dr; ev(G,{k:'drag',on:dr}); }
    if(dr) G.units=Math.max(0,G.units-P.dragV*dt); };

  const stepB=(G,dt,I,lP,rP)=>{ const o=G.o, em=o.ember;
    if(!em&&!G.teach.b){ G.teach.b=1; ev(G,{k:'teach',st:'b'}); }
    /* 대검을 던진 뒤: 돌아보기 */
    if(G.lookW>0){ G.lookW-=dt;
      if(I.l){ if(!G.looking){ G.looking=1; G.looked=1; ev(G,{k:'look',on:1}); if(G.fl) endFlame(G,'cutFlame'); } G.units=Math.max(0,G.units-F.look.v*dt); }
      else if(G.looking){ G.looking=0; ev(G,{k:'look',on:0}); }
      if(G.lookW<=0){ G.lookW=0; if(G.looking){ G.looking=0; ev(G,{k:'look',on:0}); } ev(G,{k:'line',key:G.looked?'fin_back':'fin_noback'}); } }
    /* 버티기 */
    const br=!!(I.roll||I.d||I.grd)&&!G.looking&&!G.endB; if(br!==!!G.brace){ G.brace=br?1:0; G.braceT=0; if(br) ev(G,{k:'brace'}); } if(G.brace) G.braceT+=dt;
    /* 단계 */
    const ph=rph(G); if(ph!==G.rph){ G.rph=ph; ev(G,{k:'phase',i:ph}); if(F.cl.haul[ph]&&!G.forty){ G.cl=clamp(Math.min(G.cl+F.cl.haul[ph],F.cl.haul[ph]*.85),-1,1); G.haulT=F.cl.haulT; ev(G,{k:'haul',i:ph}); } else if(F.cl.haul[ph]){ clK(G,F.cl.haul[ph]*.5); ev(G,{k:'haul',i:ph}); } }   /* 단계가 오를 때 균열이 한 번 크게 끌어당긴다(마지막 단계는 끌려가는 데까지) */
    /* 고르기 · 태우기 · 휘두르기 */
    const n=G.hand.length;
    if(n&&!G.endB&&!G.fl){ if(rP) G.cur=(G.cur+1)%n; if(lP&&!(G.lookW>0)) G.cur=(G.cur-1+n)%n; }
    G.cur=n?clamp(G.cur,0,n-1):0; G.swCd-=dt; G.swT=Math.max(0,G.swT-dt);
    if(I.atkP&&!G.brace&&!G.looking&&!G.endB){ if(!G.fl){ if(G.gap<=0&&n) burnNow(G); } else if(G.swCd<=0) swing(G); }
    else if(I.atk&&G.fl&&!G.brace&&!G.looking&&G.swCd<=-.05) swing(G);   /* 누르고 있으면 조금 느리게 이어 휘두른다 */
    /* 불길 */
    const f=G.fl;
    if(f){ f.age+=dt; G.units+=f.push*mul(G)*dt; f.left-=dt; if(f.left<=0) endFlame(G,'burnEnd'); }
    else { G.gap-=dt; if(!G.endB){ const v=em?F.rest.vE:G.fails>=2?F.rest.help:F.rest.v; G.units=Math.max(0,G.units-v*dt); } }
    riftStep(G,dt,I); clStep(G,dt);
    /* 걸음마다의 줄 · 마흔 번째 · 던지기 */
    const s=unitsStep(G);
    for(const [at,key] of F.lines) if(s>=at&&!G.said[key]){ G.said[key]=1; ev(G,{k:'line',key}); if(key==='fin_bottomless') ev(G,{k:'recoil'}); }
    if(!G.forty&&(G.cuts>=F.fortyN||s>=F.fortyAt)){ G.forty=1; G.cl=1; if(G.drag){ G.drag=0; ev(G,{k:'drag',on:0}); } if(G.cuts>=F.fortyN) G.tro.push('t_forty'); ev(G,{k:'forty'}); ev(G,{k:'line',key:'fin_40'}); }
    if(s>=F.throwAt&&!G.thrown){ G.thrown=1; G.lookW=F.look.win; G.ra=null; G.rcd=F.look.win+.6; ev(G,{k:'throw'}); ev(G,{k:'line',key:'fin_throw'}); }
    if(G.units>=F.need&&!G.endB){ G.endB=1; G.ra=null; }
    if(G.endB&&!G.fl&&!(G.lookW>0)){ G.units=Math.max(G.units,F.need); G.kept=G.hand.slice();
      if(G.kept.length>5) G.tro.push('t_keep'); if(G.thrown&&!G.looked) G.tro.push('t_noback'); if(G.parry>=5&&G.snipN>=10) G.tro.push('t_match');
      G.ph='D'; G.eT=.4; ev(G,{k:'bottom',kept:G.kept.length}); play(G,'fin_bottom'); play(G,'fin_embers'); return; }
    if(G.endB&&G.fl){ G.fl.left=Math.min(G.fl.left,.6); }
    /* 바닥: 카드도 불도 없다 */
    if(!G.fl&&!G.hand.length&&!G.endB){ G.failT+=dt; G.units=Math.max(0,G.units-F.fail.v*dt);
      if(G.failT>=F.fail.t){ G.fails++; const fl=G.fails; ev(G,{k:'fail',n:fl}); play(G,'fin_fail'); toB(G); G.fails=fl; G.gap=.8; } } };

  const step=(G,dt,I)=>{ I=I||{}; G.t+=dt; const lP=!!I.l&&!G.pl, rP=!!I.r&&!G.pr; G.pl=!!I.l; G.pr=!!I.r; if(G.win||G.cho) return;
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
      case 'B': stepB(G,dt,I,lP,rP); return;
      /* 불티: 하나씩 천장에서 F.ember.fall초 동안 내려온다 · 가슴에 닿는 순간 ±win 안에 공격 = 맞춰 받는다(더 크게 붙는다) · 못 받아도 건너온다(실패 없음) */
      case 'D': G.eT-=dt;
        if(G.ei<5||(G.ei===5&&G.andD)){ if(!G.eF){ if(G.eT<=0){ G.eF=1; G.eA=0; G.eOk=0; ev(G,{k:'efall',i:G.ei,t:F.ember.fall}); } }
          else { G.eA+=dt; const d=G.eA-F.ember.fall;
            if(!G.eOk&&I.atkP&&Math.abs(d)<=F.ember.win) G.eOk=1;
            if(G.eOk||d>F.ember.win){ ev(G,{k:'ember',i:G.ei,ok:G.eOk?1:0}); G.ei++; G.eF=0; G.eT=G.ei===6?F.ember.end:G.ei===5?0:F.ember.gap; if(G.ei===5) G.andT=F.ember.and; } } }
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
    /* 사람 같은 봇: 반응이 늦고(0.25~0.55초) 열에 하나는 갈래를 잘못 고른다. o.bot 'random'이면 아무거나 바로 태운다(점검용) */
    /* 사람 같은 봇: 반응이 늦고(0.25~0.55초) · 찢기는 대개 버티지만 가끔 늦고 · 실은 ±0.13초쯤 흔들려 휘두르고 · 열에 하나는 갈래를 잘못 고른다.
       o.bot 'random'이면 버티지 않고 아무거나 태우고 아무 때나 휘두른다(점검용) */
    bot:(bs,bo)=>{ let z=(bs>>>0)||7; const r=()=>(z=(Math.imul(z,1103515245)+12345)>>>0)/4294967296; const rnd2=bo&&bo.bot==='random';
      let wait=0, tap=0, want=null, last='', ph='', brUntil=-1, brAt=null, raRef=null, swAt=[], mash=0;
      return { pick:()=>0, inp(G){ const I={}; tap++;
        if(G.ph!==ph){ ph=G.ph; wait=.3+r()*.3; }
        if(wait>0){ wait-=1/60; return I; }
        if(G.ph==='A'){ if(G.cd<=-.02&&tap%2===0) I.l=true; return I; }
        if(G.ph==='A2'){ I.atk=true; return I; }
        if(G.ph==='B'){ if(G.endB) return I;
          const A=G.ra;
          if(A!==raRef){ raRef=A; brAt=null; swAt=[];
            if(A&&!rnd2){ if(A.k==='snip') swAt=A.at.map(t=>t+(r()-.5)*.26+(r()<.12?.35:0));
              else brAt=A.hit.map(t=>t-.05-r()*.42+(r()<.14?.32:0)); } }
          /* 찢기: 정한 때에 버티기를 누르고 맞은 뒤 놓는다 */
          if(A&&brAt&&A.k!=='snip'){ const i=Math.min(A.hi,brAt.length-1); if(A.t>=brAt[i]){ I.roll=true; return I; } }
          if(A&&A.k==='snip'&&swAt.length){ const t=swAt[0]; if(A.t>=t){ swAt.shift(); I.atkP=true; I.atk=true; return I; } if(G.fl) return I; }
          if(G.fl){ if(rnd2){ if(r()<.08){ I.atkP=true; I.atk=true; } return I; } mash++; if(G.swCd<=0&&mash%3===0){ I.atkP=true; I.atk=true; } return I; }
          if(G.gap>0||!G.hand.length) { want=null; return I; }
          const key=G.hand.length+'|'+(A?A.k:''); if(key!==last){ last=key; wait=.25+r()*.3; want=null; return I; }
          if(want==null){ const has=k=>G.hand.some(id=>kindOf(G.o,id)===k);
            if(rnd2) want=r()<.5?'good':'held';
            else { let k=A&&A.k==='snip'?'held':G.stag>0?'good':r()<.5?'good':'held'; if(!has(k)) k=k==='good'?'held':'good'; if(r()<.1) k=k==='good'?'held':'good'; want=k; } }
          const idx=G.hand.findIndex(id=>kindOf(G.o,id)===want); const target=idx<0?G.cur:idx;
          if(target!==G.cur){ if(tap%3===0) I.r=true; return I; }
          I.atkP=true; I.atk=true; want=null; return I; }
        if(G.ph==='D'){ if(G.eF&&Math.abs(G.eA-F.ember.fall+.05)<.06&&r()<.5) I.atkP=true; return I; }
        if(G.ph==='E'){ I.r=true; return I; }
        if(G.ph==='F'){ I.talkP=true; return I; }
        if(G.ph==='G'){ I.atk=true; return I; }
        return I; } }; } };
  J.MODE.final.kindOf=kindOf; J.MODE.final.cardOf=cardOf; J.MODE.final.handOf=handOf;
})(JY);
if(typeof module!=='undefined') module.exports=JY;
