/* 전사의 무덤 화면(UI.tomb · v.0.0.2): 모험 탭 → 첫 화면(#tomb: 이어 하기 · 기원과 난이도 선택 · 묘비 기록 · 업적 · 도감) · 한 판 화면(창 #mdv: 왼쪽 글과 선택지 · 오른쪽 전사 상태).
   셈은 game/mudeom.js(MD)가 하고 여기서는 그리고 누름을 넘기기만 한다. 저장 칸 aetherTomb(기록 · 묘비 · 업적 · 하던 판 · 본 도움말). 혼자서만 한다.
   장면 하나 = 한 장. 맨 위에 「지금 할 일」 한 줄, 선택지에는 얻는 것 · 잃는 것 칩과 성공 확률. 지난 글은 「지난 글」(L)로 본다. 누름은 모두 data-md.
   키보드: 숫자 = 선택 · Enter/Space = 큰 버튼 · L = 지난 글 · G = 기력 쓰기 · F = 결정타 · H = 설명
   도트 그림은 ui/data/mudeom-spr.js(UI.tombSpr)의 표를 읽는다 */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||typeof MD==='undefined'||!MD.EV||UI.tomb) return;
  const $=id=>document.getElementById(id), h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const later=e=>setTimeout(()=>{ throw e; },0);
  const say=(t,ms)=>{ if(typeof toast==='function') toast(t,ms||1800); };
  const snd=(k,a)=>{ try{ if(typeof sfx==='function') sfx(k,a); }catch(e){} };
  /* 행동 뒤의 소리(r3): 판정은 주사위가 구르고 0.4초 뒤 성공/실패 · 장면이 넘어가면 책장 · 전투에 들어서면 전투 곡, 끝나면 묘역 곡 */
  const tsnd=(A,k)=>{ if((A==='opt'||A==='reroll')&&rollK){ const r=R.res||{},hi=r.d&&r.d[0]===6&&r.d[1]===6; snd('dice'); setTimeout(()=>snd(r.ok?(hi?'great':'pass'):'fail'),420); }
      else if(A==='opt'||A==='door'||A==='cont'||A==='way'||A==='gate'||A==='accept') snd('page'); else if(A==='take'||A==='patron'||A==='swap') snd('item'); else if(A==='buy') snd('buy'); else if(A==='rest') snd('heal'); else if(A==='force') snd('crit'); else if(A==='trial') snd('boss');
      try{ if(typeof bgmScene!=='function'||!R) return; if(R.phase==='fight') bgmScene('tombfight',1); else if(typeof bgm!=='undefined'&&bgm&&bgmCur==='tombfight') bgmPlay('tomb'); }catch(e){} };
  const N=MD.N, KEY='aetherTomb', OK=Object.keys(MD.ORIGIN), WMAX=N.wt.length;
  const sg=v=>(v>=0?'+':'')+v;

  /* ── 저장 ── */
  const blank=()=>({v:2,runs:0,clears:0,outs:0,best:0,bestScore:0,pick:OK[0],weight:0,wmax:0,graves:[],seen:[],recent:[],ends:[],feats:[],byO:{},tips:[],al:{},run:null});
  const load=()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} const M=blank(); if(!o||typeof o!=='object'||Array.isArray(o)) return M;
    const n=(v,mx)=>Number.isFinite(v)&&v>=0?Math.min(mx,Math.floor(v)):0;
    M.runs=n(o.runs,1e9); M.clears=n(o.clears,1e9); M.outs=n(o.outs,1e9); M.best=n(o.best,N.floors); M.bestScore=n(o.bestScore,1e9); M.wmax=n(o.wmax,WMAX); M.weight=Math.min(M.wmax,n(o.weight,WMAX)); if(MD.ORIGIN[o.pick]) M.pick=o.pick;
    if(Array.isArray(o.graves)) for(const g of o.graves.slice(0,N.grave.keep)) if(g&&typeof g==='object'&&MD.ORIGIN[g.o]&&MD.GEAR[g.g]&&MD.GEAR[g.g].s==='wp') M.graves.push({o:g.o,f:Math.max(1,n(g.f,N.floors)),by:MD.MOB[g.by]?g.by:'',g:g.g,up:n(g.up,N.upMax),s:n(g.s,4294967295),c:n(g.c,2),k:n(g.k,999),u:g.u?1:0,wt:n(g.wt,WMAX),e:MD.END[g.e]?g.e:''});
    if(Array.isArray(o.seen)) for(const id of o.seen.slice(0,900)) if(typeof id==='string'&&id.length<40&&!M.seen.includes(id)) M.seen.push(id);
    if(Array.isArray(o.recent)) for(const id of o.recent.slice(0,80)) if(MD.EV[id]) M.recent.push(id);
    if(Array.isArray(o.ends)) for(const id of o.ends) if(MD.END[id]&&!M.ends.includes(id)) M.ends.push(id);
    if(Array.isArray(o.feats)) for(const id of o.feats) if(MD.FEAT[id]&&!M.feats.includes(id)) M.feats.push(id);
    if(o.byO&&typeof o.byO==='object') for(const k of OK) if(n(o.byO[k],1e9)) M.byO[k]=n(o.byO[k],1e9); if(Array.isArray(o.tips)) for(const id of o.tips.slice(0,40)) if(typeof id==='string'&&id.length<16&&!M.tips.includes(id)) M.tips.push(id);
    if(o.al&&typeof o.al==='object') for(const k of OK) if(MD.allocOk(k,o.al[k])){ M.al[k]={}; for(const a of MD.ABK) M.al[k][a]=o.al[k][a]; }
    if(o.run&&MD.okRun(o.run)) M.run=o.run; return M; };
  let M=load();
  const save=()=>{ if(typeof PFLOCK!=='undefined'&&PFLOCK) return; try{ localStorage.setItem(KEY,JSON.stringify(M)); }catch(e){} };
  const locked=k=>!MD.originOk(M,k);
  /* 기록(도감): 종류마다 본 것 / 전체 */
  const DEX=[['사건','e:',()=>Object.keys(MD.EV)],['적','m:',()=>Object.keys(MD.MOB)],['무구','',()=>Object.keys(MD.GEAR)],['스킬','s:',()=>Object.keys(MD.SK)],['특성','t:',()=>Object.keys(MD.TRAIT)],['성좌','p:',()=>Object.keys(MD.PATRON)],['동료','c:',()=>Object.keys(MD.CO)],['결말','end:',()=>Object.keys(MD.END)]];
  const dexRow=d=>{ const A=d[2](); return [d[0],A.filter(id=>M.seen.includes(d[1]+id)).length,A.length]; };
  const dexSum=()=>{ let a=0,b=0; for(const d of DEX){ const r=dexRow(d); a+=r[1]; b+=r[2]; } return [a,b]; };

  /* 도트 그림: 글자 한 칸 = 한 점 · 줄이 8칸이면 거울로 뒤집고 16칸이면 그대로 찍는다 · o = 덧점 [x,y,글자] */
  const TS=UI.tombSpr||{SPR:{},MEP:{}}, SPR=TS.SPR||{}, MEP=TS.MEP||{};
  const sprOf=k=>SPR[k]?k:(MEP[k]&&SPR.me?'me':'');
  const sprTag=(k,cls)=>sprOf(k)?h`<canvas class="${'md-spr '+(cls||'')}" width="16" height="16" data-spr="${k}" aria-hidden="true"></canvas>`:'';
  const sprPaint=el=>{ el.querySelectorAll('canvas[data-spr]').forEach(c=>{ const k=c.dataset.spr; if(c.__k===k) return; const S=SPR[sprOf(k)]; if(!S) return; c.__k=k; const x=c.getContext('2d'); x.clearRect(0,0,16,16);
    const col=ch=>ch==='k'?'#0b0d1e':ch==='a'&&MEP[k]&&!SPR[k]?MEP[k]:(S.p||{})[ch]; const dot=(px,py,ch)=>{ const f=col(ch); if(!f) return; x.fillStyle=f; x.fillRect(px,py,1,1); };
    (S.g||[]).forEach((row,py)=>{ if(row.length>=16){ for(let i=0;i<16;i++){ const ch=row[i]; if(ch!=='.'&&ch!==' ') dot(i,py,ch); } } else for(let i=0;i<8;i++){ const ch=row[i]; if(!ch||ch==='.'||ch===' ') continue; dot(i,py,ch); dot(15-i,py,ch); } }); (S.o||[]).forEach(o=>dot(o[0],o[1],o[2])); }); };
  const put=(el,html)=>{ if(!el) return; const s=String(html); if(el.__h!==s){ el.__h=s; el.innerHTML=UI.h`${html}`; } el.querySelectorAll('[data-w]').forEach(i=>{ i.style.width=i.dataset.w+'%'; }); sprPaint(el); };
  const abChip=(ab,v)=>{ const m=MD.mod(v); return h`<span class="md-ab" data-a="${ab}"><small>${MD.AB[ab][0]}</small><b>${v}</b><em>${sg(m)}</em></span>`; };
  const graveLi=g=>h`<li class="${g.c===1?'c':g.c===2?'o':''}"><b>${g.c===1?'클리어':g.c===2?g.f+'층 · 탈출':g.f+'층'}</b><span>${MD.ORIGIN[g.o].n.replace('시작 : ','')+(g.wt?' · 난이도 '+g.wt:'')}</span><small>${MD.epitaph(g)}</small></li>`;
  /* 효과 묶음을 한 줄 글로 */
  const eLine=e=>{ const E=[]; if(!e) return ''; if(e.hp) E.push('최대 체력 '+sg(e.hp)); if(e.dr) E.push('받는 피해 '+sg(-e.dr)+'%'); if(e.dmg) E.push('주는 피해 '+sg(e.dmg)+'%'); if(e.skd) E.push('스킬 피해 '+sg(e.skd)+'%'); if(e.crit) E.push('치명타 주사위 '+sg(-e.crit)); if(e.en) E.push('기력 최대 '+sg(e.en));
    if(e.wgain) E.push('가중치 획득 '+sg(e.wgain)+'%'); if(e.regen) E.push('전투 뒤 체력 +'+e.regen+'%'); if(e.first) E.push('전투의 첫 공격 +'+e.first+'%'); if(e.force) E.push('강행할 때 잃는 체력 -'+e.force+'%'); if(e.disc) E.push('상점 가격 '+sg(-e.disc)+'%'); if(e.potUp) E.push('물약 회복 +'+e.potUp+'%p');
    if(e.see) E.push('적의 다음 행동 수치가 보인다'); if(e.flee) E.push('도주 판정 '+sg(e.flee)); if(e.forge) E.push('무구 강화 비용 -'+e.forge+'%'); if(e.scout) E.push('경로 선택에서 방 안이 보인다'); if(e.coUse) E.push('동료 지원 +'+e.coUse+'회');
    if(e.chk){ const K=Object.keys(e.chk); E.push(K.length>=6?'모든 판정 '+sg(e.chk[K[0]]):K.map(a=>MD.AB[a][0]+' 판정 '+sg(e.chk[a])).join(' · ')); } if(e.adv) E.push(e.adv.map(a=>MD.AB[a][0]).join(' · ')+' 판정이 유리하다'); if(e.dis) E.push(e.dis.map(a=>MD.AB[a][0]).join(' · ')+' 판정이 불리하다'); return E.join(' · '); };

  /* 시작 어빌리티 분배: 기원마다 따로 기억한다 */
  const ABD={str:'근력 무구의 공격 피해 · 들고 밀고 부수는 판정',con:'최대 체력 · 맞을 때마다 받는 피해 감소 · 버티는 판정',agi:'민첩 무구의 공격 피해 · 도주 · 피하고 낚아채는 판정',int:'지능 무구의 공격 피해 · 글과 장치를 읽는 판정',wil:'기력 최대치 · 공포와 유혹을 견디는 판정',cha:'매력 무구의 공격 피해 · 설득 · 거래 판정'};
  const alOf=k=>{ if(!MD.allocOk(k,M.al[k])) M.al[k]=MD.allocDef(k); return M.al[k]; };
  const allocH=k=>{ const A=alOf(k),B=MD.allocBase(k),left=MD.allocLeft(k,A),C=N.alloc;
    return h`<div class="md-al"><p class="md-alh"><b>어빌리티 분배</b><span class="${left?'left':''}">${'남은 포인트 '+left+' / '+C.free}</span><button type="button" class="ghost md-sm" data-md="alr">추천 분배</button></p>
      ${MD.ABK.map(a=>{ const v=B[a]+A[a],m=MD.mod(v),nx=v<12?12:v<16?16:v<20?20:0; return h`<div class="md-alr" data-a="${a}"><b>${MD.AB[a][0]}</b><button type="button" class="md-alb" data-md="al" data-k="${a}" data-i="-1" aria-label="${MD.AB[a][0]+' 내리기'}"${A[a]<=0?raw(' disabled'):''}>−</button><strong>${v}</strong><button type="button" class="md-alb" data-md="al" data-k="${a}" data-i="1" aria-label="${MD.AB[a][0]+' 올리기'}"${left<=0||A[a]>=C.max||v>=C.cap?raw(' disabled'):''}>+</button><em>${'보정치 '+sg(m)}</em><small>${ABD[a]+(m>=2?' · 특성 「'+MD.AB[a][1]+'」: '+MD.AB[a][2]:nx&&nx<=C.cap?' · '+nx+'이 되면 보정치 '+sg(m+1)+(nx===16?'과 특성 「'+MD.AB[a][1]+'」':''):'')}</small></div>`; })}
      <p class="md-note">보정치는 판정 주사위에 더해진다. 어빌리티 12 · 16 · 20에서 1씩 오른다. 16 이상이면 그 어빌리티의 특성이 생긴다.</p></div>`; };

  /* ── 첫 화면(#tomb) ── */
  let dropArm=false,tab='';
  const home=()=>{ const el=$('tomb'); if(!el) return; const R0=M.run,inRoom=safe(()=>UI.vm.roomRole()!=='solo',false); if(locked(M.pick)) M.pick=OK[0]; M.weight=Math.min(M.weight,M.wmax);
    const O=MD.ORIGIN[M.pick],ds=dexSum();
    const cards=OK.map(k=>{ const o=MD.ORIGIN[k],lk=locked(k),on=M.pick===k; return h`<button type="button" class="${'md-org'+(on?' on':'')+(lk?' lock':'')}" data-md="org" data-k="${k}" aria-pressed="${String(on)}">${lk?'':sprTag(k,'sm')}<b>${o.n.replace('시작 : ','')}</b><small>${lk?o.lock.t:o.d}</small>${lk?h`<em>${ic('lock')}</em>`:h`<i class="md-main" data-a="${o.main}">${MD.AB[o.main][0]}</i>`}</button>`; });
    const wts=Array.from({length:WMAX+1},(x,i)=>h`<button type="button" class="${'md-wt'+(M.weight===i?' on':'')}" data-md="wt" data-i="${i}" aria-pressed="${String(M.weight===i)}"${i>M.wmax?raw(' disabled'):''}>${i}</button>`);
    put(el,h`<div class="md-home">
      <header class="md-hd"><small>TOMB OF WARRIORS</small><h1>전사의 무덤</h1><p>영웅의 한 걸음을 위해 쓰러진 이름 없는 전사들이 묻힌 곳. 묻힌 위업은 식지 않는다. 기억될 수 없는 이방인만이 이 무덤에 들어설 수 있다.</p></header>
      <div class="md-sum"><span><b>${M.best+' / '+N.floors}</b><small>최고 기록(층)</small></span><span><b>${M.clears}</b><small>클리어</small></span><span><b>${M.outs}</b><small>탈출</small></span><span><b>${M.runs}</b><small>플레이</small></span><span><b>${ds[0]+' / '+ds[1]}</b><small>도감</small></span></div>
      ${M.runs===0&&!R0?h`<div class="md-first"><b>처음이라면</b><ol><li>기원을 선택하고 무덤에 들어선다. 처음에는 「모험」이 무난하다.</li><li>층마다 글을 읽고 선택지를 고른다. <em>%</em>는 성공 확률이고, <span class="md-ch g">초록 칩</span>은 얻는 것 · <span class="md-ch b">빨간 칩</span>은 잃는 것이다.</li><li>전투에서는 적의 다음 행동이 미리 보인다. 큰 공격은 방어하고, 기세가 차면 결정타를 쓴다.</li><li>쓰러져도 코인과 묘비가 남는다. 다음 전사가 그 유품을 잇는다.</li></ol></div>`:''}
      ${inRoom?h`<p class="note">방에 들어가 있는 동안에는 무덤에 들어설 수 없다.</p>`:''}
      ${R0?h`<div class="md-go"><button type="button" class="go" data-md="resume"${inRoom?raw(' disabled'):''}>${'이어 하기 · '+(R0.floor?R0.floor+'층 · ':'')+MD.ORIGIN[R0.o].n.replace('시작 : ','')+(R0.wt?' · 난이도 '+R0.wt:'')}</button><button type="button" class="ghost" data-md="drop">${dropArm?'한 번 더 누르면 이 전사를 포기한다':'포기하기'}</button></div>`
        :h`<h3 class="md-h3">기원 선택 <small>어빌리티와 시작 무구 · 스킬이 정해진다</small></h3><div class="md-orgs">${cards}</div>
          ${allocH(M.pick)}<div class="md-pre">
            <p><b>${"무구 '"+MD.GEAR[O.wp].n+"'"}</b><small>${'공격 피해 +'+MD.GEAR[O.wp].atk+' · '+MD.AB[MD.GEAR[O.wp].ab][0]+((MD.GEAR[O.wp].t||[]).length?' · '+MD.GEAR[O.wp].t.map(t=>'#'+t).join(' '):'')+' · '+MD.GEAR[O.wp].d}</small></p>
            ${O.sk.map(s=>h`<p><b>${"스킬 '"+MD.SK[s].n+"'"}</b><small>${MD.SK[s].u+'회 · '+MD.SK[s].d}</small></p>`)}
            ${O.tr?h`<p><b>${"특성 '"+MD.TRAIT[O.tr].n+"'"}</b><small>${MD.TRAIT[O.tr].d}</small></p>`:''}${O.slot?h`<p><b>${'스킬 슬롯 +'+O.slot}</b><small>스킬을 하나 더 배울 수 있다.</small></p>`:''}</div>
          <h3 class="md-h3">난이도 <small>${M.wmax?'클리어할 때마다 한 단계씩 열린다 · 단계마다 보상 +'+Math.round(N.pay.wt*100)+'%':'전사의 무덤을 클리어하면 열린다'}</small></h3>
          <div class="md-wts">${wts}</div>${M.weight?h`<ul class="md-wtl">${N.wt.slice(0,M.weight).map((t,i)=>h`<li><b>${i+1}</b>${t}</li>`)}</ul>`:h`<p class="md-note">기본 난이도.</p>`}
          <div class="md-go"><button type="button" class="go" data-md="start"${inRoom?raw(' disabled'):''}>무덤에 들어선다 (시작)</button></div>`}
      <div class="md-tabs" role="tablist">${[['graves','묘비 기록'],['feats','업적 '+M.feats.length+' / '+Object.keys(MD.FEAT).length],['dex','도감'],['help','게임 방법']].map(t=>h`<button type="button" class="${'md-tab'+(tab===t[0]?' on':'')}" data-md="tab" data-k="${t[0]}" role="tab" aria-selected="${String(tab===t[0])}">${t[1]}</button>`)}</div>
      ${tab==='graves'?(M.graves.length?h`<p class="md-note">쓰러진 전사의 무구는 다음 전사가 같은 층에서 발견한다.</p><ul class="md-graves">${M.graves.map(graveLi)}</ul>`:h`<p class="md-note">아직 묻힌 전사가 없다.</p>`):''}
      ${tab==='feats'?h`<ul class="md-feats">${Object.keys(MD.FEAT).map(id=>{ const f=MD.FEAT[id],on=M.feats.includes(id); return h`<li class="${on?'on':''}"><b>${f.n}</b><small>${f.d}</small><em>${on?'달성':'코인 +'+N.pay.feat}</em></li>`; })}</ul>`:''}
      ${tab==='dex'?h`<div class="md-dex">${DEX.map(d=>{ const r=dexRow(d); return h`<span><small>${r[0]}</small><b>${r[1]+' / '+r[2]}</b><i class="md-bar"><i data-w="${r[2]?100*r[1]/r[2]:0}"></i></i></span>`; })}</div>
        <h3 class="md-h3">결말</h3><ul class="md-feats">${Object.keys(MD.END).map(id=>{ const on=M.ends.includes(id); return h`<li class="${on?'on':''}"><b>${on?MD.END[id].n:'? ? ?'}</b><small>${on?MD.END[id].t[MD.END[id].t.length-1]:'아직 보지 못했다.'}</small></li>`; })}</ul>
        <p class="md-note">${'최고 점수 '+M.bestScore+' · 기원별 플레이 횟수: '+(OK.filter(k=>M.byO[k]).map(k=>MD.ORIGIN[k].n.replace('시작 : ','')+' '+M.byO[k]).join(' · ')||'없음')}</p>`:''}
      ${tab==='help'?h`<div class="md-help">
        <p><b>진행</b> 세 구역 · 구역마다 여덟 층이다. 4층에 휴식처와 상점, 7층에 성좌의 시련, 8층에 보스가 있다. 보스를 잡으면 위업 하나를 고르고, 탈출할지 더 내려갈지 정한다.</p>
        <p><b>판정</b> 주사위 둘 + 어빌리티 보정치가 목표값 이상이면 성공이다. 6 · 6은 무조건 성공(대성공), 1 · 1은 무조건 실패(대실패)다. 유리하면 주사위 셋 가운데 높은 둘, 불리하면 낮은 둘을 쓴다.</p>
        <p><b>기력</b> 굴리기 전에 1을 쓰면 판정 +2, 실패한 뒤 1을 쓰면 리롤한다. 1~2가 모자라 실패했다면 체력을 내고 성공으로 바꿀 수 있다(강행). 기력이 0이면 모든 판정이 -1이다.</p>
        <p><b>전투</b> 적의 다음 행동이 미리 보인다. 붉게 뜨는 큰 공격은 방어나 막는 스킬로 받아낸다. 받아내면 기세 +1과 다음 공격 +50%를 얻는다. 큰 공격을 그대로 맞으면 기세를 모두 잃는다.</p>
        <p><b>기세</b> 공격이 맞을 때마다 1(치명타는 2) 쌓인다. 3이 되면 결정타를 쓸 수 있다. 결정타는 피해가 크고 적의 막기를 뚫는다.</p>
        <p><b>스킬</b> 사용 횟수가 있고 휴식처 · 엘리트 · 시련 · 보스 뒤에 회복된다. 무구와 꼬리표(#)가 같은 스킬은 공명해서 더 강하다.</p>
        <p><b>성좌</b> 시작할 때 성좌 하나를 선택한다. 이득과 대가가 함께 있고, 그 성좌가 구역마다 시련을 건다.</p>
        <p><b>동료</b> 무덤에서 만난 전사가 함께 싸운다. 전투를 돕고, 당신이 쓰러질 때 한 번 대신 쓰러진다.</p>
        <p><b>끝</b> 쓰러지면 묘비가 남고 다음 전사가 그 무구를 발견한다. 플레이 방식에 따라 결말이 달라진다.</p></div>`:''}
    </div>`); };

  /* ── 한 판 화면 ── */
  let R=null,view='run',push=false,lastK='',rollK='',sub='',gain=null,dl=null,tipOn='';
  const V=()=>$('mdv');
  const brOf=b=>Array.isArray(b)?b:[b||{}];
  /* 효과 묶음 → 칩 [글, 빛깔(g 얻는 것 · b 잃는 것 · w 전투 · '' 그 밖)] */
  const fxL=e=>{ const L=[],a=(t,c)=>L.push([t,c||'']),s=(t,v,u)=>a(t+' '+sg(v)+(u||''),v>0?'g':'b'); if(!e) return L;
    if(e.hpp) s('체력',e.hpp,'%'); if(e.max) s('최대 체력',e.max); if(e.en) s('기력',e.en); if(e.w) s('가중치',e.w); if(e.ab) s(MD.AB[e.ab[0]][0],e.ab[1]); if(e.pot) s('물약',e.pot);
    if(e.up) a('무구 강화','g'); if(e.gear&&MD.GEAR[e.gear]) a("'"+MD.GEAR[e.gear].n+"'",'g'); if(e.rgear!=null) a(e.slot==='acc'?'장신구':e.slot==='wp'?'무구':'무구나 장신구','g');
    if(e.sk||e.rsk) a('스킬','g'); if(e.skup) a('스킬 강화','g'); if(e.refill) a('스킬 횟수 회복','g'); if(e.trait) a(MD.TRAIT[e.trait]?"특성 '"+MD.TRAIT[e.trait].n+"'":'특성',MD.TRAIT[e.trait]&&MD.TRAIT[e.trait].k==='good'?'g':''); if(e.wound) a('부상','b'); if(e.cure) a('부상 치료','g');
    if(e.co) a('동료 합류','g'); if(e.coLose||e.step) a('동료를 잃는다','b'); if(e.name) a('이름 조각','g'); if(e.bonus) a('다음 판정 +'+e.bonus,'g'); if(e.adv) a('다음 판정 유리','g');
    if(e.fight) a('전투'+(MD.MOB[e.fight]?' · '+MD.MOB[e.fight].n:e.fight==='elite'?' · 엘리트':''),'w'); if(e.reward!=null) a('보상','g'); if(e.shop) a('상점'); return L; };
  const chip=x=>h`<span class="${'md-ch '+x[1]}">${x[0]}</span>`;
  const fxChips=b=>{ const A=brOf(b),S=[],U=[]; for(const x of A) for(const c of fxL(x.e)) if(!S.includes(c[0])){ S.push(c[0]); U.push(c); } return h`${A.length>1?h`<span class="md-ch">결과가 갈린다</span>`:''}${U.length?U.map(chip):h`<span class="md-ch">변화 없음</span>`}`; };
  const fxRow=(lab,cls,b)=>h`<span class="${'md-fxr '+cls}"><i>${lab}</i><span class="md-chs">${fxChips(b)}</span></span>`;
  const oddsH=(p,adv)=>h`<b>${p+'%'}</b><i>${adv>0?'유리 ▲':adv<0?'불리 ▼':'성공 확률'}</i>`;
  const gearLine=(id,up)=>{ const g=MD.GEAR[id],E=[]; if(g.s==='wp') E.push('공격 피해 +'+(g.atk+(up|0)*N.upAtk)+' · '+MD.AB[g.ab][0]); const t=eLine(g.e); if(t) E.push(t); return E.join(' · '); };
  const gearCard=(id,up,cls)=>{ const g=MD.GEAR[id]; return h`<div class="${'md-gear g'+g.g+(cls?' '+cls:'')}"><b>${"'"+g.n+"'"+(up?' +'+up:'')}</b><em class="ae-tag">${g.s==='boon'?'가호':MD.GRADE[g.g]+'급'}</em><small>${gearLine(id,up)}</small>${(g.t||[]).length?h`<small class="md-tags">${g.t.map(t=>'#'+t).join(' ')}</small>`:''}<small class="md-lore">${g.d}</small></div>`; };
  const skLine=s=>{ const S=MD.SK[s.id]; return (S.t?'#'+S.t+' · ':'')+S.d+(s.up?' · 강화됨(피해와 회복 +25%)':''); };
  const wpNow=()=>"지금: '"+MD.GEAR[R.wp.id].n+"'"+(R.wp.up?' +'+R.wp.up:'')+' · 공격 피해 +'+(MD.GEAR[R.wp.id].atk+R.wp.up*N.upAtk);

  const planIc={intro:'book',war:'swords',fork:'swap',camp:'flame',eve:'star',boss:'skull'}, planN={intro:'사건',war:'전투',fork:'선택',camp:'휴식',eve:'시련',boss:'보스'};
  const nextInfo=fi=>{ const c=N.plan.indexOf('camp')+1,b=N.plan.indexOf('boss')+1; return [fi<c?'휴식처까지 '+(c-fi)+'층':fi===c?'휴식처':'',fi<b?'보스까지 '+(b-fi)+'층':'보스 층'].filter(Boolean).join(' · '); };
  const dlt=v=>v?h`<em class="${'md-dl '+(v<0?'no':'ok')}">${sg(v)}</em>`:'';
  const top=()=>{ const f=Math.max(1,R.floor),z=MD.zOf(f),fi=MD.fiOf(f),Z=MD.ZONE[z],fight=R.phase==='fight';
    return h`<header class="md-top" data-z="${z}"><div class="md-zn"><b>${R.floor?z+'구역 · '+Z.n:'전사의 무덤'}</b><small>${R.floor?fi+' / '+N.zf+'층(전체 '+R.floor+' / '+N.floors+')'+(R.wt?' · 난이도 '+R.wt:''):'입구'+(R.wt?' · 난이도 '+R.wt:'')}</small></div>
      <div class="md-pips" role="img" aria-label="${z+'구역 · '+fi+' / '+N.zf+'층 · '+nextInfo(fi)}">${N.plan.map((p,i)=>h`<i class="${(R.floor&&i+1<fi?'done':R.floor&&i+1===fi?'now':'')+' p-'+p}" title="${planN[p]}">${ic(planIc[p])}<small>${planN[p]}</small></i>`)}</div>
      <span class="md-zd" aria-hidden="true">${[1,2,3].map(i=>h`<i class="${i<z?'done':i===z?'now':''}"></i>`)}</span>
      <span class="md-tb"><button type="button" class="ghost md-sm" data-md="log" aria-pressed="${String(view==='log')}">${view==='log'?'돌아가기':'지난 글'}<kbd>L</kbd></button><button type="button" class="ghost md-sm" data-md="help" aria-pressed="${String(view==='help')}">${view==='help'?'돌아가기':'설명'}<kbd>H</kbd></button><button type="button" class="ghost md-sm" data-md="close">나가기</button></span>
      ${R.floor?h`<p class="md-next">${ic('flag')}<span>${nextInfo(fi)}</span></p>`:''}</header>
    <div class="md-strip"><span class="md-hpb"><i data-w="${Math.max(0,Math.min(100,100*R.hp/MD.maxHp(R)))}"></i><b>${'체력 '+Math.ceil(R.hp)+' / '+MD.maxHp(R)}</b>${fight&&dl?dlt(dl.me):''}</span>
      <span class="md-en" role="img" aria-label="${'기력 '+R.en+' / '+MD.maxEn(R)}"><small>기력</small>${Array.from({length:MD.maxEn(R)},(x,i)=>h`<i class="${i<R.en?'on':''}"></i>`)}</span><span class="md-w"><small>가중치</small><b>${R.w}</b></span><span class="md-w"><small>물약</small><b>${R.pot}</b></span>${R.names?h`<span class="md-w"><small>이름 조각</small><b>${R.names}</b></span>`:''}</div>`; };
  /* 지금 할 일 한 줄 · 처음 한 번만 뜨는 도움말 */
  const guide=()=>{ const p=R.phase,r=R.res,G={patron:['성좌 선택','한 판 내내 따라올 성좌 하나를 선택한다. 이득과 대가가 함께 온다.'],grave:['묘비','지난 전사가 남긴 것 가운데 하나를 선택한다.'],door:['경로 선택','다음에 들어갈 방을 선택한다.'],event:['사건','글을 읽고 선택지 하나를 고른다. 오른쪽 숫자가 성공 확률이다.'],
      result:r&&!r.done?['판정 실패','리롤 · 강행 · 결과 수락 가운데 하나를 선택한다.']:['결과','결과를 확인하고 다음으로 넘어간다.'],fight:['전투','적의 다음 행동을 보고 내 행동을 선택한다.'],reward:['보상','하나를 선택하거나 건너뛴다.'],swap:['교체','슬롯이 가득 찼다. 버릴 것을 선택한다.'],
      rest:['휴식처','할 일 하나를 선택한다.'],shop:['상점','가중치로 물건을 산다. 다 샀으면 떠난다.'],trial:['성좌의 시련','조건을 걸고 싸울지 선택한다.'],gate:R.gate&&R.gate.st==='boon'?['구역 클리어','위업 하나를 선택한다.']:['구역 클리어','탈출할지 더 내려갈지 선택한다.']}[p]; if(!G) return '';
    return h`<div class="md-guide"><b>${G[0]}</b><span>${G[1]}</span><kbd>숫자 키</kbd></div>`; };
  const TIPS={patron:'성좌마다 「얻는 것」과 「대가」가 있다. 대가는 빨간 글이다. 성좌는 구역마다 시련을 걸고, 해내면 보상을 준다.',door:'방마다 종류가 적혀 있다. 체력이 낮으면 간이 휴식처를, 여유가 있으면 엘리트 전투(보상이 좋다)를 고른다. 위의 진행 표시에서 휴식처 · 보스까지 남은 층을 확인한다.',
    event:'오른쪽 %가 성공 확률이다. 초록 칩은 얻는 것, 빨간 칩은 잃는 것이다. 확률이 아쉬우면 G를 눌러 기력으로 +2 한다. ◆ 표시는 조건이 맞아 열린 선택지다.',result:'실패해도 끝이 아니다. 기력 1로 리롤하거나, 1~2가 모자랐다면 체력을 내고 강행할 수 있다.',
    fight:'적의 다음 행동이 미리 보인다. 붉은 큰 공격은 방어로 받아낸다(기세 +1 · 다음 공격 +50%). 공격이 맞으면 기세가 쌓이고, 3이 되면 결정타(F)를 쓴다.',reward:'하나만 가져갈 수 있다. 마음에 드는 것이 없으면 건너뛰고 가중치를 받는다. 가중치는 상점에서 쓴다.',
    rest:'체력 회복 · 스킬 강화 · 부상 치료 가운데 하나만 할 수 있다. 다음 휴식처는 다음 구역에 있다.',shop:'가중치로 산다. 무구 강화는 여러 번 살 수 있다. 보스 전에 물약을 채워 두면 좋다.',trial:'시련을 받으면 조건을 지켜 이겨야 보상을 받는다. 조건을 어겨도 전투는 계속된다. 자신 없으면 시련 없이 싸워도 된다.',gate:'여기서 탈출하면 지금까지의 보상을 안전하게 받는다. 더 내려가다 쓰러지면 보상이 크게 줄어든다.'};
  const tipKey=()=>R.phase==='result'?(R.res&&!R.res.done?'result':''):R.phase;
  const tip=()=>{ const k=tipKey(); tipOn=''; if(!k||!TIPS[k]||M.tips.includes(k)) return ''; tipOn=k; return h`<aside class="md-tip"><b>도움말</b><span>${TIPS[k]}</span><button type="button" class="ghost md-sm" data-md="tipx">확인</button></aside>`; };
  const tipSeen=()=>{ if(tipOn&&!M.tips.includes(tipOn)){ M.tips.push(tipOn); } tipOn=''; };
  const trialNow=F=>{ const T=MD.PATRON[R.pt]&&MD.PATRON[R.pt].tr; if(!T) return ''; const t=F.t-1,c=T.c;
    return c==='turns'?'지금 '+F.t+'턴째 / '+T.v+'턴':c==='lost'?'잃은 체력 '+F.lost+' / '+Math.floor(MD.maxHp(R)*T.v/100):c==='nodef'?(F.def?'이미 방어했다':'지키는 중'):c==='nosk'?(F.sku?'이미 스킬을 썼다':'지키는 중'):c==='nobig'?(F.big?'이미 맞았다':'지키는 중'):c==='nopot'?(F.potu?'이미 물약을 썼다':'지키는 중'):c==='long'?'지금 '+t+'턴 버팀 / '+T.v+'턴 넘게':c==='crit'?'치명타 '+F.crits+' / '+T.v:''; };
  const sheet=()=>{ const P=MD.passive(R),pt=MD.PATRON[R.pt],co=R.co&&MD.CO[R.co.id],W=MD.wounds(R),G=R.trs.filter(t=>!W.includes(t));
    return h`<aside class="md-sheet"><h3 class="md-me">${sprTag(R.o)}<span>${MD.ORIGIN[R.o].n.replace('시작 : ','')}</span></h3>
      <div class="md-abs">${MD.ABK.map(a=>abChip(a,R.ab[a]))}</div>
      ${MD.ABK.filter(a=>MD.mod(R.ab[a])>=2).map(a=>h`<p class="md-trait" data-a="${a}"><b>${'('+MD.AB[a][0]+'+'+MD.mod(R.ab[a])+') '+MD.AB[a][1]}</b><small>${MD.AB[a][2]}</small></p>`)}
      ${R.bonus?h`<p class="md-note ok">${'다음 판정 +'+R.bonus}</p>`:''}${R.nadv?h`<p class="md-note ok">다음 판정을 유리하게 굴린다</p>`:''}${R.en<=0?h`<p class="md-note no">기력이 바닥났다 · 모든 판정 -1</p>`:''}
      ${pt?h`<h4>성좌의 주시</h4><p class="${'md-trial md-ptc'+(R.trOk?' ok':'')}">${sprTag('pt_'+R.pt,'pt')}<b>${pt.by+' · '+pt.n}</b><small>${pt.d}</small><small class="no">${'대가 · '+pt.cost}</small><small>${"시련 '"+pt.tr.n+"' · "+pt.tr.d+(R.trOk?' · 통과한 시련 '+R.trOk:'')}</small></p>`:''}
      ${co?h`<h4>동료</h4><p class="md-co">${sprTag('co_'+R.co.id)||sprTag(R.co.id)}<span><b>${co.n}</b><small>${co.pd}</small><small>${'지원 · '+co.as.n+' · '+co.as.d}</small></span></p>`:''}
      ${W.length?h`<h4>부상 <small>${W.length+' / '+N.woundMax}</small></h4>${W.map(t=>h`<p class="md-note no"><b>${MD.TRAIT[t].n}</b> ${MD.TRAIT[t].d}</p>`)}`:''}
      ${G.length?h`<h4>특성</h4>${G.map(t=>h`<p class="md-note"><b>${MD.TRAIT[t].n}</b> ${MD.TRAIT[t].d}</p>`)}`:''}
      <h4>무구 <small>${'장신구 '+R.acc.length+' / '+R.accMax}</small></h4>${gearCard(R.wp.id,R.wp.up)}${R.acc.map(id=>gearCard(id,0))}${R.boon.map(id=>gearCard(id,0))}
      <h4>스킬 <small>${R.sk.length+' / '+R.skMax}</small></h4>${R.sk.map(s=>h`<div class="${'md-skl'+(s.n<=0?' off':'')+(s.up?' up':'')}"><b>${MD.SK[s.id].n+(s.up?' +':'')}</b><em>${s.n+' / '+MD.skU(s)}</em><small>${skLine(s)}</small></div>`)}
      <p class="md-foot">${'처치 '+R.kills+' · 판정 '+R.chkOk+' / '+R.chk+(P.dr?' · 받는 피해 '+sg(-P.dr)+'%':'')+(P.dmg?' · 주는 피해 '+sg(P.dmg)+'%':'')+' · 점수 '+MD.score(R)}</p></aside>`; };
  const optB=(i,label,sub1,o)=>{ o=o||{}; return h`<button type="button" class="${'md-opt'+(o.ab||o.tag?' tg':'')+(o.cls?' '+o.cls:'')}" data-md="${o.act||'opt'}" data-i="${i}"${o.k?raw(' data-k="'+UI.esc(o.k)+'"'):''}${o.ab?raw(' data-a="'+o.ab+'"'):''}${o.off?raw(' disabled'):''}>${o.ab?h`<i class="md-abt" data-a="${o.ab}">${MD.AB[o.ab][0]}</i>`:o.tag?h`<i class="md-abt">${o.tag}</i>`:''}<span><b>${label}</b>${sub1?h`<small>${sub1}</small>`:''}${o.sub2?h`<small class="${o.c2||''}">${o.sub2}</small>`:''}${o.rows||''}</span>${o.right?h`<em class="${o.rc||''}">${o.right}</em>`:''}</button>`; };
  const die=(n,c)=>h`<i class="${'md-die'+(c?' '+c:'')}">${n}</i>`;
  /* 글: 줄바꿈 = 문단 · '이름'은 굵게 · 「말」은 빛깔을 달리 · ' … ' 한 줄은 성좌 알림 */
  const rich=t=>String(t).split(/('[^'\n]{1,30}'|「[^」\n]*」)/).map(x=>x.length>2&&x[0]==="'"&&x[x.length-1]==="'"?h`<b class="md-k">${x}</b>`:x[0]==='「'?h`<span class="md-q">${x}</span>`:x);
  const paras=t=>String(t).split(/\n+/).map(s=>s.trim()).filter(Boolean).map(s=>/^' .+ '$/.test(s)?h`<p class="md-sys">${s}</p>`:h`<p>${rich(s)}</p>`);
  const pct=p=>p>=70?'hi':p>=45?'mid':'lo';
  const pushB=(label,hint)=>h`<button type="button" class="${'md-push'+(push&&R.en>0?' on':'')}" data-md="push" aria-pressed="${String(push&&R.en>0)}"${R.en<=0?raw(' disabled'):''}><b>${label}</b><small>${R.en>0?(push?'켜짐 · ':'')+'남은 기력 '+R.en+' · '+hint:'기력이 없다'}</small><kbd>G</kbd></button>`;
  const doorB=(d,i)=>{ const I=MD.doorInfo(R,d); if(!I) return '';
    if(I.k==='ev') return optB(i,I.n,I.open?'방 안이 보인다':'어떤 사건인지는 들어가 봐야 안다',{act:'door',tag:MD.KIND[I.kind]||'사건'});
    if(I.k==='nook') return optB(i,'간이 휴식처','',{act:'door',tag:'휴식',cls:'safe',rows:h`<span class="md-fxr"><i>택 1</i><span class="md-chs">${[['체력 +'+N.rest.nook+'%','g'],['스킬 횟수 +1','g'],['부상 치료','g']].map(chip)}</span></span>`});
    if(I.k==='trial') return optB(i,'성좌의 시련',(I.mob?I.mob+' · ':'')+'강한 적과의 전투 · 조건을 지켜 이기면 성좌가 보상을 준다',{act:'door',tag:'시련',cls:'gold'});
    if(I.k==='q') return optB(i,'미지의 방','보물일 수도, 사건일 수도, 기습일 수도 있다',{act:'door',tag:'?'});
    if(I.k==='tre') return optB(i,'보물 방','',{act:'door',tag:'보상',cls:'safe',rows:h`<span class="md-fxr"><i>확정</i><span class="md-chs">${chip(['보상 하나','g'])}</span></span>`});
    const el=I.k==='elite'; return optB(i,I.n||(el?'정체 모를 강한 적':'정체 모를 적'),(I.amb?'숨어서 기다린다(기습) · ':'')+(I.talk?'설득이 통할 수도 있다':''),{act:'door',tag:el?'엘리트':'전투',cls:el?'warn':'',rows:h`<span class="md-fxr"><i>승리</i><span class="md-chs">${(el?[['좋은 보상','g'],['가중치','g'],['스킬 횟수 회복','g'],['강한 적','b']]:[['보상','g'],['가중치','g']]).map(chip)}</span></span>`}); };
  const scene=()=>{ const p=R.phase;
    if(p==='patron'){ return h`<section class="md-sc"><h2>성좌의 주시<em class="ae-tag">하나를 선택</em></h2><p class="md-sys">' 성좌 몇이 이방인을 내려다봅니다. '</p><div class="md-txt"><p>무덤의 입구에서 시선이 느껴진다. 기억될 수 없는 자를 굳이 지켜보려는 것들이다.</p><p>누구의 주시를 받을지는 이방인이 정한다.</p></div>
      <div class="md-opts">${R.pts.map((id,i)=>{ const T=MD.PATRON[id]; return optB(i,T.by,'',{act:'patron',cls:'gold',tag:T.ab.map(a=>MD.AB[a][0]).join('·'),rows:h`<span class="md-fxr ok"><i>이득</i><span class="md-chs"><span class="md-ch g">${T.d}</span></span></span><span class="md-fxr no"><i>대가</i><span class="md-chs"><span class="md-ch b">${T.cost}</span></span></span><span class="md-fxr"><i>시련</i><span class="md-chs"><span class="md-ch">${"'"+T.tr.n+"' · "+T.tr.d}</span></span></span>`}); })}</div></section>`; }
    if(p==='grave'){ const g=R.gv[R.gi]; return h`<section class="md-sc"><h2>누군가의 묘비</h2><div class="md-stone"><b>${MD.ORIGIN[g.o].n.replace('시작 : ','')}</b><small>${MD.epitaph({o:g.o,f:g.f,by:g.by,g:g.g,s:g.s})}</small></div><div class="md-txt"><p>지난 전사가 여기 묻혔다. 흙은 아직 덜 굳었다.</p><p>쓰던 것이 묘비 밑에 그대로 있다.</p></div>
      <div class="md-opts">${optB(0,'유품을 잇는다',"'"+MD.GEAR[g.g].n+"'"+(g.up>1?' +'+(g.up-1):'')+' · '+gearLine(g.g,Math.max(0,g.up-1)),{act:'grave',k:'take',sub2:wpNow()+' → 교체된다'})}${optB(1,'묘비 밑의 가중치를 거둔다','',{act:'grave',k:'w',rows:h`<span class="md-fxr"><span class="md-chs">${chip(['가중치 +'+N.grave.w,'g'])}</span></span>`})}${optB(2,'묵념한다','',{act:'grave',k:'pray',rows:h`<span class="md-fxr"><span class="md-chs">${[['기력 +1','g'],['다음 판정 +1','g']].map(chip)}</span></span>`})}</div></section>`; }
    if(p==='door'){ const fi=MD.fiOf(R.floor); return h`<section class="md-sc"><h2>${R.floor+'층 · '+(fi===7?'보스 직전':'경로 선택')}</h2><div class="md-txt"><p>${fi===7?'보스의 방이 바로 밑이다. 내려가기 전에 무엇을 할지 정한다.':R.doors.length>1?'길이 갈린다. 들어갈 방 하나를 고른다.':'길은 하나다.'}</p></div><div class="md-opts">${R.doors.map(doorB)}</div></section>`; }
    if(p==='event'){ const e=MD.EV[R.ev],OL=MD.optList(R); return h`<section class="md-sc"><h2>${e.n}<em class="ae-tag">${MD.KIND[e.k]||'사건'}</em></h2><div class="md-txt">${paras(MD.fmt(R,e.t))}</div>
      <div class="md-opts">${OL.map(x=>{ const o=x.o,i=x.i,no=x.no,cost=o.need?[o.need.w?'가중치 -'+o.need.w:'',o.need.pot?'물약 -1':'',o.need.en?'기력 -'+o.need.en:''].filter(Boolean):[],cls=x.sp&&!no?'sp':'',cs=cost.length?h`<span class="md-fxr"><i>비용</i><span class="md-chs">${cost.map(c=>chip([c,'b']))}</span></span>`:'';
        if(no) return optB(i,o.l,no,{ab:o.chk?o.chk[0]:'',off:true});
        if(o.chk){ const od=MD.odds(R,o.chk[0],o.chk[1],push&&R.en>0,o); return optB(i,o.l,'',{ab:o.chk[0],cls,right:oddsH(od.p,od.adv),rc:pct(od.p)+' md-odds',rows:h`${cs}${fxRow('성공','ok',o.ok)}${fxRow('실패','no',o.no)}`}); }
        return optB(i,o.l,'',{cls,right:'확정',rc:'sure',rows:h`${cs}${fxRow('결과','',{e:o.e})}`}); })}</div>
      ${OL.some(x=>x.o.chk&&!x.no)?pushB('기력 1을 써서 판정 +'+N.push,'켜 둔 채 판정 선택지를 고르면 사용한다'):''}</section>`; }
    if(p==='result'){ const e=MD.EV[R.ev],r=R.res,o=e.o[r.i],fc=MD.canForce(R),rr=MD.canReroll(R),od=o.chk&&!r.done?MD.odds(R,o.chk[0],o.chk[1],r.push,o).p:0; return h`<section class="md-sc"><h2>${e.n}<em class="ae-tag">${MD.KIND[e.k]||'사건'}</em></h2><p class="md-picked">${'▸ '+o.l}</p>
      ${o.chk?h`<div class="${'md-roll '+(r.ok?'ok':'no')+(rollK?' go':'')}" data-a="${r.ab}"><span class="md-dice">${die(r.d[0])}${die(r.d[1])}${r.adv?die(r.x,'x'):''}</span><span class="md-eq">${(r.m>=0?'+ ':'- ')+Math.abs(r.m)+' = '}<b>${r.tot}</b><small>${'목표 '+r.dc+' 이상 · '+MD.AB[r.ab][0]+' 판정'+(r.adv>0?' · 유리(높은 둘)':r.adv<0?' · 불리(낮은 둘)':'')+(r.push?' · 기력 +'+N.push:'')+(r.re?' · 리롤함':'')}</small></span><strong>${r.crit?'대성공':r.fum?'대실패':r.forced?'강행 성공':r.ok?'성공':'실패'}</strong></div>`:''}
      ${r.done?h`<div class="md-txt md-res">${paras(r.t)}</div>${r.fx&&r.fx.length?h`<p class="md-fx"><i>변화</i>${r.fx.map(x=>h`<span class="${/-\d|부상 '|떠난다|걸음이 된다|잃|빼앗/.test(x)&&!/회복/.test(x)?'no':'ok'}">${x}</span>`)}</p>`:''}<div class="md-go"><button type="button" class="go" data-md="cont">${R.after&&R.after.k==='fight'?'전투 시작':'다음'}<kbd>Enter</kbd></button></div>`
        :h`<div class="md-txt"><p>${r.short?r.short+'이 모자랐다. 아직 결과를 받아들이지 않았다.':'아직 결과를 받아들이지 않았다.'}</p></div><div class="md-opts">${rr?optB(0,'리롤','기력 1을 쓰고 주사위를 다시 굴린다 · 남은 기력 '+R.en,{act:'reroll',right:oddsH(od,0),rc:pct(od)+' md-odds'}):''}${fc?optB(1,'강행','체력 '+fc+MD.josa(String(fc),'을/를')+' 내고 성공으로 바꾼다',{act:'force',cls:'gold',right:'성공',rc:'hi',rows:fxRow('성공','ok',o.ok)}):''}${optB(2,'결과를 받아들인다','',{act:'accept',rows:fxRow('실패','no',o.no)})}</div>`}</section>`; }
    if(p==='fight'){ const F=R.F,m=MD.MOB[F.m],it=MD.intent(R),big=['heavy','burst','tread','shatter'].includes(it.k),T=R.tr&&R.tr.on&&F.k==='trial'?MD.PATRON[R.pt]&&MD.PATRON[R.pt].tr:null,co=R.co&&MD.CO[R.co.id],ps=push&&R.en>0,nph=m.pat3?3:m.pat2?2:1,mo=F.mo|0,MX=N.mo.max,full=mo>=MX,ln=Math.min(F.log.length,F.ln|0);
      const half=it.k==='shatter'?it.d:Math.max(1,Math.round(it.one*.5))*it.n,can=big&&it.k!=='shatter';
      const note={hit:'',heavy:'방어하거나 막는 스킬로 받아내면 기세 +1 · 다음 공격 +'+N.mo.ctr+'%',burst:'방어하거나 막는 스킬로 받아내면 기세 +1 · 다음 공격 +'+N.mo.ctr+'%',guard:'이번 턴 적이 받는 피해 절반 · 혼신의 일격 · 결정타는 뚫는다',wait:'다음 턴에 큰 공격이 온다 · 지금이 공격할 기회다',curse:'맞으면 기력 -1',shatter:'방어로는 못 줄인다 · 완전히 막는 스킬만 통한다',bind:'맞으면 두 턴 동안 스킬을 못 쓴다',heal:'적이 체력을 회복한다',rage:'맞을 때마다 적이 강해진다',steal:'가중치를 빼앗는다(이기면 되찾는다)',drain:'준 피해만큼 적이 회복한다',tread:co?'방어하지 않으면 동료가 쓰러진다':'방어로 받아내면 기세 +1 · 다음 공격 +'+N.mo.ctr+'%'}[it.k]||'';
      const st=[F.stun>0?['기절','g']:0,F.weak>0?['적 피해 -30%','g']:0,F.vuln>0?['적이 받는 피해 +30%','g']:0,F.dotT>0?['출혈 '+F.dotT+'턴','g']:0,F.emp?['다음 내 공격 +'+F.emp+'%','g']:0,F.sure?['다음 공격 치명타','g']:0,F.ward>0?['보호 '+F.ward+'턴','g']:0,F.bind>0?['스킬 봉인 '+F.bind+'턴','b']:0,F.rage?['분노 '+F.rage,'b']:0,F.rev?['한 번 부활','b']:0].filter(Boolean);
      return h`<section class="md-sc md-fight"><div class="${'md-mob'+(F.k==='boss'?' boss':F.k!=='fight'?' elite':'')}"><i class="md-mobi">${sprOf(F.m)?sprTag(F.m):ic(F.k==='boss'?'skull':'swords')}</i><div><b>${m.n}</b><em class="ae-tag">${F.k==='boss'?'보스'+(nph>1?' · '+F.ph+' / '+nph+'페이즈':''):F.k==='trial'?'위업 재현':MD.KIND[F.k]}</em><span class="md-hpb foe"><i data-w="${Math.max(0,100*F.hp/F.max)}"></i><b>${Math.ceil(F.hp)+' / '+F.max}</b>${dl?dlt(dl.foe):''}</span>
          ${st.length?h`<small class="md-st">${st.map(chip)}</small>`:''}</div></div>
        <div class="${'md-intent'+(big?' big':it.k==='wait'?' wait':'')}"><small>${F.t+'턴 · 적의 다음 행동'}</small><b>${it.stun?'움직이지 못한다':it.t}</b><em>${it.stun?'기절 · 이번 턴은 맞지 않는다':MD.IK[it.k]+(it.d?' · 피해 '+(it.known?(it.n>1?it.one+' × '+it.n:it.d):'?'):'')}</em>${!it.stun&&it.d&&it.known?h`<strong class="md-idm">${'-'+it.d}${it.k!=='shatter'?h`<i>${'방어 시 -'+half}</i>`:''}</strong>`:''}${!it.stun&&note?h`<span class="md-hint">${(can?'▶ ':'')+note}</span>`:''}</div>
        ${T?h`<p class="md-trial"><b>${MD.PATRON[R.pt].by+"의 시련 '"+T.n+"'"}</b><small>${T.d+' · '+trialNow(F)}</small></p>`:''}
        <ol class="md-flog">${F.log.length?F.log.slice(-7).map((l,i,A)=>h`<li class="${'l-'+l[0]+(i>=A.length-ln?' new':'')}">${l[1]}</li>`):h`<li class="l-m new">${m.d||''}</li>`}</ol>
        <div class="${'md-mo'+(full?' full':'')}" role="img" aria-label="${'기세 '+mo+' / '+MX}"><small>기세</small>${Array.from({length:MX},(x,i)=>h`<i class="${i<mo?'on':''}"></i>`)}<span>${full?'가득 찼다 · 결정타를 쓸 수 있다':'공격이 맞으면 +1 · 큰 공격을 받아내면 +1 · 가득 차면 결정타'}</span></div>
        <div class="md-opts md-acts">${optB(0,ps?'혼신의 일격':'공격','치명타 '+MD.critP(R)+'%(주사위 합 '+MD.critAt(R)+' 이상 · 피해 ×'+N.crit+')'+(ps?' · 기력 -1 · 막기를 뚫는다':''),{act:'act',k:'atk',cls:ps?'gold':'',right:h`<b>${MD.atkDmg(R,ps?'push':'')}</b><i>예상 피해</i>`,rc:'md-odds dm'})}${optB(1,'방어',can?'받아낸다 · 기세 +1 · 다음 공격 +'+N.mo.ctr+'%':'받는 피해 절반 · 기력 +1',{act:'act',k:'def',cls:can?'rec':'',right:can?'추천':'',rc:'rcm'})}
          ${optB(0,'결정타',full?'막기를 뚫는다 · 기세를 모두 쓴다':'기세가 가득 차면 쓸 수 있다',{act:'act',k:'fin',off:!full,cls:full?'gold fin':'',right:full?h`<b>${MD.atkDmg(R,'fin')}</b><i>예상 피해</i>`:mo+' / '+MX,rc:full?'md-odds dm':''})}
          ${R.sk.map((s,i)=>{ const S=MD.SK[s.id],no=MD.skillNo(R,i),d=MD.skDmg(R,i),rc=big&&S.e.block&&!no; return optB(i,S.n+(s.up?' +':''),(d?'예상 피해 '+d+' · ':'')+skLine(s)+(MD.reso(R,S)>1?' · 공명 +'+N.reso+'%':''),{act:'act',k:'sk',off:!!no,right:F.bind>0?'봉인':(rc?'추천 · ':'')+s.n+' / '+MD.skU(s),rc:rc?'rcm':'',cls:rc?'rec':''}); })}
          ${optB(0,'물약','체력 +'+(N.pot.heal+MD.passive(R).potUp)+'%',{act:'act',k:'pot',off:R.pot<=0,right:'남은 '+R.pot})}
          ${co?optB(0,co.n+' · '+co.as.n,co.as.d+' · 턴을 쓰지 않는다',{act:'act',k:'co',off:F.cu<=0,right:'남은 '+F.cu,cls:'sp'}):''}
          ${MD.canTalk(R)?optB(0,'설득','성공하면 전투 없이 끝난다 · 실패하면 그대로 맞는다',{act:'act',k:'talk',ab:'cha',right:oddsH(MD.odds(R,'cha',MD.talkDc(R)).p,0),rc:pct(MD.odds(R,'cha',MD.talkDc(R)).p)+' md-odds'}):''}
          ${MD.canFlee(R)?optB(0,'도주','보상 없이 벗어난다 · 실패하면 그대로 맞는다',{act:'act',k:'flee',ab:'agi',right:oddsH(MD.odds(R,'agi',N.flee[F.k]-MD.passive(R).flee).p,0),rc:pct(MD.odds(R,'agi',N.flee[F.k]-MD.passive(R).flee).p)+' md-odds'}):''}</div>
        ${pushB('기력 1을 써서 혼신의 일격','공격 피해 ×'+N.heavy+' · 적의 막기를 뚫는다')}</section>`; }
    if(p==='reward'){ const np=MD.passive(R).noskip; return h`<section class="md-sc"><h2>보상<em class="ae-tag">하나를 선택</em></h2><div class="md-opts">${R.opts.map((o,i)=>{
        if(o.t==='ab'){ const v=Math.min(N.abMax,R.ab[o.k]+N.abUp); return optB(i,MD.AB[o.k][0]+' +'+N.abUp,MD.abText(R,o.k)+' → '+v+'('+sg(MD.mod(v))+')',{act:'take',ab:o.k}); }
        if(o.t==='trait') return optB(i,"'"+MD.TRAIT[o.id].n+"'",MD.TRAIT[o.id].d,{act:'take',tag:'특성',cls:'sp'});
        if(o.t==='skup'){ const s=R.sk[o.i]; return optB(i,"'"+MD.SK[s.id].n+"' 강화",'횟수 +1 · 피해와 회복 +25%',{act:'take',tag:'강화'}); }
        if(o.t==='sk') return optB(i,"'"+MD.SK[o.id].n+"'",MD.SK[o.id].u+'회 · '+skLine({id:o.id})+(MD.reso(R,MD.SK[o.id])>1?' · 지금 무구와 공명한다':''),{act:'take',tag:'스킬',sub2:'스킬 슬롯 '+R.sk.length+' / '+R.skMax+(R.sk.length>=R.skMax?' · 하나를 교체해야 한다':'')});
        const g=MD.GEAR[o.id]; return optB(i,"'"+g.n+"'",gearLine(o.id,0)+((g.t||[]).length?' · '+g.t.map(t=>'#'+t).join(' '):''),{act:'take',tag:MD.GRADE[g.g]+'급 '+(g.s==='wp'?'무구':'장신구'),cls:'g'+g.g,sub2:g.s==='wp'?wpNow()+' → 교체된다(강화는 사라진다)':'장신구 슬롯 '+R.acc.length+' / '+R.accMax+(R.acc.length>=R.accMax?' · 하나를 교체해야 한다':'')}); })}
        ${optB(-1,'건너뛴다',np?'가중치를 받지 못한다(성좌의 대가)':'가중치 +'+N.skip,{act:'take',cls:'dim'})}</div>
        ${R.rr?'':h`<button type="button" class="md-push" data-md="rrw"${R.en<=0?raw(' disabled'):''}><b>보상 리롤</b><small>${R.en>0?'기력 -1 · 보상 목록을 새로 뽑는다 · 한 번만':'기력이 없다'}</small></button>`}</section>`; }
    if(p==='swap'){ const q=R.pend[0];
      if(q.t==='wp') return h`<section class="md-sc"><h2>무구 발견<em class="ae-tag">교체할지 선택</em></h2><div class="md-new">${gearCard(q.id,q.up|0)}</div><div class="md-opts">${optB(0,'교체한다',wpNow()+' → 버린다',{act:'swap'})}${optB(-1,'두고 간다','가중치 +'+N.skip,{act:'swap',cls:'dim'})}</div></section>`;
      const sk=q.t==='sk'; return h`<section class="md-sc"><h2>${sk?'스킬 슬롯이 가득 찼다':'장신구 슬롯이 가득 찼다'}<em class="ae-tag">버릴 것을 선택</em></h2><div class="md-new">${sk?h`<div class="md-skl"><b>${MD.SK[q.id].n}</b><em>${MD.SK[q.id].u+'회'}</em><small>${skLine({id:q.id})}</small></div>`:gearCard(q.id,0)}</div>
      <div class="md-opts">${(sk?R.sk:R.acc).map((s,i)=>sk?optB(i,"'"+MD.SK[s.id].n+"'"+MD.josa(MD.SK[s.id].n,'을/를')+' 잊는다',skLine(s),{act:'swap',right:s.n+' / '+MD.skU(s)}):optB(i,"'"+MD.GEAR[s].n+"'"+MD.josa(MD.GEAR[s].n,'을/를')+' 내려놓는다',gearLine(s,0),{act:'swap'}))}${optB(-1,'새것을 포기한다','가중치 +'+N.skip,{act:'swap',cls:'dim'})}</div></section>`; }
    if(p==='rest'){ const c=R.rest&&R.rest.camp,L=MD.restList(R);
      if(sub==='recall') return h`<section class="md-sc"><h2>스킬 강화<em class="ae-tag">강화할 스킬을 선택</em></h2><div class="md-opts">${R.sk.map((s,i)=>optB(i,"'"+MD.SK[s.id].n+"'",s.up?'이미 강화했다':skLine(s)+' → 횟수 +1 · 피해와 회복 +25%',{act:'rest',k:'recall',off:!!s.up,right:s.n+' / '+MD.skU(s)}))}${optB(-1,'돌아간다','',{act:'sub',cls:'dim'})}</div></section>`;
      return h`<section class="md-sc"><h2>${c?'휴식처':'간이 휴식처'}<em class="ae-tag">하나를 선택</em></h2><div class="md-txt">${paras(c?'누군가 피우다 간 불이 아직 살아 있다. 무덤에서 불을 피우는 것은 산 사람뿐이다.\n불 건너편에 상인의 좌판이 보인다. 쉬고 나면 들를 수 있다.':'무너진 묘실 구석에 바람이 들지 않는 자리가 있다. 잠깐 앉을 만하다.')}</div>
      <div class="md-opts">${L.map((o,i)=>optB(i,o.n,o.no||o.d,{act:o.pick?'sub':'rest',k:o.pick?'recall':o.a,off:!!o.no}))}</div></section>`; }
    if(p==='shop'){ return h`<section class="md-sc"><h2>상점<em class="ae-tag">${'가진 가중치 '+R.w}</em></h2><div class="md-txt">${paras('「어서오세요, 손님.」\n좌판은 불 옆에 펼쳐져 있다. 값은 가중치로 받는다.')}</div><div class="md-opts">${R.shop.map((it,i)=>{ const pr=MD.priceOf(R,it),no=MD.buyNo(R,it),right=it.sold?'구매 완료':'가중치 '+pr,O={act:'buy',off:!!no,right,rc:no?'':'hi'};
        if(it.t==='pot') return optB(i,'물약',no&&!it.sold&&R.w>=pr?no:'전투에서 체력 +'+N.pot.heal+'% · 가진 것 '+R.pot+' / '+N.pot.max,O);
        if(it.t==='en') return optB(i,'기력을 채운다',no&&!it.sold&&R.w>=pr?no:'기력 '+R.en+' → '+MD.maxEn(R),O);
        if(it.t==='forge') return optB(i,'무구 강화',R.wp.up>=N.upMax?'더 강화할 수 없다':"'"+MD.GEAR[R.wp.id].n+"' 공격 피해 +"+N.upAtk+' · 강화 +'+R.wp.up+' → +'+(R.wp.up+1)+' · 여러 번 살 수 있다',Object.assign(O,{tag:'강화'}));
        if(it.t==='cure') return optB(i,'부상 치료',MD.wounds(R).length?"부상 '"+MD.TRAIT[MD.wounds(R)[0]].n+"'"+MD.josa(MD.TRAIT[MD.wounds(R)[0]].n,'이/가')+' 회복된다':'부상이 없다',Object.assign(O,{tag:'치료'}));
        if(it.t==='ab') return optB(i,MD.AB[it.k][0]+' +'+N.abUp,MD.abText(R,it.k),Object.assign(O,{ab:it.k}));
        if(it.t==='sk') return optB(i,"'"+MD.SK[it.id].n+"'",MD.SK[it.id].u+'회 · '+skLine({id:it.id}),Object.assign(O,{tag:'스킬'}));
        const g=MD.GEAR[it.id]; return optB(i,"'"+g.n+"'",gearLine(it.id,0)+((g.t||[]).length?' · '+g.t.map(t=>'#'+t).join(' '):''),Object.assign(O,{tag:MD.GRADE[g.g]+'급 '+(g.s==='wp'?'무구':'장신구'),cls:'g'+g.g,sub2:g.s==='wp'?'사면 지금 무구와 교체된다(강화는 사라진다)':''})); })}</div>
      <div class="md-go"><button type="button" class="go" data-md="leave">상점을 떠난다<kbd>Enter</kbd></button></div></section>`; }
    if(p==='trial'){ const pt=MD.PATRON[R.pt],T=pt&&pt.tr,m=MD.MOB[R.tr.mob],n=R.trOk+1,gift=!pt?'':n===1&&MD.GEAR[pt.gift]?(MD.GEAR[pt.gift].s==='boon'?'가호':'무구')+" '"+MD.GEAR[pt.gift].n+"' · "+gearLine(pt.gift,0):n<=2?MD.AB[pt.ab[0]][0]+' +2 · 최대 체력 +40':'전설급 무구 · 최대 체력 +30';
      return h`<section class="md-sc"><h2>위업 재현<em class="ae-tag">성좌의 시련</em></h2>${pt?h`<p class="md-sys">${"' "+pt.by+MD.josa(pt.by,'이/가')+" 이방인에게 위업 재현의 시련을 부과합니다. '"}</p>`:''}
      <div class="md-txt">${paras(m.d||'')}</div>${T?h`<div class="md-trialc"><b>${"위업 재현의 시련 '"+T.n+"'"}</b><p>${'조건 : '+T.d}</p><p>${'보상 : '+gift}</p><p class="no">실패하면 기력 -2. 조건을 어겨도 전투는 이어진다.</p></div>`:''}
      <div class="md-opts">${optB(0,'시련을 받는다',m.n+MD.josa(m.n,'과/와')+'의 전투 · 조건을 지켜 승리한다',{act:'trial',k:'1',cls:'gold',off:!T})}${optB(1,'시련 없이 싸운다','전투는 피할 수 없다 · 조건도 성좌의 보상도 없다',{act:'trial',k:'0',cls:'dim'})}</div></section>`; }
    if(p==='gate'){ const z=MD.zOf(R.floor),Z=MD.ZONE[z];
      if(R.gate.st==='boon') return h`<section class="md-sc"><h2>${Z.n+'의 끝'}<em class="ae-tag">위업 하나를 선택</em></h2><div class="md-txt"><p>보스가 쓰러진 자리에 묻혀 있던 위업이 드러난다. 가져갈 수 있는 것은 하나다.</p></div><div class="md-opts">${R.gate.opts.map((k,i)=>optB(i,MD.GATE[k].n,MD.GATE[k].d,{act:'gate',cls:'gold'}))}</div></section>`;
      const now=MD.payout(Object.assign({},R,{out:z})).coin,Zn=MD.ZONE[z+1];
      return h`<section class="md-sc"><h2>${Z.n+'의 끝'}<em class="ae-tag">탈출 / 계속</em></h2><div class="md-txt">${paras(Z.out||'')}</div>
        <div class="md-opts">${optB(0,'더 내려간다',Zn?Zn.n+' · '+Zn.d:'',{act:'way',k:'1',cls:'warn',sub2:'쓰러지면 층 보상이 '+Math.round(N.pay.die*100)+'%로 줄고 탈출 보상은 없다',c2:'no'})}${optB(1,'탈출한다','살아서 무덤을 나선다 · 지금 나가면 코인 +'+now,{act:'way',k:'0',cls:'safe',sub2:'이번 판은 여기서 끝난다'})}</div></section>`; }
    return ''; };
  const endHtml=()=>{ const g=MD.mkGrave(R),P=R.pay||MD.payout(R),E=MD.END[R.end],alive=R.done||R.out,F=gain?gain.feats:[];
    return h`<section class="md-end"><div class="${'md-stone big'+(R.done?' c':R.out?' o':'')}"><small>${R.done?'클리어':R.out?'탈출':'여기 잠들다'}</small><b>${MD.ORIGIN[R.o].n.replace('시작 : ','')}</b><em>${E?E.n:R.floor+'층'}</em><p>${MD.epitaph(g)}</p></div>
      ${E?h`<div class="md-txt md-endt">${E.t.map(t=>paras(MD.fmt(R,t)))}</div>`:''}
      <div class="md-sum"><span><b>${R.done?N.floors:R.floor}</b><small>층</small></span><span><b>${R.kills}</b><small>처치</small></span><span><b>${R.chkOk+' / '+R.chk}</b><small>판정 성공</small></span><span><b>${R.trOk}</b><small>성좌의 시련</small></span><span><b>${MD.score(R)}</b><small>${gain&&gain.rec?'점수 · 새 기록':'점수'}</small></span></div>
      <ul class="md-pay">${P.parts.map(x=>h`<li><span>${x[0]}</span><b>${'+'+x[1]}</b></li>`)}${F.map(id=>h`<li class="f"><span>${'업적 · '+MD.FEAT[id].n}</span><b>${'+'+N.pay.feat}</b></li>`)}<li class="t"><span>받은 코인</span><b>${'+'+(P.coin+F.length*N.pay.feat)}</b></li></ul>
      ${F.length?h`<ul class="md-feats">${F.map(id=>h`<li class="on"><b>${MD.FEAT[id].n}</b><small>${MD.FEAT[id].d}</small><em>새 업적</em></li>`)}</ul>`:''}
      ${gain&&gain.open.length?h`<p class="md-note ok">${gain.open.join(' · ')}</p>`:''}
      ${alive?'':h`<p class="md-note">${"마지막 무구 '"+MD.GEAR[R.wp.id].n+"'"+(R.wp.up?' +'+R.wp.up:'')+MD.josa(MD.GEAR[R.wp.id].n,'은/는')+' 묘비 밑에 남는다. 다음 전사가 '+R.floor+'층에서 만난다.'}</p>`}
      <div class="md-go"><button type="button" class="go" data-md="again">새 전사로 다시<kbd>Enter</kbd></button><button type="button" class="ghost" data-md="close">돌아가기</button></div></section>`; };
  /* 설명: 판정 · 치명타 · 기세 · 적의 행동 · 상태 · 어빌리티를 지금 수치와 함께 */
  const helpHtml=()=>{ const P=MD.passive(R),ca=MD.critAt(R),cp=MD.critP(R),li=(a,b)=>h`<li><b>${a}</b><span>${b}</span></li>`;
    const IKN={hit:'보통 공격이다.',heavy:'큰 공격 · 방어로 받아낼 수 있다.',multi:'여러 번 나눠 때린다. 방어하면 타마다 절반이 된다.',guard:'이번 턴 적이 받는 피해가 절반이다. 혼신의 일격 · 결정타 · 관통 스킬은 뚫는다.',drain:'준 피해의 80%만큼 적이 회복한다.',curse:'맞으면 기력 -1.',wait:'이번 턴은 때리지 않는다. 다음 턴에 큰 공격이 온다.',burst:'가장 큰 공격 · 방어로 받아낼 수 있다.',shatter:'큰 공격 · 방어로 줄이지 못한다. 완전히 막는 스킬만 통한다.',bind:'맞으면 두 턴 동안 스킬을 못 쓴다.',heal:'적이 최대 체력의 12%를 회복한다.',rage:'때린 뒤 분노가 쌓여 적의 피해가 점점 커진다.',steal:'가중치를 빼앗는다. 이기면 되찾는다.',tread:'큰 공격 · 방어하지 않으면 동료가 쓰러진다.'};
    return h`<section class="md-sc md-helpv"><h2>설명<em class="ae-tag">지금 수치 기준</em></h2>
      <h3>판정</h3><ul class="md-gl">${li('성공 조건','주사위 둘의 합 + 어빌리티 보정치가 목표값 이상이면 성공한다. 선택지 오른쪽의 %가 그 확률이다.')}${li('보정치','어빌리티 11 이하 +0 · 12~15 +1 · 16~19 +2 · 20~23 +3 · 24 +4. 지금: '+MD.ABK.map(a=>MD.AB[a][0]+' '+sg(MD.mod(R.ab[a]))).join(' · '))}${li('대성공 · 대실패','6 · 6은 무조건 성공하고 가중치를 더 받는다. 1 · 1은 무조건 실패한다.')}${li('유리 · 불리','유리하면 주사위 셋 가운데 높은 둘, 불리하면 낮은 둘을 쓴다. 무구의 꼬리표(#)가 선택지와 맞으면 유리해진다.')}${li('기력 사용 (G)','굴리기 전에 기력 1을 쓰면 판정 +'+N.push+'. 기력이 0이면 모든 판정 -1.')}${li('리롤','실패한 뒤 기력 1을 쓰고 다시 굴린다.')}${li('강행','1 모자라면 최대 체력의 '+N.force[1]+'%, 2 모자라면 '+N.force[2]+'%를 내고 성공으로 바꾼다.')}${li('실패 보정','판정에 실패하면 다음 판정 +1(최대 +'+N.failUp+').')}</ul>
      <h3>전투 · 내 행동</h3><ul class="md-gl">${li('공격','주사위 둘을 굴린다. 무구의 공격 피해와 그 무구의 어빌리티 보정치가 피해를 정한다.')}${li('치명타','공격 주사위의 합이 '+ca+' 이상이면 치명타 · 피해 ×'+N.crit+'. 지금 확률 '+cp+'%.'+(P.crit?' (무구 · 특성으로 기준이 '+P.crit+' 내려갔다)':' 민첩 16 이상의 특성과 일부 무구가 기준을 낮춘다.'))}${li('빗나감','공격 주사위의 합이 3 이하면 피해 ×'+N.graze+'(확률 8%). 기세도 오르지 않는다.')}${li('혼신의 일격 (G)','기력 1을 써서 공격 피해 ×'+N.heavy+'. 적의 막기를 뚫는다.')}${li('방어','이번 턴 받는 피해가 절반이 되고 기력 +1.')}${li('받아내기','적의 큰 공격(붉은 표시)을 방어나 막는 스킬로 받으면 기세 +1 · 다음 공격 +'+N.mo.ctr+'%.')}${li('기세','공격이 맞으면 +1, 치명타면 +2, 공격 스킬이 맞아도 +1. 큰 공격을 그대로 맞으면 0이 된다.')}${li('결정타 (F)','기세 '+N.mo.max+'을 모두 쓰고 공격 피해 ×'+N.mo.x+'. 막기를 뚫고 빗나가지 않는다.')}${li('스킬','사용 횟수가 있다. 휴식처 · 엘리트 · 시련 · 보스 뒤에 회복된다. 스킬 설명의 %는 내 공격 피해에 곱하는 값이다.')}${li('공명','스킬과 지금 무구의 꼬리표(#)가 같으면 그 스킬의 피해와 회복 +'+N.reso+'%.')}${li('물약','체력을 최대의 '+(N.pot.heal+P.potUp)+'% 회복한다. 턴을 쓴다.')}${li('설득 · 도주','말이 통하는 적은 매력 판정으로 전투 없이 끝낼 수 있다. 도주는 민첩 판정이고 보상이 없다.')}</ul>
      <h3>전투 · 적의 행동</h3><ul class="md-gl">${Object.keys(MD.IK).map(k=>li(MD.IK[k],IKN[k]||''))}</ul>
      <h3>상태</h3><ul class="md-gl">${li('기절','적이 한 턴 움직이지 못한다. 보스는 절반의 확률로 버틴다.')}${li('약화','적이 주는 피해 -30%.')}${li('약점','적이 받는 피해 +30%.')}${li('출혈','턴마다 적이 피해를 입는다.')}${li('보호','방어하지 않아도 받는 피해가 절반이다.')}${li('봉인','스킬을 쓸 수 없다.')}${li('분노','쌓일수록 적의 공격이 강해진다.')}${li('부상','판정이나 능력이 깎이는 나쁜 특성이다. '+N.woundMax+'개까지 쌓이고, 휴식처 · 상점에서 치료한다.')}</ul>
      <h3>어빌리티</h3><ul class="md-gl">${MD.ABK.map(a=>li(MD.AB[a][0]+' '+R.ab[a],ABD[a]+' · 16 이상: 특성 「'+MD.AB[a][1]+'」('+MD.AB[a][2]+')'))}</ul>
      <h3>지금 내 보정</h3><p class="md-note">${[P.dmg?'주는 피해 '+sg(P.dmg)+'%':'',P.dr?'받는 피해 '+sg(-P.dr)+'%':'',P.skd?'스킬 피해 '+sg(P.skd)+'%':'',P.first?'전투의 첫 공격 +'+P.first+'%':'',P.regen?'전투 뒤 체력 +'+P.regen+'%':'',P.wgain?'가중치 획득 '+sg(P.wgain)+'%':'',P.disc?'상점 가격 '+sg(-P.disc)+'%':'','치명타 기준 '+ca+' 이상('+cp+'%)'].filter(Boolean).join(' · ')}</p>
      <div class="md-go"><button type="button" class="go" data-md="help">돌아가기</button></div></section>`; };
  const logHtml=()=>h`<section class="md-sc md-logv"><h2>지난 글</h2><ol class="md-log">${R.log.map(l=>h`<li class="${'k-'+l[0]}">${l[1]}</li>`)}</ol></section>`;
  const render=()=>{ const v=V(); if(!v||v.hidden||!R) return; const a=v.querySelector('.md-colA'),y=a?a.scrollTop:0,k0=R.phase+'|'+R.floor+'|'+view+'|'+(R.ev||'')+'|'+sub;
    v.dataset.z=String(MD.zOf(Math.max(1,R.floor)));
    put($('md-body'),R.phase==='end'?h`<div class="md-run">${endHtml()}</div>`:h`<div class="md-run two">${top()}<div class="md-cols"><div class="md-colA">${view==='log'?logHtml():view==='help'?helpHtml():h`${guide()}${tip()}${scene()}`}</div><div class="md-colB">${sheet()}</div></div></div>`);
    const a2=v.querySelector('.md-colA'); if(a2) a2.scrollTop=view==='log'?a2.scrollHeight:k0===lastK?y:0; else if(R.phase==='end'&&k0!==lastK){ const b=$('md-body'); if(b) b.scrollTop=0; } lastK=k0; rollK=''; };
  const openV=()=>{ const v=V(); if(!v) return; view='run'; push=false; sub=''; v.hidden=false; render(); try{ if(typeof bgmPlay==='function'&&!(typeof BOOTQ!=='undefined'&&BOOTQ.auto)&&OPT.bgf!==0) bgmPlay('tomb'); }catch(e){} };
  const commit=()=>{ M.run=R&&R.phase!=='end'?R:null; if(R) for(const id of R.seen.concat(R.used.map(x=>'e:'+x))) if(!M.seen.includes(id)) M.seen.push(id); save(); };
  const closeV=()=>{ const v=V(); if(!v||v.hidden) return; v.hidden=true; try{ if(typeof bgm!=='undefined'&&bgm&&(bgmCur==='tomb'||bgmCur==='tombfight')) bgmStop(); }catch(e){} if(R&&R.phase!=='end') commit(); home(); if(UI.emit) UI.emit('tower'); };
  /* 판이 끝났다: 기록 · 묘비 · 위업 · 코인(한 번만) */
  const finish=()=>{ if(R.pay) return; const P=MD.payout(R),sc=MD.score(R),open0=OK.filter(k=>!locked(k)),w0=M.wmax; R.pay=P; M.runs++; if(R.done) M.clears++; if(R.out) M.outs++; M.best=Math.max(M.best,R.done?N.floors:R.floor); M.byO[R.o]=(M.byO[R.o]|0)+1;
    const rec=sc>M.bestScore; if(rec) M.bestScore=sc; if(R.end&&MD.END[R.end]&&!M.ends.includes(R.end)) M.ends.push(R.end); if(R.done&&R.wt>=M.wmax) M.wmax=Math.min(WMAX,R.wt+1);
    for(const g of M.graves) if(R.gtook.includes(g.s)) g.u=1; M.graves.unshift(MD.mkGrave(R)); M.graves.length=Math.min(N.grave.keep,M.graves.length);
    M.recent=R.used.concat(M.recent).filter((x,i,a)=>a.indexOf(x)===i).slice(0,80); commit(); M.run=null;
    const F=MD.featNew(M,R); for(const id of F) M.feats.push(id); save();
    const open=OK.filter(k=>!locked(k)&&!open0.includes(k)).map(k=>'새 기원 · '+MD.ORIGIN[k].n.replace('시작 : ','')); if(M.wmax>w0) open.push('난이도 '+M.wmax+' 해금');
    gain={feats:F,rec:rec&&M.runs>1,open}; const coin=P.coin+F.length*N.pay.feat;
    try{ if(typeof PF!=='undefined'&&coin>0){ PF.coin+=coin; pfSave(); } }catch(e){ later(e); } snd(R.done||R.out?'win':'lose'); };
  const after=()=>{ push=false; sub=''; tipSeen(); if(R.phase!=='fight') dl=null; if(R.phase==='end') finish(); else commit(); render(); };

  /* ── 누름 ── */
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#tomb [data-md],#mdv [data-md]'):null; if(!t||t.disabled) return; const A=t.dataset.md,i=+t.dataset.i,k=t.dataset.k;
    try{
      if(A==='org'){ if(!MD.ORIGIN[k]) return; if(locked(k)) return say(MD.ORIGIN[k].n.replace('시작 : ','')+' · '+MD.ORIGIN[k].lock.t); M.pick=k; save(); home(); return; }
      if(A==='wt'){ if(i>=0&&i<=M.wmax){ M.weight=i; save(); home(); } return; }
      if(A==='tab'){ tab=tab===k?'':k; home(); return; }
      if(A==='al'){ const a=alOf(M.pick),n=Object.assign({},a); if(!MD.AB[k]) return; n[k]=(n[k]|0)+(i>0?1:-1); if(MD.allocOk(M.pick,n)){ M.al[M.pick]=n; save(); home(); } return; }
      if(A==='alr'){ M.al[M.pick]=MD.allocDef(M.pick); save(); home(); return; }
      if(A==='start'||A==='again'){ if(M.run&&A==='start') return; if(locked(M.pick)) M.pick=OK[0]; gain=null; R=MD.newRun(M,M.pick,UI.rand?Math.floor(UI.rand()*4294967296):Date.now(),Math.min(M.weight,M.wmax),alOf(M.pick)); commit(); openV(); return; }
      if(A==='resume'){ if(!M.run) return home(); R=M.run; gain=null; openV(); return; }
      if(A==='drop'){ if(!M.run) return; if(!dropArm){ dropArm=true; home(); return; } dropArm=false; R=M.run; R.cause=''; R.phase='end'; finish(); R=null; home(); say('전사를 포기했다'); return; }
      if(A==='close'){ closeV(); return; }
      if(!R) return;
      if(A==='log'){ view=view==='log'?'run':'log'; render(); return; }
      if(A==='help'){ view=view==='help'?'run':'help'; render(); return; }
      if(A==='push'){ push=!push; render(); return; }
      if(A==='sub'){ sub=k||''; render(); return; }
      if(A==='tipx'){ tipSeen(); save(); render(); return; }
      if(view!=='run'){ view='run'; }
      let ok=false;
      if(A==='patron') ok=MD.patronPick(R,i);
      else if(A==='door') ok=MD.go(R,i); else if(A==='grave') ok=MD.graveAct(R,k);
      else if(A==='opt'){ ok=MD.choose(R,i,push); if(ok&&R.res&&R.res.d) rollK='1'; }
      else if(A==='reroll'){ ok=MD.reroll(R); if(ok) rollK='1'; } else if(A==='force') ok=MD.force(R); else if(A==='accept') ok=MD.accept(R); else if(A==='cont') ok=MD.cont(R);
      else if(A==='act'){ const keep=k==='co'&&push,h0=R.hp,f0=R.F?R.F.hp:0; ok=MD.act(R,k,i,k==='atk'&&push); if(ok) dl=R.phase==='fight'&&R.F?{me:Math.round(R.hp-h0),foe:Math.round(R.F.hp-f0)}:null; if(ok){ snd(k==='def'||k==='guard'?'shield':k==='pot'?'heal':k==='co'?'ok':k==='fin'?'crit':'hit',true); if(keep&&R.phase==='fight'){ commit(); render(); return; } } }
      else if(A==='take') ok=MD.take(R,i); else if(A==='rrw') ok=MD.rerollReward(R); else if(A==='swap') ok=MD.swap(R,i); else if(A==='rest') ok=MD.rest(R,k,i); else if(A==='buy') ok=MD.buy(R,i); else if(A==='leave') ok=MD.leave(R);
      else if(A==='trial') ok=MD.trialGo(R,k==='1'); else if(A==='gate') ok=MD.gatePick(R,i); else if(A==='way') ok=MD.gateGo(R,k==='1');
      if(ok){ tsnd(A,k); after(); }
    }catch(x){ later(x); } });
  /* 키보드: 숫자 = 선택지 · Enter/Space = 큰 버튼 · L = 지난 글 · G = 기력 쓰기 · F = 결정타 */
  document.addEventListener('keydown',e=>{ const v=V(); if(!v||v.hidden||!R||e.ctrlKey||e.metaKey||e.altKey) return; const a=document.activeElement,tg=a&&a.tagName; if(tg==='INPUT'||tg==='TEXTAREA') return;
    if(UI.reg&&UI.reg.top&&safe(()=>UI.reg.top(),null)&&safe(()=>UI.reg.top(),null)!=='mdv') return; const key=e.key;
    if(/^[1-9]$/.test(key)&&view==='run'){ const b=v.querySelectorAll('.md-colA .md-opts>button')[+key-1]; if(b){ e.preventDefault(); if(!b.disabled) b.click(); } }
    else if((key==='Enter'||key===' ')&&!(tg==='BUTTON'&&v.contains(a))){ const b=v.querySelector('.md-go .go:not([disabled])'); if(b){ e.preventDefault(); b.click(); } }
    else if((key==='l'||key==='L'||key==='ㅣ')&&R.phase!=='end'){ e.preventDefault(); view=view==='log'?'run':'log'; render(); }
    else if((key==='h'||key==='H'||key==='ㅗ')&&R.phase!=='end'){ e.preventDefault(); view=view==='help'?'run':'help'; render(); }
    else if((key==='g'||key==='G'||key==='ㅎ')&&(R.phase==='event'||R.phase==='fight')){ const b=v.querySelector('.md-push[data-md="push"]:not([disabled])'); if(b){ e.preventDefault(); b.click(); } }
    else if((key==='f'||key==='F'||key==='ㄹ')&&R.phase==='fight'){ const b=v.querySelector('.md-acts [data-k="fin"]:not([disabled])'); if(b){ e.preventDefault(); b.click(); } } });

  /* ── 창 ── */
  { const d=document.createElement('div'); d.className='overlay md'; d.id='mdv'; d.hidden=true; d.setAttribute('role','dialog'); d.setAttribute('aria-label','전사의 무덤'); d.innerHTML=UI.h`<div id="md-body"></div>`; document.body.appendChild(d); }

  UI.tomb={ home, open:()=>{ if(M.run){ R=M.run; gain=null; openV(); } }, close:closeV, isOpen:()=>!V().hidden,
    back:()=>{ if(view!=='run'){ view='run'; render(); return; } if(sub){ sub=''; render(); return; } closeV(); },
    info:()=>({best:M.best,floor:M.run?M.run.floor:0,clears:M.clears}), reload:()=>{ M=load(); home(); } };
  UI.on('page',p=>{ if(p==='tomb'){ dropArm=false; home(); } });
  for(const ev of ['ready','room']) UI.on(ev,()=>{ try{ home(); }catch(e){ later(e); } });
  try{ home(); }catch(e){ later(e); }
})();
