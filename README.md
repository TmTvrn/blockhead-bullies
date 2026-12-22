# BLOCKHEAD BULLIES

![Blockhead Bullies title art](assets/wave4/blockhead_bullies_title.jpg)

The bullies are building blocks. They have stomped into a toy valley, taken everybody's marbles and stacked a castle on top of it. **Pip** is a chess pawn, the smallest piece on the board, and his hands come off.

**Start with [Spring Valley](game/docs/SPRING_VALLEY.md)**, the first finished stage: the design, the hands, the cast, the colors and the boss. [ROSTER.md](ROSTER.md) says which bullies are in, which are waiting and which are out. [HANDOFF.md](HANDOFF.md) covers the visual direction and the prompt templates.

## Playable game (`game/`)

A 3D platform brawler for the browser that builds to one offline HTML file. **Play** opens Spring Valley. **Watch demo** plays the whole stage by itself and hands over whenever you like. The earlier prototypes, Crash Isles, City, Arcade and Practice, are still on the menu.

From `game/` with Node.js 22+:

```sh
npm ci && npm test && npm run build
```

Open `game/dist/index.html` in a WebGL 2 browser. More: [Game README](game/README.md) · [Spring Valley design](game/docs/SPRING_VALLEY.md) · [Crash Isles level design](game/docs/LEVEL_DESIGN.md) · [Playtest gauntlet rubric](game/docs/GAUNTLET.md).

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
