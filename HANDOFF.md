# BLOCKHEAD BULLIES · Art and combat handoff

Read the [character review](ROSTER.md) first. It records the current votes and separates the design proposals from the approved references. The original wave catalogs and contact sheets preserve earlier explorations, including retired characters.

> **Status note:** [`game/`](game/README.md) now implements the playable WebGL 2 prototype featuring **Pip** and the **Crash Isles**, **City**, and **Arcade** modes (plus Practice and Watch Demo). The original art-bible direction, prompt templates, and next-test notes below are preserved as the baseline reference.

## 1. Current direction

- **Shape and color.** Start with massive, flat-shaded, untextured geometric forms. Use primary red, cobalt blue, bright yellow and crisp black. Keep the 1993 arcade economy of shapes even when a character has moving parts.
- **Expression.** Start with a square yellow head and a simple black face. Vary the acting. The Dasher has a sly grin, the Rocket Salvo Walker laughs, and the Grapple Hook Yanker lifts one brow. The review also favored integrated yellow face panels. Compare these against the cube before making a new exception. A working jaw can do the acting for the Chomper.
- **Silhouette.** Let the largest feature explain what the enemy does. Use the [Bell Wizard](assets/wave2/primary_bell_wizard.jpg) for simplicity and the [Four-Legged Walker on the right](assets/wave3/contrast_squad_battle.jpg) for articulated designs. Test the pose at actual gameplay size.
- **Attack pattern.** Follow the [Vertex Bruiser](assets/reference/IMG_0416.jpeg) from *Esper Elfy Save Sparky*. Hex Hook opens with a jab and commits to a wider hook before the sneer. Top Spin pivots on the pyramid and ends in a helpless topple. Unfold flattens the body into a sliding net and then folds it upright. Each attack needs a recognizable preparation, a committed direction or area, a fair dodge and a visible opening afterward.
- **Rank experiments.** The [Frost Shard Wraith](assets/wave1/frost_shard_wraith.jpg) and [Crown Obelisk Boss](assets/wave1/crown_obelisk_boss.jpg) are studies for stronger enemies. Test palette and geometry changes separately. Neither is a final style rule.
- **Open questions.** Player costume, camera, environment and game format remain open. The earlier white-and-teal player needs a redesign. The bellhop model was cut. Treat the Wave 4 room template below as a contrast study.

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

## 3. Next test

Start with the Wizard and Dasher interaction in the [roster](ROSTER.md#first-encounter-to-test). Then isolate the four-legged version of the Walker for a stance and footwork test. Keep alternate renderings labeled by source so a vote on one variant never silently replaces another.
