"""여는 동안 꼭 있어야 하는 노드를 실제로 지워 보며 찾는다(계약 목록 tools/ui_contract.json의 바탕).

index.html의 id를 하나씩 지운 사본으로 게임을 열어 본다. 사본은 index.html 한 장뿐이고
나머지 파일은 저장소 것을 그대로 준다(/x/<사본>/<갈래>/index.html만 사본, 스크립트는 /r/… 저장소 파일).
여는 동안이나 메뉴 탭 8개를 한 번씩 누르는 동안 스크립트 오류(pageerror · console.error)가
새로 나면 그 id는 「여는 동안 필수」다. id는 속성만 지운다(노드와 그 안의 것은 남는다).

열기는 네 갈래다.
  fresh    처음 온 사람(빈 저장) · 자동 시험 표시(navigator.webdriver) 그대로
  back     돌아온 사람(이름 · 진행 · 하던 등반 · 친구 · 전적 · 마지막 탭 rec) · webdriver 그대로
  fresh_h  처음 온 사람 · webdriver를 숨긴다 → 제목 → 닉네임 → 첫 판 안내(연습 싸움). 패치 내역 · 조작법 창 단계는 그 창이 없으면 그냥 지나간다
  back_h   돌아온 사람 · webdriver를 숨긴다 → 제목 → 패치 내역 → 마지막 탭 기억(rec)
id 말고도 class(.optbox 같은 것)와 data- 속성을 지운 사본도 연다(required_selectors).
덧붙여 원래 index.html로 열면서 getElementById · querySelector(All) · closest · matches를 엿보아
찾은 id · 선택자와 부른 곳(파일:줄)과 때(load · title · nick · patch · welcome · tab:… · idle)를 남긴다(load_lookups).

쓰는 법(저장소 맨 위에서):
  python tools/ui_contract_scan.py --quick             # 3~5분: 돌아온 사람(webdriver 숨김) 한 갈래 · 여는 동안 찾은 id · class · 속성만
  python tools/ui_contract_scan.py                     # 전부: index.html의 id 전부 × 네 갈래 + class · 속성 × webdriver 숨긴 두 갈래(약 13분, --jobs 3)
  python tools/ui_contract_scan.py --only tabs,recent  # 몇 개만(네 갈래)
  python tools/ui_contract_scan.py --json 결과.json     # 기계가 읽을 결과
  python tools/ui_contract_scan.py --write             # 전부 돌린 뒤 tools/ui_contract.json의 자동 칸(required_at_load · required_selectors · load_lookups)만 새로 쓴다
  python tools/ui_contract_scan.py --check             # 계약의 required_at_load와 지금 결과가 같은지 본다(다르면 실패)
9단계에서 묶는 줄을 if 검사로 바꾼 뒤 --only <id>로 다시 돌려 「필수 아님」이 되면 그때 지운다.
"""
import argparse, functools, http.server, json, multiprocessing as mp, os, re, sys, threading, time
from urllib.parse import quote, unquote

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tlib import ROOT, SEED_JS, OFFLINE_JS  # noqa: E402  공용 도우미(smoke와 같은 난수 씨앗 · 바깥 주소로 가는 fetch 막기)

CONTRACT = os.path.join(ROOT, 'tools', 'ui_contract.json')
TABS = ['adv', 'chars', 'net', 'yuhui', 'abyss', 'tomb', 'bag', 'rec', 'opts', 'play']   # 처음 탭(play)은 맨 뒤에 다시 누른다
NAV_ORDER = ['play', 'adv', 'chars', 'bag', 'net', 'yuhui', 'abyss', 'tomb', 'rec', 'opts']   # index.html #nav 단추 차례(4.0: 보이는 다섯 + 숨긴 넷)(data-p를 지운 사본에서 쓴다)
SCEN = {
    'fresh': {'back': False, 'human': False},
    'back': {'back': True, 'human': False},
    'fresh_h': {'back': False, 'human': True},
    'back_h': {'back': True, 'human': True},
}
SCEN_KO = {'fresh': '처음 온 사람', 'back': '돌아온 사람', 'fresh_h': '처음 온 사람(webdriver 숨김)', 'back_h': '돌아온 사람(webdriver 숨김)'}
OPEN_PH = ('load', 'title', 'nick', 'patch', 'welcome')
SITE_RE = r'/(?:r|x/[^/]+/[^/]+)/([^\s:()?]+\.js)(?:\?[^:]*)?:(\d+):\d+'

