"""에테르 흐름 · 상태 점검(flow_check).

앞 판 사본(--prev)과 지금(저장소, --root로 바꿀 수 있다)을 같은 조건으로 돌려, 놀이 흐름을 끝까지 지난 뒤의
상태(PF · QOL · TW · 저장 칸 전부 + 장면마다의 핵심 값)가 같은지 본다. 화면을 새로 그려도 셈은 그대로여야 하므로,
다르면 그 열쇠 경로(예: state.store.aetherProfile.coin)를 보여 준다.

같은 조건(앞 판 · 지금 · 몇 번을 돌려도 같은 결과가 나오게):
  - Math.random · crypto.getRandomValues를 정해진 수열로 바꾼다(장면마다 시작 전에 다시 심는다. 부른 횟수도 센다)
  - 시간은 Playwright의 가짜 시계(context.clock)로 멈춰 두고 도구가 정한 만큼만 흐르게 한다(장면 수 고정).
    tlib의 CLOCK_JS는 장면이 실제 rAF에 맞춰 가고 setTimeout이 실제 시간이라, 두 동작 사이에 몇 장면이 지나는지가
    그때그때 달라 상태가 흔들린다. 가짜 시계의 performance.now · rAF도 문서마다 1ms씩 어긋날 때가 있어 가짜 Date에서 다시 만든다
  - 소리(AudioContext)는 끈다: 오디오 시계는 실제 시간으로 가서 배경 음악 · 효과음이 난수를 부르는 횟수가 달라진다
  - CSS 움직임 길이는 0으로 한다(창이 열리는 fadein이 실제 시간으로 돌아 보이는지 판단이 흔들린다)
  - 같은 창 크기(1280×800 마우스), 그림 품질 낮음 · 화면 흔들림 끔 · 타격 멈칫 끔
  - 싸움은 smoke.py의 대전표(Bench)처럼 엔진을 화면 없이 한 걸음씩 돌린다(내 캐릭터도 컴퓨터가 몬다).
    속도를 올리거나 체력을 깎지 않는다. 판이 끝나면 시계를 흘려 결과 화면 · 보상 · 등반 정리가 제 차례로 돈다
  - 누르기는 페이지 안의 el.click()으로 한다(실제 포인터 사건은 저장 지키기 요청 같은 실제 비동기를 부른다)
  - 바깥 주소(글꼴 · 통계 …)는 막는다. 서비스 워커도 막는다

장면(--list로 목록):
  대전   1대1 단판 · 5판 3선승 · 태그매치 · 점령전 · 대돌격 · 레이드 · 연습
         (--quick이 아니면 섬멸전 5대5 · 점령전 3대3 · 대돌격 마왕 쪽 · 휴대폰 세로 1대1 · 휴대폰 가로 태그매치 더)
  성장   뽑기(10번 · 1번 · 재림 · 완성) · 등반 3층(보상 · 상인 · 3층 싸움) · 이야기 1장 · 오늘의 도전(어제 이긴 기록 이어짐) ·
         임무 받기 · 모두 받기 · 즐겨찾기 · 무작위 고르기 뒤 한 판
  첫 실행 처음 온 사람 · 돌아온 사람 · 판 번호가 바뀐 뒤 · 초대 링크(?room=ABCD, navigator.webdriver를 false로 덮어 사람처럼) ·
         자동 시험 / ?bc — 상태는 견주지 않고 어떤 창이 어떤 차례로 맨 위에 뜨는지(흐름)만 견준다(제목 별 그림 난수 때문).
         이름 창에 1글자를 넣으면 안내가 보이는지, 이름 칸에 칠 때 단축키가 먹지 않는지도 본다.
         사람처럼 연 장면은 연 뒤 시계를 짧게(HUMAN_BOOT_MS) 흘린다: 제목이 다 읽힌 뒤 1초면 저절로 넘어가므로(4.0) 흐름에 제목이 잡히게.
         제목이 누르지 않아도 1초쯤 뒤 저절로 넘어가는지는 검사 장면(first_title)이 따로 본다
  입력   캐릭터 찾기 · 방 코드 · 보상 코드 칸에 칠 때 단축키가 먹지 않는지(탭 · 창 · 고른 캐릭터가 그대로)
  미끼   저장 칸(aetherFriends · aetherQol.hist · aetherYuhui · aetherForge · aetherBuilds · aetherProfile 임무 글 · aetherTower) ·
         가져오기 글 · ?bc 가짜 방장(lobby 이름 · 방 요약 · chat · note) · 가짜 손님(hello 이름 · chat · 싸움 중 chat)에
         HTML 미끼를 직접 넣고 화면을 열어, window.__pwn이 생기지 않는지 · 미끼가 요소(id xq…, on… 속성)로 끼어들지 않는지.
         미끼 글이 글자로 화면에 닿았는지도 적는다(시험이 헛돌지 않게)
  저장   기록 탭을 연 뒤 파일로 내보내기 → 새 문맥에서 파일로 가져오기 → 칸마다 같은지 ·
         3.4.0 꼴 저장 글(마지막 탭 날글 포함, tools/fixtures/save_340.txt) 가져오기

판정: 상태 장면은 앞 판과 같아야 한다. 흐름 장면은 흐름이 같거나, 다른 곳이 tools/flow_known.json의 알려진 문제(고쳐짐) ·
바꾸기로 한 흐름(changes)으로 설명되어야 한다. 검사 장면은 검사가 모두 통과해야 한다(앞 판과 다른 값은 참고로 적는다).
지금 판에 스크립트 오류가 나도 실패다. 알려진 문제가 그대로면 「알려진 문제」로 적고 실패로 치지 않는다(--strict면 실패).
화면만 쓰는 저장 칸(flow_known.json의 ui_keys: aetherUI · aetherUiDev)과 화면만 쓰는 설정(ui_opts: aether1의 OPT.rm)은 상태를 견줄 때 뺀다.
상태 장면에는 둘을 더 본다.
  - 판 열기 난수(core): begin에 들어갈 때 그 장면에서 부른 난수 수. 판을 여는 겹(무작위 다시 뽑기 · 편성 고침)이나 새 화면이
    싸움 전에 Math.random을 더 · 덜 부르면, begin 안의 무작위 정렬이 수열을 다시 맞춰 끝 상태가 같아져도 여기서 보인다
  - 화면에 보인 보상 숫자 = 셈: 알림(toast) · 결과 창(#res) · [data-gain-coin] · [data-gain-star]에 보인 「코인 +N」 · 「별무리 +N」이
    모두 셈(earn()이 돌려준 보상, 또는 내 기록의 코인 · 별무리가 한 번에 바뀐 양)에 있어야 하고, earn()이 준 보상은 화면에 보여야 한다.
    새 정산 화면은 숫자 칸에 data-gain-coin · data-gain-star를 달면 글 모양과 상관없이 읽힌다(tools/ui_contract.json text_hooks)
앞 판: --prev를 주지 않으면 tlib.PREV_DEFAULT(환경 변수 AETHER_PREV, 없으면 git:main)를 꺼내 쓴다. 그것을 찾지 못하면
앞 판 견주기를 건너뛰고 그렇다고 적는다(검사만 판정한다). --prev를 줬는데 없으면 실패다.

쓰는 법(저장소 맨 위에서):
  python tools/flow_check.py --quick            # 2~3분(26장면). 앞 판(기본 git:main · AETHER_PREV로 바꾼다)과 견준다
  python tools/flow_check.py                    # 3~4분(33장면)
  python tools/flow_check.py --prev ../사본 --root . --json 결과.json
  python tools/flow_check.py --prev git:8090cfa # git의 그 커밋을 임시 폴더에 풀어 앞 판으로 쓴다
  python tools/flow_check.py --no-prev          # 앞 판 없이 지금 판만(검사만 판정)
  python tools/flow_check.py --only fight1,gacha --dump 상태폴더   # 일부 장면만 · 장면마다 날 결과(상태 전부)를 파일로
  python tools/flow_check.py --list             # 장면 목록
  python tools/flow_check.py --make-340 ../v340 # 3.4.0 사본으로 tools/fixtures/save_340.txt를 다시 만든다
화면을 옮겨 누를 단추가 바뀌면 장면 함수의 선택자(#hub-tw · [data-rw] · #sv-file …)에 새 것을 더한다(옛 것은 앞 판이 쓴다).
"""
import argparse, base64, json, os, re, sys, time, zlib

from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tlib import ROOT, serve, launch, boot, new_context, watch, until, dump_state, report, OPEN_STORE, prev_arg, prev_label  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
KNOWN_PATH = os.path.join(HERE, 'flow_known.json')
FIX340 = os.path.join(HERE, 'fixtures', 'save_340.txt')

T0 = 1796094000          # 가짜 시계의 시작: 2026-12-01 12:00 서울(초)
SIZE = '1280x800'        # 상태를 견주는 장면의 창 크기(마우스 · 화면 방식 자동)
BOOT_MS = 1000           # 연 뒤 시계를 흘리는 시간(여는 동안 건 타이머가 돈다)
HUMAN_BOOT_MS = 300      # 사람처럼(webdriver 숨김) 연 장면: 제목이 다 읽힌 뒤 1초면 저절로 넘어가므로 그보다 짧게 흘리고 흐름을 적는다
END_MS = 2500            # 판이 끝난 뒤 흘리는 시간(0.9초 결과 화면 · 등반 정리 · 결과 단추)
DT = 1 / 40              # 싸움 한 걸음(대전표와 같다)
STEP_CAP = 60000         # 한 판 걸음 상한(1,500초)
PRAC_STEPS = 1200        # 연습은 끝이 없으니 30초 돌리고 멈춤 → 그만두기
OLD_VER = '3.4.0'        # 「판 번호가 바뀐 뒤」: 저장 칸 속 지금 판 번호를 이것으로 바꿔 넣고 다시 연다

# 미끼: 요소로 끼어들면 id가 xq로 시작하는 요소가 생기거나 on… 속성에 __pwn이 남는다(CSP가 실행을 막아도 잡힌다)
BAIT = '<img id=xq1 src=x onerror=window.__pwn=1>'   # id를 앞에 둔다: 이름 칸(13자)에 잘려 들어가도 xq1이 남아 화면에 닿았는지 보인다
BAIT_MID = '<svg id=xq2 onload=window.__pwn=2>'   # 40자 칸(최근 전적 how)
BAIT_S = '<b id=xq3>'                             # 10자 · 24자 칸(유희 덱 이름 · 최근 전적 상대)

# 시험용 저장: 다 열린 저장(OPEN_STORE)에 고르는 칸 · 설정(그림 품질 낮음 · 흔들림 끔 · 멈칫 끔)을 더한다
FIXED_OPT = {'q': 'low', 'shake': 0, 'stop': 0, 'cap': 60}


def aether1(me='ross', foe='ei', m=1, teamN=1, diff=1, **opt):
    o = dict(FIXED_OPT)
    o.update(opt)
    return {'v': 3, 'sel': {'me': me, 'foe': foe, 'meR': False, 'foeR': False, 'al': [None] * 4, 'fo': [None] * 4},
            'diff': diff, 'm': m, 'teamN': teamN, 'gf': '전체', 'OPT': o, 'recent': [me, foe]}


def store_open(**kw):
    s = dict(OPEN_STORE)
    s['aether1'] = aether1(**kw)
    return s


# 돌아온 사람의 저장(가진 캐릭터 몇 · 재림 · 완성 조건을 채운 캐릭터 · 넉넉한 코인)
RICH_PF = {'w': 31, 'l': 12, 'streak': 2, 'coin': 30000, 'star': 200, 'xp': 900, 'pity': 12, 'palace': 1, 'tut': 1,
           'own': {'ei': 1, 'vira': 1, 'ross': 1, 'alpi': 1, 'castor': 1},
           'ch': {'ross': {'w': 16, 'l': 3}, 'ei': {'w': 15, 'l': 4}, 'vira': {'w': 2, 'l': 5}},
           'dup': {'ross': 3, 'ei': 3}, 'shard': {'vira': 4, 'mente': 6}}


def store_rich(**kw):
    return {'aetherWipe': '1.8.0', 'aetherSeen': '1', 'aetherName': '시험',
            'aetherProfile': dict(RICH_PF), 'aether1': aether1(**kw),
            'aetherQol': {'fav': ['ross'], 'hist': [{'t': (T0 - 3600) * 1000, 'w': 1, 'me': 'ross', 'foe': '에이', 'how': '1대1 단판', 'd': 31}], 'tw': []}}


