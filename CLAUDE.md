# 에테르(Ater) 작업 안내

빌드 없는 순수 JavaScript + Canvas 2D 게임. `index.html`이 스크립트를 차례로 읽는다(클래식 스크립트, 모두 전역을 나눠 쓴다). 순서가 곧 동작이다.

## 파일 구조

- `index.html`: 화면 뼈대, 스크립트 · CSS 읽는 순서, 보안 정책(CSP). 안에 스크립트를 직접 쓰지 않는다(`<style>`도 없다. 모양은 `ui/`의 CSS)
- `boot.js`: 맨 먼저 읽는다(예전 기록 지우기 같은 것 · 조사 고르기 `josa(낱말,'이/가')` · 켤 때 주소 `BOOTQ`: 초대 방 코드 `room` · `bc` · 자동 시험 `auto`). 이름 뒤 조사는 「(이)가」로 쓰지 말고 `josa`로 고른다
- `engine.js`: 엔진(경기장 · 캐릭터 · 스킬 · 판 진행 · 고르는 화면). 1.8.3까지 `index.html` 안에 있던 것
- `start.js`: 맨 나중에 읽는다(서비스 워커 걸기 · 새 판 알림 · 다 읽힘 표시 `body.ready`와 UI 사건 `ready`)
- `cardtext*.js`, `chars.js`, `seosa*.js`, `jeon*.js`, `sinhwa.js`, `rebirth.js`, `igril.js`(1.9.6 이그릴 · 카드 원문 포함): 카드 원문과 캐릭터
- `brain*.js`: 컴퓨터 조작, `kits.js` · `wkits*.js` · `pkits.js` · `build.js`: 스킬 꾸러미
- `net.js`: 함께 하기(PeerJS · 방장 기기에서 판이 돈다)
- `game/`: 게임다운 겉옷(등반 · 뽑기 · 임무 · 업적 · 태그매치 …). 판(버전)마다 앞의 함수를 감싸 고치는 덩어리로 쌓여 있다.
  - `hoisted.js`: 앞 파일이 뒤 파일의 함수를 부르는 경우 그 함수만 모아 먼저 읽는다
  - `core.js` → `meta.js` → `v1.0-1.2.js` → `v1.3-1.5.js` → `v1.6-1.7.0.js` → `v1.7.1-1.8.3.js` → `v1.8.4.js`(함께 하기 손질) → `v1.8.5.js`(저장 지키기 · 태그매치 끝 · 화면 방식) → `v1.8.6.js`(무작위는 가진 캐릭터만) → `v1.8.7.js`(친구 · 초대 · 무작위 안내) → `v1.8.10.js`(상대 · 팀원 칸도 가진 캐릭터만) → `v1.8.11.js`(연습 · 함께 하기에서도 가진 캐릭터만) → `v1.8.12.js`(무작위로 고르면 이름을 가린다) → `v1.8.13.js`(판 시작 때 편성 보여 주기) → `v1.8.14.js`(화면 다듬기 · 함께 하기 무작위 표시 · 익명 통계 · 글자 크기) → `v1.9.5.js`(등반 손질) → `v1.9.8.js`(등반 처치 회복) → `v1.9.9.js`(보유 권능 및 장비 창) → `v1.9.10.js`(등반 보정 걸기 · 등급 딱지 · 꼬리표 · 시너지 자리) → `v1.9.11.js`(등반 결과 바로 확정 · 기록 지우기 확인 창 · 창 둘 막기) → `v2.0.js`(등반 시너지 30종 · 겹침 상한 · 스킬 고르기) → `v2.0-items.js`(새 권능 · 시너지 문장 · 인장 · 세트 · 물약 · 고유 시너지) → `v2.1.js`(함께 등반: 사람마다 따로 고르기 · 보상 다시 뽑기) → `v2.2.3.js`(화면 방향 고정 손질) → `v2.3.js`(등반 권능 · 장비 · 시너지 스킬 보완 · 시너지 줄 · 도감) → `v2.4.js`(세계관에 맞춘 이름 · 서사 글) → `v2.5.js`(등반 화면 다듬기: 고를 것 위로 · 가진 것 접기 · 딱지 · 줄 목록) → `v2.6.js`(친구 접속 상태 · 마지막 접속 시간) → `v2.7.js`(등반 권능 레벨 Lv.1~5 · 권능 칸 한도 · 버릴 권능 고르기 · 주는 피해 합적용의 권능 몫) → `v2.7.1.js`(권능 레벨 딱지 · 레벨에 따른 설명 수치 `plTextHtml` · 레벨 없는 권능 `PLFLAT`) → `v2.7.4.js`(채팅 한도에서 비우기 · 채팅 줄 세워 보내기) → `v2.7.5.js`(등반 싸움 그만두기 = 패배 · 함께 등반 「함께하는 사람」 칸 · 고르는 동안 채팅) → `v2.7.6.js`(화면 높이가 어긋나면 다시 맞추기) → `v2.7.8.js`(함께 등반 팀 정보: 체력 · 증표 · 권능 보기 · 상인 「다 봤다」) → `v2.8.0.js`(편의 · 가시성: 즐겨찾기 · 최근 전적 · 임무 모두 받기 · 결과 덧줄 · 스킬 준비 알림 · 소리 크기 · 상대 색 · 지연 시간 · 지난 등반 · 설정 되돌리기. 저장 칸 `aetherQol`) → `yuhui.js`(유희 카드 결투 엔진: 카드 `YH.C` · 무기 `YH.W` · 효과 `YH.FX` · 추천 덱 `YH.PRE` · 컴퓨터 `YH.ai`. 화면과 떨어진 순수 계산이라 node로도 돈다) → `v2.9.0.js`(유희 탭 · 덱 고치기 · 결투 화면 · 친구 결투. 저장 칸 `aetherYuhui`. 주고받는 말은 `t:'yh'` 하나이고, 손님이 보낸 것은 이 파일의 방장 쪽 앞 처리가, 방장이 보낸 것은 `yhFix`가 거른다) → `v2.9.4.js`(대전 · 등반 · 메뉴 편의: 멈춤 화면의 걸린 상태 · 등반 체력 막대와 싸움 요약 · 재화 줄 · 마지막 탭 기억 · 탭 밀어 넘기기 · 설정 찾기. 저장 칸 `aetherTab`) → `v2.9.5.js`(함께 등반 손님의 끝 화면 요약 · 상인에서 증표가 모자란 물건 흐리게) → `v2.9.6.js`(같은 권능을 다시 집으면 처음 한 번은 시너지 +1: 표시 `TW.sy2` · 셈은 `synCount`를 감싼다) → `juwi.js`(주시하는 존재 224개 명단 `JW.B`(화면에는 칭호만 띄운다 · 이름은 정체 칸 `w`에 두고 드러내지 않는다) · 가호 틀 `JW.GT` · 문턱과 확률 `JW.N` · 대사 표 `JW.SIT`(상황) · `JW.MOOD`(진영 반응) · `JW.FULL` · `JW.FQ` · 개입 표 `JW.IV`(글은 `JW.IVT` · 존재마다의 것은 `JW.BIV` · 낱말로 종류 정하기 `JW.IVKEY`) · 위업 재현의 시련 표 `JW.TR`(존재마다의 시련은 조건 표가 붙고 `JW.BTR`로 건다) · 시너지 연계 `JW.SYX`(수치 `JW.BV`) — 주시 · 가호 · 개입 밸런스와 대사는 이 파일의 표만 고친다. node로도 읽힌다) → `v3.0.0.js`(등반의 주시 · 초대 · 부름(가호) · 시련 · 반목 · 3.1.0부터 싸움 중 주시(`jwScan` · `jwLive`)와 개입(`jwIvDo`) · 끝난 뒤 종합 · 3.2.0 · 3.3.0부터 파일 끝에 새 시너지 여덟(주시 · 위업 · 후원 · 혼돈 · 이계 · 희망 · 절망 · 가중)과 새 권능 서른다섯. 사람마다의 표시는 `TW.jw` 하나 · 손님에게는 `twme.jw`(`jwFix`가 거른다) · 손님이 고른 것은 `twc a:'jw'`. 저장 칸 `aetherJuwi` = 도감) → `flow.js`(4.0 셈 모음: 옛 누름 처리기 속 셈을 이름 있는 함수로 꺼냈다. 뽑기 `pullAt` · 별무리 뽑기 `sgDraw` · 재림 `reOpen` · 완성 `doneOpen`. 화면은 그리지 않는다. 난수 차례는 앞 판과 같다. 큰 단추 「싸우기」 · 「다시」 · 「돌아가기」는 파일 끝 `fightPress` · `againPress` · `backPress` 한 곳에서 단다: 다시 감싸지 말고 이 함수를 고친다) → `narak.js`(4.1.0 떨어지는 나락의 셈 `NK`: 일곱 구역 35층 `NK.ZONE` · 유물 300 `NK.A`(5.0.0부터 고유 `u`: 같은 고유 유물은 레벨이 가장 높은 하나만 적용 · 겹친 칸은 `calc`의 `dup` · 유물마다 최대 레벨 `mx` · 기본값 `N.mx` · 자리 조건 `cond`: 글 `NK.ACOND` · 맞는지 `NK.condOk`) · 영구 강화 단계 보상 `N.mile` · 석판 41 `NK.T` · 가방 가로 6 × 세로 7(처음 24칸 `N.open0` · 칸 차례 `NK.ORDER`) · 계열 열둘과 세트 효과 `NK.SET`(2 · 4 · 6 · 8개) · 차림 `NK.GARB`(여는 조건 `garbOk` · 고른 것은 저장의 `M.garb` → 판의 `R.garb`) · 상점(`mkShop`: 할인 `sale` · 주력 계열 `main` · 새로 고침 `NK.shopReroll` · 유물 강화 `ench` · 치료 `heal` · 값은 `N.price`) · 시작 계약 `NK.PACT`(단계 `pact` · `NK.pactPick`) · 용어 풀이 `NK.KW`(능력치 → 용어 `NK.kwOf` · 계열의 용어 `NK.FAMKW`) · 무기 여덟 `NK.WP`(특성 `up` · 제련 `N.forge`) · 레벨(`N.lv` · `NK.gainXp` · 단계 `lvup`: 오르면 유물 · 석판 셋 가운데 하나 `NK.lvPick` · 건너뛰기 `NK.lvSkip`) · 강화 제단(단계 `altar` · `NK.enchant`: 유물에 남는 레벨 `p`) · 대시 횟수 `N.dash` · 숫자 `NK.N`(심도 `depth` · 콤보 `combo` · 엘리트 특성 `affix`도 여기 · 심도 수치는 단계별 배열). 구역 · 계열 · 무기 · 유물에 붙는 세계관 한 줄은 이미 세계관에 적힌 낱말만 빌려 쓴다. 나락의 화면 글은 게임에서 흔히 쓰는 말(보스 · 엘리트 · 웨이브 · 골드 · 대시 · 쿨타임 · 세트 효과)로 적는다 · 가방 셈 `NK.calc` · 석판 돌리기 `NK.rotate`(물건의 `r` 0~3) · 물약 `R.pot`(`NK.drink` · 싸움 안은 sim) · 사건 표 `NK.EV`(`NK.choose`) · 한 판 진행 `NK.newRun` … `NK.payout`. 난수는 판의 씨앗으로 돌아 싸움 셈 난수를 건드리지 않는다. node로도 읽힌다) → `narak-sim.js`(나락의 싸움 셈 `NK.sim`: 적 `MOB` · 문지기 `BOSS` · 층 배율 `K`. 화면을 그리지 않는다) — 나락 밸런스는 이 두 파일의 표만 고친다
