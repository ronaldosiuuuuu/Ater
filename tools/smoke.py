"""에테르 자동 점검.

브라우저(크롬)를 화면 없이 띄워 게임을 열고 다음을 본다.
  1. 여는 동안 스크립트 오류가 없는지
  2. 핵심 전역(CH · PF · Bench · game 루프)이 살아 있는지
  3. 컴퓨터끼리 대전표(Bench)를 정해진 난수로 돌려, 판이 모두 끝나는지
  4. 결과 요약(승패 표의 지문)을 찍는다. 코드를 정리만 했다면 지문이 그대로여야 한다.
  5. 저장을 파일로 내보냈다가 가져오면 되돌아오는지. 기록 탭을 연 뒤(마지막 탭 기억이 저장에 실린 뒤)에도 한 번 더 본다.

쓰는 법 (저장소 맨 위에서):
  pip install playwright && python -m playwright install chromium
  python tools/smoke.py                 # 기본: 캐릭터 10명, 짝마다 1판
  python tools/smoke.py --chars 20 --n 2
  python tools/smoke.py --expect 3f2a…  # 지문이 다르면 실패로 끝난다
  python tools/smoke.py --root ../사본   # 다른 사본(앞 판 등)을 띄워 본다
  python tools/smoke.py --json 결과.json # 기계가 읽을 결과도 쓴다
"""
import argparse, hashlib, json, os, sys

from playwright.sync_api import sync_playwright, TimeoutError as PWTimeout

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
# serve · launch · SEED_JS · ROOT는 tlib에 있다. 다른 도구가 smoke에서 가져가므로 여기서도 그대로 내보낸다
from tlib import ROOT, SEED_JS, serve, launch, report  # noqa: E402,F401


