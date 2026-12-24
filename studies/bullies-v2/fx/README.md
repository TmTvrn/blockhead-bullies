# Effects: names and fields

```js
import { makeFx } from './fx/fx.js';
const fx = makeFx(scene, { floor: 0, reduce: false });   // floor: height, or (x, z) => height
fx.emit('puff', { x: 0, y: 0, z: 0 });                   // one shot
const h = fx.attach('swish', joint, { r: 1.7 });         // goes with a joint until h.free()
h.spin = 40;                                             // live value, set it whenever it changes
fx.tick(dt, camera); fx.size(canvasHeight);              // fx.reduce = true calms everything
```

**Space.** `emit` without `on`: world metres. With `on: object3D`: place, `dir` and `axis` are in that object's own units and turned with it (rig units inside a bully), read at the moment of the call. **Sizes in `emit` are always metres.** Sizes in `attach` are always in the joint's own units (rig units in a bully).
Place: `x, y, z` or `at: [x, y, z]`. Directions: `[x, y, z]`, any length. Every field but the place has a default.

## The easy way for a bully: sockets
`makeModel()` returns `sockets`, acting fills `me.live`; the bench or page calls `fx.wire(me)` once and `me.fx` is set for `me.fx?.emit(...)`.

```js
sockets: [
  { fx: 'swish', node: 'left',  live: 'spin', o: { r: 1.7, teeth: 9 } },
  { fx: 'beam',  node: 'head',  live: 'power', i: 0, o: { at: [1.2, .3, 1.1], r: .3 } },
]
me.live = { spin: 0, power: [1, 1, 1, 1], burn: 0 };   // numbers, or arrays read with `i`
```
`live` names the key; it goes into the main value of that effect (bold below). Missing key = 0.

## attach(name, object3D, o)
| Name | Live values | Options (defaults) |
|---|---|---|
| `swish` | **`spin`** signed rad/s of the blade (positive = right-handed about `axis`), `fade` 1 | `r` tip radius (1), `r0` root of the teeth (.78 r), `teeth` 12, `hook` how far a tip leans, in tooth widths (.5), `thick` of the blade (.12 r), `axis` [1,0,0], `at` middle [0,0,0], `color` of the ghost '#f2b31c', `ghost` 1 |
| `dash` | **`power`** 0..1 | `r` half width (1), `h` half height (1), `at`. Strokes trail wherever he really moves; nothing while he stands |
| `grind` | **`power`** 0..1 | `at` contact point, `dir` way the sparks leave (tangent of the blade at the contact), `speed` 7.5 m/s. In the joint's space: for a blade use the arm, not the spinning joint |
| `fuse` | **`burn`** 0..1 (0 out, .3 lit, 1 about to blow) | `at`, `r` size of the spark star (.3) |
| `lamp` | **`power`** 0..1 | `at`, `dir` [0,0,1], `r` radius of the lens (.3), `lens` true: draws the glass too, `false`: halo only |
| `beam` | **`power`** 0..1 | `at`, `dir`, `r` at the lamp (.3), `wide` opening (.22 = half width per length), `long` (7) |
| `steam` | **`power`** 0..1 | `at`, `dir` [0,1,0], `r` (.15), `tone` 'steam' |
| `stars` | **`power`** 0..1 | `at` middle of the ring, over the head, `r` ring radius (.8), `size` of one star (.2), `n` 4 |
| `rocket` | **`power`** jet 0..1, `spin` turns on its long axis, rad/s | `r` body radius (.5), flies along the object's +z, middle on its origin. `power` 0 = sits in the pod without jet or smoke |

The swish takes the axis and place of the joint but not its turning, so give it the joint that spins. Also: `swish.turn(spin, dt)` returns a turn for the real blade that never strobes backwards: `blade.rotation.x += h.turn(spin, dt)`; without a handle use `import { turnOf } from '../fx/swish.js'`, `turnOf(spin, dt, teeth)`.

## emit(name, o)
| Name | For | Fields (defaults) |
|---|---|---|
| `slash` | a swing | `axis` [0,1,0] of the swing, `dir` where its middle points, `r` 1.2, `sweep` 2.4 rad (negative turns the other way), `wide` .11, `life` .28, `color` 'gold' or 'cream' |
| `sparks` | brake, scrape, crackle | `dir` [0,1,0], `n` 14, `speed` 5, `spread` .5, `life` .6 |
| `blast` | the bomb | `r` 2 (reach), `colors` chips ['red','red','yellow','black'] |
| `puff` | steps, landings, cough | `kind` 'dust' 'steam' 'soot', `n` 4, `r` .28 size of one, `speed` 1.2, `dir` (none = spreads along the floor) |
| `slam` | stomps | `r` 1.6 reach, `cracks` true, `star` true |
| `clink` | a punch bounces off | `dir` towards the puncher, `r` .5 |
| `chips` | paint comes off | `n` 8, `speed` 4, `dir`, `colors` ['red'], `size` .07 |
| `oil` | drips | `n` 1, `dir`, `size` .05 |
| `rocket` | bench flight | `dir`, `speed` 8.6, `r` .23, `life` 2, `blast` true |

Colors by name: `red blue yellow black steel brass`, or any css color.
The game flies its own rockets: hang `attach('rocket', itsRoot, { r: .23 })` and set `power` 1.

## Good to know
- One draw call per kind (14 with everything on screen at once, 0 at rest). Pools are fixed: when one is full the oldest shot or the newest stroke is lost.
- Light on smoke, dust and cracks comes from the scene's shadow-casting `DirectionalLight`; set `fx.light = light` to name another one.
- `scene.background` as a color tints the smoke's shadow side. `fx.size(height, fov)` keeps thin strokes at least about a pixel wide.
- Call `fx.tick` after `pose` and `tick` of all bullies, with the camera's `matrixWorld` up to date.
- Smoke is lost in walls by drawing three thin sheets, not by reading the scene's depth, so no extra pass is needed. Beams shine over bodies that stand inside them and make no light on them.
- `node build.mjs fx`, then open `dist/fx.html`: a button for every effect and both rooms.
