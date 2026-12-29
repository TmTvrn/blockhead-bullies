<!-- Working note for the clean-up of 26 December 2026. It is deleted when the clean-up is done. -->

# Where it stands

**Done:** P0, P1, P2, G1, K1, P3 (7aa98c9, the move), A1 (cfdf792, without die, orbiter, striker and tuba), the formatting (a8ca7c4, without lane B, `crew/far` and `goo-level`). After each step all 57 figures had the same fingerprint. **Open:** [cleanup/README.md](cleanup/README.md).

# Decisions of the director (they win over the plan below)

1. **Formatting comes right after the move, not "some day".** One person, one commit, all branches at rest: the settings of lane D (120 columns, one statement per line) over `hero-v2`, `bullies-v2`, `crew`, `shared` and `studies/tools`. Lane D formats `goo-level` itself with its own script. Proof: the minified pages are the same byte for byte. Section 8's "leave the long lines alone" is void.
2. **MOVED means: moved and formatted.** Nobody but the director edits `studies/` between LANDED and MOVED.
3. **Lane D may give every part of the level its own folder**, as in its trial. This replaces L2.
4. **Few tests, as the owner wishes.** One fingerprint (`crew/same.mjs`) or one equal bundle per finished package. No contact sheets, no long bot rounds, no new test tools beyond those named here. CI: lint, the existing tests and the bundle check, nothing more.
5. **Lint rules for `studies/`:** only those that find real faults (`no-undef`, `no-unused-vars` and the like). The rest are advice, not red.
6. Speed work that changes how things are built belongs to the round after this one.
7. Packages P1, P2, G1 and K1 run now. The optional step 10 is left out.

# Clean-up plan, Blockhead Bullies (state: a8ee988, 26 December 2026)

**How it was checked.** "Checked" means that I, a reader or a sceptic saw it in the code. "Unverified" means nobody proved it.

I copied the tracked code to the scratchpad and made the moves out of the old studies there:
- That covers `shared/`, `archive/` and `car-canyon/draft/`.
- 1,725 relative imports were resolved. None broke. The 7 that do not resolve are the same 7 as before the moves: text inside bundle strings and comments.
- **Not simulated:** the crew tools, `noise/ear.js`, `showroom.html`, and any build.

**State of the repository**
- `origin/claude/sweet-johnson-qan2pw` is fully in HEAD.
- `origin/claude/happy-gauss-oohb0s` is not. It changes 18 files in 10 lane B folders.
- `studies/crew/same/play.mjs` and `same/page.js` are untracked, and `same.mjs` has an uncommitted edit. That tool is the main proof for this plan, so it must be committed first.

**Contradictions, resolved**

| Question | Decision |
| --- | --- |
| Shared pieces in `studies/shared/` or beside the bullies? | `studies/shared/`. The old `common/` goes to the archive, so there is only one shared folder. |
| Archive the old studies, or only label them? | Archive them in the one moving commit. `car-canyon` first gets its own copy of what it needs. |
| Move the crew tools? | Yes: 16 commands to `crew/tools/`, same names and extensions. `build.mjs`, `same.mjs` and the tools inside `arena/`, `far/` and `noise/` stay. |
| Exact mode in `cost.mjs`? | No. `same.mjs` compares exactly already. |
| Rename DESIGN_V3.md? | No, only link it. |
| CI for studies | A job of its own, so an unfinished bully never blocks the game's build. |

---

## 1. Target layout

```
README.md HANDOFF.md TODO.md AGENTS.md ROSTER.md   assets/ prompts/ tools/ kits/   (stay)
game/                      the shipped game (no folder moves)
studies/
  README.md                NEW: map, status, build commands
  PIPELINE.md BOARD.md diff.py plane.py sheet.py   (stay)
  shared/                  NEW: edges.js noise.js solid.js shade.js shapes.js
  tools/                   NEW: bundle.mjs browser.mjs views.mjs grid.py
  hero-v2/  bullies-v2/    characters (stay)
  crew/
    PLAN.md LANES.md CREW.md crew.json build.mjs same.mjs same/
    cast/ far/ arena/ royals/ concepts/ reference/
    bench/                 + showroom.html
    kit/                   + springs.js rub.js load.js hit.js tears.js, acting/
    noise/                 + ear.js (was kit/noise.js)
    tools/                 NEW: 16 commands, README.md, lib/
    briefs/                NEW: CONCEPTS.md REDESIGN.md
    reviews/               only open or generated reviews
  goo-level/               (stays; view/ is tidied later by its owner)
  materials/  goo-room/    live, used by goo-level (stay)
  wind-up/  car-canyon/    resting (stay); car-canyon/draft/ is new
  archive/                 hero common valley canyon fortress lab clay-valley
                           BRIEF.md shot.cjs overview.jpg crew/reviews/
```

