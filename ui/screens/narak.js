/* 떨어지는 나락 화면(UI.narak · 4.1.0): 모험 탭 → 나락 첫 화면(#abyss) · 한 판 화면(#nkv: 가방 · 보상 · 경로 · 상점 · 휴식처 · 무기 강화 · 끝) · 싸움(#nk-cv 캔버스와 조작).
   셈은 game/narak.js(NK) · game/narak-sim.js(NK.sim)가 하고 여기서는 그리고 누름을 넘기기만 한다. 저장 칸 aetherNarak(판 밖 성장 · 하던 판).
   가방: 칸을 눌러 고르고, 다른 칸을 누르면 옮기거나 서로 바꾼다. 석판을 고르면 건드리는 칸에 +n · -n이 뜬다.
   싸움은 대전 엔진과 따로 돈다(대전 셈의 난수를 쓰지 않는다). 공격은 가까운 적에게 저절로 나가고, 이동 · 대시 · 스킬만 조작한다 */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||typeof NK==='undefined'||!NK.sim||UI.narak) return;
  const $=id=>document.getElementById(id), h=UI.h, raw=UI.raw, ic=n=>UI.icon?UI.icon(n):'';
  const safe=(f,d)=>{ try{ const v=f(); return v==null?d:v; }catch(e){ return d; } };
  const later=e=>setTimeout(()=>{ throw e; },0);
  const say=(t,ms)=>{ if(typeof toast==='function') toast(t,ms||1800); };
  const snd=(k,a)=>{ try{ if(typeof sfx==='function') sfx(k,a); }catch(e){} };
  /* 셈이 보내는 고유 효과 이름 → 효과음(r3) */
  const NKS={ignite:'fire',breath:'fire',freeze:'ice',storm:'zap',starfall:'holy',holy:'holy',arcane:'holy',heal5:'heal',mend:'heal',life:'heal',shadow:'dark',soul:'dark',soulshot:'dark',after:'dark',after2:'dark',venom:'poison',wind:'wind',earth:'earth',quake:'earth',knock:'earth',blood:'blood',shield:'shield',block:'shield',counter:'crit',blade:'crit',twin:'swing',spin:'swing',third:'swing',dashatk:'dash',haste:'dash',hunt:'shot',fury:'cast',recharge:'ok',skr:'zap'};
  /* 길을 고른 뒤 그 방에 들어서는 소리 */
  const PHS={reward:'chest',shop:'coin',rest:'heal',forge:'forge',altar:'fuse',event:'page',lvup:'lvup',pact:'item',wup:'item'};
  const N=NK.N, KEY='aetherNarak';

  /* ── 저장 ── */
  const blank=()=>({v:1,best:0,runs:0,clears:0,stone:0,dep:0,dsel:0,pt:0,st:{},wp:['sword'],pick:'sword',garb:'wander',seen:[],hist:[],run:null,lab:''});
  const load=()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} const M=blank(); if(!o||typeof o!=='object'||Array.isArray(o)) return M;
    const n=(v,mx)=>Number.isFinite(v)&&v>=0?Math.min(mx,Math.floor(v)):0;
    M.best=n(o.best,N.floors); M.runs=n(o.runs,1e9); M.clears=n(o.clears,1e9); M.stone=n(o.stone,1e9); M.dep=n(o.dep,N.depth.max); M.dsel=Math.min(M.dep,n(o.dsel,N.depth.max));
    if(o.st&&typeof o.st==='object'&&o.pt===undefined){ let back=0; for(const k in NK.STAT){ const lv=n(o.st[k],N.stat.max); back+=3*lv+lv*(lv-1)/2; } M.stone=Math.min(1e9,M.stone+back); M.refund=back; }   /* v.0.0.8의 스탯(스탯마다 따로 샀다)에 쓴 나락석은 모두 돌려준다 */
    else if(o.st&&typeof o.st==='object'){ M.pt=n(o.pt,N.stat.pts); let left=M.pt; for(const k in NK.STAT){ const v=Math.min(left,n(o.st[k],N.stat.max)); M.st[k]=v; left-=v; } }
    else if(o.up&&typeof o.up==='object'){ const OLD={hp:[10,6],atk:[10,8],dice:[3,15],slot:[4,20],gold:[5,10]}; let back=0; for(const k in OLD){ const lv=n(o.up[k],OLD[k][0]); back+=OLD[k][1]*lv*(lv+1)/2; } M.stone=Math.min(1e9,M.stone+back); M.refund=back; }   /* 옛 영구 강화에 쓴 나락석은 모두 돌려준다 */
    if(Array.isArray(o.wp)) for(const w of o.wp) if(NK.WP[w]&&!M.wp.includes(w)) M.wp.push(w);
    if(M.wp.includes(o.pick)) M.pick=o.pick;
    if(typeof o.garb==='string'&&NK.GARB[o.garb]&&NK.garbOk(M,o.garb)) M.garb=o.garb;
    if(Array.isArray(o.seen)) for(const id of o.seen) if(NK.A[id]&&!M.seen.includes(id)) M.seen.push(id);
    if(Array.isArray(o.hist)) for(const x of o.hist.slice(0,8)) if(x&&typeof x==='object'&&NK.WP[x.w]) M.hist.push({w:x.w,f:n(x.f,N.floors),d:n(x.d,N.depth.max),l:n(x.l,999),k:n(x.k,1e6),c:x.c?1:0});
    if(typeof o.lab==='string'&&NK.bagFrom(o.lab)) M.lab=o.lab;
    if(o.run&&NK.okRun(o.run)) M.run=o.run; return M; };
  let M=load();
  const save=()=>{ if(typeof PFLOCK!=='undefined'&&PFLOCK) return; try{ localStorage.setItem(KEY,JSON.stringify(M)); }catch(e){} };

  /* ── 첫 화면(#abyss) ── */
  /* 무기 도트(v.0.0.4): ui/data/narak-spr.js의 표(UI.nkSpr)를 16×16 캔버스에 찍는다. 열쇠 = 무기 · 무기 + 1단계 제련 번호 · anvil. 표에 없으면 alt 글자를 쓴다 */
  const NS=UI.nkSpr||{SPR:{}},wsKey=(wp,fg)=>{ let k=wp+String(fg||''); while(k.length>wp.length&&!NS.SPR[k]) k=k.slice(0,-1); return NS.SPR[k]?k:''; };
  const sprTag=(k,cls,alt)=>NS.SPR[k]?h`<canvas class="${'nk-spr '+(cls||'')}" width="16" height="16" data-spr="${k}" aria-hidden="true"></canvas>`:(alt||'');
  const sprPaint=el=>{ el.querySelectorAll('canvas[data-spr]').forEach(c=>{ const S=NS.SPR[c.dataset.spr]; if(!S) return; const x=c.getContext('2d'); x.clearRect(0,0,16,16); S.g.forEach((row,y)=>{ for(let i=0;i<row.length&&i<16;i++){ const ch=row[i]; if(ch==='.') continue; const col=ch==='k'?(NS.K||'#0a0d1c'):S.p[ch]; if(!col) continue; x.fillStyle=col; x.fillRect(i,y,1,1); } }); }); };
  /* 첫 화면의 도트 띠(v.0.0.6): 일곱 구역이 왼쪽에서 오른쪽으로 한 단씩 내려가는 단면. 가 본 구역까지만 밝고, 최고 기록 자리에 깃발이 선다. 난수 없이 칸 번호로만 무늬를 낸다 */
  const hh=(x,y)=>{ let n=(x*374761393+y*668265263)|0; n=(n^(n>>>13))*1274126177|0; return ((n^(n>>>16))>>>0)/4294967296; };
  const heroPaint=el=>{ el.querySelectorAll('canvas[data-hero]').forEach(c=>{ const x=c.getContext('2d'),W=c.width,H=c.height,ZV=(UI.nkfx&&UI.nkfx.ZV)||[],best=+c.dataset.best||0,zb=Math.max(1,Math.min(N.zones,Math.ceil(Math.max(1,best)/N.chap))),cw=Math.floor(W/N.zones);
      x.fillStyle='#070a18'; x.fillRect(0,0,W,H); for(let i=0;i<46;i++){ const sx=Math.floor(hh(i,3)*W),sy=Math.floor(hh(i,7)*20); x.fillStyle=hh(i,11)<.3?'#c8d4ff':'#5a6a9a'; x.fillRect(sx,sy,1,1); }
      for(let z=0;z<N.zones;z++){ const V=ZV[z]||{fl:'#1b1611',f2:'#231c14',ed:'#d9a066',bg:'#0a0806'},x0=z*cw,top=16+z*6,on=z<zb;
        x.fillStyle=V.fl; x.fillRect(x0,top,cw,H-top); for(let yy=top+3;yy<H;yy+=3) for(let xx=x0;xx<x0+cw;xx+=3) if(hh(xx+z*17,yy)<.42){ x.fillStyle=V.f2; x.fillRect(xx,yy,3,3); }
        x.fillStyle=V.bg; x.fillRect(x0,top+2,1,H-top); x.fillRect(x0+cw-1,top+8,1,H-top); x.fillStyle=V.ed; x.fillRect(x0,top,cw,1); x.globalAlpha=.45; x.fillRect(x0,top+1,cw,1); x.globalAlpha=1;
        for(let k=0;k<3;k++){ const sx=x0+3+Math.floor(hh(z,k+20)*(cw-8)),len=2+Math.floor(hh(z,k+30)*5); x.fillStyle=V.f2; x.fillRect(sx,top+1,2,len); x.fillRect(sx,top+1+len,1,2); }
        { const tx=x0+cw-7,ty=top-5; x.fillStyle='#2a1c14'; x.fillRect(tx,ty+2,1,3); x.fillStyle=V.ed; x.fillRect(tx-1,ty,3,2); x.fillStyle='#fff6d6'; x.fillRect(tx,ty+1,1,1); x.globalAlpha=.14; x.fillStyle=V.ed; x.fillRect(tx-4,ty-3,9,9); x.globalAlpha=1; }
        if(!on){ x.globalAlpha=.62; x.fillStyle='#070a18'; x.fillRect(x0,0,cw,H); x.globalAlpha=1; } }
      { const z=zb-1,fx=z*cw+Math.floor(cw/2)-6,fy=16+z*6; if(best>0){ x.fillStyle='#c9b39a'; x.fillRect(fx,fy-11,1,11); x.fillStyle='#e3c377'; x.fillRect(fx+1,fy-11,5,3); x.fillRect(fx+1,fy-8,3,1); } }
      { const gx=6,gy=16; x.fillStyle='#16324a'; x.fillRect(gx+1,gy-3,2,3); x.fillRect(gx+4,gy-3,2,3); x.fillStyle='#2b86b8'; x.fillRect(gx,gy-9,7,6); x.fillStyle='#e3c377'; x.fillRect(gx,gy-5,7,1); x.fillStyle='#8fe9ff'; x.fillRect(gx+1,gy-14,6,5); x.fillStyle='#f0d2b0'; x.fillRect(gx+3,gy-12,4,3); x.fillStyle='#16324a'; x.fillRect(gx+4,gy-11,1,1); x.fillRect(gx+6,gy-11,1,1);
        const S=NS.SPR[c.dataset.wp]; if(S) S.g.forEach((row,y)=>{ for(let i=0;i<16&&i<row.length;i++){ const ch=row[i]; if(ch==='.') continue; const col=ch==='k'?(NS.K||'#0a0d1c'):S.p[ch]; if(col){ x.fillStyle=col; x.fillRect(gx+6+i,gy-19+y,1,1); } } }); } }); };
  /* 유물마다의 도트(v.0.0.8): ui/data/narak-relic-spr.js의 틀 T · 덧그림 O · 유물 → [틀, 강조색, 뒤집기, 덧그림, x, y] K. 몸 빛깔은 계열 색에서 만든다 */
  const NR=UI.nkRel||{T:{},O:{},K:{}}, RACC=['#f2c94c','#7fe0ff','#ff5f6d','#c79bff','#8fe37a','#ffffff'];
  const mixc=(a,b,t)=>{ const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)),A=p(a),B=p(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); };
  /* 유물 몸 빛깔(Oklab 단계): a = 계열 색(밝기 0.80까지 · 노랑은 0.845) · b = 0.14 어둡게 + 색상 12°를 푸른 쪽으로(노랑은 주황 쪽으로) · c = 0.12 밝게 + 색상 12°를 노란 쪽으로.
     포인트 색이 몸 색과 너무 가까우면(Oklab 거리 0.12 미만) RACC의 다음 색을 쓴다 */
  const relPal=(()=>{ const memo={},lin=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4),gam=c=>c<=.0031308?12.92*c:1.055*Math.pow(c,1/2.4)-.055,
      lab=hx=>{ const [r,g,b]=[1,3,5].map(i=>lin(parseInt(hx.slice(i,i+2),16)/255)),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
        return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s]; },
      rgb=(L,A,B)=>{ const l=(L+.3963377774*A+.2158037573*B)**3,m=(L-.1055613458*A-.0638541728*B)**3,s=(L-.0894841775*A-1.291485548*B)**3;
        return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s]; },
      inG=v=>v.every(t=>t>-1e-4&&t<1+1e-4),
      lch=(L,C,H)=>{ const f=c=>rgb(L,c*Math.cos(H*Math.PI/180),c*Math.sin(H*Math.PI/180)); let lo=0,hi=C,v=f(C); if(!inG(v)){ for(let i=0;i<16;i++){ const md=(lo+hi)/2; if(inG(f(md))) lo=md; else hi=md; } v=f(lo); }
        return '#'+v.map(c=>Math.round(Math.max(0,Math.min(1,gam(c)))*255).toString(16).padStart(2,'0')).join(''); },
      turn=(hu,to,d)=>{ const t=((to-hu+540)%360)-180; return hu+Math.sign(t)*Math.min(Math.abs(t),d); },
      dE=(p,q)=>{ const A=lab(p),B=lab(q); return Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2])*100; };
    return (f,acc)=>{ const key=f+'|'+acc; if(memo[key]) return memo[key];
      const fc=(NK.FAM[f]||[])[1]||'#aeb6cc',[L0,A0,B0]=lab(fc),C=Math.hypot(A0,B0),H=(Math.atan2(B0,A0)*180/Math.PI+360)%360,yel=H>70&&H<130,L=Math.min(L0,yel?.845:.8);
      const a=lch(L,C,H),b=lch(L-.14,C*(yel?1:1.1),turn(H,yel?40:265,12)),c=lch(Math.min(.93,L+.12),C*.8,turn(H,75,12));
      let i=RACC[acc|0]?acc|0:0; for(let n=0;n<RACC.length&&dE(RACC[i],a)<12;n++) i=(i+1)%RACC.length; const x=RACC[i];
      return memo[key]={o:'#120a1c',a,b,c,x,k:mixc(x,'#000000',.45),w:'#ffffff',m:'#aeb6cc',n:'#5d6480',d:'#a5713f',e:'#5f3d22'}; }; })();
  const relPaint=el=>{ el.querySelectorAll('canvas[data-rel]').forEach(c=>{ const id=c.dataset.rel,K=NR.K[id],a=NK.A[id],T=K&&NR.T[K[0]]; if(!T||!a) return; const P=relPal(a.f,K[1]),x=c.getContext('2d'); x.clearRect(0,0,16,16);
    T.forEach((row,y)=>{ for(let i=0;i<16&&i<row.length;i++){ const col=P[row[i]]; if(!col) continue; x.fillStyle=col; x.fillRect(K[2]?15-i:i,y,1,1); } });
    const O=K[3]&&NR.O[K[3]]; if(O) O.forEach((row,y)=>{ for(let i=0;i<row.length;i++){ const col=P[row[i]]; if(!col) continue; x.fillStyle=col; x.fillRect((K[4]|0)+i,(K[5]|0)+y,1,1); } }); }); };
  const put=(el,html)=>{ if(!el) return; const s=String(html); if(el.__h!==s){ el.__h=s; el.innerHTML=UI.h`${html}`; sprPaint(el); relPaint(el); heroPaint(el); } };
  /* 펼친 접기(<details data-dk>)는 다시 그려도 그대로 둔다: 그리기 전 상태를 읽고(dkState) 그린 뒤 되돌린다(dkApply) */
  const dkState=el=>{ const o={}; if(el) el.querySelectorAll('details[data-dk]').forEach(d=>{ o[d.dataset.dk]=d.open; }); return o; };
  const dkApply=(el,o)=>{ if(el) el.querySelectorAll('details[data-dk]').forEach(d=>{ const v=o[d.dataset.dk]; if(v!=null&&d.open!==v) d.open=v; }); };
  const home=()=>{ const el=$('abyss'); if(!el) return; const R=M.run,inRoom=safe(()=>UI.vm.roomRole()!=='solo',false);
    const wps=Object.keys(NK.WP).map(k=>{ const w=NK.WP[k],own=M.wp.includes(k),on=M.pick===k,arm=!own&&armed('wp:'+k); return h`<button type="button" class="${'nk-wp'+(on?' on':'')+(own?'':' lock')+(arm?' arm':'')}" data-nk="wp" data-k="${k}" aria-pressed="${String(on)}">${sprTag(wsKey(k,''),'wp')}<b>${w.n}</b><small>${own?w.d:arm?'한 번 더 누르면 나락석 '+N.wpCost[k]+'개로 해금한다':'나락석 '+N.wpCost[k]+'개로 해금'}</small><small>${'스킬 · '+w.sk[0]+' — '+w.sk[1]+' (쿨타임 '+w.sk[2]+'초)'}</small>${own?'':h`<em>${ic('lock')}</em>`}</button>`; });
    const spt=NK.statPt(M),sused=NK.statUsed(M),sfree=spt-sused,sfull=spt>=N.stat.pts,scost=NK.statCost(spt);
    const ups=Object.keys(NK.STAT).map(k=>{ const D=NK.STAT[k],lv=NK.statLv(M,k),full=lv>=N.stat.max,pe=D[2],pk=Object.keys(pe)[0],nx=N.stat.at.findIndex(a=>lv<a);
      return h`<div class="${'nk-st'+(full?' full':'')}" data-k="${k}" title="${D[1]}"><div class="nk-sth"><b>${D[0]}</b><em>${lv+' / '+N.stat.max}</em><span class="nk-stpm"><button type="button" class="ghost" data-nk="stdn" data-k="${k}" aria-label="${D[0]+' 1 내리기'}"${lv<1?raw(' disabled'):''}>−</button><button type="button" class="ghost" data-nk="up" data-k="${k}" aria-label="${D[0]+' 1 올리기'}"${full||sfree<1?raw(' disabled'):''}>+</button></span></div>
        <div class="nk-stb" role="img" aria-label="${D[0]+' '+lv+' / '+N.stat.max}">${Array.from({length:N.stat.max},(_,i)=>h`<i class="${(i<lv?'on':'')+(N.stat.at.includes(i+1)?' ms':'')}"></i>`)}</div>
        <p class="nk-stv">${'1점마다 '+NK.ST[pk][0]+' '}<b>${'+'+pe[pk]+NK.ST[pk][1]}</b>${' · 지금 '}<b>${'+'+(Math.round(pe[pk]*lv*10)/10)+NK.ST[pk][1]}</b></p>
        ${nx>=0?h`<p class="nk-stn"><em>${N.stat.at[nx]}</em>${NK.statFx(D[3][nx])}</p>`:h`<p class="nk-stn done">보너스를 모두 받았다</p>`}<details class="nk-more" data-dk="${'st:'+k}"><summary>보너스 전체</summary><ul class="nk-stm">${N.stat.at.map((a,i)=>h`<li class="${lv>=a?'on':''}"><b>${a}</b><span>${NK.statFx(D[3][i])}</span></li>`)}</ul></details></div>`; });
    const stp=h`<div class="${'nk-stp'+(sfree>0?' has':'')}">${sfree>0?h`<p class="nk-stph">${'남은 포인트 '+sfree+' · 아래 스탯의 +로 찍는다'}</p>`:''}<span class="nk-stpn"><b>${sfree}</b><small>${'남은 포인트 · 구매 '+spt+' / '+N.stat.pts}</small></span><button type="button" class="nk-up" data-nk="stbuy"${sfull||M.stone<scost?raw(' disabled'):''}><span><b>${sfull?'포인트를 모두 샀다':'포인트 구매'}</b><small>${'보유 나락석 '+M.stone+(!sfull&&M.stone<scost?' · '+(scost-M.stone)+'개 부족':'')}</small></span><em>${sfull?'MAX':'나락석 '+scost}</em></button>${sused?h`<button type="button" class="ghost" data-nk="streset">다시 찍기</button>`:''}</div>`;
    const ds=dkState(el),dA=armed('drop');
    put(el,h`<div class="nk-home">
      <header class="nk-hd"><canvas class="nk-hero" width="224" height="64" data-hero data-best="${M.best}" data-wp="${M.pick}" role="img" aria-label="${'일곱 구역 단면 · 최고 기록 '+M.best+'층'}"></canvas><small>NARAK</small><h1>떨어지는 나락</h1><p>세상이 버린 것들은 전부 아래로 떨어진다. 소모라의 밑바닥에서 이계의 틈까지, 일곱 구역 서른다섯 층.</p></header>
      <div class="nk-sum"><span><b>${M.best}</b><small>최고 층</small></span><span><b>${M.clears}</b><small>완주</small></span><span><b>${M.stone}</b><small>나락석</small></span><span><b>${M.seen.length}<small class="nk-of">${'/'+Object.keys(NK.A).length}</small></b><small>발견 유물</small></span></div>
      ${inRoom?h`<p class="note">방에 들어가 있는 동안에는 나락으로 내려갈 수 없다.</p>`:''}
      ${R?h`<div class="nk-go"><button type="button" class="go" data-nk="resume"${inRoom?raw(' disabled'):''}>${'이어서 하기 · '+Math.max(1,R.floor)+'층'}</button><button type="button" class="${'ghost'+(dA?' arm':'')}" data-nk="drop">${dA?'한 번 더 누르면 포기한다':'포기하기'}</button></div>`
        :h`<div class="nk-ready">${sprTag(wsKey(M.pick,''),'big')}<span><b>${NK.WP[M.pick].n}</b><small>${NK.WP[M.pick].d}</small><small>${'스킬 · '+NK.WP[M.pick].sk[0]+' · 의상 '+NK.GARB[M.garb][0]+(M.dsel?' · 심도 '+M.dsel:'')}</small></span><button type="button" class="go" data-nk="start"${inRoom?raw(' disabled'):''}>내려가기</button></div><h3 class="nk-h3">무기</h3><div class="nk-wps">${wps}</div><p class="nk-lore">${NK.WP[M.pick].lore}</p><details class="nk-fgd" data-dk="hfgt"><summary>${NK.WP[M.pick].n+' 제련 트리 · 21종'}</summary><p class="nk-hint">${'구역 1 · 2 · 3에서 모루를 한 번씩 만난다('+N.forge.at.map(f=>f+'층').join(' · ')+'을 지난 뒤). 1단계에서 선택한 형태에 따라 2단계가, 2단계에 따라 3단계가 정해진다.'}</p>${fgTree(M.pick,'')}</details><h3 class="nk-h3">의상 <small>${Object.keys(NK.GARB).filter(k=>NK.garbOk(M,k)).length+' / '+Object.keys(NK.GARB).length+' · 작은 능력이 하나씩 붙는다'}</small></h3><div class="nk-wps nk-garbs">${Object.keys(NK.GARB).map(k=>{ const g=NK.GARB[k],ok=NK.garbOk(M,k),on=M.garb===k; return h`<button type="button" class="${'nk-wp nk-garb'+(on?' on':'')+(ok?'':' lock')}" data-nk="garb" data-k="${k}" aria-pressed="${String(on)}"><b>${g[0]}</b><small>${ok?NK.descGarb(k):NK.garbNeed(k)}</small>${ok?'':h`<em>${ic('lock')}</em>`}</button>`; })}</div><p class="nk-lore">${NK.GARB[M.garb][1]}</p>${M.dep>0?h`<h3 class="nk-h3">심도 <small>${M.dsel?'적 체력 +'+N.depth.hp[M.dsel]+'% · 적 피해 +'+N.depth.dmg[M.dsel]+'% · 나락석 +'+N.depth.stone[M.dsel]+'%'+(M.dsel>=N.depth.elite?' · 일반 방에도 엘리트':''):'기본 난이도'}</small></h3><div class="nk-deps" role="group" aria-label="심도 선택">${Array.from({length:M.dep+1},(x,i)=>h`<button type="button" class="${'nk-dep'+(M.dsel===i?' on':'')}" data-nk="dep" data-i="${i}" aria-pressed="${String(M.dsel===i)}">${i?'심도 '+i:'기본'}</button>`)}</div>`:''}<div class="nk-go nk-recap"><span>${NK.WP[M.pick].n+' · '+NK.GARB[M.garb][0]+' · '+(M.dsel?'심도 '+M.dsel:'기본 난이도')}</span><button type="button" class="go" data-nk="start"${inRoom?raw(' disabled'):''}>내려가기</button></div>`}
      <h3 class="nk-h3">스탯 <small>${'구매 '+spt+' / '+N.stat.pts}</small></h3>${M.refund?h`<p class="nk-hint">${'스탯 방식이 바뀌어 예전에 쓴 나락석 '+M.refund+'개를 돌려받았다. 포인트를 다시 살 수 있다.'}</p>`:''}${stp}<p class="nk-hint">찍은 포인트는 언제든 다시 나눌 수 있다.</p><div class="nk-sts">${ups}</div>
      ${M.hist.length?h`<h3 class="nk-h3">지난 도전 <small>${'최근 '+M.hist.length+'판'}</small></h3><ul class="nk-hist">${M.hist.map(x=>h`<li class="${x.c?'c':''}"><b>${x.c?'완주':x.f+'층'}</b><span>${NK.WP[x.w].n+(x.d?' · 심도 '+x.d:'')}</span><small>${'Lv.'+x.l+' · 처치 '+x.k}</small></li>`)}</ul>`:''}
      <div class="nk-go"><button type="button" class="ghost" data-nk="lab"${inRoom?raw(' disabled'):''}>연습 가방</button><button type="button" class="ghost" data-nk="dex">유물 · 석판 도감</button><button type="button" class="ghost" data-nk="help">도움말</button></div>
    </div>`); dkApply(el,ds); };

  /* ── 한 판 화면 ── */
  let fuseA=null,R=null,sel=null,view='run',pickI=-1,famK='',hp0=0,lastK='',fromRun=0,infoOpen=null,lockT=0,runY=null;
  /* 두 번 눌러야 하는 버튼(무기 해금 · 포기하기 · 판매 · 가방 비우기): 누른 것은 화면 노드가 아니라 여기(armS)에 적고 3초 뒤 풀린다 */
  let armS='',armT=0,armTm=0;
  const armed=k=>armS===k&&performance.now()-armT<3000;
  const redraw=()=>{ const v=V(); if(v&&!v.hidden) render(); else home(); };
  const armOn=k=>{ armS=k; armT=performance.now(); clearTimeout(armTm); armTm=setTimeout(()=>{ if(armS===k){ armS=''; redraw(); } },3050); };
  const armOff=()=>{ armS=''; clearTimeout(armTm); };
  const V=()=>$('nkv');
  /* 넓은 화면(두 단): 고를 것 · 고른 물건의 정보 · 세트 효과는 왼쪽 단, 가방은 오른쪽 단 */
  const NKWQ='(min-width:900px),(orientation:landscape) and (min-width:640px)';
  const wideV=()=>!!(window.matchMedia&&matchMedia(NKWQ).matches);
  const selIt=()=>sel&&R?(sel[0]==='b'?R.bag[sel[1]]:R.tray[sel[1]])||null:null;
  const gl=it=>it&&it.t==='a'&&NR.K[it.id]&&NR.T[NR.K[it.id][0]]?raw('<canvas class="nk-rel" width="16" height="16" data-rel="'+it.id+'" aria-hidden="true"></canvas>'):UI.nkfx?raw(UI.nkfx.icon(it)):it.t==='a'?NK.FAM[NK.item(it).f][2]:'▦';
  /* 돌린 석판의 이름: 이름에 든 방향을 돌린 만큼 바꾼다(가로 ↔ 세로 · 오른쪽 → 아래쪽 …). 방향 낱말이 없으면 ↻각도를 붙인다 */
  const DIRW=['오른쪽','아래쪽','왼쪽','위쪽'];
  const nmOf=it=>it&&it.fx&&NK.T[it.fx]?nm1(it)+' + '+nm1({t:'t',id:it.fx,r:((it.r|0)+(it.fr|0))&3}):nm1(it);
  const nm1=it=>{ const d=NK.item(it),q=it&&it.t==='t'?(it.r|0)&3:0; if(!d) return ''; if(!q) return d.n; let hit=false,n=d.n.replace(/오른쪽|아래쪽|왼쪽|위쪽/g,w=>{ hit=true; return DIRW[(DIRW.indexOf(w)+q)&3]; }); if(q&1) n=n.replace(/가로|세로/g,w=>{ hit=true; return w==='가로'?'세로':'가로'; }); return hit?n:n+' ↻'+(q*90)+'°'; };
  /* 효과 글을 칩으로(v.0.0.5): 「이름(풀이) +값」을 · 로 이은 글을 조각마다 이름 · 값으로 가른다. 「~한다. 」로 시작하는 자리 조건은 따로 한 줄.
     값의 색: 커질수록 손해인 이름(간격 · 쿨타임 · 받는 피해 증가)은 +가 빨강, 그 밖에는 -가 빨강이다 */
  const INV=/(간격|쿨타임|쿨타임 증가|받는 피해 증가)$/;
  const fxCut=t=>{ t=String(t||''); const ci=t.indexOf('. '); return ci>0&&ci<60&&/다$/.test(t.slice(0,ci))?[t.slice(0,ci),t.slice(ci+2)]:['',t]; };
  const fxP=x=>{ const m=/^(.*?)\s*(\([^()]*\))?\s*([+-]\d[\d.]*[^\s\d]*)$/.exec(x); return m&&m[1]?{n:m[1],u:m[2]||'',v:m[3],neg:(m[3][0]==='-')!==INV.test(m[1].trim())}:{n:x,u:'',v:'',neg:false}; };
  const fxH=t=>{ const c=fxCut(t); return h`${c[0]?h`<span class="nk-cond">${c[0]}</span>`:''}<span class="nk-fxs">${c[1].split(' · ').filter(Boolean).map(x=>{ const p=fxP(x); return p.v?h`<span class="nk-fx"><i>${p.n}${p.u?h`<u>${p.u}</u>`:''}</i><b class="${p.neg?'neg':''}">${p.v}</b></span>`:h`<span class="nk-fx txt">${x}</span>`; })}</span>`; };
  /* 키보드 번호(1~9): 카드 · 경로에 붙는 작은 딱지와 그 번호(data-kn) */
  const kn=n=>n>=0&&n<9?h`<kbd class="nk-kn" aria-hidden="true">${n+1}</kbd>`:'';
  const knA=n=>n>=0&&n<9?raw(' data-kn="'+(n+1)+'"'):'';
  /* 유물 레벨 표: 지금 · 다음 · 최대 레벨의 수치를 한 줄씩 맞춰 본다. 줄 수가 다르면 옛 칩으로 */
  const fxRows=t=>fxCut(t)[1].split(' · ').filter(Boolean).map(fxP);
  const lvTab=(id,lv,mx)=>{ const L=Math.max(1,Math.min(lv,mx)),A=fxRows(NK.descA(id,L)),B=L<mx?fxRows(NK.descA(id,L+1)):null,C=L+1<mx?fxRows(NK.descA(id,mx)):null,cond=fxCut(NK.descA(id,L))[0];
    if(!A.length||A.some(a=>!a.v)||(B&&(B.length!==A.length||B.some(b=>!b.v)))||(C&&(C.length!==A.length||C.some(c=>!c.v)))) return fxH(NK.descA(id,L));
    const hd=lv<=0?'Lv.1':L>=mx?'Lv.'+L+' ★':'지금 Lv.'+L;
    return h`${cond?h`<span class="nk-cond">${cond}</span>`:''}<table class="nk-lvtab"><thead><tr><th scope="col">효과</th><th scope="col">${hd}</th>${B?h`<th scope="col">${'Lv.'+(L+1)+(L+1>=mx?' ★':'')}</th>`:''}${C?h`<th scope="col">${'최대 Lv.'+mx}</th>`:''}</tr></thead><tbody>${A.map((a,j)=>h`<tr><th scope="row">${a.n}${a.u?h`<u>${a.u}</u>`:''}</th><td class="${a.neg?'neg':''}">${a.v}</td>${B?h`<td class="${'nx'+(B[j].neg?' neg':'')}">${B[j].v}</td>`:''}${C?h`<td class="${'mx'+(C[j].neg?' neg':'')}">${C[j].v}</td>`:''}</tr>`)}</tbody></table>${L>=mx&&lv>0?h`<small class="nk-mxn">최대 레벨 · 더 올려도 늘지 않는다</small>`:''}`; };
  /* 세트 효과 목록: 켜진 단계와 다음 단계만 먼저, 나머지는 접는다(all = 모두 펼친다 · 도감). 6개의 「고유」는 따로 상자로 */
  const setH=(f,n,all)=>{ const S=NK.SET[f],nx=S.find(s=>s[0]>n);
    const row=s=>{ const on=n>=s[0],t=NK.descSet(f,s[0]),k=t.indexOf(' · 고유 '),base=k<0?t:t.slice(0,k),ux=k<0?'':t.slice(k+6),isN=!all&&s===nx;
      return h`<li class="${on?'on':isN?'nx':''}"><em>${s[0]}</em><div>${on?h`<span class="nk-sr">발동 중</span>`:''}${fxH(base)}${ux?h`<p class="nk-setx"><b>세트 고유</b>${ux}</p>`:''}${isN?h`<small>${(s[0]-n)+'개 더'}</small>`:''}</div></li>`; };
    const main=all?S:S.filter(s=>n>=s[0]||s===nx),rest=all?[]:S.filter(s=>!main.includes(s));
    return h`<ol class="nk-setv">${main.map(row)}</ol>${rest.length?h`<details class="nk-more" data-dk="${'setr:'+f}"><summary>${'나머지 단계 '+rest.length+'개'}</summary><ol class="nk-setv">${rest.map(row)}</ol></details>`:''}`; };
  /* 석판 모양: 가운데(석판) · 오르는 칸(초록) · 내리는 칸(빨강). 줄 · 열 전체를 건드리는 석판은 글만 둔다 */
  const slabMap=it=>{ const t=NK.T[it.id]; if(!t||!t.c||!t.c.length) return ''; const t2=it.fx&&NK.T[it.fx],c=NK.rotC(t.c,(it.r|0)&3).concat(t2&&t2.c?NK.rotC(t2.c,((it.r|0)+(it.fr|0))&3):[]); let e=1; for(const x of c) e=Math.max(e,Math.abs(x[0]),Math.abs(x[1])); const Mp=new Map(); for(const x of c) Mp.set(x[0]+','+x[1],(Mp.get(x[0]+','+x[1])||0)+x[2]);
    let s=''; for(let y=-e;y<=e;y++) for(let x=-e;x<=e;x++){ const v=Mp.get(x+','+y); s+=x===0&&y===0?'<i class="o"></i>':v==null||!v?'<i></i>':'<i class="'+(v>0?'p':'m')+'">'+(e<=1?(v>0?'+':'')+v:'')+'</i>'; }
    return raw('<span class="nk-smap n'+(2*e+1)+'" role="img" aria-label="석판이 레벨을 바꾸는 칸">'+s+'</span>'); };
  /* 계열 칩(한 줄 · 켜진 세트는 계열 색 테 · 하나 남았으면 초록 숫자)과 펼친 세트 패널 */
  const famBlock=st=>{ const F=Object.keys(st.fam).sort((a,b)=>st.fam[b]-st.fam[a]); if(!F.length) return '';
    const chips=F.map(f=>{ const n=st.fam[f],nx=NK.SET[f].find(x=>x[0]>n),lit=n>=NK.SET[f][0][0],near=nx&&nx[0]-n===1;
      return h`<button type="button" class="${'nk-fam'+(famK===f?' on':'')+(lit?' lit':'')+(near?' near':'')}" data-nk="fam" data-k="${f}" data-f="${f}" aria-expanded="${String(famK===f)}" aria-label="${NK.FAM[f][0]+' 세트 효과 보기 · '+n+'개'}"><b><i>${NK.FAM[f][2]}</i>${NK.FAM[f][0]}</b><em>${n}${nx?h`<small>${' / '+nx[0]}</small>`:''}</em></button>`; });
    const f=famK&&st.fam[famK]?famK:'';
    return h`<h4 class="nk-sub">세트 효과</h4><div class="nk-famc">${chips}</div>${f?h`<div class="nk-setl nk-setp" data-f="${f}"><div class="nk-seth"><b>${NK.FAM[f][2]+' '+NK.FAM[f][0]}</b><em class="ae-tag">${'가방에 '+st.fam[f]+'개'}</em><em class="ae-tag">${(()=>{ const o=NK.famOdds(R).find(x=>x.f===f); return '등장 '+(o?(o.p*100).toFixed(1):'0')+'%'+(o&&st.fam[f]>=N.adapt.full?' · 덤 없음':o&&o.b?' · 덤 +'+Math.round(o.b*100)+'%':''); })()}</em><button type="button" class="tb-ic nk-ix" data-nk="fam" data-k="${f}" aria-label="세트 효과 닫기">${ic('x')}</button></div>${setH(f,st.fam[f],false)}<details class="nk-more" data-dk="famlore"${wideV()?raw(' open'):''}><summary>계열 설명 · 용어</summary><p class="nk-lore">${NK.FAM[f][3]}</p>${kwHtml(NK.FAMKW[f],NK.FAM[f][0]+' 계열의 용어')}</details></div>`:h`<p class="nk-hint nk-famh">계열을 누르면 세트 효과를 본다.</p>`}`; };
  /* 가방 칸 표시의 범례(아무것도 고르지 않았을 때) */
  const legendH=()=>h`<p class="nk-hint nk-leg">물건을 눌러 선택하고 놓을 칸을 누른다. 끌어서 옮겨도 된다.<span class="nk-legs"><span><i class="nk-lv">3</i>레벨</span><span><i class="nk-lv max">5★</i>최대 레벨</span><span><i class="nk-tbp">+2</i>석판 보너스</span><span><i class="nk-ovb">초과 +2</i>최대 레벨을 넘긴 레벨</span><span><i class="nk-pl">+1</i>제단</span><span><i class="nk-off">중복</i>효과 없음</span></span></p>`;
  /* 가방 칸 하나: 귀퉁이마다 배지 하나(왼쪽 위 제단 · 오른쪽 위 석판 보너스 · 오른쪽 아래 레벨 · 왼쪽 아래 등급 점), 효과 없는 칸은 아래 빨간 띠 */
  const cellHtml=(i,st,O,RE,RA,SRC)=>{ const it=R.bag[i],open=O.has(i),d=NK.item(it),on=sel&&sel[0]==='b'&&sel[1]===i,r0=RE?RE.get(i):0,re=r0?r0:null;
    let inner='',dead=false,why='',lv=0;
    if(!open) inner=h`<i class="nk-lk">${ic('lock')}</i>`;
    else if(it&&it.t==='a'){ const mx=d.mx,tb=(st.tb&&st.tb[i])|0,ov=(st.ov&&st.ov[i])|0; lv=st.lv[i]; dead=lv<=0;
      why=dead?(st.dup&&st.dup.has(i)?'중복':d.cond&&!NK.condOk(d.cond,i,R.bag,R.open)?'자리':'비활성'):'';
      inner=h`<i class="nk-gl">${gl(it)}</i>${it.p?h`<s class="nk-pl">${'+'+it.p}</s>`:''}${tb?h`<s class="${'nk-tbp'+(tb<0?' neg':'')}">${(tb>0?'+':'')+tb}</s>`:''}${!dead&&ov>0?h`<s class="nk-ovb">${'초과 +'+ov}</s>`:''}${dead?h`<em class="nk-off">${why}</em>`:h`<em class="${'nk-lv'+(lv>=mx?' max':lv>1?' up':'')}">${lv+(lv>=mx&&mx>1?'★':'')}</em>`}`; }
    else if(!it&&st.te&&st.te[i]&&re==null) inner=h`<s class="${'nk-tbe'+(st.te[i]<0?' neg':'')}">${(st.te[i]>0?'+':'')+st.te[i]}</s>`;
    else if(it){ dead=!NK.reach(R.bag,R.open,i).on; if(dead) why='비활성'; inner=h`<i class="nk-gl">${gl(it)}</i>${dead?h`<em class="nk-off">비활성</em>`:''}`; }
    const nm=it?nmOf(it):'',lab=!open?'잠긴 칸':it?nm+(it.t==='a'?(dead?' · 효과 없음('+why+')':' · 레벨 '+lv+' / 최대 '+d.mx+(st.ov&&st.ov[i]?' · 넘침 '+st.ov[i]:'')):dead?' · 효과 없음':' · 석판'):'빈칸'+(st.te&&st.te[i]?' · 놓으면 레벨 '+(st.te[i]>0?'+':'')+st.te[i]:'');
    const alt=R.phase==='altar'&&it&&it.t==='a'?(NK.baseLv(it)<d.mx?' alt':' altx'):'';
    return h`<button type="button" class="${'nk-c'+(open?'':' lock')+(it?' has r'+d.r:'')+(it&&it.t==='t'?' tb':'')+(on?' on':'')+(dead?' dead':'')+alt+(SRC&&SRC.has(i)?' src':'')+(re!=null?(re>0?' rv rvp':' rv rvm'):RA&&RA.has(i)?(RA.get(i)>0?' rz':' rzm'):'')}" data-nk="cell" data-i="${i}"${it&&it.t==='a'?raw(' data-f="'+d.f+'"'):''}${open?'':raw(' disabled')} aria-label="${lab}" title="${open?lab:''}">${inner}${re!=null?h`<u class="${re>0?'p':'m'}">${(re>0?'+':'')+re}</u>`:''}</button>`; };
  const board=W=>{ const st=NK.stats(R),O=NK.openSet(R.open),s=selIt(); let RE=null,SRC=null,RA=null;
    if(sel&&sel[0]==='b'&&s&&s.t==='t'){ const r=NK.reach(R.bag,R.open,sel[1]); RE=new Map(); for(const [j,v] of r.L) RE.set(j,(RE.get(j)||0)+v); }
    if(sel&&sel[0]==='b'&&s&&s.t==='a'){ SRC=new Set(); for(let i=0;i<R.bag.length;i++) if(R.bag[i]&&R.bag[i].t==='t'&&O.has(i)){ const r=NK.reach(R.bag,R.open,i); if(r.on&&r.L.some(x=>x[0]===sel[1])) SRC.add(i); } }
    if(!RE){ RA=new Map(); for(let i=0;i<R.bag.length;i++) if(R.bag[i]&&R.bag[i].t==='t'&&O.has(i)){ const r=NK.reach(R.bag,R.open,i); if(r.on) for(const [j,v] of r.L) RA.set(j,(RA.get(j)||0)+v); } }
    const cells=[],rows=Math.min(N.maxRows,NK.lastRow(R.open)+(R.open%N.W===0?2:1)); for(let i=0;i<N.W*rows;i++) cells.push(cellHtml(i,st,O,RE,RA,SRC));
    const TN=Math.max(N.tray,R.tray.length),over=R.tray.length>N.tray,tray=[];
    for(let i=0;i<TN;i++){ const it=R.tray[i],d=NK.item(it),on=sel&&sel[0]==='t'&&sel[1]===i;
      tray.push(h`<button type="button" class="${'nk-c tr'+(it?' has r'+d.r:'')+(it&&it.t==='t'?' tb':'')+(on?' on':'')+(i>=N.tray?' ovr':'')}" data-nk="tray" data-i="${i}" title="${it?nmOf(it):''}"${it&&it.t==='a'?raw(' data-f="'+d.f+'"'):''} aria-label="${it?nmOf(it)+(i>=N.tray?' · 넘친 칸':''):'빈 보관함 칸'}">${it?h`<i class="nk-gl">${gl(it)}</i>`:''}</button>`); }
    const fc=freeCells().length,bA=R.tray.length&&fc?h`<button type="button" class="ghost" data-nk="auto">${'자동 배치 · '+Math.min(R.tray.length,fc)+'개'}</button>`:'',bS=R.lab?'':h`<button type="button" class="ghost" data-nk="stats">스테이터스<kbd class="nk-kk">C</kbd></button>`;
    return h`<div class="nk-bd"><p class="nk-cap"><b>${'가방 '+R.open+'칸'}</b>${R.open<NK.ORDER.length?h`<small>보스 · 상점 · 보상 · 휴식처에서 확장</small>`:''}</p><div class="${'nk-grid'+(RE?' pv':'')}" role="group" aria-label="가방">${cells}</div>
      <div class="${'nk-tray'+(TN>N.tray?' wide':'')}"><small>${'보관함 '+R.tray.length+' / '+N.tray}${over?h`<b class="nk-trw bad">넘쳤다 · 가방에 놓거나 판매한다</b>`:R.tray.length&&!R.lab?h`<b class="nk-trw">가방에 놓아야 효과가 있다</b>`:''}</small>${tray}</div>
      ${bS||bA?h`<div class="nk-auto">${bS}${bA}</div>`:''}${W?(sel?'':legendH()):h`${sel?infoHtml(st,false):legendH()}${famBlock(st)}`}</div>`; };
  /* 제련 트리(v.0.0.4): 무기 하나의 마디를 모두 보여 준다. fg = 지금까지 고른 길(없으면 빈 글) */
  const fgTree=(wp,fg)=>{ fg=String(fg||''); const row=(L,pre,st)=>h`<ul class="${'nk-fgl s'+st}">${L.map((nd,i)=>{ const id=pre+i,on=!!fg&&fg.startsWith(id),nx=!on&&fg===pre; return h`<li class="${(on?'on':nx?'nx':id.startsWith(fg)?'':'off')}"><b>${sprTag(wsKey(wp,id),'sm')}${nd.n}${on?h`<u>제련함</u>`:''}</b><small>${fxH(NK.fgDesc(nd,st))}</small>${NK.WT[wp]&&NK.WT[wp][id]?h`<small class="nk-wtl"><em>${'특성 '+(st+1)}</em>${NK.WT[wp][id].map(u=>u[0]).join(' · ')}</small>`:''}${nd.c.length?row(nd.c,id,st+1):''}</li>`; })}</ul>`; return h`<div class="nk-fgt">${row(NK.FG[wp],'',0)}</div>`; };
  const fgCard=(nd,i,st)=>{ const on=pickI===i,pre=String(R.fg||''); return h`<button type="button" class="${'nk-opt nk-fgo'+(on?' on':'')}" data-nk="opt" data-i="${i}"${knA(i)} aria-pressed="${String(on)}"><i class="nk-gl">${sprTag(wsKey(R.wp,pre+i),'',"⚒")}</i>${kn(i)}<span class="nk-ob"><span class="nk-ot"><b>${nd.n}</b>${nd.c.length?'':h`<em class="ae-tag is-mute">마지막 단계</em>`}</span>${nd.d?h`<span class="nk-od">${nd.d}</span>`:''}${fxH(NK.fgDesc(nd,st))}${nd.c.length?h`<span class="nk-oset">${'다음 제련 → '+nd.c.map(c=>c.n).join(' · ')}</span>`:''}${on&&nd.c.length?h`<ul class="nk-fgn">${nd.c.map((c,j)=>h`<li><b>${sprTag(wsKey(R.wp,pre+i+j),'sm')}${c.n}</b>${fxH(NK.fgDesc(c,st+1))}</li>`)}</ul>`:''}</span></button>`; };
  const itemText=(it,lv)=>it.t==='t'?NK.descSlab(it):NK.descA(it.id,lv||1);
  /* 용어 풀이: 글에 나온 능력치(또는 용어 이름)로 NK.KW를 찾아 뜻을 붙인다 */
  const kwHtml=(L,ttl)=>L&&L.length?h`<div class="nk-kw">${ttl?h`<small>${ttl}</small>`:''}${L.map(k=>h`<p><b>${NK.KW[k][0]}</b>${NK.KW[k][1]}</p>`)}</div>`:'';
  const kwOfItem=it=>{ if(!it||it.t!=='a') return []; const d=NK.item(it); return (d.u?['uniq']:[]).concat(d.cond?['spot']:[],NK.kwOf(Object.keys(d.e))); };
  const grH=r=>h`<em class="${'nk-gr r'+r}"><i>${'◆'.repeat(r)}</i>${NK.RAR[r]}</em>`;
  const pwOf=(it,d)=>it.t==='a'?NK.power(d):NK.powerT(d);
  const famsH=()=>R&&R.fams?h`<p class="nk-fams"><em>${'이번 판의 계열 '+R.fams.length+'종'}</em>${R.fams.map(f=>h`<span class="ae-tag nk-ft" data-f="${f}">${NK.FAM[f][2]+' '+NK.FAM[f][0]}</span>`)}</p>`:'';
  /* 고른 물건의 정보: 머리 줄(이름 · 등급 · 레벨 · ✕) → 효과 없음의 까닭 → 효과(접힘: 칩 · 펼침: 레벨 표) → 버튼 줄. 휴대폰은 접힌 채로 가방 아래에 붙는다 */
  const infoHtml=(st,W)=>{ const it=selIt(); if(!it) return ''; const d=NK.item(it),inBag=sel[0]==='b',open=infoOpen==null?!!W:infoOpen,rel=it.t==='a';
    const lv=!rel?1:inBag?st.lv[sel[1]]:Math.min(d.mx,NK.baseLv(it)),rOn=!rel&&inBag?NK.reach(R.bag,R.open,sel[1]).on:true;
    const why=rel&&inBag&&lv<=0?(st.dup&&st.dup.has(sel[1])?'같은 고유 유물이 이미 가방에 있다. 판매하거나 상점의 유물 강화 재료로 쓴다.':d.cond&&!NK.condOk(d.cond,sel[1],R.bag,R.open)?NK.ACOND[d.cond]+'. 지금 자리는 조건에 맞지 않는다.':'석판 때문에 레벨이 0이 되었다. 석판을 옮기거나 돌린다.'):!rel&&!rOn?'석판의 조건이 맞지 않아 효과가 없다. 자리를 옮긴다.':'';
    const tb=rel&&inBag?(st.tb&&st.tb[sel[1]])|0:0,raw0=1+(it.p|0)+tb;
    const head=h`<div class="nk-in"><i class="nk-gl"${rel?raw(' data-f="'+d.f+'"'):''}>${gl(it)}</i><b class="${'r'+d.r}">${nmOf(it)}</b>${grH(d.r)}${rel?h`<em class="${'ae-tag nk-lvtag'+(inBag&&lv<=0?' is-bad':lv>=d.mx?' max':'')}">${inBag&&lv<=0?'효과 없음':'Lv.'+lv+' / '+d.mx+(lv>=d.mx&&d.mx>1?' ★':'')}</em>${inBag&&lv>0&&(st.ov&&st.ov[sel[1]])>0?h`<em class="ae-tag is-bad">${'초과 +'+st.ov[sel[1]]}</em>`:''}`:h`<em class="${'ae-tag'+(rOn?'':' is-bad')}">${rOn?'석판':'효과 없음'}</em>`}${inBag?'':h`<em class="ae-tag is-mute">보관함 · 효과 없음</em>`}<button type="button" class="tb-ic nk-ix" data-nk="unsel" aria-label="선택 해제">${ic('x')}</button></div>`;
    const meta=open?h`<div class="nk-om">${rel?h`<em class="ae-tag nk-ft" data-f="${d.f}">${NK.FAM[d.f][0]}</em>`:''}<em class="ae-tag is-mute">${'위력 '+pwOf(it,d)}</em>${d.u?h`<em class="ae-tag nk-uq">고유</em>`:''}${it.p?h`<em class="ae-tag is-sel">${'제단 +'+it.p}</em>`:''}</div>${rel&&inBag&&!why&&(it.p||tb)?h`<p class="nk-lvb"><span>기본 1</span>${it.p?h`<span class="pl">${'제단 +'+it.p}</span>`:''}${tb?h`<span class="${tb<0?'neg':'tb'}">${'석판 '+(tb>0?'+':'')+tb}</span>`:''}<b>${'= '+Math.max(0,raw0)}</b>${raw0>d.mx?h`<small class="neg">${'최대 '+d.mx+' · 초과 '+(raw0-d.mx)+'레벨(적용되지 않는다)'}</small>`:''}</p>`:''}`:'';
    const fx=rel?(open?lvTab(it.id,inBag?lv:Math.max(1,lv),d.mx):fxH(itemText(it,Math.max(1,lv)))):h`<span class="nk-tbx">${slabMap(it)}<span class="nk-od">${itemText(it)}</span></span>`;
    const kw=kwOfItem(it),more=open&&(d.lore||kw.length)?h`<details class="nk-more" data-dk="info"${W?raw(' open'):''}><summary>설명 · 용어</summary>${d.lore?h`<p class="nk-lore">${d.lore}</p>`:''}${kwHtml(kw,'용어')}</details>`:'';
    const acts=[],sk='sell:'+sel[0]+sel[1],sa=armed(sk);
    if(R.phase==='altar'&&rel){ const mxd=NK.baseLv(it)>=d.mx; acts.push(h`<button type="button" class="ae-btn ae-btn--main" data-nk="ench"${mxd?raw(' disabled'):''}>${mxd?'최대 레벨':'레벨 +1 (남은 '+(R.alt|0)+')'}</button>`); }
    if(R.phase==='shop'&&!R.lab){ const ei=R.shop.findIndex(x=>x.k==='ench'&&!x.sold); if(rel&&ei>=0){ const c=NK.priceOf(R,R.shop[ei]),mxd=NK.baseLv(it)>=d.mx; acts.push(h`<button type="button" class="ae-btn" data-nk="buy" data-i="${ei}"${mxd||R.gold<c?raw(' disabled'):''}>${mxd?'최대 레벨':'강화 +1 (골드\u00a0'+c+')'}</button>`); }
      if((Array.isArray(R.jar)?R.jar.length:0)<2) acts.push(h`<button type="button" class="ae-btn" data-nk="jarput">항아리에 넣기</button>`); }
    if(!rel&&(NK.canRot(it.id)||it.fx&&NK.canRot(it.fx))) acts.push(h`<button type="button" class="ae-btn" data-nk="rot">돌리기 ↻</button>`);
    if(!rel&&!it.fx&&NK.fuseOk(R)&&R.bag.concat(R.tray).some(b=>b&&b!==it&&b.t==='t'&&!b.fx)) acts.push(h`<button type="button" class="${'ae-btn'+(fuseA?' arm':'')}" data-nk="fuse">${fuseA?'합칠 석판을 누른다 (취소)':'석판 합치기'}</button>`);
    acts.push(h`<button type="button" class="${'ae-btn nk-sell'+(sa?' arm':'')}" data-nk="sell">${R.lab?'빼기':sa?'한 번 더 누르면 판매':'판매 (골드\u00a0'+(N.sell[d.r]+(it.fx&&NK.T[it.fx]?N.sell[NK.T[it.fx].r]:0))+')'}</button>`);
    if(inBag&&R.tray.length<N.tray) acts.push(h`<button type="button" class="ae-btn" data-nk="totray">보관함으로</button>`);
    acts.push(h`<button type="button" class="ae-btn ae-btn--ghost nk-moreb" data-nk="info" aria-expanded="${String(open)}">${open?'접기':'자세히'}</button>`);
    return h`<div class="${'nk-info'+(why?' dead':'')+(open?' open':' cmp')}" role="region" aria-label="${'선택한 물건 · '+nmOf(it)}">${head}${why?h`<p class="nk-why"><b>효과 없음</b>${why}</p>`:''}${meta}<div class="nk-ifx">${fx}</div>${more}<div class="nk-ia">${acts}</div></div>`; };
  /* 카드의 세트 진행 한 줄: 놓으면 켜지는 단계(초록) · 남은 개수 · 고유 유물이 겹치면 빨강 */
  const setLine=(it,d,fc,nx,own)=>{ if(it.t!=='a') return ''; const F=NK.FAM[d.f][0];
    if(own&&d.u) return h`<span class="nk-oset bad">이미 가진 고유 유물 · 겹쳐도 효과 없음</span>`;
    return h`${nx?(nx[0]-fc===1?h`<span class="nk-oset up">${'놓으면 '+F+' '+nx[0]+'세트 발동'}</span>`:h`<span class="nk-oset">${F+' '+fc+' / '+nx[0]+' · '+(nx[0]-fc)+'개 더'}</span>`):h`<span class="nk-oset">${F+' 세트 모두 발동 중'}</span>`}${own?h`<span class="nk-oset mute">${'같은 유물 '+own+'개 보유 · 겹쳐 적용'}</span>`:''}`; };
  /* 보상 · 상자 · 레벨 업 · 상점의 카드: 아이콘 | 이름 · 등급 · 값 / 딱지 / 효과 칩 / 세트 진행 / (선택하면) 설명 · 용어 */
  const optCard=(it,i,price,sold,n)=>{ const d=NK.item(it),on=pickI===i,rel=it.t==='a',fc=rel?(NK.stats(R).fam[d.f]||0):0,nx=rel?NK.SET[d.f].find(x=>x[0]>fc):null,own=rel?R.bag.concat(R.tray).filter(b=>b&&b.t==='a'&&b.id===it.id).length:0,poor=price!=null&&!sold&&price>R.gold;
    return h`<button type="button" class="${'nk-opt r'+d.r+(rel?'':' tb')+(on?' on':'')+(sold?' sold':'')}" data-nk="opt" data-i="${i}"${sold?'':knA(n)}${rel?raw(' data-f="'+d.f+'"'):''}${sold?raw(' disabled'):''} aria-pressed="${String(on)}"><i class="nk-gl">${gl(it)}</i>${sold?'':kn(n)}<span class="nk-ob"><span class="nk-ot"><b>${nmOf(it)}</b>${grH(d.r)}${price!=null?h`<em class="${'nk-price'+(poor?' poor':'')}">${sold?'구매 완료':h`${ic('coin')}${price}`}</em>`:''}</span>
      <span class="nk-om">${rel?h`<em class="ae-tag nk-ft" data-f="${d.f}">${NK.FAM[d.f][0]}</em><em class="ae-tag is-mute">${'최대 Lv.'+d.mx}</em>`:h`<em class="ae-tag is-mute">석판</em>`}<em class="ae-tag is-mute">${'위력 '+pwOf(it,d)}</em>${d.u?h`<em class="ae-tag nk-uq">고유</em>`:''}${it.sale?h`<em class="ae-tag is-ok">${it.sale+'% 할인'}</em>`:''}${it.main?h`<em class="ae-tag is-sel">주력 계열</em>`:''}${poor?h`<em class="ae-tag is-bad">${'골드 '+(price-R.gold)+' 부족'}</em>`:''}</span>
      ${rel?fxH(itemText(it,1)):h`<span class="nk-tbx">${slabMap(it)}<span class="nk-od">${itemText(it,1)}</span></span>`}${setLine(it,d,fc,nx,own)}${on&&d.lore?h`<span class="nk-lore">${d.lore}</span>`:''}${on?kwHtml(kwOfItem(it)):''}</span></button>${price!=null&&on&&!sold?h`<div class="nk-buyb"><button type="button" class="go" data-nk="buyput" data-main="1"${poor?raw(' disabled'):''}>구매 · 가방에 놓기</button><button type="button" class="ghost" data-nk="buysel"${poor?raw(' disabled'):''}>구매 · 보관함으로</button></div>`:''}`; };
  const bagCard=i=>{ const on=pickI===i; return h`<button type="button" class="${'nk-opt r2 nk-bag2'+(on?' on':'')}" data-nk="opt" data-i="${i}"${knA(i)} aria-pressed="${String(on)}"><i class="nk-gl">＋</i>${kn(i)}<span class="nk-ob"><span class="nk-ot"><b>가방 확장</b></span><span class="nk-om"><em class="ae-tag is-ok">가방 칸 +2</em></span><span class="nk-od">${'가방 칸이 두 칸 늘어난다 · '+R.open+' → '+(R.open+2)+'칸'}</span></span></button>`; };
  /* 상점의 물건 아닌 것(서비스): [그림, 이름, 효과 한 줄, 지금 살 수 없는 까닭] */
  const utilInfo=it=>{ const k=it.k,s=selIt();
    if(k==='potion') return ['♥','회복 물약','마시면 체력 '+Math.round(N.heal.potion*100)+'% 회복 · '+(R.pot|0)+' / '+N.pot.max+'개',(R.pot|0)>=N.pot.max?'물약을 더 들 수 없다':''];
    if(k==='dice') return ['⚂','주사위','보상 다시 뽑기 +1',''];
    if(k==='cell'){ const left=Math.max(0,N.shopCell-(R.shopCell|0)); return ['＋','가방 확장','가방 칸 +1 · '+R.open+' → '+(R.open+1)+'칸 · 이 상점에서 '+left+'번 더',left?'':'이 상점에서는 더 살 수 없다']; }
    if(k==='ench'){ const ok=s&&s.t==='a',mxd=ok&&NK.baseLv(s)>=NK.item(s).mx; return ['✦','유물 강화',ok?nmOf(s)+' 레벨 +1':'유물을 먼저 선택한다 · 레벨 +1',!ok?'가방이나 보관함의 유물을 선택한다':mxd?'이미 최대 레벨이다':'']; }
    if(k==='heal') return ['✚','치료','체력 '+Math.round(N.heal.potion*100)+'% 회복 · 상점마다 한 번',R.hp>=NK.stats(R).max?'체력이 이미 가득하다':''];
    return ['?',k,'','']; };
  const utilCard=(it,i,n)=>{ const u=utilInfo(it),p=NK.priceOf(R,it),poor=!it.sold&&p>R.gold,off=!!it.sold||!!u[3]||poor;
    return h`<button type="button" class="${'nk-opt util'+(it.sold?' sold':'')+(off&&!it.sold?' off':'')}" data-nk="buy" data-i="${i}"${it.sold?'':knA(n)}${off?raw(' disabled'):''}><i class="nk-gl">${u[0]}</i>${it.sold?'':kn(n)}<span class="nk-ob"><span class="nk-ot"><b>${u[1]}</b><em class="${'nk-price'+(poor?' poor':'')}">${it.sold?(it.k==='heal'?'받음':'최대'):h`${ic('coin')}${p}`}</em></span><span class="nk-od">${u[2]}</span>${!it.sold&&(u[3]||poor)?h`<span class="nk-no">${u[3]||'골드 '+(p-R.gold)+' 부족'}</span>`:''}</span></button>`; };
  /* 항아리: 넣은 것 · 나올 것 · 넣기 / 꺼내기 / 돌리기 */
  const jarH=()=>{ const J=Array.isArray(R.jar)?R.jar:[],it=selIt(),c=NK.jarCost(R),r=J[0]?NK.item(J[0]).r:0,up=J.length>1;
    return h`<div class="nk-jar"><div class="nk-jarh"><i class="nk-gl">⚱</i><span><b>항아리</b><p>넣은 것을 같은 등급의 다른 것으로 바꾼다. 같은 등급 둘을 넣으면 한 등급 위의 것 하나가 나온다.</p></span></div>
      <div class="nk-jars">${[0,1].map(i=>J[i]?h`<span class="${'nk-jarc r'+NK.item(J[i]).r}">${gl(J[i])}<b>${nmOf(J[i])}</b>${grH(NK.item(J[i]).r)}</span>`:h`<span class="nk-jarc empty">${i?'둘째 칸(선택) · 넣으면 한 등급 위':'첫째 칸'}</span>`)}</div>
      ${J.length?h`<p class="nk-jaro">${'→ '+NK.RAR[Math.min(4,r+(up?1:0))]+' 등급 '+(J[0].t==='a'?'유물':'석판')+' 하나'}</p>`:''}<p class="nk-ah">${it?'넣을 것: '+nmOf(it):'가방이나 보관함의 물건을 선택하고 「넣기」를 누른다.'}</p>
      <div class="nk-act"><button type="button" class="ghost" data-nk="jarput"${it&&J.length<2?'':raw(' disabled')}>넣기</button><button type="button" class="ghost" data-nk="jarout"${J.length?'':raw(' disabled')}>꺼내기</button><button type="button" class="go" data-nk="jarroll"${J.length&&R.gold>=c?'':raw(' disabled')}>${'돌리기 (골드\u00a0'+c+')'}</button></div></div>`; };
  /* 구역 진행 줄: 이 구역의 다섯 층(끝은 보스) */
  const zoneMap=ch=>{ const f0=(ch-1)*N.chap,L=[]; for(let i=1;i<=N.chap;i++){ const f=f0+i; L.push(h`<i class="${(f<R.floor||(f===R.floor&&R.phase!=='fight')?'done':f===R.floor?'now':'')+(i===N.chap?' boss':'')}"></i>`); }
    return h`<div class="nk-map" role="img" aria-label="${'제'+ch+'구역 '+N.chap+'층 가운데 '+Math.max(0,Math.min(N.chap,R.floor-f0))+'층'}"><small>${'제'+ch+'구역'}</small>${L}<small>${NK.ZONE[ch-1][2]}</small></div>`; };
  const status=()=>{ const st=NK.stats(R),ch=NK.chapOf(Math.max(1,R.floor)),low=R.hp<=st.max*.3; return h`<div class="nk-top"><button type="button" class="tb-ic" data-nk="out" aria-label="나가기(진행 상황은 저장된다)">${ic('back')}</button>
      <span class="nk-fl"><b>${R.floor?R.floor+'층':'입구'}</b><small>${NK.ZONE[ch-1][0]+(R.dep?' · 심도 '+R.dep:'')}</small></span>
      <span class="${'nk-hp'+(low?' low':'')}" role="progressbar" aria-label="체력" aria-valuemin="0" aria-valuemax="${st.max}" aria-valuenow="${Math.round(R.hp)}"><i data-w="${Math.round(100*R.hp/st.max)}"></i><b>${Math.round(R.hp)+' / '+st.max}</b></span>
      <span class="nk-res"><b>${ic('coin')}${R.gold}</b><b>${ic('dice')}${R.dice}</b><button type="button" class="nk-pot" data-nk="drink" aria-label="${'물약 마시기 · '+(R.pot|0)+'개'}"${(R.pot|0)>0&&R.phase!=='fight'?'':raw(' disabled')}>${'♥ '+(R.pot|0)}</button></span><button type="button" class="tb-ic" data-nk="stats" aria-label="스테이터스 보기(C)">${ic('list')}<small>스테이터스</small></button></div>
      <div class="nk-hud2">${zoneMap(ch)}<div class="nk-xpr"><b>${'Lv.'+(R.lv||1)}</b><span role="progressbar" aria-label="경험치" aria-valuemin="0" aria-valuemax="${NK.lvNeed(R.lv||1)}" aria-valuenow="${R.xp|0}"><i data-w="${Math.min(100,Math.round(100*(R.xp|0)/NK.lvNeed(R.lv||1)))}"></i></span><small>${(R.xp|0)+' / '+NK.lvNeed(R.lv||1)}</small></div><button type="button" class="tb-ic nk-hb" data-nk="help" aria-label="도움말(H)">${ic('book')}<small>도움말</small></button></div>`; };
  const GUIDE={forge:'제련할 형태 하나를 선택하고 「이 형태로 제련한다」를 누른다. 선택하면 그다음 단계에 무엇이 나오는지 보인다.',pact:'처음이라면 대가가 없는 계약을 선택하면 편하다. 계약은 이번 판 내내 이어진다.',reward:'카드 하나를 선택하고 「선택한 보상 받기」를 누른다. 받은 것은 보관함에 들어온다.',path:'보관함의 것은 「자동 배치」로 가방에 놓는다. 그다음 갈 곳을 선택한다.',fight:'가방에 놓은 유물만 효과가 있다. 준비가 되면 「전투 시작」을 누른다.',shop:'골드로 유물 · 물약 · 가방 칸을 산다. 살 것이 없으면 그냥 나가도 된다.',rest:'체력이 모자라면 휴식을, 넉넉하면 다른 것을 선택한다.',lvup:'레벨이 올랐다. 셋 가운데 하나를 선택한다.'};
  const guide=p=>M.runs===0&&GUIDE[p]?h`<p class="nk-guide" role="note"><b>길잡이</b>${GUIDE[p]}</p>`:'';
  /* 큰 버튼 줄: 안내 한 줄(무엇을 선택했나 · 무엇을 해야 하나) + 큰 버튼(Enter). 휴대폰에서는 화면 아래에 붙는다. 버튼 글은 바뀌지 않는다 */
  const mainRow=(nk,label,hint,off)=>h`<div class="nk-act nk-mainr">${hint?h`<p class="nk-ah">${hint}</p>`:''}<button type="button" class="go" data-nk="${nk}" data-main="1"${off?raw(' disabled'):''}>${label}</button></div>`;
  const panel=()=>h`${guide(R.phase)}${panel0()}`;
  /* 경로 카드: 아이콘 + 짧은 결과 한 줄(긴 설명은 title · 도움말) */
  const PIC={fight:'swords',elite:'skull',chest:'gift',shop:'coin',rest:'heart',boss:'crown',altar:'star',event:'dice'};
  const pathSh=k=>({fight:'보상 셋 가운데 하나',elite:'강한 적 · 석판 확정 보상',chest:'전투 없이 보상 하나',shop:'구매 · 항아리',rest:'회복 · 가방 확장 · 석판 제작',boss:'체력 '+Math.round(N.heal.boss*100)+'% 회복 · 가방 칸 +'+N.bossCell+' · 특성 또는 유물',altar:'유물 레벨 +1 · '+N.altar.n+'번',event:'무엇이 나올지 모른다'})[k]||(NK.PATHN[k]||['',''])[1];
  const panel0=()=>{ const p=R.phase;
    if(p==='pact'){ const sP=pickI>=0&&R.popts[pickI]?NK.PACT[R.popts[pickI]]:null;
      return h`<section class="nk-ph"><h3>나락의 계약<small>하나를 선택한다</small></h3><p class="nk-hint">계약은 이번 판 내내 이어진다. 맺지 않아도 된다.</p>${famsH()}<div class="nk-opts">${R.popts.map((k,i)=>{ const P=NK.PACT[k],on=pickI===i; return h`<button type="button" class="${'nk-opt nk-pact'+(on?' on':'')}" data-nk="opt" data-i="${i}"${knA(i)} aria-pressed="${String(on)}"><i class="nk-gl">☾</i>${kn(i)}<span class="nk-ob"><span class="nk-ot"><b>${P[0]}</b></span>${fxH(NK.descPact(k))}${on?h`<span class="nk-lore">${P[1]}</span>${kwHtml(NK.kwOf(Object.keys(P[2])))}`:''}</span></button>`; })}</div>
        ${mainRow('pkgo','이 계약을 맺는다',sP?'선택: '+sP[0]:'계약 하나를 선택한다.',pickI<0)}<div class="nk-act nk-act2"><button type="button" class="ghost" data-nk="pkno">계약 없이 내려간다</button></div></section>`; }
    if(p==='reward'){ const ttl=R.first?'나락의 입구 · 첫 유물':R.rk==='chest'?'보물 상자':R.rk==='boss'?'보스 처치 · 보상':'전투 승리 · 보상',sI=pickI>=0&&R.opts[pickI]?nmOf(R.opts[pickI]):'';
      return h`<section class="nk-ph"><h3>${ttl}${R.lastGold&&!R.first&&R.rk!=='chest'?h`<small><span class="nk-cost">${'골드 +'+R.lastGold+(R.lastDice?' · 주사위 +'+R.lastDice:'')}</span></small>`:h`<small>하나를 선택한다</small>`}</h3><div class="nk-opts">${R.opts.map((it,i)=>it.k==='bag2'?bagCard(i):optCard(it,i,null,false,i))}</div>
        ${mainRow('take','선택한 보상 받기',sI?'선택: '+sI:'보상 하나를 선택한다.',pickI<0)}<div class="nk-act nk-act2"><button type="button" class="ghost" data-nk="reroll"${R.dice>0?'':raw(' disabled')}>${'다시 뽑기 (주사위\u00a0'+R.dice+')'}</button><button type="button" class="ghost" data-nk="skip">${'건너뛰기 (골드\u00a0+'+N.gold.skip+')'}</button></div></section>`; }
    if(p==='path'){ const over=R.tray.length>N.tray,b=N.chap-1-(R.floor%N.chap);
      return h`<section class="nk-ph"><h3>다음 경로<small>${(R.floor+1)+'층 · '+(b?'보스까지 '+b+'층':'보스 층')}</small></h3>${R.floor%N.chap===0?h`<p class="nk-zone"><b>${'제'+NK.chapOf(R.floor+1)+'구역 · '+NK.ZONE[NK.chapOf(R.floor+1)-1][0]}</b>${NK.ZONE[NK.chapOf(R.floor+1)-1][1]}</p>`:''}${over?h`<p class="nk-warn bad" role="alert">${'보관함이 넘쳤다('+R.tray.length+' / '+N.tray+') · 가방에 놓거나 판매해야 내려갈 수 있다'}</p>`:''}<div class="nk-paths">${R.paths.map((x,i)=>h`<button type="button" class="${'nk-path pi k-'+x.k+(over?' off':'')}" data-nk="go" data-i="${i}"${knA(i)}${over?raw(' aria-disabled="true"'):''} title="${(NK.PATHN[x.k]||['',''])[1]}"><span class="nk-pi">${ic(PIC[x.k]||'flag')}</span><b>${(NK.PATHN[x.k]||[x.k])[0]}</b><small>${pathSh(x.k)}</small>${kn(i)}</button>`)}</div></section>`; }
    if(p==='shop'){ const A=R.shop.map((it,i)=>[it,i]),rel=A.filter(x=>!x[0].k),utl=A.filter(x=>x[0].k); let n=0;
      const cr=rel.map(x=>optCard(x[0],x[1],NK.priceOf(R,x[0]),x[0].sold,x[0].sold?-1:n++)),cu=utl.map(x=>utilCard(x[0],x[1],x[0].sold?-1:n++));
      return h`<section class="nk-ph"><h3>상점<small><span class="nk-cost">${'골드 '+R.gold}</span></small></h3>${M.runs<3?h`<p class="nk-shh">유물 · 석판은 선택한 뒤 구매한다. 물약 · 주사위는 누르면 바로 산다.</p>`:''}<div class="nk-opts">${cr}</div><h4 class="nk-sub">서비스</h4><div class="nk-utils">${cu}</div>
        <div class="nk-act nk-act2 nk-shact"><button type="button" class="ghost" data-nk="sreroll"${R.gold<NK.rerollCost(R)?raw(' disabled'):''}>${'진열 새로 고침 (골드\u00a0'+NK.rerollCost(R)+')'}</button><button type="button" class="ghost" data-nk="leave">상점 나가기</button></div>${jarH()}</section>`; }
    if(p==='rest'){ const st=NK.stats(R),hp=Math.round(R.hp),to=Math.min(st.max,Math.round(R.hp+st.max*N.heal.rest)),fullB=R.open>=NK.ORDER.length,fullT=R.tray.length>=N.tray;
      return h`<section class="nk-ph"><h3>휴식처<small>하나를 선택한다</small></h3><div class="nk-paths nk-rests"><button type="button" class="nk-path pi k-rest" data-nk="rest" data-k="heal"${knA(0)}><span class="nk-pi">${ic('heart')}</span><b>휴식</b><small>${'체력 '+hp+' → '+to+(to>=st.max?' (가득)':'')}</small>${kn(0)}</button><button type="button" class="nk-path pi k-cell" data-nk="rest" data-k="cell"${knA(1)}${fullB?raw(' disabled'):''}><span class="nk-pi">${ic('bag')}</span><b>가방 확장</b><small>${fullB?'가방이 모두 열렸다':'가방 '+R.open+' → '+(R.open+1)+'칸'}</small>${kn(1)}</button><button type="button" class="nk-path pi k-tablet" data-nk="rest" data-k="tablet"${knA(2)}${fullT?raw(' disabled'):''}><span class="nk-pi">${ic('rune')}</span><b>석판 제작</b><small>${'무작위 석판 하나 · 보관함 '+R.tray.length+' / '+N.tray}</small>${fullT?h`<small class="nk-no">보관함이 가득 찼다</small>`:''}${kn(2)}</button></div></section>`; }
    if(p==='lvup'){ const sI=pickI>=0&&R.lopts[pickI]?nmOf(R.lopts[pickI]):'';
      return h`<section class="nk-ph nk-lvp"><h3>${'레벨 업 · Lv.'+(R.lv||1)}<small>${'하나를 선택하면 체력 '+Math.round(N.lv.heal*100)+'% 회복'+(R.lvp>1?' · 남은 선택 '+R.lvp:'')}</small></h3><div class="nk-opts">${R.lopts.map((it,i)=>optCard(it,i,null,false,i))}</div>
        ${mainRow('lv','선택한 것 받기',sI?'선택: '+sI:'유물이나 석판 하나를 선택한다.',pickI<0)}<div class="nk-act nk-act2"><button type="button" class="ghost" data-nk="lvre"${R.dice>0?'':raw(' disabled')}>${'다시 뽑기 (주사위\u00a0'+R.dice+')'}</button><button type="button" class="ghost" data-nk="lvskip">${'건너뛰기 (골드\u00a0+'+N.gold.skip+')'}</button></div></section>`; }
    if(p==='altar'){ const it=selIt(),ok=it&&it.t==='a',mxd=ok&&NK.baseLv(it)>=NK.item(it).mx;
      return h`<section class="nk-ph"><h3>강화 제단<small>${'남은 횟수 '+(R.alt|0)}</small></h3><p class="nk-hint">유물을 선택하고 「레벨 +1」을 누른다. 올린 레벨은 그 유물에 남는다.</p>
        ${mainRow('ench','레벨 +1',ok?(mxd?nmOf(it)+' · 이미 최대 레벨이다':'선택: '+nmOf(it)):'금색 테가 있는 유물을 선택한다.',!ok||mxd)}<div class="nk-act nk-act2"><button type="button" class="ghost" data-nk="altout">제단을 떠난다</button></div></section>`; }
    if(p==='forge'){ const st=String(R.fg||'').length,O=NK.fgOpts(R),sN=pickI>=0&&O[pickI]?O[pickI].n:'';
      return h`<section class="nk-ph"><h3>${sprTag('anvil','sm')}무기 제련<small>${(st+1)+' / '+N.forge.at.length+' · '+NK.wpName(R)}</small></h3><p class="nk-lore">누군가 두고 간 모루가 아직 달아 있다.</p><p class="nk-hint">형태 하나로 제련한다. 선택한 형태에 따라 다음 모루의 선택지가 달라지고, 되돌릴 수 없다.</p>${NK.fuseOk(R)?h`<p class="nk-hint"><em class="ae-tag is-ok">석판 합치기</em> 이 모루에서 석판 둘을 한 번 합칠 수 있다. 가방이나 보관함에서 석판을 선택하고 「석판 합치기」를 누른다.</p>`:h`<p class="nk-hint"><em class="ae-tag">석판 합치기</em> 이 모루에서는 이미 석판을 합쳤다.</p>`}<div class="nk-opts">${O.map((nd,i)=>fgCard(nd,i,st))}</div>
        ${mainRow('fggo','이 형태로 제련한다',sN?'선택: '+sN:'제련할 형태 하나를 선택한다.',pickI<0)}<details class="nk-fgd" data-dk="fgt"><summary>${'제련 트리 전체 보기 · '+NK.WP[R.wp].n}</summary>${fgTree(R.wp,R.fg)}</details></section>`; }
    if(p==='wup'){ const t=NK.wupTier(R),O=NK.wupOpts(R),fp=NK.fgPath(R.wp,String(R.fg||'').slice(0,t+1)),fn=fp.length===t+1?fp[t].n:'';
      return h`<section class="nk-ph"><h3>${'무기 특성 · '+NK.wpName(R)}<small>${(fn?'「'+fn+'」 형태 · ':'')+'특성 '+(t+1)+' / 3'}</small></h3><p class="nk-om nk-wupm"><em class="ae-tag is-ok">보스 처치</em><em class="ae-tag">${'체력 '+Math.round(N.heal.boss*100)+'% 회복'}</em><em class="ae-tag">${'가방 칸 +'+N.bossCell}</em></p><div class="nk-paths nk-wups">${O.map((o,i)=>{ const x=o.u[0]==='w'&&t===2&&i===2; return h`<button type="button" class="${'nk-path k-elite'+(x?' nk-wtx':'')}" data-nk="wup" data-i="${i}"${knA(i)}><b>${o.d[0]}${x?h`<em class="ae-tag is-cost">극의</em>`:''}</b><small>${fxH(o.d[1])}</small>${kn(i)}</button>`; })}</div></section>`; }
    if(p==='event'){ const E=NK.EV[R.ev]; return h`<section class="nk-ph"><h3>${E[0]}<small>이벤트</small></h3><p class="nk-zone">${E[1]}</p><div class="nk-paths nk-evs">${E[2].map((o,i)=>{ const no=NK.evNo(R,i); return h`<button type="button" class="nk-path k-event" data-nk="ev" data-i="${i}"${knA(i)}${no?raw(' disabled'):''}><b>${o[0]}</b><small>${fxH(o[1])}</small>${no?h`<small class="nk-no">${no}</small>`:''}${kn(i)}</button>`; })}</div></section>`; }
    if(p==='fight'){ const boss=R.room.k==='boss'; return h`<section class="nk-ph"><h3>${(NK.PATHN[R.room.k]||[R.room.k])[0]}<small>${R.floor+'층'}</small></h3>${R.tray.length&&freeCells().length?h`<div class="nk-warn" role="status"><span>${'보관함에 '+R.tray.length+'개가 남아 있다. 가방에 놓지 않으면 효과가 없다.'}</span><button type="button" class="ghost" data-nk="auto">자동 배치</button></div>`:''}<p class="nk-hint">${boss?NK.ZONE[NK.chapOf(R.floor)-1][2]+'. 이 구역의 주인이 기다린다.':'공격은 가장 가까운 적에게 자동으로 나간다. 붉은 경고 범위를 피하고 대시와 스킬을 쓴다.'}</p>${(R.pot|0)>0?h`<p class="nk-hint">${'물약 '+(R.pot|0)+'개 · 전투 중에 물약 버튼(Q)으로 마신다'}</p>`:''}<p class="nk-keys">이동 WASD · 대시 Space · 스킬 E · 물약 Q · 일시정지 P</p>${mainRow('fight','전투 시작','',false)}</section>`; }
    return ''; };
  const DMN={atk:'기본 공격',skill:'스킬 · 대시',fire:'화염 · 폭발',bolt:'번개',frost:'냉기',dot:'화상 · 중독 · 오라'};
  const dmHtml=()=>{ const D=R.dm||{},K=Object.keys(D).filter(k=>D[k]>0).sort((a,b)=>D[b]-D[a]),sum=K.reduce((s,k)=>s+D[k],0); if(!sum) return '';
    return h`<div class="nk-dm"><h3 class="nk-h3">${'준 피해 '+Math.round(sum).toLocaleString()}</h3>${K.map(k=>h`<p><span>${DMN[k]||'그 밖'}</span><i><u data-w="${Math.max(1,Math.round(100*D[k]/sum))}"></u></i><b>${Math.round(100*D[k]/sum)+'%'}</b></p>`)}</div>`; };
  /* 끝 화면: 결과 → 새 기록 → 받은 것 → 다음 목표 → 요약 → 피해 → 세트 → 첫 화면으로 */
  const endHtml=()=>{ const P=R.pay||NK.payout(R),st=NK.stats(R),q=R.quit&&!R.done,spt=NK.statPt(M),sc=spt<N.stat.pts?NK.statCost(spt):0,goal=sc?(M.stone>=sc?'스탯 포인트를 살 수 있다 (나락석 '+sc+')':'다음 스탯 포인트까지 나락석 '+(sc-M.stone)+'개'):'';
    return h`<div class="nk-end"><header class="nk-hd"><small>${R.done?'CLEAR':q?'RETREAT':'FALLEN'}</small><h1>${R.done?'나락의 바닥에 닿았다':q?R.floor+'층에서 도전을 포기했다':R.floor+'층에서 쓰러졌다'}</h1><p>${R.done?'여기가 내려갈 수 있는 끝이다. 이 아래는 이계다. 이제 올라갈 일만 남았다.':NK.ZONE[NK.chapOf(Math.max(1,R.floor))-1][0]+' · 떨어진 것은 다시 떨어질 수 있다.'}</p></header>
      ${R.newBest?h`<p class="nk-rec">${'새 기록 · '+(R.done?'완주':R.floor+'층')}</p>`:''}
      <div class="nk-pay"><span>${ic('gem')}<b>${'+'+P.stone}</b><small>${'나락석'+(R.dep?' (심도 '+R.dep+')':'')}</small></span><span>${ic('coin')}<b>${'+'+P.coin.toLocaleString()}</b><small>코인</small></span></div>
      ${R.newDep?h`<p class="nk-newdep">${'심도 '+R.newDep+josa(String(R.newDep),'이/가')+' 열렸다 · 첫 화면에서 선택할 수 있다'}</p>`:''}${goal?h`<p class="nk-goal">${goal}</p>`:''}${R.nseen?h`<p class="nk-goal">${'새 유물 '+R.nseen+'종 발견'}</p>`:''}
      <div class="nk-sum"><span><b>${R.floor}</b><small>도달 층</small></span><span><b>${R.kills}</b><small>처치한 적</small></span><span><b>${R.bosses}</b><small>처치한 보스</small></span><span><b>${R.cmax|0}</b><small>최고 콤보</small></span></div>
      ${dmHtml()}${st.sets.length?h`<h3 class="nk-h3">발동한 세트 효과</h3><div class="nk-endsets">${st.sets.map(s=>h`<span class="ae-tag nk-ft" data-f="${s[0]}">${NK.FAM[s[0]][0]+' '+s[1]}</span>`)}</div>`:''}
      ${mainRow('endok','첫 화면으로','',false)}</div>`; };
  const SGRP=[['공격','atk aspd area range proj pierce echo nth elite far ambush cull mark boom dashd'],['치명타','crit critd bleed'],['방어 · 생존','hp hpp def regen ls shield shregen dodge thorns killheal revive weaken'],['스킬 · 대시 · 이동','skillcd skilld skillreset afterskill dashcd dashn dashhaste dodgeatk mv'],['속성 · 상태 이상','burn burnd burnx aura chill slowd nova novacd chain chaind chainn bolt boltcd poison toxd poisonx spread orbit orbd stun exec'],['조건부 공격력','lowatk fullatk goldatk shieldatk rage ragespd hpatk soul'],['골드 · 행운','gold luck price']];
  /* 스테이터스 창: 큰 숫자 둘(초당 피해 · 실질 체력) → 줄 맞춘 수치 → 켜진 세트 → 능력치 묶음 → 무기 */
  /* 계열 등장 확률(v.0.0.33): 다음에 유물이 나올 때 계열마다의 확률과 가방이 붙인 덤 · 덤의 상한을 함께 보인다 */
  const oddsHtml=()=>{ const orow=(n,v,sm)=>h`<div><dt>${n}<small>${sm}</small></dt><dd>${v}</dd></div>`,A=N.adapt,O=NK.famOdds(R).filter(o=>o.n>0||o.b>0).sort((a,b)=>b.p-a.p),all=NK.famOdds(R),base=all.filter(o=>!o.n).reduce((a,o)=>a+o.p,0),pc=x=>Math.round(x*100);
    return h`<h4 class="nk-sub">계열 등장 확률</h4><p class="nk-hint">${'유물이 나올 때 그 계열일 확률이다. 가방에 놓은 계열 유물 하나마다 덤 +'+pc(A.per)+'% ('+A.soft+'개까지) · 그 뒤로 +'+pc(A.per2)+'% · '+A.full+'개(세트 완성)부터는 덤이 '+(A.fullW?'+'+pc(A.fullW)+'%로 줄어든다':'사라진다')+'.'}</p>${O.length?h`<dl class="nk-sgl">${O.map(o=>orow(NK.FAM[o.f][2]+' '+NK.FAM[o.f][0],(o.p*100).toFixed(1)+'%',o.n+'개 · '+(o.n>=A.full?'세트 완성 · 덤 없음':'덤 +'+pc(o.b)+'%')))}</dl>`:h`<p class="nk-hint">가방에 놓은 계열 유물이 없다. 모든 계열이 같은 무게로 나온다.</p>`}${O.length?h`<p class="nk-hint">${'그 밖의 계열 '+(all.length-O.length)+'개 합: '+(base*100).toFixed(1)+'%'}</p>`:''}`; };
  const statsHtml=()=>{ const st=NK.stats(R),S=st.S,Z=NK.sheet(R),used=new Set();
    const row=(n,v,s,neg)=>h`<div><dt>${n}${s?h`<small>${s}</small>`:''}</dt><dd class="${neg?'neg':''}">${v}</dd></div>`;
    const ent=ks=>{ const L=[],by={}; for(const k of ks){ const t=NK.fmt(k,S[k]),p=fxP(t); if(!p.v){ L.push({n:t,u:'',v:[]}); continue; } const key=p.n+'|'+p.u; if(!by[key]){ by[key]={n:p.n,u:p.u,v:[]}; L.push(by[key]); } by[key].v.push(p); } return L; };
    const dl=ks=>h`<dl class="nk-sgl">${ent(ks).map(e=>h`<div><dt>${e.n}${e.u?h`<small>${e.u}</small>`:''}</dt><dd>${e.v.map((p,j)=>h`${j?' · ':''}<span class="${p.neg?'neg':''}">${p.v}</span>`)}</dd></div>`)}</dl>`;
    const grp=SGRP.map(g=>{ const ks=g[1].split(' ').filter(k=>{ used.add(k); return S[k]&&NK.ST[k]; }); return ks.length?h`<h4 class="nk-sub">${g[0]}</h4>${dl(ks)}`:''; }),etc=Object.keys(S).filter(k=>S[k]&&NK.ST[k]&&!used.has(k));
    const fgn=String(R.fg||'').length,nxF=N.forge.at[fgn],path=[NK.WP[R.wp].n].concat(NK.fgPath(R.wp,R.fg).map(x=>x.n)).join(' → '),F=Object.keys(st.fam).sort((a,b)=>st.fam[b]-st.fam[a]);
    return h`<div class="nk-sheet"><div class="ae-sh nk-shh2"><b>스테이터스</b><span class="nk-wpn">${sprTag(wsKey(R.wp,R.fg),'sm')}${NK.wpName(R)+' · Lv.'+(R.lv||1)}</span><button type="button" class="tb-ic" data-nk="back" aria-label="닫기(C)">${ic('x')}</button></div>
      <div class="nk-sgh"><span><small>예상 초당 피해</small><b>${Z.dps}</b><em>기본 공격 · 치명타 포함</em></span><span><small>실질 체력</small><b>${Z.ehp}</b><em>${'체력 '+Z.hp+' / '+Z.max+' · 감소 · 보호막 포함'}</em></span></div>
      <dl class="nk-sgl">${row('기본 공격 피해',Z.dmg,'한 번 적중')}${row('초당 공격',Z.aps+'회','간격 '+Z.cd+'초')}${row('치명타 확률',Z.crit+'%','치명타 피해 ×'+(Z.critm/100))}${row('받는 피해 감소',Z.def+'%',Z.dodge?'회피 '+Z.dodge+'%':'',Z.def<0)}${Z.shield?row('보호막','+'+Z.shield,''):''}${row('스킬 쿨타임',Z.scd+'초',Z.sk+(Z.skd?' · 피해 +'+Z.skd+'%':''))}${row('대시',Z.dashn+'회','충전 '+Z.dashre+'초')}${row('이동 속도',Z.mv+'%','')}</dl>
      <details class="nk-more" data-dk="stsrc"><summary>이 수치에 들어간 것</summary><p class="nk-hint">가방의 유물 · 석판 · 세트 효과, 나락석 스탯, 무기 제련 · 특성, 의상, 계약을 모두 더한 지금 수치다. 조건이 붙은 능력치(광란 · 영혼 등)는 평소 값에 넣지 않았다.</p></details>
      <h3 class="nk-h3">세트 효과</h3>${F.length?F.map(f=>h`<div class="nk-setl" data-f="${f}"><div class="nk-seth"><b>${NK.FAM[f][2]+' '+NK.FAM[f][0]}</b><em class="ae-tag">${'가방에 '+st.fam[f]+'개'}</em></div>${setH(f,st.fam[f],false)}</div>`):h`<p class="nk-hint">같은 계열 유물을 가방에 2 · 4 · 6 · 8 · 10 · 12개 놓으면 세트 효과가 발동한다.</p>`}
      <h3 class="nk-h3">능력치</h3>${grp}${etc.length?h`<h4 class="nk-sub">기타</h4>${dl(etc)}`:''}${NK.fgDmg(R)?h`<p class="nk-hint">${'무기 제련으로 기본 공격 피해 +'+NK.fgDmg(R)+'%'}</p>`:''}
      ${Object.keys(NK.STAT).some(k=>NK.statLv(M,k))?h`<h4 class="nk-sub">나락석 스탯</h4><dl class="nk-sgl">${Object.keys(NK.STAT).filter(k=>NK.statLv(M,k)).map(k=>row(NK.STAT[k][0],NK.statLv(M,k),''))}</dl>`:''}
      ${oddsHtml()}
      <h3 class="nk-h3">무기 <small>${'제련 '+fgn+' / '+N.forge.at.length+(nxF!=null?' · 다음 모루는 '+nxF+'층 뒤':' · 제련을 모두 마쳤다')}</small></h3><p class="nk-fgline">${path}</p>${R.wup.length?h`<ul class="nk-wul">${R.wup.map(u=>{ const w=NK.wupOf(R,u); return h`<li><b>${w[0]}</b>${fxH(w[1])}</li>`; })}</ul>`:''}<details class="nk-fgd" data-dk="sfgt"><summary>${NK.WP[R.wp].n+' 제련 트리'}</summary>${fgTree(R.wp,R.fg)}</details>
      <div class="nk-act nk-act2"><button type="button" class="ghost" data-nk="bagcopy">가방 코드 복사</button><button type="button" class="ghost" data-nk="back">닫기</button></div></div>`; };
  /* 도감: 계열마다 접기(머리 줄 = 발견 수) · 세트 단계는 접어 둔다 · 석판은 모양과 함께 */
  const dexHtml=()=>h`<div class="nk-sheet"><div class="ae-sh nk-shh2"><b>도감</b><span>${'유물 '+M.seen.length+' / '+Object.keys(NK.A).length+' · 석판 '+Object.keys(NK.T).length}</span><button type="button" class="tb-ic" data-nk="close" aria-label="닫기">${ic('x')}</button></div>
      ${Object.keys(NK.FAM).map(f=>{ const L=Object.values(NK.A).filter(a=>a.f===f),k=L.filter(a=>M.seen.includes(a.id)).length; return h`<details class="nk-hsec nk-dexf" data-f="${f}" data-dk="${'dex:'+f}"><summary><b class="nk-ft">${NK.FAM[f][2]+' '+NK.FAM[f][0]}</b><small>${k+' / '+L.length+' 발견'}</small></summary><p class="nk-lore">${NK.FAM[f][3]}</p><details class="nk-more" data-dk="${'dexs:'+f}"><summary>세트 효과</summary>${setH(f,0,true)}</details><ul class="nk-dex">${L.map(a=>M.seen.includes(a.id)?h`<li class="${'r'+a.r}"><b><i class="nk-gl">${gl({t:'a',id:a.id})}</i>${a.n}</b>${grH(a.r)}<small>${fxH(NK.descA(a.id,1))}</small><small>${'최대 Lv.'+a.mx}</small>${a.lore?h`<small class="nk-lore">${a.lore}</small>`:''}</li>`:h`<li class="un"><b>???</b><small>${NK.RAR[a.r]+' · 미발견'}</small></li>`)}</ul></details>`; })}
      <details class="nk-hsec" data-dk="dex:t"><summary><b>석판</b><small>${Object.keys(NK.T).length+'종'}</small></summary><ul class="nk-dex">${Object.values(NK.T).map(t=>h`<li class="${'r'+t.r}"><b>${t.n}</b>${grH(t.r)}<span class="nk-tbx">${slabMap({t:'t',id:t.id})}<small>${NK.descT(t.id)}</small></span></li>`)}</ul></details>
      <div class="nk-act"><button type="button" class="ghost" data-nk="close">닫기</button></div></div>`;
  /* 도움말: 다섯 묶음(첫 묶음만 펼침) · 항목은 제목/설명 · 용어는 가나다순. 수치는 자료(N)에서 읽는다 */
  const helpData=()=>{ const B=N.band,dp=N.depth,P=x=>Math.round(x*100);
    return [['기본',[
      ['진행','층마다 경로를 선택한다. 전투 · 엘리트 · 보물 상자 · 상점 · 휴식처 · 강화 제단 · 이벤트가 있고, '+N.chap+'층마다 그 구역의 보스가 나온다. 일곱 구역, '+N.floors+'층이 끝이다.'],
      ['전투','공격은 가장 가까운 적에게 자동으로 나간다. 적이 공격하기 전에 붉은 경고 범위가 먼저 표시된다. 대시 중에는 피해를 받지 않는다. 적의 몸에 닿는 것만으로는 다치지 않는다. 스킬은 적이 닿는 거리에 있을 때만 나가고, 헛나가도 쿨타임은 돌지 않는다.'],
      ['조작','화면을 누른 채 끌면 그 자리가 조종간이 되어 움직인다. 화면 오른쪽 아래의 「대시」 · 「스킬」 · 「물약」 버튼을 눌러 쓴다. 키보드는 이동 WASD · 방향키, 대시 Space, 스킬 E · K, 물약 Q · R, 일시정지 P · Esc다. 전투 밖에서는 숫자 키로 카드를 선택하고 Enter로 큰 버튼을 누른다. 방향키로 가방 칸 사이를 옮겨 다니고, C는 스테이터스, H는 도움말이다.'],
      ['대시','기본 '+N.dash.n+'회까지 모아 두고 쓸 수 있다. 쓴 칸은 '+N.dash.re+'초에 하나씩 다시 차며, 대시 버튼 위의 게이지로 남은 횟수를 본다.'],
      ['물약','물약은 '+N.pot.max+'개까지 들고 다닌다. 전투 중에는 「물약」 버튼(키보드 Q)으로, 그 밖에는 위쪽의 ♥ 숫자를 눌러 마신다. 마시면 체력을 '+P(N.heal.potion)+'% 회복한다.'],
      ['쓰러지면','그 판은 끝난다. 일시정지에서 「포기하기」를 눌러도 끝난다. 내려간 만큼 나락석과 코인을 받고, 나락석으로 스탯 포인트를 사거나 새 무기를 해금한다.']]],
    ['가방과 석판',[
      ['가방','받은 유물과 석판은 먼저 보관함('+N.tray+'칸)에 들어온다. 보관함의 물건을 누른 다음 가방의 열린 칸을 누르면 놓인다. 가방에 놓아야 효과가 적용되고 보관함에 둔 것은 효과가 없다. 보관함이 넘치면 다음 경로로 내려갈 수 없으니 가방에 놓거나 판매한다. 가방은 처음에 '+N.open0+'칸이 열려 있고, 보스를 처치하면 '+N.bossCell+'칸, 상점 · 휴식처 · 이벤트에서는 한 칸씩 더 열어 '+NK.ORDER.length+'칸까지 넓힐 수 있다.'],
      ['끌어다 놓기','유물과 석판은 끌어서 다른 칸이나 보관함에 놓을 수 있다. 마우스는 바로 끌고, 손가락은 잠깐 누르고 있다가 끈다. 다른 것이 있는 칸에 놓으면 서로 자리를 바꾼다. 눌러서 선택한 뒤 놓을 칸을 누르는 방법도 그대로 된다.'],
      ['석판','석판은 가방 칸을 하나 차지하고 그 자체로는 효과가 없다. 석판마다 정해진 방향의 칸에 놓인 유물의 레벨을 올려 준다. 여러 석판이 같은 유물을 가리키면 더해지고, 유물마다 정해진 최대 레벨까지만 오른다. 강한 석판은 일부 칸의 레벨을 내리기도 한다. 레벨이 0이 된 유물은 효과가 없고 세트 개수에도 들지 않는다. 조건이 붙은 석판은 조건이 맞지 않으면 효과가 없다. 가방에 놓인 석판을 누르면 건드리는 칸에 +숫자 · -숫자가 보인다.'],
      ['석판 합치기','모루에서만, 모루마다 한 번 할 수 있다. 모루에서 석판을 선택하고 「석판 합치기」를 누른 다음 다른 석판을 누르면 둘이 하나로 합쳐진다. 합친 석판은 칸 하나만 차지하고 두 석판의 효과를 함께 준다. 합친 석판은 다시 합칠 수 없고 항아리에도 넣을 수 없다.'],
      ['가방 확장','가방 칸은 상한 없이 늘릴 수 있다. 상점의 「가방 확장」은 상점마다 4번까지 살 수 있고, 전투 · 엘리트 · 상자 보상에 「가방 칸 +2」가 나오기도 한다. 보스와 휴식처에서도 늘어난다.'],
      ['석판 돌리기','방향이 있는 석판은 선택한 다음 「돌리기」로 90도씩 돌릴 수 있다. 돌리면 레벨을 올려 주는 칸도 함께 돌고, 이름의 방향도 바뀐다.'],
      ['칸의 표시','칸 오른쪽 아래 숫자는 지금 레벨이고, ★은 최대 레벨이다. 오른쪽 위의 +숫자는 석판이 올려 준 레벨이다. 빨갛게 채워져 있으면 최대 레벨을 넘쳐 버려지는 레벨이 있다. 왼쪽 위의 +숫자는 강화 제단에서 올린 레벨이다. 아래쪽 빨간 띠(중복 · 자리 · 비활성)는 효과가 없다는 뜻이다. 왼쪽 아래 점의 개수가 등급이다.'],
      ['최대 레벨','유물마다 최대 레벨이 다르다. 흔한 유물일수록 높이 오르고, 대시 횟수나 부활처럼 효과가 큰 유물은 낮은 레벨에서 멈춘다. 유물을 선택하고 「자세히」를 누르면 지금 · 다음 · 최대 레벨의 수치를 표로 본다.'],
      ['고유 유물','「고유」가 붙은 유물은 같은 것을 여러 개 놓아도 레벨이 가장 높은 하나만 적용된다. 나머지는 칸에 「중복」으로 표시되고 세트 개수에도 들지 않는다. 고유가 아닌 유물은 겹쳐 놓는 만큼 모두 적용된다.'],
      ['등급','유물과 석판은 일반(◆) · 희귀(◆◆) · 영웅(◆◆◆) · 전설(◆◆◆◆) 네 등급이다. 가방 칸 왼쪽 아래 점의 개수가 등급이다. 등급이 높을수록 「위력」이 높고, 등급끼리는 위력 구간이 겹치지 않는다(유물: 일반 '+B[1][0]+'~'+B[1][1]+' · 희귀 '+B[2][0]+'~'+B[2][1]+' · 영웅 '+B[3][0]+'~'+B[3][1]+' · 전설 '+B[4][0]+' 이상). 깊은 구역일수록 높은 등급이 자주 나온다.']]],
    ['성장',[
      ['레벨','적을 처치하면 경험치가 쌓인다. 레벨이 오르면 전투가 끝난 뒤 유물이나 석판 셋 가운데 하나를 선택하고 체력을 '+P(N.lv.heal)+'% 회복한다. 주사위로 다시 뽑거나, 건너뛰고 골드를 받을 수 있다. 1 · 3 · 5번째 보스는 선택을 한 번 더 준다.'],
      ['강화 제단',N.altar.from+'층부터 경로에 가끔 나온다. 가방이나 보관함의 유물 레벨을 '+N.altar.n+'번 올려 주며(한 유물에 두 번도 된다), 올린 레벨은 유물을 옮겨도 남는다(칸 왼쪽 위의 +숫자).'],
      ['무기 제련과 특성','구역 1 · 2 · 3에서 모루를 한 번씩 만나('+N.forge.at.map(f=>f+'층').join(' · ')+'을 지난 뒤) 무기를 새 형태로 제련한다. 1단계에서 선택한 형태에 따라 2단계가, 2단계에 따라 3단계가 정해지고, 제련할 때마다 기본 공격 피해가 오르며 형태마다 다른 능력이 붙는다. 무기마다 21종이 있다. 2 · 4 · 6번째 보스를 처치하면 무기 특성 셋 가운데 하나를 선택한다. 첫 특성은 1단계 형태, 둘째는 2단계 형태, 셋째는 3단계 형태의 것이 나오고, 셋째에는 무기마다 하나씩 있는 「극의」가 함께 나온다.'],
      ['스탯','힘 · 민첩 · 체력 · 인내 · 신비 · 탐욕 여섯 가지가 있다. 나락석으로 포인트를 사고(모두 '+N.stat.pts+'), 가진 포인트를 스탯에 자유롭게 나눠 찍는다. 스탯마다 최대 '+N.stat.max+'이고 '+N.stat.at.join(' · ')+'에서 보너스가 붙는다. 찍은 포인트는 언제든 다시 나눌 수 있다.'],
      ['의상','첫 화면에서 의상을 선택하면 작은 능력이 하나 붙는다. 더 깊이 내려가거나 완주하면 새 의상이 열린다.'],
      ['계약','내려가기 전에 계약 셋 가운데 하나를 맺을 수 있다. 효과는 그 판 내내 이어지고, 얻는 것과 잃는 것이 함께 있는 계약도 있다. 맺지 않아도 된다.']]],
    ['보상과 상점',[
      ['상점','유물 여섯(하나는 내가 가장 많이 놓은 계열)과 석판 둘이 진열되고 그중 하나는 할인된다. 골드를 내고 진열을 새로 고칠 수 있다. 「유물 강화」는 가방의 유물을 먼저 선택한 다음 사면 그 유물의 레벨이 오르고, 「치료」는 그 자리에서 체력을 회복한다.'],
      ['항아리','상점에 있다. 유물이나 석판 하나를 넣고 돌리면 같은 등급의 다른 것으로 바뀌고, 같은 종류 · 같은 등급 둘을 넣고 돌리면 한 등급 위의 것 하나가 나온다. 강화한 레벨은 이어지고, 쓸 때마다 값이 오른다. 나온 것은 보관함으로, 보관함이 차 있으면 가방의 빈칸으로 간다. 돌리지 않고 나가면 넣은 것은 그대로 돌아온다.'],
      ['주사위','보상을 다시 뽑는 데 쓴다. 보스를 처치하면 '+N.diceGain.boss+'개, 엘리트를 처치하면 '+P(N.diceGain.elite)+'% 확률로 1개, 레벨이 '+N.diceGain.lv+'의 배수가 될 때 1개를 얻는다. 상점에서도 살 수 있다.'],
      ['세트 효과','같은 계열 유물을 가방에 2 · 4 · 6 · 8 · 10 · 12개 놓으면 세트 효과가 발동한다. 단계는 겹쳐서 모두 적용되고, 6개에서는 계열마다 하나씩 있는 「세트 고유」 효과가 켜진다. 효과 없는 유물과 보관함의 유물은 세지 않는다. 가방 아래의 계열을 누르면 그 계열의 세트 효과와 다음 단계까지 남은 개수가 보인다.'],
      ['등장 확률','가방에 놓은 계열의 유물은 더 자주 나온다. 그 계열 유물 하나마다 등장 무게가 '+P(N.adapt.per)+'%씩 늘고('+N.adapt.soft+'개까지), 그 뒤로는 '+P(N.adapt.per2)+'%씩 는다. '+N.adapt.full+'개(세트 완성)를 모으면 덤이 '+(N.adapt.fullW?P(N.adapt.fullW)+'%로 줄어든다':'사라진다')+'. 계열마다 지금 확률은 스테이터스 창 「계열 등장 확률」에서 본다.'],
      ['이벤트','경로에 가끔 「이벤트」가 나온다. 전투 없이 선택지 가운데 하나를 선택하며, 얻는 것과 잃는 것이 함께 있다. 빨간 수치가 대가다.']]],
    ['깊이 알기',[
      ['콤보','적을 맞힐 때마다 1씩 쌓이고, 콤보 하나마다 주는 피해가 '+N.combo.per+'%씩(최대 '+N.combo.max+'%) 늘어난다. 피해를 받거나 '+N.combo.t+'초 동안 맞히지 못하면 0으로 돌아간다. 오라 · 화상 · 중독으로는 쌓이지 않는다.'],
      ['엘리트 특성',N.affix.from+'층부터 엘리트는 특성 하나를 갖고 나온다. 신속(이동 속도 +'+N.affix.swift+'%) · 강인(체력 +'+N.affix.tough+'%) · 재생(초마다 체력 '+N.affix.regen+'% 회복) · 폭발(쓰러진 자리가 잠시 뒤 터진다).'],
      ['심도',N.floors+'층을 완주하면 다음 심도가 열린다(최대 '+dp.max+'). 심도 1은 적 체력 +'+dp.hp[1]+'% · 적이 주는 피해 +'+dp.dmg[1]+'% · 얻는 나락석 +'+dp.stone[1]+'%이고, 단계가 오를수록 더 크게 늘어 심도 '+dp.max+josa(String(dp.max),'은/는')+' +'+dp.hp[dp.max]+'% · +'+dp.dmg[dp.max]+'% · +'+dp.stone[dp.max]+'%다. 심도 '+dp.elite+'부터는 일반 방의 마지막 웨이브에도 엘리트가 나온다. 심도 1부터는 엘리트가 1층부터 특성을 갖는다.'],
      ['상태 이상','화상 · 중독 · 둔화 · 흡혈은 기본 공격과 스킬이 맞았을 때만 걸린다(오라 · 낙뢰 · 폭발 · 연쇄 번개로는 걸리지 않는다). 중독은 맞을 때마다 한 겹씩 5겹까지 쌓이고, 4초 동안 다시 맞히지 않으면 풀린다. 둔화는 70%까지만 적용되고, 보스는 이동만 조금 느려진다.'],
      ['상한','받는 피해 감소 75% · 회피 50% · 상점 할인 60% · 스킬과 대시 쿨타임 감소 70%. 넘는 수치는 적용되지 않는다.']]]]; };
  const helpHtml=()=>{ const K=Object.keys(NK.KW).sort((a,b)=>NK.KW[a][0].localeCompare(NK.KW[b][0],'ko')),cl=fromRun&&R?'back':'close';
    return h`<div class="nk-sheet nk-helps"><div class="ae-sh nk-shh2"><b>도움말</b><span></span><button type="button" class="tb-ic" data-nk="${cl}" aria-label="닫기(H)">${ic('x')}</button></div>
      ${helpData().map((g,gi)=>h`<details class="nk-hsec" data-dk="${'help:'+gi}"${gi?'':raw(' open')}><summary>${g[0]}<small>${g[1].length+'개'}</small></summary><dl class="nk-help">${g[1].map(x=>h`<dt>${x[0]}</dt><dd>${x[1]}</dd>`)}</dl></details>`)}
      <details class="nk-hsec" data-dk="help:kw"><summary>용어<small>${K.length+'개 · 가나다순'}</small></summary>${kwHtml(K)}</details>
      <div class="nk-act"><button type="button" class="ghost" data-nk="${cl}">닫기</button></div></div>`; };
  /* ── 연습 가방(4.8.0): 발견한 유물과 석판을 마음대로 놓아 본다. 판과는 따로이고 가방 코드로 주고받는다 ── */
  let labF='fire',labMsg='';
  const mkLab=()=>{ const L=NK.newRun(M,M.pick,1); L.lab=1; L.phase='lab'; L.popts=null; L.opts=null; L.first=0; L.open=N.W*N.H; L.tray=[]; const B=M.lab&&NK.bagFrom(M.lab); if(B) L.bag=B; return L; };
  const labTop=()=>{ const st=NK.stats(R); return h`<div class="nk-top"><button type="button" class="tb-ic" data-nk="out" aria-label="나가기(놓은 것은 저장된다)">${ic('back')}</button><span class="nk-fl"><b>연습 가방</b><small>${'최대 체력 '+st.max+' · 발동 중인 세트 '+st.sets.length}</small></span><span class="nk-res"></span><button type="button" class="tb-ic nk-hb" data-nk="help" aria-label="도움말(H)">${ic('book')}<small>도움말</small></button><button type="button" class="tb-ic" data-nk="stats" aria-label="스테이터스 보기(C)">${ic('list')}<small>스테이터스</small></button></div>`; };
  const labPanel=()=>{ const fams=Object.keys(NK.FAM).concat(['t']),L=labF==='t'?Object.keys(NK.T).map(id=>({t:'t',id})):M.seen.filter(id=>NK.A[id].f===labF).map(id=>({t:'a',id})),ca=armed('labclr');
    return h`<section class="nk-ph"><h3>연습 가방<small>실제 판에는 영향이 없다</small></h3><p class="nk-hint">발견한 유물과 석판을 눌러 보관함에 꺼낸 뒤 가방에 놓아 본다. 세트 효과와 석판 배치를 미리 맞춰 볼 수 있다.</p>
      <div class="nk-deps" role="group" aria-label="계열 선택">${fams.map(f=>h`<button type="button" class="${'nk-dep'+(labF===f?' on':'')}" data-nk="labf" data-k="${f}" aria-pressed="${String(labF===f)}">${f==='t'?'석판':NK.FAM[f][0]}</button>`)}</div>
      ${L.length?h`<div class="nk-labl">${L.map(it=>{ const d=NK.item(it); return h`<button type="button" class="${'nk-labi r'+d.r}" data-nk="labadd" data-t="${it.t}" data-k="${it.id}"><i class="nk-gl">${gl(it)}</i><b>${d.n}</b></button>`; })}</div>`:h`<p class="nk-hint">이 계열에서 아직 발견한 유물이 없다. 나락에서 한 번 얻은 유물만 꺼낼 수 있다.</p>`}
      <div class="nk-act nk-act2"><button type="button" class="ghost" data-nk="labcopy">가방 코드 복사</button><button type="button" class="${'ghost nk-sell'+(ca?' arm':'')}" data-nk="labclr">${ca?'한 번 더 누르면 모두 비운다':'가방 비우기'}</button></div>
      <div class="nk-labc"><input type="text" id="nk-labcode" class="nk-labin" maxlength="1200" autocomplete="off" spellcheck="false" aria-label="가방 코드" placeholder="가방 코드를 붙여 넣는다"><button type="button" class="ghost" data-nk="labload">불러오기</button></div>${labMsg?h`<p class="nk-hint" role="status">${labMsg}</p>`:''}</section>`; };
  const copyCode=c=>{ const done=()=>say('가방 코드를 복사했다',1500),fall=()=>{ const el=$('nk-labcode'); if(el){ el.value=c; el.focus(); el.select(); say('코드를 칸에 적어 두었다 · 길게 눌러 복사한다',2200); } else say(c,4000); };
    try{ if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(c).then(done,fall); else fall(); }catch(e){ fall(); } };
  /* 다시 그리기: 같은 화면이면 스크롤 · 펼친 접기 · 키보드 포커스를 지키고, 화면(단계)이 바뀌면 맨 위에서 시작하며 0.35초 동안 누름을 받지 않는다(두 번 누름이 다음 화면까지 넘어가지 않게) */
  const render=()=>{ const v=V(); if(!v||v.hidden) return; const body=$('nk-body'),wide=wideV(),qa=v.querySelector('.nk-colA'),qb=v.querySelector('.nk-colB'),ys=[qa?qa.scrollTop:0,qb?qb.scrollTop:0,v.scrollTop,body?body.scrollTop:0];
    const ae=document.activeElement,fk=ae&&ae!==document.body&&v.contains(ae)&&ae.dataset&&ae.dataset.nk?[ae.dataset.nk,ae.dataset.i,ae.dataset.k]:null,ds=dkState(v),k0=view+'|'+(R?R.phase+'|'+(R.floor|0):'');
    let html; if(view==='dex') html=dexHtml(); else if(view==='help') html=helpHtml(); else if(!R) return; else if(view==='stats') html=statsHtml();
    else if(R.phase==='end') html=h`<div class="nk-run">${endHtml()}</div>`;
    else { const st=wide?NK.stats(R):null,side=wide?h`${sel?infoHtml(st,true):''}`:'';
      html=R.lab?h`<div class="nk-run two">${labTop()}<div class="nk-cols"><div class="nk-colA">${side}${labPanel()}${wide?famBlock(st):''}</div><div class="nk-colB">${board(wide)}</div></div></div>`
        :h`<div class="nk-run two">${status()}<div class="nk-cols"><div class="nk-colA">${side}${panel()}${wide?famBlock(st):''}</div><div class="nk-colB">${board(wide)}</div></div></div>`; }
    put(body,html); dkApply(v,ds); const same=k0===lastK; lastK=k0; const na=v.querySelector('.nk-colA'),nb=v.querySelector('.nk-colB');
    if(same){ if(na) na.scrollTop=ys[0]; if(nb) nb.scrollTop=ys[1]; v.scrollTop=ys[2]; if(body) body.scrollTop=ys[3]; }
    else { lockT=performance.now(); const back=view==='run'&&runY&&runY.k===k0?runY:null; runY=view==='run'?null:runY;
      if(back){ if(na) na.scrollTop=back.a; if(nb) nb.scrollTop=back.b; v.scrollTop=back.v; } else { if(na) na.scrollTop=0; if(nb) nb.scrollTop=ys[1]; v.scrollTop=0; if(body) body.scrollTop=0; } }
    v.querySelectorAll('[data-w]').forEach(i=>{ i.style.width=i.dataset.w+'%'; });
    if(fk){ const q='[data-nk="'+CSS.escape(fk[0])+'"]'+(fk[1]!=null?'[data-i="'+CSS.escape(fk[1])+'"]':'')+(fk[2]!=null?'[data-k="'+CSS.escape(fk[2])+'"]':''),n=v.querySelector(q); if(n&&!n.disabled&&n!==document.activeElement) try{ n.focus({preventScroll:true}); }catch(e){} } };
  /* 스테이터스 · 도움말을 판 위에 연다: 판 화면의 스크롤 자리를 적어 두고, 닫으면(back) 그 자리로 돌아간다 */
  const sheetOpen=w=>{ const v=V(),a=v&&v.querySelector('.nk-colA'),b=v&&v.querySelector('.nk-colB'); if(view==='run') runY={k:lastK,v:v?v.scrollTop:0,a:a?a.scrollTop:0,b:b?b.scrollTop:0}; if(w==='help') fromRun=1; view=w; render(); };
  const sheetBack=()=>{ view='run'; fromRun=0; render(); };
  const openV=w=>{ const v=V(); if(!v) return; view=w||'run'; fromRun=0; sel=null; pickI=-1; infoOpen=null; runY=null; lastK=''; armOff(); v.hidden=false; v.scrollTop=0; document.body.classList.add('nk-open'); $('nk-fight').hidden=true; $('nk-body').hidden=false; render(); };
  const closeV=()=>{ const v=V(); if(!v||v.hidden) return; stopFight(true); fightOff(); v.hidden=true; document.body.classList.remove('nk-open'); armOff(); const live=R&&!R.lab&&R.phase!=='end'&&view==='run';
    if(R&&R.lab){ M.lab=NK.bagCode(R); save(); R=M.run||null; } else if(R&&R.phase!=='end'){ M.run=R; save(); } home(); if(UI.emit) UI.emit('tower'); if(live) say('진행 상황을 저장했다 · 「이어서 하기」로 돌아온다',2000); };
  /* 처음 본 유물을 도감에 올린다(끝 화면의 「새 유물 n종 발견」) */
  const seenAdd=()=>{ if(!R||R.lab) return; for(const id of R.seen) if(!M.seen.includes(id)){ M.seen.push(id); R.nseen=(R.nseen|0)+1; } };
  const commit=()=>{ if(R&&R.lab){ M.lab=NK.bagCode(R); save(); return; } M.run=R&&R.phase!=='end'?R:null; seenAdd(); save(); };
  const finish=()=>{ if(R.pay) return; const P=NK.payout(R); R.pay=P; M.stone+=P.stone; M.runs++; if(R.done){ M.clears++; const d1=Math.min(N.depth.max,(R.dep|0)+1); if(d1>M.dep){ M.dep=d1; R.newDep=d1; } } const fl=R.done?N.floors:R.floor; if(fl>M.best&&fl>0) R.newBest=1; M.best=Math.max(M.best,fl); M.hist.unshift({w:R.wp,f:R.floor|0,d:R.dep|0,l:R.lv||1,k:R.kills|0,c:R.done?1:0}); M.hist.length=Math.min(8,M.hist.length); M.run=null;
    seenAdd(); save();
    try{ if(typeof PF!=='undefined'&&P.coin>0){ PF.coin+=P.coin; pfSave(); } }catch(e){ later(e); } snd(R.done?'win':'lose'); };
  const afterAct=()=>{ sel=null; pickI=-1; armOff(); if(R.phase==='end') finish(); else commit(); render(); };

  /* 고른 것(sel)을 me 자리로 옮긴다(자리에 다른 것이 있으면 서로 바꾼다) */
  /* 보관함의 것을 가방 빈칸에 알아서 넣는다: 빈칸마다 놓아 보고 가방 전체의 레벨 합(효과 없는 유물은 0)이 가장 큰 칸을 고른다. 같으면 앞 칸부터. 유물을 석판보다 먼저 놓는다 */
  const freeCells=()=>R?NK.ORDER.slice(0,R.open).filter(i=>!R.bag[i]):[];
  const bagScore=()=>{ const c=NK.calc(R.bag,R.open); let s=0; for(let i=0;i<R.bag.length;i++) if(R.bag[i]&&R.bag[i].t==='a') s+=Math.max(0,c.lv[i]|0); return s; };
  const autoPut=one=>{ if(one===1&&R.tray.length>1) R.tray.unshift(R.tray.pop());   /* one = 방금 얻은 것 하나만 */
    else if(R.tray.length>1){ const L=R.tray.map((it,j)=>[it,j]).sort((a,b)=>(a[0].t==='a'?0:1)-(b[0].t==='a'?0:1)||a[1]-b[1]); R.tray.splice(0,R.tray.length,...L.map(x=>x[0])); }
    let n=0; for(let g=0;g<(one===1?1:Math.max(N.tray,R.tray.length)+2)&&R.tray.length;g++){ const F=freeCells(); if(!F.length) break; const it=R.tray[0]; let best=F[0],bs=-1;
      for(const c of F){ R.bag[c]=it; const v=bagScore()*4+(it.t==='a'&&NK.calc(R.bag,R.open).lv[c]>0?2:0)+(it.t==='t'&&NK.reach(R.bag,R.open,c).on?1:0); R.bag[c]=null; if(v>bs){ bs=v; best=c; } }
      if(!NK.move(R,['t',0],['b',best])) break; n++; }
    return n; };
  /* 넘친 보관함 칸(N.tray 이상)의 것은 옮기기 셈이 받지 않으므로 맨 앞으로 당겨 놓고 옮긴다 */
  const dropTo=me=>{ if(sel&&sel[0]==='t'&&sel[1]>=N.tray&&R.tray[sel[1]]){ if(me[0]==='t'){ sel=null; render(); return; } R.tray.unshift(R.tray.splice(sel[1],1)[0]); sel=['t',0]; }
    const it=me[0]==='b'?R.bag[me[1]]:R.tray[me[1]],to=me[0]==='t'&&!it?['t',Math.min(me[1],R.tray.length)]:me;
    if(sel[0]==='t'&&me[0]==='t'&&!it){ sel=null; render(); return; }
    if(sel[0]==='b'&&me[0]==='t'&&!it&&R.tray.length>=N.tray){ say('보관함이 가득 찼다',1400); render(); return; }
    if(NK.move(R,sel,to)){ snd('ui'); sel=null; commit(); } else sel=it?me:null; render(); };
  /* 끌어다 놓기: 마우스는 끌면 바로, 손가락은 잠깐(0.2초) 누르고 있다가 끈다(그 전에 움직이면 화면 넘기기) */
  let dg=null,dragT=0;
  const dgSlot=(x,y)=>{ const e=document.elementFromPoint(x,y),t=e&&e.closest?e.closest('#nkv [data-nk="cell"],#nkv [data-nk="tray"]'):null; return t&&!t.disabled?t:null; };
  const dgEnd=()=>{ if(!dg) return; clearTimeout(dg.tm); if(dg.gh) dg.gh.remove(); if(dg.src) dg.src.classList.remove('dsrc'); if(dg.over) dg.over.classList.remove('drop'); dg=null; };
  const dgBegin=()=>{ if(!dg||dg.on) return; dg.on=true; const r=dg.src.getBoundingClientRect(),g=dg.src.cloneNode(true); g.removeAttribute('data-nk'); g.classList.add('nk-drag'); g.style.width=r.width+'px'; g.style.height=r.height+'px'; V().appendChild(g); dg.gh=g; dg.w=r.width; dg.src.classList.add('dsrc'); dgMove(dg.x,dg.y); snd('ui'); };
  const dgMove=(x,y)=>{ dg.gh.style.left=(x-dg.w/2)+'px'; dg.gh.style.top=(y-dg.w*.8)+'px'; const t=dgSlot(x,y); if(t!==dg.over){ if(dg.over) dg.over.classList.remove('drop'); dg.over=t&&t!==dg.src?t:null; if(dg.over) dg.over.classList.add('drop'); } };
  document.addEventListener('pointerdown',e=>{ if(!R||fighting()||e.button>0) return; const t=e.target&&e.target.closest?e.target.closest('#nkv .nk-c.has[data-nk]'):null; if(!t) return; dgEnd();
    dg={id:e.pointerId,src:t,from:[t.dataset.nk==='cell'?'b':'t',+t.dataset.i],x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,on:false,touch:e.pointerType!=='mouse'}; if(dg.touch) dg.tm=setTimeout(dgBegin,200); });
  document.addEventListener('pointermove',e=>{ if(!dg||e.pointerId!==dg.id) return; dg.x=e.clientX; dg.y=e.clientY; if(!dg.on){ if(Math.hypot(dg.x-dg.sx,dg.y-dg.sy)<8) return; if(dg.touch){ dgEnd(); return; } dgBegin(); } dgMove(dg.x,dg.y); });
  document.addEventListener('pointerup',e=>{ if(!dg||e.pointerId!==dg.id) return; const on=dg.on,from=dg.from,t=on?dgSlot(e.clientX,e.clientY):null; dgEnd(); if(!on) return; dragT=performance.now();
    if(t){ const me=[t.dataset.nk==='cell'?'b':'t',+t.dataset.i]; if(me[0]!==from[0]||me[1]!==from[1]){ sel=from; try{ dropTo(me); }catch(x){ later(x); } return; } } render(); });
  document.addEventListener('pointercancel',e=>{ if(dg&&e.pointerId===dg.id) dgEnd(); });
  document.addEventListener('touchmove',e=>{ if(dg&&dg.on) e.preventDefault(); },{passive:false});
  document.addEventListener('contextmenu',e=>{ if(dg) e.preventDefault(); });

  /* ── 누름 ── */
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#abyss [data-nk],#nkv [data-nk]'):null; if(!t||t.disabled) return; const A=t.dataset.nk,i=+t.dataset.i,k=t.dataset.k;
    if(A.slice(0,3)!=='pz-'&&t.closest('#nkv')&&performance.now()-lockT<350) return;   /* 화면이 바뀐 직후의 누름은 버린다(두 번 누름이 다음 화면의 버튼까지 누르지 않게) */
    try{
      if(A==='wp'){ if(M.wp.includes(k)){ M.pick=k; armOff(); save(); home(); return; } const c=N.wpCost[k]; if(M.stone<c) return say('나락석이 부족하다 · '+(c-M.stone)+'개 더 필요하다');
        if(!armed('wp:'+k)){ armOn('wp:'+k); home(); return; } armOff(); M.stone-=c; M.wp.push(k); M.pick=k; save(); home(); snd('item'); say(NK.WP[k].n+josa(NK.WP[k].n,'을/를')+' 해금했다',1600); return; }
      if(A==='dep'){ if(i>=0&&i<=M.dep){ M.dsel=i; save(); home(); snd('ui'); } return; }
      if(A==='up'){ if(!NK.STAT[k]) return; const lv=NK.statLv(M,k); if(lv>=N.stat.max||NK.statUsed(M)>=NK.statPt(M)) return; M.st[k]=lv+1; save(); home(); snd('ok'); return; }
      if(A==='stdn'){ if(!NK.STAT[k]) return; const lv=NK.statLv(M,k); if(lv<1) return; M.st[k]=lv-1; save(); home(); snd('back'); return; }
      if(A==='stbuy'){ const p=NK.statPt(M),c=NK.statCost(p); if(p>=N.stat.pts||M.stone<c) return; M.stone-=c; M.pt=p+1; M.refund=0; save(); home(); snd('buy'); say('스탯 포인트 +1 · 나락석 -'+c,1400); return; }
      if(A==='streset'){ M.st={}; save(); home(); snd('page'); say('포인트를 모두 돌려받았다',1400); return; }
      if(A==='garb'){ if(!NK.GARB[k]) return; if(!NK.garbOk(M,k)) return say(NK.GARB[k][0]+' · '+NK.garbNeed(k)); M.garb=k; save(); home(); return; }
      if(A==='start'){ if(M.run) return; armOff(); R=NK.newRun(M,M.pick,UI.rand?Math.floor(UI.rand()*4294967296):Date.now()); commit(); openV('run'); return; }
      if(A==='resume'){ if(!M.run) return home(); armOff(); R=M.run; openV('run'); return; }
      if(A==='drop'){ if(!armed('drop')){ armOn('drop'); home(); return; } armOff(); R=M.run; if(R){ R.quit=1; R.phase='end'; finish(); openV('run'); } return; }
      if(A==='lab'){ armOff(); R=mkLab(); labMsg=''; openV('run'); return; }
      if(A==='help'&&!V().hidden){ if(view==='help'){ if(fromRun&&R) sheetBack(); else closeV(); } else if(R&&view!=='dex') sheetOpen('help'); else openV('help'); return; }
      if(A==='dex'||A==='help'){ openV(A); return; }
      if(A==='close'){ closeV(); return; }
      if(!R) return;
      if(A==='out'){ closeV(); return; }
      if(A==='stats'){ sheetOpen('stats'); return; }
      if(A==='back'){ sheetBack(); return; }
      if(A==='cell'||A==='tray'){ if(dragT&&performance.now()-dragT<80) return; const me=[A==='cell'?'b':'t',i],it=me[0]==='b'?R.bag[i]:R.tray[i]; armOff();
        if(fuseA){ const a=fuseA; fuseA=null; if(it&&it.t==='t'&&(a[0]!==me[0]||a[1]!==me[1])){ const e=NK.fuse(R,a,me); if(e) say(e,1800); else { snd('fuse'); say('석판을 합쳤다 · '+nmOf(me[0]==='t'&&a[0]==='t'&&me[1]<a[1]?R.tray[a[1]-1]:(a[0]==='b'?R.bag[a[1]]:R.tray[a[1]])),2000); sel=a[0]==='t'&&me[0]==='t'&&me[1]<a[1]?['t',a[1]-1]:a; commit(); } render(); return; } say('합치기를 취소했다',1200); render(); return; }
        if(sel&&(sel[0]!==me[0]||sel[1]!==me[1])){ dropTo(me); return; }
        sel=sel?null:(it?me:null); render(); return; }
      if(A==='info'){ infoOpen=!(infoOpen==null?wideV():infoOpen); render(); return; }
      if(A==='auto'){ armOff(); const n=autoPut(); sel=null; if(n){ snd('ui'); say(n+'개를 가방에 놓았다',1400); commit(); } else say(R.tray.length?'놓을 빈칸이 없다':'보관함이 비어 있다',1400); render(); return; }
      if(A==='pkgo'||A==='pkno'){ if(A==='pkgo'&&pickI<0) return; if(NK.pactPick(R,A==='pkno'?-1:pickI)){ snd('ui'); if(R.pact) say(NK.PACT[R.pact][0]+josa(NK.PACT[R.pact][0],'을/를')+' 맺었다',1600); afterAct(); } return; }
      if(A==='labf'){ labF=k; labMsg=''; render(); return; }
      if(A==='labadd'){ if(!R.lab) return; const it={t:t.dataset.t,id:k}; if(!NK.item(it)) return; if(R.tray.length>=N.tray){ say('보관함이 가득 찼다 · 가방에 놓거나 「자동 배치」를 누른다',1800); return; } R.tray.push(it); labMsg=''; render(); return; }
      if(A==='labclr'){ if(!R.lab) return; if(!armed('labclr')){ armOn('labclr'); render(); return; } armOff(); R.bag=R.bag.map(()=>null); R.tray=[]; sel=null; commit(); render(); say('가방을 비웠다',1200); return; }
      if(A==='labcopy'||A==='bagcopy'){ copyCode(NK.bagCode(R)); return; }
      if(A==='labload'){ if(!R.lab) return; const el=$('nk-labcode'),B=NK.bagFrom(el?el.value:''); if(!B){ labMsg='읽을 수 없는 코드다. 「NK1:」로 시작하는 코드를 통째로 붙여 넣는다.'; render(); return; } R.bag=B; R.tray=[]; sel=null; labMsg='가방을 불러왔다.'; commit(); render(); return; }
      if(A==='unsel'){ sel=null; armOff(); render(); return; }
      if(A==='fuse'){ fuseA=fuseA?null:(sel&&selIt()&&selIt().t==='t'?sel.slice():null); if(fuseA) say('합칠 다른 석판을 누른다',1600); render(); return; }
      if(A==='rot'){ if(sel&&NK.rotate(R,sel)){ snd('tab'); commit(); } render(); return; }
      if(A==='drink'){ if(NK.drink(R)){ snd('heal'); say('물약을 마셨다 · 체력 '+Math.round(N.heal.potion*100)+'% 회복',1400); commit(); render(); } else say(R.phase==='fight'?'전투 중에 물약 버튼(Q)으로 마신다':(R.pot|0)>0?'체력이 이미 가득하다':'물약이 없다',1600); return; }
      if(A==='ev'){ const r=NK.choose(R,i); if(r){ say(r,2400); snd('page'); afterAct(); } return; }
      if(A==='totray'){ if(sel&&sel[0]==='b'&&NK.move(R,sel,['t',R.tray.length])){ sel=null; commit(); } render(); return; }
      if(A==='sell'){ const it=selIt(); if(!it) return; const d=NK.item(it),key='sell:'+sel[0]+sel[1];
        if(!R.lab&&(d.r>=2||it.t==='t')&&!armed(key)){ armOn(key); render(); return; } armOff(); const nm=nmOf(it),g=NK.sell(R,sel); if(g&&!R.lab) say(nm+' 판매 · 골드 +'+g,1400); sel=null; commit(); render(); return; }
      if(A==='opt'){ pickI=pickI===i?-1:i; render(); return; }
      if(A==='take'){ if(pickI<0) return; const r=NK.take(R,pickI); if(r) return say(r,2200); snd('item'); afterAct(); return; }
      if(A==='skip'){ if(NK.skip(R)) say('골드 +'+N.gold.skip,1200); afterAct(); return; }
      if(A==='reroll'){ if(NK.reroll(R)){ pickI=-1; commit(); render(); } return; }
      if(A==='go'){ if(R.tray.length>N.tray) return say('보관함이 넘쳤다 · 먼저 가방에 놓거나 판매한다',2000); if(NK.go(R,i)){ if(PHS[R.phase]) snd(PHS[R.phase]); afterAct(); } else say('보관함이 넘쳤다 · 먼저 가방에 놓거나 판매한다',2000); return; }
      if(A==='sreroll'){ const c=NK.rerollCost(R),r=NK.shopReroll(R); if(r) say(r,2000); else { snd('coin'); pickI=-1; say('진열을 새로 고쳤다 · 골드 -'+c,1400); } commit(); render(); return; }
      if(A==='buy'){ const it=R.shop[i]; if(!it) return; const c=NK.priceOf(R,it),s=selIt(),r=NK.buy(R,i,sel);
        if(r) say(r,2000); else { snd('buy'); say((({potion:'물약 +1',dice:'주사위 +1',cell:'가방 칸 +1',heal:'체력 '+Math.round(N.heal.potion*100)+'% 회복',ench:(s?nmOf(s)+' ':'')+'레벨 +1'})[it.k]||'구매 완료')+' · 골드 -'+c,1600); } commit(); render(); return; }
      if(A==='buysel'||A==='buyput'){ if(pickI<0) return; const it=R.shop[pickI],c=it?NK.priceOf(R,it):0; let mv=0; if(R.tray.length>=N.tray&&freeCells().length) mv=autoPut();   /* 보관함이 가득 차 있으면 먼저 가방으로 옮긴다 */
        const r=NK.buy(R,pickI); if(r) say(r,2000); else { snd('buy'); pickI=-1; sel=null; const n=A==='buyput'?autoPut(1):0; say((it?nmOf(it)+' 구매 · 골드 -'+c+' · ':'')+(n?'가방에 놓았다':A==='buyput'?'가방에 빈칸이 없어 보관함에 두었다':mv?'보관함에 있던 것은 가방에 놓았다':'보관함에 두었다'),1800); } commit(); render(); return; }
      if(A==='jarput'){ const s=selIt(),r=NK.jarPut(R,sel); if(r) say(r,2000); else { snd('jar'); sel=null; if(s) say(nmOf(s)+josa(nmOf(s),'을/를')+' 항아리에 넣었다',1400); } commit(); render(); return; }
      if(A==='jarout'){ if(NK.jarOut(R)){ snd('jar'); say(R.tray.length>N.tray?'항아리에서 꺼냈다 · 보관함이 넘쳤다':'항아리에서 꺼냈다',1600); } commit(); render(); return; }
      if(A==='jarroll'){ const c=NK.jarCost(R),r=NK.jarRoll(R); if(r) say(r,2000); else { snd('jar'); setTimeout(()=>snd('item'),380); const o=R.jarLast,nm=o?nmOf(o):'',ti=o?R.tray.indexOf(o):-1,bi=o?R.bag.indexOf(o):-1;
          say('항아리에서 '+nm+josa(nm,'이/가')+' 나왔다 · '+(ti>=N.tray?'보관함이 넘쳤다':ti>=0?'보관함에 들어갔다':bi>=0?'가방의 빈칸에 놓였다':'골드 -'+c),2600); } commit(); render(); return; }
      if(A==='leave'){ const J=Array.isArray(R.jar)?R.jar.length:0; NK.leave(R); if(J) say('항아리에 넣은 것을 돌려받았다',1600); afterAct(); return; }
      if(A==='rest'){ const hp=Math.round(R.hp); if(NK.rest(R,k)){ snd(k==='heal'?'heal':'fuse'); say(k==='heal'?'체력 '+hp+' → '+Math.round(R.hp):k==='cell'?'가방 칸 +1':'석판을 만들었다 · 보관함에 들어갔다',1600); afterAct(); } return; }
      if(A==='fggo'){ if(pickI<0) return; const nd=NK.fgOpts(R)[pickI]; if(nd&&NK.forge(R,pickI)){ snd('forge'); say(nd.n+josa(nd.n,'으로/로')+' 제련했다',1800); afterAct(); } return; }
      if(A==='wup'){ if(NK.wup(R,i)) afterAct(); return; }
      if(A==='lv'){ if(pickI<0) return; const r=NK.lvPick(R,pickI); if(r) return say(r,2200); snd('item'); afterAct(); return; }
      if(A==='lvskip'){ if(NK.lvSkip(R)){ say('골드 +'+N.gold.skip,1200); afterAct(); } return; }
      if(A==='ench'){ const s=selIt(),ph=R.phase,r=NK.enchant(R,sel); if(r) return say(r,1800); snd('forge'); say((s?nmOf(s)+' ':'')+'레벨 +1'+(R.phase==='altar'?' · 남은 횟수 '+(R.alt|0):''),1400); if(R.phase!==ph){ afterAct(); return; } commit(); render(); return; }
      if(A==='altout'){ if(NK.altarLeave(R)) afterAct(); return; }
      if(A==='lvre'){ if(NK.lvReroll(R)){ snd('page'); pickI=-1; commit(); render(); } return; }
      if(A==='fam'){ famK=famK===k?'':k; render(); return; }
      if(A==='fight'){ startFight(); return; }
      if(A==='endok'){ R=null; closeV(); return; }
      if(A==='pz-go'){ pause(false); return; }
      if(A==='pz-quit'){ if(t.dataset.sure!=='1'){ t.dataset.sure='1'; t.textContent='한 번 더 누르면 이번 도전이 끝난다'; return; } stopFight(true); NK.fought(R,{win:0,hp:0,quit:1,gold:G?G.gold:0,kills:G?G.kills:0,pot:G?G.pot:null,dm:G?G.dm:null}); fightOff(); afterAct(); return; }
    }catch(x){ later(x); } });

  /* ━━━━ 싸움 ━━━━ */
  let fbBox=null,G=null,raf=0,last=0,acc=0,paused=false,endT=0,FX=[],shake=0,cv=null,cx=null,U=40,OX=0,OY=0;
  const nkIpM=new WeakMap(); let nkIpT=0,nkIpO=0,nkFT=0,nkTR=null;   /* 그림 사이 메우기(아래 nkIpSnap) · 그리기 빈도 상한 */
  let dprCap=3,slow=0;   /* 싸움 그림의 선명도: 화소비 3까지 그리고, 그리기가 계속 밀리면 2로 낮춘다(셈과는 상관없다) */
  const inp={mx:0,my:0,dash:false,skill:false,potion:false}, keys={}; let stick=null;
  const rm=()=>document.body.classList.contains('rm');
  /* 싸움터가 위 띠 · 보스 체력 줄 · 단추에 가리지 않게 비워 둘 자리(세로 화면은 아래, 가로 화면은 오른쪽) */
  /* 마우스와 키보드가 있는 기기: 단추 자리를 비워 두지 않고 경기장을 화면 가득 쓴다 */
  const fine=()=>!!(window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches);
  const pads=(box,r,boss)=>{ const fh=box.querySelector('.nk-fh'),fb=box.querySelector('.nk-fb'),a=fh?fh.getBoundingClientRect():null,b=fb?fb.getBoundingClientRect():null,land=r.width>=r.height;
    const short=land&&r.height<=430,t=(a&&a.height?a.bottom-r.top:44)+(boss?(short?0:56):0), bt=!land&&b&&b.height?r.bottom-b.top+22:0, rt=land&&!fine()&&b&&b.width?r.right-b.left+6:0; return {t:Math.min(t,r.height*.25),b:Math.min(bt,r.height*.3),rt:Math.min(rt,r.width*.3)}; };
  const size=()=>{ const box=$('nk-fight'); if(!cv||!box) return; const r=box.getBoundingClientRect(),dpr=Math.min(dprCap,window.devicePixelRatio||1); cv.width=Math.max(2,Math.round(r.width*dpr)); cv.height=Math.max(2,Math.round(r.height*dpr));
    if(G){ const P=pads(box,r,G.k==='boss'),k=cv.width/Math.max(1,r.width),w=cv.width-P.rt*k,hh=cv.height-(P.t+P.b)*k,f=Math.min(w/G.W,hh/G.H)/16,s=Math.floor(f+1e-6);
      /* 도트 한 칸 = 기기 화소 정수 개가 기본(U = 16 × 정수 · 자리도 정수 · 그림은 UI.nkfx가 경기장 밖까지 채운다). 정수로 내리면 경기장이 많이 작아질 때(가로세로 95% 미만 = 넓이 90% 미만, 배율 1 미만)는
         소수 배율로 화면을 채운다: UI.nkfx가 정수 배로 키운 뒤 조금만 부드럽게 줄여 붙인다 */ U=s>=1&&s/f>=.95?16*s:16*f; OX=Math.round((w-G.W*U)/2); OY=Math.round(P.t*k+(hh-G.H*U)/2); } };
  const startFight=()=>{ if(!R||R.phase!=='fight') return; try{ if(typeof bgmPlay==='function'&&!(typeof BOOTQ!=='undefined'&&BOOTQ.auto)&&OPT.bgf!==0) bgmPlay(R.room&&R.room.k==='boss'?'abyssboss':'abyss'); }catch(e){} const box=$('nk-fight'); $('nk-body').hidden=true; box.hidden=false; cv=$('nk-cv'); cx=cv.getContext('2d');
    const r=box.getBoundingClientRect(),P=pads(box,r,R.room&&R.room.k==='boss'),uw=Math.max(1,r.width-P.rt),uh=Math.max(1,r.height-P.t-P.b),land=uw>=uh,short=10,long=Math.max(11,Math.min(18,Math.round(short*(land?uw/uh:uh/uw)*10)/10));
    G=NK.sim.make(R,land?[long,short]:[short,long]); hp0=R.hp; size(); FX=[]; shake=0; paused=false; endT=0; acc=0; last=0; nkIpT=-1; nkIpO=0; inp.mx=inp.my=0; inp.dash=inp.skill=false; stick=null;
    document.body.classList.add('nk-fight'); document.body.classList.toggle('nk-bossf',!!(R.room&&R.room.k==='boss')); fbBox=null; armOff();
    if(UI.nkfx) UI.nkfx.start(G,R,FX); $('nk-pz').hidden=true; hud(); raf=requestAnimationFrame(loop); };
  const stopFight=quiet=>{ try{ if(typeof bgm!=='undefined'&&bgm&&(bgmCur==='abyss'||bgmCur==='abyssboss')) bgmStop(); }catch(e){} if(raf) cancelAnimationFrame(raf); raf=0; if(!quiet) G=null; };
  /* 전투 화면을 닫고 한 판 화면으로 돌아간다(알림 자리를 정하는 body 표시도 걷는다) */
  const fightOff=()=>{ $('nk-fight').hidden=true; $('nk-body').hidden=false; document.body.classList.remove('nk-fight','nk-bossf'); };
  const pause=v=>{ if(!G||G.done) return; paused=v==null?!paused:!!v; const p=$('nk-pz'); p.hidden=!paused; if(paused){ const q=p.querySelector('[data-nk="pz-quit"]'); if(q){ q.dataset.sure=''; q.textContent='포기하기'; } } else { last=0; if(!raf) raf=requestAnimationFrame(loop); } };
  /* PC: 오른쪽 아래 버튼 뒤에 적 · 탄 · 경고가 있으면 버튼을 흐리게 한다 */
  const fbDim=()=>{ const fb=document.querySelector('#nk-fight .nk-fb'); if(!fb||!cv||!fine()) return; if(!fbBox){ const a=fb.getBoundingClientRect(),c=cv.getBoundingClientRect(); fbBox={l:a.left-c.left-16,t:a.top-c.top-16,r:a.right-c.left+16,b:a.bottom-c.top+16,k:cv.width/Math.max(1,c.width)}; }
    const B=fbBox,inB=(x,y)=>{ const px=(OX+x*U)/B.k,py=(OY+y*U)/B.k; return px>=B.l&&px<=B.r&&py>=B.t&&py<=B.b; };
    let on=false; for(const m of G.mobs||[]) if(m.hp>0&&inB(m.x,m.y)){ on=true; break; } if(!on) for(const s of G.eshots||[]) if(inB(s.x,s.y)){ on=true; break; } if(!on) for(const t of G.tele||[]) if(inB(t.x,t.y)){ on=true; break; }
    fb.classList.toggle('dim',on); };
  const hud=()=>{ if(!G) return; const p=G.p,a=$('nk-hpf'),s=$('nk-shf'),t=$('nk-hpt'),d=$('nk-hpd'),w0=Math.max(0,100*p.hp/p.max); if(a) a.style.width=w0+'%'; if(d) d.style.width=w0+'%'; if(s) s.style.width=Math.min(100,100*p.sh/p.max)+'%'; if(t) t.textContent=Math.ceil(p.hp)+' / '+p.max;
    const hb=$('nk-hpb'); if(hb) hb.classList.toggle('low',p.hp>0&&p.hp<p.max*.3);
    const xf=$('nk-xpf'); if(xf) xf.style.width=Math.min(100,100*G.xpb/NK.lvNeed(G.lv))+'%';
    const dg=$('nk-dg'); if(dg){ while(dg.children.length<p.dmax){ const s=document.createElement('i'); s.appendChild(document.createElement('u')); dg.appendChild(s); } while(dg.children.length>p.dmax) dg.lastChild.remove();
      for(let i=0;i<p.dmax;i++){ const s=dg.children[i],v=i<p.dn?100:i===p.dn?Math.max(0,Math.min(100,100*(1-p.dr/p.drT))):0; s.classList.toggle('full',i<p.dn); s.firstChild.style.width=v+'%'; } }
    const w=$('nk-wv'); if(w) w.textContent='Lv.'+G.lv+' · '+R.floor+'층 · '+(G.k==='boss'?'보스':'웨이브 '+Math.min(G.wi,G.waves.length)+' / '+G.waves.length)+' · 골드 '+(R.gold+G.gold);
    const mu=$('nk-mut'); if(mu){ const mm=G.mut&&NK.sim.MUT&&NK.sim.MUT[G.mut]; mu.hidden=!mm; if(mm) mu.textContent='변형 · '+mm[0]; }
    for(const [id,cd,mx] of [['nk-b-dash',p.dn>0?0:p.dr,p.drT],['nk-b-skill',p.scd,G.w.sk[2]]]){ const b=$(id); if(!b) continue; const on=cd>0; b.classList.toggle('cool',on); const c=b.querySelector('.cd'); if(c) c.textContent=on?(cd<10?cd.toFixed(1):Math.ceil(cd)):''; }
    const pb=$('nk-b-pot'); if(pb){ pb.classList.toggle('none',G.pot<=0); const e=pb.querySelector('em'); if(e) e.textContent=String(G.pot); }
    const bs=G.mobs.find(m=>m.boss),bb=$('nk-boss'); if(bb){ bb.hidden=!bs; if(bs){ const rg=bs.hp<bs.max*.5; bb.classList.toggle('rage',rg); bb.querySelector('i').style.width=Math.max(0,100*bs.hp/bs.max)+'%'; bb.querySelector('b').textContent=NK.sim.BOSS[bs.bi].n+(rg?' · 광폭화':''); }
      const pt=$('nk-bpat'); if(pt&&pt.textContent&&G.t-(+pt.dataset.t||0)>1.8) pt.textContent=''; }
    try{ fbDim(); }catch(e){} };
  const onEv=()=>{ const q=rm(); for(const e of G.ev){ const k=e[0]; UI.nkfx.ev(G,FX,e,q);
      if(k==='hurt'){ shake=.2; snd('hit',true); } else if(k==='kill'){ snd('kill'); if(e[4]>0) snd('coin'); } else if(k==='boom') shake=Math.max(shake,.1);
      else if(k==='atk') snd(G.w.proj?'shot':'swing'); else if(k==='skill'){ snd('ult'); shake=Math.max(shake,.12); } else if(k==='dash') snd('dash'); else if(k==='revive'){ snd('respawn'); say('부활했다'); shake=.3; }
      else if(k==='heal') snd('heal'); else if(k==='dead') shake=.4; else if(k==='clear') snd('clear');
      else if(k==='hit'){ if(!e[6]) snd(e[4]?'crit':'hit'); } else if(k==='exec') snd('crit'); else if(k==='lvup') snd('lvup'); else if(k==='dodge') snd('dash');
      else if(k==='sfx'){ const s2=NKS[e[1]]; if(s2) snd(s2); }
      else if(k==='wave'){ if(G.mobs.some(m=>m.boss&&m.hp>0)){ snd('boss'); try{ if(typeof bgmScene==='function') bgmScene('abyssboss',1); }catch(x){} } else snd('wave'); }
      else if(k==='bosspat'){ const el=$('nk-bpat'); if(el&&UI.nkfx.patName){ el.textContent=UI.nkfx.patName(e[3]); el.dataset.t=String(G.t); } } } };
  /* 그림 사이 메우기: 셈은 1/60초 걸음 그대로 두고, 걸음 직전의 자리를 셈 밖(WeakMap)에 적어 두었다가 그릴 때만 앞 걸음과 지금 사이(acc 비율)에 잠깐 놓고 그린 뒤 되돌린다.
     120Hz 화면에서도 장면마다 자리가 움직인다. 새로 생긴 것은 지금 자리에, 한 걸음에 1.5칸 넘게 옮긴 것(순간이동)은 메우지 않는다 */
  const nkIpEach=f=>{ f(G.p); for(const L of [G.mobs,G.shots,G.eshots,G.tele]) if(L) for(const o of L) f(o); };
  const nkIpSnap=()=>{ nkIpT=G.t; nkIpO=G.orb||0; nkIpEach(o=>{ let r=nkIpM.get(o); if(!r){ r={}; nkIpM.set(o,r); } r.x=o.x; r.y=o.y; r.x2=o.x2; r.y2=o.y2; r.s=1; }); };
  const nkIpOn=al=>{ const back=[],L1=(a,b)=>a+(b-a)*al,ok=(r,o)=>{ const dx=o.x-r.x,dy=o.y-r.y; return dx*dx+dy*dy<2.25; };
    nkIpEach(o=>{ const r=nkIpM.get(o); if(!r||!r.s||typeof o.x!=='number'||!ok(r,o)) return; back.push([o,o.x,o.y,o.x2,o.y2]); o.x=L1(r.x,o.x); o.y=L1(r.y,o.y); if(typeof o.x2==='number'&&typeof r.x2==='number') o.x2=L1(r.x2,o.x2); if(typeof o.y2==='number'&&typeof r.y2==='number') o.y2=L1(r.y2,o.y2); });
    const t0=G.t,o0=G.orb; nkTR=t0; if(G.t-nkIpT>0&&G.t-nkIpT<.05) G.t=L1(nkIpT,G.t); if(typeof o0==='number'&&Math.abs(o0-nkIpO)<1) G.orb=L1(nkIpO,o0); return ()=>{ for(const b of back){ b[0].x=b[1]; b[0].y=b[2]; if(b[3]!==undefined) b[0].x2=b[3]; if(b[4]!==undefined) b[0].y2=b[4]; } G.t=t0; G.orb=o0; }; };
  /* 그리기 빈도 상한(설정 「장면 수」 OPT.cap: 120 · 60 · 30). 상한보다 빨리 온 장면은 아무것도 하지 않고 다음 장면에 시간을 넘긴다 */
  const nkCapMs=()=>{ const v=typeof OPT!=='undefined'?+OPT.cap:0; return v===30||v===60?1000/v-2:0; };
  const loop=ts=>{ raf=0; if(!G||V().hidden) return; if(paused) return; if(!last){ last=ts; nkFT=ts; } { const cm=nkCapMs(); if(cm&&ts-nkFT<cm){ raf=requestAnimationFrame(loop); return; } nkFT=ts; } let dt=Math.min(.1,(ts-last)/1000); last=ts; acc+=dt; let n=0; if(dprCap>2&&(window.devicePixelRatio||1)>2){ if(dt>.03) slow++; else if(slow>0) slow-=.25; if(slow>24){ dprCap=2; size(); } }
    let mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),my=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0); if(stick){ mx=stick.x; my=stick.y; }
    while(!G.done&&acc>=1/60-1e-7&&n++<5){   /* 끝난 뒤에는 셈이 걸음을 넘기므로(G.ev가 남는다) 부르지 않는다: 마지막 사건이 장면마다 되풀이되지 않게 */
       acc=Math.max(0,acc-1/60); nkIpSnap(); NK.sim.step(G,1/60,{mx,my,atk:true,dash:inp.dash,skill:inp.skill,potion:inp.potion,gold0:R.gold}); inp.dash=false; inp.skill=false; inp.potion=false; onEv(); if(G.done) break; }
    if(n>=5) acc=0; for(const f of FX) f.t+=dt; FX=FX.filter(f=>f.t<f.T); shake=Math.max(0,shake-dt);
    { let un=null; try{ un=nkIpOn(Math.max(0,Math.min(1,acc*60))); draw(dt); }catch(e){ later(e); } finally{ if(un) un(); } try{ hud(); }catch(e){ later(e); } }
    if(G.done){ endT+=dt; if(endT>1){ const o={win:G.win,hp:G.p.hp,gold:G.gold,kills:G.kills,rev:G.rev,pot:G.pot,dm:G.dm,cmax:G.cmax,xp:G.xp}; stopFight(); NK.fought(R,o); if(o.win) say('처치 '+(o.kills|0)+(o.cmax>1?' · 최대 콤보 '+(o.cmax|0):'')+' · 잃은 체력 '+Math.max(0,Math.round(hp0-o.hp))+(R.lastGold?' · 골드 +'+R.lastGold:''),2600); fightOff(); afterAct(); return; } }
    raf=requestAnimationFrame(loop); };
  /* 그리기 */
  const draw=dt=>UI.nkfx.draw({c:cx,cv,G,R,FX,U,OX,OY,shake,rm:rm(),stick,dt:dt||0,tr:nkTR});
  /* 조작: 캔버스를 끌면 그 자리가 스틱이 된다 */
  const sp=e=>{ const r=cv.getBoundingClientRect(),k=cv.width/r.width; return [(e.clientX-r.left)*k,(e.clientY-r.top)*k,k]; };
  document.addEventListener('pointerdown',e=>{ if(!G||paused||!e.target||e.target.id!=='nk-cv') return; const [x,y,k]=sp(e); stick={id:e.pointerId,cx:x,cy:y,x:0,y:0,R:54*k}; try{ cv.setPointerCapture(e.pointerId); }catch(x2){} e.preventDefault(); });
  document.addEventListener('pointermove',e=>{ if(!stick||e.pointerId!==stick.id) return; const [x,y]=sp(e); let dx=(x-stick.cx)/stick.R,dy=(y-stick.cy)/stick.R; const l=Math.hypot(dx,dy); if(l>1){ dx/=l; dy/=l; } stick.x=dx; stick.y=dy; });
  for(const ev of ['pointerup','pointercancel']) document.addEventListener(ev,e=>{ if(stick&&e.pointerId===stick.id) stick=null; });
  document.addEventListener('pointerdown',e=>{ const b=e.target&&e.target.closest?e.target.closest('#nk-fight [data-nkb]'):null; if(!b||!G) return; const a=b.dataset.nkb; if(a==='dash') inp.dash=true; else if(a==='skill') inp.skill=true; else if(a==='potion') inp.potion=true; else if(a==='pause') pause(); e.preventDefault(); });
  const fighting=()=>!!G&&!G.done&&!V().hidden&&!$('nk-fight').hidden;
  document.addEventListener('keydown',e=>{ if(!fighting()) return; const k=e.key.toLowerCase(); if(k===' '){ inp.dash=true; e.preventDefault(); } else if(k==='e'||k==='k'){ inp.skill=true; } else if(k==='q'||k==='r'){ inp.potion=true; } else if(k==='p'&&!e.repeat){ pause(); } else if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){ keys[k]=true; e.preventDefault(); } },true);
  /* 방향키로 가방 칸 사이를 옮겨 다닌다(가로 ±1 · 세로 ±6 · 맨 아래 줄 아래는 보관함) */
  const gridNext=(a,key)=>{ const v=V(); if(!a||!v.contains(a)) return null; const nk=a.dataset.nk,i=+a.dataset.i; if(nk!=='cell'&&nk!=='tray') return null;
    const L=[...v.querySelectorAll('[data-nk="cell"]:not([disabled])')],T=[...v.querySelectorAll('[data-nk="tray"]')],cI=x=>L.find(b=>+b.dataset.i===x);
    if(nk==='cell'){ const d=key==='ArrowLeft'?-1:key==='ArrowRight'?1:key==='ArrowUp'?-N.W:N.W; const n=cI(i+d); if(n) return n; if(key==='ArrowDown') return T[0]||null; return null; }
    if(key==='ArrowUp'){ const last=L.filter(b=>+b.dataset.i%N.W===i%N.W).pop(); return last||L[L.length-1]||null; } return T[i+(key==='ArrowLeft'?-1:key==='ArrowRight'?1:0)]||null; };
  document.addEventListener('keydown',e=>{ const v=V(); if(!v||v.hidden||fighting()||!R&&view==='run'||e.ctrlKey||e.metaKey||e.altKey) return; const a=document.activeElement,tg=a&&a.tagName; if(tg==='INPUT'||tg==='TEXTAREA') return;
    if(UI.reg&&UI.reg.top&&safe(()=>UI.reg.top(),null)&&safe(()=>UI.reg.top(),null)!=='nkv') return;
    const ky=e.key;
    if(ky==='h'||ky==='H'){ e.preventDefault(); if(view==='help'){ if(fromRun&&R) sheetBack(); else closeV(); } else if(view==='run'&&R) sheetOpen('help'); return; }
    if(!R) return;
    if((ky==='c'||ky==='C')&&!R.lab&&R.phase!=='end'){ e.preventDefault(); if(view==='stats') sheetBack(); else if(view==='run') sheetOpen('stats'); return; }
    if(view!=='run') return;
    if(/^Arrow/.test(ky)){ const n=gridNext(a,ky); if(n){ e.preventDefault(); n.focus(); } return; }
    if(/^[1-9]$/.test(ky)){ const b=v.querySelector('.nk-colA [data-kn="'+ky+'"]'); if(b&&!b.disabled){ e.preventDefault(); b.click(); const n=v.querySelector('.nk-colA [data-kn="'+ky+'"]'); if(n&&n.scrollIntoView) n.scrollIntoView({block:'nearest'}); } }
    else if(ky==='Enter'&&!((tg==='BUTTON'||tg==='SUMMARY')&&v.contains(a))){ const b=v.querySelector('[data-main]:not([disabled])'); if(b){ e.preventDefault(); b.click(); } } });
  document.addEventListener('keyup',e=>{ const k=(e.key||'').toLowerCase(); if(keys[k]) keys[k]=false; });
  addEventListener('resize',()=>{ if(G&&cv) size(); });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden&&fighting()) pause(true); });

  /* ── 창 ── */
  { const d=document.createElement('div'); d.className='overlay nk'; d.id='nkv'; d.hidden=true; d.setAttribute('role','dialog'); d.setAttribute('aria-label','떨어지는 나락');
    d.innerHTML=UI.h`<div id="nk-body"></div><div id="nk-fight" hidden><canvas id="nk-cv"></canvas>
      <div class="nk-fh"><button type="button" class="tb-ic" data-nkb="pause" aria-label="일시정지(P)">${ic('pause')}</button><span class="nk-hp" id="nk-hpb"><s id="nk-hpd"></s><i id="nk-hpf"></i><u id="nk-shf"></u><b id="nk-hpt"></b></span><small id="nk-wv"></small><small class="nk-mut" id="nk-mut" hidden></small><i class="nk-xpb"><u id="nk-xpf"></u></i></div>
      <div class="nk-bossb" id="nk-boss" hidden><b></b><span><i></i></span><small id="nk-bpat"></small></div>
      <div class="nk-fb"><span class="nk-dg" id="nk-dg" role="img" aria-label="남은 대시"></span><button type="button" class="nk-b sm" id="nk-b-pot" data-nkb="potion"><b>물약</b><kbd>Q</kbd><em></em></button><button type="button" class="nk-b" id="nk-b-skill" data-nkb="skill"><b>스킬</b><kbd>E</kbd><span class="cd"></span></button><button type="button" class="nk-b big" id="nk-b-dash" data-nkb="dash"><b>대시</b><kbd>Space</kbd><span class="cd"></span></button></div>
      <div class="nk-pz" id="nk-pz" hidden><div><b>일시정지</b><p class="nk-keys">이동 WASD · 방향키 / 대시 Space / 스킬 E / 물약 Q / 일시정지 P · Esc</p><button type="button" class="go" data-nk="pz-go">계속하기</button><button type="button" class="ghost" data-nk="pz-quit">포기하기</button></div></div></div>`;
    document.body.appendChild(d); }
  if(window.matchMedia) try{ matchMedia(NKWQ).addEventListener('change',()=>{ if(!V().hidden&&!fighting()) render(); }); }catch(e){}

  UI.narak={ home, open:()=>{ if(M.run){ R=M.run; openV('run'); } }, close:closeV, isOpen:()=>!V().hidden,
    back:()=>{ if(fighting()){ pause(); return; } if(R&&(view==='stats'||(view==='help'&&fromRun))){ sheetBack(); return; } closeV(); },
    info:()=>({best:M.best,floor:M.run?Math.max(1,M.run.floor):0,stone:M.stone}), reload:()=>{ M=load(); home(); } };
  UI.on('page',p=>{ if(p==='abyss') home(); });
  for(const ev of ['ready','room']) UI.on(ev,()=>{ try{ home(); }catch(e){ later(e); } });
  try{ home(); }catch(e){ later(e); }
})();
