import test from 'node:test';
import assert from 'node:assert/strict';
import { makeControls } from '../../src/ui/input/controls.js';
import { deadzone } from '../../src/ui/input/gamepad.js';

const event = (type, data = {}) => Object.assign(new Event(type, { cancelable: true }), data);
const button = () => ({ pressed: false, value: 0 });
function rig() {
  const win = new EventTarget(),
    doc = new EventTarget(),
    canvas = new EventTarget();
  const pad = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, button) };
  Object.assign(win, { document: doc, navigator: { getGamepads: () => [pad] }, innerWidth: 800, innerHeight: 400 });
  const input = makeControls({ canvas, touchRoot: null, win });
  input.attach();
  const key = (type, code, more) => win.dispatchEvent(event(type, { code, ...more }));
  const push = (i, on = true) => {
    pad.buttons[i].pressed = on;
  };
  return { win, doc, canvas, pad, input, key, push };
}

test('a tap between two reads is delivered exactly once, held state is live', () => {
  const { input, key } = rig();
  key('keydown', 'Space');
  key('keyup', 'Space');
  let r = input.read();
  assert.equal(r.jump, true);
  assert.equal(r.jumpHeld, false);
  assert.equal(r.any, true);
  assert.equal(input.read().jump, false);
  key('keydown', 'KeyJ');
  key('keydown', 'KeyJ', { repeat: true });
  assert.equal(input.read().hand, true);
  r = input.read();
  assert.deepEqual([r.hand, r.handHeld], [false, true]);
  key('keyup', 'KeyJ');
  assert.equal(input.read().handHeld, false);
});

test('diagonals are no faster and both mouse buttons act', () => {
  const { input, key, canvas, win } = rig();
  key('keydown', 'KeyD');
  key('keydown', 'ArrowUp');
  let r = input.read();
  assert.ok(Math.abs(Math.hypot(r.x, r.z) - 1) < 1e-9);
  assert.ok(r.x > 0 && r.z < 0);
  canvas.dispatchEvent(event('mousedown', { button: 0 }));
  canvas.dispatchEvent(event('mousedown', { button: 2 }));
  r = input.read();
  assert.deepEqual([r.hand, r.handHeld, r.clap], [true, true, true]);
  win.dispatchEvent(event('mouseup', { button: 0 }));
  assert.equal(input.read().handHeld, false);
});

test('lost focus releases everything, detach stops listening', () => {
  const { input, key, win, doc } = rig();
  key('keydown', 'KeyA');
  key('keydown', 'KeyV');
  win.dispatchEvent(event('blur'));
  let r = input.read();
  assert.deepEqual([r.x, r.hand, r.handHeld], [0, false, false]);
  key('keydown', 'KeyA');
  doc.hidden = true;
  doc.dispatchEvent(event('visibilitychange'));
  assert.equal(input.read().x, 0);
  input.detach();
  key('keydown', 'Space');
  r = input.read();
  assert.equal(r.jump, false);
});

test('the radial dead zone ignores drift and reaches full tilt', () => {
  assert.deepEqual(deadzone(0.15, 0.15), { x: 0, y: 0 });
  const full = deadzone(0.8, 0.8);
  assert.ok(Math.abs(Math.hypot(full.x, full.y) - 1) < 1e-9);
  const small = deadzone(0.3, 0);
  assert.ok(small.x > 0 && small.x < 0.2);
});

test('gamepad buttons map, switch the prompt device and pause once per press', () => {
  const { input, pad, push, key } = rig();
  let pauses = 0;
  input.onPause = () => pauses++;
  assert.equal(input.device, 'keys');
  pad.axes[0] = 1;
  push(0);
  push(1);
  push(7);
  let r = input.read();
  assert.equal(input.device, 'pad');
  assert.deepEqual([r.x, r.jump, r.jumpHeld, r.hand, r.clap], [1, true, true, true, true]);
  r = input.read();
  assert.deepEqual([r.jump, r.jumpHeld], [false, true]);
  push(9);
  input.read();
  input.read();
  assert.equal(pauses, 1);
  key('keydown', 'Escape');
  assert.equal(pauses, 2);
  assert.equal(input.device, 'keys');
});

test('a button still down across release() is not a new press', () => {
  const { input, push } = rig();
  push(0);
  input.release();
  assert.equal(input.read().jump, false);
  push(0, false);
  input.read();
  push(0);
  assert.equal(input.read().jump, true);
});

test('a page that may not use gamepads still plays', () => {
  const { win, input, key } = rig();
  win.navigator = {
    getGamepads() {
      throw new DOMException('Access denied', 'SecurityError');
    },
  };
  key('keydown', 'Space');
  assert.equal(input.read().jump, true);
  input.release();
});

test('movement still held carries on after a page or a restart, and buttons do not fire again', () => {
  const { input, key, push, pad } = rig();
  key('keydown', 'KeyD');
  key('keydown', 'Space');
  input.read();
  input.release();
  let r = input.read();
  assert.deepEqual([r.x, r.jump, r.jumpHeld], [1, false, true]);
  key('keyup', 'KeyD');
  input.release();
  assert.equal(input.read().x, 0, 'a key let go while a page was open does not stick');
  key('keyup', 'Space');
  pad.axes[0] = -1;
  push(2);
  input.read();
  input.release();
  r = input.read();
  assert.deepEqual([r.x, r.hand, r.handHeld], [-1, false, true]);
});

test('after the window was away a held direction comes back by repeating, a button does not', () => {
  const { input, key, win } = rig();
  key('keydown', 'KeyA');
  key('keydown', 'KeyV');
  win.dispatchEvent(event('blur'));
  key('keydown', 'KeyA', { repeat: true });
  key('keydown', 'KeyV', { repeat: true });
  const r = input.read();
  assert.deepEqual([r.x, r.hand, r.handHeld], [-1, false, false]);
});

test('losing the pad he plays with is reported once, losing an idle one is not', () => {
  const { input, pad, push, key } = rig();
  let lost = 0;
  input.onLost = () => lost++;
  input.read();
  pad.connected = false;
  input.read();
  assert.equal(lost, 0, 'it was never used');
  pad.connected = true;
  push(0);
  input.read();
  input.release();
  pad.connected = false;
  input.read();
  input.read();
  assert.equal(lost, 1);
  pad.connected = true;
  input.read();
  key('keydown', 'Space');
  pad.connected = false;
  input.read();
  assert.equal(lost, 1, 'the keyboard was in use');
});
