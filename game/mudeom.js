/* 전사의 무덤의 셈(MD · v.0.0.1): 텍스트 위주의 혼자 하는 한 판. 기원과 가중 선택 → 성좌의 눈길 → 세 구역 × 여덟 층(갈림길 · 사건 · 전투 · 휴식처 · 성좌의 시련 · 보스) → 구역마다 돌아갈지 더 내려갈지 → 결말.
   화면을 그리지 않는다(화면은 ui/screens/mudeom.js). 자료 표(구역 · 기원 · 사건 · 적 · 무구 · 스킬 · 특성 · 성좌 · 동행 · 결말 · 위업)는 game/mudeom-data.js · mudeom-ev*.js가 채운다 — 밸런스와 글은 그 파일들과 여기의 숫자 표 N만 고친다.
   난수는 판의 씨앗(R.rs)으로 돌아 대전 셈 난수를 건드리지 않는다. node로도 읽힌다(tools/mudeom_check.js).
   판정: 주사위 둘 + 보정치 ≥ 난이도. 6·6은 대성공, 1·1은 대실패. 유리하면 셋을 굴려 높은 둘, 불리하면 낮은 둘을 쓴다.
     기력 1로 굴리기 전에 +2 하거나 실패한 뒤 다시 굴린다. 1~2가 모자라 실패했으면 체력을 치르고 성공으로 바꿀 수 있다(대가를 치르는 성공).
   판의 단계(R.phase): patron 성좌 선택 · grave 내 묘비 · door 갈림길 · event 사건 · result 판정 결과 · fight 전투 · reward 보상 · swap 칸이 차서 바꾸기 · rest 휴식처 · shop 상인 · trial 시련 제안 · gate 구역의 끝 · end 끝 */
