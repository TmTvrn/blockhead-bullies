export const info = { id: 'bubbles', size: [4, 1.1, 4], triangles: 10000 };

// x, z, radius, signed distance to a neighbour's contact plane, period, offset
const group = [
  [-.39, .08, .55, .511, 5.9, .44], [.28, .08, .258, -.159, 4.2, .32],
  [.04, -2.23, .402, 0, 5.4, .42], [-.92, -1.03, .348, .319, 6.2, .5],
  [-.49, -1.03, .177, -.111, 3.7, .19], [1.17, -1.88, .24, 0, 4.9, .25],
  [-1.69, .08, .224, 0, 4.1, .61], [1.72, -1.05, .152, 0, 3.4, .58],
  [-1.51, -.61, .132, 0, 3.2, .27],
];
const tau = 2 * Math.PI;
export function make({ skin }) {
  const still = [];
  const moving = group.map(([x, z, r, wall], i) => {
    const n = r > .25 ? 40 : r < .16 ? 16 : 24;
    const ring = (u, radius, y) => {
      const a = u * tau, dx = radius * Math.sin(a);
      return [wall ? (wall > 0 ? Math.min(dx, wall) : Math.max(dx, wall)) : dx, y, radius * Math.cos(a)];
    };
    // Give the film a pool-coloured reflection even when shown on its own.
    still.push(skin('slime', 'surface under film', (u, v) => {
      const p = ring(u, r * 1.08 * (1-v), .002 + .014*r*(1-v)**3);
      return [x+p[0], p[1], z+p[2]];
    }, n, 2, true));
    const parts = [
      skin('clear', 'film', (u, v) => {
        const a = v * Math.PI / 2;
        return ring(u, r * Math.cos(a), r * (Math.sin(a) - .05));
      }, n, 10, true),
      skin('slime', 'wicking collar', (u, v) =>
        ring(u, r * (.96 + (.222+.07*Math.cos(u*tau*3+i)+.13*Math.sin(u*tau+i)**8) * (1-v)), r * ((.22 + .061*Math.sin(u*tau*4+i)) * v ** 3 - .007)), n, 5, true)
    ];
    return { name: 'cell' + i, at: [x, 0, z], parts };
  });
  // A small carrier stretched about an anchor inside the dome places the bead.
  const bead = (name, x, y, radius) => skin('slime', name, (u, v) => {
    const a = tau*u, b = Math.PI*(v-.5), w = radius*Math.cos(b);
    return [x+w*Math.sin(a), y+radius*.81*Math.sin(b), w*Math.cos(a)];
  }, 16, 10, true);
  moving.push({ name:'slide', parent:'cell0', at:[-.4,0,.135],
    parts:[bead('dewdrop', .4, .52, .052), bead('trailing pearl', .33, .516, .027)] });
  return { parts: still, moving, tick(t, nodes) {
    const x = .125*Math.sin(t*.89+.65);
    nodes.slide.scale.set(1+x/.4, (Math.sqrt(.55**2-x*x-.135**2)-.018)/.52, 1);
    group.forEach(([, , , , period, offset], i) => {
      const phase = (t / period + offset) % 1;
      const u = Math.min(1, phase / .51, (1-phase) / .28);
      nodes['cell' + i].scale.y = .51 + .53 * u*u*(3-2*u);
    });
  } };
}



