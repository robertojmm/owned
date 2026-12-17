import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';

import { NotFoundException } from '@owned/domain-driven-design-application';
import { BookId, UserId } from '@owned/shared-kernel';

import { BookInUseException } from '../exceptions/book-in-use.exception';
import { EditionAlreadyKnownException } from '../exceptions/edition-already-known.exception';
import { FakeBookUsage, FakeUnitOfWork, InMemoryCatalogRepository } from '../test-support/fakes';
import { AddManualBookUseCase } from './add-manual-book.use-case';
import { EditManualBookUseCase } from './edit-manual-book.use-case';
import { RemoveManualBookUseCase } from './remove-manual-book.use-case';

const userId = UserId.generate().toPrimitives();
const stranger = UserId.generate().toPrimitives();
const isbn = '9788466345347';
const otherIsbn = '9788466356961';
const stories = { userId, isShared: false, title: 'Cuentos', authors: ['Ana'], edition: { isbn } };

describe('Correcting a book added by hand', () => {
  let catalog: InMemoryCatalogRepository;
  let usage: FakeBookUsage;
  let add: AddManualBookUseCase;
  let edit: EditManualBookUseCase;
  let remove: RemoveManualBookUseCase;

  beforeEach(() => {
    const uow = new FakeUnitOfWork();
    catalog = new InMemoryCatalogRepository();
    usage = new FakeBookUsage();
    add = new AddManualBookUseCase(catalog, uow);
    edit = new EditManualBookUseCase(catalog, usage, uow);
    remove = new RemoveManualBookUseCase(catalog, usage, uow);
  });

  test('changes the book and the edition of those who have it', async () => {
    const { id } = await add.execute(stories);

    await edit.execute({
      id,
      userId,
      canShare: false,
      title: 'Cuentos del sur',
      authors: ['Ana', 'Luis'],
      edition: { isbn: otherIsbn },
    });

    const book = await catalog.findBook(BookId.fromString(id), UserId.fromString(userId));
    assert.equal(book?.title, 'Cuentos del sur');
    assert.deepEqual(usage.editions, [undefined, otherIsbn]);
    assert.equal(catalog.manualBooks[0].ownerId?.toPrimitives(), userId);
  });

  test('may keep its ISBN, but not take that of another book', async () => {
    const { id } = await add.execute(stories);
    await add.execute({ ...stories, edition: { isbn: otherIsbn } });
    const input = { ...stories, id, canShare: false };

    await edit.execute(input);
    await assert.rejects(
      edit.execute({ ...input, edition: { isbn: otherIsbn } }),
      EditionAlreadyKnownException,
    );
  });

  test('is only for its reader, and for admins when it is shared', async () => {
    const own = await add.execute(stories);
    const shared = await add.execute({ ...stories, isShared: true, edition: undefined });
    const change = (id: string, userId: string, canShare: boolean) =>
      edit.execute({ id, userId, canShare, title: 'x', authors: [] });

    await assert.rejects(change(own.id, stranger, false), NotFoundException);
    await assert.rejects(change(own.id, stranger, true), NotFoundException);
    await assert.rejects(change(shared.id, stranger, false), NotFoundException);
    await assert.rejects(change(BookId.generate().toPrimitives(), userId, true), NotFoundException);
    await change(shared.id, stranger, true);
  });

  test('removes it unless others have it', async () => {
    const { id } = await add.execute(stories);
    const input = { id, userId, canShare: false };

    await assert.rejects(remove.execute({ ...input, userId: stranger }), NotFoundException);
    usage.hasOthers = true;
    await assert.rejects(remove.execute(input), BookInUseException);
    assert.equal(catalog.manualBooks.length, 1);

    usage.hasOthers = false;
    await remove.execute(input);
    assert.equal(catalog.manualBooks.length, 0);
    assert.deepEqual(usage.removed, [id]);
  });
});
