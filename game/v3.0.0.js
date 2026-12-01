"use strict";
/* ════════════════ 3.0.0 주시 — 등반에서 이방인을 지켜보는 존재들 ════════════════
   명단과 수치표는 game/juwi.js(JW). 여기에는 진행과 화면을 둔다. 등반에서만 돈다.
   1) 주시: 싸움을 이기면 조건에 맞는 존재가 알림 한 줄을 남기고 호감이 오른다(숫자에는 영향 없음)
   2) 초대: 호감이 문턱에 닿으면 초대가 온다. 받으면 그 존재의 가호 1단계 · 부름에 꼭 나온다(한 등반에 둘까지)
   3) 부름: 몇 층마다 세 존재가 가호를 내민다. 하나를 고르거나 건너뛴다. 같은 존재의 가호를 다시 받으면 단계가 오른다(3단계까지)
   4) 시련: 가끔 다음 싸움에 조건이 걸린다(실패해도 벌은 없다)  5) 반목: 초대를 받으면 맞서는 진영이 다음 싸움 상대를 굳세게 한다(이기면 증표)
   · 사람마다 따로: 표시는 TW.jw 하나에 모은다(함께 등반 주머니 BAGK에 넣는다. 이름이 다른 칸과 겹치지 않게 jw만 쓴다)
   · 손님: 방장이 twme.jw로 알려 주고(jwFix가 거른다), 손님은 twc a:'jw'로 고른 것을 보낸다(방장의 coAct가 살핀다)
   · 저장 칸 aetherJuwi = 만난 존재 기록(도감) */
const JWK='aetherJuwi';
function jwLoad(){ let d=null; try{ d=JSON.parse(localStorage.getItem(JWK)||'null'); }catch(x){} const o={seen:{},got:{}}; if(d&&typeof d==='object'){ for(const k of ['seen','got']){ const s=d[k]&&typeof d[k]==='object'?d[k]:{}; for(const id of Object.keys(s).slice(0,400)) if(JW.has(id)) o[k][id]=Math.max(0,Math.min(99999,+s[id]|0)); } } return o; }
let JWR=jwLoad(); function jwSave(){ try{ localStorage.setItem(JWK,JSON.stringify(JWR)); }catch(x){} }
if(typeof SAVEKEYS!=='undefined'&&!SAVEKEYS.includes(JWK)) SAVEKEYS.push(JWK);

/* ── 표시(TW.jw) 다듬기: 저장 · 주머니에서 읽은 것은 있는 존재만, 숫자는 범위 안에서만 ── */
function jwNew(){ return {fv:{},sp:[],g:{},last:[],live:[],inv:'',call:null,tr:null,hex:'',w:0,ev:{}}; }
function jwFixBag(B){ if(!B) return jwNew(); const s=B.jw&&typeof B.jw==='object'&&!Array.isArray(B.jw)?B.jw:{},o=jwNew(),N=(v,a,b)=>{ v=+v; return Number.isFinite(v)?Math.max(a,Math.min(b,v|0)):a; };
  const fv=s.fv&&typeof s.fv==='object'?s.fv:{}; for(const id of Object.keys(fv).slice(0,300)) if(JW.has(id)) o.fv[id]=N(fv[id],0,99);
  o.sp=(Array.isArray(s.sp)?s.sp:[]).filter(JW.has).slice(0,JW.N.sponsors); const g=s.g&&typeof s.g==='object'?s.g:{}; for(const id of Object.keys(g).slice(0,60)) if(JW.has(id)) o.g[id]=N(g[id],1,JW.N.tierMax);
  { const strs=a=>(Array.isArray(a)?a:[]).filter(x=>typeof x==='string').map(x=>x.slice(0,200)); o.last=strs(s.last).slice(0,18); o.live=strs(s.live).slice(-12); } o.inv=JW.has(s.inv)?s.inv:''; o.call=Array.isArray(s.call)&&s.call.length&&s.call.every(JW.has)?s.call.slice(0,3):null;
  const t=s.tr; o.tr=t&&typeof t==='object'&&JW.has(t.by)&&hasK(JW.TR,t.k)?{by:t.by,k:t.k}:null; o.hex=JW.F.includes(s.hex)?s.hex:''; o.w=N(s.w,0,9999); const ev=s.ev&&typeof s.ev==='object'?s.ev:{}; for(const k of ['rest','path','dup','chat']) if(ev[k]) o.ev[k]=1;
  B.jw=o; return o; }
const jwOf=()=>jwFixBag(TW);
/* 알림 한 줄: 원문 꼴(작은따옴표 한 줄 · …합니다체) */
const jwLine=(b,what)=>"'"+b.f+', '+b.t+josa(b.t,'이/가')+' '+what+".'";
const jwTrialText=k=>JW.trText(k);
/* 시련을 넘었는가(X = 끝났을 때의 셈 · S = 싸움 동안 센 것 · e = 그 사람) */
function jwTrOk(k,X,S,e){ const T=JW.N.t; switch(k){ case 'fast': return X.time<=T.trialFast; case 'safe': return X.r0-X.minR<=T.trialSafe; case 'blood': return X.minR<=.3; case 'duel': return X.cast<=3; case 'lion': return X.basic>=20; case 'myth': return S.ultN>0; case 'origin': return !!S.half; case 'leap': return X.jump>=8;
    case 'still': return X.dist<=10; case 'purge': return e.max>0&&e.hp/e.max>=.7; case 'barrage': return X.cast>=8; case 'long': return X.time>=45;
    case 'nopot': return !S.pot; case 'noult': return !S.ultN; case 'crit3': return S.crit>=3; case 'nojump': return !X.jump; case 'close': return S.close>=8; case 'far': return S.far>=8; case 'comeback': return !!S.cb; case 'heal': return S.heal>=.25; case 'move': return X.dist>=60; case 'basiconly': return !X.cast&&X.basic>0; case 'quick10': return X.time<=10; case 'full': return X.r0-X.minR<=.001; }
  const C=JW.TR[k]&&JW.TR[k][4]; return !!C&&C.every(c=>jwCmp(jwTV(c[0],S,e,X.time),c[1],c[2])); }
/* 3.4.0: 존재마다의 시련은 조건 표(JW.TR[k][4])로 잰다 */
const jwCmp=(a,op,b)=>op==='>='?a>=b:op==='<='?a<=b:op==='<'?a<b:op==='>'?a>b:false;
function jwTV(n,S,e,time){ switch(n){ case 'time': return time; case 'lost': return S.r0-S.minR; case 'minR': return S.minR; case 'endR': return e&&e.max>0?e.hp/e.max:0; case 'cast': return S.cast; case 'basic': return S.basic; case 'jump': return S.jump; case 'dist': return S.dist;
    case 'ult': return S.ultN; case 'crit': return S.crit; case 'close': return S.close; case 'far': return S.far; case 'heal': return S.heal; case 'idle': return S.idleSum||0; case 'gold': { try{ const B=twBagOf(e); return (B&&B.gold)|0; }catch(x){ return 0; } } } return 0; }
const JWTVN={time:'시간',lost:'잃은 체력',minR:'가장 낮았던 체력',endR:'지금 체력',cast:'스킬',basic:'기본 공격',jump:'점프',dist:'움직인 거리',ult:'궁극기',crit:'큰 타격',close:'붙어 싸운 시간',far:'떨어져 싸운 시간',heal:'회복',idle:'서 있던 시간',gold:'증표'};
const JWPCT=new Set(['lost','minR','endR','heal']),JWUP=new Set(['time','lost','cast','basic','jump','dist','ult','crit','close','far','heal','idle']);
/* 시련 보상(주머니 안에서 부른다). 돌려주는 것은 알림에 적을 글 */
function jwTrPay(J,k,dbl){ const T=JW.TR[k]||JW.TR.fast,m=dbl?2:1; if(T[2]==='gold'){ TW.gold=(TW.gold|0)+T[3]*m; return '증표 '+T[3]*m+'개를 얻었습니다.'; }
  if(T[2]==='atk'){ TW.atkB=(TW.atkB|0)+m; return '기본 공격이 '+m+' 올랐습니다.'; }
  if(T[2]==='pl'){ let nm=''; for(let i=0;i<m;i++){ const L=(TW.pw||[]).filter(id=>plHas(id)&&plOf(id)<PLMAX); if(!L.length) break; const id=jwPick(L); plMap()[id]=plOf(id)+1; nm=POWERS[id].name; } if(nm) return '권능 「'+nm+'」의 레벨이 올랐습니다.'; TW.gold=(TW.gold|0)+12*m; return '증표 '+12*m+'개를 얻었습니다.'; }
  if(T[2]==='gaho'){ if(J.tr&&jwGive(J,J.tr.by,true)) return JW.BY[J.tr.by].t+'의 가호가 한 단계 올랐습니다.'; TW.gold=(TW.gold|0)+12*m; return '증표 '+12*m+'개를 얻었습니다.'; } return ''; }

/* ── 싸움 동안 사람마다 세는 것(스킬 · 점프 · 기본 공격 횟수 · 가장 낮았던 체력 · 움직인 거리) ── */
const JWS=new Map();
const jwStat=e=>{ let s=JWS.get(e.id); if(!s){ s={cast:0,jump:0,basic:0,r0:e.max>0?e.hp/e.max:1,minR:1,dist:0,x:e.x,y:e.y,rd:Math.random(),rt:Math.random(),hit:0,q:[],next:0,g1:0,m1:0,cb:0,goldWin:0,dots:[],ids:new Set(),sy:{},heal:0,idle:0,far:0,close:0,pot:0,half:0,pr:null,hitN:0,crit:0,kills:0,ultN:0,live:0,lastT:-9,fired:{},fv:{},ivN:0,ivBad:0,ivAll:0,buf:{}}; s.minR=s.r0; JWS.set(e.id,s); } return s; };
{ const c0=cast; cast=function(e,slot){ const r=c0.apply(this,arguments); try{ if(r&&!benching&&twOn()&&e&&e.team===0&&(e===me||e.net)){ const s=jwStat(e); if(slot==='b'||slot==='jump') return r; if(slot!=='crouch') s.cast++; if(slot==='ult') s.ultN++; const B=s.bd,V=JW.BV;
      if(B){ if(slot!=='crouch'){ if(B['마탑']&&s.cast%V.castN===0){ let k0=null; for(const k in e.cd) if(k!=='b'&&e.cd[k]>0&&(!k0||e.cd[k]>e.cd[k0])) k0=k; if(k0) e.cd[k0]=Math.max(0,e.cd[k0]-V.castCd); }
          if(B['연마']&&slot==='ult') for(const k in e.cd) if(k!=='b'&&k!=='ult'&&e.cd[k]>0) e.cd[k]=Math.max(0,e.cd[k]-V.ultCd); } } } }catch(x){} return r; }; }
/* 3.4.0: 기본 공격과 점프는 cast가 성공 여부를 돌려주지 않아 세지 못하고 있었다. 기본 공격(basic) · 점프(jump)를 직접 감싸서 센다 */
const jwMine2=e=>!benching&&twOn()&&e&&e.team===0&&(e===me||e.net);
{ const b0=basic; basic=function(e){ const n0=e?(e.swingN||0):0,c0=e&&e.cd?(e.cd.b||0):0; const r=b0.apply(this,arguments); try{ if(jwMine2(e)&&((e.swingN||0)>n0||(e.cd.b||0)>c0)){ const s=jwStat(e),B=s.bd,V=JW.BV; s.basic++; if(B){ if(B['강철']&&s.basic%V.basicN===0) shield(e,Math.round(e.max*V.basicShield),6); if(B['연격']&&s.basic%V.hasteN===0) s.bh=now+V.hasteT; } } }catch(x){} return r; }; }
{ const j0=jump; jump=function(e){ const v0=e?e.vz:0; const r=j0.apply(this,arguments); try{ if(jwMine2(e)&&e.vz>0&&e.vz!==v0) jwStat(e).jump++; }catch(x){} return r; }; }
setInterval(()=>{ try{ if(!running||over||paused||!twOn()) return; for(const e of twMen()){ if(e.dead) continue; const s=jwStat(e),r=e.max>0?e.hp/e.max:1; if(!s.init){ s.init=1; s.r0=s.minR=r; } if(r<s.minR) s.minR=r; const d=Math.hypot(e.x-s.x,e.y-s.y); if(d<8) s.dist+=d; s.x=e.x; s.y=e.y; if(s.pr!=null&&r>s.pr) s.heal+=r-s.pr; s.pr=r; jwSide(e,s,r); s.idle=d<.02?s.idle+.2:0; if(d<.02) s.idleSum=(s.idleSum||0)+.2; if(s.idle>=JW.BV.stillT) s.idleB=1; { const f=jwFoe(e); if(f){ const fd=Math.hypot(f.x-e.x,f.y-e.y); if(fd>JW.N.t.far[0]) s.far+=.2; if(fd<JW.N.t.close[0]) s.close+=.2; s.huntOn=f.max>0&&f.hp/f.max<=.4; if(now<=10&&f.max>0&&f.hp/f.max<=.5) s.half=1; } } jwScan(e,s); } }catch(x){} },200);

