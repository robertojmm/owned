<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/assets/mark-light.svg" />
    <img src="design/logo/mark-dark.svg" alt="" width="110" />
  </picture>
</p>

<h1 align="center">Owned?</h1>

<p align="center">Scan a book at the bookshop and know at once whether you already own it, even with no signal.</p>

<p align="center">
  <a href="https://github.com/robertojmm/owned/actions/workflows/ci.yml"><img src="https://github.com/robertojmm/owned/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-blue" alt="AGPL-3.0 license" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-149ECA?logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/PWA-5A0FC8?logo=pwa&logoColor=white" alt="PWA" />
  <img src="https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white" alt="Vercel" />
</p>

<p align="center"><a href="https://owned-library.vercel.app"><b>Try the demo</b></a>: no sign-up, a library of thirty books ready to touch</p>

<table align="center">
  <tr>
    <td><img src="screenshots/desktop/en/collection.png" alt="The collection on a computer, with the covers of the books" width="420" /></td>
    <td><img src="screenshots/desktop/en/reader.png" alt="Another reader's profile on a computer, with how alike the two of you read" width="420" /></td>
  </tr>
</table>

<table align="center">
  <tr>
    <td><img src="apps/web/public/landing/en/home.webp" alt="The home screen on a phone, with the book being read and the latest added" width="200" /></td>
    <td><img src="apps/web/public/landing/en/check.webp" alt="A scanned book that is already in the collection, on a phone" width="200" /></td>
    <td><img src="apps/web/public/landing/en/year.webp" alt="The year in review on a phone" width="200" /></td>
  </tr>
</table>

## Contents

