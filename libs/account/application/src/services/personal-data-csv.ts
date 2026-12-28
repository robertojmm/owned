import type {
  CollectionEntryView,
  PersonalDataView,
  ReadingView,
} from '../views/personal-data-view';

export const CSV_COLUMNS = [
  'Title',
  'Authors',
  'ISBN',
  'Shelf',
  'Format',
  'Date Added',
  'Reading Status',
  'Date Started',
  'Date Finished',
  'Read Count',
  'Rating',
  'Review',
] as const;

const FORMULA_START = /^[=+\-@\t\r]/;

interface Row {
  title: string;
  authors: string[];
  isbn: string;
  shelf: string;
  format: string;
  addedOn: string;
  bookId: string | null;
}

export function toCsv(data: PersonalDataView): string {
  const rows: Row[] = [
    ...data.owned.map(entry => toRow(entry, 'owned')),
    ...data.wanted.map(entry => toRow(entry, 'wanted')),
  ];
  const listed = new Set(rows.map(row => row.bookId));

  for (const book of [...data.readings, ...data.ratings, ...data.reviews]) {
    if (!listed.has(book.bookId)) {
      listed.add(book.bookId);
      rows.push({ ...book, isbn: '', shelf: '', format: '', addedOn: '' });
    }
  }

  const lines = rows.map(row => {
    const readings = row.bookId ? data.readings.filter(({ bookId }) => bookId === row.bookId) : [];
    const shown = shownReading(readings);
    const rating = data.ratings.find(({ bookId }) => bookId === row.bookId);
    const review = data.reviews.find(({ bookId }) => bookId === row.bookId);

    return [
      row.title,
      row.authors.join(', '),
      row.isbn,
      row.shelf,
      row.format,
      row.addedOn,
      shown ? (shown.isFinished ? 'read' : 'reading') : '',
      shown?.startedOn ?? '',
      shown?.finishedOn ?? '',
      String(readings.filter(({ isFinished }) => isFinished).length || ''),
      rating ? String(rating.stars) : '',
      review?.text ?? '',
    ];
  });

  return [[...CSV_COLUMNS], ...lines].map(cells => cells.map(toCell).join(',')).join('\r\n');
}

function toRow(entry: CollectionEntryView, shelf: string): Row {
  return {
    title: entry.editionTitle ?? entry.title ?? '',
    authors: entry.authors,
    isbn: entry.isbn ?? '',
    shelf,
    format: entry.formats?.join(', ') ?? '',
    addedOn: entry.addedAt.slice(0, 10),
    bookId: entry.bookId,
  };
}

function shownReading(readings: ReadingView[]): ReadingView | undefined {
  const current = readings.find(({ isFinished }) => !isFinished);

  if (current) {
    return current;
  }

  return [...readings].sort((one, other) =>
    (other.finishedOn ?? '').localeCompare(one.finishedOn ?? ''),
  )[0];
}

function toCell(value: string): string {
  const safe = FORMULA_START.test(value) ? `'${value}` : value;

  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}
