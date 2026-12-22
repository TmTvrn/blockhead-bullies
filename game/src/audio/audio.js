import { ALL_ISLAND_MASK, KO } from '../core/math.js';
import { stageOrder } from '../core/palette.js';
import { clampUnit, hz, sampler } from './sampler.js';
import { choir, groove, islandPart } from './score.js';
import { valleyScore } from './valleyScore.js';
import { valleyEffect } from './valleyFx.js';

export { choir };

const SHOTS = new Set(['shoot', 'returnHand', 'clink']);
const SHORT_EFFECTS = new Set([
  'dash', 'skid', 'guard', 'parry', 'wheel', 'bunker', 'catch', 'launch', 'blast',
]);
const PUNCH_RATE_NAMES = new Set(['hit', 'jab', 'hook', 'land', 'smash']);
const NO_DUCK_NAMES = new Set([
  'land', 'arrive', 'dash', 'skid', 'jump', 'jab', 'guard', 'launch', 'blast',
]);
const STRONG_DUCK_NAMES = new Set([
  'smash', 'duetHit', 'ko', 'bossKO', 'clear', 'win', 'goldWin', 'lose',
  'go', 'boss', 'roar', 'lock', 'perfect', 'parry', 'encore', 'rescue',
]);
const PARRY_RATES = [1, 1, 1.189, 1.498];
const RELAY_SEMITONES = [0, 0, 3, 5, 7, 10];
const ECHO_SEMITONES = [0, 3, 7];
const LAUNCH_RATES = [1, 1.189, 1.335, 1.122];
const PUNCH_RATES = [1, 1.048, 0.956, 1.024, 0.979];
const SMASH_FREQS = [831, 469, 1229, 365, 1100, 625];
const MIN_GAP = {
  lock: 0.134,
  land: 0.093,
  arrive: 0.21,
  combo: 0.24,
  perfect: 0.21,
  guard: 0.13,
  parry: 0.075,
  returnHand: 0.11,
  clink: 0.16,
};
const MAX_ACTIVE_VOICES = 32;

// Valley cues live apart from play(): several names (jump, catch, win...) exist
// in both, and each must keep its own sound.
const CUE_GAP = { step: 0.09, skid: 0.12, slingPull: 0.12, tug: 0.15, flap: 0.09, marble: 0.045, ko: 0.08, wave: 0.12, rope: 0.12, crowd: 0.7 };
const CUE_PRIORITY = new Set([
  'catch', 'clap', 'hurt', 'fall', 'dead', 'checkpoint', 'crown', 'win', 'slingGo', 'achoo', 'ah', 'lock', 'bossKO', 'crowd',
]);
const CUE_DUCK = new Set(['catch', 'slam', 'boom', 'ko', 'bossKO']);
const CUE_FANFARE = { win: 3.6, crown: 1.6 };
// Repeated knocks move a little in pitch; anything musical stays in tune.
const CUE_WOBBLES = new Set([
  'step', 'land', 'skid', 'punch', 'hit', 'clink', 'mittBack', 'clap', 'cube', 'flap', 'crate', 'swap', 'throw',
  'strike', 'slam', 'thudSlam', 'doorBash', 'ko', 'fistBack', 'rope', 'revive',
]);
const WOBBLE = [1, 1.045, 0.962, 1.022, 0.981];
const PENTATONIC = [0, 2, 4, 7, 9];
const CATCH_STEPS = [0, 0, 2, 4, 7];

const VALLEY_FIRST = [
  'jump', 'land:soft', 'step', 'marble', 'punch', 'hit', 'clap', 'catch', 'handup', 'bounce:1', 'mittBack', 'hurt',
];

// The streak climbs two octaves of the scale, then circles in the upper one.
function marbleRate(streak) {
  let step = Math.max(0, Math.round(streak) - 1);
  if (step > 9) step = 5 + ((step - 10) % 5);
  return 2 ** ((12 * Math.floor(step / 5) + PENTATONIC[step % 5]) / 12);
}

// The variants of a cue that are chosen by the event's numbers.
function cueVariant(type, power) {
  if (type === 'land') return power >= 9 ? ':hard' : ':soft';
  if (type === 'slingPull') return `:${Math.round(Math.min(1, Math.max(0, power || 0)) * 3)}`;
  const top = { bounce: 3, ah: 3, fuse: 3 }[type];
  if (top) return `:${Math.min(top, Math.max(1, Math.round(power || 1)))}`;
  if (type === 'bossPhase') return power >= 3 ? ':3' : ':2';
  return '';
}

const nowMs = () => (
  globalThis.performance?.now ? globalThis.performance.now() : Date.now()
);

function disconnectLoopNodes(loop) {
  if (!loop || loop.cleaned) return;
  loop.cleaned = true;
  for (const src of loop.sources) {
    src.onended = null;
    src.disconnect?.();
  }
  loop.lead?.disconnect?.();
  loop.boss?.disconnect?.();
  if (loop.layers) {
    for (const node of Object.values(loop.layers)) node.disconnect?.();
  }
  if (loop.islandParts) {
    for (const node of loop.islandParts) node.disconnect?.();
  }
  loop.gain?.disconnect?.();
}

