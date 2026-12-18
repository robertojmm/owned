import { createRequire } from 'node:module';

import { BOOKS } from '../src/books.mjs';

const OPEN_LIBRARY = 'https://openlibrary.org';
const realFetch = globalThis.fetch;

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);

  return url.origin === OPEN_LIBRARY ? answer(url) : realFetch(input, init);
};

if (!process.env.E2E_DATABASE_URL) {
  useOneConnection();
}

function answer({ pathname, searchParams }) {
  if (pathname !== '/search.json') {
    return Response.json({ entries: [] });
  }

  const isbn = searchParams.get('isbn');
  const text = searchParams.get('q')?.toLowerCase();
  const found = BOOKS.filter(book => book.isbn === isbn || book.title.toLowerCase() === text);

  return Response.json({
    docs: found.map(({ work, title, author, isbn, publisher }) => ({
      key: `/works/${work}`,
      title,
      author_name: [author],
      editions: { docs: [{ title, isbn: [isbn], publisher: [publisher] }] },
    })),
  });
}

// PGlite mixes the answers of simultaneous connections, unlike an actual Postgres.
function useOneConnection() {
  const pg = createRequire(new URL('../../../libs/database/package.json', import.meta.url))('pg');
  const { Pool } = pg;

  pg.Pool = class extends Pool {
    constructor(options) {
      super({ ...options, max: 1 });
    }
  };
}
