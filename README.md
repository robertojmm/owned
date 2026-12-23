<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/assets/mark-light.svg" />
    <img src="design/logo/mark-dark.svg" alt="" width="110" />
  </picture>
</p>

<h1 align="center">Owned?</h1>

<p align="center">Know whether you already own a book before buying it again, live at <a href="https://owned-library.vercel.app">owned-library.vercel.app</a></p>

## Contents

- [Features](#features)
- [Stack](#stack)
  - [API](#api)
  - [Looking up books](#looking-up-books)
  - [Completing books in the background](#completing-books-in-the-background)
  - [Synchronisation](#synchronisation)
  - [Merging duplicates](#merging-duplicates)
  - [Demo accounts](#demo-accounts)
  - [Web](#web)
  - [Tooling](#tooling)
- [Running it](#running-it)
  - [Checks](#checks)
- [Admin account](#admin-account)
- [API documentation (Swagger)](#api-documentation-swagger)
- [Database (Postgres)](#database-postgres)
- [Redis](#redis)
- [Versioning](#versioning)
- [Deployment (Vercel)](#deployment-vercel)

## Features

- **Scan a barcode** with the camera, or search by title, author or ISBN, and the app tells whether you own the book, own another edition of it, or want it.
- **Books and editions.** What you own is a book, such as *It*. Its edition is optional: it can be added by its title alone, and choosing or scanning the edition later completes it instead of counting it twice.
- **About each book**: its synopsis, preferably in your language, and the pages, format and series of the edition, from Open Library. They are asked for the first time someone opens the book, and kept for a month.
- **Collection and wish list**, which can be filtered and sorted. A wish is for any edition or for a given one, and goes away once you own a book that fulfils it.
- **A wish list to share.** Its owner can share it with a link, which shows their wishes and the edition wanted to anyone who has it, without an account and without the collection or the readings. The link can be changed or stopped at any time, and stops working at once.
- **Books added by hand**, for those that nobody knows. Only their reader sees them, while those added by an admin are for everybody.
- **Many books at once**, scanning one after another or pasting their ISBNs, up to 300 at a time. Those the catalog knows are added straight away, and the rest are completed in the background.
- **Books saved with just their ISBN** when their details cannot be looked up. They are completed in the background.
- **Readings and ratings.** Each owned book keeps when it was read, as many times as it is read again, with optional dates. Once read, it can be rated from 1 to 5 stars. Everybody sees the average and how many have read it.
- **Covers**, served by Owned? itself and kept on the device, so they show without a connection too.
- **Public profiles.** Each reader has a drawn picture, and can make their profile public at `u/username`, with what they read and their reviews. Only readers with a public profile are named among those who read a book, and a profile tells how alike two readers rate.
- **Reviews** of the books read, which other readers can report without the author knowing who did.
- **The year in review**: the books read month by month, the favourites, the author of the year and the pages, counting only the editions known. It can be shared as an image.
- **Accounts** with username and password. No email is asked for: a recovery code, of which only a fingerprint is kept, lets in whoever forgets the password. Readers can change their password, export their data in JSON or CSV, and delete their account with everything in it.
- **A landing page**, with a demo account full of books to try it without signing up.
- **An admin panel** with the figures of Owned?, readers to ban or delete, reviews and reports to deal with, the common catalog to correct and its duplicates to merge, and a log of every action. It never shows what each reader keeps in their collection, readings or wishes.
- **Installable**, on phones and computers. It opens without a connection, and tells when there is a new version.
- **Works without coverage.** The collection and the wish list are kept on the device (IndexedDB, with Dexie), so both lists, the scanner and the search among your books work without a connection, with the same rules as the server. Adding, removing, marking as read and rating work too: the changes are kept on the device, sent once the connection is back, and merged with those of your other devices.
- **Spanish and English**, picked from the browser and changeable at any time.

## Stack

A pnpm monorepo in TypeScript, with two apps (`apps/api`, `apps/web`) and the libraries they share (`libs`).

### API

- **[NestJS](https://nestjs.com)** on Node.js, documented with Swagger. Requests and responses are described with **[TypeBox](https://github.com/sinclairzx81/typebox)** schemas, which validate requests and give their types.
- **Hexagonal architecture**, with a context for the `catalog`, shared by everybody, another for the `collection` of each reader, another for their `reading` and another for their `account`. Each one is split into three libraries:
  - `domain`: entities, value objects and rules, with no framework at all.
  - `application`: use cases and queries, which only know ports such as the repository.
  - `infrastructure`: the adapters, such as the Kysely repositories, the HTTP controllers and the Nest module.
- The `admin` context has no domain of its own: its use cases act on the other contexts through ports.
- **Unit of work** around the use cases that change several things, so that either all of them are saved or none is.
- **[PostgreSQL](https://www.postgresql.org)** through **[Kysely](https://kysely.dev)**, a type-safe query builder, with migrations that run on startup. Tests use **[PGlite](https://pglite.dev)**, an actual Postgres that lives in memory.
- **[Better Auth](https://www.better-auth.com)** for accounts and sessions.
- **Redis** for what has to be shared among serverless functions, such as rate limits.
- **Background jobs** behind a port, with **[BullMQ](https://bullmq.io)** on a Redis of your own and **[Vercel Queues](https://vercel.com/docs/queues)** in production. The same tests run against both.
- Structured logs with **pino**, with sensitive data redacted.

### Looking up books

Details come from **[Open Library](https://openlibrary.org)**, behind a port that allows for other providers. The books and editions found are kept in the catalog, so that they need not be asked for each time. Calls go through a chain of decorators:

1. **Not found cache**: an unknown ISBN is not asked for again within a day.
2. **Circuit breaker**: after five failures in a row, it stops asking for 30 seconds.
3. **Rate limit**: one request per second among all functions. Whoever would wait too long is told to try again.

### Completing books in the background

A book saved with just its ISBN is completed by a job, without its reader coming back:

- Jobs run one at a time, with up to ten books each and a pause of two seconds between books, which leaves room for the requests of the readers.
- A book that cannot be looked up does not stop the rest. It is tried again after 1, 5 and 30 minutes.
- Once a day, a cron asks again for every book still pending, which also covers any lost job.
- Up to 300 ISBNs can be sent at once. Those the catalog already knows are added straight away, and the rest are left to these jobs, which start without waiting.
- The same queue looks up the page count of the editions finished in a year, the first time someone opens that year in review.

### Synchronisation

Each device keeps its own copy of the lists and readings, and sends its changes as operations stamped with a hybrid logical clock. The server keeps a log of the state of every entry and reading of each reader, merges what each device sends field by field, the latest change winning, and tells the others what changed since they last asked. Changes made on the server, such as an admin merging two books, are written to the same log, so devices follow them too.

### Merging duplicates

An admin can merge two books of the common catalog that are the same. In one transaction, editions, sources, collections, wishes, readings, ratings and reviews move to the book that stays:

- Owning one of them wins over wishing for the other.
- Readings are joined, and the most recent rating stays.
- When a reader reviewed both, the review of the book that stays is kept.

### Demo accounts

Anyone can try Owned? from the landing page without signing up:

- Each visitor gets an account of their own, with the role `demo`, filled with thirty sample books, readings and ratings. The books are in the code, so opening a demo asks nothing of Open Library.
- A demo cannot make its profile public, write reviews, share its wish list or make a recovery code, and its ratings are left out of what others see of a book.
- At most five demos an hour from the same place, and 300 open at once. The daily cron removes those a day old, with everything in them.

### Web

- **[React](https://react.dev) 19** with **[Vite](https://vite.dev)** and **[React Router](https://reactrouter.com)**.
- **[TanStack Query](https://tanstack.com/query)** for server state.
- **[Tailwind CSS](https://tailwindcss.com) 4** for styles.
- **Barcode Detection API** for the scanner, with **[ZXing](https://github.com/Sec-ant/zxing-wasm)** in WebAssembly for browsers that lack it.
- **Service worker** made by **[Workbox](https://developer.chrome.com/docs/workbox)** through **[vite-plugin-pwa](https://vite-pwa-org.netlify.app)**, which keeps the app on the device, but never the answers of the API.
- **[i18next](https://www.i18next.com)** for translations.

### Tooling

- **pnpm** workspaces, with versions shared through a catalog.
- Tests with Node's own test runner (`node:test`), run through **tsx**, and property-based ones with **[fast-check](https://fast-check.dev)** for the synchronisation protocol.
- **[Biome](https://biomejs.dev)** to lint and format.
- **GitHub Actions** to check every push, with an actual Redis for the tests of the queue.
- **[Vercel](https://vercel.com)** hosts both apps, with **Neon** for Postgres and **Upstash** for Redis.

## Running it

Requires Node.js 22.20.0 and pnpm 10.34.6.

```sh
pnpm install
```

Then run each of these in its own terminal, and open http://localhost:5173

```sh
pnpm start:db
pnpm start:api
pnpm start:web
```

The scanner needs a secure page: the camera works on `localhost`, but not on a phone that opens the local address of your computer.

### Checks

```sh
pnpm check
pnpm typecheck
pnpm test
```

## Admin account

In development, the admin account signs in with username `admin` and password `Admin1234!`.

In any other environment, its password is taken from the `ADMIN_PASSWORD` environment variable the first time the API starts. Without it, nobody can sign in as admin.

## API documentation (Swagger)

It is served by the API at http://localhost:3000/api/docs

## Database (Postgres)

`pnpm start:db` runs PGlite, which needs no installation, and keeps its data in `.pglite`. To use an actual Postgres instead, run `docker compose up -d db`. Both listen on port 5433, so only one can run at a time.

The settings for development are in `apps/api/.local.env`.

Migrations run when the API starts. To create one, run `pnpm --filter @owned/database migrate:make descriptive_name`, and list it in `libs/database/src/migrations/index.ts`.

## Redis

Its url is set in the `REDIS_URL` environment variable. Without it everything is kept in memory, which is enough for development but not for serverless functions. Background jobs are kept there too, so those waiting are lost when the API stops.

To use an actual Redis in development, run `docker compose up -d redis` and set `REDIS_URL=redis://localhost:6379`. Jobs then run on BullMQ, within the API itself.

The tests of BullMQ are skipped unless `TEST_REDIS_URL` has the url of a Redis.

## Versioning

Before every push, raise the minor version with `pnpm version:minor`. It updates every `package.json`, and the web shows it.

## Deployment (Vercel)

Every push to `main` deploys both the web and the API, as set in `vercel.json`. Background jobs run in a third service, `worker`: it shares the code of the API, but Vercel makes private any function that receives messages from a queue.

These environment variables are needed:

| Variable | Value |
|---|---|
| `ENV` | `prod` |
| `SECRET` | A long random text |
| `DATABASE_URL` | Url of a Postgres database |
| `REDIS_URL` | Url of a Redis database |
| `CRON_SECRET` | A long random text, which Vercel sends when it calls the cron. Without it, the cron is rejected |
| `ADMIN_PASSWORD` | Optional |
| `BACKEND_URL` | Optional: the production url of the project by default |

## License

[MIT](LICENSE)
