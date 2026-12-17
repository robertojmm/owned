import { Type } from '@sinclair/typebox';

import { type GetSchema, Schema } from '@owned/schema';

const UUID = Type.String({
  pattern: '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$',
});

const ENTRIES = Type.Array(
  Type.Object(
    {
      id: Type.String(),
      isbn: Type.Optional(Type.String({ description: 'Missing when the edition is unknown' })),
    },
    { additionalProperties: false },
  ),
);

export const BookRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      bookId: Type.Optional(UUID),
      isbn: Type.Optional(
        Type.String({ minLength: 1, maxLength: 30, description: 'Without it, any edition' }),
      ),
    },
    {
      additionalProperties: false,
      minProperties: 1,
      description: 'With just the ISBN, a book to be identified later on',
    },
  ),
);

export const PendingBooksResponseSchema = Schema.create(Type =>
  Type.Object({ ownedBooks: ENTRIES, wantedBooks: ENTRIES }, { additionalProperties: false }),
);

export const EntryParamsSchema = Schema.create(Type => Type.Object({ id: UUID }));

export const EntryResponseSchema = Schema.create(Type =>
  Type.Object({ id: Type.String() }, { additionalProperties: false }),
);

export const CheckResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      ownership: Type.Union([
        Type.Literal('this-edition'),
        Type.Literal('unknown-edition'),
        Type.Literal('another-edition'),
        Type.Literal('not-owned'),
      ]),
      isWanted: Type.Boolean(),
      ownedBooks: ENTRIES,
      wantedBooks: ENTRIES,
    },
    { additionalProperties: false },
  ),
);

export type BookRequest = GetSchema<typeof BookRequestSchema>;
export type EntryParams = GetSchema<typeof EntryParamsSchema>;