- [Highlights](#highlights)
- [Design decisions](#design-decisions)
- [Privacy and security](#privacy-and-security)
- [Features](#features)
- [Stack](#stack)
  - [API](#api)
  - [Looking up books](#looking-up-books)
  - [Borrowed covers](#borrowed-covers)
  - [Completing books in the background](#completing-books-in-the-background)
  - [Merging duplicates](#merging-duplicates)
  - [Readers and goals](#readers-and-goals)
  - [Notifications](#notifications)
  - [Invitations](#invitations)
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

## Highlights

- **Offline first, on several devices.** The collection, wishes and readings live on the device, and every change works offline. Changes are stamped with a [hybrid logical clock](libs/sync/protocol/src/services/hybrid-clock.ts) and [merged field by field](libs/sync/protocol/src/entries/merge-entries.ts), and [property-based tests](libs/sync/protocol/src/convergence.spec.ts) check that any number of devices, in any order, with lost answers and slow clocks, end up with the same data.
- **A rule shared by client and server.** The [synchronisation protocol](libs/sync/protocol/src) is a library with no framework, used both by the [web](apps/web/src/device/synchroniser.ts) and by the [API](libs/sync/server/src), so the app gives the same answers with or without a connection.
- **Hexagonal architecture with bounded contexts.** Catalog, collection, reading and account each have a domain with no framework, use cases that only know ports, and adapters for Kysely and NestJS. Use cases that change several things run in a [unit of work](libs/kysely-unit-of-work/src/kysely-unit-of-work.ts).
- **Respectful of a free API.** Calls to Open Library go through a chain of decorators: a [cache of the books not found](libs/catalog/infrastructure/src/decorators/not-found-cache.metadata-provider-decorator.ts), a [circuit breaker](libs/catalog/infrastructure/src/decorators/circuit-breaker.metadata-provider-decorator.ts) and a [rate limit](libs/catalog/infrastructure/src/decorators/rate-limit.metadata-provider-decorator.ts) of one request per second shared by every serverless function.
- **Background jobs behind a port**, with [BullMQ](libs/job-queue/src/adapters/bullmq-job-queue.ts) on a Redis of your own and [Vercel Queues](libs/job-queue/src/adapters/vercel-job-queue.ts) in production. [The same tests](libs/job-queue/src/job-queue.spec.ts) run against both.
- **Notifications that can be taken back.** A [single port](libs/notifications/application/src/services/notifier.ts) lets every context tell readers what happened. Notices of the same kind are [grouped until read](libs/notifications/infrastructure/src/persistence/kysely-notification-inbox.ts), a follow or a vote taken back removes them, and [Web Push](libs/notifications/infrastructure/src/adapters/web-push-sender.ts) sends them to every device through the job queue.
- **Admin tools that keep data whole.** [Merging two duplicate books](libs/admin/infrastructure/src/persistence/kysely-catalog-curation.ts) moves editions, collections, wishes, readings, ratings and reviews in one transaction, and tells every device of each reader involved.
- **Tested against a real Postgres.** Over 700 tests, with [PGlite](https://pglite.dev) running an actual Postgres in memory, so no Docker is needed. End-to-end tests with Playwright, on two devices that lose their connection, live in the `e2e-tests` branch.

## Design decisions

- **Last writer wins, field by field, instead of a CRDT.** An entry is a few registers (whether it is kept, its book, its label), and a reading is one value. Comparing hybrid clocks is enough for that, keeps the protocol small enough to test exhaustively, and gives the result people expect: the latest decision wins, even from a phone with a slow clock.
- **Operations are idempotent.** Each change has its own id, and the server remembers those it has applied, so a lost answer can be retried safely. It forgets them after 30 days: one sent again later is answered as superseded when a newer change exists, so it never undoes anything.
- **Books and editions apart.** What you own is a book; its edition is optional and can be chosen later. An entry points to its edition through a composite foreign key `(isbn, book_id)`, so the database itself guarantees that an edition belongs to its book.
- **No email.** Accounts only need a username and a password. Whoever forgets the password signs in with a recovery code, of which only a fingerprint is kept.
- **Serverless, with no server of its own.** Web, API and jobs run on Vercel, with Neon and Upstash. Anything shared among functions, such as rate limits, lives in Redis, and jobs are retried and caught up by a daily cron.
- **The shared catalog is never overwritten.** Books found in Open Library are inserted, never updated, so a correction made by an admin or a reviewer stays.

## Privacy and security

- Profiles are private by default. A shared wish list shows only the wishes, never the collection or the readings, and its link can be changed or stopped at any time.
- Admins see figures, public reviews and reports, never what each reader keeps in their collection, readings or wishes. Reviewers see only the common catalog and the suggestions sent to it. Every action either takes is logged.
- Reports of a review never tell its author who sent them, and its author sees how many found it helpful, not who.
- A review taken down tells its author which of the published rules it broke, with the admin's explanation if there is one, and how to appeal.
- The app has a [privacy and terms page](apps/web/src/legal/legal-page.tsx) at `/legal`, linked from the sign-up form, the landing page, About and More. It sets out who is responsible, what is kept, why and for how long, who else handles it, and the rules for reviews. Owned? only uses the cookies needed for the session, and no analytics, so it needs no cookie banner.
- Following is only possible for public profiles. Their news shows when something was noted, never the dates of a reading, and how much of a book is read as a percentage, never the page.
- Notifications never name a reader whose profile is private, and a review found helpful tells how many, not who. Push messages go through the push service of each browser, and signing out stops them on that device.
- Accounts are created by invitation only. Only a hash of each invitation code is kept, so a link cannot be shown twice, and it never reaches the logs. Who invited whom is in the export, and goes away with either account.
- Readers can export their data, in JSON or CSV, and delete their account with everything in it.
- Requests to Open Library, Wikidata and Wikipedia carry details of books only, never anything about readers.
- Sensitive data is [redacted from the logs](apps/api/src/app/log-redaction.ts), and the endpoints open to anybody, such as recovery, public profiles, shared lists and demos, are rate limited.

## Features

- **Do I own it?** Scan a barcode, or search by title, author or ISBN, to know whether you own the book, another edition of it, or want it.
- **Collection and wish list**, filtered and sorted. A wish is for any edition or a given one, and goes away once fulfilled. The wish list can be shared by a link, with no account needed to open it.
- **Adding books**: one by one, up to 300 at a time by scanning or pasting ISBNs, or by hand when nobody knows them. Books saved with just their ISBN are completed in the background.
- **About each book**: covers (from another edition of the same book when its own is missing, and said so), synopsis in your language when there is one, pages, format and series, from Open Library. With no synopsis, the introduction of its Wikipedia article, in Spanish or English, with its link and license. When the synopsis can be read in more than one language, the reader can switch between them.
- **Readings and ratings**, with optional dates and as many rereads as wanted, the page you are on, a review once read, a yearly reading goal with its pace, and a year in review that can be shared as an image.
- **Readers**: a drawn picture, an optional public profile at `u/username`, and how alike two readers rate.
- **Social**: follow public readers and see what they start, how far they have read, what they finish, rate and review; discover readers who rate like you and the books they loved; mark the reviews that helped you.
- **Notifications**: a bell with new followers, reviews found helpful, goals reached, reviews taken down, answers to suggestions and, for admins and reviewers, new reports or suggestions. They can also arrive as push notifications on phones and computers.
- **Accounts by invitation**: each reader can have three invitation links waiting, which create one account each. Accounts come with a recovery code, password change, export and deletion. A demo account lets anyone try it without an invitation.
- **An admin panel** with figures, readers to ban, delete or make reviewers, reviews and reports to deal with, and the common catalog to correct, clean of duplicates, refresh from Open Library and Wikipedia, and give each edition the right cover.
- **Suggested changes**: any reader can suggest a correction to a book or edition of the common catalog, or propose a book they added by hand for it. Reviewers, chosen by an admin, accept it as it came, adjust it first or turn it down, and can correct the catalog, choose covers, merge duplicates and refresh a book themselves.
- **Sounds**: the scanner tells by ear whether you own the book, another edition or wish for it, and with every sound on, adding a book, finishing it, reaching the goal and new notifications sound too. Each device chooses all, only the scanner or none.
- **Installable** on phones and computers, it opens without a connection, and comes in Spanish and English.

## Stack

A pnpm monorepo in TypeScript, with two apps (`apps/api`, `apps/web`) and the libraries they share (`libs`).

### API

- **[NestJS](https://nestjs.com)** on Node.js, documented with Swagger. Requests and responses are described with **[TypeBox](https://github.com/sinclairzx81/typebox)** schemas, which validate requests and give their types.
- **Hexagonal architecture**, with a context for the `catalog`, shared by everybody, another for the `collection` of each reader, another for their `reading` and another for their `account`. Each one is split into three libraries:
  - `domain`: entities, value objects and rules, with no framework at all.
  - `application`: use cases and queries, which only know ports such as the repository.
  - `infrastructure`: the adapters, such as the Kysely repositories, the HTTP controllers and the Nest module.
- The `admin`, `social` and `notifications` contexts have no domain of their own: their use cases act on the other contexts through ports.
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

Synopses also come from **[Wikipedia](https://www.wikipedia.org)**, behind a [port of their own](libs/catalog/application/src/ports/summary-provider.ts):

- The [provider](libs/catalog/infrastructure/src/wikipedia/wikipedia.summary-provider.ts) looks for the Wikidata item of the Open Library work (`haswbstatement:P648=OL…W`) and, failing that, searches the title among written works (`haswbstatement:P50`). Open Library merges works and Wikidata is not always right about their ids, so an item is only taken if one of its names is the title of the book and the surname of one of its authors is that of an author of the book.
- From the item it takes the articles in Spanish and English, and the introduction of each. It is asked along with Open Library when the details of a book are refreshed, every 30 days, behind its own circuit breaker and rate limit.
- If Wikipedia does not answer, the book keeps what it had and is shown with what Open Library says.
- Admins and reviewers can [refresh a book](libs/catalog/application/src/use-cases/refresh-book-information.use-case.ts) without waiting the 30 days: the book is asked about at once, and its editions are left to be asked about the next time someone opens them, so one click never sends a burst of requests.
- [The synopsis shown](libs/catalog/application/src/views/edition-information-view.ts) is the first in the language of the reader among those of the edition and the book in Open Library, then the introduction from Wikipedia; failing that, the same order in any language. Open Library goes first because the introduction of an article tells about the book, not its story.
- The book page also gets one synopsis for each language, chosen in the same order, so the reader can switch language without another request. Those whose language cannot be told are not offered.
- A text from Wikipedia is shown with a link to its article and to its license, CC BY-SA 4.0, as the license asks.
- Every synopsis, from Open Library for the book or the edition and from Wikipedia, is kept in one table, `book_description`, with where it came from, its language and its address. The language of those from Open Library is guessed when they are fetched.

### Borrowed covers

When Open Library has no cover for an edition, it [borrows one](libs/catalog/infrastructure/src/open-library/to-found-editions.ts) from another edition of the same book: the newest in its language, else the newest in English. With neither, it keeps the drawn cover with its title and authors. An edition added by its ISBN without a cover of its own shows the drawn one at first, and a [job](libs/catalog/application/src/use-cases/borrow-cover.use-case.ts) lists the editions of its book to borrow one, unless they were listed in the last month. The covers in the search results are those of the work, only to be shown. A borrowed cover is marked as such, is shown with a note on the book page, and is replaced whenever a better one turns up, or taken back when none does, but a cover of its own never is.

Admins and reviewers can [choose the cover](libs/admin/application/src/use-cases/choose-cover.use-case.ts) of any edition, even one with its own, among the own covers of the other editions of its book, which are listed first if that was not done in the last month. The catalog panel filters the books with an edition without a cover, with a borrowed one or with a chosen one. A chosen cover is marked as borrowed, the automatic covers never replace it, and the cover it had before can be brought back, since it is kept aside. Every choice goes to the admin log.

### Completing books in the background

A book saved with just its ISBN is completed by a job, without its reader coming back:

- Jobs run one at a time, with up to ten books each and a pause of two seconds between books, which leaves room for the requests of the readers.
- A book that cannot be looked up does not stop the rest. It is tried again after 1, 5 and 30 minutes.
- Once a day, a cron asks again for every book still pending, which also covers any lost job.
- Up to 300 ISBNs can be sent at once. Those the catalog already knows are added straight away, and the rest are left to these jobs, which start without waiting.
- The same queue looks up the page count of the editions finished in a year, the first time someone opens that year in review, and borrows a cover for the editions that come without one.

### Merging duplicates

An admin can merge two books of the common catalog that are the same. In one transaction, editions, sources, collections, wishes, readings, ratings and reviews move to the book that stays:

- Owning one of them wins over wishing for the other.
- Readings are joined, and the most recent rating stays.
- When a reader reviewed both, the review of the book that stays is kept.

### Suggestions and reviewers

- The role `reviewer` grants the `curate` permission on the catalog, which admins also have. An admin gives or takes it from the readers panel; taking it closes the reviewer's sessions.
- A suggestion keeps only the fields that would change, with what they said when it was sent, so the reviewer is warned if someone changed them since. Each reader has one open suggestion per book or edition, up to 20 at once; a new one replaces the old.
- Accepting applies the change through the same corrections as the catalog tools, and the author is told whether it was applied, applied with changes or turned down, with the reason if there is one. Admins and reviewers are told how many are waiting.
- Proposing a book added by hand is a suggestion of another kind. It is refused while the common catalog has one of its ISBNs, and the reviewer is shown common books that could be the same one. Accepting it can correct the book and each of its editions first, and in one transaction the book and its editions lose their owner. They keep their ids, so the collection, readings and reviews of the reader stay as they were, and the book stays in the catalog if the reader later deletes their account.
- Answered suggestions are forgotten by the daily cron after 90 days.

### Readers and goals

- **Following** needs a public profile and no approval. Followers see what is started, finished, rated and reviewed, dated by when it was noted. The home page also shows the latest of public readers not followed yet.
- **Readers alike** have a public profile, at least three books rated in common and an affinity of 70 % or more. Recommendations are the books they and the readers followed rated four or five stars, among those the reader neither owns nor wants.
- **Reviews** are sorted by how many found them helpful, then by date.
- **Progress** is the page a reader is on, out of the pages of the book. They come from the edition when Open Library knows them, and can always be changed. It travels inside the reading, so it also works offline, and it goes away once the reading is finished. Followers only see the percentage.
- **A yearly goal** counts every reading finished in the year, rereads included; those with no date count on the day they were marked. Home shows its pace, and a public profile shows it to others.

### Notifications

- Other contexts tell what happened through a `Notifier` port. Each notice is kept in Postgres, grouped by kind until read, so ten votes on a review make a single notice.
- Taking back a follow or a vote before it is seen removes its notice. A goal reached is noticed when the reader next looks, or by the daily cron.
- The app asks for the unread count every two minutes and when it comes back to the front.
- For push, each device subscribes with the VAPID key of the server. A job sends every notice to the devices of its reader, in the language of each one, and forgets the subscriptions the browser no longer accepts. On iPhone and iPad they arrive only when the app is on the home screen.
- Notices older than 90 days are forgotten by the daily cron.

### Invitations

An account can only be created with an invitation, from «Más › Invitar a un amigo»:

- An [invitation](libs/account/application/src/use-cases/create-invitation.use-case.ts) is a link `/invite/<code>`: 24 random bytes, of which only the SHA-256 is kept. It creates one account and lasts 7 days.
- Each reader can have three waiting, neither used nor expired. They are counted with the row of the reader locked, so two requests at once cannot pass the limit. The admin has no limit, and demos cannot invite.
- [Signing up](libs/account/application/src/use-cases/sign-up-with-invitation.use-case.ts) claims the invitation with a conditional update, creates the account through `auth.api.signUpEmail`, and lets the invitation go again if that fails, so a mistake in the form does not use it up and two people cannot use it at once.
- The public route `/api/auth/sign-up/email` is closed with `disabledPaths`, which leaves `auth.api` working. The hooks still run, so accounts get a made-up email, and an IP can create five a day.
- The daily cron deletes the invitations that expired unused. Used ones keep who invited whom, and deleting either account clears its side.
- The admin of the migrations can invite from the start, so the first accounts need no command.

### Demo accounts

The landing page opens on a wall of covers moving behind the headline. They are classic novels, twenty for each language, picked by ISBN from Open Library and kept as small images in `apps/web/public/landing/<language>/covers/`, so the page asks nothing of Open Library either. They are not precached by the app, and every animation stops for whoever asks their system for less motion.

Anyone can try Owned? from the landing page without an account or an invitation:

- Each visitor gets an account of their own, with the role `demo`, filled with thirty sample books, readings and ratings. The books are in the code, so opening a demo asks nothing of Open Library.
- A demo cannot make its profile public, write reviews, share its wish list or make a recovery code, and its ratings are left out of what others see of a book.
- At most five demos an hour from the same place, and 300 open at once. The daily cron removes those a day old, with everything in them.
- Demos get no notifications.

### Web

- **[React](https://react.dev) 19** with **[Vite](https://vite.dev)** and **[React Router](https://reactrouter.com)**.
- **[TanStack Query](https://tanstack.com/query)** for server state.
- **[Tailwind CSS](https://tailwindcss.com) 4** for styles.
- **Barcode Detection API** for the scanner, with **[ZXing](https://github.com/Sec-ant/zxing-wasm)** in WebAssembly for browsers that lack it.
- **Service worker** made by **[Workbox](https://developer.chrome.com/docs/workbox)** through **[vite-plugin-pwa](https://vite-pwa-org.netlify.app)**, which keeps the app on the device, but never the answers of the API.
- **[i18next](https://www.i18next.com)** for translations.
- **Web Audio API** for the [sounds](apps/web/src/sounds/sounds.ts), made in the browser from tones and noise, so there are no audio files to download or license.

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

Before every push, raise the minor version with `pnpm version:minor`, or the patch version with `pnpm version:patch` for a fix. It updates every `package.json`, and the web shows it.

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
| `VAPID_PUBLIC_KEY` | Optional, for push notifications: made with `npx web-push generate-vapid-keys` |
| `VAPID_PRIVATE_KEY` | Optional: the private key made with the public one. Keep it secret |
| `VAPID_SUBJECT` | Optional: a contact for the push services, such as the url of the web |

## License

[GNU Affero General Public License v3.0](LICENSE). Copyright (c) 2026 robertojmm. Versions up to 0.46.0 were published under the MIT license.
