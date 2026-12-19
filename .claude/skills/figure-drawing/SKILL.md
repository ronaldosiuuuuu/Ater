---
name: figure-drawing
description: "Human figure construction for characters drawn in code (sprite tables, rigged painters, full-screen cutscene panels): proportions in head units, gesture and line of action, contrapposto and braced action poses, foreshortening from low or high cameras, faces and expressions (strain, rage, grief), hands and grips, cloth and hair under gravity and wind, and what each detail is worth at each size from 16 px sprites to 640×360+ panels. Use when a person looks stiff, mirror-symmetric, tube-limbed, off-proportion, flat in a low angle, has a weak expression or a paddle hand, or when planning a new character pose or close-up. Not for palettes, ramps, outlines, dithering or animation frames (pixel-art), framing and camera (shot-framing), whole-image composition, value plan and lighting design (art-direction), effects (pixelfx) or lit backgrounds (pixelcore)."
---

<!-- Built for this repository. References gesture/construction/face/cloth-hair/line/pixel/review/sources.md and
     scripts/pixelcheck.py (+ test) are from 2MeterScale/figure-drawing (MIT, LICENSE-2MeterScale-figure-drawing), bodies
     unchanged. references/action-and-strain.md and this file are new; §8 there restates lessons from mankidev/codixel
     (MIT, Copyright (c) 2026 mankidev; nothing copied). Its SVG mannequin and face generator scripts were not taken. -->

# Figure drawing

A figure works when it is **built in 3D, posed with weight, and designed flat**: masses and landmarks first (hidden),
a pose with a line of action and opposing tilts, then few deliberate shapes on top. Pixels are drawn again at the target
size, never a downscale of a big drawing.

## Order of work

1. **Brief in words, in head units (H).** Heads tall, camera height and angle (from `shot-framing`), which leg carries
   the weight or which way the force runs, the expression, the character's LEFT/RIGHT for every one-sided detail
   (lost ear, missing arm, scar).
2. **Gesture**: one C/S line of action, opposite shoulder/hip tilts, arms doing different jobs. `references/gesture.md`;
   action and struggle poses `references/action-and-strain.md` §3.
3. **Construction**: masses (head, rib cage egg, pelvis), tapered limbs with visible joints, hands with wrist and thumb,
   feet with heel and arch. `references/construction.md`; adult male and heroic proportions `action-and-strain.md` §1.
4. **Foreshortening** if the camera is not at chest height: size by distance, overlaps, cross-contours bending with eye
   level, under-planes. `action-and-strain.md` §2.
5. **Face**: hidden scaffold, then a mark budget. `references/face.md`; strain/effort anatomy `action-and-strain.md` §4.
6. **Hands and grips**: `construction.md` (hands), `action-and-strain.md` §5.
7. **Cloth and hair**: anchors, gravity, one wind. `references/cloth-hair.md`, `action-and-strain.md` §6.
8. **Line weight and tangents** (for outlined art): `references/line.md`.
9. **Pixels**: how much detail the size earns (`action-and-strain.md` §7) and the pixel close-up grammar
   (`references/pixel.md`). Palette, ramps, outlines and clusters themselves belong to `pixel-art`.
10. **Review** before showing: `references/review.md` plus the checklist below.

## Hard rules

- All plan numbers in H, so the figure can be redrawn at any size.
- No mirror symmetry in a pose; no part with parallel sides; every joint shows in the contour.
- The silhouette must read filled solid at the final size (arms off the torso, weapon clear of the body).
- One light direction per picture, decided with the framing; shading shapes follow planes that face away from it.
- Every detail must be nameable at its final size. A mark nobody can name (a bandage that reads as a sticker, a knee
  wrap that reads as a stain) is removed or redesigned into a clear shape.
- Trace only your own underdrawings; never third-party images.

## Review checklist (one pass, fix the worst item, look again)

- [ ] Line of action visible in the silhouette; shoulders and hips tilt opposite or the brace diagonal is clear
- [ ] Heads-tall and landmarks match the brief (measure in H on the render)
- [ ] Foreshortening consistent with the camera: near parts bigger, cross-contours bend the right way, under-planes shown
- [ ] Face: expression readable at 1× by brows + eyes + mouth alone; jaw and neck attached; far eye inside the contour
- [ ] Hands: wrist narrower than knuckles, thumb reads, grip direction right for LEFT/RIGHT
- [ ] Cloth and hair: anchored, one wind, folds grouped and varied, free ends taper
- [ ] Nothing unnamed on face, joints or clothes; looked at 1× and enlarged, next to an existing character of the set

## 에테르에서는

The project's CLAUDE.md rules win over anything here (drawing code never changes how often the fight's random numbers
are drawn; UI code uses `UI.rand`).

- **잔열 art** is generated, not hand-edited: `tools/janyeol_art/` writes `ui/data/janyeol-spr.js` (`node
  tools/janyeol_art/build.js`, `--check` in the gate). People are built in `rig.js` (body rig), `ulan*.js`,
  `others.js`, `busts*.js` (faces). Full-screen panels use `art320.js` (layers wall → figure → front, `render` lights
  each layer, `eye` draws an eye, `soften` breaks light bands); the 울란 clash/hero panels are in `clash.js`. Look at
  results with `node tools/janyeol_art/prev.js` and `qa.js`.
- Owner rule: illustrations and cutscene panels may be any resolution (640×360 or more); fight sprites stay small.
  The panel player (`ui/screens/janyeol.js`, `{cut:'cu'}`) currently fits panels into the 320×180 buffer by integer
  scale, so a larger panel needs that drawing path changed first.
- Other sprite tables: `pxmon.js`, `look.js` (via `pix.js`), `ui/data/mudeom-spr.js`, `ui/data/narak-spr.js`.
- `scripts/pixelcheck.py` checks a text-grid sprite (line-colour masses, colour budget, closed outline):
  `python3 -I scripts/pixelcheck.py SPRITE.txt --palette pal.json`.
