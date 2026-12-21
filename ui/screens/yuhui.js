/* 유희 쪽(UI.yuhui): 카드 결투의 첫 화면과 결투가 끝났을 때의 끝 카드를 그린다.
   index.html이 ui/screens/together.js 뒤 · ui/bridge.js 앞에서 읽는다. 파일 전체를 즉시 실행 함수로 감싸고 UI.* 말고는 밖에 내지 않는다.
   결투 셈(game/yuhui.js) · 주고받는 말(t:'yh') · 방장 앞 처리 · yhFix · YH.view · 저장(aetherYuhui)은 game/v2.9.0.js에 그대로 있다.
   여기는 그리기만 한다. 누르는 단추의 표시(#yh-slots · #yh-lv · #yh-ai · #yh-edit · #yh-pre · #yh-dex · #yh-rule · #yh-vib · #yh-tut ·
   data-yask · data-ycall · #yh-re · #yh-out)와 처리는 game/v2.9.0.js의 누르기 처리 그대로다.
   ① 첫 화면: 방 안이면 「친구와 결투」가 맨 위. 그다음 내 덱 · 컴퓨터와 결투 · (방 밖이면 친구와 결투) · 기록 · 도감과 규칙
   ② 끝 카드: 승패 · 까닭 · 남은 체력 · 지난 턴 · 오늘의 첫 승 코인 · 한 판 더 / 나가기
   UI.yuhui.home()  첫 화면을 그린다(game/v2.9.0.js의 yhHome이 부른다) · UI.yuhui.end(S,v)  끝 카드 HTML(yhDraw가 부른다) */
