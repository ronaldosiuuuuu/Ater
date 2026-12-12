/* 아이콘(UI): 기기마다 다르게 보이던 글자 그림(이모지 · 딩뱃)을 같은 선 그림으로 바꾼다.
   index.html이 game/ 줄 맨 뒤 · ui/bridge.js 앞(body 끝)에서 읽는다. head에 두지 않는다(첫 그림이 늦어진다).
   UI.icon(이름, 덧class)  <svg class="ic" aria-hidden="true"><use href="#ic-이름"></use></svg>를 「안전한 글」로 돌려준다(UI.h 안에 바로 끼우거나 String으로 이어 붙인다).
                           모르는 이름이면 빈 글이다. 글 옆에 놓는 꾸밈이므로 늘 aria-hidden이다. 아이콘만 있는 단추는 그 단추에 aria-label을 단다
   UI.icon.names           가진 이름 목록
   그림은 24칸 판 · 선 굵기 1.75 · 글자 색(currentColor)을 따른다. 숨은 묶음(sprite) 하나를 body에 한 번 넣고 <use>로 가리킨다.
   이 파일보다 먼저 그려진 화면(아래 탭 줄 · 모험 칸)은 읽히자마자 한 번 다시 그린다. 셈 · 저장 · 함께 하기 메시지는 건드리지 않는다 */
