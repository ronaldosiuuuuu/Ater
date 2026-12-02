"""에테르 점검 도구가 함께 쓰는 도우미.

다른 점검 도구(smoke · mp_check · perf · ui_check · flow_check …)가 여기서 가져다 쓴다.
smoke.py의 serve · launch · SEED_JS · ROOT도 이 파일의 것을 그대로 내보낸다.

  ROOT · PREV_DEFAULT       저장소 맨 위 · 앞 판(환경 변수 AETHER_PREV가 있으면 그것, 없으면 git:main)
  resolve_prev(spec)        앞 판 값(폴더 또는 git:참조)을 폴더로 바꾼다. git:참조면 그 커밋을 임시 폴더에 푼다
  prev_arg(cli, no_prev)    도구의 --prev 값을 폴더로. 기본값을 못 찾으면 앞 판 견주기를 건너뛰고 그렇다고 알린다
  serve(root)               폴더를 빈 포트로 조용히 띄운다(스레드). srv.url · srv.origin을 단다
  launch(p, **kw)           크롬을 화면 없이 띄운다(kw는 chromium.launch로)
  SEED_JS                   Math.random을 정해진 수열로 바꾼다(같은 코드면 같은 결과)
  CLOCK_JS · clock_js()     Date · performance.now · requestAnimationFrame 시각을 가짜 시계로 바꾼다
  SIZES · new_context()     화면 크기 아홉과 그 크기의 컨텍스트(바깥 주소로 가는 요청은 끊는다)
  OPEN_STORE                캐릭터가 다 열린 시험용 저장(mp_check · perf가 넣던 것)
  watch(page, errors)       스크립트 오류 · 콘솔 오류를 모은다
  boot(page, base, …)       게임을 열고 전역(CH · PF · goPage)이 준비될 때까지 기다린다
  until(page, js, ms)       조건이 참이 될 때까지 기다린다
  dump_state(page)          PF · QOL · TW · 저장 칸 전부를 정렬된 JSON 글로
  layout_fp(page, sel)      보이는 요소의 위치 · 크기를 4px 격자로 반올림한 지문
  struct_fp(page, sel)      보이는 요소의 깊이 · 태그 · id만 문서 차례로 적은 구조 지문(모양만 바꾼 판은 그대로)
  report(name, ok, lines)   결과 줄을 찍고 끝에 「통과」/「실패」 한 줄. json_path를 주면 기계가 읽을 결과도 쓴다
"""
import datetime, functools, hashlib, http.server, json, os, re, threading
from urllib.parse import urlsplit

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 앞 판: 출시 전까지 main은 앞 판(3.4.x)이므로 기본은 git의 main을 꺼내 쓴다. 사본 폴더나 다른 참조는 AETHER_PREV로 준다
PREV_DEFAULT = os.environ.get('AETHER_PREV') or 'git:main'
_PREV_LABEL = {}   # 푼 폴더 → 사람이 읽는 이름(git:main @ 8090cfa)


def resolve_prev(spec):
    """앞 판 값을 폴더로 바꾼다. (폴더, '') 또는 찾지 못하면 (None, 까닭).
    spec  사본 폴더(안에 index.html) 또는 'git:참조'(git:main · git:origin/main · git:8090cfa …).
          git:참조면 그 커밋을 임시 폴더에 풀어 쓰고, 도구가 끝나면 지운다. 참조가 없으면 origin/참조도 찾아본다
          (CI처럼 main을 얕게 받아 origin/main만 있는 곳)."""
    if spec.startswith('git:'):
        import atexit, io, shutil, subprocess, tarfile, tempfile
        ref, last = spec[4:], ''
        tries = [ref] + (['origin/' + ref] if not ref.startswith('origin/') else [])
        for r in tries:
            try:
                sha = subprocess.run(['git', '-C', ROOT, 'rev-parse', '--short', r + '^{commit}'], check=True, capture_output=True).stdout.decode().strip()
                data = subprocess.run(['git', '-C', ROOT, 'archive', '--format=tar', r], check=True, capture_output=True).stdout
            except (OSError, subprocess.CalledProcessError) as e:
                last = (getattr(e, 'stderr', b'') or b'').decode('utf-8', 'replace').strip().splitlines()[:1] or [str(e)]
                last = last[0][:200]
                continue
            d = tempfile.mkdtemp(prefix='aether-prev-')
            atexit.register(shutil.rmtree, d, True)
            with tarfile.open(fileobj=io.BytesIO(data)) as t:
                if hasattr(tarfile, 'data_filter'):
                    t.extractall(d, filter='data')
                else:
                    t.extractall(d)
            if not os.path.exists(os.path.join(d, 'index.html')):
                return None, 'git %s에 index.html이 없다' % r
            _PREV_LABEL[d] = 'git:%s @ %s' % (r, sha)
            return d, ''
        return None, 'git에서 %s를 꺼내지 못했다(%s)' % (' · '.join(tries), last)
    d = os.path.abspath(spec)
    if not os.path.exists(os.path.join(d, 'index.html')):
        return None, '앞 판 사본이 없다: %s' % d
    return d, ''


