import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, getJson, post, postJson, putJson, remove } from '../api/client';
import type { ReviewRule } from '../legal/legal';

export type AdminActionName =
  | 'ban'
  | 'unban'
  | 'close-sessions'
  | 'remove-reader'
  | 'remove-review'
  | 'dismiss-reports'
  | 'correct-book'
  | 'correct-edition'
  | 'merge-books'
  | 'make-reviewer'
  | 'unmake-reviewer'
  | 'accept-suggestion'
  | 'reject-suggestion'
  | 'share-book'
  | 'refresh-book'
  | 'choose-cover'
  | 'restore-cover';

export interface AdminAction {
  id: string;
  adminName: string;
  action: AdminActionName;
  targetName: string;
  detail?: string;
  createdAt: string;
}

export interface Overview {
  readerCount: number;
  demoCount: number;
  bannedCount: number;
  activeLastWeek: number;
  activeLastMonth: number;
  catalogBookCount: number;
  pendingBookCount: number;
  publicProfileCount: number;
  reviewCount: number;
  pendingReportCount: number;
  signUps: { weekStart: string; count: number }[];
  latestActions: AdminAction[];
}

export interface AdminReader {
  userId: string;
  username: string;
  name: string;
  isAdmin: boolean;
  isReviewer: boolean;
  isBanned: boolean;
  banReason?: string;
  createdAt: string;
  lastActiveAt?: string;
  isPublic: boolean;
  ownedCount: number;
  readCount: number;
  reviewCount: number;
}

export interface AdminReview {
  userId: string;
  username: string;
  isBanned: boolean;
  bookId: string;
  bookTitle: string;
  text: string;
  hasSpoilers: boolean;
  writtenAt: string;
}

export interface ReportedReview extends AdminReview {
  reviewId: string;
  reports: { reporterName: string; reason: string; detail?: string; reportedAt: string }[];
}

export interface PageOf<Item> {
  items: Item[];
  total: number;
  page: number;
  pageSize: number;
}

export type AdminProblem =
  | 'untouchable'
  | 'mismatch'
  | 'gone'
  | 'sourcesDown'
  | 'offline'
  | 'unexpected';

const ADMIN_KEY = ['admin'];

export function useOverview() {
  return useQuery({
    queryKey: [...ADMIN_KEY, 'overview'],
    queryFn: ({ signal }) => getJson<Overview>('admin/overview', signal),
    retry: false,
  });
}

export function useReaders(search: string, page: number) {
  const query = new URLSearchParams({ page: String(page) });

  if (search) {
    query.set('q', search);
  }

  return useQuery({
    queryKey: [...ADMIN_KEY, 'readers', search, page],
    queryFn: ({ signal }) => getJson<PageOf<AdminReader>>(`admin/readers?${query}`, signal),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useReviews(page: number) {
  return useQuery({
    queryKey: [...ADMIN_KEY, 'reviews', page],
    queryFn: ({ signal }) => getJson<PageOf<AdminReview>>(`admin/reviews?page=${page}`, signal),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useReportedReviews(page: number) {
  return useQuery({
    queryKey: [...ADMIN_KEY, 'reports', page],
    queryFn: ({ signal }) => getJson<PageOf<ReportedReview>>(`admin/reports?page=${page}`, signal),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function usePendingReports(isAdmin: boolean) {
  return useQuery({
    queryKey: [...ADMIN_KEY, 'reports', 'pending'],
    queryFn: ({ signal }) => getJson<{ count: number }>('admin/reports/pending', signal),
    enabled: isAdmin,
    staleTime: 60_000,
    retry: false,
  });
}

export function useDismissReports() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (reviewId: string) => remove(`admin/reports/${reviewId}`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ADMIN_KEY }),
  });
}

export interface CatalogBook {
  bookId: string;
  title: string;
  authors: string[];
  isFromOpenLibrary: boolean;
  editionCount: number;
  ownerCount: number;
  wisherCount: number;
  readerCount: number;
}

export interface CatalogEdition {
  isbn: string;
  title: string;
  subtitle?: string;
  publisher?: string;
  publishedYear?: number;
  language?: string;
  coverUrl?: string;
  isCoverBorrowed: boolean;
  isCoverChosen: boolean;
  ownerCount: number;
}

export type CoverFilter = 'missing' | 'borrowed' | 'chosen';

export interface CoverLender {
  isbn: string;
  title: string;
  publisher?: string;
  publishedYear?: number;
  language?: string;
  coverUrl: string;
}

export interface CoverChoices {
  coverUrl?: string;
  isCoverChosen: boolean;
  lenders: CoverLender[];
}

export interface CatalogBookDetail extends CatalogBook {
  editions: CatalogEdition[];
}

export interface EditionCorrection {
  title: string;
  subtitle?: string;
  publisher?: string;
  publishedYear?: number;
  language?: string;
}

export function useCatalog(search: string, page: number, cover?: CoverFilter) {
  const query = new URLSearchParams({ page: String(page) });

  if (search) {
    query.set('q', search);
  }
  if (cover) {
    query.set('cover', cover);
  }

  return useQuery({
    queryKey: [...ADMIN_KEY, 'catalog', search, page, cover],
    queryFn: ({ signal }) => getJson<PageOf<CatalogBook>>(`admin/catalog?${query}`, signal),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function useCatalogBook(bookId: string) {
  return useQuery({
    queryKey: [...ADMIN_KEY, 'catalog', 'book', bookId],
    queryFn: ({ signal }) => getJson<CatalogBookDetail>(`admin/catalog/${bookId}`, signal),
    retry: false,
  });
}

export function useCorrectBook(bookId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (correction: { title: string; authors: string[] }) =>
      putJson(`admin/catalog/${bookId}`, correction),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ADMIN_KEY }),
  });
}

export function useCorrectEdition(isbn: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (correction: EditionCorrection) =>
      putJson(`admin/editions/${encodeURIComponent(isbn)}`, correction),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ADMIN_KEY }),
  });
}