# 한 장의 init script가 주소(/x/<사본>/<갈래>/)를 보고 할 일을 정한다. 한 브라우저 문맥을 여러 번 쓰므로(캐시를 나눠 빨라진다)
# 탭을 처음 열 때 저장을 비우고 갈래대로 채운다.
INIT_JS = r"""(()=>{ const m=location.pathname.match(/^\/x\/([^\/]+)\/([^\/]+)\//); if(!m) return;
  const key=decodeURIComponent(m[1]),scen=m[2],B=__BACK__;
  /* Math.random을 정해진 수열로(tlib.SEED_JS = smoke.py와 같다) */
  __SEED__
  try{ if(!sessionStorage.getItem('__s')){ sessionStorage.setItem('__s','1'); localStorage.clear(); if(scen.indexOf('back')===0) for(const k in B) localStorage.setItem(k,B[k]); } }catch(e){}
  if(/_h$/.test(scen)){ try{ Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false,configurable:true}); }catch(e){} }
  if(key!=='hook') return;
  /* 엿보기: 게임 파일에서 부른 것만 적는다. $(id)는 engine.js:3이라 한 칸 더 올라가 적는다 */
  const L=window.__lk=[]; window.__ph='load'; let n=0;
  const site=()=>{ const st=(new Error().stack||'').split('\n'); for(let i=2;i<st.length;i++){ const q=st[i].match(/__SITE__/); if(!q) continue; if(q[1]==='engine.js'&&q[2]==='3') continue; return q[1]+':'+q[2]; } return ''; };
  const rec=(kind,q,r)=>{ if(n>80000) return; const at=site(); if(!at) return; n++; L.push([kind,String(q),r?1:0,at,window.__ph]); };
  const D=Document.prototype,E=Element.prototype,gi=D.getElementById,dq=D.querySelector,dqa=D.querySelectorAll,eq=E.querySelector,eqa=E.querySelectorAll,cl=E.closest,ma=E.matches,gc=D.getElementsByClassName;
  D.getElementById=function(id){ const r=gi.call(this,id); try{ rec('id',id,r); }catch(e){} return r; };
  D.querySelector=function(q){ const r=dq.call(this,q); try{ rec('q',q,r); }catch(e){} return r; };
  D.querySelectorAll=function(q){ const r=dqa.call(this,q); try{ rec('q',q,r.length); }catch(e){} return r; };
  E.querySelector=function(q){ const r=eq.call(this,q); try{ rec('q',q,r); }catch(e){} return r; };
  E.querySelectorAll=function(q){ const r=eqa.call(this,q); try{ rec('q',q,r.length); }catch(e){} return r; };
  E.closest=function(q){ const r=cl.call(this,q); try{ rec('c',q,r); }catch(e){} return r; };
  E.matches=function(q){ const r=ma.call(this,q); try{ rec('c',q,r); }catch(e){} return r; };
  D.getElementsByClassName=function(q){ const r=gc.call(this,q); try{ rec('q','.'+q,r.length); }catch(e){} return r; };
})();""".replace('__SITE__', SITE_RE.replace('/', r'\/')).replace('__SEED__', SEED_JS.strip())

# 돌아온 사람의 저장: 게임을 한 번 열어 게임 함수로 만든 뒤 그대로 꺼내 쓴다(정해진 난수라 늘 같다)
BACK_PREP = r"""()=>{ try{ localStorage.setItem('aetherName','시험이'); localStorage.setItem('aetherSeen','1');
  PF.coin=12000; PF.star=800; PF.w=12; PF.l=7; const ks=Object.keys(CH).filter(k=>!CH[k].re&&!CH[k].mon&&!CH[k].custom).slice(0,14); ks.forEach(k=>PF.own[k]=1); pfSave();
  try{ towerStart(false); }catch(e){} try{ document.getElementById('tower').hidden=true; }catch(e){}
  try{ FRD.list=[{c:'ABCDEFGHJK',n:'벗',at:Date.now()-3600e3}]; FRD.recent=[{c:'LMNPQRSTUV',n:'지나간이',at:Date.now()-7200e3}]; frSave(); }catch(e){}
  try{ QOL.fav=ks.slice(0,2); QOL.hist=[{t:Date.now()-60e3,w:1,me:ks[0],foe:'상대',how:'1대1',d:1234}]; QOL.tw=[{t:Date.now()-90e3,key:ks[0],f:3,pw:2,d:5000,co:0}]; qolSave(); }catch(e){}
  try{ localStorage.setItem('aetherTab','rec'); }catch(e){}
  try{ save(); }catch(e){}
  const o={}; for(let i=0;i<localStorage.length;i++){ const k=localStorage.key(i); o[k]=localStorage.getItem(k); } return o; }catch(e){ return {err:String(e)}; } }"""

