import type { Book } from '@owned/catalog-domain';

export interface BookView {
  id: string;
  title: string;
  authors: readonly string[];
  isManual: boolean;
  isEditable: boolean;
}

export function toBookView(
  { id, title, authors }: Book,
  { isManual, isEditable } = { isManual: false, isEditable: false },
): BookView {
  return { id: id.toPrimitives(), title, authors, isManual, isEditable };
}
