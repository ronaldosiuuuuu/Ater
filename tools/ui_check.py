"""에테르 화면 점검(ui_check).

화면 크기 아홉(tlib.SIZES)마다 장면 약 50개를 실제로 눌러 열고 다음을 본다.
  ① 넘침: 문서가 창보다 넓어지는지(가로 스크롤) · 요소가 화면 밖으로 나가는지 · 칸(카드 · 줄 · 단추) 밖으로 삐져나오는지.
     그리고 글자가 너무 작은지(그린 크기 = 글꼴 크기 × zoom이 10px 미만, 글자 작게 판은 9px 미만. 일부러 작게 둔 글은
     tools/ui_base.json의 font에 「이름: 허용 px」로 두고 그 크기까지만 된다)
  ② 손가락 크기: 손가락 기기에서 주요 단추(탭 · 창의 주 단추 · 닫기 · 싸우기 · 스킬)가 44px보다 작은지.
     그리고 크기와 상관없이 주요 단추 가운데를 다른 것이 덮는지(가림)
  ③ 창을 열면 창 가운데 점의 맨 위 요소(elementFromPoint)가 그 창 안인지.
     그리고 창이 보이는 자리를 20px 격자로 찍어 창 밖의 것(물약 단추 같은 싸움 위 칸)이 창 위에 떠 있지 않은지
  ④ 겹쳐 열면 마지막에 연 창이 맨 위이고, 밑의 창은 그대로 열려 있는지
  ⑤ 뒤로 가기(history.back) · Esc가 맨 위 창 하나만 닫는지(닫지 않기로 한 창이면 아무것도 바뀌지 않는지)
  ⑥ 같은 id가 둘 이상인지
  ⑦ 보안 정책 위반(securitypolicyviolation) · 스크립트 오류(pageerror)
  ⑧ 계약 id(tools/ui_contract.json의 required_at_load · test_ids · keep_ids)가 하나씩 있는지
  ⑨ 끼워 넣는 자리 기능이 보이는지(?bc 손님: 방 정보 · 채팅 칸 · 준비 · #n-stat 글)
  ⑩ 글자 크기 작게 · 크게(설정)와 움직임 줄이기 판에서도 ① · ②
  덧붙여: 진행 막대 높이가 0인지 · 처음 화면 겹(제목 · 이름 · 패치 · 조작법)이 엉뚱한 때 뜨는지 ·
  초대 링크로 열 때 제목 · 패치가 뜨는지 · 방을 나간 뒤 방 칸이 남는지 · 빠른 채팅 창이 편성 띠에 가리는지

장면(--list로 목록):
  탭     메뉴 탭 여덟(대전 · 캐릭터 · 함께 · 유희 · 나락 · 가방 · 기록 · 설정)
  창     tools/ui_contract.json의 창(overlays) 목록을 그 open 차례(실제 입구 단추)대로 누른다
  겹침   지금 있는 길로 겹쳐 연다: 캐릭터 목록 → 상세 · 방 안 → 채팅 · 등반 → 보유 · 등반 → 상대 스킬 ·
         멈춤 → 상세 · 조작키 · 보유 · 결과 → 상세 · 임무 → 업적(지금 판에 길이 없으면 「길 없음」으로 적고 건너뛴다)
  싸움   1대1 · 3대3 · 등반(멈춤 포함) · 결과
  처음   처음 온 사람(제목 → 이름 → 첫 판 안내) · 돌아온 사람(제목 → 패치: 이 기기에서 본 판이 없는 저장) · 초대 링크(?room=코드)
  방     ?bc 방장과 손님(같은 브라우저 문맥 · 방 코드로): 방 정보 · 채팅 칸 · 준비 · 상태 글 · 판 중 빠른 채팅 · 나간 뒤
처음 화면 장면만 navigator.webdriver를 숨겨 사람처럼 연다. 나머지는 자동 시험 표시 그대로다(제목 · 패치가 뜨지 않는다).
돌아온 사람 저장은 tools/fixtures/ui_store.json(3.4.1 코드로 만든 것: 이름 · 코인 · 캐릭터 14 · 하던 등반과 물약 · 친구 · 전적)이다.

같은 결과가 나오게: 날짜는 2026-12-01 12:00(서울)에서 시작하는 가짜 시계(tlib.CLOCK_JS, 연 뒤 3초 앞으로),
Math.random · crypto.getRandomValues는 정해진 수열이고 누를 때마다 그 차례로 다시 심는다.
혼자 하는 판은 열리는 순간 멈춰 두었다가 3·2·1(게임 시간 2.2초)을 엔진 걸음으로 바로 넘기고 다시 멈춘 채로 잰다.
페이지가 바깥 주소로 보내는 fetch · sendBeacon(통계 …)은 막고 서비스 워커도 막는다. 재기 전에 끝이 있는 CSS 움직임은 끝으로 돌린다.
글꼴(fonts.googleapis.com · fonts.gstatic.com)은 망이 닿으면 받는다: 사람이 보는 글꼴로 재야 넘침 · 배치 지문이 맞고,
ui_base.json의 배치 지문도 그 글꼴로 잰 것이다. 글꼴을 못 받는 기계(망 없음 · CI)에서는 지문이 거의 다 「바뀜」으로 나온다(실패는 아니다).

배치 지문: 확인점 × 크기마다 tlib.layout_fp(창 · 메뉴 그릇 안 요소의 위치 · 크기)를 남긴다.
  --update-base면 tools/ui_base.json에 기준으로 쓴다(0.7초 뒤 한 번 더 재어 같은 값을 쓴다).
  기본 실행은 기준과 다르면 0.7초 뒤 다시 재고, 그래도 다르면 「바뀜」으로만 적는다. --strict-layout이면 실패다.
  글꼴이 기계마다 달라 지문은 같은 기계끼리만 견줄 만하다. ui_base.json의 ids는 계약 id를 본 확인점이다(⑧에 쓴다).
알려진 실패: tools/ui_known.json에 적힌 실패는 「알려진 실패」로 따로 세고, 그 밖의 새 실패만 실패로 센다(--strict면 알려진 것도 실패).
  전부 돌렸을 때, 알려진 목록에 있는데 이번에 실패하지 않은 것은 「고쳐짐」으로 적는다(목록에서 지울 때가 됐다는 뜻).

쓰는 법(저장소 맨 위에서):
  python tools/ui_check.py --quick                 # 크기 셋(390x844 · 844x390 · 1280x800) · 장면 일부(2분 20초쯤, 4분 안)
  python tools/ui_check.py                         # 크기 아홉 · 장면 전부(--jobs 3로 8분쯤. --update-base는 다시 재느라 10분쯤)
  python tools/ui_check.py --strict                # 알려진 실패도 실패로 친다(--strict-layout: 배치 지문이 바뀌어도 실패)
  python tools/ui_check.py --no-var --no-be        # 글자 크기 · 움직임 줄이기 판 / 뒤로 · Esc를 건너뛴다
  python tools/ui_check.py --shots 폴더             # 확인점 × 크기마다 사진(--shots-var면 글자 크기 · 움직임 줄이기 판도 「크기·판」 폴더에)
  python tools/ui_check.py --vars uiS,uiL --var-sizes 390x844,844x390   # 판과 그 판을 볼 크기를 고른다
  python tools/ui_check.py --var-flows fight:1v1,tower,first:back      # 판(글자 크기 · 움직임 줄이기)을 싸움 · 등반 · 처음 화면 흐름에도 돌린다
  python tools/ui_check.py --root ../사본           # 다른 사본(앞 판 등)을 띄워 본다
  python tools/ui_check.py --update-base           # 배치 지문 · 계약 id 자리 · 작은 글 허용 목록을 tools/ui_base.json에 새로 쓴다(주인 「좋아」 뒤에만)
  python tools/ui_check.py --update-font           # 작은 글 허용 목록(font)만 새로 쓴다(전부 돌리면 바꾸고, 좁게 돌리면 본 것만 고친다)
  python tools/ui_check.py --only tab,win:info     # 흐름 · 확인점 이름 앞부분으로 고른다
  python tools/ui_check.py --sizes 360x640         # 크기를 고른다
  python tools/ui_check.py --json 결과.json         # 기계가 읽을 결과
  python tools/ui_check.py --list                  # 흐름 · 확인점 목록
  python tools/ui_check.py --make-store            # 돌아온 사람 저장(tools/fixtures/ui_store.json)을 지금 코드로 다시 만든다
  python tools/ui_check.py --root ../앞 --struct-out 구조.json   # 앞 사본의 구조 지문을 쓴다
  python tools/ui_check.py --struct 구조.json --struct-allow svg,use   # 지금 판이 그 구조와 같은지 본다(모양만 바꾼 판)
구조 지문: 배치 지문은 색 · 글자 · 간격만 바꿔도 바뀐다. 모양만 바꾸는 판은 대신 tlib.struct_fp(보이는 요소의 깊이 · 태그 · id를
  문서 차례로 적은 것)로 요소 수 · 차례 · 품는 관계가 그대로인지 본다. 기준과 지금 판을 같은 기계 · 같은 크기 · 같은 확인점으로 재어야 한다.
  --struct-allow에 준 무늬의 요소(와 그 속)만 다르면 「허용한 바뀜」이다(아이콘을 더한 것 같은 일부러 한 바뀜).
화면을 옮겨 입구 단추가 바뀌면: 창은 tools/ui_contract.json의 overlays[].open.how를, 손으로 쓴 흐름은 이 파일의 flows()를 고친다.
"""
import argparse, fnmatch, json, multiprocessing as mp, os, re, sys, time, traceback

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from tlib import ROOT, SIZES, serve, launch, boot, new_context, clock_js, until, layout_fp, struct_fp, report  # noqa: E402

CONTRACT = os.path.join(HERE, 'ui_contract.json')
BASE = os.path.join(HERE, 'ui_base.json')
KNOWN = os.path.join(HERE, 'ui_known.json')
STORE = os.path.join(HERE, 'fixtures', 'ui_store.json')

ALL_SIZES = list(SIZES)
QUICK_SIZES = ['390x844', '844x390', '1280x800']
BE_SIZES = ['390x844', '1280x800']       # 뒤로 · Esc를 보는 크기(셈은 크기와 상관없어 둘만 본다)
BE_SIZES_QUICK = ['390x844']
VAR_SIZES = ['390x844', '360x640']       # 글자 크기 · 움직임 줄이기 판을 보는 크기(손가락 기기에서 작은 쪽)
VAR_SIZES_QUICK = ['390x844']
VARIANTS = {'uiS': '글자 작게', 'uiL': '글자 크게', 'rm': '움직임 줄이기'}
# ① 글자 크기 하한(그린 크기 px = 글꼴 크기 × zoom). 3.4.1 메뉴의 가장 작은 글은 10px이고, 글자 작게(zoom .92)면 9.2px다.
# 일부러 작게 둔 글(싸움 단추 딱지 등)은 ui_base.json의 font에 「이름: 허용 px」로 둔다(--update-base · --update-font로만 쓴다)
FONT_MIN = {'': 10.0, 'uiS': 9.0, 'uiL': 10.0, 'rm': 10.0}
# 바깥 주소는 이름을 못 찾게 한다. 프록시 없이 망에 닿는 곳(CI 등)에서는 글꼴도 못 받아 대체 글꼴로 잰다.
# 프록시를 거치는 기계에서는 이 막기가 듣지 않아 글꼴을 받는다(ui_base.json 지문은 그렇게 잰 것). fetch · 신호는 OFFLINE_JS가 막는다
NO_NET = ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1']
NOISE = ('Failed to load resource', 'net::ERR', 'ERR_NAME_NOT_RESOLVED', 'favicon', 'vibrate', 'PeerJS', 'peer', 'Peer')

TABS = ['play', 'adv', 'chars', 'bag', 'net', 'rec', 'opts', 'yuhui', 'abyss', 'tomb']
TAB_KO = {'play': '홈', 'adv': '모험', 'chars': '캐릭터', 'bag': '뽑기', 'net': '함께', 'yuhui': '유희', 'abyss': '나락', 'tomb': '무덤', 'rec': '기록', 'opts': '설정'}
# 4.0 셸(3단계): 아래 탭은 다섯. 기록 · 설정은 위 띠(Lv 고리 · 톱니), 유희 · 나락은 모험 탭 안에서 연다. 앞 판(3.4.1)은 옛 탭 단추 그대로
VIA = {'rec': [], 'opts': [], 'yuhui': ['adv'], 'abyss': ['adv'], 'tomb': ['adv']}
STAY = {'title', 'nickv', 'yh'}   # 뒤로 · Esc로 닫지 않기로 한 창(제목 · 이름 정하기 · 결투 중 유희): 아무것도 바뀌지 않아야 한다

# 주요 단추: 탭 · 창의 주 단추(.go) · 닫기 · 아래 칸 단추 · 싸우기 · 스킬 · ≡. 목록 줄은 뺀다
MAIN = ('#nav button, #start, #again, #again2, #back, #menu, #btns .sk, .go, .shut, .overlay:not(#sel) .dock button, '
        '[data-jw="close"], #i-close, #tw-out, #cv-x, #p-resume, #p-quit, #bd-close, #f-close, #b-close, #w-close, '
        '#pv-ok, #nk-ok, #inv-ok, #inv-no, #kv-out, #ach-out, #twinv-x, #sywin-x, #yh-out, #yh-quit, #qcb')
