---
name: pixelfx
description: "Pixel-art VFX in code: 244 ready-made effects (fire, explosions, ice, lightning, slashes, impacts, projectiles, spells, status, weather, pickups, transitions) with hit timing (wind-up, hit-stop, recovery), plus a render-look-refine loop and checks for new ones. Use for a skill effect, hit spark, projectile, aura, explosion or any animated effect, or when effects look weak. Not for character or monster sprites, palettes or tiles (pixel-art), or lit backgrounds and scenes (pixelcore)."
license: MIT
compatibility: Node 18 or newer. ffmpeg is optional (GIF and MP4 previews).
---

<!-- From patch-gg/pixelfx v0.3.1 (MIT, see LICENSE and NOTICE.md). Modified for this repository: shorter description that
     names sibling skills; the skill, src/, docs/AUTHORING.md, docs/CATALOG.md and the render/act/check/list/new/compare/
     montage/sheets tools are copied into this one folder, so every path resolves from here; "Before anything" no longer
     clones the repository; removed the section that offered to install the `pch` CLI (curl | sh) and publish on Patch; left
     out the web gallery (its font is not MIT), the gallery build/serve tools, index.mjs and README GIFs; package.json trimmed
     (no dev dependencies); sections "Put it in the game" and "Native code" moved to docs/INTEGRATION.md. Effect code is unchanged. -->

> **In Ater (에테르)**: effects in the game are drawn in code (`pxfx.js` for skill effects, `ui/screens/narak-fx.js`,
> `ui/screens/janyeol.js`) as solid, non-blurred pixel blobs, with no `Math.random` in drawing code. Use this library as a
> reference and sketchpad: render an effect, look at it, then port the technique (timing, phases, palette ramp, particle
> rules) into the game's own drawing code and style. Do not import these ES modules into the game as is: the game loads
> classic scripts in a fixed order from `index.html` (see CLAUDE.md).

# pixelfx

Pixel art effects as code. Each effect is one file, `src/fx/<category>/<name>.js`, that draws into two buffers:
**color** (pixels: opaque, dithered or truly translucent) and **light** (additive glow). No images, so an effect
can be played live, recolored, mirrored, reseeded and rendered to a sprite sheet for any engine.

