"""에테르 화면 정적 점검(ui_lint). 브라우저 없이 코드만 훑어 몇 초 안에 끝난다.

화면 리빌딩(새 화면은 ui/ 폴더) 동안 옛 코드의 '나쁜 버릇'이 다시 늘지 않는지,
새 코드(ui/)가 지킬 규칙을 지키는지, 게임 전체가 깨지기 쉬운 자리를 건드리지 않았는지 본다.

1. 톱니(옛 코드: ui/ 밖 + ui/legacy.css) — tools/ui_lint_base.json 기준보다 늘면 실패, 줄면 통과(--update로 기준을 낮춘다)
   감싸기 · 다시 정의(겹 지도와 같은 수) · JS가 넣는 <style> 수와 글자 수 · innerHTML 이어 붙이기 ·
   innerHTML에 글자 그대로가 아닌 값을 넣는 곳(이름에 담아 넣어도 센다) · Math.random 부르는 곳(셈 난수의 차례) ·
   setInterval · z-index · 인라인 style · !important · 색 직접값(CSS) · 대체 없는 color-mix ·
   열쇠를 알 수 없는 저장 읽기/쓰기 · 문서 전체에 거는 누름 처리기
2. ui/ 새 코드에만 거는 금지(ui/ 폴더가 없으면 건너뛴다. ui/legacy.css는 옛 CSS라 톱니로만 본다)
   Math.random(Math?.random · window.Math.random 포함) · Math를 값으로 쓰기(다른 이름에 담기 · 구조 분해) ·
   맨 위 선언(즉시 실행 함수 밖 const/let/var/class/function) · 선언 없이 만드는 새 전역 ·
   innerHTML · outerHTML · insertAdjacentHTML에는 UI.h`…` · UI.raw(…) · 끼움 없는 글, 그런 것끼리 + · ?: 로 묶은 것,
   목록.map(x=>UI.h`…`).join(…), 그런 값만 담은 이름만 넣는다(그 밖은 알 수 없는 값이라 실패) · @layer · :has( ·
   앞 줄에 단색 대체 없는 color-mix · 1초 미만(또는 수를 알 수 없는) setInterval · 계약에 없는 저장 열쇠 ·
   열쇠를 알 수 없는 저장 읽기/쓰기 · 인라인 onclick=
3. 저장소 전체
   (1) 맨 위 const로 선언된 이름에 다시 넣는 줄(그 줄에서 오류가 나 그 뒤가 안 돈다) · window.X에 넣는 줄(전역 const는 안 바뀐다) ·
       여러 파일이 같은 전역 이름을 다시 선언(뒤 파일이 통째로 안 읽힌다)
   (2) 저장 열쇠(localStorage · sessionStorage)가 SAVEKEYS(game/meta.js 배열 + SAVEKEYS.push) 또는
       기기 전용 목록(tools/ui_contract.json storage)에 있는지 — 새 열쇠면 실패. document.cookie는 어디서든 실패(쿠키를 쓰지 않는다)
   (3) sw.js FILES = index.html이 읽는 파일 + 실행 중 읽는 파일(peerjs.min.js · relay.json · manifest.json 아이콘 …)
       — FILES에 빠진 파일이나, FILES에 있는데 실제로 없는 파일이 있으면 실패
   (4) 타이머(setInterval · MutationObserver)가 tools/ui_contract.json timers 전수표와 맞는지
       — 표에 없는 새 타이머는 실패, 없어진 것은 알림
   (5) index.html에 인라인 스크립트 · on*= 속성 · javascript: 주소가 없고 CSP가 그대로인지

쓰는 법(저장소 맨 위에서):
  python tools/ui_lint.py                  # 점검. 끝 줄이 「통과」/「실패」
  python tools/ui_lint.py -v               # 걸린 자리와 파일마다 수를 더 자세히
  python tools/ui_lint.py --json 결과.json  # 기계가 읽을 결과도 쓴다
  python tools/ui_lint.py --root ../사본    # 다른 사본을 훑는다(기준 · 계약은 이 저장소 tools/의 것)
  python tools/ui_lint.py --update         # 줄어든 톱니 수로 기준을 낮춘다(늘어난 수는 올리지 않는다)
  python tools/ui_lint.py --update --raise # 늘어난 수까지 기준에 쓴다. 까닭을 --note로 남긴다(주인과 정한 때만)
정규식과 작은 렉서로 훑는 것이라 대강의 점검이다. 몇 초 안에 끝나므로 --quick은 따로 하는 일이 없다.
"""
import argparse, datetime, json, os, re, sys

TOOLS = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TOOLS)
from tlib import ROOT, report  # noqa: E402

BASE_DEFAULT = os.path.join(TOOLS, 'ui_lint_base.json')
CONTRACT_DEFAULT = os.path.join(TOOLS, 'ui_contract.json')
LEGACY_CSS = 'ui/legacy.css'          # ui/ 안이지만 옛 CSS를 옮겨 둔 곳이라 톱니로만 본다
EXTERNAL_JS = {'peerjs.min.js'}       # 바깥 라이브러리: 훑지 않는다(FILES 대조에만 쓴다)
NEW_GLOBALS = {'UI', 'BOOTQ'}         # 리빌딩이 새로 만드는 전역은 이 둘뿐이다(계획)


# ─────────────────────────── JS 렉서 ───────────────────────────
# 토큰 종류: id(이름 · 낱말) · num · str(따옴표 글, 값은 따옴표 안 날글) · rx(정규식) · p(기호)
#           T( 템플릿 시작 · Tc 템플릿 글 조각 · T{ ${ · T} ${…}를 닫는 } · T) 템플릿 끝
_WS = r'[ \t\f\v   -   　﻿]+'
_IDC = r'(?:[\w$]|\\u[0-9a-fA-F]{4}|[^\x00-\x7f\s﻿])'
_MASTER = re.compile(
    r'(?P<nl>\r\n|[\n\r  ])'
    r'|(?P<ws>' + _WS + ')'
    r'|(?P<lc>//[^\n\r  ]*)'
    r'|(?P<bc>/\*[\s\S]*?(?:\*/|\Z))'
    r'|(?P<str>"(?:[^"\\\r\n]|\\(?:\r\n|[\s\S]))*"?|\'(?:[^\'\\\r\n]|\\(?:\r\n|[\s\S]))*\'?)'
    r'|(?P<num>(?:0[xXoObB][0-9a-fA-F_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)n?)'
    r'|(?P<id>(?:[A-Za-z_$]|\\u[0-9a-fA-F]{4}|[^\x00-\x7f\s﻿])' + _IDC + '*)'
    r'|(?P<p>>>>=|\.\.\.|===|!==|\*\*=|<<=|>>=|>>>|&&=|\|\|=|\?\?=|=>|==|!=|<=|>=|&&|\|\||\?\?|\?\.(?!\d)'
    r'|\+\+|--|\+=|-=|\*=|%=|&=|\|=|\^=|\*\*|<<|>>|[{}()\[\];,<>+\-*%&|^!~?:=.@#])'
)
RX_KW = {'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else',
         'yield', 'await', 'extends'}
KEYWORDS = {'break', 'case', 'catch', 'class', 'const', 'continue', 'debugger', 'default', 'delete', 'do', 'else',
            'export', 'extends', 'finally', 'for', 'function', 'if', 'import', 'in', 'instanceof', 'new', 'return',
            'super', 'switch', 'this', 'throw', 'try', 'typeof', 'var', 'void', 'while', 'with', 'yield', 'let',
            'static', 'await', 'async', 'of', 'get', 'set', 'null', 'true', 'false', 'undefined', 'NaN', 'Infinity',
            'arguments', 'eval', 'enum', 'implements', 'interface', 'package', 'private', 'protected', 'public'}
VALUE_KW = {'this', 'null', 'true', 'false', 'undefined', 'NaN', 'Infinity', 'super', 'arguments'}
ASSIGN_OPS = {'=', '+=', '-=', '*=', '/=', '%=', '**=', '<<=', '>>=', '>>>=', '&=', '|=', '^=', '&&=', '||=', '??='}
OPENERS = {'(': ')', '[': ']', '{': '}', 'T{': 'T}'}
CLOSERS = {')': '(', ']': '[', '}': '{', 'T}': 'T{'}


class Toks:
    """렉서 결과. 같은 길이의 목록 넷: 종류(k) · 값(v) · 줄(ln) · 앞에 줄바꿈이 있었나(nl)."""
    __slots__ = ('k', 'v', 'ln', 'nl', 'strict', 'm', 'bad')

    def __init__(self):
        self.k, self.v, self.ln, self.nl = [], [], [], []
        self.strict = False
        self.m = {}      # 여는 괄호 ↔ 닫는 괄호 자리
        self.bad = []    # 괄호가 어긋난 줄(훑기가 틀렸을 수 있다)


def _ends_expr(k, v):
    """이 토큰 뒤의 /는 나눗셈이다(앞이 값으로 끝났다)."""
    if k in ('num', 'str', 'rx', 'T)'):
        return True
    if k == 'id':
        return v not in RX_KW
    return k == 'p' and v in (')', ']')


def lex(src):
    T = Toks()
    K, V, L, NL = T.k, T.v, T.ln, T.nl
    i, n, line, nl = 0, len(src), 1, False
    tstack = []        # 열린 ${…}마다 그 안에서 연 { 수
    match = _MASTER.match

    def emit(k, v):
        nonlocal nl
        K.append(k); V.append(v); L.append(line); NL.append(nl)
        nl = False

    def tpl(i):
        """템플릿 글을 i부터 읽는다. ` 로 끝나면 T)를, ${ 를 만나면 T{를 내고 멈춘다."""
        nonlocal line
        j, start, sl = i, i, line
        while j < n:
            c = src[j]
            if c == '\\':
                line += src[j + 1:j + 2] == '\n'
                j += 2
                continue
            if c == '`':
                K.append('Tc'); V.append(src[start:j]); L.append(sl); NL.append(False)
                emit('T)', '`')
                return j + 1
            if c == '$' and src[j + 1:j + 2] == '{':
                K.append('Tc'); V.append(src[start:j]); L.append(sl); NL.append(False)
                emit('T{', '${')
                tstack.append(0)
                return j + 2
            if c == '\n':
                line += 1
            j += 1
        K.append('Tc'); V.append(src[start:n]); L.append(sl); NL.append(False)
        return n

    while i < n:
        c = src[i]
        if c == '`':
            emit('T(', '`')
            i = tpl(i + 1)
            continue
        if c == '/' and src[i + 1:i + 2] not in ('/', '*'):
            if not K or not _ends_expr(K[-1], V[-1]) or (K[-1] == 'id' and V[-1] in RX_KW):
                j, cls = i + 1, False                       # 정규식
                while j < n and src[j] not in '\n\r':
                    ch = src[j]
                    if ch == '\\':
                        j += 2
                        continue
                    if ch == '[':
                        cls = True
                    elif ch == ']':
                        cls = False
                    elif ch == '/' and not cls:
                        break
                    j += 1
                if j < n and src[j] == '/':
                    j += 1
                    while j < n and (src[j].isalnum() or src[j] in '_$'):
                        j += 1
                    emit('rx', src[i:j])
                    i = j
                    continue
            if src[i + 1:i + 2] == '=':
                emit('p', '/=')
                i += 2
            else:
                emit('p', '/')
                i += 1
            continue
        m = match(src, i)
        if not m:                                           # 모르는 글자: 하나 건너뛴다
            i += 1
            continue
        g = m.lastgroup
        t = m.group(g)
        i = m.end()
        if g == 'nl':
            line += 1
            nl = True
        elif g == 'ws':
            pass
        elif g in ('lc', 'bc'):
            c2 = t.count('\n')
            if c2:
                line += c2
                nl = True
        elif g == 'str':
            body = t[1:-1] if len(t) > 1 and t[-1] == t[0] else t[1:]
            emit('str', body)
            line += t.count('\n')
        elif g == 'p':
            if t == '{' and tstack:
                tstack[-1] += 1
            elif t == '}' and tstack:
                if tstack[-1] == 0:
                    tstack.pop()
                    emit('T}', '}')
                    i = tpl(i)
                    continue
                tstack[-1] -= 1
            emit('p', t)
        else:
            emit(g, t)
    # 파일 맨 앞 'use strict'
    T.strict = bool(K) and K[0] == 'str' and V[0] == 'use strict'
    # 괄호 짝
    st = []
    for idx, (k, v) in enumerate(zip(K, V)):
        key = v if k == 'p' else k
        if key in OPENERS:
            st.append((key, idx))
        elif key in CLOSERS:
            want = CLOSERS[key]
            if st and st[-1][0] == want:
                o = st.pop()[1]
                T.m[o] = idx
                T.m[idx] = o
            else:
                T.bad.append(L[idx])
                for back in range(len(st) - 1, max(-1, len(st) - 4), -1):
                    if st[back][0] == want:
                        o = st[back][1]
                        del st[back:]
                        T.m[o] = idx
                        T.m[idx] = o
                        break
    if st:
        T.bad.extend(L[o] for _, o in st[-3:])
    return T


