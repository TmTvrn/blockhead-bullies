// Somebody in a net under a machine. Out of reach while it runs, free the
// moment it does not. A machine is told whom it carries by `hums: [id]`.
export class Freight {
  constructor(ids = []) {
    this.ids = ids;
    this.list = null;
  }

  // `at(i)` is where the i-th net hangs.
  ride(s, yaw, at) {
    this.list ||= s.hums.list.filter((h) => this.ids.includes(h.data.id));
    this.list.forEach((h, i) => {
      if (h.free) return;
      const p = at(i);
      h.hold.off = h.target.dead = true;
      Object.assign(h, { x: p.x, y: p.y, z: p.z });
      Object.assign(h.home, { x: p.x, y: p.y, z: p.z, yaw });
    });
  }

  open(s, yaw) {
    (this.list || []).forEach((h, i) => s.hums.release(h, { yaw: yaw + (i % 2 ? 0.7 : -0.7) }));
  }
}