/* ── 가호 효과: 판이 시작될 때 사람마다 한 겹 얹는다(주는 피해는 합적용 twDealAdd로) ── */
function jwSum(g,plus){ const F={}; for(const id of Object.keys(g||{})){ const b=JW.BY[id]; if(!b) continue; const fx=JW.GT[b.g][2],t=Math.max(1,Math.min(JW.N.tierMax,(g[id]|0)+(plus|0)))-1; for(const k of Object.keys(fx)) F[k]=(F[k]||0)+fx[k][t]; } return F; }
/* 싸운 층과 상대는 판이 시작될 때 적어 둔다(끝났을 때는 이미 다음 층으로 넘어가 있다) */
const JWF={floor:0,nx:{}};
on('begin',()=>{ JWS.clear(); JWA.length=0; if(!twOn()) return; const nx=TW.next||{},big=!!(nx.boss||nx.elite); JWF.floor=TW.floor|0; JWF.nx={boss:!!nx.boss,elite:!!nx.elite,curse:!!nx.curse,horde:!!(nx.horde&&nx.horde.length)}; let hex=0;
  for(const e of twMen()) twAs(e,()=>{ const J=jwOf(),ID=new Set(twIds()),F=jwSum(J.g,ID.has('n:거대한 그릇')?1:0),S=jwStat(e),c0=e.c,n=Object.assign({},c0),v=k=>F[k]||0; if(J.hex) hex=1; S.ids=ID;
    /* 3.3.0: 새 시너지(혼돈 · 이계 · 희망 · 절망 · 가중)와 새 권능 가운데 싸움판에 걸리는 것 */ const sy={ch:tOf(e,'혼돈'),ig:tOf(e,'이계'),hp:tOf(e,'희망'),ds:tOf(e,'절망'),wt:tOf(e,'가중')},rdSy=sy.ch>=1?Math.random()*.14:0,gearN=Object.keys(TW.gear||{}).length,burn=ID.has('n:번제'),evil=ID.has('n:흐릿한 악성')&&!!J.hex,proto=ID.has('n:원형'); S.sy=sy;
    /* 3.4.0: 시너지 연계(JW.SYX) */ { const B={}; for(const k of Object.keys(JW.SYX)) if(tOf(e,k)>=1) B[k]=1; S.bd=B; S.trOn=!!J.tr; S.spN=J.sp.length; S.rndT=B['혼돈']?Math.random()*JW.BV.rndTake:0;
      if(B['제국']) try{ shield(e,Math.round(e.max*JW.BV.startShield),600); }catch(x){} if(B['이계']){ const f=jwFoe(e); if(f&&!f.boss) try{ add(f,'silence',JW.BV.startSil,0,{by:e}); }catch(x){} }
      if(B['판테온']){ const os=n.onStatus; n.onStatus=(x,k,t)=>{ if(os) t=os(x,k,t); return t>0&&DEBUFFS.includes(k)?t*(1-JW.BV.ten):t; }; }
      if(B['생명']){ const mh=n.modHeal; n.modHeal=(x,a)=>{ if(mh) a=mh(x,a); return x.max>0&&x.hp/x.max<=.5?a*(1+JW.BV.lowHealUp):a; }; } }
    { const of=n.onFatal; n.onFatal=(x,src)=>{ if(of&&of(x,src)) return true; if(S.rev===1){ S.rev=2; x.hp=Math.max(1,x.max*.2); say(x,'버티기','#ffe9a0'); return true; } return false; }; }
    if(burn) e.hp=Math.max(1,e.hp-e.max*.1); if(ID.has('n:여명')) try{ shield(e,Math.round(e.max*.08),600); }catch(x){}
    J.live=[]; const bv=k=>{ const q=S.buf[k]; return q&&q.until>now?q.v:0; }; const nG=Object.keys(J.g).length,trOn=!!J.tr&&tOf(e,'위업')>=1; e._jwG=nG; if(tOf(e,'후원')>=1&&nG){ const up=Math.round(e.max*Math.min(.12,.02*nG)); e.max+=up; e.hp=Math.min(e.max,e.hp+up); S.r0=S.minR=e.hp/e.max; }
    if(v('hp')){ const a=v('hp'); e.max=Math.max(50,e.max+a); e.hp=a>0?Math.min(e.max,e.hp+a):Math.min(e.hp,e.max); S.r0=S.minR=e.hp/e.max; }
    const rd=v('rndDeal')*S.rd,rt=v('rndTake')*S.rt;
    n.modDeal=(x,t,a,l,o)=>{ let b=0; if(a>0&&x!==t&&t){ const q=o||{},hr=x.max>0?x.hp/x.max:1,fr=t.max>0?t.hp/t.max:1; b=v('deal')+rd+(hr>.5?v('dealHi'):0)+(hr<.3?v('dealLow'):0)+(fr>.5?v('dealFoeHi'):0)+(fr<.25?v('dealFoeLow'):0)+(q.basic?v('dealBasic')+bv('basic'):v('dealSkill')+bv('skill'))+bv('deal')+bv('syDeal')+bv('pride')+(trOn?.12:0)+(big?v('dealBoss'):0)+rdSy+(sy.hp>=1&&hr>=.7?.10:0)+(sy.ds>=1?.02*Math.floor((1-hr)*10):0)+(sy.wt>=1?Math.min(.16,.04*S.kills):0)+(burn?.14:0)+(evil?.15:0)+(proto?.02*gearN:0)+jwBondDeal(S,x,t,q,big,a); if(S.next){ b+=S.next; S.next=0; } { const lc=bv('leech'); if(lc&&!q.amp) S.q.push(()=>{ if(!x.dead) heal(x,a*lc,true); }); } if(v('first')&&!S.hit){ S.hit=1; b+=v('first'); } } return twDealAdd(x,c0.modDeal,[x,t,a,l,o],b); };
    n.modTake=(x,src,a,l,o)=>{ if(c0.modTake) a=c0.modTake(x,src,a,l,o); if(!(a>0)||src===x) return a; { const dg=bv('dodge'); if(dg&&Math.random()<dg){ say(x,'회피','#ffe9a0'); return 0; } } let m=1+v('take')-rt-bv('take')-(trOn?.08:0)-(proto?.01*gearN:0)-(sy.ch>=2&&x.max>0&&x.hp/x.max<.3?.15:0); m-=jwBondTake(S,x,src,a); if(S.g1){ m-=S.g1; S.g1=0; } if(S.m1){ m+=S.m1; S.m1=0; } { const th=bv('thorn'); if(th&&src&&!src.dead&&!(o&&o.amp)) S.q.push(()=>{ if(!src.dead&&!x.dead) damage(x,src,Math.max(1,a*th),'되돌림',{fixed:true,amp:true}); }); } if(a>x.max*.15) m-=v('takeBig'); if(x.max>0&&x.hp/x.max<.3) m-=v('takeLow'); return a*Math.max(.3,m); };
    n.speedMod=x=>(c0.speedMod?c0.speedMod(x):1)*Math.max(.5,1+v('speed')+bv('speed')+jwBondSpd(S,x));
    n.tick=(x,dt)=>{ if(c0.tick) c0.tick(x,dt); if(x.dead||over) return; const low=x.max>0&&x.hp/x.max<.3; if(sy.ds>=2&&low) for(const k in x.cd) if(k!=='b'&&x.cd[k]>0) x.cd[k]=Math.max(0,x.cd[k]-dt*.3); jwBondTick(S,x,dt); const r=v('regen')+(low?v('regenLow'):0)+bv('hot')+(sy.ch>=2&&low?.01:0); if(!r) return; if(r>0) x.hp=Math.min(x.max,x.hp+x.max*r*dt); else if(r<0) x.hp=Math.max(1,x.hp+x.max*r*dt); };
    e.c=n; });
  /* 반목: 못마땅해하는 진영이 상대를 굳세게 한다(한 판에 한 번) */
  if(hex){ for(const e of ents) if(e.team!==0&&!e.dead){ e.max=Math.round(e.max*(1+JW.N.hexHp)); e.hp=e.max; } msg([['훼방 ','#ff7d8c'],['상대의 체력이 '+Math.round(JW.N.hexHp*100)+'% 늘었다','#fff6d6']],0,true); } });

/* ── 싸움이 끝났을 때: 주시 · 초대 · 부름 · 시련 · 반목 ── */
function jwTrig(b,X){ const T=JW.N.t; switch(b.tr){ case 'win': return true; case 'nohit': return X.r0-X.minR<=T.nohit; case 'big': return X.r0-X.minR>=T.big; case 'low': return X.minR<=T.low; case 'fast': return X.time<=T.fast; case 'slow': return X.time>=T.slow;
    case 'boss': return X.boss; case 'elite': return X.elite; case 'curse': return X.curse; case 'horde': return X.horde; case 'skill': return X.cast>=T.skill; case 'basic': return X.basic>=T.basic[0]&&X.cast<=T.basic[1]; case 'jump': return X.jump>=T.jump; case 'move': return X.dist>=T.move;
    case 'combo': return X.combo>=T.combo; case 'gold': return X.gold>=T.gold; case 'lv': return X.lv>=T.lv; case 'streak': return X.w>0&&X.w%T.streak===0; case 'rest': return !!X.ev.rest; case 'path': return !!X.ev.path; case 'dup': return !!X.ev.dup; case 'chat': return !!X.ev.chat; } return false; }
/* ── 3.1.0: 대사 짓기 · 싸움 중 주시 · 개입 ── */
const jwPick=L=>L[Math.floor(Math.random()*L.length)];
/* 알림 한 줄: 상황 + 반응(진영마다). 못마땅해하는 존재는 따로 · 나를 초대한 존재와 내 인형의 원본은 가끔 제 말투로 */
function jwSay(b,k,o){ o=o||{}; const sit=JW.SIT[o.doll&&Math.random()<.6?'doll':k]||JW.SIT.win; let body;
  if(b.bad||o.hex) body=jwPick(sit)+' '+jwPick(JW.BADM); else if(JW.FULL[k]&&Math.random()<.22) body=jwPick(JW.FULL[o.doll&&Math.random()<.5?'doll':k]); else body=jwPick(sit)+' '+jwPick(o.sp&&Math.random()<.35?JW.SPM:JW.MOOD[b.f]);
  return "'"+b.f+', '+b.t+josa(b.t,'이/가')+' '+body+"'"; }
/* 뽑힐 존재와 무게. k가 있으면 그때에 반응하는 존재(제 때 = 1 · 진영의 덤 = side), 없으면 끝난 뒤의 조건(jwTrig)으로 본다 */
let jwCurE=null;
/* 시너지가 켜져 있으면 그 시너지를 눈여겨보는 존재(JW.SYX)가 두 배로 잘 지켜본다 */
function jwFav(e){ const o=new Set(); if(!e) return o; for(const k of Object.keys(JW.SYX)) if(tOf(e,k)>=1) for(const t of JW.SYX[k][2]) o.add(t); return o; }
function jwCands(J,k,X,dollKey,skip){ const fav=jwFav(jwCurE),N=JW.N,spF=new Set(J.sp.map(id=>JW.BY[id].f)),C=[],ids=twIds(),dim=ids.includes('n:희미한 빛'),adv=ids.includes('n:모험가');
  for(const b of JW.B){ if(skip&&skip[b.id]) continue; const doll=!!(b.k&&b.k===dollKey); let w=0; if(k){ if(b.tr===k) w=1; else if(JW.FLV[b.f].includes(k)) w=N.live.side; if(doll) w=Math.max(w,1); } else if(doll||jwTrig(b,X)) w=1; if(!w) continue;
    if(J.sp.includes(b.id)) w*=N.w.sponsor; else if(J.fv[b.id]) w*=N.w.known+J.fv[b.id]; if(doll) w*=N.w.doll; if(spF.has(b.f)) w*=N.w.kin; if(adv){ if(b.f==='혼돈'||b.f==='이계') continue; if(b.f==='영웅'||b.f==='전설') w*=2; } if(dim&&b.f==='성좌') w*=2; if(fav.has(b.t)) w*=2; C.push([b,w]); } return C; }
/* 한 존재가 지켜본다: 줄을 짓고, 한 싸움에 한 번만 호감 · 도감을 적는다 */
function jwSee(J,S,b,k,dollKey){ const doll=!!(b.k&&b.k===dollKey),out=[jwSay(b,k,{doll,sp:J.sp.includes(b.id),hex:J.hex===b.f})];
  if(!S.fv[b.id]){ S.fv[b.id]=1; J.fv[b.id]=Math.min(99,(J.fv[b.id]|0)+(doll?JW.N.doll:1)); if(jwMine) JWR.seen[b.id]=(JWR.seen[b.id]|0)+1; }
  if(Math.random()<JW.N.quote){ const q=b.q.length?b.q:(JW.FQ[b.f]||[]); if(q.length) out.push('“'+jwPick(q)+'”'); } return out; }
