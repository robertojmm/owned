import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { NotFoundException } from '@owned/domain-driven-design-application';
import { DomainException } from '@owned/domain-driven-design-domain';
import { RecordingNotifier } from '@owned/notifications-application';

import { GetFollowStatusQuery } from '../queries/get-follow-status.query';
import { GetFollowedActivityQuery } from '../queries/get-followed-activity.query';
import { GetRecentActivityQuery } from '../queries/get-recent-activity.query';
import { ListFollowsQuery } from '../queries/list-follows.query';
import { InMemoryActivityReader, InMemoryFollows } from '../test-support/fakes';
import { FollowReaderUseCase, MAX_FOLLOWED_READERS } from './follow-reader.use-case';
import { UnfollowReaderUseCase } from './unfollow-reader.use-case';

const NOW = new Date('2026-12-23T12:00:00Z');
const clock = { now: () => NOW };
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);

describe('following readers', () => {
  let follows: InMemoryFollows;
  let follow: FollowReaderUseCase;

  beforeEach(() => {
    follows = new InMemoryFollows();
    follow = new FollowReaderUseCase(follows, new RecordingNotifier());
    follows.add('ana');
    follows.add('marta');
    follows.add('lucas', false);
  });

  it('follows a public reader once, however many times it is asked', async () => {
    await follow.execute({ followerId: 'id-ana', username: 'marta' });
    await follow.execute({ followerId: 'id-ana', username: 'marta' });

    assert.deepEqual([...follows.edges], ['id-ana>id-marta']);
  });

  it('never follows a private reader, an unknown one or oneself', async () => {
    await assert.rejects(
      follow.execute({ followerId: 'id-ana', username: 'lucas' }),
      NotFoundException,
    );
    await assert.rejects(
      follow.execute({ followerId: 'id-ana', username: 'nadie' }),
      NotFoundException,
    );
    await assert.rejects(
      follow.execute({ followerId: 'id-ana', username: 'ana' }),
      DomainException,
    );
  });

  it('stops at the most readers that can be followed', async () => {
    for (let index = 0; index < MAX_FOLLOWED_READERS; index++) {
      follows.edges.add(`id-ana>id-other-${index}`);
    }

    await assert.rejects(
      follow.execute({ followerId: 'id-ana', username: 'marta' }),
      DomainException,
    );
  });

  it('unfollows even a reader who made their profile private', async () => {
    follows.edges.add('id-ana>id-lucas');

    await new UnfollowReaderUseCase(follows, new RecordingNotifier()).execute({
      followerId: 'id-ana',
      username: 'lucas',
    });

    assert.deepEqual([...follows.edges], []);
  });

  it('tells the figures of a public profile, and hides a private one but to its owner', async () => {
    follows.edges.add('id-ana>id-marta');
    follows.edges.add('id-lucas>id-marta');
    const status = new GetFollowStatusQuery(follows);

    assert.deepEqual(await status.execute({ viewerId: 'id-ana', username: 'marta' }), {
      followerCount: 2,
      followingCount: 0,
      isFollowing: true,
      isOwn: false,
    });
    await assert.rejects(
      status.execute({ viewerId: 'id-ana', username: 'lucas' }),
      NotFoundException,
    );
    assert.equal((await status.execute({ viewerId: 'id-lucas', username: 'lucas' })).isOwn, true);
  });

  it('names only the followers with a public profile, and counts the rest', async () => {
    follows.edges.add('id-ana>id-marta');
    follows.edges.add('id-lucas>id-marta');

    const { followers } = await new ListFollowsQuery(follows).execute({ userId: 'id-marta' });

    assert.deepEqual(
      followers.shown.map(({ username }) => username),
      ['ana'],
    );
    assert.equal(followers.hiddenCount, 1);
  });
});

describe('activity of readers', () => {
  const item = (username: string, at: Date) => ({
    reader: { username, name: username, avatar: { style: 'lorelei' as const, seed: username } },
    book: { id: `book-${username}-${at.getTime()}`, title: 'Dune', authors: [] },
    status: 'finished' as const,
    rating: 5,
    at,
  });

  it('pages what the followed readers did in the last three months', async () => {
    const activity = new InMemoryActivityReader();
    activity.items = Array.from({ length: 25 }, (_, index) => item('marta', daysAgo(index + 1)));
    activity.items.push(item('marta', daysAgo(100)));
    const query = new GetFollowedActivityQuery(activity, clock);

    const first = await query.execute({ viewerId: 'id-ana' });
    const second = await query.execute({ viewerId: 'id-ana', before: first.nextBefore });

    assert.equal(first.items.length, 20);
    assert.equal(second.items.length, 5);
    assert.equal(second.nextBefore, undefined);
    assert.equal(activity.searches[0].scope, 'followed');
  });

  it('shows the latest of a few other readers, one each', async () => {
    const activity = new InMemoryActivityReader();
    activity.items = [
      item('marta', daysAgo(1)),
      item('marta', daysAgo(2)),
      ...['lucas', 'ines', 'pablo', 'sara', 'eva', 'leo'].map((name, index) =>
        item(name, daysAgo(index + 3)),
      ),
    ];

    const shown = await new GetRecentActivityQuery(activity, clock).execute({ viewerId: 'id-ana' });

    assert.deepEqual(
      shown.map(({ reader }) => reader.username),
      ['marta', 'lucas', 'ines', 'pablo', 'sara'],
    );
    assert.equal(activity.searches[0].scope, 'others');
  });
});
