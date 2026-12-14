# Handoff Brief — BLOCKHEAD BULLIES (for ChatGPT Astra 6.3)

Welcome! This repository captures the full visual exploration, art direction evolution, and **99 generated concept renders** (plus all exact prompts) for **Blockhead Bullies**. Everything below reflects the user's iteratively refined creative direction — treat these rules as the locked baseline unless the user explicitly asks to branch out.

---

## 1. Locked Art Direction & Visual Bible

### Core Style
- **1993 Arcade Flat-Shaded Low-Poly** (early Sega Model 1 / Virtua Fighter / Star Fox meets classic chunky Roblox).
- **Zero textures** — flat-shaded hard-edged facets, bold solid colors, extremely low polygon count.
- **Massive, oversized, chunky geometric primitives** — exaggerated cubes, inverted pyramids, hexagonal/octagonal prisms, stepped cones, and wedges. Avoid spindly limbs or fussy detail.

### Strict Color-Wheel Contrast Rule
- **Enemies (Primary Triad + Black):**
  - Strictly **Primary Red**, **Cobalt Blue**, **Bright Yellow**, and **Crisp Black** (for faces and hollow cannon/mouth cavities).
  - *Optional Secondary Faction:* The user also liked the **Frost Faction** palette from Wave 1/2 (`assets/wave1/frost_shard_wraith.jpg` and `assets/wave2/glacier_block_brute.jpg` — Pure White, Icy Cyan, Deep Cobalt + glowing Hot-Magenta eyes), with 6 queued Frost Faction prompts saved in `prompts/wave1_exploration.md` (Section 5).
- **Rooms & Environments (Exact Opposite Secondary Triad):**
  - Strictly **Muted Sage/Emerald Green**, **Seafoam Teal**, **Warm Apricot/Burnt Orange**, and **Deep Violet/Plum/Lavender**.
  - **Strictly NO primary red, cobalt blue, or bright yellow** in room architecture, so the primary-colored enemies pop with maximum arcade figure-ground readability.
- **Player Avatar (Third-Person):**
  - Nimble chunky geometric avatar in **Pure White + Muted Seafoam-Teal** (see `assets/wave4/tps_golem_chamber.jpg`, `tps_flamethrower_room.jpg`, `tps_grapple_crystal_room.jpg`) so it reads cleanly against both the rooms and the enemies.

### Faces & Personality
- **Always include an expressive geometric face** made of simple flat black primitives (triangles, squares, diamonds, crescents, bars, zigzags).
- **Vary expressions across the roster** — don't repeat the same angry triangle-eyes + zigzag mouth on every character. Proven hits from Waves 3–4:
  - Cocky winking smirk (`flying_drill_bomber`, `yoyo_blade_spinner`)
  - Manic wide-eyed diamond laugh (`rocket_salvo_walker`)
  - Sneaky crescent-eye smirk (`sawblade_arm_dasher`)
  - Grumpy deadpan furrowed brow (`mortar_belly_lobber`, `piston_punch_wall`)
  - Sleepy bored deadpan `¬_¬` (`anvil_slam_hopper`)
  - Smug toothy grin (`spike_wheel_charger`)
  - Determined clenched-teeth V-brow (`twin_drill_jetpack`)
  - Focused cyclops diamond eye (`beam_prism_floater`)
  - Sly one-brow-raised smirk (`grapple_hook_yanker`, `catapult_head_lobber`)
  - Panicked shocked `😮` blast-mouth (`bellows_blast_puffer`)
  - Gleeful unhinged `^▽^` laugh (`flamethrower_tank_golem`)
  - Cheeky tongue-out smirk (`boomerang_wing_glider`)
  - Wild mismatched-eye roar (`wrecking_chain_flail`, `jackhammer_pogo_imp`)

