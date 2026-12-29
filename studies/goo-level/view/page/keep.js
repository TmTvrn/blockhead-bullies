// Keeps the game in the browser. A page without storage (a locked frame) simply starts anew.
const KEY = 'slime-lab';
const WORTH_KEEPING = ['check', 'friend', 'secret', 'won', 'guzzler', 'press', 'squeezer'];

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
export const keepOn = (L) => {
  const put = () => (L.won ? forget() : write(L.save()));
  for (const n of WORTH_KEEPING) L.on(n, () => setTimeout(put, 50));
};
