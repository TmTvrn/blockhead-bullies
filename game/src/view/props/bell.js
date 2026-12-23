import { ivory, pink, pinkDeep } from '../../core/palette.js';
import { bake, gloss, group, ivoryShade, put, wind } from './kit.js';
import { flag, idle, pennant, ring } from './parts.js';

const { PI, sin, exp, max } = Math,
  half = PI / 2;

export function makeBell() {
  const root = group();
  put(
    root,
    bake('bell/post', (kit) => {
      const { turn, tube, ball, hoop } = kit;
      turn([
        [0, 0],
        [0.42, 0],
        [0.45, 0.06],
        [0.42, 0.14, ivoryShade],
        [0.3, 0.17],
        [0.33, 0.24],
        [0.24, 0.32, ivoryShade],
        [0.12, 0.36],
        [0.135, 1.2],
        [0.105, 2.2, pink],
        [0.11, 2.34, ivoryShade],
        [0.17, 2.35],
        [0.2, 2.43],
        [0.16, 2.52, ivoryShade],
        [0.08, 2.54],
        [0.13, 2.62],
        [0.16, 2.72],
        [0.12, 2.82],
        [0, 2.86],
      ]);
      tube(
        ivory,
        [
          [0, 2.43, 0],
          [0.3, 2.6, 0],
          [0.62, 2.62, 0],
          [0.78, 2.47, 0],
        ],
        0.062,
        18,
        9,
      );
      ball(ivory, 0.78, 2.44, 0, 0.085, 1, 14);
      hoop(pink, 0.78, 2.34, 0, 0.055, 0.02, 0, half);
    }),
  );
  const bell = group(root, 0.78, 2.32, 0);
  put(
    bell,
    bake('bell/bell', ({ turn }) =>
      turn(
        [
          [0, 0],
          [0.09, -0.02],
          [0.12, -0.08],
          [0.27, -0.15],
          [0.37, -0.3],
          [0.41, -0.48, ivoryShade],
          [0.415, -0.52, pink],
          [0.45, -0.6],
          [0.52, -0.7],
          [0.525, -0.75, pinkDeep],
          [0.44, -0.76],
          [0.36, -0.5],
          [0, -0.3],
        ]
          .map(([r, y, c]) => [r, y, c || ivory])
          .reverse()
          .map((row, i, all) => [row[0], row[1], all[i + 1]?.[2] ?? ivory]),
        0,
        0,
        0,
        30,
      ),
    ),
    gloss,
  );
  const clapper = group(bell, 0, -0.3, 0);
  put(
    clapper,
    bake('bell/clapper', ({ ball }) => ball(pink, 0, -0.5, 0, 0.13, 1, 16)),
    gloss,
  );
  const pole = group(root, 0, 2.0, 0);
  const cut = flag(pole, pennant('bell/flag', 1.15, 0.56, [pink, ivory, pink], 0.3), -0.1, 0, 0);
  cut.rotation.y = PI;
  let open = 0;
  return {
    root,
    update(state = idle, t = 0, dt = 1 / 60) {
      wind.value = t;
      const age = state.age ?? Infinity,
        swing = state.rung && age < 6 ? 0.95 * exp(-0.85 * age) * sin(age * 8.4) : 0.035 * sin(t * 1.6);
      bell.rotation.z = swing;
      clapper.rotation.z = state.rung && age < 6 ? -0.62 * exp(-0.85 * age) * sin(age * 8.4 - 0.75) : 0;
      open += ((state.rung ? 1 : 0) - open) * (1 - exp(-7 * dt));
      const snap = state.rung ? ring(age, 3.4, 13) * 0.22 : 0;
      // Rolled tight against the post until it is rung.
      cut.scale.set(max(0.05, open + snap), 0.34 + 0.66 * open, 1);
    },
  };
}
