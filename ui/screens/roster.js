/* 캐릭터 도감(UI.dex): 캐릭터 탭(section[data-page=chars]) 맨 위에 새 그릇 #ae-dex를 두고 그린다.
   팀원 칸 줄(#roster) 아래에 놓고, 위에서부터 수집 막대(가진 수 / 모두 · 이정표) → 찾기 칸(옛 #q를 옮겨 담는다) · 필터 단추 → 칩 줄(전체 · 즐겨찾기 · 최근 · 직업마다 막대) → 캐릭터 칸 격자.
   가진 캐릭터는 문장 카드, 아직 없는 캐릭터는 그림자 칸(이름은 흐리게). 새로 얻고 아직 열어 보지 않은 캐릭터에는 NEW.
   누르면: 캐릭터 탭에서는 상세(info)가 열리고, 「누구로 싸울까」 시트(ui/screens/sheets.js가 이 그릇째 옮겨 담는다) 안에서는 고른다.
           캐릭터 탭에서도 팀원 칸(#roster 칩)을 고른 동안에는 고른다. 길게 누르면 어디서든 상세.
   옛 목록(#list · #tabs · #gf · #recent · #clsline · 무작위 단추 줄 · #rg)은 지우지 않고 숨긴다(엔진이 읽는 순간 묶고, 옛 감싸기가 그 안을 고친다).
   옛 drawSel이 #list를 다시 그릴 때마다(사건 'seldraw') 이 격자도 다시 그린다. 고르기 · 즐겨찾기 · 무작위는 옛 함수 · 옛 단추를 그대로 부른다.
   「필터 · 무작위」 시트(#ae-dexv): 등급 필터(옛 #gf 단추를 대신 누른다) · 무작위로 고르기(옛 #randme · #rand) · 무작위에 나올 등급(옛 #rg).
   셈 · 저장 꼴은 건드리지 않는다. 화면 칸에는 NEW를 지운 것(aetherUI seen.ch)만 적는다 */
