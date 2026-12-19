/* 엔진: 경기장 · 캐릭터 · 스킬 · 판 진행 · 고르는 화면. (1.8.3까지 index.html 안에 있던 것을 옮겼다) */
"use strict";
const $=id=>document.getElementById(id);
/* 화면 방식: 설정의 「화면 방식」(이 기기에만 · aetherView). 자동이면 마우스가 있고 창 너비가 820 이상일 때 컴퓨터 화면이다.
   창 크기가 바뀌거나 설정을 바꾸면 다시 열지 않고 그 자리에서 바꾼다(방에 있거나 싸우는 중이어도 된다) */
let VIEW=(()=>{ try{ const v=localStorage.getItem('aetherView'); return v==='pc'||v==='m'?v:''; }catch(x){ return ''; } })();
const FINE=matchMedia('(pointer:fine)').matches,pcWant=()=>VIEW==='pc'||(VIEW!=='m'&&FINE&&innerWidth>=820); let PC=pcWant(); if(PC) document.body.classList.add('pc'); if(FINE||VIEW==='pc') document.body.classList.add('kb');
function pcSet(){ const v=pcWant(); document.body.classList.toggle('kb',FINE||VIEW==='pc'); if(v===PC) return; PC=v; document.body.classList.toggle('pc',PC); try{ landSet(); if(running){ fit(); if(me) uiBegin(); draw(); } if(typeof fitSk==='function') requestAnimationFrame(fitSk); }catch(x){} }
{ let rt=0; addEventListener('resize',()=>{ clearTimeout(rt); rt=setTimeout(pcSet,250); }); }
let W=26,H=38,LAND=false; const R=0.5,G=32; /* LAND = 가로 화면에서 시작한 판. 경기장을 38×26으로 눕히고 내가 왼쪽에 선다. */
const arenaLand=()=>innerWidth>innerHeight*1.15; const home=(tm,d)=>LAND?{x:W/2+(tm?d:-d),y:H/2}:{x:W/2,y:H/2+(tm?-d:d)};
function landSet(){ document.body.classList.toggle('land',!PC&&arenaLand()); } landSet();
/* ───── 확장 틀: 훅 · 설정 · 맵 ─────
   훅: 덧붙임 파일이 엔진을 고치지 않고 끼어드는 자리. on('hit',fn)처럼 건다. feel.js가 본보기다.
     begin()            판이 시작됨          end(winner)        판이 끝남
     hit(src,t,amt,label,o)  피해가 들어감   kill(src,t)        쓰러뜨림
     cast(e,slot,k)     스킬을 씀            step(dt)           한 걸음 계산 끝
     draw:world()       경기장을 다 그린 뒤(경기장 좌표)   draw:screen()  화면 표시를 다 그린 뒤(화면 좌표, 칸 단위) */
/* 멀티 플레이(net.js)가 채운다. host = 내가 방장으로 판을 돌리는 중, client = 남의 방에 들어가 화면만 받아 그리는 중 */
const NET={host:false,client:false}; let UID=0;
const HOOKS={}; const on=(ev,fn)=>{ (HOOKS[ev]=HOOKS[ev]||[]).push(fn); };
function fire(ev,a,b,c,d,e2){ if(benching) return; const L=HOOKS[ev]; if(L) for(const f of L){ try{ f(a,b,c,d,e2); }catch(x){ console.error('hook '+ev,x); } } }
/* 설정: SETTINGS에 한 줄 더하면 설정 화면(고르는 화면·멈춤 화면)에 단추 줄이 생기고 기기에 기억된다. 값은 OPT.이름으로 읽는다. */
const OPT={view:'auto',cap:120,capv:1,mon:'golem',monhp:'fit',myth:0,guide:1,ui:1,lefty:0,log:'auto',rg:'고화,서사,전설,히든',raid:'hero',imp:1,fst:1,els:1,ori:'auto',full:1,q:'auto',shake:1,stop:1,edge:1,tele:1,nums:1,vib:1,fps:0,map:'basic',px:1,bgt:0,bgf:1};
const SETTINGS=[
 {k:'view',name:'화면 모드',opts:[['auto','자동'],['pc','컴퓨터'],['m','휴대폰']],note:'자동은 마우스가 있고 창 너비가 820 이상이면 컴퓨터 화면이다. 컴퓨터인데 휴대폰 화면으로 뜨면 「컴퓨터」를 누른다. 누르면 바로 바뀐다.',apply:()=>{ VIEW=OPT.view==='auto'?'':OPT.view; try{ localStorage.setItem('aetherView',VIEW); }catch(x){} pcSet(); toast(PC?'컴퓨터 화면':'휴대폰 화면',1600); }},
 {k:'ori',name:'화면 방향',opts:[['auto','자동'],['land','가로 고정'],['port','세로 고정']],note:'자동은 기기를 돌리는 대로 따른다. 고정은 전체 화면이 되는 휴대폰에서만 듣는다(전체 화면이 풀리면 화면을 누를 때 다시 걸린다). 경기장은 판을 시작할 때의 화면 방향을 따라 눕거나 선다.',apply:()=>goOri()},
 {k:'full',name:'전체 화면 (휴대폰)',opts:[[1,'켬'],[0,'끔']]},
 {k:'ui',name:'조작 버튼 크기',opts:[[.85,'작게'],[1,'보통'],[1.15,'크게'],[1.3,'아주 크게']],apply:()=>uiApply()},
 {k:'lefty',name:'손 배치',opts:[[0,'오른손 (스틱 왼쪽)'],[1,'왼손 (스틱 오른쪽)']],apply:()=>uiApply()},
 {k:'fst',name:'이동 스틱',opts:[[1,'떠다님'],[0,'제자리']],note:'떠다님: 화면 왼쪽 아무 데나 누르면 그 자리가 스틱이 된다.',apply:()=>document.body.classList.toggle('fst',!!OPT.fst)},
 {k:'els',name:'속성 타격음·궁극기 경고음',opts:[[1,'켬'],[0,'끔']]},
 {k:'cap',name:'장면 수',opts:[[120,'최대 (120)'],[60,'보통 (60)'],[30,'절전 (30)']],note:'최대는 화면이 빠르면(120Hz 이상) 초당 120장면까지 그린다. 보통은 60장면, 절전은 30장면까지만 그린다. 낮출수록 배터리와 발열이 줄고 느린 기기에서 끊김이 덜하다. 움직임 빠르기는 어느 것이든 같다.'},
 {k:'q',name:'그래픽 품질',opts:[['auto','자동'],['high','높음'],['low','낮음']],note:'자동은 버벅이면 해상도를 스스로 낮춘다. 낮음은 입자와 꾸밈을 줄인다. 휴대폰에서 빛 번짐은 높음일 때만 켜진다.',apply:()=>{ qAuto=1; if(running) fit(); }},
 {k:'tele',name:'스킬 윤곽선',opts:[[0,'끔'],[1,'상대 것만'],[2,'모두']],note:'스킬이 실제로 맞는 범위에 또렷한 선을 덧그린다.'},
 {k:'imp',name:'타격 이펙트',opts:[[1,'켬'],[0,'끔']],note:'맞는 자리의 베임·불꽃·충격 고리, 투사체 꼬리, 스킬이 터지는 순간의 번쩍임, 착지 먼지, 쓰러질 때의 빛기둥.'},
 {k:'guide',name:'연습 길잡이',opts:[[1,'처음 잡는 캐릭터만'],[2,'늘 보이기'],[0,'끔']],note:'연습에서 그 캐릭터의 버튼을 하나씩 눌러 보게 하는 할 일 목록.'},
 {k:'log',name:'스킬 사용 표시',opts:[['auto','자동'],['all','왼쪽 기록에 모두'],['under','캐릭터 밑에만']],note:'자동: 1대1은 왼쪽 기록에, 다인전은 내 것만 왼쪽에 적고 남의 것은 그 캐릭터 밑에 작게 띄운다. 궁극기는 늘 왼쪽에도 적는다.'},
 {k:'shake',name:'화면 흔들림',opts:[[0,'끔'],[.5,'약하게'],[1,'보통']]},
 {k:'stop',name:'타격 멈칫',opts:[[1,'켬'],[0,'끔']],note:'큰 피해를 주거나 받을 때 아주 잠깐 멈춘다.'},
 {k:'px',name:'도트 그래픽',opts:[[1,'켬'],[0,'끔']],note:'전투 화면을 도트(픽셀)로 그린다. 끄면 예전의 매끈한 그림으로 돌아간다.',apply:()=>{ if(running) fit(); }},
 {k:'edge',name:'피격·위험 테두리',opts:[[1,'켬'],[0,'끔']],note:'맞으면 화면 가장자리가 붉게 번쩍이고 체력이 25% 아래면 계속 붉게 뛴다.'},
 {k:'nums',name:'피해 숫자',opts:[[1,'켬'],[0,'끔']]},
 {k:'bgt',name:'메뉴 음악',opts:[[0,'번갈아'],[1,'여정의 시작'],[2,'새벽의 등불']],note:'메뉴에서 나오는 곡. 전투 · 레이드 · 등반 · 나락에는 저마다의 곡이 따로 나온다.',apply:()=>{ if(!running&&bgm){ bgmStop(); bgmStart(); } }},
 {k:'bgf',name:'전투 음악',opts:[[1,'켬'],[0,'끔']],note:'전투 중에도 음악을 튼다.'},
 {k:'vib',name:'진동',opts:[[1,'켬'],[0,'끔']]},
 {k:'fps',name:'초당 장면 수 표시',opts:[[0,'끔'],[1,'켬']]}
];
let stopUntil=0,qAuto=1,fpsA=16.7;
/* 맵: 자료는 maps.js. 놓는 것의 종류는 FEAT, 발판의 종류는 PADS에 더한다. */
let MAP=MAPS.basic,feats=[];
const PADS={
 haste:{name:'바람길',col:'143,233,255',speed:1.3},
 mire:{name:'수렁',col:'160,180,110',speed:.6},
 spring:{name:'샘',col:'127,227,181',every:2,tick:e=>{ heal(e,6); }},
 thorn:{name:'가시밭',col:'255,125,140',every:1,tick:e=>{ if(e.hp>1&&!e.sand){ const d=Math.min(5,e.hp-1); e.hp-=d; say(e,'-'+Math.round(d),'#c98a8a'); } }}
};
/* 놓는 것의 종류. solid = 걸음과 투사체를 막는다. hp가 있으면 맞아서 부서진다. step(f,dt)·draw(f)는 있으면 불린다. */
const FEAT={
 pillar:{ solid:true, draw(f){ g.fillStyle='rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(f.x+.12,f.y+.2,f.r*1.04,f.r*.95,0,0,7); g.fill(); g.fillStyle='#262d55'; g.strokeStyle=MAP.theme.edge; g.lineWidth=2.5/cell; g.beginPath(); g.arc(f.x,f.y,f.r,0,7); g.fill(); g.stroke();
     g.fillStyle='#39437a'; g.beginPath(); g.arc(f.x-f.r*.12,f.y-f.r*.14,f.r*.68,0,7); g.fill(); g.strokeStyle='rgba(255,255,255,.14)'; g.lineWidth=1.5/cell; g.beginPath(); g.arc(f.x-f.r*.12,f.y-f.r*.14,f.r*.42,0,7); g.stroke(); } },
 /* 상자: 기둥처럼 막지만 피해를 hp만큼 받으면 부서진다 */
 crate:{ solid:true, init(f){ f.hp=f.max=f.hp||60; }, draw(f){ const q=f.hp/f.max,k=f.r*.82,sh=f.hitT&&now-f.hitT<.12?(Math.random()-.5)*.12:0; g.save(); g.translate(f.x+sh,f.y); g.fillStyle='rgba(0,0,0,.4)'; g.fillRect(-k+.1,-k+.16,k*2,k*2); g.fillStyle=q>.5?'#6b5330':'#57422a'; g.strokeStyle='#c9a05a'; g.lineWidth=2.5/cell; g.fillRect(-k,-k,k*2,k*2); g.strokeRect(-k,-k,k*2,k*2);
     g.lineWidth=1.5/cell; g.beginPath(); g.moveTo(-k,-k); g.lineTo(k,k); g.moveTo(k,-k); g.lineTo(-k,k); g.stroke(); if(q<.67){ g.strokeStyle='#1a1408'; g.beginPath(); g.moveTo(-k*.2,-k); g.lineTo(k*.1,-k*.2); g.lineTo(-k*.3,k*.3); if(q<.34){ g.moveTo(k,k*.1); g.lineTo(k*.2,k*.4); g.lineTo(k*.4,k); } g.stroke(); }
     g.restore(); g.fillStyle='#2a3566'; g.fillRect(f.x-.6,f.y-f.r-.3,1.2,.1); g.fillStyle='#c9a05a'; g.fillRect(f.x-.6,f.y-f.r-.3,1.2*q,.1); } },
 pad:{ step(f,dt){ const P=PADS[f.kind]; if(!P.every) return; f.acc+=dt; if(f.acc>=P.every){ f.acc-=P.every; for(const e of ents) if(!e.dead&&e.z<.5&&Math.hypot(e.x-f.x,e.y-f.y)<=f.r) P.tick(e,f); } },
   draw(f){ const P=PADS[f.kind],c=P.col,pu=.5+.5*Math.sin(now*2+f.x); g.fillStyle='rgba('+c+','+(.1+.05*pu)+')'; g.strokeStyle='rgba('+c+',.55)'; g.lineWidth=1.5/cell; g.beginPath(); g.arc(f.x,f.y,f.r,0,7); g.fill(); g.stroke();
     g.strokeStyle='rgba('+c+','+(.3*(1-pu))+')'; g.beginPath(); g.arc(f.x,f.y,f.r*(.3+.7*pu),0,7); g.stroke(); g.font='600 .42px "Galmuri11","Gothic A1",sans-serif'; g.textAlign='center'; g.fillStyle='rgba('+c+',.8)'; g.fillText(P.name,f.x,f.y+.15); } },
 /* 문: (x,y)와 (x2,y2)가 한 쌍. 밟으면 맞은편으로 옮겨지고, 그 사람은 3초 동안 다시 못 탄다 */
 gate:{ step(f){ for(const e of ents){ if(e.dead||e.z>.5||e.dash||(e.gateT||0)>now) continue; for(const [a,b] of [[f,{x:f.x2,y:f.y2}],[{x:f.x2,y:f.y2},f]]) if(Math.hypot(e.x-a.x,e.y-a.y)<=f.r*.7){ burst(e.x,e.y,12,'#c6a1ff',5); e.x=b.x; e.y=b.y; e.gateT=now+3; burst(e.x,e.y,12,'#c6a1ff',5); say(e,'문','#c6a1ff'); if(e===me) sfx('respawn'); break; } } },
   draw(f){ for(const p of [f,{x:f.x2,y:f.y2}]){ g.fillStyle='rgba(198,161,255,.12)'; g.strokeStyle='rgba(198,161,255,.8)'; g.lineWidth=2/cell; g.beginPath(); g.arc(p.x,p.y,f.r,0,7); g.fill(); g.stroke(); for(let i=0;i<3;i++){ const a=now*1.6+i*2.094; g.beginPath(); g.arc(p.x,p.y,f.r*.62,a,a+1.1); g.stroke(); } g.font='600 .42px "Galmuri11","Gothic A1",sans-serif'; g.textAlign='center'; g.fillStyle='rgba(198,161,255,.9)'; g.fillText('문',p.x,p.y+.15); }
     g.strokeStyle='rgba(198,161,255,.12)'; g.setLineDash([.4,.4]); g.beginPath(); g.moveTo(f.x,f.y); g.lineTo(f.x2,f.y2); g.stroke(); g.setLineDash([]); } },
 /* 폭풍: start초부터 dur초에 걸쳐 안전한 원이 r0에서 r1로 줄어든다. 원 밖에서는 1초마다 체력 dmg씩 깎인다(1 아래로는 안 내려감) */
 storm:{ rad(f){ return now<=f.start?f.r0:f.r0+(f.r1-f.r0)*Math.min(1,(now-f.start)/f.dur); },
   step(f,dt){ f.acc+=dt; if(f.acc<1) return; f.acc-=1; const r=FEAT.storm.rad(f); for(const e of ents) if(!e.dead&&!e.sand&&Math.hypot(e.x-f.x,e.y-f.y)>r&&e.hp>1){ const d=Math.min(f.dmg||8,e.hp-1); e.hp-=d; say(e,'폭풍 -'+Math.round(d),'#c9a0ff'); } },
   draw(f){ const r=FEAT.storm.rad(f); g.save(); g.beginPath(); g.rect(0,0,W,H); g.arc(f.x,f.y,r,0,7,true); g.fillStyle='rgba(120,70,190,'+(.2+.05*Math.sin(now*3))+')'; g.fill('evenodd'); g.restore(); g.strokeStyle='rgba(201,160,255,.9)'; g.lineWidth=2.5/cell; g.beginPath(); g.arc(f.x,f.y,r,0,7); g.stroke();
     if(r>f.r1+.05){ g.strokeStyle='rgba(201,160,255,.35)'; g.setLineDash([.3,.3]); g.beginPath(); g.arc(f.x,f.y,f.r1,0,7); g.stroke(); g.setLineDash([]); } g.font='600 .42px "Galmuri11","Gothic A1",sans-serif'; g.textAlign='center'; g.fillStyle='rgba(201,160,255,.9)'; g.fillText(now<f.start?'폭풍까지 '+Math.ceil(f.start-now)+'초':'폭풍의 눈',f.x,f.y-r+.7); } },
 /* 점령 지점: 점령전에서 엔진이 가운데에 놓는다. 한 팀만 서 있으면 1초에 1점 */
 cap:{ step(f,dt){ if(over) return; f.acc+=dt; if(f.acc<1) return; f.acc-=1; const n=[0,0]; for(const e of ents) if(!e.dead&&Math.hypot(e.x-f.x,e.y-f.y)<=f.r) n[e.team]++; f.own=n[0]&&!n[1]?0:n[1]&&!n[0]?1:(n[0]&&n[1]?2:-1); if(f.own===0||f.own===1){ cap[f.own]++; if(cap[f.own]>=CAPGOAL){ const w=ents.find(o=>o.team===f.own&&!o.dead)||ents.find(o=>o.team===f.own); msg((f.own?'상대 팀':'우리 팀')+'이 지점을 차지했다',f.own,true); finish(w); } } },
   draw(f){ const c=f.own===0?TC[0]:f.own===1?TC[1]:f.own===2?'240,180,88':'227,195,119'; g.fillStyle='rgba('+c+',.12)'; g.strokeStyle='rgba('+c+',.9)'; g.lineWidth=3/cell; g.beginPath(); g.arc(f.x,f.y,f.r,0,7); g.fill(); g.stroke();
     for(let t=0;t<2;t++){ g.strokeStyle='rgb('+TC[t]+')'; g.lineWidth=5/cell; g.beginPath(); const a0=t?-Math.PI/2:Math.PI/2; g.arc(f.x,f.y,f.r+.25,a0,a0+Math.PI*Math.min(1,cap[t]/CAPGOAL)); g.stroke(); }
     g.font='700 .46px "Galmuri11","Gothic A1",sans-serif'; g.textAlign='center'; g.fillStyle='rgba('+c+',.95)'; g.fillText(f.own===2?'다투는 중':f.own===0?'우리 팀 점령':f.own===1?'상대 팀 점령':'점령 지점',f.x,f.y+.16); } }
};
let cap=[0,0]; const CAPGOAL=40;
/* 스킬·기본 공격이 부서지는 것(hp가 있는 것)에 닿았을 때 */
function hitFeats(e,test,dmg){ if(!feats.length) return; for(const f of feats){ if(!f.hp||f.dead||!test(f)) continue; f.hp-=typeof dmg==='number'?dmg:15; f.hitT=now; burst(f.x,f.y,5,'#c9a05a',4); if(f.hp<=0) breakFeat(f); } feats=feats.filter(f=>!f.dead); }
function breakFeat(f){ f.dead=true; burst(f.x,f.y,26,'#c9a05a',7); sfx('hit',true); shake=Math.max(shake,.2); }
function mapSet(){ let k=OPT.map; if(k==='random'){ const ks=Object.keys(MAPS); k=ks[Math.floor(Math.random()*ks.length)]; } MAP=MAPS[k]||MAPS.basic; W=LAND?MAP.h:MAP.w; H=LAND?MAP.w:MAP.h;
  const tr=(x,y)=>LAND?{x:MAP.h-y,y:x}:{x,y}; cap=[0,0];
  feats=(MAP.feats||[]).filter(f=>FEAT[f.t]).map(f=>{ const o=Object.assign({},f,tr(f.x,f.y),{acc:0,solid:!!FEAT[f.t].solid}); if(f.x2!==undefined){ const q=tr(f.x2,f.y2); o.x2=q.x; o.y2=q.y; } if(FEAT[f.t].init) FEAT[f.t].init(o); return o; });
  if(mode===4&&!practice) feats.push({t:'cap',x:W/2,y:H/2,r:3.5,acc:0,own:-1}); }
const mapSpeed=e=>{ let m=1; if(e.z<.5) for(const f of feats){ if(f.t==='pad'){ const P=PADS[f.kind]; if(P.speed&&Math.hypot(e.x-f.x,e.y-f.y)<=f.r) m*=P.speed; } } return m; };
/* 컴퓨터가 기둥에 막혀 서 있지 않도록 기둥을 끼고 돌게 한다 */
function steer(e){ if(!feats.length) return;
  for(const f of feats){ /* 폭풍 밖이면 안으로, 점령전이면 지점 쪽으로 끌린다 */ if(f.t==='storm'){ const d=Math.hypot(e.x-f.x,e.y-f.y),r=FEAT.storm.rad(f); if(d>r-1.5){ const c=norm(f.x-e.x,f.y-e.y),k=d>r?2:1; e.mv={x:e.mv.x+c.x*k,y:e.mv.y+c.y*k}; } } else if(f.t==='cap'){ const d=Math.hypot(e.x-f.x,e.y-f.y); if(d>f.r-.8){ const c=norm(f.x-e.x,f.y-e.y),k=d>f.r+4?1.6:1; e.mv={x:e.mv.x+c.x*k,y:e.mv.y+c.y*k}; } } }
  if(!(e.mv.x||e.mv.y)) return; for(const f of feats){ if(!f.solid) continue; const dx=f.x-e.x,dy=f.y-e.y,d=Math.hypot(dx,dy)||1; if(d>f.r+R+1.1) continue; const m=Math.hypot(e.mv.x,e.mv.y),n={x:e.mv.x/m,y:e.mv.y/m}; if((n.x*dx+n.y*dy)/d<.25) continue;
    let tx=-dy/d,ty=dx/d; const dp=tx*n.x+ty*n.y; if(Math.abs(dp)<.15){ if(e.ai.side<0){ tx=-tx; ty=-ty; } } else if(dp<0){ tx=-tx; ty=-ty; } e.mv={x:(tx-dx/d*.15)*m,y:(ty-dy/d*.15)*m}; return; } }
const CFG={speed:5.6,atkInt:0.5,reach:3,kb:0.5}; let KO=null,benching=false; /* kb = 근접·범위 스킬의 기본 넉백(칸). KO = 넉백이 시작되는 자리(멀리 떨어뜨리는 원형 스킬용) */
let mode=1,score=[0,0],msgs=[];
let practice=false,sandHp=1000,sandInf=false,sandAct=0,pFree=false,dlog=[],total=0,best=0; const combo={n:0,d:0,t:-9};
let paused=false,now=0,ents=[],projs=[],fx=[],floats=[],zones=[],walls=[],Q=[],over=null,running=false,me=null,foe=null,diff=1;
const sel={me:'ross',foe:'ei',meR:false,foeR:false,al:[null,null,null,null],fo:[null,null,null,null]}; const xs=s=>s!=='me'&&s!=='foe'; const kOf=w=>sel[w]+((sel[w+'R']&&CH[sel[w]+'_r'])?'_r':'');

/* ───── 소리(직접 합성 · r3 새 소리 장치) · 입자 · 흔들림 ─────
   길: 효과음 버스 SB.fx · 음악 버스 SB.mu → 압축기 SB.C → 스피커. 잔향 SB.rv는 보내는 양만큼 섞이고, 충격 응답은 처음 한 번만 만든다.
   잡음은 LCG로 만든 1초 버퍼 하나(SB.nb)를 읽는 자리만 돌려 가며 쓴다: 소리는 셈 난수(Math.random)를 한 번도 부르지 않는다.
   부품: tone · noise(옛 꼴 그대로) · vox(음 하나: 파형 · 두 겹 어긋남 det · FM fm · 거르개 lp · 잔향 rv) · nz(거른 잡음) · sndSeq(음 줄).
   효과음 표 SFX(이름 → 만드는 법(a, 음 높이 배율)). 같은 소리를 거듭 내면 음 높이가 조금씩 돈다(sndVar). 새 효과음은 SFX에 한 칸을 더한다. */
let AC=null,muted=false,shake=0,slowUntil=0,banner=null,parts=[],SB=null; const lastS={},sndN={}; let sndLast=0;
const sndLcg=s=>{ let z=s>>>0; return ()=>{ z=(z*1664525+1013904223)>>>0; return z/2147483648-1; }; };
function sndBus(){ if(SB) return SB; if(!AC) return null; try{ const R=AC.sampleRate,C=AC.createDynamicsCompressor(); C.threshold.value=-14; C.knee.value=10; C.ratio.value=3.5; C.attack.value=.003; C.release.value=.22; C.connect(AC.destination);
  const fx=AC.createGain(),mu=AC.createGain(),rv=AC.createConvolver(),rg=AC.createGain(); fx.connect(C); mu.connect(C);
  const n=Math.floor(R*1.7),ib=AC.createBuffer(2,n,R); for(let c=0;c<2;c++){ const a=ib.getChannelData(c),r=sndLcg(911+c*7919); for(let i=0;i<n;i++) a[i]=r()*Math.pow(1-i/n,3); }
  rv.buffer=ib; rg.gain.value=.5; rv.connect(rg); rg.connect(C);
  const nb=AC.createBuffer(1,R,R),na=nb.getChannelData(0),r=sndLcg(20240607); for(let i=0;i<R;i++) na[i]=r();
  SB={C,fx,mu,rv,nb,no:0}; }catch(x){ SB=null; } return SB; }
function audioOn(){ try{ if(!AC) AC=new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume(); sndBus(); }catch(x){ AC=null; } }
let sndPanN=null;   /* sfxPan이 잠깐 끼우는 좌우 나누기(잔열: 귀가 끊기면 경고음이 오른쪽에서만) */
const sndFx=()=>{ if(sndPanN) return sndPanN; const b=SB||sndBus(); return b?b.fx:AC.destination; };
const sndVol=()=>{ const v=+OPT.vol; return Number.isFinite(v)?Math.max(0,Math.min(1,v)):1; };   /* 설정 「음량」. 옛 tone · noise는 game/v2.8.0.js가 따로 감싼다 */
const mf=m=>440*Math.pow(2,(m-69)/12);
function nsrc(t,d){ const s=AC.createBufferSource(); s.buffer=SB.nb; const off=SB.no; SB.no=(SB.no+.2371)%.48; if(d>.5) s.loop=true; s.start(t,off); s.stop(t+d+.03); return s; }
function tone(f,d,type,vol,to,delay){ if(!AC||muted) return; try{ const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g2=AC.createGain(); o.type=type||'sine'; o.frequency.setValueAtTime(f,t); if(to) o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);
  g2.gain.setValueAtTime(0.0001,t); g2.gain.exponentialRampToValueAtTime(vol||.12,t+.01); g2.gain.exponentialRampToValueAtTime(0.0001,t+d); o.connect(g2); g2.connect(sndFx()); o.start(t); o.stop(t+d+.02); }catch(x){} }
function noise(d,vol,freq,q,delay){ if(!AC||muted||!(SB||sndBus())) return; try{ const t=AC.currentTime+(delay||0),src=nsrc(t,d);
  const f=AC.createBiquadFilter(),g2=AC.createGain(); f.type='bandpass'; f.frequency.value=freq||1800; f.Q.value=q||.8; g2.gain.setValueAtTime(vol||.12,t); g2.gain.linearRampToValueAtTime(0.0001,t+d); src.connect(f); f.connect(g2); g2.connect(sndFx()); }catch(x){} }
/* o: w 파형 · v 크기 · to 끝 음 · gt 미끄러지는 시간 · a 올라오기 · h 머무름 · dl 늦춤 · det 두 겹(센트) · fm [배율, 깊이] · lp 거르개 · lt 거르개 끝 · lq · rv 잔향 */
function vox(f,d,o){ if(!AC||muted) return; o=o||{}; const V=sndVol()*(o.v||.08); if(V<=0) return; try{ const t=AC.currentTime+(o.dl||0),a=o.a||.006,g2=AC.createGain();
  g2.gain.setValueAtTime(0.0001,t); g2.gain.exponentialRampToValueAtTime(V,t+a); if(o.h) g2.gain.setValueAtTime(V,t+a+o.h); g2.gain.exponentialRampToValueAtTime(0.0001,t+d);
  let dst=g2; if(o.lp){ const fl=AC.createBiquadFilter(); fl.type='lowpass'; fl.Q.value=o.lq||.9; fl.frequency.setValueAtTime(o.lp,t); if(o.lt) fl.frequency.exponentialRampToValueAtTime(o.lt,t+d); fl.connect(g2); dst=fl; }
  const mk=(ty,det)=>{ const s=AC.createOscillator(); s.type=ty; s.frequency.setValueAtTime(f,t); if(o.to) s.frequency.exponentialRampToValueAtTime(Math.max(20,o.to),t+(o.gt||d)); if(det) s.detune.value=det; s.connect(dst); s.start(t); s.stop(t+d+.03); return s; };
  const c=mk(o.w||'sine',0); if(o.det) mk(o.w||'sine',o.det);
  if(o.fm){ const m=AC.createOscillator(),mg=AC.createGain(); m.frequency.setValueAtTime(f*o.fm[0],t); mg.gain.setValueAtTime(f*o.fm[1],t); mg.gain.exponentialRampToValueAtTime(Math.max(1,f*o.fm[1]*.05),t+d); m.connect(mg); mg.connect(c.frequency); m.start(t); m.stop(t+d+.03); }
  g2.connect(sndFx()); if(o.rv&&SB){ const s=AC.createGain(); s.gain.value=o.rv; g2.connect(s); s.connect(SB.rv); } }catch(x){} }
/* o: v · f 거르개 자리 · to 끝 자리 · q · ft 거르개 꼴 · a · dl · rv */
function nz(d,o){ if(!AC||muted||!(SB||sndBus())) return; o=o||{}; const V=sndVol()*(o.v||.08); if(V<=0) return; try{ const t=AC.currentTime+(o.dl||0),s=nsrc(t,d),fl=AC.createBiquadFilter(),g2=AC.createGain();
  fl.type=o.ft||'bandpass'; fl.Q.value=o.q||1; fl.frequency.setValueAtTime(o.f||1800,t); if(o.to) fl.frequency.exponentialRampToValueAtTime(o.to,t+d);
  g2.gain.setValueAtTime(0.0001,t); g2.gain.exponentialRampToValueAtTime(V,t+(o.a||.004)); g2.gain.exponentialRampToValueAtTime(0.0001,t+d); s.connect(fl); fl.connect(g2); g2.connect(sndFx());
  if(o.rv){ const r=AC.createGain(); r.gain.value=o.rv; g2.connect(r); r.connect(SB.rv); } }catch(x){} }
