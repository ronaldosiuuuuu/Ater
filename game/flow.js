"use strict";
/* 셈 모음(4.0): 옛 누름 처리기 속에 있던 셈을 이름 있는 함수로 꺼냈다. 옛 처리기와 새 화면(ui/)이 같이 부른다.
   화면은 그리지 않는다(그리는 것은 부른 쪽이 한다). 난수(Math.random)를 쓰는 것은 부르는 횟수 · 차례가 앞 판과 같다.
   game/ 줄 맨 뒤(ui/ 앞)에서 읽는다. 앞 파일들은 누를 때에만 부르므로 hoisted.js에 둘 것이 없다.
   pullAt(n)   코인 뽑기 n번(1 · 10). 결과 목록 또는 null(코인이 모자라면 알림)
   sgDraw(g)   별무리 뽑기: 고른 등급에서 아직 없는 캐릭터 하나. {k,g,dup:false} 또는 null
   reOpen(k)   재림 열기(원래 캐릭터 k). 열었으면 true
   doneOpen(k) 완성(재림 없는 캐릭터 k). 했으면 true
   msClaim(k)  임무 하나 받기(k = 'd0' 오늘 · 'w0' 이번 주). 받았으면 {c,s}. 옛 [data-mc] 누름과 같은 셈(받은 수 C.claim +1 · 업적 확인)
   msClaimAll() 받을 임무 모두 받기(옛 「모두 받기」와 같은 셈). 받은 것이 있으면 {n,c,s}
   rewardNote(글,ms) 판이 끝난 뒤 늦게 오는 보상 알림(코인 · 업적 · 레벨 · 임무 완료). 결과 화면이 막 그 판을 보여 준 동안이면
                결과의 장부가 이미 보여 주므로 알림 대신 받은 소식에만 남기고, 아니면 옛대로 알림을 띄운다. 지급은 부른 쪽이 이미 했다 */

function pullAt(n){ const r=pulls(n); if(r) sfx('win'); return r; }

function sgDraw(g){ const L=gachaPool(g).filter(k=>!PF.own[k]); if(!L.length){ toast(g+' 캐릭터는 모두 가졌다'); return null; }
  if(PF.star<SDRAW[g]){ toast('별무리의 흔적이 모자라다 ('+PF.star+' / '+SDRAW[g]+')'); return null; }
  const k=L[Math.floor(Math.random()*L.length)]; PF.star-=SDRAW[g]; PF.own[k]=Date.now(); pfSave(); sfx('win'); return {k,g,dup:false}; }

function reOpen(k){ const n=reNeed(k); if(PF.re[k]) return false; if(!n.ok){ toast('조건이 모자라다'); return false; }
  PF.star-=n.st; PF.dup[k]=(PF.dup[k]||0)-n.nd; PF.re[k]=Date.now(); pfSave(); sfx('win'); toast(CH[k+'_r'].name+' · 재림했다',3600); achCheck({}); return true; }

function doneOpen(k){ const n=reNeed(k); if(!canDone(k)||isDone(k)) return false; if(!n.ok){ toast('조건이 모자라다'); return false; }
  PF.star-=n.st; PF.dup[k]=(PF.dup[k]||0)-n.nd; PF.done[k]=Date.now(); pfSave(); sfx('win'); toast(CH[k].name+' · 완성했다',3600); achCheck({}); return true; }

function msClaim(k){ const M=msRoll(),m=(String(k)[0]==='d'?M.dl:M.wl)[+String(k).slice(1)]; if(!m||m.c||m.p<m.n) return null;
  const C=PF.cnt; if(C) C.claim++; pfSave(); setTimeout(()=>achCheck({}),100);   /* 옛 [data-mc] 앞 처리(meta.js)와 같은 차례 */
  m.c=1; PF.coin+=m.coin; PF.star+=m.star||0; pfSave(); sfx('win'); toast('코인 +'+m.coin.toLocaleString()+(m.star?' · 별무리 +'+m.star:'')); hubCard(); return {c:m.coin,s:m.star||0}; }

function msClaimAll(){ const M=msRoll(); let c=0,s=0,n=0; for(const m of M.dl.concat(M.wl)){ if(m.c||m.p<m.n) continue; m.c=1; c+=m.coin|0; s+=m.star|0; n++; } if(!n) return null;
  PF.coin+=c; PF.star+=s; try{ if(PF.cnt&&typeof PF.cnt.claim==='number') PF.cnt.claim+=n; }catch(x){} pfSave(); sfx('win'); toast('임무 '+n+'개 · 코인 +'+c.toLocaleString()+(s?' · 별무리 +'+s:''),3000); hubCard(); try{ achCheck({}); }catch(x){} return {n,c,s}; }

function rewardNote(t,ms){ try{ if(window.UI&&UI.res&&UI.res.eat(t)) return; }catch(x){} toast(t,ms); }

/* ── 등반: 셈과 그리기를 나눈다(4.0) ──
   towerScreen(lost) = twPrep(lost) → 그리기 → coopSend(함께 등반이면). 층 시작 · 고름 · 메시지 · 다시 들어옴 · 사람 수 바뀜처럼
   셈이 바뀐 뒤에만 부른다. towerRender(lost)는 그리기만 한다: 사건 · 글자 크기 · 탭 옮김 같은 다시 그리기는 이것을 불러
   가만히 있어도 손님에게 다시 보내지 않고 twAffix 난수도 더 돌지 않는다.
   coopSend는 다 그린 뒤(game/v3.0.0.js 맨 바깥 겹 끝)에 돈다. 손님에게 보내는 고를 것 목록은 화면이 아니라 자료에서 만든다(tvFromData).
   twPrep 차례는 옛 감싸기 차례 그대로다: jwFonts → coFixOnce → 손님 상인 비우기 → potFix → twFix20 → twAffix(정예면 난수 1번) */
function twPrep(lost){ jwFonts(); coFixOnce();
  if(lost||typeof TW==='undefined'||!TW) return;
  if(coOn()&&!TW.shop){ for(const k in (TW.co||{})) if(TW.co[k].shop){ TW.co[k].shop=null; TW.co[k].shopCut=0; } }
  potFix(); twFix20(); twAffix(); }
function towerRender(lost){ towerRender.only=(towerRender.only|0)+1; try{ return towerScreen(lost); }finally{ towerRender.only--; } }
towerRender.only=0;
/* tvFromData(): 손님에게 보내는 고를 것 목록 [{a,t,p,col,dis}]. 등반 자료(TW.rew · shop · fork)로 덧칠 전 카드(core.js twCardsH)를
   떨어진 노드에 만들어 읽는다 — 글 · 색 꼴이 옛 화면 카드와 글자 하나까지 같고, 화면이 어떻게 덧칠되었든 같은 목록 · sig가 나온다 */
function tvFromData(){ if(typeof TW==='undefined'||!TW||!(TW.rew||TW.shop||TW.fork)) return []; const d=new DOMParser().parseFromString(twCardsH(),'text/html').body;   /* 우리가 만든 카드 HTML(글은 core.js에서 이미 esc) · 화면에 붙지 않는다 */
  return [...d.querySelectorAll('.bcard[data-rw],.bcard[data-path],.bcard[data-buy]')].map(b=>({a:b.dataset.rw!==undefined?'rw':b.dataset.path!==undefined?'path':'buy',t:b.querySelector('b')?b.querySelector('b').textContent:'',p:b.querySelector('p')?b.querySelector('p').textContent:'',col:b.style.borderLeftColor||'',dis:!!b.disabled})); }
