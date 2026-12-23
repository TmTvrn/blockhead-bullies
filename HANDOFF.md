# BLOCKHEAD BULLIES · Art and combat handoff

Read the [character review](ROSTER.md) first. It records the current votes and separates the design proposals from the approved references. The original wave catalogs and contact sheets preserve earlier explorations, including retired characters.

## 1. Current direction

- **Shape and color.** Start with massive, flat-shaded, untextured geometric forms. Use primary red, cobalt blue, bright yellow and crisp black. Keep the 1993 arcade economy of shapes even when a character has moving parts.
- **Expression.** Start with a square yellow head and a flat black face. Use the Vertex Bruiser’s triangle eyes and jack-o’-lantern teeth as a shared vocabulary. Give each actor its own resting eye cuts, mouth corners and tooth spacing. Let the windup, release, recovery and shock change the expression. Crossed eyes belong to the knockout. The Dasher has a sly grin, the Rocket Salvo Walker laughs, and the Grapple Hook Yanker lifts one brow. The review also favored integrated yellow face panels. Compare these against the cube before making a new exception. A working jaw can do the acting for the Chomper.
- **Silhouette.** Let the largest feature explain what the enemy does. Use the [Bell Wizard](assets/wave2/primary_bell_wizard.jpg) for simplicity and the [Four-Legged Salvo Walker](assets/wave5/quad_salvo.jpg) for articulated designs. Make every accessory explain the action. Reserve the Wizard’s hat for spellcasters. Test the pose at actual gameplay size.
- **Attack pattern.** Follow the [Vertex Bruiser](assets/reference/IMG_0416.jpeg) from *Esper Elfy Save Sparky*. Hex Hook opens with a jab and commits to a wider hook before the sneer. Top Spin pivots on the pyramid and ends in a helpless topple. Unfold flattens the body into a sliding net and then folds it upright. Each attack needs a recognizable preparation, a committed direction or area, a fair dodge and a visible opening afterward.
- **Rank experiments.** The [Frost Shard Wraith](assets/wave1/frost_shard_wraith.jpg) and [Crown Obelisk Boss](assets/wave1/crown_obelisk_boss.jpg) are studies for stronger enemies. Test palette and geometry changes separately. Neither is a final style rule.
- **Open questions.** Player costume, camera, environment and game format remain open. Pip is the current white-and-teal player study. The bellhop model was cut. Treat the Wave 4 room template below as a contrast study.

---

## 2. Master Prompt Templates

### A. Enemy Character Sheet (`1:1`, neutral `#808080` gray studio)
> Attach `assets/reference/IMG_0416.jpeg` on ~50% of runs to keep proportions anchored, and omit it on the other ~50% to encourage fresh silhouettes.

```text
Low-poly 3D game character model render of a single original made-up enemy creature that resembles no real animal, no human and no existing character[, matching the exact 1993 arcade flat-shaded untextured geometric style and restrained primary red, cobalt blue, bright yellow, and black color palette of the reference image]. Style: 1993 arcade flat-shaded polygons, no textures at all, hard-edged facets, bold flat primary colours, extremely low polygon count, massive oversized chunky blocky shapes. <ARCHETYPE AND ATTACK WINDUP>. <YELLOW CUBE HEAD OR INTEGRATED YELLOW FACE PANEL, WITH A SPECIFIC FUNNY BLACK GEOMETRIC EXPRESSION>. Mood: <ACTION/TELEGRAPH POSE>. The creature is centred and floating, entirely in frame, occupying only the central 70% of the image with empty gray on all four sides. Plain flat neutral gray background (#808080), no ground plane, no base, no cast shadow. Even studio lighting from the front and both sides. Camera: three-quarter view from the front right, positioned 30 degrees above and looking down at the creature. No text, no logos, no interface elements, no other objects. Square 1:1 image.
```

### B. Historical Small-Room Combat Shot (`16:9`, FPS or TPS)
> Attach 1–2 enemy renders from `assets/wave3/` or `assets/wave4/` as references for exact character consistency.