(()=>{ 'use strict';
  if(!window.UI||!UI.vm||UI.dex) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const later=e=>setTimeout(()=>{ throw e; },0);
  const CLSI={전사:'sword',수호자:'shield',마법사:'staff',암살자:'dagger',지원가:'leaf',척후병:'bow',신화:'spark'};
  const GRADES=['전체','고화','서사','전설','히든','신화'];
  const D={ view:'all' };   /* 칩 줄에서 고른 것: all · fav · recent · 직업 이름 (메모리만) */

  const SEC=()=>document.querySelector('section[data-page="chars"]');
  const inPick=()=>{ const d=$('ae-pickv'); return !!d&&!d.hidden&&!!d.querySelector('#ae-dex'); };
  const teamSlot=()=>safe(()=>typeof xs==='function'&&xs(slot),false);

  /* ── 초성 찾기 ── 「ㄹㅅ」로 「로스」를 찾는다. 이름 · 칭호 · 직업 · 등급 어디에 들어 있어도 된다 */
  const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
  const cho=t=>String(t).replace(/[가-힣]/g,ch=>CHO[Math.floor((ch.charCodeAt(0)-0xAC00)/588)]);
  const onlyCho=q=>/^[ㄱ-ㅎ\s]+$/.test(q);
  const hit=(c,q)=>{ if(!q) return true; const t=c.name+' '+c.cls+' '+c.grade; if(t.includes(q)) return true;
    if(onlyCho(q)){ const qq=q.replace(/\s+/g,''); return cho(t.replace(/\s+/g,'')).includes(qq); } return false; };

  /* ── 목록 ── */
  const ORD=()=>safe(()=>ORDER,['전사','수호자','마법사','암살자','지원가','척후병','신화']);
  const gord=g=>safe(()=>GORD[g],9);
  const lockedK=k=>safe(()=>typeof locked==='function'&&locked(k),false);
  const favL=()=>safe(()=>QOL.fav.slice(),[]);
  const recentL=()=>safe(()=>recent.slice(),[]);
  const qv=()=>safe(()=>($('q').value||'').trim(),'');
  const gfv=()=>safe(()=>gf,'전체');
  const listOf=pick=>{ const O=ORD(),q=qv(),g=gfv(),F=favL(),R=recentL();
    let L=safe(()=>Object.values(CH),[]).filter(c=>c&&!c.re&&!c.mon&&!c.mob&&!c.kit&&O.includes(c.cls)&&(!pick||!lockedK(c.key)));
    if(q) L=L.filter(c=>hit(c,q));
    else { if(g!=='전체') L=L.filter(c=>c.grade===g);
      if(D.view==='fav') L=L.filter(c=>F.includes(c.key));
      else if(D.view==='recent') L=R.map(k=>L.find(c=>c.key===k)).filter(Boolean);
      else if(D.view!=='all') L=L.filter(c=>c.cls===D.view); }
    if(D.view==='recent'&&!q) return L;
    const at=new Map(L.map((c,i)=>[c.key,i]));
    return L.sort((a,b)=>{ const fa=F.indexOf(a.key),fb=F.indexOf(b.key); if((fa>=0)!==(fb>=0)) return fa>=0?-1:1; if(fa>=0) return fa-fb;
      return O.indexOf(a.cls)-O.indexOf(b.cls)||gord(a.grade)-gord(b.grade)||at.get(a.key)-at.get(b.key); }); };

  /* ── 칸 하나 ── */
  const card=(c,V,pick)=>{ const k=c.key,[ttl,nm]=String(c.name).split(', '),lk=lockedK(k),F=favL().includes(k);
    const me=safe(()=>sel.me===k&&!sel.meRnd,false),foe=safe(()=>sel.foe===k&&!sel.foeRnd&&!RAID(),false);
    const M=UI.vm.master(k),nw=!!V.isNew[k];
    const tag=me?h`<em class="ae-tag ae-tag--me">나</em>`:foe?h`<em class="ae-tag ae-tag--foe">상대</em>`:nw?h`<em class="ae-tag ae-tag--new">NEW</em>`:'';
    const col=safe(()=>GCOL[c.grade],''),cc=String(c.col||'');
    const st=lk?'':h`<span class="ae-st" aria-hidden="true">${[0,1,2].map(i=>raw('<i'+(i<M.n?' class="on"':'')+'>★</i>'))}</span><i class="ae-mb" aria-hidden="true"><i style="${'width:'+M.pct+'%'}"></i></i>`;
    const lab=(nm||ttl)+' · '+c.grade+' '+c.cls+(lk?' · 아직 없다':'')+(me?' · 나':'')+(foe?' · 상대':'')+(nw?' · 새로 획득':'')+(lk?'':' · 숙련 별 '+M.n+'개');
    return h`<div class="${'ae-ch'+(lk?' lock':'')+(me?' me':'')+(foe?' foe':'')}" style="${'--g:'+col+';--c:'+cc}">
      <button type="button" class="ae-chb pick" data-k="${k}" aria-label="${lab}"><span class="ae-av">${lk?ic('person'):UI.icon.char(k,CLSI[c.cls]||'person')}</span>${tag}<b>${lk?nm||ttl:nm||ttl}</b><small>${c.grade+' · '+c.cls}</small>${st}</button>
      ${lk?'':h`<button type="button" class="${'favb'+(F?' on':'')}" data-fav="${k}" aria-label="${F?'즐겨찾기에서 빼기':'즐겨찾기에 넣기'}">${F?'★':'☆'}</button>`}
    </div>`; };
  const rndCard=()=>{ const s=safe(()=>slot,'me'),R=UI.vm.role(); if(s==='foe'&&!R.foe) return '';
    const on=safe(()=>s==='me'||s==='foe'?!!sel[s+'Rnd']:false,false);
    return h`<div class="${'ae-ch ae-rnd'+(on?' me':'')}"><button type="button" class="ae-chb" data-a="dex-rnd" aria-label="무작위 · 판마다 새로 정한다"><span class="ae-av">${ic('dice')}</span><b>무작위</b><small>${teamSlot()?'안 고르면 무작위':'판마다 새로'}</small></button></div>`; };

  /* ── 수집 막대 · 칩 줄 ── */
  const head=V=>{ const pct=Math.round(100*V.own/Math.max(1,V.all));
    const ticks=V.mile.map(x=>raw('<i class="'+(V.own>=x?'on':'')+'" style="left:'+Math.round(100*x/Math.max(1,V.all))+'%"></i>'));
    return h`<div class="ae-dex-sum" id="ae-dex-sum"><div class="ae-dex-n"><b>${V.own}</b><span>${'/ '+V.all}</span><small>${V.next?'다음 목표 '+V.next+'명 · '+(V.next-V.own)+'명 남음':'보유 캐릭터'}</small></div>
      <div class="ae-dex-bar" role="progressbar" aria-label="보유 캐릭터" aria-valuemin="0" aria-valuemax="${V.all}" aria-valuenow="${V.own}"><i style="${'width:'+pct+'%'}"></i>${ticks}</div></div>`; };
  const chips=(V,pick)=>{ const F=favL(),R=recentL(),one=(id,label,n,bar)=>{ const on=D.view===id;
      return h`<button type="button" class="${'ae-chip'+(on?' on':'')}" data-dv="${id}" aria-pressed="${String(on)}"><span>${label}</span>${n!=null?h`<small>${n}</small>`:''}${bar!=null?h`<i class="ae-cb" aria-hidden="true"><i style="${'width:'+bar+'%'}"></i></i>`:''}</button>`; };
    const all=pick?null:V.own+'/'+V.all;
    return h`<div class="ae-dex-chips" role="group" aria-label="보기">${one('all','전체',all)}${one('fav','즐겨찾기',String(F.length))}${R.length?one('recent','최근'):''}${V.CLS.filter(c=>V.by[c].all).map(c=>one(c,c,pick?null:V.by[c].own+'/'+V.by[c].all,pick?null:Math.round(100*V.by[c].own/Math.max(1,V.by[c].all))))}</div>`; };
  const isCls=v=>ORD().includes(v);
  const fLab=()=>{ const g=gfv(),a=[]; if(g!=='전체') a.push(g); if(isCls(D.view)) a.push(D.view); return a.join(' · ')||'필터'; };
  const tools=()=>{ const g=gfv();
    return h`<div class="ae-dex-tools"><label class="ae-dex-q" id="ae-dex-q" aria-label="검색">${ic('search')}</label><button type="button" class="${'ae-btn ae-btn--ghost ae-dex-f'+(g!=='전체'||isCls(D.view)?' on':'')}" data-a="dex-f" aria-label="필터 · 무작위">${ic('list')}<span>${fLab()}</span></button></div>`; };

  /* ── 그리기 ── 칸이 바뀐 곳만(글이 같으면 그대로 둔다) */
  const put=(el,html)=>{ if(!el) return; const s=String(html); if(el.__h!==s){ el.__h=s; el.innerHTML=UI.h`${html}`; } };   /* html은 UI.h로 만든 것(그대로 지나간다). 날글이면 esc된다 */
  const ensure=()=>{ let d=$('ae-dex'); if(d) return d; const s=SEC(); if(!s) return null;
    d=document.createElement('div'); d.id='ae-dex'; d.className='ae-dex';
    d.innerHTML=UI.h`<div id="ae-dex-h"></div><div id="ae-dex-t"></div><div id="ae-dex-c"></div><div class="ae-dex-undo" id="ae-dex-undo" hidden></div><div class="ae-grid" id="ae-grid" role="list" aria-label="캐릭터"></div><p class="ae-dex-empty" id="ae-dex-e" hidden></p>`;
    const ro=$('roster'); if(ro&&ro.parentNode===s) ro.after(d); else s.insertBefore(d,s.firstChild);   /* 팀원 칸 줄(#roster) 바로 아래 */
    put($('ae-dex-t'),tools());
    const q=$('q'),lab=$('ae-dex-q'); if(q&&lab){ lab.appendChild(q); q.placeholder='이름 · 초성 · 직업군으로 검색'; }   /* 옛 찾기 칸(보상 코드도 여기서 받는다)을 그대로 옮긴다 */
    return d; };
  const draw=()=>{ const d=ensure(); if(!d) return; const pick=inPick(),V=UI.vm.dexVM();
    d.classList.toggle('in-pick',pick);
    put($('ae-dex-h'),pick?'':head(V));
    const t=$('ae-dex-t'); if(t){ const b=t.querySelector('[data-a=dex-f]'),g=gfv(); if(b){ b.classList.toggle('on',g!=='전체'||isCls(D.view)); const sp=b.querySelector('span'); if(sp) sp.textContent=fLab(); } }
    if(D.view==='recent'&&!recentL().length) D.view='all';
    put($('ae-dex-c'),qv()?'':chips(V,pick));
    const L=listOf(pick),tp=teamSlot(),showRnd=pick&&!qv()&&D.view==='all';
    put($('ae-grid'),h`${showRnd||(!pick&&tp&&!qv()&&D.view==='all')?rndCard():''}${L.map(c=>card(c,V,pick))}`);
    const e=$('ae-dex-e'); if(e){ const none=!L.length; e.hidden=!none; if(none) e.textContent=qv()?'「'+qv()+'」에 맞는 캐릭터가 없다':D.view==='fav'?'즐겨찾기한 캐릭터가 없다 · 캐릭터 칸의 ☆를 누르면 추가된다':'이 조건에 맞는 캐릭터가 없다'; }
    d.classList.toggle('team',tp); const hn=$('hint'); if(hn) hn.classList.toggle('ae-on',tp);   /* 팀원 칸을 고르는 동안만 옛 안내 글을 보인다 */
    if(!pick) UI.vm.dexSeed(); };
  let raf=0;
  const soon=()=>{ if(raf) return; raf=(window.requestAnimationFrame||setTimeout)(()=>{ raf=0; try{ draw(); }catch(e){ later(e); } }); };

  /* ── 누름 ── */
  let lp=null,lpT=0;
  const grid=()=>$('ae-grid');
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#ae-dex [data-dv],#ae-dex [data-a],#ae-grid .ae-chb'):null; if(!t) return;
    if(t.dataset.dv){ D.view=t.dataset.dv; draw(); const g=grid(); if(g&&!inPick()) try{ $('ae-dex-c').scrollIntoView({block:'nearest'}); }catch(x){} return; }
    const A=t.dataset.a;
    if(A==='dex-f'){ sheet(); return; }
    if(A==='dex-rnd'){ const s=safe(()=>slot,'me'); if(teamSlot()){ const b=$('rclr'); if(b&&!b.disabled) b.click(); return; } const b=$(s==='foe'?'rand':'randme'); if(b) b.click(); return; }
    const k=t.dataset.k; if(!k) return;
    if(lp===k&&Date.now()-lpT<900){ lp=null; e.preventDefault(); return; }   /* 길게 눌러 상세를 연 뒤 떼는 누름 */
    if(inPick()||teamSlot()){ if(typeof pickCh==='function') pickCh(k); return; }
    if(typeof info==='function') info(k); });
  /* 길게 누르면 상세 */
  { let tm=0,k0=null,x0=0,y0=0; const stop=()=>{ if(tm) clearTimeout(tm); tm=0; };
    document.addEventListener('pointerdown',e=>{ const t=e.target&&e.target.closest?e.target.closest('#ae-grid .ae-chb[data-k]'):null; stop(); if(!t||e.button>0) return; k0=t.dataset.k; x0=e.clientX; y0=e.clientY;
      tm=setTimeout(()=>{ tm=0; lp=k0; lpT=Date.now(); if(typeof info==='function') info(k0); },520); },true);
    document.addEventListener('pointermove',e=>{ if(tm&&Math.hypot(e.clientX-x0,e.clientY-y0)>10) stop(); },true);
    for(const ev of ['pointerup','pointercancel']) document.addEventListener(ev,stop,true);
    document.addEventListener('contextmenu',e=>{ if(e.target&&e.target.closest&&e.target.closest('#ae-grid .ae-chb')) e.preventDefault(); }); }

  /* ── 즐겨찾기 빼기 되돌리기(5초) ── 옛 처리기(game/v2.8.0.js, document 앞)가 넣고 빼기 전에 자리를 적어 둔다 */
  { let was=null,tm=0;
    addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('#ae-dex .favb,#info .favb'):null; was=b?{k:b.dataset.fav,i:favL().indexOf(b.dataset.fav)}:null; },true);
    document.addEventListener('click',()=>{ const w=was; was=null; if(!w||w.i<0||favL().includes(w.k)) return; const u=$('ae-dex-undo'); if(!u) return;
      const nm=safe(()=>CH[w.k].name.split(', ')[1],'');
      put(u,h`<span>${'즐겨찾기에서 뺐다 · '+nm}</span><button type="button" class="ae-btn ae-btn--ghost" data-a="dex-undo">되돌리기</button>`); u.hidden=false; u.__w=w;
      if(tm) clearTimeout(tm); tm=setTimeout(()=>{ u.hidden=true; u.__w=null; },5000); },true);
    document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#ae-dex-undo [data-a=dex-undo]'):null; if(!t) return; const u=$('ae-dex-undo'),w=u&&u.__w; if(!w) return;
      u.hidden=true; u.__w=null; if(tm) clearTimeout(tm);
      try{ if(!QOL.fav.includes(w.k)){ QOL.fav.splice(Math.min(w.i,QOL.fav.length),0,w.k); qolSave(); } drawSel(); }catch(x){ later(x); } }); }

  /* ━━━━ 필터 · 무작위 시트(#ae-dexv) ━━━━ 옛 단추(#gf · #randme · #rand · #rg)를 대신 누른다 */
  const press=sel=>{ const b=document.querySelector(sel); if(b&&!b.disabled){ b.click(); return true; } return false; };
  const sheetHtml=()=>{ const g=gfv(),R=UI.vm.role(),rg=new Set(safe(()=>OPT.rg.split(','),[])),tp=teamSlot();
    return h`<div class="wrap"><div class="ae-sh"><b>필터 · 무작위</b><span>${'등급 '+g+' · 직업군 '+(isCls(D.view)?D.view:'전체')}</span><button type="button" class="tb-ic" data-a="dexv-x" aria-label="닫기">${ic('x')}</button></div>
      <section class="ae-ss"><h3>등급</h3><div class="ae-dex-chips wrapc" role="group" aria-label="등급">${GRADES.map(x=>h`<button type="button" class="${'ae-chip'+(g===x?' on':'')}" data-gf="${x}" aria-pressed="${String(g===x)}"><span>${x}</span></button>`)}</div></section>
      <section class="ae-ss"><h3>직업군</h3><div class="ae-dex-chips wrapc" role="group" aria-label="직업군">${['전체'].concat(safe(()=>UI.vm.dexVM().CLS.filter(c=>UI.vm.dexVM().by[c].all),ORD())).map(x=>{ const on=x==='전체'?!isCls(D.view):D.view===x; return h`<button type="button" class="${'ae-chip'+(on?' on':'')}" data-cf="${x}" aria-pressed="${String(on)}">${x==='전체'?'':ic(CLSI[x]||'person')}<span>${x}</span></button>`; })}</div></section>
      <section class="ae-ss"><h3>무작위로 선택</h3><p class="ae-note">고르면 이름이 가려지고 전투가 시작될 때 정해진다.</p><div class="ae-dexv-row">
        <button type="button" class="ae-btn ae-btn--ghost" data-a="rme">${ic('dice')}<span>내 캐릭터 무작위</span></button>
        ${R.foe&&!safe(()=>RAID(),false)?h`<button type="button" class="ae-btn ae-btn--ghost" data-a="rfoe">${ic('dice')}<span>상대 무작위</span></button>`:''}
        ${tp?h`<button type="button" class="ae-btn ae-btn--ghost" data-a="rclr">이 칸을 무작위로</button>`:''}</div></section>
      <section class="ae-ss"><h3>무작위에 나올 등급</h3><div class="ae-dex-chips wrapc" role="group" aria-label="무작위에 나올 등급">${GRADES.slice(1).map(x=>h`<button type="button" class="${'ae-chip'+(rg.has(x)?' on':'')}" data-rg="${x}" aria-pressed="${String(rg.has(x))}"><span>${x}</span></button>`)}</div></section>
      <div class="ae-sa"><button type="button" class="ghost" data-a="dexv-x">닫기</button></div></div>`; };
  const sheet=()=>{ let d=$('ae-dexv'); if(!d) return; put(d,sheetHtml()); d.hidden=false; };
  const sheetClose=()=>{ const d=$('ae-dexv'); if(!d||d.hidden) return; d.hidden=true; };
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#ae-dexv [data-a],#ae-dexv [data-gf],#ae-dexv [data-rg],#ae-dexv [data-cf]'):null; if(!t||t.disabled) return; const d=$('ae-dexv');
    if(t.dataset.gf){ press('#gf [data-g="'+t.dataset.gf+'"]'); put(d,sheetHtml()); soon(); return; }
    if(t.dataset.cf){ const x=t.dataset.cf; if(x==='전체'){ if(isCls(D.view)) D.view='all'; } else D.view=x; put(d,sheetHtml()); soon(); return; }   /* 직업군: 위 칩 줄과 같은 칸(D.view)을 쓴다 */
    if(t.dataset.rg){ press('#rg [data-g="'+t.dataset.rg+'"]'); put(d,sheetHtml()); return; }
    const A=t.dataset.a;
    if(A==='dexv-x'){ sheetClose(); return; }
    if(A==='rme'||A==='rfoe'||A==='rclr'){ press(A==='rme'?'#randme':A==='rfoe'?'#rand':'#rclr'); sheetClose(); } });

  UI.dex={ draw:soon, now:()=>{ try{ draw(); }catch(e){ later(e); } }, sheet, close:sheetClose, cho };

  /* ── 다시 그리는 때 ── 옛 목록이 다시 그려질 때(drawSel) · 자료 사건 · 시트를 여닫을 때 */
  UI.on('seldraw',soon);   /* 옛 drawSel이 목록을 다시 그릴 때 */
  UI.on('reg',e=>{ if(e.open.includes('ae-pickv')||e.shut.includes('ae-pickv')) soon(); });   /* 고르기 시트를 여닫을 때(창 등록부 사건) */
  for(const ev of ['pf','qol','sel','room','ready']) UI.on(ev,soon);
  UI.on('page',p=>{ sheetClose(); if(p==='chars') soon(); });
  { const q=$('q'); if(q) q.addEventListener('input',soon); }
  { const d=document.createElement('div'); d.className='overlay ae-sheetv'; d.id='ae-dexv'; d.hidden=true; d.setAttribute('role','dialog'); d.setAttribute('aria-label','필터 · 무작위'); document.body.appendChild(d); }
  try{ draw(); }catch(e){ later(e); }
})();
