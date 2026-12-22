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
| **Punch** | V, tap | A mitten flies out and comes back. Left, right, then a two-handed finish. Standing closer brings it home sooner. |
| **Hand-up** | Jump again in the air | Pip stands on his own mittens and throws himself higher. |
| **Grab** | V at a knob, grip or door | The mitten holds on. Loose things come to Pip. Fixed things pull Pip to them. Ledges are caught automatically. |
| **Clap** | X, timed | Pip catches a blow between his palms. A caught shot is held overhead and thrown back. A caught punch stuns the bully and pumps up **Big Mitts** for the next hit. Clapping also flips every clap block. |
| **Sling** | Hold V between two posts, let go | Both mittens hold the posts, the yarn stretches and Pip becomes the shot. |

Health is six ivory beads. A ball of mint yarn mends one. Falling costs one bead and puts you back on the last safe ground.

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

## The stage

Each act gives Pip's hands one new job. It is introduced where failing costs nothing, tested where it costs a little, then turned on its head.

1. **Front Lawn: up.** Jumping, ledges and the hand-up. A sleeping Boing is the first spring in the game. The first real fight is one Bonk. A sling launches Pip across the valley, over the whole route he is about to run.
2. **High Shelf: grab.** Pull a drawer out of a cliff to make a step. Zip between grips. Then the same grab takes a door off a Blockade. A falling Timber becomes a bridge. A Prop Imp becomes a lift.
3. **The Works: clap.** Achoo teaches the catch down a long bowling lane. Clap blocks teach that the same clap flips the floor. Thuds teach patience. Then Achoo sneezes at you while you stand on clap blocks, so every catch drops the ground you are on. The Salvo Walker is the exam.
4. **Skyline: all of it, fast.** Saws on a causeway with no rails. Boings in a conga line. Zips, springs and hand-ups in one long chain, then the big sling.
5. **Crown Keep.** The castle climb runs back through every idea in a new order. Then the top.

**The castle is visible from the first step.** It grows as you climb, the blocks get thicker on the ground and the light warms.

## Vertex Bruiser

An arena on top of the castle. Neutral floor, nothing hiding.

- **Round one.** A boxing glove on a spring, straight down a lane. Sidestep it or clap it. Then a hop and a slam with one ring to jump.
- **Round two.** Two gloves, left then right. The slam sends two rings. Then he folds up and spins across the floor until he falls over dizzy.
- **Round three.** He has seen what Pip can do. He pulls his own fists off. They fly on their own and come back, unless Pip catches one and returns it.
- **The finish.** Both fists grab for Pip and Pip grabs back. Hold V. The yarn stretches. Let go and Pip is the last punch.

The crown goes up. It comes down on Pip.
