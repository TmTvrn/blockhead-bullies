# What a bully costs per frame

Processor time of pose() and tick() alone, measured with `node ../tools/cost.mjs`. Drawing, browser, effects and the bones of the welded mesh are not in it. This is a busy shared machine, not the owner's M2.

<!-- table -->
node v22.24.0, times in ms per frame (pose + tick), median / worst frame. Goal: idle under .15, attack under .4. Bold: over it.

| bully | idle | attack | surrender | garbage KB per frame, idle / attack | spring steps | joints | meshes |
|---|---|---|---|---|---|---|---|
| springsurge | 0.149 / 0.263 | 0.151 / 0.737 | 0.523 / 0.611 | 35.6 / 100.7 | 28 | 17 | 112 |
| lizard | 0.135 / 0.593 | 0.134 / 0.283 | 0.557 / 0.725 | 86.9 / 79.0 | 48 | 16 | 76 |
| cobra | 0.132 / 0.299 | 0.135 / 0.300 | 0.135 / 0.226 | 46.2 / 51.9 | 28 | 54 | 137 |
| drum | 0.125 / 0.265 | 0.137 / 0.334 | 0.115 / 0.261 | 20.3 / 26.4 | 36 | 32 | 134 |
| bubbler | 0.110 / 0.242 | 0.103 / 0.241 | 0.059 / 0.173 | 46.1 / 62.0 | 88 | 32 | 127 |
| siphon | 0.074 / 0.167 | 0.087 / 0.191 | 0.179 / 0.386 | 33.1 / 40.5 | 40 | 12 | 79 |
| cindertop | 0.065 / 0.219 | 0.080 / 0.239 | 0.071 / 0.154 | 13.4 / 22.0 | 44 | 22 | 137 |
| pounder | 0.062 / 0.280 | 0.078 / 0.233 | 0.071 / 0.216 | 51.3 / 83.2 | 72 | 33 | 144 |
| gravitydrop | 0.060 / 0.181 | 0.066 / 0.153 | 0.081 / 0.172 | 34.4 / 41.2 | 40 | 23 | 98 |
| geyser | 0.057 / 0.154 | 0.067 / 0.157 | 0.061 / 0.115 | 28.8 / 33.0 | 36 | 21 | 93 |
| squeezer | 0.050 / 0.148 | 0.060 / 0.366 | 0.063 / 0.121 | 16.0 / 20.3 | 72 | 26 | 113 |
| boxer | 0.052 / 0.168 | 0.059 / 0.180 | 0.055 / 0.189 | 20.0 / 24.7 | 60 | 14 | 122 |
| roller | 0.050 / 0.145 | 0.060 / 0.205 | 0.022 / 0.110 | 10.5 / 24.6 | 44 | 24 | 109 |
| carousel | 0.035 / 0.133 | 0.064 / 0.160 | 0.052 / 0.100 | 16.3 / 28.1 | 84 | 33 | 77 |
| clawpod | 0.045 / 0.177 | 0.049 / 0.188 | 0.068 / 0.118 | 39.5 / 38.8 | 28 | 29 | 84 |
| dredger | 0.041 / 0.157 | 0.051 / 0.182 | 0.042 / 0.088 | 26.9 / 30.7 | 30 | 23 | 100 |
| hopper | 0.045 / 0.134 | 0.046 / 0.149 | 0.061 / 0.112 | 25.2 / 26.6 | 28 | 27 | 106 |
| jugglers | 0.039 / 0.234 | 0.050 / 0.276 | 0.041 / 0.180 | 28.5 / 39.2 | 24 | 17 | 78 |
| steamjaw | 0.041 / 0.185 | 0.047 / 0.217 | 0.045 / 0.154 | 15.8 / 17.5 | 36 | 23 | 108 |
| slinger | 0.039 / 0.178 | 0.046 / 0.179 | 0.043 / 0.097 | 21.9 / 26.9 | 28 | 19 | 90 |
| beetle | 0.043 / 0.188 | 0.039 / 0.166 | 0.048 / 0.116 | 50.9 / 61.8 | 44 | 31 | 154 |
| saw | 0.037 / 0.143 | 0.042 / 0.131 | 0.060 / 0.173 | 23.5 / 27.1 | 0 | 23 | 199 |
| punchy | 0.035 / 0.188 | 0.042 / 0.141 | 0.034 / 0.127 | 17.9 / 21.3 | 36 | 24 | 116 |
| marbler | 0.029 / 0.136 | 0.042 / 0.213 | 0.037 / 0.100 | 12.5 / 19.0 | 28 | 30 | 114 |
| magnet | 0.023 / 0.103 | 0.048 / 0.189 | 0.020 / 0.050 | 24.8 / 38.9 | 28 | 26 | 117 |
| bomb | 0.015 / 0.085 | 0.053 / 0.135 | 0.048 / 0.134 | 9.7 / 24.9 | 108 | 26 | 111 |
| potter | 0.026 / 0.129 | 0.041 / 0.135 | 0.044 / 0.107 | 23.6 / 34.7 | 60 | 33 | 67 |
| quakehammer | 0.026 / 0.096 | 0.032 / 0.149 | 0.050 / 0.122 | 14.3 / 18.2 | 36 | 25 | 67 |
| pincers | 0.023 / 0.145 | 0.032 / 0.143 | 0.025 / 0.106 | 27.3 / 36.1 | 32 | 29 | 89 |
| die | 0.023 / 0.102 | 0.032 / 0.115 | 0.032 / 0.126 | 36.3 / 38.0 | 24 | 34 | 87 |
| thunderloop | 0.025 / 0.123 | 0.030 / 0.172 | 0.032 / 0.094 | 24.6 / 28.5 | 32 | 21 | 98 |
| piledriver | 0.023 / 0.094 | 0.029 / 0.125 | 0.030 / 0.074 | 11.9 / 16.1 | 48 | 22 | 75 |
| guzzler | 0.022 / 0.116 | 0.029 / 0.154 | 0.021 / 0.069 | 14.7 / 20.7 | 72 | 25 | 87 |
| croc | 0.023 / 0.109 | 0.028 / 0.114 | 0.034 / 0.125 | 16.9 / 18.2 | 64 | 40 | 82 |
| swingball | 0.022 / 0.107 | 0.025 / 0.099 | 0.011 / 0.059 | 18.5 / 22.2 | 24 | 24 | 82 |
| skate | 0.015 / 0.110 | 0.025 / 0.124 | 0.030 / 0.103 | 15.8 / 22.4 | 48 | 17 | 77 |
| walker | 0.019 / 0.146 | 0.021 / 0.196 | 0.040 / 0.179 | 19.5 / 31.9 | 0 | 31 | 189 |
| magma | 0.017 / 0.093 | 0.023 / 0.102 | 0.016 / 0.087 | 17.5 / 22.4 | 52 | 25 | 86 |
| orbiter | 0.016 / 0.110 | 0.023 / 0.107 | 0.019 / 0.072 | 15.4 / 19.9 | 40 | 21 | 95 |
| sweeper | 0.013 / 0.068 | 0.024 / 0.134 | 0.026 / 0.095 | 21.6 / 30.6 | 48 | 23 | 92 |
| shellroll | 0.017 / 0.086 | 0.019 / 0.125 | 0.013 / 0.049 | 9.2 / 11.9 | 36 | 19 | 103 |
| striker | 0.016 / 0.093 | 0.018 / 0.108 | 0.018 / 0.089 | 10.8 / 13.7 | 32 | 22 | 80 |
| tuba | 0.013 / 0.136 | 0.019 / 0.126 | 0.015 / 0.128 | 15.2 / 20.2 | 36 | 17 | 88 |
| tunnel | 0.009 / 0.138 | 0.021 / 0.136 | 0.028 / 0.141 | 14.8 / 18.2 | 44 | 24 | 107 |
| domino | 0.012 / 0.097 | 0.017 / 0.088 | 0.012 / 0.045 | 10.5 / 14.8 | 36 | 19 | 66 |
| foldfrost | 0.012 / 0.086 | 0.017 / 0.120 | 0.014 / 0.060 | 13.6 / 18.3 | 36 | 17 | 80 |
| mantis | 0.011 / 0.065 | 0.017 / 0.097 | 0.018 / 0.096 | 16.5 / 19.9 | 28 | 21 | 65 |
| ribcage | 0.011 / 0.102 | 0.012 / 0.084 | 0.010 / 0.063 | 13.3 / 14.8 | 20 | 20 | 74 |
| digger | 0.008 / 0.108 | 0.012 / 0.106 | 0.010 / 0.067 | 8.0 / 11.6 | 28 | 23 | 62 |
| bridge | 0.007 / 0.130 | 0.011 / 0.118 | 0.011 / 0.080 | 8.7 / 12.0 | 20 | 19 | 91 |
| charger | 0.008 / 0.127 | 0.009 / 0.124 | 0.013 / 0.117 | 9.7 / 12.2 | 36 | 16 | 53 |
| scissor | 0.006 / 0.105 | 0.007 / 0.123 | 0.007 / 0.116 | 8.1 / 10.9 | 20 | 13 | 52 |
| snapper | 0.005 / 0.078 | 0.007 / 0.076 | 0.009 / 0.069 | 7.5 / 10.6 | 28 | 14 | 49 |

