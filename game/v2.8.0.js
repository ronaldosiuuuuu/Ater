"use strict";
/* ════════════════ 2.8.0 편의 · 가시성 보강 ════════════════
   다른 게임에 흔히 있는데 여기에 없던 것들. 싸움의 셈(피해 · 재사용 · 판정)은 건드리지 않는다.
   1) 즐겨찾기: 캐릭터 줄의 ☆를 누르면 그 직업 목록 맨 위로 올라온다.
   2) 임무 「모두 받기」 · 임무가 바뀌기까지 남은 시간.
   3) 최근 전적: 기록 탭에 지난 20판(이겼는지 · 누구로 · 누구와 · 방식 · 걸린 시간).
   4) 결과 화면에 받은 피해 · 회복한 양 · 가장 긴 연타.
   5) 스킬 재사용 대기시간이 끝나면 단추가 한 번 반짝인다(설정 「스킬 준비 알림」).
   6) 함께 하기 손님 화면에 지연 시간(핑) 표시.
   7) 설정 「소리 크기」 · 「상대 색」(붉은색 · 주황 · 노랑 — 붉은색과 청록이 잘 구분되지 않는 눈을 위한 것).
   8) 등반: 지난 등반 기록(다섯 번) · 층 화면에 「보스까지 N층」.
   저장: aetherQol = {fav:[캐릭터], hist:[전적], tw:[등반 기록]} — SAVEKEYS에 넣어 저장 내보내기에 함께 실린다. */
const QOLMAX={fav:60,hist:20,tw:5};
function qolLoad(){ let d=null; try{ d=JSON.parse(localStorage.getItem('aetherQol')||'null'); }catch(x){} d=d&&typeof d==='object'&&!Array.isArray(d)?d:{}; const N=(v,a,b)=>{ v=+v; return Number.isFinite(v)?Math.max(a,Math.min(b,v)):a; },S=(v,n)=>typeof v==='string'?v.slice(0,n):'';
  return { fav:(Array.isArray(d.fav)?d.fav:[]).filter(k=>typeof k==='string'&&hasK(CH,k)).slice(0,QOLMAX.fav),
    hist:(Array.isArray(d.hist)?d.hist:[]).filter(x=>x&&typeof x==='object').slice(0,QOLMAX.hist).map(x=>({t:N(x.t,0,9e15),w:x.w?1:0,me:hasK(CH,x.me)?x.me:'',foe:S(x.foe,24),how:S(x.how,40),d:N(x.d,0,99999)})),
    tw:(Array.isArray(d.tw)?d.tw:[]).filter(x=>x&&typeof x==='object').slice(0,QOLMAX.tw).map(x=>({t:N(x.t,0,9e15),key:hasK(CH,x.key)?x.key:'',f:N(x.f,0,9999)|0,pw:N(x.pw,0,999)|0,d:N(x.d,0,999999),co:x.co?1:0})) }; }
