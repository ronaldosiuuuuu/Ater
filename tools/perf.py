"""에테르 성능 측정.

1. 프레임: CPU를 4배 느리게 해(휴대폰 비슷하게) 5대5 판을 20초 돌리며 장면 시간을 잰다(평균 장면 수 · 느린 5% 장면 · 가장 느린 장면).
2. 함께 하기 메시지: 방장 · 손님(같은 브라우저 탭끼리 잇는 시험 방식)으로 5대5를 15초 돌리며 화면 상태 메시지 크기를 잰다.
   PeerJS는 16,300바이트가 넘는 메시지를 보내지 않는다. 게임은 15,000바이트에 가까우면 꾸밈부터 덜어 낸다.
3. 메뉴: 고르는 화면에 가만히 10초 둘 때 한 일(ms, CPU 4배).
4. 첫 방문: 빈 캐시로 처음 열 때(4G 비슷한 망 + CPU 4배) 첫 그림 · 다 읽힘(ms).
5. 손님 멈춤: 함께 하기 5대5에서 손님이 멈춤 창을 연 채 손님 화면의 장면 수(CPU 4배).
결과는 docs/성능.md 맨 위에 한 줄씩 쌓인다(지금 판의 1 · 2). 기기와 때에 따라 숫자가 흔들리므로 큰 흐름만 본다.

--prev를 주면 앞 판과 번갈아 세 번씩 재어 견준다(같은 기계 · 같은 때라 흔들림이 서로 지워진다). 앞 판은 사본 폴더나
git:참조(값 없이 --prev만 쓰면 tlib.PREV_DEFAULT: 환경 변수 AETHER_PREV, 없으면 git:main)다.
지표: 판마다 잰 값의 중앙값(메뉴 · 장면 수 · 첫 방문)과, 모든 번의 장면 시간을 모아 잰 값(느린 5% 장면 평균 · 장면 하나의 CPU 시간).
느린 5%는 장면 시간이 16.7ms 단위로만 나와 백분위 하나로는 한 칸만 달라도 33%가 되므로, 가장 느린 5% 장면들의 평균으로 본다.
--gate면 지표가 앞 판보다 ① 5%보다 ② 지표마다의 최소 차이보다 더 나쁘고, ③ 같은 판끼리 잰 값의 흔들림 폭(번마다 잰 값의
가장 큰 것 - 가장 작은 것, 다섯 번 넘게 재면 양끝을 하나씩 뺀 폭)보다 더 나쁘거나 세 번 넘게 재어 지금 판의 모든 번이 앞 판의 모든 번보다
나쁠 때만 실패한다. ①②는 넘었지만 ③이 아니면 「흔들려 가리지 못함」으로 적고 더 재라고 알린다(다른 일이 돌지 않는 기계에서 --rounds 5).
이 상자에서는 같은 판끼리도 번마다 20~70% 흔들려(특히 손님 멈춤), 관문은 뚜렷한 회귀만 잡는다. --gate는 docs/성능.md에 쓰지 않는다.
바깥 글꼴(fonts.googleapis.com · fonts.gstatic.com)은 흔들림을 줄이려고 막고 잰다(--net이면 그대로 받는다).

쓰는 법(저장소 맨 위에서):
  python tools/perf.py                       # 지금 판만 한 번씩 · docs/성능.md에 한 줄
  python tools/perf.py --prev                # 앞 판(기본 git:main)과 번갈아 세 번씩 견준다
  python tools/perf.py --prev ../사본 --gate  # 앞 판보다 확실히 느리면 실패(성능.md는 쓰지 않는다)
  python tools/perf.py --prev --gate --rounds 5   # 관문: 다섯 번씩(약 13분, 다른 일이 돌지 않을 때)
  python tools/perf.py --prev --quick        # 짧게(도구 시험용, 3분 안쪽). 성능.md는 쓰지 않는다
  python tools/perf.py --json 결과.json --no-doc
"""
import argparse, datetime, json, os, re, statistics, sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tlib import ROOT, PREV_DEFAULT, serve, launch, report, resolve_prev, prev_label  # noqa: E402

INIT = """(()=>{ try{ localStorage.setItem('aetherWipe','1.8.0'); localStorage.setItem('aetherSeen','1'); localStorage.setItem('aetherName','시험');
  localStorage.setItem('aetherProfile',JSON.stringify({open:true,palace:1,tut:1})); }catch(e){} })();"""
