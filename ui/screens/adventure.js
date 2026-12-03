/* 모험 탭(UI.adv): 혼자 하는 놀이의 입구를 한 곳에 모은다. 등반 · 이야기 · 오늘의 도전 · 유희 · 떨어지는 나락(곧 열림).
   들어가면 옛 화면(#tower의 등반 · 이야기 · 도전, 유희 쪽, 나락 쪽)이 그대로 열린다. 셈 · 저장은 건드리지 않는다.
   방 안이면 세 갈래 표(UI.vm.ROLE)를 따른다: 방장은 등반이 「함께 등반」이 되고 이야기 · 도전은 흐리게, 손님은 유희 말고 흐리게 */
(()=>{ 'use strict';
  if(!window.UI||!UI.vm||UI.adv) return;
  const $=id=>document.getElementById(id);
  const h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';

  const draw=()=>{ const el=$('adv'); if(!el) return; const v=UI.vm.homeVM(),R=UI.vm.role(),role=UI.vm.roomRole();
    const card=(a,icon,name,sub,note,o)=>h`<button type="button" class="${'ae-entry'+(o&&o.cls?' '+o.cls:'')}" data-adv="${a}"${o&&o.off?raw(' disabled'):''}><span class="ae-av">${ic(icon)}</span><span class="ae-et"><b>${name}</b><small>${sub}</small>${note?h`<em>${note}</em>`:''}</span>${ic('chev')}</button>`;
    const tw=R.tower==='co'?card('cotower','tower','함께 등반','방 사람 모두 같은 편으로 층을 오른다','',{}):
      card('tower','tower','등반',v.tower.floor?'이어서 '+v.tower.floor+'층':'가장 높이 '+v.tower.best+'층','층마다 보상을 고르고 길을 고른다',{off:!R.tower});
    const off=role==='solo'?'':role==='host'?'방에 있는 동안은 혼자 하는 이야기 · 도전을 쉰다':'방장이 시작한 판만 함께 한다';
    const html=UI.h`<div class="ae-sech"><h2>모험</h2><span>${'코인 '+v.coin.toLocaleString()+' · 별무리 '+v.star.toLocaleString()}</span></div>
      ${off?h`<p class="note ae-roomnote">${off}</p>`:''}
      <div class="ae-entries">
        ${tw}
        ${card('story','book','이야기','★ '+v.story.st+' / '+v.story.sm,'장마다 정해진 싸움 · 별 둘까지',{off:!R.story})}
        ${card('daily','flame','오늘의 도전',v.daily.done?(v.daily.win?'오늘 이겼다'+(v.daily.rank?' · '+v.daily.rank:''):'오늘 졌다'):'아직 안 했다',v.daily.streak?'연속 '+v.daily.streak+'일':'',{off:!R.daily,cls:v.daily.done?'':'ae-new'})}
        ${card('yuhui','cards','유희','카드 결투 · 덱 고치기 · 친구 결투','',{})}
        ${card('abyss','skull','떨어지는 나락','곧 열린다','',{cls:'ae-soon'})}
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
    else if(A==='yuhui'||A==='abyss'){ if(typeof goPage==='function') goPage(A); } });

  UI.adv=draw;
  draw();
})();
