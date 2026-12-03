/* 내 정보(UI.me): 위 띠의 Lv 고리로 여는 「기록」 쪽(#rec)을 한 번에 그린다. 옛 drawRec가 이것을 부른다(옛 덧칠 일곱 겹은 걷었다).
   차례: 프로필(레벨 고리 · 이름 · 칭호 고르기 · 전적) → 레벨 보상 길 → 최근 전적(#hist28) → 업적(고리 · 거의 다 된 셋 · #ach-open) →
         도감 칸 셋(캐릭터 · 주시 존재 #jw-dexb · 이야기 별) → 계정 관리(저장 #sv-out · #sv-in · #sv-file · #sv-load · 보상 코드 #code-in · #code-go) → 맨 아래 위험 구역(#rec-reset).
   단추의 처리는 옛 자리(game/meta.js · v1.8.5.js · v1.0-1.2.js · v3.0.0.js · core.js)가 그대로 받는다. 이름 바꾸기 단추는 두지 않는다(지금처럼 보상으로만).
   칭호: 이룬 업적 하나를 골라 이름 밑에 단다. 화면 칸 aetherUI.title에 업적 id를 적고, 읽을 때 PF.ach로 이룬 것인지 다시 본다.
   셈 · 저장 꼴은 건드리지 않는다. 파일 전체를 즉시 실행 함수로 감싼다. */
