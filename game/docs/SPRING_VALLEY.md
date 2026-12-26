# Spring Valley

One stage, start to finish, with a boss. This is what it is made of and why.

**The hook.** The bullies are building blocks. Pip's hands come off.

**The story, told without a word.** The Blockheads are cutting a round valley into slices and carrying the slices off. They bully whoever lives there while they are at it. Pip goes after them, all the way up to a fortress with the King's own face on it.

## Four pillars

1. **Hands first, body follows.** Everything Pip can do is a thing his hands do. There are three buttons.
2. **Round is home, straight is theirs, orange is where it hurts.** The valley is discs, rings and leaves. The bullies build in rectangles. Where they have cut, the land shows its orange inside.
3. **Never stop.** Every room can be crossed in one unbroken line. Missing the stylish way puts you on the plain way, not in the drop.
4. **Meet it, learn it, mix it, turn it over.** One idea per room. It returns once, faster, near the end.

## The world

- **Who lives here.** The Hums: small, soft, round and musical. They whimper, hide, help and dance, and never say a word. Old Oom, the mountain that sleeps below the fortress, is one of them too.
- **Why the land is in the air.** Because it is being stolen. Cranes, chains, girders, scaffolds and rotors hold every slice, and each slice shows which.
- **The Overhang.** King Bully as a building: a chest, two arms with stolen hills in their fists, a face, a crown. It is in the picture from the first step and gains a part in every act. The boss ring is the inside of the crown.

### Three families of colour

They live in `src/core/palette.js` and are never mixed.

| Family | Colours | Rule |
| --- | --- | --- |
| The valley | Leaf greens, cream, apricot, terracotta | Never black, never pink, never purple |
| The bullies | Red, blue, yellow, ink | Full strength on bodies. What they build wears primer, a step darker, and dark iron does most of the carrying. |
| Pip | White, black, hot pink | Round and pink means: this helps you |

That is how everything gets to stand out without everything shouting: big quiet areas, a few loud things, and each loud colour belongs to somebody. What you stand on is light, what lies below is dark, and a pale rim runs along every edge you can fall off. Light and sky change from act to act. The colours of the land do not.

Colour is stored in the corners of the shapes, so the look can move to Roblox. Not all of it is that simple: the land has a computed pattern texture, and marbles, the rope ring, the see-through steel and the city skyline use custom shaders. The see-through steel and the rope ring need rewriting there, and the rest have simpler stand-ins.

## Pip

A round black head, a pink mask that ends in a point, two sharp eyes, a blade of cloth behind him and two big white hands on nothing. Round all over, with one edge. He is the only white on black in the game.

### What the hands do

| | Button | |
| --- | --- | --- |
| **Punch** | Hands | A fist flies out and comes back. Left, right, then both. |
| **Hand-up** | Jump in the air | He stands on his own hands and throws himself higher. |
| **Hook** | Hands at a crane hook | Swing and fly. A tap lets go by itself at the best moment. |
| **Cable** | Jump at it | One fist over a running cable. The other still punches, the boots kick. |
| **Follow** | Hands in the air at somebody small | The fist lands, holds on, and Pip arrives boots first and bounces off. |
| **Pick up and throw** | Hands at somebody dizzy or busy | A bully makes a good ball. |
| **Rip** | Hands at a cage | In passing, without stopping. |
| **Clap** | Clap, in time | Catches a blow and stuns whoever dealt it, or catches a thing and keeps it. Also flips the clap blocks. |
| **Sling** | Hold Hands between two posts | He is the shot. |

**Flow.** Doing things without stopping, and doing something different each time, makes him faster, by a fifth at most. It never makes him jump higher, so no gap needs it.

Six beads of health. The heavy blows cost two. A fall costs one.

### How far he reaches

Every gap is built from these. They live in `src/game/tuning.js`.

| Move | Up | Across |
| --- | ---: | ---: |
| Jump | 2.1 m | 6 m |
| Jump and hand-up | 3.8 m | 10 m |
| Ledge catch | 1.7 m above his boots | |
| Bounce on a Boing | 4.7 m | |
| Bounce on an upended Pogo Bonk | 6.4 m | |
| Off a hook | | 13 m past it, 17 m with a hand-up |

## The bullies

Thirteen and a King. [The roster](../../ROSTER.md) has them all. What they share:

- **One obvious feature** says what each one does.
- **They enjoy it.** They point and laugh when Pip is hurt. A laughing bully is wide open.
- **Every blow is announced**, never less than 0.6 seconds ahead. Ink teeth close on yellow. Red means he can no longer change his mind. Where a clap works, a second row of teeth meets the first as the blow lands.
- **They learn.** Each has a second trick when he comes back.
- **They are clumsy with each other.** A charge, a slam or a flying bully knocks down whoever is in the way.
- **They were busy before Pip came.** Every scene with a Hum is a small play with a beginning, a twist and an end, and the Hum always wins a round.

## The household

**Queen Bully** has the plans, the fan and the laugh. Her motto beams from every poster: "Nothing Goes to Waste!" **Nut and Bolt** build what she draws: a crane, a machine that eats the floor, an airship. All three lose, and all three leave as a twinkle in the sky. The Queen herself fights on Crash Isles. **King Bully** has fists.

The King fights three rounds. In the first he hits, in the second he spins until he is dizzy, in the third he takes his own fists off and throws them. At the end he grabs Pip, Pip grabs back, and the yarn stretches.

## The route

Five acts, 17 bells, 24 Hums, 143 marbles, three big ones and ten hidden places. The autopilot needs about six minutes and frees 19 Hums on the way.

| Act | The new thing | Ends with |
| --- | --- | --- |
| **1. Torn Meadow** | Heads are stepping stones, cages rip, the first sling | A flight over the hole where a hill used to be |
| **2. Crane Row** | Hooks | Nut and Bolt's crane. It falls over and is the way on. |
| **3. The Works** | Clapping, the first cable | A chase: the machine eats the floor behind you |
| **4. The Big Haul** | Following a fist, the conga line, the long cable | The airship, brought down with its own crew |
| **5. The Overhang** | Nothing new, everything faster | A long quiet hall, the way up through the face, and the King. The Queen has a box seat. |

**Three honest signs of a hidden place**, always the same: you hear humming, one marble lies the wrong way, or there are rivets on round land.