let QOL=qolLoad(); const qolSave=()=>{ try{ localStorage.setItem('aetherQol',JSON.stringify(QOL)); }catch(x){} };
if(typeof SAVEKEYS!=='undefined'&&!SAVEKEYS.includes('aetherQol')) SAVEKEYS.push('aetherQol');
const qolAgo=t=>{ const m=Math.floor(Math.max(0,Date.now()-t)/60000); if(m<1) return '방금'; if(m<60) return m+'분 전'; const h=Math.floor(m/60); if(h<24) return h+'시간 전'; const d=Math.floor(h/24); return d<30?d+'일 전':'오래전'; };
const qolDur=s=>{ s=Math.round(s); return s<60?s+'초':Math.floor(s/60)+'분'+(s%60?' '+(s%60)+'초':''); };
const qolName=k=>hasK(CH,k)?CH[k].name.split(', ')[1]||CH[k].name:'';
{ const st=document.createElement('style'); st.textContent='.ch{grid-template-columns:1fr auto auto}.ch .favb{width:38px;height:46px;border:0;background:none;color:var(--muted);font-size:20px;line-height:1;padding:0}.ch .favb.on{color:var(--gold);text-shadow:0 0 10px rgba(227,195,119,.6)}'
   +'#ping28{position:fixed;top:calc(env(safe-area-inset-top,0px) + 4px);right:max(8px,env(safe-area-inset-right));z-index:6;padding:0 6px;border-radius:6px;background:rgba(6,9,23,.7);font:600 10.5px/1.6 var(--body);color:#8ff0b0;pointer-events:none}#ping28.mid{color:var(--gold)}#ping28.bad{color:var(--foe)}'
   +'#rec .h28{display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-left:3px solid var(--line);border-radius:2px 10px 10px 2px;background:var(--deep);padding:7px 10px;margin:0 0 5px;font-size:13.5px}#rec .h28.w{border-left-color:#4be38a}#rec .h28.l{border-left-color:var(--foe)}#rec .h28 i{font-style:normal;font-weight:800;width:1.4em;flex:none}#rec .h28.w i{color:#8ff0b0}#rec .h28.l i{color:var(--foe)}#rec .h28 b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#rec .h28 small{flex:none;color:var(--muted);font-size:11.5px;text-align:right}'
   +'#r-ext28{margin:6px 0 0;font-size:12.5px;color:var(--muted);text-align:center}#r-ext28 b{color:var(--ink)}'; document.head.appendChild(st); }

/* ── 1) 즐겨찾기 ── */
{ const ds=drawSel; drawSel=function(){ const r=ds.apply(this,arguments); try{ const list=$('list'); if(!list) return r; const rows=[...list.querySelectorAll('.ch')]; let first=rows[0];
      for(const row of rows){ const pk=row.querySelector('.pick'),k=pk&&pk.dataset.k; if(!k||row.querySelector('.favb')) continue; const on=QOL.fav.includes(k),b=document.createElement('button'); b.type='button'; b.className='favb'+(on?' on':''); b.dataset.fav=k; b.textContent=on?'★':'☆'; b.setAttribute('aria-label',on?'즐겨찾기에서 빼기':'즐겨찾기에 넣기'); row.insertBefore(b,row.querySelector('.info')); }
      /* 즐겨찾기를 위로(나머지 차례는 그대로) */ const fav=rows.filter(x=>x.querySelector('.favb.on')),at=rows.find(x=>!x.querySelector('.favb.on'))||null; if(fav.length&&at){ for(const x of fav) list.insertBefore(x,at); }   /* 즐겨찾기 아닌 첫 줄 앞에 차례대로 */ }catch(x){ console.error('즐겨찾기',x); } return r; }; }
document.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('.favb'):null; if(!b) return; e.stopPropagation(); const k=b.dataset.fav; if(!hasK(CH,k)) return; const i=QOL.fav.indexOf(k); if(i>=0) QOL.fav.splice(i,1); else { QOL.fav.unshift(k); QOL.fav=QOL.fav.slice(0,QOLMAX.fav); } qolSave(); sfx('ui'); drawSel(); },true);

/* ── 2) 임무: 모두 받기 · 남은 시간 ── */
{ const ms=missionScreen; missionScreen=function(){ const r=ms.apply(this,arguments); try{ const body=$('tw-body'),M=msRoll(),can=M.dl.concat(M.wl).filter(m=>m.p>=m.n&&!m.c);
      if(can.length>=2){ const dock=body.querySelector('.dock'); if(dock) dock.insertAdjacentHTML('afterbegin','<button class="go" id="ms-all" type="button">모두 받기 ('+can.length+')</button>'); }
      const note=[...body.querySelectorAll('p.note')].pop(); if(note){ const now2=new Date(),mid=new Date(now2); mid.setHours(24,0,0,0); const left=Math.max(0,mid-now2),h=Math.floor(left/3600e3),m=Math.floor(left%3600e3/60000),dow=(now2.getDay()+6)%7,days=6-dow; const s=document.createElement('span'); s.textContent=' 오늘 임무는 '+(h?h+'시간 ':'')+m+'분 뒤, 이번 주 임무는 '+(days?days+'일 '+h+'시간':(h?h+'시간 ':'')+m+'분')+' 뒤에 바뀐다.'; note.appendChild(s); } }catch(x){ console.error('임무 화면 2.8',x); } return r; }; }
