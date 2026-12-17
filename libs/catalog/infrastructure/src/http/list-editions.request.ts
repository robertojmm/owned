import { Type } from '@sinclair/typebox';

import { type GetSchema, Schema } from '@owned/schema';

const UUID = Type.String({
  pattern: '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$',
});

export const BookParamsSchema = Schema.create(Type => Type.Object({ id: UUID }));

export const ListEditionsRequestSchema = Schema.create(Type =>
  Type.Object(
    { language: Type.String({ pattern: '^[a-z]{2}$' }) },
    { additionalProperties: false },
  ),
);

export type BookParams = GetSchema<typeof BookParamsSchema>;
export type ListEditionsRequest = GetSchema<typeof ListEditionsRequestSchema>;
