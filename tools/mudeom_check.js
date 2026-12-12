/* 전사의 무덤 점검(node tools/mudeom_check.js): 자료 꼴 · 죽은 사건 없음 · 판정 확률 · 한 판을 자동 조작으로 끝까지 돌려 보기.
   --lint  자료 꼴만 본다(글을 고친 뒤 빠르게) · --stat  기원마다 · 가중마다의 밸런스 표를 보여 준다 */
const fs=require('fs'),path=require('path');
const MD=require('../game/mudeom.js'); require('../game/mudeom-data.js');
const EXTRA=['mudeom-ev2.js','mudeom-ev3.js','mudeom-ev4.js','mudeom-ev5.js','mudeom-ev6.js','mudeom-ev7.js'],MISS=[]; for(const f of EXTRA){ if(fs.existsSync(path.join(__dirname,'../game',f))) require('../game/'+f); else MISS.push(f); }
let bad=0; const ok=(c,m)=>{ if(!c){ bad++; console.log('✗ '+m); } };
const N=MD.N,STAT=process.argv.includes('--stat'),LINT=process.argv.includes('--lint');
/* ── 자료 ── */
const FXK=['hpp','max','en','w','ab','pot','up','gear','gup','rgear','slot','sk','rsk','skup','refill','trait','wound','cure','co','coLose','step','name','fight','flag','bonus','adv','reward','shop'];
const NEEDO=['w','ab','pot','en','tag','tr','co','noco','fl','nofl','org','pt','wound','names'],NEEDE=['fl','nofl','co','noco','tr','pt','org','wound','names','ab','abx'];
const PK=Object.keys(MD.passive({acc:[],boon:[],trs:[],wp:{id:Object.keys(MD.GEAR)[0],up:0},ab:{str:10,con:10,agi:10,int:10,wil:10,cha:10},pt:'',co:null})),PX=['coDmg','alone'];
const SKK=['x','hits','pierce','block','counter','guard','ward','stun','heal','en','dot','weak','vuln','emp','self','sure','leech','exec','w'],KINDS=['chk','deal','npc','trap','grave'],TAGS=['의지','기예','파멸','저주','번제'];
const TRC=['turns','lost','nodef','nosk','nobig','nopot','long','crit'],BANNED=/훼광|레온|아틀라인|그란티아|맥스|장현|별자리|주인공/;
const names=T=>Object.values(T).map(x=>x.n); for(const [nm,T] of [['기원',MD.ORIGIN],['사건',MD.EV],['적',MD.MOB],['무구',MD.GEAR],['스킬',MD.SK],['특성',MD.TRAIT],['동행',MD.CO],['결말',MD.END],['위업',MD.FEAT]]) ok(new Set(names(T)).size===names(T).length,nm+' 이름이 겹친다: '+names(T).filter((n,i,a)=>a.indexOf(n)!==i).join(', '));
for(const f of MISS) ok(false,'사건 파일이 없다: game/'+f);
ok(N.plan.length===N.zf&&N.floors===N.zones*N.zf&&MD.ZONE.length===N.zones+1,'구역 · 층 계획의 길이'); ok(Object.keys(MD.ORIGIN).length>=6,'기원 6개 이상');
const eOk=(e,w)=>{ for(const k in e||{}){ ok(PK.includes(k)||PX.includes(k),'모르는 효과 '+w+' '+k); } for(const a in (e&&e.chk)||{}) ok(MD.AB[a],'모르는 어빌리티 '+w); for(const k of ['adv','dis']) for(const a of (e&&e[k])||[]) ok(MD.AB[a],'모르는 어빌리티 '+w); };
for(const id in MD.ORIGIN){ const o=MD.ORIGIN[id]; ok(MD.ABK.every(k=>Number.isInteger(o.ab[k])&&o.ab[k]>=3&&o.ab[k]<=18),'기원 어빌리티 '+id); ok(MD.GEAR[o.wp]&&MD.GEAR[o.wp].s==='wp','기원 무구 '+id); ok(o.sk.length<=N.sk+(o.slot|0)&&o.sk.every(s=>MD.SK[s]),'기원 스킬 '+id); ok(MD.AB[o.main],'기원 주 어빌리티 '+id); ok(o.d&&o.n,'기원 글 '+id);
  ok(!o.tr||MD.TRAIT[o.tr],'기원 특성 '+id); ok(!o.lock||(['best','clears','outs'].includes(o.lock.k)&&o.lock.v>0&&o.lock.t),'기원 여는 조건 '+id); ok(MD.ABK.reduce((s,k)=>s+o.ab[k],0)>=68&&MD.ABK.reduce((s,k)=>s+o.ab[k],0)<=74,'기원 어빌리티 합(68~74) '+id+' '+MD.ABK.reduce((s,k)=>s+o.ab[k],0)); }
