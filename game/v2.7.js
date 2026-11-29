"use strict";
/* ════════════════ 2.7.0 등반: 권능 레벨 · 권능 칸 한도 ════════════════
   · 권능 레벨(Lv.1~5): 처음 얻으면 Lv.1. 가진 권능이 보상 · 상인에 다시 나오고, 집으면 Lv.+2. 보상을 포기하면 고른 권능 하나가 Lv.+1.
     효과 배율은 TWB.plK(Lv.4 = 2.6까지의 성능, Lv.5 = 그 1.2배). 「단계」(1~9단계 · 권능의 급)와는 다른 것이다.
     레벨은 권능이 주고받는 수치(주는 피해 · 받는 피해 · 회복 · 이동속도 · 상태이상 시간 배율, 권능이 따로 넣는 피해 · 회복 · 보호막)에 든다.
     지속 시간 · 확률 · 재사용 대기시간 · 최대 체력 같은 고정 수치는 그대로다. 시너지 문장(sg:)과 장비에는 레벨이 없다.
   · 권능 칸: 처음 TWB.pwSlots[0]칸, 10층마다 +TWB.pwSlots[1]칸. 꽉 차면 새 권능을 집을 때 하나를 버린다(문장도 한 칸).
   · 저장: TW.pl = {권능 id: 레벨}. 함께 등반에서는 사람마다 주머니(BAGK)에 든다. 손님에게는 twme에 pl · cap으로 보내고(game/v1.8.4.js의 fix가 거른다),
     손님은 twc에 drop(버릴 권능) · a:'lv'(보상 포기 · 레벨 올리기)를 보낸다(아래 coAct 감싸기가 살핀다).
   등반 밖(자유 대전 · 대전표)에서는 배율이 늘 1이라 동작이 그대로다. */
/* PLFLAT = 레벨이 없는 권능(2.7.2): 수치가 레벨에 따라 달라지지 않는 것(한 번만 듣는 효과 · 확률 · 재사용 대기시간 · 스킬이 붙는 권능 등). game/v2.7.1.js가 설명 글을 보고 채운다. 늘 제 성능 그대로 듣고, 다시 나오지 않는다 */
const PLFLAT=new Set();
const PLMAX=5, plHas=id=>typeof id==='string'&&id[0]!=='@'&&id.slice(0,3)!=='sg:'&&hasK(POWERS,id)&&!POWERS[id].gear&&!PLFLAT.has(id);
const plK=L=>TWB.plK[Math.max(1,Math.min(PLMAX,L|0))-1];
const plMap=()=>{ if(!TW.pl||typeof TW.pl!=='object'||Array.isArray(TW.pl)) TW.pl={}; return TW.pl; };
const plOf=id=>{ const L=plMap()[id]|0; return L>=1?Math.min(PLMAX,L):1; };
const plCap=f=>TWB.pwSlots[0]+TWB.pwSlots[1]*Math.floor(Math.max(0,(f|0))/10);
const plUp=()=>TW.pw.filter(id=>plHas(id)&&plOf(id)<PLMAX);
/* 저장에서 읽은 레벨 다듬기. 2.6까지의 등반(레벨 칸이 없다)은 가진 권능을 Lv.3으로 본다 */
function plFix(B,legacy){ const src=B.pl&&typeof B.pl==='object'&&!Array.isArray(B.pl)?B.pl:null,o={}; for(const id of (Array.isArray(B.pw)?B.pw:[])){ if(!plHas(id)) continue; const v=src&&hasK(src,id)?+src[id]:(legacy&&!src?3:1); o[id]=Number.isFinite(v)?Math.max(1,Math.min(PLMAX,v|0)):1; } B.pl=o; }

