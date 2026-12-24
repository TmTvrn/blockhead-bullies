# From picture to playable scene

How we rebuild an approved picture as a real-time 3D scene that matches it closely and can be played.
Four scenes were made this way: [all four next to their pictures](overview.jpg).

The version for every project, with Silk's way to photoreal characters, is the [Design Kit pipeline](https://github.com/stevencasteel/design-kit/blob/claude/magical-faraday-q0firc/reference/pipeline.md). This page keeps the details of Blockhead.

**In one sentence:** find the camera first, build everything from pixels of the picture through that camera, then compare
cell by cell and always fix the worst cell next.

| Scene | First score | Last score |
|---|---|---|
| Magnet fortress | 25.0 (blocks only) | 9.0 |
| Valley | 23.2 | 13.8 |
| Slime lab | 26.1 | 14.2 |
| Car canyon | 25.9 (no cars yet) | 16.9 |

0 is the same picture. Scores of two different pictures are only roughly comparable. The first scores were taken at different stages.

## The steps

### 1. Approve the picture

The owner picks one picture. It decides pose, light, color and composition. Nobody redesigns while rebuilding; what
is not in the picture (the back of things, the rest of the level) follows its style. Note what must stay playable, and one gimmick.

### 2. Find the camera

Everything depends on this, and it is the most common mistake: a wrong horizon makes every later step wrong.

- Lay a floor grid over the picture with `studies/plane.py` and change horizon, eye height and turn until the grid runs parallel to the painted seams.
- No seams? Use other clues. Round holes and discs: height divided by width is about (row of the hole - horizon) / focal length.
  Platforms: if you see their top, the camera is above them.
- The floor may not be flat. In the canyon the road climbs and banks; the feet and wheels only fit after that was measured.
- Example: in the fortress the horizon lies at row 795 of 1024. The camera stands at the hero's waist and looks up, which is why it feels huge.

### 3. Fix it in `place.js`

One file holds the camera and two helpers, and everybody uses them:

- `ray(px, py, d)`: the point under a pixel, `d` into the picture.
- `spot(px, py)`: the point of the floor under a pixel.

Then set rough boxes for walls, platforms and characters. Render, compare. **If the boxes do not line up, go back to step 2.**

### 4. Split the scene between agents

- One lead owns camera, layout, light, haze and putting it together. Three builders each own their files and touch nobody else's
  (for example walls, machine with the gimmick, floor and sky).
- Everyone gets the same written brief: the contract between parts, the shared layout, budget, quality bar, what others build.
- Everyone works in an own copy and copies back finished files only. The lead commits.
- Stand-ins for all parts exist from the start, so that the scene always builds.

### 5. Build from pixels

- Read the outline of each thing off an enlarged crop, 20 to 60 points, and send the points through `ray` at a chosen depth. Do not model by feel and push it into place later.
- Characters too: for each joint, a pixel, a distance and a direction. Bending one shared model into every pose never fitted;
  building the character in the pose of the picture, still jointed, did. He is carried back to a resting pose from which he walks and fights.
- Real shapes for what is near and what shows in the outline. Shader tricks for the rest: holes with depth, painted reflections, haze.

#### Take the hero out of the opening shot

For the next scene, prove one punch before finishing the scenery. Keep the measured picture pose as a pose on the playable hero. Save its camera and joint targets so the team can restore it after each change.

1. **Measure the parts.** Mark the head corners, eyes, floating hands, soles and grip points. Record scale and depth. Check the back and both sides in a plain material. Preserve the approved faces, palette families and floating hands. Give each hand a local grip point so a prop follows it through a turn.
2. **Describe how each part was made.** Pick one close surface and one contrasting neighbor. A painted metal rail might have a rolled lip, paint rubbed smooth at hand height and exposed metal only on the chipped edge. Keep the lip in geometry. Match the chip across color, height and roughness. Check a repeated patch and the curved rail under moving light. Compare the 8K source with what Medium actually draws at play distance.
3. **Pose from game events.** Let the game decide movement, hits and release. Aim the face and shift weight into the windup. Put the fist at the target on the hit frame. Hold a planted foot through the push, then release it. Add delayed motion to loose parts last. Interrupt the attack and check that grips and expressions recover.
4. **Catch the swap.** With the camera locked, overlay the last idle frame and first frame after a key. Check head size, eyes, hands, soles, shading and prop alignment. Then repeat with the moving camera. If only the moving view jumps, check the camera and light first. Save the windup, contact and recovery beside these two frames. A lower difference score in the opening shot cannot excuse a visible switch.

