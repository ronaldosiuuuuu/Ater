/* 화면 자료(UI.vm): 화면이 그릴 값을 게임 자료(PF · TW · NET · sel …)에서 모아 한 덩어리로 돌려준다.
   DOM을 만지지 않고, 셈 난수(Math.random)를 부르지 않으며, 게임 자료를 고치지 않는다(임무 표 msRoll이 날이 바뀐 날 한 번 새로 쓰는 것만 옛 그대로다).
   index.html이 game/ 줄과 ui/icons.js 뒤 · ui/shell.js 앞에서 읽는다. 파일 전체를 즉시 실행 함수로 감싼다.
   UI.vm.roomRole()      'solo' | 'host' | 'guest'  지금 방에서의 자리
   UI.vm.ROLE[자리]       그 자리에서 무엇을 누를 수 있나(아래 표 하나). 화면은 이 표만 본다
   UI.vm.homeVM()        위 띠 · 홈이 쓰는 값(레벨 · 재화 · 임무 · 도전 · 등반 · 이야기 · 첫 판 안내)
   UI.vm.badgeVM()       아래 탭 배지(금빛 숫자 = 받을 것 · 새것만): {play, adv, chars, bag, net}
   UI.vm.dexVM()         캐릭터 도감 값: 가진 수 · 모두 · 직업마다 · 새로 얻은 것(NEW) · 이정표 · 숙련 막대
   UI.vm.collectVM()     뽑기 탭 값: 재화 · 확률 · 천장 · 재림/완성 후보(ready = 지금 할 수 있는 수, 뽑기 탭 배지) · 파편 · 중복 · 별무리 뽑기 */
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

  /* ── 캐릭터 도감 ──
     모으는 캐릭터 = 재림 · 조합 · 만든 것 · 몬스터를 뺀 일곱 직업의 캐릭터. 가진 것은 PF.own(「모든 캐릭터 열기」 코드와 상관없이 진짜로 얻은 것).
     NEW = 가졌는데 아직 상세를 열어 보지 않은 것(화면 칸 aetherUI의 seen.ch). 처음 한 번은 그때 가진 것을 모두 본 것으로 적는다(옛 기록에 NEW가 쏟아지지 않게) */
  const CLS=['전사','수호자','마법사','암살자','지원가','척후병','신화'];
  const MILE=[10,20,30,50,70];
  const dexKeys=()=>safe(()=>Object.keys(CH).filter(k=>{ const c=CH[k]; return c&&!c.re&&!c.built&&!c.custom&&!c.mon&&!c.mob&&!c.kit&&CLS.includes(c.cls)&&c.grade!=='조합'; }),[]);
  const seenMap=()=>{ const u=safe(()=>UI.store.get('ui'),null); const m=u&&u.seen&&u.seen.ch; return m&&typeof m==='object'?m:{}; };
  V.dexSeed=()=>{ const m=seenMap(); if(m._) return; safe(()=>UI.store.put('ui',u=>{ const o={_:1}; for(const k of dexKeys()) if(PF.own[k]) o[k]=1; u.seen=u.seen||{}; u.seen.ch=o; }),0); };
  V.dexSeen=k=>{ if(!safe(()=>PF.own[k],0)) return; const m=seenMap(); if(m[k]||!m._) return; safe(()=>UI.store.put('ui',u=>{ u.seen.ch[k]=1; }),0); };
  V.master=k=>{ const w=safe(()=>num((PF.ch[k]||{}).w),0),T=[1,5,15]; let n=0; while(n<3&&w>=T[n]) n++;
    const lo=n?T[n-1]:0,hi=n<3?T[n]:15; return { w, n, next:n<3?hi:0, pct:n>=3?100:Math.round(100*Math.max(0,w-lo)/Math.max(1,hi-lo)) }; };
  V.dexVM=()=>{ const K=dexKeys(),m=seenMap(),by={}; let own=0,nw=0; const isNew={};
    for(const c of CLS) by[c]={own:0,all:0};
    for(const k of K){ const c=CH[k],o=safe(()=>!!PF.own[k],false); by[c.cls].all++; if(o){ own++; by[c.cls].own++; if(m._&&!m[k]){ nw++; isNew[k]=1; } } }
    const next=MILE.find(x=>x>own&&x<=K.length)||0;
    return { own, all:K.length, by, CLS, nw, isNew, mile:MILE.filter(x=>x<=K.length), next }; };

  /* ── 뽑기 탭 ──
     재림 · 완성 후보(옛 가방의 차례: 조건이 다 찬 것 먼저, 그다음 승 · 중복이 많은 것) · 파편 · 중복 · 별무리 뽑기 등급마다 가진 수 · 천장까지 남은 수.
     읽기만 한다(reNeed · doneList · gachaPool은 셈이 아니라 조건을 보는 함수다) */
  V.collectVM=()=>{
    const own=k=>safe(()=>!!PF.own[k],false);
    const grow=[];
    safe(()=>{ for(const k of Object.keys(CH)){ const c=CH[k]; if(!c||c.re||c.built||c.custom||!own(k)) continue;
      if(CH[k+'_r']&&!PF.re[k]) grow.push({k,kind:'re',n:reNeed(k)}); } return 0; },0);
    safe(()=>{ for(const k of doneList()) grow.push({k,kind:'done',n:reNeed(k)}); return 0; },0);
    const sc=g=>((safe(()=>(PF.ch[g.k]||{}).w,0)||0)+(safe(()=>PF.dup[g.k],0)||0)*5);
    grow.sort((a,b)=>(b.n.ok-a.n.ok)||(sc(b)-sc(a)));
    const shard=safe(()=>Object.keys(PF.shard||{}).filter(k=>CH[k]&&PF.shard[k]>0).sort((a,b)=>PF.shard[b]-PF.shard[a]),[]);
    const dup=safe(()=>Object.keys(PF.dup||{}).filter(k=>CH[k]&&PF.dup[k]>0),[]);
    const sg=safe(()=>SGG.map(g=>{ const all=gachaPool(g),hv=all.filter(own).length; return { g, hv, all:all.length, cost:num(SDRAW[g]) }; }),[]);
    const pity=safe(()=>num(PITY),60),pp=safe(()=>num(PF.pity),0);
    return { coin:safe(()=>num(PF.coin),0), star:safe(()=>num(PF.star),0), pull:safe(()=>num(PULL),1500), pull10:safe(()=>num(PULL10),13500),
      rate:safe(()=>GRATE.map(x=>[x[0],x[1]]),[]), pity, left:Math.max(0,pity-pp), grow, ready:grow.filter(g=>g.n.ok).length,
      shard, dup, dupN:dup.reduce((a,k)=>a+safe(()=>num(PF.dup[k]),0),0), sg, open:safe(()=>!!PF.open,false), SN:safe(()=>num(SHARDN),10) }; };

  V.badgeVM=()=>{
    const ms=msVM();
    return {
      play:ms.ready,
      adv:0,
      chars:safe(()=>V.dexVM().nw,0),
      bag:safe(()=>V.collectVM().ready,0),
      net:safe(()=>V.roomRole()!=='solo'?num(NET.unread):0,0)
    };
  };

  UI.vm=V;
})();
