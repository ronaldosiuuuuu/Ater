"""잔열 화면 크기 점검(janyeol_shots): 여러 화면 크기 · 기기에서 「잔열」을 처음부터 끝까지 한 번씩 해 보고,
걸음마다 찍은 그림과 문제 목록을 shots/janyeol/에 남긴다(shots/는 올리지 않는다).

한 판의 걸음: 제목 → 컷신 → 이벨의 부탁 → 전투(자동 봇) → 말하기 선택 → 일시정지 → 잔열 1단계 → (쓰러짐) → 끝 카드 → 장마다 놀이 장면 하나(ch<장>-<종류>).
걸음마다 잰다:
  small         누르는 곳이 44px보다 작다          offscreen   버튼이 화면 밖으로 나갔다
  xoverflow     글이 칸 밖으로 넘친다              outside     글 칸이 화면 밖으로 나갔다
  tinyfont      12px보다 작은 글                  card-scrolls 카드가 화면보다 길어 스크롤된다
  covers-action HUD · 버튼 · 선택지가 인물 띠를 가린다   page-scroll 문서 전체가 스크롤된다
  nonint-scale  그림 버퍼 한 점이 기기 픽셀의 정수 배가 아니다(2배 이상일 때만)   fps-low     전투 중 장면 수가 --fps-min보다 낮다
  error         스크립트 오류                      missing     끝 카드까지 가지 못했다
알려진 문제는 tools/janyeol_known.json(설정 이름 → 문제 열쇠 목록, fnmatch 꼴). 새 문제가 있을 때만 실패한다.

쓰는 법(저장소 맨 위에서):
  python3 tools/janyeol_shots.py              # 전체 표(24가지) · 4개씩 나란히
  python3 tools/janyeol_shots.py --quick      # 다섯 가지(p360 · p390n · l844n · k1366 · d1920) · 관문 --full이 돈다
  python3 tools/janyeol_shots.py --only p320,l740
  python3 tools/janyeol_shots.py --dev        # 개발 도구(조율 · 판정 · 성능)를 켠 그림도 찍는다
  python3 tools/janyeol_shots.py --update     # 지금 문제를 알려진 문제로 적는다(고친 뒤 줄일 때 · 늘릴 때는 까닭을 적는다)
  -j N 나란히 돌릴 수(기본 4 · --quick 3) · --fps-min 장면 수 기준(기본 30) · --out 그림 폴더
"""
import argparse, fnmatch, json, os, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

TOOLS = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TOOLS)
from tlib import ROOT, OPEN_STORE, OUTSIDE_RX, serve, report  # noqa: E402

KNOWN = os.path.join(TOOLS, 'janyeol_known.json')
OUT0 = os.path.join(ROOT, 'shots', 'janyeol')
STEPS = ['1title', '2cut', '3plea', '4fight', '5choice', '6pause', '7hot', '8down', '9end']

# 이름 · 폭 · 높이 · 기기 배율 · 터치 · 안전 영역(노치)
MATRIX = [
    ('p320', 320, 568, 2, 1, 0), ('p360', 360, 740, 3, 1, 0), ('p390n', 390, 844, 3, 1, 1), ('p390m', 390, 844, 1, 0, 0),
    ('p430n', 430, 932, 3, 1, 1), ('l740', 740, 360, 2, 1, 0), ('l844n', 844, 390, 3, 1, 1), ('l844bars', 844, 340, 3, 1, 0),
    ('l932n', 932, 430, 3, 1, 1), ('t768', 768, 1024, 2, 1, 0), ('t820', 820, 1180, 2, 1, 0), ('t1024', 1024, 768, 2, 1, 0),
    ('k1280', 1280, 720, 1, 0, 0), ('k1366', 1366, 768, 1, 0, 0), ('k1366t', 1366, 768, 1, 1, 0), ('k1440', 1440, 900, 2, 0, 0),
    ('d1920', 1920, 1080, 1, 0, 0), ('d1920x2', 1920, 1080, 2, 0, 0), ('d2560', 2560, 1440, 1, 0, 0), ('u3440', 3440, 1440, 1, 0, 0),
    ('z125', 1093, 614, 1.25, 0, 0), ('z150', 1280, 720, 1.5, 0, 0), ('z150b', 911, 512, 1.5, 0, 0), ('l667', 667, 375, 2, 1, 0)]