function effect(ctx, name) {
  const short = SHOTS.has(name) || SHORT_EFFECTS.has(name);
  const { sound, note: n, noise, thump, duration } = sampler(ctx, short ? 0.36 : 1.65);

  function melody(notes, step, voice = 'bell', span = 0.22, gain = 0.27) {
    notes.forEach((m, i) => {
      if (!m) return;
      const f = hz(m);
      n(i * step, span, f, f, gain, voice, 3);
      n(i * step + 0.104, span, f, f, gain * 0.16, voice, 4);
    });
  }

  function blow(f, a, t = 0) {
    thump(t, f, a);
    noise(t, 0.132, 2730, 420, 0.42 * a);
  }

  function rush(d, a, t = 0) {
    noise(t, d, 3900, 350, a, 2.3, d * 0.22);
    n(t, d, 492, 93, a * 0.44, 'sine', 2, d * 0.13);
  }

  switch (name) {
    case 'start': melody([55, 62, 65, 69, 74], 0.064, 'brass', 0.34); break;
    case 'go':
      thump(0, 96, 0.5);
      melody([62, 74], 0.06, 'reed', 0.42, 0.38);
      n(0.06, 0.34, 435, 440, 0.16, 'brass');
      break;
    case 'select': melody([76, 81], 0.045, 'bell', 0.116, 0.19); break;
    case 'pause': melody([74, 69], 0.089, 'reed', 0.163, 0.21); break;
    case 'lock':
      // A single mechanical double-click. Leave the rest of the dodge window quiet.
      thump(0, 510, 0.28, 0.047);
      thump(0.069, 804, 0.31, 0.065);
      n(0.069, 0.125, 1175, 1175, 0.195, 'reed', 4);
      break;
    case 'arrive':
      noise(0, 0.247, 510, 2860, 0.123, 0.52, 0.116);
      n(0, 0.207, 693, 226, 0.159, 'pluck', 0.93, 0.031);
      break;
    case 'land':
      thump(0, 86, 0.39, 0.181);
      noise(0.011, 0.122, 1750, 396, 0.156);
      thump(0.052, 155, 0.165, 0.083);
      break;
    case 'boss':
      for (const [t, m, d] of [[0, 38, 0.194], [0.173, 41, 0.164], [0.345, 38, 0.59]]) {
        thump(t, 73, 0.399, 0.26);
        n(t, d, hz(m + 11), hz(m + 12), 0.244, 'brass', 2);
        n(t, d, hz(m + 18), hz(m + 19), 0.148, 'brass', 2);
      }
      break;
    case 'roar':
      // Two detuned voices rise together then fall into a growl.
      for (const r of [1, 1.046]) {
        n(0, 0.144, 81 * r, 206 * r, 0.182, 'motor', 0.28, 0.035);
        n(0.136, 0.48, 208 * r, 59 * r, 0.184, 'motor', 1.67);
      }
      noise(0.068, 0.536, 1610, 244, 0.154, 2, 0.084);
      break;
    case 'perfect':
      noise(0, 0.111, 760, 4630, 0.144, 2);
      n(0, 0.063, 518, 880, 0.182, 'sine', 0.61);
      n(0.052, 0.299, 880, 880, 0.239, 'bell', 4);
      break;
    case 'heal': melody([65, 69, 74], 0.087, 'bell', 0.394, 0.215); break;
    case 'dash':
      // A boot tap under a rising rush of air. The lower pitch glides
      // down under Prism's three bells as the sprint takes over.
      thump(0, 98, 0.151, 0.067);
      noise(0.002, 0.192, 3860, 480, 0.234, 1.64, 0.04);
      n(0.005, 0.154, 416, 91, 0.151, 'sine', 1.4, 0.036);
      n(0.147, 0.056, 337, hz(62), 0.089, 'pluck', 2.8, 0.003);
      break;
    case 'skid':
      // The heel seats a moment after the sole catches the floor.
      noise(0, 0.082, 2680, 440, 0.124, 3.1, 0.005);
      thump(0.014, 119, 0.121, 0.069);
      break;
    case 'jump':
      n(0, 0.205, 228, 745, 0.272, 'pluck', 1.88);
      noise(0, 0.083, 930, 3100, 0.1);
      break;
    // Short, pitched spring, then a quieter snap when the hand docks.
    case 'shoot':
      thump(0, 164, 0.254, 0.083);
      n(0, 0.106, 623, 146, 0.234, 'pluck', 2.1);
      noise(0.002, 0.143, 2140, 550, 0.118);
      break;
    case 'returnHand':
      n(0, 0.04, 225, 611, 0.091, 'pluck');
      thump(0.017, 236, 0.087, 0.053);
      break;
    case 'clink':
      n(0, 0.096, 1080, 913, 0.107, 'bell');
      n(0.025, 0.09, 567, 358, 0.094, 'reed');
      break;
    case 'keyLift':
      // Let the organ breathe in before the whole keyboard sweeps out.
      melody([50, 57, 62, 65], 0.104, 'reed', 0.39, 0.21);
      noise(0.029, 0.46, 315, 1130, 0.134, 1.25, 0.19);
      break;
    case 'keyRush':
      thump(0, 118, 0.33);
      for (const pitch of [38, 45, 50]) n(0, 0.64, hz(pitch), hz(pitch), 0.14, 'brass', 3.1);
      noise(0.004, 0.55, 3520, 213, 0.226);
      break;
    case 'keyReturn':
      melody([74, 77, 81, 86], 0.036, 'bell', 0.42, 0.2);
      break;
    case 'curtain':
    case 'triangle': {
      // One D, with slightly detuned metal overtones and a hard contact.
      // The same note closes the concert after the crown comes off.
      const hit = name === 'curtain' ? 0.54 : 0;
      thump(hit, 182, 0.13, 0.06);
      noise(hit, 0.048, 5250, 2350, 0.147);
      for (const [ratio, gain, sustain] of [[1, 0.32, 1.49], [2.012, 0.174, 1.31], [2.739, 0.097, 0.81], [4.36, 0.054, 0.59]]) {
        const f = hz(86) * ratio;
        n(hit + 0.003, Math.min(sustain, 1.64 - hit), f, f, gain, 'sine', 3.6, 0.001);
      }
      break;
    }
    case 'relayLand':
      thump(0, 136, 0.145, 0.11);
      n(0.014, 0.48, hz(69), hz(69), 0.28, 'bell', 3);
      break;
    case 'goldNote':
      melody([0, 0, 0, 0, 0, 74, 81, 86], 0.092, 'bell', 0.53, 0.182);
      break;
    case 'goldBell':
    case 'echoBell':
      if (name === 'goldBell') n(0.012, 0.39, hz(86), hz(86), 0.18, 'bell', 2.2, 0.007);
      thump(0, 137, 0.19, 0.11);
      n(0.004, 0.42, hz(74), hz(74), 0.34, 'bell', 2.6, 0.003);
      n(0.007, 0.28, hz(62), hz(62), 0.16, 'reed', 2.4, 0.011);
      break;
    case 'echoRing':
      thump(0, 78, 0.52, 0.26);
      n(0.004, 0.48, hz(86), hz(74), 0.35, 'bell', 3);
      rush(0.37, 0.39, 0.012);
      break;
    case 'relayPulse':
      n(0, 0.61, hz(74), hz(74), 0.26, 'bell', 2);
      n(0.007, 0.48, hz(81), hz(81), 0.15, 'bell', 3);
      break;
    case 'relayDrop':
      n(0, 0.31, 291, 68, 0.23, 'reed', 1.8);
      break;
    case 'bombWind':
    case 'swell':
    case 'scramble': {
      const pitch = hz(name === 'bombWind' ? 62 : name === 'swell' ? 69 : 74);
      n(0, 0.232, pitch * 0.56, pitch, 0.311, 'pluck', 1.68, 0.025);
      thump(0.044, pitch, 0.18, 0.11);
      if (name === 'scramble') {
        for (let i = 0; i < 6; i++) thump(0.065 * i, 229 + 41 * i, 0.18, 0.06);
      }
      break;
    }
    case 'pop':
      blow(83, 0.53);
      n(0.017, 0.265, 600, 99, 0.288, 'pluck', 1.7);
      melody([86, 81, 74], 0.042, 'bell', 0.21, 0.18);
      break;
    case 'polesWind':
      // The two heads disagree on the pitch, then tune to the same note.
      n(0, 0.24, 196, 390, 0.197, 'reed');
      n(0.21, 0.28, 391, 146, 0.169, 'brass');
      for (const pitch of [108, 145]) n(0.47, 0.73, pitch, 622, 0.111, 'motor', 0.45, 0.55);
      break;
    case 'snap':
      thump(0, 92, 0.455, 0.21);
      noise(0, 0.087, 5480, 478, 0.33);
      n(0.021, 0.245, 1007, 164, 0.222, 'reed', 2);
      break;
    case 'rescue':
      melody([74, 77, 81, 84, 86], 0.092, 'bell', 0.65, 0.29);
      melody([62, 0, 65, 69, 74], 0.092, 'reed', 0.49, 0.12);
      break;
    case 'pincerWind': n(0, 0.19, 220, 570, 0.16, 'pluck', 1.7); break;
    case 'snip':
      noise(0, 0.058, 6610, 1700, 0.19);
      n(0.016, 0.091, 1456, 433, 0.225, 'pluck', 2.4);
      break;
    case 'pincer': rush(0.18, 0.31); break;
    case 'pinch':
      blow(114, 0.52);
      noise(0, 0.11, 6770, 770, 0.26);
      n(0.016, 0.172, 820, 126, 0.18, 'reed', 2.1);
      break;
    case 'walkerWind': n(0, 0.57, 73, 218, 0.174, 'brass', 1.4); break;
    case 'plant':
      thump(0, 99, 0.39, 0.145);
      n(0.024, 0.137, 213, 149, 0.139, 'brass', 1.7);
      break;
    case 'stepperWind':
      for (const t of [0, 0.16, 0.32]) thump(t, 118 + 320 * t, 0.24);
      n(0.34, 0.31, 148, 496, 0.177, 'pluck', 1.6);
      break;
    case 'stepAgain':
      thump(0, 183, 0.22);
      n(0.034, 0.24, 247, 684, 0.204, 'pluck', 1.6);
      break;
    case 'heel': blow(124, 0.58); thump(0.051, 142, 0.23, 0.17); break;
    case 'stepper': rush(0.18, 0.34); break;
    case 'stamp': blow(79, 0.65); thump(0.045, 83, 0.34, 0.27); break;
    case 'trip':
      n(0.087, 0.22, 579, 138, 0.22, 'reed', 1.7);
      thump(0.324, 107, 0.35, 0.17);
      break;
    case 'dieWind':
      for (const t of [0, 0.12, 0.24, 0.36]) thump(t, 206, 0.2, 0.06);
      n(0.39, 0.26, hz(81), hz(74), 0.21, 'bell');
      break;
    case 'iceClack':
    case 'fireClack':
      thump(0, 123, 0.47, 0.12);
      thump(0.041, 314, 0.33, 0.061);
      if (name === 'iceClack') melody([86, 93], 0.067, 'bell', 0.28, 0.17);
      else n(0.048, 0.23, 141, 79, 0.22, 'brass');
      break;
    case 'frost': melody([81, 84, 88], 0.042, 'bell', 0.215); break;
    case 'flame': rush(0.15, 0.47); break;
    case 'ice': noise(0, 0.32, 6310, 932, 0.41); thump(0.038, 115, 0.37); break;
    case 'guard':
      thump(0, 214, 0.195, 0.054);
      // Three facets click into tune as the field blooms. Keep the much
      // brighter bell attack and the octave above it for a successful catch.
      noise(0, 0.107, 1210, 6310, 0.094, 1.1);
      for (const [i, m] of [69, 74, 81].entries()) {
        const pitch = hz(m);
        n(0.019 * i, 0.125, pitch * 0.82, pitch, 0.139, 'bell', 2, 0.0008);
      }
      break;
    case 'parry':
      // A sharp metal strike, then a high D as the 75 ms freeze releases.
      thump(0, 169, 0.341, 0.081);
      noise(0, 0.047, 6800, 1760, 0.279, 4, 0.0004);
      n(0, 0.266, hz(74), hz(74), 0.343, 'bell', 3.2, 0.0006);
      n(0.002, 0.156, 1574, 1568, 0.146, 'bell', 4, 0.0007);
      n(0.075, 0.251, hz(86), hz(86), 0.195, 'bell', 4);
      break;
    case 'repulse':
      // A low, short aftershock under the pitched catch.
      thump(0, 112, 0.29, 0.14);
      noise(0.016, 0.16, 3250, 260, 0.21, 1.3);
      n(0.04, 0.161, 178, 55, 0.21, 'motor');
      break;
    case 'encore':
      thump(0, 102, 0.48, 0.196);
      melody([62, 69, 74, 81], 0.027, 'brass', 0.3, 0.17);
      for (const r of [1, 1.035]) n(0, 0.09, 98 * r, 294 * r, 0.152, 'motor', 0.82, 0.023);
      rush(0.091, 0.419, 0.038);
      break;
    case 'hit': blow(138, 0.58); break;
    case 'duetHit':
      // Left hand, right hand, then the struck organ answers the octave.
      blow(87, 0.68);
      blow(110, 0.56, 0.043);
      thump(0.048, 69, 0.61, 0.31);
      noise(0.042, 0.137, 5470, 700, 0.38);
      melody([62, 69, 74], 0.049, 'brass', 0.34, 0.31);
      melody([81, 86], 0.087, 'bell', 0.39, 0.185);
      break;
    case 'smash':
      blow(78, 0.76);
      noise(0.013, 0.31, 4400, 310, 0.39);
      thump(0.042, 81, 0.45, 0.275);
      for (let i = 0; i < SMASH_FREQS.length; i++) {
        const f = SMASH_FREQS[i];
        n(0.074 + i * 0.047, 0.126, f, f * 0.9, 0.132 - i * 0.014, 'bell', 5);
      }
      break;
    case 'hurt':
      blow(112, 0.44);
      n(0.009, 0.276, 359, 103, 0.345, 'brass');
      break;
    case 'ko':
    case 'bossKO': {
      // The punch lands during hitstop, then a spring releases, metal
      // tumbles and the last loose block strikes a note on the floor.
      const big = name === 'bossKO';
      const span = big ? KO.boss : KO.regular;
      const split = KO.stop + span * KO.split;
      const land = KO.stop + span * KO.land;
      blow(big ? 62 : 81, 0.55);
      n(0.038, split - 0.034, big ? 86 : 149, big ? 363 : 590, 0.244, 'pluck', 1.13);
      if (big) n(0.069, split - 0.035, 54, 198, 0.24, 'motor', 0.91);
      thump(split, big ? 78 : 154, 0.46, 0.164);
      noise(split, 0.142, 6380, 1130, 0.234);
      for (const [i, pitch] of [81, 72, 69, 65].entries()) {
        const t = split + (land - split) * (0.14 + 0.194 * i);
        n(t, 0.131, hz(pitch), hz(pitch - 1), 0.136, 'bell', 4);
      }
      thump(land, big ? 68 : 132, 0.42, 0.138);
      n(land + 0.02, 0.17, hz(74), hz(74), 0.227, 'bell');
      if (big) {
        for (const [i, pitch] of [65, 69, 74, 81].entries()) {
          n(land + 0.041 + i * 0.058, 0.294, hz(pitch), hz(pitch), 0.168, 'brass');
        }
      }
      break;
    }
    case 'combo': melody([74, 77, 81], 0.051, 'bell', 0.258, 0.237); break;
    case 'bonkWind':
      n(0, 0.29, 138, 402, 0.213, 'pluck', 0.3, 0.045);
      thump(0.29, 405, 0.25, 0.06);
      break;
    case 'bonk':
      blow(125, 0.5);
      n(0, 0.218, 595, 365, 0.37, 'bell', 5);
      break;
    case 'drillWind':
      for (const t of [0, 0.24]) {
        n(t, 0.32, 98, 490, 0.17, 'motor', 0.44, 0.035);
        thump(t + 0.26, 102, 0.38, 0.09);
      }
      break;
    case 'drill':
      for (let i = 0; i < 12; i++) thump(0.076 * i, 74 + 11 * i, 0.15 + i * 0.012, 0.1);
      noise(0.12, 0.81, 1700, 225, 0.18, 0.85, 0.27);
      break;
    case 'erupt':
      blow(68, 0.69);
      n(0, 0.29, 132, 712, 0.25, 'motor');
      noise(0.086, 0.26, 1830, 130, 0.28);
      break;
    case 'sawWind':
      n(0, 0.46, 98, 318, 0.199, 'motor', 0.23, 0.094);
      noise(0, 0.46, 490, 2500, 0.127, 0.2, 0.168);
      break;
    case 'saw':
      n(0, 0.29, 337, 97, 0.29, 'motor', 1.55);
      rush(0.28, 0.335);
      break;
    case 'wheelWind':
      // The brake ticks accelerate, then leave the lock double-click clear.
      n(0, 1.16, 63, 291, 0.224, 'motor', 1.92, 0.124);
      for (const t of [0, 0.156, 0.283, 0.385, 0.467, 0.533]) thump(t, 119 + t * 169, 0.176, 0.072);
      break;
    case 'wheel':
      n(0, 0.304, 288, 71, 0.249, 'brass', 2);
      rush(0.231, 0.3);
      thump(0.022, 91, 0.302, 0.183);
      break;
    case 'bounce':
      thump(0, 116, 0.379);
      n(0.009, 0.081, 416, 125, 0.246, 'pluck', 0.86);
      n(0.082, 0.378, 125, 477, 0.243, 'reed', 2.5);
      break;
    case 'bunkerWind':
      for (const t of [0, 0.086]) {
        thump(t, 301, 0.23, 0.069);
        n(t, 0.108, 931, 688, 0.144, 'bell', 4);
      }
      for (const r of [1, 1.025]) n(0.118, 1.112, 171 * r, 674 * r, 0.119, 'sine', 1.9, 0.168);
      break;
    case 'bunker':
      for (const t of [0, 0.045]) {
        n(t, 0.267, 671, 206, 0.159, 'bell', 2);
        rush(0.164, 0.166, t);
      }
      break;
    case 'return':
      for (const t of [0, 0.065]) n(t, 0.575, 206, 671, 0.142, 'bell', 1.69, 0.032);
      noise(0, 0.492, 556, 3210, 0.121, 1.9, 0.063);
      break;
    case 'catch':
      thump(0, 155, 0.32, 0.111);
      thump(0.041, 234, 0.258, 0.074);
      n(0.041, 0.084, 671, 335, 0.129, 'bell', 4);
      break;
    case 'vaultWind':
      // Four squeezes under a fading intake of air.
      noise(0, 1.36, 324, 2070, 0.124, 2.4, 0.19);
      for (const [t, f] of [[0, 110], [0.222, 147], [0.402, 175], [0.551, 220]]) {
        n(t, 0.133, f, f * 1.8, 0.174, 'reed', 1.18, 0.027);
        n(t + 0.071, 0.095, f * 1.8, f, 0.125, 'pluck', 2);
      }
      break;
    case 'launch':
      n(0, 0.051, 222, 475, 0.169, 'reed', 0.59, 0.008);
      n(0.046, 0.152, 475, 184, 0.196, 'brass', 2);
      noise(0, 0.089, 2670, 702, 0.135);
      break;
    case 'blast':
      thump(0, 107, 0.306, 0.124);
      for (const [t, f] of [[0.017, 587], [0.054, 880], [0.086, 1175]]) {
        n(t, 0.121, f, f * 0.73, 0.123, 'bell', 3.6);
      }
      break;
    case 'biteWind':
      for (const t of [0, 0.113]) thump(t, 352, 0.29, 0.069);
      n(0.11, 0.192, 158, 276, 0.148, 'motor', 1);
      break;
    case 'bite':
      rush(0.076, 0.235);
      blow(154, 0.5, 0.045);
      thump(0.067, 436, 0.26, 0.069);
      noise(0.074, 0.106, 3860, 1260, 0.178);
      break;
    case 'rotorWind':
      // Five increasingly quick flaps, leaving the lock click clear.
      for (const t of [0, 0.15, 0.27, 0.37, 0.45]) {
        noise(t, 0.097, 1140, 356, 0.163);
        n(t, 0.095, 97 + 127 * t, 147 + 193 * t, 0.148, 'motor', 2, 0.009);
      }
      break;
    case 'rotor':
      rush(0.29, 0.31);
      n(0.006, 0.321, 352, 115, 0.185, 'motor', 1.4, 0.016);
      break;
    case 'wizardWind': melody([62, 65, 69, 72, 76], 0.079, 'bell', 0.285, 0.174); break;
    case 'spell':
      for (const f of [875, 658]) n(0, 0.349, f, f * 0.174, 0.182, 'pluck', 2.1);
      rush(0.217, 0.185);
      break;
    case 'jab': rush(0.088, 0.255); thump(0.032, 193, 0.23, 0.074); break;
    case 'hook': rush(0.197, 0.357); n(0.032, 0.155, 273, 88, 0.22, 'reed'); break;
    case 'spin':
      for (const t of [0, 0.117, 0.222]) rush(0.136, 0.226, t);
      break;
    case 'flat':
      blow(69, 0.65);
      n(0.012, 0.274, 319, 55, 0.32, 'motor', 2);
      break;
    case 'bruiserWind':
      for (const t of [0, 0.171]) thump(t, 94, 0.33);
      n(0.08, 0.415, 68, 165, 0.207, 'brass', 0.3, 0.128);
      break;
    case 'clear': melody([62, 65, 69, 72, 76], 0.083, 'pluck', 0.359); break;
    case 'goldWin':
    case 'win':
      if (name === 'goldWin') melody([0, 74, 77, 81, 0, 86, 89, 93], 0.108, 'bell', 0.58, 0.16);
      melody([62, 65, 69, 72, 0, 74, 0, 81], 0.108, 'brass', 0.44);
      melody([50, 0, 57, 60, 0, 62, 0, 74], 0.108, 'bell', 0.6, 0.21);
      break;
    case 'lose': melody([62, 60, 57, 53, 52, 50], 0.159, 'brass', 0.399); break;
    default:
      if (!/^harmony[1-7]$/.test(name)) return null;
      // Each rescued gold note contributes its own part to the answer.
      for (const [i, key] of [74, 77, 81].entries()) {
        if (Number(name.at(-1)) & (1 << stageOrder[i])) {
          n(0.072 + i * 0.048, 0.72, hz(key), hz(key), 0.175, 'brass', 2.2, 0.024);
        }
      }
  }
  return { sound, duration: duration() };
}

