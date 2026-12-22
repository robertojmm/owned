import type { Nullish } from '@owned/custom-types';
import type { ReaderProfile, SharedRating } from '@owned/reading-domain';
import type { UserId } from '@owned/shared-kernel';

import {
  PublicProfileReader,
  type PublicReader,
  type RatedBook,
  type ReaderBooks,
} from '../ports/public-profile-reader';
import { ReaderProfileRepository } from '../ports/reader-profile.repository';

export class InMemoryReaderProfiles extends ReaderProfileRepository {
  readonly saved = new Map<string, ReaderProfile>();

  async find(userId: UserId): Promise<Nullish<ReaderProfile>> {
    return this.saved.get(userId.toPrimitives());
  }

  async save(profile: ReaderProfile): Promise<void> {
    this.saved.set(profile.userId.toPrimitives(), profile);
  }
}

export class InMemoryPublicProfileReader extends PublicProfileReader {
  readonly readers: PublicReader[] = [];
  readonly books = new Map<string, ReaderBooks>();

  async findReader(username: string): Promise<Nullish<PublicReader>> {
    return this.readers.find(reader => reader.username === username);
  }

  readonly sharedRatings: SharedRating<RatedBook>[] = [];

  async findSharedRatings(): Promise<SharedRating<RatedBook>[]> {
    return this.sharedRatings;
  }

  async findBooks(userId: UserId): Promise<ReaderBooks> {
    return (
      this.books.get(userId.toPrimitives()) ?? {
        ownedCount: 0,
        readCount: 0,
        reading: [],
        read: [],
      }
    );
  }
}
