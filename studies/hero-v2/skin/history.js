// His scars, each put there on purpose. Coordinates: rest pose, rig units, in the joint's own space.
import { headScar as onHead, scar } from './scars.js';
// Every mark has a story. The brow took the blow he is known for; the rest is falls, fists and boots.
export const HISTORY = () => [
  onHead('cut', [-15, 52], [-36, 11], 0.019, 1, 1.5, 0.05), // the old scar, down over his right brow to the eye
  onHead('cut', [-27, 52], [-39, 33], 0.0095, 0.85, 1, 0.05), // the second claw of the same blow
  onHead('scrape', [18, 62], [52, 46], 0.12, 0.75, 1, 0.05), // skidded along a wall
  onHead('scrape', [104, 4], [129, 18], 0.085, 0.95, 1, 0), // slid on his side
  onHead('scuff', [140, 38], [166, 52], 0.15, 0.8, 0, 0), // falls on the back of his head
  onHead('scrape', [146, 41], [163, 50], 0.07, 0.6, 0, 0),
  onHead('cut', [-79, -25], [-73, -30], 0.017, 0.9, 0, 0.06), // ear shield, chipped corner
  onHead('scrape', [-6, 70], [5, 66], 0.035, 0.8, 0, 0.05), // someone tried to open him at the crown bolt
  onHead('dent', [58, 44], [59, 45], 0.085, 0.42, 0, 0.05),
  onHead('print', [24, 66], [27, 74], 0.105, 0.9, 0, 0.05), onHead('print', [-62, 26], [-57, 34], 0.10, 0.8, 0, 0.03), onHead('print', [74, -46], [78, -38], 0.10, 0.8, 0, 0),
  // Boots. The right one pushes off, so its toe suffers.
  scar('scuff', 'bootR', [-0.24, 0.22, 0.50], [0.20, 0.22, 0.55], 0.075, 1, [0, 0.21, 0.61]), scar('scrape', 'bootR', [-0.2, 0.25, 0.5], [0.13, 0.25, 0.57], 0.07, 1, [-0.03, 0.25, 0.6]),
  scar('scuff', 'bootL', [-0.12, 0.21, 0.56], [0.2, 0.21, 0.53], 0.05, 0.8, [0.05, 0.2, 0.6]), scar('scrape', 'bootL', [0.36, 0.30, 0.30], [0.40, 0.22, 0.05], 0.05, 1), scar('cut', 'bootR', [-0.1, 0.52, 0.42], [0.09, 0.46, 0.5], 0.012, 0.9),
  scar('scuff', 'bootL', [-0.38, 0.22, -0.05], [-0.38, 0.36, -0.05], 0.09, 0.7), scar('scuff', 'bootR', [0.38, 0.22, -0.05], [0.38, 0.36, -0.05], 0.09, 0.7),
  scar('scuff', 'bootL', [-0.3, 0.07, 0.42], [0.3, 0.07, 0.42], 0.05, 0.6, [0, 0.07, 0.57]), scar('scuff', 'bootR', [-0.3, 0.07, 0.42], [0.3, 0.07, 0.42], 0.06, 0.8, [0, 0.07, 0.57]), scar('scuff', 'bootL', [0.36, 0.06, -0.3], [0.2, 0.06, -0.44], 0.05, 0.7), scar('scuff', 'bootR', [-0.36, 0.06, -0.3], [-0.2, 0.06, -0.44], 0.05, 0.7),
  // Bowl: chips where he sits down hard, one under the left hip screw.
  scar('chip', 'body', [0.40, -0.335, 0.20], [0.43, -0.30, 0.17], 0.036, 1), scar('chip', 'body', [-0.33, -0.165, -0.42], [-0.22, -0.18, -0.48], 0.032, 1), scar('chip', 'body', [0.16, -0.43, 0.24], [0.19, -0.42, 0.25], 0.022, 1),
  scar('scrape', 'body', [-0.42, -0.25, 0.28], [-0.24, -0.36, 0.34], 0.05, 0.8), scar('print', 'body', [0.1, -0.28, 0.47], [0.12, -0.2, 0.5], 0.075, 0.7),
  // Gloves: clean, but these are the ones he hits with. Knuckles on the back (+z), tips below.
  scar('scrape', 'handL', [-0.24, -0.40, 0.19], [-0.10, -0.47, 0.19], 0.06, 0.9), scar('scrape', 'handL', [0.10, -0.38, 0.19], [0.24, -0.44, 0.19], 0.055, 0.8), scar('cut', 'handL', [0.13, -0.16, 0.24], [0.25, -0.27, 0.22], 0.009, 0.9),
  scar('scuff', 'handL', [-0.27, -0.72, -0.03], [-0.16, -0.76, 0.0], 0.05, 0.8), scar('scuff', 'handL', [0.17, -0.74, -0.02], [0.27, -0.75, 0.02], 0.05, 0.7), scar('scrape', 'handL', [-0.62, -0.18, 0.05], [-0.56, -0.3, 0.05], 0.05, 0.8),
  scar('scrape', 'handR', [0.26, -0.38, 0.19], [0.08, -0.48, 0.19], 0.07, 1), scar('scrape', 'handR', [-0.08, -0.40, 0.19], [-0.22, -0.44, 0.19], 0.06, 0.9), scar('cut', 'handR', [0.06, -0.13, 0.26], [-0.1, -0.05, 0.25], 0.010, 1), scar('cut', 'handR', [0.02, -0.18, 0.25], [-0.09, -0.12, 0.25], 0.006, 0.8),
  scar('scuff', 'handR', [0.27, -0.72, -0.03], [0.16, -0.76, 0.0], 0.06, 0.9), scar('scuff', 'handR', [-0.17, -0.74, -0.02], [-0.27, -0.75, 0.02], 0.05, 0.8), scar('scrape', 'handR', [-0.62, -0.22, 0.05], [-0.54, -0.32, 0.05], 0.05, 0.7),
];

