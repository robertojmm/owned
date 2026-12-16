import { ApplicationException } from '@owned/domain-driven-design-application';

export class MetadataProviderUnavailableException extends ApplicationException {
  constructor(provider: string, cause: unknown) {
    super(`Metadata provider unavailable: '${provider}'`, { cause });
  }
}
