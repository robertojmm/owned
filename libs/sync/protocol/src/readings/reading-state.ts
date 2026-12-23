export interface ReadingDates {
  isFinished: boolean;
  startedOn?: string;
  finishedOn?: string;
  page?: number;
  pages?: number;
}

export interface ReadingState {
  key: string;
  bookId: string;
  value: ReadingDates | number | null;
  hlc: string;
}

export function createReadingKey(bookId: string, readingId: string): string {
  return `${createReadingKeyPrefix(bookId)}${readingId}`;
}

export function createReadingKeyPrefix(bookId: string): string {
  return `reading:${bookId}:`;
}

export function createRatingKey(bookId: string): string {
  return `rating:${bookId}`;
}

export function toReadingDates({
  isFinished,
  startedOn,
  finishedOn,
  page,
  pages,
}: {
  isFinished: boolean;
  startedOn?: string | null;
  finishedOn?: string | null;
  page?: number | null;
  pages?: number | null;
}): ReadingDates {
  return {
    isFinished,
    ...(startedOn && { startedOn }),
    ...(finishedOn && { finishedOn }),
    ...(typeof page === 'number' && typeof pages === 'number' && { page, pages }),
  };
}
