/* 잔열의 셈(JY · 맛보기 판): 옆에서 보는 1대1 이야기 전투 하나 — 4장 · 굴 · 요르. 화면은 그리지 않는다(화면은 ui/screens/janyeol.js).
   대본(JY.TXT 대사 · JY.CHO 말하기 선택지)은 game/janyeol-data.js가 채운다. 없으면 아래의 짧은 대신 글(TXT0 · CHO0)을 쓴다.
   난수는 판의 씨앗(G.rs)으로 돈다: 대전 셈 난수(Math.random)를 건드리지 않는다. node로도 읽힌다(tools/janyeol_check.js).
   걸음: JY.step(G, 1/60, 입력)을 1초에 60번 부른다.
     입력 = {l,r 누르고 있음 · atkP,rollP,talkP 이 걸음에 누름}. 옛 꼴 {mx, atk, roll, talk}(atk · roll · talk = 누른 그 걸음)도 받는다.
     누른 것은 8걸음 동안 쌓아 두었다가(N.inp.buf) 움직일 수 있게 되는 첫 걸음에 쓴다. 공격의 후딜(판정이 끝난 뒤)은 구르기로 끊을 수 있다.
     말하기는 틈이 닫힌 뒤 9걸음 동안도 받는다(N.inp.talkGrace).
   장치 셋
   1. 잔열(heat): 때리거나 맞아서는 차지 않는다. 요르가 화살을 다시 챙기는 틈(reload)에 가까이 붙으면 「말하기」가 열리고(G.talkOk), 고른 말의 heat만큼 찬다.
      말한 뒤 N.heat.hold초는 식지 않는다. 절망이 조금씩 식히고(drain), 가끔 「무의미하다」 같은 생각이 끼어들어 한 번에 깎는다(desp).
      생각이 뜬 뒤 N.desp.resist초 안에 말하기를 누르면 밀어낸다(깎인 것의 절반을 돌려받고 처지지 않는다).
      단계는 N.heat.st(맛보기는 N.heat.cap까지 = 2단계 「날 절반」). 내려갈 때는 경계보다 N.heat.hys만큼 더 식어야 내려간다.
      막대용 예상: G.hb = {p: 3초 뒤 잔열, cool: 지금 단계가 식기까지 초, next: 다음 단계 문턱, hold: 남은 유예}.
   2. 약점 태우기(burn): 첫 화살 묶음이 끝나면 이벨이 매듭 자리를 부른다(G.knot). 그 뒤 잔열 1단계 이상으로 휘두른 공격이 닿을 때만 태운다. 다 태우면 이긴다.
      다시 할 때 매듭을 절반 넘게 태웠었으면(opts.burn0) 절반부터 시작한다.
   3. 단절(sev): 실 화살은 막거나 벨 수 없고 구르기로만 피한다. 맞으면 체력 대신 몸이 끊긴다: 왼팔(공격이 느려지고 짧아진다) → 왼쪽 귀(경고음이 오른쪽에서만) → 쓰러짐(다시)
   화살 쏘는 법(패턴)은 말한 횟수(G.round)마다 하나씩 늘어난다: 0 겨누기 → 1 뜸 들이기(feint) → 2 두 발(dbl) → 3 뒤로 뛰며 쏘기(jump · 뛰어넘을 때도 쏜다).
   시위 길이는 판마다 G.y.T(뜸 들이기면 더 길다). N.yor.draw1은 옛 화면을 위해 draw와 같은 값으로 남긴다(귀를 잃어도 예고 길이는 같다 · 귀 벌칙은 정보만).
   새 패턴이 열리면 다음 시위에서 꼭 그것을 쓰고 대사 roundN을 띄운다(사건 line · round).
   사건 G.ev: 칸마다 배열 [이름, 값…]이고, 같은 것을 이름 있는 칸으로도 단다(e.k · e.x …). 옛 화면은 e[0] · e[1]로, 새 화면은 e.k로 읽는다.
   도움(opts.assist): {speed 0.7~1 요르와 화살 빠르기 · tele 1~1.5 시위 길이 · talk 1~1.6 말하기 틈 · earVis 귀를 잃어도 예고 표시 · noDown 쓰러지지 않음 · desp 0.3~1 절망 세기}.
     JY.N은 건드리지 않고 판 안의 사본(G.n)만 바꾼다.
   리플레이: 걸음마다 입력을 6비트 하나로 적는다(G.rec · JY.mask). 비트 0 l · 1 r · 2 공격 · 3 구르기 · 4 말하기, 32 + i = 말하기 선택 i.
     JY.record(G) → {v:1, seed, o, inputs, hash} · JY.replay(rec) → {G, hash, ok} · JY.recEncode / JY.recDecode.
   보스 표 JY.BOSS[id] (4장의 단원 넷 · 다음 상대는 한 칸만 더한다 · game/janyeol-b4.js):
     {id, name, x0 처음 자리, ai(G,dt) 한 걸음, rounds 말하기 선택지 열쇠 목록(JY.CHO), knot:{part,dx,dy} 매듭 자리(보스 발 기준),
      sev 단절 차례(예 ['arm','ear','down'] · 이미 끊긴 곳은 건너뛴다), pats 말한 횟수마다 열리는 패턴 목록, music 전투 곡, draw 화면 그림 훅 이름(UI.jy.boss),
      고를 수 있는 훅: init(G) 판을 만든 뒤 · talkOpen(G) 말하기 틈인가(기본: 요르처럼 y.st==='reload'이고 아직 말하지 않음) ·
      hittable(G) 벨 수 있는가(기본: 요르의 뛰어넘기 · 물러나기 규칙) · onSay(G,key,i) 말한 뒤(기본: 요르의 틈 늘이기 · 다음 패턴) ·
      solid(G) 몸이 겹치지 않게 밀어내는가 · gap 밀어내는 거리 · cap 이 전투의 잔열 상한 · talkRange 말하기 거리 ·
      step(G,dt,m) 걸음을 통째로 맡는다(울란 · 잔열 · 보스 모두 · m = 11비트 mask2 + 1024 행동 누르고 있음 · 기록은 r.w = 1 · 선택 = 2048 + i · game/janyeol-b4.js)}
     대사 열쇠는 보스 이름을 앞에 붙인 것이 있으면 그것을 쓴다(예 'mira_ibel_call' → 없으면 'ibel_call').
   판 설정(newFight의 o): boss · retry · burn0 · assist · heat0(앞 장에서 이어 온 잔열) · body(이미 끊긴 곳 ['arm',…]) · cap · ember(잔불: 더 어렵게 N.ember).
     story:1 이야기 판: 칸 G.pip(N.story.pip · 잔불 pipE)을 가진다. 맞으면 B.storySev(없으면 ['graze']) 차례로 읽되 정해진 단절 말고는 'graze'(멈칫 · 무적 · 칸 하나)이고
     칸이 다 없어지면 쓰러진다(사건 pip). 요르는 storySev ['arm','graze','down'] · 이벨의 부름(ibel_call) 뒤 N.story.call초에 피할 수 없는 한 발(예고 N.story.sure초 ·
     telegraph pat 'sure' · 구르기 무적도 지나간다)로 왼팔을 잃는다(그 전에 잃었으면 쏘지 않는다) · 귀는 끊기지 않는다. 맛보기 판 · 고정 녹화는 story 없이 그대로.
     몸 칸: u.arm · u.breath · u.ear · u.leg(1 있음 · 0 끊김) · u.cut 끊긴 곳 목록 · G.lost 이 판에서 끊긴 곳.
   이야기 흐름(장 · 장면 · 저장할 상태)은 game/janyeol-story.js(JY.CH · JY.story), 장면 종류마다의 셈 표는 JY.MODE(아래 · 같은 파일의 끝). */
