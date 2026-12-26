import { CatalogRefresher, type RefreshedBook } from '@owned/admin-application';
import type {
  ListEditionsUseCase,
  RefreshBookInformationUseCase,
} from '@owned/catalog-application';
import { UnavailableException } from '@owned/domain-driven-design-application';

const ANY_LANGUAGE = 'en';

export class UseCaseCatalogRefresher extends CatalogRefresher {
  constructor(
    private readonly refresh: RefreshBookInformationUseCase,
    private readonly editions: ListEditionsUseCase,
  ) {
    super();
  }

  async refreshBook(bookId: string, adminId: string): Promise<RefreshedBook> {
    const { descriptions, editionCount } = await this.refresh.execute({ bookId, userId: adminId });

    return {
      descriptions: descriptions.map(({ source, language }) => ({
        source,
        language: language ?? null,
      })),
      editionCount,
    };
  }

  async listEditions(bookId: string, adminId: string): Promise<void> {
    try {
      await this.editions.execute({ bookId, userId: adminId, language: ANY_LANGUAGE });
    } catch (error) {
      if (!(error instanceof UnavailableException)) {
        throw error;
      }
    }
  }
}
