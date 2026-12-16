import { UnavailableException } from '@owned/domain-driven-design-application';

export class MetadataProviderUnavailableException extends UnavailableException {
  constructor(provider: string, cause: unknown) {
    super(`Metadata provider unavailable: '${provider}'`, { cause });
  }
}
