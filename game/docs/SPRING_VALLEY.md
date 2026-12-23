# Spring Valley

The first finished slice of Blockhead Bullies. One stage, start to finish, with a boss.

**The hook:** the bullies are building blocks. Pip is a chess pawn, the smallest piece on the board. His hands come off.

**The story, told without a word:** the Blockheads have stomped into a toy valley, stolen everybody's marbles and stacked a castle on top of it. Pip has two mittens on a string. He crosses the board, beats the Bruiser and catches the crown when it falls. A pawn that reaches the far side gets promoted.

## Four pillars

1. **Hands first, body follows.** Every verb Pip has is a thing his hands do. Punch, grab, clap, boost and sling all come from two floating mittens.
2. **Round is yours, square is theirs.** Anything round, ivory or mint helps. Anything square, red, blue or yellow is a bully or was built by one. You never need a sign to know what will hurt.
3. **Meet it, learn it, mix it.** Every bully and hazard first appears alone, slow and somewhere safe. It comes back faster. Then it comes back with company.
4. **The valley is crafted, the bullies are not.** Nature is turned wood, felt and clay with soft edges and fine grain. Blockheads are flat, hard and untextured. They look like they came from a simpler toy box, because they did.

## Pip

A turned-ivory chess pawn in a knitted mint scarf. Big round head, no neck, a flared body like a little bell, stubby ink boots. Two oversized mittens float at his sides. When one flies off, a strand of mint yarn stretches behind it.

- **Silhouette:** one big circle, two smaller circles, a flared skirt and a scarf streaming behind. It has to read from behind and above, because that is where the camera lives.
- **Face:** two tall ink eyes with an ivory glint. No mouth. The eyes and mittens do the acting.
- **Values:** the lightest light and the darkest dark on screen both belong to him.
- **Finish:** smooth and softly shaded. He is the only polished thing in a world of matte paint and hard plastic.
- **Why the bare head matters:** it is waiting for the crown.

### Five jobs for two hands

| Job | Button | What happens |
| --- | --- | --- |
| **Punch** | V, tap | A mitten flies out five metres and comes back. Left, right, then both for double. Standing closer brings it home sooner. With nobody ahead it goes for whoever is close behind, so backing off and swinging works. |
| **Hand-up** | Jump again in the air | Pip stands on his own mittens and throws himself higher. |
| **Grab** | V at a knob, grip or pair of boots | The mitten holds on. Loose things come to Pip. Fixed things pull Pip to them. Ledges are caught automatically. |
| **Clap** | X, timed | Pip catches it between his palms. Catch a **blow** and the bully is stunned and the mittens swell up: the next punch is worth four. Catch a **thing** (a cube, a rocket, a loose fist) and it sits overhead until he throws it back. Clapping also flips every clap block. |
| **Sling** | Hold V between two posts, let go | Both mittens hold the posts, the yarn stretches and Pip becomes the shot. |

One rule covers every guard in the game. **If punches clank, let him finish or clap.** A bully who has just missed is open, and so is one whose blow was caught. The Blockade has a door instead of a guard, so Pip takes the door.

Health is six ivory beads. A ball of mint yarn mends one. Falling costs one bead and puts Pip back on the last safe ground.

### How far he reaches

Every gap is built from these. They live in `src/stage/tuning.js`.

| Move | Up | Across |
| --- | ---: | ---: |
| Jump | 2.1 m | 6 m |
| Jump and hand-up | 3.8 m | 10 m |
| Ledge catch | 1.7 m above his boots | |
| Bounce on a Boing | 4.7 m | |
| Bounce on an upended Pogo Bonk | 6.4 m | |
| Zip to a grip | | 11 m |

## Color and value

Colors were picked by lightness first. `src/core/valley.js` holds the palette and `test/valley.test.js` enforces the gaps.

| Role | Lightness (L\*) | Colorfulness (C\*) |
| --- | ---: | ---: |
| Sky | 84 to 93 | under 18 |
| Pip, ivory and ink | 97 and 6 | under 12 |
| Bully yellow | 89 | 88 |
| Mint, "this helps you" | 81 | 51 |
| **Anything you stand on** | **60 to 70** | **under 34** |
| Cliffs and walls | 40 to 55 | under 34 |
| Bully red | 55 | 94 |
| Bully blue | 38 | 108 |
| The drop | 40 to 50 | under 18 |

