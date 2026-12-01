"""에테르 겹 지도.

게임은 판(버전)마다 앞의 함수를 감싸 고치며 쌓여 왔다(`const f0=fn; fn=function(){ ... f0() ... }`).
이 도구는 index.html이 읽는 순서대로 스크립트를 훑어,
  1. 함수마다 몇 겹으로 감싸였는지(감싼 곳 · 통째로 바꾼 곳),
  2. 통째로 바뀌어 다시는 불리지 않는 옛 정의,
  3. 감싸기 전의 옛 함수를 단추나 이벤트에 그대로 묶어 둔 곳(감싼 고침이 듣지 않는다)
을 찾아 docs/겹지도.md로 적는다. 정규식으로 훑는 것이라 대강의 지도다.
지도 파일에 `<!-- 손으로 적은 칸 -->` 한 줄(그 글만 있는 줄)이 있으면 그 줄부터 끝까지는 다시 만들 때도 그대로 둔다.

--check는 겹이 늘지 않았는지 본다(tools/layers_base.json 기준).
  · 맨 바깥에서 같은 이름의 function 선언이 둘 이상 생기면(뒤의 것이 앞의 것을 말없이 덮는다) 실패
  · 함수마다 다시 정의한 수(감싼 곳 + 통째로 바꾼 곳, x=function …)가 기준보다 늘면 실패
  줄어든 것은 통과다. 줄인 뒤 --update-base로 기준을 낮춰 둔다(톱니: 다시 늘지 못하게).

쓰는 법(저장소 맨 위에서):
  python tools/layers.py                    # docs/겹지도.md를 다시 만든다
  python tools/layers.py --out 다른곳.md
  python tools/layers.py --check            # 기준보다 늘었으면 실패(지도 파일은 쓰지 않는다)
  python tools/layers.py --update-base      # 지금 코드로 기준(tools/layers_base.json)을 새로 쓴다
  python tools/layers.py --check --json 결과.json --root ../사본
"""
import argparse, datetime, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = os.path.join(ROOT, 'tools', 'layers_base.json')
KEEP = '<!-- 손으로 적은 칸 -->'



def _read(path):
    """글 파일을 읽고 닫는다."""
    with open(path, encoding='utf-8') as f:
        return f.read()

def scripts(root):
    html = _read(os.path.join(root, 'index.html'))
    return [s for s in re.findall(r'<script src="([^"]+)"', html) if s != 'peerjs.min.js']


