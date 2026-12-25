# Characters: the special sauce

How the hero and the first three bullies got their look and their personality, written down so that nobody loses it.
Approved by the owner on December 25, 2026: "All the animations, the personality, the character, the little details, and the visuals. It's just incredible."

**This is the quality bar.** Every new character, and every port of these four into the game, is measured against the pictures and rules here. The code is `studies/hero-v2/` and `studies/bullies-v2/`; the approved state of the bullies is commit `d5ceb7e`, of the hero `9e2a7ce`.

![The three bullies: resting, laughing, the saw revving, the bomb counting down](characters/bullies.jpg)
![The hero from three sides](characters/hero.jpg)

## The sauce in ten lines

1. **They are toys that believe they are dangerous.** Every bully is a threat and a clown in the same second.
2. **The body tells the joke, the face confirms it.** Each has one part only he has, and it does all his acting: wheels, lid, barrels.
3. **The original game's timing is the skeleton.** We ported its beats exactly and improved only the weight.
4. **Real joints.** Every part turns on something. Nothing floats unless the joke is that it left.
5. **Feet stay where they stand.** This does more for weight than any other trick.
6. **Everything loose lags behind.** Springs on lid, fuse, key, head, plates, horn, coil.
7. **Paint has a history.** Wear sits where things hit, and the big marks are placed by hand with a reason.
8. **A chip has layers:** gloss, lifted lip, cream primer, brown iron, a bright spot where it still rubs.
9. **Photoreal bodies, comic motion.** Real metal, with cartoon swishes, stars and puffs drawn like ink strokes.
10. **Nobody stops at the first round.** Lay it beside the approved sheet, name what differs, fix, look again.

## Who they are

Protect these. A new move is right when it sounds like the same person.

### The hero

![In the fight](characters/fight.jpg)

- **Tiny, cocky, held together by pink energy.** No arms, no legs, no chest: a head on a steel spring, a bowl, floating gloves and shoes. The gaps are his design. Wrists still point back at the shoulders he has not got, so the arms are felt.
- **The horn is a flame of clear pink resin** with a hot heart, streams, fibers of light and tiny bubbles inside. It is the brightest thing on him, it trails when he runs and flares when he charges. The same pink shows in the portals of cuffs and shoes and in the trails of his fists.
- **The eyes carry him.** Huge, magenta, with strands in the iris, a window reflected in them, and heavy worn brows. The lids wear the same rubber as the head.
- **He is a fighter.** Black rubber with an old claw scar over the right brow, a skid from a wall, scuffed toes on the foot that pushes off. White boxing-glove leather, sewn, a little dirty, never spotless.
- **He moves by the original's own code.** `moves.js` runs Pip's modules and numbers; `acting.js` only decides how it looks.

### Saw: the show-off

A racer leaning into a race nobody else is running.

- **At rest** the wheels hum slowly. He lifts one to his eye, checks the edge, likes it, flicks it, watches it go and winks.
- **Wind-up, .92 s:** the revs climb slowly, then all at once. Wheels spread, boots come under him one after the other, teeth grit, light rises behind the eyes.
- **Charge, 15.5 m/s:** feet tuck up like on a sled, he drops onto his own blades and becomes a two-wheeler. He winks at you.
- **Brake:** skid, recoil, shock, then dazed. This is where you catch him.
- **Off a ledge** his legs keep running on air. He looks at the camera, and only then risks a look down.
- **Laughing** he slaps his knee with his own foot while the wheels pump like elbows.
- **Knocked out,** the wheels slide off their axles, still turning. They have somewhere else to be.

### Bomb: the nervous one

The bravest coward in the room. His lid is his second mouth.

