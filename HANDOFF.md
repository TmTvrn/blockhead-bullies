# BLOCKHEAD BULLIES · Art and combat handoff

Read [Spring Valley](game/docs/SPRING_VALLEY.md) first. It is the current direction, playable from start to finish. The [roster](ROSTER.md) lists who is in it, with the original character review underneath. The wave catalogs and contact sheets preserve earlier explorations, including retired characters.

## Start here: the state on 29 December 2026

The work on the new look is in `studies/`, on the branch `main`. The talk between the sessions is in [issue 17](https://github.com/TmTvrn/blockhead-bullies/issues/17). The owner's order: **first the clean-up of the whole code, then performance**, mainly from first principles and with few tests. The first is done; of the second two rounds are done, and what is left needs a real graphics card. Nothing may look, move, sound or play differently through either. No new bullies or level features meanwhile.

**There:** the hero (`studies/hero-v2`), 53 bullies (`studies/crew/cast`, facts in [CREW.md](studies/crew/CREW.md)), a playable level, the Slime Lab (`studies/goo-level`), and a test arena in which 13 of the 53 are tuned (`studies/crew/arena`). The design is [DESIGN_V3.md](game/docs/DESIGN_V3.md).

**Clean-up:** done. Where everything lives is in [studies/README.md](studies/README.md), what the bullies share in [studies/crew/kit/README.md](studies/crew/kit/README.md). Faults found on the way, wishes and the last large functions are in [studies/OPEN.md](studies/OPEN.md).

**The level:** its map is [studies/goo-level/README.md](studies/goo-level/README.md), its 72 open findings are in [reviews/round-3.md](studies/goo-level/reviews/round-3.md) (old paths). Sessions 1 and 2 have ended; whoever goes on claims a lane in issue 17. The owner's Slime Lab page shows cf83d2d, the level before its clean-up.

**Performance, now:** (29 December, counted without bullies, medium quality) the level draws 199k to 482k triangles at the 18 test places, shadow included. The level loads in about 22 s in software drawing, most of it painting that a graphics card does; with drawing off about 10 to 12 s. A bully of lane B costs .036 ms a frame standing and .045 ms attacking (median). **Nothing was measured on a real graphics card.** The next step is ten minutes on the owner's MacBook: the console prints `ready {...}`, then read `go.info`. Known leftovers: `pose()` and `tick()` of a bully each place the whole body, `makeModel()` runs again for every twin, no page uses the far bullies of `crew/far/` yet (waits for one common loader, the owner's decision).

**Made but not switched on:** the shut and open sign on the mounts (`crew/kit/open.js`, not in the arena), the loader `crew/kit/stage.js` (not in arena or level), the moment of change (`crew/kit/change.js`, only domino, bomb, walker).

**Known faults:** in [studies/OPEN.md](studies/OPEN.md), each with its file and what one sees. They are to be mended apart from the clean-up and the speed work.

**Waiting for the owner's word:** the torn metal as damage, little ones bringing back what a bully lost, how the bullies sound, how the Slime Lab runs on the MacBook, whether level, arena and showroom may load bullies through one common loader, whether the GPT parts of the goo room and the winding road go on, whether "no look may depend on a custom shader" (Roblox) still holds. `car-canyon` rests until the owner says more.

**Never checked:** a real graphics chip, a real phone, the sound by ear.

## Where things stand

