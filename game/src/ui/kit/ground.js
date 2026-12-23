// Whole pages of old paper.
import { lay } from '../../print/texture.js';

// Tooth and folds over everything that is on the page so far.
export function age(x, W, H, { fold = 0.34, ...lie }) {
  lay(x, 'tooth', 'overlay', 0.5, W, H);
  lay(x, 'folds', 'hard-light', fold, W, H, lie);
}
