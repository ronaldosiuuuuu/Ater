<!-- Excerpt from wuwangzhang1216/DirectorSKILL `references/lighting-and-color.md` (MIT, ../LICENSE-DirectorSKILL). Kept: setup vocabulary, ratios, key direction, quality and falloff, two faces in one frame, flame/moon practicals, contrast schemes, colour systems. Removed: sentences and columns about AI image/video models and prompts, worked prompt examples, time-of-day, grading and continuity sections. Otherwise unchanged; it speaks of film lighting, read it as the light design of a drawn picture. -->

# Lighting and colour (film terms, for drawn pictures)

## Setup vocabulary

| Role | What it does | Drop it and you get |
|---|---|---|
| Key | Sets direction, ratio and the shape of the face. The only light that must be motivated | No scene. Ambient only; subject flattens into the background |
| Fill | Controls the ratio, i.e. how much detail lives in the shadow | Ratio jumps to the practical maximum. Shadow side goes black. Reads noir whether or not you wanted noir |
| Back / rim | Separates subject from background; edge on hair and shoulder | Subject merges into a dark background.|
| Kicker (three-quarter back, opposite the key, hard) | Sculpted edge along jaw and cheek on the shadow side | Shadow side reads soft and unformed; face loses structure |

## Lighting ratios

Ratios below are lit side : shadow side measured on the subject's face — the same convention the `lighting.key_ratio` field in the director style modules uses. Some departments quote key : fill instead, which gives a smaller number for the same face: a 4:1 lit-to-shadow face is 3:1 key-to-fill. The number alone is therefore ambiguous, so always write the ratio in words as well.

| Ratio | Stop difference | Emotional read | Home genre | Say it in words |
|---|---|---|---|---|
| 1:1 | 0 | Nothing hidden; also nothing interior. Exposure without revelation | Comedy, sitcom, news, corporate, clinical horror | "Even light on both sides of the face, no shadow side" |
| 2:1 | 1 | Ordinary, warm, unremarkable. The everyday setting | Daytime drama, romance, most TV | "Shadow side one stop under; the shadow reads as tone, not darkness" |
| 4:1 | 2 | The character has an interior you are not being shown all of | Feature drama, thriller, period | "Shadow side clearly darker but still holds detail" |
| 8:1 | 3 | The character is withholding something | Noir, horror, interrogation, crime | "Shadow side nearly black, only the edge of the cheek catches light" |
| 16:1 | 4 | The character is barely present; the frame is a shape, not a person | Expressionist, horror climax, myth | "Only a sliver of the face is lit; everything else falls to black" |

Ratio is a continuous dial and the interesting work is moving it inside a scene: open a scene at 2:1 and close it at 8:1 as one character stops telling the truth.

## Key direction

The same rule governs faces: write "the camera-left cheek", never "his left cheek".

| Direction | What it does to a face | What it does to a lie |
|---|---|---|
| Frontal (on axis) | Erases texture, age, and modeling. Open, flat, unguarded | Undetectable. There is no shadow for the audience to project doubt into. Use when you want the audience deceived alongside the scene partner |
| 45° three-quarter front | Nose shadow, both eyes lit, a lit triangle on the shadow cheek. The narrative default | Legible. Enough shadow to suggest reserve, enough light to read intent |
| 90° side | Splits the face into a lit half and a dark half; one eye lit | Divided. Reads as a decision not yet made, or a person being two things |
| Three-quarter back | Face mostly in shadow with a rim on the far cheek and hair | Withheld. The audience knows something is being kept and cannot see what |
| Full back (silhouette) | Identity removed, shape retained | Irrelevant — this is no longer a person, it is an arrival or a threat |
| Top | Eye sockets go to pits, cheekbones catch, mouth in shadow | Judged. Institutional, hollowed, no interiority granted |
| Under | Inverts the shadow pattern of every face the audience has ever seen | Wrong on sight |

The under-light rule: for a lifetime, every face a person has looked at has been lit from above — sun, sky, ceiling, streetlight. Under-lighting flips every shadow, so the audience reads *wrong* before they can say why. That is why it is the campfire-ghost-story light, the monster light, the dashboard light, and the phone-screen light. It is a strong effect and it is one note; use it once per project, on the beat that earns it.

## Quality and falloff

Hard versus soft is not a fixture type, it is the apparent size of the source seen from the subject. The sun is enormous and casts hard shadows because from here it is half a degree wide. A one-metre frame at half a metre is soft; the same frame at ten metres is hard. Working rule: apparent source width comparable to or larger than the subject reads soft; much smaller reads hard.