CARD = '.bcard, .tool, .pl, .rchip, .dock, .hubg, #roomb, #roomc'   # 이 칸 밖으로 안의 것이 삐져나오면 「칸 넘침」
BAR = '.mbar, progress, meter, [role="progressbar"]'                 # 진행 막대: 보이는데 높이가 2px 미만이면 실패
# ⑨ 방 안에서 보여야 하는 것(새 화면이 생기면 그 선택자를 더한다)
ROOM_INFO = ['#roomb', '#n-on', '#n-code', '[data-room-info]']      # 방 코드가 적힌 것 하나
ROOM_CHAT = ['#cbar', '#rc-in', '#chat-in', '[data-a="chat"]']
ROOM_READY = ['#n-ready', '[data-a="ready"]']
ROOM_UI = ['#roomb', '#roomc', '#cbar', '[data-room-info]', '[data-a="ready"]']   # 방을 나가면 보이지 않아야 하는 것

CHECK_KO = {
    'overflow': '① 넘침', 'card': '① 칸 넘침', 'font': '① 글자 크기', 'small': '② 44px', 'cover': '② 가림', 'top': '③ 맨 위',
    'float': '③ 창 위에 뜬 것', 'stack': '④ 겹쳐 열기', 'back': '⑤ 뒤로 가기', 'esc': '⑤ Esc', 'dupid': '⑥ 같은 id', 'error': '⑦ 스크립트 오류',
    'csp': '⑦ 보안 정책', 'ids': '⑧ 계약 id', 'room': '⑨ 끼워 넣는 자리', 'bar': '막대 높이', 'first': '처음 화면 겹',
    'qchat': '빠른 채팅 가림', 'left': '방 나간 뒤', 'entry': '입구 단추', 'open': '창이 열리지 않음', 'struct': '구조', 'tool': '도구',
}
CHECK_ORDER = list(CHECK_KO)

# ───────────────────────── 페이지에 넣는 도우미 ─────────────────────────
UC_JS = r"""
(()=>{ if(window.__uc) return; const U=window.__uc={csp:[],clicks:0};
  /* 난수: 정해진 수열. 누를 때마다(click) 그 차례로 다시 심어, 그사이 지난 장면 수가 달라도 누른 뒤의 결과가 같다 */
  let s=0x2545F491>>>0; Math.random=function(){ s^=s<<13; s>>>=0; s^=s>>>17; s^=s<<5; s>>>=0; return s/4294967296; };
  U.seed=n=>{ s=(0x2545F491^Math.imul((n|0)+1,0x9E3779B1))>>>0||1; };
  /* crypto.getRandomValues도 같은 수열에서 뽑는다(방 코드 · 친구 코드가 늘 같게) */
  try{ const gr=Crypto.prototype.getRandomValues; Crypto.prototype.getRandomValues=function(a){ if(!a||a.length==null||!a.BYTES_PER_ELEMENT) return gr.call(this,a);
      const m=2**(8*Math.min(4,a.BYTES_PER_ELEMENT)); for(let i=0;i<a.length;i++) a[i]=Math.floor(Math.random()*m); return a; }; }catch(e){}
  addEventListener('click',()=>{ U.seed(1000+(++U.clicks)); },true);
  document.addEventListener('securitypolicyviolation',e=>{ U.csp.push(String(e.effectiveDirective||e.violatedDirective||'')+' '+String(e.blockedURI||'')+' '+String(e.sourceFile||'').split('/').pop()+':'+(e.lineNumber||0)); });
  const WIN=__WIN__, CARD=__CARD__, BAR=__BAR__;
  const nm=el=>{ if(!el||el.nodeType!==1) return '(없음)'; if(el.id) return '#'+el.id; let t=el.tagName.toLowerCase(); const c=[...el.classList].slice(0,2); if(c.length) t+='.'+c.join('.');
    const d=el.dataset||{}; for(const k of ['p','s','a','v','n','m','d','jw','q','pull','bag','i','k']) if(d[k]!=null){ t+='['+k+'='+String(d[k]).slice(0,12)+']'; break; }
    const p=el.parentElement&&el.parentElement.closest('[id]'); return (p?'#'+p.id+' ':'')+t; };
  U.nm=nm;
  const shown=el=>{ if(!el||el.nodeType!==1||!el.isConnected) return false; const c0=getComputedStyle(el); if(c0.visibility==='hidden') return false;
    for(let a=el;a&&a.nodeType===1;a=a.parentElement){ const c=a===el?c0:getComputedStyle(a); if(c.display==='none'||+c.opacity<0.05) return false; }
    const r=el.getBoundingClientRect(); return r.width>0&&r.height>0; };
  U.shown=shown; U.shownId=id=>shown(document.getElementById(id));
  const inRoots=(el,R)=>!R||!R.length||R.some(r=>r.contains(el));
  const roots=L=>(L||[]).flatMap(s=>[...document.querySelectorAll(s)]);
  /* 끝이 있는 CSS 움직임(창이 떠오르는 fadein · 글자 rise 등)을 끝으로 돌린다. 끝없는 것(빛남)은 자리를 바꾸지 않아 둔다 */
  U.settle=()=>{ let n=0; try{ for(const a of document.getAnimations()){ try{ const t=a.effect&&a.effect.getComputedTiming&&a.effect.getComputedTiming(); if(t&&isFinite(t.endTime)&&a.playState!=='finished'){ a.finish(); n++; } }catch(e){} } }catch(e){} return n; };
  U.wins=()=>{ const out=[],seen=new Set(); const add=el=>{ if(!el||!el.id||seen.has(el.id)||el.id==='sel') return; seen.add(el.id); if(shown(el)) out.push(el.id); };
    for(const id of WIN) add(document.getElementById(id)); for(const el of document.querySelectorAll('.overlay[id],[data-sheet][id]')) add(el); return out.sort(); };
  const vbox=el=>{ const r=el.getBoundingClientRect(),W=innerWidth,H=innerHeight,l=Math.max(0,r.left),t=Math.max(0,r.top),rr=Math.min(W,r.right),b=Math.min(H,r.bottom); return {l,t,w:rr-l,h:b-t}; };
  /* ③ · ④ 창 가운데의 맨 위 요소가 그 창 안인지 */
  U.atop=id=>{ const el=document.getElementById(id); if(!el) return {id,open:false,why:'없다'}; if(!shown(el)) return {id,open:false,why:'숨어 있다'};
    const v=vbox(el); if(v.w<=0||v.h<=0) return {id,open:false,why:'화면 밖이다'}; const x=Math.round(v.l+v.w/2),y=Math.round(v.t+v.h/2),e=document.elementFromPoint(x,y);
    return {id,open:true,ok:!!e&&el.contains(e),hit:nm(e),x,y}; };
  /* 창 위에 뜬 것: 창이 보이는 자리를 촘촘한 격자(G px)로 찍어, 맨 위 요소가 창 밖의 것인 점을 센다(알림 #toast와 위 띠 카드 .ae-band(초대 · 4.0)는 뺀다) */
  const grid=(el,G,f)=>{ const v=vbox(el),out={}; if(v.w<=0||v.h<=0) return out; const nx=Math.max(1,Math.round(v.w/G)),ny=Math.max(1,Math.round(v.h/G));
    for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const x=v.l+v.w*(i+.5)/nx,y=v.t+v.h*(j+.5)/ny,e=f(x,y); if(!e||el.contains(e)||e.closest('#toast')||(e.closest('.ae-band')&&!el.closest('.ae-band'))) continue; const k=nm(e.closest('[id]')||e); out[k]=(out[k]||0)+1; }
    return out; };
  U.float=id=>{ const el=document.getElementById(id); if(!el||!shown(el)) return []; const o=grid(el,20,(x,y)=>document.elementFromPoint(x,y)); return Object.keys(o).sort().map(k=>k+' ('+o[k]+'점)'); };
  /* 눈에 보이는 맨 위(격자): 누르기를 받지 않는(pointer-events:none) 띠 · 막도 친다. 거의 투명한 것은 뺀다 */
  U.vtop=sel=>{ const el=document.querySelector(sel); if(!el||!shown(el)) return {sel,open:false,by:[]};
    const op=e=>{ let o=1; for(let a=e;a&&a.nodeType===1;a=a.parentElement) o*=+getComputedStyle(a).opacity; return o; };
    const st=document.createElement('style'); st.textContent='*{pointer-events:auto!important}'; document.head.appendChild(st); let o={};
    try{ o=grid(el,12,(x,y)=>document.elementsFromPoint(x,y).find(e=>op(e)>0.05&&getComputedStyle(e).visibility!=='hidden')); }finally{ st.remove(); }
    return {sel,open:true,by:Object.keys(o).sort().map(k=>k+' ('+o[k]+'점)')}; };
  /* ① 넘침: 문서 폭 · 화면 밖으로 나간 요소(스크롤 · 잘림 그릇 안은 뺀다) */
  U.overflow=()=>{ const W=innerWidth,de=document.documentElement,sw=Math.max(de.scrollWidth,document.body?document.body.scrollWidth:0),out=[];
    for(const el of document.body.getElementsByTagName('*')){ const r=el.getBoundingClientRect(); if(r.width<=0||r.height<=0||(r.right<=W+1&&r.left>=-1)) continue; if(!shown(el)) continue;
      let clip=false; for(let a=el.parentElement;a&&a!==document.body;a=a.parentElement){ const c=getComputedStyle(a); if(c.overflowX!=='visible'){ const q=a.getBoundingClientRect(); if(q.right<=W+1&&q.left>=-1){ clip=true; break; } } }
      if(clip) continue; out.push(nm(el)+' '+Math.round(r.left)+'~'+Math.round(r.right)+'px'); if(out.length>=6) break; }
    return {sw,W,out}; };
  /* ① 칸 넘침: 칸(카드 · 단추 묶음) 안의 것이 칸 밖으로 1px 넘게 삐져나온다 */
  U.cards=R=>{ const rs=roots(R),out=[]; for(const el of document.querySelectorAll(CARD)){ if(!inRoots(el,rs)) continue; const cs=getComputedStyle(el); if(cs.overflowX!=='visible') continue;
      const d=el.scrollWidth-el.clientWidth; if(d>=1&&el.clientWidth>0&&shown(el)) out.push(nm(el)+' +'+d+'px'); if(out.length>=8) break; } return out; };
  /* ① 글자 크기: 칸 안의 보이는 글(자기 글자를 가진 요소)의 그린 크기(글꼴 크기 × zoom)가 min px보다 작은 것.
     같은 이름(U.nm)은 가장 작은 것 하나로 모은다. SVG 속 글은 그림이라 뺀다 */
  U.fonts=(R,min)=>{ const rs=roots(R),best=new Map(),zc=new Map();
    const zoom=el=>{ if(!el||el.nodeType!==1) return 1; if(zc.has(el)) return zc.get(el); const z=(parseFloat(getComputedStyle(el).zoom)||1)*zoom(el.parentElement); zc.set(el,z); return z; };
    const own=el=>{ for(const c of el.childNodes) if(c.nodeType===3&&c.nodeValue.trim()) return true; return false; };
    for(const r of rs){ for(const el of [r,...r.getElementsByTagName('*')]){ if(!own(el)||el.closest('svg')||el.closest('script,style')) continue; if(!shown(el)) continue;
        const px=parseFloat(getComputedStyle(el).fontSize)*zoom(el); if(!(px<min-0.05)) continue; const k=nm(el); if(!best.has(k)||best.get(k)>px) best.set(k,px); } }
    return [...best].sort((a,b)=>a[1]-b[1]||(a[0]<b[0]?-1:1)).slice(0,20).map(([k,v])=>[k,Math.round(v*10)/10]); };
  /* 막대: 보이는데 높이가 거의 0 */
  U.bars=R=>{ const rs=roots(R),out=[]; for(const el of document.querySelectorAll(BAR)){ if(!inRoots(el,rs)) continue; let hid=false;
      for(let a=el;a&&a.nodeType===1;a=a.parentElement){ const c=getComputedStyle(a); if(c.display==='none'||c.visibility==='hidden'){ hid=true; break; } } if(hid) continue;
      const r=el.getBoundingClientRect(); if(r.width>0&&r.height<2) out.push(nm(el)+' 높이 '+r.height.toFixed(1)+'px'); } return out; };
  /* ② 44px */
  U.small=(sel,R)=>{ const rs=roots(R),out=[]; for(const el of document.querySelectorAll(sel)){ if(!inRoots(el,rs)||!shown(el)) continue; const r=el.getBoundingClientRect();
      if(r.width<43.5||r.height<43.5) out.push(nm(el)+' '+Math.round(r.width)+'×'+Math.round(r.height)); } return out; };
  /* ② 가림: 주요 단추 가운데의 맨 위 요소가 그 단추인지(화면 밖이면 스크롤해 보고 되돌린다. 알림 #toast는 잠깐이라 뺀다) */
  U.cover=(sel,R)=>{ const rs=roots(R),out=[],W=innerWidth,H=innerHeight;
    for(const el of document.querySelectorAll(sel)){ if(!inRoots(el,rs)||!shown(el)) continue; let r=el.getBoundingClientRect(); const saved=[];
      /* 창 안에 있어도 굴리는 칸(#pages 등) 가장자리에 잘려 있으면 굴려서 본다(잘린 아래쪽이 아래 탭 뒤에 걸쳐 「덮임」으로 잘못 잡히던 것) */
      let cut=false; for(const a of [...document.querySelectorAll('#pages,.overlay .wrap')]){ if(!a.contains(el)||a.scrollHeight<=a.clientHeight) continue; const q=a.getBoundingClientRect(); if(r.top<q.top-1||r.bottom>q.bottom+1) cut=true; }
      if(cut||r.top<0||r.bottom>H||r.left<0||r.right>W){ for(let a=el.parentElement;a;a=a.parentElement) if(a.scrollHeight>a.clientHeight||a.scrollWidth>a.clientWidth) saved.push([a,a.scrollTop,a.scrollLeft]);
        const se=document.scrollingElement; if(se) saved.push([se,se.scrollTop,se.scrollLeft]); try{ el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}); }catch(e){ el.scrollIntoView(); } r=el.getBoundingClientRect(); }
      const x=Math.round(Math.min(W-1,Math.max(0,r.left+r.width/2))),y=Math.round(Math.min(H-1,Math.max(0,r.top+r.height/2))),e=document.elementFromPoint(x,y);
      const ok=!!e&&(el.contains(e)||!!e.closest('#toast')||!!e.closest('.ae-band'));   /* 위 띠 카드(초대 · 4.0)도 알림처럼 잠깐 뜨고 닫힌다 */
      if(!ok) out.push(nm(el)+' ← '+nm(e));
      for(const [a,t,l] of saved.reverse()){ try{ a.scrollTop=t; a.scrollLeft=l; }catch(e){} } }
    return out; };
  U.dups=()=>{ const m={}; for(const el of document.querySelectorAll('[id]')) m[el.id]=(m[el.id]||0)+1; return Object.keys(m).filter(k=>m[k]>1).sort().map(k=>'#'+k+' ×'+m[k]); };
  U.has=ids=>ids.filter(id=>!!document.getElementById(id));
  U.first=()=>['title','nickv','patchv','welcome'].filter(id=>shown(document.getElementById(id)));
  U.snap=()=>{ let pg='',run=false,ps=false; try{ pg=typeof page==='string'?page:''; }catch(e){} try{ run=typeof running!=='undefined'&&!!running; ps=typeof paused!=='undefined'&&!!paused; }catch(e){}
    return {page:pg,wins:U.wins(),run,paused:ps}; };
  U.room=(Q)=>{ let N=null; try{ N=typeof NET!=='undefined'?NET:null; }catch(e){} const code=N&&N.code||'';
    const any=(L,pred)=>{ const o=[]; for(const s of L) for(const e of document.querySelectorAll(s)) if(shown(e)&&(!pred||pred(e))) o.push(nm(e)); return [...new Set(o)]; };
    const st=document.getElementById('n-stat');
    return {code,inroom:!!(N&&(N.host||N.client)),client:!!(N&&N.client),host:!!(N&&N.host),n:N&&N.players?N.players.length:0,
      info:any(Q.info,e=>!!code&&e.textContent.includes(code)),chat:any(Q.chat),ready:any(Q.ready),ui:any(Q.ui),
      stat:st?st.textContent.replace(/\s+/g,' ').trim():null,statShown:shown(st),bodyRoom:document.body.classList.contains('inroom')}; };
  /* 확인점에서 한 번에 재는 것 */
  U.cp=o=>{ U.settle(); const r={};
    r.overflow=U.overflow(); r.cards=U.cards(o.roots); r.bars=U.bars(o.roots); r.small=o.touch?U.small(o.main,o.roots):[]; r.fonts=U.fonts(o.roots,o.fmin||10);
    r.dups=U.dups(); r.wins=U.wins(); r.first=U.first(); r.ids=U.has(o.ids||[]);
    r.top=o.top?U.atop(o.top):null; r.stack=o.stack?o.stack.map(U.atop):null; r.csp=U.csp.splice(0);
    const tw=o.top||(o.stack?o.stack[o.stack.length-1]:null); r.float=tw?U.float(tw):[];
    let pg=''; try{ pg=typeof page==='string'?page:''; }catch(e){} r.page=pg; r.body=document.body.className; return r; };
})();
"""

