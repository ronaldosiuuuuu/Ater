"""에테르 싸움 점검(fight_check).

싸움 셈이 앞 판과 같은지, 싸움 화면의 표시가 실제 셈을 잘 따라가는지 본다.
시계는 가짜다(장면마다 1/60초). 장면은 도구가 하나씩 돌린다(브라우저가 그리는 장면을 기다리지 않아 빠르다).
판을 열 때(begin)마다 난수를 같은 씨앗으로 다시 심고, 내 캐릭터도 컴퓨터가 움직인다(대전표 Bench와 같은 방식).
그림 품질 · 흔들림 · 타격 멈칫 · 장면 수 · 화면 크기는 고정한다(싸움 그림이 판 셈과 같은 난수를 쓰기 때문).

  1. 판 열기 일곱: 1대1 단판 · 5판 3선승 · 태그매치 · 점령전 · 대돌격 · 레이드 · 연습(덤으로 무작위 고르기 · 1대1 가로)을 열어 처음 N장면 동안
     60장면마다 상태 지문(캐릭터 위치 · 체력 · 걸린 상태 · 보호막 · 재사용 대기 · 교대 대기 · 난수를 쓴 수)을 찍는다.
     앞 판과 같아야 하고, 움직임 줄이기를 켠 판(브라우저의 reduced-motion · 설정에 rm이 생기면 그것도)과도 같아야 한다.
  2. 팀 지문: 2대2 · 3대3 · 5대5 섬멸전을 끝까지 돌린 결과(이긴 편 · 걸린 시간 · 처치 · 캐릭터마다 남은 체력과 준 피해)와
     정산(판이 끝난 뒤 바뀐 PF · QOL 칸: 코인 · 전적 · 업적 · 임무 · 경험치 · 최근 전적 …)의 지문 → 앞 판과 같아야 한다.
  3. 쓸기: 스킬 단추의 대기 표시(--p 쓸기 값 · 남은 초 글자)가 실제 재사용 대기와 맞는지(쓸기 ±3%).
     처치 느려짐 · 궁극기 느려짐 · 타격 멈칫 · 대기 줄이기 · 대기 초기화 장면을 넣는다.
     지금 쓸기는 3장면마다, 0.02 넘게 바뀔 때만 쓰므로 「최근 4장면의 실제 값 가운데 하나와 ±3%」로 본다(대기 중일 때만).
     함께 하기 손님 화면의 쓸기도 본다(방장 · 손님을 같은 브라우저 문맥의 두 탭으로 · ?bc).
  4. 짧은 상태: 0.1초보다 짧게 걸린 상태도 체력 줄 상태 칩 · 【】 알림 · 상태 낱말이 한 번은 나오는지.
  5. ≡ 단추: 가로(844×390) · 세로(390×844) · 컴퓨터(1280×800)에서 왼손 · 떠다니는 스틱을 켜고 끄며,
     ≡ 가운데 점의 elementFromPoint가 ≡인지, 그 자리를 실제로 누르면(손가락 · 마우스) 멈춤 창이 열리는지.

1 · 2는 앞 판(--prev)과 견준다. 판 열기는 launch에 들어올 때 난수를 심고 begin에 닿기까지 부른 수도 견준다
(판을 여는 겹 — 무작위 다시 뽑기 · 편성 고침 — 이 난수를 더 · 덜 부르면 begin에서 다시 심어도 보인다).
3 · 4 · 5는 지금 판만으로 판정하고, 앞 판 결과도 곁에 적는다.
앞 판을 주지 않았는데 기본 앞 판(git:main)을 찾지 못하면 앞 판 견주기를 건너뛰고 그렇다고 적는다.
알려진 문제는 tools/fight_known.json에 적는다. 거기 있는 것이 실패하면 「알려진 문제」로 적고(--strict면 실패),
통과하면 「고쳐짐」으로 적는다(목록에서 지울 때가 됐다는 뜻). 알려진 문제에 kinds(증상)를 적으면 그 증상만 알려진 것이고,
다른 증상이 함께 나오면 새 실패로 친다(예: 손님 쓸기는 --p 어긋남만 알려진 것, 남은 초 글자가 틀리면 실패).

쓰는 법(저장소 맨 위에서):
  python tools/fight_check.py                  # 지금 판 + 앞 판(기본 git:main · AETHER_PREV로 바꾼다)과 견준다(약 2분)
  python tools/fight_check.py --quick          # 짧게(판 열기 240장면 · 움직임 줄이기 · 가로 덤 빼기 · ≡는 가로만, 약 1분 반)
  python tools/fight_check.py --prev ../사본    # 다른 앞 판 사본과 견준다
  python tools/fight_check.py --prev git:main  # git의 그 커밋을 임시 폴더에 풀어 앞 판으로 쓴다(사본이 없는 CI 등)
  python tools/fight_check.py --no-prev        # 앞 판 없이 지금 판만(1 · 2는 지문만 적는다)
  python tools/fight_check.py --twice          # 지금 판을 한 번 더 돌려 도구가 흔들리지 않는지도 본다
  python tools/fight_check.py --strict         # 알려진 문제도 실패로 친다
  python tools/fight_check.py --only 1,3       # 고른 점검만
  python tools/fight_check.py --json 결과.json  # 기계가 읽을 결과도 쓴다
"""
import argparse, hashlib, json, os, sys, time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tlib import ROOT, OPEN_STORE, serve, launch, boot, new_context, until, report, prev_arg, prev_label, resolve_prev as _resolve  # noqa: E402

KNOWN_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fight_known.json')

# 가짜 시계 + 손으로 돌리는 장면. 쉴 때(hold 꺼짐)는 실제 장면마다 한 장면씩 가고, __fc.pump(n)이면 n장면을 곧바로 돌린다.
# Date.now() = 시작 시각 + 가짜 시간, performance.now() = 가짜 시간. setTimeout · setInterval은 실제 시간 그대로다.
PUMP_JS = """
(()=>{ if(window.__fc) return;
  const STEP=1000/60, T0=1796094000000, RD=Date, rRAF=window.requestAnimationFrame.bind(window);
  let t=0, frames=0, nid=0, held=false; const Q=new Map();
  const frame=()=>{ t+=STEP; frames++; const L=[...Q]; Q.clear(); for(const [,cb] of L){ try{ cb(t); }catch(e){ setTimeout(()=>{ throw e; }); } } };
  const drive=()=>{ if(!held) frame(); rRAF(drive); }; rRAF(drive);
  window.requestAnimationFrame=function(cb){ const id=++nid; Q.set(id,cb); return id; };
  window.cancelAnimationFrame=function(id){ Q.delete(id); };
  try{ performance.now=function(){ return t; }; }catch(e){}
  function FD(...a){ if(!new.target) return new RD(T0+t).toString(); return Reflect.construct(RD,a.length?a:[T0+t],new.target); }
  FD.prototype=RD.prototype; FD.now=function(){ return T0+t; }; FD.parse=RD.parse; FD.UTC=RD.UTC; window.Date=FD;
  window.__fc={ step:STEP, now:()=>t, get frames(){ return frames; }, get held(){ return held; },
    hold(on){ held=!!on; },
    jump(ms){ if(ms>t) t=ms; },
    /* n장면을 돌린다. 장면마다 미세 작업(Promise · 관찰자)을 비우고, every장면마다 타이머에 한 번 자리를 내준다.
       until()이 참이면 멈춘다. onFrame은 장면마다(미세 작업을 비운 뒤) 부른다. 돌린 장면 수를 돌려준다 */
    async pump(n, until, onFrame, every){ held=true; every=every||30; let i=0;
      for(;i<n;i++){ frame(); await null; if(onFrame) onFrame(i); if(until&&until()){ i++; break; } if(i%every===every-1) await new Promise(r=>setTimeout(r,0)); }
      return i; } };
})();
"""

