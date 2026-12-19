import type { Nullish } from '@owned/custom-types';
import { Entity, Uuid } from '@owned/domain-driven-design-domain';

import { InvalidReadingDatesException } from '../exceptions/invalid-reading-dates.exception';
import { ReadingDate } from '../value-objects/reading-date.value-object';

export interface ReadingPrimitives {
  id: string;
  isFinished: boolean;
  startedOn?: Nullish<string>;
  finishedOn?: Nullish<string>;
}

export class Reading extends Entity<Uuid> {
  private constructor(
    id: Uuid,
    readonly isFinished: boolean,
    readonly startedOn: Nullish<ReadingDate>,
    readonly finishedOn: Nullish<ReadingDate>,
  ) {
    super(id);

    if (finishedOn && !isFinished) {
      throw new InvalidReadingDatesException('A reading in progress has no end date');
    }
    if (startedOn && finishedOn && startedOn.isAfter(finishedOn)) {
      throw new InvalidReadingDatesException('A reading cannot end before it starts');
    }
  }

  static fromPrimitives({ id, isFinished, startedOn, finishedOn }: ReadingPrimitives): Reading {
    return new Reading(
      Uuid.fromString(id),
      isFinished,
      startedOn ? ReadingDate.fromString(startedOn) : undefined,
      finishedOn ? ReadingDate.fromString(finishedOn) : undefined,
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
    };
  }
}
