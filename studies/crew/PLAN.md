# The crew: fifty new bullies

Owner's order: take about 50 of the strongest ideas from the concept images, **fix what does not work**, refine them to the design rules of our three bullies (saw, bomb, walker), and **animate them all with fresh stuff, even further than we took the three**. Quality bar: `game/docs/CHARACTERS.md`. Read it first, all of it.

## The design rules (what makes one of ours)
1. **One threat, one body part.** From 20 metres you see one weapon and know what it does. If the concept has two, keep the better one.
2. **The face is the bully.** Yellow square plate, black cut eyes and zigzag mouth (`kit/face.js` of bullies-v2), 25 to 45 % of the body's width, turned at the hero, never covered. Machines in the concepts have tiny faces low on a housing: make the face big and give it the body.
3. **He can move and act.** Every machine gets legs, wheels, treads, a spring or a belly to crawl on. No scenery with a face.
4. **Red body, blue limbs, yellow face, brass fittings, steel working edges.** Black only for soles and cut-outs. **Tires and treads are BLUE rubber, never black** (owner's wish). One bright content color at most (slime, lava, crystal).
5. **Chunky cast metal:** big plain shapes, crisp narrow bevels, thick walls, real screws, real hinge at every joint. Remove concept clutter: every pipe has two ends and a job.
6. **Own toy world:** no household objects, letters, brand signs, hazard text, skulls, snowflake icons or Earth animals as such (a machine built like a snake is fine).
7. **Black goo belongs to the bosses.** Slime here is green acid.
8. The weapon can be broken off or turned against him: say how (`tool` below).
9. Compact: 4 to 9 units tall (1 unit = .43 m, hero 4). Fits a round floor of 3.4 m radius with everything stretched out unless the brief says giant.

## The references are ideas, not blueprints
Owner, December 26: "many of those new design references need refinement to properly follow correct bully design language." Take the **idea and the gag** from the concept. Take the **design** from the approved three ([reference/the-three.jpg](reference/the-three.jpg), `assets/requests/bully-sheets/v1/*.png` on branch `art/bully-sheets-v1`, `game/docs/characters/bullies.jpg`). Never copy a concept's proportions, glow or clutter. If a mechanism and the language disagree, change the mechanism.

**The test, answer every line with yes before you paint:**
1. Cover the weapon with your thumb: is what is left still clearly a blockhead, one chunky head-body with a big square face?
2. Is the face the first thing you see at 120 pixels, on ONE body? (No second face, no tiny face on a big machine.)
3. Can you name the outline in two or three simple shapes? Few, big, thick parts; nothing thin, spindly or repeated without need.
4. Is it mostly red, with blue limbs, one yellow face and brass only at joints and fittings? Not half gold, not mostly glass.
5. Is there at most one see-through part and one bright content color, and does it work without glow, sparks and mist around it?
6. Does he stand on limbs of his own and have a front, a posture and a temper when he does nothing at all?
7. Would he look right in a photo between saw, bomb and walker: same screws, same bevels, same plate thickness, same amount of wear?

**Remove on sight:** gauges, extra hoses, railings, hazard stripes, lamps, horns and spikes as decoration, ornaments and scrolls, logos, brand-like symbols, flames as decoration, stacked tanks, black tires.

## Every bully can survive (owner's design, `game/docs/DESIGN_V3.md`, page 1: read it)
**Break the tool, not the toy.** Punches on the face crack the body until he bursts into toy parts. Punches on the weapon's mount take the weapon off, then he surrenders and never attacks again. So every bully needs:
- **A mount you can see and aim at:** a clear joint, latch or pin that holds the weapon, reachable from the side in at least one moment of his attack. Export its place: `makeModel()` returns `mounts: [{ node, at: [x, y, z], r }]` (rig units) and `core: { node, at, r }` for the face. `tool` names the joint, or a list of joints, that falls when it is not `node` itself. Never one that carries the face.
- **The mount can be hit.** A fist comes from the front, the corners or the sides, y .8 to 5 (hero of 4 units, with a jump). Every mount is open to it at least 30 % of the time in the fight, or once for 1.5 s without a break after his main attack: he kneels, lies, is stuck. `node studies/crew/tools/fights.cjs <name>` measures it and prints "hard to reach" for whoever fails.
- **Nothing comes out of a tool that is gone.** kit/burst.js silences effects and `me.live` on its joint and sets `userData.off`. What the acting draws itself (balls, bolts, ribbons, lamps) it leaves out by asking that; a joint that belongs to a tool without hanging on it gets `userData.follows = 'bladeL'`.
- **`Disarmed`** in two beats where he has two tools: he tries to look tough with what is left, then it goes too. The weapon really leaves its joint and lies on the floor.
- **`Surrender`** (`act`, `extra.act: 'surrender'`, 4 s): he covers his face. No hands? Then with what he has: a tread, a hood, a lid, his own tail. The player steps back: he **peeks**, sees nobody is hitting him, slowly lowers the cover. The most important animation he has. Small, honest, not a joke. The same flinch in everybody, done with a different body.
- **`Helps`** (`act`, `extra.act: 'helps'`, a loop of about 4 s): the same dented bully later, using the same tool or what is left of him for something kind. Say in `CARD.helps` what it is. (Saw cuts boards. Bonk braces his spring as a launch pad. Walker's empty saddle carries animals.)
- **`Knocked out`** (`die`): cracks, then a burst into toy parts, never sad gore.
Posters may show Queen Bully's motto "Nothing Goes to Waste!"; bullies themselves carry no text.

## Files
You own `cast/<name>/` only: `model.js`, `acting.js`, optional `marks.js` and more. Look into [kit/README.md](kit/README.md) before you write a helper: springs, two-bone reach, throws and worn edges are there. Import from `../../../bullies-v2/{rig,kit/solid,kit/hardware,kit/face,skin/marks}.js`, `../../kit/stuff.js` (glass, liquid, lava, crystal, sponge, blue rubber, tires, treads, coils, cables, streams: read its head comment) and `../../../../game/src/...`. Contracts are those of `../bullies-v2/PLAN.md` (nodes, parts, kinds, acting state) and `../bullies-v2/fx/README.md` (sockets, `me.live`, `me.fx.emit`). Best examples to learn from: `../bullies-v2/bomb/model.js` and `bomb/acting.js`. Never edit files outside your folder; no git commands. If something shared is broken or missing, work around it and report it.
Finished meshes with a material of their own go in as `{ node, mesh, name }`. Set `clock.value = state.time` in `pose()`.

`model.js` exports `makeModel()`. `acting.js` exports `makeActing(me)` → `{ pose(state), tick(dt, camera) }` and also:
```js
export const CARD = { name: 'Punchy', line: 'one sentence: who he is', weapon: 'what he does', tool: 'how you disarm or outwit him', helps: 'what he does with it afterwards', size: [halfWidth, height, far] }; // metres; far = camera distance that shows him at his widest move
export const REEL = { 'Punch!': [['notice', .42], ['wind', .9], ['strike', .6], ['recover', 1.2]], 'Walk': [['idle', 2.4, { move: 1 }]], ... };   // the format of ../bullies-v2/reel.js. FIRST clip = his main attack
```
Every bully plays: main attack · second attack or trick · Walk (or roll, crawl) · Fidget (two idle gags of 2 to 3 s inside one ~8 s clip, `{ calm: true }`) · Laugh · Gasp or Panic · Punched (`ouch`, state.flash = 1 falling) · Dizzy (`stun`) · Disarmed (`act`, `extra.act: 'disarmed'`: the weapon comes off or fails, he notices, reacts) · Surrender · Helps · Knocked out (`die`).

## Further than the three: what "fresh" means
- The main attack has at least **four beats** (tell, load, hang, release, aftermath) and one surprise that is his alone.
- **The mechanism really works:** a rod turns a crank turns a wheel; the liquid tilts and drains as it is spent; the cable gets shorter on the drum. Linked parts are solved, not faked.
- **Content reacts:** slosh on springs, load swings, coils ring.
- Squash and stretch through joints (springs, pistons, sliding plates), never by scaling metal by more than 6 %.
- His laugh, fear and knock-out come from his mechanism. No two of the crew share a gag.
- Springs on everything loose, planted feet, treads and wheels turn exactly as far as he moves. When `move` is 1 and he stands in place on the bench, take his own walking speed.

## Motion rules (from the first motion review, `reviews/motion.md`)
Stills do not show these. Film every clip with `tools/film.cjs` and step through it before you report.
- **A hold is right, a freeze is not.** In Surrender and other holds he shivers in short bouts (9 to 11 per second, 1 to 1.5 degrees, the hiding part .04 s later), holds his breath between them, and loose parts rattle along.
- **No picture lasts longer than .25 s without something loose moving,** and a wind-up grows until it goes off. Look first where he should be hit or feared: dizzy, full wind-up, just before the burst.
  - Find them: `node studies/crew/tools/still.mjs <name...|all> [table.md]` lists every span over .25 s in which nothing on him moves (`*` = only the face changes); the last full run is `reviews/still.md`. Run it with `tools/check.mjs` before you report.
  - A span over .5 s needs a reason (he judges, he holds his breath), and then something small still lives in it: a rattle, a drip, a peek. Best is one small joke of his trade, never sway to fill time.
- **Work needs contact:** the hand is on the thing, and the thing answers within .05 s.
- **Hold the joke.** The picture that explains the gag (full reach, "oh no", stuck) stays .16 to .3 s before the next thing starts.
- **Cause before result.** Flash, then smoke, lava or ball within .05 s; the lid opens before anything comes out; nothing passes through a closed wall.
- **Every shot and landing kicks the whole body**, like the walker's rockets: back in .04 s, home in .15 s, a foot that gives way.
- **One line of force.** A fall grows out of the push; he never stands upright again in between.
- **Give the surprise a tell**, about .3 s in which something trembles or he goes quiet.
- **His own body does the work.** In attacks and in Helps, hands or head visibly move the thing, with an effort and a result. No still life, nothing that flies into place by itself.
- **No gag twice in the same shape or length.** Short, then deep.
- **Clips end finished:** nobody mid-gesture, and after Knocked out every piece lies on the floor. Look one second past the end.

## Wear (model: `cast/pincers`; best example of the table: `cast/dredger/marks.js`)
- **Ask what he does for a living:** broad bare edges where he rubs, hits and gets hit; a chipped line elsewhere; few specks on flat sides; one or two honest dents. On the yellow plate at most a scratch and a chipped rim, eyes and mouth untouched.
- **`RUB` in `marks.js`** says how bare the edges of a part are, by part name: a number or `(x, y, z, node) => number` in the part's own space. Over 1 = broad bare metal (1.14 is much), .98 = well worn, .9 = a chipped line, .8 = nearly whole. `rub` comes from `kit/rub.js`: `export const rub = (parts) => wear(parts, RUB)`.
- **Order in `model.js`:** `const scars = marks(nodes, parts); rub(parts);` and then `marks: scars`. `wearOf` finds a corner only where the edge is over .9, so whoever scales first gets hardly any worn corners.
- **Round and many-sided parts** (sleeves, wheels, drums) stay out of `wearOf` and at .92 or less, or they go blotchy. A fold without an edge band stays clean whatever `RUB` says: put `chip` marks along it.
- **`knock` is three round spots** (a, b and the middle, or a third point), not a line, and shows only on edges. Look at the sheet after every change: `amount` .3 to .55 is enough.

## Budget
25k triangles (giants 40k), under 45 draws. Baking one sheet per bully is done by `rig.js`. At most three meshes with glass or liquid.

## Checking (you are one of six on 4 cores with software graphics)
`node build.mjs <name>`, then `ROUGH=1 node tools/views.cjs <name> <out.png> 480 480 "go.set({yaw:.6,far:7,y:1})" ...`: quick, plain paint. For acting: `"go.act({phase:'wind',p:.5});go.run(.3)"`; strips of 6 to 9 frames per clip. Final paint: `SIZE=1024` without ROUGH, 2 views at most. One browser at a time, each command under a minute, pictures to a temporary folder outside the repository. LOOK at every picture beside the concept. Three rounds at least: shape, motion, finish. Check from behind too.
**Done when:** he reads at 120 pixels; face big and clear; nothing floats, gaps or cuts in where it shows, through every clip; feet stand still; all clips play without page errors at any time order; baked picture looks like a brother of saw, bomb and walker.

## Report (at most 15 lines per bully)
What you changed from the concept and why, the surprise, triangles and draws, pictures, what is unsure.