export function useCoverChoices(isbn: string) {
  return useQuery({
    queryKey: [...ADMIN_KEY, 'covers', isbn],
    queryFn: ({ signal }) =>
      getJson<CoverChoices>(`admin/editions/${encodeURIComponent(isbn)}/covers`, signal),
    retry: false,
  });
}

export function useChooseCover(isbn: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (lenderIsbn: string | undefined) =>
      lenderIsbn
        ? putJson(`admin/editions/${encodeURIComponent(isbn)}/cover`, { lenderIsbn })
        : remove(`admin/editions/${encodeURIComponent(isbn)}/cover`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['edition'] }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ADMIN_KEY }),
  });
}

export function useMergeBooks(keptBookId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (goneBookId: string) =>
      postJson<{ editionCount: number; readerCount: number }>(`admin/catalog/${keptBookId}/merge`, {
        goneBookId,
      }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ADMIN_KEY }),
  });
}

export interface RefreshedBook {
  descriptions: { source: 'open-library' | 'wikipedia'; language: string | null }[];
  editionCount: number;
}

export function useRefreshBook(bookId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => postJson<RefreshedBook>(`admin/catalog/${bookId}/refresh`, {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['edition'] }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ADMIN_KEY }),
  });
}

export type ReaderAction =
  | { kind: 'ban'; userId: string; reason?: string }
  | { kind: 'unban'; userId: string }
  | { kind: 'close-sessions'; userId: string }
  | { kind: 'make-reviewer'; userId: string }
  | { kind: 'unmake-reviewer'; userId: string }
  | { kind: 'remove'; userId: string; username: string; reason?: string };

function runReaderAction(action: ReaderAction): Promise<void> {
  const path = `admin/readers/${action.userId}`;

  switch (action.kind) {
    case 'ban':
      return post(`${path}/ban`, { reason: action.reason || undefined });
    case 'unban':
      return remove(`${path}/ban`);
    case 'close-sessions':
      return remove(`${path}/sessions`);
    case 'make-reviewer':
      return putJson(`${path}/reviewer`, {});
    case 'unmake-reviewer':
      return remove(`${path}/reviewer`);
    case 'remove':
      return remove(path, { username: action.username, reason: action.reason || undefined });
  }
}

export function useReaderAction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: runReaderAction,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ADMIN_KEY }),
  });
}

export function useTakeDownReview() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      userId,
      bookId,
      rule,
      reason,
    }: {
      userId: string;
      bookId: string;
      rule: ReviewRule;
      reason?: string;
    }) => remove(`admin/reviews/${userId}/${bookId}`, { rule, reason: reason || undefined }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ADMIN_KEY }),
  });
}

export function adminProblemOf(error: unknown): AdminProblem {
  if (!(error instanceof ApiError)) {
    return 'offline';
  }
  if (error.status === 409) {
    return 'untouchable';
  }
  if (error.status === 422) {
    return 'mismatch';
  }
  if (error.status === 503 || error.status === 429) {
    return 'sourcesDown';
  }

  return error.status === 404 ? 'gone' : 'unexpected';
}
