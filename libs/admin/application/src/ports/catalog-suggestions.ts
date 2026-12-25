import type { Page, PageRequest } from './admin-reports';
import type { BookCorrection, EditionCorrection } from './catalog-curation';

export type BookChanges = Partial<BookCorrection>;
export type EditionChanges = Partial<EditionCorrection>;

export interface SuggestedChanges {
  book?: BookChanges;
  edition?: EditionChanges;
}

export type SuggestionKind = 'change' | 'share';

export type SuggestionOutcome = 'accepted' | 'edited' | 'rejected';

export interface NewSuggestion {
  kind: SuggestionKind;
  userId: string;
  bookId: string;
  isbn?: string;
  changes: SuggestedChanges;
  before: SuggestedChanges;
  comment: string | null;
}

export interface StoredSuggestion extends NewSuggestion {
  id: string;
  username: string;
  bookTitle: string;
  createdAt: Date;
}

export interface Resolution {
  outcome: SuggestionOutcome;
  reason: string | null;
  reviewerId: string;
  at: Date;
}

export abstract class CatalogSuggestions {
  abstract save(suggestion: NewSuggestion): Promise<string>;
  abstract findPending(id: string): Promise<StoredSuggestion | undefined>;
  abstract pendingOf(userId: string, bookId: string): Promise<StoredSuggestion[]>;
  abstract countPendingBy(userId: string): Promise<number>;
  abstract hasPending(userId: string, bookId: string, isbn?: string): Promise<boolean>;
  abstract pending(page: PageRequest): Promise<Page<StoredSuggestion>>;
  abstract countPending(): Promise<number>;
  abstract resolve(id: string, resolution: Resolution): Promise<void>;
  abstract withdraw(id: string, userId: string): Promise<boolean>;
  abstract forgetResolvedBefore(date: Date): Promise<number>;
}
