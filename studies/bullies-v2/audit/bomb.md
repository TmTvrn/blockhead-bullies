# Bomb audit

Old studies are now under `studies/archive/`.

Sheet: `scratchpad/audit/bomb.jpg`. Views are of each model at its joints' rest (bind) pose, which is what walking springs move from. Short names: orig = `game/src/actors/bullies/bomb.js`, foe = `game/src/game/foes/bomb.js`, VB = `studies/valley/bullies.js`, VT/LT/CT/FT = `studies/{valley,lab,canyon,fortress}/toys.js`.

**A sixth version exists.** `VB:141-198 bomb()` was measured off the bully sheet, but every study replaces it (`Object.assign(MODELS, ...)`, e.g. `valley/main.js:14`). It is row "firstpass", and it is by far the closest to the sheet and the only new one that holds together. Its grid-like paint in the sheet is my stand-in chip texture, not its real look.

## 1. Features: best version

| Feature | Best | Why |
|---|---|---|
| Faceted shell | firstpass VB:147-149 (shape), lab LT:157-192 (plates) | VB: two closed 14-sided ring shells, matches sheet silhouette. LT: each plate is its own bevelled tile with a lit worn edge. |
| Open seam | orig orig:30-57 | Upper and lower really part (`upper/lower.position.y`, orig:196-198), showing ink inside and a gold zigzag jaw (orig:52-55). All new ones have only a fixed dark ring (VB:150, CT:159, FT ~212, LT:193). |
| Face plate | firstpass VB:152-154; valley VT:~123-127 | Thick yellow octagon, inset black eyes and mouth, 4 screws, all as sheet. |
| Face acting | orig orig:10-21,69 | 15+ expressions swap on the plate. No study changes his face. |
| Glowing face | fortress FT:~229-234 | Gold glow in mouth and eye corners; reads as lit from inside (ties to the fuse). |
| Fuse | firstpass VB:159-160, valley VT:129-131 | Bent black tube out of a black collar. Fortress fuse is brown blocks (FT:238-241), lab's two loose blocks (LT:206-208). |
| Star | valley VT:132-155 / canyon CT:182-200 | Thick, faceted, pointed centre front and back. Orig star is a flat extrusion (orig:71-82), a thin bar from the side. Sheet has 6 points; all have 6. |
| Sparks | canyon `cars-fly.js:23-80`, `cars.js:103,135,157` | The only live crackle at the star. |
| Star light | fortress FT:291 + `toys-glow.js:61` | Soft halo on star and body. |
| Key | shape VB:42-53 `windKey`; mount firstpass VB:155-156 | Round red back plate with rivets. All studies lack the plate except VB. |
| Legs | firstpass VB:183-193 | Black ankle plus blue shin from boot into shell. |
| Boots | firstpass VB:66-75,185 (form), lab LT:230-243 (soles) | Two-step toe boot as sheet; lab adds sole plate and tread ribs, seen when kicking or held. |
| Screws | fortress FT:235, firstpass VB:155,158 | Domed, cross-slotted, large enough to read. |
| Wear | valley/VB `metal()` VB:~265-330, fortress `toys-glow.js:19-31` | Edge chips to primer and steel, rust creep, dents. |
| Character extras | fortress FT:214-227 | Punched holes and dark crack seams (not on the sheet). |

## 2. Moves (orig unless noted; all in seconds)

