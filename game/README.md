# Blockhead Bullies

**Spring Valley** is the game: one stage, start to finish, with a boss. Pip is a chess pawn with two mittens on a string. The bullies are building blocks. [The design notes](docs/SPRING_VALLEY.md) cover the hands, the cast, the colors and the route.

The earlier prototypes are still on the menu. **Crash Isles**, **City**, **Arcade** and **Practice** share the older story, The Stolen Chorus, in which Pip is a repair robot who catches hits in a prismatic shield. They are described further down.

## Build and play

From this directory with a recent Node.js LTS release and npm installed, run

```sh
npm ci
npm test
npm run build
```

Double-click `dist/index.html` in a WebGL 2 browser. To choose a different destination, run `npm run build -- "/path/to/Blockhead Bullies Arcade.html"`. Keep dependencies and builds out of Git. The distributable includes the Three.js license.

## Spring Valley

Press **Play**, or Enter on the title.

| Action | Keyboard or mouse | Gamepad | Touch |
| --- | --- | --- | --- |
| Move | WASD or arrows | Left stick or d-pad | Left thumb, anywhere on that side |
| Jump, and again in the air for a hand-up | Space or C | A | Jump |
| Hands: punch, grab, zip, throw | V, J or left mouse | X or B | Hand |
| Clap: catch a blow, flip clap blocks | X, K or right mouse | Right bumper, right trigger or Y | Clap |
| Sling | Hold the hands button between two posts, let go | Same | Same |
| Pause | Esc or P | Start | Ⅱ |
| Sound | M | | Speaker |

- Six ivory beads are your health. Mint yarn mends one. A fall costs one.
- Bells are checkpoints and ring as you pass. **Pause** has the last bell, a fresh start and the world finish.
- **World finish** switches the valley between Crafted and Flat. The bullies stay flat in both.
- There are 232 marbles and three big shooter marbles to find. The best time saves on this device.
- The valley fills the window, in any shape, upright phones included.
- **Watch demo** plays the whole stage on the same buttons you have. Take Over, or Enter, puts you in charge where it stands. A demo or a takeover never sets a best time.
- `?valley=1` in the address starts the stage directly and `?valley=1&demo=1` starts the demo.

# The earlier modes

The rest of this page covers the prototypes that came before. See the [Crash Isles level design notes](docs/LEVEL_DESIGN.md) for that route, its design sources and first-play questions.

## First run

Choose **Crash Isles** or press Enter. The bullies wait for your first input. On the beach, stop moving and watch the two white diamonds pull back. Time your X press to land as they close on Pip and turn solid mint. Moving while pressing X sends you dashing, even over an edge. The first chance to catch a blow slows down and shows the button below Pip. The lesson runs once per page load. On touch, tap Prism. On the ice and lava islands, follow your catch with V to land an Encore on a defender, or save the shot and catch again for a Duet. Knocking out one local guard also works on every island. Follow the mint arrows and shoot the bell at close range. The other guards can still attack. Ring a rescue bell with an Encore to send a shockwave through nearby guards.

- **Breaker Beach** starts you between two giant presses. Sidestep a Pogo Bonk so he lands on his twin. Claw Pincer Crawler and the tide pools click twice before they snap. Jump or catch the claws to reach Kit.
- **Sawtooth Glacier** is west. Run north over the spring or use C at the gap. Jump the moving saw, sidestep the Frost Dasher and watch for the Bunker's returning ice blades. Move diagonally out of Death Roll's ice cross. Get off the snowflake before the ice falls, or catch it with X. Free Otto.
- **Lava Launch** is east. Step off Salvo Walker’s line of four and slip past Rocket Vault’s four corners. Big Bellows pumps his cheeks twice, then coughs up a coal. Watch the marked landing and catch it with X. The largest vent erupts first. The two smaller vents follow. Rescue Nell.
- **Spike Crossing** links the two islands. Spike Wheel Charger can rebound the length of the bridge. For a quieter crossing, follow the notes behind the bridge. Three jumps across **Heart Hop** take you to the opposite island and a spare heart. The pink heart beside your health means Pip will reboot once with three health blocks, even in the boss fight.
- **Soundcheck** rises north of Heart Hop after the third rescue. Jump from either pad onto the little keyboard. Let the row pass safely, or stand still and tap X as it reaches you. A catch lights the tracks, stops the roller and unlocks the triangle for this attempt. Jump north again to reach the peak. You can also take either north bridge.
- **Crown Peak** opens after all three rescues. The Star Conductors open their books and trace three stars across the floor. Catch any one to silence that caster for 1.25 seconds. Jump or catch the spiked roller and watch for the Bell Wizard’s low ring. The outside lanes are clear of the roller. Before he wore a crown, the Bruiser played a single note on his triangle. If you skipped the practice catch, catch a blow or knock out a guard to unlock the triangle. Strike it with **V** or **Duel** to call him out. Retry at the last rescued singer or at the boss. The slice leaves City and Arcade saves alone.

