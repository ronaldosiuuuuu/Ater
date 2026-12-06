"use strict";
/* ════════════════ 2.5.0 글 손질 · 등반 화면 다듬기 ════════════════
   글(오타 · 조사 · 표기 통일 · 만드는 사람 말 걷어 내기)은 각 파일에서 바로 고쳤다. 여기에는 화면 배치만 둔다.
   1) 등반 보상 · 상인 · 길 · 층 화면: 고를 것을 위로 올리고, 가진 권능 · 장비 목록은 접어 둔다. 단추 둘(보유 권능 및 장비 · 시너지 도감)은 한 줄에 놓는다.
   2) 등반 층 화면: 컴퓨터 실력 · 상대 강화 수치를 딱지로 보인다.
   3) 등반 첫 화면: 긴 규칙 문단을 줄 목록으로 나눈다.
   숫자와 동작은 건드리지 않는다(앞 덩어리가 만든 화면을 다시 놓기만 한다). */
/* 모양(CSS)은 ui/legacy.css로 옮겼다 */

/* 문단 하나를 문장마다 한 줄인 목록으로 바꾼다(글은 그대로, textContent로만 옮긴다) */
function tw25List(p,title,strip){ let t=p.textContent.trim(); if(strip&&t.indexOf(strip)===0) t=t.slice(strip.length); const L=t.replace(/([다\)%])\.\s+/g,'$1\u0001').split('\u0001').map(s=>s.replace(/\.$/,'').trim()).filter(Boolean); if(L.length<2) return;
  const h=document.createElement('h3'); h.className='tw25-h'; h.textContent=title; const ul=document.createElement('ul'); ul.className='tw25-ul'; for(const s of L){ const li=document.createElement('li'); li.textContent=s; ul.appendChild(li); } p.replaceWith(h,ul); }

/* 보상 · 상인 · 길 · 층 화면(방장 · 혼자)과 손님 화면(box)에서 같이 쓴다 */
function tw25Tidy(box){ if(!box) return;
  /* 단추 둘을 한 줄로 */
  const inv=box.querySelector('#tw-inv'),dex=box.querySelector('#sy-dex');
  if(inv&&dex&&!box.querySelector('.tw25-row')){ const row=document.createElement('div'); row.className='tw25-row'; inv.before(row); row.append(inv,dex); }
  /* 가진 권능 · 장비 목록은 접어서 고를 것 아래로 */
  if(!box.querySelector('details.tw25-own')){ const own=[...box.querySelectorAll('p.note')].filter(p=>/^(권능|장비):/.test(p.textContent.trim()));
    if(own.length&&(inv||box.id==='co-mine')){ const d=document.createElement('details'); d.className='tw25-own'; const s=document.createElement('summary'); s.textContent='가진 권능 · 장비 한눈에 보기'; d.appendChild(s);
      const cards=box.querySelectorAll('.bcard'),dock=box.querySelector('.dock'); if(cards.length){ let at=cards[cards.length-1]; if(at.nextElementSibling&&at.nextElementSibling.matches('[data-syct]')) at=at.nextElementSibling; at.after(d); } else if(dock) dock.before(d); else box.appendChild(d); for(const p of own) d.appendChild(p); } }
  /* 층 화면: 컴퓨터 실력 · 상대 강화 수치를 딱지로 */
  if(!box.querySelector('.tw25-chips')){ for(const p of box.querySelectorAll('p.note')){ if(p.closest('details')) continue; const m=/컴퓨터 난이도 (쉬움|보통|어려움)((?: · [^·.]+? \+[\d.]+%)*)\.\s*/.exec(p.textContent); if(!m||p.children.length) continue;
      const chips=document.createElement('div'); chips.className='tw25-chips'; const add=(a,b,c)=>{ const sp=document.createElement('span'); if(c) sp.className=c; sp.append(a+' '); const bb=document.createElement('b'); bb.textContent=b; sp.appendChild(bb); chips.appendChild(sp); };
      add('컴퓨터 난이도',m[1],m[1]==='어려움'?'d2':''); for(const x of m[2].split(' · ').filter(Boolean)){ const q=/^(.+?) (\+[\d.]+%)$/.exec(x.trim()); if(q) add(q[1],q[2]); }
      p.textContent=(p.textContent.slice(0,m.index)+p.textContent.slice(m.index+m[0].length)).trim(); p.before(chips); if(!p.textContent) p.remove(); break; } } }

{ const ts=towerScreen; towerScreen=function(lost){ const r=ts.apply(this,arguments); try{ if(!lost&&typeof TW!=='undefined'&&TW) tw25Tidy($('tw-body')); }catch(x){ console.error('등반 화면 2.5',x); } return r; }; }
{ const cm=coMine; coMine=function(){ const r=cm.apply(this,arguments); try{ tw25Tidy($('co-mine')); }catch(x){ console.error('손님 화면 2.5',x); } return r; }; }
{ const th=towerHome; towerHome=function(){ const r=th.apply(this,arguments); try{ const body=$('tw-body'),ps=[...body.querySelectorAll(':scope > p.note')]; if(ps[0]) tw25List(ps[0],'규칙'); if(ps[1]) tw25List(ps[1],'보상','보상 · '); }catch(x){ console.error('등반 첫 화면 2.5',x); } return r; }; }
