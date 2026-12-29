# Architecture

**One idea carries everything: the game does not know that anybody is watching.** `game/` plays 120 steps a second, with no picture, no sound and no chance in it. The same buttons always give the same game. Everything else looks at it, listens to it, or presses its buttons.

```text
 fingers ─┐                       ┌─► view    draws the stage as it stands
          ├─► buttons ─► Stage ───┼─► audio   answers its events
 pilot ───┘              game/    └─► ui      shows its numbers
```

That is why the pilot can test the whole valley in seconds without a browser, why the trailer is the real game and not a film, and why the look can change without touching how it feels.

## The folders

Each may only read from the ones named beside it. The linter holds the rule (`eslint.config.js`), so a wrong import is an error and not a debate.

| Folder | What lives there | Reads from |
| --- | --- | --- |
| `core/` | Maths, the palette, saving | nobody |
| `game/` | The simulation: Pip, bullies, course parts, camera, rules | core |
| `pilot/` | Plays the game with the same three buttons | game |
| `modes/` | The places as data, the rounds, the trailer's script | game, pilot, and the trailer's music for its cuts |
| `audio/` | Sounds and music | game |
| `actors/` | Bodies: how everybody is built and how they move | game |
| `print/` | Flat pictures of the actors: portraits, stickers, signs | actors |
| `view/` | The world on screen: land, iron, plants, props, effects, light | game, actors, print |
| `ui/` | Title, menus, HUD, touch buttons | print |
| `app/` | Puts it together: a session, a run, the film | all but ui and audio, which are handed to it |

`main.js` opens the door: title, modes, sound, lost display.

Where a thing has a game side and a picture side, both have the same name: `game/foes/bonk.js` decides, `actors/bullies/bonk.js` performs. `game/royals/king/lane.js` is the King's punch, `actors/royals/king/lane.js` is what it looks like.

## One step of the game

`Stage.tick` in `game/stage.js` is a table of contents. Each line is a system with a file of its own in `game/systems/`, `game/hero/`, `game/hums/` or `game/camera/`. The methods below it are what a bully or a rule may ask the stage for: `hurt`, `launch`, `emit`, `mayAttack`, `near`.

**Events** are how the game tells the world. `stage.emit({ type: 'land', x, y, z, power })` and nothing more. Effects, sounds, HUD, trailer and flow each take what they care about. Two tests read the source rather than play it: one reports an event written out in `game/` that has no effect or no sound, the other a name that `app/` or a camera waits for and the game never says.

**Tables, not chains of ifs.** Wherever there are kinds of something, there is one table with one line per kind. Adding means a file and a line.

| Table | In |
| --- | --- |
| Bullies: brain, body, name | `game/foes/roster.js`, `actors/cast.js`, `game/foes/lineup.js` |
| Things on a course: brain, picture | `game/course/things.js`, `view/props/things.js` |
| Simple course parts: springs, bells, gates | `view/fittings.js` |
| Pip's states | `game/hero/states.js` |
| Rules of a mode | `game/rules/rules.js` |
| Parts of the world on screen | `PARTS` in `view/stageView.js` |
| Answers to events: seen, heard | `view/fx/answers/`, `audio/sounds/book/` |
| Modes | `modes/index.js` |

## Where things go on a screen

**A plan decides, a page prints.** Every page has a plan: a plain function that takes the window and gives back places and sizes. It touches no page and prints nothing, so a test lays out every shape of window in a moment and checks that nothing overlaps and every button fits a thumb.

| Screen | Plan |
| --- | --- |
| Title, and the hole Pip comes through | `print/titlePlan.js` |
| Any column of choices | `print/columnPlan.js` |
| Pause | `print/pausePlan.js` |
| Practice, results | `ui/pages/pickerPlan.js`, `ui/pages/resultsPlan.js` |
| Villains, loading, finale | `ui/paper/posterPlan.js` |
| While you play: corners, thumbs, the bully's bar | `ui/hud/taken.js` |
| Names of places and prompts between all that | `ui/cards/lanes.js` |

All of them take their gaps and least sizes from `core/space.js`. Why they are what they are is in [Design](DESIGN.md).

## How to add

### A new bully

