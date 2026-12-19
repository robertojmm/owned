export interface ReadingDates {
  isFinished: boolean;
  startedOn?: string;
  finishedOn?: string;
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
}: {
  isFinished: boolean;
  startedOn?: string | null;
  finishedOn?: string | null;
}): ReadingDates {
  return {
    isFinished,
    ...(startedOn && { startedOn }),
    ...(finishedOn && { finishedOn }),
  };
}
