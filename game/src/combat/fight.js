import {
  ARENA,
  BEAT,
  KO,
  clamp01,
  clampSym,
  constrain as constrainBounds,
  dist,
  ease,
  hop,
  mix,
  socket,
  wrapAngle,
} from '../core/math.js';
import { rollDuration, startRoll, tickRoll } from './backbeat.js';
import { GLIDE, RUN, glideStep, launch, recordTravel } from './dash.js';
import { acquire, cancelWindup, equip, recallHands, tickHands, windShot } from './hands.js';
import { KILN } from './kiln.js';
import { FIELD, repel, tug } from './poles.js';
import { SKATE, bankIntoOrbit, planOrbit, skate } from './rotor.js';
import { SCORE, planStars } from './spellguard.js';

export { GLIDE, KO };

// Metres and seconds. The renderer, controls and sound consume this fixed-step simulation.
export const STEP = 1 / 120;
const DASH = 0.84;
export const JUMP = 0.64;
export const MAX_HP = 6;
export const PARRY = 0.62;
export const GUARD = 22 * STEP;
export const RIPOSTE = 1.25;
export const PRISM_MOVE = 18 * STEP;
export const GUARD_BUFFER = 8 * STEP;
// The final four ticks can overlap the next stride, jump or shot.
// Use the same clock as the shell. A catch spends the entire tap.
export const guarding = (h, t) => h.guardAt > h.catchAt && t - h.guardAt < GUARD - 1e-9;
export const PRISM_TIME = 0.32;
export const prismRadius = (age) => 1.88 + 3.22 * (1 - (1 - min(1, age / PRISM_TIME)) ** 2.3);
// The same values drive contacts, floor markings and the animated chest.
export const WHEEL_RADIUS = 1;
export const BLADE_RADIUS = 0.48;
export const BLAST_RADIUS = 1.14;
export const SALVO = { interval: 0.32, flight: 0.74, duration: 1.86 };
export const STAMP = { reach: 2.38, side: 0.74, r: 1.4, beat: 0.34, followWind: 0.72 };
export const CAST = { cross: 0.6, circle: 2.05, beat: 0.28, land: 0.46 };
export const PINCH = { wind: 1.18, clicks: [0.19, 0.44], reach: 2.65, r: 1.36, lock: 0.52, duration: 0.54, beat: 0.38, recover: 1.12 };
export const PARADE = { wind: 1.48, stamps: [0.08, 0.28, 0.48, 0.68], lock: 0.474, duration: 1.72, interval: 0.27, flight: 0.69, r: 1, recover: 1.24 };
export const POP = { r: 3.36, wind: 1.3, recover: 1.18 };
// A jab can land anywhere from the first active frame to full extension.
// The timing diamonds and the actual glove use the same travel and hit window.
export const JAB = { duration: 0.34, reach: 1.42, r: 1.2, start: 0.16, end: 0.48, speed: 5.3, stop: 0.4 };
export const HOOK = { duration: 0.56, reach: 1.07, r: 1.98, start: 0.25, end: 0.74 };
export const RING = { start: 0.1, speed: 8, edge: 0.28 };
export const ringLimit = (f) => (f.city ? 11 : 22);
export const ECHO = { beats: 3, cue: 1, rest: 0.24 };

const CROWN = { sweep: 9, range: 3, hookWind: 0.67, furyWind: 0.63, step: 9 };
export const roster = {
  bonk: ['Pogo Bonk', 20, 0.95, 3.05, 8.8, 1.06, 'Catch the hammer with Prism, then shoot both hands.'],
  kick: ['Dropkick', 18, 0.89, 3.9, 8, 0.96, 'Catch the boots just before impact, then fire an Encore.'],
  saw: ['Saw Dasher', 18, 1.1, 3.4, 18, 1.12, 'Bait a charge into a wall or another bully.'],
  mimic: ['Zipper Mimic', 16, 0.88, 4.1, 4.5, 0.84, 'Dodge the bite. Shoot the open lid.'],
  bomb: ['Bomb Roller', 18, 0.99, 4.75, 3.15, POP.wind, 'Three beats, then POP! Catch it or leave a bully in the circle.'],
  wizard: ['Bell Wizard', 20, 0.93, 2.7, 18, 1.15, 'Jump the ring as it reaches your feet.'],
  rotor: ['Prop Imp', 17, 0.75, 4.1, 8.4, 1.23, 'Step inside the loop. Jump the boots or catch them to ground him.'],
  drill: ['Corkscrew', 20, 1.06, 3.2, 13, 0.98, 'Dodge the rising drills. Hit him while they’re stuck.'],
  wheel: ['Spike Wheel Charger', 18, 1.04, 4.25, 21, 1.16, 'Brakes up! Dodge the charge and its bounce.'],
  bunker: ['Sawblade Bunker', 24, 1.12, 3.4, 8.6, 1.23, 'Slip between the saws. Watch them come back.'],
  vault: ['Rocket Vault', 24, 1.03, 2.9, 23, 1.36, 'Leave the four marks or catch each landing in rhythm.'],
  poles: ['Pole Pals', 22, 1.18, 3.15, FIELD.end, 1.29, 'Red pulls. Blue pushes. Sidestep the arrows or catch the snap.'],
  stepper: ['High Stepper', 22, 0.95, 4, 3.85, 1.17, 'Two stomps! Catch either boot to trip him. Jump the second stomp’s wave.'],
  die: ['Death Roll', 24, 1.02, 2.9, 22, 1.44, 'Read the top face when he lands. Fire bursts in a circle. Ice crosses the room.'],
  pincer: ['Claw Pincer Crawler', 16, 0.93, 3.6, 4.1, PINCH.wind, 'Two clicks. Jump the snap or catch it and fire at the crossed claws.'],
  walker: ['Salvo Walker', 22, 1.2, 3.1, 14, PARADE.wind, 'Four steps, four landings. Step off the line or catch a falling star.'],
  bruiser: ['Vertex Bruiser', 64, 1.1, 4.15, 4.2, 0.96, 'Dodge the hook. Jump the slide. Hit the topple.'],
};
export const rounds = [
  ['Spring loaded', 'bonk'],
  ['Sole mates', 'kick', 'mimic'],
  ['Cutting class', 'wizard', 'saw'],
  ['Road rage', 'wheel'],
  ['Loop the loop', 'rotor'],
  ['Pop quiz', 'bomb', 'kick'],
  ['Under pressure', 'drill', 'saw'],
  ['Dead center', 'bunker'],
  ['Lunch rush', 'bonk', 'mimic', 'kick'],
  ['Four square', 'vault'],
  ['Opposites attract', 'poles'],
  ['Big shoes', 'stepper', 'mimic'],
  ['Cold snap', 'die', 'wheel'],
  ['Snap parade', 'pincer', 'walker'],
  ['After hours', 'wizard', 'drill'],
  ['Last laugh', 'bruiser'],
];
export const advice = [
  roster.bonk[6],
  'Get the boots to kick the Mimic.',
  'Sidestep the saw so it rolls into the green gate.',
  roster.wheel[6],
  roster.rotor[6],
  roster.bomb[6],
  'Stand near the saw until the drills lock on, then move.',
  roster.bunker[6],
  'Dodge between bullies to make them hit each other.',
  roster.vault[6],
  roster.poles[6],
  roster.stepper[6],
  roster.die[6],
  'Step sideways out of the line. Catch the claws on the third click.',
  'Jump the bell wave and leave the drill mark.',
  roster.bruiser[6],
];

const { sin, cos, atan2, min, max, abs, hypot, PI } = Math;