document.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('#ms-all'):null; if(!b) return; const M=msRoll(); let c=0,s=0,n=0; for(const m of M.dl.concat(M.wl)){ if(m.c||m.p<m.n) continue; m.c=1; c+=m.coin|0; s+=m.star|0; n++; } if(!n) return; PF.coin+=c; PF.star+=s; try{ if(PF.cnt&&typeof PF.cnt.claim==='number') PF.cnt.claim+=n; }catch(x){} pfSave(); sfx('win'); toast('임무 '+n+'개 · 코인 +'+c.toLocaleString()+(s?' · 별무리 +'+s:''),3000); missionScreen(); hubCard(); try{ achCheck({}); }catch(x){} });

/* ── 3) 최근 전적 · 4) 결과 화면 덧줄 ── */
const ST28={tk:0,hl:0,cb:0,on:false};
/* 방식 칸: 등반은 싸운 층(이긴 판은 이미 다음 층으로 넘어가 있으니 하나 뺀다) · 손님은 방장이 알려 준 방식 · 이야기와 오늘의 도전은 그 이름 */
function histHow(){ if(NET.client){ if(NET.twFight) return '함께 등반'+(+NET.twFloor>0?' '+(NET.twFloor|0)+'층':''); const s=String((NET.hs&&NET.hs.sum)||'').split(' · ')[0]; return '함께'+(s?' · '+s:''); }
  if(typeof TW!=='undefined'&&TW&&TW.on) return (coopN()>1?'함께 ':'')+'등반 '+Math.max(1,TW.floor-(TW.fin==='win'?1:0))+'층';
  if(typeof SPM!=='undefined'&&SPM&&SPM.kind) return SPM.kind==='story'?'이야기':SPM.kind==='daily'?'오늘의 도전':'도전';
  return (NET.host?'함께 · ':'')+String(($('sumline')||{}).textContent||'').split(' · ')[0]; }
function histAdd(win,dur){ try{ const how=histHow(); const fo=ents.filter(e=>e.team!==me.team&&!e.summoned&&!(e.c&&e.c.mob));
    QOL.hist.unshift({t:Date.now(),w:win?1:0,me:baseKey(me.key),foe:(foe&&foe.c?(foe.c.name.split(', ')[1]||foe.c.name):'')+(fo.length>1?' 외 '+(fo.length-1):''),how:how.slice(0,40),d:Math.round(dur||0)}); QOL.hist=QOL.hist.slice(0,QOLMAX.hist); qolSave(); }catch(x){ console.error('전적 적기',x); } }
