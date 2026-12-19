/* 잔열 점검(node tools/janyeol_check.js): 대본 꼴 · 숫자 표 · 같은 씨앗과 입력이면 같은 결과 · 자동 조작으로 이기기 · 단절 차례 · 귀 · 다시 하기 ·
   입력 쌓기 · 후딜 끊기 · 말하기 여유 · 절망 밀어내기 · 단계 늦춤 · 패턴 · 도움 · 리플레이 기록(tools/janyeol_replays/)의 지문.
   --stat  씨앗 여럿으로 봇 둘(빈틈없는 봇 · 사람 같은 봇)을 돌려 승률 · 걸린 시간 · 단계마다 머문 시간을 보여 준다(목표: 사람 같은 봇 70~85% · 70~120초 · 2단계도 본다) */
const fs=require('fs'),path=require('path');
const JY=require('../game/janyeol.js'); const DATA=path.join(__dirname,'../game/janyeol-data.js'); const hasData=fs.existsSync(DATA); if(hasData) require(DATA);
let bad=0,warn=0; const ok=(c,m)=>{ if(!c){ bad++; console.log('✗ '+m); } }; const note=m=>{ warn++; console.log('· '+m); };
const R=require('./janyeol_replay.js'); const N=JY.N,STAT=process.argv.includes('--stat'),dt=1/N.hz;

/* ── 대본 ── */
const NEED=['title','intro','fight_start','ibel_call','despair','sever_arm','sever_ear','down','burn_hit','burn_half','win','next'],CUT={intro:['cave','prayer','threads','escape','plea','take_sword','ember'],win:['shatter','smile','embers']};
const BANNED=/화혼제|맥스|장현|훼광|레온/;
if(!hasData) note('game/janyeol-data.js가 아직 없다: 대신 글(TXT0 · CHO0)로 점검한다');
for(const k of NEED){ const L=JY.txt(k); ok(Array.isArray(L)&&L.length>0,'대사 '+k+'가 비어 있다');
  for(const [i,l] of L.entries()){ ok(l&&typeof l==='object','대사 꼴 '+k+'['+i+']'); if(!l) continue;
    if('cut' in l){ ok(typeof l.cut==='string'&&l.cut.length>0,'장면 표시 '+k+'['+i+']'); continue; }
    ok(typeof l.s==='string'&&typeof l.t==='string'&&l.t.length>0,'대사 꼴 '+k+'['+i+']'); ok(!l.t||l.t.length<=80,'대사가 너무 길다 '+k+'['+i+'] '+(l.t||'').length+'자'); ok(!BANNED.test(l.t||''),'쓰지 않는 낱말 '+k+'['+i+']'); } }
for(const k in CUT){ const have=JY.txt(k).filter(l=>l&&l.cut).map(l=>l.cut); for(const c of CUT[k]) ok(have.includes(c),'장면 표시가 없다 '+k+' · '+c); }
for(const k of N.talk.rounds){ const L=JY.cho(k), pk=L.length===1&&L[0]&&L[0].peak;
  if(pk){ ok((L[0].stage|0)>=1&&(L[0].stage|0)<=4,'절정 칸 단계 '+k); ok(Array.isArray(L[0].reply),'절정 칸 대답 '+k); continue; }
  ok(L.length>=2&&L.length<=4,'말하기 선택지 수 '+k);
  for(const [i,c] of L.entries()){ ok(c&&typeof c.t==='string'&&c.t&&Number.isFinite(c.heat)&&c.heat>=0&&c.heat<=60,'말하기 꼴 '+k+'['+i+']'); ok(Array.isArray(c.reply)&&c.reply.every(r=>r&&typeof r.t==='string'),'말하기 대답 '+k+'['+i+']'); }
  ok(L.some(c=>!(+c.heat>0))&&L.some(c=>+c.heat>0),'말하기 '+k+'에 데우는 말과 삼키는 말이 함께 있다'); }
{ const R0=N.talk.rounds, last=JY.cho(R0[R0.length-1]); ok(last.length===1&&last[0].peak,'요르 마지막 말하기는 절정 한 줄'); }

/* ── 숫자 표 ── */
const S=N.heat.st; ok(S.every((v,i)=>!i||v>S[i-1])&&S[0]===0,'잔열 단계가 커지는 차례'); ok(N.heat.names.length===S.length,'단계 이름 수');
ok(N.heat.cap>=S[2]&&N.heat.cap<S[3],'맛보기 상한은 2단계(날 절반)까지'); ok(N.burn.per[0]===0&&N.burn.per[1]>0&&N.burn.per[2]>N.burn.per[1],'태우기: 0단계는 0 · 단계가 높을수록 많이');
{ const h1=Math.ceil(N.burn.max/N.burn.per[1]),h2=Math.ceil(N.burn.max/N.burn.per[2]); ok(h1>=12&&h1<=20,'1단계로 태우는 횟수 12~20 (지금 '+h1+')'); ok(h2<h1&&h2>=6,'2단계는 더 적게 (지금 '+h2+')'); }
ok(N.u.roll.inv[1]-N.u.roll.inv[0]>=N.arrow.hb*2/N.arrow.v+.1,'구르기 무적 시간이 화살이 몸을 지나는 시간보다 길다');
ok(N.u.atk1.t>N.u.atk.t&&N.u.atk1.reach<N.u.atk.reach,'왼팔이 끊기면 공격이 느리고 짧다'); ok(N.sev.join()==='arm,ear,down','단절 차례 = 왼팔 → 왼쪽 귀 → 쓰러짐');
ok(N.yor.draw>=.6,'요르의 예고가 읽을 만큼 길다'); ok(N.yor.far[1]<=150&&N.yor.far[0]>=100,'요르의 거리는 화면 폭과 상관없이 고정(110~150)');
ok(N.yor.dbl+N.arrow.hb*2/N.arrow.v<N.u.roll.inv[1]-N.u.roll.inv[0],'두 발 간격 + 화살이 몸을 지나는 시간 < 구르기 무적');
ok(N.yor.cue>=10/60&&N.yor.cue<N.yor.draw,'쏘기 직전 번쩍임은 10걸음 이상 앞');
ok(!('draw1' in N.yor)||N.yor.draw1===N.yor.draw,'귀를 잃어도 시위 길이는 그대로(귀 벌칙은 정보만)'); ok(N.inp.buf===8,'누른 것은 8걸음 쌓아 둔다');


/* ── 자동 조작(봇은 tools/janyeol_replay.js) ── */
const play=(seed,o)=>R.play(seed,R.bestBot(o),o&&o.fo);
const hplay=(seed,bseed,bo,fo)=>R.play(seed,R.humanBot(bseed,bo),fo);
const clone=G=>structuredClone(G);
const run=(G,f,max)=>{ let n=0; while(!G.done&&n++<(max||N.hz*120)){ if(G.cho) return G; const I=f(G,n); JY.step(G,dt,I); } return G; };

