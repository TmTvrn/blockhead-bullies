# Hero textures v1

## Generation details

- **Model:** Gemini image generation (Nano Banana 3) via Antigravity `generate_image` (exact model build undisclosed).
- **Settings:** `AspectRatio: 1:1`; the tool exposes no separate resolution, seed, or output-format controls.
- **Runs:** One independent run per prompt using the exact prompt text from `../REQUEST.md`. References `ref-01-black-vinyl.png` through `ref-07-iris.png` were attached for 01–07; 08–10 had no reference attached. No retries and no post-processing or repairs.
- **Format & pixel size:** Every output was returned as an untouched `1024 × 1024` RGB JPEG and saved directly as `.jpg` without resizing or re-encoding.

## Inspection notes

All ten images were checked untouched. For 01–06 and 08–10, four copies were laid out in a 2×2 block (in temporary scratch space) to check seams and repetition.

| File | Pixels | Format | Size | Inspection |
| --- | --- | --- | --- | --- |
| `01-black-vinyl.jpg` | 1024 × 1024 | JPEG (RGB) | 688 KB | Flat, even light; deep cool-violet black molded vinyl grain. No obvious hard seam line in 2×2, but the sharp angular pale scratch cluster in the lower-left (and a short vertical scratch near center) repeats noticeably across tiles. |
| `02-white-vinyl.jpg` | 1024 × 1024 | JPEG (RGB) | 471 KB | Flat, even light; clean cool-lilac satin white grain. Barely any seam in 2×2; faint yellowish mottling and subtle scuff patches repeat very faintly. |
| `03-pink-enamel.jpg` | 1024 × 1024 | JPEG (RGB) | 507 KB | Flat, even light; saturated hot pink (mean RGB 222, 44, 135; close to `#E6248C`) with fine orange peel, hairline scratches, and pinhead chips. Practically seamless in 2×2 with no obvious repeating landmarks. |
| `04-horn-resin.jpg` | 1024 × 1024 | JPEG (RGB) | 506 KB | Flat, even light; cloudy hot-pink/magenta wisps with tiny bubbles and specks. In 2×2, a visible horizontal seam appears where the bright-pink upper-center wisp meets darker magenta at the bottom edge, plus a softer vertical seam and noticeable grid repetition of the lighter/darker clouds. |
| `05-brushed-steel.jpg` | 1024 × 1024 | JPEG (RGB) | 636 KB | Flat, even light; neutral-warm mid gray with fine horizontal brush lines. In 2×2, a faint vertical seam is visible down the center join where horizontal brush lines do not align perfectly, with very mild tonal mottling. |
| `06-white-rubber.jpg` | 1024 × 1024 | JPEG (RGB) | 856 KB | Flat, even light; warm off-white pebbled matte rubber with scuffs and nicks. No obvious hard seam line in 2×2; a small dark nick near lower-center-left and a short diagonal scratch near bottom-right repeat subtly. |
| `07-iris.jpg` | 1024 × 1024 | JPEG (RGB) | 498 KB | Full centered circle with no brow, reflections, or glints, and flat `#FFFFFF` corners (RGB 255,255,255; bottom-right 254,254,254 from JPEG). **Differences:** circle leaves a ~25 px white margin on all four sides (`974 × 974` diameter, not touching the edges); black pupil is `512 × 512` (~52.6% of iris diameter vs. requested 60%); bottom half of the iris ring is slightly brighter than the top (mean luma 78.5 vs. 72.5). |
| `08-smudges.jpg` | 1024 × 1024 | JPEG (RGB) | 629 KB | Flat, even dark grayscale smudge/fingerprint map (visually pure gray; RGB JPEG has minor YCbCr chroma noise up to max channel diff 6, mean 0.75). **Tiling issue:** the single 1024×1024 image already contains an internal 2×2 repeat of the fingerprint layout (so a 2×2 tile shows a 4×4 repeating grid), though the outer edges join cleanly. Several fingerprints are also fairly distinct rather than purely partial/smeared. |
| `09-scratches.jpg` | 1024 × 1024 | JPEG (RGB) | 711 KB | Flat, even dark grayscale scratch map, ~90%+ black with crisp hair-thin scratches and scuff clusters (visually pure gray; RGB JPEG max channel diff 7, mean 0.73). Minimal edge seam in 2×2 (a few long scratches stop near borders), while the brighter hatched scuff patches repeat noticeably across tiles. |
| `10-grime.jpg` | 1024 × 1024 | JPEG (RGB) | 970 KB | Flat, even grayscale grime map with cloudy dust patches and specks (visually pure gray; RGB JPEG max channel diff 15, mean 1.37). **Tiling issue:** like `08-smudges.jpg`, the single 1024×1024 image already contains an internal 2×2 repeat of the grime pattern (a 2×2 tile reads as a 4×4 repeating grid), with a slight tonal step at the outer edges. |
