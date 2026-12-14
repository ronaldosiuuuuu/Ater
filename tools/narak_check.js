/* 떨어지는 나락 점검: 자료 꼴 · 가방 셈 · 한 판을 자동 조작으로 끝까지 돌려 보기(node tools/narak_check.js) */
const NK=require('../game/narak.js'); require('../game/narak-sim.js');
let bad=0; const ok=(c,m)=>{ if(!c){ bad++; console.log('✗ '+m); } };
const A=Object.values(NK.A),T=Object.values(NK.T);
ok(A.length>=260,'유물이 260개 이상이어야 한다: '+A.length); ok(T.length>=41,'석판 41개 이상: '+T.length);
ok(NK.ZONE.length===NK.N.zones&&NK.N.floors===NK.N.zones*NK.N.chap&&NK.sim.BOSS.length===NK.N.zones&&NK.sim.POOL.length===NK.N.zones&&NK.N.rar.length===NK.N.zones,'구역 수가 서로 맞아야 한다');
for(const k in NK.WP){ const w=NK.WP[k]; ok(NK.N.wpCost[k]!=null,'무기 값 '+k); ok(w.up.length===3&&w.up.every(t=>t.length===3),'특성 3단계 × 3: '+k); ok(w.sk.length===5,'스킬 꼴 '+k); for(const t of w.up) for(const u of t) for(const e in u[2]) ok(e.startsWith('f_')||NK.ST[e],'모르는 능력치 '+k+' '+e); }
ok(new Set(A.map(a=>a.n)).size===A.length,'유물 이름이 겹친다'); ok(new Set(T.map(a=>a.n)).size===T.length,'석판 이름이 겹친다');
for(const f in NK.FAM) ok(A.filter(a=>a.f===f).length===20,'계열마다 20개: '+f);
for(const a of A){ ok(a.r>=1&&a.r<=4,'등급 '+a.id); ok(Number.isInteger(a.mx)&&a.mx>=1&&a.mx<=NK.N.lvMax,'최대 레벨 '+a.id); ok(NK.descA(a.id,a.mx).length>0,'최대 레벨 설명 '+a.id); ok(NK.descA(a.id,1).length>0,'설명 '+a.id); }
for(const t of T) ok(NK.descT(t.id).length>0,'석판 설명 '+t.id);
for(const f in NK.SET) for(const [n] of NK.SET[f]) ok(NK.descSet(f,n).length>0,'덤 설명 '+f+n);
/* 가방 셈 */
{ const bag=new Array(30).fill(null); bag[0]={t:'a',id:'k1'}; bag[1]={t:'t',id:'t1'}; bag[2]={t:'a',id:'k2'};
  let c=NK.calc(bag,12); ok(c.lv[0]===2&&c.lv[2]===2,'받침 석판은 양옆 +1'); ok(c.S.atk===NK.valOf(NK.A[bag[0].id],'atk',2)&&c.S.crit===NK.valOf(NK.A[bag[2].id],'crit',2)+NK.SET.blade[0][1].crit,'레벨 2 수치(칼날 2개 세트 포함): '+c.S.atk+' '+c.S.crit); ok(c.sets.some(s=>s[0]==='blade'&&s[1]===2),'칼날 2개 덤');
  bag[1]={t:'t',id:'t15'}; c=NK.calc(bag,12); ok(c.lv[0]===2&&c.lv[2]===2,'기반 석판(맨 윗줄)');
  { let bad=[]; for(const x of Object.values(NK.A)){ const p=NK.power(x),b=NK.N.band[x.r]; if(p<b[0]||p>b[1]) bad.push(x.id+':'+p); } ok(!bad.length,'유물의 위력은 등급 구간 안에 있다 '+bad.join(' ')); bad=[]; for(const x of Object.values(NK.T)){ const p=NK.powerT(x),b=NK.N.bandT[x.r]; if(p<b[0]||p>b[1]) bad.push(x.id+':'+p); } ok(!bad.length,'석판의 위력은 등급 구간 안에 있다 '+bad.join(' ')); for(let r=1;r<4;r++) ok(NK.N.band[r][1]<NK.N.band[r+1][0]&&NK.N.bandT[r][1]<NK.N.bandT[r+1][0],'등급 구간은 겹치지 않는다 '+r); }
  bag[6]=bag[1]; bag[1]=null; c=NK.calc(bag,12); ok(c.lv[0]===1,'기반 석판은 윗줄이 아니면 꺼진다');
  bag[6]={t:'t',id:'t24'}; bag[7]={t:'a',id:'f1'}; bag[1]={t:'a',id:'r1'}; c=NK.calc(bag,12); ok(c.lv[7]===NK.A.f1.mx&&c.lv[1]===0,'폭군 석판 +3(최대 레벨까지) / 대각선 -1'); ok(!c.fam.frost,'꺼진 유물은 계열에서 빠진다'); }
/* 심도 · 콤보 · 엘리트 특성 */
{ const R0=NK.newRun({},'sword',5),R2=NK.newRun({dep:3,dsel:2},'sword',5),R9=NK.newRun({dep:1,dsel:5},'sword',5); ok(R0.dep===0&&R2.dep===2&&R9.dep===1,'심도는 열린 데까지만');
  R0.floor=11; R2.floor=11; R0.bosses=R2.bosses=2; ok(NK.payout(R2).stone>NK.payout(R0).stone&&NK.payout(R2).coin===NK.payout(R0).coin,'심도는 나락석만 늘린다');
  const mk=(R)=>{ R.floor=9; R.hp=100; R.room={k:'elite',seed:99}; R.phase='fight'; return NK.sim.make(R,[10,14]); }; const G0=mk(R0),G2=mk(R2); let af=0,c=0; G0.waves.unshift([['elite','ghoul'],['ghoul',2]]);
  for(let i=0;i<60*40&&!G0.done;i++){ NK.sim.step(G0,1/60,{mx:Math.sin(i/40),my:Math.cos(i/55),atk:true,skill:true,dash:i%90===0}); c=Math.max(c,G0.combo); for(const m of G0.mobs) if(m.af) af=1; }
  for(let i=0;i<60;i++) NK.sim.step(G2,1/60,{mx:0,my:0,atk:false});
  ok(G0.cmax>0&&G0.cmax>=c,'콤보가 쌓인다'); ok(G2.mobs.length&&G0.dep===0&&G2.dep===2,'심도가 싸움에 전해진다'); ok(af||G0.done,'엘리트 특성'); }
/* 레벨 · 유물 최대 레벨 · 강화 제단 · 새 석판 · 옛 저장 */
{ const R=NK.newRun({},'sword',9); NK.gainXp(R,NK.lvNeed(1)+NK.lvNeed(2)+3); ok(R.lv===3&&R.lvp===2&&R.xp===3,'경험치 → 레벨');
  const R2=NK.newRun({},'sword',9); R2.floor=1; R2.room={k:'fight',seed:5}; R2.phase='fight'; R2.hp=50; NK.fought(R2,{win:1,hp:50,xp:NK.lvNeed(1)}); ok(R2.phase==='lvup'&&R2.lopts.length===3&&R2.lopts.every(it=>NK.item(it)),'레벨이 오르면 유물 · 석판부터 고른다');
  const n=R2.tray.length; ok(NK.lvPick(R2,0)===''&&R2.phase==='reward'&&R2.tray.length===n+1&&R2.hp>50,'고르면 보관함으로 · 체력 회복 · 보상으로');
  const R3=NK.newRun({},'sword',9); R3.floor=1; R3.room={k:'fight',seed:5}; R3.phase='fight'; R3.hp=50; NK.fought(R3,{win:1,hp:50,xp:NK.lvNeed(1)}); R3.tray=[{t:'a',id:'k1'},{t:'a',id:'k2'},{t:'a',id:'k3'},{t:'a',id:'k4'}]; ok(NK.lvPick(R3,0)!==''&&R3.phase==='lvup','보관함이 차면 못 받는다'); const g=R3.gold; ok(NK.lvSkip(R3)&&R3.gold>g&&R3.phase==='reward','건너뛰면 골드');
  /* 최대 레벨: 석판을 아무리 붙여도 넘지 않는다 */
  const bag=new Array(30).fill(null); bag[7]={t:'a',id:'s19'}; bag[1]={t:'t',id:'t24',r:1}; bag[6]={t:'t',id:'t13'}; bag[8]={t:'t',id:'t1'}; let c=NK.calc(bag,30); ok(c.lv[7]===NK.A.s19.mx&&c.lv[7]===1,'최대 레벨에서 멈춘다: '+c.lv[7]);
  /* 제단 */
  const R4=NK.newRun({},'sword',9); R4.tray=[]; R4.bag[0]={t:'a',id:'k1'}; R4.bag[1]={t:'a',id:'s19',p:1}; R4.floor=5; R4.fg='0'; R4.phase='path'; R4.paths=[{k:'altar'}]; ok(NK.go(R4,0)&&R4.phase==='altar'&&R4.alt===NK.N.altar.n,'제단에 들어선다'); ok(NK.okRun(JSON.parse(JSON.stringify(R4))),'제단 저장');
  ok(NK.enchant(R4,['b',1])!==''&&R4.alt===NK.N.altar.n,'최대 레벨은 못 올린다'); const a0=NK.stats(R4).S.atk; ok(NK.enchant(R4,['b',0])===''&&R4.bag[0].p===1&&NK.stats(R4).lv[0]===2&&NK.stats(R4).S.atk>a0,'제단 +1'); NK.move(R4,['b',0],['b',2]); ok(NK.stats(R4).lv[2]===2,'옮겨도 남는다'); ok(NK.enchant(R4,['b',2])===''&&R4.phase==='path','횟수를 다 쓰면 길로');
  /* 새 석판 */
  const b2=new Array(30).fill(null); b2[0]={t:'t',id:'t40'}; b2[6]={t:'a',id:'k1'}; b2[12]={t:'a',id:'k2'}; c=NK.calc(b2,30); ok(c.lv[6]===Math.min(NK.A.k1.mx,3)&&c.lv[12]===Math.min(NK.A.k2.mx,4),'메아리 석판 +2 / +3');
  const b3=new Array(30).fill(null); b3[26]={t:'t',id:'t41'}; b3[0]={t:'a',id:'k1'}; b3[5]={t:'a',id:'k2'}; b3[6]={t:'a',id:'k3'}; c=NK.calc(b3,30); ok(c.lv[0]===Math.min(NK.A.k1.mx,3)&&c.lv[5]===Math.min(NK.A.k2.mx,3)&&c.lv[6]===1,'성장의 석판은 맨 윗줄 +2'); b3[20]=b3[26]; b3[26]=null; ok(NK.calc(b3,30).lv[0]===1,'맨 아랫줄이 아니면 꺼진다');
  /* 옛 저장(권능이 있던 판)은 권능만 걷어 내고 잇는다 */
  const O=JSON.parse(JSON.stringify(NK.newRun({},'sword',4))); O.v=2; delete O.bhp; O.wup=[['g','atk'],['s',0,1],['g','dashn']]; O.phase='lvup'; O.after='reward'; O.lopts=['atk','def','hp']; ok(NK.okRun(O)&&O.v===3&&O.wup.length===1&&O.phase==='reward','옛 저장 잇기');
  /* 사건: 경험치 · 최대 체력 */
  const R5=NK.newRun({},'sword',9); R5.tray=[]; R5.floor=2; R5.phase='event'; R5.ev='sprout'; const m0=NK.stats(R5).max; ok(NK.choose(R5,0)!==''&&NK.stats(R5).max===m0+15,'최대 체력 +15');
  const R6=NK.newRun({},'sword',9); R6.tray=[]; R6.floor=2; R6.phase='event'; R6.ev='glow'; ok(NK.choose(R6,0)!==''&&R6.phase==='lvup'&&R6.after==='path'&&NK.okRun(JSON.parse(JSON.stringify(R6))),'사건 경험치 → 레벨 업'); ok(NK.lvPick(R6,0)===''&&R6.phase==='path','고르면 길로'); }