- 등반 숫자(실력 구간 · 상대 등급 · 능력치 보정 · 보상 코인 · 등급 확률 · 회복 · 증표 · 상인 값)는 `game/core.js`의 등반 수치표 `TWB` 한 곳에 있다. 등반 밸런스는 이 표만 고친다(권능 칸 `pwSlots` · 권능 레벨 배율 `plK` · 주는 피해 계산식 `dealSoft` · 받는 피해 감소 상한 `drMax`도 여기 있다). 꼬리표(`TAGRULE` · `TAGX`)는 `game/v1.9.10.js`, 시너지(표 `SYDEF` · 캐릭터 배정 `TWSYN` · 장비 소속 `GSY` · 효과 `synLayer`)는 `game/v2.0.js`
- `ui/`: 새 화면(4.0.0 리빌딩) 바탕. 읽는 차례는 `boot.js` → `ui/tokens.css` → `ui/legacy.css` → `ui/kit.css` → `ui/screens.css`(여기까지 `<head>`) → `ui/base.js`(body 끝 스크립트 줄 맨 앞. head에 두면 첫 그림이 늦다) → 카드 · 엔진 · `net.js` … → `game/` 줄 → `ui/icons.js` → `ui/vm.js` → `ui/shell.js` → `ui/screens/home.js` · `adventure.js` · `sheets.js` · `roster.js` · `detail.js` · `collect.js` → `ui/data/achprog.js` → `ui/screens/result.js` · `box.js` · `me.js` · `settings.js` · `tower.js` · `together.js` · `yuhui.js` · `narak-fx.js` · `narak.js` → `ui/fight.js` → `ui/bridge.js` → `story2.js` → `start.js`
  - `base.js`: 전역 `UI` 하나. 글 넣기 `UI.h` · `UI.raw` · 사건 `UI.on` · `UI.emit` · 난수 `UI.rand` · 저장 `UI.store`(`'ui'` = `aetherUI` · `'dev'` = `aetherUiDev`) · 창 등록부 `UI.reg` · `UI.back` · `UI.closeAll`. 사건은 `ready`(다 읽힘) · `title:gone` · `room:invite`와, 자료가 바뀔 때 내는 `pf` · `tower` · `qol` · `sel` · `page` · `room` · `chat` · `friends` · `netstat`(연결 상태 글) · `fight`(싸움 시작 true · 끝 false) · `seldraw`(고르는 칸을 다시 그림) · `info`(캐릭터 상세 열림) · `toast`(알림 글) · `reg`(창 등록부가 연 창 · 닫은 창 `{open,shut}`). 화면은 노드를 엿보는 시계나 관찰자 대신 이 사건을 듣는다. 뒤로 · Esc의 옛 갈래는 `backStep.on`에 넣는다(나중에 넣은 것이 먼저)
  - `tokens.css`: 색 · 글꼴 · 조작 크기 변수(`:root`)
  - `kit.css`: 새 부품(`ae-` 단추 · 고르기 · 칩 · 딱지 · 카드 · 막대 …)과 옛 class(`.go` · `.ghost` · 고르기 줄 · `.bcard` · 등급 딱지 …)에 입히는 새 옷, 끝에 움직임 줄이기(`body.rm`)
  - `vm.js`: 화면이 읽는 자료 묶음(`UI.vm`: 홈 · 배지 · 방 안 자리 `roomRole`과 자리마다 누를 수 있는 것 표 `ROLE`). DOM을 만지지 않고 게임 자료를 고치지 않는다
  - `shell.js`: 메뉴 뼈대(`UI.shell`): 위 띠 · 아래 탭 다섯(홈 · 모험 · 캐릭터 · 뽑기 · 함께) · 쌓는 화면 작은 머리(←) · 방 알약과 방 시트 · 키보드 · 「무엇이 어디로 갔나」 한 장
  - `fight.js`: 싸움 HUD(`UI.fight`): 위 한 줄 체력(나 · 가운데 ≡ · 상대)의 가운데 칸과 판 시간, 체력 줄에 보일 「화면용 상대」 `UI.fight.foe(foe)`(셈의 `foe`는 그대로, 2대2 이상에서 자주 바뀌지 않게) · 멈춤 시트(열고 닫힐 때 UI 사건 `pz`) · 그만두기 확인 · 끝 도장 · 손님 지연 시간 자리(가운데 칸 밑). 떠 있는 칸 엿보기는 따로 시계를 두지 않고 0.25초 UI 사건 `hud:tick`을 듣는다. 모양은 `ui/screens.css` 「싸움 HUD」. 판 중에 `#hud` 높이가 바뀌지 않게 한다(바뀌면 `game/v2.7.6.js`가 경기장을 다시 재며 그림을 한 번 더 그려 셈 난수 차례가 어긋난다)
  - `screens/`: 탭마다의 새 화면. `home.js`(오늘 할 일 · 나 VS 상대) · `adventure.js`(모험 탭 입구) · `sheets.js`(판 설정 · 누구로 싸울까 시트 `UI.sheet`: 옛 칸을 잠깐 옮겨 담고 닫으면 제자리로) · `roster.js`(캐릭터 도감 `UI.dex`: 수집 막대 · 초성 찾기 · 칸 격자 · 거르기 · 무작위 시트. 옛 목록 `#list`는 숨겨 두고 다시 그려질 때 따라 그린다) · `detail.js`(캐릭터 상세 `UI.detail`: 옛 창 `#info`를 요약 · 고르기 · 성장 · 탭 셋으로 다시 늘어놓는다. `info(key)` 그대로. 넓은 화면에서는 도감 오른쪽 칸) · `collect.js`(뽑기 탭 `UI.collect`: 배너 · 천장 막대 · 곧 재림/완성 · 별무리 뽑기 · 파편, 뽑기 카드 연출과 등급순 결과, 재림 · 완성 전후 카드 `#ae-momentv`. 옛 `drawBag` · `gachaScreen`이 이것을 부른다) · `result.js`(판 끝 정산 `UI.res`: 등급 도장 · 받은 것 장부(줄 합 = 코인 차이) · 경험치 · 결과에서 임무 받기 · 결과 동안 뜬 알림은 받은 소식으로) · `box.js`(보상함 `UI.box`: 임무 받기 · 모두 받기 · 받은 소식. 종 배지. 업적 창 `UI.ach`도 여기. 옛 `achScreen`이 부른다) · `me.js`(내 정보 `UI.me`: 프로필 · 칭호 · 레벨 보상 길 · 최근 전적 · 업적 · 도감 칸 · 계정 관리 · 위험 구역. 옛 `drawRec`가 부른다) · `settings.js`(설정 `UI.opts`: 묶음 표 `SETG` 아홉 · 켬/끔 스위치 · 묶음마다 처음 값으로와 되돌리기 · 찾기 · 멈춤의 빠른 다섯. 옛 `drawOpts`가 부른다. 표에 없는 새 설정은 「실험실」로 간다). `adventure.js`에는 이야기 `UI.story` · 오늘의 도전 `UI.daily`(14일 달력 `aetherUI.dh`)도 있다 · `tower.js`(등반 틀 `UI.tw`: 맨 위 상태 띠(체력 · 증표 · 권능 칸 · 탑 진행 줄 · 보스까지) · 이긴 뒤 도장과 「보상 → 부름 → 길」 단계 줄 · 쓰러지면 「이번 등반」 카드 · 첫 화면 규칙 접기와 캐릭터 줄 · 카드 아이콘 · 길 위험 눈금 · 시너지 변화 칩 · 상인은 살 수 있는 것 먼저 · 주시 접기. 값은 `UI.vm.towerVM()`(혼자 · 방장 · 손님 같은 꼴). 옛 그리기는 감싸지 않고 `#tw-body`가 바뀐 뒤에 붙인다). 등반은 `towerScreen`(셈 `twPrep` → 그리기 → 함께면 보내기 `coopSend`, 맨 바깥 겹 끝)과 그리기만 하는 `towerRender`(game/flow.js)로 나뉜다: 셈이 바뀐 뒤에만 `towerScreen`, 다시 그리기만 할 때는 `towerRender`. 같은 화면을 다시 그리면 스크롤 자리를 지킨다. 손님에게 보내는 고를 것 목록은 화면이 아니라 자료에서 만든다(`tvFromData` ← core.js `twCardsH`) · `together.js`(함께 탭 · 방 시트 · 초대 카드 `UI.together`: 맨 위 상태 줄(`#n-stat` · `#n-web` · 「연결이 안 될 때」를 옮겨 둔다) · 방 밖(「친구와 하기」 = `#n-host` · 코드로 들어가기 · 놓친 초대 `aetherUI.fr.miss` · 친구 줄 한 번에 초대) · 방 안(방 코드 · 두 편 사람 칸 · 방장이 정한 판 「바뀜」 · 채팅 세 줄 · 방 나가기 두 번) · 위 띠 방 알약이 여는 방 시트 `#ae-roomv` · 친구 초대 위 띠 카드 `#invv` · 초대 링크 카드 `#ae-joinv`. 옛 노드는 옮기기만 하고 옛 명단 `#n-list`는 숨긴 그릇에 둔다(편 바꾸기 · 내보내기는 그 노드를 눌러 맡긴다). 넓은 창에서는 두 단(왼쪽 방 · 오른쪽 채팅 · 친구 · 나)) · `yuhui.js`(유희 첫 화면과 결투 끝 카드 `UI.yuhui`: 방 안이면 「친구와 결투」가 맨 위. 결투 셈 · `t:'yh'` · 저장은 `game/v2.9.0.js` 그대로이고 그쪽 `yhHome` · `yhDraw`가 부른다)
  - `screens/narak-fx.js`(나락의 그림 `UI.nkfx`: 싸움 캔버스 그리기 `draw` · 사건 → 이펙트 `ev` · 유물과 석판 아이콘 `icon`. 구역 빛깔 `ZV` · 적 그림 `MOBD` · 보스 그림 `BOSSD` · 무기 그림 `WPD`. 셈은 하지 않고 `narak.js`보다 먼저 읽는다)
  - `screens/narak.js`(떨어지는 나락 `UI.narak`: 첫 화면은 `#abyss`에, 한 판은 창 `#nkv`에 그린다(가방 · 보관 · 길 · 상인 · 쉼터 · 싸움 캔버스 `#nk-cv`). 누름은 모두 `data-nk`. 5.1.0부터 넓은 화면은 두 단(`.nk-colA` 고를 것 · `.nk-colB` 가방, 단마다 따로 스크롤) · 키보드(숫자 = 고르기 · Enter = 큰 단추 · 싸움은 WASD · Space · E · Q · P). 저장 칸 `aetherNarak`. 혼자서만 한다. 연습 가방은 판과 따로인 `R.lab`(저장은 가방 코드 `M.lab` · 코드 셈은 `NK.bagCode` · `NK.bagFrom`). 모양은 `ui/narak.css`(`ui/screens.css` 다음에 읽는다))
  - `data/achprog.js`: 업적 진행 셈(`UI.achprog`: 업적마다 지금 · 목표 `of(id)` · 거의 다 된 업적 `near(n)`). 읽기만 한다
  - `screens.css`: 새 화면의 모양(셸 · 홈 · 시트 · 창 크기마다의 배치)
  - `icons.js`: 선 아이콘 묶음. `UI.icon(이름)`(UI.h에 끼우는 글) · `UI.icon.el(이름)`(노드) · 이름 목록 `UI.icon.names`
  - `legacy.css`: 옛 `index.html`의 `<style>`과 JS가 넣던 `<style>`을 옮긴 것. 끝에 층 표(창 띠마다의 z-index)
  - `bridge.js`: 옛 화면과 잇는 한 겹(창 표 · 뒤로 · Esc는 맨 위 창 하나만 · 판 시작 때 창 모두 닫기 · 소리 켜기). 모든 `game/` 덩어리 뒤에 읽는다
