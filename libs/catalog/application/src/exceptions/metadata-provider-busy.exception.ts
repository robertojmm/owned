import { UnavailableException } from '@owned/domain-driven-design-application';

export class MetadataProviderBusyException extends UnavailableException {
  constructor(provider: string) {
    super(`Too many requests waiting for the metadata provider: '${provider}'`);
  }
}