/* 유물 리워크(v.0.0.5): 최대 레벨은 5 이하 · 최대 레벨에 닿으면 각성(효과가 더 붙는다) · 개수 능력치는 각성으로 늘지 않는다 */
{ for(const a of A){ ok(a.mx<=5,'최대 레벨 절반 '+a.id); for(const k in a.e){ const v1=NK.valOf(a,k,Math.max(1,a.mx-1)),v2=NK.valOf(a,k,a.mx); ok(Number.isFinite(v2)&&(a.e[k][0]<0||v2>=v1),'레벨이 오르면 값이 줄지 않는다 '+a.id+' '+k); } }
  const a=NK.A.f1; ok(!NK.awake&&NK.N.awk===undefined&&Math.abs(NK.valOf(a,'burn',a.mx)-(a.e.burn[0]+a.e.burn[1]*(a.mx-1)))<1e-9,'각성은 없다(v.0.0.14)');
  const O=JSON.parse(JSON.stringify(NK.newRun({},'sword',4))); O.bag[0]={t:'a',id:'f1',p:7}; ok(NK.okRun(O)&&O.bag[0].p===NK.A.f1.mx-1,'옛 판의 높은 레벨은 새 최대 레벨에 맞춘다'); }
/* 제련 트리(v.0.0.4): 무기마다 15종 이상 · 셋 → 둘 → 둘 · 모든 마디의 능력치와 표시가 셈에 있다 · 길마다 싸움이 만들어진다 */
{ let all=0; for(const wp in NK.WP){ const F=NK.FG[wp]; ok(Array.isArray(F)&&F.length===3,'1단계 제련 셋 '+wp); let n=0; const names=new Set();
    const walk=(L,st,pre)=>{ L.forEach((nd,i)=>{ n++; ok(nd.n&&!names.has(nd.n),'제련 이름 겹침 '+wp+' '+nd.n); names.add(nd.n); ok(st===2?nd.c.length===0:nd.c.length>=2,'다음 단계 수 '+nd.n);
      for(const k in nd.e) ok(k.startsWith('f_')?!!NK.FGF[k]:!!NK.ST[k],'제련 능력치 '+nd.n+' '+k); for(const k in nd.w||{}) ok(NK.WP[wp][k]>0&&nd.w[k]>0,'무기 모양 배율 '+nd.n+' '+k); ok(NK.fgDesc(nd,st).length>5,'제련 설명 '+nd.n);
      const R=NK.newRun({},wp,5); R.fg=pre+i; R.floor=14; R.hp=100; R.room={k:'fight',seed:7}; R.phase='fight'; const G=NK.sim.make(R,[10,14]); ok(G.w.dmg>0&&G.w.cd>0&&Number.isFinite(NK.stats(R).max),'제련한 무기로 싸움 만들기 '+nd.n); ok(NK.okRun(JSON.parse(JSON.stringify(R))),'제련한 판 다시 읽기 '+nd.n); walk(nd.c,st+1,pre+i); }); };
    walk(F,0,''); ok(n>=15,'무기마다 제련 15종 이상 '+wp+' '+n); all+=n; }
  const R=NK.newRun({},'sword',3); R.floor=3; R.phase='rest'; R.hp=10; ok(NK.rest(R,'heal')&&R.phase==='forge','3층을 지나면 모루'); ok(!NK.forge(R,9)&&NK.forge(R,1)&&R.fg==='1'&&R.phase==='path','제련하면 길로'); ok(NK.wpName(R)===NK.FG.sword[1].n,'제련한 무기 이름');
  R.floor=13; NK.next(R); ok(R.phase==='forge'&&NK.forge(R,0)&&R.phase==='forge'&&NK.forge(R,1)&&R.fg==='101'&&R.phase==='path','놓친 모루는 이어서 나온다'); NK.next(R); ok(R.phase==='path','제련을 다 하면 모루가 더 나오지 않는다');
  const O=JSON.parse(JSON.stringify(NK.newRun({},'bow',4))); delete O.fg; O.wlv=4; O.phase='shop'; O.shop=[{k:'forge'},{k:'potion'}]; ok(NK.okRun(O)&&O.fg===''&&O.wlv==null&&O.shop.length===1,'옛 제련 단계가 든 판을 읽는다'); O.fg='9'; ok(!NK.okRun(O),'없는 제련 길은 버린다'); }
/* 초과 레벨(v.0.0.15): 최대 레벨을 넘긴 단계는 ov에 남고 적용 레벨은 최대에서 멈춘다 */
{ const R=NK.newRun({},'sword',3); const a=A.find(x=>x.mx>=3&&!x.cond&&!x.u); R.bag.fill(null); R.bag[0]={t:'a',id:a.id,p:a.mx-1}; R.bag[1]={t:'t',id:'t6'}; const st=NK.stats(R),c=NK.calc(R.bag,R.open);
  ok(c.tb[0]>0&&c.ov[0]===c.tb[0]&&c.lv[0]===a.mx&&st.ov[0]===c.ov[0],'초과 단계 셈 '+c.tb[0]+' '+c.ov[0]); R.bag[0].p=0; ok(NK.calc(R.bag,R.open).ov[0]===Math.max(0,1+c.tb[0]-a.mx),'넘지 않으면 초과 없음'); }
/* 고유 동작(v.0.0.17): 표시마다 글이 있고 · 싸움 셈이 실제로 읽으며 · 하나씩 켜고 싸워도 수가 어긋나지 않는다 · 3단계 형태는 모두 고유 동작을 가진다 */
{ const src=require('fs').readFileSync(require('path').join(__dirname,'..','game','narak-sim.js'),'utf8'); let n3=0,f3=0;
  for(const f in NK.FGF){ ok(src.includes(f),'싸움 셈이 읽는 표시 '+f); const R=NK.newRun({},f==='f_split'||f==='f_rain5'?'bow':'sword',5); R.floor=9; R.hp=100; R.room={k:'elite',seed:31}; R.phase='fight'; R.bag[0]={t:'a',id:'f1'}; R.bag[1]={t:'a',id:'r1'}; const G=NK.sim.make(R,[14,10]); G.flags[f]=1; G.S.poison=20; let bad=0;
    for(let i=0;i<60*25&&!G.done;i++){ const inp=NK.sim.bot(G); inp.dash=i%70===0; NK.sim.step(G,1/60,inp); if(!Number.isFinite(G.p.hp)||!Number.isFinite(G.p.x)||G.mobs.some(m=>!Number.isFinite(m.hp)||!Number.isFinite(m.x))) { bad=1; break; } } ok(!bad&&G.dealt>0,'고유 동작을 켜고 싸우기 '+f); }
  for(const w in NK.FG){ const walk=(A,d)=>A.forEach(nd=>{ if(d===2){ n3++; if(Object.keys(nd.e).some(k=>k.startsWith('f_'))) f3++; } walk(nd.c||[],d+1); }); walk(NK.FG[w],0); ok(Object.keys(NK.WT[w].x[0][2]).some(k=>k.startsWith('f_')),'극의는 고유 동작을 가진다 '+w); }
  ok(n3===96&&f3===n3,'3단계 형태는 모두 고유 동작을 가진다 '+f3+' / '+n3); ok(Object.keys(NK.FGF).length>=29,'고유 동작 가짓수 '+Object.keys(NK.FGF).length); }
/* 자동 조작으로 여러 판 */
{ const Rc=NK.newRun({},'sword',3); Rc.bag[0]={t:'a',id:'k1',p:1}; Rc.bag[7]={t:'t',id:'t1',r:1}; Rc.bag[41]={t:'a',id:'b23'}; const c=NK.bagCode(Rc),B=NK.bagFrom(c);
  ok(B&&JSON.stringify(B)===JSON.stringify(Rc.bag),'가방 코드는 다시 읽으면 같아야 한다'); ok(NK.bagFrom('NK1:')&&!NK.bagFrom('NK1:azz9')&&!NK.bagFrom('NK1:ak1~1')&&!NK.bagFrom('NK1:ak1+9')&&!NK.bagFrom('x')&&!NK.bagFrom('NK1:'+'.'.repeat(NK.ORDER.length+5)),'어긋난 가방 코드는 버린다'); }