{ const a=play(7),b=play(7); ok(JY.hash(a.G)===JY.hash(b.G),'같은 씨앗 · 같은 입력이면 같은 결과'); }
const W=[]; for(let s=1;s<=12;s++){ const r=play(s*7919); W.push(r); }
const wins=W.filter(r=>r.G.win); ok(wins.length>=10,'자동 조작이 열두 판 가운데 열 판 이상 이긴다 (지금 '+wins.length+')');
for(const r of wins){ ok(r.G.t<=180,'이기는 데 3분 이내 (씨앗 '+r.G.seed+' · '+r.G.t.toFixed(1)+'초)'); ok(r.G.burns>=Math.ceil(N.burn.max/(N.burn.per[2]*(N.yor.burnK||1))),'태운 횟수가 너무 적다'); ok(r.E.knot&&r.E.knot.length===1,'이벨의 외침은 한 번'); ok(r.E.talkok&&r.G.talks>=1,'말하기를 한 번 이상 했다'); ok(r.E.win&&r.E.win.length===1,'이기면 win 사건 하나'); }
{ const r=W[0]; ok(r.E.warn&&r.E.warn.length>=2,'시위를 당기는 예고가 있다'); ok(r.E.telegraph&&r.E.telegraph.every(e=>e.k==='telegraph'&&typeof e.pat==='string'),'예고에 패턴 이름(telegraph.pat)');
  ok(r.E.hit&&r.E.hit.every(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.dir)&&Number.isFinite(e.big)),'hit 사건에 x · y · dir · big'); ok(r.E.cue&&r.E.cue.length>=2,'쏘기 직전 번쩍임(cue)'); }
{ let d=0; for(const r of W) d+=(r.E.desp||[]).length; ok(d>=1,'절망의 생각이 끼어든다'); }
/* 말없이 베기만 하면 태우지 못한다(잔열은 때려서 차지 않는다) */
{ const r=play(99,{noTalk:1}); ok(!r.G.win,'말하지 않으면 이길 수 없다'); ok(r.G.burn===0,'말하지 않으면 태운 양 0 (지금 '+r.G.burn+')'); ok((r.E.cold||[]).length+(r.E.clang||[]).length>0,'식은 검이 닿으면 아무 일도 없다는 표시'); }
/* 고르지 못한 말만 하면 1단계에 닿지 못한다 */
{ const r=play(5,{worst:1}),b=play(5,{}); ok(!r.G.win||r.G.t>=b.G.t,'가장 약한 말만 하면 더 빨리 이기지는 않는다(절정의 한 줄은 늘 같다)'); }
/* 단절: 피하지 않으면 왼팔 → 왼쪽 귀 → 쓰러짐 · 귀를 잃어도 시위 길이는 그대로 */
{ const G=JY.newFight(3),seq=[],dr=[]; let n=0; while(!G.done&&n++<N.hz*120){ JY.step(G,dt,{mx:0}); for(const e of G.ev){ if(e[0]==='sever') seq.push(e[1]); if(e.k==='telegraph'&&e.pat==='aim') dr.push([G.u.ear,e.t]); } if(G.u.sev===1) ok(!G.u.arm&&G.u.ear,'첫 단절은 왼팔'); if(G.u.sev===2) ok(!G.u.ear,'둘째 단절은 왼쪽 귀'); }
  ok(seq.join()==='arm,ear,down','단절 차례 (지금 '+seq.join()+')'); ok(G.down&&G.done&&!G.win,'세 번째에 쓰러진다');
  ok(dr.some(d=>!d[0])&&dr.every(d=>Math.abs(d[1]-N.yor.draw)<1e-9),'귀를 잃은 뒤에도 겨누기 시위 길이가 같다');
  const w=[]; const G2=JY.newFight(3); n=0; while(!G2.done&&n++<N.hz*120){ JY.step(G2,dt,{}); for(const e of G2.ev) if(e[0]==='warn') w.push(e[2]); } ok(w.length>2&&w[0]===1&&w[w.length-1]===0,'귀가 끊긴 뒤의 예고는 귀 표시가 꺼진다');
  /* 다시 하기: 새 판은 처음 상태 */
  const R0=JY.newFight(4,{retry:1}); ok(R0.u.sev===0&&R0.u.arm===1&&R0.u.ear===1&&R0.burn===0&&!R0.done&&R0.retry===1,'다시 하기는 처음 상태로'); }
/* 다시 하기: 절반 넘게 태웠으면 절반부터 */
{ const A=JY.newFight(4,{retry:1,burn0:72}); ok(A.burn===N.burn.half&&A.knot&&A.half,'절반 넘게 태웠으면 절반부터 (burn0)'); JY.step(A,dt,{}); const k=A.ev.map(e=>e.k); ok(k.includes('burnHalf')&&A.ev.some(e=>e.k==='line'&&e.key==='retry_half'),'다시 할 때 burnHalf · retry_half 사건');
  const B0=JY.newFight(4,{retry:1,burn0:40}); ok(B0.burn===0&&!B0.knot,'절반이 안 되면 처음부터'); }
/* 말하기는 틈(reload)에 가까이 있을 때만 */
{ const G=JY.newFight(11); let seen=0,n=0; const b=R.bestBot({noTalk:1}); while(!G.done&&n++<N.hz*60){ JY.step(G,dt,b.inp(G)); if(G.talkOk){ seen++; ok(G.y.st==='reload'&&Math.abs(G.y.x-G.u.x)<=N.talk.range,'말하기 조건'); } } ok(seen>0,'말하기가 열린 적이 있다');
  const H=JY.newFight(12); ok(!JY.say(H,0),'틈이 아닌데 말하기를 받지 않는다'); }
/* 잔열은 상한을 넘지 않는다 · 같은 말을 또 하면 절반 · 말한 뒤 hold초는 식지 않는다 */
{ const best=k=>R.bestBot().pick({cho:k}); const G=JY.newFight(1); G.cho='yor1'; JY.say(G,best('yor1')); G.cho='yor2'; JY.say(G,best('yor2')); G.cho='yor3'; JY.say(G,best('yor3')); ok(G.stage===1,'절정 한 줄 뒤에는 1단계(한 뼘)'); G.cho='call_yor'; JY.say(G,0); G.cho='call_yor'; JY.say(G,0); ok(G.heat<=N.heat.cap&&G.stage===2,'잔열 상한 · 2단계');
  const H=JY.newFight(1); H.cho='yor1'; JY.say(H,0); const h1=H.heat-N.heat.start; H.heat=N.heat.start; H.cho='yor1'; JY.say(H,0); ok(Math.abs((H.heat-N.heat.start)-h1*N.talk.rep)<1e-9,'같은 말을 또 하면 잔열이 절반');
  const K=JY.newFight(2); K.cho='yor1'; JY.say(K,0); const h0=K.heat; run(K,()=>({}),Math.floor(N.heat.hold*N.hz)-2); ok(K.u.sev>0||K.heat===h0,'말한 뒤 '+N.heat.hold+'초는 식지 않는다'); ok(K.hb&&Number.isFinite(K.hb.p)&&Number.isFinite(K.hb.cool),'막대용 예상(G.hb)'); }
/* 단계 늦춤: 내려갈 때는 경계보다 hys만큼 더 식어야 */
{ const S=N.heat.st; ok(JY.stageH(S[1]-N.heat.hys+.5,1)===1&&JY.stageH(S[1]-N.heat.hys-.5,1)===0&&JY.stageH(S[1],0)===1,'단계가 경계에서 깜빡이지 않는다'); }
/* 입력: 옛 꼴 · 새 꼴 · 6비트 */
ok(JY.mask({mx:1,roll:1})===(2|8)&&JY.mask({l:1,atkP:1,atk:1})===(1|4)&&JY.mask({l:1,r:1,atk:1,atkP:0})===0&&JY.mask({talk:1})===16,'입력 6비트(옛 꼴 · 새 꼴)');
/* 입력 쌓기 · 후딜 끊기 */
{ const G=JY.newFight(21); G.y.x=380; G.u.x=60; JY.step(G,dt,{atkP:1}); ok(G.u.st==='atk','공격 시작'); let k=[];
  for(let i=1;i<40;i++){ JY.step(G,dt,i===12?{rollP:1}:{}); k.push(...G.ev.map(e=>e.k)); if(G.u.st==='roll') break; }
  ok(G.u.st==='roll'&&k.includes('cancel'),'공격 후딜을 구르기로 끊는다(앞서 누른 것을 쌓아 두었다가)');
  const G2=JY.newFight(21); G2.y.x=380; G2.u.x=60; JY.step(G2,dt,{atkP:1}); for(let i=1;i<40;i++){ JY.step(G2,dt,i===2?{rollP:1}:{}); } ok(!G2.cancels,'8걸음보다 오래된 입력은 버린다');
  const G3=JY.newFight(21); G3.u.st='hit'; G3.u.sT=4/60; JY.step(G3,dt,{atkP:1}); for(let i=0;i<6&&G3.u.st!=='atk';i++) JY.step(G3,dt,{}); ok(G3.u.st==='atk'&&G3.bufUsed===1,'맞아 움찔하는 동안 누른 공격도 풀리자마자 나간다'); }
/* 말하기 여유: 틈이 닫힌 뒤 몇 걸음은 받는다 */
{ const G=JY.newFight(11),b=R.bestBot({noTalk:1}); let n=0; while(!G.talkOk&&!G.done&&n++<N.hz*60) JY.step(G,dt,b.inp(G));
  ok(G.talkOk,'틈 찾기'); const d=G.y.x>=G.u.x?-1:1; n=0; while(G.talkOk&&n++<200){ JY.step(G,dt,d<0?{l:1}:{r:1}); }
  ok(!G.talkOk&&G.tg>0,'틈이 막 닫힘'); { const r0=G.round; JY.step(G,dt,{talkP:1}); ok(G.round===r0+1&&!G.cho,'닫힌 직후 누른 말하기를 받는다(고르는 창 없이 저절로 말한다)'); } }
