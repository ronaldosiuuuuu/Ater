/* 설정(UI.opts): 위 띠의 톱니로 여는 설정 쪽(section[data-page="opts"])과 멈춤 창의 「빠른 설정」을 그린다.
   옛 drawOpts(game/core.js)가 이것을 부른다. 그리는 곳은 지금처럼 .optbox 노드 안이고, 줄은 [data-o] · 단추는 [data-v]라서
   누르면 engine.js의 처리(OPT → drawOpts → apply → save)가 그대로 돈다. 켬/끔 둘뿐인 설정은 스위치 하나(누르면 반대 값)로 보인다.
   묶음 아홉(SETG): 화면 · 조작 · 전투 표시 · 소리와 진동 · 함께 하기 · 개인정보 · 도움말 · 정보 · 실험실.
     설정이 아닌 단추(음악 끄기 #bgmb · 조작법 #helpb · 조작키 #keysb · 첫 판 안내 #tutb · 공통 규칙 #calls · 앱 설치 #instb · 처음 값으로 #opt-reset28 ·
     도구 칸 #tools(조합 · 카드로 만들기 · 대전표) · 기본 수치 칸 #s-*)는 노드째 그 묶음 칸으로 옮긴다(id · 처리 그대로).
   묶음마다 「처음 값으로」: 그 묶음의 설정만 처음 값(OPT28)으로 돌리고, 5초 동안 「되돌리기」로 바로 앞 값으로 돌아간다.
   찾기: #of294에 적은 말이 설정 이름 · 설명 · 묶음 이름에 들어간 줄만 남긴다(UI.opts.find, 옛 of294Apply가 부른다).
   멈춤 창(#pause .optbox)에는 빠른 다섯(QUICK)만 그린다. 파일 전체를 즉시 실행 함수로 감싼다. */
