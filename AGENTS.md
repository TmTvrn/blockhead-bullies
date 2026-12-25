# Working on Blockhead Bullies

Before each task, including in an existing chat, one agent runs `node tools/refresh-kits.mjs` from the project root. Each kit checks for updates at most once per 24 hours after success. Use the same revision throughout the task. Report refresh failures, keep trusted cached copies when offline and continue independent work. Read `kits/agent-kit/START.md` for coordination. For design reviews read the project brief and `kits/design-kit/START.md`. Project instructions take precedence. Stop at review findings unless fixes were requested.

Read README.md, HANDOFF.md, TODO.md and game/README.md first. Before touching a character, its paint, light, moves or effects, read game/docs/CHARACTERS.md: it is the approved quality bar.

- Verify in game/ with `npm ci && npm run check` (Node 22 or newer).
- After changing a place, the pilot or the clip list, run `npm run cut`. Never edit marks.js by hand.
- Settled: palette families, bully faces, Pip's look and floating hands.
- Ask the owner before starting clay, Wave 5 or Wave 6 work.
- With several agents, name one owner per task and per shared table (rosters, cast, mode index).
- State a "done when" check before starting.
- Hand off with the commit, checks run, what is untested and the next action.