- To get hard, describe the shadow rather than the light: "single small source", "a sharp shadow line across the wall behind him", "direct unfiltered sun", "bare bulb", "hard-edged shadow of the window frame on the floor".
- To get soft, remove the shadow: "overcast", "north-facing window", "light bounced off a white wall", "shadow edges indistinct", "no visible shadow line".

Falloff follows the inverse-square law for anything small enough to act as a point source, and the practical consequence is about distance *ratios*, not absolute distance. A face half a metre from a candle loses two stops by stepping back to one metre — doubled distance, quarter the light. A face five metres from a window loses about half a stop stepping back to six. Very large sources (a wall of window, an overcast sky) fall off far more slowly than inverse-square at close range. So:

- Near a small source: movement is exposure. A character can hide by taking one step back. The background stays black no matter what.
- Far from the source, or under a large one (overcast, a wall of window): movement changes nothing. There is no refuge in the frame.

Choose falloff by whether the scene should offer somewhere to hide. Then say so: "one candle on the table; her face is bright and the wall two metres behind her is black" produces steep falloff. "Candlelit room" produces an evenly amber room with no falloff at all, because that is the average of everything labeled candlelit.

## Two faces in one frame

A two-hander is one lighting design, not two. The rule that makes the coverage cut: one key direction in the room, true for both faces; what differs per face is the ratio. Give each actor their own independently placed key and you get two people standing in different weather, and no reverse will reconcile them.

Which face carries which ratio is the dramatic decision. Matched ratios say the scene is between equals; a two-stop spread says one of them is being read and the other is doing the reading. When the balance shifts mid-scene, move the spread, never the direction.

| Setup | Geometry, in world space | Per-face ratio | What it says |
|---|---|---|---|
| Cross-key | Two sources upstage of the line between them, one past each shoulder; each is a three-quarter front key on the far face and a kicker on the near one | Matched, usually about 3:1 on both | Two people of equal standing; the negotiation, the interview, the argument nobody is winning yet |
| One shared key off the end of the line | A single source beyond one of them — window at her back, doorway past his shoulder | Fixed asymmetry: the one facing the source reads near-frontal at about 2:1; the one with their back to it carries a rim and sits about 6:1 on the camera side | Status, and it does not swap on the cut, so it reads as a fact about them rather than as coverage |
| Source between them | A practical on the axis itself — candle, table lamp, fire, laptop | Both keyed from the inside of the frame, shadow sides falling outward to the frame edges | Conspiracy, intimacy, a shared secret; the light belongs to the pair and not to the room |
| Split pool | One body inside a pooled source, the other at its edge or outside it | 2:1 against 8:1 or steeper | One of them is available and one is withholding; the frame has already picked a side |

On the reverse, nothing in the room changes and every camera-relative word does: a key that reads camera-left on her single reads camera-right on his, same lamp, opposite half of frame. Then check one thing on every reverse — whichever face was the darker of the two must still be the darker one. The ratio spread is the identity of the setup; if it swaps, the audience reads a scene change nobody wrote.

## Motivation: the practicals catalogue

Every entry locks an era. Choosing a practical is a production-design decision disguised as a lighting decision — a sodium lamp puts you between roughly 1960 and 2015 in most Western cities whether you meant to go there or not.

| Practical | Color character | Quality | Falloff | Era / place it locks | Description |
|---|---|---|---|---|---|
| Oil lamp | Deep amber, unstable | Small source, steadier and slightly larger than a candle; a frosted globe softens it | Extreme; usable to about a metre | Pre-electric, rural, power-out | "a single oil lamp on the table, warm amber pool falling to black within a metre" |
| Candle | Orange, flickering | Small source; crisp on skin up close, soft overall | Steepest of all | Pre-electric, ritual, blackout | "one candle at chest height; the light dies just past her face" |
| Firelight | Orange-red, irregular | Soft-ish, from low, flickering | Steep | Any era | "a low fire lighting them from below, warm orange, irregular flicker" |
| Lightning | Near-daylight blue-white, instantaneous | Hard, through whatever opening exists | None; fills the room | Any era | "lightning flashes through the window, brief hard blue-white from camera-left" |
| Moonlight (convention) | Cool blue-grey — a convention, not a measurement; real moonlight is neutral and simply too dim to see color by | Hard and single (the moon is about half a degree wide, like the sun); height varies with the hour, so pick one and hold it across the scene | None | Any era | "moonlight convention: cool blue-grey key from high camera-left, hard shadows, shadows still hold detail" |

## Contrast schemes

