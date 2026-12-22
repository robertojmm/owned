import { type GetSchema, Schema } from '@owned/schema';

export const WishListShareResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      token: Type.Optional(
        Type.String({ description: 'What the link carries; missing while it is not shared' }),
      ),
    },
    { additionalProperties: false },
  ),
);

export const SharedWishListParamsSchema = Schema.create(Type =>
  Type.Object({ token: Type.String({ maxLength: 100 }) }),
);

export const SharedWishListResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      ownerName: Type.String({ description: 'The username of whoever shares it' }),
      wishes: Type.Array(
        Type.Object(
          {
            title: Type.Optional(Type.String({ description: 'Missing until it is identified' })),
            originalTitle: Type.Optional(Type.String()),
            authors: Type.Array(Type.String()),
            coverUrl: Type.Optional(Type.String()),
            editions: Type.Array(
              Type.Object(
                {
                  isbn: Type.Optional(Type.String({ description: 'Missing for any edition' })),
                  publisher: Type.Optional(Type.String()),
                  publishedYear: Type.Optional(Type.Integer()),
                },
                { additionalProperties: false },
              ),
            ),
          },
          { additionalProperties: false },
        ),
        { description: 'The newest first' },
      ),
    },
    { additionalProperties: false },
  ),
);

export type SharedWishListParams = GetSchema<typeof SharedWishListParamsSchema>;
