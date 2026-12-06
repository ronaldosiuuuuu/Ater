"use strict";
/* ════════════════ 2.9.5 함께 등반 손님의 끝 화면 요약 · 상인 단추 흐리게 ════════════════
   1) 함께 등반이 끝나면 손님 화면에는 끝난 까닭 한 줄만 나왔다. 이제 넘은 층 · 가진 권능과 장비 · 이번 등반에서 받은 코인과 별무리 · 걸린 시간이 보인다.
      (손님 기기가 아는 것만 쓴다: 방장이 보내 주던 내 주머니 twme와 내 기록의 코인 · 별무리가 바뀐 양)
   2) 방장 · 혼자 하는 상인 화면에서 증표가 모자라 살 수 없는 물건도 살 수 있는 것처럼 밝게 보였다(손님 화면에서는 흐렸다). 똑같이 흐리게 한다. */
const CO295={on:false,coin0:0,star0:0,t0:0,last:null};
onMsg('client',{pre(d){ try{ if(!d||!NET.client) return; if(d.t==='twme'||(d.t==='tw'&&!d.end)){ if(!CO295.on){ CO295.on=true; CO295.coin0=PF.coin; CO295.star0=PF.star; CO295.t0=Date.now(); CO295.last=null; } if(d.t==='twme') CO295.last={pw:Array.isArray(d.pw)?d.pw.length:0,gear:d.gear&&typeof d.gear==='object'?Object.keys(d.gear).length:0,floor:+d.floor|0}; } }catch(x){} }});
{ const ci=coopInfo; coopInfo=function(d){ const r=ci.apply(this,arguments); try{ if(d&&d.end&&NET.client&&CO295.on){ CO295.on=false; const body=$('tw-body'),at=body&&body.querySelector('header'); if(at&&!body.querySelector('.sum294')){ const L=CO295.last||{pw:0,gear:0,floor:0},fl=Math.max(+d.floor|0,L.floor|0),dc=Math.max(0,PF.coin-CO295.coin0),ds=Math.max(0,PF.star-CO295.star0),sec=Math.round((Date.now()-CO295.t0)/1000);
        const rows=[['넘은 층',Math.max(0,fl-1)+'층'],['가진 권능',L.pw+'개'],['낀 장비',L.gear+'개'],['받은 코인','+'+dc.toLocaleString(),'up']]; if(ds) rows.push(['별무리','+'+ds,'up']); rows.push(['걸린 시간',sec>=60?Math.floor(sec/60)+'분 '+(sec%60)+'초':sec+'초']); if(+d.best>0) rows.push(['방장의 최고 기록',(+d.best|0)+'층']);
        at.after(tw294Chip(body,rows)); const p=document.createElement('p'); p.className='note'; p.textContent='코인과 별무리는 전투를 이길 때마다 이미 내 기록에 들어왔다. 권능과 장비는 이번 등반에서만 쓰인다.'; body.querySelector('.sum294').after(p); } } }catch(x){ console.error('함께 등반 끝 화면',x); } return r; }; }
{ const nl=netLeave; netLeave=function(){ CO295.on=false; return nl.apply(this,arguments); }; }
/* 2) 상인: 증표가 모자란 물건은 흐리게(누를 수 없다) */
{ const ts=towerScreen; towerScreen=function(lost){ const r=ts.apply(this,arguments); try{ if(!lost&&typeof TW!=='undefined'&&TW&&TW.shop) $('tw-body').querySelectorAll('[data-buy]').forEach(b=>{ const it=TW.shop[+b.dataset.buy]; if(it&&!it.sold&&(TW.gold|0)<it.price){ b.disabled=true; b.setAttribute('aria-disabled','true'); b.title='증표가 모자라다'; } }); }catch(x){} return r; }; }