# 정규식 앞에 올 수 있는 낱말(이 뒤의 /는 나눗셈이 아니라 정규식이다)
RX_KW = {'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'throw', 'case', 'do', 'else', 'yield', 'await'}


def top_functions(src):
    """맨 바깥(중괄호 깊이 0)의 function 선언 [(이름, 줄)]과 끝난 깊이를 돌려준다.
    글자(따옴표 · 템플릿 글 · ${…} 속) · 주석 · 정규식 안의 중괄호는 세지 않는다. 끝난 깊이가 0이 아니면 훑기가 어긋난 것이다."""
    out, i, n, line, depth = [], 0, len(src), 1, 0
    stk = []        # 'T' = 템플릿 글 안, 수 = ${ 를 연 깊이
    prev = 'op'     # 앞 낱말 종류: 'op'(기호 · 시작) · 'kw'(정규식이 올 수 있는 낱말) · 'id'(이름 · 수 · 닫는 괄호)
    while i < n:
        c = src[i]
        if stk and stk[-1] == 'T':                       # 템플릿 글 안
            if c == '\\':
                line += src[i + 1:i + 2] == '\n'
                i += 2
            elif c == '`':
                stk.pop(); i += 1; prev = 'id'
            elif c == '$' and src[i + 1:i + 2] == '{':
                stk.append(depth); depth += 1; i += 2; prev = 'op'
            else:
                line += c == '\n'
                i += 1
            continue
        if c == '\n':
            line += 1; i += 1; continue
        if c in ' \t\r\f\v﻿ ':
            i += 1; continue
        if c == '/' and src[i + 1:i + 2] == '/':
            j = src.find('\n', i)
            i = n if j < 0 else j
            continue
        if c == '/' and src[i + 1:i + 2] == '*':
            j = src.find('*/', i + 2)
            j = n if j < 0 else j + 2
            line += src.count('\n', i, j)
            i = j
            continue
        if c in '"\'':
            j = i + 1
            while j < n and src[j] != c and src[j] != '\n':
                j += 2 if src[j] == '\\' else 1
            line += src.count('\n', i, min(j, n))
            i = j + 1; prev = 'id'
            continue
        if c == '`':
            stk.append('T'); i += 1
            continue
        if c == '/' and prev != 'id':                    # 정규식
            j, cls = i + 1, False
            while j < n and src[j] != '\n':
                if src[j] == '\\':
                    j += 2; continue
                if src[j] == '[':
                    cls = True
                elif src[j] == ']':
                    cls = False
                elif src[j] == '/' and not cls:
                    break
                j += 1
            if j < n and src[j] == '/':
                j += 1
                while j < n and (src[j].isalnum() or src[j] in '_$'):
                    j += 1
                i = j; prev = 'id'
                continue
            i += 1; prev = 'op'                           # 줄이 끝나도 닫히지 않으면 나눗셈으로 본다
            continue
        if c.isalpha() or c in '_$' or ord(c) > 127:
            j = i + 1
            while j < n and (src[j].isalnum() or src[j] in '_$' or ord(src[j]) > 127):
                j += 1
            w = src[i:j]
            if w == 'function' and depth == 0:
                m = re.match(r'\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(', src[j:j + 200])
                if m:
                    out.append((m.group(1), line))
            i = j
            prev = 'kw' if w in RX_KW else 'id'
            continue
        if c.isdigit() or (c == '.' and src[i + 1:i + 2].isdigit()):
            j = i + 1
            while j < n and (src[j].isalnum() or src[j] in '._'):
                j += 1
            i = j; prev = 'id'
            continue
        if c == '{':
            depth += 1; prev = 'op'
        elif c == '}':
            depth -= 1; prev = 'op'
            if stk and stk[-1] == depth:
                stk.pop()                                   # ${ … } 이 닫혀 템플릿 글로 돌아간다
        elif c in ')]':
            prev = 'id'
        else:
            prev = 'op'
        i += 1
    return out, depth + len(stk)


def scan(root):
    files = scripts(root)
    defs = {}      # 이름 → [(파일, 줄)]  function 선언
    layers = {}    # 이름 → [(파일, 줄, 'wrap'|'replace')]
    binds = []     # (파일, 줄, 이름, 글)  옛 함수를 값으로 묶은 곳
    tops = {}      # 이름 → [(파일, 줄)]  맨 바깥 function 선언
    off = []       # 훑기가 어긋난 파일
    for f in files:
        path = os.path.join(root, f)
        if not os.path.exists(path):
            continue
        text = _read(path)
        T, left = top_functions(text)
        for name, ln in T:
            tops.setdefault(name, []).append((f, ln))
        if left:
            off.append(f)
        lines = text.split('\n')
        for i, line in enumerate(lines, 1):
            for m in re.finditer(r'(?<![\w.$])function ([A-Za-z_$][\w$]*)\s*\(', line):
                defs.setdefault(m.group(1), []).append((f, i))
            for m in re.finditer(r'(?<![\w.$])(?:window\.)?([A-Za-z_$][\w$]*)\s*=\s*(?:function\b|\([^()]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)', line):
                name = m.group(1)
                if name in ('const', 'let', 'var'):
                    continue
                before = line[:m.start()]
                stmt = re.split(r'[;{}]', before)[-1]
                if re.match(r'\s*(?:const|let|var)\b', stmt):
                    continue  # const x=…, y=()=>… 처럼 새 이름(지역)을 만드는 것이다
                cap = re.search(r'[=,]\s*(?:window\.)?' + re.escape(name) + r'\s*[;,]', line[max(0, m.start() - 400):m.start()])
                layers.setdefault(name, []).append((f, i, 'wrap' if cap else 'replace'))
            for m in re.finditer(r"\.(?:onclick|oninput|onchange|onkeydown)\s*=\s*([A-Za-z_$][\w$]*)\s*;|addEventListener\('[a-z]+',\s*([A-Za-z_$][\w$]*)\s*[,)]", line):
                name = m.group(1) or m.group(2)
                binds.append((f, i, name, line.strip()[:120]))
    names = {n for n in layers if n in defs or len(layers[n]) > 1}
    rows = sorted(((n, layers[n]) for n in names), key=lambda x: (-len(x[1]), x[0]))
    return dict(files=files, defs=defs, layers=layers, binds=binds, tops=tops, off=off, rows=rows)


def write_map(root, S, out_path):
    files, defs, layers, binds, rows = S['files'], S['defs'], S['layers'], S['binds'], S['rows']
    out = ['# 겹 지도', '', '`python tools/layers.py`로 다시 만든다. 정규식으로 훑은 대강의 지도다. `' + KEEP + '` 줄부터 아래는 다시 만들어도 남는다.', '',
           '## 함수마다 겹', '', '| 함수 | 겹 | 처음 정의 | 감싼 곳(→) · 통째로 바꾼 곳(⟳) |', '|---|---|---|---|']
    for n, L in rows:
        if len(L) < 2:
            continue
        d = defs.get(n, [('?', 0)])[0]
        out.append('| `%s` | %d | %s:%d | %s |' % (n, len(L), d[0], d[1], ' '.join(('→' if k == 'wrap' else '⟳') + '%s:%d' % (f, i) for f, i, k in L)))
    out += ['', '## 통째로 바뀐 옛 정의 (뒤에 바꾼 것이 앞의 것을 부르지 않는다)', '']
    dead = 0
    for n, L in rows:
        reps = [x for x in L if x[2] == 'replace']
        if reps and n in defs:
            f0, l0 = defs[n][0]
            src = _read(os.path.join(root, f0)).split('\n')[l0 - 1]
            gone = '이 몸통은 쓰지 않는다' in src
            out.append('- `%s`: 처음 정의 %s:%d%s → 통째로 바꿈 %s' % (n, f0, l0, ' (몸통 비움)' if gone else '', ', '.join('%s:%d' % (f, i) for f, i, _ in reps)))
            dead += 0 if gone else 1
    if not dead:
        out.append('- 없음')
    out += ['', '## 옛 함수를 값으로 묶은 곳 (그 뒤에 감싼 고침이 이 자리에는 듣지 않는다)', '']
    order = {f: k for k, f in enumerate(files)}
    hit = 0
    for f, i, n, txt in binds:
        later = [x for x in layers.get(n, []) if (order.get(x[0], -1), x[1]) > (order.get(f, -1), i)]
        if later:
            out.append('- %s:%d `%s` — 뒤에서 %d번 감쌈 · `%s`' % (f, i, n, len(later), txt.replace('|', '\\|')))
            hit += 1
    if not hit:
        out.append('- 없음')
    keep = ''
    if os.path.exists(out_path):
        old = _read(out_path)
        m = re.search(r'^' + re.escape(KEEP) + r'[ \t]*$', old, re.M)   # 그 글만 있는 줄(머리말 속 언급은 아니다)
        if m:
            keep = old[m.start():]
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    text = '\n'.join(out) + '\n'
    if keep:
        text += '\n' + keep.rstrip('\n') + '\n'
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(text)
    return dead, hit


def counts(S):
    """기준으로 남길 수: 함수마다 다시 정의한 수 · 맨 바깥에서 둘 이상 선언한 이름."""
    wraps = {n: len(L) for n, L in S['rows']}
    dups = {n: len(L) for n, L in S['tops'].items() if len(L) > 1}
    return wraps, dups


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default='', help='지도 파일(기본 docs/겹지도.md)')
    ap.add_argument('--check', action='store_true', help='기준보다 겹이 늘었으면 실패')
    ap.add_argument('--update-base', action='store_true', help='지금 코드로 기준을 새로 쓴다')
    ap.add_argument('--base', default=BASE, help='기준 파일(기본 tools/layers_base.json)')
    ap.add_argument('--json', default='', help='기계가 읽을 결과를 쓸 파일')
    ap.add_argument('--root', default='', help='훑을 폴더(기본은 이 저장소)')
    a = ap.parse_args()
    root = os.path.abspath(a.root or ROOT)
    S = scan(root)
    wraps, dups = counts(S)

    if a.out or not (a.check or a.update_base):
        out_path = a.out or os.path.join(root, 'docs', '겹지도.md')
        dead, hit = write_map(root, S, out_path)
        many = [(n, len(L)) for n, L in S['rows'] if len(L) >= 5]
        print('겹 5 이상:', ', '.join('%s %d' % x for x in many) or '없음')
        print('아직 몸통이 남은 옛 정의:', dead, '· 옛 함수를 묶은 곳:', hit)

    if S['off']:
        print('주의: 중괄호 깊이가 맞지 않아 맨 바깥 선언을 잘못 셌을 수 있는 파일:', ', '.join(S['off']))

    if a.update_base:
        ver = ''
        m = re.search(r"const VER='([^']+)'", _read(os.path.join(root, 'game', 'core.js'))) if os.path.exists(os.path.join(root, 'game', 'core.js')) else None
        if m:
            ver = m.group(1)
        base = {'made': datetime.date.today().isoformat(), 'ver': ver, 'note': 'python tools/layers.py --update-base로 다시 쓴다. 겹이 줄었을 때만 새로 쓴다.',
                'total': sum(wraps.values()), 'wraps': dict(sorted(wraps.items())), 'dups': dict(sorted(dups.items()))}
        with open(a.base, 'w', encoding='utf-8') as f:
            json.dump(base, f, ensure_ascii=False, indent=1)
            f.write('\n')
        print('기준을 새로 썼다: %s · 다시 정의 %d곳(함수 %d개) · 맨 바깥 겹친 선언 %d개' % (os.path.relpath(a.base, ROOT), base['total'], len(wraps), len(dups)))

    if not a.check:
        return
    if not os.path.exists(a.base):
        print('기준 파일이 없다: %s (먼저 --update-base)' % a.base)
        print('실패')
        sys.exit(1)
    base = json.loads(_read(a.base))
    bw, bd = base.get('wraps', {}), base.get('dups', {})
    bad, less, lines = [], [], []
    for n, c in sorted(wraps.items()):
        b = bw.get(n, 0)
        if c > b:
            where = ' '.join(('→' if k == 'wrap' else '⟳') + '%s:%d' % (f, i) for f, i, k in S['layers'][n])
            bad.append('다시 정의가 늘었다: `%s` %d → %d (%s)' % (n, b, c, where))
        elif c < b:
            less.append('%s %d→%d' % (n, b, c))
    for n, b in bw.items():
        if n not in wraps:
            less.append('%s %d→0' % (n, b))
    for n, c in sorted(dups.items()):
        b = bd.get(n, 1)
        if c > b:
            bad.append('맨 바깥에서 같은 함수를 또 정의했다: `%s` %d곳 (%s)' % (n, c, ', '.join('%s:%d' % x for x in S['tops'][n])))
    for n, b in bd.items():
        if dups.get(n, 1) < b:
            less.append('겹친 선언 %s %d→%d' % (n, b, dups.get(n, 1)))
    total, btotal = sum(wraps.values()), base.get('total', sum(bw.values()))
    lines.append('다시 정의: 지금 %d곳 · 기준 %d곳 (기준 %s %s)' % (total, btotal, base.get('ver', ''), base.get('made', '')))
    lines.append('맨 바깥 겹친 선언: 지금 %d개 · 기준 %d개' % (len(dups), len(bd)))
    if less:
        lines.append('줄었다(--update-base로 기준을 낮춘다): ' + ', '.join(less[:20]) + (' …' if len(less) > 20 else ''))
    if bad:
        lines.append('\n늘어난 것:')
        lines += [' - ' + x for x in bad[:40]]
    for x in lines:
        print(x)
    if a.json:
        with open(a.json, 'w', encoding='utf-8') as f:
            json.dump({'name': 'layers', 'ok': not bad, 'lines': lines, 'data': {'total': total, 'base_total': btotal, 'bad': bad, 'less': less, 'off': S['off'],
                       'dups': dups}}, f, ensure_ascii=False, indent=1)
    print('통과' if not bad else '실패')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
