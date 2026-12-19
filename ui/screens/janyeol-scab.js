/* 잔열 · 2장 검집 전투의 화면(UI.jy.scene('scab')) · 2장 · 3장 컷신의 자리(폐광 입구 mine_gate · 광차 tunnel_cart).
   셈은 game/janyeol-scab.js(JY.MODE.scab) · 대본은 game/janyeol-d2.js. 틀은 ui/screens/janyeol.js 맨 위 「장면을 붙이는 법」.
   이펙트 그림(fx_parry · fx_blunt · fx_thrust · fx_uppercut · fx_hit_spark)은 pixelfx(MIT, Patch · Hugo Duprez)를 옮겨 구운 것이다(ui/data/janyeol-spr.js).
   읽기 쉽게: 보초가 찌르기 전에 무기 끝이 하얗게 번쩍인다(jyWarn) → 그때부터 닿을 때까지가 흘리기 자리. 흘리면 멈춤 3걸음 · 쇠빛 불티,
     팔꿈치 · 찌르기 · 올려치기 · 박치기는 멈춤 5걸음. 처음 한 판(보통 · 잔불 아님)은 풀이를 한 번 해낼 때까지 그 자리만 느리게 하고 버튼을 띄운다.
   컷신 자리: 배경 그림(kit.bg)을 감싸 그 장면의 사람들을 그린다. 대본의 표시(kit.beat)와 look 자리(kit.at, sc_ 머리)도 여기서 단다. */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||!UI.jy||typeof UI.jy.scene!=='function'||typeof JY==='undefined'||!JY.MODE||!JY.MODE.scab) return;
  const kit=UI.jy.kit, M=JY.MODE.scab, SN=M.N, h=UI.h;
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const T=k=>(JY.txt&&JY.txt(k))||[];
  const ROCK=62;   /* 이벨이 숨은 바위(폐광 입구의 앞 바위) */
  const GX={A:232,B:272,P:318,E:356};
  /* 한 번 해낸 풀이(이 창을 연 동안 · 다시 하기에서도 다시 가르치지 않는다) */
  const TAUGHT={};
  /* 마지막 판의 자리(끝 컷신이 쓰러진 보초를 그 자리에 그린다) */
  let LAST=null;

  /* ════ 전투 ════ */
  let G=null, B=null, pv=null, fx=[], gl={}, hintK='', hintG='', puk=0, ibDuck=0, ibUp=0, grip=0, uDef=-9, endT=0, ended=0, said={};
  const glyphOf=()=>kit.glyph('act')+kit.glyph('move');
  const arrowK=away=>{ const mv=kit.glyph('move'), a=away<0?'←':'→'; return mv==='← →'?a:mv==='◀ ▶'?(away<0?'◀':'▶'):mv+' '+a; };
  const HINT={
    parry:()=>h`창끝이 번쩍이면 ${kit.gk('grd')} 흘리기`,
    pull:()=>{ const A=G&&G.g.find(g=>g.st==='caught'), away=A&&A.x>G.u.x?-1:1; return h`흘린 창을 ${UI.raw('<kbd class="jy-g">'+arrowK(away)+'</kbd>')} 반대로 당기기`; },
    shield:()=>h`칼이 첫 놈의 몸에 박혔다 · ${kit.gk('atk')} 어깨 너머로 찌르기`,
    stagger:()=>h`휘청인다 · ${kit.gk('atk')} 찌르기`,
    roll:()=>h`두 자루가 함께 온다 · ${kit.gk('roll')} 사이로 파고들기`,
    jab2:()=>h`한 자루씩 찌른다 · ${kit.gk('grd')} 흘리기`,
    combo:()=>h`되벤다 · 한 번 더 ${kit.gk('grd')} 흘리기`,
    panic:()=>h`겁에 질려 휘두른다 · ${kit.gk('grd')} 흘리기`,
    clamp:()=>h`${kit.gk('act')} 두 자루를 끼고 돌기`,
    look:()=>h`${kit.gk('talk')} 뒤를 돌아보기`,
    upper:()=>h`${kit.gk('atk')} 턱을 올려치기`};
  const hint=k=>{ const g=glyphOf(); if(k===hintK&&g===hintG) return; hintK=k; hintG=g; kit.hint(k&&HINT[k]?HINT[k]():''); };
  const teach=()=>G&&!G.em;
  const beatsN=()=>G&&G.em?SN.ember.beats:SN.g.beats;
  /* 지금 띄울 버튼 글: 처음 판에서 아직 해내지 못한 풀이만 */
  const hintNow=()=>{ if(!G||!teach()||ended) return '';
    const u=G.u, F=G.g.find(g=>g.id===(['A','B','P','E'][G.ph-1]));
    if(G.ph===1){ if(F.st==='caught'&&!TAUGHT.pull) return 'pull'; if(!TAUGHT.parry&&['tele','wait','walk','act'].includes(F.st)&&Math.abs(F.x-u.x)<110) return 'parry'; return ''; }
    if(G.ph===2){ const B2=G.g.find(g=>g.id==='B'); if(B2.c2&&B2.st==='tele'&&!TAUGHT.combo) return 'combo'; if(B2.st==='stuck'&&!TAUGHT.shield) return 'shield'; if(B2.st==='stagger'&&!TAUGHT.thrust) return 'stagger';
      const A=G.g.find(g=>g.id==='A'); if(A.st==='stagger'&&!TAUGHT.thrust) return 'stagger'; return ''; }
    if(G.ph===3){ if(G.clampT>0&&!TAUGHT.clamp) return 'clamp'; if(F.beat<beatsN()&&Math.abs(F.x-u.x)<120) return TAUGHT.jab2?'':'jab2'; if(!TAUGHT.roll&&['tele','wait','walk'].includes(F.st)&&Math.abs(F.x-u.x)<120) return 'roll'; return ''; }
    if(G.ph===4){ const E2=G.g.find(g=>g.id==='E'); if(E2.slashed&&!G.lookOk&&['wait','tele'].includes(E2.st)&&!TAUGHT.panic) return 'panic'; if(G.upOk&&G.endT<=0&&G.u.st!=='upper') return 'upper'; if(G.lookOk&&!G.looked&&!G.looking) return 'look'; }
    return ''; };

  /* 한 번 도는 그림 */
  const fxAdd=(n,x,y,face,fps)=>{ if(kit.has(n)) fx.push({n,x,y,face:face||1,t:0,fps:fps||14}); };
  const sparks=(x,y,n,col,sp)=>{ for(let i=0;i<n;i++){ const a=kit.rand()*Math.PI*2, s=(sp||60)*(.4+kit.rand()*.8); kit.part(x,y,Math.cos(a)*s,Math.sin(a)*s-20,.25+kit.rand()*.3,col||'#fff4d8',1); } };
  const dust=(x,n)=>{ for(let i=0;i<n;i++) kit.part(x+(kit.rand()-.5)*20,SN.floor-2,(kit.rand()-.5)*30,-kit.rand()*14,.5+kit.rand()*.4,'#8a8580',1); };
  const gx=g=>{ const p=pv&&pv.g[g.id]; return p==null?g.x:p+(g.x-p)*(G._al||1); };
  const pan=x=>clamp((x-G.u.x)/120,-1,1);
  /* 결정타 카메라(3차): 쓰러뜨리는 순간 그 자리로 다가가 느려졌다가 돌아온다(그림만 · 셈은 그대로) */
  let hitP=null, backT=0;
  kit.at('scab_hit',()=>hitP?[hitP[0],hitP[1],1]:null);
  const blow=(x,y,z,k,T,hold)=>{ if(kit.rm()) return; hitP=[x,y]; kit.cut({cut:'cam',at:'scab_hit',z,t:.12}); kit.cut({cut:'slow',k,t:T}); backT=kit.rnow+hold; };
  const blowBack=()=>{ if(backT&&kit.rnow>=backT){ backT=0; kit.cut({cut:'cam',z:1,t:.4}); } };
  const play=(key,then)=>{ kit.hint(''); hintK='-'; kit.play(key,{then:()=>{ kit.cam.look('',1); if(G) kit.cam.set(camAt()); if(then) then(); }}); };
  const camAt=()=>{ if(!G) return 200; const F=G.g.find(g=>g.id===(['A','B','P','E'][G.ph-1])); const fx2=F?F.x:G.u.x+80; return clamp(G.looking||(G.ph===4&&G.looked&&!G.upOk)?(G.u.x+ROCK)/2:(G.u.x+fx2)/2,0,SN.W); };
  const assist=()=>{ try{ const o=JSON.parse(localStorage.getItem('aetherJanyeol')||'null'); const a=o&&o.o&&o.o.as||{}; return {tele:[1,1.25,1.5][a.te|0]||1,nd:a.nd===1?1:0}; }catch(e){ return {tele:1,nd:0}; } };

  /* 사건 → 그림 · 소리 · 줄 */
  const onEv=e=>{ const u=G.u, F=SN.floor;
    switch(e.k){
      case 'line': {
        if(e.key==='c2_halt'){ const l=T('c2_halt')[0]; if(l) kit.line(l.s,l.t); kit.sfx('jyGrunt',3); }
        else if(e.key==='c2_last'){ kit.layer('beat',0,.6); play('c2_last'); }
        else if(e.key==='c2_hoe'){ play('c2_hoe',()=>{ kit.layer('beat',.6,1.2); }); }
        break; }
      case 'tele': kit.sfx(e.kind==='sword'?'jyStep':'jyStepStone'); break;
      case 'flash': { gl[e.g]=kit.now; kit.sfxPan('jyWarn',pan(e.x));
        /* 가르치기: 번쩍임부터 닿을 때까지 느리게 */
        const Pg=G.g.find(g=>g.id==='P'); if(teach()&&((e.g==='A'&&!TAUGHT.parry)||(e.g==='P'&&!TAUGHT.roll&&Pg.beat>=beatsN()))) kit.hitstop(0,e.left/.35+.12,.35);
        break; }
      case 'strike': kit.sfxPan(e.kind==='sword'?'jySweep':'jyLunge',pan(e.x)); break;
      case 'whiff': break;
      case 'dodge': kit.sfx('jyRecoil'); if(e.g==='P') TAUGHT.roll=1; break;
      case 'parry': { if(e.g==='B'&&G.g.find(g=>g.id==='B').st==='stagger') TAUGHT.combo=1; if(e.g==='P') TAUGHT.jab2=1; if(e.g==='E') TAUGHT.panic=1; kit.sfx('jyParry'); kit.hitstop(3); kit.shake(1,.12,u.face,0); kit.vib(.3,.2,60); uDef=G.t;
        fxAdd('fx_parry',e.x,F-16,u.face); sparks(e.x,F-24,9,'#fff4d8',70); TAUGHT.parry=1;
        /* 손맛 한 단: 0.1초 느려짐 · 낮은 쇳소리 · 불꽃 한 줌 더(움직임 줄이기면 느려짐 없음) */
        if(!kit.rm()) kit.cut({cut:'slow',k:.3,t:.1}); kit.sfx('jyShield'); sparks(e.x,F-24,6,'#ffb050',40); break; }
      /* 첫 보초가 찌르는 시늉만 했다(아직 아무것도 누르지 않음): 창끝이 멈추고 안내 */
      case 'feint': sparks(e.x-8,F-24,3,'#d8c8a8',20); if(e.n===2) kit.tip(UI.h`보초가 떠보고 있다 · 창끝이 번쩍이면 ${kit.gk('grd')}`,3,'c2feint'); break;
      /* 3차 새 박자: 겨누는 찌르기를 흘려 냄 · 되베기 · 한 자루씩 · 마지막 놈의 겁먹은 휘두름 */
      case 'deflect': kit.sfx('jyGrunt',1); kit.shake(1,.12,u.face,0); sparks(e.x-6,F-26,5,'#ffe9a8',50); break;
      case 'combo': gl[e.g]=kit.now; kit.sfxPan('jyWarn',pan(e.x)); kit.shake(1,.1,-u.face,0); if(teach()&&!TAUGHT.combo) kit.hitstop(0,e.T/.4+.05,.4); break;
      case 'panic': kit.sfx('jyGrunt',3); kit.shake(1,.12,0,1); break;
      case 'parry1': kit.sfx('jyParry'); fxAdd('fx_hit_spark',e.x,F-20,u.face); break;
      case 'caught': kit.sfx('jyPull'); if(teach()&&!TAUGHT.pull) kit.hitstop(0,SN.u.pull.win*G.tk/.35+.05,.35); break;
      case 'free': kit.sfx('jyGrunt',1); break;
      case 'block': if(e.g==='P') TAUGHT.jab2=1; if(e.g==='E') TAUGHT.panic=1; kit.sfx('jyBlunt'); kit.shake(1,.1,-u.face,0); sparks(e.x,SN.floor-24,4,'#c7d2e0',40); break;
      case 'shaft': kit.sfx('jyBlunt'); kit.hitstop(2); fxAdd('fx_hit_spark',e.x,F-22,u.face,18); break;
      case 'pull': kit.sfx('jyPull'); TAUGHT.pull=1; kit.shake(1,.1,-u.face,0); break;
      case 'elbow': kit.sfx('jyBlunt'); kit.sfx('jyGrunt',0); kit.hitstop(5); blow(e.x,F-24,2,.3,.7,.6); kit.shake(2,.18,u.face,0); kit.vib(.5,.4,90); fxAdd('fx_blunt',e.x,F-26,u.face); actLine('elbow'); break;
      case 'bodyshield': kit.sfx('jyBlunt'); kit.sfx('jyGrunt',0); kit.hitstop(4); kit.shake(1,.12,1,0); fxAdd('fx_hit_spark',e.x+6,F-20,-1);
        if(teach()&&!TAUGHT.shield) kit.hitstop(0,G.shieldT/.5+.05,.5); break;
      case 'yank': kit.sfx('jyGrunt',1); break;
      case 'stagger': kit.sfx('jyGrunt',1); kit.shake(1,.1,u.face,0); break;
      case 'thrust0': kit.sfx('jyReach'); break;
      case 'ko': { kit.sfx('jyGrunt',2); if(e.how==='thrust'){ kit.sfx('jyBlunt'); kit.hitstop(5); blow(e.x,F-24,2,.3,.7,.6); kit.shake(2,.18,u.face,0); kit.vib(.5,.4,90); fxAdd('fx_thrust',u.x+u.face*14,F-22,u.face); TAUGHT.thrust=1; if(G.shoulder||u.viaShield){ TAUGHT.shield=1; actLine('body'); } pukLine(); }
        if(e.how==='upper'){ kit.sfx('jyBlunt'); kit.hitstop(10); kit.shake(3,.35,0,-1); kit.vib(.7,.6,140); kit.flash(.35); blow(e.x,F-30,3,.2,1.3,1.2); kit.cut({cut:'light',c:'white',at:'scab_hit',a:.45,in:.05,hold:.25,out:1.1,r:56,rays:1}); kit.cut({cut:'music',k:'silence',t:1.6}); fxAdd('fx_uppercut',e.x-u.face*4,F-2,u.face); pukLine(); }
        break; }
      case 'roll': kit.sfx('jyStepStone'); break;
      case 'clampok': if(teach()&&!TAUGHT.clamp) kit.hitstop(0,G.clampT/.5+.05,.5); break;
      case 'clamp': kit.sfx('jyPull'); kit.sfx('jyGrunt',3); TAUGHT.clamp=1; break;
      case 'bonk': actLine('trap'); kit.sfx('jyBonk'); kit.sfx('jyGrunt',2); kit.hitstop(5); blow(e.x+4,F-28,2,.3,.8,.7); kit.shake(2,.2,0,1); kit.vib(.5,.4,90); fxAdd('fx_blunt',e.x+4,F-30,1); sparks(e.x+4,F-32,6,'#ffe9a8',40); break;
      case 'stance': kit.sfx('jyHilt',0); break;
      case 'look': kit.sfx('jyStep'); break;
      case 'nolook': kit.sfx('jyStepStone'); break;
      case 'swing': kit.sfx('jySweep'); break;
      case 'swish': break;
      case 'upper0': kit.sfx('jyReach'); break;
      case 'hilt': { kit.sfx('jyHilt'); sparks(u.x+u.face*4,SN.floor-20,2,'#e8eef2',18);
        if(e.n===1){ const L=T('c2_hilt'); if(L.length) kit.say(L); } break; }
      case 'hit': { kit.sfx('jyCold'); kit.sfx('jyThud'); kit.hitstop(4); kit.shake(2,.2,-u.face,0); kit.vib(.6,.5,120); kit.flash(.2); fxAdd('fx_hit_spark',u.x+u.face*4,SN.floor-22,-u.face);
        ibDuck=.9; const L=T('c2_hit'); if(e.pip>0&&G.hits<=L.length){ const l=L[G.hits-1]; kit.line(l.s,l.t); } break; }
      case 'down': kit.sfx('jyThud'); dust(u.x,8); kit.layer('beat',0,.4); break;
      case 'win': ibUp=1; break;
      case 'phase': if(e.n===4) kit.sfx('jyGrunt',3); break;
    } };
  /* 소설의 동작 줄: 그 동작이 처음 닿을 때 한 번씩(없으면 퍽 한 줄) */
  const actLine=k=>{ if(said['act_'+k]) return; said['act_'+k]=1; const L=T('c2_act_'+k); if(L.length) kit.say(L); else pukLine(); };
  const pukLine=()=>{ if(puk>=3) return; puk++; const l=T('c2_puk')[0]; if(l) kit.line(l.s,l.t); };

  /* 울란의 자세: [그림, 장] */
  const uPose=()=>{ const u=G.u, e=t=>t-u.sT, P=(n,i)=>[n,i];
    if(G.t<.35&&grip) return P(kit.has('ulan_s_grip')?'ulan_s_grip':'ulan_c_idle',G.t<.18?0:1);
    switch(u.st){
      case 'strike': { const k=e(SN.u.strike.t); return P('ulan_scab_strike',k<.08?0:k<.2?1:2); }
      case 'parry': { const d=G.t-uDef; if(d>=0&&d<.4) return P('ulan_c_parry',d<.1?1:2); return P('ulan_c_parry',0); }
      case 'block': return P('ulan_c_parry',0);
      case 'pull': { const k=e(SN.u.pull.t)/SN.u.pull.t; return P('ulan_scab_pull',Math.min(2,Math.floor(k*3))); }
      case 'elbow': return P('ulan_c_elbow',e(SN.u.elbow.t)<.1?0:1);
      case 'thrust': { const k=e(SN.u.thrust.t); return P('ulan_c_thrust',k<.07?0:k<.22?1:2); }
      case 'clamp': { const k=e(SN.u.clamp.t)/SN.u.clamp.t; return P('ulan_scab_clamp',Math.min(3,Math.floor(k*4))); }
      case 'hit': return P('ulan_c_hit',0);
      case 'down': return P('ulan_c_down',0);
      case 'roll': { const k=e(SN.u.roll.t)/SN.u.roll.t; return P('ulan_c_roll',Math.min(3,Math.floor(k*4))); }
      case 'hilt': return kit.has('ulan_c_hilt')?P('ulan_c_hilt',e(SN.u.hilt.t)<.3?0:1):P('ulan_c_idle',0);
      case 'upper': { const k=e(SN.u.upper.t); return P('ulan_c_upper',k<.06?0:k<.2?1:2); }
      case 'walk': return P('ulan_c_walk',Math.floor(Math.abs(u.x)/7)%4);
      case 'look': return P('ulan_c_idle',0);
      default: return P('ulan_c_idle',Math.floor(kit.now*3)%2); } };

  /* 보초의 자세: [그림, 장, 옆으로 밀기] */
  const gPose=(g,x)=>{ const sp=g.kind!=='sword', P=(n,i,d)=>[n,i,d||0], K=SN.g[g.kind];
    switch(g.st){
      case 'walk': return sp?P('guard_walk',Math.floor(Math.abs(x)/6)%4):P('guard_idle_sword',Math.floor(kit.now*2)%2);
      case 'tele': return sp?P('guard_spear_thrust',0,g.face*-(1-g.sT/g.T)*2):P('guard_sword_slash',0);
      case 'act': return sp?P('guard_spear_thrust',1):P('guard_sword_slash',1);
      case 'rec': return sp?P('guard_spear_thrust',2):P('guard_sword_slash',2);
      case 'caught': return P('guard_spear_thrust',1,(kit.now*40|0)%2?1:-1);
      case 'pulled': return P('guard_spear_thrust',1,g.face*2);
      case 'stagger': return sp?P('guard_spear_thrust',2,Math.sin(kit.now*30)*1.5):P('guard_stagger',Math.floor(kit.now*4)%2);
      case 'stuck': return P('guard_sword_slash',2,(kit.now*30|0)%2);
      case 'block': return sp?P('guard_hit',0,-g.face):P('guard_sword_slash',0,-g.face);
      case 'fall': return P('guard_fall',Math.min(3,Math.floor((1-g.sT/SN.g.fall)*4)));
      case 'down': return P('guard_down',0);
      case 'back': { const mv=pv&&Math.abs((pv.g[g.id]||x)-g.x)>.01; if(mv) return P('guard_back',Math.floor(x/5)%4); return (G.lookOk||G.upOk)&&kit.has('guard_fold')?P('guard_fold',0):P('guard_idle_sword',Math.floor(kit.now*2)%2); }
      case 'clamped': return P('guard_spear_thrust',1,g.face*-3);
      default: return sp?P('guard_idle_spear',Math.floor(kit.now*2)%2):P('guard_idle_sword',Math.floor(kit.now*2)%2); } };

  /* 번쩍임: 무기 끝에 하얀 별 */
  const glint=(X,c,x,y,age)=>{ if(age<0||age>.3) return; const k=1-age/.3, r=Math.round(2+4*k), xi=Math.round(x), yi=Math.round(y);
    c.blot(X,'255,250,235',xi,yi,8+8*k,.55*k); X.fillStyle='#ffffff'; X.fillRect(xi,yi-r,1,r*2+1); X.fillRect(xi-r,yi,r*2+1,1); X.fillStyle='#fff4d8'; X.fillRect(xi-1,yi-1,3,3); };

  const drawGuard=(X,c,g)=>{ const x=gx(g), [n,f,dx]=gPose(g,x), sx=c.sx(x)+dx, F=c.FL;
    if(g.kind==='pair'){
      if(g.st==='bonk'||g.st==='sit'){ c.put('guard_bonk',sx+4,F,1,g.st==='sit'?2:Math.min(2,Math.floor((1-g.sT/.7)*3))); return; }
      const n2=g.st==='clamped'?'guard_spear_thrust':n, back=g.st==='clamped'?g.face*6:-9*g.face;
      c.put(n2,sx+back,F-1,g.face,f); c.put(n,sx,F,g.face,f);
      const age=kit.now-(gl[g.id]||-9); if(g.st==='tele'&&age<.3){ for(const d of [0,back]){ const p=c.pt(n,'tip',f,sx+d,F-(d?1:0),g.face); if(p) glint(X,c,p[0],p[1],age); } }
      return; }
    c.put(n,sx,F,g.face,f);
    const age=kit.now-(gl[g.id]||-9); if(g.st==='tele'&&age<.3){ const p=c.pt(n,'tip',f,sx,F,g.face); if(p) glint(X,c,p[0],p[1],age); } };

  const drawIbelPeek=(X,c,dt)=>{ if(ibDuck>0) ibDuck-=dt; const up=ibUp?Math.min(4,(ibUp+=dt*8)):0, dy=ibDuck>0?6:0;
    c.put('ibel_rock',c.sx(ROCK),c.FL-27+dy-up,1,Math.floor(c.now*2)%2); };

  /* 터치 버튼: 넷째 합(돌아보기)에서만 말하기를 띄운다(좁은 화면에 다섯 개까지) */
  const PAD1=[{k:'l'},{k:'r'},{k:'roll',t:'구르기'},{k:'act',t:'흘리기'},{k:'atk',t:'검집',cls:'atk'}];
  const PAD4=[{k:'l'},{k:'r'},{k:'talk',t:'돌아보기',a:'뒤를 돌아보기'},{k:'act',t:'흘리기'},{k:'atk',t:'검집',cls:'atk'}];
  UI.jy.scene('scab',{
    pad:PAD1,
    enter(sc,S,kit2,o){ const as=assist(); G=JY.mnew('scab',o.seed,{id:sc.id||'c2_guards',tele:as.tele,nd:as.nd},S); B=null; pv=null; fx=[]; gl={}; puk=0; ibDuck=0; ibUp=0; endT=0; ended=0; said={}; uDef=-9; hintK='-'; hintG='';
      grip=o.retry?0:1; kit.cam.bounds(SN.W); kit.cam.look('',1); kit.cam.set(camAt()); kit.ibel(ROCK); kit.pips(G.pip,G.pip0); kit.layers({beat:1,band:1},.6); kit.hint(''); },
    step(dt,inp,kit2){ if(!G) return;
      if(ended){ return; }
      pv={u:G.u.x,g:{}}; for(const g of G.g) pv.g[g.id]=g.x;
      JY.mstep(G,dt,inp);
      for(const e of G.ev){ onEv(e); if(!G) return; }
      kit.pips(G.pip,G.pip0); kit.pad(G.ph===4?PAD4:PAD1); if(kit.mode==='scene') hint(hintNow());
      kit.cam.to(camAt());
      const d=JY.mdone(G);
      if(d==='down'){ ended=1; hint(''); LAST=null; const g=G; kit.play('c2_down',{then:()=>{ kit.cam.look('',1); kit.down({title:'쓰러졌다',line:'',note:'맞은 칸 '+g.pip0+'개를 다 잃었다 · 보초 다섯이 다시 선다'}); }}); }
      else if(d==='win'){ ended=1; hint(''); LAST={A:G.g[0].x,B:G.g[1].x,P:G.g[2].x,E:G.g[3].x,u:G.u.x}; POS.u=G.u.x; POS.i=ROCK; const r=M.result(G); kit.pips(null); kit.done(r); } },
    draw(X,c){ if(!G) return; G._al=c.al; blowBack();
      drawIbelPeek(X,c,c.dt||0);
      /* 쓰러진 · 앉은 보초를 먼저(뒤에) */
      const order=G.g.slice().sort((a,b)=>(['down','fall','sit','bonk'].includes(a.st)?0:1)-(['down','fall','sit','bonk'].includes(b.st)?0:1)||b.x-a.x);
      for(const g of order) drawGuard(X,c,g);
      const u=G.u, ux=pv?pv.u+(u.x-pv.u)*c.al:u.x, [n,f]=uPose();
      c.put(n,c.sx(ux),c.FL,u.st==='look'?-1:u.face,f);
      if(u.st==='hilt'&&!kit.has('ulan_c_hilt')){ const p=c.pt('ulan_c_idle','hilt',0,c.sx(ux),c.FL,u.face); if(p&&(c.now*12|0)%2) { X.fillStyle='#fff4d8'; X.fillRect(Math.round(p[0]),Math.round(p[1])-1,1,1); } }
      /* 한 번 도는 그림 */
      for(const q of fx){ q.t+=c.dt||0; const i=Math.floor(q.t*q.fps); if(i<kit.nfr(q.n)) c.put(q.n,c.sx(q.x),q.y,q.face,i); }
      fx=fx.filter(q=>Math.floor(q.t*q.fps)<kit.nfr(q.n)); },
    hud(el){ if(el.childNodes.length) el.textContent=''; },
    exit(){ G=null; B=null; fx=[]; kit.hint(''); kit.pips(null); },
    bot(){ if(!G) return {}; if(!B) B=M.bot(5,{human:0}); return B.inp(G); },
    peek(){ return G?{ph:G.ph,pip:G.pip,hits:G.hits,ust:G.u.st,ux:Math.round(G.u.x),g:G.g.map(g=>g.id+':'+g.st+':'+Math.round(g.x)),lookOk:G.lookOk,upOk:G.upOk}:null; } });

  /* ════ 컷신의 자리 ════ */
  const CS={sc:null,t0:0,b:{}};   /* 지금 컷 장면 · 시작 때 · 표시가 온 때 */
  const cutNow=c=>{ const s=kit.sc; if(!s) return null; if(s!==CS.sc){ CS.sc=s; CS.t0=c.now; CS.b={}; CS.ix=null; } return s; };
  const since=(k,c)=>CS.b[k]!=null?c.now-CS.b[k]:-1;
  const mark=k=>()=>{ CS.b[k]=kit.now; };
  const lerp=(a,b,k)=>a+(b-a)*clamp(k,0,1);
  /* 이 장면에서 울란 · 이벨이 선 자리(look 자리가 읽는다) */
  const POS={u:120,i:ROCK};

  /* 폐광 입구: c2_open(보초 다섯 · 걸어 나간다) · c2_after(쓰러진 보초 · 기도 소리 · 횃불) */
  const gate=(X,c)=>{ const s=cutNow(c); if(!s||kit.mode==='scene') return; const F=c.FL;
    const open=s.k==='card'||s.key==='c2_open', after=s.key==='c2_after'; if(!open&&!after) return;
    if(open){
      const w=since('walk_out',c), up=w<0?0:clamp((w-.7)/.5,0,1);
      /* 보초 다섯: 횃불을 쬐다가 울란이 걸어 나오면 일어선다 */
      const G5=[['A',GX.A,'spear'],['B',GX.B,'sword'],['P1',GX.P,'spear'],['P2',GX.P+9,'spear'],['E',GX.E,'sword']];
      G5.forEach(([id,x,k],i)=>{ if(up<=0||up<(i%3)*.25) c.put('guard_warm',c.sx(x),F,i%2?-1:1,Math.floor(c.now*3+i)%2);
        else c.put(k==='spear'?'guard_idle_spear':'guard_idle_sword',c.sx(x),F-(id==='P2'?1:0),-1,Math.floor(c.now*2)%2); });
      /* 울란: 이벨과 말하고 → 걸어 나간다(x 64 → 120, 1.5초) */
      const tn=since('sc_turn',c);
      if(w>=0){ const k=w/1.3; POS.u=lerp(84,120,k); c.put(k<1?'ulan_s_walk':'ulan_s_idle',c.sx(POS.u),F,1,k<1?Math.floor(c.now*8)%4:Math.floor(c.now*3)%2); }
      else { POS.u=84; c.put(tn>=0?'ulan_s_talk':'ulan_s_idle',c.sx(POS.u),F,tn>=0?-1:1,Math.floor(c.now*(tn>=0?4:3))%2); }
      /* 이벨: 곁에 있다가 바위 뒤로 */
      if(w>=0&&w>.9){ POS.i=ROCK; c.put('ibel_rock',c.sx(ROCK),F-27,1,Math.floor(c.now*2)%2); }
      else if(w>=0){ const k=w/.9; POS.i=lerp(70,ROCK,k); c.put('ibel_walk0',c.sx(POS.i),F,-1,Math.floor(c.now*8)%4); }
      else { POS.i=70; c.put('ibel_idle0',c.sx(70),F,1,Math.floor(c.now*3)%2); }
      kit.ibel(POS.i); return; }
    /* c2_after */
    const L=LAST||{A:150,B:168,P:204,E:186,u:174};
    for(const [id,x] of [['A',L.A],['B',L.B],['E',L.E]]) c.put('guard_down',c.sx(x),F,id==='A'?-1:1,0);
    c.put('guard_bonk',c.sx(L.P+4),F,1,2);
    const io=since('sc_ibel_out',c), tp=since('torch_pull',c), ii=since('sc_ibel_in',c), pu=since('prayer_up',c);
    /* 울란: 검집을 다시 허리에 · 기도 소리가 오르면 갱도를 본다 */
    POS.u=L.u; const ui=since('sc_ulan_in',c);
    const ib=CS.ix!=null?CS.ix:ROCK;
    if(ui>=0){ const T2=Math.abs(L.u-256)/40, k=T2>0?ui/T2:1; POS.u=lerp(L.u,256,k); c.put(k<1?'ulan_s_walk':'ulan_s_idle',c.sx(POS.u),F,256>=L.u?1:-1,Math.floor(c.now*(k<1?8:3))%(k<1?4:2),1-clamp((k-.85)/.15,0,1)); }
    else c.put(pu>=0?'ulan_s_idle':'ulan_c_idle',c.sx(POS.u),F,ib<POS.u?-1:1,Math.floor(c.now*3)%2);
    /* 이벨: 바위 뒤 → 울란 곁(달려온다) → 벽 횃불(212) → 갱도 안으로 */
    let ix=ROCK, n='ibel_rock', face=1, y=F-27, fr=Math.floor(c.now*2)%2, a=1;
    const go=(x0,x1,t,sp,run)=>{ const T2=Math.abs(x1-x0)/sp, k=T2>0?t/T2:1; ix=lerp(x0,x1,k); face=x1>=x0?1:-1; y=F;
      if(k<1){ n=run?'ibel_run0':'ibel_walk0'; fr=Math.floor(c.now*(run?12:8))%(run?6:4); } return k>=1; };
    const near=POS.u-26;
    if(io>=0&&go(ROCK,near,io,96,1)){ n='ibel_idle0'; fr=Math.floor(c.now*3)%2; face=1; }
    if(tp>=0&&go(near,204,tp,60,0)){ n='ibel_torch'; fr=Math.floor(c.now*6)%3; face=1; }
    if(ii>=0){ go(204,264,ii,34,0); n='ibel_walk'; fr=Math.floor(c.now*8)%4; a=1-clamp((ix-246)/18,0,1); }
    POS.i=ix; CS.ix=ix; kit.ibel(ix); if(a>0) c.put(n,c.sx(ix),y,face,fr,a); };

  /* 광차 뒤: c3_cart(숨었다가 일어선다 · 균열이 바깥으로) · intro(부탁 · 대검) · c3_end */
  const CART=168;
  const cart=(X,c)=>{ const s=cutNow(c); if(!s||kit.mode==='scene'||c.cut.big) return; const F=c.FL;
    const k=s.key, ro=since('rift_out',c), st=since('sc_stand',c);
    /* 천장의 검은 선: 굴 쪽(오른쪽)에서 바깥쪽(왼쪽)으로 */
    if(k==='c3_cart'&&ro>=0){ const head=Math.max(-40,320-ro*30), x0=Math.max(head,c.camX-2), x1=Math.min(322,c.camX+c.VW+2);
      for(let x=Math.floor(x0);x<x1;x++){ const y=Math.round(46+Math.sin(x*.19+c.now*1.6)*1.6+c.hsh(x,3)*1.4), X2=Math.round(c.sx(x));
        X.fillStyle='#030106'; X.fillRect(X2,y,1,2); X.fillStyle='#4a1d70'; X.fillRect(X2,y+2,1,1); if(c.hsh(x,9)>.93){ X.fillStyle='#030106'; X.fillRect(X2,y+3,1,2+Math.round(c.hsh(x,4)*4)); } }
      if(head>-30) c.blot(X,'120,50,200',Math.round(c.sx(head)),47,10,.45); }
    if(k==='c3_cart'&&st<0){ POS.u=CART-24; POS.i=CART-20; kit.ibel(POS.i); c.cut.ux=c.cut.uxT=POS.u; c.put('ulan_hide',c.sx(POS.u),F,1,Math.floor(c.now*2)%2); return; }
    if(k==='c3_cart'){ POS.u=CART-50; POS.i=CART-18; }
    else { POS.u=c.cut.ux!=null?Math.min(CART-40,c.cut.ux):CART-50; POS.i=CART-18; }
    c.cut.ux=c.cut.uxT=POS.u; kit.ibel(POS.i);
    /* intro: 「그거, 이리 줘.」(look company) 동안 내밀고 받는다 → 다음 look부터 울란이 대검을 든다 */
    if(k==='intro'&&c.cut.at==='company') CS.b.gave=1;
    const give=k==='intro'&&c.cut.at==='company', taken=k==='c3_end'||(k==='intro'&&(c.cut.ember||(CS.b.gave&&!give)));
    if(taken){ c.put('ulan_idle',c.sx(POS.u),F,1,Math.floor(c.now*3)%2); c.put('ibel_idle0',c.sx(POS.i),F,-1,Math.floor(c.now*3)%2); }
    else if(give){ c.put('ulan_handout',c.sx(POS.u),F,1,Math.floor(c.now*3)%2); c.put('ibel_give',c.sx(POS.i),F,-1,1); }
    else { c.put('ulan_w_broken',c.sx(POS.u),F,1,0); c.put(k==='intro'?'ibel_sit_look':'ibel_sit',c.sx(POS.i),F,-1,Math.floor(c.now*2)%2); } };

  const wrap=(id,fn)=>{ const B0=kit.bg(id)||(UI.jySpr&&UI.jySpr.bg&&UI.jySpr.bg[id]); if(!B0) return;
    kit.bg(id,{w:B0.w,light:B0.light,draw(X,c){ if(B0.draw){ const off=id==='mine_gate'&&CS.sc&&CS.sc.key==='c2_after'&&since('torch_pull',c)>=1.1;
          B0.draw(X,off?Object.assign({},c,{put:(n,x,y,...r)=>n==='torch_wall'&&Math.abs(x-c.sx(212))<1?(kit.has('torch_wall_empty')?c.put('torch_wall_empty',x,y,r[0],0):null):c.put(n,x,y,...r)}):c); } fn(X,c); },
      fore(X,c){ if(B0.fore) B0.fore(X,c); }}); };
  wrap('mine_gate',gate); wrap('tunnel_cart',cart);

  /* 대본 표시 · look 자리 */
  for(const k of ['walk_out','sc_turn','sc_ibel_out','prayer_up','torch_pull','sc_ibel_in','sc_ulan_in','rift_out','sc_stand']) kit.beat(k,mark(k));
  const B2=kit.beat;
  kit.beat('guards_warm',()=>{ CS.b.guards_warm=kit.now; kit.sfx('jyTorch'); });
  kit.beat('walk_out',()=>{ CS.b.walk_out=kit.now; kit.layer('beat',.5,2); kit.sfx('jyStep'); setTimeout(()=>kit.sfx('jyGrunt',3),900); });
  kit.beat('prayer_up',()=>{ CS.b.prayer_up=kit.now; kit.layers({pray:.8,hum:.7},3.5); });
  kit.beat('torch_pull',()=>{ CS.b.torch_pull=kit.now; setTimeout(()=>kit.sfx('jyTorch'),1100); });
  kit.beat('rift_out',()=>{ CS.b.rift_out=kit.now; kit.sfx('jyHum'); });
  const F0=()=>SN.floor;
  kit.at('sc_post',()=>[256,F0()-62,1]);
  kit.at('sc_guard',()=>G?[G.g[3].x,F0()-26,1]:[294,F0()-22,1]);
  kit.at('sc_rock',()=>[ROCK+6,F0()-16,1]);
  /* look 자리는 장면을 그리기 전에도 읽힌다(대본 첫 줄): 장면마다의 처음 자리 */
  const fresh=()=>kit.sc!==CS.sc, key=()=>kit.sc&&(kit.sc.key||kit.sc.id)||'';
  const u0=()=>{ if(G) return G.u.x; if(!fresh()) return POS.u; const k=key(); return k==='c2_open'?84:k==='c2_after'?(LAST?LAST.u:174):k==='c3_cart'?CART-24:k==='intro'||k==='c3_end'?CART-50:POS.u; };
  const i0=()=>{ if(G) return ROCK; if(!fresh()){ if(key()==='c2_after'){ if(CS.b.sc_ibel_in!=null) return 256; if(CS.b.torch_pull!=null) return 204; if(CS.b.sc_ibel_out!=null) return POS.u-26; } return POS.i; } const k=key(); return k==='c2_open'?70:k==='c2_after'?ROCK:CART-18; };
  kit.at('sc_ulan',()=>[u0(),F0()-28,1]);
  kit.at('sc_ibel',()=>[i0(),F0()-20,1]);
  kit.at('sc_tunnel',()=>kit.sc&&kit.sc.bg==='tunnel_cart'?[290,F0()-40,1]:[256,F0()-34,1]);
  kit.at('sc_cart',()=>[CART-20,F0()-18,1]);
})();
