/* 잔열 · 6장 기억을 태우는 마지막 전투(JY.MODE.final). 셈만 한다(화면은 ui/screens/janyeol-final.js · 대본은 game/janyeol-d6.js · DESIGN c6-절망.md 5절).
   규칙은 소설 문장 하나다: 「좋았던 날들은 빠르게 타고, 삼켜 온 날들은 오래도록 타 버렸다.」
   단계 G.ph (대본은 사건 {k:'play',key}로 화면에 넘긴다. 셈은 그동안 멈추지 않아도 되게 다음 단계로 바로 옮긴다)
     A   기어서 막아서기: l을 박자에 맞춰 누를 때마다 바닥을 민다(F.A.push · 다음 밀기까지 F.A.cd). 균열이 왼쪽으로 다가온다. 실패 없음
     A2  밀어 넣기: 공격을 누르고 있는 동안만 fin_chest가 한 줄씩 흐른다(줄 길이로 잰다). 다 흐른 뒤 F.chest.tail초 더 → 화아악
     B   기억 태우기(체크포인트): 좌우로 고르고 공격으로 태운다. 불길 하나가 살아 있는 동안 미는 힘만큼 걸음(units)이 오른다. 걸음 1 = F.unit
         균열의 자세 G.st: 'tear' 세로로 찢기(그 자세에서 타는 불길은 F.tear.d초 뒤 통째로 잘린다) · 'snip' 실 끊기(F.snip.every초마다 남은 시간을 깎는다)
         자세는 F.stance.per초마다 바뀔 수 있고 F.stance.tell초 전에 다음 자세(G.nst)가 보인다. 첫 두 자세는 찢기 → 끊기(가르치기)
         불이 없으면 밀린다(F.rest). 8걸음에서 대검을 던지고 F.look.win초 동안 l을 누르면 돌아본다(불이 꺼지고 밀린다)
         F.need(9걸음)에 닿으면 남은 카드는 타지 않는다. 카드가 바닥나고 불도 없는데 모자라면 B 처음으로(두 번 지면 밀림이 준다)
     C · D  바닥이 보인다 → 이벨이 받친다 → 불티 칸 여섯(공격을 누를 때마다 하나 · 다섯째 뒤 「그리고...」는 저절로)
     E   세 걸음: r을 F.step.hold초 누르고 있으면 한 걸음 · 손가락 → 손목 → 팔꿈치
     F   「ㅡ용사여.」 · 말하기 = 대답 → 이름(선택 G.cho 'fin_name' · 칸 하나)
     G   마지막 밀기: 공격을 F.push.T초 누르고 있으면(쌓인다) 닫힌다 → 'win'
   기억: make가 S.mem(+ 반드시 얻는 카드)을 손에 든다(G.hand · 기억 표 차례 · 「끝내 하지 못한 말들」은 맨 끝). 태운 것은 result의 burned(장 선택에서 잿빛).
   사건 G.ev: crawl · early · chest · hold · ignite · auto · stance · tell · teach · burn · tearTell · tear · snip · cutFlame · burnEnd · line · recoil · forty · throw · look · fail · bottom · ember · and · walk · sever · call · push · close · play · ck */
