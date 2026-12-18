import { ease } from '../core/math.js';
import { classic } from '../core/palette.js';

// Big Bellows opens twice, holds its breath and coughs one burning coal.
// Nothing along the arc hurts. The one contact is the marked landing.
export const KILN = { r: 2.04, lock: 0.28, flight: 0.74, inhale: 0.34 };
const { sin, cos, min, max, PI } = Math;

export function coalArc(a, u, out) {
  const { from, aim } = a;
  out.x = from.x * (1 - u) + aim.x * u;
  out.z = from.z * (1 - u) + aim.z * u;
  out.y = 1.31 - 0.94 * u + 9.88 * u * (1 - u) + (a.level || 0);
}

// Accordion cheeks pull out sideways. Keeping the face and the boots on
// separate pivots lets the kiln heave without distorting that square head.
export function buildKiln(part, body, face) {
  const { red, blue, gold, ink } = classic;
  const belly = part(body, ({ shell, drum, box }) => {
    shell([[-0.63, 0.53, 0.46, blue], [-0.41, 0.74, 0.6, blue], [0.412, 0.74, 0.6, red], [0.63, 0.53, 0.46, red]]);
    // The octagonal firebox reads from the front. The same opening
    // breaks into two stepped vents below the head at the back.
    drum(ink, 0, 0, 0.61, 0.684, 0.684, 0.33, 8, PI / 2, 0, PI / 8);
    drum(red, 0, 0, 0.766, 0.598, 0.598, 0.09, 8, PI / 2, 0, PI / 8);
    drum(ink, 0, 0, 0.807, 0.521, 0.521, 0.038, 8, PI / 2, 0, PI / 8);
    for (const s of [-1, 1]) box(ink, 0, 0.145 * s, -0.604, 0.67 + 0.128 * s, 0.147, 0.036);
    box(ink, 0, 0.669, 0, 0.817, 0.214, 0.772);
  });
  const hearth = part(belly, ({ poly }) => {
    poly(red, [-0.339, -0.18, -0.36, 0.167, -0.205, 0.052, 0.015, 0.446, 0.156, 0.085, 0.368, 0.209,
      0.329, -0.177, 0.16, -0.347, -0.15, -0.347]);
    poly(gold, [-0.212, -0.177, -0.058, 0.2, 0.019, -0.026, 0.186, 0.068, 0.204, -0.183,
      0.10, -0.305, -0.093, -0.305], 0.008);
  }, 0, 0, 0.839);
  const head = part(belly, ({ box }) => box(gold, 0, 0, 0, 1.16, 1.16, 1.16));
  const act = face(head, 1.16, undefined, 'kiln');
  const sides = [-1, 1].map((s) => {
    const bellows = part(belly, ({ drum, poly }) => {
      // Sawtooth folds terminate in broad red end plates.
      for (let i = 0; i < 2; i++) {
        drum(ink, 0.118 + i * 0.43, 0, 0, 0.42, 0.67, 0.236, 6, 0, 0, -PI / 2);
        drum(blue, 0.333 + i * 0.43, 0, 0, 0.67, 0.42, 0.194, 6, 0, 0, -PI / 2);
      }
      drum(red, 0.938, 0, 0, 0.682, 0.65, 0.227, 6, 0, 0, -PI / 2);
      // The vent's flame stays visible when the firebox turns away.
      drum(ink, 1.068, 0, 0, 0.527, 0.527, 0.056, 6, 0, 0, -PI / 2);
      poly(gold, [-0.31, -0.148, -0.32, 0.163, -0.178, 0.05, -0.031, 0.399, 0.153, 0.05, 0.315, 0.155,
        0.31, -0.148, 0.143, -0.307, -0.143, -0.307], 0, 0, 1.102, 0, 0, PI / 2);
    }, 0.689 * s, 0, 0);
    bellows.name = 'bellows';
    const boot = part(body, ({ shell }) => {
      shell([[0, 0.35, 0.46, ink, 0.087], [0.116, 0.38, 0.51, ink, 0.087], [0.33, 0.36, 0.462, blue, 0.087],
        [0.44, 0.286, 0.282, blue, -0.088], [0.518, 0.267, 0.253, ink, -0.088], [0.83, 0.217, 0.227, red, -0.088]]);
    });
    return { bellows, boot, s };
  });
  return (t, k, p, m, _w, c) => {
    const wind = k === 'wind';
    const shot = k === 'strike';
    const rest = k === 'recover';
    const breath = wind
      ? 0.52 * ease(p / 0.246) - 0.19 * ease((p - 0.246) / 0.128) + 0.67 * ease((p - 0.374) / 0.38)
      : shot ? 1 - ease(p / 0.119) : 0;
    const squeeze = shot ? ease(p / 0.11) * (1 - ease((p - 0.184) / 0.54)) : 0;
    const heave = shot ? sin(PI * min(1, p / 0.331)) : 0;
    const slump = shot ? ease((p - 0.66) / 0.34) : rest ? 1 - ease((p - 0.24) / 0.558) : 0;
    const stride = m * sin(t * 10.8);
    const idle = k === 'idle' ? sin(t * 4.22) : 0;
    const hold = wind ? ease((p - 0.72) / 0.15) * (1 - ease((p - 0.94) / 0.06)) * sin(74 * t) : 0;
    belly.position.set(
      0.108 * stride + 0.019 * hold,
      1.116 + 0.19 * breath + 0.079 * heave - 0.087 * slump + 0.027 * idle,
      -0.3 * heave + 0.1 * slump,
    );
    belly.rotation.set(-0.123 * breath - 0.37 * heave + 0.143 * slump, 0, 0.093 * stride + 0.028 * hold);
    hearth.scale.setScalar(0.897 + 0.18 * breath + 0.072 * idle - 0.56 * squeeze - 0.46 * slump);
    head.position.set(0, 1.177 + 0.074 * breath + 0.085 * heave - 0.095 * slump, 0.044);
    head.rotation.set(-0.212 + 0.177 * breath - 0.184 * heave, -0.27 * sin(c.yaw), 0.104 * idle - 0.23 * slump);
    act(wind ? (p < 0.33 ? 'inhale' : p < 0.738 ? 'grit' : 'angry')
      : shot ? (p < 0.4 ? 'manic' : 'dazed')
        : rest && p < 0.62 ? 'dazed' : 'idle');
    for (const { bellows, boot, s } of sides) {
      bellows.scale.x = 0.67 + 0.59 * breath + 0.05 * idle - 0.34 * squeeze;
      bellows.rotation.set(0, s < 0 ? PI : 0, 0.23 * breath - 0.19 * squeeze + 0.057 * idle);
      const lift = max(0, m * s * cos(t * 10.8));
      boot.position.set(s * (0.45 + 0.099 * breath), 0.223 * lift, 0.27 * stride * s + 0.051 * s * heave);
      boot.rotation.set(-0.17 * lift, 0.176 * s, 0);
    }
  };
}
