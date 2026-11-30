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
  const t=s.tr; o.tr=t&&typeof t==='object'&&JW.has(t.by)&&(t.k==='fast'||t.k==='safe')?{by:t.by,k:t.k}:null; o.hex=JW.F.includes(s.hex)?s.hex:''; o.w=N(s.w,0,9999); const ev=s.ev&&typeof s.ev==='object'?s.ev:{}; for(const k of ['rest','path','dup','chat']) if(ev[k]) o.ev[k]=1;
  B.jw=o; return o; }
const jwOf=()=>jwFixBag(TW);
/* 알림 한 줄: 원문 꼴(작은따옴표 한 줄 · …합니다체) */
const jwLine=(b,what)=>"'"+b.f+', '+b.t+josa(b.t,'이/가')+' '+what+".'";
const jwTrialText=k=>k==='fast'?'다음 싸움을 '+JW.N.t.trialFast+'초 안에 끝낸다':'다음 싸움에서 체력을 최대 체력의 '+Math.round(JW.N.t.trialSafe*100)+'% 넘게 잃지 않는다';

/* ── 싸움 동안 사람마다 세는 것(스킬 · 점프 · 기본 공격 횟수 · 가장 낮았던 체력 · 움직인 거리) ── */
const JWS=new Map();
const jwStat=e=>{ let s=JWS.get(e.id); if(!s){ s={cast:0,jump:0,basic:0,r0:e.max>0?e.hp/e.max:1,minR:1,dist:0,x:e.x,y:e.y,rd:Math.random(),rt:Math.random(),hit:0,hitN:0,crit:0,kills:0,ultN:0,live:0,lastT:-9,fired:{},fv:{},ivN:0,ivBad:0,ivAll:0,buf:{}}; s.minR=s.r0; JWS.set(e.id,s); } return s; };
{ const c0=cast; cast=function(e,slot){ const r=c0.apply(this,arguments); try{ if(r&&!benching&&twOn()&&e&&e.team===0&&(e===me||e.net)){ const s=jwStat(e); if(slot==='b') s.basic++; else if(slot==='jump') s.jump++; else if(slot!=='crouch') s.cast++; if(slot==='ult') s.ultN++; } }catch(x){} return r; }; }
setInterval(()=>{ try{ if(!running||over||paused||!twOn()) return; for(const e of twMen()){ if(e.dead) continue; const s=jwStat(e),r=e.max>0?e.hp/e.max:1; if(!s.init){ s.init=1; s.r0=s.minR=r; } if(r<s.minR) s.minR=r; const d=Math.hypot(e.x-s.x,e.y-s.y); if(d<8) s.dist+=d; s.x=e.x; s.y=e.y; jwScan(e,s); } }catch(x){} },200);

