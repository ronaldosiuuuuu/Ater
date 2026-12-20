---
name: figure-drawing
description: "Human figure and face construction for characters drawn in code or as pixel tables (default style: the anime gacha pixel character): proportions in head units by style (SD 2–2.5 heads, anime bust, anime full body, realistic and heroic adults), gesture and line of action, contrapposto and braced action poses, foreshortening from low or high cameras, anime faces (construction, eyes, per-character variety so faces are not clones), expressions (joy, anger, grief, surprise, strain), hands and grips, cloth and hair under gravity and wind, detail per size. Use when a person looks stiff, mirror-symmetric, off-proportion or flat in a low angle, when faces look identical, uncanny or expressionless, when a hand reads as a paddle, or when planning a new character, pose or close-up. Not for palettes, outlines, the pixel bust recipe and the drawing Process (pixel-art), framing (shot-framing), the value, light and colour plan (art-direction), effects (pixelfx) or lit backgrounds (pixelcore)."
---

<!-- References gesture/construction/cloth-hair/line/sources.md and everything in references/alt-minimal/ (face, pixel,
     review, pixelcheck.py + test) are from 2MeterScale/figure-drawing (MIT, LICENSE-2MeterScale-figure-drawing), bodies
     unchanged. references/action-and-strain.md and this file are own text; §8 there restates lessons from
     mankidev/codixel (MIT, Copyright (c) 2026 mankidev; nothing copied). Its SVG mannequin and face generator scripts
     were not taken. -->

# Figure drawing

A figure works when it is **built in 3D, posed with weight, and designed flat**: masses and landmarks first (hidden),
a pose with a line of action and opposing tilts, then few deliberate shapes on top. The default style is the anime
gacha pixel character (`pixel-art`). Numbers here are starting points: follow the **Process** in
`../pixel-art/SKILL.md` (the owner-approved picture is the reference, one change at a time, A/B before/after).

## Order of work

1. **Brief in words, in head units (H).** Style and heads tall, camera height and angle (`shot-framing`), which leg
   carries the weight or which way the force runs, the expression, the character's LEFT/RIGHT for one-sided details.
2. **Gesture**: one C/S line of action, opposite shoulder/hip tilts, arms doing different jobs. `references/gesture.md`;
   action and struggle `references/action-and-strain.md` §3.
3. **Construction**: head, rib cage, pelvis, tapered limbs with visible joints, hands with wrist and thumb.
   `references/construction.md`; adult male and heroic proportions `action-and-strain.md` §1.
4. **Foreshortening** if the camera is not at chest height: `action-and-strain.md` §2.
5. **Face**: anime faces below; busts and portraits `../pixel-art/references/anime-bust.md`; strain anatomy
   `action-and-strain.md` §4.
6. **Hands and grips**: `construction.md` (hands), `action-and-strain.md` §5.
7. **Cloth and hair**: anchors, gravity, one wind. `references/cloth-hair.md`, `action-and-strain.md` §6; hair as big
   masses (bust recipe §4).
8. **Line weight and tangents** for outlined art at illustration size: `references/line.md`.
9. **Detail per size**: `action-and-strain.md` §7. Pixels themselves (ramps, outline, clusters): `pixel-art`.
10. **Review** with the checklist below, then Process steps 4–5.

## Proportions by style (starting points)

| Style | Height | Notes |
|---|---|---|
| SD battle sprite | 2–2.5 H | head 40–50 % of the height, short limbs, weapon readable; eyes are dark blocks, no white |
| Anime bust / portrait | head over half the height of a square frame | layout in the bust recipe §1 |
| Anime full body | 6–7.5 H | slightly larger head, longer legs, smaller hands and feet than realistic |
| Realistic adult | 7.5 H | `construction.md`, `action-and-strain.md` §1 |
| Heroic key art | 8–8.5 H | extra length in the legs, never the head |

## Anime faces (default)

