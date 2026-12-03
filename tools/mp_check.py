"""에테르 함께 하기 자동 점검.

한 브라우저 안에서 방장 화면과 손님 화면을 띄워(같은 브라우저 탭끼리 잇는 시험 방식 ?bc, 인터넷 없이) 다음을 본다.
  1. 손님이 방에 들어오고 채팅이 오간다
  2. 1대1 판이 시작되고, 끝나면 양쪽 모두 결과가 뜬다
  3. 태그매치에서 손님 편이 이기면 손님 화면에도 「승리」가 뜬다
  4. 방장이 손님을 내보내면 손님은 방에서 나가고, 같은 자리 표로는 다시 못 들어온다
  5. 친구 초대: 방장이 친구로 등록한 손님에게 초대를 보내면 손님 화면에 초대가 뜬다
  6. 재접속: 손님이 대기실에서 · 판 중에 · 결과 화면에서 끊겼다 다시 들어오면 제 자리(편 · 캐릭터)로 돌아오고,
     판 중이면 제 캐릭터를 돌려받고, 결과 화면이었으면 다음 판에 들어간다
  7. 방장이 태그매치를 고르면 손님이 캐릭터 탭의 「우리 팀」 칸 둘을 골라, 그 둘이 방장 쪽에 닿고 판에 들어간다
  8. 손님이 창(캐릭터 상세 · 보유 권능 및 장비 · 시너지 · 주시 도감 · 조작법 · 채팅 · 업적 · 조작키 · 가방 세부 · 유희 시트 ·
     조합 캐릭터)을 연 채 방장이 판을 시작하면 창이 모두 닫히고 손님 화면 가운데가 경기장인지(1단계 창 등록부 UI.closeAll).
     남아도 되는 창(KNOWN_LEFT)을 두면 그 창은 「알려진 문제」로 따로 찍고, 그 밖의 창이 남으면 새 실패다
그리고 그동안 화면에 스크립트 오류가 없어야 한다.

끊김은 실제 연결(PeerJS)이 닫힐 때를 흉내 낸다. 손님 쪽은 clientLost(…, true)로 조용히 나가 같은 자리 표로 다시 잇고,
방장 쪽은 hostGone(옛 번호)으로 그 연결이 닫혔다고 안다. 어느 쪽이 먼저인지에 따라 길이 갈려 둘 다 본다.

알려진 문제는 결과에 「알려진 문제」로 찍고, --strict일 때만 실패로 친다.
「참고」는 화면이 아니라 연결 셈 쪽의 작은 어긋남이라 결과만 적고 실패로 치지 않는다.

쓰는 법(저장소 맨 위에서):
  python tools/mp_check.py
  python tools/mp_check.py --strict            # 알려진 문제도 실패로 친다
  python tools/mp_check.py --json 결과.json     # 기계가 읽을 결과도 쓴다
  python tools/mp_check.py --root ../사본        # 다른 사본(앞 판 등)을 띄워 본다
"""
import argparse, json, os, sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tlib import ROOT, serve, launch, until, report  # noqa: E402

INIT = """(()=>{ try{ localStorage.setItem('aetherWipe','1.8.0'); localStorage.setItem('aetherSeen','1');
  if(!localStorage.getItem('aetherProfile')) localStorage.setItem('aetherProfile',JSON.stringify({open:true,palace:1,tut:1})); }catch(e){} })();"""

# 손님이 열어 둘 창: (id, 이름, 여는 식). 여는 식이 없는 판이면 건너뛴다
WINS = [
    ('info', '캐릭터 상세', "info('ei')"),
    ('twinv', '보유 권능 및 장비', "twInv.open()"),
    ('sywin', '시너지', "syWin.open('<p class=\"note\">시험</p>')"),
    ('jwv', '주시 도감', "jwDex()"),
    ('welcome', '조작법', "$('helpb').click()"),
    ('chatv', '채팅', "chatSheet(true)"),
    ('achv', '업적', "achScreen()"),
    ('keysv', '조작키', "keysScreen()"),
    ('ae-momentv', '재림 · 완성 순간', "UI.collect.moment('done','ei')"),   # 4.0: 옛 가방 세부(bagv)는 걷었다
    ('yh-sheet', '유희 시트', "yhRule()"),
    ('build', '조합 캐릭터', "$('buildb').click()"),
]