(()=>{ 'use strict';
  if(!window.UI||UI.me) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const num=x=>Number.isFinite(+x)?+x:0;
  const fmt=n=>num(n).toLocaleString();
  const coinI=()=>h`<i class="ae-coin" aria-hidden="true"></i>`;
  let pickOpen=false;

  /* 칭호: 이룬 업적 id만 받는다 */
  const titleOf=()=>{ const id=safe(()=>UI.store.get('ui').title,''); if(!id) return null; const a=safe(()=>ACH.find(x=>x[0]===id),null); return a&&safe(()=>!!PF.ach[id],false)?a:null; };
  const ring=(lv,p,lab)=>h`<span class="ae-ring big ae-me-lv" style="${'--p:'+Math.max(0,Math.min(100,Math.round(p)))}" role="img" aria-label="${lab}"><b><small>Lv</small>${String(lv)}</b></span>`;   /* 고리 = 다음 레벨까지 찬 몫 */

  const profile=()=>{ const L=safe(()=>lvInfo(),{lv:1,cur:0,need:1}),w=safe(()=>num(PF.w),0),l=safe(()=>num(PF.l),0),tot=w+l,t=titleOf();
    const got=safe(()=>ACH.filter(a=>PF.ach[a[0]]),[]);
    const pick=pickOpen?h`<div class="ae-titles" role="group" aria-label="칭호 고르기">
        <button type="button" data-me="title" data-id="" aria-pressed="${String(!t)}">칭호 없음</button>
        ${got.length?got.map(a=>h`<button type="button" data-me="title" data-id="${a[0]}" aria-pressed="${String(!!t&&t[0]===a[0])}">${a[1]}</button>`):h`<p class="note">업적을 이루면 그 이름을 칭호로 달 수 있다.</p>`}</div>`:'';
    return h`<section class="ae-card ae-me-pf">
      ${ring(L.lv,100*num(L.cur)/Math.max(1,num(L.need)),'레벨 '+L.lv)}
      <div class="pi"><div class="pn"><b>${safe(()=>nickOf(),'나')}</b><button type="button" class="ae-chip ae-me-tchip" data-me="tpick" aria-expanded="${String(pickOpen)}">${t?'칭호 · '+t[1]:'칭호 고르기'}${ic('chev')}</button></div>
        <p><b>${w+'승'}</b> ${l+'패'}${tot?' · 승률 '+Math.round(100*w/tot)+'%':''}${' · 연승 '+safe(()=>num(PF.streak),0)}</p>
        <small>${'경험치 '+fmt(L.cur)+' / '+fmt(L.need)}</small></div>
      ${pick}</section>`; };

  /* 레벨 보상 길: 지금 레벨과 다음 넷. 보상 수치는 지급과 같은 함수(lvPay)에서 읽는다 */
  const road=()=>{ const L=safe(()=>lvInfo(),{lv:1,cur:0,need:1}),lp=n=>safe(()=>lvPay(n),[0,0]);
    const nodes=[L.lv,L.lv+1,L.lv+2,L.lv+3,L.lv+4].map((n,i)=>{ const p=lp(n),big=i>0&&p[1]>0;
      return h`<li class="${(i?'':'now ')+(big?'big':'')}"><i aria-hidden="true">${big?ic('spark'):''}</i><b>${'Lv '+n}</b><small>${i?(big?fmt(p[0])+' + 별무리 '+p[1]:'코인 '+fmt(p[0])):'지금'}</small></li>`; });
    return h`<div class="ae-me-sec"><div class="ae-sech"><h2>레벨 보상 길</h2><span>${'Lv '+(L.lv+1)+'까지 경험치 '+fmt(num(L.need)-num(L.cur))}</span></div>
      <section class="ae-card ae-me-road"><ol>${nodes}</ol><p class="note">이기면 경험치 100 · 지면 40. 업적 하나마다 80.</p></section></div>`; };

  /* 최근 전적(옛 #hist28과 같은 값 · 같은 id) */
  const hist=()=>{ const L=safe(()=>QOL.hist.slice(),[]),wn=L.filter(x=>x&&x.w).length;
    const row=x=>h`<div class="${'h28 '+(x.w?'w':'l')}"><i>${x.w?'승':'패'}</i><b>${safe(()=>qolName(x.me),'')||'?'} <span class="hv">vs</span> ${String(x.foe||'?')}</b><small>${String(x.how||'')}<br>${safe(()=>qolDur(x.d),'')+' · '+safe(()=>qolAgo(x.t),'')}</small></div>`;
    const tw=safe(()=>PF.tw,{best:0,runs:0,key:''}),dy=safe(()=>({w:num(PF.dwin),s:num(PF.dstreak)}),{w:0,s:0});
    return h`<div id="hist28"><div class="ae-sech"><h2>최근 전적</h2><span>${L.length?wn+'승 '+(L.length-wn)+'패 · 지난 '+L.length+'판':''}</span></div>
      <section class="ae-card ae-me-hist">
        <div class="ae-me-st"><span><small>등반 최고</small><b>${num(tw.best)+'층'}</b></span><span><small>오른 번</small><b>${String(num(tw.runs))}</b></span><span><small>도전 승</small><b>${String(dy.w)}</b></span><span><small>도전 연속</small><b>${dy.s+'일'}</b></span></div>
        ${L.length?h`${L.slice(0,5).map(row)}${L.length>5?h`<details class="ae-me-more"><summary>${'지난 판 '+(L.length-5)+'개 더'}</summary>${L.slice(5).map(row)}</details>`:''}`:h`<p class="note">아직 전적이 없다. 한 판을 끝까지 하면 여기에 남는다(연습은 빼고).</p>`}
      </section></div>`; };

  const ach=()=>{ const all=safe(()=>ACH.length,0),got=safe(()=>ACH.filter(a=>PF.ach[a[0]]).length,0),near=UI.achprog?UI.achprog.near(3):[];
    return h`<div class="ae-me-sec"><div class="ae-sech"><h2>업적</h2><span>${got+' / '+all}</span></div>
      <button type="button" class="ae-card ae-me-ach" id="ach-open"><span class="ae-ring big" style="${'--p:'+(all?Math.round(100*got/all):0)}" role="img" aria-label="${'업적 '+got+' / '+all}"><b>${String(got)}<small>${'/ '+all}</small></b></span>
        <span class="nl">${near.length?near.map(x=>h`<span class="al"><span class="at"><b>${x.name}</b><em>${fmt(x.cur)+'/'+fmt(x.n)}</em><span class="rw">${coinI()}${fmt(x.pay[0])}</span></span><span class="ae-bar ae-bar--thin ae-bar--gold"><i style="${'--w:'+x.pct+'%'}"></i></span></span>`):h`<span class="sub">눌러서 모두 본다 · 이루면 코인과 별무리의 흔적을 받는다</span>`}</span></button></div>`; };

  const dex=()=>{ const d=safe(()=>UI.vm.dexVM(),{own:0,all:1}),jw=safe(()=>({n:Object.keys(JWR.seen).length,all:JW.B.length}),null),
      st=safe(()=>({n:STORY.reduce((a,x)=>a+x.ch.reduce((b,_,j)=>b+stStar(x,j),0),0),all:STORY.reduce((a,x)=>a+x.ch.length*2,0)}),{n:0,all:1});
    const cell=(icon,name,n,all,attr)=>h`<button type="button" class="ae-card ae-me-dx" ${raw(attr)}><span class="dh">${ic(icon)}${name}</span><b>${String(n)}<small>${' / '+all}</small></b><span class="ae-bar ae-bar--thin"><i style="${'--w:'+(all?Math.round(100*n/all):0)+'%'}"></i></span></button>`;
    return h`<div class="ae-me-dex">${cell('person','캐릭터',d.own,d.all,'data-me="chars"')}${jw?cell('eye','주시 존재',jw.n,jw.all,'id="jw-dexb" data-jw="dexopen"'):''}${cell('book','이야기 별',st.n,st.all,'data-me="story"')}</div>`; };

  const account=()=>{ const t=safe(()=>+localStorage.getItem('aetherExportAt')||0,0),d=t?Math.floor((Date.now()-t)/864e5):null,old=d===null||d>=14;
    return h`<div class="ae-me-sec"><div class="ae-sech"><h2>계정 관리</h2><span>저장 · 파일 · 보상 코드</span></div>
      <section class="ae-card ae-me-acc">
        <p class="note">기록 · 코인 · 캐릭터 · 조합은 이 기기의 브라우저에만 있다. 기기를 바꾸거나 브라우저 자료를 지우기 전에 내보내 둔다.</p>
        <div class="row"><button type="button" id="sv-out">저장 내보내기</button><button type="button" id="sv-in">저장 가져오기</button></div>
        <div class="row"><button type="button" id="sv-file">파일로 저장</button><button type="button" id="sv-load">파일 불러오기</button></div>
        <p class="${'note ae-me-age'+(old?' old':'')}">${d===null?'아직 한 번도 내보내지 않았다.':d===0?'오늘 내보냈다.':'마지막으로 내보낸 지 '+d+'일 지났다.'}</p>
        <h3>보상 코드</h3>
        <div class="row"><input type="text" id="code-in" maxlength="40" placeholder="코드를 적는다" autocomplete="off"><button type="button" id="code-go">받기</button></div>
        <p class="note" id="code-note">보상은 코드마다 한 번씩 받는다. 띄어쓰기는 상관없다.</p>
      </section></div>`; };

  const danger=()=>h`<section class="ae-me-danger"><h3>위험 구역</h3><p class="note">기록 · 코인 · 캐릭터를 모두 처음으로 되돌린다. 한 번 지우면 다시 살릴 수 없다.</p><button class="ghost" id="rec-reset" type="button">기록 모두 지우기</button></section>`;

  const M={};
  M.draw=el=>{ el=el||$('rec'); if(!el) return;
    const ci=$('code-in'),keep=ci&&el.contains(ci)?ci.value:'',focus=ci&&document.activeElement===ci;   /* 적던 코드는 다시 그려도 남긴다 */
    el.innerHTML=UI.h`<div class="ae-me">${profile()}<div class="ae-me-c">${road()}${ach()}${account()}</div><div class="ae-me-c">${hist()}${dex()}</div>${danger()}</div>`;   /* 넓은 화면은 두 단이 따로 쌓인다 */
    if(keep){ const n=$('code-in'); if(n){ n.value=keep; if(focus) n.focus(); } } };

  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#rec [data-me]'):null; if(!t) return; const A=t.dataset.me;
    if(A==='tpick'){ pickOpen=!pickOpen; M.draw(); return; }
    if(A==='title'){ const id=t.dataset.id||''; if(id&&!safe(()=>PF.ach[id],false)) return; safe(()=>UI.store.put('ui',u=>{ u.title=id; }),0); pickOpen=false; M.draw(); safe(()=>UI.shell.draw(),0); return; }
    if(A==='chars'){ if(typeof goPage==='function') goPage('chars'); return; }
    if(A==='story'){ if(typeof storyScreen==='function') storyScreen(); } });
  const again=()=>{ if(safe(()=>page==='rec',false)) M.draw(); };
  UI.on('pf',again); UI.on('qol',again);

  UI.me=M;
  again();
})();
