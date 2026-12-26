# The whole fight, 53 bullies

`node studies/crew/fights.cjs <name>` plays it in one page with kit/fight.js and kit/burst.js: every mount is hit until its tool flies, he looks tough, attacks with what is left, surrender, reset, he helps, reset, blows on the face until he bursts, reset. Then every mesh and joint must be as before, and the picture too. The strips go to `studies/crew/dist/fights-<name>.jpg` (not in git, the command makes them again).

**50 work, 3 are broken. 1 hard to reach by the rule for reach.**

## Broken

| Bully | What happens | Fix |
|---|---|---|
| drum | mount 1 (body): his face flies off with "body"; mount 1 (body): "body" is 66 % of him | `tool: ['upperL', 'foreL', 'handL', 'stickL']` for the first mount, the same with R for the second (tried, looks right) |
| marbler | mount 0 (body): his face flies off with "body"; mount 0 (body): "body" is 74 % of him | `tool: 'latch'`; his acting drops the tube itself (tried, looks right) |
| thunderloop | mount 0 (hub): his face flies off with "hub" | `tool: 'cap'`; his acting rolls the hoop away itself (tried, looks right) |

## Hard to reach

The rule (PLAN.md): a fist from the front, the corners or the sides, y .8 to 5, gets at every mount at least 30 % of the time, or once for 1.5 s without a break after his main attack. Measured while he idles and in his first two clips.

| Bully | Mount | Height y | In all % | Longest opening after the attack | What to do |
|---|---|---|---|---|---|
| boxer | 1, `wheel` | 2 to 7.9 | 23 | 1.25 s | let him hang low a little longer after the punches: his opening lacks a quarter of a second |

These pass only through the opening after the attack: clawpod (`nut`, 2.25 s), walker (`rackL`, 3.75 s), walker (`rackR`, 3.50 s). Do not shorten their recover.

## Everybody

"Tough" is what the first of two lost tools leads to: seconds of `disarmed` that may be played before it would drop the next tool, or `gasp` instead.

