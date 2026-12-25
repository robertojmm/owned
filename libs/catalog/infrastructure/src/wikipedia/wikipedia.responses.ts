import { type GetSchema, Schema } from '@owned/schema';

export const WikidataSearchResponseSchema = Schema.create(Type =>
  Type.Object({
    query: Type.Object({
      search: Type.Array(Type.Object({ title: Type.String() })),
    }),
  }),
);

export const WikidataEntitiesResponseSchema = Schema.create(Type => {
  const text = Type.Object({ value: Type.String() });

  return Type.Object({
    entities: Type.Record(
      Type.String(),
      Type.Object({
        id: Type.String(),
        labels: Type.Optional(Type.Record(Type.String(), text)),
        aliases: Type.Optional(Type.Record(Type.String(), Type.Array(text))),
        sitelinks: Type.Optional(Type.Record(Type.String(), Type.Object({ title: Type.String() }))),
      }),
    ),
  });
});

export const WikidataClaimsResponseSchema = Schema.create(Type =>
  Type.Object({
    claims: Type.Record(
      Type.String(),
      Type.Array(
        Type.Object({
          mainsnak: Type.Object({
            datavalue: Type.Optional(
              Type.Object({ value: Type.Object({ id: Type.Optional(Type.String()) }) }),
            ),
          }),
        }),
      ),
    ),
  }),
);

export type WikidataEntity = GetSchema<typeof WikidataEntitiesResponseSchema>['entities'][string];

export const WikipediaSummaryResponseSchema = Schema.create(Type =>
  Type.Object({
    type: Type.String(),
    extract: Type.Optional(Type.String()),
    content_urls: Type.Optional(Type.Object({ desktop: Type.Object({ page: Type.String() }) })),
  }),
);