# ───────────────────────── 페이지 안 도우미 ─────────────────────────
# 정해진 난수(SEED_JS와 같은 수열에서 시작) · 다시 심기 · 부른 횟수, crypto도 정해진 수열로
INIT_JS = r"""
(()=>{ let s=0x2545F491>>>0; const R=function(){ s^=s<<13; s>>>=0; s^=s>>>17; s^=s<<5; s>>>=0; R.n++; return s/4294967296; }; R.n=0;
  Math.random=R; window.__aeSeed=v=>{ s=(v>>>0)||0x2545F491; R.n=0; };
  /* 소리는 끈다: 오디오 시계(AudioContext.currentTime)는 실제 시간으로 가서, 배경 음악 · 효과음이 난수를 부르는 횟수가 그때그때 달라진다 */
  try{ window.AudioContext=undefined; window.webkitAudioContext=undefined; }catch(e){}
  /* 셈 엿보기: 내 기록(PF, 저장 칸을 Object.assign으로 풀어 만든다)이 생기는 순간부터 코인 · 별무리가 한 번에 바뀐 양을 모은다.
     여는 동안 치른 보상(업적 · 레벨)의 알림이 뒤늦게 떠도 셈과 견줄 수 있다. 값은 그대로 두고 바뀐 양만 적는다 */
  window.__fcInc={coin:[],star:[]};
  const OA=Object.assign; Object.assign=function(){ const r=OA.apply(this,arguments);
    try{ if(!window.__fcPF&&r&&typeof r==='object'&&'coin' in r&&'star' in r&&'own' in r&&'ach' in r&&'ch' in r){ window.__fcPF=r; Object.assign=OA;
        for(const k of ['coin','star']){ let v=r[k]; Object.defineProperty(r,k,{configurable:true,enumerable:true,get(){ return v; },
          set(x){ const d=x-v; if(typeof d==='number'&&d&&isFinite(d)) window.__fcInc[k].push(Math.round(d*1e6)/1e6); v=x; }}); } } }catch(e){}
    return r; };
  let c=0x9E3779B9>>>0; const nx=()=>{ c^=c<<13; c>>>=0; c^=c>>>17; c^=c<<5; c>>>=0; return c; };
  try{ const gv=crypto.getRandomValues.bind(crypto); crypto.getRandomValues=function(a){ if(a&&a.buffer&&a.BYTES_PER_ELEMENT){ const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength); for(let i=0;i<b.length;i++) b[i]=nx()&255; return a; } return gv(a); };
    if(crypto.randomUUID) crypto.randomUUID=function(){ let h=''; for(let i=0;i<32;i++) h+=(nx()&15).toString(16); return h.slice(0,8)+'-'+h.slice(8,12)+'-4'+h.slice(13,16)+'-a'+h.slice(17,20)+'-'+h.slice(20,32); }; }catch(e){}
  /* CSS 움직임(창이 열릴 때의 fadein 등)은 실제 시간으로 돌아 가짜 시계와 어긋난다. 시험에서는 길이를 0으로 해 늘 끝난 모습을 본다 */
  const css='*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important}';
  const put=()=>{ if(document.getElementById('__fc_css')||!document.documentElement) return; const st=document.createElement('style'); st.id='__fc_css'; st.textContent=css; (document.head||document.documentElement).appendChild(st); };
  put(); document.addEventListener('readystatechange',put); document.addEventListener('DOMContentLoaded',put);
  const vis=el=>{ if(!el||!el.isConnected) return false; for(let n=el;n&&n.nodeType===1;n=n.parentElement){ if(n.hidden) return false; const cs=getComputedStyle(n); if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0) return false; } const r=el.getBoundingClientRect(); return r.width>0&&r.height>0; };
  /* 창(겹): 이름을 아는 것과, body 바로 아래에 붙은 큰 고정 요소(새 화면에서 생기는 창도 잡는다) */
  const KNOWN=['title','nickv','patchv','welcome','renv','invv','resetv','tower','info','achv','bagv','jwv','keysv','chatv','res','pause','build','forge','bench','yh','sywin','twinv','revealv','coach'];
  const SKIP=new Set(['sel','app','toast','chat','pzb','pzs','stage','hud','menu']);
  const layers=()=>{ const W=innerWidth,H=innerHeight,out=[]; for(const id of KNOWN){ const el=document.getElementById(id); if(el&&vis(el)) out.push(el); }
    for(const el of document.body.children){ if(!el.id||KNOWN.includes(el.id)||SKIP.has(el.id)) continue; const cs=getComputedStyle(el); if(cs.position!=='fixed') continue; const r=el.getBoundingClientRect(); if(r.width*r.height<W*H*.45) continue; if(vis(el)) out.push(el); } return out; };
  window.__fc={ vis,
    q(sel){ for(const el of document.querySelectorAll(sel)) if(vis(el)) return el; return null; },
    click(sel){ const el=this.q(sel); if(!el) return false; el.click(); return true; },
    top(){ if(typeof running!=='undefined'&&running) return 'fight'; const L=layers(); const e=document.elementFromPoint(innerWidth/2,innerHeight/2);
      for(let n=e;n;n=n.parentElement) if(L.includes(n)) return n.id;
      const z=L.map(el=>[+getComputedStyle(el).zIndex||0,el]).sort((a,b)=>b[0]-a[0]); if(z.length&&z[0][0]>=40) return z[0][1].id;
      return 'menu:'+(typeof page!=='undefined'?page:'?'); },
    texts(){ const out=new Set(),w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ const t=n.nodeValue.replace(/\s+/g,' ').trim(); if(!t) continue; const p=n.parentElement; if(!p||p.closest('script,style')||!vis(p)) continue; out.add(t.slice(0,80)); } return [...out]; },
    /* 미끼가 요소로 끼어들었는지 */
    bait(){ const bad=[]; for(const el of document.querySelectorAll('[id^="xq"]')) bad.push('#'+el.id+'<'+el.tagName.toLowerCase()+'>');
      for(const el of document.querySelectorAll('*')) for(const a of el.attributes) if(/^on/i.test(a.name)&&/__pwn/.test(a.value)) bad.push(el.tagName.toLowerCase()+(el.id?'#'+el.id:'')+'['+a.name+']');
      return {pwn:window.__pwn===undefined?null:String(window.__pwn),bad:[...new Set(bad)].slice(0,8)}; },
    sig(){ const ci=document.getElementById('chat-in'); return {page:typeof page!=='undefined'?page:'',running:typeof running!=='undefined'&&!!running,top:this.top(),
      chat:!!(ci&&!ci.hidden),me:typeof sel!=='undefined'?sel.me:'',foe:typeof sel!=='undefined'?sel.foe:'',slot:typeof slot!=='undefined'?slot:'',mode:typeof mode!=='undefined'?mode:0,
      teamN:typeof teamN!=='undefined'?teamN:0,practice:typeof practice!=='undefined'&&!!practice,paused:typeof paused!=='undefined'&&!!paused,
      layers:layers().map(x=>x.id).sort().join(','),tab:(()=>{ try{ return localStorage.getItem('aetherTab')||''; }catch(e){ return ''; } })()}; } };
})();
"""

# 가짜 시계 바로잡기(시계를 건 뒤에 넣는다). Playwright 가짜 시계의 performance.now · rAF 장면 자리는 문서를 열 때 실제 시간에 따라
# 1ms씩 어긋나는 일이 있다(Date는 늘 같다). 그러면 0.9초 결과 화면 같은 타이머와 16ms 장면의 앞뒤가 바뀌어 그림 쪽 난수 횟수가 달라진다.
# 그래서 performance.now와 rAF를 가짜 Date에서 다시 만든다: 장면은 문서 시작부터 16ms마다, 시각은 늘 같은 값
CLOCK_FIX_JS = r"""
(()=>{ if(window.__fcClock) return; window.__fcClock=1; const D0=Date.now(),st=window.setTimeout,ct=window.clearTimeout,now=()=>Date.now()-D0;
  try{ performance.now=now; }catch(e){} try{ if(performance.now!==now) Object.defineProperty(performance,'now',{value:now,configurable:true,writable:true}); }catch(e){}
  window.requestAnimationFrame=function(cb){ const d=16-(now()%16); return st.call(window,()=>cb(now()),d); };
  window.cancelAnimationFrame=function(id){ ct.call(window,id); }; })();
"""

# 싸움을 화면 없이 한 걸음씩(대전표와 같은 방식: 내 캐릭터도 컴퓨터가 몬다)
DRIVE_JS = r"""([lim,dt])=>{ let n=0; while(!over&&n<lim){ if(me&&!me.dead){ think(me,dt); steer(me); stick.x=me.mv.x; stick.y=me.mv.y; } step(dt); n++; if(parts.length>60) parts.length=0; }
  return {n,over:!!over,running:!!running}; }"""

# 판이 끝난 뒤의 핵심 값
FIGHT_CORE_JS = r"""()=>{ const R=id=>{ const e=document.getElementById(id); return e?e.textContent.replace(/\s+/g,' ').trim():''; };
  return {결과:R('r-title'),결과창:!!document.getElementById('res')&&!document.getElementById('res').hidden,
    시간:over?Math.round(over.t*100)/100:null,이긴편:over&&over.winner?over.winner.team:null,
    처치:typeof score!=='undefined'&&Array.isArray(score)&&(mode>1||teamN>1)?score.join(':'):'',점령:typeof cap!=='undefined'&&Array.isArray(cap)&&mode===4?cap.join(':'):'',
    나:me?me.key:'',상대:foe?foe.key:'',편성:(typeof ents!=='undefined'?ents:[]).map(e=>e.key+'@'+e.team).join(' '),
    판:typeof mode!=='undefined'?mode:0,인원:typeof teamN!=='undefined'?teamN:0,연습:!!practice,난수:Math.random.n}; }"""

# 판 열기 · 보상 엿보기(연 뒤에 건다). 셈은 바꾸지 않고 기록만 한다
#  - begin에 들어갈 때 그 장면에서 부른 난수 수(판을 여는 겹이 난수를 더 · 덜 부르면 begin 안의 무작위 정렬이 수열을 다시 맞춰도 보인다)
#  - earn()이 돌려준 보상 · PF.coin · PF.star가 한 번에 바뀐 양(셈)
#  - 알림(toast)으로 부른 글 · #toast에 뜬 글 · 결과 창(#res) 글 · [data-gain-coin] · [data-gain-star](화면)
GAIN_JS = r"""()=>{ if(window.__fcGain) return true; const G=window.__fcGain={toasts:[],res:[],earn:[],inc:window.__fcInc||{coin:[],star:[]},begin:[]};
  if(typeof begin==='function'){ const B=begin; begin=function(){ G.begin.push(Math.random.n); return B.apply(this,arguments); }; }
  if(typeof earn==='function'){ const E=earn; earn=function(){ const g=E.apply(this,arguments); try{ G.earn.push({c:g?g.c:null,st:g?g.st:null}); }catch(e){} return g; }; }
  /* 내 기록을 Object.assign으로 만들지 않게 바뀌었으면(INIT_JS가 못 잡음) 지금 건다 */
  if(typeof PF==='object'&&PF&&window.__fcPF!==PF) for(const k of ['coin','star']){ try{ const d=Object.getOwnPropertyDescriptor(PF,k); if(!d||!('value' in d)) continue; let v=d.value;
      Object.defineProperty(PF,k,{configurable:true,enumerable:true,get(){ return v; },set(x){ const dv=x-v; if(typeof dv==='number'&&dv&&isFinite(dv)) G.inc[k].push(Math.round(dv*1e6)/1e6); v=x; }}); }catch(e){} }
  if(typeof toast==='function'){ const T=toast; toast=function(t){ try{ G.toasts.push(String(t)); }catch(e){} return T.apply(this,arguments); }; }
  const el=document.getElementById('toast');
  /* 알림 칸은 잇달아 온 알림을 줄바꿈으로 이어 보인다: 줄마다 따로 모은다 */
  if(el) new MutationObserver(()=>{ for(const t0 of String(el.textContent).split('\n')){ const t=t0.replace(/\s+/g,' ').trim(); if(t&&!G.toasts.includes(t)) G.toasts.push(t); } }).observe(el,{childList:true,characterData:true,subtree:true});
  G.grab=()=>{ const r=document.getElementById('res'); if(r&&!r.hidden&&getComputedStyle(r).display!=='none'){ const t=r.textContent.replace(/\s+/g,' ').trim(); if(G.res[G.res.length-1]!==t) G.res.push(t); }
    for(const e of document.querySelectorAll('[data-gain-coin],[data-gain-star]')){ const d=e.dataset; G.res.push((d.gainCoin!=null?'코인 +'+d.gainCoin+' ':'')+(d.gainStar!=null?'별무리 +'+d.gainStar:'')); } };
  return true; }"""
GAIN_OUT = "()=>{ const G=window.__fcGain; if(!G) return null; G.grab(); return {toasts:G.toasts,res:G.res,earn:G.earn,inc:G.inc,begin:G.begin}; }"
COIN_RE = re.compile(r'코인\s*\+\s*([\d,]+)|\+\s*([\d,]+)\s*코인')
STAR_RE = re.compile(r'별무리(?:의 흔적)?\s*\+\s*([\d,]+)|\+\s*([\d,]+)\s*별무리')


def _nums(texts, rx):
    out = set()
    for t in texts:
        for m in rx.finditer(t or ''):
            v = (m.group(1) or m.group(2) or '').replace(',', '')
            if v.isdigit():
                out.add(int(v))
    return out


def gain_check(G):
    """화면에 보인 보상 숫자(코인 + · 별무리 +)가 셈과 맞는지. (검사 줄, 요약)
    보인 숫자는 모두 셈에서 나온 수(earn()이 돌려준 보상 또는 PF.coin · PF.star가 한 번에 바뀐 양)여야 하고,
    earn()이 준 코인 · 별무리(0보다 큰 것)는 화면 어딘가(알림 · 결과 창)에 보여야 한다."""
    if not G:
        return ('화면에 보인 보상 숫자가 셈과 맞다', False, '엿보기를 걸지 못했다'), {}
    texts = list(G.get('toasts') or []) + list(G.get('res') or [])
    sc, ss = _nums(texts, COIN_RE), _nums(texts, STAR_RE)
    ec = [e.get('c') for e in G.get('earn') or [] if isinstance(e.get('c'), (int, float)) and e.get('c') > 0]
    es = [e.get('st') for e in G.get('earn') or [] if isinstance(e.get('st'), (int, float)) and e.get('st') > 0]
    inc = G.get('inc') or {}
    calc_c = set(round(x) for x in ec) | set(round(x) for x in inc.get('coin') or [] if x > 0)
    calc_s = set(round(x) for x in es) | set(round(x) for x in inc.get('star') or [] if x > 0)
    bad = ['코인 +%s' % f'{n:,}' for n in sorted(sc - calc_c)] + ['별무리 +%d' % n for n in sorted(ss - calc_s)]
    miss = ['코인 +%s' % f'{round(n):,}' for n in ec if round(n) not in sc] + ['별무리 +%d' % round(n) for n in es if round(n) not in ss]
    bits = []
    if bad:
        bits.append('셈에 없는 숫자가 보였다: ' + ', '.join(bad[:4]) + ' (셈: 코인 ' + (', '.join(f'{n:,}' for n in sorted(calc_c)) or '없음') + ')')
    if miss:
        bits.append('받은 보상이 화면에 안 보인다: ' + ', '.join(miss[:4]))
    shown = '보인 숫자 코인 %s · 별무리 %s' % (', '.join(f'{n:,}' for n in sorted(sc)) or '없음', ', '.join(str(n) for n in sorted(ss)) or '없음')
    summ = {'보인 코인': sorted(sc), '보인 별무리': sorted(ss), 'earn': [[e.get('c'), e.get('st')] for e in G.get('earn') or []]}
    return ('화면에 보인 보상 숫자가 셈과 맞다', not bits, ' · '.join(bits) if bits else shown), summ