/* v.0.0.8: 스탯 · 한 판의 계열 · 석판 단계 · 지운 유물 */
{ ok(Object.keys(NK.FAM).length===22&&Object.keys(NK.FAM).every(f=>NK.SET[f]&&NK.SET[f].length===6),'계열 22 · 세트 단계 6');
  for(const k in NK.STAT){ const D=NK.STAT[k]; ok(D[3].length===NK.N.stat.at.length,'스탯 보너스 넷: '+k); for(const e of [D[2]].concat(D[3])) for(const x in e) ok(NK.ST[x]||NK.STATX[x],'스탯이 아는 능력치: '+k+' '+x); }
  const M={st:{str:20,grd:20,vit:99}},m=NK.metaOf(M); ok(m.e.atk===50&&m.dice===2&&m.slot===2&&m.popt===1&&m.pot===1&&m.e.hp===130,'스탯 20의 값 '+JSON.stringify(m)); ok(NK.statLv(M,'vit')===20,'스탯은 최대 20'); ok(NK.statSpent({pt:2})===NK.statCost(0)+NK.statCost(1)&&NK.statPt({pt:99})===NK.N.stat.pts&&NK.statUsed(M)===60,'포인트 셈'); { let t=0; for(let i=0;i<NK.N.stat.pts;i++) t+=NK.statCost(i); ok(t===NK.statSpent({pt:40})&&t>=300&&t<=800,'포인트 40의 값 '+t); } ok(NK.metaOf({}).sum===0&&NK.metaOf(null).dice===0,'스탯 없는 저장');
  const R=NK.newRun(M,'sword',77); ok(!R.fams,'한 판에 모든 계열이 나온다'); { const fs={}; for(let i=0;i<4000;i++){ const it=NK.offer(R,3,0)[0]; if(it.t==='a') fs[NK.A[it.id].f]=1; } ok(Object.keys(fs).length===22,'스물두 계열의 유물이 모두 나온다 '+Object.keys(fs).length); const o={fams:['fire'],bag:[],tray:[]}; NK.okRun(o); ok(!o.fams,'하던 판의 계열 제한을 푼다'); } ok(R.open===NK.N.open0+2&&R.dice===3,'탐욕 보너스가 시작 조건에 든다'); ok(NK.stats(R).S.atk>=50,'힘이 공격력에 든다');
  { /* v.0.0.10: 항아리 · 주사위 · 적응형 확률 */
    const J=NK.newRun({},'sword',5); J.phase='shop'; J.shop=[]; J.gold=500; J.floor=3; const c1=Object.values(NK.A).filter(a=>a.r===1).slice(0,3).map(a=>a.id),c4=Object.values(NK.A).filter(a=>a.r===4).slice(0,2).map(a=>a.id);
    J.bag[0]={t:'a',id:c1[0],p:1}; J.bag[1]={t:'a',id:c1[1]}; J.tray.push({t:'a',id:c1[2]},{t:'t',id:'t1'});
    ok(NK.jarRoll(J)!=='','빈 항아리는 돌릴 수 없다'); ok(NK.jarPut(J,['b',0])===''&&!J.bag[0]&&NK.jarRoll(J)==='','항아리 하나 돌리기'); { const o=J.tray[J.tray.length-1]; ok(NK.A[o.id].r===1&&o.id!==c1[0]&&o.p===1&&J.gold===500-NK.N.price.jar,'같은 등급의 다른 유물 · 강화 레벨을 잇는다 '+JSON.stringify(o)); }
    ok(NK.jarPut(J,['b',1])===''&&NK.jarPut(J,['t',1])!=='','종류가 다르면 함께 넣을 수 없다'); ok(NK.jarPut(J,['t',0])===''&&J.jar.length===2&&NK.jarPut(J,['t',0])!=='','항아리는 두 칸'); const g0=J.gold; ok(NK.jarRoll(J)===''&&NK.A[J.tray[J.tray.length-1].id].r===2&&J.gold===g0-NK.N.price.jar-NK.N.price.jarUp&&!J.jar.length,'같은 등급 둘 → 한 등급 위 하나');
    J.tray=[{t:'a',id:c4[0]},{t:'a',id:c4[1]}]; ok(NK.jarPut(J,['t',0])===''&&NK.jarPut(J,['t',0])!=='','전설 둘은 합칠 수 없다'); const n0=J.tray.length; ok(NK.leave(J)&&J.tray.length===n0+1&&!J.jar.length,'나가면 넣은 것이 돌아온다');
    const fam={fire:4}; ok(NK.famW(fam,'fire')===1+4*NK.N.adapt.per&&NK.famW(fam,'ice')===1&&NK.famW({fire:99},'fire')===1+NK.N.adapt.fullW&&NK.famW({fire:11},'fire')<=1+NK.N.adapt.max&&NK.famW({fire:11},'fire')>NK.famW({fire:6},'fire'),'적응형 무게 · 세트 완성 뒤 상한');
    { const R9=NK.newRun({},'sword',9); NK.pactPick(R9,-1); const s9=NK.famOdds(R9).reduce((a,o)=>a+o.p,0); ok(Math.abs(s9-1)<1e-9,'계열 등장 확률 합 '+s9); }
    const D=NK.newRun({},'sword',9); D.floor=5; D.phase='fight'; D.room={k:'boss',seed:1}; const d0=D.dice; NK.fought(D,{win:1,hp:50,kills:1,gold:0,xp:0}); ok(D.dice===d0+NK.N.diceGain.boss&&D.lastDice===NK.N.diceGain.boss,'보스를 처치하면 주사위를 얻는다');
    const L=NK.newRun({},'sword',9); L.floor=2; L.phase='fight'; L.room={k:'fight',seed:1}; const l0=L.dice; NK.fought(L,{win:1,hp:50,kills:1,gold:0,xp:1e5}); ok(L.lv>=NK.N.diceGain.lv&&L.dice===l0+Math.floor(L.lv/NK.N.diceGain.lv),'레벨이 오르면 주사위를 얻는다 '+L.lv+' '+L.dice); }
  { const Z0=NK.sheet(NK.newRun({},'sword',3)),Z1=NK.sheet(NK.newRun({pt:40,st:{str:20,vit:20}},'sword',3)); ok(Z0.dmg===NK.WP.sword.dmg&&Z0.cd===NK.WP.sword.cd&&Z0.critm===150&&Z0.dashn===NK.N.dash.n&&Z0.max===Z0.hp,'스테이터스 기본값 '+JSON.stringify(Z0)); ok(Z1.dmg>Z0.dmg*1.4&&Z1.max>Z0.max+100&&Z1.dps>Z0.dps&&Z1.crit>=3,'스탯이 스테이터스에 든다 '+JSON.stringify(Z1)); const ALLK=new Set('atk aspd area range proj pierce echo nth elite far ambush cull mark boom dashd crit critd bleed hp hpp def regen ls shield shregen dodge thorns killheal revive weaken skillcd skilld skillreset afterskill dashcd dashn dashhaste dodgeatk mv burn burnd burnx aura chill slowd nova novacd chain chaind chainn bolt boltcd poison toxd poisonx spread orbit orbd stun exec lowatk fullatk goldatk shieldatk rage ragespd hpatk soul gold luck price'.split(' ')); for(const k in NK.ST) ok(ALLK.has(k),'스테이터스 묶음에 없는 능력치 '+k); }
  { /* v.0.0.13: 형태별 무기 특성 */ let n=0;
    for(const w in NK.WP){ const W=NK.WT[w]; ok(W&&W.x&&W.x.length===1,'극의 하나: '+w); const nm=new Set(),fs=new Set(); const walk=(A,p)=>A.forEach((x,i)=>{ const id=p+i,L=W[id]; fs.add(x.n); ok(L&&L.length===(id.length===3?2:3),'형태마다 특성 수 '+w+' '+id); if(x.c) walk(x.c,id); }); walk(NK.FG[w],'');
      for(const k in W) for(const u of W[k]){ n++; ok(!nm.has(u[0])&&!fs.has(u[0]),'특성 이름이 겹친다 '+w+' '+u[0]); nm.add(u[0]); ok(u[1]&&Object.keys(u[2]).length>=1&&Object.keys(u[2]).length<=3,'특성 꼴 '+w+' '+u[0]); for(const x in u[2]) ok((NK.ST[x]||NK.FGF[x])&&u[2][x]>0,'특성이 아는 능력치 '+w+' '+u[0]+' '+x); } }
    ok(n===416,'무기 특성 416종 '+n);
    const Q=NK.newRun({},'sword',4); Q.fg='101'; Q.phase='wup'; let O=NK.wupOpts(Q); ok(O.length===3&&O[0].d===NK.WT.sword['1'][0]&&O[0].u[0]==='w','첫 특성은 1단계 형태에서'); const a0=NK.stats(Q).S.aspd||0; ok(NK.wup(Q,0)&&Q.wup.length===1&&(NK.stats(Q).S.aspd||0)===a0+15,'고른 특성이 능력치에 든다');
    Q.phase='wup'; O=NK.wupOpts(Q); ok(O[1].d===NK.WT.sword['10'][1],'둘째 특성은 2단계 형태에서'); NK.wup(Q,1); Q.phase='wup'; O=NK.wupOpts(Q); ok(O.length===3&&O[2].d===NK.WT.sword.x[0]&&O[0].d===NK.WT.sword['101'][0],'셋째 특성은 3단계 형태 둘 + 극의'); ok(NK.wup(Q,2)&&NK.wupOf(Q,Q.wup[2])===NK.WT.sword.x[0],'극의를 고른다'); Q.phase='path'; Q.paths=[{k:'fight'}]; ok(NK.okRun(JSON.parse(JSON.stringify(Q))),'새 특성이 든 판을 저장에서 읽는다');
    const P=NK.newRun({},'bow',4); P.fg=''; P.phase='wup'; ok(NK.wupOpts(P)[0].u[0]==='s'&&NK.wup(P,1)&&NK.wupOf(P,P.wup[0])===NK.WP.bow.up[0][1],'제련하지 않은 판은 옛 특성'); }
  const b=new Array(42).fill(null); b[0]={t:'a',id:'f1'}; b[1]={t:'t',id:'t6'}; const c=NK.calc(b,24); ok(c.tb[0]===2&&c.lv[0]===3,'석판이 올린 단계를 따로 센다'); { const e=new Array(42).fill(null); e[1]={t:'t',id:'t6'}; const ce=NK.calc(e,24); ok(ce.te[0]===2&&ce.tb[0]===0&&ce.lv[0]===0,'빈칸에 닿은 석판 단계 '+ce.te[0]); } { const Q=NK.newRun({},'sword',3); Q.bag[0]={t:'a',id:'f1'}; Q.bag[1]={t:'t',id:'t6'}; const sq=NK.stats(Q); ok(sq.tb&&sq.tb[0]===2&&Array.isArray(sq.te),'화면이 받는 셈에도 석판 단계가 든다'); }
  const R2=NK.newRun({},'sword',3); R2.bag[0]={t:'a',id:'zz_gone'}; R2.tray=[{t:'a',id:'f1'},{t:'a',id:'nope'}]; NK.okRun(R2); ok(R2.bag[0]===null&&R2.tray[1]===null&&R2.tray[0],'없어진 유물은 저장에서 빠진다'); }
const runs=+process.argv[2]||12; const reach=[]; let steps=0,nan=0,evs=0,lvs=0,alts=0,fgs=0;
/* 석판 회전: 네 번 돌리면 제자리 · 돌리면 건드리는 칸이 달라진다 */
{ const R=NK.newRun({},'sword',3); R.bag[0]={t:'a',id:Object.keys(NK.A)[0]}; R.bag[1]={t:'t',id:'t6'}; const a=NK.stats(R).lv[0]; ok(NK.rotate(R,['b',1]),'석판 돌리기'); ok(NK.stats(R).lv[0]!==a,'돌리면 레벨이 달라진다'); for(let i=0;i<3;i++) NK.rotate(R,['b',1]); ok(NK.stats(R).lv[0]===a,'네 번이면 제자리'); ok(!NK.canRot('t3')&&!NK.canRot('t26'),'대칭 석판은 돌리지 않는다');
  for(const k in NK.EV){ const E=NK.EV[k]; ok(E[0]&&E[1]&&E[2].every(o=>o[0]&&o[1]&&typeof o[2]==='object'),'사건 꼴 '+k); } }