const HERO_COOLDOWNS = ['inv', 'jump', 'dash', 'fist', 'flash', 'counter', 'parry', 'riposte'];
const CROWN_GUARD_PHASES = new Set(['conduct', 'bound', 'wind', 'jab', 'hook', 'spin', 'flat']);
const PLANTED_PHASES = new Set(['wind', 'jab', 'hook', 'spin', 'flat', 'bounce', 'strike']);
const ACTIVE_ATTACK_PHASES = new Set(['wind', 'strike', 'bounce']);
const RECOVERY_TURN_KINDS = new Set(['wheel', 'bunker', 'vault', 'walker', 'rotor']);
const SOLID_BODY_PHASES = new Set(['idle', 'wind', 'bounce', 'recover', 'stun']);
const PLANTED_STRIKE_KINDS = new Set(['vault', 'walker', 'bunker']);
const CONSTRAINED_MODES = new Set(['wheel', 'bunker', 'vault', 'walker', 'pincer', 'stepper']);
const LOW_MODES = new Set(['spin', 'flat']);
const PARRY_LABELS = ['', 'PARRY!', 'DUET!', 'CHORUS!'];
const SPAWN_SPOTS = [[0, -3.6], [-6.3, -3.4], [6.3, -3.4], [-7, 2.9], [7, 2.9], [0, 3.6]];
const MODE_LOCK_TIME = { saw: 0.67, wheel: 0.58, bunker: 0.61, vault: 0.56, pincer: PINCH.lock, walker: PARADE.lock };
const STRIKE_DURATION = {
  pincer: PINCH.duration,
  stepper: 0.6,
  flame: 0.6,
  frost: 0.6,
  jab: JAB.duration,
  hook: HOOK.duration,
  spin: 1.24,
  flat: 1.02,
  bonk: 0.72,
  drill: 1.33,
  kick: 0.59,
  mimic: 0.4,
  saw: 1.28,
  wizard: 0.45,
  gate: 0.45,
  bunker: 1.42,
};
const RECOVER_DURATION = {
  pincer: PINCH.recover,
  walker: PARADE.recover,
  stepper: 1.25,
  flame: 1,
  frost: 1,
  hook: 0.86,
  spin: 1.08,
  flat: 1.23,
  mimic: 0.83,
  bonk: 1.06,
  wizard: 0.78,
  drill: 1.1,
  wheel: 1.50,
  bunker: 1.08,
  vault: 1.2,
};
const PREPARE_CUE = { mimic: 'biteWind', kick: 'bruiserWind', conductor: 'wizardWind', kiln: 'bombWind' };
const RELEASE_CUE = { wizard: 'spell', gate: 'spell', mimic: 'bite', kick: 'hook', bonk: 'jump' };
const IDLE_RETREAT = { wizard: 5.8, rotor: 5.5, saw: 3, bunker: 4, walker: 4.5, vault: 4.7, wheel: 3.5 };
const DEFAULT_SPEED = { saw: 19, spin: 9, flat: 17, mimic: 13, kick: 16 };
const CALM_PATTERN = ['jab', 'spin', 'flat'];
const FURY_PATTERN = ['spin', 'jab', 'flat', 'jab'];

const face = (a, b) => { a.yaw = atan2(b.x - a.x, b.z - a.z); };
const along = (a, d) => ({ x: a.x + sin(a.yaw) * d, z: a.z + cos(a.yaw) * d });
const advance = (a, d) => Object.assign(a, along(a, d));

// The ice lines end flush with this deck. A player across the channel
// is safe even when standing on exactly the same row as the caster.
export function frostDistance(a, b) {
  const z = a.zone;
  if (z && (abs(b.x - z.x) > z.w / 2 || abs(b.z - z.z) > z.d / 2)) return Infinity;
  return min(abs(b.x - a.aim.x), abs(b.z - a.aim.z));
}

const constrain = (a, margin, b = ARENA) => {
  constrainBounds(a, margin, b);
};

const cap = (a) => {
  // Leave space for both of the Bunker's extended arms even near a corner.
  const margin = a.kind === 'bunker' ? 2.36 : a.r;
  constrain(a, margin, a.zone || ARENA);
};

const phase = (a, k, d) => {
  a.phase = k;
  a.duration = d;
  a.p = 0;
};

const cool = (a, key, dt) => {
  a[key] = max(0, a[key] - dt);
};

export const enemy = (kind, x, z, wait) => {
  const [name, hp, r, speed, range, wind] = roster[kind];
  return {
    name, kind, x, z, y: 0, r, speed, range, wind, hp, max: hp,
    yaw: 0, move: 0, travel: 0, phase: 'idle', duration: wait,
    p: 0, cycle: 0, flash: 0, vx: 0, vz: 0, contacts: new Set(),
  };
};

const pattern = (a) => (a.enraged ? FURY_PATTERN : CALM_PATTERN);
const sweeping = (k) => LOW_MODES.has(k);

// Step across Pip's route. Predict from the visible stride and never aim
// through the opposite rail or let a run straight at him flip his yaw.
function cutOff(a, h, d, reach) {
  if (!h.move || h.phase === 'stun') return;
  const u = min(0.9 * d, h.move * reach);
  const spot = { x: h.x + sin(h.moveYaw) * u, z: h.z + cos(h.moveYaw) * u };
  constrain(spot, h.r, ARENA);
  face(a, spot);
}

// Derive the warning and the actual motion from the same locked coordinates.
export function vaultArc({ from, aim, fan }, p, out) {
  // Lava shots peel out to alternate sides, clear of the next tube.
  // All offsets vanish at both endpoints. Only the marked landing hits.
  const arc = hop(p);
  out.x = mix(from.x, aim.x, p) + arc * (fan?.x || 0);
  out.z = mix(from.z, aim.z, p) + arc * (fan?.z || 0);
  out.y = mix(from.y, 0.18, p) + arc * (fan ? fan.height : 1.43);
}

export function railDistance(from, dx, dz, margin, b = ARENA) {
  const tx = abs(dx) < 1e-8 ? Infinity : (b.w / 2 - margin - Math.sign(dx) * (from.x - b.x)) / abs(dx);
  const tz = abs(dz) < 1e-8 ? Infinity : (b.d / 2 - margin - Math.sign(dz) * (from.z - b.z)) / abs(dz);
  return min(tx, tz);
}

function rayEnd(from, dx, dz, margin, b = ARENA, limit = Infinity) {
  const d = max(0, min(railDistance(from, dx, dz, margin, b), limit));
  return { x: from.x + d * dx, z: from.z + d * dz };
}

function planWheel(a) {
  let dx = sin(a.yaw);
  let dz = cos(a.yaw);
  const b = a.zone || ARENA;
  const start = { x: a.x, z: a.z };
  const wall = rayEnd(start, dx, dz, a.r, b);
  // In a corner reflect both axes, avoiding a second run of only a few pixels.
  if (abs(wall.x - b.x) > b.w / 2 - a.r - 0.32) dx = -dx;
  if (abs(wall.z - b.z) > b.d / 2 - a.r - 0.32) dz = -dz;
  a.path = [start, wall, rayEnd(wall, dx, dz, a.r, b)];
  a.leg = 0;
}

function planBlades(a, length) {
  // Sight along alternating hands. The player can step INTO the safe center.
  const u = ease(a.p / 0.18);
  a.yaw += (a.cycle % 2 ? 1 : -1) * Math.asin(min(0.91, 1.82 / max(0.01, length))) * u;
  a.blades = [-1, 1].map((side) => {
    const from = socket(a, side * 1.82, 0.24);
    const to = rayEnd(from, sin(a.yaw), cos(a.yaw), BLADE_RADIUS, a.zone, 9.7);
    return { ...from, from, to, side, returning: false, blocked: false };
  });
}

function planVault(a, h) {
  // Keep the four distinct marks even when the hero is tucked into a corner.
  const center = { x: h.x, z: h.z };
  constrain(center, 1.52, a.zone || ARENA);
  const { x, z } = center;
  a.shots = [0, 1, 2, 3].map((i) => {
    const side = i % 2 ? 1 : -1;
    const upper = i < 2;
    const from = { ...socket(a, 0.39 * side, upper ? 0.66 : 0.91), y: upper ? 2.30 : 1.56 };
    const aim = { x: x + 1.12 * side, z: z + (upper ? -1.12 : 1.12) };
    const fan = a.element === 'lava'
      ? { x: 1.16 * side, z: upper ? -0.67 : 0.67, height: upper ? 3.51 : 2.97 }
      : null;
    return { ...from, from, aim, fan, p: 0, launched: false, landed: false };
  });
}

