// Keeps the game in the browser. A page without storage (a locked frame) simply starts anew.
const KEY = 'slime-lab';
const WORTH_KEEPING = ['check', 'friend', 'secret', 'won', 'beaten', 'gift', 'grate', 'hatch'];

const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
};
const write = (o) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(o));
  } catch {
    /* not here */
  }
};
export const forget = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* not here */
  }
};
// Goes on where he was. Says whether there was something to go on with.
export const resume = (L) => {
  try {
    return L.load(read());
  } catch (e) {
    console.warn(e);
    return false;
  }
};
export const keep = (L) => (L.won ? forget() : write(L.save()));
export const keepOn = (L) => {
  for (const n of WORTH_KEEPING) L.on(n, () => setTimeout(keep, 50, L));
};
// The graphics card has let go (a laptop waking up, a new driver). Everything that was baked on it is gone, so the page is loaded anew as soon as the
// card is back, and goes on at his checkpoint. stop() ends the game and keeps it. If the card does not come by itself, a button asks for it.
export function mindTheCard(canvas, stop) {
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault(); // without this it never comes back
    stop();
    const sheet = document.getElementById('wait'),
      box = sheet.firstElementChild,
      bar = document.getElementById('bar');
    box.firstElementChild.textContent = 'One moment…';
    if (bar) bar.hidden = true;
    Object.assign(sheet.style, { background: '#0c0d16', zIndex: 9 });
    document.body.classList.remove('ready', 'menu');
    setTimeout(() => {
      const button = document.createElement('button');
      button.textContent = 'Load again';
      button.onclick = () => location.reload();
      box.append(button);
      button.focus();
    }, 5000);
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());
}