# 누르기가 안 될 때 까닭을 찾는다
WHY_JS = r"""s=>{ const el=document.querySelector(s); if(!el) return '없다'; if(!__uc.shown(el)) return '보이지 않는다';
  const r=el.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2; if(x<0||y<0||x>innerWidth||y>innerHeight) return '화면 밖이다';
  const e=document.elementFromPoint(x,y); return e&&!el.contains(e)?'가려져 있다(← '+__uc.nm(e)+')':'누를 수 없다'; }"""
# 제목에 손을 댄 채로 둔다(4.0 제목은 다 읽힌 뒤 1초면 저절로 넘어가지만 손을 대고 있는 동안은 남는다). 다음 click:#title이 손을 뗀다
TITLE_HOLD = "js:const t=document.getElementById('title'); if(t) t.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))"
JS_CLICK = r"""s=>{ const b=document.querySelector(s); if(!b) return false; try{ b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true})); b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); }catch(e){} b.click(); return true; }"""
FIGHT_JS = "()=>typeof running!=='undefined'&&running&&typeof now==='number'&&now>=2.2&&typeof me!=='undefined'&&!!me"
# 판이 열렸으면 3·2·1(게임 시간 2.2초)을 엔진 걸음으로 바로 넘긴다. 손님(NET.client)은 걸음을 돌리지 않는다
FIGHT_GO_JS = """()=>{ if(typeof running==='undefined'||!running||typeof me==='undefined'||!me) return false; if(typeof NET!=='undefined'&&NET.client) return now>=2.2;
  if(window.__ucHeld){ window.__ucHeld=0; paused=false; __uc.seed(4242); }
  let n=0; try{ while(now<2.2&&n<400&&running&&!over&&!paused){ step(1/40); n++; } }catch(e){}
  if(window.__ucHold) paused=true;   /* 잴 동안 판을 멈춰 둔다(장면 수가 달라도 같은 상태). 멈춤 단추(≡) · 그만두기는 그대로 돈다 */
  return now>=2.2; }"""
# 판이 열리는 순간(begin) 멈춰 둔다. 혼자 하는 판에서만(방 흐름은 끈다)
HOLD_JS = """()=>{ window.__ucHold=1; try{ on('begin',()=>{ if(window.__ucHold){ paused=true; window.__ucHeld=1; } }); }catch(e){} }"""

# 돌아온 사람 저장 만들기(ui_contract_scan.BACK_PREP와 같은 것 + 등반 물약). 정해진 난수 · 가짜 시계 위에서 돈다
BACK_PREP = r"""()=>{ __uc.seed(7); localStorage.setItem('aetherName','시험이'); localStorage.setItem('aetherSeen','1');
  PF.coin=12000; PF.star=800; PF.w=12; PF.l=7; const ks=Object.keys(CH).filter(k=>!CH[k].re&&!CH[k].mon&&!CH[k].custom).slice(0,14); ks.forEach(k=>PF.own[k]=1); pfSave();
  try{ towerStart(false); }catch(e){} try{ document.getElementById('tower').hidden=true; }catch(e){}
  try{ TW.pot=[{id:'pot:heal',max:2,n:2},{id:'pot:wind',max:1,n:1}]; twStore(); }catch(e){}
  const T=__aeClock.t0;   /* 시각은 가짜 시계의 시작(2026-12-01 12:00 서울)에서 잰다 */
  try{ FRD.id='TESTCQDE23'; FRD.list=[{c:'ABCDEFGHJK',n:'벗',at:T-3600e3}]; FRD.recent=[{c:'LMNPQRSTUV',n:'지나간이',at:T-7200e3}]; frSave(); }catch(e){}
  try{ QOL.fav=ks.slice(0,2); QOL.hist=[{t:T-60e3,w:1,me:ks[0],foe:'상대',how:'1대1',d:1234}]; QOL.tw=[{t:T-90e3,key:ks[0],f:3,pw:2,d:5000,co:0}]; qolSave(); }catch(e){}
  localStorage.setItem('aetherTab','rec'); try{ save(); }catch(e){}
  const o={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); o[k]=localStorage.getItem(k); } return o; }"""


# ───────────────────────── 흐름(장면) ─────────────────────────
def nav(p):
    if p in ('rec', 'opts'):   # 문서 차례로 앞의 것(위 띠)을 누른다. 앞 판에는 위 띠가 없다
        return '#topbar [data-p="%s"], #nav button[data-p="%s"]' % (p, p)
    if p in ('yuhui', 'abyss', 'tomb'):   # 모험 탭 안의 입구(#adv는 #nav보다 뒤라 쉼표 목록을 쓰지 않는다)
        return '#adv [data-adv="%s"]' % p
    return '#nav button[data-p="%s"]' % p


def nav_steps(p):
    """그 탭(쪽)을 여는 걸음: 모험 탭 안의 쪽이면 모험 탭을 먼저 누른다(앞 판에는 모험 탭이 없으니 그때는 건너뛴다)."""
    if VIA.get(p):   # 앞 판(모험 탭 없음)은 옛 탭 단추
        return ['clickif:' + nav(v) for v in VIA[p]] + ['js:(()=>{ const a=document.querySelector(\'#adv [data-adv="%s"]\'); if(!a){ const b=document.querySelector(\'#nav button[data-p="%s"]\'); if(b) b.click(); } })()' % (p, p), 'clickif:' + nav(p)]
    return ['click:' + nav(p)]


def cp(label, ko, **kw):
    """확인점. top=맨 위여야 할 창 id · stack=연 차례의 창 id들(마지막이 맨 위) · roots=크기 · 가림을 볼 그릇 ·
    fp=배치 지문을 잴 그릇 · be='close'|'stay'(뒤로 · Esc를 볼 때 기대) · covers=계약 창 열쇠 'id|이름'."""
    d = {'cp': label, 'ko': ko}
    d.update(kw)
    return d


def win_key(ov):
    return ov['id'] + '|' + ov.get('name', '')