ok(Object.values(MD.ORIGIN).filter(o=>!o.lock).length>=3,'처음부터 고를 수 있는 기원 셋 이상');
for(const id in MD.GEAR){ const g=MD.GEAR[id]; ok(['wp','acc','boon'].includes(g.s)&&g.g>=0&&g.g<=3&&g.n&&g.d,'무구 꼴 '+id); if(g.s==='wp'){ ok(g.atk>0&&MD.AB[g.ab],'무기 수치 '+id); ok(Array.isArray(g.t)&&g.t.every(t=>TAGS.includes(t)),'무기 꼬리표 '+id); } eOk(g.e,'무구 '+id); }
for(const z of [1,2,3]) for(const s of ['wp','acc']) ok(Object.values(MD.GEAR).filter(g=>!g.x&&g.s===s&&g.g===z).length>=4,'등급 '+z+'의 '+s+'가 넷 이상'); for(const a of MD.ABK) ok(Object.values(MD.GEAR).some(g=>g.s==='wp'&&!g.x&&g.ab===a&&g.g>=2),'어빌리티 '+a+'의 높은 등급 무기');
for(const id in MD.SK){ const s=MD.SK[id]; ok(s.u>=1&&s.u<=5&&s.n&&s.d&&(!s.ab||MD.AB[s.ab])&&(!s.t||TAGS.includes(s.t)),'스킬 꼴 '+id); for(const k in s.e) ok(SKK.includes(k),'모르는 스킬 효과 '+id+' '+k); }
for(const id in MD.TRAIT){ const t=MD.TRAIT[id]; ok(['good','mix','wound'].includes(t.k)&&t.n&&t.d,'특성 꼴 '+id); eOk(t.e,'특성 '+id); } for(const a of MD.ABK) ok(MD.TRAIT[MD.WOUND[a]]&&MD.TRAIT[MD.WOUND[a]].k==='wound','어빌리티마다 상처 '+a);
for(const id in MD.PATRON){ const p=MD.PATRON[id]; ok(p.by&&p.n&&p.d&&p.cost&&p.ab.every(a=>MD.AB[a]),'성좌 꼴 '+id); eOk(p.e,'성좌 '+id); ok(p.tr&&TRC.includes(p.tr.c)&&p.tr.n&&p.tr.d,'성좌의 시련 '+id); ok(MD.GEAR[p.gift],'성좌의 선물 '+id); for(const k in p.start||{}) ok(FXK.includes(k),'성좌 시작 효과 '+id); }
ok(MD.ABK.every(a=>Object.values(MD.PATRON).some(p=>p.ab.includes(a))),'어빌리티마다 바라보는 성좌'); for(const k in MD.PSAY) ok(MD.PSAY[k].length&&MD.PSAY[k].every(t=>/\{p/.test(t)),'성좌의 말 '+k);
for(const id in MD.CO){ const c=MD.CO[id]; ok(c.n&&c.d&&c.pd&&c.bye&&c.as&&c.as.n&&c.as.d,'동행 꼴 '+id); for(const k in c.as.e) ok(['block','en','emp','heal','vuln','x','pierce'].includes(k),'동행 지원 효과 '+id+' '+k); for(const k in c.e) ok(PK.includes(k),'동행 효과 '+id+' '+k); }
for(const id in MD.MOB){ const m=MD.MOB[id]; ok(['fight','elite','trial','boss'].includes(m.k)&&m.hp>0&&m.atk>0&&m.n&&m.d&&[1,2,3].includes(m.z),'적 꼴 '+id);
  for(const P of [m.pat,m.pat2,m.pat3]){ if(!P) continue; ok(P.length>=2,'적 행동 수 '+id); for(const p of P) ok(N.intent[p[0]]!=null&&MD.IK[p[0]]&&p[1],'적 행동 '+id+' '+p[0]); ok(!P.some((p,i)=>(p[0]==='burst'||p[0]==='tread')&&P[(i+P.length-1)%P.length][0]!=='wait'),'모으기 뒤에만 일격 · 걸음 '+id); } ok(!m.pat3||m.pat2,'셋째 단계는 둘째 뒤에 '+id); }
for(const z of [1,2,3]){ const L=Object.values(MD.MOB).filter(m=>m.z===z); ok(L.filter(m=>m.k==='boss').length===1&&L.filter(m=>m.k==='trial').length===1&&L.filter(m=>m.k==='elite').length>=2&&L.filter(m=>m.k==='fight').length>=5,'구역 '+z+'의 적 구성');
  for(let fi=1;fi<=N.zf;fi++) ok(L.filter(m=>m.k==='fight'&&(!m.f||(fi>=m.f[0]&&fi<=m.f[1]))).length>=2,'구역 '+z+' '+fi+'층에 나올 적 둘 이상'); }
for(const id in MD.END){ const e=MD.END[id]; ok(e.n&&Array.isArray(e.t)&&e.t.length>=2&&(MD.ENDC[id]||/^o_[12]$/.test(id)),'결말 꼴 '+id); } for(const id in MD.ENDC) ok(MD.END[id],'결말 글이 없다 '+id);
for(const id in MD.FEAT){ const f=MD.FEAT[id]; ok(f.n&&f.d&&typeof f.c==='function','위업 꼴 '+id); } ok(MD.EPI.length>=6,'묘비 문구');
/* 사건 */
const fxOk=(e,w,z)=>{ if(!e) return; for(const k in e) ok(FXK.includes(k),'모르는 효과 '+w+' '+k); if(e.ab) ok(MD.AB[e.ab[0]]&&Math.abs(e.ab[1])<=3,'효과 어빌리티 '+w); if(e.gear) ok(MD.GEAR[e.gear],'효과 무구 '+w); if(e.sk) ok(MD.SK[e.sk],'효과 스킬 '+w);
  if(e.fight) ok(e.fight==='z'||e.fight==='elite'||(MD.MOB[e.fight]&&['fight','elite'].includes(MD.MOB[e.fight].k)&&MD.MOB[e.fight].z===z),"효과 전투(같은 구역의 적이나 'z' · 'elite') "+w+' '+e.fight);
  if(e.hpp!=null) ok(e.hpp>=-N.hurtCap&&e.hpp<=40,'체력 변화의 크기 '+w); if(e.max!=null) ok(e.max>=-40&&e.max<=60,'최대 체력 변화의 크기 '+w); if(e.en!=null) ok(e.en>=-2&&e.en<=3,'기력 변화의 크기 '+w); if(e.w!=null) ok(e.w>=-40&&e.w<=60,'가중치 변화의 크기 '+w);
  if(e.pot!=null) ok(e.pot>=-1&&e.pot<=2,'물약 변화 '+w); if(e.up!=null) ok(e.up>=1&&e.up<=2,'강화 '+w); if(e.rgear!=null) ok(e.rgear>=0&&e.rgear<=2,'무작위 무구 등급(0~2 · 구역이 깊으면 저절로 오른다) '+w);
  if(e.trait) ok(e.trait==='good'||(MD.TRAIT[e.trait]&&MD.TRAIT[e.trait].k!=='wound'),'효과 특성 '+w); if(e.wound) ok(e.wound==='rand'||MD.AB[e.wound]||(MD.TRAIT[e.wound]&&MD.TRAIT[e.wound].k==='wound'),'효과 상처 '+w);
  if(e.co) ok(e.co==='rand'||MD.CO[e.co],'효과 동행 '+w); if(e.flag) ok(/^[a-z0-9_]+$/.test(e.flag)&&!/^(z\d|nook\d|lost_|scar3)/.test(e.flag),'깃발 이름 '+w); if(e.reward!=null) ok(e.reward===0||e.reward===1,'효과 보상 '+w); };
const brs=o=>o.chk?[].concat(o.ok||[],o.no||[]):[o];
const flags=new Set(); for(const id in MD.EV) for(const o of MD.EV[id].o||[]) for(const b of brs(o)) if(b&&b.e&&b.e.flag) flags.add(b.e.flag);
const plain=t=>String(t).replace(/「[^」]*」/g,'').replace(/'[^']*'/g,'').replace(/"[^"]*"/g,'');
const txtOk=(t,w,max)=>{ ok(typeof t==='string'&&t.length>0&&t.length<=max,'글 길이(1~'+max+') '+w+' '+(t||'').length); if(typeof t!=='string') return; ok(!/\{(?!(o|w|co|p|z)(\|[^}]+)?\})/.test(t),'모르는 {변수} '+w); ok(!BANNED.test(t),'쓰지 않는 낱말 '+w); ok(!/(습니다|세요|어요|아요|해요)[.!?]/.test(plain(t)),'평서체가 아니다(성좌의 알림 · 따옴표 안은 괜찮다) '+w); ok(!/\(이\)가|\(을\)를|\(으\)로|\(은\)는/.test(t),'조사는 {w|을/를} 꼴로 '+w); };
const needOk=(n,K,w)=>{ for(const k in n||{}) ok(K.includes(k),'모르는 조건 '+w+' '+k); if(!n) return; if(n.ab) ok(MD.AB[n.ab[0]]&&n.ab[1]>=10&&n.ab[1]<=22,'조건 어빌리티 '+w); if(n.abx) ok(MD.AB[n.abx[0]]&&n.abx[1]>=8&&n.abx[1]<=14,'조건 어빌리티(낮을 때) '+w); if(n.tag) ok(TAGS.includes(n.tag),'조건 꼬리표 '+w); if(n.tr) ok(MD.TRAIT[n.tr],'조건 특성 '+w); if(n.co&&n.co!==1&&n.co!==true) ok(MD.CO[n.co],'조건 동행 '+w); if(n.org) ok(MD.ORIGIN[n.org],'조건 기원 '+w); if(n.pt) ok(MD.PATRON[n.pt],'조건 성좌 '+w); if(n.fl) ok(flags.has(n.fl),'세우는 곳이 없는 깃발 '+w+' '+n.fl); };
for(const id in MD.EV){ const e=MD.EV[id],z=e.z==null?1:e.z; ok(/^[a-z0-9_]+$/.test(id),'사건 id '+id); ok(KINDS.includes(e.k),'사건 종류 '+id); ok([0,1,2,3].includes(z),'사건 구역 '+id); txtOk(e.n,id+' 이름',16); txtOk(e.t,id+' 글',280);
  ok(Array.isArray(e.o)&&e.o.length>=2&&e.o.length<=5,'선택지 2~5개 '+id); ok(!e.org||MD.ORIGIN[e.org],'사건 기원 '+id); ok(!e.f||(e.f[0]>=1&&e.f[0]<=e.f[1]),'사건 층 범위 '+id); needOk(e.need,NEEDE,id);
  ok((e.o||[]).some(o=>!o.need),'늘 고를 수 있는 선택지 '+id); ok((e.o||[]).filter(o=>o.need&&(o.need.ab||o.need.tag||o.need.tr||o.need.org||o.need.pt)).length<=2,'조건으로 열리는 선택지는 둘까지 '+id);
  for(const [i,o] of (e.o||[]).entries()){ const w=id+'#'+i; txtOk(o.l,w+' 선택지',30); needOk(o.need,NEEDO,w); ok(!o.hide||o.need,'숨는 선택지에는 조건이 있어야 한다 '+w); ok(!o.tag||(TAGS.includes(o.tag)&&o.chk),'선택지 꼬리표(판정에만) '+w);
    if(o.chk){ ok(MD.AB[o.chk[0]]&&Number.isInteger(o.chk[1])&&o.chk[1]>=6&&o.chk[1]<=12,'판정 '+w); ok(o.ok&&o.no,'성공 · 실패 '+w); ok(!o.t&&!o.e,'판정 선택지의 결과는 ok · no에 적는다 '+w); for(const b of brs(o)){ txtOk(b.t,w+' 결과',220); fxOk(b.e,w,z||0); } }
    else { txtOk(o.t,w+' 결과',220); fxOk(o.e,w,z||0); ok(!o.ok&&!o.no,'판정 없는 선택지에 ok · no '+w); }
    if(z===0) for(const b of brs(o)) ok(!(b.e&&b.e.fight&&MD.MOB[b.e.fight]),"어디서나 나오는 사건의 전투는 'z' · 'elite'로 "+w); } }
