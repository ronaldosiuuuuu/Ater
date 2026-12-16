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
for(const k of N.talk.rounds){ const L=JY.cho(k); ok(L.length>=2&&L.length<=4,'말하기 선택지 수 '+k);
  for(const [i,c] of L.entries()){ ok(c&&typeof c.t==='string'&&c.t&&Number.isFinite(c.heat)&&c.heat>=0&&c.heat<=60,'말하기 꼴 '+k+'['+i+']'); ok(Array.isArray(c.reply)&&c.reply.every(r=>r&&typeof r.t==='string'),'말하기 대답 '+k+'['+i+']'); }
  ok(Math.max(...L.map(c=>+c.heat||0))>=N.heat.st[1]-N.heat.start+4,'말하기 '+k+'에 1단계까지 올릴 말이 있다'); }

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
for(const r of wins){ ok(r.G.t<=180,'이기는 데 3분 이내 (씨앗 '+r.G.seed+' · '+r.G.t.toFixed(1)+'초)'); ok(r.G.burns>=Math.ceil(N.burn.max/N.burn.per[2]),'태운 횟수가 너무 적다'); ok(r.E.knot&&r.E.knot.length===1,'이벨의 외침은 한 번'); ok(r.E.talkok&&r.G.talks>=1,'말하기를 한 번 이상 했다'); ok(r.E.win&&r.E.win.length===1,'이기면 win 사건 하나'); }
{ const r=W[0]; ok(r.E.warn&&r.E.warn.length>=2,'시위를 당기는 예고가 있다'); ok(r.E.telegraph&&r.E.telegraph.every(e=>e.k==='telegraph'&&typeof e.pat==='string'),'예고에 패턴 이름(telegraph.pat)');
  ok(r.E.hit&&r.E.hit.every(e=>Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.dir)&&Number.isFinite(e.big)),'hit 사건에 x · y · dir · big'); ok(r.E.cue&&r.E.cue.length>=2,'쏘기 직전 번쩍임(cue)'); }
{ let d=0; for(const r of W) d+=(r.E.desp||[]).length; ok(d>=1,'절망의 생각이 끼어든다'); }
/* 말없이 베기만 하면 태우지 못한다(잔열은 때려서 차지 않는다) */
{ const r=play(99,{noTalk:1}); ok(!r.G.win,'말하지 않으면 이길 수 없다'); ok(r.G.burn===0,'말하지 않으면 태운 양 0 (지금 '+r.G.burn+')'); ok((r.E.cold||[]).length+(r.E.clang||[]).length>0,'식은 검이 닿으면 아무 일도 없다는 표시'); }
/* 고르지 못한 말만 하면 1단계에 닿지 못한다 */
{ const r=play(5,{worst:1}); ok(!r.G.win,'가장 약한 말만 하면 이기지 못한다'); }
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
{ const best=k=>R.bestBot().pick({cho:k}); const G=JY.newFight(1); G.cho='yor1'; JY.say(G,best('yor1')); G.cho='yor2'; JY.say(G,best('yor2')); G.cho='yor3'; JY.say(G,best('yor3')); G.cho='yor3'; JY.say(G,best('yor3')); ok(G.heat<=N.heat.cap&&G.stage===2,'잔열 상한 · 2단계');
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
  ok(!G.talkOk&&G.tg>0,'틈이 막 닫힘'); JY.step(G,dt,{talkP:1}); ok(!!G.cho,'닫힌 직후 누른 말하기를 받는다'); }
/* 절망 밀어내기 */
{ const G=JY.newFight(5); G.heat=60; G.stage=1; G.despT=.05; let n=0; while(!G.think&&n++<30) JY.step(G,dt,{});
  ok(!!G.think,'생각이 뜨면 밀어낼 틈(think)'); const a=clone(G),b=clone(G); JY.step(a,dt,{talkP:1}); JY.step(b,dt,{});
  ok(a.ev.some(e=>e.k==='resist')&&a.heat>b.heat&&a.u.droop===0,'0.6초 안에 말하기를 누르면 절반을 돌려받고 처지지 않는다'); ok(!a.cho,'밀어내는 누름은 선택지를 열지 않는다'); }
