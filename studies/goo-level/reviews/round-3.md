# Round 3: six fresh critics on commit cf83d2d, December 26

Paths are the old ones, from before the clean-up; `README.md` says where things live now. Severity 1 = must, 4 = small.

---

The slime, sponges, corks, raft, dominoes, wringing and drain film move well, close to the Astro Bot bar. The weak point is the metal. The scale, lift, stirrer pads, spoon seat and wheel pans follow his weight but do not answer his body: the tops I measured move 0.000 m when he lands at 13 m/s. Two transitions also break the feel. The camera jumps to 30-50 m/s within a frame or two at zone changes, and after a fall or a lost life he simply stands there again, without a sound. One old piece of the chase visibly pops back beside the chute. All of this can be fixed with one shared landing spring, one camera ease and a few hours of small work. I checked a full bot run (276 s, 0 falls), landing and punch probes, and five picture strips. Sound was checked in code only, not heard.

**Good, keep:**

- Sponges: squash on landing, a fist dent that stays about 2 s, overshoot, drips, and the big spurt from all pipes when the valve sponge is wrung. Leave the numbers alone.
- Floats and corks answer a 13 m/s landing with a 0.26-0.39 m dip and a real spring. The raft dips 0.19 m and lifts its nose on a jet. This is the model for every other platform.
- Dominoes: dip, tone, beads hopping, and a clear chime when punched.
- The lung (0.6 s wind-up with horn lamps) and the seams warn honestly before they act. Seam lids fly off with their own tumble.
- The spoon launch: spark ring while loading, arm whipping up, wobble afterwards, and the camera opening up to show the way ahead.
- The drain film and the chute sliding into place piece by piece, then the first bend of the slide with chevrons and spray under his soles.
- The falling-into-slime moment itself: crown, rings and burp bubble. Only the return needs work.
- Old findings really solved: raft bars are real, the raft motor pays quick punches, machines have tooth and motor sounds under a rider, and the lift's parts can be read in one picture.

### [2] lead: Camera jerks at zone changes, all the way through the level. When he crosses a border the view goes from calm to a fast swing within one or two frames, often in mid-jump, when he needs to judge his landing. Worst places: start of the slide (8.4,86.2,-120.3), the drop to the west lung (45,60.8,-134.8), stepping off the exam wheel (51.2,63.9,-152.5), leaving the cable (15.6,82,-135.2), the bridge to p6 (12.3,64.1,-127.4), and p3 start (0,43,-81.4).

**Do:** Ease the wanted zone values, not only the camera. Keep a blended yaw, pitch and dist, moved by a critically damped spring (about k 16, c 8 for yaw) with yaw acceleration limited to about 500 deg/s2 and yaw speed to about 90 deg/s. While he is in the air, delay a yaw change of more than 25 degrees until landing or 0.4 s, whichever comes first. Set the slide to start its turn while he is still on the lid approach. The shared Roam class is outside this folder, so do it in the level's own camera wrapper. Done when no eye-speed step exceeds 8 m/s per frame in a full bot run, except cuts.

**Seen:** Bot run, change of camera eye velocity in one frame: slide 50.5 m/s, west lung 38.7, wheel 37.5, bridge 28.9, cable 26.6, raft 25, p4.7 22.7, p3.16 22, p3.0 20. Yaw track off the cable: -212 deg at t 200.82, -214 at 200.89, -226 at 200.96, -236 at 201.02, so about 170 deg/s almost at once, in the air. Slide: -492 to -574 deg in 0.66 s.

### [2] lead: Coming back after slime or a lost life is flat. At the p2 start deck (0,35.6,-23) he falls in with a fine splash, then simply stands in the middle of the deck in his idle pose with a small puddle under his boots. There is no jump, drop, landing or sound. It is the moment a struggling player sees most often.

**Do:** Bring him back in a slime bubble. Place him 1.4 m above the safe spot with vy 0 in a round slime bubble, hold 0.12 s, let it burst (splat particles, existing plop or pop sound, small ring), then let him fall and land with the normal land squash. Total 0.35-0.45 s, controls live from the burst. Use the same arrival with a brighter sound and a lamp flare for restart at a checkpoint. Add 'respawn' and 'restart' to HEAR in view/sound.js (owner F supplies the entry).

**Seen:** Picture strip at the deck: fall, splash, then a static idle pose about 0.65 s later. The game's respawn code sets him straight on the ground with h.land = 0. The HEAR table in view/sound.js has no 'respawn' or 'restart' entry. Return after a lost life was read in code only, not seen in a picture.

### [2] p123: The big scale does not feel his body. He drops on the brass pan (-3.4,35.3,-73) at 13 m/s and the pan, its chains and the beam stay perfectly still. Only later does it begin its ride. The p3 pan (47.6,48.7,-76.9) also has no landing dip, only its slow ride. A balance is the one machine that must answer weight at once.

**Do:** Add a small spring on top of the ride: on landing s.bv -= min(3, power * 0.16); s.b += s.bv * dt; s.bv += (-120 * s.b - 11 * s.bv) * dt; top = ride + s.b. That is a dip of about 0.15-0.2 m and one overshoot. Give the beam the same impulse, so the other pan hops the opposite way 0.06 s later, and swing the chains +-4 deg (k 26, c 1.5). At the upper end replace the snap with a 0.05 m overshoot and a clack.

**Seen:** Landing comparison with and without him: p2 pan difference 0.000 m at 0.1, 0.2, 0.4 and 0.8 s; p3 pan -0.026 m at 0.1 s. For comparison: float -0.26 to -0.39 m, raft -0.185 m. Picture strip of the landing on the p2 pan: pan and chains identical in all three frames.

### [2] p45: The lift is the stiffest machine in the level (77.6,43 to 55,-83.5). The cage does not move when he drops into it, starts upward already at speed, falls from rest to full speed in one frame when the grate opens, and then crawls for about two seconds over the last half metre at each stop while the player waits.

**Do:** Give the cage its own velocity. Up: 0.12 s sag of 0.08 m, then acceleration at most 6 m/s2 to 3.4 m/s. Down: 0.2 s creak and sag, then at most 12 m/s2. Brake with v = sqrt(2 * 5 * distance) in place of the proportional tail, 0.06 m overshoot, clack and lamp. Landing spring k 120, c 11, dip about 0.12 m, and swing the chain a little. This saves about 3 s of waiting. Done when no frame changes speed by more than 0.3 m/s, except a landing or stop.

**Seen:** Solid speed at 60 Hz: 0 to -5.0 m/s in one frame at t 105.7; first upward frame already 1.8 m/s. From y 48.45 to 49 takes about 2 s, from 54.46 to 55 about 2 s. The bot stands still at the lift for 4.3 + 3.5 + 4.5 s. Landing at 13 m/s: 0.000 m. Cause: v = clamp((to - was) * 2.2) in parts/p4.js, with no acceleration limit. The picture strip shows no dip.

### [2] finale: The three loose grates of the chase pop back beside the chute. About half a second into the slide, near (1.3,77.3,-117.7), grates that fell away long ago jump up to their places in one frame, 9-12 m from him. It looks like a loading error in the first bend of the best ride in the level.

**Do:** In parts/p6-chase.js do not reset the loose grates once L.flags.drained is set: keep on = false and hidden. If they must reset for a retry, do it only when he is more than 40 m away or behind the closed veil.

**Seen:** Bot run at t 236.68: tops 43.4 to 76.3, 44.4 to 77.3 and 45.2 to 78.1 in one frame, hero at (4.0,85.3,-113.4), L.chute.on = true. In the slide picture strip the cream grate appears at the right edge about 1 s after the start.

### [2] p45: West lung stirrer pads (42.5,58,-131): he drops more than four metres onto a pad that is meant to float in slime, and it takes the hit like a concrete block. There is no dip, tilt, ripple or splash. The corks one room earlier bob beautifully, so this feels like a bug.

**Do:** Use the cork spring already in parts/p5.js: bv -= min(3.2, power * 0.16), k 60, c 5, dip limited to about 0.3 m. Apply it to the pad that was hit and half with opposite sign to the pads across, so the whole cross rocks. Tilt the view up to 5 deg toward him and emit one splash and a slime ring at the rim.

**Seen:** In the bot run he lands there at 21 m/s; the landing probe at 13 m/s gives 0.000 m. The top is set as s.top = west.y + 0.6 in parts/p5.js, and the stirrer view only follows pool height and turning angle.

### [3] lead: Soft and hollow things sound and spark like stone when punched. The fist stops at the orange foam wringers on the p3 belt (14.2,43,-83) and (19.6,43,-83), at the log rollers (24.4,43,-76) and the gate wringer (34,48.7,-72), and stone sparks fly while the foam stays round. The same clink comes from the big tank's glass (0,84,-119), which should ring and ripple.

**Do:** In the level's event layer change the kind of a clink by the struck solid's skin or role. Foam: squish sound, no sparks, a 0.12 m dent at the hit point recovering over 0.4 s, or a radius pulse of 6% with k 140, c 10, plus 6 drips. Tank glass: low gong, ring ripple on the slime behind the glass, 8 bubbles. Metal keeps the clink. Owners goo and finale supply the dent and the ripple.

**Seen:** Punch probe: wringers 1 and 2, gate wringer, log roller, p6 tank glass all give clink with kind 'stone'. Picture strip of the punch at the belt wringer: the roller's shape is unchanged in all frames. Suspected, not measured: the raft's foam bars do the same.

### [3] finale: The two valve wheels promise a job and stay dead under the fist. At the great valve in the middle of the lid (0,87,-130), the thing the whole level is about, a punch gives a stone clink and the wheel does not move. A player who runs there first learns nothing about the sponges that must be wrung.

**Do:** Make a blocked wheel answer. On a hit turn it 8 deg and spring back (k 180, c 9), with the existing stuck creak, slime spitting from the hub, and lamps blinking twice along the pipes toward the sponges still full. That turns a dead hit into the hint. Done when each punch gives turn, creak and pipe lamps within 0.1 s.

**Seen:** Punch probe from (2.6,87,-130): only clink:stone at (0.7,87.9,-130.2), no thing event, and no change in the wheel's turn.

### [3] p45: The sound horn of the lung, big, open and right beside the sponge at (61.2,55.6,-132), does nothing when he punches it. It even stands within arm's reach of the job in hand, and it is the most inviting shape in the room. The fist goes through as if it were air.

**Do:** Add a target at the horn's mouth. On a hit: bell wobble 10 deg (k 90, c 5), a short toot from the existing horn sound at a pitch that rises for three quick hits, a puff of slime drops, and three beads the first time.

**Seen:** Punch probe from (62.8,55,-129) and (62.9,55,-129.2): no event at all. In the picture strip his fist enters the mouth of the horn and nothing moves.

### [3] light-sound-little: Checkpoint lanterns ignore the fist. There is one beside every checkpoint, with a sponge cushion and a glass bulb that already squash and sway nicely when they light up. Hitting one, which every player tries, gives no sound and no movement.

**Do:** makeChecks already has the spring (o.v, o.s) and the sway (age). Add a level target per lamp, or a check of 'swing' within 1.2 m, and on a hit set o.v = -7, restart the sway, flare the light 30% for 0.3 s, play squeak plus a glass ting, and emit 4 drips. It must not light an unlit checkpoint or change the save.

**Seen:** Punch probe at the p2 lantern beside (0,35.6,-23): no event. In view/things/little.js the spring is only kicked when c.rung turns true.

### [3] p45: The spoon seat at p4 and the four pans of the exam wheel (54 to 65,-,-152) do not take his weight. The spoon should be the clearest wind-up in the level, but the seat hardly sinks before it throws him. The wheel pans hang from pins and yet stay rigid when he jumps on.

