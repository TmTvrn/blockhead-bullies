# Bullies v2: saw, bomb and walker

The three bullies as photoreal toys, made only by code. All stand in one room, play every move of the original game and fight hero v2 with the original game's foe classes. Why they work and what to protect: `game/docs/CHARACTERS.md`. `PLAN.md` holds the contract, `audit/` what was kept from every earlier model, `fx/README.md` the effects.

- Build: `node build.mjs` writes `dist/bullies.html` (one file). `node build.mjs saw|bomb|walker|paint|face|fx` builds a bench.
- Pictures: `SIZE=1024 node views.cjs bullies out.png 900 560 "go.pick('saw')" "go.does('saw','Attack!');go.run(1)"`
- Tests: `node --test arena.test.mjs`, and `node --test` on the two test files in `../hero-v2`.
- Address options: `?room=sunset|neon`, `?quality=low|medium|high`, `?size=1024`.

Open: load time, speed on phones and other graphics cards (smooth on an M2 MacBook Air with 8 GB), the walker's feet slide a little when he turns on the spot (.16 m/s), slight overlaps when he buckles, the bright line along the saw's teeth is broken chips. Not in `game/` yet.