QUICK = ['p360', 'p390n', 'l844n', 'k1366', 'd1920']

STORE = dict(OPEN_STORE, aetherName='시험', aetherJanyeol={'ok': 1})
INIT = """(()=>{ try{ if(!sessionStorage.getItem('__jy')){ sessionStorage.setItem('__jy','1'); localStorage.clear();
  const S=%s; for(const k in S) localStorage.setItem(k,typeof S[k]==='string'?S[k]:JSON.stringify(S[k])); %s } }catch(e){} })();"""
DEV_ON = "localStorage.setItem('aetherUiDev',JSON.stringify({jy:1}));"

# 자동 봇: 화살이 오면 구르고 · 말하기가 열리면 말을 걸고 · 붙어서 벤다. 컷신은 Enter로 넘긴다
BOT = r"""
(()=>{ if(window.__jyb) clearInterval(window.__jyb); const K=(t,c)=>document.dispatchEvent(new KeyboardEvent(t,{code:c,key:c,bubbles:true}));
  let held=''; const hold=c=>{ if(held===c) return; if(held) K('keyup',held); held=c; if(c) K('keydown',c); };
  let cd=0;
  window.__jyb=setInterval(()=>{ try{ if(window.__stop){ hold(''); return; } const N=JY.N,P=UI.jy.peek();
    if(P.mode==='cut'){ if((cd++)%3===0) K('keydown','Enter'); hold(''); return; }
    if(P.mode==='cho'){ hold(''); if(window.__pick){ const o=P.choice||[0]; const k=Math.max(0,o.indexOf(0)); K('keydown','Digit'+(k+1)); } return; }
    if(P.mode!=='fight'||!P.G||P.paused){ hold(''); return; } const g=P.G,d=g.yx>=g.ux?1:-1,ad=Math.abs(g.yx-g.ux),reach=(N.u.atk&&N.u.atk.reach)||44;
    for(const a of g.arrows||[]){ const ax=Array.isArray(a)?a[0]:a.x,dd=Array.isArray(a)?a[1]:a.d,ps=Array.isArray(a)?a[2]:a.passed; if(ps) continue; const dist=(g.ux-ax)*dd; if(dist>8&&dist<34){ hold(d>0?'ArrowRight':'ArrowLeft'); K('keydown','Space'); return; } }
    if(g.talkOk){ hold(''); K('keydown','KeyE'); return; }
    if(g.thinkTalk){ K('keydown','KeyE'); }
    if(g.yst==='draw'&&ad<reach+30){ hold(''); return; }
    if(ad>reach-10){ hold(d>0?'ArrowRight':'ArrowLeft'); } else { hold(''); K('keydown','KeyJ'); }
  }catch(e){} },30); })();
"""