var JY=(typeof JY!=='undefined'&&JY)?JY:(typeof module!=='undefined'?require('./janyeol.js'):{});
(J=>{ 'use strict';
  const F={
    A:{x0:150, to:96, push:4, cd:.34, rx0:276, rv:14, gap:40},
    chest:{per:.6, perC:.04, tail:1.0},   /* 14줄 ≈ 23초(전문가: 33초는 길다) */
    unit:13, need:117, all:156,
    good:{dur:1.0, push:12}, held:{dur:4.0, push:3}, vivid:1.2, forty:1.25, fortyN:40,
    tear:{d:1.4, dE:1.1}, snip:{every:.35, good:.25, held:.08},
    stance:{per:3.0, perE:2.4, tell:1.2, tellE:.6, swap:.55},
    rest:{v:1, vE:1.5, help:.5}, gap:.3, auto:6,
    lines:[[2,'fin_futile'],[4,'fin_scorch'],[6,'fin_bottomless'],[7,'fin_ibel']], throwAt:8, look:{win:4, v:6},
    fail:{t:2, v:30}, ember:{gap:.55, and:1.5, end:1.2}, step:{hold:1.0, gap:.8, end:1.0}, push:{T:2.4}};
  J.FIN=F;
  const AUTO=['m_eve','m_wood','m_lots'], SEV=['finger','wrist','elbow'];
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const rnd=G=>{ G.rs=(Math.imul(G.rs,1664525)+1013904223)>>>0; return G.rs/4294967296; };
  const txtLines=k=>((J.TXT&&J.TXT[k])||[]).filter(l=>l&&typeof l.t==='string'&&l.t);
  /* 카드 한 장의 갈래 · 타는 시간 · 미는 힘 */
  const kindOf=(o,id)=>{ const m=J.MEM[id]||{}; return m.flag&&o[m.flag==='debt_free'?'debt':m.flag]&&m.k2?m.k2:(m.kind==='good'?'good':'held'); };
  const cardOf=(o,id)=>{ const m=J.MEM[id]||{}, k=kindOf(o,id), b=F[k];
    const dur=b.dur+(k==='held'&&m.swDur?m.swDur*Math.min(m.swMax||4,o.sw|0):0); return {kind:k,dur,push:k==='good'?(m.push||b.push):b.push}; };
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
    G.units=G.auto.length*F.auto; G.cur=0; G.fl=null; G.gap=.4; G.st='tear'; G.nst=null; G.stT=o.ember?F.stance.perE:F.stance.per; G.period=0; G.snipT=0;
    G.cuts=0; G.forty=0; G.said={}; G.thrown=0; G.lookW=0; G.looking=0; G.looked=0; G.endB=0; G.failT=0; G.mm=0; G.matched=0; G.teach={};
    G.ph='B'; G.ux=F.A.to; };
  const make=(seed,o,S)=>{ o=Object.assign({},o||{});
    if(S){ if(!o.mem) o.mem=(S.mem||[]).slice(0,60); if(!o.mv) o.mv=(S.mv||[]).slice(0,60); const f=S.f||{}; if(o.debt==null) o.debt=f.debt_free?1:0; if(o.sw==null) o.sw=clamp(f.sw|0,0,4); if(o.ember==null) o.ember=S.ember?1:0; }
    o.mem=Array.isArray(o.mem)?o.mem.filter(x=>typeof x==='string'):[]; o.mv=Array.isArray(o.mv)?o.mv.filter(x=>typeof x==='string'):[];
    const G={seed,o,t:0,ev:[],rs:(seed>>>0)||1,ph:'A',ux:F.A.x0,rx:F.A.rx0,cd:0,pl:0,pr:0,crawlN:0,cp:0,ci:-1,held:0,
      hand:handOf(o),burned:[],auto:[],units:0,cur:0,fl:null,gap:0,st:'tear',nst:null,stT:0,period:0,snipT:0,cuts:0,forty:0,said:{},thrown:0,lookW:0,looking:0,looked:0,
      endB:0,failT:0,fails:0,mm:0,matched:0,teach:{},ei:0,eT:0,andT:0,andD:0,si:0,sH:0,sT:0,cho:null,pushP:0,lastI:-1,win:0,tro:[],kept:[],
      all:0};
    G.all=G.hand.length>=Object.keys(J.MEM).length?1:0; if(G.all) G.tro.push('t_all');
    G.chestL=txtLines('fin_chest').map(l=>F.chest.per+l.t.length*F.chest.perC);
    if(o.atB){ toB(G); G.gap=.8; }
    return G; };

  const unitsStep=G=>Math.floor(G.units/F.unit+1e-6);
  const endFlame=(G,how)=>{ const f=G.fl; if(!f) return; G.fl=null; G.gap=F.gap; ev(G,{k:how,id:f.id,kind:f.kind,age:f.age}); };
  const burnNow=G=>{ if(!G.hand.length) return; G.cur=clamp(G.cur,0,G.hand.length-1); const id=G.hand.splice(G.cur,1)[0]; G.burned.push(id);
    const c=cardOf(G.o,id), vivid=G.o.mv.includes(id); const ok=(c.kind==='good'&&G.st==='tear')||(c.kind==='held'&&G.st==='snip'); if(ok) G.matched++; else G.mm++;
    G.fl={id,kind:c.kind,left:c.dur,dur:c.dur,push:c.push,age:0,vivid,tearIn:null};
    ev(G,{k:'burn',id,kind:c.kind,vivid,ok,dur:c.dur}); if(G.cur>=G.hand.length) G.cur=Math.max(0,G.hand.length-1); };

  const stepB=(G,dt,I,lP,rP)=>{ const o=G.o, em=o.ember;
    /* 균열의 자세 */
    G.stT-=dt; const tell=em?F.stance.tellE:F.stance.tell;
    if(!G.nst&&G.stT<=tell){ G.nst=G.period===0?'snip':rnd(G)<F.stance.swap?(G.st==='tear'?'snip':'tear'):G.st; ev(G,{k:'tell',st:G.nst}); }
    if(G.stT<=0){ const was=G.st; G.st=G.nst||G.st; G.nst=null; G.stT=em?F.stance.perE:F.stance.per; G.period++; G.snipT=0; ev(G,{k:'stance',st:G.st,was});
      if(!em&&!G.teach[G.st]){ G.teach[G.st]=1; ev(G,{k:'teach',st:G.st}); } }
    if(G.period===0&&!G.teach.tear&&!em){ G.teach.tear=1; ev(G,{k:'teach',st:'tear'}); }
    /* 대검을 던진 뒤: 돌아보기 */
    if(G.lookW>0){ G.lookW-=dt;
      if(I.l){ if(!G.looking){ G.looking=1; G.looked=1; ev(G,{k:'look',on:1}); if(G.fl) endFlame(G,'cutFlame'); } G.units=Math.max(0,G.units-F.look.v*dt); }
      else if(G.looking){ G.looking=0; ev(G,{k:'look',on:0}); }
      if(G.lookW<=0){ G.lookW=0; if(G.looking){ G.looking=0; ev(G,{k:'look',on:0}); } ev(G,{k:'line',key:G.looked?'fin_back':'fin_noback'}); } }
    /* 고르기 · 태우기 */
    const n=G.hand.length;
    if(n&&!G.endB){ if(rP) G.cur=(G.cur+1)%n; if(lP&&!(G.lookW>0)) G.cur=(G.cur-1+n)%n; }
    G.cur=n?clamp(G.cur,0,n-1):0;
    if(I.atkP&&!G.fl&&G.gap<=0&&!G.endB&&!G.looking&&n) burnNow(G);
    /* 불길 */
    const f=G.fl;
    if(f){ f.age+=dt; G.units+=f.push*(f.vivid?F.vivid:1)*(G.forty?F.forty:1)*dt; f.left-=dt;
      if(f.left<=0){ endFlame(G,'burnEnd'); }
      else { if(G.st==='tear'&&f.tearIn==null){ f.tearIn=em?F.tear.dE:F.tear.d; ev(G,{k:'tearTell',d:f.tearIn}); }
        if(f.tearIn!=null){ f.tearIn-=dt; if(f.tearIn<=0){ G.cuts++; ev(G,{k:'tear',n:G.cuts}); endFlame(G,'cutFlame'); } }
        if(G.fl&&G.st==='snip'){ G.snipT+=dt; if(G.snipT>=F.snip.every){ G.snipT-=F.snip.every; f.left-=f.kind==='good'?F.snip.good:F.snip.held; G.cuts++; ev(G,{k:'snip',n:G.cuts}); if(f.left<=0) endFlame(G,'cutFlame'); } } }
      if(G.cuts>=F.fortyN&&!G.forty){ G.forty=1; G.tro.push('t_forty'); ev(G,{k:'forty'}); ev(G,{k:'line',key:'fin_40'}); } }
    else { G.gap-=dt; G.snipT=0; if(!G.endB){ const v=em?F.rest.vE:G.fails>=2?F.rest.help:F.rest.v; G.units=Math.max(0,G.units-v*dt); } }
    /* 걸음마다의 줄 · 던지기 */
    const s=unitsStep(G);
    for(const [at,key] of F.lines) if(s>=at&&!G.said[key]){ G.said[key]=1; ev(G,{k:'line',key}); if(key==='fin_bottomless') ev(G,{k:'recoil'}); }
    if(s>=F.throwAt&&!G.thrown){ G.thrown=1; G.lookW=F.look.win; ev(G,{k:'throw'}); ev(G,{k:'line',key:'fin_throw'}); }
    if(G.units>=F.need) G.endB=1;
    if(G.endB&&!G.fl&&!(G.lookW>0)){ G.units=Math.max(G.units,F.need); G.kept=G.hand.slice();
      if(G.kept.length>5) G.tro.push('t_keep'); if(G.thrown&&!G.looked) G.tro.push('t_noback'); if(G.matched>=10&&!G.mm) G.tro.push('t_match');
      G.ph='D'; G.eT=.4; ev(G,{k:'bottom',kept:G.kept.length}); play(G,'fin_bottom'); play(G,'fin_embers'); return; }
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
      case 'D': G.eT-=dt;
        if(G.ei<5){ if(I.atkP&&G.eT<=0){ ev(G,{k:'ember',i:G.ei}); G.ei++; G.eT=F.ember.gap; if(G.ei===5) G.andT=F.ember.and; } }
        else if(!G.andD){ G.andT-=dt; if(G.andT<=0){ G.andD=1; ev(G,{k:'and'}); G.eT=.5; } }
        else if(G.ei===5){ if(I.atkP&&G.eT<=0){ ev(G,{k:'ember',i:5}); G.ei=6; G.eT=F.ember.end; } }
        else if(G.eT<=0){ G.ph='E'; G.sT=0; ev(G,{k:'steps'}); }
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
    bot:(bs,bo)=>{ let z=(bs>>>0)||7; const r=()=>(z=(Math.imul(z,1103515245)+12345)>>>0)/4294967296; const rnd2=bo&&bo.bot==='random';
      let wait=0, tap=0, want=null, last='', ph='';
      return { pick:()=>0, inp(G){ const I={}; tap++;
        if(G.ph!==ph){ ph=G.ph; wait=.3+r()*.3; }
        if(wait>0){ wait-=1/60; return I; }
        if(G.ph==='A'){ if(G.cd<=-.02&&tap%2===0) I.l=true; return I; }
        if(G.ph==='A2'){ I.atk=true; return I; }
        if(G.ph==='B'){ if(G.fl||G.gap>0||G.endB||!G.hand.length) { want=null; return I; }
          const key=G.st+'|'+G.nst+'|'+G.hand.length; if(key!==last){ last=key; wait=.25+r()*.3; want=null; return I; }
          if(want==null){ const has=k=>G.hand.some(id=>kindOf(G.o,id)===k);
            if(rnd2) want=r()<.5?'good':'held';
            else { let k=G.st==='tear'?'good':'held'; if(!has(k)) k=k==='good'?'held':'good';
              if(G.st==='tear'&&k==='held'&&G.nst==='snip') return I;   /* 곧 끊기로 바뀐다: 기다린다 */
              if(r()<.1) k=k==='good'?'held':'good'; want=k; } }
          const idx=G.hand.findIndex(id=>kindOf(G.o,id)===want); const target=idx<0?G.cur:idx;
          if(target!==G.cur){ if(tap%3===0) I.r=true; return I; }
          I.atkP=true; I.atk=true; want=null; return I; }
        if(G.ph==='D'){ if(tap%40===0) { I.atkP=true; } return I; }
        if(G.ph==='E'){ I.r=true; return I; }
        if(G.ph==='F'){ I.talkP=true; return I; }
        if(G.ph==='G'){ I.atk=true; return I; }
        return I; } }; } };
  J.MODE.final.kindOf=kindOf; J.MODE.final.cardOf=cardOf; J.MODE.final.handOf=handOf;
})(JY);
if(typeof module!=='undefined') module.exports=JY;