### Combat Readability & Animation Design
- Every enemy silhouette must make it **immediately obvious how to animate it, how it telegraphs its attack, and what kind of damage it deals** (e.g., giant stepped drill nose, 4-tube chest rocket pod, giant vertical buzzsaw wheels, open mortar cauldron head, coiled spring-anvil, spiked steamroller wheel, winch 3-prong grapple hook, expanding accordion blast bellows, dual flamethrower cones, chest boxing piston, razor yo-yo, giant snipping shears, back-mounted catapult, stacked tesla coil).
- **Preferred Framing:** **First-Person POV (FPS)** and **Third-Person Over-the-Shoulder (TPS)** combat inside **compact enclosed rooms/corridors** (Wave 4) rather than sprawling outdoor maps.

---

## 2. Master Prompt Templates

### A. Enemy Character Sheet (`1:1`, neutral `#808080` gray studio)
> Attach `assets/reference/IMG_0416.jpeg` on ~50% of runs to keep proportions anchored, and omit it on the other ~50% to encourage fresh silhouettes.

```text
Low-poly 3D game character model render of a single original made-up enemy creature that resembles no real animal, no human and no existing character[, matching the exact 1993 arcade flat-shaded untextured geometric style and restrained primary red, cobalt blue, bright yellow, and black color palette of the reference image]. Style: 1993 arcade flat-shaded polygons, no textures at all, hard-edged facets, bold flat primary colours, extremely low polygon count, massive oversized chunky blocky shapes. <ARCHETYPE & TELEGRAPH SILHOUETTE + SPECIFIC GEOMETRIC FACIAL EXPRESSION>. Mood: <ACTION/TELEGRAPH POSE>. The creature is centred and floating, entirely in frame, occupying only the central 70% of the image with empty gray on all four sides. Plain flat neutral gray background (#808080), no ground plane, no base, no cast shadow. Even studio lighting from the front and both sides. Camera: three-quarter view from the front right, positioned 30 degrees above and looking down at the creature. No text, no logos, no interface elements, no other objects. Square 1:1 image.
```

### B. Small-Room Combat Shot (`16:9`, FPS or TPS)
> Attach 1–2 enemy renders from `assets/wave3/` or `assets/wave4/` as references for exact character consistency.

```text
Low-poly 3D video game <FIRST-PERSON POV / THIRD-PERSON over-the-shoulder Roblox-style> gameplay screenshot render inside a compact enclosed <ROOM TYPE>. Style: 1993 arcade flat-shaded polygons, no textures at all, hard-edged facets, bold flat colours, extremely low polygon count, massive oversized chunky blocky shapes. <PLAYER AVATAR (if TPS: pure white and muted seafoam-teal blocky avatar in lower-left foreground) + PRIMARY RED/BLUE/YELLOW ENEMY ATTACKING TOWARD VIEWER/PLAYER>. The enclosed room uses STRICTLY the opposite secondary color wheel palette — muted sage-green, seafoam-teal, warm burnt-orange/apricot, and deep violet/plum (strictly NO red, blue, or yellow in the room architecture so the attacking enemy pops dramatically). No HUD, no text, no UI elements. Crisp even 1993 arcade lighting. Wide 16:9 perspective.
```

---

## 3. Suggested Next Steps for Astra 6.3

1. **Playable Prototype / 3D Asset Pipeline:** Pick 3–5 hero baddies (e.g., Original Golem, `Flying Drill Bomber`, `Sawblade Arm Dasher`, `Rocket Salvo Walker`, `Anvil Slam Hopper`) and generate **front/side/back turnaround sheets** or directly author low-poly `.glb` / Roblox Studio meshes + simple procedural telegraph animations (spin-up, squash/stretch, recoil).
2. **Player Kit & First-Person Hands/Weapons:** Explore what the player attacks *with* in FPS/TPS (e.g., chunky white/teal geometric gauntlets, parry shield, or primitive-blaster) while keeping the player palette distinct from both enemies and rooms.
3. **Boss-Room Encounters:** Stage multi-phase small-room boss fights (e.g., `Crown Cube King` or `Drum Cannon Boss` inside an octagonal secondary-palette chamber).
4. **Optional Biome Factions:** Expand the Frost Faction (6 ready prompts in `prompts/wave1_exploration.md` Section 5) if the game branches into multi-world chapters.