// Walk a row of impacts through the target. Slide the entire row back
// from a wall so the end of the sequence stays on the landing.
function planParade(a, h) {
  const zone = a.zone || ARENA;
  const origin = { x: h.x, z: h.z };
  constrain(origin, PARADE.r, zone);
  const u = sin(a.yaw);
  const v = cos(a.yaw);
  const back = dist(origin, rayEnd(origin, -u, -v, PARADE.r, zone));
  const ahead = dist(origin, rayEnd(origin, u, v, PARADE.r, zone));
  const gap = min(2.12, (back + ahead) / 3);
  const start = min(ahead - 3 * gap, max(-back, -gap));
  a.shots = PARADE.stamps.map((_, i) => {
    const from = { ...socket(a, i % 2 ? 0.90 : -0.90, 0.82), y: i < 2 ? 2.61 : 2.03 };
    const offset = start + gap * i;
    const aim = { x: origin.x + u * offset, z: origin.z + v * offset };
    const side = i % 2 ? 1.27 : -1.27;
    const fan = a.element === 'lava'
      ? { x: v * side, z: -u * side, height: i < 2 ? 3.59 : 3.12 }
      : null;
    return { ...from, from, aim, fan, p: 0, launched: false, landed: false };
  });
}

export class Fight {
  constructor(emit = () => {}, practice = '', startIndex = 0, pack = 0) {
    this.emit = emit;
    this.practice = practice;
    this.time = 0;
    this.parries = 0;
    this.score = 0;
    this.chain = 0;
    this.bestChain = 0;
    this.chainTime = 0;
    this.bank = 0;
    this.kos = 0;
    this.freeze = 0;
    this.hero = {
      kind: 'hero', counter: 0, chord: 0, side: 0, nextSide: -1, moveYaw: PI,
      x: 0, z: 3, y: 0, r: 0.56, yaw: PI, hp: MAX_HP, max: MAX_HP,
      phase: 'idle', mode: '', duration: 1, p: 0, move: 0, jump: 0, dash: 0,
      inv: 0, fist: 0, flash: 0, vx: 0, vz: 0, parry: 0, guardHeld: false,
      queuedGuard: null, riposte: 0, glide: false, guardAt: -Infinity,
      catchAt: -Infinity, launch: null,
    };
    this.hands = equip(this.hero);
    this.hero.hands = this.hands;
    this.targetFoe = null;
    this.encoreHits = new Set();
    this.spawn(startIndex, pack);
  }

  // Crash Isles ends in a solo duel. The same Bruiser still plays his
  // Arcade pattern in Practice and in the longer city campaign.
  get crownDuel() {
    return this.short && !this.city && this.foes[0]?.kind === 'bruiser' ? this.foes[0] : null;
  }

  get crownGuard() {
    const a = this.crownDuel;
    return !!(a && !a.deflected && CROWN_GUARD_PHASES.has(a.phase));
  }

  // One continuous run. The schedule advances in place and never resets the hero.
  spawn(index, pack) {
    this.index = index;
    this.foes = [];
    this.rings = [];
    this.gate = null;
    this.crownEcho = null;
    this.backbeat = null;
    this.status = 'live';
    this.nextAttack = 0;
    this.entryCount = 0;
    this.chapter(index, pack);
    this.sendNext();
  }

  chapter(index) {
    this.index = index;
    this.pending = this.practice ? [this.practice] : rounds[index].slice(1);
    this.title = this.practice ? roster[this.practice][0] : rounds[index][0];
    this.tip = this.practice ? roster[this.practice][6] : advice[index];
    this.chapterStart = this.time;
    this.arrivalAt = this.time;
    this.notice = this.time + 2.1;
  }

  sendNext() {
    const kind = this.pending.shift();
    const boss = kind === 'bruiser';
    // Keep the incoming silhouette and its landing pad clear of active brawlers.
    const open = this.foes.filter((a) => a.hp).map((a) => (a.phase === 'enter' ? a.landing : a));
    const h = this.hero;
    let best = -Infinity;
    let landing;
    for (const [x, z] of SPAWN_SPOTS) {
      const pt = { x, z };
      const rating = min(dist(pt, h), 7) + min(...open.map((b) => dist(pt, b)), 5)
        - (z > 0 ? 1.15 : 0) - (x === 0 && this.entryCount && !boss ? 0.65 : 0);
      if (rating > best) {
        best = rating;
        landing = pt;
      }
    }
    if (!this.entryCount || this.practice) landing = { x: this.practice ? 0 : -2.5, z: -2.9 };
    const start = { x: landing.x === 0 ? 0 : Math.sign(landing.x) * 9.4, z: landing.x === 0 ? -5.6 : landing.z * 0.72 };
    const a = enemy(kind, start.x, start.z, 0);
    a.landing = landing;
    a.from = start;
    a.enraged = false;
    a.locked = false;
    phase(a, 'enter', boss ? 1.24 : 0.94);
    face(a, h);
    this.foes.push(a);
    this.entryCount++;
    this.event(boss ? 'boss' : 'arrive', landing);
    this.arrivalAt = this.time + 2.65;
  }

  schedule() {
    this.foes = this.foes.filter((a) => a.hp || a.p < 1);
    const live = this.foes.filter((a) => a.hp);
    const last = this.practice || this.index === rounds.length - 1;
    if (!this.pending.length && !last) {
      const boss = this.index === rounds.length - 2;
      const straggler = live.length === 1 && live[0].phase !== 'enter'
        && (live[0].hp <= live[0].max * 0.36 || this.time - this.chapterStart >= 16);
      if (!live.length || (!boss && straggler && this.time >= this.arrivalAt)) {
        this.chapter(this.index + 1);
      }
    }
    if (this.pending.length) {
      const free = !this.foes.some((a) => a.kind === this.pending[0]);
      if (free && live.length < 3 && (this.time >= this.arrivalAt || !live.length)) this.sendNext();
    } else if (last && !this.foes.length) {
      this.status = 'win';
      this.score += this.hero.hp * 250;
      this.event('win', this.hero);
    }
  }

  event(type, a, label = '', power = 1) {
    this.emit({ type, x: a.x, z: a.z, y: a.y || 0, label, power });
  }

  step(input, dt = STEP) {
    if (this.status !== 'live') return;
    if (this.freeze > 0) {
      this.freeze -= dt;
      return;
    }
    this.time += dt;
    this.chainTime -= dt;
    if (this.chainTime <= 0) this.chain = 0;
    this.player(input, dt);
    this.combat(dt);
  }

  combat(dt) {
    if (this.gate) {
      this.gate.life -= dt;
      if (this.gate.life <= 0 || !this.gate.wizard.hp || !this.gate.saw.hp) this.gate = null;
    }
    for (const a of this.foes) if (!a.dormant || !a.hp) this.tick(a, dt);
    if (this.crownEcho?.phase === 'cue') this.countEcho(dt);
    for (const w of this.rings) {
      w.r += dt * RING.speed;
      const h = this.hero;
      if (!w.passed && dist(h, w) <= w.r + RING.edge) {
        w.passed = true;
        const caught = this.threat(w, true);
        if (w.echo) {
          if (caught && this.short?.golden) this.event('harmony', h, '', this.short.golden);
          this.crownEcho = null;
          this.nextAttack = this.time + ECHO.rest;
        }
      }
    }
    this.rings = this.rings.filter((w) => w.r < ringLimit(this));
    if (this.backbeat && tickRoll(this, this.crownDuel)) {
      phase(this.crownDuel, 'stun', 1.23);
    }
    this.pressure(dt);
    acquire(this);
    if (!this.hero.hp) {
      this.status = 'lose';
      this.event('lose', this.hero);
    } else {
      this.schedule();
    }
  }

  // The rescued singers count off a single low wave at the landing point.
  // Use the combat clock so the count, warning and sound pause in hit-stop.
  countEcho(dt) {
    const e = this.crownEcho;
    const age = this.time - e.at + 1e-9;
    if (e.beat < ECHO.beats && age >= (e.beat * ECHO.cue) / ECHO.beats) {
      this.event('echoBell', e, '', ++e.beat);
    }
    if (age < ECHO.cue) return;
    e.phase = 'ring';
    e.at = this.time;
    // The shared ring loop advances this one on the launch step too.
    e.wave = { x: e.x, z: e.z, r: RING.start - dt * RING.speed, echo: true, passed: false };
    this.rings.push(e.wave);
    this.event('echoRing', e);
  }

  updateGuardBuffer(h, input) {
    // Accept a fresh press up to four 60 Hz frames before recharge. Save
    // its direction so releasing the stick cannot turn a dash into a block.
    const blocked = h.phase === 'dash' || h.phase === 'stun';
    if (blocked) {
      h.queuedGuard = null;
    } else if (input.parry && !h.guardHeld && h.parry <= GUARD_BUFFER + 1e-9) {
      const direction = input.guardDirection || input;
      const moving = !!(direction.x || direction.z);
      h.queuedGuard = { moving, angle: moving ? atan2(direction.x, direction.z) : h.yaw };
    }
    h.guardHeld = !!input.parry;
  }