# 결과 장부(새 판에만 있다): 줄 합 = 합계 = 판 앞뒤 코인 차이. 앞 판에는 없으니 앞 판과 견주지 않고 지금 판 쪽만 본다
LEDGER_JS = r"""()=>{ if(typeof UI==='undefined'||!UI.res||!UI.res.ctx||!UI.vm||!UI.vm.resultVM) return null;
  const C=UI.res.ctx(),S=C&&C.snap; if(!S) return {none:1};
  const V=UI.vm.resultVM(C),L=V&&V.ledger,dc=PF.coin-S.coin,ds=PF.star-S.star;
  if(!L) return {kind:V&&V.kind,led:0,dc,ds};
  return {kind:V.kind,led:1,rc:L.rows.reduce((a,r)=>a+r.c,0),rs:L.rows.reduce((a,r)=>a+r.s,0),c:L.c,s:L.s,dc,ds,rows:L.rows.map(r=>r.k)}; }"""


def ledger_check(R):
    """결과 장부 검사 줄(새 판에만). 장부가 없는 갈래(연습 · 관전)는 코인 · 별무리가 그대로여야 한다."""
    if R is None:
        return None
    name = '결과 장부: 줄 합 = 합계 = 코인 · 별무리 차이'
    if R.get('none'):
        return (name, False, '판 앞 값을 찍지 못했다')
    if not R.get('led'):
        ok = not R.get('dc') and not R.get('ds')
        return (name, ok, '%s · 장부 없음 · 코인 차이 %s · 별무리 차이 %s' % (R.get('kind'), R.get('dc'), R.get('ds')))
    ok = R['rc'] == R['c'] == R['dc'] and R['rs'] == R['s'] == R['ds']
    return (name, ok, '%s · 코인 %s = %s = %s · 별무리 %s = %s = %s · 줄 %s' % (R.get('kind'), R['rc'], R['c'], R['dc'], R['rs'], R['s'], R['ds'], ','.join(R.get('rows') or [])))


LAYER_KO = {'title': '제목', 'nickv': '이름', 'patchv': '패치 내역', 'welcome': '조작법', 'renv': '이름 바꾸기', 'invv': '초대',
            'resetv': '기록 지우기', 'tower': '모험 창', 'info': '캐릭터 상세', 'achv': '업적', 'bagv': '가방 창', 'jwv': '주시 도감',
            'keysv': '조작키', 'chatv': '채팅', 'res': '결과', 'pause': '멈춤', 'fight': '싸움', 'revealv': '편성', 'coach': '첫 판 안내'}
PAGE_KO = {'play': '대전', 'chars': '캐릭터', 'net': '함께', 'yuhui': '유희', 'abyss': '나락', 'tomb': '무덤', 'bag': '가방', 'rec': '기록', 'opts': '설정'}


def ko_layer(x):
    if x.startswith('menu:'):
        p = x[5:]
        return '메뉴(%s)' % PAGE_KO.get(p, p)
    return LAYER_KO.get(x, '#' + x)


def seed_of(name):
    return zlib.crc32(name.encode()) & 0xffffffff


# ───────────────────────── 띄우기 ─────────────────────────
class Side:
    """한 판(앞 판 또는 지금)을 띄우는 쪽. 서버 하나와 브라우저를 함께 쓴다."""

    def __init__(self, key, label, root, br):
        self.key, self.label, self.root, self.br = key, label, os.path.abspath(root), br
        self.srv = serve(self.root)
        self.ver = ''

    def open(self, size=SIZE, query='', store=None, name='시험', webdriver=None, fresh=True, seed=None, tag='', t0=T0):
        ctx = new_context(self.br, size)
        origin = self.srv.origin
        ctx.route(lambda url: not url.startswith(origin) and not url.startswith('blob:') and not url.startswith('data:'),
                  lambda route: route.abort())
        ctx.add_init_script(INIT_JS)
        ctx.clock.install(time=t0)
        ctx.clock.pause_at(t0 + 2)
        ctx.add_init_script(CLOCK_FIX_JS)
        pg = ctx.new_page()
        g = Game(self, ctx, pg, tag)
        watch(pg, g.errors, ignore=('Failed to load resource', 'net::ERR', 'ERR_FAILED', 'peer', 'Peer'))
        boot(pg, self.srv.url, query=query, fresh=fresh, name=name, webdriver=webdriver, store=store, settle=0)
        g.js(GAIN_JS)        # 시계가 멈춘 채 다 읽힌 때에 건다(여는 동안 미뤄 둔 보상 · 알림도 잡는다)
        g.tick(HUMAN_BOOT_MS if webdriver is False else BOOT_MS)
        if not self.ver:
            self.ver = g.js("()=>typeof VER!=='undefined'?VER:''")
        if seed is not None:
            g.js('s=>__aeSeed(s)', seed)
        return g

    def close(self):
        try:
            self.srv.shutdown()
        except Exception:
            pass


class Game:
    """연 게임 하나(컨텍스트 · 페이지 · 오류 목록)."""

    def __init__(self, side, ctx, page, tag):
        self.side, self.ctx, self.page, self.tag = side, ctx, page, tag
        self.errors = []

    def js(self, code, arg=None):
        return self.page.evaluate(code) if arg is None else self.page.evaluate(code, arg)

    def tick(self, ms):
        """가짜 시계를 ms만큼 흘린다(그동안의 타이머 · 장면이 차례로 돈다)."""
        self.ctx.clock.run_for(int(ms))

    def click(self, sel):
        return bool(self.js('s=>__fc.click(s)', sel))

    def press(self, sel):
        """보이는 것을 먼저, 없으면 숨은 것이라도 누른다(화면을 상태로 쓰는 노드용)."""
        return bool(self.js('s=>{ const el=__fc.q(s)||document.querySelector(s); if(!el) return false; el.click(); return true; }', sel))

    def must(self, sel, what=''):
        if not self.click(sel):
            raise Step('누를 것을 찾지 못했다: %s%s' % (sel, (' (' + what + ')') if what else ''))

    def nav(self, p):
        """아래 탭을 누른다(없으면 goPage)."""
        if not self.click('#nav button[data-p="%s"]' % p):
            self.js('p=>goPage(p)', p)
        self.tick(200)

    def state(self):
        return dump_state(self.page, extra=('sel',), as_dict=True)

    def gain(self):
        """판 열기 난수 · 보상 엿보기 결과(GAIN_JS). 결과 창 글도 이때 한 번 더 모은다."""
        return self.js(GAIN_OUT)

    def finish(self, out, ledger=True):
        """장면 결과에 판 열기 난수(core)와 「화면에 보인 보상 숫자 = 셈」 검사를 붙인다."""
        G = self.gain()
        if G and G.get('begin'):
            out.setdefault('core', {})['판 열기 난수'] = G['begin']
        chk, summ = gain_check(G)
        out.setdefault('checks', []).append(chk)
        lc = ledger_check(self.js(LEDGER_JS)) if ledger else None   # 싸움이 결과 창으로 끝나는 장면만(등반은 제 화면에서 셈한다)
        if lc:
            out['checks'].append(lc)
        out['gain'] = dict(summ, toasts=(G or {}).get('toasts', [])[:20], res=[x[:200] for x in (G or {}).get('res', [])[:6]])
        return out

    def pf(self):
        return self.js('()=>JSON.parse(JSON.stringify(PF))')

    def fight(self, cap=STEP_CAP, quit_after=None):
        """싸움을 끝까지(또는 quit_after 걸음 뒤 멈춤 → 그만두기) 돌리고 결과 화면까지 흘린다. 걸음 수를 돌려준다."""
        # 판 열기에는 실제 비동기가 섞인다(손가락 기기의 전체 화면 · 방향 고정 요청). 시계를 흘리기 전에 실제 시간으로 먼저 기다려야
        # 판이 열리는 가짜 시각이 늘 같다. 그래도 안 열리면(1.5초 기다림 쪽이 이긴 경우) 그때 시계를 흘린다
        until(self.page, "()=>typeof running!=='undefined'&&running&&!!me", 3000, 50)
        k = 0
        while not self.js("()=>typeof running!=='undefined'&&running&&!!me") and k < 40:
            self.tick(100)
            k += 1
        if not self.js('()=>running&&!!me'):
            raise Step('판이 열리지 않았다')
        n = 0
        lim = quit_after if quit_after else cap
        while n < lim:
            r = self.js(DRIVE_JS, [min(4000, lim - n), DT])
            n += r['n']
            if r['over'] or not r['running']:
                break
        if quit_after and not self.js('()=>!!over'):
            self.js("()=>{ document.getElementById('menu').click(); }")
            self.js("()=>{ const b=document.getElementById('p-quit'); if(b){ b.click(); b.click(); } }")
        self.tick(END_MS)
        self.js("()=>{ if(window.__fcGain) __fcGain.grab(); }")   # 결과 창 글을 모은다(다음 판이 덮기 전에)
        return n

    def close(self):
        try:
            self.ctx.close()
        except Exception:
            pass


class Step(Exception):
    """장면을 이어 갈 수 없을 때(누를 것이 없다 · 판이 안 열린다 …)."""


# ───────────────────────── 견주기 ─────────────────────────
def diff(a, b, path='', out=None, cap=400):
    """두 JSON 값의 다른 곳을 (열쇠 경로, 앞, 지금) 목록으로."""
    if out is None:
        out = []
    if len(out) >= cap:
        return out
    if isinstance(a, dict) and isinstance(b, dict):
        for k in sorted(set(a) | set(b), key=str):
            p = path + '.' + str(k) if path else str(k)
            if k not in a:
                out.append((p, '(없음)', b[k]))
            elif k not in b:
                out.append((p, a[k], '(없음)'))
            else:
                diff(a[k], b[k], p, out, cap)
    elif isinstance(a, list) and isinstance(b, list):
        for i in range(max(len(a), len(b))):
            p = '%s[%d]' % (path, i)
            if i >= len(a):
                out.append((p, '(없음)', b[i]))
            elif i >= len(b):
                out.append((p, a[i], '(없음)'))
            else:
                diff(a[i], b[i], p, out, cap)
    elif a != b:
        out.append((path, a, b))
    return out


def short(v, n=70):
    s = v if isinstance(v, str) else json.dumps(v, ensure_ascii=False, sort_keys=True)
    return s if len(s) <= n else s[:n - 1] + '…'


def pf_brief(a, b):
    """싸움 · 성장 장면의 PF 변화 요약(사람이 읽는 줄)."""
    out = {}
    for k, nm in (('coin', '코인'), ('star', '별무리'), ('xp', '경험치')):
        d = (b.get(k) or 0) - (a.get(k) or 0)
        if d:
            out[nm] = round(d, 2)
    new = sorted(set(b.get('ach') or {}) - set(a.get('ach') or {}))
    if new:
        out['업적'] = new
    ms = (b.get('ms') or {})
    if ms.get('dl') is not None:
        out['임무'] = ' '.join('%s%s/%s%s' % (m.get('t'), m.get('p'), m.get('n'), '✓' if m.get('c') else '') for m in (ms.get('dl') or []) + (ms.get('wl') or []))
    ch = {k: v for k, v in (b.get('ch') or {}).items() if (a.get('ch') or {}).get(k) != v}
    if ch:
        out['숙련'] = ch
    if b.get('streak') != a.get('streak'):
        out['연승'] = b.get('streak')
    return out


# ───────────────────────── 장면 ─────────────────────────
# 장면 함수는 (Side) → {'core': {...}, 'state': {...}|None, 'flow': [...]|None, 'checks': [(이름, 맞는가, 덧말)], 'final': {...}}
# 여러 결과를 내는 장면은 {'items': {장면id: 결과}}를 돌려준다.

def fight_scene(m, teamN=1, me='ross', foe='ei', prac=False, size=SIZE, opt=None):
    def run(side):
        g = side.open(size=size, store=store_open(me=me, foe=foe, m=1, teamN=1, **(opt or {})), seed=seed_of('fight%d-%d' % (m, teamN)))
        try:
            a = g.pf()
            # 방식 · 인원은 판 설정 단추(#mode · #size, 화면을 상태로 쓰는 노드라 숨어 있어도 누른다)로 고른다. 없으면 setMode
            if not g.press('#mode [data-m="%d"]' % m):
                g.js('m=>setMode(m)', m)
            if teamN != 1 and m not in (5, 6, 7) and not prac:
                if not g.press('#size [data-n="%d"]' % teamN):
                    g.js('n=>{ teamN=n; save(); }', teamN)
            g.tick(200)
            g.must('#start', '싸우기')
            steps = g.fight(quit_after=PRAC_STEPS if prac else None)
            core = g.js(FIGHT_CORE_JS)
            core['걸음'] = steps
            b = g.pf()
            core.update(pf_brief(a, b))
            return g.finish({'core': core, 'state': g.state(), 'errors': g.errors})
        finally:
            g.close()
    return run