- **Build:** skull and jaw as one soft shape, a round jaw to a small chin, eye line just below the middle of the head
  (counting the hair), big eyes about one eye-width apart, small nose (highlight and shadow wedge, no outline), small
  mouth, brows a few pixels above the lash. Numbers: bust recipe §1.
- **The eyes carry the face:** iris fills the opening, white only in the corners, lash heaviest at the outer corner,
  shine on the light side, other eye by the mirror rule (bust recipe §2).
- **Different people, different faces.** Never give every character the same eye. Keep the construction; vary lash
  silhouette, opening height and tilt, iris colour and pupil, brows, jaw, hair silhouette (bust recipe §7). Show 2–3
  variants side by side and let the owner pick.
- **Bangs** cover the forehead; hair is big masses with a few strand lines, not strands everywhere.
- **Not uncanny:** both pupils look the same way; eyes neither tiny nor far apart; no white ring round the iris; no
  realistic nose or lips on an anime face.

## Anime expressions (change the marks, keep the construction)

| Expression | Brows | Eyes | Mouth | Extra |
|---|---|---|---|---|
| Soft / smile | relaxed, level | full template | short line, corners up 1 px | blush hatches |
| Joy | raised, curved | closed into ∩ arcs, or lower lid pushed up | open and wide, dark inside | blush |
| Anger | inner ends down and together | upper lid lowered across the iris top | small with corners down, or a clenched teeth band | shadow over the eyes |
| Sad | inner ends up | outer corners droop, an extra wet glint, tears | small, corners down | |
| Surprise / fear | high, arched | wider; white above the iris only here; smaller pupil | small open O | sweat drop |
| Resolve / strain | low, angled in | narrowed, lower lid up | set, or a clenched teeth band | `action-and-strain.md` §4 |

## Hard rules

- Plan in H so the figure can be redrawn at any size; an approved picture still beats the numbers.
- No mirror symmetry in a full-body pose; no part with parallel sides; joints show in the contour. A front bust may be
  near symmetric, with the eyes by the mirror rule.
- The silhouette must read filled solid at the final size (arms off the torso, weapon clear of the body).
- One light direction per picture (top left by default); shading follows planes that face away from it.
- Every detail must be nameable at its final size; a mark nobody can name is removed or redesigned.
- Trace only your own underdrawings; never third-party images.

## Review checklist (one pass, fix the worst item, look again)

- [ ] Heads tall and landmarks match the brief and the approved reference
- [ ] Line of action visible; shoulders and hips tilt opposite or the brace diagonal is clear
- [ ] Foreshortening consistent with the camera: near parts bigger, cross-contours bend the right way
- [ ] Face: eyes by the recipe, expression readable at 1× by brows + eyes + mouth, this character's eyes differ from
      the rest of the cast
- [ ] Hands: wrist narrower than knuckles, thumb reads, grip right for LEFT/RIGHT
- [ ] Cloth and hair anchored, one wind, free ends taper
- [ ] Looked at 1× and enlarged, next to the approved reference and an existing character of the set

## Alternative minimal style

`references/alt-minimal/` holds the 2MeterScale face numbers (face34), a minimal dot grammar modelled on
都市伝説解体センター, their review list and `pixelcheck.py`. Use them only when the owner asks for that style: applied to
the approved anime bust they made it worse (2026-12-20).

## In this repository (에테르)

The project's CLAUDE.md wins over anything here (drawing code never changes how often the fight's random numbers are
drawn; UI code uses `UI.rand`).

- Fight sprites are tiny: character outfits in `look.js` (drawn by `pxChar` in `pix.js`), monsters and raid bosses in
  `pxmon.js`, abyss characters in `ui/data/narak-chr-spr.js`, tomb pictures in `ui/data/mudeom-spr.js`. At that size
  draw the silhouette, line of action, weapon angle and one colour per mass (`action-and-strain.md` §7, first row).
- Portraits and illustrations may be any size (owner rule); draft them with `../pixel-art/scripts/px.py` and the bust
  recipe.
- Look in the game: `node tools/gallery.js chars|mons|fight` (pictures in `shots/`).
