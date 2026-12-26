# Debt named by its builder (stage, rig, bake, far)
1. Two skins side by side: hero-v2/skin/{bake,material,metal}.js and bullies-v2/skin/{bake,material,metal}.js, and two rig.js. A fix in one misses the other.
2. Build set-up copied: 28 files mention the `hero-textures` stand-in, most with own esbuild, browser start and fake document. One shared helper: biggest easy win.
3. Wrong place: unfold.js and base damage.js in hero-v2/skin; valley/shapes.js is the base of all bully shapes; bullies-v2/{saw,bomb,walker} belong with crew/cast; three files called stage.js (bullies-v2/bench, crew/bench, crew/kit).
4. Lines of 300 to 900 characters in stage, weld, rig, far, benches. Shaders patched by text replacement can break silently on a three.js update. plain.js colours are a copy of far.js.
5. makeModel() 58 to 183 ms each time and again per twin: cache part geometry per kind. whole:true only for map viewer and comparisons (and the approved bullies-v2 page). makeDamage for bullies only where tears is off.
Still needed from old studies by crew + bullies-v2: common/pbr.js (via hero-v2/face), valley/shapes.js (via kit/solid), hero/solid.js + surface.js (via hero-v2), hero-v2/skin/{unfold,damage,fields}, hero-v2/{room,sparks,hero,acting,moves,place}. goo-level, goo-room and older studies not checked.
Far: lists.mjs broken by the rig split (session 3), markOf counts moving ropes, walker's list never fits (corner order node vs chromium).
