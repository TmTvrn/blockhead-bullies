# The goo works: one full level, played from start to finish

Owner's order: "an awesome full fledged level … take the goo sponge stuff and really flesh that out into an Astro Bot, Nintendo, Mario platformer of the highest degree", with "hidden paths with bosses that are optional to casual players". 

**The owner's design document is here: [game/docs/DESIGN_V3.md](../../game/docs/DESIGN_V3.md). It wins wherever it differs from this plan.** This level is its **Slime Lab**, world 2 of 5. What that means here:
- **The player** climbs foam steps, turns valves and dodges green acid. **The royals** squeeze captive workers in presses; releasing the pressure frees them. The level is a playground first.
- **Every bully can survive.** A punch does damage to the part it strikes. Weapon mounts break off, then he covers his face, peeks and never attacks again; the lock-on lets go and queued blows are cancelled. Faces crack until he bursts. Both open the same gate and pay the same. Survivors, known by their dents, turn up later in the level doing something useful; there is always another way if one is gone.
- **The infrastructure miniboss: Squeezer, guardian of the acid press.** Off the main way, never required. Angle a shield so that his own spray bounces into the press lock. Then the workers are free, the acid site stays offline, channels drain and open low paths. Mark machine, hazard and tank with one shared acid symbol.
- **A second hidden boss, Guzzler,** is an ordinary side boss. Casual players may meet neither.
- **Carrying** takes both hands: he can dodge but not punch. Safe places to set someone down on each route. One cage is already unlocked: sit beside it and wait.
- **PEP** in packs, cans, wrappers and machines as set dressing, heals a little; fresh food is always there too. The ingredients are scuffed in the same spot on every pack. Nobody comments. **Posters:** Queen Bully beaming, "Nothing Goes to Waste!", above the recycling bins, and the identical poster over an intake.
- Fear never powers machinery. Black concentrate only with bosses.
- Count, but do not show, incidents for "Know When to Stop" (page 1).

**Done when:** a new player gets from start to goal with the hero's real moves on a normal computer at 60 frames; nobody can get stuck; every set piece works on the first try and in any order the way allows; both hidden bosses can be found, skipped and beaten; one offline page.

## What is there
- Hero: `studies/hero-v2` (`moves.js` = the original game's own movement and camera, `acting.js`, `sparks.js`). Never change his moves or numbers.
- Playing against bullies: `studies/bullies-v2/main.js` and `arena.js`. Solids and course things: `game/src/game/course/`.
- 39 finished parts and materials: `studies/goo-room/{parts,kit,layout.js}`; the look: `studies/goo-room/reference/picture.jpg`. More surfaces: `studies/materials`.
- **The owner's level pictures** (branch `codex/dec25-concept-library`, `assets/concepts/2026-12-25/worlds/`): 001 zigzag slimeway, 002 toy factory showdown, 003 to 005 spongeworks, 015 factory route, 021 and 022 slimeway, 030 tilting sponge crossing, 031 conveyor course, 110 and 111 spongeworks valley; `details/`: 006 to 020 (valve boss, sponge homes, brass door, roller, treadmill). Look at all of them first. Photoreal toy look as in the goo room.
- New bullies: `studies/crew/cast/` as they are finished (cobra, siphon, squeezer, slinger, guzzler, punchy, boxer). Use saw and bomb until then.

## The one idea: sponge drinks, sponge gives back
Everything in this level is a variation of one toy the player understands with his hands.
- **Dry sponge** is light, springy and high: jump on it and it throws you up. **Soaked sponge** swells, is heavy, sinks and drips. **Punch or land on it** and it is wrung out: slime squirts out where it points, and it shrinks back.
- **Green slime** hurts, but it is also weight, water level and paint: it lifts floats, turns wheels, fills scales. Safe ground is never green. Slime rises and drains only with a clear sign first.
- Teach it alone and safe → twist it → test it with a bully → surprise. One new thing at a time.

## The way through (about 10 to 14 minutes the first time)
1. **The drip.** A quiet ledge, one sponge, one gap. No enemy. The view shows the big tank at the far end: that is the goal.
2. **Stepping sponges.** Each step drinks and sinks. Punching one squirts its neighbor full.
3. **The wringer hall.** Rollers squeeze long sponge mats: ride them, jump off as they are pressed flat. First punchy.
4. **The slime lift.** Soak the counterweight to rise, wring it to come down. Slinger throws sponge blocks from across the hall: his shots are your next platforms.
5. **The breathing room.** The whole floor of slime rises and falls slowly. Walls full of sponge pockets. Cobra on the island in the middle.
6. **The big tank.** Climb it outside while it fills. At the top the valve: one great turn, the whole level drains, and you slide down through everything you climbed, now empty. Goal.

Checkpoints at the start of every part. Fall = back on the last safe ground, one bead lost.

## Hidden paths
Never needed, never announced; the game does not count them at you. Each is hinted at by something that is slightly wrong in the picture: a drip that falls upward, a pipe that bubbles in rhythm, a sponge of another color, a light under a grate. Eight small ones (view, joke, marbles, a freed little one) and two big ones:
- **The drain (off part 3).** A mat that is wrung out a third time opens a grate. Below: a pit, half dry, a warm lamp swinging in the dark. **Guzzler.** He can only be beaten by feeding him the right sponges until he bursts his seams.
- **The old pump room (off part 5).** At lowest slime a round door is visible for four seconds. Behind it: **Squeezer** at the acid press, posing for nobody. Bounce his spray into the press lock with a shield.
They reward with something that changes the level: Guzzler drinks the last climb half empty; with Squeezer's press off, the acid channels stay drained and open low paths. Beating both adds a last gag at the goal.

## How it should feel
- Everything answers a touch: sponges dent and spring back, slime ripples, hanging things swing, screws rattle. Ten little toys that do nothing useful.
- The camera shows the next goal before it is needed. Landing places are readable by shape and shadow.
- Little ones in jars, on belts, hiding: funny first. PG. Nothing explains the story; snack packs and empty bottles lie about as set dressing with no comment.
- One view per part that you would put on a poster.

## Owners (one session, up to six helpers)
Lead: level layout, assembly, play test, speed · 1 sponge and slime (physics and look) · 2 parts 1 and 2 · 3 parts 3 and 4 · 4 parts 5 and 6 · 5 hidden paths and both bosses' fights · 6 light, sound, effects, little ones. Gray boxes and a playable run through all six parts come first, beauty second.
Build the page as one offline file like `bullies-v2/build.mjs`. Include an automatic player that runs the way once, so a broken jump is found at once.
Settings: 1440p down to 720p on a weak machine, reduced motion respected. Report real frame times only from a real machine.
