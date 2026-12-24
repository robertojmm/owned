import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { ListNotificationsQuery } from '../queries/list-notifications.query';
import {
  FixedClock,
  InMemoryInbox,
  InMemoryReachedGoals,
  RecordedPushRequests,
} from '../test-support/fakes';
import { MarkNotificationsReadUseCase } from '../use-cases/mark-notifications-read.use-case';
import { TendNotificationsUseCase } from '../use-cases/tend-notifications.use-case';
import { InboxNotifier } from './inbox-notifier';

let clock: FixedClock;
let inbox: InMemoryInbox;
let goals: InMemoryReachedGoals;
let pushes: RecordedPushRequests;
let notifier: InboxNotifier;
let list: ListNotificationsQuery;
let markRead: MarkNotificationsReadUseCase;
let tend: TendNotificationsUseCase;

beforeEach(() => {
  clock = new FixedClock();
  inbox = new InMemoryInbox(clock);
  goals = new InMemoryReachedGoals(inbox);
  pushes = new RecordedPushRequests();
  notifier = new InboxNotifier(inbox, pushes);
  list = new ListNotificationsQuery(inbox, goals, notifier, clock);
  markRead = new MarkNotificationsReadUseCase(inbox);
  tend = new TendNotificationsUseCase(inbox, goals, notifier, clock);
});

test('groups the helpful votes of a review until they are read', async () => {
  await notifier.markedHelpful('review', 'ana');
  await notifier.markedHelpful('review', 'ana');
  await notifier.markedHelpful('review', 'ana');
  await notifier.unmarkedHelpful('review', 'ana');

  const { items, unreadCount } = await list.execute({ userId: 'ana' });
  assert.equal(unreadCount, 1);
  assert.equal(items[0]?.count, 2);
  assert.deepEqual(pushes.requested, [items[0]?.id, items[0]?.id, items[0]?.id]);

  await markRead.execute({ userId: 'ana' });
  await notifier.unmarkedHelpful('review', 'ana');
  await notifier.markedHelpful('review', 'ana');

  const again = await list.execute({ userId: 'ana' });
  assert.equal(again.unreadCount, 1);
  assert.equal(again.items[0]?.count, 1);
});

test('a follow taken back before being seen goes away', async () => {
  await notifier.followed('sara', 'ana');
  await notifier.unfollowed('sara', 'ana');

  assert.deepEqual(await list.execute({ userId: 'ana' }), { items: [], unreadCount: 0 });
});

test('tells every admin about new reports, and the author about a review taken down', async () => {
  inbox.adminIds = ['admin1', 'admin2'];
  await notifier.reviewReported();
  await notifier.reviewReported();
  await notifier.reviewTakenDown({
    authorId: 'ana',
    bookId: 'dune',
    rule: 'spam',
    explanation: 'Links to a shop',
  });

  assert.equal((await list.execute({ userId: 'admin1' })).items[0]?.count, 2);
  assert.equal((await list.execute({ userId: 'admin2' })).unreadCount, 1);
  assert.deepEqual(
    (await list.execute({ userId: 'ana' })).items.map(({ kind, rule, explanation }) => ({
      kind,
      rule,
      explanation,
    })),
    [{ kind: 'review-removed', rule: 'spam', explanation: 'Links to a shop' }],
  );
});

test('a goal reached is noticed once: when the reader looks, or by the daily round with a push', async () => {
  goals.reached.push({ userId: 'ana', year: 2026 }, { userId: 'sara', year: 2026 });

  assert.equal((await list.execute({ userId: 'ana' })).items[0]?.year, 2026);
  assert.deepEqual(pushes.requested, []);

  await tend.execute();
  await tend.execute();

  assert.equal((await list.execute({ userId: 'ana' })).items.length, 1);
  assert.equal((await list.execute({ userId: 'sara' })).items.length, 1);
  assert.equal(pushes.requested.length, 1);
});

test('the daily round forgets notifications older than 90 days', async () => {
  await notifier.followed('sara', 'ana');
  clock.time = new Date('2027-04-01T10:00:00Z');
  await notifier.followed('leo', 'ana');
  await tend.execute();

  assert.equal(inbox.items.length, 1);
});