![The bomb's moves](characters/bomb-moves.jpg)

- **The lid** yawns, flaps with every "ha", pops when he is punched and bounces on a spring.
- **The countdown is three ticks,** and every tick swells him, lifts him, knocks at the lid, grows the star and changes the face: angry, gritted, terrified. The seams start to glow.
- **On the last tick his boots run away without him.** He does not notice at once. Then he drops, rocks, and swells at every seam. The best joke in the game; never cut it.
- **Between gags** he looks up at his own fuse, worried, then does a little tap dance.
- **Knocked over** he lands on his round bottom, soles up, and rocks until his head is clear.
- **Kicking somebody** he thinks a bomb kicking you is hilarious.

### Walker: the big one

Huge, proud, a bit slow. Everything he does rings through his whole body.

- **Four stamps, then four rockets,** in one order. The first foot hangs high as the warning. Each stamp rams a round home in its barrel, so you can read the count.
- **He leans over the three legs that carry him** before the fourth goes up. That is why he has weight.
- **Every shot is a kick:** the barrel slides back, that corner's foot lifts, the head tips. The face turns from manic to chuckling.
- **Empty barrels** go dark and smoke, then reload one after the other with a flicker.
- **The buckle:** one knee gives, three lock, he stares at the traitor and heaves himself level again. A different leg each time.
- **Laughing,** the four barrels toot in turn while a front boot points at you. **Bored,** he drums a toe, then clears all four throats.
- **The end comes in stages:** one knee, the other three, then the rest of him, lamps dying one by one.

## Why the motion feels alive

1. **Build in three layers and keep them apart.**
   - *The pose* is an exact function of state and time. Hits land on their frame, any moment can be rendered alone.
   - *The seam:* when one act cuts into another, the difference fades (.12 s on the bomb) or is handed to springs (hero). Blows and leaps cut hard on purpose.
   - *The loose parts* run on springs in `tick()`, driven by how the body really speeds up and stops. They only add to the pose.
2. **Wishes first, joints second.** The pose says where chest, blade and boot want to be; the joints then reach for it within what they can do. The original looked janky up close because its parts went to the wish and left the joint behind.
3. **Plant the feet.** While a sole stands it goes back exactly as fast as he goes forward, measured from his real movement. Over the toe, back on the heel, never through the floor. If the legs are too short for the wish, the body sinks.
4. **Beats:** slow in, hang, down like a hammer, ring out. Wind-ups grow with the square of time, so the danger seems to speed up.
5. **Weight moves before the foot does.** Lean, then lift. Body bobs down after the foot lands, not with it.
6. **Give every loose thing its own spring.** Stiff and nervous for plates, soft and lazy for heads. The bomb's fuse has five links, each a little slower than the one before, so a jerk runs up it like a whip. The lid bounces off its rim and rattles the panels.
7. **Two or three actions overlap.** Laughing is lid, drumming foot, pointing foot, backward lean and face at once, each with its own rhythm.
8. **Idle gags are small stories** of two to three seconds with a start, a turn and a face at the end. Rare enough to be a treat: about every eight seconds, and only when nobody fights.
9. **Faces snap.** The face is cut through a real plate, so eyes and mouth have depth, walls and a warm light inside. Outlines spring over in .08 s with a small overshoot. A brow and a blink ride on top of any mood. The light rises with the wind-up.
10. **Keys turn in clicks,** an eighth with a snap and a small ring, faster when he is about to do something.
11. **Danger is fair.** Lanes, discs and rings on the floor turn from yellow to red when the aim locks. The joke never hides the warning.
12. **Reduced motion** shrinks the shaking and keeps the acting and warnings.

## Why it looks real

### Shape

- Measured off the approved sheet, sized to the original game so that hits still fit. 1 unit is .43 m.
- Big plain shapes, **narrow crisp bevels** (.03 to .06 units on cast blocks). The bevel is what catches the light; without it no paint helps.
- Model what the outline or a highlight shows: seams, lips, recesses, screws with a cut cross, soles with tread. Fine wear is paint.
- A node's origin is its hinge line. Finish the back and the inside too: the lid opens on a real bowl with a core, a spring and gears.

### Paint, all by formula, no picture files

Baked at load onto one sheet per character (2048 on High, 1024 on phones), with finer detail added live per pixel.

![Approved sheets on the left, our real-time models on the right](characters/bullies-beside-sheets.jpg)

| Layer | What makes it work |
| --- | --- |
| Color | Clean and saturated. Deep where paint is thick, livelier where thin. Yellow is a warm gold, never mustard |
| Lacquer | A clear coat over the paint with a faint orange peel, so the gloss flows while the metal under it is uneven |
| Edge wear | A **thin, broken line** on the bevel, heaviest where three edges meet, with tiny flakes beside it. Never an even outline |
| Chips | One number says how deep a spot lies in a chip: paint, then primer, then iron. The chip border is redrawn live from it, so it stays sharp from a hand's width away |
| Scratches | In bundles of three or four, bent, each its own length. Most only dull the gloss, few reach the primer |
| Hands and rubbing | Fingerprints and dull patches that live in the gloss only: invisible until light glances off |
| Grime | In corners, round screws, rust running down from a few of them. Faces stay clean |
| Placed marks | Up to 96 per bully from `marks.js`: cuts, dents, scrapes, knocks, drips. One torn crater per character at most. `wearOf()` finds corners, screws and soles by itself |
| Metals | Turned brass and steel have highlights that run round the axle. Blades have grinding lines across the cutting face |
| Black parts | Satin, and far less chipped than the colors. Soles are matte rubber |
| Shade | Every part knows how open it lies and does not mirror what is hidden behind another part |
| Fresh damage | Punches leave dents, scrapes and chips where they land, and they stay |

**Restraint is the trick.** Too many chips, chips that are too big, or chips spread evenly look like a pattern. Each round we removed wear from flat faces and moved it to the corners.

### Light

One studio made by formula (`hero-v2/room.js`): big soft boxes, thin strips, and **black cards right beside them**. The jump from bright to black within a finger's width is what makes metal and gloss look real. One warm key light with a shadow, one cool rim. Sunset and neon rooms prove that the paint holds in other light.

![Sunset and neon](characters/rooms.jpg)

Light through things (the horn) and glow (lamps, fuse, portals) are saved for a few parts, so they stay special.

## Effects: ink on a real toy

- **Swishes** are brush strokes with a light heart, a dark heavier edge, pointed ends and dry gaps, whirling round the blade. They face the eye from any angle and follow the true speed. Behind them the teeth melt into a pale ghost.
- **The blade never seems to run backward:** its drawn turn is limited to about a third of a tooth per frame.
- **Sparks** leave from the point where the teeth touch, white to orange, bounce and split.
- **Smoke** is chunks with real shape, lit by the room, that break up instead of fading like fog.
- **Stamps, blasts, chips, dizzy stars:** short, bold, readable, gone.
- Effects hang on joints and stop when their owner is gone. One draw call per kind.

## How we got there

1. **Approved picture first.** Nobody models from words.
2. **Audit every earlier version** and list, per feature, which did it best and why (`bullies-v2/audit/`). Take the best of each, including the oldest.
3. **One written contract** (`PLAN.md`): units, joints, files, owners, budget, "done when".
4. **One owner per thing:** paint, face, effects, one per character, and a lead who assembles and looks.
5. **Benches:** every part has a page of its own, with a map viewer and a button for every move.
6. **Look at pictures beside the sheet** at the same size and angle, then a likeness round with a short numbered list: what differs, how much, where.
7. **Measure what the eye misses:** foot slip, overlaps through every pose, soles under the floor, thousands of random poses.
8. **Put them in one room early.** They must belong together, and the fight shows what a single portrait hides.
9. **Ask the owner, then repeat.** Many of the best details came from the owner's notes: the swishes, the glove leather, the energy in the horn.

## Never lose this

- The original's states and timing (`game/src/actors/bullies`, `game/src/game/foes`), the settled faces, palettes and floating hands.
- The boots that run away, the look down off the ledge, the wheels that leave, the barrels that toot, the knee that betrays him.
- Planted feet, real joints, springs on loose parts.
- Thin broken edge wear, hand-placed scars, black cards in the light.
- When moving them into the game: take the same models, paint, acting and effects. If something must get cheaper, lower the sheet size, live detail and shadows first. Never the acting.

## Checklist for the next character

- [ ] One sentence says who he is, and one part of his body does his acting
- [ ] Threat and joke in every move; two idle gags with a beginning and an end
- [ ] His laugh, his fear and his defeat are his own
- [ ] Holds up beside his sheet from front, side, back, above and close
- [ ] Every joint is real through the whole move; nothing floats, gaps or cuts in where it shows
- [ ] Planted feet stand still
- [ ] Every loose part has a spring
- [ ] Wear sits at corners and edges, with a few placed marks that tell a story
- [ ] Reads small, in the fight, among the others, in all three rooms
- [ ] The warning is clear before the hit
- [ ] The owner has played with him

## Facts

| | Triangles | Draw calls |
| --- | --- | --- |
| Saw | 24,848 | 26 |
| Bomb | 22,270 | 41 |
| Walker | 37,137 | 42 |

- **Real machine:** the bullies' page ran very smoothly, without stutter, on an M2 MacBook Air with 8 GB (owner's report, December 25, 2026). Phones, other graphics cards and a full level around them are untested.
- **Known flaws:** the walker's feet slide a little when he turns on the spot, his legs overlap slightly in the buckle, the bright line on the saw's teeth is broken chips, the bomb's boots are chipped more heavily than on his sheet.
- **See them:** `node build.mjs` in either study folder writes one offline page to `dist/`. Repeat the pictures here from `studies/bullies-v2` and lay them beside these before and after any change to paint, light or acting:

```sh
SIZE=2048 node views.cjs bullies out.png 1280 760 "go.run(.3)" "go.does('all','Laugh');go.run(.6)" "go.pick('saw');go.does('saw','Attack!');go.set({yaw:.5});go.run(1.15)" "go.pick('bomb');go.does('bomb','Attack!');go.set({yaw:-.4});go.run(1.3)"
```

More: [hero plan](../../studies/hero-v2/PLAN.md), [bully plan](../../studies/bullies-v2/PLAN.md), [effects](../../studies/bullies-v2/fx/README.md), [toy world](TOY_WORLD.md), [from picture to scene](../../studies/PIPELINE.md).
