---
name: shot-framing
description: "Cinematic shot design for cutscene panels, key art and story beats: shot function, shot size ladder (EWS to ECU) as head height in a 320×180 or 640×360+ panel, camera height and angle (low-angle hero, worm's eye, high angle, Dutch, POV, over-the-shoulder), two-shots and power geometry, framing a clash or tug-of-war, headroom and lookroom, axis of action and screen direction across panels, escalating a sequence, and the 잔열 cutscene camera commands. Use when planning or fixing how a scene is framed, when a panel feels small, flat or confusing, or when a dramatic beat needs a stronger shot. Not for the gameplay follow camera, deadzones and bounds (camera-systems), value, light and colour of the picture (art-direction), the body and face inside the frame (figure-drawing), or story pacing (narrative-design)."
---

<!-- Built for this repository. references/cinematic-language.md is an excerpt of wuwangzhang1216/DirectorSKILL
     (MIT, LICENSE-DirectorSKILL; AI-model and prompt advice removed, see its first line). references/staging-in-panels.md
     and this file are new text. a5c-ai/babysitter `shot-composition` (MIT) was read and found to be a subset of the
     same material; nothing taken from it. -->

# Shot framing

Function first, size second: name what the shot must do (establish, show power between two forces, show a decision,
make an object carry the story, bind us to someone's eyes, reveal). Then pick the size, the camera height and angle,
and the composition that serve that function, and change shots by meaningful steps.

## Order of work

1. **Beat and function** in one line ("he refuses to fall: hero shot from the rift's eyes").
2. **Size** on the ladder EWS · WS · MS · MCU · CU · ECU; a face that must act needs MCU or closer. Head-height numbers
   per panel size: `references/staging-in-panels.md` §1.
3. **Height and angle**: eye level is neutral; low = power and myth; high = weakness; Dutch = instability (rarely);
   POV needs a look-shot and a foreground frame of the watcher's material. `cinematic-language.md` (angles, camera
   height) and `staging-in-panels.md` §2.
4. **Composition**: focal point on a third or the strong diagonal, headroom and lookroom by head turn, foreground
   obstruction to frame, power by frame area, height, sharpness, lookroom and obstruction. For a clash:
   `staging-in-panels.md` §3.
5. **Sequence**: two rungs per cut or a 30°+ angle change, keep the axis of action and screen direction, save the most
   extreme size or angle for the climax. `staging-in-panels.md` §4.
6. **Camera motion on the panel**: one dominant move (push for pressure or realization, pan for reveal); shake and flash
   only on impacts.

Then hand the picture to `art-direction` (value, light, colour) and `figure-drawing` (pose, foreshortening, face).

## Quick review

- Can you name the shot's function? Does the size match it (face beats close, geography wide)?
- Is the camera height a choice (low/high) or an accident (always eye level)?
- Is the focal point off the centre line and frame edges, with lines leading to it?
- In a two-force frame, does the geometry say who is winning, and does it change when the story does?
- Is the threat on the same screen side as in the previous panel?

## 에테르에서는

The project's CLAUDE.md rules win. 잔열 cutscenes are script lines (`{cut:...}`) in `game/janyeol-d*.js`, played by
`ui/screens/janyeol.js`: `cu` (show a panel/frame), `cpush`, `cpan`, `cam`, `slow`, `lb`, `light`, `flash`, `shake`,
`fade`, `still` (table in `staging-in-panels.md` §5). Panels come from `tools/janyeol_art/` (`art320.js`, `clash.js` for
`cu_clash` / `cu_hero`) into `ui/data/janyeol-spr.js`. Owner rule: illustrations and panels may be 640×360 or larger;
the panel player currently fits panels into a 320×180 buffer, so a bigger panel needs that path changed before it ships.
Motion must calm under reduce-motion (`body.rm`, `rm()` in the player).
