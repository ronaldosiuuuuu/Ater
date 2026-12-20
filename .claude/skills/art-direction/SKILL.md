---
name: art-direction
description: "Art direction for one picture or a set, with the anime gacha pixel character as the default target: the idea in one sentence, the focal point (for a character, the face and eyes), value plan and squint test, silhouette and shape language, light design, colour that keeps each character's identity colours vivid, whether a picture gets a background at all, depth, and keeping one character consistent across battle sprite, portrait, face icon and cut-in, with a review checklist. Use when planning or judging a portrait, key art, title or gacha card, illustration or story scene, or a set of character pictures, or when a picture reads muddy, busy, flat or off-model, or has no clear subject. Not for framing, shot size and camera angle (shot-framing), proportion, pose and expression (figure-drawing), ramps, outlines, the bust recipe and the drawing Process (pixel-art), effects (pixelfx) or lit backgrounds with the WebGL engine (pixelcore)."
---

<!-- Built for this repository. references/lighting-color.md is an excerpt of wuwangzhang1216/DirectorSKILL
     `references/lighting-and-color.md` (MIT, LICENSE-DirectorSKILL; AI-model and prompt advice removed, see its first
     line). references/composition-value.md and this file are own text. -->

# Art direction

The default target is the anime gacha pixel character (`pixel-art`; busts: `../pixel-art/references/anime-bust.md`):
appeal, big expressive eyes, vivid identity colours, cel shading, one dark outline. A picture lands when one idea
shows through one focal point. Follow the **Process** in `../pixel-art/SKILL.md`: the owner-approved picture is the
reference, and a direction rule that would change an approved look goes to the owner as an A/B, never applied
silently.

## Order of decisions (before drawing pixels)

1. **Idea** in one sentence, the **focal point** (for a character picture: the face and eyes) and at most two
   secondary points (signature prop, weapon, hands). Camera and framing: `shot-framing`.
2. **Value plan**: a grey thumbnail with 3–4 value groups. The face reads first; hair and costume never merge with it.
3. **Silhouette and shapes**: the filled silhouette says who it is (hairstyle, costume, signature prop) and, in an
   action picture, what is happening.
4. **Light**: one key with a drawable direction (top left for characters, the set convention), a rim only where edges
   must separate (`references/lighting-color.md`).
5. **Colour**: build the scheme around the identity colours at full strength. Lead the eye with value, edge, detail
   and placement, not by muting the costume.
6. **Background**: characters, portraits and cut-in pictures are drawn on transparent; the game composes them. A
   background only when the owner asks or the format needs one (key art, title card, scene), shown as an A/B.
7. **Depth** (pictures with a background): foreground, subject, background.
8. **Consistency**: one character looks the same as battle sprite, portrait, face icon and cut-in (hair silhouette,
   eye colour, identity colours, signature prop, outline colour). Hold the new picture next to the approved ones.

## Character colour rules

- Each character has 2–3 identity colours (hair, eyes, costume, signature prop). They stay saturated in every picture
  of that character; a strong prop colour against the clothes is part of the design.
- Separate neighbouring parts by value steps, hue and the outline, never by greying one of them.
- Skin is a warm ramp with warmer, redder shadows, never grey. Dark hair and clothes are dark desaturated hues
  (navy, plum, brown), not black.
- Ramps shift hue: shadows cooler or toward the bounce colour, lights warmer under a warm key.

## Quick review (fix the worst item, look again)

- Thumbnail at 1/4 size: does the eye go to the face first?
- Greyscale: does it read? Is the face the clearest area?
- Silhouette: is it recognisably this character?
- Colour: identity colours vivid and the same as in the approved pictures?
- Background: none unless asked for?
- Noise: any patch, mark or speck you cannot name? Remove it.

## References

- `references/composition-value.md`: focal levers, value, silhouette and shape language, backgrounds and depth,
  light, colour, consistency, full checklist.
- `references/lighting-color.md`: film lighting vocabulary, ratios, key directions, contrast schemes, colour systems.
  Its grading strategies (global desaturation, one saturated object per frame) are for scenes; they never override
  the character colour rules above.

## In this repository (에테르)

The project's CLAUDE.md rules win. In-game screens follow `ui/tokens.css` and the pixel UI (`ui/pixel.css`: Galmuri11,
square corners); the "out-of-game page" look in CLAUDE.md is separate. Character colours live in `look.js` (`LOOK`
per character, element colours `EL`), monster colours in `pxmon.js` (`PXPAL`). Portraits and illustrations may be
any size (owner rule); fight sprites stay small.
