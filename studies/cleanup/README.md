# Moving and formatting `studies/`

Three scripts for step P3 of [CLEANUP.md](../CLEANUP.md) and the formatting after it. They have not been run on this tree. Delete this folder when the clean-up is done.

## How to run them

All branches merged, nobody working in `studies/`, `npm ci` done in `game/`. From the repository root:

```bash
node studies/cleanup/move.mjs --check        # changes nothing, says what would happen; 5 s
node studies/cleanup/move.mjs                # moves and stages, commits nothing; 5 s
git commit                                   # commit one: the move
npm --prefix game i -D -E prettier@3.10.3    # not a dependency yet
node studies/cleanup/format.mjs --check
node studies/cleanup/format.mjs              # formats, stages nothing; 16 s
git add -A studies game/package.json game/package-lock.json   # look at `git status` first
git commit                                   # commit two: the formatting; its hash goes into .git-blame-ignore-revs
```

- `move.mjs` works everything out in memory first. If one expected line is missing it lists what is missing and stops, with nothing touched. `--no-briefs` leaves `ROSTER.md` and `REDESIGN.md` in place. `--dirty` runs despite uncommitted work.
- `format.mjs` covers js, mjs and cjs in `hero-v2`, `bullies-v2`, `crew`, `shared` and `tools`, without `crew/far/lists/` (made by a tool). It writes `studies/.prettierrc.json`.
- `pages.mjs <repo root> <out dir>` builds every page and prints two hashes: `min` as built, `plain` with full names. Run it in a private copy before and after and compare; it writes into `dist/`.

## Proven, in a private copy of commit 224125b (the tools and kit tests on the commit before it, with P2)

- 181 files move, 72 change. Every relative import of code finds its file.
- The minified pages of hero, its skin bench, bullies, their stage bench, crew saw, level, showroom and arena are byte for byte the same after the move and after the formatting.
- The five old scenes build from the archive: the same with full names, other short names when minified.
- After both steps: 70 of 70 tests (crew kit, bullies-v2 arena, hero-v2 moves) and `studies/bundle.test.mjs` pass. `facts.mjs --check saw` and `noise.mjs saw` run as well.
- After the move these ran for saw: facts, check, still, cost, noise, dress, sheet, `arena/play.mjs`.

## Not proven

- Not started after the move: `damage`, `lineup`, `fights`, `film`, `open`, `stage`, `views`, `noise --board`, `archive/shot.cjs`, `goo-room/tool.mjs`, and the three Python files. Their path lines are changed but untried.
- `same.mjs` was not run, neither here nor for P2. `far/lists.mjs` was not run.
- The condition "drum, marbler and thunderloop come out whole of `fights.cjs`" was not checked.
- `studies/README.md`, `archive/README.md` and the other new documents are not written.

## Traps

- **Move first, then format.** `move.mjs` looks for exact lines, and formatting breaks them.
- Do not create `studies/archive/` beforehand, not even with only a `dist/` in it: the script stops.
- Whole old folders move, their ignored `dist/` included. Single crew tools keep using `crew/dist/`.
- `cost.mjs` counts springs by the text `-= 1 / 240) {`. All 56 places keep it after formatting.
- esbuild gives out other short names when files move. If `min` differs, compare `plain` before you worry. After formatting only `min` can be compared.
- `move.mjs` tells of seven old names that stay in text: six in `bullies-v2/audit/` (a line on top of each file explains them) and one in `hero-v2/PLAN.md:3`.
- `helpers.mjs` and `debt/` in this folder are not mine.
