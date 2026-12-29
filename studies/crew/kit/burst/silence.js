// Until burst.reset() nothing comes out of a tool that is gone.
//   silence.on()   from now on, may be called again       silence.off()   he has his own fx and live back

/** What comes out of a tool that is gone, or out of a joint that belongs to one. */
function isGone(o, { root, joints }) {
  for (; o; o = o.parent) {
    if (o.userData.off || joints[o.userData.follows]?.userData.off) return true;
    if (o === root) return false;
  }
  return false;
}

/** His numbers for lamps and jets, but 0 where all sockets that read them sit on something that is gone. */
function quietNumbers(rig, live) {
  const lost = (k, i) => {
      const l = rig.sockets.filter((s) => s.live === k && (i === null || (s.i ?? 0) === i));
      return l.length > 0 && l.every((s) => isGone(rig.joints[s.node], rig));
    },
    lists = new Map(); // name -> { v: his list, p: what is read instead }
  const listOf = (k, v) => {
    if (lists.get(k)?.v !== v) {
      const get = (t, i) => (typeof i === 'string' && /^\d+$/.test(i) && lost(k, +i) ? 0 : t[i]);
      lists.set(k, { v, p: new Proxy(v, { get }) });
    }
    return lists.get(k).p;
  };
  return new Proxy(live, {
    get(t, k) {
      const v = t[k];
      if (Array.isArray(v)) return listOf(k, v);
      return typeof v === 'number' && lost(k, null) ? 0 : v;
    },
  });
}

export function makeSilence(rig) {
  let loud = null, // his own fx and live, and what stands in for them
    quiet = null,
    raw = null,
    held = null;
  function on() {
    if (!quiet && rig.fx) {
      loud = rig.fx;
      const emit = (n, o) => (isGone(o?.on, rig) ? undefined : loud.emit(n, o));
      rig.fx = quiet = Object.create(loud, { emit: { value: emit } });
    }
    if (!held && rig.live && rig.sockets?.length) {
      raw = rig.live;
      rig.live = held = quietNumbers(rig, raw);
    }
  }
  function off() {
    if (quiet && rig.fx === quiet) rig.fx = loud;
    if (held && rig.live === held) rig.live = raw;
    loud = quiet = raw = held = null;
  }
  return { on, off };
}
