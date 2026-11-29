"use strict";
/* ════════════════ 2.9.4 대전 · 등반 · 메뉴 편의 ════════════════
   숫자와 싸움 계산은 건드리지 않는다(보이는 것만 더한다).
   대전: 1) 멈춤 화면에 지금 걸린 상태
   등반: 3) 체력 막대  4) 방금 싸움 요약  5) 쓰러진 화면 요약
   메뉴: 6) 재화 줄  7) 마지막 탭 기억(저장 칸 aetherTab)  8) 탭 밀어 넘기기  9) 설정 찾기 */
{ const st=document.createElement('style');
  st.textContent='#p-st294{grid-column:1 / -1;border:1px solid var(--line);border-radius:10px;background:var(--deep);padding:8px 10px;margin:8px 0 0}#p-st294 h3{margin:0 0 4px;font-size:12px;letter-spacing:.2em;color:var(--gold)}#p-st294 .who{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:4px 0;font-size:13px}#p-st294 .who b{min-width:3.2em}#p-st294 .who span{font-size:12px;line-height:1.6;padding:0 8px;border-radius:999px;border:1px solid var(--aether);color:var(--aether);white-space:nowrap}#p-st294 .who em{font-style:normal;color:var(--muted);font-size:12px}'
   +'#tw-body .hp294{height:8px;border-radius:5px;background:#0a0f24;border:1px solid var(--line);overflow:hidden;margin:2px 0 8px}#tw-body .hp294 i{display:block;height:100%;background:var(--ok)}#tw-body .hp294.low i{background:var(--foe)}#tw-body .hp294.mid i{background:var(--warn)}'
   +'#tw-body .sum294{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}#tw-body .sum294 span{font-size:12.5px;line-height:1.7;padding:1px 10px;border-radius:999px;border:1px solid var(--line);background:var(--deep);white-space:nowrap}#tw-body .sum294 span b{color:var(--gold)}#tw-body .sum294 span.up b{color:var(--ok)}#tw-body .sum294 span.dn b{color:var(--foe)}'
   +'.cur294{display:flex;justify-content:flex-end;gap:10px;font-size:12px;color:var(--muted);margin:0 0 6px;min-height:16px}.cur294 b{color:var(--gold);font-weight:700;font-variant-numeric:tabular-nums}'
   +'#of294{width:100%;margin:0 0 8px}#of294n{margin:0 0 8px}';
  document.head.appendChild(st); }

/* ── 1) 멈춤 화면: 지금 걸린 상태(이름 · 남은 시간) ── */
function st294Draw(){ const pz=$('pause'); if(!pz||pz.hidden||!running||!me) return; let box=$('p-st294'); if(!box){ box=document.createElement('div'); box.id='p-st294'; const dock=pz.querySelector('.dock'); if(dock) dock.after(box); else pz.querySelector('.wrap').appendChild(box); }
  const row=(who,e)=>{ const d=document.createElement('div'); d.className='who'; const b=document.createElement('b'); b.textContent=who; d.appendChild(b); let L=[]; try{ L=e&&!e.dead?stateList(e):[]; }catch(x){} L=L.filter(s=>s&&s[0]).slice(0,10);
    if(!L.length){ const em=document.createElement('em'); em.textContent=e&&e.dead?'쓰러졌다':'걸린 상태 없음'; d.appendChild(em); } for(const s of L){ const sp=document.createElement('span'); const t=+s[1]; sp.textContent=String(s[0])+(Number.isFinite(t)&&t>0&&t<600?' '+(t<10?t.toFixed(1):Math.round(t))+'초':''); d.appendChild(sp); } return d; };
  const h=document.createElement('h3'); h.textContent='지금 걸린 상태'; box.replaceChildren(h,row('나',me),row('상대',foe&&foe!==me?foe:null)); }
setInterval(()=>{ try{ st294Draw(); }catch(x){} },500);