# 판을 열 때마다 난수를 다시 심고, 장면마다 지문을 찍고, 정해 둔 장면에 할 일을 하고, 내 캐릭터를 컴퓨터가 움직인다.
# 이 훅은 게임 파일이 다 읽힌 뒤에 걸리므로 장면(step)의 맨 끝에 돈다
FC_JS = """
()=>{ if(window.__F) return true;
  const F=window.__F={seed:0x2545F491,rn:0,steps:0,auto:false,sched:{},cps:[],every:60,maxCp:0,end:null,err:[],began:0};
  const R=v=>typeof v==='number'?(isFinite(v)?Math.round(v*1e4)/1e4:String(v)):v; F.R=R;
  F.reseed=()=>{ let s=F.seed>>>0; F.rn=0; Math.random=function(){ F.rn++; s^=s<<13; s>>>=0; s^=s>>>17; s^=s<<5; s>>>=0; return s/4294967296; }; };
  /* 판 열기(launch)에 들어올 때 난수를 심고, begin에 닿기까지 부른 수(F.pre)를 센다. 판 열기 겹(무작위 다시 뽑기 · 편성 고침 …)이
     난수를 더 · 덜 부르면 begin 안에서 다시 심어도 여기서 보인다 */
  F.pre=null; F.opening=false;
  const LA=launch; launch=function(){ F.reseed(); F.pre=null; F.opening=true; return LA.apply(this,arguments); };
  const B=begin; begin=function(){ if(F.opening){ F.pre=F.rn; F.opening=false; } F.reseed(); F.steps=0; F.cps=[]; F.end=null; F.began++; return B.apply(this,arguments); };
  const cmp=(a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:(a[1]<b[1]?-1:a[1]>b[1]?1:0);
  F.ent=e=>({k:e.key,tm:e.team,sl:e.slot|0,x:R(e.x),y:R(e.y),z:R(e.z),hp:R(e.hp),mx:R(e.max),dead:!!e.dead,
      st:e.st.map(s=>[String(s.k),R(s.until-now),typeof s.v==='number'?R(s.v):null]).sort(cmp),
      sh:e.sh.map(s=>[R(s.v),R(s.until-now)]).sort(cmp),
      cd:Object.keys(e.cd).sort().filter(k=>e.cd[k]>0).map(k=>[k,R(e.cd[k])]),
      busy:R(Math.max(0,e.busy-now)),chant:R(Math.max(0,e.chant-now)),ult:!!e.ultUsed,
      dealt:R(Object.values(e.dealt||{}).reduce((a,b)=>a+b,0))});
  F.snap=()=>{ const o={step:F.steps,now:R(now),rn:F.rn,mode,practice:!!practice,teamN:typeof TN==='function'?TN():teamN,score:score.slice(),
      over:over?{w:over.winner?over.winner.team:null,t:R(over.t)}:null,me:me&&me.key,foe:foe&&foe.key,land:!!LAND,
      ents:ents.map(F.ent),projs:projs.length,zones:zones.length,walls:walls.length};
    if(mode===4&&typeof cap!=='undefined') o.cap=cap.map(R);
    if(typeof TG!=='undefined'&&TG){ o.bench=[0,1].map(t=>TG.bench[t].map(F.ent)); o.tg={cd:TG.cd.map(R),kills:TG.kills.slice()}; }
    if(mode===6&&typeof raidDC!=='undefined') o.dc=raidDC;
    return o; };
  on('step',dt=>{ F.steps++; const n=F.steps;
    try{ if(window.__SW&&__SW.pre) __SW.pre(); }catch(e){ F.err.push('쓸기 '+e); }
    try{ if(F.every&&n%F.every===0&&F.cps.length<F.maxCp) F.cps.push(F.snap()); }catch(e){ F.err.push('지문 '+e); }
    try{ const f=F.sched[n]; if(f) f(); }catch(e){ F.err.push(n+'장면 할 일 '+e); }
    try{ if(F.auto&&me&&!me.dead&&!over&&!me.net){ think(me,dt); steer(me); stick.x=me.mv.x; stick.y=me.mv.y; } }catch(e){ F.err.push('내 캐릭터 조작 '+e); } });
  on('end',()=>{ try{ F.end=F.snap(); }catch(e){ F.err.push('끝 지문 '+e); } });
  return true; }
"""

# 판 설정: 화면 · 셈에 닿는 설정을 고정하고 방식 · 인원 · 캐릭터를 정한다.
# rm이면 설정에 「움직임 줄이기」(rm)가 있을 때 켠다(브라우저 reduced-motion은 컨텍스트에서 켠다)
SETUP_JS = """
(s)=>{ const fix={q:'high',shake:1,stop:1,cap:60,map:'basic',log:'auto',imp:1,tele:1,nums:1,edge:1,lefty:0,fst:1,ui:1,guide:0,myth:0,rg:'고화,서사,전설,히든'};
  for(const k in fix) OPT[k]=fix[k]; if(s.raid) OPT.raid=s.raid; if(s.mon) OPT.mon=s.mon;
  try{ uiApply(); document.body.classList.toggle('fst',!!OPT.fst); }catch(e){}
  let rm=null; if(s.rm){ const S=SETTINGS.find(x=>x.k==='rm'); if(S){ const on=S.opts.find(o=>o[0]===1||o[0]==='on'||o[0]===true); if(on){ OPT.rm=on[0]; try{ if(S.apply) S.apply(); }catch(e){} rm=on[0]; } } }
  diff=s.diff==null?1:s.diff; sel.me=s.me||'ross'; sel.foe=s.foe||'ei'; sel.meR=false; sel.foeR=false; sel.meRnd=!!s.meRnd; sel.foeRnd=!!s.foeRnd;
  sel.al=[0,1,2,3].map(i=>(s.al||[])[i]||null); sel.fo=[0,1,2,3].map(i=>(s.fo||[])[i]||null);
  if(typeof KEEP!=='undefined') KEEP=null; sandAct=0; sandInf=false; sandHp=1000;
  teamN=s.n||1; setMode(s.m); return {mode,teamN,practice,rm}; }
"""

# 판을 연다: 시계를 멈추고 1시간째로 맞춘 뒤 launch(). begin이 불릴 때까지는 밖에서 기다린다
LAUNCH_JS = "(o)=>{ __fc.hold(true); __fc.jump(3600000); __F.auto=!!o.auto; __F.every=o.every||0; __F.maxCp=o.maxCp||0; __F.sched={}; __F.err=[]; __F.began=0; launch(); return true; }"

