# Debt named by its builder (arena)
1. arena/sim.js: one closure, huge Fighter class, lines up to 593. Split: moving, being hit, ending.
2. Position kept three times: x/z, rx/rz, bx/bz, plus stay and home. One root and one derived body position (this changes behaviour risk: high).
3. Rules in rules.js, reach.json, body.js attacksOf (writes into the loaded reach.json table), crew.json. reach.json goes stale silently. Belongs in facts.mjs.
4. Workarounds: arena caps uFlash after acting; load.js recolours gray blocks by guessing colour; NaN guards by hand in many acting.js. One place each: skin, helper-block material, safe pow/clamp.
5. Slow: touch.js tests many points of every part per frame during a strike; camera.js gathers outline points twice a frame; sim 1 to 9 ms a frame. Dead: c0/n0/hx/hz line in turn() in sim.js, void sqrt in touch.js, void h in fire(), room.floor built only to be hidden. play.mjs is three programs; table.py (writes RESULTS.md) only in scratchpad.
