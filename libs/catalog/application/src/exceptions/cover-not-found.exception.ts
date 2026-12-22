import { NotFoundException } from '@owned/domain-driven-design-application';

export class CoverNotFoundException extends NotFoundException {
  constructor(coverId: string) {
    super('Cover', coverId);
  }
}
