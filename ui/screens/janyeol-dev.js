/* 잔열 개발 도구(UI.jyDev): 만드는 사람만 쓰는 겹 화면. 이 기기의 개발 칸(UI.store 'dev' = aetherUiDev)에 jy:1이 있을 때만 켜진다
   (콘솔에서 UI.store.put('dev',o=>{ o.jy=1; }) · 끄기는 o.jy=0). 꺼져 있으면 아무것도 만들지 않고 키도 받지 않는다.
   창 #jyv 안에 띠 하나(#jy-dev)를 붙인다: 조율(F2) · 판정(F3) · 성능(F4) · 리플레이(F6) · 장면(F7).
   - 조율: JY.N의 숫자를 슬라이더 · 칸으로 바꾸고 「적용(다음 전투)」은 UI.jy.dev.setN(경로, 값)에 맡긴다(경로는 'u.roll.inv.0'처럼 점으로 잇는다).
     「차이 복사」는 원래 값과 다른 칸만 JSON으로 복사한다(숫자는 game/janyeol.js의 N에서 직접 고친다).
   - 판정: UI.jy.dev.onDraw로 그림 위에 울란 몸 · 공격 사거리(판정 프레임은 빨강) · 구르기 무적 · 화살 판정 · 말하기 거리 · 요르 거리 띠를 그린다.
   - 성능: 장면 수(fps) · 한 장 ms(평균 · p95) · 셈 ms(화면이 주는 값이 없으면 JY.step을 재어 본다).
   - 리플레이: UI.jy.record()로 마지막 전투를 받아 개발 칸(jyrec)에 셋까지 두고, JSON으로 받거나 불러와 이 창 안의 작은 그림으로 1× · 4× 재생한다.
     끝 지문(JY.hash)이 기록과 같은지 알려 준다. 화면이 UI.jy.dev.replay를 주면 그쪽(진짜 그림)으로 재생한다.
   - 장면: 화면이 UI.jy.dev.beats() · jump(열쇠)를 주면 컷신 장면으로 바로 넘어간다.
   화면 쪽 훅이 아직 없으면 그 자리에 안내 글만 띄운다. 셈 난수 · 저장 칸(aetherJanyeol)은 건드리지 않는다. 모양은 ui/janyeol-dev.css */
