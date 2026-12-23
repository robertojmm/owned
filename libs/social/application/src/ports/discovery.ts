import type { ActivityBook } from './activity-reader';
import type { ReaderCard } from './follows';

export interface RatedInCommon {
  reader: ReaderCard;
  readerId: string;
  isFollowed: boolean;
  bookId: string;
  theirs: number;
  mine: number;
}

export interface Recommendation {
  book: ActivityBook;
  raters: ReaderCard[];
  raterCount: number;
  average: number;
}

export abstract class Discovery {
  abstract findRatedInCommon(viewerId: string): Promise<RatedInCommon[]>;
  abstract findFollowedIds(viewerId: string): Promise<string[]>;
  abstract findRecommendations(
    viewerId: string,
    readerIds: string[],
    limit: number,
  ): Promise<Recommendation[]>;
}