NOISE = ('vibrate', 'Failed to load resource', 'net::ERR', 'favicon')

# 오류 없이 조용히 깨지는 것도 보려고, 탭을 다 누른 뒤 큰 그릇마다 안에 든 요소 수를 센다(지운 id는 data-cid로 남아 있으니 그것도 찾는다)
FP_JS = r"""()=>{ const by=id=>document.getElementById(id)||document.querySelector('[data-cid="'+id+'"]'); const n=e=>e?e.getElementsByTagName('*').length:-1; const o={};
  document.querySelectorAll('#pages > section,[data-cid=pages] > section').forEach((s,i)=>{ o['section '+i]=n(s); });
  for(const id of ['nav','slot-me','slot-foe','twcard','roster','list','net','n-list','bag','rec','pause','info','tower','res','toast']) o['#'+id]=n(by(id));
  document.querySelectorAll('.optbox').forEach((b,i)=>{ o['.optbox '+i]=n(b); }); o['body']=n(document.body); return o; }"""


# ── 사본 만들기 ─────────────────────────────────────────────
def page_html():
    return open(os.path.join(ROOT, 'index.html'), encoding='utf8').read()


def split_body(src):
    i = src.index('<body')
    return src[:i], src[i:]


def body_ids(src=None):
    src = src or page_html()
    head, body = split_body(src)
    off = head.count('\n')
    return [(m.group(1), off + body[:m.start()].count('\n') + 1) for m in re.finditer(r'\sid="([^"]+)"', body)]


def body_classes(src=None):
    _, body = split_body(src or page_html())
    seen = {}
    for m in re.finditer(r'\sclass="([^"]+)"', body):
        for c in m.group(1).split():
            seen[c] = seen.get(c, 0) + 1
    return seen


def body_attrs(src=None):
    _, body = split_body(src or page_html())
    seen = {}
    for m in re.finditer(r'\s(data-[\w-]+)="([^"]*)"', body):
        seen.setdefault(m.group(1), set()).add(m.group(2))
    return {k: sorted(v) for k, v in seen.items()}


def variant(key):
    """key: base · hook · i.<id> · c.<class> · a.<attr> · a.<attr>=<값>. 스크립트 주소는 /r/로 바꿔 캐시를 나눈다."""
    src = page_html()
    head, body = split_body(src)
    kind, _, name = key.partition('.')
    if kind == 'i':
        body = re.sub(r'(\s)id="' + re.escape(name) + '"', r'\1data-cid="' + name + '"', body, count=1)
    elif kind == 'c':
        def fix(m):
            cs = m.group(2).split()
            return m.group(0) if name not in cs else m.group(1) + 'class="' + ' '.join(c for c in cs if c != name) + '"'
        body = re.sub(r'(\s)class="([^"]*)"', fix, body)
    elif kind == 'a':
        at, _, val = name.partition('=')
        body = re.sub(r'\s' + re.escape(at) + '="' + (re.escape(val) if val else '[^"]*') + '"', '', body)
    elif key not in ('base', 'hook'):
        raise ValueError(key)
    out = head + body
    return re.sub(r'(<script[^>]*\ssrc=")(?!https?:|/)([^"]+)"', r'\1/r/\2"', out)


