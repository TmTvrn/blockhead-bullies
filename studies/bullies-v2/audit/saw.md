# Saw audit

Old studies are now under `studies/archive/`.

Sheet of pictures: `<scratchpad>/audit/saw.jpg` (rows: game, sheet model, valley, lab, canyon, fortress; last strip: valley swishes, canyon sparks).
The bench light is one neutral studio light, not each scene's own, so colour and wear read brighter than in the scenes.
Short paths: `saw.js` = game/src/actors/bullies/saw.js, `foe` = game/src/game/foes/saw.js, `bullies.js` = studies/valley/bullies.js (the shared sheet model and rig). Other paths are under studies/.

## 1. Features: best version

| Feature | Best | Why, and where |
|---|---|---|
| Body | sheet model; canyon or fortress for detail | Symmetrical cut stone, bullies.js:80-95. Canyon adds a front seam (canyon/toys.js:68-85); fortress two folded plates and a seam (fortress/toys.js:40-56). Sheet picture shows two halves with a centre seam. |
| Head | sheet model | Square block, black top plate, raked red crest, as on the sheet (bullies.js:105-112). Valley and canyon heads are fine but skewed to one camera. |
| Face | original (acting); sheet model (shape) | Only the game changes expression: lazy lid, raised brow, climbing grin, 15+ moods and blinks (saw.js:8-16; actors/faces.js). All studies are one fixed decal. Lit glow inside the face: fortress (toys-glow.js:6-18, toys.js:169). |
| Joints | sheet model | Named joints and arms that re-aim between blade and chest (bullies.js:343-348, link 381-395). Elbow and wrist steps (bullies.js:96-103). |
| Arms, axle | sheet model; fortress and canyon hubs | Hex blue arm with yellow collar. Fortress brass stepped hub (fortress/toys.js:110-111) and visible axle (136-139). Canyon chrome hub and steel rod (canyon/toys.js:115-122). |
| Legs, feet | sheet model | Red one-piece leg with a dark joint; blunt boot with ribbed sole (bullies.js:66-77, leg loop after 118). |
| Blade teeth | owner's pick needed, see below | |
| Blade hub | canyon / lab | Black ring, red plate, screws (lab/toys.js:89-112; canyon/toys.js:97-118). |
| Key | sheet model, fortress | Brass key with two loops, centre back (bullies.js:42-51). The original has none. |
| Screws | sheet model | Real cross-head screws: head corners, back seam (bullies.js:29-40, 104-112). Fortress adds them to the face (fortress/toys.js:68). |
| Paint, wear | canyon; valley second | Edge lines and bites, specks, cloudy scuffs, freckled bare metal, dents (canyon/toy-paint.js:7-64). Valley: brushed lacquer, cream chips (valley/toy-paint.js:6-47). |
| Rows of holes | fortress only | Drilled construction-set look (fortress/toys.js:51-55). Not on the sheet. |
| Effects | valley swishes, canyon sparks, game slash | Section 3. |

Teeth and blades (diameter and thickness as a fraction of total height):

| Version | Teeth | Shape | Diameter | Thick | Where |
|---|---|---|---|---|---|
| original | 10 | raked, single sharp point; most menacing, reads small | .80 | .061 | saw.js:60-70 |
| sheet model | 12 | blunt square gear; matches the sheet picture and its request | .62 | .058 | bullies.js:117 |
| valley | 9 | hooked, short flat tip then a drop; reads as "saw" and stays toy-safe | .61 | .045 | valley/toys.js:83-90 |
| lab | about 10 | traced by hand, irregular, sharpest; L and R differ | about .61 | .053 | lab/toys.js:102-111 |
| canyon | 12 | thick straight gear teeth, biggest and heaviest | .80 | .062 | canyon/toys.js:97-107 |
| fortress | 12 | short flat ratchet; L and R sizes differ | .73 / .68 | .061 | fortress/toys.js:84-96 |

The sheet picture asks for thick blunt square teeth; the scene pictures A show hooked ones. That is the one real choice here.

## 2. Moves (original)

Times are from foe, divided by `quick` for wind-up. Animation lines are saw.js.