/* ── 권능의 수치에 레벨 배율을 건다. e._pl(싸움을 시작할 때 적어 둔 레벨)이 없으면 1배 ── */
let PWK=1;
const pwKOf=(e,id)=>{ const L=e&&e._pl&&e._pl[id]; return L?plK(L):1; };
for(const id of Object.keys(POWERS)){ const P=POWERS[id]; if(!P||P.active) continue;
  /* 2.7.1 합적용: 등반에서(e._addOn) 권능 · 장비가 올리는 주는 피해는 곱하지 않고 증가분만 e._addD에 모은다. 모은 값은 game/v2.0.js의 synLayer가 한 번에 곱한다 */
  if(typeof P.modDeal==='function'){ const f=P.modDeal; P.modDeal=function(e,x,amt){ const r=f.apply(this,arguments); if(typeof r!=='number'||typeof amt!=='number') return r; const k=pwKOf(e,id); if(e&&e._addOn&&amt>0){ e._addD+=(r-amt)/amt*k; return amt; } return k===1?r:amt+(r-amt)*k; }; }
  if(!plHas(id)) continue;
  if(typeof P.modTake==='function'){ const f=P.modTake; P.modTake=function(e,x,amt){ const k=pwKOf(e,id); if(k===1) return f.apply(this,arguments); const was=PWK; let r; PWK=k; try{ r=f.apply(this,arguments); } finally{ PWK=was; }
      /* 피한 것(0 이하)은 레벨과 상관없이 그대로 피한다. 줄이는 몫에만 레벨이 든다 */ return typeof r!=='number'||typeof amt!=='number'||!(r>0)?r:amt+(r-amt)*k; }; }
  if(typeof P.modHeal==='function'){ const f=P.modHeal; P.modHeal=function(e,amt){ const r=f.apply(this,arguments),k=pwKOf(e,id); return k===1||typeof r!=='number'?r:amt+(r-amt)*k; }; }
  if(typeof P.speed==='function'){ const f=P.speed; P.speed=function(e){ const r=f.apply(this,arguments),k=pwKOf(e,id); return k===1||typeof r!=='number'?r:1+(r-1)*k; }; }
  if(typeof P.onStatus==='function'){ const f=P.onStatus; P.onStatus=function(e,s,t){ const r=f.apply(this,arguments),k=pwKOf(e,id); return k===1||typeof r!=='number'||!(r>0)?r:Math.max(0,t+(r-t)*k); }; }
  /* 권능이 스스로 넣는 피해 · 회복 · 보호막: 이 안에서 바로 부른 damage · heal · shield 한 번에 배율이 든다 */
  for(const h of ['tick','onDeal','onHurt','onKill','basic','onCast','onFatal']) if(typeof P[h]==='function'){ const f=P[h]; P[h]=function(e){ const k=pwKOf(e,id); if(k===1) return f.apply(this,arguments); const was=PWK; PWK=k; try{ return f.apply(this,arguments); } finally{ PWK=was; } }; } }
{ const a0=add; add=function(){ if(PWK===1) return a0.apply(this,arguments); const k=PWK; PWK=1; try{ return a0.apply(this,arguments); } finally{ PWK=k; } }; }   /* 2.7.3: 상태이상을 거는 동안 맞은 쪽 패시브가 부르는 회복 · 보호막에 내 레벨이 들지 않게 */
{ const d0=damage; damage=function(src,t,amt,label,o){ if(PWK===1) return d0.apply(this,arguments); const k=PWK; PWK=1; try{ return d0.call(this,src,t,typeof amt==='number'?amt*k:amt,label,o); } finally{ PWK=k; } }; }
{ const h0=heal; heal=function(e,amt,quiet){ if(PWK===1) return h0.apply(this,arguments); const k=PWK; PWK=1; try{ return h0.call(this,e,typeof amt==='number'?amt*k:amt,quiet); } finally{ PWK=k; } }; }
{ const s0=shield; shield=function(e,v,t){ if(PWK===1) return s0.apply(this,arguments); const k=PWK; PWK=1; try{ return s0.call(this,e,typeof v==='number'?Math.max(1,Math.round(v*k)):v,t); } finally{ PWK=k; } }; }
on('begin',()=>{ try{ if(typeof TW==='undefined'||!TW||!TW.on||NET.client) return; for(const e of ents){ if(e.team!==0||!(e===me||e.net)) continue; twAs(e,()=>{ plFix(TW); e._pl=Object.assign({},TW.pl); }); } }catch(x){ console.error('권능 레벨',x); } });