1. `game/foes/<kind>.js`: a class that extends `Foe`. Phases are methods called `on_<phase>`. `this.go('rest', 0.7)` changes phase, `this.tell(stage, 0.8)` announces a blow, `stage.mayAttack(this)` asks for his turn. Look at `boing.js`, the smallest.
2. `actors/bullies/<kind>.js`: one function that builds him from boxes and returns how he is posed.
3. A line in each of the three tables above. Practice, portraits and cards pick him up from there.
4. `foe('<kind>', x, y, z)` in a place.

`test/game/hires.test.js` shows how to check that his blow lands when he said it would.

### A new thing on the course

A function in `game/course/things/` that returns `{ x, y, z, tick, hold, target, solid, … }`, only the parts it needs. `hold` is something hands can take, `target` something fists can hit. Its picture is a function in `view/props/`. A line in both tables.

### A new sound, effect or tune

A sound is an entry in a file of `audio/sounds/book/`: how it is made (`TAKES`) and when it is heard (`CUES`). An effect is a function named after its event in `view/fx/answers/`, made from the words in `view/fx/phrases.js`: `star`, `puffs`, `chips`, `ring`. A tune is a file in `audio/music/score/`, in notes.

### A new place

A folder in `modes/` with a `course.js` and one file per part. Each part says two things side by side: the ground, and how the pilot gets over it. `game/course/kit.js` has the words: `solid`, `foe`, `hum`, `bell`, `hook`, `cable`. Add it to `modes/index.js` and it is on the title page. Then the pilot tests tell you whether it can be finished.

Metres and seconds everywhere. x is east, z is south, y is up. How far Pip jumps, and so how wide a gap may be, is at the top of `game/tuning.js`.

### A new part of the world on screen

An object with `{ root, update(stage, t, dt) }` and, if it needs them, `bind`, `event`, `warm`, `frame`, `dispose`. One line in `PARTS`.

## Who reads this from outside

The next characters and levels are built in `studies/`, and they read files from here. Before you rename or change one of these, look there too:

- `core/math.js`, `actors/kit/curves.js` and `actors/kit/feel.js`: nearly every new bully
- `game/course/solids.js`, `game/tuning.js` and `game/hero/`: the new hero, the arena and the goo level
- `game/systems/missiles.js` and `bodies.js`, a few files in `game/foes/` and `actors/bullies/`, and `test/lab.js`

For the whole list, from the root: `grep -rnE "game/(src|test)/" studies --include="*.js" --include="*.mjs" --include="*.cjs" --exclude-dir=dist`

`npm run test:studies` says whether they still find what they need.

## Speed

Aim: at most 190 draw calls and 300,000 triangles in a frame, shadows included. At the bells where we counted, the most was 114 calls and 185,000 triangles, at the start of Bully City. What keeps it there:

- **One paint.** Colour sits in the corners of the shapes, so nearly everything shares a material. There are exceptions. The land also wears a pattern texture, computed in code (`view/land/print.js`), and posters are printed onto the bullies' walls. Marbles, the rope ring, the see-through steel and the city skyline have custom shaders. For the Roblox port the see-through steel and the rope ring need rewriting, and the rest have simpler stand-ins.
- **Few, large batches.** The land and the iron are a handful of draws. Each block in a batch is still left out by itself when the camera or the sun cannot see it.
- **Far things sleep.** Bullies, things and Hums beyond their range are neither calculated nor drawn. A cable asks a box before it asks its own curve.
- **Nothing new in a frame.** Whatever runs every frame writes into objects it already has.
- **No surprises.** `StageView.warm` draws everything once behind the curtain, so nobody's entrance makes the picture catch.
- **`view/pace.js`** lowers the resolution a little when a machine cannot keep up.

## Checks

`npm run check` runs lint, tests and build. The tests that matter most play the game: the pilot finishes Spring Valley from the start and from its bells, the Isles, the City and the Arcade. They need no browser.

`npm run smoke` is the one check in a browser. It opens the built file, goes into every mode and fails on an error, the yellow box or a request to the network. CI runs it after the others and keeps the file. A fault while the game runs is caught in `main.js`: the loop and the sound stop, and the box offers a reload.

If a change moves something in a place, in Pip or in the pilot, the trailer may miss its moments. A test says so, and `npm run cut` finds them again.
