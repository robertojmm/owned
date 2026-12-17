export interface EditionDetails {
  title: string;
  subtitle?: string;
  publisher?: string;
  publishedYear?: number;
  language?: string;
  coverUrl?: string;
}

export interface Edition extends EditionDetails {
  isbn: string;
  book: { id: string; title: string; authors: string[] };
}

export interface BookMatch {
  book: {
    source: { provider: string; bookId: string };
    title: string;
    authors: string[];
  };
  edition: EditionDetails;
}
