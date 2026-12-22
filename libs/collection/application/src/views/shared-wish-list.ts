import type { Nullish } from '@owned/custom-types';

import type { ShelfBook } from './shelf-book';

export interface SharedWish {
  title: Nullish<string>;
  originalTitle: Nullish<string>;
  authors: readonly string[];
  coverUrl: Nullish<string>;
  editions: {
    isbn: Nullish<string>;
    publisher: Nullish<string>;
    publishedYear: Nullish<number>;
  }[];
}

export interface SharedWishListView {
  ownerName: string;
  wishes: SharedWish[];
}

export function toSharedWishList(
  ownerName: string,
  wishes: readonly ShelfBook[],
): SharedWishListView {
  return {
    ownerName,
    wishes: wishes.map(({ title, originalTitle, authors, coverUrl, entries }) => ({
      title,
      originalTitle,
      authors,
      coverUrl,
      editions: entries.map(({ isbn, publisher, publishedYear }) => ({
        isbn,
        publisher,
        publishedYear,
      })),
    })),
  };
}