def gacha_scene(side):
    st = store_rich()
    g = side.open(store=st, seed=seed_of('gacha'))
    try:
        a = g.pf()
        g.nav('bag')
        log = []
        g.must('#bag [data-pull="10"]', '10번 뽑기')
        g.tick(4000)
        log.append('10번:' + ','.join(g.js("()=>[...document.querySelectorAll('#tw-body .gc b')].map(x=>x.textContent)")))
        g.must('#ga-skip', '결과 보기')
        g.tick(300)
        g.must('#tw-body [data-pull="1"]', '1번 더')
        g.tick(1500)
        log.append('1번:' + ','.join(g.js("()=>[...document.querySelectorAll('#tw-body .gc b')].map(x=>x.textContent)")))
        g.must('#ga-skip', '결과 보기')
        g.tick(300)
        g.must('#tw-out', '가방으로')
        g.tick(300)
        if g.js("()=>!!document.querySelector('#bag .ae-ga')"):
            # 4.0 뽑기 탭: 「곧 재림 · 곧 완성」 줄의 단추를 바로 누르고, 뜬 전후 카드(#ae-momentv)를 닫는다. 시간은 앞 판과 같이 흘린다
            g.tick(100)
            g.must('#bag [data-re2="ross"]', '로스 재림')
            g.tick(300)
            g.click('#ae-momentv [data-a="mo-x"]')
            g.must('#bag [data-dn="ei"]', '에이 완성')
            g.tick(300)
            g.click('#ae-momentv [data-a="mo-x"]')
            g.tick(300)
        else:
            g.must('#bag [data-bag="re"]', '재림 · 완성')
            g.tick(100)
            g.must('#bagv [data-re2="ross"]', '로스 재림')
            g.tick(300)
            g.must('#bagv [data-dn="ei"]', '에이 완성')
            g.tick(300)
            g.click('#bag-out')
            g.tick(300)
        b = g.pf()
        core = pf_brief(a, b)
        core.update({'뽑기': log, '재림': sorted(b.get('re', {})), '완성': sorted(b.get('done', {})), '천장': b.get('pity'),
                     '새 캐릭터': sorted(set(b.get('own', {})) - set(a.get('own', {}))), '난수': g.js('()=>Math.random.n')})
        return g.finish({'core': core, 'state': g.state(), 'errors': g.errors}, ledger=False)
    finally:
        g.close()


TOWER_JS = r"""()=>{ const b=document.getElementById('tw-body'),q=s=>__fc.q('#tw-body '+s),A=s=>[...document.querySelectorAll('#tw-body '+s)].filter(x=>__fc.vis(x)&&!x.disabled);
  return {go:!!q('#tw-go'),rw:A('[data-rw]').map(x=>x.dataset.rw),path:A('[data-path]').map(x=>x.dataset.path),buy:A('[data-buy]').map(x=>x.dataset.buy),shopout:!!q('#tw-shopout'),again:!!q('#tw-again'),
    fork:typeof TW!=='undefined'&&TW&&TW.fork?TW.fork.map(n=>n.t+(n.elite?':정예':n.curse?':저주':n.horde?':무리':'')):null,
    shop:typeof TW!=='undefined'&&TW&&TW.shop?TW.shop.map(i=>({p:i.price,s:!!i.sold})):null,gold:typeof TW!=='undefined'&&TW?TW.gold:null,
    floor:typeof TW!=='undefined'&&TW?TW.floor:null,open:!document.getElementById('tower').hidden,top:__fc.top()}; }"""


def tower_scene(side):
    # 신화 캐릭터라야 컴퓨터끼리 3층을 넘는다. 씨앗 'tower3'은 2층 뒤 길에 상인이 나와 사고 나서 3층을 오른다(보상 · 상인 · 싸움을 다 지난다)
    g = side.open(store=store_open(me='girl', foe='ei'), seed=seed_of('tower3'))
    try:
        a = g.pf()
        g.must('#hub-tw', '등반 칸')
        g.tick(200)
        g.must('#tw-new', '오르기 시작')
        g.tick(300)
        log, shop_seen, floors = [], False, 0
        for _ in range(40):
            s = g.js(TOWER_JS)
            if s['again']:
                log.append('쓰러짐(%s층)' % s['floor'])
                break
            if s['go']:
                if floors >= 3:
                    break
                g.must('#tw-go', '올라간다')
                n = g.fight()
                log.append('%s층 싸움(%d걸음)' % (s['floor'], n))
                floors += 1
                continue
            if s['rw']:
                g.must('#tw-body [data-rw="%s"]' % s['rw'][0], '보상')
                log.append('보상 %s' % s['rw'][0])
                g.tick(300)
                continue
            if s['shopout']:
                gold = s['gold'] or 0
                cand = [i for i, it in enumerate(s['shop'] or []) if not it['s'] and it['p'] <= gold]
                if cand and str(cand[0]) in s['buy']:
                    g.must('#tw-body [data-buy="%d"]' % cand[0], '상인 물건')
                    log.append('상인 %d번 삼(%d)' % (cand[0], s['shop'][cand[0]]['p']))
                    g.tick(300)
                    continue
                g.must('#tw-shopout', '떠난다')
                log.append('상인 떠남')
                g.tick(300)
                continue
            if s['path']:
                fork = s['fork'] or []
                i = next((j for j, t in enumerate(fork) if t == 'shop'), None) if not shop_seen else None
                if i is None:
                    i = next((j for j, t in enumerate(fork) if t == 'fight'), 0)
                else:
                    shop_seen = True
                g.must('#tw-body [data-path="%d"]' % i, '길')
                log.append('길 %s' % (fork[i] if i < len(fork) else i))
                g.tick(300)
                continue
            log.append('멈춤: 고를 것이 없다(%s)' % s['top'])
            break
        b = g.pf()
        tw = g.js("()=>typeof TW!=='undefined'&&TW?{floor:TW.floor,gold:TW.gold,hp:TW.hp,pw:TW.pw,gear:TW.gear,picks:TW.picks}:null")
        core = pf_brief(a, b)
        core.update({'길': log, '싸움': floors, '넘은 층': (tw['floor'] - 1) if tw else (b.get('tw') or {}).get('best'), '상인': shop_seen, '등반': tw,
                     '최고': (b.get('tw') or {}).get('best'), '난수': g.js('()=>Math.random.n')})
        return g.finish({'core': core, 'state': g.state(), 'errors': g.errors}, ledger=False)
    finally:
        g.close()


def story_scene(side):
    g = side.open(store=store_open(me='girl', foe='ei'), seed=seed_of('story'))   # 이야기는 지금 고른 내 캐릭터로 싸운다(이겨야 별 · 보상 셈을 지난다)
    try:
        a = g.pf()
        g.must('#hub-st', '이야기 칸')
        g.tick(200)
        g.must('#tw-body [data-st="0"]', '첫 이야기')
        g.tick(200)
        g.must('#tw-body [data-sc="0,0"]', '1장')
        g.tick(200)
        g.must('#tw-body [data-sgo="0,0"]', '싸운다')
        n = g.fight()
        core = g.js(FIGHT_CORE_JS)
        core['걸음'] = n
        b = g.pf()
        core.update(pf_brief(a, b))
        core['이야기'] = b.get('story')
        return g.finish({'core': core, 'state': g.state(), 'errors': g.errors})
    finally:
        g.close()


T_DAILY = 1794538800      # 2026-11-13 12:00 서울: 그날 도전은 아서(신화) 대 자넷(고화)이라 컴퓨터끼리도 이긴다


def daily_scene(side):
    st = store_open(me='ross', foe='ei')
    st['aetherProfile'] = dict(st['aetherProfile'], daily={'d': '2026-11-12', 'win': True, 'rank': 'A', 't': 30}, dstreak=3, dwin=5)   # 어제 이긴 기록(연속 기록이 이어지는지)
    g = side.open(store=st, seed=seed_of('daily'), t0=T_DAILY)
    try:
        a = g.pf()
        g.must('#hub-dy', '오늘의 도전 칸')
        g.tick(200)
        g.must('#dy-go', '도전한다')
        n = g.fight()
        core = g.js(FIGHT_CORE_JS)
        core['걸음'] = n
        b = g.pf()
        core.update(pf_brief(a, b))
        core['도전'] = {'daily': b.get('daily'), 'dstreak': b.get('dstreak'), 'dwin': b.get('dwin'), 'dpay': b.get('dpay')}
        return g.finish({'core': core, 'state': g.state(), 'errors': g.errors})
    finally:
        g.close()


def mission_scene(side):
    g = side.open(store=store_rich(), seed=seed_of('mission'))
    try:
        # 준비: 오늘 임무 둘 · 이번 주 임무 하나를 채워 둔다(받기 하나 → 모두 받기 둘)
        g.js("()=>{ const M=msRoll(); M.dl[1].p=M.dl[1].n; M.dl[2].p=M.dl[2].n; M.wl[0].p=M.wl[0].n; pfSave(); hubCard(); }")
        g.tick(200)
        a = g.pf()
        g.must('#hub-ms', '임무 줄')
        g.tick(200)
        # 5단계(4.0.0): 임무 줄은 보상함 시트(#ae-boxv)를 연다. 받기 · 모두 받기 셈은 옛 창과 같다(game/flow.js msClaim · msClaimAll)
        box = g.js("()=>!!document.getElementById('ae-boxv')")
        g.must('#ae-boxv [data-k="d1"]' if box else '#tw-body [data-mc="d1"]', '받기')
        g.tick(200)
        g.must('#ae-boxv [data-a="box-all"]' if box else '#ms-all', '모두 받기')
        g.tick(300)
        b = g.pf()
        core = pf_brief(a, b)
        core['받음'] = g.js("()=>{ const M=msRoll(); return M.dl.concat(M.wl).map(m=>m.c?1:0).join(''); }")
        core['claim'] = (b.get('cnt') or {}).get('claim')
        return g.finish({'core': core, 'state': g.state(), 'errors': g.errors}, ledger=False)
    finally:
        g.close()


def favrand_scene(side):
    g = side.open(store=store_open(me='ross', foe='ei'), seed=seed_of('favrand'))
    try:
        a = g.pf()
        g.nav('chars')
        # 4단계(4.0.0): 옛 목록(#list)은 숨고 도감(#ae-dex)이 대신 보인다. 고르는 캐릭터는 옛 목록 차례 그대로(같은 셈) · 누르는 곳만 새 칸
        favs = g.js("()=>[...document.querySelectorAll('#list .favb')].filter(b=>__fc.vis(b)||document.getElementById('ae-dex')).slice(0,2).map(b=>b.dataset.fav)")
        for k in favs:
            if not g.click('#ae-dex .favb[data-fav="%s"]' % k):
                g.must('#list .favb[data-fav="%s"]' % k, '즐겨찾기')
            g.tick(100)
        if g.click('#ae-dex [data-a="dex-f"]'):   # 필터 · 무작위 시트의 단추가 옛 #randme · #rand를 누른다(시트를 여는 것은 바로 되므로 시간을 더 흘리지 않는다 · 앞 판과 같은 때)
            g.must('#ae-dexv [data-a="rme"]', '내 캐릭터 무작위')
            g.tick(100)
            g.must('#ae-dex [data-a="dex-f"]', '필터 · 무작위')
            g.must('#ae-dexv [data-a="rfoe"]', '상대 무작위')
        else:
            g.must('#randme', '내 캐릭터 무작위')
            g.tick(100)
            g.must('#rand', '상대 무작위')
        g.tick(100)
        pre = g.js("()=>({me:sel.me,foe:sel.foe,meRnd:!!sel.meRnd,foeRnd:!!sel.foeRnd,fav:QOL.fav.slice(),slotMe:(document.querySelector('#slot-me b')||{}).textContent||''})")
        g.nav('play')
        hid = g.js(RAND_HIDE_JS)   # 읽기만 한다(시간 · 난수를 건드리지 않는다)
        g.must('#start', '싸우기')
        n = g.fight()
        core = g.js(FIGHT_CORE_JS)
        core['걸음'] = n
        core['고른 뒤'] = pre    # 같은 씨앗이면 무작위로 고른 캐릭터와 판을 열 때 다시 뽑은 상대 · 싸움 셈이 앞 판과 같다
        b = g.pf()
        core.update(pf_brief(a, b))
        chk = [('무작위로 고른 캐릭터 이름이 대전 탭 · 위 띠에 보이지 않는다', hid['rnd'] and not hid['seen'], '무작위 %s · 보인 이름 %s' % (hid['rnd'], ', '.join(hid['seen']) or '없음'))]
        return g.finish({'core': core, 'state': g.state(), 'errors': g.errors, 'checks': chk})
    finally:
        g.close()


# 무작위로 고른 칸(sel.meRnd · foeRnd)의 이름이 대전 탭(section[data-page=play]) · 위 띠(#topbar)에 글로 보이는가
RAND_HIDE_JS = r"""()=>{ const R=[],seen=[]; for(const w of ['me','foe']){ if(!sel[w+'Rnd']) continue; const c=CH[sel[w]]; if(!c) continue; R.push(w); const n=c.name.split(', ')[1]||c.name;
    const T=[document.querySelector('section[data-page=play]'),document.getElementById('topbar')].filter(Boolean).map(x=>x.innerText||'').join('\n');
    if(n&&T.includes(n)) seen.push(w+':'+n); }
  return {rnd:R.join('+'),seen}; }"""


def sgdraw_scene(side):
    # 별무리 뽑기: 고화 · 서사 한 번씩. 새 뽑기 탭에서는 바로 누르고, 앞 판은 가방의 「별무리 뽑기」 창을 연 뒤 누른다(시간은 같이 흘린다)
    g = side.open(store=store_rich(), seed=seed_of('sgdraw'))
    try:
        a = g.pf()
        g.nav('bag')
        log = []
        for gr in ('고화', '서사'):
            if g.js("()=>!!document.querySelector('#bag .ae-ga')"):
                g.tick(100)
                g.must('#bag [data-sg="%s"]' % gr, '별무리 뽑기 ' + gr)
            else:
                g.must('#bag [data-bag="get"]', '별무리 뽑기 창')
                g.tick(100)
                g.must('#bagv [data-sg="%s"]' % gr, '별무리 뽑기 ' + gr)
            g.tick(1500)
            log.append(gr + ':' + ','.join(g.js("()=>[...document.querySelectorAll('#tw-body .gc b')].map(x=>x.textContent)")))
            g.must('#ga-skip', '결과 보기')
            g.tick(300)
            g.must('#tw-out', '뽑기로')
            g.tick(300)
        b = g.pf()
        core = pf_brief(a, b)
        core.update({'별무리 뽑기': log, '새 캐릭터': sorted(set(b.get('own', {})) - set(a.get('own', {}))), '난수': g.js('()=>Math.random.n')})
        return g.finish({'core': core, 'state': g.state(), 'errors': g.errors}, ledger=False)
    finally:
        g.close()