# 판 열기 일곱 + 무작위 고르기(방식마다 캐릭터를 정해 둔다. 빈 칸 없이)
OPENS = [
    ('1대1 단판', dict(m=1, n=1)),
    ('5판 3선승', dict(m=3, n=1)),
    ('태그매치', dict(m=7, n=3, al=['castor', 'guillaume'], fo=['mente', 'harmund'])),
    ('점령전', dict(m=4, n=2, al=['castor'], fo=['mente'])),
    ('대돌격', dict(m=5, n=1, foe='guillaume', al=['castor', 'janet', 'kerker'], raid='hero')),
    ('레이드', dict(m=6, n=2, al=['castor'], mon='golem')),
    ('연습', dict(m=0, n=1)),
    ('무작위 고르기', dict(m=1, n=1, meRnd=True, foeRnd=True)),   # 판을 열 때 무작위 다시 뽑기(v1.8.12)를 지난다
]
OPEN_LAND = ('1대1 단판 · 가로(덤)', dict(m=1, n=1), '844x390')
TEAMS = [
    ('2대2', dict(m=1, n=2, me='mente', foe='castor', al=['ei'], fo=['ross'])),   # 우리 편이 이기는 판(이긴 정산 갈래)
    ('3대3', dict(m=1, n=3, al=['castor', 'guillaume'], fo=['mente', 'harmund'])),   # 지는 판(진 정산 갈래)
    ('5대5', dict(m=1, n=5, al=['castor', 'guillaume', 'janet', 'kerker'], fo=['mente', 'harmund', 'simon', 'ginan'])),
]

# 판이 끝난 뒤 바뀐 PF · QOL 칸(시각처럼 보이는 큰 수는 'T'로 바꾼다)
DUMP_JS = """
()=>{ const walk=v=>{ if(v===null||typeof v==='string'||typeof v==='boolean') return v; if(typeof v==='number') return v>1e12&&v<4e12?'T':(isFinite(v)?Math.round(v*1e4)/1e4:String(v));
    if(Array.isArray(v)) return v.map(walk); if(typeof v==='object'){ const o={}; for(const k of Object.keys(v).sort()){ const y=walk(v[k]); if(y!==undefined) o[k]=y; } return o; } return undefined; };
  return JSON.stringify({PF:walk(typeof PF!=='undefined'?PF:null),QOL:walk(typeof QOL!=='undefined'?QOL:null)}); }
"""

# 쓸기 점검: 단추의 --p · 남은 초 글자를 실제 대기와 견준다.
# 혼자 판: 장면 안(__SW.pre, 다른 훅 · 할 일 · 조작 앞)과 그린 뒤(__SW.frame)의 실제 값을 모은다.
# 손님(guest): 손님은 장면(step)이 돌지 않으므로 화면 장면마다(requestAnimationFrame) 그린 뒤 값만 모은다.
# 쓸기는 대기 중일 때(최근 4장면 안에 남은 대기가 0.05초보다 컸던 때)만 견준다(그 밖에는 쓸기가 보이지 않는다).
SWEEP_JS = """
(guest)=>{ const S=window.__SW={guest:!!guest,n:0,bad:[],maxDev:0,txtBad:[],slow:0,stop:0,ult:0,samples:0,skip:0,hist:{},hcd:{},slots:new Set(),cool:0,lastCd:{},jumps:0,err:''};
  const full=(s)=>{ const k=me.c.skills[s]; return s==='b'?CFG.atkInt:k?(k.cd||1):1; };
  S.real=(s)=>{ const cd=me.cd[s]||0,f=full(s); return cd>0?Math.max(0,Math.min(1,cd/Math.max(f,cd))):0; };
  /* 한 번도 쓰지 않았으면 CSS의 var(--p,1)이 보인다(꽉 찬 어둠) */
  S.read=(b)=>{ let v=b.style.getPropertyValue('--p'); if(v==='') v=getComputedStyle(b).getPropertyValue('--p'); v=String(v).trim(); return v===''?1:parseFloat(v); };
  const live=()=>running&&me&&!over&&!me.dead&&!paused;
  const each=(fn)=>{ for(const b of SKB){ const s=b.dataset.s; if(s==='jump') continue; if(s!=='b'&&!me.c.skills[s]) continue; fn(b,s); } };
  const push=(s,v,c)=>{ const H=S.hist[s]||(S.hist[s]=[]),C=S.hcd[s]||(S.hcd[s]=[]); H.push(v); C.push(c); const m=guest?4:8; if(H.length>m){ H.shift(); C.shift(); } return [H,C]; };
  S.pre=()=>{ if(!live()) return; each((b,s)=>push(s,S.real(s),me.cd[s]||0)); };
  S.frame=()=>{ if(!live()) return; S.n++; const pn=performance.now(); if(pn<slowUntil) S.slow++; if(pn<stopUntil) S.stop++; if(banner&&pn-banner.t0<700) S.ult++;
    each((b,s)=>{ S.slots.add(s); const cd=me.cd[s]||0,[H,C]=push(s,S.real(s),cd); const prev=S.lastCd[s]; if(prev!=null&&prev-cd>0.2) S.jumps++; S.lastCd[s]=cd;
      if(C.some(c=>c>0.05)){ const d=S.read(b);
        if(!isFinite(d)){ if(S.bad.length<20) S.bad.push([s,S.n,'--p 값이 숫자가 아니다']); }
        else { const dev=Math.min(...H.map(x=>Math.abs(x-d))); S.samples++; if(dev>S.maxDev) S.maxDev=dev;
          if(dev>0.03+1e-9&&S.bad.length<20) S.bad.push([s,S.n,'표시 '+d.toFixed(3)+' · 실제 '+H.map(x=>x.toFixed(3)).join('/')]); } }
      else S.skip++;
      if(b.classList.contains('cool')){ S.cool++; const el=b.querySelector('.cd'), t=el?el.textContent.trim():'', v=parseFloat(t);
        const ok=isFinite(v)&&(cd>=10?(v-cd>=-1e-6&&v-cd<1+1e-6):Math.abs(v-cd)<=0.05+1e-6);
        if(!ok&&S.txtBad.length<20) S.txtBad.push([s,S.n,'글자 '+t+' · 실제 '+cd.toFixed(3)]); } }); };
  if(guest){ const tick=()=>{ if(S.halt) return; try{ S.frame(); }catch(e){ S.err=String(e); } requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  return true; }
"""
SWEEP_OUT = ("()=>{ const S=__SW; S.halt=true; return {n:S.n,samples:S.samples,skip:S.skip,maxDev:S.maxDev,bad:S.bad,txtBad:S.txtBad,slow:S.slow,stop:S.stop,"
             "ult:S.ult,cool:S.cool,jumps:S.jumps,slots:[...S.slots],err:(window.__F?__F.err:[]).concat(S.err?[S.err]:[])}; }")

