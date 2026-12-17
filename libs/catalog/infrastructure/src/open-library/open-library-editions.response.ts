import { type GetSchema, Schema } from '@owned/schema';

export const OpenLibraryEditionsResponseSchema = Schema.create(Type =>
  Type.Object({
    entries: Type.Array(
      Type.Object({
        title: Type.Optional(Type.String()),
        subtitle: Type.Optional(Type.String()),
        publishers: Type.Optional(Type.Array(Type.String())),
        publish_date: Type.Optional(Type.String()),
        languages: Type.Optional(Type.Array(Type.Object({ key: Type.String() }))),
        isbn_10: Type.Optional(Type.Array(Type.String())),
        isbn_13: Type.Optional(Type.Array(Type.String())),
        covers: Type.Optional(Type.Array(Type.Union([Type.Integer(), Type.Null()]))),
      }),
    ),
  }),
);

export type OpenLibraryListedEdition = GetSchema<
  typeof OpenLibraryEditionsResponseSchema
>['entries'][number];
