# Hero v2: the plan everyone builds to

Goal: one hero with the best of the approved picture (`assets/requests/hero-final/v1/hero-final.png`) and the four scenes (`assets/requests/toy-scenes/v1`), painted by code alone, in a gray room, moving like the original Pip. v1 in `studies/hero/` stays untouched because the scenes use it. Copy from it freely, import from it only `solid.js`, `shade.js` and `edges` in `surface.js`.

**Owner's words.** Eyes are great, keep them. The mouth looks like a vector stuck on top: give it the eyes' depth and care. Cuffs must be really beautiful metal. Divots and scratches on brushed metal are fine. The black is used vinyl/rubber plastic, not metal: scars placed with thought, a fighter's history, no even sprinkle. Gloves a bit cleaner. Rework where the bolts sit. The horn looked great in the scenes. Taller spring, same body parts. Hands and wrists must be right.

**Done when:** he holds up beside the picture from every side at full height and in close-up, moves with the original's feel, uses no picture files, and shows no page errors.

## Units and space
One rig unit is 100 pixels of the sheet; y is up from the soles; he faces +z; his left is +x. Moves run in game metres (`game/src/game/tuning.js`); the rig is scaled by `SCALE = 0.43` when placed.

## Files and owners (edit only your own)
| File | Owner | Gives |
|---|---|---|
| `room.js`, `paint.js`, `skin/*`, `rig.js`, `main.js`, `page.html`, `build.mjs`, this plan | lead | room, painted maps, scars, damage, assembly |
| `body.js` | body | `REST`, `makeBody()`: skull shell, bowl, boots, spring, every bolt but the cuffs' |
| `hands.js` | hands | `makeHands()`: gloves, fists, cuffs |
| `horn.js` | horn | `makeHorn()`: horn, its light, socket |
| `face.js` | face | `makeFace()`: brow plate, eyes, lids, mouth |
| `moves.js` | moves | `makeMoves(place)`: what happens (metres) |
| `acting.js` | acting | `makeActing(rig, calm)`: how it looks (rig units) |

## Parts
Modelling modules return `{ parts, ...controls }`. A part is
`{ node: 'body'|'head'|'boot'|'hand'|'coil', side?: -1|1, kind, name, geometry }`, geometry in the node's own space, indexed, with `position`, `normal` and `edge` (use `edges()` from v1), nothing else needed. Kinds painted by the lead: `vinyl` (black), `white` (gloves), `enamel` (pink), `band` (white band of the bowl, same mesh as the enamel, split by height), `rubber` (soles), `steel` (brushed cuffs, collars), `chrome` (bolts, screws), `wire` (spring), `socket` (dark pink horn bracket), `dark` (holes). Model real relief wherever the silhouette or a highlight shows it: seams that catch light, rolled lips, bevels. Fine lines and wear are paint: say in your report where they belong, in node coordinates.
Things that need their own shader (horn, eyes, mouth) come as `{ node, mesh }` with a finished material and all their look made in code.
Nodes rest at: body `[0, REST.bowl, 0]`, head `[0, REST.head, 0]`, boots `[±foot, 0, z]`, hands `REST.hand`. Start values: bowl 1.16, head 2.66 (0.21 taller than v1), foot 0.53, hand [1.24, 1.26, 0.12].

## State handed from moves to acting
`me = { t, x,y,z, vx,vy,vz, turn, run(0..1), step(phase), air, late, act, actT, punch:{side,t,out,home,power,yaw,reach}|null, fists:[{x,y,z,away,grab,power}], hook:{x,y,z,angle,yarn}|null, held:thing|null, clap(0..1), charged, landed(hard 0..1), flow }` and `events.on(name, fn)` with `jump handup land step throwFist hit catch clap grab release swing sling throw`.
`acting.tick(me, dt)`, `acting.pose(me)`, also `acting.idle` for the turntable. Calm mode (reduced motion) shrinks motion.

## Speed
Whole hero under 60k triangles and about 20 draws without shadows. No per-frame rebuild of a mesh over 3k points. No allocation per frame.

## Working
`node studies/hero-v2/build.mjs [bench]` bundles `bench/<name>.js` (or `main.js`) into `dist/<name>.html`; `node studies/hero-v2/shot.cjs <name> out.png [w h] ['js run before the shot']` takes a picture (exposes `window.go`). Compare with crops of the pictures at the same size, side by side, and look again after every change. The machine has 4 cores and software graphics: keep each command under a minute, one browser at a time.
No commits: the lead commits.

# Round 2: the owner's notes on the first whole hero
| Owner | Files | Job |
|---|---|---|
| body | `body.js`, `bench/body.js` | bolts on the seams, metal ankle cuffs, bowl that floats, better spring shape |
| hands | `hands.js`, `portal.js`, `bench/hands.js`, `bench/portal.js` | portals, cuff shape, fist, cloth folds |
| horn | `horn.js`, `acting.js`, `bench/horn.js`, `bench/acting.js` | horn rests on his head, round disc, four bolts, no part cuts into another |
| mouth | `face.js`, `bench/face.js` | a mouth that looks right in every mood |
| soft | `skin/soft.js`, `skin/history.js`, `skin/scars.js` | rough black, white boxing-glove leather, many small marks |
| metal | `skin/metal.js`, `room.js`, `shared/bake/`, `shared/unfold.js` | cuffs, spring and screws as real metal; sheet and light quality |
| lead | everything else | `material.js`, `rig.js`, `fields.js`, `hero.js`, `main.js`, `sparks.js`, assembly |

**Shared measures (rest pose, rig units).** Bowl centre 1.36, head 2.86, hands y 1.42 (`REST` in `body.js`). Each boot ends in a steel ankle cuff around (0, y, about 0) of the boot: outer radius about .27, top rim at y = .62 or lower, open on top, with a portal of `makePortal(r)` a little below the rim. Nothing of the boot is above the rim. Lowest point of the bowl at rest: y = .84 or higher, so at least .2 of air stays under it; acting keeps at least .05 at the deepest squash. Hand cuffs carry the same portal in place of the dark hub. Cuffs and ankles share one design.

**Portal.** `portal.js` exports `makePortal(r)` (disc in xz, faces +y, own shader, additive glow allowed) and `flow` (shared uniforms), `tick(dt)`. Add it as a part `{ node, side, mesh, name: 'portal' }`; hands move theirs with the wrist.

**Paint.** `soft.js` and `metal.js` hold a baked half (`SOFT`, `METAL`) and a live half (`LIVE`: finer than the sheet, per pixel, faded with distance).