// How far the valley's tune stands above the older score's level.
const VALLEY_MUSIC = 1.7;

// A treble shelf in front of a bus, or the bus itself where there is no filter.
function shelf(ctx, bus, hertz, decibels) {
  if (!ctx.createBiquadFilter) return bus;
  const node = ctx.createBiquadFilter();
  node.type = 'highshelf';
  node.frequency.value = hertz;
  node.gain.value = decibels;
  node.connect(bus);
  return node;
}

export class ArcadeAudio {
  constructor() {
    this._voices = 0;
    this.islandMask = null;
    this.golden = 0;
    this.enabled = true;
    this.wantsMusic = false;
    this.intense = false;
    this.duckUntil = 0;
    this.punchIndex = 0;
    this.launchIndex = 0;
    this.warming = false;
    this.preparing = false;
    this.warmupHandle = null;
    this.prepareTimer = null;
    this.cache = new Map();
    this.last = new Map();
    this.active = new Set();
    this.panners = new WeakMap();
    this.stoppingLoops = new Set();
    this.sceneName = null;
    this.levels = { works: 0, sky: 0, boss: 0 };
    this.valleyCache = new Map();
    this.recent = [];
    this.wobbleIndex = 0;
    this.pull = null;
  }

  get voices() {
    return this._voices;
  }

