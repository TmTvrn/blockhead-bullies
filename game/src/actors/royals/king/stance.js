// How he stands, breathes, roars and spins. Every routine starts from here.
import { ease } from '../../../core/math.js';
import { uncoil, PI, sin, cos, abs, max, half, pulse, beat, recoil } from '../../kit/curves.js';
import { WRIST } from './hands.js';

export function stance({ chest, head, wings, limbs, act }, t, k, p, m, w, c) {
  const { anger, roar } = c,
    whirl = c.mode === 'spin',
    dizzy = whirl && k === 'recover';
  const coil = whirl && k === 'wind' ? w : k === 'spin' ? 1 - (c.reduce ? ease(p / 0.18) : uncoil(p)) : 0;
  const spin = k === 'spin' ? pulse(p, 0.14, 0.874) : 0;
  const flop = dizzy ? pulse(p, 0.263, 0.571) : 0,
    reel = dizzy ? recoil(p, 2.19) : 0;
  const inhale = k === 'roar' ? beat(p, 0, 0.143, 0.182, 0.358) : 0;
  // Wind the arms wide, then throw both fists up on the shockwave.
  const cheer = k === 'roar' ? beat(p, 0.528, 0.67, 0.729, 0.893) : 0,
    shake = roar * sin(38 * t);
  const free = 1 - max(coil, spin, roar);

  chest.position.set(
    0,
    2.147
      + 0.064 * m * abs(sin(t * 5))
      - 0.23 * spin
      - (0.267 - 0.119 * anger) * flop
      + 0.255 * sin(PI * flop)
      + 0.313 * roar
      - 0.194 * inhale
      + 0.044 * shake,
    0,
  );
  const turn = k === 'spin' ? (6 + 2 * anger) * PI * ease(p) : 0;
  chest.rotation.set(
    0.068 - 0.185 * roar + 0.1 * inhale + 0.11 * spin,
    -1.594 * coil + turn + 0.174 * reel,
    1.454 * flop + 0.074 * shake + 0.137 * spin,
  );
  chest.scale.set(1 + 0.128 * roar, 1 + 0.087 * roar, 1);
  for (const flap of wings) flap.rotation.x = 0.461 - 0.094 * roar;

  // Keep the head looking at the camera while the pyramid turns below it.
  const bank = 0.5 * (1 - cos(c.yaw)),
    pitch = -0.382 - 0.79 * bank - 0.126 * anger;
  head.position.y = 0.498 + 0.111 * anger + 0.133 * roar - 0.074 * inhale;
  head.scale.setScalar(1.132 + 0.178 * anger + 0.147 * roar + 0.082 * cheer);
  head.rotation.set(
    pitch - 0.068 * roar + 0.03 * shake,
    1.51 * coil - turn - 0.676 * sin(c.yaw),
    0.052 * sin(3 * t) * free + 0.211 * flop + 0.244 * reel,
  );
  if (whirl) {
    // Nobody reads his face on the back of a cube. Wait for the yaw to lock
    // before blending through a possible half-turn seam.
    const faceOn = k === 'wind' ? ease((p - 0.51) / 0.26) : k === 'spin' ? 1 : dizzy ? 1 - ease(p / 0.13) : 0;
    head.rotation.x += (-0.65 - head.rotation.x) * faceOn;
    head.rotation.y += (-chest.rotation.y - c.yaw + 0.25 * sin(c.yaw) - head.rotation.y) * faceOn;
    head.position.y += 0.14 * faceOn;
  }
  act(roar > 0.16 ? 'bellow' : flop > 0.177 ? 'shock' : anger > 0.45 ? 'rage' : spin > 0.42 ? 'smug' : 'idle');

  const stretch = 0.548 * spin + 0.4 * coil + 0.573 * roar - 0.318 * inhale;
  // Knuckles to the crowd at rest, straight down the arm for anything thrown.
  const along = max(spin, coil),
    bend = 1.22 * (1 - along),
    tilt = 0.12 + (k === 'spin' ? p * 4 * PI : 0) - 0.2 * roar;
  let length = 0.52 + 0.62 * stretch;
  length += (0.27 + 0.716 * stretch - length) * along;
  for (const { d, shoulder, stem, fist, foot, shut } of limbs) {
    fist.geometry = shut;
    // Easing between two poses can turn the unused axes too, so every pose
    // writes all of them.
    shoulder.rotation.set(
      0,
      -d * (0.102 + 0.061 * sin(t * 4) * d * free + 0.501 * inhale),
      d * (0.066 + 0.104 * sin(t * 5 + d) * free + 0.674 * roar + 0.341 * cheer + 0.068 * shake + 0.245 * anger * (1 - max(spin, coil, roar))),
    );
    stem.scale.x = length;
    fist.rotation.set(tilt, d * (half - bend), 0);
    fist.position.set(d * (length + WRIST * cos(bend)), -sin(tilt) * sin(bend) * WRIST, cos(tilt) * sin(bend) * WRIST);
    fist.scale.setScalar(1 + 0.212 * anger + 0.185 * roar);
    foot.rotation.set(0.503 * m * d * sin(t * 11) + spin * 1.32 + coil + 0.531 * reel * d, 0, d * (0.452 + 0.493 * spin + 0.249 * roar));
    foot.position.set(0.341 * d, -1.349 + 0.31 * spin + 0.132 * m * max(0, d * sin(t * 11)) + 0.284 * inhale, 0);
  }
}
