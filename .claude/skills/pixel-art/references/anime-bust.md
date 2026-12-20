<!-- Own text for these drawing skills. Every number and template below was measured from, or copied out of, the first
     owner-approved anime pixel bust (128×128, drawn with ../scripts/px.py, 2026-12-20). Numbers are where to start;
     an owner-approved picture beats them (Process in ../SKILL.md). -->

# Anime pixel bust recipe

The default portrait look: a front-facing head-and-shoulders bust, big glossy eyes, a soft expression, vivid identity
colours, cel shading lit from the top left, one closed dark outline, transparent background. Draw it in code at the
final size with `../scripts/px.py`: big shapes back to front, hand-made templates for eyes, brows and mouth, the
outline last. Never draw it big and shrink it, never enlarge a small one.

Draw order of the approved bust: props behind the shoulders → body and clothes (neck first) → hair mass behind the
head → face polygon and ear → hair shading, braid, bun, bangs, side locks → skin shading → eyes, brows, nose, mouth,
blush → `c.outline('K')` → `c.save('out/<name>_v1')` and look at it (1× and 4×).

## 1. Layout (128×128)

H = head height, crown to chin = 73 px = 57 % of the frame. The face is centred (midpoint between the eyes x 65.5).

| Landmark | y (px) | Share of H (crown 0, chin 1) | Share of frame height |
|---|---|---|---|
| Top of a bun / topknot | 6 | | 5 % |
| Crown (hair top at the centre; outline at 8) | 9 | 0 | 7 % |
| Brows | 40–41 | 0.43 | |
| Top of the upper lash | 45 | 0.49 | |
| Eye opening (eye line 49.5) | 47–52 | 0.55 | 39 % |
| Lower lid | 53 | 0.60 | |
| Nose highlight | 57–58 | 0.66 | |
| Nose shadow (tip) | 60–62 | 0.71–0.73 | |
| Mouth | 68–70 | 0.82 | |
| Chin | 82 | 1 | 64 % |
| Shoulders | start 85, reach both frame edges by ~112 | | |

Widths: face 46 px at the eye row (x 43–88, 0.63 H), widest across the cheeks (y 47–57), a soft round jaw to a chin
about 14 px wide (x 60–73), not a point. Face polygon:
`[(40,40),(39,52),(40,62),(44,71),(51,77),(59,81),(66,82),(73,80),(80,75),(86,67),(89,57),(90,47),(89,38),(66,32)]`.
Eye templates 16 px wide at x 44 and x 72 (12 px apart): the two eyes span about 70 % of the face width. The neck (31 px,
x 51–81, a strongly built character; slimmer ones narrower) comes straight down from under the jaw. Hair stands 3–9 px
out from the face (volume ellipse r 31 at (65, 43)). Props behind the shoulders rise to head height on both sides and
frame the head; the body leaves the frame at the bottom and at both sides.

## 2. Eye template (16×9)

```python
EYE = [                   # viewer's-left eye, outer corner on the left (x 44, y 45 on the 128 canvas)
 "......kKKKk.....",      # lash top, soft ends k
 ".....KKKKKKKK...",      # lid line
 "....KK1111111K..",      # iris top row = darkest
 "..kKK1HHPP221wK.",      # HH shine 2×2 (top left of the pupil), PP pupil
 ".KKKw2HHPP332Wr.",      # W sclera corner, r tear duct
 "KK.WW333PP333W..",      # KK outer flick
 "..kcW34444h43...",      # h small warm glint (bottom right), c lower lid
 "....c4455544s...",      # iris bottom = brightest
 ".....cc.........",      # lower lid end
]
c.patch(44, 45, EYE); c.patch(72, 45, mirror_eye(EYE))   # mirror_eye from px.py
```

| Letter | Role | Approved colour |
|---|---|---|
| K / k | lash and lid mass (same colour as the outline) / its soft ends | `#2b1a2c` / `#5c2c34` |
| W / w | sclera in the corners / sclera in the lid's shadow | `#ece2e4` / `#b9a8b4` |
| 1 2 3 4 5 | iris ramp, dark top to bright bottom, hue-shifted | `#3b1f1c` `#6e3a24` `#a8642e` `#d9984a` `#f3c878` |
| P | pupil (darker than the outline) | `#1e1220` |
| H / h | main shine, the only pure white in the picture / small warm glint | `#ffffff` / `#ffe6bc` |
| r | tear duct (also the blush colour) | `#e8a088` |
| c / s | lower lid (warm brown, never black) / skin shadow under the inner half | `#ab634d` / `#d39270` |

