import { type QueryClient, useQuery } from '@tanstack/react-query';

import { getJson, postJson, putJson, remove } from '../api/client';
import type {
  Book,
  BookKey,
  BookMatch,
  Edition,
  EditionInformation,
  EditionOption,
  NewBook,
} from './types';

const ASK_ONCE = {
  staleTime: Number.POSITIVE_INFINITY,
  retry: false,
  refetchOnWindowFocus: false,
};

export function useEdition(isbn: string | undefined) {
  return useQuery({
    ...ASK_ONCE,
    queryKey: ['edition', isbn],
    queryFn: ({ signal }) => getJson<Edition>(`catalog/editions/${isbn}`, signal),
    enabled: isbn !== undefined,
  });
}

export function useEditionInformation(isbn: string, language: string) {
  return useQuery({
    ...ASK_ONCE,
    queryKey: ['edition', isbn, 'information', language],
    queryFn: ({ signal }) =>
      getJson<EditionInformation>(
        `catalog/editions/${isbn}/information?${new URLSearchParams({ language })}`,
        signal,
      ),
  });
}

export function useEditionPages(isbn: string | undefined, language: string) {
  return useQuery({
    ...ASK_ONCE,
    queryKey: ['edition', isbn, 'information', language],
    queryFn: ({ signal }) =>
      getJson<EditionInformation>(
        `catalog/editions/${isbn}/information?${new URLSearchParams({ language })}`,
        signal,
      ),
    enabled: isbn !== undefined,
    select: information => information.pageCount,
  });
}

export function useEditionFormat(isbn: string | undefined, language: string) {
  return useQuery({
    ...ASK_ONCE,
    queryKey: ['edition', isbn, 'information', language],
    queryFn: ({ signal }) =>
      getJson<EditionInformation>(
        `catalog/editions/${isbn}/information?${new URLSearchParams({ language })}`,
        signal,
      ),
    enabled: isbn !== undefined,
    select: information => information.format,
  });
}

export function addBook(book: NewBook): Promise<{ id: string }> {
  return postJson('catalog/books', book);
}

export function editBook(id: string, book: NewBook): Promise<void> {
  return putJson(`catalog/books/${id}`, book);
}

export function removeBook(id: string): Promise<void> {
  return remove(`catalog/books/${id}`);
}

export function forgetBooks(queryClient: QueryClient): void {
  for (const key of ['book', 'edition', 'editions', 'book-search']) {
    queryClient.removeQueries({ queryKey: [key], type: 'inactive' });
    queryClient.invalidateQueries({ queryKey: [key] });
  }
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