| State | Where | Time | What makes it feel good |
|---|---|---|---|
| idle bob | orig:192-194 | loop | Leans back (-0.31), breathes 0.054, sways at 3.52 rad/s; boots planted. |
| idle gags (calm only) | orig:168-188 | every 8.8: yawn 2.2, tap dance 1.8 at +5.2 | The lid opens as his yawn; tap dance with a wink. |
| walk | orig:192-214; foe:97 | 2.6 m/s, 3.4 lit | Boots alone step (sin 14t), no legs; orb bounces 0.116. |
| notice | `base/temper.js:38-46`, `kit/feel.js` notice | 0.42 | Hop (vy 3.4, or 4.4 if rushed), squash then stretch. |
| light fuse | foe:91-95 | at gap < 4.2 m, fuse 2.6 | Walks on while burning. |
| countdown (wind) | orig:183-216; foe:72-78 | 3 ticks; `fuse` event each second | Blink pulse each tick swells the body, lifts it, splits the lid, grows and spins the star; face angry, grit, shock; rising shake. |
| panic, last second | orig:200-214 | tick 2-3 | Boots sprint (sin 38t) and **run off sideways 4.76 m without him**. |
| warning ring | foe:140-143 | fuse < 1.6, locked < 0.5 | Floor disc of radius 2.7. |
| leap (strike) | foe:101-123, orig:125-133 | 0.85, up to 6 m, 2.6 high; tier > 1, gap 1.6-7 | Knees up, full forward flip, swells to 1.34, star strobes, "bellow". Landing disc. |
| grabbed / held | foe:35-43, orig:89-101 | fuse capped at 3 | Flat overhead-style helpless kicking, faster as wick shortens. |
| thrown | orig:221-227, `kit/body.js aloft`; `systems/missiles.js:109,147` | gravity 26 | Head over heels (2.2 turns), boots pedal, star 1.6x, shock. |
| hit | foe:46-61 | fuse drops to 0.75 | "Whatever hits him only makes it worse": knocked 11 m/s, up 4. |
| explode | foe:130-138, `systems/missiles.js:41-50` | respawn 3.4 | 4 damage to all bullies in 2.7 m, hurts Pip unless own throw, 0.05 freeze. No death animation: the model is removed. |
| die tumble | orig:217-220 | (0.6) | Written but not reached: `Bomb.die` pops at once (foe:126). |
| stunned / ouch | `actor.js react`, temper.js FEEL ouch | 1.7 / 0.34 | Jolt and dazed face only. From code, `carryOn` ignores `stun`, so he may keep walking while stunned (not tested). |
| laugh, gasp, panic, fume | orig:103-112,229-234 | 1.7 / 0.55 / 1.15 / 0.95 | Lid flaps with each "ha"; one boot drums, the other points. |
| teasing: bounce, shove, march | orig:135-163 | 1.0 / 1.4 / 1.0 | Kicks a Hum, lid pops; smug march. |
| sat on | `game/hums/gags/satOn.js:81-95` | 10 | Gag where he is the cushion. |

No rolling exists in code, although `lineup.js:9` calls him "Bomb Roller".

**Added by scenes:** spring physics on body, fuse wire and star (VB update ~480-540, punch VB:445); keys that tick in clicks; dents, hit flash, paint chips and dust (`valley/main.js:196-215`); strolling and hop home 1.1 s (`common/stage.js:85-96`); canyon rides a truck (`canyon/pose.js:135-144`, `cars-truck.js`). None of the studies has a countdown, lid split, explosion or face change in these joints.

## 3. Effects worth keeping

- Spark lines: instanced, additive, pointed streaks, white to orange, falling; CRACKLE = spread .62, life .4, thick .0055, fall 4 (`canyon/cars-fly.js:23-90`, `cars.js:103`).
- Star halo and face glow: additive billboard planes parented to joints, plus vertex `glow` paint (`fortress/toys-glow.js:55-75`, FT:~243 glow 0.8).
- Game fuse puff: ink star plus 4-8 gold/red cubes per tick, red on the last (`view/fx/answers/bullies.js:142-151`).
- Game boom: soot clouds, two layered spiked stars (red, gold/white), floor square, cracks, chips, thump (`bullies.js:152-188`). Comic style, same family as the saw swishes.
- Fuse sound: hiss, crackles and a rising note per tick, yelp on the last (`audio/sounds/book/crew.js:31,70`).
- Paint chips and dust on punch (`valley/main.js:196-215`); wear shader (VB `metal`).

## 4. Broken

