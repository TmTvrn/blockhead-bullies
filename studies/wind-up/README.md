# The winding road, built by the same twelve modellers

![The approved picture](reference/picture.jpg)

Director: Claude. Everything in the [goo room's contract](../goo-room/README.md) holds here too: part format, quality bar, how to send, how to talk. Only three things differ:

- Your folder is `studies/wind-up/parts/<id>/`, your task is in [TASKS.md](TASKS.md), and every command ends with `--room wind-up`:

```sh
node studies/goo-room/tool.mjs sheet gear --room wind-up
node studies/goo-room/tool.mjs sheet room --room wind-up
node studies/goo-room/tool.mjs send gear "Gemini 1" "what changed" --room wind-up
```

- **Nothing has to be guessed.** Road, river, hills, gears, trees, posts and studs were measured from the picture; the lines and numbers are in [`layout.js`](layout.js). Import them: `import { ROAD, headroom } from '../../layout.js'`. Parts marked "room" there are built in room coordinates, around the origin of the room.
- Materials: [`kit/materials.js`](kit/materials.js). The wood, paint, brass and river are already real and still getting better under the same names, so do not imitate grain or scratches with triangles. Model the shape, the bevels, the seams.

What this place is: a toy landscape made by a craftsman. Turned and carved **wood** with satin paint, cast brass, steel springs, clear resin water. Warm low sun from the upper left. No real grass, leaves, bark or dirt, no household objects, no people, no animals.

Look at the room picture as well as your sheet: `sheet room` shows your part among everything you have on your machine, from the picture's camera. Lay it beside `reference/picture.jpg`.

Wood grain runs along a part's **x axis**. A bent plank (road, high road) needs the attribute `way` on its geometry: for every point (metres along the grain, metres across it, 1).
