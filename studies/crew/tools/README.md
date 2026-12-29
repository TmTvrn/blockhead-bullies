# The tools of the crew

Run them from anywhere: `node studies/crew/tools/<command>`. They need `npm ci` in `game/` once. The `.cjs` ones need **Node 22.12 or newer**, because they load modules with `require`; for the others Node 22 is enough. The ones with a browser also need Playwright (`NODE_PATH` to where it lives), the ones that paste pictures python3 with Pillow. The head of each file says which switches it has.

| Command | Question | Writes | Browser |
|---|---|---|---|
| `check.mjs <name...\|all>` | is anything broken: contract, budget, floor, numbers, order of the clips? | nothing | no |
| `still.mjs <name...\|all> [table.md]` | where does he freeze? | the table, if named | no |
| `cost.mjs [name...]` | what does he cost the processor per frame? `--same <folder>`: is he the same as before? | **without names `reviews/cost.md`** | no |
| `noise.mjs [name...]` | does every blow sound? | nothing | no |
| `noise.mjs --board [out.jpg]` | do the noises have what the real thing has? | `reviews/noise.jpg` | yes |
| `facts.mjs [name...]` | his numbers for the game | **`crew.json`, `CREW.md`** (`--check`: nothing) | no |
| `sheet.cjs <name> [out.jpg]` | how does he look, nine pictures? | `cast/<name>/sheet.jpg` | yes |
| `film.cjs <name> <out.jpg> <view> <clip...>` | how does a clip move? | the picture | yes |
| `views.cjs <name> <out> ...` | how does the bench page look from here? | the picture | yes |
| `lineup.cjs shoot`, `paste` | do the outlines differ, all to one scale? | `reviews/` | yes |
| `fights.cjs <name...> [out.jpg]` | can he be beaten, and does he come back whole? | `dist/fights-<name>.jpg`, `.json` | yes |
| `damage.cjs shoot`, `paste` | how do dents and tears look? | a temp folder, the picture | yes |
| `open.cjs <out.png> [name...]` | does one see when a mount is open? | the picture | yes |
| `dress.cjs [name...]` | how long does dressing him take, and is the paint the same? | `OUT`, `SHOTS` | yes |
| `stage.cjs` | does it stutter when eight arrive? | `SHOTS` | yes |
| `showroom.mjs`, `arena.mjs` | build the two pages (`showroom.mjs --check` also visits its page) | `dist/` | only `--check` |

Files the game reads are also written by `../far/lists.mjs` and `../arena/play.mjs --reach`. Look at `git diff` after these and after `facts.mjs`.

What they share is in `lib/` (who is in the crew, how a bully stands, what runs inside a page) and in `studies/tools/` (`bundle.mjs`, `browser.mjs`, `stand-in.mjs`, `python.mjs`). A new tool starts there.