**Retry** restores full health and the catches and KOs you had at the last rescue, or at the start of the duel if you reached the Bruiser. A used spare heart stays spent. **Restart isles** clears the run.

Watch the three crests. Kit wears mint leaves, Otto an ice diamond and Nell an orange flame. Each rescue adds a part to the running score. All three singers sit ringside for the duel. The Bruiser’s raised glove marks the next blow. His cyan cuffs block normal shots while the gauge says **Guard**. Encore and Slip counters pierce it. Release **V** before the jab, then catch both the jab and the hook to bank a Duet. When the gauge says **Open**, fire your return shot. His crown rises at half health and splits on the final blow. The fight tracks boss points separately and adds 250 per health block left.

**Golden Chorus** rewards a trickier rescue. Save a charged shot for the open bell to earn a gold note. Watch the gold bar under Shoot. You normally have 1.25 seconds to spend the charge or renew it with another catch. If you make your first catch far from Kit on the beach, the shot lasts up to 1.95 seconds so you can run to the bell. If you hit a guard with your Encore to open the cage, catch again before ringing the bell. When **Gold ready** appears, fire at the singer. A single Encore, a Duet or a Chorus all count. Your notes stay through retries and clear on a new run. Each gold singer adds a harmony when you catch the Crown Echo. Earn all three to hear the full chord and a new ending flourish.

Every rescue sends a note to a bound bell under the Crown. The two bridge locks show the same three voices, with Otto on the left, Kit in the middle and Nell on the right.

After a win, highlight **Crash Isles** on the title screen. **Boss best** includes the health bonus. **Gold notes** shows the most singers you rescued with charged shots in one run. The two records can come from different wins. They save locally when browser storage is available.

The Bruiser tries to cut off a runner. His sweep aims ahead while the line is dashed. Reverse direction when the lane turns solid, jump it or meet it with Prism.

At half health, clear the shockwave and watch the Bruiser leap to one side. Jump or catch his spin across the stage. The landing leaves **Crown Echo** behind. The singers call out three beats in gate order. Their colors fill the organ keys from left to right. Jump the wave or catch its edge when the two diamonds turn mint. Knocking out the Bruiser silences the wave.

After his first Fury combination, the Bruiser can leap to the organ for **Backbeat**. Two rows of keys sweep toward you three beats apart. Jump the leading red edge of each row, or catch either one with Prism to turn the keys mint and stun him. A first-row catch cancels the second. His normal opening after the hook still gives you time to finish the fight before Backbeat.

Press **F** to see the islands, the heart, both north bridges and the keyboard when it rises. When a bell opens you can choose whether to fight the remaining bullies or make a run for it.

## Other modes

**City** explores six districts above the canals. Shoot a bell at close range to rescue a singer. The first rescue wakes the side streets. Saving both sides opens the north bell, which lowers the bridge to the next district. Six lost records open shortcuts. Each rescue and every third knockout restores a health block. **Pause → Route** offers travel, challenge replays and demos. The optional challenges retain the earlier encounters and organ-key jumps. Progress saves locally when browser storage is available. Older Story saves carry over.

**Arcade** runs sixteen continuous encounters in Crown Court. Beat 26 opponents for a local high score. A retry starts from the current encounter and excludes the run from the high score. **Practice** gives unlimited health against one chosen rival. Add `?demo=1` to the address to watch Arcade play itself, with the same combat inputs and damage as the player. Enter or Take Over lets you take control. Demo runs and takeovers leave both scores and rescues unchanged.