/* 판정 확률: 2d6 · 유리 · 불리 */
{ const R=MD.newRun({},'grave',1); MD.patronPick(R,0); R.pt=''; R.trs=[]; R.bonus=0; R.en=3; ok(MD.mod(6)===-1&&MD.mod(11)===0&&MD.mod(12)===1&&MD.mod(16)===2&&MD.mod(20)===3&&MD.mod(24)===4,'보정치 구간'); ok(MD.odds(R,'str',8).p===72&&MD.odds(R,'int',8).p===42,'보통 난이도 확률(+2 → 72% · 0 → 42%): '+MD.odds(R,'str',8).p+' '+MD.odds(R,'int',8).p);
  ok(MD.odds(R,'str',8,true).p>MD.odds(R,'str',8).p,'기력을 쓰면 확률이 오른다'); ok(MD.odds(R,'int',40).p===3&&MD.odds(R,'str',-9).p===97,'6·6은 늘 성공 · 1·1은 늘 실패');
  R.trs=['reader']; const a=MD.odds(R,'int',8).p; R.trs=['w_eye']; const d=MD.odds(R,'int',8).p; ok(a>42&&d<42,'유리 · 불리가 확률을 바꾼다: '+a+' '+d); R.trs=['reader','w_eye']; ok(MD.odds(R,'int',8).p===42,'유리와 불리는 서로 지운다'); R.trs=[];
  ok(MD.odds(R,'str',8,false,{tag:'의지'}).p>72,'꼬리표가 맞는 무구로 유리해진다'); ok(MD.forceCost(R,1)>0&&MD.forceCost(R,2)>MD.forceCost(R,1)&&MD.forceCost(R,3)===0,'대가를 치르는 성공의 값');
  ok(MD.josa('검','을/를')==='을'&&MD.josa("'몽둥이'",'을/를')==='를'&&MD.josa('삽','으로/로')==='으로'&&MD.josa('칼','으로/로')==='로','조사'); }
