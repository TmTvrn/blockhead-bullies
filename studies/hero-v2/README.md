# Hero v2

The hero as a photoreal toy, made entirely by code: shape, paint, scars, light and movement. No picture files.

- `packed.js`: what takes seconds to work out about him, for pages that want to carry it (`goo-level/bake.js`). Without it everything is worked out while the page loads.
- `node build.mjs` writes one offline page, `dist/hero.html`. `node build.mjs <bench>` builds a single part from `bench/`.
- `node --test moves.test.mjs` checks that he moves like the original game.
- `PLAN.md` holds the parts contract. Why he works and what to protect: `game/docs/CHARACTERS.md`.

## How he is made

1. **Shape**: `body.js`, `hands.js`, `horn.js`, `face.js`. Every part says what it is made of (`kind`) and which joint carries it.
2. **Unfold**: `../shared/unfold.js` cuts all parts flat and packs them on one sheet.
3. **Paint**: `skin/fields.js` holds the recipe for each material; `../shared/bake/` paints the sheet once at load, with shadowing measured on the real shape.
4. **Scars**: placed by hand in `HISTORY()` in `hero.js`. Nothing is strewn at random.
5. **Damage**: `skin/damage.js` stamps new dents, scrapes, chips and soot while playing. They stay.
6. **Light**: `room.js` draws its own HDR rooms.
7. **Movement**: `moves.js` runs the original game's own code, `acting.js` poses him, `sparks.js` adds the light.

To add a hero-class character: write the parts, call `dress()` in `rig.js`, then place its scars.