def serve():
    class H(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def end_headers(self):
            if self.path.startswith('/r/'):
                self.send_header('Cache-Control', 'max-age=3600')
            super().end_headers()

        def do_GET(self):
            path = self.path.split('?')[0]
            if path.startswith('/r/'):
                self.path = path[2:]
                return super().do_GET()
            m = re.match(r'^/x/([^/]+)/([^/]+)/(.*)$', path)
            if not m:
                self.send_error(404)
                return
            key, rest = unquote(m.group(1)), m.group(3)
            if rest in ('', 'index.html'):
                try:
                    data = variant(key).encode('utf8')
                except Exception:
                    self.send_error(400)
                    return
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(data)))
                self.send_header('Cache-Control', 'no-store')
                super().end_headers()
                self.wfile.write(data)
                return
            self.path = '/' + rest
            return super().do_GET()
    h = functools.partial(H, directory=ROOT)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


# ── 한 번 열어 보기 ─────────────────────────────────────────
def norm(s):
    return re.sub(r'https?://127\.0\.0\.1:\d+/(?:r/|x/[^/\s]+/[^/\s]+/)', '', str(s)).strip()


def first_site(stack):
    for line in str(stack or '').split('\n'):
        m = re.search(SITE_RE, line)
        if m and not (m.group(1) == 'engine.js' and m.group(2) == '3'):
            return f'{m.group(1)}:{m.group(2)}'
    return ''


# 바깥 주소(글꼴 · 통계 …)는 이름을 못 찾게 해서 곧바로 실패시킨다(망 없이 늘 같게, 가로채기보다 빠르다)
NO_NET = ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1']


def launch(p):
    try:
        return p.chromium.launch(args=NO_NET)
    except Exception:
        return p.chromium.launch(channel='chrome', args=NO_NET)


def new_ctx(br, store):
    ctx = br.new_context(service_workers='block', viewport={'width': 390, 'height': 844})
    ctx.add_init_script(OFFLINE_JS)   # 프록시를 거치는 기계에서는 이름 막기가 듣지 않는다: 바깥 주소로 가는 fetch · 신호는 페이지에서 막는다
    ctx.add_init_script(INIT_JS.replace('__BACK__', json.dumps(store or {}, ensure_ascii=False)))
    return ctx


def run_one(ctx, base, key, scen):
    """한 번 열고 흐름을 넘긴 뒤 탭 8개를 누른다. 오류를 때(phase)와 함께 모은다."""
    sc = SCEN[scen]
    hook = key == 'hook'
    pg = ctx.new_page()
    errs, ph = [], ['load']

    def onerr(e):
        errs.append({'kind': 'pageerror', 'msg': norm(getattr(e, 'message', e))[:300], 'at': first_site(getattr(e, 'stack', '')), 'phase': ph[0]})

    def oncon(m):
        if m.type != 'error' or any(x in m.text for x in NOISE):
            return
        loc = m.location or {}
        mm = re.search(r'/(?:r|x/[^/]+/[^/]+)/(.+\.js)$', loc.get('url') or '')
        at = f"{mm.group(1)}:{(loc.get('lineNumber') or 0) + 1}" if mm else ''
        errs.append({'kind': 'console', 'msg': norm(m.text)[:300], 'at': at, 'phase': ph[0]})
    pg.on('pageerror', onerr)
    pg.on('console', oncon)
    out = {'key': key, 'scen': scen}

    def step(name, js, wait, arg=None):
        ph[0] = name
        pg.evaluate("n=>{ if(window.__lk) window.__ph=n; }", name)
        if js:
            pg.evaluate(js, arg) if arg is not None else pg.evaluate(js)
        pg.wait_for_timeout(wait)
    try:
        pg.goto(f'{base}/x/{quote(key, safe="")}/{scen}/index.html', wait_until='load', timeout=40000)
        pg.wait_for_timeout(1500 if hook else 400)   # 여는 동안 = load 뒤 1.5초까지(엿보기)
        if sc['human']:
            step('title', "()=>{ const t=document.getElementById('title'); if(t) t.dispatchEvent(new PointerEvent('pointerup',{bubbles:true})); }", 800)
            step('nick', "()=>{ const i=document.getElementById('nk-in'),b=document.getElementById('nk-ok'); if(i&&b){ i.value='시험이'; b.click(); } }", 200)
            step('patch', "()=>{ const b=document.getElementById('pv-ok'); if(b) b.click(); }", 150)
            step('welcome', "()=>{ const w=document.querySelector('#welcome:not([hidden]),[data-cid=welcome]:not([hidden])'); if(w){ const b=w.querySelector('#w-close,[data-cid=w-close]')||[...w.querySelectorAll('.dock button')].find(x=>x.textContent.trim()==='확인'); if(b) b.click(); } }", 100)
        out['landing'] = pg.evaluate("()=>{ try{ return typeof page==='string'?page:'?'; }catch(e){ return '?'; } }")
        for t in TABS:
            step('tab:' + t, "([t,i])=>{ const nav=document.querySelector('#nav,[data-cid=nav]'); const b=document.querySelector('#nav button[data-p=\"'+t+'\"]')||document.querySelector('button[data-p=\"'+t+'\"]')||(nav&&nav.querySelectorAll('button')[i]); if(b) b.click(); }", 70, [t, NAV_ORDER.index(t)])
        step('idle', None, 500 if sc['human'] else 850)   # load 뒤 1.8초 넘게 열어 두어 1.5초 되풀이도 한 번은 돈다
        if hook:
            out['lk'] = pg.evaluate('()=>window.__lk||[]')
        out['fp'] = pg.evaluate(FP_JS)
    except Exception as e:
        errs.append({'kind': 'tool', 'msg': norm(e)[:300], 'at': '', 'phase': ph[0]})
    out['errs'] = errs
    try:
        pg.close()
    except Exception:
        pass
    return out


