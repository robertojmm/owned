import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/client';
import type { Book, BookMatch, BookSource, Edition, EditionOption } from './types';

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

export function useBook({ provider, bookId }: BookSource, isEnabled: boolean) {
  return useQuery({
    ...ASK_ONCE,
    queryKey: ['book', provider, bookId],
    queryFn: ({ signal }) =>
      getJson<Book>(
        `catalog/books/by-source/${encodeURIComponent(provider)}/${encodeURIComponent(bookId)}`,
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
