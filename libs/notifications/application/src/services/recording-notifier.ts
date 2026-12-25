import { Notifier, type SuggestionAnswer, type Takedown } from './notifier';

export class RecordingNotifier extends Notifier {
  readonly notices: string[] = [];

  async followed(followerId: string, followedId: string): Promise<void> {
    this.notices.push(`follow ${followerId}>${followedId}`);
  }

  async unfollowed(followerId: string, followedId: string): Promise<void> {
    this.notices.push(`unfollow ${followerId}>${followedId}`);
  }

  async markedHelpful(reviewId: string, authorId: string): Promise<void> {
    this.notices.push(`helpful ${reviewId}>${authorId}`);
  }

  async unmarkedHelpful(reviewId: string, authorId: string): Promise<void> {
    this.notices.push(`unhelpful ${reviewId}>${authorId}`);
  }

  async reviewTakenDown({ authorId, bookId, rule }: Takedown): Promise<void> {
    this.notices.push(`taken down ${bookId}>${authorId} for ${rule}`);
  }

  async reviewReported(): Promise<void> {
    this.notices.push('reported');
  }

  async suggestionMade(): Promise<void> {
    this.notices.push('suggested');
  }

  async suggestionAnswered({ authorId, outcome, isShare }: SuggestionAnswer): Promise<void> {
    this.notices.push(`${isShare ? 'share' : 'suggestion'} ${outcome}>${authorId}`);
  }
}