if(LINT){ console.log(bad?'전사의 무덤 자료 점검 실패 '+bad+'건':'전사의 무덤 자료 점검 통과 · 사건 '+Object.keys(MD.EV).length+'(구역 1 · 2 · 3 · 어디서나: '+[1,2,3,0].map(z=>Object.values(MD.EV).filter(e=>(e.z==null?1:e.z)===z).length).join(' · ')+') · 적 '+Object.keys(MD.MOB).length+' · 무구 '+Object.keys(MD.GEAR).length+' · 스킬 '+Object.keys(MD.SK).length); process.exit(bad?1:0); }

/* ── 자동 플레이 ── */
const hpP=R=>R.hp/MD.maxHp(R);
const eVal=e=>{ let v=0; for(const k in e||{}){ const x=e[k]; v+=k==='hp'?x*.08:k==='dr'?x*1.2:k==='dmg'?x*1.2:k==='skd'?x*.5:k==='crit'?x*8:k==='en'?x*6:k==='disc'?x*.25:k==='wgain'?x*.2:k==='regen'?x*1.6:k==='first'?x*.25:k==='force'?x*.08:k==='potUp'?x*.3:k==='see'?4:k==='flee'?x:k==='chk'?Object.keys(x).length*3:k==='adv'?x.length*4:k==='dis'?-x.length*4:0; } return v; };
const wpVal=(R,id,up)=>{ const g=MD.GEAR[id]; return ((g.atk+(up|0)*N.upAtk)*2+8+MD.mod(R.ab[g.ab])*6)*(1+((g.e&&g.e.dmg)||0)/100)+eVal(Object.assign({},g.e,{dmg:0}))*.8; };
const skVal=id=>{ const e=MD.SK[id].e,u=MD.SK[id].u; return ((e.x||0)*(e.hits||1)*6+(e.block?7:0)+(e.heal||0)*.35+(e.guard?2:0)+(e.ward||0)*3+(e.stun?5:0)+(e.vuln||0)*2+(e.weak||0)*1.5+(e.emp||0)*.06+(e.dot?e.dot[0]*e.dot[1]*5:0)+(e.en||0)*2+(e.sure?3:0)+(e.leech?3:0)+(e.pierce?1:0))*(.6+u*.2); };
const optVal=(R,o)=>{ if(o.t==='gear'){ const g=MD.GEAR[o.id]; if(g.s==='wp') return (wpVal(R,o.id,0)-wpVal(R,R.wp.id,R.wp.up))*.7; const v=eVal(g.e); return R.acc.length<R.accMax?v:v-Math.min(...R.acc.map(a=>eVal(MD.GEAR[a].e))); }
  if(o.t==='sk') return R.sk.length<R.skMax?6+skVal(o.id)*.5:skVal(o.id)-Math.min(...R.sk.map(s=>skVal(s.id)))-2; if(o.t==='skup') return 9; if(o.t==='trait') return 6+eVal(MD.TRAIT[o.id].e);
  if(o.t==='ab'){ const main=o.k===MD.GEAR[R.wp.id].ab||o.k===MD.ORIGIN[R.o].main,up=MD.mod(Math.min(N.abMax,R.ab[o.k]+N.abUp))>MD.mod(R.ab[o.k]); return (main?7:o.k==='con'?6:3)+(up?5:0); } return 0; };
