# Slime Lab, play test

Version `f3d87bd` (origin/claude/sweet-johnson-qan2pw). Times are seconds of the automatic player's run from the start (goal at 187 s). Places are x, y, z.

**How it was tested.** No person has played it with a controller here. I drove the real page (640x360, low quality) and the same rules in node:
- the automatic player, plain and 12 times clumsy;
- every jump on the way left out for a second, without the second jump, or late;
- from every step of the way, eight directions walked or jumped at random, and 20 s of standing still;
- the level's own tests of side paths and bosses, and its random button masher.

So the pictures are what the game camera shows, but "a new player will not understand this" is my judgment. Not tested: frame rate, sound, high quality, touch, how long a real first run takes (the plan says 10 to 14 minutes; the automatic player needs 3:07).

**Verdict.** Sturdy, generous and very good looking. Nothing got stuck and nothing fell for ever. Parts 1, 2, 6 and the chute are close to the goal. Part 5 is the weak middle: longest wait, least clear way, a bully seen from behind. Fix findings 1 to 4 first.

## The ten most important findings

**1. The jump into the press room is blind, onto a bully.** Part 3, 59.8 s, from (47.6, 48.7, -74) to (47.6, 43, -79). `level/01-blind-drop.jpg`
SEEN: Punchy is cut off by the lower edge. MEASURED: the landing place is far below the picture at take-off.
Fix: lower and tilt the camera over the last 3 m of the upper belt, so that landing place and Punchy are both in view, or put a step at y 46 between. Punchy should start 4 m further back and only wake when the hero has landed.

**2. Ten or more seconds of nothing on the tower.** Part 5, 100 to 110 s, (49, 61, -137). `level/02-tower-wait.jpg`, `level/part5-every-1.8s.jpg`
SEEN: with Cobra beaten, the hero stands on an empty gray disc until the slime of the west lung has risen. In a second run from the part's start he stood there for at least 13 s. Part 5 is 18 s of waiting out of 30 s, more than any other part, and missing the moment costs a cycle of about 18 s.
Fix: let Cobra's defeat start the rise (his valve wheel falls and turns a pipe). Or halve the low phase in the west lung and put a sponge toy on the tower.

**3. Cobra shows his back.** Part 5, 95 to 105 s. `level/03-cobra-back.jpg`
SEEN: he turns to the hero, the hero stands on the far side, so the camera gets a red box with vents. He fills up to a third of the picture. His face, the best thing about him, never appears in the route pictures.
Fix: let the hero arrive on the camera's side of the tower and place Cobra at the far rim, or swing the camera about 120 degrees for this fight, from the dam.

**4. The first look at part 5 does not say where to go.** 83 to 90 s. `level/04-corks.jpg`
SEEN: the cream corks you can stand on and the cream patches of things under the slime have the same shape and color. Two sponge baskets cover the lower edge. The next goal, the wheel, is at the right edge.
Fix: orange rims and a number of beads on the corks, submerged things darker green, baskets 3 m further from the camera, and turn the camera 20 degrees toward the wheel.

**5. A slime pipe covers the landing at the climax.** Part 6, jump up to the lid, near (-12, 87, -127), about 142 s. `level/05-pipe-over-landing.jpg`
SEEN: for a moment the glass pipe covers the lower half of the picture, feet and landing included.
Fix: let the pipe turn off two meters earlier, or fade what stands between camera and hero.

**6. Poles pass in front of the hero.** Tap pipe at 10 s (part 1) and a chute support at about 160 s. `level/06-poles.jpg`; also the chain at 40 to 45 s and the gates at 55 to 58 s.
SEEN on the chute, where every tenth counts: the hero is almost completely behind the post. MEASURED: hidden for 0.3 to 0.8 s at 56, 57.6, 85, 86, 153 and 164.6 s (some of the hiding shapes may be invisible ones).
Fix: move the chute posts to the outer side and the tap pipe behind the pillar. A general fade for thin posts solves the rest.