# ─────────────────────────── JS 훑기 ───────────────────────────
BLOCK_KW = {'else', 'try', 'finally', 'do', 'static', 'catch'}
CTRL_KW = {'if', 'for', 'while', 'switch', 'with'}
TIMER_HOSTS = {'window', 'self', 'globalThis'}
LISTEN_EVENTS = {'click', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'keydown', 'keyup'}
KEY_RE = re.compile(r'^aether[A-Za-z0-9_]+$')     # 저장 열쇠 꼴('aether-…'처럼 줄표가 든 것은 열쇠가 아니다)


class JSFacts:
    """한 JS 파일에서 찾은 것. 줄은 그 파일의 줄 번호다."""

    def __init__(self, rel):
        self.rel = rel
        self.strict = False
        self.bad = []            # 괄호가 어긋난 줄
        self.gdecl = []          # 맨 위(전역) 선언 (이름, 종류, 줄)  종류: const · let · class · var · function
        self.blockfn = []        # 맨 위 블록 안 function(엄격 모드가 아니면 전역으로 샌다) (이름, 줄)
        self.asg = []            # 지역 선언에 가리지 않은 이름에 넣는 곳 (이름, 줄)
        self.winasg = []         # window.이름 = … (이름, 줄)
        self.intervals = []      # setInterval (줄, 간격 ms 또는 None, 앞부분 글)
        self.observers = []      # new MutationObserver (줄)
        self.raf = 0             # requestAnimationFrame 부르는 곳 수
        self.timeouts = 0        # setTimeout 부르는 곳 수
        self.random = []         # Math.random (줄)
        self.math_value = []     # Math를 값으로 쓰는 곳(다른 이름에 담기 · 구조 분해 …) (줄)
        self.cookies = []        # document.cookie (줄)
        self.store = []          # 저장 부르기 (줄, 'local'|'session', 방법, 열쇠 또는 None, 날글)
        self.keylits = []        # 'aether…' 글 (열쇠, 줄)
        self.consts = {}         # 이름 = '글' (열쇠 풀이용)
        self.savekeys = []       # SAVEKEYS 배열 · push로 더한 것 (열쇠 또는 이름, 줄, 'lit'|'id')
        self.sinks = []          # innerHTML 등 (줄, 종류, 이어 붙임?, UI.h/raw 있음?, 믿을 만한 값인가(UI.h · UI.raw · 끼움 없는 글로만 만든 값))
        self.styles = []         # JS가 넣는 <style> (줄, 글자 수, CSS 글, 읽었나)
        self.css_ctx = []        # CSS로 읽을 글 (CSS 글, 줄, 'sheet'|'decl')
        self.loose_cmix = []     # CSS 자리 밖 글 속 color-mix (줄)
        self.zindex = []         # z-index (줄)
        self.important = []      # !important (줄)
        self.inline_style = []   # 인라인 style (줄)
        self.code_colors = []    # el.style.X = '#…' · setProperty(…, '#…') 로 쓰는 색 직접값 (줄)
        self.listeners = []      # 문서 전체 누름 처리기 (줄, 사건)
        self.onattr = []         # 글 속 on*= 속성 (줄, 글)
        self.has_layer = []      # 글 속 @layer · :has( (줄, 글)
        self.fetches = []        # 실행 중 읽는 파일 (줄, 경로)
        self.sw_reg = []         # 서비스 워커로 거는 파일 (줄, 경로)
        self.array_files = {}    # 이름 = [글 …] (sw.js FILES 읽기용)


def _split_args(T, o, c):
    """여는 괄호 o와 닫는 괄호 c 사이를 맨 바깥 쉼표로 나눈 [(시작, 끝)]."""
    out, s, j = [], o + 1, o + 1
    K, V, M = T.k, T.v, T.m
    while j < c:
        kv = V[j] if K[j] == 'p' else K[j]
        if kv in OPENERS and j in M:
            j = M[j] + 1
            continue
        if K[j] == 'p' and V[j] == ',':
            out.append((s, j))
            s = j + 1
        j += 1
    if s < c or out:
        out.append((s, c))
    return out


_NUM_EXPR = re.compile(r'^[0-9_.eE+\-*/() ]+$')


def _const_num(T, a, b):
    """a~b가 숫자와 + - * / 괄호만이면 그 값(정수 ms), 아니면 None."""
    parts = []
    for j in range(a, b):
        if T.k[j] == 'num':
            parts.append(T.v[j].replace('_', '').rstrip('n'))
        elif T.k[j] == 'p' and T.v[j] in ('+', '-', '*', '/', '(', ')'):
            parts.append(T.v[j])
        else:
            return None
    s = ' '.join(parts)
    if not s or not _NUM_EXPR.match(s):
        return None
    try:
        return int(round(float(eval(s, {'__builtins__': {}}, {}))))   # 숫자 · 기호만 든 식
    except Exception:
        return None


def _expr_end(T, j, stop_comma=True):
    """j부터 식이 끝나는 자리(끝 토큰 자리: ; · 맨 바깥 쉼표 · 감싼 괄호가 닫힘 · 줄바꿈으로 문장이 끝남)."""
    K, V, M, NL = T.k, T.v, T.m, T.nl
    n, first = len(K), j
    while j < n:
        k, v = K[j], V[j]
        kv = v if k == 'p' else k
        if kv in OPENERS:
            if j in M:
                j = M[j] + 1
                continue
            return j
        if kv in CLOSERS:
            return j
        if k == 'p' and (v == ';' or (v == ',' and stop_comma)):
            return j
        if j > first and NL[j] and _ends_value(K[j - 1], V[j - 1]) and _starts_stmt(k, v):
            return j
        j += 1
    return n


def _ends_value(k, v):
    if k in ('num', 'str', 'rx', 'T)'):
        return True
    if k == 'id':
        return v not in KEYWORDS or v in VALUE_KW
    return k == 'p' and v in (')', ']', '}', '++', '--')


def _starts_stmt(k, v):
    if k in ('num', 'str'):
        return True
    if k == 'id':
        return v not in ('in', 'of', 'instanceof')
    return k == 'p' and v in ('{', '!', '~', '++', '--')


def _bindings(T, a, b):
    """괄호 a~b 안에서 이름을 묶는 자리(매개변수 · 풀어 쓰기)의 이름과 자리. 기본값 식 속 이름은 되도록 뺀다."""
    out = []
    K, V = T.k, T.v
    for j in range(a + 1, b):
        if K[j] != 'id' or V[j] in KEYWORDS:
            continue
        pv = V[j - 1] if K[j - 1] == 'p' or K[j - 1] == 'id' else None
        nv = V[j + 1] if j + 1 < len(K) and K[j + 1] == 'p' else None
        if pv in ('(', ',', '{', '[', '...', ':') and nv != ':':
            out.append((V[j], j))
    return out


def _decl(T, i):
    """const · let · var 뒤의 선언 목록을 읽는다. ([이름], {묶는 토큰 자리}, 끝 자리)."""
    K, V, M = T.k, T.v, T.m
    n, j = len(K), i + 1
    names, binds = [], set()
    while j < n:
        if K[j] == 'id' and V[j] not in KEYWORDS:
            names.append(V[j]); binds.add(j)
            j += 1
        elif K[j] == 'p' and V[j] in ('{', '[') and j in M:
            c = M[j]
            for nm, at in _bindings(T, j, c):
                names.append(nm); binds.add(at)
            j = c + 1
        else:
            break
        if j < n and K[j] == 'p' and V[j] == '=':
            j = _expr_end(T, j + 1)
        if j < n and K[j] == 'p' and V[j] == ',':
            j += 1
            continue
        break
    return names, binds, j


def _stmt_start(T, i):
    """i가 문장 첫머리인가(function · class 선언과 식을 가른다)."""
    K, V, NL = T.k, T.v, T.nl
    p, s = i - 1, i
    if p >= 0 and K[p] == 'id' and V[p] == 'async':
        p, s = p - 1, p
    if p < 0:
        return True
    pk, pv = K[p], V[p]
    if pk == 'p' and pv in (';', '{', '}'):
        return True
    if pk == 'id' and pv in ('else', 'do'):
        return True
    if pk == 'p' and pv == ')':
        o = T.m.get(p)
        return o is not None and o > 0 and K[o - 1] == 'id' and V[o - 1] in CTRL_KW
    return bool(NL[s]) and _ends_value(pk, pv)


def _classify_brace(T, i, frames, pending):
    """{ 의 종류: 'f' 함수 몸통 · 'b' 블록 · 'c' class 몸 · 'o' 객체. (종류, 매개변수 이름들, 머리 괄호 시작)."""
    K, V, M = T.k, T.v, T.m
    p = i - 1
    if p < 0:
        return 'b', [], None
    pk, pv = K[p], V[p]
    if pk == 'p' and pv == '=>':
        return 'f', pending.pop(i, []), None
    if pk == 'p' and pv == ')':
        o = M.get(p)
        if o is None:
            return 'b', [], None
        q = o - 1
        qk, qv = (K[q], V[q]) if q >= 0 else (None, None)
        params = [nm for nm, _ in _bindings(T, o, p)]
        if qk == 'id':
            if qv == 'function':
                return 'f', params, o
            if qv in CTRL_KW:
                return 'b', [], None
            if qv == 'catch':
                return 'b', params, None
            if q >= 1 and K[q - 1] == 'id' and V[q - 1] == 'function':
                return 'f', params + [qv], o
            if q >= 2 and K[q - 1] == 'p' and V[q - 1] == '*' and V[q - 2] == 'function':
                return 'f', params + [qv], o
            if qv not in KEYWORDS or qv in ('get', 'set', 'static', 'async'):
                return 'f', params, o                     # 메서드 줄임 꼴 이름(…){
            return 'b', [], None
        if qk == 'p' and qv in ('*', ']'):
            return 'f', params, o
        if qk in ('str', 'num'):
            return 'f', params, o
        return 'b', [], None
    if pk == 'id' and pv in BLOCK_KW:
        return 'b', [], None
    j, steps = p, 0
    while j >= 0 and steps < 16:                          # class 이름 extends … {
        if K[j] == 'id' and V[j] == 'class':
            return 'c', [], None
        if K[j] == 'p' and V[j] in (';', '{', '}', '(', ')', ',', '=>'):
            break
        j -= 1
        steps += 1
    if pk == 'p' and pv in (';', '{', '}'):
        return 'b', [], None
    if pk == 'p' and pv == ':':
        if frames[-1][0] in ('b', 'f', 'g') and p >= 1 and K[p - 1] == 'id' and V[p - 1] not in KEYWORDS \
                and (p < 2 or (K[p - 2] == 'p' and V[p - 2] in (';', '{', '}'))):
            return 'b', [], None                           # 이름표: { … }
        j = p - 1                                          # case …: { · default: { 는 블록
        while j >= 0:
            kv = V[j] if K[j] == 'p' else K[j]
            if kv in CLOSERS and j in M:
                j = M[j] - 1
                continue
            if K[j] == 'p' and V[j] in (';', '{', '}', '?', ',', '(', '['):
                break
            if K[j] == 'id' and V[j] in ('case', 'default'):
                return 'b', [], None
            j -= 1
        return 'o', [], None
    if T.nl[i] and _ends_value(pk, pv):
        return 'b', [], None
    return 'o', [], None