def rebtoggle_scene(side):
    # 재림 켜기: 로스 재림이 열린 저장에서 켜고 싸운다. 새 화면은 캐릭터 상세의 「재림 켜기」, 앞 판은 캐릭터 탭의 #reb
    st = store_rich()
    st['aetherProfile'] = dict(RICH_PF, re={'ross': (T0 - 7200) * 1000})
    g = side.open(store=st, seed=seed_of('rebtoggle'))
    try:
        a = g.pf()
        g.nav('chars')
        if g.js("()=>!!document.getElementById('ae-dex')"):
            g.js("()=>info('ross')")
            g.tick(200)
            g.must('#info [data-a="i-reb"]', '상세의 재림 켜기')
            g.js("()=>{ const b=document.getElementById('i-close'); if(b) b.click(); }")
        else:
            g.tick(200)
            g.must('#reb', '재림 켜기')
        g.tick(100)
        pre = g.js("()=>({me:sel.me,meR:!!sel.meR,reb:(document.getElementById('reb')||{}).getAttribute?document.getElementById('reb').getAttribute('aria-pressed'):null})")
        g.nav('play')
        g.must('#start', '싸우기')
        n = g.fight()
        core = g.js(FIGHT_CORE_JS)
        core['걸음'] = n
        core['켠 뒤'] = pre
        b = g.pf()
        core.update(pf_brief(a, b))
        chk = [('재림 켜기를 누르면 내 캐릭터가 재림으로 바뀐다', bool(pre.get('meR')), '%s' % pre)]
        return g.finish({'core': core, 'state': g.state(), 'errors': g.errors, 'checks': chk})
    finally:
        g.close()


def codebox_scene(side):
    # 찾기 칸에 코드 꼴 글을 치면 보상 코드 처리로 간다(4.0에서 찾기 칸이 도감 안으로 옮겨 가도). 시험용 가짜 코드를 하나 심어 쓴다
    g = side.open(store=store_rich(), seed=seed_of('codebox'))
    try:
        g.nav('chars')
        h = g.js("t=>{ const h=codeKey(t); CODEH[h]={coin:7}; return h; }", 'XQ 9 TEST')
        c0 = g.js('()=>PF.coin')
        vis = g.js("()=>!!__fc.q('#q')")
        g.page.focus('#q')
        g.page.keyboard.type('XQ 9 TEST')
        g.tick(300)
        r = g.js("h=>({coin:PF.coin,got:!!(PF.codes||{})[h],q:document.getElementById('q').value})", h)
        g.js("t=>{ const i=document.getElementById('q'); i.value='XQ 9 TEST'; i.dispatchEvent(new Event('input',{bubbles:true})); }", 'XQ 9 TEST')
        g.tick(300)
        c2 = g.js('()=>PF.coin')
        checks = [('찾기 칸이 캐릭터 탭에 보인다', vis, ''),
                  ('찾기 칸에 친 코드 꼴 글이 보상 코드로 받아진다', r['got'] and r['coin'] - c0 == 7 and r['q'] == '', '코인 +%s · 칸 「%s」' % (r['coin'] - c0, r['q'])),
                  ('같은 코드를 다시 치면 보상이 겹치지 않는다', c2 == r['coin'], '코인 +%s' % (c2 - r['coin']))]
        return {'checks': checks, 'core': {'검사': [c[1] for c in checks]}, 'errors': g.errors}
    finally:
        g.close()


# ── 첫 실행 흐름 ──
DISMISS_JS = r"""(id)=>{ const el=document.getElementById(id); if(!el) return 'gone';
  if(id==='title'){ el.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); return 'pointerup'; }
  const by={patchv:'#pv-ok',welcome:'#w-close',nickv:'#nk-ok',res:'#back',tower:'#tw-out',bagv:'#bag-out',achv:'#ach-out',info:'#i-close'};
  if(by[id]){ const b=el.querySelector(by[id])||document.querySelector(by[id]); if(b){ b.click(); return by[id]; } }
  const B=[...el.querySelectorAll('button')].filter(b=>__fc.vis(b));
  const b=B.find(b=>/^(확인|닫기|나중에|넘기기|시작|좋아|계속|건너뛰기)/.test(b.textContent.trim()))||B.find(b=>/(ok|close|out|later|skip)$/i.test(b.id||''));
  if(b){ b.click(); return b.id?'#'+b.id:b.textContent.trim().slice(0,10); }
  document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true})); return 'Escape'; }"""


def nick_checks(g):
    """이름 창: 1글자로 「정했다」를 누르면 안내가 보이고 저장되지 않는다 · 입력 칸에 칠 때 단축키가 먹지 않는다 · 2글자 이상은 저장된다."""
    checks = []
    pg = g.page
    inp = g.js("()=>{ const i=__fc.q('#nickv input'); if(!i) return ''; return i.id?'#'+i.id:'#nickv input'; }")
    if not inp:
        return [('이름 창에 입력 칸이 있다', False, '찾지 못했다')]
    ok_sel = g.js("()=>{ const b=__fc.q('#nk-ok')||[...document.querySelectorAll('#nickv button')].find(b=>__fc.vis(b)); return b?(b.id?'#'+b.id:''):''; }") or '#nk-ok'
    before = set(g.js('()=>__fc.texts()'))
    pg.focus(inp)
    pg.keyboard.type('가')
    g.click(ok_sel)
    g.tick(300)
    after = set(g.js('()=>__fc.texts()'))
    new = sorted(t for t in after - before if t != '가')
    still = g.js("()=>__fc.top()") == 'nickv'
    saved = g.js("()=>localStorage.getItem('aetherName')")
    checks.append(('이름 1글자: 안내가 보이고 이름 창이 남는다', bool(new) and still and not saved,
                   ('새로 보인 글 「%s」' % ' / '.join(new[:3])) if new else '새로 보인 글이 없다'))
    # 단축키: 숫자 · 글자 · 빈칸을 쳐도 창 · 탭 · 고른 캐릭터가 그대로이고 친 글은 칸에 들어간다
    g.js('s=>{ const i=document.querySelector(s); i.value=""; i.dispatchEvent(new Event("input",{bubbles:true})); }', inp)
    sig0 = g.js('()=>__fc.sig()')
    pg.focus(inp)
    pg.keyboard.type('12 qe tj')
    g.tick(300)
    sig1 = g.js('()=>__fc.sig()')
    val = g.js('s=>document.querySelector(s).value', inp)
    d = [k for k in sig0 if sig0[k] != sig1[k]]
    checks.append(('이름 칸에 칠 때 단축키가 먹지 않는다', not d and val.startswith('12 qe'), ('바뀐 것: ' + ', '.join('%s %s→%s' % (k, sig0[k], sig1[k]) for k in d)) if d else '칸의 글 「%s」' % val))
    g.js('s=>{ const i=document.querySelector(s); i.value=""; }', inp)
    pg.focus(inp)
    pg.keyboard.type('시험이')
    g.click(ok_sel)
    g.tick(500)
    saved = g.js("()=>localStorage.getItem('aetherName')")
    checks.append(('이름 2글자 이상은 저장된다', saved == '시험이', '저장된 이름 %r' % saved))
    return checks


def record_flow(g, on_layer=None, steps=12):
    """맨 위 창을 차례로 기록하며 닫아 메뉴에 닿을 때까지. (흐름 목록, 닫은 방법 목록)."""
    seq, how, same = [], [], 0
    for _ in range(steps):
        top = g.js('()=>__fc.top()')
        if not seq or seq[-1] != top:
            seq.append(top)
            same = 0
        else:
            same += 1
            if same >= 2:
                seq.append('(못 닫음)')
                break
        if top.startswith('menu:') or top == 'fight':
            break
        if on_layer and on_layer(top):
            g.tick(300)
            continue
        how.append(g.js(DISMISS_JS, top))
        g.tick(800)
    return seq, how


FINAL_JS = r"""()=>({page:typeof page!=='undefined'?page:'',client:!!(NET&&NET.client),host:!!(NET&&NET.host),code:(document.getElementById('n-join-code')||{}).value||'',
  name:localStorage.getItem('aetherName')||'',seen:localStorage.getItem('aetherSeen')||'',tut:typeof TUT!=='undefined'&&!!TUT.on})"""


def first_new_scene(size=SIZE):
    return lambda side: first_new(side, size)


def first_new(side, size=SIZE):
    g = side.open(size=size, store=None, name=None, webdriver=False, seed=seed_of('first_new'))
    try:
        checks = []
        done = {'n': False}

        def on(top):
            if top == 'nickv' and not done['n']:
                done['n'] = True
                checks.extend(nick_checks(g))
                return True
            return False
        seq, how = record_flow(g, on)
        fin = g.js(FINAL_JS)
        checks.append(('이름 창이 뜬다', 'nickv' in seq, ' → '.join(map(ko_layer, seq))))
        # 4.0부터 처음 온 사람은 이름을 정하면 바로 첫 판 안내가 시작된다(TUT.on). 앞 판은 패치 · 조작법을 지나 메뉴에 닿는다
        checks.append(('끝에 메뉴에 닿거나 첫 판 안내가 시작된다', seq[-1].startswith('menu:') or bool(fin.get('tut')),
                       ko_layer(seq[-1]) + (' · 첫 판 안내' if fin.get('tut') else '')))
        return {'flow': seq, 'how': how, 'final': fin, 'checks': checks, 'errors': g.errors}
    finally:
        g.close()


def rewrite_ver(g, old):
    """저장 칸 속 지금 판 번호를 old로 바꾼다(판 번호가 바뀐 뒤를 흉내 낸다). 바꾼 칸 이름을 돌려준다."""
    return g.js("""(old)=>{ const V=typeof VER!=='undefined'?VER:''; if(!V) return []; const ch=[];
        for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i),v=localStorage.getItem(k); let w=v===V?old:v.split('"'+V+'"').join('"'+old+'"'); if(w!==v){ localStorage.setItem(k,w); ch.push(k); } } return ch; }""", old)


def first_back(side):
    st = store_rich()
    st['aetherTab'] = 'rec'
    g = side.open(store=st, name='시험', webdriver=False, seed=seed_of('first_back'))
    out = {}
    try:
        record_flow(g)                       # 한 번 열어 처음 겹을 모두 지난다(이때 남는 「봤다」 기록이 다음 열기에 쓰인다)
        g.js('s=>__aeSeed(s)', seed_of('first_back2'))
        for key, label in (('first_back', '돌아온 사람'), ('first_ver', '판 번호가 바뀐 뒤')):
            ch = rewrite_ver(g, OLD_VER) if key == 'first_ver' else []
            with g.page.expect_navigation():
                g.page.reload()
            g.page.wait_for_function("()=>typeof CH==='object'&&typeof goPage==='function'")
            g.tick(HUMAN_BOOT_MS)
            seq, how = record_flow(g)
            fin = g.js(FINAL_JS)
            checks = [('이름 창이 다시 뜨지 않는다', 'nickv' not in seq, ' → '.join(map(ko_layer, seq))),
                      ('끝에 메뉴에 닿는다', seq[-1].startswith('menu:'), ko_layer(seq[-1]))]
            out[key] = {'flow': seq, 'how': how, 'final': fin, 'checks': checks, 'errors': list(g.errors), 'note': ('판 번호를 바꾼 칸: ' + ', '.join(ch)) if ch else ''}
        return {'items': out}
    finally:
        g.close()


def first_title(side):
    """제목: 다 읽히면 1초 보이고 누르지 않아도 저절로 넘어간다(4.0). 돌아온 사람(본 판 없음)이면 그 뒤 패치 내역이 뜬다.
    앞 판(3.4.1)은 누를 때까지 제목이 남는다(앞 판 쪽 검사가 틀리는 것이 맞다)."""
    g = side.open(store=store_rich(), name='시험', webdriver=False, seed=seed_of('first_title'))
    try:
        vis = "id=>__fc.vis(document.getElementById(id))"
        t0 = g.js(vis, 'title')
        g.tick(400)
        t1 = g.js(vis, 'title')
        g.tick(3300)
        t2 = g.js(vis, 'title')
        top = g.js('()=>__fc.top()')
        checks = [('연 뒤(0.3초) 제목이 보인다', bool(t0), '보임' if t0 else '안 보임'),
                  ('0.7초에도 제목이 남아 있다(1초는 보인다)', bool(t1), '보임' if t1 else '벌써 넘어감'),
                  ('누르지 않아도 4초 안에 넘어가고 다음 창이 뜬다', not t2 and top != 'title', '맨 위 %s' % ko_layer(top))]
        return {'checks': checks, 'core': {'맨 위': top}, 'errors': g.errors}
    finally:
        g.close()


def first_room_scene(size=SIZE):
    return lambda side: first_room(side, size)


def first_room(side, size=SIZE):
    st = store_rich()
    g = side.open(size=size, query='?room=ABCD', store=st, name='시험', webdriver=False, seed=seed_of('first_room'))
    try:
        seq, how = record_flow(g)
        fin = g.js(FINAL_JS)
        checks = [('초대 링크를 연 것만으로 방에 붙지 않는다', not fin['client'] and not fin['host'], 'client %s · host %s' % (fin['client'], fin['host'])),
                  ('방 코드가 들어가 있다', fin['code'] == 'ABCD', '칸의 코드 %r' % fin['code']),
                  ('함께 탭에 닿는다', fin['page'] == 'net', '마지막 탭 %s' % fin['page'])]
        return {'flow': seq, 'how': how, 'final': fin, 'checks': checks, 'errors': g.errors}
    finally:
        g.close()


def first_auto(side):
    """자동 시험(navigator.webdriver) · ?bc에서는 처음 겹이 하나도 뜨지 않는다."""
    out = {}
    for key, q in (('first_auto', ''), ('first_bc', '?bc')):
        g = side.open(query=q, store=None, name=None, seed=seed_of(key))
        try:
            g.tick(1500)
            seq = [g.js('()=>__fc.top()')]
            vis = g.js("()=>['title','nickv','patchv'].filter(id=>__fc.vis(document.getElementById(id)))")
            out[key] = {'flow': seq, 'final': g.js(FINAL_JS), 'errors': g.errors,
                        'checks': [('제목 · 이름 · 패치 창이 뜨지 않는다', not vis, ', '.join(vis) or '없음')]}
        finally:
            g.close()
    return {'items': out}