/* 요르는 울란이 휘두르는 중에 물러나 칼을 지우지 않는다 */
{ let bad1=0; for(let s=1;s<=6;s++){ const G=JY.newFight(s*31),b=R.humanBot(s); let n=0; while(!G.done&&n++<N.hz*100){ if(G.cho){ JY.say(G,b.pick(G)); continue; } const sw=G.u.st==='atk'&&(N.u.atk.t-G.u.sT)<N.u.atk.hit[1]-1e-9&&G.u.arm; JY.step(G,dt,b.inp(G)); if(sw&&G.ev.some(e=>e.k==='back')) bad1++; } } ok(!bad1,'휘두르는 중에 물러나지 않는다 ('+bad1+')'); }
/* 패턴: 말한 횟수마다 하나씩 열리고, 열린 뒤 첫 시위는 그 패턴 · round 사건 */
{ const G=JY.newFight(8); const pats=[],rounds=[]; const b=R.bestBot(); let n=0;
  while(!G.done&&n++<N.hz*200&&rounds.length<3){ if(G.cho){ JY.say(G,b.pick(G)); continue; } JY.step(G,dt,b.inp(G)); for(const e of G.ev){ if(e.k==='telegraph') pats.push(e.pat); if(e.k==='round'){ rounds.push(e.n); ok(G.ev.some(x=>x.k==='line'&&x.key==='round'+e.n),'round 사건과 대사 round'+e.n); } } }
  ok(rounds.join()==='1,2,3'||(G.win&&rounds.length>=1),'패턴이 차례로 열린다 (지금 '+rounds.join()+')'); ok(pats.includes('feint'),'뜸 들이기가 나온다'); }
/* 두 발: 잘 맞춘 구르기 한 번으로 둘 다 피할 수 있다 */
{ const G=JY.newFight(13); G.round=2; G.pats={aim:1,feint:1}; G.newPat='dbl'; G.u.x=150; G.y.x=280; let n=0; while(!G.ev.some(e=>e.k==='cue')&&n++<N.hz*10) JY.step(G,dt,{});
  ok(G.y.pat==='dbl','두 발 패턴 강제');
  let any=0; for(let k=0;k<30&&!any;k++){ const H=clone(G); let m=0,sh=0; while(m++<240&&!H.done){ JY.step(H,dt,m===k+1?{rollP:1,r:1}:{}); sh+=H.ev.filter(e=>e.k==='shoot').length; if(H.u.sev) break; if(sh>=2&&!H.arrows.length){ any=1; break; } } } ok(any,'두 발을 구르기 한 번으로 넘길 수 있다'); }
/* 도움: JY.N은 그대로 · 판 안 사본만 바뀐다 · 쓰러지지 않음 */
{ const before=JSON.stringify(N); const G=JY.newFight(3,{assist:{speed:.8,tele:1.4,talk:1.5,earVis:1,noDown:1}}); ok(JSON.stringify(N)===before,'도움은 JY.N을 바꾸지 않는다');
  ok(G.n.yor.draw>N.yor.draw&&G.n.arrow.v<N.arrow.v&&G.n.yor.reload>N.yor.reload,'도움 수치가 판 안 사본에'); let n=0; while(!G.done&&n++<N.hz*90) JY.step(G,dt,{}); ok(!G.down&&G.u.sev===2,'쓰러지지 않음(noDown)');
  const D=JY.newFight(3,{assist:{speed:1,tele:1}}); ok(D.as===null&&JSON.stringify(D.n)===before,'도움이 1이면 없는 것과 같다'); }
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
if(hrate<.7||hrate>.85) note('사람 같은 봇 승률 '+(hrate*100).toFixed(0)+'% (목표 70~85%)'); if(hT<70||hT>120) note('사람 같은 봇 평균 '+hT.toFixed(0)+'초 (목표 70~120초)');
if(!HS.some(r=>r.G.stT[2]>0)) note('사람 같은 봇이 2단계를 한 번도 못 봤다');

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