on('begin',()=>{ ST28.tk=0; ST28.hl=0; ST28.cb=0; ST28.on=!NET.client; });
on('end',w=>{ if(practice||!w||NET.client||!me) return; histAdd(w.team===me.team,over?over.t:0); });
/* 받은 피해 · 회복: 셈은 그대로 두고 내 체력이 바뀐 양만 본다 */
{ const d0=damage; damage=function(src,t){ if(benching||t!==me||!ST28.on) return d0.apply(this,arguments); const a=me.hp+me.sh.reduce((s,x)=>s+Math.max(0,x.v),0),r=d0.apply(this,arguments); try{ const b=Math.max(0,me.hp)+me.sh.reduce((s,x)=>s+Math.max(0,x.v),0); if(a>b) ST28.tk+=a-b; }catch(x){} return r; }; }
{ const h0=heal; heal=function(e){ if(benching||e!==me||!ST28.on) return h0.apply(this,arguments); const a=me.hp,r=h0.apply(this,arguments); try{ if(me.hp>a) ST28.hl+=me.hp-a; }catch(x){} return r; }; }
setInterval(()=>{ try{ if(running&&ST28.on&&combo.n>ST28.cb) ST28.cb=combo.n; }catch(x){} },150);
{ const sr=showResult; showResult=function(){ const cl=NET.client&&over&&over.winner&&me&&!over.h28; if(cl){ over.h28=true; histAdd(over.winner.team===me.team,over.t); }
    const r=sr.apply(this,arguments); try{ const old=$('r-ext28'); if(old) old.remove(); const sub=$('r-sub'); if(sub&&!$('res').hidden&&ST28.on&&!practice&&over){ const p=document.createElement('p'); p.id='r-ext28'; const add=(a,v)=>{ p.append(a+' '); const b=document.createElement('b'); b.textContent=v; p.appendChild(b); }; add('받은 피해',Math.round(ST28.tk).toLocaleString()); p.append(' · '); add('회복',Math.round(ST28.hl).toLocaleString()); p.append(' · '); add('가장 긴 연타',String(ST28.cb)); sub.after(p); } }catch(x){} return r; }; }
{ const dr=drawRec; drawRec=function(){ const r=dr.apply(this,arguments); try{ const el=$('rec'); if(!el||el.querySelector('#hist28')) return r; const L=QOL.hist; let h='<div id="hist28"><h2>최근 전적 <small style="font-size:12px;color:var(--muted);font-weight:400">'+(L.length?L.filter(x=>x.w).length+'승 '+L.filter(x=>!x.w).length+'패 · 지난 '+L.length+'판':'')+'</small></h2>';
      h+=L.length?L.map(x=>'<div class="h28 '+(x.w?'w':'l')+'"><i>'+(x.w?'승':'패')+'</i><b>'+esc(qolName(x.me)||'?')+' <span style="color:var(--muted);font-weight:400">vs</span> '+esc(x.foe||'?')+'</b><small>'+esc(x.how)+'<br>'+esc(qolDur(x.d))+' · '+esc(qolAgo(x.t))+'</small></div>').join(''):'<p class="note">아직 전적이 없다. 한 판을 끝까지 하면 여기에 남는다(연습은 빼고).</p>';
      h+='</div>'; const hs=[...el.querySelectorAll('h2')],at=hs.find(x=>/^업적/.test(x.textContent.trim())); if(at) at.insertAdjacentHTML('beforebegin',h); else el.insertAdjacentHTML('beforeend',h); }catch(x){ console.error('최근 전적',x); } return r; }; }

/* ── 5) 스킬 준비 알림 ── */
let RDY28=0;
{ const prev={}; let who=null; setInterval(()=>{ try{ if(!running||!me||me.dead||OPT.rdy===0||me!==who){ for(const k in prev) delete prev[k]; who=running?me:null; return; } for(const b of document.querySelectorAll('.sk')){ const s=b.dataset.s; if(!s||s==='jump'||s==='b') continue; const v=+(me.cd&&me.cd[s])||0; if(v>0.25){ prev[s]=1; continue; } /* 0.25초 넘게 돌던 것이 다 돌았을 때만 */ const was=prev[s]||0; if(v<=0) prev[s]=0; if(was&&v<=0&&b.style.visibility!=='hidden'&&b.animate){ /* 단추의 class는 화면을 그릴 때마다 다시 적히므로 class 대신 움직임(animate)으로 반짝인다 */ b.animate([{boxShadow:'0 0 0 0 rgba(143,233,255,.95), inset 0 0 22px rgba(143,233,255,.85)',transform:'scale(1.06)'},{boxShadow:'0 0 0 14px rgba(143,233,255,0), inset 0 0 0 rgba(143,233,255,0)',transform:'scale(1)'}],{duration:560,easing:'ease-out'}); RDY28++; } } }catch(x){} },120); }
SETTINGS.push({k:'rdy',name:'스킬 준비 알림',opts:[[1,'켬'],[0,'끔']],note:'재사용 대기시간이 끝난 스킬 단추가 한 번 반짝인다.',apply:()=>{}});

/* ── 6) 핑(손님) ── */
{ const el=document.createElement('div'); el.id='ping28'; el.hidden=true; document.body.appendChild(el);
  setInterval(()=>{ try{ const on=!!(NET.client&&running&&typeof NET.rtt==='number'&&NET.rtt>0&&OPT.ping!==0); el.hidden=!on; if(!on) return; const v=Math.round(NET.rtt); el.textContent='지연 '+v+'ms'; el.className=v<90?'':v<180?'mid':'bad'; }catch(x){} },700); }
