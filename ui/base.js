/* 화면 바탕(UI): 새 화면 코드(ui/)가 함께 쓰는 작은 도구 모음. 전역은 UI 하나만 만든다(window.UI).
   index.html이 boot.js 다음 스크립트로 읽는다(body 끝 스크립트 줄 맨 앞). 다른 파일에 기대지 않으므로, 뒤에 읽히는 어느 파일이든(엔진 · 함께 하기 · game/의 판 덩어리)
   읽는 동안에도 UI를 부를 수 있다. 파일 전체를 즉시 실행 함수로 감싸 맨 위 선언을 두지 않는다(전역 이름과 부딪히면 파일이 통째로 안 읽힌다).

   UI.esc(글)            옛 esc(engine.js)와 같은 바꿈: & < > " '
   UI.h`…${값}…`         끼운 값은 esc한다. UI.raw(…)로 감싼 값과 다른 UI.h 결과는 그대로, 배열은 하나씩 같은 규칙으로 이어 붙인다.
                         null · undefined · false는 빈 글이다. 돌려주는 것은 「안전한 글」 묶음이라 innerHTML에 바로 넣거나 다른 UI.h 안에 끼운다.
                         목록은 .join 없이 배열째 끼운다(+ · join으로 이으면 보통 글이 되어, 다른 UI.h 안에서는 다시 바뀐다)
   UI.raw(글)            이미 안전한 HTML이라고 표시한다. 우리가 만든 글에만 쓴다(남이 보낸 것 · 사람이 적은 것 · 저장에서 읽은 것은 안 된다)
   UI.on(이름, 처리기)    작은 사건 줄. 처리기를 빼는 함수를 돌려준다. UI.off(이름, 처리기)로도 뺀다
   UI.emit(이름, 값)      처리기를 건 차례대로 부른다. 처리기 하나가 오류를 내도 나머지는 돌고, 그 오류는 따로(잡히지 않은 오류로) 알린다. 부른 수를 돌려준다
   UI.rand()             0 이상 1 미만. 셈 난수(Math.random)와 따로 돈다(대전표 지문 · 판 열기 난수의 차례를 건드리지 않는다).
                         처음 부를 때 한 번만 crypto.getRandomValues로 씨앗을 얻는다(읽는 동안에는 부르지 않는다). UI.rand.seed(수)로 씨앗을 정할 수 있다
   UI.store              화면이 쓰는 저장 칸 둘을 꼴 검사해 읽고 쓴다. 깨졌거나 꼴이 다르면 기본값이다
                         'ui'  = aetherUI    저장 내보내기에 실린다(game/meta.js SAVEKEYS). 기록 지우기(resetAll)가 지운다
                         'dev' = aetherUiDev 이 기기에만 둔다(SAVEKEYS에 없다)
                         UI.store.get(칸) → 새 객체 · UI.store.set(칸, 객체) → 썼으면 true · UI.store.put(칸, 고칠 함수) → 읽고 고쳐 쓴다 · UI.store.clear(칸)
                         꼴(SHAPE)에 없는 칸은 버린다. 새 칸을 쓰려면 아래 SHAPE에 먼저 더한다
   UI.reg · UI.back · UI.closeAll   창 등록부(창마다 띠 · 닫는 법, 연 차례로 층 매기기, 뒤로 · Esc는 맨 위 창 하나만, 판 시작 때 모두 닫기) · UI.hooks 뒤로 · Esc 맨 바깥 자리
   UI.dirty · UI.draw               다시 그리기(빈 틀 · 약속한 꼴만. 다음 작업에서 채운다) */