# ── 입력 칸 단축키 ──
def keys_scene(side):
    g = side.open(store=store_open(), seed=seed_of('keys'))
    try:
        checks = []
        for tabp, sel, text in (('chars', '#q', '1234 qe tjfg'), ('net', '#n-join-code', 't1e'), ('rec', '#code-in', '12 qe t')):
            g.nav(tabp)
            if not g.js('s=>!!__fc.q(s)', sel):
                checks.append(('%s 칸이 보인다' % sel, False, '%s 탭에서 찾지 못했다' % PAGE_KO.get(tabp, tabp)))
                continue
            sig0 = g.js('()=>__fc.sig()')
            v0 = g.js('s=>document.querySelector(s).value', sel)
            g.page.focus(sel)
            g.page.keyboard.type(text)
            if sel == '#q':
                g.page.keyboard.press('Enter')
            g.tick(300)
            sig1 = g.js('()=>__fc.sig()')
            v1 = g.js('s=>document.querySelector(s).value', sel)
            d = [k for k in sig0 if sig0[k] != sig1[k]]
            got = v1[len(v0):] if v1.startswith(v0) else v1
            nz = lambda x: x.replace(' ', '').upper()
            typed = bool(nz(got)) and nz(text).startswith(nz(got))   # 칸 길이 제한 · 대문자 바꿈은 괜찮다
            checks.append(('%s 탭 %s 칸에 칠 때 단축키가 먹지 않는다' % (PAGE_KO.get(tabp, tabp), sel), not d and typed,
                           ('바뀐 것: ' + ', '.join('%s %s→%s' % (k, sig0[k], sig1[k]) for k in d)) if d else '칸의 글 「%s」' % v1))
            g.js("s=>{ const i=document.querySelector(s); i.value=''; i.dispatchEvent(new Event('input',{bubbles:true})); i.blur(); }", sel)
            g.tick(100)
        return {'checks': checks, 'core': {'검사': [c[1] for c in checks]}, 'errors': g.errors}
    finally:
        g.close()


# ── 미끼 ──
BAIT_SETUP_JS = r"""([B,BM,BS,T])=>{ const put=(k,v)=>localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
  put('aetherName',B);
  put('aetherFriends',{id:'ABCDEFGHJK',list:[{c:'BCDEFGHJKL',n:B,at:T}],recent:[{c:'CDEFGHJKLM',n:BM,at:T}]});
  put('aetherQol',{fav:['ross'],hist:[{t:T,w:1,me:'ross',foe:BS,how:BM,d:30},{t:T-1,w:0,me:'ei',foe:B,how:B,d:12}],tw:[{t:T,key:'ross',f:3,pw:2,d:100,co:0}]});
  try{ const P=YH.PRE; put('aetherYuhui',{v:1,decks:[0,2,4].map((i,j)=>({n:j?BS:B,c:P[i].c.slice(),w:P[i].w.slice()})),cur:0,rec:{},day:'',fast:0,lv:1}); }catch(e){}
  try{ const t=CARDTEXT.ei,nm=CH.ei.name.split(', ')[1]; put('aetherForge',[t.split(nm).join(B)]); }catch(e){}
  put('aetherBuilds',[{id:'xqb1',title:B,name:B,cls:'전사',hp:500,atk:10,hue:0}]);
  const pf=JSON.parse(localStorage.getItem('aetherProfile')||'{}'); pf.ms={d:'',dl:[],w:'',wl:[]}; put('aetherProfile',pf);
  put('aetherTower',{best0:0,key:'ross',floor:3,pw:[],hpB:0,atkB:0,hp:null,t:10,last:B,picks:[B,BM],gold:5,rewN:0,gear:{},php:{},next:{t:'fight',k:'ei'}});
  return true; }"""

# 미끼를 넣고 열어 볼 화면: (이름, 여는 식)
BAIT_SCREENS = [
    ('대전 탭', "()=>{ document.querySelector('#nav button[data-p=\"play\"]').click(); }"),
    ('캐릭터 탭', "()=>{ document.querySelector('#nav button[data-p=\"chars\"]').click(); }"),
    ('기록 탭', "()=>{ document.querySelector('#nav button[data-p=\"rec\"]').click(); }"),
    ('함께 탭', "()=>{ document.querySelector('#nav button[data-p=\"net\"]').click(); }"),
    ('유희 탭', "()=>{ document.querySelector('#nav button[data-p=\"yuhui\"]').click(); }"),
    ('가방 탭', "()=>{ document.querySelector('#nav button[data-p=\"bag\"]').click(); }"),
    ('카드로 만들기 창', "()=>{ const b=document.getElementById('forgeb'); if(b) b.click(); }"),
    ('조합 캐릭터 창', "()=>{ const f=document.getElementById('forge'); if(f) f.hidden=true; const b=document.getElementById('buildb'); if(b) b.click(); }"),
    ('임무 창', "()=>{ const f=document.getElementById('build'); if(f) f.hidden=true; document.querySelector('#nav button[data-p=\"play\"]').click(); const b=document.getElementById('hub-ms'); if(b) b.click(); }"),
    ('등반 이어서', "()=>{ const t=document.getElementById('tw-out'); if(t) t.click(); const h=document.getElementById('hub-tw'); if(h) h.click(); const r=document.getElementById('tw-res'); if(r) r.click(); }"),
    # 저장 칸(aetherBuilds)에서 온 만든 캐릭터: 이름 · 칭호가 미끼다. 도감 칸과 상세(새 화면은 요약 칸까지)를 연다
    ('만든 캐릭터 상세', "()=>{ const t=document.getElementById('tw-out'); if(t) t.click(); document.querySelector('#nav button[data-p=\"chars\"]').click(); const k=Object.keys(CH).find(k=>CH[k].built); if(k) info(k); }"),
]


def look_baits(g):
    """미끼를 넣은 뒤 화면을 차례로 연다. (연 화면, 걸린 것, 미끼 글이 글자로 보인 화면)."""
    seen, bad, shown, got = [], [], [], set()
    for nm, js in BAIT_SCREENS:
        try:
            g.js(js)
            g.tick(300)
            r = g.js('()=>__fc.bait()')
            seen.append(nm)
            if g.js("()=>__fc.texts().some(t=>/xq[123]/.test(t))"):
                shown.append(nm)
            new = [x for x in r['bad'] if x not in got]     # 앞 화면에서 이미 걸린 요소는 다시 적지 않는다(숨은 탭에도 남아 있다)
            got.update(new)
            pwn = r['pwn'] and 'pwn' not in got
            if pwn:
                got.add('pwn')
            if pwn or new:
                bad.append('%s: %s%s' % (nm, ('__pwn=' + r['pwn'] + ' ') if pwn else '', ', '.join(new)))
        except Exception as e:  # 화면 하나가 안 열려도 나머지는 본다
            bad.append('%s: 열지 못함(%s)' % (nm, str(e).splitlines()[0][:80]))
    return seen, bad, shown


def bait_store_scene(side):
    g = side.open(store=store_open(), seed=seed_of('bait_store'))
    try:
        g.js(BAIT_SETUP_JS, [BAIT, BAIT_MID, BAIT_S, T0 * 1000])
        with g.page.expect_navigation():
            g.page.reload()
        g.page.wait_for_function("()=>typeof CH==='object'&&typeof goPage==='function'")
        g.tick(BOOT_MS)
        seen, bad, shown = look_baits(g)
        return {'checks': [('저장 칸 미끼가 화면에 요소로 끼어들지 않는다(%d곳)' % len(seen), not bad, '; '.join(bad) or '없음'),
                           ('미끼 글이 글자로 화면에 닿는다(시험이 헛돌지 않는지)', bool(shown), ', '.join(shown) or '닿은 화면이 없다')],
                'core': {'화면': seen, '걸림': bad, '글자로 보임': shown}, 'errors': g.errors}
    finally:
        g.close()


def bait_import_scene(side):
    g = side.open(store=store_open(), seed=seed_of('bait_import'))
    try:
        # 미끼를 담은 저장 글을 만들고(게임과 같은 꼴) 저장 칸을 되돌린 뒤, 기록 탭의 「저장 가져오기」 글 칸으로 넣는다
        text = g.js("""([B,BM,BS,T,S])=>{ const keep={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); keep[k]=localStorage.getItem(k); }
            (%s)([B,BM,BS,T]); const o={}; for(const k of SAVEKEYS){ const v=localStorage.getItem(k); if(v!==null) o[k]=v; }
            localStorage.clear(); for(const k in keep) localStorage.setItem(k,keep[k]);
            return 'AETHER1:'+btoa(unescape(encodeURIComponent(JSON.stringify(o)))); }""" % BAIT_SETUP_JS, [BAIT, BAIT_MID, BAIT_S, T0 * 1000, 0])
        ok = import_text(g, text)
        if not ok:
            return {'checks': [('미끼 저장 글을 가져온다', False, '가져온 뒤 다시 열리지 않았다')], 'errors': g.errors}
        seen, bad, shown = look_baits(g)
        return {'checks': [('가져온 저장 글의 미끼가 화면에 요소로 끼어들지 않는다(%d곳)' % len(seen), not bad, '; '.join(bad) or '없음'),
                           ('미끼 글이 글자로 화면에 닿는다(시험이 헛돌지 않는지)', bool(shown), ', '.join(shown) or '닿은 화면이 없다')],
                'core': {'화면': seen, '걸림': bad, '글자로 보임': shown}, 'errors': g.errors}
    finally:
        g.close()


def import_text(g, text):
    """기록 탭 → 저장 가져오기(글) → 붙여 넣기 → 가져온다 → 다시 열림까지. 다시 열렸으면 True."""
    g.nav('rec')
    g.must('#sv-in', '저장 가져오기')
    g.tick(200)
    g.js("t=>{ const a=document.getElementById('sv-text'); a.value=t; a.dispatchEvent(new Event('input',{bubbles:true})); }", text)
    try:
        with g.page.expect_navigation(timeout=8000):
            g.must('#sv-apply', '가져온다')
            g.tick(1200)
    except PWTimeout:
        return False
    g.page.wait_for_function("()=>typeof CH==='object'&&typeof goPage==='function'")
    g.tick(BOOT_MS)
    return True


FAKE_HOST_JS = r"""([B,BM])=>{ const ch=new BroadcastChannel('aether-room-ABCD'); window.__fh={ch,got:[]};
  ch.onmessage=ev=>{ const m=ev.data; if(!m||m.to!=='host') return; const pid=m.from,d=m.d||{}; window.__fh.got.push(d.t);
    if(d.t==='hello'){ const players=[{pid:'hostAAAA1',name:B,key:'ei',re:false,team:0,host:true,ready:false,done:'',tag:[],fc:'',rnd:false},
        {pid,name:BM,key:'ei',re:false,team:1,host:false,ready:false,done:'',tag:[],fc:'',rnd:false}];
      ch.postMessage({to:pid,d:{t:'lobby',players,code:'ABCD',you:pid,hm:1,hs:{sum:B,m:1,n:1,mon:BM}}});
      ch.postMessage({to:pid,d:{t:'chat',name:B,text:B,team:0,pid:'hostAAAA1'}});
      ch.postMessage({to:pid,d:{t:'note',text:B}}); } }; return true; }"""

FAKE_GUEST_JS = r"""([B,code])=>{ const ch=new BroadcastChannel('aether-room-'+code),pid='pFAKE00001'; window.__fg={ch};
  ch.postMessage({to:'host',from:pid,d:{t:'hello',v:APPV,name:B,key:'ei',re:false,tok:''}});
  ch.postMessage({to:'host',from:pid,d:{t:'chat',text:B}}); return true; }"""


