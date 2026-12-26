import { Type } from '@sinclair/typebox';

import { BOOK_FORMATS } from '@owned/catalog-domain';
import { Schema } from '@owned/schema';

const EDITION_DETAILS = {
  title: Type.String({ description: 'As printed in this edition' }),
  subtitle: Type.Optional(Type.String()),
  publisher: Type.Optional(Type.String()),
  publishedYear: Type.Optional(Type.Integer()),
  language: Type.Optional(Type.String({ description: 'Language code, such as es' })),
  coverUrl: Type.Optional(Type.String()),
};

const BOOK_DETAILS = {
  title: Type.String({ description: 'Often in the original language' }),
  authors: Type.Array(Type.String()),
};

const BOOK = Type.Object(
  {
    id: Type.String(),
    ...BOOK_DETAILS,
    isManual: Type.Boolean({ description: 'Added by hand' }),
    isEditable: Type.Boolean({ description: 'Whether the user can correct or remove it' }),
    isCommon: Type.Boolean({
      description: 'In the common catalog, so readers can suggest changes',
    }),
  },
  { additionalProperties: false },
);

export const EditionResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      isbn: Type.String({ description: 'Always an ISBN-13, without separators' }),
      ...EDITION_DETAILS,
      isCoverBorrowed: Type.Boolean({
        description: 'Whether the cover is that of another edition, for lack of one of its own',
      }),
      book: BOOK,
    },
    { additionalProperties: false },
  ),
);

export const BookMatchesResponseSchema = Schema.create(Type =>
  Type.Array(
    Type.Object(
      {
        book: Type.Object(
          {
            id: Type.Optional(
              Type.String({ description: 'Only for books already in the catalog' }),
            ),
            source: Type.Optional(Type.Object({ provider: Type.String(), bookId: Type.String() })),
            ...BOOK_DETAILS,
          },
          { additionalProperties: false },
        ),
        edition: Type.Object(EDITION_DETAILS, {
          additionalProperties: false,
          description: 'One of its editions, in the language asked for if there is any',
        }),
        isbn: Type.Optional(Type.String({ description: 'Only for books added by hand' })),
      },
      { additionalProperties: false },
    ),
  ),
);

export const BookResponseSchema = Schema.create(() => BOOK);

export const AddedBookResponseSchema = Schema.create(Type =>
  Type.Object({ id: Type.String() }, { additionalProperties: false }),
);

export const EditionInformationResponseSchema = Schema.create(Type => {
  const DESCRIPTION_SOURCE = Type.Object(
    {
      name: Type.Literal('wikipedia'),
      url: Type.String({ description: 'The article the text comes from' }),
      license: Type.String({ example: 'CC BY-SA 4.0' }),
      licenseUrl: Type.String(),
    },
    {
      additionalProperties: false,
      description:
        'Only for a text taken from Wikipedia, which must be shown with its source and license',
    },
  );

  return Type.Object(
    {
      description: Type.Optional(
        Type.String({ description: 'The synopsis, in the language asked for if there is one' }),
      ),
      descriptionLanguage: Type.Optional(
        Type.String({ description: 'Guessed from its text, when it can be told' }),
      ),
      descriptionSource: Type.Optional(DESCRIPTION_SOURCE),
      descriptions: Type.Array(
        Type.Object(
          {
            text: Type.String(),
            language: Type.String(),
            source: Type.Optional(DESCRIPTION_SOURCE),
          },
          { additionalProperties: false },
        ),
        { description: 'One synopsis for each language it can be read in; the one shown first' },
      ),
      firstPublishedYear: Type.Optional(
        Type.Integer({ description: 'Of the book, in any edition' }),
      ),
      pageCount: Type.Optional(Type.Integer()),
      format: Type.Optional(Type.Union(BOOK_FORMATS.map(format => Type.Literal(format)))),
      series: Type.Optional(Type.String()),
    },
    { additionalProperties: false },
  );
});

export const EditionOptionsResponseSchema = Schema.create(Type =>
  Type.Array(
    Type.Object(
      {
        isbn: Type.String(),
        ...EDITION_DETAILS,
        isInLanguage: Type.Boolean({
          description: 'Guessed from its ISBN when its language is unknown',
        }),
      },
      { additionalProperties: false },
    ),
  ),
);