**7. A miss high on the big tank costs up to 20 s, with no fall and no checkpoint.** Part 6, from the hook to the lid (steps 15 to 24, 131 to 145 s).
MEASURED: a fall outward costs about 2 to 3 s, because he is put back at once. A fall inward lands alive 9 to 19 m lower, with about 11 to 21 s of climbing to do again, so the harmless looking mistake is punished far more. The checkpoints The cable and The last round do not help, because he did not fall.
Fix: a bouncing sponge or a slime jet on each lower ring that throws him back to the last checkpoint's ring. The same on the wheel in part 5 (10 to 12 s, more if the lung has to come round).

**8. The door to Squeezer is never in the picture.** Part 5, (76, 50.9, -140). `level/08-pump-door.jpg`
MEASURED: in the whole normal run the door is not once visible; it lies against the near wall. The plan says that it is visible for four seconds at lowest slime. As it is, a casual player cannot even wonder about it. The level design's best secret has no hint.
Fix: put a second acid symbol and a red light on the wheel's side, and let the draining slime whirl toward the door, with three beads on the way. Best: move the door to the far wall.

**9. The way into the pump room hides the show.** (81, 51, -140). `level/09-pump-room.jpg`
SEEN: a black wall covers the left third, Squeezer's head is cut off by the upper edge, the friendly cage stands in the front. Two meters further in the room is excellent.
Fix: fade that wall, or hold the camera at (90, 51, -143) as soon as he enters. The gray-green shields need an orange face that shows which way they throw the spray.

**10. The last picture loses the hero.** Goal, 185 to 187 s and after. `level/10-goal.jpg`
SEEN: the hero is hidden behind his own bubble and a white glare, a blank white sheet lies on the floor, and the chute ends on a bare gray deck.
Fix: the bubble at half its size, or him in front of it, camera low and facing him, all freed little ones at his side; a drawing on the sheet, or no sheet.

## The seven questions

### 1. Can you see where to go?
Route pictures every 5 s: `level/route-1.jpg` (0 to 55 s), `route-2.jpg` (60 to 115 s), `route-3.jpg` (120 to 190 s); single places: `places-1.jpg`, `places-2.jpg`.
- Clear: 5 to 40 s, 65 to 80 s, 115 to 190 s. The glowing tank in the first picture is a fine promise.
- Weak: 0 s (hero small, first gap lost among many bright things), 45 s (hero in front of poster and chain, next place far right), 60 s, 83 to 110 s.

### 2. Are the ideas taught, tried, twisted, combined?
| Time | Idea | Safe first try | Twist |
|---|---|---|---|
| 0 | dry sponge throws you up | yes, beside the start | tall soaked one at 10 s |
| 10 | floats drink and sink | yes, short hops | wringing one, 20 s |
| 27 | raft | yes, calm island | small |
| 34 | scale, weight of slime | yes | used once, never again |
| 40 | belts and rollers | half: the first roller already hurts | upper belt with gates, 55 s |
| 57 | Punchy | no, see 1 | |
| 61 | slime lift | yes, but only a ride | sponge holds the door (secret) |
| 68 | his shots become steps | yes, red circle is clear | none |
| 78 | breathing slime, wheel | no safe look, see 4 | second lung, 110 s |
| 114 | tank climb, jets, hook, cable | yes, one after another | filling tank |
| 145 | valve and chute | yes | puddles, beams, crates |

Good order. What is missing is a real *combination*: scale, thrown sponges and lift are each used once and dropped. One place in part 6 where a thrown sponge weighs down a scale would tie the level together.