const jwFoe=e=>{ let b=null,bd=1e9; for(const o of ents){ if(o.dead||o.team===e.team) continue; const d=Math.hypot(o.x-e.x,o.y-e.y); if(d<bd){ bd=d; b=o; } } return b; };
/* 개입 하나를 건다. 못 거는 때(쓸 데가 없다)는 null. 주머니(TW)를 만지는 것은 바로, 싸움판을 만지는 것은 D에 담아 나중에 한다 */
function jwIvDo(e,S,iv,D){ const k=iv.k,v=iv.v,t=iv.t,foe=jwFoe(e); let x='';
  switch(k){
    case 'heal': if(e.hp>=e.max*.9) return null; D.push(()=>heal(e,e.max*v)); break;
    case 'shield': D.push(()=>shield(e,Math.round(e.max*v),t)); break;
    case 'deal': case 'basic': case 'skill': case 'take': case 'speed': S.buf[k]={v,until:now+t}; break;
    case 'pact': S.buf.deal={v,until:now+t}; TW.gold=Math.max(0,(TW.gold|0)-2); break;
    case 'cd': { let any=0; for(const s in e.cd) if(s!=='b'&&e.cd[s]>0){ e.cd[s]*=1-v; any=1; } if(!any) return null; break; }
    case 'cdx': { let any=0; for(const s in e.cd) if(/^x\d/.test(s)&&e.cd[s]>0){ e.cd[s]=0; any=1; } if(!any) return null; break; }
    case 'ult': if(!e.ultUsed) return null; e.ultUsed=false; e.cd.ult=0; break;
    case 'pwcd': { let any=0; const W=(e.r&&e.r._w)||{}; for(const id of Object.keys(W)) if(W[id]&&W[id].cdT>now){ W[id].cdT=0; any=1; } if(!any) return null; break; }
    case 'plup': case 'pldown': { if(!e._pl) return null; const up=k==='plup',P=Object.keys(e._pl).filter(id=>plHas(id)&&(up?e._pl[id]<PLMAX:e._pl[id]>1)); if(!P.length) return null; const id=jwPick(P); e._pl[id]=Math.max(1,Math.min(PLMAX,e._pl[id]+(up?v:-v))); x=POWERS[id].name; break; }
    case 'plall': { if(!e._pl) return null; let any=0; for(const id of Object.keys(e._pl)) if(plHas(id)&&e._pl[id]<PLMAX){ e._pl[id]++; any=1; } if(!any) return null; break; }
    case 'gearup': { if(!e._pl) return null; const G=Object.values(TW.gear||{}).filter(g=>typeof g==='string'&&hasK(POWERS,'@'+g)&&typeof POWERS['@'+g].modDeal==='function'&&!e._pl['@'+g]); if(!G.length) return null; const g=jwPick(G); e._pl['@'+g]=3; x=GEAR[g].name; break; }
    case 'smite': if(!foe) return null; D.push(()=>{ if(!foe.dead) damage(e,foe,Math.min(foe.max*v,e.max*.5),'개입'); }); break;
    case 'slowfoe': if(!foe) return null; D.push(()=>add(foe,'slow',t,v,{by:e})); break;
    case 'stunfoe': if(!foe||foe.boss) return null; D.push(()=>add(foe,'stun',t,0,{by:e})); break;
    case 'gold': TW.gold=(TW.gold|0)+v; break;
    case 'goldsteal': if((TW.gold|0)<=0) return null; TW.gold=Math.max(0,(TW.gold|0)-v); break;
    case 'pot': { const q=(Array.isArray(TW.pot)?TW.pot:[]).find(z=>z&&z.n<z.max); if(!q) return null; q.n++; if(e===me) D.push(()=>{ try{ potBtn(); }catch(z){} }); break; }
    case 'slowme': D.push(()=>add(e,'slow',t,v)); break;
    case 'foeheal': if(!foe||foe.hp>=foe.max) return null; D.push(()=>heal(foe,foe.max*v)); break;
    case 'foeshield': if(!foe) return null; D.push(()=>shield(foe,Math.round(foe.max*v),t)); break;
    case 'cdup': for(const s in e.cd) if(s!=='b') e.cd[s]=(e.cd[s]||0)+v; break;
    case 'silme': D.push(()=>add(e,'silence',t,0)); break;
    case 'vulnfoe': if(!foe) return null; D.push(()=>add(foe,'vuln',t,v,{by:e})); break;
    case 'weakfoe': if(!foe) return null; D.push(()=>add(foe,'dealdown',t,v,{by:e})); break;
    case 'silfoe': if(!foe||foe.boss) return null; D.push(()=>add(foe,'silence',t,0,{by:e})); break;
    case 'rootfoe': if(!foe||foe.boss) return null; D.push(()=>add(foe,'root',t,0,{by:e})); break;
    case 'cleanse': if(!e.st.some(q=>DEBUFFS.includes(q.k)&&q.until>now)) return null; e.st=e.st.filter(q=>!DEBUFFS.includes(q.k)); break;
    case 'revive': if(S.rev) return null; S.rev=1; break;
    case 'save': if(e.hp>=e.max*.8) return null; D.push(()=>heal(e,e.max*v)); break;
    case 'stunall': { const L=ents.filter(o=>!o.dead&&o.team!==e.team&&!o.boss); if(!L.length) return null; D.push(()=>{ for(const o of L) if(!o.dead) add(o,'stun',t,0,{by:e}); }); break; }
    case 'smiteall': { const L=ents.filter(o=>!o.dead&&o.team!==e.team); if(!L.length) return null; D.push(()=>{ for(const o of L) if(!o.dead) damage(e,o,Math.min(o.max*v,e.max*.4),'개입'); }); break; }
    case 'hot': S.buf.hot={v,until:now+t}; break;
    case 'thorn': case 'leech': case 'dodge': S.buf[k]={v,until:now+t}; break;
    case 'mark': S.next=v; break;
    case 'guard1': S.g1=v; break;
    case 'bleed': if(!foe) return null; S.dots.push({by:e,t:foe,per:Math.min(foe.max*v,e.max*.6)/t,next:now,until:now+t}); break;
    case 'foecd': if(!foe) return null; for(const q in foe.cd) if(q!=='b') foe.cd[q]=(foe.cd[q]||0)+v; break;
    case 'goldwin': S.goldWin+=v; break;
    case 'favor': if(!S.ivBy||!JW.has(S.ivBy)) return null; TW.jw.fv[S.ivBy]=Math.min(99,(TW.jw.fv[S.ivBy]|0)+v); break;
    case 'bleedme': S.dots.push({by:foe||e,t:e,per:e.max*v/t,next:now,until:now+t}); break;
    case 'foecdreset': { if(!foe) return null; let any=0; for(const q in foe.cd) if(q!=='b'&&foe.cd[q]>0){ foe.cd[q]=0; any=1; } if(!any) return null; break; }
    case 'foehaste': if(!foe) return null; D.push(()=>add(foe,'haste',t,v)); break;
    case 'markme': S.m1=v; break;
    case 'rootme': D.push(()=>add(e,'root',t,0)); break;
    case 'vulnme': D.push(()=>add(e,'vuln',t,v)); break;
    case 'blindme': D.push(()=>add(e,'blind',t,0)); break;
    case 'weakme': D.push(()=>add(e,'dealdown',t,v)); break;
    case 'trialoff': if(!TW.jw||!TW.jw.tr) return null; TW.jw.tr=null; break;
    default: return null; }
  return JW.ivText(iv,x); }
/* 그 존재가 걸 수 있는 개입을 앞에서부터: 제 것(원문의 관심 표현) → 칭호 · 가호의 성격에 맞는 종류 → 진영의 것. 못마땅해하는 쪽은 해로운 것만 */
function jwIvPool(b,hostile){ const mix=L=>L.slice().sort(()=>Math.random()-.5),own=JW.BIV[b.t]; if(own){ const L=own.filter(x=>!hostile||x.bad); if(L.length) return mix(L); }
  if(hostile) return mix(JW.IV.filter(x=>x.bad)); const out=[];
  for(const k of mix(b.iv||[])){ const E=JW.IV.filter(x=>!x.bad&&x.k===k); if(!E.length) continue; const e=E.find(x=>x.f===b.f)||jwPick(E); out.push(e.f===b.f?e:Object.assign({},e,{n:JW.IVN[k]||e.n})); }
  return out.concat(mix(JW.IV.filter(x=>!x.bad&&x.f===b.f))); }
/* 지켜보던 존재가 개입할지 정한다(나를 초대한 존재 > 아는 얼굴 > 처음 보는 존재 · 못마땅해하는 쪽은 해로운 개입) */
function jwIvTry(e,S,J,b,D){ const V=JW.N.iv,hostile=!!(b.bad||J.hex===b.f),sp2=tOf(e,'후원')>=2,ids=twIds(); if(hostile&&ids.includes('n:눈 밖의 걸음')) return null; if(hostile?S.ivBad>=V.maxBad:S.ivN>=V.max+(sp2?1:0)) return null;
  if(Math.random()>=(hostile?V.pBad:(J.sp.includes(b.id)?V.pSp:(J.fv[b.id]|0)>=2?V.pKnown:V.pNew)*(sp2?2:1))) return null;
  S.ivBy=b.id; for(const it of jwIvPool(b,hostile)){ let iv=it; if(iv.k==='chaos'){ const bad=Math.random()<.3; iv=jwPick(JW.IV.filter(x=>x.k!=='chaos'&&x.bad===bad)); }
    const txt=jwIvDo(e,S,iv,D); if(txt==null) continue; if(hostile||iv.bad){ S.ivBad++; if(ids.includes('n:이방인의 긍지')) S.buf.pride={v:.2,until:now+10}; } else S.ivN++; S.ivAll++; if(ids.includes('n:총애')) D.push(()=>heal(e,e.max*.05)); return "'"+b.f+', '+b.t+josa(b.t,'이/가')+' 개입합니다. 「'+it.n+'」 · '+txt+"'"; } return null; }
/* 함께 등반: 아군에게 뜬 주시 · 개입도 서로에게 보인다(「당신」을 「(닉네임)님」으로 바꿔 적는다 · 직접 건넨 말은 본인에게만) */
const JWA=[];
const jwNameOf=e=>{ let n=''; try{ if(e===me){ const h=NET.players.find(p=>p.host); n=(h&&h.name)||''; } else n=e.pname||''; }catch(x){} return String(n||'동료').slice(0,16); };
const jwAlly=(s,name)=>s[0]==='“'?null:name+'|'+s.replace(/당신들/g,name+' 일행').replace(/당신/g,name).replace(/(이|가) 개입합니다\. 「/,'$1 '+name+'에게 개입합니다. 「');
/* 싸움 중의 한 때(k)에 누군가 지켜본다. 주머니 안의 일은 twAs 안에서, 싸움판을 만지는 일은 밖에서 한다(겹쳐 들어가지 않게) */
function jwLive(e,S,k){ S.fired[k]=1; const sy=tOf(e,'주시'); if(Math.random()>=JW.N.live.p*(sy>=2?2:1)) return; const D=[]; let told=false,added=[];
  twAs(e,()=>{ jwMine=e===me; jwCurE=e; try{ const J=jwOf(),dk=baseKey(e.key),C=jwCands(J,k,null,dk); if(!C.length) return; const b=jwPickW(C); if(!b) return; const n0=J.live.length; for(const s of jwSee(J,S,b,k,dk)) J.live.push(s); const iv=jwIvTry(e,S,J,b,D); if(iv) J.live.push(iv); added=J.live.slice(n0); S.live++; S.lastT=now; told=true; if(S.ids.has('n:눈을 뜬 자')) D.push(()=>{ for(const k in e.cd) if(k!=='b'&&e.cd[k]>0) e.cd[k]=Math.max(0,e.cd[k]-1); }); if(S.bd&&S.bd['성좌']) D.push(()=>heal(e,e.max*JW.BV.starHeal,true)); if(S.bd&&S.bd['주시']) D.push(()=>{ for(const k in e.cd) if(k!=='b'&&e.cd[k]>0) e.cd[k]=Math.max(0,e.cd[k]-JW.BV.liveCd); }); if(sy>=1) S.buf.syDeal={v:.10,until:now+6}; if(sy>=2) D.push(()=>heal(e,e.max*.03,true)); if(jwMine) jwSave(); }finally{ jwMine=true; } });
  for(const f of D) try{ f(); }catch(x){ console.error('개입',x); } if(told&&coOn()){ const nm=jwNameOf(e); for(const s of added){ const a=jwAlly(s,nm); if(a) JWA.push({e:e.id,s:a}); } if(JWA.length>60) JWA.splice(0,JWA.length-60); try{ coTellAll(); }catch(x){} } }
