import type { BookCorrection, EditionCorrection, EditionFix } from '../ports/catalog-curation';
import type {
  BookChanges,
  EditionChanges,
  SuggestedChanges,
  SuggestionKind,
} from '../ports/catalog-suggestions';

export interface MySuggestionView {
  id: string;
  kind: SuggestionKind;
  isbn?: string;
  changes: SuggestedChanges;
  comment?: string;
  createdAt: string;
}

export interface SuggestionView {
  id: string;
  kind: SuggestionKind;
  username: string;
  bookId: string;
  bookTitle: string;
  isbn?: string;
  comment?: string;
  createdAt: string;
  isStale: boolean;
  book?: { current: BookCorrection; proposed: BookChanges };
  edition?: { current: EditionCorrection; proposed: EditionChanges };
  editions?: EditionFix[];
  duplicates?: { bookId: string; title: string; authors: string[] }[];
}