def scan_js(src, rel):
    """JS 한 파일을 훑어 JSFacts를 돌려준다."""
    T = lex(src)
    F = JSFacts(rel)
    F.strict, F.bad = T.strict, T.bad
    K, V, L, NL, M = T.k, T.v, T.ln, T.nl, T.m
    n = len(K)

    # ① 범위(scope) 훑기: 선언 · 가리기 · 이름에 넣는 곳
    frames = [['g', set(), 0]]   # [종류, 이름들, 괄호 깊이]  종류 g 전역 · b 블록 · f 함수 · c class · o 객체 · e 화살표 식
    pending = {}                 # 화살표 => 뒤 { 자리 → 매개변수
    binds = set()
    cand = []                    # [이름, 줄, 자리]
    bd = 0                       # ( [ ${ 깊이
    for i in range(n):
        k, v = K[i], V[i]
        if k == 'p':
            if v == '{':
                kind, params, hdr = _classify_brace(T, i, frames, pending)
                frames.append([kind, set(params), bd])
                if hdr is not None:
                    while cand and cand[-1][2] > hdr:      # 매개변수 기본값 a=… 은 넣는 곳이 아니다
                        cand.pop()
            elif v == '}':
                while frames[-1][0] == 'e':
                    frames.pop()
                if len(frames) > 1:
                    frames.pop()
            elif v in ('(', '['):
                bd += 1
            elif v in (')', ']'):
                while frames[-1][0] == 'e' and frames[-1][2] >= bd:
                    frames.pop()
                bd -= 1
            elif v in (',', ';'):
                while frames[-1][0] == 'e' and frames[-1][2] == bd:
                    frames.pop()
            elif v == '=>':
                params = []
                if i >= 1 and K[i - 1] == 'p' and V[i - 1] == ')' and (i - 1) in M:
                    o = M[i - 1]
                    params = [nm for nm, _ in _bindings(T, o, i - 1)]
                    while cand and cand[-1][2] > o:
                        cand.pop()
                elif i >= 1 and K[i - 1] == 'id':
                    params = [V[i - 1]]
                if i + 1 < n and K[i + 1] == 'p' and V[i + 1] == '{':
                    pending[i + 1] = params
                else:
                    frames.append(['e', set(params), bd])
            continue
        if k == 'T{':
            bd += 1
            continue
        if k == 'T}':
            while frames[-1][0] == 'e' and frames[-1][2] >= bd:
                frames.pop()
            bd -= 1
            continue
        if k != 'id':
            continue
        prevp = V[i - 1] if i > 0 and K[i - 1] == 'p' else None
        if v in ('const', 'let', 'var') and prevp not in ('.', '?.'):
            if v == 'let' and not (i + 1 < n and (K[i + 1] == 'id' or (K[i + 1] == 'p' and V[i + 1] in ('[', '{')))):
                continue
            names, bset, _ = _decl(T, i)
            binds |= bset
            forhead = prevp == '(' and i >= 2 and V[i - 2] in ('for', 'await')
            if v == 'var':
                tgt = next(f for f in reversed(frames) if f[0] in ('f', 'g'))
            else:
                tgt = frames[-1]
            tgt[1].update(names)
            if tgt is frames[0] and not (forhead and v != 'var'):
                for nm in names:
                    F.gdecl.append((nm, v, L[i]))
            continue
        if v in ('function', 'class') and prevp not in ('.', '?.') and _stmt_start(T, i):
            j = i + 1
            if j < n and K[j] == 'p' and V[j] == '*':
                j += 1
            if j < n and K[j] == 'id' and V[j] not in KEYWORDS:
                nm = V[j]
                binds.add(j)
                frames[-1][1].add(nm)
                if len(frames) == 1:
                    F.gdecl.append((nm, v, L[i]))
                elif v == 'function' and all(f[0] == 'b' for f in frames[1:]):
                    F.blockfn.append((nm, L[i]))
            continue
        if v in KEYWORDS or i in binds:
            continue
        if prevp in ('.', '?.'):
            if i >= 2 and K[i - 2] == 'id' and V[i - 2] in TIMER_HOSTS and not (i >= 3 and K[i - 3] == 'p' and V[i - 3] in ('.', '?.')):
                if i + 1 < n and K[i + 1] == 'p' and V[i + 1] in ASSIGN_OPS:
                    F.winasg.append((v, L[i]))
            continue
        nxt = V[i + 1] if i + 1 < n and K[i + 1] == 'p' else None
        if not (nxt in ASSIGN_OPS or (nxt in ('++', '--') and not NL[i + 1]) or prevp in ('++', '--')):
            continue
        if frames[-1][0] in ('o', 'c'):
            continue
        if any(v in f[1] for f in frames[1:]):
            continue
        cand.append([v, L[i], i])
    F.asg = [(nm, ln) for nm, ln, _ in cand]

    # ② 자리 훑기: 타이머 · 난수 · 저장 · 글 넣기 · style · 글 속 CSS
    def nextv(j):
        return V[j] if j < n and K[j] == 'p' else None

    # 미리 훑기: 글만 이어 붙인 이름(const CSS='…'+'…') · createElement('style')에 넣는 CSS
    strexpr = {}                 # 이름 → 글 토큰 자리들
    for i in range(n - 2):
        if K[i] == 'id' and K[i + 1] == 'p' and V[i + 1] == '=' and K[i + 2] in ('str', 'T(') and not (i and K[i - 1] == 'p' and V[i - 1] in ('.', '?.')):
            e = _expr_end(T, i + 2)
            j, toks, ok = i + 2, [], True
            while j < e:
                if K[j] in ('str', 'Tc'):
                    toks.append(j)
                elif K[j] == 'T{' and j in M:
                    j = M[j]
                elif not (K[j] in ('T(', 'T)', 'T}') or (K[j] == 'p' and V[j] == '+')):
                    ok = False
                    break
                j += 1
            if ok and toks:
                strexpr[V[i]] = toks
    style_at = {}                # createElement 자리 → (CSS 글, 글 토큰 자리들, 찾았나)
    style_strs = set()           # CSS로 따로 읽은 글 토큰(색 · color-mix를 두 번 세지 않게)
    for i in range(n - 3):
        if K[i] == 'id' and V[i] == 'createElement' and nextv(i + 1) == '(' and K[i + 2] == 'str' and V[i + 2] == 'style' and nextv(i + 3) == ')':
            style_at[i] = _style_text(T, i, strexpr)
            style_strs.update(style_at[i][1])
    # 이름에 넣는 곳(innerHTML에 이름을 넣을 때 그 값을 무엇으로 만들었는지 따라가려고): 이름 → [(식 시작, 끝, '='|'+=')]
    assigns = {}
    for i in range(n - 2):
        if K[i] == 'id' and K[i + 1] == 'p' and V[i + 1] in ('=', '+=') and not (i and K[i - 1] == 'p' and V[i - 1] in ('.', '?.')):
            assigns.setdefault(V[i], []).append((i + 2, _expr_end(T, i + 2), V[i + 1]))
    for i in range(n):
        k, v = K[i], V[i]
        if k == 'id':
            prevp = V[i - 1] if i > 0 and K[i - 1] == 'p' else None
            hosted = prevp in ('.', '?.')
            on_host = hosted and i >= 2 and K[i - 2] == 'id' and V[i - 2] in TIMER_HOSTS
            if v in ('setInterval', 'setTimeout', 'requestAnimationFrame') and nextv(i + 1) == '(' and (not hosted or on_host):
                if v == 'setInterval':
                    c = M.get(i + 1, i + 1)
                    args = _split_args(T, i + 1, c)
                    delay = _const_num(T, *args[-1]) if len(args) >= 2 else None
                    head = src_snip(T, i, c)
                    F.intervals.append((L[i], delay, head))
                elif v == 'setTimeout':
                    F.timeouts += 1
                else:
                    F.raf += 1
            elif v == 'MutationObserver' and prevp is None and i >= 1 and K[i - 1] == 'id' and V[i - 1] == 'new':
                F.observers.append(L[i])
            elif v == 'Math' and (not hosted or (i >= 2 and K[i - 2] == 'id' and V[i - 2] in ('window', 'globalThis', 'self'))):
                nx = nextv(i + 1)
                if nx in ('.', '?.') and i + 2 < n and K[i + 2] == 'id' and V[i + 2] == 'random':
                    F.random.append(L[i])
                elif nx == '[' and i + 2 < n and K[i + 2] == 'str' and V[i + 2] == 'random':
                    F.random.append(L[i])
                elif nx == '?.' and i + 3 < n and V[i + 2] == '[' and K[i + 3] == 'str' and V[i + 3] == 'random':
                    F.random.append(L[i])
                elif nx not in ('.', '?.', '['):
                    F.math_value.append(L[i])                   # const M=Math · const {random}=Math · f(Math) …
            elif v in ('localStorage', 'sessionStorage') and (not hosted or on_host):
                kind = 'local' if v[0] == 'l' else 'session'
                if nextv(i + 1) in ('.', '?.') and i + 2 < n and K[i + 2] == 'id':
                    meth = V[i + 2]
                    if meth in ('getItem', 'setItem', 'removeItem') and nextv(i + 3) == '(':
                        c = M.get(i + 3, i + 3)
                        args = _split_args(T, i + 3, c)
                        key, raw = None, ''
                        if args:
                            a, b = args[0]
                            raw = ' '.join(V[a:b])[:60]
                            if b - a == 1 and K[a] == 'str':
                                key = V[a]
                            elif b - a == 1 and K[a] == 'id':
                                key = ('@', V[a])          # 이름: 나중에 풀어 본다
                            elif b - a == 3 and K[a] == 'T(' and K[a + 1] == 'Tc':
                                key = V[a + 1]
                        F.store.append((L[i], kind, meth, key, raw))
                    elif meth in ('clear', 'key', 'length'):
                        F.store.append((L[i], kind, meth, None, meth))
                    else:
                        F.store.append((L[i], kind, meth, None, meth))
                elif nextv(i + 1) == '[':
                    F.store.append((L[i], kind, '[]', None, '[…]'))
                elif nextv(i + 1) not in ('.', '?.') and prevp in ('=', ',', '(', ':', '||', '&&', '??', '?'):
                    F.store.append((L[i], kind, 'alias', None, '다른 이름으로 받음'))
            elif v == 'SAVEKEYS':
                if nextv(i + 1) == '=' and nextv(i + 2) == '[' and (i + 2) in M:
                    for j in range(i + 3, M[i + 2]):
                        if K[j] == 'str':
                            F.savekeys.append((V[j], L[j], 'lit'))
                elif nextv(i + 1) == '.' and i + 2 < n and V[i + 2] in ('push', 'unshift') and nextv(i + 3) == '(':
                    c = M.get(i + 3, i + 3)
                    for a, b in _split_args(T, i + 3, c):
                        if b - a == 1 and K[a] == 'str':
                            F.savekeys.append((V[a], L[a], 'lit'))
                        elif b - a == 1 and K[a] == 'id':
                            F.savekeys.append((V[a], L[a], 'id'))
            elif v in ('innerHTML', 'outerHTML') and hosted and nextv(i + 1) in ('=', '+='):
                e = _expr_end(T, i + 2)
                F.sinks.append((L[i], v + nextv(i + 1), nextv(i + 1) == '+=' or _concat(T, i + 2, e), _ui_safe(T, i + 2, e),
                                _safe_html(T, i + 2, e, assigns)))
            elif v == 'insertAdjacentHTML' and hosted and nextv(i + 1) == '(':
                c = M.get(i + 1, i + 1)
                args = _split_args(T, i + 1, c)
                if len(args) >= 2:
                    a, b = args[1]
                    F.sinks.append((L[i], v, _concat(T, a, b), _ui_safe(T, a, b), _safe_html(T, a, b, assigns)))
            elif v in ('write', 'writeln') and hosted and i >= 2 and V[i - 2] == 'document' and nextv(i + 1) == '(':
                c = M.get(i + 1, i + 1)
                F.sinks.append((L[i], 'document.' + v, _concat(T, i + 2, c), _ui_safe(T, i + 2, c), _safe_html(T, i + 2, c, assigns)))
            elif v == 'cookie' and hosted and i >= 2 and K[i - 2] == 'id' and V[i - 2] == 'document':
                F.cookies.append(L[i])
            elif i in style_at:
                css, toks, found = style_at[i]
                F.styles.append((L[i], len(css), css, found))
                if css:
                    F.css_ctx.append((css, L[i], 'sheet'))
            elif v == 'insertRule' and hosted and nextv(i + 1) == '(':
                c = M.get(i + 1, i + 1)
                args = _split_args(T, i + 1, c)
                css = ''
                if args:
                    a, b = args[0]
                    css = ''.join(V[j] for j in range(a, b) if K[j] in ('str', 'Tc'))
                    style_strs.update(j for j in range(a, b) if K[j] in ('str', 'Tc'))
                F.styles.append((L[i], len(css), css, bool(css)))
                if css:
                    F.css_ctx.append((css, L[i], 'sheet'))
            elif v in ('replaceSync', 'adoptedStyleSheets') and hosted:
                F.styles.append((L[i], 0, '', False))      # 만든 style 장(CSSStyleSheet)도 JS가 넣는 style로 센다
            elif v == 'zIndex':
                F.zindex.append(L[i])
            elif v == 'cssText' and hosted and nextv(i + 1) in ('=', '+='):
                F.inline_style.append(L[i])
                e = _expr_end(T, i + 2)
                txt = ''.join(V[j] for j in range(i + 2, e) if K[j] in ('str', 'Tc'))
                style_strs.update(j for j in range(i + 2, e) if K[j] in ('str', 'Tc'))
                if txt:
                    F.css_ctx.append((txt, L[i], 'decl'))
            elif v == 'style' and hosted and nextv(i + 1) in ('=', '+='):
                F.inline_style.append(L[i])
            elif v == 'style' and hosted and nextv(i + 1) == '.' and i + 2 < n and K[i + 2] == 'id' and V[i + 2] != 'cssText' \
                    and nextv(i + 3) in ('=', '+='):
                e = _expr_end(T, i + 4)
                for j in range(i + 4, e):
                    if K[j] in ('str', 'Tc'):
                        F.code_colors.extend([L[i]] * len(COLOR_RE.findall(V[j])))
            elif v == 'setAttribute' and hosted and nextv(i + 1) == '(' and i + 2 < n and K[i + 2] == 'str':
                an = V[i + 2].lower()
                if an == 'style':
                    F.inline_style.append(L[i])
                elif re.match(r'^on[a-z]+$', an):
                    F.onattr.append((L[i], V[i + 2]))
            elif v == 'addEventListener' and hosted and nextv(i + 1) == '(' and i + 2 < n and K[i + 2] == 'str' and V[i + 2] in LISTEN_EVENTS:
                host = V[i - 2] if i >= 2 else ''
                if host in ('document', 'window', 'body', 'documentElement') and (host != 'body' or (i >= 4 and V[i - 4] == 'document')) \
                        and (host != 'documentElement' or (i >= 4 and V[i - 4] == 'document')):
                    F.listeners.append((L[i], V[i + 2]))
            elif v == 'setProperty' and hosted and nextv(i + 1) == '(':
                c = M.get(i + 1, i + 1)
                args = _split_args(T, i + 1, c)
                if len(args) >= 3 and K[args[2][0]] == 'str' and V[args[2][0]] == 'important':
                    F.important.append(L[i])
                if len(args) >= 2:
                    for j in range(*args[1]):
                        if K[j] in ('str', 'Tc'):
                            F.code_colors.extend([L[i]] * len(COLOR_RE.findall(V[j])))
            elif v == 'fetch' and not hosted and nextv(i + 1) == '(' and i + 2 < n and K[i + 2] == 'str':
                F.fetches.append((L[i], V[i + 2]))
            elif v in ('src', 'href') and hosted and nextv(i + 1) == '=' and i + 2 < n and K[i + 2] == 'str':
                F.fetches.append((L[i], V[i + 2]))
            elif v in ('importScripts', 'Worker', 'SharedWorker', 'Audio') and nextv(i + 1) == '(' and i + 2 < n and K[i + 2] == 'str':
                F.fetches.append((L[i], V[i + 2]))
            elif v == 'register' and hosted and nextv(i + 1) == '(' and i + 2 < n and K[i + 2] == 'str':
                F.sw_reg.append((L[i], V[i + 2]))
            elif v == 'import' and nextv(i + 1) == '(' and i + 2 < n and K[i + 2] == 'str':
                F.fetches.append((L[i], V[i + 2]))
            # 이름 = '글' (열쇠 풀이) · 이름 = [글 …] (FILES 읽기)
            if nextv(i + 1) == '=' and i + 2 < n and not hosted:
                if K[i + 2] == 'str' and (i + 3 >= n or nextv(i + 3) in (',', ';', ')', '}', None)):
                    F.consts[v] = V[i + 2]
                elif K[i + 2] == 'p' and V[i + 2] == '[' and (i + 2) in M:
                    c = M[i + 2]
                    items = [V[j] for j in range(i + 3, c) if K[j] == 'str']
                    if items and all(K[j] in ('str',) or (K[j] == 'p' and V[j] == ',') for j in range(i + 3, c)):
                        F.array_files[v] = items
        elif k in ('str', 'Tc'):
            if k == 'str' and KEY_RE.match(v):
                F.keylits.append((v, L[i]))
            if not v:
                continue
            for _ in re.finditer(r'z-index', v):
                F.zindex.append(L[i])
            for _ in re.finditer(r'!\s*important', v):
                F.important.append(L[i])
            for m in re.finditer(r'(?<![\w-])style\s*=\s*\\?(["\'])(.*?)(?:\\?\1|$)', v):
                F.inline_style.append(L[i])
                if i not in style_strs and m.group(2):
                    F.css_ctx.append((m.group(2), L[i], 'decl'))
            if i not in style_strs:
                body = re.sub(r'(?<![\w-])style\s*=\s*\\?(["\'])(.*?)(?:\\?\1|$)', '', v)
                for _ in re.finditer(r'color-mix\(', body):
                    F.loose_cmix.append(L[i])
                for m in re.finditer(r'<style[^>]*>(.*?)(?:</style>|$)', v, re.S | re.I):
                    F.styles.append((L[i], len(m.group(1)), m.group(1), True))
                    F.css_ctx.append((m.group(1), L[i], 'sheet'))
            for m in re.finditer(r'(?<![\w.$-])(on[a-z]{4,})\s*=\s*(?:\\?["\']|$)', v):
                F.onattr.append((L[i], m.group(1)))
            for m in re.finditer(r'@layer\b|:has\(', v):
                F.has_layer.append((L[i], m.group(0)))
    return F