def flows(contract):
    """흐름 목록. 흐름 하나 = 한 페이지에서 차례대로 누르는 것과 그 사이의 확인점들."""
    F = []
    ovs = contract.get('overlays', {}).get('list', [])
    names = {}
    for ov in ovs:
        names.setdefault(ov['id'], ov.get('name', ''))

    # 1) 메뉴 탭 여덟
    st = []
    for t in TABS:
        st += nav_steps(t) + ['wait:250', cp('tab:' + t, '탭 · ' + TAB_KO[t], top='sel', roots=['#sel'], fp='#sel')]
    st += ['click:' + nav('play'), 'js:document.querySelector(\'#mode [data-m="6"]\').click()', 'wait:250',
           cp('tab:play.raid', '탭 · 대전(레이드 설정)', top='sel', roots=['#sel'], fp='#sel')]
    F.append(dict(id='tabs', ko='메뉴 탭 여덟', group='탭', scen='back', steps=st, quick=True, var=True))

    # 2) 손으로 쓴 흐름이 덮는 계약 창(같은 입구 단추를 누른다)
    hand_cover = set()

    # 3) 싸움 1대1 → 멈춤 → 상세 · 조작키 → 결과(→ 상세: 지금 판에는 길이 없다)
    st = ['click:#start', 'fight',
          cp('fight:1v1', '싸움 · 1대1', roots=['#pad', '#menu'], fp='#btns, #menu'),
          'click:#menu', 'show:pause', 'wait:650',
          cp('win:pause', '멈춤', top='pause', roots=['#pause'], fp='#pause', be='close', covers='pause|' + names.get('pause', '')),
          'click:#p-me', 'show:info',
          cp('stack:pause>info', '멈춤 → 내 캐릭터 상세', stack=['pause', 'info'], roots=['#info'], fp='#info', be='close'),
          'click:#i-close', 'hide:info', 'click:#p-keys', 'show:keysv',
          cp('stack:pause>keys', '멈춤 → 조작키', stack=['pause', 'keysv'], roots=['#keysv'], fp='#keysv', be='close'),
          'click:#kv-out', 'hide:keysv', 'click:#p-quit', 'clickif:#p-quit', 'show:res',
          cp('win:res', '결과', top='res', roots=['#res'], fp='#res header.brand, #res .dock', be='close', covers='res|' + names.get('res', '')),
          'opt:#res [data-i], #res .info, #res [data-a="detail"]', 'show:info',
          cp('stack:res>info', '결과 → 상세', stack=['res', 'info'], roots=['#info'], fp='#info', be='close')]
    hand_cover |= {'pause|' + names.get('pause', ''), 'res|' + names.get('res', '')}
    F.append(dict(id='fight:1v1', ko='싸움 1대1 · 멈춤 · 결과', group='싸움', scen='back', steps=st, quick=True))

    # 4) 싸움 3대3
    st = ['click:' + nav('play'), 'js:document.querySelector(\'#size [data-n="3"]\').click()', 'wait:200', 'click:#start', 'fight',
          cp('fight:3v3', '싸움 · 3대3', roots=['#pad', '#menu'], fp='#btns, #menu')]
    F.append(dict(id='fight:3v3', ko='싸움 3대3', group='싸움', scen='back', steps=st, quick=False))

    # 5) 등반: 첫 화면 → 시너지 도감 → 층 화면 → 보유 → 상대 스킬 → 가호 보기 → 싸움 → 멈춤 → 보유
    tw_home = [o for o in ovs if o['id'] == 'tower'][:1]
    tw_key = win_key(tw_home[0]) if tw_home else 'tower|'
    jw_g = [o for o in ovs if o['id'] == 'jwv' and 'fn:' in ' '.join(o.get('open', {}).get('how', []))][:1]
    jw_key = win_key(jw_g[0]) if jw_g else 'jwv|가호 보기'
    st = ['click:' + nav('play'), 'click:#hub-tw', 'show:tower',
          cp('win:tower', '등반 첫 화면', top='tower', roots=['#tower'], fp='#tower', be='close', covers=tw_key),
          'click:#sy-dex', 'show:sywin',
          cp('win:sywin', '등반 → 시너지 도감', stack=['tower', 'sywin'], roots=['#sywin'], fp='#sywin', be='close', covers='sywin|' + names.get('sywin', '')),
          'click:#sywin-x', 'hide:sywin', 'click:#tw-res', 'wait:300',
          cp('tower:floor', '등반 층 화면', top='tower', roots=['#tower'], fp='#tower'),
          'click:#tw-inv', 'show:twinv',
          cp('win:twinv', '등반 → 보유 권능 및 장비', stack=['tower', 'twinv'], roots=['#twinv'], fp='#twinv', be='close', covers='twinv|' + names.get('twinv', '')),
          'click:#twinv-x', 'hide:twinv', 'click:#tw-info', 'show:info',
          cp('stack:tower>info', '등반 → 상대 스킬(상세)', stack=['tower', 'info'], roots=['#info'], fp='#info', be='close'),
          'click:#i-close', 'hide:info', 'js:jwView(jwOf())', 'show:jwv',
          cp('win:jwv:가호', '등반 → 가호 보기', stack=['tower', 'jwv'], roots=['#jwv'], fp='#jwv', be='close', covers=jw_key),
          'click:#jwv [data-jw="close"]', 'hide:jwv', 'click:#tw-go', 'fight',
          cp('fight:tower', '싸움 · 등반', roots=['#pad', '#menu'], fp='#btns, #menu'),
          'click:#menu', 'show:pause', 'wait:650',
          cp('fight:tower>pause', '등반 싸움 → 멈춤', top='pause', roots=['#pause'], fp='#pause'),
          'click:#p-twinv', 'show:twinv',
          cp('stack:pause>inv', '등반 멈춤 → 보유', stack=['pause', 'twinv'], roots=['#twinv'], fp='#twinv', be='close')]
    hand_cover |= {tw_key, 'sywin|' + names.get('sywin', ''), 'twinv|' + names.get('twinv', ''), jw_key}
    F.append(dict(id='tower', ko='등반 화면 · 등반 싸움', group='겹침', scen='back', steps=st, quick=True))

    # 6) 임무 → 업적(지금 판에는 임무 창에서 업적으로 가는 길이 없다)
    st = ['click:' + nav('play'), 'click:#hub-ms', 'show:ae-boxv',   # 5단계: 임무 줄은 보상함 시트
          'opt:#tw-body #ach-open, #tw-body [data-a="ach"], #tw-body [data-ach]', 'show:achv',
          cp('stack:mission>ach', '임무 → 업적', stack=['ae-boxv', 'achv'], roots=['#achv'], fp='#achv', be='close')]
    F.append(dict(id='stack:mission>ach', ko='임무 → 업적', group='겹침', scen='back', steps=st, quick=False))

    # 7) 계약의 창: open 차례 그대로
    seen = {}
    for ov in ovs:
        oid, key = ov['id'], win_key(ov)
        n = seen[oid] = seen.get(oid, 0) + 1   # 같은 창의 둘째 길부터는 이름을 붙인다(건너뛴 길도 센다: 이름이 늘 같게)
        if oid in ('sel', 'title', 'nickv', 'patchv') or key in hand_cover:
            continue
        fid = 'win:' + oid + ('' if n == 1 else ':' + ov.get('name', str(n)))
        op = ov.get('open', {})
        st = []
        for h in op.get('how', []):
            if h.startswith('wait:'):
                st.append(h)
            elif h.startswith('fn:'):
                st.append('js:' + h[3:])
            else:
                st.append('click:' + h)
        stay = 'stay' if oid in STAY else 'close'
        st += ['show:' + oid, cp(fid, ov.get('name', oid), top=oid, roots=['#' + oid], fp='#' + oid, be=stay, covers=key)]
        F.append(dict(id=fid, ko=ov.get('name', oid), group='창', scen=op.get('scen', 'back'), query=op.get('query', ''),
                      steps=st, quick=fid in QUICK_WINS, var=True))

    # 8) 처음 화면(webdriver를 숨겨 사람처럼)
    #    4.0부터 제목은 다 읽힌 뒤 1초면 저절로 넘어간다. 잴 동안 남아 있게 제목에 손을 댄 채로 둔다(pointerdown: 손을 대고 있는 동안은
    #    넘어가지 않는다 · 떼면 넘어간다). 처음 온 사람은 이름을 정하면 바로 첫 판 안내(싸움)가 시작되고 패치 내역 · 조작법은 뜨지 않는다.
    #    돌아온 사람 저장(fixtures)에는 이 기기에서 본 판(aetherUiDev.pv)이 없어 패치 내역이 뜬다(새 판을 처음 연 사람)
    st = ['show:title', TITLE_HOLD, cp('first:title', '처음 온 사람 · 제목', top='title', roots=['#title'], fp='#title', be='stay', covers='title|' + names.get('title', '')),
          'click:#title', 'show:nickv',
          cp('first:nickv', '처음 온 사람 · 이름 정하기', top='nickv', roots=['#nickv'], fp='#nickv', be='stay', covers='nickv|' + names.get('nickv', '')),
          'type:#nk-in=시험이', 'click:#nk-ok', 'fight',
          cp('first:tut', '처음 온 사람 · 이름 뒤 첫 판 안내', roots=['#pad', '#menu'], fp='#btns, #menu')]
    F.append(dict(id='first:fresh', ko='처음 온 사람', group='처음', scen='fresh_h', steps=st, quick=False))
    st = ['show:title', TITLE_HOLD, cp('first:title.back', '돌아온 사람 · 제목', top='title', roots=['#title'], fp='#title', be='stay'),
          'click:#title', 'show:patchv',
          cp('first:patchv.back', '돌아온 사람 · 패치 내역', top='patchv', roots=['#patchv'], fp='#patchv', be='close', covers='patchv|' + names.get('patchv', '')),
          'click:#pv-ok', 'hide:patchv', 'wait:300',
          cp('first:menu.back', '돌아온 사람 · 첫 메뉴(마지막 탭)', top='sel', roots=['#sel'], fp='#sel')]
    F.append(dict(id='first:back', ko='돌아온 사람', group='처음', scen='back_h', steps=st, quick=True))
    F.append(dict(id='first:room', ko='초대 링크(?room=ABCD)로 연 돌아온 사람', group='처음', scen='back_h', query='?room=ABCD', special='roomlink', quick=True,
                  steps=[cp('first:room', '초대 링크로 열기', roots=['#sel'])]))

    # 9) ?bc 방(방장 · 손님)
    F.append(dict(id='room', ko='?bc 방장 · 손님', group='방', scen='back', special='room', quick=True,
                  steps=[cp('room:host', '방장 · 함께 탭', roots=['#sel'], fp='#sel'),
                         cp('room:guest', '손님 · 함께 탭', roots=['#sel'], fp='#sel'),
                         cp('room:guest.play', '손님 · 대전 탭', roots=['#sel'], fp='#sel'),
                         cp('room:fight', '손님 · 판 중 빠른 채팅', roots=['#pad', '#menu', '#qcp'], fp='#btns, #menu'),
                         cp('room:left', '손님 · 방 나간 뒤 대전 탭', roots=['#sel'], fp='#sel')]))
    labels = [s['cp'] for f in F for s in f['steps'] if isinstance(s, dict)]
    dup = sorted({x for x in labels if labels.count(x) > 1})
    if dup:   # 확인점 이름은 기준 파일 · 사진 이름의 열쇠라 겹치면 안 된다
        raise ValueError('확인점 이름이 겹친다: ' + ', '.join(dup))
    return F


# --quick에 넣는 계약 창(주시 도감은 알려진 문제 「뒤로 안 닫힘」을 본다)
QUICK_WINS = {'win:info', 'win:jwv', 'win:achv', 'win:keysv', 'win:chatv', 'win:invv', 'win:welcome', 'win:resetv'}


