import type { Book } from '@owned/catalog-domain';

export interface BookView {
  id: string;
  title: string;
  authors: readonly string[];
}

export function toBookView({ id, title, authors }: Book): BookView {
  return { id: id.toPrimitives(), title, authors };
}
