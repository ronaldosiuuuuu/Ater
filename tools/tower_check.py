"""에테르 등반 점검(tower_check).

등반 화면이 셈과 맞게 고를 것을 보여 주는지, 함께 등반에서 방장 · 손님이 같은 것을 보는지, 오가는 메시지가 앞 판과 같은지 본다.
시계는 가짜다(장면마다 1/60초). 싸움은 도구가 장면을 바로 돌려 3 · 2 · 1 뒤에 상대를 쓰러뜨린다.
누르는 일마다, 판이 끝나는 순간마다, 손님이 보낸 고르기를 방장이 받을 때마다 난수를 정해진 씨앗으로 다시 심는다(같은 코드면 같은 보상).

  1. 혼자 5층: 첫 화면 → 오르기 → 싸움 · 보상 고르기 · 길 고르기를 5층(보스)까지 → 상인에서 둘 사기 → 6층에서 쓰러짐 → 새로 오르기.
     화면마다 고를 것(data-rw · data-path · data-buy)의 수 · 이름 · 막힘(팔림)이 셈(TW)과 맞는지,
     산 것이 셈에 들어가는지, 산 뒤 화면 높이(scrollTop)가 그대로인지, 쓰러진 화면 · 새로 오르기가 맞는지 본다.
     화면마다의 셈(TW) 흐름을 앞 판과 견준다.
  2. 함께 5층(?bc: 같은 브라우저 문맥의 두 탭 · 방 코드): 손님 화면의 고를 것(data-crw · data-cbuy · data-tv)의 수 · 종류 · id · 막힘 · sig가
     방장이 보낸 tw · twme와, 그리고 방장의 셈과 맞는지. 손님이 고른 것(보상 · 상인 · 길 추천)이 방장에 닿는지.
     손님이 보상을 고르는 중에 끊겼다 다시 들어오면 같은 보상이 다시 보이고 고를 수 있는지. 손님이 고를 때 방장 화면 높이가 그대로인지.
  3. 메시지 녹화: tw · twme · twsk(방장 → 손님) · twc · twv(손님 → 방장)를 뜻으로(열쇠 정렬 · 시각 · 연결 번호 · 방 번호 빼고,
     tw.ch의 설명 글 · 색 빼고, 같은 것이 잇달아 오면 하나로) 녹화해 종류마다 앞 판과 견준다.
  4. 가만히: 함께 등반 1층 화면에서 10초 · 손님이 보상을 고르는 중 3초 · 길 고르기 3초 동안 아무것도 하지 않을 때
     방장이 tw · twme를 다시 보내는 수. 3.4.1은 셋 다 0이다(계획: 늘 0). 0이 아니면 실패다
     (tools/tower_known.json의 idle_resend에 base를 두면 그 수까지는 알려진 문제로 친다).

알려진 문제는 tools/tower_known.json에 적는다. 거기 있는 점검이 실패하면 「알려진 문제」로 적고(--strict면 실패),
통과하면 「고쳐짐」으로 적는다(목록에서 지울 때가 됐다는 뜻). expect(정규식)를 적으면 실패 글이 그 꼴일 때만 알려진 것이고,
다른 모습으로 실패하면 새 실패다. 앞 판을 주지 않았는데 기본 앞 판(git:main)을 찾지 못하면 앞 판 견주기를 건너뛰고 그렇다고 적는다.

쓰는 법(저장소 맨 위에서):
  python tools/tower_check.py                  # 지금 판 + 앞 판(기본 git:main · AETHER_PREV로 바꾼다)과 견준다(약 1분 반)
  python tools/tower_check.py --quick          # 짧게(가만히 5 · 2 · 2초. 앞 판도 같은 길이, 약 1분 10초)
  python tools/tower_check.py --prev ../사본    # 다른 앞 판 사본과 견준다
  python tools/tower_check.py --prev git:main  # git의 그 커밋을 임시 폴더에 풀어 앞 판으로 쓴다(사본이 없는 CI 등)
  python tools/tower_check.py --no-prev        # 앞 판 없이 지금 판만
  python tools/tower_check.py --twice          # 지금 판을 한 번 더 돌려 도구가 흔들리지 않는지도 본다
  python tools/tower_check.py --strict         # 알려진 문제도 실패로 친다
  python tools/tower_check.py --only 1,2       # 고른 점검만(3 · 4는 2와 함께 돈다)
  python tools/tower_check.py --json 결과.json  # 기계가 읽을 결과도 쓴다
"""
import argparse, json, os, re, sys, time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tlib import ROOT, OPEN_STORE, serve, launch, boot, new_context, until, report, prev_arg, prev_label  # noqa: E402
from fight_check import PUMP_JS, FC_JS, h16, diff_paths, jo  # noqa: E402

KNOWN_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tower_known.json')

# 등반 도우미(혼자 · 방장 쪽). 누를 때 · 판이 끝날 때 · 손님 고르기를 받을 때 난수를 다시 심는다
T_JS = r"""
()=>{ if(window.__T) return true; const T=window.__T={act:0,fin:0,msg:0,err:[]};
  const rs=k=>{ let s=(0x2545F491^Math.imul(k+1,0x9E3779B1))>>>0||1; Math.random=function(){ s^=s<<13; s>>>=0; s^=s>>>17; s^=s<<5; s>>>=0; return s/4294967296; }; };
  T.reseed=rs;
  { const f0=finish; finish=function(){ rs(9000+(++T.fin)); return f0.apply(this,arguments); }; }
  if(typeof onMsg==='function') onMsg('host',{pre(pid,d){ if(d&&(d.t==='twc'||d.t==='twv')) rs(5000+(++T.msg)); }});
  T.click=sel=>{ const b=document.querySelector(sel); if(!b) return false; rs(++T.act); b.click(); return true; };
  T.name=it=>!it?'':it.t==='gear'?((GEAR[it.id]||{}).name||''):it.t==='pw'?((POWERS[it.id]||{}).name||''):((BOONS[it.id]||{}).name||'');
  const N=v=>{ if(v===null||typeof v==='string'||typeof v==='boolean') return v; if(typeof v==='number') return v>1e12&&v<4e12?'T':(isFinite(v)?Math.round(v*1e4)/1e4:String(v));
    if(Array.isArray(v)) return v.map(N); if(typeof v==='object'){ const o={}; for(const k of Object.keys(v).sort()){ const y=N(v[k]); if(y!==undefined) o[k]=y; } return o; } return undefined; };
  T.N=N;
  /* 지금 등반 화면: 종류 · 제목 · 고를 것 · 단추 · 셈 */
  T.snap=()=>{ const tw=document.getElementById('tower'),body=document.getElementById('tw-body'),q=s=>[...(body?body.querySelectorAll(s):[])];
    const card=(b,k)=>({i:+b.getAttribute(k),dis:!!b.disabled,t:((b.querySelector('b')||b).textContent||'').replace(/\s+/g,' ').trim().slice(0,60)});
    const ids=['tw-new','tw-res','tw-go','tw-again','tw-shopout','tw-out','tw-rr'].filter(id=>document.getElementById(id));
    const has=id=>ids.includes(id), W=typeof TW!=='undefined'?TW:null;
    const kind=has('tw-again')?'lost':(has('tw-new')||has('tw-res'))&&!(W&&(W.rew||W.fork||W.shop||W.next))?'home':W&&W.rew?'reward':W&&W.shop?'shop':W&&W.fork?'fork':W&&W.next?'floor':'?';
    return {open:!!tw&&!tw.hidden,kind,h1:((body&&body.querySelector('header h1'))||{}).textContent||'',ids,
      rw:q('[data-rw]').map(b=>card(b,'data-rw')),path:q('[data-path]').map(b=>card(b,'data-path')),buy:q('[data-buy]').map(b=>card(b,'data-buy')),
      TW:N(W),best:PF.tw.best,saved:!!localStorage.getItem('aetherTower')}; };
  /* 그 칸의 화면 높이를 맡은 요소(스크롤하는 조상) */
  T.scroller=el=>{ for(let x=el&&el.parentElement;x;x=x.parentElement){ const cs=getComputedStyle(x); if(/(auto|scroll)/.test(cs.overflowY)&&x.scrollHeight>x.clientHeight+1) return x; } return document.scrollingElement; };
  /* 싸움: 올라간다를 누르고 같은 evaluate 안에서 3 · 2 · 1이 지나도록 돌린 뒤 상대(lose면 나)를 쓰러뜨리고 끝날 때까지 돌린다.
     장면 사이에 타이머가 끼지 않게 한 번에 돌린다(싸움 중 주시 판단 타이머가 셈을 흔들지 않게) */
  T.fight=async(lose)=>{ __fc.hold(true); __fc.jump(__fc.now()+60000); const b0=__F.began; if(!T.click('#tw-go')) { __fc.hold(false); return {err:'「올라간다」가 없다'}; }
    for(let i=0;i<400&&__F.began===b0;i++) await null; if(__F.began===b0){ __fc.hold(false); return {err:'판이 열리지 않았다'}; }
    await __fc.pump(95,null,null,1e9);
    if(lose){ for(const e of ents.filter(o=>!o.dead&&o.team===me.team)){ e.hp=Math.min(e.hp,1); damage(foes(e)[0]||e,e,10,'시험'); } }
    else for(const e of ents.filter(o=>!o.dead&&o.team!==me.team)){ e.hp=Math.min(e.hp,1); damage(me,e,10,'시험'); }
    const n=await __fc.pump(900,()=>!!over,null,1e9); __fc.hold(false); return {n,over:!!over,w:over&&over.winner?over.winner.team:null}; };
  return true; }
"""