### The one moving commit (P3)

**Condition:** lane B is merged, nobody has uncommitted work, and P2 is in. P2 creates `edges.js` and `noise.js`, which are cuts and not moves.

| From (under `studies/`) | To | Reason | What changes with it |
| --- | --- | --- | --- |
| `hero/solid.js`, `hero/shade.js` | `shared/` | the approved hero needs them | imports in hero-v2 `body.js:6`, `hands.js:8`, `rig.js:4`, `bench/skin.js:5` |
| `valley/shapes.js` | `shared/shapes.js` | base of every bully | `bullies-v2/kit/solid.js:10`, and its comment in line 1 |
| `canyon/place.js`, `canyon/track-path.js` | `car-canyon/draft/` | nothing alive may import from the archive | `car-canyon/layout.js:4-5` and the comment in line 2; `car-canyon/README.md:3` |
| `hero`, `common`, `valley`, `canyon`, `fortress`, `lab`, `clay-valley` (156 files, minus the 2 builds deleted in P2) | `archive/<same name>/` | finished; unclear today which one counts | list A |
| `BRIEF.md`, `shot.cjs`, `overview.jpg` | `archive/` | belong to those scenes only | list B |
| `crew/{arena,check,cost,facts,noise,showroom,still}.mjs`, `crew/{damage,dress,fights,film,lineup,open,sheet,stage,views}.cjs` | `crew/tools/` | commands stay behind when the crew moves into the game; `stage`, `open`, `noise`, `arena` share names with game code | list C |
| `crew/showroom.html` | `crew/bench/showroom.html` | belongs to `bench/showroom.js` | the `readFileSync` in `showroom.mjs:26` |
| `crew/kit/noise.js` | `crew/noise/ear.js` | its sounds and lines are in `noise/`, and nothing else in `kit/` uses it | list D |
| `crew/ROSTER.md` | `crew/briefs/CONCEPTS.md` | two files are called ROSTER | `LANES.md:8`, `PLAN.md` link → `../PLAN.md`, about 50 picture links → `../concepts/` |
| `crew/REDESIGN.md` | `crew/briefs/` | design intent, not a contract | no reference from outside |
| `crew/reviews/{fights,nan,wear,family}.md` | `archive/crew/reviews/` | carried out | `family-2.md:50` names `wear.md`; their own relative links |

The two rows for `briefs/` need lanes B and C to be closed. If they are not, leave both rows out and do them in P10.

**List A, archive**
- One-line re-exports at the old places, because the archived scenes import each other there:
  - `hero/solid.js` and `hero/shade.js`: `export * from '../../shared/…'`
  - `valley/shapes.js`: the same
  - `canyon/place.js` and `canyon/track-path.js`: `export * from '../../car-canyon/draft/…'`
- The re-exports P2 left in `hero/surface.js` and `common/pbr.js`: `../shared/` → `../../shared/`.
- `../../game` → `../../../game` in `common/build.mjs:10`, `clay-valley/build.mjs:11`, `clay-valley/page.js:2-3`.
- One more `.parent` in `hero/prepare.py:9`, `valley/prepare.py:11`, `valley/compare.py:10`.
- Command lines in the seven READMEs and in file headers.
- `lab/README.md:8` → `../../goo-room/README.md`.
- The comment in `wind-up/layout.js:2`.

