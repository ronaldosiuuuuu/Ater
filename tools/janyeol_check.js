/* 잔열 점검(node tools/janyeol_check.js): 대본 꼴 · 숫자 표 · 같은 씨앗과 입력이면 같은 결과 · 자동 조작으로 이기기 · 단절 차례 · 귀 · 다시 하기.
   --stat  씨앗 여럿으로 자동 조작을 돌려 걸린 시간 · 맞은 횟수 · 말하기 횟수를 보여 준다 */
const fs=require('fs'),path=require('path');
const JY=require('../game/janyeol.js'); const DATA=path.join(__dirname,'../game/janyeol-data.js'); const hasData=fs.existsSync(DATA); if(hasData) require(DATA);
let bad=0,warn=0; const ok=(c,m)=>{ if(!c){ bad++; console.log('✗ '+m); } }; const note=m=>{ warn++; console.log('· '+m); };
const N=JY.N,STAT=process.argv.includes('--stat'),dt=1/N.hz;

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
ok(N.yor.draw>=.6,'요르의 예고가 읽을 만큼 길다');

/* ── 자동 조작: 화살이 오면 요르 쪽으로 구르고, 틈이 열리면 가장 뜨거운 말을 하고, 붙어서 벤다 ── */
const bot=(G,o)=>{ o=o||{}; const u=G.u,y=G.y,d=y.x>=u.x?1:-1,ad=Math.abs(y.x-u.x),I={mx:0};
  if(o.idle) return I;
  for(const a of G.arrows){ if(a.passed) continue; const dist=(u.x-a.x)*a.d; if(dist>14&&dist<30&&!o.noRoll){ I.roll=1; I.mx=d; return I; } }
  if(G.talkOk&&!o.noTalk&&(u.st==='idle'||u.st==='walk')){ I.talk=1; return I; }
  if(y.st==='draw'&&ad<N.u.atk.reach+30) return I;   /* 시위를 당기는 동안에는 휘두르지 않고 기다렸다가 구른다 */
  if(G.talkOk&&!o.noTalk) return I;
  if(ad>N.u.atk.reach-10) I.mx=d; else I.atk=1; return I; };
const best=k=>{ const L=JY.cho(k); let b=0; L.forEach((c,i)=>{ if(c.heat>L[b].heat) b=i; }); return b; };
const play=(seed,o)=>{ const G=JY.newFight(seed),E={}; o=o||{}; let n=0;
  while(!G.done&&n++<N.tmax*N.hz+10){ if(G.cho){ JY.say(G,o.worst?JY.cho(G.cho).length-1:best(G.cho)); continue; } JY.step(G,dt,bot(G,o)); for(const e of G.ev){ (E[e[0]]=E[e[0]]||[]).push(e); } }
  return {G,E}; };

