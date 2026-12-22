import { Type } from '@sinclair/typebox';

import { type GetSchema, Schema } from '@owned/schema';

const TEXT = Type.Union([Type.String(), Type.Object({ value: Type.String() })]);

export const OpenLibraryWorkResponseSchema = Schema.create(Type =>
  Type.Object({
    key: Type.String(),
    description: Type.Optional(TEXT),
    first_publish_date: Type.Optional(Type.String()),
  }),
);

export const OpenLibraryEditionResponseSchema = Schema.create(Type =>
  Type.Object({
    key: Type.String(),
    description: Type.Optional(TEXT),
    number_of_pages: Type.Optional(Type.Number()),
    physical_format: Type.Optional(Type.String()),
    series: Type.Optional(Type.Array(Type.String())),
  }),
);

export type OpenLibraryText = GetSchema<typeof OpenLibraryWorkResponseSchema>['description'];
