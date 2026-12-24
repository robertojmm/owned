import type { Book } from '@owned/catalog-domain';

export interface BookView {
  id: string;
  title: string;
  authors: readonly string[];
  isManual: boolean;
  isEditable: boolean;
  isCommon: boolean;
}

export interface ManualFlags {
  isManual: boolean;
  isEditable: boolean;
  isCommon: boolean;
}

export function toBookView(
  { id, title, authors }: Book,
  { isManual, isEditable, isCommon }: ManualFlags = {
    isManual: false,
    isEditable: false,
    isCommon: true,
  },
): BookView {
  return { id: id.toPrimitives(), title, authors, isManual, isEditable, isCommon };
}
