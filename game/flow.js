"use strict";
/* 셈 모음(4.0): 옛 누름 처리기 속에 있던 셈을 이름 있는 함수로 꺼냈다. 옛 처리기와 새 화면(ui/)이 같이 부른다.
   화면은 그리지 않는다(그리는 것은 부른 쪽이 한다). 난수(Math.random)를 쓰는 것은 부르는 횟수 · 차례가 앞 판과 같다.
   game/ 줄 맨 뒤(ui/ 앞)에서 읽는다. 앞 파일들은 누를 때에만 부르므로 hoisted.js에 둘 것이 없다.
   pullAt(n)   코인 뽑기 n번(1 · 10). 결과 목록 또는 null(코인이 모자라면 알림)
   sgDraw(g)   별무리 뽑기: 고른 등급에서 아직 없는 캐릭터 하나. {k,g,dup:false} 또는 null
   reOpen(k)   재림 열기(원래 캐릭터 k). 열었으면 true
   doneOpen(k) 완성(재림 없는 캐릭터 k). 했으면 true */

function pullAt(n){ const r=pulls(n); if(r) sfx('win'); return r; }

function sgDraw(g){ const L=gachaPool(g).filter(k=>!PF.own[k]); if(!L.length){ toast(g+' 캐릭터는 모두 가졌다'); return null; }
  if(PF.star<SDRAW[g]){ toast('별무리의 흔적이 모자라다 ('+PF.star+' / '+SDRAW[g]+')'); return null; }
  const k=L[Math.floor(Math.random()*L.length)]; PF.star-=SDRAW[g]; PF.own[k]=Date.now(); pfSave(); sfx('win'); return {k,g,dup:false}; }

function reOpen(k){ const n=reNeed(k); if(PF.re[k]) return false; if(!n.ok){ toast('조건이 모자라다'); return false; }
  PF.star-=n.st; PF.dup[k]=(PF.dup[k]||0)-n.nd; PF.re[k]=Date.now(); pfSave(); sfx('win'); toast(CH[k+'_r'].name+' · 재림했다',3600); achCheck({}); return true; }

function doneOpen(k){ const n=reNeed(k); if(!canDone(k)||isDone(k)) return false; if(!n.ok){ toast('조건이 모자라다'); return false; }
  PF.star-=n.st; PF.dup[k]=(PF.dup[k]||0)-n.nd; PF.done[k]=Date.now(); pfSave(); sfx('win'); toast(CH[k].name+' · 완성했다',3600); achCheck({}); return true; }