The old Crown floor measured L\* 37 against bully blue at L\* 38. That is why the arena felt muddy. Its floor and the bullies' bodies had the same value.

Purple is gone from the ground, the sky and the shadows. Shade turns cool, never violet.

## The cast

Eleven bullies. Each has one obvious feature that tells you what it does.

| Bully | Reads as | First meeting | Later |
| --- | --- | --- | --- |
| **Boing** *(new)* | A head on a spring | Asleep. Land on him and he throws you up. | Hops at you. Then crosses a gap in a line, as stepping stones. |
| **Pogo Bonk** | A hammer on a spring | One slow slam, then he is stuck. | Slams twice and sends out a ring. |
| **Timber** *(new)* | A tower of blocks | Sways three times and falls on you. Punch blocks out from under him. | Falls across a gap. Now he is a bridge. |
| **Blockade** *(new)* | A door with eyes | Blocks a bridge. Yank the knob and take his door. | Charges while someone else shoots. |
| **Prop Imp** | A beanie with boots | Swoops past at head height. | Grab his boots and ride him over the drop. |
| **Achoo** *(new)* | A cannon for a nose | Ah, ah, CHOO. Jump the cube or clap and throw it back. | Three sneezes. Then sneezes while you stand on clap blocks. |
| **Thud** *(new)* | A press with a face | Slams, rests, climbs. Walk under him. | Three in a row. Then ride one up. |
| **Bomb Roller** | A fuse on legs | Counts to three. | Grab him, carry him, throw him. |
| **Saw Dasher** | Two saws and a grin | Revs, then runs a line. Sidestep and he skids off the edge. | Two at once, on crossing lines. |
| **Salvo Walker** *(mid-boss)* | Four legs and four barrels | Four stamps, four rockets. Catch one and send it home. | |
| **Vertex Bruiser** *(boss)* | All fists | See below. | |

**More facets, more trouble.** Regulars are built from plain boxes. The Walker and the Bruiser carry extra cuts and joints. Size and silhouette do the warning first, facets back them up.

**Benched for other worlds:** Zipper Mimic, Dropkick, Bell Wizard, Corkscrew, Claw Pincer Crawler. Good characters without a job here.

**Retired:** Sawblade Bunker and Spike Wheel (Saw Dasher does it better), Rocket Vault (Salvo Walker does it better), Pole Pals, High Stepper and Death Roll (their tells need a rulebook).

### How they behave

**They enjoy it.** When Pip is hurt, everybody near him points and laughs, each in his own way. A laughing bully is wide open: a plain punch does two extra. The last one standing panics, and a flattened friend makes the others gasp or stamp.

**Every blow has an answer you can see.** Ink teeth close on yellow, and when they are half way in, it lands. The middle stays light so that black Pip never gets lost in it. Nothing lands sooner than 0.6 seconds after its first sign, and the slow, heavy blows (Thud, the walker's rockets, Bonk's second slam at tier 3) cost two beads. Red means he can no longer change his mind. Pink arrows lead out, or up if the answer is a jump.

**The small ones are luggage.** Boing, Rotor, Short Fuse, Achoo and a dizzy Saw Dasher can be caught, carried and thrown (`light`).

**They were busy before Pip came.** `src/stage/gags.js` holds a loop for every scene with a Hum, each with a beginning, a twist and an end. The Hum always wins a round. Its `SKITS` (`girder`, `rock`, `sneeze`) need no Hum. As a `skit` thing they play where Pip cannot go.

**They are clumsy with each other.** Charges, slams and beaten bullies knock down whoever is in the way.

| | Second trick (`tier` 2 and up) | Answer |
| --- | --- | --- |
| Boing | Jumps high and dives | Leave the ring, punch him while he is dizzy |
| Bonk | Swings the hammer all the way round, twice as eager at tier 3 | Jump it |
| Timber | Kicks out his own bottom block | Catch it and throw it back |
| Saw Dasher | Turns round and comes back | Sidestep twice, then he rests |
| Short Fuse | Jumps after you when the fuse runs out | Keep moving |
| Rotor | Hovers over Pip and sits down hard | Step out, then punch, he is on the floor |
| Achoo | Sneezes three cubes in a fan | Stand between them |
| Blockade | Charges with the door | Sidestep |