def prev_label(d):
    """앞 판 폴더를 사람이 읽는 이름으로(git에서 푼 것이면 git:참조 @ 커밋)."""
    return _PREV_LABEL.get(d, d) if d else '없음'


def prev_arg(cli, no_prev=False):
    """도구의 --prev 값(주지 않았으면 None)을 앞 판 폴더로 바꾼다. (폴더 · '' · None, 알릴 글)
    - no_prev면 ('', '') — 앞 판 없이 지금 판만
    - --prev를 직접 줬는데 찾지 못하면 (None, 까닭) — 도구는 실패로 끝낸다
    - 주지 않아 기본값(AETHER_PREV 또는 git:main)을 썼는데 찾지 못하면 ('', 까닭) — 앞 판 견주기를 건너뛰고 그렇다고 적는다"""
    if no_prev:
        return '', ''
    if cli:
        return resolve_prev(cli)
    d, why = resolve_prev(PREV_DEFAULT)
    if d is None:
        return '', '앞 판(%s)을 찾지 못해 앞 판 견주기를 건너뛴다 — %s' % (PREV_DEFAULT, why)
    return d, ''

# Math.random을 정해진 수열로 바꾼다(같은 코드면 같은 결과가 나온다). 대전표 지문이 이것에 기대므로 고치지 않는다
SEED_JS = """
(()=>{ let s=0x2545F491>>>0; Math.random=function(){ s^=s<<13; s>>>=0; s^=s>>>17; s^=s<<5; s>>>=0; return s/4294967296; }; })();
"""

BLANK = '/__tlib/blank'   # serve()가 내주는 빈 쪽. 게임을 열기 전에 저장을 비우거나 채울 때 쓴다


def serve(root=None):
    """root 폴더(기본은 저장소 맨 위)를 127.0.0.1의 빈 포트로 띄운다. 끝나면 srv.shutdown()."""
    root = os.path.abspath(root or ROOT)

    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def do_GET(self):
            if self.path.split('?')[0] == BLANK:
                body = b'<!doctype html><meta charset="utf-8"><title>blank</title>'
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return
            return super().do_GET()

    h = functools.partial(Quiet, directory=root)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), h)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    srv.root = root
    srv.origin = f"http://127.0.0.1:{srv.server_address[1]}"
    srv.url = srv.origin + '/index.html'
    return srv


def launch(p, **kw):
    """크롬을 화면 없이 띄운다. kw는 chromium.launch에 그대로 간다(예: args=[...])."""
    try:
        return p.chromium.launch(**kw)
    except Exception:
        return p.chromium.launch(channel="chrome", **kw)