MEASURE = r"""
(()=>{ const W=innerWidth,H=innerHeight,out={W,H,dpr:devicePixelRatio,issues:[]}; const I=s=>out.issues.push(s);
  const v=document.getElementById('jy-view'); if(!v){ I('missing:jy-view'); return out; }
  const r=v.getBoundingClientRect(),u=parseFloat(v.style.getPropertyValue('--u'))||0;
  out.view=[Math.round(r.left),Math.round(r.top),Math.round(r.width),Math.round(r.height)]; out.u=u; out.dev=+(u*devicePixelRatio/2).toFixed(3);   /* 그림 버퍼는 월드 칸의 2배(640×360 급): 버퍼 한 점 = 기기 픽셀 dev개 */
  out.VW=u?Math.round(r.width/u):0; out.int=!!u&&Math.abs(out.dev-Math.round(out.dev))<0.02; if(u&&!out.int&&out.dev>=2) I('nonint-scale '+out.dev);   /* 2배 밑(가로 휴대폰)은 화면에 꼭 맞는 소수 배가 규칙이다 */
  const vis=el=>{ if(!el) return false; if(el.closest('[hidden]')) return false; const cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0) return false; const b=el.getBoundingClientRect(); return b.width>0&&b.height>0; };
  const nm=el=>el.id||el.dataset.jy||el.dataset.jyb||el.dataset.jyd||(typeof el.className==='string'?el.className.split(' ')[0]:'')||el.tagName;
  for(const b of document.querySelectorAll('#jyv button,#jyv input')){ if(!vis(b)||b.closest('#jy-dev')) continue; const q=b.getBoundingClientRect();
    if(q.width<44||q.height<44) I('small:'+nm(b)+' '+Math.round(q.width)+'x'+Math.round(q.height));
    if(q.right>W+1||q.bottom>H+1||q.left<-1||q.top<-1) I('offscreen:'+nm(b)); }
  for(const el of document.querySelectorAll('#jyv p,#jyv h1,#jyv h2,#jyv .jy-hud,#jyv .jy-body span,#jyv .jy-tc,#jyv .jy-cho,#jyv .jy-sub,#jyv .jy-hint,#jyv .jy-line')){ if(!vis(el)||el.closest('#jy-dev')) continue;
    if(el.scrollWidth>el.clientWidth+2&&getComputedStyle(el).overflowX!=='visible') I('xoverflow:'+nm(el));
    const q=el.getBoundingClientRect(); if(q.right>W+1||q.left<-1||q.bottom>H+1) I('outside:'+nm(el)+' '+[q.left,q.top,q.right,q.bottom].map(Math.round));
    const cs=getComputedStyle(el); if(parseFloat(cs.fontSize)<12) I('tinyfont:'+nm(el)+' '+cs.fontSize); }
  const card=document.getElementById('jy-card'); if(vis(card)&&card.scrollHeight>card.clientHeight+2) I('card-scrolls '+card.scrollHeight+'>'+card.clientHeight);
  const FL=JY.N.floor, band=[r.top+(FL-46)*u, r.top+FL*u], P=UI.jy.peek(); out.mode=P.mode;
  let xs=null; if(P.G&&u){ const cam=Math.max(0,Math.min(JY.N.W-out.VW,(P.G.ux+P.G.yx)/2-out.VW/2)); xs=[P.G.ux,P.G.yx].map(x=>r.left+(x-cam)*u); out.chars=xs.map(Math.round); }
  for(const id of ['jy-hud','jy-hint','jy-line','jy-bub','jy-tp','jy-pad','jy-cho','jy-sub','jy-think']){ const el=document.getElementById(id); if(!vis(el)) continue;
    const kids=id==='jy-pad'?[...el.querySelectorAll('button')].filter(vis):[el];
    for(const k of kids){ const q=k.getBoundingClientRect(); const yo=Math.min(q.bottom,band[1])-Math.max(q.top,band[0]); if(yo<=4) continue;
      const hit=xs?xs.filter(x=>x>q.left-12&&x<q.right+12).length:0; if(hit||id==='jy-cho'||id==='jy-sub') I('covers-action:'+id+(id==='jy-pad'?'/'+nm(k):'')+(hit?' (on char)':' (band)')); } }
  if(document.documentElement.scrollWidth>W+1||document.documentElement.scrollHeight>H+1) I('page-scroll');
  try{ const pf=P.perf; if(pf) out.perf=pf; }catch(e){}
  return out; })()
"""

FPS = r"""
new Promise(res=>{ let n=0,t0=performance.now(),dts=[],l=t0; const f=t=>{ n++; dts.push(t-l); l=t; if(t-t0<2000) requestAnimationFrame(f); else { dts.sort((a,b)=>a-b); res({fps:+(n*1000/(t-t0)).toFixed(1),p95:+dts[Math.floor(dts.length*.95)].toFixed(1)}); } }; requestAnimationFrame(f); })
"""


def key_of(s):
    """문제 글 → 알려진 문제와 견줄 열쇠(크기 · 좌표 숫자는 뺀다). 'small:jy-pzb 40x40' → 'small:jy-pzb'"""
    s = re.sub(r'\s+[\d.xp>,\-\s]+$', '', s)
    s = re.sub(r'\s\((on char|band)\)$', '', s)
    return s.strip()


