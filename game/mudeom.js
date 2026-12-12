/* 전사의 무덤의 셈(MD · r7): 텍스트 위주의 혼자 하는 한 판. 기원 선택 → 층마다 사건(어빌리티 판정) · 전투(적의 다음 행동을 보고 대응) → 보상 → 성좌의 시련 → 보스.
   화면을 그리지 않는다(화면은 ui/screens/mudeom.js). 자료 표(기원 · 사건 · 적 · 무구 · 스킬 · 시련)는 game/mudeom-data.js가 채운다 — 밸런스와 글은 그 파일과 여기의 숫자 표 N만 고친다.
   난수는 판의 씨앗(R.rs)으로 돌아 대전 셈 난수를 건드리지 않는다. node로도 읽힌다(tools/mudeom_check.js).
   판정: 주사위 둘 + 보정치 ≥ 난이도. 6·6은 대성공, 1·1은 대실패. 기력 1로 굴리기 전에 +2 하거나 실패한 뒤 다시 굴린다.
   판의 단계(R.phase): grave 내 묘비 · door 문 선택 · event 사건 · result 판정 결과 · fight 전투 · reward 보상 · swap 칸이 차서 바꾸기 · rest 휴식처 · shop 상인 · trial 시련 제안 · end 끝 */
const MD=(()=>{ 'use strict';
  const N={floors:10,
    plan:['event','fight','event','pick','rest','event','fight','trial','late','boss'],   /* 층마다 무엇이 있나(1층부터) */
    hp:[200,15], en:[3,2,2],            /* 체력 = 200 + 내구 × 15 · 기력 = 3 + 정신 보정치 × 2(최소 2) */
    push:2, failUp:2, hurtCap:25,       /* 기력으로 +2 · 실패하면 다음 판정 +1(최대 +2) · 판정 실패 한 번에 잃는 체력은 최대의 25%까지 */
    sk:3, acc:2, upMax:3, upCost:[30,45,60], upAtk:3,
    pot:{heal:35,max:3,start:1}, rest:{heal:35}, skip:15, abUp:2, abMax:20,
    w:{fight:[18,26],elite:[32,42],trial:[36,46],start:20},
    scale:.06,                          /* 층이 깊을수록 적 체력 · 피해가 층마다 이만큼 는다(2층 기준) */
    flee:{fight:8,elite:10},
    price:{pot:25,gear:[40,70,110],sk:50,ab:65,en:20},
    grave:{keep:12,use:3,w:25}, pay:{floor:6,clear:60,trial:15},
    intent:{hit:1,heavy:1.9,multi:.45,guard:.5,drain:.8,curse:.6,wait:0,burst:2.4} };
  const AB={str:['근력','상당한 완력','공격으로 주는 피해 +8%'],con:['내구','강인한 육체','받는 피해 -8%'],agi:['민첩','날랜 몸놀림','공격 주사위 9 이상이면 치명'],
    int:['지능','밝은 머리','스킬로 주는 피해 +10%'],wil:['정신','굳은 심지','기력 최대 +1'],cha:['매력','사람을 끄는 말씨','상인의 값 -10%']};
  const ABK=Object.keys(AB), GRADE=['공설','고화','서사','전설','신화'];
  const KIND={chk:'판정',deal:'거래',npc:'만남',trap:'함정',grave:'전승',fight:'전투',elite:'정예 전투',rest:'휴식처'};
  const ORIGIN={},EV={},MOB={},GEAR={},SK={},TRIAL={},EPI=[];
  /* 난수(판마다의 씨앗) */
  const rnd=R=>{ let t=(R.rs=(R.rs+0x6D2B79F5)>>>0); t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
  const ri=(R,a,b)=>a+Math.floor(rnd(R)*(b-a+1)), pick=(R,L)=>L[Math.floor(rnd(R)*L.length)], d6=R=>1+Math.floor(rnd(R)*6);
  const wpick=(R,L,wf)=>{ let s=0; for(const x of L) s+=wf(x); let v=rnd(R)*s; for(const x of L){ v-=wf(x); if(v<0) return x; } return L[L.length-1]; };
  /* 조사: josa('검','을/를') → '을' */
  const josa=(w,p)=>{ const a=p.split('/'),s=String(w==null?'':w).replace(/[^가-힣0-9A-Za-z]+$/,''),c=s.charCodeAt(s.length-1); let j=0;
    if(c>=0xAC00&&c<=0xD7A3) j=(c-0xAC00)%28; else if(/[013678LMNRlmnr]$/.test(s)) j=(/[1378Ll]$/.test(s)?8:1);
    if(a[0]==='으로') return j&&j!==8?a[0]:a[1]; return j?a[0]:a[1]; };
  /* 어빌리티 */
  const mod=v=>v<=6?-1:v<=11?0:v<=15?1:v<=19?2:3;
  const abText=(R,k)=>{ const m=mod(R.ab[k]); return AB[k][0]+' '+R.ab[k]+'('+(m>=0?'+':'')+m+')'; };
  /* 가진 것에서 오는 효과를 모은다: 장신구 · 가호 · 무구 · 보정치 +2 이상의 특성 */
  const passive=R=>{ const P={hp:0,dr:0,dmg:0,skd:0,crit:0,en:0,disc:0,wgain:0,regen:0,chk:{}};
    const add=e=>{ if(!e) return; for(const k in e){ if(k==='chk'){ for(const a in e.chk) P.chk[a]=(P.chk[a]||0)+e.chk[a]; } else if(k in P) P[k]+=e[k]; } };
    for(const id of R.acc) add(GEAR[id]&&GEAR[id].e); for(const id of R.boon) add(GEAR[id]&&GEAR[id].e); add(GEAR[R.wp.id]&&GEAR[R.wp.id].e);
    if(mod(R.ab.str)>=2) P.dmg+=8; if(mod(R.ab.con)>=2) P.dr+=8; if(mod(R.ab.agi)>=2) P.crit+=1; if(mod(R.ab.int)>=2) P.skd+=10; if(mod(R.ab.wil)>=2) P.en+=1; if(mod(R.ab.cha)>=2) P.disc+=10;
    P.disc+=Math.max(0,mod(R.ab.cha))*5; return P; };
  const maxHp=R=>N.hp[0]+R.ab.con*N.hp[1]+(R.maxUp|0)+passive(R).hp;
  const maxEn=R=>Math.max(N.en[2],N.en[0]+mod(R.ab.wil)*N.en[1])+passive(R).en;
  const clamp=R=>{ R.hp=Math.max(0,Math.min(maxHp(R),Math.round(R.hp))); R.en=Math.max(0,Math.min(maxEn(R),R.en|0)); R.w=Math.max(0,Math.round(R.w)); };
  const say=(R,k,t)=>{ R.log.push([k,String(t)]); if(R.log.length>40) R.log.splice(0,R.log.length-40); };
  const fmt=(R,s)=>String(s).replace(/\{(o|w)(?:\|([^}]+))?\}/g,(m,k,j)=>{ const v=k==='o'?ORIGIN[R.o].n:"'"+GEAR[R.wp.id].n+"'"; return v+(j?josa(v,j):''); });
  /* 판정: 확률과 굴리기. 화면의 %와 셈이 이 함수 하나를 쓴다 */
  const chkMod=(R,ab,push)=>mod(R.ab[ab])+(passive(R).chk[ab]||0)+(R.bonus|0)+(push?N.push:0)-(R.en<=0?1:0);
  const odds=(R,ab,dc,push)=>{ const m=chkMod(R,ab,push); let ok=0; for(let a=1;a<=6;a++) for(let b=1;b<=6;b++){ if(a+b===12||(a+b!==2&&a+b+m>=dc)) ok++; } return {p:Math.round(100*ok/36),m,need:dc-m}; };
  const rollChk=(R,ab,dc,push)=>{ const a=d6(R),b=d6(R),m=chkMod(R,ab,push),crit=a+b===12,fum=a+b===2; return {d:[a,b],m,tot:a+b+m,dc,ab,ok:crit||(!fum&&a+b+m>=dc),crit,fum}; };
  /* 가진 것 주고받기 */
  const owned=(R,id)=>R.wp.id===id||R.acc.includes(id)||R.boon.includes(id);
  const gearPool=(R,gmax,slot)=>Object.keys(GEAR).filter(id=>{ const g=GEAR[id]; return !g.x&&g.g<=gmax&&!owned(R,id)&&(!slot||g.s===slot); });
  const skPool=R=>Object.keys(SK).filter(id=>!SK[id].x&&!R.sk.some(s=>s.id===id));
  const give=(R,t,id,up)=>{   /* 받는다. 칸이 차면 바꿀 것으로 미뤄 둔다(R.pend). 돌려주는 글 = 화면에 띄울 한 줄 */
    if(t==='gear'){ const g=GEAR[id]; if(!g) return ''; if(!R.seen.includes(id)) R.seen.push(id);
      if(g.s==='wp'){ R.wp={id,up:Math.max(0,Math.min(N.upMax,up|0))}; clamp(R); return "무구 '"+g.n+"'"+(R.wp.up?' +'+R.wp.up:''); }
      if(g.s==='boon'){ if(!R.boon.includes(id)) R.boon.push(id); return "가호 '"+g.n+"'"; }
      if(R.acc.length<N.acc){ R.acc.push(id); return "장신구 '"+g.n+"'"; } R.pend.push({t:'acc',id}); return "장신구 '"+g.n+"'(칸이 찼다)"; }
    if(t==='sk'){ const s=SK[id]; if(!s||R.sk.some(x=>x.id===id)) return ''; if(R.sk.length<N.sk){ R.sk.push({id,n:s.u}); return "스킬 '"+s.n+"'"; } R.pend.push({t:'sk',id}); return "스킬 '"+s.n+"'(칸이 찼다)"; }
    return ''; };
  const heal=(R,pct)=>{ const h0=R.hp; R.hp+=maxHp(R)*pct/100; clamp(R); return R.hp-h0; };
  /* 사건의 효과를 적용하고 화면에 띄울 줄들을 돌려준다. 사건만으로는 죽지 않는다(체력은 1 밑으로 내려가지 않는다) */
  const applyFx=(R,e)=>{ const L=[]; if(!e) return L;
    if(e.hpp){ if(e.hpp<0){ const lose=Math.min(R.hp-1,Math.round(maxHp(R)*Math.min(N.hurtCap,-e.hpp)/100)); if(lose>0){ R.hp-=lose; L.push('체력 -'+lose); } } else { const g=heal(R,e.hpp); if(g>0) L.push('체력 +'+g); } }
    if(e.max){ R.maxUp=(R.maxUp|0)+e.max; R.hp+=Math.max(0,e.max); L.push('최대 체력 '+(e.max>0?'+':'')+e.max); }
    if(e.en){ const n0=R.en; R.en+=e.en; clamp(R); if(R.en!==n0) L.push('기력 '+(R.en>n0?'+':'')+(R.en-n0)); }
    if(e.w){ const g=e.w>0?Math.round(e.w*(1+passive(R).wgain/100)):Math.max(-R.w,e.w); R.w+=g; if(g) L.push('가중치 '+(g>0?'+':'')+g); }
    if(e.ab){ const k=e.ab[0],v0=R.ab[k]; R.ab[k]=Math.max(3,Math.min(N.abMax,v0+e.ab[1])); if(R.ab[k]!==v0) L.push(AB[k][0]+' '+(R.ab[k]>v0?'+':'')+(R.ab[k]-v0)); }
    if(e.pot){ const p0=R.pot; R.pot=Math.max(0,Math.min(N.pot.max,R.pot+e.pot)); if(R.pot!==p0) L.push('물약 '+(R.pot>p0?'+':'')+(R.pot-p0)); }
    if(e.up&&R.wp.up<N.upMax){ R.wp.up++; L.push("'"+GEAR[R.wp.id].n+"' 강화 +"+R.wp.up); }
    if(e.gear){ const t=give(R,'gear',e.gear,e.gup|0); if(t) L.push(t); }
    if(e.rgear!=null){ const P=gearPool(R,e.rgear,e.slot); if(P.length){ const t=give(R,'gear',pick(R,P)); if(t) L.push(t); } else { R.w+=N.skip; L.push('가중치 +'+N.skip); } }
    if(e.sk){ const t=give(R,'sk',e.sk); if(t) L.push(t); }
    if(e.rsk){ const P=skPool(R); if(P.length){ const t=give(R,'sk',pick(R,P)); if(t) L.push(t); } }
    if(e.refill){ for(const s of R.sk) s.n=SK[s.id].u; L.push('스킬 횟수 회복'); }
    if(e.flag) R.fl[e.flag]=1;
    if(e.bonus){ R.bonus=Math.max(0,Math.min(N.failUp,(R.bonus|0)+e.bonus)); }
    clamp(R); return L; };

  /* ── 한 판 ── */
  const newRun=(M,origin,seed)=>{ M=M||{}; const O=ORIGIN[origin]||ORIGIN[Object.keys(ORIGIN)[0]],o=ORIGIN[origin]?origin:Object.keys(ORIGIN)[0];
    const R={v:1,seed:seed>>>0,rs:seed>>>0,o,ab:Object.assign({},O.ab),hp:1,en:0,w:N.w.start,maxUp:0,wp:{id:O.wp,up:0},acc:[],boon:[],sk:O.sk.map(id=>({id,n:SK[id].u})),pot:N.pot.start,
      floor:0,phase:'door',fl:{},used:[],bonus:0,use:{},log:[],seen:[O.wp],kills:0,chk:0,chkOk:0,pend:[],after:null,doors:null,ev:null,res:null,F:null,opts:null,shop:null,tr:null,gv:[],gi:-1,gtook:[],done:false,cause:''};
    const old=Array.isArray(M.recent)?M.recent:[]; R.old=old.filter(id=>EV[id]).slice(0,60);   /* 최근 두 판에 본 사건(덜 나온다) */
    if(Array.isArray(M.graves)) for(const g of M.graves){ if(R.gv.length>=N.grave.use) break; if(g&&!g.u&&!g.c&&g.f>=2&&g.f<=N.floors&&GEAR[g.g]&&ORIGIN[g.o]&&!R.gv.some(x=>x.f===g.f)) R.gv.push({f:g.f,o:g.o,g:g.g,up:g.up|0,by:g.by||'',s:g.s>>>0}); }
    R.hp=maxHp(R); R.en=maxEn(R); say(R,'sys',"' 이방인이 전사의 무덤에 들어섭니다. '"); next(R); return R; };
  const mobFor=(R,kind)=>{ const L=Object.keys(MOB).filter(id=>MOB[id].k===kind&&(!MOB[id].f||(R.floor>=MOB[id].f[0]&&R.floor<=MOB[id].f[1]))); return L.length?pick(R,L):Object.keys(MOB).find(id=>MOB[id].k===kind); };
  const evOk=(R,id)=>{ const e=EV[id]; if(!e||R.used.includes(id)) return false; if(e.org&&e.org!==R.o) return false; if(e.f&&(R.floor<e.f[0]||R.floor>e.f[1])) return false; if(e.need&&e.need.fl&&!R.fl[e.need.fl]) return false; if(e.need&&e.need.nofl&&R.fl[e.need.nofl]) return false; return true; };
  const evPick=(R,n)=>{ const L=Object.keys(EV).filter(id=>evOk(R,id)),out=[]; while(out.length<n&&L.length){ const id=wpick(R,L,x=>(EV[x].w||10)*(EV[x].org?2.5:1)*(R.old.includes(x)?.5:1)); out.push(id); L.splice(L.indexOf(id),1); } return out; };
  /* 그 층에 들어선다 */
  const enter=R=>{ const plan=N.plan[R.floor-1]; R.doors=null; R.ev=null; R.res=null; R.opts=null; R.shop=null; R.after=null;
    const gi=R.gv.findIndex(g=>g.f===R.floor&&!g.seen); if(gi>=0){ R.gi=gi; R.phase='grave'; say(R,'ev',R.floor+'층 · 누군가의 묘비'); return; }
    if(plan==='event'){ const L=evPick(R,2); R.doors=L.map(id=>({k:'ev',id})); if(!R.doors.length) R.doors=[{k:'rest'}]; R.phase='door'; }
    else if(plan==='fight') startFight(R,mobFor(R,'fight'),'fight');
    else if(plan==='pick'){ R.doors=[{k:'fight',id:mobFor(R,'fight')},{k:'elite',id:mobFor(R,'elite')}]; R.phase='door'; }
    else if(plan==='rest'){ R.phase='rest'; R.restShop=1; say(R,'ev',R.floor+'층 · 휴식처'); }
    else if(plan==='trial') offerTrial(R);
    else if(plan==='late'){ const L=evPick(R,1); R.doors=L.map(id=>({k:'ev',id})).concat([{k:'rest'}]); R.phase='door'; }
    else if(plan==='boss') startFight(R,mobFor(R,'boss'),'boss'); };
  const next=R=>{ if(R.floor>=N.floors){ R.done=true; R.phase='end'; return; } R.floor++; enter(R); };
  /* 미뤄 둔 일을 차례로: 칸이 차서 바꿀 것 → 사건이 부른 전투 · 상인 → 다음 층 */
  const proceed=R=>{ if(R.pend.length){ R.phase='swap'; return; } const a=R.after; R.after=null;
    if(a&&a.k==='fight') return startFight(R,a.id,a.kind||'fight',a.ev);
    if(a&&a.k==='shop'){ R.shop=mkShop(R); R.phase='shop'; return; } if(a&&a.k==='reward'){ R.opts=offer(R,a.g|0); R.phase='reward'; return; } next(R); };
  const go=(R,i)=>{ if(R.phase!=='door'||!R.doors||!R.doors[i]) return false; const d=R.doors[i]; R.doors=null;
    if(d.k==='ev'){ R.ev=d.id; R.used.push(d.id); R.phase='event'; say(R,'ev',R.floor+'층 · '+EV[d.id].n); say(R,'t',fmt(R,EV[d.id].t)); }
    else if(d.k==='rest'){ R.phase='rest'; R.restShop=0; say(R,'ev',R.floor+'층 · 휴식처'); }
    else startFight(R,d.id,d.k); return true; };
  /* 묘비: 지난 전사의 유품 */
  const graveAct=(R,a)=>{ if(R.phase!=='grave') return false; const g=R.gv[R.gi]; if(!g) return false; g.seen=1; let t='';
    if(a==='take'){ t=give(R,'gear',g.g,Math.max(0,g.up-1)); R.gtook.push(g.s); say(R,'ok','유품을 잇는다. '+t); }
    else if(a==='w'){ R.w+=N.grave.w; say(R,'ok','묘비 밑의 가중치를 거둔다. 가중치 +'+N.grave.w); }
    else { R.en=Math.min(maxEn(R),R.en+1); R.bonus=Math.min(N.failUp,(R.bonus|0)+1); say(R,'ok','묵념한다. 기력 +1 · 다음 판정 +1'); }
    R.gi=-1; enter(R); return true; };
  /* 사건 */
  const optNo=(R,o)=>{ const n=o.need; if(!n) return ''; if(n.w&&R.w<n.w) return '가중치 '+n.w+' 필요'; if(n.ab&&R.ab[n.ab[0]]<n.ab[1]) return AB[n.ab[0]][0]+' '+n.ab[1]+' 이상 필요'; if(n.pot&&R.pot<n.pot) return '물약 필요'; if(n.en&&R.en<n.en) return '기력 '+n.en+' 필요';
    if(n.tag&&!(GEAR[R.wp.id].t||[]).includes(n.tag)) return '#'+n.tag+' 무구 필요'; if(n.fl&&!R.fl[n.fl]) return '조건이 맞지 않는다'; return ''; };
  const finishRes=R=>{ const e=EV[R.ev],o=e.o[R.res.i],r=R.res,br=o.chk?(r.ok?o.ok:o.no):o; let fx=Object.assign({},br.e||{});
    if(o.chk){ if(r.crit) fx.w=(fx.w||0)+15; if(r.fum) fx.hpp=Math.min(fx.hpp||0,0)-8; }
    r.t=fmt(R,br.t||''); r.fx=applyFx(R,fx); r.done=true;
    if(o.chk){ R.chk++; if(r.ok){ R.chkOk++; R.bonus=0; } else R.bonus=Math.min(N.failUp,(R.bonus|0)+1); }
    if(r.t) say(R,o.chk?(r.ok?'ok':'no'):'t',r.t); if(r.fx.length) say(R,'fx',r.fx.join(' · '));
    if(fx.fight) R.after={k:'fight',id:fx.fight,kind:MOB[fx.fight].k==='elite'?'elite':'fight',ev:1}; };
  const choose=(R,i,push)=>{ if(R.phase!=='event'||!EV[R.ev]) return false; const o=EV[R.ev].o[i]; if(!o||optNo(R,o)) return false; push=!!push&&!!o.chk&&R.en>0;
    if(o.need&&o.need.w) R.w-=o.need.w; if(o.need&&o.need.pot) R.pot-=o.need.pot; if(o.need&&o.need.en) R.en-=o.need.en;
    say(R,'pick','▸ '+o.l);
    if(o.chk){ R.use[o.chk[0]]=(R.use[o.chk[0]]|0)+1; const r=rollChk(R,o.chk[0],o.chk[1],push); if(push) R.en--; R.res=Object.assign({i,push,re:false,done:false},r);
      if(r.ok||R.en<=0) finishRes(R); }
    else { R.res={i,done:false}; finishRes(R); }
    R.phase='result'; return true; };
  const reroll=R=>{ if(R.phase!=='result'||!R.res||R.res.done||R.res.re||R.en<=0) return false; const o=EV[R.ev].o[R.res.i]; R.en--; const r=rollChk(R,o.chk[0],o.chk[1],R.res.push); Object.assign(R.res,r,{re:true}); finishRes(R); return true; };
  const accept=R=>{ if(R.phase!=='result'||!R.res||R.res.done) return false; finishRes(R); return true; };
  const cont=R=>{ if(R.phase!=='result'||!R.res||!R.res.done) return false; R.res=null; R.ev=null; proceed(R); return true; };
  /* 칸이 차서 바꾸기: i = 버릴 칸(−1이면 새것을 버리고 가중치를 받는다) */
  const swap=(R,i)=>{ if(R.phase!=='swap'||!R.pend.length) return false; const p=R.pend.shift();
    if(i<0){ R.w+=N.skip; say(R,'fx','버린다. 가중치 +'+N.skip); }
    else if(p.t==='sk'){ if(!R.sk[i]) { R.pend.unshift(p); return false; } R.sk[i]={id:p.id,n:SK[p.id].u}; say(R,'fx',"스킬 '"+SK[p.id].n+"'을 익힌다"); }
    else { if(!R.acc[i]){ R.pend.unshift(p); return false; } R.acc[i]=p.id; say(R,'fx',"장신구 '"+GEAR[p.id].n+"'을 찬다"); clamp(R); }
    if(R.after&&R.after.k==='shop2'&&!R.pend.length){ R.after=null; R.phase='shop'; return true; }   /* 상인에서 산 것이면 상인으로 돌아온다 */
    proceed(R); return true; };
  /* 보상: 무구 · 스킬 · 어빌리티 가운데 하나 */
  const offer=(R,g)=>{ const L=[],gmax=Math.min(2,g+(R.floor>=6?1:0)),GP=gearPool(R,gmax),SP=skPool(R);
    if(GP.length){ const hi=GP.filter(id=>GEAR[id].g===gmax); L.push({t:'gear',id:pick(R,hi.length&&rnd(R)<.6?hi:GP)}); } if(SP.length) L.push({t:'sk',id:pick(R,SP)});
    const A=ABK.filter(k=>R.ab[k]<N.abMax); if(A.length) L.push({t:'ab',k:pick(R,A)}); if(L.length<3&&GP.length>1){ const id=pick(R,GP.filter(x=>x!==L[0].id)); if(id) L.push({t:'gear',id}); } return L; };
  const take=(R,i)=>{ if(R.phase!=='reward'||!R.opts) return false; const o=R.opts[i]; R.opts=null;
    if(!o){ R.w+=N.skip; say(R,'fx','보상을 건너뛴다. 가중치 +'+N.skip); }
    else if(o.t==='ab'){ say(R,'fx',applyFx(R,{ab:[o.k,N.abUp]}).join(' · ')); }
    else { const t=give(R,o.t,o.id); if(t) say(R,'fx',t+' 획득'); }
    clamp(R); proceed(R); return true; };
  /* 휴식처 · 상인 */
  const rest=(R,a)=>{ if(R.phase!=='rest') return false;
    if(a==='forge'){ const c=N.upCost[R.wp.up]; if(R.wp.up>=N.upMax||R.w<c) return false; R.w-=c; R.wp.up++; say(R,'fx',"'"+GEAR[R.wp.id].n+"'을 벼린다. 강화 +"+R.wp.up); }
    else { const g=heal(R,N.rest.heal); for(const s of R.sk) s.n=Math.min(SK[s.id].u,s.n+1); R.en=Math.min(maxEn(R),R.en+1); say(R,'fx','쉰다. 체력 +'+g+' · 스킬 횟수 +1 · 기력 +1'); }
    R.after=R.restShop?{k:'shop'}:null; R.restShop=0; proceed(R); return true; };
  const priceOf=(R,it)=>{ const p=it.t==='gear'?N.price.gear[GEAR[it.id].g]:N.price[it.t]; return Math.max(1,Math.round(p*(1-Math.min(40,passive(R).disc)/100))); };
  const mkShop=R=>{ const L=[{t:'pot'}],GP=gearPool(R,1),SP=skPool(R); if(GP.length){ const a=pick(R,GP); L.push({t:'gear',id:a}); const G2=gearPool(R,2).filter(x=>x!==a&&GEAR[x].g===2); if(G2.length) L.push({t:'gear',id:pick(R,G2)}); }
    if(SP.length) L.push({t:'sk',id:pick(R,SP)}); L.push({t:'ab',k:pick(R,ABK)}); L.push({t:'en'}); return L; };
  const buy=(R,i)=>{ if(R.phase!=='shop'||!R.shop||!R.shop[i]||R.shop[i].sold) return false; const it=R.shop[i],p=priceOf(R,it); if(R.w<p) return false;
    if(it.t==='pot'&&R.pot>=N.pot.max) return false; if(it.t==='en'&&R.en>=maxEn(R)) return false; if(it.t==='ab'&&R.ab[it.k]>=N.abMax) return false;
    R.w-=p; it.sold=1; let t='';
    if(it.t==='pot'){ R.pot++; t='물약 +1'; } else if(it.t==='en'){ R.en=maxEn(R); t='기력을 모두 채운다'; } else if(it.t==='ab') t=applyFx(R,{ab:[it.k,N.abUp]}).join(' · '); else t=give(R,it.t,it.id);
    say(R,'fx','산다. '+t+' (가중치 -'+p+')'); if(R.pend.length){ R.after={k:'shop2'}; R.phase='swap'; } return true; };
  const leave=R=>{ if(R.phase!=='shop') return false; R.shop=null; next(R); return true; };

  /* ── 성좌의 시련(8층): 이 판에서 많이 쓴 어빌리티를 본 성좌가 조건을 건다 ── */
  const offerTrial=R=>{ let top=ORIGIN[R.o].main,n=-1; for(const k of ABK) if((R.use[k]|0)>n){ n=R.use[k]|0; top=k; } if(n<=0) top=ORIGIN[R.o].main;
    const id=Object.keys(TRIAL).find(t=>TRIAL[t].ab.includes(top))||Object.keys(TRIAL)[0]; R.tr={id,on:0,ok:null,mob:mobFor(R,'trial')}; R.phase='trial';
    say(R,'ev',R.floor+'층 · 위업 재현'); say(R,'sys',"' "+TRIAL[id].by+josa(TRIAL[id].by,'이/가')+" 이방인에게 위업 재현의 시련을 부과합니다. '"); };
  const trialGo=(R,on)=>{ if(R.phase!=='trial'||!R.tr) return false; R.tr.on=on?1:0; say(R,'pick',on?'▸ 시련을 받는다':'▸ 시련 없이 맞선다'); startFight(R,R.tr.mob,'trial'); return true; };
  const trialOk=(R,F)=>{ const T=TRIAL[R.tr.id]; return T.c==='turns'?F.t-1<=T.v:T.c==='lost'?F.lost<=maxHp(R)*T.v/100:T.c==='nodef'?F.def===0:false; };

  /* ── 전투 ── */
  const startFight=(R,id,kind,ev)=>{ const m=MOB[id],k=1+N.scale*Math.max(0,R.floor-2); R.F={m:id,k:kind,ev:ev?1:0,max:Math.round(m.hp*k),hp:Math.round(m.hp*k),atk:m.atk*k,i:0,t:1,ph:1,stun:0,weak:0,vuln:0,dot:0,dotT:0,emp:0,lost:0,def:0,log:[],over:''};
    R.phase='fight'; if(!R.seen.includes('m:'+id)) R.seen.push('m:'+id); say(R,'ev',R.floor+'층 · '+KIND[kind==='boss'?'fight':kind==='trial'?'elite':kind]+' · '+m.n); if(m.d) say(R,'t',m.d); };
  const intent=R=>{ const F=R.F,m=MOB[F.m],P=F.ph===2&&m.pat2?m.pat2:m.pat,it=P[F.i%P.length],k=it[0],x=N.intent[k],dr=1-Math.min(60,passive(R).dr)/100;
    const one=k==='wait'?0:Math.max(1,Math.round(F.atk*x*(F.weak>0?.7:1)*dr-Math.max(0,mod(R.ab.con))*3));
    return {k,t:it[1],d:k==='multi'?one*3:one,one,n:k==='multi'?3:1,stun:F.stun>0}; };
  const pdmg=R=>{ const g=GEAR[R.wp.id]; return (g.atk+R.wp.up*N.upAtk)*2+8+mod(R.ab[g.ab])*6; };
  const hitMob=(R,raw,L,what,pierce)=>{ const F=R.F,k=intent(R).k; let d=raw*(1+passive(R).dmg/100)*(F.vuln>0?1.3:1); if(F.emp){ d*=1+F.emp/100; F.emp=0; } if(k==='guard'&&!pierce&&!F.stun) d*=.5; d=Math.max(1,Math.round(d)); F.hp=Math.max(0,F.hp-d); L.push(['p',what+' '+d+' 피해.'+(k==='guard'&&!pierce&&!F.stun?' (막혀서 절반)':'')]); return d; };
  const act=(R,a,i)=>{ if(R.phase!=='fight'||!R.F||R.F.over) return false; const F=R.F,m=MOB[F.m],L=[],P=passive(R); let guard=false,block=0,counter=0;
    if(a==='atk'){ const x=d6(R),y=d6(R),s=x+y,crit=s>=10-P.crit,graze=s<=3; hitMob(R,pdmg(R)*(crit?1.5:graze?.5:1),L,'⚂ '+x+' + '+y+(crit?' · 치명!':graze?' · 빗맞았다.':' ·')+" '"+GEAR[R.wp.id].n+"'"+josa(GEAR[R.wp.id].n,'으로/로')); }
    else if(a==='def'){ guard=true; F.def++; R.en=Math.min(maxEn(R),R.en+1); L.push(['p','자세를 낮추고 막는다. 기력 +1']); }
    else if(a==='sk'){ const s=R.sk[i],S=s&&SK[s.id]; if(!S||s.n<=0) return false; s.n--; const e=S.e,base=(pdmg(R)+(S.ab?mod(R.ab[S.ab])*6:0))*(1+P.skd/100);
      if(e.x){ const n=e.hits||1; for(let h=0;h<n;h++) hitMob(R,base*e.x,L,"'"+S.n+"'"+(n>1?' '+(h+1)+'타':'')+' ·',e.pierce); } else L.push(['p',"'"+S.n+"'"]);
      if(e.block){ block=1; counter=e.counter||0; } if(e.guard){ guard=true; }
      if(e.stun&&F.k!=='boss'||e.stun&&rnd(R)<.5){ F.stun=e.stun; L.push(['p',m.n+josa(m.n,'이/가')+' 비틀거린다.']); } else if(e.stun) L.push(['p',m.n+josa(m.n,'은/는')+' 버틴다.']);
      if(e.heal){ const g=heal(R,e.heal); L.push(['p','체력 +'+g]); } if(e.en){ R.en=Math.min(maxEn(R),R.en+e.en); L.push(['p','기력 +'+e.en]); }
      if(e.dot){ F.dot=Math.round(base*e.dot[0]); F.dotT=e.dot[1]; } if(e.weak) F.weak=e.weak+1; if(e.vuln) F.vuln=e.vuln+1; if(e.emp) F.emp=e.emp; }
    else if(a==='pot'){ if(R.pot<=0) return false; R.pot--; const g=heal(R,N.pot.heal); L.push(['p','물약을 마신다. 체력 +'+g]); }
    else if(a==='flee'){ const dc=N.flee[F.k]; if(!dc||F.ev) return false; const r=rollChk(R,'agi',dc,false); L.push(['p','⚂ '+r.d[0]+' + '+r.d[1]+(r.m?(r.m>0?' + ':' - ')+Math.abs(r.m):'')+' = '+r.tot+' · '+(r.ok?'몸을 빼낸다.':'길이 막혔다.')]); if(r.ok){ F.over='fled'; F.log=F.log.concat(L).slice(-10); return fightEnd(R); } }
    else return false;
    if(F.hp>0&&F.dotT>0){ F.hp=Math.max(0,F.hp-F.dot); F.dotT--; L.push(['p','상처가 벌어진다. '+F.dot+' 피해.']); }
    if(F.hp<=0){ F.over='win'; L.push(['w',m.n+josa(m.n,'이/가')+' 쓰러진다.']); F.log=F.log.concat(L).slice(-10); return fightEnd(R); }
    /* 적의 차례 */
    const it=intent(R);
    if(F.stun>0){ F.stun--; L.push(['m',m.n+josa(m.n,'은/는')+' 움직이지 못한다.']); }
    else { if(it.k==='wait') L.push(['m',it.t+'.']);
      else if(block){ L.push(['m',it.t+'. 완전히 막아 낸다.']); if(counter) hitMob(R,pdmg(R)*counter,L,'되받아친다 ·',1); }
      else { let tot=0; for(let h=0;h<it.n;h++) tot+=Math.max(1,Math.round(it.one*(guard?.5:1))); R.hp-=tot; F.lost+=tot; L.push(['m',it.t+'. '+tot+' 피해'+(guard?'(막아서 절반)':'')+'.']);
        if(it.k==='drain'){ const g=Math.round(tot*.8); F.hp=Math.min(F.max,F.hp+g); L.push(['m',m.n+josa(m.n,'이/가')+' 체력을 '+g+' 되찾는다.']); }
        if(it.k==='curse'&&R.en>0){ R.en--; L.push(['m','기력 -1']); } }
      F.i++; }
    if(F.weak>0) F.weak--; if(F.vuln>0) F.vuln--;
    if(F.hp<=0){ F.over='win'; L.push(['w',m.n+josa(m.n,'이/가')+' 쓰러진다.']); }
    else if(R.hp<=0){ R.hp=0; F.over='lose'; L.push(['l','이방인이 쓰러진다.']); }
    else if(m.pat2&&F.ph===1&&F.hp<=F.max/2){ F.ph=2; F.i=0; L.push(['m',m.p2||m.n+josa(m.n,'이/가')+' 달라진다.']); }
    F.t++; F.log=F.log.concat(L).slice(-10); if(F.over) return fightEnd(R); return true; };
  const fightEnd=R=>{ const F=R.F,m=MOB[F.m]; for(const l of F.log.slice(-3)) say(R,l[0]==='p'?'fight':l[0]==='w'?'ok':l[0]==='l'?'no':'fight',l[1]);
    if(F.over==='lose'){ R.cause=F.m; R.phase='end'; R.done=false; if(R.tr&&F.k==='trial'&&R.tr.on) R.tr.ok=false; return true; }
    if(F.over==='fled'){ R.F=null; say(R,'fx','전투에서 벗어났다.'); next(R); return true; }
    R.kills++; const wr=N.w[F.k==='boss'?'trial':F.k]||N.w.fight,g=Math.round(ri(R,wr[0],wr[1])*(1+passive(R).wgain/100)); R.w+=g; const P=passive(R); let t='가중치 +'+g;
    if(P.regen){ const h=heal(R,P.regen); if(h) t+=' · 체력 +'+h; }
    if(F.k==='elite'||F.k==='trial'){ for(const s of R.sk) s.n=SK[s.id].u; t+=' · 스킬 횟수 회복'; } say(R,'fx',t);
    if(F.k==='trial'&&R.tr&&R.tr.on){ const T=TRIAL[R.tr.id]; R.tr.ok=trialOk(R,F);
      if(R.tr.ok){ say(R,'sys',"' "+T.by+josa(T.by,'이/가')+" 이방인의 위업을 인정합니다. '"); const x=give(R,'gear',T.gift); if(x) say(R,'fx',x+' 획득'); }
      else { R.en=Math.max(0,R.en-2); say(R,'sys',"' "+T.by+josa(T.by,'이/가')+" 잠시 눈을 감습니다. '"); say(R,'fx','기력 -2'); } }
    const kind=F.k; R.F=null; clamp(R);
    if(kind==='boss'){ R.done=true; R.phase='end'; say(R,'sys',"' 무덤이 이방인의 이름을 묻지 않습니다. '"); return true; }
    R.after={k:'reward',g:kind==='fight'?0:1}; proceed(R); return true; };

  /* ── 끝: 묘비와 보상 ── */
  const mkGrave=R=>({o:R.o,f:Math.max(1,R.floor),by:R.cause||'',g:R.wp.id,up:R.wp.up|0,s:R.seed>>>0,c:R.done?1:0,k:R.kills|0,u:0});
  const epitaph=g=>{ if(!g||!ORIGIN[g.o]) return ''; if(g.c) return '이방인, 무덤의 끝에 닿다. 기억하는 자는 없다. 무덤만 안다.'; const m=MOB[g.by],L=EPI.length?EPI:['{f}층에서 쓰러지다.'];
    return L[(g.s>>>0)%L.length].replace('{f}',g.f).replace('{m}',m?m.n:'무언가').replace('{w}',GEAR[g.g]?"'"+GEAR[g.g].n+"'":'빈손').replace('{o}',ORIGIN[g.o].n); };
  const payout=R=>({coin:Math.max(0,(R.done?N.floors:R.floor-1))*N.pay.floor+(R.done?N.pay.clear:0)+(R.tr&&R.tr.ok?N.pay.trial:0)});
  /* 저장에서 읽은 판이 온전한가(깨졌으면 버린다) */
  const okRun=R=>{ try{ const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
      if(!R||typeof R!=='object'||R.v!==1||!ORIGIN[R.o]||!int(R.floor,1,N.floors)||!Number.isFinite(R.rs)||!Number.isFinite(R.seed)) return false;
      if(!R.ab||ABK.some(k=>!int(R.ab[k],1,N.abMax))) return false; if(!Number.isFinite(R.hp)||R.hp<0||!int(R.en,0,99)||!Number.isFinite(R.w)||R.w<0||R.w>1e6||!int(R.pot,0,N.pot.max)||!int(R.maxUp|0,-500,2000)) return false;
      if(!R.wp||!GEAR[R.wp.id]||GEAR[R.wp.id].s!=='wp'||!int(R.wp.up,0,N.upMax)) return false;
      if(!Array.isArray(R.acc)||R.acc.length>N.acc||R.acc.some(id=>!GEAR[id]||GEAR[id].s!=='acc')) return false; if(!Array.isArray(R.boon)||R.boon.length>8||R.boon.some(id=>!GEAR[id]||GEAR[id].s!=='boon')) return false;
      if(!Array.isArray(R.sk)||R.sk.length>N.sk||R.sk.some(s=>!s||!SK[s.id]||!int(s.n,0,SK[s.id].u))) return false;
      for(const k of ['used','log','seen','pend','gv','gtook','old']) if(!Array.isArray(R[k])) return false; if(R.used.length>200||R.seen.length>400||R.old.length>80||R.gv.length>N.grave.use||R.gtook.length>N.grave.use) return false;
      if(R.log.length>40||R.log.some(l=>!Array.isArray(l)||typeof l[0]!=='string'||typeof l[1]!=='string'||l[1].length>400)) return false;
      if(R.pend.some(p=>!p||(p.t==='sk'?!SK[p.id]:p.t==='acc'?!GEAR[p.id]:true))) return false; if(R.gv.some(g=>!g||!GEAR[g.g]||!ORIGIN[g.o]||!int(g.f,1,N.floors))) return false;
      if(!R.fl||typeof R.fl!=='object'||!R.use||typeof R.use!=='object') return false;
      if(!['grave','door','event','result','fight','reward','swap','rest','shop','trial','end'].includes(R.phase)) return false;
      if(R.phase==='grave'&&!R.gv[R.gi]) return false; if(R.phase==='door'&&!(Array.isArray(R.doors)&&R.doors.length&&R.doors.every(d=>d&&(d.k==='rest'||(d.k==='ev'?EV[d.id]:MOB[d.id]))))) return false;
      if((R.phase==='event'||R.phase==='result')&&!EV[R.ev]) return false; if(R.phase==='result'&&!(R.res&&EV[R.ev].o[R.res.i])) return false;
      if(R.phase==='fight'&&!(R.F&&MOB[R.F.m]&&Number.isFinite(R.F.hp)&&Number.isFinite(R.F.atk)&&Array.isArray(R.F.log)&&int(R.F.i,0,1e5))) return false;
      if(R.phase==='reward'&&!(Array.isArray(R.opts)&&R.opts.every(o=>o&&(o.t==='ab'?AB[o.k]:o.t==='sk'?SK[o.id]:GEAR[o.id])))) return false;
      if(R.phase==='shop'&&!(Array.isArray(R.shop)&&R.shop.every(o=>o&&(o.t==='pot'||o.t==='en'||(o.t==='ab'?AB[o.k]:o.t==='sk'?SK[o.id]:GEAR[o.id]))))) return false;
      if(R.phase==='swap'&&!R.pend.length) return false; if((R.phase==='trial'||R.tr)&&!(R.tr&&TRIAL[R.tr.id]&&MOB[R.tr.mob])) return false;
      if(R.after&&!(typeof R.after==='object'&&['fight','shop','shop2','reward'].includes(R.after.k)&&(R.after.k!=='fight'||MOB[R.after.id]))) return false;
      maxHp(R); return true; }catch(e){ return false; } };
  return {N,AB,ABK,GRADE,KIND,ORIGIN,EV,MOB,GEAR,SK,TRIAL,EPI,rnd,josa,mod,abText,passive,maxHp,maxEn,fmt,odds,chkMod,newRun,go,graveAct,optNo,choose,reroll,accept,cont,swap,take,rest,priceOf,buy,leave,trialGo,intent,pdmg,act,mkGrave,epitaph,payout,okRun};
})();
if(typeof module!=='undefined') module.exports=MD;
