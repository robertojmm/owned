import { Type } from '@sinclair/typebox';

import { ADMIN_ACTIONS, COVER_FILTERS } from '@owned/admin-application';
import { REVIEW_RULES } from '@owned/notifications-application';
import { type GetSchema, Schema } from '@owned/schema';

export const UUID = Type.String({
  pattern: '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$',
});
export const PAGE = Type.String({ pattern: '^[1-9][0-9]{0,4}$', examples: ['1'] });
export const REASON = Type.String({ maxLength: 500 });
const WHEN = Type.String({ description: 'An ISO date' });

export const ReaderParamsSchema = Schema.create(Type => Type.Object({ userId: UUID }));

export const ReportedReviewParamsSchema = Schema.create(Type => Type.Object({ reviewId: UUID }));

export const ReviewParamsSchema = Schema.create(Type =>
  Type.Object({ userId: UUID, bookId: UUID }),
);

export const ReadersRequestSchema = Schema.create(Type =>
  Type.Object(
    { q: Type.Optional(Type.String({ maxLength: 64 })), page: Type.Optional(PAGE) },
    { additionalProperties: false },
  ),
);

export const PageRequestSchema = Schema.create(Type =>
  Type.Object({ page: Type.Optional(PAGE) }, { additionalProperties: false }),
);

export const ReasonRequestSchema = Schema.create(Type =>
  Type.Object({ reason: Type.Optional(REASON) }, { additionalProperties: false }),
);

export const TakeDownRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      rule: Type.Union(
        REVIEW_RULES.map(rule => Type.Literal(rule)),
        { description: 'The rule the review breaks, told to its author' },
      ),
      reason: Type.Optional(REASON),
    },
    { additionalProperties: false },
  ),
);

export const RemoveReaderRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      username: Type.String({
        minLength: 1,
        maxLength: 64,
        description: 'The username of the reader, typed to confirm',
      }),
      reason: Type.Optional(REASON),
    },
    { additionalProperties: false },
  ),
);

const ACTION = Type.Object({
  id: Type.String(),
  adminName: Type.String(),
  action: Type.Union(ADMIN_ACTIONS.map(action => Type.Literal(action))),
  targetName: Type.String(),
  detail: Type.Optional(Type.String()),
  createdAt: WHEN,
});

const COUNT = Type.Integer({ minimum: 0 });

export const OverviewResponseSchema = Schema.create(Type =>
  Type.Object({
    readerCount: COUNT,
    demoCount: COUNT,
    bannedCount: COUNT,
    activeLastWeek: COUNT,
    activeLastMonth: COUNT,
    catalogBookCount: COUNT,
    pendingBookCount: COUNT,
    publicProfileCount: COUNT,
    reviewCount: COUNT,
    pendingReportCount: COUNT,
    signUps: Type.Array(
      Type.Object({ weekStart: Type.String({ examples: ['2026-12-21'] }), count: COUNT }),
    ),
    latestActions: Type.Array(ACTION),
  }),
);

function pageOf<Item extends ReturnType<typeof Type.Object>>(item: Item) {
  return Type.Object({
    items: Type.Array(item),
    total: COUNT,
    page: Type.Integer({ minimum: 1 }),
    pageSize: Type.Integer({ minimum: 1 }),
  });
}

export const ReadersResponseSchema = Schema.create(() =>
  pageOf(
    Type.Object({
      userId: Type.String(),
      username: Type.String(),
      name: Type.String(),
      isAdmin: Type.Boolean(),
      isReviewer: Type.Boolean({
        description: 'Whether they can correct the catalog and handle suggestions',
      }),
      isBanned: Type.Boolean(),
      banReason: Type.Optional(Type.String()),
      createdAt: WHEN,
      lastActiveAt: Type.Optional(WHEN),
      isPublic: Type.Boolean(),
      ownedCount: COUNT,
      readCount: COUNT,
      reviewCount: COUNT,
    }),
  ),
);

export const ReviewsResponseSchema = Schema.create(() =>
  pageOf(
    Type.Object({
      userId: Type.String(),
      username: Type.String(),
      isBanned: Type.Boolean(),
      bookId: Type.String(),
      bookTitle: Type.String(),
      text: Type.String(),
      hasSpoilers: Type.Boolean(),
      writtenAt: WHEN,
    }),
  ),
);

export const ReportedReviewsResponseSchema = Schema.create(() =>
  pageOf(
    Type.Object({
      reviewId: Type.String(),
      userId: Type.String(),
      username: Type.String(),
      isBanned: Type.Boolean(),
      bookId: Type.String(),
      bookTitle: Type.String(),
      text: Type.String(),
      hasSpoilers: Type.Boolean(),
      writtenAt: WHEN,
      reports: Type.Array(
        Type.Object({
          reporterName: Type.String(),
          reason: Type.String({ examples: ['spoilers', 'offensive', 'spam', 'other'] }),
          detail: Type.Optional(Type.String()),
          reportedAt: WHEN,
        }),
      ),
    }),
  ),
);

export const PendingReportsResponseSchema = Schema.create(Type => Type.Object({ count: COUNT }));

const TEXT = (maxLength: number) =>
  Type.String({ maxLength, pattern: '^[^\\u0000]*[^\\s\\u0000][^\\u0000]*$' });
const OPTIONAL_TEXT = (maxLength: number) => Type.Optional(Type.String({ maxLength }));

export const CatalogBookParamsSchema = Schema.create(Type => Type.Object({ bookId: UUID }));