def bait_bc_scene(side):
    checks = []
    core = {}
    errs = []
    # 1) 손님 쪽: 가짜 방장이 미끼 이름 · 채팅 · 알림을 보낸다
    g = side.open(query='?bc&room=ABCD', store=store_open(), name='손님', seed=seed_of('bait_bc_g'))
    try:
        g.js(FAKE_HOST_JS, [BAIT, BAIT_MID])
        g.nav('net')
        g.must('#n-join', '들어가기')
        joined = until(g.page, "()=>NET.client&&NET.players.length>1", 4000, 100)
        g.tick(500)
        seen, bad, shown = [], [], []
        for nm, js in (('함께 탭', "()=>{ goPage('net'); }"), ('대전 탭(방 칸)', "()=>{ goPage('play'); }"),
                       ('채팅 창', "()=>{ if(typeof chatSheet==='function') chatSheet(true); }")):
            g.js(js)
            g.tick(300)
            r = g.js('()=>__fc.bait()')
            seen.append(nm)
            if g.js("()=>__fc.texts().some(t=>/xq[123]/.test(t))"):
                shown.append(nm)
            if r['pwn'] or r['bad']:
                bad.append('%s: %s' % (nm, ', '.join(([('__pwn=' + r['pwn'])] if r['pwn'] else []) + r['bad'])))
        names = g.js("()=>NET.players.map(p=>p.name)")
        checks.append(('손님: 가짜 방장 메시지(이름 · 채팅 · 알림)의 미끼가 끼어들지 않는다', joined and not bad,
                       ('방에 못 들어감 · ' if not joined else '') + ('; '.join(bad) or '없음') + ' · 글자로 보인 화면: ' + (', '.join(shown) or '없음')))
        core['손님'] = {'들어감': joined, '이름': names, '화면': seen, '글자로 보임': shown}
        errs += g.errors
    finally:
        g.close()
    # 2) 방장 쪽: 가짜 손님이 미끼 이름으로 인사하고 채팅한다
    g = side.open(query='?bc', store=store_open(), name='방장', seed=seed_of('bait_bc_h'))
    try:
        g.nav('net')
        g.must('#n-host', '방 만들기')
        until(g.page, '()=>NET.host&&!!NET.code', 4000, 100)
        code = g.js('()=>NET.code')
        g.js(FAKE_GUEST_JS, [BAIT, code])
        got = until(g.page, '()=>NET.players.length>1', 4000, 100)
        g.tick(500)
        bad, shown = [], []
        for nm, js in (('함께 탭', "()=>{ goPage('net'); drawNet(); }"), ('대전 탭(방 칸)', "()=>{ goPage('play'); }"),
                       ('채팅 창', "()=>{ if(typeof chatSheet==='function') chatSheet(true); }")):
            g.js(js)
            g.tick(300)
            r = g.js('()=>__fc.bait()')
            if g.js("()=>__fc.texts().some(t=>/xq[123]/.test(t))"):
                shown.append(nm)
            if r['pwn'] or r['bad']:
                bad.append('%s: %s' % (nm, ', '.join(([('__pwn=' + r['pwn'])] if r['pwn'] else []) + r['bad'])))
        # 싸움 중 채팅: 방장이 판을 열고(준비 안 한 사람이 있으면 두 번 누른다) 가짜 손님이 한 번 더 말한다
        g.js("()=>{ if(typeof $==='function'&&$('res')) $('res').hidden=true; }")
        g.nav('net')
        g.js("()=>{ const b=document.getElementById('start'); if(b){ b.click(); b.click(); } }")
        live = until(g.page, '()=>running&&!!NET.live', 3000, 50)
        if live:
            g.js("([B])=>{ __fg.ch.postMessage({to:'host',from:'pFAKE00001',d:{t:'chat',text:B}}); }", [BAIT_MID])
            until(g.page, "()=>NET.chatLog&&NET.chatLog.length>1", 2000, 50)
            g.tick(700)
            r = g.js('()=>__fc.bait()')
            if g.js("()=>__fc.texts().some(t=>/xq[123]/.test(t))"):
                shown.append('싸움 중 채팅')
            if r['pwn'] or r['bad']:
                bad.append('싸움 중 채팅: %s' % ', '.join(([('__pwn=' + r['pwn'])] if r['pwn'] else []) + r['bad']))
        checks.append(('방장: 가짜 손님 메시지(인사 이름 · 채팅 · 싸움 중 채팅)의 미끼가 끼어들지 않는다', got and live and not bad,
                       ('손님이 안 들어옴 · ' if not got else '') + ('판이 안 열림 · ' if not live else '') + ('; '.join(bad) or '없음') + ' · 글자로 보인 화면: ' + (', '.join(shown) or '없음')))
        core['방장'] = {'들어옴': got, '이름': g.js("()=>NET.players.map(p=>p.name)"), '글자로 보임': shown}
        errs += g.errors
    finally:
        g.close()
    return {'checks': checks, 'core': core, 'errors': errs}


# ── 저장 ──
def save_keys_of(text):
    o = json.loads(base64.b64decode(text[8:]).decode('utf-8'))
    return o


def canon(v):
    """저장 칸 값(글)을 견줄 꼴로: JSON이면 풀어서."""
    try:
        return json.loads(v)
    except Exception:
        return v


def save_trip_scene(side):
    st = store_rich()
    g = side.open(store=st, seed=seed_of('save_trip'))
    h = None
    try:
        g.nav('rec')                      # 기록 탭을 연다(마지막 탭이 저장에 실린다)
        g.js('()=>drawRec()')
        with g.page.expect_download() as dl:
            g.must('#sv-file', '파일로 저장')
        path = dl.value.path()
        text = open(path, encoding='utf-8').read()
        fname = dl.value.suggested_filename
        sent = save_keys_of(text) if text.startswith('AETHER1:') else {}
        # 새 문맥: 처음 온 사람으로 열어 기록 탭에서 파일로 가져온다
        h = side.open(store=None, name=None, seed=seed_of('save_trip2'))
        h.nav('rec')
        h.js('()=>drawRec()')
        try:
            with h.page.expect_file_chooser() as fc:
                h.must('#sv-load', '파일 불러오기')
            fc.value.set_files(path)
            # 파일 읽기는 실제 비동기다: 가져온 글이 저장에 닿을 때까지 기다린 뒤 시계를 흘려 다시 연다
            arrived = until(h.page, "p=>localStorage.getItem('aetherProfile')===p", 5000, 100, arg=sent.get('aetherProfile'))
            with h.page.expect_navigation(timeout=8000):
                h.tick(1200)
            h.page.wait_for_function("()=>typeof CH==='object'&&typeof goPage==='function'")
            h.tick(BOOT_MS)
            reloaded = True
        except PWTimeout:
            arrived, reloaded = False, False
        got = h.js('ks=>{ const o={}; for(const k of ks){ const v=localStorage.getItem(k); if(v!==null) o[k]=v; } return o; }', sorted(sent))
        dd = diff({k: canon(v) for k, v in sent.items()}, {k: canon(v) for k, v in got.items()})
        checks = [('내보낸 글의 꼴(AETHER1:)', text.startswith('AETHER1:'), fname),
                  ('새 문맥에서 파일로 가져와 다시 열린다', arrived and reloaded, '닿음 %s · 다시 열림 %s' % (arrived, reloaded)),
                  ('가져온 칸이 내보낸 것과 같다(%d칸)' % len(sent), not dd, '; '.join('%s: %s → %s' % (p, short(a, 40), short(b, 40)) for p, a, b in dd[:6]) or '같음')]
        core = {'칸': sorted(sent), '마지막 탭': sent.get('aetherTab'), '다른 곳': len(dd)}
        return {'checks': checks, 'core': core, 'errors': g.errors + h.errors}
    finally:
        g.close()
        if h:
            h.close()


def save_340_scene(side):
    if not os.path.exists(FIX340):
        return {'checks': [('3.4.0 저장 글 견본이 있다', False, FIX340 + ' 없음 · --make-340으로 만든다')], 'errors': []}
    text = open(FIX340, encoding='utf-8').read().strip()
    sent = save_keys_of(text)
    g = side.open(store=None, name=None, seed=seed_of('save_340'))
    try:
        ok = import_text(g, text)
        acc = g.js("()=>SAVEKEYS.slice()")
        got = g.js('ks=>{ const o={}; for(const k of ks){ const v=localStorage.getItem(k); if(v!==null) o[k]=v; } return o; }', sorted(sent))
        want = {k: canon(v) for k, v in sent.items() if k in acc}
        dd = diff(want, {k: canon(v) for k, v in got.items() if k in acc})
        skip = set(load_known()[2])  # 화면만 쓰는 설정(새로 생긴 기본값)은 견주지 않는다
        dd = [x for x in dd if x[0] not in skip]
        checks = [('3.4.0 꼴 저장 글(마지막 탭 날글 포함)을 가져와 다시 열린다', ok, '마지막 탭 %r' % sent.get('aetherTab')),
                  ('가져온 칸이 글과 같다(%d칸)' % len(want), ok and not dd, '; '.join('%s: %s → %s' % (p, short(a, 40), short(b, 40)) for p, a, b in dd[:6]) or '같음')]
        pf = g.js('()=>({coin:PF.coin,w:PF.w,name:localStorage.getItem("aetherName"),tab:localStorage.getItem("aetherTab")})')
        return {'checks': checks, 'core': {'칸': sorted(want), '읽은 뒤': pf}, 'errors': g.errors}
    finally:
        g.close()


# 장면 목록: (id, 이름, 종류, 빠르게에도 도는가, 함수)
#   종류 state = 상태를 견준다 · flow = 창 흐름을 견준다 · check = 검사(앞 판과 결과도 견준다)
SCENES = [
    ('fight1', '대전 · 1대1 단판', 'state', True, fight_scene(1)),
    ('fight3', '대전 · 5판 3선승', 'state', True, fight_scene(3)),
    ('tag', '대전 · 태그매치', 'state', True, fight_scene(7)),
    ('cap', '대전 · 점령전', 'state', True, fight_scene(4)),
    ('rush', '대전 · 대돌격', 'state', True, fight_scene(5)),
    ('raid', '대전 · 레이드', 'state', True, fight_scene(6)),
    ('prac', '대전 · 연습', 'state', True, fight_scene(0, prac=True)),
    ('fight1x5', '대전 · 섬멸전 5대5', 'state', False, fight_scene(1, teamN=5)),
    ('cap3', '대전 · 점령전 3대3', 'state', False, fight_scene(4, teamN=3)),
    ('rush_boss', '대전 · 대돌격(내가 마왕)', 'state', False, fight_scene(5, opt={'raid': 'boss'})),
    ('fight1_m', '대전 · 1대1 단판(휴대폰 세로 390×844)', 'state', False, fight_scene(1, size='390x844')),
    ('tag_m', '대전 · 태그매치(휴대폰 가로 844×390)', 'state', False, fight_scene(7, size='844x390')),
    ('gacha', '성장 · 뽑기 10번 · 1번 · 재림 · 완성', 'state', True, gacha_scene),
    ('tower', '성장 · 등반 3층(보상 · 상인)', 'state', True, tower_scene),
    ('story', '성장 · 이야기 1장', 'state', True, story_scene),
    ('daily', '성장 · 오늘의 도전', 'state', True, daily_scene),
    ('mission', '성장 · 임무 받기 · 모두 받기', 'state', True, mission_scene),
    ('favrand', '성장 · 즐겨찾기 · 무작위 고르기', 'state', True, favrand_scene),
    ('sgdraw', '성장 · 별무리 뽑기(고화 · 서사)', 'state', True, sgdraw_scene),
    ('rebtoggle', '성장 · 재림 켜고 싸우기', 'state', True, rebtoggle_scene),
    ('codebox', '입력 · 찾기 칸의 코드 꼴 글', 'check', True, codebox_scene),
    ('first_new', '첫 실행 · 처음 온 사람(이름 창 검사 포함)', 'flow', True, first_new_scene()),
    ('first_back', '첫 실행 · 돌아온 사람 / 판 번호가 바뀐 뒤', 'flow', True, first_back),
    ('first_room', '첫 실행 · 초대 링크 ?room=ABCD', 'flow', True, first_room_scene()),
    ('first_new_m', '첫 실행 · 처음 온 사람(휴대폰 390×844)', 'flow', False, first_new_scene('390x844')),
    ('first_room_m', '첫 실행 · 초대 링크(휴대폰 390×844)', 'flow', False, first_room_scene('390x844')),
    ('first_auto', '첫 실행 · 자동 시험 / ?bc', 'flow', True, first_auto),
    ('first_title', '첫 실행 · 제목이 1초 뒤 저절로 넘어간다', 'check', True, first_title),
    ('keys', '입력 · 입력 칸 단축키', 'check', True, keys_scene),
    ('bait_store', '미끼 · 저장 칸', 'check', True, bait_store_scene),
    ('bait_import', '미끼 · 가져오기 글', 'check', True, bait_import_scene),
    ('bait_bc', '미끼 · ?bc 가짜 방장 · 손님 메시지', 'check', True, bait_bc_scene),
    ('save_trip', '저장 · 기록 탭 뒤 내보내기 → 새 문맥 가져오기', 'check', True, save_trip_scene),
    ('save_340', '저장 · 3.4.0 꼴 저장 글 가져오기', 'check', True, save_340_scene),
]
SUBNAMES = {'first_back': '첫 실행 · 돌아온 사람', 'first_ver': '첫 실행 · 판 번호가 바뀐 뒤',
            'first_auto': '첫 실행 · 자동 시험', 'first_bc': '첫 실행 · ?bc'}


def run_scene(side, fn):
    t = time.time()
    try:
        r = fn(side)
    except Step as e:
        r = {'tool': '장면을 이어 가지 못했다: %s' % e}
    except Exception as e:  # 도구 오류도 결과로 남긴다(다음 장면은 계속)
        r = {'tool': '도구 오류: %s' % (str(e).splitlines()[0][:200] if str(e) else type(e).__name__)}
    r['secs'] = round(time.time() - t, 1)
    return r


def split_items(sid, r):
    """여러 결과를 낸 장면을 (id, 결과)로 편다."""
    if 'items' in r:
        out = []
        for k, v in r['items'].items():
            v = dict(v)
            v['secs'] = r.get('secs')
            out.append((k, v))
        return out
    return [(sid, r)]


def load_known():
    """(알려진 문제, 바꾸기로 한 첫 실행 흐름, 화면만 쓰는 저장 칸)."""
    try:
        with open(KNOWN_PATH, encoding='utf-8') as f:
            d = json.load(f)
        ui = list(d.get('ui_keys', []))
        ui += ['aether1.OPT.' + k for k in d.get('ui_opts', [])]
        return d.get('known', []), d.get('changes', []), ui
    except FileNotFoundError:
        return [], [], []


def drop_ui(st, ui_keys):
    """상태에서 화면만 쓰는 저장 칸을 뺀다(앞 판과 견주지 않는다). (뺀 상태, 지금 판에만 있는 칸 이름).
    'aether1.OPT.rm'처럼 점으로 이은 이름은 그 저장 칸 안의 설정 하나만 뺀다(flow_known.json의 ui_opts)."""
    if not st or not ui_keys:
        return st, []
    st = dict(st)
    store = dict(st.get('store') or {})
    gone = [k for k in ui_keys if '.' not in k and k in store]
    for k in gone:
        store.pop(k)
    for k in ui_keys:
        if '.' not in k:
            continue
        top, rest = k.split('.', 1)
        v = store.get(top)
        raw = isinstance(v, str)
        if raw:
            try:
                v = json.loads(v)
            except Exception:
                continue
        if not isinstance(v, dict):
            continue
        v = json.loads(json.dumps(v))
        cur, parts = v, rest.split('.')
        for q in parts[:-1]:
            cur = cur.get(q) if isinstance(cur, dict) else None
        if isinstance(cur, dict) and parts[-1] in cur:
            cur.pop(parts[-1])
            gone.append(k)
            store[top] = json.dumps(v, ensure_ascii=False) if raw else v
    st['store'] = store
    return st, gone


