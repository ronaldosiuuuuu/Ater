/* 화면 자료(UI.vm): 화면이 그릴 값을 게임 자료(PF · TW · NET · sel …)에서 모아 한 덩어리로 돌려준다.
   DOM을 만지지 않고, 셈 난수(Math.random)를 부르지 않으며, 게임 자료를 고치지 않는다(임무 표 msRoll이 날이 바뀐 날 한 번 새로 쓰는 것만 옛 그대로다).
   index.html이 game/ 줄과 ui/icons.js 뒤 · ui/shell.js 앞에서 읽는다. 파일 전체를 즉시 실행 함수로 감싼다.
   UI.vm.roomRole()      'solo' | 'host' | 'guest'  지금 방에서의 자리
   UI.vm.ROLE[자리]       그 자리에서 무엇을 누를 수 있나(아래 표 하나). 화면은 이 표만 본다
   UI.vm.homeVM()        위 띠 · 홈이 쓰는 값(레벨 · 재화 · 임무 · 도전 · 등반 · 이야기 · 첫 판 안내)
   UI.vm.badgeVM()       아래 탭 배지(금빛 숫자 = 받을 것 · 새것만): {play, adv, chars, bag, net}
   UI.vm.dexVM()         캐릭터 도감 값: 가진 수 · 모두 · 직업마다 · 새로 얻은 것(NEW) · 이정표 · 숙련 막대
   UI.vm.collectVM()     뽑기 탭 값: 재화 · 확률 · 천장 · 재림/완성 후보(ready = 지금 할 수 있는 수, 뽑기 탭 배지) · 파편 · 중복 · 별무리 뽑기
   UI.vm.pfSnap()        판이 시작될 때 찍어 두는 값(코인 · 별무리 · 경험치 · 받은 업적 · 임무 진행). 결과 정산이 뒤의 값과 견준다
   UI.vm.resultVM(ctx)   결과 화면 값: 갈래(win · lose · stop · practice · spect) · 등급 · 장부(판 · 업적 · 레벨 · 임무 · 그 밖 + 합계) · 경험치 · 진행 · 요약.
                         ctx = {snap: 시작 때 pfSnap, gain: 그 판 보상 {c,st}(방장 · 혼자만 안다), claims: 결과에서 받은 임무}
   UI.vm.boxVM()         보상함 값: 오늘 · 이번 주 임무(진행 · 받기) · 남은 시간 · 받은 소식(aetherUI.log) · 새 소식 수
   UI.vm.towerVM()       등반 화면 값. 혼자 · 방장은 TW, 손님은 방장이 보내 준 내 주머니(NET.twMe)와 고를 것(coopInfo.last)에서 같은 꼴로 만든다:
                         {role, ph(none · next · rew · shop · fork · fight · wait), floor(오를 층), cleared, best, name, hp, max, gold, pw, cap,
                          rank, rewN, call(부름이 기다림), step(1 보상 · 2 부름 · 3 길 · 0), boss{at,left,lord}, rail[{f,st,boss}], next{name,tag}, list[{a,i,t,id,price,sold,can}]} */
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
    const title=safe(()=>{ const id=UI.store.get('ui').title; return id&&PF.ach[id]?(ACH.find(a=>a[0]===id)||[,''])[1]:''; },'');   /* 칭호 = 이룬 업적 id(내 정보에서 고른다) */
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

  /* ── 결과 정산 ──
     숫자는 판 앞뒤 PF의 차이다. 업적 · 레벨 몫은 그 판에 새로 받은 업적(achPaid) · 오른 레벨에서 셈 규칙(achPay · lvPay)으로 다시 세고,
     판 보상은 방장 · 혼자면 그 판의 earn 값, 손님이면 「전체 − 업적 − 레벨 − 임무」. 맞지 않는 나머지는 「그 밖」 */
  const msOf=()=>{ const M=safe(()=>PF.ms,null)||{}; const row=(L,k)=>(Array.isArray(L)?L:[]).map((m,i)=>({k:k+i,p:num(m&&m.p),c:!!(m&&m.c)})); return row(M.dl,'d').concat(row(M.wl,'w')); };
  V.pfSnap=()=>safe(()=>({ coin:num(PF.coin), star:num(PF.star), xp:num(PF.xp), paid:Object.assign({},PF.achPaid||{}), ms:msOf(), at:Date.now() }),null);
  const lvAt=xp=>{ let L=1,x=num(xp); while(x>=xpNeed(L)&&L<9999){ x-=xpNeed(L); L++; } return {lv:L,cur:x,need:xpNeed(L)}; };
  const grade=()=>{ const g=safe(()=>document.getElementById('r-small').dataset.rank,''); return /^[SABC]$/.test(g)?g:''; };   /* 등급(game/core.js가 #r-small data-rank에 적는다) */
  const GTXT={S:'체력 {p}% 이상 남기고 이겼다',A:'체력 {p}% 이상 남기고 이겼다',B:'체력 {p}% 이상 남기고 이겼다',C:'아슬아슬하게 이겼다'};
  V.resultVM=ctx=>{ ctx=ctx||{};
    const o=safe(()=>over,null),m=safe(()=>me,null),f=safe(()=>foe,null);
    const prac=safe(()=>!!practice,false),spect=safe(()=>!!(NET.client&&NET.spect),false);
    const win=!!(o&&o.winner&&m&&o.winner.team===m.team);
    const kind=!o?'stop':prac?'practice':!o.winner?'stop':spect?'spect':win?'win':'lose';
    const g=kind==='win'?grade():'', cut=safe(()=>(RANKCUT.find(x=>x[0]===g)||[])[1],null);
    const gtxt=g?(GTXT[g]||'').replace('{p}',cut!=null?Math.round(cut*100):''):'';
    const nm=e=>safe(()=>String(e.c.name).split(', ')[1]||e.c.name,'');
    const sideN=t=>safe(()=>ents.filter(e=>e&&e.team===t&&!e.summon&&!e.pet).length,1);
    const how=safe(()=>{ const r=V.roomRole(); return r==='guest'?String((NET.hs&&NET.hs.sum)||'').split(' · ').slice(0,2).join(' · '):String(document.getElementById('sumline').textContent||'').split(' · ').slice(0,2).join(' · '); },'');
    const vs={ me:m?nm(m):'', foe:f?nm(f):'', meN:m?Math.max(0,sideN(m.team)-1):0, foeN:f?Math.max(0,sideN(f.team)-1):0, how };
    /* 결과 줄(옛 #r-sub)에서 코인 · 별무리 몫은 장부가 보이므로 뺀다 */
    const sub=safe(()=>String(document.getElementById('r-sub').textContent||'').split(' · ').filter(x=>x&&!/^(코인 \+|별무리(의 흔적)? \+)/.test(x)).join(' · '),'');
    const S=ctx.snap, paid=kind==='win'||kind==='lose';
    let ledger=null,xp=null;
    if(S&&paid){
      const coin=safe(()=>num(PF.coin),0)-S.coin, star=safe(()=>num(PF.star),0)-S.star, rows=[];
      let kc=0,ks=0;
      const newAch=safe(()=>ACH.filter(a=>PF.achPaid&&PF.achPaid[a[0]]&&!S.paid[a[0]]),[]);
      const a0=lvAt(S.xp), a1=safe(()=>lvInfo(),a0);
      let lc=0,ls=0; for(let L=a0.lv+1;L<=a1.lv;L++){ const p=safe(()=>lvPay(L),[0,0]); lc+=p[0]; ls+=p[1]; }
      const claims=Array.isArray(ctx.claims)?ctx.claims:[];
      let base=null;
      if(ctx.gain) base={c:num(ctx.gain.c),s:num(ctx.gain.st)};
      for(const a of newAch){ const p=safe(()=>achPay(a[0]),[0,0]); kc+=p[0]; ks+=p[1]; }
      for(const x of claims){ kc+=num(x.c); ks+=num(x.s); }
      kc+=lc; ks+=ls;
      if(!base){ const c=coin-kc,s2=star-ks; base={c:Math.max(0,c),s:Math.max(0,s2)}; }
      if(base.c||base.s) rows.push({k:'game',label:'판 보상',em:'',c:base.c,s:base.s});
      for(const a of newAch){ const p=safe(()=>achPay(a[0]),[0,0]); rows.push({k:'ach',label:'업적',em:'「'+a[1]+'」',c:p[0],s:p[1]}); }
      if(a1.lv>a0.lv) rows.push({k:'lv',label:'레벨',em:a1.lv>a0.lv+1?(a0.lv+1)+'~'+a1.lv:String(a1.lv),tail:'달성',c:lc,s:ls});
      for(const x of claims) rows.push({k:'ms',label:'임무',em:String(x.txt||''),c:num(x.c),s:num(x.s)});
      const known=rows.reduce((t,r)=>[t[0]+r.c,t[1]+r.s],[0,0]);
      const oc=coin-known[0],os=star-known[1];
      if(oc>0||os>0) rows.push({k:'etc',label:'그 밖',em:'',c:Math.max(0,oc),s:Math.max(0,os)});
      ledger={rows,c:coin,s:star};
      const xg=safe(()=>num(PF.xp),0)-S.xp;
      const next=(()=>{ for(let L=a1.lv+1;L<a1.lv+12;L++){ const p=safe(()=>lvPay(L),[0,0]); if(p[1]) return {lv:L,c:p[0],s:p[1]}; } return null; })();
      xp={ gain:xg, a:a0.lv, b:a1.lv, cur:num(a1.cur), need:Math.max(1,num(a1.need)), pct:Math.round(100*num(a1.cur)/Math.max(1,num(a1.need))), up:a1.lv>a0.lv, next };
    }
    /* 진행: 이번 판으로 움직인 임무 · 숙련 · 연승 */
    const prog=[];
    if(S&&paid){
      const was={}; for(const x of S.ms||[]) was[x.k]=x;
      safe(()=>{ const M=PF.ms||{}; const L=[['d',M.dl],['w',M.wl]];
        for(const [k,A] of L) (A||[]).forEach((x,i)=>{ const id=k+i,w0=was[id]; if(!x) return; const moved=!w0||num(x.p)>w0.p; const ready=num(x.p)>=num(x.n)&&!x.c;
          if(moved||ready) prog.push({k:'ms',id,txt:String(x.txt||'').replace('컴퓨터 난이도','컴퓨터 난이도'),p:num(x.p),n:Math.max(1,num(x.n)),ready,claimed:!!x.c,coin:num(x.coin),star:num(x.star),week:k==='w'}); });
        return 0; },0);
      if(!spect){ const k=safe(()=>baseKey((typeof tagHostChar==='function'?tagHostChar():me).key),''); const ma=k?V.master(k):null;
        if(ma&&safe(()=>!!CH[k],false)) prog.push({k:'mast',name:safe(()=>String(CH[k].name).split(', ')[1]||CH[k].name,''),n:ma.n,w:ma.w,next:ma.next,pct:ma.pct}); }
      const st=safe(()=>num(PF.streak),0);
      if(kind==='win'&&st>=2){ const nx=safe(()=>ACH.filter(a=>/^st\d+$/.test(a[0])&&!PF.ach[a[0]]).map(a=>({name:a[1],n:+a[0].slice(2)})).filter(x=>x.n>st).sort((a,b)=>a.n-b.n)[0],null);
        prog.push({k:'streak',n:st,next:nx}); }
    }
    /* 요약 넷 */
    const dealt=safe(()=>Math.round(Object.values(m.dealt||{}).reduce((a,b)=>a+b,0)),0);
    const st28=safe(()=>ST28.on?ST28:null,null);
    const sum=[{k:'dmg',v:dealt,l:'준 피해'}];
    if(st28) sum.push({k:'tk',v:Math.round(num(st28.tk)),l:'받은 피해'},{k:'cb',v:num(st28.cb),l:'최대 연타'});
    sum.push({k:'t',v:safe(()=>Math.round(num(o.t)),0),l:'시간',u:'초'});
    return { kind, win, grade:g, gtxt, vs, sub, ledger, xp, prog, sum, last:safe(()=>showResult.last||null,null) };
  };

  /* ── 보상함 ── 임무(오늘 · 이번 주) · 받은 소식. 읽기만 한다(msRoll이 날이 바뀐 날 한 번 새로 쓰는 것만 옛 그대로) */
  V.boxVM=()=>{
    const M=safe(()=>msRoll(),{dl:[],wl:[]});
    const row=(L,k)=>(Array.isArray(L)?L:[]).map((x,i)=>({id:k+i,txt:String(x.txt||'').replace('컴퓨터 난이도','컴퓨터 난이도'),p:num(x.p),n:Math.max(1,num(x.n)),c:!!x.c,ready:num(x.p)>=num(x.n)&&!x.c,coin:num(x.coin),star:num(x.star)}));
    const day=row(M.dl,'d'),week=row(M.wl,'w'),all=day.concat(week);
    const now=new Date(),mid=new Date(now); mid.setHours(24,0,0,0);
    const left=Math.max(0,mid-now),hh=Math.floor(left/3600e3),mm=Math.floor(left%3600e3/60000),days=6-((now.getDay()+6)%7);
    const u=safe(()=>UI.store.get('ui'),{log:[],seen:{}});
    const log=(Array.isArray(u.log)?u.log:[]).filter(x=>x&&typeof x.t==='string').slice(-30).map((x,i)=>[x,i]).sort((a,b)=>(num(b[0].at)-num(a[0].at))||(b[1]-a[1])).map(x=>x[0]);
    const seenAt=num(safe(()=>+u.seen.news,0));
    return { day, week, ready:all.filter(x=>x.ready).length,
      dayLeft:(hh?hh+'시간 ':'')+mm+'분', weekLeft:days?days+'일 '+hh+'시간':(hh?hh+'시간 ':'')+mm+'분',
      log, fresh:log.filter(x=>num(x.at)>seenAt).length };
  };

  /* ── 등반 ── 층 열 칸 단위의 진행 줄(5층마다 보스, 15층마다 마왕) */
  const twRail=f=>{ const base=Math.floor(Math.max(0,f-1)/10)*10,L=[]; for(let i=1;i<=10;i++){ const x=base+i; L.push({f:x,st:x<f?'done':x===f?'now':'',boss:x%5?0:x%15?1:2}); } return L; };
  const twBoss=f=>{ const at=Math.ceil(Math.max(1,f)/5)*5; return {at,left:at-f,lord:at%15===0}; };
  const twTag=n=>!n?'':n.lord?'lord':n.boss?'boss':n.elite?'elite':n.curse?'curse':n.horde?'horde':'';
  V.towerVM=()=>{ const role=V.roomRole(); const v={role,ph:'none',floor:0,cleared:0,best:safe(()=>num(PF.tw.best),0),name:'',hp:0,max:0,gold:0,pw:0,cap:0,rank:'',rewN:0,call:false,step:0,boss:null,rail:[],next:null,list:[]};
    const fin=()=>{ v.cleared=Math.max(0,v.floor-1); v.boss=v.floor?twBoss(v.floor):null; v.rail=v.floor?twRail(v.floor):[];
      v.step=v.ph==='rew'?1:v.call?2:v.ph==='fork'?3:0; return v; };
    const item=(a,gold)=>(r,i)=>({a,i,t:String(r.t||''),id:String(r.id||''),price:num(r.price),sold:!!r.sold,can:a!=='buy'||(!r.sold&&gold>=num(r.price))});
    if(role==='guest'){ const d=safe(()=>NET.twMe,null); if(!d) return fin(); const info=safe(()=>coopInfo.last,null);
      v.floor=num(d.floor); v.name=safe(()=>CH[d.key].name,''); v.hp=num(d.hp); v.max=num(d.max); v.gold=num(d.gold); v.pw=safe(()=>d.pw.length,0); v.cap=num(d.cap)||safe(()=>plCap(v.floor),0);
      v.rewN=num(d.rewN); v.call=!!safe(()=>d.jw.call&&d.jw.call.length,false);
      const ch=info&&num(info.floor)===v.floor&&Array.isArray(info.ch)?info.ch:[];
      v.ph=d.on?'fight':d.rew?'rew':d.shop?'shop':ch.length&&ch[0].a==='path'?'fork':'wait';
      v.list=v.ph==='rew'?d.rew.map(item('rw')):v.ph==='shop'?d.shop.map(item('buy',v.gold)):v.ph==='fork'?ch.map((c,i)=>({a:'path',i,t:String(c.t||''),id:'',price:0,sold:false,can:!c.dis})):[];
      return fin(); }
    const T=safe(()=>TW,null); if(!T) return fin();
    v.floor=num(T.floor); v.name=safe(()=>CH[T.key].name,''); v.max=Math.round(safe(()=>twMax(),0)); v.hp=Math.round(T.hp==null?v.max:Math.max(0,Math.min(v.max,num(T.hp))));
    v.gold=num(T.gold); v.pw=safe(()=>T.pw.length,0); v.cap=safe(()=>plCap(v.floor),0); v.rank=String(T.rank||''); v.rewN=num(T.rewN);
    v.call=!!safe(()=>T.jw.call&&T.jw.call.length,false);
    v.ph=T.on?'fight':T.rew?'rew':T.shop?'shop':T.fork?'fork':T.next?'next':'none';
    if(T.next) v.next={name:safe(()=>T.next.horde?'적 무리':CH[T.next.k].name,''),tag:twTag(T.next)};
    v.list=v.ph==='rew'?T.rew.map(item('rw')):v.ph==='shop'?T.shop.map(item('buy',v.gold)):v.ph==='fork'?T.fork.map((n,i)=>({a:'path',i,t:String(n.t==='rest'||n.t==='shop'?n.t:twTag(n)||'fight'),id:'',price:0,sold:false,can:true})):[];
    return fin(); };

  V.badgeVM=()=>{
    const ms=msVM();
    return {
      play:ms.ready,
      adv:0,
      chars:safe(()=>V.dexVM().nw,0),
      bag:safe(()=>V.collectVM().ready,0),
      net:safe(()=>V.roomRole()!=='solo'?num(NET.unread):(UI.together?UI.together.missN():0),0)   /* 방 밖이면 놓친 초대 수 */
    };
  };

  UI.vm=V;
})();
