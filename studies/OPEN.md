# What is still open

Left over from the clean-up of 26 to 29 December 2026. Every fault here was found again by reading the code on 29 December; where something was run, it says so. Nothing was repaired, because the clean-up was not allowed to change how anything looks or plays. Strike out what is done.

## Faults: the bullies (`crew/`)

| Where | What is wrong | What one sees |
|---|---|---|
| `cast/orbiter/acting.js`, in `helps`, after "he can hardly wait" | the line that sets `P.gy` stands behind the comment on the same line, so it never runs | in Helps his guest never jumps |
| `cast/pounder/acting.js`, `once()` | what has been played is forgotten only when the clip changes or the clock goes back; a second round of Helps is neither | sparks at the peg, and the kick they give the key, only in the first round |
| `cast/magnet/acting.js`, `seen` in `tick()` | the same: `age < 0` should clear it, but no hit is ever listed with a negative age | the clink of the finds and the puff out of the crate only in the first round |
| `cast/bubbler/acting.js`, `CUES.strikespit` | without his ring the small bubbles burst after .86 s and at about 2 units, but the rings of the hit still come after 1.3 s at 6.8 units | hit rings in empty air |
| `kit/sway.js`, and the same sum in the `acting.js` of 34 others: `max(dt, 1 / 60)` | the push is divided by at least 1/60 s, also when the picture was shorter | above 60 pictures a second loose parts swing less |
| `kit/sadmouth.js`, `reset()` and `tick()` | a new mouth is noticed by its number of points only; after `reset()` the old outline and its start index count as known. Only pounder calls `reset()` | after his clock was set back he can keep the shape of the mouth before, until the next change of mood |
| `cast/quakehammer/acting.js`, the arm in `apply()`: `/ (2 * D)` and `along / D` | no guard for a head exactly in the shoulder (`D` = 0) while `P.touch` is over .5 | he would vanish (NaN). Possible by the formula; no clip is known that does it |
| several `acting.js`, for example quakehammer (`?? (() => {})`), boxer (`?? shadow`), tuba and die (`?? nod`) | an unknown `extra.act` gives no error | a wrong name plays another clip or a standing pose. Only `tools/check.mjs` warns, and only for clips in his REEL |
| `far/lists/walker.js` | out of date: it says 4 meshes of his own, today he has 3. `node studies/crew/far/lists.mjs walker --check` says so; the other seven lists fit. A freshly made list fits under node; whether it also does in a browser was not tried | nothing wrong to see, but his far version is worked out while the page loads |

## Faults: the level (`goo-level/`)

| Where | What is wrong | What one sees |
|---|---|---|
| `view/page/hands.js`, `readPad()` | the gamepad is read only from `steer()`, and `view/main.js` calls that only while the game runs | a gamepad opens the menu but cannot close it, nor start the game |
| `parts/drain/duck-play.js` | `hit()` runs on the options, not on the target that was given `duck` | the duck squeaks, but never wobbles and never gives her three beads |
| `parts/p3/play.js`, `upperBelt()` | `gate()` does not enter itself in the belt's `rollers`, as `roller()` does | the sponge of the upper belt stays thick under both gate wringers, and nothing drips there |
| `view/people/group.js`, `tick()` | the early `return` for a bully within 14 m also skips `carry()`, the sparks, the calls and the party | while he stands still near a bully one step in about 2.2 s is lost, also for the little one's time on his head. Hardly visible |
| `parts/drain/play.js`, `pitRoom()` | Guzzler's pit has walls but no roof, and it lies under the main way of parts 3 and 4 | who falls off there lands in the boss's room with the grate still shut |
| `sim/saving.js`, `foes/guzzler.js`, `foes/squeezer.js` | the flags of beaten bosses are saved, but nobody reads them when the bosses are made; moat, acid and workers hang on events that do not come again | after a reload both bosses are awake again, while the map shows them as beaten |
| `view/main.js` | nothing answers a lost graphics context; the baked paint is not made again (the showroom reloads its page) | bullies and hero black after the graphics card let go. From reading, not tried |

What the critics found beyond that: [reviews/round-3.md](goo-level/reviews/round-3.md) (old paths).

## Waiting for the owner

- **One common loader for level, arena and showroom?** `crew/kit/stage.js` is made for it, but only its bench and its test use it. Today there are four ways: that one, `arena/load.js`, `bench/showroom.js`, `goo-level/view/people/crew.js`. In the level, dents and distant bullies would look a little different, so there will be pictures of before and after first.
- **Do the goo room and the winding road go on?** If not, `BOARD.md` and the command `wait` in `goo-room/tool.mjs` can go.
- **Does "no look may depend on a custom shader" (Roblox) still hold?** Hero and bullies depend on their own shaders.
- The remaining questions stand in [HANDOFF.md](../HANDOFF.md).

## Wishes, no faults

- **Fifty of everything:** every `acting.js` still has its own `apply`, its own fade between clips and its own search for jumps in time. A repair there has to be made again and again.
- **Numbers that must agree by hand:** the seconds of a clip in REEL, in the pose and in the list of its effects; the places of the stumps in `model.js`; `arena/reach.json`, which goes out of date without a word (`arena/play.mjs --reach` makes it anew).
- **Second brain:** `bench/fight-mode.js` runs a fight beside `arena/` and casts rays at all meshes to find open mounts.
- **Position kept more than once** in `arena/fighter.js` (`x`/`z` and `rx`/`rz`). Joining them may change fights.
- **Work-arounds:** `arena/load.js` finds gray blocks by guessing at their color; `kit/broken.js` puts a setter on `userData.off` to notice that a tool is gone; `noise/ear.js` and `bench/showroom.js` both replace `fx.emit`, so their order matters; the field `soot` of a blow means the length of a tear in the new look.
- **Two skins:** the baker is shared (`shared/bake/`), but `material.js` and `metal.js` exist for the hero and for the bullies. Shaders are patched by replacing text, which can break silently with a new three.js.
- **`makeModel()` runs again for every twin.** The geometry of a kind could be kept.
- **How single bullies look:** the wishes in [family-2.md](crew/reviews/family-2.md).

## Large functions

Lines of one function, 29 December. Longest first; the royals and the archive left out.

- **`makeActing` in `crew/cast/`:** still one closure per bully, 19 of 53 over 1,500 lines (drum, bubbler, gravitydrop, marbler, thunderloop, sweeper, roller, hopper, cindertop, beetle, steamjaw, clawpod, magnet, quakehammer, springsurge, lizard, punchy, pounder, slinger). Some are being split; count again before you start.
- **Shared and pages:** `noise/bake.js` bakery 1,185 · `hero-v2/acting.js` makeActing 1,121 · `bench/showroom.js` start 1,047 · `bullies-v2/saw/acting.js` 937 · `noise/ear.js` makeNoise 890 · `bullies-v2/bomb/model.js` 811 · `bullies-v2/bomb/acting.js` 792 · `bullies-v2/main.js` start 716 · `kit/stage.js` makeStage 693 · `bullies-v2/walker/acting.js` 647 · `tools/facts.mjs` measure 635.
