# How this level is put together

Two halves. **The machine** (`sim/`, `parts/`) knows no picture and also runs in node. **The picture** (`view/`) only looks at the machine, never changes it. All ground is y > 0, metres, seconds. The hero is the original game's (`hero-v2/moves.js`); his moves and numbers are never touched.

Round 3 (after `reviews/round-2.md`):

| File | What | Owner |
|---|---|---|
| `sim/world.js`, `sim/kit.js`, `play/`, `view/main.js`, `view/kit.js`, `view/chunks.js`, `view/herd.js`, `view/clear.js`, `view/scenery.js`, `build.mjs`, `shot.cjs` | level machine, words, camera, automatic player, page, cost | lead |
| `sim/sponge.js`, `sim/slime.js`, `view/sponges.js`, `view/slime.js`, `view/things/goo.js`, `view/surfaces.js` (values and floors of the whole level), `view/skins.js`, `view/things/p56-kit.js`, `view/decor/p5.js`, `view/decor/pump.js` | sponge, slime, surfaces; the look of part 5 and of the pump house | A |
| `parts/p1 p2 p3`, `view/decor/p1 p2 p3 p12-kit`, `view/things/p12.js`, `view/things/p34.js` (part 3's things) | parts 1 to 3 | B |
| `parts/p4 p5`, `view/decor/p4`, `view/things/p34.js` (part 4's things), `view/things/p56.js` (part 5's things) | parts 4 and 5 | C |
| `parts/p6 p6-chase p6-lid slide`, `view/decor/p6 slide`, `view/things/p6.js`, `view/things/goal.js`, `view/things/p56.js` (part 6's things), `view/chute.js` | finale | D |
| `parts/drain pump`, `sim/foes/`, `view/decor/drain`, `view/things/deep.js`, `view/crew.js`, `play/deep.mjs` | hidden paths, bosses, all bullies | E |
| `view/light.js`, `view/decor/hall*`, `view/sound.js`, `view/hud.js`, `view/fx.js`, `view/finds.js`, `view/things/little.js`, `view/props/` | light, hall, sound, little ones, props | F |

Two owners in one file: touch only your own functions, commit the file only when page and run work.

Need something in somebody else's file? Write a line in `ASK.md` (what, for whom), work around it, go on.

## Words
`sim/kit.js` top to bottom is the list of words for a part: `part deck round wall ramp mover solid sponge pool tap grip hook cable knob gate gem trail ring friend foe add check zone trigger decor thing target route`. `view/kit.js` is the list for pictures: `ctx.still ctx.moving ctx.bring ctx.set ctx.light ctx.on ctx.shape ctx.mats`.
A thing's picture is chosen by `view: 'name'`; its maker is an export of that name in one of `view/things/*.js`.

## Numbers of the hero
Jump 2.1 m up and about 6 m across; with the hand-up (jump again in the air) 3.8 m up and 10 m across; ledge reach 1.7 m; dry sponge throws 4.9 to 5.4 m up; 6 beads of life; runs 7.4 m/s. For the main way: gaps of at most 4.5 m on one level with one jump, or 7.5 m with the hand-up; landing places at least 2.8 m wide; harder only on hidden paths. `play/bot.js` must be able to walk it: every part ends with `k.route(...)`.

## Events (`L.on(name, fn)`)
From the game: `step jump double land hit hurt ko fall respawn boom clink bounce hook grip cable gate clap caught swing grab throw`. From the level: `gem heal friend jar check restart soaked squirt squish boing tap glug sunk up soak drench tide plop sling valve drain chute won`. Bosses add `disarmed surrender burst workers`. New names: write them here.

## Look
Target: `studies/goo-room/reference/picture.jpg` and what was reached, `studies/goo-room/reviews/round-4.jpg`: photographed toys. Thick lilac-and-violet lacquered plastic with worn edges, rusty orange sponge with real pores, acid green slime with thickness, bubbles, bright rims and strings, brushed steel, amber lamps, haze. Owner's level pictures are in `assets/concepts/2026-12-25/worlds/` on `codex/dec25-concept-library`. Safe ground is never green. Landing places are readable by shape and shadow.

## Bullies: the pictures are ideas, not designs
**Owner's note, December 26: many of the new design references need refinement before they follow our bully design language.** So never copy a bully, a royal or a bully-like machine straight out of a concept picture. Take the idea and the joke, then rebuild it by the rules in `studies/crew/PLAN.md` ("The design rules") and `game/docs/CHARACTERS.md`. Saw, bomb and walker are the measure, not the picture.
- One threat, one body part, readable from 20 m. Two weapons in the picture: keep the better one.
- The face is the bully: yellow square plate, black cut eyes, zigzag mouth, 25 to 45 % of the body's width, turned at the hero, never covered. Concepts often have a tiny face low on a housing: wrong.
- Red body, blue limbs, yellow face, brass fittings, steel working edges. Tires and treads blue. At most one bright content color.
- He can move and act. No scenery with a face: tanks, doors, presses and valves of the level have none.
- Chunky cast metal, real hinges, every pipe has two ends and a job. No clutter.
- No letters, hazard text, skulls or real brands on a bully. Black goo only with the royals.
- Holds for Squeezer, Guzzler, Slinger, Cobra, Punchy, for survivors, for silhouettes, and for Queen Bully on the poster: same face plate, same family.
Bodies come from `studies/crew/cast/`; nobody here builds a body of their own. If one breaks a rule, write it in `ASK.md` for the director; the stand-in stays until it is right.

## Limits for speed
One view at 1080p: under 350 draws, under 900 000 triangles, no new real lights (use `ctx.light`), no transmission, no extra render pass over the whole picture without asking the lead. Things that stand still go through `ctx.still` or `ctx.set` (joined per part and material). Many equal ones: `InstancedMesh`. No garbage per frame.

## Check
```
node studies/goo-level/play/run.mjs p3 only        # the automatic player, one part. Without arguments: all of it
OUT=p34 node studies/goo-level/build.mjs           # your own page: dist/p34.html
PAGE=p34 QUERY='nobody&size=512' node studies/goo-level/shot.cjs out.png 1280 720 "go.put(0,43,-83)" "go.view(10,48,-70, 30,43,-83)"
```
Everybody shares four cores and draws in software: one browser at a time each, few pictures, `nobody` (no bullies) and `size=512` unless you look at bodies.