**List B, documents**
- `HANDOFF.md:9` and `:11`, `TODO.md:25`
- `PIPELINE.md:4`, `72`, `73`, `117`
- `assets/requests/pbr-8k/RED-ENAMEL-V2.md:17` (3 links) and `HANDOFF-LOCAL.md:16`. Change paths only, never the prompts or pictures.
- `BRIEF.md:3` → `../PIPELINE.md`
- One line on top of `bullies-v2/audit/{saw,bomb,walker}.md`: "Old studies are now under studies/archive/."

**List C, crew tools**
- Every tool gets `CREW` (the crew folder) in place of `here` or `__dirname`. That covers `game`, `cast`, `dist`, `bullies-v2`, `reviews` and `resolveDir`. `film.cjs:4` goes one level higher.
- **Trap:** tools that start other tools need the tools folder, not `CREW`. `facts.mjs:67` starts `check.mjs`. `arena/facts.mjs:6` must start `../tools/facts.mjs`. `noise.mjs:61` must load `../noise/board.mjs`. The `./arena/facts.mjs` import in `arena.mjs:7` also changes.
- **Trap:** `facts.mjs --check` compares CREW.md with its own text. The command name in `facts.mjs:72` and `:88`, `CREW.md:3` and `crew.json:2` must change together. The same goes for `still.mjs:22` and `reviews/still.md:3`.
- Documents: `crew/PLAN.md:33, 61, 64, 87`; `reviews/cost.md:3, 84`; `reviews/damage.md:3, 12`. Leave older reviews as history.
- Comments: `bench/{dress,showroom,stage}.js`, `kit/weld.js:7`, `arena/rules.js:1`, and the header of each tool.
- `LANES.md:16-17` does not change, because `build.mjs` stays.

**List D, noise:** `noise/ear.js:13-14`, `arena/main.js:12`, `bench/showroom.js:13`, the bundle strings in `noise.mjs:19` and `noise/board.mjs:23`, and comments in `noise/voices.js:1` and `noise/bake.js`.

**Also in this commit:** add `studies/shared` and `studies/tools` to the folder list in `get()`, `goo-room/tool.mjs:61`. Otherwise an outside checkout gets a hero without his shared files. An old checkout needs `get` twice.

**After the move:** ignored `dist/` folders stay at the old places. Check them with `git status --ignored`, then remove only those.

---

## 2. Archive and delete

**To the archive:** see the table. After P2 and the `draft/` step no living code imports these folders (import search and simulation).

| Delete | Proof |
| --- | --- |
| `hero/build.mjs`, `valley/build.mjs` | `common/build.mjs hero` and `valley` give the same output, by hash. Only their own headers and two READMEs name them. |
| `hero-v2/strip.cjs` | named nowhere but in itself |
| goo-level: `view/things/gray.js`, 7 overridden skins, `lampOf`, `L.hazards`, `L.knocks`, the `bench/` branch in `build.mjs` | all 9 gray makers are overridden; the names have no reader; the folder does not exist |
| goo-level: 28 of 39 imports in `view/room-parts.js` | every use has a literal name. Keep `broken-nozzle`, `foam-chunks`, `gauge`, `goo-strings`, `lever-hatch`, `pipe-run`, `pump`, `slime-barrel`, `slime-puddle`, `small-tank`, `valve`. The parts themselves stay in goo-room. |
| crew: `littles()` in `kit/first.js`, `patted()` in `kit/change.js` | only definitions found, on the branches too. Search again before deleting. |
| crew: 14 exported `SOLES`, all in lane B | no reader |
| `bullies-v2/build.mjs`: stand-in for `fx/fx.js` | the file is in git |
| game: cues `humSleep snap clawOpen clawShut chainLoad craneGo groan start slide peel`, effect `snap`, sounds `ui:slide` and `ui:peel`, the Hum's `sleep`, mood `snort` | searched by name; no name is built from pieces. Keep the sound `far:groan`, `ui:slam` and `chainSnap`. Take `snap` out of the list in `game/test/view/fx.test.js`. |
| game: `sing` and its import `drain` in `throat.js` | no caller |
| 13 pictures: goo-room `reviews/round-1..3`, wind-up `reviews/round-1` and `round-3`, goo-level `reviews/lead-1`, crew `reviews/lineup-*` (7) | nothing reads them. The lineup pictures are named only by `family.md`; write the last commit's hash there. This does not shrink the repository. |
| local worktree `.claude/worktrees/agent-a0955c496e68b1f7b` | its commit is in HEAD. Needs the coordinator's yes. Use only `git worktree remove --force`: its `game/node_modules` is a **link to the one everybody uses**. Leave the two worktrees in the scratchpad alone. |

