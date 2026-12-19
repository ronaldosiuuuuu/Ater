/* 잔열 · 걷기 장면의 화면(sc.k 'field') · 서장 · 1장 · 종장 컷신의 자리 꾸미기 · 크레디트.
   셈은 game/janyeol-field.js(JY.MODE.field) · 대본은 game/janyeol-d0.js. 도트는 UI.jySpr(배경 UI.jySpr.bg는 여기서 kit.bg로 모두 단다).
   장면 하나 = 셈 G 하나: 걸음마다 JY.mstep → G.ev(사건)를 차례 줄(Q)에 쌓고 대본 · 선택지 · 기억 카드로 푼다. 셈이 끝나고 줄이 비면 kit.done.
   그림: 월드 좌표(바닥 FL)에 울란 · 이벨 · 소품을 놓고, 걸음 사이는 al로 메운다. 상호작용 자리 위에 작은 표시(▼)와 위쪽 안내(kit.hint).
   카메라는 늘 배경 폭 − 화면 폭 안(kit.cam)이고, 배경이 화면보다 좁으면 끝을 거울로 이어 그린다.
   이펙트 그림(fx_*)은 pixelfx(MIT, Patch · Hugo Duprez)를 옮긴 것을 UI.jySpr에서 빌려 쓴다. 난수는 kit.rand(화면 쪽)만 쓴다. */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||!UI.jy||typeof UI.jy.scene!=='function'||typeof JY==='undefined'||!JY.MODE||!JY.MODE.field) return;
  const kit=UI.jy.kit, F=JY.MODE.field, TB=F.T, FL=152, h=UI.h, SP=UI.jySpr||{};
  const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a==null?b:a+(b-a)*t;
  const T=k=>(JY.txt?JY.txt(k):(JY.TXT&&JY.TXT[k]))||[];
  const CH=k=>(JY.CHO&&JY.CHO[k])||[];
  const R=()=>kit.rand();

  /* ── 배경: 그림 표의 배경을 모두 단다. 화면이 배경보다 넓으면 오른쪽 끝을 거울로 잇는다 ── */
  const mirror=(X,c,B,k)=>{ const ex=c.sx(B.w); if(!(ex<c.VW+2)) return; X.save(); X.beginPath(); X.rect(ex,-200,c.VW-ex+8,c.VH+400); X.clip(); X.translate(ex*2,0); X.scale(-1,1); try{ B[k](X,c); }catch(e){} X.restore(); };
  if(SP.bg) for(const id of Object.keys(SP.bg)){ const B=SP.bg[id]; if(!B||typeof B.draw!=='function') continue;
    kit.bg(id,{w:B.w,light:B.light,draw:(X,c)=>{ B.draw(X,c); mirror(X,c,B,'draw'); },fore:(X,c)=>{ B.fore(X,c); mirror(X,c,B,'fore'); }}); }
  const bgDraw=(id,X,c,a)=>{ const B=kit.bg(id); if(!B||a<=0) return; X.globalAlpha=Math.min(1,a); try{ B.draw(X,c); }catch(e){} X.globalAlpha=1; };
  /* 갱도 그림은 처음 굽는 데 오래 걸린다: 2장 · 3장 앞 컷신 동안 화면 밖에서 한 번 굽는다 */
  let warmed=0;
  const warm=c=>{ if(warmed||!SP.bg||!SP.bg.tunnel) return; warmed=1; try{ const cv=document.createElement('canvas'); cv.width=8; cv.height=8; const g=cv.getContext('2d'); SP.bg.tunnel.draw(g,Object.assign({},c,{sx:(x,p)=>x})); if(SP.bg.tunnel_cart) SP.bg.tunnel_cart.draw(g,Object.assign({},c,{sx:(x,p)=>x})); }catch(e){} };

  /* ── 작은 그림 도구 ── */
  const glowA=(X,c,col,x,y,r,a)=>{ X.globalCompositeOperation='lighter'; c.blot(X,col,x,y,r,a); X.globalCompositeOperation='source-over'; };
  /* 상호작용 표시: 자리 위에서 위아래로 까딱이는 작은 마름모 */
  const mark=(X,c,x,y,on)=>{ const b=c.rm?0:Math.round(Math.sin(c.now*5)*1.5),xx=Math.round(x),yy=Math.round(y)+b; X.fillStyle='#000'; X.fillRect(xx-3,yy-1,7,5); X.fillRect(xx-2,yy+4,5,1); X.fillRect(xx-1,yy+5,3,1);
    X.fillStyle=on?'#ffd27a':'#cdbfa8'; X.fillRect(xx-2,yy,5,3); X.fillRect(xx-1,yy+3,3,1); X.fillRect(xx,yy+4,1,1); X.fillStyle='#fff6dc'; X.fillRect(xx-1,yy,2,1); };
  /* 회색 겹침 그림(태운 기억): 한 번 만들어 둔다 */
  const GREY={};
  const greyOf=n=>{ if(GREY[n]!==undefined) return GREY[n]; const s=kit.spr(n); if(!s){ GREY[n]=null; return null; } const cv=document.createElement('canvas'); cv.width=s.fr[0].n.width; cv.height=s.fr[0].n.height; const g=cv.getContext('2d');
    g.drawImage(s.fr[0].n,0,0); g.globalCompositeOperation='color'; g.fillStyle='#8a8580'; g.fillRect(0,0,cv.width,cv.height); g.globalCompositeOperation='destination-in'; g.drawImage(s.fr[0].n,0,0); return GREY[n]={cv,ax:s.ax,ay:s.ay,w:s.w,h:s.h}; };
  /* 어둠 한 겹(굴 밖의 어두운 장면): 빛 구멍 목록 [화면x, 월드y, 반지름, 세기] */
  let dk=null;
  const dark=(X,c,a,holes,col)=>{ const W=c.VW,H=c.VH,K2=X.__k||1; if(!dk||dk.width!==W*K2||dk.height!==H*K2){ dk=document.createElement('canvas'); dk.width=W*K2; dk.height=H*K2; } const g=dk.getContext('2d'), m=X.getTransform();
    g.setTransform(K2,0,0,K2,0,0); g.globalCompositeOperation='source-over'; g.clearRect(0,0,W,H); g.fillStyle='rgba('+(col||'4,2,9')+','+a.toFixed(2)+')'; g.fillRect(0,0,W,H); g.globalCompositeOperation='destination-out';
    for(const q of holes){ const px=m.a*q[0]+m.e,py=m.d*q[1]+m.f; c.blot(g,'0,0,0',px,py,q[2]*m.a,q[3]); } X.save(); X.setTransform(1,0,0,1,0,0); X.drawImage(dk,0,0,W,H); X.restore(); };

  /* ── 컷신 · 장면 공용: 박자(kit.beat) 시각 · 카메라 자리(kit.at) ── */
  const B0={}; let BK='';
  const BEATS=['title','star_lit','smith_shovel','palm','flint','hand_scab','rift_memory','pouch','pass','laugh','freeze','sunset','torch_drop','ash_heap','coins12','lay','flare','weep','spark_fly','g_talk','g_hush','g_bow'];
  for(const b of BEATS) kit.beat(b,()=>{ B0[b]=kit.now; if(b==='flare'){ kit.flash(.6); kit.shake(1,.3,0,1); kit.vib(.3,.5,300); } if(b==='spark_fly'||b==='flare') kit.sfx('jyIgnite',.6); });
  const bt=b=>B0[b]!=null?kit.now-B0[b]:-1;
  const keyNow=()=>{ const sc=kit.sc; return sc?(sc.k==='cut'?'cut:'+sc.key:sc.k==='field'?'f:'+sc.id:sc.k):''; };
  const freshBeats=()=>{ const k=keyNow(); if(k!==BK){ BK=k; for(const b in B0) delete B0[b]; } };
  /* 카메라 자리: 지금 장면(또는 컷신)이 정한 것만 돌려준다 */
  let AT={};
  for(const a of ['coal','forge','sword','pouch','wall','road','star','lap','guest','ibel','ulan']) kit.at(a,()=>{ const f=AT[a]; return typeof f==='function'?f():Array.isArray(f)?f:null; });

  /* ════ 장면 하나 ════ */
  let G=null, BOT=null, Q=[], busy=0, fin=0, PV={}, scn='', hintK='', padK='', prints=[], fx={}, enterT=0;
  const say1=(key,i)=>{ const L=T(key); const l=L[i|0]||L[0]; if(!l||!l.t) return; if(l.s==='이벨') kit.bubble(l.t); else kit.line(l.s||'',l.t); };
  const hint=(k,html)=>{ if(k===hintK) return; hintK=k; kit.hint(html||''); };
  const pad=(k,list)=>{ if(k===padK) return; padK=k; kit.pad(list); };
  const DIR=[{k:'l'},{k:'r'}];
  /* 차례 줄 풀기: 대본은 하나씩, 끝나면 다음. 흘림 줄은 바로 */
  const pump=()=>{ if(busy||!G) return;
    while(Q.length){ const e=Q.shift();
      if(e.k==='play'){ busy=1; kit.play(e.key,{lb:true,then:()=>{ busy=0; kit.cam.look('',1); pump(); }}); return; }
      if(e.k==='reply'){ const c=CH(e.cho)[e.i]; const L=c&&Array.isArray(c.reply)?c.reply:[]; if(L.length){ busy=1; kit.play(L,{lb:true,then:()=>{ busy=0; kit.cam.look('',1); pump(); }}); return; } continue; }
      if(e.k==='line'){ say1(e.key,e.i); continue; }
      if(e.k==='mem'){ kit.mem(e.id,e.vivid); continue; }
      if(e.k==='tro'){ kit.trophy(e.id); continue; } }
    if(G.cho){ const key=G.cho, L=CH(key), idx=(G.choL||[]).filter(j=>L[j]&&L[j].t); if(!idx.length) return; busy=1;
      kit.choice(idx.map(j=>({t:L[j].t})),{title:key==='c1_who'?'누구 얘기를 할까':'무슨 말을 할까',bust:'ulan',then:i=>{ busy=0; const j=idx[i]; JY.msay(G,j); take(); pump(); }}); return; }
    const d=JY.mdone(G); if(d&&!fin){ fin=1; const S=SCN[scn]; if(d==='down'&&S.down) S.down(); else { const r=F.result(G); if(S.res) S.res(r); kit.done(r); } } };
  /* 사건을 줄로: 화면 연출 사건은 장면마다의 ev가 먼저 본다 */
  const take=()=>{ const S=SCN[scn]; for(const e of G.ev||[]){ if(S&&S.ev){ try{ S.ev(e); }catch(x){ setTimeout(()=>{ throw x; },0); } }
      if(e.k==='play'||e.k==='reply'||e.k==='mem'||e.k==='tro'||e.k==='line') Q.push(e);
      else if(e.k==='sfx') kit.sfx(e.n,e.a); } G.ev=[]; };

  /* 발자국(눈 위 · 녹은 자국): 월드 x · 사람 · 시각 */
  const footstep=(x,kind)=>{ const L=prints[prints.length-1]; if(L&&Math.abs(L.x-x)<9) return; prints.push({x,k:kind,t:kit.now,s:prints.length%2}); if(prints.length>160) prints.shift(); };
  const drawPrints=(X,c,col,life)=>{ for(const p of prints){ const age=c.now-p.t; if(age>life) continue; const x=Math.round(c.sx(p.x)); if(x<-4||x>c.VW+4) continue; X.globalAlpha=Math.max(0,1-age/life)*.7; X.fillStyle=p.k==='melt'?'#3a2a26':col; X.fillRect(x,FL+2+p.s,2,1); if(p.k==='melt'){ X.fillStyle='#6a4a3a'; X.fillRect(x,FL+1+p.s,2,1); } } X.globalAlpha=1; };

  /* ════ 서장 · 대장간 ════ */
  const C0=TB.C0;
  const s_c0={
    enter(o){ AT={coal:[C0.coal,134,1],forge:[200,110,1],sword:[C0.blade+16,122,1],pouch:()=>[G?G.ib.x:C0.ib1,132,1],wall:[264,86,1]}; },
    step(I){ const g=G; if(g.ph==='palm'){ hint('palm',h`${kit.gk('atk')} 누르고 있기 · 숯 위에 손바닥을 댄다`); pad('palm',[{k:'atk',t:'누르기',cls:'atk'}]); }
      else { const p=F.pts(g).filter(q=>q.id!=='ibel'&&q.id!=='door')[0];
        if(g.ph==='coal') hint('coal',h`${kit.gk('act')} 화로를 살핀다`);
        else if(g.ph==='sword') hint('sw'+Object.keys(g.seen).length,h`${kit.gk('act')} 대검을 살핀다 · ${String(Object.keys(g.seen).length)}/3`);
        else if(g.ph==='touch'||g.ph==='walkTo') hint('touch',h`${kit.gk('act')} 손을 뻗는다`); else hint('',''); void p;
        pad('walk',[...DIR,{k:'act',t:'살피기'}]); }
      const n=F.pts(g).find(q=>Math.abs(q.x-g.u.x)<=C0.R); fx.near=n?n.id:''; kit.ibel(g.ib.x);
      kit.cam.to(g.u.x+(g.ph==='sword'||g.ph==='touch'?50:g.u.face*24)); },
    ev(e){ if(e.k==='palm'){ fx.palm=kit.now; kit.sfx('jyTouch',.4); if(kit.tip) kit.tip(kit.glyph('atk')+' 꾹 누르고 있으면 손바닥에 불이 붙는다',5,'palm'); }
      else if(e.k==='press'){ kit.sfx('jyCoal',.3); kit.vib(0,.15,60); }
      else if(e.k==='fizzle'){ fx.fiz=kit.now; kit.sfx('jyFizzle'); }
      else if(e.k==='span'){ fx.span=kit.now; kit.flash(.25); }
      else if(e.k==='touch'){ fx.touch=kit.now; kit.vib(.2,.4,200); }
      else if(e.k==='turn'){ fx.turn=kit.now; }
      else if(e.k==='line'&&e.key==='c0_poke') fx.poke=kit.now; },
    draw(X,c){ const g=G, u=g.u, ux=lerp(PV.ux,u.x,c.al), sx=x=>c.sx(x), TY=126;
      /* 숯: 손바닥이 데운 만큼 붉어진다 */
      const hx=sx(C0.coal); if(g.g>0) glowA(X,c,'255,110,40',hx,140,10+g.g*1.4,.25+g.g/28);
      if(fx.fiz&&c.now-fx.fiz<2.4){ const k=(c.now-fx.fiz)/2.4; for(let i=0;i<5;i++){ X.fillStyle='rgba(150,140,140,'+((1-k)*.6).toFixed(2)+')'; X.fillRect(Math.round(hx-6+i*3+Math.sin(c.now*2+i)*2),Math.round(136-k*30-i*2),1,2); } }
      /* 작업대 위 대검 */
      const touched=fx.touch?c.now-fx.touch:-1, heat=touched>=0&&touched<1.6?Math.max(0,4-Math.floor(touched*2.5)):0;
      if(kit.has('prop_gs')) c.put('prop_gs',sx(C0.blade+18),TY,-1,heat);
      if(g.ph==='sword'&&!c.rm) for(const id of ['blade','grip','pommel']) if(!g.seen[id]){ const k=(Math.sin(c.now*3+id.length)+1)/2; X.fillStyle='rgba(255,236,200,'+(k*.9).toFixed(2)+')'; X.fillRect(Math.round(sx(C0[id])),TY-6,1,1); }
      if(heat>0) glowA(X,c,'255,120,30',sx(C0.touch+6),TY-4,8+heat*2,.35);
      if(!g.seen.blade&&g.ph!=='mine'&&g.ph!=='end') c.put('prop_hammer',sx(282),TY,1);
      if(bt('pouch')>=0||g.ph==='end') c.put('prop_pouch',sx(g.ib.x+8),FL-14,1);
      /* 이벨 */
      const ib=g.ib, ix=sx(ib.x), far=Math.abs(ux-ib.x)>80;
      let ibn='ibel_idle0',ibf=ux<ib.x?-1:1;
      if(g.ph==='coal'&&far){ ibn='ibel_hammer'; ibf=1; } else if(g.ph==='palm') ibn='ibel_stare';
      else if(bt('flint')>=0&&bt('flint')<1.6) ibn='ibel_flint'; else if(bt('pouch')>=0) ibn='ibel_pouch';
      else if(g.ph==='sword'||g.ph==='touch'||g.ph==='walkTo') ibn=fx.poke&&c.now-fx.poke<2?'ibel_talk':'ibel_hpoint';
      else if(fx.poke&&c.now-fx.poke<2) ibn='ibel_talk';
      if(!kit.has(ibn)) ibn='ibel_idle0'; c.put(ibn,ix,FL,ibf);
      if(ibn==='ibel_flint'){ const p=c.pt('ibel_flint','flame',null,ix,FL,ibf)||[ix+6*ibf,FL-20]; if(Math.floor(c.now*8)%3===0) c.put('fx_flint',p[0],p[1],ibf); }
      /* 울란 */
      const x=sx(ux); let un=u.mv?'ulan_s_walk':'ulan_s_idle',uf=null;
      if(g.ph==='palm'){ un='ulan_palm'; uf=g.p&&g.p.fail?0:Math.min(2,Math.floor(g.g/7)); }
      else if(touched>=0&&touched<2.2) un='ulan_touch';
      else if(bt('hand_scab')>=0) un='ulan_s_grip';
      else if(bt('pouch')>=0) un='ulan_coin';
      if(!kit.has(un)) un='ulan_s_idle'; c.put(un,x,FL,u.face,uf);
      if(g.ph==='palm'){ const p=c.pt(un,'hand',uf,x,FL,u.face)||[x+10*u.face,FL-20]; if(g.g>4) glowA(X,c,'255,150,60',p[0],p[1],5+g.g*.6,.3+g.g/40);
        if(g.p&&g.p.on&&!c.rm){ const tr=g.g/18; if(R()<tr*.4) c.part(p[0]+c.camX+(R()-.5)*3,p[1]+2,(R()-.5)*6,-6-R()*10,.5,'#ffb060',2); } }
      if(fx.span&&c.now-fx.span<.12){ const p=c.pt(un,'hand',uf,x,FL,u.face)||[x+10*u.face,FL-20]; c.put('fx_hand_burn',p[0],p[1]+6,u.face); }
      if(fx.near){ const p=F.pts(g).find(q=>q.id===fx.near); if(p&&p.id!=='ibel'&&p.id!=='door'&&!busy) mark(X,c,sx(p.x),p.id==='coal'?118:TY-22,1); } } };

  /* ════ 1장 · 설원 길 ════ */
  const C1=TB.C1, OVK={pass:'ov_pass',dan:'ov_dan',yor:'ov_yor',mira:'ov_mira',dorn:'ov_dorn',fei:'ov_fei'};
  /* 1장 회상 놀이의 글 · 버튼(셈은 game/janyeol-field.js C1.PLAYM) */
  const MEMP={
    yor:{t:'요르 · 술값 내기',hint:()=>h`나무 화살이 온다 · 날아올 때 ${kit.gk('roll')} 구르기`,pad:[{k:'roll',t:'구르기'}],cue:'jyShot'},
    mira:{t:'미라 · 창 연습',hint:()=>h`창끝이 번쩍이면 ${kit.gk('grd')} 흘리기 · 틀리면 손등을 맞는다`,pad:[{k:'grd',t:'흘리기'}],cue:'jyLunge'},
    dorn:{t:'도른 · 옆자리 제비뽑기',hint:()=>h`코 고는 소리 끝에 ${kit.gk('act')} 제비를 뽑는다`,pad:[{k:'act',t:'뽑기'}],cue:'jySnore'},
    fei:{t:'페이 · 막내 업어 주기',hint:()=>h`${kit.gk('atk')} 누르고 있기 · 업고 걷는다`,pad:[{k:'atk',t:'업기',cls:'atk'}],cue:''},
    dan:{t:'단장 · 대검 메고 걷는 뒤',hint:()=>h`${kit.gk('move')} 오른쪽으로 · 단장의 뒤를 따라 걷는다`,pad:[{k:'r'}],cue:''}};
  let mpEl=null;
  const mpShow=(who,on)=>{ const v=document.getElementById('jy-view'); if(!v) return; if(!mpEl||!mpEl.isConnected){ mpEl=document.createElement('div'); mpEl.className='c1mp'; v.appendChild(mpEl); }
    if(on){ mpEl.innerHTML=UI.h`<p class="c1mp-t"><small>회상</small><b>${MEMP[who].t}</b></p><p class="c1mp-r" aria-live="polite"></p>`; mpEl.classList.add('on'); } else mpEl.classList.remove('on'); };
  const mpRes=t=>{ const r=mpEl&&mpEl.querySelector('.c1mp-r'); if(r) r.textContent=t; };
  const s_c1={
    enter(){ AT={road:()=>[G?G.ib.x+30:200,110,1]}; kit.layers({yor:0,mira:0,dorn:0,fei:0},.1); },
    step(I){ const g=G, live=g.embers.some(e=>e.st==='fall'||e.st==='land'||e.st==='rise');
      /* 회상 놀이(PLAY 3단계): 그 사람의 몸짓 하나를 예습한다 · 실패 없음 */
      if(g.mp){ const M=MEMP[g.mp.who]; hint('mp'+g.mp.who,M.hint()); pad('mp'+g.mp.who,M.pad); kit.ibel(g.ib.x); kit.cam.to((g.u.x+g.ib.x)/2+40); return; }
      if(live) hint('em',h`${kit.gk('act')} 불티를 붙잡는다 · 바닥에 떨어져도 줍는다`);
      else if(g.t<8) hint('walk',h`${kit.gk('move')} 이벨의 세 걸음 뒤에서 걷는다`); else hint('','');
      pad('walk',[...DIR,{k:'act',t:'붙잡기'}]);
      kit.ibel(g.ib.x); kit.cam.to((g.u.x+g.ib.x)/2+40);
      if(g.u.mv) footstep(g.u.x,'u'); if(g.ib.mv) footstep(g.ib.x+3,'i'); },
    ev(e){ if(e.k==='story'){ const lv={pass:0,dan:0,yor:'yor',mira:'mira',dorn:'dorn',fei:'fei'}[e.s]; if(lv) kit.layer(lv,1,2.5); }
      else if(e.k==='memStart'){ mpShow(e.who,1); if(e.who!=='dan') kit.layer(e.who,1,1); kit.sfx('jyMem',1); fx.mp=kit.now; fx.mpWho=e.who; }
      else if(e.k==='memCue'){ fx.cue=kit.now; const q=MEMP[e.who].cue; if(q) kit.sfx(q); mpRes(''); }
      else if(e.k==='memHit'){ if(e.ok){ kit.sfx('jyParry'); kit.vib(.2,.2,50); fx.hit=kit.now; mpRes(['좋아!','그렇지!','잘한다!'][e.i%3]); } else { kit.sfx('jyGrunt',1); fx.miss=kit.now; mpRes(e.who==='mira'?'탁! 손등을 맞았다':e.early?'너무 일렀다':'늦었다'); } }
      else if(e.k==='memTick'){ kit.sfx('jyEmber',.2); }
      else if(e.k==='memEnd'){ mpRes(e.ok?'기억이 또렷해진다':''); setTimeout(()=>mpShow('',0),900); if(e.who!=='dan') kit.layer(e.who,0,2); }
      else if(e.k==='emberUp'){ kit.sfx('jyEmber',.3); }
      else if(e.k==='catch'){ fx.catchT=kit.now; fx.cx=e.x; fx.cy=e.y; for(let i=0;i<12;i++) kit.part(e.x+(R()-.5)*4,e.y,(R()-.5)*40,-10-R()*30,.6,R()<.5?'#ffd27a':'#ff8a3a',2); kit.vib(.1,.3,90); }
      else if(e.k==='emberLost'){ for(let i=0;i<6;i++) kit.part(e.x+(R()-.5)*6,FL-1,(R()-.5)*6,-6-R()*8,1.2,'#c7d2e0',2); kit.sfx('jyFizzle',.3); }
      else if(e.k==='gustPre') fx.pre=kit.now;
      else if(e.k==='gust') fx.gust=kit.now;
      else if(e.k==='gustTip'&&kit.tip) kit.tip('바람이 불 때는 멈춰 서면 덜 밀린다',4,'gust'); },
    draw(X,c){ const g=G, u=g.u, ux=lerp(PV.ux,u.x,c.al), ix=lerp(PV.ix,g.ib.x,c.al), sx=x=>c.sx(x);
      /* 하늘: 새벽 → 낮 → 해 질 녘 */
      const mid=(ux+ix)/2; bgDraw('snow_dawn',X,c,clamp(1-(mid-200)/600,0,1)); bgDraw('snow_dusk',X,c,clamp((mid-1500)/800,0,1));
      drawPrints(X,c,'#9aa6b8',14);
      /* 세 걸음 뒤: 이벨 뒤 눈에 남은 자국 셋(그 안에 들면 밝다) */
      const d=g.ib.x-u.x, inz=d>=C1.zone[0]&&d<=C1.zone[1]&&g.t<40;
      if(g.t<40){ for(let i=0;i<3;i++){ const x=Math.round(sx(g.ib.x-C1.zone[0]-i*9)); X.fillStyle=inz?'rgba(255,210,140,.75)':'rgba(120,130,150,.5)'; X.fillRect(x,FL+3,2,1); } }
      /* 불티 */
      for(const e of g.embers){ if(e.st==='wait'||e.st==='gone'||e.st==='got') continue; const x=sx(e.x),y=e.y,a=e.dim?.55:1;
        glowA(X,c,'255,140,50',x,y,e.st==='land'?7:10,(e.st==='land'?.35:.5)*a*(.8+.2*Math.sin(c.now*6+e.ph)));
        c.put('ember',x,y,1,null,a); if(e.st==='land'&&!c.rm&&R()<.05) c.part(e.x,FL-2,(R()-.5)*3,-6,.8,'#e8eef2',2);
        if(g.reach===e.id&&!busy) mark(X,c,x,y-12,1); }
      /* 이벨(대검을 멨다) */
      let ibn=g.ib.st==='turn'?'ibel_gs_turn':g.ib.mv?'ibel_gs_walk':'ibel_gs_idle', ibf=g.ib.st==='turn'?-1:1;
      if(bt('laugh')>=0&&bt('laugh')<2.5) ibn='ibel_laugh'; else if(bt('pass')>=0&&bt('pass')<2.2){ ibn='ibel_gs_turn'; ibf=-1; }
      if(!kit.has(ibn)) ibn='ibel_walk_sword'; c.put(ibn,sx(ix),FL,ibf);
      /* 울란 */
      let un=u.mv?'ulan_s_walk':'ulan_s_idle',uf=null; if(fx.catchT&&c.now-fx.catchT<.45){ un='ulan_reach'; uf=Math.min(2,Math.floor((c.now-fx.catchT)*7)); }
      if(!kit.has(un)) un='ulan_s_idle'; c.put(un,sx(ux),FL,u.face,uf);
      /* 바람: 눈이 옆으로 몰아친다 · 오기 1초 전 먼 능선 쪽 눈보라가 하얗게 인다 */
      const gp=g.gust?1:fx.pre&&c.now-fx.pre<1?.4:0; if(gp&&SP.part) SP.part.snow(X,c,c.rm?20:Math.round(70*gp),70);
      if(fx.pre&&c.now-fx.pre<1&&!c.rm){ /* 오른쪽 끝에서 눈보라가 밀려온다: 가장자리일수록 진하고 안쪽은 흩어진 점 */ const k=(c.now-fx.pre); X.save(); X.setTransform(1,0,0,1,0,0);
        for(let i=0;i<48;i++){ const d=Math.min(1,(i%12)/11), w=12+Math.round((1-d)*40), y=40+((i*37+Math.floor(c.now*60)*3)%(FL-40)), x=c.VW-Math.round(w*(.3+.7*((i*53%17)/16))); X.fillStyle='rgba(240,246,255,'+(k*.55*(1-d*.6)).toFixed(2)+')'; X.fillRect(x,y,Math.max(2,Math.round(w*.4)),1); } X.restore(); 
      /* 회상 놀이: 따뜻한 빛 · 신호(울란 앞 오른쪽에서 오는 표시) */
      if(g.mp){ X.fillStyle='rgba(255,170,90,.12)'; X.fillRect(0,0,c.VW,c.VH); const P=TB.C1&&TB.C1.PLAYM?TB.C1.PLAYM[g.mp.id]:null, m=g.mp;
        if(P&&m.ph==='tell'&&P.tell){ const k=1-Math.max(0,m.pt)/P.tell, hot=m.pt<=P.win, x=Math.round(sx(u.x)+8+(1-k)*70), y=FL-22;
          X.fillStyle=hot?'#fff2c0':'#ffb060'; if(m.who==='yor'){ X.fillRect(x,y,10,1); X.fillRect(x,y-1,2,3); } else if(m.who==='mira'){ X.fillRect(x,y-2,14,1); if(hot&&!c.rm){ X.fillRect(x-1,y-4,3,5); } } else { X.font='8px Galmuri11,monospace'; X.fillText('z',x,y-14-Math.round(k*6)); X.fillText('Z',x+5,y-20-Math.round(k*8)); }
          if(hot){ X.fillStyle='rgba(255,240,200,.35)'; X.fillRect(Math.round(sx(u.x))-10,y-18,22,22); } } }
    } } };

  /* ════ 3장 · 갱도 ════ */
  const C3=TB.C3;
  const s_c3t={
    enter(){ AT={}; kit.layers({pray:.4,hum:.2},.2); },
    step(I){ const g=G, fxx=C3.forks[g.fi], at=fxx!=null&&g.u.x>=fxx-1&&!g.br&&!g.lis&&g.passed!==g.fi;
      if(at){ const sd=C3.dir[g.fi]; hint('fork'+g.fi,h`${kit.gk('talk')} 귀 기울이기 · ${kit.gk(sd<0?'up':'down')} 옆 굴 · ${kit.gk('move')} 곧은 길`); pad('fork',[...DIR,sd<0?{k:'u'}:{k:'d'},{k:'talk',t:'귀 기울이기',cls:'talk'}]); }
      else { hint(g.t<6?'walk':'',g.t<6?h`${kit.gk('move')} 기도 소리를 따라 내려간다`:''); pad('walk',[...DIR]); }
      kit.ibel(g.ib.x); kit.cam.to(g.u.x+40);
      if(!g.lis&&Math.floor(g.t*2)!==Math.floor((g.t-1/60)*2)) kit.layer('pray',.35+.65*clamp(g.u.x/C3.END,0,1),.5); },
    ev(e){ if(e.k==='listenStart'){ fx.lis=kit.now; kit.duck(.6,2.4); kit.sfx('jyHush',.3); }
      else if(e.k==='listen'){ fx.lph=e.ph; fx.lt=kit.now; fx.loud=e.loud; kit.pan(e.ph==='str'?.8:e.dir<0?-.2:.2); kit.layer('pray',e.loud?1:.25,.15); kit.tone(e.loud?1:.4); }
      else if(e.k==='listenEnd'){ fx.lph=''; kit.pan(0); kit.tone(1); }
      else if(e.k==='listenTip'&&kit.tip) kit.tip('어느 쪽 소리가 더 큰지 들어 본다',5,'listen');
      else if(e.k==='branch'||e.k==='straight'){ fx.fade=kit.now; kit.sfx('jyStepStone'); }
      else if(e.k==='fadeIn'){ fx.fadeIn=kit.now; fx.inSide=e.dead?1:0; }
      else if(e.k==='pillar'){ fx.pil=kit.now; fx.pilX=e.x; kit.shake(1,.3,0,1); kit.sfx('jyBreak',.4); }
      else if(e.k==='arrive'){ fx.arr=kit.now; kit.layer('pray',1,1); } },
    draw(X,c){ const g=G, u=g.u, ux=lerp(PV.ux,u.x,c.al), ix=lerp(PV.ix,g.ib.x,c.al), sx=x=>c.sx(x), side=g.br&&(g.br.ph==='dead'||(g.br.ph==='back'&&!g.br.str));
      const fxx=C3.forks[g.fi];
      if(side){ /* 좁은 옆 굴: 어둠 속 짧은 굴과 끝의 돌무더기 */ X.fillStyle='#07050a'; X.fillRect(-4,-140,c.VW+8,c.VH+300); X.fillStyle='#1a1412'; X.fillRect(-4,FL,c.VW+8,40);
        for(let x=-Math.round(c.camX)%14;x<c.VW;x+=14){ X.fillStyle='#120e0c'; X.fillRect(x,FL+3,6,1); X.fillStyle='#16110f'; X.fillRect(x+3,FL-70-((x*7)&7),9,3); }
        c.put('prop_rock',sx(fxx+C3.dead+16),FL+2,1); }
      else if(fxx!=null&&g.ok[g.fi]===1&&(g.passed===g.fi||(g.br&&g.br.str))){ /* 곧은 길이 틀렸을 때만: 횃불이 닿아야 보인다(미리 정답을 알려 주지 않는다) */ c.put('prop_rock',sx(fxx+C3.dead+16),FL+2,1); c.put('prop_rock',sx(fxx+C3.dead+34),FL+2,-1); }
      /* 이벨 · 횃불(불꽃이 기도 소리 쪽으로 기운다) */
      const walking=Math.abs((PV.ix||ix)-g.ib.x)>.01; const ibn=walking?'ibel_walk':'ibel_torch'; c.put(ibn,sx(ix),FL,1);
      let fl=c.pt(ibn,'flame',null,sx(ix),FL,1)||[sx(ix)+6,FL-30];
      if(fxx!=null&&!c.S.ember&&!side){ const ok=g.ok[g.fi], dx=ok?0:2, dy=ok?C3.dir[g.fi]*2:0; X.fillStyle='rgba(255,200,110,.9)'; X.fillRect(Math.round(fl[0]+dx),Math.round(fl[1]-3+dy),1,2); }
      /* 울란: 귀를 기울일 때는 고개를 돌린다 */
      const un=g.lis?'ulan_look_back':u.mv?'ulan_s_walk':'ulan_s_idle'; c.put(kit.has(un)?un:'ulan_s_idle',sx(ux),FL,g.lis?1:u.face);
      /* 무너진 기둥의 기억(0.8초) */
      if(fx.pil&&c.now-fx.pil<.9){ const k=(c.now-fx.pil)/.9; X.save(); X.globalAlpha=(1-k)*.8; X.translate(Math.round(sx(fx.pilX)),FL); X.rotate(-k*1.1); c.put('prop_pillar',0,0,1); X.restore(); X.globalAlpha=1; }
      /* 어둠: 횃불 반경 70 · 울란 둘레만 희미하게 */
      /* 갈림길 가까이: 옆굴 입구와 곧은 길 둘 다 희미하게 보인다 */
      const MT=(UI.jySpr.bgMeta||{}).tunnel||{}, mo=MT.mouth||[-22,22], near=fxx!=null&&!side&&!g.br&&u.x>=fxx-110&&g.passed!==g.fi, sdn=fxx!=null?C3.dir[g.fi]:-1;
      const holes=[[fl[0],fl[1],104*(c.rm?1:.95+.05*Math.sin(c.now*9)),.95],[sx(ux),FL-20,44,.55]];   /* WORLD 2단계: 횃불 밖도 조금 보이게 */
      if(near){ holes.push([sx(fxx),FL-(sdn<0?34:16),(mo[1]-mo[0])*1.1,.5],[sx(fxx)+78,FL-20,40,.42]); }
      dark(X,c,.72,holes);
      glowA(X,c,'255,140,50',fl[0],fl[1],22,.18);
      if(near&&!busy){ const at=u.x>=fxx-1, a=at?.95:.5, b=c.rm?0:Math.round(Math.sin(c.now*4)*1.5), col='rgba(255,206,130,'+a.toFixed(2)+')', ink='rgba(0,0,0,'+(a*.8).toFixed(2)+')';
        /* 옆굴: 입구 위(또는 아래 비탈) 화살표 · 곧은 길: 레일 위 → 화살표 */
        const ax=Math.round(sx(fxx)), ay=sdn<0?FL-70+b:FL+8-b, bx=Math.round(sx(fxx)+78)+b, by=FL-12;
        const tri=(x,y,dx,dy)=>{ for(let i=0;i<4;i++){ X.fillStyle=ink; if(dx) X.fillRect(x+dx*i+1,y-3+i+1,1,7-2*i); else X.fillRect(x-3+i+1,y+dy*i+1,7-2*i,1); X.fillStyle=col; if(dx) X.fillRect(x+dx*i,y-3+i,1,7-2*i); else X.fillRect(x-3+i,y+dy*i,7-2*i,1); } };
        tri(ax,ay,0,sdn<0?-1:1); tri(bx,by,1,0); X.fillStyle=col; X.fillRect(bx-7,by,7,1); if(sdn<0) X.fillRect(ax,ay+1,1,7); else X.fillRect(ax,ay-7,1,7); }
      /* 귀 기울이기: 소리 무늬가 그 갈래 쪽에서 밀려온다(큰 쪽이 진하다) */
      if(fx.lph&&fxx!=null){ const k=(c.now-fx.lt), q=fx.lph==='side'?[sx(fxx),FL+(C3.dir[g.fi]<0?-46:-6)]:[sx(fxx)+60,FL-24], a=(fx.loud?.9:.3)*(1-k/.7);
        for(let r=0;r<3;r++){ const rr=4+((k*30+r*7)%20); X.fillStyle='rgba(255,226,170,'+Math.max(0,a).toFixed(2)+')'; for(let t=-3;t<=3;t++){ const an=t*.25+(fx.lph==='side'?(C3.dir[g.fi]<0?Math.PI*1.25:Math.PI*.75):Math.PI); X.fillRect(Math.round(q[0]+Math.cos(an)*rr*-1),Math.round(q[1]+Math.sin(an)*rr*-1),1,1); } } }
      if(fxx!=null&&u.x>=fxx-1&&!g.br&&!g.lis&&!busy&&g.passed!==g.fi) mark(X,c,sx(ux),FL-52,1);
      /* 갈래를 오갈 때 검게 */
      const fd=g.br&&g.br.ph==='in'?Math.min(1,(c.now-fx.fade)/.6):fx.fadeIn&&c.now-fx.fadeIn<.6?1-(c.now-fx.fadeIn)/.6:0; if(fd>0){ X.save(); X.setTransform(1,0,0,1,0,0); X.fillStyle='rgba(0,0,0,'+fd.toFixed(2)+')'; X.fillRect(0,0,c.VW,c.VH); X.restore(); }
      if(fx.arr){ const k=Math.min(1,(c.now-fx.arr)/1.2); X.save(); X.setTransform(1,0,0,1,0,0); X.fillStyle='rgba(0,0,0,'+k.toFixed(2)+')'; X.fillRect(0,0,c.VW,c.VH); X.restore(); } } };

  /* ════ 3장 · 도망 ════ */
  const C3E=TB.C3E;
  const s_c3e={
    enter(o){ AT={}; fx.bg='cave'; },
    step(I){ const g=G;
      if(g.ph==='break'){ hint('br',h`화살이 온다 · ${kit.gk('grd')} 흘리기`); pad('br',[{k:'grd',t:'흘리기'}]); }
      else if(g.ph==='wrist'){ hint('wr',h`${kit.gk('act')} 이벨의 손목`); pad('wr',[{k:'act',t:'손목'}]); }
      else if(g.ph==='run'){ hint('run',h`${kit.gk('move')} 왼쪽으로 뛴다 · 실이 내려오면 오른쪽으로 버틴다`); pad('run',[...DIR]); }
      else if(g.ph==='hide'){ hint('hide',h`실이 가까우면 ${kit.gk('grd')} 누르고 있기 · 이벨의 입을 막는다 · 숨이 차면 놓는다`); pad('hide',[{k:'grd',t:'입 막기'}]); }
      else { hint('',''); pad('none',[]); }
      kit.pips(g.pip,g.pip0);
      if(g.ph==='break'||g.ph==='wrist'){ kit.ibel(46); kit.cam.to(170); }
      else if(g.ph==='run'){ kit.ibel(g.u.x-6); kit.cam.to(g.u.x-60); }
      else { kit.ibel(C3E.hide.cart-22); kit.cam.to(160); } },
    hud(el){ const g=G; if(!g||g.ph!=='hide'){ if(el.textContent) el.textContent=''; return; } const p=Math.round(g.tr), a=Math.round(g.air==null?100:g.air), k='tr'+p+(g.hid?1:0)+'a'+a;
      if(el.dataset.k===k) return; el.dataset.k=k; el.innerHTML=UI.h`<div class="jy-meter" role="img" aria-label="${'이벨의 떨림 '+p}"><span>${'이벨의 떨림'}</span><i><b style="width:${String(p)}%"></b></i></div><div class="${'jy-meter air'+(a<30?' low':'')}" role="img" aria-label="${'울란의 숨 '+a}"><span>${g.hid?'입을 막는 중 · 숨':'울란의 숨'}</span><i><b style="width:${String(a)}%"></b></i></div>`; },
    ev(e){ if(e.k==='breakTell'){ kit.sfx('jyShot'); kit.shake(1,.2,-1,0); }
      else if(e.k==='cough'){ kit.sfx('jyGrunt',1); kit.shake(2,.2,0,0); kit.vib(.4,.3,120); kit.tip(UI.h`숨이 찼다 · 너무 오래 막으면 기침이 난다`,2.5,'c3cough'); }
      else if(e.k==='break'){ fx.brk=kit.now; kit.sfx('jyBreak'); kit.mcut(.15,1); kit.flash(.5); kit.shake(2,.25,1,0); kit.vib(.6,.4,240); }
      else if(e.k==='grab'){ fx.grab=kit.now; kit.sfx('jyReach'); busy=1; kit.play([{cut:'bg',k:'tunnel'}],{lb:false,then:()=>{ busy=0; kit.cam.set(G.u.x-60); pump(); }}); }
      else if(e.k==='dropWarn'){ for(let i=0;i<6;i++) kit.part(e.x+(R()-.5)*8,34,(R()-.5)*4,20+R()*20,.7,'#5a4a40',1); kit.sfx('jyDrip',.4); }
      else if(e.k==='drop'){ kit.sfx('jyThreadDrop',.6); }
      else if(e.k==='pip'){ fx.hit=kit.now; kit.flash(.35); kit.shake(2,.25,0,1); kit.vib(.5,.5,200); }
      else if(e.k==='cart'){ busy=1; kit.play([{cut:'bg',k:'tunnel_cart'}],{lb:false,then:()=>{ busy=0; kit.cam.set(160); pump(); }}); }
      else if(e.k==='hush'){ fx.hush=kit.now; kit.sfx('jyHush'); }
      else if(e.k==='stall'){ fx.stall=kit.now; }
      else if(e.k==='strike'){ fx.strike=kit.now; kit.sfx('jyRiftCut'); }
      else if(e.k==='riftOut'){ fx.out=kit.now; kit.sfx('jyRiftCut',.3); }
      else if(e.k==='torch_drop') fx.td=kit.now; },
    down(){ busy=1; kit.play('c3_down',{lb:true,then:()=>{ busy=0; const L=T('c3_down').filter(l=>l.t); kit.down({title:'실에 닿았다',line:L.length?L[L.length-1].t:'',note:'광차 뒤에서는 숨을 고르게 해 준다'}); }}); },
    draw(X,c){ const g=G, sx=x=>c.sx(x);
      if(g.ph==='break'||g.ph==='wrist'){ const ux=96; c.cut.ux=ux; const brk=g.ph==='wrist';
        const yk=brk?2:Math.min(2,Math.floor(g.t1/C3E.draw*3)); c.put(brk?'yor_idle':'yor_draw',sx(300),FL,-1,brk?null:yk);
        c.put('ulan_block_old',sx(ux),FL,1,brk?2:0);
        if(brk){ const tp=c.pt('ulan_block_old','tip',2,sx(ux),FL,1)||[sx(ux)+16,FL-30]; c.put('blade_broken',tp[0]-6,tp[1]+3,1); const k=c.now-(fx.brk||c.now);
          if(k<1.2) c.put('blade_tip',tp[0]+8+k*24,Math.min(FL-2,tp[1]+k*k*90),1,Math.floor(k*12)%4); else c.put('blade_tip',tp[0]+36,FL-2,1,0); }
        else if(g.t1>C3E.draw-.2){ const k=(g.t1-(C3E.draw-.2))/.2; X.fillStyle='#d6dcff'; X.fillRect(Math.round(sx(300-k*180)),FL-34,10,1); }
        c.put(bt('torch_drop')>=0?'ibel_torchdrop':'ibel_torch',sx(46),FL,1);
        if(bt('torch_drop')>=0) c.put('prop_torch',sx(56),FL,1);
        if(g.ph==='wrist'&&!busy) mark(X,c,sx(46),FL-44,1); return; }
      if(g.ph==='run'){ const ux=lerp(PV.ux,g.u.x,c.al);
        const tx=sx(g.thr);
        const st=g.stag>0; c.put('pair_flee',sx(ux)+(st&&!c.rm?Math.round(Math.sin(c.now*40)):0),FL,-1,st?0:(g.u.mv?null:1));
        dark(X,c,.7,[[sx(ux),FL-24,70,.9]],'4,2,9');
        /* 실이 내려오는 자리 */
        for(const d of g.drops){ const x=Math.round(sx(d.x)); if(x<-20||x>c.VW+20) continue;
          if(d.st==='warn'){ const k=d.t/(c.S.ember?C3E.run.warnE:C3E.run.warn); X.fillStyle='rgba(90,70,60,'+(.4+.5*k).toFixed(2)+')'; X.fillRect(x-2,30,5,2); c.put('thread_drop',x,34+k*6,1,0); }
          else if(d.st==='hang'){ const L=Math.min(1,d.t/.15); X.fillStyle='#07040b'; X.fillRect(x,30,1,Math.round((FL-34)*L)); X.fillStyle='#6b3aa0'; for(let y=34;y<30+(FL-34)*L;y+=7) X.fillRect(x,y,1,1); c.put('thread_drop',x+(c.rm?0:Math.round(Math.sin(c.now*9+d.x))),30+(FL-34)*L+2,1,null); }
          else if(d.st==='up'&&!d.gone){ d.gone=1; } }
        /* 따라오는 실 줄기(천장을 타고) */
         if(tx<c.VW+40){ X.fillStyle='rgba(8,4,14,.85)'; X.fillRect(Math.round(tx),20,c.VW,22); for(let x=Math.round(tx);x<c.VW;x+=160) c.put('thread_wave',x+80,40,1); for(let i=0;i<14;i++){ const yy=40+((i*13)%30); X.fillStyle='#07040b'; X.fillRect(Math.round(tx+((i*29)%60)),yy,1,Math.round(10+Math.sin(c.now*3+i)*6)); } }
        if(tx<c.VW+30){ const a=clamp(1-(tx-c.VW+60)/90,0,1)*.6; X.save(); X.setTransform(1,0,0,1,0,0); const gr=X.createLinearGradient(c.VW-50,0,c.VW,0); gr.addColorStop(0,'rgba(20,0,40,0)'); gr.addColorStop(1,'rgba(20,0,40,'+a.toFixed(2)+')'); X.fillStyle=gr; X.fillRect(c.VW-50,0,50,c.VH); X.restore(); }
        return; }
      /* 광차 뒤 */
      const H=C3E.hide, cx=sx(H.cart);
      const tx=sx(g.tx==null?H.from:g.tx), outK=fx.out?Math.min(1,(c.now-fx.out)/1.2):0, sw=c.rm?0:Math.sin(c.now*2.3)*4, bot=FL-30-(g.tPause>0?6:0);
      const near=Math.abs((g.tx||H.from)-H.cart);
      if(g.hid) c.put('ulan_hide',cx-14,FL,1,near<H.near&&!c.rm?Math.floor(c.now*8)%2:0);
      else { c.put('ulan_look_back',cx-18,FL,1); c.put('ibel_tremble',cx-30,FL,1); }
      /* 떨림: 광차 위 숨결 */
      if(g.tr>20&&!c.rm&&R()<g.tr/300) c.part(H.cart-18+(R()-.5)*6,FL-30,(R()-.5)*4,-8-R()*6,.9,'rgba(220,228,240,.8)',2);
      if(fx.hush&&c.now-fx.hush<.5){ X.fillStyle='rgba(255,226,170,'+(1-(c.now-fx.hush)*2).toFixed(2)+')'; X.fillRect(Math.round(cx-24),FL-36,1,1); X.fillRect(Math.round(cx-27),FL-38,1,1); X.fillRect(Math.round(cx-30),FL-36,1,1); }
      if(fx.strike&&c.now-fx.strike<.3){ X.fillStyle='#07040b'; X.fillRect(Math.round(cx-24),20,2,FL-20); }
      dark(X,c,.62,[[cx-10,FL-20,80,.85]]);
      if(g.ph==='hide'||outK<1){ X.fillStyle='rgba(120,40,200,.08)'; X.fillRect(Math.round(tx-40),FL-2,80,3);
        for(let y=24;y<bot-outK*100;y+=1){ const q=(y-24)/(bot-24),x=Math.round(tx+sw*q*q); X.fillStyle=(y%9===0)?'#9a5ad0':'#1a0a28'; X.fillRect(x,y,1,1); }
        if(outK<1){ c.put('rift_snip',tx+sw,bot-outK*100,1); glowA(X,c,'150,70,230',tx+sw,bot-outK*100,14,.4); } }
 } };

  /* ════ 종장 · 재 ════ */
  const C7=TB.C7;
  const s_c7a={
    enter(){ AT={pouch:()=>[C7.heap,FL-10,1]}; },
    step(I){ const g=G;
      if(g.ph==='heap') hint('heap',h`${kit.gk('act')} 잿더미를 뒤진다`); else if(g.ph==='pour') hint('pour',h`${kit.gk('atk')} 누르고 있기 · 주머니에 재를 담는다`);
      else if(g.ph==='sword') hint('sw',h`${kit.gk('act')} 대검을 멘다`); else hint('','');
      pad(g.ph,g.ph==='pour'?[{k:'atk',t:'담기',cls:'atk'}]:g.ph==='heap'?[{k:'act',t:'뒤지기'}]:g.ph==='sword'?[...DIR,{k:'act',t:'메기'}]:[]);
      kit.ibel(g.u.x); kit.cam.to(g.u.x+20); },
    ev(e){ if(e.k==='coin'){ kit.sfx('jyCoin',.5); fx.coin=kit.now; fx.cn=e.n; } else if(e.k==='strap'){ fx.strap=kit.now; kit.sfx('jyHilt',.25); } else if(e.k==='shoulder'){ fx.sh=kit.now; kit.sfx('jyHilt'); } else if(e.k==='stand') fx.stand=kit.now; },
    lights(hole,c){ hole(c.sx(G?G.u.x:C7.heap),FL-18,46,.7); hole(c.sx(C7.sword),FL-6,26,.4); },
    draw(X,c){ const g=G, u=g.u, ux=lerp(PV.ux,u.x,c.al), sx=x=>c.sx(x);
      c.cut.ux=-200; /* 울란은 없다(빛 구멍을 치운다) */
      c.put('prop_ash',sx(C7.heap),FL,1,Math.min(2,Math.floor((g.p||0)/C7.pour*3)));
      if(g.ph!=='end'&&g.ph!=='shoulder') c.put(kit.has('prop_gs_melt')?'prop_gs_melt':'prop_gs',sx(C7.sword),FL-2,1,0);
      let n='ibel_walk0',f=u.face,fi=null;
      if(u.kneel) n=g.ph==='pour'||g.ph==='coins'?'ibel_scoop':'ibel_kneel';
      else if(g.ph==='shoulder'){ n='ibel_carry'; fi=Math.min(3,Math.floor(g.ct/C7.shoulder*4)); }
      else if(g.ph==='end') n='ibel_walk_sword';
      else if(u.mv) n='ibel_walk0'; else n='ibel_look';
      if(!kit.has(n)) n='ibel_idle0'; c.put(n,sx(ux),FL,f,fi);
      if(g.ph==='coins'&&fx.coin){ const hp=c.pt(n,'hand',null,sx(ux),FL,f)||[sx(ux)+6,FL-12]; for(let i=0;i<Math.min(12,fx.cn|0);i++){ X.fillStyle=i%2?'#e8d8a8':'#b8a878'; X.fillRect(Math.round(hp[0]-4+(i%4)*2),Math.round(hp[1]-1-Math.floor(i/4)),1,1); } if(c.now-fx.coin<.12) c.put('prop_coin',hp[0],hp[1]-8+(c.now-fx.coin)*60,1); }
      if(g.pouring&&!c.rm){ const hp=c.pt(n,'hand',null,sx(ux),FL,f)||[sx(ux)+6,FL-12]; for(let i=0;i<2;i++) c.part(hp[0]+c.camX+(R()-.5)*3,hp[1],(R()-.5)*3,14+R()*10,.5,R()<.5?'#8a8580':'#5e5a56',1); }
      if(SP.part&&!c.rm) SP.part.ash(X,c,30);
      const p=F.pts(g)[0]; if(p&&Math.abs(p.x-u.x)<=C7.R+4&&!busy&&!u.kneel) mark(X,c,sx(p.x),FL-30,1); else if(p&&u.kneel&&g.ph==='heap'&&!busy) mark(X,c,sx(p.x)+4,FL-22,1); } };

  /* ════ 종장 · 돌아오는 길 ════ */
  const C7R=TB.C7R;
  const s_c7r={
    enter(){ AT={road:()=>[G?G.u.x-40:200,110,1]}; kit.layers({yor:0,mira:0,dorn:0,fei:0},.1); },
    step(I){ const g=G; if(g.near) hint('near',h`${kit.gk('act')} 떠올린다`); else if(g.t<7) hint('go',h`${kit.gk('move')} 로엔으로 돌아간다`); else hint('','');
      pad('walk',[...DIR,{k:'act',t:'떠올리기'}]); kit.ibel(g.u.x); kit.cam.to(g.u.x-50); if(g.u.mv) footstep(g.u.x,'melt'); },
    ev(e){ if(e.k==='recall'){ fx['r_'+e.id]=kit.now; const lv={yor:'yor',mira:'mira',dorn:'dorn',fei:'fei'}[e.id]; if(lv&&e.st==='kept') kit.layer(lv,.8,2); }
      else if(e.k==='gust') fx.gust=kit.now; else if(e.k==='door'){ fx.door=kit.now; } else if(e.k==='strap'){ kit.sfx('jyHilt',.2); } },
    draw(X,c){ const g=G, u=g.u, ux=lerp(PV.ux,u.x,c.al), sx=x=>c.sx(x);
      bgDraw('snow_dawn',X,c,clamp((ux-1900)/400,0,1)); bgDraw('snow_dusk',X,c,clamp((1300-ux)/400,0,1)); bgDraw('snow_night',X,c,clamp((500-ux)/400,0,1));
      drawPrints(X,c,'#9aa6b8',40);
      /* 떠올린 자리: 남은 기억은 옛 사진처럼 · 태운 기억은 잿빛 · 얻지 못한 기억은 빈 눈 */
      for(const s of g.sp){ const d=Math.abs(s.x-ux), x=sx(s.x); if(x<-80||x>c.VW+80) continue; const ov=OVK[s.id], a=clamp(1-(d-30)/90,0,1)*(.85);
        if(ov&&a>0&&s.st==='kept') c.put(ov,x,FL-6,1,0,a);
        else if(ov&&a>0&&s.st==='burned'){ const gq=greyOf(ov); if(gq){ X.globalAlpha=a*.7; X.drawImage(gq.cv,Math.round(x-gq.ax),Math.round(FL-6-gq.ay),gq.w,gq.h); X.globalAlpha=1; } if(!c.rm&&R()<.06) c.part(s.x+(R()-.5)*60,FL-30-R()*30,(R()-.5)*4,-8,1,'#8a8580',2); }
        if(s.st!=='none'&&d<C7R.R&&!busy) mark(X,c,x,FL-56,s.st==='kept'); }
      let n=u.mv?'ibel_walk_sword':'ibel_gs_idle'; if(!kit.has(n)) n='ibel_walk_sword'; c.put(n,sx(ux),FL,u.face);
      /* 검의 열기: 칼끝 위 아지랑이 */
      const tp=c.pt(n,'tip',null,sx(ux),FL,u.face); if(tp&&!c.rm){ for(let i=0;i<3;i++){ const y=tp[1]-3-((c.now*12+i*4)%10); X.fillStyle='rgba(255,170,90,'+(.5-(tp[1]-y)/24).toFixed(2)+')'; X.fillRect(Math.round(tp[0]+Math.sin(c.now*5+i*2)*1.5),Math.round(y),1,1); } }
      if(g.gust&&SP.part) SP.part.snow(X,c,c.rm?20:60,-70);
      if(fx.door){ const k=Math.min(1,(c.now-fx.door)/1.2); X.save(); X.setTransform(1,0,0,1,0,0); X.fillStyle='rgba(0,0,0,'+k.toFixed(2)+')'; X.fillRect(0,0,c.VW,c.VH); X.restore(); } } };

  /* ════ 종장 · 꺼진 화로 ════ */
  const C7F=TB.C7F;
  const s_c7f={
    enter(){ AT={coal:[C7F.coal,134,1],sword:[C7F.coal,134,1],forge:[200,110,1]}; fx.vig=0; },
    step(I){ const g=G;
      if(g.ph==='walk'){ const p=F.pts(g).find(q=>Math.abs(q.x-g.u.x)<=C7F.R); hint(p?p.id:'w',p?h`${kit.gk('act')} ${p.id==='coal'?'대검을 숯 위에 뉘인다':'부싯돌'}`:g.t<6?h`${kit.gk('move')} 이동`:''); pad('walk',[...DIR,{k:'act',t:'행동'}]); }
      else { hint('',''); pad('none',[]); }
      kit.ibel(g.u.x);
      if(g.ph==='look'){ const k=clamp(g.still/(C7F.still1+C7F.still2),0,1); fx.vig=k; kit.cam.to(C7F.coal+10*(1-k)); if(g.still>2.2&&!fx.z){ fx.z=1; kit.cam.look('coal',2); } if(g.still<.05&&fx.z){ fx.z=0; kit.cam.look('',1); } }
      else kit.cam.to(g.u.x+20); },
    ev(e){ if(e.k==='flint'){ fx.fl=kit.now; } else if(e.k==='lay'){ fx.lay=kit.now; kit.sfx('jyHilt'); } else if(e.k==='look'){ fx.look=kit.now; kit.duck(.2,3); }
      else if(e.k==='flinch'){ fx.fz=kit.now; } else if(e.k==='lookText'){ const l=T('c7_look')[0]; if(l) kit.line('',l.t); } else if(e.k==='glow'){ fx.glow=kit.now; kit.sfx('jyCoal',.4); } },
    draw(X,c){ const g=G, u=g.u, ux=lerp(PV.ux,u.x,c.al), sx=x=>c.sx(x), TY=126;
      if(!fx.fl||c.now-fx.fl>C7F.flintT) c.put('prop_flint',sx(C7F.flint),TY,1);
      const laid=g.ph==='look'||(g.ph==='lay'&&g.ct>C7F.lay*.6);
      if(laid) c.put(kit.has('prop_gs_melt')?'prop_gs_melt':'prop_gs',sx(C7F.coal),143,1,0);
      let n=u.mv?'ibel_walk_sword':'ibel_carry',fi=0; if(g.ph==='flint'){ n='ibel_flint'; fi=0; } else if(g.ph==='lay'){ n='ibel_lay'; fi=Math.min(2,Math.floor(g.ct/C7F.lay*3)); } else if(g.ph==='look') n='ibel_stare'; else if(u.mv) fi=null;
      if(!kit.has(n)) n='ibel_idle0'; c.put(n,sx(ux),FL,u.face,fi);
      if(fx.glow){ const k=Math.min(1,(c.now-fx.glow)/.8); X.fillStyle='rgba(255,'+Math.round(90+60*k)+',40,'+(.4+.6*k).toFixed(2)+')'; X.fillRect(Math.round(sx(C7F.coal+4)),147,2,1); glowA(X,c,'255,90,30',sx(C7F.coal+5),147,6+k*6,.3+.4*k); }
      if(g.ph==='walk'){ const p=F.pts(g).find(q=>Math.abs(q.x-u.x)<=C7F.R); if(p&&!busy) mark(X,c,sx(p.x),p.id==='coal'?118:TY-14,1); }
      /* 가만히 있으면 둘레가 천천히 좁혀 든다 · 누르면 풀린다 */
      if(g.ph==='look'&&fx.vig>0){ const a=fx.vig*.75; X.save(); X.setTransform(1,0,0,1,0,0); const r=Math.max(c.VW,c.VH)*(.9-fx.vig*.45); const gr=X.createRadialGradient(c.VW/2,c.VH*.6,r*.35,c.VW/2,c.VH*.6,r); gr.addColorStop(0,'rgba(0,0,0,0)'); gr.addColorStop(1,'rgba(0,0,0,'+a.toFixed(2)+')'); X.fillStyle=gr; X.fillRect(0,0,c.VW,c.VH); X.restore(); } } };

  /* ════ 4장 · 단원 사이의 쉼: 굴 안(뒤 줄의 멈춘 단원은 틀이 그린다) · 울란은 절며 걷고 이벨이 뒤를 따른다 ════ */
  const s_c4r={
    enter(){ AT={}; fx.vig=0; },
    step(I){ const g=G; hint(g.t<5?'walk':'',g.t<5?h`${kit.gk('move')} 다음 사람 앞으로 걸어간다`:''); pad('walk',[...DIR]); kit.ibel(g.ib.x); kit.cam.to(g.u.x+36); },
    ev(e){ if(e.k==='door') kit.sfx('jyStepStone'); },
    draw(X,c){ const g=G,u=g.u,ib=g.ib,ux=lerp(PV.ux,u.x,c.al),ix=lerp(PV.ix,ib.x,c.al), arm=!(kit.S&&kit.S.body&&kit.S.body.includes('arm'));
      let iw=ib.mv?'ibel_walk_sword':'ibel_carry'; if(!kit.has(iw)) iw='ibel_idle'; c.put(iw,c.sx(ix),FL,ib.face,ib.mv?null:0);
      let un=u.mv?(kit.has('ulan_limp')?'ulan_limp':'ulan_idle'):(arm?'ulan_idle':'ulan_idle1'); if(!kit.has(un)) un='ulan_idle'; c.put(un,c.sx(ux),FL,u.face,u.mv?null:null); },
    lights(hole,c){ const g=G; hole(c.sx(g.u.x),FL-18,44,.75); hole(c.sx(g.ib.x),FL-16,30,.5); } };
  const SCN={c0_forge:s_c0,c1_snow:s_c1,c3_tunnel:s_c3t,c3_escape:s_c3e,c7_ash:s_c7a,c7_road:s_c7r,c7_forge:s_c7f,c4_rest1:s_c4r,c4_rest2:s_c4r,c4_rest3:s_c4r};

  UI.jy.scene('field',{
    pad:[],
    enter(sc,S,k,o){ o=o||{}; scn=SCN[sc.id]?sc.id:'c0_forge'; freshBeats(); Q=[]; busy=0; fin=0; PV={}; prints=[]; fx={}; hintK='-'; padK=''; enterT=kit.now; kit.hint('');
      const op={id:scn}; if(o.retry) op.retry=1; if(o.from) op.from=String(o.from);
      G=JY.mnew('field',o.seed>>>0,op,S); BOT=F.bot((o.seed>>>0)^0x55aa,{});
      if(G.u) kit.cam.set(G.u.x+(scn==='c7_road'?-50:40)); SCN[scn].enter(o);
      take(); pump(); },
    step(dt,inp){ if(!G||fin) return; if(busy||G.cho){ return; } PV={ux:G.u&&G.u.x,ix:G.ib&&G.ib.x};
      JY.mstep(G,dt,inp); take(); try{ SCN[scn].step(inp); }catch(e){ setTimeout(()=>{ throw e; },0); } pump(); },
    draw(X,c){ if(!G) return; /* 컷의 look 'ulan'이 잡는 자리 */ c.cut.ux=/^c7_/.test(scn)?-200:G.u?G.u.x:96; if(scn!=='c7_ash'&&c.cut.tint==='ash') c.cut.tint=''; try{ SCN[scn].draw(X,c); }catch(e){ setTimeout(()=>{ throw e; },0); } },
    lights(hole,c){ const s=SCN[scn]; if(G&&s&&s.lights) s.lights(hole,c); },
    hud(el){ const s=SCN[scn]; if(G&&s&&s.hud) s.hud(el); else if(el.textContent) el.textContent=''; },
    bot(){ return G&&BOT&&!busy?BOT.inp(G):{}; },
    peek(){ return G?{id:G.id,t:+G.t.toFixed(2),ph:G.ph||'',x:G.u?Math.round(G.u.x):0,busy,q:Q.length,cho:G.cho||null,fin:G.fin|0,pip:G.pip,mem:G.mem.slice()}:null; },
    exit(){ kit.hint(''); G=null; AT={}; Q=[]; busy=0; } });

  /* ════ 컷신의 자리(굴 밖 배경도 UI.jy.cut으로 그린다) ════ */
  const stage={};
  const cutOn=(key,fn)=>UI.jy.cut(key,{draw:(X,c)=>{ freshBeats(); if(stage.k!==BK){ stage.k=BK; stage.t0=c.now; } try{ fn(X,c,c.now-stage.t0); }catch(e){ setTimeout(()=>{ throw e; },0); } }});
  /* 액자: 지금의 대장간 · 대장장이(늙은 이벨)와 손님 */
  /* 벽의 대검(forge_now): 그림 판의 y 84 = 세계 y 24(판은 Y0 -60에서 시작한다) */
  const WSY=24;
  const smith=(X,c,t)=>{ AT={forge:[200,110,1],wall:[262,WSY+6,1],star:[232,38,0],guest:[122,112,1]}; const sh=bt('smith_shovel'); kit.ibel(150);
    c.put(sh>=0&&sh<1.2?'ibel_old_shovel':'ibel_old_idle',c.sx(170),FL,1,sh>=0&&sh<1.2?Math.min(2,Math.floor(sh*3)):null);
    /* 손님: 서장은 문에서 걸어 들어온다 · 말할 때 guest_talk · 끝 컷은 「호위.」 뒤에 고개를 숙이고 한 걸음 물러나 문으로 나간다 */
    if(kit.has('guest_idle')){ const op=BK==='cut:f_open', GX=70, tk=bt('g_talk'), hs=bt('g_hush'), bw=bt('g_bow'), talk=tk>=0&&(hs<0||hs>tk);
      let n='guest_idle', x=GX, f=1, fr=null;
      if(op&&t<1.8){ n='guest_walk'; x=GX-(1-t/1.8)*54; }
      else if(bw>=0){ if(bw<1.4){ n='guest_turn'; fr=bw<.8?0:1; x=GX-(bw<.8?0:Math.min(1,(bw-.8)/.4)*4); } else { n='guest_walk'; f=-1; x=GX-4-(bw-1.4)*26; } }
      else if(talk) n='guest_talk';
      if(!kit.has(n)) n='guest_idle';
      const a=x<24?Math.max(0,(x-6)/18):1; if(a>0){ X.save(); X.globalAlpha=a; c.put(n,c.sx(x),FL,f,fr); X.restore(); } }
    const sp=bt('spark_fly'); if(sp>=0){ const k=Math.min(1,sp/1.4), x=c.sx(196+(266-196)*k), y=128-(128-WSY)*k-Math.sin(k*Math.PI)*18; X.fillStyle='#fff4d8'; X.fillRect(Math.round(x),Math.round(y),1,1); glowA(X,c,'255,160,60',x,y,6,.6);
      if(k>=1) glowA(X,c,'255,122,26',c.sx(270),WSY,10+Math.sin(c.now*3)*2,.5); } };
  cutOn('f_open',smith); cutOn('f_end',smith);
  cutOn('f_star',(X,c,t)=>{ const sX=(window.innerHeight||800)<520?Math.round(c.VW*.5):232; AT={star:[sX,38,0]}; const s=bt('star_lit'); if(s>=0) glowA(X,c,'220,235,255',c.sx(sX,0),38,   /* 좁은 화면(휴대폰)에서는 별을 가운데 쪽으로: 오른쪽 위 버튼 줄 밑에 숨지 않게 */4+Math.min(1,s/1.5)*14,.25+Math.min(1,s/1.5)*.4);
    const tl=bt('title'); if(tl>=0){ const a=Math.min(1,tl/1.2); X.save(); X.setTransform(1,0,0,1,0,0); X.globalAlpha=a; X.font='bold 22px "Galmuri11",monospace'; X.textAlign='center'; X.fillStyle='#000'; X.fillText('잔열',Math.round(c.VW/2)+1,Math.round(c.VH*.62)+1); X.fillStyle='#ffe2c0'; X.fillText('잔열',Math.round(c.VW/2),Math.round(c.VH*.62)); X.restore(); } });
  /* 서장 · 문간: 울란이 들어온다 · 이벨은 모루 앞 */
  cutOn('c0_door',(X,c,t)=>{ AT={coal:[196,134,1],forge:[200,110,1]}; const ux=Math.min(120,30+t*45); c.cut.ux=ux; kit.ibel(250);
    c.put(t<2?'ulan_s_walk':'ulan_s_idle',c.sx(ux),FL,1); c.put(t<2.5?'ibel_hammer':'ibel_talk',c.sx(250),FL,t<2.5?1:-1); c.put('prop_gs',c.sx(345),126,-1,0); c.put('prop_hammer',c.sx(282),126,1);
    if(!warmed&&t>1) warm(c); });
  cutOn('c0_end',(X,c,t)=>{ c.cut.ux=140; kit.ibel(230); c.put('ulan_s_idle',c.sx(140),FL,1); c.put('ibel_idle0',c.sx(230),FL,-1); c.put('prop_gs',c.sx(345),126,-1,0); });
  /* 1장 · 새벽 · 해 질 녘: 둘이 걷는다 */
  const walkPair=x0=>(X,c,t)=>{ const fr=bt('freeze'), ss=bt('sunset'), frozen=fr>=0?(ss>=0?fr-ss:fr):0, ix=x0+40+26*Math.max(0,t-frozen), ux=ix-36; AT={road:()=>[ix+40,110,1],ibel:()=>[ix,121,1],ulan:()=>[ux,119,1]}; c.cut.ux=ux; kit.ibel(ix); kit.cam.to(ix-20);
    const iw=fr>=0&&ss<0?'ibel_gs_idle':'ibel_gs_walk'; c.put(kit.has(iw)?iw:'ibel_walk_sword',c.sx(ix),FL,1); c.put(fr>=0&&ss<0?'ulan_s_idle':'ulan_s_walk',c.sx(ux),FL,1);
    if(ss>=0) glowA(X,c,'255,150,80',c.VW*.8,70,60,Math.min(.35,ss*.2)); };
  cutOn('c1_open',walkPair(40)); cutOn('c1_dusk',walkPair(2300));
  /* 종장 · 굴의 새벽: 무릎 위의 무게가 재가 된다 */
  UI.jy.cut('c7_dawn',{draw:(X,c)=>{ freshBeats(); AT={lap:[112,FL-14,1]}; kit.ibel(112); c.cut.ux=-200; const a=bt('ash_heap');
      if(a<0){ c.put('pair_lap',c.sx(112),FL,1); }
      else { const k=Math.min(1,a/2.2); if(k<1) c.put('pair_lap',c.sx(112),FL,1,null,1-k); c.put('ibel_lap_ash',c.sx(112),FL,1,null,k); c.put('prop_ash',c.sx(124),FL,1,2,k);
        if(k<1&&!c.rm&&R()<.6) c.part(108+R()*30,FL-10-R()*12,(R()-.5)*6,-6-R()*8,1.4,R()<.5?'#8a8580':'#ffb060',2); }
      if(SP.part&&!c.rm) SP.part.ash(X,c,24); },
    lights:(hole,c)=>{ hole(c.sx(112),FL-16,54,.7); }});
  /* 종장 · 불이 붙는다 */
  cutOn('c7_light',(X,c,t)=>{ AT={sword:[196,140,1],forge:[200,110,1],coal:[196,134,1]}; kit.ibel(212); const fl=bt('flare'), wp=bt('weep');
    c.put(kit.has('prop_gs_melt')?'prop_gs_melt':'prop_gs',c.sx(196),143,1,fl>=0?Math.min(4,Math.floor(fl*3)):0);
    if(fl>=0){ c.put('fx_campfire',c.sx(196),150,1); if(SP.part) SP.part.sparks(X,c,c.sx(196),128,c.rm?2:16); glowA(X,c,'255,140,50',c.sx(196),120,50+Math.sin(c.now*7)*4,.35); }
    c.put(wp>=0?'ibel_weep':'ibel_stare',c.sx(212),FL,-1); });
  /* 2장 · 3장 앞의 컷신 동안 갱도 그림을 구워 둔다 */
  for(const k of ['c2_open','c2_gate','c2_end','c3_open']) if(!UI.jy.cut(k)) UI.jy.cut(k,{draw:(X,c)=>{ warm(c); }});

  /* ════ 크레디트 ════ */
  let CR=null;
  const credRows=S=>{ const L=T('credits'), MEM=JY.MEM||{}, out=[]; const burned=(S&&S.burned||[]).slice(), kept=(S&&S.mem||[]).filter(m=>!burned.includes(m));
    const nm=id=>MEM[id]&&MEM[id].t?MEM[id].t:'';
    for(const l of L){ if(!l) continue;
      if(l.gap) out.push({gap:+l.gap||1});
      else if(l.burned){ const n=burned.map(nm).filter(Boolean); if(!n.length) out.push({t:'—',c:'dim'}); else for(const t of n) out.push({t,c:'burn'}); }
      else if(l.kept){ const n=kept.map(nm).filter(Boolean); if(!n.length) out.push({t:'—',c:'dim'}); else for(const t of n) out.push({t,c:'kept'}); }
      else if(l.t) out.push({t:String(l.t),h:l.h|0,who:l.who||'',end:l.end?1:0}); }
    return out; };
  const WHO={ulan:'ulan_s_idle',ibel:'ibel_idle0',yor:'yor_still',mira:'mira_still',dorn:'dorn_still',fei:'fei_mem',boss:'boss_still',noin:'priest_pray'};
  UI.jy.scene('credits',{
    pad:[],
    enter(sc,S){ freshBeats(); CR={rows:credRows(S),y:0,hold:0,end:0,em:S&&S.ember?1:0,done:0}; kit.cam.set(200); kit.hint(''); kit.pad([]); },
    step(dt,inp){ if(!CR||CR.done) return; const fast=inp.atk||inp.act||inp.roll; if(inp.actP||inp.atkP) CR.tap=1;
      if(CR.end){ CR.hold+=dt; if(CR.hold>=4.5){ CR.done=1; kit.credEnd(); kit.trophy('t_hwahon'); if(CR.em) kit.trophy('t_ember'); kit.done({}); } return; }
      CR.y+=dt*(kit.rm()?0:18)*(fast?3:1); if(kit.rm()){ CR.pt=(CR.pt||0)+dt*(fast?3:1); if(CR.pt>=3){ CR.pt=0; CR.y+=60; } } },
    draw(X,c){ if(!CR) return; const VW=c.VW,VH=c.VH; X.save(); X.setTransform(1,0,0,1,0,0); X.fillStyle='rgba(6,3,8,.62)'; X.fillRect(0,0,VW,VH);
      X.textAlign='center'; X.textBaseline='middle'; let y=VH+6-CR.y, endY=null;
      for(const r of CR.rows){ if(r.gap){ y+=12*r.gap; continue; } const hh=r.h===1?24:r.h===2?16:r.who?40:14; if(r.who) y+=20;
        if(r.end){ const cy=Math.round(VH*.45); if(y<=cy){ y=cy; if(!CR.end){ CR.end=1; CR.endT=c.now; kit.sfx('jyIgnite',.5); } } endY=y; }
        if(y>-20&&y<VH+20){ const big=r.h===1||r.end; X.font=(big?'bold 22px':r.h===2?'bold 11px':'11px')+' "Galmuri11",monospace';
          const col=r.c==='burn'?'#8a8580':r.c==='kept'?'#ffc070':r.c==='dim'?'#a89cb0':big?'#ffe2c0':r.h===2?'#ffd27a':'#e8dccb';
          if(r.who&&WHO[r.who]){ c.put(WHO[r.who],Math.round(VW/2-30),Math.round(y+18),1,0); }
          X.fillStyle='#000'; X.fillText(r.t,Math.round(VW/2+(r.who?8:0))+1,Math.round(y)+1); X.fillStyle=col; X.fillText(r.t,Math.round(VW/2+(r.who?8:0)),Math.round(y));
          if(r.c==='burn'&&!c.rm&&R()<.08) c.part(c.camX+VW/2+(R()-.5)*60,y,(R()-.5)*4,-10,.9,'#8a8580',2); }
        y+=r.who?20:hh; }
      X.restore();
      if(CR.end&&endY!=null){ const k=Math.min(1,(c.now-CR.endT)/2), x=c.sx(196+(266-196)*k), yy=128-(128-WSY)*k-Math.sin(k*Math.PI)*20; X.fillStyle='#fff4d8'; X.fillRect(Math.round(x),Math.round(yy),1,1); glowA(X,c,'255,160,60',x,yy,6,.7); if(k>=1) glowA(X,c,'255,122,26',c.sx(270),WSY,12,.5); } },
    hud(el){ if(el.textContent) el.textContent=''; },
    bot(){ return {atk:1}; },
    peek(){ return CR?{y:Math.round(CR.y),end:CR.end,rows:CR.rows.length}:null; },
    exit(){ CR=null; } });
})();