- valley: no visible legs; boots float under the shell, left boot turned sole-out (VT, "legs and boots" block). Posed for one camera.
- lab: fuse and star float well above the shell; boots detached, one far below ground level (LT:206-245). Back half is an unfinished dark cage with a loose red wire loop (LT:146-204).
- canyon: no feet or legs at all (CT:201 comment), bare hole under the ball; hidden by scale 0.001 on a truck (`pose.js:144`). Ball is smooth, not faceted.
- fortress: fuse does not reach the star (gap, clear from the side); body is lopsided and leans (FT:192-211 `lean`); back is blank, no holes; boots are flat slabs, sunk into each other with the shell.
- all four scene versions: key lies flat (bow horizontal), no back plate. The sheet shows it upright. VB:526 turns it with +PI/2, the scenes do not.
- all new versions: one rigid shell, so the lid cannot open. No `upper`/`lower` joint; legs are stretched-to-fit single bones (VB REACH ~343).
- original: flat unshaded low-poly; no key, no screws, no legs; visual height 3.03 m against hit height 1.7.
- firstpass: 6 rivets (sheet 8); leg segments look loose in big steps (check in motion, not tested).

## 5. Measures

Sheet, front and back views; H = star tip to sole (737 px):

| Part | Fraction of H |
|---|---|
| Red body | width .61; from .17 to .70 above ground (height .53) |
| Belt seam (dark) | at .56 |
| Top collar disc | width .22, at .71 |
| Fuse tube | .07 thick, rises to about .82 then bends left |
| Star | .24 across, centre .88 high, .07 left of middle |
| Face plate | .36 x .36, centre .45 high |
| Face screws | at x +-.13, heights .59 and .31 |
| Eyes / mouth | eyes .46-.56 high, mouth .34-.42 high, .19 wide |
| Boots | .18 high, .17 wide each, centres x +-.16 |
| Back plate | diameter .32, centre .43 high, 8 rivets on radius .14 |
| Key bow | .27 high, .12 wide, upright figure 8 |

No side view on the sheet, so depth is not given.

Game (scale 1, metres): model bounds x +-0.89, y 0.01-3.03, z -0.86 to 1.05. Orb centre y 1.352, shell radius about 0.82 x 0.84 high (orig:30-45). Star at orb + (-0.355, 1.347), radius 0.38. Face plate 1.11 wide at orb z .82 (orig:60-68). Boots 0.46 wide, 0.84 long, 0.52 high, x +-0.5, y 0.218.

Game relies on: r .62, h 1.7, aimY .9, sight 9 (places use 6.4, 7), blast 2.7, hp 9 (unused by his `hit`), grab range 4.6, cone 1.25, bias -1.5 (foe:16-20); `extra.fuse` 0..1 (foe:75); carried 1.72 above Pip, `wide` .5 (`missiles.js:13`, foe:41); flies with feet .6 below the shot, bursts .55 above floor (`missiles.js:147,161`); boom at y+.4; handle point y+.9. Boot groups are named `leftBoot`/`rightBoot` (orig:97). Studies are in other units (tall 6.6-7.4, scaled .66-1.07); about 0.41 of sheet units gives the game's 3.03 m.

## 6. Ten best ideas

1. The countdown body language: per-tick swell, lid split, star grow and spin, face change (orig:183-216).
2. Boots deserting him in the last second (orig:206-210).
3. Comic boom and fuse puffs (`answers/bullies.js:142-188`).
4. The flipping leap with landing disc (orig:125-133, foe:101-123).
5. Sheet-accurate faceted two-part shell with black collar, plate and legs (VB:141-198).
6. A lid that is a mouth: yawn, laugh, gold zigzag jaw inside (orig:52-55,103-112,168-177).
7. Live spark streaks at the star, plus halo, growing with the fuse (canyon cars-fly, fortress glow).
8. Worn painted metal with lit chipped plate edges and dents (VB metal, LT:157-192).
9. Face glow that could rise with the countdown (FT:~229-234).
10. Upright clicking wind-up key on a riveted plate (sheet, VB:155-156, 526).

## Not checked

Motion, timing and effects were read from code, not watched. Studies were not photographed in their scene poses; canyon's truck is not in the sheet. Line numbers marked ~ are close, not exact.