**Keep, although it looks dead:** `cast/_proof` (test page of `kit/stuff.js`), `crew/same.mjs`, the TOSS/OUT/HIT line in `gags/script.js`, `damage-1.jpg` and `damage-2.jpg`, `memory*.jpg`.

---

## 3. Shared code

**Main proof:** `node studies/crew/same.mjs --write <file>` before, `--against <file>` after, without `--eps`. It covers models, dress, shaders, clips and 160 poses. It does not cover the arena, showroom, fights, falling apart, far versions or sound. Those need the kit tests and the check named with each package.

### studies/shared (P2 and P3)

| File | Contents | Used by |
| --- | --- | --- |
| `edges.js` | `edges`, cut unchanged with its two comment lines out of `hero/surface.js` | hero-v2 `body face hands horn`, `bench/skin` |
| `noise.js` | the string `NOISE` from `common/pbr.js` | `hero-v2/face.js` |

In the old files: `export { edges } from …` in `surface.js`; `import { NOISE } …; export { NOISE };` in `pbr.js`, because `pbr()` uses it. Do not merge it with the `NOISE` in `hero-v2/skin/fields.js` or `bullies-v2/fx/pool.js`.

A sceptic bundled all five shared pieces this way: hero-v2, bullies-v2 and goo-level came out byte for byte the same.

### crew/kit/springs.js

```js
export const springOf = (w, damp, lag, limit) => ({ x: 0, v: 0, w, damp, lag, limit, was: null });
export function run(s, dt, want, push = 0)          // the common body, letter for letter; NO default for want
export const settle = (s, dt, want = 0, push = 0) => { run(s, dt, want, push); return s.x; };
export const free = (w, damp, limit) => ({ x: 0, v: 0, w, damp, limit });
export function swing(s, dt, push = 0)              // the kind without want, lag and was
```

Import with `as spring` and `as run`, so call lines stay as they are. `kit/broken.js` already has another `spring`, which draws a coil. Keep the text `-= 1 / 240) {`, because `cost.mjs` counts by it.

| Function | Lanes A and C | Lane B |
| --- | --- | --- |
| `run` (36) | 24: boxer carousel charger croc die digger domino foldfrost geyser guzzler magma mantis orbiter piledriver potter punchy scissor shellroll skate snapper squeezer striker tuba tunnel | 12: beetle bubbler cindertop drum hopper lizard marbler pounder quakehammer roller springsurge steamjaw |
| `settle as run` (4) | dredger jugglers pincers slinger | none |
| `free`, `swing as run` (5) | bridge cobra ribcage siphon swingball | none |
| keep their own | none | clawpod gravitydrop magnet sweeper thunderloop |

The `run` in `dredger/slime.js` and `slinger/slime.js` builds geometry. Do not touch it.

Extra proof, run once and not kept: 100,000 random sequences with NaN, `undefined` and `dt = 0`, old against new, compared with `Object.is`.

### crew/kit/acting/ (one family per commit)

| File | From | Exports | For |
| --- | --- | --- | --- |
| `floor.js` | `moves.js` | `reach(upper, fore, a, b, to, pole)`, `place(root, joint, at, turn)`, `where(root, joint, at, turn)`, `class Floor(me)`, `toss(out, a, b, time, high, t)`, `calm(parts, kinds, k)`, `class Drops(mesh, keep = 6, lies = 0.55)` | carousel croc piledriver potter skate squeezer; B: springsurge. Squeezer passes 0.25. |
| `loose.js` | `loose.js` | `makeLoose(me, root, names)`, `course(keys)`, `rev(speed, total, end)` | charger magma snapper tunnel mantis scissor |
| `frame.js` | `frame.js` | `makeFrame(me, { fresh, aim, apply, names, fade, hard, keep })` | charger mantis scissor snapper |
| `limbs.js` | `limbs.js` | unchanged | dredger jugglers pincers slinger |
| `drips.js` | `dredger/slime.js` | unchanged | dredger slinger |
| `pieces.js` | `foldfrost/tools.js` | unchanged; the longer `pieces()` is safe, as only foldfrost has more than 5 fields | digger domino foldfrost shellroll geyser guzzler |
| `plates.js` | first half of `geyser/tools.js` | unchanged | geyser guzzler |
| `boots.js` (last) | `feet.js` | only `boots`, `track`, `hulls`, `lowest`, `soleOf` | die orbiter striker tuba |