- `sw.js`: 서비스 워커(오프라인 · 새 판 받기)
- `tools/smoke.py`: 자동 점검(대전표 지문 · 저장 파일), `tools/mp_check.py`: 함께 하기 점검, `tools/yuhui_check.js`: 유희 카드 효과 점검(`node tools/yuhui_check.js`), `tools/narak_check.js`: 나락 자료 · 가방 셈 · 자동으로 여러 판 돌리기(`node tools/narak_check.js`) — 모두 GitHub에 올릴 때마다 돈다
- `tools/layers.py`: 겹 지도(`docs/겹지도.md`), `tools/perf.py`: 성능 기록(`docs/성능.md`), `tools/balance.py`: 밸런스 보고(`docs/밸런스.md`). `--json docs/밸런스.json`으로 짝마다 승패까지 남긴 것이 캐릭터 손보기의 기준선이고, 손본 뒤 `--base docs/밸런스.json`으로 돌리면 달라진 캐릭터가 보고에 함께 적힌다(기준선 파일은 손보기 한 묶음이 끝났을 때만 새로 쓴다)
- 4.0.0 리빌딩 점검(앞 판은 `git:main` · 환경 변수 `AETHER_PREV`로 바꾼다): `tools/ui_lint.py`(정적 점검 · 톱니 기준 `ui_lint_base.json`), `tools/ui_check.py`(화면 크기마다 넘침 · 손가락 크기 · 창 겹침 · 뒤로/Esc · 기준 `ui_base.json`), `tools/flow_check.py` · `fight_check.py` · `tower_check.py`(흐름 · 싸움 · 등반의 셈이 앞 판과 같은지), `tools/ui_contract_scan.py`(여는 동안 꼭 있어야 하는 노드 찾기), `tools/vm_check.py`(화면 자료 묶음 `UI.vm`의 값이 게임 자료와 맞는지), `tools/tlib.py`(함께 쓰는 도우미). `ui_contract_scan` 말고는 GitHub에서도 알림용으로 돈다(실패해도 판 내기를 막지 않는다). 지킬 것 목록은 `tools/ui_contract.json`, 알려진 문제는 `tools/*_known.json`(고치면 지운다). 톱니가 줄면 `ui_lint.py --update`로 낮추고 올리지 않는다(다시 정의가 줄면 `layers.py --update-base`)

