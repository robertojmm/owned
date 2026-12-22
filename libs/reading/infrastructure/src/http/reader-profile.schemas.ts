import { Type } from '@sinclair/typebox';

import { AVATAR_SEED_PATTERN, AVATAR_STYLES } from '@owned/reading-domain';
import { type GetSchema, Schema } from '@owned/schema';

import { STARS } from './reading.schemas';

const AVATAR = Type.Object(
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

const BOOK = Type.Object(
  {
    bookId: Type.String(),
    title: Type.String(),
    authors: Type.Array(Type.String()),
    coverUrl: Type.Optional(Type.String()),
    rating: Type.Optional(STARS),
  },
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
    },
    { additionalProperties: false },
  ),
);

export type ReaderProfileRequest = GetSchema<typeof ReaderProfileRequestSchema>;
export type PublicProfileParams = GetSchema<typeof PublicProfileParamsSchema>;