/* 절망 밀어내기 */
{ const G=JY.newFight(5); G.heat=60; G.stage=1; G.despT=.05; G.usedK={[N.talk.rounds[N.talk.rounds.length-1]]:1}; let n=0; while(!G.think&&n++<30) JY.step(G,dt,{});
  ok(!!G.think,'생각이 뜨면 밀어낼 틈(think)'); const a=clone(G),b=clone(G); JY.step(a,dt,{talkP:1}); JY.step(b,dt,{});
  ok(a.ev.some(e=>e.k==='resist')&&a.heat>b.heat&&a.u.droop===0,'0.6초 안에 말하기를 누르면 절반을 돌려받고 처지지 않는다'); ok(!a.cho,'밀어내는 누름은 선택지를 열지 않는다'); }
/* 요르는 울란이 휘두르는 중에 물러나 칼을 지우지 않는다 */
{ let bad1=0; for(let s=1;s<=6;s++){ const G=JY.newFight(s*31),b=R.humanBot(s); let n=0; while(!G.done&&n++<N.hz*100){ if(G.cho){ JY.say(G,b.pick(G)); continue; } const sw=G.u.st==='atk'&&(N.u.atk.t-G.u.sT)<N.u.atk.hit[1]-1e-9&&G.u.arm; JY.step(G,dt,b.inp(G)); if(sw&&G.ev.some(e=>e.k==='back')) bad1++; } } ok(!bad1,'휘두르는 중에 물러나지 않는다 ('+bad1+')'); }
/* 패턴: 말한 횟수마다 하나씩 열리고, 열린 뒤 첫 시위는 그 패턴 · round 사건 */
{ const G=JY.newFight(8); const pats=[],rounds=[]; const b=R.bestBot(); let n=0;
  while(!G.done&&n++<N.hz*200&&rounds.length<3){ if(G.cho){ JY.say(G,b.pick(G)); continue; } JY.step(G,dt,b.inp(G)); for(const e of G.ev){ if(e.k==='telegraph') pats.push(e.pat); if(e.k==='round'){ rounds.push(e.n);  } } }
  ok(rounds.join()==='1,2,3'||(G.win&&rounds.length>=1),'패턴이 차례로 열린다 (지금 '+rounds.join()+')'); ok(pats.includes('feint'),'뜸 들이기가 나온다'); }
/* 두 발: 잘 맞춘 구르기 한 번으로 둘 다 피할 수 있다 */
{ const G=JY.newFight(13); G.round=2; G.pats={aim:1,feint:1}; G.newPat='dbl'; G.u.x=150; G.y.x=280; let n=0; while(!G.ev.some(e=>e.k==='cue')&&n++<N.hz*10) JY.step(G,dt,{});
  ok(G.y.pat==='dbl','두 발 패턴 강제');
  let any=0; for(let k=0;k<30&&!any;k++){ const H=clone(G); let m=0,sh=0; while(m++<240&&!H.done){ JY.step(H,dt,m===k+1?{rollP:1,r:1}:{}); sh+=H.ev.filter(e=>e.k==='shoot').length; if(H.u.sev) break; if(sh>=2&&!H.arrows.length){ any=1; break; } } } ok(any,'두 발을 구르기 한 번으로 넘길 수 있다'); }
/* 도움: JY.N은 그대로 · 판 안 사본만 바뀐다 · 쓰러지지 않음 */
{ const before=JSON.stringify(N); const G=JY.newFight(3,{assist:{speed:.8,tele:1.4,talk:1.5,earVis:1,noDown:1}}); ok(JSON.stringify(N)===before,'도움은 JY.N을 바꾸지 않는다');
  ok(G.n.yor.draw>N.yor.draw&&G.n.arrow.v<N.arrow.v&&G.n.yor.reload>N.yor.reload,'도움 수치가 판 안 사본에'); let n=0; while(!G.done&&n++<N.hz*90) JY.step(G,dt,{}); ok(!G.down&&G.u.sev===2,'쓰러지지 않음(noDown)');
  const D=JY.newFight(3,{assist:{speed:1,tele:1}}); ok(D.as===null&&JSON.stringify(D.n)===JSON.stringify(JY.newFight(3,{}).n),'도움이 1이면 없는 것과 같다'); }
/* 보스 표 */
ok(JY.BOSS&&JY.BOSS.yor&&typeof JY.BOSS.yor.ai==='function'&&JY.BOSS.yor.knot,'보스 표(JY.BOSS.yor)');
/* 리플레이: 6비트 기록 → 같은 판 */
{ const M=[0,0,0,5,5,9,16,33,0,0,0,0,0,0,0,0,0,0,0,0,0,63]; ok(JSON.stringify(JY.recDecode(JY.recEncode(M)))===JSON.stringify(M),'기록 글자 ↔ 숫자');
  for(const [i,mk] of [[1,()=>R.bestBot()],[2,()=>R.humanBot(9)]]){ const r=R.play(500+i,mk()); const rec=JSON.parse(JSON.stringify(JY.record(r.G))); const p=JY.replay(rec); ok(p.ok&&!p.desync&&p.win===r.G.win,'기록을 다시 돌리면 같은 결과 ('+(i===1?'빈틈없는':'사람 같은')+' 봇)'); }
  const A=R.play(77,R.humanBot(4),{retry:1,burn0:60,assist:{speed:.85,earVis:1}}); const ra=JY.replay(JSON.parse(JSON.stringify(JY.record(A.G)))); ok(ra.ok,'도움 · 다시 하기 판도 기록으로 재현'); }
{ const F=R.fixtures(); ok(F.length>=3,'리플레이 기록 셋 이상 (tools/janyeol_replays/)'); let okn=0;
  for(const {f,rec} of F){ const r=JY.replay(rec); if(r.ok) okn++; else ok(false,'리플레이 '+f+' 지문이 다르다 (기록 '+rec.hash+' · 지금 '+r.hash+(r.desync?' · 어긋남':'')+') — 셈을 일부러 바꿨으면 node tools/janyeol_replay.js --rec'); }
  if(F.length) console.log('리플레이 '+okn+'/'+F.length+' 지문 같음'); }

/* 사람 같은 봇(반응이 늦고 구르기 타이밍이 흔들리고 말을 섞어 고른다) */
const HN=STAT?200:40, HS=[]; for(let i=1;i<=HN;i++) HS.push(hplay(i*7919+13,i*31+1));
const hw=HS.filter(r=>r.G.win), hrate=hw.length/HN, avg=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length), hT=avg(hw.map(r=>r.G.t));
ok(hrate>=.4&&hrate<=.98,'사람 같은 봇 승률이 너무 벗어났다 ('+(hrate*100).toFixed(0)+'%)');
if(hrate<.7||hrate>.85) note('사람 같은 봇 승률 '+(hrate*100).toFixed(0)+'% (목표 70~85%)'); if(hT<45||hT>80) note('사람 같은 봇 평균 '+hT.toFixed(0)+'초 (목표 45~80초)');
if(!HS.some(r=>r.G.stT[2]>0)) note('사람 같은 봇이 2단계를 한 번도 못 봤다');