SETTINGS.push({k:'ping',name:'지연 시간 표시(함께 하기 손님)',opts:[[1,'켬'],[0,'끔']],note:'방장과 주고받는 데 걸리는 시간이다. 90ms 아래면 초록, 180ms를 넘으면 붉게 보인다.',apply:()=>{}});

/* ── 7) 소리 크기 · 상대 색 ── */
{ const t0=tone,n0=noise,V=()=>{ const v=+OPT.vol; return Number.isFinite(v)?Math.max(0,Math.min(1,v)):1; };
  tone=function(f,d,type,vol,to,delay){ const v=V(); if(v<=0) return; return t0.call(this,f,d,type,(vol||.12)*v,to,delay); };
  noise=function(d,vol,freq,q,delay){ const v=V(); if(v<=0) return; return n0.call(this,d,(vol||.12)*v,freq,q,delay); }; }
SETTINGS.push({k:'vol',name:'소리 크기',opts:[[1,'100%'],[.7,'70%'],[.4,'40%'],[.2,'20%']],note:'효과음의 크기다. 아예 끄려면 멈춤 창의 「소리 끄기」를 쓴다.',apply:()=>{ try{ sfx('ui'); }catch(x){} }});
const CB28={0:['255,125,140','#ff7d8c'],1:['255,170,70','#ffaa46'],2:['255,226,90','#ffe25a']};
function cbApply(){ const c=CB28[OPT.cb]||CB28[0]; TC[1]=c[0]; try{ if(OPT.cb) document.documentElement.style.setProperty('--foe',c[1]); else document.documentElement.style.removeProperty('--foe'); }catch(x){} }
SETTINGS.push({k:'cb',name:'상대 색',opts:[[0,'붉은색'],[1,'주황'],[2,'노랑']],note:'붉은색과 청록이 잘 구분되지 않으면 바꾼다. 상대의 테두리 · 체력 줄 · 이름 색이 바뀐다.',apply:cbApply});
for(const [k,v] of [['rdy',1],['ping',1],['vol',1],['cb',0]]) if(OPT[k]===undefined) OPT[k]=v;
try{ const d=SAVE1; if(d&&d.OPT) for(const k of ['rdy','ping','vol','cb']){ const S0=SETTINGS.find(s=>s.k===k),o=S0&&S0.opts.find(o=>String(o[0])===String(d.OPT[k])); if(o) OPT[k]=o[0]; } }catch(x){}
try{ cbApply(); drawOpts(); }catch(x){}

/* ── 8) 등반: 지난 기록 · 보스까지 ── */
{ const st=twSettle; twSettle=function(w){ const live=typeof TW!=='undefined'&&TW&&TW.on&&!TW.fin,snap=live?{key:TW.key,f:TW.floor,pw:(TW.pw||[]).length,d:TW.t||0,co:coopN()>1?1:0}:null,r=st.apply(this,arguments);
    try{ if(snap&&(typeof TW==='undefined'||!TW||TW.fin==='lose')&&!NET.client){ QOL.tw.unshift({t:Date.now(),key:baseKey(snap.key),f:Math.max(0,snap.f-1),pw:snap.pw,d:Math.round(snap.d+(over?over.t:0)),co:snap.co}); QOL.tw=QOL.tw.slice(0,QOLMAX.tw); qolSave(); } }catch(x){ console.error('등반 기록',x); } return r; }; }
{ const th=towerHome; towerHome=function(){ const r=th.apply(this,arguments); try{ const body=$('tw-body'),dock=body.querySelector('.dock'); if(!dock||$('twlog28')||!QOL.tw.length) return r; const best=Math.max.apply(null,QOL.tw.map(x=>x.f));
      dock.insertAdjacentHTML('beforebegin','<div id="twlog28"><h3 class="tw25-h">지난 등반</h3><ul class="tw25-ul">'+QOL.tw.map(x=>'<li>'+esc(qolName(x.key)||'?')+' · <b style="color:'+(x.f===best?'var(--gold)':'var(--ink)')+'">'+x.f+'층</b> · 권능 '+x.pw+'개 · '+esc(qolDur(x.d))+(x.co?' · 함께':'')+' <span style="color:var(--muted)">'+esc(qolAgo(x.t))+'</span></li>').join('')+'</ul></div>'); }catch(x){ console.error('지난 등반',x); } return r; }; }
{ const ts=towerScreen; towerScreen=function(lost){ const r=ts.apply(this,arguments); try{ if(lost||typeof TW==='undefined'||!TW) return r; const body=$('tw-body'); if(body.querySelector('.boss28')) return r; const f=TW.floor,nf=Math.ceil(f/5)*5,left=nf-f; let host=body.querySelector('.tw25-chips'); const sp=document.createElement('span'); sp.className='boss28'; sp.append((nf%15===0?'마왕':'보스')+(left?'까지 ':'')); const b=document.createElement('b'); b.textContent=left?left+'층':' 층'; sp.appendChild(b);
      if(!host){ const at=body.querySelector('.pl-slots'); if(!at) return r; host=document.createElement('div'); host.className='tw25-chips'; host.style.margin='4px 0'; at.after(host); } host.appendChild(sp); }catch(x){ console.error('보스까지',x); } return r; }; }

