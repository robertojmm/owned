import { type GetSchema, Schema } from '@owned/schema';

export const SearchBooksRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      text: Type.String({
        minLength: 2,
        maxLength: 200,
        pattern: '^[^\\u0000]*[^\\s\\u0000][^\\u0000]*$',
      }),
      language: Type.String({ pattern: '^[a-z]{2}$' }),
    },
    { additionalProperties: false },
  ),
);

export type SearchBooksRequest = GetSchema<typeof SearchBooksRequestSchema>;