for(let s=1;s<=runs;s++){ const wp=Object.keys(NK.WP)[s%Object.keys(NK.WP).length]; const R=NK.newRun(s%4===0?{dep:2,dsel:1}:{},wp,s*7919); let guard=0;
  while(R.phase!=='end'&&guard++<400){
    /* 가방 채우기: 보관한 것을 빈칸에 놓는다(석판은 유물 옆 빈칸에) */
    while(R.tray.length){ const O=[...NK.openSet(R.open)].filter(i=>!R.bag[i]); if(!O.length){ NK.sell(R,['t',0]); continue; } NK.move(R,['t',0],['b',O[0]]); }
    if(R.phase==='pact'){ NK.pactPick(R,s%3===0?-1:0); continue; }
    if(R.phase==='reward'){ if(NK.take(R,0)) NK.skip(R); }
    else if(R.phase==='path'){ ok(NK.go(R,0),'길 고르기'); }
    else if(R.phase==='shop'){ for(let i=R.shop.length-1;i>=0;i--) if(R.tray.length<3) NK.buy(R,i); while(R.tray.length){ const O=[...NK.openSet(R.open)].filter(i=>!R.bag[i]); if(!O.length){ NK.sell(R,['t',0]); continue; } NK.move(R,['t',0],['b',O[0]]); } NK.leave(R); }
    else if(R.phase==='rest'){ NK.rest(R,R.hp<NK.stats(R).max*.6?'heal':'cell')||NK.rest(R,'heal'); }
    else if(R.phase==='forge'){ const O=NK.fgOpts(R),n0=String(R.fg).length; ok(O.length>=2&&R.floor>=NK.N.forge.at[n0],'모루는 정해진 층을 지난 뒤에 나온다'); ok(NK.forge(R,(s+n0)%O.length)&&String(R.fg).length===n0+1,'제련 고르기'); fgs++; }
    else if(R.phase==='event'){ const E=NK.EV[R.ev]; ok(E&&E[2].length>=2,'사건 자료'); let i=(s+R.floor)%E[2].length; if(NK.evNo(R,i)) i=E[2].findIndex((o,j)=>!NK.evNo(R,j)); ok(i>=0&&NK.choose(R,i)!=='','사건 고르기('+R.ev+')'); evs++; }
    else if(R.phase==='lvup'){ if(s%5===0&&R.dice>0) ok(NK.lvReroll(R),'레벨 업 다시 뽑기'); if((s+R.floor)%7===0) ok(NK.lvSkip(R),'레벨 업 건너뛰기'); else ok(NK.lvPick(R,(s+R.floor)%R.lopts.length)==='','레벨 업 고르기'); lvs++; }
    else if(R.phase==='altar'){ alts++; let g2=0; while(R.phase==='altar'&&g2++<6){ const L=R.bag.map((it,i)=>[it,i]).filter(x=>x[0]&&x[0].t==='a'&&NK.baseLv(x[0])<NK.A[x[0].id].mx); if(!L.length||NK.enchant(R,['b',L[(s+g2)%L.length][1]])!=='') { NK.altarLeave(R); } } }
    else if(R.phase==='wup'){ ok(NK.wup(R,s%3),'무기 강화 고르기'); }
    else if(R.phase==='fight'){ const G=NK.sim.make(R,[16,10]); let n=0; while(!G.done&&n++<60*600){ const inp=NK.sim.bot(G); inp.gold0=R.gold; inp.potion=G.p.hp<G.p.max*.35; NK.sim.step(G,1/60,inp); steps++; if(!Number.isFinite(G.p.x)||!Number.isFinite(G.p.hp)) { nan++; break; } }
      ok(G.done,'싸움이 10분 안에 끝나야 한다(층 '+R.floor+')'); ok(G.pot>=0&&G.pot<=NK.N.pot.max,'물약 수'); NK.fought(R,{win:G.win,hp:G.p.hp,gold:G.gold,kills:G.kills,rev:G.rev,pot:G.pot,dm:G.dm,xp:G.xp,cmax:G.cmax}); ok(G.p.dn>=0&&G.p.dn<=G.p.dmax,'대시 횟수'); }
    ok(NK.okRun(JSON.parse(JSON.stringify(R))),'저장한 판을 다시 읽을 수 있어야 한다('+R.phase+')'); }
  ok(R.phase==='end','판이 끝나야 한다'); reach.push(wp+' '+R.floor+(R.done?'✓':'')); }
ok(!nan,'셈에 숫자가 아닌 값'); 
{ let n3=0,f3=0; for(const w in NK.WT) for(const k in NK.WT[w]) if(k.length===3) for(const u of NK.WT[w][k]){ n3++; if(Object.keys(u[2]).some(x=>x.startsWith('f_'))){ f3++; ok(u[1].length>0&&!/undefined/.test(u[1]),'특성 설명 '+u[0]); } } ok(n3===192&&f3===192,'3단계 특성의 고유 동작 '+f3+'/'+n3); if(process.argv.includes('--wt')) console.log('3단계 특성 고유 동작 '+f3+'/'+n3); }
/* 세트 고유 효과(v.0.0.18): 계열마다 하나 · 설명에 나오고 · 켜고 싸워도 수가 어긋나지 않는다 */
{ const src=require('fs').readFileSync(__dirname+'/../game/narak-sim.js','utf8');
  ok(Object.keys(NK.SETX).length===Object.keys(NK.FAM).length,'세트 고유 효과가 계열마다 하나');
  for(const f in NK.SETX){ const x=NK.SETX[f]; ok(NK.FAM[f]&&NK.SET[f].some(t=>t[0]===x[0]),'고유 효과의 단계 '+f); ok(NK.descSet(f,x[0]).includes(x[1]),'고유 효과 설명 '+f); ok(src.includes('X.'+f),'싸움 셈이 읽는 고유 효과 '+f);
    const R=NK.newRun({},'sword',5); R.floor=9; R.hp=100; R.room={k:'elite',seed:17}; R.phase='fight'; const ids=Object.values(NK.A).filter(a=>a.f===f).slice(0,6).map(a=>a.id); ids.forEach((id,i)=>{ R.bag[i]={t:'a',id}; });
    const G=NK.sim.make(R,[14,10]); ok(G.X[f]===1,'여섯 개면 고유 효과가 켜진다 '+f); let bad=0;
    for(let i=0;i<60*25&&!G.done;i++){ const inp=NK.sim.bot(G); inp.dash=i%70===0; inp.skill=true; NK.sim.step(G,1/60,inp); if(!Number.isFinite(G.p.hp)||!Number.isFinite(G.p.max)||G.mobs.some(m=>!Number.isFinite(m.hp)||!Number.isFinite(m.x))){ bad=1; break; } } ok(!bad&&G.dealt>0,'고유 효과를 켜고 싸우기 '+f); }
  const R=NK.newRun({},'sword',5); R.floor=9; R.hp=100; R.room={k:'fight',seed:3}; R.phase='fight'; ok(Object.keys(NK.sim.make(R,[14,10]).X).length===0,'세트가 없으면 고유 효과도 없다'); }
/* 전용 이펙트(v.0.0.19): 셈이 보내는 이름마다 그림 쪽에 칸이 있다 */
{ const fs=require('fs'),sim=fs.readFileSync(__dirname+'/../game/narak-sim.js','utf8'),fx=fs.readFileSync(__dirname+'/../ui/screens/narak-fx.js','utf8'),names=new Set(); let m; const re=/\['sfx','([a-z0-9]+)'/g; while((m=re.exec(sim))) names.add(m[1]); for(const q of sim.match(/,'([a-z0-9]+)'\);/g)||[]){ const n=q.slice(2,-3); if(fx.includes("case '"+n+"':")) names.add(n); }
  ok(names.size>=35,'전용 이펙트 이름 '+names.size); for(const n of names) ok(fx.includes("case '"+n+"':"),'이펙트 그림 '+n); }
/* 적 · 방 변형 · 보스 패턴(v.0.0.20): 표에 적힌 것은 모두 셈이 다루고 · 변형마다 싸워도 수가 어긋나지 않는다 */
{ const src=require('fs').readFileSync(__dirname+'/../game/narak-sim.js','utf8'),fx=require('fs').readFileSync(__dirname+'/../ui/screens/narak-fx.js','utf8'),S=NK.sim;
  ok(Object.keys(S.MOB).length>=18,'적 종류 '+Object.keys(S.MOB).length); for(const k in S.MOB) ok(src.includes("a==='"+S.MOB[k].atk+"'"),'적 행동 '+k+' '+S.MOB[k].atk);
  S.POOL.forEach((P,i)=>{ ok(P.length>=4,'구역 '+(i+1)+'의 적 수'); for(const t of P) ok(!!S.MOB[t],'구역의 적 '+t); }); { const seen={}; for(const P of S.POOL) for(const t of P) seen[t]=1; for(const k in S.MOB) ok(seen[k]||k==='mite','어느 구역에도 안 나오는 적 '+k); }
  const pats={}; S.BOSS.forEach((b,i)=>{ ok(b.pat.length>=5,'보스 '+(i+1)+' 패턴 수'); for(const q of b.pat){ const n=q.split(':')[0]; pats[n]=1; ok(src.includes("pat==='"+n+"'")||n==='summon','보스 패턴 '+n); ok(fx.includes(n+":'"),'보스 패턴 이름 '+n); } }); ok(Object.keys(pats).length>=12,'보스 패턴 종류 '+Object.keys(pats).length);
  for(const mu in S.MUT){ let found=0; for(let sd=1;sd<400&&!found;sd++){ const R=NK.newRun({},'sword',5); R.floor=12; R.hp=100; R.room={k:'fight',seed:sd}; R.phase='fight'; const G=S.make(R,[14,10]); if(G.mut!==mu) continue; found=1; let bad=0;
      for(let i=0;i<60*30&&!G.done;i++){ const inp=S.bot(G); S.step(G,1/60,inp); if(!Number.isFinite(G.p.hp)||G.mobs.some(m=>!Number.isFinite(m.hp)||!Number.isFinite(m.x))){ bad=1; break; } } ok(!bad,'변형 방에서 싸우기 '+mu); } ok(found,'변형 방이 나온다 '+mu); }
  for(let bi=0;bi<S.BOSS.length;bi++){ const R=NK.newRun({},'sword',5); R.floor=(bi+1)*5; R.hp=9999; R.room={k:'boss',seed:5+bi}; R.phase='fight'; const G=S.make(R,[14,10]); let bad=0; for(let i=0;i<60*60&&!G.done;i++){ const inp=S.bot(G); S.step(G,1/60,inp); G.p.hp=Math.max(G.p.hp,50); if(G.mobs.some(m=>!Number.isFinite(m.hp)||!Number.isFinite(m.x))||!Number.isFinite(G.p.x)){ bad=1; break; } } ok(!bad,'보스 '+(bi+1)+'와 한 분 싸우기'); }
  ok(NK.N.price.a[4]===280&&NK.N.price.a[1]===45,'상점 가격표'); }