  tryStartAction(h, input, angle, previous) {
    if (h.queuedGuard && !h.parry) {
      // Commit to guard or glide on the press, even on a buffered input.
      h.parry = PARRY;
      h.guardAt = this.time;
      h.glide = h.queuedGuard.moving;
      h.vx = 0;
      h.vz = 0;
      if (h.glide) {
        h.dash = PARRY;
        h.dashYaw = h.queuedGuard.angle;
      }
      h.queuedGuard = null;
      cancelWindup(h, previous);
      phase(h, 'parry', h.glide ? PRISM_MOVE : 0.28);
      this.event('guard', h);
    } else if (input.dash && !h.dash && h.phase !== 'parry' && h.phase !== 'stun') {
      const dir = input.dashDirection;
      h.dashYaw = dir && (dir.x || dir.z) ? atan2(dir.x, dir.z) : angle;
      h.dash = DASH;
      h.inv = max(h.inv, 0.27);
      cancelWindup(h, previous);
      phase(h, 'dash', 0.175);
    }
    if (h.phase !== 'parry') h.glide = false;
  }

  moveHero(h, input, dt, v, angle) {
    const waiting = h.phase === 'parry' || (h.phase === 'deflect' && h.p * h.duration < 0.14);
    if (input.jump && !h.jump && !waiting) {
      h.jump = JUMP;
      this.event('jump', h);
    }
    if (!waiting && h.phase !== 'fire' && h.jump) {
      h.phase = 'jump';
      h.duration = JUMP;
      h.p = 1 - h.jump / JUMP;
    }
    if (!waiting && input.hit && !h.fist) windShot(this);
    h.moveYaw = angle;
    const speed = h.phase === 'parry' && h.p * h.duration < PRISM_MOVE - 1e-9 ? 0 : RUN;
    let sideways = v * sin(angle);
    h.z += v * cos(angle) * speed * dt;
    // The beach spring has to carry Pip 4.60 units from its near edge.
    // Only assist a forward lean. Release or reverse to cancel the carry.
    if (this.compact && this.spring && speed && v && cos(angle) < -0.45) {
      const carry = this.safeZ - 0.97 * RUN * (JUMP - h.jump);
      if (h.z > carry) {
        // If the stick came back to center, never warp to catch up.
        h.z = max(h.z - RUN * dt, carry);
        sideways = clampSym(sideways, 0.4);
      }
    }
    h.x += sideways * speed * dt;
  }

  player(input, dt) {
    const h = this.hero;
    for (const k of HERO_COOLDOWNS) cool(h, k, dt);
    if (!h.riposte && h.mode !== 'encore') h.chord = 0;
    const previous = h.p * h.duration;
    h.p = min(1, h.p + dt / h.duration);
    if (h.p >= 1 - 1e-9 && h.phase !== 'idle') phase(h, 'idle', 1);
    const d = hypot(input.x, input.z);
    const v = min(d, 1);
    const angle = d ? atan2(input.x, input.z) : h.yaw;
    this.updateGuardBuffer(h, input);
    if (!this.targetFoe && d) h.yaw = angle;
    const strideIn = h.move;
    h.move = v;
    this.tryStartAction(h, input, angle, previous);
    const travelling = h.phase === 'dash' || h.glide;
    let landed = false;
    if (travelling) {
      if (!h.p) {
        h.vx = 0;
        h.vz = 0;
        launch(h, this.time, h.duration, this.height || 0, strideIn);
        this.event('dash', h);
      }
      landed = glideStep(h, h.p * h.duration, dt, v, angle);
      if (!this.targetFoe) h.yaw = h.dashYaw;
    } else if (h.phase !== 'stun') {
      this.moveHero(h, input, dt, v, angle);
    }
    this.slide(h, dt);
    // The larger glacier blades need clearance. Keep the flight time and
    // ground travel unchanged, including when firing partway through a jump.
    const apex = this.spring ? 1.68 * 1.66 : this.compact ? 2.53 : 1.68;
    h.y = apex * sin((PI * h.jump) / JUMP);
    this.confine(h);
    if (travelling) {
      recordTravel(h, this.height || 0);
      if (landed && !h.jump && h.launch.braking > 0.45) this.event('skid', h);
    }
    acquire(this);
    tickHands(this, dt, previous);
  }

  confine(h) {
    cap(h);
  }

  slide(a, dt) {
    a.x += a.vx * dt;
    a.z += a.vz * dt;
    const decay = Math.exp(-7 * dt);
    a.vx *= decay;
    a.vz *= decay;
  }

  threat(origin, low) {
    const h = this.hero;
    if (guarding(h, this.time)) {
      this.parries++;
      // A spark races out from the facet facing the incoming hit.
      h.catchAt = this.time;
      h.catchX = h.x;
      h.catchY = h.y;
      h.catchZ = h.z;
      this.pulse = { x: h.x, z: h.z, at: this.time, hit: new Set() };
      h.catchYaw = dist(origin, h) > 0.05 ? atan2(origin.x - h.x, origin.z - h.z) : h.yaw;
      h.fist = 0;
      h.counter = 0;
      h.dash = 0;
      h.parry = 0.12;
      h.glide = false;
      recallHands(h, this.compact);
      h.inv = max(h.inv, 0.24);
      // Leave Shoot up between two catches to bank a stronger pair. A
      // third consecutive catch completes the chord and repairs one heart.
      const held = h.riposte > 0 ? h.chord : 0;
      h.chord = min(3, held + 1);
      if (held === 2 && h.hp < MAX_HP && !this.practice) {
        h.hp++;
        this.event('heal', h);
      }
      h.riposte = RIPOSTE;
      phase(h, 'deflect', 0.24);
      this.freeze = max(this.freeze, 0.075);
      this.event('parry', h, PARRY_LABELS[h.chord], h.chord);
      return true;
    }
    if (h.phase === 'dash' || (low && h.y >= 0.43)) {
      if (!h.counter && !h.riposte) {
        h.counter = 1.65;
        h.dash = min(h.dash, 0.31);
        this.event('perfect', h, 'SLIP!');
      }
    } else {
      this.hurt(origin);
    }
    return false;
  }

  // Keep the front attached to the point of impact. Each victim feels a
  // single impulse when the expanding facets reach it, even if Pip moves.
  pressure(dt) {
    const wave = this.pulse;
    if (wave) {
      const age = this.time - wave.at;
      const r = min(4.6, prismRadius(age));
      for (const a of this.foes) {
        if (!a.hp || a.dormant || a.phase === 'enter' || a.y < -0.35 || wave.hit.has(a)) continue;
        const d = dist(wave, a);
        if (d > r) continue;
        wave.hit.add(a);
        const yaw = d > 0.03 ? atan2(a.x - wave.x, a.z - wave.z) : a.yaw + PI;
        // Launched blades, locked secondary attacks and the Bruiser's
        // combination keep their promised paths. Let the rig sell the hit.
        const braced = a.kind === 'bruiser' || a.phase === 'strike' || a.phase === 'bounce'
          || (a.phase === 'wind' && a.locked);
        // A compressed Pogo spring kicks back harder than a solid body.
        const spring = a.kind === 'bonk' && a.phase === 'stun';
        const strength = braced ? 0 : (3.55 - 0.28 * d) * (a.kind === 'bunker' ? 0.68 : spring ? 1.22 : 1);
        a.kickback = { at: this.time, yaw, strength };
        if (!braced) {
          if (a.phase !== 'stun') phase(a, 'stun', 0.58);
          a.vx = 0;
          a.vz = 0;
        }
        this.event('repulse', a);
      }
      if (age >= 0.19) this.pulse = null;
    }
    for (const a of this.foes) {
      const k = a.kickback;
      if (!k) continue;
      const u = (this.time - k.at) / 0.32;
      if (!a.hp || u >= 1) {
        a.kickback = null;
        continue;
      }
      const falloff = a.kind === 'bonk' ? 6 : 3;
      const step = k.strength * ((1 - u) ** falloff - max(0, 1 - u - dt / 0.32) ** falloff);
      a.x += sin(k.yaw) * step;
      a.z += cos(k.yaw) * step;
      cap(a);
    }
  }