/* ── 3) 등반 체력 막대 · 4) 방금 싸움 요약 · 5) 쓰러진 화면 요약 ── */
const RUN294={hp0:null,max0:0,coin0:0,star0:0,earn:0,line:null,fl:0};
const tw294Hp=()=>TW.hp==null?twMax():Math.max(0,Math.round(TW.hp));
function tw294Bar(box){ if(!box||box.querySelector('.hp294')) return; for(const p of box.querySelectorAll('p.sub')){ const m=/체력 ([\d,]+) \/ ([\d,]+)/.exec(p.textContent); if(!m) continue; const a=+m[1].replace(/,/g,''),b=+m[2].replace(/,/g,''); if(!(b>0)) return; const r=Math.max(0,Math.min(1,a/b)),d=document.createElement('div'); d.className='hp294'+(r<.3?' low':r<.6?' mid':''); const i=document.createElement('i'); i.style.width=Math.round(r*100)+'%'; d.appendChild(i); d.setAttribute('role','img'); d.setAttribute('aria-label','체력 '+Math.round(r*100)+'%'); p.after(d); return; } }
function tw294Chip(box,L){ const d=document.createElement('div'); d.className='sum294'; for(const [a,v,c] of L){ const sp=document.createElement('span'); if(c) sp.className=c; sp.append(a+' '); const b=document.createElement('b'); b.textContent=v; sp.appendChild(b); d.appendChild(sp); } return d; }
{ const tg=towerGo; towerGo=function(){ try{ if(typeof TW!=='undefined'&&TW&&!NET.client){ RUN294.hp0=tw294Hp(); RUN294.max0=twMax(); RUN294.coin0=PF.coin; RUN294.star0=PF.star; RUN294.fl=TW.floor; RUN294.line=null; } }catch(x){} return tg.apply(this,arguments); }; }
{ const ts0=towerStart; towerStart=function(resume){ if(!resume){ RUN294.earn=0; RUN294.line=null; RUN294.hp0=null; } return ts0.apply(this,arguments); }; }
{ const ts=towerScreen; towerScreen=function(lost){ const r=ts.apply(this,arguments); try{ const body=$('tw-body'); if(!body) return r;
      if(lost){ if(RUN294.hp0!=null){ RUN294.earn+=Math.max(0,PF.coin-RUN294.coin0); RUN294.hp0=null; } if(!body.querySelector('.sum294')){ const top=Math.max(0,lost.floor-1),best=PF.tw&&PF.tw.best||0,L=[['넘은 층',top+'층'],['얻은 것',(lost.picks?lost.picks.length:0)+'개']]; if(RUN294.earn>0) L.push(['받은 코인','+'+RUN294.earn.toLocaleString(),'up']); L.push(lost.rec?['새 기록',best+'층','up']:best>top?['최고 기록까지',(best-top)+'층']:['최고 기록',best+'층']); const at=body.querySelector('p.sub')||body.querySelector('header'); if(at) at.after(tw294Chip(body,L)); } return r; }
      if(typeof TW==='undefined'||!TW) return r; tw294Bar(body);
      /* 이긴 직후(보상을 고르는 화면): 방금 싸움에서 잃은 체력 · 받은 코인 */
      if(TW.rew&&RUN294.hp0!=null&&TW.floor>RUN294.fl){ const hp1=tw294Hp(),dc=Math.max(0,PF.coin-RUN294.coin0),ds=Math.max(0,PF.star-RUN294.star0); RUN294.earn+=dc; RUN294.line=[['방금 싸움','체력 '+RUN294.hp0.toLocaleString()+' → '+hp1.toLocaleString(),hp1<RUN294.hp0?'dn':'up']]; if(dc) RUN294.line.push(['코인','+'+dc.toLocaleString(),'up']); if(ds) RUN294.line.push(['별무리','+'+ds,'up']); RUN294.hp0=null; }
      if(TW.rew&&RUN294.line&&!body.querySelector('.sum294')){ const at=body.querySelector('header'); if(at) at.after(tw294Chip(body,RUN294.line)); }
    }catch(x){ console.error('등반 화면 2.9.4',x); } return r; }; }
{ const cm=coMine; coMine=function(){ const r=cm.apply(this,arguments); try{ tw294Bar($('co-mine')); }catch(x){} return r; }; }

/* ── 6) 재화 줄: 대전 · 가방 말고도 어느 탭에서나 코인 · 별무리가 보인다 ── */
{ const mk=()=>{ for(const pg of ['chars','net','yuhui','abyss','rec','opts']){ const sec=document.querySelector('section[data-page="'+pg+'"]'); if(!sec||sec.querySelector(':scope > .cur294')) continue; const d=document.createElement('div'); d.className='cur294'; d.innerHTML='<span>코인 <b data-k="coin"></b></span><span>별무리 <b data-k="star"></b></span>'; sec.insertBefore(d,sec.firstChild); } };
  let sig=''; const up=()=>{ try{ if($('sel').hidden) return; mk(); const s=PF.coin+':'+PF.star; if(s===sig&&document.querySelector('.cur294 b').textContent) return; sig=s; document.querySelectorAll('.cur294 b').forEach(b=>{ b.textContent=Math.round(PF[b.dataset.k]||0).toLocaleString(); }); }catch(x){} };
  up(); setInterval(up,800); }