/* ── 얻기: 가진 권능이면 Lv.+2, 새 권능이면 Lv.1. 칸이 꽉 찼으면 PLDROP(버릴 권능)과 바꾼다. 버릴 것이 없으면 레벨 하나를 올리는 것으로 바꾼다 ── */
let PLDROP=null;
function plBump(id,n){ const m=plMap(); m[id]=Math.min(PLMAX,plOf(id)+n); }
{ const g0=gain; gain=function(r){ if(!r||r.t!=='pw'||typeof TW==='undefined'||!TW) return g0.apply(this,arguments); const drop=PLDROP; PLDROP=null; plMap();
    if(TW.pw.includes(r.id)){ if(plHas(r.id)) plBump(r.id,2); TW.picks.push(POWERS[r.id].name+' Lv.'+plOf(r.id)); return; }
    if(TW.pw.length>=plCap(TW.floor)){ if(typeof drop==='string'&&TW.pw.includes(drop)&&drop!==r.id){ TW.pw=TW.pw.filter(x=>x!==drop); delete TW.pl[drop]; try{ if(TW.hp!=null) TW.hp=Math.max(1,Math.min(TW.hp,twMax())); }catch(x){} }   /* 자란 값(TW.grow)은 남긴다: 다시 얻어도 한도를 넘겨 자라지 않게 */
      else { const L=plUp(); if(L.length){ const id=L[Math.floor(Math.random()*L.length)]; plBump(id,1); TW.picks.push(POWERS[id].name+' Lv.'+plOf(id)); } return; } }
    const out=g0.apply(this,arguments); if(plHas(r.id)) TW.pl[r.id]=1; return out; }; }
/* 보상을 포기하고 권능 하나의 레벨을 올린다(혼자 · 방장) */
function twForgo(id){ if(!TW||!TW.rew||!TW.pw.includes(id)||!plHas(id)||plOf(id)>=PLMAX) return false; plBump(id,1); TW.picks.push(POWERS[id].name+' Lv.'+plOf(id)); TW.rewN--; if(TW.rewN>0) TW.rew=rollRewards(TW.rewPw); else { TW.rew=null; if(!BAGON) genFork(); } return true; }

/* ── 보상 · 상인에 가진 권능도 나온다(레벨을 올릴 수 있는 것만). 칸이 꽉 찼으면 더 자주 ── */
{ const rp=rollPw; rollPw=function(f,n){ const L=rp.apply(this,arguments); try{ const up=plUp().filter(id=>!L.includes(id)); if(!up.length) return L; const full=TW.pw.length>=plCap(TW.floor),p=full?TWB.plDup[1]:TWB.plDup[0];
      for(let i=0;i<Math.max(L.length,n|0);i++){ if(!up.length) break; if(i<L.length&&Math.random()>=p) continue; const id=up.splice(Math.floor(Math.random()*up.length),1)[0]; if(i<L.length) L[i]=id; else L.push(id); } }catch(x){ console.error('권능 다시 나오기',x); } return L; }; }

/* ── 이어 하기 · 함께 등반 주머니 ── */
{ const ts=towerStart; towerStart=function(resume){ let legacy=false; if(resume){ try{ const d=JSON.parse(localStorage.getItem('aetherTower')||'null'); legacy=!!d&&typeof d==='object'&&!d.pl; }catch(x){} }   /* 화면을 그리며 빈 레벨 칸이 생기기 전에, 저장에 레벨 칸이 있었는지 먼저 본다 */
    const r=ts.apply(this,arguments); try{ if(typeof TW!=='undefined'&&TW){ if(legacy) TW.pl=null; plFix(TW,legacy); if(resume&&TW.co) for(const k of Object.keys(TW.co)){ if(legacy) TW.co[k].pl=null; plFix(TW.co[k],legacy); } if(legacy){ twStore(); if(!$('tower').hidden&&!running) towerScreen(); } } }catch(x){} return r; }; }
