# The new look, on the bench

The next Blockhead Bullies: a photoreal toy world made by code. Nothing here is in the shipped game yet; `game/` does not read this folder. Install once with `npm ci` in `game/`. Every page builds to one offline file.

| Folder | What it is | Build or run, from the repository root |
| --- | --- | --- |
| [hero-v2](hero-v2/README.md) | the finished hero | `node studies/hero-v2/build.mjs` |
| [bullies-v2](bullies-v2/README.md) | Saw, Bomb and Walker, approved, and the paint and rig of every bully | `node studies/bullies-v2/build.mjs` |
| [crew](crew/PLAN.md) | all 53 bullies in `cast/`, what they share in `kit/`, a test `arena/`, commands in `tools/` | `node studies/crew/tools/showroom.mjs` |
| [goo-level](goo-level/PLAN.md) | the Slime Lab, a whole level | `node studies/goo-level/build.mjs` |
| `shared` | small pieces that the hero, the bullies and the level all need | |
| `materials`, [goo-room](goo-room/README.md) | surfaces and room parts; **the level uses them** | |
| [wind-up](wind-up/README.md), [car-canyon](car-canyon/README.md) | resting; car-canyon waits for the owner | |
| [archive](archive/README.md) | finished experiments. Nothing alive reads them | |

- **Checks**, in `game/`: `npm run test:studies` and `npm run lint:studies`.
- **Did a clean-up change anything?** `node studies/crew/same.mjs --write <file>` before, `--against <file>` after. It covers the hero and all bullies.
- **Style:** `.prettierrc.json` here, one statement per line. Shared code belongs in `shared/` or in the kit, not into another study.
- How to match a picture, step by step: [PIPELINE.md](PIPELINE.md). The clean-up plan: [CLEANUP.md](CLEANUP.md).
