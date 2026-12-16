/* 뽑기 탭(UI.collect): 옛 가방 탭(#bag)을 뽑기 한 화면으로 다시 그리고, 뽑기 연출 · 결과 · 재림/완성 순간을 맡는다.
   UI.collect.draw()        뽑기 탭(#bag)을 그린다. 옛 drawBag()이 이것을 부른다(game/v1.0-1.2.js)
   UI.collect.result(x)     옛 gachaScreen(x)이 부른다(game/core.js). x가
                            · 뽑기 결과 목록이면 처음에는 카드를 뒤집는 연출, 다음 부름(연출이 끝났거나 「결과 보기」)에는 등급순 결과
                            · {re:k} · {done:k}면 재림 · 완성 전후 카드(#ae-momentv)
                            · 없으면 창(#tower)을 닫고 뽑기 탭으로
   차례(탭): 배너(확률 · 1번 · 10번 뽑기 · 천장 막대) → 별무리 뽑기 → 곧 재림 · 곧 완성 → 파편 · 중복 → 확률 · 규칙(접기).
   연출: 등급색 예고(뒷면이 먼저 그 등급 빛) → 뒤집기. 서사 이상은 0.4초 멈칫한 뒤 뒤집는다. 처음 얻은 캐릭터는 NEW. 휴대폰도 5×2.
         카드를 누르면 모두 뒤집고, 다 뒤집혔으면 결과로 간다. 움직임 줄이기면 처음부터 모두 뒤집혀 있다.
         연출 중에 뜬 알림(업적 · 임무)은 가리고 결과 화면 「받은 소식」 줄에 모은다(화면 칸 aetherUI의 log에도 30개까지 남긴다).
   누르는 단추는 옛 처리기가 받는다: [data-pull](game/core.js) · [data-sg](별무리 뽑기) · [data-re2](재림) · [data-dn](완성) · [data-i2](상세) · #tw-out(창 닫기).
   셈(확률 · 값 · 천장 · 난수 차례)은 건드리지 않는다. 그리는 쪽은 Math.random을 부르지 않는다 */