  hurt(a) {
    const h = this.hero;
    if (h.inv || !h.hp) return;
    const early = this.practice && h.phase === 'parry';
    if (!this.practice) h.hp--;
    this.chain = 0;
    h.counter = 0;
    h.riposte = 0;
    h.chord = 0;
    h.inv = 1.04;
    h.flash = 0.15;
    h.jump = 0;
    const dir = atan2(h.x - a.x, h.z - a.z);
    h.vx = sin(dir) * 14;
    h.vz = cos(dir) * 14;
    phase(h, 'stun', 0.21);
    this.freeze = 0.065;
    // The one spare can also carry into the solo Bruiser fight. Spend
    // it before the end-of-step KO check, without restarting the attack.
    if (!h.hp && this.heart === 1) {
      this.heart = 2;
      h.hp = 3;
      h.inv = 1.65;
      this.event('heal', h, 'REBOOT! +3');
    } else {
      this.event('hurt', h, early ? 'TOO EARLY!' : 'OUCH!');
    }
  }

  damage(a, n, source, label, charged = false, travelYaw) {
    if (!a.hp) return;
    a.dormant = false;
    const bank = source !== this.hero;
    if (bank) this.bank++;
    a.hp = max(0, a.hp - n);
    this.chain++;
    this.chainTime = 2.45;
    this.bestChain = max(this.bestChain, this.chain);
    this.score += (n * 100 + (bank ? 300 : 0) + (!a.hp ? 300 : 0)) * min(5, this.chain);
    a.flash = 0.085;
    const dir = atan2(a.x - source.x, a.z - source.z);
    const duet = charged && !bank && n >= 11 && a === this.crownDuel && a.hp > 0;
    if (duet) {
      a.duetAt = this.time;
      a.duetYaw = travelYaw ?? dir;
    }
    const weak = a.phase === 'wind' || a.kind === 'bruiser';
    const push = !a.hp ? 14 : bank ? 17 : duet ? 7.45 : weak ? 2.8 : n >= 5 ? 14 : n >= 2 ? 9 : 5;
    const planted = (a.locked && PLANTED_PHASES.has(a.phase))
      || (a.kind === 'die' && a.mode !== 'kiln' && a.phase === 'wind' && a.p >= CAST.land);
    // A spent hook can give ground. Never move a live glove after lock.
    if (!planted || bank || !a.hp || (duet && a.phase === 'hook' && a.deflected)) {
      a.vx = sin(dir) * push;
      a.vz = cos(dir) * push;
    }
    this.freeze = max(this.freeze, !a.hp ? KO.stop : duet ? 0.083 : n > 1 ? 0.049 : 0.024);
    if (!a.hp) {
      const finale = a.kind === 'bruiser';
      if (finale) this.backbeat = null;
      if (finale && this.crownEcho) {
        // A knockout during the count or wave earns a clean finish.
        if (this.crownEcho.wave) this.crownEcho.wave.passed = true;
        this.crownEcho = null;
      }
      a.deflected = false;
      phase(a, 'die', finale ? KO.boss : KO.regular);
      this.kos++;
      if (this.targetFoe === a) acquire(this);
      this.event('ko', a, bank ? 'BANK K.O.!' : 'K.O.!', finale ? 3 : 2);
      if (!this.practice && this.kos % 3 === 0 && this.hero.hp > 0 && this.hero.hp < MAX_HP) {
        this.hero.hp++;
        this.event('heal', this.hero);
      }
    } else {
      if (bank) phase(a, 'stun', 0.91);
      if (duet) this.emit({ type: 'duetHit', x: a.x, y: a.y, z: a.z, yaw: a.duetYaw, label: '−' + n, power: n });
      else this.event(n > 1 ? 'smash' : 'hit', a, label, n);
    }
    if (this.chain % 5 === 0) this.event('combo', a);
  }

  // One contact per victim per swing. Bullies can hit each other even if the hero dodges.
  contact(a, center, r, low = false, projectile = null) {
    const h = this.hero;
    const contacts = projectile ? projectile.contacts : a.contacts;
    let deflected = false;
    for (const b of [h, ...this.foes]) {
      if (b === a || !b.hp || contacts.has(b) || dist(center, b) > r + b.r) continue;
      if (b.phase === 'enter' || b.y < -0.35 || (b !== h && b.y > (low ? 0.47 : 1.55))) continue;
      contacts.add(b);
      if (b === h) deflected = this.threat(center, low);
      else this.damage(b, 3, a, 'BANK!');
    }
    // Resolve everyone already inside the hit before stopping the attacker.
    if (deflected && projectile) projectile.blocked = true;
    // His fist still follows through and his jab can still chain. The
    // current swing is spent, though, and can no longer hurt Pip.
    else if (deflected && a.kind === 'bruiser') {
      a.deflected = true;
      a.deflectAt = this.time;
    } else if (deflected) {
      if (this.gate?.saw === a) this.gate = null;
      a.vx = 0;
      a.vz = 0;
      phase(a, 'stun', 0.65);
    }
  }

  // Aim follows the player briefly. The final beat locks both shape and direction.
  aim(a) {
    if (CONSTRAINED_MODES.has(a.mode)) cap(a);
    face(a, this.hero);
    const length = dist(a, this.hero);
    if (a.mode === 'conductor') return planStars(a, this.hero, a.zone || ARENA);
    if (a.mode === 'stepper') {
      // The second boot gets a fresh tracking window. Keep the front of
      // the toe inside the court, even when the player hugs the rail.
      const s = a.stamp;
      if (s.second) {
        a.yaw = s.oldYaw + wrapAngle(a.yaw - s.oldYaw) * ease(a.p / 0.34);
      }
      a.aim = socket(a, STAMP.side * s.side, STAMP.reach + (s.second ? 0.54 : 0));
      constrain(a.aim, 1.05, a.zone || ARENA);
      const dx = a.aim.x - a.x;
      const dz = a.aim.z - a.z;
      s.x = dx * cos(a.yaw) - dz * sin(a.yaw);
      s.z = dx * sin(a.yaw) + dz * cos(a.yaw);
      return;
    }
    if (a.kind === 'die') {
      a.aim = { x: this.hero.x, z: this.hero.z };
      if (a.mode === 'kiln') constrain(a.aim, KILN.r + this.hero.r, a.zone || ARENA);
      if (a.zone && a.mode === 'frost') constrain(a.aim, CAST.cross + this.hero.r, a.zone);
      if (a.zone && a.element === 'flame') constrain(a.aim, CAST.circle + this.hero.r, a.zone);
      return;
    }
    if (a.mode === 'rotor') return planOrbit(a, this.hero);
    if (a.mode === 'wheel') return planWheel(a);
    if (a.mode === 'bunker') return planBlades(a, length);
    if (a.mode === 'pincer') {
      a.aim = along(a, PINCH.reach);
      return;
    }
    if (a.mode === 'walker') return planParade(a, this.hero);
    if (a.mode === 'vault') return planVault(a, this.hero);
    if (a.mode === 'poles') return; // The field only needs the facing direction.
    if (a.mode === 'bomb') return;
    if (a === this.crownDuel && sweeping(a.mode)) {
      // Lead only during the dashed windup. After the red lock a stop,
      // reversal, jump or catch can beat the same committed lane.
      const t = clamp01((a.p * a.duration) / (a.duration - a.lockTime));
      cutOff(a, this.hero, length, 7 * t);
    }
    const reach = { bonk: length, drill: length, kick: 9.95, mimic: 3.63, saw: 24.83, jab: 2.13, hook: 1.07, spin: 11.16, flat: 12.14, wizard: 0 };
    a.length = reach[a.mode];
    a.aim = along(a, a.length);
    constrain(a.aim, a.r, a.zone || ARENA);
    if (this.crownEcho?.phase === 'spin') {
      // The spin stops at the first rail, even when aiming diagonally.
      Object.assign(this.crownEcho, rayEnd(a, sin(a.yaw), cos(a.yaw), a.r, a.zone, a.length));
    }
    a.from = { x: a.x, z: a.z };
  }