| Bully | Result | Reach per mount, standing / in all % | Opening after the attack | Tough | Remark |
|---|---|---|---|---|---|
| beetle | works | 100 / 94, 100 / 99 | 2.2 s, 3.0 s | 1.50 s | one yoke carries both horns and falls at the second mount; better `tool: 'hornL'` / `'hornR'` (tried) |
| bomb | works | 100 / 50 | 0.0 s | - |  |
| boxer | works, **hard to reach** | 0 / 23 | 1.2 s | - |  |
| bridge | works | 100 / 100, 100 / 100 | 2.8 s, 2.8 s | gasp |  |
| bubbler | works | 100 / 82, 100 / 99 | 3.8 s, 5.5 s | 1.50 s | the red hood lid flies, ring and dome stay; better `mounts[0].tool: 'nozzle'` (tried) |
| carousel | works | 100 / 100 | 5.5 s | - | the whole roof comes down, as meant |
| charger | works | 100 / 100, 100 / 100 | 6.0 s, 6.0 s | 1.50 s |  |
| cindertop | works | 100 / 100, 100 / 100, 100 / 100 | 6.5 s, 6.5 s, 6.5 s | 1.50 s, 1.50 s |  |
| clawpod | works | 0 / 29, 100 / 88 | 2.2 s, 3.0 s | 1.50 s |  |
| cobra | works | 100 / 100, 100 / 100 | 2.2 s, 2.2 s | gasp |  |
| croc | works | 100 / 100, 100 / 100 | 4.5 s, 4.5 s | 1.50 s |  |
| die | works | 100 / 95, 100 / 98, 100 / 85 | 2.2 s, 3.8 s, 1.2 s | gasp, 1.50 s |  |
| digger | works | 100 / 88 | 3.2 s | - | mount is under the floor for part of his clips |
| domino | works | 100 / 100 | 4.2 s | - |  |
| dredger | works | 100 / 100, 58 / 41 | 2.2 s, 0.2 s | 1.50 s | if the hook is hit first, the pail would hang without it: `tool: ['hook', 'pail']` for the hook (not tried) |
| drum | **broken** | 100 / 99, 100 / 97 | 2.2 s, 2.2 s | 1.50 s |  |
| foldfrost | works | 100 / 89 | 2.0 s | - |  |
| geyser | works | 100 / 100, 100 / 100, 100 / 100 | 2.8 s, 2.8 s, 2.8 s | 1.50 s, 1.50 s |  |
| gravitydrop | works | 100 / 84, 100 / 94 | 3.5 s, 6.2 s | gasp | the tray hangs in the air without its hook until his next clip; `tool: ['hookL', 'trayL', 'gemL']`, the same with R (tried) |
| guzzler | works | 100 / 100, 100 / 100 | 2.2 s, 2.2 s | 1.50 s |  |
| hopper | works | 100 / 77, 100 / 76 | 3.0 s, 3.0 s | 1.50 s |  |
| jugglers | works | 100 / 93 | 4.2 s | - |  |
| lizard | works | 100 / 93, 100 / 98 | 7.8 s, 7.8 s | 1.50 s | second mount on `body` throws hips, waist and chest, the head hangs in the air; take that mount out (tried) |
| magma | works | 100 / 96, 100 / 96 | 3.8 s, 3.8 s | 0.60 s |  |
| magnet | works | 100 / 100 | 2.2 s | - |  |
| mantis | works | 100 / 100, 100 / 100 | 6.2 s, 6.2 s | 0.57 s |  |
| marbler | **broken** | 100 / 100 | 9.5 s | - |  |
| orbiter | works | 100 / 100 | 3.2 s | - |  |
| piledriver | works | 100 / 100, 100 / 68 | 3.8 s, 2.8 s | 1.50 s |  |
| pincers | works | 100 / 100, 100 / 100 | 4.5 s, 4.5 s | gasp |  |
| potter | works | 100 / 100 | 4.5 s | - |  |
| pounder | works | 100 / 100, 100 / 99 | 6.0 s, 6.0 s | gasp |  |
| punchy | works | 100 / 93 | 2.8 s | - | the whole boxing arm falls, as meant |
| quakehammer | works | 100 / 92, 100 / 92 | 7.5 s, 7.5 s | 1.50 s |  |
| ribcage | works | 100 / 100, 100 / 100 | 2.8 s, 2.8 s | gasp |  |
| roller | works | 100 / 97, 100 / 97 | 8.8 s, 8.8 s | gasp |  |
| saw | works | 100 / 100, 100 / 100 | 1.5 s, 1.5 s | 1.50 s |  |
| scissor | works | 100 / 100, 100 / 100 | 7.0 s, 7.0 s | 1.50 s |  |
| shellroll | works | 100 / 100, 100 / 99 | 4.0 s, 4.0 s | 0.63 s |  |
| siphon | works | 100 / 71 | 1.5 s | - |  |
| skate | works | 100 / 100, 100 / 100 | 5.5 s, 5.5 s | 1.50 s |  |
| slinger | works | 100 / 100, 100 / 100, 100 / 100 | 3.0 s, 3.0 s, 3.0 s | 1.50 s, 1.50 s |  |
| snapper | works | 100 / 100, 100 / 100 | 4.8 s, 4.8 s | 1.50 s |  |
| springsurge | works | 100 / 100 | 5.0 s | - |  |
| squeezer | works | 100 / 100, 100 / 91 | 3.2 s, 1.2 s | 1.13 s |  |
| steamjaw | works | 100 / 100, 100 / 100 | 6.5 s, 6.5 s | 1.50 s |  |
| striker | works | 100 / 100 | 4.5 s | - |  |
| sweeper | works | 100 / 100, 100 / 100 | 5.5 s, 5.5 s | gasp |  |
| swingball | works | 100 / 100 | 3.0 s | - |  |
| thunderloop | **broken** | 100 / 100 | 7.5 s | - |  |
| tuba | works | 100 / 100 | 3.8 s | - |  |
| tunnel | works | 100 / 94, 0 / 44 | 5.2 s, 4.8 s | 1.50 s |  |
| walker | works | 0 / 17, 0 / 15 | 3.8 s, 3.5 s | 1.50 s | kneels after the salvo: racks can be hit there, and only there |

## For whoever builds the fight

- Measure `fallTimes(rig, acting, m.mounts, seconds of his act 'disarmed')` once per kind of bully and give it to makeFight as `falls`. The event `tough` then says what to play and how long: `{ time, play, until }`.
- After `toolOff` nothing comes out of the lost tool any more: burst.js silences `me.fx` and `me.live` there until `reset`. What an acting draws itself it leaves out by asking `joint.userData.off`.
- Walker's recover lasts 4.65 s (`SPENT` in his acting.js). His racks can only be hit there.
- Show the helper only after `burst.reset()`, otherwise his tools are still missing.
- Lava, wheels and chains go on moving, so some never come back to the very same picture. The tool allows for that: it compares with eight pictures from before the fight.
