import { type GetSchema, Schema } from '@owned/schema';

export const OpenLibraryResponseSchema = Schema.create(Type =>
  Type.Object({
    docs: Type.Array(
      Type.Object({
        key: Type.String(),
        title: Type.Optional(Type.String()),
        author_name: Type.Optional(Type.Array(Type.String())),
        cover_i: Type.Optional(Type.Integer()),
        editions: Type.Optional(
          Type.Object({
            docs: Type.Array(
              Type.Object({
                title: Type.Optional(Type.String()),
                subtitle: Type.Optional(Type.String()),
                isbn: Type.Optional(Type.Array(Type.String())),
                publisher: Type.Optional(Type.Array(Type.String())),
                publish_date: Type.Optional(Type.Array(Type.String())),
                language: Type.Optional(Type.Array(Type.String())),
                cover_i: Type.Optional(Type.Integer()),
              }),
            ),
          }),
        ),
      }),
    ),
  }),
);

export type OpenLibraryResponse = GetSchema<typeof OpenLibraryResponseSchema>;
export type OpenLibraryWork = OpenLibraryResponse['docs'][number];
export type OpenLibraryEdition = NonNullable<OpenLibraryWork['editions']>['docs'][number];
