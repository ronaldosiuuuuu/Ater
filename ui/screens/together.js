/* 함께 탭(UI.together): 친구와 함께 하는 곳 하나. 방 밖 · 방 안 · 맨 위 상태 줄 · 채팅 · 초대 카드 · 방 시트.
   index.html이 ui/screens/tower.js 뒤 · ui/bridge.js 앞에서 읽는다. 파일 전체를 즉시 실행 함수로 감싸고 UI.* 말고는 밖에 내지 않는다.
   셈 · 저장 꼴 · 함께 하기 메시지는 건드리지 않는다. 옛 노드(#n-host · #n-join-code · #n-join · #n-share · #n-list · #n-qraid · #n-qtower ·
   #n-leave · #n-stat · #n-web · #n-name · #n-team · #n-code)는 지우지 않고 새 자리로 옮기기만 한다(옛 처리기 · 점검 도구가 그대로 찾는다).
   편은 보내는 값(team 0 · 1)을 그대로 두고 화면 글만 내 기준(우리 편 · 상대 편)으로 적는다. 무작위로 고른 사람의 캐릭터 이름은 어디에도 띄우지 않는다.
   ① 방 밖: 「친구와 하기」(#n-host) · 코드로 들어가기 · 놓친 초대 · 친구(접속한 사람 먼저 · 한 번 누르면 초대) · 최근 함께한 사람 · 내 이름과 친구 코드
   ② 방 안: 방 코드와 초대 · 사람(두 편) · 방장이 정한 판(바뀌면 「바뀜」) · 방장 빠른 동작 · 채팅 세 줄 · 방 나가기(두 번 누른다)
   ③ 맨 위 상태 줄: 지금 연결이 어떤지 한 줄. #n-stat 글 · #n-web 안내 · 「연결이 안 될 때」 접이가 그 밑에 늘 함께 있다
   ④ 방 시트(#ae-roomv): 위 띠의 방 알약을 누르면 어느 탭에서나 사람 · 채팅 · 준비가 한 시트에
   ⑤ 초대 카드(#invv · 위 띠): 누가 · 무슨 판 · 남은 시간. 받지 않은 초대는 「놓친 초대」(aetherUI.fr.miss)에 남는다
   ⑥ 초대 링크로 처음 온 사람: 「방 ABCD에 들어가기」 카드 한 장(#ae-joinv). 자동 시험 · ?bc에서는 띄우지 않는다
   UI.together.draw()  다음 틀에 다시 그린다 · UI.together.sheet(열기)  방 시트를 열거나(false면) 닫는다
   UI.together.invite({who,room,yh})  초대 카드를 띄운다 · UI.together.missed({who,room,yh})  놓친 초대로 남긴다 */
