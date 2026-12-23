// A bully with no say in anything: carried, thrown, or on duty for the Queen.
const LIMP = { think() {}, settle() {}, watch() {} };

export function limp(foe) {
  Object.assign(foe, LIMP, { ghost: true, awake: true });
}

export function rouse(foe) {
  for (const k of Object.keys(LIMP)) delete foe[k];
}
