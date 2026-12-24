import { Clock } from '@owned/domain-driven-design-application';

import { type InboxItem, type Notice, NotificationInbox } from '../ports/notification-inbox';
import { PushRequests } from '../ports/push-requests';
import { type PushMessage, type PushOutcome, PushSender } from '../ports/push-sender';
import { type PushSubscription, PushSubscriptions } from '../ports/push-subscriptions';
import { ReachedGoals } from '../ports/reached-goals';

export class FixedClock extends Clock {
  constructor(public time = new Date('2026-12-23T10:00:00Z')) {
    super();
  }

  now(): Date {
    return this.time;
  }
}

export class InMemoryInbox extends NotificationInbox {
  readonly items: (InboxItem & { key: string })[] = [];
  adminIds: string[] = [];
  curatorIds: string[] = [];
  private nextId = 1;

  constructor(private readonly clock: Clock) {
    super();
  }

  async add(notice: Notice): Promise<string> {
    const found = this.findGroup(notice);

    if (found) {
      found.count = found.isRead ? 1 : found.count + 1;
      found.isRead = false;
      found.at = this.clock.now();
      found.rule = notice.rule;
      found.explanation = notice.explanation;

      return found.id;
    }

    const id = `n${this.nextId++}`;
    this.items.push({
      id,
      key: notice.key,
      userId: notice.userId,
      kind: notice.kind,
      count: 1,
      at: this.clock.now(),
      isRead: false,
      ...(notice.year !== undefined && { year: notice.year }),
      ...(notice.rule && { rule: notice.rule }),
      ...(notice.explanation && { explanation: notice.explanation }),
    });

    return id;
  }

  async withdraw(notice: Pick<Notice, 'userId' | 'kind' | 'key'>): Promise<void> {
    const found = this.findGroup(notice);

    if (found && !found.isRead) {
      found.count -= 1;

      if (found.count === 0) {
        this.items.splice(this.items.indexOf(found), 1);
      }
    }
  }

  async find(id: string): Promise<InboxItem | undefined> {
    return this.items.find(item => item.id === id);
  }

  async list(userId: string, since: Date): Promise<InboxItem[]> {
    return this.items
      .filter(item => item.userId === userId && item.at >= since)
      .sort((a, b) => b.at.getTime() - a.at.getTime());
  }

  async countUnread(userId: string, since: Date): Promise<number> {
    return (await this.list(userId, since)).filter(({ isRead }) => !isRead).length;
  }

  async markAllRead(userId: string): Promise<void> {
    for (const item of this.items.filter(item => item.userId === userId)) {
      item.isRead = true;
    }
  }

  async forgetBefore(date: Date): Promise<number> {
    const old = this.items.filter(({ at }) => at < date);

    for (const item of old) {
      this.items.splice(this.items.indexOf(item), 1);
    }

    return old.length;
  }

  async findAdminIds(): Promise<string[]> {
    return this.adminIds;
  }

  async findCuratorIds(): Promise<string[]> {
    return this.curatorIds;
  }

  private findGroup({ userId, kind, key }: Pick<Notice, 'userId' | 'kind' | 'key'>) {
    return this.items.find(
      item => item.userId === userId && item.kind === kind && item.key === key,
    );
  }
}

export class RecordedPushRequests extends PushRequests {
  readonly requested: string[] = [];

  async request(notificationId: string): Promise<void> {
    this.requested.push(notificationId);
  }
}

export class InMemoryReachedGoals extends ReachedGoals {
  reached: { userId: string; year: number }[] = [];

  constructor(private readonly inbox: InMemoryInbox) {
    super();
  }

  async findUnnoticed(year: number, userId?: string): Promise<string[]> {
    return this.reached
      .filter(goal => goal.year === year && (!userId || goal.userId === userId))
      .filter(
        goal =>
          !this.inbox.items.some(
            item => item.userId === goal.userId && item.kind === 'goal' && item.year === year,
          ),
      )
      .map(goal => goal.userId);
  }
}

export class InMemoryPushSubscriptions extends PushSubscriptions {
  subscriptions: PushSubscription[] = [];

  async save(subscription: PushSubscription): Promise<void> {
    this.subscriptions = this.subscriptions.filter(
      ({ endpoint }) => endpoint !== subscription.endpoint,
    );
    this.subscriptions.push(subscription);
  }

  async remove(userId: string, endpoint: string): Promise<void> {
    this.subscriptions = this.subscriptions.filter(
      sub => !(sub.userId === userId && sub.endpoint === endpoint),
    );
  }

  async findFor(userId: string): Promise<PushSubscription[]> {
    return this.subscriptions.filter(sub => sub.userId === userId);
  }

  async forget(endpoint: string): Promise<void> {
    this.subscriptions = this.subscriptions.filter(sub => sub.endpoint !== endpoint);
  }

  async keepNewest(userId: string, count: number): Promise<void> {
    const own = this.subscriptions.filter(sub => sub.userId === userId);
    const dropped = own.slice(0, Math.max(0, own.length - count));
    this.subscriptions = this.subscriptions.filter(sub => !dropped.includes(sub));
  }
}

export class RecordedPushSender extends PushSender {
  readonly sent: { endpoint: string; message: PushMessage }[] = [];
  readonly gone = new Set<string>();

  get publicKey(): string | undefined {
    return 'public-key';
  }

  async send(subscription: PushSubscription, message: PushMessage): Promise<PushOutcome> {
    if (this.gone.has(subscription.endpoint)) {
      return 'gone';
    }
    this.sent.push({ endpoint: subscription.endpoint, message });

    return 'sent';
  }
}