| Action | Keyboard or mouse |
| --- | --- |
| Move and strafe | Arrows or WASD |
| Open Prism | Tap X or right-click |
| Dash with Prism | Move and tap X |
| Jump | C |
| Shoot on the ground or in the air | V or left mouse, hold to repeat |
| Plain dash | Space or Shift |
| Toggle street and map views, or wide and close combat views | F |
| Pause or resume | Esc or P |
| Toggle sound | M |
| Browse the Route or Practice | Arrows, then Enter |

On touchscreens, use the stick and the three buttons in landscape. The stick also sets the dash direction. Tap **Map** on the islands or **Close** and **Wide** in combat. The close view frames Pip and the current target. The organ-key challenge uses the wide camera. Add `?isles=1` or `?city=1` to open the corresponding route directly. To start on a specific Practice preview add `?practice=pincer`, `?practice=walker`, `?practice=stepper`, `?practice=die`, `?practice=rotor`, `?practice=bomb`, `?practice=poles` or another roster key to the game URL.

## Read the fight

A cream circle marks a safe arrival. Dashed gold tracks you. Solid red fixes the attack. A mint ring around an opponent means double base damage. Pip aims at the nearest active bully on the floor, ignoring arrivals and burrowed drills. Exact ties keep the current target. The angular brackets by an enemy’s health bar show the lock. Each hand commits to a line at release. It can hit a different bully first. Standing closer shortens the return trip and puts you closer to danger.

**Prism** plants your feet when tapped at rest. Move and tap X to dash 4.2 metres. Steer up to 80° during the burst, then flow into a run, release to coast to a stop or pull back to brake a little short and reverse. A catch stops the dash on contact. Both dashes preserve an existing jump. You can queue C or V during a grounded Prism dash to jump or fire as the 150 ms dash ends. The shield stays active for another 33 ms. A fresh X press in the last 67 ms of recharge queues one guard or dash with the direction you pressed. Pausing clears that input.

The mint rails mark the full 183 ms catch window, even in midair or with both hands away. On a miss the panes fold inward. A catch sends the field out from the point of impact and shoves nearby bullies up to three metres. A miss leaves a 0.62 second recharge from the tap. A catch stops most attackers, recalls both hands and shortens the recharge to 0.12 seconds. On the islands a pair of hands already delivering an Encore finishes its flight before returning. You can bank another catch in the meantime. The Bruiser still follows a jab with a hook. Holding the guard key cannot repeat a parry.

| Choice after a catch | Result |
| --- | --- |
| Hold V or fire within 1.25 seconds | Encore sends both hands through the crowd. Each enemy can be hit once for 5 damage, or 6 during an opening. |
| Release V and catch again before the ring empties | Duet renews the timer and deals 11 or 12 damage. |
| Catch a third time before firing | Chorus restores one missing health block and deals 17 or 18 damage. |

Try catching the four landings in **Practice → Rocket Vault**. Listen for the rising pitches. A plain dash through contact or a jump over a low attack also earns a Slip worth two extra damage on the next hit within 1.65 seconds. A friendly hit deals three damage and grants a score bonus. The hit multiplier caps at 5×. Taking damage or waiting 2.45 seconds breaks the chain.

