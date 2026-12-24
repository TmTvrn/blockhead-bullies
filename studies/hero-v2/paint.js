// Plain paints for the benches, one per kind. The finished maps come from skin/.
import * as T from 'three';
const P = (o) => new T.MeshPhysicalMaterial(o);
export const plain = {
  vinyl: P({ color: '#0d0c10', roughness: 0.36, clearcoat: 0.35, clearcoatRoughness: 0.18 }),
  white: P({ color: '#ece7e6', roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.2 }),
  enamel: P({ color: '#c4125f', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.08 }),
  band: P({ color: '#ece7e6', roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.08 }),
  rubber: P({ color: '#ddd6d2', roughness: 0.7 }),
  steel: P({ color: '#b9b4ae', roughness: 0.26, metalness: 1, anisotropy: 0.6 }),
  chrome: P({ color: '#d2cdc6', roughness: 0.16, metalness: 1 }),
  wire: P({ color: '#a09488', roughness: 0.2, metalness: 1 }),
  socket: P({ color: '#5d0b33', roughness: 0.3, clearcoat: 0.6 }),
  dark: P({ color: '#050406', roughness: 0.8 }),
};
