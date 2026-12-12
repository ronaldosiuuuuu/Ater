/* 전사의 무덤 점검: 자료 꼴 · 죽은 사건 없음 · 판정 확률 · 한 판을 자동 조작으로 끝까지 돌려 보기(node tools/mudeom_check.js). --stat을 붙이면 밸런스 표를 보여 준다 */
const MD=require('../game/mudeom.js'); require('../game/mudeom-data.js');
let bad=0; const ok=(c,m)=>{ if(!c){ bad++; console.log('✗ '+m); } };
const N=MD.N,STAT=process.argv.includes('--stat');
/* ── 자료 ── */
const FXK=['hpp','max','en','w','ab','pot','up','gear','gup','rgear','slot','sk','rsk','refill','fight','flag','bonus'],NEEDK=['w','ab','pot','en','tag','fl'],PK=['hp','dr','dmg','skd','crit','en','disc','wgain','regen','chk'];
const SKK=['x','hits','pierce','block','counter','guard','stun','heal','en','dot','weak','vuln','emp'],KINDS=['chk','deal','npc','trap','grave'];
const names=T=>Object.values(T).map(x=>x.n); for(const [nm,T] of [['기원',MD.ORIGIN],['사건',MD.EV],['적',MD.MOB],['무구',MD.GEAR],['스킬',MD.SK]]) ok(new Set(names(T)).size===names(T).length,nm+' 이름이 겹친다');
ok(N.plan.length===N.floors,'층 계획의 길이'); ok(Object.keys(MD.ORIGIN).length>=3,'기원 3개 이상'); ok(Object.keys(MD.EV).length>=30,'사건 30개 이상: '+Object.keys(MD.EV).length);
for(const id in MD.ORIGIN){ const o=MD.ORIGIN[id]; ok(MD.ABK.every(k=>Number.isInteger(o.ab[k])&&o.ab[k]>=3&&o.ab[k]<=18),'기원 어빌리티 '+id); ok(MD.GEAR[o.wp]&&MD.GEAR[o.wp].s==='wp','기원 무구 '+id); ok(o.sk.length<=N.sk&&o.sk.every(s=>MD.SK[s]),'기원 스킬 '+id); ok(MD.AB[o.main],'기원 주 어빌리티 '+id); ok(o.d&&o.n,'기원 글 '+id); }
for(const id in MD.GEAR){ const g=MD.GEAR[id]; ok(['wp','acc','boon'].includes(g.s)&&g.g>=0&&g.g<=2&&g.n&&g.d,'무구 꼴 '+id); if(g.s==='wp') ok(g.atk>0&&MD.AB[g.ab],'무기 수치 '+id); for(const k in g.e||{}) ok(PK.includes(k),'모르는 효과 '+id+' '+k); for(const a in (g.e&&g.e.chk)||{}) ok(MD.AB[a],'모르는 어빌리티 '+id); }
for(const id in MD.SK){ const s=MD.SK[id]; ok(s.u>=1&&s.u<=5&&s.n&&s.d&&(!s.ab||MD.AB[s.ab]),'스킬 꼴 '+id); for(const k in s.e) ok(SKK.includes(k),'모르는 스킬 효과 '+id+' '+k); }
for(const id in MD.MOB){ const m=MD.MOB[id]; ok(['fight','elite','trial','boss'].includes(m.k)&&m.hp>0&&m.atk>0&&m.n&&m.d,'적 꼴 '+id); for(const p of m.pat.concat(m.pat2||[])) ok(N.intent[p[0]]!=null&&p[1],'적 행동 '+id+' '+p[0]); ok(!m.pat.some((p,i)=>p[0]==='burst'&&m.pat[(i+m.pat.length-1)%m.pat.length][0]!=='wait'),'모으기 뒤에만 일격 '+id); }
for(const k of ['fight','elite','trial','boss']) ok(Object.values(MD.MOB).some(m=>m.k===k),'적 종류 '+k); for(let f=1;f<N.floors;f++) ok(Object.values(MD.MOB).some(m=>m.k==='fight'&&(!m.f||(f>=m.f[0]&&f<=m.f[1]))),f+'층에 나올 적');
for(const id in MD.TRIAL){ const t=MD.TRIAL[id]; ok(['turns','lost','nodef'].includes(t.c)&&MD.GEAR[t.gift]&&t.ab.every(a=>MD.AB[a])&&t.by&&t.d,'시련 꼴 '+id); } ok(MD.ABK.every(a=>Object.values(MD.TRIAL).some(t=>t.ab.includes(a))),'어빌리티마다 바라보는 성좌');
const fxOk=(e,w)=>{ for(const k in e||{}) ok(FXK.includes(k),'모르는 효과 '+w+' '+k); if(!e) return; if(e.ab) ok(MD.AB[e.ab[0]],'효과 어빌리티 '+w); if(e.gear) ok(MD.GEAR[e.gear],'효과 무구 '+w); if(e.sk) ok(MD.SK[e.sk],'효과 스킬 '+w); if(e.fight) ok(MD.MOB[e.fight]&&MD.MOB[e.fight].k!=='boss','효과 전투 '+w); if(e.hpp<0) ok(-e.hpp<=N.hurtCap,'한 번에 잃는 체력이 너무 크다 '+w); };
const flags=new Set(); for(const id in MD.EV) for(const o of MD.EV[id].o) for(const b of [o,o.ok,o.no]) if(b&&b.e&&b.e.flag) flags.add(b.e.flag);
for(const id in MD.EV){ const e=MD.EV[id]; ok(KINDS.includes(e.k)&&e.n&&e.t&&e.t.length<=260,'사건 꼴 · 글 길이 '+id+' '+(e.t||'').length); ok(e.o.length>=2&&e.o.length<=4,'선택지 2~4개 '+id); ok(!e.org||MD.ORIGIN[e.org],'사건 기원 '+id);
  ok(e.o.some(o=>!o.need||(Object.keys(o.need).length===1&&o.need.en===undefined&&false)||!o.need),'늘 고를 수 있는 선택지 '+id); if(e.need&&e.need.fl) ok(flags.has(e.need.fl),'세우는 곳이 없는 깃발 '+id);
  for(const [i,o] of e.o.entries()){ const w=id+'#'+i; ok(o.l,'선택지 글 '+w); for(const k in o.need||{}) ok(NEEDK.includes(k),'모르는 조건 '+w+' '+k);
    if(o.chk){ ok(MD.AB[o.chk[0]]&&[6,8,10,12].includes(o.chk[1]),'판정 '+w); ok(o.ok&&o.no&&o.ok.t&&o.no.t,'성공 · 실패 글 '+w); fxOk(o.ok.e,w); fxOk(o.no.e,w); } else { ok(o.t,'결과 글 '+w); fxOk(o.e,w); }
    for(const t of [e.t,o.t,o.ok&&o.ok.t,o.no&&o.no.t]) if(t) ok(!/\{(?!(o|w)(\|[^}]+)?\})/.test(t),'모르는 {변수} '+w); } }