function sndSeq(ms,step,d,o,m){ ms.forEach((x,i)=>vox(mf(x)*(m||1),d,Object.assign({},o,{dl:(o&&o.dl||0)+i*step}))); }
function sndVar(k){ const i=sndN[k]=((sndN[k]|0)+1)%5; return [1,1.06,.95,1.03,.97][i]; }
const SFX={
 /* 전투 */
 swing:(a,m)=>nz(.1,{v:.07,f:3000*m,to:1200*m,q:1.4}),
 hit:(a,m)=>{ if(a){ nz(.16,{v:.2,f:800*m,to:300,q:.7}); vox(150*m,.18,{w:'triangle',v:.2,to:55}); nz(.04,{v:.07,f:4200,q:2}); } else { nz(.07,{v:.12,f:1600*m,q:1}); vox(240*m,.08,{w:'triangle',v:.1,to:130}); } },
 crit:(a,m)=>{ nz(.05,{v:.15,f:5200,q:2.5}); vox(1760*m,.09,{w:'square',v:.03,to:880,lp:4000}); nz(.18,{v:.17,f:700,to:250,q:.6,dl:.02}); vox(130*m,.22,{w:'triangle',v:.19,to:45,dl:.02}); vox(2637*m,.45,{v:.03,rv:.4,dl:.03,fm:[3.01,.4]}); },
 shot:(a,m)=>{ nz(.05,{v:.08,f:3800*m,q:2}); vox(900*m,.08,{w:'square',v:.035,to:300,lp:3000}); },
 cc:(a,m)=>{ vox(520*m,.16,{w:'square',v:.05,to:180,lp:2400}); vox(780*m,.12,{v:.03,to:260,dl:.03}); },
 shield:(a,m)=>{ vox(660*m,.22,{v:.07,to:990*m,det:12,rv:.2}); nz(.12,{v:.03,f:6000,q:3}); },
 heal:(a,m)=>sndSeq([72,76,79],.06,.2,{v:.06,rv:.3},m),
 jump:(a,m)=>{ vox(300*m,.11,{v:.06,to:560*m}); nz(.06,{v:.03,f:2000,to:4000}); },
 dash:(a,m)=>{ nz(.18,{v:.1,f:900*m,to:4200,q:.8}); vox(220*m,.12,{v:.04,to:520}); },
 kill:(a,m)=>{ nz(.3,{v:.22,f:400,to:120,q:.5}); vox(196*m,.5,{w:'sawtooth',v:.11,to:49,lp:1800,lt:200}); vox(392*m,.3,{w:'triangle',v:.09,dl:.12,rv:.25}); },
 respawn:(a,m)=>sndSeq([67,74,79],.1,.2,{v:.08,rv:.25},m),
 ult:(a,m)=>{ vox(110,1.1,{w:'sawtooth',v:.1,to:55,lp:2400,lt:300,det:10}); sndSeq([72,76,79,84],.08,.55,{w:'triangle',v:.1,rv:.3},m); nz(.7,{v:.1,f:5000,to:1500,q:.4,rv:.3}); },
 cast:(a,m)=>{ const c={전사:[220,'sawtooth',330],수호자:[165,'square',220],마법사:[660,'sine',1320],암살자:[440,'triangle',180],지원가:[523,'sine',784],척후병:[330,'square',660]}[a]||[300,'sine',450]; vox(c[0]*m,.16,{w:c[1],v:.07,to:c[2]*m,lp:3000}); },
 /* 끝 · 결과: 이기면 곡조가 셋 가운데 돌아가며 나온다 */
 win:()=>{ const W=[[72,76,79,84,88],[67,72,76,79,84,91],[72,74,76,79,84,86,88]][(sndN.win|0)%3],L=W.slice(-3);
  sndSeq(W,.1,.32,{w:'triangle',v:.1}); L.forEach(x=>vox(mf(x),1.1,{w:'triangle',v:.05,dl:W.length*.1,rv:.35,a:.02})); vox(mf(W[0]-24),1.2,{w:'sawtooth',v:.04,lp:900,dl:W.length*.1}); nz(.8,{v:.04,f:7000,q:.5,dl:W.length*.1,rv:.3}); },
 lose:()=>{ const W=[[67,64,60,55],[65,63,60,56]][(sndN.lose|0)%2]; sndSeq(W,.17,.42,{w:'sawtooth',v:.07,lp:1400,lt:500}); vox(mf(W[3]-12),1.2,{w:'triangle',v:.07,dl:.68,rv:.3}); },
 draw:()=>sndSeq([67,67,62],.15,.35,{w:'triangle',v:.07,rv:.2}),
 /* 메뉴 */
 ui:(a,m)=>{ vox(880*m,.05,{v:.045}); nz(.015,{v:.025,f:5200,q:3}); },
 tab:(a,m)=>{ vox(1180*m,.04,{w:'triangle',v:.035}); vox(1580*m,.05,{v:.022,dl:.035}); },
 open:()=>{ vox(520,.12,{w:'triangle',v:.035,to:880}); nz(.12,{v:.02,f:1500,to:4000,q:.7}); },
 close:()=>{ vox(820,.1,{w:'triangle',v:.03,to:480}); nz(.1,{v:.018,f:3500,to:1200,q:.7}); },
 ok:(a,m)=>sndSeq([81,88],.05,.1,{w:'triangle',v:.045},m),
 back:(a,m)=>vox(700*m,.08,{w:'triangle',v:.04,to:470}),
 err:()=>{ vox(140,.09,{w:'square',v:.045,lp:900}); vox(132,.12,{w:'square',v:.045,lp:900,dl:.11}); },
 toast:()=>{ vox(1318,.25,{v:.03,rv:.3,fm:[2,.3]}); vox(1760,.3,{v:.025,dl:.07,rv:.3}); },
 notify:()=>sndSeq([84,88,91],.08,.5,{v:.04,fm:[3.5,.8],rv:.35}),
 chat:(a,m)=>{ vox(990*m,.06,{v:.022,to:1320*m}); vox(1480*m,.08,{v:.015,dl:.05}); },
 /* 보상 · 성장 */
 coin:(a,m)=>{ vox(988*m,.07,{w:'square',v:.028,lp:3500}); vox(1319*m,.22,{w:'square',v:.028,lp:3500,dl:.07}); if(a>1) vox(2637*m,.3,{v:.02,dl:.14,rv:.3}); },
 buy:(a,m)=>{ nz(.03,{v:.06,f:3000,q:2}); vox(1568*m,.08,{w:'triangle',v:.04}); vox(2093*m,.18,{w:'triangle',v:.035,dl:.06,rv:.2}); },
 lvup:()=>{ sndSeq([60,64,67,72,76,79,84],.05,.18,{w:'triangle',v:.06}); vox(2093,.8,{v:.03,dl:.35,fm:[2,.5],rv:.45}); nz(.6,{v:.04,f:7500,q:.6,dl:.3,rv:.3}); },
 item:(a,m)=>{ vox(1046*m,.6,{v:.055,fm:[3.5,1.2],rv:.35}); vox(1568*m,.5,{v:.04,fm:[3.5,.8],rv:.35,dl:.09}); },
 pick:(a,m)=>{ vox(784*m,.1,{w:'triangle',v:.055}); vox(1175*m,.28,{w:'triangle',v:.055,dl:.07,rv:.3}); nz(.2,{v:.025,f:6000,q:1,dl:.05}); },
 pull:()=>{ nz(.6,{v:.06,f:600,to:5000,q:.6,a:.3}); vox(220,.6,{w:'sawtooth',v:.03,to:880,lp:1500,lt:4000,a:.2}); },
 /* 뽑기 카드 넘기기: a = 등급 차례(0 고화 … 4 신화) */
 reveal:(a,m)=>{ const g=Math.max(0,Math.min(4,a|0));
  if(g===0){ vox(660*m,.14,{w:'triangle',v:.05}); return; }
  if(g===1){ sndSeq([76,83],.07,.25,{w:'triangle',v:.055,rv:.15},m); return; }
  if(g===2){ sndSeq([79,83,86],.07,.35,{w:'triangle',v:.055,rv:.25},m); vox(2349,.7,{v:.03,fm:[3.5,1],rv:.35,dl:.2}); return; }
  if(g===3){ sndSeq([72,76,79,84],.07,.45,{w:'triangle',v:.06,rv:.3}); vox(2093,1,{v:.035,fm:[3.5,1],rv:.45,dl:.28}); nz(.7,{v:.04,f:7000,q:.6,dl:.25,rv:.3}); return; }
  vox(65,1.4,{w:'sawtooth',v:.07,lp:300,lt:2400,det:12,a:.3}); sndSeq([72,76,79,84,88,91],.07,.6,{w:'triangle',v:.065,rv:.35}); [84,88,91].forEach(x=>vox(mf(x),1.4,{w:'sine',v:.04,dl:.45,rv:.45,a:.05})); nz(1.1,{v:.06,f:6500,q:.5,dl:.4,rv:.4}); },
 /* 나락 */
 clear:()=>{ sndSeq([67,72,76,79],.07,.25,{w:'triangle',v:.07}); [76,79,84].forEach(x=>vox(mf(x),.8,{w:'triangle',v:.035,dl:.28,rv:.3})); },
 wave:()=>{ vox(98,.45,{w:'sawtooth',v:.06,lp:900,det:10}); vox(70,.25,{w:'sine',v:.15,to:40}); nz(.2,{v:.06,f:400,q:.6}); },
 boss:()=>{ vox(55,1.6,{w:'sawtooth',v:.08,lp:600,det:15,rv:.4,a:.08}); vox(82,1.6,{w:'sawtooth',v:.055,lp:500,det:-12,dl:.05,a:.08}); vox(180,2.2,{v:.06,fm:[1.41,2],rv:.5}); nz(1.2,{v:.08,f:300,q:.4,rv:.4}); },
 chest:()=>{ vox(180,.25,{w:'sawtooth',v:.03,to:260,lp:900}); sndSeq([91,96,100],.07,.4,{v:.035,fm:[3.5,.6],rv:.35,dl:.22}); },
 forge:(a,m)=>{ nz(.05,{v:.16,f:3500,q:1.5}); vox(1200*m,.55,{v:.07,fm:[2.76,1.5],rv:.3}); vox(1650*m,.35,{v:.045,fm:[1.93,1]}); nz(.04,{v:.1,f:3500,q:1.5,dl:.2}); vox(1150*m,.4,{v:.045,fm:[2.76,1.2],dl:.2,rv:.3}); },
 jar:(a,m)=>{ [1400,1100,1650,1250].forEach((f,i)=>vox(f*m,.08,{v:.035,fm:[2.3,.5],dl:i*.065})); vox(500*m,.12,{v:.05,to:900*m,dl:.3}); },
 fuse:()=>{ vox(300,.55,{w:'sawtooth',v:.035,to:1200,lp:800,lt:5000,det:8}); vox(1200,.5,{v:.04,dl:.35,fm:[2,.6],rv:.4}); },
 /* 전사의 무덤 */
 dice:()=>{ for(let i=0;i<6;i++) nz(.03,{v:.09-i*.01,f:2500+(i*733)%1500,q:3,dl:i*.055+(i*37%3)*.01}); vox(220,.06,{w:'triangle',v:.05,dl:.34}); },
 pass:(a,m)=>sndSeq([72,76,79],.06,.3,{w:'triangle',v:.06,rv:.2},m),
 fail:(a,m)=>{ vox(196*m,.35,{w:'sawtooth',v:.05,to:150,lp:700}); vox(185*m,.35,{w:'sawtooth',v:.04,lp:700,dl:.05}); },
 great:()=>{ sndSeq([72,76,79,84],.06,.35,{w:'triangle',v:.065,rv:.3}); vox(2637,.9,{v:.03,fm:[3.5,.8],rv:.45,dl:.24}); nz(.6,{v:.04,f:7000,q:.6,dl:.2,rv:.3}); },
 page:(a,m)=>{ nz(.12,{v:.045,f:3500*m,to:6000,q:.8}); nz(.08,{v:.03,f:2200*m,q:.8,dl:.08}); },
 /* 속성(나락 고유 효과 등) */
 fire:(a,m)=>{ nz(.25,{v:.1,f:600*m,to:1400,q:.6}); vox(180*m,.2,{w:'sawtooth',v:.04,to:90,lp:1200}); },
 ice:(a,m)=>{ vox(1800*m,.12,{v:.045,to:2600*m}); vox(2700*m,.2,{w:'triangle',v:.03,dl:.04,rv:.3}); nz(.08,{v:.05,f:7000,q:3}); },
 zap:(a,m)=>{ vox(1200*m,.12,{w:'square',v:.03,to:300,fm:[.5,4],lp:5000}); nz(.08,{v:.08,f:5000,q:1}); },
 poison:(a,m)=>{ [400,520,460].forEach((f,i)=>vox(f*m,.07,{v:.04,to:f*m*1.4,dl:i*.06})); nz(.15,{v:.035,f:900,q:4}); },
 holy:(a,m)=>[1047,1319,1568].forEach((f,i)=>vox(f*m,.45,{v:.03,dl:i*.03,rv:.45})),
 dark:(a,m)=>{ vox(90*m,.35,{w:'sawtooth',v:.06,to:50,lp:600,det:20}); vox(300*m,.3,{v:.03,to:150,fm:[1.5,2]}); },
 wind:(a,m)=>nz(.3,{v:.08,f:1500*m,to:4500,q:.5}),
 earth:(a,m)=>{ nz(.25,{v:.14,f:200*m,to:90,q:.5}); vox(70*m,.25,{w:'triangle',v:.12,to:40}); },
 blood:(a,m)=>{ nz(.15,{v:.08,f:500*m,q:1}); vox(150*m,.2,{w:'sawtooth',v:.04,to:80,lp:700}); },
 /* 잔열(ui/screens/janyeol.js): 시위 예고(잔향 없이 · 좌우로 나눌 수 있게) · 실 화살 · 갈라지는 바닥 · 끊김 · 태움 · 식은 검 · 말하기 · 잔열 오름 · 절망 · 부서지는 실 · 불티 */
 jyWarn:(a,m)=>{ vox(1320*m,.07,{w:'triangle',v:.06}); vox(1760*m,.12,{w:'triangle',v:.05,dl:.09}); nz(.18,{v:.03,f:2400,to:900,q:6}); },
 jyShot:(a,m)=>{ nz(.11,{v:.12,f:5200*m,to:9000,q:2}); vox(880*m,.06,{w:'square',v:.02,to:1760,lp:5000}); },
 jyCrack:(a,m)=>{ vox(2400*m,.3,{v:.035,to:3400*m,rv:.25}); nz(.05,{v:.08,f:7000,q:4}); },
 jySever:(a,m)=>{ nz(.04,{v:.16,f:3200*m,q:3}); vox(92*m,.5,{w:'sawtooth',v:.07,to:38,lp:500}); vox(1046*m,.04,{w:'sine',v:.03}); },
 jyBurn:(a,m)=>{ nz(.42,{v:.1,f:4200*m,to:1800,q:.7,ft:'highpass'}); vox(220*m,.28,{w:'sawtooth',v:.03,to:160,lp:900}); },
 jyCold:(a,m)=>{ vox(330*m,.12,{w:'square',v:.03,lp:1400}); nz(.05,{v:.05,f:2600,q:2}); },
 jyTalk:(a,m)=>{ vox(196*m,.45,{w:'triangle',v:.05,rv:.3}); vox(294*m,.35,{v:.025,dl:.08,rv:.3}); },
 jyHeat:(a,m)=>{ nz(.55,{v:.09,f:500*m,to:2600,q:.6}); vox(110*m,.6,{w:'sawtooth',v:.04,to:220,lp:900}); vox(440*m,.5,{v:.02,dl:.2,rv:.3}); },
 jyDesp:(a,m)=>{ vox(58*m,1,{w:'sine',v:.08,to:44,rv:.5}); vox(466*m,.9,{v:.018,det:30,rv:.5,dl:.1}); },
 jyShatter:(a,m)=>{ [2093,2637,3136,4186].forEach((f,i)=>vox(f*m,.9,{v:.03,dl:i*.035,rv:.5,fm:[3.01,.3]})); nz(.35,{v:.09,f:6500,q:.7}); },
 jyEmber:(a,m)=>{ vox(1568*m,.6,{v:.018,rv:.6}); vox(2349*m,.5,{v:.012,dl:.12,rv:.6}); },
 jyReload:(a,m)=>{ vox(392*m,.3,{w:'triangle',v:.035,rv:.35}); vox(523*m,.35,{v:.025,dl:.12,rv:.35}); },
 jyResist:(a,m)=>{ vox(147*m,.5,{w:'sawtooth',v:.035,to:220,lp:1100}); vox(587*m,.4,{v:.02,dl:.1,rv:.4}); },
 /* 잔열 이야기(서장 ~ 종장). a = 갈래 · 세기. 사람 목소리는 말이 아닌 숨 · 신음 · 울음만 낸다. 소리가 비는 것(jyBreak · jyWordCut · jyTear 1 · jyRiftCut)은 bgmCut을 함께 부른다.
    서장 · 종장 대장간: jyCoal 숯 · jyFizzle 붙다 꺼짐 · jyTouch 손끝 치익 · jyFlint 부싯돌 · jyCoin 은화 주머니 · jyAnvil 모루 · jyBellows 풀무 · jyCatch 숯에 불이 옮겨붙음 · jyChapter 장 카드 · jyGrey 잿빛이 걷힘
    걷기: jyStep 눈(좌우 번갈아) · jyStepStone 돌 · jyIbelStep 이벨 · jyStepLast 마지막 무거운 걸음 · jyWind 바람 2초 · jyMem / jyMemVivid 기억 줍기(a = 단원: 0 요르 · 1 미라 · 2 도른 · 3 페이 · 4 단장 · 5 이벨 · 그 밖 = 종만)
    2장 검집: jyParry 흘리기 · jyPull 당기기 · jyBlunt 퍽 · jyBonk 두 머리 · jyHilt 손잡이 · jyGrunt 보초 신음(a 0 맞음 · 1 밀림 · 2 쓰러짐 · 3 알아챔) · jyThud 쓰러짐 · jyTorch 횃불
    3장 갱도: jyHum 노인의 기도 한 토막 · jyDrip 물방울 · jyHush 쉿 · jyTremble 가쁜 숨(a = 0~1 크기) · jyCart 광차 · jyThreadDrop 실이 내려옴 · jyReach 균열이 뻗음 · jyRiftCut 균열이 자름(a = 무음 초) · jyBreak 검이 잘림
    4장 단원: jyRap · jyLunge · jySweep(미라) · jySnore · jyShield · jyShieldFall · jyPin(도른) · jyCry · jyHand · jyHeart(페이) · jyHeavy 대검 휘두름 · jyStage 잔열 단계(a 1~4)
    5장 단장: jyWord(a = 줄 번호 → 음 높이) · jyWordCut · jyWordTrue · jyTrueFlame · jyLayer
    6장 절망: jyIgnite(a 0 = 온전히 · 0~1 = 작게) · jyBurnGood · jyBurnLong · jyTear(a 0 예고 · 1 내림) · jySnip · jyRecoil · jyDrag · jyEmberFall(a = 단원 0~5) · jyStars 불티가 별로 · jyCall 「ㅡ용사여.」 · jyClose(곡도 끈다) · jyAsh · jyTear2(곡을 낮춘다) · 이어짐: jyMotif(a = 단원 0~5 · 그 사람 악기 세 음) · jyNorth(a 0 북극성 음 · 1 일그러짐 · 2 아주 작게) */
 jyCoal:(a,m)=>{ for(let i=0;i<7;i++) nz(.01+(i%3)*.006,{v:.05+(i*53%4)*.018,f:(2000+(i*1279)%4500)*m,q:2.2,dl:i*.07+(i*31%7)*.011}); nz(.5,{v:.03,f:220,q:.6,ft:'lowpass'}); },
 jyFizzle:(a,m)=>{ nz(.75,{v:.06,f:300*m,to:1500,q:.7,a:.6}); for(let i=0;i<8;i++) nz(.01,{v:.02+i*.007,f:2200+(i*977)%3500,q:2.5,dl:.1+i*.075}); vox(150*m,.7,{w:'sawtooth',v:.022,to:260,lp:600,lt:1400,a:.55}); vox(260*m,.35,{w:'triangle',v:.03,to:90,dl:.72,lp:900}); nz(.3,{v:.025,f:900,to:250,q:.7,dl:.72}); },
 jyTouch:(a,m)=>{ nz(.2,{v:.07,f:5200*m,to:3600,q:.9,ft:'highpass'}); nz(.05,{v:.04,f:2600,q:2}); },
 jyFlint:(a,m)=>{ nz(.018,{v:.3,f:5800*m,q:2}); vox(3300*m,.05,{v:.04,to:2600}); for(let i=0;i<3;i++) nz(.006,{v:.1,f:7000,q:4,dl:.02+i*.03}); },
 jyCoin:(a,m)=>{ [[3520,0],[4186,.05],[3136,.11],[3951,.16],[3322,.24]].forEach(([f,d],i)=>vox(f*m,.25-i*.02,{v:.022,fm:[2.37,.5],dl:d+(i%2)*.01})); nz(.3,{v:.03,f:6000,q:1.5}); nz(.06,{v:.04,f:900,q:1.2,dl:.02}); },
 jyStep:(a,m)=>{ const k=(sndN.jyStep|0)%2; nz(.09,{v:.14,f:(k?1500:1250)*m,to:700,q:1.2}); nz(.05,{v:.1,f:3600*m,q:2.5,dl:.02}); nz(.06,{v:.07,f:5200,q:3,dl:.045}); },
 jyStepStone:(a,m)=>{ nz(.04,{v:.108,f:900*m,q:2}); vox(140*m,.05,{w:'triangle',v:.072,to:90}); },
 jyIbelStep:(a,m)=>{ nz(.06,{v:.112,f:1900*m,to:900,q:1.5}); nz(.035,{v:.062,f:4800,q:3,dl:.03}); },
 jyStepLast:(a,m)=>{ nz(.3,{v:.16,f:240*m,to:90,q:.5,ft:'lowpass'}); vox(66*m,.3,{v:.16,to:40}); nz(.12,{v:.04,f:1300,q:1,dl:.03}); },
 jyWind:(a,m)=>{ nz(2,{v:.08,f:420*m,to:1300*m,q:.8,a:.8}); nz(1.7,{v:.035,f:1500*m,to:2500*m,q:6,a:.8,dl:.2}); },
 jyMem:(a,m)=>{ vox(659*m,1.1,{v:.035,fm:[3.5,.6],lp:1800,rv:.4}); jsMember(a,m,.18,.7); },
 jyMemVivid:(a,m)=>{ vox(659*m,1.1,{v:.035,fm:[3.5,.6],lp:1800,rv:.4}); jsMember(a,m,.18,.75); sndSeq([88,93,100],.07,.4,{v:.022,fm:[3.5,.4],rv:.5,dl:.32},m); nz(.5,{v:.03,f:7000,to:9500,q:.8,dl:.3}); },
 jyParry:(a,m)=>{ nz(.025,{v:.216,f:1100*m,q:2}); nz(.28,{v:.162,f:3200*m,to:1500,q:4,a:.01}); vox(2350*m,.32,{v:.036,fm:[1.73,.6],lp:5000}); nz(.04,{v:.072,f:600,q:1.5,dl:.22}); },
 jyPull:(a,m)=>nz(.16,{v:.18,f:600*m,to:2600,q:1.1}),
 jyBlunt:(a,m)=>{ nz(.035,{v:.17,f:900*m,q:1.4}); vox(170*m,.09,{w:'triangle',v:.12,to:80}); nz(.12,{v:.08,f:300,q:.7,ft:'lowpass',dl:.005}); },
 jyBonk:(a,m)=>{ nz(.035,{v:.15,f:1000*m,q:1.4}); vox(190*m,.08,{w:'triangle',v:.1,to:95}); nz(.035,{v:.15,f:780*m,q:1.4,dl:.045}); vox(150*m,.1,{w:'triangle',v:.11,to:70,dl:.045}); nz(.15,{v:.07,f:280,q:.7,ft:'lowpass',dl:.02}); },
 jyHilt:(a,m)=>{ for(let i=0;i<5;i++) nz(.025,{v:.045,f:(700+(i*173)%500)*m,q:7,dl:i*.035}); nz(.012,{v:.135,f:4200*m,q:3,dl:.24}); vox(1800*m,.03,{w:'square',v:.018,lp:5000,dl:.24}); },
 jyHush:(a,m)=>{ nz(.55,{v:.06,f:4600*m,to:4000,q:1.3,a:.06}); nz(.9,{v:.025,f:1300,to:800,q:1,a:.1,dl:.5}); },
 jyTremble:(a,m)=>{ const k=Math.max(.2,Math.min(1,a==null?.6:+a)); [[0,1500,.32],[.36,1100,.4]].forEach(([d,f,l])=>nz(l,{v:.125*k,f:f*m,to:f*.8,q:1.1,a:l*.4,dl:d})); vox(220*m,.22,{w:'sawtooth',v:.015*k,lp:900,dl:.38}); },
 jyCart:(a,m)=>jsDo((o,t)=>{ const s=AC.createOscillator(),b=AC.createBiquadFilter(),g=AC.createGain(); s.type='square'; s.frequency.setValueAtTime(22*m,t); s.frequency.linearRampToValueAtTime(36*m,t+.4); s.frequency.linearRampToValueAtTime(26*m,t+.8); b.type='bandpass'; b.frequency.setValueAtTime(1100,t); b.frequency.linearRampToValueAtTime(1500,t+.4); b.frequency.linearRampToValueAtTime(950,t+.8); b.Q.value=7; s.connect(b); b.connect(g); g.connect(o); jmEnv(g,t,.12,.06,.55,.25); s.start(t); s.stop(t+.9); nz(.6,{v:.025,f:180,q:.6,ft:'lowpass'}); }),
 jyThreadDrop:(a,m)=>{ nz(.82,{v:.06,f:2400*m,to:1800,q:3,a:.78}); vox(82*m,.82,{v:.06,a:.78,to:70}); },
 jyBreak:(a,m)=>{ nz(.02,{v:.2,f:4400*m,q:1.5}); vox(2960*m,.03,{v:.03}); bgmCut(.15,1,.02); [3520,4699,2960,5274,3951].forEach((f,i)=>vox(f*m,.22,{v:.03-i*.003,fm:[1.37+i*.2,.6],dl:.2+i*.13+(i%2)*.04,rv:.3})); [1,2,3].forEach(i=>nz(.03,{v:.05,f:5600,q:3,dl:.18+i*.15})); nz(.2,{v:.05,f:500,q:.8,ft:'lowpass',dl:.2}); },
 jyRap:(a,m)=>{ nz(.03,{v:.3,f:2300*m,q:3}); vox(620*m,.05,{w:'triangle',v:.12,to:420}); },
 jyLunge:(a,m)=>{ nz(.22,{v:.16,f:1400*m,to:5200,q:1.3}); vox(300*m,.12,{v:.048,to:700}); },
 jySweep:(a,m)=>{ nz(.5,{v:.1,f:260*m,to:900,q:.8,a:.12}); vox(110*m,.35,{w:'triangle',v:.04,to:180,a:.1}); },
 jySnore:(a,m)=>jsDo((o,t)=>jmBreath(o,t,.09*m,0)),
 jyShield:(a,m)=>{ nz(.3,{v:.18,f:230*m,to:80,q:.5,ft:'lowpass'}); vox(78*m,.3,{v:.18,to:45}); vox(410*m,.9,{v:.03,fm:[1.41,1.2],rv:.3,dl:.01}); },
 jyShieldFall:(a,m)=>{ [0,.16,.27,.34].forEach((d,i)=>{ vox((520-i*40)*m,.5,{v:.035-i*.006,fm:[1.41,1],dl:d}); nz(.05,{v:.09-i*.015,f:1500,q:1.2,dl:d}); }); nz(.35,{v:.15,f:200,to:80,q:.5,ft:'lowpass',dl:.42}); vox(70*m,.3,{v:.12,to:42,dl:.42}); },
 jyPin:(a,m)=>{ nz(.4,{v:.2,f:200*m,to:60,q:.5,ft:'lowpass'}); vox(55*m,.45,{v:.2,to:32}); jsVoice('choke',m,.12); },
 jyCry:(a,m)=>{ jsVoice('sob',m); jsVoice('sob2',m,.48); nz(.25,{v:.018,f:1800,q:1,dl:.42}); },
 jyHand:(a,m)=>{ nz(1.2,{v:.06,f:5200*m,to:4200,q:.8,ft:'highpass',a:.1}); for(let i=0;i<10;i++) nz(.008,{v:.04,f:3000+(i*1471)%4500,q:3,dl:.05+i*.1+(i*17%5)*.012}); },
 jyHeart:(a,m)=>{ vox(62*m,.18,{w:'sine',v:.22,to:42}); vox(56*m,.16,{w:'sine',v:.14,to:40,dl:.24}); },
 jyWord:(a,m)=>{ const f=mf([76,79,81,83,84,86,88,91][((a|0)%8+8)%8])*m; vox(f,.55,{v:.04,fm:[3.5,.5],lp:2600,rv:.3}); vox(f*2,.2,{v:.01,dl:.01}); },
 jyWordCut:(a,m)=>{ nz(.015,{v:.24,f:4400*m,q:1.6}); bgmCut(.08,1,.015); vox(1980*m,.06,{v:.032,dl:.1}); },
 jyWordTrue:(a,m)=>{ sndSeq([57,60,64],.16,.5,{w:'sawtooth',v:.04,lp:1600,lt:500,rv:.3},m); vox(110*m,1.4,{w:'sawtooth',v:.05,to:165,gt:1.1,lp:700,lt:1600,a:.3,dl:.45,det:12,rv:.3}); },
 jyTrueFlame:(a,m)=>{ nz(2.2,{v:.16,f:160*m,to:900,q:.5,a:.4,rv:.3}); nz(1.8,{v:.1,f:800*m,to:9000,q:.7,a:.9,dl:.15}); vox(49*m,2.2,{w:'sawtooth',v:.08,lp:220,lt:1200,a:.5,det:18}); vox(98*m,2,{w:'sawtooth',v:.04,lp:400,lt:1800,a:.6,det:-14,dl:.1}); for(let i=0;i<10;i++) nz(.015,{v:.06,f:2200+(i*877)%4800,q:2.5,dl:.3+i*.15+(i*29%7)*.02}); [57,64,69,73].forEach((x,i)=>vox(mf(x)*m,1.5,{w:'triangle',v:.025,dl:.6+i*.08,rv:.4,a:.1})); },
 jyLayer:(a,m)=>nz(.26,{v:.06,f:4800*m,to:3800,q:.9,ft:'highpass'}),
 jyIgnite:(a,m)=>{ const k=a==null||a===0?1:Math.max(.25,Math.min(1,+a)); nz(1.8*k,{v:.12*k,f:5200*m,to:320,q:.6,a:.9*k}); vox(55*m,1.8*k,{w:'sawtooth',v:.06*k,to:110,lp:300,lt:1400,a:.9*k,det:14}); for(let i=0;i<Math.round(8*k);i++) nz(.012,{v:.05*k,f:2400+(i*1301)%4200,q:2.5,dl:.15+i*.16}); vox(220*m,.9,{w:'triangle',v:.03*k,dl:1.5*k,a:.05,rv:.35}); },
 jyStage:(a,m)=>{ const g=Math.max(1,Math.min(4,a|0)),k=1+g*.45;
  nz(.05,{v:.09*k,f:1800*m,q:1}); nz(.35+g*.15,{v:.07*k,f:380*m,to:1500+g*500,q:.6,a:.05}); vox(90*m,.4+g*.12,{w:'sawtooth',v:.03*k,to:140+g*20,lp:500+g*200,a:.05});
  for(let i=0;i<2+g*2;i++) nz(.012,{v:.05+g*.01,f:2400+(i*1301)%4200,q:2.5,dl:.08+i*.06+(i*41%5)*.01});
  if(g>=3) nz(.6,{v:.05,f:5200,to:3000,q:.9,ft:'highpass',dl:.1}); if(g>=2) vox(mf(52+g*5)*m,.7,{v:.018,dl:.15,rv:.35}); },
 jyBurnGood:(a,m)=>{ nz(.6,{v:.11,f:900*m,to:7000,q:.8,a:.04}); vox(mf(81)*m,.5,{v:.035,dl:.05,rv:.4,fm:[2,.4]}); vox(mf(85)*m,.5,{v:.03,dl:.12,rv:.4}); vox(mf(88)*m,.6,{v:.022,dl:.19,rv:.45}); for(let i=0;i<5;i++) nz(.01,{v:.05,f:5000+i*600,q:3,dl:.1+i*.08}); nz(.3,{v:.04,f:600,to:300,q:.7,ft:'lowpass',dl:.55}); },
 jyBurnLong:(a,m)=>{ nz(3.6,{v:.07,f:220*m,to:140,q:.6,ft:'lowpass',a:.8}); vox(73.4*m,3.4,{w:'triangle',v:.05,a:1,to:65}); vox(110*m,3,{w:'sawtooth',v:.012,lp:260,a:1.1,dl:.2}); for(let i=0;i<16;i++) nz(.014,{v:.03+(i%3)*.008,f:1500+(i*733)%2600,q:2.5,dl:.3+i*.2+(i*23%7)*.03}); },
 jyTear:(a,m)=>{ if(a){ bgmCut(.12,1); nz(.05,{v:.2,f:2500*m,q:.8,dl:.13}); vox(70*m,.4,{v:.18,to:38,dl:.13}); nz(.25,{v:.06,f:6000,to:2000,q:1.5,dl:.15}); vox(1760*m,.05,{w:'square',v:.02,lp:6000,dl:.13}); return; }
  vox(1200*m,1.45,{w:'sawtooth',v:.022,to:2600*m,gt:1.4,lp:4000,a:1.2,det:30}); vox(1800*m,1.45,{v:.02,to:3900*m,gt:1.4,a:1.2,fm:[1.41,.4]}); nz(1.45,{v:.04,f:2000,to:7000,q:5,a:1.3}); },
 jySnip:(a,m)=>{ nz(.03,{v:.112,f:6200*m,q:2.5}); vox(3400*m,.03,{v:.024}); nz(.02,{v:.08,f:7400*m,q:3,dl:.05}); },
 jyRecoil:(a,m)=>{ vox(300*m,1.3,{v:.05,to:80,fm:[1.41,1.5],a:.02}); vox(150*m,1.3,{w:'sawtooth',v:.03,to:45,lp:500,lt:150}); nz(1,{v:.05,f:700,to:150,q:.8}); },
 jyDrag:(a,m)=>{ for(let i=0;i<18;i++) nz(.05+(i%3)*.02,{v:.064+(i*7%4)*.012,f:(1500+(i*389)%1100)*m,q:5,dl:i*.07+(i*13%5)*.01}); nz(1.4,{v:.064,f:180,q:.7,ft:'lowpass'}); vox(95*m,1.3,{w:'sawtooth',v:.019,lp:400,fm:[.13,.4]}); },
 jyEmberFall:(a,m)=>{ jsMember(a,m,0,1); nz(.5,{v:.02,f:6500,to:8500,q:.8}); },
 jyCall:(a,m)=>{ vox(mf(88)*m,4,{v:.06,a:.02,rv:.95,fm:[3.5,.25]}); vox(mf(76)*m,4,{v:.03,a:.3,rv:.95}); vox(mf(100)*m,3,{v:.01,dl:.2,a:.5,rv:.95}); },
 jyClose:(a,m)=>{ nz(.6,{v:.2,f:160*m,to:50,q:.5,ft:'lowpass'}); vox(44*m,1.2,{v:.22,to:30}); try{ bgmStop(); }catch(x){} },
 jyAsh:(a,m)=>{ nz(1.3,{v:.06,f:4200*m,to:2600,q:.7,a:.3}); for(let i=0;i<14;i++) nz(.008,{v:.03,f:3000+(i*1031)%5000,q:3,dl:.1+i*.08+(i*19%5)*.01}); nz(.4,{v:.04,f:500,q:.8,ft:'lowpass',dl:.9}); },
 jyTear2:(a,m)=>{ bgmDuck(.15,2.4); vox(1320*m,.14,{v:.18,to:2300*m,gt:.06,rv:1.2}); vox(2700*m,.06,{v:.04,dl:.012,rv:1.2}); nz(.03,{v:.06,f:5000,q:2}); },
 jyChapter:(a,m)=>{ vox(220*m,1.6,{w:'sawtooth',v:.045,lp:1700,lt:350,rv:.35}); vox(110*m,2.2,{v:.035,fm:[3.5,.5],rv:.4}); },
 jyGrey:(a,m)=>nz(.012,{v:.15,f:(2500+((sndN.jyGrey|0)*1171)%2500)*m,q:2.5}),
 /* 잔열 이야기에 더 쓰는 것: 대장간 · 굴 · 균열 · 끝 */
 jyAnvil:(a,m)=>{ nz(.025,{v:.2,f:3000*m,q:1.2}); vox(118*m,.08,{w:'triangle',v:.12,to:70}); vox(1320*m,1.1,{v:.06,fm:[2.76,1.6],rv:.25}); vox(2510*m,.7,{v:.035,fm:[1.41,.8]}); vox(3690*m,.35,{v:.02}); },
 jyBellows:(a,m)=>{ nz(.55,{v:.09,f:300*m,to:900,q:.7,a:.25}); nz(.45,{v:.05,f:1200*m,to:2400,q:.9,a:.2,dl:.05}); nz(.8,{v:.06,f:180,to:120,q:.6,ft:'lowpass',a:.3,dl:.3}); for(let i=0;i<5;i++) nz(.012,{v:.05+i%2*.03,f:2600+(i*977)%3000,q:2.5,dl:.35+i*.09+(i*37%5)*.012}); },
 jyTorch:(a,m)=>{ nz(.35,{v:.09,f:500*m,to:1600,q:.6,a:.04}); for(let i=0;i<6;i++) nz(.08,{v:.04,f:(320+(i*211)%400)*m,q:.8,ft:'lowpass',dl:.25+i*.11}); nz(.9,{v:.03,f:240,q:.5,ft:'lowpass',dl:.2}); },
 jyDrip:(a,m)=>{ const f=[1480,1760,1320,1975][(sndN.jyDrip|0)%4]*m; vox(f,.09,{v:.05,to:f*1.7,gt:.05,rv:.6}); vox(f*2.1,.05,{v:.012,dl:.01,rv:.6}); },
 jyHum:(a,m)=>jsChant(+a||0,m),
 jyGrunt:(a,m)=>jsVoice(['hit','push','fall','alert'][((a|0)%4+4)%4],m),
 jyThud:(a,m)=>{ nz(.28,{v:.2,f:260*m,to:90,q:.5,ft:'lowpass'}); vox(62*m,.3,{v:.2,to:38}); nz(.4,{v:.06,f:1800,to:600,q:.8,dl:.04}); },
 jyHeavy:(a,m)=>{ nz(.24,{v:.12,f:500*m,to:2200,q:.8}); vox(90*m,.22,{w:'triangle',v:.1,to:55,dl:.05}); },
 jyReach:(a,m)=>{ vox(65.4*m,1.2,{w:'sawtooth',v:.05,lp:300,lt:2400,a:.9,det:25}); vox(988*m,1.1,{v:.022,a:.8,det:40,fm:[1.06,.4]}); vox(1047*m,1.1,{v:.022,a:.8}); nz(1.15,{v:.07,f:400,to:7000,q:.7,a:1}); },
 jyRiftCut:(a,m)=>{ nz(.018,{v:.24,f:5200*m,q:1.4}); vox(1760*m,.03,{w:'square',v:.05,lp:6000}); vox(55,.12,{v:.18,to:30}); bgmCut(a>0?+a:.7,0,.01); },
 /* 단원의 짧은 가락(4장 마지막 · 6장 불티가 건너올 때 그 사람 차례로): 그 사람의 악기로 세 음 · 한 마디 안에 울리고 빠진다. a = 단원 0~5 */
 jyMotif:(a,m)=>{ const P=[[0,3,7],[0,0,0],[0,5],[0,-3,-5],[0,4,7],[0,2]][((a|0)%6+6)%6]; P.forEach((s,i)=>jsMember(a,m*Math.pow(2,s/12),i*.42,1-i*.18)); },
 /* 북극성의 음(E6) 하나: a 0 또렷이(서장 · 부름) · 1 반음 아래로 일그러짐(균열이 처음 보일 때) · 2 아주 작게(무릎 위에서 본 별 · 에필로그 끝) */
 jyNorth:(a,m)=>{ const k=(a|0)%3, f=mf(k===1?87:88)*m; vox(f,k===2?2.6:3.4,{v:k===2?.02:.045,a:.03,rv:.95,fm:[3.5,.25],det:k===1?24:0}); if(k===1) vox(mf(63)*m,2.4,{w:'sawtooth',v:.012,lp:500,a:.4,det:-18,rv:.6}); else vox(mf(76)*m,2.4,{v:k===2?.008:.018,a:.4,rv:.95}); },
 jyStars:(a,m)=>{ const n=4+((a|0)%3); for(let i=0;i<n;i++) vox(mf([81,85,88,90,93,97,100][i])*m,.9,{v:.024,dl:i*.12,rv:.6,fm:[3.5,.35]}); nz(.9,{v:.025,f:6500,to:9000,q:.7,a:.3,rv:.5}); },
 jyCatch:(a,m)=>{ nz(.45,{v:.12,f:200*m,to:700,q:.6,a:.12}); vox(55*m,.9,{w:'triangle',v:.06,a:.15,to:110}); for(let i=0;i<12;i++) nz(.012,{v:.03+i*.004,f:2000+(i*1543)%4500,q:2.4,dl:.25+i*.13+(i*29%5)*.02}); nz(1.6,{v:.04,f:300,to:600,q:.6,ft:'lowpass',a:.6,dl:.3}); [57,61,64].forEach((x,i)=>vox(mf(x)*m,1.6,{w:'triangle',v:.02,dl:.5+i*.1,a:.3,rv:.4})); }
};
function sfx(k,a){ if(benching||(typeof BOOTQ!=='undefined'&&BOOTQ.auto)) return; const t=performance.now(); if(lastS[k]&&t-lastS[k]<55) return; if((k==='toast'||k==='open'||k==='close')&&t-sndLast<150) return; lastS[k]=t; if(k!=='ui'&&k!=='tab') sndLast=t;
  const f=SFX[k]; if(!f||!AC||muted) return; try{ f(a,sndVar(k)); }catch(x){} }
/* 효과음 하나를 왼쪽(-1) ~ 오른쪽(1)으로 나눠 낸다. 잔향은 가운데로 남으니 나눌 소리에는 잔향을 넣지 않는다 */
function sfxPan(k,a,p){ if(!AC||muted||typeof AC.createStereoPanner!=='function'){ sfx(k,a); return; } const b=SB||sndBus(); if(!b){ sfx(k,a); return; } let n=null;
  try{ n=AC.createStereoPanner(); n.pan.value=Math.max(-1,Math.min(1,+p||0)); n.connect(b.fx); sndPanN=n; sfx(k,a); }catch(x){} finally{ sndPanN=null; } if(n) setTimeout(()=>{ try{ n.disconnect(); }catch(x){} },2500); }
/* 음악(r2 · r3): 곡 표 TRK. 곡마다 빠르기 · 화음 여덟 마디 · 가락 · 악기 꼴(st)이 다르다.
   메뉴 = journey · dawn, 대전 = clash, 레이드 = dread, 등반 = ascent, 나락 = abyss(문지기가 나오면 abyssboss), 전사의 무덤 = tomb(전투 중 tombfight), 잔열 = jycave(이야기) · jyfight(요르와의 전투),
   잔열 이야기 곡(마디 그리기 bar · 겹 lay · 아래 「잔열 음악 · 소리 장치」): jyForge 서장 · 액자 · 종장 끝(서장은 {base:0,pad:.35}) · jyStar 액자 북극성 · jySnow 1장 설원(겹 yor · mira · dorn · fei = 단원 이야기) ·
     jyGate 2장 검집 전투(겹 beat를 0으로 = 박이 멈춤) · jyPrayer 2장 끝 · 3장 기도(bgmPan · bgmTone으로 자리와 거리) · jyCut 3장 도망 · 6장 첫 컷(빈 박에 효과음도 빈다) ·
     jyMira · jyDorn · jyFei(오른쪽만) 4장 단원(jyYor = 피리가 이끄는 요르 판) · jyDanjang 5장(겹 yor → mira → dorn → fei → chief를 말이 닿을 때마다) · jyFlame 5장 진짜 불꽃 ·
     jyFinal 6장(겹 desp · forge · company(yor · mira · dorn · fei · chief) · star) · jyEnd 종장 길 · jyCredits 크레디트(약 87초),
   뽑기 탭 = gacha, 함께 탭 = lobby, 유희 결투 = duel.
   st: pad 화음 크기(padw 'str'이면 두 겹 현악) · arp [악기, 크기, 한 마디 음 수] · bass [악기, 박 자리들](walk 1이면 화음을 걸어 다닌다) · lead [악기, 크기]
       악기 = 파형 이름 또는 'bell'(종) · 'pluck'(뜯는 줄) · 'fm'(금속 빛 리드) · drum 0 없음 · 1 가볍게 · 2 킥 · 스네어 · 하이햇 · 3 북 · 4 큰북 · 5 스윙 · 6 부드럽게
       rv 잔향 양(없으면 .18). 여덟째 · 열여섯째 마디에는 북 채움이 들어간다.
   잡음은 따로 만든 버퍼(bgmNz)를 쓴다: 셈 난수(Math.random)를 건드리지 않는다. */