# ───────────────────────── 실행(한 크기 · 한 판) ─────────────────────────
class Job:
    """한 크기 · 한 판(보통 · 글자 작게 · 글자 크게 · 움직임 줄이기)을 도는 일. 결과는 dict로 모은다."""

    def __init__(self, br, base, size, var, F, opt, store, ids):
        self.br, self.base, self.size, self.var, self.F, self.opt = br, base, size, var, F, opt
        self.store, self.ids = store, ids
        self.touch = SIZES[size]['touch']
        self.fails, self.cps, self.notes = [], [], []
        self.ctx = None

    # ── 기록 ──
    def fail(self, check, label, target, text):
        self.fails.append({'check': check, 'cp': label, 'size': self.size, 'var': self.var, 'target': target, 'text': text})

    def note(self, label, text):
        self.notes.append({'cp': label, 'size': self.size, 'var': self.var, 'text': text})

    # ── 페이지 ──
    def context(self):
        if self.ctx is None:
            kw = {'reduced_motion': 'reduce'} if self.var == 'rm' else {}
            self.ctx = new_context(self.br, self.size, offline='js', **kw)   # 글꼴은 받고(배치 지문 기준이 그 글꼴로 잰 것) fetch · 신호만 막는다
            self.ctx.add_init_script(clock_js())
            self.ctx.add_init_script(self.opt['uc_js'])
        return self.ctx

    def store_for(self, scen):
        if not scen.startswith('back'):
            return None
        st = dict(self.store)
        if self.var in ('uiS', 'uiL', 'rm'):
            try:
                a1 = json.loads(st.get('aether1') or '{}')
                o = a1.setdefault('OPT', {})
                if self.var == 'uiS':
                    o['uiz'] = 's'
                elif self.var == 'uiL':
                    o['uiz'] = 'l'
                else:
                    o['rm'] = 1   # 설정에 움직임 줄이기(rm)가 생기면 켜진다. 없으면 엔진이 이 칸을 읽지 않는다
                st['aether1'] = json.dumps(a1, ensure_ascii=False)
            except Exception:
                pass
        return st

    def open(self, scen, query='', fresh=True, store='auto', hold=True):
        ctx = self.context()
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(('error', str(getattr(e, 'message', e))[:240])))
        pg.on('console', lambda m: m.type == 'error' and not any(x in m.text for x in NOISE) and errs.append(('console', m.text[:240])))
        pg._errs = errs
        st = self.store_for(scen) if store == 'auto' else store
        human = scen.endswith('_h')
        boot(pg, self.base, query=query, fresh=fresh, store=st, webdriver=False if human else None, settle=350, timeout=30000)
        pg.evaluate('()=>{ try{ __aeClock.skip(3000); }catch(e){} }')
        if hold:
            pg.evaluate(HOLD_JS)
        return pg

    # ── 한 걸음 ──
    def step(self, pg, s, label, record=True):
        """걸음 하나. 계속 갈 수 없으면 'stop', 길이 없으면 'skip'."""
        kind, _, arg = s.partition(':')
        if kind == 'click':
            try:
                pg.click(arg, timeout=3000)
            except Exception:
                why = pg.evaluate(WHY_JS, arg)
                if record:
                    self.fail('entry', label, arg, '입구 단추 %s를 누르지 못했다 · %s' % (arg, why))
                if why == '없다' or not pg.evaluate(JS_CLICK, arg):
                    return 'stop'
            pg.wait_for_timeout(150)
        elif kind == 'clickif':   # 아직 보이면 누른다(그만두기처럼 두 번 눌러야 할 때가 있는 단추)
            if pg.evaluate("s=>{ const e=document.querySelector(s); return !!e&&__uc.shown(e); }", arg):
                return self.step(pg, 'click:' + arg, label, record)
        elif kind == 'opt':
            sel = pg.evaluate("s=>{ for(const q of s.split(/,\\s*/)){ const e=document.querySelector(q); if(e&&__uc.shown(e)) return q; } return ''; }", arg)
            if not sel:
                return 'skip'
            try:
                pg.click(sel, timeout=3000)
            except Exception:
                pg.evaluate(JS_CLICK, sel)
            pg.wait_for_timeout(150)
        elif kind == 'js':
            try:
                pg.evaluate('()=>{ ' + arg + '; }')
            except Exception as e:
                if record:
                    self.fail('tool', label, arg[:60], '준비 식이 실패했다: %s · %s' % (arg[:60], str(e)[:120]))
            pg.wait_for_timeout(150)
        elif kind == 'wait':
            pg.wait_for_timeout(int(arg))
        elif kind == 'show':
            if not until(pg, 'id=>__uc.shownId(id)', 5000, 100, arg=arg):
                if record:
                    self.fail('open', label, '#' + arg, '#%s 창이 열리지 않았다' % arg)
                return 'stop'
        elif kind == 'hide':
            if not until(pg, 'id=>!__uc.shownId(id)', 3000, 100, arg=arg):
                if record:
                    self.fail('entry', label, '#' + arg, '#%s 창이 닫기 단추로 닫히지 않았다' % arg)
                pg.evaluate("id=>{ const e=document.getElementById(id); if(e){ e.hidden=true; } }", arg)
        elif kind == 'fight':
            until(pg, "()=>typeof running!=='undefined'&&running&&typeof me!=='undefined'&&!!me", 8000, 50)
            pg.evaluate(FIGHT_GO_JS)
            if not until(pg, FIGHT_JS, 8000, 100):
                if record:
                    self.fail('open', label, 'running', '판이 열리지 않았다(3·2·1이 끝나지 않음)')
                return 'stop'
            pg.wait_for_timeout(200)
        elif kind == 'type':
            sel, _, txt = arg.partition('=')
            try:
                pg.fill(sel, txt, timeout=3000)
            except Exception:
                if record:
                    self.fail('entry', label, sel, '%s 칸에 글을 넣지 못했다' % sel)
                return 'stop'
        elif kind == 'until':
            if not until(pg, arg, 6000, 100) and record:
                self.fail('tool', label, arg[:60], '기다린 조건이 오지 않았다: ' + arg[:80])
        else:
            raise ValueError(s)
        return 'ok'

    # ── 확인점 ──
    def check(self, pg, c, flow, extra=None):
        label = c['cp']
        roots = c.get('roots') or []
        pg.wait_for_timeout(120)
        try:
            r = pg.evaluate('o=>__uc.cp(o)', {'top': c.get('top'), 'stack': c.get('stack'), 'roots': roots, 'main': MAIN,
                                              'touch': self.touch, 'ids': self.ids, 'fmin': FONT_MIN.get(self.var, FONT_MIN[''])})
        except Exception as e:
            self.fail('tool', label, '', '확인점을 재지 못했다: ' + str(e)[:160])
            return
        out = {'cp': label, 'size': self.size, 'var': self.var, 'wins': r['wins'], 'page': r['page'], 'body': r['body'], 'ids': r['ids']}
        # 배치 지문 · 사진(보통 판만)
        if self.var == '' and c.get('fp'):
            try:
                fp = layout_fp(pg, c['fp'])
                want = self.opt.get('base_fp', {}).get('%s|%s' % (self.size, label))
                if not self.opt.get('struct') and (self.opt.get('update') or (want and fp != want)):
                    for _ in range(2):   # 엿보기 타이머가 덧붙이는 칸이 아직 안 붙었을 수 있다
                        pg.wait_for_timeout(700)
                        pg.evaluate('()=>__uc.settle()')
                        fp2 = layout_fp(pg, c['fp'])
                        if fp2 == fp or fp2 == want:
                            fp = fp2
                            break
                        fp = fp2
                out['fp'] = fp
            except Exception:
                out['fp'] = None
            # 구조 지문(--struct · --struct-out): 배치 지문을 다시 재지 않고, 늘 같은 기다림(0.7초씩 두 번까지) 뒤 같아진 값을 쓴다.
            # 기준 판과 지금 판이 같은 때에 재야 엿보기 타이머가 덧붙이는 칸까지 같게 본다
            if self.opt.get('struct'):
                try:
                    s0 = struct_fp(pg, c['fp'], detail=True)
                    for _ in range(2):
                        pg.wait_for_timeout(700)
                        pg.evaluate('()=>__uc.settle()')
                        s1 = struct_fp(pg, c['fp'], detail=True)
                        same = s1[0] == s0[0]
                        s0 = s1
                        if same:
                            break
                    out['struct'] = [s0[0], s0[1]]
                except Exception:
                    out['struct'] = None
        if self.opt.get('shots') and (self.var == '' or self.opt.get('shots_var')):
            d = os.path.join(self.opt['shots'], self.size + ('·' + self.var if self.var else ''))
            os.makedirs(d, exist_ok=True)
            try:
                pg.screenshot(path=os.path.join(d, re.sub(r'[^\w.\-가-힣]+', '_', label) + '.png'), animations='disabled', caret='hide')
            except Exception:
                pass
        # ① 넘침
        ov = r['overflow']
        if ov['sw'] > ov['W'] + 1:
            self.fail('overflow', label, 'document', '문서 폭 %dpx > 창 폭 %dpx(가로로 밀린다)' % (ov['sw'], ov['W']))
        for x in ov['out']:
            self.fail('overflow', label, x.rsplit(' ', 1)[0], '화면 밖으로 나간다: ' + x)
        for x in r['cards']:
            self.fail('card', label, x.rsplit(' ', 1)[0], '칸 밖으로 삐져나온다: ' + x)
        for x in r['bars']:
            self.fail('bar', label, x.split(' 높이')[0], '진행 막대가 보이지 않는다: ' + x)
        # ① 글자 크기: 기준(ui_base.json font)에 있는 작은 글은 그 크기까지 된다. 더 작아지거나 새로 생기면 실패
        fmin = FONT_MIN.get(self.var, FONT_MIN[''])
        allow = self.opt.get('font_ok', {})
        out['fonts'] = r.get('fonts') or []
        for tg, px in out['fonts']:
            ok_px = allow.get(tg)
            if ok_px is not None and px >= ok_px - 0.05:
                continue
            self.fail('font', label, tg, '글자가 너무 작다: %s %.1fpx (하한 %gpx%s)' % (tg, px, fmin, ' · 기준 %.1fpx' % ok_px if ok_px is not None else ''))
        # ② 44px · 가림
        for x in r['small']:
            self.fail('small', label, x.rsplit(' ', 1)[0], '손가락으로 누르기 작다: ' + x)
        try:
            cov = pg.evaluate('([s,r])=>__uc.cover(s,r)', [MAIN, roots])
        except Exception:
            cov = []
        for x in cov:
            self.fail('cover', label, x.split(' ← ')[0], '주요 단추를 다른 것이 덮는다: ' + x)
        # ③ · ④
        if r['top'] is not None:
            t = r['top']
            if not t.get('open'):
                self.fail('top', label, '#' + t['id'], '#%s 창이 열려 있지 않다(%s)' % (t['id'], t.get('why', '')))
            elif not t.get('ok'):
                self.fail('top', label, '#' + t['id'], '#%s 창 가운데(%d,%d)의 맨 위가 %s다' % (t['id'], t['x'], t['y'], t['hit']))
        if r['stack']:
            L = r['stack']
            for t in L[:-1]:
                if not t.get('open'):
                    self.fail('stack', label, '#' + t['id'], '밑의 창 #%s가 닫혔다(%s)' % (t['id'], t.get('why', '')))
            t = L[-1]
            if not t.get('open'):
                self.fail('stack', label, '#' + t['id'], '마지막에 연 #%s 창이 열려 있지 않다(%s)' % (t['id'], t.get('why', '')))
            elif not t.get('ok'):
                self.fail('stack', label, '#' + t['id'], '마지막에 연 #%s 창이 맨 위가 아니다 · 가운데(%d,%d)의 맨 위가 %s다' % (t['id'], t['x'], t['y'], t['hit']))
        tw = c.get('top') or (c.get('stack') or [None])[-1]
        for x in r.get('float', []):
            self.fail('float', label, x.split(' (')[0], '#%s 창 위에 다른 것이 떠서 창 일부를 덮는다: %s' % (tw, x))
        # ⑥ · ⑦
        for x in r['dups']:
            self.fail('dupid', label, x.split(' ')[0], '같은 id가 여럿이다: ' + x)
        for x in r['csp']:
            self.fail('csp', label, x.split(' ')[0], '보안 정책 위반: ' + x)
        errs, pg._errs[:] = list(pg._errs), []
        for k, m in errs:
            if k == 'error':
                self.fail('error', label, m[:60], '스크립트 오류: ' + m)
            else:
                self.note(label, '콘솔 오류: ' + m)
        if extra:
            extra(pg, out, r)
        self.cps.append(out)

    # ── 뒤로 · Esc ──
    def backesc(self, flow, idx, c, mode):
        label = c['cp']
        top = c.get('top') or (c.get('stack') or [None])[-1]
        if not top or top == 'sel':
            return
        pg = None
        try:
            pg = self.open(flow['scen'], flow.get('query', ''))
            for s in flow['steps'][:idx]:
                if isinstance(s, dict):
                    continue
                r = self.step(pg, s, label, record=False)
                if r == 'skip':   # 지금 판에 길이 없는 확인점(본 흐름에서 「길 없음」으로 적는다)
                    return
                if r != 'ok':
                    self.note(label, '%s 장면을 다시 열지 못해 %s를 보지 않았다(%s)' % (label, mode, s))
                    return
            pg.wait_for_timeout(300)
            pg.evaluate('()=>__uc.settle()')
            s0 = pg.evaluate('()=>__uc.snap()')
            if top not in s0['wins']:
                self.note(label, '%s: 다시 연 뒤 #%s가 보이지 않아 보지 않았다' % (mode, top))
                return
            if mode == 'back':
                pg.evaluate('()=>history.back()')
            else:
                pg.keyboard.press('Escape')
            pg.wait_for_timeout(550)
            s1 = pg.evaluate('()=>__uc.snap()')
            name = '뒤로 가기' if mode == 'back' else 'Esc'
            gone = sorted(set(s0['wins']) - set(s1['wins']))
            came = sorted(set(s1['wins']) - set(s0['wins']))
            bits = []
            if c.get('be') == 'stay':
                if gone or came:
                    bits.append('닫지 않기로 한 창인데 창이 바뀌었다(닫힘 %s · 열림 %s)' % (gone, came))
            else:
                if top not in gone:
                    bits.append('#%s 창이 그대로다' % top)
                others = [x for x in gone if x != top]
                if others:
                    bits.append('밑의 창도 닫혔다: ' + ', '.join('#' + x for x in others))
                if came:
                    bits.append('다른 창이 열렸다: ' + ', '.join('#' + x for x in came))
            if s0['page'] != s1['page'] and not s0['run']:
                bits.append('밑의 탭이 %s → %s로 바뀌었다' % (s0['page'], s1['page']))
            errs = [m for k, m in pg._errs if k == 'error']
            for m in errs:
                self.fail('error', label, m[:60], '%s 뒤 스크립트 오류: %s' % (name, m))
            if bits:
                self.fail(mode, label, '#' + top, '%s 한 번에 맨 위 창만 닫히지 않는다: %s' % (name, ' · '.join(bits)))
            self.cps.append({'cp': label, 'size': self.size, 'var': self.var, 'be': mode, 'ok': not bits})
        except Exception as e:
            self.fail('tool', label, mode, '%s 점검 중 도구 오류: %s' % (mode, str(e)[:160]))
        finally:
            if pg:
                try:
                    pg.close()
                except Exception:
                    pass

    # ── 흐름 ──
    def run_flow(self, f, mode):
        """mode='main'이면 흐름을 돌며 확인점을 재고, 'be'면 확인점마다 새로 열어 뒤로 · Esc만 본다."""
        if mode == 'be':
            for i, s in enumerate(f['steps']):
                if isinstance(s, dict) and s.get('be') and not f.get('special') and self.opt['want'](s['cp']):
                    for m in ('back', 'esc'):
                        self.backesc(f, i, s, m)
            return
        sp = f.get('special')
        if sp == 'room':
            return self.flow_room(f)
        if sp == 'roomlink':
            return self.flow_roomlink(f)
        pg = None
        try:
            pg = self.open(f['scen'], f.get('query', ''))
            label0 = next((s['cp'] for s in f['steps'] if isinstance(s, dict)), f['id'])
            if not f['scen'].endswith('_h'):   # 자동 시험으로 연 장면: 처음 화면 겹이 없어야 한다
                fl = pg.evaluate('()=>__uc.first()')
                bad = [x for x in fl if x != 'welcome' or f['scen'] != 'fresh']
                if bad:
                    self.fail('first', label0, ','.join(bad), '자동 시험으로 열었는데 처음 화면 겹이 떴다: ' + ', '.join('#' + x for x in bad))
            for i, s in enumerate(f['steps']):
                if isinstance(s, dict):
                    if self.opt['want'](s['cp']):
                        self.check(pg, s, f)
                    continue
                r = self.step(pg, s, (next((x['cp'] for x in f['steps'][i:] if isinstance(x, dict)), f['id'])))
                if r == 'skip':
                    nxt = next((x for x in f['steps'][i:] if isinstance(x, dict)), None)
                    if nxt:
                        self.cps.append({'cp': nxt['cp'], 'size': self.size, 'var': self.var, 'skip': '지금 판에 길이 없다(%s)' % s[4:]})
                    break
                if r == 'stop':
                    break
        except Exception as e:
            self.fail('tool', f['id'], '', '흐름 %s 도구 오류: %s' % (f['id'], str(e)[:200]))
        finally:
            if pg:
                try:
                    pg.close()
                except Exception:
                    pass

    def flow_roomlink(self, f):
        """초대 링크(?room=코드)로 연 사람: 제목 · 패치 내역이 뜨지 않아야 한다(방 들어가기만)."""
        c = f['steps'][0]
        pg = None
        try:
            pg = self.open(f['scen'], f.get('query', ''))
            pg.wait_for_timeout(900)
            seen = set(pg.evaluate('()=>__uc.first()'))
            if 'title' in seen:   # 제목이 떴으면 누르고 다음 겹을 본다
                try:
                    pg.click('#title', timeout=3000)
                except Exception:
                    pg.evaluate(JS_CLICK, '#title')
                pg.wait_for_timeout(1100)
                seen |= set(pg.evaluate('()=>__uc.first()'))
            bad = [x for x in ('title', 'nickv', 'patchv') if x in seen]
            if bad:
                self.fail('first', c['cp'], ','.join(bad), '초대 링크로 열었는데 처음 화면 겹이 떴다: ' + ' → '.join('#' + x for x in bad))
            for x in ('patchv', 'nickv'):
                pg.evaluate("id=>{ const e=document.getElementById(id); if(e) e.remove(); }", x)
            pg.wait_for_timeout(300)

            def ex(p, out, r):
                code = p.evaluate("()=>{ const i=document.getElementById('n-join-code'); return i?i.value:''; }")
                out['room_code'] = code
                if code != 'ABCD':
                    self.fail('room', c['cp'], '#n-join-code', '초대 링크의 방 코드가 들어가기 칸에 없다(%r)' % code)
            self.check(pg, dict(c, top='sel'), f, ex)
        except Exception as e:
            self.fail('tool', c['cp'], '', '도구 오류: ' + str(e)[:200])
        finally:
            if pg:
                pg.close()

    def flow_room(self, f):
        """?bc 방: 방장(H)이 방을 만들고 손님(G)이 같은 브라우저 문맥의 둘째 탭에서 방 코드로 들어온다."""
        C = {s['cp']: s for s in f['steps']}
        H = G = None
        try:
            H = self.open('back', '?bc', hold=False)
            self.step(H, 'click:' + nav('net'), 'room:host')
            if self.step(H, 'click:#n-host', 'room:host') != 'ok' or not until(H, '()=>NET.host&&!!NET.code', 6000, 100):
                self.fail('room', 'room:host', '#n-host', '방을 만들지 못했다')
                return
            code = H.evaluate('()=>NET.code')
            G = self.open('back', '?bc&room=' + code, fresh=False, store=None, hold=False)
            G.evaluate("()=>{ const i=document.getElementById('n-name'); if(i) i.value='손님이'; }")
            G.wait_for_timeout(700)
            self.step(G, 'click:#n-join', 'room:guest')
            if not until(G, '()=>NET.client&&NET.players.length>1', 8000, 100):
                self.fail('room', 'room:guest', '#n-join', '손님이 방에 들어오지 못했다(방 코드 %s)' % code)
                return
            until(H, '()=>NET.players.length>1', 4000, 100)
            H.wait_for_timeout(400)
            G.wait_for_timeout(400)
            want = self.opt['want']

            def need(lbl, r, who):
                """⑨ 방 안에서 보여야 하는 것: 방 정보(방 코드) · 채팅 칸 · (손님) 준비 · (함께 탭) #n-stat 상태 글."""
                bits = []
                if not r['info']:
                    bits.append(('info', '방 정보(방 코드 %s가 적힌 칸)가 보이지 않는다' % r['code']))
                if not r['chat']:
                    bits.append(('chat', '채팅 칸이 보이지 않는다'))
                if who == 'guest' and not r['ready']:
                    bits.append(('ready', '준비 단추가 보이지 않는다'))
                if lbl in ('room:host', 'room:guest') and not (r['stat'] and r['statShown']):
                    bits.append(('#n-stat', '#n-stat 상태 글이 %s' % ('비었다' if not r['stat'] else '보이지 않는다')))
                for tg, b in bits:
                    self.fail('room', lbl, tg, b)

            Q = {'info': ROOM_INFO, 'chat': ROOM_CHAT, 'ready': ROOM_READY, 'ui': ROOM_UI}
            if want('room:host'):
                self.check(H, C['room:host'], f, lambda p, out, r: (out.update(room=p.evaluate('q=>__uc.room(q)', Q)), need('room:host', out['room'], 'host')))
            if want('room:guest'):
                self.step(G, 'click:' + nav('net'), 'room:guest')
                self.check(G, C['room:guest'], f, lambda p, out, r: (out.update(room=p.evaluate('q=>__uc.room(q)', Q)), need('room:guest', out['room'], 'guest')))
            if want('room:guest.play'):
                self.step(G, 'click:' + nav('play'), 'room:guest.play')
                G.wait_for_timeout(250)
                self.check(G, C['room:guest.play'], f, lambda p, out, r: (out.update(room=p.evaluate('q=>__uc.room(q)', Q)), need('room:guest.play', out['room'], 'play')))
            # 판 중 빠른 채팅: 방장이 시작하고, 손님 화면에 편성 띠가 떠 있는 동안 💬를 눌러 연다
            self.step(H, 'click:' + nav('net'), 'room:fight')
            H.click('#start', timeout=3000)
            H.wait_for_timeout(200)
            if not H.evaluate('()=>running'):
                try:
                    H.click('#start', timeout=3000)
                except Exception:
                    H.evaluate(JS_CLICK, '#start')
            if until(G, '()=>typeof running!=="undefined"&&running', 8000, 100):
                rv = until(G, "()=>__uc.shownId('revealv')", 3000, 50)
                until(G, "()=>__uc.shownId('qcb')", 2000, 50)
                if self.step(G, 'click:#qcb', 'room:fight') == 'ok':
                    until(G, "()=>__uc.shownId('qcp')", 1500, 50)
                    # 편성 띠는 3초쯤만 떠 있으니 열리자마자 눈으로 본다(누르기를 받지 않는 띠라 elementFromPoint로는 안 잡힌다)
                    v = G.evaluate("()=>{ __uc.settle(); return Object.assign(__uc.vtop('#qcp'),{reveal:__uc.shownId('revealv')}); }")

                    def qx(p, out, r):
                        out['qchat'] = dict(v, seen_reveal=bool(rv))
                        if not v.get('open'):
                            self.fail('qchat', 'room:fight', '#qcp', '💬를 눌러도 빠른 채팅 창이 열리지 않았다')
                        elif v.get('by'):
                            self.fail('qchat', 'room:fight', v['by'][0].split(' (')[0],
                                      '빠른 채팅 창 일부가 다른 것에 가려 보인다: %s%s' % (', '.join(v['by']), ' (편성 띠가 떠 있는 동안)' if v.get('reveal') else ''))
                    if want('room:fight'):
                        self.check(G, C['room:fight'], f, qx)
            else:
                self.fail('room', 'room:fight', '#start', '방장이 시작한 판이 손님 화면에서 열리지 않았다')
            # 판을 끝내고(방장이 그만두기) 손님이 방을 나간다
            for s in ('click:#menu', 'show:pause', 'click:#p-quit', 'clickif:#p-quit'):
                if self.step(H, s, 'room:left', record=False) != 'ok':
                    H.evaluate("()=>{ $('menu').click(); $('p-quit').click(); if(!$('pause').hidden) $('p-quit').click(); }")
                    break
            if until(G, "()=>__uc.shownId('res')", 6000, 100):
                self.step(G, 'click:#back', 'room:left')
            G.wait_for_timeout(300)
            self.step(G, 'click:' + nav('net'), 'room:left')
            self.step(G, 'click:#n-leave', 'room:left')
            self.step(G, 'clickif:#n-leave', 'room:left')   # 4.0: 방 나가기는 두 번 누른다(처음은 「한 번 더 누르면 나간다」)
            until(G, '()=>!NET.client', 3000, 100)
            self.step(G, 'click:' + nav('play'), 'room:left')
            G.wait_for_timeout(400)
            if want('room:left'):
                def lx(p, out, r):
                    q = p.evaluate('q=>__uc.room(q)', Q)
                    out['room'] = q
                    if q['inroom']:
                        self.fail('left', 'room:left', '#n-leave', '방 나가기를 눌러도 방 안이다')
                    elif q['ui'] or q['bodyRoom']:
                        self.fail('left', 'room:left', ','.join(q['ui']) or 'body.inroom',
                                  '방을 나간 뒤에도 방 칸이 남아 있다: ' + ', '.join(q['ui'] + (['body.inroom'] if q['bodyRoom'] else [])))
                self.check(G, C['room:left'], f, lx)
        except Exception as e:
            self.fail('tool', 'room', '', '방 흐름 도구 오류: ' + str(e)[:200] + ' · ' + traceback.format_exc().splitlines()[-2][:120])
        finally:
            for p in (G, H):
                if p:
                    try:
                        p.close()
                    except Exception:
                        pass

    def run(self, mode):
        t0 = time.time()
        for f in self.F:
            t1 = time.time()
            self.run_flow(f, mode)
            self.notes.append({'cp': f['id'] + (' · 뒤로/Esc' if mode == 'be' else ''), 'size': self.size, 'var': self.var, 'time': round(time.time() - t1, 1)})
        if self.ctx:
            try:
                self.ctx.close()
            except Exception:
                pass
        return {'size': self.size, 'var': self.var, 'mode': mode, 'fails': self.fails, 'cps': self.cps, 'notes': self.notes, 'time': round(time.time() - t0, 1)}