def worker(base, store, tasks, results):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        br = launch(p)
        ctx = new_ctx(br, store)
        while True:
            t = tasks.get()
            if t is None:
                break
            r = None
            for _ in range(2):   # 도구 쪽 실패(시간 넘김)면 한 번 더
                r = run_one(ctx, base, *t)
                if not any(e['kind'] == 'tool' for e in r['errs']):
                    break
            results.put(r)
        ctx.close()
        br.close()


def run_many(base, store, jobs, todo, label=''):
    tasks, results = mp.Queue(), mp.Queue()
    for t in todo:
        tasks.put(t)
    procs = [mp.Process(target=worker, args=(base, store, tasks, results), daemon=True) for _ in range(max(1, min(jobs, len(todo))))]
    for _ in procs:
        tasks.put(None)
    for pr in procs:
        pr.start()
    out, t0 = [], time.time()
    for i in range(len(todo)):
        out.append(results.get(timeout=600))
        if (i + 1) % 50 == 0 or i + 1 == len(todo):
            print(f'  {label}{i + 1}/{len(todo)} · {time.time() - t0:.0f}초', flush=True)
    for pr in procs:
        pr.join(timeout=60)
    return out


# ── 엿본 기록 정리 ──────────────────────────────────────────
def sel_names(q):
    ids = set(re.findall(r'#([A-Za-z_][\w-]*)', q)) | set(re.findall(r'\[id=["\']?([\w-]+)', q))
    cls = set(re.findall(r'\.([A-Za-z_][\w-]*)', q))
    attrs = set(re.findall(r'\[(data-[\w-]+)', q))
    return ids, cls, attrs


def site_key(s):
    f, _, ln = s.partition(':')
    return (f, int(ln) if ln.isdigit() else 0)


def summarize_lookups(runs):
    ids, sels = {}, {}
    for r in runs:
        for kind, q, found, at, phase in r.get('lk', []):
            if kind == 'id':
                e = ids.setdefault(q, {'id': q, 'found': 0, 'calls': 0, 'at': set(), 'scen': set(), 'phase': set()})
                e['found'] |= int(bool(found))
            else:
                e = sels.setdefault(q, {'sel': q, 'api': set(), 'found': 0, 'calls': 0, 'at': set(), 'scen': set(), 'phase': set()})
                e['api'].add({'q': 'querySelector', 'c': 'closest/matches'}[kind])
                e['found'] = max(e['found'], int(found))
            e['calls'] += 1
            e['at'].add(at)
            e['scen'].add(r['scen'])
            e['phase'].add(phase)

    def fin(e):
        o = dict(e)
        o['at'] = sorted(o['at'], key=site_key)
        for k in ('scen', 'phase', 'api'):
            if k in o:
                o[k] = sorted(o[k])
        o['open'] = any(p in OPEN_PH for p in o['phase'])
        return o
    return [fin(e) for e in sorted(ids.values(), key=lambda e: e['id'])], [fin(e) for e in sorted(sels.values(), key=lambda e: e['sel'])]