(()=>{ 'use strict';
  if(!window.UI||UI.opts) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };

  /* [이름, 아이콘, 설정 열쇠, 옮겨 올 칸 이름] */
  const SETG=[
    ['화면','eye',['view','ori','full','uiz','q','px','cap','fps','rm']],
    ['조작','target',['ui','lefty','fst','guide']],
    ['전투 표시','swords',['tele','log','nums','edge','imp','shake','stop','rdy','cb']],
    ['소리와 진동','bell',['vol','bgt','bgf','els','vib'],'sound'],
    ['함께 하기','people',['frOn','pres','ping']],
    ['개인정보','lock',['stat']],
    ['도움말','info',[],'help'],
    ['정보','list',[],'info'],
    ['실험실','rune',[],'lab']
  ];
  const QUICK=['vol','shake','nums','tele','ui'];
  const open=new Set(['화면']);
  const S=k=>safe(()=>SETTINGS.find(s=>s.k===k),null);
  const isSw=s=>s.opts.length===2&&s.opts.every(o=>o[1]==='켬'||o[1]==='끔');
  const groupOf=()=>{ const used=new Set(SETG.flatMap(g=>g[2])),rest=safe(()=>SETTINGS.filter(s=>!used.has(s.k)).map(s=>s.k),[]);
    return SETG.map(g=>g[0]==='실험실'?[g[0],g[1],g[2].concat(rest),g[3]]:g); };   /* 묶음 표에 없는 새 설정은 실험실에 둔다(묶음 없는 설정 0) */

  const row=s=>{ const cur=String(safe(()=>OPT[s.k],''));
    if(isSw(s)){ const on=s.opts.find(o=>o[1]==='켬'),off=s.opts.find(o=>o[1]==='끔'),isOn=cur===String(on[0]);
      return h`<div class="ae-orow sw" data-k="${s.k}"><span class="sl"><b>${s.name}</b>${s.note?h`<small>${s.note}</small>`:''}</span><div class="row" data-o="${s.k}"><button type="button" class="ae-sw" role="switch" aria-checked="${String(isOn)}" aria-label="${s.name}" data-v="${String(isOn?off[0]:on[0])}"><i aria-hidden="true"></i></button></div></div>`; }
    return h`<div class="ae-orow" data-k="${s.k}"><span class="sl"><b>${s.name}</b>${s.note?h`<small>${s.note}</small>`:''}</span><div class="row ae-oseg" data-o="${s.k}">${s.opts.map(o=>h`<button type="button" data-v="${String(o[0])}" aria-pressed="${String(cur===String(o[0]))}">${o[1]}</button>`)}</div></div>`; };

  /* 설정이 아닌 단추 · 칸(노드째 옮긴다) */
  const X={sound:[],help:[],info:[],lab:[]};
  let ready=false;
  const grab=()=>{ if(ready) return; const sec=document.querySelector('section[data-page="opts"]'); if(!sec) return; ready=true;
    const take=(slot,el)=>{ if(el&&!X[slot].includes(el)) X[slot].push(el); };
    take('sound',$('bgmb'));
    for(const id of ['helpb','keysb','tutb']) take('help',$(id));
    const calls=$('calls'); take('help',calls&&calls.closest('details'));
    take('info',$('instb')); take('info',$('opt-reset28'));
    take('lab',$('tools'));
    const set=document.querySelector('section[data-page="opts"] .set'); const sd=set&&set.closest('details');
    if(sd){ const sm=sd.querySelector('summary'); if(sm) sm.textContent='기본 수치 (이동 · 공격)'; const h2=sd.querySelector('h2'); if(h2) h2.hidden=true; take('lab',sd); }
    for(const b of X.help.concat(X.info,X.sound)) if(b&&b.tagName==='BUTTON') b.classList.add('ae-oxb');
    /* 맨 위: 찾기 칸과 묶음 그릇 */
    const box=sec.querySelector('.optbox'); let top=$('ae-opts');
    if(!top){ top=document.createElement('div'); top.id='ae-opts'; top.className='ae-opts'; top.innerHTML=UI.h`<div class="ae-sech"><h2>모든 설정</h2><span>${'버전 '+safe(()=>VER,'')}</span></div>`; sec.insertBefore(top,sec.firstChild); }
    const q=$('of294'),qn=$('of294n'); if(q){ q.classList.add('ae-ofind'); q.placeholder='설정 검색 (예: 진동 · 글자 · 소리)'; top.appendChild(q); } if(qn) top.appendChild(qn);
    if(box) top.appendChild(box);
    /* 옮기고 남은 옛 머리(만들기 · 도구 · 버전 · 설정 제목)와 빈 접이는 숨긴다(노드는 남긴다) */
    const keep=new Set(Object.values(X).flat()); for(const c of [...sec.children]) if(c!==top&&!keep.has(c)) c.hidden=true;
    const pz=document.querySelector('#pause .optbox'),pd=pz&&pz.closest('details'); if(pd){ pd.open=true; const sm=pd.querySelector('summary'); if(sm) sm.textContent='빠른 설정'; pd.classList.add('ae-pquick'); } };

  const groupHtml=g=>{ const L=g[2].map(S).filter(Boolean),n=L.length;
    const names=L.slice(0,3).map(s=>s.name).join(' · ')+(n>3?' …':'');
    const sub=g[3]==='help'?'조작법 · 조작키 · 첫 판 안내 · 공통 규칙':g[3]==='info'?'버전 · 앱으로 설치 · 모두 기본값으로':g[3]==='lab'?'조합 캐릭터 · 카드로 만들기 · 대전표 · 기본 수치':names;
    const canReset=n&&safe(()=>L.some(s=>Object.prototype.hasOwnProperty.call(OPT28,s.k)),false);
    return h`<details class="ae-og" data-g="${g[0]}"${open.has(g[0])?raw(' open'):''}><summary><span class="ae-av">${ic(g[1])}</span><span class="gt"><b>${g[0]}</b><small>${sub}</small></span>${ic('down')}</summary>
      <div class="ae-ogb">${L.map(row)}${g[3]?h`<div class="ae-oslot" data-slot="${g[3]}">${g[3]==='info'?h`<p class="note">${'에테르 '+safe(()=>VER,'')+' · ⓒ ronaldosiuuuuu'}</p>`:''}</div>`:''}
      ${canReset?h`<div class="ae-ogf"><button type="button" class="ghost" data-og-reset="${g[0]}">이 분류 기본값으로</button></div>`:''}</div></details>`; };

  const O={};
  O.draw=()=>{ grab();
    document.querySelectorAll('.optbox').forEach(box=>{
      if(box.closest('#pause')){ box.innerHTML=UI.h`${QUICK.map(S).filter(Boolean).map(row)}<p class="note">나머지 설정은 메뉴의 설정(톱니바퀴 아이콘)에 있다.</p>`; return; }
      box.innerHTML=UI.h`${groupOf().map(groupHtml)}`;
      for(const k in X){ const slot=box.querySelector('[data-slot="'+k+'"]'); if(slot) for(const el of X[k]) if(el) slot.appendChild(el); } });
    O.find(); };

  /* 찾기 */
  O.find=()=>{ const q=String(safe(()=>$('of294').value,'')).trim().toLowerCase(),box=document.querySelector('#ae-opts .optbox'); if(!box) return; let hit=0;
    box.querySelectorAll('.ae-og').forEach(d=>{ const gname=d.dataset.g.toLowerCase(); let n=0;
      const items=[...d.querySelectorAll('.ae-orow'),...d.querySelectorAll('.ae-oslot > *')];
      if(!q){ d.hidden=false; for(const it of items) it.hidden=false; d.open=open.has(d.dataset.g); return; }
      const all=gname.includes(q);
      for(const it of items){ const ok=all||it.textContent.toLowerCase().includes(q); it.hidden=!ok; if(ok) n++; }
      d.hidden=!n; if(n) d.open=true; hit+=n; });
    const no=$('of294n'); if(no) no.hidden=!q||hit>0; };

  document.addEventListener('toggle',e=>{ const d=e.target; if(!d||!d.classList||!d.classList.contains('ae-og')) return; if(String(safe(()=>$('of294').value,'')).trim()) return; if(d.open) open.add(d.dataset.g); else open.delete(d.dataset.g); },true);

  /* 묶음마다 처음 값으로 · 5초 되돌리기(값을 바꾸는 길은 「설정을 처음 값으로」와 같다: OPT → apply → drawOpts → save) */
  let undo=null;
  const setAll=(vals)=>{ let n=0; for(const k in vals){ const s=S(k); if(!s||!s.opts.some(o=>String(o[0])===String(vals[k]))) continue; if(String(OPT[k])!==String(vals[k])){ OPT[k]=s.opts.find(o=>String(o[0])===String(vals[k]))[0]; n++; try{ if(s.apply) s.apply(); }catch(x){} } }
    try{ drawOpts(); save(); }catch(x){} return n; };
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('[data-og-reset],[data-og-undo]'):null; if(!t) return;
    if(t.dataset.ogUndo!==undefined){ if(undo){ clearTimeout(undo.t); const v=undo.v; undo=null; setAll(v); if(typeof toast==='function') toast('되돌렸다',1400); } return; }
    const g=SETG.find(x=>x[0]===t.dataset.ogReset); if(!g) return;
    const prev={},want={}; for(const k of g[2]){ if(!safe(()=>Object.prototype.hasOwnProperty.call(OPT28,k),false)) continue; prev[k]=OPT[k]; want[k]=OPT28[k]; }
    const n=setAll(want); if(!n){ if(typeof toast==='function') toast('이미 기본값이다',1400); return; }
    if(undo) clearTimeout(undo.t); undo={v:prev,t:setTimeout(()=>{ undo=null; const b=document.querySelector('[data-og-undo]'); if(b) b.remove(); },5000)};
    const f=document.querySelector('.ae-og[data-g="'+g[0]+'"] .ae-ogf'); if(f) f.insertAdjacentHTML('beforeend',UI.h`<button type="button" class="ae-chip" data-og-undo>${'되돌리기 · 5초'}</button>`);
    if(typeof toast==='function') toast(g[0]+' 설정 '+n+'개를 기본값으로 바꿨다',1800); });

  UI.opts=O;
  O.draw();
})();
