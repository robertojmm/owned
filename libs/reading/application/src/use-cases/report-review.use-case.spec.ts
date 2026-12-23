import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { NotFoundException } from '@owned/domain-driven-design-application';
import { DomainException } from '@owned/domain-driven-design-domain';
import { RecordingNotifier } from '@owned/notifications-application';

import { InMemoryReviewReports } from '../test-support/fakes';
import { ReportReviewUseCase } from './report-review.use-case';

describe('ReportReviewUseCase', () => {
  let reports: InMemoryReviewReports;
  let reportReview: ReportReviewUseCase;

  beforeEach(() => {
    reports = new InMemoryReviewReports();
    reports.reviews.set('review-1', { authorId: 'marta' });
    reportReview = new ReportReviewUseCase(reports, new RecordingNotifier());
  });

  it('keeps one report for each reader and review, with a tidy detail', async () => {
    await reportReview.execute({
      reporterId: 'lucas',
      reviewId: 'review-1',
      reason: 'spoilers',
      detail: '   ',
    });
    await reportReview.execute({ reporterId: 'lucas', reviewId: 'review-1', reason: 'spam' });

    assert.deepEqual(reports.reports, [
      { reviewId: 'review-1', reporterId: 'lucas', reason: 'spoilers', detail: null },
    ]);
  });

  it('refuses a review that cannot be seen and the review of the reader', async () => {
    await assert.rejects(
      reportReview.execute({ reporterId: 'lucas', reviewId: 'nope', reason: 'spam' }),
      NotFoundException,
    );
    await assert.rejects(
      reportReview.execute({ reporterId: 'marta', reviewId: 'review-1', reason: 'spam' }),
      DomainException,
    );
    assert.equal(reports.reports.length, 0);
  });
});