const fxVal=(R,e)=>{ if(!e) return 0; let v=0; const h=hpP(R);
  if(e.hpp) v+=e.hpp>0?Math.min(e.hpp,(1-h)*100)*.5:e.hpp*(h<.4?1.3:.6); if(e.max) v+=e.max*.25; if(e.en) v+=e.en*4; if(e.w) v+=e.w*.3; if(e.ab) v+=e.ab[1]*5; if(e.pot) v+=e.pot*11; if(e.up) v+=e.up*14; if(e.gear) v+=16; if(e.rgear!=null) v+=12+e.rgear*4;
  if(e.sk||e.rsk) v+=9; if(e.skup) v+=9; if(e.refill) v+=5; if(e.trait) v+=13; if(e.wound) v-=13; if(e.cure) v+=MD.wounds(R).length?12:2; if(e.co) v+=R.co?3:18; if(e.coLose) v-=12; if(e.step) v-=6; if(e.name) v+=9; if(e.fight) v+=h<.5?-22:-6; if(e.flag) v+=2; if(e.bonus) v+=3; if(e.adv) v+=3; if(e.reward!=null) v+=13; return v; };
const brVal=(R,b)=>Array.isArray(b)?b.reduce((s,x)=>s+fxVal(R,x.e),0)/b.length:fxVal(R,b&&b.e);
const evChoose=(R,pol)=>{ const L=MD.optList(R).filter(x=>!x.no); ok(L.length>0,'고를 수 있는 선택지가 없다 '+R.ev); if(!L.length) return false; if(pol!=='smart') return MD.choose(R,L[0].i,false);
  let best=null,bv=-1e9,bp=false; for(const x of L){ const o=x.o,cost=((o.need&&o.need.w)||0)*.3+((o.need&&o.need.pot)||0)*11+((o.need&&o.need.en)||0)*4;
    if(o.chk){ const a=brVal(R,o.ok),b=brVal(R,o.no); for(const push of [false,true]){ if(push&&R.en<2) continue; const p=MD.odds(R,o.chk[0],o.chk[1],push,o).p/100,v=p*a+(1-p)*b-cost-(push?4:0); if(v>bv){ bv=v; best=x; bp=push; } } }
    else { const v=fxVal(R,o.e)-cost; if(v>bv){ bv=v; best=x; bp=false; } } }
  return MD.choose(R,best.i,bp); };
const resStep=(R,pol)=>{ if(R.res.done) return MD.cont(R); if(pol!=='smart') return MD.accept(R); const o=MD.EV[R.ev].o[R.res.i],gain=brVal(R,o.ok)-brVal(R,o.no),c=MD.canForce(R);
  if(c&&gain>=8&&c<R.hp*.35&&(c/MD.maxHp(R))*100*.6<gain) return MD.force(R); if(MD.canReroll(R)&&gain>=6&&R.en>=2) return MD.reroll(R); if(c&&gain>=14&&c<R.hp*.5) return MD.force(R); return MD.accept(R); };
const doorStep=(R,pol)=>{ if(pol!=='smart') return MD.go(R,0); const h=hpP(R),z=MD.zOf(R.floor); let bi=0,bv=-1e9; R.doors.forEach((d,i)=>{ const I=MD.doorInfo(R,d); let v=0;
    if(I.k==='fight') v=h>=.55?10:h>=.4?2:-6; else if(I.k==='elite') v=h>=.75&&!I.amb?13:-8; else if(I.k==='ev') v=8; else if(I.k==='nook') v=h<.5?20:h<.7?7:1; else if(I.k==='tre') v=15; else if(I.k==='q') v=h>=.6?9:3; else if(I.k==='trial') v=h>=.6?13:h>=.45?4:-9;
    if(v>bv){ bv=v; bi=i; } }); return MD.go(R,bi); };
