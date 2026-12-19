/* 잔열 화면(UI.jy): 모험 탭의 「잔열」 카드 → 창 #jyv 하나에서 이야기 전체(서장 ~ 종장 · 크레디트)를 돈다.
   셈은 game/janyeol.js(JY · 보스 전투) · game/janyeol-story.js(장 표 JY.CH · 흐름 JY.story) · 장면 종류마다의 JY.MODE, 대사는 JY.TXT · JY.CHO, 도트는 UI.jySpr.
   그리기: 낮은 해상도의 버퍼(가로 192~360 · 세로 168~216)에 옆에서 본 장면을 그리고, 캔버스 자체를 정수 배로 키워 붙인다(CSS image-rendering:pixelated).
     세로 화면은 그림을 위에 두고 아래 빈자리에 말하는 사람의 얼굴 · 자막 · 선택지를 둔다. 셈은 1초에 60걸음(늘 1/60), 그림은 OPT.cap까지.
     히트스톱 · 느린 화면 · 게임 속도(보조 모드)는 화면의 걸음 모으기(acc)에만 곱한다: 셈은 그대로라 같은 입력이면 같은 판이 된다.
   연출: 대본의 {cut:'look',at,z}(정수 배 확대 · 다음 look까지 · 새 at 자리는 kit.at으로 단다) · 'beat'/'hold'(쉼) · 'sfx' · 'music' ·
     'tint' k: memory · dawn · dusk · night · white · ash · grey · 'bg' k(배경 바꾸기) · 'mem' id,vivid?(기억 카드 · 대본은 멈추지 않는다) · 'flag' k,v?(S.f[k]) ·
     'dots'(점 다섯 줄 · 2.2초 · 누르면 넘김) · 'ov' id,dx?(겹침 그림 · 이벨 앞 120px · 1초 번짐 · 6초 · 2초 흩어짐 · id 없으면 흩는다) 표시를 읽는다.
     모르는 표시는 건너뛴다(kit.beat로 더한 것은 부른다). 컷신 장면의 from/to · cho/next · 잔불 _e 대본 · 장 카드(kind chapter) · 끝 카드(kind end)는 흐름이 맡는다.
     굴 배경의 변형 cave_dark · cave_white · cave_ash는 굴 그림에 빛깔(night · white · ash)만 얹는다.
   조작: ←→ · A D 이동 · ↑↓ · W S 위아래(장면) · J · Z 공격 · K · X 받아내기(누르고 있으면 버티기) · Space · L 구르기 · E 부르기 · F 행동(장면) · 1~3 · ↑↓ Enter 말 고르기 · Enter 대사 넘기기 · L 로그 · A 자동(컷신) · Esc 길게 건너뛰기 · P · Esc 일시정지.
   터치: 아래 버튼은 전투 · 장면 중에만(장면이 kit.pad로 정한 것) · 게임패드: 왼쪽 스틱 · 십자 · A 공격 · X 받아내기 · B 구르기 · Y 부르기 · LB · RB 행동(장면) · Start 일시정지(선택지에서 B는 아무것도 고르지 않는다).
   버튼 표시는 마지막에 쓴 기기(키보드 · 터치 · Xbox · PS · Nintendo)를 따른다.
   저장 칸 aetherJanyeol(v:2): ok 잠김 풀림 · seen · clear/best/tries 요르 전투 기록 · st 이어하기 자리(체크포인트의 이야기 상태 S) · ste 잔불 판의 이어하기 자리(따로) ·
     far 가장 멀리 간 {c,s} · fin 이야기를 끝까지 본 횟수 · emb 잔불(어려움) 열림 · ash 지난 판에 태운 기억(장 선택에서 「재가 되었다」) ·
     ashGone 크레디트를 끝까지 봐서 걷힌 기억(다음에 장 선택을 열 때 잿빛이 차례로 걷히고 비운다) · me 모은 적 있는 기억 · tro 트로피 · o 설정.
     장 선택은 장의 sel 줄(JY.CH · fin:1이면 첫 클리어 뒤) · 줄의 from은 장면 enter의 o.from으로 간다.
     옛 저장(v.0.0.39: ck 'fight')은 4장 요르 전투 자리로 읽는다. 혼자서만 한다. 모양은 ui/janyeol.css

   ── 장면을 붙이는 법(phase 2 · ui/screens/janyeol-field/scab/b4/word/final.js) ──
   UI.jy.scene(k, def)  장면 종류 k(장 표의 sc.k)의 화면을 단다. def:
     enter(sc, S, kit, o)   장면 시작(o = {retry 다시 하는가, seed 이 장면의 씨앗, tries, from 장 선택이 고른 장면 안 자리|'', sub kit.ck로 적은 장면 안 체크포인트|null}).
                            셈은 JY.mnew(k, o.seed, 설정, S)로 만든다.
     step(dt, inp, kit)     1/60초 걸음마다(일시정지 · 컷신 · 선택지 동안은 부르지 않는다). inp = {l,r,u,d,atk,roll 누르고 있음 · atkP,rollP,talkP,actP 새로 누름}
                            → 셈에는 JY.mstep(G, dt, inp)(입력 기록은 거기서). 장면이 끝나면 kit.done(res) · 쓰러지면 kit.down(정보).
     draw(X, ctx)           배경(kit.bg 열쇠: sc.bg · 장의 bg) 위에 그린다. 월드 좌표(바닥 ctx.FL)로 그리고 화면 x는 ctx.sx(x, 시차).
                            ctx = {VW,VH,FL,camX,now,dt,al(걸음 사이 0~1),z,sx,S,sc}
     exit()                 장면을 떠날 때 · pad [{k:'l'|'r'|'u'|'d'|'atk'|'roll'|'talk'|'act', t 글, cls?}] 터치 버튼 · hud(el) 위 띠를 그린다(없으면 숨김)
     bot()?                 개발 자동 진행(UI.jy.dev.auto(1))일 때 걸음마다 inp 대신 쓸 입력 · peek()? 점검 도구용 요약
     over(X, ctx)?  어둠 · 별 위에 그린다(또렷해야 하는 글 · 빛) · lights(hole, ctx)? 어둠에 빛 구멍 hole(화면 x, 월드 y, 반지름, 세기)을 더 뚫는다(굴 배경일 때)
     tintA?  장면 · 컷의 빛깔(cut.tint) 세기를 0~1로 낮춘다(기본 1)
   UI.jy.cut(key, {draw(X, ctx), over?, lights?, tintA?})  굴 컷신 key 동안 기본 앞 그림(울란 · 요르 · 이벨) 대신 그 장의 자리를 그린다
   UI.jy.boss(id, {draw(X, G, c), fx(e, G, c)})  보스 전투(JY.BOSS[id])의 그림 · 사건 효과. c = {x 화면 x, y 발 y, face, al, now, put, pt, part, FL}.
     draw가 {knot:[x,y]}를 돌려주면 매듭을 그 자리에 그린다(없으면 JY.BOSS[id].knot).
   UI.jy.kit  장면이 쓰는 도구:
     그림   put(이름,x,y,face,장,투명) · pt(이름,자리,장,x,y,face) · has · nfr · spr · bust(canvas,얼굴,말함) · part(x,y,vx,vy,초,색,종류) · blot(ctx,'r,g,b',x,y,r,a) · hsh(a,b)
     카메라 cam.to(월드x) · cam.set(월드x) · cam.look(at,z) · cam.y(높이) · cam.bounds(월드 폭) · shake(점,초,dx,dy) · hitstop(장 수,느린 초,배) · flash(세기)
     글     line(사람,글) · bubble(글) · think(글) · say(줄 목록) · quiet() · hint(HTML|'') · choice(목록[{t}], {title,bust,keep,then(i)}) · play(열쇠|줄 목록, {then,stop,lb})
     소리   sfx(이름,값) · sfxPan(이름,-1~1) · music(곡, {겹:크기}?) · layers({겹:크기},초) · layer(겹,크기,초) · tempo(bpm) · pan(-1~1) · tone(hz) · mcut(초,효과음도,늦춤) ·
            ear(크기,초) 왼쪽 귀(끊기면 0.2 · 흐름이 S.body로 저절로 맞춘다) · mstop() · duck(크기,초) · vib(약,강,ms)
            장면의 곡은 장 표에 적기만 하면 흐름이 튼다: sc.music(없으면 장의 music · 'none'이면 끈다) · sc.layers {겹:크기} · sc.tempo
     등록   bg(id,{draw(X,ctx), fore?(X,ctx), light?:false, w?}) 배경 · beat(이름, fn) 대본의 {cut:이름} · at(이름, ()=>[월드x, 월드y, 시차]) look 자리
     흐름   done(res) · down(정보) · ck(작은 값) 장면 안 체크포인트 · pips(남은 칸, 모두|null) 왼쪽 위 칸(실 자국) · pad(목록) · trophy(id) · glyph(행동) · gk(행동) ·
            rand() · auto() · VW · VH · scale · FL · now · camX · S · sc
   보스 전투(sc.k 'fight')는 화면이 직접 연다: S.body · 잔불 · carry · cap · story를 JY.newFight로 넘기고, 이기면 res에 flag won_<보스> · <보스>_<끊긴 곳>을 넣는다.
     이야기 판(story:1)은 칸 G.pip(셋 · 잔불 둘)을 왼쪽 위에 보인다.
   흐름: 장면마다 JY.story.at(S) → 종류별로 연다 → res → JY.story.apply → next. 장 첫 장면에서 장 카드를 띄운다. 체크포인트(JY.story.isCk)에서 st를 저장한다. */
