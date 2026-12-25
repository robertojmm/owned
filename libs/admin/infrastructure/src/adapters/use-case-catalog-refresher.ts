import { CatalogRefresher, type RefreshedBook } from '@owned/admin-application';
import type { RefreshBookInformationUseCase } from '@owned/catalog-application';

export class UseCaseCatalogRefresher extends CatalogRefresher {
  constructor(private readonly refresh: RefreshBookInformationUseCase) {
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
}
