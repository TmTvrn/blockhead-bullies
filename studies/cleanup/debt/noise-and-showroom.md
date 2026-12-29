# Debt named by its builder (noise, fight mode, showroom)
1. Spring in 50 cast files, two shapes (with and without lag), some NaN-guarded. Helper files copied: limbs.js x4 identical, frame.js x4 identical, moves.js 7 files/3 versions, tools.js 7/4, loose.js 6/3. One kit/spring.js.
2. ~13 scripts start their own browser and build. One tools/browser.mjs; scripts into a folder.
3. bench/fight-mode.js is a second brain beside arena/sim.js + body.js; shut mounts missing in the showroom. WORD table of 16 belongs in CARD.hit.
4. showroom, fight-mode, noise: 224 lines over 150. makeNoise does five jobs; showroom.js mixes loading, camera, input, layout, test hooks.
5. noise.js and burst.js both replace fx/emit from outside, order matters: one event list. Fight mode builds a new makeFight and casts rays at all meshes per mount ~8 times a second.
Small: rope({twist}) ignored in kit/stuff.js; noises settle, rocket unused by clips and voices.js (check others).
Order advice: spring first; formatting last (director decided: format first, after MOVED).
