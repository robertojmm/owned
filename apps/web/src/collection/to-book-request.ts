import type { BookLabel, BookToCheck } from './types';

const MAX_LENGTH = 500;

export function toBookRequest({
  bookId,
  isbn,
  label,
}: BookToCheck & { label?: BookLabel }): object {
  return isbn || !label ? { bookId, isbn } : { bookId, label: toLabel(label) };
}

function toLabel({ title, coverUrl }: BookLabel): BookLabel {
  const isUsable = coverUrl?.startsWith('https://') && coverUrl.length <= MAX_LENGTH;

  return { title: title.slice(0, MAX_LENGTH), coverUrl: isUsable ? coverUrl : undefined };
}
