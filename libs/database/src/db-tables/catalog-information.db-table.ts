export interface CatalogInformationTables {
  bookInformation: BookInformationTuple;
  editionInformation: EditionInformationTuple;
  bookDescription: BookDescriptionTuple;
}

export interface BookInformationTuple {
  bookId: string;
  firstPublishedYear: number | null;
  fetchedAt: Date;
}

export interface EditionInformationTuple {
  isbn: string;
  pageCount: number | null;
  format: string | null;
  series: string | null;
  fetchedAt: Date;
}

export interface BookDescriptionTuple {
  bookId: string | null;
  isbn: string | null;
  source: string;
  language: string | null;
  text: string;
  url: string | null;
}
