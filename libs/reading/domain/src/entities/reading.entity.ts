import type { Nullish } from '@owned/custom-types';
import { Entity, Uuid } from '@owned/domain-driven-design-domain';

import { InvalidReadingDatesException } from '../exceptions/invalid-reading-dates.exception';
import { InvalidReadingProgressException } from '../exceptions/invalid-reading-progress.exception';
import { ReadingDate } from '../value-objects/reading-date.value-object';
import { ReadingProgress } from '../value-objects/reading-progress.value-object';

export interface ReadingPrimitives {
  id: string;
  isFinished: boolean;
  startedOn?: Nullish<string>;
  finishedOn?: Nullish<string>;
  page?: Nullish<number>;
  pages?: Nullish<number>;
}

export class Reading extends Entity<Uuid> {
  private constructor(
    id: Uuid,
    readonly isFinished: boolean,
    readonly startedOn: Nullish<ReadingDate>,
    readonly finishedOn: Nullish<ReadingDate>,
    readonly progress?: ReadingProgress,
  ) {
    super(id);

    if (finishedOn && !isFinished) {
      throw new InvalidReadingDatesException('A reading in progress has no end date');
    }
    if (startedOn && finishedOn && startedOn.isAfter(finishedOn)) {
      throw new InvalidReadingDatesException('A reading cannot end before it starts');
    }
    if (progress && isFinished) {
      throw new InvalidReadingProgressException('A finished reading has no progress');
    }
  }

  static fromPrimitives({
    id,
    isFinished,
    startedOn,
    finishedOn,
    page,
    pages,
  }: ReadingPrimitives): Reading {
    return new Reading(
      Uuid.fromString(id),
      isFinished,
      startedOn ? ReadingDate.fromString(startedOn) : undefined,
      finishedOn ? ReadingDate.fromString(finishedOn) : undefined,
      toProgress(page, pages),
    );
  }

  get lastKnownDate(): Nullish<ReadingDate> {
    return this.finishedOn ?? this.startedOn;
  }

  isInFuture(now: Date): boolean {
    return [this.startedOn, this.finishedOn].some(date => date?.isInFuture(now));
  }

  toPrimitives(): ReadingPrimitives {
    return {
      id: this.id.toPrimitives(),
      isFinished: this.isFinished,
      startedOn: this.startedOn?.toPrimitives(),
      finishedOn: this.finishedOn?.toPrimitives(),
      ...this.progress?.toPrimitives(),
    };
  }
}

function toProgress(page: Nullish<number>, pages: Nullish<number>): ReadingProgress | undefined {
  if (page === undefined || page === null) {
    if (pages !== undefined && pages !== null) {
      throw new InvalidReadingProgressException('A page count needs the current page');
    }

    return undefined;
  }

  return ReadingProgress.fromPrimitives({ page, pages: pages ?? 0 });
}