**Do:** Spoon: on landing dip 0.18 m at once (k 120, c 9), then draw down to -0.55 m over the 0.62 s load with a growing tremble of 0.03 m, hold 0.08 s, fire. Bend the arm in the view by the same amount. Wheel pans: landing dip 0.12 m, plus a swing of +-6 deg (k 26, c 1.5) from his side speed, view only so that footing stays fair.

**Seen:** Landing probe: spoon seat 0.000 m, wheel pan 0.000 m apart from the wheel turning faster. The load lowers the seat by only 0.2 m over 0.62 s. In the spoon strip the first two frames, 0.1 s apart late in the load, show the same arm shape.

### [3] finale: The jet-borne cork of the dance (-5.6,66 to 72,-118.5) and, by code, the cork of the chase ignore his landing, though the same looking cork in the east lung dips a third of a metre. The loose ledges and the gondola only sink slowly and never come back up. High above the hall this makes the climb feel less alive than the room before.

**Do:** One shared landing spring for both corks: k 60, c 5, dip 0.25-0.3 m, with the jet below spreading and spitting for 0.2 s. For loose ledges and the gondola replace the first-order follow with k 90, c 8 (dip 0.14 m, one overshoot). Gondola also sways 3 deg around its hook.

**Seen:** Landing probe at 13 m/s: dance cork no dip, loose ledge -0.10 m and gondola -0.076 m, both as a slow slide with no overshoot; east lung cork -0.306 m. The chase cork was judged from code (position only), not measured.

### [3] finale: In the drain film the crates on the new chute pop into being. The chute itself slides into place beautifully, then two stacks of cream crates are suddenly there on the finished track in the middle of the picture, with no drop and no bounce.

**Do:** In view/chute.js stop showing all crates and props at t0 > 2.4. Let each fall in from 5 m above, starting 2.0 s + 0.04 s per crate, 0.35 s fall, landing squash 0.8 with return (k 200, c 14) and a small dust puff. Puddles grow from size 0 over 0.3 s, and the striped log rolls in from the side. At most three quiet wooden knocks in total.

**Seen:** Film strip: no crates on the lower bend in one frame, two complete stacks in the next, 0.1 s later. Code: 't0 < 2.4 continue' for crates and 'p.g.visible = t0 > 2.4' for props.

---

The hidden places are now a real strength. From the main way one usually sees a friend, a bead trail or a jar first, and the map shows where something is missing. The frame around the game is a round behind the level.

Three things hold it back:
1. A gamepad can neither start the game, nor leave pause, nor close the last card.
2. "Go on" brings back both beaten bosses, locks their friends away again and loses beads and spared bullies.
3. The goal deletes everything found. The map shows the holes, but they can only be filled in one perfect run from zero.

Finding everything gives a full crowd at the door, up to four golden ones, and a sponge hat for beating both bosses. All 18 friends and all stars together trigger nothing of their own.

Round 2 in my lens: the friends' half circle behind his back and the card without empty places are solved. Saving is only half solved.

Method:
- Live page without ?still, with bullies, decor, scenery and light left out for speed. After loading I switched drawing off, so menu, focus, saving and pad logic are exact.
- Pad and touch were simulated: no real pad, phone, MacBook, full screen or loudspeaker was tested.
- Hidden places were looked at in still pictures and in code. Not every path was walked by hand. The pit, the pump room, the sister tank and the wringer places were not looked at in pictures this round.

**Good, keep:**

- Hints without words: from the thrower's island (77,55,-107.7) the friend on the ledge stands at the right edge of the picture. From Cobra's island one sees the jar in the west niche, and from the first deck of the breathing room the friend in the grotto. The unhinted ledge from round 2 is solved.
- The map idea: six stations with pictures one remembers, the green chute home, two cellars with the bosses, and dashed holes in the shape of whoever is missing. How a boss ended (smile or crosses) reads at once. Keep the drawing.
- The final picture with all friends in tiers round the hero before the open golden door, with garlands and confetti. It visibly grows with what was found.
- The sponge house in the part 2 grotto (-36,35.2,-38), the hanging deck of part 1 (-25.6,43,-17) with its view over the way ahead, and the goo twin who apes him. These are places and jokes, not just bead stores.
- Friends no longer cover the hero after a return: they stand to his sides.
- Pause sheet by keyboard: Escape opens and closes it, focus lies on the big button with a clear white ring, 'Really? Press again' protects the run, and the sheet fits at 1440x900, 960x600 and 390x780.
- Touch layout at 844x390: stick, three named buttons (92x62) and pause do not overlap, the text changes for thumbs, and tapping Jump and the card buttons works.

### [1] lead: A gamepad cannot start the game and cannot leave pause. In the first menu A and Start do nothing. In the game Start opens the pause sheet, and then no pad button works any more: the player has to reach for mouse or keyboard. A pad is the natural choice for a platformer on a MacBook.

**Do:** In view/main.js take the pad reading out of steer() into its own pads() and call it at the start of every step(), also while playing is false. In a menu: d-pad or stick moves the focus through the visible buttons, A clicks the focused one, B or Start goes on. Take the first connected pad with [...navigator.getGamepads()].find(Boolean) instead of slot 0. Show a pad line in the menu text as soon as one is connected.

**Seen:** Live page with a simulated pad. First menu, A then Start: body class stays 'menu', clock 0. In the game Start gives 'menu'; Start again and A leave 'menu' and the clock at 3.3. Cause: step() calls steer() only if (playing || bot), and steer() is the only place that reads the pad, so 'playing ? press : menu(false)' never runs. Not tested with a real pad.

### [1] bullies: 'Go on' brings beaten bosses back. Whoever has beaten Guzzler (48,14,-106) and Squeezer (92,51,-152) and reloads finds both awake with full strength, the moat and the acid channel full again, 'nap' back in his jar and 'moss' (103.6,48.3,-132) under acid. The map still shows both bosses as done. The missing friend can only be fetched by beating the boss a second time, and that second fight can overwrite 'friend' with 'burst'.

**Do:** Give L.load one event at its end: L.emit('loaded'). In parts/drain.js, if L.flags.guzzler is set: boss over and away (or sitting there spared), taps off, moat at P.y - 3.4 at once, lost.jar = false. In parts/pump.js, if L.flags.press is 'off': boss over, locks done, acid at 47.2, and workers who are not free yet are freed. In parts/p5.js the gutter already follows the flag. Lead: put the call into sim/world.js and a boss case into play/save.mjs.

**Seen:** Node: both bosses ended, save, load in a new level, 6 s later: flags guzzler 'friend' and press 'off' are kept, but both beaten = false. The moat is at 13.45 instead of 10.60, the acid at 50.35 instead of 47.20, and nap.jar = true. Standing in the pit without moving for 20 s then costs two hits (6 to 4 hearts).

### [1] lead: The goal throws away everything found. As soon as he has won the save is deleted, and 'Again' starts with 0 of 18 friends and 0 stars. The card shows exactly where something is missing, but nobody can go and get it. After 'Look around' the lab is drained, and nothing found then is kept. The strongest pull for a second run, which Mario and Astro Bot live on, works against the player: the only way is one perfect run of 10 to 15 minutes.

**Do:** Keep two things in storage: the run (as now) and an album { friends, found, bosses, best beads, best time } that is only ever added to, also on 'won'. The map draws from run plus album, with album finds slightly paler. The card gets 'Fetch the rest' in place of 'Again': it starts a new run at a station chosen on the map, L.restart(first checkpoint of that part), offered for every part already reached. L.checks and the ?from= switch already do this.

**Seen:** Live page: after L.win() localStorage 'slime-lab' is 'none', and still 'none' after freeing another friend when looking around. Code: put = L.won ? keep.write(null) : ...; 'Again' is location.reload(). Node, automatic run on the main way: 1 of 18 friends, 0 stars, 201 beads. After the win the automatic player falls 13 times in 90 s in part 2 and gets stuck at the start of parts 3 to 6.

### [2] light-sound-little: The last card ignores keyboard and pad. Space, the button everybody has under the thumb, makes the hero jump behind the card, even when 'Look around' has the focus. On the pad A does the same, and nothing closes the card. Escape opens the pause sheet on top of it, and closing that leaves the card standing.

**Do:** In hud.js finish(): the focus is never set, because ctx.still is the building word from view/kit.js (a function, always true). Ask new URLSearchParams(location.search).has('still') instead, or let the lead pass ctx.frozen. In main.js: while body has the class 'won', no game keys and no preventDefault for Space; Escape and pad B close the card (export close from hud), pad A clicks the focused button.

**Seen:** Live page: when the card comes, the active element is BODY, and a hook on focus() shows it was never called for 'stay'. Space with focus on 'stay': jumps 1 to 2, card still 'on'. Pad A: jump, card 'on'. Enter with focus set by hand closes it.

### [2] lead: Going on costs beads and forgets who was spared. All beads paid by bullies, the duck, the overflow tubes and the goo twin are gone after a reload, and with them possibly a golden little one. The spared bullies are gone too, so nobody comes back to help later or waves at the goal.

**Do:** In L.save add beads: L.beads and survivors: L.flags.survivors. In L.load set L.beads = o.beads ?? o.gems.length and L.flags.survivors = o.survivors ?? {}. Mark those bullies as over in the 'loaded' event so that they are not met a second time and do not pay again. Repair play/save.mjs: it compares n.beads with o.beads, and both are undefined, so the test can never fail.

**Seen:** Node, automatic run, saved and loaded at each checkpoint: The scale 38 to 33 beads, The breathing room 83 to 69, The big tank 99 to 80, The valve 140 to 121. Survivors before 'slinger4', after nobody. save.mjs still reports 'all kept'.

### [2] light-sound-little: Finding everything has no moment of its own. The sponge hat on the door needs only the two bosses, and golden ones need only beads. All 18 friends and all stars add bodies to the crowd and full icons, nothing else. Whoever has done the hardest thing in the level sees the same final joke as somebody who skipped twelve friends.

**Do:** One clear prize, checked in finish(): all friends and all hidden places found. The map closes its ring: the chute line runs round once in gold, every station hops in turn with a rising xylophone tone, and the card gets a gold rim. At the door the friends climb into one tower with the last one on the hero's head (the tower already exists in finds.js). Keep it in the album, so that the gold rim also shows in the first menu.

**Seen:** Search over parts, view and sim: nothing asks whether all friends or all places are found. The only condition is both = L.flags.guzzler && L.flags.press === 'off' in parts/slide.js. Final picture with all 18 friends and 430 beads looked at: crowd and hat, no further event.

### [2] light-sound-little: On a phone held sideways, the way one plays, the pause sheet has no map at all. During the run a phone player never sees where he is or what is missing, only on the last card.

**Do:** Drop the rule '#menu .map{display:none}' below 480 px height. Use two columns there: map on the left with max-height 78vh, on the right title, 'Go on' and the three small buttons in a column. Leave the control text out once the clock is over 1.

**Seen:** Live page, pause at 844x390: title, text and four buttons, no map. The last card at the same size shows the whole map and is readable. Rule in the CSS of view/hud.js, @media (max-height:480px).

### [3] finale: The hat gag for beating both bosses is cut off by the upper edge of the picture. The swollen sponge on the door shows only its lower half, just when the reward for the two hardest fights should be seen whole.

**Do:** In parts/slide.js, goal: for 'both' raise lift from 2.3 to about 3.4 and dist from 11.5 to 13.5, or let the hat sit lower (y 5.75 to about 5.1) and swell less upward. Check at 960x540, 1440x900 and 844x390 with hat and card.