PHONE = dict(service_workers='block', viewport={'width': 412, 'height': 860}, device_scale_factor=2, has_touch=True, is_mobile=True)
NOFONT = ['--host-resolver-rules=MAP fonts.googleapis.com ~NOTFOUND, MAP fonts.gstatic.com ~NOTFOUND']

# 장면 시간 재기: 판을 열고 2.5초 기다린 뒤(START_JS) 잰다(FRAMES_JS). 끝나면 다시 판을 연다(혼자 판). ft는 장면 시간 전부
START_JS = """async()=>{ setMode(1); teamN=5; diff=2; launch(); await new Promise(r=>setTimeout(r,2500)); return VER; }"""
FRAMES_JS = """async(sec)=>{ const T=[]; let last=performance.now(),run=true; const f=t=>{ T.push(t-last); last=t; if(run) requestAnimationFrame(f); }; requestAnimationFrame(f);
    const end=performance.now()+sec*1000; while(performance.now()<end){ await new Promise(r=>setTimeout(r,500)); if(over){ $('res').hidden=true; launch(); } }
    run=false; const ft=T.slice(10).map(x=>Math.round(x*100)/100),s=ft.slice().sort((a,b)=>a-b),avg=s.reduce((a,b)=>a+b,0)/s.length;
    return {fps:1000/avg,p95:s[Math.floor(s.length*.95)],worst:s[s.length-1],n:s.length,ft}; }"""
# 장면 시간만 재기(판은 이미 돌고 있다)
WATCH_JS = """async(sec)=>{ const T=[]; let last=performance.now(),run=true; const f=t=>{ T.push(t-last); last=t; if(run) requestAnimationFrame(f); }; requestAnimationFrame(f);
    await new Promise(r=>setTimeout(r,sec*1000)); run=false; const ft=T.slice(5).map(x=>Math.round(x*100)/100),s=ft.slice().sort((a,b)=>a-b),avg=s.reduce((a,b)=>a+b,0)/Math.max(1,s.length);
    return {fps:s.length?1000/avg:0,p95:s[Math.floor(s.length*.95)]||0,worst:s[s.length-1]||0,n:s.length,ft}; }"""

# 지표: (열쇠, 이름, 단위, 클수록 좋은가, 최소 차이, 모아 재는가) — 관문은 5% · 최소 차이 · 같은 판끼리의 흔들림 폭을 모두 넘어야 나쁘다고 본다.
# 모아 재는 지표(pool)는 모든 번의 장면 시간(ft)을 모아 한 번에 잰다. 번마다의 값은 흔들림 폭을 잴 때 쓴다
METRICS = [
    ('menu_ms', '메뉴에 가만히 둔 동안 한 일', 'ms', False, 25, False),
    ('fight_fps', '5대5 평균 장면 수', '장/초', True, 1.0, False),
    ('fight_slow5', '5대5 느린 5% 장면 평균', 'ms', False, 3.0, 'ft'),
    ('fight_cpu', '5대5 장면 하나의 CPU 시간', 'ms', False, 1.0, False),
    ('first_fcp', '첫 방문 첫 그림', 'ms', False, 120, False),
    ('first_load', '첫 방문 다 읽힘', 'ms', False, 300, False),
    ('guest_fps', '손님 멈춤 5대5 장면 수', '장/초', True, 1.0, False),
    ('guest_cpu', '손님 멈춤 장면 하나의 CPU 시간', 'ms', False, 1.0, False),
]


def slow5(ft):
    """가장 느린 5% 장면 시간의 평균(백분위 하나보다 덜 계단진다)."""
    s = sorted(x for x in ft if isinstance(x, (int, float)))
    if not s:
        return None
    k = max(1, len(s) // 20)
    return sum(s[-k:]) / k


def pct(ft, q):
    s = sorted(x for x in ft if isinstance(x, (int, float)))
    return s[min(len(s) - 1, int(len(s) * q))] if s else None


def spread(xs):
    """같은 판끼리 잰 값의 흔들림 폭: 가장 큰 것 - 가장 작은 것(다섯 번 넘게 쟀으면 양끝을 하나씩 빼고)."""
    xs = sorted(x for x in xs if isinstance(x, (int, float)))
    if len(xs) < 2:
        return 0.0
    if len(xs) > 5:
        xs = xs[1:-1]
    return xs[-1] - xs[0]


def metrics_of(cdp):
    M = cdp.send('Performance.getMetrics')['metrics']
    return {m['name']: m['value'] for m in M}


def menu(br, base, sec):
    ctx = br.new_context(**PHONE)
    ctx.add_init_script(INIT)
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)
    pg.goto(base)
    pg.wait_for_timeout(1500)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    cdp.send('Performance.enable')
    pg.wait_for_timeout(500)
    a = metrics_of(cdp)
    pg.wait_for_timeout(int(sec * 1000))
    b = metrics_of(cdp)
    ctx.close()
    d = lambda k: (b.get(k, 0) - a.get(k, 0))
    return {'menu_ms': d('TaskDuration') * 1000, 'script_ms': d('ScriptDuration') * 1000, 'layout_ms': d('LayoutDuration') * 1000,
            'style_ms': d('RecalcStyleDuration') * 1000, 'layouts': d('LayoutCount'), 'styles': d('RecalcStyleCount')}


