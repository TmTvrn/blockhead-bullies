# Blockhead Bullies: the game

A 3D platform brawler for the browser. It builds to one HTML file that runs offline.

- [Spring Valley](docs/SPRING_VALLEY.md): the design. World, hero, bullies, villains, the route and its secrets.
- [Design, version 3](docs/DESIGN_V3.md): the next game, being built in `../studies/`.
- [Design](docs/DESIGN.md): how the screens are laid out. Space, sizes for fingers and eyes, every shape of window.
- [Architecture](docs/ARCHITECTURE.md): how the code is laid out, and where to add a bully, a prop, a sound or a place.
- [Credits](CREDITS.md): fonts and instrument recordings, and their licences.

## Build and play

With Node.js 22 or newer, from this directory:

```sh
npm ci
npm run check
```

`check` runs the linter, the tests and the build. Then open `dist/index.html` in a browser with WebGL 2. To build to another place: `npm run build -- "/path/to/Blockhead Bullies.html"`.

## For testers

You need one file, `index.html`, and a browser with WebGL 2. It needs no installing and no network.

1. On GitHub, open **Actions**, then **CI**, then the newest run of the branch you were asked to test.
2. At the bottom of the run, under **Artifacts**, download `blockhead-bullies-<commit>`. **Downloading an Actions artifact needs a GitHub login.** Without an account, ask somebody to send you the file. CI keeps it for 30 days.
3. It arrives as a zip. Unpack it and open `index.html` (double-click on a computer; on a phone, open it from the Files app in a browser).

When you report something, read out the **version** in the top right corner of the title page, for example `1a2b3c4 2026-05-01`: the commit and its date. A `+` after the commit means it was built from a copy with changes of its own, and `no-git` with a date means it was built outside git. The same line is in the yellow box if something goes wrong.

If the game stops with a yellow box, press **Reload**. What was saved stays.

## Modes

| Mode | What it is |
| --- | --- |
| **Spring Valley** | The game. Five acts from the meadow up to the King's own head. |
| **Crash Isles** | Islands around a wreck, in any order. Three crates to open, then the Queen. |
| **Bully City** | Six districts at night and 24 Hums to find. |
| **Arcade** | Ten rounds in one yard, for points. |
| **Practice** | One bully of your choice, at one of three levels. |

Spring Valley, Crash Isles and Bully City keep your run between visits: at every bell, every friend freed, a way opened and a boss or machine beaten. A win ends it, except where friends are still out there to find. **Restart** and **Again** want a second press when they would throw a kept run away. A run that was watched, taken over or started from a bell in the address leaves your own alone.

**Watch** on the title page has two choices. **Trailer** is 89 seconds of the game playing itself, cut to the music. **Full run** is the whole valley. Take over at any moment: press Enter. A run that was watched or taken over sets no record.

## Controls

| | Keyboard or mouse | Gamepad | Touch |
| --- | --- | --- | --- |
| Move | WASD or arrows | Left stick or d-pad | Left thumb, anywhere on that side |
| Jump, and again in the air | Space or C | A | Jump |
| Hands | V, J or left mouse | X or B | Hand |
| Clap | X, K or right mouse | Y or the right shoulder | Clap |
| Pause | Esc or P | Start | Pause button |
| Sound | M | | Speaker |

**Hands** does whatever is in reach: punch, grab a hook or a pair of boots, rip a cage open, pick somebody up, throw him. Between two posts, hold it and let go to be the shot. **Clap** catches a blow or a thing in flight, if you time it.

## Addresses

For looking at one thing quickly. They work on the built file too.

| Address | What it does |
| --- | --- |
| `?valley`, `?isles`, `?city`, `?arcade`, `?practice` | Starts that mode |
| `&bell=4` | Starts at that bell, counted from 0 |
| `&watch` | The pilot plays |
| `?trailer` | The trailer, `&bell=30` from second 30 |

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | All tests. In many of them the pilot plays the game from start to finish. |
| `npm run lint` | ESLint |
| `npm run test:studies`, `npm run lint:studies` | The same for `../studies/`, kept short: a few tests, whether every import resolves, and only the rules that find real faults. Most of the lint's output is advice; add `-- --quiet` for the errors alone. |
| `npm run build` | `dist/index.html` |
| `npm run smoke` | Opens the built file in a headless Chromium, goes into every mode, pauses and restarts, then breaks it on purpose. Takes a minute or so. Build first. |
| `npm run cut` | Finds the moments of the trailer again. Run it after a change to a place, the pilot or the clip list. A test says so if you forget. |

`smoke` needs Playwright, which `npm ci` does not install. CI uses a fixed version, written in `.github/workflows/ci.yml`: `npm install --no-save playwright@<that version> && npx playwright install chromium`. It draws only one frame in thirty, so it finds faults and not wrong pictures.