- The iris fills the opening top to bottom (6 rows, 8 wide). White shows only in the two corners, never above the
  iris (only for shock or fear).
- The lash is one dark mass, two rows thick on top, heaviest over the outer third, sloping down to a flick that ends
  at most 2 px past the white. The inner end stops at the tear duct. No single-pixel lines sticking out.
- Pupil 2×3, centred. Shine 2×2 at the top left touching the pupil, one 1-px glint at the bottom right. Both eyes keep
  the shine on the light side.
- **Mirror rule:** the other eye is `mirror_eye(EYE)`: lids, lashes and sclera mirrored, iris content (`12345PHh`)
  kept in order, so both pupils look the same way. Mirroring the whole template makes the face cross-eyed.
- Front view: both eyes the same size. There is no approved 3/4 bust yet; if you turn the head, keep the far iris
  full size, take width from its sclera and lash, and show the owner an A/B.

## 3. Brows, nose, mouth, blush

```python
BROW = ["..bDDDDDDDDDD", "...........DD"]                  # 11 px, inner end 2 thick and 1 lower, warm outer tip b
c.patch(44, 40, BROW); c.patch(73, 40, [r[::-1] for r in BROW])
c.px(67, 57, 'T'); c.px(67, 58, 'T')                         # nose: 2-px highlight on the bridge
c.patch(66, 60, ["...s", "..ss", ".cs."])                    # nose: small shadow wedge on the shade side, c nostril
c.patch(61, 68, ["m......m", ".mmmmmm.", "...ss..."])        # mouth: 8-px soft smile, corners up 1, lower-lip shade
for (x, y) in [(45, 58), (48, 58), (51, 58), (77, 58), (80, 58)]:
    c.px(x, y, 'r'); c.px(x + 1, y - 1, 'r')                 # blush: short diagonal hatches, not a floating dot
```

Brows are the darkest hair tone (`D`), never the outline colour; 5 px above the lash. The nose has no outline: a
highlight and a shadow wedge, a little towards the shade side. The mouth is dark warm red (`m #7e3a40`), not black.
Expressions change these marks and the lids; see the figure-drawing skill (anime faces).

## 4. Hair

1. **Masses first.** One big ellipse behind the head (`c.ell(65, 43, 31, 31, 'M')`) plus a bun ellipse; the face
   polygon goes on top.
2. **Shade a mass by repainting.** Whole mass to shadow, the lit body back as a smaller ellipse moved towards the light
   (leaves a shadow crescent on the far and lower side), a highlight ellipse up-left, a dark wedge on the far side:
   `c.ell(65,43,31,31,'D',only='M'); c.ell(60,38,28,27,'M',only='D'); c.ell(54,30,20,16,'L',only='M')`.
3. **Braid** with `band_pixels` (slanted grooves make it read as plaited, not as stacked rings):

   ```python
   BR = [(42,36),(45,27),(51,20),(59,15),(68,13),(77,15),(85,19),(91,26),(94,34)]; BW = 8
   for (x, y, u, v) in band_pixels(BR, BW):
       seg = (u + v * 0.9) % 6.0
       k = 'A' if seg < 1.0 else 'L' if (v < -BW/2 + 2.2 and seg < 4.2) else 'D' if v > BW/2 - 1.6 else 'M'
       if v < -BW/2 + 1.2 and 1.6 < seg < 3.0: k = 'E'
       c.px(x, y, k)
   ```

4. **Bun:** concentric ellipses (base, light up-left, base, shadow down-right, base) and a darkest-tone spiral of three
   turns on top; 2–3 shine pixels `E` on the lit edge.
5. **Bangs:** one zig-zag polygon over the forehead, lock tips of different lengths reaching the brows; light region
   on the left, dark region on the right, 1-px dark strand lines between locks, a few `E` specks.
6. **Side locks:** thin tapered polygons in front of the cheek on each side, one lighter line down each.

Hair tones (blue-black): `A #191829` grooves, `D #2a2a46` shadow, `M #3d4166` base, `L #5a6794` light,
`E #8d9fc8` shine. Black hair is a dark desaturated hue, never `#000`.

## 5. Skin shading and neck

Skin: `S #edbb92` base, `T #f8d9b8` highlight (nose bridge only), `s #d39270` shadow, `c #ab634d` deepest (jaw line,
lower lid, nostril). Light from the top left. In order:

