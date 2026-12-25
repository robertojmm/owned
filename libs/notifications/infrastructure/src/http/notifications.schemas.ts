import { REVIEW_RULES } from '@owned/notifications-application';
import { type GetSchema, Schema } from '@owned/schema';

export const NotificationsResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      items: Type.Array(
        Type.Object(
          {
            id: Type.String(),
            kind: Type.Union([
              Type.Literal('follow'),
              Type.Literal('helpful'),
              Type.Literal('goal'),
              Type.Literal('review-removed'),
              Type.Literal('reports'),
              Type.Literal('suggestions'),
              Type.Literal('suggestion-accepted'),
              Type.Literal('suggestion-edited'),
              Type.Literal('suggestion-rejected'),
              Type.Literal('book-shared'),
              Type.Literal('share-rejected'),
            ]),
            count: Type.Integer({ description: 'How many times it happened since last read' }),
            at: Type.String({ description: 'When it last happened, as an ISO date' }),
            isRead: Type.Boolean(),
            actor: Type.Optional(
              Type.Object(
                {
                  username: Type.String(),
                  name: Type.String(),
                  avatar: Type.Object(
                    { style: Type.String(), seed: Type.String() },
                    { additionalProperties: false },
                  ),
                },
                {
                  additionalProperties: false,
                  description: 'Who did it; missing when their profile is private',
                },
              ),
            ),
            book: Type.Optional(
              Type.Object(
                { id: Type.String(), title: Type.String() },
                { additionalProperties: false },
              ),
            ),
            year: Type.Optional(Type.Integer()),
            rule: Type.Optional(
              Type.Union(
                REVIEW_RULES.map(rule => Type.Literal(rule)),
                { description: 'The rule a review taken down broke' },
              ),
            ),
            explanation: Type.Optional(
              Type.String({ description: 'What the admin told the author of a review taken down' }),
            ),
          },
          { additionalProperties: false },
        ),
        { description: 'The latest first, from the last 90 days' },
      ),
      unreadCount: Type.Integer(),
    },
    { additionalProperties: false },
  ),
);

export const UnreadCountResponseSchema = Schema.create(Type =>
  Type.Object({ count: Type.Integer() }, { additionalProperties: false }),
);

export const PushConfigResponseSchema = Schema.create(Type =>
  Type.Object(
    {
      publicKey: Type.Optional(
        Type.String({ description: 'The VAPID key to subscribe with; missing when push is off' }),
      ),
    },
    { additionalProperties: false },
  ),
);

export const PushSubscriptionRequestSchema = Schema.create(Type =>
  Type.Object(
    {
      endpoint: Type.String({ pattern: '^https://', maxLength: 2048 }),
      keys: Type.Object(
        {
          p256dh: Type.String({ minLength: 1, maxLength: 256 }),
          auth: Type.String({ minLength: 1, maxLength: 256 }),
        },
        { additionalProperties: false },
      ),
      locale: Type.Union([Type.Literal('es'), Type.Literal('en')]),
    },
    { additionalProperties: false },
  ),
);

export const PushUnsubscriptionRequestSchema = Schema.create(Type =>
  Type.Object(
    { endpoint: Type.String({ pattern: '^https://', maxLength: 2048 }) },
    { additionalProperties: false },
  ),
);

export type PushSubscriptionRequest = GetSchema<typeof PushSubscriptionRequestSchema>;
export type PushUnsubscriptionRequest = GetSchema<typeof PushUnsubscriptionRequestSchema>;
