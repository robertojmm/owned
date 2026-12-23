import { MAX_READING_GOAL, MIN_READING_GOAL } from '@owned/reading-domain';
import { type GetSchema, Schema } from '@owned/schema';

export const ReadingGoalParamsSchema = Schema.create(Type =>
  Type.Object({ year: Type.String({ pattern: '^(19|20)\\d{2}$', examples: ['2026'] }) }),
);

export const ReadingGoalRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      target: Type.Integer({
        minimum: MIN_READING_GOAL,
        maximum: MAX_READING_GOAL,
        description: 'Books to finish in the year',
      }),
    },
    { additionalProperties: false },
  ),
);

export const ReadingGoalResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      year: Type.Integer(),
      target: Type.Optional(Type.Integer({ description: 'Missing when there is no goal' })),
      finishedCount: Type.Integer({
        description:
          'Readings finished in the year, rereads included; those with no date count on the day they were marked',
      }),
    },
    { additionalProperties: false },
  ),
);

export type ReadingGoalParams = GetSchema<typeof ReadingGoalParamsSchema>;
export type ReadingGoalRequest = GetSchema<typeof ReadingGoalRequestSchema>;