def fight(br, base, sec):
    ctx = br.new_context(**PHONE)
    ctx.add_init_script(INIT)
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)
    pg.goto(base)
    pg.wait_for_timeout(1500)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    cdp.send('Performance.enable')
    ver = pg.evaluate(START_JS)
    a = metrics_of(cdp)
    fr = pg.evaluate(FRAMES_JS, sec)
    b = metrics_of(cdp)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
    ctx.close()
    cpu = (b.get('TaskDuration', 0) - a.get('TaskDuration', 0)) * 1000 / max(1, fr['n'])
    return {'fight_fps': fr['fps'], 'fight_p95': fr['p95'], 'fight_worst': fr['worst'], 'fight_n': fr['n'], 'ver': ver,
            'fight_slow5': slow5(fr['ft']), 'fight_cpu': cpu, 'ft': fr['ft']}


def first(br, base):
    ctx = br.new_context(**PHONE)
    ctx.add_init_script(INIT)
    pg = ctx.new_page()
    cdp = ctx.new_cdp_session(pg)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    cdp.send('Network.enable')
    cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 60, 'downloadThroughput': 9 * 1024 * 1024 / 8, 'uploadThroughput': 2 * 1024 * 1024 / 8})
    pg.goto(base, wait_until='load', timeout=120000)
    t = pg.evaluate("""()=>{ const n=performance.getEntriesByType('navigation')[0], p=performance.getEntriesByType('paint');
        return {fcp:(p.find(x=>x.name==='first-contentful-paint')||{}).startTime||0, dcl:n.domContentLoadedEventEnd, load:n.loadEventEnd,
                kb:performance.getEntriesByType('resource').reduce((a,r)=>a+(r.transferSize||0),0)/1024}; }""")
    ok = pg.evaluate("()=>typeof CH==='object'&&typeof goPage==='function'")
    ctx.close()
    return {'first_fcp': t['fcp'], 'first_dcl': t['dcl'], 'first_load': t['load'], 'first_kb': t['kb'], 'first_ok': ok}


def mp_pair(br, base, size):
    """방장 · 손님 탭을 한 컨텍스트에 띄워 방에 들인다. (ctx, H, G)"""
    ctx = br.new_context(**size)
    ctx.add_init_script(INIT)
    H = ctx.new_page()
    H.goto(base + '?bc')
    H.wait_for_timeout(1300)
    H.evaluate("()=>{ $('n-host').click(); }")
    H.wait_for_timeout(1500)
    code = H.evaluate('()=>NET.code')
    G = ctx.new_page()
    G.goto(base + '?bc&room=' + code)
    G.wait_for_timeout(1300)
    G.evaluate("()=>$('n-join').click()")
    G.wait_for_timeout(2000)
    return ctx, H, G


def guest_pause(br, base, sec):
    ctx, H, G = mp_pair(br, base, PHONE)
    H.evaluate("async()=>{ setMode(1); teamN=5; diff=2; save(); await new Promise(r=>setTimeout(r,600)); $('start').click(); $('start').click(); }")
    for _ in range(40):
        if G.evaluate('()=>running&&NET.playing'):
            break
        G.wait_for_timeout(200)
    G.wait_for_timeout(1500)
    G.evaluate("()=>{ if($('pause').hidden) $('menu').click(); }")
    opened = G.evaluate("()=>!$('pause').hidden")
    cdp = ctx.new_cdp_session(G)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
    cdp.send('Performance.enable')
    G.wait_for_timeout(500)
    a = metrics_of(cdp)
    fr = G.evaluate(WATCH_JS, sec)
    b = metrics_of(cdp)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
    ctx.close()
    cpu = (b.get('TaskDuration', 0) - a.get('TaskDuration', 0)) * 1000 / max(1, fr['n'])
    return {'guest_fps': fr['fps'], 'guest_p95': fr['p95'], 'guest_n': fr['n'], 'guest_pause': opened, 'guest_cpu': cpu}


