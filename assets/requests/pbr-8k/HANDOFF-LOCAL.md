# Handoff: make the 8K textures in AI Studio, on the owner's computer

> **Replaced on 24 December 2026.** The trial showed that separate pictures per map do not line up. Use [one material sheet](../toy-sheet/HANDOFF-LOCAL.md) instead. The scene agent then follows the [Walker comparison](RED-ENAMEL-V2.md). What follows is history.

For the local GPT agent (Astra) that works in the owner's own Chrome. The owner asked for these pictures on 24 December 2026.

**Goal:** 58 square, seamless material pictures that replace the computed stand-ins on the hero, the bullies and the four worlds.
**Done when:** every picture has been run once, checked, and pushed as a copy to `art/pbr-8k-v1` with a README that says honestly what is off.

## Read first

1. `AGENTS.md`, and run `node tools/refresh-kits.mjs` once.
2. `kits/design-kit/reference/images.md`: rules for AI Studio, sign-in, quota and recovery.
3. [REQUEST.md](REQUEST.md): rules and checks. [REQUEST-worlds.md](REQUEST-worlds.md): the second set.

Every prompt is also its own file here: `<name>.txt`. **Paste the file as it is.** What it looks like when it works: `studies/archive/overview.jpg`, left column.

## Set up

    git fetch origin claude/magical-faraday-q0firc
    git switch -c art/pbr-8k-v1 origin/claude/magical-faraday-q0firc
    pip install pillow numpy

Make a folder for the untouched originals outside the repository, for example `~/blockhead-pbr-8k/`. They stay there.

In AI Studio, in **each new chat**: Nano Banana 3 or the best Nano Banana there is, 1:1, 8K, opaque, search off, Medium thinking, one picture. The settings reset with every chat.
If 8K is not offered, take the largest size, write down the real one and never enlarge.

## Two tabs

- **Tab A** makes what needs no finished picture: the wear layers and the color pictures.
- **Tab B** makes height and roughness, as soon as their color picture is saved and checked. Attach that color picture as Image 1.
- **Only one 8K picture renders at a time.** While one tab renders, prepare the prompt and the attachment in the other.
- One new chat per picture. Open and close only your own tabs.
- If a color original is too large to attach, attach its 4096 copy from `v1/` and note it.
- Download the original, not a screenshot or a preview, and name it exactly like its prompt file: `red-enamel-color.png`.

## Order

**1. Trial, 3 pictures: `red-enamel-color`, `red-enamel-height`, `red-enamel-roughness`.** Check them, push them, and tell the owner in chat before going on:
real size, whether height and roughness line up, and what it used up. This decides whether the method holds before 55 more are made.
If height and roughness do not line up with the color, stop making those two kinds. Make layers and colors only, and we work the rest out from the color.

After the owner's go:

| Step | What | Pictures |
|---|---|---|
| 2 | Layers in this order: `layer-05-paint-chips`, `layer-03-deep-scratches`, `layer-06-edge-wear`, `layer-01-fingerprints`, `layer-08-grime`, `layer-04-dings`, `layer-02-micro-scratches`, `layer-07-dust`, `layer-09-drips`, `layer-10-water-spots` | 10 |
| 3 | `blue-enamel`, `yellow-enamel`, `bare-steel`: this finishes the bullies | 9 |
| 4 | `black-vinyl`, `white-vinyl`, `pink-enamel`: the hero | 9 |
| 5 | Worlds: `lab-floor`, `foam`, `track-plastic`, `teal-rock`, `path-wood`, `hill-paint`, `girder` | 21 |
| 6 | `brass`, `rust` | 6 |

It is fine to stop after any step. Push after each one.

For the color pictures of step 5, attach `ref-<name>.png` from this folder as Image 1. All other color pictures and the layers get no attachment.

## After each picture

    python3 assets/requests/pbr-8k/check.py ~/blockhead-pbr-8k [name ...]

It tests size, seam, inner repeats, evenness, leftover color and alignment, and makes the 4096 copy and small proofs in `v1/`. Then **look yourself**:

- `v1/proofs/<name>.jpg`, four copies: a seam, a mark that catches the eye, the same mark twice?
- `v1/proofs/<material>-lines.jpg`, one corner enlarged: do the same marks sit in the same place?
- Any painted light, shine, shadow, object or letter?

Known habit of the model: it repeats the whole pattern shifted by half the square. The check writes `REPEATS at 0.50,0.50`. Note it and go on.

**One run per picture.** Do not retry, repair, sharpen or enlarge. List what missed; the owner decides what runs again.

## Stop and ask the owner

- Sign-in, terms, quota, upgrade or billing screens. Never accept or pay anything.
- 8K is missing for a whole step, or three pictures in a row fail in the same way.

## Hand back

- Only files in `assets/requests/pbr-8k/v1/`: copies, `proofs/`, `checks.txt` and `README.md`. **No originals, no private chat links, no account details.**
- README: model as shown in AI Studio, settings, real size, reference used, one line per picture on what is off.
- Commit and push to `art/pbr-8k-v1` on `TmTvrn/blockhead-bullies` after each step. No pull request, no other branch, nothing under `studies/` or `game/`.
- End with: commit, what is done, what missed, what is left.

## What happens then

The scene agent works out normal maps from height and metal from the chips, scales everything down for the web and puts it on the models.
You do not need to make normal maps, metalness or ambient occlusion.
