// What a mood does to a Hum: ears, arms and a face.

// The right ear, root to tip, in half sizes of the body.
export const EAR = {
  hum: [[0.36, 0.84, 0], [0.55, 1.32, -0.05], [0.98, 1.55, -0.08], [1.36, 1.3, -0.02]],
  curious: [[0.36, 0.84, 0], [0.46, 1.4, 0.05], [0.62, 1.86, 0.22], [0.7, 2.02, 0.62]],
  startled: [[0.36, 0.84, 0], [0.62, 1.42, 0], [0.9, 1.98, 0], [1.2, 2.52, 0]],
  whimper: [[0.36, 0.84, 0], [0.9, 1.12, 0.02], [1.24, 0.55, 0.1], [1.18, -0.12, 0.22]],
  cower: [[0.4, 0.8, 0.1], [0.92, 1.16, 0.56], [0.86, 0.72, 1.06], [0.42, 0.42, 1.16]],
  toss: [[0.36, 0.84, 0], [0.66, 1.38, -0.25], [0.52, 1.9, -0.55], [0.98, 2.35, -0.62]],
  joy: [[0.36, 0.84, 0], [0.52, 1.52, 0], [1.05, 1.98, 0.02], [1.42, 1.62, 0.08]],
  asleep: [[0.36, 0.84, 0], [0.86, 1.12, 0], [1.18, 0.72, 0.05], [1.42, 0.28, 0.12]],
  strain: [[0.36, 0.84, 0], [0.92, 1.18, 0], [1.42, 1.12, 0], [1.86, 0.94, 0]],
};
// Where the hands are: x, y, z and how far the arm is raised.
export const ARM = {
  hum: [0.98, -0.05, 0.35, 0.4], curious: [0.92, -0.02, 0.55, 0.9], startled: [1.12, 0.25, 0.15, 1.3], whimper: [0.62, -0.18, 0.86, 0.6],
  cower: [0.5, 0.02, 1, 1.2], toss: [1.18, 0.35, 0.1, 1.7], joy: [1.08, 0.5, 0.12, 2.2], asleep: [0.96, -0.12, 0.4, 0.2], strain: [1.1, 0.05, 0.2, 1],
};
// Every mood is ears, arms and a face. Most have their own of each.
export const MOOD = {
  sad: ['whimper', 'whimper', 'sad'], smug: ['hum', 'hum', 'smug'], reach: ['startled', 'joy', 'curious'], march: ['whimper', 'strain', 'whimper'],
  ball: ['toss', 'cower', 'toss'], caught: ['strain', 'toss', 'toss'], scared: ['cower', 'cower', 'cower'], squashed: ['strain', 'strain', 'strain'],
  peek: ['curious', 'curious', 'curious'], cheer: ['joy', 'joy', 'joy'], count: ['cower', 'cower', 'hum'],
};
for (const k in EAR) MOOD[k] = [k, k, k];