/* 판정 확률: 2d6 */
{ const R=MD.newRun({},'grave',1); R.bonus=0; ok(MD.mod(6)===-1&&MD.mod(11)===0&&MD.mod(12)===1&&MD.mod(16)===2&&MD.mod(20)===3,'보정치 구간'); ok(MD.odds(R,'str',8).p===72&&MD.odds(R,'int',8).p===42,'보통 난이도 확률(+2 → 72% · 0 → 42%): '+MD.odds(R,'str',8).p+' '+MD.odds(R,'int',8).p);
  ok(MD.odds(R,'str',8,true).p>MD.odds(R,'str',8).p,'기력을 쓰면 확률이 오른다'); ok(MD.odds(R,'int',40).p===3&&MD.odds(R,'str',-9).p===97,'6·6은 늘 성공 · 1·1은 늘 실패'); ok(MD.josa('검','을/를')==='을'&&MD.josa("'몽둥이'",'을/를')==='를'&&MD.josa('삽','으로/로')==='으로'&&MD.josa('칼','으로/로')==='로','조사'); }
/* ── 자동 플레이 ── */
const smart=(R,pol)=>{ const p=R.phase;
  if(p==='grave') return MD.graveAct(R,MD.GEAR[R.gv[R.gi].g].g>MD.GEAR[R.wp.id].g?'take':'w');
  if(p==='door'){ let i=0; if(pol==='smart'){ const e=R.doors.findIndex(d=>d.k==='rest'); if(e>=0&&R.hp<MD.maxHp(R)*.6) i=e; const el=R.doors.findIndex(d=>d.k==='elite'); if(el>=0&&R.hp>MD.maxHp(R)*.7) i=el; } return MD.go(R,i); }
  if(p==='event'){ const O=MD.EV[R.ev].o; let bi=-1,bv=-1; O.forEach((o,i)=>{ if(MD.optNo(R,o)) return; const v=pol!=='smart'?(bi<0?1:0):o.chk?MD.odds(R,o.chk[0],o.chk[1]).p:(o.e&&o.e.fight?5:55); if(v>bv){ bv=v; bi=i; } }); ok(bi>=0,'고를 수 있는 선택지가 없다 '+R.ev); return MD.choose(R,bi,pol==='smart'&&R.en>=3&&bv<60); }
  if(p==='result'){ if(!R.res.done) return pol==='smart'&&R.en>=2?MD.reroll(R):MD.accept(R); return MD.cont(R); }
  if(p==='swap') return MD.swap(R,pol==='smart'?0:-1);
  if(p==='reward'){ let i=0; if(pol==='smart'){ const g=R.opts.findIndex(o=>o.t==='gear'&&MD.GEAR[o.id].s==='wp'&&MD.GEAR[o.id].atk>MD.GEAR[R.wp.id].atk+R.wp.up*N.upAtk); const a=R.opts.findIndex(o=>o.t==='gear'&&MD.GEAR[o.id].s!=='wp'); const s=R.opts.findIndex(o=>o.t==='sk'); const b=R.opts.findIndex(o=>o.t==='ab'); i=g>=0?g:R.sk.length<N.sk&&s>=0?s:a>=0&&R.acc.length<N.acc?a:b>=0?b:0; if(R.opts[i].t==='gear'&&MD.GEAR[R.opts[i].id].s==='wp'&&g<0) i=b>=0?b:-1; } return MD.take(R,i); }
  if(p==='rest') return MD.rest(R,pol==='smart'&&R.hp>MD.maxHp(R)*.8&&R.wp.up<N.upMax&&R.w>=N.upCost[R.wp.up]?'forge':'heal');
  if(p==='shop'){ if(pol==='smart') for(let i=0;i<R.shop.length;i++){ const it=R.shop[i]; if(it.sold||it.t==='en') continue; if(it.t==='gear'&&MD.GEAR[it.id].s==='wp'&&MD.GEAR[it.id].atk<=MD.GEAR[R.wp.id].atk+R.wp.up*N.upAtk) continue; if(it.t==='gear'&&MD.GEAR[it.id].s==='acc'&&R.acc.length>=N.acc) continue; if(it.t==='sk'&&R.sk.length>=N.sk) continue; if(MD.buy(R,i)) return true; } return MD.leave(R); }
  if(p==='trial') return MD.trialGo(R,pol==='smart');
  if(p==='fight'){ const F=R.F,it=MD.intent(R),big=!it.stun&&(it.k==='heavy'||it.k==='burst'),hpP=R.hp/MD.maxHp(R);
    if(pol!=='smart') return MD.act(R,'atk');
    const find=f=>R.sk.findIndex(s=>s.n>0&&f(MD.SK[s.id].e)); let i;
    if(big&&(i=find(e=>e.block))>=0) return MD.act(R,'sk',i);
    if(hpP<.4&&(i=find(e=>e.heal))>=0) return MD.act(R,'sk',i); if(hpP<.35&&R.pot>0) return MD.act(R,'pot');
    if(big&&!(R.tr&&R.tr.on&&F.k==='trial'&&MD.TRIAL[R.tr.id].c==='nodef')) return MD.act(R,'def');
    if(it.k==='guard'&&!it.stun){ if((i=find(e=>e.pierce))>=0) return MD.act(R,'sk',i); if(hpP<.7&&(i=find(e=>e.heal))>=0) return MD.act(R,'sk',i); }
    if((F.k!=='fight'||F.hp>MD.pdmg(R)*1.5)&&(i=find(e=>e.x&&!e.block))>=0&&it.k!=='guard') return MD.act(R,'sk',i);
    return MD.act(R,'atk'); }
  return false; };