| Scheme | Definition | When it is the right answer | The cliché it invites |
|---|---|---|---|
| High-key | Fill close to key, 1:1–2:1, bright background | Comedy, romance, corporate, and clinical horror where brightness itself is the threat | Reads as advertising by default. Break it with one deliberately dark object in frame |
| Low-key | 8:1 or steeper, most of the frame below middle grey | Noir, thriller, interrogation, secrecy | "Generic moody." The cure is naming one specific practical and letting the rest be falloff |
| Chiaroscuro | High ratio with a hard-edged pool and shadows that still hold detail | Period, moral weight, painterly interiors | Baroque candle pastiche. Avoid by keeping the source modern or industrial |
| Flat / uniform | Even ambient across the whole frame, no modeling | Bureaucracy, institutions, surveillance, deadpan comedy | Reads as accidental unless the space itself is designed to be looked at |
| Silhouette | Subject four or more stops under a bright background | Arrival, anonymity, myth, reveal-by-withholding | Sunset-with-arms-raised. Use an ugly background — a doorway, a screen, a fog bank |
| Notan | Two-value graphic design, midtones removed | Animation, graphic thrillers, title sequences |Anchor it with a real material and real grain |

The scheme is specified by its stop difference and its background material, not by the word "silhouette" — which on its own returns a person on a hill against an orange sky.

## Color

Palette systems, each with a usable example:

| System | Structure | Concrete example |
|---|---|---|
| Monochrome | One hue across values and saturations | A submarine interior in graduated greens; skin is the only other hue in frame, which is exactly the point |
| Analogous | Two or three adjacent hues | Amber, orange and red in a firelit tavern; the shadows carry the red end, the flame the amber |
| Complementary | Two opposed hues | Sodium-amber street pools against a blue-black sky and blue-black windows |
| Split-complementary | A base plus the two neighbors of its opposite | Warm skin key against cyan and violet neon; softer than a straight complementary and harder to make look automatic |
| Triadic | Three evenly spaced hues | A red exit sign, a green fluorescent corridor, a blue monitor, all present in one wide; only works with strong value separation |

The teal-and-orange trap: it is a complementary scheme where the warm side is exactly skin tone and the cool side is exactly everything else, so it can be applied to any footage without anyone making a design decision. That is why it is everywhere and why it costs nothing and buys nothing. It also destroys color as an information channel — if every scene is warm-skin-against-cool-world, color can no longer tell the audience where they are or how the character is doing. Four alternatives that keep the warm/cool separation but say something:

1. Amber against deep green — sodium light on foliage or painted plaster. Same split, era-locked, and the green side has texture the teal side never has.
2. Warm-neutral skin against desaturated blue-grey — get it by pulling saturation out of the cool side rather than pushing orange into the warm side. Restrained, contemporary, and it leaves headroom to introduce a saturated color later as an event.
3. Magenta against cyan — the neon split. Reads as contemporary night rather than as "a film".
4. Monochrome plus a single reserved accent hue that belongs to one story object. The most information-efficient scheme available: the moment the accent appears, the audience knows what the scene is about.

A color script moves the palette with the emotional arc instead of applying one look to everything. Worked five-beat script for a short about someone losing a place they belong:

| Beat | Palette | Saturation | Contrast | What the shift says |
|---|---|---|---|---|
| 1. Setup — home interior, evening | Tungsten warm, wood browns, one soft blue window | Mid | 2:1 | This is the baseline the audience will measure everything against |
| 2. Disruption — a caller at the door | Same tungsten, plus one cold blue-white source entering from the doorway | Mid | 4:1 | The outside has a color and it is not this room's color |
| 3. Escalation — the street at night | Sodium amber, saturation pushed | High | 6:1 | The warm from beat 1 has returned corrupted: same hue family, wrong source, no shelter |
| 4. Crisis — a lot, a corridor, an office | Mercury-vapour green; skin desaturated; no warm anywhere in frame | Low on skin, mid on environment | 8:1 | The character's own color has been taken out of the palette |
| 5. Resolution — dawn, outdoors | Overcast blue-grey; one small warm window far in frame | Low overall, one saturated accent | 2:1 | The warm exists again, but small, and at a distance |

- Color as character state. Assign each principal one hue and one material (rust-red wool, bottle-green enamel). Track both in the [continuity bible](continuity-bible.md).
- Saturation strategy. Pick one of three and hold it: global desaturation with a single saturated object per frame; saturation tracking emotional temperature scene by scene; or saturation as a period marker (older stock reads lower-saturation in the cools and higher in the warms). Mixing two of these looks like a grading accident.

