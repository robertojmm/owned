import type { Nullish } from '@owned/custom-types';

const MAX_LENGTH = 5_000;
const SEPARATOR = /^\s*[-=_*]{3,}\s*$/;
const REFERENCE = /^\s*\[[^\]]+\]:\s*\S+.*$/;

export function cleanDescription(text: Nullish<string>): Nullish<string> {
  if (!text) {
    return undefined;
  }

  const lines = text.normalize('NFC').replace(/\r\n?/g, '\n').split('\n');
  const end = lines.findIndex(line => SEPARATOR.test(line));
  const kept = (end === -1 ? lines : lines.slice(0, end)).filter(line => !REFERENCE.test(line));
  const paragraphs = kept
    .join('\n')
    .replace(/\(\s*\[source\]\s*\[[^\]]*\]\s*\)/gi, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/(\*\*|__)/g, '')
    .replace(/^#+\s*/gm, '')
    .split(/\n\s*\n/)
    .map(paragraph => paragraph.replace(/\s+/gu, ' ').trim())
    .filter(Boolean);
  const description = paragraphs.join('\n\n');

  return description ? shorten(description) : undefined;
}

function shorten(text: string): string {
  if (text.length <= MAX_LENGTH) {
    return text;
  }

  const cut = text.slice(0, MAX_LENGTH);

  return `${cut.slice(0, cut.lastIndexOf(' ')).trimEnd()}…`;
}
