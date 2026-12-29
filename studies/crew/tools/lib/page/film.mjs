// Runs in the page of film.cjs: plays the clips and pastes the pictures into one, `size` pixels each, `columns` in a row.
export function filmstrips([view, clips, size, columns]) {
  const { REEL, CARD } = CAST;
  const [far, yaw, y, pitch] = view.split(',').map(Number);
  const cells = [];

  function film(clip) {
    const [, name, start, end, rate] = clip.match(/^([^@/]+)(?:@([\d.]+)-([\d.]+))?(?:\/([\d.]+))?$/);
    const steps = REEL[name];
    if (!steps) {
      cells.push({ text: `no ${name} of ${Object.keys(REEL)}` });
      return;
    }
    const afterwards = steps.at(-1)[0] === 'die' ? 1 : 0;
    const total = steps.reduce((sum, step) => sum + step[1], 0) + afterwards;
    const from = +(start || 0);
    const to = Math.min(total - 0.001, +(end || 99));
    Object.assign(go.state, { phase: 'idle', p: 0, move: 0, flash: 0, mode: '', extra: {} });
    go.set({ far: far || (CARD?.size?.[2] ?? 9) * 0.85, yaw, y, pitch, x: 0 });
    go.run(1);
    while (cells.length % columns) cells.push(null);

    let at = 0;
    let age = 0;
    let next = from;
    const enter = () => {
      const [phase, , o = {}] = steps[at];
      Object.assign(go.state, {
        phase,
        p: 0,
        move: o.move ?? 0,
        mode: o.mode ?? '',
        flash: o.hit ?? 0,
        extra: { calm: !!o.calm, from: 0.6, ...o.extra },
      });
    };
    enter();
    for (let k = 0; k < total * 60; k++) {
      if (k) age += 1 / 60;
      if (age >= steps[at][1] - 1e-6 && at < steps.length - 1) {
        age -= steps[at][1];
        at++;
        enter();
      }
      const [phase, seconds, o] = steps[at];
      go.state.p = Math.min(1, age / seconds) * (o?.to ?? 1);
      go.state.flash = Math.max(0, go.state.flash - 7 / 60);
      go.run(k ? 1 / 60 : 1 / 600);
      const t = k / 60;
      if (t < next - 1e-6 || t > to) continue;
      next += 1 / (+rate || 12);
      cells.push({
        picture: takePicture(),
        text: `${t.toFixed(2)} ${phase.slice(0, 4)}${t < from + 0.01 ? ` ${name}` : ''}`,
      });
    }
  }

  function takePicture() {
    go.draw();
    const picture = document.createElement('canvas');
    picture.width = picture.height = size;
    picture.getContext('2d').drawImage(go.renderer.domElement, 0, 0, size, size);
    return picture;
  }

  clips.forEach(film);
  const strip = document.createElement('canvas');
  strip.width = size * columns;
  strip.height = size * Math.ceil(cells.length / columns);
  const ink = strip.getContext('2d');
  ink.fillStyle = '#333';
  ink.fillRect(0, 0, strip.width, strip.height);
  ink.font = 'bold 13px sans-serif';
  cells.forEach((cell, i) => {
    if (!cell) return;
    const x = (i % columns) * size;
    const top = Math.floor(i / columns) * size;
    if (cell.picture) ink.drawImage(cell.picture, x, top);
    ink.strokeRect(x, top, size, size);
    ink.fillStyle = '#fff';
    ink.fillText(cell.text, x + 4, top + 14);
  });
  return strip.toDataURL('image/jpeg', 0.85);
}