let bgm=null,bgmOff=false,bgmCur='journey';
const TRK={
 journey:{name:'여정의 시작',bpm:84,st:{pad:.035,arp:['triangle',.04,8],bass:['sine',[0,2,2.5]],lead:['sine',.07],drum:1},ch:[[62,65,69],[62,65,69],[58,62,65],[58,62,65],[53,57,60],[53,57,60],[60,64,67],[57,61,64]],
  mel:[[[0,74,2],[2,69,2]],[[0,72,1],[1,74,1],[2,77,2]],[[0,70,2],[2,74,1],[3,77,1]],[[0,74,3],[3,72,1]],[[0,69,1.5],[1.5,72,.5],[2,74,2]],[[0,77,1],[1,76,1],[2,74,1],[3,72,1]],[[0,76,1.5],[1.5,74,.5],[2,72,1],[3,67,1]],[[0,69,2],[2,73,1],[3,76,1]]]},
 dawn:{name:'새벽의 등불',bpm:72,st:{pad:.03,arp:['sine',.05,8],bass:['sine',[0,2]],lead:['triangle',.06],drum:0},ch:[[60,64,67],[57,60,64],[53,57,60],[55,59,62],[60,64,67],[52,55,59],[53,57,60],[55,59,62]],
  mel:[[[0,76,1],[1,79,1],[2,84,2]],[[0,81,1.5],[1.5,79,.5],[2,76,2]],[[0,77,1],[1,81,1],[2,84,1],[3,81,1]],[[0,79,2],[2,74,2]],[[0,76,1],[1,79,1],[2,88,2]],[[0,86,1.5],[1.5,83,.5],[2,79,2]],[[0,81,1],[1,84,1],[2,81,1],[3,77,1]],[[0,79,1],[1,74,1],[2,79,2]]]},
 clash:{name:'맞부딪는 칼',bpm:132,st:{pad:0,arp:['square',.022,16],bass:['sawtooth',[0,.5,1,1.5,2,2.5,3,3.5]],lead:['square',.045],drum:2},ch:[[57,60,64],[53,57,60],[60,64,67],[55,59,62],[57,60,64],[53,57,60],[50,53,57],[52,56,59]],
  mel:[[[0,81,.5],[.5,84,.5],[1,88,1],[2,86,.5],[2.5,84,.5],[3,81,1]],[[0,84,1],[1,81,.5],[1.5,77,.5],[2,81,2]],[[0,79,.5],[.5,84,.5],[1,88,1],[2,91,1],[3,88,1]],[[0,86,1.5],[1.5,83,.5],[2,79,2]],[[0,81,.5],[.5,84,.5],[1,88,1],[2,93,1],[3,91,1]],[[0,89,1],[1,84,.5],[1.5,81,.5],[2,84,2]],[[0,86,.5],[.5,89,.5],[1,93,1],[2,89,.5],[2.5,86,.5],[3,81,1]],[[0,83,1],[1,88,1],[2,92,1],[3,88,1]]]},
 dread:{name:'잊힌 것의 그림자',bpm:100,st:{pad:.04,arp:['sawtooth',.012,8],bass:['sawtooth',[0,.75,1.5,2,2.75,3.5]],lead:['sawtooth',.035],drum:3},ch:[[52,55,59],[48,52,55],[52,55,59],[50,54,57],[52,55,59],[53,57,60],[57,60,64],[47,51,54]],
  mel:[[[0,64,2],[2,67,1],[3,71,1]],[[0,72,3],[3,71,1]],[[0,64,2],[2,67,1],[3,71,1]],[[0,69,2],[2,66,2]],[[0,76,1.5],[1.5,74,.5],[2,71,2]],[[0,72,2],[2,69,1],[3,65,1]],[[0,69,1],[1,72,1],[2,76,2]],[[0,75,2],[2,71,1],[3,66,1]]]},
 abyss:{name:'떨어지는 나락',bpm:96,st:{pad:.03,arp:['triangle',.035,8],bass:['sine',[0,1.5,2,3.5]],lead:['sine',.05],drum:1},ch:[[60,63,67],[56,60,63],[53,56,60],[55,59,62],[60,63,67],[51,55,58],[53,56,60],[55,59,62]],
  mel:[[[0,79,2]],[[1,75,1],[2,72,2]],[[0,77,2],[3,72,1]],[[0,74,3]],[[0,79,1],[1,82,1],[2,84,2]],[[0,82,2],[2,79,2]],[[0,80,1.5],[1.5,77,.5],[2,72,2]],[[0,71,2],[2,74,2]]]},
 tomb:{name:'이름 없는 묘역',bpm:72,st:{pad:.035,arp:['sine',.03,4],bass:['sine',[0,2]],lead:['triangle',.045]},ch:[[50,53,57],[46,50,53],[43,46,50],[45,49,52],[50,53,57],[48,52,55],[46,50,53],[45,49,52]],
  mel:[[[0,69,2],[2,65,2]],[[0,62,3],[3,65,1]],[[0,67,2],[2,70,2]],[[0,69,4]],[[0,74,1.5],[1.5,72,.5],[2,69,2]],[[0,67,2],[2,64,2]],[[0,65,1],[1,62,1],[2,58,2]],[[0,57,4]]]},
 ascent:{name:'탑을 오르는 자',bpm:110,st:{pad:.03,arp:['triangle',.035,8],bass:['triangle',[0,1,2,3]],lead:['triangle',.065],drum:2},ch:[[62,65,69],[58,62,65],[53,57,60],[60,64,67],[62,65,69],[58,62,65],[55,58,62],[57,61,64]],
  mel:[[[0,74,1],[1,77,1],[2,81,2]],[[0,82,1.5],[1.5,81,.5],[2,77,2]],[[0,81,1],[1,84,1],[2,89,2]],[[0,88,1],[1,84,1],[2,79,2]],[[0,86,1],[1,89,1],[2,93,2]],[[0,94,1.5],[1.5,93,.5],[2,89,2]],[[0,91,1],[1,86,1],[2,82,1],[3,79,1]],[[0,81,2],[2,85,1],[3,88,1]]]} };
TRK.gacha={name:'별무리의 부름',bpm:100,st:{pad:.03,padw:'str',arp:['bell',.022,8],bass:['triangle',[0,2,3]],lead:['bell',.05],drum:6,rv:.35},ch:[[62,66,69],[64,68,71],[59,62,66],[57,61,64],[62,66,69],[64,68,71],[55,59,62],[57,61,64]],
  mel:[[[0,78,1],[1,81,1],[2,86,2]],[[0,83,1.5],[1.5,80,.5],[2,76,2]],[[0,78,1],[1,81,1],[2,83,1],[3,86,1]],[[0,85,3],[3,81,1]],[[0,86,1],[1,88,1],[2,90,2]],[[0,88,1.5],[1.5,86,.5],[2,83,2]],[[0,86,1],[1,83,1],[2,79,1],[3,83,1]],[[0,81,2],[2,85,1],[3,88,1]]]};
TRK.duel={name:'카드 위의 결투',bpm:116,st:{pad:0,arp:['pluck',.03,4],bass:['triangle',[0,1,2,3]],walk:1,lead:['pluck',.07],drum:5,rv:.15},ch:[[57,60,64],[62,65,69],[55,59,62],[60,64,67],[53,57,60],[52,56,59],[57,60,64],[52,56,59]],
  mel:[[[0,76,.5],[.5,74,.5],[1,72,1],[2,69,1.5],[3.5,72,.5]],[[0,74,1],[1,77,.5],[1.5,76,.5],[2,74,2]],[[0,71,.5],[.5,74,.5],[1,79,1],[2,77,1],[3,74,1]],[[0,76,3],[3,79,1]],[[0,81,.5],[.5,79,.5],[1,77,1],[2,72,1],[3,69,1]],[[0,71,1],[1,74,1],[2,80,2]],[[0,81,1],[1,76,.5],[1.5,72,.5],[2,69,2]],[[0,68,1],[1,71,1],[2,76,2]]]};
TRK.abyssboss={name:'나락의 문지기',bpm:150,st:{pad:.03,padw:'str',arp:['sawtooth',.014,16],bass:['sawtooth',[0,.5,1,1.5,2,2.5,3,3.5]],lead:['fm',.045],drum:4,rv:.2},ch:[[52,55,59],[53,57,60],[52,55,59],[50,53,57],[52,55,59],[53,57,60],[48,52,55],[47,50,53]],
  mel:[[[0,76,.5],[.5,77,.5],[1,76,1],[2,71,1],[3,74,1]],[[0,77,1.5],[1.5,76,.5],[2,72,2]],[[0,76,.5],[.5,79,.5],[1,83,1],[2,81,.5],[2.5,79,.5],[3,77,1]],[[0,74,2],[2,77,1],[3,81,1]],[[0,88,1],[1,89,1],[2,88,.5],[2.5,86,.5],[3,83,1]],[[0,84,1.5],[1.5,83,.5],[2,81,2]],[[0,79,1],[1,76,1],[2,72,1],[3,76,1]],[[0,77,1],[1,74,1],[2,71,2]]]};
TRK.tombfight={name:'무덤의 칼부림',bpm:124,st:{pad:.028,padw:'str',arp:['square',.016,8],bass:['sawtooth',[0,.75,1.5,2,2.75,3.5]],lead:['square',.04],drum:2,rv:.22},ch:[[50,53,57],[46,50,53],[48,52,55],[45,49,52],[50,53,57],[43,46,50],[45,49,52],[45,49,52]],
  mel:[[[0,74,.5],[.5,77,.5],[1,81,1],[2,79,.5],[2.5,77,.5],[3,74,1]],[[0,70,1],[1,74,1],[2,77,2]],[[0,76,.5],[.5,79,.5],[1,84,1],[2,82,1],[3,79,1]],[[0,81,3],[3,73,1]],[[0,74,.5],[.5,77,.5],[1,81,1],[2,86,1],[3,84,1]],[[0,82,1.5],[1.5,81,.5],[2,79,1],[3,77,1]],[[0,76,1],[1,73,1],[2,76,1],[3,79,1]],[[0,81,2],[2,73,2]]]};
/* 잔열: 굴(이야기 · 첫 화면) = jycave · 요르와의 전투 = jyfight */
TRK.jycave={name:'잔불이 남은 굴',bpm:60,st:{pad:.03,padw:'str',arp:['bell',.018,4],bass:['sine',[0]],lead:['triangle',.04],rv:.45},ch:[[50,53,57],[46,50,53],[48,51,55],[45,49,52],[50,53,57],[43,46,50],[46,50,53],[45,48,52]],
  mel:[[[0,69,3]],[[1,70,1],[2,69,2]],[[0,67,2],[2,63,2]],[[0,64,4]],[[0,74,2],[2,72,1],[3,70,1]],[[0,69,4]],[[0,65,2],[2,62,2]],[[0,61,4]]]};
TRK.jyfight={name:'실 끝의 활',bpm:118,st:{pad:.024,padw:'str',arp:['pluck',.03,8],bass:['sawtooth',[0,.75,1.5,2,2.75,3.5]],lead:['fm',.04],drum:3,rv:.25},ch:[[52,55,59],[53,57,60],[52,55,59],[50,53,57],[52,55,59],[53,57,60],[55,59,62],[53,56,59]],
  mel:[[[0,76,1],[1,77,.5],[1.5,76,.5],[2,71,2]],[[0,72,1.5],[1.5,71,.5],[2,69,2]],[[0,76,.5],[.5,79,.5],[1,83,1],[2,81,1],[3,77,1]],[[0,76,3],[3,74,1]],[[0,83,1],[1,84,.5],[1.5,83,.5],[2,79,2]],[[0,77,1.5],[1.5,76,.5],[2,72,2]],[[0,74,1],[1,77,1],[2,79,1],[3,83,1]],[[0,80,2],[2,77,1],[3,76,1]]]};
TRK.lobby={name:'함께 피운 모닥불',bpm:88,st:{pad:.022,arp:['pluck',.035,8],bass:['sine',[0,1.5,2,3]],walk:1,lead:['pluck',.065],drum:6,rv:.3},ch:[[55,59,62],[52,55,59],[48,52,55],[50,54,57],[55,59,62],[47,50,55],[48,52,55],[50,54,57]],
  mel:[[[0,71,1],[1,74,1],[2,79,2]],[[0,76,1.5],[1.5,74,.5],[2,71,2]],[[0,72,1],[1,76,1],[2,79,1],[3,76,1]],[[0,74,3],[3,78,1]],[[0,79,1],[1,81,1],[2,83,2]],[[0,81,1.5],[1.5,79,.5],[2,74,2]],[[0,76,1],[1,79,1],[2,84,1],[3,83,1]],[[0,81,2],[2,78,1],[3,74,1]]]};
/* ───── 잔열 음악 · 소리 장치(이야기 전체) ─────
   주제 셋(JYM · 모두 라 단조 / 라장조): 화로 forge(A3–C4–E4 · D4–C4 · 쉼 · A3–G3–A3 · 뜯는 줄 + 낮은 종 + 바닥음 A2) ·
   용병단 comp(E4–E4–G4–A4 · G4–E4–D4 · E4–A3 · 북 둘 · 단원마다 악기 하나: 요르 = 피리 jmPipe · 미라 = 북 jmFrame · 도른 = 낮은 현 jmBow · 페이 = 높은 종 jmBell · 단장 = 모두의 화음 · 이벨 = 망치의 쇠종 jmIron) ·
   절망 desp(C2 바닥 + B5 · C6 반음 부딪힘 · 낮은 쇠 울림. 마디 안 몇 박이 통째로 빈다: 고정 표 JYM.desp.gap). 겹치는 자리(jyFlame · jyFinal의 북극성 · jyCredits)에서는
   화로와 용병단이 라장조로 맞물린다(JYM.ns: 용병단이 쉬는 마디에 화로가, 화로가 쉬는 마디에 용병단이 노래한다).
   곡은 TRK의 한 칸에 마디 그리기 bar(t,n,bt,a)를 단다(n = 곡 안의 마디 · a = 튼 뒤로 센 마디 · len 마디 수). 곡 안의 소리는 겹(layer)마다 따로 모인다:
     bgmLayer(겹,크기 0~1.5,초) · bgmLayers({겹:크기},초) 또는 bgmLayers([겹…],[크기…],초): 곡을 다시 틀지 않고 겹을 더하거나 뺀다(곡의 lay = 처음 크기 · grp = 겹을 묶는 겹)
     bgmPlayL(곡,{겹:크기}): 처음 크기를 정해 튼다(같은 곡이면 겹만 옮긴다) · bgmTempo(bpm): 다음 마디부터 빠르기 · bgmPan(-1~1,초): 곡 전체 소리 자리(기도가 들리는 쪽) ·
     bgmTone(Hz,초): 곡을 먹먹하게(멀리서 들림 · 22000 = 그대로) · bgmCut(초,효과음도,늦춤): 칼로 자르듯 끊었다가 돌아온다(균열 · 「모든 소리가 비었다」) ·
     sndEar(왼쪽 크기 0~1,초): 음악 버스의 왼쪽 채널(왼쪽 귀를 잃은 뒤 0.2 · 되돌리기 1). 곡의 ear = 그 곡만 왼쪽 크기(jyFei = 0).
   악기: jmPipe 피리 · jmBell 종 · jmBox 오르골 · jmPluck 뜯는 줄 · jmBow 활 현 · jmIron 쇠종(망치 · 절망의 쇠 울림) · jmPad 따뜻한 화음 · jmStr 현 화음 · jmChoir 목소리(모음) · jmSub 낮은 울림 · jmGlass 맞울림 ·
   jmFrame 틀북 · jmKick · jmHeart 심장 · jmShk · jmCrunch 눈 밟는 박 · jmBreath 코 고는 숨 · jmWind 바람 · jmBand 잡음 띠 · jmCrackle 화로.
   잡음은 LCG 버퍼(jmNb), 흔들림은 정수 해시 jh: Math.random을 부르지 않는다. */
const jh=(a,b)=>{ let z=(Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x632be5ab,0xc2b2ae35))>>>0; z^=z>>>15; z=Math.imul(z,0x27d4eb2d)>>>0; z^=z>>>13; return (z>>>0)/4294967296; };
let jmNbB=null;
function jmNb(){ if(jmNbB&&jmNbB.sampleRate===AC.sampleRate) return jmNbB; const R=AC.sampleRate,n=R*2,b=AC.createBuffer(1,n,R),a=b.getChannelData(0); let z=77031; for(let i=0;i<n;i++){ z=(z*1664525+1013904223)>>>0; a[i]=z/2147483648-1; } return jmNbB=b; }
function jmNs(t,d,off){ const s=AC.createBufferSource(); s.buffer=jmNb(); s.loop=true; s.start(t,(off||0)%1.9); s.stop(t+d+.05); return s; }
function jmEnv(g,t,v,a,h,r){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+a); if(h>0) g.gain.setValueAtTime(v,t+a+h); g.gain.exponentialRampToValueAtTime(0.0001,t+a+Math.max(0,h)+r); return t+a+Math.max(0,h)+r; }
function jmOsc(ty,f,t,end,dst,det){ const o=AC.createOscillator(); o.type=ty; o.frequency.setValueAtTime(f,t); if(det) o.detune.value=det; o.connect(dst); o.start(t); o.stop(end+.05); return o; }
function jmNf(dst,t,d,v,ft,f,q,off){ const s=jmNs(t,d,off),fl=AC.createBiquadFilter(),g=AC.createGain(); fl.type=ft; fl.frequency.value=f; fl.Q.value=q||1; s.connect(fl); fl.connect(g); g.connect(dst); return [g,fl]; }
/* 피리(요르): 사인 + 숨소리, 늦게 걸리는 떨림 */
function jmPipe(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(),lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=Math.min(6000,f*5); lp.connect(g); g.connect(dst);
  const end=jmEnv(g,t,v,.05,Math.max(0,d-.12),.18),o=jmOsc('sine',f,t,end,lp),o2=AC.createOscillator(),g2=AC.createGain(); o2.type='triangle'; o2.frequency.value=f*2; g2.gain.value=.12; o2.connect(g2); g2.connect(lp); o2.start(t); o2.stop(end+.05);
  if(d>.35){ const l=AC.createOscillator(),lg=AC.createGain(); l.frequency.value=5.1; lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(f*.007,t+Math.min(d,.6)); l.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency); l.start(t); l.stop(end+.05); }
  const [ng]=jmNf(dst,t,.14,0,'bandpass',f*2.2,1.5,jh(m,t*7)*1.5); jmEnv(ng,t,v*.35,.01,0,.12); }
/* 종(페이): 어긋난 FM 배음, 길게 남는다 */
function jmBell(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(); g.connect(dst); const L=Math.max(1.4,d+.6),end=jmEnv(g,t,v,.003,0,L),o=jmOsc('sine',f,t,end,g),mo=AC.createOscillator(),mg=AC.createGain(); mo.frequency.value=f*3.5; mg.gain.setValueAtTime(f*1.6,t); mg.gain.exponentialRampToValueAtTime(f*.03,t+L*.7); mo.connect(mg); mg.connect(o.frequency); mo.start(t); mo.stop(end+.05);
  const g2=AC.createGain(); g2.connect(dst); jmEnv(g2,t,v*.3,.002,0,L*.5); jmOsc('sine',f*2.76,t,t+L*.5,g2); }
/* 쇠종(이벨의 망치 · 절망의 쇠 울림): 1.41배 FM, 둔탁하게 시작해 오래 운다 */
function jmIron(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(),lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.setValueAtTime(Math.min(7000,f*9),t); lp.frequency.exponentialRampToValueAtTime(Math.max(200,f*2),t+Math.max(.8,d)); lp.connect(g); g.connect(dst);
  const L=Math.max(1.2,d+.8),end=jmEnv(g,t,v,.002,0,L),o=jmOsc('sine',f,t,end,lp),mo=AC.createOscillator(),mg=AC.createGain(); mo.frequency.value=f*1.414; mg.gain.setValueAtTime(f*2.4,t); mg.gain.exponentialRampToValueAtTime(f*.1,t+L*.6); mo.connect(mg); mg.connect(o.frequency); mo.start(t); mo.stop(end+.05);
  const [ng]=jmNf(dst,t,.03,0,'bandpass',f*4,2,jh(m,t*3)); jmEnv(ng,t,v*.5,.001,0,.025); }
function jmBox(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(); g.connect(dst); const end=jmEnv(g,t,v,.002,0,Math.max(.9,Math.min(2,d+.5))); jmOsc('sine',f,t,end,g); const g2=AC.createGain(); g2.connect(dst); jmEnv(g2,t,v*.22,.001,0,.25); jmOsc('sine',f*4,t,t+.26,g2); const g3=AC.createGain(); g3.connect(dst); jmEnv(g3,t,v*.12,.001,0,.5); jmOsc('triangle',f*2,t,t+.5,g3); }
/* 뜯는 줄(울란 · 화로의 주제) */
function jmPluck(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(),fl=AC.createBiquadFilter(); fl.type='lowpass'; fl.Q.value=1.6; fl.frequency.setValueAtTime(Math.min(8000,f*7),t); fl.frequency.exponentialRampToValueAtTime(Math.max(120,f*1.3),t+.3); fl.connect(g); g.connect(dst);
  const end=jmEnv(g,t,v,.003,0,Math.min(1.4,d+.35)); jmOsc('sawtooth',f,t,end,fl); jmOsc('triangle',f*.5,t,end,fl); }
/* 활 현(도른): 두 겹 톱니, 천천히 올라온다 */
function jmBow(dst,m,t,d,v,att){ const f=mf(m),g=AC.createGain(),fl=AC.createBiquadFilter(); fl.type='lowpass'; fl.Q.value=.8; fl.frequency.setValueAtTime(Math.min(2600,f*3),t); fl.frequency.linearRampToValueAtTime(Math.min(3200,f*4.5),t+Math.min(d,.8)); fl.connect(g); g.connect(dst);
  const a=att||.09,end=jmEnv(g,t,v,a,Math.max(0,d-a-.05),.25),o1=jmOsc('sawtooth',f,t,end,fl,-6),o2=jmOsc('sawtooth',f,t,end,fl,6);
  if(d>.5){ const l=AC.createOscillator(),lg=AC.createGain(); l.frequency.value=4.8; lg.gain.setValueAtTime(0,t); lg.gain.linearRampToValueAtTime(f*.004,t+.5); l.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency); l.start(t); l.stop(end+.05); } }
function jmBowA(a){ return (d,m,t,dd,v)=>jmBow(d,m,t,dd,v,a); }
function jmPad(dst,ch,t,d,v){ for(const m of ch){ const g=AC.createGain(); g.connect(dst); const end=jmEnv(g,t,v,.6,Math.max(0,d-.6),.8); jmOsc('triangle',mf(m),t,end,g); const g2=AC.createGain(); g2.gain.value=.45; g2.connect(g); jmOsc('sine',mf(m+12)*1.002,t,end,g2); } }
function jmStr(dst,ch,t,d,v){ const fl=AC.createBiquadFilter(); fl.type='lowpass'; fl.Q.value=.6; fl.frequency.setValueAtTime(800,t); fl.frequency.linearRampToValueAtTime(1500,t+d*.5); fl.frequency.linearRampToValueAtTime(900,t+d); fl.connect(dst);
  for(const m of ch) for(const dt of [-9,9]){ const g=AC.createGain(); g.connect(fl); const end=jmEnv(g,t,v,.5,Math.max(0,d-.5),.6); jmOsc('sawtooth',mf(m),t,end,g,dt); } }
/* 목소리: 톱니 두 겹 → 모음 포먼트 셋 */
const JMV={a:[730,1090,2440],o:[500,850,2500],u:[330,700,2400],e:[530,1840,2480],m:[280,900,2200],i:[300,2200,2950]};
function jmChoir(dst,m,t,d,v,vw,det){ const f=mf(m),g=AC.createGain(); g.connect(dst); const F=JMV[vw]||JMV.o,end=jmEnv(g,t,v,.07,Math.max(0,d-.1),.2),src=AC.createGain();
  const o1=jmOsc('sawtooth',f,t,end,src,(det||0)-4),o2=jmOsc('sawtooth',f,t,end,src,(det||0)+5),l=AC.createOscillator(),lg=AC.createGain(); l.frequency.value=5.4; lg.gain.value=f*.006; l.connect(lg); lg.connect(o1.frequency); lg.connect(o2.frequency); l.start(t); l.stop(end+.05);
  F.forEach((x,i)=>{ const b=AC.createBiquadFilter(),bg=AC.createGain(); b.type='bandpass'; b.frequency.value=x; b.Q.value=i?9:6; bg.gain.value=[1,.55,.22][i]; src.connect(b); b.connect(bg); bg.connect(g); }); }
function jmSub(dst,m,t,d,v){ const g=AC.createGain(); g.connect(dst); const a=Math.min(1,d*.3),end=jmEnv(g,t,v,a,Math.max(0,d-a),Math.min(1.5,d*.4)); jmOsc('sine',mf(m),t,end,g); const g2=AC.createGain(); g2.gain.value=.25; g2.connect(g); jmOsc('triangle',mf(m+12),t,end,g2); }
function jmGlass(dst,m,t,d,v){ const f=mf(m),g=AC.createGain(); g.connect(dst); const end=jmEnv(g,t,v,Math.min(.8,d*.3),Math.max(0,d*.4),Math.min(1.5,d*.4)); jmOsc('sine',f,t,end,g); jmOsc('sine',f+4.3,t,end,g); }
function jmFrame(dst,t,v,p){ p=p||1; const g=AC.createGain(); g.connect(dst); jmEnv(g,t,v,.002,0,.32); const o=jmOsc('sine',170*p,t,t+.34,g); o.frequency.exponentialRampToValueAtTime(82*p,t+.14); const [ng]=jmNf(dst,t,.09,0,'bandpass',900*p,.9,jh(t*100,p*9)); jmEnv(ng,t,v*.45,.001,0,.08); }
function jmKick(dst,t,v,f0){ const g=AC.createGain(); g.connect(dst); jmEnv(g,t,v,.002,0,.26); const o=jmOsc('sine',f0||115,t,t+.28,g); o.frequency.exponentialRampToValueAtTime(40,t+.13); }
function jmHeart(dst,t,v){ for(const [dt,k] of [[0,1],[.24,.62]]){ const g=AC.createGain(),fl=AC.createBiquadFilter(); fl.type='lowpass'; fl.frequency.value=160; fl.connect(g); g.connect(dst); jmEnv(g,t+dt,v*k,.012,0,.22); jmOsc('sine',68,t+dt,t+dt+.26,fl).frequency.exponentialRampToValueAtTime(42,t+dt+.18); jmOsc('triangle',60,t+dt,t+dt+.24,fl).frequency.exponentialRampToValueAtTime(40,t+dt+.18); } }
function jmShk(dst,t,v){ const [g]=jmNf(dst,t,.07,0,'highpass',6500,.7,jh(t*31,3)); jmEnv(g,t,v,.008,0,.05); }
function jmCrunch(dst,t,v,k){ const [g,f]=jmNf(dst,t,.12,0,'bandpass',k?1500:1250,1.2,jh(t*13,k)); f.frequency.exponentialRampToValueAtTime(700,t+.1); jmEnv(g,t,v,.004,0,.09); const [g2]=jmNf(dst,t+.02,.06,0,'bandpass',3600,2.5,jh(t*17,k+2)); jmEnv(g2,t+.02,v*.6,.003,0,.05); }
/* 코 고는 숨(도른): 들숨은 0.9초 동안 걸걸하게 오르고, 날숨은 길게 빠진다 */
function jmBreath(dst,t,v,out){ const d=out?1.3:.9,[g,f]=jmNf(dst,t,d,0,'bandpass',out?420:260,out?1.2:3,jh(t*7,out?1:0)); f.frequency.linearRampToValueAtTime(out?220:520,t+d); g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v,t+d*(out?.25:.85)); g.gain.linearRampToValueAtTime(0.0001,t+d);
  if(!out){ const o=AC.createGain(),lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=300; lp.connect(o); o.gain.setValueAtTime(0,t); o.gain.linearRampToValueAtTime(v*.5,t+d*.85); o.gain.linearRampToValueAtTime(0,t+d); o.connect(dst); jmOsc('sawtooth',38,t,t+d,lp); } }
/* 바람 바닥: 고리 잡음을 거르개 자리를 천천히 옮기며 한 마디(+겹침)를 깐다 */
function jmWind(dst,t,d,v,sd,hi){ const s=jmNs(t,d+.9,jh(sd,1)*1.8),bp=AC.createBiquadFilter(),g=AC.createGain(); bp.type='bandpass'; bp.Q.value=.9; s.connect(bp); bp.connect(g); g.connect(dst);
  const base=hi||520; bp.frequency.setValueAtTime(base*(.7+jh(sd,2)*.6),t); for(let i=1;i<=4;i++) bp.frequency.linearRampToValueAtTime(base*(.55+jh(sd,i+3)*1.3),t+d*i/4);
  g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v*(.6+jh(sd,9)*.4),t+.9); g.gain.linearRampToValueAtTime(v*(.5+jh(sd,10)*.7),t+d*.55); g.gain.linearRampToValueAtTime(v*(.6+jh(sd+1,9)*.4),t+d); g.gain.linearRampToValueAtTime(0.0001,t+d+.9);
  const s2=jmNs(t,d+.9,jh(sd,11)*1.8),b2=AC.createBiquadFilter(),g2=AC.createGain(); b2.type='bandpass'; b2.Q.value=7; b2.frequency.setValueAtTime(base*1.8,t); b2.frequency.linearRampToValueAtTime(base*(1.5+jh(sd,12)),t+d*.5); b2.frequency.linearRampToValueAtTime(base*1.8,t+d+.9); s2.connect(b2); b2.connect(g2); g2.connect(dst);
  g2.gain.setValueAtTime(0.0001,t); g2.gain.linearRampToValueAtTime(v*.25*jh(sd,13),t+d*.5); g2.gain.linearRampToValueAtTime(0.0001,t+d+.9); }
/* 잡음 띠: 좁은 거르개를 한 마디 동안 쓸어 간다(절망 · 문 앞 전투의 바람 가르기) */
function jmBand(dst,t,d,v,f0,f1,q){ const [g,f]=jmNf(dst,t,d,0,'bandpass',f0,q||6,jh(t*11,f0|0)); f.frequency.exponentialRampToValueAtTime(f1,t+d); g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v,t+d*.6); g.gain.linearRampToValueAtTime(0.0001,t+d); }
function jmCrackle(dst,t,d,v,sd,k){ const s=jmNs(t,d+.6,jh(sd,5)*1.8),lp=AC.createBiquadFilter(),g=AC.createGain(); lp.type='lowpass'; lp.frequency.value=260; s.connect(lp); lp.connect(g); g.connect(dst);
  g.gain.setValueAtTime(0.0001,t); g.gain.linearRampToValueAtTime(v*.9,t+.5); g.gain.linearRampToValueAtTime(v*(.6+jh(sd,6)*.5),t+d*.5); g.gain.linearRampToValueAtTime(0.0001,t+d+.6);
  for(let i=0;i<(k||6);i++){ const tt=t+jh(sd,20+i)*d,[cg]=jmNf(dst,tt,.03,0,'bandpass',1800+jh(sd,60+i)*4200,2.5,jh(sd,40+i)*1.8); jmEnv(cg,tt,v*(1.2+jh(sd,80+i)*2.2),.0008,0,.012+jh(sd,90+i)*.02); } }
/* 겹 · 곡의 길: 겹 → (묶음 겹) → 박 잘림 k → 먹먹함 lp → 소리 자리 pn → (곡의 왼쪽 크기 ear) → 곡 크기 vol → bgm.g */
function jmLR(src,l){ src.channelCountMode='explicit'; src.channelCount=2; src.channelInterpretation='speakers'; const sp=AC.createChannelSplitter(2),mg=AC.createChannelMerger(2),gl=AC.createGain(),gr=AC.createGain(); gl.gain.value=l; src.connect(sp); sp.connect(gl,0); sp.connect(gr,1); gl.connect(mg,0,0); gr.connect(mg,0,1); return [mg,gl]; }
function jmK(){ if(!bgm.k){ const k=AC.createGain(),lp=AC.createBiquadFilter(),o=AC.createGain(); k.gain.value=1; lp.type='lowpass'; lp.frequency.value=BG.lp||22000; lp.Q.value=.5; o.gain.value=BG.vol||1; k.connect(lp); let x=lp;
    if(typeof AC.createStereoPanner==='function'){ const pn=AC.createStereoPanner(); pn.pan.value=bgm.pan0||0; x.connect(pn); x=pn; bgm.pn=pn; }
    if(BG.ear!=null){ x=jmLR(x,BG.ear)[0]; } x.connect(o); o.connect(bgm.g); bgm.k=k; bgm.lp=lp; } return bgm.k; }
function jmLv(k){ const b=bgm; if(b&&b.lv&&k in b.lv) return b.lv[k]; return (BG.lay&&k in BG.lay)?BG.lay[k]:1; }
function jmOn(k){ if(jmLv(k)<=.01) return false; const p=BG.grp&&BG.grp[k]; return !p||jmLv(p)>.01; }
function jmL(k){ const b=bgm; if(!b.L) b.L={}; if(b.L[k]) return b.L[k]; const g=AC.createGain(); g.gain.value=jmLv(k); let out=g;
  if(BG.pan&&BG.pan[k]&&typeof AC.createStereoPanner==='function'){ const p=AC.createStereoPanner(); p.pan.value=BG.pan[k]; g.connect(p); out=p; } out.connect(BG.grp&&BG.grp[k]?jmL(BG.grp[k]):jmK()); return b.L[k]=g; }
