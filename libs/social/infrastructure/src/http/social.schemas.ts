import { Type } from '@sinclair/typebox';

import { AVATAR_SEED_PATTERN, AVATAR_STYLES, MAX_RATING, MIN_RATING } from '@owned/reading-domain';
import { type GetSchema, Schema } from '@owned/schema';

const READER = Type.Object(
  {
    username: Type.String(),
    name: Type.String(),
    avatar: Type.Object(
      {
        style: Type.Union(AVATAR_STYLES.map(style => Type.Literal(style))),
        seed: Type.String({ pattern: AVATAR_SEED_PATTERN.source }),
      },
      { additionalProperties: false },
    ),
  },
  { additionalProperties: false },
);
const FOLLOW_LIST = Type.Object(
  {
    shown: Type.Array(READER, { description: 'Only readers with a public profile' }),
    hiddenCount: Type.Integer({ description: 'Readers left out, whose profile is private' }),
  },
  { additionalProperties: false },
);
const BOOK = Type.Object(
  {
    id: Type.String(),
    title: Type.String(),
    authors: Type.Array(Type.String()),
    coverUrl: Type.Optional(Type.String()),
  },
  { additionalProperties: false },
);
const ACTIVITY = Type.Object(
  {
    reader: READER,
    book: BOOK,
    status: Type.Union([Type.Literal('reading'), Type.Literal('finished')]),
    percent: Type.Optional(
      Type.Integer({
        minimum: 0,
        maximum: 100,
        description: 'How much of it is read, while reading',
      }),
    ),
    rating: Type.Optional(Type.Integer({ minimum: MIN_RATING, maximum: MAX_RATING })),
    review: Type.Optional(
      Type.Object(
        { text: Type.String(), hasSpoilers: Type.Boolean() },
        { additionalProperties: false },
      ),
    ),
    at: Type.String({ description: 'When the reader wrote it down, as an ISO date' }),
  },
  { additionalProperties: false },
);

export const ReaderParamsSchema = Schema.create(Type =>
  Type.Object({ username: Type.String({ pattern: '^[A-Za-z0-9_.]{1,64}$' }) }),
);
export type ReaderParams = GetSchema<typeof ReaderParamsSchema>;

export const ActivityQuerySchema = Schema.create(Type =>
  Type.Object(
    {
      before: Type.Optional(
        Type.String({ pattern: '^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d{1,6})?Z$' }),
      ),
    },
    { additionalProperties: false },
  ),
);
export type ActivityQuery = GetSchema<typeof ActivityQuerySchema>;

export const FollowStatusResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      followerCount: Type.Integer(),
      followingCount: Type.Integer(),
      isFollowing: Type.Boolean(),
      isOwn: Type.Boolean({ description: 'Whether it is the profile of the reader asking' }),
    },
    { additionalProperties: false },
  ),
);

export const FollowsResponseSchema = Schema.create(Type =>
  Type.Object({ following: FOLLOW_LIST, followers: FOLLOW_LIST }, { additionalProperties: false }),
);
export type FollowsResponse = GetSchema<typeof FollowsResponseSchema>;

export const ActivityPageResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      items: Type.Array(ACTIVITY),
      nextBefore: Type.Optional(
        Type.String({ description: 'Asks for the next page, as an ISO date' }),
      ),
    },
    { additionalProperties: false },
  ),
);
export type ActivityPageResponse = GetSchema<typeof ActivityPageResponseSchema>;

export const RecentActivityResponseSchema = Schema.create(Type => Type.Array(ACTIVITY));
export type RecentActivityResponse = GetSchema<typeof RecentActivityResponseSchema>;

export const DiscoveryResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      similar: Type.Array(
        Type.Object(
          {
            reader: READER,
            percent: Type.Integer({ description: 'How alike their ratings are' }),
            commonCount: Type.Integer({ description: 'Books both have rated' }),
          },
          { additionalProperties: false },
        ),
        { description: 'Public readers not followed who rate alike, the most alike first' },
      ),
      recommendations: Type.Array(
        Type.Object(
          {
            book: BOOK,
            raters: Type.Array(READER, { description: 'Some of those who rated it highly' }),
            raterCount: Type.Integer(),
            average: Type.Number(),
          },
          { additionalProperties: false },
        ),
        {
          description:
            'Books rated 4 or 5 by readers followed or alike, which the reader neither owns nor wants',
        },
      ),
    },
    { additionalProperties: false },
  ),
);
export type DiscoveryResponse = GetSchema<typeof DiscoveryResponseSchema>;
