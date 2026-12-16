import type { Nullish } from '@owned/custom-types';

export function cleanText(text: Nullish<string>): Nullish<string> {
  return text?.normalize('NFC').replace(/\s+/gu, ' ').trim() || undefined;
}
