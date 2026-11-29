"use strict";
/* ════════════════ 2.7.1 등반: 주는 피해 합적용 · 권능 레벨 표시 ════════════════
   · 합적용(주는 피해 증가를 더해서 한 번만 곱한다)은 game/v2.0.js의 synLayer와 game/v2.7.js의 권능 감싸기에 있다. 여기에는 화면만 둔다.
   · 권능 칸(보상 · 상인 · 보유 창 · 고르는 창 · 손님 화면)의 오른쪽 위에 레벨 딱지를 단다.
   · 설명 글의 수치를 그 레벨의 값으로 바꿔 보이고 색을 입힌다. 레벨이 드는 수치만 바꾼다:
     바꾸지 않는 것 = 시간(초) · 거리(칸) · 횟수(회 · 번 · 개 · 명 · 층 · 단계 · 배) · 확률 · 조건(이하 · 이상 · 아래 · 미만) · 재사용 대기시간 · 최대 체력 증감 · 「+5」 같은 고정 능력치. */
{ const st=document.createElement('style'); st.textContent='.bcard.pl-has{position:relative}.bcard.pl-has>b:first-child{display:block;padding-right:92px}.pl-corner{position:absolute;top:8px;right:10px;display:flex;align-items:center;gap:4px;padding:2px 10px;border-radius:999px;background:rgba(227,195,119,.14);border:1px solid var(--gold);font:800 13px var(--body);line-height:1.5;color:var(--gold);white-space:nowrap;pointer-events:none}.pl-corner.max{background:var(--gold);color:#1a1405}.pl-corner.up{background:rgba(75,227,138,.14);border-color:#4be38a;color:#8ff0b0}.pl-corner i{font-style:normal;opacity:.7;font-weight:600}.pl-num{color:var(--gold);font-weight:800}.pl-num.up{color:#8ff0b0}.pl-num.dn{color:#ffb38a}'; document.head.appendChild(st); }
const plFmt=v=>{ const r=Math.round(v*10)/10; return String(Math.abs(r-Math.round(r))<1e-9?Math.round(r):r); };
/* 설명 글 → 그 레벨의 수치로 바꾼 HTML. cmp가 있으면 그 레벨과 견줘 오르면 초록, 내리면 주황 */
function plTextHtml(text,L,cmp){ const k=plK(L),kc=cmp?plK(cmp):k;
  return String(text||'').split('\n').map(line=>{ if(line[0]==='#') return esc(line); let out='',last=0; const re=/\d+(?:\.\d+)?/g; let m;
    while((m=re.exec(line))){ const i=m.index,j=i+m[0].length,pre=line.slice(Math.max(0,i-16),i),post=line.slice(j,j+8),pct=/^\s?%/.test(post); let skip=false;
      if(/^\s?(초|칸|회|번|개|명|층|단계|배|마리|차례|발|타)/.test(post)) skip=true;                       /* 시간 · 거리 · 횟수 */
      else if(/^\s?%?\s?(확률|이하|이상|아래|미만|보다|를 넘|을 넘|로 |으로 )/.test(post)) skip=true;                 /* 확률 · 조건 */
      else if(/재사용[^,.·]*$/.test(pre)) skip=true;                                                       /* 재사용 대기시간 */
      else if(/최대 체력(이|을|은)? ?$/.test(pre)) skip=true;                                                /* 최대 체력 증감(「최대 체력의 N%」는 바꾼다) */
      else if(/[+\-]$/.test(pre)&&!pct) skip=true;                                                          /* 고정 능력치 */
      else if(/(Lv\.|[A-Za-z])$/.test(pre)) skip=true;
      if(skip) continue; const v=parseFloat(m[0])*k,was=parseFloat(m[0])*kc,cls=cmp&&Math.abs(v-was)>1e-9?(v>was?' up':' dn'):'';
      out+=esc(line.slice(last,i))+'<b class="pl-num'+cls+'">'+plFmt(v)+'</b>'; last=j; }
    return out+esc(line.slice(last)); }).join('\n'); }
