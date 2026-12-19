"""잔열 흐름 점검(janyeol_flow): 이야기의 모든 장면을 진짜 화면으로 열어 본다(브라우저 · 약 1분).

장면마다(장 표 JY.CH의 c장 s장면 · 카드 장면은 건너뛴다):
  UI.jy.dev.goto(c,s) → 자동 조작(dev.auto(1)) → 정해진 시간 동안 돌린다(컷신은 Enter로 넘긴다)
본다:
  error      스크립트 오류(pageerror · console error) · 「문제가 생겼다」 카드
  sprite     도트 표에 없는 그림 이름을 불렀다(회색 네모로 대신 그려진다)
  draw       그리기 한 장이 상한(--draw-ms, 기본 12ms)을 넘었다(평균)
  stall      장면에 들어간 뒤 한 장이 --stall-ms(기본 400ms)보다 오래 걸렸다
  esc        장면 · 전투 · 컷 중 Esc가 창을 닫았거나 일시정지가 열리지 않았다(닫기는 「나가기」 확인에서만)
  interp     장면(scene) 방식에서 걸음 사이 메우기(al)가 한 번도 0~1 사이가 아니었다
  save       닫았다 다시 열면 이어하기 자리가 그 장면이 아니다
  stuck      --full: 처음부터 끝까지 자동으로 갈 때 제목으로 돌아오지 못했다

쓰는 법(저장소 맨 위에서):
  python3 tools/janyeol_flow.py --quick       # 장면마다 2초 · PC 1280×800 키보드(관문 기본)
  python3 tools/janyeol_flow.py --touch       # 휴대폰 가로 844×390 터치로
  python3 tools/janyeol_flow.py --full        # 위에 더해 서장 → 크레디트를 자동으로 끝까지(몇 분)
  --only 4.7,5.2  장면만 · --shots 폴더에 장면마다 그림(shots/janyeol_flow/)
"""
import argparse, json, os, sys, time

TOOLS = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TOOLS)
from tlib import ROOT, OPEN_STORE, OUTSIDE_RX, serve  # noqa: E402

STORE = dict(OPEN_STORE, aetherName='시험', aetherJanyeol={'ok': 1, 'seen': 1}, aetherUiDev={'jy': 1})
INIT = """(()=>{ try{ if(!sessionStorage.getItem('__jy')){ sessionStorage.setItem('__jy','1'); localStorage.clear();
  const S=%s; for(const k in S) localStorage.setItem(k,typeof S[k]==='string'?S[k]:JSON.stringify(S[k])); } }catch(e){} })();""" % json.dumps(STORE, ensure_ascii=False)

# 그림 이름 누락 · 걸음 사이 메우기 · 가장 긴 한 장을 잰다(개발 훅만 쓴다)
PROBE = r"""(()=>{ if(window.__jf) return; const W=window.__jf={miss:{},al:0,alMid:0,maxGap:0,last:0,draw:[]};
  const D=UI.jySpr; if(D&&D.S){ const S0=D.S; D.S=new Proxy(S0,{get(t,k){ const v=t[k]; if(v===undefined&&typeof k==='string'&&!/^(then|toJSON|constructor)$/.test(k)) W.miss[k]=(W.miss[k]|0)+1; return v; }}); }
  UI.jy.dev.onDraw((X,c)=>{ const t=performance.now(); if(W.last) W.maxGap=Math.max(W.maxGap,t-W.last); W.last=t; if(c&&typeof c.al==='number'){ W.al++; if(c.al>0.001&&c.al<0.999) W.alMid++; } });
})()"""