/* 0.2초마다: 채워진 때 가운데 아직 안 뜬 것 하나를 고른다(한 싸움에 max줄 · 줄 사이 gap초) */
/* 3.4.0: 시너지 연계의 수(JW.BV) · 주는 피해에 더할 몫 · 받는 피해에서 뺄 몫 · 이동속도 · 매 장면 */
function jwBondDeal(S,x,t,q,big,a){ const B=S.bd; if(!B) return 0; const V=JW.BV,hr=x.max>0?x.hp/x.max:1,fr=t.max>0?t.hp/t.max:1; let b=0;
  if(B['극동']&&q.basic&&!q.amp&&S.idleB){ S.idleB=0; b+=V.stillBasic; } if(B['바다']&&Math.hypot(t.x-x.x,t.y-x.y)>V.farD) b+=V.farDeal; if(B['서리']&&(has(t,'slow')||has(t,'freeze')||t._frz>now)) b+=V.slowDeal; if(B['화염']&&fr<=.5) b+=V.foeLowDeal;
  if(B['뇌전']&&has(t,'stun')) b+=V.stunDeal; if(B['심연']&&hr<=.3) b+=V.lowDeal30; if(B['성광']&&x.hp>=x.max-.5) b+=V.fullDeal; if(B['맹공']&&fr>hr) b+=V.upDeal; if(B['역경']&&hr<=.35) b+=V.lowDeal35; if(B['응징']&&S.rg>now) b+=V.rage;
  if(B['후원']) b+=V.spDeal*(S.spN|0); if(B['가중']&&big) b+=V.bigDeal; if(B['절망']&&hr<=.3&&!q.amp&&a>0) S.q.push(()=>{ if(!x.dead) heal(x,a*V.lowLeech,true); }); return b; }
function jwBondTake(S,x,src,a){ const B=S.bd; if(!B) return 0; const V=JW.BV,hr=x.max>0?x.hp/x.max:1; let m=0;
  if(B['소모라']){ try{ const G=twBagOf(x); if(((G&&G.gold)|0)>=V.richGold) m+=V.richTake; }catch(z){} } if(B['하겔']&&now<=V.startGuardT) m+=V.startGuard; if(B['기사도']&&hr>=.7) m+=V.hiTake; if(B['명계']&&S.kg>now) m+=V.killGuard; if(B['철벽']&&S.idle>=1) m+=V.stillTake;
  if(B['속박']&&src&&src.st&&src.st.some(z=>DEBUFFS.includes(z.k)&&z.until>now)) m+=V.ccTake; m+=S.rndT||0; if(B['응징']&&a>x.max*V.rageHit) S.rg=now+V.rageT; return m; }
function jwBondSpd(S,x){ const B=S.bd; if(!B) return 0; const V=JW.BV,hr=x.max>0?x.hp/x.max:1; let v=0; if(B['진룡']&&hr<=.5) v+=V.lowSpeed; if(B['연격']&&S.bh>now) v+=V.haste; if(B['사냥']&&S.huntOn) v+=V.huntSpeed; if(B['희망']&&hr>=.7) v+=V.hiSpeed; if(B['위업']&&S.trOn) v+=V.trSpeed; if(B['선봉']&&now<=V.startSpeedT) v+=V.startSpeed; return v; }
function jwBondTick(S,x,dt){ const B=S.bd; if(!B) return; if(B['질풍']&&moving(x)) x.hp=Math.min(x.max,x.hp+x.max*JW.BV.moveRegen*dt);
  if(B['세계수']&&now>=(S.wtT||JW.BV.cleanseT)){ S.wtT=now+JW.BV.cleanseT; const i=x.st.findIndex(z=>DEBUFFS.includes(z.k)&&z.until>now); if(i>=0){ x.st.splice(i,1); say(x,'생명의 축복','#9ce0a8'); } } }
/* 0.2초마다 하는 곁일: 미뤄 둔 일(되돌림 · 흡수) · 지속 피해 · 이계 · 희망 시너지 · 되돌아옴 세기 */
function jwSide(e,s,r){ if(s.q.length){ const Q=s.q.splice(0); for(const f of Q) try{ f(); }catch(x){} }
  if(s.minR<=.3&&r>=.6) s.cb=1;
  for(const d of s.dots.slice()){ if(now>=d.until||!d.t||d.t.dead){ s.dots.splice(s.dots.indexOf(d),1); continue; } if(now>=d.next){ d.next=now+1; try{ damage(d.by,d.t,Math.max(1,d.per),'개입',{fixed:true,amp:true}); }catch(x){} } }
  const sy=s.sy||{}; if(sy.ig>=1&&now>=5&&(!s.igT||(sy.ig>=2&&now>=s.igT+12))){ s.igT=now; const f=jwFoe(e); if(f) try{ add(f,'vuln',3,.15,{by:e}); }catch(x){} }
  if(sy.hp>=2&&!s.hopeUsed&&r<.3){ s.hopeUsed=1; try{ heal(e,e.max*.15); say(e,'희망','#ffe9a0'); }catch(x){} } }
function jwScan(e,s){ const N=JW.N,T=N.t,nx=JWF.nx; if(practice||now<1.2||s.live>=N.live.max+(s.ids.has('n:만계의 메아리')?1:0)||now-s.lastT<N.live.gap) return;
  const ev=[['boss',nx.boss],['elite',nx.elite],['curse',nx.curse],['horde',nx.horde],['first',s.hitN>0],['crit',s.crit>0],['kill',s.kills>0],['ult',s.ultN>0],['low',s.minR<=T.low],['big',s.r0-s.minR>=T.big],['skill',s.cast>=T.skill],['basic',s.basic>=T.basic[0]&&s.cast<=T.basic[1]],['jump',s.jump>=T.jump],['move',s.dist>=T.move],['combo',e===me&&typeof ST28!=='undefined'&&ST28.cb>=T.combo],['slow',now>=T.slow],['pot',s.pot>0],['healed',s.heal>=T.healed],['idle',s.idle>=T.idle],['comeback',s.minR<=T.comeback[0]&&e.max>0&&e.hp/e.max>=T.comeback[1]],['multi',s.kills>=T.multi],['far',s.far>=T.far[1]],['close',s.close>=T.close[1]]].filter(x=>x[1]&&!s.fired[x[0]]);
  if(ev.length) jwLive(e,s,jwPick(ev)[0]); }
on('hit',(src,t,amt)=>{ try{ if(!src||!t||src===t||!(amt>0)||src.team!==0||t.team===0||!twOn()||!(src===me||src.net)) return; const s=jwStat(src); s.hitN++; if(t.max>0&&amt>=t.max*JW.N.live.crit) s.crit++; }catch(x){} });
on('kill',(src,t)=>{ try{ if(src&&t&&src.team===0&&t.team!==0&&twOn()&&(src===me||src.net)){ const s=jwStat(src); s.kills++; const B=s.bd; if(B){ if(B['명계']) s.kg=now+JW.BV.killGuardT; if(B['혈']&&!src.dead) heal(src,src.max*JW.BV.killHeal,true); } } }catch(x){} });
/* 도감은 이 기기 사람의 것만 적는다. 방장이 손님 몫을 다룰 때는 끈다(손님은 받은 표시로 제 도감을 적는다) */
let jwMine=true;
function jwPickW(L){ let s=0; for(const x of L) s+=x[1]; let r=Math.random()*s; for(const x of L){ r-=x[1]; if(r<=0) return x[0]; } return L.length?L[L.length-1][0]:null; }
function jwGive(J,id,free){ const b=JW.BY[id],was=J.g[id]|0; if(was>=JW.N.tierMax) return false; const fx=JW.GT[b.g][2]; if(!free&&fx.pay&&typeof TW!=='undefined'&&TW) TW.gold=Math.max(0,(TW.gold|0)-fx.pay[was]); J.g[id]=was+1; if(jwMine){ JWR.got[id]=(JWR.got[id]|0)+1; jwSave(); } return true; }
function jwAfter(e,win){ jwCurE=e; const J=jwOf(),S=jwStat(e),nx=JWF.nx,N=JW.N,dollKey=baseKey(e.key); J.last=[];
  const X={r0:S.r0,minR:S.minR,time:over?over.t:999,boss:nx.boss,elite:nx.elite,curse:nx.curse,horde:nx.horde,cast:S.cast,basic:S.basic,jump:S.jump,dist:S.dist,combo:e===me&&typeof ST28!=='undefined'?ST28.cb:0,gold:TW.gold|0,lv:Object.values(TW.pl||{}).reduce((a,b)=>a+(b|0),0),w:J.w+(win?1:0),ev:J.ev};
  /* 시련 결과 */
  if(J.tr){ const b=JW.BY[J.tr.by],nm=(JW.TR[J.tr.k]||JW.TR.fast)[0],ok=win&&jwTrOk(J.tr.k,X,S,e); if(ok){ const pay=jwTrPay(J,J.tr.k,tOf(e,'위업')>=2); J.fv[b.id]=Math.min(99,(J.fv[b.id]|0)+N.trialFavor); J.last.push("'위업 재현의 시련 「"+nm+"」"+josa(nm,'을/를')+" 넘어섰습니다. "+pay+"'"); if(twIds().includes('n:위업의 계승자')&&twGrowAdd('n:위업의 계승자',1,8,e)) J.last.push("'위업의 계승자: 기본 공격이 1 올랐습니다.'"); } else { J.last.push("'위업 재현의 시련 「"+nm+"」"+josa(nm,'을/를')+" 넘지 못했습니다.'"); if(win&&twIds().includes('n:열두 위업의 그림자')){ TW.gold=(TW.gold|0)+4; J.last.push("'열두 위업의 그림자: 증표 4개를 얻었습니다.'"); } } J.tr=null; }
  if(!win){ J.ev={}; J.live=[]; return; }
  J.w++; if(J.hex){ TW.gold=(TW.gold|0)+N.hexGold; J.last.push("'훼방을 이겨 냈습니다. 증표 "+N.hexGold+"개를 얻었습니다.'"); J.hex=''; }
  /* 가호의 「이길 때 증표」 */ { const wg=jwSum(J.g).winGold|0; if(wg>0) TW.gold=(TW.gold|0)+wg; } if(S.goldWin>0) TW.gold=(TW.gold|0)+S.goldWin; if(tOf(e,'가중')>=2&&Math.random()<.3){ TW.gold=(TW.gold|0)+2; J.last.push("'업의 가중이 증표 2개로 돌아왔습니다.'"); }
  /* 끝난 뒤의 주시: 싸움 중에 보지 않은 존재 가운데 뽑는다. 그리고 싸움 중에 뜬 것과 한데 모은다(종합) */
  const endL=[]; { const C=jwCands(J,'',X,dollKey,S.fv),got=[]; for(let i=0;i<N.lines.length;i++){ if(!C.length||Math.random()>=N.lines[i]*(S.ids.has('n:세상에 외치는 소리')?2:1)) break; const b=jwPickW(C.filter(x=>!got.includes(x[0]))); if(!b) break; got.push(b); for(const s of jwSee(J,S,b,b.k&&b.k===dollKey?'doll':b.tr,dollKey)) endL.push(s); } }
  { const seen=Object.keys(S.fv),head=J.last.splice(0),liveL=J.live.slice(-10); J.live=[]; if(seen.length&&twIds().includes('n:이야기꾼')) TW.gold=(TW.gold|0)+1; if(seen.length) J.last.push("'이번 싸움을 지켜본 존재 "+seen.length+(S.ivAll?' · 개입 '+S.ivAll+'회':'')+"'"); for(const s of head.concat(liveL,endL)) J.last.push(s);
    for(const id of seen){ const b=JW.BY[id]; if(!b) continue; if(b.bad){ if(!J.hex&&Math.random()<N.badHex) J.hex=b.f; continue; }
      /* 시련: 성좌 · 영웅 · 전설이 가끔 건다 */ if(!J.tr&&(b.f==='성좌'||b.f==='영웅'||b.f==='전설'||hasK(JW.BTR,b.t))&&Math.random()<N.trial*(tOf(e,'위업')>=2?2:1)){ J.tr={by:b.id,k:JW.BTR[b.t]||jwPick(JW.TRFREE)}; J.last.push("'"+b.t+josa(b.t,'이/가')+" 당신에게 위업 재현의 시련을 부과합니다.'"); }
      /* 초대 */ if(!J.inv&&J.sp.length<N.sponsors&&!J.sp.includes(b.id)&&(J.fv[b.id]|0)>=N.invite-(S.ids.has('n:흐릿한 신격')?1:0)&&(J.g[b.id]|0)<N.tierMax) J.inv=b.id; } }
  if(J.inv) J.last.push("'"+JW.BY[J.inv].f+', '+JW.BY[J.inv].t+josa(JW.BY[J.inv].t,'이/가')+" 당신을 초대합니다.'");
  /* 부름: 몇 층마다(보스 층 빼고) 세 존재가 가호를 내민다 */
  if(!nx.boss&&JWF.floor%N.callEvery===N.callAt%N.callEvery){ const can=b=>!b.bad&&(J.g[b.id]|0)<N.tierMax,opt=[]; for(const id of J.sp) if(can(JW.BY[id])) opt.push(id);
    const known=Object.keys(J.fv).filter(id=>J.fv[id]>0&&!opt.includes(id)&&can(JW.BY[id])).sort((a,b)=>J.fv[b]-J.fv[a]); if(known.length&&opt.length<3) opt.push(known[0]);
    const rest=JW.B.filter(b=>can(b)&&!opt.includes(b.id)); while(opt.length<3&&rest.length){ const fs=new Set(opt.map(id=>JW.BY[id].f)); let P=rest.filter(b=>!fs.has(b.f)); if(!P.length) P=rest; const b=P[Math.floor(Math.random()*P.length)]; rest.splice(rest.indexOf(b),1); opt.push(b.id); }
    if(opt.length){ J.call=opt; J.last.push("'지켜보던 존재들이 당신을 부릅니다.'"); } }
  J.ev={}; jwSave(); }
