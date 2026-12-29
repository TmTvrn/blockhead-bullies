# What is still open

Left over from the clean-up of 26 to 29 December 2026. Every fault here was found again by reading the code on 29 December; where something was run, it says so. The clean-up repaired nothing, because it was not allowed to change how anything looks or plays; the faults that needed no decision were repaired after it, and their lines are gone. Strike out what is done.

## Faults: the bullies (`crew/`)

| Where | What is wrong | What one sees |
|---|---|---|
| most `acting.js`: `?? nod`, `?? (() => {})`, a list of acts, or `? :` that ends in `strut` | an unknown `extra.act` gives no error. `kit/acts.js` says it once on the console, but only boxer die lizard marbler quakehammer roller steamjaw thunderloop tuba use it. Before squeezer gets it he needs `pose: flex`: the level asks him for `pose` on purpose | a wrong name plays another clip or a standing pose. Only `tools/check.mjs` warns, and only for clips in his REEL |
| `kit/sway.js`, `pace()`, and several `acting.js`: `x *= 0.8`, `mix(a, b, 0.35)` in every picture | the share is taken per picture, not per second | above 60 pictures a second such things settle faster, below it slower |
| loose parts at 144 pictures a second, measured in all clips | 17 of 488 springs still swing over 15 % more or less than at 60: guzzler, piledriver and squeezer (Disarmed), magma, drum, skate (walking), slinger (Knocked out), lizard (Gasp), and small ones of digger potter steamjaw bubbler. Cause not looked for | a little more or less swing on a fast screen |
| `cast/hopper/`, Kick!, wind | `tools/check.mjs`: one bad number (NaN) leaves his key wrong for good | nothing, as long as nobody passes a bad number |

## Faults: the level (`goo-level/`)

| Where | What is wrong | What one sees |
|---|---|---|
| `parts/drain/play.js`, `pitRoom()` | Guzzler's pit has walls but no roof, and it lies under the main way of parts 3 and 4. Nobody is trapped any more: the bubble opens the grate from below. A roof would be seen, so the owner decides | who falls off there lands in the boss's room |

What the critics found beyond that: [reviews/round-3.md](goo-level/reviews/round-3.md) (old paths).

## Waiting for the owner

- **One common loader for level, arena and showroom?** `crew/kit/stage.js` is made for it, but only its bench and its test use it. Today there are four ways: that one, `arena/load.js`, `bench/showroom.js`, `goo-level/view/people/crew.js`. In the level, dents and distant bullies would look a little different, so there will be pictures of before and after first.
- **Do the goo room and the winding road go on?** If not, `BOARD.md` and the command `wait` in `goo-room/tool.mjs` can go.
- **Does "no look may depend on a custom shader" (Roblox) still hold?** Hero and bullies depend on their own shaders.
- The remaining questions stand in [HANDOFF.md](../HANDOFF.md).

## Wishes, no faults

- **Fifty of everything:** every `acting.js` still has its own `apply`, its own fade between clips and its own search for jumps in time. A repair there has to be made again and again.
- **Numbers that must agree by hand:** the seconds of a clip in REEL, in the pose and in the list of its effects; the places of the stumps in `model.js`; `arena/reach.json`, which goes out of date without a word. `arena/play.mjs --reach` makes it anew, but on 29 December that gave 1 m for bubbler's Pop pop pop and springsurge's Blow-out. That is nearer than they can come, so they stood still for ever, and the old file was kept.
- **Second brain:** `bench/fight-mode.js` runs a fight beside `arena/` and casts rays at all meshes to find open mounts.
- **Position kept more than once** in `arena/fighter.js` (`x`/`z` and `rx`/`rz`). Joining them may change fights.
- **Work-arounds:** `arena/load.js` finds gray blocks by guessing at their color; `kit/broken.js` puts a setter on `userData.off` to notice that a tool is gone; `noise/ear.js` and `bench/showroom.js` both replace `fx.emit`, so their order matters; the field `soot` of a blow means the length of a tear in the new look.
- **Two skins:** the baker is shared (`shared/bake/`), but `material.js` and `metal.js` exist for the hero and for the bullies. Shaders are patched by replacing text, which can break silently with a new three.js.
- **`makeModel()` runs again for every twin.** The geometry of a kind could be kept.
- **How single bullies look:** the wishes in [family-2.md](crew/reviews/family-2.md).

## Large functions

Lines of one function, counted anew on 29 December after the split. Longest first; the royals and the archive left out.

- **`makeActing` in `crew/cast/`:** 17 of 53 are split into files. 36 are still one closure per bully, 2 of them over 1,500 lines: punchy 1,639 · slinger 1,513 · jugglers 1,480 · dredger 1,472 · boxer 1,466 · siphon 1,432 · magma 1,351 · guzzler 1,349 · cobra 1,346 · squeezer 1,341 · pincers 1,254 · orbiter 1,230 · tuba 1,215 · die 1,214. The other 22 have 624 to 1,198.
- **`makeModel` in `crew/cast/`:** one function per bully: marbler 1,196 · beetle 1,138 · drum 1,129 · squeezer 981 · pounder 927 · roller 927 · cindertop 845 · steamjaw 831. The others have under 800.
- **Shared and pages:** `noise/bake.js` bakery 1,185 · `hero-v2/acting.js` makeActing 1,119 · `bench/showroom.js` start 1,047 · `bullies-v2/saw/acting.js` 937 · `noise/ear.js` makeNoise 890 · `bullies-v2/bomb/model.js` 811 · `bullies-v2/bomb/acting.js` 792 · `bullies-v2/main.js` start 716 · `bullies-v2/walker/acting.js` 647 · `tools/facts.mjs` measure 635.