def src_snip(T, i, c):
    """setInterval( … 앞부분 몇 토큰(어느 타이머인지 알아보는 글)."""
    out = []
    for j in range(i, min(c + 1, i + 14)):
        out.append(T.v[j] if T.k[j] != 'str' else repr(T.v[j])[:24])
    return ''.join(out)[:80]


def _concat(T, a, b):
    """a~b 식 안에서 글을 이어 붙이나(+ 나 ${…}). HTML 자리에 넣는 값의 + 는 거의 늘 글 잇기다."""
    K, V = T.k, T.v
    for j in range(a, min(b, len(K))):
        if K[j] == 'T{' or (K[j] == 'p' and V[j] == '+'):
            return True
    return False


def _ui_safe(T, a, b):
    """a~b 식 안에 UI.h 나 UI.raw 가 있나."""
    K, V = T.k, T.v
    for j in range(a, min(b, len(K)) - 2):
        if K[j] == 'id' and V[j] == 'UI' and V[j + 1] == '.' and V[j + 2] in ('h', 'raw'):
            return True
    return False


def _top_ops(T, a, b, ops):
    """a~b 식의 맨 바깥(괄호 · ${…} 밖) 기호 가운데 ops에 든 것의 자리."""
    K, V, M = T.k, T.v, T.m
    out, j = [], a
    while j < b:
        k, v = K[j], V[j]
        kv = v if k == 'p' else k
        if kv in OPENERS and j in M and M[j] > j:
            j = M[j] + 1
            continue
        if k == 'p' and v in ops:
            out.append(j)
        j += 1
    return out


def _tpl_end(T, j):
    """j의 템플릿 시작(T()에 맞는 끝(T)) 자리. ${…}는 건너뛴다."""
    K, M = T.k, T.m
    n = len(K)
    j += 1
    while j < n:
        if K[j] == 'T{' and j in M:
            j = M[j] + 1
            continue
        if K[j] == 'T)':
            return j
        j += 1
    return n


def _safe_html(T, a, b, assigns, depth=0, seen=frozenset()):
    """a~b 식이 믿을 만한 HTML인가: UI.h`…` · UI.h(…) · UI.raw(…) · 끼움 없는 글 · 수, 그런 것끼리 + · ?: · || · ??로 묶은 것,
    목록.map(x=>믿을 만한 식).join(글), 그런 값만 넣은 이름. 알 수 없으면 False(ui/는 그렇게 만든 값만 innerHTML에 넣는다)."""
    K, V, M = T.k, T.v, T.m
    if depth > 6 or a >= b:
        return False
    while a < b and K[a] == 'p' and V[a] == '(' and M.get(a) == b - 1:
        a, b = a + 1, b - 1
    if a >= b:
        return False
    q = _top_ops(T, a, b, ('?',))
    if q:
        j, lvl = q[0] + 1, 0
        for x in _top_ops(T, q[0] + 1, b, ('?', ':')):
            if V[x] == '?':
                lvl += 1
            elif lvl:
                lvl -= 1
            else:
                return _safe_html(T, q[0] + 1, x, assigns, depth + 1, seen) and _safe_html(T, x + 1, b, assigns, depth + 1, seen)
        return False
    for ops, need_all in ((('||', '??'), True), (('&&',), False), (('+',), True)):
        cut = _top_ops(T, a, b, ops)
        if cut:
            parts, s0 = [], a
            for x in cut:
                parts.append((s0, x))
                s0 = x + 1
            parts.append((s0, b))
            if not need_all:                         # 왼쪽 && 는 거짓 값(''·0·false·null)만 낸다: 맨 오른쪽만 본다
                parts = parts[-1:]
            return all(_safe_html(T, x, y, assigns, depth + 1, seen) for x, y in parts)
    if b - a == 1 and K[a] in ('str', 'num'):
        return True
    if b - a == 1 and K[a] == 'id' and V[a] in ('null', 'undefined', 'true', 'false'):
        return True
    if K[a] == 'T(' and _tpl_end(T, a) == b - 1:
        return not any(K[j] == 'T{' for j in range(a, b))      # 끼움 없는 글
    if b - a >= 4 and K[a] == 'id' and V[a] == 'UI' and V[a + 1] == '.' and V[a + 2] in ('h', 'raw'):
        j = a + 3
        if V[a + 2] == 'h' and K[j] == 'T(' and _tpl_end(T, j) == b - 1:
            return True
        if K[j] == 'p' and V[j] == '(' and M.get(j) == b - 1:
            return True
        return False
    if b - a == 1 and K[a] == 'id':
        nm = V[a]
        if nm in seen or nm not in assigns:
            return False
        return all(_safe_html(T, x, y, assigns, depth + 1, seen | {nm}) for x, y, _ in assigns[nm])
    # 목록.map(x=>…).join(…)
    if K[b - 1] == 'p' and V[b - 1] == ')' and (b - 1) in M:
        o = M[b - 1]
        if o >= 3 and V[o - 1] == 'join' and V[o - 2] == '.' and K[o - 3] == 'p' and V[o - 3] == ')' and (o - 3) in M:
            jargs = _split_args(T, o, b - 1)
            if all(_safe_html(T, x, y, assigns, depth + 1, seen) for x, y in jargs):
                mo = M[o - 3]
                if mo >= 2 and V[mo - 1] == 'map' and V[mo - 2] in ('.', '?.'):
                    arrow = next((x for x in _top_ops(T, mo + 1, o - 3, ('=>',))), None)
                    if arrow is not None and not (K[arrow + 1] == 'p' and V[arrow + 1] == '{'):
                        return _safe_html(T, arrow + 1, o - 3, assigns, depth + 1, seen)
    return False


def _style_text(T, i, strexpr=None):
    """createElement('style') 자리 i에서 그 style에 넣는 CSS 글을 찾는다. (글, 쓴 글 토큰 자리들, 찾았나).
    넣는 식 속 이름이 글만 이어 붙인 이름(strexpr)이면 그 글도 CSS로 친다(예: …+JWCSS)."""
    K, V, M = T.k, T.v, T.m
    n = len(K)
    name = None
    j = i - 1
    if j >= 0 and V[j] == '.' and j - 1 >= 0 and V[j - 1] == 'document':
        j -= 2
    if j >= 1 and K[j] == 'p' and V[j] == '=' and K[j - 1] == 'id':
        name = V[j - 1]
    end = M.get(i + 1, i + 3) + 1
    # 줄줄이 쓴 꼴: document.head.appendChild(document.createElement('style')).textContent=…
    targets = []
    if name:
        lim = min(n, end + 400)
        for q in range(end, lim):
            if K[q] == 'id' and V[q] == 'createElement' and q + 2 < n and K[q + 2] == 'str' and V[q + 2] == 'style':
                break                                        # 다음 style이다(같은 이름 st를 다시 쓰는 곳)
            if K[q] == 'id' and V[q] == name and q + 2 < n and V[q + 1] == '.' and V[q + 2] in ('textContent', 'innerHTML', 'innerText') \
                    and q + 3 < n and K[q + 3] == 'p' and V[q + 3] in ('=', '+='):
                if V[q + 3] == '=' and targets:
                    break                                    # 새로 넣는 글은 처음 한 번만 센다
                targets.append(q + 4)
            elif K[q] == 'id' and V[q] == name and q + 2 < n and V[q + 1] == '.' and V[q + 2] == 'appendChild' and q + 3 < n and V[q + 3] == '(':
                targets.append(q + 4)
    else:
        q = end
        while q < n and K[q] == 'p' and V[q] == ')':
            q += 1
        if q + 2 < n and V[q] == '.' and V[q + 1] in ('textContent', 'innerHTML') and V[q + 2] == '=':
            targets.append(q + 3)
    toks = []
    for a in targets:
        e = _expr_end(T, a)
        if V[a - 1] == '(' and (a - 1) in M:
            e = M[a - 1]
        for j in range(a, e):
            if K[j] in ('str', 'Tc'):
                toks.append(j)
            elif strexpr and K[j] == 'id' and V[j] in strexpr and not (K[j - 1] == 'p' and V[j - 1] in ('.', '?.')) \
                    and not (j + 1 < n and K[j + 1] == 'p' and V[j + 1] in ('(', '.', '[')):
                toks.extend(strexpr[V[j]])
    css = ''
    prev = None
    for j in toks:
        if prev is not None and K[j] == 'Tc' and K[j - 1] == 'T}':
            css += '0'                                       # ${…} 자리
        css += V[j]
        prev = j
    return css, toks, bool(targets)