Every `burst()` and `stand()` stays in its folder. Move text, never rewrite sums. No forwarding files.

### Other shared code

| File and signature | Call sites | Equality |
| --- | --- | --- |
| `crew/kit/rub.js`: `rub(parts, RUB)`, passing `p.node` | A and C, 13: boxer charger dredger jugglers magma mantis potter punchy scissor skate slinger snapper squeezer. B, 9: cindertop clawpod gravitydrop hopper magnet quakehammer roller springsurge steamjaw | same syntax trees; five ignore the 4th value |
| `crew/kit/load.js`: `fewer(parts)`, `freeBody(b, frees)`, `propShadows(own)`, `hush(me)`, `fallsOf(id, me, act, mounts, REEL)` | `bench/showroom.js`, `bench/fight-mode.js`, `arena/load.js`, `arena/body.js`, then `kit/stage.js` | same bodies. Keep the order of the free calls, the moment of `fallsOf` and `o.material?.`. The copies of `hush` in `fights.cjs`, `bullies-v2/main.js` and `goo-level/view/crew.js` stay. |
| `crew/kit/hit.js`: `hitWord(id, CARD, own = {})` | `bench/fight-mode.js`, `arena/main.js`; the arena passes its longer saw text | print all 53 hints for both pages, before and after |
| `bullies-v2/skin/look.js`: `LOOK` | `skin/plain.js`, `crew/far/far.js` (list built in the order of KINDS) | a sceptic compared all nine entries |
| `bullies-v2/rig.js`: private `joined(name, nodes)` → `{ root, joints }` | `frame()`, `rough()` | only `frame()` goes on to update the matrices |
| `bullies-v2/reel.js`: `player(reel, state)`, name or clip object | 10 crew files pass their own REEL. The name form stays for `bullies-v2/main.js` and `same/`. | `check.mjs` and `facts.mjs` print the same |
| `crew/kit/tears.js`: `TEARS` | `kit/stage.js`, `arena/load.js`, `bench/showroom.js`, `open.cjs`, `damage.cjs` | a constant |

`FIRST` moves out of `kit/fight.js` into the models of saw, bomb and walker. Keep the order of the spreads. Change `damage.cjs` and `fight.test.mjs:189, 197` with it.

---

## 4. Speed

Clean-up brings one real gain per frame. The rest is loading.

| # | Where | Gain | How |
| --- | --- | --- | --- |
| 1 | goo-level, camera wall probe (`view/main.js`) | **1.96 → 0.12 ms a frame** (node, busy machine). Same numbers in 9,000 frames, half with a turned camera. | In `look()`, fill a reused short list from `L.solids`: same order, a box around both rays, 0.5 m margin, distances 1.8 and `far`. Then call `wallAt(close, x, y, z)`. |
| 2 | game, start-up sounds nobody plays | about 116 of 1,341 ms in node. That count left out `groan`, so it is approximate. | dead cues, section 2 |
| 3 | goo-level, unused room parts | about 90 KB of about 2.1 MB | section 2 |
| 4 | cast helpers | 48 KB of 2.58 MB minified, exact copies only | section 3 |

**Not done, with reasons**
- Fight mode rays: about 0 to 3 % of the time, showroom only. The faster way would move the hints.
- Dropping the material clones in `p34.js`: could shift marks on the drums.
- Cheap brass on the low setting: would change the picture.