  set voices(n) {
    this._voices = n;
    this.islandMask = null;
  }

  singers(mask) {
    mask &= ALL_ISLAND_MASK;
    const changed = mask ^ this.islandMask;
    this.islandMask = mask;
    this._voices = (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
    this.loop?.islandParts?.forEach((node, i) => {
      if (changed & (1 << i)) {
        node.gain.setTargetAtTime(mask & (1 << i) ? 1 : 0, this.ctx.currentTime, 0.032);
      }
    });
  }

  // 'valley' swaps the soundtrack, null brings the arcade score back.
  scene(name) {
    const next = name === 'valley' ? 'valley' : null;
    if (next === this.sceneName) return;
    this.sceneName = next;
    const ctx = this.ctx;
    if (this.loop && ctx) {
      const loop = this.loop;
      this.loop = null;
      this.stopLoop(loop, ctx);
    }
    if (this.wantsMusic) this.music(true);
  }

  mix(levels) {
    for (const key of Object.keys(this.levels)) {
      const value = levels?.[key];
      if (!Number.isFinite(value)) continue;
      const level = Math.min(1, Math.max(0, value));
      // Safe to call every frame: only real changes are scheduled.
      const step = Math.abs(level - this.levels[key]);
      if (step === 0 || (step < 0.005 && level > 0 && level < 1)) continue;
      this.levels[key] = level;
      if (this.loop?.layers) this.blend(key === 'boss' ? ['lawn', 'boss'] : [key], 0.35);
    }
  }

  // The base and boss stems trade places at equal power.
  layerLevel(name) {
    const { boss } = this.levels;
    if (name === 'lawn') return Math.cos(boss * Math.PI / 2) * (boss < 1 ? 1 : 0);
    if (name === 'boss') return Math.sin(boss * Math.PI / 2);
    return this.levels[name];
  }

  blend(names, glide) {
    for (const name of names) {
      this.loop.layers[name].gain.setTargetAtTime(this.layerLevel(name), this.ctx.currentTime, glide);
    }
  }

  // The generator for whichever score the current scene still needs.
  composer() {
    if (this.sceneName === 'valley') return (this.valleyGen ??= this.composeValley());
    return (this.score ??= this.compose());
  }

  dropComposer() {
    if (this.sceneName === 'valley') this.valleyGen = null;
    else this.score = null;
  }

  *composeValley() {
    const tracks = yield* valleyScore(this.ctx);
    // The sounds of the first few steps, so no cue has to be built mid-jump.
    for (const name of VALLEY_FIRST) {
      this.valleySound(name);
      yield;
    }
    this.valleyTracks = tracks;
  }

  get composed() {
    return this.sceneName === 'valley' ? !!this.valleyTracks : !!this.parts;
  }

  // Yield between phrases, keeping both the accumulated samples and the
  // percussion noise seed intact if the player starts partway through.
  *compose() {
    if (!this.track) {
      this.track = yield* groove(this.ctx);
      yield;
    }
    const parts = [];
    for (let i = 0; i < 3; i++) parts.push(yield* islandPart(this.ctx, i));
    this.parts = parts;
  }

  warmup() {
    if (
      !this.enabled || this.warming || this.preparing || this.loop || this.composed
      || !globalThis.requestIdleCallback || typeof globalThis.AudioBuffer !== 'function'
    ) return;
    this.warming = true;
    const slice = (deadline) => {
      this.warmupHandle = null;
      if (!this.enabled || this.preparing || this.loop || this.composed) {
        this.warming = false;
        return;
      }
      const stop = nowMs() + 4;
      const score = this.composer();
      try {
        while (!this.composed && deadline.timeRemaining() > 1 && nowMs() < stop) {
          score.next();
        }
      } catch {
        // Some browsers can only allocate buffers through a live context.
        this.dropComposer();
        this.warming = false;
        return;
      }
      if (this.composed) this.warming = false;
      else this.warmupHandle = globalThis.requestIdleCallback(slice);
    };
    this.warmupHandle = globalThis.requestIdleCallback(slice);
  }

  get needsScore() {
    if (this.sceneName === 'valley') return !this.valleyTracks;
    return !this.track || (this.islandMask !== null && !this.parts);
  }

  // Starting before the title has finished composing must leave the input
  // handler free to launch the game. Timers also progress without idle time.
  // Recheck the live arrangement between slices in case the player switches
  // modes, pauses or mutes while the same generator is still in flight.
  prepareMusic() {
    if (this.preparing) return;
    this.preparing = true;
    const slice = () => {
      this.prepareTimer = null;
      this.preparing = false;
      if (!this.enabled || !this.wantsMusic || this.loop) return;
      const score = this.composer();
      const stop = nowMs() + 4;
      try {
        while (this.needsScore) {
          score.next();
          if (nowMs() >= stop) break;
        }
      } catch {
        this.dropComposer();
        this.preparing = false;
        return;
      }
      this.music(true);
    };
    this.prepareTimer = setTimeout(slice, 0);
  }

  cancelTimers() {
    if (this.warmupHandle !== null) {
      globalThis.cancelIdleCallback?.(this.warmupHandle);
      this.warmupHandle = null;
    }
    this.warming = false;
    if (this.prepareTimer !== null) {
      clearTimeout(this.prepareTimer);
      this.prepareTimer = null;
    }
    this.preparing = false;
  }

  start() {
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return;
    if (!this.ctx) {
      let ctx;
      try {
        ctx = new Audio();
        const master = ctx.createGain();
        master.gain.value = this.enabled ? 0.58 : 0;
        const limit = ctx.createDynamicsCompressor();
        limit.threshold.value = -9;
        limit.knee.value = 6;
        limit.ratio.value = 14;
        limit.attack.value = 0.002;
        limit.release.value = 0.103;
        master.connect(limit).connect(ctx.destination);
        const backing = ctx.createGain();
        backing.gain.value = 0.4;
        backing.connect(master);
        this.ctx = ctx;
        this.master = master;
        this.limit = limit;
        this.backing = backing;
        // The valley is made of soft round tones, which small speakers swallow.
        // A lift above the voice keeps its claps, clicks and shakers in the picture.
        this.valleyMusic = shelf(ctx, backing, 2200, 6);
        this.valleyCues = shelf(ctx, master, 2800, 4);
      } catch {
        try {
          ctx?.close?.()?.catch?.(() => {});
        } catch {
          // Ignore close failures during partial initialization.
        }
        return;
      }
    }
    if (this.ctx.state !== 'running') {
      try {
        this.ctx.resume?.()?.catch?.(() => {});
      } catch {
        // Ignore resume failures until the next user gesture.
      }
    }
    if (this.enabled && this.wantsMusic && !this.loop) this.music(true);
  }

  enable(on) {
    this.enabled = !!on;
    if (!this.ctx) return;
    this.master.gain.setTargetAtTime(on ? 0.58 : 0, this.ctx.currentTime, 0.009);
    this.music(this.wantsMusic);
  }

  stopLoop(loop, ctx) {
    loop.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.016);
    this.stoppingLoops.add(loop);
    let remaining = loop.sources.length;
    const finishSource = (src) => {
      src.onended = null;
      src.disconnect?.();
      if (--remaining <= 0) {
        disconnectLoopNodes(loop);
        this.stoppingLoops.delete(loop);
      }
    };
    if (!remaining) {
      disconnectLoopNodes(loop);
      this.stoppingLoops.delete(loop);
      return;
    }
    for (const src of loop.sources) {
      src.onended = () => finishSource(src);
      try {
        src.stop(ctx.currentTime + 0.09);
      } catch {
        finishSource(src);
      }
    }
  }

