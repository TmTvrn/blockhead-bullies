# The far bully

`import { far } from './far/far.js'`. One call for any bully: about 3,400 triangles (4,300 where the shape needs it), 1 draw for him, 1 for his face, about 1,300 triangles in the shadow.

1. Build: `me.act = makeActing(me); scene.add(me.root); const f = far(me);` (after `dress`, `weld` and `makeActing`; it poses him once by itself).
2. Switch: `f.set(d > (f.on ? 23 : 26))` each frame, `d` = distance to the CAMERA in metres, divided by his size if he is a giant. The gap stops flicker. `f.on` says which one is up.
3. Go on calling `pose()` and `tick()` as always. The far one hangs on the near one's meshes, so walk, tool off, burst, hit flash, hidden joints and every face just work.
4. Warm up behind the loading picture: draw one frame with `f.set(true)`. The whole crew shares one far program (a second one for two-sided props).
5. A second body of the same bully reuses the first one's work. `f.stats` has triangles, shadow, draws and ms; `f.dispose()` when he leaves for good.
6. Not in the far one: screws, seams, scratches, fresh dents. Rays miss him (his near meshes are in no layer), so aim at him with his mounts and core, or `f.set(false)` first.
7. Springs, glass, slime and other soft things keep their material and get fewer triangles: one more draw each while they are visible.
8. A giant with many plates (tunnel) needs more: `far(me, { most: 7000 })`. Other options: `far(me, { body, most, shadow, small, thin, live })`, see the head of `far.js`. `simplify.js` is the reducer; it only picks old corners, never makes new ones.