def messages(br, base, sec):
    ctx, H, G = mp_pair(br, base, dict(service_workers='block', viewport={'width': 1100, 'height': 760}))
    net = H.evaluate("""async(sec)=>{ setMode(1); teamN=5; diff=2; save(); await new Promise(r=>setTimeout(r,600));
        const enc=new TextEncoder(),S=[]; const s0=NET.tx.send; NET.tx.send=(pid,d)=>{ if(d&&d.t==='s') S.push(enc.encode(JSON.stringify(d)).byteLength); return s0(pid,d); };
        $('start').click(); $('start').click(); await new Promise(r=>setTimeout(r,sec*1000)); NET.tx.send=s0;
        S.sort((a,b)=>a-b); return {n:S.length,avg:S.reduce((a,b)=>a+b,0)/Math.max(1,S.length),p95:S[Math.floor(S.length*.95)]||0,max:S[S.length-1]||0}; }""", sec)
    ctx.close()
    return net


def ver_of(root):
    try:
        m = re.search(r"const VER='([^']+)'", open(os.path.join(root, 'game', 'core.js'), encoding='utf-8').read())
        return m.group(1) if m else '?'
    except OSError:
        return '?'


def med(xs):
    xs = [x for x in xs if x is not None]
    return statistics.median(xs) if xs else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--prev', nargs='?', const=PREV_DEFAULT, default='',
                    help='견줄 앞 판: 사본 폴더 또는 git:참조(값 없이 쓰면 tlib.PREV_DEFAULT: AETHER_PREV, 없으면 git:main)')
    ap.add_argument('--root', default='', help='잴 폴더(기본은 이 저장소)')
    ap.add_argument('--rounds', type=int, default=0, help='번갈아 재는 번 수(기본: --prev면 3, 아니면 1)')
    ap.add_argument('--gate', action='store_true', help='앞 판보다 확실히 나쁘면 실패(--prev와 함께). 성능.md는 쓰지 않는다')
    ap.add_argument('--quick', action='store_true', help='짧게 잰다(도구 시험용). 성능.md는 쓰지 않는다')
    ap.add_argument('--net', action='store_true', help='바깥 글꼴을 막지 않는다')
    ap.add_argument('--no-doc', action='store_true', help='docs/성능.md에 쓰지 않는다')
    ap.add_argument('--json', default='', help='기계가 읽을 결과를 쓸 파일')
    a = ap.parse_args()
    if a.gate and not a.prev:
        ap.error('--gate는 --prev와 함께 쓴다')
    root = os.path.abspath(a.root or ROOT)
    prev = ''
    if a.prev:
        prev, why = resolve_prev(a.prev)
        if prev is None:
            print(why)
            print('실패')
            sys.exit(1)
    rounds = a.rounds or (1 if a.quick else 3 if prev else 1)
    T = dict(menu=4, fight=8, guest=6, msg=8) if a.quick else dict(menu=10, fight=20, guest=15, msg=15)

    sides = [('지금', root)] + ([('앞 판', prev)] if prev else [])
    srvs = {nm: serve(r) for nm, r in sides}
    bases = {nm: srvs[nm].url for nm, _ in sides}
    R = {nm: [] for nm, _ in sides}           # 판마다 잰 것들
    with sync_playwright() as p:
        br = launch(p, **({} if a.net else {'args': NOFONT}))
        jobs = [('menu', lambda b: menu(br, b, T['menu'])), ('fight', lambda b: fight(br, b, T['fight'])),
                ('first', lambda b: first(br, b)), ('guest', lambda b: guest_pause(br, b, T['guest']))]
        for jn, fn in jobs:
            for r in range(rounds):
                order = sides if r % 2 == 0 else sides[::-1]     # 번갈아: 지금 → 앞 판, 다음 번은 앞 판 → 지금
                for nm, _ in order:
                    try:
                        got = fn(bases[nm])
                    except Exception as e:  # 한 번 실패해도 나머지는 잰다
                        got = {'error': f'{jn}: {str(e)[:200]}'}
                    got['job'] = jn
                    R[nm].append(got)
                    print('  %s %s %d번째: %s' % (nm, jn, r + 1, ', '.join('%s %s' % (k, round(v, 1) if isinstance(v, float) else v)
                                                                       for k, v in got.items() if k not in ('job', 'ft'))), flush=True)
        try:
            net = messages(br, bases['지금'], T['msg'])
        except Exception as e:
            net = {'error': str(e)[:200]}
        br.close()
    for s in srvs.values():
        s.shutdown()

    def pick(nm, k):
        return [x[k] for x in R[nm] if k in x and isinstance(x[k], (int, float))]

    def pooled(nm, src):
        return [t for x in R[nm] for t in (x.get(src) or [])]
    keys = [m[0] for m in METRICS] + ['fight_p95', 'fight_worst', 'script_ms', 'first_dcl', 'guest_p95']
    vals = {nm: {k: pick(nm, k) for k in keys} for nm, _ in sides}          # 번마다 잰 값
    medians = {nm: {k: med(v) for k, v in vals[nm].items()} for nm, _ in sides}
    for nm, _ in sides:                                                        # 모아 재는 지표는 모든 번의 장면 시간으로
        ft = pooled(nm, 'ft')
        if ft:
            medians[nm]['fight_slow5'] = slow5(ft)
            medians[nm]['fight_p95'] = pct(ft, .95)
            medians[nm]['fight_worst'] = max(ft)
    cur = medians['지금']
    ver = ver_of(root)
    lines = ['지금: %s (%s)' % (root, ver), '잰 시간: 메뉴 %d초 · 5대5 %d초 · 손님 멈춤 %d초 · 메시지 %d초 (CPU 4배 느리게%s)'
             % (T['menu'], T['fight'], T['guest'], T['msg'], '' if a.net else ' · 바깥 글꼴 막음')]
    if prev:
        lines.append('앞 판: %s (%s) · 번갈아 %d번씩 · 번마다 잰 값은 중앙값, 느린 5%%는 모든 장면을 모아' % (prev_label(prev), ver_of(prev), rounds))
        if rounds < 3:
            lines.append('주의: %d번씩만 재면 같은 코드끼리도 20%% 넘게 흔들릴 수 있고 흔들림 폭도 잴 수 없다. 관문은 3번 이상(5번이면 더 낫다) · 다른 일이 돌지 않는 기계에서 믿을 만하다' % rounds)
    bad, cmp, unsure = [], [], []
    for k, name, unit, up, floor, pool in METRICS:
        c = cur.get(k)
        if c is None:
            lines.append('%s: 재지 못했다' % name)
            continue
        if not prev:
            lines.append('%s: %.1f%s' % (name, c, unit))
            continue
        b = medians['앞 판'].get(k)
        if b is None:
            lines.append('%s: 지금 %.1f%s · 앞 판 재지 못함' % (name, c, unit))
            continue
        worse = (b - c) if up else (c - b)               # 나빠진 양(양수면 나쁨)
        pc = worse / b * 100 if b else 0
        nv, pv = vals['지금'][k], vals['앞 판'][k]
        sp = max(spread(nv), spread(pv))                  # 같은 판끼리 잰 값의 흔들림 폭
        sp_pc = sp / b * 100 if b else 0
        # 세 번 넘게 쟀고 지금 판의 번마다 값이 모두 앞 판의 모든 값보다 나쁘면(갈라짐) 흔들림 폭 안이어도 나쁘다고 본다
        # (한쪽에 튄 값 하나가 폭을 크게 만들어 뚜렷한 회귀를 덮지 않게. 같은 판끼리 우연히 갈라질 확률은 세 번이면 1/20)
        sep = len(nv) >= 3 and len(pv) >= 3 and ((max(nv) < min(pv)) if up else (min(nv) > max(pv)))
        over = worse > floor and pc > 5
        is_bad = over and (worse > sp or sep)
        shaky = over and not is_bad                       # 5%는 넘었지만 흔들림 안이다
        cmp.append({'key': k, 'name': name, 'now': c, 'prev': b, 'worse_pct': pc, 'spread': sp, 'spread_pct': sp_pc, 'sep': sep, 'bad': is_bad, 'shaky': shaky,
                    'now_all': vals['지금'][k], 'prev_all': vals['앞 판'][k]})
        tail = ''
        if is_bad and (len(nv) < 2 or len(pv) < 2):
            tail = ' ← 5%와 최소 차이를 넘었다(한 번씩만 재어 흔들림을 모른다 · 관문은 --rounds 3 이상)'
        elif is_bad:
            tail = (' ← 나쁨(5%% · 최소 차이 · 흔들림 ±%.1f%%를 모두 넘었다)' % sp_pc) if worse > sp else \
                   ' ← 나쁨(5% · 최소 차이를 넘었고, 번마다 잰 값이 모두 앞 판보다 나쁘다)'
        elif shaky:
            tail = ' ← 흔들려 가리지 못함(같은 판끼리 %.1f%% 흔들린다 · 더 재어 본다)' % sp_pc
        lines.append('%s: 지금 %.1f%s · 앞 판 %.1f%s · %s %.1f%% · 흔들림 %.1f%%%s' % (name, c, unit, b, unit, '나빠짐' if worse > 0 else '좋아짐', abs(pc), sp_pc, tail))
        if is_bad:
            bad.append(name)
        if shaky:
            unsure.append(name)
    if 'error' in net:
        lines.append('메시지: 재지 못했다 · ' + net['error'])
    else:
        lines.append('메시지: 평균 %d · 95%% %d · 최대 %d 바이트 (한도 16,300)' % (round(net['avg']), net['p95'], net['max']))
    errs = [x['error'] for nm, _ in sides for x in R[nm] if 'error' in x]
    if errs:
        lines.append('재다가 멈춘 것: ' + ' / '.join(errs[:6]))
    if unsure:
        lines.append('흔들려 가리지 못한 지표: %s — 다른 일이 돌지 않는 기계에서 --rounds 5로 다시 잰다' % ', '.join(unsure))
    fail = []
    if 'error' in net:
        fail.append('함께 하기 메시지를 재지 못했다')
    elif net['max'] >= 16300:
        fail.append('한도를 넘은 메시지가 있다')
    if a.gate and bad:
        fail.append('앞 판보다 확실히 나쁜 지표(5% · 최소 차이 · 흔들림 폭을 모두 넘음): ' + ', '.join(bad))
    if a.gate and errs:
        fail.append('재지 못한 것이 있다')
    if fail:
        lines.append('')
        lines += ['실패 까닭: ' + x for x in fail]

    if not (a.quick or a.no_doc or a.gate) and cur.get('fight_fps') is not None and 'error' not in net:
        line = '| %s | %s | %.0f | %.0fms | %.0fms | %d | %d | %d |' % (datetime.date.today().isoformat(), ver, cur['fight_fps'], cur['fight_p95'],
                                                                     cur['fight_worst'], round(net['avg']), net['p95'], net['max'])
        path = os.path.join(ROOT, 'docs', '성능.md')
        head = ['# 성능 기록', '', '`python tools/perf.py`로 한 줄씩 더한다. 프레임은 CPU를 4배 느리게 한 휴대폰 크기 화면의 5대5(20초), 메시지는 함께 하기 5대5(15초)의 화면 상태 크기(바이트)다. 메시지 한도는 16,300바이트.', '',
                '| 날짜 | 판 | 평균 장면 수 | 느린 5% 장면 | 가장 느린 장면 | 메시지 평균 | 메시지 95% | 메시지 최대 |', '|---|---|---|---|---|---|---|---|']
        old = []
        if os.path.exists(path):
            with open(path, encoding='utf-8') as f:
                old = [x for x in f.read().split('\n') if x.startswith('| 20')]
        key = '| %s | %s |' % (datetime.date.today().isoformat(), ver)
        old = [x for x in old if not x.startswith(key)]            # 같은 날 · 같은 판 줄은 바꿔 쓴다
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w', encoding='utf-8') as f:
            f.write('\n'.join(head + [line] + old[:29]) + '\n')
        lines.append('docs/성능.md에 한 줄을 썼다(같은 날 · 같은 판 줄은 바꿨다): ' + line)
    data = {'root': root, 'prev': prev_label(prev) if prev else '', 'rounds': rounds, 'quick': a.quick, 'net': a.net, 'medians': medians, 'compare': cmp,
            'messages': net, 'runs': R, 'gate': a.gate, 'bad': bad, 'unsure': unsure}
    sys.exit(report('perf', not fail, lines, a.json, data))


if __name__ == '__main__':
    main()
