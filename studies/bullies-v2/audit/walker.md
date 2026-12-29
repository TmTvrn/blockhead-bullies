# Walker audit

Old studies are now under `studies/archive/`.

Sheet: scratchpad `audit/walker.jpg` (bench pictures at rest, one neutral light for all, so stage lighting is not shown).
Short names: **orig** `game/src/actors/bullies/walker.js`, **foe** `game/src/game/foes/walker.js`, **base** `studies/valley/bullies.js` `walker()` (line 200),
**valley** `studies/valley/toys.js:161`, **lab** / **canyon** `studies/<name>/walker.js`, **fort** `studies/fortress/toys-walker.js`.
Base is a sixth version the brief did not list: no scene uses it (each overrides `MODELS`), yet it is symmetric and closest to the bully sheet.

## Features: who does it best

| Feature | Best | Why, where |
|---|---|---|
| Overall build | base | symmetric, soles exactly at 0, legs reach, proportions match the sheet; base:199-261 |
| Hips | base, canyon | base: tapered blue plate with 4 screws, black neck (base:205-209). canyon: bent plate, bolts, black housings (canyon:30-38) |
| Head and face | canyon, base | canyon: chamfered box, ink face, 4 bolts, torn dent, black back shell (canyon:47-57). base: same parts, square to camera (base:210-219) |
| Hat | base, lab | black/red/black steps (base:211-213); lab turns them as round steps (lab:51-55), not the sheet's rectangles |
| Lamps | fort, lab | hollow hex rim, deep amber bowl (fort:72-106; lab:58-105, corner screws). base:220-229 alone has the sheet's 3 back slots |
| Hip joint | none | no version has a hinge: thigh is aimed with `setFromUnitVectors` (base:418-422); orig stretches a box (orig:346) |
| Knee | base | red hex collar with black pin through (base:247-251), matches sheet. orig has red cap plus ink pin (orig:71-76) and reads well |
| Ankle | base, orig | black block between shin and flat boot; screws each side (base:253-260). orig: feet stay flat (orig:323) |
| Feet | base | dark sole, blue wedge, yellow toe on front two only (base:254-259), as the sheet |
| Key | base/canyon | gold wind-up key with click motion (base:42, 231, 506). orig has no key |
| Screws | fort, base | crosshead and brass, holes in straps (fort:110-205); base:29, 207, 216-219 |
| Paint and wear | canyon, base | canyon torn-paint rip and layered chips (`canyon/toy-paint.js:11-30`); base chips, primer, rust, punch dents (base:273-348); lab peeled sticker (lab:49-50) |
| Gimmick detail | fort | spur gears at the hips, perforated strap legs (fort:39-48, 107-205). Stage dress, not on the sheet |
| Animation | orig | by a wide margin, see Moves |

## Legs, joints, gait

- **orig**: hips local (±0.459, 0, ±0.329); two equal bones 0.95; knee is solved in the radial plane, out and up (orig:328-343). Boxes are scaled to fit, so they never gap but change length. Toes splay (yaw ±0.59 front, ±2.54 back, orig:323).
- **orig gait** (orig:211-314): 11.6 rad/s (0.54 s cycle), diagonal pairs (`d*front`), stride ±0.287, lift 0.258, foot tips with lift (x −0.26·rise), body sways x, rolls 0.115, bobs 0.044. Planted boots are flat at y=0.
- orig slip: mean stance foot speed about 2.9 m/s at scale 1.35, against a walk of 2.1 m/s (foe:54). Some skating.
- **All studies** (base:478-545): one shared gait, 3.6 rad/s (1.75 s cycle), diagonal pairs 0+3, 1+2; foot z = ±0.55 cosine, lift 0.6, foot pitch 0.3. IK knee bends toward the built knee (`pole`, base:417, 427).
- Study slip: stance foot speed about 1.8-2.2 m/s against stage pace 1.0-1.2 (`main.js` bullies list). Skates badly.
- Study IK clamps reach (base:413) but puts the foot where asked, so a stretched leg opens a gap at the ankle. No knee axis: the twist is free, and the knee pins turn with the bone.
- Body motion in studies is springs only (base:494-503); the four legs never brace, stamp or buckle.

## Pods and how they fire

- orig: 4 hex ports on the hips (not the head), order upper-left(−x), upper-right, lower-left, lower-right (orig:98-130); loaded = gold + ivory discs, spent = dark mesh, geometry swap (orig:113-120, 320-321).
- Strike: per shot a kick (port back 0.33, its foot lifts 0.42, hips recoil and roll to that side, head tips; orig:204, 219-226, 299-306).
- Rockets leave at 0.13, 1.00, 2.01, 3.01 s of the strike in round one, alternating left/right, homing (seek 1.75), 8.6 m/s, 2 damage (foe:14, 111-117). Pods reload in order during recover (p 0.36 + 0.117 i).
- Studies: lamps are decoration. They never dim, aim, kick or fire. Their order in `lenses` is viewer-left pair then right pair, not the game's order.