on('end',w=>{ JWA.length=0; try{ if(practice||!w||!twOn()) return; const win=w.team===0; for(const e of twMen()) twAs(e,()=>{ jwMine=e===me; try{ jwAfter(e,win); }finally{ jwMine=true; } }); /* 가호 · 후원으로 싸움 동안만 늘어난 최대 체력만큼 넘친 체력은 덜어 낸다 */ try{ if(TW.hp!=null&&TW.hp>twMax()) TW.hp=twMax(); if(TW.php&&TW.pmax) for(const k of Object.keys(TW.php)) if(TW.php[k]!=null&&TW.pmax[k]>0&&TW.php[k]>TW.pmax[k]) TW.php[k]=TW.pmax[k]; }catch(x){} }catch(x){ jwMine=true; console.error('주시',x); } });
/* 고르기: k = inv(초대 받기 · i가 1이면 받는다) · call(부름 · i번째, -1은 건너뛴다). 지금 든 주머니(TW)에 적용한다 */
function jwChoose(k,i){ const J=jwOf(),N=JW.N; if(k==='inv'){ const id=J.inv; if(!id) return false; J.inv=''; if(i===1&&J.sp.length<N.sponsors){ const b=JW.BY[id]; J.sp.push(id); jwGive(J,id); J.last.push("'"+b.t+"의 초대를 받아들였습니다.'");
      const op=JW.OPP[b.f]; if(op){ for(const x of Object.keys(J.fv)) if(JW.BY[x].f===op) J.fv[x]=Math.floor(J.fv[x]/2); J.hex=op; J.last.push("'"+op+"의 존재들이 당신을 못마땅하게 여깁니다.'"); } } return true; }
  if(k==='call'){ if(!J.call) return false; const id=i>=0?J.call[i]:null; J.call=null; if(id&&jwGive(J,id)) J.last.push("'"+JW.BY[id].t+"의 가호를 받았습니다.'"); return true; }
  return false; }

/* ── 길 · 같은 권능 · 채팅: 반응하는 때로 쓰인다 ── */
{ const tp=towerPath; towerPath=function(i){ let t=''; try{ const n=TW&&TW.fork&&TW.fork[i]; t=n?n.t:''; }catch(x){} const r=tp.apply(this,arguments); try{ if(TW&&t){ const mark=B=>{ const J=jwFixBag(B); J.ev.path=1; if(t==='rest'||t==='shop') J.ev.rest=1; }; mark(TW); if(TW.co) for(const k of Object.keys(TW.co)) mark(TW.co[k]); } }catch(x){} return r; }; }
{ const g0=gain; gain=function(r){ let dup=false; try{ dup=!!(r&&r.t==='pw'&&TW&&TW.pw.includes(r.id)); }catch(x){} const out=g0.apply(this,arguments); try{ if(dup&&TW) jwOf().ev.dup=1; }catch(x){} return out; }; }
{ const cs=window.chatShow; window.chatShow=m=>{ const r=cs(m); try{ if(m&&m.text&&NET.host&&typeof TW!=='undefined'&&TW&&!TW.on&&coOn()){ if(m.pid==='host') jwOf().ev.chat=1; else { const p=NET.players.find(x=>x.pid===m.pid&&!x.host); if(p) jwFixBag(coBag(coSeatP(p))).ev.chat=1; } } }catch(x){} return r; }; }

/* ── 이어 하기 · 함께 등반 주머니 ── */
BAGK.push('jw');
{ const ts=towerStart; towerStart=function(resume){ const r=ts.apply(this,arguments); try{ if(typeof TW!=='undefined'&&TW){ if(!resume) TW.jw=jwNew(); jwFixBag(TW); if(TW.co) for(const k of Object.keys(TW.co)) jwFixBag(TW.co[k]); } }catch(x){} return r; }; }
{ const cf=coFix; coFix=function(){ const keep={}; try{ if(TW&&TW.co&&typeof TW.co==='object') for(const k of Object.keys(TW.co)){ const b=TW.co[k]; if(b&&typeof b==='object') keep[k]=b.jw; } }catch(x){} const r=cf.apply(this,arguments); try{ for(const k of Object.keys(TW.co||{})){ TW.co[k].jw=keep[k]; jwFixBag(TW.co[k]); } }catch(x){} return r; }; }
/* 손님에게 보내는 것 · 손님이 받은 것 거르기 */
function jwPub(J){ return {fv:Object.assign({},J.fv),sp:J.sp.slice(),g:Object.assign({},J.g),last:J.last.slice(),live:(J.live||[]).slice(),inv:J.inv,call:J.call?J.call.slice():null,tr:J.tr?{by:J.tr.by,k:J.tr.k}:null,hex:J.hex}; }
function jwFix(v){ const o=jwFixBag({jw:v}); o.last=o.last.map(x=>cleanText(x,200)); o.live=o.live.map(x=>cleanText(x,200)); const r=jwPub(o); r.ally=(v&&Array.isArray(v.ally)?v.ally:[]).filter(x=>typeof x==='string').slice(-8).map(x=>cleanText(x,220)); return r; }
{ const cs=coState; coState=function(p){ const d=cs.apply(this,arguments); try{ d.jw=jwPub(jwFixBag(coBag(coSeatP(p)))); }catch(x){ d.jw=jwPub(jwNew()); } try{ const en=running?ents.find(o=>o.net&&o.net.pid===p.pid):null; d.jw.ally=JWA.filter(x=>!en||x.e!==en.id).slice(-8).map(x=>x.s); }catch(x){ d.jw.ally=[]; } return d; }; }
{ const ca=coAct; coAct=function(pid,d){ if(d&&d.a==='jw'){ const p=NET.players.find(x=>x.pid===pid); if(!p||p.host||!coOn()||TW.on) return; const k=d.k==='inv'||d.k==='call'?d.k:'',i=Math.max(-1,Math.min(2,d.i|0)); if(!k) return; let ok=false; jwMine=false; try{ coWith(coSeatP(p),coKeyP(p),()=>{ ok=jwChoose(k,i); }); }finally{ jwMine=true; } if(ok) twStore(); coTell(p); return; } return ca.apply(this,arguments); }; }

/* 손님의 도감: 방장이 알려 준 표시에서 호감 · 가호가 늘어난 존재를 적는다(다시 접속한 뒤 처음 받은 것은 바탕으로만 쓴다) */
let jwPrev=null;
onMsg('client',{post(d){ try{ if(!d||!NET.client) return; if(d.t==='twme'&&d.jw){ const a=jwPrev,b=d.jw; if(a){ let ch=0; for(const id of Object.keys(b.fv)) if(JW.has(id)&&(b.fv[id]|0)>(a.fv[id]|0)){ JWR.seen[id]=(JWR.seen[id]|0)+1; ch=1; } for(const id of Object.keys(b.g)) if(JW.has(id)&&(b.g[id]|0)>(a.g[id]|0)){ JWR.got[id]=(JWR.got[id]|0)+1; ch=1; } if(ch) jwSave(); } jwPrev={fv:Object.assign({},b.fv),g:Object.assign({},b.g)}; } else if(d.t==='tw'&&d.end) jwPrev=null; }catch(x){} }});
{ const cl=clientLost; clientLost=function(){ jwPrev=null; return cl.apply(this,arguments); }; }

/* 싸움 중 시련 표시: 남은 시간 · 더 잃어도 되는 체력(손님은 조건만 보인다) */
function jwHud(){ let h=$('jw-hud'),tr=null,mine=false; try{ if(running&&!over&&!practice){ if(NET.client) tr=NET.twMe&&NET.twMe.jw&&NET.twMe.jw.tr; else if(twOn()&&TW.jw){ tr=TW.jw.tr; mine=true; } } }catch(x){}
  if(!tr||!JW.has(tr.by)){ if(h) h.hidden=true; return; } if(!h){ h=jwEl('div',''); h.id='jw-hud'; document.body.appendChild(h); } const T=JW.N.t; let txt,bad=false;
  const nm=(JW.TR[tr.k]||JW.TR.fast)[0]; if(mine&&me){ const S=jwStat(me),k=tr.k; let st='';
    if(k==='fast'){ const left=Math.ceil(T.trialFast-now); bad=left<0; st=bad?'시간이 지났다':'남은 '+left+'초'; } else if(k==='safe'){ const left=Math.round((T.trialSafe-(S.r0-S.minR))*100); bad=left<0; st=bad?'체력을 너무 잃었다':'더 잃어도 되는 체력 '+left+'%'; }
    else if(k==='blood') st=S.minR<=.3?'조건을 채웠다 · 이기면 된다':'체력 30% 아래까지'; else if(k==='duel'){ bad=S.cast>3; st=bad?'스킬을 너무 썼다':'스킬 '+S.cast+' / 3'; } else if(k==='lion') st='기본 공격 '+Math.min(S.basic,20)+' / 20'; else if(k==='myth') st=S.ultN>0?'조건을 채웠다 · 이기면 된다':'궁극기를 쓴다';
    else if(k==='origin'){ bad=!S.half&&now>10; st=S.half?'조건을 채웠다 · 이기면 된다':bad?'시간이 지났다':'남은 '+Math.ceil(10-now)+'초 안에 상대 체력 절반'; } else if(k==='leap') st='점프 '+Math.min(S.jump,8)+' / 8'; else if(k==='still'){ bad=S.dist>10; st=bad?'너무 움직였다':'움직인 거리 '+Math.round(S.dist)+' / 10칸'; }
    else if(k==='purge') st='끝날 때 체력 70% 이상 · 지금 '+Math.round(me.hp/me.max*100)+'%'; else if(k==='barrage') st='스킬 '+Math.min(S.cast,8)+' / 8'; else if(k==='long') st=now>=45?'조건을 채웠다 · 이기면 된다':'남은 '+Math.ceil(45-now)+'초 버티기';
    else if(k==='nopot'){ bad=S.pot>0; st=bad?'물약을 썼다':'물약 없이'; } else if(k==='noult'){ bad=S.ultN>0; st=bad?'궁극기를 썼다':'궁극기 없이'; } else if(k==='crit3') st='큰 타격 '+Math.min(S.crit,3)+' / 3'; else if(k==='nojump'){ bad=S.jump>0; st=bad?'점프했다':'점프 없이'; }
    else if(k==='close') st='붙어 싸운 시간 '+Math.min(8,Math.floor(S.close))+' / 8초'; else if(k==='far') st='떨어져 싸운 시간 '+Math.min(8,Math.floor(S.far))+' / 8초'; else if(k==='comeback') st=S.cb?'조건을 채웠다 · 이기면 된다':S.minR<=.3?'체력을 60% 위로 되돌린다':'체력 30% 아래까지';
    else if(k==='heal') st='회복 '+Math.min(25,Math.round(S.heal*100))+' / 25%'; else if(k==='move') st='움직인 거리 '+Math.min(60,Math.round(S.dist))+' / 60칸'; else if(k==='basiconly'){ bad=S.cast>0; st=bad?'스킬을 썼다':'기본 공격만'; } else if(k==='quick10'){ const left=Math.ceil(10-now); bad=left<0; st=bad?'시간이 지났다':'남은 '+left+'초'; } else if(k==='full'){ bad=S.r0-S.minR>.001; st=bad?'체력을 잃었다':'체력을 잃지 않는다'; }
    { const C=JW.TR[k]&&JW.TR[k][4]; if(C){ const P=[]; for(const c of C){ const v=jwTV(c[0],S,me,now),pc=JWPCT.has(c[0]),f=x=>pc?Math.round(x*100)+'%':c[0]==='time'||c[0]==='close'||c[0]==='far'||c[0]==='idle'?Math.floor(x)+'초':c[0]==='dist'?Math.round(x)+'칸':String(Math.round(x)); if(JWUP.has(c[0])&&(c[1]==='<='||c[1]==='<')&&!jwCmp(v,c[1],c[2])) bad=true; P.push(JWTVN[c[0]]+' '+f(v)+(c[1]==='>='||c[1]==='>'?' / '+f(c[2]):' (≤'+f(c[2])+')')); } st=P.join(' · '); } }
    txt=(bad?'시련 실패 · ':'시련 「'+nm+'」 · ')+st; } else txt='시련 「'+nm+'」 · '+jwTrialText(tr.k).replace('다음 싸움','이 싸움');
  { const y=jwTop(); if(y){ const v=(y+6)+'px'; if(h._top!==v){ h._top=v; h.style.top=v; } } } if(h.textContent!==txt) h.textContent=txt; if(h._bad!==bad){ h._bad=bad; h.classList.toggle('bad',bad); } if(h.hidden) h.hidden=false; }
