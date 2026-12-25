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
const KIND = Type.Union([Type.Literal('change'), Type.Literal('share')], {
  description: 'A change to the common catalog, or a book added by hand to share in it',
});
const EDITION_WITH_ISBN = Type.Object(
  { isbn: Type.String(), ...EDITION_VALUES.properties },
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

export const ProposeBookRequestSchema = Schema.create(Type =>
  Type.Object(
    { bookId: UUID, comment: Type.Optional(REASON) },
    { additionalProperties: false, description: 'A book the reader added by hand' },
  ),
);

export const SharingRequestSchema = Schema.create(Type =>
  Type.Object({ bookId: UUID }, { additionalProperties: false }),
);

export const SharingResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      alreadyCommon: Type.Array(
        Type.Object(
          { isbn: Type.String(), bookId: Type.String(), bookTitle: Type.String() },
          { additionalProperties: false },
        ),
        { description: 'Its editions the common catalog already has, which keep it from sharing' },
      ),
    },
    { additionalProperties: false },
  ),
);

export const AcceptSuggestionRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      book: Type.Optional(BOOK_FIELDS),
      edition: Type.Optional(EDITION_FIELDS),
      editions: Type.Optional(
        Type.Array(Type.Object({ isbn: ISBN, ...EDITION_FIELDS.properties }), {
          maxItems: 50,
          description: 'For a book to share, its editions as the reviewer left them',
        }),
      ),
    },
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
        kind: KIND,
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
            kind: KIND,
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
            editions: Type.Optional(Type.Array(EDITION_WITH_ISBN)),
            duplicates: Type.Optional(
              Type.Array(
                Type.Object(
                  {
                    bookId: Type.String(),
                    title: Type.String(),
                    authors: Type.Array(Type.String()),
                  },
                  { additionalProperties: false },
                ),
                { description: 'Common books that could be the same one' },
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
export type ProposeBookRequest = GetSchema<typeof ProposeBookRequestSchema>;
export type SharingRequest = GetSchema<typeof SharingRequestSchema>;
