import { Type } from '@sinclair/typebox';

import { type GetSchema, Schema } from '@owned/schema';

const text = (maxLength: number) =>
  Type.String({ maxLength, pattern: '^[^\\u0000]*[^\\s\\u0000][^\\u0000]*$' });

export const AddManualBookRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      title: text(300),
      authors: Type.Array(text(200), { minItems: 1, maxItems: 20 }),
      edition: Type.Optional(
        Type.Object(
          {
            isbn: Type.String({ minLength: 1, maxLength: 30 }),
            publisher: Type.Optional(text(200)),
            publishedYear: Type.Optional(Type.Integer({ minimum: 1000, maximum: 2100 })),
          },
          { additionalProperties: false },
        ),
      ),
    },
    { additionalProperties: false },
  ),
);

export type AddManualBookRequest = GetSchema<typeof AddManualBookRequestSchema>;