BAGK.push('pl');
{ const cf=coFix; coFix=function(){ const keep={}; try{ if(TW&&TW.co&&typeof TW.co==='object') for(const k of Object.keys(TW.co)){ const b=TW.co[k]; if(b&&typeof b==='object') keep[k]=b.pl; } }catch(x){} const r=cf.apply(this,arguments); try{ for(const k of Object.keys(TW.co||{})){ TW.co[k].pl=keep[k]; plFix(TW.co[k],keep[k]===undefined); } }catch(x){} return r; }; }
{ const cs=coState; coState=function(p){ const d=cs.apply(this,arguments); try{ const B=coBag(coSeatP(p)); plFix(B); d.pl=Object.assign({},B.pl); d.cap=plCap(TW.floor); }catch(x){} return d; }; }
{ const cm=coAsMe; coAsMe=function(fn){ return cm.call(this,()=>{ TW.pl=Object.assign({},(NET.twMe&&NET.twMe.pl)||{}); return fn(); }); }; }
/* 손님이 보낸 것: drop = 버릴 권능(내 주머니에 있어야 한다) · a:'lv' = 보상 포기, s = 올릴 권능 */
{ const ca=coAct; coAct=function(pid,d){ const p=NET.players.find(x=>x.pid===pid); if(!p||p.host||!coOn()) return;
    if(d.a==='lv'){ if(TW.on||typeof d.s!=='string'||!hasK(POWERS,d.s)) return; let ok=false; coWith(coSeatP(p),coKeyP(p),()=>{ ok=twForgo(d.s); }); if(ok) twStore(); coTell(p); if(ok&&!$('tower').hidden&&!running) towerScreen(); return; }   /* 못 올렸어도 답을 보내 손님 단추를 푼다 */
    /* 칸이 꽉 찬 채 버릴 것 없이 새 권능을 사려 하면 값을 치르기 전에 돌려보낸다 */
    if(d.a==='buy'&&!TW.on){ let bad=false; coWith(coSeatP(p),coKeyP(p),()=>{ const it=TW.shop&&TW.shop[Math.max(0,Math.min(40,d.i|0))]; if(it&&it.t==='pw'&&!it.sold&&!TW.pw.includes(it.id)&&TW.pw.length>=plCap(TW.floor)&&!(typeof d.drop==='string'&&TW.pw.includes(d.drop))) bad=true; }); if(bad){ coTell(p); return; } }
    PLDROP=(d.a==='rw'||d.a==='buy')&&typeof d.drop==='string'&&hasK(POWERS,d.drop)?d.drop:null; try{ return ca.apply(this,arguments); } finally{ PLDROP=null; } }; }

/* ════════ 화면 ════════ */
{ const st=document.createElement('style'); st.textContent='.pl-tag{display:inline-block;margin-left:6px;padding:0 7px;border-radius:999px;border:1px solid rgba(227,195,119,.5);font:700 11px var(--body);line-height:1.6;color:var(--gold);vertical-align:1px;white-space:nowrap}.pl-tag.new{border-color:var(--line);color:var(--muted)}.pl-tag.max{background:var(--gold);color:#1a1405}'
   +'#tw-body .pl-line{margin:4px 0 0;font-size:12.5px;color:var(--gold)}#tw-body .pl-slots{display:block;width:max-content;margin:6px 0 2px;padding:1px 10px;border-radius:999px;border:1px solid var(--line);font-size:12.5px;color:var(--ink)}#tw-body .pl-slots.full{border-color:var(--foe);color:var(--foe)}#sywin .pl-pick{display:block;width:100%;text-align:left}'; document.head.appendChild(st); }
const plPct=L=>Math.round(plK(L)*100)+'%';
const plTag=(L,cls)=>'<span class="pl-tag'+(cls?' '+cls:'')+'">Lv.'+L+'</span>';
/* 보상 · 상인 칸에 레벨 줄을 붙인다. box 안의 [attr="i"] 칸과 list[i]를 짝짓는다 */
function plDeco(box,list,attr){ if(!box||!list) return; const full=TW.pw.length>=plCap(TW.floor);
  list.forEach((it,i)=>{ if(!it||it.t!=='pw') return; const b=box.querySelector('['+attr+'="'+i+'"]'); if(!b||b.querySelector('.pl-line')) return; const p=document.createElement('p'); p.className='pl-line';
    if(!plHas(it.id)){ if(TW.pw.includes(it.id)) return; p.textContent=(it.id.slice(0,3)==='sg:'?'시너지 문장':'레벨이 없는 권능 · 얻으면 바로 제 성능')+(full?' · 칸이 꽉 차 하나를 버려야 한다':''); b.appendChild(p); return; }
    if(TW.pw.includes(it.id)){ const a=plOf(it.id),c=Math.min(PLMAX,a+2); p.textContent='가진 권능 · 집으면 레벨이 오른다 (효과 '+plPct(a)+' → '+plPct(c)+')'; }
    else p.textContent='새 권능 (효과 '+plPct(1)+')'+(full?' · 칸이 꽉 차 하나를 버려야 한다':''); b.appendChild(p); }); }
