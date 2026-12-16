/* 모험 탭(UI.adv): 혼자 하는 놀이의 입구를 한 곳에 모은다. 등반 · 이야기 · 오늘의 도전 · 유희 · 떨어지는 나락 · 전사의 무덤 · 잔열.
   들어가면 옛 화면(#tower의 등반 · 이야기 · 도전, 유희 쪽, 나락 쪽)이 그대로 열린다. 셈 · 저장은 건드리지 않는다.
   방 안이면 세 갈래 표(UI.vm.ROLE)를 따른다: 방장은 등반이 「함께 등반」이 되고 이야기 · 도전은 흐리게, 손님은 유희 말고 흐리게 */
(()=>{ 'use strict';
  if(!window.UI||!UI.vm||UI.adv) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';

  const draw=()=>{ const el=$('adv'); if(!el) return; const v=UI.vm.homeVM(),R=UI.vm.role(),role=UI.vm.roomRole();
    const card=(a,icon,name,sub,note,o)=>h`<button type="button" class="${'ae-entry'+(o&&o.cls?' '+o.cls:'')}" data-adv="${a}"${o&&o.off?raw(' disabled'):''}><span class="ae-av">${ic(icon)}</span><span class="ae-et"><b>${name}</b><small>${sub}</small>${note?h`<em>${note}</em>`:''}</span>${ic('chev')}</button>`;
    const tw=R.tower==='co'?card('cotower','tower','함께 등반','방 사람 모두 같은 팀으로 층을 오른다','',{}):
      card('tower','tower','등반',v.tower.floor?'이어서 '+v.tower.floor+'층':'최고 '+v.tower.best+'층','층마다 보상을 고르고 길을 고른다',{off:!R.tower});
    const off=role==='solo'?'':role==='host'?'방에 있는 동안은 혼자 하는 이야기 · 도전을 할 수 없다':'방장이 시작한 판만 함께 한다';
    const html=UI.h`<div class="ae-sech"><h2>모험</h2><span>${'코인 '+v.coin.toLocaleString()+' · 별무리 '+v.star.toLocaleString()}</span></div>
      ${off?h`<p class="note ae-roomnote">${off}</p>`:''}
      <div class="ae-entries">
        ${tw}
        ${card('story','book','이야기','★ '+v.story.st+' / '+v.story.sm,'장마다 정해진 전투 · 별 둘까지',{off:!R.story})}
        ${card('daily','flame','오늘의 도전',v.daily.done?(v.daily.win?'오늘 이겼다'+(v.daily.rank?' · '+v.daily.rank:''):'오늘 졌다'):'아직 도전하지 않았다',v.daily.streak?'연속 '+v.daily.streak+'일':'',{off:!R.daily,cls:v.daily.done?'':'ae-new'})}
        ${card('yuhui','cards','유희','카드 결투 · 덱 편집 · 친구 결투','',{})}
        ${(()=>{ const n=UI.narak?UI.narak.info():{best:0,floor:0}; return card('abyss','skull','떨어지는 나락',n.floor?'이어서 '+n.floor+'층':'가장 깊이 '+n.best+'층','유물과 석판으로 가방을 꾸려 일곱 구역 35층을 내려간다',{off:role!=='solo'}); })()}
        ${(()=>{ const n=UI.tomb?UI.tomb.info():{best:0,floor:0}; return card('tomb','tomb','전사의 무덤',n.floor?'이어서 '+n.floor+'층':n.best?'최고 '+n.best+'층':'새 모험','글을 읽고 선택한다 · 어빌리티 판정과 턴제 전투로 무덤 10층을 내려간다',{off:role!=='solo',cls:n.best||n.floor?'':'ae-new'}); })()}
        ${(()=>{ const n=UI.jy?UI.jy.info():{clear:0,best:0}; if(!n.ok) return card('janyeol','flame','잔열','잠김','코드를 넣은 사람만 플레이할 수 있다 · 만드는 중'); return card('janyeol','flame','잔열','맛보기 · 4장 요르',n.clear?'클리어 '+n.clear+'회 · 최고 '+Math.floor(n.best/60)+':'+String(n.best%60).padStart(2,'0'):'울란이 되어 꺼져 가는 잔불로 절망의 실을 태운다 · 옆에서 보는 이야기 전투',{off:role!=='solo',cls:n.clear?'':'ae-new'}); })()}
      </div>`;
    if(el.__h!==String(html)){ el.__h=String(html); el.innerHTML=html; } };

  let raf=0;
  const soon=()=>{ if(raf) return; raf=(window.requestAnimationFrame||setTimeout)(()=>{ raf=0; try{ draw(); }catch(e){ setTimeout(()=>{ throw e; },0); } }); };
  for(const ev of ['pf','tower','room','ready']) UI.on(ev,soon);
  UI.on('page',p=>{ if(p==='adv') draw(); });

  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#adv [data-adv]'):null; if(!t||t.disabled) return; const A=t.dataset.adv;
    if(A==='tower'){ if(typeof towerHome==='function') towerHome(); }
    else if(A==='cotower'){ const b=$('n-qtower'); if(b) b.click(); }
    else if(A==='story'){ if(typeof storyScreen==='function') storyScreen(); }
    else if(A==='daily'){ if(typeof dailyScreen==='function') dailyScreen(); }
    else if(A==='janyeol'){ if(UI.jy) UI.jy.open(); }
    else if(A==='yuhui'||A==='abyss'||A==='tomb'){ if(typeof goPage==='function') goPage(A); } });

  /* ━━━━ 이야기 · 오늘의 도전(공용 창 #tower의 #tw-body에 그린다) ━━━━
     옛 storyScreen · dailyScreen(game/core.js)이 이것을 부른다. 누르는 단추의 표시(data-st · data-sc · data-sgo · #st-back · #dy-go · #dy-me · #dy-foe · #tw-out)와
     처리(game/core.js의 #tower 누르기 처리 · spGo · STORY · dailyOf)는 그대로다. 이야기는 지금 고른 내 캐릭터가 글 속 주인공 자리에 선다(v1.0-1.2.js spGo). */
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const nm=k=>safe(()=>CH[k].name.split(', ')[1]||CH[k].name,'?');
  const stars=n=>h`<span class="ae-stars" aria-label="${'별 '+n+' / 2'}">${[0,1].map(i=>h`<i class="${i<n?'on':''}">★</i>`)}</span>`;
  const shut=()=>h`<button class="ghost" id="tw-out" type="button">닫기</button>`;
  const show=html=>{ const el=$('tw-body'),tw=$('tower'); if(!el||!tw) return; el.innerHTML=html; tw.hidden=false; tw.scrollTop=0; };
  const sh=(small,title,sub)=>raw(typeof head==='function'?head(UI.esc(small),UI.esc(title),UI.esc(sub)):'');
  const story=(si,ci)=>{
    if(si==null){ const all=STORY.reduce((a,x)=>a+x.ch.length*2,0),got=STORY.reduce((a,x)=>a+x.ch.reduce((b,_,j)=>b+stStar(x,j),0),0);
      show(h`${sh('STORY','이야기','기록에 남은 전투를 차례로 치른다 · ★ '+got+' / '+all)}
        <div class="ae-stl">${STORY.map((x,i)=>{ const n=x.ch.reduce((b,_,j)=>b+stStar(x,j),0),m=x.ch.length*2,cl=x.ch.filter((_,j)=>stStar(x,j)>0).length;
          return h`<button type="button" class="ae-card ae-stc" data-st="${String(i)}"><span class="ae-av">${ic('book')}</span><span class="t"><b>${x.name}</b><small>${x.sub}</small>
            <span class="ae-bar ae-bar--thin ae-bar--gold"><i style="${'--w:'+Math.round(100*n/m)+'%'}"></i></span><em>${cl+' / '+x.ch.length+'장 · ★ '+n+' / '+m}</em></span>${ic('chev')}</button>`; })}</div>
        <p class="note">지금 고른 내 캐릭터가 이야기 속 주인공 역할을 맡는다. 등급이 잠긴 캐릭터는 정해진 주인공으로 싸운다.</p>
        <div class="dock">${shut()}</div>`); return; }
    const x=STORY[si]; if(!x) return;
    if(ci==null){ show(h`${sh('STORY',x.name,x.sub)}
        <div class="ae-chl">${x.ch.map((c,j)=>{ const ok=stOpen(x,j),n=stStar(x,j);
          return h`<button type="button" class="${'ae-card ae-chr'+(ok?'':' off')}" data-sc="${si+','+j}"${ok?'':raw(' disabled')}><span class="no">${String(j+1)}</span><span class="t"><b>${c.name}</b><small>${ok?c.how:'앞 장을 클리어하면 열린다'}</small>
            ${ok?h`<span class="ae-chips"><span class="ae-chip">${'★★ '+goalTxt(c.goal)}</span>${n?'':h`<span class="ae-chip ae-chip--gold">${'첫 승리 코인 '+safe(()=>STPAY.first[0],0)}</span>`}</span>`:''}</span>${stars(n)}</button>`; })}</div>
        <div class="dock"><button class="ghost" id="st-back" type="button">이야기 목록</button>${shut()}</div>`); return; }
    const c=x.ch[ci]; if(!c) return; const k=safe(()=>kOf('me'),''),mine=safe(()=>CH[k]&&!CH[k].mon&&!locked(k),false),hero=nm(c.cfg.me);
    show(h`${sh('STORY · '+x.name,(ci+1)+'장 · '+c.name,c.how)}
      <section class="ae-card ae-stx"><p>${c.src}</p></section>
      <section class="ae-card ae-stg"><div><b>★</b> 이긴다</div><div><b>★★</b> ${goalTxt(c.goal)}</div><div class="now">${'지금 ★ '+stStar(x,ci)+' / 2'}</div></section>
      <p class="sub ae-stme">${mine?'내 캐릭터 '+nm(k)+josa(nm(k),'이/가')+' '+hero+' 역할을 맡는다':'주인공 '+hero+josa(hero,'으로/로')+' 싸운다'}</p>
      <p class="note">${safe(()=>payTxt.story(x,ci),'')}</p>
      <div class="dock"><button class="go" data-sgo="${si+','+ci}" type="button">전투 시작</button><button class="ghost" data-st="${String(si)}" type="button">돌아가기</button></div>`); };

  const left=()=>{ const d=new Date(),m=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)-d,hh=Math.floor(m/36e5),mm=Math.floor(m%36e5/6e4); return hh?hh+'시간 '+mm+'분':mm+'분'; };
  const daily=()=>{ const d=today(),x=dailyOf(d),rec=PF.daily&&PF.daily.d===d?PF.daily:null,a=CH[x.me],b=CH[x.foe],paid=PF.dpay===d,dh=safe(()=>UI.store.get('ui').dh,{});
    const pay=safe(()=>DYPAY,[0,0]),days=[]; for(let i=13;i>=0;i--){ const t=new Date(Date.now()-i*864e5),k=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0'); days.push({k,v:+dh[k]||0,d:t.getDate(),now:i===0}); }
    const side=(c,who,k)=>h`<div class="${'ae-dys'+(who==='상대'?' foe':'')}"><em class="ae-tag">${who}</em><b>${nm(k)}</b><small>${c.grade+' · '+c.cls}</small></div>`;
    show(h`${sh('DAILY · '+d,'오늘의 도전',left()+' 뒤 초기화된다')}
      <section class="ae-card ae-dyc">${side(a,'나',x.me)}<span class="vs">VS</span>${side(b,'상대',x.foe)}
        <p class="ae-dym">${'1대1 단판 · '+safe(()=>MAPS[x.map].name,'')+' · 컴퓨터 어려움'}</p></section>
      <div class="ae-chips ae-dyp"><span class="${'ae-chip'+(paid?'':' ae-chip--gold')}">${paid?'오늘 첫 승 보상 받음':'첫 승 · 코인 '+pay[0]+' · 별무리 '+pay[1]}</span>
        <span class="ae-chip">${ic('flame')}${'연속 '+safe(()=>num0(PF.dstreak),0)+'일'}</span><span class="ae-chip">${'지금까지 '+safe(()=>num0(PF.dwin),0)+'승'}</span></div>
      ${rec?h`<section class="ae-card ae-dyr"><b>${'오늘 기록 · '+(rec.win?'승리 '+(rec.rank||''):'패배')}</b><small>${(+rec.t||0).toFixed(1)+'초'}</small></section>`:''}
      <section class="ae-card ae-dycal" aria-label="지난 14일"><div class="hd"><b>지난 14일</b><small>● 승리 · ○ 도전</small></div>
        <ol>${days.map(z=>h`<li class="${(z.v===2?'w':z.v===1?'p':'')+(z.now?' now':'')}"><i aria-hidden="true"></i><small>${String(z.d)}</small></li>`)}</ol></section>
      <p class="note">매일 모든 유저에게 같은 조합이 나온다. 기록은 오늘 첫 판만 남고, 보상은 오늘 첫 승리 때 한 번 받는다.</p>
      <div class="dock"><button class="go" id="dy-go" type="button">${rec?'다시 도전한다':'도전한다'}</button><button class="ghost" id="dy-me" type="button">내 스킬 보기</button><button class="ghost" id="dy-foe" type="button">상대 스킬 보기</button>${shut()}</div>`); };
  const num0=x=>Number.isFinite(+x)?+x:0;

  UI.story=(si,ci)=>story(si==null?null:+si,ci==null?null:+ci);
  UI.daily=daily;
  UI.adv=draw;
  draw();
})();