| State | Time | What makes it good | Lines |
|---|---|---|---|
| idle | loop | Leans into a race nobody else runs; wheels turn slowly (1.79 rad/s), small breath | 202-232 |
| idle gag: check the edge | 3.2 s, every 7.6 s | Brings right wheel to his face, flicks it, watches it spin; wink | 173-189 |
| idle gag: yawn | 1.8 s, every 7.6 s | Both wheels stretch up | 190-199 |
| notice | .42 s plus hop | Squash and hop; bigger if Pip rushes him | foe base/temper.js:41-49; kit/feel.js |
| walk (`m`) | loop | Legs scissor, bob | 216-231 |
| wind-up | .92 s (.72 patrol, .7 encore) | Revs as p squared, wheels spread, feet tuck after .32, grit face; aim locks at 62% | 206-231; foe 49-63 |
| charge (strike) | 12 m at 15.5 m/s, about .8 s | Legs vanish (scale .28), rolls like a two-wheeler, wink; hits friends too | 206-232; foe 65-86 |
| encore | tier 2+, not patrol | Turns round and goes again | foe 90-99 |
| recover | 1.15 s (1.5 back, .85 patrol) | Skid recoil, brake, shock then dazed; he is catchable here | 207-231; foe 90-99 |
| edge (off a ledge) | .85 s, gravity after .66 s | Legs sprint on air, looks at camera, then risks a look down | 81-100; foe 102-108 |
| laugh | 1.7 s | Slaps knee with foot, wheels pump like elbows | 115-129 |
| gasp / panic / fume / ouch | .55 / 1.15 / .95 / .34 s | Shared body squash; wheels droop on squash | 250-255; kit/feel.js |
| stun | 1.7 s | Shared dazed face and wobble | actors/actor.js:react; base/target.js:66 |
| held / thrown | while carried | Feet still think it is a race; wheels saw while held, spin fast when thrown | 102-113, 246-249 |
| die | .34 s flight | Wheels leave sideways, legs flail, tumble twice | 236-245; base/target.js:80-104 |
| acts: march, shove, poke | 1 / 1.4 / 1 s | Strut; shoulder shove with wheel behind; one wheel buzzed close to a Hum | 131-171; game/hums/teasing.js |

Scenes added (studies/common/stage.js, bullies.js rig):
- Spring wobble on body, head and crest, and dizziness (bullies.js:445-478, 481-515).
- Wheels spin 17 rad/s walking, 5 when dizzy (bullies.js:513-518); stepping feet (520-521).
- Key turns in clicks with a snap (bullies.js:498-500).
- Stroll, come to look at Pip, knockback, long hop home, ride a spring pad (stage.js:83-165; valley/place.js:200).
- Punch dents the nearest plate and throws paint chips in his colours (bullies.js:445-478; stage.js:195-200, 249-268).

## 3. Effects worth keeping

- **Comic swishes (valley)**: valley/pose.js:13-26. A flat RingGeometry (radius 1.2 to 2.0, turned into the blade plane) on joints `left` and `right`. Shader: thin concentric cream lines (r*17 bands), each with its own random brightness and two arc-shaped gaps, plus a 10% veil, faded at both rims. No texture. It is added once by `dress` (valley/main.js:89), so it also shows in play and turns with the blade. It is flat: invisible seen from the front, so it needs a check from game camera angles. Opacity does not follow speed.
- **Grinding sparks (canyon)**: canyon/cars-fly.js:23-110, instanced camera-facing streaks, additive, white to orange with heat, pointed at both ends, fall and bounce. Emitted 13 down + 7 up per 1/60 s from a fixed point BITE (canyon/cars.js:89-91, 132-134). Best-looking effect; needs to hang on the blade instead.
- **Game slash and sparks**: view/fx/answers/bullies.js:118-132. Rev gives small sparks; launch gives a gold-white arc (r 1.7, .22 s) and dust; stop gives sparks and a star.
- **Lane warning** with countdown teeth: foe 116-126.
- **Sound**: rev, go, stop with a laugh: audio/sounds/book/crew.js:26-28, 65-67.
- **Slime splash round Saw (lab)**: lab/goo.js:224-260 (puddle, crown shapes pulled up round him) and 536-566 (strings and drops that hang on him, drawing back into the puddle once play starts). Scene dressing, reusable as a landing or braking splash.
- **Head glow** (fortress/toys-glow.js:6-18, 58-71), **dents and chips** (above).