const fightStep=(R,pol)=>{ const F=R.F; if(pol!=='smart') return MD.act(R,'atk'); const it=MD.intent(R),h=hpP(R),T=R.tr&&R.tr.on&&F.k==='trial'&&MD.PATRON[R.pt]?MD.PATRON[R.pt].tr.c:'',noDef=T==='nodef',noSk=T==='nosk',noPot=T==='nopot';
  const find=f=>noSk?-1:R.sk.findIndex((s,i)=>!MD.skillNo(R,i)&&f(MD.SK[s.id].e)),inc=it.stun?0:it.d,big=inc>0&&['heavy','burst','tread','shatter'].includes(it.k),lethal=inc>=R.hp; let i;
  if(R.co&&F.cu>0){ const e=MD.CO[R.co.id].as.e; if(e.block){ if(big||lethal) return MD.act(R,'co'); } else if(e.heal){ if(h<.6) return MD.act(R,'co'); } else return MD.act(R,'co'); }
  if(MD.canTalk(R)&&MD.odds(R,'cha',MD.talkDc(R)).p>=50) return MD.act(R,'talk');
  if((big||lethal)&&(i=find(e=>e.block))>=0) return MD.act(R,'sk',i);
  if(it.k==='tread'&&R.co&&!noDef&&inc*.5<R.hp) return MD.act(R,'def');
  if(lethal){ if(it.k!=='shatter'&&!noDef&&inc*.5<R.hp) return MD.act(R,'def'); if(R.pot>0&&!noPot&&R.hp+MD.maxHp(R)*N.pot.heal/100>inc) return MD.act(R,'pot'); if((i=find(e=>e.heal||e.guard||e.ward))>=0) return MD.act(R,'sk',i); if(MD.canFlee(R)) return MD.act(R,'flee'); }
  if((F.mo|0)>=N.mo.max&&!lethal) return MD.act(R,'fin');
  if(h<.35&&R.pot>0&&!noPot) return MD.act(R,'pot'); if(h<.5&&(i=find(e=>e.heal))>=0) return MD.act(R,'sk',i);
  if(big&&it.k!=='shatter'&&!noDef) return MD.act(R,'def');
  if(it.k==='guard'&&!it.stun){ if((i=find(e=>e.pierce&&e.x))>=0) return MD.act(R,'sk',i); if((i=find(e=>!e.x&&!e.block&&!e.heal&&(e.en||e.emp||e.ward||e.vuln)))>=0) return MD.act(R,'sk',i); }
  else if((F.k!=='fight'||F.hp>MD.pdmg(R)*1.6)&&(i=find(e=>e.x&&!e.block))>=0) return MD.act(R,'sk',i);
  return MD.act(R,'atk',0,R.en>=3&&F.k!=='fight'&&(it.k!=='guard'||it.stun)); };
const step=(R,pol)=>{ const p=R.phase;
  if(p==='patron'){ let i=0; if(pol==='smart'){ const m=MD.ORIGIN[R.o].main; i=Math.max(0,R.pts.findIndex(id=>MD.PATRON[id].ab.includes(m))); } return MD.patronPick(R,i); }
  if(p==='grave'){ const g=R.gv[R.gi]; return MD.graveAct(R,pol==='smart'&&wpVal(R,g.g,Math.max(0,g.up-1))>wpVal(R,R.wp.id,R.wp.up)+2?'take':'w'); }
  if(p==='door') return doorStep(R,pol); if(p==='event') return evChoose(R,pol); if(p==='result') return resStep(R,pol); if(p==='fight') return fightStep(R,pol);
  if(p==='swap'){ const q=R.pend[0]; if(pol!=='smart') return MD.swap(R,-1); if(q.t==='wp') return MD.swap(R,wpVal(R,q.id,q.up)>wpVal(R,R.wp.id,R.wp.up)+2?0:-1);
    if(q.t==='sk'){ const V=R.sk.map(s=>skVal(s.id)+(s.up?3:0)),m=Math.min(...V); return MD.swap(R,skVal(q.id)>m+2?V.indexOf(m):-1); } const V=R.acc.map(a=>eVal(MD.GEAR[a].e)),m=Math.min(...V); return MD.swap(R,eVal(MD.GEAR[q.id].e)>m+1?V.indexOf(m):-1); }
  if(p==='reward'){ if(pol!=='smart') return MD.take(R,0); let bi=-1,bv=N.skip*.3; R.opts.forEach((o,i)=>{ const v=optVal(R,o); if(v>bv){ bv=v; bi=i; } }); if(bv<7&&!R.rr&&R.en>=3&&MD.rerollReward(R)) return true; return MD.take(R,bi); }
  if(p==='rest'){ const c=R.rest.camp,h=hpP(R),W=MD.wounds(R).length; if(pol!=='smart') return MD.rest(R,'heal'); if(h<(c?.62:.75)) return MD.rest(R,'heal'); if(W>=(c?1:2)) return MD.rest(R,'care');
    if(c&&R.sk.some(s=>!s.up)){ const V=R.sk.map((s,i)=>s.up?-1:skVal(s.id)); return MD.rest(R,'recall',V.indexOf(Math.max(...V))); } return MD.rest(R,R.sk.some(s=>s.n<MD.skU(s))?'tune':'heal'); }
  if(p==='shop'){ if(pol==='smart'){ const order=['cure','pot','forge','gear','sk','ab']; for(const t of order) for(let i=0;i<R.shop.length;i++){ const it=R.shop[i]; if(it.t!==t||MD.buyNo(R,it)) continue;
        if(t==='pot'&&R.pot>=2) continue; if(t==='gear'){ if(optVal(R,it)<8) continue; } if(t==='sk'&&optVal(R,it)<7) continue; if(t==='ab'&&R.w<MD.priceOf(R,it)+30) continue; if(t==='forge'&&R.w<MD.priceOf(R,it)+(R.pot<1?25:0)) continue; if(MD.buy(R,i)) return true; } } return MD.leave(R); }
  if(p==='trial') return MD.trialGo(R,pol==='smart');
  if(p==='gate'){ if(R.gate.st==='boon'){ let i=0; if(pol==='smart'){ const pr=hpP(R)<.5?['hp','ab','up','sk','acc','en']:['ab','up','sk','hp','acc','en']; for(const k of pr){ const j=R.gate.opts.indexOf(k); if(j>=0){ i=j; break; } } } return MD.gatePick(R,i); } return MD.gateGo(R,pol!=='careful'||hpP(R)>=.4); }
  return false; };