# ─────────────────────────── CSS ───────────────────────────
COLOR_RE = re.compile(r'#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9A-Za-z_-])|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(', re.I)
DECL_AT = ('@font-face', '@page', '@property', '@counter-style', '@viewport')


def css_strip(text):
    """주석을 지운다(줄 수는 그대로)."""
    return re.sub(r'/\*[\s\S]*?(?:\*/|$)', lambda m: '\n' * m.group(0).count('\n'), text)


def css_decls(text, inline=False):
    """CSS 글을 훑어 선언 [(속성, 값, 규칙 번호, @supports(color-mix) 안인가, 줄 차이)]을 돌려준다.
    inline=True면 style="…" 속처럼 규칙 없이 선언만 늘어놓은 글이다."""
    text = css_strip(text)
    out = []
    stack = [('rule', 0, False)] if inline else []
    rid, i, n, line = 0, 0, len(text), 0
    seg, seg_line = [], 0

    def flush():
        s = ''.join(seg).strip()
        if not s or not stack:
            return
        top = stack[-1]
        if top[0] == 'rule' or (top[0] == 'at' and top[3].startswith(DECL_AT)):
            if ':' in s:
                p, val = s.split(':', 1)
                guard = any(x[0] == 'at' and x[2] for x in stack)
                out.append((p.strip().lower(), val.strip(), top[1], guard, seg_line))

    while i < n:
        c = text[i]
        if c in '"\'':
            j = i + 1
            while j < n and text[j] != c and text[j] != '\n':
                j += 2 if text[j] == '\\' else 1
            if not seg:
                seg_line = line
            seg.append(text[i:j + 1])
            i = j + 1
            continue
        if c == '(':
            depth, j = 0, i
            while j < n:
                ch = text[j]
                if ch == '(':
                    depth += 1
                elif ch == ')':
                    depth -= 1
                    if depth == 0:
                        break
                j += 1
            if not seg:
                seg_line = line
            seg.append(text[i:j + 1])
            line += text.count('\n', i, j + 1)
            i = j + 1
            continue
        if c == '{':
            pre = ''.join(seg).strip()
            seg = []
            rid += 1
            if pre.startswith('@'):
                low = pre.lower()
                stack.append(('at', rid, low.startswith('@supports') and 'color-mix' in low, low))
            else:
                stack.append(('rule', rid, False, pre))
            i += 1
            continue
        if c == '}':
            flush()
            seg = []
            if stack and not (inline and len(stack) == 1):
                stack.pop()
            i += 1
            continue
        if c == ';':
            flush()
            seg = []
            i += 1
            continue
        if c == '\n':
            line += 1
        if not seg and not c.isspace():
            seg_line = line
        seg.append(c)
        i += 1
    flush()
    return out


def _family(a, b):
    """앞 줄 대체로 쓸 수 있는 같은 속성(같거나 한쪽이 묶음 속성)인가."""
    return a == b or a.startswith(b + '-') or b.startswith(a + '-')


def css_facts(text, inline=False):
    """CSS 글 하나의 수: 색 직접값 · 대체 없는 color-mix [(줄 차이, 속성, 까닭)] · z-index · !important · @layer/:has."""
    decls = css_decls(text, inline)
    colors = 0
    bad_mix = []
    for idx, (p, v, rid, guard, ln) in enumerate(decls):
        vv = re.sub(r'url\([^)]*\)', '', v)
        colors += len(COLOR_RE.findall(vv))
        if 'color-mix(' not in v.lower():
            continue
        if guard:
            continue
        if p.startswith('--'):
            bad_mix.append((ln, p, '변수에 넣은 color-mix는 앞 줄 대체가 듣지 않는다(@supports로 감싼다)'))
            continue
        ok = any(r2 == rid and _family(p, p2) and 'color-mix(' not in v2.lower() for p2, v2, r2, _, _ in decls[:idx])
        if not ok:
            bad_mix.append((ln, p, '앞 줄에 단색 대체가 없다'))
    plain = css_strip(text)
    return {
        'colors': colors,
        'bad_mix': bad_mix,
        'zindex': len(re.findall(r'z-index', plain)),
        'important': len(re.findall(r'!\s*important', plain)),
        'layer_has': [(plain.count('\n', 0, m.start()), m.group(0)) for m in re.finditer(r'@layer\b|:has\(', plain)],
        'urls': [m.group(2) for m in re.finditer(r'url\(\s*([\'"]?)([^\'")]+)\1\s*\)', plain)] +
                [m.group(2) for m in re.finditer(r'@import\s+(?:url\()?\s*([\'"])([^\'"]+)\1', plain)],
    }


# ─────────────────────────── index.html ───────────────────────────
def _lines_of(text):
    starts = [0]
    for m in re.finditer('\n', text):
        starts.append(m.end())
    import bisect
    return lambda pos: bisect.bisect_right(starts, pos)


def scan_html(text):
    """index.html에서 읽는 파일 · <style> · 인라인 style · 인라인 스크립트 · on*= · javascript: · CSP를 찾는다."""
    ln = _lines_of(text)
    H = {'scripts': [], 'links': [], 'srcs': [], 'styles': [], 'style_attrs': [], 'inline_scripts': [],
         'onattrs': [], 'jsurls': [], 'csp': None, 'csp_line': 0}
    blank = lambda m: re.sub(r'[^\n]', ' ', m.group(0))     # noqa: E731  줄 수를 지키며 지운다
    t = re.sub(r'<!--[\s\S]*?-->', blank, text)
    for m in re.finditer(r'<script\b([^>]*)>([\s\S]*?)</script\s*>', t, re.I):
        attrs = _attrs(m.group(1))
        typ = (attrs.get('type') or '').lower()
        if 'src' in attrs:
            H['scripts'].append((ln(m.start()), attrs['src']))
            if m.group(2).strip():
                H['inline_scripts'].append((ln(m.start()), 'src가 있는데 안에도 글이 있다'))
        elif typ not in ('application/json', 'application/ld+json', 'text/plain', 'text/template'):
            H['inline_scripts'].append((ln(m.start()), m.group(2).strip()[:60]))
    t = re.sub(r'<script\b[^>]*>[\s\S]*?</script\s*>', blank, t, flags=re.I)
    for m in re.finditer(r'<style\b[^>]*>([\s\S]*?)</style\s*>', t, re.I):
        H['styles'].append((ln(m.start(1)), m.group(1)))
    t = re.sub(r'<style\b[^>]*>[\s\S]*?</style\s*>', blank, t, flags=re.I)
    for m in re.finditer(r'<([a-zA-Z][\w-]*)(\s[^<>]*?)?/?>', t):
        tag, attrs = m.group(1).lower(), _attrs(m.group(2) or '')
        line = ln(m.start())
        for a, v in attrs.items():
            if re.match(r'^on[a-z]+$', a):
                H['onattrs'].append((line, tag, a))
            if a in ('href', 'src', 'action', 'formaction', 'data', 'poster') and re.match(r'^\s*javascript:', v or '', re.I):
                H['jsurls'].append((line, tag, a))
        if 'style' in attrs:
            H['style_attrs'].append((line, attrs['style'] or ''))
        if tag == 'link' and attrs.get('href'):
            H['links'].append((line, (attrs.get('rel') or '').lower(), attrs['href']))
        if tag in ('img', 'source', 'audio', 'video', 'embed', 'iframe', 'track', 'input') and attrs.get('src'):
            H['srcs'].append((line, attrs['src']))
        if tag == 'video' and attrs.get('poster'):
            H['srcs'].append((line, attrs['poster']))
        if tag == 'object' and attrs.get('data'):
            H['srcs'].append((line, attrs['data']))
        if tag == 'meta' and (attrs.get('http-equiv') or '').lower() == 'content-security-policy':
            H['csp'], H['csp_line'] = attrs.get('content') or '', line
    return H


def _attrs(s):
    out = {}
    for m in re.finditer(r'([^\s=/<>"\']+)(?:\s*=\s*(?:"([^"]*)"|\'([^\']*)\'|([^\s"\'=<>`]+)))?', s or ''):
        v = m.group(2) if m.group(2) is not None else m.group(3) if m.group(3) is not None else m.group(4)
        out[m.group(1).lower()] = v
    return out


def csp_parse(s):
    d = {}
    for part in (s or '').split(';'):
        w = part.split()
        if w:
            d[w[0].lower()] = w[1:]
    return d


# ─────────────────────────── 모으기 ───────────────────────────
FILE_RE = re.compile(r'^[^\s:?#]+\.(?:js|mjs|json|png|jpe?g|gif|svg|webp|avif|ico|css|mp3|ogg|wav|m4a|woff2?|ttf|otf|txt|md|html|webmanifest)$', re.I)
METRICS = [  # (열쇠, 이름) — 옛 코드 톱니
    ('wrap', '감싸기 · 다시 정의(겹 지도와 같은 셈)'),
    ('style_tags', 'JS가 넣는 <style>'),
    ('style_chars', 'JS가 넣는 <style> 글자 수'),
    ('html_concat', 'innerHTML 이어 붙이기'),
    ('html_raw', 'innerHTML에 글자 그대로가 아닌 값을 넣는 곳(이름에 담아 넣어도 센다)'),
    ('math_random', 'Math.random 부르는 곳'),
    ('set_interval', 'setInterval'),
    ('z_index', 'z-index'),
    ('inline_style', '인라인 style'),
    ('important', '!important'),
    ('color_lit', '색 직접값(CSS)'),
    ('colormix_nofb', '대체 없는 color-mix'),
    ('storage_dyn', '열쇠를 알 수 없는 저장 읽기/쓰기'),
    ('doc_listen', '문서 전체에 거는 누름 · 키 처리기'),
]
MNAME = dict(METRICS)


def _read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def _local(u):
    """이 사이트 안의 파일 경로면 정리한 경로, 바깥 주소 · data: 등이면 None."""
    if not u:
        return None
    u = u.strip()
    if re.match(r'^(?:[a-z][a-z0-9+.-]*:|//|#)', u, re.I):
        return None
    u = u.split('#')[0].split('?')[0]
    while u.startswith('./') and len(u) > 2:
        u = u[2:]
    if u.startswith('/'):
        u = u[1:]
    return u or './'


def is_new(rel):
    return rel.startswith('ui/') and rel != LEGACY_CSS


def collect(root):
    """root 폴더를 훑는다. 모든 점검이 쓰는 사실을 한데 담아 돌려준다."""
    S = {'root': root}
    html = _read(os.path.join(root, 'index.html'))
    H = S['html'] = scan_html(html)
    scripts = []
    for line, src in H['scripts']:
        loc = _local(src)
        if loc:
            scripts.append(loc)
    S['scripts'] = scripts
    css_links = [_local(h) for _, rel, h in H['links'] if 'stylesheet' in rel.split() and _local(h)]
    ui_files = []
    ui_dir = os.path.join(root, 'ui')
    S['has_ui'] = os.path.isdir(ui_dir)
    if S['has_ui']:
        for dp, _, fns in os.walk(ui_dir):
            for fn in fns:
                if fn.endswith(('.js', '.css')):
                    ui_files.append(os.path.relpath(os.path.join(dp, fn), root).replace(os.sep, '/'))
    ui_files.sort()
    S['ui_files'] = ui_files
    S['missing'] = []
    JS = {}
    for f in dict.fromkeys([s for s in scripts if s not in EXTERNAL_JS] + [u for u in ui_files if u.endswith('.js')]):
        p = os.path.join(root, f)
        if os.path.isfile(p):
            JS[f] = scan_js(_read(p), f)
        else:
            S['missing'].append(f)
    S['js'] = JS
    CSS = {}
    for f in dict.fromkeys(css_links + [u for u in ui_files if u.endswith('.css')]):
        p = os.path.join(root, f)
        if os.path.isfile(p):
            CSS[f] = css_facts(_read(p))
        else:
            S['missing'].append(f)
    S['css'] = CSS
    S['css_links'] = css_links
    swp = os.path.join(root, 'sw.js')
    S['sw'] = scan_js(_read(swp), 'sw.js') if os.path.isfile(swp) else None
    mp = os.path.join(root, 'manifest.json')
    S['manifest'] = None
    if os.path.isfile(mp):
        try:
            S['manifest'] = json.loads(_read(mp))
        except Exception as e:
            S['manifest'] = {'_err': str(e)}
    # index.html의 CSS
    S['html_css'] = [css_facts(t) for _, t in H['styles']]
    S['html_attr_css'] = [css_facts(v, True) for _, v in H['style_attrs']]
    # 겹 지도와 같은 셈(감싸기 · 다시 정의)
    try:
        import layers
        L = layers.scan(root)
        per = {}
        kinds = {}
        for name, entries in L['rows']:
            for f, line, kind in entries:
                per[f] = per.get(f, 0) + 1
                kinds.setdefault(f, []).append((name, line, kind))
        S['wrap'] = per
        S['wrap_detail'] = kinds
    except Exception as e:                                # layers.py가 없거나 깨졌다
        S['wrap'] = None
        S['wrap_err'] = str(e)
    ver = None
    cp = os.path.join(root, 'game', 'core.js')
    if os.path.isfile(cp):
        m = re.search(r"const VER='([^']+)'", _read(cp))
        ver = m.group(1) if m else None
    S['ver'] = ver
    return S


