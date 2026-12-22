import {
  type BookMatch,
  type FoundBook,
  type FoundBookInformation,
  type FoundEdition,
  type FoundEditionInformation,
  MetadataProvider,
} from '@owned/catalog-application';
import type { Nullish } from '@owned/custom-types';
import { Isbn } from '@owned/shared-kernel';
import { TemporaryStore } from '@owned/temporary-store';

import type { Timer } from '../decorators/timer';

export const KNOWN = Isbn.fromString('9788466345347');
export const UNKNOWN = Isbn.fromString('9788466394697');
export const OTHER_UNKNOWN = Isbn.fromString('9788466378208');
export const SEARCH = { text: 'it', language: 'es' };

export const IT: BookMatch = {
  book: {
    source: { provider: 'stub', bookId: '1' },
    title: 'It',
    authors: ['Stephen King'],
  },
  edition: { title: 'It' },
};

export class FakeTimer implements Timer {
  constructor(private time = 0) {}

  now(): number {
    return this.time;
  }

  async wait(timeInMs: number): Promise<void> {
    const end = this.time + timeInMs;
    await new Promise(resolve => setImmediate(resolve));
    this.time = Math.max(this.time, end);
  }

  advance(seconds: number): void {
    this.time += seconds * 1_000;
  }
}

export class FakeTemporaryStore extends TemporaryStore {
  private readonly values = new Map<string, { value: unknown; expiresAt: number }>();

  constructor(private readonly timer: Timer) {
    super();
  }

  async get<Value>(key: string): Promise<Nullish<Value>> {
    return this.find(key)?.value as Nullish<Value>;
  }

  async set(key: string, value: unknown, ttlInSeconds: number): Promise<void> {
    this.values.set(key, { value, expiresAt: this.timer.now() + ttlInSeconds * 1_000 });
  }

  async delete(key: string): Promise<void> {
    this.values.delete(key);
  }

  async increment(key: string, ttlInSeconds: number): Promise<number> {
    const entry = this.find(key);
    const count = Number(entry?.value ?? 0) + 1;
    const expiresAt = entry?.expiresAt ?? this.timer.now() + ttlInSeconds * 1_000;

    this.values.set(key, { value: count, expiresAt });

    return count;
  }

  pushToList(): Promise<void> {
    throw new Error('Not needed');
  }

  lastOfList<Value>(): Promise<Value[]> {
    throw new Error('Not needed');
  }

  popFromList(): Promise<void> {
    throw new Error('Not needed');
  }

  private find(key: string) {
    const entry = this.values.get(key);

    return entry && entry.expiresAt > this.timer.now() ? entry : undefined;
  }
}

export class StubMetadataProvider extends MetadataProvider {
  readonly requestedAt: number[] = [];
  match: Nullish<BookMatch>;
  error: Nullish<Error>;

  constructor(private readonly timer: Timer) {
    super();
  }

  async findByIsbn(_isbn: Isbn): Promise<Nullish<BookMatch>> {
    this.register();

    return this.match;
  }

  async searchByTitle(): Promise<BookMatch[]> {
    this.register();

    return this.match ? [this.match] : [];
  }

  async findBook(): Promise<Nullish<FoundBook>> {
    this.register();

    return this.match?.book;
  }

  async findEditions(): Promise<FoundEdition[]> {
    this.register();

    return this.match ? [{ isbn: KNOWN, details: this.match.edition }] : [];
  }

  async findBookInformation(): Promise<Nullish<FoundBookInformation>> {
    this.register();

    return this.match && { description: 'A book' };
  }

  async findEditionInformation(): Promise<Nullish<FoundEditionInformation>> {
    this.register();

    return this.match && { pageCount: 100 };
  }

  private register(): void {
    this.requestedAt.push(this.timer.now());

    if (this.error) {
      throw this.error;
    }
  }
}