  lock(a) {
    a.locked = true;
    a.vx = 0;
    a.vz = 0;
    this.event('lock', a);
    if (a.kind !== 'saw' || this.city) return;
    const wizard = this.foes.find((b) => b.kind === 'wizard' && b.hp && b.phase === 'idle');
    if (!wizard || a.cycle++ % 2 !== 0 || dist(a, wizard) < 3.3) return;
    const length = dist(a, this.hero);
    const wallX = (ARENA.w / 2 - a.r - Math.sign(sin(a.yaw)) * a.x) / max(0.001, abs(sin(a.yaw)));
    const wallZ = (ARENA.d / 2 - a.r - Math.sign(cos(a.yaw)) * a.z) / max(0.001, abs(cos(a.yaw)));
    const entrance = along(a, min(length + 0.73, wallX, wallZ));
    const exit = { x: wizard.x > 0 ? 8.75 : -8.75, z: clampSym(wizard.z, ARENA.d / 2 - a.r - 0.05) };
    this.gate = { saw: a, wizard, entrance, exit, life: a.lockTime + 1.15 };
    phase(wizard, 'wind', a.lockTime + 0.3 + min(length, 16) / 19);
    wizard.mode = 'gate';
    wizard.locked = true;
    face(wizard, entrance);
    this.event('wizardWind', wizard);
  }

  prepare(a, follow = false) {
    const sequence = pattern(a);
    a.mode = follow ? 'hook' : a.kind === 'bruiser' ? sequence[a.cycle++ % sequence.length] : a.kind;
    if (a === this.crownDuel && a.enraged && a.mode === 'spin' && a.cycle === 1) {
      this.crownEcho = { phase: 'spin', at: this.time, beat: 0, wave: null };
    }
    if (a.kind === 'bunker' || a.kind === 'rotor') a.cycle++;
    if (a.kind === 'pincer') a.swing = a.cycle++ % 2 ? -1 : 1;
    if (a.kind === 'stepper' && a.element === 'arcane') {
      a.mode = 'conductor';
      a.swing = a.cycle++ % 2 ? -1 : 1;
      a.stars = [{}, {}, {}];
    } else if (a.kind === 'stepper') {
      a.stamp = { side: a.cycle++ % 2 ? -1 : 1, second: false };
    }
    if (a.kind === 'die') a.mode = a.element || (a.cycle++ % 2 ? 'frost' : 'flame');
    a.contacts.clear();
    a.deflected = false;
    a.locked = false;
    const duration = follow && a === this.crownDuel
      ? (a.enraged ? CROWN.furyWind : CROWN.hookWind)
      : (follow ? 0.61 : a.wind + (a.mode === 'flat' ? 0.17 : 0)) * (a.enraged ? 0.85 : 1);
    a.lockTime = follow ? 0.39 : a.enraged ? 0.44 : (MODE_LOCK_TIME[a.mode] ?? 0.54);
    if (a.kind === 'rotor') a.lockTime = SKATE.lock;
    if (a.mode === 'kiln') a.lockTime = KILN.lock;
    phase(a, 'wind', duration);
    this.aim(a);
    if (a.mode === 'bomb') {
      // Commit immediately. The boots always flee toward the open rail.
      a.swing = a.x > 0 ? -1 : 1;
      this.lock(a);
    }
    this.nextAttack = this.time + 0.77;
    this.event(PREPARE_CUE[a.mode] || `${a.kind}Wind`, a);
  }

  release(a) {
    if (a.mode === 'kiln') {
      a.from = along(a, 0.87);
      phase(a, 'strike', KILN.flight);
      this.event('flame', a);
      return;
    }
    if (a.mode === 'conductor') {
      phase(a, 'strike', SCORE.duration);
      return;
    }
    if (a.mode === 'bomb') {
      this.event('pop', a, '', POP.r + this.hero.r);
      this.contact(a, a, POP.r);
      a.mode = 'pop';
      phase(a, a.phase === 'stun' ? 'stun' : 'recover', POP.recover);
      return;
    }
    if (a.mode === 'rotor') {
      phase(a, 'strike', SKATE.lap);
      this.event('rotor', a);
      return;
    }
    if (a.mode === 'poles') {
      phase(a, 'strike', FIELD.duration);
      return;
    }
    if (a.mode === 'wheel') {
      phase(a, 'strike', max(STEP, dist(a.path[a.leg], a.path[a.leg + 1]) / 16));
      this.event('wheel', a);
      return;
    }
    if (a.mode === 'vault' || a.mode === 'walker') {
      phase(a, 'strike', a.mode === 'walker' ? PARADE.duration : SALVO.duration);
      this.volley(a);
      return;
    }
    if (a.mode === 'bunker') for (const b of a.blades) b.contacts = new Set();
    phase(a, a.kind === 'bruiser' ? a.mode : 'strike', STRIKE_DURATION[a.mode]);
    this.event(RELEASE_CUE[a.mode] || a.mode, a);
  }

  recover(a) {
    const e = this.crownEcho;
    if (e?.phase === 'spin') {
      // Plant on the exact marker. Recoil can move the Bruiser afterwards,
      // but the delayed wave still belongs to the spot where he fell.
      a.x = e.x;
      a.z = e.z;
      a.echoAt = this.time;
      e.phase = 'cue';
      e.at = this.time;
      phase(a, 'recover', ECHO.cue + ECHO.rest);
    } else {
      phase(a, 'recover', (RECOVER_DURATION[a.mode] || 0.94) * (a.enraged ? 0.82 : 1));
    }
    a.deflected = false;
    a.y = 0;
    a.contacts.clear();
  }

  roll(a) {
    const start = a.path[a.leg];
    const end = a.path[a.leg + 1];
    const x = mix(start.x, end.x, a.p);
    const z = mix(start.z, end.z, a.p);
    a.travel += hypot(x - a.x, z - a.z);
    a.x = x;
    a.z = z;
    this.contact(a, a, WHEEL_RADIUS);
    if (a.phase !== 'strike' || a.p < 1) return;
    if (a.leg === 0) {
      a.leg = 1;
      a.contacts.clear();
      a.arrivalYaw = a.yaw;
      const next = a.path[2];
      a.turn = wrapAngle(atan2(next.x - a.x, next.z - a.z) - a.yaw);
      phase(a, 'bounce', 0.46);
      this.event('bounce', a);
    } else {
      this.event('wall', a, '', 1.2);
    }
  }

  recall(a, last) {
    const p = a.p;
    if (last < 0.55 && p >= 0.55) this.event('return', a);
    for (const b of a.blades) {
      if (b.blocked) continue;
      // A dash gets you through one pass. Only a parry removes the return.
      if (!b.returning && p >= 0.55) b.contacts.clear();
      b.returning = p >= 0.55;
      const u = min(1, min(p, 1 - p) / 0.45);
      b.x = mix(b.from.x, b.to.x, u);
      b.z = mix(b.from.z, b.to.z, u);
      this.contact(a, b, BLADE_RADIUS, false, b);
    }
    if (p === 1) this.event('catch', a);
  }

  volley(a) {
    const schedule = a.kind === 'walker' ? PARADE : SALVO;
    const radius = a.kind === 'walker' ? PARADE.r : BLAST_RADIUS;
    const time = a.p * a.duration;
    for (let i = 0; i < 4; i++) {
      const shot = a.shots[i];
      const age = time - i * schedule.interval;
      if (age < 0 || shot.landed) continue;
      if (!shot.launched) {
        shot.launched = true;
        this.event('launch', shot.from);
      }
      shot.p = min(1, age / schedule.flight);
      vaultArc(shot, shot.p, shot);
      if (shot.p === 1) {
        shot.landed = true;
        this.event('blast', shot.aim, '', radius + this.hero.r);
        // Only a landing deals damage. No collisions along the airborne arc.
        shot.contacts = new Set();
        this.contact(a, shot.aim, radius, false, shot);
      }
    }
  }

  tickRotorSpin(a, dt) {
    // Integrate the propeller spin, so it visibly spools up and stalls
    // without skipping an angle on the first frame of a catch.
    const spin = a.phase === 'wind'
      ? 7 + 11 * a.p
      : a.phase === 'strike'
        ? 18
        : a.phase === 'recover' || a.phase === 'stun'
          ? 2 + 5 * a.p
          : 7;
    a.travel += spin * dt;
    if (a.phase === 'idle') a.y = min(0.56, a.y + dt * 2.5);
  }

