// Shapes of the tail that are drawn, not rolled up: control points in the body's space, or, with a 1 behind them, in the head's. The last point is where the end really has to be.
import { ROOT } from './model.js';
const [RX, RY, RZ] = ROOT;
// He folds it before his face like two arms: from the root round his left side under the cheek, across the mouth, back again in front across the eyes, the weight at his left cheek.
export const SCARF = [
  [RX, RY, RZ - 0.3],
  [0.8, 0.12, -2.2],
  [1.7, 0.25, -1.5],
  [1.95, 0.55, 0.0],
  [1.9, 0.95, 1.3],
  [1.45, 0.72, 1.75, 1],
  [0.6, 0.86, 1.98, 1],
  [-0.6, 0.92, 1.98, 1],
  [-1.35, 1.04, 2.1, 1],
  [-1.66, 1.28, 2.5, 1],
  [-1.35, 1.54, 2.92, 1],
  [-0.6, 1.72, 3.0, 1],
  [0.5, 1.8, 2.96, 1],
  [1.3, 1.78, 2.72, 1],
  [1.8, 1.74, 2.2, 1],
  [1.95, 1.7, 1.75, 1],
];
// Up behind him and down on the right corner of his hood, like a finger. Its end moves with P.tx..tz.
export const TAP = [
  [RX, RY, RZ - 0.3],
  [-0.05, 0.05, -2.8],
  [-0.4, 1.0, -4.4],
  [-0.9, 3.2, -4.8],
  [-1.3, 5.2, -3.7],
  [-1.45, 6.0, -2.0],
  [-1.4, 5.7, -0.5],
  [-1.3, 4.95, 0.1],
];
// One big hook over his own head.
export const CLAW = [
  [RX, RY, RZ - 0.3],
  [0, 0, -2.8],
  [0.25, 0.9, -4.0],
  [0.5, 3.2, -4.6],
  [0.6, 5.5, -3.7],
  [0.6, 6.9, -1.9],
  [0.5, 7.1, 0.1],
  [0.4, 6.4, 1.6],
  [0.35, 5.5, 2.2],
];
// The same hook drawn back like a bow (P.load): the arch leans away behind him, its end curled in tight.
export const DRAWN = [
  [RX, RY, RZ - 0.3],
  [0, 0, -2.8],
  [0.25, 0.6, -4.6],
  [0.5, 2.6, -6.1],
  [0.6, 5.0, -6.4],
  [0.6, 6.9, -5.3],
  [0.5, 7.2, -3.4],
  [0.4, 5.9, -2.5],
  [0.35, 4.9, -3.4],
];
// Round his right side, up beside the mouth: a hand to whisper behind.
export const HAND = [
  [RX, RY, RZ - 0.3],
  [-0.3, 0.1, -2.6],
  [-1.6, 0.0, -3.3],
  [-2.9, 0.1, -2.0],
  [-3.1, 0.6, 0.2],
  [-2.7, 1.1, 1.9],
  [-2.0, 1.7, 2.6],
  [-1.45, 2.3, 2.6],
];
