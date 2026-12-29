// The controls on a touch screen: a stick for the left thumb (#stick with #nub in it) and round buttons for the right one.
//   const stick = thumbStick()      stick.x, stick.y   -1 to 1, up is +       thumbButton(id, press, release)
const { max, hypot } = Math,
  byId = (id) => document.getElementById(id),
  ENDS = ['pointerup', 'pointercancel'];
function grab(o, e) {
  e.preventDefault();
  o.setPointerCapture(e.pointerId);
}
export function thumbStick() {
  const stick = { id: null, x: 0, y: 0 },
    pad = byId('stick'),
    nub = byId('nub');
  function tilt(e) {
    const r = pad.getBoundingClientRect(),
      k = r.width / 2;
    let x = (e.clientX - r.left - k) / (k * 0.75),
      y = (e.clientY - r.top - k) / (k * 0.75);
    const l = max(1, hypot(x, y));
    x /= l;
    y /= l;
    stick.x = x;
    stick.y = -y;
    nub.style.transform = `translate(${x * k * 0.55}px,${y * k * 0.55}px)`;
  }
  pad.addEventListener('pointerdown', (e) => {
    grab(pad, e);
    stick.id = e.pointerId;
    tilt(e);
  });
  pad.addEventListener('pointermove', (e) => {
    if (e.pointerId === stick.id) tilt(e);
  });
  for (const end of ENDS)
    pad.addEventListener(end, () => {
      Object.assign(stick, { id: null, x: 0, y: 0 });
      nub.style.transform = '';
    });
  return stick;
}
export function thumbButton(id, press, release) {
  const o = byId(id);
  o.addEventListener('pointerdown', (e) => {
    grab(o, e);
    press();
  });
  for (const end of ENDS) o.addEventListener(end, release);
}
