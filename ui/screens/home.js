/* 홈(UI.home): 대전 탭(play) 맨 위 그릇 #twcard에 「바로 대전」 큰 버튼 · 「오늘 할 일」 칸 넷과 「나 VS 상대」 큰 카드를 그린다. 싸우기 바의 「누구 vs 누구」 줄(#ae-vsl)도 여기서 쓴다.
   옛 hubCard(game/hoisted.js 자리표)가 이 함수를 부른다(탭을 옮길 때 · 등반을 닫을 때 · 임무를 받을 때 …). 자료가 바뀌면(UI 사건) 스스로도 다시 그린다.
   칸의 id(#hub-ms · #hub-dy · #hub-tw · #hub-st · #hub-tut)는 옛 누름 처리기(game/core.js · meta.js · v1.6-1.7.0.js)가 그대로 받는다.
   나 · 상대 칸을 누르면 「누구로 싸울까」 고르기 시트(ui/screens/sheets.js)가 열린다. 손님에게는 판 설정 대신 「방장이 정한 판」 한 줄을 둔다.
   카드에 보이는 이름은 옛 칸의 글(무작위 · 상대 편 사람 · 보스)을 그대로 옮긴다. 셈 · 저장은 건드리지 않는다. */
(()=>{ 'use strict';
  if(!window.UI||!UI.vm||UI.home) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const CLS={전사:'sword',수호자:'shield',마법사:'staff',암살자:'dagger',지원가:'leaf',척후병:'bow',신화:'spark'};
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };

  /* ── 오늘 할 일: 임무 · 도전 · 등반 · 이야기 ── */
  const todo=(v,R)=>{
    const ms=v.ms,msBig=ms.ready?'받기 '+ms.ready:ms.day+'/'+ms.dayN,msBar=Math.round(100*ms.day/Math.max(1,ms.dayN));
    const dy=v.daily.done?(v.daily.win?'이겼다':'졌다'):'아직';
    const tw=v.tower.floor?v.tower.floor+'층':(v.tower.best?v.tower.best+'층':'시작');
    const off=k=>!R[k];
    const tile=(id,a,icon,label,big,small,o)=>h`<button type="button" class="${'ae-tile'+(o&&o.cls?' '+o.cls:'')}"${id?raw(' id="'+id+'"'):''}${a?raw(' data-a="'+a+'"'):''}${o&&o.off?raw(' disabled'):''}><span class="ae-tl">${ic(icon)}<span>${label}</span></span><b>${big}</b>${o&&o.bar!=null?h`<i class="ae-tb"><u style="${'width:'+o.bar+'%'}"></u></i>`:h`<small>${small}</small>`}</button>`;
    return h`<div class="ae-sech"><h2>오늘 할 일</h2><span>${'오늘 '+ms.day+'/'+ms.dayN+' · 이번 주 '+ms.week+'/'+ms.weekN}</span></div>
      <div class="ae-todo">
        ${tile('hub-ms','','list','임무',msBig,'',{cls:ms.ready?'ae-ready':'',bar:msBar,off:off('todo')})}
        ${tile('hub-dy','','flame','도전',dy,v.daily.streak?'연속 '+v.daily.streak+'일':'오늘의 도전',{cls:v.daily.done?'':'ae-new',off:off('daily')})}
        ${R.tower==='co'?tile('','cotower','tower','함께 등반','함께','방의 모두가 같은 팀',{}):tile('hub-tw','','tower','등반',tw,v.tower.floor?'이어서':v.tower.best?'최고 '+v.tower.best+'층':'첫 등반',{off:off('tower')})}
        ${tile('hub-st','','book','이야기','★ '+v.story.st,'/ '+v.story.sm,{off:off('story')})}
      </div>`; };

  /* ── 나 VS 상대 ── 옛 칸(#slot-me · #slot-foe)의 글과 지금 고른 캐릭터로 그린다 */
  const side=(w,R)=>{ const b=$('slot-'+w); const name=safe(()=>b.querySelector('b').textContent,''),sub=safe(()=>b.querySelector('span').textContent,'');
    const raid=w==='foe'&&safe(()=>RAID(),false),k=safe(()=>raid?OPT.mon:kOf(w),''),c=safe(()=>CH[k],null),rnd=name==='무작위',human=w==='foe'&&!!b&&b.classList.contains('humanfoe');
    const icon=rnd?'dice':c&&c.mon?'skull':human?'people':CLS[c&&c.cls]||'person';
    const col=!rnd&&!human&&c?safe(()=>GCOL[c.grade],''):'';
    const n=w==='me'&&!rnd&&c?safe(()=>stars(k),0):-1;
    const title=rnd||human||(c&&c.mon)?sub:safe(()=>c.name.split(', ')[0],sub);
    const grade=!rnd&&!human&&c&&!c.mon?c.grade+' · '+c.cls+(c.re?' · 재림':''):'';
    const lock=w==='foe'&&(!R.foe||human);
    const tag=w==='me'?'나':raid?'보스':human?'상대 팀 · 사람':'상대';
    return h`<button type="button" class="${'ae-vs-slot '+w+(lock?' ae-view':'')}" data-a="${'pick-'+w}" aria-label="${tag+' · '+name+(lock?'':' · 눌러서 바꾼다')}"${lock&&!raid?raw(' aria-disabled="true"'):''}>
      <em class="ae-tag">${tag}</em><span class="ae-av"${col?raw(' style="--c:'+UI.esc(col)+'"'):''}>${!rnd&&!human&&c?UI.icon.char(k,icon):ic(icon)}</span><b>${name}</b><small>${title}</small>${grade?h`<span class="ae-gr">${'◆ '+grade}</span>`:''}${n>=0?h`<span class="ae-st" aria-label="${'숙련 별 '+n+'개'}">${[0,1,2].map(i=>raw('<i class="'+(i<n?'on':'')+'">★</i>'))}</span>`:''}</button>`; };
  const vs=R=>h`<div class="ae-vs" id="ae-vs">${side('me',R)}<i class="ae-vs-x" aria-hidden="true">VS</i>${side('foe',R)}</div><p class="ae-hint">${R.foe?'칸을 누르면 싸울 캐릭터를 고른다':'내 캐릭터만 고른다 · 상대는 방장이 정한다'}</p>`;

  /* ── 싸우기 바의 「누구 vs 누구」 ── */
  const vsl=()=>{ const el=$('ae-vsl'); if(!el) return; const a=safe(()=>$('slot-me').querySelector('b').textContent,''),b=safe(()=>$('slot-foe').querySelector('b').textContent,'');
    const html=UI.h`<b class="me">${a}</b><span>vs</span><b class="foe">${b}</b>`; if(el.__h!==String(html)){ el.__h=String(html); el.innerHTML=html; } };

  const draw=()=>{ vsl(); const el=$('twcard'); if(!el) return; const v=UI.vm.homeVM(),R=UI.vm.role();
    const tut=v.tut?h`<button type="button" class="tut" id="hub-tut"><span><b>처음이라면 · 첫 판 안내</b><small>1분 · 한 판 동안 조작을 하나씩 익힌다 · 코인 1,000</small></span><i>▶</i></button>`:'';
    const hs=R.mode?'':safe(()=>String(NET.hs&&NET.hs.sum||''),'');
    const gset=R.mode?'':h`<div class="ae-gset" role="note"><span>${ic('crown')}방장이 정한 판</span><b>${hs||'방장이 고르는 중'}</b></div>`;
    /* 바로 대전: 혼자일 때만(방 안에서는 방의 규칙대로 「전투 시작」을 쓴다). 누르면 game/flow.js의 quickPress */
    const quick=UI.vm.roomRole()==='solo'?h`<button type="button" class="ae-quick" data-a="quick"><span class="ae-qi">${ic('sword')}</span><span class="ae-qt"><b>바로 대전</b><small>1대1 단판 · 상대 무작위 · 바로 시작</small></span><i aria-hidden="true">▶</i></button>`:'';
    const html=UI.h`${quick}${tut}${todo(v,R)}${vs(R)}${gset}`;
    if(el.__h!==String(html)){ el.__h=String(html); el.innerHTML=html; }
    const fh=$('freeh'); if(fh&&fh.textContent!=='판 설정') fh.textContent='판 설정'; };

  let raf=0;
  const soon=()=>{ if(raf) return; raf=(window.requestAnimationFrame||setTimeout)(()=>{ raf=0; try{ draw(); }catch(e){ setTimeout(()=>{ throw e; },0); } }); };
  UI.home=()=>{ try{ draw(); }catch(e){ setTimeout(()=>{ throw e; },0); } };
  for(const ev of ['pf','tower','room','sel','ready']) UI.on(ev,soon);
  /* 옛 칸을 다시 그리면(drawSel이 사건 'seldraw'를 낸다: 캐릭터 · 무작위 · 상대 편 사람 · 보스) 카드와 싸우기 바도. 감싼 겹이 다 끝난 다음 틀에 그린다 */
  UI.on('seldraw',soon);

  /* 누름: 나 · 상대 칸 → 옛 칸, 함께 등반 → 함께 탭의 「함께 등반」 */
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#twcard [data-a]'):null; if(!t||t.disabled) return; const A=t.dataset.a;
    if(A==='pick-me'||A==='pick-foe'){ if(t.getAttribute('aria-disabled')==='true'){ if(typeof toast==='function') toast(A==='pick-foe'&&t.querySelector('.ae-tag')&&/사람/.test(t.querySelector('.ae-tag').textContent)?'상대 팀 캐릭터는 그 사람이 직접 고른다':'상대는 방장이 정한다',1800); return; }
      if(UI.sheet&&!(A==='pick-foe'&&$('slot-foe')&&$('slot-foe').classList.contains('humanfoe'))){ UI.sheet.pick(A==='pick-me'?'me':'foe'); return; }
      const b=$(A==='pick-me'?'slot-me':'slot-foe'); if(b) b.click(); return; }
    if(A==='quick'){ if(UI.vm.roomRole()!=='solo'||typeof quickPress!=='function'||!quickPress()){ if(typeof toast==='function') toast('지금은 바로 대전을 시작할 수 없다',1800); } return; }
    if(A==='cotower'){ const b=$('n-qtower'); if(b) b.click(); } });

  UI.home();
})();
