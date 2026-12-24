# Request: the hero with a spring waist

One image: the chosen hero from [the concepts](../hero-concepts/cloud-gpt-v1/hero-A-from-reference.png), unchanged except for a spring in the middle.

| Image 1, the hero | Image 2, the spring only |
| --- | --- |
| ![Hero](ref-1-hero.png) | ![Spring](ref-2-spring.png) |

## How to run it

- Use a fresh chat. Attach `ref-1-hero.png` first, then `ref-2-spring.png`, and paste the prompt exactly as written.
- 3:2 landscape, the largest size available, opaque background. In Nano Banana 3, choose 4K.
- One run. Ask before any retry or replacement. Stop and report on sign-in, quota, billing or terms screens.
- Save the untouched original here as `v1/hero-spring-gpt.png` or `v1/hero-spring-nb3.png`, with a short README giving the model, settings and real pixel size. Never overwrite a version.
- Commit to a branch of its own, such as `art/hero-final-v1`, started from `claude/magical-faraday-q0firc`, and push it. Do not change anything else.

## Check the result

- The same hero at a glance: horn, eyes, grin, hands and boots have not changed
- One steel spring at the same height in all three views, between two white pieces
- Only about a tenth taller
- Flat gray #808080, also between the coils; nothing cropped

## Prompt

Asset ID: `hero-spring`

```text
Edit Image 1. It is the approved character sheet of a toy hero, shown from the front, in three-quarter view and from the back. Keep this design exactly as it is and make one change: give him a spring waist.

The change: the small, round white body is now two pieces of the same satin white vinyl. The upper piece is a rounded chest that takes up about two thirds of the old body. The lower piece is a shallow, rounded white cup that holds the legs. Between them sits a short, thick coil spring of polished steel with two full turns, as wide as half of the body, with a little gray background visible between the coils. The two white pieces together still read as one round body that has been gently pulled apart. The spring makes the whole figure only slightly taller, by about a tenth, and everything above it moves up by that amount. He stays small, squat and big-headed. The same spring appears at the same height in all three views.

Image 2 shows only the steel spring. Use it for the metal, the thickness of the wire and the way the coils sit between two rims. Take nothing else from it: the black plastic above and below the spring does not belong to this hero, whose body stays white.

Keep everything else from Image 1: the glossy black head and its seams and screws, the shape, size and expression of the huge magenta eyes, the small open grin, the floating white hands with their steel and pink wrist rings, the black boots with white soles, the light wear, and the pose, order and spacing of the three views. Keep the glowing, translucent pink horn with exactly the same curve and point. In the back view it grows from the middle of the back of the head. The hands stay separate from the body, with clear background between them.

Make it look like a real, premium collectible toy photographed in a studio with a sharp macro lens, with crisp detail, softly rounded edges that catch the light, and all three figures in full focus. Horizontal 3:2 canvas, with every tip inside the frame. Fill the entire background, including the gaps between the coils and between hands and body, with one flat opaque neutral gray, #808080 (RGB 128, 128, 128). No gradient, texture, floor, reflection or cast shadow. No labels, lettering, borders, extra views, props or other characters.
```
