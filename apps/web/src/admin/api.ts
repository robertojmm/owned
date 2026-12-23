import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { ApiError, getJson, post, remove } from '../api/client';

export type AdminActionName =
  | 'ban'
  | 'unban'
  | 'close-sessions'
  | 'remove-reader'
  | 'remove-review'
  | 'dismiss-reports';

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

export type AdminProblem = 'untouchable' | 'mismatch' | 'gone' | 'offline' | 'unexpected';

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

export type ReaderAction =
  | { kind: 'ban'; userId: string; reason?: string }
  | { kind: 'unban'; userId: string }
  | { kind: 'close-sessions'; userId: string }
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
    mutationFn: ({ userId, bookId, reason }: { userId: string; bookId: string; reason?: string }) =>
      remove(`admin/reviews/${userId}/${bookId}`, { reason: reason || undefined }),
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

  return error.status === 404 ? 'gone' : 'unexpected';
}
