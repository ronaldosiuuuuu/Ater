/* 잔열 리플레이(node tools/janyeol_replay.js): 입력 기록으로 판을 다시 돌려 지문(JY.hash)을 견준다.
   node tools/janyeol_replay.js 파일.json …     기록 파일을 다시 돌려 결과와 지문이 맞는지 알려 준다(게임에서 받은 기록도 된다)
   node tools/janyeol_replay.js --rec          tools/janyeol_replays/의 기록을 그 안에 적힌 봇 · 씨앗으로 다시 만든다(셈을 일부러 바꾼 뒤에만)
   다른 도구가 쓰는 것: 봇 둘(best: 빈틈없이 · human: 사람처럼 반응이 늦고 구르기 타이밍이 흔들리고 고르는 말이 섞인다)과 play · fixtures */
const fs=require('fs'),path=require('path');
const JY=require('../game/janyeol.js'); const DATA=path.join(__dirname,'../game/janyeol-data.js'); if(fs.existsSync(DATA)) require(DATA);
const N=JY.N,dt=1/N.hz,DIR=path.join(__dirname,'janyeol_replays');

/* 봇 자신의 난수(판의 난수와 따로) */
const mrand=seed=>{ let s=seed>>>0; return ()=>{ let t=(s=(s+0x6D2B79F5)>>>0); t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; };
const gauss=r=>{ let a=0; for(let i=0;i<4;i++) a+=r(); return (a-2)/Math.sqrt(4/12); };
const best=k=>{ const L=JY.cho(k); let b=0; L.forEach((c,i)=>{ if(c.heat>L[b].heat) b=i; }); return b; };

/* 빈틈없는 봇: 화살이 오면 요르 쪽으로 구르고, 틈이 열리면 가장 뜨거운 말을 하고, 붙어서 벤다(옛 입력 꼴을 쓴다: 옛 꼴도 계속 받는지 함께 본다) */
const bestBot=o=>{ o=o||{}; return {
  inp(G){ const u=G.u,y=G.y,d=y.x>=u.x?1:-1,ad=Math.abs(y.x-u.x),I={mx:0};
    if(o.idle) return I;
    for(const a of G.arrows){ if(a.passed) continue; const dist=(u.x-a.x)*a.d; if(dist>14&&dist<30&&!o.noRoll){ I.roll=1; I.mx=d; return I; } }
    if(G.talkOk&&!o.noTalk&&(u.st==='idle'||u.st==='walk')){ I.talk=1; return I; }
    if(y.st==='draw'&&ad<N.u.atk.reach+30) return I;
    if(G.talkOk&&!o.noTalk) return I;
    if(ad>N.u.atk.reach-10) I.mx=d; else I.atk=1; return I; },
  pick(G){ return o.worst?JY.cho(G.cho).length-1:best(G.cho); } }; };

/* 사람 같은 봇: 보는 것(예고 · 번쩍임 · 화살)마다 반응 시간 rt 뒤에야 안다. 구르기는 화살이 닿을 때를 짐작해 누르되 타이밍이 흔들린다.
   예고만 보고 박자로 구르는 버릇(rhythm)이 있어 뜸 들이기에 속는다. 번쩍임을 보면 다시 짠다. 말은 대개 좋은 것을 고르지만 섞인다 */
const humanBot=(bseed,o)=>{ o=o||{}; const r=mrand(bseed), P=Object.assign({rt:[.2,.3],jit:.07,rhythm:.45,fooled:.3,greed:.18,away:40,resist:.6,choice:[.55,.3,.15],miss:.03},o);
  const rt=()=>P.rt[0]+(P.rt[1]-P.rt[0])*r();
  const B={plan:null,know:[],resistAt:0,want:0,drawing:0,greedy:0};
  /* 요르 쪽으로 구를 때: 구르기 무적(.03~.38초) 한가운데에 화살이 닿도록 누를 때를 셈한다 */
  const ideal=(G,rel,D0,s,mid)=>{ const ur=G.n.u.roll.d/G.n.u.roll.t, cl=G.n.arrow.v+s*ur, a=(D0-8)/cl;
    return a>=mid?rel+(D0-8-mid*cl)/G.n.arrow.v:rel-(mid-a)/(1-s*ur/cl); };
  const plan=(G,rel,D0,j,src,pat)=>{ const s=D0<P.away&&pat!=='dbl'?-1:1, mid=pat==='dbl'?.13:.2; let at=ideal(G,rel,D0,s,mid)+j; if(s<0) at=Math.min(at,rel); setPlan(G,at,G.t,src); if(B.plan&&!B.plan.done) B.plan.s=s; };
  const setPlan=(G,at,info,src)=>{ if(B.plan&&B.plan.done) { if(G.t-B.plan.at<.5) return; } B.plan={at:Math.max(at,info),src,done:0}; };
  const see=G=>{ for(const e of G.ev){ const k=e.k||e[0];
      if(k==='telegraph') B.know.push({at:G.t+rt(),k,pat:e.pat,t0:G.t});
      else if(k==='cue') B.know.push({at:G.t+rt(),k,t0:G.t});
      else if(k==='shoot') B.know.push({at:G.t+rt(),k,t0:G.t,x:e.x,d:e.d});
      else if(k==='reload') B.know.push({at:G.t+rt(),k});
      else if(k==='thinkTalk'&&r()<P.resist) B.resistAt=G.t+rt()+.15*r(); }
    const now=B.know.filter(q=>q.at<=G.t); B.know=B.know.filter(q=>q.at>G.t);
    const u=G.u,y=G.y,D0=()=>Math.max(0,Math.abs(y.x-u.x)-10);
    for(const q of now){ const j=gauss(r)*P.jit;
      if(q.k==='telegraph'){ B.drawing=1; B.greedy=r()<P.greed; B.pat=q.pat; if(r()<P.rhythm*(q.pat==='feint'?P.fooled:1)) plan(G,q.t0+G.n.yor.draw,D0()+(q.pat==='jump'?G.n.yor.jump.d:0),j,'rhythm',q.pat); }
      else if(q.k==='cue') plan(G,q.t0+G.n.yor.cue,D0(),j,'cue',B.pat);
      else if(q.k==='shoot'){ B.drawing=0; const D=Math.abs(q.x+q.d*10-u.x)-(G.t-q.t0)*G.n.arrow.v; if(D>12) plan(G,G.t,D,j,'arrow',B.pat); }
      else if(q.k==='reload'){ B.want=1; B.drawing=0; } } };
  return {
    inp(G){ see(G); const u=G.u,y=G.y,d=y.x>=u.x?1:-1,ad=Math.abs(y.x-u.x),I={l:0,r:0,atk:0,roll:0,talk:0,atkP:0,rollP:0,talkP:0};
      const free=u.st==='idle'||u.st==='walk', to=k=>{ I[k>0?'r':'l']=1; };
      if(B.resistAt&&G.t>=B.resistAt){ B.resistAt=0; if(G.think){ I.talkP=1; return I; } }
      if(B.plan&&!B.plan.done&&G.t>=B.plan.at){ if(r()>=P.miss){ B.plan.done=1; B.last=B.plan; I.rollP=1; to(d*(B.plan.s||1)); return I; } B.plan=null; }
      if(y.st!=='reload') B.want=0;
      if(B.want){ if(G.talkOk&&free){ I.talkP=1; return I; } if(ad>N.talk.range-20) to(d); return I; }
      if(B.drawing&&!B.greedy){ if(ad<100) to(-d); return I; }   /* 시위를 당기면 물러선다 */
      if(!G.knot||G.stage>=1||r()<.01){
        if(ad>N.u.atk.reach-8){ to(d); return I; }
        if(free&&!(B.plan&&!B.plan.done&&B.plan.at-G.t<.5)) I.atkP=1; return I; }
      if(ad>N.u.atk.reach+30) to(d); else if(ad<N.u.atk.reach+10) to(-d); return I; },
    pick(G){ const L=JY.cho(G.cho),ix=L.map((c,i)=>i).sort((a,b)=>L[b].heat-L[a].heat); const x=r(); let c=ix.length-1,acc=0; for(let i=0;i<ix.length;i++){ acc+=P.choice[Math.min(i,P.choice.length-1)]; if(x<acc){ c=i; break; } } return ix[c]; } }; };

const play=(seed,bot,o)=>{ const G=JY.newFight(seed,o),E={}; let n=0;
  while(!G.done&&n++<N.tmax*N.hz*2+10){ if(G.cho){ JY.say(G,bot.pick(G)); for(const e of G.ev) (E[e.k]=E[e.k]||[]).push(e); continue; } JY.step(G,dt,bot.inp(G)); for(const e of G.ev) (E[e.k]=E[e.k]||[]).push(e); }
  return {G,E}; };
const mkBot=(name,bseed,o)=>name==='human'?humanBot(bseed,o):bestBot(o);

/* 기록 묶음: 이름 → 봇 · 씨앗 · 판 설정 */
const FIX=[{f:'best-win.json',bot:'best',seed:7},{f:'human-down.json',bot:'human',seed:32,bseed:5},{f:'human-win.json',bot:'human',seed:4244,bseed:77,bo:{jit:.14,rhythm:.9}},
  {f:'assist-retry.json',bot:'human',seed:99,bseed:3,o:{retry:1,burn0:64,assist:{speed:.8,tele:1.3,talk:1.4,earVis:1,noDown:1}}}];
const recordFix=F=>{ const r=play(F.seed,mkBot(F.bot,F.bseed,F.bo),F.o); const rec=JY.record(r.G); rec.meta={bot:F.bot,bseed:F.bseed||0,bo:F.bo||null,o:F.o||null,win:r.G.win,t:+r.G.t.toFixed(2)}; return rec; };
const fixtures=()=>fs.existsSync(DIR)?fs.readdirSync(DIR).filter(f=>/\.json$/.test(f)).sort().map(f=>({f,rec:JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8'))})):[];

module.exports={JY,mrand,bestBot,humanBot,play,mkBot,FIX,recordFix,fixtures,DIR};

if(require.main===module){ const A=process.argv.slice(2);
  if(A.includes('--rec')){ fs.mkdirSync(DIR,{recursive:true});
    for(const F of FIX){ const rec=recordFix(F); if(/-down\./.test(F.f)===!!rec.meta.win){ console.log('✗ '+F.f+': 이름과 결과(이김 · 쓰러짐)가 다르다 · FIX의 씨앗을 바꾼다'); process.exitCode=1; } fs.writeFileSync(path.join(DIR,F.f),JSON.stringify(rec)+'\n'); console.log('기록 '+F.f+' · '+(rec.meta.win?'승리':'쓰러짐')+' · '+rec.meta.t+'초 · '+rec.steps+'걸음 · '+rec.inputs.length+'자 · 지문 '+rec.hash); }
    process.exit(0); }
  const files=A.filter(a=>!a.startsWith('--')); const L=files.length?files.map(f=>({f,rec:JSON.parse(fs.readFileSync(f,'utf8'))})):fixtures(); let bad=0;
  for(const {f,rec} of L){ const r=JY.replay(rec); if(!r.ok) bad++; console.log((r.ok?'✓ ':'✗ ')+path.basename(f)+' · '+(r.win?'승리':r.down?'쓰러짐':'진행 중')+' · '+r.t.toFixed(2)+'초 · 태움 '+r.burn+' · 끊긴 곳 '+r.sev+' · 지문 '+r.hash+(r.ok?'':' (기록 '+rec.hash+(r.desync?' · 어긋남':'')+')')); }
  process.exit(bad?1:0); }
