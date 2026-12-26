# The crew: fifty new bullies

Owner's order: take about 50 of the strongest ideas from the concept images, **fix what does not work**, refine them to the design rules of our three bullies (saw, bomb, walker), and **animate them all with fresh stuff, even further than we took the three**. Quality bar: `game/docs/CHARACTERS.md`. Read it first, all of it.

## The design rules (what makes one of ours)
1. **One threat, one body part.** From 20 metres you see one weapon and know what it does. If the concept has two, keep the better one.
2. **The face is the bully.** Yellow square plate, black cut eyes and zigzag mouth (`kit/face.js` of bullies-v2), 25 to 45 % of the body's width, turned at the hero, never covered. Machines in the concepts have tiny faces low on a housing: make the face big and give it the body.
3. **He can move and act.** Every machine gets legs, wheels, treads, a spring or a belly to crawl on. No scenery with a face.
4. **Red body, blue limbs, yellow face, brass fittings, steel working edges.** Black only for soles and cut-outs. **Tires and treads are BLUE rubber, never black** (owner's wish). One bright content color at most (slime, lava, crystal).
5. **Chunky cast metal:** big plain shapes, crisp narrow bevels, thick walls, real screws, real hinge at every joint. Remove concept clutter: every pipe has two ends and a job.
6. **Own toy world:** no household objects, letters, brand signs, hazard text, skulls, snowflake icons or Earth animals as such (a machine built like a snake is fine).
7. **Black goo belongs to the bosses.** Slime here is green.
8. The weapon can be broken off or turned against him: say how (`tool` below).
9. Compact: 4 to 9 units tall (1 unit = .43 m, hero 4). Fits a round floor of 3.4 m radius with everything stretched out unless the brief says giant.

## Files
You own `cast/<name>/` only: `model.js`, `acting.js`, optional `marks.js` and more. Import from `../../../bullies-v2/{rig,kit/solid,kit/hardware,kit/face,skin/marks}.js`, `../../kit/stuff.js` (glass, liquid, lava, crystal, sponge, blue rubber, tires, treads, coils, cables, streams: read its head comment) and `../../../../game/src/...`. Contracts are those of `../bullies-v2/PLAN.md` (nodes, parts, kinds, acting state) and `../bullies-v2/fx/README.md` (sockets, `me.live`, `me.fx.emit`). Best examples to learn from: `../bullies-v2/bomb/model.js` and `bomb/acting.js`. Never edit files outside your folder; no git commands. If something shared is broken or missing, work around it and report it.
Finished meshes with a material of their own go in as `{ node, mesh, name }`. Set `clock.value = state.time` in `pose()`.

`model.js` exports `makeModel()`. `acting.js` exports `makeActing(me)` → `{ pose(state), tick(dt, camera) }` and also:
```js
export const CARD = { name: 'Punchy', line: 'one sentence: who he is', weapon: 'what he does', tool: 'how you disarm or outwit him', size: [halfWidth, height, far] }; // metres; far = camera distance that shows him at his widest move
export const REEL = { 'Punch!': [['notice', .42], ['wind', .9], ['strike', .6], ['recover', 1.2]], 'Walk': [['idle', 2.4, { move: 1 }]], ... };   // the format of ../bullies-v2/reel.js. FIRST clip = his main attack
```
Every bully plays: main attack · second attack or trick · Walk (or roll, crawl) · Fidget (two idle gags of 2 to 3 s inside one ~8 s clip, `{ calm: true }`) · Laugh · Gasp or Panic · Punched (`ouch`, state.flash = 1 falling) · Dizzy (`stun`) · Disarmed (`act`, `extra.act: 'disarmed'`: the weapon comes off or fails, he notices, reacts) · Knocked out (`die`).

## Further than the three: what "fresh" means
- The main attack has at least **four beats** (tell, load, hang, release, aftermath) and one surprise that is his alone.
- **The mechanism really works:** a rod turns a crank turns a wheel; the liquid tilts and drains as it is spent; the cable gets shorter on the drum. Linked parts are solved, not faked.
- **Content reacts:** slosh on springs, load swings, coils ring.
- Squash and stretch through joints (springs, pistons, sliding plates), never by scaling metal by more than 6 %.
- His laugh, fear and knock-out come from his mechanism. No two of the crew share a gag.
- Springs on everything loose, planted feet, treads and wheels turn exactly as far as he moves. When `move` is 1 and he stands in place on the bench, take his own walking speed.

## Budget
25k triangles (giants 40k), under 45 draws. Baking one sheet per bully is done by `rig.js`. At most three meshes with glass or liquid.

## Checking (you are one of six on 4 cores with software graphics)
`node build.mjs <name>`, then `ROUGH=1 node views.cjs <name> <out.png> 480 480 "go.set({yaw:.6,far:7,y:1})" ...`: quick, plain paint. For acting: `"go.act({phase:'wind',p:.5});go.run(.3)"`; strips of 6 to 9 frames per clip. Final paint: `SIZE=1024` without ROUGH, 2 views at most. One browser at a time, each command under a minute, pictures to `/tmp/claude-0/s/031349650890/scratchpad/crew/<name>/`. LOOK at every picture beside the concept. Three rounds at least: shape, motion, finish. Check from behind too.
**Done when:** he reads at 120 pixels; face big and clear; nothing floats, gaps or cuts in where it shows, through every clip; feet stand still; all clips play without page errors at any time order; baked picture looks like a brother of saw, bomb and walker.

## Report (at most 15 lines per bully)
What you changed from the concept and why, the surprise, triangles and draws, pictures, what is unsure.
