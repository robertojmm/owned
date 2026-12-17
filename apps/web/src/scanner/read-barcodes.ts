import { parseIsbn } from '../books/parse-search';

export type Reading = { type: 'isbn'; isbn: string } | { type: 'other' } | { type: 'nothing' };

export function readBarcodes(barcodes: readonly { rawValue: string }[]): Reading {
  const isbn = barcodes
    .map(({ rawValue }) => parseIsbn(rawValue))
    .find(value => value !== undefined);

  if (isbn) {
    return { type: 'isbn', isbn };
  }

  return { type: barcodes.length > 0 ? 'other' : 'nothing' };
}
