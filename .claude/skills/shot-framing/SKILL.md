---
name: shot-framing
description: "Shot design for drawn pictures: portraits and busts (square sheet, head placement), skill and ultimate cut-in bands (eye line, face in a third, one step closer than the portrait), gacha cards, key art and story scenes: shot function, shot size ladder (EWS to ECU) as head height in the frame, camera height and angle (low-angle hero, worm's eye, high angle, Dutch, POV, over-the-shoulder), two-shots and power geometry, framing a clash, headroom and lookroom, axis of action and screen direction across shots, escalating a sequence. Use when planning or fixing how a character or scene sits in its frame, when a portrait, cut-in or panel feels small, cramped, flat or confusing, or when a dramatic beat needs a stronger shot. Not for the gameplay follow camera, deadzones and bounds (camera-systems), value, light and colour (art-direction), the body and face inside the frame (figure-drawing), the pixels and the drawing Process (pixel-art), or story pacing (narrative-design)."
---

<!-- Built for this repository. references/cinematic-language.md is an excerpt of wuwangzhang1216/DirectorSKILL
     (MIT, LICENSE-DirectorSKILL; AI-model and prompt advice removed, see its first line). references/staging-in-panels.md
     and this file are own text. a5c-ai/babysitter `shot-composition` (MIT) was read and found to be a subset of the
     same material; nothing taken from it. -->

# Shot framing

Function first, size second: name what the shot must do (introduce a character, show power between two forces, show
a decision, make an object carry the story, bind us to someone's eyes, reveal). Then pick the size, camera height and
angle, and composition that serve it. The default subject is an anime gacha pixel character (`pixel-art`). Follow the
**Process** in `../pixel-art/SKILL.md`: an owner-approved framing is the reference; numbers here are starting points.

## Order of work

1. **Format and function** in one line ("portrait for the hero sheet: meet her, eye contact"; "ultimate cut-in: the
   face, mid-shout, toward the enemy").
2. **Size** on the ladder EWS · WS · MS · MCU · CU · ECU; a face that must act needs MCU or closer.
   `references/staging-in-panels.md` §1.
3. **Height and angle**: eye level is neutral; low = power; high = weakness; Dutch = instability (rarely); POV needs a
   look-shot and a foreground frame. `cinematic-language.md`, `staging-in-panels.md` §4.
4. **Composition**: focal point (the eyes) placed on purpose, headroom and lookroom by head turn, foreground shapes to
   frame, power by frame area, height and lookroom. Clash: `staging-in-panels.md` §5.
5. **Sequence**: two rungs per cut or a 30°+ angle change, keep the axis of action and screen direction, save the most
   extreme size or angle for the climax. `staging-in-panels.md` §6.
6. **Motion** on a still picture: one dominant move (slide, push or pan); shake and flash only on impacts; calm under
   reduce-motion.

Then hand the picture to `art-direction` (value, light, colour) and `figure-drawing` (pose, face, expression).

## Portraits and busts

Square frame, front-facing, head centred, crown near the top, eye line a little above the middle, shoulders leaving
the frame at the bottom and both sides, props rising behind the shoulders to frame the head, transparent background.
The measured layout is in `../pixel-art/references/anime-bust.md` §1, the one source for those numbers. Face icons
are a tighter crop redrawn at their own size, never the portrait shrunk. Details: `staging-in-panels.md` §2.

## Cut-in bands

A wide, short band crosses the battle screen with the character's face. One step closer than the portrait: the crown
may leave the band, the eyes never do. Eye line on the upper third of the band, eyes-to-chin about 60 % of the band
height, face in the third on the picture's side, facing the open side. Ultimates: a slightly low angle and the
strongest expression. Transparent picture, band colour from the game, drawn at the band's own pixel size.
`staging-in-panels.md` §3.

## Quick review

- Can you name the shot's function? Does the size match it (face beats close, geography wide)?
- Portrait: eyes on the measured line, head centred, nothing important touching the frame edge?
- Cut-in: eyes inside the band on its upper third, face looking into the open side?
- Is the camera height a choice (low/high) or an accident (always eye level)?
- In a two-force frame, does the geometry say who is winning, and does it change when the story does?
- Is the threat on the same screen side as in the previous shot?

## In this repository (에테르)

The project's CLAUDE.md rules win. There is no cutscene panel player at the moment. The face slots in the dex, home
and detail screens come from `pxPortrait` in `pix.js` (the fight sprite rendered small and square), so a framing
change there is a sprite change (`pixel-art`, repository section). Motion on screens must calm under reduce-motion
(`body.rm`).