# 짧은 상태 점검: 장면마다 체력 줄 칩 글과 새 말풍선(floats)을 모은다
SHORT_JS = """
()=>{ const S=window.__SH={floats:[],frames:0,watch:{}}; const ws=new WeakSet();
  S.frame=()=>{ if(!running||!me||!foe) return; S.frames++;
    const tx={me:(document.querySelector('#hb-me .stt')||{}).textContent||'',foe:(document.querySelector('#hb-foe .stt')||{}).textContent||''};
    for(const id in S.watch){ const w=S.watch[id]; const who=w.who==='me'?me:foe;
      if(w.chip&&tx[w.who].indexOf(w.chip)>=0) w.chipN++;
      if(w.st&&has(who,w.st)) w.stN++; if(w.r&&who.r&&who.r[w.r]>now) w.stN++; }
    for(const f of floats){ if(ws.has(f)) continue; ws.add(f); const who=f.own===me?'me':f.own===foe?'foe':'';
      S.floats.push([who,String(f.txt)]);
      for(const id in S.watch){ const w=S.watch[id]; if(w.say&&w.who===who&&String(f.txt)===w.say) w.sayN++; } } };
  S.arm=(id,o)=>{ S.watch[id]=Object.assign({chipN:0,sayN:0,stN:0},o); };
  return true; }
"""

# (이름, 장면, 할 일, 지켜볼 것). 진격 · 숙적 지정은 로스(ross)의 카드 상태(STATES)라 【】 알림이 뜬다
SHORTS = [
    ('나 · 고유 상태 「진격」 0.05초', 120, "me.r.adv=now+0.05", dict(who='me', chip='진격', say='【진격】', r='adv')),
    ('나 · 고유 상태 「숙적 지정」 0.03초', 150, "me.r.rivalT=now+0.03", dict(who='me', chip='숙적 지정', say='【숙적 지정】', r='rivalT')),
    ('나 · 기동력↑ 0.06초', 180, "add(me,'haste',0.06,0.3)", dict(who='me', chip='기동력↑', st='haste')),
    ('상대 · 기절 0.05초', 210, "add(foe,'stun',0.05)", dict(who='foe', say='기절', st='stun')),
    ('상대 · 기동력↑ 0.07초', 240, "add(foe,'haste',0.07,0.2)", dict(who='foe', chip='기동력↑', st='haste')),
    ('상대 · 둔화 0.04초', 270, "add(foe,'slow',0.04,0.5)", dict(who='foe', chip='둔화', say='둔화', st='slow')),
]

MENU_SIZES = ['844x390', '390x844', '1280x800']
# 실패 증상(알려진 문제의 kinds에 쓴다)
KIND_KO = {'sweep': '쓸기(--p) 어긋남', 'text': '남은 초 글자 어긋남', 'none': '견준 것 없음', 'err': '안에서 오류', 'stop': '멈춤'}


def jo(w, pair):
    """조사 고르기: jo('앞 판', '과/와') → '앞 판과'. 받침이 있으면 앞 것, 없으면 뒤 것."""
    a, b = pair.split('/')
    c = w.rstrip()[-1:] if w else ''
    has = '가' <= c <= '힣' and (ord(c) - 0xAC00) % 28 != 0
    return w + (a if has else b)


def h16(obj):
    return hashlib.sha256(json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(',', ':')).encode()).hexdigest()[:16]


def open_fp(r):
    """판 열기 지문: launch → begin 사이 난수 수와 장면 지문들."""
    return h16({'pre': r.get('pre'), 'cps': r.get('cps')})


def scen_of(label):
    return next((sc for lb, sc in OPENS if lb == label), {})


def short(v, n=60):
    s = v if isinstance(v, str) else json.dumps(v, ensure_ascii=False, separators=(',', ':'))
    return s if len(s) <= n else s[:n] + '…'


def diff_paths(a, b, path='', out=None, limit=8):
    """두 값의 다른 곳을 경로로 적는다(앞 limit개)."""
    out = [] if out is None else out
    if len(out) >= limit:
        return out
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b)):
            if k not in a:
                out.append('%s.%s: (없음) → %s' % (path, k, short(b[k])))
            elif k not in b:
                out.append('%s.%s: %s → (없음)' % (path, k, short(a[k])))
            else:
                diff_paths(a[k], b[k], '%s.%s' % (path, k), out, limit)
            if len(out) >= limit:
                break
    elif isinstance(a, list) and isinstance(b, list):
        if len(a) != len(b):
            out.append('%s: 길이 %d → %d' % (path or '(전체)', len(a), len(b)))
        for i, (x, y) in enumerate(zip(a, b)):
            diff_paths(x, y, '%s[%d]' % (path, i), out, limit)
            if len(out) >= limit:
                break
    elif a != b:
        out.append('%s: %s → %s' % (path or '(전체)', short(a), short(b)))
    return out


def changed(before, after, path='', out=None):
    """판 앞뒤 저장 값에서 바뀐 칸만 {경로: [앞, 뒤]}로 모은다."""
    out = {} if out is None else out
    if isinstance(before, dict) and isinstance(after, dict):
        for k in sorted(set(before) | set(after)):
            changed(before.get(k), after.get(k), path + '.' + k if path else k, out)
    elif before != after:
        out[path] = [before, after]
    return out


def resolve_prev(spec, no_prev=False):
    """옛 이름(다른 도구가 가져다 쓴다). tlib.resolve_prev와 같다. no_prev거나 spec이 비면 ('', '')."""
    if no_prev or not spec:
        return '', ''
    return _resolve(spec)


def load_known():
    try:
        with open(KNOWN_PATH, encoding='utf-8') as f:
            return {k['id']: k for k in json.load(f).get('known', [])}
    except (OSError, ValueError):
        return {}


class Side:
    """한 판(지금 · 앞 판)을 띄우고 장면을 돌린다. 크기마다 컨텍스트를 하나씩 둔다."""

    def __init__(self, name, root, br, rm=False):
        self.name, self.root, self.br, self.rm = name, root, br, rm
        self.srv = serve(root)
        self.ctx = {}
        self.errors = []

    def close(self):
        for c in self.ctx.values():
            try:
                c.close()
            except Exception:
                pass
        self.srv.shutdown()

    def context(self, size='390x844'):
        if size not in self.ctx:
            c = new_context(self.br, size, **({'reduced_motion': 'reduce'} if self.rm else {}))
            c.add_init_script(PUMP_JS)
            self.ctx[size] = c
        return self.ctx[size]

    def page(self, size='390x844', query='', fresh=True, name='시험', label=''):
        pg = self.context(size).new_page()
        boot(pg, self.srv.url, query, fresh=fresh, store=OPEN_STORE if fresh else None, name=name if fresh else None,
             errors=self.errors, label=label or self.name, settle=300)
        pg.evaluate(FC_JS)
        return pg

    def open_match(self, pg, scen, auto=True, every=0, maxcp=0):
        got = pg.evaluate(SETUP_JS, dict(scen, rm=self.rm))
        pg.evaluate(LAUNCH_JS, {'auto': auto, 'every': every, 'maxCp': maxcp})
        if not until(pg, "()=>running&&__F.began>0", 6000, 50):
            raise RuntimeError('판이 열리지 않았다')
        return got

    @staticmethod
    def pump(pg, n, stop="()=>!!over", js_on_frame=None):
        # 끝내는 조건 · 장면마다 부를 것은 이 evaluate 안에서 바로 함수로 만든다(페이지의 CSP가 실행 중 eval을 막는다)
        return pg.evaluate("async([n,stop,of])=>__fc.pump(n,stop?(0,eval)(stop):null,of?(0,eval)(of):null)", [n, stop, js_on_frame])