## 새 판을 낼 때

1. 고친 내용은 새 덩어리 파일 `game/vX.Y.Z.js`에 쓰거나 해당 파일에서 고친다. 새 파일은 `index.html`의 `game/` 스크립트 줄 맨 뒤(`ui/bridge.js` 앞)에 넣는다.
2. 새 파일에서 정의한 함수를 앞 파일이 읽는 즉시(파일을 읽는 동안) 부르면 안 된다. 그래야 하면 그 함수를 `game/hoisted.js`로 옮긴다.
3. 판 번호: `game/core.js`의 `VER`, `net.js`의 `APPV`(함께 하기에서 같은 판인지 보는 숫자), `game/v1.0-1.2.js`의 `PATCH` 맨 위, `CHANGELOG.md`, `README.md` 배지, `sw.js`의 `V`.
4. 파일을 더하거나 빼면 `sw.js`의 `FILES`도 고친다.
5. 점검: `python tools/smoke.py`. 동작을 바꾸지 않는 정리라면 `--chars 134`의 지문이 그대로여야 한다(1.9.6부터 134명). 4.0.0 리빌딩 동안에는 관문 묶음이 모두 통과해야 한다: 지문 셋(`smoke.py --expect 10afdd215413dd98` · `--chars 40 --n 1 --expect fdd3f966c9b69e25` · `--chars 134 --expect 810aff4e96b3ce39`, 3.4.1 그대로) · `node tools/yuhui_check.js` · `node tools/narak_check.js` · `layers.py --check` · `ui_lint.py` · `mp_check.py` · `ui_check.py --quick` · `flow_check.py --quick` · `fight_check.py --quick` · `tower_check.py --quick` · `ui_contract_scan.py --quick --check`. 브라우저를 여는 무거운 도구는 하나씩 돌린다.