def run_one(cfg, base, out, fps_min, dev, timeout_s=220):
    from playwright.sync_api import sync_playwright
    name, W, H, dsf, touch, safe = cfg
    res = {'name': name, 'W': W, 'H': H, 'dsf': dsf, 'touch': bool(touch), 'safe': bool(safe), 'states': {}, 'errors': [], 'shots': []}
    t0 = time.time()
    with sync_playwright() as p:
        br = p.chromium.launch(args=['--no-proxy-server'])
        try:
            ctx = br.new_context(viewport={'width': W, 'height': H}, device_scale_factor=dsf, has_touch=bool(touch), is_mobile=bool(touch),
                                 locale='ko-KR', timezone_id='Asia/Seoul', service_workers='block')
            ctx.route(OUTSIDE_RX, lambda r: r.abort())
            ctx.add_init_script(INIT % (json.dumps(STORE, ensure_ascii=False), DEV_ON if dev else ''))
            pg = ctx.new_page()
            pg.on('pageerror', lambda e: res['errors'].append(str(e)[:240]))
            if safe:
                s = ctx.new_cdp_session(pg)
                port = H > W
                try:
                    s.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 47 if port else 0, 'bottom': 34 if port else 21,
                                                                               'left': 0 if port else 47, 'right': 0 if port else 47}})
                except Exception as e:
                    res['note'] = 'safe-area 흉내 실패: %s' % e
            pg.goto(base, wait_until='load')
            pg.wait_for_function("typeof UI!=='undefined'&&UI.jy&&typeof goPage==='function'", timeout=30000)
            pg.wait_for_timeout(800)
            pg.evaluate("UI.jy.open()")
            pg.wait_for_timeout(700)

            def snap(st):
                f = os.path.join(out, f'{name}-{st}.png')
                pg.screenshot(path=f)
                res['shots'].append(f)
                res['states'][st] = pg.evaluate(MEASURE)

            snap('1title')
            if touch and H > W:
                # 휴대폰 세로: 잔열은 가로로만 한다 → 「가로로 돌려 주세요」 안내판이 덮여 있어야 한다(그 아래는 하지 않는다)
                if not pg.evaluate("(()=>{ const r=document.getElementById('jy-rot'); return !!(r&&!r.hidden&&r.getBoundingClientRect().height>=innerHeight-2); })()"):
                    res['errors'].append('세로 안내판이 보이지 않는다')
                res['keys'] = ['error'] if res['errors'] else []
                res['rot'] = True
                return res
            # 이야기 안에서 연다: 3장 이벨의 부탁(intro plea~ember) → 3장 끝 → 4장 → 요르(story:1) → 끝 컷신(win)
            Y = pg.evaluate("(()=>{ const C=JY.CH; for(let c=0;c<C.length;c++){ const s=C[c].sc.findIndex(x=>x.k==='cut'&&x.key==='intro'&&x.from==='plea'); if(s>=0) return [c,s]; } return null; })()")
            if Y:
                pg.evaluate("UI.jy.dev.goto(%d,%d)" % (Y[0], Y[1]))
            else:
                pg.click('#jyv [data-jy="start"]')
            pg.wait_for_timeout(1600)
            for _ in range(3):
                pg.keyboard.press('Enter'); pg.wait_for_timeout(100); pg.keyboard.press('Enter'); pg.wait_for_timeout(500)
            snap('2cut')
            for _ in range(160):
                P = pg.evaluate("UI.jy.peek()")
                if P.get('mode') not in ('cut', 'ccard', 'scene', 'card') or (P.get('at') or {}).get('k') == 'fight':
                    break
                if P.get('card') in ('scard', 'todo'):
                    pg.click('#jyv [data-main]'); pg.wait_for_timeout(200); continue
                who = pg.evaluate("(document.querySelector('#jy-sub b')||{}).textContent||''")
                if who == '이벨' and '3plea' not in res['states']:
                    pg.wait_for_timeout(900); snap('3plea')
                pg.keyboard.press('Enter'); pg.wait_for_timeout(60); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
            pg.evaluate("window.__pick=0")
            pg.evaluate(BOT)
            t = 0; seen = set()
            while t < timeout_s:
                pg.wait_for_timeout(400); t += .4
                P = pg.evaluate('UI.jy.peek()'); k = P.get('mode'); g = P.get('G') or {}
                if k == 'fight' and 'f' not in seen and g.get('t', 0) > 4:
                    seen.add('f'); snap('4fight'); res['fps_fight'] = pg.evaluate(FPS)
                    if dev:
                        for key in ('F3', 'F4', 'F2'):
                            pg.keyboard.press(key); pg.wait_for_timeout(150)
                        pg.wait_for_timeout(500); f = os.path.join(out, f'{name}-dev.png'); pg.screenshot(path=f); res['shots'].append(f)
                        res['dev'] = pg.evaluate("UI.jyDev?UI.jyDev.state():null")
                        for key in ('F2', 'F4', 'F3'):
                            pg.keyboard.press(key); pg.wait_for_timeout(100)
                    pg.evaluate("window.__stop=1"); pg.keyboard.press('KeyP'); pg.wait_for_timeout(400); snap('6pause')
                    pg.keyboard.press('KeyP'); pg.wait_for_timeout(200); pg.evaluate("window.__stop=0")
                if k == 'fight' and 'h' not in seen and g.get('stage', 0) >= 1 and g.get('knot'):
                    seen.add('h'); snap('7hot')
                if k == 'cho' and 'c' not in seen:
                    seen.add('c'); pg.wait_for_timeout(300); snap('5choice'); pg.evaluate("window.__pick=1")
                if k == 'down' and pg.locator('#jy-card').is_visible():
                    res['downs'] = res.get('downs', 0) + 1
                    if 'd' not in seen:
                        seen.add('d'); snap('8down')
                    pg.click('#jyv [data-jy="retry"]')
                at = P.get('at') or {}
                if (k == 'end' and pg.locator('#jy-card').is_visible()) or (k == 'cut' and at.get('k') == 'cut' and at.get('id') == 'win' and 'w' not in seen):
                    seen.add('w'); pg.wait_for_timeout(1500); snap('9end'); res['end_t'] = g.get('t'); break
            res['fps_idle'] = pg.evaluate(FPS)
            res['t'] = round(t, 1)
            # 장마다 한 장면씩(놀이 장면 · 전투): 이야기 전체가 이 화면 크기에서 괜찮은지(Q-14)
            pg.evaluate("window.__stop=1")
            CHS = pg.evaluate("JY.CH.map((C,c)=>{ const s=C.sc.findIndex(x=>x.k!=='cut'&&x.k!=='card'&&x.k!=='credits'); return s>=0?[c,s,C.sc[s].k]:null; }).filter(Boolean)")
            for c, si, kk in CHS:
                pg.evaluate("try{ UI.jy.dev.auto&&UI.jy.dev.auto(1); }catch(e){}")
                pg.evaluate("UI.jy.dev.goto(%d,%d)" % (c, si))
                for _ in range(30):
                    pg.wait_for_timeout(150)
                    P = pg.evaluate('UI.jy.peek()')
                    if P.get('mode') == 'cut':
                        pg.keyboard.press('Enter')
                    elif P.get('mode') in ('scene', 'fight') and _ > 12:
                        break
                st = 'ch%d-%s' % (c, kk)
                snap(st)
            pg.evaluate("try{ UI.jy.dev.auto&&UI.jy.dev.auto(0); }catch(e){}")
        except Exception as e:
            res['errors'].append('도구: %s' % str(e)[:240])
        finally:
            br.close()
    res['sec'] = round(time.time() - t0, 1)
    # 문제 열쇠 모으기
    keys = set()
    for st, m in res['states'].items():
        for i in m.get('issues', []):
            keys.add(key_of(i))
    for e in res['errors']:
        keys.add('error')
    if '9end' not in res['states']:
        keys.add('missing:end')
    fp = res.get('fps_fight') or {}
    if fp and fp.get('fps', 99) < fps_min:
        keys.add('fps-low')
    res['keys'] = sorted(keys)
    with open(os.path.join(out, f'{name}.json'), 'w', encoding='utf-8') as f:
        json.dump(res, f, ensure_ascii=False, indent=1)
    return res


