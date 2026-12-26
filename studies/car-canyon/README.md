# The car canyon, clean assets

Scene C (`reference/picture.jpg`) rebuilt from the rough draft in `studies/archive/canyon/` (its camera and its road are in `draft/`) with finished parts and formula materials. It will grow into a full stage, so every part must hold up from all sides and close by. Good assets matter more than the exact pose of the picture.

- Shared rules and shape kit: `studies/goo-room/README.md`, `studies/goo-room/kit/shapes.js`. Look at `studies/wind-up/parts/` and `studies/wind-up/kit/` for the level wanted.
- Where things stand: `layout.js`. Kinds of material: `kit/materials.js`. Light and sky: `world.js`. Hero and bullies: `cast.js` (finished figures, never changed here).
- `node studies/goo-room/tool.mjs check <id> --room car-canyon`, `... sheet <id> --room car-canyon` (your part beside the picture; look at it), `... sheet room|cast --room car-canyon` (the whole).
- No picture files and no painted light: everything by geometry and by formula. The rough draft's painted reflections and speed streaks stay out.