  tickEnter(a, last) {
    const u = min(a.p / 0.78, 1);
    a.x = mix(a.from.x, a.landing.x, u);
    a.z = mix(a.from.z, a.landing.z, u);
    a.y = sin(u * PI) * (a.kind === 'bruiser' ? 2.55 : 1.93);
    if (last < 0.78 && a.p >= 0.78) this.event('land', a, '', a.kind === 'bruiser' ? 1.6 : 0.55);
    if (a.p >= 1) phase(a, 'idle', 0.37);
  }

  tickRoar(a, last) {
    const h = this.hero;
    // A hop to center gives the player space before the shockwave.
    const u = min(1, a.p / 0.43);
    const blend = ease(u);
    a.x = a.from.x * (1 - blend);
    a.z = a.from.z * (1 - blend) - 1.1 * blend;
    a.y = 1.33 * sin(u * PI);
    const target = atan2(h.x - a.x, h.z - a.z);
    a.yaw = a.from.yaw * (1 - blend) + target * max(0, (a.p - 0.78) / 0.22);
    if (last < 0.67 && a.p >= 0.67) {
      this.rings.push({ x: a.x, z: a.z, r: RING.start, passed: false });
      this.event('spell', a);
    }
    if (a.p === 1) {
      if (a === this.crownDuel) {
        // Push off the downbeat and land on the open wing. This gives
        // the first Fury spin a runway even when Pip hugged the center.
        a.from = { x: a.x, z: a.z, yaw: a.yaw };
        a.landing = { x: h.x < 0 ? 6.3 : -6.3, z: clampSym(0.43 * h.z, 1.85) };
        a.contacts.clear();
        a.locked = false;
        a.deflected = false;
        phase(a, 'bound', BEAT);
        this.event('jump', a);
      } else {
        phase(a, 'idle', 0.12);
      }
    }
  }

  tickBound(a, last) {
    const h = this.hero;
    const u = min(1, a.p / 0.84);
    const drift = ease(u);
    a.x = mix(a.from.x, a.landing.x, drift);
    a.z = mix(a.from.z, a.landing.z, drift);
    a.y = 6.4 * u * (1 - u);
    const facing = atan2(h.x - a.landing.x, h.z - a.landing.z);
    a.yaw = a.from.yaw * (1 - drift) + facing * ease((a.p - 0.55) / 0.45);
    a.vx = 0;
    a.vz = 0;
    if (last < 0.84 && a.p >= 0.84) this.event('land', a, '', 0.72);
    if (a.p === 1) this.prepare(a);
  }

  tickIdle(a, dt) {
    const h = this.hero;
    face(a, h);
    const d = dist(a, h);
    // Get inside the first punch's reach before committing. A stationary
    // stream of shots used to hold him outside the whole combination.
    let range = a.range;
    if (a === this.crownDuel) {
      const sequence = pattern(a);
      range = sweeping(sequence[a.cycle % sequence.length]) ? CROWN.sweep : CROWN.range;
      if (d > CROWN.range + 0.1) cutOff(a, h, d, 3.5);
    }
    const retreat = d < (a.element === 'arcane' ? 5.8 : (IDLE_RETREAT[a.kind] ?? 1.36));
    if (d > range * 0.83 || retreat) {
      const step = (retreat ? -1 : 1) * a.speed * dt;
      advance(a, step);
      a.move = 1;
      if (a.kind === 'wheel') a.travel += step;
    }
    for (const b of this.foes) {
      if (a === b || !b.hp || b.phase === 'enter') continue;
      const sep = dist(a, b);
      if (sep < 2.75 && sep > 0 && b.y > -0.35) {
        a.x += (dt * (a.x - b.x) * 3) / sep;
        a.z += (dt * (a.z - b.z) * 3) / sep;
      }
    }
    cap(a);
    let active = 0;
    for (const b of this.foes) {
      if (b.hp && ACTIVE_ATTACK_PHASES.has(b.phase)) active++;
    }
    if (a.p === 1 && d <= range && !this.crownEcho && this.time >= this.nextAttack && active < 2) {
      this.prepare(a);
    }
  }

  tickWind(a, dt, last) {
    const h = this.hero;
    if (a.mode === 'bomb') {
      if (last < 1 / 3 && a.p >= 1 / 3) this.event('swell', a);
      if (last < 2 / 3 && a.p >= 2 / 3) this.event('scramble', a);
    }
    if (a.mode === 'kiln' && last < KILN.inhale && a.p >= KILN.inhale) this.event('swell', a);
    if (a.kind === 'die' && a.mode !== 'kiln' && last < CAST.land && a.p >= CAST.land) {
      // Reveal the spell only after the physical die reaches the floor.
      a.vx = 0;
      a.vz = 0;
      this.event(a.mode === 'frost' ? 'iceClack' : 'fireClack', a);
    }
    if (a.mode === 'pincer') {
      for (const beat of PINCH.clicks) if (last < beat && a.p >= beat) this.event('snip', a);
      if (!a.locked) {
        const shift = a.swing * dt * 2.3 * sin(PI * min(1, (a.p * a.duration) / (a.duration - PINCH.lock)));
        a.x += cos(a.yaw) * shift;
        a.z -= sin(a.yaw) * shift;
      }
    }
    if (a.mode === 'walker') {
      for (const beat of PARADE.stamps) if (last < beat && a.p >= beat) this.event('plant', a);
    }
    if (!a.locked) {
      // Step into the hook before planting. Even if the jab drove Pip
      // back, the second catch is within reach. Once locked, never track.
      if (a.mode === 'hook' && a === this.crownDuel) {
        const d = dist(a, h) - CROWN.range;
        if (d > 0) {
          const u = min(1, (a.p * a.duration) / (a.duration - a.lockTime));
          a.move = sin(PI * u);
          face(a, h);
          advance(a, min(d, CROWN.step * dt * a.move));
        }
      }
      this.aim(a);
      if ((1 - a.p) * a.duration <= a.lockTime) this.lock(a);
    }
    if (a.mode === 'rotor') {
      a.y = 0.56 + 0.36 * sin(a.p * PI) - 0.56 * max(0, (a.p - 0.81) / 0.19) ** 2;
      if (a.locked) bankIntoOrbit(a);
    }
    if (a.mode === 'poles' && a.locked) {
      tug(a, h, dt);
      this.confine(h);
    }
    if (a.p >= 1) this.release(a);
  }

  tickBounce(a) {
    // Swivel on the compressed tyre before releasing the brakes again.
    a.yaw = a.arrivalYaw + a.turn * ease((a.p - 0.1) / 0.58);
    if (a.p >= 1) this.release(a);
  }

  tickRecover(a, dt) {
    const h = this.hero;
    if (RECOVERY_TURN_KINDS.has(a.kind) && a.p > 0.27) {
      a.yaw += clampSym(wrapAngle(atan2(h.x - a.x, h.z - a.z) - a.yaw), dt * 5.7);
    }
    a.y *= 0.8;
    if (a.p >= 1 && a.kind === 'stepper') a.stamp = null;
    if (a.p >= 1 && a.mode === 'pop') a.mode = 'bomb';
    // Finish the full hook opening before the one piano break. A
    // perfect player can finish him here, even before the organ starts.
    if (a.p >= 1 && a === this.crownDuel && a.enraged && a.phase === 'recover' && a.mode === 'hook' && a.cycle === 2) {
      a.vx = 0;
      a.vz = 0;
      a.locked = false;
      a.mode = 'conduct';
      phase(a, 'conduct', rollDuration);
      startRoll(this, a);
      return true;
    }
    if (a.p >= 1) phase(a, 'idle', a.kind === 'wizard' ? 0.87 : a.enraged ? 0.09 : a.kind === 'bruiser' ? 0.18 : 0.38);
    return false;
  }

  tickDefaultStrike(a, dt) {
    const h = this.hero;
    const p = a.p;
    const speed = DEFAULT_SPEED[a.mode];
    if (a.mode === 'flat' && (p < 0.15 || p >= 0.85)) return;
    if (a.mode === 'mimic' && p > 0.6) return;
    advance(a, speed * dt);
    const g = this.gate;
    if (g && g.saw === a && !g.used && dist(a, g.entrance) < 0.42) {
      g.used = true;
      g.life = 0.32;
      Object.assign(a, g.exit);
      face(a, g.wizard);
      this.event('spell', a);
    }
    const low = LOW_MODES.has(a.mode);
    this.contact(a, along(a, low ? 0 : 0.51), low ? 1.65 : 1.02, low);
    if (a.phase === 'stun') return;
    if (g && g.saw === a && !g.used && a.contacts.has(h) && h.phase === 'stun') {
      this.gate = null;
      this.recover(a);
    }
    const b = a.zone || ARENA;
    if (abs(a.x - b.x) > b.w / 2 - a.r || abs(a.z - b.z) > b.d / 2 - a.r) {
      this.event('wall', a, '', 0.74);
      if (a.mode !== 'flat') this.recover(a);
      else a.p = max(a.p, 0.86);
    }
  }