export const CatalogEditionParamsSchema = Schema.create(Type =>
  Type.Object({ isbn: Type.String({ pattern: '^[0-9A-Za-z-]{1,30}$' }) }),
);

export const CatalogSearchRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      q: Type.Optional(Type.String({ maxLength: 100 })),
      cover: Type.Optional(Type.Union(COVER_FILTERS.map(filter => Type.Literal(filter)))),
      page: Type.Optional(PAGE),
    },
    { additionalProperties: false },
  ),
);

export const BOOK_FIELDS = Type.Object(
  { title: TEXT(300), authors: Type.Array(TEXT(200), { minItems: 1, maxItems: 20 }) },
  { additionalProperties: false },
);

export const EDITION_FIELDS = Type.Object(
  {
    title: TEXT(300),
    subtitle: OPTIONAL_TEXT(300),
    publisher: OPTIONAL_TEXT(200),
    publishedYear: Type.Optional(Type.Integer({ minimum: 1000, maximum: 2100 })),
    language: Type.Optional(Type.String({ pattern: '^([A-Za-z]{2,3})?$', examples: ['es'] })),
  },
  { additionalProperties: false },
);

export const ChooseCoverRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      lenderIsbn: Type.String({
        pattern: '^[0-9A-Za-z-]{1,30}$',
        description: 'The edition whose own cover this one takes',
      }),
    },
    { additionalProperties: false },
  ),
);

export const CoverChoicesResponseSchema = Schema.create(Type =>
  Type.Object({
    coverUrl: Type.Optional(Type.String()),
    isCoverChosen: Type.Boolean(),
    lenders: Type.Array(
      Type.Object({
        isbn: Type.String(),
        title: Type.String(),
        publisher: Type.Optional(Type.String()),
        publishedYear: Type.Optional(Type.Integer()),
        language: Type.Optional(Type.String()),
        coverUrl: Type.String(),
      }),
    ),
  }),
);

export const CorrectBookRequestSchema = Schema.create(() => BOOK_FIELDS);

export const CorrectEditionRequestSchema = Schema.create(() => EDITION_FIELDS);

export const MergeBooksRequestSchema = Schema.create(Type =>
  Type.Object(
    { goneBookId: Type.String({ ...UUID, description: 'The duplicate that disappears' }) },
    { additionalProperties: false },
  ),
);

const CATALOG_BOOK = {
  bookId: Type.String(),
  title: Type.String(),
  authors: Type.Array(Type.String()),
  isFromOpenLibrary: Type.Boolean(),
  editionCount: COUNT,
  ownerCount: COUNT,
  wisherCount: COUNT,
  readerCount: COUNT,
};

export const CatalogBooksResponseSchema = Schema.create(() => pageOf(Type.Object(CATALOG_BOOK)));

export const CatalogBookResponseSchema = Schema.create(Type =>
  Type.Object({
    ...CATALOG_BOOK,
    editions: Type.Array(
      Type.Object({
        isbn: Type.String(),
        title: Type.String(),
        subtitle: Type.Optional(Type.String()),
        publisher: Type.Optional(Type.String()),
        publishedYear: Type.Optional(Type.Integer()),
        language: Type.Optional(Type.String()),
        coverUrl: Type.Optional(Type.String()),
        isCoverBorrowed: Type.Boolean(),
        isCoverChosen: Type.Boolean(),
        ownerCount: COUNT,
      }),
    ),
  }),
);

export const MergeOutcomeResponseSchema = Schema.create(Type =>
  Type.Object({
    editionCount: Type.Integer({ minimum: 0, description: 'Editions that moved' }),
    readerCount: Type.Integer({ minimum: 0, description: 'Readers whose library changed' }),
  }),
);

export const RefreshedBookResponseSchema = Schema.create(Type =>
  Type.Object({
    descriptions: Type.Array(
      Type.Object({
        source: Type.String({ description: 'open-library or wikipedia' }),
        language: Type.Union([Type.String(), Type.Null()]),
      }),
      { description: 'The synopses the book has now' },
    ),
    editionCount: Type.Integer({
      minimum: 0,
      description: 'Editions left to be asked about the next time someone opens them',
    }),
  }),
);

export type CatalogBookParams = GetSchema<typeof CatalogBookParamsSchema>;
export type CatalogEditionParams = GetSchema<typeof CatalogEditionParamsSchema>;
export type CatalogSearchRequest = GetSchema<typeof CatalogSearchRequestSchema>;
export type ChooseCoverRequest = GetSchema<typeof ChooseCoverRequestSchema>;
export type CorrectBookRequest = GetSchema<typeof CorrectBookRequestSchema>;
export type CorrectEditionRequest = GetSchema<typeof CorrectEditionRequestSchema>;
export type MergeBooksRequest = GetSchema<typeof MergeBooksRequestSchema>;
export type ReaderParams = GetSchema<typeof ReaderParamsSchema>;
export type ReportedReviewParams = GetSchema<typeof ReportedReviewParamsSchema>;
export type ReviewParams = GetSchema<typeof ReviewParamsSchema>;
export type ReadersRequest = GetSchema<typeof ReadersRequestSchema>;
export type PageRequestQuery = GetSchema<typeof PageRequestSchema>;
export type ReasonRequest = GetSchema<typeof ReasonRequestSchema>;
export type TakeDownRequest = GetSchema<typeof TakeDownRequestSchema>;
export type RemoveReaderRequest = GetSchema<typeof RemoveReaderRequestSchema>;
