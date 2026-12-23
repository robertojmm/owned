export abstract class Notifier {
  abstract followed(followerId: string, followedId: string): Promise<void>;
  abstract unfollowed(followerId: string, followedId: string): Promise<void>;
  abstract markedHelpful(reviewId: string, authorId: string): Promise<void>;
  abstract unmarkedHelpful(reviewId: string, authorId: string): Promise<void>;
  abstract reviewTakenDown(authorId: string, bookId: string): Promise<void>;
  abstract reviewReported(): Promise<void>;
}