### 3. Mistakes
- MEASURED: 12 clumsy runs all arrived, 184 to 206 s, 0 to 2 falls, 6 to 9 hits. Each left-out jump cost mostly 1 to 5 s; back on safe ground 0.5 s after a fall. The random button masher was never stuck in two runs of 13 places.
- Falling into slime is quick. Falling outside the pools takes 2.6 to 3.1 s before he is put back, for example west of the throwing ground (73, 55, -91). A little long; stop the fall at 15 m below the last ground.
- More than 15 s lost: only inward falls on the big tank (7), and a missed cycle in part 5 (2).
- Standing still: floats sink after 1.5 to 3 s, fair. On the belts of part 3 he is hit about every 1.6 s until he moves. At the throwing ground he is hit every 2 to 7 s.
- The plain automatic player leaves the chute with 2 of 6 hearts. For a victory ride that is too harsh: let puddles slow him instead of hurting.
- Going back: dropping back to the previous stretch works from parts 1 to 5 (up to 12 m), always onto ground. I did not play a whole part in reverse.

### 4. Hidden paths and bosses
Visibility was calculated for the normal run up to 146 s; "reached and left" comes from the level's own tests unless marked.

| Place | Hint in the normal run | Fair? |
|---|---|---|
| p1 nook behind the start | never in the picture | only for those who turn round; fine, it is a small one |
| p1 drops falling up, loft | 5 s, clear and funny | yes, the best hint |
| p2 pale float, grotto | 11 s, at the left edge | yes |
| p2 pipe to the round island | 16 s | yes |
| p3 shelf under the belt | 7 s | yes |
| p3 perch and rail | 0.4 s | too little; add beads |
| p3 grate, **Guzzler** | 4 s from afar, large on the left in the press room, warm light | yes |
| p4 lift room | 7 s, at eye height during the ride | yes |
| p4 ledge | 4 s | yes |
| p5 grotto, wheel nook, niche | 2, 5 and 18 s | yes |
| p5 round door, **Squeezer** | never | no, see 8 |
| p6 balcony, little sister | 8 and 3 s | yes |

- **Guzzler** (`level/guzzler.jpg`): very good. Face always readable, yellow then red marks on the floor, round pit with nothing in the way, bubble as way out. Passed: beaten in 59 s, made a friend, left halfway, died inside, repeated.
- **Squeezer**: strong idea and room, weak entrance (8, 9). Passed: beaten in 52 s, skipped, died inside, left by the hatch.
- Random mashing inside: up to 12 falls in 80 s in the drain, never stuck.
- Rewards: a lower last climb and open low paths change the level, which is better than beads. READ in the plan and code, I did not see the changed level in pictures.

### 5. Camera
Findings 1, 3, 5, 6, 9 and 10. Also MEASURED: at the hook (130.6 s, (-9.6, 83, -140)) the target is just above the picture. The landing (69.6, 56, -152) is behind a solid shape at 86 s.

### 6. Boring and best
- Boring: the tower wait (100 to 110 s); the raft (27 to 34 s), pretty but nothing to do; the lift ride (61 to 66 s), where only the secret room is of interest.
- Best: the tank climb (114 to 145 s), readable, high and always turning; the chute past everything you climbed (150 to 180 s); stepping sponges into thrown sponges, the clearest play with the material (10 to 25 s, 73 to 80 s). Guzzler would be fourth.

### 7. Looks
- Goo reads at once: thick, glossy, glowing edges. Best material in the level.
- Dry sponge reads as sponge only up close; from the game camera it is a smooth orange loaf, and the tall soaked one looks like a pumpkin or caramel. Fix: larger, fewer holes and a rough outline; less gloss when dry.
- Standing places: violet decks with an orange line are perfect in parts 1 and 2. In parts 5 and 6 the line is gone and gloss turns decks gray to white (110, 115, 130 s). Bring back the line and halve the gloss.
- Looks unfinished: blank tower disc, black slab in the pump room, white glare inside the tank glass at 130 s, blank sheet at the goal, pale crates on the chute without boards or stamps in the distance.
- PEP packs, posters and recycling bins sit well. The PEP machine at 75 s is too big in the front.

## Only read in code or plan, not seen
Rewards after both bosses, the last gag at the goal, bullies who survived turning up as helpers (their own test passes), and hearts gained by sitting beside the shy one.