def run_open(side, scen, steps, size='390x844'):
    pg = side.page(size)
    try:
        got = side.open_match(pg, scen, auto=True, every=60, maxcp=steps // 60)
        side.pump(pg, steps + 5, "()=>__F.steps>=%d||!!over" % steps)
        r = pg.evaluate("()=>({cps:__F.cps,err:__F.err,steps:__F.steps,over:!!over,pre:__F.pre,picked:[me&&me.key,foe&&foe.key]})")
        r['rm'] = got.get('rm')
    finally:
        pg.close()
    return r


def run_team(side, scen, limit):
    pg = side.page()
    try:
        before = json.loads(pg.evaluate(DUMP_JS))
        side.open_match(pg, scen, auto=True, every=600, maxcp=99)
        n = side.pump(pg, limit, "()=>!!over")
        fin = pg.evaluate("()=>({end:__F.end,err:__F.err,steps:__F.steps,over:!!over,pre:__F.pre})")
        # 결과 창은 끝난 뒤 0.9초(실제 시간)에 뜨고, 업적 확인은 그 앞뒤 타이머로 돈다. 장면은 멈춘 채 기다린다
        shown = until(pg, "()=>!$('res').hidden", 4000, 100)
        pg.wait_for_timeout(700)
        after = json.loads(pg.evaluate(DUMP_JS))
        title = pg.evaluate("()=>{ const t=document.getElementById('r-title'); return t?t.textContent:''; }")
    finally:
        pg.close()
    fin.update({'frames': n, 'shown': shown, 'title': title, 'settle': changed(before, after)})
    return fin


def run_sweep(side, steps=480):
    """2대2에서 내 캐릭터를 컴퓨터가 움직이며 스킬을 쓰는 동안, 정해 둔 장면에 멈칫 · 대기 줄이기 · 초기화 · 처치 · 궁극기를 넣는다."""
    pg = side.page()
    try:
        side.open_match(pg, dict(m=1, n=2, al=['castor'], fo=['mente']), auto=True)
        pg.evaluate(SWEEP_JS, False)
        pg.evaluate("""()=>{ const S=__F.sched, near=()=>foes(me)[0];
            const castAll=()=>{ for(const s of ['n1','n2','aw','x1','x2','x3','x4','crouch']) if(me.c.skills[s]&&!(me.cd[s]>0)) cast(me,s); };
            S[150]=castAll;
            S[200]=()=>{ castAll(); const f=near(); if(f) damage(me,f,22,'시험 타격'); };                 /* 타격 멈칫(주는 쪽) */
            S[215]=()=>{ const f=near(); if(f) damage(f,me,24,'시험 타격'); };                            /* 타격 멈칫(받는 쪽) */
            S[230]=()=>{ const f=near(); if(f) damage(me,f,30,'시험 타격'); };
            S[260]=()=>{ castAll(); for(const s in me.cd) if(me.cd[s]>1) me.cd[s]*=0.4; };               /* 대기 줄이기 */
            S[300]=castAll;
            S[330]=()=>{ for(const s in me.cd) me.cd[s]=0; me.ultUsed=false; };                         /* 대기 초기화 */
            S[335]=castAll;
            S[360]=()=>{ const f=near(); if(f) damage(me,f,99999,'시험 처치'); };                         /* 처치 느려짐 */
            S[380]=()=>{ const k=me.c.skills.ult; if(k&&!me.ultUsed&&!(me.cd.ult>0)){ const c0=k.can; k.can=null; try{ cast(me,'ult'); } finally { k.can=c0; } } };   /* 궁극기 느려짐 */
            S[420]=castAll; }""")
        side.pump(pg, steps, "()=>!!over||__F.steps>=%d" % steps, "()=>__SW.frame()")
        r = pg.evaluate(SWEEP_OUT)
    finally:
        pg.close()
    return r


def run_guest_sweep(side, secs=4.5):
    """?bc로 방장 · 손님 두 탭을 한 컨텍스트에 띄워 1대1을 열고, 손님이 스킬을 쓴 뒤 손님 화면의 쓸기를 본다(실제 시간)."""
    H = side.page(query='?bc', name='방장', label=side.name + ' 방장')
    G = None
    try:
        H.evaluate("()=>{ PF.open=true; sel.me='ross'; $('n-host').click(); }")
        if not until(H, '()=>NET.host&&!!NET.code', 8000):
            raise RuntimeError('방이 열리지 않았다')
        code = H.evaluate('()=>NET.code')
        G = side.page(query='?bc&room=' + code, fresh=False, label=side.name + ' 손님')
        G.evaluate("()=>{ const n=document.getElementById('n-name'); if(n) n.value='손님'; PF.open=true; $('n-join').click(); }")
        if not until(G, '()=>NET.client&&NET.players.length>1', 8000):
            raise RuntimeError('손님이 방에 들어오지 못했다')
        G.evaluate("()=>{ slot='me'; pickCh('ei'); }")
        H.wait_for_timeout(500)
        H.evaluate("()=>{ OPT.q='high'; setMode(1); teamN=1; save(); }")
        H.wait_for_timeout(500)
        H.evaluate("()=>{ $('start').click(); $('start').click(); }")
        if not (until(H, '()=>running&&NET.live', 8000) and until(G, '()=>running&&NET.playing&&!!me', 8000)):
            raise RuntimeError('판이 시작되지 않았다')
        G.wait_for_timeout(1700)           # 3 · 2 · 1이 지나도록
        G.evaluate(SWEEP_JS, True)
        G.wait_for_timeout(300)
        G.evaluate("()=>{ for(const s of ['n1','n2','aw']) cast(me,s); held.b=true; }")
        G.wait_for_timeout(int(secs * 1000 * 0.6))
        G.evaluate("()=>{ held.b=false; }")
        G.wait_for_timeout(int(secs * 1000 * 0.4))
        r = G.evaluate(SWEEP_OUT)
        # 손님 지연 시간 글(#ping28)이 상대 이름 · ≡ · 빠른 채팅을 덮지 않는지(글을 길게 채워 잰다)
        r['ping'] = G.evaluate("""()=>{ const p=document.getElementById('ping28'); if(!p) return {none:1}; const h=p.hidden,t=p.textContent; p.hidden=false; p.textContent='지연 999ms';
          const a=p.getBoundingClientRect(),hit=[]; for(const q of ['#hb-foe .nm','#hb-me .nm','#menu','#qcb']){ const n=document.querySelector(q); if(!n||!n.offsetParent) continue; const b=n.getBoundingClientRect();
            if(!(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top)) hit.push(q); }
          p.hidden=h; p.textContent=t; return {hit,box:[Math.round(a.left),Math.round(a.top),Math.round(a.right),Math.round(a.bottom)]}; }""")
    finally:
        for pg in (G, H):
            if pg:
                try:
                    pg.close()
                except Exception:
                    pass
    return r


def run_short(side):
    pg = side.page()
    try:
        side.open_match(pg, dict(m=1, n=1), auto=False)
        pg.evaluate(SHORT_JS)
        # 페이지의 CSP가 실행 중 eval을 막으므로, 할 일은 이 evaluate 글 안에 바로 적는다
        pg.evaluate('()=>{ const S=__F.sched; ' + ' '.join(
            'S[%d]=()=>{ __SH.arm(%s,%s); %s; };' % (at, json.dumps('s%d' % i), json.dumps(w, ensure_ascii=False), js)
            for i, (nm, at, js, w) in enumerate(SHORTS)) + ' }')
        side.pump(pg, 330, "()=>!!over||__F.steps>=320", "()=>__SH.frame()")
        r = pg.evaluate("()=>({watch:__SH.watch,frames:__SH.frames,err:__F.err,floats:__SH.floats.slice(0,80)})")
    finally:
        pg.close()
    return r


MENU_JS = """()=>{ const m=document.getElementById('menu'); if(!m) return {ok:false,why:'≡가 없다'};
    const r=m.getBoundingClientRect(), cs=getComputedStyle(m); if(cs.display==='none'||cs.visibility==='hidden'||r.width<1||r.height<1) return {ok:false,why:'≡가 보이지 않는다'};
    const x=r.left+r.width/2, y=r.top+r.height/2, e=document.elementFromPoint(x,y);
    const hit=!!e&&(e===m||m.contains(e)); let who=''; if(e){ const o=e.closest('[id]'); who=(o?'#'+o.id:e.tagName.toLowerCase()); }
    return {ok:hit,x,y,who,w:Math.round(r.width),h:Math.round(r.height),land:document.body.classList.contains('land')}; }"""


def run_menu(side, sizes):
    out = []
    for size in sizes:
        pg = side.page(size)
        try:
            side.open_match(pg, dict(m=1, n=1), auto=False)
            side.pump(pg, 4, None)
            touch = pg.evaluate("()=>navigator.maxTouchPoints>0")
            for lefty in (0, 1):
                for fst in (1, 0):
                    # 설정 화면이 하는 것과 같이: OPT 값을 바꾸고 그 설정의 apply를 부른다
                    pg.evaluate("""([l,f])=>{ for(const [k,v] of [['lefty',l],['fst',f]]){ const S=SETTINGS.find(x=>x.k===k); OPT[k]=v; if(S&&S.apply) S.apply(); } }""", [lefty, fst])
                    side.pump(pg, 2, None)
                    pg.wait_for_timeout(60)
                    st = pg.evaluate(MENU_JS)
                    tap = None
                    if st.get('x') is not None:
                        if touch:
                            pg.touchscreen.tap(st['x'], st['y'])
                        else:
                            pg.mouse.click(st['x'], st['y'])
                        pg.wait_for_timeout(80)
                        tap = pg.evaluate("()=>!document.getElementById('pause').hidden&&paused")
                        pg.evaluate("()=>{ const b=document.getElementById('p-resume'); if(b&&!document.getElementById('pause').hidden) b.click(); held.b=false; stick.x=stick.y=0; }")
                    out.append({'size': size, 'lefty': lefty, 'fst': fst, 'hit': bool(st.get('ok')), 'tap': tap,
                                'who': st.get('who') or st.get('why', ''), 'land': st.get('land'), 'touch': touch})
        finally:
            pg.close()
    return out


def guard(fn, *a):
    try:
        return fn(*a)
    except Exception as e:
        return {'error': str(e).split('\n')[0][:300]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--prev', default=None, help='견줄 앞 판: 사본 폴더 또는 git:참조(예: git:main). 주지 않으면 tlib.PREV_DEFAULT(AETHER_PREV 또는 git:main)'
                    '이고, 그것을 찾지 못하면 앞 판 견주기를 건너뛴다')
    ap.add_argument('--no-prev', action='store_true', help='앞 판 없이 지금 판만 본다')
    ap.add_argument('--root', default='', help='점검할 폴더(기본은 이 저장소)')
    ap.add_argument('--quick', action='store_true', help='짧게(판 열기 240장면 · 움직임 줄이기 · 가로 덤 빼기 · ≡는 가로만)')
    ap.add_argument('--steps', type=int, default=0, help='판 열기에서 돌릴 장면 수(60의 배수, 기본 360 · --quick 240)')
    ap.add_argument('--twice', action='store_true', help='지금 판을 한 번 더 돌려 같은지도 본다(도구 흔들림 점검)')
    ap.add_argument('--strict', action='store_true', help='알려진 문제도 실패로 친다')
    ap.add_argument('--only', default='', help='고른 점검만(예: 1,2,5)')
    ap.add_argument('--json', default='', help='기계가 읽을 결과를 쓸 파일')
    a = ap.parse_args()
    root = os.path.abspath(a.root or ROOT)
    prev, why = prev_arg(a.prev, a.no_prev)
    if prev is None:
        print(why, '(--prev로 폴더나 git:참조를 주거나 --no-prev로 지금 판만 본다)')
        print('실패')
        sys.exit(1)
    if why:
        print(why, flush=True)
    only = set(x.strip() for x in a.only.split(',') if x.strip()) or {'1', '2', '3', '4', '5'}
    steps = a.steps or (240 if a.quick else 360)
    steps = max(60, steps - steps % 60)
    sizes = ['844x390'] if a.quick else MENU_SIZES
    known = load_known()
    t_start = time.time()

    # (이름, 폴더, 움직임 줄이기, 돌릴 점검)
    sides = [('지금', root, False, only)]
    if prev:
        sides.append(('앞 판', prev, False, only))
    if a.twice:
        sides.append(('지금 다시', root, False, only & {'1', '2'}))
    if '1' in only and not a.quick:
        sides.append(('지금 · 움직임 줄이기', root, True, {'1'}))
    R = {nm: {} for nm, *_ in sides}
    with sync_playwright() as p:
        br = launch(p)
        for nm, rt, rm, parts in sides:
            S = Side(nm, rt, br, rm=rm)
            t0 = time.time()
            try:
                if '1' in parts:
                    R[nm]['open'] = {label: guard(run_open, S, scen, steps) for label, scen in OPENS}
                    if not a.quick:
                        R[nm]['open'][OPEN_LAND[0]] = guard(run_open, S, OPEN_LAND[1], steps, OPEN_LAND[2])
                if '2' in parts:
                    R[nm]['team'] = {label: guard(run_team, S, scen, 60 * 180) for label, scen in TEAMS}
                if '3' in parts:
                    R[nm]['sweep'] = guard(run_sweep, S)
                    R[nm]['sweep_guest'] = guard(run_guest_sweep, S)
                if '4' in parts:
                    R[nm]['short'] = guard(run_short, S)
                if '5' in parts:
                    m = guard(run_menu, S, sizes)
                    R[nm]['menu'] = m if isinstance(m, list) else [m]
            finally:
                R[nm]['errors'] = S.errors[:20]
                S.close()
            print('  %s: 다 돌렸다(%.0f초)' % (nm, time.time() - t0), flush=True)
        br.close()

    lines, fails, known_out = [], [], []
    cur = R['지금']
    lines.append('지금: %s' % root + (' · 앞 판: %s' % prev_label(prev) if prev else ' · 앞 판 없음(견주기 건너뜀)'))
    if why:
        lines.append(why)
    others = [nm for nm in ('앞 판', '지금 다시', '지금 · 움직임 줄이기') if nm in R]

    def verdict(cid, ok, label, note, kinds=None):
        """알려진 문제면 실패 대신 「알려진 문제」로 돌린다. (줄 머리, 실패로 칠지)
        알려진 문제에 kinds(증상 목록)가 적혀 있으면 그 증상만 알려진 것으로 본다. 다른 증상(kinds 밖)이 함께 나오면 새 실패다."""
        if cid in known:
            allow = set(known[cid].get('kinds') or [])
            outside = sorted(set(kinds or ()) - allow) if (allow and not ok) else []
            known_out.append({'id': cid, 'name': known[cid].get('name', label), 'ok': ok, 'note': note, 'outside': outside})
            if ok:
                return '  ✓ ', False
            if outside:
                return '  ✗(알려진 문제 밖의 증상: %s) ' % ', '.join(KIND_KO.get(x, x) for x in outside), True
            return '  ✗(알려진 문제) ', bool(a.strict)
        return ('  ✓ ' if ok else '  ✗ '), not ok

    # 1. 판 열기
    if '1' in only:
        lines.append('\n1. 판 열기 일곱 + 무작위 고르기 (%d장면 · 60장면마다 지문 · launch → begin 난수%s)' % (steps, '' if a.quick else ' · 움직임 줄이기를 켠 판과도 견줌'))
        labels = [x for x, _ in OPENS] + ([] if a.quick else [OPEN_LAND[0]])
        for label in labels:
            c = cur.get('open', {}).get(label, {})
            notes, ok = [], 'error' not in c
            if 'error' in c:
                notes.append('지금 판에서 멈췄다: ' + c['error'])
            for other in others:
                o = R[other].get('open', {}).get(label)
                if o is None or 'error' in c:
                    continue
                if 'error' in o:
                    ok = False
                    notes.append('%s 멈췄다: %s' % (other + '에서', o['error']))
                    continue
                A, B = o.get('cps') or [], c.get('cps') or []
                if o.get('pre') != c.get('pre'):
                    ok = False
                    notes.append('%s 다르다 — 판 열기(launch → begin)에서 부른 난수 %s → %s번(판을 여는 겹이 난수를 더 · 덜 부른다)' % (
                        jo(other, '과/와'), o.get('pre'), c.get('pre')))
                if h16(A) != h16(B):
                    ok = False
                    where = '지문 수가 다르다(%d → %d)' % (len(A), len(B))
                    for x, y in zip(A, B):
                        if h16(x) != h16(y):
                            where = '%s장면째부터: %s' % (x.get('step'), ' / '.join(diff_paths(x, y, limit=4)))
                            break
                    notes.append('%s 다르다 — %s' % (jo(other, '과/와'), where))
            if c.get('err'):
                ok = False
                notes.append('안에서 오류: ' + '; '.join(c['err'][:3]))
            cps = c.get('cps') or []
            if 'error' not in c and len(cps) != steps // 60:
                notes.append('지문 %d개뿐(판이 일찍 끝남)' % len(cps))
            last = cps[-1] if cps else {}
            desc = ('지문 %s · 판 열기 난수 %s번 · 난수 %s번 · 캐릭터 %d%s' % (open_fp(c), c.get('pre'), last.get('rn', '-'), len(last.get('ents', [])),
                    (' · 고른 것 ' + ' 대 '.join(str(x) for x in c.get('picked') or [])) if scen_of(label).get('meRnd') else '')) if last else ''
            same = ' · ' + ' · '.join(jo(x, '과/와') + ' 같음' for x in others if R[x].get('open', {}).get(label)) if ok and others else ''
            head, bad = verdict('open:' + label, ok, label, '; '.join(notes))
            lines.append(head + '%s: %s%s%s' % (label, desc, same, (' — ' + ' · '.join(notes)) if notes else ''))
            if bad:
                fails.append('판 열기 · ' + label)
        rmv = R.get('지금 · 움직임 줄이기', {}).get('open', {}).get('1대1 단판', {})
        if rmv and 'error' not in rmv:
            lines.append('  (움직임 줄이기: 브라우저 reduced-motion%s)' % (' + 설정 rm=%s' % rmv['rm'] if rmv.get('rm') is not None else '만 · 설정에 rm이 아직 없다'))

    # 2. 팀 지문
    if '2' in only:
        lines.append('\n2. 팀 지문 (섬멸전을 끝까지 · 정산까지)')

        def team_fp(r):
            return h16({'end': r.get('end'), 'settle': r.get('settle'), 'pre': r.get('pre')})
        for label, _ in TEAMS:
            c = cur.get('team', {}).get(label, {})
            notes, ok = [], 'error' not in c
            if 'error' in c:
                notes.append('지금 판에서 멈췄다: ' + c['error'])
            for other in others:
                o = R[other].get('team', {}).get(label)
                if o is None or 'error' in c:
                    continue
                if 'error' in o:
                    ok = False
                    notes.append('%s 멈췄다: %s' % (other + '에서', o['error']))
                    continue
                if team_fp(o) != team_fp(c):
                    ok = False
                    d = diff_paths(o.get('end'), c.get('end'), '끝', limit=3) or diff_paths(o.get('settle'), c.get('settle'), '정산', limit=3) \
                        or ['판 열기(launch → begin) 난수 %s → %s번' % (o.get('pre'), c.get('pre'))]
                    notes.append('%s 다르다 — %s' % (jo(other, '과/와'), ' / '.join(d) or '지문이 다르다'))
            if 'error' not in c:
                if not c.get('over'):
                    ok = False
                    notes.append('%d장면 안에 끝나지 않았다' % c.get('frames', 0))
                if not c.get('shown'):
                    ok = False
                    notes.append('결과 창이 뜨지 않았다')
                if c.get('err'):
                    ok = False
                    notes.append('안에서 오류: ' + '; '.join(c['err'][:3]))
            e = c.get('end') or {}
            ov = e.get('over') or {}
            desc = ''
            if 'error' not in c:
                desc = '이긴 편 %s · %s초 · 처치 %s · 결과 「%s」 · 정산 칸 %d곳 바뀜 · 지문 %s' % (
                    {0: '우리 편', 1: '상대 편'}.get(ov.get('w'), '없음'), ov.get('t', '-'), ':'.join(str(x) for x in e.get('score', [])),
                    c.get('title', ''), len(c.get('settle') or {}), team_fp(c))
            same = ' · ' + ' · '.join(jo(x, '과/와') + ' 같음' for x in others if R[x].get('team', {}).get(label)) if ok and others else ''
            head, bad = verdict('team:' + label, ok, label, '; '.join(notes))
            lines.append(head + '%s: %s%s%s' % (label, desc, same, (' — ' + ' · '.join(notes)) if notes else ''))
            if bad:
                fails.append('팀 지문 · ' + label)

    def sweep_line(r, guest):
        if 'error' in r:
            return False, '멈췄다 — ' + r['error'], {'stop'}
        if guest:
            exercised = r.get('samples', 0) > 0
            desc = '%d장면 · 단추 %s · 견준 수 %d · 가장 큰 차이 %.1f%% · 남은 초 글자 %d번 확인' % (
                r.get('n', 0), ','.join(r.get('slots', [])), r.get('samples', 0), 100 * r.get('maxDev', 0), r.get('cool', 0))
        else:
            exercised = r.get('slow', 0) > 0 and r.get('stop', 0) > 0 and r.get('jumps', 0) > 0 and r.get('ult', 0) > 0 and r.get('samples', 0) > 0
            desc = '%d장면 · 단추 %s · 견준 수 %d · 가장 큰 차이 %.1f%% · 느려진 장면 %d(궁극기 %d) · 멈칫 장면 %d · 대기가 줄어든 번 %d · 남은 초 글자 %d번 확인' % (
                r.get('n', 0), ','.join(r.get('slots', [])), r.get('samples', 0), 100 * r.get('maxDev', 0), r.get('slow', 0), r.get('ult', 0),
                r.get('stop', 0), r.get('jumps', 0), r.get('cool', 0))
        note, kinds = [], set()
        if r.get('bad'):
            note.append('쓸기가 어긋남: ' + '; '.join('%s %d장면째 %s' % tuple(x) for x in r['bad'][:3]))
            kinds.add('sweep')
        if r.get('txtBad'):
            note.append('남은 초 글자가 어긋남: ' + '; '.join('%s %d장면째 %s' % tuple(x) for x in r['txtBad'][:3]))
            kinds.add('text')
        if not exercised:
            note.append('견줄 장면이 다 나오지 않았다(느려짐 · 멈칫 · 대기 줄이기 · 궁극기)' if not guest else '견준 것이 없다')
            kinds.add('none')
        if r.get('err'):
            note.append('안에서 오류: ' + '; '.join(r['err'][:3]))
            kinds.add('err')
        ok = not r.get('bad') and not r.get('txtBad') and exercised and not r.get('err')
        return ok, desc + ((' — ' + ' · '.join(note)) if note else ''), kinds

    sides_abs = [nm for nm, *_ in sides if nm in ('지금', '앞 판')]
    # 3. 쓸기
    if '3' in only:
        lines.append('\n3. 쓸기 (대기 표시 ±3%)')
        for key, title, guest in (('sweep', '혼자 2대2', False), ('sweep_guest', '함께 하기 손님', True)):
            for nm in sides_abs:
                ok, text, kinds = sweep_line(R[nm].get(key, {}), guest)
                if nm == '지금':
                    head, bad = verdict(key, ok, title, text, kinds)
                    if bad:
                        fails.append('쓸기 · ' + title)
                else:
                    head = '  ✓ ' if ok else '  · '
                lines.append(head + '%s · %s: %s' % (title, nm, text))
        pg = R.get('지금', {}).get('sweep_guest', {}).get('ping')
        if pg and not pg.get('none'):
            if pg.get('hit'):
                fails.append('손님 지연 글 겹침')
                lines.append('  ✗ 손님 지연 시간 글이 덮는다: %s (칸 %s)' % (', '.join(pg['hit']), pg.get('box')))
            else:
                lines.append('  ✓ 손님 지연 시간 글이 상대 이름 · ≡ · 빠른 채팅을 덮지 않는다(칸 %s)' % pg.get('box'))

    # 4. 짧은 상태
    if '4' in only:
        lines.append('\n4. 짧은 상태 (0.1초보다 짧게)')
        for nm in sides_abs:
            r = R[nm].get('short', {})
            if 'error' in r:
                ok, text = False, '멈췄다 — ' + r['error']
            else:
                W, parts, bad = r.get('watch', {}), [], []
                for i, (label, at, js, w) in enumerate(SHORTS):
                    x = W.get('s%d' % i)
                    if not x:
                        bad.append(label + '(할 일이 돌지 않았다)')
                        continue
                    got = []
                    if w.get('chip'):
                        got.append('칩 %d장면' % x['chipN'])
                        if x['chipN'] < 1:
                            bad.append(label + ' · 칩이 안 보임')
                    if w.get('say'):
                        got.append('알림 %d번' % x['sayN'])
                        if x['sayN'] < 1:
                            bad.append(label + ' · 알림이 안 뜸')
                    if x['stN'] < 1:
                        bad.append(label + ' · 상태가 걸리지 않았다(시험이 잘못됨)')
                    parts.append('%s(%s · 걸린 장면 %d)' % (label, ', '.join(got), x['stN']))
                if r.get('err'):
                    bad.append('안에서 오류: ' + '; '.join(r['err'][:3]))
                ok, text = not bad, ' / '.join(parts) + ((' — ' + '; '.join(bad)) if bad else '')
            if nm == '지금':
                head, badf = verdict('short', ok, '짧은 상태', text)
                if badf:
                    fails.append('짧은 상태')
            else:
                head = '  ✓ ' if ok else '  · '
            lines.append(head + '%s: %s' % (nm, text))

    # 5. ≡ 단추
    if '5' in only:
        lines.append('\n5. ≡ 단추 (가운데 점 · 실제로 누르기)')
        for nm in sides_abs:
            M = R[nm].get('menu', [])
            if M and 'error' in M[0]:
                ok, text = False, '멈췄다 — ' + M[0]['error']
            else:
                badm = [m for m in M if not m['hit'] or not m['tap']]
                lab = lambda m: '%s%s · %s · %s' % (m['size'], ' 가로' if m.get('land') else '', '왼손' if m['lefty'] else '오른손', '떠다니는 스틱' if m['fst'] else '제자리 스틱')
                ok = bool(M) and not badm
                text = '%d가지 가운데 %d가지 맞음(%s)' % (len(M), len(M) - len(badm), ', '.join(sorted(set(m['size'] for m in M)))) + (
                    '' if not badm else ' — ' + '; '.join('%s: 가운데 %s%s' % (lab(m), m['who'], '' if m['tap'] else ' · 눌러도 멈춤 창이 안 열림') for m in badm[:6]))
            if nm == '지금':
                head, badf = verdict('menu', ok, '≡ 단추', text)
                if badf:
                    fails.append('≡ 단추')
            else:
                head = '  ✓ ' if ok else '  · '
            lines.append(head + '%s: %s' % (nm, text))

    if known_out:
        lines.append('\n알려진 문제(tools/fight_known.json · %s):' % ('실패로 친다' if a.strict else '결과만 적는다 · --strict면 실패'))
        for k in known_out:
            lines.append(('  ✓ 고쳐짐(목록에서 지울 때) ' if k['ok'] else '  ✗ ') + k['name']
                         + (' — 알려진 증상 밖의 실패가 함께 나왔다: %s' % ', '.join(KIND_KO.get(x, x) for x in k['outside']) if k.get('outside') else ''))
    errs = [e for nm in R for e in R[nm].get('errors', [])]
    if errs:
        lines.append('\n화면 오류:')
        lines += ['  - ' + e for e in errs[:10]]
        fails.append('화면 오류 %d건' % len(errs))
    lines.append('\n걸린 시간 %.0f초' % (time.time() - t_start))
    if fails:
        lines.append('실패 까닭: ' + ', '.join(fails))
    data = {'root': root, 'prev': prev_label(prev) if prev else '', 'steps': steps, 'quick': a.quick, 'only': sorted(only), 'strict': a.strict,
            'fails': fails, 'known': known_out,
            'open': {nm: {k: (open_fp(v) if 'cps' in v else None) for k, v in R[nm].get('open', {}).items()} for nm in R},
            'team': {nm: {k: (h16({'end': v.get('end'), 'settle': v.get('settle'), 'pre': v.get('pre')}) if 'error' not in v else None) for k, v in R[nm].get('team', {}).items()} for nm in R},
            'raw': R}
    sys.exit(report('fight_check', not fails, lines, a.json, data))


if __name__ == '__main__':
    main()
