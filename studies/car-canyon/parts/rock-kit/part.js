// Five single blocks, the building kit for more canyon. Their makers live in ../../kit/rock.js.
import { quarry } from '../../kit/rock.js';
export const info = { id: 'rock-kit', size: [3.6, 1.6, 1.2], triangles: 20000 };
export function make(kit) {
  const q = quarry(kit), pile = new q.Pile();
  q.pillar(pile, q.stand(-1.45, 0, 0, 0.05), { seed: 11 }); q.slab(pile, q.stand(-0.68, 0, 0.05, -0.08), { seed: 23 }); q.wedge(pile, q.stand(0.12, 0, 0, 0.1), { seed: 35 }); q.step(pile, q.stand(0.85, 0, 0.02, -0.06), { seed: 47 }); q.cluster(pile, q.stand(1.5, 0, 0, 0), { seed: 59 });
  q.rubble(pile, q.stand(-1.07, 0, 0.36), { count: 4, spread: 0.12, size: 0.1, seed: 3 }); q.rubble(pile, q.stand(0.5, 0, 0.3), { count: 3, spread: 0.09, size: 0.09, seed: 8 });
  return { parts: pile.take() };
}