def save_trip(pg, coin, label):
    """저장을 파일로 내보내고 코인을 바꾼 뒤 파일에서 가져와 코인이 돌아오는지 본다. (맞는가, 한 줄, aetherUI 결과)."""
    if not pg.evaluate("()=>{ drawRec(); return !!document.getElementById('sv-file'); }"):
        return True, f"저장 파일({label}): 이 판에는 없다(건너뜀)", None
    pg.evaluate("c=>{ PF.coin=c; pfSave(); }", coin)
    # 저장 칸 aetherUI가 SAVEKEYS에 있고 값이 있으면, 그 칸도 그대로 돌아오는지 함께 본다(새 화면 판부터)
    ui0 = pg.evaluate("()=>typeof SAVEKEYS!=='undefined'&&SAVEKEYS.includes('aetherUI')?localStorage.getItem('aetherUI'):null")
    tab = pg.evaluate("()=>{ try{ return localStorage.getItem('aetherTab'); }catch(e){ return null; } }")
    with pg.expect_download() as dl:
        pg.evaluate("()=>document.getElementById('sv-file').click()")
    path = dl.value.path()
    text = open(path, encoding="utf8").read()
    ok = text.startswith("AETHER1:")
    pg.evaluate("()=>{ PF.coin=1; pfSave(); try{ localStorage.removeItem('aetherUI'); }catch(e){} }")
    with pg.expect_file_chooser() as fc:
        pg.evaluate("()=>document.getElementById('sv-load').click()")
    try:
        with pg.expect_navigation(timeout=10000):
            fc.value.set_files(path)
    except PWTimeout:
        msg = pg.evaluate("()=>{ const t=document.getElementById('toast'); return t?t.textContent.replace(/\\s+/g,' ').trim():''; }")
        return False, f"저장 파일({label}): 가져온 뒤 다시 열리지 않았다(가져오기 실패){' · 알림 「'+msg+'」' if msg else ''}", None
    pg.wait_for_timeout(800)
    back = pg.evaluate("()=>PF.coin")
    ui = None
    if ui0 is not None:   # 글자 순서가 달라도 같은 값이면 그대로 본다
        ui = pg.evaluate("""u0=>{ const v=localStorage.getItem('aetherUI'); if(v===u0) return true;
            const canon=s=>JSON.stringify(JSON.parse(s),(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.keys(x).sort().reduce((o,q)=>(o[q]=x[q],o),{}):x);
            try{ return canon(v)===canon(u0); }catch(e){ return false; } }""", ui0)
    line = (f"저장 파일({label}): 형식 {'맞음' if ok else '틀림'} · 코인 {coin} → 1 → 가져온 뒤 {back}"
            + (f" · 마지막 탭 {tab}" if tab else '') + ('' if ui is None else f" · aetherUI {'그대로' if ui else '달라짐'}"))
    return ok and back == coin and ui is not False, line, ui


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--chars", type=int, default=10)
    ap.add_argument("--n", type=int, default=1)
    ap.add_argument("--expect", default="", help="지문이 이것과 다르면 실패")
    ap.add_argument("--root", default="", help="띄울 폴더(기본은 이 저장소)")
    ap.add_argument("--json", default="", help="기계가 읽을 결과를 쓸 파일")
    a = ap.parse_args()

    srv = serve(a.root or ROOT)
    url = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
    errors, lines, saves = [], [], []
    res = None
    with sync_playwright() as p:
        br = launch(p)
        ctx = br.new_context(service_workers="block", viewport={"width": 1280, "height": 720})
        ctx.add_init_script(SEED_JS)
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        pg.on("console", lambda m: m.type == "error" and errors.append(f"console: {m.text}"))
        pg.goto(url, wait_until="load")
        pg.wait_for_timeout(1500)

        alive = pg.evaluate("""()=>({
            CH: typeof CH==='object' && Object.keys(CH).length,
            PF: typeof PF==='object' && !!PF,
            Bench: typeof Bench==='object',
            step: typeof step==='function',
        })""")
        print("전역:", json.dumps(alive, ensure_ascii=False))
        if not all(alive.values()):
            errors.append("핵심 전역이 없다")

        res = pg.evaluate(
            """async ([n,c])=>{ const ks=Object.keys(CH).sort(); const pick=[]; const step=Math.max(1,Math.floor(ks.length/c));
                 for(let i=0;i<ks.length&&pick.length<c;i+=step) pick.push(ks[i]);
                 const R=await Bench.run(pick,n); return {keys:R.keys,done:R.done,total:R.total,
                   w:R.w.map(r=>Array.from(r)), t:R.t.map(x=>Math.round(x*1000)/1000)}; }""",
            [a.n, a.chars],
        )
        print(f"대전표: {res['done']} / {res['total']}판 · 캐릭터 {len(res['keys'])}명")
        if res["done"] != res["total"]:
            errors.append("대전표가 끝까지 돌지 않았다")

        # 저장을 파일로 내보냈다가 기록을 바꾸고, 파일에서 가져와 되돌아오는지 본다
        ok, line, _ = save_trip(pg, 4321, "기록 그리기")
        print(line)
        saves.append({'label': '기록 그리기', 'ok': ok, 'line': line})
        if not ok:
            errors.append("저장 파일 내보내기 · 가져오기가 맞지 않는다")
        # 기록 탭을 연 뒤에 한 번 더: 탭을 누르면 마지막 탭(aetherTab)이 날글로 저장에 실린다(3.4.1에서 고친 것)
        has_go = pg.evaluate("()=>typeof goPage==='function'")
        if has_go:
            pg.evaluate("()=>goPage('rec')")
            pg.wait_for_timeout(300)
            ok, line, _ = save_trip(pg, 5678, "기록 탭 뒤")
            print(line)
            saves.append({'label': '기록 탭 뒤', 'ok': ok, 'line': line})
            if not ok:
                errors.append("기록 탭을 연 뒤 저장 파일 내보내기 · 가져오기가 맞지 않는다")
        br.close()
    srv.shutdown()

    fp = hashlib.sha256(json.dumps(res, sort_keys=True).encode()).hexdigest()[:16]
    print("지문:", fp)
    if a.expect and a.expect != fp:
        errors.append(f"지문이 다르다 (기대 {a.expect})")
    if errors:
        lines.append("\n실패 까닭:")
        lines += [" - " + e for e in errors[:30]]
    data = {'fp': fp, 'chars': a.chars, 'n': a.n, 'root': os.path.abspath(a.root or ROOT), 'expect': a.expect,
            'done': res['done'] if res else 0, 'total': res['total'] if res else 0,
            'keys': len(res['keys']) if res else 0, 'saves': saves, 'errors': errors[:30]}
    sys.exit(report('smoke', not errors, lines, a.json, data))


if __name__ == "__main__":
    main()