def judge(sid, name, kind, P, C, known, changes, dump_dir=None, ui_keys=()):
    """한 장면의 앞 판(P) · 지금(C) 결과를 견준다. (줄 목록, 결과 dict)."""
    res = {'id': sid, 'name': name, 'kind': kind, 'ok': True, 'same': True, 'diffs': [], 'checks': [], 'known': [], 'tool': [], 'errors': [],
           'secs': [P.get('secs'), C.get('secs')], 'core': C.get('core')}
    lines = []
    noprev = bool(P.get('noprev'))
    if noprev:
        res['same'] = None
    for lab, R in (('앞 판', P), ('지금', C)):
        if R.get('tool'):
            res['tool'].append('%s: %s' % (lab, R['tool']))
    if C.get('tool'):
        res['ok'] = False
    errs_c = [e for e in C.get('errors') or []]
    if errs_c:
        res['errors'] = errs_c[:10]
        res['ok'] = False
    head = ''
    if noprev and not C.get('tool'):
        # 앞 판 없이: 상태 · 흐름은 견주지 않는다. 알려진 문제가 아직 있는지와 검사만 본다
        if kind == 'flow':
            fc = C.get('flow') or []
            hit = lambda it: sid == it or sid.startswith(str(it) + '_')   # noqa: E731
            for k in known:
                if hit(k.get('item')):
                    res['known'].append({'id': k['id'], 'name': k['name'], 'present': any(x in fc for x in k.get('layers', [])), 'was': None})
            res['flow'] = [None, fc]
            head = ' → '.join(map(ko_layer, fc))
        elif kind == 'state':
            core = C.get('core') or {}
            head = ' · '.join('%s %s' % (k, core[k] if not isinstance(core[k], (list, dict)) else short(core[k], 40))
                              for k in ('결과', '시간', '처치', '점령', '코인', '별무리', '경험치', '넘은 층', '상인', '받음', '재림', '완성')
                              if core.get(k) not in (None, '', [], {}))
    elif kind == 'state' and not C.get('tool') and not P.get('tool'):
        sp, _ = drop_ui(P.get('state'), ui_keys)
        sc, ui_c = drop_ui(C.get('state'), ui_keys)
        if ui_c:
            res['ui_keys'] = ui_c
        dd = diff(P.get('core'), C.get('core'), 'core') + diff(sp, sc, 'state')
        res['diffs'] = [(p, short(a), short(b)) for p, a, b in dd]
        res['same'] = not dd
        if dd:
            res['ok'] = False
        core = C.get('core') or {}
        bits = []
        for k in ('결과', '시간', '처치', '점령', '코인', '별무리', '경험치', '넘은 층', '상인', '받음', '재림', '완성'):
            v = core.get(k)
            if v not in (None, '', [], {}):
                bits.append('%s %s' % (k, v if not isinstance(v, (list, dict)) else short(v, 40)))
        head = ' · '.join(bits)
    elif kind == 'flow' and not C.get('tool') and not P.get('tool'):
        fp, fc = P.get('flow') or [], C.get('flow') or []
        hit = lambda it: sid == it or sid.startswith(str(it) + '_')   # first_room이면 first_room_m(휴대폰)에도 든다
        mine = [k for k in known if hit(k.get('item'))]
        allowed = set()
        for k in mine:
            present = any(x in fc for x in k.get('layers', []))
            res['known'].append({'id': k['id'], 'name': k['name'], 'present': present, 'was': any(x in fp for x in k.get('layers', []))})
            if not present:
                allowed |= set(k.get('layers', []))
        for ch in changes:
            if hit(ch.get('item')):
                allowed |= set(ch.get('drop', [])) | set(ch.get('add', []))
        same = fp == fc and (P.get('final') or {}).get('page') == (C.get('final') or {}).get('page')
        explained = [x for x in fp if x not in allowed] == [x for x in fc if x not in allowed]
        res['same'] = same
        res['flow'] = [fp, fc]
        if not same and not explained:
            res['ok'] = False
            res['diffs'] = [('흐름', ' → '.join(map(ko_layer, fp)), ' → '.join(map(ko_layer, fc)))]
        head = ' → '.join(map(ko_layer, fc)) + ('' if same else ('  (앞 판: ' + ' → '.join(map(ko_layer, fp)) + (' · 알려진 바뀜' if explained else '') + ')'))
    elif kind == 'check' and not C.get('tool') and not P.get('tool'):
        # 검사 장면은 검사가 통과하는지가 기준이다. 앞 판과 값이 다른 곳(예: 새 저장 칸)은 참고로만 적는다
        dd = diff(P.get('core'), C.get('core'), 'core')
        res['same'] = not dd and [c[1] for c in P.get('checks') or []] == [c[1] for c in C.get('checks') or []]
        res['notes'] = [(p, short(a), short(b)) for p, a, b in dd]
    # 검사(앞 판 결과도 함께)
    pc = {c[0]: c for c in P.get('checks') or []}
    for c in C.get('checks') or []:
        was = pc.get(c[0])
        res['checks'].append({'name': c[0], 'ok': bool(c[1]), 'extra': c[2], 'prev': None if was is None else bool(was[1])})
        if not c[1]:
            res['ok'] = False
    # 줄
    mark = '✓' if res['ok'] else '✗'
    tail = '앞 판 없음' if res['same'] is None else '같음' if res['same'] else '다름'
    if res['tool']:
        tail = '도구 오류'
    lines.append('%s %s — %s%s  (%s초 · %s초)' % (mark, name, tail, (' · ' + head) if head else '',
                                                 '-' if res['secs'][0] is None else res['secs'][0], '-' if res['secs'][1] is None else res['secs'][1]))
    for t in res['tool']:
        lines.append('    ! ' + t)
    for e in res['errors'][:4]:
        lines.append('    ! 지금 판 오류: ' + e[:200])
    for c in res['checks']:
        pv = '' if c['prev'] is None or c['prev'] == c['ok'] else (' (앞 판은 %s)' % ('통과' if c['prev'] else '실패'))
        lines.append('    %s %s — %s%s' % ('✓' if c['ok'] else '✗', c['name'], c['extra'], pv))
    for k in res['known']:
        lines.append('    △ 알려진 문제: %s — %s' % (k['name'], '아직 있음' if k['present'] else '고쳐짐'))
    if res.get('ui_keys'):
        lines.append('    · 화면만 쓰는 저장 칸(견주지 않음): ' + ', '.join(res['ui_keys']))
    for p, a, b in (res.get('notes') or [])[:6]:
        lines.append('    · 참고(앞 판과 다른 값): %s: %s → %s' % (p, a, b))
    if res['diffs']:
        lines.append('    다른 곳 %d개%s:' % (len(res['diffs']), ' (앞 10개)' if len(res['diffs']) > 10 else ''))
        for p, a, b in res['diffs'][:10]:
            lines.append('      %s: %s → %s' % (p, a, b))
        pr, cr = ((P.get('core') or {}).get('난수'), (C.get('core') or {}).get('난수'))
        if pr is not None and pr != cr:
            lines.append('      (난수를 부른 횟수: 앞 판 %s · 지금 %s — 화면 쪽에서 Math.random을 더 · 덜 부르면 뒤의 셈이 모두 달라진다)' % (pr, cr))
    if dump_dir:
        os.makedirs(dump_dir, exist_ok=True)
        for lab, R in (('prev', P), ('cur', C)):
            with open(os.path.join(dump_dir, '%s.%s.json' % (sid, lab)), 'w', encoding='utf-8') as f:
                json.dump({k: v for k, v in R.items()}, f, ensure_ascii=False, indent=1, sort_keys=True, default=str)
    return lines, res


def make_340(src):
    """3.4.0 사본을 띄워 돌아온 사람의 저장으로 기록 탭을 연 뒤 파일로 내보내, tools/fixtures/save_340.txt로 둔다."""
    with sync_playwright() as p:
        br = launch(p)
        side = Side('v340', '3.4.0', src, br)
        st = store_rich()
        g = side.open(store=st, seed=seed_of('make340'))
        try:
            ver = g.js('()=>VER')
            g.nav('rec')
            g.js('()=>drawRec()')
            with g.page.expect_download() as dl:
                g.must('#sv-file', '파일로 저장')
            text = open(dl.value.path(), encoding='utf-8').read().strip()
        finally:
            g.close()
            side.close()
            br.close()
    o = save_keys_of(text)
    os.makedirs(os.path.dirname(FIX340), exist_ok=True)
    with open(FIX340, 'w', encoding='utf-8') as f:
        f.write(text + '\n')
    print('3.4.0 저장 글 견본을 만들었다: %s (판 %s · 칸 %s · 마지막 탭 %r)' % (FIX340, ver, ', '.join(sorted(o)), o.get('aetherTab')))


def main():
    ap = argparse.ArgumentParser(description='흐름 · 상태가 앞 판과 같은지 본다')
    ap.add_argument('--prev', default=None, help='앞 판: 사본 폴더 또는 git:참조(예: git:main). 주지 않으면 tlib.PREV_DEFAULT(AETHER_PREV 또는 git:main)'
                    '이고, 그것을 찾지 못하면 앞 판 견주기를 건너뛴다')
    ap.add_argument('--no-prev', action='store_true', help='앞 판 없이 지금 판만 돌린다(검사만 판정하고 상태 · 흐름은 견주지 않는다)')
    ap.add_argument('--root', default='', help='지금 판 폴더(기본은 이 저장소)')
    ap.add_argument('--quick', action='store_true', help='빠르게(5분 안쪽): 큰 판 몇 개를 뺀다')
    ap.add_argument('--only', default='', help='이 장면만(쉼표로)')
    ap.add_argument('--strict', action='store_true', help='알려진 문제가 그대로여도 실패로 친다')
    ap.add_argument('--json', default='', help='기계가 읽을 결과를 쓸 파일')
    ap.add_argument('--dump', default='', help='장면마다 앞 판 · 지금 결과(상태 전부)를 이 폴더에 쓴다')
    ap.add_argument('--list', action='store_true', help='장면 목록만 보인다')
    ap.add_argument('--make-340', default='', metavar='DIR', help='3.4.0 사본으로 tools/fixtures/save_340.txt를 다시 만든다')
    a = ap.parse_args()
    if a.list:
        for sid, nm, kind, q, _ in SCENES:
            print('%-12s %-5s %s%s' % (sid, kind, nm, '' if q else '  (--quick에서는 뺌)'))
        return
    if a.make_340:
        return make_340(a.make_340)
    prev, why = prev_arg(a.prev, a.no_prev)
    if prev is None:
        sys.exit(report('flow_check', False, [why + ' (--prev로 폴더나 git:참조를 주거나 --no-prev로 지금 판만 본다)'], a.json, None))
    if why:
        print(why, file=sys.stderr, flush=True)
    only = set(x.strip() for x in a.only.split(',') if x.strip())
    todo = [s for s in SCENES if (not only or s[0] in only) and (s[3] or not a.quick or s[0] in only)]
    known, changes, ui_keys = load_known()
    t0 = time.time()
    lines, results = [], []
    with sync_playwright() as p:
        br = launch(p)
        P = Side('prev', '앞 판', prev, br) if prev else None
        C = Side('cur', '지금', a.root or ROOT, br)
        try:
            for sid, nm, kind, _, fn in todo:
                rp = run_scene(P, fn) if P else {'noprev': True}
                rc = run_scene(C, fn)
                cp = dict(split_items(sid, rp))
                for k, rv in split_items(sid, rc):
                    pv = rp if rp.get('noprev') else cp.get(k, {'tool': '앞 판 결과 없음'})
                    L, res = judge(k, SUBNAMES.get(k, nm), kind, pv, rv, known, changes, a.dump or None, ui_keys)
                    for x in L:
                        print(x, file=sys.stderr, flush=True)
                    lines += L
                    results.append(res)
        finally:
            if P:
                P.close()
            C.close()
            br.close()
    secs = round(time.time() - t0)
    if P:
        head = ['흐름 · 상태 점검: 앞 판 %s (%s) ↔ 지금 %s (%s)%s' % (P.ver or '?', prev_label(prev), C.ver or '?', a.root or '저장소', ' · 빠르게' if a.quick else '')]
    else:
        head = ['흐름 · 상태 점검: 지금 %s (%s)만 · 앞 판 없음(상태 · 흐름은 견주지 않고 검사만 판정한다)%s' % (C.ver or '?', a.root or '저장소', ' · 빠르게' if a.quick else '')]
    if why:
        head.append(why)
    bad = [r for r in results if not r['ok']]
    kn, seen_k = [], set()
    for k in (k for r in results for k in r['known']):   # 같은 문제가 여러 장면(휴대폰 판 등)에 걸리면 한 번만 적는다
        if (k['id'], k['present']) not in seen_k:
            seen_k.add((k['id'], k['present']))
            kn.append(k)
    tail = []
    if kn:
        tail.append('\n알려진 문제(%s):' % ('실패로 친다' if a.strict else '결과만 적는다 · --strict면 실패'))
        for k in kn:
            tail.append('  %s %s' % ('✗ 아직 있음 ·' if k['present'] else '✓ 고쳐짐 ·', k['name']))
    tail.append('\n요약: 장면 %d · 같음 %d · 다름 %d%s · 실패 %d · 걸린 시간 %d분 %d초' % (
        len(results), sum(1 for r in results if r['same'] is True), sum(1 for r in results if r['same'] is False),
        (' · 견주지 않음 %d' % sum(1 for r in results if r['same'] is None)) if any(r['same'] is None for r in results) else '',
        len(bad), secs // 60, secs % 60))
    if bad:
        tail.append('실패한 장면: ' + ', '.join(r['id'] for r in bad))
    fail = bool(bad) or (a.strict and any(k['present'] for k in kn))
    data = {'prev': prev_label(prev) if prev else '', 'cur': os.path.abspath(a.root or ROOT), 'prev_ver': P.ver if P else '', 'cur_ver': C.ver, 'quick': a.quick,
            'strict': a.strict, 'secs': secs, 'items': results}
    print('', file=sys.stderr)
    sys.exit(report('flow_check', not fail, head + lines + tail, a.json, data))


if __name__ == '__main__':
    main()
