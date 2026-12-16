/* 잔열의 셈(JY · 맛보기 판): 옆에서 보는 1대1 이야기 전투 하나 — 4장 · 굴 · 요르. 화면은 그리지 않는다(화면은 ui/screens/janyeol.js).
   대본(JY.TXT 대사 · JY.CHO 말하기 선택지)은 game/janyeol-data.js가 채운다. 없으면 아래의 짧은 대신 글(TXT0 · CHO0)을 쓴다.
   난수는 판의 씨앗(G.rs)으로 돈다: 대전 셈 난수(Math.random)를 건드리지 않는다. node로도 읽힌다(tools/janyeol_check.js).
   걸음: JY.step(G, 1/60, 입력)을 1초에 60번 부른다. 입력 = {mx:-1~1 이동, atk 공격, roll 구르기, talk 말하기}(atk · roll · talk는 누른 그 걸음만 참).
   장치 셋
   1. 잔열(heat): 때리거나 맞아서는 차지 않는다. 요르가 화살을 다시 챙기는 틈(reload)에 가까이 붙으면 「말하기」가 열리고(G.talkOk), 고른 말의 heat만큼 찬다.
      절망이 조금씩 식히고(drain), 가끔 「무의미하다」 같은 생각이 끼어들어 한 번에 깎는다(desp). 단계는 N.heat.st(맛보기는 N.heat.cap까지 = 2단계 「날 절반」).
   2. 약점 태우기(burn): 첫 화살 묶음이 끝나면 이벨이 매듭 자리를 부른다(G.knot). 그 뒤 잔열 1단계 이상으로 휘두른 공격이 닿을 때만 태운다. 다 태우면 이긴다.
   3. 단절(sev): 실 화살은 막거나 벨 수 없고 구르기로만 피한다. 맞으면 체력 대신 몸이 끊긴다: 왼팔(공격이 느려지고 짧아진다) → 왼쪽 귀(경고음이 오른쪽에서만) → 쓰러짐(다시) */
