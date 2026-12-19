import { Type } from '@sinclair/typebox';

import { MAX_RATING, MIN_RATING } from '@owned/reading-domain';
import { type GetSchema, Schema } from '@owned/schema';

const UUID = Type.String({
  pattern: '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$',
});
export const DAY = Type.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$', examples: ['2026-12-19'] });
export const STARS = Type.Integer({ minimum: MIN_RATING, maximum: MAX_RATING });

export const BookParamsSchema = Schema.create(Type => Type.Object({ bookId: UUID }));

export const ReadingParamsSchema = Schema.create(Type => Type.Object({ bookId: UUID, id: UUID }));

export const ReadingRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      isFinished: Type.Boolean(),
      startedOn: Type.Optional(DAY),
      finishedOn: Type.Optional(DAY),
    },
    { additionalProperties: false, description: 'Any date may be left out when not known' },
  ),
);

export const RatingRequestSchema = Schema.create(Type =>
  Type.Object({ rating: STARS }, { additionalProperties: false }),
);

const HISTORY = Type.Object(
  {
    bookId: Type.String(),
    status: Type.Union([Type.Literal('to-read'), Type.Literal('reading'), Type.Literal('read')]),
    rating: Type.Optional(STARS),
    readings: Type.Array(
      Type.Object(
        {
          id: Type.String(),
          isFinished: Type.Boolean(),
          startedOn: Type.Optional(DAY),
          finishedOn: Type.Optional(DAY),
        },
        { additionalProperties: false },
      ),
      { description: 'The one in progress first, and then the most recent' },
    ),
  },
  { additionalProperties: false },
);

export const ReadingHistoryResponseSchema = Schema.create(() => HISTORY);

export const ReadingHistoriesResponseSchema = Schema.create(Type => Type.Array(HISTORY));

export const ReadingStatsResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      averageRating: Type.Optional(Type.Number({ description: 'Missing until somebody rates it' })),
      ratingCount: Type.Integer(),
      ratings: Type.Array(Type.Integer(), {
        minItems: MAX_RATING,
        maxItems: MAX_RATING,
        description: 'How many readers gave it one star, two stars, and so on',
      }),
      readingCount: Type.Integer({ description: 'Readers who are on it now' }),
      readCount: Type.Integer({ description: 'Readers who have finished it, at least once' }),
    },
    { additionalProperties: false },
  ),
);

export type BookParams = GetSchema<typeof BookParamsSchema>;
export type ReadingParams = GetSchema<typeof ReadingParamsSchema>;
export type ReadingRequest = GetSchema<typeof ReadingRequestSchema>;
export type RatingRequest = GetSchema<typeof RatingRequestSchema>;