  music(on) {
    this.wantsMusic = !!on;
    const ctx = this.ctx;
    if (!ctx) return;
    if (!on || !this.enabled) {
      if (this.loop) {
        const loop = this.loop;
        this.loop = null;
        this.stopLoop(loop, ctx);
      }
      return;
    }
    if (this.loop) return;
    if (this.needsScore) {
      this.prepareMusic();
      return;
    }
    const gain = ctx.createGain();
    gain.gain.value = 0;
    if (this.sceneName === 'valley') {
      gain.gain.setTargetAtTime(VALLEY_MUSIC, ctx.currentTime, 0.012);
      gain.connect(this.valleyMusic);
      this.startValley(ctx, gain);
      return;
    }
    gain.gain.setTargetAtTime(1, ctx.currentTime, 0.012);
    gain.connect(this.backing);
    const lead = ctx.createGain();
    const boss = ctx.createGain();
    lead.gain.value = this.intense ? 0 : 1;
    boss.gain.value = this.intense ? 1 : 0;
    lead.connect(gain);
    boss.connect(gain);
    const tracks = this.track.slice();
    let islandParts;
    if (this.islandMask !== null) {
      islandParts = this.parts.map((_, i) => {
        const node = ctx.createGain();
        node.gain.value = this.islandMask & (1 << i) ? 1 : 0;
        node.connect(gain);
        return node;
      });
      tracks.push(...this.parts);
    } else if (this.voices) {
      if (this.voices !== this.recorded) {
        this.chorus = choir(ctx, this.voices);
        this.recorded = this.voices;
      }
      tracks.push(this.chorus);
    }
    const buses = [gain, lead, boss];
    const sources = tracks.map((buffer, i) => {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(i < 3 ? buses[i] : islandParts?.[i - 3] ?? gain);
      return src;
    });
    const start = ctx.currentTime + 0.012;
    for (const src of sources) src.start(start);
    this.loop = { sources, gain, lead, boss, islandParts, cleaned: false };
  }

