import { useQuery } from '@tanstack/react-query';

import { getJson } from '../api/get-json';
import type { BookMatch, Edition } from './types';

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

export function useBookSearch(text: string, language: string) {
  return useQuery({
    ...ASK_ONCE,
    queryKey: ['book-search', text, language],
    queryFn: ({ signal }) =>
      getJson<BookMatch[]>(`catalog/books?${new URLSearchParams({ text, language })}`, signal),
    enabled: text !== '',
  });
}
