import type { SoundTier } from './sounds';

export type SoundSetting = 'scanner' | 'all' | 'none';

export const SOUND_SETTINGS: readonly SoundSetting[] = ['scanner', 'all', 'none'];

const KEY = 'owned:sounds';
const DEFAULT_SETTING: SoundSetting = 'scanner';

export function isAllowed(tier: SoundTier, setting: SoundSetting): boolean {
  return setting === 'all' || (setting === 'scanner' && tier === 'scanner');
}

export function readSoundSetting(): SoundSetting {
  try {
    const saved = localStorage.getItem(KEY);

    return SOUND_SETTINGS.find(setting => setting === saved) ?? DEFAULT_SETTING;
  } catch {
    return DEFAULT_SETTING;
  }
}

export function saveSoundSetting(setting: SoundSetting): void {
  try {
    localStorage.setItem(KEY, setting);
  } catch (error) {
    console.error(error);
  }
}
