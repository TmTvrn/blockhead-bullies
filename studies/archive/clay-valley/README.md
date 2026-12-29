# Clay valley: a look test

Still pictures of what Spring Valley could look like in clay. It is not in the game, and it is not approved as a rebuild yet: the pictures were sent to the owner with the question whether to build a playable stretch.

**The idea in one line: if it is soft, it is a friend. If it has corners, it is a bully.** The land and the people who live there are modelled from clay, round and kneaded. The Blockheads keep their hard low-poly look and stand on top of it.

| By day | The caged friend |
| --- | --- |
| ![Canyon by day](1-canyon-day.jpg) | ![Caged friend](2-caged-friend.jpg) |
| **Inside the rock, with the eye** | **Out into the night** |
| ![Inside the rock](3-inside-the-rock.jpg) | ![Night](4-night.jpg) |

## Try it

From the root of the repository, after `npm ci` in `game/`:

```sh
node studies/archive/clay-valley/build.mjs
```

Open `studies/archive/clay-valley/dist/look.html` with `?look=day`, `?look=night`, `?look=cave` or `?look=cave&shot=low`. It is a picture, not a level: nothing moves.

## How it is made

- `sculpt.mjs` describes the land as soft solids melted into each other, turns them into meshes and paints colour bands, dark corners and lamp glow into the points.
- `page.js` lights it, adds a fine clay surface and sets Pip and the bullies from the game into it, with a little light of their own so that their colours stay true at night.

## What a playable version has to solve

- **Too heavy as it is.** About 850,000 triangles outdoors and 178 to 234 draws. The game aims for 300,000 and 190.
- **It must not depend on the small shader.** Roblox is planned. Shape, colour bands and light have to carry the look there.
- Suggested first stretch: the canyon by day, through the rock with the eye, out into the night. Moves, fights and music stay as they are.
