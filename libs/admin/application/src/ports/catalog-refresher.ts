export interface RefreshedBook {
  descriptions: { source: string; language: string | null }[];
  editionCount: number;
}

export abstract class CatalogRefresher {
  abstract refreshBook(bookId: string, adminId: string): Promise<RefreshedBook>;
  abstract listEditions(bookId: string, adminId: string): Promise<void>;
}