const play=(origin,seed,pol,M,wt)=>{ let R=MD.newRun(M||{},origin,seed,wt|0),n=0,turns=0; const zs=[0,0,0,0]; while(R.phase!=='end'&&n++<4000){ const p0=R.phase,f0=R.floor; if(!step(R,pol==='careful'?'smart':pol)&&true){ ok(false,'막혔다: '+p0+' 씨앗 '+seed+' '+origin); break; } if(p0==='fight') turns++;
    if(n%9===0&&R.phase!=='end'){ const c=JSON.parse(JSON.stringify(R)); ok(MD.okRun(c),'저장 왕복 '+R.phase+' 씨앗 '+seed); R=c; }
    ok(Number.isFinite(R.hp)&&Number.isFinite(R.w)&&R.hp<=MD.maxHp(R)&&R.en<=MD.maxEn(R)&&R.sk.length<=R.skMax&&R.acc.length<=R.accMax&&R.w>=0,'수치가 어긋났다 '+p0+' 씨앗 '+seed); }
  ok(R.phase==='end','판이 끝나지 않았다 씨앗 '+seed+' '+origin+' '+R.phase); ok(JSON.stringify(R).length<30000,'저장이 너무 크다 '+JSON.stringify(R).length); R._n=n; R._turns=turns; return R; };
{ const a=play('grave',777,'smart'),b=play('grave',777,'smart'); delete a._n; delete b._n; ok(JSON.stringify(a)===JSON.stringify(b),'같은 씨앗이면 같은 판'); ok(MD.epitaph(MD.mkGrave(a)).length>0&&!/\{/.test(MD.epitaph(MD.mkGrave(a))),'묘비 문구'); const pay=MD.payout(a); ok(pay.coin>=0&&pay.parts.reduce((s,p)=>s+p[1],0)===pay.coin,'보상의 줄 합 = 코인'); ok(MD.score(a)>=0,'점수');
  /* 묘비의 유품이 다음 판에 이어진다 */
  const g=MD.mkGrave(a); if(!g.c&&g.f>=2&&MD.fiOf(g.f)!==N.zf){ const R2=MD.newRun({graves:[g]},'adv',5); ok(R2.gv.length===1,'묘비가 다음 판에 놓인다'); }
  /* 앞 판에서 본 적은 예고 수치가 보인다 */
  const R3=MD.newRun({seen:['m:corpse']},'adv',9); ok(R3.kn.includes('corpse'),'도감의 적은 아는 적이 된다');
  for(const id in MD.END){ const R4=MD.newRun({},'adv',3); MD.patronPick(R4,0); R4.co={id:Object.keys(MD.CO)[0]}; R4.end=id; for(const t of MD.END[id].t) ok(!/\{/.test(MD.fmt(R4,t)),'결말 글의 변수 '+id); }
  ok(MD.originOk({},'adv')&&!MD.originOk({},'rout')&&MD.originOk({best:8},'rout'),'기원 여는 조건'); }
const NRUN=STAT?300:120,seenEv=new Set(),T0=Date.now(),ends={},O=Object.keys(MD.ORIGIN); let allN=0;
const batch=(o,pol,wt,n)=>{ const r={n,win:0,z2:0,z3:0,fl:0,steps:0,turns:0,tr:0,trOk:0,by:{},byF:{},coin:0,co:0}; for(let s=1;s<=n;s++){ const R=play(o,s*7919+o.length*131+wt*17,pol,{},wt); allN++; for(const id of R.used) seenEv.add(id); if(R.end) ends[R.end]=(ends[R.end]|0)+1;
    if(R.done) r.win++; else if(!R.out){ r.by[R.cause]=(r.by[R.cause]|0)+1; r.byF[R.floor]=(r.byF[R.floor]|0)+1; } if(R.floor>N.zf||R.done) r.z2++; if(R.floor>N.zf*2||R.done) r.z3++; r.fl+=R.done?N.floors:R.floor; r.steps+=R._n; r.turns+=R._turns; r.trOk+=R.trOk; r.coin+=MD.payout(R).coin; if(R.co) r.co++; } return r; };
const line=(nm,pol,r)=>nm.padEnd(10)+pol.padEnd(7)+' 완주 '+(100*r.win/r.n).toFixed(0).padStart(3)+'% · 2구역 '+(100*r.z2/r.n).toFixed(0).padStart(3)+'% · 3구역 '+(100*r.z3/r.n).toFixed(0).padStart(3)+'% · 평균 '+(r.fl/r.n).toFixed(1).padStart(4)+'층 · 손 '+(r.steps/r.n).toFixed(0)+' · 시련 '+(r.trOk/r.n).toFixed(1)+' · 코인 '+(r.coin/r.n).toFixed(0)+' · 사인 '+Object.entries(r.by).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>MD.MOB[x[0]].n+' '+x[1]).join(', ');
const tot={n:0,win:0,z2:0,z3:0,fl:0};
for(const o of O){ const r=batch(o,'smart',0,NRUN); if(STAT) console.log(line(MD.ORIGIN[o].n.replace('시작 : ',''),'smart',r)); for(const k in tot) tot[k]+=r[k];
  const wr=100*r.win/r.n; ok(wr>=6&&wr<=60,MD.ORIGIN[o].n+' 잘 고르면 완주율 6~60%: '+wr.toFixed(0)+'%'); ok(100*r.z2/r.n>=55,MD.ORIGIN[o].n+' 잘 고르면 둘째 구역에 55% 넘게 닿는다: '+(100*r.z2/r.n).toFixed(0)+'%'); ok(r.fl/r.n>=11,MD.ORIGIN[o].n+' 평균 11층 이상: '+(r.fl/r.n).toFixed(1));
  const d=batch(o,'first',0,Math.round(NRUN/3)); if(STAT) console.log(line('','first',d)); ok(100*d.win/d.n<=5,MD.ORIGIN[o].n+' 생각 없이 고르면 완주율 5% 이하: '+(100*d.win/d.n).toFixed(0)+'%'); }
{ const wr=100*tot.win/tot.n; if(STAT) console.log('모두        smart   완주 '+wr.toFixed(0)+'% · 2구역 '+(100*tot.z2/tot.n).toFixed(0)+'% · 3구역 '+(100*tot.z3/tot.n).toFixed(0)+'% · 평균 '+(tot.fl/tot.n).toFixed(1)+'층'); ok(wr>=15&&wr<=45,'모든 기원의 완주율 15~45%: '+wr.toFixed(0)+'%'); }
{ let prev=101; for(const wt of [1,3,5]){ const r={n:0,win:0,z2:0,z3:0,fl:0,steps:0,turns:0,trOk:0,by:{},coin:0}; for(const o of O.slice(0,4)){ const b=batch(o,'smart',wt,Math.round(NRUN/3)); for(const k of ['n','win','z2','z3','fl','steps','trOk','coin']) r[k]+=b[k]; }
    const wr=100*r.win/r.n; if(STAT) console.log(line('가중 '+wt,'smart',r)); ok(wr<=prev+6,'가중이 오르면 완주율이 내려간다: 가중 '+wt+' '+wr.toFixed(0)+'%'); prev=wr; } }
/* 앞 사건의 선택에 달린 줄기 사건(need.fl)은 자동 플레이가 못 만날 수 있어 빼고 본다(꼴은 위의 자료 점검이 본다) */
/* 사건이 많아 판 수가 모자라면 안 나온 것이 남는다: 조건 · 기원이 걸린 사건은 빼고, 남은 것은 판을 더 돌려 본다(셋째 구역 사건은 깊이 가야 나온다) */
{ const miss=()=>Object.keys(MD.EV).filter(id=>{ const e=MD.EV[id]; return !e.need&&!e.org&&!seenEv.has(id); }); for(let k=0;k<6&&miss().length;k++) for(const o of O.slice(0,4)) batch(o,'smart',0,NRUN);
  for(const id of miss()) ok(false,'한 번도 나오지 않은 사건 '+id); }
if(STAT) console.log('결말: '+Object.entries(ends).map(x=>MD.END[x[0]].n+' '+x[1]).join(' · '));
console.log(bad?'전사의 무덤 점검 실패 '+bad+'건':'전사의 무덤 점검 통과 · 사건 '+Object.keys(MD.EV).length+' · 적 '+Object.keys(MD.MOB).length+' · 무구 '+Object.keys(MD.GEAR).length+' · 스킬 '+Object.keys(MD.SK).length+' · 자동 '+allN+'판 · '+((Date.now()-T0)/1000).toFixed(1)+'초'); process.exit(bad?1:0);