const MD=(()=>{ 'use strict';
  const N={zones:3,zf:8,floors:24,
    plan:['intro','war','fork','camp','fork','war','eve','boss'],   /* 구역 안 층마다 무엇이 있나(1~8) */
    hp:[200,15], en:[3,2,2],            /* 체력 = 200 + 내구 × 15 · 기력 = 3 + 정신 보정치 × 2(최소 2) */
    push:2, failUp:2, hurtCap:25,       /* 기력으로 +2 · 실패하면 다음 판정 +1(최대 +2) · 판정 실패 한 번에 잃는 체력은 최대의 25%까지 */
    force:[0,6,12], forceMax:2,         /* 대가를 치르는 성공: 1 모자라면 최대 체력의 6%, 2 모자라면 12% */
    fum:{hp:8,wound:35}, critW:15,      /* 대실패: 체력 -8% · 상처가 남을 확률(%) · 대성공: 가중치 +15 */
    sk:3, skMax:5, acc:2, accMax:4, woundMax:3,
    alloc:{cut:2,free:14,max:6,cap:18},   /* 시작 어빌리티 분배: 기원 수치에서 어빌리티마다 cut을 뺀 것이 바탕 · 나눠 줄 점수 free · 한 어빌리티에 max까지 · 시작 상한 cap */
    upMax:5, upCost:[25,35,50,70,95], upAtk:2,
    pot:{heal:35,max:3,start:1}, skip:15, abUp:2, abMax:24,
    rest:{heal:35,tune:2,care:15,nook:20},
    w:{fight:[18,26],elite:[32,42],trial:[36,46],boss:[55,70],start:20,zk:[1.15,1.19,1.11]},
    scale:.045, zk:[1.15,1.19,1.11],             /* 구역 안에서 층마다 적이 이만큼 세진다 · 구역마다의 배율(밸런스 손잡이) */
    flee:{fight:8,elite:10}, talkUp:{elite:2},
    heavy:1.6, crit:1.5, graze:.5, reso:20, mo:{max:3,x:2.2,ctr:50},   /* 기세: 공격이 맞으면 +1(치명타 +2) · 큰 공격을 받아내면 +1 · 다 차면 결정타(피해 ×x · 막기를 뚫는다) · 큰 공격을 그대로 맞으면 0 · ctr = 받아낸 뒤 다음 공격 +% */
       /* 혼신의 일격(기력 1) · 치명 · 빗맞음 · 공명(스킬과 무구의 꼬리표가 같으면 +%) */
    skUp:1.25, rage:.12, coSave:20, bossHeal:50,
    price:{pot:25,gear:[40,70,110,170],sk:50,ab:65,en:20,cure:20},
    grave:{keep:12,use:3,w:25},
    pay:{floor:25,die:.6,boss:150,clear:300,out:[0,60,200],trial:40,feat:100,wt:.2},
    wt:['적의 체력 +15%','적이 주는 피해 +10%','휴식처의 회복 -10%p · 물약 없이 시작한다','모든 판정의 난이도 +1','적의 체력 +10% · 피해 +5% · 엘리트가 더 자주 나온다'],
    intent:{hit:1,heavy:1.9,multi:.45,guard:.5,drain:.8,curse:.6,wait:0,burst:2.4,shatter:1.5,bind:.5,heal:0,rage:.7,steal:.5,tread:2.6},
    door:{elite:25,ev:30,nook:15,q:30}, q:{tre:30,ev:45,amb:25} };
  const AB={str:['근력','상당한 완력','공격으로 주는 피해 +8%'],con:['내구','강인한 육체','받는 피해 -8%'],agi:['민첩','날랜 몸놀림','공격 주사위 9 이상이면 치명타'],
    int:['지능','밝은 머리','스킬로 주는 피해 +10% · 경로 선택에서 방 안이 미리 보인다'],wil:['정신','굳은 심지','기력 최대 +1'],cha:['매력','사람을 끄는 말씨','상인의 값 -10%']};
  const ABK=Object.keys(AB), GRADE=['공설','고화','서사','전설','신화'];
  const KIND={chk:'판정',deal:'거래',npc:'만남',trap:'함정',grave:'전승',fight:'전투',elite:'엘리트 전투',trial:'성좌의 시련',boss:'보스',rest:'휴식처',nook:'간이 휴식처'};
  const IK={hit:'공격',heavy:'강한 공격',multi:'연타',guard:'막으며 공격',drain:'흡수',curse:'저주',wait:'힘을 모은다',burst:'모은 일격',shatter:'방어 부수기',bind:'스킬 봉인',heal:'회복',rage:'분노',steal:'훔치기',tread:'걸음'};
  const ZONE=[],ORIGIN={},EV={},MOB={},GEAR={},SK={},TRAIT={},WOUND={},PATRON={},PSAY={},CO={},END={},FEAT={},EPI=[];
  /* 난수(판마다의 씨앗) */
  const rnd=R=>{ let t=(R.rs=(R.rs+0x6D2B79F5)>>>0); t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
  const ri=(R,a,b)=>a+Math.floor(rnd(R)*(b-a+1)), pick=(R,L)=>L[Math.floor(rnd(R)*L.length)], d6=R=>1+Math.floor(rnd(R)*6);
  const wpick=(R,L,wf)=>{ let s=0; for(const x of L) s+=wf(x); let v=rnd(R)*s; for(const x of L){ v-=wf(x); if(v<0) return x; } return L[L.length-1]; };
  /* 조사: josa('검','을/를') → '을' */
  const josa=(w,p)=>{ const a=p.split('/'),s=String(w==null?'':w).replace(/[^가-힣0-9A-Za-z]+$/,''),c=s.charCodeAt(s.length-1); let j=0;
    if(c>=0xAC00&&c<=0xD7A3) j=(c-0xAC00)%28; else if(/[013678LMNRlmnr]$/.test(s)) j=(/[1378Ll]$/.test(s)?8:1);
    if(a[0]==='으로') return j&&j!==8?a[0]:a[1]; return j?a[0]:a[1]; };
  const zOf=f=>Math.min(N.zones,Math.max(1,Math.ceil(f/N.zf))), fiOf=f=>((Math.max(1,f)-1)%N.zf)+1;
  /* 어빌리티 */
  const mod=v=>v<=6?-1:v<=11?0:v<=15?1:v<=19?2:v<=23?3:4;
  const abText=(R,k)=>{ const m=mod(R.ab[k]); return AB[k][0]+' '+R.ab[k]+'('+(m>=0?'+':'')+m+')'; };
  /* 가진 것에서 오는 효과를 모은다: 장신구 · 가호 · 무구 · 특성과 상처 · 성좌 · 동행 · 보정치 +2 이상의 어빌리티 */
  const passive=R=>{ const P={hp:0,dr:0,dmg:0,skd:0,crit:0,en:0,disc:0,wgain:0,regen:0,first:0,force:0,potUp:0,see:0,flee:0,forge:0,noskip:0,coUse:0,scout:0,chk:{},adv:[],dis:[]};
    const add=e=>{ if(!e) return; for(const k in e){ if(k==='chk'){ for(const a in e.chk) P.chk[a]=(P.chk[a]||0)+e.chk[a]; } else if(k==='adv'||k==='dis'){ for(const a of e[k]) P[k].push(a); } else if(k in P) P[k]+=e[k]; } };
    for(const id of R.acc) add(GEAR[id]&&GEAR[id].e); for(const id of R.boon) add(GEAR[id]&&GEAR[id].e); add(GEAR[R.wp.id]&&GEAR[R.wp.id].e);
    for(const id of R.trs) add(TRAIT[id]&&TRAIT[id].e);
    const pt=PATRON[R.pt]; if(pt){ add(pt.e); if(pt.e.coDmg&&R.co) P.dmg+=pt.e.coDmg; if(pt.e.alone&&!R.co) P.en-=1; }
    if(R.co&&CO[R.co.id]) add(CO[R.co.id].e);
    if(mod(R.ab.str)>=2) P.dmg+=8; if(mod(R.ab.con)>=2) P.dr+=8; if(mod(R.ab.agi)>=2) P.crit+=1; if(mod(R.ab.int)>=2){ P.skd+=10; P.scout+=1; } if(mod(R.ab.wil)>=2) P.en+=1; if(mod(R.ab.cha)>=2) P.disc+=10;
    P.disc+=Math.max(0,mod(R.ab.cha))*5; P.force=Math.min(75,P.force); return P; };
  const maxHp=R=>Math.max(60,N.hp[0]+R.ab.con*N.hp[1]+(R.maxUp|0)+passive(R).hp);
  const maxEn=R=>Math.max(1,Math.max(N.en[2],N.en[0]+mod(R.ab.wil)*N.en[1])+passive(R).en);
  const clamp=R=>{ R.hp=Math.max(0,Math.min(maxHp(R),Math.round(R.hp))); R.en=Math.max(0,Math.min(maxEn(R),R.en|0)); R.w=Math.max(0,Math.round(R.w)); };
  const say=(R,k,t)=>{ R.log.push([k,String(t)]); if(R.log.length>60) R.log.splice(0,R.log.length-60); };
  const see=(R,id)=>{ if(!R.seen.includes(id)) R.seen.push(id); };
  const wounds=R=>R.trs.filter(id=>TRAIT[id]&&TRAIT[id].k==='wound');
  const coName=R=>R.co&&CO[R.co.id]?CO[R.co.id].n:'';
  const fmt=(R,s)=>String(s).replace(/\{(o|w|co|p|z)(?:\|([^}]+))?\}/g,(m,k,j)=>{ const v=k==='o'?ORIGIN[R.o].n:k==='w'?"'"+GEAR[R.wp.id].n+"'":k==='co'?(coName(R)||'누군가'):k==='p'?(PATRON[R.pt]?PATRON[R.pt].by:'성좌 하나'):ZONE[zOf(R.floor)].n; return v+(j?josa(v,j):''); });
  /* 성좌가 흘리는 말(절반쯤만 나온다) */
  const psay=(R,k,L,sure)=>{ const S=PSAY[k]; if(!S||!S.length||!PATRON[R.pt]) return; if(!sure&&rnd(R)>=.5) return; const t="' "+fmt(R,pick(R,S))+" '"; if(L) L.push(['s',t]); else say(R,'sys',t); };
  /* 가중(난이도)이 바꾸는 것 */
  const wtK=R=>{ const w=R.wt|0; return {hp:1+(w>=1?.15:0)+(w>=5?.1:0),atk:1+(w>=2?.1:0)+(w>=5?.05:0),rest:w>=3?10:0,dc:w>=4?1:0,elite:w>=5?15:0}; };
  /* 판정: 확률과 굴리기. 화면의 %와 셈이 같은 함수를 쓴다. o = 선택지(tag가 있으면 그 꼬리표의 무구로 유리해진다) */
  const advOf=(R,ab,o)=>{ const P=passive(R); let a=0; if(P.adv.includes(ab)) a++; if(o&&o.tag&&(GEAR[R.wp.id].t||[]).includes(o.tag)) a++; if(R.nadv) a++; return Math.max(-1,Math.min(1,a-(P.dis.includes(ab)?1:0))); };
  const chkMod=(R,ab,push)=>mod(R.ab[ab])+(passive(R).chk[ab]||0)+(R.bonus|0)+(push?N.push:0)-(R.en<=0?1:0);
  const odds=(R,ab,dc,push,o)=>{ const m=chkMod(R,ab,push),adv=advOf(R,ab,o),D=dc+wtK(R).dc; let ok=0,tot=0;
    if(!adv){ for(let a=1;a<=6;a++) for(let b=1;b<=6;b++){ tot++; if(a+b===12||(a+b!==2&&a+b+m>=D)) ok++; } }
    else for(let a=1;a<=6;a++) for(let b=1;b<=6;b++) for(let c=1;c<=6;c++){ tot++; const s=[a,b,c].sort((x,y)=>x-y),t=adv>0?s[1]+s[2]:s[0]+s[1]; if(t===12||(t!==2&&t+m>=D)) ok++; }
    return {p:Math.round(100*ok/tot),m,need:D-m,adv,dc:D}; };
  const rollChk=(R,ab,dc,push,o)=>{ const adv=advOf(R,ab,o),m=chkMod(R,ab,push),D=dc+wtK(R).dc; let a=d6(R),b=d6(R),x=0;
    if(adv){ const s=[a,b,d6(R)].sort((p,q)=>p-q); if(adv>0){ a=s[1]; b=s[2]; x=s[0]; } else { a=s[0]; b=s[1]; x=s[2]; } }
    const crit=a+b===12,fum=a+b===2,ok=crit||(!fum&&a+b+m>=D); return {d:[a,b],x,adv,m,tot:a+b+m,dc:D,ab,ok,crit,fum,short:ok||fum?0:D-(a+b+m)}; };
  /* 가진 것 주고받기 */
  const owned=(R,id)=>R.wp.id===id||R.acc.includes(id)||R.boon.includes(id);
  const gearPool=(R,gmax,slot,gmin)=>Object.keys(GEAR).filter(id=>{ const g=GEAR[id]; return !g.x&&g.s!=='boon'&&g.g<=gmax&&g.g>=(gmin|0)&&!owned(R,id)&&(!slot||g.s===slot); });
  const skPool=R=>Object.keys(SK).filter(id=>!SK[id].x&&!R.sk.some(s=>s.id===id));
  const skU=s=>SK[s.id].u+(s.up?1:0);
  /* 받는다. 칸이 차면(또는 고르지 않고 받은 무기면) 바꿀 것으로 미뤄 둔다(R.pend). direct = 스스로 골라 받은 것. 돌려주는 글 = 화면에 띄울 한 줄 */
  const give=(R,t,id,up,direct)=>{
    if(t==='gear'){ const g=GEAR[id]; if(!g||owned(R,id)) return ''; see(R,id); up=Math.max(0,Math.min(N.upMax,up|0));
      if(g.s==='wp'){ if(direct){ R.wp={id,up}; clamp(R); return "무구 '"+g.n+"'"+(up?' +'+up:''); } R.pend.push({t:'wp',id,up}); return "무구 '"+g.n+"'"+(up?' +'+up:'')+' 발견'; }
      if(g.s==='boon'){ R.boon.push(id); clamp(R); return "가호 '"+g.n+"'"; }
      if(R.acc.length<R.accMax){ R.acc.push(id); clamp(R); return "장신구 '"+g.n+"'"; } R.pend.push({t:'acc',id}); return "장신구 '"+g.n+"'(슬롯이 가득 찼다)"; }
    if(t==='sk'){ const s=SK[id]; if(!s||R.sk.some(x=>x.id===id)) return ''; see(R,'s:'+id); if(R.sk.length<R.skMax){ R.sk.push({id,n:s.u,up:0}); return "스킬 '"+s.n+"'"; } R.pend.push({t:'sk',id}); return "스킬 '"+s.n+"'(슬롯이 가득 찼다)"; }
    return ''; };
  const heal=(R,pct)=>{ const h0=R.hp; R.hp+=maxHp(R)*pct/100; clamp(R); return R.hp-h0; };
  const hurt=(R,pct)=>{ const lose=Math.min(R.hp-1,Math.round(maxHp(R)*Math.min(N.hurtCap,pct)/100)); if(lose>0) R.hp-=lose; return Math.max(0,lose); };
  const addTrait=(R,id,L)=>{ if(id==='good'){ const P=Object.keys(TRAIT).filter(t=>TRAIT[t].k==='good'&&!R.trs.includes(t)); if(!P.length) return; id=pick(R,P); } const T=TRAIT[id]; if(!T||R.trs.includes(id)) return; R.trs.push(id); see(R,'t:'+id); if(L) L.push("특성 '"+T.n+"'"); clamp(R); };
  const addWound=(R,key,L)=>{ const W=wounds(R); let id=TRAIT[key]?key:WOUND[key]; if(!id||R.trs.includes(id)){ const P=Object.values(WOUND).filter(t=>!R.trs.includes(t)); id=P.length?pick(R,P):''; }
    if(!id||W.length>=N.woundMax){ const l=hurt(R,8); if(l&&L) L.push('체력 -'+l); return; } R.trs.push(id); see(R,'t:'+id); if(L) L.push("부상 '"+TRAIT[id].n+"'"); clamp(R); };
  const cure=(R,L)=>{ const W=wounds(R); if(!W.length) return false; const id=W[0]; R.trs.splice(R.trs.indexOf(id),1); if(L) L.push("부상 '"+TRAIT[id].n+"' 회복"); clamp(R); return true; };
  const upSkill=(R,i,L)=>{ const s=R.sk[i]; if(!s||s.up) return false; s.up=1; s.n=Math.min(skU(s),s.n+1); if(L) L.push("스킬 '"+SK[s.id].n+"' 강화"); return true; };
  const mobFor=(R,kind,not)=>{ const z=zOf(R.floor),fi=fiOf(R.floor),A=Object.keys(MOB).filter(id=>MOB[id].k===kind&&(MOB[id].z||1)===z&&id!==not),L=A.filter(id=>!MOB[id].f||(fi>=MOB[id].f[0]&&fi<=MOB[id].f[1]));
    return L.length?pick(R,L):A.length?pick(R,A):Object.keys(MOB).find(id=>MOB[id].k===kind); };
  /* 사건의 효과를 적용하고 화면에 띄울 줄들을 돌려준다. 사건만으로는 죽지 않는다(체력은 1 밑으로 내려가지 않는다) */
  const applyFx=(R,e)=>{ const L=[]; if(!e) return L;
    if(e.hpp){ if(e.hpp<0){ const l=hurt(R,-e.hpp); if(l) L.push('체력 -'+l); } else { const g=heal(R,e.hpp); if(g>0) L.push('체력 +'+g); } }
    if(e.max){ R.maxUp=Math.max(-400,Math.min(2000,(R.maxUp|0)+e.max)); R.hp+=Math.max(0,e.max); L.push('최대 체력 '+(e.max>0?'+':'')+e.max); }
    if(e.en){ const n0=R.en; R.en+=e.en; clamp(R); if(R.en!==n0) L.push('기력 '+(R.en>n0?'+':'')+(R.en-n0)); }
    if(e.w){ const g=e.w>0?Math.round(e.w*(1+passive(R).wgain/100)):Math.max(-R.w,e.w); R.w+=g; if(g) L.push('가중치 '+(g>0?'+':'')+g); }
    if(e.ab){ const k=e.ab[0],v0=R.ab[k]; R.ab[k]=Math.max(3,Math.min(N.abMax,v0+e.ab[1])); if(R.ab[k]!==v0) L.push(AB[k][0]+' '+(R.ab[k]>v0?'+':'')+(R.ab[k]-v0)); }
    if(e.pot){ const p0=R.pot; R.pot=Math.max(0,Math.min(N.pot.max,R.pot+e.pot)); if(R.pot!==p0) L.push('물약 '+(R.pot>p0?'+':'')+(R.pot-p0)); }
    if(e.up){ const u0=R.wp.up; R.wp.up=Math.max(0,Math.min(N.upMax,u0+e.up)); if(R.wp.up!==u0) L.push("'"+GEAR[R.wp.id].n+"' 강화 +"+R.wp.up); }
    if(e.gear){ const t=give(R,'gear',e.gear,e.gup|0); if(t) L.push(t); }
    if(e.rgear!=null){ const g=Math.min(3,e.rgear+Math.max(0,zOf(R.floor)-1)),P=gearPool(R,g,e.slot,Math.max(0,g-1)); if(P.length){ const t=give(R,'gear',pick(R,P)); if(t) L.push(t); } else { R.w+=N.skip; L.push('가중치 +'+N.skip); } }
    if(e.sk){ const t=give(R,'sk',e.sk); if(t) L.push(t); }
    if(e.rsk){ const P=skPool(R); if(P.length){ const t=give(R,'sk',pick(R,P)); if(t) L.push(t); } }
    if(e.skup){ const P=R.sk.map((s,i)=>i).filter(i=>!R.sk[i].up); if(P.length) upSkill(R,pick(R,P),L); else { R.w+=N.skip; L.push('가중치 +'+N.skip); } }
    if(e.refill){ for(const s of R.sk) s.n=skU(s); L.push('스킬 횟수 회복'); }
    if(e.trait) addTrait(R,e.trait,L);
    if(e.wound) addWound(R,e.wound,L);
    if(e.cure){ if(!cure(R,L)){ const g=heal(R,8); if(g>0) L.push('체력 +'+g); } }
    if(e.co){ if(R.co){ R.w+=10; L.push('가중치 +10'); } else { let id=e.co; if(!CO[id]){ const P=Object.keys(CO).filter(c=>!R.fl['lost_'+c]); id=P.length?pick(R,P):''; } if(id){ R.co={id}; see(R,'c:'+id); L.push(CO[id].n+josa(CO[id].n,'이/가')+' 동료가 된다'); clamp(R); } } }
    if(e.coLose&&R.co){ const n=CO[R.co.id].n; R.fl['lost_'+R.co.id]=1; R.co=null; L.push(n+josa(n,'이/가')+' 떠난다'); clamp(R); }
    if(e.step&&R.co){ const n=CO[R.co.id].n; R.fl['lost_'+R.co.id]=1; R.co=null; R.steps++; L.push(n+josa(n,'이/가')+' 당신의 걸음이 된다'); clamp(R); }
    if(e.name){ R.names=Math.min(9,(R.names|0)+1); L.push('이름 조각 '+R.names); }
    if(e.flag) R.fl[e.flag]=1;
    if(e.bonus){ R.bonus=Math.max(0,Math.min(N.failUp,(R.bonus|0)+e.bonus)); }
    if(e.adv){ R.nadv=1; L.push('다음 판정을 유리하게 굴린다'); }
    clamp(R); return L; };

  /* ── 한 판 ── */
  /* 시작 어빌리티 분배: 바탕 · 추천 분배(고르게 +cut, 남는 것은 주 어빌리티) · 맞는 분배인지 */
  const allocBase=o=>{ const B={}; for(const k of ABK) B[k]=ORIGIN[o].ab[k]-N.alloc.cut; return B; };
  const allocDef=o=>{ const A={},O=ORIGIN[o]; for(const k of ABK) A[k]=N.alloc.cut; A[O.main]+=Math.max(0,Math.min(N.alloc.max-N.alloc.cut,N.alloc.free-N.alloc.cut*ABK.length,N.alloc.cap-O.ab[O.main])); return A; };
  const allocOk=(o,A)=>{ if(!ORIGIN[o]||!A||typeof A!=='object') return false; const B=allocBase(o); let t=0; for(const k of ABK){ const v=A[k]; if(!Number.isInteger(v)||v<0||v>N.alloc.max||B[k]+v>N.alloc.cap) return false; t+=v; } return t<=N.alloc.free; };
  const allocLeft=(o,A)=>N.alloc.free-ABK.reduce((t,k)=>t+(A[k]|0),0);
  const critAt=R=>Math.max(7,10-passive(R).crit);
  const critP=R=>{ const th=critAt(R); let n=0; for(let a=1;a<=6;a++) for(let b=1;b<=6;b++) if(a+b>=th) n++; return Math.round(100*n/36); };
  const newRun=(M,origin,seed,weight,alloc)=>{ M=M||{}; const o=ORIGIN[origin]?origin:Object.keys(ORIGIN)[0],O=ORIGIN[o],wt=Math.max(0,Math.min(N.wt.length,weight|0));
    const AL=allocOk(o,alloc)?alloc:allocDef(o),B0=allocBase(o),ab0={}; for(const k of ABK) ab0[k]=B0[k]+AL[k];
    const R={v:2,seed:seed>>>0,rs:seed>>>0,o,wt,ab:ab0,hp:1,en:0,w:N.w.start,maxUp:0,wp:{id:O.wp,up:0},acc:[],boon:[],sk:O.sk.map(id=>({id,n:SK[id].u,up:0})),pot:wt>=3?0:N.pot.start,
      skMax:N.sk+(O.slot|0),accMax:N.acc,trs:O.tr?[O.tr]:[],pt:'',pts:[],co:null,fell:0,steps:0,names:0,
      floor:0,phase:'patron',fl:{},used:[],bonus:0,nadv:0,use:{},log:[],seen:[O.wp],kn:[],kills:0,elites:0,talks:0,chk:0,chkOk:0,crits:0,fums:0,forced:0,trOk:0,bossK:0,
      pend:[],after:null,doors:null,ev:null,res:null,F:null,opts:null,rr:0,shop:null,tr:null,gate:null,rest:null,gv:[],gi:-1,gtook:[],done:false,out:0,end:'',cause:''};
    for(const s of R.sk) see(R,'s:'+s.id); for(const t of R.trs) see(R,'t:'+t);
    const old=Array.isArray(M.recent)?M.recent:[]; R.old=old.filter(id=>EV[id]).slice(0,80);   /* 최근 두 판에 본 사건(덜 나온다) */
    if(Array.isArray(M.seen)) for(const s of M.seen){ if(typeof s==='string'&&s.slice(0,2)==='m:'&&MOB[s.slice(2)]&&R.kn.length<80) R.kn.push(s.slice(2)); }   /* 앞 판에서 만난 적은 예고 수치가 보인다 */
    if(Array.isArray(M.graves)) for(const g of M.graves){ if(R.gv.length>=N.grave.use) break; if(g&&!g.u&&!g.c&&g.f>=2&&g.f<=N.floors&&fiOf(g.f)!==N.zf&&GEAR[g.g]&&GEAR[g.g].s==='wp'&&ORIGIN[g.o]&&!R.gv.some(x=>x.f===g.f)) R.gv.push({f:g.f,o:g.o,g:g.g,up:g.up|0,by:g.by||'',s:g.s>>>0}); }
    /* 성좌 셋이 바라본다: 기원의 주 어빌리티를 눈여겨보는 성좌가 더 자주 온다 */
    const PL=Object.keys(PATRON); while(R.pts.length<3&&PL.length){ const id=wpick(R,PL,x=>PATRON[x].ab.includes(O.main)?3:1); R.pts.push(id); PL.splice(PL.indexOf(id),1); }
    R.hp=maxHp(R); R.en=maxEn(R); say(R,'sys',"' 이방인이 전사의 무덤에 들어섭니다. '");
    if(!R.pts.length){ next(R); } return R; };
  const patronPick=(R,i)=>{ if(R.phase!=='patron'||!PATRON[R.pts[i]]) return false; const id=R.pts[i],T=PATRON[id]; R.pt=id; see(R,'p:'+id);
    say(R,'sys',"' "+T.by+josa(T.by,'이/가')+" 이방인을 바라봅니다. '"); const L=applyFx(R,T.start); R.hp=maxHp(R); R.en=maxEn(R); say(R,'fx',"눈길 '"+T.n+"' · "+T.d+(L.length?' · '+L.join(' · '):'')); next(R); return true; };
  const needOk=(R,n)=>{ if(!n) return true; if(n.fl&&!R.fl[n.fl]) return false; if(n.nofl&&R.fl[n.nofl]) return false; if(n.co&&!(R.co&&(n.co===1||n.co===true||R.co.id===n.co))) return false; if(n.noco&&R.co) return false; if(n.ab&&R.ab[n.ab[0]]<n.ab[1]) return false; if(n.abx&&R.ab[n.abx[0]]>n.abx[1]) return false;
    if(n.tr&&!R.trs.includes(n.tr)) return false; if(n.pt&&R.pt!==n.pt) return false; if(n.org&&R.o!==n.org) return false; if(n.wound&&!wounds(R).length) return false; if(n.names&&(R.names|0)<n.names) return false; return true; };
  const evOk=(R,id,z)=>{ const e=EV[id]; if(!e||R.used.includes(id)) return false; const ez=e.z==null?1:e.z; if(ez&&ez!==z) return false; if(e.org&&e.org!==R.o) return false; const fi=fiOf(R.floor); if(e.f&&(fi<e.f[0]||fi>e.f[1])) return false; return needOk(R,e.need); };
  const evPick=(R,n,not)=>{ const z=zOf(R.floor),L=Object.keys(EV).filter(id=>evOk(R,id,z)&&!(not||[]).includes(id)),out=[];
    while(out.length<n&&L.length){ const id=wpick(R,L,x=>(EV[x].w||10)*(EV[x].org?5:1)*(EV[x].need?(EV[x].need.fl?8:2):1)*(R.old.includes(x)?.5:1)); out.push(id); L.splice(L.indexOf(id),1); } return out; };
  /* 알 수 없는 문 너머 */
  const mkQ=(R,not)=>{ const k=wpick(R,Object.keys(N.q),x=>N.q[x]); if(k==='ev'){ const L=evPick(R,1,not); if(L.length) return {k:'ev',id:L[0]}; return {k:'tre'}; } if(k==='amb') return {k:'amb',id:mobFor(R,zOf(R.floor)===1&&fiOf(R.floor)<3?'fight':'elite')}; return {k:'tre'}; };
  /* 그 층에 들어선다 */
  const enter=R=>{ const z=zOf(R.floor),fi=fiOf(R.floor),plan=N.plan[fi-1]; R.doors=null; R.ev=null; R.res=null; R.opts=null; R.shop=null; R.after=null; R.rest=null; R.gate=null;
    if(!R.fl['z'+z]){ R.fl['z'+z]=1; say(R,'ev',ZONE[z].n+' · '+ZONE[z].s); say(R,'t',ZONE[z].d); }
    const gi=R.gv.findIndex(g=>g.f===R.floor&&!g.seen); if(gi>=0){ R.gi=gi; R.phase='grave'; say(R,'ev',R.floor+'층 · 누군가의 묘비'); return; }
    if(plan==='intro'){ R.doors=evPick(R,2).map(id=>({k:'ev',id})); if(!R.doors.length) R.doors=[{k:'nook'}]; R.phase='door'; }
    else if(plan==='war'){ const a=mobFor(R,'fight'),b=mobFor(R,'fight',a); R.doors=[{k:'fight',id:a}]; if(b&&b!==a) R.doors.push({k:'fight',id:b});
      if(z===1&&fi<3) R.doors.push({k:'q',r:mkQ(R)}); else R.doors.push(rnd(R)<.55+wtK(R).elite/100?{k:'elite',id:mobFor(R,'elite')}:{k:'q',r:mkQ(R)}); R.phase='door'; }
    else if(plan==='fork'){ R.doors=[{k:'fight',id:mobFor(R,'fight')}]; const E=evPick(R,2); if(E[0]) R.doors.push({k:'ev',id:E[0]});
      const W=Object.assign({},N.door); W.elite+=wtK(R).elite; if(R.fl['nook'+z]) W.nook=0; if(!E[1]) W.ev=0; const k=wpick(R,Object.keys(W),x=>W[x]);
      R.doors.push(k==='elite'?{k:'elite',id:mobFor(R,'elite')}:k==='ev'?{k:'ev',id:E[1]}:k==='nook'?{k:'nook'}:{k:'q',r:mkQ(R,E)}); R.phase='door'; }
    else if(plan==='camp'){ R.phase='rest'; R.rest={camp:1}; say(R,'ev',R.floor+'층 · 휴식처'); }
    else if(plan==='eve'){ R.doors=[{k:'trial',id:mobFor(R,'trial')},{k:'nook'}]; const E=evPick(R,1); if(E[0]) R.doors.push({k:'ev',id:E[0]}); R.phase='door'; }
    else startFight(R,mobFor(R,'boss'),'boss'); };
  const next=R=>{ if(R.floor>=N.floors){ finish(R); return; } R.floor++; enter(R); };
  /* 판이 끝난다: 결말을 정한다(쓰러졌으면 결말이 없다) */
  const ENDC={e_name:R=>R.names>=3,e_keeper:R=>!!R.fl.keeper,e_none:R=>!!R.co&&!R.fell&&!R.steps,e_step:R=>R.fell+R.steps>=2,e_seat:R=>R.trOk>=3,e_alone:()=>true};
  const endSay=R=>{ if(!END[R.end]) return; see(R,'end:'+R.end); say(R,'ev','결말 · '+END[R.end].n); for(const t of END[R.end].t) say(R,'t',fmt(R,t)); };
  const finish=R=>{ R.done=true; R.end=Object.keys(ENDC).find(k=>END[k]&&ENDC[k](R))||''; R.phase='end'; R.F=null; endSay(R); say(R,'sys',"' 무덤이 이방인의 이름을 묻지 않습니다. '"); };
  /* 미뤄 둔 일을 차례로: 칸이 차서 바꿀 것 → 사건이 부른 전투 · 보상 → 구역의 끝 → 다음 층 */
  const proceed=R=>{ if(R.pend.length){ R.phase='swap'; return; } const a=R.after; R.after=null;
    if(a&&a.k==='fight') return startFight(R,a.id,a.kind||'fight',{ev:1});
    if(a&&a.k==='shop'){ R.shop=mkShop(R); R.phase='shop'; return; } if(a&&a.k==='shop2'){ R.phase='shop'; return; }
    if(a&&a.k==='reward'){ R.opts=offer(R,a.g|0); R.rg=a.g|0; R.rr=0; R.phase='reward'; return; }
    if(a&&a.k==='gate'){ openGate(R); return; } next(R); };
  const sees=R=>passive(R).scout>0;
  const knows=(R,id)=>R.kn.includes(id)||R.seen.includes('m:'+id);
  /* 문에 무엇이 적혀 보이나(화면과 자동 플레이가 함께 쓴다). 숨은 것은 돌려주지 않는다 */
  const doorInfo=(R,d)=>{ if(!d) return null;
    if(d.k==='ev') return {k:'ev',kind:EV[d.id].k,n:EV[d.id].n};
    if(d.k==='nook') return {k:'nook',n:'작은 쉼터'};
    if(d.k==='trial') return {k:'trial',n:'성좌의 시련',mob:knows(R,d.id)||sees(R)?MOB[d.id].n:''};
    if(d.k==='q'){ if(!sees(R)) return {k:'q',n:'알 수 없는 문'}; const r=d.r||{}; return r.k==='ev'?{k:'ev',kind:EV[r.id].k,n:EV[r.id].n,open:1}:r.k==='amb'?{k:MOB[r.id].k==='elite'?'elite':'fight',n:MOB[r.id].n,amb:1,open:1}:{k:'tre',n:'숨겨진 부장품',open:1}; }
    const kn=knows(R,d.id)||sees(R); return {k:d.k,n:kn?MOB[d.id].n:'',talk:kn&&MOB[d.id].talk?1:0}; };
  const startEv=(R,id)=>{ R.ev=id; R.used.push(id); see(R,'e:'+id); R.phase='event'; say(R,'ev',R.floor+'층 · '+EV[id].n); say(R,'t',fmt(R,EV[id].t)); };
  const go=(R,i)=>{ if(R.phase!=='door'||!R.doors||!R.doors[i]) return false; const d=R.doors[i],z=zOf(R.floor); R.doors=null;
    if(d.k==='ev') startEv(R,d.id);
    else if(d.k==='nook'){ R.fl['nook'+z]=1; R.phase='rest'; R.rest={camp:0}; say(R,'ev',R.floor+'층 · 간이 휴식처'); }
    else if(d.k==='trial') offerTrial(R,d.id);
    else if(d.k==='q'){ const r=d.r||{k:'tre'}; say(R,'pick','▸ 미지의 방에 들어간다');
      if(r.k==='ev'&&EV[r.id]&&!R.used.includes(r.id)) startEv(R,r.id);
      else if(r.k==='amb'&&MOB[r.id]){ say(R,'no','문 너머에서 기다리던 것이 있다.'); startFight(R,r.id,MOB[r.id].k==='elite'?'elite':'fight',{amb:1}); }
      else { say(R,'ok','문 너머는 비어 있다. 누군가 숨겨 둔 부장품만 남아 있다.'); R.opts=offer(R,1); R.rg=1; R.rr=0; R.phase='reward'; } }
    else startFight(R,d.id,d.k); return true; };
  /* 묘비: 지난 전사의 유품 */
  const graveAct=(R,a)=>{ if(R.phase!=='grave') return false; const g=R.gv[R.gi]; if(!g) return false; g.seen=1; let t='';
    if(a==='take'){ if(owned(R,g.g)){ R.w+=N.grave.w; say(R,'ok','같은 무구를 이미 들고 있다. 가중치 +'+N.grave.w); } else { t=give(R,'gear',g.g,Math.max(0,g.up-1),1); R.gtook.push(g.s); say(R,'ok','유품을 잇는다. '+t); } }
    else if(a==='w'){ R.w+=N.grave.w; say(R,'ok','묘비 밑의 가중치를 거둔다. 가중치 +'+N.grave.w); }
    else { R.en=Math.min(maxEn(R),R.en+1); R.bonus=Math.min(N.failUp,(R.bonus|0)+1); say(R,'ok','묵념한다. 기력 +1 · 다음 판정 +1'); }
    R.gi=-1; enter(R); return true; };
  /* 사건 */
  const optNo=(R,o)=>{ const n=o.need; if(!n) return ''; if(n.w&&R.w<n.w) return '가중치 '+n.w+' 필요'; if(n.ab&&R.ab[n.ab[0]]<n.ab[1]) return AB[n.ab[0]][0]+' '+n.ab[1]+' 이상 필요'; if(n.pot&&R.pot<n.pot) return '물약 필요'; if(n.en&&R.en<n.en) return '기력 '+n.en+' 필요';
    if(n.tag&&!(GEAR[R.wp.id].t||[]).includes(n.tag)) return '#'+n.tag+' 무구 필요'; if(n.tr&&!R.trs.includes(n.tr)) return "특성 '"+(TRAIT[n.tr]?TRAIT[n.tr].n:'')+"' 필요";
    if(n.co&&!(R.co&&(n.co===1||n.co===true||R.co.id===n.co))) return '동료 필요'; if(n.noco&&R.co) return '동료가 있으면 선택할 수 없다'; if(n.org&&R.o!==n.org) return ORIGIN[n.org]?ORIGIN[n.org].n+'만 할 수 있다':'조건이 맞지 않는다';
    if(n.pt&&R.pt!==n.pt) return '조건이 맞지 않는다'; if(n.wound&&!wounds(R).length) return '부상이 없다'; if(n.names&&(R.names|0)<n.names) return '이름 조각 '+n.names+' 필요'; if(n.fl&&!R.fl[n.fl]) return '조건이 맞지 않는다'; if(n.nofl&&R.fl[n.nofl]) return '조건이 맞지 않는다'; return ''; };
  /* 지금 사건에서 보이는 선택지: [{i, o, no(못 고르는 까닭), sp(조건으로 열린 선택지)}] */
  const optList=R=>{ const e=EV[R.ev]; if(!e) return []; const L=[]; e.o.forEach((o,i)=>{ const no=optNo(R,o); if(no&&o.hide) return; const n=o.need; L.push({i,o,no,sp:!!(n&&(n.ab||n.tag||n.tr||n.co||n.org||n.pt||n.fl||n.names))}); }); return L; };
  const forceCost=(R,short)=>{ if(short<1||short>N.forceMax) return 0; return Math.max(1,Math.round(maxHp(R)*N.force[short]/100*(1-passive(R).force/100))); };
  const canForce=R=>{ const r=R.res; if(!r||r.done||r.ok||r.fum||!r.short) return 0; const c=forceCost(R,r.short); return c&&R.hp>c?c:0; };
  const canReroll=R=>{ const r=R.res; return !!(r&&!r.done&&!r.ok&&!r.re&&R.en>0); };
  const finishRes=R=>{ const e=EV[R.ev],o=e.o[R.res.i],r=R.res; let br=o.chk?(r.ok?o.ok:o.no):o; if(Array.isArray(br)) br=pick(R,br); br=br||{}; const fx=Object.assign({},br.e||{});
    if(o.chk){ R.chk++; if(r.crit){ fx.w=(fx.w||0)+N.critW; R.crits++; } if(r.ok){ R.chkOk++; R.bonus=0; } else R.bonus=Math.min(N.failUp,(R.bonus|0)+1); R.nadv=0; }
    r.t=fmt(R,br.t||''); r.fx=applyFx(R,fx); r.done=true;
    if(o.chk&&r.fum){ R.fums++; const l=hurt(R,N.fum.hp); if(l) r.fx.push('체력 -'+l); if(rnd(R)*100<N.fum.wound) addWound(R,o.chk[0],r.fx); }
    if(r.t) say(R,o.chk?(r.ok?'ok':'no'):'t',r.t); if(r.fx.length) say(R,'fx',r.fx.join(' · '));
    if(o.chk&&r.crit) psay(R,'crit'); else if(o.chk&&r.fum) psay(R,'fum'); else if(r.forced) psay(R,'force');
    if(fx.fight){ const id=MOB[fx.fight]?fx.fight:mobFor(R,fx.fight==='elite'?'elite':'fight'); R.after={k:'fight',id,kind:MOB[id].k==='elite'?'elite':'fight'}; }
    else if(fx.reward!=null) R.after={k:'reward',g:fx.reward|0}; else if(fx.shop) R.after={k:'shop'}; };
  const choose=(R,i,push)=>{ if(R.phase!=='event'||!EV[R.ev]) return false; const o=EV[R.ev].o[i]; if(!o||optNo(R,o)) return false; push=!!push&&!!o.chk&&R.en>0;
    if(o.need&&o.need.w) R.w-=o.need.w; if(o.need&&o.need.pot) R.pot-=o.need.pot; if(o.need&&o.need.en) R.en-=o.need.en;
    say(R,'pick','▸ '+o.l);
    if(o.chk){ R.use[o.chk[0]]=(R.use[o.chk[0]]|0)+1; const r=rollChk(R,o.chk[0],o.chk[1],push,o); if(push) R.en--; R.res=Object.assign({i,push,re:false,forced:false,done:false},r);
      if(r.ok||!(canReroll(R)||canForce(R))) finishRes(R); }
    else { R.res={i,done:false}; finishRes(R); }
    R.phase='result'; return true; };
  const reroll=R=>{ if(R.phase!=='result'||!canReroll(R)) return false; const o=EV[R.ev].o[R.res.i]; R.en--; const r=rollChk(R,o.chk[0],o.chk[1],R.res.push,o); Object.assign(R.res,r,{re:true});
    if(r.ok||!canForce(R)) finishRes(R); return true; };
  /* 대가를 치르는 성공: 모자란 만큼 체력을 치르고 성공으로 바꾼다 */
  const force=R=>{ if(R.phase!=='result') return false; const c=canForce(R); if(!c) return false; R.hp-=c; R.forced++; Object.assign(R.res,{ok:true,forced:true,cost:c}); say(R,'fx','이를 악문다. 체력 -'+c); finishRes(R); return true; };
  const accept=R=>{ if(R.phase!=='result'||!R.res||R.res.done) return false; finishRes(R); return true; };
  const cont=R=>{ if(R.phase!=='result'||!R.res||!R.res.done) return false; R.res=null; R.ev=null; proceed(R); return true; };
  /* 칸이 차서 바꾸기: i = 버릴 칸(−1이면 새것을 두고 가중치를 받는다 · 무기는 0이면 바꿔 든다) */
  const swap=(R,i)=>{ if(R.phase!=='swap'||!R.pend.length) return false; const p=R.pend[0];
    if(i<0){ R.w+=N.skip; say(R,'fx','두고 간다. 가중치 +'+N.skip); }
    else if(p.t==='wp'){ R.wp={id:p.id,up:p.up|0}; say(R,'fx',"'"+GEAR[p.id].n+"'"+josa(GEAR[p.id].n,'을/를')+' 든다'); }
    else if(p.t==='sk'){ if(!R.sk[i]) return false; R.sk[i]={id:p.id,n:SK[p.id].u,up:0}; say(R,'fx',"스킬 '"+SK[p.id].n+"'"+josa(SK[p.id].n,'을/를')+' 익힌다'); }
    else { if(!R.acc[i]) return false; R.acc[i]=p.id; say(R,'fx',"장신구 '"+GEAR[p.id].n+"'"+josa(GEAR[p.id].n,'을/를')+' 찬다'); }
    R.pend.shift(); clamp(R); proceed(R); return true; };
  /* 보상: 무구 · 스킬(또는 스킬 강화) · 어빌리티(또는 특성) 가운데 하나. g = 전투의 급(0 보통 · 1 정예 · 시련 · 부장품) */
  const offer=(R,g)=>{ const z=zOf(R.floor),fi=fiOf(R.floor),L=[],gmax=Math.min(3,z-1+g+(fi>=5?1:0)),GP=gearPool(R,gmax,'',Math.max(0,gmax-2)),SP=skPool(R);
    if(GP.length){ const hi=GP.filter(id=>GEAR[id].g===gmax); L.push({t:'gear',id:wpick(R,hi.length&&rnd(R)<.6?hi:GP,x=>GEAR[x].s==='wp'?1+Math.max(0,mod(R.ab[GEAR[x].ab])):2)}); }
    const UP=R.sk.map((s,i)=>i).filter(i=>!R.sk[i].up); if(UP.length&&R.sk.length>=2&&rnd(R)<.35) L.push({t:'skup',i:pick(R,UP)}); else if(SP.length) L.push({t:'sk',id:wpick(R,SP,x=>SK[x].ab?1+Math.max(0,mod(R.ab[SK[x].ab])):1.5)});
    const TP=Object.keys(TRAIT).filter(t=>TRAIT[t].k==='good'&&!R.trs.includes(t)),A=ABK.filter(k=>R.ab[k]<N.abMax);
    if(TP.length&&rnd(R)<(g?.3:.15)) L.push({t:'trait',id:pick(R,TP)}); else if(A.length) L.push({t:'ab',k:rnd(R)<.4&&R.ab[ORIGIN[R.o].main]<N.abMax?ORIGIN[R.o].main:pick(R,A)});
    if(L.length<3&&GP.length>1){ const P2=GP.filter(x=>!L.some(o=>o.id===x)); if(P2.length) L.push({t:'gear',id:pick(R,P2)}); } return L; };
  const take=(R,i)=>{ if(R.phase!=='reward'||!R.opts) return false; const o=R.opts[i]; R.opts=null;
    if(!o){ if(passive(R).noskip) say(R,'fx','보상을 건너뛴다.'); else { R.w+=N.skip; say(R,'fx','보상을 건너뛴다. 가중치 +'+N.skip); } }
    else if(o.t==='ab'){ say(R,'fx',applyFx(R,{ab:[o.k,N.abUp]}).join(' · ')); }
    else if(o.t==='trait'){ const L=[]; addTrait(R,o.id,L); if(L.length) say(R,'fx',L.join(' · ')+' 획득'); }
    else if(o.t==='skup'){ const L=[]; upSkill(R,o.i,L); if(L.length) say(R,'fx',L.join(' · ')); }
    else { const t=give(R,o.t,o.id,0,1); if(t) say(R,'fx',t+' 획득'); }
    clamp(R); proceed(R); return true; };
  /* 기력 1로 보상을 한 번 다시 받는다 */
  const rerollReward=R=>{ if(R.phase!=='reward'||!R.opts||R.rr||R.en<=0) return false; R.en--; R.rr=1; R.opts=offer(R,R.rg|0); say(R,'fx','보상을 다시 살핀다. 기력 -1'); return true; };
  /* 휴식처(넷 가운데 하나 → 상인) · 작은 쉼터(셋 가운데 하나) */
  const restList=R=>{ const c=R.rest&&R.rest.camp,W=wounds(R).length,K=wtK(R),h=(c?N.rest.heal:N.rest.nook)-(c?K.rest:0);
    const L=[{a:'heal',n:'휴식',d:'체력을 '+h+'% 회복한다.'},{a:'tune',n:'정비',d:c?'스킬 횟수를 모두 되찾고 기력 +'+N.rest.tune+'.':'스킬 횟수 +1씩 · 기력 +1.'},{a:'care',n:'부상 치료',d:c?'부상 하나를 치료하고 체력을 '+N.rest.care+'% 회복한다.':'부상 하나를 치료한다.',no:W?'':'부상이 없다'}];
    if(c) L.push({a:'recall',n:'스킬 강화',d:'스킬 하나를 강화한다(횟수 +1 · 피해와 회복 +25%).',no:R.sk.some(s=>!s.up)?'':'강화할 스킬이 없다',pick:1}); return L; };
  const rest=(R,a,i)=>{ if(R.phase!=='rest'||!R.rest) return false; const c=R.rest.camp,o=restList(R).find(x=>x.a===a); if(!o||o.no) return false; const L=[];
    if(a==='heal'){ const g=heal(R,(c?N.rest.heal:N.rest.nook)-(c?wtK(R).rest:0)); L.push('휴식. 체력 +'+g); }
    else if(a==='tune'){ if(c){ for(const s of R.sk) s.n=skU(s); R.en=Math.min(maxEn(R),R.en+N.rest.tune); L.push('정비. 스킬 횟수 회복 · 기력 +'+N.rest.tune); } else { for(const s of R.sk) s.n=Math.min(skU(s),s.n+1); R.en=Math.min(maxEn(R),R.en+1); L.push('정비. 스킬 횟수 +1 · 기력 +1'); } }
    else if(a==='care'){ cure(R,L); if(c){ const g=heal(R,N.rest.care); L.push('체력 +'+g); } }
    else if(a==='recall'){ if(!upSkill(R,i|0,L)) return false; }
    say(R,'fx',L.join(' · ')); R.rest=null; R.after=c?{k:'shop'}:null; proceed(R); return true; };
  const priceOf=(R,it)=>{ const P=passive(R); let p=it.t==='gear'?N.price.gear[GEAR[it.id].g]:it.t==='forge'?N.upCost[Math.min(N.upMax-1,R.wp.up)]:N.price[it.t]; if(it.t==='forge') p*=1-P.forge/100; return Math.max(1,Math.round(p*(1-Math.max(-30,Math.min(40,P.disc))/100))); };
  const mkShop=R=>{ const z=zOf(R.floor),L=[{t:'pot'}],G1=gearPool(R,Math.min(3,z),'',z-1),SP=skPool(R);
    for(let n=0;n<3&&G1.length;n++){ const id=pick(R,G1); G1.splice(G1.indexOf(id),1); L.push({t:'gear',id}); }
    if(SP.length) L.push({t:'sk',id:pick(R,SP)}); L.push({t:'ab',k:pick(R,ABK)}); L.push({t:'en'}); L.push({t:'forge'}); L.push({t:'cure'}); return L; };
  const buyNo=(R,it)=>{ if(!it||it.sold) return '팔렸다'; if(it.t==='pot'&&R.pot>=N.pot.max) return '물약을 더 들 수 없다'; if(it.t==='en'&&R.en>=maxEn(R)) return '기력이 가득하다'; if(it.t==='ab'&&R.ab[it.k]>=N.abMax) return '더 오르지 않는다';
    if(it.t==='forge'&&R.wp.up>=N.upMax) return '더 강화할 수 없다'; if(it.t==='cure'&&!wounds(R).length) return '부상이 없다'; if(R.w<priceOf(R,it)) return '가중치가 모자라다'; return ''; };
  const buy=(R,i)=>{ if(R.phase!=='shop'||!R.shop||!R.shop[i]) return false; const it=R.shop[i]; if(buyNo(R,it)) return false; const p=priceOf(R,it); R.w-=p; if(it.t!=='forge') it.sold=1; let t='';
    if(it.t==='pot'){ R.pot++; t='물약 +1'; } else if(it.t==='en'){ R.en=maxEn(R); t='기력을 모두 채운다'; } else if(it.t==='ab') t=applyFx(R,{ab:[it.k,N.abUp]}).join(' · ');
    else if(it.t==='forge'){ R.wp.up++; t="'"+GEAR[R.wp.id].n+"'"+josa(GEAR[R.wp.id].n,'을/를')+' 강화한다. 강화 +'+R.wp.up; } else if(it.t==='cure'){ const L=[]; cure(R,L); t=L.join(' · '); } else t=give(R,it.t,it.id,0,1);
    say(R,'fx','산다. '+t+' (가중치 -'+p+')'); if(R.pend.length){ R.after={k:'shop2'}; R.phase='swap'; } return true; };
  const leave=R=>{ if(R.phase!=='shop') return false; R.shop=null; next(R); return true; };

  /* ── 성좌의 시련(구역마다 일곱째 층): 눈길을 준 성좌가 조건을 건다. 해내면 차례로 가호 → 어빌리티와 최대 체력 → 전설 무구 ── */
  const offerTrial=(R,mob)=>{ const T=PATRON[R.pt]; R.tr={on:0,ok:null,mob}; R.phase='trial'; say(R,'ev',R.floor+'층 · 위업 재현'); if(T) say(R,'sys',"' "+T.by+josa(T.by,'이/가')+" 이방인에게 위업 재현의 시련을 부과합니다. '"); };
  const trialGo=(R,on)=>{ if(R.phase!=='trial'||!R.tr) return false; R.tr.on=on&&PATRON[R.pt]?1:0; say(R,'pick',R.tr.on?'▸ 시련을 받는다':'▸ 시련 없이 맞선다'); startFight(R,R.tr.mob,'trial'); return true; };
  const trialOk=(R,F)=>{ const T=PATRON[R.pt]&&PATRON[R.pt].tr; if(!T) return false; const t=F.t-1;
    return T.c==='turns'?t<=T.v:T.c==='lost'?F.lost<=maxHp(R)*T.v/100:T.c==='nodef'?F.def===0:T.c==='nosk'?F.sku===0:T.c==='nobig'?F.big===0:T.c==='nopot'?F.potu===0:T.c==='long'?t>T.v:T.c==='crit'?F.crits>=T.v:false; };
  const trialGift=R=>{ const T=PATRON[R.pt],n=R.trOk; if(n===1&&GEAR[T.gift]&&!owned(R,T.gift)) return {gear:T.gift}; if(n<=2) return {ab:[T.ab[0],2],max:40}; return {rgear:3,max:30}; };

  /* ── 전투 ── */
  const patOf=(F,m)=>F.ph===3&&m.pat3?m.pat3:F.ph>=2&&m.pat2?m.pat2:m.pat;
  const startFight=(R,id,kind,o)=>{ o=o||{}; const m=MOB[id],z=zOf(R.floor),K=wtK(R),k=(1+N.scale*(fiOf(R.floor)-1))*N.zk[z-1],kn=knows(R,id)?1:0,hp=Math.round(m.hp*k*K.hp);
    R.F={m:id,k:kind,ev:o.ev?1:0,amb:o.amb?1:0,kn,max:hp,hp,atk:m.atk*k*K.atk,i:0,t:1,ph:1,stun:0,weak:0,vuln:0,dot:0,dotT:0,emp:0,sure:0,ward:0,bind:0,rage:0,lost:0,def:0,sku:0,big:0,potu:0,crits:0,cu:R.co?1+passive(R).coUse:0,cb:0,talked:0,fa:0,rs:0,rev:m.revive?1:0,stolen:0,low:0,log:[],over:''};
    R.phase='fight'; see(R,'m:'+id); say(R,'ev',R.floor+'층 · '+KIND[kind]+' · '+m.n); if(m.d) say(R,'t',m.d); if(kind==='boss') psay(R,'boss',null,1);
    if(o.amb||(m.first&&mod(R.ab.agi)<1)){ const d=Math.min(R.hp-1,Math.max(1,Math.round(R.F.atk*.6*(1-Math.min(60,passive(R).dr)/100)))); if(d>0){ R.hp-=d; R.F.lost+=d; R.F.log.push(['m',(o.amb?'기습이다. ':'')+m.n+josa(m.n,'이/가')+' 먼저 친다. '+d+' 피해.']); } } };
  const intent=R=>{ const F=R.F,m=MOB[F.m],P=patOf(F,m),it=P[F.i%P.length],k=it[0],x=N.intent[k]||0,dr=1-Math.min(60,passive(R).dr)/100;
    const one=x?Math.max(1,Math.round(F.atk*(1+F.rage*N.rage)*x*(F.weak>0?.7:1)*dr-Math.max(0,mod(R.ab.con))*3)):0,n=k==='multi'?3:1;
    return {k,t:it[1],d:one*n,one,n,stun:F.stun>0,known:!!F.kn||passive(R).see>0}; };
  const pdmg=R=>{ const g=GEAR[R.wp.id]; return (g.atk+R.wp.up*N.upAtk)*2+8+mod(R.ab[g.ab])*6; };
  const reso=(R,S)=>S&&S.t&&(GEAR[R.wp.id].t||[]).includes(S.t)?1+N.reso/100:1;
  const hitMob=(R,raw,L,what,pierce)=>{ const F=R.F,k=intent(R).k,gd=k==='guard'&&!pierce&&!F.stun; let d=raw*(1+passive(R).dmg/100)*(F.vuln>0?1.3:1); if(F.emp){ d*=1+F.emp/100; F.emp=0; } if(!F.fa){ F.fa=1; d*=1+passive(R).first/100; } if(gd) d*=.5; d=Math.max(1,Math.round(d)); F.hp=Math.max(0,F.hp-d); L.push(['p',what+' '+d+' 피해.'+(gd?' (막혀서 절반)':'')]); return d; };
  /* 적이 쓰러졌나(다시 일어서는 적은 한 번 버틴다) */
  const mobDown=(R,L)=>{ const F=R.F,m=MOB[F.m]; if(F.hp>0) return false; if(F.rev){ F.rev=0; F.hp=Math.round(F.max*.4); L.push(['m',m.n+josa(m.n,'이/가')+' 다시 일어선다.']); return false; } F.over='win'; L.push(['w',m.n+josa(m.n,'이/가')+' 쓰러진다.']); return true; };
  const BIG=['heavy','burst','tread','shatter'];
  const moUp=(F,n,L)=>{ const a=F.mo|0,b=Math.min(N.mo.max,a+n); F.mo=b; if(b>a&&b>=N.mo.max&&L) L.push(['s','기세가 가득 찼다. 결정타를 쓸 수 있다.']); };
  /* 화면에 보일 예상 피해: 지금 걸린 보정(주는 피해 · 약점 · 다음 공격 강화 · 첫 공격 · 적의 막기)을 넣는다 */
  const est=(R,raw,pierce)=>{ const F=R.F,k=intent(R).k,gd=k==='guard'&&!pierce&&!F.stun; return Math.max(1,Math.round(raw*(1+passive(R).dmg/100)*(F.vuln>0?1.3:1)*(1+(F.emp|0)/100)*(F.fa?1:1+passive(R).first/100)*(gd?.5:1))); };
  const atkDmg=(R,k)=>est(R,pdmg(R)*(k==='push'?N.heavy:k==='fin'?N.mo.x:1),k==='push'||k==='fin');
  const skDmg=(R,i)=>{ const s=R.sk[i],S=s&&SK[s.id]; if(!S||!S.e.x) return 0; const e=S.e,F=R.F,base=(pdmg(R)+(S.ab?mod(R.ab[S.ab])*6:0))*(1+passive(R).skd/100)*(s.up?N.skUp:1)*reso(R,S),ex=e.exec&&F.hp<=F.max*e.exec[0]?e.exec[1]:e.x; return est(R,base*ex*(F.sure>0?N.crit:1),e.pierce)*(e.hits||1); };
  const pushLog=(F,L)=>{ F.log=F.log.concat(L).slice(-12); F.ln=Math.min(12,L.length); };
  const skillNo=(R,i)=>{ const s=R.sk[i]; if(!s||!SK[s.id]) return '없다'; if(R.F&&R.F.bind>0) return '봉인됨'; if(s.n<=0) return '횟수가 없다'; return ''; };
  const canTalk=R=>{ const F=R.F; return !!(F&&MOB[F.m].talk&&!F.talked&&!F.amb&&F.k!=='boss'&&F.k!=='trial'); };
  const canFlee=R=>{ const F=R.F; return !!(F&&N.flee[F.k]&&!F.ev&&!F.amb); };
  const talkDc=R=>MOB[R.F.m].talk+(N.talkUp[R.F.k]|0);
  /* 한 턴: a = atk 공격(push면 혼신의 일격) · def 방어 · sk 스킬(i) · pot 물약 · talk 말을 건다 · flee 도주 · co 동행의 지원(턴을 쓰지 않는다) */
  const act=(R,a,i,push)=>{ if(R.phase!=='fight'||!R.F||R.F.over) return false; const F=R.F,m=MOB[F.m],L=[],P=passive(R); let guard=false,block=0,counter=0;
    if(a==='co'){ if(!R.co||F.cu<=0) return false; F.cu--; const C=CO[R.co.id],e=C.as.e; L.push(['p',C.n+' · '+C.as.n+'.']);
      if(e.block) F.cb=1; if(e.en){ R.en=Math.min(maxEn(R),R.en+e.en); L.push(['p','기력 +'+e.en]); } if(e.emp) F.emp=Math.max(F.emp,e.emp); if(e.heal){ const g=heal(R,e.heal); L.push(['p','체력 +'+g]); } if(e.vuln) F.vuln=Math.max(F.vuln,e.vuln);
      if(e.x) hitMob(R,pdmg(R)*e.x,L,C.n+josa(C.n,'이/가')+' 찌른다 ·',e.pierce); const dn=mobDown(R,L); pushLog(F,L); if(dn) return fightEnd(R); return true; }
    if(a==='atk'){ push=!!push&&R.en>0; if(push) R.en--; const x=d6(R),y=d6(R),s=x+y,crit=F.sure>0||s>=Math.max(7,10-P.crit),graze=!crit&&s<=3; if(F.sure>0) F.sure=0; if(crit) F.crits++;
      hitMob(R,pdmg(R)*(crit?N.crit:graze?N.graze:1)*(push?N.heavy:1),L,'⚂ '+x+' + '+y+(crit?' · 치명타!':graze?' · 빗나감.':' ·')+(push?' 혼신의 일격 ·':'')+" '"+GEAR[R.wp.id].n+"'"+josa(GEAR[R.wp.id].n,'으로/로'),push); if(!graze) moUp(F,crit?2:1,L); if(crit) psay(R,'crit',L); }
    else if(a==='fin'){ if((F.mo|0)<N.mo.max) return false; F.mo=0; F.fins=(F.fins|0)+1; hitMob(R,pdmg(R)*N.mo.x,L,"결정타 · '"+GEAR[R.wp.id].n+"'"+josa(GEAR[R.wp.id].n,'으로/로'),1); }
    else if(a==='def'){ guard=true; F.def++; R.en=Math.min(maxEn(R),R.en+1); L.push(['p','자세를 낮추고 막는다. 기력 +1']); }
    else if(a==='sk'){ if(skillNo(R,i)) return false; const s=R.sk[i],S=SK[s.id]; s.n--; F.sku++; const e=S.e,up=s.up?N.skUp:1,rs=reso(R,S),base=(pdmg(R)+(S.ab?mod(R.ab[S.ab])*6:0))*(1+P.skd/100)*up*rs; let dealt=0;
      if(e.self){ const c=Math.min(R.hp-1,Math.round(maxHp(R)*e.self/100)); if(c>0){ R.hp-=c; L.push(['p','체력 -'+c]); } }
      if(e.x){ const n=e.hits||1,ex=e.exec&&F.hp<=F.max*e.exec[0]?e.exec[1]:e.x,crit=F.sure>0; if(crit){ F.sure=0; F.crits++; } for(let h=0;h<n&&F.hp>0;h++) dealt+=hitMob(R,base*ex*(crit?N.crit:1),L,"'"+S.n+"'"+(n>1?' '+(h+1)+'타':'')+(crit?' · 치명타!':'')+' ·',e.pierce); } else L.push(['p',"'"+S.n+"'."]);
      if(rs>1&&!F.rs){ F.rs=1; L.push(['p','무구와 스킬이 공명한다.']); } if(dealt) moUp(F,1,L);
      if(e.block){ block=1; counter=e.counter||0; } if(e.guard) guard=true; if(e.ward) F.ward=Math.max(F.ward,e.ward);
      if(e.stun){ if(F.k!=='boss'||rnd(R)<.5){ F.stun=e.stun; L.push(['p',m.n+josa(m.n,'이/가')+' 기절한다.']); } else L.push(['p',m.n+josa(m.n,'은/는')+' 버틴다.']); }
      if(e.heal){ const g=heal(R,e.heal*up*rs); L.push(['p','체력 +'+g]); } if(e.leech&&dealt){ const h0=R.hp; R.hp+=dealt*e.leech/100; clamp(R); if(R.hp>h0) L.push(['p','체력 +'+(R.hp-h0)]); }
      if(e.en){ R.en=Math.min(maxEn(R),R.en+e.en); L.push(['p','기력 +'+e.en]); } if(e.w){ const g=Math.round(e.w*(1+P.wgain/100)); R.w+=g; L.push(['p','가중치 +'+g]); }
      if(e.dot){ F.dot=Math.round(base*e.dot[0]*(1+P.dmg/100)); F.dotT=e.dot[1]; } if(e.weak) F.weak=e.weak+1; if(e.vuln) F.vuln=e.vuln+1; if(e.emp) F.emp=Math.max(F.emp,e.emp); if(e.sure) F.sure=1; }
    else if(a==='pot'){ if(R.pot<=0) return false; R.pot--; F.potu++; const g=heal(R,N.pot.heal+P.potUp); L.push(['p','물약을 마신다. 체력 +'+g]); }
    else if(a==='talk'){ if(!canTalk(R)) return false; F.talked=1; const r=rollChk(R,'cha',talkDc(R),false); R.use.cha=(R.use.cha|0)+1; L.push(['p','말을 건다. ⚂ '+r.d[0]+' + '+r.d[1]+(r.m?(r.m>0?' + ':' - ')+Math.abs(r.m):'')+' = '+r.tot+' · '+(r.ok?m.n+josa(m.n,'이/가')+' 무기를 내린다.':'대답은 없다.')]);
      if(r.ok){ F.over='talk'; psay(R,'talk',L); pushLog(F,L); return fightEnd(R); } }
    else if(a==='flee'){ if(!canFlee(R)) return false; const r=rollChk(R,'agi',N.flee[F.k]-P.flee,false); L.push(['p','⚂ '+r.d[0]+' + '+r.d[1]+(r.m?(r.m>0?' + ':' - ')+Math.abs(r.m):'')+' = '+r.tot+' · '+(r.ok?'몸을 빼낸다.':'길이 막혔다.')]); if(r.ok){ F.over='fled'; pushLog(F,L); return fightEnd(R); } }
    else return false;
    if(F.hp>0&&F.dotT>0){ F.hp=Math.max(0,F.hp-F.dot); F.dotT--; L.push(['p','상처가 벌어진다. '+F.dot+' 피해.']); }
    if(mobDown(R,L)){ pushLog(F,L); return fightEnd(R); }
    /* 적의 차례 */
    const it=intent(R),k=it.k; if(F.bind>0) F.bind--;
    if(F.stun>0){ F.stun--; L.push(['m',m.n+josa(m.n,'은/는')+' 움직이지 못한다.']); }
    else { if(k==='wait') L.push(['m',it.t+'.']);
      else if(k==='heal'){ const g=Math.min(F.max-F.hp,Math.round(F.max*.12)); F.hp+=g; L.push(['m',it.t+'. '+m.n+josa(m.n,'이/가')+' 체력을 '+g+' 되찾는다.']); }
      else if(block||F.cb){ L.push(['m',it.t+'. 완전히 막아 낸다.']); if(counter) hitMob(R,pdmg(R)*counter,L,'반격 ·',1); if(BIG.includes(k)){ F.emp=Math.max(F.emp,N.mo.ctr); moUp(F,1,null); L.push(['s','받아냈다! 기세 +1 · 다음 공격 +'+N.mo.ctr+'%']); } }
      else if(k==='tread'&&R.co&&!guard){ const C=CO[R.co.id]; L.push(['m',it.t+'.']); L.push(['l',C.n+josa(C.n,'이/가')+' 걸음에 밟힌다. '+C.bye]); R.fl['lost_'+R.co.id]=1; R.co=null; R.fell++; F.cu=0; psay(R,'fell',L,1); clamp(R); }
      else { const half=(guard||F.ward>0)&&k!=='shatter'; let tot=0; for(let h=0;h<it.n;h++) tot+=Math.max(1,Math.round(it.one*(half?.5:1))); R.hp-=tot; F.lost+=tot; if(BIG.includes(k)){ if(half){ F.emp=Math.max(F.emp,N.mo.ctr); moUp(F,1,null); } else { F.big++; if(F.mo){ F.mo=0; L.push(['m','기세가 꺾인다.']); } } }
        if(half&&BIG.includes(k)&&R.hp>0) L.push(['s','받아냈다! 기세 +1 · 다음 공격 +'+N.mo.ctr+'%']);
        L.push(['m',it.t+'. '+tot+' 피해'+(half?'(막아서 절반)':k==='shatter'&&(guard||F.ward>0)?'(방어가 부서진다)':'')+'.']);
        if(k==='drain'){ const g=Math.min(F.max-F.hp,Math.round(tot*.8)); F.hp+=g; if(g) L.push(['m',m.n+josa(m.n,'이/가')+' 체력을 '+g+' 되찾는다.']); }
        if(k==='curse'&&R.en>0){ R.en--; L.push(['m','기력 -1']); }
        if(k==='bind'){ F.bind=2; L.push(['m','스킬이 봉인된다(2턴).']); }
        if(k==='steal'){ const s=Math.min(R.w,ri(R,10,18)); if(s>0){ R.w-=s; F.stolen+=s; L.push(['m','가중치 '+s+josa(String(s),'을/를')+' 빼앗긴다.']); } } }
      if(k==='rage'){ F.rage=Math.min(6,F.rage+1); L.push(['m',m.n+josa(m.n,'이/가')+' 분노한다.']); }
      F.i++; }
    F.cb=0; if(F.weak>0) F.weak--; if(F.vuln>0) F.vuln--; if(F.ward>0) F.ward--;
    if(mobDown(R,L)){ /* 되받아치기로 쓰러졌다 */ }
    else if(R.hp<=0){ if(R.co){ const C=CO[R.co.id]; R.hp=Math.max(1,Math.round(maxHp(R)*N.coSave/100)); L.push(['l',C.bye]); L.push(['l',C.n+josa(C.n,'이/가')+' 당신 대신 쓰러진다.']); R.fl['lost_'+R.co.id]=1; R.co=null; R.fell++; F.cu=0; psay(R,'fell',L,1); clamp(R); }
      else { R.hp=0; F.over='lose'; L.push(['l','이방인이 쓰러진다.']); } }
    if(!F.over){ const r=F.hp/F.max;
      if(m.pat3){ if(F.ph===1&&r<=.6){ F.ph=2; F.i=0; L.push(['m',m.p2||m.n+josa(m.n,'이/가')+' 달라진다.']); } else if(F.ph===2&&r<=.3){ F.ph=3; F.i=0; L.push(['m',m.p3||m.n+josa(m.n,'이/가')+' 달라진다.']); } }
      else if(m.pat2&&F.ph===1&&r<=.5){ F.ph=2; F.i=0; L.push(['m',m.p2||m.n+josa(m.n,'이/가')+' 달라진다.']); }
      if(!F.low&&R.hp<maxHp(R)*.25){ F.low=1; psay(R,'low',L); } }
    F.t++; pushLog(F,L); if(F.over) return fightEnd(R); return true; };
  const fightEnd=R=>{ const F=R.F,z=zOf(R.floor); for(const l of F.log.slice(-3)) say(R,l[0]==='w'?'ok':l[0]==='l'?'no':l[0]==='s'?'sys':'fight',l[1]);
    if(F.over==='lose'){ R.cause=F.m; R.phase='end'; R.done=false; if(R.tr&&F.k==='trial'&&R.tr.on) R.tr.ok=false; return true; }
    if(F.over==='fled'){ R.F=null; say(R,'fx','전투에서 벗어났다.'); psay(R,'flee'); next(R); return true; }
    const talk=F.over==='talk',P=passive(R); if(talk) R.talks++; else { R.kills++; if(F.k==='elite') R.elites++; }
    const wr=N.w[F.k]||N.w.fight,g=Math.round(ri(R,wr[0],wr[1])*N.w.zk[z-1]*(1+P.wgain/100)); R.w+=g; let t='가중치 +'+g;
    if(F.stolen){ R.w+=F.stolen; t+=' · 빼앗긴 가중치 +'+F.stolen; }
    if(P.regen){ const h=heal(R,P.regen); if(h) t+=' · 체력 +'+h; }
    if(F.k!=='fight'){ for(const s of R.sk) s.n=skU(s); t+=' · 스킬 횟수 회복'; } say(R,'fx',t);
    if(F.k==='trial'&&R.tr&&R.tr.on){ const T=PATRON[R.pt]; R.tr.ok=trialOk(R,F);
      if(R.tr.ok){ R.trOk++; say(R,'sys',"' "+T.by+josa(T.by,'이/가')+" 이방인의 위업을 인정합니다. '"); const x=applyFx(R,trialGift(R)); if(x.length) say(R,'fx',x.join(' · ')); }
      else { R.en=Math.max(0,R.en-2); say(R,'sys',"' "+T.by+josa(T.by,'이/가')+" 잠시 눈을 감습니다. '"); say(R,'fx','기력 -2'); } }
    const kind=F.k; R.F=null; clamp(R);
    if(kind==='boss'){ R.bossK++; if(wounds(R).length>=3) R.fl.scar3=1; const h=heal(R,N.bossHeal); R.en=maxEn(R); say(R,'fx','숨을 돌린다. 체력 +'+h+' · 기력 회복'); R.after={k:'gate'}; proceed(R); return true; }
    R.after={k:'reward',g:kind==='fight'?0:1}; proceed(R); return true; };

  /* ── 구역의 끝: 위업 하나를 고르고, 돌아갈지 더 내려갈지 정한다 ── */
  const GATE={sk:{n:'익힌 것을 넓힌다',d:'스킬 슬롯 +1',ok:R=>R.skMax<N.skMax,f:R=>{ R.skMax++; }},acc:{n:'지닌 것을 넓힌다',d:'장신구 슬롯 +1',ok:R=>R.accMax<N.accMax,f:R=>{ R.accMax++; }},
    ab:{n:'기원을 되새긴다',d:'주 어빌리티 +3',ok:R=>R.ab[ORIGIN[R.o].main]<N.abMax,f:R=>{ applyFx(R,{ab:[ORIGIN[R.o].main,3]}); }},hp:{n:'몸을 다진다',d:'최대 체력 +60 · 체력을 모두 회복한다',ok:()=>true,f:R=>{ R.maxUp+=60; R.hp=maxHp(R); }},
    up:{n:'무구를 벼린다',d:'무구 강화 +2',ok:R=>R.wp.up<N.upMax,f:R=>{ applyFx(R,{up:2}); }},en:{n:'숨을 고른다',d:'부상이 모두 회복된다 · 기력 최대 +1',ok:R=>!R.trs.includes('calm')||wounds(R).length>0,f:R=>{ R.trs=R.trs.filter(t=>!(TRAIT[t]&&TRAIT[t].k==='wound')); addTrait(R,'calm'); R.en=maxEn(R); }}};
  const openGate=R=>{ if(zOf(R.floor)>=N.zones){ finish(R); return; } const L=Object.keys(GATE).filter(k=>GATE[k].ok(R)),out=[]; while(out.length<3&&L.length){ const k=pick(R,L); out.push(k); L.splice(L.indexOf(k),1); }
    R.gate={st:out.length?'boon':'way',opts:out}; R.phase='gate'; say(R,'ev',ZONE[zOf(R.floor)].n+'의 끝'); };
  const gatePick=(R,i)=>{ if(R.phase!=='gate'||!R.gate||R.gate.st!=='boon') return false; const k=R.gate.opts[i]; if(!GATE[k]) return false; GATE[k].f(R); clamp(R); say(R,'fx','위업 · '+GATE[k].n+' · '+GATE[k].d); R.gate.st='way'; return true; };
  const gateGo=(R,down)=>{ if(R.phase!=='gate'||!R.gate||R.gate.st!=='way') return false; const z=zOf(R.floor);
    if(down){ say(R,'pick','▸ 더 내려간다'); R.gate=null; next(R); return true; }
    say(R,'pick','▸ 돌아간다'); R.out=z; R.end='o_'+z; R.gate=null; R.phase='end'; endSay(R); return true; };

  /* ── 끝: 묘비 · 점수 · 보상 · 위업 ── */
  const mkGrave=R=>({o:R.o,f:Math.max(1,R.floor),by:R.cause||'',g:R.wp.id,up:R.wp.up|0,s:R.seed>>>0,c:R.done?1:R.out?2:0,k:R.kills|0,u:0,wt:R.wt|0,e:R.end||''});
  const epitaph=g=>{ if(!g||!ORIGIN[g.o]) return ''; if(g.c===1) return '이방인, 무덤의 끝에 닿다. '+(END[g.e]?END[g.e].n+'. ':'')+'기억하는 자는 없다. 무덤만 안다.'; if(g.c===2) return '이방인, '+g.f+'층에서 돌아서다. 살아서 나간 자의 자리는 비어 있다.';
    const m=MOB[g.by],L=EPI.length?EPI:['{f}층에서 쓰러지다.'];
    return L[(g.s>>>0)%L.length].replace('{f}',g.f).replace('{m}',m?m.n:'무언가').replace('{w}',GEAR[g.g]?"'"+GEAR[g.g].n+"'":'빈손').replace('{o}',ORIGIN[g.o].n).replace('{z}',ZONE[zOf(g.f)]?ZONE[zOf(g.f)].n:'무덤'); };
  const score=R=>{ const f=R.done?N.floors:Math.max(0,R.floor-1); return Math.round((f*100+R.kills*20+R.elites*40+R.trOk*300+R.bossK*400+R.crits*30+R.talks*40+(R.done?2000:0)+(R.out?R.out*300:0))*(1+.25*(R.wt|0))); };
  /* 받는 코인: 줄마다의 몫(합 = coin) */
  const payout=R=>{ const P=[],alive=R.done||R.out,f=R.done?N.floors:R.out?R.out*N.zf:Math.max(0,R.floor-1),a=Math.round(f*N.pay.floor*(alive?1:N.pay.die));
    if(a) P.push([f+'층'+(alive?'':' (쓰러져서 '+Math.round(N.pay.die*100)+'%)'),a]); if(R.bossK) P.push(['보스 '+R.bossK,R.bossK*N.pay.boss]); if(R.trOk) P.push(['성좌의 시련 '+R.trOk,R.trOk*N.pay.trial]);
    if(R.done) P.push(['클리어',N.pay.clear]); else if(R.out) P.push(['탈출',N.pay.out[R.out]|0]);
    let s=0; for(const p of P) s+=p[1]; if(R.wt&&s){ const b=Math.round(s*N.pay.wt*R.wt); P.push(['난이도 '+R.wt,b]); s+=b; } return {coin:s,parts:P}; };
  /* 이번 판으로 새로 이룬 위업(M은 이번 판의 기록까지 넣은 뒤의 것) */
  const featNew=(M,R)=>{ const have=Array.isArray(M&&M.feats)?M.feats:[],L=[]; for(const id in FEAT){ if(have.includes(id)) continue; let ok=false; try{ ok=!!FEAT[id].c(M||{},R); }catch(e){} if(ok) L.push(id); } return L; };
  const originOk=(M,id)=>{ const O=ORIGIN[id]; if(!O) return false; if(!O.lock) return true; const v=O.lock.k==='best'?(M&&M.best)|0:O.lock.k==='clears'?(M&&M.clears)|0:O.lock.k==='outs'?(M&&M.outs)|0:0; return v>=O.lock.v; };
  /* 저장에서 읽은 판이 온전한가(깨졌으면 버린다) */
  const okRun=R=>{ try{ const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b,arr=Array.isArray,str=v=>typeof v==='string';
      if(!R||typeof R!=='object'||R.v!==2||!ORIGIN[R.o]||!int(R.floor,0,N.floors)||!Number.isFinite(R.rs)||!Number.isFinite(R.seed)||!int(R.wt,0,N.wt.length)) return false;
      if(!R.ab||ABK.some(k=>!int(R.ab[k],1,N.abMax))) return false; if(!Number.isFinite(R.hp)||R.hp<0||!int(R.en,0,99)||!Number.isFinite(R.w)||R.w<0||R.w>1e6||!int(R.pot,0,N.pot.max)||!int(R.maxUp|0,-400,2000)) return false;
      if(!R.wp||!GEAR[R.wp.id]||GEAR[R.wp.id].s!=='wp'||!int(R.wp.up,0,N.upMax)) return false; if(!int(R.skMax,N.sk,N.skMax)||!int(R.accMax,N.acc,N.accMax)) return false;
      if(!arr(R.acc)||R.acc.length>R.accMax||R.acc.some(id=>!GEAR[id]||GEAR[id].s!=='acc')) return false; if(!arr(R.boon)||R.boon.length>12||R.boon.some(id=>!GEAR[id]||GEAR[id].s!=='boon')) return false;
      if(!arr(R.sk)||R.sk.length>R.skMax||R.sk.some(s=>!s||!SK[s.id]||!int(s.n,0,skU(s)))) return false;
      if(!arr(R.trs)||R.trs.length>40||R.trs.some(t=>!TRAIT[t])) return false; if(R.pt!==''&&!PATRON[R.pt]) return false; if(!arr(R.pts)||R.pts.length>3||R.pts.some(p=>!PATRON[p])) return false;
      if(R.co!==null&&!(R.co&&CO[R.co.id])) return false;
      for(const k of ['fell','steps','names','kills','elites','talks','chk','chkOk','crits','fums','forced','trOk','bossK']) if(!int(R[k],0,9999)) return false; if(!int(R.out|0,0,N.zones)||!int(R.bonus|0,0,N.failUp)) return false;
      for(const k of ['used','log','seen','kn','pend','gv','gtook','old']) if(!arr(R[k])) return false; if(R.used.length>300||R.seen.length>600||R.kn.length>80||R.old.length>100||R.gv.length>N.grave.use||R.gtook.length>N.grave.use||R.pend.length>8) return false;
      if(R.seen.some(s=>!str(s)||s.length>40)||R.used.some(s=>!str(s))||R.kn.some(s=>!MOB[s])) return false;
      if(R.log.length>60||R.log.some(l=>!arr(l)||!str(l[0])||!str(l[1])||l[1].length>600)) return false;
      if(R.pend.some(p=>!p||(p.t==='sk'?!SK[p.id]:p.t==='acc'?!(GEAR[p.id]&&GEAR[p.id].s==='acc'):p.t==='wp'?!(GEAR[p.id]&&GEAR[p.id].s==='wp'&&int(p.up|0,0,N.upMax)):true))) return false;
      if(R.gv.some(g=>!g||!GEAR[g.g]||GEAR[g.g].s!=='wp'||!ORIGIN[g.o]||!int(g.f,1,N.floors))) return false;
      if(!R.fl||typeof R.fl!=='object'||!R.use||typeof R.use!=='object') return false; if(!str(R.end)||(R.end&&!END[R.end])||!str(R.cause)) return false;
      if(!['patron','grave','door','event','result','fight','reward','swap','rest','shop','trial','gate','end'].includes(R.phase)) return false;
      if(R.phase==='patron'&&!(R.floor===0&&R.pts.length)) return false; if(R.phase!=='patron'&&!int(R.floor,1,N.floors)) return false;
      if(R.phase==='grave'&&!R.gv[R.gi]) return false;
      const okD=d=>d&&(d.k==='nook'||(d.k==='ev'?!!EV[d.id]:d.k==='q'?!!(d.r&&(d.r.k==='tre'||(d.r.k==='ev'?EV[d.r.id]:d.r.k==='amb'&&MOB[d.r.id]))):(d.k==='fight'||d.k==='elite'||d.k==='trial')&&!!MOB[d.id]));
      if(R.phase==='door'&&!(arr(R.doors)&&R.doors.length&&R.doors.length<=4&&R.doors.every(okD))) return false;
      if((R.phase==='event'||R.phase==='result')&&!EV[R.ev]) return false; if(R.phase==='result'&&!(R.res&&EV[R.ev].o[R.res.i]&&(R.res.done||EV[R.ev].o[R.res.i].chk))) return false;
      if(R.phase==='fight'){ const F=R.F; if(!(F&&MOB[F.m]&&KIND[F.k]&&Number.isFinite(F.hp)&&Number.isFinite(F.max)&&F.max>0&&Number.isFinite(F.atk)&&arr(F.log)&&F.log.length<=12&&int(F.i,0,1e5)&&int(F.t,1,1e5)&&int(F.ph,1,3)&&!F.over)) return false; for(const k of ['stun','weak','vuln','dotT','sure','ward','bind','rage','def','sku','big','potu','crits','cu','stolen','mo','fins','ln']) if(!int(F[k]|0,0,1e5)) return false; if(F.log.some(l=>!arr(l)||!str(l[0])||!str(l[1]))) return false; }
      const okO=o=>o&&(o.t==='ab'?!!AB[o.k]:o.t==='sk'?!!SK[o.id]:o.t==='trait'?!!TRAIT[o.id]:o.t==='skup'?int(o.i,0,N.skMax-1):o.t==='gear'&&!!GEAR[o.id]);
      if(R.phase==='reward'&&!(arr(R.opts)&&R.opts.length<=4&&R.opts.every(okO))) return false;
      if(R.phase==='shop'&&!(arr(R.shop)&&R.shop.length<=12&&R.shop.every(o=>o&&(['pot','en','forge','cure'].includes(o.t)||okO(o))))) return false;
      if(R.phase==='rest'&&!(R.rest&&typeof R.rest==='object')) return false;
      if(R.phase==='swap'&&!R.pend.length) return false; if(R.phase==='trial'&&!(R.tr&&MOB[R.tr.mob])) return false; if(R.tr&&!MOB[R.tr.mob]) return false;
      if(R.phase==='gate'&&!(R.gate&&(R.gate.st==='way'||(R.gate.st==='boon'&&arr(R.gate.opts)&&R.gate.opts.length&&R.gate.opts.every(k=>GATE[k]))))) return false;
      if(R.after&&!(typeof R.after==='object'&&['fight','shop','shop2','reward','gate'].includes(R.after.k)&&(R.after.k!=='fight'||MOB[R.after.id]))) return false;
      maxHp(R); maxEn(R); return true; }catch(e){ return false; } };
  return {N,AB,ABK,GRADE,KIND,IK,ZONE,ORIGIN,EV,MOB,GEAR,SK,TRAIT,WOUND,PATRON,PSAY,CO,END,ENDC,FEAT,GATE,EPI,
    rnd,josa,mod,zOf,fiOf,abText,passive,maxHp,maxEn,fmt,wounds,skU,wtK,odds,chkMod,advOf,newRun,patronPick,doorInfo,go,graveAct,optNo,optList,forceCost,canForce,canReroll,choose,reroll,force,accept,cont,swap,
    take,rerollReward,restList,rest,priceOf,buyNo,buy,leave,trialGo,intent,pdmg,atkDmg,skDmg,critAt,critP,allocBase,allocDef,allocOk,allocLeft,reso,skillNo,canTalk,canFlee,talkDc,act,gatePick,gateGo,mkGrave,epitaph,score,payout,featNew,originOk,okRun};
})();
if(typeof module!=='undefined') module.exports=MD;
