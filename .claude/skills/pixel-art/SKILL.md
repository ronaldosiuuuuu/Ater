---
name: pixel-art
description: "Pixel-art craft for sprites drawn by hand or as character-grid tables in code: silhouettes at 1x, palettes and hue-shifted ramps, light direction and shading (no pillow shading), outlines and selout, clusters, dithering, anti-aliasing rules, tiles, walk/attack/idle frames and timing, sprite sheets, integer scaling, and art direction that keeps a set consistent. Use when drawing, fixing or reviewing characters, monsters, bosses, portraits, items, icons or tiles, or when sprites look flat, muddy, noisy or inconsistent. Not for skill and hit effects (pixelfx) or lit backgrounds, parallax and scenes (pixelcore), or body proportion, pose, faces and expressions (figure-drawing)."
---

<!-- Merged for this repository from three sources, each license in this folder:
     - omer-metin/skills-for-antigravity `pixel-art` and `pixel-art-sprites` (Apache-2.0, LICENSE): identity and core
       rules condensed from the pixel-art SKILL.md; references patterns.md, sharp_edges.md (+ two sections from
       pixel-art-sprites), validations.md (now checks.md) and pixel-art-sprites patterns.md (now sprite-patterns.md).
       Removed the instruction to "politely correct" the user and to ignore other approaches.
     - willibrandon/pixel-plugin (MIT, LICENSE-willibrandon-pixel-plugin): dithering-patterns.md and the animator
       reference.md only; its skills need the Aseprite app and MCP, which are not used here.
     - gamedev-skills/awesome-gamedev-agent-skills `create-game-assets` (Apache-2.0, LICENSE-awesome-gamedev-agent-skills,
       NOTICE-awesome-gamedev-agent-skills): references/art-direction.md only.
     This SKILL.md is new text; the references are unchanged except where their first line says so. -->

# Pixel art

Pixel art is not low-resolution painting: every pixel is a decision. Constraints (few colors, few frames, a fixed grid)
are the tools. If a sprite does not read at 1x on the real background, it has failed, however good it looks zoomed in.

## In Ater (에테르)

The project's CLAUDE.md wins over anything here. Sprites are character-grid tables, not image files:
`pxmon.js` (monster and boss tables `PXMS` · `PXB`, palette `PXPAL`; check with `node tools/sprites.js`),
`look.js` (character outfits read by `pxChar` in `pix.js`), `ui/data/janyeol-spr.js`, `ui/data/mudeom-spr.js`,
`ui/data/narak-spr.js`, `ui/data/narak-relic-spr.js`. Drawing code must not change how many times random numbers
are drawn (the replay fingerprints must stay the same), and the UI uses `UI.rand`, never `Math.random`. Look at the
result in the game (`tools/gallery.js chars|mons|fight`, screenshots in `shots/`), not only in the table.

## Core rules

1. **Silhouette first.** Fill the sprite solid black: it must still say what it is. Thin parts (spears, tails, fingers)
   need 2 px or they flicker and vanish in motion.
2. **One light direction for the whole game** (usually top-left). Shade from that light, never around the edges
   ("pillow shading" is the mark of an amateur).
3. **Ramps, not gradients.** 3–5 steps per material; shift hue toward cool in shadow and warm in light; no pure black
   shadows or pure white highlights except for a few hot spots. Fewer colors, used consistently, beat many.
4. **Clusters, not speckle.** Pixels group into readable shapes; no lone pixels inside shapes; no "doubles" (2-px
   steps) breaking a line's rhythm.
5. **Outlines are a style decision** made once for the whole set: same thickness everywhere; selective outline (selout)
   lightens the outline where light hits.
6. **No automatic anti-aliasing.** Hand-place AA only on inner color transitions, never against the background
   (halos). Dither sparingly and with a fixed pattern, never with a random threshold.
7. **One pixel scale.** Never mix sprite resolutions; draw at integer scale with smoothing off; round positions to
   whole pixels; never rotate pixel art freely (redraw angles instead).
8. **Fewer, better frames.** A 4-frame walk with good key poses beats 12 mediocre ones; hold frames for weight,
   anticipate before attacks, overshoot and settle after.

## Which reference to read (only the one you need)

| task | read |
|---|---|
| technique for a palette, ramp, dither, selout, subpixel motion, tileset, proportions, frame economy | `references/patterns.md` |
| a sprite looks wrong and you need the cause and fix | `references/sharp-edges.md` |
| character structure, walk cycle, attack animation, sprite sheet layout | `references/sprite-patterns.md` |
| frame counts, frame durations, classic cycles, animation principles in pixels | `references/animation-timing.md` |
| dither pattern tables (Bayer 2x2/4x4/8x8, checker, hatching, textures) | `references/dithering.md` |
| keeping a family of sprites consistent, writing a visual target | `references/art-direction.md` |
| code checks: smoothing off, integer scale, rounded positions, frame sizes | `references/checks.md` |

## Review a sprite

Look at it at 1x and at its in-game size over the real background, next to two existing sprites of the same family.
Name the single worst thing (silhouette, value contrast, ramp, outline drift, speckle, timing), fix that, look again.
Report what changed and what is still the weakest part.
