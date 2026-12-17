import type { BookReference } from '@owned/collection-domain';

export abstract class BookDirectory {
  abstract isKnown(reference: BookReference): Promise<boolean>;
}
