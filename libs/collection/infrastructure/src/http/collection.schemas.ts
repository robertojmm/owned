import { Type } from '@sinclair/typebox';

import { MAX_BOOKS_AT_ONCE } from '@owned/collection-application';
import { type GetSchema, Schema } from '@owned/schema';

export const UUID = Type.String({
  pattern: '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$',
});

const ENTRIES = Type.Array(
  Type.Object(
    {
      id: Type.String(),
      isbn: Type.Optional(Type.String({ description: 'Missing when the edition is unknown' })),
      formats: Type.Optional(Type.Array(Type.String(), { description: 'Only in the collection' })),
    },
    { additionalProperties: false },
  ),
);

export const ISBN = Type.String({ minLength: 1, maxLength: 30 });

export const FORMATS = Type.Array(Type.Union([Type.Literal('paper'), Type.Literal('ebook')]), {
  minItems: 1,
  maxItems: 2,
  uniqueItems: true,
  description: 'How the reader keeps it; paper when not told',
});

export const LABEL = Type.Object(
  {
    title: Type.String({
      maxLength: 500,
      pattern: '^[^\\u0000]*[^\\s\\u0000][^\\u0000]*$',
    }),
    coverUrl: Type.Optional(Type.String({ maxLength: 500, pattern: '^https://[^\\s\\u0000]+$' })),
  },
  { additionalProperties: false, description: 'How to list it while its edition is unknown' },
);

export const BookRequestSchema = Schema.create(Type =>
  Type.Union([
    Type.Object(
      {
        bookId: UUID,
        isbn: Type.Optional(ISBN),
        label: Type.Optional(LABEL),
        formats: Type.Optional(FORMATS),
      },
      { additionalProperties: false, description: 'Without an ISBN, any edition' },
    ),
    Type.Object(
      { isbn: ISBN, formats: Type.Optional(FORMATS) },
      { additionalProperties: false, description: 'A book to be identified later on' },
    ),
  ]),
);

export const BooksByIsbnRequestSchema = Schema.create(Type =>
  Type.Object(
    { isbns: Type.Array(ISBN, { minItems: 1, maxItems: MAX_BOOKS_AT_ONCE }) },
    { additionalProperties: false },
  ),
);

export const BooksByIsbnResponseSchema = Schema.create(Type =>
  Type.Array(
    Type.Object(
      {
        isbn: Type.String({ description: 'As it was sent' }),
        status: Type.Union(
          [
            Type.Literal('added'),
            Type.Literal('pending'),
            Type.Literal('already-owned'),
            Type.Literal('invalid'),
          ],
          {
            description:
              'Added when the catalog knew it; pending when it will be identified in the background',
          },
        ),
        id: Type.Optional(Type.String({ description: 'Missing when it was not kept' })),
      },
      { additionalProperties: false },
    ),
  ),
);

export const CheckRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      bookId: Type.Optional(UUID),
      isbn: Type.Optional(ISBN),
    },
    { additionalProperties: false, minProperties: 1 },
  ),
);

export const ShelfResponseSchema = Schema.create(Type =>
  Type.Array(
    Type.Object(
      {
        bookId: Type.Optional(Type.String({ description: 'Missing until it is identified' })),
        title: Type.Optional(Type.String({ description: 'As printed in the newest edition' })),
        originalTitle: Type.Optional(Type.String()),
        authors: Type.Array(Type.String()),
        isManual: Type.Boolean({ description: 'Added by hand' }),
        coverUrl: Type.Optional(Type.String()),
        addedAt: Type.String(),
        entries: Type.Array(
          Type.Object(
            {
              id: Type.String(),
              isbn: Type.Optional(Type.String()),
              publisher: Type.Optional(Type.String()),
              publishedYear: Type.Optional(Type.Integer()),
              formats: Type.Optional(FORMATS),
            },
            { additionalProperties: false },
          ),
        ),
      },
      { additionalProperties: false },
    ),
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
      formats: Type.Array(Type.Union([Type.Literal('paper'), Type.Literal('ebook')]), {
        description: 'Those of every edition owned; none when not owned',
      }),
      ownedBooks: ENTRIES,
      wantedBooks: ENTRIES,
    },
    { additionalProperties: false },
  ),
);

export type BooksByIsbnRequest = GetSchema<typeof BooksByIsbnRequestSchema>;
export type BookRequest = GetSchema<typeof BookRequestSchema>;
export type CheckRequest = GetSchema<typeof CheckRequestSchema>;
export type EntryParams = GetSchema<typeof EntryParamsSchema>;
