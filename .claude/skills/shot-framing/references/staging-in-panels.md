# Staging shots in pixel panels and the 잔열 cutscene camera (written for this repository)

New text for Ater. It turns the film vocabulary of `cinematic-language.md` into numbers for drawn panels and into the
cutscene commands of `ui/screens/janyeol.js`.

## 1. Shot size as head height in the frame

Measure the head (crown to chin) against the frame height. Owner rule: illustration panels have no pixel limit; 640×360
is a good full-screen size, 320×180 still works for simple shots. Fight sprites stay small.

| Shot | Frame content | Head height / frame height | Head px at 320×180 | Head px at 640×360 |
|---|---|---|---|---|
| EWS | figure ≤ 1/8 of frame height | ≤ 2% | ≤ 3 | ≤ 6 |
| WS / full | whole body plus space | 8-12% | 15-22 | 30-45 |
| MS | waist up | 20-25% | 36-45 | 72-90 |
| MCU | chest up | 30-40% | 55-70 | 110-140 |
| CU | head and shoulders, top of skull may leave frame | 55-75% | 100-135 | 200-270 |
| ECU | eyes, mouth, hand on hilt, blade edge | > 100% (part only) | | |

Detail budget follows the head size (`figure-drawing` references `action-and-strain.md` §7). A face that must carry
the beat (strain, decision, grief) needs MCU or closer; at 320×180 that means a head of 55 px or more, at 640×360 110 px
or more.

## 2. Angles that matter for this game

- **Low-angle hero (worm's eye from the threat's side):** the camera sits below the subject's knees, near the ground or
  inside the thing he faces. Horizon low in frame (bottom third or below), verticals converge upward, near limbs and the
  weapon large, head small but placed high, on the upper third. Sky/void or the threat's glow behind the head for a
  clean silhouette. Use once per sequence at the beat where he earns it (refusal to fall, the vow); repeated it becomes
  parody.
- **POV of the antagonist / "from inside the rift":** sell whose eyes these are: a foreground frame made of the
  antagonist's own material (torn rift lips, threads, darkness) around the edges of the panel, the hero seen through the
  opening, looking straight into the lens (frontal, eye contact = confrontation). Precede or follow it with a shot that
  shows the rift looking (a look-shot), or the POV reads as a random vignette.
- **Over-the-shoulder / over-the-blade:** the near shoulder or the blade cuts into the frame as a dark foreground mass,
  the opponent sharp beyond it; makes the viewer a participant in the struggle.
- **Dutch (canted 10-20°):** instability, the struggle tilting; once or twice in a sequence, on the worst moment.
- **High angle:** weakness, being judged; use when the hero is losing, then cut low when he turns it.

## 3. Framing a clash (two forces in one frame)

- **Contact point is the focal point.** Place it on a thirds intersection or on the long diagonal; never let a frame edge
  or the panel centre line run through it.
- **Force runs on a diagonal.** The hero's body, arm and blade make one diagonal into the contact; the opposing force
  enters from the other side. Bottom-left to upper-right reads as rising effort; a diagonal falling toward the hero reads
  as being pressed down.
- **Who is winning is frame geometry:** more frame area, higher in frame, sharper, more lookroom, fewer obstructions
  (power rules in `cinematic-language.md`). Equal shares = deadlock; move one variable between frames to show the tide
  turning (the rift's mass grows over frames while he is pushed back; his lit area grows when he pushes through).
- **Show both forces acting on him:** his cloak, hair and threads dragged toward the opponent; sparks and embers blown
  back from the contact; feet or knees braced (if in frame).
- **Close struggle (MCU/CU):** face on one third, contact on the other, the blade connecting them; the face in 3/4 so
  both the strain and the direction of force read. Leave lookroom on the side he pushes toward only if he is winning;
  cramp it if he is losing.

## 4. A sequence, not a single frame

Escalate by stepping the size ladder (two rungs per cut, or change angle 30°+): WS (geography: man vs rift) → MS (the
push) → CU (the face) → ECU (hand on hilt / blade biting the lip) → low-angle hero or wide release. Hold the axis of
action: keep the rift on one side of the screen for the whole fight and the hero facing it. Give the climax panel the
most extreme size or angle of the sequence and nothing else that extreme.

## 5. 잔열 cutscene camera commands (`ui/screens/janyeol.js`, script lines in `game/janyeol-d*.js`)

| Line | What it does |
|---|---|
| `{cut:'cu',k:'cu_hero',f:'a'}` | shows full-screen/close panel `k` at frame name or index `f` (`k:''` removes it, `f` alone changes frame); options `side` `'l'`/`'r'`, `z` fixed scale, `face:-1` mirror, `at:[x,y]`, `nf` |
| `{cut:'cpush',z:1,at:[fx,fy],t:1.6,w:1}` | slow push into the panel (scale +z, toward the point `at`) over `t` s; `w` waits for it |
| `{cut:'cpan',at:[fx,fy],t}` | pans across the panel |
| `{cut:'cam',x|at,z:1..4,t,w}` | moves and zooms the world camera |
| `{cut:'slow',k:.35,t:1.5}` | slow motion |
| `{cut:'lb',k:'wide'|'off'}` | letterbox bars |
| `{cut:'light',c,a,in,hold,out,at,r,rays,keep}` | full-screen coloured light (e.g. ember) with fade in/hold/out |
| `{cut:'flash',a,c}` · `{cut:'shake',p,t}` · `{cut:'fade',k:'in'|'out',t}` · `{cut:'still',t}` | flash, screen shake, fade, hold |

Panels are drawn into the 320×180 low-resolution buffer and scaled by a whole number (`cuFit`). A larger panel
(640×360 and up, allowed by the owner) needs the panel drawing changed to use the display resolution first; until then a
panel wider than 320 will not fit. Motion on a panel: one dominant move per shot (a slow push for realization or
pressure, a pan for reveal); shake and flash only on impacts. `body.rm` / reduce-motion must calm these.
