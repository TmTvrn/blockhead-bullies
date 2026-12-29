# How this level is put together

Two halves. **The machine** (`sim/`, `parts/`) knows no picture and also runs in node. **The picture** (`view/`) only looks at the machine, never changes it. All ground is y > 0, metres, seconds. The hero is the original game's (`hero-v2/moves.js`); his moves and numbers are never touched.

**One folder per part of the level.** `parts/p3/` holds everything part 3 has: `play.js` (ground, sponges, machines, bullies, the way through) with one `<set piece>-play.js` for each of its set pieces, `places.js` (where things are, for play and picture), the picture of each machine in a file of its own, `things.js` (the list of these pictures), `decor.js` (what only stands there). So a change to one machine is found in one place.

| Folder | What |
|---|---|
| `sim/` | the level machine: `world.js` one step of the game, `stage.js` what the original game asks for, `words.js` the words a part is written in (with `ground.js`, `machines.js`), `sponge.js`, `slime.js`, `solid.js` the game's solid laid out to be read quickly (new fields of solids are named there), `twin.js` the hero of goo, `finds.js` beads and checkpoints, `film.js`, `saving.js` |
| `foes/` | how the six bullies think and fight, `helper.js` the one who was let live and helps later; their bodies come from `studies/crew/cast/` |
| `parts/` | `p1` the drip, `p2` stepping sponges, `p3` wringer hall, `p4` slime lift and thrower, `p5` breathing room, `p6` big tank and lid, `home` slide and goal, `drain` Guzzler's pit, `pump` Squeezer's room, `hall` the great room around it all (one draw, `cells.js`), `shared` things several parts use |
| `bake.js` | run by `build.mjs`: works out beforehand what is the same on every load (the skins of soft shapes, the hero's glove and where the pieces of his skin lie: `hero-v2/packed.js`) and packs it into the page; `view/engine/baked.js` unpacks it |
| `view/` | `main.js` puts the page together and runs the clock; `standing.js` the list of everything that builds standing shapes, for the page and for `bake.js`; `page/` address line, camera, hands, menu, quality, `window.go`; `engine/` drawing cheaply, light, shadow, surfaces, `cut.js` the joining of what stands still, done by helpers beside the page; `slime/` slime and sponges; `shapes/` building blocks for machines; `people/` bullies and little ones; `screen/` menus and map; `props/` posters and packs; `sound/`; `fx.js` effects |
| `test/` | the automatic player and every check |
| `reviews/` | what critics found, round by round; `notes-*.md` old working notes |
| `PLAN.md` | the idea of the level and the owner's rules for it |

## Words
The words for a part are in `sim/words.js` (`part gem trail ring friend add check zone decor route film hurt`), `sim/ground.js` (`solid deck round wall ramp moved sponge pool`) and `sim/machines.js` (`thing target trigger tap knob hook cable`). `view/engine/kit.js` is the list for pictures: `ctx.still ctx.moving ctx.bring ctx.set ctx.light ctx.on ctx.shape ctx.mats`.
A thing's picture is chosen by `view: 'name'`; its maker is an export of that name in one of the modules listed in `view/things.js`.

## Numbers of the hero
Jump 2.1 m up and about 6 m across; with the hand-up (jump again in the air) 3.8 m up and 10 m across; ledge reach 1.7 m; dry sponge throws 4.9 to 5.4 m up; 6 beads of life; runs 7.4 m/s. For the main way: gaps of at most 4.5 m on one level with one jump, or 7.5 m with the hand-up; landing places at least 2.8 m wide; harder only on hidden paths. `test/bot.js` must be able to walk it: every part ends with `k.route(...)`.

## Events (`L.on(name, fn)`)
From the game: `step jump double land hit hurt ko fall respawn boom clink bounce hook grip cable gate clap caught swing grab throw`. From the level: `gem heal friend jar check restart soaked squirt squish boing tap glug sunk up soak drench tide plop sling valve drain chute won`. `loaded` comes once, at the end of `L.load`: rooms that hang on a kept flag put themselves into the finished state. Bosses add `disarmed surrender burst workers`. New names: write them here.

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
Bodies come from `studies/crew/cast/`; nobody here builds a body of their own. If one breaks a rule, tell the director on issue 17; the stand-in stays until it is right.

## Limits for speed
One view at 1080p: under 350 draws, under 700 000 triangles with the shadow, no new real lights (use `ctx.light`), no transmission, no extra render pass over the whole picture without asking the lead. Things that stand still go through `ctx.still` or `ctx.set` (joined per part and material). What `ctx.still` or `ctx.set` has placed never moves and never goes: its shadow is kept from picture to picture (`view/engine/shadow.js`). Many equal ones that move: `many(...)`, whose `shadow` may also be a simpler shape that throws the shadow for all its parts (`view/shapes/shade.js`), or a `Flock` (`view/engine/flock.js`). No garbage per frame.

## Check
Needs `npm ci` in `game/` first. The page is one file without outside parts: `dist/level.html`.
```
node studies/goo-level/build.mjs                    # the page
node studies/goo-level/test/check.mjs               # everything before a hand-off, side by side: style, runs, fights, saving, page
node studies/goo-level/test/run.mjs p3 only         # the automatic player, one part
node studies/goo-level/test/golden.mjs              # nothing changed in how it plays; --write after a wanted change
node studies/goo-level/test/pictures.cjs level out  # the same pictures at fixed places; --compare before after
```
Look at one place: `QUERY='nobody&size=512' node studies/goo-level/shot.cjs out.png 1280 720 "go.put(0,43,-83)" "go.view(10,48,-70, 30,43,-83)"`

Style: the rules of `game/eslint.config.js`, formatted by prettier with `.prettierrc.json`, 120 columns. `sim/`, `foes/` and everything that says how a part plays (`play.js`, `*-play.js`, `path.js`, `places.js`) must not import pictures; the linter watches it.