def phase_rank(p):
    order = list(OPEN_PH) + ['tab:' + t for t in TABS] + ['idle']
    return order.index(p) if p in order else 99


def make_back_store(base):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        br = launch(p)
        ctx = new_ctx(br, {})
        pg = ctx.new_page()
        pg.goto(f'{base}/x/base/fresh/index.html', wait_until='load')
        pg.wait_for_timeout(800)
        store = pg.evaluate(BACK_PREP)
        ctx.close()
        br.close()
    return store


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--quick', action='store_true', help='돌아온 사람(webdriver 숨김) 한 갈래 · 여는 동안 찾은 것만')
    ap.add_argument('--jobs', type=int, default=3)
    ap.add_argument('--only', default='', help='쉼표로 id 몇 개만')
    ap.add_argument('--scen', default='', help='열기 갈래(쉼표). 기본은 넷(--quick은 back_h)')
    ap.add_argument('--no-sel', action='store_true', help='class · 속성 지우기는 건너뛴다')
    ap.add_argument('--json', default='')
    ap.add_argument('--write', action='store_true', help='tools/ui_contract.json의 자동 칸을 새로 쓴다(전부 돌릴 때만)')
    ap.add_argument('--check', action='store_true', help='계약의 required_at_load와 견준다')
    a = ap.parse_args()
    scens = [s for s in (a.scen or ('back_h' if a.quick else ','.join(SCEN))).split(',') if s in SCEN]
    sel_scens = [s for s in scens if SCEN[s]['human']] or scens   # class · 속성은 webdriver 숨긴 갈래에서만(그쪽이 도는 코드가 더 많다)
    t0 = time.time()
    srv = serve()
    base = f'http://127.0.0.1:{srv.server_address[1]}'
    problems = []

    # 1) 돌아온 사람 저장 만들기
    store = make_back_store(base)
    if 'err' in store:
        problems.append('돌아온 사람 저장을 만들지 못했다: ' + store['err'])
        store = {}
    print('돌아온 사람 저장 칸:', ', '.join(sorted(store)))

    # 2) 엿보기(원래 index.html) + 바탕 오류(원래 index.html을 갈래마다 두 번 더)
    print('엿보기 · 바탕 오류 재기 …', flush=True)
    base_runs = run_many(base, store, a.jobs, [('hook', s) for s in scens] + [('base', s) for s in scens] * 2)
    baseline = {s: set() for s in scens}
    for r in base_runs:
        for e in r['errs']:
            baseline[r['scen']].add(e['msg'])
    hook_runs = [r for r in base_runs if r['key'] == 'hook']
    lk_ids, lk_sels = summarize_lookups(hook_runs)
    # 요소 수 지문: 바탕 세 번이 모두 같은 칸만 견준다(흔들리는 칸은 뺀다)
    fp_base, fp_shaky = {}, {s: set() for s in scens}
    for r in base_runs:
        f = r.get('fp') or {}
        b = fp_base.setdefault(r['scen'], dict(f))
        for k in set(b) | set(f):
            if b.get(k) != f.get(k):
                fp_shaky[r['scen']].add(k)
    for s in scens:
        if baseline[s]:
            print(f'  바탕 오류({SCEN_KO[s]}) {len(baseline[s])}건 — 지운 사본에서는 이것을 빼고 센다')
            for m_ in sorted(baseline[s])[:5]:
                print('    ·', m_[:160])

    # 3) 지울 것 고르기
    all_ids = body_ids()
    open_ids = {s: set() for s in scens}
    touched_cls, touched_attr = set(), set()
    for e in lk_ids:
        for s in e['scen']:
            if e['open']:
                open_ids[s].add(e['id'])
    for e in lk_sels:
        i_, c_, a_ = sel_names(e['sel'])
        for s in e['scen']:
            if e['open'] and 'querySelector' in e['api']:
                open_ids[s] |= i_
        touched_cls |= c_
        touched_attr |= a_
    if a.only:
        todo_ids = [(i, s) for i in a.only.split(',') if i for s in scens]
    elif a.quick:
        todo_ids = [(i, s) for i, _ in all_ids for s in scens if i in open_ids[s]]
    else:
        todo_ids = [(i, s) for i, _ in all_ids for s in scens]
    cls_all, attr_all = body_classes(), body_attrs()
    todo_sel = []
    if not a.no_sel and not a.only:
        for c in cls_all:
            if c in touched_cls:
                todo_sel += [('c.' + c, s) for s in sel_scens]
        for x in attr_all:
            if x in touched_attr or not a.quick:
                todo_sel += [('a.' + x, s) for s in sel_scens]
            if x in ('data-page', 'data-p') and not a.quick:
                for v in attr_all[x]:
                    todo_sel += [(f'a.{x}={v}', s) for s in sel_scens]
    todo = [('i.' + i, s) for i, s in todo_ids] + todo_sel
    print(f'지워 볼 사본: id {len(todo_ids)}번 · class/속성 {len(todo_sel)}번 (갈래 {len(scens)}개, 함께 {a.jobs}개씩)', flush=True)
    runs = run_many(base, store, a.jobs, todo)

    # 4) 정리
    hit = {}
    tool_fail = []
    for r in runs:
        if any(e['kind'] == 'tool' for e in r['errs']):
            tool_fail.append(f"{r['key']} · {r['scen']}")
        new = [e for e in r['errs'] if e['msg'] not in baseline[r['scen']] and e['kind'] != 'tool']
        if not new:
            continue
        new.sort(key=lambda e: phase_rank(e['phase']))
        hit.setdefault(r['key'], {})[r['scen']] = {'phase': new[0]['phase'], 'err': new[0]['msg'], 'at': new[0]['at'], 'n': len(new)}
    if tool_fail:
        problems.append(f'도구가 열지 못한 사본 {len(tool_fail)}개: ' + ', '.join(tool_fail[:8]))
    # 오류는 없는데 그릇 안 요소 수가 달라진 것(조용히 깨짐: 그려야 할 것이 안 그려짐)
    quiet = {}
    for r in runs:
        if r['key'] in hit and r['scen'] in hit[r['key']]:
            continue
        b, f = fp_base.get(r['scen']) or {}, r.get('fp') or {}
        d = {k: [b.get(k), f.get(k)] for k in sorted(set(b) | set(f)) if k not in fp_shaky[r['scen']] and k != 'body' and b.get(k) != f.get(k)}
        if d:
            quiet.setdefault(r['key'], {})[r['scen']] = d
    lk_by_id = {e['id']: e for e in lk_ids}
    req = []
    for i, ln in all_ids:
        h = hit.get('i.' + i)
        if not h:
            continue
        first = min(h.values(), key=lambda v: phase_rank(v['phase']))
        lk = lk_by_id.get(i, {})
        req.append({'id': i, 'line': f'index.html:{ln}', 'when': 'open' if first['phase'] in OPEN_PH else first['phase'],
                    'phase': first['phase'], 'scen': sorted(h), 'breaks_at': sorted({v['at'] for v in h.values() if v['at']}, key=site_key),
                    'error': first['err'], 'lookups_at': lk.get('at', [])})
    def sel_of(k):
        kind, _, name = k.partition('.')
        if kind == 'c':
            return '.' + name
        at_, _, v_ = name.partition('=')
        return f'[{at_}="{v_}"]' if v_ else f'[{at_}]'
    req_sel = []
    for k, h in sorted(hit.items()):
        if k.startswith('i.'):
            continue
        first = min(h.values(), key=lambda v: phase_rank(v['phase']))
        req_sel.append({'sel': sel_of(k), 'test': 'class를 지움' if k[0] == 'c' else '속성을 지움', 'phase': first['phase'], 'scen': sorted(h),
                        'breaks_at': sorted({v['at'] for v in h.values() if v['at']}, key=site_key), 'error': first['err']})
    quiet_list = []
    for k, h in sorted(quiet.items()):
        if k in hit:
            continue   # 다른 갈래에서 이미 오류로 잡힌 것
        quiet_list.append({'what': ('#' + k[2:]) if k.startswith('i.') else sel_of(k), 'scen': sorted(h),
                           'changed': {kk: vv for d in h.values() for kk, vv in d.items()}})
    tested_ids = sorted({k for k, _ in todo_ids})
    res = {
        'v': 1, 'made': time.strftime('%Y-%m-%d'), 'how': 'python tools/ui_contract_scan.py' + (' --quick' if a.quick else '') + (f' --only {a.only}' if a.only else ''),
        'scen': {s: SCEN_KO[s] for s in scens}, 'baseline': {s: sorted(v) for s, v in baseline.items()},
        'tested': {'ids': len(tested_ids), 'of': len(all_ids), 'runs': len(todo), 'sel': sorted({k for k, _ in todo_sel})},
        'landing': {r['scen']: r.get('landing') for r in hook_runs},
        'required_at_load': req, 'required_selectors': req_sel, 'quiet_breaks': quiet_list,
        'fp_base': fp_base, 'fp_shaky': {s: sorted(v) for s, v in fp_shaky.items()},
        'load_lookups': {'ids': lk_ids, 'selectors': lk_sels},
    }
    print()
    print(f"여는 동안 필수 id: {len(req)}개 (index.html id {len(all_ids)}개 중 {len(tested_ids)}개를 지워 봄)")
    for s in scens:
        print(f"  {SCEN_KO[s]}: {sum(1 for e in req if s in e['scen'])}개")
    by_when = {}
    for e in req:
        by_when[e['when']] = by_when.get(e['when'], 0) + 1
    print('  때:', ' · '.join(f'{k} {v}' for k, v in sorted(by_when.items(), key=lambda kv: phase_rank(kv[0]) if kv[0] != 'open' else -1)))
    print(f'class · 속성 필수: {len(req_sel)}개 ' + ' '.join(e['sel'] for e in req_sel))
    print(f'오류 없이 그릇이 덜 그려지는 것(조용히 깨짐): {len(quiet_list)}개 ' + ' '.join(e['what'] for e in quiet_list))
    print(f"엿본 id: {len(lk_ids)}개(여는 동안 {sum(1 for e in lk_ids if e['open'])}개) · 엿본 선택자: {len(lk_sels)}개")
    if a.json:
        with open(a.json, 'w', encoding='utf8') as f:
            json.dump(res, f, ensure_ascii=False, indent=1)
        print('결과 파일:', a.json)
    if a.check or a.write:
        try:
            con = json.load(open(CONTRACT, encoding='utf8'))
        except Exception as e:
            con = None
            problems.append(f'계약 파일을 읽지 못했다: {e}')
        if con is not None and a.check:
            # 이번에 지워 본 id · 갈래 안에서만 견준다(계약 쪽도 그 갈래에서 필수였던 것만)
            want = {e['id'] for e in con.get('required_at_load', {}).get('list', []) if set(e.get('scen', scens)) & set(scens)}
            want &= set(tested_ids)
            got = {e['id'] for e in req}
            if want != got:
                problems.append(f'계약과 다르다 · 계약에만 {sorted(want - got)} · 지금만 {sorted(got - want)}')
            else:
                print(f'계약과 같다({len(got)}개)')
        if con is not None and a.write:
            if a.only or a.quick or len(scens) < len(SCEN):
                problems.append('--write는 전부 돌릴 때만 쓴다(--quick · --only · --scen 빼고)')
            else:
                ids = [e['id'] for e in req]
                ral = con.setdefault('required_at_load', {})
                ral.update({'count': len(req), 'ids': ids, 'made': res['made'], 'how': res['how'], 'scen': res['scen'], 'tested': res['tested'], 'list': req})
                if 'keep_ids' in con:   # 경험으로 필수인데 계획 keepStable에 없던 것
                    ral.setdefault('not_in_keepStable', {})['ids'] = sorted(set(ids) - set(con['keep_ids'].get('ids', [])))
                con.setdefault('required_selectors', {}).update({'how': res['how'], 'list': req_sel, 'quiet_breaks': quiet_list})
                con['load_lookups'] = res['load_lookups']
                with open(CONTRACT, 'w', encoding='utf8') as f:
                    json.dump(con, f, ensure_ascii=False, indent=1)
                    f.write('\n')
                print('계약 파일을 고쳐 썼다:', os.path.relpath(CONTRACT, ROOT))
    srv.shutdown()
    print(f'걸린 시간: {time.time() - t0:.0f}초')
    if problems:
        print('\n실패:')
        for p_ in problems:
            print(' -', p_)
        sys.exit(1)
    print('통과')


if __name__ == '__main__':
    mp.set_start_method('spawn')
    main()