# 방장이 보낸 tw · twme · twsk, 받은 twc · twv를 적는다(방장 쪽)
REC_JS = r"""
()=>{ if(window.__M) return true; const M=window.__M={log:[],on:true}; const keep=d=>JSON.parse(JSON.stringify(d));
  const s0=NET.tx.send; NET.tx.send=function(pid,d){ if(M.on&&d&&['tw','twme','twsk'].includes(d.t)) M.log.push(['out',performance.now(),keep(d)]); return s0.apply(this,arguments); };
  onMsg('host',{pre(pid,d){ if(M.on&&d&&['twc','twv'].includes(d.t)) M.log.push(['in',performance.now(),keep(d)]); }});
  return true; }
"""

# 손님 쪽: 받은 tw · twme(거른 뒤)를 둔다
GREC_JS = r"""
()=>{ if(window.__GM) return true; const G=window.__GM={tw:null,twme:null,n:{},base:{}}; const keep=d=>JSON.parse(JSON.stringify(d));
  onMsg('client',{post(d){ if(!d) return; if(d.t==='tw'||d.t==='twme'||d.t==='twsk'){ G[d.t]=keep(d); G.n[d.t]=(G.n[d.t]||0)+1; } }});
  return true; }
"""

# 손님 화면의 고를 것을 받은 메시지와 견준다(손님 쪽에서 돈다)
GCHK_JS = r"""
()=>{ const d=NET.twMe,w=window.__GM&&__GM.tw,q=s=>[...document.querySelectorAll(s)],bad=[];
  const nm=it=>!it?'':it.t==='gear'?((GEAR[it.id]||{}).name||''):it.t==='pw'?((POWERS[it.id]||{}).name||''):((BOONS[it.id]||{}).name||'');
  const txt=b=>((b.querySelector('b')||b).textContent||'').replace(/\s+/g,' ').trim();
  const crw=q('[data-crw]'),cbuy=q('[data-cbuy]'),tv=q('[data-tv]'),tw=document.getElementById('tower');
  const er=(d&&d.rew)||[],es=(d&&d.shop)||[];
  if(crw.length!==er.length) bad.push('보상 칸 '+crw.length+'개 · twme.rew '+er.length+'개');
  crw.forEach(b=>{ const i=+b.dataset.crw,it=er[i]; if(!it) bad.push('보상 칸 id '+i+'가 twme에 없다'); else if(!txt(b).includes(nm(it))) bad.push('보상 칸 '+i+' 「'+txt(b).slice(0,24)+'」 ≠ '+it.t+':'+nm(it)); if(b.disabled) bad.push('보상 칸 '+i+'가 막혀 있다'); });
  if(cbuy.length!==es.length) bad.push('상인 칸 '+cbuy.length+'개 · twme.shop '+es.length+'개');
  cbuy.forEach(b=>{ const i=+b.dataset.cbuy,it=es[i]; if(!it){ bad.push('상인 칸 id '+i+'가 twme에 없다'); return; } if(!txt(b).includes(nm(it))) bad.push('상인 칸 '+i+' 「'+txt(b).slice(0,24)+'」 ≠ '+it.t+':'+nm(it));
    const dis=!!it.sold||(d.gold|0)<(it.price|0); if(!!b.disabled!==dis) bad.push('상인 칸 '+i+' 막힘 '+!!b.disabled+' · 팔림/증표로 본 막힘 '+dis); });
  const what=String((w&&w.what)||''),ch=(w&&!w.end&&Array.isArray(w.ch))?w.ch:[],expTv=/보상|상인/.test(what)?[]:ch.map((c,i)=>c.dis?-1:i).filter(i=>i>=0);
  const gotTv=tv.map(b=>+b.dataset.tv);
  if(JSON.stringify(gotTv)!==JSON.stringify(expTv)) bad.push('추천 단추 '+JSON.stringify(gotTv)+' · tw.ch로 본 것 '+JSON.stringify(expTv));
  tv.forEach(b=>{ const i=+b.dataset.tv,c=ch[i],box=b.closest('.bcard'); if(c&&box&&!txt(box).startsWith(String(c.t).replace(/\s+/g,' ').trim())) bad.push('추천 칸 '+i+' 제목이 tw.ch와 다르다'); });
  const sig=coopInfo.last?coopInfo.last.sig:null; if(tv.length&&w&&sig!==w.sig) bad.push('손님 sig '+sig+' · tw sig '+w.sig);
  return {bad,open:!!tw&&!tw.hidden,n:{crw:crw.length,cbuy:cbuy.length,tv:tv.length},floor:d?d.floor:null,sig:w?w.sig:null,what,rew:er.map(x=>x.t+':'+x.id),gold:d?d.gold:null,shop:es.map(x=>x.t+':'+x.id+(x.sold?':팔림':''))}; }
"""

# 손님 한 사람의 주머니(방장 쪽)
BAG_JS = "()=>{ const p=NET.players.find(x=>!x.host); if(!p) return null; const B=coBag(coSeatP(p)); return __T.N({pid:p.pid,rew:B.rew,rewN:B.rewN,shop:B.shop,gold:B.gold,pw:B.pw,picks:B.picks,gear:B.gear,hpB:B.hpB,atkB:B.atkB}); }"


