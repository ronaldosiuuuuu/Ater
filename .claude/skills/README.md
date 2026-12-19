# 바깥에서 가져온 스킬

- `humanize` · `humanize-korean` · `humanize-redo` · `humanize-scan` + `../agents/humanize-*.md`: epoko77-ai/im-not-ai (MIT). 한국어 글의 AI 티를 걷어 낸다.
- `find-docs`: upstash/context7 (MIT). 라이브러리 최신 문서를 찾는다(`npx ctx7@latest`, 바깥 접속이 필요하다). 같은 일을 하던 `context7-cli` · `context7-mcp`는 겹쳐서 뺐다(세션에 붙은 Context7 도구와도 겹친다).

게임에는 들어가지 않는다(작업 도구).

## 게임 만들기 스킬 (v.0.0.42 뒤에 넣음)

검토해서 넣었다. 바깥 전송 · 마음대로 커밋 · 지시 덮어쓰기가 있는 것은 빼거나 그 줄을 지웠다(손본 곳은 각 SKILL.md 맨 위에 적었다). 폴더마다 원본 LICENSE(Apache는 NOTICE도)를 둔다.

- gamedev-skills/awesome-gamedev-agent-skills (Apache-2.0): game-feel · platformer · input-systems · camera-systems · level-design · dialogue-systems · visual-novel · audio-design · game-ui-ux · game-ai · roguelike · card-game · rpg · web-game-playtest
- Donchitos/Claude-Code-Game-Studios (MIT, 손봄): playtest-report · balance-check
- omer-metin/skills-for-antigravity (Apache-2.0, 손봄): narrative-design · game-design-core

## 도트 스킬

셋이 할 일을 나눈다. 같은 요청에 둘이 함께 불리지 않게 설명마다 「이럴 땐 저 스킬」을 적었다.

- `pixel-art`: 캐릭터 · 몬스터 · 보스 · 초상 · 아이템 · 타일 · 팔레트 · 명암 · 애니메이션 프레임. omer-metin/skills-for-antigravity의 pixel-art · pixel-art-sprites(Apache-2.0)를 합치고, willibrandon/pixel-plugin(MIT)의 디더링 · 애니메이션 타이밍, awesome-gamedev-agent-skills(Apache-2.0)의 아트 디렉션을 참고 파일로 붙였다
- `pixelfx`: 스킬 · 타격 이펙트. patch-gg/pixelfx(MIT). 게시 · 설치 권유와 상업 글꼴 갤러리는 뺐다. 그린 그림은 `pixelfx/records/`(올리지 않음)
- `pixelcore`: 빛을 계산한 배경 · 장면 · 패럴랙스 · 시험 장면. 주인이 준 스킬(MIT). 게임 안에 엔진을 옮기지 않는다(방법과 시험용)

넣지 않은 것: pixelbolt(pixelfx · pixel-art와 겹침, 깨끗하고 오프라인으로 돈다 · 필요하면 나중에), perfectpixel · agent-sprite-forge(유료 그림 생성 API), Aseprite 스킬(앱이 없다 · 쓸 만한 참고만 pixel-art에 옮김), 3D · 셰이더 스킬(게임이 Canvas 2D).

## 겹침 정리

- 설계 스킬의 설명에서 이 저장소에 없는 스킬 이름(Godot · Unity · Unreal 전용 등)을 지우고, 서로 겹치는 것끼리 쓰임 경계를 적었다: 이야기(narrative-design) · 대화 자료(dialogue-systems) · 대사 표시(visual-novel), 레벨(level-design) · 점프 감각(platformer), 손맛(game-feel) · 카메라(camera-systems) · 입력(input-systems) · 화면(game-ui-ux), 수치(rpg) · 밸런스 점검(balance-check)
- `humanize` · `humanize-redo`는 직접 부를 때만 돈다(humanize-korean과 함께 불리지 않는다)