  tickStrike(a, dt, last) {
    const h = this.hero;
    const p = a.p;
    switch (a.mode) {
      case 'rotor': skate(this, a); break;
      case 'pincer':
        if (last < PINCH.beat && p >= PINCH.beat) {
          this.event('pinch', a.aim, '', PINCH.r + h.r);
          this.contact(a, a.aim, PINCH.r, true);
        }
        break;
      case 'conductor':
        for (let i = 0; i < SCORE.beats.length; i++) {
          const beat = SCORE.beats[i];
          if (last * a.duration < beat && p * a.duration >= beat) {
            const star = a.stars[i];
            this.event('spell', star);
            // A single linked spell. Catching any note silences the rest.
            this.contact(a, star, SCORE.r);
            if (a.phase === 'stun') {
              a.duration = 1.25;
              break;
            }
          }
        }
        break;
      case 'stepper':
        if (last < STAMP.beat && p >= STAMP.beat) {
          const s = a.stamp;
          this.event(s.second ? 'stamp' : 'heel', a.aim, '', STAMP.r + h.r);
          this.contact(a, a.aim, STAMP.r, true);
          if (a.phase === 'stun') {
            s.tripped = true;
            a.duration = 1.25;
            this.event('trip', a);
          } else if (s.second) {
            this.rings.push({ ...a.aim, r: RING.start, passed: a.contacts.has(h) });
          }
        }
        if (a.phase === 'strike' && !a.stamp.second && p >= 0.57) {
          // First weight transfer is harmless once the foot is down.
          // A fresh contact set lets the other foot hit a new victim.
          a.stamp = { side: -a.stamp.side, second: true, oldYaw: a.yaw, previous: a.stamp };
          a.contacts.clear();
          a.locked = false;
          a.lockTime = 0.43;
          phase(a, 'wind', STAMP.followWind);
          this.aim(a);
          this.event('stepAgain', a);
        }
        break;
      case 'kiln':
        if (p >= 1) {
          this.event('blast', a.aim, '', KILN.r + h.r);
          this.contact(a, a.aim, KILN.r);
        }
        break;
      case 'flame':
      case 'frost':
        if (last < CAST.beat && p >= CAST.beat) {
          const w = a.aim;
          if (a.mode === 'flame') {
            this.event('blast', w, '', CAST.circle + h.r);
            this.contact(a, w, CAST.circle);
          } else {
            // Nearest point on each axis. The shared contact set prevents
            // two hits at the intersection, even with several victims.
            this.event('ice', w);
            for (const b of [h, ...this.foes]) {
              if (b === a || !b.hp || b.phase === 'enter' || b.y < -0.35 || (b.y > 1.55 && b !== h)) continue;
              if (a.zone && b !== h && b.zone !== a.zone) continue;
              if (frostDistance(a, b) > CAST.cross + b.r) continue;
              a.contacts.add(b);
              if (b === h) {
                if (this.threat(w, false)) phase(a, 'stun', 0.65);
              } else {
                this.damage(b, 3, a, 'BANK!');
              }
            }
          }
        }
        break;
      case 'wheel': this.roll(a); break;
      case 'bunker': this.recall(a, last); break;
      case 'walker':
      case 'vault': this.volley(a); break;
      case 'poles':
        if (last < FIELD.snap && p >= FIELD.snap && repel(this, a)) phase(a, 'stun', 1.28);
        break;
      case 'gate':
      case 'wizard':
        if (a.mode === 'wizard' && last < 0.23 && p >= 0.23) {
          this.rings.push({ x: a.x, z: a.z, r: RING.start, passed: false });
        }
        break;
      case 'drill': {
        // Bite the floor, tunnel beneath the locked line, then burst up at its end.
        const u = clamp01((p - 0.18) / 0.51);
        a.x = mix(a.from.x, a.aim.x, u);
        a.z = mix(a.from.z, a.aim.z, u);
        a.y = p < 0.18
          ? (-2.7 * p) / 0.18
          : p < 0.69
            ? -2.7
            : p < 0.78
              ? -2.7 + (3.87 * (p - 0.69)) / 0.09
              : 1.17 * sin((PI * (1 - p)) / 0.44);
        if (last < 0.755 && p >= 0.755) {
          this.event('erupt', a.aim, '', 1.42);
          this.contact(a, a.aim, 1.68);
        }
        break;
      }
      case 'bonk': {
        const f = min(1, p / 0.61);
        const t = 1 - (1 - f) ** 2;
        a.x = mix(a.from.x, a.aim.x - sin(a.yaw) * 1.18, t);
        a.z = mix(a.from.z, a.aim.z - cos(a.yaw) * 1.18, t);
        a.y = sin(f * PI) * 2.35;
        if (last < 0.61 && p >= 0.61) {
          this.event('bonk', a.aim, '', 1.35);
          this.contact(a, a.aim, 1.98, true);
        }
        break;
      }
      case 'jab':
        if (p < JAB.stop) advance(a, JAB.speed * dt);
        if (p > JAB.start && p < JAB.end) this.contact(a, along(a, JAB.reach), JAB.r);
        if (p >= 1) {
          this.prepare(a, true);
          return true;
        }
        break;
      case 'hook':
        if (p > HOOK.start && p < HOOK.end) this.contact(a, along(a, HOOK.reach), HOOK.r);
        break;
      default:
        this.tickDefaultStrike(a, dt);
    }
    if (a.p >= 1) this.recover(a);
    return false;
  }

  separateHero(a, dt) {
    const h = this.hero;
    const planted = a.phase === 'strike' && PLANTED_STRIKE_KINDS.has(a.kind);
    if (
      !a.hp || h.phase === 'dash' || h.glide || h.y >= 0.64 || a.y >= 0.5
      || (!planted && !SOLID_BODY_PHASES.has(a.phase))
    ) return;
    const d = dist(a, h);
    const gap = a.r + h.r + 0.19;
    if (d < gap) {
      const dir = atan2(h.x - a.x, h.z - a.z);
      const shift = min(gap - d, dt * 8.5);
      h.x += sin(dir) * shift;
      h.z += cos(dir) * shift;
      this.confine(h);
    }
  }

  tick(a, dt) {
    if (a.kind === 'rotor') this.tickRotorSpin(a, dt);
    a.flash = max(0, a.flash - dt);
    a.move = 0;
    const last = a.p;
    a.p = min(1, a.p + dt / a.duration);
    this.slide(a, dt);
    if (a.phase === 'die') {
      a.y *= 0.92;
      cap(a);
      return;
    }
    if (a.phase === 'enter') {
      this.tickEnter(a, last);
      return;
    }
    if (a.kind === 'bruiser' && !a.enraged && a.hp <= a.max / 2 && (a.phase === 'idle' || a.phase === 'recover')) {
      a.enraged = true;
      a.cycle = 0;
      a.from = { x: a.x, z: a.z, yaw: a.yaw };
      a.vx = 0;
      a.vz = 0;
      phase(a, 'roar', 1.25);
      this.event('roar', a, '', 1.8);
      return;
    }
    if (a.phase === 'roar') {
      this.tickRoar(a, last);
      return;
    }
    if (a.phase === 'bound') {
      this.tickBound(a, last);
      return;
    }
    if (a.phase === 'conduct') {
      if (!this.backbeat) phase(a, 'recover', 0.87);
      return;
    }
    if (a.phase === 'idle') {
      this.tickIdle(a, dt);
    } else if (a.phase === 'wind') {
      this.tickWind(a, dt, last);
    } else if (a.phase === 'bounce') {
      this.tickBounce(a);
    } else if (a.phase === 'recover' || a.phase === 'stun') {
      if (this.tickRecover(a, dt)) return;
    } else if (this.tickStrike(a, dt, last)) {
      return;
    }
    cap(a);
    this.separateHero(a, dt);
  }
}