## 지킬 규칙 (요청에 없어도 늘 지킨다)

1. 화면에 글을 넣을 때: 남이 보낸 것 · 사람이 적은 것 · 저장에서 읽은 것은 `esc()`(따옴표까지 바꾼다)나 `textContent`로 넣는다. `innerHTML`에 날것을 넣지 않는다.
2. `index.html`에 인라인 스크립트나 `onclick=` 같은 속성을 쓰지 않는다(CSP가 막는다). 새 바깥 주소에 접속해야 하면 `index.html`의 CSP(`connect-src` 등)에 그 주소를 더한다.
3. 함께 하기: 메시지 처리는 감싸지 말고 `onMsg('host'|'client',{pre,post})`로 등록한다(net.js의 처리기 모음). 손님이 보낸 것은 방장이(`net.js`의 `hostIn` · `hostBase`), 방장이 보낸 것은 손님이(`game/v1.8.4.js`의 `fix`) 거른다. 새 메시지 종류를 만들면 양쪽 검사도 더한다. 이름은 `cleanName`, 글은 `cleanText`, 캐릭터 · 맵 이름은 `hasK` · `okKey`로 확인한다.
4. 보상 코드: 원문을 저장소에 두지 않는다(`CODEH`처럼). 패치 내역 · CHANGELOG · README · 커밋 메시지에도 코드 이름을 적지 않는다.
5. 비밀값(계정 · 비밀번호 · 열쇠 · 토큰)은 저장소에도 화면 쪽 코드에도 두지 않는다. `relay.json`에는 주소만 둔다.
6. 저장 가져오기는 `SAVEKEYS`(game/meta.js)에 있는 칸만 받는다. 새 저장 칸(localStorage 열쇠)을 만들면 거기에 더한다. 이 기기에만 둘 칸은 넣지 않고 `tools/ui_contract.json`의 storage에 「기기 전용」으로 적는다(화면 칸 `aetherUI`는 SAVEKEYS에 있고, `aetherUiDev`는 기기 전용이다).
7. 저작권 표기는 `ronaldosiuuuuu`로 한다.
8. 공개되는 글(패치 내역 · CHANGELOG · README · 커밋 메시지 · PR · GitHub 자동 점검 이름 · 주석 · `docs/`)에는 보안 · 중계 서버 · 계정 설정에 대한 작업을 자세히 적지 않는다. 「[안정성] 접속 안정성이 개선되었습니다」 정도로만 적는다. 관리 기록과 할 일은 저장소 밖(관리 페이지)에 둔다.
9. 개인 정보(이메일 · 실명 · 계정 이름)는 저장소 · 사이트 · 주소(예: workers.dev 이름)에 드러나지 않게 한다.
10. 새 화면(`ui/`):
    - `ui/`의 `.js`는 파일 전체를 즉시 실행 함수로 감싸고 맨 위 선언을 두지 않는다. 새 전역은 `UI`(ui/base.js) · `BOOTQ`(boot.js) 둘뿐이다.
    - 화면 글은 `` UI.h`…` ``(끼운 값을 저절로 esc한다) · `UI.raw`(우리가 만든 HTML만)로 넣고, 난수는 `UI.rand`를 쓴다(`Math.random`은 셈 난수라 부르는 곳을 늘리지 않는다).
    - JS로 `<style>`을 새로 넣지 않는다. `ui/legacy.css`는 줄이기만 하고, 새 CSS는 `ui/`의 새 파일에 둔다.
    - 창은 `UI.reg`에 등록하고(`ui/bridge.js`의 창 표) z-index는 층 표(`ui/legacy.css` 끝)의 띠를 따른다. 판이 시작되면 열린 창은 `UI.closeAll`로 닫는다(남길 창은 `keep`).
    - 색은 토큰(`--bg-*` · `--ink-*` · `--gold` · `--aether` · `--g-*`)으로, 새 부품은 `kit.css`의 `ae-` 부품으로, 아이콘은 `UI.icon`으로 쓴다. 움직임은 `--d-*` 토큰으로 주고 `body.rm`(설정 「움직임 줄이기」)에서 꺼지게 한다(싸움 셈은 건드리지 않는다).
    - 초대 링크(`?room=`) · `?bc` · 자동 시험은 주소나 `navigator.webdriver`를 다시 보지 말고 `BOOTQ`로 가른다.

