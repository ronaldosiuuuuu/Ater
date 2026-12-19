# Composition, value and shape design (written for this repository)

New text for Ater, from common illustration practice (value studies, notan, shape language, focal hierarchy). Use it to
plan or judge one picture: a cutscene panel, a title card, a boss reveal, a memory card illustration.

## 1. One idea, one focal point

Write the picture's idea in one sentence before anything else ("one man holds the rift shut with a burning blade").
Then name the **focal point** (the one place the eye must land first, usually a face or the point of contact) and at
most two **secondary** points. Everything else is support and must be quieter.

The focal point wins on as many of these as you can stack, and nothing else wins on more than one:

| Lever | The focal point gets |
|---|---|
| Value contrast | the darkest dark next to the lightest light |
| Edge | the hardest, cleanest edges; elsewhere edges merge into shadow |
| Detail | the most small shapes (creases, teeth, sparks); support areas stay big and simple |
| Saturation / temperature | the only fully saturated colour, or the only warm in a cool frame |
| Placement | on a third line or a strong diagonal crossing; not dead centre unless the shot is about confrontation |
| Lines | leading lines (blade, arm, threads, rock cracks, light rays) point at it |
| Isolation | a bit of empty or quiet space around it |

## 2. Value plan first (before colour)

- Squint test: the picture must read as **3-4 value groups** (light, mid, dark, plus an accent). Draw a thumbnail in
  greys before choosing hues; if it does not read in greys, colour will not save it.
- Decide the **dominant value**: low-key (mostly dark, small light shapes) for dread, struggle and night; high-key for
  release. A struggle in darkness: 60-70% of the frame dark, 20-30% mid, under 10% light, the lightest light only at
  the focal point.
- **Light against dark, dark against light:** put the subject's lit edge against the darkest background and its dark
  side against something lighter (rim, glow, sky). Where subject and background have the same value, the silhouette
  disappears there; fix it with a rim light, a value shift in the background or a gap.
- Value beats hue: two colours of the same value side by side vibrate and blur. Check in greys.

## 3. Silhouette and shape language

- The subject's silhouette alone (filled black) must say what is happening: who pushes, what is held, which way the
  force runs. Keep limbs and weapon off the torso with background gaps.
- **Shape language:** triangles and wedges for aggression, speed and threat (blade, flame tongues, torn rift lips);
  squares and blocks for stability and resolve (planted body, armour plates, a jaw); circles for softness and
  innocence. A hero facing a threat mixes block (body) and wedge (weapon) against the threat's jagged, irregular shapes.
- **Big, medium, small:** one big shape, a few medium, many small, never equal sizes evenly spaced. Vary intervals.
- **Tangents** (shapes just touching, edges lining up with the frame edge or with each other) read as mistakes; overlap
  clearly or separate.

## 4. Depth: three planes

Foreground (dark, big, simple, often cropped by the frame), middle ground (the subject, full contrast and detail),
background (lower contrast, value pushed toward the air colour). Foreground elements frame the subject and push it
back; background haze or glow separates it. In darkness, depth comes from light pools and rim edges instead of haze.

## 5. Lighting design for one picture

- One **key** source with a direction you can draw an arrow for; everything is shaded from it. In a scene lit by a
  weapon or fire, that object is the key and its colour dominates the lit planes.
- A second, contrasting **rim/back** source (other colour temperature) only on edges that need separating.
- **Under-light** (key below the face) reads uncanny or desperate; side light (90°) reads divided, mid-decision;
  three-quarter front reads heroic and legible. See `lighting-color.md` for ratios.
- Cast shadows and occlusion (under the jaw, under the brow, where the arm meets the body) anchor forms; a figure with
  no cast shadow floats.
- Light falls off: near the source the step from lit to dark is steep; far planes get only the ambient colour.

## 6. Colour

- Choose a scheme (`lighting-color.md` colour systems): for heat against void, an analogous warm ramp (white-yellow →
  orange → deep red) against one cool complement (violet, blue-black), with the warm reserved for what the fire touches.
- Saturation is an accent: keep most areas muted, saturate the focal point.
- Shadows shift hue (cool or toward the bounced light colour), lights shift warm when the key is warm; no pure black or
  pure white except a few hottest pixels.

## 7. Consistency across a set

Write a short visual target for the set (light direction convention, outline rule, palette ramps, value range, how
much detail a face gets at each size) and hold every new picture next to two existing ones before calling it done.
`pixel-art`'s `references/art-direction.md` covers sprite-family consistency.

## Review checklist

- [ ] Idea in one sentence; focal point named; it is where the eye lands first at thumbnail size
- [ ] Greyscale/squint: 3-4 value groups, focal point has the highest contrast in the frame
- [ ] Silhouette filled black still tells the action
- [ ] One key direction, every lit plane agrees with it; rim only where separation is needed
- [ ] Leading lines and shape language point at the focal point; no tangents or evenly spaced repeats
- [ ] Three planes, foreground cropped and simple
- [ ] Saturation and the brightest pixels reserved for the focal point
- [ ] Nothing unnamed or noisy outside the focal point; compared with two pictures of the same set
