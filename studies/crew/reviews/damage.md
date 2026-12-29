# Damage that stays: how they look beaten up

**How it was looked at.** `node ../tools/damage.cjs` gives the real blows of `kit/fight.js`, the dents of `bench/fight-mode.js` and the pieces of `kit/burst.js`: fresh, after three blows (two on the body, one on the face), one tool lost, all tools lost and given up, one blow before he bursts, and that face from the front with everything before it taken away. Paint sheet 1024. The blows on the face are spread over the plate; tools go off with one strong blow, so there is one dent fewer on them than after two fists. Not judged: the moment of the blow, the pieces in flight, other angles.

Boards: `damage-proposal.jpg` (before above, now below, close and as far as the play camera), `broken-1.jpg` and `broken-2.jpg` (where the tools were), `face-burst.jpg` (four faces that now stay on their plate). `damage-1.jpg` and `damage-2.jpg` show the first twelve as they were BEFORE the repair.

## The same for all: repaired once
- **Before:** a blow was a gray cloud with black pepper, on the body hardly to be found, on the face always the same cloud.
- **Now** (`../bullies-v2/skin/damage.js`): a bowl with a light rim and a shadow, bare metal where the fist sat and in a broken ring around it. From the third blow on the face a tear: wide at the blow, thin at its end, one bright edge with a raised lip, three branches. Eyes and mouth stay whole; a tear runs up to them.
- **The order of the face:** 1 and 2 bowls, 3 the first short tear, 4 a longer one, 5 it runs across him.
- **From the play camera** the first blow is one light ring on the plate; on red and blue it shows, on small feet and hands it does not.
- **Switch:** `TEARS` in `../kit/fight.js` (showroom, fights, arena, damage.cjs). Without `tears` dress() gives the old look: maps and pictures the same to the last bit (dress.cjs, cobra and slinger). Strengths per blow: `fight.scar()`.
- **Cost:** no new draw. Boxer's face filling a picture of 640, software graphics, busy machine, two rounds: damage adds 10 to 13 % to that picture, the old gray one 12 to 18 %. Not measured on a real graphics chip.
- **Not done: the plate that tilts at the last stage.** Only about ten have the plate on a joint of its own; on all the others the head or the whole body would tilt.

## Where the tool was
The broken places are in `../kit/broken.js`: a joint "stump <tool>" in his model.js that shows exactly while `userData.off` of the tool is true.

| Bully | Verdict |
| --- | --- |
| saw | Good. The bare axles are the joke |
| bomb | Repaired: a torn fuse and two wires, like feelers |
| walker | Repaired: two bent brackets, a cable, a loose screw, on each side |
| boxer | Good. The bare spindle on his head |
| cobra | Repaired: a torn cup with a jagged root, one longer than the other |
| slinger | Key good. Tray repaired: two pin stubs, two bent hooks. Only seen from behind and the side |
| punchy | Good: two bent brackets. The measure for the others |
| siphon | Repaired: a torn collar and the spring in it. No drop: a spring is funnier than a leak |
| squeezer | Good: a round hole, a bare grating |
| dredger | Repaired: the rope hangs frayed over the wheel. Its yellow is a little stronger than that of the rope |
| guzzler | Repaired: a rag of the lip, two bent clips, loose latches. No pale band |
| geyser | Repaired: a torn flange, a bent axle behind him. Now 24,742 triangles, near the limit |
| magma | Good. Bare hinges, glands open |
| piledriver | Repaired: three links over the wheel, the last pulled open. The ram: fair, an empty chin |
| mantis | Repaired: torn cuffs, a cable with bare strands |
| shellroll | Good. Two lugs without a pin, his shell lies behind him |
| digger | Repaired: the bent root of the lever. Small, seen only from his right |
| ribcage | Repaired: pin stubs below and above, one bent rib each side |
| croc | Good. The jaw lies before him, the pins beside it |
| carousel | Repaired: a torn collar and his spring. Looks like a crown, he earned it |
| striker | Good. The mallet lies there, the fork is empty |
| die | Good. The open sides say all |
| charger | Good. He stands on a bare tube, the platform lies beside him |
| snapper | Fair. Rubber studs, but no trace of the jaws |
| domino | Repaired: two bent hinge leaves, small, half behind his hands. The open cupboard does the work |
| foldfrost | Repaired: the spring is out, the catch hangs open |
| swingball | Good. The hook is left without its ball |
| bridge | Good. Empty yokes, the planks lie beside him |
| skate | Repaired: torn collars, a soft spring |
| potter | Good. The bare rubber rim |
| pincers | Good, very. A small blue hand was in the big glove all the time |
| jugglers | Repaired: the cord lies snapped over the edge |
| tuba | Good. An empty fork |
| orbiter | Good. The belt lies around him, the cogs are bare |
| scissor | Good. The studs are bare, the bars lie there |
| tunnel | Good. Empty rods in the wheel (only judged) |

Nobody is gruesome, everybody is still himself. Not looked at: lane B, giants and royals in this respect.