/* 싸움 중에 뜨는 주시 줄(화면 오른쪽 위). 방장 · 혼자는 제 표시에서, 손님은 방장이 알려 준 것에서 읽는다 */
const JWT={n:0,stale:null,run:false,al:new Set()};
function jwTick(){ let src=null; try{ if(running&&!practice){ if(NET.client) src=NET.twMe&&NET.twMe.jw&&NET.twMe.jw.live; else if(twOn()&&TW.jw) src=TW.jw.live; } }catch(x){}
  let box=$('jw-tick'); if(!running){ JWT.run=false; if(box&&box.firstChild) box.replaceChildren(); return; }
  if(!JWT.run){ JWT.run=true; JWT.n=0; JWT.al=new Set(NET.client&&NET.twMe&&NET.twMe.jw&&Array.isArray(NET.twMe.jw.ally)?NET.twMe.jw.ally:[]); JWT.stale=NET.client&&Array.isArray(src)?src.join('|'):null; }
  let al=[]; try{ if(NET.client) al=(NET.twMe&&NET.twMe.jw&&NET.twMe.jw.ally)||[]; else if(twOn()&&me) al=JWA.filter(x=>x.e!==me.id).map(x=>x.s); }catch(x){}
  const put=(el)=>{ if(!box){ box=jwEl('div','jw-box'); box.id='jw-tick'; document.body.appendChild(box); } { const y=jwTop(),ch=$('jw-hud'); if(y){ const v=(y+6+(ch&&!ch.hidden?30:0))+'px'; if(box._top!==v){ box._top=v; box.style.top=v; } } } box.appendChild(el); setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>el.remove(),450); },5200); while(box.children.length>4) box.firstChild.remove(); };
  for(const s of al){ if(typeof s!=='string'||JWT.al.has(s)) continue; JWT.al.add(s); const i=s.indexOf("|'"),el=jwLineEl(i>0?s.slice(i+1):s,-1)[0]; el.classList.add('al'); if(i>0){ const t=jwEl('span','jw-fb',s.slice(0,i).slice(0,16)); t.style.setProperty('--c','var(--ink)'); el.insertBefore(t,el.firstChild); } put(el); }
  if(!Array.isArray(src)) return; if(JWT.stale!=null){ if(src.join('|')===JWT.stale) return; JWT.stale=null; JWT.n=0; }
  if(src.length<JWT.n) JWT.n=0; if(src.length===JWT.n) return;
  let pf=-1; for(;JWT.n<src.length;JWT.n++){ const r=jwLineEl(String(src[JWT.n]),pf); pf=r[1]; put(r[0]); } }
setInterval(()=>{ try{ jwHud(); }catch(x){} try{ jwTick(); }catch(x){} },250);

/* ── 화면 ── */
/* 3.0.2: 진영마다 글씨체와 색을 달리한다(글씨체를 못 받으면 원래 글씨체로 보인다) · 알림 종류마다 딱지 · 싸움 중 시련 표시 */
const JWCSS='.jw-box .ln{position:relative;padding:3px 0 3px 9px;border-left:2px solid var(--c,var(--line));margin:3px 0}.jw-box.fresh .ln{animation:jwin .45s both}.jw-box.fresh .ln:nth-of-type(2){animation-delay:.12s}.jw-box.fresh .ln:nth-of-type(3){animation-delay:.24s}.jw-box.fresh .ln:nth-of-type(4){animation-delay:.36s}.jw-box.fresh .ln:nth-of-type(n+5){animation-delay:.48s}@keyframes jwin{from{opacity:0;transform:translateX(-6px)}to{opacity:1;transform:none}}@media (prefers-reduced-motion:reduce){.jw-box.fresh .ln{animation:none}}'
 +'.jw-fb{display:inline-block;font:600 10.5px/1.5 var(--body);letter-spacing:.06em;border:1px solid var(--c,var(--line));color:var(--c,var(--muted));border-radius:4px;padding:0 5px;margin-right:6px;vertical-align:1px;white-space:nowrap}.jw-box .nm{color:var(--c,var(--gold))}'
 +'.jw-box .ln.q{border-left-color:transparent;padding-left:22px;font-style:normal;color:var(--c,var(--muted));font-size:15px;line-height:1.5;text-shadow:0 0 10px color-mix(in srgb,var(--c,#fff) 40%,transparent)}'
 +'.jw-box .ln.inv{background:linear-gradient(90deg,color-mix(in srgb,var(--c,#e3c377) 16%,transparent),transparent);border-radius:0 6px 6px 0}.jw-box .ln.fail{color:var(--muted)}'
 +'.jw-box .jf0,.jw-card b.jf0,.jw-chip.jf0{font-family:var(--display);font-weight:600;letter-spacing:.04em}'
 +'.jw-box .jf1,.jw-card b.jf1,.jw-chip.jf1{font-family:"Kirang Haerang",var(--display);font-weight:400;font-size:1.22em;letter-spacing:.03em}'
 +'.jw-box .jf2,.jw-card b.jf2,.jw-chip.jf2{font-family:"Song Myung",var(--display);font-weight:400;font-size:1.08em;text-shadow:0 0 8px rgba(255,80,100,.5)}'
 +'.jw-box .jf3,.jw-card b.jf3,.jw-chip.jf3{font-family:"Do Hyeon",var(--body);font-weight:400;font-size:1.1em}'
 +'.jw-box .jf4,.jw-card b.jf4,.jw-chip.jf4{font-family:"Nanum Brush Script",var(--display);font-weight:400;font-size:1.5em;line-height:1}'
 +'.jw-box .jf5,.jw-card b.jf5,.jw-chip.jf5{font-family:"Gugi",var(--body);font-weight:400;letter-spacing:.05em}'
 +'.jw-box .jf6,.jw-card b.jf6,.jw-chip.jf6{font-family:"Orbit",var(--mono,monospace);font-weight:400;letter-spacing:.05em;word-spacing:-.3em}'
 +'.jw-card b{color:var(--c,var(--ink))}.jw-card p{font-size:13.5px}'
 +'.jw-box .ln.iv{background:linear-gradient(90deg,color-mix(in srgb,var(--c,#e3c377) 22%,transparent),transparent);border-radius:0 6px 6px 0}.jw-more summary{font-size:12.5px;color:var(--muted);padding:6px 0;cursor:pointer}'
 +'#jw-tick{position:fixed;right:max(8px,env(safe-area-inset-right,0px));top:120px;z-index:6;pointer-events:none;width:min(58vw,400px);display:flex;flex-direction:column;align-items:flex-end;gap:3px;border:0;background:none;padding:0;margin:0}#jw-tick{contain:layout style}#jw-tick .ln{background:rgba(8,12,28,.8);border-radius:0 8px 8px 0;padding:3px 8px;margin:0;font-size:12px;line-height:1.45;color:var(--ink);max-width:100%;animation:none;transition:opacity .4s}#jw-tick [class*="jf"]{font-family:var(--body);font-size:1em;font-weight:700;letter-spacing:0;line-height:inherit;text-shadow:none}#jw-tick .ln.out{opacity:0}#jw-tick .ln.al{opacity:.86;border-left-style:dashed}#jw-tick .ln.q{font-size:12.5px;padding-left:12px;text-shadow:none}#jw-tick .ln.iv{background:rgba(8,12,28,.86);border-left-width:4px}'
 +'#jw-hud{position:fixed;right:max(8px,env(safe-area-inset-right,0px));top:calc(env(safe-area-inset-top,0px) + 64px);z-index:6;pointer-events:none;font:600 12.5px/1.4 var(--body);padding:3px 12px;border-radius:999px;border:1px solid var(--warn,#f0b062);color:var(--warn,#f0b062);background:rgba(8,12,28,.78);white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}#jw-hud.bad{border-color:var(--line);color:var(--muted)}';
const JWNM=JW.B.slice().sort((a,b)=>b.t.length-a.t.length);
/* 알림 한 줄을 꾸민다: 진영 딱지 · 존재 이름(진영 글씨체) · 종류 딱지. 돌려주는 것은 [줄, 진영 번호] */
function jwLineEl(s,pf){ jwFonts(); if(s[0]==='“'){ const q=jwEl('div','ln q'+(pf>=0?' jf'+pf:''),s); if(pf>=0) q.style.setProperty('--c',JW.FCOL[JW.F[pf]]); return [q,pf]; }
  let t=s; if(t[0]==="'"&&t[t.length-1]==="'") t=t.slice(1,-1); const d=jwEl('div','ln'),tag=(x,c)=>{ const e=jwEl('span','jw-fb',x); if(c) e.style.setProperty('--c',c); return e; };
  const m=/^(성좌|혼돈|사악|영웅|전설|이계|외차원)(, |의 존재들)/.exec(t); let fi=-1;
  if(m&&m[2]!==', '){ fi=JW.F.indexOf(m[1]); const c=JW.FCOL[m[1]]; d.style.setProperty('--c',c); d.append(tag('반목','var(--bad,#ff7d8c)'),jwEl('span','nm jf'+fi,m[1]),t.slice(m[1].length)); return [d,fi]; }
  const rest=m?t.slice(m[0].length):t,b=JWNM.find(x=>rest.startsWith(x.t)&&(!m||x.f===m[1]))||(m?JWNM.find(x=>rest.startsWith(x.t)):null);
  if(b){ fi=JW.F.indexOf(b.f); d.style.setProperty('--c',JW.FCOL[b.f]); const after=rest.slice(b.t.length);
    if(m) d.appendChild(tag(b.f)); else d.appendChild(tag(/시련/.test(after)?'시련':/초대/.test(after)?'초대':'가호','var(--gold)'));
    if(/초대합니다/.test(after)) d.classList.add('inv'); if(/^. (.{1,20}에게 )?개입합니다\. 「/.test(after)){ d.classList.add('iv'); d.appendChild(tag('개입','var(--gold)')); } d.append(jwEl('span','nm jf'+fi,b.t),after); return [d,fi]; }
  const k=/넘지 못했/.test(t)?['시련','fail']:/시련/.test(t)?['시련','']:/훼방/.test(t)?['반목','']:/부릅니다/.test(t)?['부름','']:/지켜본 존재/.test(t)?['종합','']:['알림','']; d.appendChild(tag(k[0],k[1]?'':'var(--gold)')); if(k[1]) d.classList.add(k[1]); d.appendChild(document.createTextNode(t)); return [d,-1]; }
{ const st=document.createElement('style');
  st.textContent='.jw-box{border:1px solid var(--line);border-radius:10px;background:#0a0f24;padding:8px 10px;margin:8px 0}.jw-box h3{margin:0 0 4px;font-size:12px;letter-spacing:.2em;color:var(--gold)}.jw-box .ln{font-size:13px;line-height:1.6;color:var(--ink);word-break:keep-all;padding:1px 0}.jw-box .ln.q{color:var(--muted);padding-left:10px;font-style:italic}'
   +'.jw-card{display:block;width:100%;text-align:left;border:1px solid var(--line);border-left:3px solid var(--c,var(--gold));border-radius:2px 10px 10px 2px;background:var(--deep);color:var(--ink);font:inherit;padding:8px 10px;margin:6px 0}.jw-card b{font:600 14.5px var(--display)}.jw-card i{font-style:normal;font-size:11.5px;margin-left:6px;color:var(--c,var(--gold))}.jw-card p{margin:3px 0 0;font-size:12.5px;line-height:1.5;color:var(--ink)}.jw-card small{display:block;margin-top:2px;font-size:11.5px;color:var(--muted)}'
   +'.jw-row{display:flex;gap:8px;margin:6px 0}.jw-row>button{flex:1 1 0;margin:0!important;min-width:0}.jw-tr{border-left:3px solid var(--warn);padding:4px 8px;margin:6px 0;font-size:12.5px;line-height:1.55;background:var(--deep);border-radius:2px 8px 8px 2px}.jw-tr b{color:var(--warn)}'
   +'.jw-chip{display:inline-block;font-size:12px;line-height:1.7;padding:0 9px;border-radius:999px;border:1px solid var(--c,var(--line));color:var(--c,var(--ink));margin:2px 4px 2px 0;white-space:nowrap}#jwv{z-index:30}'
   +JWCSS;
  document.head.appendChild(st); }