def clock_js(t0_ms=1796094000000, step_ms=1000 / 60):
    """가짜 시계. 장면(requestAnimationFrame)마다 step_ms씩만 간다. 장면이 늦게 와도 한 장면의 진행은 같다.
    - Date.now() · new Date() = t0_ms + 가짜 시간(기본 시작은 2026-12-01 12:00 서울), performance.now() = 가짜 시간
    - requestAnimationFrame 콜백이 받는 시각도 가짜 시간이다. 콜백이 없어도 시계는 장면마다 간다
    - 장면 사이에는 멈춰 있다: performance.now로 시간을 재며 쉬는 반복(대전표 Bench 등)은 쉬지 않고 한 번에 돈다
    - setTimeout · setInterval · 사건의 timeStamp는 실제 시간 그대로다
    - window.__aeClock.now() 지금 가짜 시간 · .frames 지난 장면 수 · .skip(ms) 시계를 건너뛴다(기다림을 줄일 때)
    add_init_script로 게임 스크립트보다 먼저 넣는다."""
    return """
(()=>{ if(window.__aeClock) return;
  const STEP=%r, T0=%d, RD=Date, rRAF=window.requestAnimationFrame.bind(window);
  let t=0, last=null, frames=0;
  const tick=real=>{ if(real!==last){ last=real; t+=STEP; frames++; } return t; };
  const drive=real=>{ tick(real); rRAF(drive); }; rRAF(drive);
  window.requestAnimationFrame=function(cb){ return rRAF(real=>cb(tick(real))); };
  try{ performance.now=function(){ return t; }; }catch(e){}
  function FD(...a){ if(!new.target) return new RD(T0+t).toString(); return Reflect.construct(RD,a.length?a:[T0+t],new.target); }
  FD.prototype=RD.prototype; FD.now=function(){ return T0+t; }; FD.parse=RD.parse; FD.UTC=RD.UTC;
  window.Date=FD;
  window.__aeClock={step:STEP,t0:T0,now:()=>t,get frames(){ return frames; },skip:ms=>{ t+=Math.max(0,+ms||0); }};
})();
""" % (float(step_ms), int(t0_ms))


CLOCK_JS = clock_js()

# 화면 크기 아홉. 손가락(touch)은 has_touch · is_mobile, view는 설정 「화면 방식」(aetherView: 'pc' 컴퓨터 · 'm' 휴대폰)
SIZES = {
    '390x844':    {'w': 390,  'h': 844,  'touch': True,  'view': '',   'note': '휴대폰 세로 · 손가락'},
    '360x640':    {'w': 360,  'h': 640,  'touch': True,  'view': '',   'note': '작은 휴대폰 · 손가락'},
    '844x390':    {'w': 844,  'h': 390,  'touch': True,  'view': '',   'note': '휴대폰 가로 · 손가락'},
    '1280x800':   {'w': 1280, 'h': 800,  'touch': False, 'view': '',   'note': '컴퓨터 · 마우스'},
    '900x700':    {'w': 900,  'h': 700,  'touch': False, 'view': '',   'note': '작은 컴퓨터 창 · 마우스'},
    '820x1180':   {'w': 820,  'h': 1180, 'touch': True,  'view': '',   'note': '태블릿 세로 · 손가락'},
    '1180x820':   {'w': 1180, 'h': 820,  'touch': True,  'view': '',   'note': '태블릿 가로 · 손가락'},
    '390x844-pc': {'w': 390,  'h': 844,  'touch': True,  'view': 'pc', 'note': '휴대폰 세로 · 화면 방식 컴퓨터'},
    '1280x800-m': {'w': 1280, 'h': 800,  'touch': False, 'view': 'm',  'note': '컴퓨터 · 화면 방식 휴대폰'},
}


# 이 기계(127.0.0.1 · localhost)와 blob: · data: 밖의 주소. 시험은 망 없이 늘 같게 돌도록 이런 요청을 끊는다
OUTSIDE_RX = re.compile(r'^(?!(?:https?://(?:127\.0\.0\.1|localhost)(?::\d+)?(?:/|$)|blob:|data:|about:))')

# 페이지 안에서 바깥 주소로 가는 fetch · sendBeacon만 막는다(글꼴처럼 CSS가 받는 것은 그대로 받고, 브라우저 캐시도 그대로 쓴다)
OFFLINE_JS = r"""
(()=>{ if(window.__aeOffline) return; window.__aeOffline=1;
  const local=u=>{ try{ const x=new URL(String(u),location.href); return x.protocol==='blob:'||x.protocol==='data:'||x.hostname==='127.0.0.1'||x.hostname==='localhost'; }catch(e){ return true; } };
  const f0=window.fetch; if(f0) window.fetch=function(i){ const u=typeof i==='string'?i:(i&&i.url)||String(i); if(!local(u)) return Promise.reject(new TypeError('시험: 바깥 주소는 막았다')); return f0.apply(this,arguments); };
  try{ if(navigator.sendBeacon){ const b0=navigator.sendBeacon.bind(navigator); navigator.sendBeacon=function(u,d){ return local(u)?b0(u,d):false; }; } }catch(e){}
})();
"""


