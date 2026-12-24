import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import { ConflictException, NotFoundException } from '@owned/domain-driven-design-application';
import { DomainException } from '@owned/domain-driven-design-domain';
import { RecordingNotifier } from '@owned/notifications-application';

import { GetOverviewQuery } from '../queries/get-overview.query';
import { ListReadersQuery } from '../queries/list-readers.query';
import { ListReportedReviewsQuery } from '../queries/list-reported-reviews.query';
import {
  FixedClock,
  InMemoryAdminLog,
  InMemoryManagedReaders,
  InMemoryModeratedReviews,
  StubAdminReports,
} from '../test-support/fakes';
import { BanReaderUseCase } from './ban-reader.use-case';
import { CloseReaderSessionsUseCase } from './close-reader-sessions.use-case';
import { DismissReportsUseCase } from './dismiss-reports.use-case';
import { RemoveReaderUseCase } from './remove-reader.use-case';
import { SetReviewerUseCase } from './set-reviewer.use-case';
import { TakeDownReviewUseCase } from './take-down-review.use-case';
import { UnbanReaderUseCase } from './unban-reader.use-case';

const actor = { adminId: 'admin-1', adminName: 'root' };

describe('admin panel', () => {
  let readers: InMemoryManagedReaders;
  let log: InMemoryAdminLog;

  beforeEach(() => {
    readers = new InMemoryManagedReaders();
    log = new InMemoryAdminLog();
    readers.add({ userId: 'u1', username: 'marta', role: 'reader' });
    readers.add({ userId: 'a2', username: 'boss', role: 'reader,admin' });
  });

  it('bans and unbans a reader, logging each action with its reason', async () => {
    await new BanReaderUseCase(readers, log).execute({ ...actor, userId: 'u1', reason: '  spam ' });
    assert.ok(readers.banned.has('u1'));
    await new UnbanReaderUseCase(readers, log).execute({ ...actor, userId: 'u1' });

    assert.equal(readers.banned.has('u1'), false);
    assert.deepEqual(
      log.entries.map(({ action, targetName, detail }) => ({ action, targetName, detail })),
      [
        { action: 'ban', targetName: 'marta', detail: 'spam' },
        { action: 'unban', targetName: 'marta', detail: null },
      ],
    );
  });

  it('never acts on an administrator and tells when the reader does not exist', async () => {
    await assert.rejects(
      new BanReaderUseCase(readers, log).execute({ ...actor, userId: 'a2' }),
      ConflictException,
    );
    await assert.rejects(
      new CloseReaderSessionsUseCase(readers, log).execute({ ...actor, userId: 'nobody' }),
      NotFoundException,
    );
    assert.equal(log.entries.length, 0);
  });

  it('makes a reader a reviewer and back, signing them out when it is taken back', async () => {
    const setReviewer = new SetReviewerUseCase(readers, log);
    readers.add({ userId: 'd3', username: 'demo', role: 'demo' });

    await setReviewer.execute({ ...actor, userId: 'u1', isReviewer: true });
    await setReviewer.execute({ ...actor, userId: 'u1', isReviewer: true });
    assert.equal(readers.readers.get('u1')?.role, 'reviewer');
    assert.deepEqual(readers.closed, []);

    await setReviewer.execute({ ...actor, userId: 'u1', isReviewer: false });
    assert.equal(readers.readers.get('u1')?.role, 'reader');
    assert.deepEqual(readers.closed, ['u1']);
    assert.deepEqual(
      log.entries.map(({ action }) => action),
      ['make-reviewer', 'unmake-reviewer'],
    );

    await assert.rejects(
      setReviewer.execute({ ...actor, userId: 'a2', isReviewer: true }),
      ConflictException,
    );
    await assert.rejects(
      setReviewer.execute({ ...actor, userId: 'd3', isReviewer: true }),
      DomainException,
    );
  });

  it('removes a reader only when their username is typed', async () => {
    const removeReader = new RemoveReaderUseCase(readers, log);

    await assert.rejects(
      removeReader.execute({ ...actor, userId: 'u1', confirmation: 'mart' }),
      DomainException,
    );
    assert.ok(readers.readers.has('u1'));

    await removeReader.execute({ ...actor, userId: 'u1', confirmation: ' Marta ' });
    assert.equal(readers.readers.has('u1'), false);
    assert.equal(log.entries[0]?.action, 'remove-reader');
  });

  it('takes down a review and keeps the title of the book in the log', async () => {
    const reviews = new InMemoryModeratedReviews();
    reviews.add('u1', 'b1', { username: 'marta', bookTitle: 'Dune' });
    const notifier = new RecordingNotifier();
    const takeDown = new TakeDownReviewUseCase(reviews, log, notifier);

    await takeDown.execute({
      ...actor,
      userId: 'u1',
      bookId: 'b1',
      rule: 'offensive',
      reason: 'insults',
    });
    await assert.rejects(
      takeDown.execute({ ...actor, userId: 'u1', bookId: 'b1', rule: 'spam' }),
      NotFoundException,
    );

    assert.equal(reviews.reviews.size, 0);
    assert.equal(log.entries[0]?.detail, 'Dune (offensive): insults');
    assert.deepEqual(notifier.notices, ['taken down b1>u1 for offensive']);
  });

  it('sums up the last twelve weeks, filling those without sign-ups', async () => {
    const reports = new StubAdminReports();
    reports.weeks = [{ weekStart: '2026-12-21', count: 2 }];
    await log.record({ ...actor, action: 'ban', targetName: 'marta', detail: null });

    const overview = await new GetOverviewQuery(reports, log, new FixedClock()).execute();

    assert.equal(reports.since?.toISOString(), '2026-10-05T00:00:00.000Z');
    assert.equal(overview.signUps.length, 12);
    assert.deepEqual(overview.signUps[0], { weekStart: '2026-10-05', count: 0 });
    assert.deepEqual(overview.signUps[11], { weekStart: '2026-12-21', count: 2 });
    assert.equal(overview.latestActions[0]?.targetName, 'marta');
    assert.equal(overview.readerCount, 3);
  });

  it('lists readers by page with a tidy search', async () => {
    const reports = new StubAdminReports();
    reports.readerRows = [
      {
        userId: 'a2',
        username: 'boss',
        name: 'Boss',
        role: 'reader,admin',
        isBanned: false,
        banReason: null,
        createdAt: new Date('2026-01-01T00:00:00Z'),
        lastActiveAt: null,
        isPublic: false,
        ownedCount: 1,
        readCount: 0,
        reviewCount: 0,
      },
    ];

    const page = await new ListReadersQuery(reports).execute({ search: '  BoS ', page: 2 });

    assert.equal(reports.lastSearch, 'bos');
    assert.deepEqual(reports.lastPage, { offset: 25, limit: 25 });
    assert.equal(page.items[0]?.isAdmin, true);
    assert.equal(page.items[0]?.lastActiveAt, undefined);
  });

  it('dismisses the pending reports of a review once, and logs it', async () => {
    const reviews = new InMemoryModeratedReviews();
    reviews.reported.set('r1', { username: 'marta', bookTitle: 'Dune' });
    const dismiss = new DismissReportsUseCase(reviews, log, new FixedClock());

    await dismiss.execute({ ...actor, reviewId: 'r1' });
    await assert.rejects(dismiss.execute({ ...actor, reviewId: 'r1' }), NotFoundException);

    assert.deepEqual(reviews.dismissed, [{ reviewId: 'r1', at: new Date('2026-12-22T10:00:00Z') }]);
    assert.deepEqual(
      log.entries.map(({ action, targetName, detail }) => ({ action, targetName, detail })),
      [{ action: 'dismiss-reports', targetName: 'marta', detail: 'Dune' }],
    );
  });

  it('lists reported reviews with every report, as dates', async () => {
    const reports = new StubAdminReports();
    reports.reportedRows = [
      {
        reviewId: 'r1',
        userId: 'u1',
        username: 'marta',
        isBanned: false,
        bookId: 'b1',
        bookTitle: 'Dune',
        text: 'Spoilers!',
        hasSpoilers: false,
        writtenAt: new Date('2026-12-01T00:00:00Z'),
        reports: [
          {
            reporterName: 'lucas',
            reason: 'spoilers',
            detail: null,
            reportedAt: new Date('2026-12-02T00:00:00Z'),
          },
        ],
      },
    ];

    const page = await new ListReportedReviewsQuery(reports).execute({});

    assert.deepEqual(page.items[0]?.reports, [
      {
        reporterName: 'lucas',
        reason: 'spoilers',
        detail: undefined,
        reportedAt: '2026-12-02T00:00:00.000Z',
      },
    ]);
    assert.equal(page.items[0]?.writtenAt, '2026-12-01T00:00:00.000Z');
  });
});