def load_known():
    try:
        with open(KNOWN_PATH, encoding='utf-8') as f:
            return {k['id']: k for k in json.load(f).get('known', [])}
    except (OSError, ValueError):
        return {}


class Run:
    """한 판의 한 번 돌리기. 점검 결과(ok · 덧말)와 흐름 기록을 모은다."""

    def __init__(self, name, root, br):
        self.name, self.root, self.br = name, root, br
        self.srv = serve(root)
        self.ctx = None
        self.errors = []
        self.checks = []        # (id, ok, 이름, 덧말)
        self.flow = []          # 혼자 흐름: 화면마다 셈
        self.notes = []

    def close(self):
        try:
            if self.ctx:
                self.ctx.close()
        except Exception:
            pass
        self.srv.shutdown()

    def context(self):
        # 손가락이 아닌 390×844: 판을 열 때 화면 방향 고정(goOri)을 기다리지 않아 begin이 같은 evaluate 안에서 불린다
        if not self.ctx:
            self.ctx = new_context(self.br, '390x844', has_touch=False, is_mobile=False)
            self.ctx.add_init_script(PUMP_JS)
        return self.ctx

    def page(self, query='', fresh=True, name='시험', label=''):
        pg = self.context().new_page()
        boot(pg, self.srv.url, query, fresh=fresh, store=OPEN_STORE if fresh else None, name=name if fresh else None,
             errors=self.errors, label=label or self.name, settle=300)
        pg.evaluate(FC_JS)
        pg.evaluate(T_JS)
        return pg

    def check(self, cid, ok, title, note=''):
        self.checks.append((cid, bool(ok), title, '' if ok else str(note)))
        return ok


def flow_key(s):
    """흐름 지문에 넣는 것: 화면 종류 · 셈(TW) · 고를 것의 수와 막힌 칸 · 기록. 화면 글(제목 · 칸 글 · 단추 id)은 뺀다(새 화면에서 바뀌어도 되는 것)."""
    return {'kind': s.get('kind'), 'TW': s.get('TW'), 'best': s.get('best'), 'saved': s.get('saved'),
            'n': [len(s.get('rw', [])), len(s.get('path', [])), len(s.get('buy', []))],
            'dis': [c['i'] for c in s.get('buy', []) if c['dis']]}


def flow_fp(flow):
    return h16([[k, flow_key(s)] for k, s in flow])


def snap_ok(s):
    """화면의 고를 것이 셈(TW)과 맞는지. 틀린 것 목록."""
    bad, W = [], s.get('TW') or {}
    if s['kind'] == 'reward':
        R = W.get('rew') or []
        if len(s['rw']) != len(R):
            bad.append('보상 칸 %d개 · 셈 %d개' % (len(s['rw']), len(R)))
    elif s['kind'] == 'fork':
        if len(s['path']) != len(W.get('fork') or []):
            bad.append('길 칸 %d개 · 셈 %d개' % (len(s['path']), len(W.get('fork') or [])))
    elif s['kind'] == 'shop':
        S = W.get('shop') or []
        if len(s['buy']) != len(S):
            bad.append('상인 칸 %d개 · 셈 %d개' % (len(s['buy']), len(S)))
        for c in s['buy']:
            it = S[c['i']] if 0 <= c['i'] < len(S) else None
            if it and it.get('sold') and not c['dis']:
                bad.append('팔린 칸 %d이 눌린다' % c['i'])
    elif s['kind'] == 'floor':
        if 'tw-go' not in s['ids']:
            bad.append('「올라간다」가 없다')
    if not s['open']:
        bad.append('등반 창이 닫혀 있다')
    return bad


def names_ok(pg, s):
    """보상 · 상인 칸 제목에 셈의 이름이 들어 있는지(손님 화면과 같은 기준)."""
    return pg.evaluate("""(s)=>{ const bad=[],W=TW; if(!W) return bad;
        if(s.kind==='reward') s.rw.forEach(c=>{ const it=W.rew[c.i]; if(it&&!c.t.includes(__T.name(it))) bad.push('보상 칸 '+c.i+' 「'+c.t.slice(0,20)+'」 ≠ '+__T.name(it)); });
        if(s.kind==='shop') s.buy.forEach(c=>{ const it=W.shop[c.i]; if(it&&!c.t.includes(__T.name(it))) bad.push('상인 칸 '+c.i+' 「'+c.t.slice(0,20)+'」 ≠ '+__T.name(it)); });
        return bad; }""", s)


PATH_PREF = {2: ['horde', 'fight'], 3: ['elite', 'curse', 'fight'], 4: ['fight']}


def path_index(pg, floor):
    """길 고르기: 층마다 정해 둔 차례로(무리 · 정예 · 저주 · 평범). 싸움 길만."""
    return pg.evaluate("""(pref)=>{ const F=TW.fork||[]; const kind=n=>n.t!=='fight'?n.t:n.horde?'horde':n.elite?'elite':n.curse?'curse':'fight';
        for(const k of pref){ const i=F.findIndex(n=>kind(n)===k); if(i>=0) return i; } return F.findIndex(n=>n.t==='fight'); }""", PATH_PREF.get(floor, ['fight']))


def wait_screen(pg, js, ms=5000):
    return until(pg, js, ms, 50)


def shop_round(R, pg, who='혼자'):
    """상인: 증표를 넉넉히 채운 뒤(시험 준비) 아래쪽 칸 둘을 산다. 산 뒤 화면 높이 · 셈을 본다."""
    pg.evaluate("()=>{ if((TW.gold|0)<300){ TW.gold=300; twStore(); __T.reseed(700); towerScreen(); } }")
    s = pg.evaluate('()=>__T.snap()')
    R.flow.append(['상인', s])
    bad = snap_ok(s) + names_ok(pg, s)
    R.check('shop_cards', not bad, '%s · 상인 칸이 셈과 맞다' % who, '; '.join(bad))
    scroll_bad, bought = [], 0
    for k in range(2):
        st = pg.evaluate("""(k)=>{ const L=[...document.querySelectorAll('#tw-body [data-buy]')].filter(b=>!b.disabled);
            const it=b=>TW.shop[+b.getAttribute('data-buy')]; const A=L.filter(b=>(TW.gold|0)>=it(b).price);
            if(!A.length) return null; const b=A[Math.max(0,A.length-1-k)], sc=__T.scroller(b); const r0=b.getBoundingClientRect();
            const want=sc===document.scrollingElement?r0.top+scrollY-innerHeight*.45:sc.scrollTop+(r0.top-sc.getBoundingClientRect().top)-sc.clientHeight*.45;
            if(sc===document.scrollingElement) scrollTo(0,Math.max(0,want)); else sc.scrollTop=Math.max(0,want);
            const i=+b.getAttribute('data-buy'),x=it(b); return {i,price:x.price,gold:TW.gold|0,id:x.t+':'+x.id,sc:sc.id||sc.tagName,top:sc===document.scrollingElement?scrollY:sc.scrollTop,max:sc.scrollHeight-sc.clientHeight}; }""", k)
        if not st:
            R.check('shop_buy', False, '%s · 상인에서 둘 사기' % who, '살 수 있는 칸이 없다')
            break
        pg.wait_for_timeout(50)
        pg.evaluate("(i)=>__T.click('#tw-body [data-buy=\"'+i+'\"]')", st['i'])
        pg.wait_for_timeout(120)
        aft = pg.evaluate("""(st)=>{ const b=document.querySelector('#tw-body [data-buy="'+st.i+'"]'); const sc=b?__T.scroller(b):document.getElementById(st.sc)||document.scrollingElement;
            const it=TW.shop&&TW.shop[st.i]; return {gold:TW.gold|0,sold:!!(it&&it.sold),dis:!!(b&&b.disabled),top:sc===document.scrollingElement?scrollY:sc.scrollTop}; }""", st)
        ok_buy = aft['sold'] and aft['dis'] and aft['gold'] == st['gold'] - st['price']
        R.check('shop_buy', ok_buy, '%s · 상인에서 산 것이 셈에 든다(%d번째: %s)' % (who, k + 1, st['id']),
                '증표 %d → %d(값 %d) · 팔림 %s · 칸 막힘 %s' % (st['gold'], aft['gold'], st['price'], aft['sold'], aft['dis']))
        if abs(aft['top'] - st['top']) > 2:
            scroll_bad.append('%d번째: %d → %d' % (k + 1, round(st['top']), round(aft['top'])))
        bought += 1
        R.flow.append(['산 뒤', pg.evaluate('()=>__T.snap()')])
    R.check('shop_scroll', bought == 2 and not scroll_bad, '%s · 상인에서 산 뒤 화면 높이가 그대로다' % who,
            '산 뒤 화면 높이(scrollTop) ' + ', '.join(scroll_bad) if scroll_bad else '둘을 사지 못했다')
    pg.evaluate("()=>__T.click('#tw-shopout')")
    wait_screen(pg, "()=>!!(TW&&TW.fork)", 3000)


