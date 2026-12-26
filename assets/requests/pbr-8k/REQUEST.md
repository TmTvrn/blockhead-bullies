# Request: every surface layer, in 8K

> **Replaced on 24 December 2026.** The trial showed that separate pictures per map do not line up. Use [one material sheet](../toy-sheet/HANDOFF-LOCAL.md) instead. The scene agent then follows the [Walker comparison](RED-ENAMEL-V2.md). What follows is history.

**Running this locally? Start with [HANDOFF-LOCAL.md](HANDOFF-LOCAL.md).** It sets the order and adds [set 2, the surfaces of the four worlds](REQUEST-worlds.md).

The full set of pictures for the hero and the blockhead bullies, for Nano Banana at 8K. The 3D models stack them like a real toy: material, wear on top, then dirt, then prints.

There are 37 pictures: ten layers that every toy shares, and nine materials with three matching pictures each. **Start with the ten layers, then the red, blue and yellow enamel.** Those two groups are already enough to finish the bullies.

## How to run it

- The best Nano Banana model available, **square, 1:1, at 8K**. If the tool gives less, use its largest size and write down the real one. Do not enlarge anything.
- One separate picture per prompt. Paste each prompt exactly as written. The layers and the color pictures get no reference.
- **Height and roughness come from the finished color picture.** Make the color first, then attach that same picture as Image 1. If the tool can edit a picture, edit it, so that everything stays in place.
- One run per prompt. Ask before any retry. Stop and report on sign-in, quota, billing or terms screens.
- 8K originals are too heavy for the repository. **Keep the untouched originals on your computer**, and commit a copy of each, scaled down to 4096 pixels, as JPEG at 92 percent quality in `assets/requests/pbr-8k/v1/`.
- Add a short README: model, settings, real size, and what came out differently.
- Commit to a branch of its own, `art/pbr-8k-v1`, started from `claude/magical-faraday-q0firc`, and push it to `TmTvrn/blockhead-bullies`. If the push fails, keep the local commit and report the error. Use only the TmTvrn repository. Do not change anything else.
- **Push everything, even a picture that missed the prompt.** The owner decides.

## Check each result

- Lay four copies in a 2 by 2 block. Look for a seam, and for the same mark twice inside one picture. The last batch often repeated itself.
- Lay height and roughness over their color picture. Say how well they line up.
- Flat, even light. Layers, height and roughness have no color.

## What is not on the list, and why

- **Normal map:** worked out from the height picture. That is exact, and painted ones usually bend the light the wrong way.
- **Metalness:** follows from the paint chips. Paint is not metal, and what shows under it is.
- **Ambient occlusion and edges:** worked out from the 3D model, because they depend on its shape.

## Ten layers for every toy

### Fingerprints and smudges

Save as: `layer-01-fingerprints` · Attach: nothing

```text
Make one perfectly seamless, tileable smudge map for a photorealistic 3D toy. It shows only where a glossy surface has been touched. Pure black is clean gloss, and lighter gray is greasier. Scatter overlapping, mostly partial fingerprints with fine, realistic ridges at many angles and sizes, together with smeared drags and soft cloth wipes. About two thirds stay black or nearly black. No print is complete or stands out. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a data map for a 3D game in pure grayscale, with no color at all, no lighting, shading, shadows or highlights. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Micro scratches

Save as: `layer-02-micro-scratches` · Attach: nothing

```text
Make one perfectly seamless, tileable fine scratch map for a photorealistic 3D toy. It shows only the finest wear: a dense web of hair-thin polishing marks and swirls, as on an old toy car seen under a lamp. Black is untouched, and the marks stay between dark and mid gray. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a data map for a 3D game in pure grayscale, with no color at all, no lighting, shading, shadows or highlights. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Deep scratches

Save as: `layer-03-deep-scratches` · Attach: nothing

```text
Make one perfectly seamless, tileable scratch map for a photorealistic 3D toy. It shows only deep scratches from hard play. Black is untouched, and white is the deepest cut. Some are long and straight, some short and curved, some lie side by side in groups. They start and end in thin points. Nine tenths of the picture stays pure black. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a data map for a 3D game in pure grayscale, with no color at all, no lighting, shading, shadows or highlights. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Dings and dents

Save as: `layer-04-dings` · Attach: nothing

```text
Make one perfectly seamless, tileable dent height map for a photorealistic 3D toy. The untouched surface is an even mid gray, #808080. Scatter shallow, rounded dents of many sizes, with soft dark centers and a very thin, slightly lighter raised rim, and a few small, sharp nicks. There are no scratches. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a data map for a 3D game in pure grayscale, with no color at all, no lighting, shading, shadows or highlights. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Paint chips

Save as: `layer-05-paint-chips` · Attach: nothing

