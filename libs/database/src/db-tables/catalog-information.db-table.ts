export interface CatalogInformationTables {
  bookInformation: BookInformationTuple;
  editionInformation: EditionInformationTuple;
}

export interface BookInformationTuple {
  bookId: string;
  description: string | null;
  firstPublishedYear: number | null;
  fetchedAt: Date;
}

export interface EditionInformationTuple {
  isbn: string;
  description: string | null;
  pageCount: number | null;
  format: string | null;
  series: string | null;
  fetchedAt: Date;
}