(()=>{ 'use strict';
  if(!window.UI||UI.yuhui) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };

  const recTxt=(w,l,d)=>w+'승 '+l+'패'+(d?' '+d+'무':'');
  /* 친구와 결투: 방 안이면 방 사람(결투 신청) · 아직 방에 없는 친구(이 방으로 부르기), 방 밖이면 친구(결투 신청 = 방을 열고 부른다) */
  const friendsHTML=room=>{
    const L=room?safe(()=>NET.players.filter(p=>NET.host?!p.host:p.pid!==NET.pid),[]):[];
    const FL=safe(()=>FRD.list.filter(f=>!room||!NET.players.some(p=>p.fc===f.c)).slice(0,8),[]);
    const row=(name,sub,btn)=>h`<li class="ae-yfr"><span class="ae-pav" aria-hidden="true">${ic('person')}</span><span class="t"><b>${name}</b>${sub?h`<small>${sub}</small>`:''}</span>${btn}</li>`;
    let body='';
    if(room) body+=L.length?h`<ul class="ae-yfl">${L.map(p=>row(p.name||'손님',p.host?'방장':'같은 방',h`<button type="button" class="ae-chip ae-chip--gold" data-yask="${String(p.pid||'')}">결투 신청</button>`))}</ul>`
      :h`<p class="note">방에 아직 다른 사람이 없다. 「함께」 탭에서 초대 링크를 보내거나 아래에서 친구를 부른다.</p>`;
    if(FL.length) body+=h`${room?h`<p class="sub ae-ysub">친구 부르기</p>`:''}<ul class="ae-yfl">${FL.map(f=>row(f.n,room?'방에 없다':'',h`<button type="button" class="ae-chip" data-ycall="${String(f.c||'')}">${room?'이 방으로 부르기':'결투 신청'}</button>`))}</ul>`;
    if(!room&&!FL.length) body=h`<p class="note">「함께」 탭에서 방을 만들고 친구가 들어오면 여기에 그 사람이 뜨고 바로 결투를 신청할 수 있다. 친구로 등록해 두면 방이 없어도 여기서 한 번에 부를 수 있다.</p>`;
    return h`<section class="${'ae-card ae-ysec'+(room?' ae-yroom':'')}"><div class="ae-yhd"><b>${ic('people')}친구와 결투</b>${room?h`<small>${'방 '+safe(()=>NET.code,'')}</small>`:''}</div>${raw(String(body))}</section>`; };

  const home=()=>{ const el=$('yuhui'); if(!el) return; if(typeof YHD==='undefined'||typeof YH==='undefined') return;
    const d=YHD.decks[YHD.cur],r=YHD.rec,room=safe(()=>inRoom(),false),avg=(d.c.reduce((a,id)=>a+YH.C[id].lv,0)/8).toFixed(1);
    const chips=safe(()=>yhDeckChips(d),'');   /* 옛 칩 그리기(이름은 그 안에서 esc한다) */
    const deck=h`<section class="ae-card ae-ysec ae-ydeck"><div class="ae-yhd"><b>${ic('cards')}내 덱</b><small>${'평균 레벨 '+avg}</small></div>
      <div class="yh-tabs" id="yh-slots">${YHD.decks.map((x,i)=>h`<button type="button" data-i="${String(i)}" aria-pressed="${i===YHD.cur?'true':'false'}">${x.n}</button>`)}</div>
      ${raw(chips)}<div class="row"><button type="button" id="yh-edit">덱 편집</button><button type="button" id="yh-pre">추천 덱</button></div></section>`;
    const ai=h`<section class="ae-card ae-ysec"><div class="ae-yhd"><b>${ic('swords')}컴퓨터와 결투</b><small>${recTxt(r.aw,r.al,r.ad)}</small></div>
      <div class="row ae-ylv" id="yh-lv">${['쉬움','보통','어려움'].map((t,i)=>h`<button type="button" data-v="${String(i)}" aria-pressed="${i===YHD.lv?'true':'false'}">${t}</button>`)}</div>
      <button class="go" id="yh-ai" type="button">결투 시작</button></section>`;
    const rec=h`<section class="ae-card ae-ysec ae-yrec"><div class="ae-yhd"><b>${ic('trophy')}기록</b></div>
      <div class="ae-chips"><span class="ae-chip">${'컴퓨터 '+recTxt(r.aw,r.al,r.ad)}</span><span class="ae-chip">${'친구 '+recTxt(r.fw,r.fl,r.fd)}</span></div>
      <p class="note">하루 첫 승리 때 코인 300을 받는다(컴퓨터전은 난이도 보통 이상).</p></section>`;
    const tools=h`<div class="ae-ytools"><button type="button" id="yh-dex">카드 도감</button><button type="button" id="yh-rule">규칙</button><button type="button" id="yh-vib" aria-pressed="${YHD.vib?'true':'false'}">${'진동 '+(YHD.vib?'켜짐':'꺼짐')}</button><button type="button" id="yh-tut">튜토리얼 다시 보기</button></div>`;
    const html=UI.h`<p class="sub ae-ylead">카드 여덟 장과 무기 둘로 겨루는 결투</p>
      ${room?friendsHTML(true):''}${deck}${ai}${room?'':friendsHTML(false)}${rec}${tools}`;
    el.innerHTML=html; };

  /* 끝 카드: yhDraw가 판이 끝나고 차례 보여 주기가 다 끝났을 때 부른다 */
  const told=new WeakMap();   /* 결투마다 끝을 한 번만 알린다(UI 사건 'yh:over' · ui/modestat.js가 듣는다) */
  const end=(S,v)=>{ if(told.get(S)!==v.over){ told.set(S,v.over); try{ UI.emit('yh:over'); }catch(e){} }
    const r=v.over.r,ai=S.mode==='ai',res=r==='win'?'승리':r==='lose'?'패배':'무승부';
    const wait=!ai&&v.re?(S.gone?'상대가 나갔다':v.re[1]?'상대가 「한 판 더」를 눌렀다':v.re[0]?'상대를 기다리는 중…':''):'';
    const off=!ai&&(S.gone||v.re&&v.re[0]);
    return String(h`<div class="${'yh-info ae-yend '+r}"><span class="ae-yres">${ic(r==='win'?'trophy':r==='lose'?'skull':'swap')}<b>${res}</b></span>
      <p>${String(v.over.why||'')}</p>
      <div class="ae-chips"><span class="ae-chip">${'나 '+Math.max(0,v.me.hp)+' · 상대 '+Math.max(0,v.op.hp)}</span><span class="ae-chip">${v.turn+'턴'}</span>${S.gain?h`<span class="ae-chip ae-chip--gold">${'오늘의 첫 승리 · 코인 +'+S.gain}</span>`:''}</div>
      ${wait?h`<p class="ae-ywait">${wait}</p>`:''}</div>
      <div class="yh-act"><button class="go" type="button" id="yh-re"${off?raw(' disabled'):''}>한 판 더</button><button class="ghost" type="button" id="yh-out">나가기</button></div>`); };

  UI.yuhui={home,end};
  UI.on('room',()=>{ if(safe(()=>page==='yuhui',false)) home(); });
  UI.on('friends',()=>{ if(safe(()=>page==='yuhui',false)) home(); });
  try{ home(); }catch(e){ setTimeout(()=>{ throw e; },0); }   /* game/v2.9.0.js가 읽는 동안 옛 꼴로 한 번 그렸으니 새 꼴로 다시 그린다 */
})();