/* ── 이야기 흐름(JY.CH · JY.story) · 장면 종류(JY.MODE) ── index.html 차례대로 읽는다 */
for(const f of ['janyeol-d0','janyeol-d2','janyeol-d4','janyeol-d5','janyeol-d6','janyeol-story','janyeol-field','janyeol-scab','janyeol-b4','janyeol-word','janyeol-final']){ const p=path.join(__dirname,'../game/'+f+'.js'); if(fs.existsSync(p)) require(p); else note('game/'+f+'.js가 없다'); }
if(JY.story){ const ST=JY.story, L=ST.lint(); for(const m of L) ok(0,'이야기 표: '+m);
  /* 대본 열쇠 · 보스 · 장면 종류가 모두 있는가는 lint가 본다. 여기서는 상태 셈 */
  const S0=ST.newS({seed:7}); ok(ST.at(S0)&&ST.at(S0).c===0&&ST.at(S0).s===0,'새 판은 서장 첫 장면에서 시작한다');
  let S=ST.clone(S0),n=0,cks=0; while(ST.at(S)&&n++<500){ const a=ST.at(S); if(ST.isCk(a.sc,a.s)) cks++; ST.apply(S,a.sc,{r:a.sc.k==='fight'?'win':'next',heat:40,lost:[]}); ST.next(S); }
  ok(!ST.at(S)&&n<500,'흐름이 끝까지 간다'); ok(cks>=(JY.CH.length),'장마다 체크포인트가 있다 ('+cks+')');
  ok(['arm','breath','ear','leg'].every(p=>S.body.includes(p)),'끝까지 가면 정해진 단절 넷이 모두 적힌다 ('+S.body.join(',')+')'); ok(S.sword==='melt'&&S.stance==='crawl','끝의 대검 · 자세 ('+S.sword+' · '+S.stance+')');
  const y=JY.CH.findIndex(c=>c.sc.some(x=>x.k==='fight'&&x.boss==='yor')); ok(y>=0,'요르 전투가 이야기 안에 있다');
  if(y>=0){ const s=JY.CH[y].sc.findIndex(x=>x.k==='fight'&&x.boss==='yor'), A=ST.stateAt(y,s,{}); ok(A.c===y&&A.s===s&&!A.body.includes('arm'),'요르 앞 상태(팔은 아직 있다)'); }
  /* 저장 거르기: 이상한 값 · 옛 꼴 · 너무 큰 sub */
  const san=ST.san({v:1,c:99,s:-4,body:['arm','x<script>'],mem:['m_coins',5],f:{a:1,'<b>':2},sub:{c:0,s:0,d:'x'.repeat(9000)}}); ok(san===null||(san.c<JY.CH.length&&!san.body.includes('x<script>')&&!(san.sub&&JSON.stringify(san.sub).length>4500)),'이야기 상태 거르기');
  ok(ST.san(null)===null&&ST.san('x')===null,'빈 상태는 null');
  const s2=ST.san(JSON.parse(JSON.stringify(ST.stateAt(4,1,{mem:['m_coins']})))); ok(s2&&s2.c===4&&s2.s===1,'저장한 상태를 다시 읽는다');
  /* 장면 종류마다: 봇으로 끝까지 · 기록 → 다시 보기가 같은가 */
  for(const k of Object.keys(JY.MODE)){ if(k==='fight') continue; const M=JY.MODE[k]; ok(typeof M.make==='function'&&typeof M.step==='function'&&typeof M.done==='function'&&typeof M.result==='function','JY.MODE.'+k+' 틀');
    const sc=(()=>{ for(const c of JY.CH) for(const x of c.sc) if(x.k===k) return x; return {k}; })(), St=ST.newS({seed:11}); St.mem=Object.keys(JY.MEM).slice(0,4);
    const r=JY.botRun(k,1234,5,sc,St); if(!r){ note('JY.MODE.'+k+'에 bot이 없다'); continue; } ok(r.done&&r.done!=='down','JY.MODE.'+k+' 봇이 끝낸다 ('+r.done+' · '+r.steps+'걸음)');
    const rec=JY.record(r.G), rp=JY.replay(JSON.parse(JSON.stringify(rec))); ok(rp.ok&&!rp.desync,'JY.MODE.'+k+' 다시 보기가 같다'); }
  /* 요르 이야기 판(story:1): 이벨의 부름 뒤 피할 수 없는 한 발로 왼팔만 · 귀는 끊기지 않는다 · 칸 3(잔불 2) */
  { const B=[1,2,3,4,5,6].map(s=>R.play(s,R.bestBot(),{story:1})); ok(B.every(r=>r.G.win&&(r.G.u.cut||[]).join()==='arm'),'요르 이야기 판: 빈틈없는 봇도 왼팔만 잃고 이긴다 ('+B.map(r=>(r.G.win?'W':'D')+(r.G.u.cut||[]).join('+')).join(' ')+')');
    ok(B.every(r=>r.G.pip===N.story.pip),'요르 이야기 판: 정해진 왼팔은 칸을 잃지 않는다');
    { let w=0; const HN2=STAT?200:60; for(let s=1;s<=HN2;s++) if(R.play(s*7919,R.humanBot(s),{story:1}).G.win) w++; ok(w>=HN2*.72,'요르 이야기 판: 사람 같은 봇이 대개 한 번에 넘는다 '+w+'/'+HN2); if(STAT) console.log('[4장 요르 이야기 판] 사람 같은 봇 '+w+'/'+HN2); }
    const H=[1,2,3,4,5,6,7,8].map(s=>R.play(s,R.humanBot(s),{story:1})); ok(H.every(r=>!(r.G.u.cut||[]).includes('ear')),'요르 이야기 판: 귀는 끊기지 않는다');
    ok(H.filter(r=>r.G.down).every(r=>r.G.pip<=0),'요르 이야기 판: 칸이 다 없어져야 쓰러진다');
    const E=JY.newFight(3,{story:1,ember:1}); ok(E.pip===N.story.pipE,'잔불 이야기 판의 칸');
    const F=JY.newFight(3,{}); ok(F.pip==null&&!F.story,'맛보기 판에는 칸이 없다'); }
  /* 아직 글이 없는 자리 */
  let todo=0; for(const k of Object.keys(JY.TXT||{})) for(const l of JY.TXT[k]) if(l&&typeof l.t==='string'&&/^\(준비 중\)/.test(l.t)) todo++;
  if(todo) note('준비 중인 대사 '+todo+'줄');
  /* 연출 규칙: 크게 내리치는 줄(w)은 JY.HEAVY 넷만 · 핵심 줄 체류 표의 줄이 대본에 있다 · 얼굴 대상 세상 카메라 z≥3 알림(얼굴 박자는 근접 패널로 · 세상 확대는 2배까지) */
  { const HV=JY.HEAVY||[], heavyOff=[], holdSeen={}, faceZ=[]; const FACE=/^(ulan|ibel|yor|boss|mira|dorn|fei|noin|company)$/;
    for(const k of Object.keys(JY.TXT||{})) for(const l of JY.TXT[k]){ if(!l) continue; if(typeof l.t==='string'){ if(JY.HOLD&&JY.HOLD[l.t]) holdSeen[l.t]=1; if(l.w&&!HV.some(r=>r.test(l.t))) heavyOff.push(l.t); }
      if((l.cut==='look'||l.cut==='cam')&&+l.z>=3&&FACE.test(String(l.at||''))) faceZ.push(k+':'+l.at); }
    for(const k of Object.keys(JY.CHO||{})) for(const c of (JY.CHO[k]||[])){ if(c&&typeof c.t==='string') holdSeen[c.t]=1; for(const r of (c&&Array.isArray(c.reply)?c.reply:[])) if(r&&typeof r.t==='string') holdSeen[r.t]=1; }
    ok(HV.length===4,'크게 내리치는 줄 목록은 넷');
    for(const t of Object.keys(JY.HOLD||{})) ok(holdSeen[t],'체류 표의 줄이 대본에 있다: '+t);
    if(heavyOff.length) note('w가 붙었지만 크게 내리치지 않는 줄(보통 자막 + 체류) '+heavyOff.length+'줄');
    if(faceZ.length) note('얼굴 대상 세상 카메라 z≥3(화면에서는 2배로 묶인다) '+faceZ.length+'곳: '+faceZ.slice(0,6).join(' · ')); }
} else note('JY.story가 없다');