(()=>{ 'use strict';
  let dkUntil=0, hiJob=null, hiShown=true, fxc=null, cuLast=false, cbAt=0, cbTouch=-9, cbQ=false;
  if(typeof UI==='undefined'||typeof JY==='undefined'||!JY.newFight||UI.jy) return;
  const ST=JY.story||null;
  const $=id=>document.getElementById(id), h=UI.h, ic=n=>UI.icon?UI.icon(n):'';
  /* 오류: 처음 하나만 바깥에 알리고(콘솔 · 점검 도구) 2초 안에 셋이 넘으면 「문제가 생겼다」 카드로 멈춘다(망가진 채 돌지 않게) */
  let errN=0, errW=[], errHook=null;
  const later=e=>{ errN++; if(errN<=1) setTimeout(()=>{ throw e; },0); const t=performance.now(); errW=errW.filter(x=>t-x<2000); errW.push(t); if(errW.length>=3&&errHook) try{ errHook(); }catch(x){} };
  const auto=()=>typeof BOOTQ!=='undefined'&&!!BOOTQ.auto;
  const snd=(k,a)=>{ try{ if(typeof sfx==='function') sfx(k,a); }catch(e){} };
  const sndP=(k,p)=>{ try{ if(typeof sfxPan==='function') sfxPan(k,0,p); else snd(k); }catch(e){} };
  const music=id=>{ try{ if(typeof bgmPlay==='function'&&!auto()&&OPT.bgf!==0) bgmPlay(id); }catch(e){} };
  const mstop=()=>{ try{ if(typeof bgmStop==='function') bgmStop(); }catch(e){} };
  const duck=(lv,s)=>{ try{ if(typeof bgmDuck==='function'&&!auto()) bgmDuck(lv,s); }catch(e){} };
  const rm=()=>document.body.classList.contains('rm');
  const clamp=(v,a,b)=>v<a?a:v>b?b:v;
  const N=JY.N, FL=N.floor, KEY='aetherJanyeol';
  const Nn=()=>G&&G.n||N;
  const T=k=>JY.txt(k)||[], C=k=>JY.cho(k)||[];
  const mmss=s=>{ s=Math.max(0,Math.round(s)); return Math.floor(s/60)+':'+String(s%60).padStart(2,'0'); };

  /* ── 저장 · 설정(o) ── 읽을 때 꼴을 거른다 */
  const OPTN={sp:['느림','보통','빠름','즉시'],au:['끔','켬'],fs:['작게','보통','크게'],bg:['없음','50%','80%'],vib:['끔','켬'],sh:['끔','켬'],gs:['100%','90%','80%','70%']};
  const OPTL={sp:'글자 속도',au:'자동 넘김',fs:'자막 크기',bg:'자막 배경',vib:'진동',sh:'화면 흔들림',gs:'게임 속도'};
  const ASN={v:['100%','85%','70%'],te:['보통','길게','더 길게'],tk:['보통','길게','더 길게'],de:['보통','약하게','아주 약하게'],ear:['끔','켬'],nd:['끔','켬']};
  const ASL={v:'요르 · 실 화살 속도',te:'예고 길이',tk:'부르기 틈',de:'절망 세기',ear:'귀를 잃어도 예고 보기',nd:'쓰러지지 않음'};
  const CPS=[24,38,70,0], GSV=[1,.9,.8,.7], ASV={v:[1,.85,.7],te:[1,1.25,1.5],tk:[1,1.3,1.6],de:[1,.6,.3]};
  const en=(v,n,d)=>Number.isInteger(v)&&v>=0&&v<n?v:d;
  const optOf=o=>{ o=o&&typeof o==='object'&&!Array.isArray(o)?o:{}; const a=o.as&&typeof o.as==='object'&&!Array.isArray(o.as)?o.as:{}, OP=typeof OPT!=='undefined'?OPT:{};
    return {sp:en(o.sp,4,1),au:en(o.au,2,0),fs:en(o.fs,3,1),bg:en(o.bg,3,1),vib:en(o.vib,2,OP.vib===0?0:1),sh:en(o.sh,2,OP.shake===0?0:1),gs:en(o.gs,4,0),
      as:{v:en(a.v,3,0),te:en(a.te,3,0),tk:en(a.tk,3,0),de:en(a.de,3,0),ear:en(a.ear,2,0),nd:en(a.nd,2,0)}}; };
  /* 4장 요르 전투의 자리(장 표에서 찾는다 · 옛 저장을 옮길 때) */
  const yorAt=()=>{ const C=JY.CH||[]; for(let c=0;c<C.length;c++){ const j=C[c].sc.findIndex(x=>x.k==='fight'&&x.boss==='yor'); if(j>=0) return {c,s:j}; } return {c:0,s:0}; };
  const IDR=/^[A-Za-z0-9_:.\-]{1,40}$/;
  const idl=(a,mx)=>Array.isArray(a)?Array.from(new Set(a.filter(x=>typeof x==='string'&&IDR.test(x)))).slice(0,mx||400):[];
  const posOf=(p,C)=>{ if(!p||typeof p!=='object'||!Number.isInteger(p.c)||!Number.isInteger(p.s)) return null; const ch=C[p.c]; if(!ch) return null; return {c:p.c,s:clamp(p.s,0,ch.sc.length-1)}; };
  const load=()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} const n=(v,mx)=>Number.isFinite(v)&&v>=0?Math.min(mx,Math.floor(v)):0;
    if(!o||typeof o!=='object'||Array.isArray(o)) o={}; const C=JY.CH||[], Y=yorAt();
    let st=ST&&o.st?ST.san(o.st):null; if(!st&&ST&&o.ck==='fight'){ st=ST.stateAt(Y.c,Y.s); }   /* 옛 저장: 요르 전투 앞에서 멈춘 판 */
    let far=posOf(o.far,C); if(!far&&(o.seen||o.clear||o.ck)) far=o.clear?{c:Y.c,s:Math.min(Y.s+1,(C[Y.c]||{sc:[0]}).sc.length-1)}:{c:Y.c,s:Y.s};
    return {v:2,ok:o.ok?1:0,seen:o.seen?1:0,clear:n(o.clear,1e6),best:n(o.best,36e4),tries:n(o.tries,1e7),ck:st?'fight':'',stars:o.stars?1:0,o:optOf(o.o),
      st,ste:ST&&o.ste?(s2=>s2&&s2.ember?s2:null)(ST.san(o.ste)):null,far,fin:n(o.fin,1e6),emb:o.emb||o.fin?1:0,ash:idl(o.ash),ashGone:idl(o.ashGone),me:idl(o.me),tro:idl(o.tro,200),
      /* 기억첩: lb 지난 6장에서 태운 기억 · lk 남긴 기억 · bo 한 번이라도 탄 적 있는 기억(그을린 테) · ashB 크레디트 뒤 기억첩에서 걷힐 잿빛 */
      lb:idl(o.lb),lk:idl(o.lk),bo:idl(o.bo),ashB:idl(o.ashB),tips:idl(o.tips,60)}; };
  let M=load();
  /* 잔불(어려움) 판은 이어하기 자리를 따로 둔다: 보통 st · 잔불 ste */
  const slotK=()=>S&&S.ember?'ste':'st';
  /* 잠금: 아직 만드는 중인 모드라 코드를 넣은 사람만 한다. 원문은 두지 않고 암호값(보상 코드와 같은 codeKey)만 둔다 */
  const LOCKH='de201852300224f8b94353fb', unlocked=()=>!!M.ok;
  const save=()=>{ if(typeof PFLOCK!=='undefined'&&PFLOCK) return; M.ck=M.st?'fight':''; try{ localStorage.setItem(KEY,JSON.stringify(M)); }catch(e){} };
  const tryKey=v=>{ try{ if(typeof codeKey==='function'&&codeKey(v)===LOCKH){ M.ok=1; save(); return true; } }catch(e){} return false; };
  const asOn=()=>{ const a=M.o.as; return !!(a.v||a.te||a.tk||a.de||a.ear||a.nd||M.o.gs); };
  const assist=()=>{ const a=M.o.as; if(!(a.v||a.te||a.tk||a.de||a.ear||a.nd)) return undefined; const o={}; if(a.v) o.speed=ASV.v[a.v]; if(a.te) o.tele=ASV.te[a.te]; if(a.tk) o.talk=ASV.tk[a.tk]; if(a.de) o.desp=ASV.de[a.de]; if(a.ear) o.earVis=true; if(a.nd) o.noDown=true; return o; };

  /* ── 기기마다의 버튼 표시 ── kb · touch · xbox · ps · nin(Nintendo: 오른쪽이 A) */
  const GL={kb:{atk:'J',grd:'K',roll:'Space',talk:'E',act:'F',up:'↑',down:'↓',move:'← →',next:'Enter',ok:'Enter',pause:'Esc',skip:'Esc',log:'L',auto:'A',retry:'R'},
    touch:{atk:'공격',grd:'받아내기',roll:'구르기',talk:'부르기',act:'행동',up:'▲',down:'▼',move:'◀ ▶',next:'탭',ok:'탭',pause:'Ⅱ',skip:'건너뛰기',log:'로그',auto:'자동',retry:'다시'},
    xbox:{atk:'A',grd:'X',roll:'B',talk:'Y',act:'RB',up:'↑',down:'↓',move:'L',next:'A',ok:'A',pause:'≡',skip:'B',log:'Y',auto:'X',retry:'A'},
    ps:{atk:'✕',grd:'□',roll:'○',talk:'△',act:'R1',up:'↑',down:'↓',move:'L',next:'✕',ok:'✕',pause:'OPTIONS',skip:'○',log:'△',auto:'□',retry:'✕'},
    nin:{atk:'B',grd:'Y',roll:'A',talk:'X',act:'R',up:'↑',down:'↓',move:'L',next:'A',ok:'A',pause:'+',skip:'B',log:'Y',auto:'X',retry:'A'}};
  /* 패드의 버튼 번호(표준 배치): 확인 · 뒤로 · 말하기(Y) · 자동(X) */
  const PADI={xbox:{ok:0,bk:1,tk:3,al:2},ps:{ok:0,bk:1,tk:3,al:2},nin:{ok:1,bk:0,tk:2,al:3}};
  let dev='kb';
  /* 터치: 장면이 단 버튼 글(예: 2장 「흘리기」)이 있으면 그 글을 쓴다(아래 버튼과 안내 글이 같은 말이 되게) */
  const PADK={atk:'atk',roll:'roll',talk:'talk',act:'act',up:'u',down:'d'};
  const gl=a=>{ if(dev==='touch'&&PADK[a]&&Array.isArray(padNow)){ const b=padNow.find(x=>x&&x.k===PADK[a]&&typeof x.t==='string'&&x.t); if(b) return b.t; } return (GL[dev]||GL.kb)[a]||''; };
  const gk=a=>h`<kbd class="jy-g" data-a="${a}">${gl(a)}</kbd>`;
  /* 버튼 표시가 바로 뒤 낱말과 같으면(터치 버튼 이름이 「흘리기」라 「[흘리기] 흘리기」가 되는 것) 뒤 낱말을 숨긴다.
     뒤 낱말은 처음 볼 때 span.jy-gw로 감싸 두고, 기기가 바뀌어 표시가 달라지면(relabel) 다시 보인다 */
  const gdup=root=>{ if(!root) return; for(const k of root.querySelectorAll('kbd.jy-g')){ const w=k.nextSibling;
      if(w&&w.nodeType===3){ const m=/^(\s+)([^\s·,.]+)/.exec(w.data); if(m){ const sp=document.createElement('span'); sp.className='jy-gw'; sp.textContent=m[2]; w.data=w.data.slice(m[0].length); k.parentNode.insertBefore(document.createTextNode(m[1]),w); k.parentNode.insertBefore(sp,w); } }
      const gap=k.nextSibling,sp=gap&&gap.nextSibling; if(!(sp&&sp.nodeType===1&&sp.classList.contains('jy-gw'))) continue;
      /* 「[구르기] 구르기로」처럼 뒤 낱말이 표시 + 조사면 조사만 붙여 남긴다 */
      const kt=k.textContent.trim(), w0=sp.dataset.w||sp.textContent; sp.dataset.w=w0; const rest=w0.startsWith(kt)?w0.slice(kt.length):null, jo=rest!=null&&/^(으로|로|를|을|는|은|가|이|도|만|와|과)$/.test(rest);
      sp.hidden=w0===kt; sp.textContent=jo?rest:w0; if(gap.nodeType===3) gap.data=jo?'':' '; } };

  /* ── 도트 그림(UI.jySpr) · 없으면 네모 ── */
  const PH={ulan:[32,40,'#5b4a44'],ibel:[20,28,'#a8744a'],yor:[30,40,'#4f5a44'],mira:[28,42,'#5a4a5a'],dorn:[32,40,'#4a5060'],fei:[22,30,'#5a5446'],boss:[30,44,'#4a4048'],priest:[30,14,'#2a2030'],rift:[16,20,'#2a0a40'],arrow:[14,3,'#cfc8d8'],ember:[2,2,'#ff9a4a'],knot:[5,5,'#ff5a2a'],blade:[6,6,'#ff7a3a'],cave:[32,32,'#1a1420'],mine:[24,16,'#3a2a20'],torch:[6,12,'#ffb04a'],stars:[1,1,'#ffb060']};
  const phOf=n=>PH[n.split('_')[0]]||(n==='cave_back'||n==='cave_floor'?PH.cave:n==='mine_cart'?PH.mine:n==='torch_wall'?PH.torch:[12,12,'#555']);
  const cache={};
  const spr=n=>{ const D=UI.jySpr,S=D&&D.S&&D.S[n]; if(!S||!Array.isArray(S.f)||!S.f.length) return null; const c=cache[n]; if(c&&c.S===S) return c;
    const pal=Object.assign({},D.pal||{},S.pal||{}),fr=[];
    for(const rows of S.f){ if(!Array.isArray(rows)||!rows.length) continue; const w=S.w||rows[0].length,hh=S.h||rows.length,a=document.createElement('canvas'),b=document.createElement('canvas'); a.width=b.width=w; a.height=b.height=hh;
      const x=a.getContext('2d'),y=b.getContext('2d'),im=x.createImageData(w,hh),D2=im.data;
      rows.forEach((r,py)=>{ if(typeof r!=='string') return; let i=0; for(const ch of r){ if(i>=w) break; if(ch!=='.'&&ch!==' '){ const col=pal[ch]; if(col&&col.length>=7){ const o=(py*w+i)*4; D2[o]=parseInt(col.slice(1,3),16); D2[o+1]=parseInt(col.slice(3,5),16); D2[o+2]=parseInt(col.slice(5,7),16); D2[o+3]=col.length>=9?parseInt(col.slice(7,9),16):255; } } i++; } });
      x.putImageData(im,0,0); y.translate(w,0); y.scale(-1,1); y.drawImage(a,0,0); fr.push({n:a,m:b}); }
    /* px:2 = 새 해상도(640×360)에 맞춰 두 배 칸으로 그린 그림: 월드 크기(w · h · ax · ay)는 절반이고 그리기만 원래 칸으로(1:1). 없으면 옛 그림(버퍼에 2배로 커진다) */
    if(!fr.length) return null; const pk=+S.px>1?+S.px:1, cw=fr[0].n.width, ch=fr[0].n.height;
    return cache[n]={S,fr,px:pk,w:cw/pk,h:ch/pk,ax:(S.ax!=null?S.ax:cw>>1)/pk,ay:(S.ay!=null?S.ay:ch)/pk,fps:S.fps||4}; };
  let X=null, now=0, rnow=0, tk=1, rdt=0;
  const fiOf=(s,fi)=>fi==null?Math.floor(now*s.fps)%s.fr.length:Math.max(0,Math.min(s.fr.length-1,fi|0));
  /* 그림 하나: 발 가운데(x, y) 기준 · face -1이면 거울 · fi 장 번호(없으면 시간으로) */
  const put0=(n,x,y,face,fi,al)=>{ const s=spr(n); x=Math.round(x); y=Math.round(y); if(al!=null){ if(al<=0) return s; X.globalAlpha=al; }
    if(s){ const f=s.fr[fiOf(s,fi)]; if(s.px>1){ if(face<0) X.drawImage(f.m,x-(s.w-s.ax),y-s.ay,s.w,s.h); else X.drawImage(f.n,x-s.ax,y-s.ay,s.w,s.h); } else if(face<0) X.drawImage(f.m,x-(s.w-s.ax),y-s.ay); else X.drawImage(f.n,x-s.ax,y-s.ay); }
    else { const p=phOf(n); X.fillStyle=p[2]; X.fillRect(x-(p[0]>>1),y-p[1],p[0],p[1]); X.fillStyle='rgba(0,0,0,.35)'; X.fillRect(x-(p[0]>>1),y-p[1],p[0],Math.min(2,p[1])); }
    if(al!=null) X.globalAlpha=1; return s; };
  /* 단절은 상처를 남기지 않는다: 귀는 듣지 않고 · 왼팔은 피 없이 늘어지고 · 오른 다리는 대답하지 않을 뿐이다.
     그래서 덧그림(ov_ear · ov_leg)은 그리지 않는다. 통째 그림 <그림>_ne · _nl · _nel은 ART가 자세만 바꾼 판(표에 pose:1)일 때만 쓴다 */
  const lostOf=p=>(mode==='fight'||mode==='cho'||mode==='down')&&G&&G.u&&G.u[p]===0||!!(S&&Array.isArray(S.body)&&S.body.includes(p));
  const lostVar=n=>{ if(typeof n!=='string'||!n.startsWith('ulan_')) return null; const e=lostOf('ear'),l=lostOf('leg'); if(!e&&!l) return null; const S=UI.jySpr&&UI.jySpr.S, has=k=>!!S&&(k in S)&&!!spr(k)&&!!spr(k).S&&!!spr(k).S.pose; const v=n+(e&&l?'_nel':e?'_ne':'_nl'); return has(v)?v:e&&l&&has(n+'_ne')?n+'_ne':null; };
  /* 다리를 잃은 뒤의 걸음: 셈의 속도는 그대로(싸움은 N.leg.spd가 이미 늦춘다) · 그림만 저는 박자로. 성한 다리 칸은 짧게, 끊긴 다리에 실리는 칸은 길게 · 한 칸 내려앉고 · 끌리는 발끝에 먼지 한 점 */
  const WALKN=/^ulan_(?:[a-z]+_)?walk1?(?:_n[el]+)?$/;
  const limp=(n,fi)=>{ if(fi!=null||!WALKN.test(n)||!lostOf('leg')) return null; const s=spr(n); if(!s||s.fr.length<2) return null; const k=s.fr.length, W=[];
    for(let i=0;i<k;i++) W.push(i%2?1.5:.6); const tot=W.reduce((a,b)=>a+b,0), T=k/(s.fps||8)*1.55; let p=(now%T)/T*tot, i=0; while(i<k-1&&p>=W[i]){ p-=W[i]; i++; }
    return {fi:i,dip:i%2?1:0,drag:i%2?p/W[i]:-1}; };
  const put=(n,x,y,face,fi,al)=>{ const L=limp(n,fi); if(L){ fi=L.fi; y+=L.dip; } const lv=lostVar(n); const r=put0(lv||n,x,y,face,fi,al);
    if(L&&L.drag>=0&&(al==null||al>0)&&!(cut.close&&mode==='cut')){ const a=(1-L.drag)*.55*(al==null?1:al); X.fillStyle='rgba(150,140,130,'+a.toFixed(2)+')'; X.fillRect(Math.round(x-face*(5+3*L.drag)),Math.round(y-L.dip)-1,2,1); }
    return r; };
  const nfr=n=>{ const s=spr(n); return s?s.fr.length:1; };
  /* 그림에 적힌 자리(tip 검 끝 · wrist 손목 · flame 불 · heart 가슴)를 화면 자리로. 없으면 null */
  const pt=(n,key,fi,x,y,face)=>{ const s=spr(n),A=s&&s.S[key]; if(!Array.isArray(A)||!A.length) return null; const q=Array.isArray(A[0])?A[Math.min(A.length-1,fiOf(s,fi))]:A; return [x+(q[0]/s.px-s.ax)*(face<0?-1:1),y+(q[1]/s.px-s.ay)]; };
  const has=n=>!!spr(n);

  /* ── 창 ── */
  { const d=document.createElement('div'); d.className='overlay jy'; d.id='jyv'; d.hidden=true; d.setAttribute('role','dialog'); d.setAttribute('aria-label','잔열');
    d.innerHTML=UI.h`<div class="jy-stage" id="jy-stage"><canvas id="jy-cv" aria-hidden="true"></canvas><canvas id="jy-hi" aria-hidden="true"></canvas>
      <div class="jy-view" id="jy-view"><i class="jy-lb t"></i><i class="jy-lb b"></i>
        <div class="jy-hud" id="jy-hud" hidden>
          <div class="jy-heat" id="jy-heat" data-s="0"><span class="jy-hl">잔열</span><i class="jy-hb"><u id="jy-hf"></u><i class="jy-lose" id="jy-lose"></i><i class="jy-hp" id="jy-hp"></i><s style="left:${N.heat.st[1]+'%'}"></s><s style="left:${N.heat.st[2]+'%'}"></s><em style="left:${N.heat.cap+'%'}"></em></i><b id="jy-hn"></b></div>
          <div class="jy-burn" id="jy-burn" hidden><span>매듭</span><i><u id="jy-bf"></u></i><b id="jy-bn">0%</b></div>
          <div class="jy-body" id="jy-bodyst"><em class="jy-bl">몸</em><span data-p="arm">왼팔</span><span data-p="breath" hidden>숨</span><span data-p="ear">왼쪽 귀</span><span data-p="leg" hidden>다리</span></div>
          <small class="jy-time" id="jy-time"></small>
          <button type="button" class="jy-pzb" data-jy="pause" aria-label="일시정지">${ic('pause')}</button></div>
        <div class="jy-shud" id="jy-shud" hidden></div>
        <button type="button" class="jy-pzb jy-pz" id="jy-pz" data-jy="pause" aria-label="일시정지" hidden>${ic('pause')}</button>
        <p class="jy-hint" id="jy-hint" hidden></p>
        <div class="jy-chips" id="jy-chips" hidden aria-label="조작"></div>
        <div class="jy-bub" id="jy-bub" hidden><b></b><span></span></div>
        <i class="jy-iedge" id="jy-iedge" hidden></i>
        <p class="jy-think" id="jy-think" hidden></p>
        <p class="jy-thk" id="jy-thk" hidden></p>
        <p class="jy-line" id="jy-line" hidden><b></b><span></span></p>
        <button type="button" class="jy-tp" id="jy-tp" data-jy="talk" hidden><b>부르기</b><kbd class="jy-g" id="jy-tpk">E</kbd></button>
        <div class="jy-chap" id="jy-chap" hidden><small>4장</small><i></i><b>굴</b></div>
        <div class="jy-bt" id="jy-bt" hidden><b>요르</b></div>
        <div class="jy-sub" id="jy-sub" hidden><canvas class="jy-bust" id="jy-bust" width="80" height="80" aria-hidden="true"></canvas><div class="jy-st"><b></b><p></p></div><small id="jy-subk"></small></div>
        <p class="jy-sh" id="jy-sh" hidden></p>
        <div class="jy-cho" id="jy-cho" hidden></div>
        <div class="jy-log" id="jy-log" hidden></div>
        <div class="jy-memc" id="jy-memc" hidden></div>
        <div class="jy-pip" id="jy-pip" hidden aria-label="남은 칸"></div>
        <div class="jy-dots" id="jy-dots" hidden></div>
        <div class="jy-ccard" id="jy-ccard" hidden><small></small><b></b><span></span><ul class="jy-cnote"></ul></div>
        <p class="jy-tip" id="jy-tip" hidden></p>
        <div class="jy-card" id="jy-card" hidden></div></div></div>
      <div class="jy-cbar" id="jy-cbar" hidden><button type="button" class="ghost" data-jy="log">로그</button><button type="button" class="ghost" data-jy="auto" id="jy-auto" aria-pressed="false">자동</button><button type="button" class="ghost jy-skip" data-jy="skip" id="jy-skip">건너뛰기</button><button type="button" class="ghost" data-jy="menu" aria-label="메뉴">≡</button><button type="button" class="jy-nx" data-jy="adv">다음 ▶</button></div>
      <div class="jy-pad" id="jy-pad"><div class="jy-pl"></div><div class="jy-pr"></div></div>`;
    document.body.appendChild(d); }
  const V=()=>$('jyv');

  /* ── 상태 ── */
  let VW=320, VH=180, mode='title', paused=false, G=null, lastG=null, raf=0, last=0, acc=0, ft=0, cv=null, bx=null, lit=null, lx=null, sc=1;
  let camX=40, camT=40, camY=0, camYT=0, FX=[], stars=[], winT=0, downT=0, prev=null, ibX=30, kpos=null, vt={z:1,tx:0,ty:0};
  const cut={};
  const inp={l:0,r:0,atk:0,roll:0,talk:0,grd:0}, keys={}, pad={b:[],ax:0,ay:0};
  /* 터치 누름 걸쇠: 한 걸음(1/60초)보다 짧게 톡 친 방향 · 누르고 있기도 다음 걸음이 한 번은 읽는다(읽으면 비운다) */
  const tl={};
  /* 개발 자동(UI.jy.dev.auto(1))의 보스 전투 봇: 요르는 빈틈없는 봇(tools/janyeol_replay.js의 best와 같은 생각) · 4장의 셋은 JY.B4.bot(빈틈없이). 점검 도구가 끝까지 가 보는 데만 쓴다 */
  let fbot=null;
  const autoFI=G=>{ if(!fbot||fbot.G!==G){ const B=JY.B4&&typeof JY.B4.bot==='function'&&G.boss!=='yor'&&JY.BOSS[G.boss]&&JY.BOSS[G.boss].step?JY.B4.bot(G.boss,7,{perfect:1}):null; fbot={G,b:B}; }
    if(fbot.b) return fbot.b.inp(G)||{};
    const u=G.u,y=G.y,d=y.x>=u.x?1:-1,ad=Math.abs(y.x-u.x),R=JY.N.u.atk.reach,I={mx:0};
    for(const a of G.arrows||[]){ if(a.passed) continue; const ds=(u.x-a.x)*a.d; if(ds>14&&ds<30){ I.roll=1; I.mx=d; return I; } }
    if(G.talkOk&&(u.st==='idle'||u.st==='walk')){ I.talk=1; return I; }
    if((y.st==='draw'&&ad<R+30)||G.talkOk) return I; if(ad>R-10) I.mx=d; else I.atk=1; return I; };
  let CS=null, LOG=[], logOpen=false, cardK='', cardStack=[], chosen=[], cf=0;
  let ccT=0, memT=0, dotsT=0, fromNext='';
  let hintAt=0, lineQ=[], lineT=0, bubQ=[], bubT=0, thinkT=0, thkT=0, hintK='', chapT=0, btT=0, shT=0, cueT=0;
  let hs=0, slowT=0, slowK=1, shk={a:0,t:1,T:1,dx:1,dy:0}, holdT=0, escHeld=0, btnHeld=0, padHeld=0;
  let downs=0, lastBurn=0, lastHeat=0, said={}, droopV=0, rp=null;
  /* 이야기: S 지금 판의 상태 · SC 지금 장면 {c,s,ch,sc} · SCN 장면 화면 {k,def} · tries 장면마다 다시 한 횟수 · bgId 배경 열쇠 · camW 월드 폭 */
  let S=null, SC=null, SCN=null, tries={}, bgId='cave', camW=N.W, autoOn=false, choCb=null, choMode='fight', curMusic='';
  const SCENES={}, BOSSD={}, BG={}, BEATX={}, ATX={};
  /* 도트 표의 배경 그림(UI.jySpr.bg: 대장간 · 설원 · 폐광 입구 · 갱도 …)을 처음부터 단다. 장면 파일이 kit.bg로 덮을 수 있다 */
  if(UI.jySpr&&UI.jySpr.bg) for(const k in UI.jySpr.bg) BG[k]=UI.jySpr.bg[k];
  let vig=null;
  const perf={fps:0,drawMs:0,stepMs:0,steps:0,fr:0,t0:0};
  const putTxt=(el,s,t)=>{ if(!el) return; const b=el.querySelector('b'),p=el.querySelector('span,p'); if(b) b.textContent=s; if(p) p.textContent=t; };
  const who=s=>s==='울란*'?'':s;
  const tier=l=>l.voice==='desp'?'desp':l.st==='narr'?'nar':l.st==='inner'?'in':l.st==='say'?'say':!l.s?'nar':l.s==='울란*'?'in':'say';
  const R=UI.rand?()=>UI.rand():(()=>{ let z=7; return ()=>(z=(z*1103515245+12345)>>>0)/4294967296; })();

  /* ── 크기 ── 그림은 월드 칸(가로 240~360 · 세로 168~192)으로 셈하고, 캔버스 버퍼는 그 PXK(2)배 칸(약 640×360)에 그린다.
     버퍼를 화면에 2배 이상 정수 배로 넣을 수 있으면 정수 배(PC 1280×720 = 2배), 아니면(가로 휴대폰) 화면에 꼭 맞게 소수 배(가장 가까운 칸 · 번짐 없음).
     월드 셈(자리 · 카메라 · 판정)은 그대로이고, 그리기 판의 setTransform이 PXK를 곱한다(wrapK) */
  const PXK=2;
  const wrapK=g=>{ if(!g||g.__k) return g; const P=CanvasRenderingContext2D.prototype; g.__k=PXK;
    g.setTransform=function(a,b,c,d,e,f){ if(a&&typeof a==='object') return P.setTransform.call(this,a.a*PXK,a.b*PXK,a.c*PXK,a.d*PXK,a.e*PXK,a.f*PXK); return P.setTransform.call(this,a*PXK,b*PXK,c*PXK,d*PXK,e*PXK,f*PXK); };
    g.resetTransform=function(){ return P.setTransform.call(this,PXK,0,0,PXK,0,0); };
    g.getTransform=function(){ const m=P.getTransform.call(this); return new DOMMatrix([m.a/PXK,m.b/PXK,m.c/PXK,m.d/PXK,m.e/PXK,m.f/PXK]); }; return g; };
  const size=()=>{ const v=V(),st=$('jy-stage'); if(!cv||!st||!v||v.hidden) return; rotChk(); const dpr=Math.min(3,window.devicePixelRatio||1),port=v.clientHeight>v.clientWidth*1.05;
    v.classList.toggle('port',port); if(!port) st.style.height='';
    const W=Math.max(2,Math.round(st.clientWidth*dpr)); let Hd,s,vw,vh,f;
    if(port){ Hd=Math.floor(v.clientHeight*.5*dpr); s=Math.floor(W/(192*PXK)); if(s>=2){ while(s>2&&168*PXK*s>Hd) s--; vw=clamp(Math.floor(W/(s*PXK)),192,320); vh=clamp(Math.floor(Hd/(s*PXK)),168,216); f=s; }
      else { vw=clamp(Math.round(W/PXK/Math.max(.6,W/(PXK*240))),192,320); vh=168; f=W/(vw*PXK); } }
    else { Hd=Math.max(2,Math.round(st.clientHeight*dpr)); s=Math.floor(Math.min(W/(320*PXK),Hd/(168*PXK)));
      if(s>=2){ vw=clamp(Math.floor(W/(s*PXK)),240,N.W); vh=clamp(Math.floor(Hd/(s*PXK)),168,192); f=s; }
      else { /* 가로 휴대폰: 화면 비율에 맞는 월드 폭(전투 마당 폭 N.W까지) · 높이를 고르고 꼭 맞게 늘린다 · 옆 검은 띠를 남기지 않는다 */ vh=clamp(Math.round(Math.min(192,Math.max(168,180*(W/Hd)/(16/9)))),168,192); vw=clamp(Math.round(vh*W/Hd),240,N.W); vh=clamp(Math.round(vw*Hd/W),168,192); f=Math.min(W/(vw*PXK),Hd/(vh*PXK)); } }
    if(vw*PXK*f>W+.5||vh*PXK*f>Hd+.5) f=Math.min(W/(vw*PXK),Hd/(vh*PXK));
    if(port){ st.style.height=Math.ceil(vh*PXK*f)/dpr+'px'; Hd=Math.round(st.clientHeight*dpr); }
    if(vw!==VW||vh!==VH||cv.width!==vw*PXK||cv.height!==vh*PXK){ VW=vw; VH=vh; cv.width=VW*PXK; cv.height=VH*PXK; bx=wrapK(cv.getContext('2d')); bx.imageSmoothingEnabled=false; bx.resetTransform(); lit=null; vig=null; }
    sc=f*PXK; const gw=VW*PXK*f,gh=VH*PXK*f,x=Math.round((W-gw)/2)/dpr,y=Math.round((Hd-gh)/2)/dpr;
    { const hc=$('jy-hi'); if(hc){ const hw=Math.max(1,Math.round(gw)),hh2=Math.max(1,Math.round(gh)); if(hc.width!==hw||hc.height!==hh2){ hc.width=hw; hc.height=hh2; } hiShown=true; } }
    for(const el of [cv,$('jy-view'),$('jy-hi')]){ if(!el) continue; el.style.left=x+'px'; el.style.top=y+'px'; el.style.width=gw/dpr+'px'; el.style.height=gh/dpr+'px'; }
    $('jy-view').style.setProperty('--u',(sc/dpr).toFixed(3));
    const r=st.getBoundingClientRect(),vr=v.getBoundingClientRect(); v.style.setProperty('--sb',Math.round(r.top-vr.top+y+gh/dpr)+'px');
    /* 가로 화면의 터치 버튼이 그림 밖으로 걸치지 않게: 그림의 왼쪽 · 오른쪽 빈자리 */ v.style.setProperty('--cvl',Math.max(0,Math.round(r.left-vr.left+x))+'px'); v.style.setProperty('--cvr',Math.max(0,Math.round(vr.right-(r.left+x+gw/dpr)))+'px'); };

  /* ── 빛 · 입자 ── 빛 무늬(둥근 번짐)는 한 번만 만들어 두고 늘려 찍는다(장마다 그러데이션을 새로 만들지 않는다) */
  const hsh=(a,b)=>{ let x=Math.imul(a|0,374761393)+Math.imul(b|0,668265263); x=Math.imul(x^x>>>13,1274126177); return ((x^x>>>16)>>>0)/4294967296; };
  const flick=i=>.82+.1*Math.sin(now*11+i*2.3)+.08*Math.sin(now*23.7+i*5.1);
  const part=(x,y,vx,vy,T2,c,k)=>{ if(FX.length>(rm()?60:260)) return; FX.push({x,y,vx,vy,t:0,T:T2,c,k:k||0}); };
  const GLW={};
  const glow=col=>{ if(GLW[col]) return GLW[col]; const c=document.createElement('canvas'); c.width=c.height=64; const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32); r.addColorStop(0,'rgba('+col+',1)'); r.addColorStop(1,'rgba('+col+',0)'); g.fillStyle=r; g.fillRect(0,0,64,64); return GLW[col]=c; };
  const blot=(ctx,col,x,y,r,a)=>{ if(a<=0||r<=0) return; ctx.globalAlpha=Math.min(1,a); ctx.drawImage(glow(col),Math.round(x-r),Math.round(y-r),Math.round(r*2),Math.round(r*2)); ctx.globalAlpha=1; };
  const vigOf=()=>{ if(vig) return vig; vig={}; for(const [k,col] of [['v','50,12,90'],['m','30,18,8']]){ const c=document.createElement('canvas'); c.width=VW; c.height=VH; const g=c.getContext('2d'),r=g.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*.3,VW/2,VH/2,Math.max(VW,VH)*.65); r.addColorStop(0,'rgba('+col+',0)'); r.addColorStop(1,'rgba('+col+',1)'); g.fillStyle=r; g.fillRect(0,0,VW,VH); vig[k]=c; } return vig; };

  /* ── 장면 자리(월드 x) ── */
  const P={ibel:30,mira:150,boss:206,dorn:266,fei:334,rift:[206,58],torch:[22,118,232,322,390],cart:52};
  const BP=.86;   /* 뒤 줄(멈춘 단원 · 균열)의 시차 */
  const sx=(x,p)=>x-camX*(p==null?1:p);
  const KNOT={mira:[6,-14],dorn:[2,-30],fei:[0,-20],boss:[0,-26]};
  const ulX=()=>G?G.u.x:(cut.ux||96), yoX=()=>G?G.y.x:N.yor.x0;
  /* 카메라가 볼 자리: [화면 x(카메라 기준), 월드 y] */
  const focus=at=>{ if(ATX[at]){ try{ const q=ATX[at](); if(q) return [sx(q[0],q[2]),q[1]]; }catch(e){ later(e); } } switch(at){ case 'fight': return [sx(fightCx),FL-16]; case 'ulan': return [sx(ulX()),FL-28]; case 'ibel': return [sx(ibX),FL-20]; case 'yor': return [sx(yoX()),FL-30]; case 'boss': return [sx(P.boss,BP),FL-28];
      case 'rift': return [sx(P.rift[0],BP),P.rift[1]]; case 'priest': return [sx(P.boss+30,BP),cut.prayer&&cut.pf!=null?FL-12:FL-22]; case 'company': return [sx((P.mira+P.fei)/2,BP),FL-26];
      case 'ceiling': return [VW/2,30]; case 'knot': return kpos?[kpos[0],kpos[1]]:[sx(yoX()),FL-21]; case 'pair': return [sx((ulX()+yoX())/2),FL-24]; default: return [VW/2,FL-30]; } };
  const worldOf=at=>{ if(ATX[at]){ try{ const q=ATX[at](); if(q) return [q[0],q[2]==null?1:q[2]]; }catch(e){} } return ({ulan:[ulX(),1],ibel:[ibX,1],yor:[yoX(),1],boss:[P.boss,BP],rift:[P.rift[0],BP],priest:[P.boss+30,BP],company:[(P.mira+P.fei)/2,BP],pair:[(ulX()+yoX())/2,1]})[at]; };
  const camTo=at=>{ const w=worldOf(at); if(!w) return; camT=clamp((w[0]-VW/2)/w[1],0,Math.max(0,camW-VW)); };

  /* 실: 균열에서 x2,y2까지 늘어진 검은 실(점으로 찍는다) */
  const thread=(x1,y1,x2,y2,amt,seed,col)=>{ const L=Math.hypot(x2-x1,y2-y1),n=Math.max(4,Math.floor(L*amt)),sag=Math.min(18,L*.12),sw=Math.sin(now*1.3+seed)*2;
    for(let i=0;i<=n;i++){ const t=i/Math.max(1,Math.floor(L)),q=t*(1-t)*4; if(t>amt) break; const x=x1+(x2-x1)*t+sw*q,y=y1+(y2-y1)*t+sag*q; X.fillStyle=col||((i+seed*3)%7===0?'#6b3aa0':'#07040b'); X.fillRect(Math.round(x),Math.round(y),1,1); } };

  /* ── 그리기 ── 월드 y는 0~180 기준. 버퍼가 더 높으면 위아래로 굴을 더 그린다 */
  let ceilG=null;
  let caveC=null;
  const drawBack=()=>{ X.fillStyle='#0d0a12'; X.fillRect(-4,-140,VW+8,VH+300);
    { const AB=/^b4_/.test(bgId)?BG[bgId]:null; if(AB&&typeof AB.draw==='function'){ try{ AB.draw(X,dctx(0,1)); return; }catch(e){ later(e); } } }   /* PLAY: 4장 무대 그림(WORLD)이 있으면 굴 벽 대신 */
    const bw=spr('cave_back'),p=.5,ox=-Math.round(camX*p)%32;
    let cw=0; { const CWL=BG.cave_wall; if(CWL&&typeof CWL.draw==='function'){ try{ CWL.draw(X,dctx(0,1)); cw=1; }catch(e){ later(e); } } }   /* WORLD 굴 벽 그림(바닥 없음) · 없거나 깨지면 옛 타일 */
    /* 굴 벽(정적): 한 장으로 구워 두고 한 번에 그린다(D5 · 108번 그리던 것을 1번) */
    if(cw){} else if(bw){ const w=VW+64,h=FL+128; if(!caveC||caveC.width!==w||caveC.height!==h||caveC._s!==bw){ caveC=caveC||document.createElement('canvas'); caveC.width=w; caveC.height=h; caveC._s=bw; const q=caveC.getContext('2d'); q.clearRect(0,0,w,h); for(let y=0;y<h;y+=32) for(let x=0;x<w;x+=32) q.drawImage(bw.fr[0].n,x,y); }
      X.drawImage(caveC,ox-32,-128); }
    else { for(let y=-128;y<FL;y+=8) for(let x=ox-32;x<VW+32;x+=8){ const v=hsh(Math.floor((x-ox)/8)+Math.floor(camX*p/8),y/8); X.fillStyle=v<.33?'#15101c':v<.66?'#120e18':'#191320'; X.fillRect(x,y,8,8); } }
    if(!ceilG){ ceilG=X.createLinearGradient(0,-140,0,70); ceilG.addColorStop(0,'rgba(5,3,9,1)'); ceilG.addColorStop(.6,'rgba(5,3,9,.85)'); ceilG.addColorStop(1,'rgba(5,3,9,0)'); }
    X.fillStyle=ceilG; X.fillRect(-4,-140,VW+8,210);
    P.torch.forEach(t=>{ const x=sx(t,.7); if(x<-10||x>VW+10) return; put('torch_wall',x,86,1); });
    put('mine_cart',sx(P.cart,BP),FL-6,-1,0,.8);
    const rx=sx(P.rift[0],BP),ry=P.rift[1];
    { const px=sx(P.boss+30,BP),pf=has('priest_fall');
      if(!cut.prayer) put(pf?'priest_fall':'priest_down',px,FL-6,-1,0,.9); else
      if(pf&&cut.pf==null) put('priest_fall',px,FL-6,-1,0,.9); else if(pf&&now-cut.pf<.14*nfr('priest_fall')) put('priest_fall',px,FL-6,-1,Math.floor((now-cut.pf)/.14),.9); else put('priest_down',px,FL-6,-1,0,.9); }
    const fig=[['mira_still',P.mira,1],['boss_still',P.boss,1],['dorn_still',P.dorn,-1],['fei_still',P.fei,-1]];
    for(const [n,x,f] of fig){ const who=n.split('_')[0]; if((G&&G.boss===who)||(S&&S.f&&S.f['won_'+who])) continue; put(n,sx(x,BP),FL-6,f,0,.92); }
    const ra=.5+.5*Math.sin(now*3); X.fillStyle='rgba(120,40,200,'+(.08+.06*ra).toFixed(3)+')'; X.fillRect(rx-14,ry-14,28,28);
    put('rift',rx,ry,1);
    if(cut.thr>0){ const k={mira:P.mira,boss:P.boss,dorn:P.dorn,fei:P.fei}; let i=0; for(const m in k){ const o=KNOT[m],hp=m==='boss'?pt('boss_still','heart',0,sx(k[m],BP),FL-6,1):null; thread(rx,ry,hp?hp[0]:sx(k[m],BP)+o[0],hp?hp[1]:FL-6+o[1],cut.thr,i++); } }
    /* 뒤 줄을 안개로 한 겹 누른다(앞의 둘과 떨어져 보이게) */
    { const bk=cut.z>1&&/^(priest|boss|company|rift)$/.test(cut.at)&&mode!=='fight'; X.fillStyle=bk?'rgba(13,10,18,.12)':'rgba(13,10,18,.4)'; } X.fillRect(-4,-140,VW+8,FL+140);
    const fl=spr('cave_floor'); if(fl){ const o=-Math.round(camX)%32; for(let y=FL;y<FL+112;y+=fl.h) for(let x=o-32;x<VW+32;x+=32) X.drawImage(fl.fr[0].n,x,y); X.fillStyle='rgba(5,3,9,.45)'; X.fillRect(-4,FL+fl.h,VW+8,112); }
    else { X.fillStyle='#1c1622'; X.fillRect(-4,FL,VW+8,112); X.fillStyle='#2a2230'; X.fillRect(-4,FL,VW+8,1); for(let x=-Math.round(camX)%12;x<VW;x+=12){ X.fillStyle='#16111b'; X.fillRect(x,FL+4+(hsh(x+Math.round(camX),3)*8|0),5,1); } } };
  const cracks=()=>{ if(!G) return; for(const c of G.cracks){ const x=Math.round(sx(c.x)),age=G.t-c.t,a=age<.15?1:.75; X.fillStyle='rgba(4,2,8,'+a+')'; X.fillRect(x-18,FL+3,36,1); X.fillStyle='rgba(214,220,255,'+(a*.8).toFixed(2)+')'; X.fillRect(x-17,FL+2,34,1); if(age<.25&&!rm()){ X.fillStyle='rgba(255,255,255,.8)'; X.fillRect(x-20,FL+1,40,1); } } };
  /* 말하기 거리: 요르가 화살을 챙기는 동안 바닥에 희미한 불씨 점선 */
  const talkMark=()=>{ if(!G||G.done||mode!=='fight'||G.y.st!=='reload'||G.y.said) return; const R2=Nn().talk.range,x0=Math.round(sx(G.y.x-R2)),x1=Math.round(sx(G.y.x+R2)),on=G.talkOk,a=on?.85:.35+(rm()?0:.15*Math.sin(now*6));
    X.fillStyle='rgba(255,'+(on?170:120)+',60,'+a.toFixed(2)+')'; for(let x=x0;x<=x1;x+=4) X.fillRect(x,FL+1,2,1); X.fillRect(x0,FL-1,1,3); X.fillRect(x1,FL-1,1,3); };
  const ulanPose=()=>{ const u=G?G.u:{st:'idle',arm:1},a=u.arm?'':'1',U=Nn().u;
    if(mode==='cho'||(CS&&CS.talk)) return ['ulan_talk',0];
    { const bo=G&&G.boss!=='yor'?BOSSD[G.boss]:null; if(bo&&typeof bo.pose==='function'){ let r=null; try{ r=bo.pose(G,{has,nfr,mode,now}); }catch(e){ later(e); } if(r) return r; } }
    if(G&&G.win) return [has('ulan_idle'+a)?'ulan_idle'+a:'ulan_idle',null]; if(u.st==='down') return ['ulan_down',0]; if(u.st==='hit') return ['ulan_hit',0];
    if(u.st==='roll') return ['ulan_roll',Math.floor(clamp(1-u.sT/U.roll.t,0,.999)*nfr('ulan_roll'))];
    if(u.st==='atk'){ const A=u.arm?U.atk:U.atk1,n='ulan_atk'+(u.arm?'':'1'); return [n,Math.floor(clamp(1-u.sT/A.t,0,.999)*nfr(n))]; }
    if(u.gv){ const n=u.gv==='perf'&&has('ulan_parry')?'ulan_parry':u.gv==='perf'&&has('ulan_c_parry')?'ulan_c_parry':has('ulan_brace')?'ulan_brace':'ulan_block'; if(has(n)) return [n,u.gv==='perf'?0:null]; }   /* 받아내기 · 버티기 */
    if(u.st==='walk') return [has('ulan_walk'+a)?'ulan_walk'+a:'ulan_walk',null];
    return [has('ulan_idle'+a)?'ulan_idle'+a:'ulan_idle',null]; };
  /* 잔열 = 칼빛: 검 끝에서 손잡이 쪽으로 빛이 붙는다(30 「검 끝 한 뼘」 · 62 「날 절반」 · 90 「손잡이까지」). 막대 대신 검 자체가 잔열을 보여 준다 */
  const bladeHeat=(un,uf,x,face,heat,st)=>{ const tp=tipOf(un,uf,x,face), w=pt(un,'wrist',uf,x,FL,face)||[x+face*6,FL-18], dx=w[0]-tp[0], dy=w[1]-tp[1], L=Math.hypot(dx,dy)||1;
    const f=clamp(heat<=30?.06+heat/30*.22:heat<=62?.28+(heat-30)/32*.27:.55+(heat-62)/28*.45,0,1), n=Math.max(1,Math.round(L*f*2)), hot=st>=3;
    X.globalCompositeOperation='lighter';
    for(let i=0;i<=n;i++){ const k=i/(2*L), px=tp[0]+dx*k, py=tp[1]+dy*k, a=(1-i/(n+1))*.85+.15, fl=rm()?1:.75+.25*Math.sin(now*14+i*.7);
      X.fillStyle=hot?'rgba(255,244,214,'+(a*fl).toFixed(2)+')':'rgba(255,'+(110+Math.round(80*a))+',40,'+(a*fl).toFixed(2)+')'; X.fillRect(px-.5,py-.5,1,1); }
    blot(X,hot?'255,236,200':'255,120,40',tp[0],tp[1],6+st*4+(rm()?0:Math.sin(now*9)),.18+st*.08);
    X.globalCompositeOperation='source-over'; };
  const tipOf=(n,fi,x,face)=>{ const p=pt(n,'tip',fi,x,FL,face); let tx,ty; if(p){ tx=p[0]; ty=p[1]; } else { const s=spr(n),k=/atk/.test(n)?(fi|0)/Math.max(1,(s?s.fr.length:3)-1):-1; tx=x+(k<0?16:6+16*k)*face; ty=FL+(k<0?-8:-34+30*k); }
    if(((G&&G.u.droop>0)||droopV>0)&&!/atk/.test(n)) ty+=4; return [tx,ty]; };
  const yorPose=()=>{ const y=G?G.y:{st:'idle'}; if(cut.smile) return ['yor_smile',0];
    if(y.st==='draw') return ['yor_draw',Math.floor(clamp(1-y.sT/(y.T||Nn().yor.draw),0,.999)*nfr('yor_draw'))]; if(y.st==='shoot') return ['yor_shoot',null]; return ['yor_idle',null]; };
  const lerp=(a,b,t)=>a==null?b:a+(b-a)*t;

  const drawFore=al=>{ const u=G?G.u:null,y=G?G.y:null,ux=G?lerp(prev&&prev.ux,u.x,al):cut.ux||96,yx=G?lerp(prev&&prev.yx,y.x,al):N.yor.x0;
    if(!cut.big){ const ib=sx(ibX),sh=bubQ.length||bubT>0; if(ib>-12&&ib<VW+12) put(sh&&has('ibel_point')&&mode==='cut'?'ibel_point':sh?'ibel_shout':'ibel_idle',ib,FL,ib<sx(ux)?1:-1); }
    const bh=G&&G.boss!=='yor'?BOSSD[G.boss]:null, bk=G&&JY.BOSS[G.boss]&&JY.BOSS[G.boss].knot||{dx:7,dy:-21};
    if(!cut.gone&&(cut.yor!==0||bh)){ const [yn,yf]=yorPose(),yy=FL-(y?y.hop|0:0),face=y?y.face:-1,fx=sx(yx)+(y&&y.fl>0?face*-1:0)-(cut.push|0)*face;
      const fade=cut.fadeY!=null?cut.fadeY:1; let hk=null;
      if(bh){ try{ if(fade<1) X.globalAlpha=Math.max(0,fade); hk=bh.draw(X,G,{x:fx,y:yy,face,al,now,put,pt,part,FL,sx,fade})||null; }catch(e){ later(e); } X.globalAlpha=1; }
      else if(G&&G.boss!=='yor'){ const nm=G.boss+'_still'; put(has(nm)?nm:'boss_still',fx,yy,face,0,fade); }
      else if(cut.smile&&cut.age>0&&has('yor_smile_old')){ put(yn,fx,yy,face,yf,fade*(1-cut.age)); put('yor_smile_old',fx,yy,face,0,fade*cut.age); }
      else put(yn,fx,yy,face,yf,fade);
      if(cueT>0&&y){ X.fillStyle='#fff6c8'; X.fillRect(Math.round(fx+face*8)-1,yy-30,3,12); }
      const wp=hk&&Array.isArray(hk.knot)?hk.knot:!bh&&(!G||G.boss==='yor')?pt(yn,'wrist',yf,fx,yy,face):null,kx=wp?wp[0]:fx+face*bk.dx,ky=wp?wp[1]:yy+bk.dy,rx=sx(P.rift[0],BP),ry=P.rift[1]; kpos=[kx,ky];
      if(cut.thr>0&&!cut.snap) thread(rx,ry,kx,ky,cut.thr,9);
      if(G&&G.knot&&!cut.snap){ const pul=.6+.4*Math.sin(now*8),bg=cut.kb>0?2:0; X.fillStyle='rgba(255,110,40,'+(.18*pul).toFixed(3)+')'; X.fillRect(kx-4-bg,ky-4-bg,9+bg*2,9+bg*2); put('knot',kx,ky,1,Math.min(2,Math.floor(G.burn/34)));
        /* 매듭이 탄 만큼 둘레에 불씨 고리(막대 대신 · 열두 칸) */ { const n=12,on=Math.round(n*G.burn/N.burn.max); X.globalCompositeOperation='lighter'; for(let i=0;i<n;i++){ const an=-Math.PI/2+i/n*Math.PI*2, rx2=kx+Math.cos(an)*8, ry2=ky+Math.sin(an)*8; X.fillStyle=i<on?'rgba(255,'+(150+((i*13)%60))+',70,.9)':'rgba(120,90,140,.35)'; X.fillRect(Math.round(rx2*2)/2-.5,Math.round(ry2*2)/2-.5,1,1); } X.globalCompositeOperation='source-over'; } } }
    if(cut.ulan!==0){ const [un,uf]=ulanPose(),face=u?u.face:1,x=sx(ux),blink=u&&u.inv>0&&u.st!=='hit'&&!rm()&&Math.floor(now*20)%2; put(un,x,FL,face,uf,blink?.45:1);
      const st=G?G.stage:cut.ember?1:0,[tx,ty]=tipOf(un,uf,x,face);
      if(cut.broken&&has('blade_broken')){ put('blade_broken',tx-face*8,ty+2,face,0); if(R()<.2) part(tx-face*2+camX,ty,(R()-.5)*10,-8-R()*8,.4,'#ffd27a',1); }
      if(cut.tipF!=null&&now-cut.tipF<1.1){ const k=now-cut.tipF; put('blade_tip',tx+face*(6+k*10),Math.min(FL-2,ty+k*k*120),face,Math.floor(k*10)%Math.max(1,nfr('blade_tip'))); }
      if(G&&mode!=='cut'&&!cut.broken) bladeHeat(un,uf,x,face,G.heat,st);
      if(st>0||cut.ember){ put('blade_glow',tx,ty,face,Math.min(2,st)); if(R()<(st>=2?.5:st>=1?.22:.05)*(rm()?.3:1)) part(tx+camX,ty,(R()-.5)*8,-10-R()*16,.8+R()*.8,R()<.5?'#ff9a4a':'#ffd27a'); } } };

  const drawArrows=al=>{ if(!G) return; const y=G.y,bx2=sx(lerp(prev&&prev.yx,y.x,al))+y.face*8,by=FL-N.arrow.h-(y.hop|0);
    for(const a of G.arrows){ const px=prev&&prev.ar?prev.ar.get(a):null,x=sx(lerp(px,a.x,al)),ah=a.h!=null?a.h:N.arrow.h; if(!a.passed){ for(let i=0,L=Math.abs(x-bx2);i<L;i+=2) if((i>>1)%5!==2){ X.fillStyle='#08040c'; X.fillRect(Math.round(Math.min(x,bx2)+i),by+((i>>3)%2),1,1); } }
      put('arrow',x,FL-ah,a.d,0); }
    /* 예고: 시위를 당기는 동안 조준선 · 화면 가장자리 표시(귀가 끊기면 왼쪽의 것이 사라진다 · 보조 모드에서는 남긴다) */
    if(y.st==='draw'){ const k=clamp(1-y.sT/(y.T||Nn().yor.draw),0,1),left=y.x<G.u.x,deaf=!G.u.ear&&left&&!(G.as&&G.as.earVis);
      if(!deaf){ const fl=!rm()&&k>.75&&Math.floor(now*16)%2,a=(.15+.6*k)*(fl?1.4:1),x0=bx2,x1=sx(G.u.x); X.fillStyle='rgba(190,120,255,'+Math.min(.9,a).toFixed(2)+')'; for(let x=Math.min(x0,x1);x<Math.max(x0,x1);x+=3) X.fillRect(Math.round(x),by,2,1);
        X.fillStyle='#ffdf6a'; const ex=Math.round(sx(y.x)),ey=FL-46-(y.hop|0); X.fillRect(ex,ey,1,4); X.fillRect(ex,ey+5,1,1);
        const edge=left?2:VW-4; X.fillStyle='rgba(255,220,110,'+(.4+.5*k).toFixed(2)+')'; for(let i=0;i<5;i++) X.fillRect(edge+(left?i>>1:-(i>>1)),FL-30+i*2-4,2,1); } } };

  const drawFx=dt=>{ for(const f of FX){ f.t+=dt; f.x+=f.vx*dt; f.y+=f.vy*dt; if(f.k===1) f.vy+=60*dt; if(f.k===2){ f.vy*=.985; f.vx+=Math.sin(now*2+f.T*9)*2*dt; }
      const a=Math.max(0,1-f.t/f.T),x=Math.round(f.x-camX),y=Math.round(f.y); X.globalAlpha=f.k===3?Math.min(1,a*1.5):a; X.fillStyle=f.c; X.fillRect(x,y,f.k===3?2:1,1); }
    X.globalAlpha=1; FX=FX.filter(f=>f.t<f.T&&f.y>-140); };

  /* 빛: 어둠 한 겹에 횃불 · 이벨의 횃불 · 검 끝 · 균열 자리를 뚫는다. 어둠 겹은 월드 높이 -120부터 덮는다 */
  const LY0=-120;
  const light=()=>{ const LH=VH+260; if(!lit||lit.width!==VW*PXK||lit.height!==LH*PXK){ lit=document.createElement('canvas'); lit.width=VW*PXK; lit.height=LH*PXK; lx=wrapK(lit.getContext('2d')); } lx.resetTransform();
    const d=(G&&G.u.droop>0?.08:0)+(cut.dark||0)*.5; lx.globalCompositeOperation='source-over'; lx.clearRect(0,0,VW,LH); lx.fillStyle='rgba(4,2,9,'+Math.min(.94,.5+d).toFixed(2)+')'; lx.fillRect(0,0,VW,LH);
    lx.globalCompositeOperation='destination-out'; const o=-LY0, hole=(x,y,r,a)=>blot(lx,'0,0,0',x,y+o,r,a);
    P.torch.forEach((t,i)=>hole(sx(t,.7),70,46*flick(i),.85)); { const f=pt('ibel_idle','flame',0,sx(ibX),FL,1); hole(f?f[0]:sx(ibX)+5,f?f[1]:FL-24,34*flick(7),.8); } hole(sx(P.rift[0],BP),P.rift[1],22,.5); { const d=SCN?SCN.def:cutD(); if(d&&typeof d.lights==='function') try{ d.lights((x,y,r,a2)=>hole(x,y,r,a2),dctx(0,0)); }catch(e){ later(e); } }
    if(G||cut.ember){ const st=G?G.stage:1,shrink=cut.alone?.6:1; hole(sx(ulX()),FL-20,(26+st*14)*shrink,.55+st*.15); const bl=G&&G.boss!=='yor'?BOSSD[G.boss]:null; if(!cut.gone&&!(bl&&bl.noYoLight)) hole(sx(yoX()),FL-20,22,.35); if(bl&&typeof bl.lights==='function') try{ bl.lights((x,y,r,a2)=>hole(x,y,r,a2),G); }catch(e){ later(e); } }
    else hole(sx(cut.ux||96),FL-20,24,.4);
    /* 컷신에서 가까이 잡은 사람은 희미하게 비춘다(어둠 속에서도 얼굴이 보이게) */
    if(cut.z>1&&cut.at&&cut.at!=='ceiling'&&mode!=='fight'){ const f=focus(cut.at); hole(f[0],f[1],cut.z>=3?30:38,.6); }
    X.drawImage(lit,0,LY0,VW,LH);
    X.globalCompositeOperation='lighter'; P.torch.forEach((t,i)=>blot(X,'255,140,50',sx(t,.7),70,30,.16*flick(i)));
    if(G&&G.stage>0) blot(X,'255,90,30',sx(G.u.x),FL-22,40,.1*G.stage);
    X.globalCompositeOperation='source-over'; };
  /* 천장의 불티 별: 어둠 위에 그려 빛나게 한다 */
  const drawStars=()=>{ if(!stars.length) return; X.globalCompositeOperation='lighter'; const big=has('stars_ceiling');
    stars.forEach((s,i)=>{ const a=rm()?.85:.55+.45*Math.sin(now*2+s.p),x=Math.round(sx(s.x,.5));
      if(big&&i%4===0){ put('stars_ceiling',x,s.y,1,Math.floor(now*2+s.p)%3,a); return; }
      X.fillStyle='rgba(255,'+(140+(s.p*40|0)%60)+',70,'+a.toFixed(2)+')'; X.fillRect(x,s.y,1,1); if(a>.8){ X.fillStyle='rgba(255,180,90,.4)'; X.fillRect(x-1,s.y,3,1); X.fillRect(x,s.y-1,1,3); } });
    X.globalCompositeOperation='source-over'; };

  /* 장면 · 배경이 받는 그리기 자리 */
  const dctx=(dt,al)=>({VW,VH,FL,camX,now,dt,al,z:vt.z,sx,S,sc:SC&&SC.sc,cut,put,pt,part,blot,hsh,rm:rm()});
  const ovDraw=()=>{ const o=cut.ov; if(!o) return; const e=now-o.t0; if(e>9){ cut.ov=null; return; } if(!has(o.id)) return;
    const a=e<1?e:e<7?1:1-(e-7)/2, st=rm()?a:Math.round(a*6)/6; if(st<=0) return; put(o.id,sx(o.x),FL-6,1,0,st*.85); X.globalAlpha=1; };
  /* 굴 컷신의 자리 꾸미기(UI.jy.cut(대본 열쇠, {draw, over?, lights?})): 그 열쇠의 컷 장면 동안 기본 앞 그림(울란 · 요르 · 이벨) 대신 그린다.
     장면 def와 같이 over(X, ctx)는 어둠 · 별 위에 그리고(또렷해야 하는 글 · 빛), lights(hole, ctx)는 어둠에 빛 구멍을 더 뚫는다(hole(화면 x, 월드 y, 반지름, 세기)) */
  const CUTD={};
  const cutD=()=>{ const k=SC&&SC.sc&&SC.sc.k==='cut'&&!SCN?SC.sc.key:''; return k&&CUTD[k]||null; };
  const overDraw=(dt,al,cd)=>{ const d=SCN?SCN.def:cd; if(!d||typeof d.over!=='function') return; try{ d.over(X,dctx(dt,al)); }catch(e){ later(e); } };
  const scnDraw=(dt,al)=>{ const d=SCN&&SCN.def; if(!d||typeof d.draw!=='function') return; try{ d.draw(X,dctx(dt,al)); }catch(e){ later(e); } };
  /* 배경이 아직 없을 때(장면의 배경 열쇠가 kit.bg에 없을 때): 어두운 바닥 하나 */
  const plainBg=()=>{ X.fillStyle='#0d0a12'; X.fillRect(-4,-140,VW+8,VH+300); X.fillStyle='#1c1622'; X.fillRect(-4,FL,VW+8,112); X.fillStyle='#2a2230'; X.fillRect(-4,FL,VW+8,1);
    for(let x=-Math.round(camX)%24;x<VW;x+=24){ X.fillStyle='#16111b'; X.fillRect(x,FL+6,9,1); } };

  /* 화면 틀: 확대 z · 옮김 tx, ty(정수). 세상 그림의 확대는 2배까지(얼굴 박자는 근접 그림이 맡는다 · 세상 그림을 3배로 키워 얼굴 대신 쓰지 않는다) */
  const ZMAX=2; let fightCx=200;   /* fightCx: 작은 화면 전투 확대의 가운데(세상 x) */
  const view=()=>{ const oy0=Math.round((VH-180)*.5),oy=oy0+Math.round(camY),z=cut.big?1:cut.zGo?clamp(cut.zc,1,ZMAX):Math.max(1,Math.min(ZMAX,+cut.z||1)); if(z<=1.001) return {z:1,tx:0,ty:oy};
    const f=focus(cut.at),fx=cut.fxp||.5; let tx=Math.round(VW*fx-f[0]*z),ty=Math.round(VH*.52-f[1]*z);
    tx=clamp(tx,VW-VW*z,0); ty=clamp(ty,VH-(VH-oy0)*z,(oy0+100)*z); return {z,tx,ty}; };
  /* 겹 캔버스에 고해상도 근접 그림: 화면 칸 수(기기 픽셀)로 정수 배 · 가장 가까운 칸(번짐 없음) · 움직이는 동안만 소수 배 · 화면보다 크게 줄여야 하면(작은 휴대폰) 부드럽게 줄인다 */
  /* 겹 캔버스(#jy-hi): 근접 패널은 모두 여기에 그린다. 겹(hiJob 배열)마다 넘김 방식: 디졸브(a) · 원(iris) · 불티가 갉아먹기(burn) */
  const BURNC=4;
  /* 불이 아래에서 위로 번진다: 굵은 덩어리 잡음(24칸) + 잔 잡음 · 테두리만 불티 빛 */
  const burnV=(x,y)=>{ const gx=x/24,gy=y/24,ix=Math.floor(gx),iy=Math.floor(gy),fx=gx-ix,fy=gy-iy,a=hsh(ix,iy+3),b=hsh(ix+1,iy+3),c2=hsh(ix,iy+4),d=hsh(ix+1,iy+4),n=(a+(b-a)*fx)*(1-fy)+(c2+(d-c2)*fx)*fy; return (1-y/VH)*.5+n*.4+hsh(x/BURNC,y/BURNC+7)*.1; };
  const hiMask=(c,j,kx,ky)=>{ if(j.tr==='iris'){ const r=Math.hypot(VW,VH)*.55*j.e*j.e*(3-2*j.e); c.beginPath(); c.arc(VW/2*kx,VH*.48*ky,Math.max(.5,r*kx),0,Math.PI*2); c.clip(); return; }
    if(j.tr==='burn'){ const th=j.e*1.3-.15; c.beginPath(); for(let y=0;y<VH;y+=BURNC) for(let x=0;x<VW;x+=BURNC){ const v=burnV(x,y); if(v<th) c.rect(Math.floor(x*kx),Math.floor(y*ky),Math.ceil(BURNC*kx)+1,Math.ceil(BURNC*ky)+1); } c.clip(); } };
  const hiEdge=(c,j,kx,ky)=>{ if(j.tr!=='burn'||j.e>=1) return; const th=j.e*1.3-.15; for(let y=0;y<VH;y+=BURNC) for(let x=0;x<VW;x+=BURNC){ const v=burnV(x,y); if(v<th&&v>th-.035){ c.fillStyle=v>th-.025?'#fff0c0':'#ff7a2a'; c.fillRect(Math.floor(x*kx),Math.floor(y*ky),Math.ceil(BURNC*kx),Math.ceil(BURNC*ky)); } } };
  const hiDraw=()=>{ const hc=$('jy-hi'); if(!hc) return; const c=hc.getContext('2d');
    if(!hiJob||!hiJob.length){ if(hiShown){ c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,hc.width,hc.height); hiShown=false; } return; }
    hiShown=true; const kx=hc.width/VW,ky=hc.height/VH; c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,hc.width,hc.height);
    for(const j of hiJob){ const n=j.n,rx=j.x*kx,ry=j.y*ky,rw=j.w*kx,rh=j.hh*ky; let d=rw/n.width; if(!j.move&&d>=1) d=Math.floor(d+1e-6); const dw=n.width*d,dh=n.height*d, dx=Math.round(rx+(rw-dw)/2), dy=Math.round(ry+(rh-dh)/2);
      c.save(); hiMask(c,j,kx,ky); c.globalAlpha=j.a==null?1:clamp(j.a,0,1); c.beginPath(); c.rect(Math.round(j.cx*kx),Math.round(ry),Math.round(j.cw*kx),Math.round(rh)); c.clip(); c.fillStyle='#000'; c.fillRect(Math.round(rx),Math.round(ry),Math.round(rw),Math.round(rh));
      c.imageSmoothingEnabled=d<1; if(d<1) c.imageSmoothingQuality='high';
      if(j.face<0){ c.translate(dx+dw,dy); c.scale(-1,1); c.drawImage(n,0,0,dw,dh); } else c.drawImage(n,dx,dy,dw,dh); c.restore(); c.globalAlpha=1; hiEdge(c,j,kx,ky); }
    /* 패널이 살아 있게: 코드가 얹는 입자(불 패널은 불티 · 그 밖은 먼지) · 모션 줄이기에서는 없다 */
    const top=hiJob[hiJob.length-1]; if(top&&!rm()&&top.pk){ const fire=top.pk==='fire',t=rnow,m=Math.max(1,Math.round(kx));
      for(let i=0;i<(fire?18:10);i++){ const sp=fire?10+hsh(i,3)*14:3+hsh(i,3)*4, x=(hsh(i,1)*VW+Math.sin(t*.6+i)*6+VW)%VW, y=VH+6-((t*sp+hsh(i,2)*(VH+12))%(VH+12)), a=fire?.45+.45*Math.abs(Math.sin(t*3+i)):.18+.12*Math.sin(t+i);
        c.globalAlpha=a*(top.a==null?1:clamp(top.a,0,1)); c.fillStyle=fire?(i%3?'#ff9a4a':'#ffe0a0'):'#d8d0e8'; c.fillRect(Math.round(x*kx),Math.round(y*ky),m,m); } c.globalAlpha=1; }
    if(fxc){ c.imageSmoothingEnabled=false; c.drawImage(fxc,0,0,hc.width,hc.height); } };
  const starMid=()=>(window.innerHeight||800)<520;   /* 가로 휴대폰: 위 버튼 줄이 캔버스 위에 겹친다 */
  const draw=(dt,al)=>{ X=bx; if(!X) return; const t0=performance.now(); X.setTransform(1,0,0,1,0,0); X.fillStyle='#050308'; X.fillRect(0,0,VW,VH);
    vt=view(); let ox=0,oy=0; if(shk.t<shk.T){ const r=1-shk.t/shk.T,m=shk.a*r*r*Math.sin(shk.t*60); ox=Math.round(shk.dx*m); oy=Math.round(shk.dy*m); shk.t+=rdt||dt; }   /* 흔들림은 실제 시간으로 줄어든다(슬로모 · 히트스톱 동안 한쪽에 멈춰 있지 않게) */
    X.setTransform(vt.z,0,0,vt.z,vt.tx+ox,vt.ty+oy);
    if(cut.big){ X.fillStyle='#09060d'; X.fillRect(-4,-140,VW+8,VH+300); blot(X,'255,150,60',VW/2,100,90,.25);
      X.save(); X.translate(Math.round(VW/2),150); X.scale(3,3); const bt=S&&S.sword==='broken'&&has('ibel_idle0')?3:0; put(bt?'ibel_idle0':'ibel_idle',0,0,1);   /* 3장 갱도: 횃불은 굴에서 떨어뜨렸다(검이 잘린 뒤 · 대검을 받기 전) */
      if(cut.tear!=null&&!rm()){ const k=((now-cut.tear)%1.6)/1.6; X.fillStyle='rgba(200,220,255,.9)'; X.fillRect(2,Math.round(-21+bt+k*9),1,1); } X.restore(); }
    else if(isCave(bgId)){ drawBack(); const cd=cutD(); if(SCN) scnDraw(dt,al); else if(cd&&typeof cd.draw==='function'){ try{ cd.draw(X,dctx(dt,al)); }catch(e){ later(e); } } else { cracks(); talkMark(); drawFore(al); drawArrows(al); } ovDraw(); drawFx(dt); light(); { const bo=G&&G.boss!=='yor'?BOSSD[G.boss]:null; if(bo&&typeof bo.over==='function') try{ bo.over(X,G,{sx,FL,now,VW,VH,camX,put,pt,blot,mode,al,LY0}); }catch(e){ later(e); } } drawStars(); overDraw(dt,al,cd); }
    else { const B=BG[bgId], c=dctx(dt,al), cd=SCN?null:cutD(); if(bgId==='star'&&starMid()){ const s0=c.sx; c.sx=(x,p)=>p===0&&x===232?Math.round(VW*.5):s0(x,p); }   /* 좁은 화면: 북극성을 가운데 쪽으로(오른쪽 위 버튼 줄 밑에 숨지 않게 · 서장 f_star의 빛과 같은 자리) */
      if(B&&B.draw){ try{ B.draw(X,c); }catch(e){ later(e); } } else plainBg(); if(SCN) scnDraw(dt,al); else if(cd&&typeof cd.draw==='function'){ try{ cd.draw(X,c); }catch(e){ later(e); } } ovDraw(); if(B&&B.fore){ try{ B.fore(X,c); }catch(e){ later(e); } } drawFx(dt); overDraw(dt,al,cd); }
    X.setTransform(1,0,0,1,0,0);
    /* 요르의 웃음: 가까이(얼굴 그림이 있으면 그것을 정수 배로) */
    if(cut.smile&&!cut.gone&&cut.z>=3&&cut.at==='yor'&&has('bust_yor')){ const k=Math.max(1,Math.floor((VH-8)/48)),w=48*k,x=Math.round(VW/2-w/2),y=Math.round((VH-w)/2),a=cut.age||0,old=has('bust_yor_old');
      X.fillStyle='rgba(4,2,9,.72)'; X.fillRect(0,0,VW,VH); const b=spr('bust_yor'); X.globalAlpha=old?1-a:1; X.drawImage(b.fr[0].n,x,y,w,w); if(old){ X.globalAlpha=a; X.drawImage(spr('bust_yor_old').fr[0].n,x,y,w,w); } X.globalAlpha=1; }
    if(G&&(G.u.droop>0||thinkT>0)&&!cut.big){ const k=G.u.droop>0?G.u.droop/Nn().desp.droop:thinkT/2.6; X.globalAlpha=Math.min(.75,.75*k); X.drawImage(vigOf().v,0,0); X.globalAlpha=1; }
    if(cut.tint&&TINTS[cut.tint]){ const q=TINTS[cut.tint], td=SCN?SCN.def:cutD(), ta=td&&typeof td.tintA==='number'?Math.max(0,Math.min(1,td.tintA)):1; X.globalAlpha=ta; X.globalCompositeOperation=q[0]; X.fillStyle=q[1]; X.fillRect(0,0,VW,VH); if(q[2]){ X.globalCompositeOperation=q[2]; X.fillStyle=q[3]; X.fillRect(0,0,VW,VH); } X.globalCompositeOperation='source-over'; X.globalAlpha=1; }
    if(cut.tint==='memory'){ X.globalCompositeOperation='saturation'; X.fillStyle='rgba(128,128,128,.75)'; X.fillRect(0,0,VW,VH); X.globalCompositeOperation='multiply'; X.fillStyle='rgba(235,190,140,.9)'; X.fillRect(0,0,VW,VH); X.globalCompositeOperation='source-over'; X.globalAlpha=.8; X.drawImage(vigOf().m,0,0); X.globalAlpha=1; }
    /* 근접 그림: 화면 높이에 맞는 정수 배(움직이는 동안만 소수 배) · 가운데서 좌우로 열린다 · 그림이 화면보다 좁으면 테를 두른다 */
    { const on=!!(cut.close&&spr(cut.close.id)); if(on!==cuLast){ cuLast=on; V().classList.toggle('cu',on); if(on) cbAt=rnow; }
      /* 휴대폰: 근접 패널 동안 컷 버튼 줄은 2초 뒤 흐려졌다가 숨는다 · 화면을 누르면 다시 보인다 */
      const cq=on&&(dev==='touch'||(window.innerHeight||800)<520)&&rnow-Math.max(cbAt,cbTouch)>2; if(cq!==cbQ){ cbQ=cq; V().classList.toggle('cbq',cq); } }
    hiJob=null; if(cut.close){ const q=cut.close,s=cuS(q.id); if(s){
        if(q.go&&rnow-q.go.t0>=q.go.T){ q.at=[q.go.b.fx*s.hi,q.go.b.fy*s.hi]; q.z=Math.round(q.go.b.k)===q.go.b.k?q.go.b.k:q.z; q.go=null; }
        /* 넘김: 앞 패널(또는 세상) 위로 새 패널이 들어온다 · cut = 바로 · dis(기본) 0.42초 디졸브 · iris 원 · burn 불티가 갉아먹으며 */
        const T=q.tr==='cut'||rm()?0:q.tr==='burn'?.9:q.tr==='iris'?.6:.42, e=T>0?clamp((rnow-q.t0)/T,0,1):1;
        const pj=(qq,ss,ee)=>{ const f=ss.fr[qq.fi!=null?Math.min(ss.fr.length-1,qq.fi):fiOf(ss,null)], g=cuNow(qq,ss), live=!qq.go&&!rm()?1+.035*Math.min(1,(rnow-qq.t0)/14):1, k=g.k*live, w=ss.w*k, hh=ss.h*k;   /* 머무는 동안 아주 느리게 밀고 들어간다(숨) */
          const cx=qq.side==='l'?VW*.28:qq.side==='r'?VW*.72:VW/2; let x=cx-g.fx*k, y=VH*.5-g.fy*k;
          x=w>=VW?clamp(x,VW-w,0):clamp(x,0,VW-w); y=hh>=VH?clamp(y,VH-hh,0):clamp(y,0,VH-hh);
          return {n:f.n,x,y,w,hh,cx:x,cw:w,face:qq.face,move:!!qq.go||live>1,e:ee,pk:/flame|ember|hwahon|forge|hero|clash|fire|burn/.test(qq.id)?'fire':'dust'}; };
        const pv=q.prev&&e<1?cuS(q.prev.id):null, cur=pj(q,s,e); cur.tr=q.tr==='iris'||q.tr==='burn'?q.tr:''; cur.a=cur.tr?1:e;
        hiJob=pv?[Object.assign(pj(q.prev,pv,1),{pk:''}),cur]:[cur];
        const bk=pv?1:cur.tr?(e>=1?.9:0):.9*e; if(bk>0){ X.globalAlpha=bk; X.fillStyle='#040209'; X.fillRect(0,0,VW,VH); X.globalAlpha=1; }
        if(!q.nf&&e>=1){ const x=Math.round(cur.x),y=Math.round(cur.y),L2=Math.max(0,x),T3=Math.max(0,y),R3=Math.min(VW,x+Math.round(cur.w)),B3=Math.min(VH,y+Math.round(cur.hh));
          /* 화면보다 좁은 그림: 양옆 · 위아래를 그냥 검게 채운다(필러박스 · 가는 선 테는 휴대폰에서 깨진 줄처럼 보였다) */
          X.fillStyle='#000'; if(L2>0) X.fillRect(0,0,L2,VH); if(R3<VW) X.fillRect(R3,0,VW-R3,VH); if(T3>0) X.fillRect(L2,0,R3-L2,T3); if(B3<VH) X.fillRect(L2,B3,R3-L2,VH-B3); } } }
    /* 화면 가득 빛({cut:'light'}): 들어오고 · 머물고 · 빠진다. at이 있으면 그 자리에서 번진다 */
    const X0=X; if(hiJob){ if(!fxc){ fxc=document.createElement('canvas'); } if(fxc.width!==VW||fxc.height!==VH){ fxc.width=VW; fxc.height=VH; } X=fxc.getContext('2d'); X.setTransform(1,0,0,1,0,0); X.clearRect(0,0,VW,VH); }   /* 고해상도 그림 위에 빛 · 번쩍임 · 어둠을 얹기 위해 따로 그린다 */
    if(cut.lt){ const L=cut.lt,e=rnow-L.t0; let a=e<L.i?e/L.i:e<L.i+L.h||L.keep?1:1-(e-L.i-L.h)/L.o; if(a<=0&&!L.keep) cut.lt=null; else { a=clamp(a,0,1)*L.a*(rm()?.5:1); X.globalCompositeOperation='lighter';
        if(L.at){ const p=focus(L.at),px=p[0]*vt.z+vt.tx,py=p[1]*vt.z+vt.ty,r=L.r||VW*.55; blot(X,L.c[0],px,py,r,a*.8); blot(X,L.c[1],px,py,r*.32,a);
          if(L.rays&&!rm()){ X.fillStyle='rgba('+L.c[1]+','+(a*.07).toFixed(3)+')'; for(let i=0;i<8;i++){ const an=i/8*Math.PI*2+rnow*.12+(i%2)*.2,an2=an+(i%2?.025:.045); X.beginPath(); X.moveTo(Math.round(px),Math.round(py)); X.lineTo(Math.round(px+Math.cos(an)*VW),Math.round(py+Math.sin(an)*VW)); X.lineTo(Math.round(px+Math.cos(an2)*VW),Math.round(py+Math.sin(an2)*VW)); X.fill(); } } }
        X.fillStyle='rgba('+L.c[0]+','+(a*(L.at?.1:.45)).toFixed(3)+')'; X.fillRect(0,0,VW,VH); X.globalCompositeOperation='source-over'; } }
    if(cut.flash>0){ const mx=rm()?.3:1; X.fillStyle='rgba('+(cut.flashC||'255,255,255')+','+Math.min(mx,cut.flash).toFixed(2)+')'; X.fillRect(0,0,VW,VH); cut.flash=Math.max(0,cut.flash-dt*(rm()?3:1.6)); }
    if(cut.fade>0){ X.fillStyle='rgba(0,0,0,'+Math.min(1,cut.fade).toFixed(2)+')'; X.fillRect(0,0,VW,VH); }
    X=X0; hiDraw();
    if(drawHooks.length&&devOn()){ for(const fn of drawHooks){ try{ X.save(); X.setTransform(vt.z,0,0,vt.z,vt.tx,vt.ty); fn(X,{G,camX,VW,VH,scale:sc,ox:vt.tx,oy:vt.ty,z:vt.z,FL,N:Nn(),al}); }catch(e){ later(e); } finally{ X.restore(); } } }
    perf.drawMs=perf.drawMs*.9+(performance.now()-t0)*.1; };
  /* 월드 자리 → #jy-view 안 % */
  const pctOf=(x,y)=>[(x*vt.z+vt.tx)/VW*100,(y*vt.z+vt.ty)/VH*100];

  /* ── 말하는 사람의 얼굴(bust_*: 80×80 · 0 보통 · 1 말함. 없으면 서 있는 그림의 머리를 잘라 쓴다) ── */
  const BUST={'울란':'ulan','울란*':'ulan','이벨':'ibel','요르':'yor','단장':'boss','단장의 입':'boss','노인':'noin','균열':'rift','절망':'rift','대장장이':'ibel_old','손님':'guest','미라':'mira','도른':'dorn','페이':'fei'};
  const BFB={ulan:'ulan_idle',ibel:'ibel_idle',yor:'yor_idle',boss:'boss_still',noin:'priest_fall'};
  const bustTo=(c,bk,talk)=>{ if(!c) return false; const g=c.getContext('2d'); g.imageSmoothingEnabled=false; g.clearRect(0,0,c.width,c.height); if(!bk) return false;
    const nm=bk==='yor'&&cut.age>=.5&&has('bust_yor_old')?'yor_old':bk;
    const b=spr('bust_'+nm); if(b){ const f=b.fr[Math.min(b.fr.length-1,talk?1:0)]; g.drawImage(f.n,0,0,b.w,b.h,0,0,c.width,c.height); return true; }
    const s=BFB[bk]&&spr(BFB[bk]); if(!s) return false; const f=s.fr[0].n,w=Math.min(s.w,24),x0=Math.max(0,Math.round(s.ax-w/2)); g.drawImage(f,x0,0,w,w,0,0,c.width,c.height); return true; };

  /* ── 컷신 ── */
  const BEAT={
    cave:()=>{ Object.assign(cut,{lt:null,zGo:null,panGo:null,slow:null,zc:1,thr:0,prayer:0,dark:.2,big:0,ulan:1,ember:0,ux:70,uxT:70,fade:0,pf:null,tint:'',z:1,at:'',broken:0,tipF:null}); camT=12; },
    prayer:()=>{ cut.prayer=1; cut.dark=.35; snd('jyDesp'); },
    threads:()=>{ cut.thrGo=1; if(cut.pf==null) cut.pf=now-1; snd('dark'); },
    escape:()=>{ kick(2,.25,-1,0); cut.dark=.7; cut.uxT=40; cut.broken=1; cut.tipF=now; snd('jySever'); vib(.5,.3,160); },
    plea:()=>{ cut.big=1; },
    take_sword:()=>{ cut.big=0; cut.tear=null; cut.broken=0; cut.dark=.3; cut.uxT=96; camT=24; snd('item'); },
    ember:()=>{ cut.ember=1; snd('jyHeat'); },
    shatter:()=>{ mstop(); cut.flash=rm()?.3:1.2; cut.snap=1; kick(3,.3,1,0); snd('jyShatter'); vib(.6,.6,700); for(let i=0;i<40;i++) part(G?G.y.x+G.y.face*7:200,FL-21,(R()-.5)*90,(R()-.8)*70,.6+R()*.8,'#ffffff',1); },
    smile:()=>{ cut.smile=1; cut.smileN=0; cut.age=0; cut.ageGo=0; },
    embers:()=>{ cut.burnY=1; cut.ageGo=0; cut.age=1; snd('jyEmber'); },
    chapter:()=>{ chapShow(); },
    _alone:()=>{ cut.alone=1; },
    card:()=>{} };
  const beat=id=>{ const f=BEAT[id]||BEATX[id]; if(f) try{ f(); }catch(e){ later(e); } };
  /* 대본의 표시 하나(줄이 아닌 것). 쉬어야 하면 초를 돌려준다 */
  /* 빛깔(대본 {cut:'tint',k}): [겹치는 법, 색, 둘째 겹치는 법, 둘째 색] */
  const TINTS={dawn:['soft-light','rgba(255,170,190,.45)'],dusk:['multiply','rgba(255,150,90,.55)'],night:['multiply','rgba(70,80,150,.75)'],
    white:['screen','rgba(255,244,220,.55)'],ash:['saturation','rgba(128,128,128,.9)','multiply','rgba(200,196,190,.85)'],grey:['saturation','rgba(128,128,128,1)']};
  /* 화면 가득 빛의 빛깔 [넓은 빛, 가운데 빛] (대본 {cut:'light',c}) · 근접 그림의 자리(배율 k · 화면 가운데에 둘 그림 안 자리 fx, fy) */
  const LTC={ember:['255,140,50','255,214,150'],white:['255,246,228','255,255,255'],gold:['255,206,110','255,244,200'],violet:['140,70,230','214,176,255'],ash:['190,186,180','242,238,232'],blood:['190,40,24','255,130,80'],dawn:['255,170,150','255,232,210']};
  /* 고해상도 근접 그림(3차 · 주인 규칙: 그림은 도트 수 제한 없음): 그림 표의 hi(한 게임 칸에 든 그림 칸 수 · 없으면 크기로 짐작 — 가로 480 이상이거나 세로 270 이상이면 세로/180을 반올림)
     셈(맞춤 배 · 자리 · 밀기)은 모두 「게임 칸」 단위(w/hi · h/hi)로 하고, 그리기만 화면 크기의 겹 캔버스 #jy-hi에 원래 해상도로 한다. at · cpush의 at은 그림 칸(원래 해상도) 단위 */
  const hiOf=S0=>{ if(!S0) return 1; if(+S0.hi>=1) return +S0.hi; return (S0.w>=480||S0.h>=270)?Math.max(1,Math.round(S0.h/180)):1; };
  const cuS=id=>{ const s0=spr(id); if(!s0) return null; const hi=hiOf(UI.jySpr&&UI.jySpr.S&&UI.jySpr.S[id]); return hi>1?Object.assign({},s0,{w:s0.w/hi,h:s0.h/hi,hi,src:s0}):Object.assign({hi:1},s0); };
  const CUTR={cut:1,dis:1,burn:1,iris:1};
  const cuNew=(id,fi,l)=>{ const p0=cut.close, q={id,fi,side:l.side==='l'||l.side==='r'?l.side:'c',z:(+l.z|0)||0,t0:rnow,face:l.face===-1?-1:1,at:Array.isArray(l.at)?[+l.at[0]||0,+l.at[1]||0]:null,go:null,nf:!!l.nf,tr:CUTR[l.tr]?l.tr:'dis',prev:null};
    if(p0&&p0.id===id&&!l.tr){ q.t0=p0.t0; q.tr='cut'; }   /* 같은 그림의 다른 장: 넘김 없이 */
    else if(p0&&spr(p0.id)) q.prev={id:p0.id,fi:p0.fi,side:p0.side,z:p0.z,t0:p0.t0,face:p0.face,at:p0.at,go:null};
    return q; };
  const cuFit=(q,s0)=>q.z||Math.max(1,Math.floor(Math.min(VW/s0.w,(VH-4)/s0.h)+.001));
  const cuNow=(q,s0)=>{ const k0=cuFit(q,s0); if(q.go){ const g=q.go,k=clamp((rnow-g.t0)/g.T,0,1),e=k*k*(3-2*k),r={k0,k:g.a.k+(g.b.k-g.a.k)*e,fx:g.a.fx+(g.b.fx-g.a.fx)*e,fy:g.a.fy+(g.b.fy-g.a.fy)*e}; return r; }
    const hi=s0.hi||1; return {k0,k:k0,fx:q.at?q.at[0]/hi:s0.w/2,fy:q.at?q.at[1]/hi:s0.h/2}; };
  /* 기억 카드 하나를 얻는다(이미 있으면 아무 일도 없다): 화면 아래에 떠올랐다가 오른쪽 아래로 들어간다 */
  const memGet=(id,vivid,quiet)=>{ if(!S||typeof id!=='string'||!IDR.test(id)) return false; const had=S.mem.includes(id); if(!had) S.mem.push(id); if(vivid&&!S.mv.includes(id)) S.mv.push(id); if(!M.me.includes(id)){ M.me.push(id); save(); }
    if(had||quiet) return !had; const m=JY.MEM&&JY.MEM[id]; noteAdd('mem',m?m.t:id); return true; };   /* 알림은 다음 장 카드에서(장면을 끊지 않는다) */
  /* 점 다섯 줄: 가운데에 점이 0.35초마다 하나씩 · 소리를 낮춘다 */
  const dotsShow=()=>{ const el=$('jy-dots'); el.innerHTML=UI.h`${[0,1,2,3,4].map(i=>h`<i style="--i:${String(i)}"></i>`)}`; el.hidden=false; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); dotsT=2.2; duck(.05,2.4); $('jy-sub').hidden=true; };
  const mark=(l,quiet)=>{ const c=l.cut;
    if(c==='look'){ const z=Math.max(1,Math.min(3,(+l.z)|0||1)); cut.at=String(l.at||''); cut.z=z; cut.zGo=null; cut.zc=z; cut.fxp=0; if(cut.at==='ceiling') camYT=40; else { camYT=0; camTo(cut.at); } if(quiet){ camX=camT; camY=camYT; } return 0; }
    if(c==='beat'||c==='hold') return quiet?0:Math.max(.05,(+l.ms||(+l.t||0)*1000||600)/1000);
    if(c==='sfx'){ if(!quiet&&typeof l.k==='string') snd(l.k,Number.isFinite(+l.a)?+l.a:undefined); return 0; }
    /* 손으로 건 낮춤 · 부풀림 · 무음이 도는 동안(dkUntil)은 줄마다의 자동 낮춤이 끼어들지 않는다 */
    if(c==='music'){ if(quiet) return 0; const dt2=+l.t||0; if(l.k==='stop') mstop(); else if(l.k==='duck'){ duck(.3,dt2||1.6); dkUntil=rnow+(dt2||1.6); } else if(l.k==='swell'){ duck(1.7,dt2||3); dkUntil=rnow+(dt2||3); } else if(l.k==='silence'){ duck(.0001,dt2||4); dkUntil=rnow+(dt2||4); } else if(l.k==='back'){ duck(1,.05); dkUntil=0; } else if(typeof l.k==='string') music(l.k); return 0; }
    if(c==='tint'){ cut.tint=TINTS[l.k]||l.k==='memory'?String(l.k):''; return 0; }
    /* 이야기 전체의 표시: 배경 바꾸기 · 기억 카드 · 깃발 · 점 다섯 줄 */
    if(c==='bg'){ if(typeof l.k==='string'&&l.k){ bgId=l.k; camW=Math.max(VW,(BG[bgId]&&+BG[bgId].w)||N.W); } return 0; }
    if(c==='mem'){ memGet(l.id,l.vivid,quiet); return 0; }
    if(c==='flag'){ if(S&&typeof l.k==='string'&&IDR.test(l.k)) S.f[l.k]=l.v!=null&&Number.isFinite(+l.v)?+l.v:1; return 0; }
    if(c==='dots'){ if(quiet) return 0; dotsShow(); return 2.2; }
    /* 연출(notes.md): 근접 그림 · 침묵 · 검은 화면 · 흔들림 · 번쩍임 · 조작 안내 */
    if(c==='close'){ if(quiet||typeof l.id!=='string'||!IDR.test(l.id)){ cut.close=null; return 0; } cut.close=cuNew(l.id,l.fi!=null?l.fi|0:null,l); return Math.max(0,+l.t||0); }
    /* {cut:'cu',k,f}: 근접 그림(대본 쪽 이름) · k 빈 글 = 내림 · k 없이 f만 = 프레임만 바꿈 · 그림이 없으면 건너뛴다 */
    if(c==='cu'){ if(quiet){ cut.close=null; return 0; } const fOf=(id,f)=>{ if(f==null||f==='') return null; if(Number.isFinite(+f)) return +f|0; const S0=UI.jySpr&&UI.jySpr.S&&UI.jySpr.S[id],i=S0&&Array.isArray(S0.fn)?S0.fn.indexOf(String(f)):-1; return i>=0?i:null; };
      if(l.k==null||l.k===''&&l.f&&cut.close){ if(cut.close&&l.f!=null) cut.close.fi=fOf(cut.close.id,l.f); else if(l.k==='') cut.close=null; return 0; }
      if(l.k===''||typeof l.k!=='string'||!IDR.test(l.k)||!(UI.jySpr&&UI.jySpr.S&&l.k in UI.jySpr.S)||!spr(l.k)){ cut.close=null; return 0; }   /* 아직 없는 근접 그림은 세상 그림으로(회색 네모를 그리지 않는다) */
      /* 이름으로 부른 장이 그림에 없으면(그림이 아직 안 왔다) 엉뚱한 장 대신 세상 그림으로 둔다 */
      const fi=fOf(l.k,l.f); if(fi==null&&typeof l.f==='string'&&l.f&&!Number.isFinite(+l.f)){ if(!(cut.close&&cut.close.id===l.k)) cut.close=null; return 0; }   /* 같은 그림이 떠 있으면 그 장에 머문다 */
      cut.close=cuNew(l.k,fi,l); return 0; }
    if(c==='still'){ if(quiet) return 0; const t=Math.max(.3,+l.t||1.5); duck(.02,t+.4); return t; }
    if(c==='fade'){ const T2=Math.max(.05,+l.t||.8),to=l.k==='in'?0:1; if(quiet){ cut.fade=to; cut.fadeGo=null; return 0; } cut.fadeGo={a:cut.fade||0,b:to,t0:rnow,T:T2}; return T2; }
    if(c==='shake'){ if(!quiet) kick(+l.p||2,+l.t||.3,0,1); return 0; }
    if(c==='flash'){ if(!quiet){ cut.flash=Math.max(cut.flash||0,rm()?.3:(+l.a||.8)); cut.flashC=LTC[l.c]?LTC[l.c][0]:'255,255,255'; } return 0; }
    /* 3차 연출(notes.md 「BOSS 연출 틀」): 카메라 밀기 · 옮기기 · 느린 화면 · 위아래 띠 · 화면 가득 빛 · 근접 밀기/옮기기 · 무게 있는 글 */
    if(c==='cam'){ const T2=quiet?0:Math.max(0,+l.t||0), zt=l.z!=null?clamp(+l.z||1,1,4):(cut.z||1); if(l.at!=null){ cut.at=String(l.at||''); cut.fxp=0; }
      const z0=cut.zGo?cut.zc:(cut.z||1); cut.z=zt; cut.zGo=T2&&Math.abs(z0-zt)>.01?{a:z0,b:zt,t0:rnow,T:T2}:null; cut.zc=cut.zGo?z0:zt;
      if(Number.isFinite(+l.x)) camT=clamp(+l.x-VW/2,0,Math.max(0,camW-VW)); else if(l.at) camTo(cut.at);
      if(T2&&(Number.isFinite(+l.x)||l.at)) cut.panGo={a:camX,b:clamp(camT,0,Math.max(0,camW-VW)),t0:rnow,T:T2};   /* 끝 자리는 화면 틀(가장자리 밖이 보이지 않게)로 묶는다 */ else if(quiet){ camX=camT; cut.panGo=null; }
      return l.w?T2:0; }
    if(c==='slow'){ if(quiet) return 0; const k=clamp(+l.k||.35,.1,1),T2=Math.max(.1,+l.t||1.5); cut.slow={k,T:T2,t0:rnow}; if(G||SCN) stopF(0,T2,k); return 0; }
    if(c==='lb'){ const v=V(); v.classList.toggle('lbw',l.k==='wide'); v.classList.toggle('lbo',l.k==='off'); return 0; }
    if(c==='light'){ if(quiet){ cut.lt=null; return 0; } const C=LTC[l.c]||LTC.ember; cut.lt={c:C,a:clamp(+l.a||.7,0,1),i:Math.max(.02,l.in!=null?+l.in:.35),h:Math.max(0,l.hold!=null?+l.hold:.8),o:Math.max(.05,l.out!=null?+l.out:1.4),t0:rnow,at:typeof l.at==='string'?l.at:'',r:+l.r||0,rays:!!l.rays,keep:!!l.keep}; return l.w?cut.lt.i+cut.lt.h:0; }
    if(c==='cpush'||c==='cpan'){ const q=cut.close; if(!q||quiet) return 0; const T2=Math.max(0,+l.t||1.6), s0=cuS(q.id); if(!s0) return 0; const cur=cuNow(q,s0), hi=s0.hi||1;
      q.go={a:cur,b:{k:c==='cpush'?Math.max(1,cur.k0+(l.z!=null?+l.z:1)):cur.k,fx:Array.isArray(l.at)?+l.at[0]/hi:cur.fx,fy:Array.isArray(l.at)?+l.at[1]/hi:cur.fy},t0:rnow,T:T2||.01}; return l.w?T2:0; }
    if(c==='tip'){ if(!quiet&&typeof l.t==='string') tipShow(l.t,+l.sec||4); return 0; }
    /* 겹침 그림(1장 눈 위 회상): 이벨 앞 120px · 1초 번짐 · 6초 · 2초 흩어짐. id 없이 주면 지금 것을 흩는다 */
    if(c==='ov'){ if(quiet){ cut.ov=null; return 0; } if(typeof l.id==='string'&&IDR.test(l.id)) cut.ov={id:l.id,t0:now,x:ibX+(+l.dx||120)}; else if(cut.ov) cut.ov.t0=Math.min(cut.ov.t0,now-7); return 0; }
    if(quiet&&(c==='shatter'||c==='escape')){ if(c==='shatter'){ cut.snap=1; } else { cut.dark=.7; cut.ux=cut.uxT=40; cut.broken=1; } return 0; }
    beat(c); return 0; };
  /* 전투 중 떠 있던 짧은 대사 · 외침 · 생각을 걷는다 */
  const quiet=()=>{ lineQ=[]; bubQ=[]; lineT=bubT=thinkT=thkT=0; for(const id of ['jy-line','jy-bub','jy-think','jy-thk','jy-iedge','jy-tp']) $(id).hidden=true; };
  /* 컷신을 끝내지 않고 버릴 때(장면 건너뛰기 · 새 전투) 화면을 되돌린다 */
  const csDrop=()=>{ CS=null; holdT=0; cut.close=null; cut.lt=null; cut.zGo=null; cut.panGo=null; cut.slow=null; V().classList.remove('lbw','lbo'); escHeld=btnHeld=padHeld=0; skipRing(0); $('jy-sub').hidden=true; $('jy-cbar').hidden=true; $('jy-sh').hidden=true; V().classList.remove('cine','cs','reply'); };
  /* L: 줄 목록 · o.then 끝나면 · o.lb 위아래 띠 · o.talk 울란이 말하는 그림 · o.auto 저절로 넘김(전투 중 대답) · o.noSkip */
  const play=(L,o)=>{ o=o||{}; const list=(L||[]).slice(); CS={L:list,i:-1,t0:rnow,then:o.then,talk:o.talk,stopAt:o.stopAt,auto:o.auto,noSkip:!!o.noSkip,wait:0,ts:null,doneAt:0,intro:!!o.intro,looks:list.some(l=>l&&l.cut==='look')};
    mode='cut'; if(!o.noSkip) quiet(); const v=V(); v.classList.toggle('cine',o.lb!==false); v.classList.add('cs'); $('jy-cbar').hidden=false; v.classList.toggle('reply',!!o.noSkip); $('jy-hud').hidden=!G||o.lb!==false; $('jy-hint').hidden=true; hintK='-'; relabel(); next(); };
  const tsOf=l=>{ const t=String(l.t||''),cps=CPS[M.o.sp],out=[]; let a=0; const dots=/^[.\s·…]+$/.test(t);
    if(dots){ for(const ch of t){ if(ch!==' ') a+=.45; out.push(a); } return {ts:out,dots}; }
    if(!cps) return {ts:t.split('').map(()=>0),dots}; const d=1/cps;
    for(let i=0;i<t.length;i++){ const ch=t[i],nx=t[i+1]||''; a+=d; out.push(a); if(!nx) break;
      if((ch==='.'&&nx==='.')||ch==='ㅡ'||ch==='—'||ch==='…') a+=nx==='.'?.15:.3; else if(/[.?!]/.test(ch)&&/[\s'"」]/.test(nx)) a+=.18; else if(ch===','&&nx===' ') a+=.08; }
    return {ts:out,dots}; };
  /* 말하는 사람의 얼굴이 이미 근접 패널에 크게 있으면 자막의 작은 얼굴(흉상)은 숨긴다(같은 얼굴 둘 X) */
  const CUFACE=[[/ibel|tear|brace|hwahon/,'ibel'],[/danjang|boss|pair/,'boss'],[/fei/,'fei'],[/yor/,'yor'],[/noin/,'noin'],[/mira/,'mira'],[/dorn/,'dorn'],[/ulan|pair|clash|hero|tear|brace|hoe/,'ulan'],[/hoe/,'ibel_old']];
  const bustFor=l=>{ if(!l||l.voice==='desp') return ''; const b=BUST[l.s]||''; if(!b||!cut.close||typeof cut.close.id!=='string') return b; const id=cut.close.id; return CUFACE.some(([r,k])=>k===b&&r.test(id))?'':b; };
  /* 크게 내리치는 줄은 대본 표 JY.HEAVY의 넷뿐(화르륵은 5장만) · 핵심 줄 체류는 JY.HOLD[글] = [hold초, lock초] · w가 붙은 다른 줄은 보통 자막 + 짧은 체류 */
  const isHeavy=l=>!!(l&&l.w&&typeof l.t==='string'&&Array.isArray(JY.HEAVY)&&JY.HEAVY.some(r=>r.test(l.t))&&(!/^화르륵/.test(l.t)||(SC&&SC.c===5)));
  const holdOf=l=>{ if(!l||typeof l.t!=='string') return null; const h=JY.HOLD&&JY.HOLD[l.t]; if(Array.isArray(h)) return {h:+h[0]||0,k:+h[1]||0}; if(l.hold!=null) return {h:+l.hold||0,k:+l.lock||0}; if(l.w&&!isHeavy(l)) return {h:1.8,k:.5}; return null; };
  const showLine=l0=>{ const hv=isHeavy(l0), l=hv||!l0.w?l0:Object.assign({},l0,{w:0}); const el=$('jy-sub'),tr=tier(l); el.hidden=false; if(l.w){ el.className='jy-sub'; void el.offsetWidth; } el.className='jy-sub '+tr+(l.s==='단장의 입'?' mouth':'')+(l.w?' heavy':'')+(holdOf(l0)?' key':''); el.querySelector('b').textContent=l.voice==='desp'?'':who(l.s); el.querySelector('p').textContent='';
    const ok=bustTo($('jy-bust'),bustFor(l),1); el.classList.toggle('hasb',ok&&tr==='say');
    const r=tsOf(l); if(l.w&&!r.dots){ r.ts=r.ts.map(()=>0); if(!rm()) kick(1.5,.3,0,1); if(typeof l.w==='string') snd(l.w); } CS.ts=r.ts; CS.dots=r.dots; if(r.dots) duck(.05,(r.ts[r.ts.length-1]||1)+.6); else if(l.s&&l.s!=='울란*'&&!CS.auto) snd('page');
    if(l.voice==='desp'){ duck(.35,1.4); snd('jyDesp'); vib(0,.3,80); }
    else if(!CS.auto&&rnow>dkUntil&&!r.dots&&(tr==='say'||holdOf(l0))){ const hd=holdOf(l0), d2=(r.ts[r.ts.length-1]||0)+(hd?hd.h:.6)+1.2; duck(hd?.25:.5,d2); dkUntil=rnow+.2; }
    if(CS.intro){ if(cut.prayer&&cut.pf==null&&/쓰러/.test(l.t||'')) cut.pf=now; if(cut.big&&/눈물/.test(l.t||'')) cut.tear=now; }
    if(cut.smile){ cut.smileN=(cut.smileN|0)+1; if(cut.smileN===2) cut.ageGo=1; }
    if(!CS.looks&&!CS.auto){ const sp=l.s; if(sp==='단장'||sp==='단장의 입'||sp==='노인') camTo('boss'); else if(sp==='이벨') camTo('ibel'); else if(sp==='울란') camTo('ulan'); }
    LOG.push({s:l.voice==='desp'?'':who(l.s),t:l.t,c:tr}); if(LOG.length>240) LOG.splice(0,LOG.length-240); };
  const next=()=>{ if(!CS) return; CS.wait=0; CS.doneAt=0; for(;;){ CS.i++; const l=CS.L[CS.i]; if(!l) return endCut(); if(l.cut){ if(CS.stopAt&&l.cut===CS.stopAt) return endCut(CS.L.slice(CS.i+1)); const w=mark(l); if(w){ CS.wait=rnow+w; CS.ts=null; $('jy-sub').hidden=true; return; } continue; } if(!l.t) continue; break; }
    CS.t0=rnow; showLine(CS.L[CS.i]); };
  const typed=()=>{ if(!CS) return 1; if(CS.wait){ if(rnow>=CS.wait) next(); return 0; } const l=CS.L[CS.i]; if(!l||!l.t||!CS.ts) return 1;
    const e=(rnow-CS.t0)*(rm()&&!CS.dots&&CPS[M.o.sp]?4:1),ts=CS.ts; let n=0; while(n<ts.length&&ts[n]<=e) n++; if(n>=ts.length) n=l.t.length; const p=$('jy-sub').querySelector('p'),s=l.t.slice(0,n); if(p.textContent!==s) p.textContent=s;
    const dn=n>=l.t.length; if(dn&&!CS.doneAt){ CS.doneAt=rnow; const bk=bustFor(l); if(bk) bustTo($('jy-bust'),bk,0); }
    if(dn){ const hd=holdOf(l); let w=CS.auto?Math.max(.9,.5+l.t.length*.03):(M.o.au?1.2+l.t.length*.06:-1); if(w>=0&&hd) w=Math.max(w,hd.h); if(w>=0&&rnow-CS.doneAt>w){ next(); return 0; } }
    return dn; };
  const adv=()=>{ if(mode!=='cut'||!CS||paused||logOpen) return; if(CS.wait){ CS.wait=rnow; return; } const l=CS.L[CS.i]; if(l&&l.t&&!typed()){ CS.t0=-1e9; typed(); return; } { const hd=holdOf(l); if(hd&&hd.k>0&&CS.doneAt&&rnow-CS.doneAt<hd.k&&!autoOn) return; } next(); };
  const endCut=rest=>{ const c=CS; CS=null; cut.close=null; cut.zGo=null; cut.panGo=null; if(cut.lt&&cut.lt.keep) cut.lt=null; V().classList.remove('lbw','lbo'); $('jy-sub').hidden=true; $('jy-cbar').hidden=true; V().classList.remove('cine','cs','reply'); holdT=0; skipRing(0); if(G&&!G.done) $('jy-hud').hidden=false; if(c&&c.then) c.then(rest||[]); };
  const skip=()=>{ if(!CS||CS.noSkip) return; for(let i=CS.i+1;i<CS.L.length;i++){ const l=CS.L[i]; if(l&&l.cut){ if(CS.stopAt&&l.cut===CS.stopAt){ const r=CS.L.slice(i+1); CS.i=CS.L.length; return endCut(r); } mark(l,1); } } cut.flash=0; if(cut.smile){ cut.age=1; } CS.i=CS.L.length; endCut(); };
  const skipRing=p=>{ const b=$('jy-skip'); if(b) b.style.setProperty('--p',p.toFixed(3)); };
  const skipHint=()=>{ const el=$('jy-sh'); if(!el||!CS||CS.noSkip) return; el.textContent=gl('skip')+' 길게 눌러 건너뛰기'; el.hidden=false; shT=1.4; };
  const chapShow=ch=>{ const el=$('jy-chap'); if(ch&&ch.n){ el.querySelector('small').textContent=ch.n; el.querySelector('b').textContent=ch.place||''; } el.hidden=false; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); chapT=2.6; };

  /* ── 로그 ── */
  const logShow=v=>{ const el=$('jy-log'); logOpen=!!v; if(!v){ el.hidden=true; return; } holdT=0; escHeld=btnHeld=padHeld=0; skipRing(0);
    el.innerHTML=UI.h`<div class="jy-lh"><b>로그</b><button type="button" class="ghost" data-jy="logx">닫기 ${gk('log')}</button></div><ol>${LOG.map(l=>h`<li class="${l.c}">${l.s?h`<b>${l.s}</b>`:''}<span>${l.t}</span></li>`)}</ol>`;
    el.hidden=false; const o=el.querySelector('ol'); if(o) o.scrollTop=o.scrollHeight; const b=el.querySelector('button'); if(b) try{ b.focus({preventScroll:true}); }catch(e){} };

  /* ── 진동 · 히트스톱 · 흔들림 ── 흔들림은 방향 있는 감쇠(최대 3점) · 설정 「화면 흔들림」 · 모션 줄이기에서 꺼진다 */
  const vib=(s,w,ms)=>{ if(!M.o.vib||auto()) return; try{ if(typeof rumble==='function') rumble(s,w,ms); }catch(e){} try{ if(dev==='touch'){ if(typeof buzz==='function') buzz(ms); else if(navigator.vibrate) navigator.vibrate(ms); } }catch(e){} };
  const kick=(px,T2,dx,dy)=>{ if(!M.o.sh||rm()) return; px=Math.min(3,px); const cur=shk.t<shk.T?shk.a*(1-shk.t/shk.T):0; if(px<cur) return; const L=Math.hypot(dx||0,dy||0)||1; shk={a:px,t:0,T:T2,dx:(dx||0)/L,dy:(dy||0)/L}; };
  const stopF=(f,sl,k)=>{ hs=Math.max(hs,f/60); if(sl){ slowT=Math.max(slowT,sl); slowK=k||.7; } };

  /* ── 한 판 ── */
  /* 칸(실 자국): 왼쪽 위 매듭 max개 중 n개가 남았다. 하나 잃으면 그 매듭이 하얗게 끊긴다. n이 null이면 숨긴다 */
  let pipNow='';
  const pipSet=(n,max)=>{ const el=$('jy-pip'); if(!el) return; if(n==null||!(max>0)){ if(!el.hidden){ el.hidden=true; pipNow=''; } return; } n=clamp(n|0,0,max|0); const key=n+'/'+max; if(key===pipNow) return;
    const was=pipNow?+pipNow.split('/')[0]:max; pipNow=key; el.hidden=false; el.setAttribute('aria-label','남은 칸 '+n+' / '+max);
    el.innerHTML=UI.h`<b>버틸 횟수</b>${Array.from({length:max|0},(_,i)=>h`<i class="${i<n?'on':i<was?'off snap':'off'}"></i>`)}`; el.classList.toggle('low',n<=1); if(n<+was){ el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt'); } };
  const hud=()=>{ if(!G) return; const hf=$('jy-hf'),hn=$('jy-hn'),he=$('jy-heat'); if(hf) hf.style.width=G.heat.toFixed(1)+'%'; if(he) he.dataset.s=String(G.stage); if(hn) hn.textContent=N.heat.names[G.stage];
    const hp=$('jy-hp'); if(hp){ const p=G.hb&&Number.isFinite(G.hb.p)?G.hb.p:null; hp.hidden=p==null||Math.abs(p-G.heat)<.5; if(p!=null) hp.style.left=clamp(p,0,100).toFixed(1)+'%'; }
    const b=$('jy-burn'); if(b){ b.hidden=!G.knot; const p=Math.round(100*G.burn/N.burn.max); $('jy-bf').style.width=p+'%'; $('jy-bn').textContent=p+'%'; }
    const bs=$('jy-bodyst'); if(bs){ let nx=''; try{ nx=JY.sevNext(G); }catch(e){} for(const s of bs.children){ const p=s.dataset.p; if(!p) continue; const off=G.u[p]===0; s.classList.toggle('cut',off); s.classList.toggle('next',!off&&p===nx); if(p==='leg'||p==='breath') s.hidden=!off&&p!==nx; } }
    pipSet(G.pip!=null?G.pip:null,G.pip0);
    const t=$('jy-time'); if(t) t.textContent=mmss(G.t);
    const tp=$('jy-tp'),on=!!G.talkOk&&mode==='fight'; if(tp) tp.hidden=!on; const tb=$('jy-b-talk'); if(tb) tb.classList.toggle('on',on);
    const bhh=G.boss!=='yor'&&BOSSD[G.boss]&&typeof BOSSD[G.boss].hint==='function'?BOSSD[G.boss]:null, k=mode!=='fight'?'':bhh?String(bhh.hint(G)||''):!G.knot?(G.u.sev?'':'roll'):G.stage<1?(G.y.st==='reload'&&!G.y.said?'near':'talk'):G.burn<N.burn.max*.25?'burn':'';
    /* 안내는 바뀐 뒤 6초만 보이고 걷힌다(화면을 가리지 않게) · 같은 안내가 30초 넘게 이어지면(막혔으면) 다시 한 번 */
    { const el=$('jy-hint'); if(k===hintK&&k){ if(!el.hidden&&now-hintAt>3.5) el.hidden=true; else if(el.hidden&&now-hintAt>30){ el.hidden=false; hintAt=now; } } }
    if(k!==hintK){ hintK=k; hintAt=now; const el=$('jy-hint'); el.hidden=!k; if(bhh){ el.innerHTML=UI.h`${k?bhh.hintH(k,gk):''}`; gdup(el); return; } el.innerHTML=UI.h`${k==='roll'?h`실 화살은 막을 수도 벨 수도 없다 · ${gk('roll')} 구르기로 피한다`:k==='talk'?h`검이 식어 있다 · 요르가 화살을 챙길 때 다가가 ${gk('talk')} 부르기`:k==='near'?h`지금이다 · 바닥의 불씨 안으로 붙어 ${gk('talk')} 부르기`:k==='burn'?h`달아오른 검으로 요르의 오른쪽 손목을 벤다 · ${gk('atk')} 공격`:''}`; gdup(el); } };
  const say=(L,key)=>{ if(/^sever_/.test(key||'')){ lineQ=[]; bubQ=[]; lineT=0; bubT=0; } for(const l of L||[]){ if(!l||!l.t) continue; if(l.s==='이벨') bubQ.push(l.t); else lineQ.push({s:l.s,t:l.t,k:key,voice:l.voice}); } if(lineQ.length>6) lineQ=lineQ.filter((l,i)=>i>=lineQ.length-6||!/burn_hit|heat/.test(l.k)); };
  const lineTick=dt=>{ lineT-=dt; if(lineT<=0){ const el=$('jy-line'); const l=lineQ.shift(); if(l){ el.hidden=false; el.classList.toggle('in',l.s==='울란*'); el.classList.toggle('mouth',l.s==='단장의 입'); putTxt(el,l.voice==='desp'?'':who(l.s),l.t); lineT=1.1+l.t.length*.045; } else el.hidden=true; }
    bubT-=dt; if(bubT<=0){ const el=$('jy-bub'),t=bubQ.shift(); if(t){ el.hidden=false; putTxt(el,'이벨',t); bubT=1.1+t.length*.045; snd('ui'); } else el.hidden=true; }
    { const el=$('jy-bub'),eg=$('jy-iedge'),ixs=sx(ibX),off=ixs<6; eg.hidden=!(off&&!el.hidden); const p=pctOf(off?4:ixs,FL-34);
      if(!el.hidden){ const L=clamp(p[0]-4,1,64); el.style.left=L+'%'; el.style.bottom=clamp(100-p[1],8,80)+'%'; } if(!eg.hidden) eg.style.top=p[1]+'%'; }
    if(thinkT>0){ thinkT-=dt; const el=$('jy-think'); if(thinkT<=0) el.hidden=true; else if(G){ const p=pctOf(sx(G.u.x),FL-50); el.style.left=clamp(p[0],18,82)+'%'; el.style.top=clamp(p[1],8,70)+'%'; } }
    if(thkT>0){ thkT-=dt; const el=$('jy-thk'); if(thkT<=0) el.hidden=true; else if(G){ const p=pctOf(sx(G.u.x),FL-50); el.style.left=clamp(p[0],18,82)+'%'; el.style.top=clamp(p[1]+10,14,82)+'%'; } } };
  /* 사건: 배열 [이름, 값…]에 이름 있는 칸(k · x · s …)이 함께 달려 온다 */
  const lineKey=(key,i)=>{ const L=T(key); if(!L.length) return; if(key==='burn_hit'||key==='think_resist'||key==='reload_hint'){ const j=(i|0)%L.length; say(L.slice(j,j+1),key); return; } if(said['l_'+key]&&key==='retry_half') return; said['l_'+key]=1; say(L,key); };
  const onEv=()=>{ if(!G||!G.ev) return; const u=G.u, bh=G.boss!=='yor'?BOSSD[G.boss]:null; for(const e of G.ev){ const k=e.k||e[0];
      if(bh&&typeof bh.fx==='function'){ try{ bh.fx(e,G,{x:G.y.x,FL,part,now,shake:kick,hitstop:stopF,sfx:snd}); }catch(x){ later(x); } }
      if(!bh&&UI.jy.phEv){ try{ UI.jy.phEv(e,G,{hitstop:stopF}); }catch(x){ later(x); } }   /* 요르의 세 페이즈 띠(PLAY 3단계) */
      if(k==='warn'){ const p=u.ear?clamp((G.y.x-u.x)/160,-.7,.7):1; sndP('jyWarn',p); }
      else if(k==='cue'){ cueT=2/60; }
      else if(k==='round'&&G.boss==='yor'){ const P={feint:'요르가 쏘는 척 멈춘다 · 화살 끝이 번쩍일 때 구른다',dbl:'두 발을 잇달아 쏜다 · 한 번 구르면 둘 다 지나간다',jump:'뒤로 뛰며 쏜다 · 내려앉는 쪽을 보고 구른다'}[e.pat]; if(P) tipShow(P,4.5,'yor_'+e.pat); }
      else if(k==='shoot') snd('jyShot');
      else if(k==='crack'){ snd('jyCrack'); for(let i=0;i<6;i++) part((e.x!=null?e.x:u.x)+(R()-.5)*30,FL+1,(R()-.5)*20,-R()*20,.4,'#cfd6ff',1); }
      else if(k==='roll') snd('dash');
      else if(k==='guard'){ snd('jyHilt',.5); }
      else if(k==='deflect'){ const pf=e.perf, x=e.x!=null?e.x:u.x, hot=G.stage>=1||e.burn; snd(pf?'jyParry':'jyBlunt',pf?1:.6); if(e.burn) snd('jyBurn',.6); vib(pf?.3:.1,pf?.45:.2,pf?90:40);
        stopF(pf?4:2); kick(pf?1.6:.8,.16,-(e.d||u.face),0); for(let i=0;i<(pf?12:5);i++) part(x+(R()-.5)*4,FL-22+(R()-.5)*6,(R()-.5)*70-(e.d||0)*30,-10-R()*40,.35+R()*.4,hot?(R()<.5?'#ffe0a0':'#ff7a3a'):'#e8e0ff',R()<.4?2:1);
        if(pf){ mark({cut:'light',c:'ember',at:'ulan',a:.28,in:.04,hold:.06,out:.4,r:50}); } }
      else if(k==='guardCut'){ snd('jyCold'); tipShow('식은 검으로는 실을 받아낼 수 없다 · 먼저 불러서 검을 달군다',4,'guard_cold'); }
      else if(k==='swing') snd('swing');
      else if(k==='hit'){ const b=e.big|0; if(e.on==='u'){ stopF(8,.3,.7); kick(3,.2,G.y.x>=u.x?-1:1,0); } else if(!G.win){ stopF(b>=2?6:b>=1?4:2); kick(b>=1?1:.6,.08,e.dir||u.face||1,0); } }
      else if(k==='sever'){ snd('jySever'); cut.flash=Math.max(cut.flash||0,rm()?.15:.25); vib(.8,.5,300); if(e.p==='ear'&&S) earSet(.2,.6); if(e.p!=='down'&&e.p!=='graze') for(let i=0;i<14;i++) part(e.x!=null?e.x:u.x,FL-24,(R()-.5)*50,(R()-.5)*40,.5,'#1a0a28',1); }
      else if(k==='down'){ kick(3,.3,0,1); vib(.9,.6,400); }
      else if(k==='clang'){ snd('jyCold'); for(let i=0;i<5;i++) part(e.x!=null?e.x:G.y.x,FL-22,(R()-.5)*60,-R()*40,.3,'#e8e0d0',1); }
      else if(k==='cold'){ snd('jyCold'); for(let i=0;i<4;i++) part(e.x!=null?e.x:G.y.x,FL-22,(R()-.5)*30,-R()*20,.5,'#7a6a80',2); }
      else if(k==='burn'){ const st=e.s!=null?e.s:G.stage; snd('jyBurn'); cut.kb=.034; cut.push=Math.min(3,(cut.push||0)+3); vib(0,.25,50);
        const kb2=G.boss!=='yor'&&kpos, x=kb2?kpos[0]+camX:G.y.x+G.y.face*7, y0=kb2?kpos[1]:FL-21; for(let i=0;i<10+st*4;i++) part(x,y0,(R()-.5)*50,-10-R()*40,.5+R()*.6,R()<.4?'#ffe0a0':'#ff7a3a',R()<.5?2:1); for(let i=0;i<4;i++) part(x,y0-1,(R()-.5)*8,-8-R()*10,1.2,'#3a3040',2); }
      else if(k==='knot') snd('ok');
      else if(k==='reload'){ snd('jyReload'); if(G.boss==='yor'&&S) tipShow('요르가 화살을 챙기는 틈에 가까이 가서 부를 수 있다',5,'yor_talk'); if(G.stage<1||!said.rl){ said.rl=1; lineKey('reload_hint',e.i|0); } }
      else if(k==='desp'){ const L=T('despair'),l=L[e.i|0]||L[0]; const el=$('jy-think'); if(l){ el.textContent=l.t; el.hidden=false; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); thinkT=2.6; }
        snd('jyDesp'); duck(.35,1.4); vib(0,.3,70); setTimeout(()=>vib(0,.22,70),240);
        const lo=$('jy-lose'),d2=lastHeat-G.heat; if(lo&&d2>0){ lo.style.left=G.heat.toFixed(1)+'%'; lo.style.width=d2.toFixed(1)+'%'; lo.classList.remove('play'); void lo.offsetWidth; lo.classList.add('play'); }
        if(G.stage>=1&&!G.u.sev) say(T('heat_drop'),'heat'); }
      else if(k==='thinkTalk'){ const el=$('jy-thk'); el.innerHTML=UI.h`${gk('talk')} ${'밀어낸다'}`; el.hidden=false; thkT=(+e.t||.6)/(GSV[M.o.gs]||1); }
      else if(k==='resist'){ thinkT=Math.min(thinkT,.3); thkT=0; $('jy-thk').hidden=true; snd('jyResist'); lineKey('think_resist',e.i|0); }
      else if(k==='stage'){ const s=e.s!=null?e.s:G.stage,up=(e.dir!=null?e.dir:e[2])>0; if(up&&s>0){ snd('jyHeat'); mark({cut:'light',c:'ember',at:'ulan',a:.45+s*.12,in:.1,hold:.3,out:1.2,r:60+s*30}); const h3=s>=3?JY.lk(G,'heat3'):''; say(T(h3&&T(h3).length?h3:s>=2?'heat2':'heat1'),'heat'); vib(.2,.3,120); for(let i=0;i<20;i++) part(G.u.x+G.u.face*14,FL-10,(R()-.5)*40,-20-R()*40,.8,'#ffb060',2); } }
      else if(k==='line') lineKey(e.key!=null?e.key:e[1],e.i!=null?e.i:e[2]);
      else if(k==='cho') openCho(e.key!=null?e.key:e[1]);
      else if(k==='shatter'){ if(!said.win){ said.win=1; mstop(); stopF(18,1.4,.3); cut.at='knot'; cut.z=1; cut.fxp=0; mark({cut:'cam',at:'knot',z:3,t:.35}); cut.flash=rm()?.3:.55; kick(3,.3,u.face,0); vib(.6,.6,700); mark({cut:'light',c:'white',at:'knot',a:.55,in:.06,hold:.35,out:1.6,r:64,rays:1});   /* 큰 사건 한 번: 플래시는 짧고 반쯤만(화면 전체가 하얗게 덮이지 않게) */ } }
      else if(k==='rage'&&G.boss==='yor'){ /* 매듭이 절반 넘게 탔다: 요르가 한 발 더 쏜다 — 짧게 느려지고 붉어진다 */ stopF(0,.8,.4); mark({cut:'light',c:'violet',a:.35,in:.08,hold:.25,out:.9}); snd('jyDesp'); kick(1.5,.3,0,1); tipShow('매듭이 반 넘게 탔다 · 요르가 한 발씩 더 쏜다',4,'yor_rage'); } }
    lastHeat=G.heat; };
  /* 절정 칸(peak · 한 줄): 앞 줄 peak_<보스>를 먼저 틀고, 상자 없이 그 한 줄만 가운데 띄운다 · 이름 부르기(call_)는 메뉴 없이 바로 말한다 */
  const openCho=key=>{ const L0=C(key),el0=$('jy-cho');
    if(/^call_/.test(key)&&L0.length===1){ if(rp){ const m=rp.M[rp.i]; if(m!=null&&(rp.w?((m&2048)&&m<4096):((m&32)&&m<64))) rp.i++; } mode='cho'; chosen=[0]; cf=0; el0.classList.remove('peak'); pick(0); return; }
    if(L0.length===1&&L0[0].peak&&G){ const pk='peak_'+G.boss;
      if(!said[pk]&&T(pk).length){ said[pk]=1; mode='cho'; quiet(); play(T(pk),{lb:true,noSkip:1,auto:(autoOn||rp)?1:0,then:()=>openCho(key)}); return; }
      mode='cho'; snd('jyHeat'); duck(.3,3.5); /* 절정 한 줄: 음악을 낮춰 그 줄만 남긴다(따로 된 음악 버스라 음량 설정은 그대로) */ for(const id of ['jy-hud','jy-hint','jy-line','jy-bub','jy-think','jy-thk','jy-iedge','jy-tp']) $(id).hidden=true; hintK='-'; const v=V(); v.classList.add('cine','choing'); cut.at='pair'; cut.z=2; camTo('pair'); cut.fxp=.5;
      chosen=[0]; cf=0; el0.classList.remove('left'); el0.classList.add('peak'); el0.innerHTML=UI.h`<button type="button" data-jy="say" data-i="0"><span>${L0[0].t}</span></button>`; el0.hidden=false; choFocus(0);
      /* 절정의 말도 부르기 한 번이면 저절로 나온다: 그 줄이 잠깐 머문 뒤(읽을 틈) 말한다 */
      const go=()=>{ if(mode!=='cho'||choCb||!G||!G.cho) return; if(paused){ setTimeout(go,300); return; } pick(0); }; setTimeout(go,autoOn?600:Math.max(1200,L0[0].t.length*90)); return; }
    el0.classList.remove('peak');
    /* 부르기: 고르는 창 없이 원작 줄(가장 뜨거운 말)을 저절로 한다 · 싸움은 멈추지 않는다(리플레이는 적힌 선택을 따른다) */
    if(!rp){ const L1=C(key), sk=i=>'c_'+key+'_'+i, nv=L1.map((c,i)=>i).filter(i=>!said[sk(i)]), pool=nv.length?nv:L1.map((c,i)=>i); let b=pool[0]; for(const i of pool) if((+L1[i].heat||0)>(+L1[b].heat||0)) b=i; said[sk(b)]=1;   /* 아직 하지 않은 말 가운데 가장 뜨거운 것 */
      mode='cho'; chosen=[b]; cf=0; pick(b); return; }
    mode='cho'; snd('jyTalk'); const L=C(key),el=$('jy-cho'); $('jy-tp').hidden=true; for(const id of ['jy-hud','jy-hint','jy-line','jy-bub','jy-think','jy-thk','jy-iedge']) $(id).hidden=true; hintK='-';
    const v=V(); v.classList.add('cine','choing'); cut.at='pair'; cut.z=2; camTo('pair');
    /* 가로 화면: 선택지는 두 사람의 반대편에 붙인다 */
    const port=v.classList.contains('port'),pr=(ulX()+yoX())/2-camT>VW*.55; el.classList.toggle('left',!port&&pr); cut.fxp=port?.5:pr?.7:.3;
    const ord=L.map((c,i)=>i); for(let i=ord.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); const t=ord[i]; ord[i]=ord[j]; ord[j]=t; } chosen=ord; cf=0;
    el.innerHTML=UI.h`<div class="jy-ch"><canvas class="jy-bust" width="80" height="80" aria-hidden="true"></canvas><p>${(G&&G.boss!=='yor'&&JY.BOSS[G.boss]?JY.BOSS[G.boss].name:'요르')+'에게 — 무슨 말을 할까'}</p></div>${ord.map((i,d)=>h`<button type="button" data-jy="say" data-i="${String(i)}"><kbd>${String(d+1)}</kbd><span>${L[i].t}</span></button>`)}`;
    el.hidden=false; bustTo(el.querySelector('canvas'),G&&G.boss!=='yor'?G.boss:'yor',0); choFocus(0);
    /* 개발 자동: 가장 뜨거운 말을 고른다 */
    if(autoOn) setTimeout(()=>{ if(mode==='cho'&&!choCb&&G&&G.cho&&!paused){ let b=0; L.forEach((c,i)=>{ if((+c.heat||0)>(+L[b].heat||0)) b=i; }); pick(b); } },400); };
  const choFocus=d=>{ const bs=[...$('jy-cho').querySelectorAll('button')]; if(!bs.length) return; cf=(d+bs.length)%bs.length; bs.forEach((b,i)=>b.classList.toggle('fo',i===cf)); try{ bs[cf].focus({preventScroll:true}); }catch(e){} };
  const pick=i=>{ if(mode==='cho'&&choCb&&!paused){ choDone(i); return; } if(mode!=='cho'||!G||!G.cho||paused) return; const c=C(G.cho)[i]; if(!c) return; if(!JY.say(G,i)) return; $('jy-cho').hidden=true; $('jy-cho').classList.remove('peak'); V().classList.remove('choing'); onEv();
    /* 절정의 말(원작 한 줄): 화면이 멎고 검에서 빛이 번진다 · 음악이 부푼다 · 카메라가 울란에게 다가간다 */
    if(c.peak&&!rp){ mark({cut:'light',c:'ember',at:'ulan',a:.6,in:.12,hold:.7,out:1.8,r:70,rays:1}); mark({cut:'music',k:'swell',t:4}); kick(3,.45,0,1); vib(.6,.6,300); stopF(6,1.4,.35); cut.flash=Math.max(cut.flash||0,rm()?.3:.5); cut.flashC=LTC.ember[1]; if(c.reply&&c.reply.length) mark({cut:'cam',at:'ulan',z:3,t:1.4}); }
    if(!(c.reply&&c.reply.length)){ V().classList.remove('cine'); mode='fight'; cut.z=1; cut.at=''; last=0; hintK='-'; say([{s:'울란',t:c.t}],'call'); hud(); return; }
    if(!(+c.heat>0)) droopV=1.6;
    if(!c.peak&&!rp){ /* 보통 부르기: 줄은 아래 자막으로 흐르고 싸움은 이어진다 · 칼빛이 확 번진다 */ V().classList.remove('cine'); mode='fight'; cut.z=1; cut.at=''; last=0; hintK='-'; snd('jyHeat'); stopF(3); kick(1.2,.2,0,1); vib(.25,.35,120);
      mark({cut:'light',c:'ember',at:'ulan',a:.4,in:.06,hold:.2,out:.9,r:60}); for(let i=0;i<14;i++) part(G.u.x+G.u.face*12,FL-24,(R()-.5)*30,-20-R()*40,.7,R()<.5?'#ffd27a':'#ff7a3a',2); say(c.reply,'call'); hud(); return; }
    play(c.reply,{lb:true,talk:1,noSkip:1,auto:1,then:()=>{ mode='fight'; cut.z=1; cut.at=''; last=0; hintK='-'; hud(); }}); };

  const fsc=()=>SC&&SC.sc&&SC.sc.k==='fight'?SC.sc:null;
  const begin=(retry,o)=>{ o=o||{}; M.tries++; save(); const seed=(o.seed!=null?o.seed:Math.floor(R()*4294967296))>>>0,b0=o.burn0!=null?o.burn0:retry&&lastBurn>=N.burn.half?lastBurn:0,as=o.assist!==undefined?o.assist:assist(),op={retry:retry?1:0};
    if(b0) op.burn0=b0; if(as) op.assist=as;
    /* 이야기 안의 전투: 보스 · 앞 장에서 끊긴 곳 · 이어 온 잔열 · 상한 · 잔불 */
    const f=o.rp?null:fsc(); if(o.boss) op.boss=o.boss; else if(f) op.boss=f.boss;
    if(f&&S){ if(S.body.length) op.body=S.body.slice(); if(f.carry) op.heat0=S.heat; if(f.cap) op.cap=f.cap; if(S.ember) op.ember=1; if(f.story) op.story=1; }
    if(o.op) Object.assign(op,o.op);
    errReset(); G=JY.newFight(seed,op); lastG=G; if(devPatch.length&&devOn()&&G.n) for(const [p,v] of devPatch) setPath(G.n,p,v);
    if(CS) csDrop(); prev=null; acc=0; last=0; FX=[]; hs=0; slowT=0; holdT=0; said={}; droopV=0; lastHeat=G.heat; rp=o.rp||null; cueT=0;
    Object.assign(cut,{thr:1,prayer:1,dark:.25,big:0,ulan:1,ember:0,snap:0,smile:0,gone:0,fadeY:null,burnY:0,yor:1,fade:0,flash:0,z:1,at:'',tint:'',age:0,ageGo:0,alone:0,kb:0,push:0,pf:now-9,broken:0,tipF:null}); if(S&&isCave(bgId)) cut.tint=CAVEV[bgId]||'';
    const bcam=BOSSD[G.boss]&&BOSSD[G.boss].cam, ct=clamp((bcam?bcam(G):(G.u.x+G.y.x)/2)-VW/2,0,N.W-VW); camT=ct; if(!o.ease) camX=ct; camYT=0;
    lineQ=[]; bubQ=[]; lineT=bubT=0; hintK='-'; winT=downT=0; ['jy-line','jy-bub','jy-think','jy-thk','jy-card','jy-cho','jy-iedge'].forEach(id=>{ $(id).hidden=true; }); cardK=''; V().classList.remove('carding','endc');
    const BB=JY.BOSS[G.boss]||{}; $('jy-hud').hidden=false; mode='fight'; paused=false; V().classList.add('fight'); V().classList.remove('choing','scn'); padSet(BOSSD[G.boss]&&BOSSD[G.boss].pad||FPAD); musicTo(BB.music||'jyfight',1); relabel(); hud();
    if(!retry&&!o.noTitle){ const el=$('jy-bt'); el.querySelector('b').textContent=BB.name||''; el.hidden=false; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); btT=2.2; } };
  const toFight=retry=>{ if(retry){ begin(1,{burn0:0}); return; } Object.assign(cut,{thr:1,prayer:1,dark:.25,ember:1,ux:N.u.x0,uxT:N.u.x0,big:0,pf:now-9,broken:0,z:1,at:'',tint:'',fade:0,gone:0,smile:0,snap:0,fadeY:null,burnY:0,yor:1}); G=null;
    const f=fsc(); play(T(f?f.pre||'':'fight_start'),{then:()=>{ save(); begin(0,{ease:1}); }}); };
  /* 한 걸음의 입력: {l, r 누르고 있음 · atkP, rollP, talkP 새로 누름}. 셈이 걸음마다 6비트로 적어 둔다(JY.record) */
  const step=dt=>{ if((mode!=='fight')||paused||!G) return;
    if(cueT>0) cueT-=dt; if(hs>0){ hs-=dt; return; } let k2=(GSV[M.o.gs]||1)*(rp?rp.sp:1); if(slowT>0){ slowT-=dt; k2*=slowK; }
    acc+=dt*k2; let n=0; const ax=pad.ax,t0=performance.now(),cap=rp?Math.max(5,Math.ceil(rp.sp*3)):5;
    while(!G.done&&acc>=1/60-1e-7&&n++<cap){ acc-=1/60; prev={ux:G.u.x,yx:G.y.x,ar:new Map(G.arrows.map(a=>[a,a.x]))};
      if(rp){ const m=rp.M[rp.i]; if(m==null){ rp=null; continue; } if(rp.w?((m&2048)&&m<4096):((m&32)&&m<64)){ break; } rp.i++; JY.step(G,1/60,m); }
      else if(autoOn){ JY.step(G,1/60,autoFI(G)); inp.atk=inp.roll=inp.talk=inp.act=inp.grd=0; }
      else if(JY.BOSS[G.boss]&&JY.BOSS[G.boss].step){ const I=readInp(); I.act=!!(keys.act||inp.hact||pad.hact||I.hact); JY.step(G,1/60,I); inp.atk=inp.roll=inp.talk=inp.act=inp.grd=0; }
      else { const l=keys.l||inp.l||tl.l||pad.l||ax<-.35, r=keys.r||inp.r||tl.r||pad.r||ax>.35; tl.l=tl.r=0;
        JY.step(G,1/60,{l:!!l,r:!!r,atkP:!!inp.atk,rollP:!!inp.roll,talkP:!!inp.talk,grdP:!!inp.grd,grd:!!(keys.grd||inp.hgrd||tl.hgrd||pad.hgrd||inp.grd)}); inp.atk=inp.roll=inp.talk=inp.grd=0; tl.hgrd=0; }
      perf.steps++; onEv(); if(mode!=='fight'||hs>0) break; }
    perf.stepMs=perf.stepMs*.9+(performance.now()-t0)*.1;
    if(n>cap) acc=0; hud();
    if(rp&&mode==='cho'&&G.cho){ const m=rp.M[rp.i]; if(m!=null&&(rp.w?((m&2048)&&m<4096):((m&32)&&m<64))){ rp.i++; const i=rp.w?m-2048:m&31; setTimeout(()=>pick(i),300/rp.sp); } }
    if(G.done&&mode==='fight'){ if(G.win){ winT+=dt; if(winT>.7) won(); } else { downT+=dt; if(downT>1.1) downed(); } } };
  /* 장면(SCENES[k]) 걸음: 1/60초씩 · 게임 속도 · 히트스톱은 전투와 같다 */
  const readInp=()=>{ const ax=pad.ax,ay=pad.ay2||0, o={l:!!(keys.l||inp.l||tl.l||pad.l||ax<-.35),r:!!(keys.r||inp.r||tl.r||pad.r||ax>.35),u:!!(keys.u||inp.u||tl.u||pad.u||ay<-.5),d:!!(keys.d||inp.d||tl.d||pad.d||ay>.5),
      atk:!!(keys.atk||inp.hatk||tl.hatk||pad.hatk),roll:!!(keys.roll||inp.hroll||tl.hroll||pad.hroll),talk:!!(keys.talk||inp.htalk||tl.htalk),atkP:!!inp.atk,rollP:!!inp.roll,talkP:!!inp.talk,actP:!!inp.act,hact:!!tl.hact,
      grdP:!!inp.grd,grd:!!(keys.grd||inp.hgrd||tl.hgrd||pad.hgrd||inp.grd)};
    for(const k in tl) tl[k]=0; return o; };
  const stepScene=dt=>{ if(mode!=='scene'||paused||!SCN) return; if(hs>0){ hs-=dt; return; } let k2=GSV[M.o.gs]||1; if(slowT>0){ slowT-=dt; k2*=slowK; }
    acc+=dt*k2; let n=0; const cur=SCN, t0=performance.now();
    while(acc>=1/60-1e-7&&n++<5){ acc-=1/60; let I=null; if(autoOn&&typeof cur.def.bot==='function'){ try{ I=cur.def.bot(); }catch(e){ later(e); } } if(!I) I=readInp(); inp.atk=inp.roll=inp.talk=inp.act=inp.grd=0;
      try{ cur.def.step(1/60,I,kit); }catch(e){ later(e); } perf.steps++; if(SCN!==cur||mode!=='scene'||hs>0) break; }
    perf.stepMs=perf.stepMs*.9+(performance.now()-t0)*.1; if(n>5) acc=0;
    if(SCN===cur&&typeof cur.def.hud==='function'){ const el=$('jy-shud'); try{ cur.def.hud(el); el.hidden=!el.childNodes.length; }catch(e){ later(e); } } };
  const downed=()=>{ mode='down'; downs++; lastBurn=G.burn; $('jy-tp').hidden=true; $('jy-thk').hidden=true;
    if(downs>1||rp){ card('down'); return; }
    play(T(JY.lk(G,'down')),{then:()=>{ mode='down'; card('down'); }}); };
  const won=()=>{ mode='win'; const t=G.t; if(!rp&&G.boss==='yor'){ M.clear++; M.stars=1; if(!M.best||t<M.best) M.best=Math.round(t); save(); } rp=null; $('jy-hud').hidden=true; $('jy-tp').hidden=true; $('jy-line').hidden=true; $('jy-thk').hidden=true; $('jy-bub').hidden=true; lineQ=[]; bubQ=[];
    endScene(); };
  const endScene=()=>{ const f=fsc(), yor=!G||G.boss==='yor', wk=f?f.win||'':'win';
    let L=T(wk).slice(); if(yor&&wk==='win'){ if(G&&!G.u.arm){ const a=T('win_arm'); if(a.length){ let j=-1; L.forEach((l,i)=>{ if(l&&l.t) j=i; }); if(j>=0) L[j]=a[0]; } }
      let j=-1; L.forEach((l,i)=>{ if(l&&l.t) j=i; }); if(j>=0) L.splice(j,0,{cut:'_alone'}); }
    /* 이야기 안: 이긴 결과를 흐름에 넘긴다(끊긴 곳 · 잔열 · 이긴 보스 깃발) */
    if(f&&S&&!rp){ const g=G, rr=JY.MODE.fight.result(g), fl={['won_'+g.boss]:1}; for(const p of rr.lost||[]) fl[g.boss+'_'+p]=1; const res=Object.assign({r:'win'},rr,{flag:fl}); if(!L.length){ sceneDone(res); return; } play(L,{then:()=>sceneDone(res)}); return; }
    play(L,{then:()=>play(T('next'),{stopAt:'card',then:rest=>{ mode='end'; card('end',rest); }})}); };

  /* ── 이야기 흐름 ── 장면마다 JY.story.at(S) → enter(종류별) → sceneDone(res) → JY.story.apply · next → run() */
  const scKey=a=>a?a.c+'.'+a.s:'';
  const farMax=(a,b)=>!b||a.c>b.c||(a.c===b.c&&a.s>b.s)?{c:a.c,s:a.s}:b;
  /* 곡: 'none'이면 끈다 · 겹(layers {겹:크기})이 있으면 bgmPlayL로 틀고, 같은 곡이면 겹만 옮긴다 */
  const AU=(fn,...a)=>{ try{ if(typeof window[fn]==='function'&&!auto()) return window[fn](...a); }catch(e){} };
  const musicTo=(id,force,ly)=>{ if(!id) return; if(id==='none'){ if(curMusic){ curMusic=''; mstop(); } return; }
    if(id===curMusic&&!force){ if(ly&&typeof ly==='object') AU('bgmLayers',ly,1.2); return; } curMusic=id;
    if(ly&&typeof ly==='object'&&typeof window.bgmPlayL==='function'&&OPT.bgf!==0) AU('bgmPlayL',id,ly); else music(id); };
  /* 왼쪽 귀: 끊겼으면 왼쪽 소리를 0.2로 · 아니면 1(창을 닫을 때도 1) */
  let earNow=1;
  const earSet=(v,sec)=>{ v=v<1?.2:1; if(v===earNow) return; earNow=v; AU('sndEar',v,sec||.4); };
  const hideFightUi=()=>{ for(const id of ['jy-hud','jy-line','jy-bub','jy-think','jy-thk','jy-tp','jy-cho','jy-iedge','jy-bt','jy-hint']) $(id).hidden=true; hintK='-'; };
  const stopScene=()=>{ const d=SCN&&SCN.def; SCN=null; if(d&&typeof d.exit==='function') try{ d.exit(); }catch(e){ later(e); } const el=$('jy-shud'); el.hidden=true; el.textContent=''; V().classList.remove('scn'); choCb=null; ccT=0; dotsT=0; for(const id of ['jy-ccard','jy-dots','jy-pip']) $(id).hidden=true; pipNow=''; };
  /* 트로피 · 기억 알림: 장면 · 컷 한가운데에 띄우지 않고 쌓아 두었다가 다음 장 카드 아래에 한꺼번에 보인다(이야기 밖 · 제목에서는 바로) */
  let notes=[];
  const noteAdd=(k,t)=>{ if(!t) return; if(!S||mode==='title'){ try{ if(UI.emit) UI.emit('toast',(k==='tro'?'트로피 · ':'기억 · ')+t); }catch(e){} return; } if(!notes.some(n=>n.k===k&&n.t===t)) notes.push({k,t}); };
  const notesFlush=el=>{ const L=notes; notes=[]; if(!el) { if(L.length&&UI.emit) try{ UI.emit('toast',L.map(n=>(n.k==='tro'?'트로피 · ':'기억 · ')+n.t).join('  ')); }catch(e){} return 0; }
    el.innerHTML=UI.h`${L.slice(0,8).map(n=>h`<li class="${n.k}"><small>${n.k==='tro'?'트로피':'기억'}</small>${n.t}</li>`)}`; el.hidden=!L.length; return L.length; };
  const trophy=id=>{ if(typeof id!=='string'||!IDR.test(id)||M.tro.includes(id)) return false; M.tro.push(id); save(); const t=JY.TRO&&JY.TRO[id]; if(t) noteAdd('tro',t.t); return true; };
  /* 조작 안내 띠(인물의 입이 아니라 여기로): 화면 위 가운데 · sec초 뒤 사라진다 · key를 주면 이 기기에서 한 번만 */
  let tipT=0;
  /* 알림이 떠 있는 동안 안내 줄을 숨기는 표시(옛 기기도 되게 :has 대신 class) */
  const tipOn=()=>{ const v=V(), el=$('jy-tip'); if(v&&el) v.classList.toggle('tipon',!el.hidden); };
  const tipShow=(t,sec,key)=>{ if(key){ if(!IDR.test(key)||M.tips.includes(key)) return false; M.tips.push(key); save(); } const el=$('jy-tip'); if(!t){ el.hidden=true; tipT=0; tipOn(); return true; } el.innerHTML=UI.h`${t}`; gdup(el); el.hidden=false; tipOn(); el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); tipT=Math.max(1.5,+sec||4); return true; };
  /* 다음 배경을 미리 굽는다(장 카드 동안 · 처음 그릴 때 멈칫하지 않게) */
  let warmC=null; const warmed={};
  const warmBg=ids=>{ for(const id of ids){ if(!id||warmed[id]||!BG[id]||typeof BG[id].draw!=='function') continue; warmed[id]=1;
      setTimeout(()=>{ try{ if(!warmC){ warmC=document.createElement('canvas'); } warmC.width=VW; warmC.height=VH; const g=warmC.getContext('2d'), old=X; X=g; try{ BG[id].draw(g,dctx(0,1)); if(BG[id].fore) BG[id].fore(g,dctx(0,1)); } finally{ X=old; } }catch(e){} },30); } };
  /* 장면 하나를 연다(장 카드 · 체크포인트 · 배경 · 곡) */
  const run=()=>{ if(!ST||!S) return; errReset(); stopScene(); quiet(); cut.ov=null; if(CS) csDrop(); const a=ST.at(S); if(!a){ storyEnd(); return; } SC=a; M.far=farMax(a,M.far);
    for(const m of S.mem) if(!M.me.includes(m)) M.me.push(m);
    if(ST.isCk(a.sc,a.s)) M[slotK()]=ST.clone(S); save();
    const t=tries[scKey(a)]|0, sc=a.sc, nb=sc.bg||a.ch.bg||'cave';
    if(nb!==bgId){ const wasCave=isCave(bgId); bgId=nb; if(!(wasCave&&isCave(nb))){ camX=camT=0; camY=camYT=0; } if(!isCave(nb)) G=null; }
    if(isCave(bgId)) cut.tint=CAVEV[bgId]||''; camW=Math.max(VW,(BG[bgId]&&+BG[bgId].w)||N.W);
    musicTo(sc.music||a.ch.music,0,sc.layers||null); if(sc.tempo) AU('bgmTempo',+sc.tempo); earSet(S.body.includes('ear')?.2:1);
    if(a.s===0&&!t&&!a.ch.sc.some(x=>x&&x.k==='card'&&x.kind==='chapter')) chapShow(a.ch);
    enter(a,t); };
  /* 굴 배경인가(cave · cave_dark · cave_white · cave_ash: 굴 그림 위에 빛깔만 다르다) */
  const CAVEV={cave:'',cave_dark:'night',cave_white:'white',cave_ash:'ash',b4_yor:'',b4_mira:'',b4_dorn:'',b4_fei:''};   /* b4_…: 4장 무대 넷(PLAY) · 그림이 오면 drawBack이 그것을 그린다 */
  const isCave=id=>Object.prototype.hasOwnProperty.call(CAVEV,id);
  /* 앞부분을 조용히 되짚을 때 건너뛰는 표시(얻는 것 · 소리 · 멈춤) */
  const NOPRE={mem:1,flag:1,dots:1,sfx:1,music:1,beat:1,hold:1};
  /* 컷신 장면의 대본: 잔불이면 key_e · from/to로 자른다 · 요르의 끝 컷신(win)은 끊긴 곳에 따라 줄을 바꾼다. {L 틀 줄, pre 잘라 낸 앞부분} */
  /* 잔불 대본(key_e)은 정말 있을 때만(JY.txt는 없는 열쇠에도 빈 배열을 준다: 그대로 쓰면 잔불에서 _e 없는 컷이 통째로 사라진다) */
  const cutList=sc=>{ let key=String(sc.key||''); const ek=S&&S.ember?JY.txt(key+'_e'):null; if(Array.isArray(ek)&&ek.length) key+='_e'; let L=T(key).slice(), pre=[];
    if(sc.from){ const i=L.findIndex(l=>l&&l.cut===sc.from); if(i>=0){ pre=L.slice(0,i); L=L.slice(i); } }
    if(sc.to){ const j=L.findIndex((l,n)=>n>0&&l&&l.cut===sc.to); if(j>=0) L=L.slice(0,j); }
    if(sc.key==='win'){ const arm=(S&&S.f.yor_arm)||(G&&G.boss==='yor'&&!G.u.arm);
      if(arm){ const a=T('win_arm'); if(a.length){ let j=-1; L.forEach((l,i)=>{ if(l&&l.t) j=i; }); if(j>=0) L[j]=a[0]; } }
      let j=-1; L.forEach((l,i)=>{ if(l&&l.t) j=i; }); if(j>=0) L.splice(j,0,{cut:'_alone'}); }
    return {L,pre}; };
  const cutNext=sc=>{ const L=sc.next?T(sc.next):[]; if(L.length) play(L,{then:()=>sceneDone({r:'next'})}); else sceneDone({r:'next'}); };
  /* 장 카드: 까만 화면에 위 n · 가운데 t · 아래 p. 2.2초 또는 누르면 넘김 */
  const ccard=sc=>{ mode='ccard'; hideFightUi(); const el=$('jy-ccard'); el.querySelector('small').textContent=String(sc.n||''); el.querySelector('b').textContent=String(sc.t||''); el.querySelector('span').textContent=String(sc.p||'');
    const nn=notesFlush(el.querySelector('.jy-cnote'));
    el.hidden=false; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); ccT=autoOn?.6:2.2+Math.min(2,nn*.5); $('jy-chap').hidden=true; chapT=0; snd('jyChapter');
    if(SC&&SC.ch) warmBg(Array.from(new Set(SC.ch.sc.map(x=>x&&x.bg).concat([SC.ch.bg])))); };
  const ccardEnd=()=>{ if(mode!=='ccard') return; ccT=0; $('jy-ccard').hidden=true; sceneDone({r:'next'}); };
  /* 화면 연출 상태를 처음으로(앞 장면의 페이드 · 빛 · 빛깔 · 확대 · 느림이 다음 장면에 남지 않게). fin이면 까만 데서 fin초 동안 밝아진다 */
  const cineReset=(fin,hard)=>{ Object.assign(cut,{fade:0,fadeGo:null,lt:null,flash:0,tint:'',z:1,zc:1,zGo:null,panGo:null,slow:null,at:'',big:0,close:null,ov:null});
    hiJob=null; tk=1; cuLast=false; V().classList.remove('cu'); if(hard) V().classList.remove('lbw','lbo'); if(fin>0){ cut.fade=1; cut.fadeGo={a:1,b:0,t0:rnow,T:fin}; } };
  const enter=(a,t)=>{ const sc=a.sc,k=sc.k; cardHide(); paused=false; rp=null; logShow(false);
    /* 앞 장면의 근접 그림이 새 장면에 남지 않게 한다 */
    cut.close=null; hiJob=null;
    /* 컷신이 아닌 장면(걷기 · 전투 · 크레디트 …)은 앞 컷의 페이드 · 빛을 끌고 오지 않는다(종장 끝의 페이드 아웃이 크레디트를 까맣게 덮던 것) */
    if(k!=='cut'&&k!=='card') cineReset(k==='credits'?1.2:cut.fade>.5?.6:0);
    if(k==='cut'){ mode='cut'; V().classList.remove('fight','choing'); hideFightUi(); const cl=cutList(sc);
      if(!isCave(bgId)){ G=null; Object.assign(cut,{z:1,at:'',tint:'',fade:0,flash:0,big:0}); }
      else if(sc.key==='intro'||sc.from){ G=null; stars=M.stars?starsOf():[]; BEAT.cave(); cut.tint=CAVEV[bgId]||''; for(const l of cl.pre) if(l&&l.cut&&!NOPRE[l.cut]) mark(l,1); cut.fade=0; cut.flash=0; camX=camT; camY=camYT=0; }
      const fin=()=>{ if(!sc.cho||!C(sc.cho).length){ cutNext(sc); return; } const L=C(sc.cho);
        choose(L,{bust:'ulan',then:i=>{ if(S) S.f['cho_'+sc.cho]=i|0; const r=L[i]&&L[i].reply; if(Array.isArray(r)&&r.length) play(r,{then:()=>cutNext(sc)}); else cutNext(sc); }}); };
      play(cl.L,{stopAt:sc.stop,intro:sc.key==='intro',then:fin}); return; }
    if(k==='card'&&sc.kind==='chapter'){ ccard(sc); return; }
    if(k==='card'&&sc.kind==='end'){ mode='end'; hideFightUi(); play(T('end_card'),{then:()=>storyEnd()}); return; }
    if(k==='fight'){ stars=M.stars?starsOf():[]; if(!t&&sc.pre) toFight(0); else begin(t?1:0); return; }
    if(k==='card'){ mode='card'; hideFightUi(); card('scard'); return; }
    if(k==='credits'&&!SCENES.credits){ credits(); return; }
    const def=SCENES[k]; G=null; hideFightUi(); V().classList.remove('fight','choing');
    if(!def||typeof def.enter!=='function'){ mode='card'; card('todo'); return; }
    mode='scene'; SCN={k,def}; V().classList.add('scn'); padSet(Array.isArray(def.pad)?def.pad:[]); acc=0; last=0; hs=0; slowT=0; FX=[];
    const fr=fromNext; fromNext=''; const sub=S.sub&&S.sub.c===a.c&&S.sub.s===a.s?S.sub.d:null;
    try{ def.enter(sc,S,kit,{retry:t>0,tries:t,seed:ST.seedOf(S,t),from:fr,sub}); }catch(e){ later(e); } relabel(); };
  /* 장면이 끝났다: res.r 'down'이면 쓰러짐 카드(다시 = 마지막 체크포인트) · 아니면 결과를 적고 다음 장면 */
  let downInfo=null;
  const sceneDone=res=>{ res=res||{}; if(!S||!SC) return; const a=SC;
    if(res.r==='down'){ mode='down'; downInfo=res; downs++; quiet(); card('down'); return; }
    if(Array.isArray(res.tro)) res.tro.forEach(trophy);
    ST.apply(S,a.sc,res); tries[scKey(a)]=0; if(a.sc.k==='final') finalSaved(); downs=0; ST.next(S); run(); };
  /* 6장을 마쳤을 때: 태운 것(장 선택 · 기억첩의 잿빛) · 남긴 것 · 한 번이라도 탄 것 */
  const finalSaved=()=>{ const own=Object.keys(JY.MEM||{}).filter(id=>JY.MEM[id].get==='own'), hand=Array.from(new Set(S.mem.concat(own)));
    M.ash=S.burned.slice(); M.lb=S.burned.slice(); M.lk=hand.filter(id=>!S.burned.includes(id)); for(const id of S.burned) if(!M.bo.includes(id)) M.bo.push(id); M.ashB=[]; save(); };
  /* 다시: 마지막 체크포인트의 상태로 돌아가 그 장면부터 */
  const retryCk=()=>{ if(!S||!ST){ begin(1); return; } const st=M[slotK()]?ST.san(M[slotK()]):null; if(st) S=st; const a=ST.at(S); tries[scKey(a)]=(tries[scKey(a)]|0)+1; downInfo=null; run(); };
  const newStory=o=>{ o=o||{}; S=ST.newS({ember:o.ember,seed:Math.floor(R()*4294967296)}); tries={}; downs=0; M.seen=1; bgId=''; G=null; run(); };
  const resume=em=>{ const k=em?'ste':'st', st=M[k]?ST.san(M[k]):null; if(!st){ newStory({ember:em}); return; } S=st; tries={}; downs=0; bgId=''; G=null; run(); };
  const gotoCh=(c,s,o)=>{ o=o||{}; cineReset(0,1); S=ST.stateAt(c,s,{mem:M.me,ember:o.ember,from:o.from||''}); S.seed=Math.floor(R()*4294967296)>>>0||1; tries={}; downs=0; bgId=''; G=null; fromNext=o.from||''; run(); };
  const storyEnd=()=>{ notesFlush(null); M.fin++; M.emb=1; M[slotK()]=null; save(); S=null; SC=null; G=null; stopScene(); hideFightUi(); mode='title'; V().classList.remove('fight','scn','cine','cs','reply','carding','endc'); csDrop();
    /* 제목 뒤 그림 · 곡도 처음 열 때와 같게(굴 · 실 · 불씨) */
    bgId='cave'; camW=N.W; FX=[]; BEAT.cave(); cut.thr=1; cut.prayer=1; cut.pf=now-9; cut.ember=1; camX=camT=clamp((P.boss-150)/BP,0,N.W-VW); camY=camYT=0; curMusic=''; musicTo('jycave'); card('title');
    /* 끝 카드를 넘기던 Enter가 제목의 버튼을 바로 누르지 않게 잠깐 막는다 */
    const bs=[...$('jy-card').querySelectorAll('button')]; bs.forEach(b=>{ b.disabled=true; }); setTimeout(()=>bs.forEach(b=>{ b.disabled=false; }),700); };
  /* 크레디트: 배경(kit.bg 'forge'가 있으면 그것) 위로 글이 올라간다. 끝까지 보면 태운 기억이 장 선택에서 돌아온다 */
  let CR=null;
  const credits=()=>{ mode='credits'; hideFightUi(); V().classList.remove('fight','choing'); V().classList.add('cine'); const L=T('credits').filter(l=>l&&l.t);
    const rows=L.map(l=>l.t).concat(['','잔열','',' 만든 사람 ronaldosiuuuuu','이펙트 일부 pixelfx (MIT · Patch · Hugo Duprez)','','에테르']);
    let el=$('jy-cred'); if(!el){ el=document.createElement('div'); el.id='jy-cred'; el.className='jy-cred'; $('jy-view').appendChild(el); }
    el.innerHTML=UI.h`<div class="jy-crl">${rows.map(t=>h`<p>${t}</p>`)}</div>`; el.hidden=false; CR={y:0,el,inner:el.firstChild}; $('jy-cbar').hidden=false; };
  const creditsTick=dt=>{ if(!CR||mode!=='credits') return; const H=CR.el.clientHeight,ih=CR.inner.scrollHeight; CR.y+=dt*(rm()?40:22)*(escHeld||btnHeld||padHeld?6:1);
    CR.inner.style.transform='translateY('+Math.round(H-CR.y)+'px)'; if(CR.y>H+ih) creditsEnd(); };
  const creditsEnd=()=>{ if(!CR) return; CR.el.hidden=true; CR=null; $('jy-cbar').hidden=true; V().classList.remove('cine'); credThaw(); sceneDone({r:'next'}); };

  /* 선택지(장면용): 목록 [{t}]을 섞어 보이고(keep이면 그대로) 고르면 then(원래 차례 i) */
  const choose=(items,o)=>{ o=o||{}; const L=(items||[]).filter(x=>x&&x.t); if(!L.length) return false; choMode=mode==='cho'?choMode:mode; choCb=typeof o.then==='function'?o.then:()=>{}; mode='cho'; snd('jyTalk');
    const el=$('jy-cho'); const v=V(); v.classList.add('cine','choing'); const ord=L.map((c,i)=>i); if(!o.keep) for(let i=ord.length-1;i>0;i--){ const j=Math.floor(R()*(i+1)); const t=ord[i]; ord[i]=ord[j]; ord[j]=t; } chosen=ord; cf=0;
    el.classList.toggle('left',!!o.left);
    el.innerHTML=UI.h`<div class="jy-ch"><canvas class="jy-bust" width="80" height="80" aria-hidden="true"></canvas><p>${o.title||'무슨 말을 할까'}</p></div>${ord.map((i,d)=>h`<button type="button" data-jy="say" data-i="${String(i)}"><kbd>${String(d+1)}</kbd><span>${L[i].t}</span></button>`)}`;
    el.hidden=false; const cv2=el.querySelector('canvas'); if(!bustTo(cv2,o.bust||'',0)) cv2.style.display='none'; choFocus(0);
    if(autoOn) setTimeout(()=>{ if(choCb&&mode==='cho'&&!paused) choDone(chosen[0]); },400); return true; };
  const choDone=i=>{ const cb=choCb; choCb=null; $('jy-cho').hidden=true; V().classList.remove('choing','cine'); mode=choMode||'scene'; last=0; try{ cb(i); }catch(e){ later(e); } };

  /* 터치 버튼: 모든 장면에서 같은 자리 · 같은 뜻(울란의 다섯 동작 + 행동). 왼쪽 엄지 ◀ ▶(위아래가 필요한 장면만 ▲ ▼), 오른쪽 엄지 공격(가장 크게) · 받아내기 · 구르기 · 부르기 · 행동.
     장면이 주는 목록은 「이 장면에서 쓰는 것」만 정한다: 안 쓰는 버튼은 자리에 남아 흐려지고, 몸을 잃어 못 쓰게 된 동작은 금이 가며 꺼진다(lost) · 약해진 동작은 금만 간다(crack).
     옛 장면 목록의 이름은 같은 동작으로 옮긴다(흘리기 · 버티기 · 숙이기 = 받아내기 버튼). 장면이 붙인 이름은 버튼 아래 작은 글로 남긴다 */
  const FPAD=[{k:'l'},{k:'r'},{k:'talk',id:'jy-b-talk'},{k:'roll'},{k:'grd'},{k:'atk'}];
  const DIRS={l:['◀','왼쪽'],r:['▶','오른쪽'],u:['▲','위'],d:['▼','아래']};
  const PADT={atk:'공격',grd:'받아내기',roll:'구르기',talk:'부르기',act:'행동'}, PADR=['act','talk','roll','grd','atk'];
  const GRDN={'흘리기':1,'버티기':1,'숙이기':1};
  let padNow=null, padEn={}, padBuilt=0;
  const padBuild=()=>{ if(padBuilt) return; padBuilt=1; const pl=$('jy-pad').querySelector('.jy-pl'), pr=$('jy-pad').querySelector('.jy-pr');
    pl.innerHTML=UI.h`<button type="button" data-jyb="l" class="jy-dl" aria-label="왼쪽">◀</button><span class="jy-ud"><button type="button" data-jyb="u" class="jy-du" aria-label="위">▲</button><button type="button" data-jyb="d" class="jy-dd" aria-label="아래">▼</button></span><button type="button" data-jyb="r" class="jy-dr" aria-label="오른쪽">▶</button>`;
    pr.innerHTML=UI.h`${PADR.map(k=>h`<button type="button" data-jyb="${k}" class="${'jy-b-'+k+(k==='atk'?' atk':k==='talk'?' talk':'')}" ${k==='talk'?UI.raw('id="jy-b-talk"'):''} aria-label="${PADT[k]}"><b>${PADT[k]}</b><small></small></button>`)}`; };
  /* 몸: 잃은 곳 → 꺼지는 동작(lost) · 금 가는 동작(crack) */
  const bodyLost=()=>{ const L=new Set(S&&Array.isArray(S.body)?S.body:[]); if(G&&G.u) for(const p of ['arm','breath','ear','leg']) if(G.u[p]===0) L.add(p); return L; };
  const chipState=k=>{ const L=bodyLost(); if(k==='roll'&&L.has('leg')) return 'lost'; if(k==='roll'&&L.has('breath')) return 'crack'; if((k==='atk'||k==='grd')&&L.has('arm')) return 'crack'; return ''; };
  const padSet=list=>{ if(list===padNow){ padPaint(); return; } padNow=list; padBuild();
    /* 다시 그리면 눌려 있던 버튼이 사라져 손을 뗀 것이 오지 않는다: 누르고 있던 것을 모두 놓는다(짧게 누른 것은 tl에 남아 다음 걸음이 읽는다) */
    inp.l=inp.r=inp.u=inp.d=inp.hatk=inp.hroll=inp.hact=inp.hgrd=inp.htalk=0;
    const en={}; for(const b of (list||[])){ if(!b||typeof b.k!=='string') continue; const t=typeof b.t==='string'?b.t:''; const k=(GRDN[t]&&(b.k==='act'||b.k==='roll'||b.k==='d'))?'grd':b.k;
      en[k]=t&&t!==PADT[k]&&!DIRS[k]&&!/^[◀▶▲▼]/.test(t)&&!GRDN[t]?t.replace(/\s*[◀▶]\s*/g,''):en[k]||''; }
    padEn=en; padPaint();
    if(dev==='touch'){ const v=V(); if(v){ for(const k of v.querySelectorAll('kbd.jy-g[data-a]')) k.textContent=gl(k.dataset.a); gdup(v); } } };
  const padPaint=()=>{ const pd=$('jy-pad'); if(!pd||!padBuilt) return; const any=Object.keys(padEn).length>0; pd.classList.toggle('none',!any);
    for(const b of pd.querySelectorAll('[data-jyb]')){ const k=b.dataset.jyb, on=k in padEn, st=on?chipState(k):''; b.classList.toggle('off',!on); b.classList.toggle('lost',st==='lost'); b.classList.toggle('crack',st==='crack'); b.disabled=!on||st==='lost';
      if(DIRS[k]&&(k==='u'||k==='d')) b.hidden=!on; const sm=b.querySelector('small'); if(sm){ const t=on?padEn[k]||'':''; if(sm.textContent!==t) sm.textContent=t; } }
    chipsPaint(); };
  /* 키보드 · 패드의 조작 칩(화면 아래 가운데): 같은 다섯 동작 · 같은 상태(꺼짐 · 금) */
  const chipsPaint=()=>{ const el=$('jy-chips'); if(!el) return; const on=Object.keys(padEn).length>0&&(mode==='fight'||mode==='scene')&&dev!=='touch'; el.hidden=!on; if(!on) return;
    const ks=['atk','grd','roll','talk','act'].filter(k=>k!=='act'||k in padEn), sig=ks.map(k=>k+(k in padEn?1:0)+chipState(k)+gl(k)).join('|'); if(el.dataset.sig===sig) return; el.dataset.sig=sig;
    el.innerHTML=UI.h`${ks.map(k=>h`<span class="${'jy-chip'+(k in padEn?'':' off')+(chipState(k)?' '+chipState(k):'')}" data-k="${k}"><kbd>${gl(k)}</kbd>${PADT[k]}</span>`)}`; };

  /* 장면이 쓰는 도구 */
  const kit={
    get VW(){ return VW; }, get VH(){ return VH; }, get scale(){ return sc; }, get FL(){ return FL; }, get now(){ return now; }, get camX(){ return camX; },
    get S(){ return S; }, get sc(){ return SC&&SC.sc; }, get mode(){ return mode; },
    put:(...a)=>put(...a), pt, has, nfr, spr, bust:(c,k,t)=>bustTo(c,k,t), part, blot, glow, hsh, sx, rand:()=>R(), rm,
    cam:{to:x=>{ camT=clamp(x-VW/2,0,Math.max(0,camW-VW)); }, set:x=>{ camT=camX=clamp(x-VW/2,0,Math.max(0,camW-VW)); }, look:(at,z)=>mark({cut:'look',at,z}), y:v=>{ camYT=+v||0; }, bounds:w=>{ camW=Math.max(VW,+w||N.W); }},
    shake:(px,T2,dx,dy)=>kick(px,T2,dx,dy), hitstop:(f,sl,k)=>stopF(f,sl,k), flash:a=>{ cut.flash=Math.max(cut.flash||0,rm()?Math.min(.3,a):a); },
    line:(s,t,o)=>say([Object.assign({s:s||'',t},o||{})],'k'), bubble:t=>say([{s:'이벨',t}],'b'), say:(L,key)=>say(L,key||'k'), quiet:()=>quiet(), ibel:x=>{ ibX=+x||ibX; },
    think:(t,sec)=>{ const el=$('jy-think'); el.textContent=String(t||''); el.hidden=!t; el.classList.remove('play'); void el.offsetWidth; el.classList.add('play'); thinkT=+sec||2.6; },
    hint:x=>{ const el=$('jy-hint'); el.hidden=!x; el.innerHTML=x?UI.h`${x}`:''; gdup(el); },
    choice:(items,o)=>choose(items,o),
    play:(x,o)=>{ o=o||{}; const L=typeof x==='string'?T(x):Array.isArray(x)?x:[]; const back=mode; play(L,{lb:o.lb,stopAt:o.stop,talk:o.talk,then:rest=>{ if(SCN&&back==='scene'){ mode='scene'; V().classList.add('scn'); } else if(back==='fight'&&G&&!G.done&&!SCN){ mode='fight'; V().classList.add('fight'); cut.z=1; cut.at=''; hintK='-'; $('jy-hud').hidden=false; hud(); } last=0; if(typeof o.then==='function') o.then(rest); }}); },
    sfx:(k,a)=>snd(k,a), sfxPan:(k,p)=>sndP(k,p), music:(id,ly)=>musicTo(id,0,ly), mstop:()=>{ curMusic=''; mstop(); },
    layer:(k,lv,sec)=>AU('bgmLayer',k,lv,sec), tempo:bpm=>AU('bgmTempo',bpm), pan:p=>AU('bgmPan',p), tone:v=>AU('bgmTone',v), mcut:(sec,fx,d)=>AU('bgmCut',sec,fx,d), ear:(v,sec)=>earSet(v,sec), duck:(lv,sec)=>duck(lv,sec), vib:(a,b,ms)=>vib(a,b,ms),
    layers:(o,sec)=>{ try{ if(typeof bgmLayers==='function'&&!auto()) bgmLayers(o,sec); }catch(e){} },
    bg:(id,def)=>{ if(typeof id==='string'&&def&&typeof def==='object') BG[id]=def; return BG[id]; },
    beat:(name,fn)=>{ if(typeof name==='string'&&typeof fn==='function') BEATX[name]=fn; },
    at:(name,fn)=>{ if(typeof name==='string'&&typeof fn==='function') ATX[name]=fn; },
    done:res=>sceneDone(Object.assign({r:'win'},res||{})), down:info=>sceneDone(Object.assign({},info||{},{r:'down'})),
    /* 장면 안 체크포인트: d(작은 JSON)를 S.sub에 적고 저장한다. 다시 할 때 enter의 o.sub로 돌아온다 */
    /* 대본의 연출 표시 하나를 장면 코드에서(예: kit.cut({cut:'slow',k:.3,t:1.2}) · kit.cut({cut:'light',c:'ember',at:'ulan'})). 쉴 초를 돌려준다 */
    cut:l=>{ try{ return mark(Object.assign({},l||{}))||0; }catch(e){ later(e); return 0; } }, get rnow(){ return rnow; },
    pips:(n,max)=>pipSet(n,max),
    ck:d=>{ if(!S||!SC) return false; let j=''; try{ j=JSON.stringify(d==null?1:d); }catch(e){ return false; } if(j.length>4000) return false; S.sub={c:SC.c,s:SC.s,d:JSON.parse(j)}; M[slotK()]=ST.clone(S); save(); return true; },
    pad:list=>padSet(Array.isArray(list)?list:[]), trophy, tip:(t,sec,key)=>tipShow(t,sec,key), note:(k,t)=>noteAdd(k==='tro'?'tro':'mem',String(t||'')), glyph:a=>gl(a), gk:a=>gk(a), auto:()=>autoOn, dev:()=>devOn(),
    /* 기억 카드 하나(대본의 {cut:'mem'}과 같다) · 크레디트 장면(UI.jy.scene('credits'))이 끝까지 보였을 때: 지난 판에 태운 기억의 잿빛을 걷는다 */
    mem:(id,vivid)=>memGet(id,vivid), credEnd:()=>credThaw() };
  /* 크레디트를 끝까지 봤다: 잿빛은 다음에 장 선택 · 기억첩을 열 때 차례로 걷힌다(따로 걷힌다) */
  function credThaw(){ if(M.ash.length){ M.ashGone=M.ash.slice(); M.ashB=M.ash.slice(); } M.ash=[]; save(); }

  /* ── 카드(잠김 · 제목 · 장 선택 · 설정 · 보조 · 조작 · 일시정지 · 쓰러짐 · 끝) ── */
  const fsOk=()=>!!(document.fullscreenEnabled&&document.documentElement.requestFullscreen)&&!document.fullscreenElement;
  /* 전체 화면 · 가로: 게임의 화면 방향 도우미(goOri)를 먼저 부르고, 설정이 「자동」이라 아무 일도 없었으면 여기서 전체 화면 · 가로 고정을 해 본다 */
  const goFull=async()=>{ try{ if(typeof goOri==='function') await goOri(); }catch(e){} try{ if(!document.fullscreenElement&&document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen({navigationUI:'hide'}); }catch(e){}
    try{ if(screen.orientation&&screen.orientation.lock&&dev==='touch') await screen.orientation.lock('landscape'); }catch(e){} setTimeout(()=>{ size(); if(cardK) card(cardK); },300); };
  /* 휴대폰은 가로로만 한다: 창을 열 때 전체 화면 · 가로 고정을 걸고, 세로로 들면 안내판을 덮고 일시정지한다(고정을 못 거는 기기 · 아이폰은 안내판만) */
  let landMine=0,landT=0,rotPaused=0;
  /* 휴대폰 · 태블릿인지는 기기로 본다(키보드를 잠깐 눌러도 바뀌지 않는다) */
  const mob=()=>!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
  const landLock=async()=>{ if(!mob()) return; landT=performance.now();
    try{ if(!document.fullscreenElement&&document.documentElement.requestFullscreen){ await document.documentElement.requestFullscreen({navigationUI:'hide'}); landMine=1; } }catch(e){}
    try{ if(screen.orientation&&screen.orientation.lock){ await screen.orientation.lock('landscape'); landMine=landMine||2; } }catch(e){} setTimeout(()=>{ size(); if(cardK&&!rotOn()) card(cardK); },300); };
  const landFree=()=>{ if(!landMine) return; try{ if(screen.orientation&&screen.orientation.unlock) screen.orientation.unlock(); }catch(e){}
    try{ if(landMine===1&&document.fullscreenElement&&!(typeof OPT==='object'&&(OPT.full||OPT.ori))) document.exitFullscreen(); }catch(e){} landMine=0; try{ if(typeof goOri==='function'&&typeof OPT==='object'&&OPT.ori) goOri(); }catch(e){} };
  const rotOn=()=>{ const r=$('jy-rot'); return !!(r&&!r.hidden); };
  const rotChk=()=>{ const v=V(); if(!v||v.hidden) return; let r=$('jy-rot'); const need=mob()&&v.clientHeight>v.clientWidth;
    if(need&&!r){ r=document.createElement('div'); r.id='jy-rot'; r.className='jy-rot'; r.setAttribute('role','dialog'); r.setAttribute('aria-modal','true'); r.hidden=true;
      r.innerHTML=UI.h`<div class="jy-rotc"><div class="jy-roti" aria-hidden="true"></div><b>휴대폰을 가로로 돌려 주세요</b><p>잔열은 가로 화면에서만 플레이할 수 있다.</p><div class="jy-rotb"><button type="button" class="go" data-jy="rot">가로로 고정</button><button type="button" class="ghost" data-jy="close">닫기</button></div></div>`; v.appendChild(r); }
    if(!r) return; if(need===!r.hidden) return; r.hidden=!need;
    if(need){ if(!paused&&!cardK&&['fight','cho','cut','scene','credits'].includes(mode)){ pause(true); rotPaused=1; } }
    else if(rotPaused){ rotPaused=0; } };
  const optRow=(k,lab,list,v)=>h`<button type="button" class="jy-or" data-jy="opt" data-k="${k}"><span>${lab}</span><b>◀ ${list[v]} ▶</b></button>`;
  const ctlH=()=>{ const rows=dev==='touch'?[['이동','◀ ▶'],['공격','공격'],['받아내기 · 버티기','받아내기(톡 · 누르고 있기)'],['구르기','구르기'],['부르기','부르기'],['대사 넘기기','화면 탭 · 다음'],['건너뛰기','건너뛰기 길게']]
      :dev==='kb'?[['이동','← → · A D'],['공격','J · Z'],['받아내기 · 버티기','K · X(누르고 있기)'],['구르기','Space · L'],['부르기','E'],['대사 넘기기','Enter · Space'],['로그 · 자동','L · A'],['건너뛰기','Esc 길게'],['일시정지','Esc · P']]
      :[['이동','왼쪽 스틱 · 십자'],['공격',gl('atk')],['받아내기 · 버티기',gl('grd')],['구르기',gl('roll')],['부르기',gl('talk')],['대사 넘기기',gl('next')],['로그 · 자동',gl('log')+' · '+gl('auto')],['건너뛰기',gl('skip')+' 길게'],['일시정지',gl('pause')]];
    return h`<ul class="jy-ctl">${rows.map(r=>h`<li><span>${r[0]}</span><kbd class="jy-g">${r[1]}</kbd></li>`)}</ul>
      <ul class="jy-how"><li><b>잔열</b>검의 빛이 잔열이다. 화살을 받아내거나 부르면 오른다(때리거나 맞아서는 오르지 않는다). 부르면 울란이 아직 하지 않은 말을 한다</li><li><b>받아내기</b>닿기 직전에 톡 누르면 받아내고(잔열 크게), 누르고 있으면 버틴다(조금 식는다). 식은 검으로는 받아낼 수 없다</li><li><b>약점 태우기</b>이벨이 부른 자리를 달아오른 검으로 벤다</li><li><b>단절</b>실 화살은 구르기로만 피한다. 맞으면 몸이 끊기고 그 동작의 버튼에 금이 간다</li><li><b>절망</b>생각이 끼어들 때 바로 부르기를 누르면 밀어낸다</li></ul>`; };
  /* 장 선택: 지난 판에 태운 기억이 나온 장면은 크레디트를 끝까지 볼 때까지 잿빛 */
  let chSel=0;
  const ashSc=x=>!!(M.ash.length&&x&&[].concat(x.mem||[],x.memOpt||[]).some(m=>M.ash.includes(m)));
  /* 장 목록의 「잿빛」: 장 선택 줄(sel)의 묶인 기억으로 본다(기억은 장면 표가 아니라 대본 · 줍기에서 오므로) */
  const ashOf=c=>{ const ch=(JY.CH||[])[c]; if(!ch) return false; return Array.isArray(ch.sel)&&ch.sel.length?ch.sel.some(ashSc):ch.sc.some(ashSc); };
  /* ── 기억첩 · 유품 · 트로피(제목 메뉴 · 일시정지의 「기억첩」 · 위 탭 셋) ──
     기억첩: 기억 카드 스물다섯(JY.MEM 차례) 5×5 칸. 모은 적 없는 칸은 실루엣 · 지난 판에 태워 아직 크레디트 전이면 잿빛(이름만 · 글은 「재」) ·
       크레디트 뒤 처음 열면 잿빛이 0.12초 간격으로 걷히고(ashB) · 한 번이라도 탄 카드는 테에 그을린 자국(bo). 칸을 고르면 아래(넓으면 옆) 칸에 뒷면 두 줄 · 갈래 · 어디서 · 지난 판에 태움/남김.
     유품: 요르의 활 · 미라의 창 · 도른의 방패 · 대검(크레디트 뒤 「화혼제」) — 그 장면을 지나면 채워진다.
     트로피: 스물셋 · 얻은 것 / 얻지 못한 것은 조건 글(hide는 「숨은 트로피」) */
  const TROO=['t_silver','t_two','t_steps','t_hoe','t_nodraw','t_shoulder','t_sound','t_cart','t_drink','t_wrist','t_snore','t_warm','t_four','t_answer','t_grown','t_forty','t_keep','t_noback','t_match','t_look','t_hwahon','t_ember','t_all'];
  const troIds=()=>{ const T2=JY.TRO||{}; return TROO.filter(id=>T2[id]).concat(Object.keys(T2).filter(id=>!TROO.includes(id))); };
  const memIds=()=>Object.keys(JY.MEM||{});
  /* 이야기 표에서 장면 자리 하나를 찾아, 가장 멀리 간 자리(far)가 그 뒤인가(또는 끝까지 본 적이 있는가) */
  const passed=f=>{ if(M.fin) return true; const C=JY.CH||[], far=M.far; if(!far) return false; for(let c=0;c<C.length;c++){ const j=C[c].sc.findIndex(f); if(j>=0) return far.c>c||(far.c===c&&far.s>j); } return false; };
  const KEEPS=[
    {id:'bow',n:'요르의 활',spr:'prop_bow',t:'실이 풀린 요르가 활을 떨어뜨렸다.',ok:()=>passed(x=>x.k==='fight'&&x.boss==='yor')},
    {id:'spear',n:'미라의 창',spr:'prop_spear',t:'미라는 창을 세워 짚은 채로, 고개를 한 번 끄덕이고 불티가 되었다.',ok:()=>passed(x=>x.k==='fight'&&x.boss==='mira')},
    {id:'shield',n:'도른의 방패',spr:'prop_shield',t:'도른의 방패가 쿵 하고 쓰러졌고, 그 위로 불티가 올라갔다.',ok:()=>passed(x=>x.k==='fight'&&x.boss==='dorn')},
    {id:'gs',n:'대검',n2:'화혼제',spr:'prop_gs',t:'다 크면 이건 너 가져라.',t2:'화혼제.',ok:()=>passed(x=>x.k==='cut'&&x.key==='intro'&&x.from==='plea'),named:()=>!!(M.fin||M.tro.includes('t_hwahon'))}];
  const ownSeen=()=>!!(M.fin||(M.far&&M.far.c>=6));
  const memHave=id=>{ const m=JY.MEM[id]; return !!m&&(M.me.includes(id)||(m.get==='own'&&ownSeen())); };
  const collSum=()=>{ const ids=memIds(); return ids.filter(memHave).length+' / '+ids.length+' · 트로피 '+troIds().filter(id=>M.tro.includes(id)).length+' / '+troIds().length; };
  const KINDN={good:'좋았던 날',held:'삼켜 온 날'};
  const chN=c=>c<0?'처음부터 가진 기억':((JY.CH||[])[c]||{}).n||'';
  const collTabs=k=>h`<div class="jy-ctab" role="tablist">${[['book','기억첩'],['keep','유품'],['tro','트로피']].map(([q,t])=>h`<button type="button" role="tab" class="ghost${q===k?' on':''}" data-jy="ctab" data-k="${q}" aria-selected="${q===k?'true':'false'}">${t}</button>`)}</div>`;
  const collH=k=>{ let body='';
    if(k==='book'){ const ids=memIds(), n=ids.filter(memHave).length;
      body=h`<p class="jy-cs">${'모은 기억 '+n+' / '+ids.length}${M.ash.length?' · 지난 판에 태운 기억은 크레디트를 끝까지 보면 돌아온다':''}</p><div class="jy-cb"><ol class="jy-mg" data-cols="5">${ids.map((id,i)=>{ const m=JY.MEM[id], have=memHave(id), ash=have&&M.ash.includes(id), thaw=!ash&&M.ashB.includes(id), sc2=M.bo.includes(id)&&!ash;
          const cls=(have?'on':'lk')+(ash?' ash':'')+(thaw?' thaw':'')+(sc2?' scorch':'')+(m.kind==='good'?' good':' held');
          return h`<li class="${cls}"><button type="button" data-jy="memc" data-m="${id}" data-g="${String(i)}" aria-label="${have?m.t:'모으지 못한 기억'}"${i===0?UI.raw(' data-main="1"'):''}><canvas width="34" height="46" data-mc="${id}" aria-hidden="true"></canvas></button></li>`; })}</ol>
        <div class="jy-md" id="jy-md" aria-live="polite"></div></div>`; }
    else if(k==='keep'){ body=h`<p class="jy-cs">${'이야기를 지나면 저절로 채워진다'}</p><ol class="jy-kp" data-cols="1">${KEEPS.map((q,i)=>{ const ok=q.ok(), nm=q.named&&q.named()?q.n2:q.n;
        return h`<li class="${ok?'on':'lk'}"><button type="button" data-jy="keepc" data-g="${String(i)}"${i===0?UI.raw(' data-main="1"'):''}><canvas width="56" height="20" data-kp="${q.id}" aria-hidden="true"></canvas><span><b>${ok?nm:'· · ·'}</b><small>${ok?(q.named&&q.named()?q.t2:q.t):'아직 지나지 않은 장면'}</small></span></button></li>`; })}</ol>`; }
    else { const ids=troIds(), got=ids.filter(id=>M.tro.includes(id)).length;
      body=h`<p class="jy-cs">${'얻은 트로피 '+got+' / '+ids.length}</p><ol class="jy-tr" data-cols="1">${ids.map((id,i)=>{ const t=JY.TRO[id], on=M.tro.includes(id);
        return h`<li class="${on?'on':'lk'}"><button type="button" data-jy="troc" data-g="${String(i)}"${i===0?UI.raw(' data-main="1"'):''}><i aria-hidden="true">${on?'✦':'·'}</i><span><b>${on||!t.hide?t.t:'숨은 트로피'}</b><small>${on||!t.hide?t.d:'잔불에서 드러난다'}</small></span></button></li>`; })}</ol>`; }
    return h`<div class="jy-tc jy-coll"><h2>${k==='book'?'기억첩':k==='keep'?'유품':'트로피'}</h2>${collTabs(k)}${body}<div class="jy-btns"><button type="button" class="ghost" data-jy="bk">돌아가기</button></div></div>`; };
  /* 기억 카드 그림: mem_card(0 좋았던 날 · 1 삼켜 온 날) 위 icon 자리에 mem_icon_* · 모으지 못한 칸은 실루엣 */
  const memPaint=(cv,id)=>{ const g=cv.getContext('2d'); g.imageSmoothingEnabled=false; g.clearRect(0,0,cv.width,cv.height); const m=JY.MEM[id]; if(!m) return;
    const card0=spr('mem_card'), ic=spr(m.icon||'mem_icon_'+id.slice(2)), have=memHave(id);
    if(card0){ const f=card0.fr[Math.min(card0.fr.length-1,m.kind==='good'?0:1)].n; g.drawImage(f,0,0); }
    const p=card0&&card0.S.icon?(Array.isArray(card0.S.icon[0])?card0.S.icon[0]:card0.S.icon):[9,7];
    if(ic&&have) g.drawImage(ic.fr[0].n,p[0],p[1]);
    /* 아직 못 모은 기억: 카드는 어둡게 · 그림은 실루엣(더 어두운 한 빛깔)만 */
    if(!have){ g.globalCompositeOperation='source-atop'; g.fillStyle='#2a2131'; g.fillRect(0,0,cv.width,cv.height); g.globalCompositeOperation='source-over';
      if(ic){ const n=ic.fr[0].n, t=document.createElement('canvas'); t.width=n.width; t.height=n.height; const tg=t.getContext('2d'); tg.drawImage(n,0,0); tg.globalCompositeOperation='source-in'; tg.fillStyle='#110b15'; tg.fillRect(0,0,t.width,t.height); g.drawImage(t,p[0],p[1]); } } };
  const memDetail=id=>{ const el=$('jy-md'); if(!el) return; const m=JY.MEM[id]; if(!m){ el.textContent=''; return; } const have=memHave(id), ash=have&&M.ash.includes(id);
    if(!have){ el.innerHTML=UI.h`<b>${'· · ·'}</b><p>${'아직 모으지 못한 기억'}</p>${m.ch>=0?h`<small>${chN(m.ch)+'에서'}</small>`:''}`; return; }
    if(ash){ el.innerHTML=UI.h`<b>${m.t}</b><p class="ash">${'재'}</p><small>${'지난 판에 태웠다 · 크레디트를 끝까지 보면 돌아온다'}</small>`; return; }
    const debt=m.flag&&m.k2&&M.fin, kind=debt?m.k2:m.kind, tx=debt&&Array.isArray(m.txt2)?m.txt2:m.txt||[], last=M.lb.includes(id)?'지난 판에 태웠다':M.lk.includes(id)?'지난 판에 남겼다':'';
    el.innerHTML=UI.h`<b>${m.t}</b><em class="${kind==='good'?'good':'held'}">${KINDN[kind]||''}</em>${tx.map(t=>h`<p>${t}</p>`)}<small>${(m.ch<0?chN(-1):chN(m.ch)+(m.sc?' · '+m.sc:''))+(last?' · '+last:'')+(M.bo.includes(id)?' · 한 번 탔던 기억':'')}</small>`; };
  const collPaint=(el,k)=>{ if(k==='book'){ for(const cv of el.querySelectorAll('canvas[data-mc]')) memPaint(cv,cv.dataset.mc); memDetail(memIds()[0]);
      el.querySelectorAll('li.thaw').forEach((li,i)=>li.style.setProperty('--i',String(i))); if(M.ashB.length){ snd('jyGrey'); M.ashB=[]; save(); } }
    if(k==='keep') for(const cv of el.querySelectorAll('canvas[data-kp]')){ const q=KEEPS.find(x=>x.id===cv.dataset.kp), s=q&&spr(q.spr), g=cv.getContext('2d'); g.imageSmoothingEnabled=false; g.clearRect(0,0,cv.width,cv.height);
      if(s){ const f=s.fr[q.id==='gs'&&q.named()?Math.min(s.fr.length-1,4):0].n; g.drawImage(f,Math.round((cv.width-s.w)/2),Math.round((cv.height-s.h)/2)); if(!q.ok()){ g.globalCompositeOperation='source-atop'; g.fillStyle='#120c16'; g.fillRect(0,0,cv.width,cv.height); g.globalCompositeOperation='source-over'; } } } };
  /* 칸 격자 · 줄 목록 안에서 방향 옮기기(키보드 · 패드): 격자(data-cols)는 좌우 1칸 · 위아래 한 줄, 맨 위 줄에서 위로 가면 탭으로 */
  const gridNav=(dx,dy)=>{ const el=$('jy-card'),a=document.activeElement; if(el.hidden||!a||!el.contains(a)) return false;
    if(a.dataset.jy==='ctab'&&dx){ const ts=[...el.querySelectorAll('[data-jy="ctab"]')],i=ts.indexOf(a); const t=ts[(i+dx+ts.length)%ts.length]; if(t){ t.click(); return true; } }
    if(a.dataset.jy==='ctab'&&dy>0){ const f=el.querySelector('button[data-g]'); if(f){ try{ f.focus(); f.scrollIntoView({block:'nearest'}); }catch(e){} if(f.dataset.m) memDetail(f.dataset.m); return true; } }
    if(a.dataset.g==null) return false; const box=a.closest('[data-cols]'), cols=box?((getComputedStyle(box).gridTemplateColumns||'').split(/\s+/).filter(Boolean).length||+box.dataset.cols||1):1, bs=[...(a.closest('ol')||el).querySelectorAll('button[data-g]')], i=bs.indexOf(a);
    let j=i+dx+dy*cols; if(dy<0&&j<0){ const t=el.querySelector('[data-jy="ctab"].on'); if(t){ try{ t.focus({preventScroll:true}); }catch(e){} return true; } }
    if(dy>0&&j>=bs.length){ const b=el.querySelector('[data-jy="bk"]'); if(b){ try{ b.focus(); }catch(e){} return true; } }
    j=clamp(j,0,bs.length-1); try{ bs[j].focus(); bs[j].scrollIntoView({block:'nearest'}); }catch(e){} if(bs[j].dataset.m) memDetail(bs[j].dataset.m); return true; };
  document.addEventListener('focusin',e=>{ const b=e.target&&e.target.closest?e.target.closest('#jy-card [data-jy="memc"]'):null; if(b) memDetail(b.dataset.m); });
  /* 위 탭 옮기기(Q · E · 패드 LB · RB) */
  const collTab=d=>{ const L=['book','keep','tro'],i=L.indexOf(cardK); if(i<0) return; card(L[(i+d+L.length)%L.length]); const b=$('jy-card').querySelector('[data-jy="ctab"].on'); if(b) try{ b.focus({preventScroll:true}); }catch(e){} };
  /* 뒤로(Esc · 패드 B · 돌아가기)가 한 칸 앞 카드로 가는 카드들 */
  const SUBK=['opts','assist','ctl','chap','chs','book','keep','tro','quit','newc'];
  const card=(k,rest)=>{ const el=$('jy-card'); let html='',cls='';
    if(k==='lock'){ html=h`<div class="jy-tc sm"><small>${'잠김'}</small><h2>잔열</h2><p>${'아직 만드는 중인 모드다. 코드를 넣어야 플레이할 수 있다'}</p><input id="jy-code" class="jy-code" type="text" maxlength="40" autocomplete="off" placeholder="코드" aria-label="코드"><p class="jy-err" id="jy-err" hidden>${'코드가 맞지 않는다'}</p><div class="jy-btns"><button type="button" class="go" data-jy="unlock" data-main="1">확인</button><button type="button" class="ghost" data-jy="close">닫기</button></div></div>`; }
    else if(k==='title'){ cls='title'; if(has('key_title')&&!(cut.close&&cut.close.id==='key_title')) cut.close=cuNew('key_title',null,{});   /* 제목 그림(울란의 뒷모습 · 왼쪽 아래는 제목 자리) */ const tl=T('title')[0], ck=M.st&&ST?ST.at(ST.san(M.st)||{c:-1,s:0}):null;
      html=h`<div class="jy-ttl"><div class="jy-logo"><small>${M.fin?'클리어 '+M.fin+'회':'울란의 이야기'}</small><h1>잔열</h1>${tl?h`<p class="jy-tag">${tl.t}</p>`:''}</div>
        <div class="jy-menu">${ck?h`<button type="button" class="go" data-jy="cont" data-main="1">이어하기<small>${ck.ch.n+' · '+ST.label(ck.sc)}</small></button>`:''}
          ${ck?h`<button type="button" class="ghost" data-jy="newc">${M.seen?'처음부터':'시작하기'}</button>`:h`<button type="button" class="go" data-jy="start" data-main="1">${M.seen?'처음부터':'시작하기'}</button>`}
          ${M.ste&&ST?h`<button type="button" class="ghost" data-jy="contE">잔불 이어하기<small>${(a=>a?a.ch.n+' · '+ST.label(a.sc):'')(ST.at(M.ste))}</small></button>`:''}
          ${M.emb?h`<button type="button" class="ghost" data-jy="ember">잔불<small>${'어려움 · 처음부터'}</small></button>`:''}
          <button type="button" class="ghost" data-jy="chap">장 선택</button><button type="button" class="ghost" data-jy="book">기억첩<small>${collSum()}</small></button><button type="button" class="ghost" data-jy="opts">설정</button>
          ${fsOk()&&dev==='touch'?h`<button type="button" class="ghost" data-jy="full">전체 화면</button>`:''}<button type="button" class="ghost" data-jy="close">닫기</button></div>
        ${M.clear&&M.best?h`<p class="jy-rec">${'요르 전투 최고 기록 '+mmss(M.best)}</p>`:''}</div>`; }
    else if(k==='chap'){ const C=JY.CH||[], far=M.far||{c:0,s:0};
      html=h`<div class="jy-tc"><h2>장 선택</h2><ol class="jy-chs">${C.map((c,i)=>{ const open=i<=far.c, ash=ashOf(i);
        return open?h`<li class="on${ash?' ash':''}"><button type="button" class="ghost" data-jy="chs" data-c="${String(i)}"${i===0?UI.raw(' data-main="1"'):''}><b>${c.n}</b><span>${c.place}</span>${ash?h`<small>${'잿빛'}</small>`:''}</button></li>`
          :h`<li class="lk"><b>${c.n}</b><span>${'· · ·'}</span></li>`; })}</ol><div class="jy-btns"><button type="button" class="ghost" data-jy="bk">돌아가기</button></div></div>`; }
    else if(k==='chs'){ const C=JY.CH||[], c=chSel, ch=C[c], far=M.far||{c:0,s:0}, gone=M.ashGone||[];
      /* 장의 sel 줄(없으면 장면마다 한 줄): 태운 기억에 묶인 줄은 「재가 되었다」로 막는다 · 크레디트 뒤 처음 열면 잿빛이 차례로 걷힌다 */
      const rows=Array.isArray(ch.sel)&&ch.sel.length?ch.sel.map(e=>({t:e.t,s:e.s|0,from:e.from||'',mem:e.mem||[],fin:e.fin})):ch.sel?[]:ch.sc.map((x,j)=>({t:ST.label(x),s:j,from:'',mem:[].concat(x.mem||[]),fin:0}));
      let th=0;
      html=h`<div class="jy-tc"><small>${ch.n}</small><h2>${ch.place}</h2><ol class="jy-scs">${rows.map((e,j)=>{ const open=(c<far.c||e.s<=far.s)&&(!e.fin||M.fin), ash=!!(M.ash.length&&e.mem.some(m=>M.ash.includes(m))), thaw=!ash&&gone.length&&e.mem.some(m=>gone.includes(m));
        const cls=(open?'on':'lk')+(ash?' ash':'')+(thaw?' thaw':''), st=thaw?UI.raw(' style="--i:'+(th++)+'"'):'';
        if(!open) return h`<li class="${cls}"><b>${String(j+1)}</b><span>${e.fin&&!M.fin?'첫 클리어 뒤에 열린다':'· · ·'}</span></li>`;
        if(ash) return h`<li class="${cls}"><b>${String(j+1)}</b><span>${e.t}</span><small>${'재가 되었다'}</small></li>`;
        return h`<li class="${cls}"${st}><button type="button" class="ghost" data-jy="gosc" data-c="${String(c)}" data-s="${String(e.s)}" data-f="${e.from}"${j===0?UI.raw(' data-main="1"'):''}><b>${String(j+1)}</b><span>${e.t}</span></button></li>`; })}</ol>
        <div class="jy-btns">${c===yorAt().c&&M.clear?h`<button type="button" class="ghost" data-jy="endrep">요르 · 끝 장면 다시 보기</button>`:''}<button type="button" class="ghost" data-jy="bk">돌아가기</button></div></div>`;
      if(gone.length){ M.ashGone=[]; save(); } }
    else if(k==='book'||k==='keep'||k==='tro'){ cls='coll'; html=collH(k); }
    else if(k==='scard'){ cls='band'; const x=SC&&SC.sc||{}; html=h`<div class="jy-tc"><h2>${x.t||''}</h2>${x.s?h`<p>${x.s}</p>`:''}<div class="jy-btns"><button type="button" class="go" data-jy="scnext" data-main="1">계속 ${gk('ok')}</button></div></div>`; }
    else if(k==='todo'){ cls='band'; const x=SC&&SC.sc||{}; html=h`<div class="jy-tc sm"><small>${SC?SC.ch.n+' · '+ST.label(x):''}</small><h2>${'이 장면은 준비 중이다'}</h2><p>${'만드는 중인 장면이라 지금은 건너뛴다'}</p><div class="jy-btns"><button type="button" class="go" data-jy="scnext" data-main="1">넘어가기</button><button type="button" class="ghost" data-jy="close">나가기</button></div></div>`; }
    else if(k==='opts'){ const o=M.o; html=h`<div class="jy-tc sm"><h2>설정</h2><div class="jy-ol">${['sp','au','fs','bg','vib','sh'].map(q=>optRow(q,OPTL[q],OPTN[q],o[q]))}
        <button type="button" class="jy-or" data-jy="assist"><span>보조 모드</span><b>${asOn()?'켬':'끔'} ▶</b></button>${fsOk()?h`<button type="button" class="jy-or" data-jy="full"><span>전체 화면 · 가로</span><b>▶</b></button>`:''}</div>
        <div class="jy-btns"><button type="button" class="go" data-jy="bk" data-main="1">돌아가기</button></div></div>`; }
    else if(k==='assist'){ const a=M.o.as; html=h`<div class="jy-tc sm"><h2>보조 모드</h2><p class="jy-keys">${'불이익은 없다. 끝 카드에 「보조 모드」라고만 적는다 · 게임 속도 말고는 다음 전투부터'}</p><div class="jy-ol">${optRow('gs',OPTL.gs,OPTN.gs,M.o.gs)}${['v','te','tk','de','ear','nd'].map(q=>optRow('as.'+q,ASL[q],ASN[q],a[q]))}</div>
        <div class="jy-btns"><button type="button" class="go" data-jy="bk" data-main="1">돌아가기</button></div></div>`; }
    else if(k==='ctl'){ html=h`<div class="jy-tc"><h2>조작</h2>${ctlH()}<div class="jy-btns"><button type="button" class="go" data-jy="bk" data-main="1">돌아가기</button></div></div>`; }
    else if(k==='down'&&mode==='down'&&!G&&downInfo){ cls='band'; const d=downInfo;
      html=h`<div class="jy-tc sm"><h2>${d.title||'쓰러졌다'}</h2>${d.line?h`<p class="jy-tag">${d.line}</p>`:''}${d.note?h`<p>${d.note}</p>`:''}<p>${'마지막 체크포인트에서 다시 한다'}</p>
        <div class="jy-btns"><button type="button" class="go" data-jy="retry" data-main="1">다시 ${gk('retry')}</button><button type="button" class="ghost" data-jy="close">나가기</button></div></div>`; }
    else if(k==='down'){ cls='band'; const lost=[!G||G.u.arm?'':'왼팔',!G||G.u.ear?'':'왼쪽 귀','다리'].filter(Boolean).join(' · '),p=G?Math.round(100*G.burn/N.burn.max):0,half=G&&G.burn>=N.burn.half;
      const L=T('down'),ll=downs>1&&L.length?L[L.length-1]:null;
      html=h`<div class="jy-tc sm"><h2>쓰러졌다</h2>${ll?h`<p class="jy-tag">${ll.t}</p>`:''}<p>${'끊긴 곳: '+lost+' · 매듭 '+p+'% · '+mmss(G?G.t:0)}</p><p>${half?'끊긴 곳은 돌아오고, 탄 매듭은 절반에서 다시 한다':'끊긴 곳은 돌아온다 · 전투를 처음부터 다시 한다'}</p>
        <div class="jy-btns"><button type="button" class="go" data-jy="retry" data-main="1">다시 ${gk('retry')}</button><button type="button" class="ghost" data-jy="close">나가기</button></div></div>`; }
    else if(k==='end'){ cls='band'; cut.z=1; cut.at=''; camYT=40; const L=(rest||[]).filter(l=>l&&l.t).map(l=>l.t),t0=L[0]||'맛보기 끝',more=L.slice(1);
      html=h`<div class="jy-tc"><small>잔열</small><h2>${t0}</h2>${more.map(t=>h`<p>${t}</p>`)}<p class="jy-rec">${'이번 기록 '+mmss(G?G.t:0)+' · 최고 '+mmss(M.best)+(G&&!G.u.arm?' · 팔 하나를 내주고':'')+(asOn()?' · 보조 모드':'')}</p>
        <div class="jy-btns"><button type="button" class="go" data-jy="close" data-main="1">닫기</button><button type="button" class="ghost" data-jy="fight">전투 다시 하기</button></div></div>`; }
    else if(k==='quit'){ const a=SC; html=h`<div class="jy-tc sm"><h2>잔열을 나갈까?</h2><p>${S&&a?'다시 열면 마지막 체크포인트('+a.ch.n+')부터 이어할 수 있다':'지금 보던 장면은 저장되지 않는다'}</p>
        <div class="jy-btns"><button type="button" class="ghost" data-jy="close">나가기</button><button type="button" class="go" data-jy="bk" data-main="1">돌아가기</button></div></div>`; }
    else if(k==='newc'){ const a=M.st&&ST?ST.at(ST.san(M.st)||{c:-1,s:0}):null; html=h`<div class="jy-tc sm"><h2>처음부터 시작할까?</h2><p>${'지금 이어하기 자리'+(a?'('+a.ch.n+' · '+ST.label(a.sc)+')':'')+'가 사라진다'}</p><p>${'기억첩 · 트로피 · 장 선택은 그대로 남는다'}</p>
        <div class="jy-btns"><button type="button" class="ghost" data-jy="start">처음부터</button><button type="button" class="go" data-jy="bk" data-main="1">돌아가기</button></div></div>`; }
    else if(k==='err'){ cls='band'; html=h`<div class="jy-tc sm"><h2>문제가 생겼다</h2><p>${'장면을 그리는 도중에 오류가 났다. 마지막 체크포인트부터 다시 할 수 있다'}</p>
        <div class="jy-btns"><button type="button" class="go" data-jy="retry" data-main="1">다시</button><button type="button" class="ghost" data-jy="close">나가기</button></div></div>`; }
    else if(k==='pause'){ const f=(mode==='fight'||mode==='cho'||mode==='scene')&&!(mode==='cho'&&!G);
      html=h`<div class="jy-tc sm"><h2>일시정지</h2>${SC?h`<small>${SC.ch.n+' · '+SC.ch.place+' · '+ST.label(SC.sc)}</small>`:''}<div class="jy-menu"><button type="button" class="go" data-jy="resume" data-main="1">계속하기</button>${f?h`<button type="button" class="ghost" data-jy="retry">${SC?'체크포인트부터 다시':'전투 처음부터'}</button>`:''}${SC?h`<button type="button" class="ghost" data-jy="chstart">${'이 장 처음부터'}</button>`:h`<button type="button" class="ghost" data-jy="start">이야기 다시 보기</button>`}
        <button type="button" class="ghost" data-jy="book">기억첩<small>${collSum()}</small></button><button type="button" class="ghost" data-jy="opts">설정</button><button type="button" class="ghost" data-jy="ctl">조작</button>${fsOk()?h`<button type="button" class="ghost" data-jy="full">전체 화면</button>`:''}<button type="button" class="ghost" data-jy="quit">나가기</button></div></div>`; }
    el.className='jy-card '+cls; el.innerHTML=UI.h`${html}`; el.hidden=false; el.dataset.k=k; cardK=k; if(cls==='coll') collPaint(el,k);
    V().classList.toggle('carding',k!=='end'&&k!=='down'&&k!=='scard'&&k!=='todo'); V().classList.toggle('endc',k==='end'||k==='down'); const b=el.querySelector('[data-main]')||el.querySelector('button'); if(b) try{ b.focus({preventScroll:true}); }catch(e){} };
  const sub=k=>{ cardStack.push(cardK); card(k); };
  const back1=()=>{ const k=cardStack.pop()||(paused?'pause':'title'); card(k); };
  const cardHide=()=>{ $('jy-card').hidden=true; cardK=''; cardStack=[]; V().classList.remove('carding','endc'); };
  const refocus=fn=>{ const el=$('jy-card'),fo=[...el.querySelectorAll('button')].indexOf(document.activeElement); fn(); const bs=el.querySelectorAll('button'); if(fo>=0&&bs[fo]) try{ bs[fo].focus({preventScroll:true}); }catch(e){} };
  const optCycle=(k,d)=>{ const sk=String(k).split('.'),isA=sk[0]==='as',f=isA?sk[1]:k,list=isA?ASN[f]:OPTN[f]; if(!list) return; const o=isA?M.o.as:M.o; o[f]=((o[f]|0)+(d||1)+list.length)%list.length; M.o=optOf(M.o); save(); applyOpt(); refocus(()=>card(cardK)); };
  const applyOpt=()=>{ const v=V(); if(!v) return; v.style.setProperty('--jy-fs',['.86','1','1.18'][M.o.fs]); v.dataset.bg=String(M.o.bg); const au=$('jy-auto'); if(au){ au.classList.toggle('on',!!M.o.au); au.setAttribute('aria-pressed',M.o.au?'true':'false'); } };
  const pause=v=>{ if(!['fight','cho','cut','scene','credits','ccard'].includes(mode)||(G&&G.done&&mode==='fight')) return; const want=v==null?!paused:!!v; if(want===paused) return; if(want&&cardK) return; paused=want;
    if(paused){ for(const k in keys) keys[k]=0; inp.l=inp.r=0; holdT=0; skipRing(0); escHeld=btnHeld=padHeld=0; if(logOpen) logShow(false); if(mode==='cho') $('jy-cho').hidden=true; cardStack=[]; card('pause'); }
    else { cardHide(); last=0; padResync(); if(mode==='cho'){ $('jy-cho').hidden=false; choFocus(cf); } } };
  const story=()=>{ cardHide(); paused=false; G=null; rp=null; mode='cut'; V().classList.remove('fight','choing'); music('jycave'); stars=M.stars?starsOf():[]; BEAT.cave(); camX=camT; camY=camYT=0; for(const id of ['jy-hud','jy-line','jy-bub','jy-think','jy-thk','jy-tp','jy-cho','jy-iedge','jy-bt']) $(id).hidden=true;
    chapShow(); play(T('intro'),{intro:1,then:()=>{ M.seen=1; save(); toFight(0); }}); };
  const starsOf=()=>{ const a=[]; let z=977; const r=()=>(z=(z*1103515245+12345)>>>0)/4294967296; for(let i=0;i<26;i++) a.push({x:N.yor.x0+(r()-.5)*120,y:6+Math.floor(r()*30),p:r()*6}); return a; };
  /* 끝 장면 다시 보기: 이긴 판을 하나 꾸며(셈은 돌리지 않는다) 끝 컷신만 튼다 */
  const endReplay=()=>{ cardHide(); paused=false; G=JY.newFight(1,{}); G.win=1; G.done=1; G.knot=1; G.burn=N.burn.max; G.heat=Math.max(G.heat,N.heat.st[1]); G.stage=1; mode='win'; said={win:1}; stars=[]; V().classList.add('fight');
    Object.assign(cut,{thr:1,prayer:1,dark:.25,big:0,ulan:1,ember:0,snap:0,smile:0,gone:0,fadeY:null,burnY:0,yor:1,fade:0,flash:0,z:1,at:'',tint:'',age:0,alone:0,pf:now-9,broken:0,tipF:null}); camX=camT=clamp((G.u.x+G.y.x)/2-VW/2,0,N.W-VW); $('jy-hud').hidden=true; endScene(); };

  /* ── 장면 돌리기 ── */
  const capMs=()=>{ const v=typeof OPT!=='undefined'?+OPT.cap:0; return v===30||v===60?1000/v-2:0; };
  let lastTouch=0, padIdle=false, lastMode='';
  /* 컷 · 선택지 · 일시정지에서 전투 · 장면으로 돌아올 때 아직 누르고 있는 터치 버튼(.dn)을 다시 입력으로 읽는다(터치에는 자동 반복이 없다) */
  const padResync=()=>{ const v=V(); if(!v) return; for(const b of v.querySelectorAll('#jy-pad [data-jyb].dn')){ const k=b.dataset.jyb; if(DIRS[k]) inp[k]=1; if(k==='atk') inp.hatk=1; if(k==='roll') inp.hroll=1; if(k==='act') inp.hact=1; if(k==='grd') inp.hgrd=1; } };
  const loop=ts=>{ raf=0; const v=V(); if(!v||v.hidden) return; raf=requestAnimationFrame(loop); if(!last){ last=ts; ft=ts; return; } { const cm=capMs(); if(cm&&ts-ft<cm) return; ft=ts; }
    const dt=Math.min(.1,(ts-last)/1000); last=ts; perf.fr++; if(ts-perf.t0>=1000){ perf.fps=Math.round(perf.fr*1000/Math.max(1,ts-perf.t0)); perf.fr=0; perf.t0=ts; }
    try{ gpad(); }catch(e){ later(e); }
    if(shT>0){ shT-=dt; if(shT<=0) $('jy-sh').hidden=true; }
    if(paused||logOpen) return; rnow+=dt; rdt=dt; tk=1; if(cut.slow){ const s2=cut.slow,e=(rnow-s2.t0)/s2.T; if(e>=1) cut.slow=null; else tk=e<.7?s2.k:s2.k+(1-s2.k)*((e-.7)/.3); }
    now+=hs>0&&(mode==='fight'||mode==='scene')?0:dt*tk;   /* 히트스톱 동안은 그림 시간도 멈춘다(멈춘 자세 · 흔들림은 따로 줄어든다) */
    try{ if(CS&&!CS.noSkip&&(escHeld||btnHeld||padHeld)){ holdT+=dt; skipRing(Math.min(1,holdT/.8)); if(holdT>=.8){ holdT=0; escHeld=btnHeld=padHeld=0; skipRing(0); skip(); } }
      step(dt); stepScene(dt); creditsTick(dt); if(mode==='cut') typed(); if(S&&mode!=='title') S.t+=dt;
      if(cut.thrGo&&cut.thr<1) cut.thr=Math.min(1,cut.thr+dt*.6);
      if(cut.uxT!=null&&cut.ux!==cut.uxT){ const d=cut.uxT-cut.ux; cut.ux=Math.abs(d)<.5?cut.uxT:cut.ux+Math.sign(d)*Math.min(Math.abs(d),dt*70); }
      if(cut.kb>0) cut.kb-=dt; if(cut.push>0) cut.push=Math.max(0,cut.push-dt*20); if(droopV>0) droopV-=dt;
      if(cut.ageGo&&cut.age<1) cut.age=Math.min(1,cut.age+dt);
      if(cut.fadeGo){ const f=cut.fadeGo,k=clamp((rnow-f.t0)/f.T,0,1); cut.fade=f.a+(f.b-f.a)*k; if(k>=1) cut.fadeGo=null; }
      if(tipT>0){ tipT-=dt; if(tipT<=0){ $('jy-tip').hidden=true; tipOn(); } }
      if(cut.burnY){ cut.fadeY=Math.max(0,(cut.fadeY==null?1:cut.fadeY)-dt*.5); if(G&&R()<.9){ for(let i=0;i<3;i++) part(G.y.x+(R()-.5)*14,FL-R()*40,(R()-.5)*10,-24-R()*30,3+R()*2,R()<.5?'#ff7a3a':'#ffb060',2); } if(cut.fadeY<=0&&!cut.gone){ cut.gone=1; for(let i=0;i<26;i++) stars.push({x:(G?G.y.x:200)+(R()-.5)*120,y:6+Math.floor(R()*30),p:R()*6}); } }
      /* PLAY: 전투는 둘이 가까우면 2배로 당겨 잡는다(인물이 화면 높이의 1/10보다 크게) · 멀어지면 1배 · 판 밖에서는 놓는다 */
      { const fm=G&&(mode==='fight'||mode==='down'), st=$('jy-stage'), small=!!st;   /* 넓은 화면도 인물이 작아(1280×800에서 화면 높이의 1/13) 같은 규칙을 쓴다 */
        if(fm){ const d=Math.abs(G.u.x-G.y.x), cx=BOSSD[G.boss]&&BOSSD[G.boss].cam?BOSSD[G.boss].cam(G):(G.u.x+G.y.x)/2, cur=cut.fz||1;
          fightCx=cx; const want=!small||mode==='down'?1:cur>1?(d>VW*.5-16?1:2):(d<VW*.5-44?2:1);
          if(want!==cur&&(cut.z<=1||cut.at==='fight')){ cut.fz=want; cut.at='fight'; cut.zGo={a:cut.zc||cur,b:want,t0:rnow,T:rm()?.01:.45}; cut.z=want; cut.fxp=0; } }
        else if(cut.fz){ if(cut.at==='fight'){ cut.z=1; cut.zc=1; cut.zGo=null; cut.at=''; } cut.fz=0; } }
      if(G&&(mode==='fight'||mode==='down')&&(cut.z<=1||cut.at==='fight')) camT=clamp((BOSSD[G.boss]&&BOSSD[G.boss].cam?BOSSD[G.boss].cam(G):(G.u.x+G.y.x)/2)-VW/2+(G.y.st==='draw'?12*G.y.face:0),0,N.W-VW);
      if(cut.zGo){ const g=cut.zGo,k=clamp((rnow-g.t0)/g.T,0,1),e=k*k*(3-2*k); cut.zc=g.a+(g.b-g.a)*e; if(k>=1){ cut.zGo=null; cut.zc=g.b; } }
      camT=clamp(camT,0,Math.max(0,camW-VW)); if(cut.panGo){ const g=cut.panGo,k=clamp((rnow-g.t0)/g.T,0,1),e=k*k*(3-2*k); camX=g.a+(g.b-g.a)*e; camT=k>=1?g.b:camT; if(k>=1) cut.panGo=null; } else camX+=(camT-camX)*(1-Math.exp(-4*dt)); camY+=(camYT-camY)*(1-Math.exp(-dt*(rm()?6:1.2)));   /* 화면 빠르기와 상관없이 같은 따라가기 */
      /* 이벨: 전투 중에는 카메라 왼쪽 자리를 따라온다(그림만 · 셈과 상관없다) */
      { let t=P.ibel; if(G&&mode!=='title'){ const ux=G.u.x,toY=G.y.x>=ux?1:-1; t=camX+Math.max(14,VW*.07); if(Math.abs(t-ux)<50||Math.abs(t-G.y.x)<50) t=ux-60*toY;   /* 둘과 겹치지 않게: 울란 뒤 60(요르 반대쪽) */ t=clamp(t,camX+8,camX+VW-8); } if(G||!SCN) ibX+=(t-ibX)*Math.min(1,dt*3); if(!G&&!SCN&&bgId==='cave') ibX=P.ibel; }
      if((G||SCN)&&(mode!=='cut'||(CS&&CS.noSkip))) lineTick(dt);
      if(chapT>0){ chapT-=dt; if(chapT<=0) $('jy-chap').hidden=true; } if(memT>0){ memT-=dt; if(memT<=0) $('jy-memc').hidden=true; } if(dotsT>0){ dotsT-=dt; if(dotsT<=0) $('jy-dots').hidden=true; }
      if(ccT>0){ ccT-=dt; if(ccT<=0&&mode==='ccard') ccardEnd(); } if(btT>0){ btT-=dt; if(btT<=0) $('jy-bt').hidden=true; }
      if(v.classList.contains('touch')){ const idle=mode==='fight'&&performance.now()-lastTouch>3000&&!v.classList.contains('port'); if(idle!==padIdle){ padIdle=idle; $('jy-pad').classList.toggle('idle',idle); } }
      if(mode!==lastMode){ if((mode==='fight'||mode==='scene')&&!paused) padResync(); lastMode=mode; padPaint(); }
      { const pz=$('jy-pz'),on=(mode==='scene'||mode==='credits'||mode==='ccard')&&!paused&&!cardK; if(pz.hidden===on) pz.hidden=!on; }
      const al=(mode==='fight'&&G&&!G.done)||(mode==='scene'&&SCN)?clamp(acc*60,0,1):1; draw(dt*tk,al); }catch(e){ later(e); } };

  /* ── 조작 ── */
  const relabel=()=>{ const tk=$('jy-tpk'); if(tk) tk.textContent=gl('talk'); padPaint(); const sk=$('jy-subk'); if(sk) sk.textContent=gl('next'); hintK='-'; if(G&&mode==='fight') hud(); applyOpt();
    /* 카드는 다시 그리지 않고(누르는 도중에 버튼이 바뀌면 누름이 사라진다) 버튼 표시 글자만 바꾼다 */
    const v=V(); if(v){ for(const k of v.querySelectorAll('kbd.jy-g[data-a]')) k.textContent=gl(k.dataset.a); gdup(v); } };
  const setDev=d=>{ if(d===dev) return; dev=d; const v=V(); if(v){ v.dataset.dev=d; if(d==='touch') v.classList.add('touch'); } relabel(); };
  const ours=()=>{ const v=V(); if(!v||v.hidden) return false; try{ const t=UI.reg&&UI.reg.top?UI.reg.top():''; if(t&&t!=='jyv') return false; }catch(e){} return true; };
  const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};
  /* 장면에서만: 위아래 · 누르고 있는 공격 · 구르기(KH는 누름도 함께 넘긴다) */
  /* 울란의 다섯 동작은 모든 장면에서 같은 키다: J · Z 공격 · K · X 받아내기(누르고 있으면 버티기) · Space · L · Shift 구르기 · E 부르기 · F · Enter 행동 */
  const KS={ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d',KeyJ:'atk',KeyZ:'atk',KeyK:'grd',KeyX:'grd',Space:'roll',KeyL:'roll',ShiftLeft:'roll',ShiftRight:'roll'}, KH={KeyJ:1,KeyZ:1,KeyK:1,KeyX:1,Space:1,KeyL:1,ShiftLeft:1,ShiftRight:1};
  const KP={atk:'atk',grd:'grd',roll:'roll'};
  const cardNav=d=>{ const el=$('jy-card'); if(el.hidden) return false; const bs=[...el.querySelectorAll('button:not([disabled]),input')]; if(!bs.length) return false; let i=bs.indexOf(document.activeElement); i=i<0?0:(i+d+bs.length)%bs.length; try{ bs[i].focus({preventScroll:true}); }catch(e){} return true; };
  const toggleAuto=()=>{ M.o.au=M.o.au?0:1; save(); applyOpt(); if(CS) CS.doneAt=rnow; };
  document.addEventListener('keydown',e=>{ if(!ours()||e.ctrlKey||e.metaKey||e.altKey) return; const c=e.code,a=document.activeElement,tg=a&&a.tagName; if(c!=='Escape') setDev('kb');
    if(a&&a.id==='jy-code'&&(c==='Enter'||c==='NumpadEnter')){ e.preventDefault(); const b=document.querySelector('#jy-card [data-jy="unlock"]'); if(b) b.click(); return; } if(tg==='INPUT'||tg==='TEXTAREA') return;
    if(logOpen){ if(c==='KeyL'||c==='Enter'){ e.preventDefault(); logShow(false); } return; }
    if(mode==='scene'&&!paused&&!cardK){ if(KM[c]||KS[c]){ keys[KM[c]||KS[c]]=1; e.preventDefault(); if(!KH[c]) return; } if(e.repeat) return;
      if(KP[KS[c]]){ inp[KP[KS[c]]]=1; e.preventDefault(); } else if(c==='KeyE'){ inp.talk=1; keys.talk=1; e.preventDefault(); }   /* keys.talk: 누르고 있음(5장 말 모으기) */
      else if(c==='KeyF'||c==='Enter'||c==='NumpadEnter'){ inp.act=1; e.preventDefault(); } else if(c==='KeyP'){ pause(true); e.preventDefault(); } return; }
    if(mode==='ccard'&&!paused&&!cardK){ if(c==='Escape'||c==='Enter'||c==='Space'||c==='NumpadEnter'){ e.preventDefault(); ccardEnd(); } return; }
    if(mode==='credits'&&!paused&&!cardK){ if(c==='Escape'||c==='Enter'||c==='Space'){ escHeld=1; e.preventDefault(); } else if(c==='KeyP'){ pause(true); e.preventDefault(); } return; }
    if(mode==='fight'&&!paused&&!cardK){ if(KM[c]){ keys[KM[c]]=1; e.preventDefault(); return; } if(KS[c]) keys[KS[c]]=1; if(c==='KeyF'||c==='Enter'||c==='NumpadEnter'){ keys.act=1; if(!e.repeat) inp.act=1; e.preventDefault(); return; } if(e.repeat) return;
      if(KP[KS[c]]){ inp[KP[KS[c]]]=1; e.preventDefault(); } else if(c==='KeyE'){ inp.talk=1; e.preventDefault(); } else if(c==='KeyP'){ pause(true); e.preventDefault(); } return; }
    if(!$('jy-card').hidden){ if(c==='ArrowDown'||c==='ArrowUp'){ e.preventDefault(); if(!gridNav(0,c==='ArrowDown'?1:-1)) cardNav(c==='ArrowDown'?1:-1); return; }
      if((c==='ArrowLeft'||c==='ArrowRight')&&!(a&&a.dataset&&a.dataset.jy==='opt')&&gridNav(c==='ArrowLeft'?-1:1,0)){ e.preventDefault(); return; }
      if((c==='KeyQ'||c==='KeyE')&&['book','keep','tro'].includes(cardK)){ e.preventDefault(); collTab(c==='KeyQ'?-1:1); return; }
      if((c==='ArrowLeft'||c==='ArrowRight')&&a&&a.dataset&&a.dataset.jy==='opt'){ e.preventDefault(); optCycle(a.dataset.k,c==='ArrowLeft'?-1:1); return; }
      if(cardK==='down'&&c==='KeyR'){ e.preventDefault(); const b=$('jy-card').querySelector('[data-jy="retry"]'); if(b) b.click(); return; }
      if(c==='KeyP'&&paused){ e.preventDefault(); pause(false); return; }
      if((c==='Enter'||c==='NumpadEnter')&&!(tg==='BUTTON'&&V().contains(a))){ const b=$('jy-card').querySelector('[data-main]'); if(b){ e.preventDefault(); b.click(); } } return; }
    if(e.repeat) return;
    if(mode==='cho'){ const m=/^(Digit|Numpad)([1-9])$/.exec(c); if(m){ e.preventDefault(); const i=chosen[+m[2]-1]; if(i!=null) pick(i); return; }
      if(c==='ArrowDown'||c==='ArrowUp'||c==='KeyS'||c==='KeyW'){ e.preventDefault(); choFocus(cf+(c==='ArrowDown'||c==='KeyS'?1:-1)); return; }
      if(c==='Enter'||c==='Space'||c==='NumpadEnter'){ e.preventDefault(); const i=chosen[cf]; if(i!=null) pick(i); return; } if(c==='KeyP'){ e.preventDefault(); pause(true); } return; }
    if(mode==='cut'){ if(c==='Enter'||c==='Space'||c==='NumpadEnter'){ e.preventDefault(); adv(); return; } if(c==='KeyL'){ e.preventDefault(); logShow(true); return; } if(c==='KeyA'&&CS&&!CS.noSkip){ e.preventDefault(); toggleAuto(); return; } if(c==='KeyP'){ e.preventDefault(); pause(true); return; } } });
  document.addEventListener('keyup',e=>{ const k=KM[e.code]||KS[e.code]; if(k) keys[k]=0; if(e.code==='KeyF'||e.code==='Enter'||e.code==='NumpadEnter') keys.act=0; if(e.code==='KeyE') keys.talk=0; if(mode==='credits'&&(e.code==='Enter'||e.code==='Space')) escHeld=0;
    if(e.code==='Escape'&&escHeld){ escHeld=0; if(holdT<.8&&CS) skipHint(); holdT=0; skipRing(0); } });
  /* Esc를 누르고 있는지(뒤로 · Esc 갈래가 키인지 휴대폰 뒤로 가기인지 가른다) · 바깥 처리기보다 먼저 듣는다 */
  let escKey=0;
  addEventListener('keydown',e=>{ if(e.code==='Escape') escKey=1; },true); addEventListener('keyup',e=>{ if(e.code==='Escape') escKey=0; },true);
  let errShown=0;
  errHook=()=>{ if(errShown||V().hidden) return; errShown=1; for(const k in keys) keys[k]=0; paused=true; cardStack=[]; if(mode==='cho') $('jy-cho').hidden=true; card('err'); };
  const errReset=()=>{ errN=0; errW=[]; errShown=0; };
  const blurAll=()=>{ for(const k in keys) keys[k]=0; inp.l=inp.r=inp.u=inp.d=inp.hatk=inp.hroll=inp.hact=inp.hgrd=inp.htalk=0; escHeld=btnHeld=0; };
  addEventListener('blur',blurAll);
  const hidePause=()=>{ blurAll(); if(!V().hidden&&['fight','cho','cut','scene'].includes(mode)&&!cardK&&!rp) pause(true); };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) hidePause(); });
  addEventListener('pagehide',hidePause);
  /* 터치 버튼: ◀ ▶는 누르는 동안 · 나머지는 누른 걸음에 · 건너뛰기는 길게 */
  /* 전체 화면이 풀리면(뒤로 · 알림 창) 가로 고정도 풀린다: 화면을 누를 때 다시 건다 */
  document.addEventListener('pointerup',e=>{ if(!mob()||e.pointerType==='mouse'||!ours()||!landMine||document.fullscreenElement) return; if(performance.now()-landT<2000) return; landLock(); },true);
  document.addEventListener('pointerdown',e=>{ if(!ours()) return; const inJ=e.target&&e.target.closest&&e.target.closest('#jyv'); if(inJ){ cbTouch=rnow; if(e.pointerType==='touch'){ setDev('touch'); lastTouch=performance.now(); } else if(e.pointerType==='mouse'&&dev==='touch') setDev('kb'); }
    const sk=e.target&&e.target.closest?e.target.closest('#jy-skip'):null; if(sk){ btnHeld=1; holdT=0; return; }
    const b=e.target&&e.target.closest?e.target.closest('#jyv [data-jyb]'):null; if(!b) return; const k=b.dataset.jyb; e.preventDefault(); try{ b.setPointerCapture(e.pointerId); }catch(x){} b.classList.add('dn');
    if(mode==='cut'){ adv(); return; } if((mode!=='fight'&&mode!=='scene')||paused) return; inp[k]=1; if(DIRS[k]) tl[k]=1; if(k==='atk') inp.hatk=tl.hatk=1; if(k==='roll') inp.hroll=tl.hroll=1; if(k==='act') inp.hact=tl.hact=1; if(k==='grd') inp.hgrd=tl.hgrd=1; if(k==='talk') inp.htalk=tl.htalk=1; });
  for(const ev of ['pointerup','pointercancel','lostpointercapture']) document.addEventListener(ev,e=>{ if(btnHeld){ btnHeld=0; if(holdT<.8&&CS&&ev==='pointerup') skipHint(); holdT=0; skipRing(0); }
    const b=e.target&&e.target.closest?e.target.closest('#jyv [data-jyb]'):null; if(!b) return; b.classList.remove('dn'); const k=b.dataset.jyb; if(DIRS[k]) inp[k]=0; if(k==='atk') inp.hatk=0; if(k==='roll') inp.hroll=0; if(k==='act') inp.hact=0; if(k==='grd') inp.hgrd=0; if(k==='talk') inp.htalk=0; });
  /* 게임패드: 마지막에 누른 패드의 버튼 표시를 쓴다. 선택지는 십자 ↑↓ · 확인으로 고르고, 뒤로(B)는 아무것도 고르지 않는다 */
  const gpad=()=>{ if(!navigator.getGamepads) return; let gp=null; try{ for(const g of navigator.getGamepads()) if(g&&g.connected){ gp=g; break; } }catch(e){ return; } if(!gp) return;
    const id=gp.id||'', f=/xbox|xinput|045e/i.test(id)?'xbox':/054c|dualsense|dualshock|playstation|wireless controller/i.test(id)?'ps':/057e|pro controller|joy-?con|nintendo|switch/i.test(id)?'nin':'xbox', I=PADI[f];
    const bt=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed),was=pad.b,nw=[bt(I.ok),bt(I.bk),bt(I.al),bt(I.tk),bt(9),bt(14),bt(15),bt(12),bt(13),bt(4),bt(5)],dn=i=>nw[i]&&!was[i]; pad.b=nw;
    const ax=gp.axes&&gp.axes[0]||0, ay=gp.axes&&gp.axes[1]||0; pad.ax=ax; pad.l=nw[5]; pad.r=nw[6];
    const ydir=dn(8)||(ay>.6&&pad.ay<=.6)?1:dn(7)||(ay<-.6&&pad.ay>=-.6)?-1:0; pad.ay=ay;
    if(nw.some((v,i)=>v&&!was[i])||Math.abs(ax)>.5) setDev(f);
    if(logOpen){ if(dn(0)||dn(1)||dn(3)) logShow(false); return; }
    if(!$('jy-card').hidden){ if(ydir&&!gridNav(0,ydir)) cardNav(ydir); const a=document.activeElement, xdir=dn(5)||(ax<-.6&&pad.ax0>=-.6)?-1:dn(6)||(ax>.6&&pad.ax0<=.6)?1:0; pad.ax0=ax;
      if(xdir&&a&&a.dataset&&a.dataset.jy==='opt') optCycle(a.dataset.k,xdir); else if(xdir) gridNav(xdir,0);
      if(['book','keep','tro'].includes(cardK)&&(dn(9)||dn(10))) collTab(dn(9)?-1:1);
      if(dn(0)){ if(a&&V().contains(a)&&a.tagName==='BUTTON') a.click(); else { const b=$('jy-card').querySelector('[data-main]'); if(b) b.click(); } }
      else if(dn(1)){ if(cardK==='pause') pause(false); else if(SUBK.includes(cardK)) back1(); } else if(dn(4)&&paused) pause(false); return; }
    /* 패드: 아래(A) 공격 · 오른쪽(B) 구르기 · 왼쪽(X) 받아내기(누르고 있으면 버티기) · 위(Y) 부르기 · RB · LB 행동 */
    pad.u=nw[7]; pad.d=nw[8]; pad.ay2=ay; pad.hatk=nw[0]; pad.hroll=nw[1]; pad.hgrd=nw[2]; pad.hact=nw[9]||nw[10];
    if(mode==='fight'||mode==='scene'){ if(dn(4)){ pause(true); return; } if(dn(0)) inp.atk=1; if(dn(1)) inp.roll=1; if(dn(2)) inp.grd=1; if(dn(9)||dn(10)) inp.act=1; if(dn(3)) inp.talk=1; return; }
    if(mode==='ccard'){ if(dn(0)||dn(1)) ccardEnd(); return; }
    if(mode==='credits'){ padHeld=nw[0]||nw[1]?1:0; if(dn(4)) pause(true); return; }
    if(mode==='cut'){ if(dn(0)) adv(); if(dn(3)) logShow(true); if(dn(2)&&CS&&!CS.noSkip) toggleAuto(); if(dn(4)) pause(true); padHeld=nw[1]&&CS&&!CS.noSkip?1:0; if(!nw[1]&&was[1]&&holdT>0&&holdT<.8){ skipHint(); holdT=0; skipRing(0); } return; }
    if(mode==='cho'){ if(ydir) choFocus(cf+ydir); if(dn(0)){ const i=chosen[cf]; if(i!=null) pick(i); } if(dn(4)) pause(true); return; } };
  document.addEventListener('click',e=>{ const t=e.target&&e.target.closest?e.target.closest('#jyv [data-jy]'):null;
    if(!t){ if(mode==='ccard'&&e.target&&e.target.closest&&e.target.closest('#jy-stage')){ ccardEnd(); return; } if(mode==='cut'&&!paused&&e.target&&e.target.closest&&e.target.closest('#jy-stage')&&!e.target.closest('button')&&!e.target.closest('.jy-log')) adv(); return; }
    const A=t.dataset.jy; try{
      if(A==='unlock'){ const i=$('jy-code'); if(i&&tryKey(i.value)){ i.value=''; card('title'); } else { const er=$('jy-err'); if(er) er.hidden=false; } return; }
      if(!unlocked()&&A!=='close') return;
      if(A==='start'){ cardHide(); if(ST) newStory(); else story(); } else if(A==='ember'){ cardHide(); newStory({ember:1}); }
      else if(A==='fight'){ cardHide(); paused=false; rp=null; stars=M.stars?starsOf():[]; if(S&&SC&&fsc()){ tries[scKey(SC)]=(tries[scKey(SC)]|0)+1; run(); } else toFight(1); } else if(A==='cont'){ cardHide(); resume(0); } else if(A==='contE'){ cardHide(); resume(1); }
      else if(A==='chs'){ chSel=clamp(+t.dataset.c|0,0,(JY.CH||[1]).length-1); sub('chs'); } else if(A==='gosc'){ cardHide(); gotoCh(+t.dataset.c|0,+t.dataset.s|0,{from:IDR.test(t.dataset.f||'')?t.dataset.f:''}); }
      else if(A==='scnext'){ cardHide(); sceneDone({r:'next'}); } else if(A==='chstart'){ if(SC){ const c=SC.c,em=S&&S.ember; cardHide(); paused=false; gotoCh(c,0,{ember:em}); } }
      else if(A==='close') close(); else if(A==='endrep') endReplay();
      else if(A==='retry'){ cardHide(); paused=false; if(S&&SC) retryCk(); else begin(1); } else if(A==='resume') pause(false); else if(A==='pause'||A==='menu') pause(true);
      else if(A==='chap'||A==='opts'||A==='assist'||A==='ctl'||A==='book'||A==='quit'||A==='newc') sub(A); else if(A==='bk') back1();
      else if(A==='ctab'){ const q=t.dataset.k; if(['book','keep','tro'].includes(q)&&q!==cardK){ card(q); const b=$('jy-card').querySelector('[data-jy="ctab"].on'); if(b) try{ b.focus({preventScroll:true}); }catch(x){} } }
      else if(A==='memc') memDetail(t.dataset.m);
      else if(A==='opt') optCycle(t.dataset.k,1); else if(A==='full') goFull(); else if(A==='rot') landLock();
      else if(A==='skip'){ if(e.detail===0){ if(CS&&!CS.noSkip) skip(); } } else if(A==='adv') adv(); else if(A==='log') logShow(true); else if(A==='logx') logShow(false); else if(A==='auto') toggleAuto();
      else if(A==='say') pick(+t.dataset.i); else if(A==='talk'){ if(mode==='fight') inp.talk=1; } }catch(x){ later(x); } });
  addEventListener('resize',()=>{ if(!V().hidden) size(); });
  try{ if(typeof ResizeObserver==='function') new ResizeObserver(()=>{ if(!V().hidden) size(); }).observe(V()); }catch(e){}

  /* ── 열기 · 닫기 ── */
  const open=()=>{ const v=V(); if(!v) return; M=load(); v.hidden=false; cv=$('jy-cv'); bx=cv.getContext('2d'); applyOpt();
    /* 터치 기기에서 연 첫 화면부터 터치 글자(「탭」)로: 잔열 창 밖에서 누른 것은 pointerdown이 못 본다(C4) */
    try{ if(dev==='kb'&&matchMedia('(pointer:coarse)').matches&&!matchMedia('(hover:hover)').matches) setDev('touch'); }catch(e){}
    const coarse=!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches); v.classList.toggle('touch',coarse); dev=coarse?'touch':'kb'; v.dataset.dev=dev; if(coarse) landLock();
    stopScene(); S=null; SC=null; bgId='cave'; camW=N.W; curMusic=''; tries={}; padSet(FPAD);
    G=null; rp=null; mode='title'; paused=false; CS=null; FX=[]; stars=M.stars?starsOf():[]; logOpen=false; cardStack=[]; downs=0; lastBurn=0; v.classList.remove('fight','cine','cs','choing','carding','endc','reply'); BEAT.cave(); cut.thr=1; cut.prayer=1; cut.pf=now-9; cut.ember=1; camX=camT=clamp((P.boss-150)/BP,0,N.W-VW); camY=camYT=0;
    ['jy-hud','jy-sub','jy-cho','jy-line','jy-bub','jy-think','jy-thk','jy-tp','jy-cbar','jy-hint','jy-chap','jy-bt','jy-log','jy-iedge','jy-sh'].forEach(id=>{ $(id).hidden=true; }); size();
    if(!unlocked()){ card('lock'); setTimeout(()=>{ const i=$('jy-code'); if(i) try{ i.focus({preventScroll:true}); }catch(e){} },60); } else card('title'); music('jycave'); last=0; if(!raf) raf=requestAnimationFrame(loop); requestAnimationFrame(size); };
  const close=()=>{ const v=V(); if(!v||v.hidden) return; notesFlush(null); v.hidden=true; { const r=$('jy-rot'); if(r) r.hidden=true; } rotPaused=0; landFree(); if(raf) cancelAnimationFrame(raf); raf=0; if(CR){ CR.el.hidden=true; CR=null; } stopScene(); if(S) save(); S=null; SC=null; G=null; CS=null; rp=null; mode='title'; paused=false; logOpen=false; cardK='';
    curMusic=''; earNow=0; earSet(1,.1); try{ if(typeof bgmBack==='function'){ const L=['jycave','jyfight']; for(const c of JY.CH||[]){ if(c.music) L.push(c.music); for(const x of c.sc) if(x.music) L.push(x.music); } for(const b in JY.BOSS) if(JY.BOSS[b].music) L.push(JY.BOSS[b].music); bgmBack(Array.from(new Set(L))); } }catch(e){} if(UI.emit) UI.emit('tower'); };

  /* ── 개발 훅(ui/screens/janyeol-dev.js · 개발 칸 jy:1 · ?jydev일 때만 돈다) ── */
  const devOn=()=>{ try{ if(UI.store&&UI.store.get('dev').jy===1) return true; }catch(e){} try{ return typeof BOOTQ!=='undefined'&&!!BOOTQ.jydev; }catch(e){ return false; } };
  let drawHooks=[], devPatch=[];
  const clone=o=>JSON.parse(JSON.stringify(o));
  const setPath=(o,path,v)=>{ const ps=String(path).split('.'); for(let i=0;i<ps.length-1;i++){ if(!o||typeof o[ps[i]]!=='object') return false; o=o[ps[i]]; } const l=ps[ps.length-1]; if(!o||!(l in o)||typeof o[l]!=='number') return false; o[l]=v; return true; };
  const BEATS=[['title','제목'],['intro','컷신 처음'],['intro:prayer','기도'],['intro:threads','실'],['intro:escape','도망'],['intro:plea','이벨의 부탁'],['intro:take_sword','대검'],['intro:ember','잔불'],['fight_start','전투 앞'],['fight','전투'],['win','끝 컷신'],['win:smile','요르의 웃음'],['win:embers','불티'],['next','다음!'],['end','끝 카드'],['down','쓰러짐']];
  const jump=k=>{ if(V().hidden) open(); if(!unlocked()) return false; cardHide(); paused=false; logShow(false); csDrop(); quiet(); rp=null; stopScene(); S=null; SC=null; bgId='cave'; camW=N.W; padSet(FPAD); if(typeof k==='number') k=(BEATS[k]||[])[0]; const [key,at]=String(k).split(':');
    if(key==='title'){ G=null; mode='title'; card('title'); return true; } if(key==='fight'){ stars=[]; toFight(1); return true; }
    if(key==='end'){ endReplay(); skip(); if(CS) skip(); return true; } if(key==='down'){ begin(1,{noTitle:1,burn0:0}); G.done=1; G.down=1; downed(); return true; }
    if(key==='win'||key==='next') endReplay(); else if(key==='intro') story(); else if(key==='fight_start') toFight(0); else return false;
    if(key==='next') skip(); if(at&&CS){ for(let i=CS.i+1;i<CS.L.length;i++){ const l=CS.L[i]; if(l&&l.cut===at){ CS.i=i-1; next(); return true; } if(l&&l.cut) mark(l,1); } } return true; };
  const dev2={
    /* 이야기의 c장 s장면으로 바로(장 선택과 같은 상태로 만든다) · auto(1)이면 장면의 bot()이 입력을 낸다 */
    goto(c,s,o){ if(V().hidden) open(); if(!unlocked()||!ST) return false; cardHide(); paused=false; logShow(false); csDrop(); quiet(); rp=null; c=clamp(c|0,0,(JY.CH||[1]).length-1); s=clamp(s|0,0,JY.CH[c].sc.length-1); gotoCh(c,s,o||{}); return true; },
    auto(v){ autoOn=!!v; return autoOn; },
    /* 점검 도구가 진짜 입력(키 · 터치 · 패드)으로 옮겨 누르도록: 지금 장면 봇이 이 걸음에 낼 입력(장면이 아니면 null) */
    botI(){ if(mode!=='scene'||!SCN||typeof SCN.def.bot!=='function') return null; try{ return SCN.def.bot()||null; }catch(e){ return null; } },
    fightI(){ if(mode!=='fight'||!G||G.done) return null; try{ return autoFI(G); }catch(e){ return null; } },
    scenes:()=>Object.keys(SCENES), bosses:()=>Object.keys(BOSSD), bgs:()=>Object.keys(BG),
    state:()=>S?JSON.parse(JSON.stringify(S)):null, done:res=>{ if(SC) sceneDone(res||{r:'next'}); },
    onDraw(fn){ if(typeof fn!=='function') return ()=>{}; drawHooks.push(fn); return ()=>{ drawHooks=drawHooks.filter(f=>f!==fn); }; },
    setN(path,val){ if(!devOn()||!Number.isFinite(+val)) return false; const t=clone(JY.N); if(!setPath(t,path,+val)) return false; devPatch=devPatch.filter(p=>p[0]!==String(path)); devPatch.push([String(path),+val]); return true; },
    getN(){ const n=clone(lastG&&lastG.n||JY.N); for(const [p,v] of devPatch) setPath(n,p,v); return n; }, resetN(){ devPatch=[]; },
    beats(){ return BEATS.map(b=>({k:b[0],label:b[1]})); }, jump,
    /* 기록을 진짜 그림으로 다시 돌린다(speed 배속). 선택지도 기록대로 고른다 */
    replay(r,speed){ if(!r||typeof JY.recDecode!=='function') return false; if(V().hidden) open(); if(!unlocked()) return false; cardHide(); logShow(false); csDrop();
      const o=r.o||{}; begin(o.retry?1:0,{seed:r.seed>>>0,burn0:+o.burn0||0,assist:r.assist||null,noTitle:1,op:(q=>{ for(const k of ['story','ember','body','cap','heat0','boss']) if(o[k]!=null) q[k]=o[k]; return q; })({}),rp:{M:r.w&&JY.recDec2?JY.recDec2(r.inputs):JY.recDecode(r.inputs),w:r.w?1:0,i:0,sp:clamp(+speed||1,.25,8)}}); return true; } };
  UI.jy={ open, close, isOpen:()=>!V().hidden,
    /* 장면 · 보스 그림을 다는 곳(맨 위 설명) */
    scene:(k,def)=>{ if(typeof k==='string'&&def&&typeof def==='object') SCENES[k]=def; return SCENES[k]; },
    boss:(id,def)=>{ if(typeof id==='string'&&def&&typeof def==='object') BOSSD[id]=def; return BOSSD[id]; },
    cut:(key,def)=>{ if(typeof key==='string'&&def&&typeof def==='object') CUTD[key]=def; return CUTD[key]; },
    kit,
    /* 뒤로 · Esc: 판 중에는 언제나 일시정지(창을 닫지 않는다) · 닫기는 일시정지의 「나가기」 → 확인에서만.
       컷신에서 Esc 키를 누르고 있으면 건너뛰기(길게) · 휴대폰 뒤로 가기는 일시정지 */
    back:()=>{ if(logOpen){ logShow(false); return; }
      if(cardK){ if(cardK==='pause'){ pause(false); return; } if(SUBK.includes(cardK)){ back1(); return; } if(cardK==='down'||cardK==='err'||cardK==='scard'||cardK==='end') return; if(cardK==='title'||cardK==='lock'){ close(); return; } return; }
      if(mode==='cut'&&CS&&escKey&&!CS.noSkip){ escHeld=1; holdT=0; return; }
      if(['fight','cho','scene','cut','credits','ccard'].includes(mode)&&!(G&&G.done&&mode==='fight')){ pause(true); return; }
      if(mode==='title') close(); },
    info:()=>({clear:M.clear,best:M.best,seen:M.seen,ok:M.ok,fin:M.fin,far:M.far,st:!!M.st,ste:!!M.ste}),
    /* 마지막 전투의 입력 기록(JY.replay로 다시 돌릴 수 있다) */
    record:()=>{ if(!lastG||typeof JY.record!=='function') return null; try{ return JY.record(lastG); }catch(e){ return null; } },
    dev:dev2,
    /* 점검용(tools): 지금 상태 */
    peek:()=>({mode,paused,dev,cu:cut.close?cut.close.id+":"+cut.close.fi+":"+cut.close.tr:"",card:cardK,log:logOpen,music:curMusic,VW,VH,scale:sc,z:vt.z,bg:bgId,at:SC?{c:SC.c,s:SC.s,k:SC.sc.k,id:SC.sc.id||SC.sc.key||SC.sc.boss||''}:null,scn:SCN?SCN.k:null,scnPeek:SCN&&typeof SCN.def.peek==='function'?(()=>{ try{ return SCN.def.peek(); }catch(e){ return null; } })():null,cho:!!choCb,
      S:S?{c:S.c,s:S.s,body:S.body.slice(),heat:S.heat,mem:S.mem.slice(),burned:S.burned.slice(),ember:S.ember}:null,G:G?{t:G.t,heat:G.heat,stage:G.stage,burn:G.burn,sev:G.u.sev,knot:G.knot,talkOk:G.talkOk,cho:G.cho||null,done:G.done,win:G.win,ux:G.u.x,yx:G.y.x,yst:G.y.st,ust:G.u.st,think:!!G.think,thinkTalk:thkT>0,guard:G.u.gT!=null,gv:G.u.gv||"",defl:G.deflects|0,perf:G.perfs|0,arrows:G.arrows.map(a=>[a.x,a.d,a.passed])}:null,
      line:CS?CS.i:-1,cs:CS?{n:CS.L.length,wait:!!CS.wait,auto:!!CS.auto}:null,choice:mode==='cho'?chosen.slice():null,replay:!!rp,
      perf:{fps:perf.fps,draw:+perf.drawMs.toFixed(2),drawMs:+perf.drawMs.toFixed(2),step:+perf.stepMs.toFixed(3),n:perf.steps,backing:VW+'x'+VH}}) };
})();
