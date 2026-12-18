import assert from 'node:assert/strict';
import { STEP } from '../src/combat/fight.js';

export const IDLE = Object.freeze({ x: 0, z: 0 });

export function until(f, predicate, seconds = 8, input = () => IDLE) {
  for (let i = 0; i < seconds / STEP; i++) {
    if (predicate()) return;
    f.step(input(f));
  }
  assert.fail(`Condition not met within ${seconds}s in ${f.title}: ${predicate}`);
}

export function near(actual, expected, eps = 1e-5, message) {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    message ?? `Expected ${actual} to be within ${eps} of ${expected}`,
  );
}

export function createMockAudioCtx({ currentTime = 0 } = {}) {
  const buffers = [];
  return {
    currentTime,
    buffers,
    createGain: () => ({
      connect() {},
      gain: {
        events: [],
        value: 1,
        setTargetAtTime(value, t, delay) {
          this.events.push([value, t, delay]);
          this.value = value;
        },
      },
    }),
    createBuffer: (channels, length, rate) => {
      const data = new Float32Array(length);
      const buffer = { numberOfChannels: channels, length, rate, data, getChannelData: () => data };
      buffers.push(buffer);
      return buffer;
    },
    createBufferSource: () => ({
      playbackRate: { value: 1 },
      connect(channel) { this.channel = channel; },
      start(t) { this.at = t; },
      stop(t) { this.off = t; },
    }),
  };
}

export function createFloorRecorder() {
  const flecks = [];
  const disks = [];
  return {
    flecks,
    disks,
    fleck(...args) { flecks.push(args); },
    disk(...args) { disks.push(args); },
    reset() {
      flecks.length = 0;
      disks.length = 0;
    },
  };
}
