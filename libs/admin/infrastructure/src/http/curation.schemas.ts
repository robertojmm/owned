import { Type } from '@sinclair/typebox';

import { type GetSchema, Schema } from '@owned/schema';

import { BOOK_FIELDS, EDITION_FIELDS, PAGE, REASON, UUID } from './admin.schemas';

const ISBN = Type.String({ pattern: '^[0-9A-Za-z-]{1,30}$' });
const WHEN = Type.String({ description: 'An ISO date' });
const BOOK_VALUES = Type.Object(
  { title: Type.String(), authors: Type.Array(Type.String()) },
  { additionalProperties: false },
);
const EDITION_VALUES = Type.Object(
  {
    title: Type.String(),
    subtitle: Type.Union([Type.String(), Type.Null()]),
    publisher: Type.Union([Type.String(), Type.Null()]),
    publishedYear: Type.Union([Type.Integer(), Type.Null()]),
    language: Type.Union([Type.String(), Type.Null()]),
  },
  { additionalProperties: false },
);
const CHANGES = Type.Object(
  {
    book: Type.Optional(Type.Partial(BOOK_VALUES)),
    edition: Type.Optional(Type.Partial(EDITION_VALUES)),
  },
  { additionalProperties: false, description: 'Only the fields that would change' },
);

export const SuggestionParamsSchema = Schema.create(Type => Type.Object({ suggestionId: UUID }));

export const MySuggestionsRequestSchema = Schema.create(Type =>
  Type.Object({ bookId: UUID }, { additionalProperties: false }),
);

export const SuggestChangeRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      bookId: UUID,
      isbn: Type.Optional(ISBN),
      book: Type.Optional(BOOK_FIELDS),
      edition: Type.Optional(EDITION_FIELDS),
      comment: Type.Optional(REASON),
    },
    {
      additionalProperties: false,
      description: 'The whole form as the reader left it; only what differs is kept',
    },
  ),
);

export const AcceptSuggestionRequestSchema = Schema.create(Type =>
  Type.Object(
    { book: Type.Optional(BOOK_FIELDS), edition: Type.Optional(EDITION_FIELDS) },
    {
      additionalProperties: false,
      description: 'What the reviewer changed before accepting; nothing to accept it as it came',
    },
  ),
);

export const RejectSuggestionRequestSchema = Schema.create(Type =>
  Type.Object({ reason: Type.Optional(REASON) }, { additionalProperties: false }),
);

export const ReviewPageRequestSchema = Schema.create(Type =>
  Type.Object({ page: Type.Optional(PAGE) }, { additionalProperties: false }),
);

export const SuggestionCreatedResponseSchema = Schema.create(Type =>
  Type.Object({ id: Type.String() }, { additionalProperties: false }),
);

export const MySuggestionsResponseSchema = Schema.create(Type =>
  Type.Array(
    Type.Object(
      {
        id: Type.String(),
        isbn: Type.Optional(Type.String()),
        changes: CHANGES,
        comment: Type.Optional(Type.String()),
        createdAt: WHEN,
      },
      { additionalProperties: false },
    ),
  ),
);

export const SuggestionsResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      items: Type.Array(
        Type.Object(
          {
            id: Type.String(),
            username: Type.String(),
            bookId: Type.String(),
            bookTitle: Type.String(),
            isbn: Type.Optional(Type.String()),
            comment: Type.Optional(Type.String()),
            createdAt: WHEN,
            isStale: Type.Boolean({
              description: 'Whether what it changes was changed since it was sent',
            }),
            book: Type.Optional(
              Type.Object(
                { current: BOOK_VALUES, proposed: Type.Partial(BOOK_VALUES) },
                { additionalProperties: false },
              ),
            ),
            edition: Type.Optional(
              Type.Object(
                { current: EDITION_VALUES, proposed: Type.Partial(EDITION_VALUES) },
                { additionalProperties: false },
              ),
            ),
          },
          { additionalProperties: false },
        ),
      ),
      total: Type.Integer(),
      page: Type.Integer(),
      pageSize: Type.Integer(),
    },
    { additionalProperties: false },
  ),
);

export const PendingSuggestionsResponseSchema = Schema.create(Type =>
  Type.Object({ count: Type.Integer() }, { additionalProperties: false }),
);

export type SuggestionParams = GetSchema<typeof SuggestionParamsSchema>;
export type MySuggestionsRequest = GetSchema<typeof MySuggestionsRequestSchema>;
export type SuggestChangeRequest = GetSchema<typeof SuggestChangeRequestSchema>;
export type AcceptSuggestionRequest = GetSchema<typeof AcceptSuggestionRequestSchema>;
export type RejectSuggestionRequest = GetSchema<typeof RejectSuggestionRequestSchema>;
export type ReviewPageRequest = GetSchema<typeof ReviewPageRequestSchema>;
