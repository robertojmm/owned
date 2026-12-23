import { bell, noise, tone } from './synth';

export type SoundTier = 'scanner' | 'all';

export interface Sound {
  tier: SoundTier;
  vibration?: number[];
  play: (context: BaseAudioContext, out: AudioNode, count: number) => void;
}

export const SOUNDS = {
  read: {
    tier: 'scanner',
    play: (c, o) => {
      tone(c, o, { f: 2350, d: 0.045, v: 0.16 });
      noise(c, o, { f: 5000, d: 0.02, v: 0.05 });
    },
  },
  owned: {
    tier: 'scanner',
    vibration: [30, 40, 30],
    play: (c, o) => {
      tone(c, o, { f: 659, d: 0.12, type: 'triangle', v: 0.28 });
      tone(c, o, { f: 988, t: 0.09, d: 0.3, type: 'triangle', v: 0.26 });
      tone(c, o, { f: 1976, t: 0.09, d: 0.2, v: 0.05 });
    },
  },
  missing: {
    tier: 'scanner',
    vibration: [60],
    play: (c, o) => tone(c, o, { f: 523, d: 0.24, v: 0.24, to: 494 }),
  },
  edition: {
    tier: 'scanner',
    vibration: [30, 60, 30],
    play: (c, o) => {
      tone(c, o, { f: 587, d: 0.11, type: 'triangle', v: 0.24 });
      tone(c, o, { f: 659, t: 0.12, d: 0.26, type: 'triangle', v: 0.24 });
    },
  },
  wished: {
    tier: 'scanner',
    vibration: [20, 30, 20, 30, 20],
    play: (c, o) => {
      for (const [index, f] of [784, 988, 1175].entries()) {
        tone(c, o, { f, t: index * 0.06, d: 0.2, v: 0.16 });
      }
      bell(c, o, { f: 2350, t: 0.18, d: 0.35, v: 0.05 });
    },
  },
  listed: {
    tier: 'scanner',
    play: (c, o) => tone(c, o, { f: 1047, d: 0.06, type: 'triangle', v: 0.2, to: 1245 }),
  },
  unread: {
    tier: 'scanner',
    vibration: [80, 40, 80],
    play: (c, o) => {
      tone(c, o, { f: 220, d: 0.1, type: 'triangle', v: 0.3 });
      tone(c, o, { f: 185, t: 0.13, d: 0.14, type: 'triangle', v: 0.3 });
    },
  },
  shelved: {
    tier: 'all',
    play: (c, o) => {
      noise(c, o, { f: 380, d: 0.09, v: 0.55, type: 'lowpass', q: 0.7 });
      tone(c, o, { f: 165, d: 0.14, v: 0.3 });
      tone(c, o, { f: 1568, t: 0.04, d: 0.12, v: 0.06 });
    },
  },
  removed: {
    tier: 'all',
    play: (c, o) => tone(c, o, { f: 392, d: 0.18, v: 0.18, to: 262 }),
  },
  fulfilled: {
    tier: 'all',
    play: (c, o) => {
      bell(c, o, { f: 880, d: 0.8, v: 0.2 });
      bell(c, o, { f: 1319, t: 0.1, d: 0.8, v: 0.16 });
    },
  },
  finished: {
    tier: 'all',
    play: (c, o) => {
      noise(c, o, { f: 2400, to: 700, d: 0.24, v: 0.22, q: 1.2 });
      for (const f of [523, 659, 784]) {
        tone(c, o, { f, t: 0.24, d: 0.7, v: 0.1, type: 'triangle' });
      }
    },
  },
  goal: {
    tier: 'all',
    play: (c, o) => {
      for (const [index, f] of [523, 659, 784, 1047].entries()) {
        tone(c, o, { f, t: index * 0.08, d: 0.24, type: 'triangle', v: 0.2 });
      }
      bell(c, o, { f: 1047, t: 0.34, d: 1.1, v: 0.2 });
      bell(c, o, { f: 1568, t: 0.34, d: 1, v: 0.1 });
    },
  },
  stars: {
    tier: 'all',
    play: (c, o, count) => {
      for (let index = 0; index < count; index++) {
        tone(c, o, {
          f: 880 * 1.122 ** index,
          t: index * 0.08,
          d: 0.05,
          type: 'triangle',
          v: 0.16,
        });
      }
    },
  },
  notice: {
    tier: 'all',
    play: (c, o) => bell(c, o, { f: 1319, d: 0.6, v: 0.13 }),
  },
} satisfies Record<string, Sound>;

export type SoundName = keyof typeof SOUNDS;
