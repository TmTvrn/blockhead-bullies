# The whole fight, 53 bullies

`node studies/crew/fights.cjs <name>` plays it in one page with kit/fight.js and kit/burst.js: every mount is hit until its tool flies, he attacks with what is left, surrender, reset, he helps, reset, blows on the face until he bursts, reset, compared with the first picture. The strips are in `studies/crew/dist/fights-<name>.jpg` (not in git, the command makes them again).

**45 work, 8 are broken.** No page errors, everybody surrenders after his last mount, everybody bursts from blows on the face, nothing is left standing after a burst, and every mesh is back on its joint after reset.

## Broken

"tried" means: run with this value through `TRY='...' node fights.cjs`, and the strip looks right. The files themselves are unchanged.

| Bully | What happens | Fix | |
|---|---|---|---|
| bubbler | wrong part: the red hood lid flies, brass ring and glass dome stay and go on blowing | `mounts[0].tool: 'nozzle'` | tried |
| drum | both mounts sit on `body` without a tool: at the second one the whole body flies with his face (66 % of him) | `tool: ['upperL', 'foreL', 'handL', 'stickL']` for the first mount, the same with R for the second | tried |
| gravitydrop | the hook flies and the tray stays hanging in the air without it, until his next clip | `tool: ['hookL', 'trayL', 'gemL']`, the same with R | tried |
| lizard | second mount on `body`: hips, waist and chest fly off, head and tail hang in the air. His CARD only speaks of the pin | take the second mount out | tried |
| marbler | mount on `body` without a tool: 74 % of him flies, face included | `tool: 'latch'`; his acting drops the tube itself | tried |
| piledriver | second mount on `head`: his head flies off with the face. A fist also gets there only 33 % of the time, never while he stands | a joint of its own for the chain eye (shackle) and that as `tool`; set the mount lower, or let him kneel in recover | not tried, needs a new joint |
| thunderloop | mount on `hub` without a tool: hub and face fly out of the hoop | `tool: 'cap'`; his acting rolls the hoop away itself | tried |
| walker | the racks fly, but their lamps go on shining in the air where the barrels were; and a fist hardly ever reaches the racks (standing 0 %, in his clips 3 to 4 %, y 6.3 to 8.2) | put the lamps out while `rackL/rackR.userData.off` is set; bring the racks below y 5 in recover (kneel, or tip over after the salvo) | not tried |

## Mounts a fist hardly gets at

A fist from the front, the corners and the sides, y .8 to 5 (hero of 4 units, with a jump), stopped by the first thing it meets. "Standing" = while he idles, "all" = idle and his first two clips together.

| Bully | Mount | Height y | Standing % | All % |
|---|---|---|---|---|
| walker | 2, `rackR` | 6.4 to 8 | 0 | 3 |
| walker | 1, `rackL` | 6.3 to 8.2 | 0 | 4 |
| boxer | 1, `wheel` | 3.8 to 7.9 | 0 | 21 |
| clawpod | 1, `nut` | 3.5 to 9.4 | 0 | 29 |
| piledriver | 2, `head` | 4.8 to 6.8 | 0 | 33 |
| tunnel | 2, `wheel` | 1 to 9.8 | 0 | 44 |
| bomb | 1, `fuse0` | 5.2 to 7.4 | 100 | 50 |
| dredger | 2, `hook` | 3.2 to 6.6 | 58 | 51 |

Walker is the only one who cannot be beaten this way in practice. For the others the openings exist, but the player has to wait for them: boxer when he dips, clawpod when he squats, piledriver from the front only, tunnel when his wheel brings the clamp down.

## Everybody