(()=>{ 'use strict';
  if(window.UI) return;
  const U={};

  /* ── 글 넣기 ── */
  const ESC={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
  const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>ESC[c]);
  const Safe=class{ constructor(s){ this.s=s; } toString(){ return this.s; } };
  const put=v=>{ if(v==null||v===false) return ''; if(v instanceof Safe) return v.s; if(Array.isArray(v)) return v.map(put).join(''); return esc(v); };
  U.esc=esc;
  U.raw=s=>s instanceof Safe?s:new Safe(s==null?'':String(s));
  U.h=(strs,...vals)=>{ if(!strs||!Array.isArray(strs.raw)) return new Safe(put(strs));   /* 태그 없이 부르면 받은 값을 esc만 한다 */
    let o=strs[0]==null?strs.raw[0]:strs[0];
    for(let i=0;i<vals.length;i++) o+=put(vals[i])+(strs[i+1]==null?strs.raw[i+1]:strs[i+1]);
    return new Safe(o); };

  /* ── 사건 줄 ── */
  const EV=new Map();
  const off=(n,f)=>{ const L=EV.get(n); if(!L) return; const i=L.indexOf(f); if(i>=0) L.splice(i,1); };
  U.on=(n,f)=>{ if(typeof f!=='function') return ()=>{}; let L=EV.get(n); if(!L){ L=[]; EV.set(n,L); } L.push(f); return ()=>off(n,f); };
  U.off=off;
  U.emit=(n,v)=>{ const L=EV.get(n); if(!L||!L.length) return 0; let k=0;
    for(const f of L.slice()){ try{ f(v,n); k++; }catch(e){ setTimeout(()=>{ throw e; },0); } }
    return k; };

  /* ── 화면 난수 ── xorshift32. 상태가 0이면 아직 씨앗이 없다 */
  let rs=0;
  const seed=n=>{ rs=(Number(n)>>>0)||0x9E3779B9; };
  const rand=()=>{ if(!rs){ let x=0; try{ const a=new Uint32Array(1); crypto.getRandomValues(a); x=a[0]; }catch(e){}
      if(!x){ try{ x=(Date.now()^Math.floor(performance.now()*1000))>>>0; }catch(e){} } seed(x); }
    rs^=rs<<13; rs>>>=0; rs^=rs>>>17; rs^=rs<<5; rs>>>=0; return rs/4294967296; };
  rand.seed=seed;
  U.rand=rand;

  /* ── 저장 칸 ── 꼴: 'num' · 'str' · 'obj'(배열 아닌 객체) · ['arr', 최대 수](끝의 것만 남긴다: 새 것을 뒤에 붙인다) · {…}(안쪽 꼴) */
  const SHAPE={
    ui:{ v:'num', seen:{ ch:'obj', ach:'obj', tip:'obj', news:'str' }, log:['arr',30], pre:['arr',3], dh:'obj', fr:'obj', title:'str' },
    dev:{ pv:'str', moved:'obj', lobby:'num', jy:'num', jyrec:'str' }
  };
  const isObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
  /* 저장에서 읽은 객체는 겉 칸만 새 객체로 옮긴다(__proto__ 같은 이름은 버린다: 나중에 Object.assign으로 섞어도 바탕이 바뀌지 않게) */
  const plain=v=>{ const o={}; for(const k of Object.keys(v)) if(k!=='__proto__'&&k!=='constructor'&&k!=='prototype') o[k]=v[k]; return o; };
  const blank=sh=>{ if(sh==='num') return 0; if(sh==='str') return ''; if(sh==='obj') return {}; if(Array.isArray(sh)) return [];
    const o={}; for(const k of Object.keys(sh)) o[k]=blank(sh[k]); return o; };
  const fit=(sh,v)=>{
    if(sh==='num') return typeof v==='number'&&isFinite(v)?v:0;
    if(sh==='str') return typeof v==='string'?v:'';
    if(sh==='obj') return isObj(v)?plain(v):{};
    if(Array.isArray(sh)) return Array.isArray(v)?v.slice(-sh[1]):[];
    const o={}; const src=isObj(v)?v:{}; for(const k of Object.keys(sh)) o[k]=fit(sh[k],src[k]); return o; };
  const key=w=>{ if(w==='ui'||w==='dev') return w; throw new TypeError('UI.store: 칸 이름은 \'ui\' · \'dev\'다'); };
  const read=w=>{ try{ return w==='dev'?localStorage.getItem('aetherUiDev'):localStorage.getItem('aetherUI'); }catch(e){ return null; } };
  const write=(w,s)=>{ try{ if(w==='dev') localStorage.setItem('aetherUiDev',s); else localStorage.setItem('aetherUI',s); return true; }catch(e){ return false; } };
  const get=w=>{ w=key(w); const s=read(w); let v=null; if(s) try{ v=JSON.parse(s); }catch(e){ v=null; }
    const o=fit(SHAPE[w],v); if(w==='ui'&&!o.v) o.v=1; return o; };
  /* 기록을 지운 뒤(PFLOCK)에는 저장 내보내기에 실리는 칸을 다시 쓰지 않는다(그 창은 곧 다시 열린다) */
  const locked=w=>w==='ui'&&typeof PFLOCK!=='undefined'&&!!PFLOCK;
  const set=(w,o)=>{ w=key(w); if(locked(w)) return false; const v=fit(SHAPE[w],o); if(w==='ui'&&!v.v) v.v=1;
    let s=''; try{ s=JSON.stringify(v); }catch(e){ return false; } return write(w,s); };
  U.store={
    get, set,
    put:(w,f)=>{ const o=get(w); try{ if(typeof f==='function') f(o); }catch(e){ setTimeout(()=>{ throw e; },0); return false; } return set(w,o); },
    clear:w=>{ w=key(w); if(locked(w)) return false; try{ if(w==='dev') localStorage.removeItem('aetherUiDev'); else localStorage.removeItem('aetherUI'); return true; }catch(e){ return false; } },
    blank:w=>blank(SHAPE[key(w)])
  };

  /* ── 창 등록부 ──
     창마다 띠(층 표의 이름)와 닫는 법을 올려 두고, 지금 열린 창과 그 차례를 한 곳에서 안다. 어느 창을 어느 띠에 두고 어떻게 닫는지는 ui/bridge.js의 창 표에 있다.
     띠와 기준값은 ui/legacy.css 끝 「층 표」와 같다. 같은 띠 안에서는 나중에 연 창이 위다: 관찰자가 연 창 노드에 --zo = 띠 기준 + 띠 안 차례를 쓴다.
     UI.reg(id, 항목)   창 하나를 올린다. 같은 id면 새로 쓴다. 올린 항목을 돌려준다. 항목:
                        band  띠 이름(아래 BAND) · name  사람이 읽는 이름
                        close(까닭)  그 창을 닫는다(닫기 단추를 누르는 것이 기본). 없으면 숨기거나 지운다(drop)
                        drop  열 때 만들고 닫을 때 지우는 창이면 true
                        back  false면 뒤로 · Esc로 닫지 않는다(아무것도 하지 않고 거기서 끝낸다) · 함수면 닫는 대신 그 함수를 부른다
                        keep  true거나 참을 돌려주는 함수면 closeAll이 남긴다 · all(까닭)  closeAll이 쓰는 닫는 법(없으면 close)
                        base  바탕 메뉴(#sel): 차례만 매기고, 뒤로 · closeAll은 건드리지 않는다
     UI.reg.watch()     관찰자를 켠다(ui/bridge.js가 창을 다 올린 뒤 한 번). body의 자식 목록과 등록한 창 노드의 hidden만 본다(싸움 중에도 켜 둔다)
     UI.reg.open()      지금 열린 등록 창 id 목록(밑에서 위로 · 바탕 메뉴 빼고) · UI.reg.top()  맨 위 창 id(없으면 빈 글)
     UI.reg.z(id)       그 창의 지금 층(열려 있지 않으면 null) · UI.reg.inside(요소)  요소를 품은 열린 등록 창 id(바탕 메뉴 빼고, 없으면 빈 글)
     UI.back(까닭)       맨 위 창 하나만 닫고 true(닫지 않는 창이면 아무것도 하지 않고 true). 열린 창이 없으면 false(옛 backStep 사슬로 넘긴다)
     UI.closeAll(까닭)   열린 등록 창을 위에서부터 모두 닫고(keep 빼고) 닫은 수를 돌려준다. 판이 시작될 때 · 손님 판이 시작될 때 부른다 */
  const BAND={float:20,'float-hi':25,dim:28,menu:30,pause:35,screen:40,sheet:50,dialog:60,banner:65,toast:70,boot:80};
  /* 띠 안 차례의 끝: 다음 띠 기준을 넘지 않게(창 띠 40 · 50은 0~9) */
  const CAP={}; { const L=Object.keys(BAND).sort((a,b)=>BAND[a]-BAND[b]); L.forEach((b,i)=>{ CAP[b]=Math.min(9,i+1<L.length?BAND[L[i+1]]-BAND[b]-1:9); }); }
  const REG=new Map(), OPEN=[];   /* OPEN: 지금 열린 등록 창(연 차례) */
  let mo=null;
  const watched=new WeakSet();
  const node=id=>document.getElementById(id);
  const isOpen=el=>!!el&&el.isConnected&&!el.hidden;
  const later=x=>{ setTimeout(()=>{ throw x; },0); };
  const look=el=>{ if(mo&&el&&!watched.has(el)){ watched.add(el); mo.observe(el,{attributes:true,attributeFilter:['hidden']}); } };
  /* 창이 열리고 닫힌 것을 사건 'reg' {open:[id…], shut:[id…]}로 알린다. 관찰자가 넘겨준 때와 같게 작은 일(마이크로태스크)로 미뤄 내고, 한 번에 모은다 */
  let told=null;
  const tell=(o,c)=>{ if(!o.length&&!c.length) return; if(!told){ told={open:[],shut:[]}; Promise.resolve().then(()=>{ const t=told; told=null; U.emit('reg',t); }); }
    for(const id of o){ const i=told.shut.indexOf(id); if(i>=0) told.shut.splice(i,1); if(!told.open.includes(id)) told.open.push(id); }
    for(const id of c){ const i=told.open.indexOf(id); if(i>=0) told.open.splice(i,1); if(!told.shut.includes(id)) told.shut.push(id); } };
  const before=(a,b)=>{ const x=node(a),y=node(b); return x&&y&&(x.compareDocumentPosition(y)&4)?-1:1; };
  /* 열린 창과 차례를 다시 셈하고 --zo를 쓴다. recs는 관찰자가 모은 기록이고 그 차례가 곧 연 차례다.
     style만 쓰므로(관찰자는 hidden만 본다) --zo를 써도 관찰자가 다시 돌지 않는다 */
  const sync=recs=>{
    const cand=[];
    for(const r of recs||[]){
      if(r.type==='childList'){ for(const n of r.addedNodes) if(n.nodeType===1&&n.id&&REG.has(n.id)) cand.push(n.id); }
      else if(r.target&&r.target.id&&REG.has(r.target.id)) cand.push(r.target.id);
    }
    const now=new Set();
    for(const id of REG.keys()){ const el=node(id); if(!el) continue; look(el); if(isOpen(el)) now.add(id); }
    const was=OPEN.slice();
    for(let i=OPEN.length-1;i>=0;i--) if(!now.has(OPEN[i])){ const el=node(OPEN[i]); if(el) el.style.removeProperty('--zo'); OPEN.splice(i,1); }
    for(const id of cand) if(now.has(id)&&!OPEN.includes(id)) OPEN.push(id);
    const rest=[...now].filter(id=>!OPEN.includes(id)).sort(before);   /* 기록 없이 열린 것(처음 훑을 때)은 문서 차례로 */
    for(const id of rest) OPEN.push(id);
    tell(OPEN.filter(id=>!was.includes(id)),was.filter(id=>!OPEN.includes(id)));
    const k={};
    for(const id of OPEN){ const e=REG.get(id),el=node(id); const i=k[e.band]=(k[e.band]||0)+1; e.z=BAND[e.band]+Math.min(CAP[e.band],i-1);
      const v=String(e.z); if(el&&!e.base&&el.style.getPropertyValue('--zo')!==v) el.style.setProperty('--zo',v); }   /* 바탕 메뉴는 층 표 기준값 그대로(쓰지 않는다) */
  };
  /* 관찰자가 아직 넘겨주지 않은 기록까지 지금 셈한다(같은 일 안에서 열고 곧바로 뒤로 · closeAll을 불러도 맞게) */
  const fresh=()=>{ sync(mo?mo.takeRecords():null); };
  const order=()=>OPEN.filter(id=>!REG.get(id).base).sort((a,b)=>REG.get(a).z-REG.get(b).z);
  const drop=e=>{ const el=node(e.id); if(!el) return; if(e.drop) el.remove(); else el.hidden=true; };
  const shut=(e,why,all)=>{ const f=(all&&e.all)||e.close; if(typeof f==='function') f(why); else drop(e); };
  U.reg=(id,o)=>{ if(typeof id!=='string'||!id) return null; o=o||{};
    if(!Object.prototype.hasOwnProperty.call(BAND,o.band)) throw new TypeError('UI.reg: 모르는 띠 이름이다 — '+o.band);
    const e=Object.assign({},o,{id,z:BAND[o.band]}); REG.set(id,e); if(mo) fresh(); return e; };
  U.reg.list=()=>[...REG.keys()];
  U.reg.bands=()=>Object.assign({},BAND);
  U.reg.watch=()=>{ if(mo) return true; if(typeof MutationObserver==='undefined'||!document.body) return false;
    mo=new MutationObserver(sync); mo.observe(document.body,{childList:true}); sync(); return true; };
  U.reg.open=()=>{ fresh(); return order(); };
  U.reg.top=()=>{ const L=U.reg.open(); return L.length?L[L.length-1]:''; };
  U.reg.z=id=>{ fresh(); const e=REG.get(id); return e&&OPEN.includes(id)?e.z:null; };
  U.reg.inside=el=>{ if(!el||el.nodeType!==1) return ''; for(const id of U.reg.open().reverse()){ const w=node(id); if(w&&w.contains(el)) return id; } return ''; };
  U.back=why=>{ fresh(); const L=order(); if(!L.length) return false; const e=REG.get(L[L.length-1]);
    if(e.back===false) return true;
    try{ if(typeof e.back==='function') e.back(why); else shut(e,why,false); }catch(x){ later(x); }
    return true; };
  U.closeAll=why=>{ fresh(); let n=0;
    for(const id of order().reverse()){ const e=REG.get(id); let k=false;
      try{ k=e.keep===true||(typeof e.keep==='function'&&!!e.keep(why)); }catch(x){ later(x); }
      if(k) continue;
      try{ shut(e,why,true); }catch(x){ later(x); }
      if(isOpen(node(id))) drop(e);   /* 닫는 법이 듣지 않았어도 판은 시작되므로 숨기거나 지운다 */
      n++; }
    fresh(); return n; };

  /* ── 뒤로 · Esc 맨 바깥 자리 ──
     이 파일은 엔진 · 게임 파일보다 먼저 읽히므로 여기서 건 처리기가 옛 처리기(engine.js의 휴대폰 뒤로 가기 · net.js의 싸움 채팅 칸 · game/v1.3-1.5.js의 Esc)보다 먼저 듣는다.
     무엇을 할지는 ui/bridge.js가 UI.hooks.esc(Esc keydown) · UI.hooks.pop(popstate)에 넣는다. 비어 있으면 아무것도 하지 않아 옛 처리기가 그대로 돈다 */
  U.hooks={esc:null,pop:null};
  addEventListener('keydown',ev=>{ const f=U.hooks.esc; if(typeof f==='function'&&ev.key==='Escape') f(ev); },true);
  addEventListener('popstate',ev=>{ const f=U.hooks.pop; if(typeof f==='function') f(ev); });

  /* ── 다시 그리기(빈 틀) ──
     UI.dirty(이름)  자료가 바뀌었다고 알린다(pf · tower · qol · sel · page · room · chat · friends · fight)
     UI.draw()       보이는 화면만 다음 틀에 다시 그린다
     지금은 바뀐 이름을 모으기만 하고, draw는 모은 것을 비우기만 한다 */
  const DIRTY=new Set();
  U.dirty=n=>{ if(n!=null&&n!=='') DIRTY.add(String(n)); };
  U.dirty.list=()=>[...DIRTY];
  U.draw=()=>{ DIRTY.clear(); };

  try{ Object.defineProperty(window,'UI',{value:U,enumerable:true}); }catch(e){ window.UI=U; }
})();