/* 보스를 잡아 가방 칸이 열리면 맨 아랫줄이 바뀌어 최대 체력이 줄 수 있다: 체력은 최대를 넘지 않는다(252 / 199처럼 보이던 것) */
{ const R=NK.newRun({},'sword',9); R.tray=[]; R.bag.fill(null); R.open=NK.N.open0; R.bag[NK.N.W*NK.lastRow(R.open)]={t:'a',id:'l23'}; R.floor=5; R.phase='fight'; R.room={k:'boss',seed:5};
  const m0=NK.stats(R).max; R.hp=m0; NK.fought(R,{win:1,hp:m0,xp:0}); const m1=NK.stats(R).max; ok(m1<m0&&R.hp<=m1,'보스 처치로 칸이 열려 최대 체력이 줄면 체력도 맞춘다: '+R.hp+' / '+m1); }
/* 생장 세트로 전투 안에서만 는 최대 체력은 전투가 끝나면 남지 않는다 · 체력 값이 비어 와도 숫자로 남는다 */
{ const R=NK.newRun({},'sword',9); R.floor=1; R.phase='fight'; R.room={k:'fight',seed:5}; const m=NK.stats(R).max; NK.fought(R,{win:1,hp:m+40,xp:0}); ok(R.hp===m,'전투가 끝난 체력은 최대 체력을 넘지 않는다: '+R.hp+' / '+m);
  const R2=NK.newRun({},'sword',9); R2.floor=1; R2.phase='fight'; R2.room={k:'fight',seed:5}; NK.fought(R2,{win:1,xp:0}); ok(Number.isFinite(R2.hp)&&R2.hp>=1,'체력 값이 없을 때: '+R2.hp); }
/* 최대 체력 % 감소 유물을 들고 돌 틈의 싹(최대 체력 +15)을 먹거나, 벌어진 틈(가방 칸 +1)으로 맨 아랫줄이 바뀌어도 체력이 최대를 넘지 않는다 */
{ const R=NK.newRun({},'sword',9); R.tray=[]; R.bag.fill(null); R.bag[0]={t:'a',id:'a12'}; R.floor=3; R.phase='event'; R.ev='sprout'; R.hp=NK.stats(R).max; NK.choose(R,0); ok(R.hp<=NK.stats(R).max,'돌 틈의 싹: '+R.hp+' / '+NK.stats(R).max);
  const R2=NK.newRun({},'sword',9); R2.tray=[]; R2.bag.fill(null); R2.open=NK.N.open0; R2.bag[NK.N.W*NK.lastRow(R2.open)]={t:'a',id:'l23'}; R2.floor=3; R2.phase='event'; R2.ev='crack'; const m0=NK.stats(R2).max; R2.hp=m0; NK.choose(R2,0); ok(NK.stats(R2).max<m0&&R2.hp<=NK.stats(R2).max,'벌어진 틈: '+R2.hp+' / '+NK.stats(R2).max); }
/* 상점 가방 칸 · 상점 유물 강화(체력이 깎이는 유물) · 휴식처 가방 확장으로 최대 체력이 줄어도 체력이 넘지 않는다 */
{ const mk=ph=>{ const R=NK.newRun({},'sword',9); R.tray=[]; R.bag.fill(null); R.open=NK.N.open0; R.floor=3; R.phase=ph; R.gold=9999; return R; };
  let R=mk('shop'); R.bag[NK.N.W*NK.lastRow(R.open)]={t:'a',id:'l23'}; R.shop=[{k:'cell'}]; let m0=NK.stats(R).max; R.hp=m0; ok(NK.buy(R,0)===''&&NK.stats(R).max<m0&&R.hp<=NK.stats(R).max,'상점 가방 칸: '+R.hp+' / '+NK.stats(R).max);
  R=mk('shop'); R.bag[0]={t:'a',id:'p17'}; R.shop=[{k:'ench'}]; m0=NK.stats(R).max; R.hp=m0; ok(NK.buy(R,0,['b',0])===''&&NK.stats(R).max<m0&&R.hp<=NK.stats(R).max,'상점 유물 강화: '+R.hp+' / '+NK.stats(R).max);
  R=mk('rest'); R.bag[NK.N.W*NK.lastRow(R.open)]={t:'a',id:'l23'}; m0=NK.stats(R).max; R.hp=m0; ok(NK.rest(R,'cell')&&NK.stats(R).max<m0&&R.hp<=NK.stats(R).max,'휴식처 가방 확장: '+R.hp+' / '+NK.stats(R).max); }
/* 이벤트 경험치로 레벨 5가 되어도 주사위를 받는다(전투로 오를 때와 같다) */
{ for(const ev of ['glow','smith']){ const R=NK.newRun({},'sword',9); R.tray=[]; R.gold=999; R.lv=4; R.xp=NK.lvNeed(4)-1; R.floor=3; R.phase='event'; R.ev=ev; const d0=R.dice; NK.choose(R,0); ok(R.lv>=5&&R.dice===d0+Math.floor(R.lv/5),'이벤트 '+ev+'로 레벨 '+R.lv+' · 주사위 '+d0+' → '+R.dice); }
  const R=NK.newRun({},'sword',9); R.lv=4; R.xp=NK.lvNeed(4)-1; R.floor=3; R.phase='fight'; R.room={k:'fight',seed:5}; const d0=R.dice; NK.fought(R,{win:1,hp:50,xp:5}); ok(R.lv===5&&R.dice===d0+1&&R.lastDice===1,'전투로 레벨 5: 주사위 '+d0+' → '+R.dice); }
/* 엘리트 보상은 주사위로 다시 뽑아도 석판이 반드시 하나 있다 */
{ let miss=0,n=0; for(let s=1;s<=20;s++){ const R=NK.newRun({},'sword',s); R.tray=[]; R.first=0; R.floor=8; R.phase='fight'; R.room={k:'elite',seed:s}; NK.fought(R,{win:1,hp:50,xp:0}); if(R.phase!=='reward'||!R.opts.some(x=>x.t==='t')){ miss++; continue; } R.dice=30; for(let k=0;k<30;k++){ NK.reroll(R); n++; if(!R.opts.some(x=>x.t==='t')) miss++; } } ok(!miss&&n===600,'엘리트 보상 다시 뽑기의 석판: 빠진 횟수 '+miss+' / '+n); }
/* 메아리 석판 설명은 칸 거리를 바르게 센다(세 번째 칸이 「두 번째」로 나오던 것) · 휴식처 설명에는 없는 선택지(무기 제련)를 적지 않는다 */
{ for(let r=0;r<4;r++){ const d=NK.descT('t40',r); ok(/세 번째/.test(d)&&d.split('두 번째').length===2,'메아리 석판 설명 '+r+': '+d); } ok(!/제련/.test(NK.PATHN.rest[1]),'휴식처 설명: '+NK.PATHN.rest[1]); }
/* 활이 아닌 무기의 제련 형태 · 특성 설명에 화살이 나오지 않는다(화산 지팡이에 「화살비」가 적혀 있던 것) */
{ const L=[]; const walk=(A,st,w)=>A.forEach(nd=>{ const d=NK.fgDesc(nd,st); if(w!=='bow'&&/화살/.test(d)) L.push(w+' '+nd.n); walk(nd.c||[],st+1,w); }); for(const w in NK.FG) walk(NK.FG[w],0,w); for(const w in NK.WT) for(const k in NK.WT[w]) for(const u of NK.WT[w][k]) if(w!=='bow'&&/화살/.test(u[0]+u[1])) L.push(w+' '+u[0]); ok(!L.length,'활이 아닌 무기 설명의 화살: '+L.join(' · ')); }
/* 보관함이 가득 차면 휴식처 석판 제작은 아무것도 바꾸지 않는다(판의 난수도 그대로) */
{ const R=NK.newRun({},'sword',9); R.floor=3; R.phase='rest'; R.tray=[{t:'a',id:'k1'},{t:'a',id:'k2'},{t:'a',id:'k3'},{t:'a',id:'k4'}]; const s0=JSON.stringify(R); ok(NK.rest(R,'tablet')===false&&JSON.stringify(R)===s0,'가득 찬 보관함과 석판 제작'); }
/* 빈 자리를 넘겨도 멈추지 않는다(옮기기 · 돌리기 · 판매) */
{ const R=NK.newRun({},'sword',9); let e=''; try{ ok(NK.move(R,null,['b',0])===false&&NK.move(R,['b',0],null)===false&&NK.rotate(R,null)===false&&NK.sell(R,null)===0,'빈 자리는 false · 0'); }catch(x){ e=x.message; } ok(!e,'빈 자리에서 오류: '+e); }
/* 자리 조건이 안 맞거나 중복이라 꺼진 유물은 「초과」 단계를 세지 않는다 */
{ const bag=new Array(NK.N.W*NK.N.H).fill(null); bag[1]={t:'a',id:'l23',p:2}; bag[7]={t:'t',id:'t24'}; let c=NK.calc(bag,NK.N.open0); ok(c.lv[1]===0&&c.ov[1]===0,'자리 조건으로 꺼진 유물의 초과 '+c.lv[1]+' '+c.ov[1]);
  bag.fill(null); bag[18]={t:'a',id:'l23',p:2}; bag[19]={t:'a',id:'l23',p:2}; bag[12]={t:'t',id:'t24'}; bag[13]={t:'t',id:'t24'}; c=NK.calc(bag,NK.N.open0); ok(c.dup.size===1&&[18,19].every(i=>c.dup.has(i)?c.lv[i]===0&&c.ov[i]===0:c.lv[i]===NK.A.l23.mx&&c.ov[i]>0),'중복으로 꺼진 유물의 초과 '+c.lv[18]+'/'+c.ov[18]+' '+c.lv[19]+'/'+c.ov[19]); }