(()=>{ 'use strict';
  if(typeof UI==='undefined'||UI.jyDev) return;
  const h=UI.h, $=id=>document.getElementById(id);
  const later=e=>setTimeout(()=>{ throw e; },0);
  const on=()=>{ try{ if(UI.store.get('dev').jy===1) return true; }catch(e){} try{ return typeof BOOTQ!=='undefined'&&!!BOOTQ.jydev; }catch(e){ return false; } };
  const J=()=>typeof JY!=='undefined'?JY:null;
  const dev=()=>{ try{ return UI.jy&&UI.jy.dev&&typeof UI.jy.dev==='object'?UI.jy.dev:null; }catch(e){ return null; } };
  const fn=(o,k)=>o&&typeof o[k]==='function'?o[k]:null;
  const num=v=>typeof v==='number'&&isFinite(v);
  const r3=v=>Math.round(v*1000)/1000;

  /* ── JY.N: 처음 값(읽을 때 한 번 떠 둔다) · 경로 ── */
  let BASE=null;
  const base=()=>{ if(!BASE){ const j=J(); try{ BASE=j&&j.N?JSON.parse(JSON.stringify(j.N)):{}; }catch(e){ BASE={}; } } return BASE; };
  const at=(o,p)=>{ let c=o; for(const k of p.split('.')){ if(c==null||typeof c!=='object') return undefined; c=c[k]; } return c; };
  const leaves=(o,pre,out)=>{ if(Array.isArray(o)) o.forEach((v,i)=>leaves(v,pre+(pre?'.':'')+i,out)); else if(o&&typeof o==='object') for(const k of Object.keys(o)) leaves(o[k],pre+(pre?'.':'')+k,out); else if(num(o)) out.push(pre); return out; };
  const curN=()=>{ const d=dev(),g=fn(d,'getN'); if(g) try{ const n=g(); if(n&&typeof n==='object') return n; }catch(e){ later(e); } const j=J(); return j&&j.N||base(); };
  /* 자주 만지는 숫자: [경로, 이름, 최소, 최대, 눈금] */
  const KN=[
    ['heat.drain','잔열이 식는 속도(/초)',0,4,.05],['heat.start','시작 잔열',0,60,1],['heat.cap','맛보기 상한',30,100,1],
    ['desp.gap.0','절망 간격 최소(초)',2,30,.5],['desp.gap.1','절망 간격 최대(초)',2,40,.5],['desp.drop','절망 한 번에 깎는 양',0,30,1],
    ['u.spd','울란 이동 속도',40,140,1],['u.roll.t','구르기 길이(초)',.2,.8,.01],['u.roll.inv.0','구르기 무적 시작',0,.3,.01],['u.roll.inv.1','구르기 무적 끝',.1,.8,.01],
    ['u.roll.d','구르기 거리',30,140,1],['u.roll.cd','구르기 쿨타임',0,1,.01],
    ['u.atk.t','공격 길이(초)',.2,1,.01],['u.atk.hit.0','판정 시작',0,.6,.01],['u.atk.hit.1','판정 끝',0,.8,.01],['u.atk.reach','공격 사거리',20,80,1],['u.atk1.reach','한손 사거리',20,80,1],
    ['u.stun','피격 경직',0,2,.05],['u.inv','피격 뒤 무적',0,3,.05],
    ['yor.draw','시위 당김(예고)',.3,2,.01],['yor.draw1','귀 잃은 뒤 예고',.3,2,.01],['yor.shoot','쏘기',.1,1,.01],['yor.reload','장전(말하기 틈)',.5,5,.05],['yor.talkExt','말한 뒤 더 주는 틈',0,3,.05],
    ['yor.near','요르가 물러나는 거리',20,120,1],['yor.spd','요르 이동 속도',10,120,1],
    ['arrow.v','화살 속도',100,420,5],['arrow.hb','화살 판정 폭',2,16,1],['talk.range','말하기 거리',30,160,1],
    ['burn.per.1','태우기(1단계)',0,40,1],['burn.per.2','태우기(2단계)',0,40,1],['burn.knotT','매듭을 부르는 시각',0,40,1]];

  /* ── 상태 ── */
  const S={tab:'',hit:false,perf:false,pend:{},sent:{},note:'',rec:null,rp:null,hooked:false,sub:null};
  const P={dts:[],sts:[],stepMax:0,last:0,step:0,stepN:0,stepAcc:0,frames:0,wrapped:null};

  /* ── 붙이기 ── */
  const root=()=>{ const v=$('jyv'); if(!v) return null; let d=$('jy-dev');
    if(!d){ d=document.createElement('div'); d.id='jy-dev'; d.className='jyd'; d.setAttribute('aria-label','잔열 개발 도구'); v.appendChild(d); draw(); }
    return d; };
  const sync=()=>{ const v=$('jyv'),open=!!v&&!v.hidden;
    if(!on()){ const d=$('jy-dev'); if(d) d.remove(); stopLoop(); unwrap(); return; }
    if(!open){ stopLoop(); if(S.rp) S.rp.run=0; return; }
    root(); hook(); loop(); };

  /* ── 그리기(띠 + 열린 판) ── */
  const TABS=[['n','조율','F2'],['hit','판정','F3'],['perf','성능','F4'],['rp','리플레이','F6'],['beat','장면','F7']];
  const draw=()=>{ const d=$('jy-dev'); if(!d) return;
    const act=k=>k==='hit'?S.hit:k==='perf'?S.perf:S.tab===k;
    d.innerHTML=UI.h`<div class="jyd-bar"><b>DEV</b>${TABS.map(t=>h`<button type="button" data-jyd="tab" data-k="${t[0]}" class="${act(t[0])?'on':''}" title="${t[2]}">${t[1]}</button>`)}</div>
      ${S.perf?h`<pre class="jyd-perf" id="jyd-perf">${perfText()}</pre>`:''}
      ${S.tab?h`<section class="jyd-pan" data-k="${S.tab}">${body(S.tab)}</section>`:''}`;
    if(S.tab==='rp') rpCanvas(); };
  const body=k=>k==='n'?tuneH():k==='rp'?rpH():k==='beat'?beatH():'';
  const noteH=()=>S.note?h`<p class="jyd-note">${S.note}</p>`:'';

  /* 조율 */
  const val=p=>p in S.pend?S.pend[p]:at(curN(),p);
  const tuneH=()=>{ const d=dev(),can=!!fn(d,'setN'),B=base(),known=new Set(KN.map(x=>x[0]));
    const row=(p,nm,mn,mx,st)=>{ const v=val(p),b=at(B,p),ch=num(b)&&num(v)&&r3(v)!==r3(b);
      return h`<label class="jyd-row${ch?' ch':''}"><span>${nm}<small>${p}</small></span><input type="range" min="${String(mn)}" max="${String(mx)}" step="${String(st)}" value="${String(v)}" data-jyd="n" data-p="${p}"><input type="number" step="${String(st)}" value="${String(r3(v))}" data-jyd="n" data-p="${p}"><em>${num(b)?String(r3(b)):''}</em></label>`; };
    const main=KN.filter(x=>num(at(B,x[0]))||num(at(curN(),x[0])));
    const rest=leaves(B,'',[]).filter(p=>!known.has(p));
    const nd=Object.keys(diff()).length;
    return h`<h3>JY.N 조율 <small>${can?'적용은 다음 전투부터':'화면 쪽 훅(UI.jy.dev.setN)이 아직 없다 — 값은 보기만 한다'}</small></h3>
      <div class="jyd-acts"><button type="button" data-jyd="apply" ${can?'':h`disabled`}>${'적용(다음 전투)'}</button><button type="button" data-jyd="copy">${'차이 복사 ('+nd+')'}</button><button type="button" data-jyd="reset">원래대로</button></div>${noteH()}
      <div class="jyd-list">${main.map(x=>row(...x))}</div>
      <details class="jyd-more"><summary>${'모든 숫자 ('+rest.length+')'}</summary><div class="jyd-list">${rest.map(p=>{ const b=at(B,p),a=Math.abs(b)||1; return row(p,p.split('.').slice(-2).join(' '),0,r3(Math.max(a*4,1)),a>=10?1:a>=1?.05:.01); })}</div></details>`; };
  const diff=()=>{ const B=base(),o={}; const cur=Object.assign({},S.sent,S.pend);
    for(const p of Object.keys(cur)){ const b=at(B,p); if(num(b)&&num(cur[p])&&r3(cur[p])!==r3(b)) o[p]={from:b,to:r3(cur[p])}; } return o; };
  const setP=(p,v)=>{ v=+v; if(!num(v)) return; S.pend[p]=v; const d=$('jy-dev'); if(!d) return;
    for(const i of d.querySelectorAll('input[data-jyd="n"]')) if(i.dataset.p===p&&document.activeElement!==i) i.value=String(i.type==='number'?r3(v):v);
    const b=at(base(),p),row=d.querySelector('input[data-p="'+CSS.escape(p)+'"]'); if(row&&row.closest('.jyd-row')) row.closest('.jyd-row').classList.toggle('ch',num(b)&&r3(v)!==r3(b));
    const c=d.querySelector('[data-jyd="copy"]'); if(c) c.textContent='차이 복사 ('+Object.keys(diff()).length+')'; };
  const apply=()=>{ const s=fn(dev(),'setN'); if(!s){ S.note='UI.jy.dev.setN이 없다'; draw(); return; } let n=0;
    for(const p of Object.keys(S.pend)){ try{ s(p,S.pend[p]); S.sent[p]=S.pend[p]; n++; }catch(e){ later(e); } }
    S.pend={}; S.note=n?n+'칸을 다음 전투에 쓴다':'바꾼 칸이 없다'; draw(); };
  const reset=()=>{ const s=fn(dev(),'setN'),B=base(); if(s) for(const p of Object.keys(S.sent)) try{ s(p,at(B,p)); }catch(e){ later(e); }
    S.pend={}; S.sent={}; S.note='처음 값으로 돌렸다'; draw(); };
  const copy=(t,ok)=>{ const done=()=>{ S.note=ok; draw(); };
    try{ if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(t).then(done,()=>fallback(t,done)); return; } }catch(e){}
    fallback(t,done); };
  const fallback=(t,done)=>{ const a=document.createElement('textarea'); a.value=t; a.className='jyd-clip'; document.body.appendChild(a); a.select(); let ok=false; try{ ok=document.execCommand('copy'); }catch(e){} a.remove();
    if(ok) done(); else { S.note='복사하지 못했다 — 콘솔에 적었다'; try{ console.log(t); }catch(e){} draw(); } };

  /* 판정 겹그림: UI.jy.dev.onDraw(fn(ctx,{G,camX,VW,VH,scale})) */
  const hook=()=>{ if(S.hooked) return; const d=dev(),o=fn(d,'onDraw'); if(!o) return; S.hooked=true;
    try{ S.sub=o(overlay); }catch(e){ S.hooked=false; later(e); } };
  const overlay=(ctx,info)=>{ tick(); if(!S.hit||!ctx||!info||!on()) return; const G=info.G,j=J(); if(!G||!G.u||!G.y||!j) return; const N=Object.assign({},curN(),G.n&&typeof G.n==='object'?G.n:{}),VW=info.VW||320,VH=info.VH||180,cam=info.camX||0;
    const cw=ctx.canvas?ctx.canvas.width:VW, low=cw<=VW+1, s=low?1:(info.scale||cw/VW), ox=low?0:(num(info.ox)?info.ox:(cw-VW*s)/2), oy=low?0:(num(info.oy)?info.oy:((ctx.canvas?ctx.canvas.height:VH)-VH*s)/2);
    const FL=N.floor||152, X=x=>ox+(x-cam)*s, Y=y=>oy+y*s, lw=Math.max(1,Math.round(s/2));
    const box=(x0,x1,y0,y1,c,f)=>{ const a=X(Math.min(x0,x1)),b=Y(y0); if(f){ ctx.fillStyle=f; ctx.fillRect(a,b,Math.abs(x1-x0)*s,(y1-y0)*s); } ctx.strokeStyle=c; ctx.lineWidth=lw; ctx.strokeRect(a+.5,b+.5,Math.abs(x1-x0)*s,(y1-y0)*s); };
    const vline=(x,c)=>{ ctx.fillStyle=c; ctx.fillRect(X(x),Y(FL-60),lw,60*s); };
    ctx.save(); try{ ctx.setTransform(1,0,0,1,0,0); ctx.imageSmoothingEnabled=false;
      const u=G.u,y=G.y,U=N.u||{},A=(u.arm===0?U.atk1:U.atk)||{},w=U.w||9;
      /* 바닥 */ ctx.fillStyle='rgba(255,255,255,.35)'; ctx.fillRect(X(0),Y(FL),N.W*s,lw);
      /* 요르 거리 띠: 가까움(주황) · 알맞은 거리(초록 점선 자리) */
      const Yn=N.yor||{}; if(num(Yn.near)){ vline(y.x-Yn.near,'rgba(255,150,40,.7)'); vline(y.x+Yn.near,'rgba(255,150,40,.7)'); }
      if(Yn.far&&num(Yn.far[0])){ for(const d of [Yn.far[0],Yn.far[1]]){ vline(y.x-d,'rgba(120,220,120,.45)'); vline(y.x+d,'rgba(120,220,120,.45)'); } }
      /* 말하기 거리: 요르가 화살을 챙기는 동안 */
      const tr=N.talk&&N.talk.range; if(num(tr)) box(y.x-tr,y.x+tr,FL-4,FL,y.st==='reload'?'#7cff8a':'rgba(124,255,138,.3)',y.st==='reload'?'rgba(124,255,138,.18)':null);
      /* 울란 몸: 무적이면 하늘색으로 채운다 */
      const rT=U.roll&&U.roll.t,ri=U.roll&&U.roll.inv,e=num(rT)?rT-u.sT:0, inv=u.inv>0||(u.st==='roll'&&ri&&e>=ri[0]&&e<=ri[1]);
      box(u.x-w,u.x+w,FL-32,FL,inv?'#6ae0ff':'#ffffff',inv?'rgba(106,224,255,.3)':null);
      box(y.x-w,y.x+w,FL-34-(y.hop|0),FL-(y.hop|0),y.st==='vault'||y.st==='back'?'#a0a0a0':'#ffd060',null);
      /* 공격 사거리: 휘두르는 동안 · 판정 프레임은 빨강 */
      if(u.st==='atk'&&num(A.reach)){ const ea=(A.t||0)-u.sT,on2=A.hit&&ea>=A.hit[0]&&ea<=A.hit[1],f=u.face||1; box(u.x-4*f,u.x+A.reach*f,FL-30,FL-12,on2?'#ff3040':'rgba(255,48,64,.45)',on2?'rgba(255,48,64,.3)':null); }
      /* 화살 판정 */
      const hb=N.arrow&&N.arrow.hb||8,ah=N.arrow&&N.arrow.h||22; for(const a of G.arrows||[]){ const ax=Array.isArray(a)?a[0]:a.x; box(ax-hb,ax+hb,FL-ah-3,FL-ah+3,a.passed?'rgba(200,200,255,.4)':'#d070ff',null); }
      /* 상태 글 */
      ctx.font=Math.max(8,Math.round(5*s))+'px Galmuri11, monospace'; ctx.fillStyle='#fff'; ctx.textBaseline='top';
      const t1='울란 '+u.st+' '+(num(u.sT)?u.sT.toFixed(2):'')+(inv?' 무적':''),t2='요르 '+y.st+' '+(num(y.sT)?y.sT.toFixed(2):'');
      ctx.fillText(t1,X(u.x-w),Y(FL+3)); ctx.fillText(t2,X(y.x-w),Y(FL+3)+Math.max(9,6*s));
    }catch(e){ later(e); } ctx.restore(); };

  /* 성능: 장면 간격 · 셈 시간 */
  const tick=()=>{ const t=performance.now(); if(P.last){ P.dts.push(t-P.last); if(P.dts.length>120) P.dts.shift(); } P.last=t; P.frames++; P.sts.push(P.stepAcc); if(P.sts.length>60) P.sts.shift(); P.step=P.sts.reduce((x,v)=>x+v,0)/P.sts.length; P.stepMax=Math.max(...P.sts); P.stepN=P.n||0; P.stepAcc=0; P.n=0; };
  const wrap=()=>{ const j=J(); if(P.wrapped||!j||typeof j.step!=='function') return; const o=j.step; P.wrapped=o;
    j.step=function(){ const t=performance.now(); try{ return o.apply(this,arguments); }finally{ P.stepAcc+=performance.now()-t; P.n=(P.n||0)+1; } }; j.step.__jyd=o; };
  const unwrap=()=>{ const j=J(); if(P.wrapped&&j&&j.step&&j.step.__jyd===P.wrapped) j.step=P.wrapped; P.wrapped=null; };
  const perfText=()=>{ const a=P.dts.slice().sort((x,y)=>x-y),n=a.length; if(!n) return '재는 중…';
    const avg=a.reduce((s,v)=>s+v,0)/n,p95=a[Math.min(n-1,Math.floor(n*.95))];
    let ext=null; try{ const pk=UI.jy&&UI.jy.peek?UI.jy.peek():null; ext=pk&&pk.perf; }catch(e){}
    const st=ext&&num(ext.step)?ext.step:P.step, dr=ext&&num(ext.draw)?ext.draw:null, sn=ext&&num(ext.n)?ext.n:P.stepN;
    const cv=$('jy-cv');
    return ['fps   '+(1000/avg).toFixed(1),'frame '+avg.toFixed(1)+' ms · p95 '+p95.toFixed(1),'step  '+st.toFixed(3)+' ms × '+sn+(ext&&num(ext.step)?'':' · 최대 '+P.stepMax.toFixed(2)+' (잰 값)'),
      dr!=null?'draw  '+dr.toFixed(2)+' ms':'draw  — (화면이 값을 주지 않는다)', cv?'canvas '+cv.width+'×'+cv.height:''].filter(Boolean).join('\n'); };

  /* 고리: 성능 글 · 리플레이(훅이 없으면 장면 간격도 여기서 잰다) */
  let raf=0;
  const loop=()=>{ if(raf) return; const go=()=>{ raf=0; const v=$('jyv'); if(!v||v.hidden||!on()) return; raf=requestAnimationFrame(go);
      if(!S.hooked){ hook(); if(!S.hooked) tick(); }
      if(S.perf&&P.frames%15===0){ const el=$('jyd-perf'); if(el) el.textContent=perfText(); }
      if(S.rp&&S.rp.run) rpStep(); };
    raf=requestAnimationFrame(go); };
  const stopLoop=()=>{ if(raf) cancelAnimationFrame(raf); raf=0; };

  /* ── 리플레이 ── */
  const recs=()=>{ try{ const a=JSON.parse(UI.store.get('dev').jyrec||'[]'); return Array.isArray(a)?a.filter(okRec):[]; }catch(e){ return []; } };
  const okRec=r=>!!r&&typeof r==='object'&&num(r.seed)&&(typeof r.inputs==='string'||Array.isArray(r.inputs));
  const keep=r=>{ const a=recs(); a.unshift(Object.assign({at:Date.now()},r)); let s=''; while(a.length){ s=JSON.stringify(a.slice(0,3)); if(s.length<300000) break; a.pop(); }
    UI.store.put('dev',o=>{ o.jyrec=s||'[]'; }); };
  const rpH=()=>{ const can=!!(UI.jy&&typeof UI.jy.record==='function'),L=recs(),r=S.rec,j=J();
    const vis=!!fn(dev(),'replay'),own=!!(j&&j.newFight&&j.step&&j.say&&(j.recDecode||(r&&Array.isArray(r.inputs))));
    return h`<h3>리플레이 <small>${can?'마지막 전투를 저장해 다시 본다':'화면 쪽 기록(UI.jy.record)이 아직 없다'}</small></h3>
      <div class="jyd-acts"><button type="button" data-jyd="rsave" ${can?'':h`disabled`}>마지막 전투 저장</button><button type="button" data-jyd="rdl" ${r?'':h`disabled`}>JSON 받기</button><label class="jyd-file">불러오기<input type="file" accept="application/json,.json" data-jyd="rload"></label></div>
      ${L.length?h`<div class="jyd-acts">${L.map((x,i)=>h`<button type="button" data-jyd="rpick" data-i="${String(i)}" class="${r&&r.seed===x.seed&&r.inputs===x.inputs?'on':''}">${'#'+(i+1)+' 씨앗 '+(x.seed>>>0).toString(16)+(x.at?' · '+new Date(x.at).toLocaleTimeString():'')}</button>`)}</div>`:h`<p class="jyd-note">${'저장한 리플레이가 없다'}</p>`}
      ${r?h`<div class="jyd-acts"><button type="button" data-jyd="rplay" data-s="1" ${vis||own?'':h`disabled`}>재생 1×</button><button type="button" data-jyd="rplay" data-s="4" ${vis||own?'':h`disabled`}>재생 4×</button><button type="button" data-jyd="rstop">멈춤</button><button type="button" data-jyd="rcheck" ${j&&j.replay?'':h`disabled`}>지문 확인</button></div>
        <canvas class="jyd-rcv" id="jyd-rcv" width="400" height="96"></canvas><pre class="jyd-rinfo" id="jyd-rinfo">${rpInfo()}</pre>`:''}
      ${noteH()}`; };
  const rpInfo=()=>{ const r=S.rec,q=S.rp; if(!r) return ''; const G=q&&q.G;
    return '씨앗 '+(r.seed>>>0)+(r.hash!=null?' · 기록 지문 '+r.hash:'')+(G?'\n'+(q.i)+'/'+q.n+' 걸음 · '+(G.t||0).toFixed(1)+'초 · 잔열 '+(G.heat||0).toFixed(0)+' · 태움 '+(G.burn||0)+' · 단절 '+(G.u?G.u.sev:0)+(G.done?(G.win?' · 승리':' · 쓰러짐'):''):'')+(q&&q.msg?'\n'+q.msg:''); };
  /* 기록의 입력(game/janyeol.js): 칸 하나가 한 걸음의 6비트(0 l · 1 r · 2 공격 · 3 구르기 · 4 말하기), 32 + i는 말하기 선택 i(걸음이 아니다) */
  const rpStart=sp=>{ const r=S.rec; if(!r) return; const v=fn(dev(),'replay');
    if(v){ try{ v(r,sp); S.note='화면에서 '+sp+'×로 재생한다'; }catch(e){ S.note='화면 재생 실패: '+e.message; } draw(); return; }
    const j=J(); let M=null; try{ M=Array.isArray(r.inputs)?r.inputs:j.recDecode(r.inputs); }catch(e){ S.note='입력을 풀지 못했다: '+e.message; draw(); return; }
    if(!Array.isArray(M)){ S.note='입력을 풀지 못했다'; draw(); return; }
    const o=Object.assign({},r.o||{}); if(r.assist) o.assist=r.assist;
    let G=null; try{ G=j.newFight(r.seed>>>0,o); }catch(e){ S.note='새 판을 만들지 못했다: '+e.message; draw(); return; }
    S.rp={G,m:M,i:0,n:M.length,sp,run:1,acc:0,last:0,msg:''}; S.note=''; S.tab='rp'; draw(); };
  const rpStep=()=>{ const q=S.rp,j=J(); if(!q||!j) return; const t=performance.now(); if(!q.last){ q.last=t; return; } q.acc+=Math.min(.1,(t-q.last)/1000)*q.sp; q.last=t;
    try{ while(q.acc>=1/60&&q.i<q.n&&!q.G.done){ const m=q.m[q.i++];
        if(m&32){ if(q.G.cho) j.say(q.G,m&31); else { q.msg='어긋남: 선택지가 없는데 선택이 왔다('+q.i+')'; q.run=0; break; } continue; }
        if(q.G.cho){ q.msg='어긋남: 선택지에서 걸음이 왔다('+q.i+')'; q.run=0; break; }
        q.acc-=1/60; j.step(q.G,1/60,m); }
    }catch(e){ q.run=0; q.msg='재생 중 오류: '+e.message; later(e); }
    if(q.i>=q.n||q.G.done){ q.run=0; if(!q.msg&&typeof j.hash==='function'&&S.rec.hash!=null){ const hh=j.hash(q.G); q.msg='끝 지문 '+hh+(String(hh)===String(S.rec.hash)?' · 기록과 같다':' · 기록과 다르다'); } }
    rpDraw(); };
  const rpCanvas=()=>{ rpDraw(); };
  const rpDraw=()=>{ const c=$('jyd-rcv'),inf=$('jyd-rinfo'); if(inf) inf.textContent=rpInfo(); if(!c) return; const x=c.getContext('2d'),q=S.rp,N=Object.assign({},curN(),q&&q.G&&q.G.n||{}),W=N.W||400,s=c.width/W,FL=84;
    x.fillStyle='#0d0a12'; x.fillRect(0,0,c.width,c.height); x.fillStyle='#3a3048'; x.fillRect(0,FL,c.width,1);
    if(!q||!q.G) return; const G=q.G,u=G.u,y=G.y;
    x.fillStyle='#2a1020'; x.fillRect(4,4,120,5); x.fillStyle='#ff7a3a'; x.fillRect(4,4,1.2*Math.max(0,Math.min(100,G.heat||0)),5);
    x.fillStyle='#200a08'; x.fillRect(4,12,120,4); x.fillStyle='#fff4e0'; x.fillRect(4,12,1.2*Math.max(0,Math.min(100,G.burn||0)),4);
    if(y.st==='reload'&&N.talk) { x.fillStyle='rgba(124,255,138,.2)'; x.fillRect((y.x-N.talk.range)*s,FL-3,N.talk.range*2*s,3); }
    x.fillStyle=u.inv>0||u.st==='roll'?'#6ae0ff':'#e8e0d0'; x.fillRect((u.x-5)*s,FL-(u.st==='roll'?12:24),10*s,u.st==='roll'?12:24);
    x.fillStyle='#ffd060'; x.fillRect((y.x-5)*s,FL-26-(y.hop||0),10*s,26);
    x.fillStyle='#d070ff'; for(const a of G.arrows||[]) x.fillRect((a.x-4)*s,FL-(N.arrow&&N.arrow.h||22),8*s,2);
    if(u.st==='atk'){ x.fillStyle='rgba(255,48,64,.5)'; const R=(u.arm?N.u.atk:N.u.atk1).reach; x.fillRect(Math.min(u.x,u.x+u.face*R)*s,FL-20,R*s,6); } };
  const rpCheck=()=>{ const j=J(),r=S.rec; if(!j||!j.replay||!r) return; try{ const o=j.replay(r),hh=o&&(o.hash!=null?o.hash:o); S.note='JY.replay 지문 '+hh+(r.hash!=null?(String(hh)===String(r.hash)?' · 기록과 같다':' · 기록 '+r.hash+'과 다르다'):''); }catch(e){ S.note='JY.replay 오류: '+e.message; } draw(); };
  const dl=()=>{ const r=S.rec; if(!r) return; try{ const b=new Blob([JSON.stringify(r)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a'); a.href=u; a.download='janyeol-replay-'+(r.seed>>>0).toString(16)+'.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),2000); }catch(e){ S.note='받지 못했다: '+e.message; draw(); } };

  /* ── 장면 건너뛰기 ── */
  const beatH=()=>{ const d=dev(),b=fn(d,'beats'),jp=fn(d,'jump'); let L=[]; if(b) try{ L=b()||[]; }catch(e){ later(e); }
    if(!jp) return h`<h3>장면</h3><p class="jyd-note">${'화면이 장면 건너뛰기(UI.jy.dev.jump)를 주지 않는다'}</p>`;
    if(!L.length){ const j=J(); L=j&&j.TXT?Object.keys(j.TXT):[]; }
    return h`<h3>장면 <small>${'누르면 그 장면으로 바로 간다'}</small></h3><div class="jyd-acts jyd-wrap">${L.map(x=>{ const k=typeof x==='object'?x.k:x,nm=typeof x==='object'&&x.label?x.label:k; return h`<button type="button" data-jyd="jump" data-k="${String(k)}">${String(nm)}</button>`; })}</div>${noteH()}`; };

  /* ── 누름 · 키 ── */
  const toggle=k=>{ S.note=''; if(k==='hit'){ S.hit=!S.hit; hook(); if(S.hit&&!S.hooked) S.note='화면 쪽 훅(UI.jy.dev.onDraw)이 없어 판정을 그릴 수 없다'; }
    else if(k==='perf'){ S.perf=!S.perf; if(S.perf) wrap(); else unwrap(); }
    else S.tab=S.tab===k?'':k; draw(); };
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#jy-dev [data-jyd]'):null; if(!t||!on()) return; const A=t.dataset.jyd; try{
      if(A==='tab') toggle(t.dataset.k); else if(A==='apply') apply(); else if(A==='reset') reset();
      else if(A==='copy'){ const d=diff(); copy(JSON.stringify({janyeol:'JY.N',diff:d},null,1),Object.keys(d).length+'칸의 차이를 복사했다'); }
      else if(A==='rsave'){ let r=null; try{ r=UI.jy.record(); }catch(x){ later(x); } if(okRec(r)){ keep(r); S.rec=r; S.note='저장했다'; } else S.note='저장할 전투가 없다'; draw(); }
      else if(A==='rpick'){ S.rec=recs()[+t.dataset.i]||null; S.rp=null; S.note=''; draw(); }
      else if(A==='rdl') dl(); else if(A==='rplay') rpStart(+t.dataset.s||1); else if(A==='rstop'){ if(S.rp) S.rp.run=0; }
      else if(A==='rcheck') rpCheck();
      else if(A==='jump'){ const jp=fn(dev(),'jump'); if(jp){ jp(t.dataset.k); S.note=t.dataset.k+'(으)로 갔다'; draw(); } }
    }catch(x){ later(x); } });
  document.addEventListener('input',e=>{ const t=e.target; if(!t||!t.closest||!t.closest('#jy-dev')||t.dataset.jyd!=='n') return; setP(t.dataset.p,t.value); });
  document.addEventListener('change',e=>{ const t=e.target; if(!t||!t.closest||!t.closest('#jy-dev')||t.dataset.jyd!=='rload') return; const f=t.files&&t.files[0]; if(!f) return;
    const rd=new FileReader(); rd.onload=()=>{ let r=null; try{ r=JSON.parse(String(rd.result)); }catch(x){} if(okRec(r)){ S.rec=r; S.rp=null; keep(r); S.note='불러왔다'; } else S.note='리플레이 JSON이 아니다'; draw(); }; rd.readAsText(f); });
  const FK={F2:'n',F3:'hit',F4:'perf',F6:'rp',F7:'beat'};
  document.addEventListener('keydown',e=>{ const k=FK[e.key]; if(!k||!on()) return; const v=$('jyv'); if(!v||v.hidden) return; e.preventDefault(); e.stopPropagation(); root(); toggle(k); },true);
  /* 창이 열리고 닫힐 때(창 등록부 사건) · 다 읽힌 뒤 */
  UI.on('reg',()=>{ try{ sync(); }catch(e){ later(e); } });
  UI.on('ready',()=>{ try{ sync(); }catch(e){ later(e); } });

  base();   /* 처음 값은 읽을 때 떠 둔다(화면이 JY.N을 바꾸기 전) */
  UI.jyDev={ on, sync, state:()=>({tab:S.tab,hit:S.hit,perf:S.perf,hooked:S.hooked,pend:Object.assign({},S.pend),diff:diff(),rec:!!S.rec,rp:S.rp?{i:S.rp.i,n:S.rp.n,run:S.rp.run,msg:S.rp.msg}:null}), perf:()=>perfText() };
})();