**Next, needs its own task.** `L.tick` took 2.4 ms under the profiler, so it is the next thing to measure. Browser, graphics card and phone times are **unverified**; nobody measured them.

---

## 5. Tools, tests, CI

**studies/tools/**
- `bundle.mjs`: finds esbuild, sets `nodePaths`, handles the page template and the `</script>` escape. `target` and `minify` can be left out or changed, because `open.cjs` has no target and `stage.cjs` has `PLAIN`.
- `browser.mjs`: launch with each tool's own flags, error listeners, waiting, clean-up. Look for playwright through NODE_PATH first, then `game/`. Keep the watchdogs of `sheet` and `fights`.
- `views.mjs` and `grid.py`: one body for the three `views.cjs` and `goo-level/shot.cjs`. These stay as short commands. Column rule, waiting time and first query are arguments. Single pictures are removed afterwards.

**crew/tools/lib/**
- `crew.mjs`: `CREW`, `TOOLS`, `FIRST`, `everybody({ acting })`, `crewPlugin(list)`. No shared reading of names: "no names" means different things in each tool.
- `undressed.mjs`: fake page and document, `seeded()`, `importBundle()`. Each tool keeps its own `raise()` and its own moment for the document.

**Rules**
- `.cjs` stays `.cjs` and loads the library with `await import()`. One tool per commit; hash the built page before and after.
- The `hero-textures` stub disappears from the new code. It stays in `same.mjs`, which bundles older copies. The `cast:` stand-in in goo-level stays, and goo-room and materials are not touched.
- `studies/shot.cjs`: replace the fixed path with `pathToFileURL(join(__dirname, stage, 'dist', stage + '.html'))`.

**Tests: only what exists, plus one cheap check**
- `test:studies` in `game/package.json`: hero-v2/moves, bullies-v2/arena and the three in crew/kit. A sceptic saw 70 of 70 pass in 20 s.
- `test:studies:slow`: `hero-v2/acting`. It passes, but took about 100 s on a busy machine. Not in CI until timed there.
- `studies/bundle.test.mjs`: esbuild with `write: false` over the cast, `kit/stage`, the showroom, hero-v2, bullies-v2 and goo-level. A trial took about 2.5 s. It proves only that names resolve; say so in the file.
- `goo-level/play/check.mjs`: runs `run.mjs` and `deep.mjs` and prints seconds, falls, hits, beads and end position. CI looks only at the exit code. `run.mjs` needs no seed; four runs were identical.
- `game/eslint.studies.js` with few rules, `no-undef` first. Run it from the root with `-c`. Fix `studies/lab/walker.js:46` (`const z = …, draw = …`) at the same time.

**CI:** a second job `studies` with its own time limit: checkout, Node 22, `npm ci --prefix game`, lint, `test:studies`, bundle check, goo-level check. Not part of `npm run check`.

---

## 6. Documents

| File | Change |
| --- | --- |
| `studies/README.md` (new) | folder, what it is, status, who uses it, build command. Say plainly that goo-room and materials are live and car-canyon is on hold. |
| `studies/archive/README.md` (new) | one line per folder: what it was, what replaced it |
| `README.md` | "Where everything lives". First links: `DESIGN_V3.md`, `CHARACTERS.md`, `studies/README.md`. Spring Valley is the design of the shipped game. |
| `HANDOFF.md` | rewrite line 3 and "Where things stand" only. Keep settled items, rules, Roblox notes and "Ask before starting" word for word. Sections 1 to 3 move unchanged to `game/docs/ART_BIBLE.md`; correct their links and the pointer in README. |
| `TODO.md` | the open owner questions of section 9 |
| `game/docs/ARCHITECTURE.md` | which files `studies/` reads (`core/math`, `kit/curves`, `kit/feel`, `course/solids`, `tuning`, `hero/*`) and the search command |
| `game/README.md` | a link to `DESIGN_V3.md` |
| `crew/tools/README.md` (new) | one table: command, question, what it writes, browser or not. Warn that `cost.mjs` without names rewrites `reviews/cost.md`, and that `facts`, `lists` and `play --reach` write files the game reads. |
| `crew/PLAN.md` | import `rub` instead of copying it; the new kit files; `p = clamp01(p)` first in `aim()`; the `hop()` note; reach and "do not shorten their recover" from `fights.md`; no `/tmp` path; "never swap `x ** 3` for `x*x*x`, nor one random formula for another"; new code: one thought per line, about 160 characters |
| `crew/kit/stage.js`, line 1 | say what is true: only its bench and its test use it |
| `crew/reviews/family-2.md` | stays, with a short "still open" list checked by the director |
| `BOARD.md`, `wind-up/TASKS.md` | one line: "Resting since 25 December 2026. Gemini is done, GPT parts are open. `goo-room/tool.mjs` reads this path." |
| `PIPELINE.md` | the lasting lines of BRIEF.md (`?still`, `pose()`, `shot(dt)`); shared code belongs in `studies/shared` |
| `CHARACTERS.md` | beside the triangle numbers only: "counted when this page was written; today's numbers: CREW.md" |
| `bullies-v2/audit/*`, `bullies-v2/PLAN.md` | the scratchpad pictures: "(sheet not kept)" |
| goo-level | event table in `CONTRACT.md` and a short `README.md`. The level's lead clears `ASK.md` between rounds. |
| Rule for `sheet.jpg` | commit when a bully is finished, and again only when his look has really changed. Same sentence in LANES.md rule 4. |

---

## 7. Work packages

Packages under the same step number may run at the same time; they share no files.

| Step | Package, owner | Files | Done when, proof |
| --- | --- | --- | --- |
| 0 | **P0 Base**, director | `crew/same*`, merge | `same/` is committed; happy-gauss is merged; everyone has pushed. Fingerprint of all written. Hashes of the built pages (hero, bullies, saw, showroom, arena, level) and the output of `play/run.mjs` kept in the scratchpad. |
| 1 | **P1 CI**, director | `ci.yml`, `game/package.json`, `game/eslint.studies.js`, `studies/bundle.test.mjs`, `lab/walker.js` | both jobs green; a renamed export on a throwaway branch turns `studies` red |
| 1 | **G1 Game**, game | `game/src/audio`, `game/src/view/fx`, `game/test`, `game/README.md`, `game/docs/ARCHITECTURE.md` | `npm run check` and `npm run smoke` pass; every remaining sound has the same hash for v = 0, 1, 2 |
| 2 | **P2 Cut**, director | `shared/edges.js`, `shared/noise.js`, `hero/surface.js`, `common/pbr.js`, hero-v2 imports; delete two builds and `strip.cjs`; `shot.cjs` path | `same.mjs --against` clean; pages of hero-v2, bullies-v2 and goo-level byte for byte the same |
| 3 | **P3 The moving commit**, director; everybody else stops | section 1. First run `fights.cjs drum marbler thunderloop`: all three must be whole before `fights.md` is archived. | `same.mjs` clean; pages equal; `facts.mjs --check` and `lists.mjs --check` as before; `common/build.mjs lab`, `canyon`, `fortress` and `tool.mjs build room --room car-canyon` build; every moved tool ran once; all links resolve; `git diff -M` shows renames and path lines only |
| 4 | **K1 New kit files**, crew kit | `kit/springs.js`, `kit/rub.js`, `kit/acting/*`; a second number `motion` in `facts.mjs`, a note only, like `rules` | random spring test equal; nobody imports them yet |
| 4 | **L1 Level speed**, goo-level | `view/main.js`, `room-parts.js`, `kit.js`, `things/{gray,index,p34,p56-kit}.js`, `skins.js`, `sim/world.js`, `build.mjs`, `play/check.mjs` | old and new probe equal (`===`) over 9,000 frames with turned cameras; same maker chosen for every name; run result equal; pictures at checkpoints equal |
| 5 | **A1 Helpers**, crew lanes A and C | their `cast/` folders: springs, families, rub, deleted copies | per family: `same.mjs`, `check.mjs`, kit tests |
| 5 | **B1 Helpers**, crew lane B | its 19 folders: 12 springs, springsurge's `floor.js`, 9 rubs, 14 `SOLES` | the same |
| 5 | **K2 Loader and tables**, crew kit | `kit/{load,hit,stage,first,change}.js`, `bench/{showroom,fight-mode}.js`, `arena/{load,body,main}.js`, `bullies-v2/rig.js`, `skin/{look,plain}.js`, `far/far.js` | kit tests; `showroom.mjs --check` and `arena/play.mjs` print the same; three stills equal pixel by pixel |
| 5 | **L2 Level drawing tools**, goo-level | `view/tools/{mass,lacquer,melted,rooms,machines}.js`; one `brass(ctx)` with today's behaviour; then split `p12`, `p34`, `p56` by part; owner table | moves only, each with its scratch objects and WeakMaps. **Trap:** `handwheel` exists twice; the tool version gets another name. Same maker for every view and skin; `go.cost()` equal. |
| 6 | **K3 FIRST, TEARS, player**, crew kit; lanes A and C hand over saw, bomb, walker | `kit/{fight,tears,stage}.js`, `fight.test.mjs`, three `model.js`, `reel.js`, `arena/{body,load}.js`, `bench/{showroom,fight-mode}.js`, the crew tools that write REELS, `damage.cjs`, `reviews/damage.md` | `same.mjs`, kit tests, unchanged entries for the three. `rules` in crew.json may change. |
| 7 | **T1 Tool library**, crew kit | `studies/tools/*`, `crew/tools/*`, `crew/build.mjs`, builds and views of hero-v2 and bullies-v2, `arena/play.mjs`, `far/lists.mjs`, `noise/board.mjs`; goo-level hands over `build.mjs` and `shot.cjs` | pages byte for byte the same; text output of check, still, noise and play unchanged |
| 8 | **P9 Numbers**, director, once | `crew.json`, `CREW.md` | only `stamp`, `motion` and `rules` differ. If a measured value differs, stop. |
| 9 | **P10 Documents**, director; ASK.md by the level's lead | section 6 | every relative link resolves; text only |
| 10, optional | **L3 `view/main.js`**, goo-level | take out quality, `window.go` and the camera | camera path equal over 60 s. Input and menu stay unless tested by hand. |
| 10, optional | **Unused names**, each owner his own folder | unused imports and Math names only, one folder per commit | `same.mjs`, or equal minified bundles for goo-level |

**If time is short,** do P0 to P3, L1, A1, B1 and P10. They carry most of the value.

---

## 8. What we leave alone

- **hero-v2, bullies-v2, crew, goo-level, materials, goo-room, wind-up, car-canyon** keep their places. crew alone has about 300 import lines into bullies-v2. Final names come once, with the move into `game/`.
- **goo-level's own tidying** is not in the moving commit: it splits files, and that belongs to the level's owner.
- **Four ways to load a bully.** Moving all pages to `kit/stage.js` changes dents, far skins and loading order (question 3).
- **Look-alike formulas:** random numbers, `bounce`, cubic eases. Results differ and things would move.
- **The walking speed line in 26 `tick()` functions.** No check covers it, and the gain is one line each.
- **Clawpod, gravitydrop, magnet, sweeper and thunderloop springs; the five special `rub`.** They really differ.
- **The two damage rules** (`sim/foes/kit.js`, `kit/fight.js`). Merging them changes play.
- **The three `many()` in goo-level.** They differ in shadows, start count and materials.
- **Long lines and formatters.** Open work would conflict everywhere. Consider one formatting commit when all branches are merged.
- **The old bodies in `game/`, palette colours, `prompts/`, git history.** They are settled, soon replaced, or the owner's. `assets/` changes only in the path lines named in list B.
- **A test for unused exports.** It would miss `sing`, the very case it was meant for.

---

## 9. Questions for the owner

1. **Will the GPT team come back to the goo room and the winding road?** The board still lists open parts. If not, we can archive `BOARD.md` and remove the waiting command.
2. **Does the Roblox rule "no look may depend on a custom shader" still hold?** The approved hero and bullies depend on their own shaders. Until you answer, we only note the contradiction.
3. **May the level, arena and showroom later load bullies through one shared loader?** It would remove the largest remaining duplicate. In the level, dents and distant bullies would look slightly different, so you would get before and after pictures first.