def solo(R):
    pg = R.page()
    try:
        pg.evaluate("()=>{ OPT.q='high'; sel.me='ross'; sel.meR=false; towerHome(); }")
        s = pg.evaluate('()=>__T.snap()')
        R.flow.append(['첫 화면', s])
        R.check('home', s['kind'] == 'home' and s['open'] and 'tw-new' in s['ids'], '혼자 · 첫 화면(오르기 시작)', '%s · 단추 %s' % (s['kind'], s['ids']))
        pg.evaluate("()=>__T.click('#tw-new')")
        wait_screen(pg, "()=>!!(TW&&TW.next)")
        shop_done = False
        for f in range(1, 6):
            s = pg.evaluate('()=>__T.snap()')
            R.flow.append(['%d층' % f, s])
            bad = snap_ok(s)
            R.check('floor', s['kind'] == 'floor' and not bad and (s['TW'] or {}).get('floor') == f, '혼자 · %d층 화면' % f, '; '.join(bad) or s['kind'])
            r = pg.evaluate('()=>__T.fight(false)')
            if r.get('err') or not r.get('over') or r.get('w') != 0:
                R.check('fight', False, '혼자 · %d층 싸움' % f, r)
                return
            if not wait_screen(pg, "()=>!document.getElementById('tower').hidden&&!!TW&&!!TW.rew", 5000):
                R.check('reward', False, '혼자 · %d층 돌파 보상 화면' % f, pg.evaluate('()=>__T.snap()')['kind'])
                return
            picks = 0
            while pg.evaluate("()=>!!(TW&&TW.rew)") and picks < 4:
                s = pg.evaluate('()=>__T.snap()')
                R.flow.append(['%d층 돌파 보상' % f, s])
                bad = snap_ok(s) + names_ok(pg, s)
                R.check('reward', s['kind'] == 'reward' and not bad, '혼자 · %d층 돌파 보상 칸이 셈과 맞다' % f, '; '.join(bad))
                n = len(s['rw']) or 1
                k = (f + picks) % n
                want = (s['TW'].get('rew') or [{}])[k]
                pg.evaluate("(k)=>__T.click('#tw-body [data-rw=\"'+k+'\"]')", k)
                pg.wait_for_timeout(60)
                got = pg.evaluate("""(it)=>{ const L=TW.picks||[]; return L.length?L[L.length-1]:''; }""", want)
                nm = pg.evaluate("(it)=>__T.name(it)", want)
                R.check('reward_take', bool(nm) and nm in got, '혼자 · %d층 고른 보상이 셈에 든다' % f, '고른 것 %s · 얻은 것 기록 %s' % (nm, got))
                picks += 1
            if f == 5:
                break
            # 길: 상인을 한 번 들른다(없으면 4층 길에서 상인 칸을 하나 넣는다 · 시험 준비)
            if not wait_screen(pg, "()=>!!(TW&&(TW.fork||TW.next))", 3000):
                R.check('fork', False, '혼자 · %d층 길 화면' % (f + 1), pg.evaluate('()=>__T.snap()')['kind'])
                return
            if pg.evaluate("()=>!!TW.fork"):
                s = pg.evaluate('()=>__T.snap()')
                R.flow.append(['%d층 길' % (f + 1), s])
                bad = snap_ok(s)
                R.check('fork', not bad, '혼자 · %d층으로 가는 길 칸이 셈과 맞다' % (f + 1), '; '.join(bad))
                if not shop_done:
                    has_shop = pg.evaluate("()=>TW.fork.findIndex(n=>n.t==='shop')")
                    if has_shop < 0 and f + 1 == 4:
                        pg.evaluate("()=>{ TW.fork.push({t:'shop'}); twStore(); __T.reseed(701); towerScreen(); }")
                        R.notes.append('혼자: 4층 길에 상인이 없어 상인 칸을 하나 넣었다(시험 준비)')
                        has_shop = pg.evaluate("()=>TW.fork.findIndex(n=>n.t==='shop')")
                    if has_shop >= 0:
                        pg.evaluate("(i)=>__T.click('#tw-body [data-path=\"'+i+'\"]')", has_shop)
                        if wait_screen(pg, "()=>!!(TW&&TW.shop)", 3000):
                            shop_round(R, pg)
                        else:
                            R.check('shop', False, '혼자 · 상인 화면', pg.evaluate('()=>__T.snap()')['kind'])
                        shop_done = True
                i = path_index(pg, f + 1)
                pg.evaluate("(i)=>__T.click('#tw-body [data-path=\"'+i+'\"]')", i)
                wait_screen(pg, "()=>!!(TW&&TW.next&&!TW.fork)", 3000)
        R.check('shop_visit', shop_done, '혼자 · 상인을 들렀다', '상인을 들르지 못했다')
        # 6층: 고르고 올라가 쓰러진다
        if pg.evaluate("()=>!!(TW&&TW.fork)"):
            pg.evaluate("(i)=>__T.click('#tw-body [data-path=\"'+i+'\"]')", path_index(pg, 6))
        wait_screen(pg, "()=>!!(TW&&TW.next&&!TW.fork)", 3000)
        s = pg.evaluate('()=>__T.snap()')
        R.flow.append(['6층', s])
        r = pg.evaluate('()=>__T.fight(true)')
        if r.get('err') or not r.get('over') or r.get('w') != 1:
            R.check('lost', False, '혼자 · 6층에서 쓰러짐', r)
            return
        ok = wait_screen(pg, "()=>!!document.getElementById('tw-again')&&!document.getElementById('tower').hidden", 5000)
        s = pg.evaluate('()=>__T.snap()')
        R.flow.append(['쓰러짐', s])
        R.check('lost', ok and s['kind'] == 'lost' and '쓰러졌다' in s['h1'] and not s['saved'] and s['best'] == 5,
                '혼자 · 6층에서 쓰러진 화면(기록 5층 · 이어 하기 지움)', '%s · 「%s」 · 저장 남음 %s · 최고 %s층' % (s['kind'], s['h1'], s['saved'], s['best']))
        pg.evaluate("()=>__T.click('#tw-again')")
        wait_screen(pg, "()=>!!(TW&&TW.next)", 3000)
        s = pg.evaluate('()=>__T.snap()')
        R.flow.append(['새로 오르기', s])
        W = s['TW'] or {}
        R.check('again', s['kind'] == 'floor' and W.get('floor') == 1 and not W.get('pw') and s['saved'],
                '혼자 · 새로 오르기(1층 · 권능 없음 · 저장됨)', '%s · %s층 · 권능 %s · 저장 %s' % (s['kind'], W.get('floor'), W.get('pw'), s['saved']))
    finally:
        pg.close()