```python
for y in range(60, 98):                      # neck and everything under the face into shadow
    for x in range(44, 90):
        if c.get(x, y) == 'S': c.px(x, y, 's')
c.poly(FACE, 'S', only='s')                  # face back to lit
for x in range(44, 90):                      # jaw line where face meets neck: 1 px, 2 px on the shade side
    for y in range(70, 92):
        if c.get(x, y) == 's' and c.get(x, y - 1) == 'S':
            c.px(x, y, 'c'); c.px(x, y + 1, 'c') if x > 62 else None; break
c.poly([(50,88),(56,86),(57,96),(50,96)], 'S', only='s')        # thin lit strip on the light side of the neck
c.poly([(86,30),(98,30),(98,90),(60,90),(66,82),(72,79),(78,74),(82,67),(84,58),(85,48),(86,40)], 's', only='S')
# ^ far-cheek band: 4-6 px of shadow down the far contour, temple to chin, merging into the neck shadow
```

Then the shadow under the bangs, in one pass over a copy of the grid: every `S` pixel directly under hair becomes `s`
(two pixels deep right of x 58), and `S` beside hair at the face's sides (x < 48, x > 84) becomes `s`. The ear on the
light side stays lit, with 1-px `s` lines for its fold and two `c` pixels for the hole.

## 6. Body, outline, colour

- Clothes and props use the same method: polygon masses, shading by repainting with `only=`, patterned bands
  (trim stripes, ropes as 4-px bands of alternating 2-px light and dark with a dark edge).
- Fur: one cream mass, triangle tufts along its lower edge, a shadow tone under the edge, short diagonal strokes on
  top, a deepest tone in the folds. Not round clumps (tried; worse).
- `c.outline('K')` once at the end: a closed 1-px outline round the whole silhouette in a dark plum (`#2b1a2c`), not
  black. No inner outlines: parts separate by value and hue; inside the figure only the lashes use `K`.
- Each material gets its own ramp of 3–5 hue-shifted tones (shadows warmer and darker, lights warmer or cooler, never
  just grey-mixed). The approved bust uses 45 colours; there is no colour budget.
- Identity colours stay vivid: the character's signature colours (here a strong orange prop against green and cream
  clothes and blue-black hair) are kept at full strength. Muting them was tried and looked worse.
- Background transparent. The preview sheet's flat grey is only for looking.

## 7. Same construction, different faces

Every character must not get this exact eye. Keep the construction (roles, iris filling the opening, white only in
the corners, lash heaviest outside, shine top-left, mirror rule) and vary per character:

- lash silhouette (upturned flick = sharp or lively; drooping = gentle; heavy or light mass);
- opening height (5–7 rows) and tilt (outer corner up = keen, down = soft);
- iris ramp hue (the character's eye colour) and pupil (2×3, 2×2, a slit for beasts);
- shine shape (2×2, 1×2, a second 1-px glint) but always on the light side;
- brow length, thickness, angle; lower-lid mark (outer half, full, none);
- jaw width and chin, skin ramp, hair silhouette.

Draw 2–3 eye variants, put them side by side (`python3 -I .claude/skills/pixel-art/scripts/ab.py a.png b.png c.png
-o eyes.png --crop 40,36,52,20`), and let the owner pick.

## 8. What failed (do not repeat)

| Tried | Looked like | Do instead |
|---|---|---|
| Long lash whiskers (3–4 px single lines) | insect legs | flick ≤ 2 px, part of the lash mass |
| White sclera + white shine + white sclera in one row | three white blobs, the eye vanishes | white only in the corners, `w` under the lid, one 2×2 shine on the iris |
| The far eye fully mirrored (pupil and shine too) | cross-eyed | `mirror_eye` |
| Eyes generated pixel by pixel from a formula | mush | the hand-placed template |
| The same eye on every face | clones | §7 |
| Small eyes with few marks | odd, uncanny | the big iris template |
| The alternative minimal style's numbers and grammar applied to this bust all at once: head turned to 3/4 with the far eye squeezed to 0.65× and the far brow shortened, the eyes 2 px lower and the chin 2 px higher, a narrower face, the nose reduced to one shadow mark, a thin neck slanting from behind the ear, an ear with a C groove, the orange prop muted, a teal background, fur as round clumps, the bun as a coiled braid, an added flower necklace | worse; the owner had it reverted | keep the approved picture; try one change at a time with an A/B |

Everything changed at once, so nobody can say which change hurt most: that is why the Process allows one change at a
time.

Other sizes: no approved template yet. Keep the shares of §1 and redraw the eye at the new size with the same roles
(lash mass, iris ramp, 1-px shine at 64 px), then show the owner. Never resample the 128 picture.
