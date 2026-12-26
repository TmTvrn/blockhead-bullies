# The far bully

`import { far } from './far/far.js'`. One call for any bully: 3,000 to 4,900 triangles for 48 of 53 at rest (magma 6,586, tunnel 6,395, walker 5,528, geyser 5,382, bubbler 5,319), 1 draw for him, 1 for his face, about 1,300 triangles in the shadow (near: 8,000 to 38,000). In the middle of a clip, with props, up to 8,400 (tunnel, Helps).

1. Build: `me.act = makeActing(me); scene.add(me.root); const f = far(me);` (after `dress`, `weld` and `makeActing`; it poses him once by itself).
2. Each picture: `f.at(d)`, `d` = metres to the camera. Far beyond 23 m, near again under 21 (`far(me, { dist: 22, slack: 2 })`). `f.set(true|false)` switches by hand, `f.on` says which one is up.
3. Go on calling `pose()` and `tick()` as always. The far one hangs on the near one's meshes, so walk, tool off, burst, hit flash, hidden joints, every face, lamps and glowing cracks just work. Blows given with `me.damage.hit()` show on him too (the last 32; those from before `far()` more coarsely).
4. Quick load: `node studies/crew/far/lists.mjs punchy` writes `lists/punchy.js` (80 to 100 KB, 35 zipped); `import lists from './far/lists/punchy.js'; far(me, { lists })`. In Chromium on a busy machine 16 to 60 ms (one run 141) instead of 140 to 690. An old list does no harm: he is worked out live, `f.stats.from` says `list` or `worked out`. After a change of a model run it again; `--check` finds old ones. Lists are there for punchy, guzzler, cobra, slinger, squeezer.
5. Warm up behind the loading picture: draw one frame with `f.set(true)`. The whole crew shares one far program (a second one for two-sided props).
6. A second body of the same bully shares geometry and lists: 1 to 4 ms when the machine is free. `f.dispose()` when he leaves for good.
7. Not in the far one: screws, seams, scratches. Rays miss him (his near meshes are in no layer): aim at his mounts and core, or `f.set(false)` first.
8. Springs, glass, slime and other soft things keep their material and get fewer triangles: one more draw each while they are visible.
9. Known: the pips of die and the holes round them are a little angular, punchy's glove loses its second bulge. Options and how it works: head of `far.js`. `simplify.js` is the reducer; it only picks old corners. `sheet.jpg`: near beside far.
