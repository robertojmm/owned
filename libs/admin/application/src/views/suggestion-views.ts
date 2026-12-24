import type { BookCorrection, EditionCorrection } from '../ports/catalog-curation';
import type { BookChanges, EditionChanges, SuggestedChanges } from '../ports/catalog-suggestions';

export interface MySuggestionView {
  id: string;
  isbn?: string;
  changes: SuggestedChanges;
  comment?: string;
  createdAt: string;
}

export interface SuggestionView {
  id: string;
  username: string;
  bookId: string;
  bookTitle: string;
  isbn?: string;
  comment?: string;
  createdAt: string;
  isStale: boolean;
  book?: { current: BookCorrection; proposed: BookChanges };
  edition?: { current: EditionCorrection; proposed: EditionChanges };
}