(()=>{ 'use strict';
  if(!window.UI||UI.icon) return;
  const P={
    home:'<path d="M4 10.2 12 4l8 6.2V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/>',
    adv:'<path d="M2.5 20 9 10.2l3.2 4.6 2.8-4.3 6.5 9.5z"/><path d="M15 10.5V4.2l4 1.6-4 1.6"/>',
    person:'<circle cx="12" cy="8" r="3.7"/><path d="M4.8 20.2c.6-3.9 3.6-6.5 7.2-6.5s6.6 2.6 7.2 6.5"/>',
    gem:'<path d="M6.5 4h11l3.5 5.2L12 20.5 3 9.2z"/><path d="M3 9.2h18M9.3 4 8 9.2l4 11.3 4-11.3L14.7 4"/>',
    people:'<circle cx="9" cy="8.5" r="3.3"/><path d="M2.8 19.6c.5-3.4 3.1-5.6 6.2-5.6s5.7 2.2 6.2 5.6"/><path d="M15.6 5.4a3.1 3.1 0 0 1 0 6.1M17.6 14.3c2 .7 3.3 2.6 3.6 5.3"/>',
    spark:'<path fill="currentColor" stroke="none" d="M12 2.5c.8 5.6 3.2 8.4 9.5 9.5-6.3 1.1-8.7 3.9-9.5 9.5-.8-5.6-3.2-8.4-9.5-9.5 6.3-1.1 8.7-3.9 9.5-9.5z"/>',
    bell:'<path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.6 1.6H4.9z"/><path d="M10 20.6a2.2 2.2 0 0 0 4 0"/>',
    gear:'<path d="M10 5.3 10.5 2.5h3l.5 2.8 1.3.5 2.3-1.6 2.1 2.1-1.6 2.4.5 1.2 2.8.6v3l-2.8.5-.5 1.3 1.6 2.3-2.1 2.1-2.4-1.6-1.2.5-.6 2.8h-3l-.5-2.8-1.3-.5-2.3 1.6-2.1-2.1 1.6-2.4-.5-1.2-2.8-.5v-3l2.8-.6.5-1.2-1.6-2.4 2.1-2.1 2.4 1.6z"/><circle cx="12" cy="12" r="3"/>',
    sword:'<path d="M21 3l-.8 4.2-9.6 9.6-3.4-3.4 9.6-9.6z"/><path d="M4.6 11.6l7.8 7.8M8.5 15.5l-3.2 3.2"/><circle cx="4.4" cy="19.6" r="1.2"/>',
    shield:'<path d="M12 2.8 4.5 5.8v5.4c0 4.6 3.1 8.4 7.5 9.9 4.4-1.5 7.5-5.3 7.5-9.9V5.8z"/><path d="M12 6.4v12.2"/>',
    staff:'<path d="M4 20.2 13.6 10.6"/><path d="M17 2.8c.5 2.6 1.5 3.6 4.2 4.2-2.7.6-3.7 1.6-4.2 4.2-.5-2.6-1.5-3.6-4.2-4.2 2.7-.6 3.7-1.6 4.2-4.2z"/>',
    dagger:'<path d="M20 4c-1.2 3.8-4.2 7.6-8.6 10.6l-2-2C12.4 8.2 16.2 5.2 20 4z"/><path d="M7.4 11.6l5 5M8.8 15.2 4.4 19.6"/>',
    leaf:'<path d="M5 19.5C5 11 10 5.5 19.5 4.5 19 13.5 14 19 5 19.5z"/><path d="M5 19.5 13 11.5"/>',
    bow:'<path d="M7 3.2c4.6 1.6 7.6 4.9 7.6 8.8S11.6 19.2 7 20.8"/><path d="M7 3.2v17.6"/><path d="M3.2 12h16.4M17 9.4l2.6 2.6-2.6 2.6"/>',
    dice:'<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.6" cy="8.6" r="1.25" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none"/><circle cx="15.4" cy="15.4" r="1.25" fill="currentColor" stroke="none"/>',
    chev:'<path d="M9.5 6l6 6-6 6"/>',
    down:'<path d="M7 10l5 5 5-5"/>',
    x:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    back:'<path d="M15 5.5 8.5 12l6.5 6.5"/>',
    check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.2 4.2"/>',
    flame:'<path d="M12 3c.6 3.2-1.6 4.8-3.1 6.8S6.8 13.2 6.8 15.3a5.2 5.2 0 0 0 10.4 0c0-2.1-1-3.7-2-4.8-.1 1.6-.9 2.6-2.1 3.1.9-3.7-.2-7.6-1.1-10.6z"/>',
    tower:'<path d="M7.5 21V9.5L5.5 7.5V3.5h3v2h2v-2h3v2h2v-2h3v4l-2 2V21z"/><path d="M10.5 21v-4.2a1.5 1.5 0 0 1 3 0V21"/>',
    eye:'<path d="M2.5 12S6 5.6 12 5.6 21.5 12 21.5 12 18 18.4 12 18.4 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    trophy:'<path d="M8 4h8v5.5a4 4 0 0 1-8 0z"/><path d="M8 6H5.2a3 3 0 0 0 3 4.4M16 6h2.8a3 3 0 0 1-3 4.4M12 13.5v3.5M8.5 20.5h7M9.8 17h4.4"/>',
    book:'<path d="M3.8 5.6c2.7-1.5 5.5-1.5 8.2 0v14c-2.7-1.5-5.5-1.5-8.2 0z"/><path d="M20.2 5.6c-2.7-1.5-5.5-1.5-8.2 0v14c2.7-1.5 5.5-1.5 8.2 0z"/>',
    swords:'<path d="M4 4l10.6 10.6M20 4 9.4 14.6"/><path d="M12.4 16.8l4.4-4.4M11.6 16.8 7.2 12.4"/><path d="M15.6 15.6l4 4M8.4 15.6l-4 4"/>',
    refresh:'<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.6 4.4v4.2h-4.2"/>',
    bag:'<path d="M5 8h14l-1 12.5H6z"/><path d="M9 8V6.6a3 3 0 0 1 6 0V8"/>',
    menu:'<path d="M5 7h14M5 12h14M5 17h14"/>',
    clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    crown:'<path d="M4 18.5h16l1-10.5-5.2 4L12 5.5 8.2 12 3 8z"/>',
    target:'<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    list:'<rect x="4.5" y="3.5" width="15" height="17" rx="2.5"/><path d="M8.3 9.2l1.7 1.7 3.4-3.4M8.3 15.5h7.4"/>',
    gift:'<rect x="4" y="9" width="16" height="11.5" rx="1.5"/><path d="M3 9h18M12 9v11.5"/><path d="M12 9c-1.4-3.4-5.6-4.6-6-2.2C5.6 9 9.2 9 12 9zM12 9c1.4-3.4 5.6-4.6 6-2.2.4 2.2-3.2 2.2-6 2.2z"/>',
    flag:'<path d="M6 21V3.8"/><path d="M6 4.5h11l-2.6 4 2.6 4H6"/>',
    swap:'<path d="M4 8h14.5M15 4.5 18.5 8 15 11.5"/><path d="M20 16H5.5M9 12.5 5.5 16 9 19.5"/>',
    tomb:'<path d="M7 20V9a5 5 0 0 1 10 0v11"/><path d="M4.5 20h15"/><path d="M12 8.5v5M10 10.5h4"/>',
    skull:'<path d="M12 3.4c-4.4 0-7.5 3-7.5 7 0 2.4 1.1 4.2 3 5.2v3.3a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1v-3.3c1.9-1 3-2.8 3-5.2 0-4-3.1-7-7.5-7z"/><circle cx="9.3" cy="11" r="1.5"/><circle cx="14.7" cy="11" r="1.5"/><path d="M10.6 19.9v-2.4M13.4 19.9v-2.4"/>',
    rune:'<path d="M12 2.6 19.9 7.2v9.6L12 21.4 4.1 16.8V7.2z"/><path d="M12 7.6c.4 2.3 1.4 3.4 3.8 4-2.4.6-3.4 1.7-3.8 4-.4-2.3-1.4-3.4-3.8-4 2.4-.6 3.4-1.7 3.8-4z"/>',
    star:'<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
    useradd:'<circle cx="10" cy="8.5" r="3.5"/><path d="M3.5 20c.5-3.6 3.2-6 6.5-6s6 2.4 6.5 6M18.5 7v6M15.5 10h6"/>',
    medal:'<circle cx="12" cy="14.6" r="5.6"/><path d="M8.4 3.4l2.4 6M15.6 3.4l-2.4 6"/><path d="M12 12.2l.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z"/>',
    cards:'<rect x="3.5" y="6.5" width="11" height="14" rx="2"/><path d="M9 4.3l9.4 2.5c1 .3 1.6 1.3 1.4 2.3l-2.6 10"/>',
    coin:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><path d="M12 9.5v5"/>',
    chat:'<path d="M4 5.5h16v10.5H10l-4.5 3.5V16H4z"/>',
    edit:'<path d="M4 20h4.2L19 9.2 14.8 5 4 15.8z"/><path d="M12.8 7l4.2 4.2"/>',
    lock:'<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/>',
    alert:'<path d="M12 3.5 21.5 20h-19z"/><path d="M12 10v4.5M12 17.2v.1"/>',
    heart:'<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
    play:'<path d="M8 5.5v13l10-6.5z"/>',
    pause:'<path d="M8.5 5.5v13M15.5 5.5v13"/>'
  };
  const esc=UI.esc;
  UI.icon=(n,cls)=>UI.raw(Object.prototype.hasOwnProperty.call(P,n)?'<svg class="ic'+(cls?' '+esc(cls):'')+'" aria-hidden="true" focusable="false"><use href="#ic-'+n+'"></use></svg>':'');
  /* 캐릭터 초상(도트). 그림을 못 만들면 선 아이콘으로 */
  /* 캐릭터 도트 초상(r2): <px-av k="열쇠"> 칸이 화면에 붙을 때 pix.js가 그려 둔 작은 캔버스를 옮겨 그린다(그림 주소를 만들지 않는다) */
  try{ if(window.customElements&&!customElements.get('px-av')) customElements.define('px-av',class extends HTMLElement{ connectedCallback(){ if(this.firstChild) return; try{ const src=pxPortrait(this.getAttribute('k')); if(!src) return; const c=document.createElement('canvas'); c.width=src.width; c.height=src.height; c.className='ae-pxav'; c.getContext('2d').drawImage(src,0,0); this.appendChild(c); }catch(e){} } }); }catch(e){}
  UI.icon.char=(k,fb)=>{ let u=null; try{ u=window.customElements&&typeof pxPortrait==='function'?pxPortrait(k):null; }catch(e){} return u?UI.raw('<px-av k="'+UI.esc(k)+'"></px-av>'):UI.icon(fb); };
  UI.icon.names=Object.keys(P);
  /* UI.icon.el(이름, 덧class): 같은 그림을 노드로 만든다(innerHTML 없이 앞 · 뒤에 붙일 때). 모르는 이름이면 null */
  const NS='http://www.w3.org/2000/svg';
  UI.icon.el=(n,cls)=>{ if(!Object.prototype.hasOwnProperty.call(P,n)) return null; const s=document.createElementNS(NS,'svg'),u=document.createElementNS(NS,'use');
    s.setAttribute('class','ic'+(cls?' '+cls:'')); s.setAttribute('aria-hidden','true'); s.setAttribute('focusable','false'); u.setAttribute('href','#ic-'+n); s.appendChild(u); return s; };

  /* 숨은 묶음: body 끝에 한 번 */
  const put=()=>{ if(document.getElementById('ic-sprite')||!document.body) return;
    document.body.insertAdjacentHTML('beforeend',UI.h`<svg id="ic-sprite" class="ic-sprite" aria-hidden="true" focusable="false"><defs>${Object.keys(P).map(n=>UI.raw('<symbol id="ic-'+n+'" viewBox="0 0 24 24">'+P[n]+'</symbol>'))}</defs></svg>`); };

  /* 아래 탭 줄: 글자 그림 칸(<i>)을 아이콘으로. 단추 글(대전 · 캐릭터 …)은 그대로다 */
  const NAV={play:'swords',chars:'person',net:'people',yuhui:'cards',abyss:'skull',tomb:'tomb',bag:'bag',rec:'trophy',opts:'gear'};
  const nav=()=>{ document.querySelectorAll('#nav button[data-p]>i').forEach(i=>{ const n=NAV[i.parentNode.dataset.p]; if(!n||i.querySelector('.ic')) return; i.replaceChildren(UI.icon.el(n)); i.setAttribute('aria-hidden','true'); }); };

  /* 재화 줄(game/v2.9.4.js): 이 파일보다 먼저 만들어진 줄에도 코인 · 별무리 그림을 붙인다(뒤에 만드는 줄은 그 파일이 붙인다) */
  const cur=()=>{ document.querySelectorAll('.cur294>span').forEach(s=>{ if(s.querySelector('.ic')) return; const b=s.querySelector('b[data-k]'); if(b) s.prepend(UI.icon.el(b.dataset.k==='star'?'spark':'coin')); }); };

  try{ put(); nav(); cur(); if(typeof hubCard==='function') hubCard(); }catch(e){ console.error('아이콘',e); }
})();