function plHead(box,at){ if(!box||box.querySelector('.pl-slots')) return; const n=TW.pw.length,c=plCap(TW.floor),s=document.createElement('span'); s.className='pl-slots'+(n>=c?' full':''); s.textContent='권능 '+n+' / '+c+'칸'; const a=at||box.querySelector('p.sub'); if(a) a.after(s); }
/* 가진 권능의 레벨 한 줄(접어 둔 목록 안) */
function plOwnLine(box){ const d=box&&box.querySelector('details.tw25-own'); if(!d||d.dataset.pl) return; d.dataset.pl='1'; const sm=d.querySelector('summary'); if(sm) sm.textContent='가진 권능 '+TW.pw.length+'개 · 장비 한눈에 보기';
  const p=[...d.querySelectorAll('p.note')].find(x=>/^권능:/.test(x.textContent.trim())); if(!p||!TW.pw.length) return;   /* 권능 줄을 레벨과 함께 다시 적는다(이름은 게임 자료 · esc) */
  p.innerHTML='권능: '+TW.pw.filter(id=>POWERS[id]).map(id=>gBadge(pGrade(POWERS[id].lv))+' '+esc(POWERS[id].name)+(plHas(id)?' <b class="pl-num">Lv.'+plOf(id)+'</b>':'')).join(' · '); }
const PLBTN=(id)=>'<button class="ghost" id="'+id+'" type="button" style="width:100%;margin:6px 0 8px">보상을 포기하고 권능 레벨 올리기 (Lv.+1)</button>';
{ const ts=towerScreen; towerScreen=function(lost){ const r=ts.apply(this,arguments); try{ if(lost||typeof TW==='undefined'||!TW) return r; const body=$('tw-body'); plMap(); plHead(body); plDeco(body,TW.rew,'data-rw'); plDeco(body,TW.shop,'data-buy'); plOwnLine(body);
      if(TW.rew&&!$('tw-lv')&&plUp().length){ const cards=body.querySelectorAll('[data-rw]'); if(cards.length){ let at=cards[cards.length-1]; if(at.nextElementSibling&&at.nextElementSibling.matches('[data-syct]')) at=at.nextElementSibling; at.insertAdjacentHTML('afterend',PLBTN('tw-lv')); } } }catch(x){ console.error('등반 화면 2.7',x); } return r; }; }
{ const cm=coMine; coMine=function(){ const r=cm.apply(this,arguments); try{ const box=$('co-mine'); if(box&&NET.twMe) coAsMe(()=>{ const d=NET.twMe; TW.floor=d.floor; plHead(box,box.querySelector('p.sub')); const sl=box.querySelector('.pl-slots'); if(sl&&d.cap){ sl.textContent='권능 '+TW.pw.length+' / '+d.cap+'칸'; sl.className='pl-slots'+(TW.pw.length>=d.cap?' full':''); }
        plDeco(box,d.rew,'data-crw'); plDeco(box,d.shop,'data-cbuy'); plOwnLine(box); if(d.rew&&!box.querySelector('#co-lv')&&plUp().length){ const cards=box.querySelectorAll('[data-crw]'); if(cards.length){ let at=cards[cards.length-1]; if(at.nextElementSibling&&at.nextElementSibling.matches('[data-syct]')) at=at.nextElementSibling; at.insertAdjacentHTML('afterend',PLBTN('co-lv')); } } }); }catch(x){ console.error('손님 화면 2.7',x); } return r; }; }

/* 고르는 창: mode 'drop'(버릴 권능) · 'lv'(레벨 올릴 권능). 권능 이름 · 글은 게임 자료라 esc로 넣는다 */
let PLW=null;
function plWin(mode,ctx){ const ids=mode==='drop'?TW.pw.slice():plUp(); if(!ids.length) return; PLW=Object.assign({mode},ctx||{});
  const row=id=>{ const P=POWERS[id],lv=plHas(id)?plOf(id):0; return '<button type="button" class="bcard pl-pick" data-plpick="'+esc(id)+'" style="color:var(--ink);font:inherit;border-left-color:'+(mode==='drop'?'var(--foe)':'var(--gold)')+'"><b>'+esc(P.name)+'</b>'+(lv?plTag(lv,lv>=PLMAX?'max':''):'<span class="pl-tag new">'+(id.slice(0,3)==='sg:'?'문장':'레벨 없음')+'</span>')+(mode==='lv'?' <small style="color:var(--muted)">→ Lv.'+(lv+1)+' (효과 '+plPct(lv)+' → '+plPct(lv+1)+')</small>':'')+'<p class="note">'+esc(String(P.text||'').split('\n').filter(l=>l[0]!=='#').join(' ').slice(0,90))+'</p></button>'; };
  syWin.open(head('TOWER',mode==='drop'?'버릴 권능 고르기':'레벨을 올릴 권능',mode==='drop'?'권능 칸이 꽉 찼다 · 하나를 버리고 새 권능을 얻는다':'보상을 포기하고 하나를 Lv.+1')+(mode==='drop'&&ctx&&ctx.id?'<p class="note">새로 얻는 권능: '+esc(POWERS[ctx.id].name)+' (Lv.1) · 버린 권능은 되찾지 못한다. 닫으면 고르지 않은 것으로 돌아간다.</p>':'')+ids.map(row).join('')); }