**Seen:** Still page 960x540, both bosses done, about 6 s after winning: the hat is cut by the upper edge in both later pictures, before and after 'Look around'.

### [3] light-sound-little: '/ 492' beads promises something that cannot be reached and does not add up. At the fork of the chute one takes either the upper or the lower beads. On the other hand gifts from bullies, duck, tubes and twin count on top without being part of the 492. The number says neither 'full' nor what is missing.

**Do:** Show the four golden ones as the goal instead: always draw four places on the card, empty ones as dashed holes, and beside them only the number of beads, without a total. That says without words 'one more hundred, one more golden fellow'.

**Seen:** Counted in node: 492 beads in the level, 14 of them on the upper lane and 14 on the lower lane of the fork (s 123 to 157). Automatic run: counter 201 with only 179 level beads taken. pay() raises L.beads without a bead of the level.

### [3] light-sound-little: The map loses its reading where most is hidden. In the pump room cell five holes overlap each other and poke out over the frame. The five icons under the lungs run into one chain. On the dark pause sheet the dotted ways to the two cellars cannot be seen, so the boss boxes float without any link to a part.

**Do:** Icons at scale .78 inside the cells and the cell 14 units wider. Under a station with more than three icons use two rows (3 + 2) and move the lower stations up by 12. In the menu draw the cellar ways in #d9b8ea instead of #3a1a4c (a class and one CSS rule).

**Seen:** Pictures of pause and card at 1440x900, 960x600, 844x390 and 390x780: overlap in all of them. Cellar lines visible on the cream card, not on the pause sheet. Code: grid 22 x 19 for icons about 20 wide, step 104/5 = 20.8 for five icons.

### [3] light-sound-little: The star for the goo twin disappears after a reload. He is the best-hidden joke of the level, and exactly his trace on the map is lost, although it is saved.

**Do:** In hud.js, restore the list 'extra' from L.found: every id that places() does not know gets a star. Save the part with it (found as [part, id]) or fix the twin's star to one place, for example beside the start.

**Seen:** Live page: 'goo twin' found, pause shows two stars at station 1. After reload and win the card shows one star there. Cause: 'extra' is only filled by the live event 'secret'.

### [3] lead: The words of the first menu do not teach. 'hand-up' is a word from our workshop. On a computer nobody learns what the clap is for, although the touch text says it. Arrow keys, Escape and right click are not mentioned. On a first visit 'From the beginning' stands under 'Play' and means the same. Title and buttons cover the hero in his own first picture.

**Do:** Four short lines with key caps: 'Move: WASD or arrows', 'Jump: Space, again in the air to go higher', 'Punch, grab, throw: J or click', 'Clap to catch a blow: K or right click', and below them small 'Pause: Esc'. Hide 'From the beginning' while there is no save and the clock is 0. From 900 px width put the menu in the left third so that hero, sponge and dominoes stay free.

**Seen:** Live page 1440x900, first visit: the button 'Play' lies exactly over the hero, and 'From the beginning' is visible with the save 'none'. Texts in menu() of view/main.js; right click and arrow keys exist in the code but not in the text.

### [4] lead: Small gaps in the frame: 'Sound off' is forgotten at every reload. The d-pad does not move him. The camera on the right stick turns by picture instead of by time, so it is twice as fast at 120 Hz as at 60 Hz.

**Do:** Keep the sound choice in localStorage and set the button text from it at the start. Buttons 12 to 15 as a stick in the pad reading. turn(-axes[2] * 2.7 * dt, axes[3] * 1.5 * dt).

**Seen:** Live page: 'Sound on' (muted) before the reload, 'Sound off' (audible) after it; view/sound.js has no storage. D-pad held for 0.7 s: position unchanged at (-1.3, 4), while the stick moved him 5.4 m. The camera speed is read in the code (0.045 and 0.025 a call), not measured.

---

Yes, it is fun, and since round 2 it is a real level: one rule (wet sponge squirts, dry sponge throws) runs from the first domino to the last valve and changes its form each time. The climax from the bursting seam to the emptied hall is on a par with a good Galaxy ending.

It stays below Astro Bot for three reasons:
1. The best skill moment, catching the thrower's sponge and throwing it back, does nothing. I measured it: he is hit up to five times in 14 s and carries on.
2. The main way asks for run, jump, hand-up and punch only. Clap, catch and throw are never needed and never shown.
3. Too much standing: the automatic player stands still for 100 of 276 s, fights included.

METHOD: my own node telemetry of the whole way (276 s, 0 falls, 10 hearts lost, 9 of them in the four duels), my own tests of raft, chase, throwing back, slide and lid, play/deep.mjs, and about 25 views without bodies at size 512. I did not judge bodies in fights. All times are the automatic player's; a newcomer needs longer.

PER PART (idea; safe start / development / twist / end):
- P1, 16 s: a wrung sponge moves the world. All four are there. Model lesson.
- P2, 45 s: what leaves one lands in the other. Floats, sluice, raft, scale. Complete.
- P3, 39 s: rollers. Soft roller, log pile, breathing gate, you are the weight, wet belt. Complete, and the best rhythm of jumps.
- P4, 34 s: soak = up, wring = down; then his shots are your steps. The spoon is a great end, but 20 of 34 s are standing and the catch leads nowhere.
- P5, 38 s: you make a room breathe. Cobra's valve is the twist. 19 s standing, 14 of them in the fight.
- P6, 60 s: climb, chase, exam, drain. Rising curve. The exam repeats itself once.
- Slide, 36 s: reward. It carries you to the last 2 m even with no hand on the stick; right for a present.

WHAT A CHILD WOULD TELL A FRIEND: the dominoes; Punchy pressed flat as paper; the bully's spoon that throws you; the lids popping while you ride the basket; pulling the plug and sliding home through every room.

OLD FINDINGS CHECKED:
- Solved: raft (6.7 s with punches, 28 s doing nothing), chase, lift grate and little sponge in one picture, the lid-film camera, the map card, Squeezer mashing (never beaten by it in 8 runs).
- Only half solved: 'three fights are one fight'.

AT MOST FIVE CHANGES, BEST FIRST: throw-back that counts (1 h); a little one on the main way in part 1 (30 min); the catcher shows the clap (1 to 2 h); the sprinkler fills the sponge in the exam instead of a second tap round (1 h); faster lift and a cork that starts when you land (1 h). None needs a new body, machine or button.

**Good, keep:**