  startValley(ctx, gain) {
    const layers = {};
    const sources = Object.entries(this.valleyTracks).map(([name, buffer]) => {
      const node = layers[name] = ctx.createGain();
      node.gain.value = this.layerLevel(name);
      node.connect(gain);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(node);
      return src;
    });
    const start = ctx.currentTime + 0.012;
    for (const src of sources) src.start(start);
    this.loop = { sources, gain, layers, cleaned: false };
  }

  intensity(on) {
    if (this.intense === !!on) return;
    this.intense = !!on;
    if (!this.loop?.lead) return;
    const now = this.ctx.currentTime;
    this.loop.lead.gain.setTargetAtTime(on ? 0 : 1, now, 0.09);
    this.loop.boss.gain.setTargetAtTime(on ? 1 : 0, now, 0.09);
  }

  releaseVoice(src) {
    src.onended = null;
    src.disconnect?.();
    const panner = this.panners.get(src);
    if (panner) {
      panner.disconnect?.();
      this.panners.delete(src);
    }
    this.active.delete(src);
  }

  play(name, pan = 0, power = 1) {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    if (name === 'ko' && power === 3) name = 'bossKO';
    if (name === 'echoBell' && (this.golden & (1 << stageOrder[power - 1]))) name = 'goldBell';
    if (name === 'win' && this.golden === ALL_ISLAND_MASK) name = 'goldWin';
    if (name === 'harmony') name += power;
    const now = ctx.currentTime;
    const swing = SHOTS.has(name);
    const gap = MIN_GAP[name] ?? (swing ? 0.08 : 0.045);
    if (now - (this.last.get(name) ?? -1) < gap) return;
    if (!this.cache.has(name)) {
      const created = effect(ctx, name);
      if (!created) return;
      this.cache.set(name, created);
    }
    const buffer = this.cache.get(name);
    this.last.set(name, now);
    this.makeRoom();
    const src = ctx.createBufferSource();
    src.buffer = buffer.sound;
    if (name === 'parry' || name === 'encore') {
      src.playbackRate.value = PARRY_RATES[power] || 1;
    }
    if (name === 'relayLand') {
      src.playbackRate.value = 2 ** ((RELAY_SEMITONES[power] || 0) / 12);
    }
    if (name === 'echoBell' || name === 'goldBell' || name === 'goldNote') {
      const index = name === 'goldNote' ? stageOrder.indexOf(power - 1) : power - 1;
      src.playbackRate.value = 2 ** ((ECHO_SEMITONES[index] || 0) / 12);
    }
    if (name === 'vaultWind' || name === 'walkerWind') this.launchIndex = 0;
    if (name === 'launch') {
      src.playbackRate.value = LAUNCH_RATES[this.launchIndex++ % LAUNCH_RATES.length];
    }
    if (swing || PUNCH_RATE_NAMES.has(name)) {
      src.playbackRate.value = PUNCH_RATES[this.punchIndex++ % PUNCH_RATES.length];
    }
    if (ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = clampUnit(pan) * 0.76;
      src.connect(stereo).connect(this.master);
      this.panners.set(src, stereo);
    } else {
      src.connect(this.master);
    }
    this.active.add(src);
    src.onended = () => this.releaseVoice(src);
    if (this.loop && !swing && !NO_DUCK_NAMES.has(name)) {
      const g = this.backing.gain;
      const strong = STRONG_DUCK_NAMES.has(name);
      const t = ctx.currentTime;
      if (strong || t >= this.duckUntil) {
        if (strong) this.duckUntil = t + 0.211;
        g.cancelScheduledValues?.(t);
        g.setTargetAtTime(strong ? 0.164 : 0.305, t, 0.012);
        g.setTargetAtTime(0.4, t + (strong ? 0.211 : 0.072), 0.12);
      }
    }
    src.start(0, 0, buffer.duration);
  }

