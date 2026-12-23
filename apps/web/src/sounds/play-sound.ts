import { isAllowed, readSoundSetting } from './sound-setting';
import { SOUNDS, type SoundName } from './sounds';

const VOLUME = 0.7;

let context: AudioContext | undefined;
let out: GainNode | undefined;

function start(): { context: AudioContext; out: GainNode } | undefined {
  if (!context || !out) {
    const Context =
      window.AudioContext ??
      (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!Context) {
      return undefined;
    }
    context = new Context();
    out = context.createGain();
    out.gain.value = VOLUME;
    out.connect(context.destination);
  }
  if (context.state === 'suspended') {
    context.resume().catch(() => {});
  }

  return { context, out };
}

export function playSound(name: SoundName, { count = 1, isForced = false } = {}): void {
  const sound = SOUNDS[name];

  if (!isForced && !isAllowed(sound.tier, readSoundSetting())) {
    return;
  }

  try {
    const audio = start();

    if (audio) {
      sound.play(audio.context, audio.out, count);
    }
    if ('vibration' in sound && sound.vibration) {
      navigator.vibrate?.(sound.vibration);
    }
  } catch (error) {
    console.error(error);
  }
}