def relink(H, G):
    """손님 연결이 끊겼다 다시 이어진다(방장 쪽 닫힘이 먼저). 새 번호로 다시 붙으면 True."""
    old = G.evaluate('()=>NET.pid')
    H.evaluate('pid=>hostGone(pid)', old)
    H.wait_for_timeout(300)
    G.evaluate("()=>clientLost('시험: 연결이 끊겼다', true)")
    back = until(G, 'o=>NET.client&&!!NET.tx&&NET.pid!==o&&NET.players.some(p=>p.pid===NET.pid)', 8000, arg=old)
    return back


def gview(R, G, H, label, cid='coop_view'):
    """손님 화면의 고를 것이 받은 tw · twme와 맞는지, 그 tw · twme가 방장의 셈과 맞는지."""
    g = G.evaluate(GCHK_JS)
    hs = H.evaluate("""()=>{ const p=NET.players.find(x=>!x.host); const me=p?coState(p):null; return {sig:typeof TV!=='undefined'?TV.sig:null,
        rew:me&&me.rew?me.rew.map(x=>x.t+':'+x.id):[],shop:me&&me.shop?me.shop.map(x=>x.t+':'+x.id+(x.sold?':팔림':'')):[],gold:me?me.gold:null,floor:TW?TW.floor:null}; }""")
    bad = list(g['bad'])
    if g['rew'] != hs['rew']:
        bad.append('손님이 받은 보상 %s · 방장 셈 %s' % (g['rew'], hs['rew']))
    if g['shop'] != hs['shop']:
        bad.append('손님이 받은 상인 %s · 방장 셈 %s' % (g['shop'], hs['shop']))
    if g['n']['tv'] and g['sig'] != hs['sig']:
        bad.append('추천 sig: 손님 %s · 방장 %s' % (g['sig'], hs['sig']))
    if not g['open']:
        bad.append('손님 등반 창이 닫혀 있다')
    R.check(cid, not bad, '함께 · %s: 손님 화면(보상 %d · 상인 %d · 추천 %d)이 tw · twme · 방장 셈과 맞다' % (label, g['n']['crw'], g['n']['cbuy'], g['n']['tv']), '; '.join(bad))
    return g


def gsync(G, H, ms=4000):
    """손님이 방장이 보낸 tw · twme · twsk를 모두 받을 때까지 기다린다(보낸 수 = 받은 수, 녹화를 건 뒤부터 센다)."""
    want = H.evaluate("()=>{ const o={tw:0,twme:0,twsk:0}; for(const x of __M.log) if(x[0]==='out') o[x[2].t]++; return o; }")
    return until(G, "(w)=>['tw','twme','twsk'].every(k=>((__GM.n[k]||0)-(__GM.base[k]||0))>=w[k])", ms, 30, arg=want)


def idle_count(H, G, label, sec):
    """아무것도 하지 않고 sec초 동안 방장이 보낸 tw · twme 수."""
    H.wait_for_timeout(1200)        # 방금 한 일의 뒤 알림(0.25 · 0.4초 뒤 다시 알리기 등)이 지나가도록
    n0 = H.evaluate("()=>__M.log.length")
    G.wait_for_timeout(int(sec * 1000))
    c = H.evaluate("(n0)=>{ const L=__M.log.slice(n0).filter(x=>x[0]==='out'); return {tw:L.filter(x=>x[2].t==='tw').length,twme:L.filter(x=>x[2].t==='twme').length}; }", n0)
    return dict(c, sec=sec, at=label)