- The opening at (0,30,0): one fat sponge, six dominoes, the tank behind them. One punch builds the bridge, and the fallen stones ring and give beads. Do not touch it.
- The raft in part 2 is solved: punching takes 6.7 s, doing nothing 28 s and costs nothing. Effort pays, and nobody is stuck.
- The chase at the tank (19 brass lids, falling grates, cork, basket, two lids ahead). The seam comes as close as 0.8 m behind a brisk player. One second of doubt on every ledge costs no heart, 1.5 s costs two, 2 s means falling. That is exactly the right forgiveness. It is now the best action scene of the level.
- The lift (78,43,-84): valve, fat sponge, little sponge, striped grate and the lodger's room are all in the first picture. The cause can now be seen.
- One object, new role: scale (sponge is the weight) and then scale (you are the weight), or his weapon that becomes your way out (spoon, Cobra's wheel). This is Nintendo thinking. Keep it as the rule for every change.
- Drain film, then the slide through all emptied rooms, and the goal picture with little ones and confetti: the strongest reward in the level. That the slide forgives everything is right after the climax.
- The brave jump from the deck onto the fat sponge over Punchy (54,43,-77): a shortcut with a joke, marked by beads. The level needs exactly this kind of choice.
- The two hidden bosses each have an idea of their own (feed him sponges, turn his spray with shields). Squeezer can no longer be beaten by hammering: 0 of 8 runs.

### [2] bullies: Thrower, from the iron island (77,55,-107.7): the best idea of part 4 leads nowhere. You catch his sponge with a clap, throw it 17 m back, it sticks in his spoon, there is a sound, and in the next instant he winds up and throws again as if nothing had happened. A child who manages the hardest move of the level learns that it is useless. The head comment of parts/p4.js promises the opposite ('Hitting the thrower ends it, from near or far').

**Do:** Make it the brilliant short way. In parts/p4.js listen to 'stuffed' while S.busy: throw no mean blocks for 4.6 s, land all free steps of the second gap at once (spots.forEach through land()), and let foe.duty return null for that time so that he pulls at his spoon and the picture shows it. A second hit from the island beats him (S.over). About 1 hour, together with p45.

**Seen:** Own node test on the island, clap 0.1 s before impact, throw 0.7 s later: up to 5 'stuffed' events in 14 s and he is never beaten. In a 20 s run, 12 of 13 blocks caught, still not beaten. Cause: sim/foes/slinger.js hit() sets stun for 4.6 s, but tick() (the lines after 'const job') sets the phase back to 'wind' while duty is active. With duty switched off for a trial he stayed stunned for 4.5 s.

### [2] p45: Clap, catch and throw are never needed on the main way and never shown. The hero has seven moves; from start to goal four are enough, plus grabbing for the hooks and the last tug. A player who does not read the start text finishes the level without knowing that he can catch. The one place built for it (the island in part 4) punishes with a hit and does not say what would have been right.

**Do:** No text and no new machine: the little one 'catcher' already stands on the ledge (90.3,55.4,-110.6), in the picture of the island. Let him demonstrate. For each mean block he claps clearly at the moment one has to clap (o.time - o.t about 0.15 s), hops, and holds his hands up as if he had it. Make the first mean block slower (2 s instead of 1.35) and widen the catch for that one only. With the throw-back that counts, this is lesson, test and reward in one place. 1 to 2 hours (p4.js plus a pose in view/finds.js).

**Seen:** The route has 17 punch steps (listed by my telemetry) and not one clap, carry or throw step. Whole run: 0 'clap', 0 'caught'. Catch window measured on the island: a clap 0.05 to 0.2 s before impact works, 0.25 s and earlier is a hit (CLAP.window 0.21).

### [2] p123: Who follows the way frees nobody for almost the whole level. All 17 little ones before the slide are off the path; the first one comes by himself on the slide, at 80 % of the playing time. So the collecting idea, the followers on his head and the map at the end start too late. Astro Bot puts the first bot in your way, and only then hides the others.

**Do:** One more little one in a glass on the main way of part 1: on the deck behind the dominoes, beside the bell, for example at (-2.6,30,-16.4): k.friend('first', [...], { jar: true, yaw }). The bridge leads to him, he knocks on the glass, one punch frees him and he rides on the hero's head into part 2. From then on everybody looks for the others. The map picks him up by itself. 30 minutes.

**Seen:** Telemetry of the straight run: free at the end = ['stowaway'], hidden places found = 0. Closest passes before the slide: diver 2.5 m (behind glass), wringer-shelf 5.7 m, lift-lodger 6 m, snorkel 8.8 m, the rest more than 10 m.

### [2] bullies: The duels still reward hammering, and Cobra most of all. Walking up and hitting beats every main-way bully faster than reading him. It costs 2 to 3 of 6 hearts, which come back soon enough. Cobra has the best twist (wring out his hood from above), but nobody needs it or finds it. After the third duel the child knows: run up, hit, done.

**Do:** Only Cobra, the last one, so that he is the exam: while his hood is wet, fists give 'clink' and one splash as a warning, without damage. A jump on the hood wrings it out (that event exists), then he lies open for 4 s. Show it once: at his first greeting the hood drips and swells like every wet sponge. To make sure nobody is stuck, the hood also runs dry after each of his attacks. That is part 1's rule used on a bully. About 2 hours. Leave the other three alone.

**Seen:** play/deep.mjs, median seconds: Cobra 10.6 hammering (3 hearts) against 17.7 careful; Saw 10.1 against 12.3; Punchy 11.1 against 12.9; Slinger 8.6 against 14.8. In the full run 9 of 10 lost hearts come from these four duels.

### [2] finale: The exam on the lid (0,87,-130) asks the same question twice: yellow wheel, wait, punch B; then again yellow wheel, wait, punch B. The second round is work, not an idea, just before the climax. The good twist, that the sprinkler's jet itself fills sponges, already exists in the code, but it is so weak that nobody notices it.

**Do:** After B has swung round to C (event 'swivel') the tap runs dry with a cough (tap.rattle) and the sprinkler does the work: one pass of the arm fills B completely, with 'glug' and swelling. In parts/p6-lid.js raise the rate for B from 0.55 to about 2.2 per second once B.aim === C, and send the arm towards B first. The danger becomes the tool, which is the theme of the whole level. The yellow wheel still works if somebody hits it, so nobody gets stuck. Adjust two steps for the automatic player. About 1 hour.

**Seen:** Steps p6.30 to p6.36 of the run: punch 1.6, wait 2.0, punch 1.0, wait 1.0, punch 0.6, wait 1.8, punch 0.9 s; the second half repeats the first. One pass of an arm over a sponge lasts about 0.55 s (0.38 rad at 0.7 rad/s), which at 0.55 per second is only 0.3 of a filling.

### [2] p45: Slime lift (77.6,43 to 55,-83.5): the puzzle is clear now, but it is mostly waiting. Three rides of 3.8, 2.7 and 4.2 s in which the player stands in a cage, linked by single punches. The last ride brings nothing new: the problem is already solved, and you wait for the exit.

**Do:** First ride as it is (it asks the question). After the grate has opened: fill rate of the tap 0.24 to about 0.6, top speed of the lift 3.4 to about 6 m/s, with a bump and a small hop at the top (L.bounce(0.7, 1)). It then shoots up as a reward for the solution. So that the lodger's room at y 49 is not missed, the lift hesitates there for 0.4 s, with his knock. The way down can start at once. 45 minutes, in parts/p4.js (tap rate, 'pulley').

**Seen:** Step times from my run: p4.2 wait 3.8 s, p4.4 wait 2.7 s, p4.6 wait 4.2 s; that is 10.7 s against 3.2 s of doing. Part 4 as a whole: 20.2 of 33.8 s standing still.

### [3] goo: The joke of the goo double spoils the throw-back. If you stand still on the iron island (77,55,-107.7) for 2.6 s waiting for the next block, he rises from the slime. Your throw then does not go to the thrower but at the double 3 m away, and the sponge hangs spinning in the air in front of him. Exactly in the best scene of part 4.

**Do:** In sim/slime.js, Twin.tick: count L.lift?.S.busy as `danger`, so he does not rise there. In general set target.dead while the hero carries something. 15 minutes.

**Seen:** Trace of a throw towards the north from (76.9,55,-107.5): shot.target is 'goo@75.6,-110.4', the cube stops at (75.3,55.3,-111.1) with speed 0 and still hangs there 2 s later (life 3.4 s). Cause: danger checks foes only within 15 m, the thrower stands 17 m away.

### [3] finale: First climb of the tank, dancing cork at about (-5.6,66.6,-118.5): the pace breaks here. The cork follows a fixed clock of 6.4 s. Whoever comes at the wrong time stands in front of it for almost five seconds, then stands on it while it rises, and soon afterwards waits again until the sponge at (-12.5,72.6,-130) has drunk.

**Do:** Use what the chase cork already does: it waits low and shoots up as soon as he stands on it, stays up for 1.6 s (time for the jump back to the diver's ledge), then sinks. That also makes it the calm lesson for the same cork in the chase, which today appears there for the first time under pressure. Copy the logic from parts/p6-chase.js, drop the clock. 45 minutes including the route.

**Seen:** Run: p6.6 wait 4.7 s at (-1,67,-118) in the full run, 2.0 s in a run from part 6 on; then 1.2 s on the cork, then p6.10 wait 1.8 s. Code: 'spout' in parts/p6.js uses L.time % 6.4; the one in p6-chase.js reacts to stepping on it.

### [3] p45: Second lung (39,58,-131): after Cobra comes the same task as at the first lung: a fat sponge drinks, you punch it, the horn swallows, the slime lifts you, you wait for the exit. Together with the scale and the lift it is the fifth 'punch, then stand and rise'. The new part, the pads turning round the sponge, needs no decision, because the way out comes past by itself.

**Do:** No new machine, only a hand in it: every punch at the middle sponge also pushes the stirrer, as with the raft (v += 0.5 per punch, up to about 1.4). While the slime rises the player then drives himself round to the exit instead of waiting for it. Take the raft's rule word for word, so it is already learned. 45 minutes ('stirrer' in parts/p5.js). I suspect, but have not tried, that jumping off at 1.4 rad/s is still comfortable; otherwise cap it at 1.1.

**Seen:** Part 5: 18.7 of 37.9 s standing still, 14 s of it in the fight step. The same pattern: scale (p2.32), lift twice (p4.1, p4.5), lung 1 (p5.1), lung 2 (p5.18). In the code the pads turn at 0.38 rad/s, 0.78 while high, whatever the player does.

### [3] p123: Between the duels nothing is alive. On the main way there are exactly four opponents, each alone on his own deck, and in between only machines. The first warning of an opponent comes after 33 s, then follow stretches of 49 and 34 s without a lost heart. The rhythm is: machine, machine, duel. A Mario level mixes the two at least once.

**Do:** One mix instead of new bullies: Punchy's press room (48.6,43,-84) already has a roller, a belt and him. Start the wet belt (54 to 66,43,-83) inside his fight: whoever jumps onto the belt before he is beaten gets one single fist sent after him along the belt, over the first roller, with its lane on the floor. Fighting is then a choice and running past is an action. No new body, one more position from which he strikes. About 2 hours. If time is short, do the first six findings instead.

**Seen:** Telemetry: lost hearts at 34, 83, 91, 125, 130, 150 to 161 and 228 s, 9 of 10 of them in duel steps; no heart lost to a jump or a machine before the lid. With the fight step taken out the automatic player crosses part 3 in 21 s with 0 hits, so Punchy lets everybody pass without comment.

---

The six bodies are the best thing in this level: big yellow faces, one weapon each, all of one family. The solved round 2 findings in my lens really are solved. Squeezer's jet is visible, blind hammering never beats him (0 of 8 runs in 100 s), three seconds of peace hold, helpers exist and greet, and both boss faces are yellow.

What keeps the bullies below Astro Bot now is that three of them defeat themselves before the player has done anything clever:
- Punchy boxes into his roller with his very first blow.
- Guzzler chokes on sponges nobody threw.
- Slinger is stuffed by blind button mashing.

The best jokes and the kindest moments are also cut short or seen from behind. All of this is timing, a few conditions and poses. No new body is needed.

Length of fights, measured in the real rooms with a simulated newcomer (steps aside two times in three):
- Saw: 12 to 14 s.
- Punchy: 5 to 7 s if one walks straight on from the scale, 15 to 19 s from the left side.
- Slinger: 11 to 21 s.
- Cobra: 15 to 28 s.
- Guzzler: 11 s the friendly way, 45 to 56 s the feeding way.
- Squeezer: 21 to 29 s with the locks, 34 to 40 s with his own spray.

What would make each a favourite:
- Saw: a blade that really sticks in the sponge.
- Punchy: feint first, roller as the finale.
- Slinger: a sponge you aim back on purpose.
- Cobra: keep the hood stomp and make the fangs the clear target.
- Guzzler: a visible choke and real darkness.
- Squeezer: time to enjoy his vanity, and a return at the end.

**Good, keep:**

- Stomp on Cobra's hood: with real double jumps from 2.5 to 5 m away it worked in 12 of 12 tries without a heart lost. The hood visibly turns from green to dry, he squints with stars. Someone who uses only this wins in about 15 s with three stomps. It is the model for a bully trick that needs the slime lab.
- Slinger with a stuffed spoon: he pulls, the arm bends, the sponge drops on his own head, then he sits there dazed. Funny and readable from the play camera, face to the thrower.
- Squeezer's room: ice-blue chevrons show the way, the green jet follows exactly that way, orange wheel shields read at once. The entry film with the little worker behind his arm is a real boss entrance. A pure hammerer is never successful (8 of 8 runs, 100 s, 3 to 4 deaths).
- Guzzler's leap: red ring, round belly in the air, squeezed-shut eyes. Great silhouette, fair warning. His size and face in the pit are right; do not touch camera or body.
- Punchy's feint: full wind-up, then the widest laugh in the level, and an opening for whoever stayed calm. Glove, lane and hit place agree in the picture.
- The helpers as an idea: Punchy waving on the throwing ground, Cobra showering at the bridge, Guzzler on his round, Slinger at the goal. All four faces read from the play camera and each works with his own tool. Being given a heart by a former bully is the warmest idea of the level.
- Peace for three seconds after a fall or death holds for all four ordinary bullies (deep.mjs peace).

### [2] p123: Press room, Punchy (49, 43, -86.4) and his roller (51.5, 43, -81.1): whoever comes off the scale and walks straight at him sees the fight end after his FIRST blow, often without having pressed a button. The glove flies into the roller, he is flat, over. The best joke of the ordinary bullies is given away as an accident, and his new feint, which only comes in round two, is never seen. The cause: he wakes at 5 m, exactly when the player stands level with the roller, and his arm lane then lies in the roller's mouth.

**Do:** In the flatpress thing of parts/p3.js, let the first bite only nip. The roller grabs the glove, he tugs for about 3 s (wide open, existing 'recover' with mode 'out'), pops free and is offended. Only from his second real blow on (foe.round >= 2, so after the feint) does it pull him through. A player who throws him in, or beats him into it, still gets it at once. Also raise sight from 5 to about 7, so that the first lane is drawn before one stands beside the roller. Done when a newcomer from (47.6, 43, -79.2) needs at least 12 s and has seen one feint in most runs.

**Seen:** Own node script in the real room, 10 runs each. Start (47.6,43,-79.2), where the pan sets you down: 10 of 10 over after 5 to 7 s, exactly 1 wind-up, 0 to 2 fists landed, 0 feints. Start (47.6,43,-82.5): 8 of 10 the same. Start (46,43,-81.5), left of the lane: 15 to 19 s, 3 to 4 wind-ups, 1 to 2 feints, 0 of 10 through the roller. The duels in play/deep.mjs do not show it because they run on an empty floor.

### [2] bullies: Pit, Guzzler (48, 14, -106.4): he defeats himself. When he sucks he also swallows the dry sponges lying about, chokes on them for 4.5 s and offers his jaw pins. So nobody has to understand sponges: walk about, run to his side when he coughs, hammer, done. This contradicts his own rule at the top of the file ('Only what Pip has had in his hands counts'). The deliberate friendly way is also over 11 s after he wakes, with one leap at most, no burp and no darkness. The big hidden boss is then shorter than Cobra.

**Do:** In eat() of sim/foes/guzzler.js, a dry sponge with !b.mine is only a sneeze: ouch about .6 s, spit it back at the hero as a blob, no stun. After the first pin side has fallen, force one full round (flop, burp, suck) with the mouth shut before he gapes again, and play the 'dark' joke there too: the shock blows his lamp out. That lifts the friendly way to about 25 to 30 s. Add 'guzzler-nosponge' to play/deep.mjs: must never win.

**Seen:** Own node script: a player who never picks up a sponge (haul events 0), goes to his side at each cough and punches. Won as 'friend' in 6 of 6 runs after 27 to 29 s, 1 heart lost, 2 coughs. Event log of the friendly way: 3 s cough, 5 s first side off, 9 s cough, 11 s disarmed; 'dark' never. The feeding runs also show an unwanted cough at 10, 18 and 28 s. Cause in eat(): `mine` is only asked for soaked sponges (b.w > 0.6).

### [2] bullies: Guzzler choking is the key moment of the friendly way, and the picture shows nothing of it. For the whole 4.5 s his belly mouth is SHUT, a red band around a closed ball. No sponge sticks in the throat, no jaw rattles, no amber pins stand out at the sides. One sees the ordinary dizzy pose with stars. Nobody can know that the two sides are now the target. Rule and picture disagree here: sim says open .75 and 'pins half out at both sides'.

**Do:** In CLIP.guzzler (view/crew.js), for phase 'stun' with mode 'cough', do not pass on 'stun'. Hold his own open-maw frame from the Gulp! clip (the one the suck uses, p about .85 to .92) with a small shake every .4 s. Draw the swallowed block visibly between the jaws: it is already posed for mode 'throat' in view/things/deep.js, but stays hidden behind the shut mouth. Push the brass latches ringU1/ringU2 out by 10 to 15 cm and let them glint alternately in amber. Done when, at 960 px, an outsider points at the latches.

**Seen:** PAGE=v3bully crew=guzzler, pictures v3bully-5.png cells 2 and 3 plus enlargement v3bully-5c.png: phase stun, mode cough, p .85 and at 1.2 s. The mouth is closed in both, stars around the lamp, no sponge in the mouth, no pins. In cell 5 (leap wind-up) the same maw is wide open with green gullet, so the body can do it.

### [2] bullies: Giving up is 'the most important animation he has' (studies/crew/PLAN.md), and with two bullies the player sees it from behind. Slinger (77, 55, -124.4) turns his left side to the hero before he loses his key. When it falls off he keeps that direction, and the player who dodged stands beside or behind him. Cobra (island, 61.4 high) is worse: the moment he is beaten the camera swings round to the valve and the pipe, and he covers his face with his back to the lens. Shock, shame and peeking are lost, and with them the reason to spare anybody.

**Do:** In tick() of the Bully class (sim/foes/kit.js), while phase is 'act' or 'surrender', turn within about .5 s towards a point between hero and camera, so that the face is never more than 60 degrees away from the lens. The simulation knows L.camera.x and L.camera.z. Today he only turns once peek > .5, and that needs the hero more than 3 m away. For Cobra hold the fight zone in parts/p5.js until 'surrender' plus about 2.5 s, then swing to the valve. Test: share of time with the face turned away under 15 %.

**Seen:** Node, real rooms, 14 newcomer fights each, angle between his nose and the camera more than about 84 degrees: Slinger disarmed 92 % of the time, surrender 79 % (the hero stands still afterwards in this test; whoever walks off sees him turn a little earlier). Cobra: recover 79 %. Picture v3bully-4.png cell 9: Cobra 1 s into his surrender, only red back and hood visible.

### [2] bullies: Slinger's deck (77, 55, -125): the new trick 'his own sponge back into the spoon' happens to anybody who only hammers the fist button, and it makes him the easiest of all. The sponge that hit you lies at your feet, the next press picks it up, the one after that throws it by itself into the spoon, and the long opening does the rest. He is beaten in 7 s without the player knowing what he did. A clever idea without a decision is only luck.

**Do:** Three small numbers in sim/foes/slinger.js. (1) After its bounce let the cube roll 2.5 to 3 m away from the hero, so that one has to go and get it. (2) Allow the pick-up only if the hero is moving towards it or has not punched for .5 s. (3) Stuffed gives 3 fists instead of 4, because 3 + 4 = 7 is exactly the life of the key; now one more round is needed. Then test slinger-masher in play/deep.mjs: median over 12 s and 'stuffed' in at most 2 of 9.

**Seen:** Own node script in the real room: masher (5 presses a second, never dodges) 7 of 7 won after 7 s, 2 wind-ups, 2 hearts lost, 'stuffed' in 7 of 7. play/deep.mjs slinger-masher on the empty floor: median 8.6 s, fastest 6.6 s. The automatic player of play/run.mjs, which knows nothing of the trick, also stuffs him by accident 1 s after the first hit.

### [3] bullies: Cobra (50, 61.4, -138) now has the opposite of the old fault: before, everybody spared him without wanting to; now everybody bursts him without wanting to. The first fang falls correctly after four fists from the side. But whoever stays there and goes on hitting the same place now cracks his FACE with every fist until he bursts. In addition, a fist that comes a moment too late (phase 'ouch') from the side also counts against the face. Somebody who has begun to disarm him is punished for finishing what he began.

**Do:** In sim/foes/kit.js: remember the arc of a mount that is off or closed at the moment. Fists from that arc go neither to the core nor to nothing: they ring, he flinches and turns the OTHER fang towards the hero (Cobra: turn by 1.2 rad within .4 s in recover). Only a fist from the front (under about 20 degrees) or from a jump hits the face. Test with a newcomer in the real room: a mix of friend and burst, not 100 % of one kind.

**Seen:** Node log with the angle of each blow, real room. Newcomer 7 of 7 and 7 of 8 burst (1 unfinished), none a friend. Example: left fang off after four hits at 85 to 90 degrees, then core hits at 85, 90 and 89 degrees until burst. Test with fixed places (45 to 90 degrees, 4 fists): the 4th fist always strikes 'core' in phase 'ouch', although it lands on the fang side.

### [3] bullies: The finest joke of the pump room, Squeezer forgetting to shoot because a shield shows him his own reflection (92, 51, -152.3), is planned for 3 s and is over after .7 s: two fists and he is awake again. Whoever solves the room with the three locks never sees it at all. So the character trait that makes him special, his vanity, stays almost invisible in play.

**Do:** In sim/foes/squeezer.js, for the first 1.4 s of 'vain' fists do not wake him: he brushes them off without looking away, a polite clink, and polishes his sponge. Only then do two count. Play the scene in the lock way too, for example once after the second lock, when the nudged shield 1 stands across his lane: he looks into it while he jerks it and gets stuck for 2 s. That is also the time one needs for the third and hardest lock.

**Seen:** Node, phase clock over whole fights: vain .7 to .8 s in 4 of 4 belly and face fights (time set in the code: 3), 0 s in 2 of 2 lock fights. Cause: patience is 2 while phase is 'vain'.

### [3] finale: Squeezer, the greatest of the hidden bosses, is the only one who never comes back when spared. Punchy, Saw, Cobra, Slinger and Guzzler have a place afterwards, two of them at the goal. Whoever found the round door, freed five little ones and spared him misses exactly him at the end. The promise 'who you spare comes back' has its hole at the most expensive place.

**Do:** One line in parts/slide.js at the goal: helper(k, 'squeezer', ..., { body: 'squeezer', job: 'wave', look: false }) on the free right side of the stage, beside the little stool. The body already has both clips: 'helps' (presses berries, pours cups) and 'waves', and helper() already knows his size 1.3. Keep his face turned at the arriving hero. At that distance check go.cost for one more body.

**Seen:** grep 'helper(k' in parts/: saw2 (p3), punchy3 (p4), guzzler and cobra5 (p6), guzzler and slinger4 (slide); no squeezer. cast/squeezer/acting.js contains 'waves' 4 times. Picture v3bully-7.png cell 7: the right half of the goal stage is empty.

### [3] p123: The spared Saw at the start of part 3 (-3.9, 43, -86.6) is there but cannot be recognized as a friend. He stands at the lower left edge of the picture with his side to the camera: on arrival one sees half a head and a wheel, two steps later a yellow side plate behind a large saw blade, no eyes, no mouth, no Ferris wheel. To a player it is an enemy who stands still. He is also too far off the way for his heart and three beads.

**Do:** In parts/p3.js move him to about (3.2, 43, -86.8), beyond the lamp and in front of the first belt, with yaw towards the camera (which looks east here, so about -PI/2 + 0.4). Then his face and both Ferris wheels are in the first picture, and the way passes within 4.2 m. Because he has no 'waves' clip, let a little one sit on one wheel, or let him play his 'laugh' clip once as a greeting.

**Seen:** v3bully-7.png cells 1 and 2, hero at (4,43,-84) and (-1.5,43,-85), survivors set: face not visible in either. Bot run with everybody spared: smallest distance 5.8 m, gift from Punchy, Cobra and Slinger, none from Saw.

### [3] bullies: Saw on the calm island (-33, 35.4, -65) is the only bully left without a trick of the slime lab, and his one tie to it is invisible. When he runs into the sponge bumper the rule says 'stuck', half a second more time, but the picture shows the same braking pose as at a free edge. No blade sits in the sponge, he does not tug. The first bully of the level could teach at once: sponge beats steel.

**Do:** In view/crew.js CLIP.saw, for mode 'stuck': tip the body forward by 12 degrees, sink the front blade .25 m into the bumper, spin the wheels in jerks for .3 s, then pull back twice (position offset only, no new clip), and at the end pop free with sponge crumbs. In sim/foes/saw.js make it worth something: stuck lasts 3 s instead of 2.5 (free edge 2.0) and the stuck blade counts double. Then luring him into the sponge is a real decision.

**Seen:** CLIP.saw sets s.mode = '' for every phase except boast and act; a search for 'stuck' or 'rim' in cast/saw/acting.js finds nothing. In the real room the 'squish' of the bumper occurred in 4 of 7 newcomer fights, so it happens often. That it looks identical is concluded from the code; I photographed only the braking at the rim.

### [3] bullies: Slinger throws two different sponges at once. The rule sends a big, dry, orange cube with a flat path; his body at the same moment lets its own small, green, dripping cube fly from the spoon, which then lies at his feet. One of them hurts and can be picked up, the other is only decoration. After stuffing it goes wrong again: Pip throws a big orange one, a small green one sits in the spoon.

**Do:** While the level throws for him, hide the body's own cube from the release on: a flag such as extra.shot = false, read in view/crew.js in the same way as extra.wave for Squeezer. Launch the real cube from the spoon instead of from his belly (y + 2.4, falling to 1 m within the first 1.5 m). For mode 'stuffed' keep his cube visible, but at the size and in the orange of the thrown one.

**Seen:** v3bully-3.png cell 3 (strike .43): orange cube beside the hero and green cube in front of his face at the same time. Cell 7: green one at his foot, orange one on the floor. v3bully-4.png cells 1 to 3 (stuffed): small green cube in the spoon and later on the floor.

### [3] bullies: Guzzler has swallowed his lamp and is afraid of the dark, but it does not get dark. The room becomes a little dimmer; floor, walls, sponges and Guzzler himself remain clearly visible, the slime keeps glowing. The surprise that should make children laugh reads as a face with shut eyes. Nobody understands that he is trembling because of the darkness.

**Do:** While extra.lamp.on is near 0, lower everything in the pit to about a fifth within .2 s: key light, hall light, the pink lamp at the left and the bright strip on the wall. Leave only three things: the green rim of the moat at 30 %, Pip's own glow, and two wide-open eyes of Guzzler with a small lamp glimmer inside his belly. Lamp back on with a click and a sigh. No strobe with reduced motion. Agree with the owner of view/light.js.

**Seen:** v3bully-5.png cell 7 against cells 4 and 8: phase dark, p .40, lamp glass off; the slots in the floor, valves, starfish and back wall are all still readable. Crop in v3bully-5c.png, right.

---

The level now has real art direction. The opening picture, the wringer hall, the tank climb and the dawn after the drain hold up as stills, and most of the bad round-2 findings in my lens are gone: the slime is no longer a glowing lawn, the icicles are gone, and the camera no longer flies through the lid.

What still keeps it below Astro Bot finish is mostly machine errors, not taste. One wrong distance in view/kit.js does two things. It hides every prop of parts 3, 4 and 5 on medium (4 and 5 on high too), so decks that were dressed look empty. It also shreds the ropes of the running cables, or removes them. One bad inset formula puts purple spikes on the ledges of the tank climb. A stray dark disc lies on the floor at the checkpoints. All of these are one-line to one-hour fixes and lift nearly every arrival.

After those, the final picture needs the most care: black bulbs, a flat orange plate behind a gap, and Pip turned to bronze. Part 6 is purple ledges on a purple wall.

Method: about 100 own frames at 960x540 with paint size 512, mostly on medium, plus six views each on low and high. Most were taken without bullies, so bodies are not judged. Many views use go.put or go.view and are marked where it matters.

**Good, keep:**

- Opening picture at (0,30,4): dominoes, one fat wet sponge, the round goal door on the left, canal wall, glowing tank in the haze. Foreground, middle and goal read in one second. It holds on low, medium and high. Keep the framing.
- Slime since round 2: measured mean value in part 2 is now .53 to .66 of 1 (round 2 measured 219 to 230 of 255). It has depth, light only at banks and posts, domes and rings. Do not brighten it again.
- Wringer hall from (-1,43,-83) and (24.4,43,-78): foam rollers, brushed drums, lamellas and gears. Still the best toy machinery of the level.
- Tank climb (-1.3,66.6,-117.7) to (9.4,81,-122.4): glass, bubbles, brass lids and the diver behind the pane. The strongest single object in the level.
- The dawn: the hall changes from violet to warm sand after the drain, and slime runs down the walls of parts 1 and 2 seen from the slide. The change of state is visible everywhere without a word.
- Sponges: dry is matt and pored, wet is glossy with goo patches; the state reads from 20 m.
- Landings: every deck is light lilac with a bright rim and is never green. I found no landing that could not be read.
- Pump room seen from (92,51,-148): cages behind the press, two tanks, wheel shields in cream rings. Clear symmetrical stage, dark walls, one focal point.

### [1] lead: All small props of parts 3, 4 and 5 are never drawn on medium, the setting of the owner's MacBook Air. Those of parts 4 and 5 are missing on high too. Gone are the 'Nothing goes to waste' poster, the three recycling bins and the snack packs on the first deck of part 3 (-1,43,-83), the drop sign beside the round door at about (75,55,-129), wrappers, and the packs on the perch (57.4,53.2,-71.6). The player sees bare decks where the art was already made. This is the main reason why arrivals from part 3 on look emptier than parts 1 and 2.

**Do:** In view/kit.js near(): the distance for `f.own` pieces is taken from the origin of the mesh (w[12], w[13], w[14]). The joined prop meshes hold world coordinates and sit at 0,0,0, so the distance is that from the camera to the middle of the world. Use the centre of the geometry's bounding sphere, moved by matrixWorld, minus its radius, for single meshes too. The sphere is already computed when the list is built. Then remove the limit `Infinity : 105` or test it against the corrected distance. Check afterwards with go.cost at (77,55,-124): 24 000 more triangles at most.

**Seen:** I read layers.mask of the meshes named 'props' at (-1,43,-83), (67,55,-126), (77,55,-124) and (57.4,53.2,-71.6) on medium: p1 to p5 all hidden, only p6 drawn. On high at (77,55,-124) also all hidden. Part 3 has 6306, part 4 5520 and part 5 4020 triangles of props. With reach set to Infinity in the running page they appear at once: v3art-j_g0.jpg frames 0 and 1, 2 and 3; v3art-j_g2.jpg frames 8 and 9. Limit on medium: 105 x 0.7 = 73.5 m from the origin.

### [2] lead: The ropes of the running cables are broken. In part 2, from (2.6,40.3,-42.6) to (-11.2,38,-38.6), the rope is a row of flat grey metal shards between the orange clamps, and one end hangs right before the lens: from (-9,31.3,-45.6), in the slime beside the sluice island, a 2 m blade and a huge angular orange barrel cover the middle of the picture. In part 3, from (55,55.7,-71.2) to (69,46.4,-79.2), there is no rope at all, only clamps floating in the air. The cable of the tank climb is affected as well.

**Do:** The same distance error as the finding above: the ropes are `ctx.moving` tubes in world coordinates, so the coarse version (corners snapped to a grid much wider than the 5 cm tube) is shown from 1 m away, and in part 3 the rope is switched off. The corrected distance solves both. In addition skip `thin()` for meshes whose tube radius is smaller than the grid, or make far ropes with fewer sides instead of snapping. For part 2 also let clamps and rope fade out within 2.5 m of the camera.

**Seen:** Raycast in the page: the shard is 'steel < p2' at 1.0 m from the lens. List of single meshes whose geometry is more than 8 m from their origin: 48, of which 17 have a coarse version, among them steel p1 (50 m), p2 (57 m), p3 (110 m) and p6 (167 m). Pictures: v3art-f_g0.jpg frame 0, v3art-h_g0.jpg frame 1 (shards from close by), v3art-i_g0.jpg frames 0 and 1 (clamps without rope), v3art-j_g2.jpg frame 9 (rope back with the limit lifted, but still shredded).

### [2] finale: All ledges of the tank climb have purple spikes and torn slivers at their lower corners, sticking out 10 to 30 cm past the edge. They stand against the bright green tank, so the silhouette is seen in every jump. Clear at the ledges the hero stands on at (6.8,65,-119.6), (-1.3,66.6,-117.7), (-8.4,71.4,-120.9) and (-12.5,74.8,-129.5).

**Do:** In `ledge()` of view/things/p56.js the outline `line(k)` moves the cut corner by `c - k`. A right inset is `c + 0.414 * k`. With c = .45 and k = .32, the bottom plate, the points of each corner cross over and the plate becomes a bow tie at all four corners. Replace every `c - k` and `- c + k` accordingly (one line). It also gives the upper frame even chamfers.

**Seen:** Crops v3art-z1.jpg, tiles 3 to 6 (cameras 12 to 15 m away). It is not the coarse step: the pieces were at level 1 (fine), 11.8 and 12 m away, and forcing the fine version for all steps and quality high changed nothing (v3art-z3.jpg, top row). Close view of the split corner: v3art-g_g0.jpg frame 0. By numbers for k = .32: corner points at .13 from one side and .32 from the other, in the wrong order.

### [2] light-sound-little: A round dark spot about 1.5 m wide lies on the open floor beside almost every checkpoint, with nothing above it. Seen at (-1,43,-83), (46.6,46.5,-72), (70.5,43,-83.5), (77.3,55,-91), (67,55,-126.2), (4.4,35,-70.2), (0,35.6,-23) and on the climb. It looks like the shadow of something falling, the most important warning sign in a jumping game, or like a hole. The pump lamp itself, 1.7 to 3.9 m away, has no contact shadow.

**Do:** In view/light.js `contact()` uses `dab(c, c.x, c.y, c.z, .85)` for L.checks. That is the place where the hero comes back, not the lamp. view/things/little.js moves the lamp aside and already stores its place in `all` as x, z, y. Expose that list (ctx.finds or c.lamp = [x, y, z]) and put the dab there with radius .7.

**Seen:** Visible in v3art-b_g0.jpg frames 2 and 3, v3art-b_g1.jpg frame 5, v3art-a_g3.jpg frame 14, v3art-c_g4.jpg frames 17 and 18, v3art-j_g0.jpg frame 0. The code reads the lamp offset loop `for (const r of [3.2, 2.6, 3.9, 2.1, 1.7])` in little.js against c.x, c.z in light.js. There are 14 checkpoints.

### [2] finale: The string of lamps over the goal door is black until the door opens. From the last metres of the slide and in the first picture of the level one sees some 30 black eggs on a black cord. At the first bale (-10.6,30,-15.8) four of them hang right before the lens, faceted with 8 sides and up to 50 px wide, beside a blue dome that fills the lower left quarter. In the last picture the string, made as 'a sky of its own', is outside the frame.

**Do:** view/decor/slide.js: make `dead` from cream or milky amber glass (kind 'amber' at a third of its light, 16 sides) instead of 'dark', and the cord violet. Raise the two posts on the camera side ([-4.6,5.6,5.6] and [4.4,5.8,5.9]) or end the west string at the door so that nothing hangs between the camera and (-10,30,-15.4). For the final shot lower the front string to about 4.6 m, or raise the look point by 1 m, so that lit bulbs cross the upper third of the picture.

**Seen:** v3art-a_g0.jpg frames 0 and 2, v3art-z1.jpg tile 2 (black bulbs), v3art-e_g3.jpg frame 15 (arrival at the goal), v3art-e_g4.jpg frames 16 to 19: no bulb in the final picture. Was named in ASK.md by B, still open.

### [2] finale: The last picture of the level is its weakest arrival. (1) Behind the open round door hangs a flat, even orange disc that does not fill the tunnel. In a ring round it one sees the dark blue and green of the level, so the way home is a plate in front of nothing. (2) The door leaf covers the left third with an empty crimson surface and six bare slabs. (3) The heroes stand small at the lower edge.

**Do:** view/things/goal.js: widen the disc from 1.9 to 2.2 m (the tunnel ends at about 1.96) and move it to the end of the cream tunnel. Give it a gradient: a bright core, soft rays, and a simple silhouette of the way outside (hill, arch) in two tones. Open the leaf further, `e * 1.95` to about 2.5 rad, so that it is seen narrow, or put the brass hand wheel and rim on its inner side too. Bring the look point down about .4 m and the distance to 80 % so that Pip fills about a third of the height.

**Seen:** v3art-e_g4.jpg frames 16 to 19 (no bullies, two little ones), v3art-z2.jpg tile 1: blue and green slices between tunnel and disc. The view from the front above, v3art-g_g0.jpg frame 1, shows the disc floating free with the slime of part 1 beneath it. In the picture the disc measures about 205 px and the opening about 240.

### [2] light-sound-little: In the last picture Pip's black leather head turns to bronze. The lamp in the doorway and the warm key wash it out until it is as light as the brass around it. The hero loses his strongest trait, the black silhouette, exactly in the souvenir picture. The orange little ones beside him turn pale pink in the same light.

**Do:** For the final shot halve the light in front of the group and place it behind them, so that it becomes a rim. The door light `l.power = 70` in view/things/goal.js (owner D) belongs behind the group at z -1.5 with a reach of 5 m, and a cool front light at a quarter of its strength may fill the eyes. In view/light.js lower the key by about 40 % while L.won is true. Target: average of the head below 90 of 255, as at the start.

**Seen:** Measured average on the forehead in v3art-e-18.png: 198, 157, 104. Crop v3art-z4.jpg, lower left. In normal play the head is near black, for example v3art-z5.jpg, lower middle. Seen in all four frames of the final shot. Which of the lamps does most of it is my guess, not measured.

### [2] light-sound-little: Part 6 is purple on purple. The wall of the hall, the ledges, the chute, the rings and the pipes share one hue and nearly one value. The bright tank reads, but everything beside it does not: ledges against the wall on the left at (-8.5,80.1,-141), the pipes and cages in the distance, and on the lid everything beyond the railing. The lid itself is an even, very light lilac field, so the exam wheel is the only contrast.

**Do:** In MOODS.p6 of view/light.js move wall, haze and fog away from the plastic: a dusky blue-teal or a warm plum-brown at about 60 % of the present brightness (wall #7c46a4 to for instance #3d4a78, haze #a06cbc to #6f7fb0), and leave the violet to the things one stands on. The change to dawn then gains as well. On the lid lower the key from 3.5 to about 2.8.

**Seen:** Share of violet pixels (hue .68 to .86) in the frames: 54 % at (-12.5,74.8,-129.5), 56 % at (-8.5,80.1,-141), 74 % on the first turn of the chute before dawn, 66 % on the lid. For comparison 29 to 41 % in parts 1 and 2. Median value on the lid .80 of 1 against .48 in part 2. Pictures v3art-c_g3.jpg to v3art-c_g5.jpg. Below 'palette families': this is about the wall colour of one part, not the family.

### [2] lead: The drain film, the great overview of the level, shows a half-loaded world. From the second camera (32,96,-150) the foam belts of part 3 are white slats, the foam rollers are missing, and there are no crates on the chute. During the shot the rollers and crates pop in, about a second later the orange belt. What moves in part 1 (group p1) stays off for the whole film. In the same picture two thin rods with loose upper ends stand in the air over the lower hall.

**Do:** near() decides by the hero's place (group box within 62 m of him) and by quality. While L.show runs, measure from the camera's goal, set ctx.reach to 130 and detail to 1.6, and do this one second before the cut, so that nothing appears during the shot. The film lasts 6 s and only a few small things move, so the cost is bearable; measure once with go.cost. For the rods: draw them through to the girders at y 101.

**Seen:** v3art-i_g1.jpg, frames 4, 5 and 6 (1.2, 2.7 and 3.7 s after the drain): first no rollers and a white belt, then rollers and crates, then the belt orange. ctx.group('p1').visible was false in all three. v3art-z1.jpg, bottom row, shows the belts in close-up. Loose rods at about pixel (330,150) of 960x540 in frame 4 and in v3art-z5.jpg, tile 1; which object they belong to I only suspect: the poles of the hung decks or taps of part 1.

### [3] lead: The two thick blue overflow pipes behind the tank at about (-4,67,-146) and (-11,65,-142) look torn: at the bend the pipe breaks up into flat boards and black splinters, and the vertical part shows jagged streaks. They stand beside the hero's head in the arrival picture of part 6 at (14,62,-136), the most important entrance of the level.

**Do:** In view/chunks.js the coarse step snaps corners to a grid of .16 m, which is too much for a bent hose with 44 steps. Do not snap within a ring: for tubes merge along the length only, or keep the fine version whenever the snapped one moves a corner by more than a tenth of the piece's thinnest side. As a quick remedy raise the first limit for pieces above 1.3 m from 24 to 45 m. That costs little, because there are few of them. Smooth the normals again after snapping.

**Seen:** Crops v3art-z4.jpg tiles 1 (high) and 2 (medium). Visible on all three settings: v3art-c_g3.jpg frame 12, v3art-g_g4.jpg frame 18 (low), v3art-g_g6.jpg frame 24 (high). The camera at (28.8,66.8,-140.6) is about 33 m away, the coarse step begins at 24 m x detail. The shape is made in view/decor/p6.js line 6.

### [3] goo: The slime still shows pale outlines without a cause. There are milky loops and bean shapes 1 to 2 m wide, like chalk drawings, at (77.4,55,-107.7) lower left, below the belt at (33,43,-80), behind the first deck at (1.5,27.4,12.6) and at (-9,35,-45.6). Beside them lie small rows of hard white crumbs, at (-17.4,34.4,-11.6), (20,35.4,-68) and (4,35.9,-43.2), which look like litter or bird droppings and are brighter than any bead.

**Do:** Both look like mirrored lamps and windows broken up by the wave normals (my guess from their shape). Give the mirrored light of the pool a soft ceiling, at most about .35 above the slime colour, tint it yellow-green instead of milky white, and use a normal at a quarter of the strength for the clearcoat, so that one long clean reflection results instead of closed loops. Cut the crumbs with a limit on the clearcoat light, as is already done for 'clear' in view/surfaces.js.

**Seen:** Crops v3art-z5.jpg tiles 2, 3 and 4 and v3art-z2.jpg tile 2. In whole pictures: v3art-b_g1.jpg frame 6, v3art-g_g2.jpg frame 8, v3art-a_g0.jpg frame 3, v3art-a_g1.jpg frame 6.

### [3] goo: The lid of the tank, stage of the final exam, has a floor of random hard-edged patches. Large lilac wedges of slightly different brightness meet without a joint, with zigzag borders that follow neither the wheel nor the four orange fields. It reads as a shading error or as a torn shadow, on the brightest and emptiest surface of the level.

**Do:** view/surfaces.js, LAID kind 4 ('rings, tone only'): give the lid real joints like kind 3 with rings at r 3.2, 6.4 and 9 m and twelve sectors in line with the four spouts, and reduce the difference in tone to under 3 %. Or lay one tone and let brass lines on the four fields do the work. Darken the floor outside the orange fields by about 15 %, so that the stations stand out.

**Seen:** v3art-c_g5.jpg frames 20 to 22, v3art-g_g6.jpg frame 25 (high), v3art-g_g4.jpg frame 19 (low), crop v3art-z4.jpg lower middle. Hero at (-6,87,-130). Round 2 complained of stray strokes there; they are gone, the patches are what is left.

### [3] bullies: Pit: Guzzler's bedroom, the largest pipe mouth on the back wall at (48,17.4,-110), is the focal point of the arrival at (48,14,-98). Purple wedges of the wall poke through its black disc from both sides at two heights, so the hole looks like a cut-out with bite marks and not like depth.

**Do:** view/decor/drain.js, `mouth()`: the black disc is flat and lies .4 m behind the ring, but the wall of the pit is round and has ribs that come forward at the sides (for r = 3.3 m and a wall of 12.4 m alone .44 m). Move the disc for this mouth forward to -.05, or better cut the wall there and set in a real throat, 2 m deep, two dark ribs and a faint green light at the end, so that somebody seems to live in it.

**Seen:** v3art-d_g4.jpg frames 16 to 18 from the player's camera, crop v3art-z4.jpg upper right, view from 6 m further in v3art-h_g1.jpg frame 4.

### [3] bullies: The way into the pump room. (1) The open round door at about (75.5,52.7,-140) is a blank violet disc that floats over the slime beside its ring. It has no hinge, no rim, no back, and it is in the picture during the whole of part 5. (2) Whoever goes through stands in a corridor that the camera looks at from straight above: at (79,51,-140) one sees the crown of a head in a dotted hole between dark walls, and at (86,51,-140) a navy beam covers a third of the picture. The secret has no moment of arrival.

**Do:** (1) view/things/deep.js line 72: add two chunky brass hinge arms from ring to disc at the pivot, a raised rim, three bolts, and the lilac centre on the back as well. (2) parts/pump.js: a zone for x 77 to 87 that looks east along the corridor (look k.E, pitch .3, dist 7), and the wall between corridor and hall for x > 82 no higher than 1.2 m, or of glass, so that the press and the caged little ones are seen from the first step.

**Seen:** Disc: v3art-h_g1.jpg frame 5, v3art-z4.jpg lower right, v3art-b_g2.jpg frames 8 and 9. Corridor: v3art-h_g1.jpg frame 6 with the eye at (79,58.6,-135.7), v3art-d_g4.jpg frame 19 with the eye at (80.8,59.6,-126.2). The hero was placed with go.put; I have not walked in, so the way the camera travels there is not judged.

---

The main way is solid. The level can be finished at every frame rate I tried, with clumsy hands and after two new monkey seeds. Three things still spoil it at the edges.
(1) Guzzler's pit is still an open vat under the main way of parts 3 and 4, although round 1 already found that. Whoever leaves the press room deck or the belt to the north falls 29 m into the boss with the grate still shut. The bubble that should bring him out then bursts under the shut grate every time.
(2) Beaten or spared bosses are not kept when the page is closed. They stand there again, their friends are locked in again, and every spared bully is missing at the end.
(3) A lost graphics context comes back with hero and bullies pitch black for good.

Cost: draws are solved (128 to 210, limit 250). Triangles are over the goal in 14 of 20 places, at worst 936k against 700k. The shadow is over its goal in 13 of 20, at worst 396k against 250k. About 100k of that is invisible or worthless and can go in under an hour.

Round 2, my lens: the opening picture's draws are solved (590 then, 198 now). 'Look around' is only half solved. I did not re-measure the hurting checkpoint 'Thrown sponges' separately, but 180 monkey runs reported no blow after coming back.

How measured: medium quality, 512 paint, with bodies, in software drawing on a machine shared by six. Triangles and draws are exact. Times are only comparative. No real M2 was tested, nor sound, a hidden tab or resizing. Fall and save findings come from the simulation in node; the falls were also looked at in the page. My monkeys' 'failed' runs in part 6 were my scripts' fault (the rescue bubble had already lifted him to the lid).

**Good, keep:**

- Draws: 128 to 210 per picture at 20 places with bodies on medium, against 590 at the start in round 2. view/herd.js is the best cost work of the level. Keep it.
- Main way: play/monkey.mjs with seeds 90210 and 55123 at all 13 checkpoints of parts 2 to 6 (3 runs of 60 s each) and part 1 with seed 7301: nobody got stuck. Clumsy player at 33 Hz: 2 of 2 reach the goal in 265 s.
- Slide: after 60 s of random buttons on the chute at 60, 37, 120 and 22 Hz (3 to 5 falls each) every run still reached the goal, in 36 to 53 s, and nobody lost a heart on the way. The rescue bubble works there.
- All tests of play/deep.mjs pass, including the chaos, leaving and dying ones in both boss rooms. 60 deaths in a row leave no timers and no extra solids behind.
- No leak: two whole runs in one page with resets. Objects constant at 1876, textures level at 85, heap 252 to 273 MB. Geometries level off near 1500 once everything has been seen.
- Dressing late is built on a good idea: nearest bully first, one after the other, and an undressed one keeps the peace. In my live test a hero standing beside undressed Punchy was never hurt before the body was there.

### [1] bullies: Guzzler's pit has no roof, and it lies right under the main way. Whoever steps or jumps off the north edge of the press room (x 44..58, y 43) or off the west and north edge of the lift deck (from about (66.8, 43, -88)) falls 29 m into the boss room, although the grate at (47.5, 43, -92.5) was never opened. A newcomer who misses a belt jump gets a boss instead of a rescue, and the secret opens itself by accident. After that the way out is broken too: the grate and the fat sponge are still shut, so the bubble bursts under them at y 41 and drops him 27 m again, every 10 s, for ever. Dying wakes him inside the pit again, and beating or sparing Guzzler does not open the grate. The only way out is a jump off the bubble in the last two metres, straight through the sponge, which nothing tells him. To a player this is a dead end until he reloads the page.

**Do:** In parts/drain.js: (1) Close the vat with a hidden, slick, sloping cone or dome at y about 34 to 36 over the whole radius 12.4, with a hole of radius about 2.4 only under (47.5, -92.5). view/decor/drain.js draws it as a riveted lid. A fall outside the hole then ends as a normal fall. (2) As a safety net, whenever the bubble rises past y 36 with a hero on it and L.flags.drainOpen is not set, run the same opening as after the third wring (flag, tap off, bale and lid off, event 'grate'), so that the way up is always free. (3) Add a test to play/deep.mjs: walk and jump north from every standing spot at y 43, x 38..76, and never be below y 33 inside the ring without drainOpen.

**Seen:** v3robust-pit.mjs, 24 monkeys of 70 s per start: from the press room 17 of 24 end in the pit, from the lift 10, from the throwing ground 5, every one with drainOpen unset. v3robust-trap.mjs: from 165 standing spots, walking or jumping straight north ends in the pit in 112 of 330 tries, including plain walking from (56, 43, -83) and (58, 43, -83). v3robust-bub.mjs: 60 s of riding with the grate shut gives 'pop' at 6, 16, 26, 36, 46 and 56 s, and he is back on the floor each time. v3robust-out.mjs: jumps off the bubble below y 38 never get out, from y 39 on some do. Picture v3robust-1.png, third frame: he falls into the open vat, seen from above. Cause: the ring wall has top 34 and nothing above it. All paths are in /tmp/claude-0/s/155636937089/scratchpad.

### [2] lead: Beaten or spared bosses and bullies are not kept when the page is closed, although the comment in sim/world.js promises 'Bosses beaten stay beaten through L.flags'. After loading, Guzzler and Squeezer stand there asleep and unbeaten, while the map on the pause sheet shows them as beaten or as friends. The moat and the acid channel are full again and 'drop' and 'nap' are locked in again, so a player who beat Guzzler and closed the page before collecting them must win the whole fight again. The three workers stay behind the press if he closes within about 3 s. Every spared bully (saw2, punchy3, slinger4, cobra5, guzzler) is forgotten: no saw beside the belt, no shower, no confetti at the goal, no guest in the last picture. Ten minutes of being kind are gone after one closed lid of the laptop.

**Do:** In L.save also keep flags.survivors (plain data already), drainOpen, hatch, pumpSeen and the ids of beaten bullies. In L.load set them before the first tick, then for each beaten id mark the foe (dead, away, beaten, over) without paying beads. Send one new event 'loaded', which drain.js and pump.js answer by putting their rooms into the finished state at once: pool down, jars open, lid, bale and tap off, unfreed workers standing on the floor. Also save on 'beaten'. Extend play/save.mjs: beat each boss both ways, save after 0.05 s and after 15 s, load, and check that the boss is over, all jars are open and the helpers are here.

**Seen:** v3robust-save.mjs: after load, guzzler (friend and burst) and squeezer (friend and burst) are {dead:false, over:false, beaten:false, phase:'idle'} with flags guzzler/press set. Jars left: drop, nap, shy, and also worker1 to worker3 when saved at once. Pit pool back at 13.45, acid at 57 to 58. v3robust-tail.mjs: before saving, 6 helpers are HERE; after load none is, and saw2, punchy3, slinger4, cobra5, guzzler and squeezer all stand again.

### [2] lead: After a lost graphics context (graphics driver reset, laptop waking up, too many heavy tabs) the page seems to come back but is broken for good. The hero is pitch black except for his flame, the bully is a black block with an outline for a face, decks and walls lose their reflected light and part 1 is almost black. Nothing tells the player that a reload would cure it, and the game goes on in this state.

**Do:** No handler exists in view/, and everything that was baked into render targets (hero paint, bodies, room light) is empty after the restore. Cheapest honest cure in view/main.js: on 'webglcontextlost' call preventDefault, stop the loop, write L.save() and show the waiting sheet ('One moment'). On 'webglcontextrestored' call location.reload(), and the save brings him back to his checkpoint. If no restore comes within 5 s, show a button to reload. This needs the save finding above to be fixed first, or he loses bosses with it.

**Seen:** v3robust-lost.cjs with WEBGL_lose_context: Punchy's room before (v3robust-lost1.png) and after the restore (v3robust-lost2.png), and the start of the level after it (v3robust-lost3.png). The console says 'Context Lost' and 'Context Restored', isContextLost is false. A search for contextlost/contextrestored in view/ finds nothing.

### [2] light-sound-little: The flying slime drops cost 50k triangles in nearly every picture, even when a single drop is in the air. That is the largest single useless eater from part 2 to the lid. The wringers throw a drop every 0.16 s near him, so in the wringer hall and the press room it never stops.

**Do:** view/fx.js: the InstancedMesh dm always draws all 260 slots, dead ones scaled to zero (260 x 192 triangles). Write only the living drops to the front of the list (matrix and color together, as the sparkles below already do) and set dm.count = n. Take a sphere of 8 x 6 instead of 12 x 9, since a drop is 6 to 11 cm. Expected: 50k down to 1k to 3k.

**Seen:** go.cost() lists '? Mesh many 50k/3' at 14 of 20 places. Per-draw count in v3robust-eat.txt: 'Mesh#MeshPhysicalMaterial x260 g192' = 49,920 triangles at (26,43,-84), (-1,43,-83), (47,43,-76), (4,35.4,-70) and (71,43,-84).

### [2] goo: Slime drops, splats and bubble fields draw their full number all the time. At the five worst places this is 47k for drops and splats, plus 20k for each bubble field, also those of pools far from the hero: part 2's and part 6's bubbles are both paid while he stands in the wringer hall.

**Do:** view/slime.js: drops (280 x 108) and splats (70 x 240) become invisible only when the last one has ended, and until then all slots are drawn. The slots are a ring, so keep the oldest living index and draw only the living span (instanceCount, two ranges at the wrap or a compacted copy). Bubbles: hide them when the pool's nearest edge is more than about 40 m from the camera, and sort the list by distance once per second so that instanceCount can shrink with distance. Expected saving: 60k to 80k.

**Seen:** v3robust-eat.txt at (-1,43,-83): drop 30,240, splat 16,800, p2/bubbles 19,800, p6/bubbles 19,800, p3/bubbles 14,400. Together that is 101k of 885k.

### [2] lead: Triangles are over the goal at 14 of 20 places, the shadow at 13 of 20. Worst pictures: (26,43,-84) 936k, (-1,43,-83) 890k, (47,43,-76) 883k, (4,35.4,-70) 841k, (71,43,-84) 799k. Worst shadows: (47,43,-76) 396k, (71,43,-84) 375k, (26,43,-84) 333k. On a MacBook Air without a fan these are the rooms with the most happening, so I suspect that is where the quality steps down first.

**Do:** After the two drop findings (about 100k) the next cheapest steps are: (1) Shadows: in view/herd.js gather(camera, shadow) use p.at[max(p.level, 3)] for shadows, because a coarse skin is enough for a soft shadow of 1024 pixels. The violet herd alone costs 66k to 92k there; expect half. (2) On medium let the violet herd go to the second step from 14 m instead of 24 x 0.7 m; it costs 67k to 103k in the picture. (3) Give moving parts of a neighbour part a coarse geometry: the steel rollers p3/steel (16 x 1576 = 25k) and the violet wheels of p3 are drawn in full even from the scale and the lift. (4) Checkpoint bulbs (clear, 2016 triangles each, two passes, 24k to 40k) as a third of that beyond 15 m.

**Seen:** v3robust-cost.txt: go.cost() on medium with all bodies at 20 places; draws 128 to 210, all under 250. The per-draw list for the five places is in v3robust-eat.txt, for example (47,43,-76): shadow of still/violet 75,494, picture 67,530.

### [2] finale: 'Look around' after winning lets him go now, but there is nowhere to go. The slime has run out, so the stepping sponges, raft, lift, lungs and cork no longer carry him, and the rescue bubble is switched off as soon as he has won. Whoever missed friends cannot fetch a single one beyond part 1. If he falls until his beads of life are gone beside the goal, he wakes on top of the great tank, 130 m away, beside the valve. And from the moment of winning the save is deleted, so closing the page then loses all friends and beads.

**Do:** Make the promise true with little: after 'lookaround' keep the bubble alive (parts/slide.js, drop the L.won test once the card is closed) and let it carry him, if he stands still on any deck for 5 s, to the checkpoint of the next part with a missing friend, and otherwise back to the goal. After winning, L.restart goes to L.band and not to the last checkpoint. The friends themselves must stay reachable from there; where a drained pool cut the way, let that pool come back up when he arrives. If that is too much for now, rename the button to 'Stay a moment' and add 'Fetch the rest', which loads the level with friends, beads and beaten bullies kept. In both cases do not delete the save at 'won', only at 'Again'.

**Seen:** v3robust-after.mjs after a real win and the event 'lookaround'. The automatic player gets through part 1 (13 s) and fails in p2.5, p3.1, p4.2, p5.3 and p6.7. Waiting 40 s at each of those places brings no bubble. Falling to the east of the goal gives restart at (9.3, 88.1, -132.7). view/main.js: put = L.won ? keep.write(null) : ...

### [3] bullies: A bully who is not dressed yet can be beaten while nobody sees him. Fists find him, he rings and loses life, the hand points at empty air, and with enough blows the gate of the room would open for a fight that never took place. If dressing ever fails (it is caught and only written to the console), that bully stays invisible and peaceful for ever and the player stands before a shut gate in an empty room.

**Do:** view/crew.js, where f.peace is set for the undressed: also set f.veiled = true, and clear it when a body takes him. In sim/foes/kit.js hit() returns null and numb is true while veiled, so that nobody aims at him. When build() fails, put another body that exists into pools[name] (foe.stand is meant for that), or draw him with the first finished body. If the hero stands within 14 m of an undressed one for more than a second, let a crate or a curtain of steam stand there, so that something is visibly on its way.

**Seen:** v3robust-live.cjs, normal page (not ?still), hero put beside Punchy with 0 punchy bodies: event 'hit punchy3', life 9 to 8 while bodyFor(foe) is empty. Picture v3robust-live1.png shows him punching on an empty deck. Reaching a bully that early needs a slow machine or a quick player; I could not measure how long dressing takes on an M2.

### [3] bullies: First minute: five of six bodies are still dressed while he plays. The painting is well cut into bits (median well under 16 ms), but the pieces around it are not: building the model, acting and burst, and the coarse skin each run in one go and are the longest blocks of script. On a real machine I suspect these are the single dropped frames one feels at the first dominoes.

**Do:** view/crew.js build(): put an await sleep() between makeModel, makeActing, makeBurst, and each coarse(o.geometry) call (today the whole traverse is one block), and slice coarse() itself every 5000 corners. Better: bake the coarse index lists at build time, they never change. Wait with a new block while the hero is in the air or a film runs, and start the next body only if the last 30 pictures were on time.

**Seen:** v3robust-dress.txt, processor profile while the five bodies are dressed at 160 x 90: blocks in build() up to 86 ms (8 of 13 over 16 ms) and up to 140 ms in the loop around it, against at most 23 ms and 2 of 81 over 16 ms in the sliced painting. The machine was loaded about four times over, so expect roughly a quarter of that on an M2 (my estimate).

### [3] lead: Script and garbage per picture are higher than 'no garbage per frame' allows. The profile shows about 1 MB of short-lived memory per picture, and garbage collection takes about 8 % of the page's own time in the wringer hall. The two largest steps of the page's own time are avoidable: the detail choice of every still piece in every picture, and the camera's search for walls.

**Do:** (1) view/kit.js near(): the distances of the herd pieces and h.mesh.sort() need not run in every picture. Do one herd per picture in turn, or all of them only when the camera has moved more than 0.5 m. (2) view/main.js room_(): up to about 90 wall questions per picture against all 784 solids. Collect once per picture the solids within the camera's reach and ask only those. (3) sim/world.js gather/after: replace the filter and 'due' arrays by loops in place. (4) About a third of the garbage comes from the hero's flame (hero-v2, the functions 'gap'). His look is settled, so change only the allocation there, or leave it.

**Seen:** v3robust-prof.txt, 300 steps at (26,43,-84): 13.1 ms a step on the loaded machine; near 432 ms, wallAt 370, garbage collector 354, floorAt 199 of 4168 ms. Allocation sampling over 600 steps: 984 KB per step, of which gap 371 KB, hypot 123, before 37. The plain heap counter shows only 33 to 132 KB per step because collections fall in between, so take the 1 MB as an estimate.
