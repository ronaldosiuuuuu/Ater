# 잔열 도트 생성기

`ui/data/janyeol-spr.js`(잔열 도트 표 `UI.jySpr`)는 손으로 고치지 않고 여기서 뽑는다.

- `node tools/janyeol_art/build.js`: 다시 뽑아 `ui/data/janyeol-spr.js`에 쓴다
- `node tools/janyeol_art/build.js --check`: 뽑은 것이 지금 파일과 다르면 실패한다(관문 `tools/gate.sh`)
- `node tools/janyeol_art/prev.js 그림.png 배율 이름|/정규식/ …`: 그림을 장마다 두 바탕(어두운 · 중간)에 늘어놓아 본다
- `node tools/janyeol_art/check.js`: 뽑힌 파일을 게임처럼 읽어 꼴을 보고 모음 그림을 남긴다 · `node tools/janyeol_art/qa.js`: 장마다의 장면을 320×180으로 그려 본다(그림은 `$JY_ART_OUT`, 기본은 임시 폴더)

파일: `core.js`(빛깔 · 램프 · 명암 · PNG) · `rig.js`(사람 뼈대) · `ulan*.js` · `others.js`(이벨 · 단원 · 신도) · `ibel2.js` · `chars.js`(요르) · `cast.js` · `more.js` · `extra.js` · `busts*.js`(얼굴) · `props.js`(소품 · 덧그림) · `icons.js`(기억 카드 그림) · `fx.js` · `painter.js`(배경: 층을 처음 그릴 때 굽는다) · `mods.js`(모든 모듈과 같은 그림의 다른 이름) · `head.txt`(뽑은 파일 머리 주석).

이펙트 일부(`pfx.json` → `fx_*` · `flame_mem*` · `flame_true`)는 pixelfx(MIT, Patch · Hugo Duprez · `.claude/skills/pixelfx/LICENSE`)의 효과를 구워 다시 칠한 것이다. 다시 구울 때만 `node tools/janyeol_art/pfx.mjs`.