## 4. Broken

- original: the arms are fixed to the hull (saw.js:26-29), the wheels move on their own. Every gag that lifts or pushes a wheel leaves it floating off its arm: fuss (saw.js:179-180, +.42 up, +.34 out front), yawn (195), hang (98), laugh (120), march (blade.position.z, 142), die (deliberate).
- original: no key, screws or rear detail.
- valley: blade plate is tilted 3.7 to 3.9 degrees from its joint's spin axis (computed from valley/toys.js:13-22, 94-95), so it wobbles when turning. Back and hidden sides are skewed; key is set for the picture and sticks far out (toys.js:19).
- valley and canyon: boots and leg ends read mostly bare white in the bench (they read blue in the scene pages).
- lab: boots at different heights and angles (lowest point .33 under the floor), gaps between legs, boots and body (lab/toys.js:124-133); right blade has no visible axle (only the left gets a drum, 112); the two blades are different drawings.
- canyon: left blade axis 4.2 degrees off the spin axis, right 1.8; soles .17 under floor and uneven; body hidden behind the big blades from the side.
- fortress: rest pose is the picture pose: blades at x -2.0 / +3.0 and z .97 / .46, sizes differ, feet uneven (fortress/toys.js:14-17, 33-36); in side view a blade sits across the head.
- canyon sparks do not follow Saw (fixed world point, canyon/cars.js:89) and run only in the picture view (canyon/pose.js, `cars.show`).
- All studies: face never changes; no attack, so no wind-up or charge was ever posed.
- Sheet model: arms are rigid; a blade moved independently of the body as in the game's gags would pull them out of the chest.

## 5. Measures

Sheet picture, front view. Height 1 = sole to crest tip. Heights from the floor.

| Part | Height | Width or place |
|---|---|---|
| crest | .87 to 1.00 | about .11 wide, centre |
| black top plate | .84 to .87 | .26 |
| head block | .54 to .84 | .32 wide |
| body | .19 to .54 | .41 at widest |
| arm and blade axis | .46 | blade centres about .40 from middle |
| blade disc | .09 to .83 | diameter .74; overall width .94 |
| legs | .12 to .23 | |
| boots | 0 to .13 | .19 wide each, centres .14 from middle |
| key / back screws | .40 / .50 and .28 | centre back |

Game original (metres, idle): height 2.78, width 3.82, depth 2.22. Wheel centres x ±1.60, y .13 over the hull; hull y about 1.1-1.2; head +.92; hips ±.34, -.47; wheel tip radius 1.12.
Game relies on (foe 14, 65-126): r .8, h 2.1, aimY 1, sight 12, hp 2, speed 15.5; Pip hit within r+.5 and y -1.2 to +1.5; friends within r+.8f.r; wall probe .7 ahead at y .9; lane mark 1.9 wide, 12 long; `guard` while striking; `light` (throwable) in stun and recover.
Hum hold points (game/hums/teasing.js:30): shove (0, .8, 1.5), poke (.9, .9, 1.4), march (0, .9, -.6).
Sheet model units: height 5.13, joints at bullies.js:82; 1 game metre is about 1.84 units.

## 6. Ten best ideas

1. The comic swish rings, made speed-driven and visible from any angle.
2. The game's charge: feet tuck away and he becomes a two-wheeled racer, with skid and dazed recovery.
3. The game's changing face and blinks, on the new square head.
4. The cliff moment: sprinting on air, looking at the camera, then down.
5. Grinding sparks from the blade itself when he charges, brakes or checks an edge.
6. Canyon lacquer: chipped edges, scuffs, bare metal, dents where punched, chips flying off.
7. The sheet model's hardware: cross screws, brass key that ticks, black top plate, seamed body.
8. Personality gags: flicking a wheel, knee-slap laugh, wheels flying off on death.
9. Thick layered blades: toothed yellow rim, black ring, red plate, brass or chrome hub on a real axle.
10. Warm light inside the eyes and grin (fortress), brightening with the rev.

Not checked: moves were read in code, not filmed; nothing was seen in motion; lab and fortress pages were not re-captured (lab seen in its compare.jpg).
