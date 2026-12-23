import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { NotFoundException } from '@owned/domain-driven-design-application';
import { DomainException } from '@owned/domain-driven-design-domain';

import { InMemoryReviewVotes } from '../test-support/fakes';
import { MarkReviewHelpfulUseCase } from './mark-review-helpful.use-case';

describe('finding a review helpful', () => {
  const setUp = () => {
    const votes = new InMemoryReviewVotes();
    votes.reviews.set('review-1', { authorId: 'marta' });

    return { votes, mark: new MarkReviewHelpfulUseCase(votes) };
  };

  it('counts each reader once, and lets them take it back', async () => {
    const { votes, mark } = setUp();

    await mark.execute({ voterId: 'ana', reviewId: 'review-1', isHelpful: true });
    await mark.execute({ voterId: 'ana', reviewId: 'review-1', isHelpful: true });
    await mark.execute({ voterId: 'lucas', reviewId: 'review-1', isHelpful: true });
    assert.deepEqual([...votes.votes].sort(), ['review-1>ana', 'review-1>lucas']);

    await mark.execute({ voterId: 'ana', reviewId: 'review-1', isHelpful: false });
    assert.deepEqual([...votes.votes], ['review-1>lucas']);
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