def new_context(br, size='390x844', dsf=1, offline=True, **kw):
    """SIZES의 크기로 컨텍스트를 만든다. 서비스 워커는 막는다. 화면 방식(view)은 열 때마다 aetherView에 넣는다.
    offline  True(기본): 바깥 주소로 가는 요청을 모두 끊는다(글꼴 · 통계 …: 망 없이 늘 같게. 프록시가 있는 기계에서도 듣는다).
                         요청을 가로채면 브라우저 캐시가 꺼진다.
             'js': 페이지의 fetch · sendBeacon만 막는다. 글꼴(CSS)은 망이 있으면 받는다(사람이 보는 글꼴로 배치를 재는 ui_check용).
             False: 막지 않는다.
    kw는 browser.new_context에 그대로 간다(같은 이름이 있으면 kw가 이긴다)."""
    s = SIZES[size]
    args = dict(service_workers='block', viewport={'width': s['w'], 'height': s['h']}, device_scale_factor=dsf,
                has_touch=s['touch'], is_mobile=s['touch'], locale='ko-KR', timezone_id='Asia/Seoul')
    args.update(kw)
    ctx = br.new_context(**args)
    if offline == 'js':
        ctx.add_init_script(OFFLINE_JS)
    elif offline:
        ctx.route(OUTSIDE_RX, lambda route: route.abort())
    if s['view']:
        ctx.add_init_script("(()=>{ try{ localStorage.setItem('aetherView',%s); }catch(e){} })();" % json.dumps(s['view']))
    return ctx


# 캐릭터가 다 열리고 첫 판 안내를 마친 시험용 저장(옛 기록 지우기 1.8.0은 이미 지난 것으로 둔다)
OPEN_STORE = {'aetherWipe': '1.8.0', 'aetherSeen': '1', 'aetherProfile': {'open': True, 'palace': 1, 'tut': 1}}


def watch(page, errors, label='', ignore=()):
    """여는 동안과 그 뒤의 스크립트 오류 · 콘솔 오류를 errors 목록에 모은다. ignore 글이 든 콘솔 오류는 뺀다.
    바깥 주소를 일부러 끊어 난 「Failed to load resource」(new_context의 offline)도 뺀다. 이 기계 안 파일을 못 읽은 것은 그대로 적는다."""
    pre = (label + ' ') if label else ''
    page.on('pageerror', lambda e: errors.append(f'{pre}스크립트 오류: {e}'))

    def con(m):
        if m.type != 'error' or any(x in m.text for x in ignore):
            return
        if m.text.startswith('Failed to load resource'):
            try:
                u = (m.location or {}).get('url') or ''
            except Exception:
                u = ''
            if u and OUTSIDE_RX.match(u):
                return
        errors.append(f'{pre}콘솔: {m.text[:300]}')
    page.on('console', con)


