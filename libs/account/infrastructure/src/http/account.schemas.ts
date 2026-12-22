import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from '@owned/account-domain';
import { type GetSchema, Schema } from '@owned/schema';

export const RecoveryCodeResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      code: Type.String({
        examples: ['K7QM-2XRP-9VDA-H4TN'],
        description: 'Shown this once: only its hash is kept',
      }),
    },
    { additionalProperties: false },
  ),
);

export const RecoveryCodeStatusResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      hasCode: Type.Boolean(),
      createdAt: Type.Optional(
        Type.String({ description: 'When the code was made, as an ISO date' }),
      ),
    },
    { additionalProperties: false },
  ),
);

export const RecoverAccountRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      username: Type.String({ minLength: 1, maxLength: 64 }),
      code: Type.String({ minLength: 1, maxLength: 64, examples: ['K7QM-2XRP-9VDA-H4TN'] }),
      newPassword: Type.String({ minLength: MIN_PASSWORD_LENGTH, maxLength: MAX_PASSWORD_LENGTH }),
    },
    { additionalProperties: false },
  ),
);

export const ExportRequestSchema = Schema.create(Type =>
  Type.Object(
    { format: Type.Optional(Type.Union([Type.Literal('json'), Type.Literal('csv')])) },
    { additionalProperties: false },
  ),
);

export const DemoResponseSchema = Schema.create(Type =>
  Type.Object(
    { expiresAt: Type.String({ description: 'When the demo account goes away, as an ISO date' }) },
    { additionalProperties: false },
  ),
);

export type RecoverAccountRequest = GetSchema<typeof RecoverAccountRequestSchema>;
export type ExportRequest = GetSchema<typeof ExportRequestSchema>;