/* ── 9) 탭의 알림 점: 받을 임무 보상이 있으면 「대전」 탭에 점 ── */
{ const st=document.createElement('style'); st.textContent='#nav button{position:relative}#nav button .dot28{position:absolute;top:6px;left:calc(50% + 9px);width:8px;height:8px;border-radius:50%;background:var(--gold);box-shadow:0 0 8px var(--gold)}body.land #nav button .dot28{top:8px;left:auto;right:10px}'; document.head.appendChild(st);
  setInterval(()=>{ try{ const b=document.querySelector('#nav button[data-p="play"]'); if(!b||running) return; let n=0; try{ const M=msRoll(); n=(M.dl||[]).concat(M.wl||[]).filter(m=>m&&m.p>=m.n&&!m.c).length; }catch(x){} const d=b.querySelector('.dot28'); if(n&&!d){ const i=document.createElement('i'); i.className='dot28'; i.setAttribute('aria-label','받을 임무 보상이 있다'); b.appendChild(i); } else if(!n&&d) d.remove(); }catch(x){} },1500); }

/* ── 10) 설정을 처음 값으로 ── */
const OPT28={view:'auto',ori:'auto',full:1,ui:1,lefty:0,fst:1,els:1,cap:60,q:'auto',tele:1,imp:1,guide:1,log:'auto',shake:1,stop:1,edge:1,nums:1,vib:1,fps:0,frOn:1,stat:1,uiz:'m',pres:1,rdy:1,ping:1,vol:1,cb:0};
{ const box=document.querySelector('section[data-page="opts"] .optbox'); if(box&&!$('opt-reset28')) box.insertAdjacentHTML('afterend','<button class="ghost" id="opt-reset28" type="button" style="width:100%;margin:10px 0 4px">설정을 처음 값으로</button>');
  document.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('#opt-reset28'):null; if(!b) return; if(!b.dataset.armed){ b.dataset.armed='1'; b.textContent='한 번 더 누르면 처음 값으로 돌아간다'; setTimeout(()=>{ if(b.isConnected){ delete b.dataset.armed; b.textContent='설정을 처음 값으로'; } },2600); return; }
    delete b.dataset.armed; b.textContent='설정을 처음 값으로'; let n=0; for(const s of SETTINGS){ if(!hasK(OPT28,s.k)||!s.opts.some(o=>String(o[0])===String(OPT28[s.k]))) continue; if(String(OPT[s.k])!==String(OPT28[s.k])){ OPT[s.k]=OPT28[s.k]; n++; try{ if(s.apply) s.apply(); }catch(x){} } } try{ drawOpts(); save(); }catch(x){} toast(n?'설정 '+n+'개를 처음 값으로 돌렸다':'이미 처음 값이다',2200); }); }