  // A valley event: {type, x, z, power, kind}. Unknown types stay silent.
  cue(e, listener) {
    const ctx = this.ctx;
    if (!ctx || !this.enabled || !e?.type) return;
    const { type, kind } = e;
    const power = Number.isFinite(e.power) ? e.power : 1;
    const now = ctx.currentTime;

    let name = type + cueVariant(type, power);
    if (kind && (type === 'wind' || type === 'strike' || type === 'ko' || type === 'crowd')) {
      if (this.valleySound(`${type}:${kind}`)) name = `${type}:${kind}`;
    }
    // Bullies of different kinds may tell at once; the same cue may not stutter.
    if (now - (this.last.get(`cue ${name}`) ?? -1) < (CUE_GAP[type] ?? 0.05)) return;

    const dx = Number.isFinite(e.x) && listener ? e.x - listener.x : 0;
    const dz = Number.isFinite(e.z) && listener ? e.z - listener.z : 0;
    const far = Math.max(0, Math.hypot(dx, dz) - 14);
    let level = 1 / (1 + far / 10);

    this.recent = this.recent.filter((t) => now - t < 0.045);
    const crowd = this.recent.length;
    if (!CUE_PRIORITY.has(type)) {
      if (crowd >= 4) return;
      level /= Math.sqrt(1 + crowd * 0.6);
    }
    const sound = this.valleySound(name);
    if (!sound) return;
    this.last.set(`cue ${name}`, now);
    this.recent.push(now);

    let rate = 1;
    if (type === 'marble') {
      rate = marbleRate(power);
      level /= Math.sqrt(rate);
    } else if (type === 'catch') {
      rate = 2 ** (CATCH_STEPS[Math.min(4, Math.max(0, Math.round(power)))] / 12);
    } else if (CUE_WOBBLES.has(type)) {
      rate = WOBBLE[this.wobbleIndex++ % WOBBLE.length];
    }

    // The stretch creak gives way to the next one, or to the release.
    if (this.pull && (type === 'slingPull' || type === 'slingGo')) {
      try {
        this.pull.stop();
      } catch {
        // Already ended.
      }
      this.releaseVoice(this.pull);
      this.pull = null;
    }
    const src = this.voice(sound, clampUnit(dx / 14), level, rate);
    if (type === 'slingPull') this.pull = src;

    const hold = CUE_FANFARE[type];
    if (this.loop && (hold || CUE_DUCK.has(type))) {
      // A small duck must not cut short the room made for a fanfare.
      if (hold || now >= this.duckUntil) {
        const g = this.backing.gain;
        if (hold) this.duckUntil = now + hold;
        g.cancelScheduledValues?.(now);
        g.setTargetAtTime(hold ? 0.09 : 0.24, now, 0.012);
        g.setTargetAtTime(0.4, now + (hold ?? 0.16), 0.14);
      }
    }
  }