var JY=(typeof JY!=='undefined'&&JY)?JY:{};
(J=>{ 'use strict';
  const N={hz:60, W:400, view:320, floor:152, tmax:900,
    u:{x0:96, spd:80, w:9, roll:{t:.42,inv:[.03,.38],d:76,cd:.18}, atk:{t:.46,hit:[.16,.3],reach:44,lunge:5}, atk1:{t:.62,hit:[.24,.4],reach:38,lunge:4}, stun:.7, inv:1.7,
      /* 받아내기(K): 누른 뒤 win초 = 받아내기(완벽) · 계속 누르고 있으면 버티기(걷기 slow배 · 공격 못 함) · 헛 누름(받아낸 것 없이 손을 떼면) 다음 누름까지 cd초.
         잔열: 완벽 +perf · 버티기 brace(음수면 깎인다) · 왼팔을 잃으면 창이 armK배로 좁아진다 */
      grd:{win:.16, buf:.2, cd:.3, slow:.45, perf:8, brace:-2, armK:.7}},
    inp:{buf:8, talkGrace:9, late:.2},   /* late: 맞아 비틀거리는(hit) 마지막 0.2초에 누른 것은 버리지 않고 풀리는 첫 걸음에 쓴다 */
    yor:{x0:300, far:[110,150], near:64, spd:46, idle:[.55,.95], draw:.85, draw1:.85, burnK:2, late:1, desp:{gap:[6,9],dropK:1.4}, shoot:.28, volley:[2,3,3], reload:2.3, talkExt:1.0, gap:18,
         back:{d:58,t:.36,cd:2.2,open:.1}, vault:{d:96,t:.62,cd:3,shot:.85,p:.6,min:50}, flinch:.2,
         keep:48, cue:16/60, feint:[.3,.5], dbl:8/60, jump:{d:52,h:20},
         pats:[['aim'],['aim','feint'],['aim','feint','dbl'],['aim','feint','dbl','jump']]},
    arrow:{v:270, h:22, hb:8},   /* 3차: 255 → 270 · 태움 두 배(burnK)로 판이 짧아진 만큼 화살이 조금 빠르다(310은 빈틈없는 봇도 맞았다) */
    heat:{st:[0,30,62,90,100], names:['미지근함','검 끝 한 뼘','날 절반','손잡이까지','진짜 불꽃'], cap:89, drain:.9, start:6, hold:3, hys:4},
    desp:{gap:[10,15], drop:6, droop:1.4, resist:.6, keep:.5},
    talk:{range:70, rounds:['yor1','yor2','yor3'], rep:.5},
    burn:{max:100, per:[0,6,9,15,20], half:50, knotT:12},
    sev:['arm','ear','down'],
    /* 잔불(첫 클리어 뒤 어려움): 판 안 사본에만 곱한다 */
    ember:{speed:1.12, tele:.88, desp:1.3, talk:.85},
    /* 다리가 끊겼으면(앞 장에서): 걷기 · 구르기 거리 */
    leg:{spd:.7, roll:.75},
    /* 이야기 판(newFight의 story:1): 칸(실 자국) pip · 잔불이면 pipE · 이벨의 부름에서 정해진 한 발까지 call초 · 그 한 발의 예고 sure초 */
    story:{pip:3, pipE:2, call:2.4, sure:.5}};
  /* 대본이 아직 없을 때의 대신 글(맛보기를 끝까지 할 수 있을 만큼만) */
  const TXT0={title:[{s:'',t:'꺼져 가는 불씨 하나로 절망을 그을린다.'}],
    intro:[{cut:'cave'},{s:'',t:'횃불 수십 개가 꽂힌 굴 한가운데가 이상하게 어두웠다.'},{s:'',t:'이십 년 전의 용병단이 그날 그대로 서 있었다.'},{cut:'prayer'},{s:'',t:'쓰러진 노인의 입에서 기도가 흘러나왔다.'},{cut:'threads'},{s:'',t:'균열에서 검은 실이 뻗어 단원들에게 감겼다.'},{s:'울란*',t:'닿으면 끊긴다.'},{cut:'escape'},{s:'',t:'검이 부러졌다. 우리는 갱도로 물러났다.'},{cut:'plea'},{s:'이벨',t:'아빠의 마지막을.. 저런 식으로 마무리하게 두지만 말아 줘.'},{cut:'take_sword'},{s:'울란',t:'그거, 이리 줘.'},{cut:'ember'},{s:'울란*',t:'타올라라.'},{s:'',t:'불은 붙지 않았다. 검 끝에 잔불만 겨우 돌았다.'}],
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
  const cho=k=>{ if(J.CHO&&Array.isArray(J.CHO[k])&&J.CHO[k].length) return J.CHO[k]; if(CHO0[k]) return CHO0[k];
    /* call_<보스>: 대본에 없으면 이름 한마디(「요르.」) */
    const m=/^call_(\w+)$/.exec(k); if(m&&J.BOSS&&J.BOSS[m[1]]){ const nm=J.BOSS[m[1]].name||(m[1]==='yor'?'요르':m[1]); return [{t:nm+'.',heat:0,reply:[]}]; } return []; };
  /* 판의 난수(mulberry32) */
  const rnd=G=>{ let t=(G.rs=(G.rs+0x6D2B79F5)>>>0); t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; };
  const rr=(G,a)=>a[0]+(a[1]-a[0])*rnd(G);
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const ease=k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
  const stageOf=h=>{ const S=N.heat.st; let s=0; for(let i=1;i<S.length;i++) if(h>=S[i]) s=i; return Math.min(s,S.length-2); };
  /* 단계(내려갈 때만 hys만큼 늦게) */
  const stageH=(h,cur)=>{ let s=stageOf(h); if(s<cur&&h>=N.heat.st[cur]-N.heat.hys) s=cur; return s; };

  const B=G=>J.BOSS[G.boss]||J.BOSS.yor;
  /* 보스 이름을 붙인 대사가 있으면 그것(예 mira_ibel_call) */
  const lk=(G,k)=>{ const p=G&&G.boss&&G.boss!=='yor'?G.boss+'_'+k:''; return p&&J.TXT&&Array.isArray(J.TXT[p])&&J.TXT[p].length?p:k; };
  /* 사건: 배열 + 이름 있는 칸 */
  const ev=(G,k,a,o)=>{ const e=[k].concat(a||[]); e.k=k; if(o) for(const q in o) e[q]=o[q]; G.ev.push(e); return e; };
  const line=(G,key,i)=>{ key=lk(G,key); return ev(G,'line',[key,i|0],{key,i:i|0}); };

  /* 도움: 판 안의 수치 사본(G.n)만 바꾼다 */
  const ASSIST={speed:[.7,1], tele:[1,1.5], talk:[1,1.6], desp:[.3,1]};
  const normAssist=a=>{ if(!a||typeof a!=='object') return null; const o={}; let any=0;
    for(const k in ASSIST){ const v=+a[k]; if(Number.isFinite(v)&&v!==1){ o[k]=clamp(v,ASSIST[k][0],ASSIST[k][1]); if(o[k]!==1) any=1; else delete o[k]; } }
    if(a.earVis){ o.earVis=1; any=1; } if(a.noDown){ o.noDown=1; any=1; } return any?o:null; };
  const numsFor=(as,em)=>{ const n=JSON.parse(JSON.stringify(N)); if(em){ const E=N.ember,Y=n.yor; Y.spd*=E.speed; n.arrow.v*=E.speed; Y.idle=Y.idle.map(v=>v/E.speed); Y.draw*=E.tele; Y.reload*=E.talk; n.desp.drop*=E.desp; n.heat.drain*=E.desp; }
    if(!as) return n; const Y=n.yor;
    if(as.speed){ const s=as.speed; Y.spd*=s; n.arrow.v*=s; Y.idle=Y.idle.map(v=>v/s); Y.shoot/=s; Y.back.t/=s; Y.vault.t/=s; Y.draw/=s; Y.feint=Y.feint.map(v=>v/s); }
    if(as.tele){ Y.draw*=as.tele; }
    if(as.talk){ Y.reload*=as.talk; Y.talkExt*=as.talk; n.inp.talkGrace=Math.round(n.inp.talkGrace*as.talk); }
    if(as.desp){ n.desp.drop*=as.desp; n.heat.drain*=as.desp; }
    return n; };

  const PART=['arm','breath','ear','leg'];
  const newFight=(seed,o)=>{ o=o||{}; const as=normAssist(o.assist), boss=J.BOSS[o.boss]?o.boss:'yor', B=J.BOSS[boss], em=o.ember?1:0;
    const G={v:2,mode:'fight',seed:seed>>>0,rs:(seed>>>0)^0x9e3779b9,t:0,done:0,win:0,down:0,ev:[],boss,as,n:numsFor(as,em),
      u:{x:N.u.x0,face:1,st:'idle',sT:0,hitOn:0,rollCd:0,inv:0,arm:1,ear:1,sev:0,droop:0,rd:1,buf:null},
      y:{x:B.x0,face:-1,st:'idle',sT:.9,left:0,vol:0,backCd:1.2,vaultCd:2,fl:0,hop:0,from:0,to:0,pat:'aim',T:0,cued:0,dbl:0,vs:0,said:0},
      arrows:[],cracks:[],heat:N.heat.start,stage:0,burn:0,knot:0,half:0,round:0,talkOk:0,tg:0,cho:null,despT:0,hold:0,think:null,newPat:null,pats:{aim:1},
      hits:0,swings:0,burns:0,talks:0,dodges:0,resists:0,cancels:0,bufUsed:0,stT:[0,0,0,0],said:{},hb:null,
      retry:o.retry|0,burn0:0,pend:[],rec:[]};
    G.o={}; if(o.retry) G.o.retry=1; if(boss!=='yor') G.o.boss=boss; if(em) G.o.ember=1;
    /* 앞 장에서 끊긴 곳 · 이어 온 잔열 · 상한 */
    const body=Array.isArray(o.body)?o.body.filter(p=>PART.includes(p)):[]; if(body.length){ G.o.body=body.slice(); for(const p of body){ G.u[p]=0; } G.u.cut=body.slice(); }
    G.cap=clamp(+o.cap||+B.cap||N.heat.cap,N.heat.st[1],100); if(o.cap) G.o.cap=G.cap;
    if(Number.isFinite(+o.heat0)&&o.heat0!=null){ G.heat=clamp(+o.heat0,0,G.cap); G.o.heat0=G.heat; }
    if(!('leg' in G.u)) G.u.leg=1; if(!('breath' in G.u)) G.u.breath=1; if(o.story){ G.o.story=1; G.story=1; G.pip=G.pip0=em?N.story.pipE:N.story.pip; if(G.boss==='yor'&&!em) G.teach=1; }   /* teach: 요르 이야기 판의 첫 말이 닿기 전(0단계)에는 칸을 잃지 않는다(배우는 동안) */
    const b0=+o.burn0||0; if(b0>=N.burn.half){ G.o.burn0=b0; G.burn0=N.burn.half; G.burn=N.burn.half; G.half=1; G.knot=1; G.pend.push(['knot'],['burnHalf'],['line','retry_half']); }
    if(boss==='yor'&&N.yor.desp&&!as){ const D=N.yor.desp; G.n.desp.gap=D.gap.slice(); G.n.desp.drop*=D.dropK||1; }   /* 3차: 요르 판은 절망이 더 자주 · 세게(짧아진 판의 압박) */
    G.despT=rr(G,G.n.desp.gap); G.stage=stageOf(G.heat); if(typeof B.init==='function') B.init(G); hud(G); return G; };

  /* 막대용 예상 */
  const hud=G=>{ const H=G.n.heat,S=N.heat.st,s=G.stage,hold=Math.max(0,G.hold);
    const p=Math.max(0,G.heat-H.drain*Math.max(0,3-hold)), floor=s>0?S[s]-N.heat.hys:0;
    G.hb={p, cool:s>0?hold+Math.max(0,G.heat-floor)/Math.max(1e-6,H.drain):0, next:S[Math.min(s+1,S.length-1)], hold, floor}; };

  /* 다음에 끊길 곳: 보스의 단절 차례에서 이미 끊긴 곳(앞 장 · 이 판)을 건너뛴다 */
  const sevNext=G=>{ const L=B(G).sev||N.sev,cut=G.u.cut||[]; for(let i=G.u.sev;i<L.length;i++) if(!cut.includes(L[i])) return L[i]; return 'down'; };
  const sever=G=>{ const u=G.u; let p=sevNext(G);
    /* 이야기 판: 정해진 단절(B.storySev) 말고는 끊기지 않고 칸(G.pip)을 잃는다. 칸이 다 없어지면 쓰러짐 */
    if(G.story){ const L=B(G).storySev||['graze']; p=L[u.sev]||'graze'; if(p!=='down'&&p!=='graze'&&(u.cut||[]).includes(p)) p='graze';
      /* 정해진 단절(이야기가 정한 한 번)은 칸을 잃지 않는다(4장의 넷이 모두 같다 · c4-단원.md 1절) */
      if(G.teach&&G.stage<1&&!G.talks&&(p==='graze'||p==='down')){ p='graze'; G.taught=(G.taught|0)+1; }
      else if(G.pip!=null&&(p==='graze'||p==='down')){ G.pip--; ev(G,'pip',[G.pip],{n:G.pip}); if(G.pip<=0) p='down'; else if(p==='down') p='graze'; }
      if(p==='down'&&G.as&&G.as.noDown){ G.pip=Math.max(1,G.pip|0); p='graze'; }
      if(p==='graze'){ u.sev++; ev(G,'sever',['graze',u.x],{p:'graze',x:u.x}); ev(G,'hit',[],{x:u.x,y:N.floor-N.arrow.h,dir:0,big:2,on:'u'}); u.st='hit'; u.sT=N.u.stun; u.inv=N.u.inv; u.hitOn=0; u.buf=null; G.y.left=0; line(G,'graze',0); return; } }
    if(p==='down'&&G.as&&G.as.noDown){ ev(G,'sever',['graze',u.x],{p:'graze',x:u.x}); ev(G,'hit',[],{x:u.x,y:N.floor-N.arrow.h,dir:0,big:2,on:'u'}); u.st='hit'; u.sT=N.u.stun; u.inv=N.u.inv; u.hitOn=0; u.buf=null; G.y.left=0; return; }
    u.sev++; if(p==='arm') u.arm=0; else if(p==='ear') u.ear=0; else if(p==='leg') u.leg=0; else if(p==='breath') u.breath=0; if(p!=='down'){ (u.cut=u.cut||[]).push(p); (G.lost=G.lost||[]).push(p); }
    ev(G,'sever',[p,u.x],{p,x:u.x}); ev(G,'hit',[],{x:u.x,y:N.floor-N.arrow.h,dir:0,big:3,on:'u'});
    if(p==='down'){ u.st='down'; u.sT=0; G.down=1; G.done=1; G.talkOk=0; ev(G,'down'); return; }
    u.st='hit'; u.sT=N.u.stun; u.inv=N.u.inv; u.hitOn=0; u.buf=null; G.y.left=0; line(G,'sever_'+p,0); };   /* 맞힌 뒤에는 묶음을 끊고 화살을 챙긴다(숨 돌릴 틈) */

  const fire=(G,d,second)=>{ const y=G.y; G.arrows.push(Object.assign({x:y.x+d*10,d,ux:G.u.x,passed:0,h:N.arrow.h+(y.hop||0)},y.sure?{sure:1}:{})); y.sure=0; ev(G,'shoot',[y.x],{x:y.x,d,pat:y.pat,second:second?1:0}); };
  const atkE=G=>{ const u=G.u,A=u.arm?G.n.u.atk:G.n.u.atk1; return u.st==='atk'?{e:A.t-u.sT,A}:null; };

  /* 요르: 거리를 두고 → 시위를 당긴다(예고 · 패턴) → 쏜다(묶음) → 화살을 다시 챙긴다(말하기 틈) · 가까우면 물러나고, 벽에 몰리면 뛰어넘는다 */
  const yorStep=(G,dt)=>{ const y=G.y,u=G.u,Y=G.n.yor,dx=u.x-y.x,ad=Math.abs(dx);
    /* 이야기 판: 이벨이 매듭을 부른 뒤 피할 수 없는 한 발(왼팔) · 이미 팔을 잃었으면 쏘지 않는다 */
    if(G.story&&G.sureT!=null&&!G.sureDone){ G.sureT-=dt; if(!u.arm) G.sureDone=1; else if(G.sureT<=0&&(y.st==='idle'||y.st==='reload')){ G.sureDone=1; y.sure=1; y.pat='aim'; y.st='draw'; y.cued=0; y.T=y.sT=N.story.sure; y.left=Math.max(1,y.left); y.hop=0;
      ev(G,'telegraph',['sure'],{pat:'sure',t:y.T}); } }
    y.backCd=Math.max(0,y.backCd-dt); y.vaultCd=Math.max(0,y.vaultCd-dt); y.fl=Math.max(0,y.fl-dt); y.sT-=dt;
    if(y.st!=='back'&&y.st!=='vault') y.face=dx>=0?1:-1;
    const near=ad<Y.near&&u.st!=='down', wallB=y.face>0?y.x<40:y.x>N.W-40;
    if(y.st==='back'||y.st==='vault'){ const T=y.st==='back'?Y.back.t:Y.vault.t,k=clamp(1-y.sT/T,0,1); y.x=y.from+(y.to-y.from)*ease(k); y.hop=y.st==='vault'?Math.sin(Math.PI*k)*34:Math.sin(Math.PI*k)*6;
      if(y.st==='vault'&&y.vs){ /* 뛰어넘으며 쏘기 */
        if(!y.cued&&k>=Y.vault.shot-Y.cue/T){ y.cued=1; ev(G,'cue',[],{pat:'jump'}); }
        if(k>=Y.vault.shot){ y.vs=0; const d=u.x>=y.x?1:-1; if(Math.abs(u.x-y.x)>=Y.vault.min&&u.st!=='down'){ y.face=d; y.pat='jump'; fire(G,d); } } }
      if(y.sT<=0){ y.x=y.to; y.hop=0; y.st='idle'; y.sT=rr(G,Y.idle)*.6; } return; }
    /* 물러나기 · 뛰어넘기(울란이 휘두르는 중에는 시작하지 않는다: 이미 휘두른 칼을 지우지 않게) */
    const A=atkE(G), swinging=A&&A.e<=A.A.hit[1];
    if(near&&y.st==='idle'&&!swinging){
      if(!wallB&&y.backCd<=0){ y.st='back'; y.sT=Y.back.t; y.from=y.x; y.to=clamp(y.x-y.face*Y.back.d,18,N.W-18); y.backCd=Y.back.cd; ev(G,'back'); return; }
      if(wallB&&y.vaultCd<=0){ y.st='vault'; y.sT=Y.vault.t; y.from=y.x; y.to=clamp(u.x+y.face*Y.vault.d,18,N.W-18); y.vaultCd=Y.vault.cd; y.cued=0; y.vs=G.round>=3&&rnd(G)<Y.vault.p?1:0; ev(G,'vault',[],{shot:y.vs}); return; } }
    if(y.st==='idle'){ /* 알맞은 거리로 걸어간다 */
      if(ad<Y.far[0]&&!wallB) y.x-=y.face*Y.spd*dt; else if(ad>Y.far[1]) y.x+=y.face*Y.spd*dt; y.x=clamp(y.x,18,N.W-18);
      if(y.sT<=0){ if(y.left<=0){ y.left=Y.volley[Math.min(y.vol,Y.volley.length-1)]+(G.half?(Y.late|0):0); if(G.half&&Y.late&&!G.rage){ G.rage=1; ev(G,'rage',[],{}); } }
        const P=Y.pats[Math.min(Math.max(G.round,phFloor(G)),Y.pats.length-1)]; let pat=G.newPat||P[Math.floor(rnd(G)*P.length)];
        const room=y.face>0?y.x-Y.jump.d>18:y.x+Y.jump.d<N.W-18; if(pat==='jump'&&!room) pat=G.newPat?'jump_':'aim';
        if(pat==='jump_') pat='aim'; else if(G.newPat){ const r=['','feint','dbl','jump'].indexOf(G.newPat); ev(G,'round',[r],{n:r,pat:G.newPat}); G.newPat=null; }
        G.pats[pat]=1; y.pat=pat; y.st='draw'; y.cued=0; y.T=Y.draw+(pat==='feint'?rr(G,Y.feint):0); y.sT=y.T;
        if(pat==='jump'){ y.from=y.x; y.to=clamp(y.x-y.face*Y.jump.d,18,N.W-18); }
        const vis=u.ear||(G.as&&G.as.earVis)?1:0;
        ev(G,'warn',[dx<0?1:-1,u.ear],{side:dx<0?1:-1,ear:u.ear,vis,pat}); ev(G,'telegraph',[pat],{pat,t:y.T}); } return; }
    if(y.st==='draw'){
      if(y.pat!=='jump'&&ad<Y.keep&&u.st!=='down'){   /* 당기는 동안 너무 붙으면 뒷걸음질하고, 벽에 몰렸으면 뛰어넘으며 쏜다(코앞에서 쏘지 않게) */
        if(!wallB) y.x=clamp(y.x-y.face*Y.back.d/Y.back.t*dt,18,N.W-18);
        else if(y.vaultCd<=0&&y.sT>Y.cue){ y.left--; y.st='vault'; y.sT=Y.vault.t; y.from=y.x; y.to=clamp(u.x+y.face*Y.vault.d,18,N.W-18); y.vaultCd=Y.vault.cd; y.cued=0; y.vs=1; ev(G,'vault',[],{shot:1}); return; } }
      if(y.pat==='jump'){ const k=clamp(1-y.sT/y.T,0,1); y.x=y.from+(y.to-y.from)*ease(k); y.hop=Math.sin(Math.PI*k*.8)*Y.jump.h; }
      if(!y.cued&&y.sT<=Y.cue){ y.cued=1; ev(G,'cue',[],{pat:y.pat}); }
      if(y.sT<=0){ y.st='shoot'; y.sT=Y.shoot; y.left--; fire(G,y.face); y.dbl=y.pat==='dbl'?Y.dbl:0; } return; }
    if(y.st==='shoot'){
      if(y.pat==='jump'&&y.hop>0){ const k=clamp(1-y.sT/Y.shoot,0,1); y.hop=Math.max(0,Math.sin(Math.PI*(.8+.2*k))*Y.jump.h); }
      if(y.dbl>0){ y.dbl-=dt; if(y.dbl<=0){ y.dbl=0; fire(G,y.face,1); } }
      if(y.sT<=0){ y.hop=0; if(y.left>0){ y.st='idle'; y.sT=rr(G,Y.idle)*(G.phz>=3?.4:.55); } else { y.vol++; y.st='reload'; y.sT=Y.reload; y.said=0; { const Lh=txt(lk(G,'reload_hint')).length||1, hi=y.vol<=1?0:(y.vol-1)%Lh; ev(G,'reload',[],{i:hi,n:y.vol}); } if(!G.knot){ G.knot=1; ev(G,'knot'); line(G,'ibel_call',0); if(G.story) G.sureT=N.story.call; } } } return; }
    if(y.st==='reload'){ if(y.sT<=0){ y.st='idle'; y.sT=rr(G,Y.idle)*(G.phz>=3?.8:1); } } };

  /* 보스 표: 다음 장의 상대는 여기에 한 칸 더한다 */
  J.BOSS=Object.assign(J.BOSS||{},{yor:{id:'yor',name:'요르',phase:G=>(G.burns|0)>0||G.half?3:G.stage>=1?2:1,x0:N.yor.x0,ai:yorStep,rounds:N.talk.rounds,knot:{part:'wrist_r',dx:7,dy:-21},sev:N.sev,storySev:['arm','graze','down'],pats:N.yor.pats,music:'jyfight',draw:'yor'}});
  /* 기본 훅(요르의 규칙): 보스가 주지 않으면 이것을 쓴다 */
  const talkOpen0=G=>G.y.st==='reload'&&!G.y.said;
  const hittable0=G=>{ const y=G.y,backOpen=y.st==='back'&&(G.n.yor.back.t-y.sT)<G.n.yor.back.open; return y.st!=='vault'&&(y.st!=='back'||backOpen); };
  const onSay0=(G)=>{ const y=G.y; if(y.st!=='reload'){ y.st='reload'; y.sT=0; y.dbl=0; y.hop=0; } y.sT+=G.n.yor.talkExt; y.said=1;
    const P=B(G).pats||G.n.yor.pats, np=P[Math.min(G.round,P.length-1)].find(p=>!G.pats[p]); if(np) G.newPat=np; };
  /* 말하기 차례: 묶음(yor1 · yor2 …)은 한 판에 한 번씩만 뜬다 · 마지막 묶음(한 줄 = 원작 줄)도 한 번 · 그 뒤로는 이름을 부르는 한마디(call_<보스>)만 */
  /* 절정(peak) 칸: 그 말을 하기 전에는 잔열이 그 칸의 단계에 닿지 않는다(소설: 「한 뼘」은 술값 뒤에 한 번) */
  const peakOf=G=>{ const b=B(G),R=b&&b.rounds,k=R&&R[R.length-1],c=k&&cho(k)[0]; return c&&c.peak&&!(G.usedK&&G.usedK[k])?c:null; };
  const preCap=G=>{ const c=peakOf(G); return c?N.heat.st[Math.max(1,Math.min(4,c.stage|0))]-1:Infinity; };
  const heatUp=(G,h)=>Math.min(G.cap,Math.min(G.heat+h,Math.max(G.heat,preCap(G))));
  const roundKey=G=>{ const b=B(G); let k=b.id+(G.round+1); if(!(J.CHO&&Array.isArray(J.CHO[k])&&J.CHO[k].length)) k=b.rounds[Math.min(G.round,b.rounds.length-1)];
    if(G.usedK&&G.usedK[k]) return 'call_'+b.id; return k; };

  /* 입력 → 6비트(0 l · 1 r · 2 공격 · 3 구르기 · 4 말하기) · 받아내기는 6 누름(64) · 7 누르고 있음(128) · 32는 기록의 선택 표시 */
  const mask=inp=>{ inp=inp||{}; const hasP=('atkP' in inp)||('rollP' in inp)||('talkP' in inp);
    let mx; if(inp.mx!=null&&inp.mx!==0) mx=Math.sign(+inp.mx)||0; else mx=(inp.r?1:0)-(inp.l?1:0);
    return (mx<0?1:0)|(mx>0?2:0)|((hasP?inp.atkP:inp.atk)?4:0)|((hasP?inp.rollP:inp.roll)?8:0)|((hasP?inp.talkP:inp.talk)?16:0)|(inp.grdP?64:0)|(inp.grd?128:0); };

  const startRoll=(G,mx)=>{ const u=G.u,U=G.n.u; u.st='roll'; u.sT=U.roll.t; u.rd=mx?mx:-(G.y.x>=u.x?1:-1); u.buf=null; ev(G,'roll'); };

  /* 4장 세 페이즈(PLAY 3단계): 1 = 처음 · 2 = 매듭이 타기 시작 · 3 = 매듭 절반(페이는 찾기 · 붙들림 · 끌어안기). 페이즈마다 새 수가 열린다(패턴 바닥 floor · 처음 쓰는 수 np).
     말하기 차례(round)로도 열리고, 둘 중 높은 쪽을 쓴다. 넘어갈 때 사건 phase4 {n} */
  const PHZ={yor:{floor:[0,2,3],np:[null,'dbl','jump']},mira:{floor:[0,2,4],np:[null,'feint','flurry']},dorn:{floor:[0,1,2],np:[null,null,null]},fei:{floor:[0,0,0],np:[null,null,null]}};
  const phzOf=G=>{ const b=B(G); if(typeof b.phase==='function') return b.phase(G); return G.half?3:(G.burns|0)>0||G.burn>0?2:1; };
  const phCheck=G=>{ const P=PHZ[B(G).id]; if(!P) return; const n=phzOf(G); if(n>(G.phz|0)){ const first=!G.phz; G.phz=n; if(!first){ ev(G,'phase4',[n],{n}); const np=P.np[n-1]; if(np&&G.pats&&!G.pats[np]) G.newPat=np; } } };
  const phFloor=G=>{ const P=PHZ[B(G).id]; return P?P.floor[Math.max(0,(G.phz|1)-1)]:0; };
  const step=(G,dt,inp)=>{ G.ev=[]; if(G.done||G.cho) return G; dt=dt||1/N.hz; phCheck(G);
    /* 보스가 걸음을 통째로 맡으면(B.step · 4장 미라 · 도른 · 페이): 입력은 11비트(mask2 + 1024 행동 누르고 있음)로 적는다 */
    if(B(G).step){ const m=typeof inp==='number'?inp&(2047|GB):(mask2(inp)|(inp&&inp.act?1024:0)); if(G.rec) G.rec.push(m); B(G).step(G,dt,m); return G; }
    const m=typeof inp==='number'?inp&(31|64|128):mask(inp); if(G.rec) G.rec.push(m);
    const mx=((m&2)?1:0)-((m&1)?1:0), pA=m&4, pR=m&8; let pT=m&16;
    G.t+=dt; if(G.pend.length){ for(const p of G.pend){ if(p[0]==='line') line(G,p[1],0); else ev(G,p[0]); } G.pend=[]; }
    const u=G.u,y=G.y,U=G.n.u,Nn=G.n;
    u.rollCd=Math.max(0,u.rollCd-dt); u.inv=Math.max(0,u.inv-dt); u.droop=Math.max(0,u.droop-dt); u.sT-=dt;
    G.stT[Math.min(G.stage,3)]+=dt;
    ulan.guard(G,u,{grdP:m&64,grd:m&128},dt);
    /* 절망의 생각을 밀어낸다 */
    if(G.think&&pT){ G.heat=heatUp(G,G.think.d*Nn.desp.keep); u.droop=0; const L=txt(lk(G,'think_resist')); ev(G,'resist',[G.resists%Math.max(1,L.length)],{i:G.resists%Math.max(1,L.length)}); G.resists++; G.think=null; pT=0; }
    if(pR) u.buf={k:'roll',t:Nn.inp.buf}; else if(pA) u.buf={k:'atk',t:Nn.inp.buf}; else if(pT) u.buf={k:'talk',t:Nn.inp.buf};
    /* 울란 */
    const A=u.arm?U.atk:U.atk1;
    if(u.st==='hit'){ if(u.sT<=0){ u.st='idle'; } }
    else if(u.st==='roll'){ u.x+=u.rd*U.roll.d/U.roll.t*(u.leg===0?N.leg.roll:1)*dt; if(u.sT<=0){ u.st='idle'; u.rollCd=U.roll.cd; } }
    else if(u.st==='atk'){ const e=A.t-u.sT;
      if(e>=A.hit[0]&&e<=A.hit[1]) u.x+=u.face*A.lunge/(A.hit[1]-A.hit[0])*dt;   /* 무게 실은 한 걸음 */
      if(!u.hitOn&&e>=A.hit[0]&&e<=A.hit[1]){ const dx=(y.x-u.x)*u.face; if(dx>-4&&dx<=A.reach&&(B(G).hittable||hittable0)(G)){ u.hitOn=1; G.hits++; y.fl=Nn.yor.flinch;
          const hx=y.x+y.face*B(G).knot.dx, hy=N.floor+B(G).knot.dy;
          if(!G.knot){ ev(G,'clang',[y.x],{x:y.x}); ev(G,'hit',[],{x:hx,y:hy,dir:u.face,big:0,on:'y'}); }
          else if(G.stage<1){ ev(G,'cold',[y.x],{x:y.x}); ev(G,'hit',[],{x:hx,y:hy,dir:u.face,big:0,on:'y'}); }
          else { const b=N.burn.per[G.stage]*(B(G).id==='yor'?(Nn.yor.burnK||1):1); G.burn=Math.min(N.burn.max,G.burn+b); G.burns++; ev(G,'burn',[b,G.stage,y.x],{amt:b,s:G.stage,x:y.x}); ev(G,'hit',[],{x:hx,y:hy,dir:u.face,big:G.burn>=N.burn.max?3:G.stage,on:'y'}); if(G.burns%4===1) line(G,'burn_hit',G.burns>>2);
            if(!G.half&&G.burn>=N.burn.half){ G.half=1; line(G,'burn_half',0); ev(G,'burnHalf'); }
            if(G.burn>=N.burn.max){ G.win=1; G.done=1; ev(G,'shatter'); ev(G,'win'); } } } }
      if(u.buf&&u.buf.k==='roll'&&e>A.hit[1]&&u.rollCd<=0){ G.cancels++; ev(G,'cancel'); startRoll(G,mx); }   /* 후딜은 구르기로 끊는다 */
      else if(u.sT<=0) u.st='idle'; }
    if(G.done) return G;
    if(u.st==='idle'||u.st==='walk'){ const b=u.buf&&u.buf.k, used=u.buf&&(u.buf.t<Nn.inp.buf||u.buf.held);
      const canTalk=(G.talkOk||G.tg>0)&&!y.said&&u.st!=='down';   /* y.said: 보스 훅도 말한 뒤 이 칸을 1로 둔다 */
      if(b==='roll'&&u.rollCd<=0){ if(used) G.bufUsed++; startRoll(G,mx); }
      else if(b==='atk'){ if(used) G.bufUsed++; u.buf=null; u.st='atk'; u.sT=A.t; u.hitOn=0; u.face=y.x>=u.x?1:-1; G.swings++; ev(G,'swing',[u.arm],{arm:u.arm}); }
      else if(b==='talk'&&canTalk){ const k=roundKey(G); u.buf=null; G.talkOk=0; G.tg=0; u.st='idle'; autoTalk(G,k); return G; }
      else { u.x+=mx*U.spd*(u.droop?.75:1)*(u.leg===0?N.leg.spd:1)*ulan.walkK(u,Nn)*dt; u.st=mx?'walk':'idle'; u.face=y.x>=u.x?1:-1; } }
    if(u.buf){ if(J.ulan.keepBuf(u,Nn)) u.buf.held=1; else if(--u.buf.t<=0) u.buf=null; }
    u.x=clamp(u.x,14,N.W-14);
    B(G).ai(G,dt);
    /* 둘이 겹치지 않게 */
    const gap=B(G).gap||Nn.yor.gap; if(Math.abs(y.x-u.x)<gap&&(B(G).solid?B(G).solid(G):y.st!=='vault')){ const s=y.x>=u.x?1:-1,mm=(gap-Math.abs(y.x-u.x))/2; y.x=clamp(y.x+s*mm,18,N.W-18); u.x=clamp(u.x-s*mm,14,N.W-14); }
    /* 화살: 막을 수도 벨 수도 없다. 구르기의 무적 시간만 지나간다. 지나간 자리의 바닥은 매끈하게 갈라진다 */
    for(const a of G.arrows){ a.x+=a.d*Nn.arrow.v*dt;
      const hitNow=Math.abs(a.x-u.x)<N.arrow.hb&&!a.passed;
      if(hitNow){ const inv=!a.sure&&u.inv>0||!a.sure&&(u.st==='roll'&&(U.roll.t-u.sT)>=U.roll.inv[0]&&(U.roll.t-u.sT)<=U.roll.inv[1]);
        if(inv||u.st==='down'){ a.passed=1; G.dodges++; G.cracks.push({x:u.x,t:G.t}); ev(G,'crack',[u.x],{x:u.x}); ev(G,'dodge'); }
        else if(!a.sure&&ulan.guarding(u)&&G.stage>=1){ a.dead=1; ulan.took(G,u,{x:a.x,d:a.d,burn:1}); }   /* 달군 날은 실 화살을 태운다(식은 검으로 받으면 잘린다 · 소설 3장) */
        else { if(ulan.guarding(u)) ev(G,'guardCut',[u.x],{x:u.x}); a.dead=1; sever(G); if(G.done) break; } }
      if(a.x<-20||a.x>N.W+20) a.dead=1; }
    G.arrows=G.arrows.filter(a=>!a.dead); if(G.cracks.length>14) G.cracks.splice(0,G.cracks.length-14);
    if(G.done) return G;
    /* 절망: 말한 뒤 hold초는 쉬고, 그 뒤 조금씩 식히고, 가끔 생각이 끼어든다 */
    if(G.think){ G.think.t-=dt; if(G.think.t<=0) G.think=null; }
    if(G.hold>0) G.hold=Math.max(0,G.hold-dt);
    else { G.heat=Math.max(0,G.heat-(peakOf(G)?0:Nn.heat.drain)*dt); G.despT-=dt;   /* 절정 앞에는 식지 않는다: 한 말이 쌓인다 */
      if(G.despT<=0){ G.despT=rr(G,Nn.desp.gap); const d=Math.min(G.heat,Nn.desp.drop); G.heat-=d; u.droop=Nn.desp.droop; const L=txt(lk(G,'despair')),i=L.length?Math.floor(rnd(G)*L.length):0;
        ev(G,'desp',[i],{i}); G.think={t:Nn.desp.resist,d}; ev(G,'thinkTalk',[],{t:Nn.desp.resist}); } }
    if(!G.knot&&G.t>=N.burn.knotT){ G.knot=1; ev(G,'knot'); line(G,'ibel_call',0); if(G.story) G.sureT=N.story.call; }
    const s=stageH(G.heat,G.stage); if(s!==G.stage){ ev(G,'stage',[s,s>G.stage?1:-1],{s,dir:s>G.stage?1:-1}); G.stage=s; }
    /* 말하기: 요르가 화살을 챙기는 동안 가까이 있으면 열린다(누르는 것은 서 있거나 걷는 중에만 받는다 · 닫힌 뒤 조금 더 받는다) */
    const ok=(B(G).talkOpen||talkOpen0)(G)&&Math.abs(y.x-u.x)<=(B(G).talkRange||Nn.talk.range)&&u.st!=='down'?1:0; if(ok!==G.talkOk){ G.talkOk=ok; ev(G,'talkok',[ok],{on:ok}); }
    if(ok) G.tg=Nn.inp.talkGrace; else if(G.tg>0) G.tg--;
    hud(G);
    if(G.t>=N.tmax){ G.done=1; G.down=1; ev(G,'down'); }
    return G; };

  /* 말하기 선택(틈 하나에 한 번): i번째 말을 한다. 잔열이 그 말의 heat만큼 오르고(같은 말을 또 하면 절반 · 맛보기 상한 N.heat.cap), 요르는 화살을 챙기는 틈이 조금 길어진다.
     말한 뒤 hold초는 식지 않는다. 말한 횟수가 늘면 요르의 새 패턴이 열린다 */
  /* 4장 부르기(PLAY 3단계): 고르는 창 없이 그 차례의 첫 줄(원작의 말 · 가장 뜨거운 말)을 울란이 저절로 한다. 기록에는 남기지 않는다(걸음 입력만으로 다시 된다) */
  const autoTalk=(G,k)=>{ G.cho=k; ev(G,'autoTalk',[k],{key:k}); say(G,0,1); };
  const say=(G,i,auto)=>{ if(!G||!G.cho) return false; const L=cho(G.cho),c=L[i|0]; if(!c) return false; const k=G.cho; G.cho=null; if(!auto){ G.ev=[]; if(G.rec) G.rec.push((B(G).step?CH0:32)+(i|0)); }
    const id=k+':'+(i|0); let h=Math.max(0,+c.heat||0); if(G.said[id]) h*=N.talk.rep; G.said[id]=1; (G.usedK=G.usedK||{})[k]=1; if(!(+c.heat>0)&&!/^call_/.test(k)) G.swallow=(G.swallow|0)+1;
    /* 이름 부르기: 원작 줄(마지막 묶음)을 다시 한 것과 같은 열(겹친 말은 rep배) */
    if(/^call_/.test(k)){ const b=B(G), last=cho(b.rounds[b.rounds.length-1])[0]; h=Math.max(0,+(last&&last.heat)||0)*N.talk.rep; }
    if(c.peak){ const st=Math.max(0,Math.min(3,c.stage|0)); G.heat=Math.min(G.cap,N.heat.st[st+1]-1,Math.max(G.heat+h,N.heat.st[st]+1)); } else G.heat=heatUp(G,h); G.round++; G.talks++; G.hold=G.n.heat.hold; G.u.buf=null; G.tg=0; G.think=null;
    (B(G).onSay||onSay0)(G,k,i|0); G.y.said=1;
    ev(G,'reply',[k,i|0,h],{key:k,i:i|0,heat:h}); const s=stageH(G.heat,G.stage); if(s!==G.stage){ ev(G,'stage',[s,s>G.stage?1:-1],{s,dir:s>G.stage?1:-1}); G.stage=s; } hud(G); return true; };

  /* 걸음을 돌리지 않고 판을 비교할 지문(점검용) */
  const hash=G=>{ const s=[G.t.toFixed(3),G.u.x.toFixed(2),G.y.x.toFixed(2),G.heat.toFixed(2),G.burn,G.u.sev,G.hits,G.burns,G.arrows.length,G.rs,G.win,G.down,G.stage,G.talks,G.resists].join('|'); let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0).toString(16); };

  /* 리플레이: 값 하나 = 글자 하나(숫자가 아닌 64자) + 되풀이 수(1이면 생략) */
  const AL='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&*+-.:;=';
  /* 받아내기 비트(64 · 128)가 있는 값은 ~ + 글자 둘(옛 기록에는 ~가 없어 그대로 읽힌다) */
  const recEncode=M=>{ let s='',i=0; const one=v=>v<64?AL[v]:'~'+AL[(v>>6)&63]+AL[v&63]; while(i<M.length){ const v=M[i]&255; let n=1; while(i+n<M.length&&(M[i+n]&255)===v) n++; s+=one(v)+(n>1?n:''); i+=n; } return s; };
  const recDecode=str=>{ const M=[],re=/(~[^0-9~][^0-9~]|[^0-9~])(\d*)/g; let r; while((r=re.exec(String(str||'')))){ const c=r[1]; let v; if(c[0]==='~'){ const a=AL.indexOf(c[1]),b=AL.indexOf(c[2]); if(a<0||b<0) continue; v=a*64+b; } else { v=AL.indexOf(c); if(v<0) continue; } const n=r[2]?+r[2]:1; for(let j=0;j<n;j++) M.push(v); } return M; };
  const record=G=>{ if(!G) return null; const r={v:1,seed:G.seed}, w=!!B(G).step; if(G.as) r.assist=G.as; if(Object.keys(G.o).length) r.o=G.o; if(w) r.w=1; r.inputs=w?recEnc2(G.rec||[]):recEncode(G.rec||[]); r.steps=(G.rec||[]).length; r.hash=hash(G); return r; };
  const replay=rec=>{ const o=Object.assign({},rec.o||{}); if(rec.assist) o.assist=rec.assist; const G=newFight(rec.seed>>>0,o), w=!!rec.w, M=w?recDec2(rec.inputs):recDecode(rec.inputs); let desync=0;
    for(const m of M){ if(G.done) break; if(w?isCho(m):(m&32)&&m<64){ if(G.cho) say(G,w?m-CH0:m&31); else { desync=1; break; } continue; } if(G.cho){ desync=1; break; } step(G,1/N.hz,m); }
    const h=hash(G); return {G,hash:h,ok:rec.hash?h===rec.hash:null,desync,win:G.win,down:G.down,t:G.t,burn:G.burn,sev:G.u.sev}; };

  /* ── 장면 종류마다의 셈 표 JY.MODE ── (이야기 흐름 game/janyeol-story.js가 장면 종류 k로 고른다)
     JY.MODE[k] = {make(seed,o,S)→G, step(G,dt,입력), say?(G,i)→true/false, done(G)→null|'win'|'down'|'next'|…, result?(G)→{heat,lost,mem,flag…}, hash?(G), bot?(bseed,o)→{inp(G),pick?(G)}}
       make가 S(이야기 상태)에서 읽은 것은 G.o에 적어 둔다(리플레이는 make(seed,G.o,null)로 다시 만든다). G.cho가 참이면 say(G,i)를 기다린다.
       step이 받는 입력은 JY.unmask2(m)의 꼴: {l,r,u,d 누르고 있음 · atk,roll 누르고 있음 · atkP,rollP,talkP,actP 이 걸음에 누름}.
       흐름은 JY.mnew(k,seed,o,S) · JY.mstep(G,dt,입력) · JY.msay(G,i) · JY.mdone(G)로 부른다(입력 기록은 여기서 한다).
     전투(fight)는 위의 요르 셈 그대로다(기록도 옛 꼴 v:1 · 6비트). 다른 종류는 기록 v:2(10비트 · 선택 = 2048+i). */
  const MODE=J.MODE=J.MODE||{};
  MODE.fight=Object.assign(MODE.fight||{},{v:1,selfRec:1,
    make:(seed,o)=>newFight(seed,o), step:(G,dt,m)=>step(G,dt,m), say:(G,i)=>say(G,i), hash,
    done:G=>G.win?'win':G.down?'down':null,
    result:G=>({heat:G.heat,lost:(G.lost||[]).slice(),t:G.t,win:G.win})});
  /* 10비트 입력: 0 l · 1 r · 2 u · 3 d · 4 공격 누름 · 5 구르기 누름 · 6 말하기 누름 · 7 행동 누름 · 8 공격 누르고 있음 · 9 구르기 누르고 있음 */
  /* 받아내기: 12 누름(4096) · 13 누르고 있음(8192). 선택은 2048 + i(받아내기 비트와 함께 오지 않는다) */
  const CH0=2048, GB=4096|8192, isCho=m=>(m&CH0)&&m<4096;
  const mask2=inp=>{ if(typeof inp==='number') return inp&(1023|GB); inp=inp||{}; return (inp.l?1:0)|(inp.r?2:0)|(inp.u?4:0)|(inp.d?8:0)|(inp.atkP?16:0)|(inp.rollP?32:0)|(inp.talkP?64:0)|(inp.actP?128:0)|(inp.atk?256:0)|(inp.roll?512:0)|(inp.grdP?4096:0)|(inp.grd?8192:0)|(inp.talk?16384:0); };   /* 16384 = 부르기 누르고 있음(5장 말 모으기) */
  const unmask2=m=>({l:!!(m&1),r:!!(m&2),u:!!(m&4),d:!!(m&8),atkP:!!(m&16),rollP:!!(m&32),talkP:!!(m&64),actP:!!(m&128),atk:!!(m&256),roll:!!(m&512),grdP:!!(m&4096),grd:!!(m&8192),talk:!!(m&16384),mx:((m&2)?1:0)-((m&1)?1:0),my:((m&8)?1:0)-((m&4)?1:0)});
  const modeOf=G=>MODE[G&&G.mode||'fight']||MODE.fight;
  const clone=o=>o==null?o:JSON.parse(JSON.stringify(o));
  const mnew=(k,seed,o,S)=>{ const M=MODE[k]; if(!M||typeof M.make!=='function') throw new Error('JY.MODE '+k+' 없음'); const G=M.make(seed>>>0,o||{},S||null);
    if(k==='fight') return G; G.mode=k; if(G.seed==null) G.seed=seed>>>0; if(!G.o) G.o=clone(o||{}); if(!Array.isArray(G.ev)) G.ev=[]; if(G.t==null) G.t=0; G.rec=[]; if(S) Object.defineProperty(G,'s0',{value:clone(S),enumerable:false,writable:true}); return G; };
  const mstep=(G,dt,inp)=>{ const M=modeOf(G); if(M.selfRec) return M.step(G,dt||1/N.hz,inp); const m=mask2(inp); if(G.rec) G.rec.push(m); G.ev=[]; M.step(G,dt||1/N.hz,unmask2(m)); return G; };
  const msay=(G,i)=>{ const M=modeOf(G); if(M.selfRec) return M.say(G,i); if(typeof M.say!=='function') return false; const r=!!M.say(G,i|0); if(r&&G.rec) G.rec.push(CH0+(i|0)); return r; };
  const mdone=G=>{ const M=modeOf(G); try{ return M.done(G)||null; }catch(e){ return null; } };
  const fnv=s=>{ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0).toString(16); };
  const mhash=G=>{ const M=modeOf(G); if(typeof M.hash==='function') return M.hash(G); return fnv(JSON.stringify(G,(k,v)=>k==='ev'||k==='rec'||k==='n'?undefined:typeof v==='number'?Math.round(v*1000)/1000:v)); };
  /* 기록 글자(v:2): 64보다 작으면 글자 하나 · 크면 ~ + 글자 둘(12비트) · 되풀이 수는 뒤에 숫자로 */
  /* 4096 이상(받아내기 비트)은 ^ + 글자 셋(18비트) */
  const recEnc2=M=>{ let s='',i=0; const one=v=>v<64?AL[v]:v<4096?'~'+AL[(v>>6)&63]+AL[v&63]:'^'+AL[(v>>12)&63]+AL[(v>>6)&63]+AL[v&63]; while(i<M.length){ const v=M[i]&262143; let n=1; while(i+n<M.length&&(M[i+n]&262143)===v) n++; s+=one(v)+(n>1?n:''); i+=n; } return s; };
  const recDec2=str=>{ const M=[],re=/(\^[^0-9~^][^0-9~^][^0-9~^]|~[^0-9~^][^0-9~^]|[^0-9~^])(\d*)/g; let r; while((r=re.exec(String(str||'')))){ const c=r[1]; let v; if(c[0]==='^'){ const a=AL.indexOf(c[1]),b=AL.indexOf(c[2]),d=AL.indexOf(c[3]); if(a<0||b<0||d<0) continue; v=(a<<12)+(b<<6)+d; } else if(c[0]==='~'){ const a=AL.indexOf(c[1]),b=AL.indexOf(c[2]); if(a<0||b<0) continue; v=a*64+b; } else { v=AL.indexOf(c); if(v<0) continue; } const n=r[2]?+r[2]:1; for(let j=0;j<n;j++) M.push(v); } return M; };
  const record1=record, replay1=replay;
  const record2=G=>{ if(!G) return null; if(!G.mode||G.mode==='fight') return record1(G); return {v:2,m:G.mode,seed:G.seed>>>0,o:clone(G.o||{}),s:G.s0||null,inputs:recEnc2(G.rec||[]),steps:(G.rec||[]).length,hash:mhash(G)}; };
  const replay2=rec=>{ if(!rec||!rec.m||rec.m==='fight') return replay1(rec); const G=mnew(rec.m,rec.seed>>>0,rec.o||{},rec.s||null),L=recDec2(rec.inputs); let desync=0;
    for(const m of L){ if(mdone(G)) break; if(isCho(m)){ if(G.cho&&msay(G,m-CH0)) continue; desync=1; break; } if(G.cho){ desync=1; break; } mstep(G,1/N.hz,m); }
    const h=mhash(G),d=mdone(G); return {G,hash:h,ok:rec.hash?h===rec.hash:null,desync,done:d,win:d&&d!=='down'?1:0,down:d==='down'?1:0,t:G.t||0}; };
  /* 봇으로 한 판(점검 · 장면 넘기기용): M.bot이 없으면 null */
  const botRun=(k,seed,bseed,o,S,max)=>{ const M=MODE[k]; if(!M||typeof M.bot!=='function') return null; const G=mnew(k,seed,o,S),b=M.bot(bseed>>>0,o||{}); let n=0; max=max||N.hz*600;
    while(!mdone(G)&&n++<max){ if(G.cho){ const i=b.pick?b.pick(G):0; if(!msay(G,i)) break; continue; } mstep(G,1/N.hz,b.inp(G)); } return {G,done:mdone(G),steps:n}; };

  /* ── 울란의 몸(모든 장면이 함께 쓴다) ── 걷는 속도 · 구르기 표 · 공격 · 입력 쌓기는 N.u · N.inp 한 곳(요르 · 4장 단원 셋 · 2장 검집이 같은 값을 읽는다).
     rollInv(u, R) 구르기의 무적 구간인가 · keepBuf(u, n) 비틀거리는 마지막 순간(n.inp.late)에 누른 것을 버리지 않는가 */
  const ulan={get N(){ return N.u; }, get inp(){ return N.inp; },
    rollInv:(u,R)=>{ if(u.st!=='roll') return false; const e=R.t-u.sT; return e>=R.inv[0]-1e-9&&e<=R.inv[1]+1e-9; },
    keepBuf:(u,n)=>u.st==='hit'&&u.sT<=((n&&n.inp&&n.inp.late)||N.inp.late),
    /* 받아내기 · 버티기(모든 장면이 같은 뜻 · K): 한 걸음마다 부른다. u.gT 누른 뒤 지난 초(null = 손을 뗌) · u.gH 버티는 중 · u.gCd 헛 누름 뒤 기다림 · u.gv 화면용('perf' · 'brace' · '') */
    guard:(G,u,I,dt)=>{ const g=(G.n&&G.n.u&&G.n.u.grd)||N.u.grd, win=(u.arm===0?g.armK:1)*g.win; u.gCd=Math.max(0,(u.gCd||0)-dt);
      const free=u.st==='idle'||u.st==='walk';
      u.gB=I.grdP?(g.buf||0):Math.max(0,(u.gB||0)-dt);   /* 공격 · 구르기 끝 무렵에 누른 것은 잠깐 기억했다가 풀리는 걸음에 받아낸다 */
      if(u.gT==null){ if(free&&!(u.gCd>0)){ if(I.grdP||u.gB>0){ u.gB=0; u.gT=0; u.gOk=0; ev(G,'guard',[u.x],{x:u.x}); }
          else if(I.grd){ u.gT=g.win+1e-3; u.gOk=1; } } }   /* 누른 채로 풀려나면 받아내기 없이 바로 버티기 */
      else { u.gT+=dt; /* 톡 누르면 받아내기 창(win)은 끝까지 열려 있고, 누르고 있으면 버티기로 이어진다 */
        if(!free||(!I.grd&&u.gT>win)){ if(!u.gOk) u.gCd=g.cd; u.gT=null; } }   /* 아무것도 받지 못한 누름 뒤에는 잠깐(cd) 다시 못 누른다 */
      u.gH=u.gT!=null&&I.grd&&u.gT>g.win?1:0; u.gv=u.gT==null?'':u.gT<=win?'perf':'brace'; },
    guarding:u=>!!u.gv,
    walkK:(u,n)=>u.gv==='brace'?((n&&n.u&&n.u.grd)||N.u.grd).slow:1,
    /* 받아냈다: 완벽(누른 직후)이면 잔열 +perf, 버티기면 brace(음수 = 조금 깎인다). o = {x, d 오는 쪽, burn 실을 태웠나} */
    took:(G,u,o)=>{ const g=(G.n&&G.n.u&&G.n.u.grd)||N.u.grd, perf=u.gv==='perf', dh=perf?g.perf:g.brace;
      if(dh>0) G.heat=heatUp(G,dh); else G.heat=Math.max(0,G.heat+dh); u.gOk=1; G.deflects=(G.deflects|0)+1; if(perf) G.perfs=(G.perfs|0)+1;
      if(perf){ G.hold=Math.max(G.hold||0,.8); u.gT=(G.n&&G.n.u&&G.n.u.grd||N.u.grd).win+1e-3; }   /* 완벽이면 잠깐 식지 않고, 그 누름은 버티기로 넘어간다 */
      ev(G,'deflect',[u.x,perf?1:0],{x:o&&o.x!=null?o.x:u.x,d:o&&o.d||0,perf:perf?1:0,burn:o&&o.burn?1:0,dh}); }};
  Object.assign(J,{ulan,peakOf,preCap,heatUp,N,TXT0,CHO0,txt,cho,newFight,step,say,autoTalk,phFloor,stageOf,stageH,hash,rnd,mask,recEncode,recDecode,record:record2,replay:replay2,record1,replay1,roundKey,normAssist,lk,sevNext,
    mask2,unmask2,mnew,mstep,msay,mdone,mhash,recEnc2,recDec2,botRun,fnv});
})(JY);
if(typeof module!=='undefined') module.exports=JY;