```text
Make one perfectly seamless, tileable paint chip mask for a photorealistic 3D toy. Pure black is whole paint, and pure white is bare metal. Scatter irregular chips and flakes with crisp, angular edges, from specks to a fingernail across, some joined into small groups. A thin mid gray line surrounds the larger ones, where primer shows. Four fifths stay black. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a data map for a 3D game in pure grayscale, with no color at all, no lighting, shading, shadows or highlights. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Rubbed edges

Save as: `layer-06-edge-wear` · Attach: nothing

```text
Make one perfectly seamless, tileable edge wear mask for a photorealistic 3D toy. Pure black is whole paint, and pure white is worn through. The entire square is a dense, even field of rubbed, broken wear, with ragged islands of paint left between fine scrapes. The game shows it only along edges and corners. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a data map for a 3D game in pure grayscale, with no color at all, no lighting, shading, shadows or highlights. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Dust and lint

Save as: `layer-07-dust` · Attach: nothing

```text
Make one perfectly seamless, tileable dust map for a photorealistic 3D toy. Black is clean, and lighter gray is more dust. Show a thin, uneven film of fine dust with tiny specks and a few very short, thin fibers. The film stays dark to mid gray, and only specks come close to white. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a data map for a 3D game in pure grayscale, with no color at all, no lighting, shading, shadows or highlights. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Settled grime

Save as: `layer-08-grime` · Attach: nothing

```text
Make one perfectly seamless, tileable grime map for a photorealistic 3D toy. Black is clean, and white is the thickest dirt. Show real, greasy dirt that has settled and been half wiped away: broken, cloudy patches at several sizes, with crisp specks. Half of the picture is black or dark gray. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a data map for a 3D game in pure grayscale, with no color at all, no lighting, shading, shadows or highlights. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Drips and streaks

Save as: `layer-09-drips` · Attach: nothing

```text
Make one perfectly seamless, tileable streak map for a photorealistic 3D toy. Black is clean, and white is the strongest stain. Thin, uneven streaks run straight down from small spots, wider at the top and fading toward the bottom, as if rainwater carried dirt and rust down from screws. They have many lengths, and two thirds of the picture stays black. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a data map for a 3D game in pure grayscale, with no color at all, no lighting, shading, shadows or highlights. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Dried water spots

Save as: `layer-10-water-spots` · Attach: nothing

```text
Make one perfectly seamless, tileable water spot map for a photorealistic 3D toy. Black is clean, and lighter gray is dried mineral residue. Scatter dried water drops of many sizes, each with a thin, brighter ring and an almost empty center, some overlapping. Most of the picture stays black. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a data map for a 3D game in pure grayscale, with no color at all, no lighting, shading, shadows or highlights. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

## Nine materials

### Red enamel, bullies: color

Save as: `red-enamel-color` · Attach: nothing

```text
Make one perfectly seamless, tileable material texture for a photorealistic 3D toy. The material is strong, warm toy red, around #C8202A. It is thick, glossy enamel over cast metal, the finish of a well-loved die-cast toy, with a faint orange-peel texture and soft, slow drifts of slightly lighter and deeper tone. The paint is whole: leave out chips, scratches, rust and dirt, because the game adds those on top. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a base color map for a 3D game, so the light is completely even: no highlights, shine, reflections, shadows, dark corners or bright center. Show depth only through dirt and true color. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Red enamel, bullies: height

Save as: `red-enamel-height` · Attach: `red-enamel-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching height map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. The untouched surface is an even mid gray, #808080. Anything raised is lighter and anything sunken is darker, by its true depth and not by its color: a dark stain that lies flat stays mid gray. The paint has only a very shallow, fine orange-peel ripple. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Red enamel, bullies: roughness

Save as: `red-enamel-roughness` · Attach: `red-enamel-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching roughness map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. Black is a perfect mirror and white is completely dull. Judge by how each spot would reflect light, not by how bright its color is. Glossy paint is dark gray, around #383838, with soft, slightly duller drifts. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Blue enamel, bullies: color

Save as: `blue-enamel-color` · Attach: nothing

```text
Make one perfectly seamless, tileable material texture for a photorealistic 3D toy. The material is deep cobalt blue, around #2442A8. It is thick, glossy enamel over cast metal, the finish of a well-loved die-cast toy, with a faint orange-peel texture and soft, slow drifts of slightly lighter and deeper tone. The paint is whole: leave out chips, scratches, rust and dirt, because the game adds those on top. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a base color map for a 3D game, so the light is completely even: no highlights, shine, reflections, shadows, dark corners or bright center. Show depth only through dirt and true color. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Blue enamel, bullies: height