/* 칸 하나 꾸미기: 오른쪽 위 딱지 + 설명 글 수치. to = 보일 레벨, from = 지금 레벨(오르는 중이면) */
function plCard(b,id,to,from){ if(!b||!plHas(id)||b.classList.contains('pl-has')) return; const P=POWERS[id]; b.classList.add('pl-has');
  const c=document.createElement('span'); c.className='pl-corner'+(from&&from!==to?' up':to>=PLMAX?' max':''); if(from&&from!==to){ const i=document.createElement('i'); i.textContent='Lv.'+from+' →'; c.append(i,' Lv.'+to); } else c.textContent='Lv.'+to+(to>=PLMAX?' 최대':''); b.appendChild(c);
  const note=b.querySelector('p.note'),src=esc(P.text); if(note&&src&&note.innerHTML.indexOf(src)>=0) note.innerHTML=note.innerHTML.replace(src,plTextHtml(P.text,to,from&&from!==to?from:0));
  const old=b.querySelector('.pl-tag'); if(old) old.remove(); }
function plCards(box,list,attr){ if(!box||!list) return; list.forEach((it,i)=>{ if(!it||it.t!=='pw') return; const b=box.querySelector('['+attr+'="'+i+'"]'); if(!b) return; if(TW.pw.includes(it.id)){ const a=plOf(it.id); plCard(b,it.id,Math.min(PLMAX,a+2),a); } else plCard(b,it.id,1,0); }); }
{ const ts=towerScreen; towerScreen=function(lost){ const r=ts.apply(this,arguments); try{ if(!lost&&typeof TW!=='undefined'&&TW){ const body=$('tw-body'); plCards(body,TW.rew,'data-rw'); plCards(body,TW.shop,'data-buy'); } }catch(x){ console.error('등반 화면 2.7.1',x); } return r; }; }
{ const cm=coMine; coMine=function(){ const r=cm.apply(this,arguments); try{ const box=$('co-mine'); if(box&&NET.twMe) coAsMe(()=>{ plCards(box,NET.twMe.rew,'data-crw'); plCards(box,NET.twMe.shop,'data-cbuy'); }); }catch(x){ console.error('손님 화면 2.7.1',x); } return r; }; }
/* 보유 권능 및 장비 창: 권능 칸은 가진 차례대로 놓인다 */
{ const op=twInv.open; twInv.open=function(){ const r=op.apply(this,arguments); try{ const D=twInvData(); if(!D) return r; const pw=D.ids.filter(id=>id[0]!=='@'&&POWERS[id]); let pl=null;
      if(NET.client) pl=(NET.twMe&&NET.twMe.pl)||null; else if(running&&me&&me._pl) pl=me._pl; else if(typeof TW!=='undefined'&&TW) pl=plMap(); if(!pl) return r;
      const cards=$('twinv-b').querySelectorAll('.bcard'); pw.forEach((id,i)=>{ const L=pl[id]|0; if(cards[i]&&L>=1) plCard(cards[i],id,Math.min(PLMAX,L),0); }); }catch(x){ console.error('보유 창 2.7.1',x); } return r; }; }
/* 고르는 창(버릴 권능 · 레벨 올릴 권능) */
{ const pw=plWin; plWin=function(mode){ const r=pw.apply(this,arguments); try{ document.querySelectorAll('#sywin [data-plpick]').forEach(b=>{ const id=b.dataset.plpick; if(!plHas(id)) return; const a=plOf(id); if(mode==='lv') plCard(b,id,Math.min(PLMAX,a+1),a); else plCard(b,id,a,0); const sm=b.querySelector('small'); if(sm&&mode==='lv') sm.remove(); const n=b.querySelector('p.note'); if(n) n.innerHTML=plTextHtml(POWERS[id].text,mode==='lv'?Math.min(PLMAX,a+1):a,mode==='lv'?a:0).split('\n').filter(l=>l[0]!=='#').join('<br>'); }); }catch(x){ console.error('고르는 창 2.7.1',x); } return r; }; }