```text
Low-poly 3D video game <FIRST-PERSON POV / THIRD-PERSON over-the-shoulder Roblox-style> gameplay screenshot render inside a compact enclosed <ROOM TYPE>. Style: 1993 arcade flat-shaded polygons, no textures at all, hard-edged facets, bold flat colours, extremely low polygon count, massive oversized chunky blocky shapes. <PLAYER AVATAR (if TPS: pure white and muted seafoam-teal blocky avatar in lower-left foreground) + PRIMARY RED/BLUE/YELLOW ENEMY ATTACKING TOWARD VIEWER/PLAYER>. The enclosed room uses STRICTLY the opposite secondary color wheel palette — muted sage-green, seafoam-teal, warm burnt-orange/apricot, and deep violet/plum (strictly NO red, blue, or yellow in the room architecture so the attacking enemy pops dramatically). No HUD, no text, no UI elements. Crisp even 1993 arcade lighting. Wide 16:9 perspective.
```

---

## 3. Playable test

[The Stolen Chorus](game/README.md) is the current browser prototype. Pip is a white and seafoam bell repair robot. The flared helmet and crooked tuning fork keep the body recognizable from behind with both hands away. The two oversized hands are the projectiles. Keep the gap between the helmet and the mitts visible at gameplay size. Pip has 214 triangles at rest, down from 432.

X raises Prism, C jumps and V fires. Stay still for a planted shield or move with X to dash. The 3D field has 20 hexagonal panels and 12 smaller joints. A catch lights the side facing the hit. Pip always aims at the nearest available rival. Fists keep their launch direction even if the target changes. A successful catch calls both hands back for a piercing Encore. Let go of V and catch again to build a Duet. A third catch completes a Chorus and heals one block. Each committed hit has a timing cue at Pip’s feet. Gold warnings track, red locks and mint recovery rings mark double damage.

**Crash Isles** is the current playable slice. Keep the four fighting decks broad, with short crossings, visible exits and room to dodge. Each deck has three guards. Keep the view between the presses clear out to Spike Wheel Charger, the spare heart and Crown Peak. The three primaries belong to the bullies. The glacier trio shifts all three primaries together to raspberry red `#F52B45`, cool cobalt `#2057EF` and lemon `#FFE632`. Keep the black expressions. Limit ice cyan and white to cut edges, crests, teeth and the snowflake.

- **Breaker Beach** uses palm greens, seafoam, warm sand and white surf. Two Pogo Bonks open between giant spring presses. [Claw Pincer Crawler](assets/wave2/claw_pincer_crawler.jpg) guards Kit. The tide pools copy his two clicks before the claws snap shut. Both snaps can be jumped or caught.
- **Sawtooth Glacier** pairs the ice-crested Saw Dasher and Sawblade Bunker's returning ice blades with a frost-only Death Roll. His ice cross stops at the edges of the island. Falling crystals shatter on the snowflake marks. Catch them or leave the circle. Jump the saws.
- **Lava Launch** uses fired clay and basalt with lava pouring from the cliffs. The [Salvo Walker](assets/wave5/quad_salvo.jpg) fires down a line. Rocket Vault fires at four corners. Both launchers trail fire on the original arcs. Big Bellows pumps his cheeks twice and coughs one coal. Only the marked landing hurts. A huge central eruption starts a chain of three vents. Keep the bell and retry spot clear.
- **Crown Peak** uses plum, apricot and ivory. Each rescue sends a note from its island to a bound bell under the Crown. The gate panels repeat the same order, with Otto west, Kit in the middle and Nell east. Two Star Conductors open their songbooks and trace three linked strikes. One catch ends the spell and stuns the caster for 1.25 seconds. The Bell Wizard hovers behind a 14-metre-wide spiked roller. Keep the side lanes and bell outside the sweep. Withdraw the roller for the Bruiser's solo fight. Keep his jab and hook as separate reads.

