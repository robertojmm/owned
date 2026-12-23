interface Tone {
  f: number;
  t?: number;
  a?: number;
  d?: number;
  type?: OscillatorType;
  v?: number;
  to?: number;
}

interface Noise {
  t?: number;
  d?: number;
  f?: number;
  to?: number;
  q?: number;
  v?: number;
  type?: BiquadFilterType;
}

function shape(gain: GainNode, start: number, attack: number, decay: number, volume: number) {
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + attack + decay);
}

export function tone(
  context: BaseAudioContext,
  out: AudioNode,
  { f, t = 0, a = 0.006, d = 0.2, type = 'sine', v = 0.3, to }: Tone,
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  const start = context.currentTime + t;

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(f, start);
  if (to) {
    oscillator.frequency.exponentialRampToValueAtTime(to, start + a + d);
  }
  shape(gain, start, a, d, v);
  oscillator.connect(gain).connect(out);
  oscillator.start(start);
  oscillator.stop(start + a + d + 0.05);
}

export function bell(
  context: BaseAudioContext,
  out: AudioNode,
  { f, t = 0, d = 0.8, v = 0.2 }: { f: number; t?: number; d?: number; v?: number },
) {
  for (const [ratio, weight] of [
    [1, 1],
    [2.76, 0.35],
    [5.4, 0.12],
  ]) {
    tone(context, out, { f: f * ratio, t, a: 0.004, d: d / ratio ** 0.5, v: v * weight });
  }
}

export function noise(
  context: BaseAudioContext,
  out: AudioNode,
  { t = 0, d = 0.15, f = 1200, to, q = 0.9, v = 0.2, type = 'bandpass' }: Noise,
) {
  const length = Math.ceil(context.sampleRate * (d + 0.05));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index++) {
    data[index] = Math.random() * 2 - 1;
  }
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  const start = context.currentTime + t;

  source.buffer = buffer;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f, start);
  if (to) {
    filter.frequency.exponentialRampToValueAtTime(to, start + d);
  }
  shape(gain, start, 0.004, d, v);
  source.connect(filter).connect(gain).connect(out);
  source.start(start);
  source.stop(start + d + 0.05);
}