/* 박 잘림: t부터 d초 동안 곡을 비운다(앞뒤 4ms만 깎는다). 곡의 gapfx가 1이면 효과음 버스도 함께 */
function jmChop(t,d){ const gs=[jmK().gain]; if(BG.gapfx&&SB) gs.push(SB.fx.gain); for(const g of gs){ g.setValueAtTime(1,t); g.linearRampToValueAtTime(0,t+.004); g.setValueAtTime(0,t+Math.max(.01,d-.004)); g.linearRampToValueAtTime(1,t+d); } }
function jmGaps(t,i,bt,on){ if(!on) return; for(const b of JYM.desp.gap[i%8]) jmChop(t+b*bt,bt*(b%1?.5:1)); }
function jmMel(dst,fn,mel,t,bt,v,tr,dk){ if(!mel) return; for(const [b,m,d] of mel) fn(dst,m+(tr||0),t+b*bt,d*bt*(dk||.92),v); }
function jmBar(t,n){ BG.bar(t,n,60/(bgm.bpm||BG.bpm),bgm.bar|0); }
function bgmLayer(k,lv,sec){ if(!bgm||!AC||!BG.bar) return false; try{ lv=Math.max(0,Math.min(1.5,+lv||0)); if(!bgm.lv) bgm.lv={}; bgm.lv[k]=lv; const g=jmL(k).gain,t=AC.currentTime,s=Math.max(.02,sec==null?1:+sec||0); g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(lv,t+s); return true; }catch(x){ return false; } }
function bgmLayers(o,v,sec){ let r=false; if(Array.isArray(o)){ o.forEach((k,i)=>{ r=bgmLayer(k,Array.isArray(v)?v[i]:v,sec)||r; }); return r; } for(const k in o) r=bgmLayer(k,o[k],v)||r; return r; }
function bgmPlayL(id,o){ if(!TRK[id]) return; const same=bgm&&bgmCur===id; if(!same) bgmPlay(id); if(!bgm) return; if(same){ bgmLayers(o||{},1.5); return; } bgm.lv=Object.assign({},o||{}); if(bgm.L) for(const k in bgm.L) bgm.L[k].gain.setValueAtTime(jmLv(k),AC.currentTime); }
function bgmTempo(bpm){ if(bgm&&BG.bar) bgm.bpm=Math.max(30,Math.min(200,+bpm||BG.bpm)); }
function bgmPan(p,sec){ if(!bgm||!AC||!BG.bar) return; try{ p=Math.max(-1,Math.min(1,+p||0)); bgm.pan0=p; jmK(); if(!bgm.pn) return; const a=bgm.pn.pan,t=AC.currentTime; a.cancelScheduledValues(t); a.setValueAtTime(a.value,t); a.linearRampToValueAtTime(p,t+Math.max(.02,sec==null?.5:+sec||0)); }catch(x){} }
function bgmTone(hz,sec){ if(!bgm||!AC||!BG.bar) return; try{ jmK(); const a=bgm.lp.frequency,t=AC.currentTime; a.cancelScheduledValues(t); a.setValueAtTime(a.value,t); a.exponentialRampToValueAtTime(Math.max(80,Math.min(22000,+hz||22000)),t+Math.max(.02,sec==null?.8:+sec||0)); }catch(x){} }
function bgmCut(sec,fx,dl){ if(!AC||!SB) return; try{ const t=AC.currentTime+Math.max(0,+dl||0),s=Math.max(.05,+sec||.6); for(const g of fx?[SB.mu.gain,SB.fx.gain]:[SB.mu.gain]){ g.cancelScheduledValues(AC.currentTime); g.setValueAtTime(1,t); g.linearRampToValueAtTime(0,t+.005); g.setValueAtTime(0,t+s); g.linearRampToValueAtTime(1,t+s+.06); } }catch(x){} }
function sndEar(l,sec){ if(!AC) return; const b=SB||sndBus(); if(!b) return; try{ if(!b.earL){ b.mu.disconnect(); const [m,gl]=jmLR(b.mu,1); m.connect(b.C); b.earL=gl; } const g=b.earL.gain,t=AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.linearRampToValueAtTime(Math.max(0,Math.min(1,l==null?1:+l)),t+Math.max(.02,sec==null?.4:+sec||0)); }catch(x){} }
/* 주제 표. 화음은 세 음(미디 번호), 가락은 [박, 음, 길이]. jmMaj = 라장조로 데운다(C → C# · F → F# · G → G#) */
const jmMaj=m=>{ const p=((m%12)+12)%12; return m+(p===0||p===5||p===7?1:0); };
const jmMajM=mel=>mel.map(([b,m,d])=>[b,jmMaj(m),d]);
const JYM={
 /* 화로: Am | Dm | F(가락 쉼 · 줄이 대답 ans) | Am | Am | Dm | E | Am */
 forge:{ch:[[45,48,52],[50,53,57],[41,45,48],[45,48,52],[45,48,52],[50,53,57],[40,44,47],[45,48,52]],
  mel:[[[0,57,1],[1,60,1],[2,64,2]],[[0,62,1.5],[1.5,60,2.5]],[],[[0,57,1],[1,55,1],[2,57,2]],[[0,57,1],[1,60,1],[2,64,1],[3,67,1]],[[0,65,1.5],[1.5,64,.5],[2,62,2]],[[0,64,1],[1,62,1],[2,59,2]],[[0,57,4]]],
  ans:[[2,72],[2.5,69],[3,65],[3.5,64]]},
 /* 용병단: Am | G | Am | E(가락 쉼 · 북 둘) | Am | F | G | E */
 comp:{ch:[[45,48,52],[43,47,50],[45,48,52],[40,44,47],[45,48,52],[41,45,48],[43,47,50],[40,44,47]],
  mel:[[[0,64,1],[1,64,.5],[1.5,67,.5],[2,69,2]],[[0,67,1],[1,64,1],[2,62,2]],[[0,64,2],[2,57,2]],[],[[0,64,1],[1,64,.5],[1.5,67,.5],[2,69,1],[3,72,1]],[[0,72,1],[1,69,1],[2,65,2]],[[0,67,1],[1,71,1],[2,74,1],[3,71,1]],[[0,68,2],[2,64,1],[3,59,1]]]},
 /* 절망: C2 바닥 · B5 / C6. 낮은 쇠 울림 가락(네 마디) · 비는 박(여덟 마디 고정 표: 박 자리, .5 자리는 반 박만) */
 desp:{ch:[[48,51,55],[49,53,56],[48,51,55],[47,50,53]],
  mel:[[[0,48,2],[2,49,2]],[[0,53,1.5],[1.5,49,.5],[2,48,2]],[[0,46,2],[2,49,1],[3,53,1]],[[0,54,3],[3,48,1]]],
  gap:[[],[3],[1.5],[2,3],[],[1,3],[.5,2.5],[2,3]]},
 /* 겹침(라장조): A | D | F#m | A | A | D | E | A. 용병단 가락은 화로가 쉬는 셋째 마디에 노래하고 넷째 마디를 화로에 비켜 준다 */
 ns:{ch:[[45,49,52],[50,54,57],[42,45,49],[45,49,52],[45,49,52],[50,54,57],[40,44,47],[45,49,52]],
  comp:[[[0,64,1],[1,64,.5],[1.5,68,.5],[2,69,2]],[[0,66,1],[1,64,1],[2,69,2]],[[0,64,2],[2,61,2]],[],[[0,64,1],[1,64,.5],[1.5,68,.5],[2,69,1],[3,73,1]],[[0,74,1],[1,69,1],[2,66,2]],[[0,68,1],[1,71,1],[2,76,1],[3,71,1]],[[0,73,2],[2,69,2]]]},
 /* 최종전(균열이 이기는 동안): 화로의 화음(일곱째 마디는 E5)에 용병단 가락을 얹는다 */
 fin:{ch:[[45,48,52],[50,53,57],[41,45,48],[45,48,52],[45,48,52],[50,53,57],[40,47,52],[45,48,52]],
  comp:[[[0,64,1],[1,64,.5],[1.5,67,.5],[2,69,2]],[[0,65,1],[1,64,1],[2,62,2]],[[0,64,2],[2,57,2]],[],[[0,64,1],[1,64,.5],[1.5,67,.5],[2,69,1],[3,72,1]],[[0,72,1],[1,69,1],[2,65,2]],[[0,67,1],[1,71,1],[2,74,1],[3,71,1]],[[0,64,2],[2,57,2]]]},
 star:88   /* 북극성의 음(E6): jyStar · jyCall · 최종전의 별 */
};
JYM.forge.maj=JYM.forge.mel.map(jmMajM);
const jmT=(c,o)=>c.map(m=>m+o);
/* 용병단 한 마디(단원 곡 · 크레디트): o.lead 'pipe' | 'drum' | 'bow' | 'bell' · ch · mel · hi(둘째 바퀴) · v · acc(미라: 세 박마다 창 강세, a = 마디 번호) */
function jmCompBar(t,i,bt,o,a){ const c=o.ch[i],v=o.v||1,hi=o.hi,B=jmL('band'),D=jmL('drum');
  jmStr(B,c,t,bt*4,.012*v);
  for(let k=0;k<8;k++){ const m=c[0]-12+((k===3||k===7)?7:0); (o.lead==='bow'?jmBow:jmPluck)(B,m,t+k*bt*.5,bt*.42,(k%2?.05:.07)*v); }
  { const N=o.lead==='bell'?16:8,pat=[0,1,2,1,2,1,0,2]; for(let k=0;k<N;k++) (o.lead==='bell'?jmBell:jmPluck)(B,c[pat[k%8]]+24+(k%8===6?12:0),t+k*bt*4/N,bt*.3,(o.lead==='bell'?.014:.02)*(k%2?.7:1)*v); }
  { const hv=o.lead==='drum'?1.4:1; if(o.acc){ for(let k=0;k<4;k++){ const g=((a|0)*4+k)%3===0; jmFrame(D,t+k*bt,(g?.2:.09)*v,g?.8:1.1); if(g) jmBand(D,t+k*bt,.22,.05*v,700,2600,2); } jmKick(D,t,.16*v); }
    else { jmKick(D,t,.2*v*hv); jmKick(D,t+2*bt,.16*v*hv); jmFrame(D,t+bt,.13*v*hv,1); jmFrame(D,t+3*bt,.13*v*hv,1); }
    for(let k=0;k<8;k++) jmShk(D,t+(k+.5)*bt*.5,.02*v);
    if(i===3||i===7){ jmFrame(D,t+2*bt,.2*v,.75); jmFrame(D,t+3*bt,.22*v,.7); } }
  const L=o.lead==='drum'?D:jmL('lead'),mel=o.mel[i];
  if(o.lead==='pipe') jmMel(L,jmPipe,mel,t,bt,.075*v,hi?24:12);
  else if(o.lead==='bow') jmMel(L,jmBowA(.05),mel,t,bt,.075*v,hi?0:-12);
  else if(o.lead==='bell') jmMel(L,jmBell,mel,t,bt,.06*v,hi?24:12);
  else { for(const [b,m] of mel) jmFrame(D,t+b*bt,.15*v,.7+(m-57)*.04); jmMel(B,jmBowA(.06),mel,t,bt,.03*v,0); }
  if(o.rift!==false&&jmOn('rift')){ const R=jmL('rift'); if(i===3||i===7) jmGlass(R,83,t,bt*4,.012); if(i===7||(hi&&i===3)) jmChop(t+3*bt,bt*(i===7?1:.5)); } }
/* ── 곡: 잔열 이야기 ── */
TRK.jyForge={name:'화로',vol:1.3,bpm:66,len:16,lay:{base:1,hearth:1,pad:1,mel:1,bell:1},pan:{mel:-.08,bell:.15},st:{rv:.3},bar(t,n,bt,a){ const i=n%8,c=JYM.forge.ch[i],F=JYM.forge;
  jmCrackle(jmL('hearth'),t,bt*4,.028,a,7);
  if(n%2===0) jmSub(jmL('base'),33,t,bt*8.2,.085);
  jmPad(jmL('pad'),jmT(c,12),t,bt*4,.012);
  jmMel(jmL('mel'),jmPluck,F.mel[i],t,bt,.075,0); if(n>=8) jmMel(jmL('mel'),jmBox,F.mel[i],t,bt,.035,12);
  if(i===2) for(const [b,m] of F.ans) jmPluck(jmL('mel'),m-12,t+b*bt,bt*.5,.05);
  if(i%4===0) jmBell(jmL('bell'),45,t,bt*4,.05); }};
TRK.jyStar={name:'북극성',vol:1.8,bpm:50,len:8,lay:{bell:1,glow:1},pan:{bell:.1},st:{rv:.6},bar(t,n,bt){
  jmBell(jmL('bell'),JYM.star,t,bt*4,.05); if(n%2) jmBell(jmL('bell'),81,t+bt*2.5,bt*2,.022); if(n%4===3) jmBell(jmL('bell'),76,t+bt*3.25,bt,.016);
  if(n%2===0){ jmSub(jmL('glow'),33,t,bt*8,.05); jmGlass(jmL('glow'),100,t,bt*8,.005); } }};
TRK.jySnow={name:'노스필 설원',vol:2.3,bpm:88,len:16,lay:{wind:1,step:1,pad:1,mel:1,yor:0,mira:0,dorn:0,fei:0},pan:{yor:-.25,fei:.3,mira:.1,dorn:-.1},st:{rv:.35},bar(t,n,bt,a){ const i=n%8,c=JYM.comp.ch[i],M=JYM.comp.mel[i];
  jmWind(jmL('wind'),t,bt*4,.05,a);
  for(let k=0;k<4;k++) jmCrunch(jmL('step'),t+k*bt,.045,k%2);
  jmPad(jmL('pad'),c,t,bt*4,.01);
  jmMel(jmL('mel'),jmPluck,M,t,bt,.055,0); if(i===3||i===7) jmMel(jmL('mel'),jmPluck,[[2,c[0]+12,1],[3,c[0]+12,1]],t,bt,.03,0);
  if(jmOn('yor')) jmMel(jmL('yor'),jmPipe,M,t,bt,.06,12);
  if(jmOn('mira')){ const D=jmL('mira'); jmFrame(D,t,.14,.8); jmFrame(D,t+2*bt,.1,.9); jmFrame(D,t+3.5*bt,.06,1.1); if(i===3||i===7){ jmFrame(D,t+2*bt,.16,.72); jmFrame(D,t+3*bt,.18,.7); } }
  if(jmOn('dorn')){ const S=jmL('dorn'); jmBow(S,c[0]-12,t,bt*2,.05,.1); jmBow(S,c[0]-12+7,t+2*bt,bt*2,.04,.1); }
  if(jmOn('fei')&&n%4===0){ const B=jmL('fei'); jmBell(B,c[2]+24,t,bt,.03); jmBell(B,c[0]+36,t+bt,bt,.026); } }};
TRK.jyGate={name:'문 앞의 검집',vol:2.0,bpm:112,len:16,lay:{beat:1,band:1},pan:{band:-.05},st:{rv:.2},bar(t,n,bt,a){ const i=n%8,c=JYM.forge.ch[i],F=JYM.forge,B=jmL('band'),D=jmL('beat');
  jmPad(B,jmT(c,12),t,bt*4,.008);
  for(let k=0;k<8;k++) jmPluck(B,c[0]-12+(k%4===3?7:0),t+k*bt*.5,bt*.4,k%2?.04:.055);
  jmMel(B,jmPluck,F.mel[i],t,bt,.06,12); if(n>=8) jmMel(B,jmBox,F.mel[i],t,bt,.03,24);
  if(i===2) for(const [b,m] of F.ans) jmPluck(B,m,t+b*bt,bt*.5,.045);
  jmKick(D,t,.17); jmKick(D,t+1.5*bt,.12); jmKick(D,t+2.5*bt,.12); jmFrame(D,t+bt,.12,1.2); jmFrame(D,t+3*bt,.12,1.2); for(let k=0;k<8;k++) jmShk(D,t+(k+.5)*bt*.5,.022);
  if(i%2===1) jmBand(D,t+2*bt,bt*2,.03,900,4200,4); if(i===7) for(let k=0;k<4;k++) jmFrame(D,t+(3+k*.25)*bt,.07+k*.03,1.4-k*.1); }};
TRK.jyPrayer={name:'기도 소리',vol:2.6,bpm:60,len:8,lay:{pray:1,hum:1},st:{rv:.55},bar(t,n,bt,a){ const P=jmL('pray'),V='aoueoaum';
  for(let v=0;v<5;v++){ const dl=jh(v,7)*.09,dt=(jh(v,3)-.5)*18; for(let k=0;k<7;k++){ const cad=k===6&&n%2===1; jmChoir(P,(cad?43:45)+(v===4?-12:0),t+k*bt*.55+dl,bt*(k===6?1.1:.5),.018,V[(k+n+v)%8],dt); } }
  jmChoir(jmL('hum'),33,t,bt*4.1,.03,'m'); if(n%2===0) jmSub(jmL('hum'),33,t,bt*8,.022); }};
TRK.jyCut={name:'끊김',vol:1.05,bpm:90,len:8,gapfx:1,lay:{drone:1,clash:1,toll:1,band:1},pan:{clash:.15},st:{rv:.08},bar(t,n,bt){ const i=n%4,D=JYM.desp;
  jmSub(jmL('drone'),36,t,bt*4.2,.1); jmBow(jmL('drone'),36,t,bt*4,.02,.4);
  jmGlass(jmL('clash'),83,t,bt*4,.016); jmGlass(jmL('clash'),84,t+bt,bt*3,.016);
  jmMel(jmL('toll'),jmIron,D.mel[i],t,bt,.05,0); jmMel(jmL('toll'),jmBowA(.2),D.mel[i],t,bt,.025,12);
  jmBand(jmL('band'),t,bt*4,.035,1800+i*300,500,8);
  jmGaps(t,n,bt,n>0); }};
/* 단원 넷 · 단장: 용병단의 주제를 그 사람의 악기가 이끈다. 겹 rift = 균열의 손길(넷째 · 여덟째 마디 끝 박을 자른다). 요르는 지금의 jyfight를 쓰고, 피리가 이끄는 판 jyYor도 둔다 */
TRK.jyYor={name:'요르의 피리',vol:1.15,bpm:118,len:16,lay:{band:1,drum:1,lead:1,rift:1},pan:{lead:-.15},st:{rv:.22},bar(t,n,bt,a){ jmCompBar(t,n%8,bt,{lead:'pipe',ch:JYM.comp.ch,mel:JYM.comp.mel,hi:n>=8},a); }};
TRK.jyMira={name:'미라의 북',vol:1.5,bpm:100,len:16,lay:{band:1,drum:1,rift:1},pan:{drum:.05},st:{rv:.18},bar(t,n,bt,a){ jmCompBar(t,n%8,bt,{lead:'drum',ch:JYM.comp.ch,mel:JYM.comp.mel,hi:n>=8,acc:1},a); }};
TRK.jyDorn={name:'도른의 현',vol:1.0,bpm:76,len:16,lay:{str:1,breath:1,rift:1},pan:{breath:-.1},st:{rv:.25},bar(t,n,bt,a){ const i=n%8,c=JYM.comp.ch[i],S=jmL('str'),hi=n>=8;
  jmStr(S,jmT(c,-12),t,bt*4,.014); jmBow(S,c[0]-24,t,bt*4,.06,.3);
  jmMel(S,jmBowA(.12),JYM.comp.mel[i],t,bt,.085,hi?0:-12); if(i===3||i===7){ jmBow(S,c[0]-12,t+2*bt,bt,.07,.05); jmBow(S,c[0]-12,t+3*bt,bt,.08,.05); }
  jmBreath(jmL('breath'),t,.07,0); jmBreath(jmL('breath'),t+2*bt,.05,1);
  if(jmOn('rift')&&(i===7||(hi&&i===3))){ jmGlass(jmL('rift'),83,t,bt*4,.012); jmChop(t+3*bt,bt*(i===7?1:.5)); } }};
TRK.jyFei={name:'페이의 종',vol:3.2,bpm:60,len:8,ear:0,lay:{bell:1},st:{rv:.04},bar(t,n,bt){ const B=jmL('bell'),M=[76,72,69,71,74,69,67,64],Q=[[0,2.6],[1.3],[.4,3.1],[2.2],[0,1.1,3.4],[2.8],[.7],[1.9,3.6]][n%8];
  Q.forEach((b,k)=>jmBell(B,M[(n+k*3)%8]+12,t+b*bt,bt,.045-k*.008)); }};
TRK.jyDanjang={name:'단장',vol:1.4,bpm:72,len:16,lay:{heart:1,yor:0,mira:0,dorn:0,fei:0,chief:0},pan:{yor:-.25,fei:.3,mira:.1,dorn:-.1},st:{rv:.3},bar(t,n,bt){ const i=n%8,c=JYM.comp.ch[i],M=JYM.comp.mel[i];
  jmHeart(jmL('heart'),t,.26); jmHeart(jmL('heart'),t+2*bt,.2);
  if(jmOn('yor')) jmMel(jmL('yor'),jmPipe,M,t,bt,.05,12);
  if(jmOn('mira')){ const D=jmL('mira'); jmFrame(D,t+bt,.11,.85); jmFrame(D,t+3*bt,.11,.85); if(i===3||i===7){ jmFrame(D,t+2*bt,.15,.72); jmFrame(D,t+3*bt,.17,.7); } }
  if(jmOn('dorn')) jmBow(jmL('dorn'),c[0]-12,t,bt*4,.05,.3);
  if(jmOn('fei')) jmBell(jmL('fei'),c[2]+24,t+bt*1.5,bt,.025);
  if(jmOn('chief')){ const C=jmL('chief'); jmStr(C,jmT(c,12),t,bt*4,.011); for(const m of c) jmPluck(C,m+12,t,bt,.025); jmIron(C,c[0],t,bt*2,.03); } }};
TRK.jyFlame={name:'진짜 불꽃',vol:1.3,bpm:72,len:8,lay:{forge:1,company:1,pad:1},pan:{company:-.2,forge:.1},st:{rv:.32},bar(t,n,bt,a){ const i=n%8,c=JYM.ns.ch[i];
  jmStr(jmL('pad'),jmT(c,12),t,bt*4,.012); jmSub(jmL('pad'),c[0]-12,t,bt*4,.06);
  { const F=jmL('forge'); jmMel(F,jmPluck,JYM.forge.maj[i],t,bt,.07,0); jmMel(F,jmBox,JYM.forge.maj[i],t,bt,.03,12); if(i===2) for(const [b,m] of JYM.forge.ans) jmPluck(F,jmMaj(m)-12,t+b*bt,bt*.5,.045); jmCrackle(F,t,bt*4,.02,a,5); }
  { const C=jmL('company'); jmMel(C,jmPipe,JYM.ns.comp[i],t,bt,.055,12); jmFrame(C,t,.1,.8); jmFrame(C,t+2*bt,.08,.85); if(i===3||i===7){ jmFrame(C,t+2*bt,.14,.72); jmFrame(C,t+3*bt,.16,.7); } [0,1.5,3].forEach((b,k)=>jmBell(C,c[k]+24,t+b*bt,bt,.014)); } }};
/* 최종전: desp(절망 · 처음부터 · 박이 빈다) · forge(울란의 불 = 화로 · 크기 = 불길 세기) · company(불티 = 용병단, 안에 yor · mira · dorn · fei · chief 묶음) · star(0.5를 넘으면 라장조로 바뀌어 세 주제가 겹치고 빈 박이 멎는다).
   빠르기 84 → bgmTempo(96). 균열이 자를 때마다 bgmCut(.12) */
TRK.jyFinal={name:'잔열',vol:1.15,bpm:84,len:16,grp:{yor:'company',mira:'company',dorn:'company',fei:'company',chief:'company'},lay:{desp:1,forge:0,company:0,star:0},pan:{yor:-.3,fei:.35,dorn:-.1,mira:.15},st:{rv:.15},bar(t,n,bt,a){ const i=n%8,st=jmLv('star')>.5,c=st?JYM.ns.ch[i]:JYM.fin.ch[i];
  { const R=jmL('desp');
    if(st){ jmSub(R,33,t,bt*4.2,.08); jmBow(R,40,t,bt*4,.018,.8); }
    else { jmSub(R,36,t,bt*4.2,.085); jmGlass(R,83,t,bt*4,.014); if(i%2) jmGlass(R,84,t+bt,bt*3,.014); jmMel(R,jmIron,JYM.desp.mel[i%4],t,bt,.04,0); jmBand(R,t,bt*4,.02,1600,500,8); jmGaps(t,i,bt,jmLv('desp')>.05&&n>0); } }
  if(jmOn('forge')){ const F=jmL('forge'),mel=st?JYM.forge.maj[i]:JYM.forge.mel[i]; jmMel(F,jmPluck,mel,t,bt,.06,12); jmMel(F,jmBox,mel,t,bt,.03,24); if(i===2) for(const [b,m] of JYM.forge.ans) jmPluck(F,st?jmMaj(m):m,t+b*bt,bt*.5,.04); jmCrackle(F,t,bt*4,.018,a,5); jmPad(F,jmT(c,12),t,bt*4,.008); }
  if(jmOn('company')){ const M=st?JYM.ns.comp[i]:JYM.fin.comp[i];
    if(jmOn('yor')) jmMel(jmL('yor'),jmPipe,M,t,bt,.06,12);
    if(jmOn('mira')){ const D=jmL('mira'); jmFrame(D,t,.13,.8); jmFrame(D,t+2*bt,.1,.85); jmFrame(D,t+3.5*bt,.06,1.1); if(i===3||i===7){ jmFrame(D,t+2*bt,.16,.72); jmFrame(D,t+3*bt,.18,.7); } }
    if(jmOn('dorn')){ const S=jmL('dorn'); jmBow(S,c[0]-12,t,bt*2,.05,.08); jmBow(S,c[0]-12+(i===6?-5:7),t+2*bt,bt*2,.045,.08); }
    if(jmOn('fei')) [0,1.5,3].forEach((b,k)=>jmBell(jmL('fei'),c[[0,2,1][k]]+24,t+b*bt,bt,.022));
    if(jmOn('chief')){ const C=jmL('chief'); jmStr(C,jmT(c,12),t,bt*4,.011); jmKick(C,t,.16,90); if(i%2) jmKick(C,t+2*bt,.11,80); } }
  if(jmOn('star')){ const S=jmL('star'); jmBell(S,JYM.star,t,bt*4,.03); jmBell(S,JYM.star+5,t+2*bt,bt*2,.016); jmIron(S,57,t,bt*4,.025); } }};
/* 종장: 이벨이 대검을 메고 걷는다. 화로의 주제를 용병단 걸음 박으로, 망치의 쇠종이 노래한다(아홉째 마디부터 라장조) */
TRK.jyEnd={name:'돌아오는 길',vol:1.8,bpm:60,len:16,lay:{wind:1,step:1,pad:1,iron:1},pan:{iron:.1},st:{rv:.35},bar(t,n,bt,a){ const i=n%8,mj=n>=8,c=(mj?JYM.ns:JYM.forge).ch[i],mel=mj?JYM.forge.maj[i]:JYM.forge.mel[i];
  jmWind(jmL('wind'),t,bt*4,.028,a+300,900);
  for(let k=0;k<4;k++) jmCrunch(jmL('step'),t+k*bt,.03,k%2); jmFrame(jmL('step'),t,.06,.7); jmFrame(jmL('step'),t+2*bt,.045,.72);
  jmPad(jmL('pad'),c,t,bt*4,.012); if(n%2===0) jmSub(jmL('pad'),33,t,bt*8,.045);
  jmMel(jmL('iron'),jmIron,mel,t,bt,.045,0); if(i===2) for(const [b,m] of JYM.forge.ans) jmIron(jmL('iron'),(mj?jmMaj(m):m)-12,t+b*bt,bt*.5,.03); }};
/* 크레디트: 화로 → 용병단(단원 모두) → 둘이 라장조로 겹친다 → 북극성 한 음 */
TRK.jyCredits={name:'잔열 — 끝',vol:1.45,bpm:66,len:24,lay:{band:1,drum:1,lead:1,fire:1,pad:1,base:1,star:1,rift:0},pan:{lead:-.15},st:{rv:.32},bar(t,n,bt,a){ const p=Math.floor(n/8),i=n%8;
  if(p===1){ jmCompBar(t,i,bt,{lead:'pipe',ch:JYM.comp.ch,mel:JYM.comp.mel,v:.85,rift:false},a); jmMel(jmL('lead'),jmBowA(.08),JYM.comp.mel[i],t,bt,.03,-12); return; }
  const ns=p===2,c=(ns?JYM.ns:JYM.forge).ch[i],mel=ns?JYM.forge.maj[i]:JYM.forge.mel[i],F=jmL('fire');
  jmPad(jmL('pad'),jmT(c,12),t,bt*4,.012); if(n%2===0) jmSub(jmL('base'),33,t,bt*8.2,.07);
  jmMel(F,jmPluck,mel,t,bt,.07,0); jmMel(F,jmBox,mel,t,bt,.03,12); if(i===2) for(const [b,m] of JYM.forge.ans) jmPluck(F,(ns?jmMaj(m):m)-12,t+b*bt,bt*.5,.045); if(i%4===0) jmBell(F,45,t,bt*4,.04);
  jmCrackle(F,t,bt*4,.02,a,5);
  if(ns){ jmMel(jmL('lead'),jmPipe,JYM.ns.comp[i],t,bt,.055,12); const D=jmL('drum'); jmFrame(D,t,.11,.8); jmFrame(D,t+2*bt,.09,.85); if(i===3||i===7){ jmFrame(D,t+2*bt,.14,.72); jmFrame(D,t+3*bt,.16,.7); } jmBow(jmL('band'),c[0]-12,t,bt*4,.03,.2); [0,1.5,3].forEach((b,k)=>jmBell(jmL('band'),c[k]+24,t+b*bt,bt,.014));
    if(i===7) jmBell(jmL('star'),JYM.star,t+2*bt,bt*2,.04); } }};
/* 잔열의 곡 이름(돌아갈 때 bgmBack에 넘긴다) */
const BGM_JY=['jycave','jyfight','jyForge','jyStar','jySnow','jyGate','jyPrayer','jyCut','jyYor','jyMira','jyDorn','jyFei','jyDanjang','jyFlame','jyFinal','jyEnd','jyCredits'];
/* 효과음 쪽 목소리(말이 아닌 숨 · 신음 · 울음): 보초 · 페이 · 깔린 숨. sndFx로 간다(좌우 나누기 · 설정 음량을 따른다) */
const JSV={hit:[150,98,.18,'u',.09],push:[112,128,.28,'m',.07],fall:[140,68,.55,'o',.08],alert:[126,162,.22,'m',.06],sob:[330,250,.42,'u',.05],sob2:[300,360,.3,'e',.04],choke:[190,120,.35,'a',.06]};
function jsVoice(k,m,dl){ if(!AC||muted) return; const V=sndVol(); if(V<=0) return; try{ const P=JSV[k]||JSV.hit,t=AC.currentTime+(dl||0),v=(sndN.jyGrunt|0)%3,f=P[0]*(m||1)*(1+v*.04),d=P[2],o=AC.createGain(); o.gain.value=V; o.connect(sndFx());
  const g=AC.createGain(); g.connect(o); jmEnv(g,t,P[4],.02,d*.4,d*.6); const src=AC.createGain(),s1=jmOsc('sawtooth',f,t,t+d+.1,src),s2=jmOsc('square',f*.5,t,t+d+.1,src); s1.frequency.exponentialRampToValueAtTime(P[1]*(m||1),t+d); s2.frequency.exponentialRampToValueAtTime(P[1]*(m||1)*.5,t+d);
  (JMV[P[3]]||JMV.u).forEach((x,i)=>{ const b=AC.createBiquadFilter(),bg=AC.createGain(); b.type='bandpass'; b.frequency.value=x*(P[0]>250?1.25:1); b.Q.value=i?8:4; bg.gain.value=[.9,.4,.12][i]; src.connect(b); b.connect(bg); bg.connect(g); });
  const [ng]=jmNf(o,t,d,0,'bandpass',1400,.8,(sndN.jyGrunt|0)*.37); jmEnv(ng,t,P[4]*.35,.01,0,d*.8); }catch(x){} }
/* 노인의 기도 한 토막(효과음 · 소리 자리를 sfxPan으로 옮길 수 있다) */
function jsChant(a,m){ if(!AC||muted) return; const V=sndVol(); if(V<=0) return; try{ const t=AC.currentTime,o=AC.createGain(); o.gain.value=V; o.connect(sndFx());
  const L=[[45,'m',.5],[45,'o',.4],[45,'a',.35],[43,'o',.45],[45,'m',.9]],k=(a|0)%2; let tt=t; L.forEach(([x,vw,d],i)=>{ jmChoir(o,x+(k&&i===3?-2:0),tt,d*(m||1),.05,vw); tt+=d*.95; }); jmChoir(o,33,t,tt-t,.025,'m'); }catch(x){} }
/* 효과음이 따로 만든 노드를 내보내는 곳(설정 음량 · 좌우 나누기를 따른다) */
function jsOut(){ const o=AC.createGain(); o.gain.value=sndVol(); o.connect(sndFx()); return o; }
function jsDo(f){ if(!AC||muted||sndVol()<=0) return; try{ f(jsOut(),AC.currentTime); }catch(x){} }
/* 단원의 악기 한 음(효과음 · 기억 줍기 · 불티가 내려옴): 0 요르 피리 · 1 미라 북 · 2 도른 현 · 3 페이 종 · 4 단장 화음 · 5 이벨 망치 쇠종(그 밖은 소리 없음) */
function jsMember(a,m,dl,k){ const d=dl||0,v=k||1; m=m||1; switch(a|0){
  case 0: vox(mf(81)*m,.9,{v:.05*v,a:.06,dl:d,rv:.35}); vox(mf(93)*m,.6,{w:'triangle',v:.006*v,a:.06,dl:d}); nz(.14,{v:.025*v,f:2000,q:1.5,dl:d}); break;
  case 1: vox(170*m,.32,{v:.16*v,to:82,dl:d}); nz(.08,{v:.07*v,f:900,q:.9,dl:d}); vox(150*m,.3,{v:.1*v,to:75,dl:d+.22}); break;
  case 2: vox(mf(45)*m,1.3,{w:'sawtooth',v:.04*v,lp:900,det:10,a:.18,dl:d,rv:.3}); break;
  case 3: vox(mf(88)*m,1.4,{v:.04*v,fm:[3.5,.6],dl:d,rv:.45}); break;
  case 4: [57,61,64,69].forEach((x,i)=>vox(mf(x)*m,1.4,{w:'triangle',v:.022*v,a:.03,dl:d+i*.012,rv:.35})); vox(mf(45)*m,1.4,{w:'sawtooth',v:.02*v,lp:700,dl:d}); break;
  case 5: vox(mf(69)*m,1.6,{v:.045*v,fm:[1.414,1.4],dl:d,rv:.35}); nz(.03,{v:.06*v,f:3000,q:2,dl:d}); break; } }
let BG=TRK.journey,bgmNzB=null;
function bgmNz(){ if(bgmNzB) return bgmNzB; const n=Math.floor(AC.sampleRate*.2),b=AC.createBuffer(1,n,AC.sampleRate),a=b.getChannelData(0); let z=20240607; for(let i=0;i<n;i++){ z=(z*1664525+1013904223)>>>0; a[i]=z/2147483648-1; } return bgmNzB=b; }
/* 악기 셋: 종(bell) · 뜯는 줄(pluck) · 금속 빛 리드(fm). 노드는 음 하나마다 만들고 끝나면 저절로 풀린다 */
function bins(k,f,t,d,vol){ const o=AC.createOscillator(),g2=AC.createGain(); o.frequency.value=f; let end;
  if(k==='pluck'){ o.type='sawtooth'; const fl=AC.createBiquadFilter(); fl.type='lowpass'; fl.Q.value=2; fl.frequency.setValueAtTime(Math.min(9000,f*6),t); fl.frequency.exponentialRampToValueAtTime(Math.max(80,f*1.2),t+.25); o.connect(fl); fl.connect(g2); end=Math.min(d,.6)+.1;
    g2.gain.setValueAtTime(0.0001,t); g2.gain.exponentialRampToValueAtTime(vol,t+.004); g2.gain.exponentialRampToValueAtTime(0.0001,t+end); }
  else { o.type='sine'; const m=AC.createOscillator(),mg=AC.createGain(),bell=k==='bell',ix=bell?2.2:1.4; m.frequency.value=f*(bell?3.5:2); end=bell?Math.max(d,1.2):d+.15; mg.gain.setValueAtTime(f*ix,t); mg.gain.exponentialRampToValueAtTime(f*ix*.04,t+(bell?1:Math.max(.05,d))); m.connect(mg); mg.connect(o.frequency); m.start(t); m.stop(t+end+.05);
    g2.gain.setValueAtTime(0.0001,t); g2.gain.exponentialRampToValueAtTime(vol,t+.005); if(!bell) g2.gain.setValueAtTime(vol,t+Math.max(.01,d-.1)); g2.gain.exponentialRampToValueAtTime(0.0001,t+end); o.connect(g2); }
  g2.connect(bgm.g); o.start(t); o.stop(t+end+.05); }
function bnote(f,t,d,type,vol,att,rel){ if(type==='bell'||type==='pluck'||type==='fm') return bins(type,f,t,d,vol); const o=AC.createOscillator(),g2=AC.createGain(); o.type=type; o.frequency.value=f; g2.gain.setValueAtTime(0.0001,t); g2.gain.exponentialRampToValueAtTime(vol,t+(att||.01)); g2.gain.setValueAtTime(vol,t+Math.max(att||.01,d-(rel||.1))); g2.gain.exponentialRampToValueAtTime(0.0001,t+d+(rel||.1)); o.connect(g2); g2.connect(bgm.g); o.start(t); o.stop(t+d+(rel||.1)+.05); }
function bhit(t,d,vol,hp,lp){ const src=AC.createBufferSource(),f=AC.createBiquadFilter(),g2=AC.createGain(); src.buffer=bgmNz(); f.type=lp?'lowpass':'highpass'; f.frequency.value=lp||hp; g2.gain.setValueAtTime(vol,t); g2.gain.exponentialRampToValueAtTime(0.0001,t+d); src.connect(f); f.connect(g2); g2.connect(bgm.g); src.start(t); src.stop(t+d+.02); }
function bkick(t,vol,f0){ const o=AC.createOscillator(),g2=AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(f0||130,t); o.frequency.exponentialRampToValueAtTime(42,t+.12); g2.gain.setValueAtTime(vol,t); g2.gain.exponentialRampToValueAtTime(0.0001,t+.2); o.connect(g2); g2.connect(bgm.g); o.start(t); o.stop(t+.24); }
function bstr(c,t,len,vol){ const fl=AC.createBiquadFilter(); fl.type='lowpass'; fl.frequency.setValueAtTime(700,t); fl.frequency.linearRampToValueAtTime(1400,t+len*.5); fl.frequency.linearRampToValueAtTime(800,t+len); fl.Q.value=.6; fl.connect(bgm.g);
  for(const m of c) for(const dt of [-8,8]){ const o=AC.createOscillator(),g2=AC.createGain(); o.type='sawtooth'; o.frequency.value=mf(m); o.detune.value=dt; g2.gain.setValueAtTime(0.0001,t); g2.gain.exponentialRampToValueAtTime(vol,t+.5); g2.gain.setValueAtTime(vol,t+Math.max(.5,len-.3)); g2.gain.exponentialRampToValueAtTime(0.0001,t+len+.5); o.connect(g2); g2.connect(fl); o.start(t); o.stop(t+len+.6); } }
function bgmBar(t,n){ if(BG.bar){ jmBar(t,n); return; } const S=BG.st,bt=60/BG.bpm,c=BG.ch[n%8],loud=n>=8,fill=n%8===7;
  if(S.pad){ if(S.padw==='str') bstr(c,t,bt*4,S.pad*.45); else c.forEach(m=>{ bnote(mf(m),t,bt*4,'triangle',S.pad,.5,.6); bnote(mf(m+12)*1.003,t,bt*4,'sine',S.pad*.6,.8,.6); }); }
  { const B=S.bass[1],many=B.length>4,bv=S.bass[0]==='sine'?.16:S.bass[0]==='triangle'?.12:.05; B.forEach((b,i)=>{ const d=many?.42:(b?0.9:1.8),m=S.walk?[c[0],c[1],c[2],c[1]][i%4]-24:c[0]-24+(many&&(b*2)%2?12:0); bnote(mf(m),t+b*bt,bt*d,S.bass[0],bv,.02,.12); }); }
  if(loud&&S.pad) bnote(mf(c[0]-12),t,bt*4,'sawtooth',.012,.3,.5);
  { const N=S.arp[2],pat=[0,1,2,1,3,2,1,2]; for(let i=0;i<N;i++){ const k=pat[i%8],m=k===3?c[0]+12:c[k]; bnote(mf(m+12),t+i*bt*4/N,bt*(N>8?.2:.42),S.arp[0],S.arp[1]*(i%2?.65:1),.005,N>8?.05:.12); } }
  for(const [b,m,d] of BG.mel[n%8]){ bnote(mf(m),t+b*bt,d*bt*.9,S.lead[0],S.lead[1],.01,S.lead[0]==='sine'?.5:.18); if(S.lead[0]==='sine') bnote(mf(m)*2,t+b*bt,d*bt*.5,'sine',S.lead[1]*.3,.01,.3); if(loud) bnote(mf(m-12),t+b*bt,d*bt*.9,'triangle',S.lead[1]*.45,.02,.3); }
  const D=S.drum|0;
  if(D===1){ if(loud) for(let i=0;i<4;i++) bhit(t+(i+.5)*bt,.05,i%2?.05:.025,6000); }
  else if(D===2){ for(let i=0;i<4;i++){ if(i%2===0) bkick(t+i*bt,.22); else bhit(t+i*bt,.12,.09,1800); bhit(t+(i+.5)*bt,.04,.035,7000); if(loud) bhit(t+i*bt,.03,.02,8000); } if(loud) bkick(t+2.5*bt,.16); }
  else if(D===3){ bkick(t,.26,95); bkick(t+1.5*bt,.2,80); bkick(t+2*bt,.24,95); if(loud){ bkick(t+3*bt,.18,70); bkick(t+3.5*bt,.2,60); } bhit(t+3*bt,.3,.05,0,900); }
  else if(D===4){ for(let i=0;i<4;i++){ bkick(t+i*bt,.24,i%2?80:110); if(i%2) bhit(t+i*bt,.16,.1,1400); bhit(t+(i+.5)*bt,.04,.035,6500); } bkick(t+2.5*bt,.18,90); if(loud){ bkick(t+1.75*bt,.16,140); bkick(t+3.75*bt,.16,150); } }
  else if(D===5){ for(let i=0;i<4;i++){ bhit(t+i*bt,.05,.035,7000); bhit(t+(i+.66)*bt,.04,.022,7500); if(i%2) bhit(t+i*bt,.1,.05,2500); } bkick(t,.16,110); bkick(t+2.66*bt,.13,100); }
  else if(D===6){ bkick(t,.12,100); if(loud) bkick(t+2*bt,.1,95); for(let i=0;i<4;i++) bhit(t+(i+.5)*bt,.06,.018,8000); bhit(t+3*bt,.08,.03,0,2200); }
  if(fill&&D>=2&&D!==6){ for(let i=0;i<4;i++) bhit(t+(3+i*.25)*bt,.08,.05+i*.015,1600); } }