const play=(origin,seed,pol,M)=>{ const R=MD.newRun(M||{},origin,seed); let n=0,turns=0; while(R.phase!=='end'&&n++<900){ const p0=R.phase; if(!smart(R,pol)){ ok(false,'막혔다: '+p0+' 씨앗 '+seed+' '+origin); break; } if(p0==='fight') turns++;
    if(n%7===0){ const c=JSON.parse(JSON.stringify(R)); ok(MD.okRun(c),'저장 왕복 '+R.phase+' 씨앗 '+seed); } ok(Number.isFinite(R.hp)&&Number.isFinite(R.w)&&R.hp<=MD.maxHp(R)&&R.en<=MD.maxEn(R)&&R.sk.length<=N.sk&&R.acc.length<=N.acc,'수치가 어긋났다 '+p0+' 씨앗 '+seed); }
  ok(R.phase==='end','판이 끝나지 않았다 씨앗 '+seed+' '+origin+' '+R.phase); ok(JSON.stringify(R).length<20000,'저장이 너무 크다 '+JSON.stringify(R).length); R._n=n; R._turns=turns; return R; };
{ const a=play('grave',777,'smart'),b=play('grave',777,'smart'); ok(JSON.stringify(a)===JSON.stringify(b),'같은 씨앗이면 같은 판'); ok(MD.epitaph(MD.mkGrave(a)).length>0&&!/\{/.test(MD.epitaph(MD.mkGrave(a))),'묘비 문구'); ok(MD.payout(a).coin>=0,'보상');
  /* 묘비의 유품이 다음 판에 이어진다 */
  const g=MD.mkGrave(a); if(!g.c){ const R2=MD.newRun({graves:[g]},'adv',5); ok(g.f<2||R2.gv.length===1,'묘비가 다음 판에 놓인다'); } }
const NRUN=STAT?400:120,seenEv=new Set(),T0=Date.now();
for(const o of Object.keys(MD.ORIGIN)){ for(const pol of ['smart','first']){ let win=0,fl=0,steps=0,tr=0,trOk=0,by={}; for(let s=1;s<=NRUN;s++){ const R=play(o,s*7919+o.length,pol); for(const id of R.used) seenEv.add(id); if(R.done) win++; else by[R.cause]=(by[R.cause]|0)+1; fl+=R.done?N.floors:R.floor; steps+=R._n; if(R.tr&&R.tr.on){ tr++; if(R.tr.ok) trOk++; } }
    const wr=100*win/NRUN; if(STAT) console.log(MD.ORIGIN[o].n.padEnd(12)+pol.padEnd(6)+' 완주 '+wr.toFixed(0).padStart(3)+'% · 평균 '+(fl/NRUN).toFixed(1)+'층 · 걸음 '+(steps/NRUN).toFixed(0)+' · 시련 '+trOk+'/'+tr+' · 사인 '+Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>MD.MOB[x[0]].n+' '+x[1]).join(', '));
    if(pol==='smart'){ ok(wr>=25&&wr<=70,MD.ORIGIN[o].n+' 잘 고르면 완주율 25~70%: '+wr.toFixed(0)+'%'); ok(fl/NRUN>=6,MD.ORIGIN[o].n+' 평균 6층 이상: '+(fl/NRUN).toFixed(1)); } else ok(wr<=25,MD.ORIGIN[o].n+' 생각 없이 고르면 완주율 25% 이하: '+wr.toFixed(0)+'%'); } }
for(const id in MD.EV) ok(seenEv.has(id),'한 번도 나오지 않은 사건 '+id);
console.log(bad?'전사의 무덤 점검 실패 '+bad+'건':'전사의 무덤 점검 통과 · 사건 '+Object.keys(MD.EV).length+' · 적 '+Object.keys(MD.MOB).length+' · 무구 '+Object.keys(MD.GEAR).length+' · 스킬 '+Object.keys(MD.SK).length+' · 자동 '+NRUN*Object.keys(MD.ORIGIN).length*2+'판 · '+((Date.now()-T0)/1000).toFixed(1)+'초'); process.exit(bad?1:0);
