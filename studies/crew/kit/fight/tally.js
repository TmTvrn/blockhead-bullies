// "Know When to Stop": one incident per bully at most, for ever, whatever became of him. Hand in every record when it changes, or all of them at the end.
export function makeTally(saved) {
  const seen = new Map(saved ?? []),
    count = (f) => [...seen.values()].filter(f).length;
  return {
    note(r) {
      seen.set(r.id, { fate: r.fate, incident: r.incident || !!seen.get(r.id)?.incident });
    },
    get incidents() {
      return count((r) => r.incident);
    },
    get spared() {
      return count((r) => r.fate === 'spared');
    },
    get destroyed() {
      return count((r) => r.fate === 'destroyed');
    },
    get clean() {
      return !count((r) => r.incident);
    },
    toJSON: () => [...seen],
  };
}
