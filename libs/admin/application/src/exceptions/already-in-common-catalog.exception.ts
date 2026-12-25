import { ConflictException } from '@owned/domain-driven-design-application';

export class AlreadyInCommonCatalogException extends ConflictException {
  constructor(isbns: string[]) {
    super(`The common catalog already has ${isbns.join(', ')}`);
  }
}
