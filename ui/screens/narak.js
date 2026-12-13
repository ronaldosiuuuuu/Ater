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
  const snd=k=>{ try{ if(typeof sfx==='function') sfx(k); }catch(e){} };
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
  const relPal=(f,acc)=>{ const fc=(NK.FAM[f]||[])[1]||'#aeb6cc',x=RACC[acc|0]||RACC[0]; return {o:'#120a1c',a:fc,b:mixc(fc,'#000000',.42),c:mixc(fc,'#ffffff',.5),x,k:mixc(x,'#000000',.45),w:'#ffffff',m:'#aeb6cc',n:'#5d6480',d:'#a5713f',e:'#5f3d22'}; };
  const relPaint=el=>{ el.querySelectorAll('canvas[data-rel]').forEach(c=>{ const id=c.dataset.rel,K=NR.K[id],a=NK.A[id],T=K&&NR.T[K[0]]; if(!T||!a) return; const P=relPal(a.f,K[1]),x=c.getContext('2d'); x.clearRect(0,0,16,16);
    T.forEach((row,y)=>{ for(let i=0;i<16&&i<row.length;i++){ const col=P[row[i]]; if(!col) continue; x.fillStyle=col; x.fillRect(K[2]?15-i:i,y,1,1); } });
    const O=K[3]&&NR.O[K[3]]; if(O) O.forEach((row,y)=>{ for(let i=0;i<row.length;i++){ const col=P[row[i]]; if(!col) continue; x.fillStyle=col; x.fillRect((K[4]|0)+i,(K[5]|0)+y,1,1); } }); }); };
  const put=(el,html)=>{ if(!el) return; const s=String(html); if(el.__h!==s){ el.__h=s; el.innerHTML=UI.h`${html}`; sprPaint(el); relPaint(el); heroPaint(el); } };
  const home=()=>{ const el=$('abyss'); if(!el) return; const R=M.run,inRoom=safe(()=>UI.vm.roomRole()!=='solo',false);
    const wps=Object.keys(NK.WP).map(k=>{ const w=NK.WP[k],own=M.wp.includes(k),on=M.pick===k; return h`<button type="button" class="${'nk-wp'+(on?' on':'')+(own?'':' lock')}" data-nk="wp" data-k="${k}" aria-pressed="${String(on)}">${sprTag(wsKey(k,''),'wp')}<b>${w.n}</b><small>${own?w.d:armK===k?'한 번 더 누르면 나락석 '+N.wpCost[k]+'개로 해금한다':'나락석 '+N.wpCost[k]+'개로 해금'}</small><small>${'스킬 · '+w.sk[0]+' — '+w.sk[1]+' (쿨타임 '+w.sk[2]+'초)'}</small>${own?'':h`<em>${ic('lock')}</em>`}</button>`; });
    const spt=NK.statPt(M),sfree=spt-NK.statUsed(M),sfull=spt>=N.stat.pts,scost=NK.statCost(spt);
    const ups=Object.keys(NK.STAT).map(k=>{ const D=NK.STAT[k],lv=NK.statLv(M,k),full=lv>=N.stat.max,pe=D[2],pk=Object.keys(pe)[0];
      return h`<div class="${'nk-st'+(full?' full':'')}" data-k="${k}"><div class="nk-sth"><b>${D[0]}</b><em>${lv+' / '+N.stat.max}</em><small>${D[1]}</small></div><div class="nk-stb" role="img" aria-label="${D[0]+' '+lv+'단계'}">${Array.from({length:N.stat.max},(_,i)=>h`<i class="${(i<lv?'on':'')+(N.stat.at.includes(i+1)?' ms':'')}"></i>`)}</div><p class="nk-fxs"><span class="nk-fx"><u>${'1점마다 '+NK.ST[pk][0]}</u><b>${'+'+pe[pk]+NK.ST[pk][1]}</b></span><span class="nk-fx"><u>지금</u><b>${'+'+(Math.round(pe[pk]*lv*10)/10)+NK.ST[pk][1]}</b></span></p><ul class="nk-stm">${N.stat.at.map((a,i)=>h`<li class="${lv>=a?'on':''}"><b>${a}</b><span>${NK.statFx(D[3][i])}</span></li>`)}</ul><div class="nk-stpm"><button type="button" class="ghost" data-nk="stdn" data-k="${k}" aria-label="${D[0]+' 1 내리기'}"${lv<1?raw(' disabled'):''}>−</button><b>${full?'MAX':lv}</b><button type="button" class="ghost" data-nk="up" data-k="${k}" aria-label="${D[0]+' 1 올리기'}"${full||sfree<1?raw(' disabled'):''}>+</button></div></div>`; });
    put(el,h`<div class="nk-home">
      <header class="nk-hd"><canvas class="nk-hero" width="224" height="64" data-hero data-best="${M.best}" data-wp="${M.pick}" role="img" aria-label="${'일곱 구역 단면 · 최고 기록 '+M.best+'층'}"></canvas><small>NARAK</small><h1>떨어지는 나락</h1><p>세상이 버린 것들은 전부 아래로 떨어진다. 소모라의 밑바닥에서 이계의 틈까지, 일곱 구역 서른다섯 층.</p></header>
      <div class="nk-sum"><span><b>${M.best}</b><small>최고 기록(층)</small></span><span><b>${M.clears}</b><small>완주</small></span><span><b>${M.stone}</b><small>나락석</small></span><span><b>${M.seen.length+' / '+Object.keys(NK.A).length}</b><small>발견한 유물</small></span></div>
      ${inRoom?h`<p class="note">방에 들어가 있는 동안에는 나락으로 내려갈 수 없다.</p>`:''}
      ${R?h`<div class="nk-go"><button type="button" class="go" data-nk="resume"${inRoom?raw(' disabled'):''}>${'이어서 하기 · '+Math.max(1,R.floor)+'층'}</button><button type="button" class="ghost" data-nk="drop">포기하기</button></div>`
        :h`<div class="nk-ready">${sprTag(wsKey(M.pick,''),'big')}<span><b>${NK.WP[M.pick].n}</b><small>${NK.WP[M.pick].d}</small><small>${'스킬 · '+NK.WP[M.pick].sk[0]+' · 의상 '+NK.GARB[M.garb][0]+(M.dsel?' · 심도 '+M.dsel:'')}</small></span><button type="button" class="go" data-nk="start"${inRoom?raw(' disabled'):''}>내려가기</button></div><h3 class="nk-h3">무기</h3><div class="nk-wps">${wps}</div><p class="nk-lore">${NK.WP[M.pick].lore}</p><details class="nk-fgd"><summary>${NK.WP[M.pick].n+' 제련 트리 · 21종'}</summary><p class="nk-hint">${'구역 1 · 2 · 3에서 모루를 한 번씩 만난다('+N.forge.at.map(f=>f+'층').join(' · ')+'을 지난 뒤). 1단계에서 고른 형태에 따라 2단계가, 2단계에 따라 3단계가 정해진다.'}</p>${fgTree(M.pick,'')}</details><h3 class="nk-h3">의상 <small>${Object.keys(NK.GARB).filter(k=>NK.garbOk(M,k)).length+' / '+Object.keys(NK.GARB).length+' · 작은 능력이 하나씩 붙는다'}</small></h3><div class="nk-wps nk-garbs">${Object.keys(NK.GARB).map(k=>{ const g=NK.GARB[k],ok=NK.garbOk(M,k),on=M.garb===k; return h`<button type="button" class="${'nk-wp nk-garb'+(on?' on':'')+(ok?'':' lock')}" data-nk="garb" data-k="${k}" aria-pressed="${String(on)}"><b>${g[0]}</b><small>${ok?NK.descGarb(k):NK.garbNeed(k)}</small>${ok?'':h`<em>${ic('lock')}</em>`}</button>`; })}</div><p class="nk-lore">${NK.GARB[M.garb][1]}</p>${M.dep>0?h`<h3 class="nk-h3">심도 <small>${M.dsel?'적 체력 +'+N.depth.hp[M.dsel]+'% · 적 피해 +'+N.depth.dmg[M.dsel]+'% · 나락석 +'+N.depth.stone[M.dsel]+'%'+(M.dsel>=N.depth.elite?' · 일반 방에도 엘리트':''):'기본 난이도'}</small></h3><div class="nk-deps" role="group" aria-label="심도 선택">${Array.from({length:M.dep+1},(x,i)=>h`<button type="button" class="${'nk-dep'+(M.dsel===i?' on':'')}" data-nk="dep" data-i="${i}" aria-pressed="${String(M.dsel===i)}">${i?'심도 '+i:'기본'}</button>`)}</div>`:''}<div class="nk-go"><button type="button" class="go" data-nk="start"${inRoom?raw(' disabled'):''}>내려가기</button></div>`}
      <h3 class="nk-h3">스탯 <small>${'포인트 '+spt+' / '+N.stat.pts+' · 스탯마다 최대 '+N.stat.max+' · 5 · 10 · 15 · 20에서 보너스'}</small></h3>${M.refund?h`<p class="nk-hint">${'스탯 방식이 바뀌어 예전에 쓴 나락석 '+M.refund+'개를 돌려받았다. 포인트를 다시 살 수 있다.'}</p>`:''}<div class="nk-stp"><span class="nk-stpn"><b>${sfree}</b><small>${'남은 포인트 · 가진 포인트 '+spt+' / '+N.stat.pts}</small></span><button type="button" class="nk-up" data-nk="stbuy"${sfull||M.stone<scost?raw(' disabled'):''}><span><b>${sfull?'포인트를 모두 얻었다':'포인트 +1'}</b></span><em>${sfull?'MAX':'나락석 '+scost+' · 보유 '+M.stone}</em></button>${NK.statUsed(M)?h`<button type="button" class="ghost" data-nk="streset">다시 찍기</button>`:''}</div><p class="nk-hint">나락석으로 포인트를 사고, 가진 포인트는 여섯 스탯에 자유롭게 나눠 찍는다. 찍은 포인트는 언제든 빼서 다른 스탯에 옮길 수 있다.</p><div class="nk-sts">${ups}</div>
      ${M.hist.length?h`<h3 class="nk-h3">지난 도전 <small>${'최근 '+M.hist.length+'판'}</small></h3><ul class="nk-hist">${M.hist.map(x=>h`<li class="${x.c?'c':''}"><b>${x.c?'완주':x.f+'층'}</b><span>${NK.WP[x.w].n+(x.d?' · 심도 '+x.d:'')}</span><small>${'Lv.'+x.l+' · 처치 '+x.k}</small></li>`)}</ul>`:''}
      <div class="nk-go"><button type="button" class="ghost" data-nk="lab"${inRoom?raw(' disabled'):''}>연습 가방</button><button type="button" class="ghost" data-nk="dex">유물 · 석판 도감</button><button type="button" class="ghost" data-nk="help">도움말</button></div>
    </div>`); };

  /* ── 한 판 화면 ── */
  let keyTip=0,R=null,sel=null,view='run',pickI=-1,armK='',famK='',hp0=0,lastK='';
  const V=()=>$('nkv');
  const gl=it=>it&&it.t==='a'&&NR.K[it.id]&&NR.T[NR.K[it.id][0]]?raw('<canvas class="nk-rel" width="16" height="16" data-rel="'+it.id+'" aria-hidden="true"></canvas>'):UI.nkfx?raw(UI.nkfx.icon(it)):it.t==='a'?NK.FAM[NK.item(it).f][2]:'▦';
  const cellHtml=(i,st,O,RE,RA)=>{ const it=R.bag[i],open=O.has(i),d=NK.item(it),on=sel&&sel[0]==='b'&&sel[1]===i,re=RE?RE.get(i):null;
    let inner=''; if(!open) inner=h`<i class="nk-lk">${ic('lock')}</i>`;
    else if(it&&it.t==='a'){ const lv=st.lv[i],mx=d.mx; inner=h`<i class="nk-gl">${gl(it)}</i>${it.p?h`<s class="nk-pl">${'+'+it.p}</s>`:''}${st.tb&&st.tb[i]?h`<s class="${'nk-tbp'+(st.tb[i]<0?' neg':'')}">${'석판 '+(st.tb[i]>0?'+':'')+st.tb[i]}</s>`:''}<em class="${'nk-lv'+(lv<=0?' off':lv>=mx?' max':lv>1?' up':'')}">${lv<=0?(st.dup&&st.dup.has(i)?'중복':d.cond&&!NK.condOk(d.cond,i,R.bag,R.open)?'자리':'비활성'):(st.ov&&st.ov[i]?'':'Lv.')+lv+(lv>=mx&&mx>1?'★':'')}${lv>0&&st.ov&&st.ov[i]?h`<span class="nk-ov">${'+'+st.ov[i]}</span>`:''}</em>`; }
    else if(!it&&st.te&&st.te[i]&&re==null) inner=h`<s class="${'nk-tbe'+(st.te[i]<0?' neg':'')}">${(st.te[i]>0?'+':'')+st.te[i]}</s>`;
    else if(it){ const r=NK.reach(R.bag,R.open,i); inner=h`<i class="nk-gl">${gl(it)}</i><em class="${'nk-lv'+(r.on?'':' off')}">${r.on?'석판':'비활성'}</em>`; }
    const lab=!open?'잠긴 칸':it?d.n+(it.t==='a'?' · 레벨 '+st.lv[i]+' / 최대 '+d.mx+(st.ov&&st.ov[i]?' · 초과 '+st.ov[i]:''):''):'빈칸'+(st.te&&st.te[i]?' · 석판 '+(st.te[i]>0?'+':'')+st.te[i]:'');
    return h`<button type="button" class="${'nk-c'+(open?'':' lock')+(it?' has r'+d.r:'')+(it&&it.t==='t'?' tb':'')+(on?' on':'')+(RA&&RA.has(i)?(RA.get(i)>0?' rz':' rzm'):'')}" data-nk="cell" data-i="${i}"${it&&it.t==='a'?raw(' data-f="'+d.f+'"'):''}${open?'':raw(' disabled')} aria-label="${lab}">${inner}${re!=null?h`<u class="${re>0?'p':'m'}">${(re>0?'+':'')+re}</u>`:''}</button>`; };
  const board=()=>{ const st=NK.stats(R),O=NK.openSet(R.open); let RE=null;
    const s=sel&&(sel[0]==='b'?R.bag[sel[1]]:R.tray[sel[1]]);
    if(sel&&sel[0]==='b'&&s&&s.t==='t'){ const r=NK.reach(R.bag,R.open,sel[1]); RE=new Map(); for(const [j,v] of r.L) RE.set(j,(RE.get(j)||0)+v); }
    let RA=null; if(!RE){ RA=new Map(); for(let i=0;i<R.bag.length;i++) if(R.bag[i]&&R.bag[i].t==='t'&&O.has(i)){ const r=NK.reach(R.bag,R.open,i); if(r.on) for(const [j,v] of r.L) RA.set(j,(RA.get(j)||0)+v); } }
    const cells=[],rows=Math.min(N.H,NK.lastRow(R.open)+(R.open%N.W===0?2:1)); for(let i=0;i<N.W*rows;i++) cells.push(cellHtml(i,st,O,RE,RA));
    const tray=[]; for(let i=0;i<N.tray;i++){ const it=R.tray[i],d=NK.item(it),on=sel&&sel[0]==='t'&&sel[1]===i;
      tray.push(h`<button type="button" class="${'nk-c tr'+(it?' has r'+d.r:'')+(it&&it.t==='t'?' tb':'')+(on?' on':'')}" data-nk="tray" data-i="${i}" title="${it?d.n:''}"${it&&it.t==='a'?raw(' data-f="'+d.f+'"'):''} aria-label="${it?d.n:'빈 보관함 칸'}">${it?h`<i class="nk-gl">${gl(it)}</i>`:''}</button>`); }
    const fam=Object.keys(st.fam).sort((a,b)=>st.fam[b]-st.fam[a]).map(f=>{ const n=st.fam[f],nx=NK.SET[f].find(x=>x[0]>n); return h`<button type="button" class="${'nk-fam'+(famK===f?' on':'')}" data-nk="fam" data-k="${f}" data-f="${f}" aria-expanded="${String(famK===f)}" aria-label="${NK.FAM[f][0]+' 세트 효과 보기'}"><b>${NK.FAM[f][2]+' '+NK.FAM[f][0]}</b><em>${n+(nx?' / '+nx[0]:'')}</em></button>`; });
    const famP=famK&&st.fam[famK]?h`<div class="nk-setl nk-setp" data-f="${famK}"><b>${NK.FAM[famK][2]+' '+NK.FAM[famK][0]+' 세트 · 가방에 '+st.fam[famK]+'개'}</b>${NK.SET[famK].map(s=>h`<p class="${st.fam[famK]>=s[0]?'on':''}"><em>${s[0]+'개'}</em>${fxH(NK.descSet(famK,s[0]))}${st.fam[famK]>=s[0]?h`<u>발동 중</u>`:''}</p>`)}<p class="nk-lore">${NK.FAM[famK][3]}</p>${kwHtml(NK.FAMKW[famK],NK.FAM[famK][0]+' 계열의 용어')}</div>`:'';
    return h`<div class="nk-bd"><p class="nk-hint nk-cap">${'가방 '+R.open+' / '+NK.ORDER.length+'칸'+(R.open<NK.ORDER.length?' · 보스 처치 · 상점 · 휴식처에서 더 열린다':'')}</p><div class="nk-grid" role="group" aria-label="가방">${cells}</div>
      <div class="nk-tray"><small>${'보관함 '+R.tray.length+' / '+N.tray}</small>${tray}</div>${R.lab?'':h`<div class="nk-auto"><button type="button" class="ghost" data-nk="stats">스테이터스 보기</button><small>지금 내 능력치를 한눈에 본다 · C</small></div>`}${R.tray.length&&freeCells().length?h`<div class="nk-auto"><button type="button" class="ghost" data-nk="auto">${'보관함 '+R.tray.length+'개 자동 배치'}</button><small>가방에 넣어야 효과가 적용된다</small></div>`:''}
      ${fam.length?h`<div class="nk-fams">${fam}</div>${famP||h`<p class="nk-hint nk-famh">계열을 누르면 세트 효과가 보인다.</p>`}`:''}${infoHtml(st)}</div>`; };
  /* 제련 트리(v.0.0.4): 무기 하나의 마디를 모두 보여 준다. fg = 지금까지 고른 길(없으면 빈 글) */
  const fgTree=(wp,fg)=>{ fg=String(fg||''); const row=(L,pre,st)=>h`<ul class="${'nk-fgl s'+st}">${L.map((nd,i)=>{ const id=pre+i,on=!!fg&&fg.startsWith(id),nx=!on&&fg===pre; return h`<li class="${(on?'on':nx?'nx':id.startsWith(fg)?'':'off')}"><b>${sprTag(wsKey(wp,id),'sm')}${nd.n}${on?h`<u>제련함</u>`:''}</b><small>${fxH(NK.fgDesc(nd,st))}</small>${NK.WT[wp]&&NK.WT[wp][id]?h`<small class="nk-wtl"><em>${'특성 '+(st+1)}</em>${NK.WT[wp][id].map(u=>u[0]).join(' · ')}</small>`:''}${nd.c.length?row(nd.c,id,st+1):''}</li>`; })}</ul>`; return h`<div class="nk-fgt">${row(NK.FG[wp],'',0)}</div>`; };
  const fgCard=(nd,i,st)=>{ const on=pickI===i; return h`<button type="button" class="${'nk-opt util nk-fgo'+(on?' on':'')}" data-nk="opt" data-i="${i}"><i class="nk-gl">${sprTag(wsKey(R.wp,String(R.fg||'')+i),'',"⚒")}</i><span><b>${nd.n}</b>${nd.d?h`<small>${nd.d}</small>`:''}<p>${fxH(NK.fgDesc(nd,st))}</p>${nd.c.length?h`<p class="nk-own">${'다음 제련 → '+nd.c.map(c=>c.n).join(' · ')}</p>`:h`<p class="nk-own">마지막 단계</p>`}${on&&nd.c.length?h`<ul class="nk-fgn">${nd.c.map(c=>h`<li><b>${sprTag(wsKey(R.wp,String(R.fg||'')+i+nd.c.indexOf(c)),'sm')}${c.n}</b>${fxH(NK.fgDesc(c,st+1))}</li>`)}</ul>`:''}</span></button>`; };
  /* 효과 글을 칩으로(v.0.0.5): 「이름(풀이) +값」을 · 로 이은 글을 조각마다 이름 · 값으로 갈라 값이 눈에 띄게 한다. 「~한다. 」로 시작하는 자리 조건은 따로 한 줄 */
  const fxH=t=>{ t=String(t||''); let cond=''; const ci=t.indexOf('. '); if(ci>0&&ci<60&&/다$/.test(t.slice(0,ci))){ cond=t.slice(0,ci); t=t.slice(ci+2); }
    return h`${cond?h`<span class="nk-cond">${cond}</span>`:''}<span class="nk-fxs">${t.split(' · ').filter(Boolean).map(x=>{ const m=/^(.*?)\s*(\([^()]*\))?\s*([+-]\d[\d.]*[^\s\d]*)$/.exec(x); return m&&m[1]?h`<span class="nk-fx"><i>${m[1]}${m[2]?h`<u>${m[2]}</u>`:''}</i><b class="${m[3][0]==='-'&&!/감소|쿨타임|간격/.test(m[1])?'neg':''}">${m[3]}</b></span>`:h`<span class="nk-fx txt">${x}</span>`; })}</span>`; };
  const itemText=(it,lv)=>{ const d=NK.item(it); if(it.t==='t') return NK.descT(it.id,it.r); return NK.descA(it.id,lv||1); };
  /* 용어 풀이: 글에 나온 능력치(또는 용어 이름)로 NK.KW를 찾아 뜻을 붙인다 */
  const kwHtml=(L,ttl)=>L&&L.length?h`<div class="nk-kw">${ttl?h`<small>${ttl}</small>`:''}${L.map(k=>h`<p><b>${NK.KW[k][0]}</b>${NK.KW[k][1]}</p>`)}</div>`:'';
  const kwOfItem=it=>{ if(!it||it.t!=='a') return []; const d=NK.item(it); return (d.u?['uniq']:[]).concat(d.cond?['spot']:[],NK.kwOf(Object.keys(d.e))); };
  const grH=r=>h`<em class="${'nk-gr r'+r}"><i>${'◆'.repeat(r)}</i>${NK.RAR[r]}</em>`, pwOf=(it,d)=>it.t==='a'?NK.power(d):NK.powerT(d);
  const famsH=()=>R&&R.fams?h`<p class="nk-fams"><em>${'이번 판의 계열 '+R.fams.length+'종'}</em>${R.fams.map(f=>h`<span class="ae-tag nk-ft" data-f="${f}">${NK.FAM[f][2]+' '+NK.FAM[f][0]}</span>`)}</p>`:'';
  const infoHtml=st=>{ const it=sel&&(sel[0]==='b'?R.bag[sel[1]]:R.tray[sel[1]]); if(!it) return h`<p class="nk-info nk-hint">보관함이나 가방의 물건을 누른 다음 놓을 칸을 누르면 옮겨진다. 물건이 있는 칸을 누르면 서로 자리를 바꾼다. 유물 칸에는 지금 레벨(Lv.)과 석판이 올려 준 단계가 늘 보이고, 석판이 닿는 빈칸에도 +숫자가 보인다(그 칸에 유물을 놓으면 받는 단계). ★은 최대 레벨이다.</p>`;
    const d=NK.item(it),lv=it.t!=='a'?1:sel[0]==='b'?st.lv[sel[1]]:Math.min(d.mx,NK.baseLv(it));
    return h`<div class="nk-info"><div class="nk-in"><b class="${'r'+d.r}">${d.n}</b>${grH(d.r)}<em class="ae-tag nk-pw">${'위력 '+pwOf(it,d)}</em>${it.t==='a'?h`<em class="ae-tag nk-ft" data-f="${d.f}">${NK.FAM[d.f][0]}</em>${d.u?h`<em class="ae-tag nk-uq">고유</em>`:''}<em class="ae-tag">${lv<=0?(sel[0]==='b'&&st.dup&&st.dup.has(sel[1])?'중복':'비활성'):'Lv.'+lv+' / '+d.mx}</em>${it.p?h`<em class="ae-tag nk-plt">${'제단 +'+it.p}</em>`:''}`:h`<em class="ae-tag">석판</em>`}</div>${it.t==='a'&&sel[0]==='b'?(()=>{ const t=(st.tb&&st.tb[sel[1]])|0,raw0=1+(it.p|0)+t; return h`<p class="nk-lvb"><em>강화 단계</em><span>기본 1</span>${it.p?h`<span class="pl">${'제단 +'+it.p}</span>`:''}${t?h`<span class="${t<0?'neg':'tb'}">${'석판 '+(t>0?'+':'')+t}</span>`:h`<span class="no">석판 없음</span>`}<b>${'= Lv.'+Math.max(0,lv)+' / '+d.mx}</b>${raw0>d.mx?h`<small>${'넘친 '+(raw0-d.mx)+'단계는 적용되지 않는다'}</small>`:''}</p>`; })():''}
      ${it.t==='a'&&sel[0]==='b'&&st.dup&&st.dup.has(sel[1])?h`<p class="nk-dupn">같은 고유 유물이 이미 놓여 있어 이 유물은 적용되지 않는다. 판매하거나 상점의 유물 강화 재료로 쓴다.</p>`:''}<p>${it.t==='a'?fxH(itemText(it,Math.max(1,lv))):itemText(it,Math.max(1,lv))}</p>${d.lore?h`<p class="nk-lore">${d.lore}</p>`:''}${it.t==='a'?lv<d.mx?h`<p class="nk-nx"><em>다음 레벨</em>${fxH(NK.descA(it.id,Math.max(1,lv)+1))}</p><p class="nk-nx nk-mxl"><em>${'최대 Lv.'+d.mx}</em>${fxH(NK.descA(it.id,d.mx))}</p>`:h`<p class="nk-nx nk-mxl">${'최대 레벨이다 · 석판이나 제단으로 더 올려도 늘지 않는다'}</p>`:''}${kwHtml(kwOfItem(it),'용어')}
      <div class="nk-ia">${R.phase==='altar'&&it.t==='a'?h`<button type="button" class="ae-btn" data-nk="ench"${NK.baseLv(it)>=d.mx?raw(' disabled'):''}>${NK.baseLv(it)>=d.mx?'이미 최대 레벨':'제단에서 레벨 +1'}</button>`:''}${it.t==='t'&&NK.canRot(it.id)?h`<button type="button" class="ae-btn ae-btn--ghost" data-nk="rot">돌리기 ↻</button>`:''}<button type="button" class="ae-btn ae-btn--ghost" data-nk="sell">${'판매 · 골드 '+N.sell[d.r]}</button>${sel[0]==='b'&&R.tray.length<N.tray?h`<button type="button" class="ae-btn ae-btn--ghost" data-nk="totray">보관함으로</button>`:''}<button type="button" class="ae-btn ae-btn--ghost" data-nk="unsel">선택 해제</button></div></div>`; };
  const optCard=(it,i,price,sold)=>{ const d=NK.item(it),on=pickI===i,fc=it.t==='a'?(NK.stats(R).fam[d.f]||0):0,nx=it.t==='a'?NK.SET[d.f].find(x=>x[0]>fc):null,own=it.t==='a'?R.bag.concat(R.tray).filter(b=>b&&b.t==='a'&&b.id===it.id).length:0; return h`<button type="button" class="${'nk-opt r'+d.r+(on?' on':'')+(sold?' sold':'')}" data-nk="opt" data-i="${i}"${it.t==='a'?raw(' data-f="'+d.f+'"'):''}${sold?raw(' disabled'):''}>
      <i class="nk-gl">${gl(it)}</i><span><b>${d.n}</b><small>${grH(d.r)}${' '+(it.t==='a'?NK.FAM[d.f][0]+' 유물 · 최대 Lv.'+d.mx:'석판')+' · 위력 '+pwOf(it,d)}${d.u?h` <u class="nk-uqm">고유</u>`:''}${it.sale?h` <u class="nk-salem">${it.sale+'% 할인'}</u>`:''}${it.main?h` <u class="nk-mainm">주력 계열</u>`:''}</small><p>${it.t==='a'?fxH(itemText(it,1)):itemText(it,1)}</p>${it.t==='a'?h`<p class="nk-own">${'가방에 '+NK.FAM[d.f][0]+' '+fc+'개'+(nx?(nx[0]-fc===1?' · 놓으면 ('+nx[0]+') 세트 발동':' · 다음 세트까지 '+(nx[0]-fc)+'개'):'')+(own?(d.u?' · 이미 가진 고유 유물이라 겹쳐도 적용되지 않는다':' · 같은 유물 '+own+'개 보유(겹쳐 적용된다)'):'')}</p>`:''}${d.lore?h`<p class="nk-lore">${d.lore}</p>`:''}${on?kwHtml(kwOfItem(it)):''}</span>${price!=null?h`<em class="${!sold&&price>R.gold?'poor':''}">${sold?'구매 완료':'골드 '+price}${!sold&&price>R.gold?h`<small>${(price-R.gold)+' 부족'}</small>`:''}</em>`:''}</button>${price!=null&&on&&!sold?h`<div class="nk-buyb"><button type="button" class="go" data-nk="buyput"${price>R.gold?raw(' disabled'):''}>${price>R.gold?'골드가 '+(price-R.gold)+' 부족하다':'구매하고 가방에 넣기 · 골드 '+price}</button><button type="button" class="ghost" data-nk="buysel"${price>R.gold?raw(' disabled'):''}>보관함으로 구매</button></div>`:''}`; };
  /* 상점의 물건 아닌 것: [그림, 이름, 설명] */
  const UTIL={potion:()=>['♥','회복 물약','물약 하나를 챙긴다(최대 '+N.pot.max+'개 · 지금 '+(R.pot|0)+'개). 마시면 체력을 30% 회복한다'],dice:()=>['⚂','주사위','보상을 한 번 다시 뽑을 수 있다'],cell:()=>['＋','가방 확장','가방 칸을 하나 연다'],
    ench:()=>{ const it=sel&&(sel[0]==='b'?R.bag[sel[1]]:R.tray[sel[1]]),ok=it&&it.t==='a'; return ['✦','유물 강화',ok?NK.item(it).n+'의 레벨을 1 올린다. 살 때마다 값이 오른다':'가방이나 보관함의 유물을 먼저 누른 다음 산다. 그 유물의 레벨이 1 오른다']; },heal:()=>['✚','치료','그 자리에서 체력을 30% 회복한다(상점마다 한 번)']};
  const jarH=()=>{ const J=Array.isArray(R.jar)?R.jar:[],it=sel&&(sel[0]==='b'?R.bag[sel[1]]:R.tray[sel[1]]),c=NK.jarCost(R),r=J[0]?NK.item(J[0]).r:0,up=J.length>1;
    return h`<div class="nk-jar"><div class="nk-jarh"><i class="nk-gl">⚱</i><span><b>항아리</b><p>${'유물이나 석판 하나를 넣고 돌리면 같은 등급의 다른 것으로 바뀐다. 같은 등급 둘을 넣고 돌리면 한 등급 위의 것 하나가 나온다. 쓸 때마다 값이 오른다.'}</p></span></div>
      <div class="nk-jars">${[0,1].map(i=>J[i]?h`<span class="${'nk-jarc r'+NK.item(J[i]).r}">${gl(J[i])}<b>${NK.item(J[i]).n}</b>${grH(NK.item(J[i]).r)}</span>`:h`<span class="nk-jarc empty">${i?'둘째 칸 · 비워 두면 같은 등급으로':'비어 있다'}</span>`)}<em class="nk-jaro">${J.length?'→ '+NK.RAR[Math.min(4,r+(up?1:0))]+' 등급 '+(J[0].t==='a'?'유물':'석판')+' 하나':'가방이나 보관함의 물건을 누른 다음 넣는다'}</em></div>
      <div class="nk-act"><button type="button" class="ghost" data-nk="jarput"${it&&J.length<2?'':raw(' disabled')}>${it?NK.item(it).n+' 넣기':'넣을 물건을 먼저 선택한다'}</button><button type="button" class="ghost" data-nk="jarout"${J.length?'':raw(' disabled')}>꺼내기</button><button type="button" class="go" data-nk="jarroll"${J.length&&R.gold>=c?'':raw(' disabled')}>${'돌리기 · 골드 '+c}</button></div></div>`; };
  const utilCard=(it,i)=>{ const u=UTIL[it.k](); return h`<button type="button" class="${'nk-opt util'+(it.sold?' sold':'')}" data-nk="buy" data-i="${i}"${it.sold?raw(' disabled'):''}><i class="nk-gl">${u[0]}</i><span><b>${u[1]}</b><p>${u[2]}</p></span><em class="${!it.sold&&NK.priceOf(R,it)>R.gold?'poor':''}">${it.sold?(it.k==='heal'?'받음':'최대'):'골드 '+NK.priceOf(R,it)}${!it.sold&&NK.priceOf(R,it)>R.gold?h`<small>${(NK.priceOf(R,it)-R.gold)+' 부족'}</small>`:''}</em></button>`; };
  /* 구역 진행 줄: 이 구역의 다섯 층(끝은 보스) */
  const zoneMap=ch=>{ const f0=(ch-1)*N.chap,L=[]; for(let i=1;i<=N.chap;i++){ const f=f0+i; L.push(h`<i class="${(f<R.floor||(f===R.floor&&R.phase!=='fight')?'done':f===R.floor?'now':'')+(i===N.chap?' boss':'')}"></i>`); }
    return h`<div class="nk-map" role="img" aria-label="${'제'+ch+'구역 '+N.chap+'층 가운데 '+Math.max(0,Math.min(N.chap,R.floor-f0))+'층'}"><small>${'제'+ch+'구역'}</small>${L}<small>${NK.ZONE[ch-1][2]}</small></div>`; };
  const status=()=>{ const st=NK.stats(R),ch=NK.chapOf(Math.max(1,R.floor)); return h`<div class="nk-top"><button type="button" class="tb-ic" data-nk="out" aria-label="나가기(진행 상황은 저장된다)">${ic('back')}</button>
      <span class="nk-fl"><b>${R.floor?R.floor+'층':'입구'}</b><small>${NK.ZONE[ch-1][0]+(R.dep?' · 심도 '+R.dep:'')}</small></span>
      <span class="nk-hp" role="progressbar" aria-label="체력" aria-valuemin="0" aria-valuemax="${st.max}" aria-valuenow="${Math.round(R.hp)}"><i data-w="${Math.round(100*R.hp/st.max)}"></i><b>${Math.round(R.hp)+' / '+st.max}</b></span>
      <span class="nk-res"><b>${ic('coin')}${R.gold}</b><b>${ic('dice')}${R.dice}</b><button type="button" class="nk-pot" data-nk="drink" aria-label="${'물약 마시기 · '+(R.pot|0)+'개'}"${(R.pot|0)>0&&R.phase!=='fight'?'':raw(' disabled')}>${'♥ '+(R.pot|0)}</button></span><button type="button" class="tb-ic" data-nk="stats" aria-label="스테이터스 보기(C)">${ic('list')}<small>스테이터스</small></button></div>${zoneMap(ch)}<div class="nk-xpr"><b>${'Lv.'+(R.lv||1)}</b><span role="progressbar" aria-label="경험치" aria-valuemin="0" aria-valuemax="${NK.lvNeed(R.lv||1)}" aria-valuenow="${R.xp|0}"><i data-w="${Math.min(100,Math.round(100*(R.xp|0)/NK.lvNeed(R.lv||1)))}"></i></span><small>${(R.xp|0)+' / '+NK.lvNeed(R.lv||1)}</small></div>`; };
  const GUIDE={forge:'제련할 형태 하나를 눌러 고른 뒤 「이 형태로 제련한다」를 누른다. 누르면 그다음 단계에 무엇이 나오는지 보인다.',pact:'처음이라면 대가가 없는 계약을 고르면 편하다. 고른 계약은 이번 판 내내 이어진다.',reward:'유물 하나를 눌러 고른 뒤 「선택한 보상 받기」를 누른다. 받은 것은 보관함에 들어온다.',path:'보관함의 것은 「자동 배치」로 가방에 넣는다. 그다음 갈 곳을 고른다.',fight:'가방에 넣은 유물만 효과가 있다. 준비가 되면 「전투 시작」을 누른다.',shop:'골드로 유물 · 물약 · 가방 칸을 산다. 살 것이 없으면 그냥 나가도 된다.',rest:'체력이 모자라면 회복을, 넉넉하면 다른 것을 고른다.',lvup:'레벨이 올랐다. 셋 가운데 하나를 고른다.'};
  const guide=p=>M.runs===0&&GUIDE[p]?h`<p class="nk-guide" role="note"><b>길잡이</b>${GUIDE[p]}</p>`:'';
  const panel=()=>h`${guide(R.phase)}${panel0()}`;
  const panel0=()=>{ const p=R.phase;
    if(p==='pact') return h`<section class="nk-ph"><h3>나락의 계약<small>하나를 고른다</small></h3><p class="nk-hint">내려가기 전에 계약을 하나 맺을 수 있다. 계약의 효과는 이번 판 내내 이어진다. 맺지 않고 내려가도 된다.</p>${famsH()}<div class="nk-opts">${R.popts.map((k,i)=>{ const P=NK.PACT[k],on=pickI===i; return h`<button type="button" class="${'nk-opt util'+(on?' on':'')}" data-nk="opt" data-i="${i}"><i class="nk-gl">☾</i><span><b>${P[0]}</b><p>${NK.descPact(k)}</p><p class="nk-lore">${P[1]}</p>${on?kwHtml(NK.kwOf(Object.keys(P[2]))):''}</span></button>`; })}</div>
        <div class="nk-act"><button type="button" class="go" data-nk="pkgo"${pickI<0?raw(' disabled'):''}>${pickI<0?'계약을 먼저 선택한다':'이 계약을 맺는다'}</button><button type="button" class="ghost" data-nk="pkno">계약 없이 내려간다</button></div></section>`;
    if(p==='reward'){ const ttl=R.first?'나락의 입구 · 첫 유물을 고른다':R.rk==='chest'?'보물 상자 · 하나를 고른다':R.rk==='boss'?'보스 처치 · 보상을 고른다':'전투 승리 · 보상을 고른다';
      return h`<section class="nk-ph"><h3>${ttl}${R.lastGold&&!R.first&&R.rk!=='chest'?h`<small>${'골드 +'+R.lastGold+(R.lastDice?' · 주사위 +'+R.lastDice:'')}</small>`:''}</h3><div class="nk-opts">${R.opts.map((it,i)=>optCard(it,i))}</div>
        <div class="nk-act"><button type="button" class="go" data-nk="take"${pickI<0?raw(' disabled'):''}>${pickI<0?'보상을 먼저 선택한다':'선택한 보상 받기'}</button><button type="button" class="ghost" data-nk="reroll"${R.dice>0?'':raw(' disabled')}>${'다시 뽑기 · 주사위 '+R.dice}</button><button type="button" class="ghost" data-nk="skip">${'건너뛰기 · 골드 +'+N.gold.skip}</button></div></section>`; }
    if(p==='path'){ const over=R.tray.length>N.tray;
      return h`<section class="nk-ph"><h3>${'다음 경로'}<small>${(R.floor+1)+'층'}</small></h3>${R.floor%N.chap===0?h`<p class="nk-zone"><b>${'제'+NK.chapOf(R.floor+1)+'구역 · '+NK.ZONE[NK.chapOf(R.floor+1)-1][0]}</b>${NK.ZONE[NK.chapOf(R.floor+1)-1][1]}</p>`:''}<div class="nk-paths">${R.paths.map((x,i)=>h`<button type="button" class="${'nk-path k-'+x.k}" data-nk="go" data-i="${i}"${over?raw(' disabled'):''}><b>${NK.PATHN[x.k][0]}</b><small>${NK.PATHN[x.k][1]}</small></button>`)}</div></section>`; }
    if(p==='shop') return h`<section class="nk-ph"><h3>상점<small>${'골드 '+R.gold}</small></h3><p class="nk-shh">${'유물 · 석판은 눌러서 선택하면 바로 밑에 구매 버튼이 뜬다. 물약 · 주사위 같은 것은 누르면 바로 산다.'}</p><div class="nk-opts">${R.shop.map((it,i)=>it.k?utilCard(it,i):optCard(it,i,NK.priceOf(R,it),it.sold))}</div>
        <div class="nk-act nk-shact"><button type="button" class="ghost" data-nk="sreroll"${R.gold<NK.rerollCost(R)?raw(' disabled'):''}>${'진열 새로 고침 · 골드 '+NK.rerollCost(R)}</button><button type="button" class="ghost" data-nk="leave">상점 나가기</button></div>${jarH()}</section>`;
    if(p==='rest') return h`<section class="nk-ph"><h3>휴식처<small>하나를 고른다</small></h3><div class="nk-paths"><button type="button" class="nk-path k-rest" data-nk="rest" data-k="heal"><b>휴식</b><small>체력을 40% 회복한다</small></button><button type="button" class="nk-path k-chest" data-nk="rest" data-k="cell"${R.open>=NK.ORDER.length?raw(' disabled'):''}><b>가방 확장</b><small>가방 칸을 하나 연다</small></button><button type="button" class="nk-path k-shop" data-nk="rest" data-k="tablet"${R.tray.length>=N.tray?raw(' disabled'):''}><b>석판 제작</b><small>무작위 석판 하나를 얻는다</small></button></div></section>`;
    if(p==='lvup'){ return h`<section class="nk-ph nk-lvp"><h3>${'레벨 업 · Lv.'+(R.lv||1)}<small>${'유물이나 석판을 하나 고른다'+(R.lvp>1?' · 남은 선택 '+R.lvp:'')}</small></h3><div class="nk-opts">${R.lopts.map((it,i)=>optCard(it,i))}</div>
        <div class="nk-act"><button type="button" class="go" data-nk="lv"${pickI<0?raw(' disabled'):''}>${pickI<0?'하나를 먼저 선택한다':'선택한 것 받기'}</button><button type="button" class="ghost" data-nk="lvre"${R.dice>0?'':raw(' disabled')}>${'다시 뽑기 · 주사위 '+R.dice}</button><button type="button" class="ghost" data-nk="lvskip">${'건너뛰기 · 골드 +'+N.gold.skip}</button></div><p class="nk-hint">${'레벨이 오르면 유물이나 석판 셋 가운데 하나를 고른다. 고르면 체력을 '+Math.round(N.lv.heal*100)+'% 회복한다.'}</p></section>`; }
    if(p==='altar'){ return h`<section class="nk-ph"><h3>강화 제단<small>${'남은 횟수 '+(R.alt|0)}</small></h3><p class="nk-zone">가방이나 보관함의 유물을 누른 다음 「제단에서 레벨 +1」을 누른다. 올린 레벨은 석판이 없어도 그 유물에 남는다. 유물마다 정해진 최대 레벨까지만 오른다.</p><div class="nk-act"><button type="button" class="ghost" data-nk="altout">제단을 떠난다</button></div></section>`; }
    if(p==='forge'){ const st=String(R.fg||'').length,O=NK.fgOpts(R);
      return h`<section class="nk-ph"><h3>${sprTag('anvil','sm')}${'모루 · 무기 제련'}<small>${'제련 '+(st+1)+' / '+N.forge.at.length+' · 지금 무기 '+NK.wpName(R)}</small></h3><p class="nk-zone">${'누군가 두고 간 모루가 아직 달아 있다. 무기를 올려 새 형태 하나로 제련한다. 고른 형태에 따라 다음 모루에서 나오는 제련이 달라지고, 한 번 고르면 되돌릴 수 없다.'}</p><div class="nk-opts">${O.map((nd,i)=>fgCard(nd,i,st))}</div>
        <div class="nk-act"><button type="button" class="go" data-nk="fggo"${pickI<0?raw(' disabled'):''}>${pickI<0?'제련할 형태를 먼저 선택한다':'이 형태로 제련한다'}</button></div><details class="nk-fgd"><summary>${'제련 트리 전체 보기 · '+NK.WP[R.wp].n}</summary>${fgTree(R.wp,R.fg)}</details></section>`; }
    if(p==='wup'){ const t=NK.wupTier(R),O=NK.wupOpts(R),fp=NK.fgPath(R.wp,String(R.fg||'').slice(0,t+1)),fn=fp.length===t+1?fp[t].n:'';
      return h`<section class="nk-ph"><h3>${'무기 특성 · '+NK.wpName(R)}<small>${'특성 '+(t+1)+' / 3'}</small></h3>${fn?h`<p class="nk-zone">${'제련한 형태 「'+fn+'」에서 나오는 특성이다. 다른 형태로 제련했다면 다른 특성이 나온다.'}</p>`:''}<div class="nk-paths">${O.map((o,i)=>h`<button type="button" class="${'nk-path k-elite'+(o.u[0]==='w'&&t===2&&i===2?' nk-wtx':'')}" data-nk="wup" data-i="${i}"><b>${o.d[0]}${o.u[0]==='w'&&t===2&&i===2?h`<em class="ae-tag">극의</em>`:''}</b><small>${fxH(o.d[1])}</small></button>`)}</div><p class="nk-hint">${'보스를 처치해 체력을 '+Math.round(N.heal.boss*100)+'% 회복하고 가방 칸 '+N.bossCell+'개가 열렸다.'}</p></section>`; }
    if(p==='event'){ const E=NK.EV[R.ev]; return h`<section class="nk-ph"><h3>${E[0]}<small>이벤트</small></h3><p class="nk-zone">${E[1]}</p><div class="nk-paths">${E[2].map((o,i)=>{ const no=NK.evNo(R,i); return h`<button type="button" class="nk-path k-event" data-nk="ev" data-i="${i}"${no?raw(' disabled'):''}><b>${o[0]}</b><small>${no?o[1]+' · '+no:o[1]}</small></button>`; })}</div></section>`; }
    if(p==='fight') return h`<section class="nk-ph"><h3>${NK.PATHN[R.room.k][0]}<small>${R.floor+'층'}</small></h3>${R.tray.length&&freeCells().length?h`<div class="nk-warn" role="status"><span>${'보관함에 '+R.tray.length+'개가 남아 있다. 가방에 넣지 않으면 효과가 없다.'}</span><button type="button" class="ghost" data-nk="auto">자동 배치</button></div>`:''}<div class="nk-act"><button type="button" class="go" data-nk="fight">전투 시작</button></div><p class="nk-hint">${R.room.k==='boss'?NK.ZONE[NK.chapOf(R.floor)-1][2]+'. 이 구역의 주인이 기다린다.':'공격은 가장 가까운 적에게 자동으로 나간다. 붉은 경고 범위를 피하고 대시와 스킬을 쓴다.'}</p></section>`;
    return ''; };
  const DMN={atk:'기본 공격',skill:'스킬 · 대시',fire:'화염 · 폭발',bolt:'번개',frost:'냉기',dot:'화상 · 중독 · 오라'};
  const dmHtml=()=>{ const D=R.dm||{},K=Object.keys(D).filter(k=>D[k]>0).sort((a,b)=>D[b]-D[a]),sum=K.reduce((s,k)=>s+D[k],0); if(!sum) return '';
    return h`<div class="nk-dm"><h3 class="nk-h3">${'준 피해 '+Math.round(sum).toLocaleString()}</h3>${K.map(k=>h`<p><span>${DMN[k]||'그 밖'}</span><i><u data-w="${Math.max(1,Math.round(100*D[k]/sum))}"></u></i><b>${Math.round(100*D[k]/sum)+'%'}</b></p>`)}</div>`; };
  const endHtml=()=>{ const P=R.pay||NK.payout(R),st=NK.stats(R); return h`<div class="nk-end"><header class="nk-hd"><small>${R.done?'CLEAR':'FALLEN'}</small><h1>${R.done?'나락의 바닥에 닿았다':R.floor+'층에서 쓰러졌다'}</h1><p>${R.done?'여기가 내려갈 수 있는 끝이다. 이 아래는 이계다. 이제 올라갈 일만 남았다.':NK.ZONE[NK.chapOf(Math.max(1,R.floor))-1][0]+' · 떨어진 것은 다시 떨어질 수 있다.'}</p></header>
      <div class="nk-sum"><span><b>${R.floor}</b><small>도달 층</small></span><span><b>${R.kills}</b><small>처치한 적</small></span><span><b>${R.bosses}</b><small>처치한 보스</small></span><span><b>${R.cmax|0}</b><small>최고 콤보</small></span></div>${R.newDep?h`<p class="nk-newdep">${'심도 '+R.newDep+'이 열렸다 · 첫 화면에서 고를 수 있다'}</p>`:''}
      <div class="nk-pay"><span>${'나락석 +'+P.stone+(R.dep?' (심도 '+R.dep+')':'')}</span><span>${'코인 +'+P.coin.toLocaleString()}</span></div>
      ${dmHtml()}
      ${famsH()}${Object.keys(st.fam).some(f=>st.fam[f]>0)?h`<p class="nk-hint">${'등장 확률 증가: '+Object.keys(st.fam).filter(f=>st.fam[f]>0).sort((a,b)=>st.fam[b]-st.fam[a]).map(f=>NK.FAM[f][0]+' +'+Math.round((NK.famW(st.fam,f)-1)*100)+'%').join(' · ')}</p>`:''}${st.sets.length?h`<p class="nk-hint">${'발동한 세트 효과: '+st.sets.map(s=>NK.FAM[s[0]][0]+' '+s[1]).join(' · ')}</p>`:''}
      <div class="nk-act"><button type="button" class="go" data-nk="endok">돌아가기</button></div></div>`; };
  const SGRP=[['공격','atk aspd area range proj pierce echo nth elite far ambush cull mark boom dashd'],['치명타','crit critd bleed'],['방어 · 생존','hp hpp def regen ls shield shregen dodge thorns killheal revive weaken'],['스킬 · 대시 · 이동','skillcd skilld skillreset afterskill dashcd dashn dashhaste dodgeatk mv'],['속성 · 상태 이상','burn burnd burnx aura chill slowd nova novacd chain chaind chainn bolt boltcd poison toxd poisonx spread orbit orbd stun exec'],['조건부 공격력','lowatk fullatk goldatk shieldatk rage ragespd hpatk soul'],['골드 · 행운','gold luck price']];
  const statsHtml=()=>{ const st=NK.stats(R),S=st.S,Z=NK.sheet(R),used=new Set(),tile=(v,l,s)=>h`<span><b>${v}</b><small>${l}</small>${s?h`<em>${s}</em>`:''}</span>`;
    const grp=SGRP.map(g=>{ const ks=g[1].split(' ').filter(k=>{ used.add(k); return S[k]&&NK.ST[k]; }); return ks.length?h`<div class="nk-sgr"><h4>${g[0]}</h4><p class="nk-fxs">${ks.map(k=>fxH(NK.fmt(k,S[k])))}</p></div>`:''; }),etc=Object.keys(S).filter(k=>S[k]&&NK.ST[k]&&!used.has(k));
    return h`<div class="nk-sheet"><div class="ae-sh"><b>스테이터스</b><span class="nk-wpn">${sprTag(wsKey(R.wp,R.fg),'sm')}${NK.wpName(R)+' · Lv.'+(R.lv||1)}</span><button type="button" class="tb-ic" data-nk="back" aria-label="닫기">${ic('x')}</button></div>
      <div class="nk-sg">${tile(Z.hp+' / '+Z.max,'체력',Z.shield?'보호막 +'+Z.shield:'')}${tile(Z.dmg,'기본 공격 피해','한 번 적중')}${tile(Z.aps+'회','초당 공격','간격 '+Z.cd+'초')}${tile(Z.crit+'%','치명타 확률','치명타 피해 ×'+(Z.critm/100))}${tile(Z.dps,'예상 초당 피해','기본 공격 · 치명타 포함')}${tile(Z.def+'%','받는 피해 감소',Z.dodge?'회피 '+Z.dodge+'%':'')}${tile(Z.ehp,'실질 체력','감소 · 보호막 포함')}${tile(Z.scd+'초','스킬 쿨타임',Z.sk+(Z.skd?' · 피해 +'+Z.skd+'%':''))}${tile(Z.dashn+'회','대시','충전 '+Z.dashre+'초')}${tile(Z.mv+'%','이동 속도','')}</div>
      <p class="nk-hint">${'가방의 유물 · 석판 · 세트 효과, 나락석 스탯, 무기 제련 · 특성, 의상, 계약을 모두 더한 지금 수치다. 조건이 붙은 능력치(광란 · 영혼 등)는 평소 값에 넣지 않았다.'}</p>
      ${Object.keys(NK.STAT).some(k=>NK.statLv(M,k))?h`<div class="nk-sgr"><h4>나락석 스탯</h4><p class="nk-fxs">${Object.keys(NK.STAT).filter(k=>NK.statLv(M,k)).map(k=>h`<span class="nk-fx"><u>${NK.STAT[k][0]}</u><b>${NK.statLv(M,k)}</b></span>`)}</p></div>`:''}
      ${grp}${etc.length?h`<div class="nk-sgr"><h4>기타</h4><p class="nk-fxs">${etc.map(k=>fxH(NK.fmt(k,S[k])))}</p></div>`:''}${NK.fgDmg(R)?h`<p class="nk-hint">${'무기 제련으로 기본 공격 피해 +'+NK.fgDmg(R)+'%'}</p>`:''}
      <h3 class="nk-h3">무기 제련 <small>${String(R.fg||'').length+' / '+N.forge.at.length+' · 모루는 '+N.forge.at.map(f=>f+'층').join(' · ')+'을 지나면 나온다'}</small></h3><details class="nk-fgd"${String(R.fg||'').length?raw(' open'):''}><summary>${NK.WP[R.wp].n+' 제련 트리'}</summary>${fgTree(R.wp,R.fg)}</details>
      ${R.wup.length?h`<h3 class="nk-h3">무기 특성</h3><ul class="nk-st">${R.wup.map(u=>{ const w=NK.wupOf(R,u); return h`<li>${w[0]+' — '+w[1]}</li>`; })}</ul>`:''}
      <div class="nk-act"><button type="button" class="ghost" data-nk="bagcopy">가방 코드 복사</button></div>
      <h3 class="nk-h3">세트 효과</h3>${Object.keys(st.fam).length?Object.keys(st.fam).map(f=>h`<div class="nk-setl" data-f="${f}"><b>${NK.FAM[f][2]+' '+NK.FAM[f][0]+' '+st.fam[f]}</b>${NK.SET[f].map(s=>h`<p class="${st.fam[f]>=s[0]?'on':''}"><em>${s[0]+'개'}</em>${fxH(NK.descSet(f,s[0]))}${st.fam[f]>=s[0]?h`<u>발동 중</u>`:''}</p>`)}</div>`):h`<p class="nk-hint">같은 계열 유물을 가방에 2 · 4 · 6 · 8 · 10 · 12개 놓으면 세트 효과가 발동한다.</p>`}
      <div class="nk-act"><button type="button" class="ghost" data-nk="back">닫기</button></div></div>`; };
  const dexHtml=()=>h`<div class="nk-sheet"><div class="ae-sh"><b>도감</b><span>${'유물 '+M.seen.length+' / '+Object.keys(NK.A).length+' · 석판 '+Object.keys(NK.T).length}</span><button type="button" class="tb-ic" data-nk="close" aria-label="닫기">${ic('x')}</button></div>
      ${Object.keys(NK.FAM).map(f=>h`<h3 class="nk-h3 nk-ft" data-f="${f}">${NK.FAM[f][2]+' '+NK.FAM[f][0]}<small>${NK.SET[f].map(s=>'('+s[0]+') '+NK.descSet(f,s[0])).join(' / ')}</small></h3><p class="nk-lore">${NK.FAM[f][3]}</p><ul class="nk-dex">${Object.values(NK.A).filter(a=>a.f===f).map(a=>M.seen.includes(a.id)?h`<li class="${'r'+a.r}"><b><i class="nk-gl">${gl({t:'a',id:a.id})}</i>${a.n}</b>${grH(a.r)}<small>${fxH(NK.descA(a.id,1))}</small><small>${'최대 Lv.'+a.mx}</small>${a.lore?h`<small class="nk-lore">${a.lore}</small>`:''}</li>`:h`<li class="un"><b>???</b><small>${NK.RAR[a.r]+' · 미발견'}</small></li>`)}</ul>`)}
      <h3 class="nk-h3">석판</h3><ul class="nk-dex">${Object.values(NK.T).map(t=>h`<li class="${'r'+t.r}"><b>${t.n}</b><small>${NK.descT(t.id)}</small></li>`)}</ul>
      <div class="nk-act"><button type="button" class="ghost" data-nk="close">닫기</button></div></div>`;
  const helpHtml=()=>h`<div class="nk-sheet"><div class="ae-sh"><b>도움말</b><span></span><button type="button" class="tb-ic" data-nk="close" aria-label="닫기">${ic('x')}</button></div>
      <ul class="nk-help"><li><b>진행</b> 층마다 경로를 고른다. 전투 · 엘리트 · 보물 상자 · 상점 · 휴식처 · 강화 제단 · 이벤트가 있고, 5층마다 그 구역의 보스가 나온다. 일곱 구역, 35층이 끝이다.</li>
      <li><b>가방</b> 받은 유물과 석판은 먼저 보관함(4칸)에 들어온다. 보관함의 물건을 누른 다음 가방의 열린 칸을 누르면 놓인다. 가방에 놓아야 효과가 적용되고 보관함에 둔 것은 효과가 없다. 보관함이 가득 차면 새 보상을 받을 수 없으니 가방에 놓거나 판매한다. 가방은 처음에 가로 6칸 네 줄(24칸)이 열려 있고, 보스를 잡으면 두 칸, 상점 · 휴식처 · 이벤트에서는 한 칸씩 더 열어 42칸까지 넓힐 수 있다.</li>
      <li><b>고유 유물</b> 「고유」가 붙은 유물은 같은 것을 여러 개 놓아도 레벨이 가장 높은 하나만 적용된다. 나머지는 칸에 「중복」으로 표시되고 세트 개수에도 들지 않는다. 고유가 아닌 유물은 겹쳐 놓는 만큼 모두 적용된다.</li>
      <li><b>상점</b> 유물 여섯(하나는 내가 가장 많이 놓은 계열)과 석판 둘이 진열되고 그중 하나는 할인된다. 골드를 내고 진열을 새로 고칠 수 있다. 「유물 강화」는 가방의 유물을 먼저 누른 다음 사면 그 유물의 레벨이 오르고, 「치료」는 그 자리에서 체력을 회복한다.</li>
      <li><b>항아리</b> 상점에 있다. 유물이나 석판 하나를 넣고 돌리면 같은 등급의 다른 것으로 바뀌고, 같은 종류 · 같은 등급 둘을 넣고 돌리면 한 등급 위의 것 하나가 나온다. 강화한 레벨은 이어지고, 쓸 때마다 값이 오른다. 돌리지 않고 나가면 넣은 것은 보관함으로 돌아온다.</li>
      <li><b>주사위</b> 보상을 다시 뽑는 데 쓴다. 보스를 처치하면 ${N.diceGain.boss}개, 엘리트를 처치하면 ${Math.round(N.diceGain.elite*100)}% 확률로 1개, 레벨이 ${N.diceGain.lv}의 배수가 될 때 1개를 얻는다. 상점에서도 살 수 있다.</li>
      <li><b>등장 확률</b> 가방에 놓은 계열의 유물은 더 자주 나온다. 그 계열 유물 하나마다 등장 무게가 ${Math.round(N.adapt.per*100)}%씩 늘고 최대 +${Math.round(N.adapt.max*100)}%까지 오른다.</li>
      <li><b>의상</b> 첫 화면에서 의상을 고르면 작은 능력이 하나 붙는다. 더 깊이 내려가거나 완주하면 새 의상이 열린다.</li>
      <li><b>계약</b> 내려가기 전에 계약 셋 가운데 하나를 맺을 수 있다. 효과는 그 판 내내 이어지고, 얻는 것과 잃는 것이 함께 있는 계약도 있다. 맺지 않아도 된다.</li>
      <li><b>등급</b> 유물과 석판은 일반(◆) · 희귀(◆◆) · 영웅(◆◆◆) · 전설(◆◆◆◆) 네 등급이다. 등급이 높을수록 「위력」이 높고, 등급끼리는 위력 구간이 겹치지 않는다(유물: 일반 60~120 · 희귀 130~200 · 영웅 220~310 · 전설 390 이상). 깊은 구역일수록 높은 등급이 자주 나온다.</li>
      <li><b>석판</b> 석판은 가방 칸을 하나 차지하고 그 자체로는 효과가 없다. 석판마다 정해진 방향의 칸에 놓인 유물의 레벨을 올려 준다. 여러 석판이 같은 유물을 가리키면 더해지고, 유물마다 정해진 최대 레벨까지만 오른다(가방 칸에 ★로 뜬다). 최대 레벨을 넘겨 버려지는 단계는 레벨 옆에 빨간 +숫자로 뜬다. 강한 석판은 일부 칸의 레벨을 내리기도 한다. 레벨이 0이 된 유물은 「비활성」이 되어 효과가 없고 세트 개수에도 들지 않는다. 조건이 붙은 석판은 조건이 맞지 않으면 「비활성」으로 뜬다. 가방에 놓인 석판을 누르면 건드리는 칸에 +숫자 · -숫자가 보인다.</li>
      <li><b>세트 효과</b> 같은 계열 유물을 가방에 2 · 4 · 6 · 8 · 10 · 12개 놓으면 세트 효과가 발동한다. 단계는 겹쳐서 모두 적용된다. 비활성 유물과 보관함의 유물은 세지 않는다.</li>
      <li><b>무기 강화</b> 2 · 4 · 6번째 보스를 처치하면 무기 특성 셋 가운데 하나를 고른다. 구역 1 · 2 · 3에서는 모루를 한 번씩 만나 무기를 새 형태로 제련한다. 1단계에서 고른 형태에 따라 2단계가, 2단계에 따라 3단계가 정해지고, 제련할 때마다 기본 공격 피해가 오르며 형태마다 다른 능력이 붙는다. 무기마다 21종이 있다.</li>
      <li><b>전투</b> 공격은 가장 가까운 적에게 자동으로 나간다. 적이 공격하기 전에 붉은 경고 범위가 먼저 표시된다. 대시 중에는 피해를 받지 않는다. 적의 몸에 닿는 것만으로는 다치지 않는다. 스킬은 적이 닿는 거리에 있을 때만 나가고, 헛나가도 쿨타임은 돌지 않는다.</li>
      <li><b>석판 돌리기</b> 방향이 있는 석판은 누른 다음 「돌리기」로 90도씩 돌릴 수 있다. 돌리면 레벨을 올려 주는 칸도 함께 돈다.</li>
      <li><b>물약</b> 물약은 세 개까지 들고 다닌다. 전투 중에는 「물약」 버튼(키보드 Q)로, 그 밖에는 위쪽의 ♥ 숫자를 눌러 마신다. 마시면 체력을 30% 회복한다.</li>
      <li><b>이벤트</b> 경로에 가끔 「이벤트」가 나온다. 싸우지 않고 고를 것 가운데 하나를 고르며, 얻는 것과 잃는 것이 함께 있다.</li>
      <li><b>무기 특성</b> 2 · 4 · 6번째 보스를 처치하면 무기 특성을 하나 고른다. 나오는 특성은 제련한 형태에 따라 다르다. 첫 특성은 1단계 형태, 둘째는 2단계 형태, 셋째는 3단계 형태의 것이 나오고, 셋째에는 무기마다 하나씩 있는 「극의」가 함께 나온다. 형태마다 어떤 특성이 나오는지는 제련 트리에서 볼 수 있다.</li>
      <li><b>레벨</b> 적을 처치하면 경험치가 쌓인다. 레벨이 오르면 전투가 끝난 뒤 유물이나 석판 셋 가운데 하나를 고르고 체력을 5% 회복한다. 주사위로 다시 뽑거나, 건너뛰고 골드를 받을 수 있다. 1 · 3 · 5번째 보스는 선택을 한 번 더 준다.</li>
      <li><b>최대 레벨</b> 유물마다 최대 레벨이 다르다. 흔한 유물일수록 높이 오르고(대개 일반 8 · 희귀 7 · 영웅 6 · 전설 5), 대시 횟수나 부활처럼 효과가 큰 유물은 2~4에서 멈춘다. 유물을 누르면 지금 레벨과 최대 레벨, 최대일 때의 수치가 보인다.</li>
      <li><b>강화 제단</b> 3층부터 경로에 가끔 나온다. 가방이나 보관함의 유물 레벨을 두 번 올려 주며(한 유물에 두 번도 된다), 올린 레벨은 유물을 옮겨도 남는다(칸 왼쪽 위에 +숫자).</li>
      <li><b>대시</b> 기본 2회까지 모아 두고 쓸 수 있다. 쓴 칸은 1.4초에 하나씩 다시 차며, 대시 버튼 위의 게이지로 남은 횟수를 본다.</li>
      <li><b>세트 효과 보기</b> 가방 아래의 계열 이름을 누르면 그 계열의 세트 효과와 지금 발동 중인 단계가 나온다.</li>
      <li><b>콤보</b> 적을 맞힐 때마다 1씩 쌓이고, 콤보 하나마다 주는 피해가 0.4%씩(최대 20%) 늘어난다. 피해를 받거나 2.5초 동안 맞히지 못하면 0으로 돌아간다. 오라 · 화상 · 중독으로는 쌓이지 않는다.</li>
      <li><b>엘리트 특성</b> 8층부터 엘리트는 특성 하나를 갖고 나온다. 신속(이동 속도 +35%) · 강인(체력 +40%) · 재생(초마다 체력 2% 회복) · 폭발(쓰러진 자리가 잠시 뒤 터진다).</li>
      <li><b>심도</b> 35층을 완주하면 다음 심도가 열린다(최대 5). 심도 1은 적 체력 +25% · 적이 주는 피해 +12% · 얻는 나락석 +30%이고, 단계가 오를수록 더 크게 늘어 심도 5는 +155% · +72% · +180%다. 심도 3부터는 일반 방의 마지막 웨이브에도 엘리트가 나온다. 심도 1부터는 엘리트가 1층부터 특성을 갖는다.</li>
      <li><b>끌어다 놓기</b> 유물과 석판은 끌어서 다른 칸이나 보관함에 놓을 수 있다. 마우스는 바로 끌고, 손가락은 잠깐 누르고 있다가 끈다. 다른 것이 있는 칸에 놓으면 서로 자리를 바꾼다. 눌러서 고른 뒤 놓을 칸을 누르는 방법도 그대로 된다.</li>
      <li><b>상태 이상</b> 화상 · 중독 · 둔화 · 흡혈은 기본 공격과 스킬이 맞았을 때만 걸린다(오라 · 낙뢰 · 폭발 · 연쇄 번개로는 걸리지 않는다). 중독은 맞을 때마다 한 겹씩 5겹까지 쌓이고, 4초 동안 다시 맞히지 않으면 풀린다. 둔화는 70%까지만 적용되고, 보스는 이동만 조금 느려진다.</li>
      <li><b>상한</b> 받는 피해 감소 75% · 회피 50% · 상점 할인 60% · 스킬과 대시 쿨타임 감소 70%. 넘는 수치는 적용되지 않는다.</li>
      <li><b>조작</b> 화면을 누른 채 끌면 그 자리가 조종간이 되어 움직인다. 화면 오른쪽 아래의 「대시」 · 「스킬」 버튼을 눌러 쓴다. 키보드는 WASD나 방향키 · 스페이스(대시) · E나 K(스킬) · Esc(일시정지).</li>
      <li><b>쓰러지면</b> 그 판은 끝난다. 내려간 만큼 나락석과 코인을 받고, 나락석으로 스탯을 올리거나 새 무기를 해금한다.</li>
      <li><b>스탯</b> 힘 · 민첩 · 체력 · 인내 · 신비 · 탐욕 여섯 가지가 있다. 나락석으로 포인트를 사고(모두 40), 가진 포인트를 스탯에 자유롭게 나눠 찍는다. 스탯마다 최대 20이고 5 · 10 · 15 · 20에서 보너스가 붙는다. 찍은 포인트는 언제든 다시 나눌 수 있다.</li>
      <li><b>강화 단계</b> 가방 칸 오른쪽 위의 「석판 +숫자」는 석판이 올려 준 단계다. 유물을 누르면 기본 · 제단 · 석판이 어떻게 더해졌는지 보인다.</li></ul>
      <h3 class="nk-h3">용어</h3>${kwHtml(Object.keys(NK.KW))}
      <div class="nk-act"><button type="button" class="ghost" data-nk="close">닫기</button></div></div>`;
  /* ── 연습 가방(4.8.0): 발견한 유물과 석판을 마음대로 놓아 본다. 판과는 따로이고 가방 코드로 주고받는다 ── */
  let labF='fire',labMsg='';
  const mkLab=()=>{ const L=NK.newRun(M,M.pick,1); L.lab=1; L.phase='lab'; L.popts=null; L.opts=null; L.first=0; L.open=NK.ORDER.length; L.tray=[]; const B=M.lab&&NK.bagFrom(M.lab); if(B) L.bag=B; return L; };
  const labTop=()=>{ const st=NK.stats(R); return h`<div class="nk-top"><button type="button" class="tb-ic" data-nk="out" aria-label="나가기(놓은 것은 저장된다)">${ic('back')}</button><span class="nk-fl"><b>연습 가방</b><small>${'최대 체력 '+st.max+' · 발동 중인 세트 '+st.sets.length}</small></span><span class="nk-res"></span><button type="button" class="tb-ic" data-nk="stats" aria-label="스테이터스 보기(C)">${ic('list')}<small>스테이터스</small></button></div>`; };
  const labPanel=()=>{ const fams=Object.keys(NK.FAM).concat(['t']),L=labF==='t'?Object.keys(NK.T).map(id=>({t:'t',id})):M.seen.filter(id=>NK.A[id].f===labF).map(id=>({t:'a',id}));
    return h`<section class="nk-ph"><h3>연습 가방<small>실제 판에는 영향이 없다</small></h3><p class="nk-hint">발견한 유물과 석판을 눌러 보관함에 꺼낸 뒤 가방에 놓아 본다. 세트 효과와 석판 배치를 미리 맞춰 볼 수 있다.</p>
      <div class="nk-deps" role="group" aria-label="계열 선택">${fams.map(f=>h`<button type="button" class="${'nk-dep'+(labF===f?' on':'')}" data-nk="labf" data-k="${f}" aria-pressed="${String(labF===f)}">${f==='t'?'석판':NK.FAM[f][0]}</button>`)}</div>
      ${L.length?h`<div class="nk-labl">${L.map(it=>{ const d=NK.item(it); return h`<button type="button" class="${'nk-labi r'+d.r}" data-nk="labadd" data-t="${it.t}" data-k="${it.id}"><i class="nk-gl">${gl(it)}</i><b>${d.n}</b></button>`; })}</div>`:h`<p class="nk-hint">이 계열에서 아직 발견한 유물이 없다. 나락에서 한 번 얻은 유물만 꺼낼 수 있다.</p>`}
      <div class="nk-act"><button type="button" class="ghost" data-nk="labcopy">가방 코드 복사</button><button type="button" class="ghost" data-nk="labclr">가방 비우기</button></div>
      <div class="nk-labc"><input type="text" id="nk-labcode" class="nk-labin" maxlength="1200" autocomplete="off" spellcheck="false" aria-label="가방 코드" placeholder="받은 가방 코드를 여기에 붙여 넣는다"><button type="button" class="ghost" data-nk="labload">불러오기</button></div>${labMsg?h`<p class="nk-hint" role="status">${labMsg}</p>`:''}</section>`; };
  const copyCode=c=>{ const done=()=>say('가방 코드를 복사했다',1500),fall=()=>{ const el=$('nk-labcode'); if(el){ el.value=c; el.focus(); el.select(); say('코드를 칸에 적어 두었다 · 길게 눌러 복사한다',2200); } else say(c,4000); };
    try{ if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(c).then(done,fall); else fall(); }catch(e){ fall(); } };
  const render=()=>{ const v=V(); if(!v||v.hidden) return; const ys=['.nk-colA','.nk-colB'].map(q=>{ const e=v.querySelector(q); return e?e.scrollTop:0; }),k0=R?R.phase+'|'+view:'';
    let html; if(view==='dex') html=dexHtml(); else if(view==='help') html=helpHtml(); else if(!R) return; else if(view==='stats') html=statsHtml();
    else if(R.phase==='end') html=h`<div class="nk-run">${endHtml()}</div>`;
    else if(R.lab) html=h`<div class="nk-run two">${labTop()}<div class="nk-cols"><div class="nk-colA">${labPanel()}</div><div class="nk-colB">${board()}</div></div></div>`;
    else html=h`<div class="nk-run two">${status()}<div class="nk-cols"><div class="nk-colA">${panel()}</div><div class="nk-colB">${board()}</div></div></div>`;
    put($('nk-body'),html); const same=k0===lastK; lastK=k0; ['.nk-colA','.nk-colB'].forEach((q,j)=>{ const e=v.querySelector(q); if(e) e.scrollTop=q==='.nk-colA'&&!same?0:ys[j]; });
    v.querySelectorAll('[data-w]').forEach(i=>{ i.style.width=i.dataset.w+'%'; }); };
  const openV=w=>{ const v=V(); if(!v) return; view=w||'run'; sel=null; pickI=-1; v.hidden=false; $('nk-fight').hidden=true; $('nk-body').hidden=false; render(); };
  const closeV=()=>{ const v=V(); if(!v||v.hidden) return; stopFight(true); v.hidden=true; if(R&&R.lab){ M.lab=NK.bagCode(R); save(); R=M.run||null; } else if(R&&R.phase!=='end'){ M.run=R; save(); } home(); if(UI.emit) UI.emit('tower'); };
  const commit=()=>{ if(R&&R.lab){ M.lab=NK.bagCode(R); save(); return; } M.run=R&&R.phase!=='end'?R:null; if(R) for(const id of R.seen) if(!M.seen.includes(id)) M.seen.push(id); save(); };
  const finish=()=>{ if(R.pay) return; const P=NK.payout(R); R.pay=P; M.stone+=P.stone; M.runs++; if(R.done){ M.clears++; const d1=Math.min(N.depth.max,(R.dep|0)+1); if(d1>M.dep){ M.dep=d1; R.newDep=d1; } } M.best=Math.max(M.best,R.done?N.floors:R.floor); M.hist.unshift({w:R.wp,f:R.floor|0,d:R.dep|0,l:R.lv||1,k:R.kills|0,c:R.done?1:0}); M.hist.length=Math.min(8,M.hist.length); M.run=null;
    for(const id of R.seen) if(!M.seen.includes(id)) M.seen.push(id); save();
    try{ if(typeof PF!=='undefined'&&P.coin>0){ PF.coin+=P.coin; pfSave(); } }catch(e){ later(e); } snd(R.done?'win':'lose'); };
  const afterAct=()=>{ sel=null; pickI=-1; if(R.phase==='end') finish(); else commit(); render(); };

  /* 고른 것(sel)을 me 자리로 옮긴다(자리에 다른 것이 있으면 서로 바꾼다) */
  /* 보관함의 것을 가방 빈칸에 알아서 넣는다: 석판은 유물에 가장 많이 닿는 칸, 유물은 석판이 가장 많이 닿는 칸, 같으면 앞 칸부터 */
  const freeCells=()=>R?NK.ORDER.slice(0,R.open).filter(i=>!R.bag[i]):[];
  const autoPut=one=>{ if(one===1&&R.tray.length>1) R.tray.unshift(R.tray.pop());   /* one = 방금 얻은 것 하나만 */
    let n=0; for(let g=0;g<(one===1?1:N.tray+2)&&R.tray.length;g++){ const F=freeCells(); if(!F.length) break; const it=R.tray[0]; let best=F[0],bs=-1;
      if(it.t==='t'){ for(const c of F){ R.bag[c]=it; let v=0; for(const [j] of NK.reach(R.bag,R.open,c).L) if(R.bag[j]&&R.bag[j].t==='a') v++; R.bag[c]=null; if(v>bs){ bs=v; best=c; } } }
      else { const W=new Map(); for(let i=0;i<R.bag.length;i++) if(R.bag[i]&&R.bag[i].t==='t') for(const [j,v] of NK.reach(R.bag,R.open,i).L) W.set(j,(W.get(j)||0)+Math.abs(v)); const cd=NK.item(it).cond; for(const c of F){ let v=W.get(c)||0; if(cd){ R.bag[c]=it; if(NK.condOk(cd,c,R.bag,R.open)) v+=100; R.bag[c]=null; } if(v>bs){ bs=v; best=c; } } }
      if(!NK.move(R,['t',0],['b',best])) break; n++; }
    return n; };
  const dropTo=me=>{ const it=me[0]==='b'?R.bag[me[1]]:R.tray[me[1]],to=me[0]==='t'&&!it?['t',Math.min(me[1],R.tray.length)]:me; if(sel[0]==='t'&&me[0]==='t'&&!it){ sel=null; render(); return; } if(NK.move(R,sel,to)){ snd('ui'); sel=null; commit(); } else sel=it?me:null; render(); };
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
    try{
      if(A==='wp'){ if(M.wp.includes(k)) M.pick=k; else { const c=N.wpCost[k]; if(M.stone<c) return say('나락석이 부족하다 · '+(c-M.stone)+'개 더 필요하다'); if(armK!==k){ armK=k; home(); return; } armK=''; M.stone-=c; M.wp.push(k); M.pick=k; } save(); home(); return; }
      if(A==='dep'){ if(i>=0&&i<=M.dep){ M.dsel=i; save(); home(); snd('ui'); } return; }
      if(A==='up'){ if(!NK.STAT[k]) return; const lv=NK.statLv(M,k); if(lv>=N.stat.max||NK.statUsed(M)>=NK.statPt(M)) return; M.st[k]=lv+1; save(); home(); snd('ui'); return; }
      if(A==='stdn'){ if(!NK.STAT[k]) return; const lv=NK.statLv(M,k); if(lv<1) return; M.st[k]=lv-1; save(); home(); snd('ui'); return; }
      if(A==='stbuy'){ const p=NK.statPt(M),c=NK.statCost(p); if(p>=N.stat.pts||M.stone<c) return; M.stone-=c; M.pt=p+1; M.refund=0; save(); home(); snd('ui'); return; }
      if(A==='streset'){ M.st={}; save(); home(); snd('ui'); return; }
      if(A==='garb'){ if(!NK.GARB[k]) return; if(!NK.garbOk(M,k)) return say(NK.GARB[k][0]+' · '+NK.garbNeed(k)); M.garb=k; save(); home(); return; }
      if(A==='start'){ if(M.run) return; R=NK.newRun(M,M.pick,UI.rand?Math.floor(UI.rand()*4294967296):Date.now()); commit(); openV('run'); return; }
      if(A==='resume'){ if(!M.run) return home(); R=M.run; openV('run'); return; }
      if(A==='drop'){ if(t.dataset.sure!=='1'){ t.dataset.sure='1'; t.textContent='한 번 더 누르면 포기한다'; return; } R=M.run; if(R){ R.phase='end'; finish(); openV('run'); } return; }
      if(A==='lab'){ R=mkLab(); labMsg=''; openV('run'); return; }
      if(A==='dex'||A==='help'){ openV(A); return; }
      if(A==='close'){ closeV(); return; }
      if(!R) return;
      if(A==='out'){ closeV(); return; }
      if(A==='stats'){ view='stats'; render(); return; }
      if(A==='back'){ view='run'; render(); return; }
      if(A==='cell'||A==='tray'){ if(dragT&&performance.now()-dragT<80) return; const me=[A==='cell'?'b':'t',i],it=me[0]==='b'?R.bag[i]:R.tray[i];
        if(sel&&(sel[0]!==me[0]||sel[1]!==me[1])){ dropTo(me); return; }
        sel=sel?null:(it?me:null); render(); return; }
      if(A==='auto'){ const n=autoPut(); sel=null; if(n){ snd('ui'); say(n+'개를 가방에 넣었다',1400); commit(); } render(); return; }
      if(A==='pkgo'||A==='pkno'){ if(A==='pkgo'&&pickI<0) return; if(NK.pactPick(R,A==='pkno'?-1:pickI)){ snd('ui'); if(R.pact) say(NK.PACT[R.pact][0]+'을 맺었다',1600); afterAct(); } return; }
      if(A==='labf'){ labF=k; labMsg=''; render(); return; }
      if(A==='labadd'){ if(!R||!R.lab) return; const it={t:t.dataset.t,id:k}; if(!NK.item(it)) return; if(R.tray.length>=N.tray){ say('보관함이 가득 찼다 · 가방에 놓거나 「자동 배치」를 누른다',1800); return; } R.tray.push(it); labMsg=''; render(); return; }
      if(A==='labclr'){ if(!R||!R.lab) return; if(t.dataset.sure!=='1'){ t.dataset.sure='1'; t.textContent='한 번 더 누르면 모두 비운다'; return; } R.bag=R.bag.map(()=>null); R.tray=[]; sel=null; commit(); render(); return; }
      if(A==='labcopy'||A==='bagcopy'){ if(R) copyCode(NK.bagCode(R)); return; }
      if(A==='labload'){ if(!R||!R.lab) return; const el=$('nk-labcode'),B=NK.bagFrom(el?el.value:''); if(!B){ labMsg='읽을 수 없는 코드다. 「NK1:」로 시작하는 코드를 통째로 붙여 넣는다.'; render(); return; } R.bag=B; R.tray=[]; sel=null; labMsg='가방을 불러왔다.'; commit(); render(); return; }
      if(A==='unsel'){ sel=null; render(); return; }
      if(A==='rot'){ if(sel&&NK.rotate(R,sel)){ snd('ui'); commit(); } render(); return; }
      if(A==='drink'){ if(NK.drink(R)){ snd('ui'); say('물약을 마셨다 · 체력 30% 회복',1400); commit(); render(); } else say((R.pot|0)>0?'체력이 이미 가득하다':'물약이 없다',1400); return; }
      if(A==='ev'){ const r=NK.choose(R,i); if(r){ say(r,1800); snd('ui'); afterAct(); } return; }
      if(A==='totray'){ if(sel&&sel[0]==='b'&&NK.move(R,sel,['t',R.tray.length])){ sel=null; commit(); } render(); return; }
      if(A==='sell'){ if(sel){ const g=NK.sell(R,sel); if(g) say('판매 완료 · 골드 +'+g,1200); sel=null; commit(); render(); } return; }
      if(A==='opt'){ pickI=pickI===i?-1:i; render(); return; }
      if(A==='take'){ if(pickI<0) return; const r=NK.take(R,pickI); if(r) return say(r,2200); snd('ui'); afterAct(); return; }
      if(A==='skip'){ NK.skip(R); afterAct(); return; }
      if(A==='reroll'){ if(NK.reroll(R)){ pickI=-1; commit(); render(); } return; }
      if(A==='go'){ if(NK.go(R,i)) afterAct(); else say('보관함이 넘쳤다 · 먼저 가방에 놓거나 판매한다'); return; }
      if(A==='sreroll'){ const r=NK.shopReroll(R); if(r) say(r,2000); else { snd('ui'); pickI=-1; } commit(); render(); return; }
      if(A==='buy'){ const r=NK.buy(R,i,sel); if(r) say(r,2000); else snd('ui'); commit(); render(); return; }
      if(A==='buysel'||A==='buyput'){ if(pickI<0) return; let mv=0; if(R.tray.length>=N.tray&&freeCells().length) mv=autoPut();   /* 보관함이 가득 차 있으면 먼저 가방으로 옮긴다 */
        const r=NK.buy(R,pickI); if(r) say(r,2000); else { snd('ui'); pickI=-1; sel=null; const n=A==='buyput'?autoPut(1):0; say(n?'구매 완료 · 가방에 넣었다':A==='buyput'?'구매 완료 · 가방에 빈칸이 없어 보관함에 두었다':mv?'구매 완료 · 보관함이 가득 차 있던 것은 가방에 넣었다':'구매 완료 · 보관함에 두었다',1600); } commit(); render(); return; }
      if(A==='jarput'){ const r=NK.jarPut(R,sel); if(r) say(r,2000); else { snd('ui'); sel=null; } commit(); render(); return; }
      if(A==='jarout'){ if(NK.jarOut(R)) snd('ui'); commit(); render(); return; }
      if(A==='jarroll'){ const r=NK.jarRoll(R); if(r) say(r,2000); else { snd('ui'); const o=R.jarLast; say('항아리에서 '+NK.item(o).n+josa(NK.item(o).n,'이/가')+' 나왔다 · 보관함에 들어갔다',2400); } commit(); render(); return; }
      if(A==='leave'){ NK.leave(R); afterAct(); return; }
      if(A==='rest'){ if(NK.rest(R,k)) afterAct(); return; }
      if(A==='fggo'){ if(pickI<0) return; const nd=NK.fgOpts(R)[pickI]; if(nd&&NK.forge(R,pickI)){ snd('ui'); say(nd.n+josa(nd.n,'으로/로')+' 제련했다',1800); afterAct(); } return; }
      if(A==='wup'){ if(NK.wup(R,i)) afterAct(); return; }
      if(A==='lv'){ if(pickI<0) return; const r=NK.lvPick(R,pickI); if(r) return say(r,2200); snd('ui'); afterAct(); return; }
      if(A==='lvskip'){ if(NK.lvSkip(R)) afterAct(); return; }
      if(A==='ench'){ const r=NK.enchant(R,sel); if(r) return say(r,1800); snd('ui'); say('레벨이 올랐다',1200); if(R.phase!=='altar') sel=null; commit(); render(); return; }
      if(A==='altout'){ if(NK.altarLeave(R)) afterAct(); return; }
      if(A==='lvre'){ if(NK.lvReroll(R)){ snd('ui'); pickI=-1; commit(); render(); } return; }
      if(A==='fam'){ famK=famK===k?'':k; render(); return; }
      if(A==='fight'){ startFight(); return; }
      if(A==='endok'){ R=null; closeV(); return; }
      if(A==='pz-go'){ pause(false); return; }
      if(A==='pz-quit'){ if(t.dataset.sure!=='1'){ t.dataset.sure='1'; t.textContent='한 번 더 누르면 이번 도전이 끝난다'; return; } stopFight(true); NK.fought(R,{win:0,hp:0,gold:G?G.gold:0,kills:G?G.kills:0,pot:G?G.pot:null,dm:G?G.dm:null}); $('nk-fight').hidden=true; $('nk-body').hidden=false; afterAct(); return; }
    }catch(x){ later(x); } });

  /* ━━━━ 싸움 ━━━━ */
  let G=null,raf=0,last=0,acc=0,paused=false,endT=0,FX=[],shake=0,cv=null,cx=null,U=40,OX=0,OY=0;
  let dprCap=3,slow=0;   /* 싸움 그림의 선명도: 화소비 3까지 그리고, 그리기가 계속 밀리면 2로 낮춘다(셈과는 상관없다) */
  const inp={mx:0,my:0,dash:false,skill:false,potion:false}, keys={}; let stick=null;
  const rm=()=>document.body.classList.contains('rm');
  /* 싸움터가 위 띠 · 보스 체력 줄 · 단추에 가리지 않게 비워 둘 자리(세로 화면은 아래, 가로 화면은 오른쪽) */
  /* 마우스와 키보드가 있는 기기: 단추 자리를 비워 두지 않고 경기장을 화면 가득 쓴다 */
  const fine=()=>!!(window.matchMedia&&matchMedia('(hover:hover) and (pointer:fine)').matches);
  const pads=(box,r,boss)=>{ const fh=box.querySelector('.nk-fh'),fb=box.querySelector('.nk-fb'),a=fh?fh.getBoundingClientRect():null,b=fb?fb.getBoundingClientRect():null,land=r.width>=r.height;
    const t=(a&&a.height?a.bottom-r.top:44)+(boss?56:0), bt=!land&&b&&b.height?r.bottom-b.top+22:0, rt=land&&!fine()&&b&&b.width?r.right-b.left+6:0; return {t:Math.min(t,r.height*.25),b:Math.min(bt,r.height*.3),rt:Math.min(rt,r.width*.3)}; };
  const size=()=>{ const box=$('nk-fight'); if(!cv||!box) return; const r=box.getBoundingClientRect(),dpr=Math.min(dprCap,window.devicePixelRatio||1); cv.width=Math.max(2,Math.round(r.width*dpr)); cv.height=Math.max(2,Math.round(r.height*dpr));
    if(G){ const P=pads(box,r,G.k==='boss'),k=cv.width/Math.max(1,r.width),w=cv.width-P.rt*k,hh=cv.height-(P.t+P.b)*k; U=Math.min(w/G.W,hh/G.H); OX=(w-G.W*U)/2; OY=P.t*k+(hh-G.H*U)/2; } };
  const startFight=()=>{ if(!R||R.phase!=='fight') return; try{ if(typeof bgmPlay==='function'&&!(typeof BOOTQ!=='undefined'&&BOOTQ.auto)&&OPT.bgf!==0) bgmPlay('abyss'); }catch(e){} const box=$('nk-fight'); $('nk-body').hidden=true; box.hidden=false; cv=$('nk-cv'); cx=cv.getContext('2d');
    const r=box.getBoundingClientRect(),P=pads(box,r,R.room&&R.room.k==='boss'),uw=Math.max(1,r.width-P.rt),uh=Math.max(1,r.height-P.t-P.b),land=uw>=uh,short=10,long=Math.max(11,Math.min(18,Math.round(short*(land?uw/uh:uh/uw)*10)/10));
    G=NK.sim.make(R,land?[long,short]:[short,long]); hp0=R.hp; size(); FX=[]; shake=0; paused=false; endT=0; acc=0; last=0; inp.mx=inp.my=0; inp.dash=inp.skill=false; stick=null;
    if(!keyTip&&fine()){ keyTip=1; say('이동 WASD · 대시 Space · 스킬 E · 물약 Q · 일시정지 P',3200); }
    if(UI.nkfx) UI.nkfx.start(G,R,FX); $('nk-pz').hidden=true; hud(); raf=requestAnimationFrame(loop); };
  const stopFight=quiet=>{ try{ if(typeof bgm!=='undefined'&&bgm&&bgmCur==='abyss') bgmStop(); }catch(e){} if(raf) cancelAnimationFrame(raf); raf=0; if(!quiet) G=null; };
  const pause=v=>{ if(!G||G.done) return; paused=v==null?!paused:!!v; const p=$('nk-pz'); p.hidden=!paused; if(paused){ const q=p.querySelector('[data-nk="pz-quit"]'); if(q){ q.dataset.sure=''; q.textContent='포기하기'; } } else { last=0; if(!raf) raf=requestAnimationFrame(loop); } };
  const hud=()=>{ if(!G) return; const p=G.p,a=$('nk-hpf'),s=$('nk-shf'),t=$('nk-hpt'); if(a) a.style.width=Math.max(0,100*p.hp/p.max)+'%'; if(s) s.style.width=Math.min(100,100*p.sh/p.max)+'%'; if(t) t.textContent=Math.ceil(p.hp)+' / '+p.max;
    const xf=$('nk-xpf'); if(xf) xf.style.width=Math.min(100,100*G.xpb/NK.lvNeed(G.lv))+'%';
    const dg=$('nk-dg'); if(dg){ while(dg.children.length<p.dmax){ const s=document.createElement('i'); s.appendChild(document.createElement('u')); dg.appendChild(s); } while(dg.children.length>p.dmax) dg.lastChild.remove();
      for(let i=0;i<p.dmax;i++){ const s=dg.children[i],v=i<p.dn?100:i===p.dn?Math.max(0,Math.min(100,100*(1-p.dr/p.drT))):0; s.classList.toggle('full',i<p.dn); s.firstChild.style.width=v+'%'; } }
    const w=$('nk-wv'); if(w) w.textContent='Lv.'+G.lv+' · '+R.floor+'층 · '+(G.k==='boss'?'보스':'웨이브 '+Math.min(G.wi,G.waves.length)+' / '+G.waves.length)+' · 골드 '+(R.gold+G.gold);
    for(const [id,cd,mx] of [['nk-b-dash',p.dn>0?0:p.dr,p.drT],['nk-b-skill',p.scd,G.w.sk[2]]]){ const b=$(id); if(!b) continue; const on=cd>0; b.classList.toggle('cool',on); const c=b.querySelector('.cd'); if(c) c.textContent=on?(cd<10?cd.toFixed(1):Math.ceil(cd)):''; }
    const pb=$('nk-b-pot'); if(pb){ pb.classList.toggle('none',G.pot<=0); const e=pb.querySelector('em'); if(e) e.textContent=String(G.pot); }
    const bs=G.mobs.find(m=>m.boss),bb=$('nk-boss'); if(bb){ bb.hidden=!bs; if(bs){ bb.querySelector('i').style.width=Math.max(0,100*bs.hp/bs.max)+'%'; bb.querySelector('b').textContent=NK.sim.BOSS[bs.bi].n; } } };
  const onEv=()=>{ const q=rm(); for(const e of G.ev){ const k=e[0]; UI.nkfx.ev(G,FX,e,q);
      if(k==='hurt'){ shake=.2; snd('hit'); } else if(k==='kill') snd('kill'); else if(k==='boom') shake=Math.max(shake,.1);
      else if(k==='atk') snd(G.w.proj?'shot':'swing'); else if(k==='skill'){ snd('ult'); shake=Math.max(shake,.12); } else if(k==='dash') snd('jump'); else if(k==='revive'){ snd('respawn'); say('부활했다'); shake=.3; }
      else if(k==='heal') snd('respawn'); else if(k==='dead') shake=.4; else if(k==='clear') snd('ui'); } };
  const loop=ts=>{ raf=0; if(!G||V().hidden) return; if(paused) return; if(!last) last=ts; let dt=Math.min(.1,(ts-last)/1000); last=ts; acc+=dt; let n=0; if(dprCap>2&&(window.devicePixelRatio||1)>2){ if(dt>.03) slow++; else if(slow>0) slow-=.25; if(slow>24){ dprCap=2; size(); } }
    let mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),my=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0); if(stick){ mx=stick.x; my=stick.y; }
    while(acc>=1/60&&n++<5){ acc-=1/60; NK.sim.step(G,1/60,{mx,my,atk:true,dash:inp.dash,skill:inp.skill,potion:inp.potion,gold0:R.gold}); inp.dash=false; inp.skill=false; inp.potion=false; onEv(); if(G.done) break; }
    if(n>=5) acc=0; for(const f of FX) f.t+=dt; FX=FX.filter(f=>f.t<f.T); shake=Math.max(0,shake-dt);
    try{ draw(dt); hud(); }catch(e){ later(e); }
    if(G.done){ endT+=dt; if(endT>1){ const o={win:G.win,hp:G.p.hp,gold:G.gold,kills:G.kills,rev:G.rev,pot:G.pot,dm:G.dm,cmax:G.cmax,xp:G.xp}; stopFight(); NK.fought(R,o); if(o.win) say('처치 '+(o.kills|0)+(o.cmax>1?' · 최대 콤보 '+(o.cmax|0):'')+' · 잃은 체력 '+Math.max(0,Math.round(hp0-o.hp))+(o.gold?' · 골드 +'+Math.round(o.gold):''),2600); $('nk-fight').hidden=true; $('nk-body').hidden=false; afterAct(); return; } }
    raf=requestAnimationFrame(loop); };
  /* 그리기 */
  const draw=dt=>UI.nkfx.draw({c:cx,cv,G,R,FX,U,OX,OY,shake,rm:rm(),stick,dt:dt||0});
  /* 조작: 캔버스를 끌면 그 자리가 스틱이 된다 */
  const sp=e=>{ const r=cv.getBoundingClientRect(),k=cv.width/r.width; return [(e.clientX-r.left)*k,(e.clientY-r.top)*k,k]; };
  document.addEventListener('pointerdown',e=>{ if(!G||paused||!e.target||e.target.id!=='nk-cv') return; const [x,y,k]=sp(e); stick={id:e.pointerId,cx:x,cy:y,x:0,y:0,R:54*k}; try{ cv.setPointerCapture(e.pointerId); }catch(x2){} e.preventDefault(); });
  document.addEventListener('pointermove',e=>{ if(!stick||e.pointerId!==stick.id) return; const [x,y]=sp(e); let dx=(x-stick.cx)/stick.R,dy=(y-stick.cy)/stick.R; const l=Math.hypot(dx,dy); if(l>1){ dx/=l; dy/=l; } stick.x=dx; stick.y=dy; });
  for(const ev of ['pointerup','pointercancel']) document.addEventListener(ev,e=>{ if(stick&&e.pointerId===stick.id) stick=null; });
  document.addEventListener('pointerdown',e=>{ const b=e.target&&e.target.closest?e.target.closest('#nk-fight [data-nkb]'):null; if(!b||!G) return; const a=b.dataset.nkb; if(a==='dash') inp.dash=true; else if(a==='skill') inp.skill=true; else if(a==='potion') inp.potion=true; else if(a==='pause') pause(); e.preventDefault(); });
  const fighting=()=>!!G&&!G.done&&!V().hidden&&!$('nk-fight').hidden;
  document.addEventListener('keydown',e=>{ if(!fighting()) return; const k=e.key.toLowerCase(); if(k===' '){ inp.dash=true; e.preventDefault(); } else if(k==='e'||k==='k'){ inp.skill=true; } else if(k==='q'||k==='r'){ inp.potion=true; } else if(k==='p'&&!e.repeat){ pause(); } else if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){ keys[k]=true; e.preventDefault(); } },true);
  document.addEventListener('keydown',e=>{ const v=V(); if(!v||v.hidden||fighting()||view!=='run'||!R||e.ctrlKey||e.metaKey||e.altKey) return; const a=document.activeElement,tg=a&&a.tagName; if(tg==='INPUT'||tg==='TEXTAREA') return;
    if(UI.reg&&UI.reg.top&&safe(()=>UI.reg.top(),null)&&safe(()=>UI.reg.top(),null)!=='nkv') return;
    if(e.key==='c'||e.key==='C'){ e.preventDefault(); view='stats'; render(); return; }
    if(/^[1-9]$/.test(e.key)){ const L=v.querySelectorAll('.nk-colA .nk-paths>button,.nk-colA .nk-opts>button'),b=L[+e.key-1]; if(b&&!b.disabled){ e.preventDefault(); b.click(); const n=v.querySelectorAll('.nk-colA .nk-paths>button,.nk-colA .nk-opts>button')[+e.key-1]; if(n&&n.scrollIntoView) n.scrollIntoView({block:'nearest'}); } }
    else if(e.key==='Enter'&&!(tg==='BUTTON'&&v.contains(a))){ const b=v.querySelector('.nk-colA .go:not([disabled])'); if(b){ e.preventDefault(); b.click(); } } });
  document.addEventListener('keyup',e=>{ const k=(e.key||'').toLowerCase(); if(keys[k]) keys[k]=false; });
  addEventListener('resize',()=>{ if(G&&cv) size(); });
  document.addEventListener('visibilitychange',()=>{ if(document.hidden&&fighting()) pause(true); });

  /* ── 창 ── */
  { const d=document.createElement('div'); d.className='overlay nk'; d.id='nkv'; d.hidden=true; d.setAttribute('role','dialog'); d.setAttribute('aria-label','떨어지는 나락');
    d.innerHTML=UI.h`<div id="nk-body"></div><div id="nk-fight" hidden><canvas id="nk-cv"></canvas>
      <div class="nk-fh"><button type="button" class="tb-ic" data-nkb="pause" aria-label="일시정지">${ic('pause')}</button><span class="nk-hp"><i id="nk-hpf"></i><u id="nk-shf"></u><b id="nk-hpt"></b></span><small id="nk-wv"></small><i class="nk-xpb"><u id="nk-xpf"></u></i></div>
      <div class="nk-bossb" id="nk-boss" hidden><b></b><span><i></i></span></div>
      <div class="nk-fb"><span class="nk-dg" id="nk-dg" role="img" aria-label="남은 대시"></span><button type="button" class="nk-b sm" id="nk-b-pot" data-nkb="potion"><b>물약</b><kbd>Q</kbd><em></em></button><button type="button" class="nk-b" id="nk-b-skill" data-nkb="skill"><b>스킬</b><kbd>E</kbd><span class="cd"></span></button><button type="button" class="nk-b big" id="nk-b-dash" data-nkb="dash"><b>대시</b><kbd>Space</kbd><span class="cd"></span></button></div>
      <div class="nk-pz" id="nk-pz" hidden><div><b>일시정지</b><p class="nk-keys">이동 WASD · 방향키 / 대시 Space / 스킬 E / 물약 Q / 일시정지 P · Esc</p><button type="button" class="go" data-nk="pz-go">계속하기</button><button type="button" class="ghost" data-nk="pz-quit">포기하기</button></div></div></div>`;
    document.body.appendChild(d); }

  UI.narak={ home, open:()=>{ if(M.run){ R=M.run; openV('run'); } }, close:closeV, isOpen:()=>!V().hidden,
    back:()=>{ if(fighting()){ pause(); return; } if(view!=='run'&&R&&view==='stats'){ view='run'; render(); return; } closeV(); },
    info:()=>({best:M.best,floor:M.run?Math.max(1,M.run.floor):0,stone:M.stone}), reload:()=>{ M=load(); home(); } };
  UI.on('page',p=>{ if(p==='abyss') home(); });
  for(const ev of ['ready','room']) UI.on(ev,()=>{ try{ home(); }catch(e){ later(e); } });
  try{ home(); }catch(e){ later(e); }
})();