def worker(base, opt, tasks, results):
    from playwright.sync_api import sync_playwright
    contract = json.load(open(CONTRACT, encoding='utf8'))
    F_all = flows(contract)
    store = json.load(open(STORE, encoding='utf8'))
    ids = contract_ids(contract)
    opt = dict(opt)
    opt['uc_js'] = uc_js(contract)
    cps = set(opt.get('cps') or [])
    opt['want'] = (lambda lbl: not cps or lbl in cps)
    with sync_playwright() as p:
        br = launch(p, args=NO_NET)
        while True:
            t = tasks.get()
            if t is None:
                break
            size, var, fids, mode = t
            F = [f for f in F_all if f['id'] in fids]
            try:
                res = Job(br, base, size, var, F, opt, store, ids).run(mode)
            except Exception as e:
                res = {'size': size, 'var': var, 'mode': mode, 'fails': [{'check': 'tool', 'cp': '', 'size': size, 'var': var, 'target': '', 'text': '도구 오류: ' + str(e)[:200]}],
                       'cps': [], 'notes': [], 'time': 0}
            results.put(res)
        br.close()


# ───────────────────────── 도우미 ─────────────────────────
def contract_ids(contract):
    ids = set(contract.get('required_at_load', {}).get('ids', []))
    ids |= set(contract.get('required_at_load', {}).get('not_in_keepStable', {}).get('ids', []))
    ids |= set(contract.get('test_ids', {}).get('ids', []))
    ids |= set(contract.get('keep_ids', {}).get('ids', []))
    return sorted(ids)


def uc_js(contract):
    wins = sorted({o['id'] for o in contract.get('overlays', {}).get('list', [])} | {'qcp', 'achv', 'keysv', 'chatv', 'invv', 'yh-ask', 'renv', 'resetv'})
    return (UC_JS.replace('__WIN__', json.dumps(wins)).replace('__CARD__', json.dumps(CARD)).replace('__BAR__', json.dumps(BAR)))


def load_json(path, default):
    try:
        with open(path, encoding='utf8') as f:
            return json.load(f)
    except Exception:
        return default


def make_store(base):
    """돌아온 사람 저장을 지금 코드로 만든다(정해진 난수 · 가짜 시계 위에서). 기기 전용 열쇠 · 접속 상태 열쇠는 뺀다."""
    from playwright.sync_api import sync_playwright
    contract = json.load(open(CONTRACT, encoding='utf8'))
    with sync_playwright() as p:
        br = launch(p, args=NO_NET)
        ctx = new_context(br, '390x844', offline='js')
        ctx.add_init_script(clock_js())
        ctx.add_init_script(uc_js(contract))
        pg = ctx.new_page()
        boot(pg, base, fresh=True, settle=800)
        st = pg.evaluate(BACK_PREP)
        br.close()
    st.pop('aetherPresK', None)
    st.pop('aetherTok', None)
    try:
        fr = json.loads(st.get('aetherFriends') or '{}')
        fr.pop('k', None)
        st['aetherFriends'] = json.dumps(fr, ensure_ascii=False, separators=(',', ':'))
    except Exception:
        pass
    return dict(sorted(st.items()))


def known_match(k, f):
    """알려진 실패 한 줄(k)이 실패(f)와 맞는지. 칸마다 fnmatch 꼴(*)이고, 목록이면 그 가운데 하나만 맞아도 된다.
    where를 적으면 「크기|판」(판은 보통이면 빈 글: '360x640|' · '390x844|uiL') 가운데 하나와도 맞아야 한다(크기와 판을 짝으로 좁힌다)."""
    def m(pat, val):
        if isinstance(pat, list):
            return any(m(p, val) for p in pat)
        pat = '*' if pat in (None, '') else str(pat)
        return fnmatch.fnmatchcase(str(val), pat)
    w = k.get('where')
    if w and not any(fnmatch.fnmatchcase('%s|%s' % (f['size'], f['var']), p) for p in (w if isinstance(w, list) else [w])):
        return False
    return (m(k.get('check'), f['check']) and m(k.get('cp'), f['cp']) and m(k.get('size'), f['size'])
            and m(k.get('var', ''), f['var']) and m(k.get('target'), f['target']))


