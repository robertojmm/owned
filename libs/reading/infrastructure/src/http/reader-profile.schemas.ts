import { Type } from '@sinclair/typebox';

import { AVATAR_SEED_PATTERN, AVATAR_STYLES } from '@owned/reading-domain';
import { type GetSchema, Schema } from '@owned/schema';

import { REVIEW, STARS } from './reading.schemas';

export const AVATAR = Type.Object(
  {
    style: Type.Union(AVATAR_STYLES.map(style => Type.Literal(style))),
    seed: Type.String({ pattern: AVATAR_SEED_PATTERN.source, examples: ['k3x9'] }),
  },
  { additionalProperties: false, description: 'Drawn on the device, from the style and the seed' },
);

export const ReaderProfileRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      avatar: AVATAR,
      isPublic: Type.Boolean({ description: 'Whether other readers can see the profile' }),
    },
    { additionalProperties: false },
  ),
);

export const ReaderProfileResponseSchema = Schema.create(() =>
  ReaderProfileRequestSchema.getSchema(),
);

export const PublicProfileParamsSchema = Schema.create(Type =>
  Type.Object({ username: Type.String({ pattern: '^[A-Za-z0-9_.]{1,64}$' }) }),
);

export const YearInReviewParamsSchema = Schema.create(Type =>
  Type.Object({
    username: Type.String({ pattern: '^[A-Za-z0-9_.]{1,64}$' }),
    year: Type.String({ pattern: '^(19|20)\\d{2}$', examples: ['2026'] }),
  }),
);

const GOAL_PROGRESS = {
  target: Type.Integer({ description: 'Books to finish in the year' }),
  finishedCount: Type.Integer({ description: 'Readings finished in the year, rereads included' }),
};

const BOOK = Type.Object(
  {
    bookId: Type.String(),
    title: Type.String(),
    authors: Type.Array(Type.String()),
    coverUrl: Type.Optional(Type.String()),
    rating: Type.Optional(STARS),
    review: Type.Optional(REVIEW),
  },
  { additionalProperties: false },
);

const SHARED_RATING = Type.Object(
  { bookId: Type.String(), title: Type.String(), theirs: STARS, mine: STARS },
  { additionalProperties: false },
);

export const PublicProfileResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      username: Type.String({ description: 'As it goes in the address of the profile' }),
      name: Type.String(),
      avatar: AVATAR,
      memberSince: Type.String({ description: 'When the reader signed up, as an ISO date' }),
      isPublic: Type.Boolean({ description: 'False only when its owner looks at it' }),
      isOwn: Type.Boolean(),
      ownedCount: Type.Integer(),
      readCount: Type.Integer({ description: 'Books read at least once, private ones included' }),
      reading: Type.Array(BOOK, { description: 'The books being read now' }),
      read: Type.Array(BOOK, { description: 'The most recently finished first' }),
      affinity: Type.Optional(
        Type.Object(
          {
            percent: Type.Integer({ minimum: 0, maximum: 100 }),
            commonCount: Type.Integer({ description: 'Books both readers have rated' }),
            agreed: Type.Array(SHARED_RATING, { description: 'Rated the same, a few of them' }),
            disagreed: Type.Array(SHARED_RATING, {
              description: 'Two stars apart or more, the furthest first',
            }),
          },
          {
            additionalProperties: false,
            description: 'How much the ratings agree; only for others, with three books in common',
          },
        ),
      ),
      goal: Type.Optional(
        Type.Object(
          { year: Type.Integer(), ...GOAL_PROGRESS },
          { additionalProperties: false, description: 'The reading goal of this year, if any' },
        ),
      ),
    },
    { additionalProperties: false },
  ),
);

const YEAR_BOOK = {
  bookId: Type.String(),
  title: Type.String(),
  authors: Type.Array(Type.String()),
  coverUrl: Type.Optional(Type.String()),
};

const TIMED_BOOK = Type.Object(
  {
    ...YEAR_BOOK,
    days: Type.Integer({
      description: 'From the day it was started to the day it was finished, both counted',
    }),
  },
  { additionalProperties: false, description: 'Only for their owner' },
);

export const YearInReviewResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      username: Type.String(),
      name: Type.String(),
      avatar: AVATAR,
      isOwn: Type.Boolean(),
      year: Type.Integer(),
      years: Type.Array(Type.Integer(), {
        description: 'Years with books finished, the latest first',
      }),
      readCount: Type.Integer({ description: 'Books finished in the year, private ones included' }),
      previousYearCount: Type.Optional(Type.Integer()),
      addedCount: Type.Integer({ description: 'Books that came into the collection in the year' }),
      rereadCount: Type.Integer(),
      undatedCount: Type.Optional(
        Type.Integer({ description: 'Readings finished on no given day; only for their owner' }),
      ),
      months: Type.Array(Type.Integer(), { minItems: 12, maxItems: 12 }),
      pages: Type.Optional(
        Type.Object(
          {
            total: Type.Integer(),
            bookCount: Type.Integer({ description: 'Readings whose edition tells its pages' }),
          },
          { additionalProperties: false },
        ),
      ),
      pendingPageCount: Type.Integer({
        description: 'Readings whose pages are being looked up; asking again later may add them',
      }),
      averageRating: Type.Optional(Type.Number()),
      favorites: Type.Array(Type.Object(YEAR_BOOK, { additionalProperties: false })),
      topAuthor: Type.Optional(
        Type.Object(
          { name: Type.String(), count: Type.Integer() },
          { additionalProperties: false },
        ),
      ),
      fastest: Type.Optional(TIMED_BOOK),
      longest: Type.Optional(TIMED_BOOK),
      books: Type.Array(
        Type.Object(
          {
            ...YEAR_BOOK,
            finishedOn: Type.Optional(Type.String({ description: 'Only for their owner' })),
            rating: Type.Optional(STARS),
          },
          { additionalProperties: false },
        ),
        { description: 'In the order they were finished; private ones only for their owner' },
      ),
      goal: Type.Optional(
        Type.Object(GOAL_PROGRESS, {
          additionalProperties: false,
          description: 'The reading goal of the year, if any',
        }),
      ),
    },
    { additionalProperties: false },
  ),
);

export type ReaderProfileRequest = GetSchema<typeof ReaderProfileRequestSchema>;
export type PublicProfileParams = GetSchema<typeof PublicProfileParamsSchema>;
export type YearInReviewParams = GetSchema<typeof YearInReviewParamsSchema>;
