export interface ModeratedReview {
  username: string;
  bookTitle: string;
}

export abstract class ModeratedReviews {
  abstract find(userId: string, bookId: string): Promise<ModeratedReview | undefined>;
  abstract remove(userId: string, bookId: string): Promise<void>;
  abstract findReported(reviewId: string): Promise<ModeratedReview | undefined>;
  abstract dismissReports(reviewId: string, now: Date): Promise<void>;
}