| Bully | Result | Reach per mount, standing / all % | Remark |
|---|---|---|---|
| beetle | works | 100 / 94, 100 / 99 | works, but one yoke carries both horns and falls at the second mount; his Disarmed drops horn by horn. Better `tool: 'hornL'` / `'hornR'` (tried, looks right) |
| bomb | works | 100 / 50 | fuse in reach half of the time in his clips |
| boxer | works | 0 / 21 | tool and burst fine. The nut is only in reach when he dips |
| bridge | works | 100 / 100, 100 / 100 | `tough` already drops the second tool, see below |
| bubbler | **broken** | 100 / 83, 100 / 99 | see above |
| carousel | works | 100 / 100 | the whole roof comes down (53 % of him), as meant |
| charger | works | 100 / 100, 100 / 100 |  |
| cindertop | works | 100 / 100, 100 / 100, 100 / 100 |  |
| clawpod | works | 0 / 29, 100 / 88 | collar in reach only when he squats |
| cobra | works | 100 / 100, 100 / 100 |  |
| croc | works | 100 / 100, 100 / 100 | pins are low (y .4 to 1.4) but in reach |
| die | works | 100 / 95, 100 / 98, 100 / 85 | `tough` already drops the second tool, see below |
| digger | works | 100 / 88 | mount is under the floor for part of his clips |
| domino | works | 100 / 100 |  |
| dredger | works | 100 / 100, 58 / 51 | the pail's stream stays after the pail is gone |
| drum | **broken** | 100 / 99, 100 / 97 | see above |
| foldfrost | works | 100 / 89 |  |
| geyser | works | 100 / 100, 100 / 100, 100 / 100 |  |
| gravitydrop | **broken** | 100 / 84, 100 / 94 | see above |
| guzzler | works | 100 / 100, 100 / 100 |  |
| hopper | works | 100 / 77, 100 / 76 | high jumps take the shins away, that is his move |
| jugglers | works | 100 / 93 |  |
| lizard | **broken** | 100 / 93, 100 / 98 | see above |
| magma | works | 100 / 96, 100 / 96 | the missing head still fires |
| magnet | works | 100 / 100 |  |
| mantis | works | 100 / 100, 100 / 100 | `tough` already drops the second tool, see below |
| marbler | **broken** | 100 / 100 | see above |
| orbiter | works | 100 / 100 |  |
| piledriver | **broken** | 100 / 100, 0 / 33 | see above |
| pincers | works | 100 / 100, 100 / 100 |  |
| potter | works | 100 / 100 |  |
| pounder | works | 100 / 100, 100 / 95 | small rest of the idle swing after reset |
| punchy | works | 100 / 93 | the whole boxing arm falls (48 %), as meant |
| quakehammer | works | 100 / 92, 100 / 92 |  |
| ribcage | works | 100 / 100, 100 / 100 |  |
| roller | works | 100 / 97, 100 / 97 | `tough` already drops the second tool, see below |
| saw | works | 100 / 100, 100 / 100 | sparks and swish stay where the lost blade was |
| scissor | works | 100 / 100, 100 / 100 |  |
| shellroll | works | 100 / 100, 100 / 99 | `tough` shows the pin already out although it is only loose |
| siphon | works | 100 / 70 | was out of reach (3 %); lowered and given a bigger mount this round |
| skate | works | 100 / 100, 100 / 100 | the arc still jumps to the missing coil |
| slinger | works | 100 / 100, 100 / 100, 100 / 100 | goes on cranking without the key |
| snapper | works | 100 / 100, 100 / 100 |  |
| springsurge | works | 100 / 100 |  |
| squeezer | works | 100 / 100, 100 / 91 | `tough` already drops the second tool, see below |
| steamjaw | works | 100 / 100, 100 / 100 |  |
| striker | works | 100 / 100 |  |
| sweeper | works | 100 / 100, 100 / 100 |  |
| swingball | works | 100 / 100 |  |
| thunderloop | **broken** | 100 / 100 | see above |
| tuba | works | 100 / 100 |  |
| tunnel | works | 100 / 94, 0 / 44 | new tools this round: one clamp drops the rollers, the other every second petal. Picture differs after reset only because his wheel goes on turning |
| walker | **broken** | 0 / 4, 0 / 3 | see above |

## For whoever builds the fight

- `tough` is meant to play `disarmed`, but in its 1.4 s the second tool already falls in die, bridge, roller, mantis and squeezer (its sponge). Play only the first beat, or give them an act `tough`.
- The acting does not know which tool is gone. burst.js now sets `joint.userData.off = true` from `toolOff` to `reset`: ask it before a jet, spark or lamp starts from that joint (cobra does). Open in saw, magma, dredger, skate, slinger, walker.
- Show the helper only after `burst.reset()`, otherwise his tools are still missing.
- A bully whose wheel, chain or lava keeps moving does not come back to the same picture. That is not a fault.
