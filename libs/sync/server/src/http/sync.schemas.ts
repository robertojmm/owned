import { type TSchema, Type } from '@sinclair/typebox';

import { FORMATS, ISBN, LABEL, UUID } from '@owned/collection-infrastructure';
import { DAY, PROGRESS, STARS } from '@owned/reading-infrastructure';
import { type GetSchema, Schema } from '@owned/schema';

import { MAX_OPERATIONS_AT_ONCE } from '../use-cases/push-operations.use-case';

const HLC_PATTERN = '^\\d{15}-\\d{5}-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$';
const LIST = Type.Union([Type.Literal('owned'), Type.Literal('wanted')]);

const STAMPED = {
  id: UUID,
  hlc: Type.String({ pattern: HLC_PATTERN, description: 'When it was decided' }),
};
const DATES = {
  isFinished: Type.Boolean(),
  startedOn: Type.Optional(DAY),
  finishedOn: Type.Optional(DAY),
  ...PROGRESS,
};

const OPERATION = Type.Union([
  Type.Object(
    {
      ...STAMPED,
      type: Type.Union([Type.Literal('add'), Type.Literal('remove')]),
      list: LIST,
      bookId: Type.Optional(UUID),
      isbn: Type.Optional(ISBN),
      label: Type.Optional(LABEL),
      formats: Type.Optional(FORMATS),
    },
    { additionalProperties: false, description: 'It needs a book or an ISBN' },
  ),
  Type.Object(
    {
      ...STAMPED,
      type: Type.Literal('save-reading'),
      bookId: UUID,
      reading: Type.Object({ id: UUID, ...DATES }, { additionalProperties: false }),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    { ...STAMPED, type: Type.Literal('remove-reading'), bookId: UUID, readingId: UUID },
    { additionalProperties: false },
  ),
  Type.Object(
    { ...STAMPED, type: Type.Literal('rate'), bookId: UUID, rating: STARS },
    { additionalProperties: false },
  ),
  Type.Object(
    { ...STAMPED, type: Type.Literal('unrate'), bookId: UUID },
    { additionalProperties: false },
  ),
]);

export const PushRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      operations: Type.Array(OPERATION, { minItems: 1, maxItems: MAX_OPERATIONS_AT_ONCE }),
    },
    { additionalProperties: false },
  ),
);

export const PushResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      results: Type.Array(
        Type.Object(
          {
            id: Type.String(),
            status: Type.Union([
              Type.Literal('accepted'),
              Type.Literal('superseded', { description: 'There is a later decision' }),
              Type.Literal('rejected'),
            ]),
            reason: Type.Optional(
              Type.Union([
                Type.Literal('already-owned'),
                Type.Literal('already-reading'),
                Type.Literal('clock-ahead', {
                  description: 'To be sent again, stamped with a corrected time',
                }),
                Type.Literal('invalid'),
                Type.Literal('not-owned'),
                Type.Literal('not-read'),
                Type.Literal('unknown-book'),
              ]),
            ),
          },
          { additionalProperties: false },
        ),
      ),
      serverTime: Type.Integer({ description: 'In milliseconds' }),
    },
    { additionalProperties: false },
  ),
);

export const PullRequestSchema = Schema.create(Type =>
  Type.Object(
    { since: Type.Optional(Type.String({ pattern: '^\\d{1,9}$' })) },
    { additionalProperties: false },
  ),
);

export const PullResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      entries: Type.Array(
        Type.Object(
          {
            key: Type.String(),
            list: LIST,
            isbn: Type.Optional(Type.String()),
            isKept: register(Type.Boolean({ description: 'False once it has been removed' })),
            bookId: Type.Optional(register(Type.String())),
            label: Type.Optional(
              register(
                Type.Object({ title: Type.String(), coverUrl: Type.Optional(Type.String()) }),
              ),
            ),
            formats: Type.Optional(register(Type.Array(Type.String()))),
          },
          { additionalProperties: false },
        ),
      ),
      readings: Type.Array(
        Type.Object(
          {
            key: Type.String(),
            bookId: Type.String(),
            value: Type.Union(
              [Type.Object(DATES, { additionalProperties: false }), STARS, Type.Null()],
              { description: 'A reading or a rating, or null once removed' },
            ),
            hlc: Type.String(),
          },
          { additionalProperties: false },
        ),
      ),
      cursor: Type.Integer({ description: 'Where to go on from next time' }),
      hasMore: Type.Boolean(),
    },
    { additionalProperties: false },
  ),
);

export type PushRequest = GetSchema<typeof PushRequestSchema>;
export type PullRequest = GetSchema<typeof PullRequestSchema>;

function register<Value extends TSchema>(value: Value) {
  return Type.Object({ value, hlc: Type.String() }, { additionalProperties: false });
}
