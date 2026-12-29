# The new look, on the bench

The next Blockhead Bullies: a photoreal toy world made by code. Nothing here is in the shipped game yet; `game/` does not read this folder. Install once with `npm ci` in `game/`. Node 22 or newer; the tools that end in `.cjs` need **22.12 or newer**, because they load modules with `require`. Every page builds to one offline file.

| Folder | What it is | Build or run, from the repository root |
| --- | --- | --- |
| [hero-v2](hero-v2/README.md) | the finished hero | `node studies/hero-v2/build.mjs` |
| [bullies-v2](bullies-v2/README.md) | Saw, Bomb and Walker, approved, and the paint and rig of every bully | `node studies/bullies-v2/build.mjs` |
| [crew](crew/PLAN.md) | all 53 bullies in `cast/`, what they share in [`kit/`](crew/kit/README.md), a test `arena/`, commands in `tools/` | `node studies/crew/tools/showroom.mjs` |
| [goo-level](goo-level/PLAN.md) | the Slime Lab, a whole level | `node studies/goo-level/build.mjs` |
| `shared` | what the hero, the bullies and the level all need: shapes, unfolding, the baker of the paint (`bake/`), the picture of the blows, how loose pieces tumble | |
| `tools` | what every build script and every tool stands on: bundling, the browser, a stand-in for the page under node, pictures side by side | no command of its own; the commands of the crew: [crew/tools](crew/tools/README.md) |
| `materials`, [goo-room](goo-room/README.md) | surfaces and room parts; **the level uses them** | |
| [wind-up](wind-up/README.md), [car-canyon](car-canyon/README.md) | resting; car-canyon waits for the owner | |
| [archive](archive/README.md) | finished experiments. Nothing alive reads them | |

- **Checks**, in `game/`: `npm run test:studies` and `npm run lint:studies`.
- **Did a clean-up change anything?** `node studies/crew/same.mjs --write <file>` before, `--against <file>` after. It covers the hero and all bullies.
- **Style:** `.prettierrc.json` here, one statement per line. Format with `game/node_modules/.bin/prettier --write <files>`, but not `crew/far/lists/`, which a tool writes. Shared code belongs in `shared/` or in the kit, not into another study.
- How to match a picture, step by step: [PIPELINE.md](PIPELINE.md).
- **What is still open**, faults, wishes and questions: [OPEN.md](OPEN.md).
