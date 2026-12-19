# 잔열 음악 · 효과음 원본

잔열(`UI.jy`)의 곡과 효과음을 처음 만들 때 쓴 원본과 점검 도구다. 게임이 실제로 읽는 것은 `engine.js`이고, 그 뒤로 `engine.js` 쪽에서 손본 곳이 있으므로 **고칠 때는 `engine.js`를 고친다**(이 폴더의 `jm.js` · `sfx.js`는 참고용 처음 판).

| 이 폴더 | `engine.js`의 자리 |
| --- | --- |
| `jm.js` | 「잔열 음악 · 소리 장치(이야기 전체)」 묶음: 해시 `jh` · 잡음 `jmNb` · 악기 `jmPipe` · `jmBell` · `jmIron` … · 겹 조절 `bgmLayer` · `bgmLayers` · `bgmPlayL` · `bgmTempo` · `bgmPan` · `bgmTone` · `bgmCut` · `sndEar`, 그리고 곡 표 `TRK`의 jy… 칸(`jyForge` · `jyStar` · `jySnow` · `jyGate` · `jyPrayer` · `jyCut` · `jyYor` · `jyMira` · `jyDorn` · `jyFei` · `jyDanjang` · `jyFlame` · `jyFinal` · `jyEnd` · `jyCredits`) |
| `sfx.js` | 효과음 표 `SFX`의 jy… 칸(`jyCoal` · `jyFlint` · `jyParry` …) |

규칙은 `engine.js`와 같다: 소리 쪽 코드는 `Math.random`을 부르지 않는다(잡음은 LCG 버퍼 · 흔들림은 `jh`).

## 점검 도구 (게임을 브라우저로 연다 · Playwright)

- `node tools/janyeol_audio/render.js [tracks|sfx|all] [id,id]`: 곡 · 효과음을 OfflineAudioContext로 그려 크기 · 클리핑 · NaN 수치와 파형 · 스펙트로그램 그림을 남긴다(그림은 `$JY_AUDIO_OUT`, 기본은 임시 폴더).
- `node tools/janyeol_audio/live.js`: 실제 소리 장치로 곡마다 틀어 보고 겹 · 빠르기 · 자리 · 끊기 · 귀 단절이 오류 없이 도는지 본다.
- `node tools/janyeol_audio/dbg.js "식"`: 게임을 열고 식 하나를 돌려 값을 찍는다.