/* 여러 판을 아무렇게나 해 보아도(전투 안에서 는 체력 포함) 체력이 최대를 넘지 않고, 저장했다 읽어도 버려지지 않는다 */
{ const W=Object.keys(NK.WP); let over=0,lost=0,steps=0,err='';
  for(let s=1;s<=48&&!err;s++){ const R=NK.newRun({},W[s%W.length],s); let q=s*7919+1; const rr=n=>{ q=(q*48271)%2147483647; return n>0?q%n:0; };
    for(let g=0;g<1200&&R.phase!=='end';g++){ steps++; const p=R.phase; try{
      if(p==='pact') NK.pactPick(R,-1);
      else if(p==='path'){ while(R.tray.length>NK.N.tray) NK.sell(R,['t',0]); NK.go(R,rr(R.paths.length)); }
      else if(p==='fight'){ const m=NK.stats(R).max; NK.fought(R,{win:rr(30)>0?1:0,hp:rr(3)?m+rr(41):1+rr(m),xp:rr(R.floor*25+60),gold:rr(60)}); }
      else if(p==='reward'){ if(R.dice>0&&rr(3)===0) NK.reroll(R); else if(rr(5)===0||NK.take(R,rr(3))!=='') NK.skip(R); }
      else if(p==='shop'){ R.gold+=rr(200); for(let i=0;i<4;i++) NK.buy(R,rr(R.shop.length),['b',NK.ORDER[rr(R.open)]]); NK.leave(R); }
      else if(p==='rest'){ if(!NK.rest(R,['heal','cell','tablet'][rr(3)])) NK.rest(R,'heal'); }
      else if(p==='wup') NK.wup(R,rr(NK.wupOpts(R).length));
      else if(p==='lvup'){ if(NK.lvPick(R,rr(R.lopts.length))!=='') NK.lvSkip(R); }
      else if(p==='altar'){ if(NK.enchant(R,['b',NK.ORDER[rr(R.open)]])!=='') NK.altarLeave(R); }
      else if(p==='event'){ const E=NK.EV[R.ev][2]; let i=rr(E.length); if(NK.evNo(R,i)) i=E.findIndex((x,j)=>!NK.evNo(R,j)); NK.choose(R,i); }
      else if(p==='forge') NK.forge(R,rr(NK.fgOpts(R).length));
      if(R.tray.length&&rr(2)){ const F=NK.ORDER.slice(0,R.open).filter(i=>!R.bag[i]); if(F.length) NK.move(R,['t',0],['b',F[rr(F.length)]]); }
    }catch(x){ err=p+' '+x.message; break; }
      if(R.hp>NK.stats(R).max) over++; if(!NK.okRun(JSON.parse(JSON.stringify(R)))) lost++; } }
  ok(!err,'자동 판 오류: '+err); ok(!over,'체력이 최대 체력을 넘은 걸음 '+over+' / '+steps); ok(!lost,'저장했다 읽으면 버려지는 걸음 '+lost); }
/* 한 적은 한 번만 쓰러진다: 메아리 추가 타격이 막타를 쳐도 처치 · 골드 · 경험치가 두 번 세지지 않는다 */
{ const S=NK.sim; let over=0,mis=0;
  for(let sd=1;sd<=8;sd++){ const R=NK.newRun({},'sword',5); R.floor=8+sd; R.hp=9999; R.room={k:'fight',seed:sd*37}; R.phase='fight'; const G=S.make(R,[16,10]); G.S.echo=100; let kev=0,gev=0;
    for(let i=0;i<60*240&&!G.done;i++){ S.step(G,1/60,S.bot(G)); for(const e of G.ev) if(e[0]==='kill'){ kev++; gev+=e[4]; } }
    if(G.kills>G.id-1) over++; if(kev!==G.kills||gev!==G.gold-(G.mut&&G.win?6+G.f:0)) mis++; }
  ok(!over&&!mis,'한 적은 한 번만 쓰러진다(처치 수 ≤ 나온 적 · 처치 알림 = 처치 수 · 골드 합) '+over+' '+mis); }
/* 적은 서로 밀려도 방 밖으로 나가지 않는다(밖에 선 적은 칼도 탄도 닿지 않아 싸움이 길어졌다) */
{ const S=NK.sim; let out=0,worst=0;
  for(let sd=1;sd<=10;sd++) for(const dim of [[16,10],[11,10]]){ const R=NK.newRun({},'hammer',5); R.floor=6+sd*2; R.hp=9999; R.room={k:sd%3?'fight':'elite',seed:sd*101}; R.phase='fight'; const G=S.make(R,dim);
    for(let i=0;i<60*120&&!G.done;i++){ S.step(G,1/60,S.bot(G)); G.p.hp=G.p.max; for(const m of G.mobs){ if(m.hp<=0) continue; const o=Math.max(m.r-m.x,m.x-(G.W-m.r),m.r-m.y,m.y-(G.H-m.r)); if(o>1e-6){ out++; worst=Math.max(worst,o); } } } }
  ok(!out,'적은 방 밖으로 밀려나지 않는다 '+out+' · 가장 멀리 '+worst.toFixed(2)); }
/* 매복 방: 내가 구석에 있어도 적이 내 바로 곁에 나오지 않는다(2.5칸 밖에 나오고, 한꺼번에 몰려 서로 밀려도 1.5칸 안으로는 들어오지 않는다) */
{ const S=NK.sim; let near=0,n=0;
  for(let sd=1;sd<=30;sd++){ const R=NK.newRun({},'sword',5); R.floor=12; R.hp=9999; R.room={k:'fight',seed:sd*13}; R.phase='fight'; const G=S.make(R,sd%2?[16,10]:[10,16]); G.mut='ambush'; G.waves=[[].concat(...G.waves)];
    const cx=[.4,G.W-.4][sd%2],cy=[.4,G.H-.4][(sd>>1)%2]; G.p.x=cx; G.p.y=cy; const seen=new Set();
    for(let i=0;i<60*2&&!G.done;i++){ S.step(G,1/60,{mx:0,my:0}); for(const m of G.mobs) if(!seen.has(m.id)){ seen.add(m.id); n++; if(Math.hypot(m.x-G.p.x,m.y-G.p.y)<1.5) near++; } } }
  ok(n>100&&!near,'매복 적은 내 둘레 1.5칸 밖에 나온다 '+near+'/'+n); }
/* 사수 · 도깨비불 · 저격수는 예고선이 마지막에 가리킨 쪽으로 쏜다 */
{ const S=NK.sim; let n=0,mis=0,worst=0;
  for(let sd=1;sd<=6;sd++){ const R=NK.newRun({},'sword',5); R.floor=14; R.hp=9999; R.room={k:'fight',seed:sd*7}; R.phase='fight'; const G=S.make(R,[16,10]); G.mut=null; G.waves=[[['archer',2],['wisp',2],['sniper',1]]];
    for(let i=0;i<60*25&&!G.done;i++){ const pend=G.tele.filter(t=>t.k==='aim'&&t.follow&&!t.follow.boss),es0=new Set(G.eshots); S.step(G,1/60,{mx:Math.cos(i/23),my:Math.sin(i/31)}); G.p.inv=99; G.p.hp=G.p.max;
      for(const t of pend) if(t.dead&&t.follow.hp>0){ n++; let best=9; for(const s of G.eshots) if(!es0.has(s)){ const a=Math.atan2(s.vy,s.vx)-t.ang; best=Math.min(best,Math.abs(Math.atan2(Math.sin(a),Math.cos(a)))); } if(best>1e-6){ mis++; worst=Math.max(worst,best); } } } }
  ok(n>40&&!mis,'적 탄은 마지막 예고선 쪽으로 나간다 '+mis+'/'+n+' · 가장 어긋남 '+worst.toFixed(2)); }
/* 예고 중에 쓰러진 적의 공격은 나가지 않고, 마지막 적이 쓰러지면 싸움이 바로 끝난다(사수 · 감시탑 · 저격수) */
{ const S=NK.sim; let tried=0,late=0,fired=0;
  for(let sd=1;sd<=12;sd++){ const R=NK.newRun({},'sword',5); R.floor=30; R.hp=9999; R.room={k:'fight',seed:sd*11}; R.phase='fight'; const G=S.make(R,[16,10]); G.mut=null; G.waves=[[[['archer','turret','sniper'][sd%3],2]]];
    for(let i=0;i<60*20&&!G.done;i++){ S.step(G,1/60,{mx:0,my:0}); G.p.hp=G.p.max; if(G.tele.some(t=>t.then&&!t.mine&&t.T-t.t>.25)){ tried++; for(const m of G.mobs) m.hp=0; const n0=G.eshots.length; let k=0; while(!G.done&&k++<3) S.step(G,1/60,{mx:0,my:0}); if(!G.done||!G.win) late++; if(G.eshots.length>n0) fired++; break; } } }
  ok(tried>=10&&!late&&!fired,'쓰러진 적의 예고 공격은 사라지고 싸움이 곧 끝난다 '+tried+' · 늦음 '+late+' · 나간 탄 '+fired); }
/* 예고를 낸 적이 쓰러지면 그 예고는 바로 사라진다(끝까지 차오른 뒤 아무 일 없이 사라져 괜히 피하게 하던 것) */
{ const S=NK.sim; let n=0,stay=0;
  for(let sd=1;sd<=12;sd++){ const R=NK.newRun({},'sword',5); R.floor=26; R.hp=9999; R.room={k:'fight',seed:sd*23}; R.phase='fight'; const G=S.make(R,[16,10]); G.mut=null; G.waves=[[[['archer','rusher','mortar','hexer'][sd%4],3]]];
    for(let i=0;i<60*20&&!G.done;i++){ S.step(G,1/60,{mx:0,my:0}); G.p.hp=G.p.max; const t=G.tele.find(q=>q.src&&!q.mine&&q.T-q.t>.25); if(!t) continue; n++; const m=t.src,own=G.tele.filter(q=>q.src===m); m.hp=0; S.step(G,1/60,{mx:0,my:0}); if(own.some(q=>G.tele.includes(q))) stay++; break; } }
  ok(n>=10&&!stay,'쓰러진 적의 예고는 바로 사라진다 '+stay+'/'+n); }
/* 키보드 대각선(길이 √2 입력)으로 대시해도 곧은 대시와 같은 거리를 간다 */
{ const S=NK.sim,D={};
  for(const [mx,my] of [[1,0],[1,1],[0,-1],[-1,1]]){ const R=NK.newRun({},'sword',5); R.floor=3; R.hp=100; R.room={k:'fight',seed:3}; R.phase='fight'; const G=S.make(R,[16,10]); G.waves=[]; G.wi=0; G.mobs=[{id:99,t:'ghoul',x:1,y:1,r:.3,hp:1e9,max:1e9,st:'in',tt:1e9,cd:9,slow:0,burn:0,pois:0,poisT:0,flash:0}];
    G.p.x=8; G.p.y=5; S.step(G,1/60,{mx,my,dash:true}); for(let i=0;i<14;i++) S.step(G,1/60,{mx:0,my:0}); D[mx+','+my]=Math.hypot(G.p.x-8,G.p.y-5); }
  ok(Object.values(D).every(d=>Math.abs(d-D['1,0'])<1e-6)&&D['1,0']>2,'대각선 대시도 같은 거리 '+Object.entries(D).map(([k,v])=>k+':'+v.toFixed(2)).join(' ')); }
