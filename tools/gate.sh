#!/usr/bin/env bash
# 관문 묶음을 한 번에 돌린다(r2). 새 판을 내기 전에 이것 하나만 돌리면 된다.
#   bash tools/gate.sh          기본(게임 자료 · 판 번호 · 지문 셋 · node 점검 · 정적 점검 · 함께 하기 · 화면 자료 · 2분쯤)
#   bash tools/gate.sh --fast   가장 가벼운 것만(지문 하나 · 1분쯤)
#   bash tools/gate.sh --full   화면을 하나하나 여는 무거운 것까지(15분쯤 · 화면 틀이나 흐름을 크게 고쳤을 때만)
# 무거운 도구는 하나씩 차례로 돈다. 끝에 통과 · 실패 표를 적고, 하나라도 실패하면 1로 끝난다.
# 앞 판과 견주는 도구의 기준은 AETHER_PREV(기본 git:origin/main). 지문은 3.4.1 그대로여야 한다(134명은 r6 새 기준).
cd "$(dirname "$0")/.." || exit 2
export AETHER_PREV="${AETHER_PREV:-git:origin/main}"
FAST=0; FULL=0; [ "$1" = "--fast" ] && FAST=1; [ "$1" = "--full" ] && FULL=1
LOG="${TMPDIR:-/tmp}/aether-gate.$$"; mkdir -p "$LOG"
names=(); codes=()
run(){ local name="$1"; shift; local f="$LOG/$(echo "$name" | tr ' /' '__').txt"
  printf '· %s … ' "$name"; "$@" >"$f" 2>&1; local c=$?; names+=("$name"); codes+=("$c")
  if [ $c -eq 0 ]; then echo "통과  $(tail -n 1 "$f" | cut -c1-90)"; else echo "실패($c)"; tail -n 12 "$f" | sed 's/^/    /'; fi; }
# 게임 자료(docs/gamedata/)는 맨 먼저 다시 뽑는다. 바뀌었으면 함께 올린다(자동 점검은 올린 것이 코드와 다르면 막는다)
run "게임 자료"            node tools/gamedata.js
run "판 번호"              node tools/bump.js --check
run "지문 기본"            python3 tools/smoke.py --expect 10afdd215413dd98
run "유희 카드"            node tools/yuhui_check.js
run "나락"                 node tools/narak_check.js
run "전사의 무덤"          node tools/mudeom_check.js
run "잔열"                 node tools/janyeol_check.js
run "잔열 흐름"            python3 tools/janyeol_flow.py --quick
run "잔열 도트"            node tools/janyeol_art/build.js --check
run "도트 표"              node tools/sprites.js "$LOG/sprites.png" --mobs
run "겹 지도"              python3 tools/layers.py --check
run "정적 점검"            python3 tools/ui_lint.py
if [ $FAST -eq 0 ]; then
  run "지문 40명"          python3 tools/smoke.py --chars 40 --n 1 --expect fdd3f966c9b69e25
  run "지문 134명"         python3 tools/smoke.py --chars 134 --expect b0edc9d63893745d
  run "함께 하기"          python3 tools/mp_check.py
  run "화면 자료"          python3 tools/vm_check.py
fi
if [ $FULL -eq 1 ]; then
  run "화면 크기"          python3 tools/ui_check.py --quick
  run "흐름"               python3 tools/flow_check.py --quick
  run "전투"               python3 tools/fight_check.py --quick
  run "등반"               python3 tools/tower_check.py --quick
  run "꼭 있어야 하는 노드" python3 tools/ui_contract_scan.py --quick --check
  run "잔열 화면 크기"     python3 tools/janyeol_shots.py --quick
fi
bad=0; for c in "${codes[@]}"; do [ "$c" -ne 0 ] && bad=$((bad+1)); done
echo "────────"; echo "관문 ${#codes[@]}개 가운데 실패 $bad개 (기록: $LOG)"
[ $bad -eq 0 ] && echo "모두 통과" || exit 1