| Encounter | Move to watch |
| --- | --- |
| Spring Loaded | Pogo Bonk compresses the spring, leaps and drives his hammer into a marked circle. Jump the slam or move off the mark. |
| Sole Mates | Dropkick leans back before leading with both soles. Let the Zipper Mimic chase you into the line, then dash aside. |
| Cutting Class | The Bell Wizard opens a mint entrance and a gold exit. Move across the line after it locks. If the Dasher hits you first, the trick fails. The Wizard also sends out a low ring. |
| Road Rage | Spike Wheel Charger lifts both brakes. Follow the arrows to the wall diamond and look for the second lane. Parry to stop the wheel, or dodge both legs and punish the crash. |
| Loop the Loop | Prop Imp skates a circle, reversing direction every lap. Step into the middle, jump his boots or parry to ground him. |
| Pop Quiz | Bomb Roller swells on three beats. When his boots run away, leave the circle or catch the pop. Try luring Dropkick into the blast. |
| Under Pressure | Corkscrew tracks you until he disappears. Move away from the drilling ridge and let him erupt under the Dasher. |
| Dead Center | Sawblade Bunker plants his boots and lines up one hand. Step between the lanes. The saws come back along the same paths. A parry removes one saw for the rest of that throw. |
| Lunch Rush | Use the Mimic’s short bite to hold it in Bonk’s landing zone. Watch for Dropkick crossing the court. |
| Four Square | Rocket Vault laughs four times. Each red pyramid leaves an empty square on his chest. Clear the marked patch after lock or move into a spent corner as the four diamonds land. |
| Opposites Attract | Red pulls you along the marked lane. Blue shoves everyone back when the faces meet. Sidestep or catch the snap to stun Pole Pals. |
| Big Shoes | High Stepper winks and stomps twice. Jump the first sole and watch for the second footprint. Catch either boot to flip him onto his head and cancel the low wave. |
| Cold Snap | Death Roll tumbles and lands with a flame or snowflake on top. Read that face before the floor locks. Leave the fire circle or step diagonally out of the ice cross. |
| Snap Parade | Claw Pincer Crawler sidesteps and clicks twice. Jump the low snap or parry it. Salvo Walker stamps four times and fires down a line. Dodge sideways or catch a landing. The rest keep coming. |
| After Hours | Watch the Wizard’s hands while the drills are underground. Jump the ring, then leave the marked spot. |
| Last Laugh | Vertex Bruiser jabs, sweeps a hook and sneers. Then he winds backward, spins and topples. His final move opens four hinges into a sliding net. Jump across it and shoot as he refolds. At half health he hops to center, roars and sends out a low ring. His second phase shortens the tells and changes the sequence. |

## Character design

The Bruiser’s triangular eyes and carved zigzag teeth set the style for all 20 faces, including both Pole Pals. The mask for each character defines its own eyelids, tooth spacing, tilt and reaction shapes. The Mimic keeps a working jaw and Death Roll keeps its skull. A knockout turns surprise into crossed eyes, separates the moving parts and bounces the head into a musical chord. On Pip’s last hit the mitts drop one beat apart and the tuning fork sags.

