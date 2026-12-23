import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { NotFoundException } from '@owned/domain-driven-design-application';
import { DomainException } from '@owned/domain-driven-design-domain';
import { RecordingNotifier } from '@owned/notifications-application';

import { InMemoryReviewVotes } from '../test-support/fakes';
import { MarkReviewHelpfulUseCase } from './mark-review-helpful.use-case';

describe('finding a review helpful', () => {
  const setUp = () => {
    const votes = new InMemoryReviewVotes();
    votes.reviews.set('review-1', { authorId: 'marta' });
    const notifier = new RecordingNotifier();

    return { votes, notifier, mark: new MarkReviewHelpfulUseCase(votes, notifier) };
  };

  it('counts each reader once, and lets them take it back', async () => {
    const { votes, notifier, mark } = setUp();

    await mark.execute({ voterId: 'ana', reviewId: 'review-1', isHelpful: true });
    await mark.execute({ voterId: 'ana', reviewId: 'review-1', isHelpful: true });
    await mark.execute({ voterId: 'lucas', reviewId: 'review-1', isHelpful: true });
    assert.deepEqual([...votes.votes].sort(), ['review-1>ana', 'review-1>lucas']);

    await mark.execute({ voterId: 'ana', reviewId: 'review-1', isHelpful: false });
    assert.deepEqual([...votes.votes], ['review-1>lucas']);
    assert.deepEqual(notifier.notices, [
      'helpful review-1>marta',
      'helpful review-1>marta',
      'unhelpful review-1>marta',
    ]);
  });

  it('is not for unknown reviews, nor for their own author', async () => {
    const { mark } = setUp();

    await assert.rejects(
      mark.execute({ voterId: 'ana', reviewId: 'nope', isHelpful: true }),
      NotFoundException,
    );
    await assert.rejects(
      mark.execute({ voterId: 'marta', reviewId: 'review-1', isHelpful: true }),
      DomainException,
    );
  });
});