/* ── 가호 효과: 판이 시작될 때 사람마다 한 겹 얹는다(주는 피해는 합적용 twDealAdd로) ── */
function jwSum(g){ const F={}; for(const id of Object.keys(g||{})){ const b=JW.BY[id]; if(!b) continue; const fx=JW.GT[b.g][2],t=Math.max(1,Math.min(JW.N.tierMax,g[id]|0))-1; for(const k of Object.keys(fx)) F[k]=(F[k]||0)+fx[k][t]; } return F; }
/* 싸운 층과 상대는 판이 시작될 때 적어 둔다(끝났을 때는 이미 다음 층으로 넘어가 있다) */
const JWF={floor:0,nx:{}};
on('begin',()=>{ JWS.clear(); JWA.length=0; if(!twOn()) return; const nx=TW.next||{},big=!!(nx.boss||nx.elite); JWF.floor=TW.floor|0; JWF.nx={boss:!!nx.boss,elite:!!nx.elite,curse:!!nx.curse,horde:!!(nx.horde&&nx.horde.length)}; let hex=0;
  for(const e of twMen()) twAs(e,()=>{ const J=jwOf(),F=jwSum(J.g),S=jwStat(e),c0=e.c,n=Object.assign({},c0),v=k=>F[k]||0; if(J.hex) hex=1;
    J.live=[]; const bv=k=>{ const q=S.buf[k]; return q&&q.until>now?q.v:0; };
    if(v('hp')){ const a=v('hp'); e.max=Math.max(50,e.max+a); e.hp=a>0?Math.min(e.max,e.hp+a):Math.min(e.hp,e.max); S.r0=S.minR=e.hp/e.max; }
    const rd=v('rndDeal')*S.rd,rt=v('rndTake')*S.rt;
    n.modDeal=(x,t,a,l,o)=>{ let b=0; if(a>0&&x!==t&&t){ const q=o||{},hr=x.max>0?x.hp/x.max:1,fr=t.max>0?t.hp/t.max:1; b=v('deal')+rd+(hr>.5?v('dealHi'):0)+(hr<.3?v('dealLow'):0)+(fr>.5?v('dealFoeHi'):0)+(fr<.25?v('dealFoeLow'):0)+(q.basic?v('dealBasic')+bv('basic'):v('dealSkill')+bv('skill'))+bv('deal')+(big?v('dealBoss'):0); if(v('first')&&!S.hit){ S.hit=1; b+=v('first'); } } return twDealAdd(x,c0.modDeal,[x,t,a,l,o],b); };
    n.modTake=(x,src,a,l,o)=>{ if(c0.modTake) a=c0.modTake(x,src,a,l,o); if(!(a>0)||src===x) return a; let m=1+v('take')-rt-bv('take'); if(a>x.max*.15) m-=v('takeBig'); if(x.max>0&&x.hp/x.max<.3) m-=v('takeLow'); return a*Math.max(.3,m); };
    n.speedMod=x=>(c0.speedMod?c0.speedMod(x):1)*Math.max(.5,1+v('speed')+bv('speed'));
    if(v('regen')||v('regenLow')) n.tick=(x,dt)=>{ if(c0.tick) c0.tick(x,dt); if(x.dead||over) return; const r=v('regen')+(x.max>0&&x.hp/x.max<.3?v('regenLow'):0); if(r>0) x.hp=Math.min(x.max,x.hp+x.max*r*dt); else if(r<0) x.hp=Math.max(1,x.hp+x.max*r*dt); };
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
function jwCands(J,k,X,dollKey,skip){ const N=JW.N,spF=new Set(J.sp.map(id=>JW.BY[id].f)),C=[];
  for(const b of JW.B){ if(skip&&skip[b.id]) continue; const doll=!!(b.k&&b.k===dollKey); let w=0; if(k){ if(b.tr===k) w=1; else if(JW.FLV[b.f].includes(k)) w=N.live.side; if(doll) w=Math.max(w,1); } else if(doll||jwTrig(b,X)) w=1; if(!w) continue;
    if(J.sp.includes(b.id)) w*=N.w.sponsor; else if(J.fv[b.id]) w*=N.w.known+J.fv[b.id]; if(doll) w*=N.w.doll; if(spF.has(b.f)) w*=N.w.kin; C.push([b,w]); } return C; }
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
    case 'trialoff': if(!TW.jw||!TW.jw.tr) return null; TW.jw.tr=null; break;
    default: return null; }
  return JW.ivText(iv,x); }
/* 그 존재가 걸 수 있는 개입을 앞에서부터: 제 것(원문의 관심 표현) → 칭호 · 가호의 성격에 맞는 종류 → 진영의 것. 못마땅해하는 쪽은 해로운 것만 */
function jwIvPool(b,hostile){ const mix=L=>L.slice().sort(()=>Math.random()-.5),own=JW.BIV[b.t]; if(own){ const L=own.filter(x=>!hostile||x.bad); if(L.length) return mix(L); }
  if(hostile) return mix(JW.IV.filter(x=>x.bad)); const out=[];
  for(const k of mix(b.iv||[])){ const E=JW.IV.filter(x=>!x.bad&&x.k===k); if(!E.length) continue; const e=E.find(x=>x.f===b.f)||jwPick(E); out.push(e.f===b.f?e:Object.assign({},e,{n:JW.IVN[k]||e.n})); }
  return out.concat(mix(JW.IV.filter(x=>!x.bad&&x.f===b.f))); }
/* 지켜보던 존재가 개입할지 정한다(나를 초대한 존재 > 아는 얼굴 > 처음 보는 존재 · 못마땅해하는 쪽은 해로운 개입) */
function jwIvTry(e,S,J,b,D){ const V=JW.N.iv,hostile=!!(b.bad||J.hex===b.f); if(hostile?S.ivBad>=V.maxBad:S.ivN>=V.max) return null;
  if(Math.random()>=(hostile?V.pBad:J.sp.includes(b.id)?V.pSp:(J.fv[b.id]|0)>=2?V.pKnown:V.pNew)) return null;
  for(const it of jwIvPool(b,hostile)){ let iv=it; if(iv.k==='chaos'){ const bad=Math.random()<.3; iv=jwPick(JW.IV.filter(x=>x.k!=='chaos'&&x.bad===bad)); }
    const txt=jwIvDo(e,S,iv,D); if(txt==null) continue; if(hostile||iv.bad) S.ivBad++; else S.ivN++; S.ivAll++; return "'"+b.f+', '+b.t+josa(b.t,'이/가')+' 개입합니다. 「'+it.n+'」 · '+txt+"'"; } return null; }
/* 함께 등반: 아군에게 뜬 주시 · 개입도 서로에게 보인다(「당신」을 「(닉네임)님」으로 바꿔 적는다 · 직접 건넨 말은 본인에게만) */
const JWA=[];
const jwNameOf=e=>{ let n=''; try{ if(e===me){ const h=NET.players.find(p=>p.host); n=(h&&h.name)||''; } else n=e.pname||''; }catch(x){} return String(n||'동료').slice(0,16); };
const jwAlly=(s,name)=>s[0]==='“'?null:name+'|'+s.replace(/당신들/g,name+'님 일행').replace(/당신/g,name+'님').replace(/(이|가) 개입합니다\. 「/,'$1 '+name+'님에게 개입합니다. 「');
/* 싸움 중의 한 때(k)에 누군가 지켜본다. 주머니 안의 일은 twAs 안에서, 싸움판을 만지는 일은 밖에서 한다(겹쳐 들어가지 않게) */
function jwLive(e,S,k){ S.fired[k]=1; if(Math.random()>=JW.N.live.p) return; const D=[]; let told=false,added=[];
  twAs(e,()=>{ jwMine=e===me; try{ const J=jwOf(),dk=baseKey(e.key),C=jwCands(J,k,null,dk); if(!C.length) return; const b=jwPickW(C); if(!b) return; const n0=J.live.length; for(const s of jwSee(J,S,b,k,dk)) J.live.push(s); const iv=jwIvTry(e,S,J,b,D); if(iv) J.live.push(iv); added=J.live.slice(n0); S.live++; S.lastT=now; told=true; if(jwMine) jwSave(); }finally{ jwMine=true; } });
  for(const f of D) try{ f(); }catch(x){ console.error('개입',x); } if(told&&coOn()){ const nm=jwNameOf(e); for(const s of added){ const a=jwAlly(s,nm); if(a) JWA.push({e:e.id,s:a}); } if(JWA.length>60) JWA.splice(0,JWA.length-60); try{ coTellAll(); }catch(x){} } }
/* 0.2초마다: 채워진 때 가운데 아직 안 뜬 것 하나를 고른다(한 싸움에 max줄 · 줄 사이 gap초) */
function jwScan(e,s){ const N=JW.N,T=N.t,nx=JWF.nx; if(practice||now<1.2||s.live>=N.live.max||now-s.lastT<N.live.gap) return;
  const ev=[['boss',nx.boss],['elite',nx.elite],['curse',nx.curse],['horde',nx.horde],['first',s.hitN>0],['crit',s.crit>0],['kill',s.kills>0],['ult',s.ultN>0],['low',s.minR<=T.low],['big',s.r0-s.minR>=T.big],['skill',s.cast>=T.skill],['basic',s.basic>=T.basic[0]&&s.cast<=T.basic[1]],['jump',s.jump>=T.jump],['move',s.dist>=T.move],['combo',e===me&&typeof ST28!=='undefined'&&ST28.cb>=T.combo],['slow',now>=T.slow]].filter(x=>x[1]&&!s.fired[x[0]]);
  if(ev.length) jwLive(e,s,jwPick(ev)[0]); }
on('hit',(src,t,amt)=>{ try{ if(!src||!t||src===t||!(amt>0)||src.team!==0||t.team===0||!twOn()||!(src===me||src.net)) return; const s=jwStat(src); s.hitN++; if(t.max>0&&amt>=t.max*JW.N.live.crit) s.crit++; }catch(x){} });
on('kill',(src,t)=>{ try{ if(src&&t&&src.team===0&&t.team!==0&&twOn()&&(src===me||src.net)) jwStat(src).kills++; }catch(x){} });
/* 도감은 이 기기 사람의 것만 적는다. 방장이 손님 몫을 다룰 때는 끈다(손님은 받은 표시로 제 도감을 적는다) */
let jwMine=true;
function jwPickW(L){ let s=0; for(const x of L) s+=x[1]; let r=Math.random()*s; for(const x of L){ r-=x[1]; if(r<=0) return x[0]; } return L.length?L[L.length-1][0]:null; }
function jwGive(J,id){ const b=JW.BY[id],was=J.g[id]|0; if(was>=JW.N.tierMax) return false; const fx=JW.GT[b.g][2]; if(fx.pay&&typeof TW!=='undefined'&&TW) TW.gold=Math.max(0,(TW.gold|0)-fx.pay[was]); J.g[id]=was+1; if(jwMine){ JWR.got[id]=(JWR.got[id]|0)+1; jwSave(); } return true; }
function jwAfter(e,win){ const J=jwOf(),S=jwStat(e),nx=JWF.nx,N=JW.N,dollKey=baseKey(e.key); J.last=[];
  const X={r0:S.r0,minR:S.minR,time:over?over.t:999,boss:nx.boss,elite:nx.elite,curse:nx.curse,horde:nx.horde,cast:S.cast,basic:S.basic,jump:S.jump,dist:S.dist,combo:e===me&&typeof ST28!=='undefined'?ST28.cb:0,gold:TW.gold|0,lv:Object.values(TW.pl||{}).reduce((a,b)=>a+(b|0),0),w:J.w+(win?1:0),ev:J.ev};
  /* 시련 결과 */
  if(J.tr){ const b=JW.BY[J.tr.by],ok=win&&(J.tr.k==='fast'?X.time<=N.t.trialFast:X.r0-X.minR<=N.t.trialSafe); if(ok){ TW.gold=(TW.gold|0)+N.trialGold; J.fv[b.id]=Math.min(99,(J.fv[b.id]|0)+N.trialFavor); J.last.push("'위업 재현의 시련을 넘어섰습니다. 증표 "+N.trialGold+"개를 얻었습니다.'"); } else J.last.push("'위업 재현의 시련을 넘지 못했습니다.'"); J.tr=null; }
  if(!win){ J.ev={}; J.live=[]; return; }
  J.w++; if(J.hex){ TW.gold=(TW.gold|0)+N.hexGold; J.last.push("'훼방을 이겨 냈습니다. 증표 "+N.hexGold+"개를 얻었습니다.'"); J.hex=''; }
  /* 가호의 「이길 때 증표」 */ { const wg=jwSum(J.g).winGold|0; if(wg>0) TW.gold=(TW.gold|0)+wg; }
  /* 끝난 뒤의 주시: 싸움 중에 보지 않은 존재 가운데 뽑는다. 그리고 싸움 중에 뜬 것과 한데 모은다(종합) */
  const endL=[]; { const C=jwCands(J,'',X,dollKey,S.fv),got=[]; for(let i=0;i<N.lines.length;i++){ if(!C.length||Math.random()>=N.lines[i]) break; const b=jwPickW(C.filter(x=>!got.includes(x[0]))); if(!b) break; got.push(b); for(const s of jwSee(J,S,b,b.k&&b.k===dollKey?'doll':b.tr,dollKey)) endL.push(s); } }
  { const seen=Object.keys(S.fv),head=J.last.splice(0),liveL=J.live.slice(-10); J.live=[]; if(seen.length) J.last.push("'이번 싸움을 지켜본 존재 "+seen.length+(S.ivAll?' · 개입 '+S.ivAll+'회':'')+"'"); for(const s of head.concat(liveL,endL)) J.last.push(s);
    for(const id of seen){ const b=JW.BY[id]; if(!b) continue; if(b.bad){ if(!J.hex&&Math.random()<N.badHex) J.hex=b.f; continue; }
      /* 시련: 성좌 · 영웅 · 전설이 가끔 건다 */ if(!J.tr&&(b.f==='성좌'||b.f==='영웅'||b.f==='전설')&&Math.random()<N.trial){ J.tr={by:b.id,k:Math.random()<.5?'fast':'safe'}; J.last.push("'"+b.t+josa(b.t,'이/가')+" 당신에게 위업 재현의 시련을 부과합니다.'"); }
      /* 초대 */ if(!J.inv&&J.sp.length<N.sponsors&&!J.sp.includes(b.id)&&(J.fv[b.id]|0)>=N.invite&&(J.g[b.id]|0)<N.tierMax) J.inv=b.id; } }
  if(J.inv) J.last.push("'"+JW.BY[J.inv].f+', '+JW.BY[J.inv].t+josa(JW.BY[J.inv].t,'이/가')+" 당신을 초대합니다.'");
  /* 부름: 몇 층마다(보스 층 빼고) 세 존재가 가호를 내민다 */
  if(!nx.boss&&JWF.floor%N.callEvery===N.callAt%N.callEvery){ const can=b=>!b.bad&&(J.g[b.id]|0)<N.tierMax,opt=[]; for(const id of J.sp) if(can(JW.BY[id])) opt.push(id);
    const known=Object.keys(J.fv).filter(id=>J.fv[id]>0&&!opt.includes(id)&&can(JW.BY[id])).sort((a,b)=>J.fv[b]-J.fv[a]); if(known.length&&opt.length<3) opt.push(known[0]);
    const rest=JW.B.filter(b=>can(b)&&!opt.includes(b.id)); while(opt.length<3&&rest.length){ const fs=new Set(opt.map(id=>JW.BY[id].f)); let P=rest.filter(b=>!fs.has(b.f)); if(!P.length) P=rest; const b=P[Math.floor(Math.random()*P.length)]; rest.splice(rest.indexOf(b),1); opt.push(b.id); }
    if(opt.length){ J.call=opt; J.last.push("'지켜보던 존재들이 당신을 부릅니다.'"); } }
  J.ev={}; jwSave(); }
on('end',w=>{ JWA.length=0; try{ if(practice||!w||!twOn()) return; const win=w.team===0; for(const e of twMen()) twAs(e,()=>{ jwMine=e===me; try{ jwAfter(e,win); }finally{ jwMine=true; } }); }catch(x){ jwMine=true; console.error('주시',x); } });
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
  if(tr.k==='fast'){ if(mine){ const left=Math.ceil(T.trialFast-now); bad=left<0; txt=bad?'시련 실패 · 시간이 지났다':'시련 · 남은 '+left+'초'; } else txt='시련 · '+T.trialFast+'초 안에 끝낸다'; }
  else if(mine&&me){ const S=jwStat(me),left=Math.round((T.trialSafe-(S.r0-S.minR))*100); bad=left<0; txt=bad?'시련 실패 · 체력을 너무 잃었다':'시련 · 더 잃어도 되는 체력 '+left+'%'; } else txt='시련 · 체력을 '+Math.round(T.trialSafe*100)+'% 넘게 잃지 않는다';
  try{ const hb=$('hud'),r=hb&&hb.getBoundingClientRect(); if(r&&r.height) h.style.top=Math.round(r.bottom+6)+'px'; }catch(x){} if(h.textContent!==txt) h.textContent=txt; h.classList.toggle('bad',bad); h.hidden=false; }
/* 싸움 중에 뜨는 주시 줄(화면 오른쪽 위). 방장 · 혼자는 제 표시에서, 손님은 방장이 알려 준 것에서 읽는다 */
const JWT={n:0,stale:null,run:false,al:new Set()};
function jwTick(){ let src=null; try{ if(running&&!practice){ if(NET.client) src=NET.twMe&&NET.twMe.jw&&NET.twMe.jw.live; else if(twOn()&&TW.jw) src=TW.jw.live; } }catch(x){}
  let box=$('jw-tick'); if(!running){ JWT.run=false; if(box&&box.firstChild) box.replaceChildren(); return; }
  if(!JWT.run){ JWT.run=true; JWT.n=0; JWT.al=new Set(NET.client&&NET.twMe&&NET.twMe.jw&&Array.isArray(NET.twMe.jw.ally)?NET.twMe.jw.ally:[]); JWT.stale=NET.client&&Array.isArray(src)?src.join('|'):null; }
  let al=[]; try{ if(NET.client) al=(NET.twMe&&NET.twMe.jw&&NET.twMe.jw.ally)||[]; else if(twOn()&&me) al=JWA.filter(x=>x.e!==me.id).map(x=>x.s); }catch(x){}
  const put=(el)=>{ if(!box){ box=jwEl('div','jw-box'); box.id='jw-tick'; document.body.appendChild(box); } try{ const hb=$('hud'),r=hb&&hb.getBoundingClientRect(),ch=$('jw-hud'); if(r&&r.height) box.style.top=Math.round(r.bottom+6+(ch&&!ch.hidden?30:0))+'px'; }catch(x){} box.appendChild(el); setTimeout(()=>{ el.classList.add('out'); setTimeout(()=>el.remove(),450); },5200); while(box.children.length>4) box.firstChild.remove(); };
  for(const s of al){ if(typeof s!=='string'||JWT.al.has(s)) continue; JWT.al.add(s); const i=s.indexOf("|'"),el=jwLineEl(i>0?s.slice(i+1):s,-1)[0]; el.classList.add('al'); if(i>0){ const t=jwEl('span','jw-fb',s.slice(0,i).slice(0,16)+'님'); t.style.setProperty('--c','var(--ink)'); el.insertBefore(t,el.firstChild); } put(el); }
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
 +'#jw-tick{position:fixed;right:max(8px,env(safe-area-inset-right,0px));top:120px;z-index:6;pointer-events:none;width:min(58vw,400px);display:flex;flex-direction:column;align-items:flex-end;gap:3px;border:0;background:none;padding:0;margin:0}#jw-tick .ln{background:rgba(8,12,28,.8);border-radius:0 8px 8px 0;padding:3px 8px;margin:0;font-size:12px;line-height:1.45;color:var(--ink);max-width:100%;animation:jwin .35s both;transition:opacity .4s}#jw-tick .ln.out{opacity:0}#jw-tick .ln.al{opacity:.86;border-left-style:dashed}#jw-tick .ln.q{font-size:13.5px;padding-left:12px}#jw-tick .ln.iv{background:linear-gradient(90deg,color-mix(in srgb,var(--c,#e3c377) 30%,rgba(8,12,28,.9)),rgba(8,12,28,.84))}'
 +'#jw-hud{position:fixed;right:max(8px,env(safe-area-inset-right,0px));top:calc(env(safe-area-inset-top,0px) + 64px);z-index:6;pointer-events:none;font:600 12.5px/1.4 var(--body);padding:3px 12px;border-radius:999px;border:1px solid var(--warn,#f0b062);color:var(--warn,#f0b062);background:rgba(8,12,28,.78);white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}#jw-hud.bad{border-color:var(--line);color:var(--muted)}';
const JWNM=JW.B.slice().sort((a,b)=>b.t.length-a.t.length);
/* 알림 한 줄을 꾸민다: 진영 딱지 · 존재 이름(진영 글씨체) · 종류 딱지. 돌려주는 것은 [줄, 진영 번호] */
function jwLineEl(s,pf){ if(s[0]==='“'){ const q=jwEl('div','ln q'+(pf>=0?' jf'+pf:''),s); if(pf>=0) q.style.setProperty('--c',JW.FCOL[JW.F[pf]]); return [q,pf]; }
  let t=s; if(t[0]==="'"&&t[t.length-1]==="'") t=t.slice(1,-1); const d=jwEl('div','ln'),tag=(x,c)=>{ const e=jwEl('span','jw-fb',x); if(c) e.style.setProperty('--c',c); return e; };
  const m=/^(성좌|혼돈|사악|영웅|전설|이계|외차원)(, |의 존재들)/.exec(t); let fi=-1;
  if(m&&m[2]!==', '){ fi=JW.F.indexOf(m[1]); const c=JW.FCOL[m[1]]; d.style.setProperty('--c',c); d.append(tag('반목','var(--bad,#ff7d8c)'),jwEl('span','nm jf'+fi,m[1]),t.slice(m[1].length)); return [d,fi]; }
  const rest=m?t.slice(m[0].length):t,b=JWNM.find(x=>rest.startsWith(x.t)&&(!m||x.f===m[1]))||(m?JWNM.find(x=>rest.startsWith(x.t)):null);
  if(b){ fi=JW.F.indexOf(b.f); d.style.setProperty('--c',JW.FCOL[b.f]); const after=rest.slice(b.t.length);
    if(m) d.appendChild(tag(b.f)); else d.appendChild(tag(/시련/.test(after)?'시련':/초대/.test(after)?'초대':'가호','var(--gold)'));
    if(/초대합니다/.test(after)) d.classList.add('inv'); if(/^. (\S+님에게 )?개입합니다\. 「/.test(after)){ d.classList.add('iv'); d.appendChild(tag('개입','var(--gold)')); } d.append(jwEl('span','nm jf'+fi,b.t),after); return [d,fi]; }
  const k=/넘지 못했/.test(t)?['시련','fail']:/시련/.test(t)?['시련','']:/훼방/.test(t)?['반목','']:/부릅니다/.test(t)?['부름','']:/지켜본 존재/.test(t)?['종합','']:['알림','']; d.appendChild(tag(k[0],k[1]?'':'var(--gold)')); if(k[1]) d.classList.add(k[1]); d.appendChild(document.createTextNode(t)); return [d,-1]; }
{ const st=document.createElement('style');
  st.textContent='.jw-box{border:1px solid var(--line);border-radius:10px;background:#0a0f24;padding:8px 10px;margin:8px 0}.jw-box h3{margin:0 0 4px;font-size:12px;letter-spacing:.2em;color:var(--gold)}.jw-box .ln{font-size:13px;line-height:1.6;color:var(--ink);word-break:keep-all;padding:1px 0}.jw-box .ln.q{color:var(--muted);padding-left:10px;font-style:italic}'
   +'.jw-card{display:block;width:100%;text-align:left;border:1px solid var(--line);border-left:3px solid var(--c,var(--gold));border-radius:2px 10px 10px 2px;background:var(--deep);color:var(--ink);font:inherit;padding:8px 10px;margin:6px 0}.jw-card b{font:600 14.5px var(--display)}.jw-card i{font-style:normal;font-size:11.5px;margin-left:6px;color:var(--c,var(--gold))}.jw-card p{margin:3px 0 0;font-size:12.5px;line-height:1.5;color:var(--ink)}.jw-card small{display:block;margin-top:2px;font-size:11.5px;color:var(--muted)}'
   +'.jw-row{display:flex;gap:8px;margin:6px 0}.jw-row>button{flex:1 1 0;margin:0!important;min-width:0}.jw-tr{border-left:3px solid var(--warn);padding:4px 8px;margin:6px 0;font-size:12.5px;line-height:1.55;background:var(--deep);border-radius:2px 8px 8px 2px}.jw-tr b{color:var(--warn)}'
   +'.jw-chip{display:inline-block;font-size:12px;line-height:1.7;padding:0 9px;border-radius:999px;border:1px solid var(--c,var(--line));color:var(--c,var(--ink));margin:2px 4px 2px 0;white-space:nowrap}#jwv{z-index:30}'
   +JWCSS;
  document.head.appendChild(st); }
function jwEl(tag,cls,txt){ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
function jwCard(b,tier,attr,val,extra){ const c=jwEl('button','jw-card'); c.type='button'; c.style.setProperty('--c',JW.FCOL[b.f]); if(attr) c.setAttribute(attr,val); const G=JW.GT[b.g]; c.append(jwEl('b','jf'+JW.F.indexOf(b.f),b.t),jwEl('i','',b.f+(b.f2?' · '+b.f2:'')+' · 가호 「'+G[0]+'」 '+tier+'단계'),jwEl('p','',JW.fxText(G[2],tier))); if(extra) c.appendChild(jwEl('small','',extra)); return c; }
/* J = 지금 보는 사람의 표시(방장 · 혼자는 TW.jw, 손님은 twme.jw). guest면 고른 것을 방장에게 보낸다 */
function jwBlock(J,guest){ const box=jwEl('div','jw-box'); box.id='jw-box'; if(guest) box.dataset.g='1'; const nG=Object.keys(J.g).length;
  if(!J.last.length&&!J.inv&&!J.call&&!J.tr&&!nG&&!J.sp.length) return null;
  box.appendChild(jwEl('h3','','주시'));
  { const sig=J.last.join('|'),t=Date.now(); if(sig!==jwBlock.sig){ jwBlock.sig=sig; jwBlock.at=t; } if(sig&&t-(jwBlock.at||0)<900) box.classList.add('fresh'); }
  { /* 종합 · 시련 · 초대 같은 알림을 먼저, 지켜본 줄은 그 뒤에(여섯 줄이 넘으면 접는다) */ const sysL=[],seeL=[]; let pf=-1,was=0; for(const s of J.last){ const r=jwLineEl(s,pf),see=s[0]==='“'?was:/^'(성좌|혼돈|사악|영웅|전설|이계|외차원), /.test(s)&&!/초대합니다\.'$/.test(s); pf=r[1]; was=see; (see?seeL:sysL).push(r[0]); }
    for(const el of sysL) box.appendChild(el); let cut=Math.min(seeL.length,6); if(cut<seeL.length&&seeL[cut].classList.contains('q')) cut++; for(const el of seeL.slice(0,cut)) box.appendChild(el);
    if(seeL.length>cut){ const d=jwEl('details','jw-more'),sm=jwEl('summary','','나머지 알림 '+(seeL.length-cut)+'줄 보기'); d.appendChild(sm); for(const el of seeL.slice(cut)) d.appendChild(el); box.appendChild(d); } }
  if(J.tr){ const b=JW.BY[J.tr.by],t=jwEl('div','jw-tr'); t.append(jwEl('b','',"위업 재현의 시련 · "+b.t),document.createElement('br'),'조건 : '+jwTrialText(J.tr.k),document.createElement('br'),'보상 : 증표 '+JW.N.trialGold+'개 · '+b.t+'의 호감'); box.appendChild(t); }
  if(J.hex) box.appendChild(jwEl('div','ln','· '+J.hex+'의 훼방: 다음 싸움 상대의 체력 +'+Math.round(JW.N.hexHp*100)+'% · 이기면 증표 '+JW.N.hexGold+'개'));
  if(J.inv){ const b=JW.BY[J.inv],op=JW.OPP[b.f]; box.appendChild(jwCard(b,(J.g[b.id]|0)+1,null,null,'초대를 받으면 이 가호를 받고, 부름에 늘 나온다(한 등반에 '+JW.N.sponsors+'명까지)'+(op?' · '+op+'의 존재들이 못마땅해한다':''))); const r=jwEl('div','jw-row'),y=jwEl('button','ghost','초대를 받는다'),n=jwEl('button','ghost','받지 않는다'); y.type=n.type='button'; y.dataset.jw='inv:1'; n.dataset.jw='inv:0'; r.append(y,n); box.appendChild(r); }
  if(J.call){ box.appendChild(jwEl('div','ln','부름 · 가호를 하나 고른다')); J.call.forEach((id,i)=>{ const b=JW.BY[id],fv=J.fv[id]|0; box.appendChild(jwCard(b,(J.g[id]|0)+1,'data-jw','call:'+i,(J.sp.includes(id)?'나를 초대한 존재':fv?'호감 '+fv:'처음 보는 존재'))); }); const s=jwEl('button','ghost','건너뛴다'); s.type='button'; s.dataset.jw='call:-1'; s.style.cssText='width:100%;margin:2px 0 0'; box.appendChild(s); }
  if(nG||J.sp.length){ const m=jwEl('button','ghost','가호 '+nG+'개'+(J.sp.length?' · 나를 초대한 존재 '+J.sp.length:'')+' 보기'); m.type='button'; m.dataset.jw='view'; m.style.cssText='width:100%;margin:6px 0 0;min-height:40px;font-size:13px'; box.appendChild(m); }
  return box; }
function jwPlace(body,J,guest){ if(!body) return; const old=body.querySelector('#jw-box'); if(old) old.remove(); const b=jwBlock(J,guest); if(!b) return; const at=body.querySelector('.sum294')||body.querySelector('header')||body.firstElementChild; if(at&&at.parentElement===body) at.after(b); else body.insertBefore(b,body.firstChild); }
{ const ts=towerScreen; towerScreen=function(lost){ const r=ts.apply(this,arguments); try{ if(!lost&&typeof TW!=='undefined'&&TW&&!NET.client) jwPlace($('tw-body'),jwOf(),false); }catch(x){ console.error('주시 화면',x); } return r; }; }
{ const cm=coMine; coMine=function(){ const r=cm.apply(this,arguments); try{ const d=NET.twMe; if(d&&d.jw) jwPlace($('co-mine'),d.jw,true); }catch(x){ console.error('주시 화면(손님)',x); } return r; }; }
/* 가호 · 호감 보기 */
function jwView(J){ let v=$('jwv'); if(!v){ v=document.createElement('div'); v.className='overlay'; v.id='jwv'; document.body.appendChild(v); } const w=jwEl('div','wrap'); w.innerHTML=head('GAHO','주시와 가호','이번 등반에서 받은 것');
  const add=(t)=>w.appendChild(jwEl('h2','',t)); add('가호'); const G=Object.keys(J.g); if(!G.length) w.appendChild(jwEl('p','note','아직 받은 가호가 없다. 초대를 받거나, 부름에서 고르면 생긴다.')); for(const id of G) w.appendChild(jwCard(JW.BY[id],J.g[id],null,null,J.sp.includes(id)?'나를 초대한 존재':''));
  add('호감'); const F=Object.keys(J.fv).filter(id=>J.fv[id]>0).sort((a,b)=>J.fv[b]-J.fv[a]).slice(0,24); if(!F.length) w.appendChild(jwEl('p','note','아직 눈여겨보는 존재가 없다.')); const box=jwEl('div',''); for(const id of F){ const b=JW.BY[id],c=jwEl('span','jw-chip jf'+JW.F.indexOf(b.f),b.t+' '+J.fv[id]); c.style.setProperty('--c',JW.FCOL[b.f]); box.appendChild(c); } w.appendChild(box);
  w.appendChild(jwEl('p','note','호감이 '+JW.N.invite+'이 되면 초대가 온다. 부름은 '+JW.N.callEvery+'층마다 온다. 가호는 '+JW.N.tierMax+'단계까지 오른다.'));
  const d=jwEl('div','dock'),x=jwEl('button','ghost','닫기'); x.type='button'; x.dataset.jw='close'; d.appendChild(x); w.appendChild(d); v.replaceChildren(w); v.hidden=false; v.scrollTop=0; }
/* 도감(기록 탭): 만난 존재 */
function jwDex(){ let v=$('jwv'); if(!v){ v=document.createElement('div'); v.className='overlay'; v.id='jwv'; document.body.appendChild(v); } const w=jwEl('div','wrap'),met=Object.keys(JWR.seen).length; w.innerHTML=head('WATCHERS','주시 도감','만난 존재 '+met+' / '+JW.B.length);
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