### 6. Compare

    node studies/common/build.mjs <stage>
    node studies/shot.cjs <stage> ours.png "<stage>.pose()" 1536 1024
    python3 studies/diff.py <picture> ours.png <folder> [B5 or B5:C6]

- `map.png`: the difference in black and white. Black matches, white is far off.
- `lines.png`: both outlines on top of each other. Picture red, ours cyan, white where they meet.
- `scores.txt`: 48 cells, 8 across and 6 down, with color, shape, brightness and too much or too little red, green and blue.
- **Which one when.** Use `map.png` to find where it is wrong and to judge light and color. Use `lines.png` to repair shape and pose: it shows which
  way and how far to move something. The black and white map cannot tell that, and a shifted edge and wrong light look alike in it.
- With a cell: picture, ours, difference and outlines, enlarged side by side.

### 7. Go through the cells

1. From the top left to the bottom right. In each cell list what differs, fix, render, look again.
2. In this order: **outline and pose, then light, then color, then fine detail.** Light cannot repair a wrong shape: the lab's
   light pass gained 0.4 points, rebuilding its foreground shapes right after it gained 1.7.
3. Then a second pass over the ten worst cells. A finished cell must not get worse.
4. Numbers say where to look. The eye decides whether it is good. A map can be dark while the picture still looks like plastic.

### 8. Look at it like an art director

Put both pictures next to each other and name the biggest difference in one sentence. If it is a whole group (foreground, hero, light),
start a fresh pass on only that, with pixel positions and what is wrong. Fresh eyes and a narrow task beat one endless pass.

### 9. Play it

The match is worth nothing if the game breaks. With real keys in the built page: run, jump, punch and hit a bully, use the gimmick, fall and come back,
look around, no errors. Build every other scene as well, since parts are shared.

### 10. Write down and hand over

`compare.jpg` (picture above, ours below), a short README with what is weak and what is untested, the scores, commit, send the page.

## Rules

- **Nothing is pasted from the picture.** Real geometry, light and procedural or existing textures.
- **Prefer light that works from every angle.** Light painted for one camera gives the best score, but only holds in the opening view. Say so when it is used.
- **Budget from the start:** about 300,000 triangles with shadows and 190 draw calls on Medium.
- **Report what is missing** as plainly as what works.

## What we learned the hard way

- We first set the lab's horizon 120 rows too high. Poses, floor and hands all looked wrong until it was fixed.
- Hands and wrists are noticed first. Give them their own sculpted shape for the pose.
- Real shadows hardly show on a mirror floor. Paint soft contact shadows into the floor's shader.
- Shared code between scenes belongs in `studies/common`. The canyon stopped building because the lab removed a function it used.
- Check where the camera goes when the hero falls or drives behind a rock.

## Not solved yet

- **The hero has two bodies.** In the opening view some or all of him is made for that picture; at the first key the ordinary hero takes over, and one can see it.
  The first-input test in step 5 is the proposed check for the next build.
- **Fine surface detail** (scratches, wear, wet shine) is behind the pictures. Next try: [one material sheet](../assets/requests/toy-sheet/HANDOFF-LOCAL.md) as in Silk, worn squares blended in on edges, rounder bevels and dark gaps between parts.
- **Real machines:** no phone, graphics card, Safari or Firefox was tested.

## Checklist for the next picture

- [ ] Picture approved, gimmick named
- [ ] Grid lies on the painted floor
- [ ] Boxes and characters stand in the right place
- [ ] Parts split, brief written, stand-ins build
- [ ] Parts built from pixels and put together
- [ ] Same hero from opening pose through first input, hit and interruption
- [ ] Moving light checked on a repeated sample and in play on Medium
- [ ] First pass over all cells, second pass over the worst ten
- [ ] Side by side: biggest difference named and fixed
- [ ] Played with real keys, other scenes still build
- [ ] README, `compare.jpg`, scores, action frames, Medium triangle and draw counts, commit