(()=>{ 'use strict';
  if(!window.UI||!UI.vm||UI.together) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const T={};
  const sec=$('net'); if(!sec) return;

  const inRm=()=>safe(()=>!!((NET.host||NET.client)&&NET.code),false);
  const role=()=>UI.vm.roomRole();
  const mine=()=>safe(()=>myP(),null);
  const cname=k=>safe(()=>pName(k),'');
  const isRnd=p=>safe(()=>rndP(p),false);
  /* 사람 칸에 보이는 캐릭터: 무작위로 고른 사람은 「무작위」(이름을 가린다) */
  const pDisp=p=>{ if(!p) return ''; if(isRnd(p)) return '무작위'; const k=safe(()=>p.re&&CH[p.key+'_r']?p.key+'_r':p.key,''); return cname(k)||'고르는 중'; };
  const tagOn=()=>safe(()=>NET.host?(mode===7&&!practice):NET.hm===7,false);
  const hs=()=>safe(()=>NET.host?roomHS():(NET.hs||{}),{});
  const roomOk=c=>typeof c==='string'&&/^[A-Z0-9]{4,6}$/.test(c);

  /* ━━━━ 맨 위 상태 줄 ━━━━ */
  const statVM=()=>{ const on=inRm(),web=safe(()=>/^https?:$/.test(location.protocol),true),s=safe(()=>$('n-stat').textContent,'');
    let lv='idle',t='';
    if(on){ lv='ok'; t=safe(()=>'방 '+NET.code+' · '+NET.players.length+'명'+(NET.host?' · 내가 방장':'')+(NET.client&&NET.rtt?' · '+NET.rtt+'ms':'')+(NET.kind?' · '+NET.kind:''),'방 안'); }
    else if(/중…/.test(s)){ lv='busy'; t='연결하는 중'; }
    else if(!web){ lv='bad'; t='파일로 연 상태 · 다른 기기와는 함께 할 수 없다'; }
    else t='방에 없음 · 방을 열거나 방 코드로 들어간다';
    if(/불안정|끊|못|않았|없다|닫혔/.test(s)) lv=on?'warn':'bad';
    return {lv,t}; };
  const statHTML=()=>{ const v=statVM(),L={ok:'연결됨',busy:'연결 중',warn:'불안정',bad:'연결 안 됨',idle:'대기'};
    return h`<i class="${'ae-ndot '+v.lv}" aria-hidden="true"></i><b>${L[v.lv]}</b><span>${v.t}</span>`; };

  /* ━━━━ 사람 ━━━━ 내 편이 먼저. 방장은 손님마다 편 바꾸기 · 내보내기(두 번), 손님은 내 줄에서 준비를 켜고 끈다 */
  const pplHTML=sh=>{ if(!inRm()) return h``;
    const me=mine(),my=me?me.team:0,H=hs(),guest=role()==='guest',host=role()==='host',tg=tagOn();
    const chip=p=>{ const isMe=p===me,tl=safe(()=>(p.host&&NET.host?[sel.al[0],sel.al[1]]:(p.tag||[])).filter(x=>x&&CH[x]),[]);
      const sub=pDisp(p)+(tg?' + '+(tl.length?tl.map(cname).join(' + '):'무작위 둘'):'');
      const st=p.host?h`<em class="ae-pst host">방장</em>`:isMe&&guest&&!sh?h`<button type="button" class="${'ae-pst ae-rdy'+(p.ready?' on':'')}" data-a="ready" aria-pressed="${p.ready?'true':'false'}">${p.ready?'✔ 준비':'준비하기'}</button>`:h`<em class="${'ae-pst'+(p.ready?' ok':'')}">${p.ready?'✔ 준비':'준비 중'}</em>`;
      const ctl=host&&!p.host?h`<span class="ae-pctl"><button type="button" class="ae-chip" data-a="team" data-pid="${String(p.pid||'')}">${ic('swap')}<span>${p.team===my?'상대 팀으로':'우리 팀으로'}</span></button><button type="button" class="ae-chip ae-kick" data-a="kick" data-pid="${String(p.pid||'')}">강퇴</button></span>`:'';
      return h`<li class="${'ae-pc'+(isMe?' me':'')+(p.host||p.ready?' ok':'')}"><span class="ae-pav" aria-hidden="true">${ic(p.host?'crown':'person')}</span><span class="t"><b>${(p.name||'손님')+(isMe?' · 나':'')}</b><small>${sub}</small></span>${st}${ctl}</li>`; };
    const grp=t=>{ const L=safe(()=>NET.players.filter(p=>p.team===t),[]),cpu=H.m===6?(t===my?'':'보스'+(H.mon?' · '+H.mon:'')):'빈자리는 컴퓨터가 채운다';
      return h`<div class="${'ae-pg'+(t!==my?' foe':'')}"><em>${t===my?'우리 팀':'상대 팀'}</em>${L.length?h`<ul>${L.map(chip)}</ul>`:h`<p class="ae-pcpu">${cpu||'아직 없다'}</p>`}</div>`; };
    return h`${grp(my)}${grp(1-my)}`; };

  /* ━━━━ 방장이 정한 판 ━━━━ 글이 바뀌면 잠깐 「바뀜」을 단다(손님에게 특히) */
  let sumPrev='',sumAt=0,sumT=0;
  const sumHTML=()=>{ if(!inRm()) return h``; const s=String(hs().sum||''); if(s!==sumPrev){ if(sumPrev) sumAt=Date.now(); sumPrev=s; }
    const nw=sumAt&&Date.now()-sumAt<6000; if(nw&&sumT!==sumAt){ sumT=sumAt; setTimeout(()=>T.draw(),6100); }   /* 딱지를 떼는 다시 그리기는 바뀔 때마다 한 번만 건다 */
    return h`<span class="ae-nsl">${role()==='host'?'내가 정한 판':'방장이 정한 판'}</span><b>${s||'고르는 중'}</b>${nw?h`<span class="ae-tag ae-tag--new">변경됨</span>`:''}`; };

  /* ━━━━ 채팅 ━━━━ 기록(NET.chatLog)의 끝 몇 줄. 반응은 글(빠른 문구)로 보낸다. 내 말은 알리지 않는다(옛 겹이 이미 그렇다) */
  const logHTML=n=>{ const L=safe(()=>NET.chatLog.slice(-n),[]),me=mine();
    if(!L.length) return h`<p class="ae-cnone">채팅이 여기에 표시된다</p>`;
    return h`${L.map(m=>h`<p class="${'ae-cl'+(m.sys?' sys':'')+(me&&!m.sys&&m.team===me.team&&String(m.name||'')===String(me.name||'')?' me':'')+(me&&m.team!==me.team&&!m.sys?' foe':'')}"><b>${String(m.name||'')}</b><span>${String(m.text||'')}</span></p>`)}`; };
  const quickHTML=()=>h`${safe(()=>RQ,[]).map((t,i)=>h`<button type="button" class="ae-chip" data-a="rq" data-rq="${String(i)}">${t}</button>`)}`;
  const send=inp=>{ if(!inp) return; const t=inp.value; inp.value=''; if(typeof chatSend==='function') chatSend(t); };

  /* ━━━━ 놓친 초대 ━━━━ aetherUI.fr.miss = [{who, room, yh, at}] 끝의 다섯. 30분이 지나면 보이지 않는다 */
  const MISSMAX=5, MISSAGE=30*60000;
  const missList=()=>{ const o=UI.store.get('ui').fr,L=Array.isArray(o.miss)?o.miss:[],now=Date.now();
    return L.filter(x=>x&&typeof x==='object'&&roomOk(x.room)&&typeof x.at==='number'&&now-x.at<MISSAGE).map(x=>({who:safe(()=>cleanName(x.who),'')||'친구',room:x.room,yh:x.yh===1?1:0,at:x.at})); };
  T.missed=d=>{ if(!d||!roomOk(d.room)) return; UI.store.put('ui',o=>{ const L=(Array.isArray(o.fr.miss)?o.fr.miss:[]).filter(x=>x&&x.room!==d.room); L.push({who:String(d.who||'').slice(0,13),room:d.room,yh:d.yh?1:0,at:Date.now()}); o.fr.miss=L.slice(-MISSMAX); }); T.draw(); if(UI.shell) UI.shell.draw(); };
  const missDel=room=>{ UI.store.put('ui',o=>{ o.fr.miss=(Array.isArray(o.fr.miss)?o.fr.miss:[]).filter(x=>x&&x.room!==room); }); T.draw(); if(UI.shell) UI.shell.draw(); };
  T.missN=()=>safe(()=>missList().length,0);
  const ago=ms=>{ const m=Math.floor(ms/60000); return m<1?'방금':m+'분 전'; };
  const missHTML=()=>{ const L=missList().slice().reverse(); if(!L.length||inRm()) return h``;
    return h`<div class="ae-sech"><h2>놓친 초대</h2><span>${L.length+'개 · 30분 동안 남는다'}</span></div><ul class="ae-frl">${L.map(x=>h`<li class="ae-fr"><span class="ae-pav" aria-hidden="true">${ic(x.yh?'cards':'useradd')}</span><span class="t"><b>${x.who}</b><small>${(x.yh?'유희 결투 · ':'함께 하기 초대 · ')+'방 '+x.room+' · '+ago(Date.now()-x.at)}</small></span><button type="button" class="ae-chip ae-chip--go" data-a="miss-go" data-room="${x.room}" data-yh="${String(x.yh)}">들어가기</button><button type="button" class="ae-chip" data-a="miss-x" data-room="${x.room}" aria-label="${x.who+' 초대 지우기'}">${ic('x')}</button></li>`)}</ul>`; };

  /* ━━━━ 친구 ━━━━ 저장(FRD)과 접속 상태(presText)를 읽어 그린다. 옛 칸(#frbox)은 숨긴 채 둔다 */
  const pres=c=>safe(()=>presOn()?presText(c):['',''],['','']);
  const frHTML=()=>{ const list=safe(()=>FRD.list.slice(),[]),rec=safe(()=>FRD.recent.filter(x=>!frIs(x.c)),[]),on=inRm();
    const rows=list.map(x=>({x,p:pres(x.c)})).sort((a,b)=>(a.p[0]==='on'?0:1)-(b.p[0]==='on'?0:1));
    const onN=rows.filter(r=>r.p[0]==='on').length;
    const row=r=>h`<li class="${'ae-fr'+(r.p[0]==='on'?' on':'')}"><span class="ae-pav" aria-hidden="true">${String(r.x.n||'?').slice(0,1)}</span><span class="t"><b>${r.x.n}</b><small>${(r.p[1]?r.p[1]+' · ':'')+safe(()=>frShow(r.x.c),'')}</small></span><button type="button" class="ae-chip ae-chip--go" data-a="fr-inv" data-c="${r.x.c}" aria-label="${r.x.n+(on?' 님을 지금 방에 부르기':' 님과 방을 열고 부르기')}">${ic('useradd')}<span>초대</span></button><button type="button" class="ae-chip" data-a="fr-del" data-c="${r.x.c}">지우기</button></li>`;
    return h`<div class="ae-sech"><h2>친구</h2><span>${list.length?(onN?'접속 '+onN+'명 · ':'')+list.length+'명':'아직 없다'}</span></div>
      ${list.length?h`<ul class="ae-frl">${rows.map(row)}</ul><p class="ae-hint">${on?'「초대」를 누르면 지금 방으로 부른다':'「초대」를 누르면 방을 열고 바로 부른다'} · 친구도 나를 친구로 추가해 두어야 초대가 뜬다</p>`:h`<p class="ae-hint">같은 방에 있었던 사람은 아래 「최근 함께한 사람」에 남는다. 친구 코드를 주고받아 추가해도 된다.</p>`}
      ${rec.length?h`<div class="ae-sech"><h2>최근 함께한 사람</h2><span>${rec.length+'명'}</span></div><ul class="ae-frl">${rec.map(x=>h`<li class="ae-fr"><span class="ae-pav" aria-hidden="true">${String(x.n||'?').slice(0,1)}</span><span class="t"><b>${x.n}</b><small>${safe(()=>frShow(x.c),'')}</small></span><button type="button" class="ae-chip" data-a="fr-add1" data-c="${x.c}">${ic('plus')}<span>친구 추가</span></button></li>`)}</ul>`:''}`; };

  /* ━━━━ 함께 탭 뼈대: 한 번만 만든다. 옛 노드는 옮기기만 ━━━━ */
  const mk=(tag,cls,id)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(id) e.id=id; return e; };
  let built=false;
  const build=()=>{ if(built) return; const off=$('n-off'),on=$('n-on'); if(!off||!on) return; built=true;
    sec.classList.add('ae-net');
    for(const p of sec.querySelectorAll(':scope>p.title,:scope>p.sub')) p.classList.add('ae-old');
    /* 상태 줄 */
    const st=mk('div','ae-nst','ae-nst'); st.setAttribute('role','status');
    const line=mk('div','ae-nstl'); line.dataset.part='stat'; st.appendChild(line);
    const st2=mk('div','ae-nst2');   /* 상태 글 · 파일로 연 상태 안내 · 「연결이 안 될 때」: 상태 줄 바로 밑 */
    for(const id of ['n-stat','n-web']){ const e=$(id); if(e) st2.appendChild(e); }
    const det=[...sec.querySelectorAll(':scope>details.opt')][0]; if(det) st2.appendChild(det);
    sec.insertBefore(st2,sec.firstChild); sec.insertBefore(st,st2);
    /* 방 밖 */
    const hostB=$('n-host'); if(hostB){ hostB.classList.add('ae-entry','ae-nhost'); hostB.innerHTML=UI.h`<span class="ae-av">${ic('people')}</span><span class="ae-et"><b>친구와 하기</b><small>방을 열고 친구를 부른다 · 친구 목록의 「초대」를 눌러도 된다</small></span>${ic('chev')}`; }
    for(const x of off.querySelectorAll(':scope>h2')) x.classList.add('ae-old');
    const jr=$('n-join')&&$('n-join').parentNode; if(jr){ const jc=mk('div','ae-card ae-njoin'); jc.innerHTML=UI.h`<b>코드로 들어가기</b><small>친구가 알려 준 방 코드 4~6자</small>`; off.appendChild(jc); jc.appendChild(jr); }
    const miss=mk('div','ae-nmiss'); miss.dataset.part='miss'; off.appendChild(miss);
    /* 방 안 */
    const role0=$('n-role'),code=$('n-code'),share=$('n-share');
    const head=mk('div','ae-card ae-rmh'); const ht=mk('div','ae-rmt'); if(role0) ht.appendChild(role0); if(code) ht.appendChild(code); head.appendChild(ht);
    if(share){ share.classList.add('go'); share.innerHTML=UI.h`${ic('useradd')}<span>초대 링크 보내기</span>`; const sr=share.parentNode; head.appendChild(share); if(sr&&sr!==on&&!sr.children.length) sr.remove(); }
    on.insertBefore(head,on.firstChild);
    const ppl=mk('div','ae-ppl'); ppl.dataset.part='ppl'; head.after(ppl);
    const sum=mk('div','ae-nsum'); sum.dataset.part='sum'; ppl.after(sum);
    const q=$('n-quick'); if(q){ sum.after(q); const row=q.querySelector('.row'); if(row&&!row.querySelector('[data-a="qa"]')) row.insertAdjacentHTML('afterbegin',UI.h`<button type="button" data-a="qa" data-qa="split">팀 고루 나누기</button><button type="button" data-a="qa" data-qa="same">모두 같은 팀</button>`); }
    const tm=$('n-team'); if(tm){ const h2=tm.previousElementSibling; if(h2&&h2.tagName==='H2') h2.textContent='방장과 같은 팀으로 할까'; const b=tm.querySelectorAll('button'); if(b[0]) b[0].textContent='방장과 한 팀'; if(b[1]) b[1].textContent='방장과 맞선다'; }
    const ch=mk('div','ae-card ae-nchat'); ch.innerHTML=UI.h`<div class="ae-sech"><h2>채팅</h2><button type="button" class="ae-chip" data-a="chat-all">${ic('chat')}<span>모두 보기</span></button></div><div class="ae-clog" data-part="log" aria-live="polite"></div><div class="ae-cq">${quickHTML()}</div><div class="row ae-cin"><input type="text" id="ae-nc-in" maxlength="80" placeholder="하고 싶은 말 · Enter로 보낸다" autocomplete="off" enterkeyhint="send" aria-label="채팅 쓰기"><button type="button" data-a="chat-go">보내기</button></div>`;
    (q||sum).after(ch);
    /* 옛 명단(#n-list)과 그 둘레(준비 줄 #n-rdyrow · 안내 #n-lhint)는 숨은 그릇에 넣어 둔다: 내보내기 · 편 바꾸기는 새 사람 칸이 이 노드를 눌러 맡긴다 */
    const lst=$('n-list'); if(lst){ const box=mk('div','ae-old ae-nlist'); lst.before(box); const h2=box.previousElementSibling; if(h2&&h2.tagName==='H2') box.appendChild(h2); for(const id of ['n-rdyrow']){ const e=$(id); if(e) box.appendChild(e); } box.appendChild(lst); const lh=$('n-lhint'); if(lh) box.appendChild(lh); }
    for(const x of on.querySelectorAll(':scope>h2')) if(x.nextElementSibling!==tm) x.classList.add('ae-old');
    const lv=$('n-leave'); if(lv){ lv.classList.add('ae-nleave'); lv.dataset.t0='방 나가기'; }
    /* 친구 · 나 */
    const fr=mk('div','ae-nfr'); fr.dataset.part='fr';
    const meC=mk('div','ae-card ae-nme'); meC.innerHTML=UI.h`<div class="ae-sech"><h2>나</h2><span>방에서 다른 사람에게 보이는 이름이다</span></div><div class="ae-nmname"></div><div class="ae-nmcode"><span>내 친구 코드 <b data-part="code"></b></span><button type="button" class="ae-chip" data-a="fr-copy">복사</button></div><div class="row"><input type="text" id="ae-fr-in" maxlength="11" placeholder="친구 코드 (XXXXX-XXXXX)" autocomplete="off" autocapitalize="characters" aria-label="친구 코드 입력"><button type="button" data-a="fr-add">친구 추가</button></div>`;
    const nm=$('n-name'); if(nm){ const r=nm.parentNode; meC.querySelector('.ae-nmname').appendChild(nm); if(r&&r.classList&&r.classList.contains('row')&&!r.children.length){ const h2=r.previousElementSibling; r.remove(); if(h2&&h2.tagName==='H2') h2.remove(); } }
    const fb=$('frbox'); if(fb) fb.classList.add('ae-old');
    /* 오른쪽 단(넓은 화면): 친구 · 나. 좁은 화면에서는 그냥 아래로 이어진다. 방 안 넓은 화면이면 채팅도 이 단 맨 위로 옮긴다 */
    const side=mk('div','ae-nside'); on.after(side); side.appendChild(fr); side.appendChild(meC);
    const mq=window.matchMedia?matchMedia('(min-width:1024px),(min-width:860px) and (min-height:501px)'):null;
    const place=()=>{ const wide=!!(mq&&mq.matches); if(wide&&ch.parentNode!==side) side.insertBefore(ch,side.firstChild); else if(!wide&&ch.parentNode===side) (q||sum).after(ch); };
    place(); if(mq){ if(mq.addEventListener) mq.addEventListener('change',place); else if(mq.addListener) mq.addListener(place); }
    /* 맨 끝 설명은 접이 하나로 */
    const notes=[...sec.querySelectorAll(':scope>p.note')].filter(p=>!p.id); const last=notes.pop();
    if(last){ const d=mk('details','opt ae-nhow'); d.innerHTML=UI.h`<summary>함께 하기 방법</summary>`; d.appendChild(last); sec.appendChild(d); }
  };

  /* ━━━━ 그리기 ━━━━ 부분(data-part)마다 글이 바뀐 때만 바꾼다. 입력 칸은 다시 만들지 않는다(쓰던 글이 지워지지 않게) */
  const put=(el,html)=>{ if(!el) return; const s=String(html); if(el.__h!==s){ el.__h=s; el.innerHTML=UI.h`${html}`; } };   /* html은 UI.h로 만든 것(그대로 지나간다) */
  const fill=root=>{ if(!root) return;
    for(const el of root.querySelectorAll('[data-part]')){ const k=el.dataset.part;
      if(k==='stat') put(el,statHTML()); else if(k==='ppl') put(el,pplHTML()); else if(k==='ppls') put(el,pplHTML(true)); else if(k==='sum') put(el,sumHTML());
      else if(k==='log') put(el,logHTML(3)); else if(k==='miss') put(el,missHTML()); else if(k==='fr') put(el,frHTML());
      else if(k==='code') el.textContent=safe(()=>frShow(FRD.id),''); else if(k==='acts') put(el,actsHTML()); else if(k==='shead') put(el,sheadHTML()); } };
  let raf=0;
  const drawNow=()=>{ raf=0; try{ build(); sec.classList.toggle('ae-inroom',inRm());
    const sh=$('n-share'); if(sh){ const many=safe(()=>NET.players.length,0)>1; sh.classList.toggle('go',!many); sh.classList.toggle('ghost',many); }   /* 금 채움은 하나: 손님이 오면 아래 「싸우기」가 금빛이다 */ fill(sec); const d=$('ae-roomv'); if(d){ if(role()==='solo') sheet(false); else fill(d); } }catch(e){ setTimeout(()=>{ throw e; },0); } };
  T.draw=()=>{ if(raf) return; raf=(window.requestAnimationFrame||setTimeout)(drawNow); };
  for(const ev of ['room','chat','friends','netstat','ready','pf']) UI.on(ev,T.draw);
  UI.on('page',p=>{ if(p==='net') drawNow(); });

  /* ━━━━ 방 시트(#ae-roomv) ━━━━ 위 띠 방 알약이 연다. 방을 나가면 저절로 닫힌다 */
  const sheadHTML=()=>{ const [r,m]=safe(()=>readyN(),[0,0]); return h`<b>${'방 '+safe(()=>NET.code,'')}</b><span>${safe(()=>NET.players.length,0)+'명'+(m?' · 준비 '+r+'/'+m:'')}</span>`; };
  const actsHTML=()=>{ const R=role(),guest=R==='guest',me=mine(),ready=!!(me&&me.ready),n=safe(()=>NET.players.length,0);
    return h`${guest?h`<button type="button" class="${ready?'ghost':'go'}" data-a="ready">${ready?'✔ 준비 완료 · 눌러서 취소':'준비하기'}</button>`:''}
      ${!guest&&n<2?h`<button type="button" class="go" data-a="invite">${ic('useradd')}<span>초대 링크 보내기</span></button>`:''}
      ${!guest&&n>1?h`<div class="ae-qa" role="group" aria-label="방장 빠른 설정">${[['split','팀 고루 나누기'],['same','모두 같은 팀'],['raid','함께 레이드'],['tower','함께 등반']].map(([k,t])=>h`<button type="button" class="ghost" data-a="qa" data-qa="${k}">${t}</button>`)}</div>`:''}
      <button type="button" class="ghost" data-a="pick-me">${ic('person')}<span>내 캐릭터 바꾸기</span></button>
      <button type="button" class="ghost" data-a="to-net">${ic('people')}<span>함께 탭으로</span></button>
      <button type="button" class="ghost ae-nleave" data-a="leave">방 나가기</button>`; };
  const sheet=open=>{ let d=$('ae-roomv'); if(open===false||role()==='solo'){ if(d) d.remove(); return; }
    if(!d){ if(!open) return; d=mk('div','overlay ae-sheetv','ae-roomv'); d.setAttribute('role','dialog'); d.setAttribute('aria-label','방');
      d.innerHTML=UI.h`<div class="wrap"><div class="ae-sh"><span class="ae-shh" data-part="shead"></span><button type="button" class="tb-ic" data-a="room-x" aria-label="닫기">${ic('x')}</button></div>
        <div class="ae-nst ae-nst--s"><div class="ae-nstl" data-part="stat"></div></div>
        <div class="ae-ppl" data-part="ppls"></div><div class="ae-nsum" data-part="sum"></div>
        <div class="ae-card ae-nchat"><div class="ae-sech"><h2>채팅</h2><button type="button" class="ae-chip" data-a="chat-all">${ic('chat')}<span>모두 보기</span></button></div><div class="ae-clog" data-part="log" aria-live="polite"></div><div class="ae-cq">${quickHTML()}</div><div class="row ae-cin"><input type="text" id="ae-rs-in" maxlength="80" placeholder="하고 싶은 말 · Enter로 보낸다" autocomplete="off" enterkeyhint="send" aria-label="채팅 쓰기"><button type="button" data-a="chat-go">보내기</button></div></div>
        <div class="ae-sa" data-part="acts"></div></div>`;
      document.body.appendChild(d); }
    try{ NET.unread=0; }catch(e){}
    fill(d); };
  T.sheet=o=>sheet(o!==false);

  /* ━━━━ 방 나가기: 두 번 누른다 ━━━━ 처음 누르면 글이 「한 번 더 누르면 나간다」로 바뀌고 2.6초 안에 다시 누르면 나간다.
     옛 처리기(#n-leave.onclick)보다 먼저(문서 잡기 단계에서) 받는다 */
  let leaveArm=0;
  const arm=b=>{ leaveArm=performance.now()+2600; for(const x of document.querySelectorAll('.ae-nleave')){ x.dataset.armed='1'; x.textContent='한 번 더 누르면 나간다'; }
    setTimeout(()=>{ if(performance.now()<leaveArm) return; for(const x of document.querySelectorAll('.ae-nleave')){ delete x.dataset.armed; x.textContent=x.dataset.t0||'방 나가기'; } },2700); };
  document.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('#n-leave'):null; if(!b) return;
    if(performance.now()<leaveArm){ leaveArm=0; b.textContent=b.dataset.t0||'방 나가기'; delete b.dataset.armed; return; }
    e.stopImmediatePropagation(); e.preventDefault(); arm(b); },true);

  /* ━━━━ 친구 초대: 방 밖이면 방부터 연다 ━━━━ */
  const inviteFr=c=>{ if(typeof friendInvite!=='function') return; if(inRm()){ friendInvite(c); return; }
    const hb=$('n-host'); if(!hb) return; hb.click(); let n=0; const tick=()=>{ if(safe(()=>NET.host&&NET.code,false)){ friendInvite(c); return; } if(++n>40){ if(typeof toast==='function') toast('방을 열지 못했다 · 다시 해 본다',2400); return; } setTimeout(tick,250); }; setTimeout(tick,250); };
  /* 초대받은 방으로 들어간다(옛 초대 창의 「들어가기」와 같다) */
  const join=(room,yh)=>{ if(!roomOk(room)) return; if(safe(()=>NET.host||NET.client,false)){ try{ netLeave(); }catch(x){} } if(yh&&typeof yhAuto==='function') yhAuto(room);
    if(typeof goPage==='function') goPage('net'); const i=$('n-join-code'); if(i) i.value=room; setTimeout(()=>{ const b=$('n-join'); if(b) b.click(); },150); };

  /* ━━━━ 누름 ━━━━ 함께 탭 · 방 시트 안의 data-a */
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#net [data-a],#ae-roomv [data-a]'):null; if(!t||t.disabled) return; const A=t.dataset.a,root=t.closest('#ae-roomv')||sec;
    if(A==='room-x'){ sheet(false); return; }
    if(A==='ready'){ if(typeof readyToggle==='function') readyToggle(); T.draw(); return; }
    if(A==='invite'){ const b=$('n-share'); if(b) b.click(); return; }
    if(A==='team'){ const pid=t.dataset.pid; const c=[...document.querySelectorAll('#roomb .rchip')].find(b=>b.dataset.pid===pid); if(c) c.click(); T.draw(); return; }
    if(A==='kick'){ const pid=t.dataset.pid; const k=[...document.querySelectorAll('#n-list .kick')].find(b=>b.dataset.kick===pid); if(k) k.click(); return; }
    if(A==='qa'){ const q=t.dataset.qa; if(q==='raid'||q==='tower'){ const b=$(q==='raid'?'n-qraid':'n-qtower'); sheet(false); if(b) b.click(); return; }
      const c=[...document.querySelectorAll('#roomc [data-qa]')].find(b=>b.dataset.qa===q); if(c) c.click(); T.draw(); return; }
    if(A==='pick-me'){ sheet(false); if(typeof goPage==='function'&&safe(()=>page,'')!=='play') goPage('play'); if(UI.sheet) UI.sheet.pick('me'); return; }
    if(A==='to-net'){ sheet(false); if(typeof goPage==='function') goPage('net'); return; }
    if(A==='leave'){ if(performance.now()<leaveArm){ sheet(false); const b=$('n-leave'); if(b) b.click(); return; } arm(t); return; }
    if(A==='chat-all'){ if(typeof chatSheet==='function') chatSheet(true); return; }
    if(A==='rq'){ const L=safe(()=>RQ,[]),s=L[+t.dataset.rq]; if(s&&typeof chatSend==='function') chatSend(s); return; }
    if(A==='chat-go'){ send(root.querySelector('.ae-cin input')); return; }
    if(A==='fr-inv'){ inviteFr(t.dataset.c); return; }
    if(A==='fr-del'){ if(t.dataset.armed){ if(typeof friendDel==='function') friendDel(t.dataset.c); return; } t.dataset.armed='1'; t.textContent='한 번 더'; setTimeout(()=>{ if(t.isConnected){ delete t.dataset.armed; t.textContent='지우기'; } },2400); return; }
    if(A==='fr-add1'){ if(typeof friendAdd==='function'&&friendAdd(t.dataset.c)&&typeof toast==='function') toast('친구로 추가했다',1600); return; }
    if(A==='fr-add'){ const i=$('ae-fr-in'); if(i&&typeof friendAdd==='function'&&friendAdd(i.value)){ i.value=''; if(typeof toast==='function') toast('친구로 추가했다',1600); } return; }
    if(A==='fr-copy'){ const v=safe(()=>frShow(FRD.id),''); if(!v) return; const say=m=>{ if(typeof toast==='function') toast(m,2200); };
      try{ navigator.clipboard.writeText(v).then(()=>say('친구 코드를 복사했다 · '+v),()=>say('친구 코드 '+v)); }catch(x){ say('친구 코드 '+v); } return; }
    if(A==='miss-go'){ const r=t.dataset.room; missDel(r); join(r,t.dataset.yh==='1'); return; }
    if(A==='miss-x'){ missDel(t.dataset.room); return; } });
  document.addEventListener('keydown',e=>{ const i=e.target; if(!i||e.key!=='Enter'||e.isComposing) return;
    if(i.id==='ae-nc-in'||i.id==='ae-rs-in'){ e.preventDefault(); send(i); }
    else if(i.id==='ae-fr-in'){ e.preventDefault(); const b=sec.querySelector('[data-a="fr-add"]'); if(b) b.click(); } });

  /* ━━━━ 초대 카드(#invv): 위 띠에 뜬다. 누가 · 무슨 판 · 남은 시간. 받지 않으면 놓친 초대로 ━━━━ */
  const INVSEC=30; let invT=0;
  const invClose=(keep,d)=>{ const v=$('invv'); if(v) v.remove(); if(invT){ clearTimeout(invT); invT=0; } if(keep&&d) T.missed(d); };
  T.invite=d=>{ if(!d||!roomOk(d.room)) return; invClose(false); const who=String(d.who||'친구').slice(0,13),yh=!!d.yh;
    const v=mk('div','ae-band','invv'); v.setAttribute('role','alertdialog'); v.setAttribute('aria-label',who+' 님의 초대');
    let left=INVSEC; const draw=()=>{ v.innerHTML=UI.h`<div class="wrap"><span class="ae-pav" aria-hidden="true">${ic(yh?'cards':'useradd')}</span><div class="t"><b>${who+' 님'}</b><small>${(yh?'유희 결투를 신청했다':'함께 하기에 초대했다')+' · 방 '+d.room}</small><i class="ae-bar ae-bar--thin ae-bar--gold"><i style="${'--w:'+Math.round(100*left/INVSEC)+'%'}"></i></i></div><div class="ae-bandb"><button class="go" id="inv-ok" type="button">${yh?'결투':'들어가기'}</button><button class="ghost" id="inv-no" type="button" aria-label="${'나중에 · '+left+'초'}">${'나중에 '+left}</button></div></div>`; };
    draw(); document.body.appendChild(v);
    v.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('button'):null; if(!b) return; if(b.id==='inv-ok'){ invClose(false); join(d.room,yh); } else if(b.id==='inv-no') invClose(true,{who,room:d.room,yh}); });
    const tick=()=>{ invT=0; if(!v.isConnected) return; left--; if(left<=0){ invClose(true,{who,room:d.room,yh}); return; } const ok=v.querySelector('#inv-no'); if(ok){ ok.textContent='나중에 '+left; ok.setAttribute('aria-label','나중에 · '+left+'초'); } const w=v.querySelector('.ae-bar>i'); if(w) w.style.setProperty('--w',Math.round(100*left/INVSEC)+'%'); invT=setTimeout(tick,1000); };   /* 카드가 떠 있는 동안만 1초마다(닫히면 멈춘다) */
    invT=setTimeout(tick,1000); };

  /* ━━━━ 초대 링크로 처음 온 사람: 「방 ABCD에 들어가기」 한 장 ━━━━ 링크에는 코드만 있어 방장 이름은 쓰지 않는다 */
  UI.on('room:invite',()=>{ const auto=safe(()=>BOOTQ.auto||BOOTQ.bc,true),code=safe(()=>BOOTQ.room,''); if(auto||!roomOk(code)||inRm()||$('ae-joinv')) return;
    const v=mk('div','ae-band','ae-joinv'); v.setAttribute('role','alertdialog'); v.setAttribute('aria-label','초대받은 방');
    v.innerHTML=UI.h`<div class="wrap"><span class="ae-pav" aria-hidden="true">${ic('people')}</span><div class="t"><b>${'방 '+code+'에 들어가기'}</b><small>초대 링크로 왔다 · 한 번 누르면 들어간다</small></div><div class="ae-bandb"><button class="go" type="button" data-j="ok">들어가기</button><button class="ghost" type="button" data-j="no">닫기</button></div></div>`;
    v.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('[data-j]'):null; if(!b) return; v.remove(); if(b.dataset.j==='ok'){ const j=$('n-join'); if(j) j.click(); } });
    document.body.appendChild(v); });
  UI.on('room',()=>{ const v=$('ae-joinv'); if(v&&inRm()) v.remove(); });

  UI.together=T;
  drawNow();
})();