def contact(out, names, step, cols=6, tw=320):
    """같은 걸음의 그림을 이름표와 함께 한 장에 모은다."""
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        return None
    ims = []
    for n in names:
        f = os.path.join(out, f'{n}-{step}.png')
        if os.path.exists(f):
            im = Image.open(f).convert('RGB'); k = tw / im.width; im = im.resize((tw, max(1, int(im.height * k))))
            ims.append((n, im))
    if not ims:
        return None
    cols = min(cols, len(ims)); rows = (len(ims) + cols - 1) // cols
    rh = [max(im.height for _, im in ims[r * cols:(r + 1) * cols]) + 16 for r in range(rows)]
    sheet = Image.new('RGB', (cols * (tw + 6) + 6, sum(rh) + 6), (20, 7, 22))
    d = ImageDraw.Draw(sheet); y = 6
    for r in range(rows):
        x = 6
        for n, im in ims[r * cols:(r + 1) * cols]:
            d.text((x, y), n, fill=(230, 230, 255)); sheet.paste(im, (x, y + 14)); x += tw + 6
        y += rh[r]
    f = os.path.join(out, f'contact-{step}.png'); sheet.save(f)
    return f


def main():
    ap = argparse.ArgumentParser(description='잔열 화면 크기 점검')
    ap.add_argument('--quick', action='store_true')
    ap.add_argument('--only', default='')
    ap.add_argument('--dev', action='store_true', help='개발 도구를 켠 그림도 찍는다')
    ap.add_argument('--update', action='store_true', help='지금 문제를 알려진 문제로 적는다')
    ap.add_argument('-j', type=int, default=0)
    ap.add_argument('--fps-min', type=float, default=30)
    ap.add_argument('--out', default=OUT0)
    ap.add_argument('--json', default='')
    a = ap.parse_args()
    cfgs = MATRIX
    if a.only:
        want = [x.strip() for x in a.only.split(',') if x.strip()]
        cfgs = [c for c in MATRIX if c[0] in want]
        bad = set(want) - {c[0] for c in cfgs}
        if bad:
            print('모르는 설정:', ', '.join(sorted(bad)), '· 있는 것:', ' '.join(c[0] for c in MATRIX)); return 2
    elif a.quick:
        cfgs = [c for c in MATRIX if c[0] in QUICK]
    j = a.j or (3 if a.quick else 4)
    os.makedirs(a.out, exist_ok=True)
    srv = serve(ROOT)
    print('잔열 화면 크기 점검: %d가지 · %d개씩 · %s' % (len(cfgs), j, srv.url))
    with ThreadPoolExecutor(max_workers=j) as ex:
        results = list(ex.map(lambda c: run_one(c, srv.url, a.out, a.fps_min, a.dev), cfgs))
    srv.shutdown()
    names = [r['name'] for r in results]
    chs = sorted({st for r in results for st in r['states'] if st.startswith('ch')})
    sheets = [s for s in (contact(a.out, names, st) for st in STEPS + chs + (['dev'] if a.dev else [])) if s]
    known = {}
    if os.path.exists(KNOWN):
        with open(KNOWN, encoding='utf-8') as f:
            known = json.load(f).get('known', {})
    lines, bad = [], 0
    for r in results:
        kn = known.get(r['name'], [])
        new = [k for k in r['keys'] if not any(fnmatch.fnmatch(k, pat) for pat in kn)]
        gone = [pat for pat in kn if not any(fnmatch.fnmatch(k, pat) for k in r['keys'])]
        fp = r.get('fps_fight') or {}
        st = r['states'].get('4fight') or {}
        head = '%-8s %4dx%-4d @%-4s %s · %s장 · 전투 %sfps p95 %sms · 배율 %s%s · %ss' % (
            r['name'], r['W'], r['H'], r['dsf'], '터치' if r['touch'] else '마우스', len(r['states']), fp.get('fps', '-'), fp.get('p95', '-'),
            st.get('dev', '-'), '' if st.get('int', True) else '(정수 아님)', r.get('sec'))
        lines.append(('✗ ' if new else '· ') + head)
        for k in new:
            lines.append('    새 문제: ' + k)
        for e in r['errors'][:3]:
            lines.append('    오류: ' + e)
        if gone:
            lines.append('    고쳐짐(알려진 문제에서 지워도 된다): ' + ', '.join(gone))
        bad += bool(new)
    if a.update:
        allk = dict(known)
        for r in results:
            allk[r['name']] = r['keys']
        with open(KNOWN, 'w', encoding='utf-8') as f:
            json.dump({'설명': 'tools/janyeol_shots.py가 아는 잔열 화면 문제. 설정 이름 → 문제 열쇠(fnmatch 꼴). 여기 없는 문제가 나오면 실패한다. --update로 다시 쓴다(고쳤으면 줄인다)',
                       'known': {k: allk[k] for k in sorted(allk)}}, f, ensure_ascii=False, indent=1)
        lines.append('알려진 문제를 다시 적었다: ' + os.path.relpath(KNOWN, ROOT))
        bad = 0
    lines.append('그림: %s · 모은 그림 %d장' % (os.path.relpath(a.out, ROOT), len(sheets)))
    lines.append('설정 %d가지 가운데 새 문제가 있는 것 %d가지' % (len(results), bad))
    return report('잔열 화면 크기', bad == 0, lines, a.json or None, {'results': [{k: r[k] for k in ('name', 'keys', 'fps_fight', 'sec') if k in r} for r in results]})


if __name__ == '__main__':
    sys.exit(main())
