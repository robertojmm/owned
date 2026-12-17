import { Query } from '@owned/domain-driven-design-application';
import { UserId } from '@owned/shared-kernel';

import type { ShelfList, ShelfReader } from '../ports/shelf-reader';
import { type ShelfBook, toShelfBooks } from '../views/shelf-book';

export interface ListShelfInput {
  userId: string;
  list: ShelfList;
}

export class ListShelfQuery extends Query<ListShelfInput, ShelfBook[]> {
  constructor(private readonly shelves: ShelfReader) {
    super();
  }

  async execute({ userId, list }: ListShelfInput): Promise<ShelfBook[]> {
    return toShelfBooks(await this.shelves.findNewestFirst(list, UserId.fromString(userId)));
  }
}