The method is Hugo Duprez's ([How to make (good) pixel art effects with
Claude](https://www.spritefusion.com/blog/how-to-make-good-pixel-art-effects-with-claude)): code is clay, trust
your eyes, feed your references. One-shot prompts make mediocre effects. Drafts you render, look at and refine
make good ones.

## Before anything

1. The pixelfx checkout is this skill's folder: `PFX=<absolute path of this skill's folder>` (here
   `.claude/skills/pixelfx`). Every `node tools/...` below runs as `node "$PFX/tools/..."` from any working directory.
   No install step: the tools use only Node 18+ (ffmpeg only for `--gif` / `--mp4`).
2. Check it runs: `node "$PFX/tools/render.mjs" fire/torch` writes `$PFX/records/fire/torch/contact.png` (`records/` and
   `sheets/` are git-ignored; `--out <dir>` renders elsewhere). Open that PNG with your image-reading tool: contact sheets
   are how you see every effect.

## 1. Look for an existing effect first

`node tools/list.mjs <words>` searches ids, names, tags and descriptions (`node tools/list.mjs frost`,
`node tools/list.mjs slash loop`). `docs/CATALOG.md` lists everything by category. Render the candidates and
look at them before choosing. Most requests are an existing effect with different options:

- `palette`: the main ramp, dark to bright, as hex strings. Any `PAL` ramp in `src/core/color.js` (fire ember
  lava smoke dust ice water electric volt poison holy heal arcane shadow blood earth stone gold leaf wood metal
  bone neon cyber matrix candy night) or your own. A blue fire is `{"palette": PAL.ice}`.
- `seed` for a different but equivalent take; `flip` to face left; `angle` to rotate; `light` (0..1+) for glow
  strength; plus each effect's own knobs in its `meta.options` (size, count, radius, text, height...).
- Try options without editing code: `node tools/render.mjs fire/torch --opts '{"palette":["#102","#215","#43a","#8cf","#fff"]}'`.

## 2. Put it in the game

Read `docs/INTEGRATION.md` when you need the live JS API (`createFx`, `createAct`, `composite`), sprite-sheet export
(`render.mjs <id> --sheet`), the `act` timing (`windup`, `hits[].t`, `freeze`, `recovery`) or porting to native code.
For Ater the usual path is the last one: read the effect file and its `act` timing, then re-draw it in the game's code.

## 3. Make a new one

Read `docs/AUTHORING.md` first: it is the contract (meta, `draw(p, t, o)` for pure effects or `create(o)` for
simulated ones, local coordinates, seamless loops, ending empty), the toolkit, the painter API and the quality bar.
Then:

1. **Say it in one line** with art direction: what it is, how it moves, its palette, its timing. "A frost nova:
   crystals erupt in a ring from the feet outward, a white flash at the center, shards spin off, the floor stays
   frosted and fades."
2. **Find references** in the library: `node tools/list.mjs <words>`, then read the two or three closest effect
   files and borrow their techniques (`Particles` and `Bits` in `src/core/sim.js` for sparks, smoke and debris,
   `p.disc` for translucent volumes, `cycle` for seamless particles, `tileFbm` scrolls for flames and water). Look at
   the closest of [Hugo Duprez's effects](https://www.spritefusion.com/pixel-art-vfx) too: they are the quality bar.
   If his has more detail, light or life at the same size on screen, yours isn't done.
3. **Draft.** `node tools/new.mjs <category>/<name>` (add `--loop` for a loop) gives a working file. When the
   direction is open, write 3 to 5 genuinely different drafts (`<name>-a.js` .. `-e.js`), render them all
   (`node tools/render.mjs "<category>/<name>-*"`) and look at every contact sheet before choosing. Show the user
   the strongest two or three if they're around (`--gif` makes animations to share).
4. **Look, judge, fix.** Render, open `records/<id>/contact.png`, and judge like a picky pixel artist. Fix the
   worst thing, render again. Three rounds minimum; a showpiece takes more. `--all` shows every frame,
   `--mp4` shows motion at full speed.
5. **Act it out** if a character is involved: add `export const act` (see "Acts" in `docs/AUTHORING.md`), with a wind-up before t = 0,
   a pose change on the release frame, a freeze on contact and a recovery. `node tools/act.mjs <id>` shows consecutive 12 fps steps:
   judge motion from those and from `--mp4`, not from a contact sheet's samples.
6. **Check.** `node tools/check.mjs <id>` catches drawing outside the canvas, one-shots that don't end empty,
   loop seams, unseeded randomness and slow frames, and in an act: keys out of order, unknown pose fields and hands
   that teleport. Fix until it passes clean. Delete the drafts you didn't keep.

What to look for, and the usual fix:

| you see | fix |
|---|---|
| it reads as mush at 1x | fewer colors, a clear silhouette, one focal point, bigger shapes |
| speckle: lone noise pixels inside shapes | threshold noise less, quantize with `at()`, no noise on small shapes |
| floaty, no punch | fast in, slow out (`ease.outQuart`/`outExpo`), a 1 to 2 frame white hero frame, shorter total time |
| stiff or mechanical | vary every particle (size, speed, delay, life), add secondary motion (sparks, smoke, debris) |
| washed out | less glow (k 0.2 to 0.5), darker edge steps, keep white for the hottest core only |
| flat | light from one side: brighter top-left, darker bottom-right step; a darker ramp step at the base |
| smooth gradients, vector look | hard ramp steps in color; softness only in light and in translucent smoke |
| a checkerboard where smoke should be | `SMOKE`, `VAPOUR` or `DUST` particles, or `p.disc`: truly translucent, lit on top |
| seam when a loop wraps | `cycle`, `loopNoise(phase)`, whole-cell `tileNoise` scrolls, `sin(phase * TAU * n)` |
| a one-shot that pops off | let it shrink, dither out or fall away before t = duration |
| a great effect on a dead character | give it an act: wind-up, release pose, freeze on contact, a target that reacts, recovery |
| the act feels weightless | a wind-up the opposite way to the blow, a longer freeze (up to 0.2 s), a bigger silhouette change, shake |
| the hit lands out of sync | move the hit key to the effect's own constant, not to a time you eyeballed |
| he holds the weapon badly | keep a bend in the elbow, shafts in front of the chest; on a swing the blade lags the hand; arms reach about 15 px and don't stretch, so step the body in |
| his arms cross or the pose looks flat | he faces three-quarters towards us: for open arms the near hand goes left (`fx < 0`), far hand right, with `turn: 1`; `yaw` really turns him |

Directional effects face right, ground effects stand on y = 0, actor effects wrap `o.actor` (a 24 x 38 stock
character's mask and pixels), and nothing uses `Math.random`. Generic motifs are fine; never recreate a specific game's
sprites, characters or logos.
