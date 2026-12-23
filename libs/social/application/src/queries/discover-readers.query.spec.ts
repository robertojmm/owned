import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { InMemoryDiscovery } from '../test-support/fakes';
import { DiscoverReadersQuery } from './discover-readers.query';

const card = (username: string) => ({
  username,
  name: username,
  avatar: { style: 'lorelei' as const, seed: username },
});

const rated = (username: string, pairs: [number, number][], isFollowed = false) =>
  pairs.map(([theirs, mine], index) => ({
    reader: card(username),
    readerId: `id-${username}`,
    isFollowed,
    bookId: `book-${index}`,
    theirs,
    mine,
  }));

describe('discovering readers', () => {
  it('suggests the readers who rate alike and are not followed, the most alike first', async () => {
    const discovery = new InMemoryDiscovery();
    discovery.rated = [
      ...rated('close', [
        [5, 5],
        [4, 4],
        [3, 4],
      ]),
      ...rated('closest', [
        [5, 5],
        [4, 4],
        [3, 3],
      ]),
      ...rated('far', [
        [1, 5],
        [2, 5],
        [5, 1],
      ]),
      ...rated('few', [
        [5, 5],
        [4, 4],
      ]),
      ...rated(
        'friend',
        [
          [5, 5],
          [4, 4],
          [3, 3],
        ],
        true,
      ),
    ];

    const { similar } = await new DiscoverReadersQuery(discovery).execute({ viewerId: 'id-ana' });

    assert.deepEqual(
      similar.map(({ reader, percent }) => [reader.username, percent]),
      [
        ['closest', 100],
        ['close', 92],
      ],
    );
  });

  it('recommends from the followed and the alike, and asks nothing when there is nobody', async () => {
    const discovery = new InMemoryDiscovery();
    const query = new DiscoverReadersQuery(discovery);

    assert.deepEqual(await query.execute({ viewerId: 'id-ana' }), {
      similar: [],
      recommendations: [],
    });
    assert.deepEqual(discovery.askedFor, []);

    discovery.followedIds = ['id-friend'];
    discovery.rated = [
      ...rated('alike', [
        [5, 5],
        [4, 4],
        [3, 3],
      ]),
    ];
    await query.execute({ viewerId: 'id-ana' });
    assert.deepEqual(discovery.askedFor, [['id-friend', 'id-alike']]);
  });
});