[IBM’s pictogram guide](https://www.ibm.com/design/language/iconography/pictograms/design/) suggests consistent proportions and deliberate detail at small sizes. Pip repeats the same broad cuts on the helmet and boots. [Anthony Wong’s posing lesson](https://www.animationmentor.com/blog/tutorial-building-appealing-character-poses-for-animation/) shows how the camera and negative space affect readability. The mitts separate in profile, the fork stays visible from behind and the eyes compress during recoil. Check these as solid silhouettes at gameplay scale. The previous model used 432 triangles. Pip uses 214 including both hands.

## Motion and staging references

[Celeste’s player implementation](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs#L67-L71) separates the burst from the exit speed. [Supergiant’s Hades II notes](https://store.steampowered.com/news/app/1145350/view/4175477072263852699) discuss dashing during attack recovery and crossing gaps. Here, the direction changes after the initial push, the hands can stay in flight, and a held direction carries you into a run at full speed.

[IBM Carbon’s motion guidance](https://carbondesignsystem.com/elements/motion/overview/) reserves bigger gestures for important moments. The guard blooms and closes around Pip. Only a catch sends the shell across the floor. [Sumo Digital’s discussion of Sackboy](https://blog.playstation.com/?p=378092) inspired the repeating musical phrases in the machinery. They use the score’s tempo, with gameplay time held during hitstop.

## Development and pacing

- `src/stage/`: Spring Valley's simulation, at 120 fixed steps per second, with no pictures or sound in it. `course.js` is the level, `tuning.js` the feel, `stage.js` the rules, `pip.js`, `hands.js` and `mitts.js` the hero, `bullies.js`, `walker.js` and `bruiser.js` the cast, `camera.js` the lens and `pilot.js` the demo player. `play.js` joins it to the screen.
- `src/render/stage/`: the valley, its light, props, marks and effects, the title picture, the boxing ring and its crowd. `src/render/pace.js` draws the valley with fewer pixels when a machine can't keep up. `src/render/rigs/`: one file per character.
- `src/audio/valleyFx.js`, `src/ui/stageHud.js`, `stageInput.js` and `stage.css`: the valley's sound, screen furniture and controls.
- `src/core/`: shared constants and helpers (`math.js`, `palette.js`, `valley.js` for the Spring Valley palette, `timing.js` attack projection for display only, `voiceMotifs.js`).
- `src/combat/`: `fight.js` runs combat at 120 fixed steps per second; `dash.js` integrates travel and records the path for ribbons; `hands.js` owns the two physical projectiles; `demo.js` drives ordinary controls; `backbeat.js`, `kiln.js`, `poles.js`, `rotor.js`, and `spellguard.js` implement specialist encounters and attacks.
- `src/world/`: `yard.js` defines the compact Crash Isles layout; `course.js` owns patrols and machinery timing; `song.js` arranges the challenge replays and finale; `relay.js` controls jumps, moving keys, and the returning call; `city.js` shares walking surfaces and gates with the renderer and map; `soundcheck.js` runs the keyboard practice crossing; `crownSweepSim.js` and `sawRailMath.js` hold world simulation math.
- `src/render/`: `cast.js`, `faces.js`, and `knockout.js` own rigs, expressions, and finish poses; `room.js` builds the two static batches in Arcade; `relayView.js`, `backbeatView.js`, and `soundcheckView.js` render musical props; `yardFloor.js`, `islands.js`, `islesStage.js`, `machinery.js`, `sawRail.js`, `crownSweep.js`, `crownFacade.js`, `crownFx.js`, `rockets.js`, `cityView.js`, and `landmarks.js` stage the environments and moving parts; `geometry.js` holds shared solid builders; `view.js` handles cameras and overlays; `prism.js` builds the 180-triangle hex/pentagonal shield shell.
- `src/audio/`: `audio.js` synthesizes the score, a growing 24-note countermelody, and effects.
- `src/ui/`: `logo.js`, `marquee.js`, `catchCue.js`, `firstCatch.js`, `playbill.js`, `style.css`, and `playbill.css`.
- `src/qa/`: `coursePilot.js` and `gauntlet.js` (development-only drivers excluded from production builds).
- `src/main.js` and `index.html`: menus, controls, saves, and offline HTML shell.
- `scripts/`: `build.mjs`, `measure.mjs`, `capture.mjs`, and `judge.mjs`.
- `docs/`: `SPRING_VALLEY.md`, `LEVEL_DESIGN.md` and `GAUNTLET.md`.
- `test/`: unit and full-route simulation tests (`*.test.js` plus shared `helpers.js`).

### Checks and tools

- Run `npm test` for full-route simulation, controls, guard timing, friendly fire and movement checks. A pilot finishes Spring Valley from the start and from every bell, and the palette is checked for contrast. The tests play Crash Isles and City in both directions. The longer timings from `test/song.test.js` measure the optional challenge scores. The one-hour target still needs a larger campaign and human playtesting.
- Run `npm run lint` to run ESLint across `src/`, `scripts/`, and `test/`, or `npm run check` to run lint, tests, and the production build together.
- Run `npm run measure` for Arcade timings with several input policies. These include 20 Hz polling with periodic 150 ms defensive delays.
- For optional Chrome checks, set `PLAYWRIGHT_PATH` to an installed Playwright package and `CHROME_PATH` to a Chromium executable, then run `npm run capture`. The separate QA page checks Crash Isles through its curtain call, the City save and reload path, demo exclusion, keyboard parity, takeover, all Story stops and both cameras. Captures stay under `dist/qa/`. The offline build excludes the test driver.
- For the scored [Crash Isles gauntlet](docs/GAUNTLET.md), run `npm run gauntlet` with the same Chrome settings. From a fresh offline browser the pilot takes the spring, crosses to Lava Launch, picks up the heart and fights the Bruiser. It samples the first matching gameplay events and repeats on a clean page. The check compares simulation and HUD snapshots and verifies the rendered boss bar against HP. Read `telemetry.json` alongside the numbered PNGs. Timings include software rendering overhead and cannot predict hardware frame rate.
- Run `npm run gauntlet:continuous` to submit every fourth simulation step and each exact checkpoint to WebGL. This advances the camera, pose blends and effects between screenshots. The two passes record their own peak draw, resource and buffer counts under `continuous` in the report. The 30 Hz sampling rate describes the test cadence. Hardware frame rates need a separate measurement.
