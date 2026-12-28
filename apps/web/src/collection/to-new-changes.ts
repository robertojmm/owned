import { findOnShelves, type Shelves } from './check-shelves';
import type { BookDetails, BookLabel, BookToCheck, CollectionChange, NewChange } from './types';

const MAX_LENGTH = 500;

export function toNewChanges(change: CollectionChange, shelves?: Shelves): NewChange[] {
  if ('entries' in change) {
    const list = change.type === 'disown' ? 'owned' : 'wanted';

    return change.entries.map(({ bookId, isbn }) => ({ type: 'remove', list, bookId, isbn }));
  }

  const { type, bookId, isbn, label, formats } = change;

  return [
    {
      type: 'add',
      list: type === 'own' ? 'owned' : 'wanted',
      bookId,
      isbn,
      label: isbn ? undefined : toLabel(label),
      ...(type === 'own' && formats && { formats }),
      book: describeBook({ bookId, isbn }, label, shelves),
    },
  ];
}

export function describeBook(
  { bookId, isbn }: BookToCheck,
  label?: BookLabel,
  shelves?: Shelves,
): BookDetails {
  const kept = shelves && findOnShelves(shelves, { bookId, isbn });
  const entry = kept?.entries.find(entry => entry.isbn === isbn);

  return {
    title: label?.title || kept?.title,
    originalTitle: kept?.originalTitle,
    authors: kept?.authors ?? [],
    isManual: kept?.isManual ?? false,
    coverUrl: label?.coverUrl ?? kept?.coverUrl,
    publisher: entry?.publisher,
    publishedYear: entry?.publishedYear,
  };
}

function toLabel(label?: BookLabel): BookLabel | undefined {
  if (!label?.title.trim()) {
    return undefined;
  }

  const { title, coverUrl } = label;
  const isUsable = coverUrl?.startsWith('https://') && coverUrl.length <= MAX_LENGTH;

  return { title: title.slice(0, MAX_LENGTH), coverUrl: isUsable ? coverUrl : undefined };
}