function bgmTick(){ if(!bgm||!AC) return; const bar=(BG.bt||4)*60/(bgm.bpm||BG.bpm); if(bgm.next<AC.currentTime) bgm.next=AC.currentTime+.05; while(bgm.next<AC.currentTime+.7){ try{ bgmBar(bgm.next,bgm.bar%(BG.len||16)); }catch(x){} bgm.next+=bar; bgm.bar++; } }
function bgmStart(){ if(bgm||bgmOff||muted) return; audioOn(); if(!AC) return; try{ if(!bgmStart.keep){ const pick=OPT.bgt|0; bgmCur=pick===1?'journey':pick===2?'dawn':(bgmStart.n=(bgmStart.n|0)+1)%2?'journey':'dawn'; } bgmStart.keep=0; BG=TRK[bgmCur]||TRK.journey;
  const G0=AC.createGain(),B=SB||sndBus(); G0.gain.setValueAtTime(0.0001,AC.currentTime); G0.gain.exponentialRampToValueAtTime(.55,AC.currentTime+1.2); G0.connect(B?B.mu:AC.destination); let rs=null; if(B){ rs=AC.createGain(); rs.gain.value=BG.st.rv||.18; G0.connect(rs); rs.connect(B.rv); }
  bgm={g:G0,rs,next:AC.currentTime+.08,bar:0,timer:setInterval(bgmTick,180)}; bgmTick(); }catch(x){ bgm=null; } }
/* 곡을 골라 튼다(대전 · 레이드 · 등반 · 나락 · 무덤 · 유희). 같은 곡이 이미 나오면 그대로 둔다 */
function bgmPlay(id){ if(!TRK[id]||bgmOff||muted) return; if(bgm&&bgmCur===id) return; bgmStop(); bgmCur=id; bgmStart.keep=1; bgmStart(); }
function bgmStop(){ if(!bgm) return; const b=bgm; bgm=null; clearInterval(b.timer); try{ b.g.gain.cancelScheduledValues(AC.currentTime); b.g.gain.setTargetAtTime(0.0001,AC.currentTime,.2); setTimeout(()=>{ try{ b.g.disconnect(); if(b.rs) b.rs.disconnect(); }catch(x){} },1400); }catch(x){} }
/* 장면 곡(r3): 메뉴 곡이 나오는 중일 때만 그 장면의 곡으로 바꾼다(소리를 켜지 않은 사람에게 갑자기 틀지 않는다). fight = 전투 음악 설정(OPT.bgf)도 본다.
   bgmBack(목록)은 지금 곡이 목록 안의 장면 곡이면 메뉴 곡으로 돌린다 */
const BGM_MENU=['journey','dawn'];
function bgmScene(id,fight){ if(benching||(typeof BOOTQ!=='undefined'&&BOOTQ.auto)||!TRK[id]||bgmOff||muted||running) return; if(fight?OPT.bgf===0:!bgm) return; bgmPlay(id); }
function bgmBack(ids){ if(!bgm||running||BGM_MENU.includes(bgmCur)||(ids&&!ids.includes(bgmCur))) return; bgmStop(); bgmStart(); }
function buzz(ms){ if(!OPT.vib||benching) return; try{ if(navigator.vibrate) navigator.vibrate(ms); }catch(x){} }
/* 잔열(ui/screens/janyeol.js): 음악을 잠깐 줄였다가(lv 0~1 · sec초) 되돌린다 · 게임패드 진동(세게 s · 약하게 w · ms). 난수를 쓰지 않는다 */
function bgmDuck(lv,sec){ if(!AC||!SB||!SB.mu) return; try{ const g=SB.mu.gain,t=AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value,t); g.setTargetAtTime(Math.max(0.0001,+lv||0),t,.06); g.setTargetAtTime(1,t+Math.max(.1,+sec||1),.3); }catch(x){} }
function rumble(s,w,ms){ if(benching) return; try{ const L=navigator.getGamepads?navigator.getGamepads():[]; for(const g of L){ const v=g&&g.connected&&g.vibrationActuator; if(v&&v.playEffect){ v.playEffect('dual-rumble',{duration:ms|0,strongMagnitude:Math.min(1,s||0),weakMagnitude:Math.min(1,w||0)}).catch(()=>{}); break; } } }catch(x){} }
function burst(x,y,n,col,spd){ if(parts.length>(noGlow()?140:420)) return; if(noGlow()) n=Math.ceil(n/2); for(let i=0;i<n;i++){ const a=Math.random()*6.283,v=(spd||4)*(.3+Math.random()); parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t0:now,life:.35+Math.random()*.3,col}); } }
/* ───── 상태·피해 ───── */
const SNAME={stun:'기절',silence:'침묵',slow:'둔화',root:'속박',grab:'붙잡힘',gap:'빈틈',focus:'정신집중',nojump:'점프 불가',stealth:'은신',blind:'실명',glow:'발광',spot:'포착',sick:'병세',scorch:'멸화',freeze:'빙결',weak:'쇠약',vuln:'받는 피해↑',dealdown:'주는 피해↓',invuln:'강림',face:'대면',pmark:'표적',disarm:'무장 해제',spirit:'정령',rebel:'불령',hades:'명부',wound:'상처',noheal:'치유불가',pyre:'화형',nonormal:'일반 스킬 제한',ember:'화흔',paradox:'역설'};
const QUIET=new Set(['haste','resist','gap','face','surge','awe','flank','nullify','chains','healcut','dizzy','jumpup','goal','ember','nonormal','nakun','venom','vapor','whirl','yg','attach']);
const has=(e,k)=>e.st.find(s=>s.k===k);
const STATREF=new Set(['haste','slow','resist','vuln','dealdown','weak']);
function add(e,k,t,v,extra){ if(e.dead) return; const t0=t; if(zones.some(z=>z.altar&&z.owner.team!==e.team&&Math.hypot(e.x-z.x,e.y-z.y)<=z.r)) t*=1.5; if(e.c.onStatus&&!(extra&&extra.self)&&DEBUFFS.includes(k)&&!add.lock){ add.lock=true; try{ t=e.c.onStatus(e,k,t); } finally { add.lock=false; }  if(!(t>0)) return; }
  /* 같은 효과가 다시 걸리면 겹쳐 쌓지 않고 시간만 새로 한다(같은 종류·같은 수치·같은 길이·같은 건 사람). 다른 효과끼리는 예전처럼 더해진다 */
  if(STATREF.has(k)&&!(extra&&(extra.end||extra.onCast))){ const by=extra&&extra.by,ex=e.st.find(q=>q.k===k&&q.v===v&&q.d0===t0&&q.by===by&&!q.end); if(ex){ ex.until=Math.max(ex.until,now+t); return ex; } }
  const had=has(e,k),s=Object.assign({k,until:now+t,v,d0:t0},extra||{}); e.st.push(s); if(!had&&!QUIET.has(k)){ say(e,SNAME[k]||k,'#f0b458'); if(['stun','silence','root','slow','grab','blind','weak','disarm'].includes(k)) sfx('cc'); } return s; }
const rm=(e,k)=>{e.st=e.st.filter(s=>s.k!==k)};
const canAct=e=>!e.dead&&!has(e,'stun')&&e.busy<=now&&!e.dash;
const canMove=e=>canAct(e)&&!has(e,'root')&&!has(e,'grab');
const canUse=e=>canAct(e)&&!has(e,'silence')&&e.chant<=now;
const RUNSPD=1.2,RUNDOT=.5;   /* 달리기 속도 배수 · 달리기로 치는 각도(조준과 걷는 방향이 60도 안쪽일 때) */
function speed(e){ if(e.c.steady&&e.chant>now) return CFG.speed; let h=0,sl=0; for(const s of e.st){ if(s.k==='haste') h+=s.v; if(s.k==='slow') sl=Math.max(sl,s.v);} return CFG.speed*(1+h)*(1-sl)*(e.c.speedMod?e.c.speedMod(e):1)*mapSpeed(e); }
function say(e,txt,col){ let lane=0; for(const f of floats) if(f.own===e&&!f.s&&now-f.t0<.6) lane++; floats.push({own:e,x:e.x,y:e.y-1.15-e.z*.45-Math.min(lane,5)*.5,txt,col:col||'#eef1ff',t0:now}); }
function shield(e,v,t){ e.sh.push({v,until:now+t}); say(e,'보호막 '+v,'#cfd6ff'); sfx('shield'); }
function heal(e,amt,quiet){ if(e.dead||amt<=0) return 0; if(has(e,'noheal')) return 0; if(has(e,'healcut')) amt*=.5; if(e.c.modHeal) amt=e.c.modHeal(e,amt); { const cz=has(e,'curse'); if(cz){ if(cz.by&&!cz.by.dead) damage(cz.by,e,amt,'저주',{amp:true}); return 0; } } { const hb=has(e,'hbleed'); if(hb&&hb.by&&!hb.by.dead&&hb.by!==e) damage(hb.by,e,2,'출혈',{amp:true}); if(e.dead) return 0; } { const py=has(e,'pyre'); if(py&&py.by&&!py.by.dead) damage(py.by,e,4,'화형',{amp:true}); if(e.dead) return 0; } const sick=has(e,'sick'); if(sick&&sick.by&&!sick.by.dead) damage(sick.by,e,3*(sick.v||1),'병세'); if(e.dead) return 0;
  const b=e.hp; e.hp=Math.min(e.max,e.hp+amt); const d=e.hp-b; if(d>=1&&!quiet){ say(e,'+'+Math.round(d),'#7fe3b5'); sfx('heal'); } return d; }