## 요청을 받을 때 (만드는 사람은 개발자가 아니다)

요청은 대개 `docs/작업요청.md` 양식으로, 게임을 하는 사람의 말로 온다. 파일 이름이나 코드 말은 없다.

1. 어떤 파일을 고칠지는 네가 찾는다. 시작 전에 쉬운 말로 계획(무엇을 · 어느 파일 · 어떻게 확인)을 보이고 "좋아"를 받은 뒤 고친다. 오타 같은 작은 일은 바로 해도 된다.
2. 요청이 흐리면 짐작하지 말고 고를 수 있는 질문으로 되묻는다(인터뷰). 「완성 기준」이 비어 있으면 네가 제안하고 확인받는다.
3. 판 번호 · 점검 · `sw.js` 같은 위의 규칙은 요청에 없어도 지킨다.
4. 끝나면 증거로 보고한다: `tools/smoke.py` 결과 줄, 직접 열어 본 화면. "됐다"만 말하지 않는다. 코드 설명은 하지 않고 게임에서 무엇이 달라졌는지만 쉬운 말로 적는다.
5. 「지금 다른 곳에서 하는 작업」에 적힌 파일은 건드리지 않는다. 꼭 건드려야 하면 먼저 말한다.

## 말투

화면 글과 주석은 지금처럼 쉬운 우리말 평서체(…한다)로 쓴다.