Save as: `blue-enamel-height` · Attach: `blue-enamel-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching height map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. The untouched surface is an even mid gray, #808080. Anything raised is lighter and anything sunken is darker, by its true depth and not by its color: a dark stain that lies flat stays mid gray. The paint has only a very shallow, fine orange-peel ripple. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Blue enamel, bullies: roughness

Save as: `blue-enamel-roughness` · Attach: `blue-enamel-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching roughness map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. Black is a perfect mirror and white is completely dull. Judge by how each spot would reflect light, not by how bright its color is. Glossy paint is dark gray, around #383838, with soft, slightly duller drifts. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Yellow enamel, bully faces: color

Save as: `yellow-enamel-color` · Attach: nothing

```text
Make one perfectly seamless, tileable material texture for a photorealistic 3D toy. The material is bold, warm golden yellow, around #F2B90F. It is thick, glossy enamel over cast metal, the finish of a well-loved die-cast toy, with a faint orange-peel texture and soft, slow drifts of slightly lighter and deeper tone. The paint is whole: leave out chips, scratches, rust and dirt, because the game adds those on top. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a base color map for a 3D game, so the light is completely even: no highlights, shine, reflections, shadows, dark corners or bright center. Show depth only through dirt and true color. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Yellow enamel, bully faces: height

Save as: `yellow-enamel-height` · Attach: `yellow-enamel-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching height map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. The untouched surface is an even mid gray, #808080. Anything raised is lighter and anything sunken is darker, by its true depth and not by its color: a dark stain that lies flat stays mid gray. The paint has only a very shallow, fine orange-peel ripple. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Yellow enamel, bully faces: roughness

Save as: `yellow-enamel-roughness` · Attach: `yellow-enamel-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching roughness map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. Black is a perfect mirror and white is completely dull. Judge by how each spot would reflect light, not by how bright its color is. Glossy paint is dark gray, around #383838, with soft, slightly duller drifts. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Bare cast steel, under all chipped paint: color

Save as: `bare-steel-color` · Attach: nothing

```text
Make one perfectly seamless, tileable material texture for a photorealistic 3D toy. The material is bare cast steel, dull neutral gray, with a fine, slightly uneven casting grain, shallow pits and faint, short file marks in several directions. No rust. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a base color map for a 3D game, so the light is completely even: no highlights, shine, reflections, shadows, dark corners or bright center. Show depth only through dirt and true color. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Bare cast steel, under all chipped paint: height

Save as: `bare-steel-height` · Attach: `bare-steel-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching height map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. The untouched surface is an even mid gray, #808080. Anything raised is lighter and anything sunken is darker, by its true depth and not by its color: a dark stain that lies flat stays mid gray. Show the casting grain, pits and file marks. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Bare cast steel, under all chipped paint: roughness

Save as: `bare-steel-roughness` · Attach: `bare-steel-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching roughness map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. Black is a perfect mirror and white is completely dull. Judge by how each spot would reflect light, not by how bright its color is. Worn metal is mid gray, around #707070, darker where it has been rubbed smooth and lighter in the pits. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Rust, for corners and around screws: color

Save as: `rust-color` · Attach: nothing

```text
Make one perfectly seamless, tileable material texture for a photorealistic 3D toy. The material is thin, dry rust over steel: layered orange, red-brown and dark umber, powdery in places and flaking in others. It covers the whole square. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a base color map for a 3D game, so the light is completely even: no highlights, shine, reflections, shadows, dark corners or bright center. Show depth only through dirt and true color. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Rust, for corners and around screws: height

Save as: `rust-height` · Attach: `rust-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching height map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. The untouched surface is an even mid gray, #808080. Anything raised is lighter and anything sunken is darker, by its true depth and not by its color: a dark stain that lies flat stays mid gray. Flakes and blisters stand up, and gaps between them are sunken. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Rust, for corners and around screws: roughness

Save as: `rust-roughness` · Attach: `rust-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching roughness map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. Black is a perfect mirror and white is completely dull. Judge by how each spot would reflect light, not by how bright its color is. Rust is very dull, light gray to white, with slightly darker spots where bare metal shows. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Old brass, wind-up keys and gears: color

Save as: `brass-color` · Attach: nothing

```text
Make one perfectly seamless, tileable material texture for a photorealistic 3D toy. The material is old cast brass, a warm, muted gold with a fine casting grain, soft hand-rubbed brightening and brown patina in the low spots. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a base color map for a 3D game, so the light is completely even: no highlights, shine, reflections, shadows, dark corners or bright center. Show depth only through dirt and true color. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Old brass, wind-up keys and gears: height

Save as: `brass-height` · Attach: `brass-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching height map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. The untouched surface is an even mid gray, #808080. Anything raised is lighter and anything sunken is darker, by its true depth and not by its color: a dark stain that lies flat stays mid gray. Show the casting grain and small nicks. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Old brass, wind-up keys and gears: roughness

Save as: `brass-roughness` · Attach: `brass-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching roughness map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. Black is a perfect mirror and white is completely dull. Judge by how each spot would reflect light, not by how bright its color is. Rubbed spots are dark gray, and patina is light gray. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Black vinyl, hero: color

