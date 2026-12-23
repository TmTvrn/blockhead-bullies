// Somebody in a net under a machine. Out of reach while it runs, free the
// moment it does not. A machine is told whom it carries by `hums: [id]`.
export class Freight {
  constructor(ids = []) {
    this.ids = ids;
    this.list = null;
  }

  // The machine says where its i-th net hangs.
  ride(s, machine) {
    this.list ||= s.hums.list.filter((h) => this.ids.includes(h.data.id));
    this.list.forEach((h, i) => {
      if (h.free) return;
      const { x, y, z, yaw } = machine.net(i);
      h.hold.off = h.target.dead = true;
      Object.assign(h, { x, y, z });
      Object.assign(h.home, { x, y, z, yaw });
    });
  }

  open(s, yaw) {
    (this.list || []).forEach((h, i) => s.hums.release(h, { yaw: yaw + (i % 2 ? 0.7 : -0.7) }));
  }
}
