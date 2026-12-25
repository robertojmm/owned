import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { EditionCorrection, PageOf } from '../admin/api';
import { getJson, post, postJson, remove } from '../api/client';

export interface BookValues {
  title: string;
  authors: string[];
}

export interface EditionValues {
  title: string;
  subtitle: string | null;
  publisher: string | null;
  publishedYear: number | null;
  language: string | null;
}

export interface SuggestedChanges {
  book?: Partial<BookValues>;
  edition?: Partial<EditionValues>;
}

export type SuggestionKind = 'change' | 'share';

export interface MySuggestion {
  id: string;
  kind: SuggestionKind;
  isbn?: string;
  changes: SuggestedChanges;
  comment?: string;
  createdAt: string;
}

export interface EditionWithIsbn extends EditionValues {
  isbn: string;
}

export interface Suggestion {
  id: string;
  kind: SuggestionKind;
  username: string;
  bookId: string;
  bookTitle: string;
  isbn?: string;
  comment?: string;
  createdAt: string;
  isStale: boolean;
  book?: { current: BookValues; proposed: Partial<BookValues> };
  edition?: { current: EditionValues; proposed: Partial<EditionValues> };
  editions?: EditionWithIsbn[];
  duplicates?: { bookId: string; title: string; authors: string[] }[];
}

export interface SuggestionRequest {
  bookId: string;
  isbn?: string;
  book?: BookValues;
  edition?: EditionCorrection;
  comment?: string;
}

export interface Overrides {
  book?: BookValues;
  edition?: EditionCorrection;
  editions?: (EditionCorrection & { isbn: string })[];
}

export interface Sharing {
  alreadyCommon: { isbn: string; bookId: string; bookTitle: string }[];
}

const CURATION_KEY = ['curation'];

export function useMySuggestions(bookId: string) {
  return useQuery({
    queryKey: [...CURATION_KEY, 'mine', bookId],
    queryFn: ({ signal }) =>
      getJson<MySuggestion[]>(`curation/suggestions?bookId=${bookId}`, signal),
    retry: false,
  });
}

export function useSuggestChange() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: SuggestionRequest) =>
      postJson<{ id: string }>('curation/suggestions', request),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CURATION_KEY }),
  });
}

export function useSharing(bookId: string) {
  return useQuery({
    queryKey: [...CURATION_KEY, 'sharing', bookId],
    queryFn: ({ signal }) => getJson<Sharing>(`curation/proposals/check?bookId=${bookId}`, signal),
    retry: false,
  });
}

export function useProposeBook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: { bookId: string; comment?: string }) =>
      postJson<{ id: string }>('curation/proposals', request),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CURATION_KEY }),
  });
}

export function useWithdrawSuggestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => remove(`curation/suggestions/${id}`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CURATION_KEY }),
  });
}

export function useSuggestionsToReview(page: number) {
  return useQuery({
    queryKey: [...CURATION_KEY, 'review', page],
    queryFn: ({ signal }) => getJson<PageOf<Suggestion>>(`curation/review?page=${page}`, signal),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function usePendingSuggestions(canCurate: boolean) {
  return useQuery({
    queryKey: [...CURATION_KEY, 'review', 'pending'],
    queryFn: ({ signal }) => getJson<{ count: number }>('curation/review/pending', signal),
    enabled: canCurate,
    staleTime: 60_000,
    retry: false,
  });
}

export function useAnswerSuggestion() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      answer:
        | { kind: 'accept'; id: string; overrides?: Overrides }
        | { kind: 'reject'; id: string; reason?: string },
    ) =>
      answer.kind === 'accept'
        ? post(`curation/review/${answer.id}/accept`, answer.overrides ?? {})
        : post(`curation/review/${answer.id}/reject`, { reason: answer.reason || undefined }),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: CURATION_KEY });
      queryClient.invalidateQueries({ queryKey: ['admin'] });
    },
  });
}
