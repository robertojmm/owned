import { useQuery } from '@tanstack/react-query';

import { getJson, postJson } from '../api/client';
import type { Book, BookKey, BookMatch, Edition, EditionOption, NewBook } from './types';

const ASK_ONCE = {
  staleTime: Number.POSITIVE_INFINITY,
  retry: false,
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
};

export function useEdition(isbn: string | undefined) {
  return useQuery({
    ...ASK_ONCE,
    queryKey: ['edition', isbn],
    queryFn: ({ signal }) => getJson<Edition>(`catalog/editions/${isbn}`, signal),
    enabled: isbn !== undefined,
  });
}

export function addBook(book: NewBook): Promise<{ id: string }> {
  return postJson('catalog/books', book);
}

export function useBook(key: BookKey, isEnabled: boolean) {
  return useQuery({
    ...ASK_ONCE,
    queryKey: ['book', key],
    queryFn: ({ signal }) =>
      getJson<Book>(
        'id' in key
          ? `catalog/books/${encodeURIComponent(key.id)}`
          : `catalog/books/by-source/${encodeURIComponent(key.provider)}/${encodeURIComponent(key.bookId)}`,
        signal,
      ),
    enabled: isEnabled,
  });
}

export function useEditions(bookId: string, language: string, isEnabled: boolean) {
  return useQuery({
    ...ASK_ONCE,
    queryKey: ['editions', bookId, language],
    queryFn: ({ signal }) =>
      getJson<EditionOption[]>(
        `catalog/books/${bookId}/editions?${new URLSearchParams({ language })}`,
        signal,
      ),
    enabled: isEnabled,
  });
}

export function useBookSearch(text: string, language: string) {
  return useQuery({
    ...ASK_ONCE,
    queryKey: ['book-search', text, language],
    queryFn: ({ signal }) =>
      getJson<BookMatch[]>(`catalog/books?${new URLSearchParams({ text, language })}`, signal),
    enabled: text !== '',
  });
}
