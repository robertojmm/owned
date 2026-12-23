import type { ReaderCard } from './follows';

export type ActivityScope = 'followed' | 'others';

export interface ActivityBook {
  id: string;
  title: string;
  authors: string[];
  coverUrl?: string;
}

export interface ActivityItem {
  reader: ReaderCard;
  book: ActivityBook;
  status: 'reading' | 'finished';
  percent?: number;
  rating?: number;
  review?: { text: string; hasSpoilers: boolean };
  at: Date;
}

export interface ActivitySearch {
  viewerId: string;
  scope: ActivityScope;
  since: Date;
  before?: Date;
  limit: number;
}

export abstract class ActivityReader {
  abstract find(search: ActivitySearch): Promise<ActivityItem[]>;
}
