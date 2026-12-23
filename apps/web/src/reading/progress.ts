import { type ReadingPrimitives, ReadingProgress } from '@owned/reading-domain';

export interface ProgressView {
  page: number;
  pages: number;
  percent: number;
  isAtTheEnd: boolean;
}

export function progressOf({ page, pages }: ReadingPrimitives): ProgressView | undefined {
  if (typeof page !== 'number' || typeof pages !== 'number') {
    return undefined;
  }

  const progress = ReadingProgress.fromPrimitives({ page, pages });

  return { page, pages, percent: progress.percent, isAtTheEnd: progress.isAtTheEnd };
}