def coop(R, idle_s, short_idle=3):
    H = R.page('?bc', name='방장', label=R.name + ' 방장')
    G = None
    out = {}
    try:
        H.evaluate("()=>{ OPT.q='high'; PF.open=true; sel.me='ross'; sel.meR=false; $('n-host').click(); }")
        if not until(H, '()=>NET.host&&!!NET.code', 8000):
            R.check('coop_room', False, '함께 · 방 만들기', '방이 열리지 않았다')
            return out
        code = H.evaluate('()=>NET.code')
        G = R.page('?bc&room=' + code, fresh=False, label=R.name + ' 손님')
        G.evaluate(GREC_JS)
        G.evaluate("()=>{ const n=document.getElementById('n-name'); if(n) n.value='손님'; PF.open=true; $('n-join').click(); }")
        if not R.check('coop_room', until(G, '()=>NET.client&&NET.players.length>1', 8000), '함께 · 손님이 방에 들어온다', '들어오지 못했다'):
            return out
        G.evaluate("()=>{ slot='me'; pickCh('ei'); }")
        pids = [G.evaluate('()=>NET.pid')]      # 손님 연결 번호(다시 들어오면 바뀐다) · 메시지를 뜻으로 볼 때 지운다
        H.wait_for_timeout(700)
        H.evaluate(REC_JS)
        G.evaluate("()=>{ __GM.base=Object.assign({},__GM.n); }")
        H.evaluate("()=>{ towerHome(); __T.click('#tw-new'); }")
        wait_screen(H, "()=>!!(TW&&TW.next)", 3000)
        gsync(G, H)
        gview(R, G, H, '1층 화면')
        # 4. 가만히: 방장이 다시 보내는 tw · twme 수(1층 화면 idle_s초)
        out['idle'] = [idle_count(H, G, '1층 화면', idle_s)]
        shop_done = False
        for f in range(1, 6):
            r = H.evaluate('()=>__T.fight(false)')
            if r.get('err') or not r.get('over') or r.get('w') != 0:
                R.check('coop_fight', False, '함께 · %d층 싸움' % f, r)
                return out
            if not wait_screen(H, "()=>!document.getElementById('tower').hidden&&!!TW&&!!TW.rew", 5000):
                R.check('coop_fight', False, '함께 · %d층 돌파 뒤 방장 보상 화면' % f, H.evaluate('()=>__T.snap()')['kind'])
                return out
            until(G, "()=>!running&&!!NET.twMe&&!!NET.twMe.rew&&!document.getElementById('tower').hidden", 5000, 50)
            gsync(G, H)
            g = gview(R, G, H, '%d층 돌파 보상' % f)
            if f == 1:
                out['idle'].append(idle_count(H, G, '손님이 보상을 고르는 중', short_idle))
                # 손님이 보상을 고르는 중에 끊겼다 다시 들어온다 → 같은 보상이 다시 보이는지
                before = g['rew']
                back = relink(H, G)
                pids.append(G.evaluate('()=>NET.pid'))
                ok = back and until(G, "()=>!!NET.twMe&&!!NET.twMe.rew&&!document.getElementById('tower').hidden&&document.querySelectorAll('[data-crw]').length>0", 6000, 50)
                gsync(G, H)
                g2 = G.evaluate(GCHK_JS)
                R.check('coop_relink', bool(ok) and g2['rew'] == before and not g2['bad'], '함께 · 보상을 고르는 중에 손님이 다시 들어오면 같은 보상이 다시 보인다',
                        '다시 붙음 %s · 전 %s · 뒤 %s · %s' % (back, before, g2['rew'], '; '.join(g2['bad'])))
            # 방장 화면을 아래로 내려 둔 채 손님이 고른다 → 방장 화면 높이
            top0 = H.evaluate("()=>{ const b=document.querySelector('#tw-body [data-rw]'); const sc=b?__T.scroller(b):document.getElementById('tower'); sc.scrollTop=Math.min(220,sc.scrollHeight-sc.clientHeight); return {id:sc.id,top:sc.scrollTop}; }")
            nb = len(g['rew']) or 1
            k = f % nb
            want = g['rew'][k] if g['rew'] else ''
            bag0 = H.evaluate(BAG_JS)
            G.evaluate("(k)=>{ const b=document.querySelector('[data-crw=\"'+k+'\"]'); if(b) b.click(); }", k)
            got = until(H, "(n)=>{ const p=NET.players.find(x=>!x.host); const B=p&&coBag(coSeatP(p)); return !!B&&(B.picks||[]).length>n; }", 4000, 50, arg=len(bag0['picks'] or []))
            bag1 = H.evaluate(BAG_JS)
            nm = H.evaluate("(s)=>{ const [t,...r]=s.split(':'); return __T.name({t,id:r.join(':')}); }", want) if want else ''
            R.check('coop_pick', got and nm and nm in (bag1['picks'] or [''])[-1], '함께 · %d층 손님이 고른 보상이 방장에 닿는다' % f,
                    '고른 것 %s · 방장 쪽 얻은 것 %s' % (nm, (bag1['picks'] or [])[-3:]))
            H.wait_for_timeout(200)
            top1 = H.evaluate("(id)=>{ const sc=document.getElementById(id)||document.getElementById('tower'); return sc.scrollTop; }", top0['id'])
            if top0['top'] > 0:
                R.check('coop_host_scroll', abs(top1 - top0['top']) <= 2, '함께 · 손님이 고를 때 방장 화면 높이가 그대로다',
                        '%s scrollTop %d → %d' % (top0['id'] or '창', top0['top'], top1))
            gsync(G, H)
            gview(R, G, H, '%d층 손님이 고른 뒤' % f)
            # 방장이 고른다
            while H.evaluate("()=>!!(TW&&TW.rew)"):
                H.evaluate("(k)=>__T.click('#tw-body [data-rw=\"'+k+'\"]')", f % max(1, H.evaluate("()=>TW.rew.length")))
                H.wait_for_timeout(60)
            if f == 5:
                gsync(G, H)
                break
            wait_screen(H, "()=>!!(TW&&(TW.fork||TW.next))", 3000)
            if H.evaluate("()=>!!TW.fork"):
                gsync(G, H)
                g = gview(R, G, H, '%d층으로 가는 길' % (f + 1))
                if f == 1:
                    out['idle'].append(idle_count(H, G, '길 고르기', short_idle))
                # 손님이 길을 추천한다 → 방장 쪽 표
                if g['n']['tv']:
                    tvk = G.evaluate("()=>{ const L=[...document.querySelectorAll('[data-tv]')]; return +L[L.length-1].dataset.tv; }")
                    G.evaluate("(k)=>{ const b=document.querySelector('[data-tv=\"'+k+'\"]'); if(b) b.click(); }", tvk)
                    ok = until(H, "(k)=>{ const p=NET.players.find(x=>!x.host); return !!p&&TV.v[p.pid]===k; }", 4000, 50, arg=tvk)
                    gsync(G, H)
                    pressed = until(G, "(k)=>{ const b=document.querySelector('[data-tv=\"'+k+'\"]'); return !!b&&b.getAttribute('aria-pressed')==='true'; }", 3000, 50, arg=tvk)
                    R.check('coop_vote', ok and pressed, '함께 · %d층 길 추천이 방장에 닿고 손님 단추가 눌린 꼴이 된다' % (f + 1), '방장 표 %s · 손님 단추 %s' % (ok, pressed))
                if not shop_done:
                    i = H.evaluate("()=>TW.fork.findIndex(n=>n.t==='shop')")
                    if i < 0 and f + 1 == 4:
                        H.evaluate("()=>{ TW.fork.push({t:'shop'}); twStore(); __T.reseed(702); towerScreen(); }")
                        R.notes.append('함께: 4층 길에 상인이 없어 상인 칸을 하나 넣었다(시험 준비)')
                        i = H.evaluate("()=>TW.fork.findIndex(n=>n.t==='shop')")
                    if i >= 0:
                        H.evaluate("()=>{ const p=NET.players.find(x=>!x.host); if(p){ const B=coBag(coSeatP(p)); if((B.gold|0)<300) B.gold=300; } if((TW.gold|0)<300) TW.gold=300; twStore(); }")
                        H.evaluate("(i)=>__T.click('#tw-body [data-path=\"'+i+'\"]')", i)
                        wait_screen(H, "()=>!!(TW&&TW.shop)", 3000)
                        until(G, "()=>!!NET.twMe&&!!NET.twMe.shop", 4000, 50)
                        gsync(G, H)
                        gview(R, G, H, '상인')
                        for n in range(2):
                            bag0 = H.evaluate(BAG_JS)
                            ci = G.evaluate("(n)=>{ const L=[...document.querySelectorAll('[data-cbuy]')].filter(b=>!b.disabled); if(!L.length) return -1; return +L[Math.max(0,L.length-1-n)].dataset.cbuy; }", n)
                            if ci < 0:
                                R.check('coop_buy', False, '함께 · 손님이 상인에서 산다', '살 수 있는 칸이 없다')
                                break
                            price = bag0['shop'][ci]['price']
                            G.evaluate("(i)=>{ const b=document.querySelector('[data-cbuy=\"'+i+'\"]'); if(b) b.click(); }", ci)
                            ok = until(H, "(i)=>{ const p=NET.players.find(x=>!x.host); const B=p&&coBag(coSeatP(p)); return !!B&&!!B.shop&&!!B.shop[i]&&!!B.shop[i].sold; }", 4000, 50, arg=ci)
                            bag1 = H.evaluate(BAG_JS)
                            R.check('coop_buy', ok and bag1['gold'] == bag0['gold'] - price, '함께 · 손님이 상인에서 산 것(%d번째)이 방장에 닿는다' % (n + 1),
                                    '팔림 %s · 증표 %s → %s(값 %s)' % (ok, bag0['gold'], bag1['gold'], price))
                            gsync(G, H)
                            gview(R, G, H, '상인에서 %d번째를 산 뒤' % (n + 1))
                        H.evaluate("()=>__T.click('#tw-shopout')")
                        wait_screen(H, "()=>!!(TW&&TW.fork)", 3000)
                        gsync(G, H)
                        shop_done = True
                i = path_index(H, f + 1)
                H.evaluate("(i)=>__T.click('#tw-body [data-path=\"'+i+'\"]')", i)
                wait_screen(H, "()=>!!(TW&&TW.next&&!TW.fork)", 3000)
            gsync(G, H)
            gview(R, G, H, '%d층 화면' % (f + 1))
        R.check('coop_shop', shop_done, '함께 · 상인을 들렀다', '상인을 들르지 못했다')
        H.wait_for_timeout(400)
        out['done'] = True
    finally:
        # 중간에 멈춰도 그때까지 녹화한 것은 남긴다(3번은 끝까지 돈 때만 견준다)
        try:
            if H and G and 'code' in locals():
                out['log'] = H.evaluate("()=>window.__M?__M.log:[]")
                out['pids'] = sorted(set(H.evaluate("()=>NET.players.map(p=>p.pid)") + G.evaluate("()=>[NET.pid]") + pids) - {'host'})
                out['code'] = code
        except Exception:
            pass
        for pg in (G, H):
            if pg:
                try:
                    pg.close()
                except Exception:
                    pass
    return out