document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('[data-rw],[data-buy],[data-crw],[data-cbuy],#tw-lv,#co-lv,[data-plpick]'):null; if(!t||t.disabled) return; const D=t.dataset,stop=()=>{ e.stopPropagation(); e.stopImmediatePropagation(); e.preventDefault(); };
  try{ const guest=!!(NET.client&&NET.twMe&&NET.tx);
    if(D.plpick){ if(!PLW||!t.closest('#sywin')) return; stop(); const id=D.plpick,W=PLW; PLW=null; syWin.close(); if(!hasK(POWERS,id)) return;
      if(W.guest){ if(!guest||running) return; if(W.mode==='lv') NET.tx.send({t:'twc',a:'lv',s:id}); else NET.tx.send({t:'twc',a:W.kind==='cbuy'?'buy':'rw',i:W.i|0,drop:id}); document.querySelectorAll('#co-mine [data-crw],#co-mine [data-cbuy],#co-lv,#co-rr').forEach(b=>{ b.disabled=true; }); return; }
      if(NET.client||typeof TW==='undefined'||!TW||TW.on) return;
      if(W.mode==='lv'){ if(twForgo(id)){ twStore(); towerScreen(); } return; }
      if(W.kind==='rw'){ const r=TW.rew&&TW.rew[W.i]; if(r&&r.id===W.id){ PLDROP=id; towerTake(r); PLDROP=null; } } else { const it=TW.shop&&TW.shop[W.i]; if(it&&it.id===W.id&&!it.sold){ PLDROP=id; towerBuy(W.i); PLDROP=null; } } return; }
    if(t.id==='tw-lv'){ if(NET.client||typeof TW==='undefined'||!TW||TW.on||!TW.rew) return; stop(); return plWin('lv',{}); }
    if(t.id==='co-lv'){ if(!guest||running) return; stop(); return coAsMe(()=>plWin('lv',{guest:true})); }
    /* 새 권능인데 칸이 꽉 찼으면 먼저 버릴 것을 고른다 */
    const need=(it)=>it&&it.t==='pw'&&!it.sold&&!TW.pw.includes(it.id);
    if(D.rw!==undefined||D.buy!==undefined){ if(NET.client||typeof TW==='undefined'||!TW||TW.on) return; const i=+(D.rw!==undefined?D.rw:D.buy),it=D.rw!==undefined?(TW.rew&&TW.rew[i]):(TW.shop&&TW.shop[i]); if(!need(it)||TW.pw.length<plCap(TW.floor)) return; if(D.buy!==undefined&&(TW.gold|0)<it.price) return; stop(); return plWin('drop',{kind:D.rw!==undefined?'rw':'buy',i,id:it.id}); }
    if(D.crw!==undefined||D.cbuy!==undefined){ if(!guest||running) return; const d=NET.twMe,i=+(D.crw!==undefined?D.crw:D.cbuy),it=D.crw!==undefined?(d.rew&&d.rew[i]):(d.shop&&d.shop[i]); if(!it||it.t!=='pw'||it.sold||d.pw.includes(it.id)||d.pw.length<(d.cap||plCap(d.floor))) return; if(D.cbuy!==undefined&&d.gold<it.price) return; stop(); return coAsMe(()=>plWin('drop',{kind:D.crw!==undefined?'crw':'cbuy',i,id:it.id,guest:true})); }
  }catch(x){ console.error('권능 고르기',x); } },true);
{ const bs=backStep; backStep=function(){ if(syWin.on&&PLW){ PLW=null; } return bs.apply(this,arguments); }; }