def metrics_of(S, rel):
    """파일 하나의 톱니 수."""
    m = dict.fromkeys(MNAME, 0)
    if S.get('wrap') is not None:
        m['wrap'] = S['wrap'].get(rel, 0)
    F = S['js'].get(rel)
    if F is not None:
        m['style_tags'] = len(F.styles)
        m['style_chars'] = sum(s[1] for s in F.styles)
        m['html_concat'] = sum(1 for s in F.sinks if s[2])
        m['html_raw'] = sum(1 for s in F.sinks if not s[4])
        m['math_random'] = len(F.random)
        m['set_interval'] = len(F.intervals)
        m['z_index'] = len(F.zindex)
        m['inline_style'] = len(F.inline_style)
        m['important'] = len(F.important)
        cf = [css_facts(t, kind == 'decl') for t, _, kind in F.css_ctx]
        m['color_lit'] = sum(x['colors'] for x in cf) + len(F.code_colors)
        m['colormix_nofb'] = sum(len(x['bad_mix']) for x in cf) + len(F.loose_cmix)
        m['storage_dyn'] = sum(1 for s in F.store if _dyn_key(S, F, s))
        m['doc_listen'] = len(F.listeners)
    C = S['css'].get(rel)
    if C is not None:
        m['z_index'] += C['zindex']
        m['important'] += C['important']
        m['color_lit'] += C['colors']
        m['colormix_nofb'] += len(C['bad_mix'])
    if rel == 'index.html':
        for x in S['html_css']:
            m['z_index'] += x['zindex']
            m['important'] += x['important']
            m['color_lit'] += x['colors']
            m['colormix_nofb'] += len(x['bad_mix'])
        m['inline_style'] += len(S['html']['style_attrs'])
        for x in S['html_attr_css']:
            m['z_index'] += x['zindex']
            m['important'] += x['important']
            m['color_lit'] += x['colors']
            m['colormix_nofb'] += len(x['bad_mix'])
    return m


def all_metrics(S):
    """옛 코드 · 새 코드(ui/) 파일마다의 수와 합."""
    files = ['index.html'] + list(S['js']) + [c for c in S['css'] if c not in S['js']]
    if S.get('wrap'):
        files += [f for f in S['wrap'] if f not in files]
    old, new = {}, {}
    for f in files:
        mm = metrics_of(S, f)
        if not any(mm.values()):
            continue
        (new if is_new(f) else old)[f] = mm
    tot = lambda d: {k: sum(x[k] for x in d.values()) for k in MNAME}   # noqa: E731
    return old, new, tot(old), tot(new)


# ─────────────────────────── 저장 열쇠 ───────────────────────────
def _consts_all(S):
    g = {}
    for F in S['js'].values():
        for k, v in F.consts.items():
            g.setdefault(k, v)
    return g


def _resolve(S, F, key):
    """저장 부르기의 열쇠를 푼다. 글이면 그대로, 이름이면 그 파일 → 다른 파일의 이름 = '글'에서 찾는다. 못 풀면 None."""
    if isinstance(key, str):
        return key
    if isinstance(key, tuple) and key and key[0] == '@':
        nm = key[1]
        if nm in F.consts:
            return F.consts[nm]
        g = S.setdefault('_consts', _consts_all(S))
        return g.get(nm)
    return None


def _dyn_key(S, F, s):
    line, kind, meth, key, raw = s
    if meth in ('getItem', 'setItem', 'removeItem'):
        return _resolve(S, F, key) is None
    return True                                               # clear · key · length · […] · 다른 이름


def storage_rules(S, contract):
    """(2) 저장 열쇠. (실패 줄, 알림 줄, 자료)."""
    bad, note = [], []
    savekeys, sk_at = set(), {}
    for rel, F in S['js'].items():
        for key, line, how in F.savekeys:
            k = key if how == 'lit' else _resolve(S, F, ('@', key))
            if k:
                savekeys.add(k)
                sk_at.setdefault(k, '%s:%d' % (rel, line))
            else:
                note.append('SAVEKEYS에 더하는 이름을 풀지 못했다: %s:%d %s' % (rel, line, key))
    dev, retired = set(), set()
    for e in (contract or {}).get('storage', {}).get('list', []):
        sv = e.get('saved') or ''
        if '기기 전용' in sv or '세션' in sv:
            dev.add(e['key'])
        elif '안 씀' in sv:
            retired.add(e['key'])
    allowed = savekeys | dev | retired
    uses = {}
    for rel, F in S['js'].items():
        for s in F.store:
            k = _resolve(S, F, s[3]) if s[2] in ('getItem', 'setItem', 'removeItem') else None
            if k is not None:
                uses.setdefault(k, []).append('%s:%d' % (rel, s[0]))
        for k, line in F.keylits:
            uses.setdefault(k, []).append('%s:%d' % (rel, line))
    for k in sorted(uses):
        if k not in allowed:
            bad.append('새 저장 열쇠 \'%s\' (%s) — 저장 가져오기에 실을 칸이면 game/meta.js의 SAVEKEYS에 더하고, 이 기기에만 둘 칸이면 tools/ui_contract.json storage에 \'기기 전용\'으로 적는다'
                       % (k, ', '.join(sorted(set(uses[k]))[:4])))
    for k in sorted(retired & set(uses)):
        if any(not u.startswith('net.js') for u in uses[k]):
            note.append('지우기만 하는 옛 칸 \'%s\'을 다른 곳에서도 쓴다: %s' % (k, ', '.join(uses[k][:3])))
    for k in sorted(savekeys - set(uses)):
        note.append('SAVEKEYS에 있는데 쓰는 곳을 못 찾았다: %s (%s)' % (k, sk_at.get(k)))
    for rel, F in S['js'].items():
        for ln in F.cookies:
            bad.append('document.cookie (%s:%d) — 이 게임은 쿠키를 쓰지 않는다. 저장은 localStorage에 두고 SAVEKEYS · 계약 storage에 적는다' % (rel, ln))
    dyn = []
    for rel, F in S['js'].items():
        for s in F.store:
            if _dyn_key(S, F, s):
                dyn.append('%s:%d %s.%s(%s)' % (rel, s[0], s[1] + 'Storage', s[2], s[4]))
    data = {'savekeys': sorted(savekeys), 'device': sorted(dev), 'retired': sorted(retired), 'used': {k: sorted(set(v)) for k, v in sorted(uses.items())},
            'dynamic': dyn}
    return bad, note, data


# ─────────────────────────── sw.js FILES ───────────────────────────
def files_rules(S):
    """(3) sw.js FILES ↔ index.html이 읽는 파일 + 실행 중 읽는 파일 ↔ 실제 파일."""
    bad, note = [], []
    root = S['root']
    need = {}                                                # 경로 → 까닭

    def want(p, why):
        loc = _local(p)
        if loc and (loc == './' or FILE_RE.match(loc) or loc.endswith('/')):
            need.setdefault(loc, why)
    want('./', '주소 맨 위(오프라인에서 첫 화면)')
    want('index.html', '첫 화면')
    H = S['html']
    for line, src in H['scripts']:
        want(src, 'index.html:%d <script>' % line)
    for line, rel, href in H['links']:
        if any(r in rel.split() for r in ('stylesheet', 'manifest', 'icon', 'apple-touch-icon', 'shortcut', 'mask-icon', 'preload', 'modulepreload')):
            want(href, 'index.html:%d <link %s>' % (line, rel))
    for line, src in H['srcs']:
        want(src, 'index.html:%d' % line)
    for x in S['html_css'] + S['html_attr_css']:
        for u in x['urls']:
            want(u, 'index.html CSS url()')
    for rel, C in S['css'].items():
        for u in C['urls']:
            loc = _local(u)
            if loc:
                base = os.path.dirname(rel)
                want(os.path.normpath(os.path.join(base, loc)).replace(os.sep, '/'), '%s url()' % rel)
    man = S['manifest']
    if isinstance(man, dict):
        if '_err' in man:
            bad.append('manifest.json을 읽지 못했다: %s' % man['_err'])
        for ic in man.get('icons', []) or []:
            if isinstance(ic, dict):
                want(ic.get('src'), 'manifest.json icons')
        for sc in man.get('screenshots', []) or []:
            if isinstance(sc, dict):
                want(sc.get('src'), 'manifest.json screenshots')
        if man.get('start_url'):
            want(man['start_url'], 'manifest.json start_url')
    sw_targets = set()
    for rel, F in S['js'].items():
        for line, p in F.fetches:
            loc = _local(p)
            if loc and FILE_RE.match(loc):
                want(loc, '%s:%d 실행 중 읽음' % (rel, line))
        for line, p in F.sw_reg:
            loc = _local(p)
            if loc:
                sw_targets.add(loc)
    sw = S['sw']
    if sw is None:
        bad.append('sw.js가 없다')
        return bad, note, {}
    files = sw.array_files.get('FILES')
    if not files:
        bad.append('sw.js에서 FILES 목록(const FILES=[…])을 찾지 못했다')
        return bad, note, {}
    norm = [_local(f) or f for f in files]
    dup = sorted({f for f in norm if norm.count(f) > 1})
    if dup:
        note.append('FILES에 두 번 적힌 것: ' + ', '.join(dup))
    fs = set(norm)
    for p in sorted(need):
        if p not in fs and p not in sw_targets:
            bad.append('FILES에 없다(오프라인에서 빠진다): %s — %s' % (p, need[p]))
    for p in sorted(fs):
        if p == './':
            ok = os.path.isfile(os.path.join(root, 'index.html'))
        elif p.endswith('/'):
            ok = os.path.isfile(os.path.join(root, p, 'index.html'))
        else:
            ok = os.path.isfile(os.path.join(root, p))
        if not ok:
            bad.append('FILES에 있는데 실제 파일이 없다(서비스 워커 설치가 통째로 실패한다): %s' % p)
    extra = sorted(fs - set(need))
    if extra:
        note.append('FILES에 있지만 읽는 곳을 못 찾았다(지워도 되는지 본다): ' + ', '.join(extra))
    for p in S['missing']:
        bad.append('index.html이 읽는데 실제 파일이 없다: %s' % p)
    runtime = sorted('%s(%s)' % (p, why.replace(' 실행 중 읽음', '')) for p, why in need.items() if '실행 중' in why or 'manifest.json' in why)
    data = {'files': len(norm), 'need': len(need), 'extra': extra, 'sw_targets': sorted(sw_targets), 'runtime': runtime}
    return bad, note, data


# ─────────────────────────── 타이머 ↔ 계약 ───────────────────────────
def _ms(every):
    if not every:
        return None
    m = re.match(r'^\s*([\d.]+)\s*초', every)
    if m:
        return int(round(float(m.group(1)) * 1000))
    m = re.match(r'^\s*(\d+)\s*ms', every)
    return int(m.group(1)) if m else None


def _align(a, b, same):
    """차례를 지키며 가장 많이 짝짓는다(LCS). [(a 자리, b 자리)]."""
    n, m = len(a), len(b)
    D = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            D[i][j] = D[i + 1][j + 1] + 1 if same(a[i], b[j]) else max(D[i + 1][j], D[i][j + 1])
    out, i, j = [], 0, 0
    while i < n and j < m:
        if same(a[i], b[j]) and D[i][j] == D[i + 1][j + 1] + 1:
            out.append((i, j)); i += 1; j += 1
        elif D[i + 1][j] >= D[i][j + 1]:
            i += 1
        else:
            j += 1
    return out


