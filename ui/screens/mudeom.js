/* 전사의 무덤 화면(UI.tomb · r7): 모험 탭 → 첫 화면(#tomb: 이어 하기 · 기원 선택 · 묘지 기록) · 한 판 화면(창 #mdv: 왼쪽 글과 선택지 · 오른쪽 전사 상태).
   셈은 game/mudeom.js(MD)가 하고 여기서는 그리고 누름을 넘기기만 한다. 저장 칸 aetherTomb(기록 · 묘비 · 하던 판). 혼자서만 한다.
   사건 하나 = 한 장. 지난 글은 「지난 글」(L)로 본다. 누름은 모두 data-md. 키보드: 숫자 = 선택 · Enter/Space = 큰 버튼 · L = 지난 글 */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||typeof MD==='undefined'||!MD.EV||UI.tomb) return;
  const $=id=>document.getElementById(id), h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const later=e=>setTimeout(()=>{ throw e; },0);
  const say=(t,ms)=>{ if(typeof toast==='function') toast(t,ms||1800); };
  const snd=k=>{ try{ if(typeof sfx==='function') sfx(k); }catch(e){} };
  const N=MD.N, KEY='aetherTomb', OK=Object.keys(MD.ORIGIN);

  /* ── 저장 ── */
  const blank=()=>({v:1,runs:0,clears:0,best:0,pick:OK[0],graves:[],seen:[],recent:[],run:null});
  const load=()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} const M=blank(); if(!o||typeof o!=='object'||Array.isArray(o)) return M;
    const n=(v,mx)=>Number.isFinite(v)&&v>=0?Math.min(mx,Math.floor(v)):0;
    M.runs=n(o.runs,1e9); M.clears=n(o.clears,1e9); M.best=n(o.best,N.floors); if(MD.ORIGIN[o.pick]) M.pick=o.pick;
    if(Array.isArray(o.graves)) for(const g of o.graves.slice(0,N.grave.keep)) if(g&&typeof g==='object'&&MD.ORIGIN[g.o]&&MD.GEAR[g.g]&&MD.GEAR[g.g].s==='wp') M.graves.push({o:g.o,f:Math.max(1,n(g.f,N.floors)),by:MD.MOB[g.by]?g.by:'',g:g.g,up:n(g.up,N.upMax),s:n(g.s,4294967295),c:g.c?1:0,k:n(g.k,999),u:g.u?1:0});
    if(Array.isArray(o.seen)) for(const id of o.seen.slice(0,600)) if(typeof id==='string'&&id.length<40&&!M.seen.includes(id)) M.seen.push(id);
    if(Array.isArray(o.recent)) for(const id of o.recent.slice(0,60)) if(MD.EV[id]) M.recent.push(id);
    if(o.run&&MD.okRun(o.run)) M.run=o.run; return M; };
  let M=load();
  const save=()=>{ if(typeof PFLOCK!=='undefined'&&PFLOCK) return; try{ localStorage.setItem(KEY,JSON.stringify(M)); }catch(e){} };
  const locked=k=>{ const l=MD.ORIGIN[k].lock; return !!l&&M.best<l; };
  const dexAll=()=>Object.keys(MD.EV).length+Object.keys(MD.MOB).length+Object.keys(MD.GEAR).length;

  /* 도트 그림: 글자 한 칸 = 한 점 · 왼쪽 절반(8칸)만 적고 거울로 뒤집는다 · o = 덧점 [x,y,글자] */
  const SPR={
    corpse:{p:{a:'#9fb38a',b:'#6b5540'},g:['........','.....kkk','....kaaa','...kaaaa','...kakka','...kaaaa','....kabk','..kkkbbb','.kbbkbbb','.kbkkbbb','.kak.kbb','..k..kbb','.....kbk','....kbk.','....kbk.','...kkkk.']},
    armor:{p:{a:'#aab4c8',b:'#5f6a86'},g:['........','.....kkk','....kaaa','...kaaaa','...kakkk','...kaaka','...kkaaa','.kkkabbb','kaaakbbb','kaakkbab','.kak.kbb','.kak.kbb','..k..kbk','....kak.','....kak.','...kkkk.']},
    gnaw:{p:{a:'#8a7f92',b:'#5a5062',c:'#ff5a6e',d:'#f2ead8'},g:['........','........','..kk....','.kaak...','.kabak.k','..kaakka','...kaaaa','..kaacaa','..kaaaaa','..kaaaad','...kaadd','..kkaaaa','.kbkkaaa','.kbbkkaa','..kk..kk','........']},
    wail:{p:{a:'#4b4a78',b:'#2d2c52',c:'#b8f0ff'},g:['........','......kk','....kkaa','...kaaaa','..kaaaaa','..kaacka','..kaacca','..kaaaaa','..kaaakk','..kaaakk','...kaaaa','...kaaaa','..kaabaa','..kabkaa','...kk.ka','.......k']},
    spear:{p:{a:'#c9c2a4',b:'#7a5a3c',c:'#8a6a44',e:'#d8e2f0'},g:['........','.....kkk','....kbbb','...kaaaa','...kakka','...kaaaa','....kabk','..kkkbbb','.kbbkbbb','.kbkkbbb','.kak.kbb','..k..kbb','.....kbk','....kbk.','....kbk.','...kkkk.'],o:[[14,0,'e'],[14,1,'e'],[13,1,'k'],[15,1,'k'],[14,2,'c'],[14,3,'c'],[14,4,'c'],[14,5,'c'],[14,6,'c'],[14,7,'c'],[14,8,'c'],[14,9,'c'],[14,10,'a'],[14,11,'c'],[14,12,'c'],[14,13,'c'],[14,14,'c']]},
    robber:{p:{a:'#3c3a52',b:'#59503f',c:'#ffd66b',d:'#d9b08c',e:'#d8e2f0'},g:['........','.....kkk','....kaaa','...kaaaa','...kadcd','...kaaaa','....kaak','..kkkbbb','.kbbkbbb','.kbkkbbb','.kdk.kbb','..k..kbb','.....kbk','....kbk.','....kbk.','...kkkk.'],o:[[14,6,'e'],[14,7,'e'],[14,8,'e'],[14,9,'e'],[13,10,'k'],[14,10,'b'],[15,10,'k']]},
    cleaner:{p:{a:'#6f8f86',b:'#3f5a56',c:'#ffb347'},g:['........','....kkkk','..kkaaaa','.kaaaaaa','.kaaaakk','.kaaakcc','.kaaaakk','kbaaaaaa','kbbaaaaa','kbbbaaaa','kbkbbaaa','kbkbbbbb','.k.kbbbb','...kbbkk','...kbk..','..kkkk..']},
    regret:{p:{a:'#7a4a66',b:'#4a2a44',c:'#f2ead8'},g:['........','........','........','........','........','....kkkk','..kkaaaa','.kaacaaa','kaaaaaca','kacaaaaa','kaaaabaa','kbaabbba','.kbbkbbb','k.kk.kbk','k....k.k','........']},
    echo:{p:{a:'#e8d9a0',b:'#b08a3a',c:'#ff6b5a'},g:['......cc','.....kcc','....kaaa','...kaaaa','...kakkk','...kaaka','....kaaa','.kkkkbbb','kaakbbcb','kaakbbbb','.kkkkbbb','..k.kbbb','....kbkb','....kak.','....kak.','...kkkk.']},
    keeper:{p:{a:'#3a2d5c',b:'#241a3e',c:'#ffd66b',d:'#e9e4f5'},g:['......kk','....kkaa','...kaaaa','..kaakkk','..kakddd','..kakddd','..kakddd','..kaakkk','.kaaaaaa','kaabaaaa','kabbaaca','kabkaaaa','kak.kaaa','.k..kaaa','...kaaaa','...kkkkk']},
    me:{p:{a:'#4a6fa8',b:'#3a3550',c:'#ffd66b',d:'#e0b894'},g:['........','.....kkk','....kaaa','...kaaaa','...kaddd','...kadkd','....kadd','..kkkaaa','.kaaaaac','.kaaaaaa','.kaakaaa','..kakbbb','..kk.kbb','....kbk.','....kbk.','...kkkk.']}
  };
  const MEP={adv:'#4a6fa8',grave:'#6b5a48',drift:'#3f8f7a',rout:'#8a3f4a'};
  const sprOf=k=>SPR[k]?k:(MEP[k]?'me':'');
  const sprTag=(k,cls)=>sprOf(k)?h`<canvas class="${'md-spr '+(cls||'')}" width="16" height="16" data-spr="${k}" aria-hidden="true"></canvas>`:'';
  const sprPaint=el=>{ el.querySelectorAll('canvas[data-spr]').forEach(c=>{ const k=c.dataset.spr; if(c.__k===k) return; const S=SPR[sprOf(k)]; if(!S) return; c.__k=k; const x=c.getContext('2d'); x.clearRect(0,0,16,16);
    const col=ch=>ch==='k'?'#0b0d1e':ch==='a'&&MEP[k]?MEP[k]:S.p[ch]; const dot=(px,py,ch)=>{ const f=col(ch); if(!f) return; x.fillStyle=f; x.fillRect(px,py,1,1); };
    S.g.forEach((row,py)=>{ for(let i=0;i<8;i++){ const ch=row[i]; if(ch==='.') continue; dot(i,py,ch); dot(15-i,py,ch); } }); (S.o||[]).forEach(o=>dot(o[0],o[1],o[2])); }); };
  const put=(el,html)=>{ if(!el) return; const s=String(html); if(el.__h!==s){ el.__h=s; el.innerHTML=UI.h`${html}`; } el.querySelectorAll('[data-w]').forEach(i=>{ i.style.width=i.dataset.w+'%'; }); sprPaint(el); };
  const abChip=(ab,v)=>{ const m=MD.mod(v); return h`<span class="md-ab" data-a="${ab}"><small>${MD.AB[ab][0]}</small><b>${v}</b><em>${(m>=0?'+':'')+m}</em></span>`; };
  const graveLi=g=>h`<li class="${g.c?'c':''}"><b>${g.c?'완주':g.f+'층'}</b><span>${MD.ORIGIN[g.o].n}</span><small>${MD.epitaph(g)}</small></li>`;

  /* ── 첫 화면(#tomb) ── */
  const home=()=>{ const el=$('tomb'); if(!el) return; const R=M.run,inRoom=safe(()=>UI.vm.roomRole()!=='solo',false); if(locked(M.pick)) M.pick=OK[0];
    const O=MD.ORIGIN[M.pick];
    const cards=OK.map(k=>{ const o=MD.ORIGIN[k],lk=locked(k),on=M.pick===k; return h`<button type="button" class="${'md-org'+(on?' on':'')+(lk?' lock':'')}" data-md="org" data-k="${k}" aria-pressed="${String(on)}">${lk?'':sprTag(k,'sm')}<b>${o.n}</b><small>${lk?o.lock+'층에 닿으면 열린다':o.d}</small>${lk?h`<em>${ic('lock')}</em>`:h`<i class="md-main" data-a="${o.main}">${MD.AB[o.main][0]}</i>`}</button>`; });
    put(el,h`<div class="md-home">
      <header class="md-hd"><small>TOMB OF WARRIORS</small><h1>전사의 무덤</h1><p>영웅의 한 걸음을 위해 쓰러진 이름 없는 전사들이 묻힌 곳. 묻힌 위업은 식지 않는다. 기억될 수 없는 이방인만이 이 무덤에 들어설 수 있다.</p></header>
      <div class="md-sum"><span><b>${M.best}</b><small>최고 기록(층)</small></span><span><b>${M.clears}</b><small>완주</small></span><span><b>${M.runs}</b><small>도전</small></span><span><b>${M.seen.length+' / '+dexAll()}</b><small>기록한 것</small></span></div>
      ${inRoom?h`<p class="note">방에 들어가 있는 동안에는 무덤에 들어설 수 없다.</p>`:''}
      ${R?h`<div class="md-go"><button type="button" class="go" data-md="resume"${inRoom?raw(' disabled'):''}>${'이어 하기 · '+R.floor+'층 · '+MD.ORIGIN[R.o].n}</button><button type="button" class="ghost" data-md="drop">${dropArm?'한 번 더 누르면 이 전사를 묻는다':'포기하기'}</button></div>`
        :h`<h3 class="md-h3">기원 <small>어빌리티와 첫 무구 · 스킬이 정해진다</small></h3><div class="md-orgs">${cards}</div>
          <div class="md-pre"><div class="md-abs">${MD.ABK.map(a=>abChip(a,O.ab[a]))}</div>
            <p><b>${"무구 '"+MD.GEAR[O.wp].n+"'"}</b><small>${'공격 피해 +'+MD.GEAR[O.wp].atk+' · '+MD.GEAR[O.wp].d}</small></p>
            ${O.sk.map(s=>h`<p><b>${"스킬 '"+MD.SK[s].n+"'"}</b><small>${MD.SK[s].u+'회 · '+MD.SK[s].d}</small></p>`)}</div>
          <div class="md-go"><button type="button" class="go" data-md="start"${inRoom?raw(' disabled'):''}>무덤에 들어선다</button></div>`}
      ${M.graves.length?h`<h3 class="md-h3">묘지 기록 <small>${'최근 '+M.graves.length+'기 · 쓰러진 전사의 유품은 다음 전사가 그 층에서 만난다'}</small></h3><ul class="md-graves">${M.graves.map(graveLi)}</ul>`:''}
      <details class="md-help"><summary>규칙</summary>
        <p><b>판정</b> 주사위 둘 + 어빌리티 보정치가 난이도 이상이면 성공한다. 6 · 6은 늘 성공(대성공), 1 · 1은 늘 실패(대실패)다. 선택지마다 확률이 보인다.</p>
        <p><b>기력</b> 굴리기 전에 1을 쓰면 +2, 실패한 뒤 1을 쓰면 다시 굴린다. 기력이 0이면 모든 판정이 -1이다. 실패하면 다음 판정이 +1 된다(최대 +2).</p>
        <p><b>전투</b> 적의 다음 행동이 미리 보인다. 강한 공격은 방어하거나 스킬로 막는다. 스킬은 횟수가 있고 휴식처와 정예 처치로 회복한다. 사건만으로는 쓰러지지 않는다.</p>
        <p><b>한 판</b> 10층이다. 5층에 휴식처와 상인, 8층에 성좌의 시련, 10층에 보스가 있다. 쓰러지면 묘비가 남는다.</p></details>
    </div>`); };

  /* ── 한 판 화면 ── */
  let R=null,view='run',push=false,dropArm=false,lastK='',rollK='';
  const V=()=>$('mdv');
  const sumFx=e=>{ const L=[]; if(!e) return '변화 없음'; if(e.hpp) L.push('체력 '+(e.hpp>0?'+':'')+e.hpp+'%'); if(e.max) L.push('최대 체력 '+(e.max>0?'+':'')+e.max); if(e.en) L.push('기력 '+(e.en>0?'+':'')+e.en); if(e.w) L.push('가중치 '+(e.w>0?'+':'')+e.w);
    if(e.ab) L.push(MD.AB[e.ab[0]][0]+' '+(e.ab[1]>0?'+':'')+e.ab[1]); if(e.pot) L.push('물약 '+(e.pot>0?'+':'')+e.pot); if(e.up) L.push('무구 강화'); if(e.gear) L.push("'"+MD.GEAR[e.gear].n+"'"); if(e.rgear!=null) L.push(MD.GRADE[e.rgear]+'급까지의 무구');
    if(e.sk||e.rsk) L.push('스킬'); if(e.refill) L.push('스킬 횟수 회복'); if(e.bonus) L.push('다음 판정 +'+e.bonus); if(e.fight) L.push('전투 · '+MD.MOB[e.fight].n); return L.length?L.join(' · '):'변화 없음'; };
  const gearLine=(id,up)=>{ const g=MD.GEAR[id],E=[]; if(g.s==='wp') E.push('공격 피해 +'+(g.atk+(up|0)*N.upAtk)+' · '+MD.AB[g.ab][0]); const e=g.e||{};
    if(e.hp) E.push('최대 체력 +'+e.hp); if(e.dr) E.push('받는 피해 -'+e.dr+'%'); if(e.dmg) E.push('주는 피해 +'+e.dmg+'%'); if(e.skd) E.push('스킬 피해 +'+e.skd+'%'); if(e.crit) E.push('치명 주사위 -'+e.crit); if(e.en) E.push('기력 최대 +'+e.en);
    if(e.wgain) E.push('가중치 획득 +'+e.wgain+'%'); if(e.regen) E.push('전투 뒤 체력 +'+e.regen+'%'); if(e.chk){ const K=Object.keys(e.chk); E.push(K.length>=6?'모든 판정 +1':K.map(a=>MD.AB[a][0]+' 판정 +'+e.chk[a]).join(' · ')); } return E.join(' · '); };
  const gearCard=(id,up,cls)=>{ const g=MD.GEAR[id]; return h`<div class="${'md-gear g'+g.g+(cls?' '+cls:'')}"><b>${"'"+g.n+"'"+(up?' +'+up:'')}</b><em class="ae-tag">${g.s==='boon'?'가호':MD.GRADE[g.g]+'급'}</em><small>${gearLine(id,up)}</small>${(g.t||[]).length?h`<small class="md-tags">${g.t.map(t=>'#'+t).join(' ')}</small>`:''}<small class="md-lore">${g.d}</small></div>`; };

  const planIc={event:'book',fight:'swords',pick:'swords',rest:'flame',trial:'star',late:'book',boss:'skull'};
  const top=()=>h`<header class="md-top"><div class="md-pips" role="img" aria-label="${R.floor+'층 / '+N.floors+'층'}">${N.plan.map((p,i)=>h`<i class="${(i+1<R.floor?'done':i+1===R.floor?'now':'')+' p-'+p}" title="${(i+1)+'층'}">${ic(planIc[p])}</i>`)}</div>
      <b class="md-fl">${R.floor+'층'}<small>${R.floor<N.floors?' · 보스까지 '+(N.floors-R.floor):' · 보스'}</small></b>
      <span class="md-tb"><button type="button" class="ghost md-sm" data-md="log" aria-pressed="${String(view==='log')}">${view==='log'?'돌아가기':'지난 글'}<kbd>L</kbd></button><button type="button" class="ghost md-sm" data-md="close">나가기</button></span></header>
    <div class="md-strip"><span class="md-hpb"><i data-w="${Math.max(0,Math.min(100,100*R.hp/MD.maxHp(R)))}"></i><b>${'체력 '+Math.ceil(R.hp)+' / '+MD.maxHp(R)}</b></span>
      <span class="md-en" role="img" aria-label="${'기력 '+R.en+' / '+MD.maxEn(R)}"><small>기력</small>${Array.from({length:MD.maxEn(R)},(x,i)=>h`<i class="${i<R.en?'on':''}"></i>`)}</span><span class="md-w"><small>가중치</small><b>${R.w}</b></span><span class="md-w"><small>물약</small><b>${R.pot}</b></span></div>`;
  const sheet=()=>{ const P=MD.passive(R),tr=R.tr&&MD.TRIAL[R.tr.id];
    return h`<aside class="md-sheet"><h3 class="md-me">${sprTag(R.o)}<span>${MD.ORIGIN[R.o].n}</span></h3>
      <div class="md-abs">${MD.ABK.map(a=>abChip(a,R.ab[a]))}</div>
      ${MD.ABK.filter(a=>MD.mod(R.ab[a])>=2).map(a=>h`<p class="md-trait" data-a="${a}"><b>${'('+MD.AB[a][0]+'+'+MD.mod(R.ab[a])+') '+MD.AB[a][1]}</b><small>${MD.AB[a][2]}</small></p>`)}
      ${R.bonus?h`<p class="md-note ok">${'다음 판정 +'+R.bonus}</p>`:''}${R.en<=0?h`<p class="md-note no">기력이 바닥났다 · 모든 판정 -1</p>`:''}
      <h4>무구</h4>${gearCard(R.wp.id,R.wp.up)}${R.acc.map(id=>gearCard(id,0))}${R.boon.map(id=>gearCard(id,0))}${R.acc.length<N.acc?h`<p class="md-empty">${'장신구 칸 '+R.acc.length+' / '+N.acc}</p>`:''}
      <h4>스킬 <small>${R.sk.length+' / '+N.sk}</small></h4>${R.sk.map(s=>h`<div class="${'md-skl'+(s.n<=0?' off':'')}"><b>${MD.SK[s.id].n}</b><em>${s.n+' / '+MD.SK[s.id].u}</em><small>${MD.SK[s.id].d}</small></div>`)}
      ${tr?h`<h4>성좌의 시련</h4><p class="${'md-trial'+(R.tr.ok===true?' ok':R.tr.ok===false?' no':'')}"><b>${tr.by+' · '+tr.n}</b><small>${tr.d+(R.tr.ok===true?' · 해냈다':R.tr.ok===false?' · 실패':R.tr.on?' · 진행 중':'')}</small></p>`:''}
      <p class="md-foot">${'처치 '+R.kills+' · 판정 '+R.chkOk+' / '+R.chk+(P.dr?' · 받는 피해 -'+P.dr+'%':'')+(P.dmg?' · 주는 피해 +'+P.dmg+'%':'')}</p></aside>`; };
  const optB=(i,label,sub,o)=>{ o=o||{}; return h`<button type="button" class="${'md-opt'+(o.cls?' '+o.cls:'')}" data-md="${o.act||'opt'}" data-i="${i}"${o.k?raw(' data-k="'+UI.esc(o.k)+'"'):''}${o.ab?raw(' data-a="'+o.ab+'"'):''}${o.off?raw(' disabled'):''}>${o.ab?h`<i class="md-abt" data-a="${o.ab}">${MD.AB[o.ab][0]}</i>`:o.tag?h`<i class="md-abt">${o.tag}</i>`:''}<span><b>${label}</b>${sub?h`<small>${sub}</small>`:''}${o.sub2?h`<small class="${o.c2||''}">${o.sub2}</small>`:''}</span>${o.right?h`<em class="${o.rc||''}">${o.right}</em>`:''}</button>`; };
  const die=n=>h`<i class="md-die">${n}</i>`;
  const paras=t=>h`<p>${t}</p>`;
  const intentTxt={hit:'공격',heavy:'강한 공격',multi:'연속 공격',guard:'막으며 공격',drain:'흡수',curse:'저주',wait:'힘을 모은다',burst:'모은 일격'};

  const scene=()=>{ const p=R.phase;
    if(p==='grave'){ const g=R.gv[R.gi]; return h`<section class="md-sc"><h2>누군가의 묘비</h2><div class="md-stone"><b>${MD.ORIGIN[g.o].n}</b><small>${MD.epitaph({o:g.o,f:g.f,by:g.by,g:g.g,s:g.s})}</small></div><div class="md-txt"><p>지난 전사가 여기 묻혔다. 흙은 아직 덜 굳었다. 쓰던 것이 묘비 밑에 그대로 있다.</p></div>
      <div class="md-opts">${optB(0,'유품을 잇는다',"'"+MD.GEAR[g.g].n+"'"+(g.up>1?' +'+(g.up-1):'')+' · '+gearLine(g.g,Math.max(0,g.up-1)),{act:'grave',k:'take',sub2:"지금: '"+MD.GEAR[R.wp.id].n+"'"+(R.wp.up?' +'+R.wp.up:'')+' · 공격 피해 +'+(MD.GEAR[R.wp.id].atk+R.wp.up*N.upAtk)+' → 바뀐다'})}${optB(1,'묘비 밑의 가중치를 거둔다','가중치 +'+N.grave.w,{act:'grave',k:'w'})}${optB(2,'묵념한다','기력 +1 · 다음 판정 +1',{act:'grave',k:'pray'})}</div></section>`; }
    if(p==='door'){ return h`<section class="md-sc"><h2>${R.floor+'층 · 갈림길'}</h2><div class="md-txt"><p>${R.doors.length>1?'묘도가 갈린다. 어느 쪽으로 갈지는 이방인이 정한다.':'길은 하나다.'}</p></div><div class="md-opts">${R.doors.map((d,i)=>d.k==='ev'?optB(i,MD.EV[d.id].n,'무슨 일이 기다리는지는 가 봐야 안다',{act:'door',tag:MD.KIND[MD.EV[d.id].k]+(M.seen.includes('e:'+d.id)?' · 다시 만남':'')})
        :d.k==='rest'?optB(i,'휴식처','체력 '+N.rest.heal+'% · 스킬 횟수 +1 · 기력 +1 또는 무구 강화',{act:'door',tag:'휴식처'})
        :optB(i,MD.MOB[d.id].n,MD.MOB[d.id].d,{act:'door',tag:MD.KIND[d.k],cls:d.k==='elite'?'warn':'',sub2:d.k==='elite'?'더 강하다 · 보상이 좋고 스킬 횟수가 회복된다':''}))}</div></section>`; }
    if(p==='event'){ const e=MD.EV[R.ev]; return h`<section class="md-sc"><h2>${e.n}<em class="ae-tag">${MD.KIND[e.k]}</em></h2><div class="md-txt">${paras(MD.fmt(R,e.t))}</div>
      <div class="md-opts">${e.o.map((o,i)=>{ const no=MD.optNo(R,o),cost=o.need?[o.need.w?'가중치 -'+o.need.w:'',o.need.pot?'물약 -1':'',o.need.en?'기력 -'+o.need.en:''].filter(Boolean).join(' · '):'';
        if(o.chk){ const od=MD.odds(R,o.chk[0],o.chk[1],push&&R.en>0); return optB(i,o.l,'성공: '+sumFx(o.ok.e),{ab:o.chk[0],off:!!no,right:od.p+'%',rc:od.p>=70?'hi':od.p>=45?'mid':'lo',sub2:'실패: '+sumFx(o.no.e),c2:'no'}); }
        return optB(i,o.l,no||[cost,sumFx(o.e)].filter(Boolean).join(' → '),{off:!!no,right:'확정',rc:'sure'}); })}</div>
      ${e.o.some(o=>o.chk)?h`<button type="button" class="${'md-push'+(push&&R.en>0?' on':'')}" data-md="push" aria-pressed="${String(push&&R.en>0)}"${R.en<=0?raw(' disabled'):''}><b>${'기력 1을 써서 판정 +'+N.push}</b><small>${R.en>0?'남은 기력 '+R.en+' · 눌러 둔 채로 판정 선택지를 고르면 쓴다':'기력이 없다'}</small><kbd>G</kbd></button>`:''}</section>`; }
    if(p==='result'){ const e=MD.EV[R.ev],r=R.res,o=e.o[r.i]; return h`<section class="md-sc"><h2>${e.n}<em class="ae-tag">${MD.KIND[e.k]}</em></h2><p class="md-picked">${'▸ '+o.l}</p>
      ${o.chk?h`<div class="${'md-roll '+(r.ok?'ok':'no')+(rollK?' go':'')}" data-a="${r.ab}"><span class="md-dice">${die(r.d[0])}${die(r.d[1])}</span><span class="md-eq">${(r.m>=0?'+ ':'- ')+Math.abs(r.m)+' = '}<b>${r.tot}</b><small>${'필요 '+r.dc+' 이상 · '+MD.AB[r.ab][0]+(r.push?' · 기력 +'+N.push:'')+(r.re?' · 다시 굴림':'')}</small></span><strong>${r.crit?'대성공':r.fum?'대실패':r.ok?'성공':'실패'}</strong></div>`:''}
      ${r.done?h`<div class="md-txt md-res">${paras(r.t)}</div>${r.fx&&r.fx.length?h`<p class="md-fx">${r.fx.map(x=>h`<span class="${/-\d/.test(x)?'no':'ok'}">${x}</span>`)}</p>`:''}<div class="md-go"><button type="button" class="go" data-md="cont">${R.after&&R.after.k==='fight'?'전투 시작':'다음'}</button></div>`
        :h`<div class="md-txt"><p>아직 받아들이지 않았다. 기력을 써서 한 번 더 굴릴 수 있다.</p></div><div class="md-opts">${optB(0,'다시 굴린다','기력 -1 · 남은 기력 '+R.en,{act:'reroll',right:MD.odds(R,o.chk[0],o.chk[1],r.push).p+'%'})}${optB(1,'받아들인다','실패: '+sumFx(o.no.e),{act:'accept',c2:'no'})}</div>`}</section>`; }
    if(p==='fight'){ const F=R.F,m=MD.MOB[F.m],it=MD.intent(R),big=it.k==='heavy'||it.k==='burst',dm=MD.pdmg(R),tr=R.tr&&R.tr.on&&F.k==='trial'?MD.TRIAL[R.tr.id]:null;
      return h`<section class="md-sc md-fight"><div class="${'md-mob'+(F.k==='boss'?' boss':F.k!=='fight'?' elite':'')}"><i class="md-mobi">${sprOf(F.m)?sprTag(F.m):ic(F.k==='boss'?'skull':'swords')}</i><div><b>${m.n}</b><em class="ae-tag">${F.k==='boss'?'보스':F.k==='trial'?'위업 재현':MD.KIND[F.k]}</em><span class="md-hpb foe"><i data-w="${Math.max(0,100*F.hp/F.max)}"></i><b>${Math.ceil(F.hp)+' / '+F.max}</b></span>
          <small class="md-st">${[F.stun>0?'비틀거림':'',F.weak>0?'피해 -30%':'',F.vuln>0?'받는 피해 +30%':'',F.dotT>0?'상처 '+F.dotT+'턴':'',F.emp?'다음 내 공격 +'+F.emp+'%':''].filter(Boolean).join(' · ')}</small></div></div>
        <div class="${'md-intent'+(big?' big':it.k==='wait'?' wait':'')}"><small>${F.t+'턴 · 다음 행동'}</small><b>${it.stun?'움직이지 못한다':it.t}</b><em>${it.stun?'':intentTxt[it.k]+(it.d?' · 피해 '+(it.n>1?it.one+' × '+it.n:it.d):'')+(it.k==='guard'?' · 이번 턴 받는 피해 절반':it.k==='wait'?' · 다음 턴에 큰 공격이 온다':it.k==='curse'?' · 기력 -1':'')}</em></div>
        ${tr?h`<p class="md-trial"><b>${tr.by+'의 시련'}</b><small>${tr.d+(tr.c==='turns'?' · 지금 '+F.t+'턴째':tr.c==='lost'?' · 잃은 체력 '+F.lost+' / '+Math.floor(MD.maxHp(R)*tr.v/100):F.def?' · 이미 방어했다':'')}</small></p>`:''}
        <ol class="md-flog">${F.log.length?F.log.slice(-6).map(l=>h`<li class="${'l-'+l[0]}">${l[1]}</li>`):h`<li class="l-m">${m.d}</li>`}</ol>
        <div class="md-opts md-acts">${optB(0,'공격',"'"+MD.GEAR[R.wp.id].n+"' · 피해 "+dm+' 안팎',{act:'act',k:'atk'})}${optB(1,'방어','받는 피해 절반 · 기력 +1',{act:'act',k:'def',cls:big?'rec':''})}
          ${R.sk.map((s,i)=>optB(i,MD.SK[s.id].n,MD.SK[s.id].d,{act:'act',k:'sk',off:s.n<=0,right:s.n+' / '+MD.SK[s.id].u,cls:big&&MD.SK[s.id].e.block&&s.n>0?'rec':''}))}
          ${optB(0,'물약','체력 +'+N.pot.heal+'%',{act:'act',k:'pot',off:R.pot<=0,right:String(R.pot)})}${N.flee[F.k]&&!F.ev?optB(0,'도주','보상 없이 벗어난다 · 실패하면 그대로 맞는다',{act:'act',k:'flee',ab:'agi',right:MD.odds(R,'agi',N.flee[F.k]).p+'%'}):''}</div></section>`; }
    if(p==='reward'){ return h`<section class="md-sc"><h2>보상<em class="ae-tag">하나를 고른다</em></h2><div class="md-opts">${R.opts.map((o,i)=>{
        if(o.t==='ab') return optB(i,MD.AB[o.k][0]+' +'+N.abUp,MD.abText(R,o.k)+' → '+Math.min(N.abMax,R.ab[o.k]+N.abUp)+'('+(MD.mod(Math.min(N.abMax,R.ab[o.k]+N.abUp))>=0?'+':'')+MD.mod(Math.min(N.abMax,R.ab[o.k]+N.abUp))+')',{act:'take',ab:o.k});
        if(o.t==='sk') return optB(i,"'"+MD.SK[o.id].n+"'",MD.SK[o.id].u+'회 · '+MD.SK[o.id].d,{act:'take',tag:'스킬',sub2:'스킬 칸 '+R.sk.length+' / '+N.sk+(R.sk.length>=N.sk?' · 하나를 바꿔야 한다':'')});
        const g=MD.GEAR[o.id]; return optB(i,"'"+g.n+"'",gearLine(o.id,0),{act:'take',tag:MD.GRADE[g.g]+'급 '+(g.s==='wp'?'무구':'장신구'),cls:'g'+g.g,sub2:g.s==='wp'?"지금: '"+MD.GEAR[R.wp.id].n+"'"+(R.wp.up?' +'+R.wp.up:'')+' · 공격 피해 +'+(MD.GEAR[R.wp.id].atk+R.wp.up*N.upAtk)+' → 바뀐다(강화는 사라진다)':'장신구 칸 '+R.acc.length+' / '+N.acc+(R.acc.length>=N.acc?' · 하나를 바꿔야 한다':'')}); })}
        ${optB(-1,'건너뛴다','가중치 +'+N.skip,{act:'take',cls:'dim'})}</div></section>`; }
    if(p==='swap'){ const q=R.pend[0],sk=q.t==='sk'; return h`<section class="md-sc"><h2>${sk?'스킬 칸이 찼다':'장신구 칸이 찼다'}<em class="ae-tag">버릴 것을 고른다</em></h2><div class="md-new">${sk?h`<div class="md-skl"><b>${MD.SK[q.id].n}</b><em>${MD.SK[q.id].u+'회'}</em><small>${MD.SK[q.id].d}</small></div>`:gearCard(q.id,0)}</div>
      <div class="md-opts">${(sk?R.sk:R.acc).map((s,i)=>sk?optB(i,"'"+MD.SK[s.id].n+"'을 잊는다",MD.SK[s.id].d,{act:'swap',right:s.n+' / '+MD.SK[s.id].u}):optB(i,"'"+MD.GEAR[s].n+"'을 내려놓는다",gearLine(s,0),{act:'swap'}))}${optB(-1,'새것을 두고 간다','가중치 +'+N.skip,{act:'swap',cls:'dim'})}</div></section>`; }
    if(p==='rest'){ const c=N.upCost[R.wp.up],full=R.wp.up>=N.upMax; return h`<section class="md-sc"><h2>휴식처</h2><div class="md-txt"><p>누군가 피우다 간 불이 아직 살아 있다. 무덤에서 불을 피우는 것은 산 사람뿐이다.</p></div>
      <div class="md-opts">${optB(0,'쉰다','체력 +'+N.rest.heal+'% · 스킬 횟수 +1 · 기력 +1',{act:'rest',k:'heal'})}${optB(1,'무구를 벼린다',full?'더 벼릴 수 없다':"'"+MD.GEAR[R.wp.id].n+"' 공격 피해 +"+N.upAtk+' · 가중치 -'+c,{act:'rest',k:'forge',off:full||R.w<c,right:full?'최대':R.w<c?'가중치 부족':'+'+(R.wp.up+1)})}</div></section>`; }
    if(p==='shop'){ return h`<section class="md-sc"><h2>상인<em class="ae-tag">${'가중치 '+R.w}</em></h2><div class="md-txt"><p>「어서오세요, 손님.」 좌판은 불 옆에 펼쳐져 있다. 값은 가중치로 받는다.</p></div><div class="md-opts">${R.shop.map((it,i)=>{ const pr=MD.priceOf(R,it),no=it.sold||R.w<pr,right=it.sold?'구매 완료':'가중치 '+pr;
        if(it.t==='pot') return optB(i,'물약','전투에서 체력 +'+N.pot.heal+'% · 가진 것 '+R.pot+' / '+N.pot.max,{act:'buy',off:no||R.pot>=N.pot.max,right});
        if(it.t==='en') return optB(i,'기력을 채운다','기력 '+R.en+' → '+MD.maxEn(R),{act:'buy',off:no||R.en>=MD.maxEn(R),right});
        if(it.t==='ab') return optB(i,MD.AB[it.k][0]+' +'+N.abUp,MD.abText(R,it.k),{act:'buy',ab:it.k,off:no,right});
        if(it.t==='sk') return optB(i,"'"+MD.SK[it.id].n+"'",MD.SK[it.id].u+'회 · '+MD.SK[it.id].d,{act:'buy',tag:'스킬',off:no,right});
        const g=MD.GEAR[it.id]; return optB(i,"'"+g.n+"'",gearLine(it.id,0),{act:'buy',tag:MD.GRADE[g.g]+'급 '+(g.s==='wp'?'무구':'장신구'),cls:'g'+g.g,off:no,right,sub2:g.s==='wp'?'사면 지금 무구와 바뀐다(강화는 사라진다)':''}); })}</div>
      <div class="md-go"><button type="button" class="go" data-md="leave">떠난다</button></div></section>`; }
    if(p==='trial'){ const T=MD.TRIAL[R.tr.id],m=MD.MOB[R.tr.mob]; return h`<section class="md-sc"><h2>위업 재현<em class="ae-tag">성좌의 시련</em></h2><p class="md-sys">${"' "+T.by+MD.josa(T.by,'이/가')+" 이방인에게 위업 재현의 시련을 부과합니다. '"}</p>
      <div class="md-txt"><p>${m.d}</p></div><div class="md-trialc"><b>${"위업 재현의 시련 '"+T.n+"'"}</b><p>${'조건 : '+T.d}</p><p>${'보상 : '+(MD.GEAR[T.gift].s==='boon'?'가호':'무구')+" '"+MD.GEAR[T.gift].n+"' · "+gearLine(T.gift,0)}</p><p class="no">실패하면 기력 -2. 쓰러지지는 않는다.</p></div>
      <div class="md-opts">${optB(0,'시련을 받는다',m.n+'와의 전투 · 조건을 지켜 승리한다',{act:'trial',k:'1'})}${optB(1,'시련 없이 맞선다','전투는 피할 수 없다 · 조건도 보상도 없다',{act:'trial',k:'0',cls:'dim'})}</div></section>`; }
    return ''; };
  const endHtml=()=>{ const g=MD.mkGrave(R),P=R.pay||MD.payout(R); return h`<section class="md-end"><div class="${'md-stone big'+(R.done?' c':'')}"><small>${R.done?'돌아온 자':'여기 잠들다'}</small><b>${MD.ORIGIN[R.o].n}</b><em>${R.done?'무덤의 끝':R.floor+'층'}</em><p>${MD.epitaph(g)}</p></div>
      <div class="md-sum"><span><b>${R.kills}</b><small>처치</small></span><span><b>${R.chkOk+' / '+R.chk}</b><small>판정 성공</small></span><span><b>${R.tr&&R.tr.ok?'해냄':R.tr&&R.tr.on?'실패':'—'}</b><small>성좌의 시련</small></span><span><b>${'+'+P.coin}</b><small>코인</small></span></div>
      ${R.done?'':h`<p class="md-note">${"마지막 무구 '"+MD.GEAR[R.wp.id].n+"'"+(R.wp.up?' +'+R.wp.up:'')+'은 묘비 밑에 남는다. 다음 전사가 '+R.floor+'층에서 만난다.'}</p>`}
      <div class="md-go"><button type="button" class="go" data-md="again">새 전사</button><button type="button" class="ghost" data-md="close">돌아가기</button></div></section>`; };
  const logHtml=()=>h`<section class="md-sc md-logv"><h2>지난 글</h2><ol class="md-log">${R.log.map(l=>h`<li class="${'k-'+l[0]}">${l[1]}</li>`)}</ol></section>`;
  const render=()=>{ const v=V(); if(!v||v.hidden||!R) return; const a=v.querySelector('.md-colA'),y=a?a.scrollTop:0,k0=R.phase+'|'+R.floor+'|'+view+'|'+(R.ev||'');
    put($('md-body'),R.phase==='end'?h`<div class="md-run">${endHtml()}</div>`:h`<div class="md-run two">${top()}<div class="md-cols"><div class="md-colA">${view==='log'?logHtml():scene()}</div><div class="md-colB">${sheet()}</div></div></div>`);
    const a2=v.querySelector('.md-colA'); if(a2) a2.scrollTop=view==='log'?a2.scrollHeight:k0===lastK?y:0; lastK=k0; rollK=''; };
  const openV=()=>{ const v=V(); if(!v) return; view='run'; push=false; v.hidden=false; render(); try{ if(typeof bgmPlay==='function'&&!(typeof BOOTQ!=='undefined'&&BOOTQ.auto)&&OPT.bgf!==0) bgmPlay('tomb'); }catch(e){} };
  const commit=()=>{ M.run=R&&R.phase!=='end'?R:null; if(R) for(const id of R.seen.concat(R.used.map(x=>'e:'+x))) if(!M.seen.includes(id)) M.seen.push(id); save(); };
  const closeV=()=>{ const v=V(); if(!v||v.hidden) return; v.hidden=true; try{ if(typeof bgm!=='undefined'&&bgm&&bgmCur==='tomb') bgmStop(); }catch(e){} if(R&&R.phase!=='end') commit(); home(); if(UI.emit) UI.emit('tower'); };
  const finish=()=>{ if(R.pay) return; const P=MD.payout(R); R.pay=P; M.runs++; if(R.done) M.clears++; M.best=Math.max(M.best,R.done?N.floors:R.floor);
    for(const g of M.graves) if(R.gtook.includes(g.s)) g.u=1; M.graves.unshift(MD.mkGrave(R)); M.graves.length=Math.min(N.grave.keep,M.graves.length);
    M.recent=R.used.concat(M.recent).filter((x,i,a)=>a.indexOf(x)===i).slice(0,40); commit(); M.run=null; save();
    try{ if(typeof PF!=='undefined'&&P.coin>0){ PF.coin+=P.coin; pfSave(); } }catch(e){ later(e); } snd(R.done?'win':'lose'); };
  const after=()=>{ push=false; if(R.phase==='end') finish(); else commit(); render(); };

  /* ── 누름 ── */
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#tomb [data-md],#mdv [data-md]'):null; if(!t||t.disabled) return; const A=t.dataset.md,i=+t.dataset.i,k=t.dataset.k;
    try{
      if(A==='org'){ if(!MD.ORIGIN[k]) return; if(locked(k)) return say(MD.ORIGIN[k].n+' · '+MD.ORIGIN[k].lock+'층에 닿으면 열린다'); M.pick=k; save(); home(); return; }
      if(A==='start'||A==='again'){ if(M.run&&A==='start') return; R=MD.newRun(M,M.pick,UI.rand?Math.floor(UI.rand()*4294967296):Date.now()); commit(); openV(); return; }
      if(A==='resume'){ if(!M.run) return home(); R=M.run; openV(); return; }
      if(A==='drop'){ if(!M.run) return; if(!dropArm){ dropArm=true; home(); return; } dropArm=false; R=M.run; R.cause=''; R.phase='end'; finish(); R=null; home(); say('전사를 묻었다'); return; }
      if(A==='close'){ closeV(); return; }
      if(!R) return;
      if(A==='log'){ view=view==='log'?'run':'log'; render(); return; }
      if(A==='push'){ push=!push; render(); return; }
      if(view==='log'){ view='run'; }
      let ok=false;
      if(A==='door') ok=MD.go(R,i); else if(A==='grave') ok=MD.graveAct(R,k);
      else if(A==='opt'){ ok=MD.choose(R,i,push); if(ok&&R.res&&R.res.d) rollK='1'; }
      else if(A==='reroll'){ ok=MD.reroll(R); if(ok) rollK='1'; } else if(A==='accept') ok=MD.accept(R); else if(A==='cont') ok=MD.cont(R);
      else if(A==='act'){ ok=MD.act(R,k,i); if(ok) snd(k==='def'||k==='pot'?'ui':'hit'); }
      else if(A==='take') ok=MD.take(R,i); else if(A==='swap') ok=MD.swap(R,i); else if(A==='rest') ok=MD.rest(R,k); else if(A==='buy') ok=MD.buy(R,i); else if(A==='leave') ok=MD.leave(R);
      else if(A==='trial') ok=MD.trialGo(R,k==='1');
      if(ok) after();
    }catch(x){ later(x); } });
  /* 키보드: 숫자 = 선택지 · Enter/Space = 큰 버튼 · L = 지난 글 · G = 기력 쓰기 */
  document.addEventListener('keydown',e=>{ const v=V(); if(!v||v.hidden||!R||e.ctrlKey||e.metaKey||e.altKey) return; const a=document.activeElement,tg=a&&a.tagName; if(tg==='INPUT'||tg==='TEXTAREA') return;
    if(UI.reg&&UI.reg.top&&safe(()=>UI.reg.top(),null)&&safe(()=>UI.reg.top(),null)!=='mdv') return; const key=e.key;
    if(/^[1-9]$/.test(key)&&view==='run'){ const b=v.querySelectorAll('.md-colA .md-opts>button')[+key-1]; if(b){ e.preventDefault(); if(!b.disabled) b.click(); } }
    else if((key==='Enter'||key===' ')&&!(tg==='BUTTON'&&v.contains(a))){ const b=v.querySelector('.md-go .go:not([disabled])'); if(b){ e.preventDefault(); b.click(); } }
    else if((key==='l'||key==='L'||key==='ㅣ')&&R.phase!=='end'){ e.preventDefault(); view=view==='log'?'run':'log'; render(); }
    else if((key==='g'||key==='G'||key==='ㅎ')&&R.phase==='event'){ const b=v.querySelector('.md-push:not([disabled])'); if(b){ e.preventDefault(); b.click(); } } });

  /* ── 창 ── */
  { const d=document.createElement('div'); d.className='overlay md'; d.id='mdv'; d.hidden=true; d.setAttribute('role','dialog'); d.setAttribute('aria-label','전사의 무덤'); d.innerHTML=UI.h`<div id="md-body"></div>`; document.body.appendChild(d); }

  UI.tomb={ home, open:()=>{ if(M.run){ R=M.run; openV(); } }, close:closeV, isOpen:()=>!V().hidden,
    back:()=>{ if(view==='log'){ view='run'; render(); return; } closeV(); },
    info:()=>({best:M.best,floor:M.run?M.run.floor:0,clears:M.clears}), reload:()=>{ M=load(); home(); } };
  UI.on('page',p=>{ if(p==='tomb'){ dropArm=false; home(); } });
  for(const ev of ['ready','room']) UI.on(ev,()=>{ try{ home(); }catch(e){ later(e); } });
  try{ home(); }catch(e){ later(e); }
})();
