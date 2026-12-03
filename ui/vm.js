/* 화면 자료(UI.vm): 화면이 그릴 값을 게임 자료(PF · TW · NET · sel …)에서 모아 한 덩어리로 돌려준다.
   DOM을 만지지 않고, 셈 난수(Math.random)를 부르지 않으며, 게임 자료를 고치지 않는다(임무 표 msRoll이 날이 바뀐 날 한 번 새로 쓰는 것만 옛 그대로다).
   index.html이 game/ 줄과 ui/icons.js 뒤 · ui/shell.js 앞에서 읽는다. 파일 전체를 즉시 실행 함수로 감싼다.
   UI.vm.roomRole()      'solo' | 'host' | 'guest'  지금 방에서의 자리
   UI.vm.ROLE[자리]       그 자리에서 무엇을 누를 수 있나(아래 표 하나). 화면은 이 표만 본다
   UI.vm.homeVM()        위 띠 · 홈이 쓰는 값(레벨 · 재화 · 임무 · 도전 · 등반 · 이야기 · 첫 판 안내)
   UI.vm.badgeVM()       아래 탭 배지(금빛 숫자 = 받을 것 · 새것만): {play, adv, chars, bag, net} */
(()=>{ 'use strict';
  if(!window.UI||UI.vm) return;
  const V={};
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const num=x=>Number.isFinite(+x)?+x:0;

  /* ── 방 안 세 갈래 표 ──
     solo  혼자: 모두 누른다
     host  방장: 판 칩 · 최근 설정 · 판 설정을 고르고, 상대 칸은 방 규칙대로(상대 편에 사람이 있으면 그 사람이 고른다).
           등반은 「함께 등반」으로 들어가고, 혼자 하는 이야기 · 오늘의 도전은 흐리게
     guest 손님: 나 칸(태그매치면 우리 칸 둘)만 고른다. 상대 칸은 보기만, 판 설정 자리에는 「방장이 정한 판」,
           오늘 할 일 · 모험 · 「상대로 고르기」는 흐리게 */
  V.ROLE={
    solo:{ mode:true, foe:true, todo:true, adv:true, tower:'solo', story:true, daily:true, yuhui:true, sum:'' },
    host:{ mode:true, foe:'room', todo:true, adv:true, tower:'co', story:false, daily:false, yuhui:true, sum:'' },
    guest:{ mode:false, foe:false, todo:false, adv:false, tower:false, story:false, daily:false, yuhui:true, sum:'방장이 정한 판' }
  };
  V.roomRole=()=>safe(()=>{ if(typeof NET==='undefined'||!NET) return 'solo'; const on=!!(NET.host||NET.client)&&Array.isArray(NET.players)&&NET.players.length>0; return on?(NET.client?'guest':'host'):'solo'; },'solo');
  V.role=()=>V.ROLE[V.roomRole()];

  /* 임무: 오늘 · 이번 주 묶음에서 다 한 것 · 받을 것 */
  const msVM=()=>safe(()=>{ const M=msRoll(),dl=M.dl||[],wl=M.wl||[],all=dl.concat(wl);
    return { day:dl.filter(m=>m.p>=m.n).length, dayN:dl.length, week:wl.filter(m=>m.p>=m.n).length, weekN:wl.length, ready:all.filter(m=>m&&m.p>=m.n&&!m.c).length,
      left:all.filter(m=>m&&!(m.p>=m.n)).length }; },{day:0,dayN:3,week:0,weekN:3,ready:0,left:0});

  V.homeVM=()=>{
    const L=safe(()=>lvInfo(),{lv:1,cur:0,need:1});
    const s=safe(()=>twLoad(),null);
    const today0=safe(()=>today(),'');
    const dd=safe(()=>PF.daily&&PF.daily.d===today0,false);
    const st=safe(()=>STORY.reduce((a,x)=>a+x.ch.reduce((b,_,j)=>b+stStar(x,j),0),0),0),sm=safe(()=>STORY.reduce((a,x)=>a+x.ch.length*2,0),0);
    const title=safe(()=>UI.store.get('ui').title,'');
    return {
      lv:L.lv, xp:num(L.cur), need:Math.max(1,num(L.need)),
      name:safe(()=>nickOf(),'나'), title,
      w:safe(()=>num(PF.w),0), l:safe(()=>num(PF.l),0), streak:safe(()=>num(PF.streak),0),
      coin:safe(()=>num(PF.coin),0), star:safe(()=>num(PF.star),0),
      ms:msVM(),
      daily:{ done:!!dd, win:!!(dd&&PF.daily.win), rank:dd?String(PF.daily.rank||''):'', streak:safe(()=>num(PF.dstreak),0) },
      tower:{ floor:s?num(s.floor):0, best:safe(()=>num(PF.tw.best),0) },
      story:{ st, sm },
      tut:safe(()=>!PF.tut&&(PF.w+PF.l)<5,false)
    };
  };

  V.badgeVM=()=>{
    const ms=msVM();
    return {
      play:ms.ready,
      adv:0,
      chars:0,
      bag:0,
      net:safe(()=>V.roomRole()!=='solo'?num(NET.unread):0,0)
    };
  };

  UI.vm=V;
})();
