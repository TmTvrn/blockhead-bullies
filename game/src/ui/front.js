// The title and its menu, in working clothes until the real ones arrive.
export function makeFront(root, { modes, order, best, onStart, onSound }) {
  const box = root.appendChild(document.createElement('div'));
  box.style.cssText = 'position:absolute;inset:auto 0 8% 0;display:flex;gap:10px;justify-content:center;flex-wrap:wrap;z-index:5';
  const buttons = [];
  const add = (text, run) => {
    const b = box.appendChild(document.createElement('button'));
    b.textContent = text;
    b.style.cssText = 'font:800 18px Arial;padding:12px 18px;background:#fff4df;color:#14121f;border:3px solid #14121f';
    b.onclick = run;
    buttons.push(b);
  };
  for (const id of order) add(modes[id].name, () => onStart(id));
  add('Watch', () => onStart('valley', { watch: true }));
  add('Sound', () => onSound());
  return {
    home() {
      box.hidden = false;
      box.style.display = 'flex';
      for (const id of order) best(id);
    },
    leave() {
      box.style.display = 'none';
    },
    // Covers the screen, does the slow thing behind it, and opens again.
    curtain(run) {
      requestAnimationFrame(() => requestAnimationFrame(run));
    },
    muted() {},
    key(e) {
      if (e.code !== 'Enter' && e.code !== 'Space') return false;
      if (!buttons.includes(document.activeElement)) onStart(order[0]);
      return true;
    },
    tick() {},
  };
}