/* ── 6장 절망(JY.MODE.final · game/janyeol-final.js · 대본 game/janyeol-d6.js) ── */
if(JY.MODE&&JY.MODE.final&&JY.MEM){ const MF=JY.MODE.final, F=MF.F, MK=Object.keys(JY.MEM);
  ok(MK.length===25,'기억 카드 25장 ('+MK.length+')');
  for(const id of MK){ const m=JY.MEM[id]; ok(m&&typeof m.t==='string'&&m.t&&['good','held'].includes(m.kind)&&['cut','ember','own'].includes(m.get)&&Array.isArray(m.txt)&&m.txt.length===2&&typeof m.burn==='string'&&m.burn&&m.icon==='mem_icon_'+id.slice(2),'기억 카드 꼴 '+id); }
  ok(MK.filter(id=>JY.MEM[id].last).length===1,'맨 끝 카드는 하나');
  for(const k of ['t_forty','t_keep','t_noback','t_match','t_all']) ok(JY.TRO&&JY.TRO[k]&&JY.TRO[k].t,'6장 트로피 '+k);
  for(const k of ['c6_open','fin_block','fin_rage','fin_chest','fin_chest_hold','fin_ignite','fin_futile','fin_scorch','fin_40','fin_bottomless','fin_ibel','fin_throw','fin_noback','fin_back','fin_cut','fin_fail','fin_bottom','fin_embers','fin_names','fin_steps','fin_nothing','fin_call','fin_answer','fin_named','fin_last','fin_close','c6_end'])
    ok(Array.isArray(JY.TXT[k])&&JY.TXT[k].some(l=>l&&l.t),'6장 대본 '+k);
  ok(JY.TXT.fin_names.filter(l=>l&&l.t).length===7&&JY.TXT.fin_steps.filter(l=>l&&l.t).length===7&&JY.TXT.fin_last.filter(l=>l&&l.t).length===4,'불티 이름 일곱 · 세 걸음 줄 일곱 · 마지막 밀기 줄 넷');
  ok(JY.TXT.fin_ignite.filter(l=>l&&l.cut==='f6_auto').length===3,'저절로 타는 기억 자리 셋');
  ok(JY.CHO&&JY.CHO.fin_name&&JY.CHO.fin_name.length===1&&JY.CHO.fin_name[0].t==='울란. 이벨의 호위.','이름 칸은 하나');
  ok(JY.TXT.fin_call.some(l=>l&&l.t==='ㅡ용사여.'),'「ㅡ용사여.」');
  /* 한 판(사건 수 · 진 횟수 · 남긴 카드) */
  const run6=(seed,o,bo)=>{ const G=MF.make(seed,o||{},null), b=MF.bot(seed,bo||{}), E={}; let n=0, tB=0;
    while(!MF.done(G)&&n++<60*900){ if(G.cho){ MF.say(G,0); continue; } G.ev=[]; MF.step(G,1/60,b.inp(G)); if(G.ph==='B') tB+=1/60; for(const e of G.ev){ E[e.k]=(E[e.k]||0)+1; if(e.k==='rhit') E['rhit_'+e.r]=(E['rhit_'+e.r]||0)+1; } }
    return {G,E,win:MF.done(G)==='win',fails:E.fail||0,t:G.t,tB}; };
  const req=[], HR=[1,2,3,4,5,6,7,8].map(s=>run6(s*17,{mem:req})), RR=[1,2,3,4,5,6,7,8].map(s=>run6(s*17,{mem:req},{bot:'random'}));
  ok(HR.every(r=>r.win)&&RR.every(r=>r.win),'6장은 끝내 진다 해도 다시 해서 끝난다(봇 둘)');
  ok(HR.every(r=>r.tB>=35&&r.tB<=95),'6장 맞대결 길이 35~95초 ('+HR.map(r=>r.tB.toFixed(0)).join(',')+')');
  ok(HR.filter(r=>r.fails===0).length>=7&&HR.every(r=>r.fails<=2),'6장: 사람 같은 봇은 반드시 얻는 카드만으로 대개 첫 판에 넘는다 ('+HR.map(r=>r.fails).join(',')+')');
  ok(RR.filter(r=>r.fails>0).length>=6,'6장: 받아내지 않고 누르고만 있는 봇은 대개 진다(누르기만으로는 못 이긴다) ('+RR.map(r=>r.fails).join(',')+')');
  { const SL=[1,2,3,4,5,6,7,8,9,10,11,12].map(s=>run6(s*31,{mem:req},{bot:'sloppy'})); const f=SL.filter(r=>r.fails===0).length/SL.length; ok(SL.every(r=>r.win)&&f>=.6,'6장: 받아내기가 서툰 봇도 대개 첫 판에 넘는다 ('+Math.round(f*100)+'%)'); }
  { const I=MF.make(7,{mem:req,atB:1},null), b=MF.bot(7,{bot:'idle'}); let n=0, pk=0; while(I.ph==='B'&&n++<60*40){ I.ev=[]; MF.step(I,1/60,b.inp(I)); for(const e of I.ev) if(e.k==='picked') pk++; }
    ok(pk>=1&&I.fl!==undefined,'6장: 아무것도 안 눌러도 고르기는 저절로 넘어간다(멈추지 않는다)'); }
  { const r=HR[0], G=r.G; ok(new Set(G.burned).size===G.burned.length&&G.burned.length+G.kept.length===MF.handOf(G.o).length,'탄 카드 + 남긴 카드 = 손에 든 카드');
    ok(G.burned.every(id=>JY.MEM[id])&&MF.result(G).burned.length===G.burned.length,'결과의 burned');
    ok(r.E.ember===6&&r.E.efall===6&&r.E.and===1&&r.E.sever===3&&r.E.walk===3&&r.E.call===1&&r.E.answer===1&&r.E.close===1,'불티 여섯(내려와 건너옴) · 세 걸음(끊김 셋) · 부름 · 대답 · 닫힘');
    ok(r.E.push>=6&&r.E.rtell>=6&&(r.E.rhit_parry||0)>=3&&r.E.pick>=3&&r.E.picked>=3&&r.E.forty===1&&r.E.after>=1,'6장 길항: 밀기 · 자르기 예고 · 받아치기 · 고르기 · 마흔 번째 · 그 뒤 줄지어 타기가 다 나온다 ('+['push','rtell','rhit_parry','rhit_block','rhit_cut','rhit_miss','pick','after','stag'].map(k=>k+' '+(r.E[k]||0)).join(' · ')+')');
    ok(r.E.phase>=2&&r.E.line>=6,'6장: 균열 단계가 두 번 바뀌고 걸음마다의 줄이 나온다');
    const fn=G.ev; ok(Array.isArray(fn),'사건 목록'); }
  { const A=run6(99,{mem:MK}); ok(A.win&&A.fails===0&&A.G.tro.includes('t_all'),'카드를 모두 가지면 넉넉하다 (남긴 '+A.G.kept.length+'장)'); }
  { const E2=[1,2,3].map(s=>run6(s*29,{mem:req,ember:1})); ok(E2.every(r=>r.win),'잔불 6장도 끝난다 ('+E2.map(r=>r.fails).join(',')+')'); }
  { const B=MF.make(5,{mem:req,atB:1},null); ok(B.ph==='B'&&B.units===F.auto*B.auto.length&&B.auto.length===3,'체크포인트(B 처음): 저절로 탄 셋'); }
  { const a=run6(3,{mem:req}), b=run6(3,{mem:req}); ok(a.G.burned.join()===b.G.burned.join()&&a.t===b.t,'6장: 같은 씨앗이면 같은 판'); }
  if(STAT) console.log('[6장] 사람 같은 봇 진 횟수 '+HR.map(r=>r.fails).join(',')+' · 남긴 카드 '+HR.map(r=>r.G.kept.length).join(',')+' · 맞대결 '+HR.map(r=>r.tB.toFixed(0)).join(',')+'초 · 전체 '+HR.map(r=>r.t.toFixed(0)).join(',')+'초 · 아무거나 봇 진 횟수 '+RR.map(r=>r.fails).join(','));
}

