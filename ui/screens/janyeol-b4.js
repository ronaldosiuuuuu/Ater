/* 잔열 · 4장 단원 셋(미라 · 도른 · 페이)의 그림 · 이펙트 · 조작 안내(UI.jy.boss). 셈은 game/janyeol-b4.js(JY.BOSS) · 글은 game/janyeol-d4.js.
   UI.jy.boss(id,{draw,fx,pose,hint,hintH,pad,cam,over,lights,noYoLight}): draw는 보스와 그 둘레(창끝 · 방패 물결 · 붙든 아이) · pose는 울란의 자세 · over는 어둠 위(페이의 어둠 · 우는 소리 표시 · 막대).
   예고는 셋 다 눈과 귀로 읽힌다: 미라는 창끝 반짝임(찌르기) · 바닥을 긋는 붉은 선(쓸기 = 구르기만) · 발목의 불(벨 때) · 도른은 들숨의 숨결(돌진) · 든 방패(물결) · 목덜미의 불(등이 열림) ·
   페이는 오른쪽 끝의 울음 물결(귀가 남은 쪽) · 천장의 실(가까이 가면 보인다).
   그 밖: 이야기 표시(kit.beat: mira_wake · dorn_wake · fei_dark · fei_grab · shield_fall · lift · b4_chain · b4_fei_won) · 카메라 자리(kit.at: mira · dorn · fei) · 트로피(t_drink · t_wrist · t_snore · t_warm · t_four).
   난수는 UI.rand(화면 쪽 꾸밈만). 셈 난수는 건드리지 않는다. */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||!UI.jy||typeof UI.jy.boss!=='function'||typeof JY==='undefined'||!JY.BOSS) return;
  const kit=UI.jy.kit, R=()=>UI.rand(), clamp=(v,a,b)=>v<a?a:v>b?b:v, rm=()=>!!(kit&&kit.rm&&kit.rm());
  const P={mira:150,dorn:266,fei:334}, BP=.86, MEMI={yor:0,mira:1,dorn:2,fei:3};
  const h=UI.h;

  /* ── 이 파일만의 작은 이펙트(그림 한 벌을 한 번 돌린다): 월드 x · 화면 y ── */
  let FXL=[];
  const fxPut=(n,wx,y,face,fps,al)=>{ if(FXL.length>40) FXL.shift(); FXL.push({n,wx,y,face:face||1,t0:kit.now,fps:fps||14,al:al==null?1:al}); };
  const fxDraw=c=>{ const now=c.now; FXL=FXL.filter(f=>{ const n=kit.nfr(f.n),i=Math.floor((now-f.t0)*f.fps); if(i>=n) return false; c.put(f.n,c.sx(f.wx),f.y,f.face,i,f.al); return true; }); };
  /* 반짝임(픽셀 별) */
  const star=(X,x,y,s,col)=>{ x=Math.round(x); y=Math.round(y); X.fillStyle=col||'#fff6d8'; X.fillRect(x-s,y,s*2+1,1); X.fillRect(x,y-s,1,s*2+1); if(s>2){ X.fillRect(x-1,y-1,3,3); } };
  const sparks=(wx,y,n,col,sp,up)=>{ for(let i=0;i<n;i++) kit.part(wx,y,(R()-.5)*(sp||60),-(up||10)-R()*(sp||60)*.5,.3+R()*.4,col||'#ffe0a0',R()<.5?2:1); };
  /* 어둠 속 큰 공격 예고(D11): 무기 끝 · 머리 자리에 fx_tell 한 번(짙은 테 · 어둠 위) */
  const TELLP={lunge:1,dbl:1,sure:1,slam:1,charge:1,first:1,flurry:1,jerk:1};
  let tellT=-9;
  const tellOn=(e,c)=>{ if(e&&TELLP[e.pat]) tellT=c.now; };
  const tellDraw=(X,c,x,y)=>{ const d=c.now-tellT; if(d<0||d>.5||x==null) return; const s=kit.spr('fx_tell'); if(!s) return; const fi=Math.min(s.fr.length-1,Math.floor(d*14)); kit.put('fx_tell',x,y,1,fi); };
  const ring=(X,x,y,r,col,a)=>{ X.globalAlpha=a; X.fillStyle=col; const n=Math.max(8,Math.round(r*1.6)); for(let i=0;i<n;i++){ const t=i/n*Math.PI*2; X.fillRect(Math.round(x+Math.cos(t)*r),Math.round(y+Math.sin(t)*r*.5),1,1); } X.globalAlpha=1; };
  /* 이벨이 외치는 줄 하나 · 대본 줄 하나 */
  const one=(key,i)=>{ const L=JY.txt(key); if(!L.length) return; const l=L[(i|0)%L.length]; if(l) kit.say([l],key); };
  /* 보스마다 이 판에서 센 것(화면만) */
  let jerkT=-9, V=null, cnt={}, earDone=null, sfT=-9, lastG=null, sobL=-9, sobR=-9, sobD=0, inhaleT=-9, glintT=-9, rapT=-9, shieldFallT=-9, liftT=-9, wonFei=-9;
  const fresh=G=>{ if(G!==lastG){ lastG=G; V=null; cnt={}; FXL=[]; inhaleT=glintT=rapT=sobL=sobR=tellT=-9; } };
  const earKeep=G=>{ if(G&&!G.u.ear&&earDone!==G&&kit.S){ earDone=G; kit.ear(.2,.4); } };

  /* ── 4장 트로피 · 네 판을 한 번에(S.f.b4c: 1 = 지금까지 다시 하지 않았다) ── */
  const S=()=>kit.S;
  const chainSet=v=>{ const s=S(); if(s&&s.f) s.f.b4c=v?1:0; };
  kit.beat('b4_chain',()=>{ let rec=null; try{ rec=UI.jy.record(); }catch(e){}
    let first=-1, retry=1;
    if(rec&&(!rec.o||!rec.o.boss||rec.o.boss==='yor')){ retry=rec.o&&rec.o.retry?1:0; const M=rec.w?JY.recDec2(rec.inputs):JY.recDecode(rec.inputs); for(const m of M){ if(rec.w?((m&2048)&&m<4096):((m&32)&&m<64)){ first=rec.w?m-2048:m&31; break; } } }
    /* 굳은살: 요르 판을 한 번도 쓰러지지 않고 첫 판에 이긴다(말 고르기 메뉴가 없어져 조건을 바꿨다) */
    if(rec&&!retry&&(!rec.o||!rec.o.boss||rec.o.boss==='yor')) kit.trophy('t_drink');
    chainSet(rec&&!retry); });

  /* ── 카메라 자리: 지금 판의 보스면 그 자리 · 아니면 뒤 줄의 멈춘 그림 ── */
  for(const id of ['mira','dorn','fei']) kit.at(id,()=>{ const G=lastG; if(G&&G.boss===id&&kit.mode!=='title') return [G.y.x,kit.FL-30,1]; return [P[id],kit.FL-30,BP]; });

  /* ── 컷의 표시 ── */
  kit.beat('mira_wake',()=>{ kit.sfx('jyRap'); kit.shake(1,.12,0,1); const x=kit.sx(P.mira,BP)+kit.camX; for(let i=0;i<10;i++) kit.part(x+(R()-.5)*10,kit.FL-30-R()*20,(R()-.5)*14,-6-R()*14,.8,R()<.5?'#2a1638':'#9a7ad0',1); });
  kit.beat('dorn_wake',()=>{ kit.sfx('jyShield'); kit.shake(2,.2,0,1); kit.vib(.3,.3,120); const x=kit.sx(P.dorn,BP)+kit.camX; for(let i=0;i<12;i++) kit.part(x+(R()-.5)*16,kit.FL-6,(R()-.5)*40,-R()*16,.5,'#5a4a5a',2); });
  kit.beat('fei_dark',()=>{ kit.sfx('jyTorch'); kit.flash(.2); kit.sfxPan('jyCry',.85); });
  kit.beat('fei_grab',()=>{ kit.sfx('jyCry'); kit.shake(2,.25,0,1); kit.vib(.4,.4,200); });
  kit.beat('shield_fall',()=>{ shieldFallT=kit.now; kit.sfx('jyShieldFall'); kit.shake(3,.3,0,1); kit.vib(.6,.5,300); });
  kit.beat('lift',()=>{ liftT=kit.now; kit.sfx('jyIbelStep'); const G=lastG; if(G) kit.ibel(G.u.x-10); });
  kit.beat('b4_fei_won',()=>{ wonFei=kit.now; kit.sfx('jyMem',MEMI.fei); });

  /* ── 세 페이즈(PLAY 3단계): 1 = 처음 · 2 = 매듭이 처음 타기 시작 · 3 = 매듭 절반. 넘어갈 때 짧은 컷(멈칫 0.25초 · 위아래 띠 · 페이즈 이름 1.6초) ── */
  const PHN={yor:['식은 검','한 뼘','한 손'],mira:['첫 수업','둘째 수업','마지막 수업'],dorn:['방패','등','코 고는 소리'],fei:['울음','붙들림','손잡이까지']};
  let phG=null, phI=0, phEl=null, phTm=0;
  const phShow=(id,i,c)=>{ const v=document.getElementById('jy-view'); if(!v) return; if(!phEl||!phEl.isConnected){ phEl=document.createElement('div'); phEl.className='b4ph'; phEl.setAttribute('aria-live','polite'); v.appendChild(phEl); }
    phEl.innerHTML=UI.h`<i class="b4ph-bar t"></i><i class="b4ph-bar b"></i><p class="b4ph-t"><small>${(i+1)+' / 3'}</small><b>${PHN[id][i]}</b></p>`;
    phEl.classList.remove('on'); void phEl.offsetWidth; phEl.classList.add('on'); clearTimeout(phTm); phTm=setTimeout(()=>{ if(phEl) phEl.classList.remove('on'); },rm()?900:1700);
    if(i>0){ if(c&&c.hitstop) c.hitstop(.25); kit.sfx('jyMem',MEMI[id]); kit.vib(.2,.2,80); } };
  const phEv=(e,G,c)=>{ if(!PHN[G.boss]) return; if(G!==phG){ phG=G; phI=0; setTimeout(()=>{ if(phG===G&&!G.done&&phI===0) phShow(G.boss,0,null); },2600); }
    if(e.k==='phase4'&&e.n>phI+1){ phI=e.n-1; phShow(G.boss,phI,c); } };
  UI.jy.phEv=phEv;   /* 요르는 본 화면(janyeol.js)이 그리므로 그쪽 사건 고리에서 이것을 부른다 */
  UI.on&&UI.on('fight',on=>{ if(!on&&phEl){ phEl.classList.remove('on'); } });

  /* ── 조작 버튼(터치) ── */
  const PAD={
    mira:[{k:'l',t:'◀',a:'왼쪽'},{k:'d',t:'▼',a:'낮게(아래)'},{k:'r',t:'▶',a:'오른쪽'},{k:'talk',t:'부르기',cls:'talk',id:'jy-b-talk'},{k:'roll',t:'구르기'},{k:'grd'},{k:'atk',t:'공격',cls:'atk'}],
    fei:[{k:'l',t:'◀',a:'왼쪽'},{k:'r',t:'▶',a:'오른쪽'},{k:'talk',t:'부르기',cls:'talk',id:'jy-b-talk'},{k:'roll',t:'구르기'},{k:'act',t:'안기',a:'끌어안기(누르고 있기)',cls:'atk'}]};

  /* ── 울란의 자세(공통): 낮게 베기 · 손등 맞음 · 숨 몰아쉼 · 깔림 · 붙들림 ── */
  const fr=(n,k)=>Math.floor(clamp(k,0,.999)*kit.nfr(n));
  const ulanPose=G=>{ const u=G.u;
    if(u.st==='pin') return ['ulan_pinned',null];
    if(u.st==='wriggle') return ['ulan_wriggle',fr('ulan_wriggle',1-u.sT/.32)];
    if(u.st==='gasp') return ['ulan_sag1',0];
    if(u.st==='atk'&&u.low) return ['ulan_low',fr('ulan_low',1-u.sT/JY.B4.K.low.t)];
    if(u.off>0&&(u.st==='idle'||u.st==='walk')) return ['ulan_disarm',u.off>.6?0:1];
    if(G.boss==='fei'&&G.ph&&G.ph!=='find'){ if(u.st==='hug') return ['ulan_hug',Math.floor(kit.now*2)%3]; if(u.st==='turn') return ['ulan_turn_away',null]; if(u.st==='hit') return null; return ['ulan_idle1',null]; }
    return null; };

  /* ════ 미라 ════ */
  const miraPose=y=>{ const st=y.st,a=y.act;
    if(st==='wind'||st==='sure') return a==='sweep'?['mira_sweep',0]:['mira_thrust',0];
    if(st==='pull'||st==='pause') return ['mira_thrust',0];
    if(st==='wind2') return ['mira_thrust',0];
    if(st==='strike') return a==='sweep'?['mira_sweep',y.sT>.07?1:2]:['mira_thrust',y.sT>.06?1:2];
    if(st==='rec') return a==='sweep'?['mira_sweep',2]:['mira_thrust',2];
    if(st==='rap') return ['mira_rap',y.sT>.08?0:1];
    if(st==='reset') return ['mira_reset',null];
    if(st==='hop') return ['mira_step',null];
    if(st==='walk') return [Math.abs((y.px!=null?y.x-y.px:0))>.05?'mira_step':'mira_idle',null];
    return ['mira_idle',null]; };
  UI.jy.boss('mira',{ pad:PAD.mira,
    /* 카메라(중간 거리): 울란 쪽에 무게를 두고 미라가 있는 쪽을 조금 더 비운다(배우는 싸움 · 창끝이 들어올 자리) */
    cam:G=>G.u.x*.62+G.y.x*.38,
    pose:G=>ulanPose(G),
    lights:(hole,G)=>{ if(!G.done) hole(kit.sx(G.y.x),kit.FL-28,36,.5); },
    draw(X,G,c){ fresh(G); const y=G.y; const [n,fi]=miraPose(y); y.px=y.px==null?y.x:y.px; const x=c.x,yy=c.y,f=c.face;
      c.put(n,x,yy,f,fi,c.fade);
      const kp=kit.pt(n,'knot',fi,x,yy,f), tp=kit.pt(n,'tip',fi,x,yy,f); V={x,yy,f,kp,tp};
      y.px=y.x; fxDraw(c); earKeep(G);
      return kp?{knot:kp}:null; },
    /* 예고와 틈은 어둠 위에 또렷하게 */
    over(X,G,c){ if(!V||G.done) return; const y=G.y,k=G.k||{},{x,yy,f,kp,tp}=V;
      /* 쓸기 예고: 닿는 거리만큼 바닥에 붉은 선(뒷걸음으로는 못 벗어난다 = 구르기) */
      if(y.st==='wind'&&y.act==='sweep'&&k.sweep){ const L=k.sweep.reach,p=1-clamp(y.sT/k.sweep.w,0,1),fl=!rm()&&p>.7&&Math.floor(c.now*16)%2;
        X.fillStyle='rgba(255,70,50,'+(.3+.5*p+(fl?.2:0)).toFixed(2)+')'; for(let i=8;i<L;i+=3) X.fillRect(Math.round(x+f*i),c.FL+1,2,1); X.fillRect(Math.round(x+f*L),c.FL-3,1,4); }
      /* 찌르기 예고: 창이 닿는 자리까지 가는 점선(속임수의 당김도 같은 모양) */
      if((y.st==='wind'&&y.act!=='sweep')||y.st==='pull'||y.st==='pause'||y.st==='wind2'||y.st==='sure'){ const L=(k.lunge?k.lunge.reach:64),a=y.st==='sure'?.85:.4; X.fillStyle='rgba(255,236,190,'+a+')'; for(let i=16;i<L;i+=4) X.fillRect(Math.round(x+f*i),yy-24,2,1); }
      /* 창끝의 반짝임: glint 사건부터 0.22초 */
      if(tp) tellDraw(X,c,tp[0],tp[1]);
      if(tp&&(c.now-glintT<.22||y.st==='sure')){ const s=rm()?2:3+Math.floor((c.now-glintT)*20)%2; star(X,tp[0],tp[1],s,y.st==='sure'?'#ffffff':'#fff2b0'); }
      /* 거둠: 디딘 왼 발목이 드러난다 */
      if((y.ank||y.st==='reset')&&kp){ const p=.55+.45*Math.sin(c.now*18),a=y.ank?1:.45; X.fillStyle='rgba(255,140,60,'+(.35*p*a).toFixed(2)+')'; X.fillRect(Math.round(kp[0])-5,Math.round(kp[1])-2,11,6); ring(X,kp[0],kp[1]+2,8+p*2,'#ffb070',.75*a); }
      /* 쉬는 동안 말하기 거리(바닥 불씨 점선) */
      if(y.st==='reset'&&!y.said){ const r=k.range||80,on=G.talkOk,a=on?.9:.45+(rm()?0:.15*Math.sin(c.now*6)); X.fillStyle='rgba(255,'+(on?170:120)+',60,'+a.toFixed(2)+')';
        const x0=Math.round(c.sx(y.x-r)),x1=Math.round(c.sx(y.x+r)); for(let xx=x0;xx<=x1;xx+=4) X.fillRect(xx,c.FL+1,2,1); X.fillRect(x0,c.FL-1,1,3); X.fillRect(x1,c.FL-1,1,3); } },
    fx(e,G,c){ fresh(G); phEv(e,G,c); const k=e.k,u=G.u,y=G.y;
      if(k==='tele') tellOn(e,c);
      if(k==='tele'){ if(e.pat==='sweep'){ kit.sfx('jySweep'); for(let i=0;i<6;i++) kit.part(y.x+y.face*6,c.FL-1,y.face*(10+R()*30),-R()*10,.5,'#6a5a60',2); }
        else if(e.pat==='rap'){ rapT=kit.now; }
        else if(e.pat==='sure'){ kit.hitstop(4,.5,.45); glintT=kit.now; kit.sfx('jyLunge'); }
        else if(e.pat==='flurry'){ glintT=kit.now; kit.sfx('jyLunge'); kit.shake(.8,.2,0,1); } }
      else if(k==='lesson'){ /* 절정 뒤 마지막 수업: 세 번 찌르기를 처음 꺼낸다 — 느리게 · 화면을 붉게 한 번 */ kit.cut({cut:'slow',k:.35,t:1.1}); kit.cut({cut:'light',c:'blood',a:.35,in:.08,hold:.2,out:.8}); kit.sfx('jyHeavy'); if(kit.tip) kit.tip('세 번 찌른다 · 돌아서지 않으니 몸을 굴려 등 뒤로 지난다',5,'mira_flurry'); }
      else if(k==='glint'){ glintT=kit.now; kit.sfx('jyLunge'); }
      else if(k==='lunge'){ const tp=y.x+y.face*44; fxPut('fx_thrust',tp,c.FL-24,y.face,16,.9); kit.shake(e.n?1:.6,.08,y.face,0); if(e.n){ kit.sfx('jyLunge'); sparks(tp,c.FL-24,4,'#fff2b0',30,4); } }
      else if(k==='sweep'){ fxPut('fx_thrust',y.x+y.face*36,c.FL-6,y.face,18,.8); kit.shake(.8,.1,y.face,0); for(let i=0;i<10;i++) kit.part(y.x+y.face*(20+R()*50),c.FL-1,y.face*20,-R()*18,.5,'#7a6a70',2); }
      else if(k==='ankle'&&e.on){ cnt.ank=(cnt.ank|0)+1; if(cnt.ank===1||(cnt.ank===4&&!G.burns)||(G.stage>=1&&!cnt.ankS)){ if(G.stage>=1) cnt.ankS=1; one('mira_ankle',cnt.ank===1?0:cnt.ankS?2:1); } }
      else if(k==='reset'){ if(e.on){ kit.layer('band',0,.4); cnt.rs=(cnt.rs|0)+1; if(cnt.rs===1&&kit.tip) kit.tip('미라가 창을 세워 짚을 때 가까이 가서 부를 수 있다',5,'mira_talk'); } else kit.layer('band',1,.6); }
      else if(k==='rap'){ if(e.hit){ kit.sfx('jyRap'); kit.hitstop(6,.25,.6); kit.shake(1.5,.12,y.face,0); kit.vib(.2,.5,90); fxPut('fx_parry',u.x+u.face*10,c.FL-22,u.face,18,.9); sparks(u.x+u.face*8,c.FL-24,8,'#ffffff',50,6); }
        else { kit.sfx('swing'); } }
      else if(k==='hop'){ kit.sfx('jyStepStone'); }
      else if(k==='low'){ for(let i=0;i<4;i++) kit.part(u.x+u.face*20,c.FL-1,u.face*30,-R()*8,.3,'#9a8a90',1); }
      else if(k==='burn'){ kit.layer('rift',clamp(1-G.burn/100,0,1),1); if(!rm()) fxPut('fx_hit_spark',y.x-y.face*4,c.FL-6,-y.face,16,.9); }
      else if(k==='sever'&&e.p==='breath'){ kit.sfx('jyHeavy'); kit.duck(.3,1.2); }
      else if(k==='breath'){ /* 숨 칸이 찼다 */ }
      else if(k==='gasp'){ for(let i=0;i<5;i++) kit.part(u.x+u.face*5,c.FL-36,u.face*(6+R()*8),-4-R()*6,.6,'#c8c0d0',1); }
      else if(k==='say1') one(e.key,e.i);
      else if(k==='win'){ if(!G.raps) kit.trophy('t_wrist'); if(G.retry) chainSet(0); } },
    hint:G=>{ const u=G.u,y=G.y; if(G.done) return ''; if(u.off>0||kit.now-rapT<2.5&&G.raps) return 'wrist';
      if(G.stage<1) return y.st==='reset'&&!y.said?'near':'talk'; if(G.burns<3) return 'ankle'; return ''; },
    hintH:(k,gk)=>k==='wrist'?h`손목에 힘 빼 · ${gk('atk')} 공격은 짧게 눌렀다 뗀다`:k==='near'?h`창을 세웠다 · 바닥의 불씨 안으로 붙어 ${gk('talk')} 부르기`:k==='talk'?h`검이 식어 있다 · 미라가 창을 세워 짚으면 다가가 ${gk('talk')} 부르기`
      :k==='ankle'?h`찌른 뒤 디딘 왼 발목을 벤다 · 쉬는 미라에게는 ${gk('down')}+${gk('atk')} 낮게 베기`:'' });

  /* ════ 도른 ════ */
  const dornPose=(y,G)=>{ const st=y.st;
    if(st==='walk') return ['dorn_walk',null]; if(st==='first0') return ['dorn_guard',null];
    if(st==='inhale'||st==='first') return ['dorn_inhale',null];
    if(st==='charge') return ['dorn_charge',null]; if(st==='skid') return ['dorn_charge',3]; if(st==='crec') return ['dorn_idle',null];
    if(st==='stuck') return ['dorn_stuck',null]; if(st==='turn'||st==='reel') return ['dorn_turn',fr('dorn_turn',st==='reel'?(kit.now*3)%1:1-y.sT/Math.max(.1,(G.k&&G.k.turn?G.k.turn[Math.min(G.round,2)]:.6)))];
    if(st==='rebound') return ['dorn_inhale',null]; if(st==='raise') return ['dorn_slam',0]; if(st==='srec') return ['dorn_slam',2]; if(st==='pin') return ['dorn_bash',2];
    return ['dorn_idle',null]; };
  UI.jy.boss('dorn',{
    /* 카메라(가까이): 평소엔 둘의 가운데 · 도른이 벽에 박히거나 돌아서면 그 등(목덜미)을 화면 가운데로 · 깔리면 둘을 바짝 */
    cam:G=>{ const y=G.y,u=G.u; if(y.st==='stuck'||y.st==='turn') return y.x-(y.face||1)*14; if(u.st==='pin') return (u.x+y.x)/2; return u.x*.5+y.x*.5; },
    pose:G=>ulanPose(G),
    lights:(hole,G)=>{ if(!G.done) hole(kit.sx(G.y.x),kit.FL-34,38,.5); },
    draw(X,G,c){ fresh(G); const y=G.y; const [n,fi]=dornPose(y,G),x=c.x,yy=c.y,f=c.face;
      /* 쓰러진 방패(이긴 뒤 컷) */
      if(G.win&&shieldFallT>0&&c.now-shieldFallT<30){ const i=Math.min(2,Math.floor((c.now-shieldFallT)*10)); kit.put('shield_fall',x+f*10,c.FL,f,i); }
      if(!(G.win&&shieldFallT>0&&c.now-shieldFallT>.3)) c.put(n,x,yy,f,fi,c.fade);
      /* 돌진: 흙먼지 */
      if(y.st==='charge'&&!rm()&&R()<.6) kit.part(y.x-f*8,c.FL-1,-f*(10+R()*30),-R()*12,.4,'#5a4a50',2);
      const kp=kit.pt(n,'knot',fi,x,yy,f); V={x,yy,f,kp};
      fxDraw(c); earKeep(G);
      return kp?{knot:kp}:null; },
    over(X,G,c){ if(!V||G.done) return; const y=G.y,u=G.u,k=G.k||{},{x,yy,f,kp}=V;
      /* 코 고는 들숨: 머리에서 숨결이 빨려 들어가고 고리가 좁혀진다(귀가 없어도 그림은 보인다) */
      if(y.st==='inhale'||y.st==='first'){ const T=y.st==='first'?(k.first?k.first.t:.25):(k.inhale||.9),p=1-clamp(y.sT/T,0,1),hx=x+f*4,hy=yy-54;
        for(let i=0;i<3;i++){ const r=14-((p*14+i*5)%14); ring(X,hx+f*6,hy,r,'#d8d0ff',.3+.5*p); }
        if(p>.7&&!rm()&&Math.floor(c.now*14)%2){ X.fillStyle='rgba(255,230,200,.85)'; X.fillRect(Math.round(x+f*14),yy-40,2,10); X.fillRect(Math.round(x+f*14),yy-28,2,2); } }
      tellDraw(X,c,x+f*14,yy-40);
      /* 방패를 든다: 물결이 온다 */
      if(y.st==='raise'){ const p=1-clamp(y.sT/((k.slam&&k.slam.w)||.6),0,1); X.fillStyle='rgba(170,110,255,'+(.3+.5*p).toFixed(2)+')'; for(let i=10;i<60;i+=4){ X.fillRect(Math.round(x+i),c.FL+1,2,1); X.fillRect(Math.round(x-i),c.FL+1,2,1); } }
      /* 깔림: 번갈아 누를 표시(◀ ▶ 가운데 지금 눌러야 할 쪽이 밝다) · 여섯 칸 */
      if(u.st==='pin'){ const ux=c.sx(u.x),need=G.pinLast==='l'?'r':G.pinLast==='r'?'l':'',t=G.pinFirst?1:clamp(u.sT/((k.pin&&k.pin.t)||2),0,1),by=c.FL-44;
        const arrow=(ax,dir,on)=>{ X.fillStyle=on?'#ffd27a':'rgba(200,190,220,.45)'; for(let i=0;i<5;i++) X.fillRect(Math.round(ax+dir*i),by-i,1,i*2+1); };
        const blink=!rm()&&Math.floor(c.now*8)%2; arrow(ux-12,-1,need==='l'||(!need&&blink)); arrow(ux+12,1,need==='r'||(!need&&!blink));
        const N6=(k.pin&&k.pin.n)||6; for(let i=0;i<N6;i++){ X.fillStyle=i<G.pinN?'#ffb060':'rgba(120,100,140,.7)'; X.fillRect(Math.round(ux-N6*2+i*4),by+8,3,2); }
        if(!G.pinFirst){ X.fillStyle='rgba(220,80,100,.85)'; X.fillRect(Math.round(ux-12),by+12,Math.round(24*t),1); } }
      /* 방패 물결(실이 바닥을 타고 온다) */
      for(const w of G.waves||[]){ const wx=c.sx(w.x),a=clamp(1-w.t/((k.slam&&k.slam.life)||1.3),0,1); kit.put('thread_sweep',wx-(w.d<0?32:0),c.FL-1,1,Math.floor(c.now*12)%3,.5+.5*a);
        X.fillStyle='rgba(190,130,255,'+(.7*a).toFixed(2)+')'; X.fillRect(Math.round(wx)-1,c.FL-8,2,8); }
      /* 등이 열렸다: 목덜미에 불 · 등 뒤 말하기 거리 */
      const open=y.st==='stuck'||y.st==='turn'||y.st==='reel'||y.st==='skid';
      if(open&&kp){ const p=.5+.5*Math.sin(c.now*16); ring(X,kp[0],kp[1],7+p*2,y.talked?'#8a7a9a':'#ffb070',.85); }
      if(open&&!y.said){ const r=k.range||44,on=G.talkOk,a=on?.9:.45; X.fillStyle='rgba(255,'+(on?170:120)+',60,'+a+')'; const x0=Math.round(c.sx(y.x-f*r)),x1=Math.round(c.sx(y.x));
        for(let xx=Math.min(x0,x1);xx<=Math.max(x0,x1);xx+=4) X.fillRect(xx,c.FL+1,2,1); } },
    fx(e,G,c){ fresh(G); phEv(e,G,c); const k=e.k,u=G.u,y=G.y;
      if(k==='inhale'){ inhaleT=kit.now; if(e.aud){ const p=clamp((y.x-u.x)/160,-.8,.8); kit.sfxPan('jySnore',p); kit.layer('breath',1,.2); } }
      else if(k==='tele'&&e.pat==='first'){ tellOn(e,c); kit.sfx('jyShield'); }
      else if(k==='tele'&&e.pat==='slam'){ tellOn(e,c); kit.sfx('jyShield'); }
      else if(k==='tele'&&e.pat==='charge') tellOn(e,c);
      else if(k==='charge'){ kit.sfx('jyHeavy'); kit.shake(e.reb?1.8:1,.15,y.face,0); fxPut('fx_charge',y.x,c.FL,y.face,20,.7); if(e.reb){ tellT=kit.now; if(!cnt.reb){ cnt.reb=1; kit.cut({cut:'slow',k:.4,t:.7}); if(kit.tip) kit.tip('벽을 차고 곧장 다시 돈다 · 한 번 더 구른다',4,'dorn_reb'); } } }
      else if(k==='skid'){ for(let i=0;i<10;i++) kit.part(y.x+y.face*8,c.FL-1,y.face*(10+R()*30),-R()*14,.5,'#6a5a60',2); kit.sfx('jyStepStone'); if((cnt.op=(cnt.op|0)+1)<=2&&G.stage<2) one('dorn_open',0); }
      else if(k==='stuck'){ kit.sfx('jyHeavy'); kit.shake(2.5,.25,y.face,0); kit.vib(.5,.4,200); fxPut('fx_blunt',y.x+y.face*12,c.FL-10,y.face,14,1); sparks(y.x+y.face*12,c.FL-20,12,'#d8d0c0',60,10); if((cnt.st=(cnt.st|0)+1)<=2) one('dorn_open',2); }
      else if(k==='turn'){ kit.layer('breath',.5,.6); }
      else if(k==='free'){ if(e.fail){ kit.sfx('jyHeavy'); } else { kit.sfx('dash'); kit.hitstop(3); if(!cnt.fr){ cnt.fr=1; one('dorn_wriggle',0); } else if((cnt.fr2=(cnt.fr2|0)+1)<=2) one('dorn_open',1); } }
      else if(k==='pin'){ kit.sfx('jyPin'); kit.shake(3,.3,0,1); kit.vib(.8,.6,300); for(let i=0;i<14;i++) kit.part(u.x+(R()-.5)*30,c.FL-2,(R()-.5)*50,-R()*20,.6,'#5a4a50',2); }
      else if(k==='wriggle'){ if(!e.miss){ kit.sfx('jyStepStone'); kit.shake(.6,.06,e.n%2?-1:1,0); } }
      else if(k==='slam'){ kit.sfx('jyHeavy'); kit.sfx('jyThreadDrop'); kit.shake(e.n===2?3:2,.2,0,1); if(e.n===2&&!cnt.s2){ cnt.s2=1; kit.cut({cut:'light',c:'violet',a:.3,in:.05,hold:.1,out:.6}); if(kit.tip) kit.tip('방패를 두 번 내려친다 · 첫 물결 뒤에 바로 한 번 더',4,'dorn_s2'); } kit.vib(.4,.4,150); fxPut('fx_blunt',y.x+y.face*10,c.FL-2,y.face,14,.9); }
      else if(k==='shield'){ kit.sfx('jyShield'); fxPut('fx_parry',e.x,c.FL-30,-u.face,18,e.rim?1:.8); sparks(e.x,c.FL-28,e.rim?14:6,e.rim?'#c8a0ff':'#e8e0d0',50,4); if(!e.rim&&(cnt.sh=(cnt.sh|0)+1)===2&&G.stage<1) one('dorn_open',0); }
      else if(k==='burn'){ kit.layer('rift',clamp(1-G.burn/100,0,1),1); }
      else if(k==='sever'&&e.p==='ear'){ if(kit.S) kit.ear(.2,.6); earDone=G; }
      else if(k==='say1') one(e.key,e.i);
      else if(k==='win'){ if((G.pins|0)<=1) kit.trophy('t_snore'); if(G.retry) chainSet(0); } },
    hint:G=>{ const u=G.u,y=G.y; if(G.done) return ''; if(u.st==='pin') return 'pin'; if(G.stage<1) return D_OPENH(y)&&!y.said?'near':'talk'; if(G.burns<3) return 'back'; return ''; },
    hintH:(k,gk)=>k==='pin'?h`깔렸다 · ${gk('move')} 왼쪽 · 오른쪽을 번갈아 눌러 굴러 나온다`:k==='talk'?h`검이 식어 있다 · 등 뒤로 돌아가 ${gk('talk')} 부르기 · 방패를 치면 테두리의 실이 닿는다`
      :k==='near'?h`등이 열렸다 · 바닥의 불씨 안에서 ${gk('talk')} 부르기`:k==='back'?h`앞은 방패가 다 막는다 · 돌진을 ${gk('roll')} 구르기로 지나 등 뒤에서 목덜미를 벤다`:'' });
  const D_OPENH=y=>y.st==='stuck'||y.st==='turn'||y.st==='reel'||y.st==='skid';

  /* ════ 페이 ════ 어둠 · 우는 소리 · 붙들림 */
  let dk=null, dkx=null;
  UI.jy.boss('fei',{ pad:PAD.fei, noYoLight:1,
    cam:G=>G.ph==='find'||!G.ph?G.u.x:(G.u.x+G.y.x)/2,
    pose:G=>ulanPose(G),
    draw(X,G,c){ fresh(G); const y=G.y,u=G.u,x=c.x,yy=c.y,f=c.face,ph=G.ph||'find'; let kp=null;
      if(ph==='find'){ const cry=c.now-Math.max(sobL,sobR,sobD)<.8; const n=cry?'fei_cry':'fei_crouch'; c.put(n,x,yy,f,null,c.fade); kp=kit.pt(n,'knot',null,x,yy,f);
        if(cry&&!rm()&&R()<.25) kit.part(y.x+f*3,yy-26,(R()-.5)*6,4,.6,'#9ab0ff',1); }
      else if(G.win&&wonFei>0){ const a=clamp(1-(c.now-wonFei)/1.2,0,1); if(a>0) c.put('fei_warm',x,yy,f,0,a*c.fade); }
      else { const n=u.st==='hug'?'fei_hold':u.st==='turn'?'fei_cling':'fei_grab'; kp=kit.pt(n,n==='fei_grab'?'back':'knot',null,x,yy,f)||kit.pt(n,'knot',null,x,yy,f); V={n,x,yy,f,fade:c.fade}; }
      /* 붙들린 동안: 천장에서 내려온 실이 아이의 등에 · 조임이 세면 팽팽하게 떤다 */
      if(ph!=='find'&&kp&&!G.win){ const sq=clamp((G.sq||0)/100,0,1),jit=rm()?0:sq*2*Math.sin(c.now*40); X.fillStyle='rgba(150,90,230,'+(.35+.5*sq).toFixed(2)+')';
        for(let t=0;t<1;t+=.04){ const px=kp[0]+(c.sx(206)-kp[0])*t*.25+jit*(1-t),py=kp[1]+(-20-kp[1])*t; X.fillRect(Math.round(px),Math.round(py),1,2); } }
      /* 손이 탄다 */
      if(G.handOn&&!G.done){ const hp=kit.pt('ulan_hug','hand',Math.floor(c.now*2)%3,c.sx(u.x),c.FL,u.face)||[c.sx(u.x)+u.face*12,c.FL-24]; if(!rm()&&R()<.5) kit.part(hp[0]+kit.camX,hp[1],(R()-.5)*8,-10-R()*12,.5,R()<.5?'#ffb060':'#ff6030',1);
        if(Math.floor(c.now*12)%2===0) kit.put('fx_hand_burn',hp[0],hp[1]+6,u.face,Math.floor(c.now*12)%6,.85); }
      fxDraw(c); earKeep(G);
      return kp&&G.knotOn?{knot:kp}:kp?{knot:kp}:null; },
    /* 어둠: 울란 둘레만 남긴다(빛 반경은 잔열 단계에 따라) · 그 위에 가까운 실 · 울음 표시 · 막대 */
    over(X,G,c){ if(!G||G.boss!=='fei') return; const u=G.u,k=G.k||{},W=c.VW,H=c.VH+400,ux=c.sx(u.x),st=G.stage|0;
      if(!G.win||c.now-wonFei<.4){ if(!dk||dk.width!==W||dk.height!==H){ dk=document.createElement('canvas'); dk.width=W; dk.height=H; dkx=dk.getContext('2d'); }
        dkx.globalCompositeOperation='source-over'; dkx.clearRect(0,0,W,H); dkx.fillStyle='rgba(2,1,5,.93)'; dkx.fillRect(0,0,W,H); dkx.globalCompositeOperation='destination-out';
        const rad=(G.ph==='find'?50:62)+st*8; c.blot(dkx,'0,0,0',ux,c.FL-20+200,rad,1); c.blot(dkx,'0,0,0',ux,c.FL-20+200,rad*.6,1); if(G.ph!=='find') c.blot(dkx,'0,0,0',c.sx(G.y.x),c.FL-20+200,40,.8);
        X.drawImage(dk,0,-200); }
      /* 붙든 아이는 울란의 다리 앞(어둠 위 · 울란보다 앞에) */
      if(G.ph!=='find'&&V&&V.n&&!G.win){ c.put(V.n,c.sx(G.y.x),c.FL,V.f,null,V.fade); }
      if(G.ph==='find'&&G.thr){ const T=G.t; G.thr.forEach((tx,i)=>{ const bot=(k.ty||120)+Math.sin(T*2*Math.PI/(k.swayT||2.4)+i*1.7)*(k.sway||4),sx=Math.round(c.sx(tx)),d=Math.abs(tx-u.x),a=clamp(1-(d-18)/(G.o&&G.o.retry?130:80),0,1)*.9;   /* 다시 할 때는 실이 더 멀리서 보인다(Q-05) */
          if(a<=0) return; X.fillStyle='rgba(170,120,255,'+a.toFixed(2)+')'; for(let yy=-30;yy<bot;yy+=2) X.fillRect(sx,yy,1,1); X.fillStyle='rgba(230,200,255,'+a.toFixed(2)+')'; X.fillRect(sx-1,Math.round(bot)-1,3,3);
          if(d<30){ X.fillStyle='rgba(170,120,255,'+(a*.5).toFixed(2)+')'; X.fillRect(sx-6,Math.round(bot)+1,13,1); } }); }
      /* 울음 표시: 들린 쪽 화면 끝에 물결(왼쪽 귀가 없으면 왼쪽은 없다) */
      if(G.ph==='find'){ const ed=(t0,left)=>{ const e=c.now-t0; if(e>.9) return; const a=clamp(1-e/.9,0,1),x0=left?3:W-4,dir=left?1:-1,cy=c.FL-34; X.fillStyle='rgba(160,190,255,'+(.85*a).toFixed(2)+')';
          for(let j=0;j<3;j++){ const r=4+j*4+e*10; for(let q=-r;q<=r;q+=2) X.fillRect(Math.round(x0+dir*(r-Math.abs(q)*.6)),Math.round(cy+q),1,1); } }; ed(sobR,0); ed(sobL,1);
        /* 가까이(빛 안)에서 울면 그 자리에 눈물 반짝 */
        const sl=c.now-Math.max(sobR,sobL); if(sl<.8&&Math.abs(G.y.x-u.x)<70) c.put(kit.has('fx_sob_big')?'fx_sob_big':'fx_sob',c.sx(G.y.x),c.FL-30,1,Math.min(5,Math.floor(sl*8))); }
      /* 몸부림 예고: 아이 머리 위에 예고 반짝 · 붉은 테가 좁혀진다 */
      if(G.ph==='held'&&G.jerkT>0&&!G.done){ const fx2=c.sx(G.y.x),T=(k.jerk&&k.jerk.tell)||.9,p=1-clamp(G.jerkT/T,0,1); tellDraw(X,c,fx2,c.FL-30); ring(X,fx2,c.FL-18,22-p*12,'#ff5a40',.5+.5*p); }
      /* 붙들린 동안의 막대: 실 조임(보라) · 손(주황, 손잡이까지일 때) */
      if(G.ph==='held'&&!G.done){ const bx=Math.round(ux-15),by=c.FL-62,bar=(v,yo,col,bg)=>{ X.fillStyle=bg; X.fillRect(bx-1,by+yo-1,32,4); X.fillStyle=col; X.fillRect(bx,by+yo,Math.round(30*clamp(v/100,0,1)),2); };
        if((G.sq||0)>0) bar(G.sq,0,'#b080ff','rgba(10,4,20,.8)');
        if(G.handOn||(G.hand<100&&G.stage>=3)){ const lo=G.hand<35&&!rm()&&Math.floor(c.now*8)%2; bar(G.hand,5,lo?'#ffffff':'#ff9a40','rgba(20,6,4,.8)'); }
        if(G.hug){ const p=clamp(G.burn/100,0,1); X.fillStyle='rgba(255,200,120,'+(.25+.2*Math.sin(c.now*10)).toFixed(2)+')'; X.fillRect(Math.round(ux-2-p*4),c.FL-40,Math.round(4+p*8),2); } } },
    fx(e,G,c){ fresh(G); phEv(e,G,c); const k=e.k,u=G.u,y=G.y;
      if(k==='cry'){ if(e.aud){ const p=clamp((e.x-u.x)/160,-.9,.9); kit.sfxPan('jyCry',p); if(e.x>=u.x) sobR=kit.now; else sobL=kit.now; } else sobD=kit.now; }
      else if(k==='snap'){ kit.sfx('jyThreadDrop'); fxPut('thread_drop',e.x,c.FL-30,1,12,1); }
      else if(k==='hint'){ /* 이벨의 외침은 say1이 띄운다 */ }
      else if(k==='grab'){ cnt.grab=1; kit.play('c4_fei_grab',{then:()=>{}}); }
      else if(k==='knot'){ kit.sfx('jyHeart'); }
      else if(k==='turn'){ kit.sfx('jyCry'); kit.flash(.25); kit.duck(.4,.8); cnt.turned=1; }
      else if(k==='jerk'){ if(e.on){ tellT=kit.now; jerkT=kit.now; kit.sfx('jyCry'); if(!cnt.jk){ cnt.jk=1; if(kit.tip) kit.tip('아이가 몸을 비튼다 · 그 순간만 놓았다가 다시 끌어안는다',5,'fei_jerk'); } }
        else if(e.hit){ kit.sfx('jyHand'); kit.shake(2.5,.3,0,1); kit.vib(.5,.5,200); kit.cut({cut:'flash',a:.35,c:'blood'}); sparks(u.x+u.face*10,c.FL-24,12,'#ff9a40',50,8); } else { kit.sfx('jyStepStone'); } }
      else if(k==='squeeze'){ if(e.snap){ kit.sfx('jyThreadDrop'); kit.shake(2,.2,0,1); } else kit.sfx('jyPin'); }
      else if(k==='hand'){ if(e.on){ kit.sfx('jyHand'); kit.vib(.2,.2,120); } }
      else if(k==='drop'){ kit.sfx('jyHeavy'); kit.shake(2,.2,0,1); sparks(u.x+u.face*10,c.FL-20,10,'#ff9a40',40,8); }
      else if(k==='hug'){ if(e.on){ kit.sfx('jyHeart'); kit.vib(.2,.3,80); } else if(e.lost>0){ kit.sfx('jyCold'); } }
      else if(k==='burn'){ if((cnt.hb=(cnt.hb|0)+1)%3===0) kit.sfx('jyHeart'); }
      else if(k==='nohug'){ if(kit.tip) kit.tip(e.why==='heat'?'검이 손잡이까지 달아야 끌어안을 수 있다':'끌어안으려면 등이 보일 때 가까이',4); }
      else if(k==='say1') one(e.key,e.i);
      else if(k==='win'){ if(!G.turns) kit.trophy('t_warm'); if(G.retry) chainSet(0); const s=S(); if(s&&s.f&&s.f.b4c) kit.trophy('t_four'); } },
    hint:G=>{ if(G.done) return ''; if(G.ph==='find') return G.t<14?'find':'find2'; if(G.ph==='grab') return ''; if(G.stage>=3&&G.knotOn&&G.hand>0) return G.hug?'keep':'hug'; if(G.drops&&G.stage<3) return 'again'; return G.talkOk?'talk':'stay'; },
    /* 터치에서는 행동 버튼의 이름이 「안기」다 */
    hintH:(k,gk0)=>{ const gk=a=>{ const g=String(gk0(a)); return UI.raw(a==='act'?g.replace(' data-a="act">행동<','>안기<'):g); }; return k==='find'?h`어둠 속에서 우는 소리를 따라간다 · 천장의 실은 ${gk('roll')} 구르기로 밑을 지난다`:k==='find2'?h`남은 귀는 오른쪽뿐이다 · 한쪽 끝으로 가서 소리를 오른쪽에 둔다`
      :k==='hug'?h`손잡이까지 달아올랐다 · ${gk('act')} 누르고 있기 — 끌어안아 등의 매듭을 태운다`:k==='keep'?h`놓지 않는다 · ${gk('act')} 누르고 있기`:k==='again'?h`손이 먼저 놓았다 · ${gk('talk')} 다시 말을 걸어 데운다`
      :k==='talk'?h`${gk('talk')} 부르기 · 돌아서지 않는다`:k==='stay'?h`${gk('move')} 누르지 말고 버틴다 · 누르면 돌아선다`:''; } });
})();