(()=>{ 'use strict';
  if(!window.UI||!UI.vm||UI.collect) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const later=e=>setTimeout(()=>{ throw e; },0);
  const fmt=n=>{ try{ return Number(n).toLocaleString(); }catch(e){ return String(n); } };
  const nm=k=>safe(()=>String(CH[k].name).split(', ')[1]||CH[k].name,'');
  const gcol=g=>safe(()=>GCOL[g],'#b9c3ea');
  const gord=g=>safe(()=>GORD[g],0);
  const rm=()=>document.body.classList.contains('rm');
  const S={ allGrow:false, allShard:false };   /* 펼침(메모리만) */

  /* ── 뽑기 탭 ── */
  const chk=(ok,label)=>h`<li class="${ok?'ok':''}">${ic(ok?'check':'lock')}<span>${label}</span></li>`;
  const growRow=(g,V)=>{ const c=CH[g.k],n=g.n,re=g.kind==='re',RW=safe(()=>REWIN,15);
    const sub=re?String(CH[g.k+'_r'].name).split(', ')[0]:'완성';
    return h`<li class="${'ae-grw'+(n.ok?' on':'')}" style="${'--g:'+gcol(c.grade)}">
      <button type="button" class="ae-grw-n" data-i2="${g.k}"><b>${nm(g.k)}</b><small>${(re?'재림 · ':'완성 · ')+sub}</small></button>
      <ul class="ae-need">${chk(n.w>=RW,n.w+'/'+RW+'승')}${chk(n.d>=n.nd,'중복 '+n.d+'/'+n.nd)}${chk(V.star>=n.st,'별무리 '+n.st)}</ul>
      ${n.ok?(re?h`<button type="button" class="ae-btn ae-btn--main" data-re2="${g.k}">재림</button>`:h`<button type="button" class="ae-btn ae-btn--main" data-dn="${g.k}">완성</button>`):''}</li>`; };
  const draw=()=>{ const el=$('bag'); if(!el) return; stale(); const V=UI.vm.collectVM(),D=UI.vm.dexVM();
    const pp=V.pity?Math.round(100*(V.pity-V.left)/V.pity):0;
    const rate=h`<ul class="ae-grate">${V.rate.map(([g,p])=>h`<li style="${'--g:'+gcol(g)}"><i></i>${g+' '+p+'%'}</li>`)}</ul>`;
    const ban=h`<section class="ae-gban" aria-label="캐릭터 뽑기">
      <div class="ae-gban-t"><small>별의 부름</small><b>캐릭터 뽑기</b><span>처음 나온 캐릭터는 바로 얻는다 · 가진 캐릭터는 파편 3~5개</span></div>${rate}
      <div class="ae-pity"><span>${ic('spark')}<b>${'전설 보장까지 '+V.left+'번'}</b><small>${'천장 '+V.pity}</small></span><i class="ae-mb"><i style="${'width:'+pp+'%'}"></i></i></div>
      <div class="ae-gpull"><button type="button" data-pull="1" class="${'ae-gp'+(V.coin<V.pull?' low':'')}"><b>1번 뽑기</b><small>${ic('coin')}${fmt(V.pull)}</small></button>
        <button type="button" data-pull="10" class="${'ae-gp ae-gp--10'+(V.coin<V.pull10?' low':'')}"><b>10번 뽑기</b><small>${ic('coin')}<span>${fmt(V.pull10)}</span><span>· 서사 이상 1</span></small></button></div></section>`;
    const open=V.open?h`<p class="ae-gnote">${ic('info')}<span>모든 캐릭터가 열려 있다(보상 코드) · 같은 코드를 다시 입력하면 원래대로 돌아간다</span></p>`:'';
    const sg=h`<section class="ae-gsec"><h3>별무리 뽑기 <small>${'별무리의 흔적 '+fmt(V.star)}</small></h3><p class="ae-gsub">고른 등급에서 아직 없는 캐릭터 하나를 얻는다(누가 나올지는 고를 수 없다)</p>
      <ul class="ae-sgl">${V.sg.map(x=>{ const left=x.all-x.hv,ok=left>0&&V.star>=x.cost; return h`<li style="${'--g:'+gcol(x.g)}"><span class="ae-sgn"><b>${x.g}</b><small>${x.hv+' / '+x.all}</small><i class="ae-mb"><i style="${'width:'+(x.all?Math.round(100*x.hv/x.all):0)+'%'}"></i></i></span>
        ${left?h`<button type="button" class="${'ae-btn '+(ok?'ae-btn--main':'ae-btn--ghost')}" data-sg="${x.g}">${ic('spark')}<span>${fmt(x.cost)}</span></button>`:h`<em class="ae-tag">모두 가졌다</em>`}</li>`; })}</ul></section>`;
    const G=V.grow,ok=G.filter(g=>g.n.ok),show=S.allGrow?G:ok.concat(G.filter(g=>!g.n.ok).slice(0,Math.max(0,4-ok.length)));
    const grow=h`<section class="ae-gsec" id="ae-ggrow"><h3>곧 재림 · 곧 완성 ${V.ready?h`<em class="ae-tag ae-tag--new">${'지금 '+V.ready}</em>`:''}</h3>
      ${G.length?h`<p class="ae-gsub">원래 캐릭터로 15승 · 중복 캐릭터(고화 3 · 서사 2 · 전설 1) · 별무리의 흔적. 이름을 누르면 상세 정보를 본다</p><ul class="ae-grl">${show.map(g=>growRow(g,V))}</ul>
        ${G.length>show.length||S.allGrow&&G.length>4?h`<button type="button" class="ae-more" data-a="ga-more" data-w="grow">${S.allGrow?'접기':'모두 보기 '+G.length}</button>`:''}`
       :h`<p class="ae-gsub">아직 대상이 없다. 가진 캐릭터로 싸워 이기고 중복을 모으면 여기에 뜬다.</p>`}</section>`;
    const SH=V.shard,shs=S.allShard?SH:SH.slice(0,8);
    const shard=h`<section class="ae-gsec"><h3>파편 <small>${V.SN+'개면 캐릭터(가진 캐릭터면 중복 하나)'}</small></h3>
      ${SH.length?h`<ul class="ae-shl">${shs.map(k=>{ const c=CH[k],n=safe(()=>PF.shard[k],0); return h`<li style="${'--g:'+gcol(c.grade)}"><button type="button" data-i2="${k}"><b>${nm(k)}</b><small>${n+' / '+V.SN+(safe(()=>PF.own[k],0)?'':' · 없는 캐릭터')}</small><i class="ae-mb"><i style="${'width:'+Math.min(100,Math.round(100*n/V.SN))+'%'}"></i></i></button></li>`; })}</ul>
        ${SH.length>8?h`<button type="button" class="ae-more" data-a="ga-more" data-w="shard">${S.allShard?'접기':'모두 보기 '+SH.length}</button>`:''}`:h`<p class="ae-gsub">아직 없다. 이미 가진 캐릭터를 뽑거나 레이드에서 나온다.</p>`}
      <p class="ae-gline">${ic('gem')}<span>${'중복 캐릭터 '+V.dupN+'개'+(V.dup.length?' · '+V.dup.slice(0,6).map(nm).join(' · ')+(V.dup.length>6?' …':''):'')}</span></p></section>`;
    const link=h`<button type="button" class="ae-glink" data-a="ga-dex">${ic('person')}<span>${'캐릭터 도감 '+D.own+' / '+D.all}</span>${ic('chev')}</button>`;
    const rule=h`<details class="ae-gsec ae-grule"><summary>확률 · 규칙</summary><ul>${V.rate.map(([g,p])=>h`<li>${g+' '+p+'%'}</li>`)}</ul>
      <p>신화 · 히든은 뽑기에서 나오지 않는다. 처음 나온 캐릭터는 그 자리에서 바로 얻는다. 이미 가진 캐릭터가 나오면 파편이 3~5개 나온다.</p>
      <p>${'파편 '+V.SN+'개는 「중복」 하나가 되고, 재림 · 완성에 쓴다. '+V.pity+'번 안에 전설이 한 번은 나온다(지금 '+V.left+'번 남음). 10번 뽑기에서는 서사 이상이 하나 이상 나온다.'}</p></details>`;
    const html=h`<div class="ae-ga">${ban}${open}${grow}${sg}${shard}${link}${rule}</div>`;
    const s=String(html); if(el.__h!==s){ const op=el.querySelector('.ae-grule'),wasOpen=!!(op&&op.open); el.__h=s; el.innerHTML=UI.h`${html}`; if(wasOpen){ const n=el.querySelector('.ae-grule'); if(n) n.open=true; } } };

  /* ── 연출 중 알림 모으기 ── 연출이 도는 동안(body.ae-garev) 알림 칸은 가리고, 뜬 글을 모은다 */
  let rev=null;   /* 지금 도는 연출: {fin, news:[], skip:[]} (skip = 연출 전부터 떠 있던 알림 글) */
  const grab=()=>{ const t=$('toast'); if(!rev||!t||!t.classList.contains('on')) return; const s=String(t.textContent||'').trim(); if(!s) return;
    for(const line of s.split('\n')) if(line&&!rev.news.includes(line)&&!rev.skip.includes(line)) rev.news.push(line); };
  /* 연출 창이 연출 도중 닫혔으면(뒤로 · 판 시작) 모은 것을 남기고 알림 가림을 푼다 */
  const stale=()=>{ const t=$('tower'); if(rev&&!rev.fin&&(!t||t.hidden)){ rev.fin=true; document.body.classList.remove('ae-garev'); keepNews(rev.news); rev=null; } };
  UI.on('toast',()=>{ stale(); if(rev&&!rev.fin) grab(); });   /* 옛 toast가 사건 'toast'를 낸다 */
  UI.on('reg',e=>{ if(e.shut.includes('tower')) stale(); });   /* 연출 창이 닫히면(창 등록부 사건) */
  /* 뽑기 단추를 누르는 순간(옛 처리기보다 먼저) 떠 있던 알림 글을 적어 둔다 */
  let snap=null;
  window.addEventListener('click',e=>{ const b=e.target&&e.target.closest?e.target.closest('[data-pull],[data-sg]'):null; if(!b) return; const t=$('toast');
    snap=t&&t.classList.contains('on')?String(t.textContent||'').trim().split('\n').filter(Boolean):[]; },true);
  const keepNews=L=>{ if(!L.length) return; const at=Date.now(); UI.store.put('ui',u=>{ for(const m of L) u.log.push({k:'gacha',t:String(m).slice(0,120),at}); }); };

  /* ── 뒤집기 연출 ── */
  const tower=()=>$('tower'),body=()=>$('tw-body');
  const show=()=>{ const t=tower(); if(t){ t.hidden=false; t.scrollTop=0; } };
  const reveal=res=>{ const el=body(); if(!el) return; const R={fin:false,news:[],skip:[]}; rev=R;
    R.skip=snap||[]; snap=null;   /* 뽑기 단추를 누르기 전에 이미 떠 있던 알림은 모으지 않는다(뽑기가 낸 알림은 모은다) */
    document.body.classList.add('ae-garev');
    const one=res.length===1;
    const card=r=>{ const c=CH[r.k],hi=r.got==='new'||gord(r.g)>=2; return h`<div class="${'gc'+(hi?' hi':'')+(gord(r.g)>=1?' ae-gup':'')}" style="${'--gc:'+gcol(r.g)}" data-g="${r.g}"><div class="bk"></div><div class="ft">${r.got==='new'?h`<i class="ae-gnew">NEW</i>`:''}<b>${nm(r.k)}</b><small>${r.g}${r.direct?'':r.first?h`<span class="ae-gx"> · 첫 획득</span>`:' · 파편 ×'+r.n}</small><em>${r.got==='new'?'캐릭터 획득!':r.got==='dup'?'중복 +1':r.have+' / '+safe(()=>SHARDN,10)}</em></div></div>`; };
    el.innerHTML=UI.h`${raw(head('GACHA','뽑기','카드를 누르면 모두 넘긴다'))}<div class="${'gst ae-gst'+(one?' one':'')}">${res.map(card)}</div><div class="dock"><button class="go" id="ga-skip" type="button">넘기기</button></div>`;
    show();
    const end=()=>{ if(R.fin) return; R.fin=true; grab(); const tt=$('toast'); if(tt&&R.news.length) tt.classList.remove('on');   /* 모은 알림은 결과의 「받은 소식」에 있으니 다시 띄우지 않는다 */
      document.body.classList.remove('ae-garev'); keepNews(R.news); gachaScreen(res); };
    const cs=[...el.querySelectorAll('.gc')];
    const flip=(c,i)=>{ if(R.fin||c.classList.contains('on')) return; c.classList.add('on'); const r=res[i]; sfx('reveal',gord(r.g)+(r.got==='new'?1:0)); if(r.got==='new') buzz(80); };
    const skipTxt=()=>{ const b=$('ga-skip'); if(b&&!R.fin) b.textContent='결과 보기'; };
    if(rm()){ cs.forEach(c=>c.classList.add('on','pre')); sfx('reveal',Math.max(...res.map(r=>gord(r.g)+(r.got==='new'?1:0)))); skipTxt(); }
    else { let t=350; cs.forEach((c,i)=>{ const up=gord(res[i].g)>=1; if(i) t+=one?0:260;
        setTimeout(()=>{ if(!R.fin) c.classList.add('pre'); },Math.max(0,t-220));   /* 예고: 뒷면이 먼저 그 등급 빛 */
        if(up) t+=400;                                                               /* 서사 이상은 0.4초 멈칫 */
        const at=t; setTimeout(()=>flip(c,i),at); });
      setTimeout(skipTxt,t+200); }
    el.querySelector('#ga-skip').addEventListener('click',end);
    el.querySelector('.gst').addEventListener('click',()=>{ if(cs.some(c=>!c.classList.contains('on'))) cs.forEach((c,i)=>{ c.classList.add('pre'); flip(c,i); }); else end(); }); };

  /* ── 결과(등급순) ── */
  const summary=(res,news)=>{ const el=body(); if(!el) return; const V=UI.vm.collectVM();
    const L=res.map((r,i)=>({r,i})).sort((a,b)=>(gord(b.r.g)-gord(a.r.g))||((b.r.got==='new')-(a.r.got==='new'))||(a.i-b.i)).map(x=>x.r);
    const cnt={}; for(const r of res) cnt[r.g]=(cnt[r.g]||0)+1;
    const nw=res.filter(r=>r.got==='new').length,dp=res.filter(r=>r.got==='dup').length;
    const chips=h`<div class="ae-gcnt">${['전설','서사','고화'].filter(g=>cnt[g]).map(g=>h`<span style="${'--g:'+gcol(g)}"><i></i>${g+' '+cnt[g]}</span>`)}${nw?h`<span class="new">${'새 캐릭터 '+nw}</span>`:''}${dp?h`<span>${'중복 +'+dp}</span>`:''}</div>`;
    const row=r=>{ const c=CH[r.k]; return h`<li style="${'--g:'+gcol(r.g)}"><button type="button" data-i2="${r.k}"><span class="ae-gsn"><b>${nm(r.k)}</b><small>${r.g+' '+c.cls}</small></span><span class="${'ae-gsr'+(r.got==='new'?' new':r.got==='dup'?' dup':'')}">${r.direct?'별무리로 획득 · ':r.first?'':'파편 +'+r.n+' · '}${r.got==='new'?'캐릭터 획득':r.got==='dup'?'중복 +1':r.have+' / '+V.SN}</span></button></li>`; };
    const nb=news&&news.length?h`<div class="ae-gnews"><b>${ic('bell')}알림 내역</b><ul>${news.map(t=>h`<li>${t}</li>`)}</ul></div>`:'';
    el.innerHTML=UI.h`${raw(head('GACHA','뽑기 결과','코인 '+fmt(V.coin)+' · 별무리의 흔적 '+fmt(V.star)+' · 전설 이상 보장까지 '+V.left+'번'))}${chips}<ul class="ae-gsl">${L.map(row)}</ul>${nb}
      <div class="ae-gpull ae-gpull--again"><button type="button" data-pull="1" class="${'ae-gp'+(V.coin<V.pull?' low':'')}"><b>1번 더</b><small>${ic('coin')}${fmt(V.pull)}</small></button><button type="button" data-pull="10" class="${'ae-gp ae-gp--10'+(V.coin<V.pull10?' low':'')}"><b>10번 더</b><small>${ic('coin')}${fmt(V.pull10)}</small></button></div>
      <div class="dock"><button class="go" id="tw-out" type="button">뽑기로</button></div>`;
    show(); };

  /* ── 재림 · 완성 순간: 전후 카드를 나란히 놓고 달라진 수치를 하나씩 켠다 ── */
  const momentClose=()=>{ const d=$('ae-momentv'); if(d) d.remove(); };
  const moment=(kind,k)=>{ const c=safe(()=>CH[k],null); if(!c) return; momentClose();
    const re=kind==='re',a=re&&CH[k+'_r']?CH[k+'_r']:null,hp=safe(()=>DONEHP,50),at=safe(()=>DONEATK,2);
    const A={hp:c.hp,atk:c.atk},B=re&&a?{hp:a.hp,atk:a.atk}:{hp:c.hp+hp,atk:c.atk+at};
    const card=(t,ttl,st,after)=>h`<div class="${'ae-mo-c'+(after?' after':'')}" style="${'--g:'+gcol(c.grade)}"><small>${t}</small><b>${ttl}</b>
      <ul><li style="--i:0"><span>체력</span><b>${st.hp}</b></li><li style="--i:1"><span>기본 공격</span><b>${st.atk}</b></li>${!re?h`<li style="--i:2"><span>재사용 대기시간</span><b>${after?'-10%':'—'}</b></li>`:''}</ul></div>`;
    const d=document.createElement('div'); d.className='overlay ae-sheetv ae-mov'; d.id='ae-momentv'; d.setAttribute('role','dialog'); d.setAttribute('aria-label',re?'재림했다':'완성했다');
    d.innerHTML=UI.h`<div class="wrap"><div class="ae-sh"><b>${re?'재림했다':'완성했다'}</b><span>${nm(k)}</span><button type="button" class="tb-ic" data-a="mo-x" aria-label="닫기">${ic('x')}</button></div>
      <div class="ae-mo">${card('전',String(c.name).split(', ')[0],A,false)}<span class="ae-mo-ar" aria-hidden="true">${ic('chev')}</span>${card('후',re&&a?String(a.name).split(', ')[0]:'완성',B,true)}</div>
      <p class="ae-gsub">${re?'캐릭터를 고를 때 「재림 켜기」를 켜면 재림한 모습으로 싸운다':'완성한 캐릭터로 싸우면 항상 적용된다'}</p>
      <div class="ae-sa"><button type="button" class="go" data-a="mo-x">확인</button></div></div>`;
    document.body.appendChild(d); if(!rm()) requestAnimationFrame(()=>requestAnimationFrame(()=>d.classList.add('on'))); else d.classList.add('on'); };

  /* ── 옛 gachaScreen이 부르는 곳 ── */
  const result=x=>{ try{
    if(x&&!Array.isArray(x)&&typeof x==='object'&&(x.re||x.done)){ moment(x.re?'re':'done',x.re||x.done); draw(); if(UI.detail) UI.detail.draw(); return; }
    const res=Array.isArray(x)?x:null;
    if(res) res.forEach(r=>{ if(r.n===undefined){ r.n=0; r.got='new'; r.have=0; r.direct=true; } });
    if(res&&res.length&&!res.shown){ res.shown=true; reveal(res); return; }
    if(!res||!res.length){ const t=tower(); if(t) t.hidden=true; if(typeof page!=='undefined'&&page!=='bag') goPage('bag'); else draw(); return; }
    const news=rev&&rev.fin?rev.news:[]; rev=null; summary(res,news); draw(); if(typeof page!=='undefined'&&page!=='bag') goPage('bag');
  }catch(e){ later(e); } };

  /* ── 누름 ── */
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#bag [data-a],#ae-momentv [data-a]'):null; if(!t) return; const A=t.dataset.a;
    if(A==='ga-more'){ if(t.dataset.w==='grow') S.allGrow=!S.allGrow; else S.allShard=!S.allShard; draw(); return; }
    if(A==='ga-dex'){ if(typeof goPage==='function') goPage('chars'); return; }
    if(A==='mo-x'){ momentClose(); } });
  /* 재림 · 완성 · 별무리 뽑기 · 코드가 자료를 바꾸면 다시 그린다(탭이 보일 때만) */
  for(const ev of ['pf','qol']) UI.on(ev,()=>{ const s=document.querySelector('section[data-page="bag"]'); if(s&&!s.hidden) draw(); });

  UI.collect={ draw:()=>{ try{ draw(); }catch(e){ later(e); } }, result, moment, close:momentClose };
  draw();
})();