/* ── 5장 단장 · 말의 전투(JY.MODE.word · game/janyeol-word.js · 대본 game/janyeol-d5.js) ── WORD 몫. 이 묶음만 고친다 */
if(JY.MODE&&JY.MODE.word){ const MW=JY.MODE.word, WN=JY.WN||{};
  ok(typeof MW.bot==='function'&&MW.v>=1,'5장: 봇이 있다');
  ok(JY.WORD&&JY.WORD.glyph&&JY.WORD.glyph.length===5&&JY.WORD.true&&JY.WORD.true.length===2,'5장: 글자 덩이 다섯 · 흰 말 두 줄');
  for(const k of ['c5_open','w_say','w_land','w_cut','w_hit','w_ow','w_down','w_silence','w_flame','w_layer','c5_flame']) ok(Array.isArray(JY.TXT[k])&&JY.TXT[k].some(l=>l&&l.t),'5장 대본 '+k);
  ok(JY.TXT.w_say.filter(l=>l&&l.t).length===5,'5장: 화난 말 다섯 줄');
  ok(JY.CHO&&JY.CHO.w_true&&JY.CHO.w_true.length===1&&JY.CHO.w_true[0].t==='..빌려 간 돈은 안 갚아도 돼.','5장: 마지막 선택은 한 줄');
  ok(JY.TXT.c5_flame.some(l=>l&&l.t==='..많이 컸구나.'),'「..많이 컸구나.」');
  ok(JY.TRO&&JY.TRO.t_answer&&JY.TRO.t_grown,'5장 트로피 t_answer · t_grown');
  /* 한 판: 사건 수 · 걸린 시간. 선택은 열리면 바로 고른다 */
  const runW=(seed,bs,o,bo)=>{ const G=MW.make(seed,o||{},null), b=MW.bot(bs,Object.assign({},o||{},bo||{})), E={}; let n=0;
    while(!MW.done(G)&&n++<60*600){ if(G.cho){ MW.say(G,0); continue; } G.ev=[]; MW.step(G,1/60,b.inp?b.inp(G):b(G)); for(const e of G.ev) E[e.k]=(E[e.k]||0)+1; }
    return {G,E,done:MW.done(G)}; };
  /* 체크포인트에서 다시: 고친 판 여러 번 = 진 횟수 */
  const tries=(seed,o,bo)=>{ for(let k=0;k<12;k++){ const r=runW(seed+k*101,seed*7+k,o,bo); if(r.done==='win') return {k,r}; } return {k:12,r:null}; };
  const HN=STAT?200:24, HC=[], SC=[], EC=[];
  for(let i=0;i<HN;i++){ HC.push(tries(1000+i*7,{})); SC.push(tries(2000+i*7,{},{sloppy:1})); EC.push(tries(3000+i*7,{ember:1},{sloppy:1})); }
  const hist=A=>{ const h={}; A.forEach(t=>h[t.k+1]=(h[t.k+1]||0)+1); return JSON.stringify(h); };
  ok(HC.every(t=>t.r)&&SC.every(t=>t.r)&&EC.every(t=>t.r),'5장: 막힌 판이 없다(봇 셋 모두 끝낸다)');
  ok(HC.filter(t=>t.k===0).length>=HN*.85&&HC.every(t=>t.k<=2),'5장: 조심스러운 봇은 1~3번 안에 넘는다 '+hist(HC));
  { const f=SC.filter(t=>t.k===0).length/HN; ok(f>=.55&&f<=.92&&SC.filter(t=>t.k<=2).length>=HN*.85,'5장: 사람 같은(서툰) 봇은 첫 판에 대개 넘고(55~92%) 3번 안에 거의 다 넘는다 '+hist(SC)); }
  ok(EC.filter(t=>t.k<=7).length>=HN*.8,'5장 잔불: 서툰 봇도 끝내 넘는다 '+hist(EC));
  { const tm=HC.filter(t=>t.r).map(t=>t.r.G.t).sort((p,q)=>p-q); ok(tm[tm.length>>1]>=28,'5장: 한 판이 짧지 않다(중앙 '+(tm[tm.length>>1]||0).toFixed(1)+'초)'); }
  { const r=HC[0].r, G=r.G, E=r.E; ok(G.said===5&&E.land===5&&E.still>=1&&E.phase===4&&E.recoil===4&&E.silence===1&&E.true===1&&E.layer===3&&E.win===1,'5장: 다섯 말이 모두 닿고 · 침묵 · 흰 말 · 실 세 겹 ('+JSON.stringify(E)+')');
    ok(G.layer===0&&MW.result(G).flag.won_boss===1,'5장: 실이 다 타고 단장이 풀린다');
    ok((E.bend||0)>=1&&!(E.hit>0&&G.ph==='true'),'5장: 흰 말에 베기가 비켜 간다'); }
  { const seen={}; for(let i=0;i<6;i++){ const G=MW.make(4000+i,{},null), b=MW.bot(i,{}); let n=0; while(!MW.done(G)&&n++<60*300){ if(G.cho){ MW.say(G,0); continue; } G.ev=[]; MW.step(G,1/60,b.inp(G)); for(const e of G.ev) if(e.k==='sweepTell') seen[e.pat]=(seen[e.pat]||0)+1; } }
    ok(['sweep','snip','lash'].every(k=>seen[k]>0),'5장: 균열의 수가 단계마다 늘어난다(베기 · 끊기 · 내리꽂기 '+JSON.stringify(seen)+')'); }
  { const G=MW.make(5,{},null); ok(G.ph==='fight'&&!G.cho,'5장: 다시 하면 바로 전투에서 시작한다');
    let n=0; while(!G.sw.pv&&n++<60*WN.first+60){ G.ev=[]; MW.step(G,1/60,{}); } ok(G.sw.pv&&n<=60*(WN.first+.1),'5장: 첫 베기 예고가 곧 뜬다');
    ok(!MW.say(G,0),'5장: 침묵 전에는 마지막 말을 할 수 없다'); }
  { const a=runW(77,9,{}), b=runW(77,9,{}); ok(MW.hash(a.G)===MW.hash(b.G)&&a.G.t===b.G.t,'5장: 같은 씨앗이면 같은 판');
    const r=JY.botRun('word',77,9,{},null); const rec=JY.record(r.G), rp=JY.replay(JSON.parse(JSON.stringify(rec))); ok(rp.ok&&!rp.desync,'5장: 다시 보기가 같다'); }
  if(STAT){ const med=A=>{ const t=A.filter(x=>x.r).map(x=>x.r.G.t).sort((p,q)=>p-q); return t.length?t[t.length>>1].toFixed(1):'-'; };
    console.log('[5장] 조심스러운 봇 진 횟수 '+hist(HC)+' · 중앙 '+med(HC)+'초 · 서툰 봇 '+hist(SC)+' · 중앙 '+med(SC)+'초 · 잔불 서툰 봇 '+hist(EC)+' · 중앙 '+med(EC)+'초'); }
  /* PLAY 3단계: 첫 말 전에는 맞아도 칸이 줄지 않는다 · 손을 놓아도 울란이 스스로 첫 말을 꺼낸다 · 누르고 있다 놓으면 큰 말 */
  { const G=JY.mnew('word',5,{},{}); let n=0, self=0; while(!JY.mdone(G)&&G.said===0&&n++<N.hz*60){ JY.mstep(G,dt,{}); if(G.ev.some(e=>e.k==='send'&&e.self)) self=1; }
    ok(G.pip===WN.pips&&self,'5장: 첫 말 전에는 칸이 줄지 않고 · 가만히 있으면 울란이 스스로 첫 말을 꺼낸다 (칸 '+G.pip+' · 스스로 '+self+')'); }
  { const G=JY.mnew('word',7,{},{}); let big=-1; for(let n=0;n<N.hz*2;n++){ JY.mstep(G,dt,{talk:n<N.hz*.8?1:0,talkP:n===0?1:0}); const e=G.ev.find(e=>e.k==='send'); if(e) big=e.big; }
    ok(big===1,'5장: 부르기를 누르고 있다 놓으면 큰 말이 날아간다'); }
} else note('JY.MODE.word가 없다');

/* ── FIELD: 걷기 장면 일곱(서장 대장간 · 1장 설원 · 3장 갱도 · 3장 도망 · 종장 재 · 길 · 화로) ──
   빈틈없는 봇 · 사람 같은 봇(bot:'human')이 끝까지 가고 · 같은 씨앗이면 같은 판 · 다시 보기가 같다 · 3장 도망은 1~3번 안에 넘는다 */