var JY=(typeof JY!=='undefined'&&JY)?JY:{};
(J=>{ 'use strict';
  const N={hz:60, W:400, view:320, floor:152, tmax:900,
    u:{x0:96, spd:80, w:9, roll:{t:.42,inv:[.03,.38],d:76,cd:.18}, atk:{t:.46,hit:[.16,.3],reach:44}, atk1:{t:.62,hit:[.24,.4],reach:38}, stun:.7, inv:1.7},
    yor:{x0:300, far:[118,168], near:64, spd:46, idle:[.55,.95], draw:.85, draw1:.7, shoot:.28, volley:[2,3,3], reload:2.3, talkExt:1.0, gap:18,
         back:{d:58,t:.36,cd:2.2}, vault:{d:96,t:.62,cd:4.5}, flinch:.2},
    arrow:{v:255, h:22, hb:8},
    heat:{st:[0,30,62,90,100], names:['미지근함','검 끝 한 뼘','날 절반','손잡이까지','진짜 불꽃'], cap:89, drain:1.3, start:6},
    desp:{gap:[8,13], drop:8, droop:1.4},
    talk:{range:70, rounds:['yor1','yor2','yor3']},
    burn:{max:100, per:[0,6,9,15,20], half:50, knotT:12},
    sev:['arm','ear','down']};
  /* 대본이 아직 없을 때의 대신 글(맛보기를 끝까지 할 수 있을 만큼만) */
  const TXT0={title:[{s:'',t:'꺼져 가는 불씨 하나로 절망을 그을린다.'}],
    intro:[{cut:'cave'},{s:'',t:'횃불 수십 개가 꽂힌 굴 한가운데가 이상하게 어두웠다.'},{s:'',t:'이십 년 전의 용병단이 그날 그대로 서 있었다.'},{cut:'prayer'},{s:'',t:'쓰러진 사제의 입에서 기도가 흘러나왔다.'},{cut:'threads'},{s:'',t:'균열에서 검은 실이 뻗어 단원들에게 감겼다.'},{s:'울란*',t:'닿으면 끊긴다.'},{cut:'escape'},{s:'',t:'검이 부러졌다. 우리는 갱도로 물러났다.'},{cut:'plea'},{s:'이벨',t:'아빠의 마지막을.. 저런 식으로 마무리하게 두지만 말아 줘.'},{cut:'take_sword'},{s:'울란',t:'그거, 이리 줘.'},{cut:'ember'},{s:'울란*',t:'타올라라.'},{s:'',t:'불은 붙지 않았다. 검 끝에 잔불만 겨우 돌았다.'}],
    fight_start:[{s:'단장',t:'고작 그 잔불이 무엇을 막겠다는 것이냐.'},{s:'울란*',t:'요르. 활부터 내려놔.'}],
    ibel_call:[{s:'이벨',t:'사람마다 검은 실이 묶인 데가 있어!'},{s:'이벨',t:'베지 말고 태워! 요르 아저씨는 오른쪽 손목!'}],
    despair:[{s:'울란*',t:'무의미하다.'},{s:'울란*',t:'어차피 또 등을 돌릴 거잖아.'},{s:'울란*',t:'늦었다. 이십 년이나.'}],
    sever_arm:[{s:'이벨',t:'아저씨, 팔!'},{s:'울란',t:'한 손이면 돼.'}],
    sever_ear:[{s:'울란*',t:'왼쪽이.. 조용하다.'}],
    down:[{s:'이벨',t:'아저씨!'},{s:'울란*',t:'아직이다. 한 번 더.'}],
    burn_hit:[{s:'',t:'치이익—'},{s:'울란*',t:'느리다.'}],
    burn_half:[{s:'이벨',t:'타고 있어! 조금만 더!'}],
    win:[{cut:'shatter'},{s:'',t:'검은 실이 하얗게 부서져 내렸다.'},{cut:'smile'},{s:'',t:'요르가 늘 하던 대로 씩 웃었다.'},{cut:'embers'},{s:'',t:'요르는 붉은 불티가 되어 천장으로 올라갔다.'},{s:'이벨',t:'봤지! 탄 데는 다시 간섭할 수 없어!'}],
    next:[{s:'이벨',t:'다음!'},{s:'',t:'맛보기 끝 — 이어지는 장은 다음 업데이트에서'}]};
  const CHO0={yor1:[{t:'술값 내놔, 이 자식아.',heat:40,reply:[{s:'울란',t:'이번 일만 끝나면 갚는다며— 끝났잖아.'}]},{t:'요르, 정신 차려.',heat:10,reply:[{s:'울란',t:'요르!'}]},{t:'……',heat:0,reply:[{s:'울란*',t:'말이 나오지 않았다.'}]}],
    yor2:[{t:'수염이나 마저 깎고 가.',heat:30,reply:[{s:'울란',t:'그날 아침에 깎다 만 거잖아.'}]},{t:'미안하다.',heat:8,reply:[{s:'울란',t:'..미안하다.'}]},{t:'……',heat:0,reply:[{s:'울란*',t:'고개를 돌렸다.'}]}],
    yor3:[{t:'웃어. 너 원래 그렇게 웃잖아.',heat:30,reply:[{s:'울란',t:'웃으라고, 이 자식아.'}]},{t:'끝내 줄게.',heat:12,reply:[{s:'울란',t:'끝내 줄게.'}]},{t:'……',heat:0,reply:[{s:'울란*',t:'입이 말랐다.'}]}]};
  const txt=k=>(J.TXT&&Array.isArray(J.TXT[k])&&J.TXT[k].length?J.TXT[k]:TXT0[k])||[];
  const cho=k=>(J.CHO&&Array.isArray(J.CHO[k])&&J.CHO[k].length?J.CHO[k]:CHO0[k])||[];
  /* 판의 난수(mulberry32) */
  const rnd=G=>{ let t=(G.rs=(G.rs+0x6D2B79F5)>>>0); t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
  const rr=(G,a)=>a[0]+(a[1]-a[0])*rnd(G);
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const stageOf=h=>{ const S=N.heat.st; let s=0; for(let i=1;i<S.length;i++) if(h>=S[i]) s=i; return Math.min(s,S.length-2); };

  const newFight=(seed,o)=>{ o=o||{}; const G={v:1,seed:seed>>>0,rs:(seed>>>0)^0x9e3779b9,t:0,done:0,win:0,down:0,ev:[],
      u:{x:N.u.x0,face:1,st:'idle',sT:0,hitOn:0,rollCd:0,inv:0,arm:1,ear:1,sev:0,droop:0,rd:1},
      y:{x:N.yor.x0,face:-1,st:'idle',sT:.9,left:0,vol:0,backCd:1.2,vaultCd:2,fl:0,hop:0,from:0,to:0},
      arrows:[],cracks:[],heat:N.heat.start,stage:0,burn:0,knot:0,half:0,round:0,talkOk:0,cho:null,despT:0,hits:0,swings:0,burns:0,talks:0,dodges:0,retry:o.retry|0};
    G.despT=rr(G,N.desp.gap); G.stage=stageOf(G.heat); return G; };

  const ev=(G,...a)=>{ G.ev.push(a); };
  const sever=G=>{ const u=G.u,p=N.sev[Math.min(u.sev,N.sev.length-1)]; u.sev++;
    if(p==='arm') u.arm=0; else if(p==='ear') u.ear=0;
    ev(G,'sever',p,u.x);
    if(p==='down'){ u.st='down'; u.sT=0; G.down=1; G.done=1; G.talkOk=0; ev(G,'down'); return; }
    u.st='hit'; u.sT=N.u.stun; u.inv=N.u.inv; u.hitOn=0; G.y.left=0; ev(G,'line','sever_'+p,0); };   /* 맞힌 뒤에는 묶음을 끊고 화살을 챙긴다(숨 돌릴 틈) */

  /* 요르: 거리를 두고 → 시위를 당긴다(예고) → 쏜다(묶음) → 화살을 다시 챙긴다(말하기 틈) · 가까우면 물러나고, 벽에 몰리면 뛰어넘는다 */
  const yorStep=(G,dt)=>{ const y=G.y,u=G.u,Y=N.yor,dx=u.x-y.x,ad=Math.abs(dx);
    y.backCd=Math.max(0,y.backCd-dt); y.vaultCd=Math.max(0,y.vaultCd-dt); y.fl=Math.max(0,y.fl-dt); y.sT-=dt;
    if(y.st!=='back'&&y.st!=='vault') y.face=dx>=0?1:-1;
    const near=ad<Y.near&&u.st!=='down', wallB=y.face>0?y.x<40:y.x>N.W-40;
    if(y.st==='back'||y.st==='vault'){ const T=y.st==='back'?Y.back.t:Y.vault.t,k=clamp(1-y.sT/T,0,1),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2; y.x=y.from+(y.to-y.from)*e; y.hop=y.st==='vault'?Math.sin(Math.PI*k)*34:Math.sin(Math.PI*k)*6;
      if(y.sT<=0){ y.x=y.to; y.hop=0; y.st='idle'; y.sT=rr(G,Y.idle)*.6; } return; }
    /* 물러나기 · 뛰어넘기(화살을 챙기는 틈에는 하지 않는다) */
    if(near&&y.st==='idle'){
      if(!wallB&&y.backCd<=0){ y.st='back'; y.sT=Y.back.t; y.from=y.x; y.to=clamp(y.x-y.face*Y.back.d,18,N.W-18); y.backCd=Y.back.cd; ev(G,'back'); return; }
      if(wallB&&y.vaultCd<=0){ y.st='vault'; y.sT=Y.vault.t; y.from=y.x; y.to=clamp(u.x+y.face*Y.vault.d,18,N.W-18); y.vaultCd=Y.vault.cd; ev(G,'vault'); return; } }
    if(y.st==='idle'){ /* 알맞은 거리로 걸어간다 */
      if(ad<Y.far[0]&&!wallB) y.x-=y.face*Y.spd*dt; else if(ad>Y.far[1]) y.x+=y.face*Y.spd*dt; y.x=clamp(y.x,18,N.W-18);
      if(y.sT<=0){ if(y.left<=0){ y.left=Y.volley[Math.min(y.vol,Y.volley.length-1)]; } y.st='draw'; y.sT=u.ear?Y.draw:Y.draw1; ev(G,'warn',dx<0?1:-1,u.ear); } return; }
    if(y.st==='draw'){ if(y.sT<=0){ y.st='shoot'; y.sT=Y.shoot; y.left--; G.arrows.push({x:y.x+y.face*10,d:y.face,ux:u.x,passed:0}); ev(G,'shoot',y.x); } return; }
    if(y.st==='shoot'){ if(y.sT<=0){ if(y.left>0){ y.st='idle'; y.sT=rr(G,Y.idle)*.55; } else { y.vol++; y.st='reload'; y.sT=Y.reload; y.said=0; ev(G,'reload'); if(!G.knot){ G.knot=1; ev(G,'knot'); ev(G,'line','ibel_call',0); } } } return; }
    if(y.st==='reload'){ if(y.sT<=0){ y.st='idle'; y.sT=rr(G,Y.idle); } } };

  const step=(G,dt,inp)=>{ if(G.done||G.cho) { G.ev=[]; return G; } G.ev=[]; inp=inp||{}; dt=dt||1/N.hz; G.t+=dt;
    const u=G.u,y=G.y,U=N.u;
    u.rollCd=Math.max(0,u.rollCd-dt); u.inv=Math.max(0,u.inv-dt); u.droop=Math.max(0,u.droop-dt); u.sT-=dt;
    /* 울란 */
    const A=u.arm?U.atk:U.atk1;
    if(u.st==='hit'){ if(u.sT<=0){ u.st='idle'; } }
    else if(u.st==='roll'){ u.x+=u.rd*U.roll.d/U.roll.t*dt; if(u.sT<=0){ u.st='idle'; u.rollCd=U.roll.cd; } }
    else if(u.st==='atk'){ const e=A.t-u.sT; if(!u.hitOn&&e>=A.hit[0]&&e<=A.hit[1]){ const dx=(y.x-u.x)*u.face; if(dx>-4&&dx<=A.reach&&y.st!=='vault'&&y.st!=='back'){ u.hitOn=1; G.hits++; y.fl=N.yor.flinch;
          if(!G.knot) ev(G,'clang',y.x); else if(G.stage<1) ev(G,'cold',y.x);
          else { const b=N.burn.per[G.stage]; G.burn=Math.min(N.burn.max,G.burn+b); G.burns++; ev(G,'burn',b,G.stage,y.x); if(G.burns%4===1) ev(G,'line','burn_hit',G.burns>>2);
            if(!G.half&&G.burn>=N.burn.half){ G.half=1; ev(G,'line','burn_half',0); }
            if(G.burn>=N.burn.max){ G.win=1; G.done=1; ev(G,'shatter'); } } } }
      if(u.sT<=0) u.st='idle'; }
    if(u.st==='idle'||u.st==='walk'){
      const mx=clamp(+inp.mx||0,-1,1);
      if(inp.roll&&u.rollCd<=0){ u.st='roll'; u.sT=U.roll.t; u.rd=mx?Math.sign(mx):-(y.x>=u.x?1:-1); ev(G,'roll'); }
      else if(inp.atk){ u.st='atk'; u.sT=A.t; u.hitOn=0; u.face=y.x>=u.x?1:-1; G.swings++; ev(G,'swing',u.arm); }
      else if(inp.talk&&G.talkOk){ const k=N.talk.rounds[Math.min(G.round,N.talk.rounds.length-1)]; G.cho=k; G.talkOk=0; u.st='idle'; ev(G,'cho',k); return G; }
      else { u.x+=mx*U.spd*(u.droop?.75:1)*dt; u.st=mx?'walk':'idle'; u.face=y.x>=u.x?1:-1; } }
    u.x=clamp(u.x,14,N.W-14);
    /* 둘이 겹치지 않게 */
    yorStep(G,dt);
    if(Math.abs(y.x-u.x)<N.yor.gap&&y.st!=='vault'){ const s=y.x>=u.x?1:-1,m=(N.yor.gap-Math.abs(y.x-u.x))/2; y.x=clamp(y.x+s*m,18,N.W-18); u.x=clamp(u.x-s*m,14,N.W-14); }
    /* 화살: 막을 수도 벨 수도 없다. 구르기의 무적 시간만 지나간다. 지나간 자리의 바닥은 매끈하게 갈라진다 */
    for(const a of G.arrows){ a.x+=a.d*N.arrow.v*dt;
      const hitNow=Math.abs(a.x-u.x)<N.arrow.hb&&!a.passed;
      if(hitNow){ const inv=u.inv>0||(u.st==='roll'&&(U.roll.t-u.sT)>=U.roll.inv[0]&&(U.roll.t-u.sT)<=U.roll.inv[1]);
        if(inv||u.st==='down'){ a.passed=1; G.dodges++; G.cracks.push({x:u.x,t:G.t}); ev(G,'crack',u.x); ev(G,'dodge'); }
        else { a.dead=1; sever(G); if(G.done) break; } }
      if(a.x<-20||a.x>N.W+20) a.dead=1; }
    G.arrows=G.arrows.filter(a=>!a.dead); if(G.cracks.length>14) G.cracks.splice(0,G.cracks.length-14);
    if(G.done) return G;
    /* 절망: 조금씩 식히고, 가끔 생각이 끼어든다 */
    G.heat=Math.max(0,G.heat-N.heat.drain*dt); G.despT-=dt;
    if(G.despT<=0){ G.despT=rr(G,N.desp.gap); G.heat=Math.max(0,G.heat-N.desp.drop); u.droop=N.desp.droop; const L=txt('despair'); ev(G,'desp',L.length?Math.floor(rnd(G)*L.length):0); }
    if(!G.knot&&G.t>=N.burn.knotT){ G.knot=1; ev(G,'knot'); ev(G,'line','ibel_call',0); }
    const s=stageOf(G.heat); if(s!==G.stage){ ev(G,'stage',s,s>G.stage?1:-1); G.stage=s; }
    /* 말하기: 요르가 화살을 챙기는 동안 가까이 있으면 열린다(누르는 것은 서 있거나 걷는 중에만 받는다) */
    const ok=y.st==='reload'&&!y.said&&Math.abs(y.x-u.x)<=N.talk.range&&u.st!=='down'?1:0; if(ok!==G.talkOk){ G.talkOk=ok; ev(G,'talkok',ok); }
    if(G.t>=N.tmax){ G.done=1; G.down=1; ev(G,'down'); }
    return G; };

  /* 말하기 선택(틈 하나에 한 번): i번째 말을 한다. 잔열이 그 말의 heat만큼 오르고(맛보기 상한 N.heat.cap), 요르는 화살을 챙기는 틈이 조금 길어진다 */
  const say=(G,i)=>{ if(!G||!G.cho) return false; const L=cho(G.cho),c=L[i|0]; if(!c) return false; const k=G.cho; G.cho=null; G.ev=[];
    const h=Math.max(0,+c.heat||0); G.heat=Math.min(N.heat.cap,G.heat+h); G.round++; G.talks++; if(G.y.st==='reload'){ G.y.sT+=N.yor.talkExt; G.y.said=1; }
    ev(G,'reply',k,i|0,h); const s=stageOf(G.heat); if(s!==G.stage){ ev(G,'stage',s,s>G.stage?1:-1); G.stage=s; } return true; };

  /* 걸음을 돌리지 않고 판을 비교할 지문(점검용) */
  const hash=G=>{ const s=[G.t.toFixed(3),G.u.x.toFixed(2),G.y.x.toFixed(2),G.heat.toFixed(2),G.burn,G.u.sev,G.hits,G.burns,G.arrows.length,G.rs,G.win,G.down].join('|'); let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0).toString(16); };

  Object.assign(J,{N,TXT0,CHO0,txt,cho,newFight,step,say,stageOf,hash,rnd});
})(JY);
if(typeof module!=='undefined') module.exports=JY;
