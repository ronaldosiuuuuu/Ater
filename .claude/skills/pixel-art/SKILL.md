---
name: pixel-art
description: "Pixel-art craft and the shared drawing Process for characters drawn in code or as character-grid tables, with the anime gacha pixel character as the default target (big glossy eyes, vivid identity colours, cel shading, one dark outline). Holds the Process all drawing skills follow (owner-approved picture = reference, one change at a time, before/after at 1× and 4×, keep every version), the anime pixel bust recipe (references/anime-bust.md), scripts/px.py (pixel canvas) and scripts/ab.py (before/after sheet), plus ramps, light, outlines, clusters, dithering, anti-aliasing, tiles, animation frames, sprite sheets and scaling. Use when drawing, fixing or reviewing a character, portrait or bust, monster, boss, item, icon or tile, when eyes or a face look off, or when sprites look flat, muddy, noisy or inconsistent. Not for effects (pixelfx), lit backgrounds (pixelcore), pose and expression (figure-drawing), framing (shot-framing) or a picture's value, light and colour plan (art-direction)."
---

<!-- References merged from three sources, each license in this folder:
     - omer-metin/skills-for-antigravity `pixel-art` and `pixel-art-sprites` (Apache-2.0, LICENSE): patterns.md,
       sharp-edges.md (+ two sections from pixel-art-sprites), checks.md (was validations.md), sprite-patterns.md.
     - willibrandon/pixel-plugin (MIT, LICENSE-willibrandon-pixel-plugin): dithering.md, animation-timing.md.
     - gamedev-skills/awesome-gamedev-agent-skills `create-game-assets` (Apache-2.0, LICENSE-awesome-gamedev-agent-skills,
       NOTICE-awesome-gamedev-agent-skills): art-direction.md.
     This SKILL.md, references/anime-bust.md, scripts/px.py and scripts/ab.py are own text and code. -->

# Pixel art

Every pixel is a decision. A picture that does not read at 1× at its real size has failed, however good it looks
zoomed in.

## Default target: anime gacha pixel character

- **Appeal first.** A character people want to collect: big expressive eyes (dark-to-bright iris ramp, a bright
  shine), a clear readable expression, a strong hairstyle. Busts and portraits: `references/anime-bust.md`.
- **Identity colours stay vivid.** A character's signature colours (hair, eyes, costume, signature prop) are never
  muted to "focus" the picture; separate parts with value, hue and the outline instead.
- **Cel shading.** Hard-edged tones, 3–5 hue-shifted steps per material, light from the top left, no pillow shading,
  no blur, no automatic anti-aliasing.
- **One closed dark outline** round the silhouette in a dark hue (not `#000`). Inside, parts separate by value and
  hue first; a line in the outline colour only where two masses of similar value meet (small battle sprites).
- **Readable silhouette** with the costume and props that make the character recognisable at 1×.
- **Transparent background** for characters, portraits and cut-in pictures unless the owner asks for one.
- **No limits on method** (owner, 2026-12-20): any tool, generator code, canvas size or colour count. The retro budgets
  in the references (4, 8–16 colours per sprite) describe old hardware, not rules here. Project rules still apply
  (repository section), and external AI image generation is not used.
- **Alternative minimal style** (flat colour, a tiny mark budget for faces, ukiyo-e-like or 都市伝説解体センター-like
  grammar, the face34 numbers): only when the owner asks for it. `../figure-drawing/references/alt-minimal/`.

## Process (all four drawing skills follow this)

1. **The owner's approved picture is the reference.** No number or rule in any skill overrides it. When a rule would
   change an approved look, make that change as a new version and show the owner an A/B; never apply it silently.
2. **Keep every version.** `<name>_v1`, `_v2` … each a source file plus its raw 1× PNG (`Canvas.save` writes the PNG
   and a 1× + 4× view sheet). Never overwrite an approved version, so it can be restored at once.
3. **One change at a time.** Render before and after side by side at 1× and 4×:
   `python3 -I .claude/skills/pixel-art/scripts/ab.py old.png new.png -o ab.png [--crop x,y,w,h]` (the crop adds
   a zoomed row, e.g. the eyes).
   Keep the change only if it is clearly better at 1×. If you are unsure, it is not.
4. **Look before reporting.** Open the PNG yourself, name the worst thing, fix it, look again.
5. **Show the owner** the view sheet or the A/B with one line on what changed and what is still weakest.