if(JY.MODE&&JY.MODE.field&&JY.MODE.field.IDS){ const FD=JY.MODE.field, FN=STAT?100:20, MK=Object.keys(JY.MEM||{}).slice(0,6);
  for(const id of FD.IDS){ for(const em of [0,1]){ const S0={mem:id==='c7_road'?MK:[],burned:id==='c7_road'?MK.slice(0,2):[],ember:em,f:{c1order:213}};
      let fine=0,hum=0,tries=[]; const H=[];
      for(let i=1;i<=FN;i++){ const r=JY.botRun('field',i*7919+id.length,i,{id},S0); if(r.done==='next') fine++;
        let k=0; for(;k<3;k++){ const h=JY.botRun('field',i*104729+k*31+id.length,i*13+k,{id,bot:'human',retry:k?1:0},S0); if(k===0) H.push(h); if(h.done==='next') break; } if(k<3) hum++; tries.push(k); }
      ok(fine===FN,'걷기 '+id+(em?' (잔불)':'')+': 빈틈없는 봇이 끝까지 간다 '+fine+'/'+FN);
      ok(hum>=FN*.9,'걷기 '+id+(em?' (잔불)':'')+': 사람 같은 봇이 1~3번 안에 넘는다 '+hum+'/'+FN);
      const a=JY.botRun('field',4242,7,{id},S0), b=JY.botRun('field',4242,7,{id},S0); ok(JY.mhash(a.G)===JY.mhash(b.G)&&a.G.t===b.G.t,'걷기 '+id+(em?' (잔불)':'')+': 같은 씨앗이면 같은 판');
      const rp=JY.replay(JSON.parse(JSON.stringify(JY.record(a.G)))); ok(rp.ok&&!rp.desync&&rp.done==='next','걷기 '+id+(em?' (잔불)':'')+': 다시 보기가 같다');
      if(STAT) console.log('[걷기 '+id+(em?' 잔불':'')+'] 사람 같은 봇 첫 판 '+avg(H.map(h=>h.G.t)).toFixed(1)+'초 · 다시 한 횟수 평균 '+avg(tries).toFixed(2)+(id==='c3_escape'?' · 남은 칸 '+avg(H.map(h=>h.G.pip|0)).toFixed(2):'')+(id==='c1_snow'?' · 주운 불티 '+avg(H.map(h=>h.G.picked|0)).toFixed(1):'')); } }
  { const r=JY.botRun('field',77,3,{id:'c1_snow'},{mem:[],f:{}}), res=FD.result(r.G); ok(res.mem.length===8&&res.flag&&String(res.flag.c1order).length===3,'걷기 c1_snow: 기억 여덟 · 단원 이야기 차례가 남는다'); }
  { const r=JY.botRun('field',77,3,{id:'c0_forge'},{mem:[],f:{}}), res=FD.result(r.G); ok((res.tro||[]).includes('t_silver')&&res.flag&&'cho_c0_reason' in res.flag,'걷기 c0_forge: 고른 말과 트로피가 남는다'); }
  { const G=JY.mnew('field',5,{id:'c3_escape'},{mem:[]}); let n=0; while(!JY.mdone(G)&&n++<60*120) JY.mstep(G,dt,{}); ok(JY.mdone(G)==='down','걷기 c3_escape: 아무것도 안 하면 실에 닿아 쓰러진다'); }
  { const miss=[]; const src=fs.readFileSync(path.join(__dirname,'../game/janyeol-field.js'),'utf8'); for(const m of src.matchAll(/(?:play|line)\(G,'([a-z0-9_]+)'[,)]/g)) if(!(JY.txt(m[1])||[]).length) miss.push(m[1]); ok(!miss.length,'걷기: 셈이 부르는 대본이 모두 있다'+(miss.length?' (없음 '+miss.join(' · ')+')':'')); }
} else note('걷기 장면(JY.MODE.field)이 없다');

/* 4장 미라 · 도른 · 페이(B4): 사람 같은 봇은 1~3번 안에 넘고 · 말하지 않으면 못 이기고 · 정해진 단절만 끊기고 · 다시 보기가 같다 */
if(JY.B4&&JY.BOSS&&JY.BOSS.mira&&JY.BOSS.dorn&&JY.BOSS.fei){ const B4=JY.B4, BN=STAT?144:48, SEV={mira:'breath',dorn:'ear',fei:null};
  /* 목표(사람 같은 봇 · 첫 판): 미라 · 도른 65~90% · 45~75초 · 페이는 더 너그럽게(97% 이하 · 서툰 봇은 진다) · 단계마다의 새 패턴이 실제로 나온다 */
  const AIM={mira:[.65,.9,45,75],dorn:[.65,.9,45,75],fei:[.8,.97,40,75]}, PH={mira:G=>G.flSeen, dorn:G=>G.rebSeen||G.s2Seen, fei:G=>G.jerkI>0&&G.resistH>0};
  for(const id of ['mira','dorn','fei']){ const H=[], tr=[];
    for(let i=1;i<=BN;i++){ const G=B4.run(id,i*7919+id.length,i*31+1,{},{}); H.push(G);
      let k=0; for(;k<3;k++){ const g=k?B4.run(id,i*7919+id.length+k*101,i*31+1+k,{},{}):G; if(g.win) break; } tr.push(k); }
    const w=H.filter(G=>G.win).length, A=AIM[id], Tw=H.filter(G=>G.win).map(G=>G.t), mT=avg(Tw);
    ok(w>=BN*A[0]&&w<=BN*A[1],'4장 '+id+': 사람 같은 봇 첫 판 승률이 목표 안 '+w+'/'+BN+' ('+Math.round(A[0]*100)+'~'+Math.round(A[1]*100)+'%)');
    ok(mT>=A[2]&&mT<=A[3],'4장 '+id+': 이긴 판 평균 시간이 목표 안 '+mT.toFixed(1)+'초 ('+A[2]+'~'+A[3]+')');
    ok(H.filter(G=>G.win).every(PH[id]),'4장 '+id+': 이긴 판마다 마지막 단계의 새 패턴이 나온다');
    ok(H.filter(G=>G.win).every(G=>G.phz===3),'4장 '+id+': 이긴 판은 세 페이즈(첫 · 매듭이 탐 · 절반)를 모두 지난다');
    { const sl=[1,2,3,4,5,6,7,8].map(i=>B4.run(id,i*577+9,i*3+1,{},{mis:.5})); ok(sl.some(G=>G.down),'4장 '+id+': 서툰 봇은 질 수 있다(실패 조건이 있다) '+sl.filter(G=>G.down).length+'/8'); }
    ok(tr.filter(k=>k<3).length>=BN*.9,'4장 '+id+': 1~3번 안에 넘는다 ('+tr.filter(k=>k<3).length+'/'+BN+')');
    ok(H.every(G=>(G.lost||[]).every(p=>p===SEV[id])),'4장 '+id+': 정해진 곳 말고는 끊기지 않는다');
    if(SEV[id]) ok(H.filter(G=>G.win).every(G=>(G.lost||[]).includes(SEV[id])),'4장 '+id+': 이기면 '+SEV[id]+'이(가) 끊겨 있다');
    ok(H.every(G=>G.pip===G.pip0-G.hurt+(G.heal|0)||(G.down&&G.pip<=1)),'4장 '+id+': 칸은 스칠 때만 줄고 절정의 말에서만 하나 돌아온다');
    const nt=[1,2,3].map(i=>B4.run(id,i*13+5,i*7,{},{noTalk:1})); ok(nt.every(G=>!G.win),'4장 '+id+': 말하지 않으면 이기지 못한다');
    const a=B4.run(id,4242,77,{},{}), b=B4.run(id,4242,77,{},{}); ok(a.t===b.t&&a.win===b.win&&JY.hash(a)===JY.hash(b),'4장 '+id+': 같은 씨앗이면 같은 판');
    const rp=JY.replay(JSON.parse(JSON.stringify(JY.record(a)))); ok(rp.ok&&!rp.desync,'4장 '+id+': 다시 보기가 같다');
    { const G=JY.newFight(9,{boss:id}); ok(G.story===1&&G.boss===id&&!G.done,'4장 '+id+': 다시 하면 바로 전투에서 시작한다'); }
    if(STAT){ const T=H.filter(G=>G.win).map(G=>G.t); console.log('[4장 '+id+'] 사람 같은 봇 '+w+'/'+BN+' · 평균 '+avg(T).toFixed(1)+'초 · 스침 '+avg(H.map(G=>G.hurt|0)).toFixed(1)+' · 말하기 '+avg(H.map(G=>G.talks|0)).toFixed(1)); } }
  /* 막힘 없음: 손을 놓거나 · 한 버튼만 누르고 있거나 · 마구 눌러도 120초 안에 판이 끝난다(이기든 지든) */
  { const POL={idle:()=>({}),hold:n=>({atk:1,atkP:n===0?1:0,r:1}),mash:n=>({atk:n%8<4?1:0,atkP:n%8===0?1:0,r:n%120<60?1:0}),roll:n=>({roll:n%30<3?1:0,rollP:n%30===0?1:0,r:1})}, bad=[];
    for(const id of ['yor','mira','dorn','fei']) for(const k in POL) for(const sd of [97,194]){ const G=JY.newFight(sd,{boss:id}); let n=0; while(!G.done&&!G.cho&&n<N.hz*120){ JY.step(G,dt,POL[k](n)); n++; } if(!G.done&&!G.cho) bad.push(id+'·'+k); }
    ok(!bad.length,'4장: 손을 놓거나 한 버튼만 눌러도 120초 안에 판이 끝난다'+(bad.length?' (막힘 '+bad.join(' ')+')':'')); }
} else note('4장 미라 · 도른 · 페이가 없다');

/* ── SCAB: 2장 검집 전투(JY.MODE.scab · game/janyeol-scab.js · 대본 game/janyeol-d2.js) ── SCAB 몫. 이 묶음만 고친다
   빈틈없는 봇은 맞지 않고 이기고 · 사람 같은 봇(반응이 늦고 흘리기가 흔들린다)은 1~3번 안에 넘고 · 검은 뽑지 않고(손잡이만) · 같은 씨앗이면 같은 판 */
