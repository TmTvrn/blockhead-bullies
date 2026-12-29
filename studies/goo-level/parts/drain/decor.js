// The drain. Two groups: 'drain' is the deck up there with its warm hole (deck.js), 'pit' the shaft below: one looks into it from outside, through its wall
// (its skin has only an inside), a round sieve for a floor, a moat (shaft.js, toys.js).
// The pit is drawn only while he is in it or falls into it.
import * as T from 'three';
import { inner } from '../../view/shapes/rooms.js';
import { breath } from './breath.js';
import { deckRound } from './deck.js';
import { HOLE, PIT as C } from './places.js';
import { pitShaft } from './shaft.js';
import { lostToys } from './toys.js';

const { sin, cos, min, max, hypot } = Math;
const { x: X, y: Y, z: Z } = HOLE;
const up = 'drain';
const id = 'pit';

export default function (ctx) {
  const G = ctx.L.foes.find((f) => f.id === 'guzzler');
  const bolts = [];
  deckRound(ctx);
  const glow = ctx.light(up, '#ffa43c', 34, [X, Y - 2.2, Z], 9);
  // Warm light that stands in the hole, seen from everywhere: the invitation.
  const warm = beam(HOLE.r, HOLE.r * 1.5, 5.5, '#ffb04a', 0.42);
  warm.position.set(X, Y + 2.7, Z);
  ctx.group(up).add(warm);
  const pours = pitShaft(ctx, bolts);
  lostToys(ctx);
  ctx.still(id, bolts);
  ctx.set(id, 'goo-strings', { at: [C.x - 6.2, C.y + 11, C.z - 10.4], size: 1.3 });
  // Day from far above through the hole.
  const day = beam(HOLE.r * 1.9, HOLE.r, C.top - C.y, '#c9b2ff', 0.16);
  day.position.set(X, (C.top + C.y) / 2, Z);
  ctx.group(id).add(day);
  const lamps = pitLamps(ctx, G);
  const tickBreath = breath(ctx, G);
  const tickRooms = closedRooms(ctx);
  return {
    tick(dt, time) {
      lamps.wake(dt);
      const inside = tickRooms();
      const open = ctx.L.flags.drainOpen;
      lamps.power(inside);
      warm.material.uniforms.t.value = day.material.uniforms.t.value = time;
      warm.visible = !inside;
      warm.material.uniforms.k.value = open ? 0.42 : 0.26 + 0.05 * sin(time * 2.1);
      glow.power = inside ? 0 : open ? 40 : 26 + 5 * sin(time * 2.1);
      if (!inside) return;
      lamps.follow(time);
      for (const s of pours) s.on = !G.beaten;
      tickBreath(time);
    },
  };
}

function beam(r0, r1, h, color, k) {
  const m = new T.Mesh(
    new T.CylinderGeometry(r1, r0, h, 40, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { c: { value: new T.Color(color) }, k: { value: k }, t: { value: 0 } },
      vertexShader:
        'varying vec2 u;varying vec3 n,v;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*m;}',
      fragmentShader:
        'varying vec2 u;varying vec3 n,v;uniform vec3 c;uniform float k,t;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*k*pow(f,1.6)*smoothstep(1.,.0,u.y)*smoothstep(0.,.06,u.y)*(.82+.18*sin(u.x*37.7+t*.6)*sin(u.x*62.8-t*.4)),1.);}',
    }),
  );
  m.renderOrder = 5;
  return m;
}

// Shows the rooms he can see: the pit is closed, from in there nothing of the other parts is drawn, and from outside nothing of the pit.
// => () => is he in the pit, or on his way down?
function closedRooms(ctx) {
  const pit = inner(ctx, id);
  const pipe = inner(ctx, 'drainpipe');
  const deck = inner(ctx, up);
  const pumpHouse = inner(ctx, 'p3');
  const rest = inner(ctx, 'still');
  let isWide = false;
  return () => {
    const h = ctx.L.s.hero;
    const inside = h.y < 42.4 && hypot(h.x - C.x, h.z - C.z) < 16;
    const close = (ctx.close ??= {});
    close.pit = inside && h.y < 35;
    pit.show(inside);
    pipe.show(!close.pit);
    rest.show(!close.pit && !close.pump);
    ctx.reach = close.pit || close.pump ? 0.5 : (ctx.far_ ??= ctx.reach);
    // From now on this runs always, whoever is hidden.
    if (!isWide) for (const n of [up, id, 'bubble']) ctx.groups[n].userData.box.expandByScalar(999);
    isWide = true;
    deck.show(!close.pit && hypot(h.x - X, h.z - Z) < 64);
    pumpHouse.show(!close.pit);
    return inside;
  };
}

// A dark pit with one lamp in it: his. He sleeps: a third of the light. He wakes: half a second and it is all there. He has eaten his lamp: nothing but green and eyes.
function pitLamps(ctx, G) {
  const day = ctx.light(id, '#c7b4ff', 40, [X, C.y + 8, Z], 15);
  const lamp = ctx.light(id, '#ffe2b0', 50, [C.x, C.y + 3, C.z - 5], 16);
  const acid = ctx.light(id, '#9dff2e', 22, [C.x + 7, C.y + 1, C.z - 7], 12);
  const lamps = ctx.lamps.filter((l) => l.id === id);
  const home = lamps.map((l) => l.power);
  const tide = ctx.L.pools.find((p) => p.partId === id);
  const high = tide.y;
  const bulb = new T.Vector3();
  let lit = 0.34;
  const isDark = () => G.phase === 'dark' && !G.dead;
  const isAsleep = () => !G.awake && !G.over;

  // Where his lamp is: in his picture if there is one, else where the rules have it.
  const findBulb = () => {
    const l = G.extra.lamp;
    const me = ctx.crew?.bodyFor?.(G);
    if (me?.joints.lamp) me.joints.lamp.getWorldPosition(bulb);
    else bulb.set(l.x, l.y, l.z);
    if (isDark() && me?.bulb) me.bulb.material.color.multiplyScalar(0.06 + l.on);
  };
  return {
    wake(dt) {
      const goal = isDark() ? 0 : isAsleep() ? 0.34 : 1;
      lit += (goal - lit) * (dt ? min(1, dt * (goal > lit ? 6 : 9)) : 1);
      const mood = ctx.light.moods?.pit;
      if (!mood) return;
      mood.keyK = 0.1 + 0.55 * lit;
      mood.rimK = 0.5 + 1.1 * lit;
      mood.env = 0.05 + 0.2 * lit;
      mood.dens = 0.009;
      const { now } = ctx.light;
      if (ctx.close?.pit && now) for (const n of ['keyK', 'rimK', 'env', 'dens']) now[n] = mood[n];
    },
    power(isOn) {
      lamps.forEach((l, i) => {
        l.power = isOn ? home[i] : 0;
      });
    },
    follow(time) {
      findBulb();
      // In front of the bulb, or his plate is white.
      lamp.at.set(bulb.x + sin(G.yaw) * 4.4, bulb.y + 0.9, bulb.z + cos(G.yaw) * 4.4);
      day.power *= 0.3 + 0.7 * lit;
      const strong = G.dead ? 12 : (isAsleep() ? 13 : 15) * G.extra.lamp.on;
      lamp.power = strong * (1 + 0.04 * sin(time * 13));
      acid.power = (isDark() ? 12 : 22) * max(0, 1 - (high - tide.y) / 3);
    },
  };
}
