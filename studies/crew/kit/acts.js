// What is meant by `extra.act`? A name nobody knows is said out loud, once per bully and name, and then he does what he always did instead.
//   actOf('boxer', { disarmed, surrender, helps }, extra.act, shadow)     the entry of that name, else the last argument. It never throws
const told = new Set();
export function actOf(who, acts, name, instead) {
  if (typeof name === 'string' && Object.hasOwn(acts, name)) return acts[name];
  const key = who + ' ' + String(name);
  if (!told.has(key)) {
    told.add(key);
    console.warn(`${who}: there is no extra.act '${String(name)}', only ${Object.keys(acts).join(', ')}`);
  }
  return instead;
}
