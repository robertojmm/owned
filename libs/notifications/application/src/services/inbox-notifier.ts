import type { Notice, NotificationInbox } from '../ports/notification-inbox';
import type { PushRequests } from '../ports/push-requests';
import { Notifier, type SuggestionAnswer, type Takedown } from './notifier';

export class InboxNotifier extends Notifier {
  constructor(
    private readonly inbox: NotificationInbox,
    private readonly pushes: PushRequests,
  ) {
    super();
  }

  followed(followerId: string, followedId: string): Promise<void> {
    return this.send({ userId: followedId, kind: 'follow', key: followerId, actorId: followerId });
  }

  unfollowed(followerId: string, followedId: string): Promise<void> {
    return this.inbox.withdraw({ userId: followedId, kind: 'follow', key: followerId });
  }

  markedHelpful(reviewId: string, authorId: string): Promise<void> {
    return this.send({ userId: authorId, kind: 'helpful', key: reviewId, reviewId });
  }

  unmarkedHelpful(reviewId: string, authorId: string): Promise<void> {
    return this.inbox.withdraw({ userId: authorId, kind: 'helpful', key: reviewId });
  }

  reviewTakenDown({ authorId, bookId, rule, explanation }: Takedown): Promise<void> {
    return this.send({
      userId: authorId,
      kind: 'review-removed',
      key: bookId,
      bookId,
      rule,
      ...(explanation && { explanation }),
    });
  }

  async reviewReported(): Promise<void> {
    for (const adminId of await this.inbox.findAdminIds()) {
      await this.send({ userId: adminId, kind: 'reports', key: 'reports' });
    }
  }

  async suggestionMade(): Promise<void> {
    for (const curatorId of await this.inbox.findCuratorIds()) {
      await this.send({ userId: curatorId, kind: 'suggestions', key: 'suggestions' });
    }
  }

  suggestionAnswered({
    authorId,
    bookId,
    suggestionId,
    outcome,
    isShare,
    reason,
  }: SuggestionAnswer): Promise<void> {
    return this.send({
      userId: authorId,
      kind: isShare
        ? outcome === 'rejected'
          ? 'share-rejected'
          : 'book-shared'
        : `suggestion-${outcome}`,
      key: suggestionId,
      bookId,
      ...(reason && { explanation: reason }),
    });
  }

  async goalReached(userId: string, year: number, withPush: boolean): Promise<void> {
    const notice: Notice = { userId, kind: 'goal', key: String(year), year };

    await (withPush ? this.send(notice) : this.inbox.add(notice));
  }

  private async send(notice: Notice): Promise<void> {
    const id = await this.inbox.add(notice);
    await this.pushes.request(id);
  }
}