# 판 시작 때 손님 창이 닫히지 않는 알려진 문제의 범위. 이 밖의 창이 남거나, 남은 창이 없는데 가운데가
# 경기장이 아니면 알려진 문제가 아니라 새 실패로 친다(알려진 문제가 다른 고장을 덮지 않게). 고친 단계에서 여기서도 뺀다.
# 3.4.1에서는 보유 · 시너지 · 주시 도감 · 조작법이 남았다. 1단계 창 등록부(UI.closeAll)로 모두 닫히게 되어 비었다
KNOWN_LEFT = set()

# 손님 쪽에서 본 내 자리(방장 명단에서 나를 찾는다)
SEAT_G = "()=>{ const p=NET.players.find(x=>x.pid===NET.pid); return {client:!!NET.client, tx:!!NET.tx, pid:NET.pid, n:NET.players.length, team:p?p.team:null, key:p?p.key:null, name:p?p.name:null}; }"
# 방장 쪽 명단(방장 빼고)
SEAT_H = "()=>NET.players.filter(p=>!p.host).map(p=>({pid:p.pid, team:p.team, key:p.key, name:p.name}))"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--strict', action='store_true', help='알려진 문제도 실패로 친다')
    ap.add_argument('--json', default='', help='기계가 읽을 결과를 쓸 파일')
    ap.add_argument('--root', default='', help='띄울 폴더(기본은 이 저장소)')
    a = ap.parse_args()
    srv = serve(a.root or ROOT)
    base = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
    errors, ok, known, info = [], [], [], []

    def check(name, cond, extra=''):
        (ok if cond else errors).append(name + ('' if cond else ' — ' + str(extra)))
        return cond

    def note(name, cond, extra=''):
        # 알려진 문제: 지금 판에서 실패할 수 있는 것. --strict가 아니면 결과만 적는다
        known.append({'name': name, 'ok': bool(cond), 'extra': '' if cond else str(extra)})
        return cond

    with sync_playwright() as p:
        br = launch(p)
        ctx = br.new_context(service_workers='block', viewport={'width': 1100, 'height': 760})
        ctx.add_init_script(INIT)
        pages = []

        def page(q, name):
            pg = ctx.new_page()
            pg.on('pageerror', lambda e, n=name: errors.append(f'{n} 스크립트 오류: {e}'))
            pg.on('console', lambda m, n=name: m.type == 'error' and 'vibrate' not in m.text and 'Failed to load resource' not in m.text and errors.append(f'{n} 콘솔: {m.text[:200]}'))
            pg.goto(base + q)
            pg.wait_for_timeout(1300)
            pg.evaluate("n=>{ try{ localStorage.setItem('aetherName',n); }catch(e){} if(document.getElementById('n-name')) document.getElementById('n-name').value=n; }", name)
            pages.append(pg)
            return pg

        def relink(first):
            """손님 연결이 끊겼다 다시 이어진다. first='host'면 방장 쪽 닫힘이 먼저 오고 손님이 다시 잇는다.
            'guest'면 손님이 먼저 다시 잇고 1.2초 뒤에야 방장 쪽 옛 연결이 닫힌다. 손님이 새 번호로 방에 다시 붙으면 True."""
            old = G.evaluate('()=>NET.pid')
            if first == 'host':
                H.evaluate('pid=>hostGone(pid)', old)
                H.wait_for_timeout(300)
                G.evaluate("()=>clientLost('시험: 연결이 끊겼다', true)")
            else:
                G.evaluate("()=>clientLost('시험: 연결이 끊겼다', true)")
                G.wait_for_timeout(1200)
                H.evaluate('pid=>hostGone(pid)', old)
            back = until(G, 'o=>NET.client&&!!NET.tx&&NET.pid!==o&&NET.players.some(p=>p.pid===NET.pid)', arg=old)
            H.wait_for_timeout(600)
            return back

        def seat_same(before):
            """다시 들어온 뒤 (방장 명단에 손님이 하나뿐인가, 거기에 편 · 캐릭터까지 그대로인가, 덧말)."""
            hs, gs = H.evaluate(SEAT_H), G.evaluate(SEAT_G)
            one = len(hs) == 1 and hs[0]['pid'] == gs['pid'] and gs['n'] == 2
            same = one and hs[0]['team'] == before['team'] and hs[0]['key'] == before['key']
            return one, same, {'방장 명단': hs, '손님': gs, '전': before}

        H = page('?bc', '방장')
        H.evaluate("()=>{ PF.open=true; sel.me='ross'; $('n-host').click(); }")
        check('방 만들기', until(H, '()=>NET.host&&!!NET.code'))
        code = H.evaluate('()=>NET.code')
        G = page('?bc&room=' + code, '손님')
        G.evaluate("()=>{ PF.open=true; $('n-join').click(); }")
        check('손님이 들어온다', until(G, '()=>NET.client&&NET.players.length>1'))
        G.evaluate("()=>{ slot='me'; pickCh('ei'); }")
        H.wait_for_timeout(600)
        G.evaluate("()=>chatSend('안녕')")
        check('채팅이 방장에게 간다', until(H, "()=>NET.chatLog.some(m=>m.text==='안녕')"))

        # 재접속 1: 대기실에서 끊겼다 다시(방장 쪽이 먼저 닫힘)
        before = G.evaluate(SEAT_G)
        back = relink('host')
        one, same, ex = seat_same(before)
        check('재접속 · 대기실: 다시 들어와 제 자리(편 · 캐릭터)로', back and same, ex)

        # 1대1
        H.evaluate("()=>{ setMode(1); teamN=1; save(); }")
        H.wait_for_timeout(500)
        H.evaluate("()=>{ $('start').click(); $('start').click(); }")
        check('1대1 시작', until(H, '()=>running&&NET.live') and until(G, '()=>running&&NET.playing'))
        H.evaluate("()=>{ const g=ents.find(o=>o.net); if(g) damage(me,g,99999,'시험'); }")
        check('1대1 끝 · 방장 결과', until(H, "()=>!!over&&!$('res').hidden"))
        check('1대1 끝 · 손님 결과', until(G, "()=>!!over&&!$('res').hidden"))

        # 재접속 2: 결과 화면에서 끊겼다 다시(방장 쪽이 먼저 닫힘). 다음 판에 들어가는지는 아래 창 장면에서 본다
        before = G.evaluate(SEAT_G)
        back = relink('host')
        one, same, ex = seat_same(before)
        check('재접속 · 결과 화면: 다시 들어와 제 자리로', back and same, ex)

        # 태그매치: 손님(상대 편)이 이긴다. 시작 전에 손님이 「우리 팀」 칸 둘을 캐릭터 탭에서 고른다
        for pg in (H, G):
            pg.evaluate("()=>{ $('res').hidden=true; $('sel').hidden=false; }")
        H.evaluate("()=>{ setMode(7); sel.al=['alpi','vira']; save(); }")
        H.wait_for_timeout(700)
        tag_on = until(G, '()=>NET.hm===7&&mode===7', 4000)
        check('태그매치 · 손님 쪽도 태그매치로 바뀐다', tag_on, G.evaluate('()=>({hm:NET.hm,mode,teamN})'))
        picks = []
        G.evaluate("()=>goPage('chars')")
        G.wait_for_timeout(300)
        for r in ('al0', 'al1'):
            k = G.evaluate("""([r,avoid])=>{ const c=document.querySelector('#roster .chip[data-r="'+r+'"]'); if(!c) return '';
                c.click(); const L=[...document.querySelectorAll('#ae-grid .pick[data-k],#list .pick[data-k]')].filter(b=>b.offsetParent&&!avoid.includes(b.dataset.k));
                if(!L.length) return ''; L[0].click(); return L[0].dataset.k; }""", [r, picks + ['ei', 'ross', 'alpi', 'vira']])
            picks.append(k)
            G.wait_for_timeout(250)
        got = until(H, "k=>{ const p=NET.players.find(x=>!x.host); return !!p&&JSON.stringify(p.tag||[])===JSON.stringify(k); }", 4000, arg=picks)
        check('태그매치 · 손님이 고른 우리 팀 칸 둘이 방장에게 닿는다', all(picks) and got,
              {'고른 것': picks, '방장 쪽': H.evaluate('()=>NET.players.filter(p=>!p.host).map(p=>p.tag)')})
        G.evaluate("()=>goPage('net')")
        H.evaluate("()=>{ $('start').click(); $('start').click(); }")
        check('태그매치 시작', until(H, '()=>running&&!!TG') and until(G, '()=>running&&NET.playing'))
        mine = H.evaluate("""()=>{ const p=NET.players.find(x=>!x.host); if(!p||!TG) return [];
            return ents.concat(TG.bench[0]||[],TG.bench[1]||[]).filter((o,i,A)=>A.indexOf(o)===i&&o.team===p.team&&(o.tagOwner===p.pid||o.net&&o.net.pid===p.pid)).map(o=>o.key); }""")
        check('태그매치 · 손님이 고른 둘이 손님 몫으로 판에 들어간다', all(picks) and all(k in mine for k in picks), {'고른 것': picks, '손님 몫': mine})
        for _ in range(4):
            H.evaluate("()=>{ const a=tagAct(0); if(!a||a.dead) return; a.tagInv=0; damage(tagAct(1),a,99999,'시험'); }")
            H.wait_for_timeout(1700)
        check('태그매치 · 손님 화면에 승리', until(G, "()=>!!over&&!$('res').hidden&&$('res').dataset.result==='win'"),
              G.evaluate("()=>[!!over,$('res').dataset.result,$('r-title').textContent]"))
        for pg in (H, G):
            pg.evaluate("()=>{ $('res').hidden=true; $('sel').hidden=false; goPage('net'); }")

        # 창을 연 채 판 시작: 손님이 여러 창을 열어 둔 채 방장이 1대1을 시작한다
        H.evaluate("()=>{ setMode(1); teamN=1; save(); }")
        H.wait_for_timeout(600)
        opened = []
        for wid, nm, js in WINS:
            r = G.evaluate("([id,js])=>{ try{ (0,eval)(js); }catch(e){ return false; } const o=document.getElementById(id); return !!o&&!o.hidden&&getComputedStyle(o).display!=='none'; }", [wid, js])
            if r:
                opened.append(wid)
        H.evaluate("()=>{ $('start').click(); $('start').click(); }")
        check('재접속 · 결과 화면: 다음 판에 들어간다', until(H, '()=>running&&NET.live') and until(G, '()=>running&&NET.playing'))
        G.wait_for_timeout(1200)
        st = G.evaluate("""(ids)=>{ const e=document.elementFromPoint(innerWidth/2,innerHeight/2), o=e&&e.closest('[id]');
            const left=ids.filter(id=>{ const x=document.getElementById(id); return !!x&&!x.hidden&&getComputedStyle(x).display!=='none'&&x.offsetWidth>0; });
            return {center:e?(o?'#'+o.id:e.tagName):'', stage:!!(e&&e.closest('#stage')), left}; }""", opened)
        names = dict((w[0], w[1]) for w in WINS)
        extra = [x for x in st['left'] if x not in KNOWN_LEFT]
        check(('판 시작 때 손님이 열어 둔 창 가운데 알려진 것(#%s) 밖은 닫히고, 남은 창이 없으면 가운데가 경기장이다' % ' · #'.join(sorted(KNOWN_LEFT)))
              if KNOWN_LEFT else '판 시작 때 손님이 열어 둔 창(%d개)이 모두 닫히고 가운데가 경기장이다' % len(opened),
              not extra and (st['stage'] or bool(st['left'])),
              '남은 창 ' + (', '.join('#%s(%s)' % (x, names.get(x, '')) for x in extra) or '없음') + ' · 가운데 ' + st['center'])
        if KNOWN_LEFT:   # 남아도 되는 창이 없으면 위 검사와 같으므로 알려진 문제로 따로 찍지 않는다
            note('판 시작 때 손님이 열어 둔 창이 닫히고 가운데가 경기장이다', st['stage'] and not st['left'],
                 '가운데 ' + st['center'] + ' · 남은 창 ' + (', '.join('#%s(%s)' % (x, names.get(x, '')) for x in st['left']) or '없음')
                 + ' · 열어 둔 창 ' + ', '.join('#' + x for x in opened))
        G.evaluate("""(ids)=>{ for(const id of ids){ const x=document.getElementById(id); if(x) x.hidden=true; } }""", opened)

        # 재접속 3: 판 중에 끊겼다 다시. 손님이 먼저 다시 잇는 길(옛 연결이 늦게 닫힘)과 방장 쪽이 먼저 닫히는 길
        for first, label in (('guest', '손님이 먼저 다시 이음'), ('host', '방장 쪽이 먼저 닫힘')):
            you0 = G.evaluate('()=>NET.you')
            relink(first)
            back = until(G, 'y=>NET.playing&&running&&NET.you===y', 6000, arg=you0)
            ctl = H.evaluate('([y,pid])=>{ const e=ents.find(o=>o.id===y); return !!(e&&e.net&&e.net.pid===pid); }', [you0, G.evaluate('()=>NET.pid')])
            check('재접속 · 판 중(%s): 제 캐릭터를 돌려받는다' % label, back and ctl,
                  {'전 캐릭터': you0, '손님': G.evaluate('()=>({playing:NET.playing,running,you:NET.you})'), '방장 쪽 조작': ctl})
        H.evaluate("()=>{ const g=ents.find(o=>o.net); if(g) damage(me,g,99999,'시험'); }")
        check('재접속 뒤 1대1 끝 · 양쪽 결과', until(H, "()=>!!over&&!$('res').hidden") and until(G, "()=>!!over&&!$('res').hidden"))
        for pg in (H, G):
            pg.evaluate("()=>{ $('res').hidden=true; $('sel').hidden=false; goPage('net'); }")

        # 재접속 4: 대기실에서 손님이 먼저 다시 이음(방장 쪽 옛 연결이 늦게 닫힘). 명단에 유령이 남지 않아야 하고, 편 · 이름은 그대로여야 한다
        before = G.evaluate(SEAT_G)
        back = relink('guest')
        one, same, ex = seat_same(before)
        check('재접속 · 대기실(손님이 먼저 다시 이음): 명단에 하나만 남는다', back and one, ex)
        hs = H.evaluate(SEAT_H)
        same = same and len(hs) == 1 and hs[0]['name'] == before['name']
        info.append({'name': '대기실에서 손님이 먼저 다시 이어도 편 · 이름이 그대로다', 'ok': same,
                     'extra': '' if same else '전 편 %s · 이름 %s → 뒤 %s · 옛 연결이 닫히기 전에 새 인사가 오면 새 자리로 받는다(이름에 번호가 붙고, 그 방에서 처음 끊긴 것이면 편도 다시 정해진다)'
                     % (before['team'], before['name'], ', '.join('편 %s · 이름 %s' % (x['team'], x['name']) for x in hs))})

        # 친구 초대(있는 판만): 손님은 방을 나가 있고, 방장이 초대하면 손님 화면에 초대가 뜨고 「들어가기」로 다시 들어온다
        # (같은 브라우저 안이라 저장소를 함께 쓰므로, 손님에게 따로 친구 코드를 준다)
        if H.evaluate("()=>typeof friendAdd==='function'"):
            G.evaluate("()=>{ netLeave(); frStop(); FRD.id='GUESTABCDE'; frStart(); }")
            G.wait_for_timeout(600)
            H.evaluate("c=>friendAdd(c,'손님')", 'GUESTABCDE')
            G.evaluate("c=>friendAdd(c,'방장')", H.evaluate('()=>myFriendCode()'))
            H.evaluate("c=>friendInvite(c)", 'GUESTABCDE')
            check('친구 초대가 손님에게 뜬다', until(G, "()=>!!document.getElementById('invv')"))
            G.evaluate("()=>{ const b=document.getElementById('inv-ok'); if(b) b.click(); }")
            check('초대로 다시 들어온다', until(G, '()=>NET.client&&NET.players.length>1'))
            H.evaluate("()=>friendInvite('ABCDEFGHJK')")
            G.evaluate("()=>{ const v=document.getElementById('invv'); if(v) v.remove(); }")
        # 내보내기
        gp = G.evaluate('()=>NET.pid')
        H.evaluate("()=>drawNet()")
        H.evaluate("pid=>{ const b=document.querySelector('#n-list .kick[data-kick=\"'+pid+'\"]'); if(b){ b.click(); b.click(); } }", gp)
        check('내보내기', until(G, "()=>!NET.client"))
        G.evaluate("()=>$('n-join').click()")
        G.wait_for_timeout(1800)
        check('내보낸 사람은 다시 못 들어온다', not G.evaluate('()=>NET.client'))
        br.close()
    srv.shutdown()

    lines = ['✓ ' + x for x in ok]
    if known:
        lines.append('\n알려진 문제(%s):' % ('실패로 친다' if a.strict else '결과만 적는다 · --strict면 실패'))
        for k in known:
            lines.append(('  ✓ ' if k['ok'] else '  ✗ ') + k['name'] + ('' if k['ok'] else ' — ' + k['extra']))
    if info:
        lines.append('\n참고(실패로 치지 않는다):')
        for k in info:
            lines.append(('  ✓ ' if k['ok'] else '  · ') + k['name'] + ('' if k['ok'] else ' — ' + k['extra']))
    bad_known = [k for k in known if not k['ok']]
    fail = list(errors) + (['알려진 문제: ' + k['name'] + ' — ' + k['extra'] for k in bad_known] if a.strict else [])
    if fail:
        lines.append('\n실패:')
        lines += [' - ' + e for e in fail[:30]]
    data = {'passed': ok, 'failed': errors[:30], 'known': known, 'info': info, 'strict': a.strict, 'root': os.path.abspath(a.root or ROOT)}
    sys.exit(report('mp_check', not fail, lines, a.json, data))


if __name__ == '__main__':
    main()