def timer_rules(S, contract):
    """(4) setInterval · MutationObserver ↔ ui_contract.json timers. 새 것은 실패, 없어진 것은 알림."""
    bad, note = [], []
    lst = ((contract or {}).get('timers') or {}).get('list') or []
    if not lst:
        note.append('계약에 timers 표가 없다 — 타이머 대조를 건너뛴다')
        return bad, note, {}
    want = {}
    for e in lst:
        at = e.get('at') or ''
        f, _, ln = at.rpartition(':')
        how = e.get('how')
        if not f:
            continue
        want.setdefault((f, how), []).append((int(ln) if ln.isdigit() else 0, _ms(e.get('every')), e))
    have = {}
    for rel, F in S['js'].items():
        for line, delay, head in F.intervals:
            have.setdefault((rel, 'setInterval'), []).append((line, delay, head))
        for line in F.observers:
            have.setdefault((rel, 'observer'), []).append((line, None, 'new MutationObserver'))
    matched = 0
    pairs_out = []
    for key in sorted(set(want) | set(have)):
        rel, how = key
        if how not in ('setInterval', 'observer'):
            continue
        A = sorted(want.get(key, []), key=lambda x: x[0])
        B = sorted(have.get(key, []), key=lambda x: x[0])
        same = lambda c, s: c[1] is None or s[1] is None or c[1] == s[1]    # noqa: E731
        pairs = _align(A, B, same)
        matched += len(pairs)
        ia = {i for i, _ in pairs}
        ib = {j for _, j in pairs}
        for i, j in pairs:
            pairs_out.append({'at': '%s:%d' % (rel, A[i][0]), 'now': '%s:%d' % (rel, B[j][0]), 'how': how})
        for j, s in enumerate(B):
            if j not in ib:
                every = ('%g초' % (s[1] / 1000)) if s[1] is not None else '간격을 알 수 없음'
                bad.append('계약 전수표에 없는 새 타이머: %s:%d %s (%s) — 꼭 필요하면 tools/ui_contract.json timers에 적는다(무엇 · 간격 · 언제 걷나)'
                           % (rel, s[0], 'setInterval' if how == 'setInterval' else 'MutationObserver', every))
        for i, c in enumerate(A):
            if i not in ia:
                note.append('없어진 타이머(계약 %s:%d · %s) — 걷은 것이면 계약 timers에서도 지운다' % (rel, c[0], (c[2].get('does') or '')[:40]))
    # requestAnimationFrame 고리 · 스스로 다시 거는 setTimeout · 장면 고리: 그 파일에 아직 있는지만 본다
    for (rel, how), L in sorted(want.items()):
        if how in ('setInterval', 'observer'):
            continue
        F = S['js'].get(rel)
        gone = F is None or (how == 'raf' and not F.raf) or (how == 'timeout' and not F.timeouts)
        if gone:
            for ln, _, e in L:
                note.append('계약의 %s(%s:%d)를 이제 그 파일에서 못 찾는다' % (how, rel, ln))
    n_si = sum(1 for e in lst if e.get('how') == 'setInterval')
    n_ob = sum(1 for e in lst if e.get('how') == 'observer')
    h_si = sum(len(F.intervals) for F in S['js'].values())
    h_ob = sum(len(F.observers) for F in S['js'].values())
    data = {'contract': {'setInterval': n_si, 'observer': n_ob}, 'code': {'setInterval': h_si, 'observer': h_ob}, 'matched': matched, 'pairs': pairs_out}
    return bad, note, data


# ─────────────────────────── (1) 전역 이름 ───────────────────────────
RESTRICTED = {'undefined', 'NaN', 'Infinity', 'window', 'document', 'location', 'top'}
LEXICAL = ('const', 'let', 'class')
BROWSER_SET = {'onerror', 'onload', 'onresize', 'onpopstate', 'onhashchange', 'onbeforeunload', 'onunload', 'onfocus',
               'onblur', 'onmessage', 'onkeydown', 'onkeyup', 'onpointerdown', 'onunhandledrejection', 'location', 'name', 'status'}


def _decl_table(S):
    loaded = [f for f in S['scripts'] if f in S['js']]
    decl = {}
    for f in loaded:
        for nm, kind, ln in S['js'][f].gdecl:
            decl.setdefault(nm, []).append((f, kind, ln))
    return loaded, decl


def global_rules(S):
    """(1) 맨 위 const 다시 넣기 · window.X 넣기 · 같은 전역 이름 겹친 선언."""
    bad, note = [], []
    loaded, decl = _decl_table(S)
    for nm, L in sorted(decl.items()):
        kinds = [k for _, k, _ in L]
        if nm in RESTRICTED and any(k in LEXICAL for k in kinds):
            f, k, ln = next(x for x in L if x[1] in LEXICAL)
            bad.append('%s:%d 맨 위 %s %s — 브라우저가 이미 쥔 이름이라 이 파일이 통째로 안 읽힌다' % (f, ln, k, nm))
        if len(L) > 1 and any(k in LEXICAL for k in kinds):
            later = L[1][0] if L[0][1] in LEXICAL else next(x[0] for x in L[1:] if x[1] in LEXICAL)
            bad.append('전역 이름 \'%s\'를 %s가 함께 선언한다 — 뒤의 %s가 통째로 안 읽힌다'
                       % (nm, ' · '.join('%s:%d(%s)' % (x[0], x[2], x[1]) for x in L), later))
    consts = {nm: next(x for x in L if x[1] == 'const') for nm, L in decl.items() if any(k == 'const' for _, k, _ in L)}
    lexical = {nm: next(x for x in L if x[1] in LEXICAL) for nm, L in decl.items() if any(k in LEXICAL for _, k, _ in L)}
    n_asg = n_win = 0
    for f in list(S['js']):
        F = S['js'][f]
        for nm, ln in F.asg:
            if nm in consts:
                n_asg += 1
                d = consts[nm]
                bad.append('%s:%d 맨 위 const \'%s\'(%s:%d)에 다시 넣는다 — 그 줄에서 오류가 나 뒤가 돌지 않는다(감싸지 말고 그 함수 안에 한 줄을 넣는다)'
                           % (f, ln, nm, d[0], d[2]))
        for nm, ln in F.winasg:
            if nm in lexical:
                n_win += 1
                d = lexical[nm]
                bad.append('%s:%d window.%s에 넣어도 전역 %s \'%s\'(%s:%d)는 바뀌지 않는다' % (f, ln, nm, d[1], nm, d[0], d[2]))
    dupfn = sorted(nm for nm, L in decl.items() if len(L) > 1 and all(k == 'function' for _, k, _ in L))
    if dupfn:
        note.append('같은 이름의 맨 위 function을 두 곳에서 선언한다(뒤의 것이 말없이 덮는다): ' + ', '.join(
            '%s(%s)' % (nm, ' · '.join('%s:%d' % (x[0], x[2]) for x in decl[nm])) for nm in dupfn[:6]))
    data = {'globals': len(decl), 'consts': len(consts), 'const_assign': n_asg, 'window_assign': n_win, 'dup_function': dupfn}
    return bad, note, data


# ─────────────────────────── ui/ 새 코드 금지 ───────────────────────────
def ui_rules(S):
    """ui/ 새 코드(ui/legacy.css 빼고)에만 거는 금지."""
    bad, note = [], []
    if not S['has_ui']:
        return bad, note, {'skipped': True}
    loaded, decl = _decl_table(S)
    known = set(decl) | BROWSER_SET | NEW_GLOBALS
    for f, F in S['js'].items():
        if not is_new(f):
            known.update(nm for nm, _ in F.asg)               # 옛 코드가 선언 없이 쓰던 전역(창 속성)
    files = [f for f in S['ui_files'] if is_new(f)]
    for f in files:
        if f.endswith('.js'):
            F = S['js'].get(f)
            if F is None:
                continue
            for ln in F.random:
                bad.append('%s:%d Math.random — ui/는 UI.rand만 쓴다(대전표 지문 · 셈 난수의 차례를 지킨다)' % (f, ln))
            for nm, kind, ln in F.gdecl:
                bad.append('%s:%d 맨 위 %s %s — 즉시 실행 함수 (()=>{ … })(); 안에 두고 밖에는 UI.*만 낸다(전역 이름과 부딪히면 파일이 통째로 안 읽힌다)' % (f, ln, kind, nm))
            if not F.strict:
                for nm, ln in F.blockfn:
                    bad.append('%s:%d 블록 안 function %s가 전역으로 샌다 — 즉시 실행 함수로 감싸거나 파일 맨 위에 \'use strict\'를 둔다' % (f, ln, nm))
            for nm, ln in F.asg:
                if nm not in known:
                    bad.append('%s:%d 선언 없이 \'%s\'에 넣어 새 전역이 생긴다(새 전역은 UI · BOOTQ뿐) — let/const로 선언하거나 UI.* 안에 둔다' % (f, ln, nm))
            for ln in F.math_value:
                bad.append('%s:%d Math를 값으로 쓴다(다른 이름에 담기 · 구조 분해) — ui/는 UI.rand만 쓴다(Math.random을 돌아가 부르지 않는다)' % (f, ln))
            for ln, kind, concat, safe, strict in F.sinks:
                if concat and not safe:
                    bad.append('%s:%d %s에 UI.h/UI.raw 없이 이어 붙인 글을 넣는다 — UI.h`…`(자동 esc)로 만든다' % (f, ln, kind))
                elif not strict:
                    bad.append('%s:%d %s에 넣는 값이 UI.h`…` · UI.raw(…) · 끼움 없는 글로 만든 것인지 알 수 없다(이름에 담은 값도 따라가 본다) '
                               '— UI.h`…`(자동 esc)로 만들어 바로 넣거나, 글은 textContent로 넣는다' % (f, ln, kind))
            for ln, delay, head in F.intervals:
                if delay is None or delay < 1000:
                    bad.append('%s:%d setInterval(%s) — ui/에서는 1초 미만(또는 간격을 알 수 없는) 되풀이 타이머를 쓰지 않는다. 사건(UI.on)으로 그린다'
                               % (f, ln, '간격 모름' if delay is None else '%dms' % delay))
            for s in F.store:
                if _dyn_key(S, F, s):
                    bad.append('%s:%d 열쇠를 알 수 없는 저장 읽기/쓰기(%s) — ui/는 열쇠를 글로 적는다(새 칸은 UI.store: aetherUI · aetherUiDev)' % (f, s[0], s[4]))
            for ln, attr in F.onattr:
                bad.append('%s:%d 인라인 %s= — CSP가 막아 듣지 않는다. data-a와 UI.act로 건다' % (f, ln, attr))
            for ln, what in F.has_layer:
                bad.append('%s:%d %s — 옛 기기(iOS 15.3 · 크롬 98 이하)가 통째로 무시한다' % (f, ln, what))
            for txt, ln, kind in F.css_ctx:
                for off, p, why in css_facts(txt, kind == 'decl')['bad_mix']:
                    bad.append('%s:%d %s: color-mix — %s' % (f, ln + off, p, why))
            for ln in F.loose_cmix:
                bad.append('%s:%d JS 글 속 color-mix — 앞 줄 대체를 둘 수 없다. CSS 파일에 class로 둔다' % (f, ln))
            for nm, ln, kind in (S.get('wrap_detail') or {}).get(f, []):
                if kind == 'wrap':
                    bad.append('%s:%d 옛 함수 \'%s\'를 쥐고 감싼다 — 옮긴 화면은 감싸지 않는다(UI.on 사건 · UI.reg)' % (f, ln, nm))
        else:
            C = S['css'].get(f)
            if C is None:
                continue
            for off, what in C['layer_has']:
                bad.append('%s:%d %s — 옛 기기(iOS 15.3 · 크롬 98 이하)가 통째로 무시한다' % (f, off + 1, what))
            for off, p, why in C['bad_mix']:
                bad.append('%s:%d %s: color-mix — %s' % (f, off + 1, p, why))
    loaded_css = set(S['css_links'])
    orphans = [f for f in files if (f.endswith('.js') and f not in S['scripts']) or (f.endswith('.css') and f not in loaded_css)]
    if orphans:
        note.append('index.html이 읽지 않는 ui/ 파일: ' + ', '.join(orphans[:10]))
    return bad, note, {'skipped': False, 'files': files}


# ─────────────────────────── (5) index.html ───────────────────────────
def html_rules(S):
    bad, note = [], []
    H = S['html']
    for ln, snip in H['inline_scripts']:
        bad.append('index.html:%d 인라인 스크립트(%s) — CSP(script-src \'self\')가 막는다. 파일로 빼서 <script src>로 읽는다' % (ln, snip or '빈 글'))
    for ln, tag, a in H['onattrs']:
        bad.append('index.html:%d <%s %s=…> — CSP가 막아 듣지 않는다. JS에서 addEventListener로 건다' % (ln, tag, a))
    for ln, tag, a in H['jsurls']:
        bad.append('index.html:%d <%s %s="javascript:…"> — CSP가 막는다' % (ln, tag, a))
    src = []
    if H['csp'] is None:
        bad.append('index.html에 CSP(<meta http-equiv="Content-Security-Policy">)가 없다')
    else:
        d = csp_parse(H['csp'])
        src = d.get('script-src', d.get('default-src'))
        if not src:
            bad.append('index.html:%d CSP에 script-src(또는 default-src)가 없다' % H['csp_line'])
        else:
            for w in src:
                lw = w.lower()
                if lw in ("'unsafe-inline'", "'unsafe-eval'", "'unsafe-hashes'", '*', 'data:', 'blob:') or lw.startswith('http:'):
                    bad.append('index.html:%d CSP script-src에 %s가 들어 있다 — 인라인 · 바깥 스크립트가 돌 수 있다' % (H['csp_line'], w))
    data = {'inline_scripts': len(H['inline_scripts']), 'onattrs': len(H['onattrs']), 'jsurls': len(H['jsurls']),
            'script_src': src, 'scripts': len(H['scripts'])}
    return bad, note, data


