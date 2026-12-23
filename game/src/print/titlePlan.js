// Where things go on the title, for a window of this shape. Sizes are design
// units, `u` is how many pixels one of them is. The paper and the live scene
// behind it both read it, or he would not stand in the hole.
const { min } = Math;

export function titlePlan(w, h, rows = 6, inset = { top: 0, left: 0, bottom: 0 }) {
  if (h > w) {
    const u = min(w / 1000, h / 1750);
    const W = w / u;
    const H = h / u;
    const menu = { x: 0, pitch: 96, hot: 184, size: 1.4 };
    menu.y = H - inset.bottom / u - 60 - menu.hot - menu.pitch * (rows - 1);
    const y = 60 + inset.top / u;
    return { u, W, H, tall: true, logo: [(W - 860) / 2, y, 1.06], menu, hole: [W * 0.52, (y + 330 + menu.y) / 2 - 62, min(500, W * 0.47), min(520, (menu.y - y - 200) / 2)], pip: 0.75 };
  }
  const short = h < 560;
  const u = min(w / 1480, h / (short ? 720 : 1000));
  const W = w / u;
  const H = h / u;
  const x = inset.left / u;
  return short
    ? { u, W, H, short, logo: [30 + x, 10, 0.68], menu: { x, y: 306, pitch: 57, hot: 122, size: 0.9 }, hole: [W - 370, H * 0.48, 330, 318], pip: 0.72 }
    : { u, W, H, logo: [32 + x, 58, 1], menu: { x, y: H * 0.505, pitch: 66, hot: 150, size: 1, dent: [22, 34, 40, 24, 36, 28] }, hole: [W - 450, H * 0.48, 430, 425], pip: 0.92 };
}