## Moves (orig; seconds at tempo 1, scale 1.35)

Tempo = 1 + 0.16·min(3, round) speeds walk, wind, strike (foe:53-55).

| State | Timing | What makes it good | Where |
|---|---|---|---|
| idle / rest | loop; rest = pause/quick | breathing sway 3.48 rad/s, pods droop; winks | orig:211-226; foe:68-76 |
| idle gags | every 8.4 s: foot drumming 2.2 s; cough 1.6 s from 5 s | drums one front foot; all four throats puff | orig:182-198 |
| notice | hop (vy 3.4, 4.4 if rushed), roar, then walk 1.1 | surprise hop, eyes 5 m up, sight 9.5 | `base/temper.js:22-36`; foe:62-66 |
| walk | 2.1·tempo m/s, stops at 4.4 m, turn 2.4 rad/s | strut, diagonal feet | foe:68-76; orig:305-314 |
| wind (4 stamps) | 2.82 s; stamps at 0.89, 1.31, 1.73, 2.15 | first foot rises early and hangs as warning; thump squash; final crouch "cock"; wink, grit, angry | foe:10-12, 78-100; orig:34-39, 204-214, 292-295 |
| stamp hits | disc 1.3 m, red (locked) last 0.3 s | feet order back pair then front pair; 4th sends a wave to 8.5 m | foe:92-100, 134-142 |
| strike | 6.4 s (5.3 later), ends at p 0.62 | one kick per rocket, manic to chuckle face | foe:102-117 |
| recover | 1.9 s | exhale fold, wobble, shock then dazed; he is open | orig:207-209, 219; foe:42-49 |
| buckle (hurt by throw or big punch) | 2.5 s, next leg each time | one foot skates out, other three lock, stares at it, heaves level | foe:119-124; orig:227-260, 316-321 |
| ordinary punch | flash; squash | clinks off unless open; no flinch | foe:47-49; `actors/actor.js` react |
| stun | 1.7 s default | handled as recover plus crossed face | `base/target.js:53`; orig:202 |
| laugh | 1.7 s | four barrels "toot" in turn, front foot points | orig:132-142, 299-303; `base/temper.js` |
| fume | 0.95 s | stamps one foot, three times | orig:284-287; `kit/feel.js` |
| gasp / panic | 0.55 / 1.15 s | shared squash, head look, shiver | `kit/feel.js` |
| acts: march, poke, bounce | 1 s each | march trot; poke leans back and jabs a foot; bounce leaps under load | orig:154-180; `hums/teasing.js:3-11` |
| die | 1 s | one knee, three, then the rest; pods sag, feet spread, head spins; then KO burst | orig:144-152, 298, 315; `base/target.js:83-100` |
| thrown / held | not possible | he is `big`; stomp on him gives height 2.2 only | foe:51 |

Scenes add: spring-damper sway/nod/roll on punches (base:445-476), real dents, flying paint chips and dust, knockback with hop, hop home in 1.1 s (`common/stage.js`), stroll and turn to face, clicking key.

## Effects worth keeping

- Lamp lens: instanced dome with shader rings, white to amber; additive halo billboard (`studies/common/lamps.js`). `power` uniform can drive loaded/spent.
- Canyon bulb: off-centre white core, ribbed amber bowl shader (`canyon/toy-paint.js:62-78`, applied in `canyon/pose.js:45`).
- Fortress beams: four camera-facing ribbons with dust noise, fixed to the head so they nod with it (`fortress/sky-air.js:157-217`, aimed in `fortress/main.js:39-64`). Good as a wind-up or aiming tell.
- Fortress light inside the head: additive sprites behind mouth and crown (`fortress/toys-glow.js:6-18, 55-69`, list at fort:207).
- Punch dents and hit flash in the paint shader (base:273-348).
- Game FX: slam star, cracks, puffs (`view/fx/answers/bullies.js:47`), rocket smoke and sparks (:285), buckle star and ring (`view/fx/answers/royals.js:280`), floor discs (foe:134), rocket with angry eyes and flickering jet (`view/props/hazards.js:117-160`). Sounds: `audio/sounds/book/crew.js:72-73`.

## Broken

Sole numbers are lowest vertex at rest, in toy units (multiply by 1.45 valley, 1.74 lab and canyon, 1.6 fort for metres).

