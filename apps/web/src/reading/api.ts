import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import type { ReadingChange } from '@owned/sync-protocol';

import { ApiError, getJson, post, putJson, remove } from '../api/client';
import { useKeptShelves } from '../collection/api';
import { addChanges } from '../device';
import { playSound } from '../sounds/play-sound';
import { useDeviceChanges } from '../sync/use-sync-status';
import { applyReadingChanges } from './apply-reading-changes';
import { readingSoundOf } from './reading-sound';
import { readingsQuery } from './readings-query';
import { toNewReadingChange } from './to-new-reading-change';
import type { BookReaders, BookReviews, ReadingGoal, ReadingStats, Review } from './types';

export function useReadings(userId: string, isEnabled = true) {
  const { data, isError, isFetching, refetch } = useQuery({
    ...readingsQuery(userId),
    retry: (failures, error) => error instanceof ApiError && failures < 1,
    enabled: isEnabled,
  });
  const changes = useDeviceChanges(userId);
  const books = useMemo(() => data && applyReadingChanges(data, changes ?? []), [data, changes]);

  return { data: books, isError, isFetching, refetch };
}

const goalKey = (userId: string, year: number) => ['reading', userId, 'goal', year];

export function useChangeReading(userId: string) {
  const queryClient = useQueryClient();
  const { data: books } = useReadings(userId, false);
  const shelves = useKeptShelves(userId);

  return useMutation({
    mutationFn: async (change: ReadingChange) => {
      const now = new Date();
      const year = now.getFullYear();
      const sound = readingSoundOf(
        change,
        books ?? [],
        queryClient.getQueryData<ReadingGoal>(goalKey(userId, year)),
        year,
      );
      await addChanges(userId, [toNewReadingChange(change, books ?? [], shelves, now)]);

      return sound;
    },
    onSuccess: sound => {
      if (sound) {
        playSound(sound.name, { count: sound.count });
      }
    },
  });
}

export function useReadingGoal(userId: string, year: number, isEnabled = true) {
  return useQuery({
    queryKey: goalKey(userId, year),
    queryFn: ({ signal }) => getJson<ReadingGoal>(`reading/goals/${year}`, signal),
    retry: false,
    enabled: isEnabled,
  });
}

export function useSetReadingGoal(userId: string, year: number) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (target: number | undefined) =>
      target === undefined
        ? remove(`reading/goals/${year}`)
        : putJson(`reading/goals/${year}`, { target }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: goalKey(userId, year) });
      queryClient.invalidateQueries({ queryKey: ['public-profile'] });
    },
  });
}

export function useReadingStats(userId: string, bookId: string) {
  return useQuery({
    queryKey: ['reading', userId, 'stats', bookId],
    queryFn: ({ signal }) => getJson<ReadingStats>(`reading/books/${bookId}/stats`, signal),
    retry: false,
  });
}

export function useBookReaders(userId: string, bookId: string) {
  return useQuery({
    queryKey: ['reading', userId, 'readers', bookId],
    queryFn: ({ signal }) => getJson<BookReaders>(`reading/books/${bookId}/readers`, signal),
    retry: false,
  });
}

const reviewsKey = (userId: string, bookId: string) => ['reading', userId, 'reviews', bookId];

export function useBookReviews(userId: string, bookId: string) {
  return useQuery({
    queryKey: reviewsKey(userId, bookId),
    queryFn: ({ signal }) => getJson<BookReviews>(`reading/books/${bookId}/reviews`, signal),
    retry: false,
  });
}

export const REPORT_REASONS = ['spoilers', 'offensive', 'spam', 'other'] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

export function useReportReview(reviewId: string) {
  return useMutation({
    mutationFn: (report: { reason: ReportReason; detail?: string }) =>
      post(`reading/reviews/${reviewId}/reports`, report),
  });
}

export function useMarkHelpful(userId: string, bookId: string, reviewId: string) {
  const queryClient = useQueryClient();
  const key = reviewsKey(userId, bookId);

  return useMutation({
    mutationFn: (isHelpful: boolean) => {
      const path = `reading/reviews/${reviewId}/helpful`;

      return isHelpful ? putJson(path, {}) : remove(path);
    },
    onMutate: async isHelpful => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<BookReviews>(key);

      if (previous) {
        queryClient.setQueryData<BookReviews>(key, {
          ...previous,
          reviews: previous.reviews.map(review =>
            review.id === reviewId && review.isHelpful !== isHelpful
              ? {
                  ...review,
                  isHelpful,
                  helpfulCount: review.helpfulCount + (isHelpful ? 1 : -1),
                }
              : review,
          ),
        });
      }

      return { previous };
    },
    onError: (_, __, context) => queryClient.setQueryData(key, context?.previous),
  });
}

export function useChangeReview(userId: string, bookId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (review: Review | undefined) => {
      if (review) {
        await putJson(`reading/books/${bookId}/review`, review);
      } else {
        await remove(`reading/books/${bookId}/review`);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reviewsKey(userId, bookId) });
      queryClient.invalidateQueries({ queryKey: ['public-profile'] });
    },
  });
}