def scenes():
    import subprocess
    js = r"""const fs=require('fs');global.window=global;eval(fs.readFileSync('game/janyeol.js','utf8'));
for(const f of ['janyeol-data','janyeol-d0','janyeol-d2','janyeol-d4','janyeol-d5','janyeol-d6','janyeol-story']) eval(fs.readFileSync('game/'+f+'.js','utf8'));
console.log(JSON.stringify(JY.CH.map(c=>c.sc.map(s=>[s.k,s.id||s.key||s.boss||'']))));"""
    out = subprocess.run(['node', '-e', js], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--quick', action='store_true')
    ap.add_argument('--full', action='store_true')
    ap.add_argument('--touch', action='store_true')
    ap.add_argument('--only', default='')
    ap.add_argument('--secs', type=float, default=0)
    ap.add_argument('--draw-ms', type=float, default=12)
    ap.add_argument('--stall-ms', type=float, default=400)
    ap.add_argument('--shots', action='store_true')
    a = ap.parse_args()
    secs = a.secs or (1.2 if a.quick else 2.0)
    W, H, touch = (844, 390, True) if a.touch else (1280, 800, False)
    out = os.path.join(ROOT, 'shots', 'janyeol_flow')
    if a.shots:
        os.makedirs(out, exist_ok=True)
    only = set(x for x in a.only.split(',') if x)
    CH = scenes()
    probs = []
    srv = serve()
    from playwright.sync_api import sync_playwright
    t0 = time.time()
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-proxy-server'])
        ctx = br.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1, has_touch=touch, is_mobile=touch,
                             locale='ko-KR', service_workers='block')
        ctx.route(OUTSIDE_RX, lambda r: r.abort())
        ctx.add_init_script(INIT)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)[:240]))
        pg.on('console', lambda m: errs.append('console: ' + m.text[:240]) if m.type == 'error' and 'Failed to load' not in m.text and 'favicon' not in m.text else None)
        pg.goto(srv.url, wait_until='load')
        pg.wait_for_function("typeof UI!=='undefined'&&UI.jy&&UI.jy.dev&&typeof goPage==='function'", timeout=30000)
        pg.wait_for_timeout(500)
        pg.evaluate("UI.jy.open()")
        pg.wait_for_timeout(300)
        pg.evaluate(PROBE)
        n = 0
        for c, row in enumerate(CH):
            for s, (k, id_) in enumerate(row):
                tag = '%d.%d' % (c, s)
                if only and tag not in only:
                    continue
                if k == 'card':
                    continue
                n += 1
                e0 = len(errs)
                pg.evaluate("(()=>{ const W=window.__jf; W.al=0; W.alMid=0; W.maxGap=0; W.last=0; })()")
                pg.evaluate("UI.jy.dev.auto(1)")
                pg.evaluate("([c,s])=>UI.jy.dev.goto(c,s)", [c, s])
                t = 0.0
                seenMode = set()
                draws = []
                while t < secs:
                    pg.wait_for_timeout(150)
                    t += .15
                    P = pg.evaluate("UI.jy.peek()")
                    seenMode.add(P['mode'])
                    if P.get('card') == 'err':
                        probs.append('error %s %s/%s: 문제가 생겼다 카드' % (tag, k, id_))
                        break
                    if P['mode'] == 'cut' and t > .6:
                        pg.keyboard.press('Enter')
                    if P['perf']['draw']:
                        draws.append(P['perf']['draw'])
                    if P['mode'] == 'title' or (P.get('at') and (P['at']['c'], P['at']['s']) != (c, s) and t > .5):
                        break
                W2 = pg.evaluate("window.__jf")
                if a.shots:
                    pg.screenshot(path=os.path.join(out, '%s-%s.png' % (tag, k)))
                # Esc: 창이 닫히면 안 된다 · 판 중이면 일시정지가 열린다
                P = pg.evaluate("UI.jy.peek()")
                if P['mode'] in ('scene', 'fight', 'cut', 'cho', 'credits') and not P['card']:
                    pg.keyboard.press('Escape')
                    pg.wait_for_timeout(120)
                    Q = pg.evaluate("({open:UI.jy.isOpen(),p:UI.jy.peek()})")
                    if not Q['open']:
                        probs.append('esc %s %s/%s: Esc가 잔열을 닫았다' % (tag, k, id_))
                        pg.evaluate("UI.jy.open()")
                    elif Q['p']['mode'] != 'cut' and Q['p']['card'] != 'pause':
                        probs.append('esc %s %s/%s: Esc 뒤 일시정지가 아니다(card=%s)' % (tag, k, id_, Q['p']['card']))
                    if Q['open'] and Q['p']['card'] == 'pause':
                        pg.keyboard.press('Escape')
                        pg.wait_for_timeout(80)
                for e in errs[e0:]:
                    probs.append('error %s %s/%s: %s' % (tag, k, id_, e))
                if draws and sum(draws) / len(draws) > a.draw_ms:
                    probs.append('draw %s %s/%s: 평균 %.1fms' % (tag, k, id_, sum(draws) / len(draws)))
                if W2['maxGap'] > a.stall_ms:
                    probs.append('stall %s %s/%s: 한 장 %.0fms' % (tag, k, id_, W2['maxGap']))
                if k in ('field', 'scab', 'word', 'final') and 'scene' in seenMode and W2['alMid'] == 0 and W2['al'] > 30:
                    probs.append('interp %s %s/%s: 걸음 사이 메우기가 꺼져 있다' % (tag, k, id_))
                print('  %-5s %-7s %-14s %s' % (tag, k, id_[:14], ' '.join(sorted(seenMode))), flush=True)
        miss = pg.evaluate("window.__jf.miss")
        for k2, v in miss.items():
            probs.append('sprite %s ×%d' % (k2, v))
        # 크레디트 밝기: 종장 끝 컷(f_end)에서 자연스럽게 넘어간 크레디트의 첫 몇 초가 검은 화면이 아니다(종장 fade가 남던 버그)
        if not only or '7.7' in only:
            fe = pg.evaluate("JY.CH[7].sc.findIndex(x=>x.k==='cut'&&(x.id==='f_end'||x.key==='f_end'))")
            if fe >= 0:
                pg.evaluate("UI.jy.dev.auto(0)")
                pg.evaluate("([c,s])=>UI.jy.dev.goto(c,s)", [7, fe])
                t = 0.0
                while t < 40:
                    pg.wait_for_timeout(200)
                    t += .2
                    P = pg.evaluate("UI.jy.peek()")
                    if P['mode'] == 'credits' or (P.get('at') and P['at'].get('k') == 'credits'):
                        break
                    if P['mode'] == 'cut':
                        pg.keyboard.press('Enter')
                if not (P['mode'] == 'credits' or (P.get('at') and P['at'].get('k') == 'credits')):
                    probs.append('credits 종장 끝 컷에서 크레디트로 넘어가지 않았다(%s)' % P['mode'])
                else:
                    lum = []
                    for _ in range(5):
                        pg.wait_for_timeout(700)
                        lum.append(pg.evaluate("""(()=>{ const c=document.getElementById('jy-cv'); const g=c.getContext('2d'); const d=g.getImageData(0,0,c.width,c.height).data; let s=0; for(let i=0;i<d.length;i+=16) s+=d[i]+d[i+1]+d[i+2]; return s/(d.length/16)/3; })()"""))
                    if sum(lum) / len(lum) < 2:
                        probs.append('credits 크레디트 첫 몇 초가 검은 화면이다(평균 밝기 %.2f)' % (sum(lum) / len(lum)))
                    print('  크레디트 밝기 %s' % ' '.join('%.1f' % x for x in lum), flush=True)
        # 저장 왕복: 4장 도른 앞에서 닫고 다시 열면 이어하기가 4장이다
        pg.evaluate("UI.jy.dev.auto(0)")
        pg.evaluate("UI.jy.dev.goto(4,Math.max(0,JY.CH[4].sc.findIndex(x=>x.boss==='dorn')))")
        pg.wait_for_timeout(400)
        pg.evaluate("UI.jy.close()")
        pg.wait_for_timeout(200)
        pg.evaluate("UI.jy.open()")
        pg.wait_for_timeout(300)
        cont = pg.evaluate("(()=>{ const b=document.querySelector('#jy-card [data-jy=\"cont\"]'); return b?b.textContent:''; })()")
        if '4장' not in cont:
            probs.append('save 4장 도른 앞에서 닫았다 열었는데 이어하기가 %r' % cont)
        # 처음부터는 확인을 거친다
        b = pg.query_selector('#jy-card [data-jy="newc"]')
        if not b:
            probs.append('save 이어하기가 있을 때 「처음부터」 확인이 없다')
        if a.full:
            pg.evaluate("UI.jy.close()")
            pg.evaluate("localStorage.setItem('aetherJanyeol',JSON.stringify({ok:1}))")
            pg.evaluate("UI.jy.open()")
            pg.wait_for_timeout(300)
            pg.evaluate("UI.jy.dev.auto(1)")
            pg.click('#jyv [data-jy="start"]')
            t = 0
            last = None
            ok = False
            while t < 900:
                pg.wait_for_timeout(200)
                t += .2
                P = pg.evaluate("UI.jy.peek()")
                key = json.dumps(P.get('at')) + P['mode']
                if key != last:
                    last = key
                    print('  %6.1fs %s %s' % (t, P['mode'], P.get('at')), flush=True)
                if P['mode'] == 'cut':
                    pg.keyboard.press('Enter')
                if P.get('card') in ('scard', 'todo', 'down', 'err'):
                    if P.get('card') == 'err':
                        probs.append('error 전체 흐름: 문제가 생겼다 카드 %s' % P.get('at'))
                    pg.click('#jyv [data-main]')
                if P['mode'] == 'title' and t > 3:
                    ok = True
                    break
            if not ok:
                probs.append('stuck 전체 흐름이 %s에서 끝나지 않았다' % last)
        br.close()
    srv.shutdown()
    dt = time.time() - t0
    for x in probs:
        print('  문제:', x)
    print('잔열 흐름 점검 %s · 장면 %d · %d초 · 문제 %d' % ('통과' if not probs else '실패', n, round(dt), len(probs)))
    sys.exit(1 if probs else 0)


if __name__ == '__main__':
    main()