# ─────────────────────────── 톱니 ───────────────────────────
def ratchet_rules(base, old_files, old_tot):
    bad, note = [], []
    if base is None:
        bad.append('기준 파일이 없다 — 먼저 python tools/ui_lint.py --update로 만든다')
        return bad, note
    bc, bf = base.get('counts', {}), base.get('files', {})
    for key, name in METRICS:
        cur = old_tot.get(key, 0)
        if key not in bc:
            note.append('%s: 기준에 없는 수다(지금 %d) — --update로 넣는다' % (name, cur))
            continue
        b = bc[key]
        if cur > b:
            ups = ['%s %d→%d' % (f, bf.get(f, {}).get(key, 0), mm[key]) for f, mm in old_files.items() if mm[key] > bf.get(f, {}).get(key, 0)]
            bad.append('늘었다 — %s: %s → %s (늘어난 파일: %s)' % (name, f'{b:,}', f'{cur:,}', ', '.join(ups[:8]) or '파일마다 기준 없음'))
        elif cur < b:
            note.append('줄었다 — %s: %s → %s (--update로 기준을 낮춘다)' % (name, f'{b:,}', f'{cur:,}'))
    return bad, note


def write_base(path, S, old_files, old_tot, base, raise_ok, why):
    """기준을 쓴다. 줄어든 수만 낮추고, 늘어난 수는 raise_ok일 때만 올린다. (바뀐 것, 올리지 않고 둔 것)."""
    today = datetime.date.today().isoformat()
    prev = base or {}
    pc, pf = prev.get('counts', {}), prev.get('files', {})
    counts, upd, changed, kept = {}, set(), [], []
    for key, _ in METRICS:
        cur, b = old_tot.get(key, 0), pc.get(key)
        if b is None or cur <= b or raise_ok:
            counts[key] = cur
            upd.add(key)
            if b is not None and cur != b:
                changed.append('%s %d→%d%s' % (key, b, cur, '(올림)' if cur > b else ''))
            elif b is None and prev:
                changed.append('%s 새로 셈 %d' % (key, cur))
        else:
            counts[key] = b
            kept.append('%s %d(지금 %d)' % (key, b, cur))
    files = {}
    for f in sorted(set(old_files) | set(pf)):
        row = {}
        for key, _ in METRICS:
            v = old_files.get(f, {}).get(key, 0) if key in upd else pf.get(f, {}).get(key, 0)
            if v:
                row[key] = v
        if row:
            files[f] = row
    log = list(prev.get('log', []))
    if not prev:
        log.append({'when': today, 'ver': S['ver'], 'what': '처음 만듦'})
    elif changed:
        log.append({'when': today, 'ver': S['ver'], 'what': ', '.join(changed) + ((' — ' + why) if why else '')})
    out = {'v': 1, 'made': today if (changed or not prev) else prev.get('made', today), 'ver': S['ver'] if (changed or not prev) else prev.get('ver'),
           'note': 'python tools/ui_lint.py --update가 쓴다. 옛 코드(ui/ 밖 + ui/legacy.css)의 수. 줄면 낮추고, 늘어난 수는 주인과 정한 때만 --update --raise --note "까닭"으로 올린다.',
           'counts': counts, 'files': files, 'log': log[-30:]}
    with open(path, 'w', encoding='utf-8') as fp:
        json.dump(out, fp, ensure_ascii=False, indent=1)
        fp.write('\n')
    return out, changed, kept


# ─────────────────────────── 실행 ───────────────────────────
def _load(path):
    if not path or not os.path.isfile(path):
        return None
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def main():
    import time
    ap = argparse.ArgumentParser(description='에테르 화면 정적 점검(브라우저 없이 몇 초)')
    ap.add_argument('--root', default='', help='훑을 폴더(기본은 이 저장소)')
    ap.add_argument('--base', default=BASE_DEFAULT, help='톱니 기준 파일(기본 tools/ui_lint_base.json)')
    ap.add_argument('--contract', default=CONTRACT_DEFAULT, help='계약 파일(기본 tools/ui_contract.json)')
    ap.add_argument('--json', default='', help='기계가 읽을 결과를 쓸 파일')
    ap.add_argument('--update', action='store_true', help='줄어든 톱니 수로 기준을 낮춘다(없으면 새로 만든다)')
    ap.add_argument('--raise', dest='raise_', action='store_true', help='--update와 함께: 늘어난 수까지 기준에 쓴다(--note 필요)')
    ap.add_argument('--note', default='', help='--raise 까닭(기준 파일 log에 남는다)')
    ap.add_argument('-v', '--verbose', action='store_true', help='걸린 자리 · 파일마다 수를 더 자세히')
    ap.add_argument('--quick', action='store_true', help='다른 도구와 맞춘 이름. 이 도구는 늘 몇 초라 같은 일을 한다')
    a = ap.parse_args()
    if a.raise_ and not (a.update and a.note.strip()):
        print('--raise는 --update와 --note "까닭"을 함께 준다')
        sys.exit(2)
    t0 = time.time()
    root = os.path.abspath(a.root or ROOT)
    S = collect(root)
    contract = _load(a.contract)
    base = _load(a.base)
    old_files, new_files, old_tot, new_tot = all_metrics(S)

    lines = []
    head_note, head_bad = [], []
    if contract is None:
        head_bad.append('계약 파일이 없다(%s) — 저장 열쇠(기기 전용 목록)와 타이머를 대조할 수 없다. --contract로 준다' % a.contract)
    if S.get('wrap') is None:
        head_note.append('겹 지도(layers.py)를 읽지 못했다: %s — 감싸기 수는 0으로 센다' % S.get('wrap_err'))
    offs = sorted('%s:%s' % (f, F.bad[0]) for f, F in S['js'].items() if F.bad)
    if offs:
        head_note.append('괄호가 맞지 않아 훑기가 틀렸을 수 있는 파일: ' + ', '.join(offs[:8]))

    upd_msg = None
    if a.update:
        first = base is None
        base, changed, kept = write_base(a.base, S, old_files, old_tot, base, a.raise_, a.note.strip())
        upd_msg = '기준을 썼다: %s · %s%s' % (os.path.relpath(a.base, ROOT) if a.base.startswith(ROOT) else a.base,
                                           '처음 만들었다' if first else ('바뀜 ' + ', '.join(changed)) if changed else '바뀐 수 없음',
                                           (' · 늘어서 그대로 둔 것 ' + ', '.join(kept) + ' (올리려면 --raise --note)') if kept else '')

    sections = []
    rb, rn = ratchet_rules(base, old_files, old_tot)
    sections.append(('톱니', rb, rn))
    ub, un, ud = ui_rules(S)
    sections.append(('ui/', ub, un))
    gb, gn, gd = global_rules(S)
    sections.append(('1', gb, gn))
    if contract is None:
        sb, sn, sd = [], ['계약 파일이 없어 건너뛴다'], {}
    else:
        sb, sn, sd = storage_rules(S, contract)
    sections.append(('2', sb, sn))
    fb, fn, fd = files_rules(S)
    sections.append(('3', fb, fn))
    tb, tn, td = timer_rules(S, contract)
    sections.append(('4', tb, tn))
    hb, hn, hd = html_rules(S)
    sections.append(('5', hb, hn))

    secs = time.time() - t0
    n_js = sum(1 for f in S['js'] if not is_new(f))
    lines.append('ui_lint · %s · 훑은 것: JS %d · CSS %d · index.html%s (%.1f초)' % (
        S['ver'] or '?', n_js, sum(1 for f in S['css'] if not is_new(f)),
        (' · ui/ %d' % len([f for f in S['ui_files'] if is_new(f)])) if S['has_ui'] else ' · ui/ 없음', secs))
    if root != ROOT:
        lines.append('  훑은 폴더: %s (기준 · 계약은 %s)' % (root, os.path.dirname(a.base)))
    for x in head_bad:
        lines.append('  ✗ ' + x)
    for x in head_note:
        lines.append('  · ' + x)
    if upd_msg:
        lines.append('  · ' + upd_msg)

    def items(bad, note, limit=40):
        out = ['  ✗ ' + x for x in bad[:limit]]
        if len(bad) > limit:
            out.append('  ✗ … 그 밖 %d개(--json에 모두)' % (len(bad) - limit))
        out += ['  · ' + x for x in note[:12 if not a.verbose else 200]]
        return out

    # 톱니
    if base:
        lines.append('[톱니] 옛 코드 수(ui/ 밖 + ui/legacy.css) — 지금 / 기준(%s · %s)' % (base.get('ver'), base.get('made')))
        bc = base.get('counts', {})
        for key, name in METRICS:
            cur, b = old_tot.get(key, 0), bc.get(key)
            mark = '' if b is None or cur == b else ('  ▲' if cur > b else '  ▼')
            lines.append('  %s: %s / %s%s' % (name, f'{cur:,}', '-' if b is None else f'{b:,}', mark))
    else:
        lines.append('[톱니] 옛 코드 수')
    lines += items(rb, rn)
    if a.verbose:
        for f, mm in sorted(old_files.items()):
            lines.append('    %s: %s' % (f, ' · '.join('%s %d' % (k, v) for k, v in mm.items() if v)))
    # ui/
    if ud.get('skipped'):
        lines.append('[ui/] 새 코드 금지: ui/ 폴더가 아직 없다 — 건너뛴다')
    else:
        lines.append('[ui/] 새 코드 금지: 파일 %d · 걸린 곳 %d' % (len(ud.get('files', [])), len(ub)))
        if any(new_tot.values()):
            lines.append('  · 새 코드 수(참고, 톱니 아님): ' + ' · '.join('%s %d' % (MNAME[k], v) for k, v in new_tot.items() if v))
        lines += items(ub, un)
    # 1
    lines.append('[1] 전역 이름: 맨 위 const에 다시 넣기 %d · window.X로 넣기 %d · 겹친 선언 %d (전역 이름 %d · 그중 const %d)' % (
        gd['const_assign'], gd['window_assign'], sum(1 for x in gb if x.startswith('전역 이름')), gd['globals'], gd['consts']))
    lines += items(gb, gn)
    # 2
    used = sd.get('used', {})
    if sd:
        lines.append('[2] 저장 열쇠: 쓰는 열쇠 %d개 · 목록에 없는 것 %d (SAVEKEYS %d · 기기 전용 %d · 지우기만 하는 옛 칸 %d) · 열쇠를 알 수 없는 곳 %d(톱니에서 센다)' % (
            len(used), len(sb), len(sd.get('savekeys', [])), len(sd.get('device', [])), len(sd.get('retired', [])), len(sd.get('dynamic', []))))
    else:
        lines.append('[2] 저장 열쇠')
    lines += items(sb, sn)
    if a.verbose:
        lines += ['    ' + x for x in sd.get('dynamic', [])]
    # 3
    if fd:
        lines.append('[3] sw.js FILES: %d개 · 꼭 있어야 할 것 %d개 중 빠진 것 %d · 실제로 없는 파일 %d' % (
            fd['files'], fd['need'], sum(1 for x in fb if x.startswith('FILES에 없다')), sum(1 for x in fb if '실제 파일이 없다' in x)))
    else:
        lines.append('[3] sw.js FILES')
    lines += items(fb, fn)
    if a.verbose and fd:
        lines.append('    실행 중 읽는 파일(코드 · manifest.json에서 찾음): ' + ' · '.join(fd.get('runtime', [])))
    # 4
    if td:
        lines.append('[4] 타이머: 코드 setInterval %d · MutationObserver %d / 계약 %d · %d · 짝 맞음 %d' % (
            td['code']['setInterval'], td['code']['observer'], td['contract']['setInterval'], td['contract']['observer'], td['matched']))
    else:
        lines.append('[4] 타이머')
    lines += items(tb, tn)
    # 5
    lines.append('[5] index.html: 인라인 스크립트 %d · on*= 속성 %d · javascript: %d · CSP script-src %s' % (
        hd['inline_scripts'], hd['onattrs'], hd['jsurls'], ' '.join(hd['script_src'] or ['(없음)'])))
    lines += items(hb, hn)

    bad_all = head_bad + rb + ub + gb + sb + fb + tb + hb
    ok = not bad_all
    lines.append('요약: 실패 %d · 알림 %d' % (len(bad_all), len(rn + un + gn + sn + fn + tn + hn)))
    data = {
        'root': root, 'ver': S['ver'], 'seconds': round(secs, 2),
        'ratchet': {'now': old_tot, 'base': (base or {}).get('counts'), 'bad': rb, 'note': rn, 'files': old_files},
        'ui': {'skipped': ud.get('skipped'), 'bad': ub, 'note': un, 'now': new_tot, 'files': new_files},
        'globals': dict(gd, bad=gb, note=gn), 'storage': dict(sd, bad=sb, note=sn), 'sw_files': dict(fd or {}, bad=fb, note=fn),
        'timers': dict(td or {}, bad=tb, note=tn), 'html': dict(hd, bad=hb, note=hn),
    }
    sys.exit(report('ui_lint', ok, lines, a.json or None, data))


if __name__ == '__main__':
    main()
