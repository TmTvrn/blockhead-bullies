# Numbers that are not finite

A step gets `p` a hair outside 0..1. A power, root or list has no answer there, and a spring keeps the bad number for good: he is gone. Lines are as of this review; search for the quoted text.

`check.mjs` now runs every step of every clip from a hair before 0 to a hair after 1 with the springs on, names the line that took the first bad root or power, and warns when one bad picture stays with him.

## Lane B: to do in session 3

No lane B bully breaks in his clips today. These are guards. Tested on patched copies in memory: with all of them, all 19 come back after one bad picture. The files themselves are unchanged.

### 1. The spring, all 19

Put this in front of `if (abs(s.x) > s.limit)` in `run()`:

```js
if (!Number.isFinite(s.x + s.v)) { s.x = s.v = 0; s.was = null; }
```

`magnet` and `thunderloop` have springs without `was`. There it is:

```js
if (!Number.isFinite(s.x + s.v)) s.x = s.v = 0;
```

| File in `cast/` | Line |
| --- | --- |
| magnet/acting.js (no `was`) | 35 |
| thunderloop/acting.js (no `was`) | 32 |
| pounder/acting.js | 153 |
| lizard/acting.js | 29 |
| clawpod/acting.js | 32 |
| roller/acting.js | 28 |
| bubbler/acting.js | 29 |
| quakehammer/acting.js | 32 |
| steamjaw/acting.js | 34 |
| cindertop/acting.js | 31 |
| gravitydrop/tools.js | 11 |
| sweeper/motion.js | 17 |
| springsurge/moves.js | 10 |
| marbler/acting.js | 24 |
| drum/acting.js | 14 |
| beetle/acting.js | 28 |
| mantis/loose.js | 43 |
| hopper/acting.js | 27 |
| scissor/loose.js | 43 |

### 2. Other things that add up from picture to picture

| File | Line | Now | Instead |
| --- | --- | --- | --- |
| pounder/acting.js | 374 | `const want = floor(clicks) * (PI / 4);` | `if (!Number.isFinite(clicks)) clicks = 0; const want = floor(clicks) * (PI / 4);` |
| pounder/acting.js | 232 | `held.lengthSq() < 1e-4` | `!(held.lengthSq() >= 1e-4)` |
| pounder/acting.js | 322 | `shove.now.copy(shove.next);` | `shove.now.copy(shove.next); if (!Number.isFinite(shove.now.lengthSq())) shove.now.set(0, 0, 0);` |
| clawpod/acting.js | 402 | `P.spin * dt)) % (2 * PI);` | `P.spin * dt)) % (2 * PI); if (!Number.isFinite(wheel)) wheel = 0;` |
| beetle/acting.js | 348 | `fanAt = (fanAt + dt * min(P.fan, 60)) % (2 * PI);` | the same, then `if (!Number.isFinite(fanAt)) fanAt = 0;` |
| drum/acting.js | 234 | `(C2 * l + dome * 128 - 3.4 * W[k]) * h + 0; }` | `(C2 * l + dome * 128 - 3.4 * W[k]) * h + 0; if (W[k] !== W[k]) W[k] = 0; }` |
| drum/acting.js | 235 | `(W[k] + l * 0.045) * h)); }` | `(W[k] + l * 0.045) * h)) \|\| 0; }` |

### 3. Roots and powers that can leave their range

| File | Line | Now | Instead | When |
| --- | --- | --- | --- | --- |
| pounder/acting.js | 50 | `sqrt(sin(PI * k))` | `sqrt(max(0, sin(PI * k)))` | `k` overshoots 1 with the `back` and `boing` curves. No key moves the planted fist with one of them yet |
| magnet/acting.js | 378 | `((s.u - T1) / 0.22) ** 1.7` | `clamp01((s.u - T1) / 0.22) ** 1.7` | rounding in the last picture before `T2`: 1 minus a hair over 1, to the power .6 |
| beetle/acting.js | 47 | `hop(n) ** 0.5` | `max(0, hop(n)) ** 0.5` | only if a step of `plant` starts below 0 |