- valley: feet not level (−0.01, −0.15, +0.18, +0.07); bones unequal (thighs 0.86 to 1.79); gap up to 0.33 in stride; hips 0.63 off centre; blue lamp backs poke through head side; no screws; head side and back are bare.
- lab: feet −0.10, −0.03, +0.10, +0.12; back legs reach z −5.3 while front reach +2.7; bones 1.3 to 2.35; gap to 0.25; key floats well clear of the head; knees are open rings from the side.
- lab:46-47: `z` and `draw` are never declared. Works only because the built page is not strict; throws as a module.
- canyon: feet −0.16 to +0.06; thigh 1.24 with shin 2.40 on one leg, 1.62 with 1.17 on another; gap to 0.37; flat plank shins that are only fronts (open window, canyon foot1 shin); head far off centre.
- fort: all soles 0.2 to 0.35 under ground; two ankles twice as high as the others (1.14, 0.85 vs 0.5); height 8.0 vs 6.1; head tipped; back is bare and near black; key floats.
- All posed versions: looks right from the stage camera only; side and back show it.
- base: key stands edge-on as a diagonal bar in the back view (wind angle); its stem barely meets the head; wear is very dense and pale; face colour washes out. Dent reads as a grey bubble here.
- base `lightLamps` fallback places lenses by fixed numbers (`common/lamps.js`), separate from the model.
- orig: no key, no screws, plain back; rockets spawn at y 2.6 m, 1.5 m ahead (foe:114-116) while pod mouths are about 2.7 to 3.5 m up and 1.1 m ahead.
- orig: looks 4.4 m tall and 4.6 m wide in game, but hit shape is r 1.25, h 3.6 (foe:35).
- Leg numbering differs: game legs 0,1 are the BACK pair (orig:68, foe:17); study legs 0,1 are the FRONT pair (base:199). Buckle and stamps will hit the wrong foot if mixed.

## Measures

From the sheet's front view (height = hat top to soles, about ±0.01):

| Part | Fraction of height |
|---|---|
| Total width over pods / over feet | 0.69 / 0.65 |
| Head box w × h; bottom above ground | 0.32 × 0.31; 0.63 |
| Hat (3 steps) | 0.05 tall, 0.23 wide |
| Pod hex w × h; lens diameter | 0.18 × 0.15; 0.075; centres at y 0.83 and 0.68, x ±0.26 |
| Hip plate w × h; height of centre | 0.21 × 0.09; 0.55 |
| Hip joint | x ±0.14, y 0.56 |
| Knee | x ±0.25, y 0.39; collar about 0.13 across |
| Ankle | x ±0.27, y 0.12 |
| Foot w × h | 0.23 × 0.10 |
| Shin width | 0.10 |
| Key (back) | 0.21 wide, centre y 0.75 |

Base matches: H 6.06 toy units; hips y 3.30 (0.545); hip (±0.72, 3.32, ±0.55); knee (±1.66, 2.35, ±1.12); ankle (±1.8, 0.72, ±1.3); head box 1.97 × 2.06 × 2.0 at y 4.76; pods at (±1.52, 5.14 / 4.1).

Original, model units (game = ×1.35, `view/bullies.js:51`): H 3.29, W 3.44, D 2.95. Head pivot hips+0.78, face 1.2 wide-scale at z 0.6. Hips rest y ≈1.65. Pods at hips-local (±0.9, 1.07 / 0.49, 0.82). Boots 0.96 × 0.36 × 1.02, centres about (±1.2, 0, ±0.96).

Game anchors (metres): r 1.25, h 3.6, aimY 2.2, scale 1.35, hp 14, weight 40; stamp points x ±1.5, z ±1.4 (foe:102); rockets (±1.2, 2.6, 1.5); wave from centre; dizzy rock 0.66 (`actors/actor.js:15`); hum points march [0,1.3,−1.1], poke [0.9,0.7,1.95] (`hums/teasing.js:35`); node names `walkerHips`, `walkerPort0-3`, `walkerBoot0-3`; pilot reads `STAMPS` and `foot()` (`pilot/eyes.js:21`).

## Ten best ideas

1. The four-stamp, four-rocket round: first foot hangs as warning, feet and pods share one order (foe, orig).
2. Pods that visibly load, fire, go dark and reload, each with its own kick (orig).
3. The buckle: one knee gives, three lock, he glares, heaves up (orig).
4. Base's symmetric sheet build with red hex knee collars and pinned joints.
5. Glass lenses with halo, canyon's off-centre bulb, amber bowls.
6. Toy wear: chips, primer, torn dent, peeled sticker, live punch dents.
7. Staged collapse and laugh with tooting barrels and pointing foot.
8. Beams from the lamps that follow the head, as aiming tell.
9. Gold clicking key, back slots, real screws.
10. Idle drum and cough; spring wobble on every punch on top of authored poses.
