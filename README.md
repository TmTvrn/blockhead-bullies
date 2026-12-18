# BLOCKHEAD BULLIES

![Blockhead Bullies title art](assets/wave4/blockhead_bullies_title.jpg)

A flat-shaded arcade brawler about reading an enemy’s next move from its shape, expression and windup.

**Start with the [current roster](ROSTER.md)** for the six favorites, the redesign queue and the ideas worth carrying forward. [HANDOFF.md](HANDOFF.md) covers the visual direction and prompt templates.

## Playable Game (`game/`)

The browser prototype lives under [`game/`](game/README.md) with Crash Isles, City, Arcade, Practice, and Watch Demo modes. From `game/` with Node.js 22+:

```sh
npm ci && npm test && npm run build
```

Open `game/dist/index.html` in a WebGL 2 browser. Design and QA docs: [Game README](game/README.md) · [Crash Isles level design](game/docs/LEVEL_DESIGN.md) · [Playtest gauntlet rubric](game/docs/GAUNTLET.md).

## Character references

| Bell Wizard | Sawblade Arm Dasher | Helicopter Prop Imp |
| --- | --- | --- |
| ![Bell Wizard](assets/wave2/primary_bell_wizard.jpg) | ![Sawblade Arm Dasher](assets/wave3/sawblade_arm_dasher.jpg) | ![Helicopter Prop Imp](assets/wave2/helicopter_prop_imp.jpg) |
| **Claw Pincer Crawler** | **Primary Bomb Roller** | **Four-Legged Walker · right side** |
| ![Claw Pincer Crawler](assets/wave2/claw_pincer_crawler.jpg) | ![Primary Bomb Roller](assets/wave2/primary_bomb_roller.jpg) | ![Four-Legged Walker on the right of the bridge](assets/wave3/contrast_squad_battle.jpg) |

The [original Vertex Bruiser](assets/reference/IMG_0416.jpeg) remains the starting reference for the attack patterns.

## Historical galleries

Waves 1–4 produced 99 renders. The working tree retains 37 standalone portraits and 35 scenes, environments and title images. The 27 retired portraits are linked to their original Git revision in the prompt catalogs. Contact sheets show the original lineups.

| Catalog | Local renders | Retired portraits |
| --- | ---: | ---: |
| [Wave 1 · Exploration](prompts/wave1_exploration.md) | 30 | 10 |
| [Wave 2 · Primary forms](prompts/wave2_primary_chunky.md) | 18 | 9 |
| [Wave 3 · Expressions and contrast](prompts/wave3_expressions_contrast.md) | 13 | 3 |
| [Wave 4 · Room combat](prompts/wave4_room_combat.md) | 11 | 5 |

[Wave 3 and 4 contact sheets](assets/sheets/) · [Room combat overview](assets/sheets/wave4_rooms_sheet.jpg)