/* ── 7) 마지막에 보던 탭 기억 ── */
if(typeof SAVEKEYS!=='undefined'&&!SAVEKEYS.includes('aetherTab')) SAVEKEYS.push('aetherTab');
{ const gp=goPage; goPage=function(p){ const r=gp.apply(this,arguments); try{ if(page===p) localStorage.setItem('aetherTab',p); }catch(x){} return r; };
  /* 초대 링크로 들어올 때 · 자동 시험에서는 건너뛴다 */
  try{ const t=localStorage.getItem('aetherTab'); if(t&&t!=='play'&&t!=='abyss'&&/^[a-z]{2,8}$/.test(t)&&!/[?&](room|bc)\b/.test(location.search)&&!navigator.webdriver&&document.querySelector('section[data-page="'+t+'"]')) setTimeout(()=>{ try{ if(page==='play'&&!running&&!(NET.host||NET.client)) gp(t), $('sel').dataset.pg=page; }catch(x){} },0); }catch(x){} }

/* ── 8) 탭 밀어 넘기기: 고르는 화면에서 좌우로 밀면 옆 탭으로. 옆으로 미는 칸 · 입력 칸 · 그림 위에서는 넘기지 않는다 ── */
{ const pg=$('pages'); let s=null;
  const blocked=el=>{ for(let n=el;n&&n!==pg;n=n.parentElement){ if(/^(INPUT|TEXTAREA|SELECT|CANVAS)$/.test(n.tagName)) return true; if(n.scrollWidth>n.clientWidth+6){ const ox=getComputedStyle(n).overflowX; if(ox==='auto'||ox==='scroll') return true; } } return false; };
  if(pg){ pg.addEventListener('touchstart',e=>{ s=null; if(e.touches.length!==1||running) return; const t=e.touches[0]; if(blocked(e.target)) return; s={x:t.clientX,y:t.clientY,t:performance.now()}; },{passive:true});
    pg.addEventListener('touchend',e=>{ const a=s; s=null; if(!a||running||$('sel').hidden) return; const t=e.changedTouches[0],dx=t.clientX-a.x,dy=t.clientY-a.y; if(performance.now()-a.t>600||Math.abs(dx)<80||Math.abs(dy)>Math.abs(dx)*.5) return;
      const L=[...$('nav').querySelectorAll('button')].map(b=>b.dataset.p),i=L.indexOf(page),j=i+(dx<0?1:-1); if(i<0||j<0||j>=L.length) return; goPage(L[j]); },{passive:true});
    pg.addEventListener('touchcancel',()=>{ s=null; },{passive:true}); } }

/* ── 9) 설정 찾기 ── */
function of294Apply(){ const sec=document.querySelector('section[data-page="opts"]'),inp=$('of294'); if(!sec||!inp) return; const q=inp.value.trim().toLowerCase(),box=sec.querySelector('.optbox'); let hit=0;
  const groups=d=>{ const G=[]; let cur=null; for(const c of d.children){ if(c.tagName==='SUMMARY') continue; if(c.tagName==='H2'){ cur=[c]; G.push(cur); } else if(cur) cur.push(c); else G.push([c]); } return G; };
  const one=d=>{ if(!q){ if(d.dataset.o294!==undefined){ d.open=d.dataset.o294==='1'; delete d.dataset.o294; } d.style.display=''; for(const c of d.children) c.style.display=''; return; }
    if(d.dataset.o294===undefined) d.dataset.o294=d.open?'1':'0'; let n=0; const sm=d.querySelector(':scope > summary'),all=sm&&sm.textContent.toLowerCase().includes(q);
    const G=groups(d),M=G.map(g=>g.some(c=>c.textContent.toLowerCase().includes(q))),any=M.some(Boolean);   /* 묶음 이름만 맞으면 그 묶음을 통째로 보인다 */
    G.forEach((g,i)=>{ const ok=M[i]||(!any&&all); for(const c of g) c.style.display=ok?'':'none'; if(ok) n++; }); d.style.display=n?'':'none'; if(n) d.open=true; hit+=n; };
  if(box) box.querySelectorAll(':scope > details').forEach(one); sec.querySelectorAll(':scope > details').forEach(one);
  const no=$('of294n'); if(no) no.hidden=!q||hit>0; }
{ const sec=document.querySelector('section[data-page="opts"]'),box=sec&&sec.querySelector('.optbox'); if(box&&!$('of294')){ box.insertAdjacentHTML('beforebegin','<input type="text" id="of294" maxlength="16" placeholder="설정 찾기 (예: 진동 · 글자 · 소리)" autocomplete="off" enterkeyhint="search"><p class="note" id="of294n" hidden>맞는 설정이 없다.</p>');
    $('of294').addEventListener('input',of294Apply); sec.addEventListener('click',()=>{ if($('of294').value.trim()) setTimeout(of294Apply,60); }); } }