/* 세 번째 공격의 확정 치명타(f_crit3)는 그 공격에만 붙는다: 바로 뒤에 쓴 스킬은 치명타가 아니다 */
{ const S=NK.sim; let bad3=0,c3=0;
  for(const wp of ['sword','bow']){ const R=NK.newRun({},wp,5); R.floor=6; R.hp=9999; R.room={k:'fight',seed:5}; R.phase='fight'; const G=S.make(R,[16,10]); G.flags={f_crit3:1}; G.X={}; G.S.crit=0; G.waves=[]; G.wi=0;
    G.mobs=[0,1].map(i=>({id:90+i,t:'brute',x:8+(i?1:-1),y:5.6,r:.6,hp:1e9,max:1e9,sp:0,c:'#fff',st:'wind',tt:99,cd:99,slow:0,burn:0,pois:0,poisT:0,flash:0,kx:0,ky:0})); G.p.x=8; G.p.y=7;
    for(let i=0;i<60*20;i++){ const a0=G.an|0; S.step(G,1/60,{mx:0,my:0,atk:true,skill:true}); G.p.inv=99; G.p.hp=G.p.max; for(const m of G.mobs){ m.st='wind'; m.tt=99; m.hp=1e9; }
      const third=(G.an|0)>a0&&G.an%3===0; if(third&&wp==='sword') G.p.scd=0; for(const e of G.ev) if(e[0]==='hit'&&e[4]){ c3++; if(e[5]==='skill'||wp==='sword'&&!third) bad3++; } } }
  ok(c3>5&&!bad3,'확정 치명타는 세 번째 공격에만 '+bad3+'/'+c3); }
/* 보호막을 얻는 효과(네 번째 공격 · 처치 · 재생)는 이미 가진 보호막을 깎지 않는다 */
{ const S=NK.sim,mk=()=>{ const R=NK.newRun({},'sword',5); R.floor=6; R.hp=9999; R.room={k:'fight',seed:9}; R.phase='fight'; const G=S.make(R,[16,10]); G.X={}; G.waves=[]; G.wi=0; G.p.x=8; G.p.y=7;
    G.mobs=[{id:91,t:'brute',x:8,y:5.8,r:.6,hp:1e9,max:1e9,sp:0,c:'#fff',st:'wind',tt:99,cd:99,slow:0,burn:0,pois:0,poisT:0,flash:0,kx:0,ky:0}]; return G; },run=(G,sec)=>{ for(let i=0;i<60*sec&&!G.done;i++){ S.step(G,1/60,{mx:0,my:0,atk:true}); G.p.inv=99; for(const m of G.mobs) if(m.id===91){ m.st='wind'; m.tt=99; } } };
  let G=mk(); G.flags={f_shield4:1}; G.p.sh=90; run(G,3); const a=G.p.sh;
  G=mk(); G.flags={f_killshield:1}; G.p.sh=90; for(let i=0;i<3;i++) G.mobs.push({id:80+i,t:'bat',x:7.4+i*.6,y:6.3,r:.24,hp:1,max:1,sp:0,c:'#fff',st:'wind',tt:99,cd:99,slow:0,burn:0,pois:0,poisT:0,flash:0,kx:0,ky:0}); run(G,2); const b=G.p.sh;
  G=mk(); G.flags={}; G.S.shregen=5; G.S.shield=0; G.p.sh=40; run(G,7); const c=G.p.sh;
  ok(a>=90&&b>=90&&c>=40,'보호막을 얻어도 줄지 않는다 '+[a,b,c].map(x=>x.toFixed(1)).join(' ')); }
/* 낙뢰 쿨타임 감소가 100%를 넘어도 낙뢰는 쉬어 가며 떨어진다(매 걸음 떨어지지 않는다) */
{ const S=NK.sim,R=NK.newRun({},'sword',5); R.floor=6; R.hp=9999; R.room={k:'fight',seed:9}; R.phase='fight'; const G=S.make(R,[16,10]); G.X={}; G.flags={}; G.waves=[]; G.wi=0;
  G.mobs=[{id:91,t:'brute',x:3,y:3,r:.6,hp:1e12,max:1e12,sp:0,c:'#fff',st:'wind',tt:99,cd:99,slow:0,burn:0,pois:0,poisT:0,flash:0,kx:0,ky:0}]; G.S.bolt=50; G.S.boltcd=150; let n=0;
  for(let i=0;i<60*6;i++){ S.step(G,1/60,{mx:0,my:0}); G.mobs[0].st='wind'; G.mobs[0].tt=99; for(const e of G.ev) if(e[0]==='bolt') n++; }
  ok(n>=3&&n<=8,'낙뢰 쿨타임 상한(6초에 '+n+'번)'); }
/* 문지기의 연속 돌진이 끝나면 다음 패턴까지 쉬는 틈이 있다 */
{ const S=NK.sim; let gaps=[];
  for(const bi of [0,3,4]){ const R=NK.newRun({},'sword',5); R.floor=(bi+1)*5; R.hp=9999; R.room={k:'boss',seed:3+bi}; R.phase='fight'; const G=S.make(R,[16,10]); let tEnd=null,st0='';
    for(let i=0;i<60*90&&!G.done;i++){ S.step(G,1/60,{mx:Math.sin(i/50),my:Math.cos(i/70)}); G.p.hp=G.p.max; const b=G.mobs.find(m=>m.boss); if(!b) continue; b.hp=b.max;
      if(st0==='dash'&&b.st!=='dash'&&!b.again&&!(b.q>0)) tEnd=G.t; st0=b.st; for(const e of G.ev) if(e[0]==='bosspat'&&tEnd!=null){ gaps.push(G.t-tEnd); tEnd=null; } } }
  ok(gaps.length>=4&&Math.min(...gaps)>=1,'연속 돌진 뒤 쉬는 틈 '+gaps.length+'번 · 가장 짧음 '+Math.min(...gaps).toFixed(2)+'초'); }
/* 문지기의 벽 패턴: 틈이 예고 시간 안에 걸어서 닿는 자리에 난다(세로로 긴 방 · 분노 때의 세로 벽 포함) */
{ const S=NK.sim,pr=S.K.r; let n=0,far=0,worst=0;
  for(const bi of [4,5,6]) for(const dim of [[10,18],[10,16],[18,10],[11,10]]) for(let sd=1;sd<=3;sd++){ const R=NK.newRun({},'sword',5); R.floor=(bi+1)*5; R.hp=9999; R.room={k:'boss',seed:sd*31+bi}; R.phase='fight'; const G=S.make(R,dim); const seen=new Set();
    for(let i=0;i<60*100&&!G.done;i++){ S.step(G,1/60,S.bot(G)); G.p.hp=G.p.max; const b=G.mobs.find(m=>m.boss); if(b&&b.hp<b.max*.3) b.hp=b.max*(i%2?.45:.9);
      const W=G.tele.filter(t=>t.k==='line'&&!seen.has(t)&&(t.x===0&&t.x2===G.W||t.y===0&&t.y2===G.H)&&t.w>1); if(!W.length) continue; for(const t of W) seen.add(t);
      for(const [ax,T0] of [['y',1.6],['x',2.9]]){ const L=W.filter(t=>t.T===T0); if(!L.length) continue; n++; const c=ax==='y'?G.p.y:G.p.x,lim=ax==='y'?G.H:G.W; let best=99;
        for(let v=pr;v<=lim-pr;v+=.02) if(L.every(t=>Math.abs(v-(ax==='y'?t.y:t.x))>t.w/2+pr*.6)) best=Math.min(best,Math.abs(v-c));
        const reach=S.K.speed*(T0===1.6?1.2:1.5); if(best>reach){ far++; worst=Math.max(worst,best); } } } }
  ok(n>=20&&!far,'벽의 틈은 걸어서 닿는다 '+far+'/'+n+' · 가장 먼 틈 '+worst.toFixed(1)); }
/* 휘두르는 근접 무기는 칼이 닿지 않는 적을 노려 허공을 베지 않는다(헛스윙에 쿨타임만 돌던 것) */
{ const S=NK.sim; let atk=0,miss=0;
  for(const wp of ['sword','dagger','fist','scythe','spear']) for(let sd=1;sd<=6;sd++){ const R=NK.newRun({},wp,5); R.floor=4+sd*2; R.hp=9999; R.room={k:'fight',seed:sd*19}; R.phase='fight'; const G=S.make(R,[16,10]);
    for(let i=0;i<60*90&&!G.done;i++){ const inp=S.bot(G); inp.skill=false; S.step(G,1/60,inp); G.p.hp=G.p.max; if(G.ev.some(e=>e[0]==='atk')){ atk++; if(!G.ev.some(e=>e[0]==='hit')) miss++; } } }
  ok(atk>2000&&miss<=atk*.005,'근접 헛스윙 '+miss+'/'+atk); }
/* 줄 예고(돌진 · 바큇살 · 벽)는 그려진 띠 끝 너머에 선 나를 맞히지 않는다 · 띠 안이면 맞힌다 */
{ const S=NK.sim,res=[];
  for(const [px,py,want] of [[8.5,5,false],[7.5,5.4,true],[4.5,5,false],[8.1,5,true],[6,5.8,false],[4.9,5.3,true]]){ const R=NK.newRun({},'sword',5); R.floor=6; R.hp=100; R.room={k:'fight',seed:9}; R.phase='fight'; const G=S.make(R,[16,10]); G.X={}; G.flags={}; G.S.dodge=0; G.S.def=0; G.p.sh=0; G.waves=[]; G.wi=0;
    G.mobs=[{id:91,t:'brute',x:14,y:9,r:.6,hp:1e9,max:1e9,sp:0,c:'#fff',st:'wind',tt:99,cd:99,slow:0,burn:0,pois:0,poisT:0,flash:0,kx:0,ky:0}]; G.tele.push({k:'line',x:5,y:5,x2:8,y2:5,w:1,T:.05,t:0,dmg:10});
    G.p.x=px; G.p.y=py; const h0=G.p.hp; for(let i=0;i<6;i++) S.step(G,1/60,{mx:0,my:0}); res.push((G.p.hp<h0)===want); }
  ok(res.every(x=>x),'줄 예고는 그려진 띠만 맞힌다 '+res.join(' ')); }
/* 모든 적 탄은 예고가 끝나는 걸음에만 생긴다(도깨비불도 예고선이 먼저 뜬다) */
{ const S=NK.sim; let n=0,raw=0;
  for(let sd=1;sd<=14;sd++){ const R=NK.newRun({},'bow',5); const boss=sd>7; R.floor=boss?(sd-7)*5:[2,11,14,20,26,31,34][sd-1]; R.hp=9999; R.room={k:boss?'boss':'fight',seed:sd*17}; R.phase='fight'; const G=S.make(R,[16,10]); if(!boss&&sd<=3) G.waves=[[['wisp',3],['archer',1]],[['wisp',4]]];
    for(let i=0;i<60*40&&!G.done;i++){ const t0=new Set(G.tele),e0=new Set(G.eshots); S.step(G,1/60,S.bot(G)); G.p.hp=G.p.max; const fresh=G.eshots.filter(s=>!e0.has(s)).length; if(!fresh) continue; n+=fresh; if(![...t0].some(t=>t.dead&&t.then)) raw+=fresh; } }
  ok(n>200&&!raw,'예고 없이 나온 적 탄 '+raw+'/'+n); }