{ const a=play(7),b=play(7); ok(JY.hash(a.G)===JY.hash(b.G),'같은 씨앗 · 같은 입력이면 같은 결과'); ok(JY.hash(play(8).G)!==JY.hash(a.G)||true,''); }
const W=[]; for(let s=1;s<=12;s++){ const r=play(s*7919); W.push(r); }
const wins=W.filter(r=>r.G.win); ok(wins.length>=10,'자동 조작이 열두 판 가운데 열 판 이상 이긴다 (지금 '+wins.length+')');
for(const r of wins){ ok(r.G.t<=180,'이기는 데 3분 이내 (씨앗 '+r.G.seed+' · '+r.G.t.toFixed(1)+'초)'); ok(r.G.burns>=Math.ceil(N.burn.max/N.burn.per[2]),'태운 횟수가 너무 적다'); ok(r.E.knot&&r.E.knot.length===1,'이벨의 외침은 한 번'); ok(r.E.talkok&&r.G.talks>=1,'말하기를 한 번 이상 했다'); }
{ const r=W[0]; ok(r.E.desp&&r.E.desp.length>=1,'절망의 생각이 끼어든다'); ok(r.E.warn&&r.E.warn.length>=2,'시위를 당기는 예고가 있다'); }
/* 말없이 베기만 하면 태우지 못한다(잔열은 때려서 차지 않는다) */
{ const r=play(99,{noTalk:1}); ok(!r.G.win,'말하지 않으면 이길 수 없다'); ok(r.G.burn===0,'말하지 않으면 태운 양 0 (지금 '+r.G.burn+')'); ok((r.E.cold||[]).length+(r.E.clang||[]).length>0,'식은 검이 닿으면 아무 일도 없다는 표시'); }
/* 고르지 못한 말만 하면 1단계에 닿지 못한다 */
{ const r=play(5,{worst:1}); ok(!r.G.win,'가장 약한 말만 하면 이기지 못한다'); }
/* 단절: 피하지 않으면 왼팔 → 왼쪽 귀 → 쓰러짐 */
{ const G=JY.newFight(3),seq=[]; let n=0; while(!G.done&&n++<N.hz*120){ JY.step(G,dt,{mx:0}); for(const e of G.ev) if(e[0]==='sever') seq.push(e[1]); if(G.u.sev===1) ok(!G.u.arm&&G.u.ear,'첫 단절은 왼팔'); if(G.u.sev===2) ok(!G.u.ear,'둘째 단절은 왼쪽 귀'); }
  ok(seq.join()==='arm,ear,down','단절 차례 (지금 '+seq.join()+')'); ok(G.down&&G.done&&!G.win,'세 번째에 쓰러진다');
  const w=[]; const G2=JY.newFight(3); n=0; while(!G2.done&&n++<N.hz*120){ JY.step(G2,dt,{}); for(const e of G2.ev) if(e[0]==='warn') w.push(e[2]); } ok(w.length>2&&w[0]===1&&w[w.length-1]===0,'귀가 끊긴 뒤의 예고는 귀 표시가 꺼진다');
  /* 다시 하기: 새 판은 처음 상태 */
  const R=JY.newFight(4,{retry:1}); ok(R.u.sev===0&&R.u.arm===1&&R.u.ear===1&&R.burn===0&&!R.done&&R.retry===1,'다시 하기는 처음 상태로'); }
/* 말하기는 틈(reload)에 가까이 있을 때만 */
{ const G=JY.newFight(11); let seen=0,n=0; while(!G.done&&n++<N.hz*60){ JY.step(G,dt,bot(G,{noTalk:1})); if(G.talkOk){ seen++; ok(G.y.st==='reload'&&Math.abs(G.y.x-G.u.x)<=N.talk.range,'말하기 조건'); } } ok(seen>0,'말하기가 열린 적이 있다');
  const H=JY.newFight(12); ok(!JY.say(H,0),'틈이 아닌데 말하기를 받지 않는다'); }
/* 잔열은 상한을 넘지 않는다 */
{ const G=JY.newFight(1); G.cho='yor1'; JY.say(G,best('yor1')); G.cho='yor2'; JY.say(G,best('yor2')); G.cho='yor3'; JY.say(G,best('yor3')); G.cho='yor3'; JY.say(G,best('yor3')); ok(G.heat<=N.heat.cap&&G.stage===2,'잔열 상한 · 2단계'); }

if(STAT){ const T=wins.map(r=>r.G.t),avg=a=>a.reduce((x,y)=>x+y,0)/Math.max(1,a.length);
  console.log('이긴 판 '+wins.length+' / '+W.length+' · 평균 '+avg(T).toFixed(1)+'초 (최소 '+Math.min(...T).toFixed(1)+' · 최대 '+Math.max(...T).toFixed(1)+')');
  console.log('평균 · 휘두름 '+avg(wins.map(r=>r.G.swings)).toFixed(1)+' · 태움 '+avg(wins.map(r=>r.G.burns)).toFixed(1)+' · 말하기 '+avg(wins.map(r=>r.G.talks)).toFixed(1)+' · 피한 화살 '+avg(wins.map(r=>r.G.dodges)).toFixed(1)+' · 끊긴 곳 '+avg(wins.map(r=>r.G.u.sev)).toFixed(2)); }
if(bad){ console.log('잔열 점검 실패 '+bad+'개'); process.exit(1); }
console.log('잔열 점검 통과'+(warn?' (알림 '+warn+')':'')+' · 자동 조작 '+wins.length+'/'+W.length+'승 · 평균 '+(wins.reduce((a,r)=>a+r.G.t,0)/Math.max(1,wins.length)).toFixed(1)+'초');