### 깃허브 소개 글 (README · 프로필)

전문가 말투의 합니다체로 쓴다(「…입니다」 · 「…할 수 있습니다」 · 「…을 지원합니다」). 억지로 순우리말로 바꾼 낱말은 쓰지 않고 업계에서 흔히 쓰는 말을 쓴다: 단추 → 버튼, 판 → 버전, 편 → 팀, 지나온 길 → 업데이트 내역, 만든 방식 → 기술 스택, 방장 → 호스트, 고르다 → 선택하다. 게임 화면에 실제로 적힌 이름(「친구와 하기」 · 「싸우기」 등)은 그대로 적는다. 평서체(…한다)와 쉬운 우리말은 화면 글과 주석에만 쓴다. 숫자와 버튼 이름은 쓰기 전에 지금 게임과 맞는지 확인한다.

### 패치 노트 · 업데이트 안내 (게임 안 패치 내역 · CHANGELOG · 커밋 메시지 제목)

게임사가 유저에게 쓰는 말로 쓴다. 만드는 사람 말투(반말 · 짧은 말)를 섞어도 된다.

- 판 머리는 「1.9.0 업데이트」처럼 쓴다. 커밋 메시지 제목도 「1.9.0 업데이트: 친구 초대 추가 외」처럼 쓴다.
- 줄마다 앞에 분류를 단다: `[신규]` `[개선]` `[밸런스]` `[버그 수정]` `[안정성]` `[이벤트]`
- 문장은 안내체로 쓴다: "~이 추가되었습니다", "~이 개선되었습니다", "~현상이 수정되었습니다", "~이 상향/하향되었습니다".
- 유저가 겪은 일로 적는다(무엇이 보였고 이제 어떻게 되는지). 파일 이름 · 함수 · 코드 말은 쓰지 않는다.
- 보안 · 중계 서버 · 계정 작업은 `[안정성] 접속 안정성이 개선되었습니다` 정도로만 적는다(규칙 8). 보상 코드 이름은 쓰지 않는다(규칙 4).
- 예: `[버그 수정] 태그매치에서 손님이 이겼는데 경기가 끝나지 않던 현상이 수정되었습니다.` · `[밸런스] 마법사 계열 피해량이 상향되었습니다.`