def main():
    ap = argparse.ArgumentParser(description='에테르 화면 점검')
    ap.add_argument('--quick', action='store_true', help='크기 셋 · 장면 일부(4분 안)')
    ap.add_argument('--sizes', default='', help='쉼표로 크기(tlib.SIZES 열쇠)')
    ap.add_argument('--only', default='', help='쉼표로 흐름 · 확인점 이름 앞부분')
    ap.add_argument('--jobs', type=int, default=3)
    ap.add_argument('--json', default='')
    ap.add_argument('--shots', default='', help='확인점 × 크기 사진을 둘 폴더')
    ap.add_argument('--root', default='', help='띄울 폴더(기본은 이 저장소)')
    ap.add_argument('--update-base', action='store_true', help='배치 지문 · 계약 id 자리 · 작은 글 허용 목록을 tools/ui_base.json에 쓴다')
    ap.add_argument('--update-font', action='store_true', help='작은 글 허용 목록(ui_base.json font)만 쓴다(일부러 작게 둔 글을 받아들일 때 · 주인 「좋아」 뒤에만)')
    ap.add_argument('--strict', action='store_true', help='알려진 실패도 실패로 친다')
    ap.add_argument('--strict-layout', action='store_true', help='배치 지문이 기준과 다르면 실패')
    ap.add_argument('--no-var', action='store_true', help='글자 크기 · 움직임 줄이기 판을 건너뛴다')
    ap.add_argument('--vars', default='', help='쉼표로 돌릴 판(uiS · uiL · rm, 기본은 셋 다)')
    ap.add_argument('--var-sizes', default='', help='쉼표로 판(글자 크기 · 움직임 줄이기)을 볼 크기(기본 390x844 · 360x640, --quick은 390x844)')
    ap.add_argument('--var-flows', default='', help='쉼표로 판도 돌릴 흐름 이름 앞부분(기본은 메뉴 탭과 계약의 창만. 예: fight:1v1,tower,first:back)')
    ap.add_argument('--shots-var', action='store_true', help='--shots에 판(글자 작게 · 크게 · 움직임 줄이기)도 찍는다(폴더 「크기·판」)')
    ap.add_argument('--no-be', action='store_true', help='뒤로 · Esc 점검을 건너뛴다')
    ap.add_argument('--list', action='store_true', help='흐름 · 확인점 목록')
    ap.add_argument('--make-store', action='store_true', help='돌아온 사람 저장(tools/fixtures/ui_store.json)을 다시 만든다')
    ap.add_argument('--struct', default='', help='구조 지문 파일(--struct-out으로 만든 것)과 견준다: 요소 수 · 차례 · 품는 관계가 다르면 실패')
    ap.add_argument('--struct-out', default='', help='구조 지문(확인점 × 크기마다 보이는 요소의 깊이 · 태그 · id 목록)을 이 파일에 쓴다')
    ap.add_argument('--struct-allow', default='', help='쉼표로 「태그」나 「태그#id」 무늬(fnmatch): 이것만 더하거나 뺀 차이는 「허용한 바뀜」으로 친다(예: svg,use,i)')
    a = ap.parse_args()

    contract = load_json(CONTRACT, None)
    if contract is None:
        print('계약 파일을 읽지 못했다:', CONTRACT)
        print('실패')
        sys.exit(1)
    F_all = flows(contract)
    if a.list:
        for f in F_all:
            print('%-22s %s · %s · %s%s%s' % (f['id'], f['group'], f['ko'], f['scen'], (' ' + f['query']) if f.get('query') else '', ' · 빠름' if f.get('quick') else ''))
            for s in f['steps']:
                if isinstance(s, dict):
                    print('    %-26s %s%s' % (s['cp'], s['ko'], (' · 뒤로/Esc ' + s['be']) if s.get('be') else ''))
        return

    root = os.path.abspath(a.root or ROOT)
    srv = serve(root)
    t0 = time.time()
    if a.make_store:
        st = make_store(srv.url)
        os.makedirs(os.path.dirname(STORE), exist_ok=True)
        with open(STORE, 'w', encoding='utf8') as f:
            json.dump(st, f, ensure_ascii=False, indent=1)
            f.write('\n')
        srv.shutdown()
        print('돌아온 사람 저장을 썼다:', os.path.relpath(STORE, ROOT), '· 칸', ', '.join(st))
        print('통과')
        return
    if not os.path.exists(STORE):
        print('돌아온 사람 저장이 없다:', STORE, '(--make-store로 만든다)')
        print('실패')
        sys.exit(1)

    sizes = [s for s in (a.sizes.split(',') if a.sizes else (QUICK_SIZES if a.quick else ALL_SIZES)) if s in SIZES]
    pats = [p for p in a.only.split(',') if p]

    def want_flow(f):
        if pats:
            cps = [s['cp'] for s in f['steps'] if isinstance(s, dict)]
            return any(f['id'].startswith(p) or any(c.startswith(p) for c in cps) for p in pats)
        return f.get('quick') or not a.quick
    F = [f for f in F_all if want_flow(f)]
    fids = [f['id'] for f in F]
    want_cps = []
    for f in F:
        whole = not pats or any(f['id'].startswith(p) for p in pats)
        want_cps += [s['cp'] for s in f['steps'] if isinstance(s, dict) and (whole or any(s['cp'].startswith(p) for p in pats))]
    be_sizes = [s for s in (BE_SIZES_QUICK if a.quick else BE_SIZES) if s in sizes] or sizes[:1]
    if a.no_be:
        be_sizes = []
    # 일 하나 = (크기, 판, 흐름들, 'main' 확인점 재기 | 'be' 뒤로 · Esc). 뒤로 · Esc는 따로 떼어 다른 일과 나란히 돈다
    tasks = [(s, '', fids, 'main') for s in sizes]
    tasks += [(s, '', fids, 'be') for s in be_sizes]
    if not a.no_var:
        vf = [f['id'] for f in F if f.get('var')]
        if a.quick:
            vf = [x for x in vf if x == 'tabs' or x in ('win:info', 'win:achv', 'win:keysv', 'win:welcome')]
        vf += [f['id'] for f in F if f['id'] not in vf and any(f['id'].startswith(p) for p in a.var_flows.split(',') if p)]
        vs = [s for s in (a.var_sizes.split(',') if a.var_sizes else (VAR_SIZES_QUICK if a.quick else VAR_SIZES)) if s in sizes] or sizes[:1]
        vv = [v for v in (a.vars.split(',') if a.vars else VARIANTS) if v in VARIANTS]
        if vf:
            tasks += [(s, v, vf, 'main') for v in vv for s in vs]
    # 무거운 일(보통 판 · 뒤로/Esc)을 먼저 나눠 준다
    tasks.sort(key=lambda t: (t[3] != 'be', t[1] != ''))
    base0 = load_json(BASE, {})
    opt = {'shots': os.path.abspath(a.shots) if a.shots else '', 'shots_var': bool(a.shots_var), 'cps': want_cps if pats else [],
           'base_fp': base0.get('fp', {}) if isinstance(base0, dict) else {}, 'update': bool(a.update_base),
           'font_ok': base0.get('font', {}) if isinstance(base0, dict) else {}, 'struct': bool(a.struct or a.struct_out)}
    st_base = None
    if a.struct:
        st_base = load_json(os.path.abspath(a.struct), None)
        if not isinstance(st_base, dict) or 'st' not in st_base:
            print('구조 지문 파일을 읽지 못했다:', a.struct, '(--struct-out으로 만든다)')
            print('실패')
            sys.exit(1)
    print('화면 점검: 크기 %d(%s) · 흐름 %d · 확인점 %d · 뒤로/Esc %s · 판 %s · 일 %d개를 %d개씩' % (
        len(sizes), ', '.join(sizes), len(F), len(want_cps),
        ', '.join(be_sizes) or '안 봄', ', '.join(sorted({t[1] or '보통' for t in tasks})), len(tasks), a.jobs), flush=True)

    q_in, q_out = mp.Queue(), mp.Queue()
    for t in tasks:
        q_in.put(t)
    procs = [mp.Process(target=worker, args=(srv.url, opt, q_in, q_out), daemon=True) for _ in range(max(1, min(a.jobs, len(tasks))))]
    for _ in procs:
        q_in.put(None)
    for pr in procs:
        pr.start()
    results = []
    for i in range(len(tasks)):
        try:
            r = q_out.get(timeout=900)
        except Exception:
            print('  일 하나가 15분 안에 끝나지 않았다')
            break
        results.append(r)
        print('  %d/%d · %s%s%s · %.0f초 · 실패 %d' % (i + 1, len(tasks), r['size'], (' · ' + VARIANTS.get(r['var'], r['var'])) if r['var'] else '',
                                                    ' · 뒤로/Esc' if r.get('mode') == 'be' else '', r['time'], len(r['fails'])), flush=True)
    for pr in procs:
        pr.join(timeout=60)
    srv.shutdown()
    elapsed = time.time() - t0

    # ── 모으기 ──
    fails = [x for r in results for x in r['fails']]
    cps = [x for r in results for x in r['cps']]
    notes = [x for r in results for x in r['notes'] if 'text' in x]
    times = [x for r in results for x in r['notes'] if 'time' in x]
    known_doc = load_json(KNOWN, {'known': []})
    known = known_doc.get('known', [])
    ran_cps = {c['cp'] for c in cps}
    ran_sizes = {c['size'] for c in cps}

    # ⑧ 계약 id: 여는 동안 필수 id는 장면마다 첫 확인점에 다 있어야 하고, 나머지는 기준에서 본 확인점(그 가운데 이번에 돈 것)에서 보여야 한다
    req = set(contract.get('required_at_load', {}).get('ids', []))
    ids_all = contract_ids(contract)
    seen = {}
    for c in cps:
        if c.get('var') == '' and 'ids' in c:
            for i in c['ids']:
                seen.setdefault(i, set()).add(c['cp'])
    first_cp = {}
    for f in F:
        for s in f['steps']:
            if isinstance(s, dict):
                first_cp[s['cp']] = f['id']
                break
    for c in cps:
        if c.get('var') != '' or 'ids' not in c or c['cp'] not in first_cp:
            continue
        miss = sorted(req - set(c['ids']))
        if miss:
            fails.append({'check': 'ids', 'cp': c['cp'], 'size': c['size'], 'var': '', 'target': ','.join(miss[:8]),
                          'text': '여는 동안 필수 id가 없다: ' + ', '.join('#' + x for x in miss[:12]) + (' 외 %d' % (len(miss) - 12) if len(miss) > 12 else '')})
    base = load_json(BASE, {})
    base_ids = base.get('ids', {})
    not_seen_ok = []
    for i in ids_all:
        if i in req:
            continue
        where = set(base_ids.get(i, []))
        if '*' in where:   # 기준에서 모든 확인점에 있던 id: 이번에 돈 확인점 어디에서든 보이면 된다
            where = set(ran_cps)
        if where:
            ran = where & ran_cps
            if ran and not (seen.get(i, set()) & ran):
                fails.append({'check': 'ids', 'cp': sorted(ran)[0], 'size': '*', 'var': '', 'target': i,
                              'text': '계약 id #%s가 없다(기준에서는 %s에 있었다)' % (i, ', '.join(sorted(where)[:3]))})
        elif i not in seen and not pats and not a.quick:
            not_seen_ok.append(i)

    # 알려진 실패 · 새 실패
    new, old = [], []
    hit_known = {}
    for x in fails:
        k = next((k for k in known if known_match(k, x)), None)
        if k:
            old.append(x)
            hit_known.setdefault(k['id'], []).append(x)
        else:
            new.append(x)
    # 「고쳐짐」은 전부 돌렸을 때만 말한다(좁게 돌리면 그 실패가 나는 크기 · 판을 안 봤을 수 있다)
    whole = not a.quick and not pats and not a.sizes and not a.no_var and not a.no_be
    fixed, unseen = [], []
    for k in known:
        if k['id'] in hit_known:
            continue
        if not whole:
            unseen.append(k)
            continue
        cps_k = k.get('cp') or '*'
        szs_k = k.get('size') or '*'
        cps_k = cps_k if isinstance(cps_k, list) else [cps_k]
        szs_k = szs_k if isinstance(szs_k, list) else [szs_k]
        ran = (any(fnmatch.fnmatchcase(c, p) for c in ran_cps for p in cps_k)
               and any(fnmatch.fnmatchcase(z, p) for z in ran_sizes for p in szs_k))
        (fixed if ran else unseen).append(k)

    # 배치 지문
    fps = {}
    for c in cps:
        if c.get('var') == '' and c.get('fp'):
            fps['%s|%s' % (c['size'], c['cp'])] = c['fp']
    base_fp = base.get('fp', {})
    changed = sorted(k for k in fps if k in base_fp and base_fp[k] != fps[k])
    fresh_fp = sorted(k for k in fps if k not in base_fp)
    skipped = sorted({(c['cp'], c['skip']) for c in cps if c.get('skip')})

    # 구조 지문(--struct · --struct-out): 보통 판의 확인점 × 크기마다 [지문, 「깊이:태그#id」 목록]
    sts = {}
    for c in cps:
        if c.get('var') == '' and c.get('struct'):
            sts['%s|%s' % (c['size'], c['cp'])] = c['struct']
    st_same, st_allowed, st_changed, st_fresh = [], [], [], []
    allow_pats = [p for p in a.struct_allow.split(',') if p]

    def st_diff(x, y):
        """두 목록의 차이: [('-'|'+', 「깊이:태그#id」), …]"""
        import difflib
        d = []
        for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, x, y, autojunk=False).get_opcodes():
            if op in ('delete', 'replace'):
                d += [('-', v) for v in x[i1:i2]]
            if op in ('insert', 'replace'):
                d += [('+', v) for v in y[j1:j2]]
        return d

    def st_allowed_item(v):
        name = v.split(':', 1)[1]
        return any(fnmatch.fnmatchcase(name, p) or fnmatch.fnmatchcase(name.split('#')[0], p) for p in allow_pats)
    if st_base is not None:
        bst = st_base.get('st', {})
        for k in sorted(sts):
            if k not in bst:
                st_fresh.append(k)
                continue
            if bst[k][0] == sts[k][0]:
                st_same.append(k)
                continue
            d = st_diff(bst[k][1], sts[k][1])
            # 허용한 무늬의 요소와 그 속은 양쪽에서 빼고 다시 견준다
            def strip(L):
                out, cut = [], None
                for v in L:
                    dep = int(v.split(':', 1)[0])
                    if cut is not None and dep > cut:
                        continue
                    cut = None
                    if allow_pats and st_allowed_item(v):
                        cut = dep
                        continue
                    out.append(v)
                return out
            if allow_pats and strip(bst[k][1]) == strip(sts[k][1]):
                st_allowed.append((k, d))
                continue
            st_changed.append((k, d))
            cp_name = k.split('|', 1)[1]
            new.append({'check': 'struct', 'cp': cp_name, 'size': k.split('|', 1)[0], 'var': '', 'target': cp_name,
                        'text': '구조가 기준과 다르다(요소 %d → %d): %s' % (len(bst[k][1]), len(sts[k][1]),
                                                                    ' '.join('%s%s' % x for x in d[:6]) + (' …' if len(d) > 6 else ''))})

    # 덮은 창(계약 창 열쇠마다 확인점이 하나는 있어야 한다)
    covers = {}
    for f in F_all:
        for s in f['steps']:
            if isinstance(s, dict) and s.get('covers'):
                covers[s['covers']] = s['cp']
    uncovered = [win_key(o) for o in contract.get('overlays', {}).get('list', []) if o['id'] != 'sel' and win_key(o) not in covers]

    # ── 보고 ──
    lines = []
    n_cp = len([c for c in cps if 'be' not in c and not c.get('skip')])
    n_be = len([c for c in cps if 'be' in c])
    lines.append('크기 %d · 확인점 %d번 재 봄 · 뒤로/Esc %d번 · 걸린 시간 %.0f초(%s)' % (
        len(sizes), n_cp, n_be, elapsed, ', '.join('%s%s%s %.0f초' % (r['size'], ('·' + r['var']) if r['var'] else '', '·뒤로/Esc' if r.get('mode') == 'be' else '', r['time'])
                                                  for r in sorted(results, key=lambda r: (r.get('mode', ''), r['var'], r['size'])))))
    by = {}
    for x in new:
        by[x['check']] = by.get(x['check'], 0) + 1
    byk = {}
    for x in old:
        byk[x['check']] = byk.get(x['check'], 0) + 1
    lines.append('검사별(새 실패 / 알려진 실패): ' + ' · '.join('%s %d/%d' % (CHECK_KO[k], by.get(k, 0), byk.get(k, 0)) for k in CHECK_ORDER if k not in ('tool',) or by.get(k)))
    if uncovered:
        lines.append('계약 창 가운데 어느 확인점도 열지 않은 것: ' + ', '.join(uncovered))
        new.append({'check': 'open', 'cp': '-', 'size': '*', 'var': '', 'target': ','.join(uncovered), 'text': '계약 창을 여는 장면이 없다: ' + ', '.join(uncovered)})

    def group(L):
        g = {}
        for x in L:
            key = (x['check'], x['cp'], x['target'], x['text'] if x['check'] in ('back', 'esc', 'first', 'left', 'qchat', 'room', 'top', 'stack', 'error') else '')
            g.setdefault(key, []).append(x)
        return g

    def first(L):
        """예로 보일 실패 하나: 먼저 끝난 일이 아니라 (크기, 판, 확인점, 글) 차례로 고른다(실행마다 같은 줄이 나오게)."""
        return sorted(L, key=lambda x: (x['size'], x['var'], x['cp'], x['text']))[0]

    def fmt(key, L):
        chk, c, tg, _ = key
        szs = sorted({x['size'] + ('·' + VARIANTS.get(x['var'], x['var']) if x['var'] else '') for x in L})
        return '[%s] %s · %s — %s' % (', '.join(szs) if len(szs) <= 4 else '%d곳' % len(szs), CHECK_KO.get(chk, chk), c, first(L)['text'])
    if new:
        g = group(new)
        lines.append('\n새 실패 %d건(묶어서 %d줄):' % (len(new), len(g)))
        for key, L in sorted(g.items(), key=lambda kv: (CHECK_ORDER.index(kv[0][0]) if kv[0][0] in CHECK_ORDER else 99, kv[0][1])):
            lines.append(' - ' + fmt(key, L))
    if old:
        lines.append('\n알려진 실패 %d건(tools/ui_known.json%s):' % (len(old), ' · --strict라 실패로 친다' if a.strict else ''))
        kn = {k['id']: k for k in known}
        for kid, L in sorted(hit_known.items(), key=lambda kv: (not kn[kv[0]].get('seven'), kv[0])):
            k = kn[kid]
            szs = sorted({x['size'] + ('·' + VARIANTS.get(x['var'], x['var']) if x['var'] else '') for x in L})
            ex = first(L)
            lines.append(' %s %s — %d건 [%s] 예: %s · %s' % ('★' if k.get('seven') else '·', k['name'], len(L),
                                                       ', '.join(szs) if len(szs) <= 5 else '%d곳' % len(szs), ex['cp'], ex['text'][:150]))
    if fixed:
        lines.append('\n고쳐짐(알려진 목록에 있는데 이번에 실패하지 않았다 · 목록에서 지울 때다):')
        for k in fixed:
            lines.append(' - %s (%s)' % (k['name'], k['id']))
    if unseen:
        lines.append('\n이번에 나오지 않은 알려진 실패 %d(좁게 돌려 그 크기 · 장면을 안 봤을 수 있다): %s' % (len(unseen), ', '.join(k['id'] for k in unseen)))
    if skipped:
        lines.append('\n지금 판에 길이 없어 건너뛴 확인점: ' + ' · '.join('%s(%s)' % s for s in skipped))
    if not_seen_ok:
        lines.append('\n어느 확인점에서도 보지 못한 계약 id %d(장면을 더하면 볼 수 있다): %s' % (len(not_seen_ok), ', '.join('#' + x for x in not_seen_ok)))
    if base_fp:
        lines.append('\n배치 지문: 기준과 같음 %d · 바뀜 %d · 기준에 없음 %d%s' % (
            sum(1 for k in fps if k in base_fp and base_fp[k] == fps[k]), len(changed), len(fresh_fp), ' (--strict-layout이라 실패로 친다)' if a.strict_layout and changed else ''))
        for k in changed[:40]:
            lines.append('  바뀜 ' + k)
        if len(changed) > 40:
            lines.append('  … 외 %d' % (len(changed) - 40))
    else:
        lines.append('\n배치 지문 %d개(기준 파일이 없다 · --update-base로 만든다)' % len(fps))
    if st_base is not None:
        lines.append('\n구조 지문(%s): 기준과 같음 %d · 허용한 바뀜 %d · 바뀜 %d · 기준에 없음 %d' % (
            os.path.basename(a.struct), len(st_same), len(st_allowed), len(st_changed), len(st_fresh)))
        for k, d in st_changed[:30]:
            lines.append('  바뀜 %s: %s' % (k, ' '.join('%s%s' % x for x in d[:10]) + (' … 외 %d' % (len(d) - 10) if len(d) > 10 else '')))
        for k, d in st_allowed[:10]:
            lines.append('  허용 %s: %s' % (k, ' '.join('%s%s' % x for x in d[:6]) + (' …' if len(d) > 6 else '')))
        if st_fresh:
            lines.append('  기준에 없음: ' + ', '.join(st_fresh[:20]) + (' …' if len(st_fresh) > 20 else ''))
    if a.struct_out:
        with open(os.path.abspath(a.struct_out), 'w', encoding='utf8') as f:
            json.dump({'v': 1, 'made': time.strftime('%Y-%m-%d %H:%M'), 'root': root, 'sizes': sizes,
                       'note': '「크기|확인점」마다 [tlib.struct_fp 지문, 보이는 요소의 「깊이:태그#id」 목록]',
                       'st': dict(sorted(sts.items()))}, f, ensure_ascii=False)
            f.write('\n')
        lines.append('구조 지문을 썼다: %s (%d개)' % (a.struct_out, len(sts)))
    cnotes = sorted({re.sub(r'127\.0\.0\.1:\d+', '127.0.0.1', n['text']) for n in notes})   # 포트는 실행마다 달라 뺀다
    if cnotes:
        lines.append('\n참고(실패로 치지 않음) %d: %s' % (len(cnotes), ' / '.join(x[:140] for x in cnotes[:8])))
    slow = sorted(times, key=lambda x: -x['time'])[:5]
    if slow:
        lines.append('오래 걸린 흐름: ' + ', '.join('%s %s%s %.0f초' % (x['cp'], x['size'], ('·' + x['var']) if x['var'] else '', x['time']) for x in slow))

    # 작은 글: 이번에 찾은 「이름: 가장 작은 px」(기준 허용 목록을 쓸 때 쓴다)
    fonts_found = {}
    for c in cps:
        for tg, px in c.get('fonts') or []:
            if tg not in fonts_found or px < fonts_found[tg]:
                fonts_found[tg] = px

    def font_table(old):
        """허용 목록 새 값. 전부 돌렸으면 이번에 찾은 것으로 바꾸고(없어진 것은 빠진다), 좁게 돌렸으면 본 것만 고친다."""
        if whole:
            return dict(sorted(fonts_found.items()))
        t = dict(old or {})
        t.update(fonts_found)
        return dict(sorted(t.items()))

    if a.update_font and not a.update_base:
        nb = dict(base) if isinstance(base, dict) else {}
        old_f = nb.get('font', {})
        nb['font'] = font_table(old_f)
        with open(BASE, 'w', encoding='utf8') as f:
            json.dump(nb, f, ensure_ascii=False, indent=1)
            f.write('\n')
        added = sorted(set(nb['font']) - set(old_f))
        gone = sorted(set(old_f) - set(nb['font']))
        lines.append('작은 글 허용 목록을 썼다: %s (%d개 · 더함 %d · 뺌 %d%s)' % (os.path.relpath(BASE, ROOT), len(nb['font']), len(added), len(gone),
                                                                    '' if whole else ' · 좁게 돌려 본 것만 고쳤다'))
    if a.update_base:
        nb = dict(base) if isinstance(base, dict) else {}
        nb['v'] = 1
        nb['made'] = time.strftime('%Y-%m-%d')
        nb['how'] = 'python tools/ui_check.py --update-base' + (' --quick' if a.quick else '')
        nb['note'] = ('fp = 「크기|확인점」마다 tlib.layout_fp(그 확인점의 그릇). ids = 여는 동안 필수가 아닌 계약 id를 본 확인점(*는 모든 확인점 · '
                      '덧붙이기만 한다: 한 번 본 자리는 계속 본다). font = 하한(보통 10px · 글자 작게 9px)보다 작아도 되는 글 「이름: 허용 px」(일부러 작게 둔 것). '
                      '글꼴이 기계마다 달라 지문은 같은 기계끼리만 견줄 만하다. 주인 「좋아」 뒤에만 새로 쓴다')
        bf = dict(nb.get('fp', {}))
        bf.update(fps)
        nb['fp'] = dict(sorted(bf.items()))
        bi = {k: set(v) for k, v in nb.get('ids', {}).items()}
        every = {c['cp'] for c in cps if c.get('var') == '' and 'ids' in c}
        for i, w in seen.items():
            if i in ids_all and i not in req:
                bi.setdefault(i, set()).update({'*'} if w >= every else w)
        nb['ids'] = {k: ['*'] if '*' in v else sorted(v) for k, v in sorted(bi.items())}
        nb['font'] = font_table(nb.get('font', {}))
        with open(BASE, 'w', encoding='utf8') as f:
            json.dump(nb, f, ensure_ascii=False, indent=1)
            f.write('\n')
        lines.append('기준 파일을 썼다: %s (지문 %d · 계약 id %d)' % (os.path.relpath(BASE, ROOT), len(nb['fp']), len(nb['ids'])))

    bad = list(new) + (list(old) if a.strict else [])
    ok = not bad and not (a.strict_layout and changed) and bool(results) and len(results) == len(tasks)
    if len(results) != len(tasks):
        lines.append('끝나지 않은 일이 있다: %d / %d' % (len(results), len(tasks)))
    data = {'root': root, 'sizes': sizes, 'flows': fids, 'tasks': len(tasks), 'elapsed': round(elapsed, 1), 'new': new, 'known': old,
            'known_ids': sorted(hit_known), 'fixed': [k['id'] for k in fixed], 'unseen_known': [k['id'] for k in unseen],
            'skipped': [list(s) for s in skipped], 'fp': fps, 'fp_changed': changed, 'fp_new': fresh_fp, 'notes': cnotes,
            'ids_not_seen': not_seen_ok, 'uncovered': uncovered,
            'checkpoints': [{k: (v[0] if k == 'struct' and v else v) for k, v in c.items() if k != 'ids'} for c in cps], 'times': times,
            'struct_changed': [k for k, _ in st_changed], 'struct_allowed': [k for k, _ in st_allowed], 'struct_new': st_fresh}
    sys.exit(report('ui_check', ok, lines, a.json or None, data))


if __name__ == '__main__':
    mp.set_start_method('spawn')
    main()