if(JY.MODE&&JY.MODE.scab){ const MS=JY.MODE.scab, SN=MS.N, SC=STAT?100:30, run=(s,b,o,S)=>JY.botRun('scab',s,b,Object.assign({id:'c2_guards'},o),S||{},N.hz*SN.tmax);
  ok(SN.pip===3,'2장: 맞을 수 있는 칸 셋'); ok(SN.g.spear.tele>=.45&&SN.g.sword.tele>=.35&&SN.g.pair.tele>=.5,'2장: 보초의 예고가 읽을 만큼 길다');
  ok(SN.u.roll.inv[1]-SN.u.roll.inv[0]>=SN.g.pair.act+.2,'2장: 구르기 무적이 쌍칼이 닿는 시간보다 길다');
  for(const em of [0,1]){ const S0={ember:em}, tag='2장'+(em?' (잔불)':'');
    let fine=0,zero=0,hum=0,first=0; const T=[],HH=[],tries=[];
    for(let i=1;i<=SC;i++){ const r=run(i*7919,i); if(r.done==='win'){ fine++; if(!r.G.hits) zero++; }
      let k=0; for(;k<3;k++){ const h=run(i*104729+k*31,i*13+k,{human:1,jit:.2,retry:k?1:0},S0); if(!k){ T.push(h.G.t); HH.push(h.G.hits); } if(h.done==='win'){ if(!k) first++; break; } } if(k<3) hum++; tries.push(k); }
    ok(fine===SC,tag+': 빈틈없는 봇이 이긴다 '+fine+'/'+SC); ok(zero===SC||em,tag+': 빈틈없는 봇은 한 번도 맞지 않는다 '+zero+'/'+SC);
    ok(hum>=SC*.95,tag+': 사람 같은 봇이 1~3번 안에 넘는다 '+hum+'/'+SC); ok(avg(HH)>0,tag+': 사람 같은 봇은 가끔 맞는다(너무 쉽지 않다) · 맞은 칸 평균 '+avg(HH).toFixed(2));
    if(STAT) console.log('[SCAB '+tag+'] 사람 같은 봇 첫 판 '+first+'/'+SC+' · 1~3번 '+hum+'/'+SC+' · 평균 '+avg(T).toFixed(1)+'초 · 맞은 칸 '+avg(HH).toFixed(2)+' · 다시 한 횟수 '+avg(tries).toFixed(2)); }
  { const a=run(4242,7), b=run(4242,7); ok(MS.hash(a.G)===MS.hash(b.G)&&a.G.t===b.G.t,'2장: 같은 씨앗이면 같은 판');
    const rp=JY.replay(JSON.parse(JSON.stringify(JY.record(a.G)))); ok(rp.ok&&!rp.desync,'2장: 다시 보기가 같다');
    const R2=MS.result(a.G); ok(R2.tro.includes('t_hoe')&&R2.tro.includes('t_nodraw')&&R2.tro.includes('t_shoulder')&&R2.flag.scab_hits===0,'2장: 맞지 않고 이기면 트로피 셋'); }
  /* 검은 뽑지 않는다: 공격을 누르고 있으면 손잡이만 만진다 */
  { const G=JY.mnew('scab',9,{id:'c2_guards'},{}); const ks=new Set(); for(let n=0;n<N.hz*1.2;n++){ JY.mstep(G,dt,{atk:1,atkP:n===0?1:0}); for(const e of G.ev) ks.add(e[0]||e.k); }
    ok(ks.has('hilt')&&G.hilts===1&&!ks.has('draw'),'2장: 누르고 있으면 손잡이만 만진다(뽑지 않는다)'); ok(!MS.result(Object.assign({},G,{win:1})).tro.includes('t_nodraw'),'2장: 손잡이를 만지면 「뽑지 않음」 트로피가 없다'); }
  /* 아무것도 안 하면 세 번 맞고 쓰러진다 · 다시 하면 처음부터 */
  { const G=JY.mnew('scab',5,{id:'c2_guards'},{}); let n=0; while(!JY.mdone(G)&&n++<N.hz*SN.tmax) JY.mstep(G,dt,{}); ok(JY.mdone(G)==='down'&&G.hits===SN.pip,'2장: 가만히 있으면 세 번 맞고 쓰러진다 ('+JY.mdone(G)+' · '+G.hits+')'); }
  { const miss=[]; for(const k of ['c2_open','c2_halt','c2_puk','c2_hit','c2_hilt','c2_last','c2_hoe','c2_down','c2_after','c3_cart','c3_end']) if(!(JY.txt(k)||[]).length) miss.push(k); ok(!miss.length,'2장 · 3장: 대본이 모두 있다'+(miss.length?' (없음 '+miss.join(' · ')+')':'')); }
  { const L=JY.txt('c2_hoe').filter(l=>!l.cut).map(l=>String(l.t||'')); ok(L.some(t=>t.includes('호위.')),'2장: 「호위.」로 끝난다'); }
} else note('2장 검집 전투(JY.MODE.scab)가 없다');

if(STAT){ const T=wins.map(r=>r.G.t);
  console.log('[빈틈없는 봇] 이긴 판 '+wins.length+' / '+W.length+' · 평균 '+avg(T).toFixed(1)+'초 (최소 '+Math.min(...T).toFixed(1)+' · 최대 '+Math.max(...T).toFixed(1)+')');
  console.log('[빈틈없는 봇] 평균 · 휘두름 '+avg(wins.map(r=>r.G.swings)).toFixed(1)+' · 태움 '+avg(wins.map(r=>r.G.burns)).toFixed(1)+' · 말하기 '+avg(wins.map(r=>r.G.talks)).toFixed(1)+' · 피한 화살 '+avg(wins.map(r=>r.G.dodges)).toFixed(1)+' · 끊긴 곳 '+avg(wins.map(r=>r.G.u.sev)).toFixed(2));
  const st=[0,0,0,0]; HS.forEach(r=>r.G.stT.forEach((v,j)=>st[j]+=v)); const tot=st.reduce((a,b)=>a+b,0)||1, ts=hw.map(r=>r.G.t).sort((a,b)=>a-b), q=p=>ts.length?ts[Math.min(ts.length-1,Math.floor(p*ts.length))]:0;
  const pc={}; HS.forEach(r=>(r.E.telegraph||[]).forEach(e=>pc[e.pat]=(pc[e.pat]||0)+1));
  console.log('[사람 같은 봇] 이긴 판 '+hw.length+' / '+HN+' ('+(hrate*100).toFixed(0)+'%) · 이긴 판 평균 '+hT.toFixed(1)+'초 (10% '+q(.1).toFixed(0)+' · 중앙 '+q(.5).toFixed(0)+' · 90% '+q(.9).toFixed(0)+')');
  console.log('[사람 같은 봇] 단계마다 머문 시간 · 0단계 '+(100*st[0]/tot).toFixed(0)+'% · 1단계 '+(100*st[1]/tot).toFixed(0)+'% · 2단계 '+(100*st[2]/tot).toFixed(0)+'% · 2단계를 본 판 '+HS.filter(r=>r.G.stT[2]>0).length+' / '+HN);
  console.log('[사람 같은 봇] 판마다 평균 · 말하기 '+avg(HS.map(r=>r.G.talks)).toFixed(1)+' · 밀어낸 생각 '+avg(HS.map(r=>r.G.resists)).toFixed(1)+' · 피한 화살 '+avg(HS.map(r=>r.G.dodges)).toFixed(1)+' · 끊긴 곳 '+avg(HS.map(r=>r.G.u.sev)).toFixed(2)+' · 후딜 끊기 '+avg(HS.map(r=>r.G.cancels)).toFixed(1)+' · 쌓인 입력 '+avg(HS.map(r=>r.G.bufUsed)).toFixed(1));
  console.log('[사람 같은 봇] 패턴 '+Object.keys(pc).map(k=>k+' '+pc[k]).join(' · ')); }
if(bad){ console.log('잔열 점검 실패 '+bad+'개'); process.exit(1); }
console.log('잔열 점검 통과'+(warn?' (알림 '+warn+')':'')+' · 빈틈없는 봇 '+wins.length+'/'+W.length+'승 · 평균 '+(wins.reduce((a,r)=>a+r.G.t,0)/Math.max(1,wins.length)).toFixed(1)+'초 · 사람 같은 봇 '+(hrate*100).toFixed(0)+'% · '+hT.toFixed(0)+'초');
