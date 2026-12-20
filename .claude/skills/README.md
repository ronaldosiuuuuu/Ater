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

## 그림 · 연출 스킬 (인체 · 아트 디렉션 · 샷 · 도트)

네 스킬이 할 일을 나눈다: 몸 · 얼굴 · 포즈 · 표정은 `figure-drawing`, 한 장의 구성 · 명암 · 빛 · 색 · 배경은 `art-direction`, 샷 크기 · 각도 · 초상과 컷인 띠의 구도 · 컷 차례는 `shot-framing`, 도트 · 팔레트 · 외곽선 · 프레임과 그리는 절차는 `pixel-art`.

- 기본 목표는 애니 가챠풍 도트 캐릭터다(큰 눈 · 캐릭터 고유 색은 선명하게 · 셀 명암 · 어두운 외곽선 한 줄 · 투명 바탕). 그리는 방법 · 도구 · 크기 · 색 수에는 제한이 없다(주인 규칙 2026-12-20). 바깥 AI 그림 생성은 쓰지 않는다.
- 그리는 절차(Process)는 `pixel-art/SKILL.md` 한 곳에 있다: 주인이 고른 그림이 기준이다(어떤 숫자 규칙도 그것을 덮지 않는다) · 한 번에 하나만 바꾸고 1배 · 4배로 전후를 나란히 본다(`pixel-art/scripts/ab.py`) · 고른 판은 파일마다 남긴다 · 규칙이 고른 모습을 바꾸게 되면 몰래 고치지 않고 A/B로 보여 준다 · 보고하기 전에 직접 본다.
- 애니 도트 흉상 만드는 법(배치 수치 · 눈 틀과 거울 규칙 · 눈썹 · 코 · 입 · 머리 · 명암)은 `pixel-art/references/anime-bust.md` 한 곳에 있다. 그리는 도우미는 `pixel-art/scripts/px.py`.
- 2026-12-20: 얼굴 수치(face34)와 都市伝説解体センター식 도트 문법을 고른 흉상에 그대로 적용했더니 더 나빠져 되돌렸다. 그래서 그 자료는 고를 수 있는 다른 화풍으로 `figure-drawing/references/alt-minimal/`에 옮겼다(주인이 그 화풍을 원할 때만 쓴다).

- `figure-drawing`: 2MeterScale/figure-drawing (MIT, `LICENSE-2MeterScale-figure-drawing`). gesture · construction · cloth-hair · line과 출처 표를 references로 두고, face · pixel · review와 `pixelcheck.py`(+ 시험)는 `references/alt-minimal/`에 둔다. SVG 마네킹 · 얼굴 생성기는 빼고, 남자 영웅 비율 · 아래에서 본 단축 · 힘쓰는 얼굴 해부 · 칼자루 쥔 손 · 바람 속 천은 새로 썼다(`references/action-and-strain.md`). mankidev/codixel (MIT)의 교훈 몇 줄을 옮겨 적었다(코드는 가져오지 않음)
- `art-direction`: 새로 씀. 빛 · 색 참고는 wuwangzhang1216/DirectorSKILL (MIT, `LICENSE-DirectorSKILL`)의 lighting-and-color에서 AI 영상 · 프롬프트 이야기를 지우고 발췌했다
- `shot-framing`: 새로 씀. 샷 언어 참고는 같은 DirectorSKILL의 cinematic-language · blocking-and-staging 발췌(AI 영상 · 프롬프트 이야기 지움)
- `pixel-art`의 `anime-bust.md` · `scripts/px.py` · `scripts/ab.py`: 새로 씀

넣지 않은 것: tamaproject360/drawing-skill(MIT · 화풍 83종 절차 회화 라이브러리, 800KB 한 파일 · 인체와 무관하고 pixelcore와 겹침), NousResearch hermes-agent pixel-art(MIT · 사진을 도트로 바꾸는 변환기, pixel-art와 겹침) · anatomy(이름과 달리 아이소메트릭 기계 그림), mankidev/codixel 본체(MIT · 참고 그림을 받아 도트로 바꾸고 뼈대를 거는 방식이라 표로 그리는 이 게임과 맞지 않음 · pixel-art와 겹침), fal-ai-community cinematography(MIT · fal 유료 생성 API용 프롬프트 · 내용이 얇음), nolanx shot-size-and-angle-language(MIT · 짧은 낱말 목록, shot-framing에 다 들어 있음), a5c-ai/babysitter shot-composition(MIT · DirectorSKILL과 겹침), rampstackco art-direction(MIT · 사진가 · 브랜드 의뢰서 작성용), theneoai/awesome-skills illustrator(표준이 아닌 「MIT + 서명 요구」 라이선스), simota/agent-skills(MIT · 말한 dot 스킬이 저장소에 없고 나머지는 웹 UI용).