Save as: `black-vinyl-color` · Attach: nothing

```text
Make one perfectly seamless, tileable material texture for a photorealistic 3D toy. The material is deep black molded vinyl with a faint cool violet tint and a very fine, soft molded grain. Leave out large scratches, chips and dirt, because the game adds those on top. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a base color map for a 3D game, so the light is completely even: no highlights, shine, reflections, shadows, dark corners or bright center. Show depth only through dirt and true color. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Black vinyl, hero: height

Save as: `black-vinyl-height` · Attach: `black-vinyl-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching height map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. The untouched surface is an even mid gray, #808080. Anything raised is lighter and anything sunken is darker, by its true depth and not by its color: a dark stain that lies flat stays mid gray. Show only the soft molded grain. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Black vinyl, hero: roughness

Save as: `black-vinyl-roughness` · Attach: `black-vinyl-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching roughness map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. Black is a perfect mirror and white is completely dull. Judge by how each spot would reflect light, not by how bright its color is. Satin vinyl is a dark mid gray, around #505050, with soft drifts. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### White vinyl, hero: color

Save as: `white-vinyl-color` · Attach: nothing

```text
Make one perfectly seamless, tileable material texture for a photorealistic 3D toy. The material is satin white molded vinyl, clean and slightly cool, with a very fine, soft molded grain and barely visible yellowing in soft patches. Leave out large scratches, chips and dirt, because the game adds those on top. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a base color map for a 3D game, so the light is completely even: no highlights, shine, reflections, shadows, dark corners or bright center. Show depth only through dirt and true color. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### White vinyl, hero: height

Save as: `white-vinyl-height` · Attach: `white-vinyl-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching height map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. The untouched surface is an even mid gray, #808080. Anything raised is lighter and anything sunken is darker, by its true depth and not by its color: a dark stain that lies flat stays mid gray. Show only the soft molded grain. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### White vinyl, hero: roughness

Save as: `white-vinyl-roughness` · Attach: `white-vinyl-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching roughness map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. Black is a perfect mirror and white is completely dull. Judge by how each spot would reflect light, not by how bright its color is. Satin vinyl is a dark mid gray, around #585858, with soft drifts. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Hot pink enamel, hero: color

Save as: `pink-enamel-color` · Attach: nothing

```text
Make one perfectly seamless, tileable material texture for a photorealistic 3D toy. The material is hot pink, a saturated magenta pink around #E6248C. It is thick, glossy enamel over cast metal, the finish of a well-loved die-cast toy, with a faint orange-peel texture and soft, slow drifts of slightly lighter and deeper tone. The paint is whole: leave out chips, scratches, rust and dirt, because the game adds those on top. It is an endless, perfectly flat surface, seen straight from above and running past all four edges. The square covers about ten centimeters of the toy, so most marks are very small. This is a base color map for a 3D game, so the light is completely even: no highlights, shine, reflections, shadows, dark corners or bright center. Show depth only through dirt and true color. Seamless tiling is the most important requirement. When copies of this picture are laid side by side and stacked, the left edge continues exactly into the right edge and the top edge into the bottom edge, with every mark, grain and tone carrying across and no visible seam. It must also look even when repeated many times: spread the detail across the whole square, with no single large or eye-catching feature, no border, no frame and no change in brightness from one side to the other. The picture shows one single, unrepeated pattern: no mark or patch appears twice inside the square. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Hot pink enamel, hero: height

Save as: `pink-enamel-height` · Attach: `pink-enamel-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching height map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. The untouched surface is an even mid gray, #808080. Anything raised is lighter and anything sunken is darker, by its true depth and not by its color: a dark stain that lies flat stays mid gray. The paint has only a very shallow, fine orange-peel ripple. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```

### Hot pink enamel, hero: roughness

Save as: `pink-enamel-roughness` · Attach: `pink-enamel-color` (Image 1)

```text
Image 1 is the finished color texture of one material. Make its matching roughness map for a 3D game. Every grain, scratch, chip and speck sits in exactly the same place, at the same size and angle as in Image 1, so that the two pictures line up perfectly when laid on top of each other. Do not move, add, remove or enlarge anything, and keep the seamless edges. Pure grayscale, with no color. Black is a perfect mirror and white is completely dull. Judge by how each spot would reflect light, not by how bright its color is. Glossy paint is dark gray, around #383838, with soft, slightly duller drifts. No lighting, shading, shadows or highlights. Square 1:1 picture at 8K, or the highest resolution available, crisp down to the smallest scratch. No objects, screws, panel seams, text, labels, logos or marks other than those described.
```
