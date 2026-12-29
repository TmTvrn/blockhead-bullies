# BLOCKHEAD BULLIES

![Blockhead Bullies title art](assets/wave4/blockhead_bullies_title.jpg)

The bullies are building blocks. They are cutting a round valley into slices and carrying the slices off, and they bully whoever lives there while they are at it. **Pip** is small, round and has one sharp edge, and his hands come off.

Start with [Spring Valley](game/docs/SPRING_VALLEY.md) for the design, [Architecture](game/docs/ARCHITECTURE.md) for the code, [Design](game/docs/DESIGN.md) for the screens, [Characters](game/docs/CHARACTERS.md) for the approved look and personality of the hero and the bullies, and [the roster](ROSTER.md) for the cast. [TODO.md](TODO.md) is what waits. [HANDOFF.md](HANDOFF.md) has the art direction and the prompt templates.

## The game (`game/`)

A 3D platform brawler for the browser that builds to one offline HTML file. **Spring Valley** is the full stage with its boss. **Crash Isles**, **Bully City**, **Arcade** and **Practice** run on the same engine. The title page also has a trailer that plays itself and a full run to watch, and you can take over from it at any moment.

From `game/` with Node.js 22 or newer:

```sh
npm ci && npm run check
```

Then open `game/dist/index.html`. Testers can download the file CI built instead, see [For testers](game/README.md#for-testers). Controls and more: [game README](game/README.md).

## The next look (`studies/`)

A photoreal toy world with a new hero, 53 bullies and a first level. [What lives where](studies/README.md), [the design](game/docs/DESIGN_V3.md), [where it stands](HANDOFF.md), [what is still open](studies/OPEN.md).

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
| [Wave 5 · Approved characters](prompts/wave5_approved.md) | 6 | |

[Wave 3 and 4 contact sheets](assets/sheets/) · [Room combat overview](assets/sheets/wave4_rooms_sheet.jpg)