def until(page, js, ms=8000, step=200, arg=None):
    """js(참거짓을 돌려주는 식이나 함수 글)가 참이 될 때까지 ms 동안 기다린다. 참이 되면 True.
    arg를 주면 함수 글에 그 값을 넘긴다(예: until(G, 'pid=>NET.pid!==pid', arg=old))."""
    ev = (lambda: page.evaluate(js)) if arg is None else (lambda: page.evaluate(js, arg))
    for _ in range(max(1, ms // step)):
        if ev():
            return True
        page.wait_for_timeout(step)
    return bool(ev())


READY_JS = "()=>typeof CH==='object'&&!!CH&&typeof PF==='object'&&!!PF&&typeof goPage==='function'"


def boot(page, base, query="", fresh=True, name=None, webdriver=None, store=None, settle=500, timeout=20000,
         errors=None, label=''):
    """게임을 열고 전역(CH · PF · goPage)이 준비될 때까지 기다린다. 연 주소를 돌려준다.
    base     serve()의 srv.url이나 'http://127.0.0.1:포트/index.html'
    query    '?bc' · '?bc&room=ABCD' 같은 주소 뒤 글('?'는 없어도 된다)
    fresh    True면 열기 전에 이 주소의 저장(localStorage · sessionStorage)을 모두 비운다 = 처음 온 사람.
             같은 컨텍스트의 탭끼리는 localStorage를 함께 쓰므로 둘째 탭(?bc 손님 등)부터는 fresh=False로 연다.
             False면 저장을 그대로 둔다(미리 넣은 미끼 · 이어 하기).
    name     aetherName을 넣어 이름 정하기 창을 건너뛴다(옛 기록 지우기에 지워지지 않게 aetherWipe도 넣는다).
    webdriver None이면 그대로(자동 시험이라 제목 · 첫 실행 흐름 · 통계 · 친구 연결이 꺼진다).
             False면 navigator.webdriver를 false로 속여 사람처럼 연다(제목 · 첫 실행 흐름이 뜬다). True면 true.
             이 페이지에 init script로 걸리므로 이 페이지의 다음 열기에도 남는다.
    store    열기 전에 넣을 저장 칸 {열쇠: 글 또는 JSON으로 바꿀 값}. OPEN_STORE를 넣으면 다 열린 시험용 저장이다.
    settle   전역이 준비된 뒤 더 기다리는 시간(ms).
    errors   목록을 주면 watch()로 오류를 모은다(label은 오류 앞에 붙는 이름)."""
    if errors is not None:
        watch(page, errors, label)
    if webdriver is not None:
        page.add_init_script("(()=>{ try{ Object.defineProperty(Navigator.prototype,'webdriver',{configurable:true,get:()=>%s}); }catch(e){} })();"
                             % ('true' if webdriver else 'false'))
    parts = urlsplit(base)
    origin = f'{parts.scheme}://{parts.netloc}'
    put = {}
    if name is not None:
        put['aetherWipe'] = '1.8.0'
        put['aetherName'] = name
    for k, v in (store or {}).items():
        put[k] = v if isinstance(v, str) else json.dumps(v, ensure_ascii=False)
    if fresh or put:
        page.goto(origin + BLANK, wait_until='load')
        page.evaluate("""([fresh,put])=>{ if(fresh){ localStorage.clear(); sessionStorage.clear(); }
            for(const [k,v] of Object.entries(put)) localStorage.setItem(k,v); }""",
                      [bool(fresh), put])
    q = query or ''
    if q and q[0] not in '?#':
        q = '?' + q
    url = base + q
    page.goto(url, wait_until='load', timeout=timeout)
    page.wait_for_function(READY_JS, timeout=timeout)
    if settle:
        page.wait_for_timeout(settle)
    return url


def dump_state(page, extra=(), as_dict=False):
    """PF · QOL · TW와 저장 칸(localStorage) 전부를 열쇠를 정렬한 JSON 글로 돌려준다.
    저장 칸 값은 JSON 꼴의 객체 · 배열이면 풀어서 넣고, 아니면 날글 그대로 둔다.
    값은 JSON과 같은 규칙으로 옮긴다(함수는 빠지고, 날짜는 ISO 글, 순환은 '[순환]', DOM 노드는 '[DOM]').
    extra에 전역 이름(예: 'sel', 'OPT')을 더 줄 수 있다. as_dict=True면 dict로."""
    names = ['PF', 'QOL', 'TW'] + [n for n in extra if n not in ('PF', 'QOL', 'TW')]
    raw = page.evaluate("""(names)=>{ const up=[];
        /* JSON과 같은 규칙으로 옮긴다(함수 · undefined 칸은 빠지고, 배열 속이면 null). 조상을 다시 만나면 '[순환]', DOM은 '[DOM]' */
        const walk=v=>{ const t=typeof v; if(v===null||t==='string'||t==='boolean') return v; if(t==='number') return isFinite(v)?v:null;
            if(t!=='object') return undefined; if(typeof Node!=='undefined'&&v instanceof Node||v===window) return '[DOM]';
            if(v instanceof Date) return isNaN(v)?null:v.toISOString(); if(up.includes(v)) return '[순환]';
            up.push(v); let r;
            if(Array.isArray(v)) r=v.map(x=>{ const y=walk(x); return y===undefined?null:y; });
            else { const src=v instanceof Map?Object.fromEntries(v):v instanceof Set?[...v]:v; if(Array.isArray(src)) r=src.map(x=>{ const y=walk(x); return y===undefined?null:y; });
                else { r={}; for(const k of Object.keys(src)){ const y=walk(src[k]); if(y!==undefined) r[k]=y; } } }
            up.pop(); return r; };
        const out={};
        for(const n of names){ let v=null; try{ v=(0,eval)('typeof '+n+'!=="undefined"?'+n+':null'); }catch(e){} const y=walk(v); out[n]=y===undefined?null:y; }
        const st={}; try{ for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i), v=localStorage.getItem(k); let j=v;
            try{ const p=JSON.parse(v); if(p&&typeof p==='object') j=p; }catch(e){} st[k]=j; } }catch(e){}
        out.store=st;
        return JSON.stringify(out); }""", names)
    obj = json.loads(raw)
    if as_dict:
        return obj
    return json.dumps(obj, sort_keys=True, ensure_ascii=False, separators=(',', ':'))


def layout_fp(page, sel='body', detail=False, grid=4):
    """sel에 맞는 요소와 그 안의 보이는 요소마다 [태그#id, 왼쪽, 위, 너비, 높이]를 grid px 격자로 반올림해
    지문(16자)을 만든다. 숨은 요소(display none · visibility hidden · opacity 0 · 크기 0)와 그 속은 뺀다.
    위치는 지금 보이는 창 기준이다(스크롤을 맞춘 뒤 잰다). detail=True면 (지문, 목록)."""
    items = page.evaluate("""([sel,G])=>{ const out=[], R=v=>Math.round(v/G)*G;
        const walk=el=>{ const cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0) return;
            const r=el.getBoundingClientRect(); if(r.width>0&&r.height>0) out.push([el.tagName.toLowerCase()+(el.id?'#'+el.id:''),R(r.left),R(r.top),R(r.width),R(r.height)]);
            for(const c of el.children) walk(c); };
        for(const root of document.querySelectorAll(sel)) walk(root);
        return out; }""", [sel, grid])
    fp = hashlib.sha256(json.dumps(items, separators=(',', ':')).encode()).hexdigest()[:16]
    return (fp, items) if detail else fp


def struct_fp(page, sel='body', detail=False):
    """sel에 맞는 요소와 그 안의 보이는 요소를 문서 차례로 「깊이:태그#id」로 적은 구조 지문(16자). 자리 · 크기는 보지 않는다.
    숨은 요소(layout_fp와 같은 셈: display none · visibility hidden · opacity 0 · 크기 0)와 그 속은 뺀다.
    모양(색 · 글자 · 간격)만 바꾼 판은 이 지문이 그대로여야 한다(요소 수 · 차례 · 품는 관계가 같다). detail=True면 (지문, 목록)."""
    items = page.evaluate("""(sel)=>{ const out=[];
        const walk=(el,d)=>{ const cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0) return;
            const r=el.getBoundingClientRect(); if(r.width>0&&r.height>0) out.push(d+':'+el.tagName.toLowerCase()+(el.id?'#'+el.id:''));
            for(const c of el.children) walk(c,d+1); };
        for(const root of document.querySelectorAll(sel)) walk(root,0);
        return out; }""", sel)
    fp = hashlib.sha256(json.dumps(items, separators=(',', ':')).encode()).hexdigest()[:16]
    return (fp, items) if detail else fp


def report(name, ok, lines, json_path=None, data=None):
    """결과 줄을 찍고 끝에 「통과」/「실패」 한 줄을 찍는다. json_path를 주면
    {"name", "ok", "lines", "data", "when"}을 쓴다. 끝낼 때 쓸 수(통과 0 · 실패 1)를 돌려준다."""
    for x in lines:
        print(x)
    if json_path:
        d = os.path.dirname(os.path.abspath(json_path))
        os.makedirs(d, exist_ok=True)
        with open(json_path, 'w', encoding='utf-8') as f:
            json.dump({'name': name, 'ok': bool(ok), 'lines': list(lines), 'data': data,
                       'when': datetime.datetime.now().isoformat(timespec='seconds')}, f, ensure_ascii=False, indent=1)
    print('통과' if ok else '실패')
    return 0 if ok else 1
