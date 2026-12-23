import { Type } from '@sinclair/typebox';

import { MAX_REPORT_DETAIL_LENGTH, REPORT_REASONS } from '@owned/reading-application';
import {
  AVATAR_SEED_PATTERN,
  AVATAR_STYLES,
  MAX_BOOK_PAGES,
  MAX_RATING,
  MAX_REVIEW_LENGTH,
  MIN_RATING,
} from '@owned/reading-domain';
import { type GetSchema, Schema } from '@owned/schema';

const UUID = Type.String({
  pattern: '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$',
});
export const DAY = Type.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}$', examples: ['2026-12-19'] });
export const STARS = Type.Integer({ minimum: MIN_RATING, maximum: MAX_RATING });
export const PROGRESS = {
  page: Type.Optional(
    Type.Integer({ minimum: 0, maximum: MAX_BOOK_PAGES, description: 'The page it goes by' }),
  ),
  pages: Type.Optional(
    Type.Integer({
      minimum: 1,
      maximum: MAX_BOOK_PAGES,
      description: 'How many pages the book has',
    }),
  ),
};
export const REVIEW = Type.Object(
  {
    text: Type.String({ minLength: 1, maxLength: MAX_REVIEW_LENGTH * 2 }),
    hasSpoilers: Type.Boolean({ description: 'Hidden until the reader asks to see it' }),
  },
  { additionalProperties: false },
);
const READER = {
  username: Type.String(),
  name: Type.String(),
  avatar: Type.Object(
    {
      style: Type.Union(AVATAR_STYLES.map(style => Type.Literal(style))),
      seed: Type.String({ pattern: AVATAR_SEED_PATTERN.source }),
    },
    { additionalProperties: false },
  ),
};

export const BookParamsSchema = Schema.create(Type => Type.Object({ bookId: UUID }));

export const ReadingParamsSchema = Schema.create(Type => Type.Object({ bookId: UUID, id: UUID }));

export const ReadingRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      isFinished: Type.Boolean(),
      startedOn: Type.Optional(DAY),
      finishedOn: Type.Optional(DAY),
      ...PROGRESS,
    },
    {
      additionalProperties: false,
      description:
        'Any date may be left out when not known. Page and pages go together, only while in progress',
    },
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
          ...PROGRESS,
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

export const ReviewRequestSchema = Schema.create(() => REVIEW);

export const ReviewResponseSchema = Schema.create(() => REVIEW);

export const BookReadersResponseSchema = Schema.create(Type => {
  const reader = Type.Object(
    { ...READER, rating: Type.Optional(STARS) },
    { additionalProperties: false },
  );

  return Type.Object(
    {
      reading: Type.Array(reader, { description: 'A few, the most recent first' }),
      read: Type.Array(reader, { description: 'A few, the most recent first' }),
      readingCount: Type.Integer(),
      readCount: Type.Integer(),
    },
    {
      additionalProperties: false,
      description: 'Only readers who made their profile public, never the one who asks',
    },
  );
});

export const BookReviewsResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      own: Type.Optional(REVIEW),
      ownHelpfulCount: Type.Integer({ description: 'How many found the own review helpful' }),
      reviews: Type.Array(
        Type.Object(
          {
            id: Type.String({ description: 'Names the review, never its author' }),
            author: Type.Optional(
              Type.Object(READER, {
                additionalProperties: false,
                description: 'Missing when the reader keeps their profile private',
              }),
            ),
            rating: Type.Optional(STARS),
            text: Type.String(),
            hasSpoilers: Type.Boolean(),
            writtenAt: Type.String({ description: 'When it was last changed, as an ISO date' }),
            helpfulCount: Type.Integer({ description: 'How many readers found it helpful' }),
            isHelpful: Type.Boolean({ description: 'Whether the reader asking found it helpful' }),
          },
          { additionalProperties: false },
        ),
        { description: 'Those of other readers, the most helpful and then the newest first' },
      ),
    },
    { additionalProperties: false },
  ),
);

export const ReviewReportParamsSchema = Schema.create(Type => Type.Object({ reviewId: UUID }));

export const ReviewReportRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      reason: Type.Union(REPORT_REASONS.map(reason => Type.Literal(reason))),
      detail: Type.Optional(Type.String({ maxLength: MAX_REPORT_DETAIL_LENGTH })),
    },
    { additionalProperties: false },
  ),
);

export type ReviewReportParams = GetSchema<typeof ReviewReportParamsSchema>;
export type ReviewReportRequest = GetSchema<typeof ReviewReportRequestSchema>;
export type ReviewRequest = GetSchema<typeof ReviewRequestSchema>;
export type BookParams = GetSchema<typeof BookParamsSchema>;
export type ReadingParams = GetSchema<typeof ReadingParamsSchema>;
export type ReadingRequest = GetSchema<typeof ReadingRequestSchema>;
export type RatingRequest = GetSchema<typeof RatingRequestSchema>;