/* ── 기록 모두 지우기: 최근 전적 · 지난 등반도 지운다(즐겨찾기는 남긴다) ── */
{ const ra=resetAll; resetAll=function(){ try{ QOL.hist=[]; QOL.tw=[]; qolSave(); }catch(x){} return ra.apply(this,arguments); }; }

/* 손님 화면에도 「보스까지」(2.8.1) */
{ const cm=coMine; coMine=function(){ const r=cm.apply(this,arguments); try{ const box=$('co-mine'),d=NET.twMe; if(!box||!d||box.querySelector('.boss28')) return r; const at=box.querySelector('.pl-slots'); if(!at) return r; const f=d.floor|0,nf=Math.ceil(f/5)*5,left=nf-f,host=document.createElement('div'); host.className='tw25-chips'; host.style.margin='4px 0'; const sp=document.createElement('span'); sp.className='boss28'; sp.append((nf%15===0?'마왕':'보스')+(left?'까지 ':'')); const b=document.createElement('b'); b.textContent=left?left+'층':' 층'; sp.appendChild(b); host.appendChild(sp); at.after(host); }catch(x){ console.error('손님 화면 보스까지',x); } return r; }; }

/* ════════ 2.8.1 함께 등반 버그 손질 ════════ */
/* 방장이 싸움 중 그만둘 때: 손님에게 끝을 알리기(netQuit) 전에 진 것으로 정해 둔다. 예전에는 손님에게 「승자 없음」이 먼저 가서 손님 화면이 꼬이고 끝 글도 틀렸다 */
let QUIT281=false;
{ const nq=netQuit; netQuit=function(){ try{ if(typeof TW!=='undefined'&&TW&&TW.on&&NET.host&&over&&!over.winner){ const f=ents.find(e=>e.team===1&&!e.dead)||ents.find(e=>e.team===1)||foe; if(f){ over.winner=f; over.quit=true; QUIT281=true; } } }catch(x){} return nq.apply(this,arguments); }; }
{ const cs=coopSend; coopSend=function(end){ if(end&&QUIT281){ QUIT281=false; return cs.call(this,'방장이 그만둬 등반이 끝났다'); } if(!end) QUIT281=false; return cs.apply(this,arguments); }; }
/* 손님: 결과 창이 뜨는 때와 방장의 다음 화면이 오는 때가 뒤바뀌어도 내 보상 칸이 보이게 */
{ const sr=showResult; showResult=function(){ const r=sr.apply(this,arguments); try{ if(NET.client&&!running&&!$('tower').hidden){ $('res').hidden=true; if(NET.twMe) coMine(); } }catch(x)   /* 등반 창이 덮고 있으면 그 밑의 결과 창은 닫아 둔다 */{ console.error('손님 결과 뒤 화면',x); } return r; }; }
/* 고르는 동안(싸움 아님) 손님이 끊겼다 다시 들어오면 등반 화면과 제 주머니를 다시 보낸다 · 손님이 나가면 방장 화면을 다시 그린다 */
onMsg('host',{post(pid,d){ try{ if(!d||d.t!=='hello'||!NET.host) return; setTimeout(()=>{ try{ if(coOn()&&!TW.on&&!running){ if(!$('tower').hidden) towerScreen(); else { coopSend(); coTellAll(); } } }catch(x){} },400); }catch(x){} }});
{ let n=NET.players.length; setInterval(()=>{ try{ const m=NET.players.length; if(m===n) return; n=m; if(NET.host&&typeof TW!=='undefined'&&TW&&!TW.on&&!running&&!$('tower').hidden&&m>=1) towerScreen(); }catch(x){} },1000); }
/* 방을 나가면 알림 기억과 「함께 등반 싸움」 표시를 지운다(남아 있으면 새 방의 첫 알림이 어긋나고, 손님 기기에서 조합 캐릭터의 스킬 단추가 빠질 수 있었다) */
{ const nl=netLeave; netLeave=function(q){ NET.coWas=null; NET.coShopWas=null; NET.twFight=false; return nl.apply(this,arguments); }; }
onMsg('client',{post(d){ if(d&&NET.client&&d.t==='tw'&&d.end) NET.twFight=false; }});
