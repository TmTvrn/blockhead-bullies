# Toy world: the new direction

Notes from the owner, December 24, 2026. A direction, not yet a go-ahead to rebuild. The game still looks the way [Spring Valley](SPRING_VALLEY.md) describes. Where the two disagree about the look, this is newer.

## Decided

- **A world of its own, made of toy materials.** Nothing in it is a giant human object. No table legs, no bedroom.
- **No humans and no Earth animals.** No dolls, teddy bears or bunnies.
- **Mostly hard surfaces.** Clay, fabric, rubber, goo and foam are accents. No fur or hair.
- **Photoreal materials on simple shapes,** with wear, scratches and grime.
- **Paper leaves the menus too.** Menus become toys you can touch: switches, bulbs, packaging, moulded plastic. The drama of the villains' entrances stays.
- **Each stage has its own class of toy and one clear gimmick,** the way Mega Man 4 does it.
- **Teach, then twist, then test.** Meet a bully alone and safe, then with a hazard, then with company, then everything at once.
- **One game, no hard mode.** The first world is easy. It ramps up from there, and the middle and late game reach Hollow Knight and Dark Souls territory, with platforming like the Path of Pain. Always fair. Hard never means more health or more damage: you should feel like a ninja in full flow.
- **Damage shows, and stays.** Every punch dents a bully, crumples it and chips the paint down to bare metal.
- **Secondary motion everywhere. High priority.** Screws rattle, springs quiver, antennas wobble, keys turn.
- **The stage can break.** Acid melts holes in it, and not every block is fixed in place. Magnets are in.
- **The hero is chosen.** The black head, huge eyes and single glowing pink horn of [this sheet](../../assets/requests/hero-concepts/cloud-gpt-v1/hero-A-from-reference.png), nearly as is. He stays tiny. He gets a [spring waist](../../assets/requests/hero-final/REQUEST.md) and is about a tenth taller for it. His body stays white.
- **The horn moves like a flame.** It keeps its curve and point but sways left and right, trails behind him when he runs, and never stays on one side.
- **The star-headed character is a friend you meet.** [Pink resin head with a star inside](../../assets/requests/hero-concepts/cloud-gpt-v1/hero-C-glow-core.png).

## Open

- Which toy the bullies are: painted tin, die-cast metal or glossy plastic. Slightly rounded edges or razor-sharp ones.
- The hero's name, and the star-headed friend's name and role.
- How far goo and physics can go on a phone and on Roblox.

## From an idea to a model

Never model from words alone. The picture comes first, because it settles the shapes before anybody builds them.

1. **Blockout.** Render what the game has now on flat gray, #808080: front, three-quarter and back. Skip this for something new.
2. **Concept, GPT Image.** Several bold ideas, some with the blockout as a reference and some without. The owner picks one.
3. **Toy version, Nano Banana.** Turn the pick into the final toy: the same design in real materials, as a clean sheet of matching views.
4. **Material sheets, Nano Banana.** One sheet of tileable squares in color, then the same sheet again as height and as roughness, each made from the color sheet. Work out normal maps and cavity shade from the height.
5. **Model** in code, measured off the sheet. Compare it with the sheet from the same angles.
6. **Bake** light and shade, then look at it at the size it has in the game, on a phone.

The Weaver puppet in the owner's Silk project (`assets/weaver-puppet`) went this way and is the example to follow. The Design Kit's `reference/images.md` has the working rules, and requests go in `assets/requests/`.

## Surface layers

On top of color, height, normal, roughness and metalness:

| Layer | What it does |
| --- | --- |
| Smudges and fingerprints | Change only the roughness, so they show where light glances off |
| Edge wear | Paint rubbed off on the high edges |
| Cavity dirt and ambient occlusion | Grime and soft shade in corners |
| Detail maps | Tiny scratches or grain, repeated close up |
| Decals | Stickers, warning labels, dents and cracks laid on top |
| Emissive | Surfaces that glow |
| Clearcoat | A layer of lacquer over paint |
| Transmission and thickness | Light passing through resin, gummy and slime |
| Sheen, anisotropy, iridescence | Felt, brushed metal, pearl and bubbles |

## Tricks to use

- Bake light and shade, by ray or path tracing. One time of day for each stage.
- Light beams from see-through shapes that add brightness and fade at the edges. Glow sprites and blob shadows.
- Billboards and flat cards for what is far away, simpler models in the middle distance, and nothing at all where no camera goes.
- Reflections from one small captured picture for each area. Rooms faked behind windows. Dents painted into the normal map.
- Scrolling textures for lava and resin. Patterns and wear worked out by math where that is cheaper than a picture.
- Breakable things are cut into pieces beforehand. Pieces sleep, shrink and return to a pool.
- Hold poses on twos for the bullies only. Movement, camera and hits stay smooth.