function pay(e,amt){ if(e.free>now) return; e.hp=Math.max(1,e.hp-amt); say(e,'-'+amt,'#c98a8a'); }
function dot(src,t,total,dur,label){ const n=Math.max(1,Math.round(dur)); for(let i=1;i<=n;i++) after(dur*i/n,()=>{ if(!t.dead&&!src.dead) damage(src,t,total/n,label); }); }
/* 다회 타격 간격: 같은 사람이 같은 대상에게 한순간에 여러 번 피해를 주면 HITGAP초씩 띄워 차례로 들어간다(타격감). 총 피해는 같다. */
const HITGAP=0.07;
/* 피해 숫자: 원인별 색. 같은 대상에 이미 숫자가 떠 있으면 그 위 칸에 쌓는다. 좌우로 번갈아 뜬다. */
const NUMCOL={basic:'#ffffff',skill:'#ffd76a',passive:'#7df0d2',extra:'#ff9d5c',fixed:'#d7a6ff',shield:'#9fb4ff'},HURTCOL={basic:'#ffb3bb',skill:'#ff5a6e',passive:'#ff8fd0',extra:'#ff8a5c',fixed:'#e07bff',shield:'#9fb4ff'};
/* 패시브 피해: 피해 이름이 그 캐릭터 카드의 패시브(또는 기원) 이름으로 시작하면 패시브로 친다. 숫자 옆에 패시브 이름이 작게 붙는다. */
const PASSN={}; function passiveOf(src,label){ if(!label||!src||!src.key) return null; const L=PASSN[src.key]||(PASSN[src.key]=[...(CARDTEXT[src.key]||'').matchAll(/(?:패시브|기원) '([^'\n]+)'/g)].map(m=>m[1].trim()).filter(Boolean).sort((a,b)=>b.length-a.length)); return L.find(n=>label.startsWith(n))||null; }
function numFloat(t,amt,left,o,src,label){ const pv=o.basic||o.skill?null:passiveOf(src,label),kind=left<=0.01?'shield':pv?'passive':o.fixed?'fixed':o.basic?'basic':o.skill?'skill':'extra',sd=(t.ns=(t.ns||0)+1)%2?1:-1; let lane=0; for(const f of floats) if(f.own===t&&f.s&&f.sd===sd&&now-f.t0<.55) lane++;
  floats.push({own:t,sd,kd:kind,x:t.x+sd*(.6+Math.random()*.12),y:t.y-.3-t.z*.45-Math.min(lane,6)*.52,txt:String(Math.round(amt*10)/10),tag:pv,col:(t.team===0?HURTCOL:NUMCOL)[kind],t0:now,big:amt>=25,s:Math.max(.52,Math.min(1.3,.48+amt/65))}); }
function damage(src,t,amt,label,o){ o=o||{}; if(t.c.mon&&src!==t&&!o.hpd&&typeof monPct==='function'&&/체비/.test(label||'')) amt*=monPct(t); /* 따로 계산한 체력 비례 피해(이름에 최체비 · 잃체비 · 현체비)도 레이드 보스에게는 줄여 준다 */ if(t.c.mon&&src!==t&&amt>t.max*.04+120) amt=t.max*.04+120; /* 보스 몬스터는 처형·체력 비례 한 방에 쓰러지지 않는다 */
  if(!o._st&&src!==t&&amt>0&&!over&&!t.dead){ const m=t.hq||(t.hq=new Map()),nx=m.get(src)||0; if(nx>now+.001){ m.set(src,nx+HITGAP); const o2=Object.assign({},o,{_st:true}); after(nx-now,()=>{ if(!t.dead) damage(src,t,amt,label,o2); }); return true; } m.set(src,now+HITGAP); }
  if(src!==t&&!o.fixed&&!o.amp&&src.c.fixHalf&&src.c.fixHalf(src)&&amt>0){ damage(src,t,amt/2,label+' (고정)',{fixed:true,amp:true}); amt/=2; if(t.dead) return true; }
  if(over||t.dead) return false;
  if(src!==t){ if(has(src,'disarm')) amt=0; const w=has(src,'weak'); if(w) amt-=(o.basic?4:2)*(w.v||1); const dd=has(src,'dealdown'); if(dd) amt*=1-dd.v; if(src.c.modDeal&&amt>0) amt=src.c.modDeal(src,t,amt,label,o); }
  if(t.c.modTake&&!o.fixed) amt=t.c.modTake(t,src,amt,label,o);
  if(amt<=0) return false;
  if(has(t,'invuln')&&!o.fixed){ say(t,'무효','#cfd6ff'); return false; }
  let rs=0; if(!o.fixed){ for(const s of t.st){ if(s.k==='resist') rs+=s.v; if(s.k==='vuln') rs-=s.v; } } amt*=1-Math.max(-1,Math.min(.9,rs));
  let left=amt; if(!o.fixed) for(const s of t.sh){ const u=Math.min(s.v,left); s.v-=u; left-=u; } t.sh=t.sh.filter(s=>s.v>0.01); if(t.c.onShield&&amt-left>0.01) t.c.onShield(t,amt-left,src);
  t.hp-=left; src.dealt[label]=(src.dealt[label]||0)+amt; src.lastFight=now; t.lastFight=now;
  numFloat(t,amt,left,o,src,label);
  if(src===me&&t!==me){ dlog.push({t:now,a:amt}); total+=amt; best=Math.max(best,amt); if(now-combo.t>2){ combo.n=0; combo.d=0; } combo.n++; combo.d+=amt; combo.t=now; }
  t.flash=now; sfx('hit',amt>=25); hitFx(src,t,amt); if(amt>=25){ shake=Math.max(shake,.28); if(t===me) buzz(30); }
  fire('hit',src,t,amt,label,o);
  if(t.hp<=0&&t.c.onFatal&&t.c.onFatal(t,src)){ floats.push({x:t.x,y:t.y-1.2,txt:'죽음을 거역',col:'#ffe9a0',t0:now,big:true}); return true; }
  if(t.hp<=0){ t.hp=0; t.dead=true; t.st=[]; t.sh=[]; burst(t.x,t.y,36,'rgb('+TC[t.team]+')',9); shake=.6; sfx('kill'); buzz(120); kill(src,t); return true; }
  if(t.c.onHurt) t.c.onHurt(t,src,amt,label,o); if(src.c.onDeal&&src!==t) src.c.onDeal(src,t,amt,label,o);
  if(t.hs&&src!==t) for(const f of t.hs.slice()) f(t,src,amt,label,o); if(src.ws&&src!==t){ src.ws=src.ws.filter(w=>w.until>now); for(const w of src.ws.slice()) w.fn(src,t,amt,label,o); }
  return true; }
const after=(dt,fn)=>Q.push({t:now+dt,fn});
const short=e=>e.c.name.split(', ')[1];
let procs=[]; const lastP=new Map();
function proc(e,name,txt){ const k=e.team+name; if((lastP.get(k)||-9)>now-.7) return; lastP.set(k,now); procs.push({who:short(e),name,txt:txt||'',team:e.team,t0:now}); if(procs.length>3) procs.shift(); if(e===me) sfx('ui'); }
function stateList(e){ const a=(STATES[e.key]?STATES[e.key](e):[]).filter(x=>x&&x[0]); const seen=new Set(); for(const s2 of e.st){ if(BUFFS[s2.k]&&!seen.has(s2.k)){ seen.add(s2.k); a.push([BUFFS[s2.k]+(s2.v&&s2.v<1?' '+Math.round(s2.v*100)+'%':''),s2.until-now,true]); } } if(e.sh.length) a.push(['보호막 '+Math.ceil(e.sh.reduce((x,y)=>x+y.v,0)),Math.max(...e.sh.map(x=>x.until))-now,true]); return a; }
function msg(seg,team,big){ msgs.push({seg:typeof seg==='string'?[[seg,big?'#f6e2ae':'#eef1ff']]:seg,team,big,t0:now}); if(msgs.length>6) msgs.shift(); }
function kill(src,t){ /* 제 손으로 쓰러진 경우(맥스의 맹약과 저주 등) 처치는 상대 몫이다 */ if(!practice&&src.team===t.team){ const k=ents.find(o=>o.team!==t.team&&!o.dead)||ents.find(o=>o.team!==t.team); if(k) src=k; }
  fire('kill',src,t); if(practice){ msg(short(t)+' 쓰러짐 · 다시 선다',t.team,true); if(src.c.onKill&&!src.dead) src.c.onKill(src,t);
    after(1.2,()=>{ const q=home(t.team,3),n=mk(t.key,t.team,q.x,q.y); n.dealt=t.dealt; n.id=t.id; n.net=t.net; n.pname=t.pname; n.left=t.left; if(typeof onRespawn==='function') onRespawn(n,t); if(t.team) sand(n); const i=ents.indexOf(t); ents[i]=n; if(t===me) me=n; else foe=n; sfx('respawn'); }); return; }
  score[src.team]++; msg(short(src)+josa(short(src),'이/가')+' '+short(t)+josa(short(t),'을/를')+' 쓰러뜨렸다',src.team,true);
  if(src.c.onKill&&!src.dead) src.c.onKill(src,t);
  if((TN()>1||ents.length>2&&!RAID())&&(mode===1||mode===5)){ const left=ents.filter(o=>o.team===t.team&&!o.dead).length; if(!left){ finish(src); return; } msg((t.team?'상대 팀':'우리 팀')+' 남은 인원 '+left,t.team); return; }
  if(RAID()){ if(t.c.mon){ finish(src); return; } if(t.summoned) return; /* 데스카운트: 레이드 난이도마다 정해진 수(소란 1 · 집결 2 · 결속 2 · 군주 3 · 위신 3)를 편 전체가 나눠 쓴다. 다 쓰면 그대로 쓰러져 있고, 모두 쓰러지면 진다 */ const rv=typeof raidDC==='number'?raidDC:2; if(rv<=0){ msg(short(t)+' 쓰러짐 · 데스카운트가 없다',t.team,true); if(!ents.some(o=>o.team===t.team&&!o.summoned&&(!o.dead||o.revWait))){ const bz=ents.find(o=>o.c.mon&&!o.dead); if(bz){ msg('모두 쓰러졌다',1,true); finish(bz); } } return; } t.revWait=true; raidDC=rv-1; msg(short(t)+' 10초 뒤 부활 · 남은 데스카운트 '+(rv-1),t.team,true); after(10,()=>{ if(over) return; const q=spawnAt(t.team,t.slot||0),n=mk(t.key,t.team,q.x,q.y); n.slot=t.slot||0; n.dealt=t.dealt; n.ultUsed=t.ultUsed; n.id=t.id; n.net=t.net; n.pname=t.pname; n.left=t.left; if(typeof onRespawn==='function') onRespawn(n,t); const i=ents.indexOf(t); ents[i]=n; if(t===me) me=n; msg(short(n)+' 부활',n.team); sfx('respawn'); burst(n.x,n.y,18,'rgb('+TC[n.team]+')',5); }); return; }
  if(score[src.team]>=GOAL()){ finish(src); return; }
  msg(short(t)+' 3초 뒤 부활 · '+score[0]+' : '+score[1],t.team);
  after(3,()=>{ const q=spawnAt(t.team,t.slot||0),n=mk(t.key,t.team,q.x,q.y); n.slot=t.slot||0; n.dealt=t.dealt; n.ultUsed=t.ultUsed; n.id=t.id; n.net=t.net; n.pname=t.pname; n.left=t.left; if(typeof onRespawn==='function') onRespawn(n,t); const i=ents.indexOf(t); ents[i]=n; if(t===me) me=n; else if(t===foe) foe=n; msg(short(n)+' 부활',n.team); sfx('respawn'); burst(n.x,n.y,18,'rgb('+TC[n.team]+')',5); }); }
const foes=e=>{ const a=ents.filter(o=>o.team!==e.team&&!o.dead); return a.length>1?a.sort((p,q)=>Math.hypot(p.x-e.x,p.y-e.y)-Math.hypot(q.x-e.x,q.y-e.y)):a; };
const allies=e=>ents.filter(o=>o.team===e.team&&!o.dead&&o!==e);
const seen=e=>{ const a=foes(e); return a.find(x=>!has(x,'stealth'))||a[0]; };
let teamN=1,gf='전체'; /* 대돌격(mode 5): 용사 넷과 마왕 하나. raidBoss() = 내가 마왕인가. sideN(팀) = 그 팀의 사람 수 */
const raidBoss=()=>OPT.raid==='boss',RAID=()=>mode===6&&!practice&&typeof MONS!=='undefined'&&!!CH[OPT.mon],sideN=tm=>RAID()?(tm?1:teamN):mode===5&&!practice?(tm===(raidBoss()?0:1)?1:4):TN();
const TN=()=>practice?1:(mode===5?4:teamN), GOAL=()=>mode===4?1e9:mode===1?1:(TN()>1?3*TN():3);
const spawnAt=(team,i)=>{ const a=i?((i%2?1:-1)*Math.ceil(i/2)*2.6):0,b=(team?-1:1)*((MAP.spawn||6)+(i?1.5:0)); return LAND?{x:W/2-b,y:H/2+a}:{x:W/2+a,y:H/2+b}; };
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const norm=(x,y)=>{const d=Math.hypot(x,y)||1;return{x:x/d,y:y/d}};
const clamp=e=>{ if(feats.length&&e.z<3) for(const f of feats) if(f.solid){ const dx=e.x-f.x,dy=e.y-f.y,d=Math.hypot(dx,dy),m=f.r+R; if(d<m){ if(d<.001) e.x=f.x+m; else { e.x=f.x+dx/d*m; e.y=f.y+dy/d*m; } } } e.x=Math.max(R,Math.min(W-R,e.x));e.y=Math.max(R,Math.min(H-R,e.y))};
const moveDir=e=>e.aimMan>now?e.aim:((e.mv.x||e.mv.y)?norm(e.mv.x,e.mv.y):e.aim);
function knock(t,from,d){ if(t.dead||t.c.heavy) return; const n=norm(t.x-from.x,t.y-from.y); t.x+=n.x*d; t.y+=n.y*d; clamp(t); }
function air(t,h){ if(t.dead||t.c.heavy) return; t.vz=Math.max(t.vz,Math.sqrt(2*G*h)); t.launched=true; say(t,'에어본','#f0b458'); }
function down(t){ if(t.z>0.05){ t.z=0; t.vz=0; t.launched=false; say(t,'추락','#f0b458'); return true; } return false; }
const airtime=h=>2*Math.sqrt(2*h/G);
function jump(e){ if(!canMove(e)||e.z>0.01||has(e,'nojump')) return; e.vz=Math.sqrt(2*G*1.25*(has(e,'jumpup')?(has(e,'jumpup').v||1.5):1)); if(e===me) sfx('jump'); }
const zok=(e,t,tol)=>Math.abs((t.z||0)-(e.z||0))<=(tol||2);
function zone(owner,z){ z.owner=owner; z.until=now+z.dur; z.acc=0; zones.push(z); return z; }
function wall(owner,x,y,w,h,dur){ walls.push({x0:x-w/2,y0:y-h/2,x1:x+w/2,y1:y+h/2,until:now+dur,team:owner.team}); }

/* ───── 꼬리표 낱말 ───── */
function effects(e,t,o){ if(!o||t.dead) return;
  if(o.slow) add(t,'slow',o.slow[1],o.slow[0],{by:e}); if(o.stun) add(t,'stun',o.stun,0,{by:e}); if(o.silence) add(t,'silence',o.silence,0,{by:e}); if(o.root) add(t,'root',o.root,0,{by:e});
  if(o.blind) add(t,'blind',o.blind,0,{by:e}); if(o.vuln) add(t,'vuln',o.vuln[1],o.vuln[0],{by:e}); if(o.disarm) add(t,'disarm',o.disarm,0,{by:e});
  if(o.air) air(t,o.air); if(o.knock) knock(t,e,o.knock); if(o.pull) knock(t,e,-o.pull); }
function strike(e,t,dmg,label,o){ o=o||{}; let d=typeof dmg==='function'?dmg(t):dmg;
  /* 마왕은 체력 비례 피해를 절반만 받는다: 체력을 0으로 놓고 다시 셈해 비례분을 가려낸다 */
  if((t.boss||t.c.mon)&&typeof dmg==='function'){ try{ const z=Object.create(t); z.hp=0; z.max=0; const d0=dmg(z); if(isFinite(d0)&&d>d0) d=d0+(d-d0)*(t.c.mon?(typeof monPct==='function'?monPct(t):.5):.5); }catch(x){} } /* 보스 몬스터에게는 체력 비례분을 체력 500 기준으로 환산한다 */ if(o.pre) o.pre(t); const ok=damage(e,t,d,label,{skill:!o.basic,basic:o.basic,cold:o.cold,hpd:(t.boss||t.c.mon)&&typeof dmg==='function'}); effects(e,t,o);   /* hpd: 체력 비례분을 이미 줄였다(두 번 줄이지 않는다) */
  /* 기본 넉백: 투사체가 아닌 스킬이 맞았고, 카드에 밀치기·당기기가 따로 없을 때 */
  if(ok&&!PH&&!o.basic&&o.knock===undefined&&!o.pull&&CFG.kb>0&&!t.dead&&!has(t,'grab')) knock(t,KO||e,CFG.kb); if(o.post&&!t.dead) o.post(t); if(e.c.onSkillHit&&!o.basic&&!t.dead) e.c.onSkillHit(e,t,label); return ok; }
const S={
  arc(e,r,dmg,label,o){ o=o||{}; const half=(o.half||60)*Math.PI/180,a=Math.atan2(e.aim.y,e.aim.x); fx.push({k:'arc',x:e.x,y:e.y,a,r,half,t0:now,team:e.team,col:e.c.col,sweep:true,lab:label,src:e,v:o.v,el:o.el});
    const hit=foes(e).filter(t=>{const d=dist(e,t); if(d>r+(t.rad||R)||!(o.zfree||zok(e,t))) return false; if(d<.7+(t.rad||0)) return true; let da=Math.atan2(t.y-e.y,t.x-e.x)-a; da=Math.atan2(Math.sin(da),Math.cos(da)); return Math.abs(da)<=half;});
    hit.forEach(t=>strike(e,t,dmg,label,o)); hitFeats(e,f=>{ const d=Math.hypot(f.x-e.x,f.y-e.y); if(d>r+f.r) return false; let da=Math.atan2(f.y-e.y,f.x-e.x)-a; da=Math.atan2(Math.sin(da),Math.cos(da)); return d<f.r+.7||Math.abs(da)<=half+.2; },dmg); return hit; },
  circle(e,r,dmg,label,o,at){ o=o||{}; const p=at||{x:e.x,y:e.y},zr={z:at?(at.z||0):e.z}; fx.push({k:'circle',x:p.x,y:p.y,r,t0:now,team:e.team,col:e.c.col,ring:true,lab:label,src:e,v:o.v,el:o.el});
    const hit=foes(e).filter(t=>Math.hypot(t.x-p.x,t.y-p.y)<=r+(t.rad||R)&&(o.zfree||zok(zr,t))); KO=at?p:null; try{ hit.forEach(t=>strike(e,t,dmg,label,o)); } finally { KO=null; } hitFeats(e,f=>Math.hypot(f.x-p.x,f.y-p.y)<=r+f.r,dmg); return hit; },
  seg(e,p0,p1,w,dmg,label,o){ o=o||{}; fx.push({k:'seg',x0:p0.x,y0:p0.y,x1:p1.x,y1:p1.y,w,t0:now,team:e.team,col:e.c.col,lab:label,src:e,v:o.v,el:o.el});
    const dx=p1.x-p0.x,dy=p1.y-p0.y,L=dx*dx+dy*dy||1;
    const hit=foes(e).filter(t=>{let u=((t.x-p0.x)*dx+(t.y-p0.y)*dy)/L;u=Math.max(0,Math.min(1,u));return (o.zfree||zok(e,t))&&Math.hypot(t.x-(p0.x+u*dx),t.y-(p0.y+u*dy))<=w/2+(t.rad||R);});
    hit.forEach(t=>strike(e,t,dmg,label,o)); hitFeats(e,f=>{ let u=((f.x-p0.x)*dx+(f.y-p0.y)*dy)/L; u=Math.max(0,Math.min(1,u)); return Math.hypot(f.x-(p0.x+u*dx),f.y-(p0.y+u*dy))<=w/2+f.r; },dmg); return hit; },
  line(e,len,dmg,label,o){ return S.seg(e,{x:e.x,y:e.y},{x:e.x+e.aim.x*len,y:e.y+e.aim.y*len},1.4,dmg,label,o); },
  proj(e,dir,p){ shotSnd(e); e.shotT=now; const sp=p.speed||28;
    /* 컴퓨터는 보통·어려움에서 움직이는 상대의 앞을 겨눠 쏜다(보통은 절반만) */
    if(diff>0&&e!==me&&!e.net&&dir===e.aim&&!p.home){ const t=seen(e); if(t&&!has(t,'stealth')&&canMove(t)&&(t.mv.x||t.mv.y)){ const D=dist(e,t),tm=Math.min(.6,D/sp)*(diff===2?.9:.45),m=norm(t.mv.x,t.mv.y),v=speed(t)*Math.min(1,Math.hypot(t.mv.x,t.mv.y)),px=t.x+m.x*v*tm-e.x,py=t.y+m.y*v*tm-e.y; if(Math.hypot(px,py)>.3) dir=norm(px,py); } } projs.push(Object.assign({x:e.x,y:e.y,sx:e.x,sy:e.y,z0:e.z,range0:p.range||20,z:e.z,vx:dir.x*sp,vy:dir.y*sp,sp,left:p.range||20,owner:e,hit:new Set()},p)); },
  blink(e,dir,d){ const p0={x:e.x,y:e.y}; e.x+=dir.x*d; e.y+=dir.y*d; clamp(e); return p0; },
  leap(e,dir,d,spd,end,flat){ const v=spd||22; if(d<=0.01){ if(end) end(); return; } e.dash={vx:dir.x*v,vy:dir.y*v,until:now+d/v,end}; if(!flat&&e.z<0.01) e.vz=Math.sqrt(2*G*0.6); },
  focus(e,t){ e.busy=now+t; add(e,'focus',t); },
  chant(e,t){ e.chant=now+t; add(e,'focus',t); }
};

/* ───── 판 ───── */
const CALLS=`· 스킬 수치(피해, 대기시간, 칸, 초, %)는 카드 원문 그대로 옮겼다. 캐릭터마다 다르게 처리한 것은 스킬 보기 화면 맨 아래에 있다.
· 직업 체력·기본 공격(2023-03-17 직업 채널): 전사 500/20, 수호자 600/16, 마법사 400/14, 암살자 400/24, 지원가 500/16, 척후병 450/18.
· 궁극기(스타 시커)는 한 판에 한 번만 쓸 수 있다(5판 3선승에서도 통틀어 한 번).
· 5판 3선승: 쓰러지면 3초 뒤 처음 자리에서 체력이 가득 찬 채 부활한다. 쓰러진 쪽의 스택·대기시간은 처음으로 돌아가고, 처치한 쪽은 그대로 이어 간다. 먼저 3번 처치하면 이긴다.
· 1칸 = 블록 하나. 기본 경기장(시험장) 26×38칸(가로 화면에서는 38×26칸). 중력 32칸/초², 점프 1.25칸. 에어본은 적힌 칸 수만큼 띄우고, 떠 있는 동안 이동만 30%로 준다.
· 근접·범위 공격은 높이 차 2칸 안, 투사체는 1.2칸 안에서만 맞는다. 도약은 0.6칸쯤 뜨고 돌진은 뜨지 않는다.
· 부채꼴은 좌우 60도, 직선과 경로선상은 폭 1.4칸(카드에 폭이 없음). 투사체 기본 속도 28칸/초, 사거리 20칸.
· 공격은 가까운 적 쪽으로 나가고, 순간이동·도약·돌진은 스틱 방향(스틱을 놓으면 적 쪽)으로 간다.
· 스킬 범위와 투사체는 캐릭터마다 고유한 색으로 칠하고, 테두리만 팀 색(나 청록, 상대 붉은색)이다. 투사체는 직업마다 모양이 다르다(척후병 화살, 마법사·지원가 구슬, 나머지 마름모).
· 카드에 이름이 있는 상태(태도, 설화, 병기 …)에 들어가면 머리 위에 【이름】이 뜨고, 체력 줄 아래에 남은 시간과 함께 계속 보인다. 패시브가 발동하면 경기장 아래 가운데 칸에 짧게 뜬다.
· 연습: 상대 칸의 캐릭터가 샌드백이 된다. 체력(100~5000 또는 무한)과 행동(가만히·걸어다님·반격)을 고르고, ≡ 메뉴에서 대기시간 초기화·궁극기 조건 무시·체력 채우기를 쓸 수 있다.
· 어려움의 컴퓨터는 날아오는 투사체를 가끔 점프로 피한다. 고른 캐릭터와 설정은 이 기기에 기억된다.
· 겉모습: 무기는 카드에 적힌 대로(창·도끼·산탄총·두 낫·양손 방패 …) 그렸고, 머리색·옷·속성 색은 카드에 없어 정해 넣었다. 발밑의 금색 고리는 궁극기 조건이 얼마나 찼는지, 등 뒤의 점은 탄환·화살 같은 자원이다.
· 컴퓨터는 보통·어려움에서 캐릭터마다 다른 순서로 스킬을 쓴다(쉬움은 사거리만 본다).
· 멸화에 걸리면 화면 위아래가 타오르고, 병세에 걸리면 화면이 울렁인다.
· 재림: 캐릭터를 고른 뒤 '재림 켜기'를 누르면 그 캐릭터의 재림 카드로 싸운다(재림 카드가 있는 캐릭터만). 재림 카드에는 궁극기가 없다.
· 다인전(2대2·3대3·5대5): 우리 팀·상대 팀 칸을 눌러 팀원을 직접 고를 수 있고, 안 고른 칸은 무작위다. 아군도 컴퓨터가 움직인다. 모두 가장 가까운 적을 노리고, 위쪽 체력 줄의 상대도 가장 가까운 적으로 바뀐다. 아군에게 주는 효과(지원가의 회복·보호막·버프, 기사 서임 등)는 주변 아군에게 든다.
· 신화급은 스킬이 많아 5~8번 칸이 더 생긴다(PC에서는 5·6·7·8 키). 신화 스킬은 궁극기와 달리 재사용 대기시간이 있어 여러 번 쓸 수 있다. 고정 피해는 저항·보호막·무적·피해 감소를 모두 무시한다.
· PC 조작: WASD 이동, 1·2 일반 스킬, 3 각성(초월), 4 궁극기, Shift 웅크리기, Space 점프, 마우스 좌클릭 기본기(누르고 있으면 계속 친다), Esc 일시정지. 마우스를 움직이면 그때부터 마우스가 가리키는 쪽으로 조준한다. 상대가 선 자리에 떨어지는 스킬은 조준과 상관없다.
· 조준: 스킬 버튼을 누른 채 밀면 방향 화살표가 뜨고, 손을 떼면 그쪽으로 쓴다. 밀지 않고 떼면 상대 쪽으로 쓴다. 기본기 버튼도 누른 채 밀면 그쪽으로 휘두른다. 상대가 선 자리에 떨어지는 스킬(서리검·매직 볼트 등)은 조준과 상관없다.
· 기동력·저항 같은 수치 효과: 같은 효과가 다시 걸리면 겹쳐 쌓이지 않고 시간만 새로 된다(예: '피격시마다 1초간 기동력 20% 증가'는 여러 번 맞아도 20%). 서로 다른 효과끼리는 더해진다. 둔화는 가장 센 것 하나만 든다.
· 침묵: 스킬과 궁극기를 못 쓴다. 기본 공격은 할 수 있다(가나안은 기본 공격도 못 한다).
· 넉백: 기본 공격 0.3칸. 투사체가 아닌 스킬(근접·범위)은 카드에 밀치기·당기기가 따로 없으면 기본 넉백 0.5칸이 든다(설정에서 바꾸거나 끌 수 있다). #밀치기가 적힌 스킬은 적힌 칸 수대로, 투사체는 넉백이 없다. 장판의 지속 피해와 도트 피해에는 넉백이 없다.
· 기본 공격: 0.5초마다, 손이 닿는 거리 3칸, 부채꼴 좌우 37.5도(간격과 거리는 설정에서 바꿀 수 있다).
· 다회 타격: 같은 사람이 같은 대상에게 한순간에 여러 번 피해를 주면 0.07초씩 띄워 차례로 들어간다(총 피해는 같다).
· 피해 숫자 색: 내가 준 피해는 기본 공격 흰색 · 스킬 노란색 · 패시브 피해 옥색(숫자 옆에 패시브 이름이 작게 붙는다) · 그 밖의 추가·지속 피해 주황색 · 고정 피해 보라색 · 보호막에 다 막힌 피해 푸른색. 우리 팀이 받은 피해는 같은 갈래의 붉은 계열이다. 숫자는 대상 좌우로 번갈아 뜨고, 이미 떠 있으면 그 위에 쌓인다. 상태 이름은 머리 위 가운데에 쌓인다.
· 여러 발 투사체의 피해는 적힌 숫자를 발 수로 나눴다(합이 카드 숫자).
· 쇠약 = 기본 공격 -4, 스킬 -2. 은신 = 상대 조준이 따라오지 않음. 실명 = 화면이 어두워짐(컴퓨터는 자주 헛손질). 발광·멸화 = 표시만.
· 지원가의 아군 대상 효과는 1대1이라 대부분 빈다.
· 고화 33명, 서사 51명, 전설 39명, 신화 6명, 히든 5명과 재림 카드가 들어 있다.
· 웅크리고 있어야 하는 캐릭터(듀크·키비·라사 등)는 웅크리기 버튼을 누르고 있으면 된다(PC는 Shift를 누르고 있기).
· 가로 화면: 휴대폰을 눕히면(또는 '전투 시작'을 누르면 전체 화면·가로로 바뀌는 기기에서는 자동으로) 경기장이 38×26칸으로 눕고, 내가 왼쪽·상대가 오른쪽에서 시작한다. 체력 줄은 위 양쪽, 스틱은 왼쪽 아래, 버튼은 오른쪽 아래에 얹힌다. 세로로 들고 시작하면 26×38칸 세로 경기장이다. 설정에서 방향을 자동·가로 고정·세로 고정으로 바꿀 수 있다. PC도 창이 넓으면 경기장이 눕는다.
· 맵 13개: 시험장(기본) · 결투장(좁음) · 대평원(넓음) · 기둥 숲 · 폭풍의 눈 · 무너진 유적 · 오아시스 · 바람골 · 가시 정원 · 차원문 회랑 · 대투기장 · 수렁 늪지 · 협곡. 기둥은 걸음과 투사체를 막고(범위 스킬은 못 막음, 3칸 넘게 뜨면 넘어감), 폭풍은 20초 뒤부터 안전한 원이 줄어 밖에서는 1초마다 체력 -8(1 아래로는 안 내려감)이다. 맵 효과는 카드에 없는 것이라, 수치를 잴 때는 시험장을 쓴다.
· 은신: 컴퓨터는 은신한 상대를 대개 놓치지만, 보통·어려움에서는 반 초마다 가끔(25%·45%) 있을 법한 자리를 어림해 친다.
· 레이드: 우리 편(1·2·3·5명)이 보스 몬스터 하나와 싸운다. 보스는 2025-08 대마투연무의 마석 골렘 · 초 거대 마석 골렘 · 여덟 머리의 뱀이고 스킬 수치는 카드 그대로다. 체력은 '시험장 맞춤'(인원수에 맞춰 줄인 값)과 '카드 그대로' 가운데 고른다. 5분 안에 못 잡으면 지고, 쓰러지면 10초 뒤 부활하지만 데스카운트를 하나 쓴다. 데스카운트는 팀 전체가 나눠 쓰고, 레이드 난이도마다 다르다(소란 1 · 집결 2 · 결속 2 · 군주 3 · 위신 3). 다 쓴 뒤 모두 쓰러지면 진다. 보스는 밀려나거나 뜨지 않고 상태이상은 절반만 가며, 체력 비례 피해는 체력 500 기준으로 환산해 받는다(카드에 없어 정한 것). 이기면 카드의 처치 보상·물욕 보상을 확률대로 굴려 보여 준다.
· 대돌격(2023-06-14 규칙): 용사 넷과 마왕 하나. 마왕은 체력 5배 · 재사용 대기시간 절반 · 체력 비례 피해 절반. 용사는 마왕 처치, 마왕은 용사 전멸이 승리 조건이고 부활은 없다. 내가 용사일지 마왕일지 고른다. 신화 캐릭터는 마왕이 될 수 없어, 마왕 자리에 신화가 오면 역할이 바뀐다. 체력 비례 피해 절반은 스킬 피해 식에 든 비례분에만 든다(과열·붕괴처럼 따로 들어가는 비례 피해에는 아직 안 든다).
· 점령전: 맵 가운데 지점에 한 팀만 서 있으면 1초에 1점, 40점 먼저. 쓰러져도 3초 뒤 부활한다. 1대1·다인전 모두 된다.
· 피해 그래프: 결과 화면에 그 판에 나온 모두의 준 피해가 막대로 뜬다(막대 안의 옅은 띠는 패시브로 준 몫). 스킬 표의 줄에도 막대가 깔린다.
· 무작위 등급: '무작위에 나올 등급'에서 켜 둔 등급만 무작위(내 캐릭터 · 상대 · 다인전 빈 칸)에 나온다.
· 화면 짜임: 고르는 화면은 대전 · 캐릭터 · 함께 · 나락 · 가방 · 기록 · 설정 일곱 쪽이다(세로는 아래 탭, 가로는 왼쪽 탭). 나·상대 칸과 전투 시작 버튼은 늘 보인다. 캐릭터 쪽에서는 이름으로 찾을 수 있고, 고른 캐릭터가 '최근' 줄에 남는다. 뒤로 가기는 열린 것부터 닫고 싸우는 중에는 멈춘다. 설정에서 조작 버튼 크기와 왼손 배치를 바꾼다.
· 친구와 함께: 고르는 화면의 '함께' 쪽에서 방을 만들거나 방 코드로 들어간다. 전투는 방장 기기에서 돌아가고 들어온 사람은 화면을 받아 그리므로, 들어온 쪽은 조작이 조금 늦게 먹을 수 있다. 방장이 화면을 끄거나 멈추면 모두 멈춘다.
· 세계관: 스킬 보기 화면 아래에 그 인물의 세계관 글과 함께 나오는 인물이 붙는다.
· 길잡이: 스킬 보기 화면 맨 위에 '처음 잡는다면' 요약이 붙고, 연습에서는 버튼을 하나씩 눌러 보는 할 일 목록이 뜬다(설정에서 끌 수 있다).
· 조합 캐릭터 만들기: 설정 쪽에서 스킬 네 칸(직접 만들기 또는 기존 캐릭터의 스킬 가져오기), 권능 3칸, 특전 2칸으로 캐릭터를 만든다. 권능·특전은 2026년 카드 가운데 시험장에서 통하는 것(금강지체, 패왕의 그릇, 영혼의 그릇, (僞)영웅의 기상, 연격성, 한계 해방 등)을 카드 수치 그대로 넣었다. 가져온 스킬은 원래 캐릭터의 패시브가 따라오지 않아 조건을 못 채울 수 있으니 '조건 무시'를 켤 수 있다. 이 기기에만 남고, 친구와 함께에서는 쓸 수 없다.
· 카드로 캐릭터 만들기: 설정 쪽에서 카드 원문을 붙여 넣으면 스킬 초안이 만들어져 시험장에 들어간다. 초안은 이 기기에만 남고, 친구와 함께에서는 쓸 수 없다.
· 대전표: 설정 쪽의 '대전표'에서 컴퓨터끼리 모두 붙여 캐릭터별 승률과 상대별 전적을 본다.
· 이동 스틱은 화면 왼쪽 아무 데나 누르면 그 자리에 생긴다(설정에서 제자리로 바꿀 수 있다).
· 설정 · 화면과 타격감: 그래픽 품질(자동은 버벅이면 해상도를 낮춤), 스킬 윤곽선, 화면 흔들림, 타격 멈칫, 피격 테두리, 피해 숫자, 진동을 켜고 끌 수 있다. 싸우는 중에는 ≡ 메뉴에서도 바꾼다.`;
function mk(key,team,x,y){ const c=CH[key]; const e={id:++UID,key,c,team,x,y,rad:c.rad||0,aim:LAND?{x:team?-1:1,y:0}:{x:0,y:team?1:-1},mv:{x:0,y:0},hp:c.hp,max:c.hp,atk:c.atk,st:[],sh:[],cd:{b:0,n1:0,n2:0,aw:0,ult:0,crouch:0,x1:0,x2:0,x3:0,x4:0},busy:0,chant:0,free:0,lastFight:-99,dash:null,ultUsed:false,z:0,vz:0,launched:false,dealt:{},dead:false,ai:{t:0,side:1,sideT:0}}; c.init(e); return e; }
const KIND={n1:'일반',n2:'일반',aw:'각성',ult:'궁극',crouch:'웅크리기'};
function begin(){ loop.err=null; bgmStop(); chaosUntil=0; banner=null; parts=[]; shake=0; procs=[]; lastP.clear(); draw.k=-1; now=0; projs=[]; fx=[]; floats=[]; zones=[]; walls=[]; Q=[]; over=null; paused=false; score=[0,0]; msgs=[];
  if(mode===5&&!practice&&!OPT.myth&&CH[raidBoss()?kOf('me'):kOf('foe')].cls==='신화'&&CH[raidBoss()?kOf('foe'):kOf('me')].cls!=='신화'){ OPT.raid=raidBoss()?'hero':'boss'; modeNote(); }
  landSet(); LAND=arenaLand(); mapSet();
  { const a=home(0,practice?3:(MAP.spawn||6)),b=home(1,practice?3:(MAP.spawn||6)); me=mk(kOf('me'),0,a.x,a.y); foe=mk(RAID()?OPT.mon:kOf('foe'),1,b.x,b.y); if(RAID()){ foe.max=foe.hp=monHp(OPT.mon); if(!(typeof TW!=='undefined'&&TW&&TW.on)) msg([['보스 ','#ff7d8c'],[short(foe),'#fff6d6'],[' · 체력 '+foe.max,'#97a1cf']],1,true); } } ents=[me,foe]; me.slot=0; foe.slot=0; if(TN()>1){ const pick=(tm,i)=>{ const k=(tm?sel.fo:sel.al)[i-1]; return k&&CH[k]&&!CH[k].re?k:null; },used=new Set([sel.me,sel.foe]); for(const tm of [0,1]) for(let i=1;i<sideN(tm);i++){ const k=pick(tm,i); if(k) used.add(k); }
    const pool=randPool(used).sort(()=>Math.random()-.5); while(pool.length<10) pool.push(...Object.keys(CH).filter(k=>!CH[k].re&&CH[k].cls!=='신화').sort(()=>Math.random()-.5));
    /* 1.8.6 자유 대전(혼자 · 연습 아님 · 등반 같은 콘텐츠 아님)의 빈 칸 무작위는 양쪽 편 모두 가진 캐릭터 가운데서, 한 편 안에서는 겹치지 않게 고른다.
       모자라면 판을 열기 전에 막는다(game/v1.8.6.js). 멀티 · 연습 · 콘텐츠는 예전처럼 모든 캐릭터에서 */
    const free=typeof freePlay==='function'&&freePlay(),own=free?ownedKeys():null,okG=k=>OPT.rg.split(',').includes(CH[k].grade);
    const mineP=tm=>{ const taken=new Set([tm?sel.foe:sel.me]); for(let i=1;i<sideN(tm);i++){ const k=pick(tm,i); if(k) taken.add(k); } return own.filter(k=>!taken.has(k)).sort(()=>Math.random()-.5).sort((a,b)=>okG(b)-okG(a)); },P=free?[mineP(0),mineP(1)]:null;
    for(const tm of [0,1]) for(let i=1;i<sideN(tm);i++){ const q=spawnAt(tm,i),n=mk(pick(tm,i)||(P&&P[tm].length?P[tm].shift():pool.pop()),tm,q.x,q.y); n.slot=i; ents.push(n); } ents.forEach(x=>x.busy=1.5); } dlog=[]; total=0; best=0; combo.n=0; pFree=false; $('p-free').textContent='궁극기 조건 무시: 끔';
  if(practice) sand(foe); else { me.busy=foe.busy=1.5; }
  if(NET.host&&!practice) NET.afterSpawn();
  if(mode===5&&!practice){ const bz=raidBoss()?me:foe; bz.boss=true; bz.max=bz.hp=bz.c.hp*5; msg([['마왕 ','#ff7d8c'],[short(bz),'#fff6d6'],[' · 체력 '+bz.max,'#97a1cf']],bz.team,true); }
  uiBegin();
  $('sel').hidden=true; $('res').hidden=true; $('menu').style.display='block'; running=true; fit(); fire('begin'); if(NET.host&&!practice) NET.start(); last=performance.now(); requestAnimationFrame(loop); }
/* 판을 시작할 때의 화면 채비: 단추 이름·체력 줄 이름. 멀티에서 들어온 쪽도 이걸 쓴다 */
function uiBegin(){
  document.body.classList.toggle('xs',!!me.c.skills.x1);
  document.querySelectorAll('.ponly').forEach(x=>x.hidden=!practice);
  for(const [id,e] of [['hb-me',me],['hb-foe',foe]]){ const n=$(id).querySelector('.nm'); n._t=e.c.name; n.textContent=e.c.name; }   /* 이름은 hud()가 setT로 고친다(화면용 상대는 ui/fight.js) */
  document.querySelectorAll('.sk').forEach(b=>{ const s=b.dataset.s; b.className='sk';
    if(s==='b'){ b.innerHTML='기본기<small>공격 '+(+me.atk||0)+'</small><span class="cd"></span>'; return; } if(s==='jump'){ b.innerHTML='점프<small>1.25칸</small><span class="cd"></span>'; return; }
    const k=me.c.skills[s]; b.hidden=!k; if(k) b.innerHTML=esc(k.name)+'<small class="kind">'+esc(k.kind||KIND[s])+(k.cd>=1?' '+k.cd+'초':'')+'</small><small class="need">'+esc(k.need||'')+'</small><span class="cd"></span>'; });
}
function sand(e){ e.max=e.hp=sandInf?1e9:sandHp; e.sand=true; }
function finish(winner){ if(over) return; over={winner,t:now}; if(benching) return; fire('end',winner); setTimeout(showResult,900); }
/* 결과 화면 딜량 그래프: 판에 나온 모두를 준 피해 순으로. 막대 색은 캐릭터 색, 이름 색은 편 색. 막대 안의 옅은 띠는 패시브로 준 몫 */
function chart(){ const L=ents.filter(e=>e&&e.dealt).map(e=>{ let sum=0,pas=0; for(const k in e.dealt){ sum+=e.dealt[k]; if(passiveOf(e,k)) pas+=e.dealt[k]; } return {e,sum,pas}; }).sort((a,b)=>b.sum-a.sum),mx=Math.max(1,...L.map(x=>x.sum)),tt=[0,0]; L.forEach(x=>tt[x.e.team]+=x.sum);
  return L.map(x=>'<div class="cb"><span class="cn" style="color:rgb('+TC[x.e.team]+')">'+(x.e===me?'나 · ':'')+(x.e.boss?'♛ ':'')+short(x.e)+(x.e.pname?' ('+esc(x.e.pname)+')':'')+'</span><div class="ct"><i style="width:'+(100*x.sum/mx).toFixed(1)+'%;background:'+x.e.c.col+'"><u style="width:'+(x.sum?100*x.pas/x.sum:0).toFixed(1)+'%"></u></i></div><b>'+Math.round(x.sum)+'</b></div>').join('')
    +(L.length>2?'<p class="sub" style="margin-top:6px">우리 팀 합계 '+Math.round(tt[0])+' · 상대 팀 합계 '+Math.round(tt[1])+'</p>':''); }
function tbl(e){ const rows=Object.entries(e.dealt).sort((a,b)=>b[1]-a[1]); const sum=rows.reduce((s,r)=>s+r[1],0),mx=Math.max(1,...rows.map(r=>r[1]));
  return '<tr><th>스킬</th><th>준 피해</th></tr>'+rows.map(r=>'<tr><td style="background:linear-gradient(90deg,rgba('+TC[e.team]+',.16) '+(100*r[1]/mx).toFixed(1)+'%,transparent 0)">'+esc(r[0])+(passiveOf(e,r[0])?' <span style="color:#7df0d2;font-size:11px">패시브</span>':'')+'</td><td>'+Math.round(r[1])+'</td></tr>').join('')+'<tr><td><b>합계</b> · 초당 '+(sum/Math.max(1,over.t)).toFixed(1)+'</td><td><b>'+Math.round(sum)+'</b></td></tr>'; }
function showResult(){ if(!over) return; running=false; wakeOff(); $('menu').style.display='none'; const win=!!over.winner&&over.winner.team===0;
  $('r-small').textContent=over.winner?(win?'VICTORY':'DEFEAT'):(practice?'PRACTICE':'AETHER'); $('r-title').textContent=over.winner?(win?'승리':'패배'):(practice?'연습 끝':'중단'); $('res').dataset.result=over.winner?(win?'win':'lose'):(practice?'practice':'stop'); $('r-sub').textContent=(mode===4?'점령 '+cap[0]+' : '+cap[1]+' · ':'')+(mode>1?'처치 '+score[0]+' : '+score[1]+' · ':'')+over.t.toFixed(1)+'초 · 남은 체력 나 '+Math.ceil(me.hp)+' / 상대 '+Math.ceil(foe.hp);
  if(over.winner) sfx(win?'win':'lose'); $('r-me-h').textContent='나 · '+me.c.name; $('r-foe-h').textContent='상대 · '+foe.c.name; $('r-loot').innerHTML=RAID()&&typeof lootHtml==='function'?lootHtml(win):''; $('r-chart').innerHTML=chart(); $('r-me').innerHTML=tbl(me); $('r-foe').innerHTML=tbl(foe); $('res').hidden=false; $('res').scrollTop=0; }

/* ───── 행동 ───── */
function basic(e){ /* 기본 공격은 침묵 중에도 된다(스킬만 막힌다) */ if(!canAct(e)||e.chant>now) return; if(e.c.altBasic&&e.c.altBasic(e)) return; if(e.cd.b>0) return; e.cd.b=CFG.atkInt; swingSnd(e); e.swingT=now; e.swingN=(e.swingN||0)+1; if(e.c.onBasicTry) e.c.onBasicTry(e);
  const a=Math.atan2(e.aim.y,e.aim.x),half=37.5*Math.PI/180 /* 좌우 37.5도: 예전 50도에서 25% 좁혔다 */; fx.push({k:'arc',x:e.x,y:e.y,a,r:CFG.reach,half,t0:now,team:e.team,thin:true,src:e,lab:'기본 공격'});
  const hit=foes(e).filter(t=>{const d=dist(e,t); if(d>CFG.reach+(t.rad||R)||!zok(e,t)) return false; if(d<.7) return true; let da=Math.atan2(t.y-e.y,t.x-e.x)-a; da=Math.atan2(Math.sin(da),Math.cos(da)); return Math.abs(da)<=half;});
  for(const t of hit){ const g=has(t,'grab'),g2=has(e,'grab'); if((g&&g.by===e)||(g2&&g2.by===t)) continue; damage(e,t,e.atk,'기본 공격',{basic:true}); if(e.c.basicBonus&&!t.dead) e.c.basicBonus(e,t); if(!t.dead&&!has(t,'grab')) knock(t,e,.3); }
  hitFeats(e,f=>{ const d=Math.hypot(f.x-e.x,f.y-e.y); if(d>CFG.reach+f.r) return false; let da=Math.atan2(f.y-e.y,f.x-e.x)-a; da=Math.atan2(Math.sin(da),Math.cos(da)); return Math.abs(da)<=half+.2; },e.atk);
  if(e.c.onBasic) e.c.onBasic(e,hit.filter(t=>!t.dead)); }
/* CASTGATE: 스킬이 나가기 직전에 묻는 문지기들. (e,slot,k)=>true 를 돌려주면 그 시전은 취소되고 대기시간만 돈다(역설 - 전지무능) */
const CASTGATE=[];
function cast(e,slot){ if(NET.client){ if(e===me) NET.cast(slot); return true; } if(e===me&&(e.net||e.tagOwner&&e.tagOwner!=='host')&&NET.host&&!NET.castNet) return false; if(e.dead) return false; /* intercept: 캐릭터가 단추 입력을 통째로 가로챈다(아몬의 기록) */ if(e.c.intercept&&!over&&e.c.intercept(e,slot)) return true; if(slot==='b') return basic(e); if(slot==='jump') return jump(e); const k=e.c.skills[slot]; if(!k) return false;
  const usable=canUse(e)||(k.whileChant&&canAct(e)&&!has(e,'silence')); const free=practice&&pFree&&e===me&&slot==='ult'; if(!usable||e.cd[slot]>0||(slot==='ult'&&e.ultUsed&&!free)||(k.can&&!k.can(e)&&!free)) return false; if(slot==='ult'&&!free) e.ultUsed=true;
  { const kd0=k.kind||KIND[slot]; for(const s2 of e.st.slice()){ if(!s2.onCast) continue; const r=s2.onCast(e,slot,kd0); if(r==='deny'){ say(e,'제한','#d7a6ff'); return false; } if(r===true){ e.cd[slot]=k.cd||0.5; if(slot==='ult'&&!free) e.ultUsed=true; return true; } } }
  for(const gate of CASTGATE){ if(gate(e,slot,k)){ e.cd[slot]=k.cd||0.5; return true; } }
  e.cd[slot]=k.cd||0.5; const kd=k.kind||KIND[slot];
  if(slot==='ult'){ msg([['★ '+short(e)+' >> ','#e3c377'],['('+kd+') : ','#e3c377'],[k.name,'#fff6d6']],e.team,true); if(e===me){ banner={who:e.c.name,skill:k.name,team:e.team,t0:performance.now(),e}; slowUntil=performance.now()+650; shake=.4; } else mini={who:short(e),skill:k.name,team:e.team,t0:performance.now()}; sfx('ult'); buzz([40,60,90]); burst(e.x,e.y,40,'#e3c377',8); }
  else if(k.cd>=1){ /* 다인전에서는 남의 스킬을 왼쪽 기록 대신 그 캐릭터 밑에 작게 띄운다 */ if(OPT.log==='all'||(OPT.log==='auto'&&(TN()<=1||e===me))) msg([[short(e)+'  ','rgb('+TC[e.team]+')'],[kd+' ',typeof kcol==='function'?kcol(k,slot):'#97a1cf'],[k.name,'#ffffff'],['  '+k.cd+'초','#8088ad']],e.team); else e.tag={n:k.name,t0:now}; castSnd(e,slot); }
  else say(e,k.name,e.team?'#ffb9c1':'#b6f1ff');
  e.castFx={t0:now,ult:slot==='ult'}; k.cast(e); if(e.c.onCast) e.c.onCast(e,slot); if(slot!=='crouch') for(const z of zones.slice()) if(z.onCast&&z.until>now&&Math.hypot(e.x-z.x,e.y-z.y)<=z.r) z.onCast(z,e,slot); fire('cast',e,slot,k); return true; }

/* ───── 컴퓨터 ───── */
const THINK=[0.6,0.3,0.12],MISS=[0.35,0.12,0];
function think(e,dt,noAct){ const t=seen(e); e.ai.sideT-=dt; if(e.ai.sideT<=0){ e.ai.side=Math.random()<.5?1:-1; e.ai.sideT=.8+Math.random()*1.2; }
  /* 은신한 상대: 대개는 놓치지만, 보통·어려움에서는 반 초마다 가끔(25%·45%) 있을 법한 자리를 어림해 친다. 절대 은신은 못 친다 */
  { const stl=t&&has(t,'stealth'); if(!t||stl){ let guess=false; if(stl&&stl.v!=='abs'&&diff>0){ e.ai.gT=(e.ai.gT||0)-dt; if(e.ai.gT<=0){ e.ai.gT=.5; if(Math.random()<[0,.25,.45][diff]){ guess=true; e.aim=norm(t.x+(Math.random()-.5)*3.2-e.x,t.y+(Math.random()-.5)*3.2-e.y); e.aimLock=now+.4; e.ai.t=0; } } }
      if(!guess){ e.mv={x:-e.aim.y*e.ai.side*.6,y:e.aim.x*e.ai.side*.6}; return; } } }
  const d=dist(e,t),want=(diff>0&&e.ai.want)||e.c.range,n=norm(t.x-e.x,t.y-e.y);
  const flee=diff===2&&e.hp<e.max*.25&&want<3&&Object.values(e.cd).filter(v=>v>1).length>=3;
  /* 물러날 때: 거리를 두는 캐릭터(유지 거리 4.5칸 이상)는 벽 쪽으로 곧장 달아나지 않고, 벽이 가까우면 가운데 쪽으로 휘어 돈다 */
  if(flee||d<want-1.5){ let ax=-n.x,ay=-n.y,sd=.6; if(diff>0&&(want>=4.5||flee)){ const cx=(W/2-e.x)/(W/2),cy=(H/2-e.y)/(H/2),edge=Math.max(Math.abs(cx),Math.abs(cy)); sd=.3;
      if(edge>.5){ const k=Math.min(1,(edge-.5)/.3),sg=(-n.y*cx+n.x*cy)>=0?1:-1,L=Math.hypot(cx,cy)||1; ax=ax*(1-k)+(-n.y*sg*.8+cx/L*.7)*k; ay=ay*(1-k)+(n.x*sg*.8+cy/L*.7)*k; e.ai.side=sg; e.ai.sideT=.6; } }
    e.mv={x:ax+(-n.y*e.ai.side)*sd,y:ay+(n.x*e.ai.side)*sd}; }
  else if(d>want+.4) e.mv={x:n.x,y:n.y}; else e.mv={x:-n.y*e.ai.side*.7,y:n.x*e.ai.side*.7};
  if(e.x<1.2||e.x>W-1.2||e.y<1.2||e.y>H-1.2){ const c=norm(W/2-e.x,H/2-e.y); e.mv.x+=c.x*.9; e.mv.y+=c.y*.9; }
  if(diff>0&&e.ai.anchor){ const A2=e.ai.anchor; if(Math.hypot(e.x-A2.x,e.y-A2.y)>A2.r){ const c=norm(A2.x-e.x,A2.y-e.y); e.mv.x+=c.x*1.2; e.mv.y+=c.y*1.2; } }
  if(diff>0&&e.ai.still&&!flee) e.mv={x:0,y:0};
  if(noAct) return;
  if(diff===2&&e.z<.01&&projs.some(p=>p.owner.team!==e.team&&Math.hypot(p.x-e.x,p.y-e.y)<3.2&&(p.vx*(e.x-p.x)+p.vy*(e.y-p.y))>0)&&Math.random()<(dt===.025?.12:1-Math.pow(.88,dt*60))) jump(e); /* 피하는 점프: 60fps 한 장면에 12%. 장면 수가 달라도 초당 같게 하고, 판 점검(1/40초 한 장면)은 옛 값 그대로 */
  e.ai.t-=dt; if(e.ai.t>0) return; e.ai.t=THINK[diff]*(.7+Math.random()*.6); if(Math.random()<MISS[diff]||(has(e,'blind')&&Math.random()<.6)) return;
  if(diff>0&&BRAIN[e.key]){ if(BRAIN[e.key](e,t,d)===true) return; } else
  for(const s of ['ult','x4','x3','x2','x1','aw','crouch','n2','n1']){ const k=e.c.skills[s]; if(!k||e.cd[s]>0||(s==='ult'&&e.ultUsed)||(k.can&&!k.can(e))) continue; if((k.ai?k.ai(e,d):d<=(k.r||3))&&cast(e,s)) return; }
  if(d<=CFG.reach+R||e.c.altBasic) { if(d<=Math.max(CFG.reach,e.c.altBasic?4:0)+R) basic(e); } }

/* ───── 한 장면 ───── */
let last=0; const stick={x:0,y:0}; const held={}; let aimS=null,PH=false,mini=null;
function step(dt){ now+=dt; if(TN()>1){ const f=foes(me)[0]; if(f&&f!==foe) foe=f; }
  for(let i=0;i<Q.length;i++) if(Q[i].t<=now){ const q=Q.splice(i--,1)[0]; if(!over) q.fn(); }
  for(const e of ents){ if(e.dead) continue;
    const ended=e.st.filter(s=>s.until<=now); e.st=e.st.filter(s=>s.until>now); ended.forEach(s=>s.end&&!over&&s.end()); e.sh=e.sh.filter(s=>s.until>now);
    for(const k in e.cd) if(e.cd[k]>0) e.cd[k]=Math.max(0,e.cd[k]-dt*(e.boss&&k!=='b'?2:1)); /* 마왕은 재사용 대기시간이 절반 */ if(e.c.tick) e.c.tick(e,dt);
    if(e===me&&!e.net&&!(e.tagOwner&&e.tagOwner!=='host')) e.mv={x:stick.x,y:stick.y}; else if(e.net) e.mv={x:e.net.mv.x,y:e.net.mv.y}; else if(practice&&sandAct===0) e.mv={x:0,y:0}; else { think(e,dt,practice&&sandAct===1); steer(e); }
    const t=seen(e); if(e.net&&e.net.aim){ if(canAct(e)&&!(e.aimLock>now)) e.aim=e.net.aim; } else if(e===me&&mAim&&!e.net&&!(e.tagOwner&&e.tagOwner!=='host')){ if(canAct(e)&&!(e.aimLock>now)) mouseAim(); } else if(t&&canAct(e)&&!has(t,'stealth')&&!(e.aimLock>now)) e.aim=norm(t.x-e.x,t.y-e.y);
    if(e.dash){ e.x+=e.dash.vx*dt; e.y+=e.dash.vy*dt; if(now>=e.dash.until){ const f=e.dash.end; e.dash=null; if(f) f(); } }
    else if(canMove(e)&&(e.mv.x||e.mv.y)){ const m=Math.min(1,Math.hypot(e.mv.x,e.mv.y)),n=norm(e.mv.x,e.mv.y); /* 달리기: 바라보는 쪽(조준)으로 걸으면 빨라진다. 마인크래프트의 달리기처럼 앞으로 갈 때만 1.3배다. 옆걸음·뒷걸음은 그대로 */ e.run=!e.c.mon&&(t||e.net||(e===me&&mAim))&&n.x*e.aim.x+n.y*e.aim.y>=RUNDOT; const v=speed(e)*m*(e.launched?.3:1)*(e.run?RUNSPD:1); e.x+=n.x*v*dt; e.y+=n.y*v*dt; }
    if(e.z>0||e.vz>0){ e.z+=e.vz*dt; e.vz-=G*dt; if(e.z<=0){ e.z=0; e.vz=0; e.launched=false; } }
    for(const w of walls){ if(e.x>w.x0-R&&e.x<w.x1+R&&e.y>w.y0-R&&e.y<w.y1+R&&e.z<3){ const dl=e.x-(w.x0-R),dr=(w.x1+R)-e.x,du=e.y-(w.y0-R),dd=(w.y1+R)-e.y,m=Math.min(dl,dr,du,dd); if(m===dl) e.x=w.x0-R; else if(m===dr) e.x=w.x1+R; else if(m===du) e.y=w.y0-R; else e.y=w.y1+R; } }
    clamp(e); }
  for(const f of feats){ const F=FEAT[f.t]; if(F.step) F.step(f,dt); }
  for(let a=0;a<ents.length;a++) for(let b=a+1;b<ents.length;b++){ const A=ents[a],B=ents[b]; if(A.dead||B.dead) continue; const d=dist(A,B),rs=(A.rad||R)+(B.rad||R); if(d<rs&&d>0&&Math.abs(A.z-B.z)<1.5){ const n=norm(A.x-B.x,A.y-B.y),p=(rs-d)/2; A.x+=n.x*p; A.y+=n.y*p; B.x-=n.x*p; B.y-=n.y*p; clamp(A); clamp(B); } }
  if(!over&&!me.dead) for(const s in held) if(held[s]) cast(me,s);
  if(NET.host&&!over){ NET.castNet=true; try{ for(const e of ents) if(e.net&&!e.dead) for(const s in e.net.held) if(e.net.held[s]) cast(e,s); } finally { NET.castNet=false; } }
  walls=walls.filter(w=>w.until>now);
  for(let i=0;i<zones.length;i++){ const z=zones[i]; if(z.until<=now||z.owner.dead){ zones.splice(i--,1); continue; }
    if(z.chase&&!z.chase.dead){ const n=norm(z.chase.x-z.x,z.chase.y-z.y),d=Math.hypot(z.chase.x-z.x,z.chase.y-z.y),mv=Math.min(d,(z.speed||4)*dt); z.x+=n.x*mv; z.y+=n.y*mv; }
    if(z.every){ z.acc+=dt; if(z.acc>=z.every){ z.acc-=z.every; if(z.tick&&!over) z.tick(z,foes(z.owner).filter(t=>Math.hypot(t.x-z.x,t.y-z.y)<=z.r+R&&t.z<2.5)); } } }
  for(let i=0;i<projs.length;i++){ const p=projs[i];
    if(p.home&&!p.home.dead&&!has(p.home,'stealth')){ const n=norm(p.home.x-p.x,p.home.y-p.y); p.vx=n.x*p.sp; p.vy=n.y*p.sp; }
    const sx=p.vx*dt,sy=p.vy*dt; p.x+=sx; p.y+=sy; p.left-=Math.hypot(sx,sy); if(p.life!==undefined) p.life-=dt; if(p.grav){ const u=Math.max(0,Math.min(1,1-p.left/p.range0)); p.z=p.z0*(1-u)+4*p.grav*u*(1-u); }
    let gone=p.left<=0||p.x<0||p.x>W||p.y<0||p.y>H||(p.life!==undefined&&p.life<=0);
    if(!p.ghost&&walls.some(w=>p.x>w.x0&&p.x<w.x1&&p.y>w.y0&&p.y<w.y1)) gone=true;
    if(!p.ghost&&(p.z||0)<3){ const f=feats.find(f=>f.solid&&Math.hypot(p.x-f.x,p.y-f.y)<f.r); if(f){ gone=true; if(f.hp){ const d0=p.dmg; hitFeats(p.owner,x=>x===f,typeof d0==='number'?d0:15); } } }
    for(const t of foes(p.owner)){ if(p.hit.has(t)) continue; if(Math.abs(t.z-p.z)<=1.2&&Math.hypot(t.x-p.x,t.y-p.y)<=(t.rad||R)+(p.big?.6:.3)){ p.hit.add(t);
        if(p.touch) p.touch(t); if(!p.nohit){ PH=true; try{ strike(p.owner,t,p.dmg,p.label,p.o); } finally { PH=false; } if(!t.dead&&has(t,'pmark')) add(t,'stun',.2); } if(!p.pierce) gone=true; } }
    if(gone){ projs.splice(i--,1); if(p.onEnd&&!over) p.onEnd(p); } }
  fx=fx.filter(f=>now-f.t0<(f.dur||.28)); floats=floats.filter(f=>now-f.t0<.9); fire('step',dt); }

/* ───── 그리기 ───── */
const cv=$('cv'); let g=cv.getContext('2d'); /* 도트 그리기(pix.js)가 그릴 곳을 잠깐 바꾼다 */ function pxSwap(c,ce,d){ g=c; cell=ce; dpr=d; } const noGlow=()=>OPT.q==='low'||qAuto<.8;
/* 낮은 품질에서는 빛 번짐(shadowBlur)을 통째로 끈다. 휴대폰에서 가장 무거운 그리기다. */
{ const d=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'shadowBlur'); if(d&&d.set) Object.defineProperty(g,'shadowBlur',{configurable:true,get(){ return d.get.call(g); },set(v){ d.set.call(g,noGlow()||(!PC&&OPT.q!=='high')?0:v); }   /* 빛 번짐(그림자)은 휴대폰에서 가장 무겁다. 휴대폰은 '높음'일 때만 켠다 */}); } let cell=20,VW=13,VH=19,dpr=1,TOPC=0,BCX=6.5,BHW=6.5; /* TOPC = 가로 화면에서 체력 줄이 덮는 높이(칸). BCX·BHW = 아래 가운데 표시(패시브·점수)의 중심과 반폭: 가로 화면에서는 스틱과 단추 사이. */ const cam={x:0,y:0};
function fit(){ const st=$('stage'),w=st.clientWidth,h=st.clientHeight; const land=document.body.classList.contains('land'); cell=land?Math.max(8,Math.floor(h/13)):Math.max(8,Math.floor(w/(PC?Math.max(13,Math.min(26,w/42)):13))); TOPC=land?54/cell:0; if(land){ const a=160*OPT.ui,b=294*OPT.ui,l=OPT.lefty?b:a,r=w-(OPT.lefty?a:b); BCX=(l+r)/2/cell; BHW=Math.max(3,(r-l)/2/cell); } else { BCX=w/cell/2; BHW=BCX; } VW=w/cell; VH=h/cell; dpr=Math.max(1,Math.min(OPT.q==='high'?3:OPT.q==='low'?1.25:2,window.devicePixelRatio||1)*(OPT.q==='auto'?qAuto:1)); if(typeof pxDpr==='function') dpr=pxDpr(dpr,cell);
  cv.style.width=w+'px'; cv.style.height=h+'px'; cv.width=Math.round(w*dpr); cv.height=Math.round(h*dpr); }
const TC=['143,233,255','255,125,140'],GLYPH={전사:'전',수호자:'수',마법사:'마',암살자:'암',지원가:'지',척후병:'척'};
/* 이름표 그림 보관함: 글자와 화면 배율이 같으면 다시 그리지 않는다 */
const PLATES=new Map(); let plateK=0; try{ document.fonts&&document.fonts.addEventListener('loadingdone',()=>PLATES.clear()); }catch(x){}
function plate(nk,nm,mine){ const k=(typeof pxK==='number'&&pxK)||dpr*cell; if(k!==plateK||PLATES.size>160){ PLATES.clear(); plateK=k; } const key=nk+'|'+nm+'|'+(mine?1:0); let P=PLATES.get(key); if(P) return P;
  try{ const c=document.createElement('canvas'),x=c.getContext('2d'),f1='700 .3px "Galmuri11","Gothic A1",sans-serif',f2='500 .28px "Galmuri11","Gothic A1",sans-serif'; x.font=f1; const w1=nk?x.measureText(nk+' ').width:0; x.font=f2; const w2=x.measureText(nm).width,W0=w1+w2+.16,H0=.46;
    c.width=Math.max(1,Math.ceil(W0*k)); c.height=Math.max(1,Math.ceil(H0*k)); x.setTransform(k,0,0,k,0,0); x.textAlign='left'; x.textBaseline='alphabetic'; x.lineWidth=.06; x.lineJoin='round'; x.strokeStyle='rgba(6,9,23,.85)'; const ty=.34;
    if(nk){ x.font=f1; x.strokeText(nk,.08,ty); x.fillStyle=mine?'#ffffff':'#f1f3ff'; x.fillText(nk,.08,ty); } x.font=f2; x.strokeText(nm,.08+w1,ty); x.fillStyle='#9aa3c4'; x.fillText(nm,.08+w1,ty);
    P={c,w:W0,h:H0,a:ty}; PLATES.set(key,P); return P; }catch(err){ return null; } }
function draw(){ const PX=typeof pxBegin==='function'?pxBegin():null; try{ g.setTransform(dpr*cell,0,0,dpr*cell,0,0); g.fillStyle='#060917'; g.fillRect(0,0,VW,VH); if(shake>0.01){ g.translate((Math.random()-.5)*shake*OPT.shake,(Math.random()-.5)*shake*OPT.shake); shake*=fk60===1?.86:Math.pow(.86,fk60); /* 60fps 한 장면에 .86배씩. 장면 수가 달라도 초당 같이 잦아든다 */ } else shake=0;
  const cf=(me.dead&&TN()>1&&ents.find(o=>o.team===0&&!o.dead))||me; cam.x=W<=VW?(W-VW)/2:Math.max(0,Math.min(W-VW,cf.x-VW/2)); cam.y=H<=VH?(H-VH)/2:Math.max(0,Math.min(H-VH,cf.y-VH/2)); { const wb=wobble(); if(wb){ cam.x+=wb.x; cam.y+=wb.y; } } g.translate(-cam.x,-cam.y); if(PX) pxCam();
  const TH=MAP.theme; if(PX) pxFloor(); else { g.fillStyle=TH.floor; g.fillRect(0,0,W,H);
  const x0=Math.max(0,Math.floor(cam.x)),x1=Math.min(W,Math.ceil(cam.x+VW)),y0=Math.max(0,Math.floor(cam.y)),y1=Math.min(H,Math.ceil(cam.y+VH));
  g.lineWidth=1/cell; g.strokeStyle=TH.grid; g.beginPath(); for(let x=x0;x<=x1;x++){g.moveTo(x,y0);g.lineTo(x,y1);} for(let y=y0;y<=y1;y++){g.moveTo(x0,y);g.lineTo(x1,y);} g.stroke();
  g.fillStyle=TH.dot; for(let x=x0;x<=x1;x++) for(let y=y0;y<=y1;y++) if(x%4===1&&y%4===1) g.fillRect(x-.06,y-.06,.12,.12);
  g.strokeStyle='rgba('+TH.ring+',.35)'; g.lineWidth=1.5/cell; for(const r of (MAP.rings||[5,9])){ g.beginPath(); g.arc(W/2,H/2,r,0,7); g.stroke(); }
  g.strokeStyle=TH.edge; g.lineWidth=3/cell; g.strokeRect(0,0,W,H); }
  if(PX) pxTo(1);
  for(const f of feats) if(!f.solid&&f.t!=='storm') FEAT[f.t].draw(f);
  for(const w of walls){ if(typeof pfOn==='function'&&pfOn()){ wallFx(w); continue; } g.fillStyle='rgba('+TC[w.team]+',.35)'; g.strokeStyle='rgb('+TC[w.team]+')'; g.lineWidth=2/cell; g.fillRect(w.x0,w.y0,w.x1-w.x0,w.y1-w.y0); g.strokeRect(w.x0,w.y0,w.x1-w.x0,w.y1-w.y0); wallFx(w); }
  for(const z of zones){ if(z.hid) continue; const c=z.good?'127,227,181':TC[z.owner.team]; g.fillStyle='rgba('+c+',.1)'; g.strokeStyle='rgba('+c+',.6)'; g.lineWidth=1.5/cell; g.setLineDash([.3,.2]); g.beginPath(); g.arc(z.x,z.y,z.r,0,7); g.fill(); g.stroke(); g.setLineDash([]);
    if(z.label){ g.font='600 .45px "Galmuri11","Gothic A1",sans-serif'; g.textAlign='center'; g.fillStyle='rgba('+c+',.9)'; g.fillText(z.label,z.x,z.y-z.r+.6); } zoneFx(z); }
  for(const f of fx){ if(drawFx(f)) continue; const D=f.dur||.28,q=(now-f.t0)/D,a=1-q,c=f.col||('rgb('+TC[f.team]+')'); g.lineWidth=2/cell; g.strokeStyle='rgba('+TC[f.team]+','+.85*Math.max(.3,a)+')'; g.fillStyle=c; g.globalAlpha=(f.thin?.1:.3)*Math.max(.3,a); g.beginPath();
    if(f.k==='arc'){ const sw=f.sweep&&!f.thin?Math.min(1,q*2.2):1; g.moveTo(f.x,f.y); g.arc(f.x,f.y,f.r,f.a-f.half,f.a-f.half+2*f.half*sw); g.closePath(); } else if(f.k==='circle'){ g.arc(f.x,f.y,f.r,0,7); }
    else { const n=norm(f.x1-f.x0,f.y1-f.y0),px=-n.y*f.w/2,py=n.x*f.w/2; g.moveTo(f.x0+px,f.y0+py); g.lineTo(f.x1+px,f.y1+py); g.lineTo(f.x1-px,f.y1-py); g.lineTo(f.x0-px,f.y0-py); g.closePath(); }
    g.fill(); g.globalAlpha=1; g.stroke();
    if(f.k==='circle'&&f.ring&&!f.dur){ g.strokeStyle=c; g.globalAlpha=a; g.lineWidth=4/cell; g.beginPath(); g.arc(f.x,f.y,f.r*Math.min(1,q*1.6),0,7); g.stroke(); g.globalAlpha=1; }
    if(f.k==='arc'&&!f.thin){ g.strokeStyle=c; g.globalAlpha=a; g.lineWidth=5/cell; g.beginPath(); g.arc(f.x,f.y,f.r*.92,f.a-f.half,f.a-f.half+2*f.half*Math.min(1,q*2.2)); g.stroke(); g.globalAlpha=1; } }
  for(const pt of parts){ const a=(now-pt.t0)/pt.life; if(a>=1) continue; g.globalAlpha=1-a; g.fillStyle=pt.col; if(pt.sh){ drawPart(pt,a); continue; } g.fillRect(pt.x+pt.vx*(now-pt.t0)*(1-a*.5)-.06,pt.y+pt.vy*(now-pt.t0)*(1-a*.5)-.06,.13,.13); } g.globalAlpha=1; parts=parts.filter(pt=>now-pt.t0<pt.life); { const cap=noGlow()?220:700; if(parts.length>cap) parts.splice(0,parts.length-cap); }
  if(PX) pxTo(2); for(const f of feats) if(f.solid) FEAT[f.t].draw(f);
  for(const p of projs) drawProj(p);
  for(const e of ents){ if(e.dead) continue; const st=has(e,'stealth'); if(st&&e!==me&&st.v==='abs') continue; if(PX){ pxSnap(e); pxTo(1); } const col='rgb('+TC[e.team]+')',up=e.z*.45,rr=(e.rad||R)*(1+e.z*.06),by=e.y-up;
    g.globalAlpha=st?(e===me?.45:.16):1;
    g.fillStyle='rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(e.x,e.y+.08,R*Math.max(.45,1-e.z*.07),R*.55*Math.max(.45,1-e.z*.07),0,0,7); g.fill();
    if(e.sh.length){ g.strokeStyle='#cfd6ff'; g.lineWidth=3/cell; g.beginPath(); g.arc(e.x,by,rr+.13,0,7); g.stroke(); }
    if(has(e,'glow')){ g.strokeStyle='#fff3b0'; g.lineWidth=4/cell; g.beginPath(); g.arc(e.x,by,rr+.05,0,7); g.stroke(); }
    if(e.dash){ g.globalAlpha*=.3; g.fillStyle=e.c.col; for(let i=1;i<=3;i++){ g.beginPath(); g.arc(e.x-e.dash.vx*.018*i,by-e.dash.vy*.018*i,rr*(1-i*.15),0,7); g.fill(); } g.globalAlpha=st?(e===me?.45:.16):1; }
    if(e.castFx&&now-e.castFx.t0<.45){ const q=(now-e.castFx.t0)/.45; g.strokeStyle=e.castFx.ult?'#e3c377':e.c.col; g.globalAlpha=(1-q)*(st?.3:1); g.lineWidth=(e.castFx.ult?6:3)/cell; g.beginPath(); g.arc(e.x,by,rr+q*(e.castFx.ult?3:1.1),0,7); g.stroke(); g.globalAlpha=st?(e===me?.45:.16):1; }
    drawBody(e,by,rr,col); g.fillStyle=col; g.textAlign='center';
    if(PX) pxBar(e,by,rr,col); else { const bw=e.rad?e.rad*2.4:1.2; g.fillStyle='#2a3566'; g.fillRect(e.x-bw/2,by-rr-.42,bw,.1); g.fillStyle=col; g.fillRect(e.x-bw/2,by-rr-.42,bw*Math.max(0,e.hp/e.max),.1); }
    { /* 이름표: 흰 글씨 닉네임 + 회색 (캐릭터명). 컴퓨터가 모는 캐릭터는 캐릭터명만. 글자는 한 번 그려 둔 작은 그림을 붙인다 */ const nk=(e.boss?'♛ ':'')+(e===me?(typeof nickOf==='function'?nickOf():'나'):(e.pname||'')),nm='('+short(e)+')',P=plate(nk,nm,e===me); if(P) g.drawImage(P.c,e.x-P.w/2,by-rr-.56-P.a,P.w,P.h); }
    if(e.boss){ g.strokeStyle='rgba(255,90,110,.75)'; g.lineWidth=3/cell; g.setLineDash([.25,.15]); g.beginPath(); g.ellipse(e.x,e.y+.06,1.15,.72,now*.6%6.283,0,7); g.stroke(); g.setLineDash([]); }
    if(e.z>.3){ g.font='600 .4px "Galmuri11",sans-serif'; g.fillStyle='#97a1cf'; g.fillText('↑'+e.z.toFixed(1),e.x+rr+.55,by+.1); }
    const names=[...new Set(e.st.filter(s=>SNAME[s.k]&&!QUIET.has(s.k)&&s.k!=='focus').map(s=>SNAME[s.k]))]; if(names.length){ g.font='600 .44px "Galmuri11","Gothic A1",sans-serif'; g.fillStyle='#f0b458'; g.fillText(names.slice(0,3).join(' '),e.x,e.y+R+.66); }
    if(e.tag&&now-e.tag.t0<1.5&&now>=e.tag.t0){ const q=(now-e.tag.t0)/1.5,ty=e.y+R+(names.length?1.12:.62); g.globalAlpha*=Math.min(1,(1-q)*3); g.font='700 .36px "Galmuri11","Gothic A1",sans-serif'; g.lineWidth=.07; g.lineJoin='round'; g.strokeStyle='rgba(6,9,23,.9)'; g.strokeText(e.tag.n,e.x,ty); g.fillStyle=e.team?'#ffc4cb':'#c4f3ff'; g.fillText(e.tag.n,e.x,ty); }
    g.globalAlpha=1; if(PX) pxUnsnap(); }
  if(PX) pxMid();
  if(aimS&&aimS.dir&&!me.dead){ const k=me.c.skills[aimS.s],L=aimS.s==='b'?CFG.reach:Math.max(3,Math.min(12,(k&&k.r&&k.r<50?k.r:6))),d=aimS.dir,x1=me.x+d.x*L,y1=me.y+d.y*L; g.lineCap='round'; g.strokeStyle='rgba(255,246,214,.28)'; g.lineWidth=1.3; g.beginPath(); g.moveTo(me.x+d.x*.7,me.y+d.y*.7); g.lineTo(x1,y1); g.stroke();
    g.strokeStyle='#fff6d6'; g.lineWidth=3/cell; g.setLineDash([.3,.2]); g.beginPath(); g.moveTo(me.x+d.x*.7,me.y+d.y*.7); g.lineTo(x1,y1); g.stroke(); g.setLineDash([]); g.fillStyle='#fff6d6'; g.beginPath(); g.moveTo(x1+d.x*.5,y1+d.y*.5); g.lineTo(x1-d.y*.35,y1+d.x*.35); g.lineTo(x1+d.y*.35,y1-d.x*.35); g.closePath(); g.fill(); g.lineCap='butt'; }
  for(const f of feats) if(f.t==='storm') FEAT.storm.draw(f);
  fire('draw:world'); }finally{ if(PX) pxEnd(); }
  g.textAlign='center'; for(const f of floats){ if(f.s&&!OPT.nums) continue; if(!f.s&&typeof drawSay==='function'){ drawSay(f); continue; } const a=(now-f.t0)/.9; g.globalAlpha=1-a*a; g.font=f.s?(f.big?'800 ':'700 ')+(f.s*(1+.55*Math.max(0,1-(now-f.t0)/.09))).toFixed(2)+'px "Galmuri11","Gothic A1",sans-serif':(f.big?'800 .85':'700 .58')+'px "Galmuri11","Gothic A1",sans-serif'; g.lineWidth=f.s?.09:.07; g.strokeStyle='rgba(6,9,23,.9)'; g.lineJoin='round'; g.strokeText(f.txt,f.x,f.y-a*(f.s?.7:1)); g.fillStyle=f.col; g.fillText(f.txt,f.x,f.y-a*(f.s?.7:1)); if(f.tag){ const w=g.measureText(f.txt).width; g.font='700 .3px "Galmuri11","Gothic A1",sans-serif'; g.textAlign='left'; g.lineWidth=.06; g.strokeText(f.tag,f.x+w/2+.08,f.y-a*.7); g.fillText(f.tag,f.x+w/2+.08,f.y-a*.7); g.textAlign='center'; } } g.globalAlpha=1;
  g.setTransform(dpr*cell,0,0,dpr*cell,0,0);
  { let y=Math.max(.75+TOPC,typeof HUDY==='number'?HUDY:0); g.textAlign='left'; const live=msgs.filter(m=>now-m.t0<3),fit=typeof HUDLIM==='number'&&HUDLIM>0?Math.max(1,Math.floor((HUDLIM-y)/.76)+1):99; /* 기록 줄은 화면에 들어갈 만큼만(최신 것부터) */ for(const m of live.slice(-fit)){ const a=(now-m.t0)/3; if(a>=1) continue; g.globalAlpha=Math.min(1,(1-a)*4); let fs=m.big?.46:.4; const fnt=()=>{ g.font=(m.big?'800 ':'600 ')+fs.toFixed(3)+'px "Galmuri11","Gothic A1",sans-serif'; return m.seg.reduce((s2,x)=>s2+g.measureText(x[0]).width,0); };
      /* 기록 줄이 길면 글자를 줄여 화면(연타 숫자가 떠 있으면 그 왼쪽) 안에 넣는다 */ const lim=VW-1-((combo.n>=2&&now-combo.t<2&&y<(practice?4.6:2.6)+TOPC)?5.4:0); let w=fnt(); if(w>lim){ fs=Math.max(.27,fs*lim/w); w=fnt(); } g.fillStyle=m.big?'rgba(40,30,6,.82)':'rgba(6,9,23,.72)'; g.fillRect(.25,y-.48,w+.5,.66); g.fillStyle=m.big?'#e3c377':'rgb('+TC[m.team]+')'; g.fillRect(.25,y-.48,.08,.66);
      let x=.5; for(const sg of m.seg){ g.fillStyle=sg[1]; g.fillText(sg[0],x,y); x+=g.measureText(sg[0]).width; } y+=.76; } g.globalAlpha=1;
    msgs=msgs.filter(m=>now-m.t0<3);
    { procs=procs.filter(q=>now-q.t0<1.8); let y=VH-((mode>1||TN()>1)?1.6:.7)-(typeof PROCLIFT==='number'?PROCLIFT:0)-(procs.length-1)*.74; g.textAlign='center'; for(const q of procs){ const a=(now-q.t0)/1.8; g.globalAlpha=Math.min(1,(1-a)*3.5,a*12+.2); g.font='700 .44px "Galmuri11","Gothic A1",sans-serif';
        const t1='패시브 ',t2=q.who+' · '+q.name,t3=q.txt?'  '+q.txt:'',w1=g.measureText(t1).width,w2=g.measureText(t2).width,w3=g.measureText(t3).width,w=w1+w2+w3,x0=BCX-w/2;
        g.fillStyle='rgba(6,9,23,.8)'; g.fillRect(x0-.3,y-.47,w+.6,.64); g.strokeStyle='rgba('+TC[q.team]+',.8)'; g.lineWidth=1.5/cell; g.strokeRect(x0-.3,y-.47,w+.6,.64);
        g.textAlign='left'; g.fillStyle='#e3c377'; g.fillText(t1,x0,y); g.fillStyle='rgb('+TC[q.team]+')'; g.fillText(t2,x0+w1,y); g.fillStyle='#c9cfee'; g.fillText(t3,x0+w1+w2,y); y+=.74; } g.globalAlpha=1; }
    if(TN()>1){ g.textAlign='center'; g.font='700 .44px "Galmuri11","Gothic A1",sans-serif'; g.fillStyle='#eef1ff'; g.fillText(mode===6?'레이드 · '+Math.max(0,Math.ceil(RAIDT-now))+'초':mode===1?'섬멸':mode===5?'대돌격':mode===4?cap[0]+' : '+cap[1]:mode===7&&typeof TG!=='undefined'&&TG?(3-TG.kills[1])+' : '+(3-TG.kills[0]):score[0]+' : '+score[1],BCX,VH-.62); if(mode>1&&mode!==6&&mode!==5){ g.font='600 .28px "Galmuri11","Gothic A1",sans-serif'; g.fillStyle='#97a1cf'; g.fillText(mode===4?'점령 '+CAPGOAL+'점 먼저':mode===7?'남은 캐릭터':GOAL()+'번 처치 먼저',BCX,VH-.22); }
      for(let t=0;t<2;t++){ const L=ents.filter(o=>o.team===t).sort((a,b)=>(a.slot||0)-(b.slot||0)),w=Math.min(TOPC?.8:.95,(BHW-1.35)/L.length-.1); L.forEach((o,i)=>{ const x=t?BCX+1.15+i*(w+.1):BCX-1.15-(i+1)*(w+.1)+.1,y2=VH-.72; g.fillStyle='#2a3566'; g.fillRect(x,y2,w,.16); if(!o.dead){ g.fillStyle='rgb('+TC[t]+')'; g.fillRect(x,y2,w*Math.max(0,o.hp/o.max),.16); } g.fillStyle=o.dead?'#5a6390':(o===me?'#fff6d6':o.c.col); g.font='600 .26px "Galmuri11","Gothic A1",sans-serif'; g.textAlign='left'; g.fillText(short(o).slice(0,3),x,y2+.48); }); } g.textAlign='center'; }
    else if(mode===4){ g.textAlign='center'; g.font='700 .5px "Galmuri11","Gothic A1",sans-serif'; g.fillStyle='rgb('+TC[0]+')'; g.fillText(cap[0],BCX-.9,VH-.5); g.fillStyle='rgb('+TC[1]+')'; g.fillText(cap[1],BCX+.9,VH-.5); g.font='600 .3px "Galmuri11","Gothic A1",sans-serif'; g.fillStyle='#97a1cf'; g.fillText('점령 '+CAPGOAL,BCX,VH-.52); }
    else if(mode>1){ g.textAlign='center'; for(let t=0;t<2;t++) for(let i=0;i<mode;i++){ const x=BCX+(t?1:-1)*(.55+i*.5),yy=VH-.55; g.beginPath(); g.arc(x,yy,.16,0,7); g.fillStyle=i<score[t]?'rgb('+TC[t]+')':'#2a3566'; g.fill(); } g.font='600 .38px "Galmuri11","Gothic A1",sans-serif'; g.fillStyle='#97a1cf'; g.fillText('대',BCX,VH-.42); }
    if(me.dead&&!over){ g.textAlign='center'; g.font='800 .8px "Galmuri11","Hahmlet",serif'; g.fillStyle='#ff7d8c'; g.fillText('쓰러졌다',VW/2,VH/2-.4); g.font='600 .45px "Galmuri11","Gothic A1",sans-serif'; g.fillStyle='#eef1ff'; g.fillText(TN()>1&&(mode===1||mode===5)?(ents.some(o=>o.team===0&&!o.dead)?'관전 중 · 남은 아군을 따라간다':'쓰러졌다'):'곧 부활한다',VW/2,VH/2+.4); } }
  if(!practice&&now<1.5&&!over){ const k=Math.floor(now/.5),q=now/.5-k; g.textAlign='center'; g.globalAlpha=1-q*.7; g.font='800 '+(2.2-q*.6)+'px "Galmuri11","Hahmlet",serif'; g.fillStyle='#fff6d6'; g.shadowColor='#e3c377'; g.shadowBlur=20; g.fillText(String(3-k),VW/2,VH/2+.7); g.shadowBlur=0; g.globalAlpha=1; if(draw.k!==k){ draw.k=k; tone(440,.12,'square',.08); } }
  else if(!practice&&now<2.1&&!over){ g.textAlign='center'; g.globalAlpha=1-(now-1.5)/.6; g.font='800 1.6px "Galmuri11","Hahmlet",serif'; g.fillStyle='#8fe9ff'; g.fillText('시작',VW/2,VH/2+.5); g.globalAlpha=1; if(draw.k!==9){ draw.k=9; tone(880,.3,'square',.1); } }
  const tutOn=typeof TUT!=='undefined'&&TUT.on; /* 첫 판 안내 중에는 연타 · 연습 기록판을 숨긴다(안내 칸과 겹친다) */
  if(combo.n>=2&&now-combo.t<2&&!tutOn){ const a=1-(now-combo.t)/2; g.globalAlpha=Math.min(1,a*3); g.textAlign='right'; g.font='800 .95px "Galmuri11","Hahmlet",serif'; g.fillStyle='#fff6d6'; const cy=(practice?3.4:1.3)+TOPC; g.fillText(combo.n+' 연타',VW-.4,cy); g.font='600 .46px "Galmuri11","Gothic A1",sans-serif'; g.fillStyle='#e3c377'; g.fillText('합 '+Math.round(combo.d),VW-.4,cy+.62); g.globalAlpha=1; }
  if(practice&&!tutOn){ dlog=dlog.filter(x=>now-x.t<5); const d5=dlog.reduce((a,x)=>a+x.a,0)/Math.min(5,Math.max(1,now)); g.textAlign='right'; g.font='600 .42px "Galmuri11","Gothic A1",sans-serif';
    const L=['최근 5초 초당 '+d5.toFixed(1),'총 피해 '+Math.round(total),'가장 큰 한 방 '+Math.round(best)]; g.fillStyle='rgba(6,9,23,.72)'; g.fillRect(VW-5.1,.25+TOPC,4.85,2.05); g.fillStyle='#e3c377'; g.fillText('연습',VW-.45,.75+TOPC); g.fillStyle='#eef1ff'; L.forEach((t2,i)=>g.fillText(t2,VW-.45,1.25+TOPC+i*.48)); }
  if(mini){ const q=(performance.now()-mini.t0)/1500; if(q>=1) mini=null; else { const a=q<.1?q/.1:q>.75?(1-q)/.25:1,cy=2.55+TOPC; g.globalAlpha=a; g.font='800 .5px "Galmuri11","Hahmlet",serif'; const t1='★ '+mini.who+'  ',t2=mini.skill,w=g.measureText(t1+t2).width+.7,x0=VW/2-w/2; g.fillStyle='rgba(20,14,2,.88)'; g.fillRect(x0,cy-.52,w,.78); g.fillStyle='rgb('+TC[mini.team]+')'; g.fillRect(x0,cy-.52,w,.05); g.fillRect(x0,cy+.21,w,.05);
      g.textAlign='left'; g.fillStyle='rgb('+TC[mini.team]+')'; g.fillText(t1,x0+.35,cy+.04); g.fillStyle='#fff6d6'; g.fillText(t2,x0+.35+g.measureText(t1).width,cy+.04); g.globalAlpha=1; } }
  if(banner){ const q=(performance.now()-banner.t0)/1700; if(q>=1) banner=null; else { const a=q<.12?q/.12:q>.75?(1-q)/.25:1,cy=VH*.36; g.globalAlpha=a*.55; g.fillStyle='#03040c'; g.fillRect(0,0,VW,VH);
      g.globalAlpha=a; const gr2=g.createLinearGradient(0,0,VW,0); gr2.addColorStop(0,'rgba(227,195,119,0)'); gr2.addColorStop(.5,'rgba(227,195,119,.95)'); gr2.addColorStop(1,'rgba(227,195,119,0)'); g.fillStyle='rgba(20,14,2,.9)'; g.fillRect(0,cy-1.25,VW,2.5); g.fillStyle=gr2; g.fillRect(0,cy-1.3,VW,.07); g.fillRect(0,cy+1.23,VW,.07);
      g.textAlign='center'; g.font='600 .42px "Galmuri11","Gothic A1",sans-serif'; g.fillStyle='#e3c377'; g.fillText('S T A R   S E E K E R  ·  스타 시커',VW/2,cy-.62); g.font='800 1.15px "Galmuri11","Hahmlet",serif'; g.fillStyle='#fff6d6'; g.shadowColor='#e3c377'; g.shadowBlur=18; g.fillText(banner.skill,VW/2+(1-Math.min(1,q*6))*3,cy+.38); g.shadowBlur=0;
      g.font='600 .46px "Galmuri11","Gothic A1",sans-serif'; g.fillStyle='rgb('+TC[banner.team]+')'; g.fillText(banner.who,VW/2,cy+.98); g.globalAlpha=1; } }
  if(has(me,'blind')){ const cx=me.x-cam.x,cy=me.y-cam.y,gr=g.createRadialGradient(cx,cy,1.5,cx,cy,5); gr.addColorStop(0,'rgba(4,6,16,0)'); gr.addColorStop(1,'rgba(4,6,16,.96)'); g.fillStyle=gr; g.fillRect(0,0,VW,VH); }
  screenFx(); if(chaosUntil>now){ g.fillStyle='rgba(60,20,90,'+(.2+.06*Math.sin(now*2))+')'; g.fillRect(0,0,VW,VH); g.font='700 .4px "Galmuri11","Gothic A1",sans-serif'; g.textAlign='center'; g.fillStyle='#c9c2ff'; g.fillText(chaosName+' '+Math.ceil(chaosUntil-now)+'초',VW/2,VH-2.3); }
  if(!foe.dead&&!has(foe,'stealth')){ const sx=foe.x-cam.x,sy=foe.y-cam.y; if(sx<0||sx>VW||sy<0||sy>VH){ const px=Math.max(.7,Math.min(VW-.7,sx)),py=Math.max(.7,Math.min(VH-.7,sy)),a=Math.atan2(sy-py,sx-px);
      g.save(); g.translate(px,py); g.rotate(a); g.fillStyle='#ff7d8c'; g.beginPath(); g.moveTo(.5,0); g.lineTo(-.3,.4); g.lineTo(-.3,-.4); g.closePath(); g.fill(); g.restore();
      g.font='700 .5px "Galmuri11","Gothic A1",sans-serif'; g.textAlign='center'; g.fillStyle='#ff7d8c'; g.fillText(Math.round(dist(me,foe))+'칸',Math.max(1.2,Math.min(VW-1.2,px-Math.cos(a)*1.1)),Math.max(.9,Math.min(VH-.4,py-Math.sin(a)*1.1+.2))); } }
  fire('draw:screen'); g.globalAlpha=1; hud(); }
const SKB=[...document.querySelectorAll('.sk')]; const setT=(el,v)=>{ if(el._t!==v){ el._t=v; el.textContent=v; } },setS=(el,p,v)=>{ const k='_s'+p; if(el[k]!==v){ el[k]=v; el.style[p]=v; } };
function hud(){ const F=window.UI&&UI.fight?UI.fight.foe(foe):foe; /* 체력 줄의 상대는 화면용(F, ui/fight.js가 자주 바뀌지 않게 고른다). 【상태】 알림과 소리는 셈의 foe 그대로 장면마다 */ for(const [id,e,d] of [['hb-me',me,me],['hb-foe',foe,F||foe]]){ const b=$(id),sh=d.sh.reduce((s,x)=>s+x.v,0); setT(b.querySelector('.nm'),d.c.name); setT(b.querySelector('.rs'),String(d.c.hud(d)||'').replace(/\s*·\s*$/,'')); setT(b.querySelector('.hpn'),d.max>=1e9?'∞':Math.ceil(d.hp)+' / '+d.max);
    { const L=e.dead?[]:stateList(e),LD=d===e?L:(d.dead?[]:stateList(d)),h=LD.map(x=>'<span'+(x[2]?' class="g"':'')+'>'+esc(x[0])+(+x[1]>0?'<b>'+(+x[1]).toFixed(+x[1]<10?1:0)+'</b>':'')+'</span>').join(''),el=b.querySelector('.stt'); if(el._h!==h){ el.innerHTML=h; el._h=h; }
      const names=new Set(L.filter(x=>!x[2]).map(x=>x[0].replace(/ \d+회?$/,''))); if(e.prevSt){ names.forEach(n=>{ if(!e.prevSt.has(n)){ say(e,'【'+n+'】','#f6e2ae'); if(e===me) sfx('shield'); } }); } e.prevSt=names; }
    const hpw=(100*d.hp/d.max).toFixed(1)+'%',s=b.querySelector('.sh'); setS(b.querySelector('.fill'),'width',hpw); setS(s,'left',hpw); setS(s,'width',Math.min(100-100*d.hp/d.max,100*sh/d.max).toFixed(1)+'%'); }
  SKB.forEach(b=>{ const s=b.dataset.s; if(s==='jump'){ b.classList.toggle('off',!canMove(me)||me.z>0.01||!!has(me,'nojump')); return; }
    const k=s==='b'?null:me.c.skills[s]; if(s!=='b'&&!k) return; const fr=practice&&pFree&&s==='ult',used=s==='ult'&&me.ultUsed&&!fr,cd=me.cd[s],ok=fr||(!used&&(!k||!k.can||k.can(me))); if(used){ const n=b.querySelector('.need'); if(n.textContent!=='한 번 씀') n.textContent='한 번 씀'; }
    const usable=canUse(me)||(k&&k.whileChant&&canAct(me))||(s==='b'&&canAct(me)&&me.chant<=now);
    b.classList.toggle('cool',cd>0.05); b.classList.toggle('off',!ok||!usable); b.classList.toggle('ready',s==='ult'&&ok&&cd<=0); if(cd>0.05) setT(b.querySelector('.cd'),cd>=10?String(Math.ceil(cd)):cd.toFixed(1)); }); }
/* 장면 수 상한(설정 「장면 수」 OPT.cap: 120 · 60 · 30): 화면이 장면을 줄 때마다 흐른 시간을 모아, 상한 한 장면 몫이 찼을 때만 그린다(남은 시간은 다음 장면으로 넘긴다). 144Hz 화면에서 120이면 6장면 가운데 5장면을 그린다.
   fk60: 이번에 그린 장면이 60fps 한 장면의 몇 배 시간인지. 그리기 쪽 흔들림이 잦아드는 빠르기 · 장면마다 확률로 피어나는 입자를 장면 수와 상관없이 초당 같게 맞춘다 */
let qT=0,capAcc=0,capT=0,fk60=1; function loop(t){ if(!running) return; const cp=+OPT.cap||0; if(cp>0&&cp<240){ const iv=1000/cp; capAcc+=Math.max(0,Math.min(250,t-capT)); capT=t; if(capAcc<iv*.85){ requestAnimationFrame(loop); return; } capAcc=Math.max(-iv*.1,Math.min(iv,capAcc-iv)); }
  const raw=t-last; let dt=Math.max(0,Math.min(.05,raw/1000)); /* 첫 장면에서 시각이 거꾸로 잡혀 시간이 0 아래로 가던 것을 막는다 */ last=t; fk60=Math.max(0,Math.min(3,raw/16.667)); if(performance.now()<slowUntil) dt*=.25; if(performance.now()<stopUntil) dt*=.04;
  if(raw>0&&raw<200&&!paused){ fpsA=fpsA*.94+raw*.06; qT+=raw; if(qT>2500){ qT=0; /* 버벅임 기준은 상한 한 장면의 1.2배(60 · 120은 50fps 아래, 절전은 25fps 아래). 절전에서 33ms 장면을 버벅임으로 잘못 보지 않게 한다 */ if(OPT.q==='auto'&&fpsA>Math.max(20,1200/(cp||60))&&qAuto>.55){ qAuto=Math.max(.5,qAuto-.2); fpsA=Math.max(17,1000/(cp||60)); fit(); } } } if(NET.client){ try{ NET.frame(dt); draw(); }catch(x){ console.error(x); } requestAnimationFrame(loop); return; }
  if(paused){ requestAnimationFrame(loop); return; } /* 한 장면에서 오류가 나도 판이 통째로 멈추지 않게 한다. 오류는 화면 왼쪽 기록에 한 번 띄운다. */
  try{ if(!over) step(dt); else { now+=dt; floats=floats.filter(f=>now-f.t0<.9); } draw(); }catch(x){ console.error(x); if(loop.err!==x.message){ loop.err=x.message; try{ g.setTransform(dpr*cell,0,0,dpr*cell,0,0); msg('오류: '+x.message,1,true); }catch(y){} } }
  requestAnimationFrame(loop); }
addEventListener('resize',()=>{ landSet(); if(running){ fit(); draw(); } });
document.addEventListener('visibilitychange',()=>{ last=performance.now(); if(document.hidden&&running&&!over&&!paused) $('menu').click(); });

/* ───── 조작 ───── */
/* 스틱: 제자리를 눌러도 되고, 떠다니는 스틱이 켜져 있으면 화면 왼쪽 아무 데나 누른 자리가 스틱 가운데가 된다. 손가락이 멀리 가면 스틱이 따라온다. */
const sp=$('stick'),kn=$('knob'),sz=$('szone'); let sid=null,sox=0,soy=0,sbx=0,sby=0;
function sset(ev){ const m=Math.min(sp.offsetWidth,sp.offsetHeight)/2-20; let dx=ev.clientX-sox,dy=ev.clientY-soy; const d=Math.hypot(dx,dy);
  if(sp.classList.contains('live')&&d>m*1.35){ const k=(d-m*1.35)/d; sox+=dx*k; soy+=dy*k; sp.style.transform='translate('+(sox-sbx)+'px,'+(soy-sby)+'px)'; dx=ev.clientX-sox; dy=ev.clientY-soy; }
  const d2=Math.hypot(dx,dy); if(d2>m){ dx*=m/d2; dy*=m/d2; } kn.style.transform='translate('+dx+'px,'+dy+'px)'; const dead=m*.18; stick.x=d2<dead?0:dx/m; stick.y=d2<dead?0:dy/m; }
function sdown(e,float){ if(sid!==null) return; sid=e.pointerId; try{ e.currentTarget.setPointerCapture(sid); }catch(x){} sp.style.transform=''; const r=sp.getBoundingClientRect(); sbx=r.left+r.width/2; sby=r.top+r.height/2;
  if(float){ sox=e.clientX; soy=e.clientY; sp.style.transform='translate('+(sox-sbx)+'px,'+(soy-sby)+'px)'; sp.classList.add('live'); } else { sox=sbx; soy=sby; } sset(e); e.preventDefault(); }
const sup=e=>{ if(e.pointerId!==sid) return; sid=null; stick.x=stick.y=0; kn.style.transform=''; sp.style.transform=''; sp.classList.remove('live'); };
for(const [el,fl] of [[sp,false],[sz,true]]){ el.addEventListener('pointerdown',e=>sdown(e,fl)); el.addEventListener('pointermove',e=>{ if(e.pointerId===sid) sset(e); }); el.addEventListener('pointerup',sup); el.addEventListener('pointercancel',sup); }
/* hold:true인 스킬(웅크리고 있기 등)은 누르고 있는 동안 계속 쓴다 */
const isHold=s=>!!(me&&me.c.skills[s]&&me.c.skills[s].hold);
document.querySelectorAll('.sk').forEach(b=>{ const s=b.dataset.s;
  let pid=null,x0=0,y0=0;
  b.addEventListener('pointerdown',e=>{ e.preventDefault(); if(!running||over||paused) return; pid=e.pointerId; x0=e.clientX; y0=e.clientY; try{ b.setPointerCapture(pid); }catch(x){}
    if(s==='jump'){ cast(me,s); return; } aimS={s,dir:null}; b.classList.add('aiming'); if(s==='b'){ held.b=true; cast(me,s); } else if(isHold(s)){ held[s]=true; cast(me,s); } });
  b.addEventListener('pointermove',e=>{ if(e.pointerId!==pid||!aimS||aimS.s!==s) return; const dx=e.clientX-x0,dy=e.clientY-y0; if(Math.hypot(dx,dy)>=18){ aimS.dir=norm(dx,dy); if(s==='b'&&me&&!me.dead){ me.aim=aimS.dir; me.aimLock=now+.4; } } else if(s!=='b') aimS.dir=null; });
  const up=(e,cancel)=>{ if(e.pointerId!==pid) return; pid=null; b.classList.remove('aiming'); const a=aimS&&aimS.s===s?aimS:null; if(a) aimS=null; held[s]=false; if(cancel||!a||s==='b'||s==='jump'||!running||over||paused||!me||me.dead||isHold(s)) return;
    if(a.dir&&canAct(me)){ me.aim=a.dir; me.aimLock=now+1; me.aimMan=now+.12; } cast(me,s); };
  b.addEventListener('pointerup',e=>up(e,false)); b.addEventListener('pointercancel',e=>up(e,true)); });
/* 키보드·마우스: WASD 이동, 1234 스킬, Shift 웅크리기, Space 점프, 좌클릭 기본기, 마우스가 가리키는 쪽으로 조준 */
const KEY={Digit1:'n1',Digit2:'n2',Digit3:'aw',Digit4:'ult',Digit5:'x1',Digit6:'x2',Digit7:'x3',Digit8:'x4',Numpad1:'n1',Numpad2:'n2',Numpad3:'aw',Numpad4:'ult',ShiftLeft:'crouch',ShiftRight:'crouch',Space:'jump',KeyJ:'b'},DIR={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]},keys=new Set();
function kdir(){ let x=0,y=0; keys.forEach(k=>{ if(DIR[k]){ x+=DIR[k][0]; y+=DIR[k][1]; } }); const n=(x||y)?norm(x,y):{x:0,y:0}; stick.x=n.x; stick.y=n.y; }
addEventListener('keydown',e=>{ const k=e.code; if(running&&!(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))&&!document.body.classList.contains('kb')) document.body.classList.add('kb'); if(k==='Escape'&&running&&!over){ $('menu').click(); e.preventDefault(); return; } if(!running||paused) return; if(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if(DIR[k]){ keys.add(k); kdir(); e.preventDefault(); } else if(KEY[k]){ e.preventDefault(); if(e.repeat) return; if(KEY[k]==='b'||isHold(KEY[k])) held[KEY[k]]=true; if(mAim&&me&&!me.dead&&KEY[k]!=='jump'&&KEY[k]!=='b'){ mouseAim(); me.aimMan=now+.12; } cast(me,KEY[k]); } });
addEventListener('keyup',e=>{ const k=e.code; if(DIR[k]){ keys.delete(k); kdir(); } if(KEY[k]) held[KEY[k]]=false; });
addEventListener('blur',()=>{ keys.clear(); kdir(); for(const k in held) held[k]=false; });
let mAim=false; const ms={x:0,y:0};
function mouseAim(){ if(!me||me.dead) return; const r=cv.getBoundingClientRect(),wx=cam.x+(ms.x-r.left)/cell,wy=cam.y+(ms.y-r.top)/cell,dx=wx-me.x,dy=wy-(me.y-me.z*.45); if(Math.hypot(dx,dy)>.15) me.aim=norm(dx,dy); }
{ const st=$('stage');
  st.addEventListener('pointermove',e=>{ if(e.pointerType==='mouse'){ ms.x=e.clientX; ms.y=e.clientY; mAim=true; } });
  st.addEventListener('pointerdown',e=>{ if(e.pointerType!=='mouse'){ mAim=false; return; } ms.x=e.clientX; ms.y=e.clientY; mAim=true; if(e.button!==0||!running||over||paused) return; e.preventDefault(); held.b=true; if(!(me&&(me.net||me.tagOwner&&me.tagOwner!=='host'))) mouseAim(); cast(me,'b'); });
  addEventListener('pointerup',e=>{ if(e.pointerType==='mouse'&&e.button===0) held.b=false; });
  st.addEventListener('contextmenu',e=>e.preventDefault());
  document.querySelectorAll('.sk').forEach(b=>b.dataset.key={n1:'1',n2:'2',aw:'3',ult:'4',x1:'5',x2:'6',x3:'7',x4:'8',crouch:'Shift',jump:'Space',b:'좌클릭'}[b.dataset.s]||''); }