- **Done and playable:** Spring Valley from start to boss, Crash Isles, Bully City, Arcade, Practice, a trailer that plays itself and a full run to watch.
- **Done: the screens.** [Design](game/docs/DESIGN.md) says how menus, HUD and cards are laid out, for every shape of window. Tests hold it.
- **Open: the material of the world.** The owner finds that paper, dots and comic graphics bleed too much into the world. They stay in menus and in the entrances of the villains, where they are liked, and leave the world. The favourite so far is soft clay: soft is a friend, corners are a bully. There is a [look test](studies/archive/clay-valley/README.md), and no go-ahead yet to rebuild the valley with it. **Ask before starting.**
- **New direction: a toy world.** Hard, photoreal toy materials, no paper in the menus either. Notes in [Toy world](game/docs/TOY_WORLD.md). It is newer than the clay idea and what is called settled below, and the rebuild has no go-ahead yet.
- **Studies of the toy world.** The four approved pictures are rebuilt as playable scenes: [valley](studies/archive/valley/README.md), [slime lab](studies/archive/lab/README.md), [car canyon](studies/archive/canyon/README.md), [magnet fortress](studies/archive/fortress/README.md). [All four next to their pictures](studies/archive/overview.jpg). How to match a picture, step by step: [pipeline](studies/PIPELINE.md). Next: give the hero one body for picture and play (now special parts stand in for him in the opening view), then materials from [one sheet](assets/requests/toy-sheet/HANDOFF-LOCAL.md).
- **Set aside:** six approved Wave 5 characters, in [TODO.md](TODO.md).
- **For testers:** CI keeps the built file of every push for 30 days ([how to get it](game/README.md#for-testers)). The title page shows which build it is. `npm run smoke` opens it in a headless browser; it does not judge the picture.
- **Not checked yet:** a real phone, a real gamepad, frame rates on real machines, the sound by ear.
- **Planned: Roblox.** Keep the triangle count down, and let no look depend on a custom shader.

- **Settled: the bullies.** One palette and one face style in every world.
- **Settled: the shapes of the world.** Round, ringed and alive, and the bullies' straight iron cuts into it. No purple. Its material is open, see above.
- **Settled for the game as it is now: Pip.** His replacement is chosen in [Toy world](game/docs/TOY_WORLD.md). Round like the good ones, one edge like nobody else. Black, white and hot pink belong to him alone. The floating hands stay.
- **Settled: the format.** A 3D platform brawler, camera behind and above, one crafted stage at a time.
- **Rule for colour.** Three families that never mix: the valley, the bullies, Pip. `game/src/core/palette.js` holds them and a test holds the gaps between them.
- **Rule for design.** Round is home, straight is theirs, pink helps.
- **Rule for music.** Modes, and never C major.
- **Rule for villains.** Light-hearted. Nobody gets hurt for real.
- **Next.** Put it in front of people, on a phone and with the sound on. Watch where they stop and what they miss. Then the Roblox port: most of the look is colour on shapes and should travel. The land has a computed pattern texture, and marbles, the rope ring, the see-through steel and the city skyline use custom shaders. The see-through steel and the rope ring need rewriting there, and the rest have simpler stand-ins.

The sections below are the original art bible. They still describe the bullies. The player, camera, environment and format questions in them have since been answered above. King Bully used to be called the Vertex Bruiser.

---

## 1. Original direction

- **Shape and color.** Start with massive, flat-shaded, untextured geometric forms. Use primary red, cobalt blue, bright yellow and crisp black. Keep the 1993 arcade economy of shapes even when a character has moving parts.
- **Expression.** Start with a square yellow head and a simple black face. Vary the acting. The Dasher has a sly grin, the Rocket Salvo Walker laughs, and the Grapple Hook Yanker lifts one brow. The review also favored integrated yellow face panels. Compare these against the cube before making a new exception. A working jaw can do the acting for the Chomper.
- **Silhouette.** Let the largest feature explain what the enemy does. Use the [Bell Wizard](assets/wave2/primary_bell_wizard.jpg) for simplicity and the [Four-Legged Walker on the right](assets/wave3/contrast_squad_battle.jpg) for articulated designs. Test the pose at actual gameplay size.
- **Attack pattern.** Follow the [Vertex Bruiser](assets/reference/IMG_0416.jpeg) from *Esper Elfy Save Sparky*. Hex Hook opens with a jab and commits to a wider hook before the sneer. Top Spin pivots on the pyramid and ends in a helpless topple. Unfold flattens the body into a sliding net and then folds it upright. Each attack needs a recognizable preparation, a committed direction or area, a fair dodge and a visible opening afterward.
- **Rank experiments.** The [Frost Shard Wraith](assets/wave1/frost_shard_wraith.jpg) and [Crown Obelisk Boss](assets/wave1/crown_obelisk_boss.jpg) are studies for stronger enemies. Test palette and geometry changes separately. Neither is a final style rule.
- **Open at the time.** Player costume, camera, environment and game format. Treat the Wave 4 room template below as a contrast study only. Its violet rooms are what Spring Valley moved away from.

---

## 2. Master Prompt Templates

### A. Enemy Character Sheet (`1:1`, neutral `#808080` gray studio)
> Attach `assets/reference/IMG_0416.jpeg` on ~50% of runs to keep proportions anchored, and omit it on the other ~50% to encourage fresh silhouettes.

```text
Low-poly 3D game character model render of a single original made-up enemy creature that resembles no real animal, no human and no existing character[, matching the exact 1993 arcade flat-shaded untextured geometric style and restrained primary red, cobalt blue, bright yellow, and black color palette of the reference image]. Style: 1993 arcade flat-shaded polygons, no textures at all, hard-edged facets, bold flat primary colours, extremely low polygon count, massive oversized chunky blocky shapes. <ARCHETYPE AND ATTACK WINDUP>. <YELLOW CUBE HEAD OR INTEGRATED YELLOW FACE PANEL, WITH A SPECIFIC FUNNY BLACK GEOMETRIC EXPRESSION>. Mood: <ACTION/TELEGRAPH POSE>. The creature is centred and floating, entirely in frame, occupying only the central 70% of the image with empty gray on all four sides. Plain flat neutral gray background (#808080), no ground plane, no base, no cast shadow. Even studio lighting from the front and both sides. Camera: three-quarter view from the front right, positioned 30 degrees above and looking down at the creature. No text, no logos, no interface elements, no other objects. Square 1:1 image.
```

### B. Historical Small-Room Combat Shot (`16:9`, FPS or TPS)
> Attach 1–2 enemy renders from `assets/wave3/` or `assets/wave4/` as references for exact character consistency.

```text
Low-poly 3D video game <FIRST-PERSON POV / THIRD-PERSON over-the-shoulder Roblox-style> gameplay screenshot render inside a compact enclosed <ROOM TYPE>. Style: 1993 arcade flat-shaded polygons, no textures at all, hard-edged facets, bold flat colours, extremely low polygon count, massive oversized chunky blocky shapes. <PLAYER AVATAR (if TPS: pure white and muted seafoam-teal blocky avatar in lower-left foreground) + PRIMARY RED/BLUE/YELLOW ENEMY ATTACKING TOWARD VIEWER/PLAYER>. The enclosed room uses STRICTLY the opposite secondary color wheel palette — muted sage-green, seafoam-teal, warm burnt-orange/apricot, and deep violet/plum (strictly NO red, blue, or yellow in the room architecture so the attacking enemy pops dramatically). No HUD, no text, no UI elements. Crisp even 1993 arcade lighting. Wide 16:9 perspective.
```

---

## 3. First test at the time

Start with the Wizard and Dasher interaction in the [roster](ROSTER.md#first-encounter-to-test). Then isolate the four-legged version of the Walker for a stance and footwork test. Keep alternate renderings labeled by source so a vote on one variant never silently replaces another.