## The stage

Five acts, 11 bells, 232 marbles and three hidden shooter marbles. A clean run takes about four minutes. A first run should take three or four times that.

Each act gives Pip's hands one new job. It is introduced where failing costs nothing, tested where it costs a little, then turned on its head.

| Act | The hands learn to | First, safely | Then | Then with company |
| --- | --- | --- | --- | --- |
| **1. Front Lawn** | go up | A sleeping Boing under a ledge that can also be climbed | An eight metre gap with a lawn underneath | One Pogo Bonk. Upend him and he throws Pip to the marbles in the sky. |
| **2. High Shelf** | grab | One drawer in a cliff. Pull it out and it is a step. | Grips, first over a ledge, then over nothing | Take a Blockade's door. Drop a Timber across a gap. Ride a Prop Imp by the boots. |
| **3. The Works** | clap | Achoo at the far end of a long lane | Clap blocks over a floor, then over nothing | Achoo sneezes while Pip stands on clap blocks, so every catch flips the floor. The Salvo Walker is the exam. |
| **4. Skyline** | do it all, fast | One Saw Dasher who cannot stop at an edge | Two saws on a causeway with no rails | Six Boings in a conga line. One beat of the dance is one bounce. Then grips, a spring and a sling in one breath. |
| **5. Crown Keep** | remember | The sleeping Boing again | Clap blocks round a corner, a press to ride | A charging Blockade with Achoo behind him, one last drawer, one last ledge |

**The castle is visible from the first step.** It grows as Pip climbs, blocks get thicker on the ground and the light warms.

**Bells ring in passing.** Run within five metres and a mitten pops over to tap it. Nobody has to stop for a checkpoint.

**Secrets are in plain sight.** Two of the three shooter marbles can be seen from the main path before they can be reached. The third sits behind a cracked wall, and the clue is the Bomb Roller posted right beside it.

## Vertex Bruiser

A boxing ring on the castle's front lawn. Neutral floor, red, blue and yellow ropes, and every bully Pip has met standing round it to watch. The gap in the ropes closes behind him.

The Bruiser keeps his fists up. Plain punches clank until he is tired, dizzy or stunned, and one opening is never worth more than a third of a round. After that he shrugs it off and the guard goes back up, so everybody gets to see every move.

- **Round one.** A boxing glove on a spring, straight down a lane. Sidestep it or clap it. Then a hop and a slam with one ring to jump.
- **Round two.** Two gloves, left then right. The slam sends two rings. Then he folds up and spins across the floor until he falls over dizzy.
- **Round three.** He has seen what Pip can do. He pulls his own fists off. They fly on their own and come back, unless Pip catches one and returns it.
- **The finish.** Both fists grab for Pip and Pip grabs back. Hold V. The yarn stretches. Let go and Pip is the last punch.

Every blow in the stage is announced for at least 0.69 seconds. Dashed gold means it is still aiming. Solid red means it has decided.

## The end

The castle takes the last punch personally. Its face is knocked out, the crown goes up, and the whole keep loses its colour until Pip catches what comes down. Then the colour returns, mint banners with a pawn on them unroll down the walls and mint flags go up.

The crown comes down on Pip. That is why his head was bare.

## How much detail?

The question was whether the valley should be as plain as the Blockheads. It should not. When everything is plain, nothing looks like it invaded. The valley gets soft edges, wood grain, felt and shadows. The bullies get none of that, so they stay the hardest and brightest shapes on screen.

The grain is small and low in contrast. It is made in the shader, with no image files. **Pause → Finish** switches between Crafted and Flat, so the two can be compared in the middle of a run.

## How it is built

- `src/stage/` is the simulation. It runs at 120 fixed steps a second and knows nothing about pictures or sound. `course.js` is the whole level, written in metres. `tuning.js` holds every number that decides how Pip feels.
- `src/render/stage/` draws it. `src/audio/valleyFx.js` is the sound of it. `src/ui/stageHud.js`, `stageInput.js` and `stage.css` are the screen furniture and the controls.
- `pilot.js` plays the stage with the same buttons a person has. It drives **Watch demo**, and the tests use it to finish the valley from the start and from every bell.
- Every event the simulation sends out must have both a sound and a picture. A test reads the source and checks.