## Craft rules

1. **Silhouette first.** Filled solid it must still say what it is. Thin parts (spears, tails, fingers) need 2 px or
   they flicker and vanish in motion.
2. **One light direction** for the whole game (top left). Shade from it, never round the edges.
3. **Ramps, not gradients.** Shadows shift hue (usually warmer and darker for skin, cooler for cloth and hair), lights
   shift the other way. Pure white only for hot spots such as the eye shine. Near-duplicate colours are waste; there
   is no colour budget.
4. **Clusters, not speckle.** Pixels group into readable shapes; no lone pixels inside shapes; even steps on curves.
5. **Outlines are a set decision.** The default is the closed dark outline above, same thickness everywhere; selective
   outline (selout) only if the set already uses it.
6. **Hand-placed anti-aliasing only** on inner transitions, never against the background. No dithering on characters
   unless the set uses it; when used, a fixed pattern, never random.
7. **One pixel scale per layer.** Draw at the final size, show at integer scale with smoothing off, round positions,
   never rotate or resample pixel art (redraw instead).
8. **Fewer, better frames.** Strong key poses, holds for weight, anticipation before attacks, overshoot and settle.

## Faces

- Busts and portraits: `references/anime-bust.md` (layout measured from the approved bust, eye template and colour
  roles, mirror rule, brows, nose, mouth, blush, hair masses and braids, skin shading, failures to avoid).
- At sprite size (16–64 px tall) the eye is a small dark block per eye (one bright pixel if there is room), no white.
- Proportions, expressions and per-character variety: `figure-drawing`. Framing: `shot-framing`.

## Scripts

- `scripts/px.py`: pixel canvas with letters as palette keys (`poly`, `ell`, `rect`, `line`, `patch`, `outline`,
  `border`, `band_pixels`, `mirror_eye`, `save`, `rows`). Usage example at the top of the file. Needs numpy, Pillow.
- `scripts/ab.py`: before/after sheet for Process step 3.

## Which reference to read (only the one you need)

| Task | Read |
|---|---|
| a bust or portrait, eyes, face marks, hair, skin shading | `references/anime-bust.md` |
| palette, ramp, dither, selout, subpixel motion, tileset, frame economy | `references/patterns.md` |
| a sprite looks wrong and you need the cause and fix | `references/sharp-edges.md` |
| character structure, walk cycle, attack animation, sheet layout | `references/sprite-patterns.md` |
| frame counts and durations, classic cycles | `references/animation-timing.md` |
| dither pattern tables | `references/dithering.md` |
| keeping a family of sprites consistent | `references/art-direction.md` (read "seed" and "prompt" there as the approved reference picture) |
| code checks: smoothing off, integer scale, rounded positions | `references/checks.md` |

## Review

At 1× and at the in-game size over the real background, next to the approved reference and two sprites of the same
set: silhouette reads; eyes follow the recipe (both look the same way, shine on the light side, white only in the
corners); identity colours at full strength; outline closed and even; no speckle; ramps hue-shifted; nothing blurred.
Fix the worst item, look again, then report.

## In this repository (에테르)

The project's CLAUDE.md wins over anything here.

- Sprites are character-grid tables in code, not image files: `pxmon.js` (monster templates `PXMS`, monster → template
  `PXMK`, palette `PXPAL`, raid boss pictures `PXB`; render and check with
  `node tools/sprites.js [out.png] [--only key] [--scale 4] [--mobs]`), `look.js` (outfits `LOOK` that `pxChar` in
  `pix.js` puts on the fight sprite; `pxPortrait` renders it small for the dex, home and detail face slots), and
  `ui/data/*-spr*.js` (tomb `mudeom-spr.js`; abyss weapons `narak-spr.js` and `narak-spr-rot.js`, relics
  `narak-relic-spr.js`, characters and bosses `narak-chr-spr.js`, attacks `narak-atk-spr.js`, effects
  `narak-fx-spr.js`, zones `narak-zone-spr.js`, drawn by `ui/screens/narak-fx.js`).
- Draft a new picture with `scripts/px.py`, then copy `Canvas.rows()` into the table with the letters mapped to that
  table's palette.
- Drawing code must not change how many times random numbers are drawn (the fight fingerprints must stay the same);
  UI code uses `UI.rand`, never `Math.random`.
- Look in the game: `node tools/gallery.js chars|mons|fight` (pictures in `shots/`, not committed).