Looked at and safe, because `p` or the value itself is already clamped: lizard 238 (was 220), marbler 103, quakehammer 132, hopper 211, and the lists read at `floor(…)`. The power noted at gravitydrop 144 is no longer in the file.

## Lanes A and C: fixed

| Bully | What was wrong | Now |
| --- | --- | --- |
| boxer | not a bad number: once he burst, arms and fists started each picture from where the last one had left them, so they flew on faster and faster, at any frame rate | upper arms and fists go back to their rest places before every picture |
| die | Spin the corner: `(1 - p) ** 1.8` after the end | `max(0, 1 - p)` |
| digger | Tack tack tack: `STITCH[-1]` | list place clamped to 0 or more |
| foldfrost | Knocked out: shape `L[-1]` | list place clamped to 0 or more |
| geyser | Boil over: `u ** 2.5` and `u ** 1.6` below 0 | `clamp01(s / PUMP)` |
| cobra, croc, saw | hidden: a drop below the floor, an arc of a hair over 1 | clamped |
| all 31 with their own spring helper | the spring kept a bad number | the line of section 1 |
| tunnel, dredger, potter | drill, pail and wheel add up by themselves | back to rest when not finite |
| tuba | left as it is: `check.mjs` warns about `wave0`, a ring that is out of sight then and is placed anew when it shows | |

## Shared files: for the director

Changed on 26 December, as listed here. Pictures of saw, bomb and walker are the same to the byte before and after (seeded), and so are the numbers of every joint over all clips of the crew.

**`bullies-v2/kit/face.js`: the page hangs.** If `k` in `express(mood, k)` is not a number, `pair()` never ends and fills the memory. Boxer, orbiter and punchy reach it with one bad `p`. A bad `look`, `brow` or `glow` also stays in the face for good. For finite numbers nothing changes:

| Now | Instead |
| --- | --- |
| `k = max(0, min(1, k));` in `express` | `k = Number.isFinite(k) ? max(0, min(1, k)) : 1;` |
| `gx = max(-1, min(1, a)); gy = max(-1, min(1, b));` in `look` | `gx = max(-1, min(1, a \|\| 0)); gy = max(-1, min(1, b \|\| 0));` |
| `min(1.5, face.brow)` in `tick` | `min(1.5, face.brow \|\| 0)` |
| `warm += (max(face.glow, ` in `tick` | `warm += (max(face.glow \|\| 0, ` |

**`bullies-v2/bomb`, `walker` and `saw` (`acting.js`)** keep a bad number too. It has not happened in their clips.

- bomb: the spring line of section 1 at line 21; line 252 after `clicks += dt * fast * k;` add `if (!Number.isFinite(clicks + starAt)) clicks = starAt = 0;`; before line 189 add `if (!Number.isFinite(rode)) rode = 0; for (const o of push) if (!Number.isFinite(o.lengthSq())) o.set(0, 0, 0);`
- walker: in `tick` before `events();` add `for (const n in S) if (!Number.isFinite(S[n] + W[n])) S[n] = W[n] = 0; for (const n of ['x', 'z', 'spin', 'amp']) if (!Number.isFinite(walk[n])) walk[n] = 0;`
- saw: in `tick` before `S.hurt *= exp(-dt * 9);` set `spin` (1.79), `turn`, `tip`, `tipV`, `back`, `backV`, `side`, `sideV`, `nod`, `nodV`, `hullV` and `key` back to rest when they are not finite.

**There is no shared spring.** `run()` is copied into 51 files (50 in `cast/`, and bomb). One `kit/spring.js` would need this line once.

**`hop(p)` in `game/src/core/math.js` does not clamp.** `hop(p) ** 0.8` is safe only with `max(0, hop(p))`. The simplest rule for new bullies is the one lane B mostly follows: `p = clamp01(p)` first thing in `aim()`.
