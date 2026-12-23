// A deck: every part of one piece on its own channel, and the echo they share.
// Two of them overlap while one piece makes way for the next.
import { BAND } from './band.js';

const GONE = 4; // seconds until nothing of an old piece can be heard

export function makeFilter(ctx, type, frequency) {
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = frequency;
  f.Q.value = 0.4;
  return f;
}

// It answers left, then right, a little darker and thinner each time.
function makeEcho(ctx, { steps = 3, top = 2900, wet = 0.5, again = 0.5 } = {}, seconds, out) {
  const send = ctx.createGain();
  const sides = [-0.75, 0.75].map((side) => {
    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = seconds * steps;
    const dark = makeFilter(ctx, 'lowpass', top);
    const thin = makeFilter(ctx, 'highpass', 230);
    const heard = ctx.createGain();
    heard.gain.value = wet;
    const pan = ctx.createStereoPanner();
    pan.pan.value = side;
    const back = ctx.createGain();
    back.gain.value = again;
    delay.connect(dark).connect(thin).connect(back);
    thin.connect(heard).connect(pan).connect(out);
    return { delay, back };
  });
  send.channelCount = 1;
  send.channelCountMode = 'explicit';
  send.connect(sides[0].delay);
  sides[0].back.connect(sides[1].delay);
  sides[1].back.connect(sides[0].delay);
  return {
    send,
    // A ring that feeds itself is never let go of. Somebody has to cut it.
    cut() { for (const s of sides) s.back.disconnect(); },
  };
}

function makeChannel(ctx, setup, level, send, out) {
  const gain = ctx.createGain();
  gain.gain.value = level * (setup.gain ?? 1);
  let tail = gain;
  if (setup.top) tail = tail.connect(makeFilter(ctx, 'lowpass', setup.top));
  if (setup.cut) tail = tail.connect(makeFilter(ctx, 'highpass', setup.cut));
  const pan = ctx.createStereoPanner();
  pan.pan.value = setup.pan ?? 0;
  tail.connect(pan).connect(out);
  if (setup.echo) {
    const part = ctx.createGain();
    part.gain.value = setup.echo;
    pan.connect(part).connect(send);
  }
  let sway = null;
  const vib = setup.vib ?? BAND[setup.inst]?.vib;
  if (vib) {
    sway = ctx.createOscillator();
    sway.frequency.value = vib[1];
    sway.start();
  }
  return { setup, gain, level, sway, vib, seats: new Map() };
}

// Drums sit in different places of one part. A place is made once and stays.
export function seat(ctx, channel, pan) {
  let place = channel.seats.get(pan);
  if (!place) {
    place = ctx.createStereoPanner();
    place.pan.value = pan;
    place.connect(channel.gain);
    channel.seats.set(pan, place);
  }
  return place;
}

// `presence` tells how much of a part is wanted right now, `seconds` is one step.
export function makeDeck(ctx, piece, seconds, presence, out) {
  const root = ctx.createGain();
  root.gain.value = piece.gain ?? 1;
  const echo = makeEcho(ctx, piece.echo, seconds, root);
  root.connect(out);
  const channels = {};
  for (const [name, setup] of Object.entries(piece.channels)) channels[name] = makeChannel(ctx, setup, presence(setup), echo.send, root);
  const all = Object.values(channels);

  return {
    channels,
    all,
    // Bows out at `time`, and is taken apart once it is silent.
    retire(time) {
      const g = root.gain;
      g.setValueAtTime(g.value, time);
      g.setTargetAtTime(0, time + 0.05, 0.35);
      for (const c of all) c.sway?.stop(time + GONE);
      setTimeout(() => {
        echo.cut();
        root.disconnect();
      }, Math.max(0, (time - ctx.currentTime + GONE) * 1000));
    },
  };
}