/* 싸움 화면 위 칸(체력 줄)의 아래 끝. 화면 크기가 바뀔 때와 2초마다만 다시 잰다(잴 때마다 화면을 다시 계산하게 되므로) */
const JWTOP={y:0,at:0}; addEventListener('resize',()=>{ JWTOP.at=0; });
function jwTop(){ const t=performance.now(); if(t-JWTOP.at>2000){ JWTOP.at=t; try{ const hb=$('hud'),r=hb&&hb.getBoundingClientRect(); if(r&&r.height) JWTOP.y=Math.round(r.bottom); }catch(x){} } return JWTOP.y; }
/* 진영 글씨체는 주시가 처음 화면에 뜰 때 받는다(게임을 여는 데 걸리는 시간을 줄인다) */
function jwFonts(){ if(jwFonts.on) return; jwFonts.on=1; try{ const l=document.createElement('link'); l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family=Kirang+Haerang&family=Song+Myung&family=Do+Hyeon&family=Nanum+Brush+Script&family=Gugi&family=Orbit&display=swap'; document.head.appendChild(l); }catch(x){} }
function jwEl(tag,cls,txt){ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
function jwCard(b,tier,attr,val,extra){ jwFonts(); const c=jwEl('button','jw-card'); c.type='button'; c.style.setProperty('--c',JW.FCOL[b.f]); if(attr) c.setAttribute(attr,val); const G=JW.GT[b.g]; c.append(jwEl('b','jf'+JW.F.indexOf(b.f),b.t),jwEl('i','',b.f+(b.f2?' · '+b.f2:'')+' · 가호 「'+G[0]+'」 '+tier+'단계'),jwEl('p','',JW.fxText(G[2],tier))); if(extra) c.appendChild(jwEl('small','',extra)); return c; }
/* J = 지금 보는 사람의 표시(방장 · 혼자는 TW.jw, 손님은 twme.jw). guest면 고른 것을 방장에게 보낸다 */
function jwBlock(J,guest){ const box=jwEl('div','jw-box'); box.id='jw-box'; if(guest) box.dataset.g='1'; const nG=Object.keys(J.g).length;
  if(!J.last.length&&!J.inv&&!J.call&&!J.tr&&!nG&&!J.sp.length) return null;
  box.appendChild(jwEl('h3','','주시'));
  { const sig=J.last.join('|'),t=Date.now(); if(sig!==jwBlock.sig){ jwBlock.sig=sig; jwBlock.at=t; } if(sig&&t-(jwBlock.at||0)<900) box.classList.add('fresh'); }
  { /* 종합 · 시련 · 초대 같은 알림을 먼저, 지켜본 줄은 그 뒤에(여섯 줄이 넘으면 접는다) */ const sysL=[],seeL=[]; let pf=-1,was=0; for(const s of J.last){ const r=jwLineEl(s,pf),see=s[0]==='“'?was:/^'(성좌|혼돈|사악|영웅|전설|이계|외차원), /.test(s)&&!/초대합니다\.'$/.test(s); pf=r[1]; was=see; (see?seeL:sysL).push(r[0]); }
    for(const el of sysL) box.appendChild(el); let cut=Math.min(seeL.length,6); if(cut<seeL.length&&seeL[cut].classList.contains('q')) cut++; for(const el of seeL.slice(0,cut)) box.appendChild(el);
    if(seeL.length>cut){ const d=jwEl('details','jw-more'),sm=jwEl('summary','','나머지 알림 '+(seeL.length-cut)+'줄 보기'); d.appendChild(sm); for(const el of seeL.slice(cut)) d.appendChild(el); box.appendChild(d); } }
  if(J.tr){ const b=JW.BY[J.tr.by],t=jwEl('div','jw-tr'); t.append(jwEl('b','',"위업 재현의 시련 · "+b.t),document.createElement('br'),'「'+(JW.TR[J.tr.k]||JW.TR.fast)[0]+'」',document.createElement('br'),'조건 : '+jwTrialText(J.tr.k),document.createElement('br'),'보상 : '+JW.trReward(J.tr.k)+' · '+b.t+'의 호감'); box.appendChild(t); }
  if(J.hex) box.appendChild(jwEl('div','ln','· '+J.hex+'의 훼방: 다음 싸움 상대의 체력 +'+Math.round(JW.N.hexHp*100)+'% · 이기면 증표 '+JW.N.hexGold+'개'));
  if(J.inv){ const b=JW.BY[J.inv],op=JW.OPP[b.f]; box.appendChild(jwCard(b,(J.g[b.id]|0)+1,null,null,'초대를 받으면 이 가호를 받고, 부름에 늘 나온다(한 등반에 '+JW.N.sponsors+'명까지)'+(op?' · '+op+'의 존재들이 못마땅해한다':''))); const r=jwEl('div','jw-row'),y=jwEl('button','ghost','초대를 받는다'),n=jwEl('button','ghost','받지 않는다'); y.type=n.type='button'; y.dataset.jw='inv:1'; n.dataset.jw='inv:0'; r.append(y,n); box.appendChild(r); }
  if(J.call){ box.appendChild(jwEl('div','ln','부름 · 가호를 하나 고른다')); J.call.forEach((id,i)=>{ const b=JW.BY[id],fv=J.fv[id]|0; box.appendChild(jwCard(b,(J.g[id]|0)+1,'data-jw','call:'+i,(J.sp.includes(id)?'나를 초대한 존재':fv?'호감 '+fv:'처음 보는 존재'))); }); const s=jwEl('button','ghost','건너뛴다'); s.type='button'; s.dataset.jw='call:-1'; s.style.cssText='width:100%;margin:2px 0 0'; box.appendChild(s); }
  if(nG||J.sp.length){ const m=jwEl('button','ghost','가호 '+nG+'개'+(J.sp.length?' · 나를 초대한 존재 '+J.sp.length:'')+' 보기'); m.type='button'; m.dataset.jw='view'; m.style.cssText='width:100%;margin:6px 0 0;min-height:40px;font-size:13px'; box.appendChild(m); }
  return box; }
function jwPlace(body,J,guest){ if(!body) return; const old=body.querySelector('#jw-box'); if(old) old.remove(); const b=jwBlock(J,guest); if(!b) return; const at=body.querySelector('.sum294')||body.querySelector('header')||body.firstElementChild; if(at&&at.parentElement===body) at.after(b); else body.insertBefore(b,body.firstChild); }
{ const ts=towerScreen; towerScreen=function(lost){ jwFonts(); const r=ts.apply(this,arguments); try{ if(!lost&&typeof TW!=='undefined'&&TW&&!NET.client) jwPlace($('tw-body'),jwOf(),false); }catch(x){ console.error('주시 화면',x); } return r; }; }
{ const cm=coMine; coMine=function(){ const r=cm.apply(this,arguments); try{ const d=NET.twMe; if(d&&d.jw) jwPlace($('co-mine'),d.jw,true); }catch(x){ console.error('주시 화면(손님)',x); } return r; }; }
/* 가호 · 호감 보기 */
function jwView(J){ let v=$('jwv'); if(!v){ v=document.createElement('div'); v.className='overlay'; v.id='jwv'; document.body.appendChild(v); } const w=jwEl('div','wrap'); w.innerHTML=head('GAHO','주시와 가호','이번 등반에서 받은 것');
  const add=(t)=>w.appendChild(jwEl('h2','',t)); add('가호'); const G=Object.keys(J.g); if(!G.length) w.appendChild(jwEl('p','note','아직 받은 가호가 없다. 초대를 받거나, 부름에서 고르면 생긴다.')); for(const id of G) w.appendChild(jwCard(JW.BY[id],J.g[id],null,null,J.sp.includes(id)?'나를 초대한 존재':''));
  add('호감'); const F=Object.keys(J.fv).filter(id=>J.fv[id]>0).sort((a,b)=>J.fv[b]-J.fv[a]).slice(0,24); if(!F.length) w.appendChild(jwEl('p','note','아직 눈여겨보는 존재가 없다.')); const box=jwEl('div',''); for(const id of F){ const b=JW.BY[id],c=jwEl('span','jw-chip jf'+JW.F.indexOf(b.f),b.t+' '+J.fv[id]); c.style.setProperty('--c',JW.FCOL[b.f]); box.appendChild(c); } w.appendChild(box);
  w.appendChild(jwEl('p','note','호감이 '+JW.N.invite+'이 되면 초대가 온다. 부름은 '+JW.N.callEvery+'층마다 온다. 가호는 '+JW.N.tierMax+'단계까지 오른다.'));
  const d=jwEl('div','dock'),x=jwEl('button','ghost','닫기'); x.type='button'; x.dataset.jw='close'; d.appendChild(x); w.appendChild(d); v.replaceChildren(w); v.hidden=false; v.scrollTop=0; }
/* 도감(기록 탭): 만난 존재 */
function jwDex(){ jwFonts(); let v=$('jwv'); if(!v){ v=document.createElement('div'); v.className='overlay'; v.id='jwv'; document.body.appendChild(v); } const w=jwEl('div','wrap'),met=Object.keys(JWR.seen).length; w.innerHTML=head('WATCHERS','주시 도감','만난 존재 '+met+' / '+JW.B.length);
  for(const f of JW.F){ const L=JW.B.filter(b=>b.f===f),m=L.filter(b=>JWR.seen[b.id]); const h=jwEl('h2','',f+' '); h.appendChild(jwEl('small','',m.length+' / '+L.length)); w.appendChild(h); const box=jwEl('div','');
    for(const b of L.slice().sort((a,c)=>(JWR.seen[c.id]|0)-(JWR.seen[a.id]|0))){ const n=JWR.seen[b.id]|0,c=jwEl(n?'button':'span','jw-chip'+(n?' jf'+JW.F.indexOf(f):''),n?b.t+' '+n:'???'); if(n){ c.type='button'; c.dataset.jw='dex:'+b.id; c.style.cssText='background:none;cursor:pointer'; } c.style.setProperty('--c',n?JW.FCOL[f]:'var(--line)'); box.appendChild(c); } w.appendChild(box); }
  const info=jwEl('div',''); info.id='jw-dexinfo'; w.appendChild(info); w.appendChild(jwEl('p','note','등반에서 싸움을 이기면 지켜보던 존재가 알림을 남긴다. 만난 존재의 이름을 누르면 가호가 보인다.'));
  const d=jwEl('div','dock'),x=jwEl('button','ghost','닫기'); x.type='button'; x.dataset.jw='close'; d.appendChild(x); w.appendChild(d); v.replaceChildren(w); v.hidden=false; v.scrollTop=0; }
{ const dr=drawRec; drawRec=function(){ const r=dr.apply(this,arguments); try{ const el=$('rec'); if(el&&!el.querySelector('#jw-dexb')){ const b=jwEl('button','ghost','주시 도감 · 만난 존재 '+Object.keys(JWR.seen).length+' / '+JW.B.length); b.type='button'; b.id='jw-dexb'; b.dataset.jw='dexopen'; b.style.cssText='width:100%;margin:8px 0'; const hs=[...el.querySelectorAll('h2')],at=hs.find(x=>/^업적/.test(x.textContent.trim())); if(at) at.before(b); else el.appendChild(b); } }catch(x){} return r; }; }
document.addEventListener('click',e=>{ const b=e.target&&e.target.closest&&e.target.closest('[data-jw]'); if(!b) return; const v=b.dataset.jw; e.stopPropagation();
  if(v==='close'){ const o=$('jwv'); if(o) o.hidden=true; return; } if(v==='dexopen') return jwDex();
  if(v.indexOf('dex:')===0){ const x=JW.BY[v.slice(4)],box=$('jw-dexinfo'); if(x&&box){ box.replaceChildren(jwCard(x,1,null,null,'만난 횟수 '+(JWR.seen[x.id]|0)+(x.q.length?' · “'+x.q[0]+'”':''))); box.scrollIntoView({block:'nearest'}); } return; }
  const guest=!!b.closest('#co-mine');
  if(v==='view') return jwView(guest?(NET.twMe&&NET.twMe.jw)||jwPub(jwNew()):jwOf());
  const [k,i]=v.split(':'); if(k!=='inv'&&k!=='call') return;
  if(guest){ if(NET.client&&NET.tx&&!running){ try{ NET.tx.send({t:'twc',a:'jw',k,i:+i}); }catch(x){} b.disabled=true; } return; }
  if(NET.client||typeof TW==='undefined'||!TW||TW.on||running) return; if(jwChoose(k,+i)){ twStore(); towerScreen(); if(typeof coTellAll==='function'&&coOn()) try{ coTellAll(); }catch(x){} } },true);
/* 기록 지우기: 도감도 지운다 */
{ const ra=resetAll; resetAll=function(){ try{ JWR={seen:{},got:{}}; jwSave(); }catch(x){} return ra.apply(this,arguments); }; }

/* ════════ 3.2.0: 물약을 쓴 것 세기 · 새 시너지 셋(주시 · 위업 · 후원) · 새 권능 열둘 ════════
   새 시너지의 효과는 위의 싸움 시작 겹과 jwLive · jwIvTry · jwAfter에 들어 있다(tOf로 단계를 본다). 점수는 아래 권능과 문장이 준다.
   새 권능은 레벨이 없다(PLFLAT). 주는 피해를 올리는 것은 등반의 합적용에 들게 한 번 감싼다 */
{ const pu=potUse; potUse=function(i,u){ let b0=0,who=null; try{ who=u||me; if(!NET.client&&who&&twOn()){ const B=twBagOf(who); b0=((B&&B.pot)||[]).reduce((a,q)=>a+(q.n|0),0); } }catch(x){} const r=pu.apply(this,arguments); try{ if(!NET.client&&who&&twOn()){ const B=twBagOf(who),b1=((B&&B.pot)||[]).reduce((a,q)=>a+(q.n|0),0); if(b1<b0) jwStat(who).pot++; } }catch(x){} return r; }; }
for(const d of [['주시','성향',[2,4],['싸움 중 주시 알림이 뜨면 6초 동안 주는 피해 +10%','주시 알림이 뜰 확률 2배 · 알림이 뜰 때마다 체력 3% 회복']],
  ['위업','성향',[2,3],['위업 재현의 시련이 걸린 싸움에서 주는 피해 +12% · 받는 피해 -8%','시련이 걸릴 확률 2배 · 시련을 넘으면 보상 2배']],
  ['후원','성향',[2,4],['가진 가호 하나마다 최대 체력 +2%(최대 +12%)','개입을 받을 확률 2배 · 한 싸움에 이로운 개입을 한 번 더 받는다']]]){
  if(hasK(SY,d[0])) continue; SYDEF.push(d); SY[d[0]]={name:d[0],group:d[1],tiers:d[2],tx:d[3]}; SYN_NAMES.push(d[0]);
  POWERS['sg:'+d[0]]=Object.assign(modHooks({deal:2}),{name:d[0]+'의 문장',lv:4,tier:'4',src:'3.2',syn:[d[0]],text:'「'+d[0]+'」 시너지 1점.\n주는 모든 피해 2% 증가.'}); }
{ const made=['sg:주시','sg:위업','sg:후원'],N=(name,lv,syn,mods,text,hooks)=>{ const base=mods?modHooks(mods):{}; POWERS['n:'+name]=Object.assign(base,hooks||{},{name,lv,tier:String(lv),src:'3.2',syn,text:[base.text,text].filter(Boolean).join('\n')}); made.push('n:'+name); };
  N('지켜보는 눈',2,['주시'],{deal:3});
  N('이야기꾼',4,['주시'],null,'싸움을 이겼을 때 그 싸움을 지켜본 존재가 있으면 증표 +1.');
  N('관심의 무게',5,['주시','맹공'],null,'이번 싸움에서 주시 알림이 뜬 횟수마다 주는 피해 3% 증가. (최대 12%)',{modDeal:(e,t,a)=>a*(1+Math.min(.12,.03*jwStat(e).live))});
  N('시련의 흉터',3,['위업'],{take:4});
  N('위업의 계승자',6,['위업','역경'],null,'시련을 넘을 때마다 기본 공격 피해 +1. (최대 +8)',{modDeal:(e,t,a,l,o)=>o&&o.basic&&!o.amp?a+twGrow('n:위업의 계승자',e):a});
  N('재현',7,['위업','연마'],null,'궁극기를 쓰면 8초 동안 스킬 피해 20% 증가.',{onCast(e,sl,P){ if(sl==='ult'&&P) P.u=now+8; },modDeal:(e,t,a,l,o,P)=>P&&P.u>now&&!(o&&(o.basic||o.amp))?a*1.2:a});
  N('후원자의 인장',2,['후원'],{hp:40});
  N('맹약',5,['후원','철벽'],null,'가진 가호 하나마다 받는 피해 1.5% 감소. (최대 9%)',{modTake:(e,src,a)=>src===e||!(a>0)?a:a*(1-Math.min(.09,.015*(e._jwG|0)))});
  N('총애',8,['후원','생명'],null,'개입을 받을 때마다 체력을 5% 회복한다.');
  N('이방인의 긍지',6,['역경','주시'],null,'해로운 개입을 받으면 10초 동안 주는 피해 20% 증가.');
  N('흐릿한 재현',7,['연격','위업'],null,'기본 공격 10번마다 기본 공격의 200%만큼 추가 피해.',{basic(e,t,P){ if(!P) return; P.n=(P.n||0)+1; if(P.n>=10){ P.n=0; if(t&&!t.dead) damage(e,t,e.atk*2,'흐릿한 재현',{amp:true}); } }});
  N('눈 밖의 걸음',9,['주시'],{deal:6},'못마땅해하는 존재의 해로운 개입을 받지 않는다.');
  /* 3.3.0: 시너지 다섯(혼돈 · 이계 · 희망 · 절망 · 가중)과 권능 스물셋. 이름은 원문의 낱말(파편 · 가중치 · 번제 · 칭호 · 권능 이름)에서 가져왔다 */
  for(const d of [['혼돈','힘',[2,4],['싸움마다 주는 피해 +0~14% 가운데 무작위','내 체력 30% 아래에서 받는 피해 -15% · 매초 체력 1% 회복']],
    ['이계','힘',[2,4],['싸움을 시작하고 5초 뒤 가장 가까운 상대가 3초 동안 받는 피해 +15%','그 뒤로도 12초마다 되풀이된다']],
    ['희망','성향',[2,4],['내 체력이 70% 이상일 때 주는 피해 +10%','싸움마다 한 번, 체력이 30% 아래로 떨어지면 최대 체력의 15% 회복']],
    ['절망','성향',[2,4],['잃은 체력 10%마다 주는 피해 +2%','내 체력 30% 아래에서 스킬 재사용 대기시간이 30% 빨리 돈다']],
    ['가중','성향',[2,3],['적을 쓰러뜨릴 때마다 그 싸움 동안 주는 피해 +4%(최대 +16%)','싸움을 이기면 30% 확률로 증표 +2']]]){
    if(hasK(SY,d[0])) continue; SYDEF.push(d); SY[d[0]]={name:d[0],group:d[1],tiers:d[2],tx:d[3]}; SYN_NAMES.push(d[0]); POWERS['sg:'+d[0]]=Object.assign(modHooks({deal:2}),{name:d[0]+'의 문장',lv:4,tier:'4',src:'3.3',syn:[d[0]],text:'「'+d[0]+'」 시너지 1점.\n주는 모든 피해 2% 증가.'}); made.push('sg:'+d[0]); }
  N('희망의 파편',3,['희망'],{heal:10});
  N('절망의 파편',3,['절망'],{brave:8});
  N('여명',5,['희망','성광'],null,'싸움을 시작할 때 최대 체력의 8%만큼 보호막을 얻는다.');
  N('밤하늘',5,['절망','심연'],null,'내 체력이 50% 이하일 때 준 피해의 4%만큼 체력을 회복한다.',{onDeal(e,t,a,l,o){ if(a>0&&!(o&&o.amp)&&e.hp<=e.max*.5) heal(e,a*.04,true); }});
  N('번제',7,['절망','화염'],null,'싸움을 시작할 때 최대 체력의 10%를 잃고, 그 싸움 동안 주는 피해 14% 증가.');
  N('업의 가중',4,['가중'],{killheal:12});
  N('모든 세상에 내걸린 업',7,['가중','사냥'],null,'적을 쓰러뜨릴 때마다 30% 확률로 이번 등반 동안 주는 피해 1% 증가. (최대 10%)',{onKill(e){ if(Math.random()<.3&&twGrowAdd('n:모든 세상에 내걸린 업',1,10,e)) say(e,'가중 +1','#e3c377'); },modDeal:(e,t,a)=>a*(1+twGrow('n:모든 세상에 내걸린 업',e)/100)});
  N('원형',6,['가중','강철'],null,'낀 장비 하나마다 주는 피해 2% 증가 · 받는 피해 1% 감소.');
  N('기어드는 혼돈',6,['혼돈','질풍'],{dodge:6});
  N('혼돈의 잔',5,['혼돈','생명'],null,'받는 회복 효과가 0~40% 사이에서 무작위로 늘어난다.',{modHeal:(e,a)=>a*(1+Math.random()*.4)});
  N('뒤섞인 운명',8,['혼돈'],null,'스킬을 쓸 때 15% 확률로 그 스킬의 재사용 대기시간이 절반이 된다.',{onCast(e,sl){ if(sl==='b'||sl==='crouch'||sl==='jump'||sl==='ult') return; if(Math.random()<.15&&e.cd[sl]>0){ e.cd[sl]*=.5; say(e,'뒤섞임','#d08cff'); } }});
  N('이계의 영혼',5,['이계'],{ten:15});
  N('이계의 균열',7,['이계','속박'],null,'기본 공격이 8% 확률로 상대를 0.6초 동안 묶는다.',{onDeal(e,t,a,l,o){ if(o&&o.basic&&!o.amp&&t&&!t.dead&&Math.random()<.08) add(t,'root',.6,0,{by:e}); }});
  N('눈을 뜬 자',6,['이계','주시'],null,'싸움 중 주시 알림이 뜰 때마다 모든 재사용 대기시간 1초 감소.');
  N('희미한 빛',3,['성좌','주시'],null,'성좌의 눈에 두 배로 잘 띈다.');
  N('모험가',3,['선봉','주시'],null,'영웅과 전설의 눈에 두 배로 잘 띈다. 혼돈과 이계는 지켜보지 않는다.');
  N('신성지체',6,['성좌','철벽'],{take:5,ten:10});
  N('궤성흔',8,['성좌','역경'],null,'해로운 상태에 걸리면 2초 동안 받는 피해 20% 감소.',{onStatus(e,k,t){ e._gsh=now+2; return t; },modTake:(e,src,a)=>src!==e&&a>0&&e._gsh>now?a*.8:a});
  N('열두 위업의 그림자',4,['위업'],null,'시련을 넘지 못하고 이겨도 증표 4개를 얻는다.');
  N('만계의 메아리',4,['주시','후원'],null,'한 싸움에 주시 알림이 한 줄 더 뜰 수 있다.');
  N('세상에 외치는 소리',2,['주시'],null,'싸움이 끝난 뒤 주시 알림이 뜰 확률이 2배가 된다.');
  N('거대한 그릇',9,['후원'],null,'가진 가호가 모두 한 단계 높게 듣는다. (가장 높은 단계는 그대로)');
  N('흐릿한 신격',8,['성좌','후원'],null,'초대에 필요한 호감이 1 줄어든다.');
  N('흐릿한 악성',8,['절망','후원'],null,'반목이 걸린 싸움에서 주는 피해 15% 증가.');
  for(const id of made){ const P=POWERS[id]; if(id.slice(0,3)!=='sg:') PLFLAT.add(id); if(typeof P.modDeal==='function'){ const f=P.modDeal; P.modDeal=function(e,x,amt){ const r=f.apply(this,arguments); if(typeof r!=='number'||typeof amt!=='number') return r; if(e&&e._addOn&&amt>0){ e._addD+=(r-amt)/amt; return amt; } return r; }; } } }

/* 3.4.0: 시너지마다 연계 효과(1단계부터)와 눈여겨보는 존재를 시너지 설명에 붙인다 */
{ const sd=syDexWin; syDexWin=function(){ const r=sd.apply(this,arguments); try{ const h=document.querySelector('#sywin .brand p, #sywin header p'); if(h) h.textContent='시너지 '+SYN_NAMES.length+'개 · 누르면 그 시너지를 가진 캐릭터가 보인다'; }catch(x){} return r; }; }
for(const k of Object.keys(JW.SYX)){ const Y=SY[k]; if(!Y||Y._bond) continue; Y._bond=1; Y.tx[0]=Y.tx[0]+' · 연계: '+JW.SYX[k][1]; Y.lore=(Y.lore?Y.lore+' ':'')+'눈여겨보는 존재: '+JW.SYX[k][2].join(' · '); }
