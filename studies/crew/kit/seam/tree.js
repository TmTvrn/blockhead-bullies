// What hangs on what, in the words of makeSeam(): 'body>thigh*>shin*', where * stands for L and for R.

/** -> a function that gives the entries in order, those that carry before those that hang, with `up`, `deep` and `leaf` set. A part that is lost or hidden is skipped: what hung on it hangs on the next one. */
export function treeOf({ joints }, { byJoint, list }, tree, spin) {
  const chains = tree
      .split(/\s+/)
      .filter(Boolean)
      .flatMap((c) => (c.includes('*') ? [c.replaceAll('*', 'L'), c.replaceAll('*', 'R')] : [c]))
      .map((c) => c.split('>')),
    first = joints[chains[0]?.[0]] ?? null,
    spins = new Set(spin.split(/\s+/).map((n) => joints[n])),
    over = new Map(); // joint -> the one it is said to hang on
  for (const c of chains)
    c.forEach((n, i) => {
      if (!joints[n]) throw new Error(`seam: no joint "${n}"`);
      if (i) over.set(joints[n], joints[c[i - 1]]);
    });
  over.set(first, null);
  const upOf = (j) => {
    const u = over.has(j) ? over.get(j) : j.parent;
    return byJoint.has(u) && u !== joints.all ? byJoint.get(u) : null;
  };
  return () => {
    const order = new Set();
    const put = (e) => {
      if (order.has(e)) return;
      let u = upOf(e.j);
      while (u && !u.on) u = upOf(u.j);
      if (u) put(u);
      e.up = u;
      e.deep = u ? u.deep + 1 : 0;
      e.leaf = spins.has(e.j) || !!u;
      if (u && !spins.has(u.j)) u.leaf = false;
      order.add(e);
    };
    if (first && byJoint.get(first).on) put(byJoint.get(first));
    for (const e of list) if (e.on) put(e);
    return [...order];
  };
}
