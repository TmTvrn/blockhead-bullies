// His face on its plate, from the kit. Only this file knows how it is made.
import { makeFace } from '../kit/face.js';
export const faceOf = (node, [x, y, z], size) => makeFace('saw', { node, x, y, z, size });
