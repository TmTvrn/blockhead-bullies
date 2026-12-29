# The kit: what the bullies share

Look here before you write a helper of your own. How each file is used stands at its head. The folders `fight/`, `burst/`, `seam/` and `stage/` are the insides of the file of that name: import only that file. "Used by" is the count of 29 December; `git grep "kit/<file>'"` says who it is today.

**Rule:** move code into the kit only when the numbers stay the same to the last bit. Proof: `node studies/crew/same.mjs --write <file>` before, `--against <file>` after. Two sums that look alike are often not the same one.

## For a bully (`model.js`, `marks.js`, `acting.js`)

| File | What | Used by |
|---|---|---|
| `stuff.js` | glass, slime, lava, sponge, blue rubber, ropes, springs, tires, treads | 43 |
| `shapes.js` | cast bars, small plates, round bars, outlines | boxer carousel charger cobra croc geyser magma mantis piledriver potter punchy ribcage scissor siphon skate squeezer swingball, and `bullies-v2/kit/solid.js` |
| `broken.js` | the broken place where a tool was | whoever has a tool that comes off |
| `split.js` | one mesh that becomes several pieces when he bursts | beetle drum gravitydrop lizard marbler pounder roller springsurge |
| `cracklines.js` | light in the cracks just before he bursts | cindertop clawpod gravitydrop steamjaw |
| `rub.js` | how bare his edges are | 22: boxer charger cindertop clawpod dredger gravitydrop hopper jugglers magma magnet mantis potter punchy quakehammer roller scissor skate slinger snapper springsurge squeezer steamjaw. A `rub` of their own: beetle bubbler lizard marbler thunderloop |
| `weld.js` | all his joints in two draws; first line of `makeActing` | everybody except saw bomb walker charger mantis scissor |
| `springs.js` | loose things that swing after. `springOf` goes with `run` and `settle`, `free` with `swing` | 48. `settle`: dredger jugglers pincers slinger. `free`, `swing`: bridge cobra ribcage siphon swingball thunderloop |
| `sway.js` | how he is thrown about, how fast he walks; `Change`: how much any speed changes. The same swing at 60 and at 144 pictures a second | 48: everybody except saw bomb walker jugglers pincers |
| `joints.js` | where a joint is; two bones that reach | bubbler cindertop clawpod domino foldfrost geyser guzzler marbler roller shellroll steamjaw thunderloop |
| `hull.js` | the lowest point of a part, however it is turned | lane B without drum mantis scissor, and `seam.js`, `acting/boots.js`, `acting/floor.js`, `acting/pieces.js` |
| `fall.js` | moves from the time alone: a soft step, a snap, a throw with bounces | beetle bubbler cindertop clawpod gravitydrop hopper lizard marbler quakehammer roller steamjaw thunderloop |
| `seam.js` | carries him from lying or hanging into the next clip without a jump | lane B without mantis scissor |
| `cues.js` | sounds and sparks that happen once in a clip (`playNew`, `sinceLast`); the face that changes at certain seconds (`until`); what a list of effects calls the clip, so that a mode left standing silences nothing (`namer`) | bubbler cindertop clawpod gravitydrop hopper lizard marbler quakehammer roller steamjaw. Only `namer`: boxer die dredger jugglers orbiter piledriver pincers punchy slinger striker tuba |
| `acts.js` | which clip `extra.act` means; an unknown name is said on the console, once | boxer die lizard marbler quakehammer roller steamjaw thunderloop tuba |
| `sadmouth.js` | a mouth turned down | cindertop hopper pounder quakehammer roller springsurge |
| `curve.js` | a bent line whose points move every frame | lizard siphon |
| `normals.js` | normals of something that bends every frame | cobra squeezer |
| `first.js` | Disarmed, Surrender and Helps laid over the originals | saw bomb walker, and only its `shiver`: mantis slinger |
| `change.js`, `little.js` | the moment he changes sides; the little ones | bomb domino walker |

## `acting/`: whole pieces of acting

| File | What | Used by |
|---|---|---|
| `boots.js` | two boots, a move as a list of stations, going to pieces | die orbiter striker tuba, and parts of it: saw bomb walker |
| `floor.js` | arms that reach, parts that lie on the floor, drops. Squeezer's drops lie flatter: `new Drops(mesh, 6, 0.25)` | carousel croc piledriver potter skate squeezer springsurge |
| `frame.js` | fades between clips, pieces that leave, the way he walked | charger mantis scissor snapper |
| `loose.js` | parts that fly off, bounce and lie flat | magma snapper tunnel, and `frame.js` |
| `limbs.js` | keyframes, a leg of two bones, a rope on its drum | dredger jugglers pincers slinger |
| `drips.js` | slime on a block, and its splash | dredger slinger |
| `pieces.js` | a reach, throws, a boot, going to pieces | digger domino foldfrost geyser guzzler shellroll |

**Keep their own springs, because they really differ:** magnet, sweeper.

## For pages, fights and tools

| File | What | Used by |
|---|---|---|
| `fight.js` | what a blow does to a bully; no drawing | arena, showroom, tools. The level has rules of its own in `goo-level/foes/kit.js` |
| `burst.js` | he flies apart, a tool comes off | arena, showroom, level, `stage.js` |
| `hit.js` | what to hit on him, in one word | arena, showroom |
| `load.js` | what is alike in every page that brings bullies in and out | arena, showroom |
| `tears.js` | the one switch for the look of damage | arena, showroom, `stage.js`, tools |
| `open.js` | shut and open sign on the mounts | made, but on no page yet: only `tools/open.cjs` and its test |
| `stage.js` | the one door through which bullies come into a level | only its bench and its test, see [OPEN.md](../../OPEN.md) |