All 53: the middle one takes 0.025 standing and 0.039 in his attack; 0 over the goal. Eight of the dearest in their attack together: 0.91 ms.
<!-- end -->

## What was made cheaper

Before, eight were over the goal, all because of things that bend. ms per frame, idle / attack / surrender, medians:

| bully | before | what it was |
|---|---|---|
| roller | .582 / .612 / .611 | normals of the sponge drum, slow three.js route (the version now in is session 3's) |
| cobra | .498 / .501 / .507 | normals of the sponge pads; neck curve recomputed its weights 300 times a frame |
| lizard | .398 / .389 / .869 | cut of the bar worked out anew for each of 109 rings |
| squeezer | .352 / .370 / .359 | normals of sponge and wave; now also skipped while the sponge stands still |
| springsurge | .361 / .360 / .749 | lists walked for each of 11,000 corners |
| bubbler | .290 / .297 / .076 | Math.hypot per corner |
| drum | .270 / .285 / .264 | powers and grid places of the sheet, which never change |
| siphon | .187 / .195 / 1.319 | the curve was set up again for each of 160 points, 13 times a frame |

Shared parts, which help everybody who uses them: `kit/normals.js` (instead of computeVertexNormals on things that bend every frame), `kit/curve.js` (instead of a CatmullRomCurve3 whose points move), and Tube, Coil and Tread in `kit/stuff.js`.

Each changed bully was built twice, with the old and the new files, and compared in 160 random poses and in all his clips: `node ../tools/cost.mjs --same <folder>`. Joints, lamps, face and effects agree to 1e-9. Corners of bent surfaces are 32-bit numbers and agree to 1e-6 units. The comparison was checked with files made wrong on purpose. Roller and Lizard's body.js: session 3 changed these; not compared by me.

## Garbage

Nearly all of it is short-lived numbers and small vectors. The browser clears it about once per 16 MB, which took about 0.4 to 1.3 ms here (median, busy machine; single ones up to 9 ms). Eight bullies at 25 KB a frame fill 16 MB in 1.4 seconds. That is my estimate for a level, not a measurement in the browser.

## Lane B: findings only, not put in

Tried in copies, numbers the same as his:

**lizard, `cast/lizard/body.js`**, .148 / .143 / .557 to .130 / .127 / .371:
- `import { Line } from '../../kit/curve.js';`, `const line = new Line(60)`, and in lay() `const long = line.lay(pts); return { long, at: ...` instead of the four lines with points, arcLengthDivisions, needsUpdate, updateArcLengths.
- After `bend`: `curls = (r0, gap, foot) => Float64Array.from({ length: RINGS }, (_, i) => bend(r0, gap, foot, i * step)), SLACK = curls(1.52, 0.13, 9), WOUND = curls(1.3, 0.03, 8)`; in the ring loop `SLACK[i]` for `bend(1.52, 0.13, 9, s)` and `WOUND[i]` for `bend(1.3, 0.03, 8, s)`.
- `STRAIGHT = cos(step / 0.5) + 1e-6` beside `step`; then `top = step / 0.5; if (was_.dot(d[i]) < STRAIGHT && was_.angleTo(d[i]) > top)`.

**beetle, `cast/beetle/acting.js`**, garbage 51 / 63 KB to 23 / 28 KB, time .040 to .032:
- `lowest`: plain loop, `E[1]`, `E[5]`, `E[9]` read once, `E[13]` added at the end.
- `const deep = () => { const r = lowest('hornR', Am.hornR); return P.gone ? r : min(r, lowest('hornL', Am.hornL)); };` instead of the list with map and spread.
- One fixed list of the raised parts instead of `['head', ...].includes(n)` for every joint.

**springsurge, `cast/springsurge/ribbon.js`**, only garbage, in the attack 101 to 47 KB:
- `pt` and `ph2` as `new Float64Array(2)` made once in makeRibbon, one spare vector `flip` instead of `a1v.clone()`. His idle is at the edge of the goal; the rest is honest work on 11,000 corners. Fewer rings (340) would help, but changes the picture.

**pounder**: garbage of the elbow search `cost()`; the search itself is already lean. **clawpod**: `put` makes a function and `l = [0, 0, 0, 0]` per finger in apply(). **bubbler**: `V()` for want, elbow and side per arm, `blobs.push([...])` per drop. All three far below the goal in time.
