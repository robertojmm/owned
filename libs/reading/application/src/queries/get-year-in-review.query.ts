import { Query } from '@owned/domain-driven-design-application';
import { reviewYear } from '@owned/reading-domain';

import type { EditionDetailsRequests } from '../ports/edition-details-requests';
import type { PublicProfileReader } from '../ports/public-profile-reader';
import type { ReaderProfileRepository } from '../ports/reader-profile.repository';
import type { ReadingGoals } from '../ports/reading-goals';
import type { YearInReviewReader, YearReadingRecord } from '../ports/year-in-review-reader';
import { findGoalProgress } from '../services/goal-progress';
import { findVisibleReader } from '../services/visible-reader';
import type { YearBookView, YearInReviewView } from '../views/year-in-review-view';

export interface GetYearInReviewInput {
  viewerId: string;
  username: string;
  year: number;
}

export class GetYearInReviewQuery extends Query<GetYearInReviewInput, YearInReviewView> {
  constructor(
    private readonly readers: PublicProfileReader,
    private readonly profiles: ReaderProfileRepository,
    private readonly years: YearInReviewReader,
    private readonly editionDetails: EditionDetailsRequests,
    private readonly goals: ReadingGoals,
  ) {
    super();
  }

  async execute({ viewerId, username, year }: GetYearInReviewInput): Promise<YearInReviewView> {
    const { reader, profile, isOwn } = await findVisibleReader(
      this.readers,
      this.profiles,
      username,
      viewerId,
    );
    const [records, counts, addedCount, undatedCount, goal] = await Promise.all([
      this.years.findReadings(reader.userId, year),
      this.years.countByYear(reader.userId),
      this.years.countAdded(reader.userId, year),
      isOwn ? this.years.countUndated(reader.userId) : Promise.resolve(0),
      findGoalProgress(this.goals, reader.userId, year),
    ]);
    const toLookUp = [...new Set(records.flatMap(({ isbnToLookUp }) => isbnToLookUp ?? []))];

    if (toLookUp.length) {
      await this.editionDetails.request(toLookUp);
    }

    const review = reviewYear(
      records.map(record => ({
        book: toBookView(record),
        bookId: record.bookId,
        authors: record.authors,
        startedOn: record.startedOn ?? undefined,
        finishedOn: record.finishedOn,
        rating: record.rating ?? undefined,
        pageCount: record.pageCount ?? undefined,
        isReread: record.isReread,
        isShown: isOwn || !record.isPrivate,
      })),
    );

    return {
      username: reader.username,
      name: reader.name,
      avatar: profile.avatar.toPrimitives(),
      isOwn,
      year,
      years: counts.map(({ year: counted }) => counted).sort((a, b) => b - a),
      previousYearCount: counts.find(({ year: counted }) => counted === year - 1)?.count,
      addedCount,
      undatedCount: undatedCount || undefined,
      pendingPageCount: records.filter(({ isbnToLookUp }) => isbnToLookUp).length,
      ...review,
      fastest:
        isOwn && review.fastest ? { ...review.fastest.book, days: review.fastest.days } : undefined,
      longest:
        isOwn && review.longest ? { ...review.longest.book, days: review.longest.days } : undefined,
      books: review.books.map(({ book, finishedOn, rating }) => ({
        ...book,
        finishedOn: isOwn ? finishedOn : undefined,
        rating,
      })),
      ...(goal && { goal }),
    };
  }
}

function toBookView({ bookId, title, authors, coverUrl }: YearReadingRecord): YearBookView {
  return { bookId, title, authors, coverUrl: coverUrl ?? undefined };
}
