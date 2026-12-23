import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { InboxNotifier } from '../services/inbox-notifier';
import {
  FixedClock,
  InMemoryInbox,
  InMemoryPushSubscriptions,
  RecordedPushRequests,
  RecordedPushSender,
} from '../test-support/fakes';
import { MarkNotificationsReadUseCase } from './mark-notifications-read.use-case';
import { SendPushUseCase } from './send-push.use-case';
import { MAX_PUSH_DEVICES, SubscribeToPushUseCase } from './subscribe-to-push.use-case';

let inbox: InMemoryInbox;
let subscriptions: InMemoryPushSubscriptions;
let sender: RecordedPushSender;
let pushes: RecordedPushRequests;
let notifier: InboxNotifier;
let subscribe: SubscribeToPushUseCase;
let send: SendPushUseCase;

const device = (endpoint: string, locale: 'es' | 'en' = 'es') => ({
  endpoint,
  userId: 'ana',
  p256dh: 'key',
  auth: 'auth',
  locale,
});

beforeEach(() => {
  inbox = new InMemoryInbox(new FixedClock());
  subscriptions = new InMemoryPushSubscriptions();
  sender = new RecordedPushSender();
  pushes = new RecordedPushRequests();
  notifier = new InboxNotifier(inbox, pushes);
  subscribe = new SubscribeToPushUseCase(subscriptions);
  send = new SendPushUseCase(inbox, subscriptions, sender);
});

test('sends a notice to every device of the reader, in its language, and forgets the gone ones', async () => {
  await subscribe.execute(device('phone'));
  await subscribe.execute(device('laptop', 'en'));
  await subscribe.execute(device('old'));
  sender.gone.add('old');
  inbox.adminIds = ['ana'];
  await notifier.reviewReported();
  await notifier.reviewReported();

  await send.execute({ notificationId: pushes.requested[0] ?? '' });

  assert.deepEqual(
    sender.sent.map(({ endpoint, message }) => [endpoint, message.body, message.url]),
    [
      ['phone', 'Hay 2 denuncias nuevas por revisar.', '/admin?tab=reports'],
      ['laptop', 'There are 2 new reports to review.', '/admin?tab=reports'],
    ],
  );
  assert.deepEqual(
    subscriptions.subscriptions.map(({ endpoint }) => endpoint),
    ['phone', 'laptop'],
  );
});

test('sends nothing for a notice already read or gone', async () => {
  await subscribe.execute(device('phone'));
  await notifier.followed('sara', 'ana');
  await new MarkNotificationsReadUseCase(inbox).execute({ userId: 'ana' });

  await send.execute({ notificationId: pushes.requested[0] ?? '' });
  await send.execute({ notificationId: 'missing' });

  assert.deepEqual(sender.sent, []);
});

test('keeps the newest devices of a reader', async () => {
  for (let index = 0; index <= MAX_PUSH_DEVICES; index++) {
    await subscribe.execute(device(`device-${index}`));
  }

  assert.equal(subscriptions.subscriptions.length, MAX_PUSH_DEVICES);
  assert.equal(subscriptions.subscriptions[0]?.endpoint, 'device-1');
});