The spare heart on the two mint pads reboots Pip once with three health blocks. It carries into the Bruiser fight. Keep the clock, organ and record shortcuts in the separate City campaign.

On each island, one local catch or one guardian knockout opens the bell. V rings it up close. Time the scenery at 111 BPM and let it hurt both sides. Preserve the 150 ms catch window, folding panes on a miss and traveling impulse after a catch. Ground markings must match the damaging area even when a hazard is scaled up.

**City** has 24 rescues and a finale in six connected districts. Enemies patrol the streets and bells save in place. The old encounter scores and organ courses remain available through Pause → Route as challenges and demos. City saves are separate from Crash Isles. **Arcade** retains Crown Court, friendly fire, two camera views and the Bruiser’s angry second phase. F opens the map on the street and switches camera in the arena. All seventeen opponents have Practice and demo appearances. Vertex Bruiser takes the center of the title screen between Saw Dasher and Pogo Bonk.

For a knockout, keep the face attached while the original rig separates into pieces. Time the clack, rebound and musical notes to the landing. Give the Bruiser a longer seven-note finish. On Pip’s last hit both clappers drop and the tuning fork bends.

[Spike Wheel Charger](assets/wave3/spike_wheel_charger.jpg) lifts his brakes and banks once off the wall. [Sawblade Bunker](assets/wave4/fps_sawblade_bunker.jpg) stays planted and throws both blades while the smaller Dasher rolls on his. [Rocket Vault](assets/wave4/fps_rocket_vault.jpg) uses the two red boots and four chest ports from the room study. He laughs on each launch. Keep the quadruped Salvo Walker as a separate design.

[High Stepper](assets/wave5/high_stepper.jpg) winks and stomps twice, aiming the second boot at a fresh footprint. Catch either sole to tip him over and cancel the low ring. [Death Roll](assets/wave5/death_roll.jpg) tumbles one and a half turns in Arcade or a full turn for a fixed element on the islands, lands flat and holds the winning face up until the spell strikes. Fire strikes a circle. Frost strikes a cross. Preserve the sightline to the top in both views.

[Prop Imp](assets/wave2/helicopter_prop_imp.jpg) sweeps a circular skating lane with his boots. Reverse the direction each lap and leave the center safe. [Pole Pals](assets/wave5/pole_pals.jpg) pulls with the red pole and pushes with the blue one. Both faces meet on the hit. [Bomb Roller](assets/wave2/primary_bomb_roller.jpg) swells on three beats and his boots flee before the pop. Preserve the opportunity to catch the pop while it hits another bully.

The Wizard hovers at 84% of his original scale. The shadow stays on the ground and the face tips toward the camera during the cast. Keep his existing contact timings and ground targeting so the Dasher can still hit him. In Cutting Class, a sidestep after lock sends the Dasher through the mint portal and out of the gold one toward the Wizard. A direct hit or a parry before the entrance breaks the trick.

## 4. Next art tests

Use the [approved Wave 5, 5B and 5C portraits](prompts/wave5_approved.md) to test the Walker’s footwork and the Mimic’s bite. Check the Stepper’s planted foot against the impact mark. For Pole Pals, check whether players can tell which face pulls and which pushes. For Death Roll, can they predict the spell from the top icon?

Use [Bonk · Pogo #83](assets/wave5/bonk_pogo.jpg) for Bonk. Test whether the spring compresses far enough to signal the hop while the single foot stays planted.

**The #84 boots went to Dropkick.** The Work Boots variant of Bonk was cut. Dropkick leads with two chunky red ankle boots with flared square cuffs, oversized toe caps and thick cobalt soles. Check the heel notch and outward toe angle at gameplay size.

Dropkick and Corkscrew are playable studies. The six Wave 6 portraits remain in the local voting gallery pending review. Their presence in the prototype does not count as a vote.

Keep alternate renderings labeled by source so a vote on one variant never silently replaces another.