/* ───── 고르는 화면 ───── */
const HUES={전사:[2,42],수호자:[196,232],마법사:[258,300],암살자:[312,350],지원가:[96,160],척후병:[44,72],신화:[48,52]};
for(const c of Object.keys(HUES)){ const L=Object.values(CH).filter(x=>x.cls===c&&!x.re); L.forEach((x,i)=>{ const h=HUES[c][0]+(HUES[c][1]-HUES[c][0])*(L.length>1?i/(L.length-1):.5); x.col='hsl('+Math.round(h)+','+(i%2?88:72)+'%,'+(i%2?66:58)+'%)'; }); }
for(const k in CH) if(CH[k].re) CH[k].col=CH[CH[k].base].col;
const ORDER=['전사','수호자','마법사','암살자','지원가','척후병','신화'],GORD={고화:0,서사:1,전설:2,히든:3,신화:4,조합:5,보스:6},GCOL={조합:'#ffb86b',고화:'var(--g-gohwa)',서사:'var(--g-seosa)',전설:'var(--g-jeonseol)',히든:'#7fe3b5',신화:'#fff6d6'};
let tab='전사',slot='me';
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));   /* 따옴표까지 바꾼다(속성 값 안에 넣어도 안전하게) */
const hasK=(o,k)=>o!=null&&(typeof k==='string'||typeof k==='number')&&Object.prototype.hasOwnProperty.call(o,k);   /* '__proto__' 같은 이름에 속지 않고, 정말 그 표에 있는 칸인지 */
const rate=k=>[...(CARDTEXT[k]||'').matchAll(/#(난이도|파괴력|생존력|기동력|제어력|만족감) \(([^)]+)\)/g)].map(m=>'<span>'+m[1].slice(0,2)+' <b>'+esc(m[2])+'</b></span>').join('');
function drawSel(){ if(window.UI) UI.emit('seldraw');   /* 고르는 칸 · 목록을 다시 그린다고 알린다(듣는 쪽은 다음 틀에 그린다) */
  { const has2=!xs(slot)&&!!CH[sel[slot]+'_r'],on=has2&&sel[slot+'R']; $('reb').disabled=!has2; $('reb').setAttribute('aria-pressed',on); $('reb').textContent=has2?(on?'재림 켜짐 · '+CH[sel[slot]+'_r'].name.split(', ')[0]:'재림 켜기'):'재림 없음'; $('rebi').disabled=!has2; }
  for(const w of ['me','foe']){ const c=CH[w==='foe'&&RAID()?OPT.mon:kOf(w)],b=$('slot-'+w); b.querySelector('b').textContent=c.name.split(', ')[1]; b.querySelector('span').textContent=c.mon?'보스 몬스터':c.name.split(', ')[0]+' · '+c.grade+' '+c.cls+(c.re?' · 재림':''); b.setAttribute('aria-pressed',slot===w); }
  { const N=TN(); if(xs(slot)&&(N<2||+slot.slice(2)>=N-1)) slot='me';
    if(RAID()&&(slot==='foe'||xs(slot)&&slot.slice(0,2)==='fo')) slot='me'; if(mode===5&&!practice&&xs(slot)&&slot.slice(0,2)===(raidBoss()?'al':'fo')) slot='me';
    $('roster').innerHTML=N>1?['al','fo'].filter(gk=>RAID()?gk==='al':!(mode===5&&!practice)||gk===(raidBoss()?'fo':'al')).map(gk=>'<div class="rrow'+(gk==='fo'?' foe':'')+'"><em>'+(gk==='al'?'우리 팀':'상대 팀')+'</em>'+Array.from({length:N-1},(_,i)=>{ const k=sel[gk][i],ok=k&&CH[k]; return '<button type="button" class="chip'+(slot===gk+i?' on':'')+(ok?'':' rnd')+'" data-r="'+gk+i+'">'+(ok?CH[k].name.split(', ')[1]:'무작위')+'</button>'; }).join('')+'</div>').join('')+'<button type="button" class="ghost" id="rclr" style="height:36px;margin-top:8px"'+(xs(slot)?'':' disabled')+'>고른 칸을 무작위로 되돌리기</button>':''; }
  $('hint').textContent=slot==='me'?'아래에서 내 캐릭터를 고른다':slot==='foe'?'아래에서 상대를 고른다':'아래에서 이 칸의 팀원을 고른다 (안 고르면 무작위)';
  const hid=c=>typeof locked==='function'&&locked(c.key),gok=c=>!c.re&&!hid(c)&&(gf==='전체'||c.grade===gf); $('tabs').innerHTML=ORDER.map(c=>'<button type="button" role="tab" data-c="'+c+'" aria-selected="'+(tab===c)+'">'+c+'<small>'+Object.values(CH).filter(x=>x.cls===c&&gok(x)).length+'</small></button>').join('');
  const b=CLASSES[tab]; $('clsline').textContent='@'+tab+' · 체력 '+b.hp+' / 공격 '+b.atk;
  const qq=($('q').value||'').trim(); $('tabs').style.display=$('gf').style.display=qq?'none':''; $('clsline').textContent=qq?"'"+qq+"' 찾은 결과 (직업·등급 가리지 않음)":$('clsline').textContent; drawRecent();
  $('list').innerHTML=Object.values(CH).filter(c=>qq?!c.re&&!hid(c)&&c.name.includes(qq):c.cls===tab&&gok(c)).sort((a,b)=>GORD[a.grade]-GORD[b.grade]).map(c=>{ const [ttl,nm]=c.name.split(', '),m=sel.me===c.key,f=sel.foe===c.key;
    return '<div class="ch'+(m?' me':'')+(f?' foe':'')+'" style="--g:'+GCOL[c.grade]+'"><button class="pick" type="button" data-k="'+c.key+'"><div class="ttl">'+ttl+'<span class="gr">'+c.grade+(CH[c.key+'_r']?' · 재림 있음':'')+'</span>'+(m?'<span class="tagme">나</span>':'')+(f?'<span class="tagfoe">상대</span>':'')+'</div><div class="nm"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:'+c.col+';margin-right:7px"></i>'+nm+'</div><div class="rt">'+rate(c.key)+(typeof mastery==='function'?mastery(c.key):'')+'</div></button><button class="info" type="button" data-i="'+c.key+'">스킬</button></div>'; }).join('')+(typeof lockNote==='function'?lockNote(tab,qq):''); }
$('tabs').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; tab=b.dataset.c; drawSel(); };
$('slot-me').onclick=()=>{ slot='me'; tab=CH[sel.me].cls; drawSel(); goPage('chars'); }; $('slot-foe').onclick=()=>{ if(RAID()){ info(OPT.mon); return; } slot='foe'; tab=CH[sel.foe].cls; drawSel(); goPage('chars'); };
/* 고르기: 고른 캐릭터는 '최근' 줄에 남는다(여섯까지) */
let recent=[];
function pickCh(k){ if(!CH[k]||CH[k].re) return; if(xs(slot)) sel[slot.slice(0,2)][+slot.slice(2)]=k; else { sel[slot]=k; sel[slot+'R']=false; } recent=[k].concat(recent.filter(x=>x!==k)).slice(0,6); drawSel(); save(); }
function drawRecent(){ $('recent').innerHTML=recent.length?'<em>최근</em>'+recent.filter(k=>CH[k]).map(k=>'<button type="button" data-k="'+k+'"><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:'+CH[k].col+';margin-right:6px"></i>'+CH[k].name.split(', ')[1]+'</button>').join(''):''; }
$('recent').onclick=e=>{ const b=e.target.closest('button'); if(b) pickCh(b.dataset.k); };
$('q').addEventListener('input',()=>drawSel());
$('list').onclick=e=>{ const i=e.target.closest('.info'); if(i) return info(i.dataset.i); const p=e.target.closest('.pick'); if(p) pickCh(p.dataset.k); };
$('roster').onclick=e=>{ const c=e.target.closest('.chip'); if(c){ slot=c.dataset.r; drawSel(); return; } if(e.target.closest('#rclr')&&xs(slot)){ sel[slot.slice(0,2)][+slot.slice(2)]=null; drawSel(); save(); } };
$('reb').onclick=()=>{ if(xs(slot)||!CH[sel[slot]+'_r']) return; sel[slot+'R']=!sel[slot+'R']; drawSel(); save(); };
$('rebi').onclick=()=>{ if(!xs(slot)&&CH[sel[slot]+'_r']) info(sel[slot]+'_r'); };
$('calls').textContent=CALLS;
function modeNote(){ const T=practice?1:teamN; $('raid').hidden=!(mode===5&&!practice); $('monrow').hidden=!RAID(); if(RAID()&&typeof drawMon==='function') drawMon(); $('size').style.visibility=mode===5&&!practice?'hidden':'visible'; $('mode').querySelector('[data-m="1"]').textContent=T>1?'섬멸전':'단판'; $('mode').querySelector('[data-m="3"]').textContent=T>1?(3*T)+'처치 선취':'5판 3선승'; $('size').style.opacity=practice?.4:1;
  $('modenote').textContent=RAID()?'우리 팀 '+T+'명이 보스 몬스터 하나와 싸운다. '+Math.round(RAIDT/60)+'분 안에 쓰러뜨리면 이기고 시간이 다 되면 진다. 쓰러지면 10초 뒤 부활하지만 데스카운트를 하나 쓴다. 데스카운트는 팀 전체가 나눠 쓰고, 레이드 난이도마다 다르다(소란 1 · 집결 2 · 결속 2 · 군주 3 · 위신 3). 다 쓴 뒤 모두 쓰러지면 진다. 보스의 큰 스킬은 쓰기 전에 범위가 먼저 보이니 그 사이에 벗어난다. 보스는 밀려나거나 뜨지 않고 기절·침묵·둔화 같은 상태이상은 절반만 간다.':mode===5&&!practice?'다섯이 싸운다: 용사 넷과 마왕 하나. 마왕은 체력이 5배이고 재사용 대기시간이 절반이며 체력 비례 피해를 절반만 받는다. 용사는 마왕을 쓰러뜨리면, 마왕은 용사를 모두 쓰러뜨리면 이긴다. 부활은 없다. '+(raidBoss()?'상대 칸이 용사 하나, 상대 팀 칸 셋이 나머지 용사다.':'상대 칸이 마왕, 우리 팀 칸 셋이 동료 용사다.')+' 안 고른 칸은 컴퓨터가 무작위로 채운다. 신화 캐릭터는 마왕이 될 수 없다.':mode===4&&!practice?'맵 가운데에 점령 지점이 생긴다. 한 팀만 올라서 있으면 1초에 1점, '+CAPGOAL+'점을 먼저 모으면 이긴다. 쓰러져도 3초 뒤 부활한다.'+(T>1?' 팀원 칸을 눌러 직접 고를 수 있다.':''):practice?'상대 칸의 캐릭터가 샌드백이 된다(1대1). 쓰러지면 바로 다시 선다. 끝내려면 싸우는 중 ≡ 버튼.':T>1?(mode===1?'부활 없음. 상대 팀 '+T+'명을 모두 쓰러뜨리면 이긴다. 쓰러지면 남은 아군을 따라 관전한다.':'쓰러져도 3초 뒤 부활. 팀 합계 '+(3*T)+'번 먼저 처치하면 이긴다.')+' 팀원 칸을 눌러 직접 고를 수 있고 안 고른 칸은 무작위로 채운다.':(mode===1?'먼저 쓰러뜨리면 이긴다.':'쓰러져도 3초 뒤 부활. 3번 먼저 처치하면 이긴다.'); if($('hint')) drawSel(); }
$('size').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; teamN=+b.dataset.n; $('size').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); modeNote(); save(); };
$('gf').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; gf=b.dataset.g; $('gf').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); drawSel(); save(); };
function setMode(m){ practice=m===0; mode=m||1; modeNote(); $('mode').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.m===m)); $('popt').hidden=!practice; $('start').textContent=practice?'연습 시작':'전투 시작'; save(); }
$('mode').onclick=e=>{ const b=e.target.closest('button'); if(b) setMode(+b.dataset.m); };
function rowPick(id,fn){ $(id).onclick=e=>{ const b=e.target.closest('button'); if(!b) return; $(id).querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); fn(+b.dataset.v); save(); }; }
rowPick('sinf',v=>sandInf=!!v); rowPick('sact',v=>sandAct=v);
/* 무작위에 나올 등급: OPT.rg에 쉼표로 적는다. 상대·내 캐릭터 무작위와 다인전의 빈 칸 채우기에 함께 쓰인다. */
const RGS=['고화','서사','전설','히든','신화'];
function randPool(ex){ const ok=new Set(OPT.rg.split(',')),all=Object.keys(CH).filter(k=>!CH[k].re&&!(ex&&ex.has(k))); const L=all.filter(k=>ok.has(CH[k].grade)); return L.length?L:all.filter(k=>CH[k].cls!=='신화'); }
function drawRg(){ const ok=new Set(OPT.rg.split(',')); $('rg').innerHTML=RGS.map(gd=>'<button type="button" data-g="'+gd+'" aria-pressed="'+ok.has(gd)+'">'+gd+'</button>').join(''); }
$('rg').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const ok=new Set(OPT.rg.split(',').filter(Boolean)); if(ok.has(b.dataset.g)) ok.delete(b.dataset.g); else ok.add(b.dataset.g); OPT.rg=RGS.filter(x=>ok.has(x)).join(','); drawRg(); save(); };
$('randme').onclick=()=>{ const k=randPool(new Set([sel.foe])); sel.meR=false; sel.me=k[Math.floor(Math.random()*k.length)]; tab=CH[sel.me].cls; slot='me'; drawSel(); save(); };
$('rand').onclick=()=>{ const k=randPool(new Set([sel.me])); sel.foeR=false; sel.foe=k[Math.floor(Math.random()*k.length)]; tab=CH[sel.foe].cls; slot='foe'; drawSel(); save(); };
function save(){ try{ localStorage.setItem('aether1',JSON.stringify({v:3,sel,diff,m:practice?0:mode,CFG,sandHp,sandInf,sandAct,teamN,gf,OPT,recent})); drawSum();; }catch(x){} if(window.UI) UI.emit('sel'); }
$('diff').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; diff=+b.dataset.d; $('diff').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)); save(); };
function bind(id,out,key,unit){ const i=$(id),o=$(out),f=()=>{ CFG[key]=+i.value; o.textContent=i.value+unit; }; i.addEventListener('input',f); f(); }
/* 1.9.11: 저장된 설정을 엔진이 처음 저장하기(save) 전에 읽어 둔다. 뒤에 더한 설정(익명 통계 · 친구 초대 · 글자 크기 · 카드 캐릭터)은 이것을 읽는다 */
const SAVE1=(()=>{ try{ return JSON.parse(localStorage.getItem('aether1')||'null'); }catch(x){ return null; } })();
try{ const d=SAVE1; if(d&&Array.isArray(d.recent)) recent=d.recent.filter(k=>CH[k]&&!CH[k].re).slice(0,6); if(d&&d.OPT){ for(const S0 of SETTINGS){ const o=S0.opts.find(o=>String(o[0])===String(d.OPT[S0.k])); if(o) OPT[S0.k]=o[0]; } if(d.OPT.capv!==1&&+d.OPT.cap===60) OPT.cap=120; /* 옛 「매끄럽게 (60)」은 상한 없이 화면 빠르기대로 그렸다. 그 뜻을 이어 최대(120)로 옮긴다 */ if(d.OPT.map==='random'||hasK(MAPS,d.OPT.map)) OPT.map=d.OPT.map; if(d.OPT.raid==='boss') OPT.raid='boss'; if(d.OPT.monhp==='card') OPT.monhp='card'; if(typeof d.OPT.mon==='string') OPT.mon=d.OPT.mon; if(typeof d.OPT.rg==='string') OPT.rg=d.OPT.rg.split(',').filter(x=>['고화','서사','전설','히든','신화'].includes(x)).join(','); } }catch(x){}
OPT.view=VIEW||'auto';   /* 화면 방식은 aetherView가 정한다(설정 화면의 눌린 칸만 맞춘다) */
try{ const d=SAVE1; if(d){ if([1,2,3,5].includes(d.teamN)){ teamN=d.teamN; $('size').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.n===teamN)); } if(['전체','고화','서사','전설','히든','신화'].includes(d.gf)){ gf=d.gf; $('gf').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.g===gf)); } if(CH[d.sel.me]&&!CH[d.sel.me].re) sel.me=d.sel.me; if(CH[d.sel.foe]&&!CH[d.sel.foe].re) sel.foe=d.sel.foe; sel.meR=!!d.sel.meR; sel.foeR=!!d.sel.foeR; for(const gk of ['al','fo']) if(Array.isArray(d.sel[gk])) sel[gk]=[0,1,2,3].map(i=>{ const k=d.sel[gk][i]; return k&&CH[k]&&!CH[k].re?k:null; }); diff=d.diff|0; $('diff').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.d===diff));
    if(d.v>=3&&d.CFG){ $('s-speed').value=d.CFG.speed; $('s-atk').value=d.CFG.atkInt; $('s-reach').value=d.CFG.reach; if(d.CFG.kb!==undefined) $('s-kb').value=d.CFG.kb; } sandHp=d.sandHp||1000; $('s-sand').value=sandHp; sandInf=!!d.sandInf; sandAct=d.sandAct|0;
    $('sinf').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.v===(sandInf?1:0))); $('sact').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.v===sandAct)); setMode(d.m===0?0:(d.m===3?3:d.m===4?4:d.m===5?5:d.m===6?6:d.m===7?7:1)); tab=CH[sel.me].cls; } }catch(x){}