VOLATILE_KEYS = {'ts', 'at', 'when', 'since', 't0'}


def norm_msg(d, pids, code):
    """메시지를 뜻으로: 열쇠 정렬 · 시각(열쇠 ts 등 · 1e12보다 큰 수) · 연결 번호 · 방 번호를 뺀다."""
    if isinstance(d, dict):
        return {k: norm_msg(v, pids, code) for k, v in sorted(d.items()) if k not in VOLATILE_KEYS}
    if isinstance(d, list):
        return [norm_msg(x, pids, code) for x in d]
    if isinstance(d, str):
        if d in pids:
            return '<연결>'
        return d.replace(code, '<방>') if code else d
    if isinstance(d, (int, float)) and not isinstance(d, bool):
        if d > 1e12:
            return 'T'
        return round(d, 4) if isinstance(d, float) else d
    return d


def semantic(log, pids, code):
    """메시지를 종류마다 뜻으로 줄 세운다. 같은 것이 잇달아 오면 하나로(다시 보낸 횟수 · 때는 보지 않는다. 그것은 4번이 본다).
    tw.ch의 p(설명 글) · col(테두리 색)은 방장 화면에서 긁은 꾸밈이라 뺀다. a · t · dis와 sig는 둔다(손님 추천이 이것으로 맞춰진다)."""
    out = {}
    for way, t, d in log:
        k = d.get('t')
        if k == 'tw' and isinstance(d.get('ch'), list):
            d = dict(d, ch=[{x: c.get(x) for x in ('a', 't', 'dis')} if isinstance(c, dict) else c for c in d['ch']])
        nd = norm_msg(d, set(pids), code)
        seq = out.setdefault(k, [])
        if not seq or seq[-1] != nd:
            seq.append(nd)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--prev', default=None, help='견줄 앞 판: 사본 폴더 또는 git:참조(예: git:main). 주지 않으면 tlib.PREV_DEFAULT(AETHER_PREV 또는 git:main)'
                    '이고, 그것을 찾지 못하면 앞 판 견주기를 건너뛴다')
    ap.add_argument('--no-prev', action='store_true', help='앞 판 없이 지금 판만 본다')
    ap.add_argument('--root', default='', help='점검할 폴더(기본은 이 저장소)')
    ap.add_argument('--quick', action='store_true', help='짧게(가만히 5 · 2 · 2초)')
    ap.add_argument('--idle', type=float, default=0, help='1층 화면에서 가만히 둘 초(기본 10 · --quick 5)')
    ap.add_argument('--twice', action='store_true', help='지금 판을 한 번 더 돌려 같은지도 본다(도구 흔들림 점검)')
    ap.add_argument('--strict', action='store_true', help='알려진 문제도 실패로 친다')
    ap.add_argument('--only', default='', help='고른 점검만(1 혼자 · 2 함께 · 3 · 4는 2와 함께)')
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
    only = set(x.strip() for x in a.only.split(',') if x.strip()) or {'1', '2', '3', '4'}
    if only & {'3', '4'}:
        only.add('2')
    idle_s = a.idle or (5 if a.quick else 10)
    known = load_known()
    t_start = time.time()

    sides = [('지금', root)] + ([('앞 판', prev)] if prev else []) + ([('지금 다시', root)] if a.twice else [])
    RES = {}
    with sync_playwright() as p:
        br = launch(p)
        for nm, rt in sides:
            R = Run(nm, rt, br)
            t0 = time.time()
            co = {}
            try:
                if '1' in only:
                    try:
                        solo(R)
                    except Exception as e:
                        R.check('solo_run', False, '혼자 등반을 끝까지 돌린다', str(e).split('\n')[0][:300])
                if '2' in only:
                    try:
                        co = coop(R, idle_s, 2 if a.quick else 3)
                    except Exception as e:
                        R.check('coop_run', False, '함께 등반을 끝까지 돌린다', str(e).split('\n')[0][:300])
            finally:
                R.close()
            RES[nm] = {'checks': R.checks, 'flow': R.flow, 'notes': R.notes, 'errors': R.errors[:20], 'coop': co}
            print('  %s: 다 돌렸다(%.0f초)' % (nm, time.time() - t0), flush=True)
        br.close()

    lines, fails, known_out = [], [], []
    cur = RES['지금']
    lines.append('지금: %s' % root + (' · 앞 판: %s' % prev_label(prev) if prev else ' · 앞 판 없음(견주기 건너뜀)'))
    if why:
        lines.append(why)
    others = [nm for nm in ('앞 판', '지금 다시') if nm in RES]

    def verdict(cid, ok, label, note):
        """알려진 문제면 「알려진 문제」로 돌린다. 알려진 문제에 expect(정규식)가 있으면, 실패 글(note)이 그 꼴일 때만 알려진 것이다
        (예: 화면 높이가 0으로 튄다). 다른 모습의 실패는 새 실패로 친다(알려진 문제가 다른 고장을 덮지 않게)."""
        if cid in known:
            pat = known[cid].get('expect')
            outside = bool(pat) and not ok and not re.fullmatch(pat, note or '')
            known_out.append({'id': cid, 'name': known[cid].get('name', label), 'ok': ok, 'note': note, 'outside': outside})
            if ok:
                return '  ✓ ', False
            if outside:
                return '  ✗(알려진 문제와 다른 모습) ', True
            return '  ✗(알려진 문제) ', bool(a.strict)
        return ('  ✓ ' if ok else '  ✗ '), not ok

    def show_checks(prefix, title):
        L = [c for c in cur['checks'] if (c[0].startswith('coop') if prefix == 'coop' else not c[0].startswith('coop'))]
        if not L:
            return
        lines.append(title)
        # 같은 id · 같은 이름이 여러 번 맞으면 한 줄로(틀린 것은 하나씩)
        seen, badg = {}, {}
        for cid, ok, name, note in L:
            if ok:
                seen.setdefault(cid, []).append(name)
                continue
            badg.setdefault((cid, name, note), 0)
            badg[(cid, name, note)] += 1
        for (cid, name, note), n in badg.items():
            head, bad = verdict(cid, False, name, note)
            lines.append(head + name + (' (%d번)' % n if n > 1 else '') + (' — ' + note if note else ''))
            if bad:
                fails.append(name)
        for cid, names in seen.items():
            if any(c[0] == cid and not c[1] for c in L):
                continue
            head, _ = verdict(cid, True, names[0], '')
            lines.append(head + (names[0] if len(names) == 1 else '%s 외 %d번' % (names[0], len(names) - 1)))
        for nm in others:
            bad_o = [c for c in RES[nm]['checks'] if not c[1] and (c[0].startswith('coop') if prefix == 'coop' else not c[0].startswith('coop'))]
            lines.append('  (%s: %d가지 가운데 %d가지 틀림%s)' % (nm, len([c for c in RES[nm]['checks'] if (c[0].startswith('coop') if prefix == 'coop' else not c[0].startswith('coop'))]),
                                                              len(bad_o), (' — ' + '; '.join(sorted(set(c[2] for c in bad_o)))[:300]) if bad_o else ''))

    if '1' in only:
        show_checks('solo', '\n1. 혼자 5층 (보상 · 길 · 상인 둘 · 쓰러짐 · 새로 오르기)')
        fp = flow_fp(cur['flow'])
        notes = []
        for other in others:
            of = RES[other]['flow']
            if flow_fp(of) != fp:
                where = '화면 수 %d → %d' % (len(of), len(cur['flow']))
                for (k1, s1), (k2, s2) in zip(of, cur['flow']):
                    if h16(flow_key(s1)) != h16(flow_key(s2)) or k1 != k2:
                        where = '「%s」 화면부터: %s' % (k2, ' / '.join(diff_paths(flow_key(s1), flow_key(s2), limit=4)))
                        break
                notes.append('%s 다르다 — %s' % (jo(other, '과/와'), where))
        ok = not notes
        lines.append(('  ✓ ' if ok else '  ✗ ') + '혼자 흐름(화면 %d개의 고를 것 · 셈) 지문 %s%s' % (
            len(cur['flow']), fp, (' — ' + ' · '.join(notes)) if notes else (' · ' + ' · '.join(jo(x, '과/와') + ' 같음' for x in others) if others else '')))
        if not ok:
            fails.append('혼자 흐름이 앞 판과 다르다')
        for n in cur['notes']:
            if n.startswith('혼자'):
                lines.append('  · ' + n)

    if '2' in only:
        show_checks('coop', '\n2. 함께 5층 (?bc 방장 + 손님)')
        for n in cur['notes']:
            if n.startswith('함께'):
                lines.append('  · ' + n)

    if '3' in only:
        lines.append('\n3. 메시지 녹화 (tw · twme · twsk · twc · twv를 뜻으로)')
        sem = {}
        for nm in RES:
            co = RES[nm]['coop']
            sem[nm] = semantic(co.get('log') or [], co.get('pids') or [], co.get('code') or '') if co.get('log') and co.get('done') else None
        c = sem.get('지금')
        if not c:
            lines.append('  ✗ 녹화한 것이 없다(함께 등반이 끝까지 돌지 않았다)')
            fails.append('메시지 녹화')
        else:
            raw = len(cur['coop']['log'])
            lines.append('  보낸 · 받은 것 %d개 → 뜻으로 %s' % (raw, ' · '.join('%s %d' % (k, len(v)) for k, v in sorted(c.items()))))
            for other in others:
                o = sem.get(other)
                if not o:
                    lines.append('  ✗ %s: 녹화한 것이 없다' % other)
                    fails.append('메시지 녹화 · ' + other)
                    continue
                bad = []
                for k in sorted(set(c) | set(o)):
                    A, B = o.get(k, []), c.get(k, [])
                    if A == B:
                        continue
                    where = '%s: %d개 → %d개' % (k, len(A), len(B))
                    for i, (x, y) in enumerate(zip(A, B)):
                        if x != y:
                            where = '%s %d번째부터: %s' % (k, i + 1, ' / '.join(diff_paths(x, y, limit=3)))
                            break
                    bad.append(where)
                if bad:
                    lines.append('  ✗ %s 다르다 — %s' % (jo(other, '과/와'), ' · '.join(bad[:4])))
                    fails.append('메시지 녹화가 %s 다르다' % jo(other, '과/와'))
                else:
                    lines.append('  ✓ %s 같다' % jo(other, '과/와'))

    if '4' in only:
        lines.append('\n4. 가만히 (방장이 tw · twme를 다시 보내는 수 · 계획은 0)')
        k = known.get('idle_resend') or {}
        base = k.get('base')
        for nm in RES:
            L = (RES[nm]['coop'] or {}).get('idle') or []
            if not L:
                lines.append('  ✗ %s: 재지 못했다' % nm)
                if nm == '지금':
                    fails.append('가만히')
                continue
            parts = ['%s %g초: tw %d · twme %d' % (x['at'], x['sec'], x['tw'], x['twme']) for x in L]
            n = sum(x['tw'] + x['twme'] for x in L)
            if nm != '지금':
                lines.append('  · %s: %s' % (nm, ' · '.join(parts)))
                continue
            if n == 0:
                head, _ = verdict('idle_resend', True, '가만히', '') if 'idle_resend' in known else ('  ✓ ', False)
                lines.append(head + '%s: 다시 보낸 것 없음 (%s)' % (nm, ' · '.join(parts)))
            elif base is not None and n <= base:
                head, bad = verdict('idle_resend', False, '가만히', '')
                lines.append(head + '%s: %s (기준 %d · 뒤 단계에서 0으로 만든다)' % (nm, ' · '.join(parts), base))
                if bad:
                    fails.append('가만히 있을 때 다시 보냄 %d번' % n)
            else:
                lines.append('  ✗ %s: %s — 가만히 있는데 다시 보낸다%s' % (nm, ' · '.join(parts), '' if base is None else ' (기준 %d보다 많다)' % base))
                fails.append('가만히 있을 때 다시 보냄 %d번' % n)

    if known_out:
        lines.append('\n알려진 문제(tools/tower_known.json · %s):' % ('실패로 친다' if a.strict else '결과만 적는다 · --strict면 실패'))
        seen = set()
        for k in known_out:
            if k['id'] in seen:
                continue
            seen.add(k['id'])
            ok = all(x['ok'] for x in known_out if x['id'] == k['id'])
            odd = [x['note'] for x in known_out if x['id'] == k['id'] and x.get('outside')]
            lines.append(('  ✓ 고쳐짐(목록에서 지울 때) ' if ok else '  ✗ ') + k['name']
                         + (' — 알려진 모습과 다른 실패가 있다: %s' % odd[0][:160] if odd else ''))
    errs = [e for nm in RES for e in RES[nm]['errors']]
    if errs:
        lines.append('\n화면 오류:')
        lines += ['  - ' + e for e in errs[:10]]
        fails.append('화면 오류 %d건' % len(errs))
    lines.append('\n걸린 시간 %.0f초' % (time.time() - t_start))
    if fails:
        lines.append('실패 까닭: ' + ', '.join(dict.fromkeys(fails)))
    data = {'root': root, 'prev': prev_label(prev) if prev else '', 'quick': a.quick, 'idle': idle_s, 'only': sorted(only), 'strict': a.strict,
            'fails': list(dict.fromkeys(fails)), 'known': known_out,
            'checks': {nm: [list(c) for c in RES[nm]['checks']] for nm in RES},
            'flow_fp': {nm: flow_fp(RES[nm]['flow']) for nm in RES},
            'idle_count': {nm: (RES[nm]['coop'] or {}).get('idle') for nm in RES},
            'raw': RES}
    sys.exit(report('tower_check', not fails, lines, a.json, data))


if __name__ == '__main__':
    main()