/* 같은 자리에 겹친 두 적도 서로 떼어 놓는다 */
{ const S=NK.sim,R=NK.newRun({},'sword',5); R.floor=3; R.hp=9999; R.room={k:'fight',seed:4}; R.phase='fight'; const G=S.make(R,[16,10]); G.mut=null; G.waves=[]; G.wi=0; G.p.x=8; G.p.y=9;
  G.mobs=[0,1].map(i=>({id:70+i,t:'ghoul',x:4,y:2,r:.38,hp:1e9,max:1e9,sp:2.2,c:'#fff',st:'move',tt:0,cd:9,slow:0,burn:0,pois:0,poisT:0,flash:0,kx:0,ky:0}));
  for(let i=0;i<30;i++) S.step(G,1/60,{mx:0,my:0}); const d=Math.hypot(G.mobs[0].x-G.mobs[1].x,G.mobs[0].y-G.mobs[1].y); ok(d>.5,'겹친 두 적이 떨어진다 '+d.toFixed(2)); }
/* 방 변형 「엘리트 무리」의 설명은 하는 일(첫 웨이브에 엘리트 하나를 더한다)과 맞다 */
{ const S=NK.sim; let found=0,okw=0;
  for(let sd=1;sd<4000&&found<5;sd++){ const R=NK.newRun({},'sword',5); R.floor=10; R.hp=100; R.room={k:'fight',seed:sd}; R.phase='fight'; const G=S.make(R,[16,10]); if(G.mut!=='elites') continue; found++; if(G.waves[0].some(q=>q[0]==='elite')&&G.waves.slice(1,-1).every(L=>!L.some(q=>q[0]==='elite'))) okw++; }
  ok(found===5&&okw===5&&!/웨이브마다/.test(S.MUT.elites[1]),'엘리트 무리 설명 · 동작 '+okw+'/'+found+' · '+S.MUT.elites[1]); }
/* 항아리: 보관함이 가득 차면 나온 것은 가방 빈칸에 놓이고, 상점을 나갈 때 돌려받는 것도 잃지 않는다 */
{ const R=NK.newRun({},'sword',9); R.floor=3; R.phase='shop'; R.gold=999; R.bag.fill(null); R.tray=[];
  R.bag[0]={t:'a',id:'k1'}; R.bag[1]={t:'a',id:'k2'}; ok(NK.jarPut(R,['b',0])===''&&NK.jarPut(R,['b',1])==='','항아리 넣기');
  while(R.tray.length<NK.N.tray) R.tray.push({t:'a',id:'k3'}); const n0=R.tray.length+R.bag.filter(Boolean).length+R.jar.length;
  const e=NK.jarRoll(R); const n1=R.tray.length+R.bag.filter(Boolean).length+R.jar.length;
  ok(e===''&&n1===n0-1&&R.tray.length===NK.N.tray&&R.bag.filter(Boolean).length===1,'항아리 결과는 보관함이 차면 가방에: '+e+' '+n0+'→'+n1+' 보관함 '+R.tray.length);
  const R2=NK.newRun({},'sword',9); R2.floor=3; R2.phase='shop'; R2.bag.fill(null); R2.tray=[]; R2.bag[0]={t:'a',id:'k1'}; NK.jarPut(R2,['b',0]); while(R2.tray.length<NK.N.tray) R2.tray.push({t:'a',id:'k3'});
  NK.jarOut(R2); ok(R2.jar.length===0&&R2.bag.filter(Boolean).length===1,'상점을 나가면 항아리의 것은 돌아온다(보관함이 차면 가방)'); }
/* 이벤트 선택은 무엇이 바뀌었는지 알린다(빈 글이나 undefined가 없다) */
{ let badm=0,seen=0; for(const id of Object.keys(NK.EV)){ for(let c=0;c<NK.EV[id][2].length;c++){ seen++; const R=NK.newRun({},'sword',7); R.floor=4; R.phase='event'; R.ev=id; R.gold=500; R.hp=NK.stats(R).max;
      let m=''; try{ m=NK.choose(R,c); }catch(x){ m='ERR '+x.message; } if(typeof m!=='string'||!m||/undefined|NaN|ERR/.test(m)) badm++; } }
  ok(seen>=30&&!badm,'이벤트 결과 글 '+badm+'/'+seen); }
/* 일시정지에서 그만두면 쓰러진 것이 아니라 포기로 남는다 */
{ const R=NK.newRun({},'sword',9); R.floor=6; R.phase='fight'; R.room={k:'fight',seed:3}; NK.fought(R,{win:0,hp:0,xp:0,quit:1}); ok(R.quit===1,'포기 표시'); }
/* 저장이 어긋나도(가방 칸 수 · 길 목록) 읽을 때 바로잡는다 */
{ const R=NK.newRun({},'sword',9); R.floor=3; R.phase='path'; R.open=999; R.paths=[{k:'nope'}]; ok(NK.okRun(R)&&R.open<=NK.ORDER.length&&R.paths.every(q=>NK.PATHN[q.k]),'저장 바로잡기 '+R.open);
  const R2=NK.newRun({},'sword',9); R2.open=-5; ok(NK.okRun(R2)&&R2.open===NK.N.open0,'가방 칸 아래 한도 '+R2.open); }
/* 보스 조준 · 부채 사격은 쏘기 직전에 방향이 고정된다(마지막 순간까지 따라오지 않는다) · 원형 예고는 피해가 없는 시전 고리다 */
{ const S=NK.sim; let n=0,moved=0,cast=0,castDmg=0;
  for(const bi of [0,1,3]){ const R=NK.newRun({},'sword',5); R.floor=bi*5+5; R.hp=9999; R.room={k:'boss',seed:11}; R.phase='fight'; const G=S.make(R,[16,10]);
    for(let i=0;i<60*40&&!G.done;i++){ const ang=new Map(G.tele.filter(t=>t.k==='aim'&&t.track).map(t=>[t,t.ang])); S.step(G,1/60,{mx:Math.cos(i/17),my:Math.sin(i/29)}); G.p.hp=G.p.max; G.p.inv=9;
      for(const [t,a] of ang){ if(t.T-t.t<(t.lock||0)-1/60&&t.t<t.T){ n++; if(Math.abs(t.ang-a)>1e-9) moved++; } }
      for(const t of G.tele) if(t.cast){ cast++; if(t.dmg) castDmg++; } } }
  ok(n>20&&!moved,'고정된 조준선은 움직이지 않는다 '+moved+'/'+n); ok(cast>0&&!castDmg,'시전 고리는 피해가 없다 '+castDmg+'/'+cast); }
/* 화상 · 독 같은 지속 피해는 적을 번쩍이게 하지 않고 숫자를 0.5초마다 묶어 띄운다 */
{ const S=NK.sim; const R=NK.newRun({},'sword',5); R.floor=8; R.hp=9999; R.room={k:'fight',seed:4}; R.phase='fight'; const G=S.make(R,[16,10]); G.waves=[]; G.wi=0;
  G.mobs=[{id:99,t:'brute',x:12,y:5,r:.6,hp:99999,max:99999,st:'move',tt:0,cd:9,burn:99,slow:0,pois:0,flash:0}]; G.S.burn=400; let nums=0,flash=0;
  for(let i=0;i<60*3;i++){ S.step(G,1/60,{mx:0,my:0}); G.p.hp=G.p.max; for(const e of G.ev) if(e[0]==='hit'&&e[6]) nums++; if(G.mobs[0].flash>0) flash++; }
  ok(nums>=4&&nums<=8,'지속 피해 숫자는 묶어서 '+nums); ok(!flash,'지속 피해는 번쩍이지 않는다 '+flash); }
{ // v.0.0.22 가방 확장 · 석판 합치기
  const R=NK.newRun({},'sword',31); R.phase='shop'; R.gold=9999; R.shopCell=0; const o0=R.open; let okN=0;
  R.shop=[{k:'cell',p:1}]; for(let i=0;i<6;i++){ if(NK.buy(R,0)==='') okN++; }
  ok(okN===4&&R.open===o0+4,'상점마다 가방 칸 4번 '+okN+' '+(R.open-o0));
  ok(NK.ORDER.length===NK.N.W*NK.N.maxRows,'가방 제한 없음 '+NK.ORDER.length);
  const T2=Object.keys(NK.T); R.tray=[{t:'t',id:T2[0],r:0},{t:'t',id:T2[1],r:1},{t:'t',id:T2[2],r:0}];
  ok(NK.fuse(R,['t',0],['t',1])!=='','모루가 아니면 합칠 수 없다'); R.phase='forge'; R.fg='';
  ok(NK.fuse(R,['t',0],['t',1])==='','석판 합치기'); ok(R.tray[0].fx===T2[1]&&R.tray.length===2,'합친 석판 '+R.tray.length);
  R.tray.push({t:'t',id:T2[3],r:0}); ok(NK.fuse(R,['t',1],['t',2])!=='','모루마다 한 번'); R.fg='0'; ok(NK.fuseOk(R),'다음 모루에서는 다시 합칠 수 있다'); R.tray.pop();
  ok(NK.fuse(R,['t',0],['t',1])!=='','합친 석판은 다시 합칠 수 없다'); ok(NK.fuse(R,['t',1],['t',0])!=='','합친 석판은 재료도 될 수 없다');
  R.bag[0]=R.tray.shift(); const c=NK.bagCode({bag:R.bag,open:R.open}); ok(/\*/.test(c),'합친 석판 가방 코드 '+c.slice(0,30));
  const B=NK.bagFrom(c); ok(B&&B[0]&&B[0].fx===T2[1],'합친 석판 코드 되읽기');
  ok(NK.okRun(R),'합친 석판 저장 검사'); ok(NK.calc(R.bag,R.open).lv.length===NK.ORDER.length,'가방 셈 길이');
  ok(typeof NK.descSlab(R.bag[0])==='string'&&NK.descSlab(R.bag[0]).includes('②'),'합친 석판 설명');
}
console.log('나락 점검: 유물 '+A.length+' · 석판 '+T.length+' · 자동 '+runs+'판 도달 층 ['+reach.join(' ')+'] · 사건 '+evs+' · 레벨 업 '+lvs+' · 제단 '+alts+' · 제련 '+fgs+' · 걸음 '+steps+(bad?' · 실패 '+bad:' · 통과'));
process.exit(bad?1:0);