  valleySound(name) {
    if (!this.valleyCache.has(name)) this.valleyCache.set(name, valleyEffect(this.ctx, name));
    return this.valleyCache.get(name);
  }

  voice({ sound, duration }, pan, level, rate) {
    const ctx = this.ctx;
    this.makeRoom();
    const src = ctx.createBufferSource();
    src.buffer = sound;
    src.playbackRate.value = rate;
    let tail = src;
    const nodes = [];
    if (level < 0.999) {
      const gain = ctx.createGain();
      gain.gain.value = level;
      tail.connect(gain);
      nodes.push(tail = gain);
    }
    if (ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = pan * 0.76;
      tail.connect(stereo);
      nodes.push(tail = stereo);
    }
    tail.connect(this.valleyCues);
    if (nodes.length) this.panners.set(src, { disconnect: () => nodes.forEach((node) => node.disconnect?.()) });
    this.active.add(src);
    src.onended = () => this.releaseVoice(src);
    src.start(0, 0, duration);
    return src;
  }

  makeRoom() {
    if (this.active.size < MAX_ACTIVE_VOICES) return;
    const oldest = this.active.values().next().value;
    oldest.onended = null;
    try {
      oldest.stop();
    } catch {
      // Ignore sources that already ended.
    }
    this.releaseVoice(oldest);
  }

  suspend() {
    this.cancelTimers();
    this.music(false);
    const ctx = this.ctx;
    if (ctx && ctx.state !== 'closed' && typeof ctx.suspend === 'function') {
      try {
        ctx.suspend()?.catch?.(() => {});
      } catch {
        // Ignore suspend errors on non-running or closing contexts.
      }
    }
  }

  dispose() {
    this.cancelTimers();
    this.music(false);
    for (const loop of this.stoppingLoops) disconnectLoopNodes(loop);
    this.stoppingLoops.clear();
    for (const src of Array.from(this.active)) {
      src.onended = null;
      try {
        src.stop();
      } catch {
        // Ignore sources that already ended.
      }
      this.releaseVoice(src);
    }
    this.cache.clear();
    this.valleyCache.clear();
    this.pull = null;
    this.last.clear();
    this.valleyMusic?.disconnect?.();
    this.valleyCues?.disconnect?.();
    this.backing?.disconnect?.();
    this.master?.disconnect?.();
    this.limit?.disconnect?.();
    const ctx = this.ctx;
    this.ctx = null;
    this.valleyMusic = null;
    this.valleyCues = null;
    this.backing = null;
    this.master = null;
    this.limit = null;
    if (ctx && ctx.state !== 'closed' && typeof ctx.close === 'function') {
      try {
        ctx.close()?.catch?.(() => {});
      } catch {
        // Ignore close errors during teardown.
      }
    }
  }
}
