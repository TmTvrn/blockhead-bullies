# World textures v1

## Generation details

- **Model:** Gemini image generation (Nano Banana 3) via Antigravity `generate_image` (exact model build undisclosed).
- **Settings:** `AspectRatio: 1:1`; the tool exposes no separate resolution, seed, or output-format controls.
- **Runs:** One independent run per prompt using the exact prompt text from `../REQUEST.md`. References `ref-11-chipped-red.png` through `ref-18-track-plastic.png` were attached for 11–18; 19 and 20 had no reference attached. No retries and no post-processing or repairs.
- **Format & pixel size:** Every output was returned as an untouched `1024 × 1024` RGB JPEG and saved directly as `.jpg` without resizing or re-encoding.

## Inspection notes

All ten images were checked untouched by laying four copies in a 2×2 block (in temporary scratch space) and checking for edge seams, internal repetition ("same mark twice inside one picture"), and even lighting.

A recurring behavior of the model on seamless-texture prompts was a **diagonal half-tile `(W/2, H/2)` internal repeat** inside a single `1024 × 1024` image, which makes the outer tile edges join cleanly at the cost of repeating features twice per square.

| File | Pixels | Format | Size | Inspection |
| --- | --- | --- | --- | --- |
| `11-chipped-red.jpg` | 1024 × 1024 | JPEG (RGB) | 653 KB | Flat, even light; warm toy red (mean RGB 186, 37, 42; close to `#C8202A`) with crisp primer/steel/rust chips. Outer edges join cleanly with no hard seam, **but** the chip pattern repeats diagonally at a `(W/2, H/2)` offset inside the single square (every chip appears twice per tile). |
| `12-chipped-blue.jpg` | 1024 × 1024 | JPEG (RGB) | 645 KB | Flat, even light; deep cobalt blue (mean RGB 37, 66, 158; close to `#2442A8`) with fine scratches and primer/steel/rust chips. Outer edges join cleanly with no hard seam, **but** the chip layout repeats diagonally at a `(W/2, H/2)` offset inside the single square, forming noticeable diagonal bands in 2×2. |
| `13-chipped-yellow.jpg` | 1024 × 1024 | JPEG (RGB) | 685 KB | Flat, even light; warm golden yellow (mean RGB 230, 172, 22; close to `#F2B90F`) with fine scratches and primer/steel/rust chips. Outer edges join cleanly with no hard seam, **but** the chips and scrapes repeat diagonally at a `(W/2, H/2)` offset inside the single square. |
| `14-path-wood.jpg` | 1024 × 1024 | JPEG (RGB) | 674 KB | Flat, even light; pale peach-cream washed planed wood with fine horizontal grain and subtle honey wear. Outer edges join cleanly with no hard seam, **but** the grain/wear pattern repeats diagonally at a `(W/2, H/2)` offset inside the single square (the slightly warmer worn patch repeats in a brick-like pattern in 2×2). |
| `15-hill-paint.jpg` | 1024 × 1024 | JPEG (RGB) | 653 KB | Flat, even light; warm sage green painted carved wood (mean RGB 128, 137, 80; very close to `#7E9150`). **No internal repeat** inside the single square and no hard edge seam in 2×2, though the pale horizontal scratch streak near center-left and wavy brush strokes repeat noticeably across full tiles. |
| `16-brass.jpg` | 1024 × 1024 | JPEG (RGB) | 1.25 MB | Flat, even light; warm muted old cast brass with fine casting texture, brown patina, and small nicks. Outer edges join cleanly with no hard seam; mild diagonal `(W/2, H/2)` tonal correlation (subtle brighter rubbed patches repeat softly in 2×2). |
| `17-cast-rock.jpg` | 1024 × 1024 | JPEG (RGB) | 693 KB | Flat, even light; dusty teal enamel over pitted cast metal (mean RGB 55, 103, 105; close to `#2F6F70`) with vertical brown grime streaks and rusty chips. Outer edges join cleanly with no hard seam; mild diagonal `(W/2, H/2)` background mottling correlation, while the prominent large rusty chip near upper-left is unique within one tile (repeating once per full tile in 2×2). |
| `18-track-plastic.jpg` | 1024 × 1024 | JPEG (RGB) | 589 KB | Flat, even light; bright orange plastic (mean RGB 222, 96, 36; close to `#E8601C`) with long horizontal wheel scratches and subtle scuffs. **No internal repeat** inside the single square and no hard edge seam in 2×2; a few brighter horizontal scratch streaks repeat subtly across tiles. |
| `19-rusty-steel.jpg` | 1024 × 1024 | JPEG (RGB) | 1.02 MB | Flat, even light; dull gray bare steel with matte orange-brown rust patches (~1/3 coverage). Outer edges join cleanly with no hard seam, **but** the rust patches repeat strongly on a diagonal `(W/2, H/2)` offset inside the single square (each major rust island appears twice per tile, reading as a dense diagonal grid in 2×2). |
| `20-chip-mask.jpg` | 1024 × 1024 | JPEG (RGB) | 395 KB | Flat, even, visually pure grayscale paint-chip mask with crisp white chips and thin mid-gray primer rims (RGB JPEG has minor YCbCr chroma noise up to max channel diff 13, mean 0.12). **Differences:** ~93.8% black (sparser than the requested ~80% black), and the entire chip/scrape layout repeats nearly identically on a diagonal `(W/2, H/2)` offset inside the single square (e.g., the long curved scrape appears twice per tile), while outer edges join cleanly. |
