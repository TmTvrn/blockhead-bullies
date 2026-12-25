// Round clear hydraulic lift platform riding up and down on a slime-filled cylinder:
// stepped violet base ring, thick clear cylinder with lilac tie-rods and glowing slime,
// 2-stage telescopic steel piston (collision-free from lowest to highest), and a 1.6 m
// wide thick clear deck with a bold rolled lip.
export const info = { id: 'lift', size: [1.8, 2.0, 1.8], triangles: 10000 };

export function make({ Board, at }) {
  const parts = [];

  // Shared screw helper (steel domed head + dark cross slot)
  const screws = new Board();
  const slots = new Board();
  const addScrew = (bHead, bSlot, x, y, z, r, rotY) => {
    const h = r * 0.46;
    const m = at(x, y, z, 0, rotY, 0);
    bHead.turned([[0, 0], [r, 0], [r, h * 0.45, 1], [r * 0.75, h * 0.88, 0.6], [0, h]], 10, { at: m });
    bSlot.box(0, h + 0.001, 0, r * 0.8, 0.002, r * 0.2, { bevel: 0, at: m });
    bSlot.box(0, h + 0.001, 0, r * 0.2, 0.002, r * 0.8, { bevel: 0, at: m });
  };

  // Key dimensions
  const yCylBot = 0.07;
  const yCylTop = 0.56;
  const rCylOut = 0.55;
  const rCylIn = 0.49;
  const rBase = 0.86; // diameter 1.72 m (fits cleanly inside 1.8 m)

  // 1. VIOLET BASE RING (stepped industrial flange + 8 steel bolts)
  const base = new Board();
  base.turned([
    [0, 0.0],
    [rBase - 0.025, 0.0, 0.6],
    [rBase, 0.02, 1.0],
    [rBase, 0.068, 1.0],
    [rBase - 0.028, 0.094, 0.95],
    [0.64, 0.10, 0.4],
    [0.62, 0.132, 0.85],
    [0.59, 0.144, 0.9],
    [rCylOut + 0.012, 0.146, 0.6],
    [rCylIn - 0.01, 0.146, 0.4],
    [rCylIn - 0.02, 0.035],
    [0, 0.035],
  ], 44);
  parts.push(base.take('violet', 'base-ring'));

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    addScrew(screws, slots, Math.cos(a) * 0.74, 0.098, Math.sin(a) * 0.74, 0.038, a);
  }

  // 2. CLEAR HYDRAULIC CYLINDER WITH REAL WALL THICKNESS
  const cyl = new Board();
  cyl.turned([
    [rCylOut - 0.012, yCylBot],
    [rCylOut, yCylBot + 0.015, 0.5],
    [rCylOut, yCylTop - 0.015, 0.5],
    [rCylOut - 0.012, yCylTop, 0.9],
    [rCylIn + 0.012, yCylTop, 0.9],
    [rCylIn, yCylTop - 0.015, 0.5],
    [rCylIn, yCylBot + 0.015, 0.5],
    [rCylIn + 0.012, yCylBot],
    [rCylOut - 0.012, yCylBot],
  ], 40);
  parts.push(cyl.take('clear', 'cylinder'));

  // 3. FOUR SLIM LILAC EXTERNAL TIE-RODS WITH COLLARS
  const rods = new Board();
  const rodR = rCylOut + 0.045;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const m = at(Math.cos(a) * rodR, 0, Math.sin(a) * rodR);
    rods.turned([
      [0, 0.10],
      [0.034, 0.10],
      [0.034, 0.145, 0.8],
      [0.023, 0.16, 0.6],
      [0.019, 0.17],
      [0.019, 0.475],
      [0.023, 0.485, 0.6],
      [0.034, 0.50, 0.8],
      [0.034, 0.545],
      [0, 0.545],
    ], 12, { at: m });
  }
  parts.push(rods.take('lilac', 'tie-rods'));

  // 4. TOP VIOLET GLAND COLLAR + BLACK RUBBER WIPER SEAL (top at y = 0.61)
  const gland = new Board();
  gland.turned([
    [0.185, 0.495],
    [rCylIn - 0.01, 0.495, 0.4],
    [rCylOut + 0.02, 0.495, 0.7],
    [0.64, 0.51, 0.9],
    [0.655, 0.528, 1.0],
    [0.655, 0.562, 1.0],
    [0.63, 0.582, 0.95],
    [0.41, 0.588, 0.4],
    [0.39, 0.612, 0.85],
    [0.36, 0.622, 0.95],
    [0.215, 0.622, 0.8],
    [0.185, 0.60, 0.5],
    [0.185, 0.495],
  ], 40);
  parts.push(gland.take('violet', 'gland-collar'));

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    addScrew(screws, slots, Math.cos(a) * 0.52, 0.585, Math.sin(a) * 0.52, 0.026, a);
  }
  parts.push(screws.take('steel', 'base-bolts'));
  parts.push(slots.take('dark', 'base-bolt-slots'));

  // Black rubber wiper seal around the piston shaft (top at y = 0.65)
  const wiper = new Board();
  wiper.turned([
    [0.165, 0.595],
    [0.228, 0.595, 0.6],
    [0.232, 0.62, 0.9],
    [0.218, 0.645, 1.0],
    [0.18, 0.652, 0.9],
    [0.165, 0.642, 0.6],
    [0.165, 0.595],
  ], 24);
  parts.push(wiper.take('black', 'wiper-seal'));

  // 5. GLOWING SLIME FILLING THE CLEAR HYDRAULIC CYLINDER (with visible bubbles along the glass window)
  const slime = new Board();
  const rSlime = rCylIn - 0.012;
  const ySlimeTop = 0.455;
  slime.turned([
    [0, 0.04],
    [rSlime, 0.04],
    [rSlime, ySlimeTop - 0.025, 0.4],
    [rSlime - 0.015, ySlimeTop + 0.005, 0.8],
    [rSlime * 0.82, ySlimeTop + 0.02, 0.5],
    [0.20, ySlimeTop + 0.025, 0.4],
    [0, ySlimeTop + 0.025],
  ], 32);
  // Subtle rounded slime bubbles resting along the visible meniscus window
  const addBubble = (bx, by, bz, br) => {
    slime.turned([
      [0, by - br],
      [br * 0.78, by - br * 0.62],
      [br, by],
      [br * 0.78, by + br * 0.62],
      [0, by + br],
    ], 10, { at: at(bx, 0, bz) });
  };
  addBubble(0.29, ySlimeTop + 0.012, 0.28, 0.048);
  addBubble(-0.27, ySlimeTop + 0.010, 0.26, 0.042);
  addBubble(0.16, ySlimeTop + 0.012, -0.34, 0.046);
  addBubble(-0.32, ySlimeTop + 0.008, -0.18, 0.038);
  addBubble(0.38, ySlimeTop + 0.008, -0.05, 0.034);
  parts.push(slime.take('slime', 'cylinder-slime'));

  // 6. MOVING STAGE 1: OUTER TELESCOPIC STEEL PISTON SLEEVE (`piston`)
  // Lowest: y = 0.65 (collar rests cleanly on wiper-seal at 0.65, sleeve bottom at 0.05 > 0)
  // Highest: y = 1.23 (+0.58 m rise; sleeve bottom at 0.63 seated inside wiper-seal/gland!)
  const yPistonLow = 0.65;
  const pistonRise = 0.58;
  const pistonParts = [];
  const pSteel = new Board();
  pSteel.turned([
    [0.112, -0.60],
    [0.162, -0.60, 0.6],
    [0.162, 0.015, 0.7],
    [0.145, 0.03, 0.9],
    [0.112, 0.03, 0.6],
    [0.112, -0.60],
  ], 24);
  pistonParts.push(pSteel.take('steel', 'piston-outer'));

  // Violet + black hydraulic seal collar on top of outer piston sleeve
  const pCollar = new Board();
  pCollar.turned([
    [0.114, 0.0],
    [0.188, 0.0, 0.7],
    [0.20, 0.018, 1.0],
    [0.20, 0.048, 1.0],
    [0.178, 0.064, 0.9],
    [0.114, 0.064, 0.7],
    [0.114, 0.0],
  ], 24);
  pistonParts.push(pCollar.take('violet', 'piston-collar'));

  const pSeal = new Board();
  pSeal.turned([
    [0.114, 0.062],
    [0.156, 0.062, 0.7],
    [0.156, 0.088, 1.0],
    [0.126, 0.096, 0.9],
    [0.114, 0.09, 0.6],
    [0.114, 0.062],
  ], 20);
  pistonParts.push(pSeal.take('black', 'piston-seal'));

  // 7. MOVING STAGE 2: `deck` — INNER STEEL PISTON ROD + VIOLET CRADLE + 1.6 m THICK CLEAR DECK
  // Lowest: y = 0.67 (sits cleanly above piston-seal/gland, rod bottom at 0.03 > 0)
  // Highest: y = 1.87 (+1.20 m rise; rod bottom at 1.23 seated inside piston-collar/seal; deck top = 1.996 m <= 2.0 m!)
  const yDeckLow = 0.67;
  const deckRise = 1.20;
  const deckParts = [];

  const innerRod = new Board();
  innerRod.turned([
    [0, -0.64],
    [0.112, -0.64, 0.6],
    [0.112, -0.02, 0.6],
    [0, -0.02],
  ], 20);
  deckParts.push(innerRod.take('steel', 'piston-inner'));

  // Violet underside mounting hub + flush radial gusset ribs + outer cradle ring
  const underHub = new Board();
  underHub.turned([
    [0, -0.045],
    [0.165, -0.045, 0.7],
    [0.18, -0.028, 1.0],
    [0.18, -0.015, 0.6],
    [0.34, -0.012, 0.8],
    [0.36, 0.002, 1.0],
    [0.36, 0.024, 0.8],
    [0, 0.024],
  ], 28);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const m = at(Math.cos(a) * 0.45, 0.003, Math.sin(a) * 0.45, 0, -a, 0);
    underHub.box(0, 0, 0, 0.34, 0.042, 0.082, { bevel: 0.01, at: m });
  }
  underHub.turned([
    [0.54, -0.018],
    [0.62, -0.018, 0.7],
    [0.635, -0.003, 1.0],
    [0.635, 0.018, 0.9],
    [0.615, 0.024, 0.7],
    [0.54, 0.024, 0.6],
    [0.54, -0.018],
  ], 36);
  deckParts.push(underHub.take('violet', 'deck-hub'));

  // Subtle lilac cushion ring framing the central hub
  const deckGasket = new Board();
  deckGasket.turned([
    [0.34, 0.004],
    [0.388, 0.004, 0.7],
    [0.388, 0.028, 0.9],
    [0.34, 0.028, 0.7],
    [0.34, 0.004],
  ], 28);
  deckParts.push(deckGasket.take('lilac', 'deck-gasket'));

  // Thick clear deck: 1.60 m wide (r = 0.80 m) with a bold rolled lip and flat walkable top!
  const deckGlass = new Board();
  const rDeck = 0.80;
  deckGlass.turned([
    [0, 0.022],
    [rDeck - 0.14, 0.022, 0.3],
    [rDeck - 0.06, 0.014, 0.7],
    [rDeck - 0.018, 0.024, 0.9],
    [rDeck, 0.056, 1.0],
    [rDeck, 0.095, 1.0],
    [rDeck - 0.018, 0.122, 0.95],
    [rDeck - 0.058, 0.128, 0.9],
    [rDeck - 0.105, 0.120, 0.5],
    [0, 0.120],
  ], 44);
  deckParts.push(deckGlass.take('clear', 'deck-glass'));

  // Central steel axle cap + 4 steel cap bolts on the deck hub
  const dScrews = new Board();
  const dSlots = new Board();
  dScrews.turned([
    [0, 0.022],
    [0.088, 0.022, 0.7],
    [0.092, 0.032, 1.0],
    [0.072, 0.042, 0.8],
    [0, 0.044],
  ], 18);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    addScrew(dScrews, dSlots, Math.cos(a) * 0.25, 0.023, Math.sin(a) * 0.25, 0.026, a);
  }
  deckParts.push(dScrews.take('steel', 'deck-bolts'));
  deckParts.push(dSlots.take('dark', 'deck-bolt-slots'));

  // Softly eased rise-wait-sink-wait cycle (period = 8 s):
  // t = 0..1.6s: wait at highest (u = 1)
  // t = 1.6..4.0s: soft cosine sink 1 -> 0
  // t = 4.0..5.6s: wait at lowest (u = 0)
  // t = 5.6..8.0s: soft cosine rise 0 -> 1
  const ease = (p) => 0.5 - 0.5 * Math.cos(Math.PI * p);
  const cycle = (t) => {
    const ph = ((t % 8.0) + 8.0) % 8.0;
    if (ph < 1.6) return 1.0;
    if (ph < 4.0) return 1.0 - ease((ph - 1.6) / 2.4);
    if (ph < 5.6) return 0.0;
    return ease((ph - 5.6) / 2.4);
  };

  return {
    parts,
    moving: [
      { name: 'piston', at: [0, yPistonLow + pistonRise, 0], parts: pistonParts },
      { name: 'deck', at: [0, yDeckLow + deckRise, 0], parts: deckParts },
    ],
    tick(t, nodes) {
      const u = cycle(t);
      nodes.piston.position.y = yPistonLow + pistonRise * u;
      nodes.deck.position.y = yDeckLow + deckRise * u;
    },
  };
}
