# Handoff: one material sheet for the hero and all bullies

For the local GPT agent (Astra), in the owner's own Chrome and AI Studio. **Three pictures replace the paused batch of 58.**

Why this and not the old way: Silk painted twelve materials on one 8K sheet and turned that sheet into height and roughness. There 23 of 24 maps line up with their color. Our red enamel, one picture per map and with nothing on it to trace, did not. Every square here therefore has scratches, nicks or chips.

**Done when:** all three sheets exist, `sheet.py` has run, and the proofs are pushed with an honest list of what is off.

## Do this

1. `git fetch`, then branch `art/toy-sheet-v1` from `origin/claude/magical-faraday-q0firc`. `pip install pillow numpy`.
2. AI Studio, a fresh chat per picture: best Nano Banana, **4:3, 8K**, opaque, search off, Medium thinking.

| | Prompt, pasted as it is | Image 1 | Image 2 | Save as |
|---|---|---|---|---|
| 1 | `prompt-1-color.txt` | `ref-marked.png` | `ref-clean.png` | `color` |
| 2 | `prompt-2-height.txt` | the finished color sheet | | `height` |
| 3 | `prompt-3-roughness.txt` | the finished color sheet | | `roughness` |

3. **Stop after picture 1.** Are there twelve equal squares, thin gray lines, the right material in each, no painted shine, no red marks? Show the owner. Go on when they say so. Pictures 2 and 3 may then sit in two tabs, but only one 8K picture renders at a time.
4. Keep the originals outside the repository. Put copies in `sheets/`, 4096 pixels wide, JPEG at 92 percent, named as above.
5. `python3 studies/sheet.py assets/requests/toy-sheet/sheet.json`, then open every `maps/proof-*.jpg`: a seam, a repeated mark, painted light, marks that sit elsewhere?
6. Push `sheets/`, `maps/` and a README: model shown, settings, real size, the lines that `sheet.py` printed, what is off.

One run per picture. No retries, repairs or enlarging without the owner. Stop at sign-in, terms, quota or billing screens. No private chat links in the repository. Change nothing else.

Horn, eyes and lamp glass are not on the sheet: clear and glowing things are made in the material.

## What happens then

The scene agent puts the squares on Walker in the car canyon, blends in the worn square on edges and corners, and shows old and new side by side before anything else changes.