bind('s-speed','o-speed','speed','칸/초'); bind('s-atk','o-atk','atkInt','초'); bind('s-reach','o-reach','reach','칸'); bind('s-kb','o-kb','kb','칸');
{ const i=$('s-sand'),o=$('o-sand'),f=()=>{ sandHp=+i.value; o.textContent=sandHp; }; i.addEventListener('input',f); i.addEventListener('change',()=>save()); f(); }
['s-speed','s-atk','s-reach','s-kb'].forEach(id=>$(id).addEventListener('change',()=>save()));
/* 손가락 기기: 설정(화면 방향·전체 화면)에 따라 전체 화면으로 바꾸고 방향을 고정한다. 자동이거나 고정이 안 되는 기기에서는 지금 방향 그대로 시작한다. */
async function goOri(){ if(FINE) return; try{ const d=document.documentElement,so=screen.orientation,lock=OPT.ori!=='auto'; if((OPT.full||lock)&&!document.fullscreenElement&&d.requestFullscreen) await d.requestFullscreen({navigationUI:'hide'});
  if(so){ if(lock&&so.lock){ const wl=OPT.ori==='land'; await so.lock(wl?'landscape':'portrait'); for(let i=0;i<12&&(innerWidth>innerHeight)!==wl;i++) await new Promise(r=>setTimeout(r,50)); } else if(!lock&&so.unlock) so.unlock(); } }catch(x){} }
let starting=false; async function launch(){ if(NET.client){ NET.wait(); return; } if(starting) return; starting=true; audioOn(); try{ await Promise.race([goOri(),new Promise(r=>setTimeout(r,1500))]); } finally { starting=false; } begin(); }
/* 큰 단추 #start · #again · #back의 누름은 game/flow.js(fightPress · againPress · backPress) 한 곳에서 단다(4.0: 판마다 감싸던 onclick 사슬을 접었다) */

$('sel').addEventListener('pointerdown',()=>{ if(!$('sel').hidden&&!running) bgmStart(); },{passive:true});
$('bgmb').onclick=e=>{ e.stopPropagation(); bgmOff=!bgmOff; $('bgmb').textContent=bgmOff?'음악 켜기':'음악 끄기'; if(bgmOff) bgmStop(); else bgmStart(); };
document.addEventListener('visibilitychange',()=>{ if(document.hidden) bgmStop(); else if(!running&&!$('sel').hidden&&AC) bgmStart(); });
$('menu').onclick=()=>{ if(running&&!over){ paused=true; stick.x=stick.y=0; for(const k in held) held[k]=false; $('pause').hidden=false; } };
$('p-resume').onclick=()=>{ $('pause').hidden=true; paused=false; last=performance.now(); };
const resume=()=>{ $('pause').hidden=true; paused=false; last=performance.now(); };
$('p-cd').onclick=()=>{ for(const k in me.cd) me.cd[k]=0; me.ultUsed=false; resume(); };
$('p-free').onclick=()=>{ pFree=!pFree; $('p-free').textContent='궁극기 조건 무시: '+(pFree?'켬':'끔'); };
$('p-heal').onclick=()=>{ me.hp=me.max; foe.hp=foe.max; resume(); };
$('p-zero').onclick=()=>{ dlog=[]; total=0; best=0; me.dealt={}; resume(); };
$('p-mute').onclick=()=>{ muted=!muted; $('p-mute').textContent=muted?'소리 켜기':'소리 끄기'; };
/* 그만두기는 두 번 눌러야 한다: 처음 누르면 무엇을 잃는지 보이고(ui/fight.js 멈춤 시트가 _arm을 보고 확인 칸을 연다) 다시 누르면 그만둔다. 시트를 닫으면 처음으로 */
{ const q=$('p-quit'); q.onclick=()=>{ if(!q._arm){ q._arm=1; q.textContent='그만둔다'; if(window.UI) UI.emit('pz:quit',true); return; } q._arm=0; q.textContent='그만두기'; $('pause').hidden=true; paused=false; over={winner:null,t:now}; if(typeof netQuit==='function') netQuit(); showResult(); }; }
function info(key){ if(window.UI) UI.emit('info',key); const c=CH[key],[ttl,nm]=c.name.split(', '); $('i-ttl').textContent=ttl; $('i-title').textContent=nm; $('i-sub').textContent=c.grade+' · '+c.cls+' · 체력 '+c.hp+' / 공격 '+c.atk+' (직업 기준값)';
  if(typeof fmtCard==='function') $('i-text').innerHTML=fmtCard(CARDTEXT[key]); else $('i-text').innerHTML=(CARDTEXT[key]||'').split('\n').map(l=>/^\s*#/.test(l)?'<span style="color:var(--muted)">'+esc(l)+'</span>':/^\s*@/.test(l)?'<span style="color:var(--g-seosa)">'+esc(l)+'</span>':esc(l).replace(/'[^']*'/g,m=>'<span style="color:var(--ok)">'+m+'</span>')).join('\n');
  $('i-map').innerHTML='<tr><th>버튼</th><th>스킬</th></tr>'+['n1','n2','aw','ult','crouch','x1','x2','x3','x4'].filter(s=>c.skills[s]).map(s=>'<tr><td>'+String(c.skills[s].kind||KIND[s]||'신화').replace('Active-Awaken','각성').replace('Active','일반').replace('Ultimate','궁극')+(s==='n1'?' ①':s==='n2'?' ②':s[0]==='x'?' '+(+s[1]+4)+'번 칸':'')+'</td><td>'+c.skills[s].name+(c.skills[s].need?' · '+c.skills[s].need:'')+'</td></tr>').join('')+(c.altBasic?'<tr><td>기본기</td><td>카드의 기본 공격 변화</td></tr>':'');
  $('i-note').textContent=c.note||'없음. 카드 그대로다.'; $('i-lore').innerHTML=loreHtml(key); if(typeof guideHtml==='function') $('i-guide').innerHTML=guideHtml(key); $('info').hidden=false; $('info').scrollTop=0; }
/* 세계관 연결: 정리본에서 뽑은 대목(lore.js)과, 카드·세계관 글에 서로 이름이 나오는 인물들 */
const nameRe=n=>new RegExp('(^|[^가-힣])'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^가-힣]|(은|는|이|가|을|를|의|와|과|도|에게|에|로)([^가-힣]|$))');
function related(key){ const bk=CH[key].re?CH[key].base:key,my=CH[bk].name.split(', ')[1],L=LORE[bk],txt=k=>(CARDTEXT[k]||'')+' '+(CARDTEXT[k+'_r']||'')+' '+(LORE[k]?[LORE[k].me||''].concat(LORE[k].rel.map(x=>x[1]),LORE[k].st).join(' '):''); const mine=txt(bk),out=[];
  for(const k in CH){ if(CH[k].re||k===bk) continue; const nm=CH[k].name.split(', ')[1]; if(nm.length<2) continue; if(nameRe(nm).test(mine)||(my.length>=2&&nameRe(my).test(txt(k)))) out.push(k); } return out.slice(0,12); }
function loreHtml(key){ const bk=CH[key].re?CH[key].base:key,L=LORE[bk],R=related(key); let h='';
  if(L){ h+='<h2>세계관</h2>'; if(L.me) h+='<p class="note">'+esc(L.me)+'</p>'; h+=L.st.map(x=>'<p class="note">'+esc(x)+'</p>').join('')+L.rel.map(x=>'<p class="note"><b style="color:var(--gold)">'+esc(x[0])+'</b> — '+esc(x[1])+'</p>').join(''); }
  if(R.length) h+='<h2>함께 나오는 인물</h2><div class="row" id="i-rel">'+R.map(k=>'<button type="button" data-i="'+k+'" style="flex:0 1 auto;min-width:0;padding:0 12px;height:38px"><i style="display:inline-block;width:8px;height:8px;border-radius:50%;background:'+CH[k].col+';margin-right:6px"></i>'+CH[k].name.split(', ')[1]+'</button>').join('')+'</div>';
  return h||''; }
$('i-lore').onclick=e=>{ const b=e.target.closest('button[data-i]'); if(b) info(b.dataset.i); };
$('i-close').onclick=()=>{ $('info').hidden=true; };
$('p-me').onclick=()=>info(me.key); $('p-foe').onclick=()=>info(foe.key);
/* 설정 단추 줄 */
function drawOpts(){ const h=SETTINGS.map(s=>'<h2>'+s.name+'</h2><div class="row" data-o="'+s.k+'">'+s.opts.map(o=>'<button type="button" data-v="'+o[0]+'" aria-pressed="'+(String(OPT[s.k])===String(o[0]))+'">'+o[1]+'</button>').join('')+'</div>'+(s.note?'<p class="note">'+s.note+'</p>':'')).join(''); document.querySelectorAll('.optbox').forEach(b=>b.innerHTML=h); }
document.querySelectorAll('.optbox').forEach(box=>box.onclick=e=>{ const b=e.target.closest('button'); if(!b) return; const S0=SETTINGS.find(s=>s.k===b.parentNode.dataset.o),o=S0&&S0.opts.find(o=>String(o[0])===b.dataset.v); if(!o) return; OPT[S0.k]=o[0]; drawOpts(); if(S0.apply) S0.apply(); save(); });
/* 맵 고르기 + 작은 미리보기 */
function drawMaps(){ $('maps').innerHTML=Object.keys(MAPS).map(k=>'<button type="button" data-k="'+k+'" aria-pressed="'+(OPT.map===k)+'">'+MAPS[k].name+'</button>').join('')+'<button type="button" data-k="random" aria-pressed="'+(OPT.map==='random')+'">무작위</button>';
  const m=MAPS[OPT.map],c=$('mapcv'),x=c.getContext('2d'); if(!m){ c.width=c.height=0; c.style.display='none'; $('mapnote').textContent='판마다 맵을 무작위로 고른다.'; return; } c.style.display='block';
  const L=arenaLand(),w=L?m.h:m.w,h=L?m.w:m.h,k=Math.max(2,Math.min(4,Math.floor(150/Math.max(w,h)))),d=1; c.style.imageRendering='pixelated'; x.imageSmoothingEnabled=false; c.width=Math.round(w*k*d); c.height=Math.round(h*k*d); c.style.width=w*k+'px'; c.style.height=h*k+'px'; x.setTransform(k*d,0,0,k*d,0,0);
  const P=(px,py)=>L?[m.h-py,px]:[px,py]; x.fillStyle=m.theme.floor; x.fillRect(0,0,w,h); x.strokeStyle='rgba('+m.theme.ring+',.4)'; x.lineWidth=.25; for(const r of (m.rings||[])){ x.beginPath(); x.arc(w/2,h/2,r,0,7); x.stroke(); }
  for(const f of (m.feats||[])){ const [fx2,fy2]=P(f.x,f.y); x.beginPath(); if(f.t==='storm'){ x.arc(fx2,fy2,f.r1,0,7); x.strokeStyle='rgba(201,160,255,.9)'; x.setLineDash([.8,.6]); x.stroke(); x.setLineDash([]); continue; } x.arc(fx2,fy2,f.r,0,7); if(f.t==='gate'){ const [gx,gy]=P(f.x2,f.y2); x.moveTo(gx+f.r,gy); x.arc(gx,gy,f.r,0,7); x.fillStyle='rgba(198,161,255,.7)'; } else x.fillStyle=f.t==='pillar'?'#4a568f':f.t==='crate'?'#c9a05a':'rgba('+PADS[f.kind].col+',.45)'; x.fill(); }
  const sp=m.spawn||6,[ax,ay]=P(m.w/2,m.h/2+sp),[bx,by]=P(m.w/2,m.h/2-sp); x.fillStyle='#8fe9ff'; x.beginPath(); x.arc(ax,ay,.8,0,7); x.fill(); x.fillStyle='#ff7d8c'; x.beginPath(); x.arc(bx,by,.8,0,7); x.fill(); x.strokeStyle=m.theme.edge; x.lineWidth=.5; x.strokeRect(.25,.25,w-.5,h-.5);
  $('mapnote').textContent=m.name+' · '+(L?m.h+'×'+m.w:m.w+'×'+m.h)+'칸 · '+m.desc; }
$('raid').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; $('raid').querySelectorAll('button').forEach(q=>q.setAttribute('aria-pressed',q===b)); OPT.raid=b.dataset.v; modeNote(); save(); };
$('maps').onclick=e=>{ const b=e.target.closest('button'); if(!b) return; OPT.map=b.dataset.k; drawMaps(); save(); };
addEventListener('resize',()=>{ if(!running) drawMaps(); });
/* ───── 앱 꼴의 살림: 쪽 넘기기 · 알림 · 단추 크기 · 뒤로 가기 · 화면 켜 두기 ───── */
let page='play';
function goPage(p){ if(!document.querySelector('section[data-page="'+p+'"]')) return; page=p; document.querySelectorAll('section[data-page]').forEach(x=>x.hidden=x.dataset.page!==p); $('nav').querySelectorAll('button').forEach(b=>b.setAttribute('aria-selected',b.dataset.p===p)); $('pages').scrollTop=0; if(p==='net'&&typeof drawNet==='function') drawNet(); if(p==='chars') drawSel(); if(window.UI) UI.emit('page',p); }
$('nav').onclick=e=>{ const b=e.target.closest('button'); if(b) goPage(b.dataset.p); };
let toastT=0; function toast(t,ms){ const el=$('toast'); el.textContent=t; el.classList.add('on'); if(window.UI) UI.emit('toast',t); clearTimeout(toastT); toastT=setTimeout(()=>el.classList.remove('on'),ms||2200); }
function uiApply(){ document.documentElement.style.setProperty('--ui',OPT.ui); document.body.classList.toggle('lefty',!!OPT.lefty); if(running){ fit(); draw(); } }
function drawSum(){ const el=$('sumline'); if(!el) return; const T=practice?1:teamN,a=practice?'연습':mode===6?'레이드 '+T+'명 · '+(CH[OPT.mon]?CH[OPT.mon].name.split(', ')[1]:''):mode===5?'대돌격 · '+(raidBoss()?'내가 마왕':'내가 용사'):mode===7?'3대3 태그매치':(T+'대'+T)+' '+(mode===4?'점령전':mode===3?(T>1?3*T+'처치 선취':'5판 3선승'):(T>1?'섬멸전':'단판')); el.textContent=a+' · '+(OPT.map==='random'?'맵 무작위':(MAPS[OPT.map]||MAPS.basic).name)+(practice?'':' · 컴퓨터 '+['쉬움','보통','어려움'][diff]); }
/* 뒤로 가기(안드로이드의 뒤로 단추·몸짓): 열린 것부터 하나씩 닫고, 싸우는 중이면 멈춘다. 대전 쪽에서 한 번 더 누르면 앱이 닫힌다 */
/* 뒤로 · Esc 옛 사슬: 뒤 판 덩어리가 backStep.on에 처리기를 넣는다(나중에 넣은 것이 먼저 돈다 · true를 돌려주면 거기서 끝). 모두 아니면 아래 바탕 차례 */
function backStep(){ const L=backStep.on; for(let i=L.length-1;i>=0;i--) if(L[i]()) return true; if(!$('tower').hidden&&!running){ $('tower').hidden=true; return true; } if(!$('build').hidden){ $('build').hidden=true; return true; } if(!$('welcome').hidden){ $('w-close').click(); return true; } if(!$('forge').hidden){ $('forge').hidden=true; return true; } if(!$('info').hidden){ $('info').hidden=true; return true; } if(!$('bench').hidden){ $('b-close').click(); return true; } if(!$('pause').hidden){ $('p-resume').click(); return true; } if(running&&!over){ $('menu').click(); return true; } if(!$('res').hidden){ $('back').click(); return true; } if(page!=='play'){ goPage('play'); return true; } return false; }
backStep.on=[];
try{ history.replaceState({aether:0},''); history.pushState({aether:1},''); addEventListener('popstate',()=>{ if(backStep()){ try{ history.pushState({aether:1},''); }catch(x){} } else toast('한 번 더 누르면 닫힌다'); }); }catch(x){}
/* 싸우는 동안에는 화면이 꺼지지 않게 한다(되는 기기에서만) */
let wake=null; async function wakeOn(){ try{ if(!wake&&navigator.wakeLock&&!document.hidden){ wake=await navigator.wakeLock.request('screen'); wake.addEventListener('release',()=>{ wake=null; }); } }catch(x){ wake=null; } }
function wakeOff(){ try{ if(wake) wake.release(); }catch(x){} wake=null; }
on('begin',wakeOn); document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&running) wakeOn(); });
/* 메뉴 단추를 누를 때의 작은 소리와 진동, 길게 눌러 뜨는 메뉴 막기 */
/* 누른 버튼마다 소리 갈래(r3): 보상 고르기 · 사기 · 탭 · 닫기/뒤로 · 큰 버튼 · 그 밖 */
function btnSnd(b){ const d=b.dataset||{}; if(d.rw!==undefined||d.tv!==undefined) return 'pick'; if(d.buy!==undefined) return 'buy'; if(d.p!==undefined||b.getAttribute('role')==='tab') return 'tab';
  const tx=String(b.getAttribute('aria-label')||b.textContent||'').trim(); if(/^(닫기|취소|뒤로|돌아가기|아니|←|✕|×)/.test(tx)) return 'back'; if(b.classList.contains('go')) return 'ok'; return 'ui'; }
document.addEventListener('click',e=>{ const b=e.target.closest&&e.target.closest('button'); if(!b||b.classList.contains('sk')||running&&!paused&&$('res').hidden) return; sfx(btnSnd(b)); try{ if(OPT.vib&&navigator.vibrate) navigator.vibrate(6); }catch(x){} },true);
document.addEventListener('contextmenu',e=>{ if(!(e.target&&/INPUT|TEXTAREA/.test(e.target.tagName))) e.preventDefault(); });
addEventListener('offline',()=>toast('인터넷이 끊겼다. 혼자 하는 것은 그대로 된다.',3200)); addEventListener('online',()=>toast('인터넷이 다시 붙었다.'));
uiApply(); drawSum();
document.body.classList.toggle('fst',!!OPT.fst); drawOpts(); drawMaps(); drawRg();
modeNote();
