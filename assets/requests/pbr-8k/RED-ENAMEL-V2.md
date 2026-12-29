# Red enamel v2 · Make one Walker convincing

**Claude, start here.** The 58-image run is paused. Keep the [three trial maps](v1/README.md) as evidence only. The next review is one real-time Walker alongside the hero, Saw and Bomb. Wait for owner approval before spending more generations or rolling out the result.

![Car Canyon target](../toy-scenes/v1/scene-C-car-canyon.png)

## Read the picture at two distances

At thumbnail size, the hero's pink horn and eyes lead. Walker reads as one yellow face flanked by four red hexagons. At full size, inspect the upper left launcher in the picture. The narrow rim catches a nearly continuous moving glint in a turn, but the missing paint should stay in a few fixed, irregular bites. Compare the larger scars on the knees and the protected paint beside Bomb's face. Saw's tooth tips rub down where they meet the track. These parts have different lives.

## Prompt for the scene agent

> Open the existing Car Canyon shot. Keep the camera, exposure, pose, face, lights, track and other characters locked. Give Walker the weight of a palm-sized die-cast toy that has raced across a floor for years. Start with the four red launchers. Make the enamel look thick where it rounds the lip. Leave a broad, saturated red plane between that lip and the back housing. Break the finish at one or two projecting corners, with tiny satellite nicks tapering away along the rim. Vary which corners took the hits on each pod. Reveal cool silver casting beneath a thin dark paint boundary. Let a warm reflection travel uninterrupted over clean lacquer and break into a softer glint on exposed steel. Put a few short directional rubs near contact points. Keep most of the surface quiet. Preserve the black shapes of the face and the size and brightness of the four lights. Avoid white outlines, cloudy red noise, evenly sprinkled dots, mirrored scars and heavy brown rust. At play size it should read as red first, then as metal when it moves.

## Build the comparison

1. Capture A from the [existing study](../../../studies/archive/canyon/README.md) before editing. Use the same viewport and opening frame for B. Keep changes in a separate study branch. Start in [toy-paint.js](../../../studies/archive/canyon/toy-paint.js) and [walker.js](../../../studies/archive/canyon/walker.js). The existing shader already has edge wear, exposed metal, roughness and dents. Inspect the actual bevel under a sweeping light before adding texture.
2. For B, tune the width and breakup of the existing edge mask. Weight protruding corners and impact zones, protect recesses, and seed each part separately in local coordinates. Use one exposed-steel mask for base color, metalness, the shallow paint step and roughness. Keep intact enamel dielectric. Scuffs mainly broaden reflections. Derive normals from the same height field. Keep light, reflections and shadows out of albedo. Reserve the biggest fresh chips for persistent gameplay hits.
3. Show the full group A/B, equal crops of the same launcher, and a short identical light sweep on both versions. Then show one hit and the same spot after the light moves. Scratches stay put, glints travel, and the new dent stays chipped. Check the zoomed-out shot for crawling grain, identical pod damage and loss of face readability.
4. Compare frame time, draws and texture memory on the same device. If the procedural version wins or ties at gameplay size, keep it. For Roblox test a shared 1K bake first, 2K only for a visible improvement. Bake aligned color, normal, roughness and metalness from the same fields. Keep live damage separate. Do not require the study shader at runtime.

## Optional image experiment after review

Only if the procedural chip shapes still look synthetic, try [one chip mask](chip-mask-v2.txt) using the group picture above as Image 1. Apply it as a breakup signal inside the edge mask. Reject obvious half-tile repeats, shaded marks or uniform speckle. Compare against B under identical light before adopting it. No independent height or roughness generations.

**Stop for review** with the comparison and performance numbers. No batch or game integration until approved.
