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
  <img src="https://img.shields.io/github/package-json/v/robertojmm/owned?label=version" alt="Version" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-AGPL--3.0-blue" alt="AGPL-3.0 license" /></a>
  <a href="https://owned-library.vercel.app"><img src="https://img.shields.io/badge/demo-try_it%2C_no_sign--up-ff5a36" alt="Try the demo, no sign-up" /></a>
</p>

<p align="center"><b>English</b> · <a href="README.es.md">Español</a></p>

<p align="center"><a href="https://owned-library.vercel.app"><b>Try the demo</b></a>: no sign-up, a library of thirty books ready to touch</p>

<table align="center">
  <tr>
    <td><img src="screenshots/desktop/en/landing.png" alt="The landing page, with a wall of classic covers moving behind the headline" width="420" /></td>
    <td><img src="screenshots/desktop/en/collection.png" alt="The collection on a computer, with the covers of the books" width="420" /></td>
  </tr>
</table>

<table align="center">
  <tr>
    <td align="center" width="25%"><h3>0</h3><sub>bars of signal needed<br />to scan and check</sub></td>
    <td align="center" width="25%"><h3>0</h3><sub>emails asked, ads<br />or trackers</sub></td>
    <td align="center" width="25%"><h3>1/s</h3><sub>requests to Open Library at most,<br />shared by every function</sub></td>
    <td align="center" width="25%"><h3>800+</h3><sub>tests against<br />a real Postgres</sub></td>
  </tr>
</table>

## Why Owned?

- **It answers in the bookshop.** Scan the barcode and know at once whether you own the book, another edition of it, or wish for it.
- **It works with no signal, on every device.** Your collection, wishes and readings live on the phone, and every change made offline reaches your other devices once the network is back.
- **It asks nothing about you.** A username and a password are enough. No email, no analytics, no ads.
- **It's social only if you want it to be.** Profiles are private by default. Make yours public to follow readers, find those who rate like you and share your reviews.
- **It's yours to take away.** Export everything in JSON or CSV, delete your account with all in it, or run your own copy: the code is open.

## Features

<table align="center">
  <tr>
    <td align="center" width="33%"><img src="apps/web/public/landing/en/check.webp" alt="A scanned book that is already in the collection, on a phone" width="200" /><br /><b>Do I own it?</b><br /><sub>Scan or search by title, author or ISBN.</sub></td>
    <td align="center" width="33%"><img src="apps/web/public/landing/en/collection.webp" alt="The collection in a grid of covers, on a phone" width="200" /><br /><b>Your collection</b><br /><sub>Filtered and sorted, with every edition you own.</sub></td>
    <td align="center" width="33%"><img src="apps/web/public/landing/en/wishes.webp" alt="A shared wish list, on a phone" width="200" /><br /><b>A wish list to share</b><br /><sub>By a link that needs no account to open.</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="apps/web/public/landing/en/year.webp" alt="The year in review, on a phone" width="200" /><br /><b>Your year in books</b><br /><sub>A yearly goal with its pace, and a summary to share as an image.</sub></td>
    <td align="center"><img src="apps/web/public/landing/en/social.webp" alt="Another reader's profile, with how alike the two of you read, on a phone" width="200" /><br /><b>Readers like you</b><br /><sub>See how alike you read, and follow public readers.</sub></td>
    <td align="center"><img src="apps/web/public/landing/en/home.webp" alt="The home screen, with the book being read and the latest added, on a phone" width="200" /><br /><b>Home</b><br /><sub>The book you're reading, what you added last and your goal.</sub></td>
  </tr>
</table>

- **Adding books**: one by one, up to 300 at a time by scanning or pasting ISBNs, or by hand when nobody knows them. Books saved with just their ISBN are completed in the background.
- **About each book**: covers, synopsis in your language, pages, format and series, from Open Library, and the introduction of its Wikipedia article when there is no synopsis.
- **Readings**: optional dates, as many rereads as wanted, the page you are on, ratings and reviews.
- **Notifications** in the app, and as push notifications on phones and computers.
- **Accounts by invitation**, with a recovery code instead of an email, and a demo to try it without one.
- **An admin panel and reviewers** to keep the common catalog right: corrections, duplicates, covers and the changes readers suggest.
- **Sounds** that tell by ear what the scanner found.
- **Installable** on phones and computers, it opens without a connection, and comes in Spanish and English.

## What Owned? won't do

- **Ask for your email.** A forgotten password is recovered with a recovery code.
- **Track you.** No analytics and no cookies beyond the session, so there is no cookie banner either.
- **Show ads.**
- **Show your collection to anyone by default.** A shared wish list shows the wishes and nothing else.
- **Let admins look into your shelves.** They see figures, public reviews and reports, never what each reader keeps, reads or wishes for.
- **Tell anyone else about you.** Requests to Open Library, Wikidata and Wikipedia carry details of books only.
- **Overwrite a correction.** Books found in Open Library are inserted, never updated, so what an admin or a reviewer fixed stays fixed.
- **Hammer a free API.** One request per second to Open Library, shared by every serverless function.
- **Open sign-ups to everyone.** Accounts come by invitation; the demo is open to all.

## FAQ

<details>
<summary><b>Can I try it without an account?</b></summary>

Yes. The demo gives you an account of your own with thirty sample books, readings and ratings, and removes it after a day. It cannot make its profile public, write reviews or share its wish list.

</details>

<details>
<summary><b>How do I get an account?</b></summary>

With an invitation from someone who already has one. Each reader can have three invitation links waiting, which create one account each and last seven days.

</details>

<details>
<summary><b>What is kept about me, and can I take it away?</b></summary>

Your username, your collection, wishes, readings and what you choose to publish. You can export it all in JSON or CSV, and deleting your account deletes everything in it. The details are on the [privacy and terms page](https://owned-library.vercel.app/legal).

</details>

<details>
<summary><b>Does it work on iPhone?</b></summary>

Yes, from the browser or installed on the home screen. The scanner uses the Barcode Detection API, or ZXing in WebAssembly where the browser lacks it. Push notifications on iPhone and iPad only arrive when the app is on the home screen.

</details>

<details>
<summary><b>Where do the details of the books come from?</b></summary>

From Open Library, and the synopsis from Wikipedia when Open Library has none, with a link to the article and its license. When an edition has no cover, one is borrowed from another edition of the same book, and said so.

</details>

<details>
<summary><b>Does the AGPL affect me if I just use it?</b></summary>

No. It only asks something of whoever runs a changed copy for others to use: they must offer them its code.

</details>

## Under the hood

- **Offline first, on several devices.** The collection, wishes and readings live on the device, and every change works offline. Changes are stamped with a [hybrid logical clock](libs/sync/protocol/src/services/hybrid-clock.ts) and [merged field by field](libs/sync/protocol/src/entries/merge-entries.ts), and [property-based tests](libs/sync/protocol/src/convergence.spec.ts) check that any number of devices, in any order, with lost answers and slow clocks, end up with the same data.
- **A rule shared by client and server.** The [synchronisation protocol](libs/sync/protocol/src) is a library with no framework, used both by the [web](apps/web/src/device/synchroniser.ts) and by the [API](libs/sync/server/src), so the app gives the same answers with or without a connection.
- **Hexagonal architecture with bounded contexts.** Catalog, collection, reading and account each have a domain with no framework, use cases that only know ports, and adapters for Kysely and NestJS. Use cases that change several things run in a [unit of work](libs/kysely-unit-of-work/src/kysely-unit-of-work.ts).
- **Respectful of a free API.** Calls to Open Library go through a chain of decorators: a [cache of the books not found](libs/catalog/infrastructure/src/decorators/not-found-cache.metadata-provider-decorator.ts), a [circuit breaker](libs/catalog/infrastructure/src/decorators/circuit-breaker.metadata-provider-decorator.ts) and a [rate limit](libs/catalog/infrastructure/src/decorators/rate-limit.metadata-provider-decorator.ts) of one request per second shared by every serverless function.
- **Background jobs behind a port**, with [BullMQ](libs/job-queue/src/adapters/bullmq-job-queue.ts) on a Redis of your own and [Vercel Queues](libs/job-queue/src/adapters/vercel-job-queue.ts) in production. [The same tests](libs/job-queue/src/job-queue.spec.ts) run against both.
- **Notifications that can be taken back.** A [single port](libs/notifications/application/src/services/notifier.ts) lets every context tell readers what happened. Notices of the same kind are [grouped until read](libs/notifications/infrastructure/src/persistence/kysely-notification-inbox.ts), a follow or a vote taken back removes them, and [Web Push](libs/notifications/infrastructure/src/adapters/web-push-sender.ts) sends them to every device through the job queue.
- **Admin tools that keep data whole.** [Merging two duplicate books](libs/admin/infrastructure/src/persistence/kysely-catalog-curation.ts) moves editions, collections, wishes, readings, ratings and reviews in one transaction, and tells every device of each reader involved.
- **Tested against a real Postgres.** Over 800 tests, with [PGlite](https://pglite.dev) running an actual Postgres in memory, so no Docker is needed. End-to-end tests with Playwright, on two devices that lose their connection, live in the `e2e-tests` branch.

## Design decisions

- **Last writer wins, field by field, instead of a CRDT.** An entry is a few registers (whether it is kept, its book, its label), and a reading is one value. Comparing hybrid clocks is enough for that, keeps the protocol small enough to test exhaustively, and gives the result people expect: the latest decision wins, even from a phone with a slow clock.
- **Operations are idempotent.** Each change has its own id, and the server remembers those it has applied, so a lost answer can be retried safely. It forgets them after 30 days: one sent again later is answered as superseded when a newer change exists, so it never undoes anything.
- **Books and editions apart.** What you own is a book; its edition is optional and can be chosen later. An entry points to its edition through a composite foreign key `(isbn, book_id)`, so the database itself guarantees that an edition belongs to its book.
- **No email.** Accounts only need a username and a password. Whoever forgets the password signs in with a recovery code, of which only a fingerprint is kept.
- **Serverless, with no server of its own.** Web, API and jobs run on Vercel, with Neon and Upstash. Anything shared among functions, such as rate limits, lives in Redis, and jobs are retried and caught up by a daily cron.
- **The shared catalog is never overwritten.** Books found in Open Library are inserted, never updated, so a correction made by an admin or a reviewer stays.

## How it was built

Owned? is made by one person, with [Claude Code](https://claude.com/claude-code) as a pair programmer.

- **I decide** what the app does and doesn't do, its architecture and design decisions, and how each screen should look and behave.
- **I review every change** before it goes in, try it in a browser, and send it back when it isn't right.
- **Claude writes most of the code** from those decisions, along with its tests, and sketches designs before they are built.
- **The checks don't depend on trust:** type checks, the linter and 800+ tests against a real Postgres must pass before anything is pushed.

## Privacy and security

- Reports of a review never tell its author who sent them, and its author sees how many found it helpful, not who.
- A review taken down tells its author which of the published rules it broke, with the admin's explanation if there is one, and how to appeal.
- Following is only possible for public profiles. Their news shows when something was noted, never the dates of a reading, and how much of a book is read as a percentage, never the page.
- Notifications never name a reader whose profile is private, and a review found helpful tells how many, not who. Push messages go through the push service of each browser, and signing out stops them on that device.
- Accounts are created by invitation only. Only a hash of each invitation code is kept, so a link cannot be shown twice, and it never reaches the logs. Who invited whom is in the export, and goes away with either account.
- Sensitive data is [redacted from the logs](apps/api/src/app/log-redaction.ts), and the endpoints open to anybody, such as recovery, public profiles, shared lists and demos, are rate limited.

## Stack

<p>
  <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/React-149ECA?logo=react&logoColor=white" alt="React" />
  <img src="https://img.shields.io/badge/NestJS-E0234E?logo=nestjs&logoColor=white" alt="NestJS" />
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Redis-FF4438?logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/PWA-5A0FC8?logo=pwa&logoColor=white" alt="PWA" />
  <img src="https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white" alt="Vercel" />
</p>

A pnpm monorepo in TypeScript, with two apps (`apps/api`, `apps/web`) and the libraries they share (`libs`).

| Part | Built with |
|---|---|
| API | NestJS, TypeBox, Kysely on PostgreSQL, Better Auth, Redis, BullMQ and Vercel Queues, pino |
| Web | React 19, Vite, React Router, TanStack Query, Tailwind CSS 4, Workbox, i18next, ZXing |
| Tooling | pnpm, `node:test` with tsx, fast-check, PGlite, Biome, GitHub Actions |
| Hosting | Vercel, Neon and Upstash |

How each part works, from looking up books and borrowing covers to invitations and demo accounts, is told in [ARCHITECTURE.md](ARCHITECTURE.md).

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

To check everything:

```sh
pnpm check
pnpm typecheck
pnpm test
```

<details>
<summary><b>Admin account</b></summary>

In development, the admin account signs in with username `admin` and password `Admin1234!`.

In any other environment, its password is taken from the `ADMIN_PASSWORD` environment variable the first time the API starts. Without it, nobody can sign in as admin.

</details>

<details>
<summary><b>API documentation (Swagger)</b></summary>

It is served by the API at http://localhost:3000/api/docs

</details>

<details>
<summary><b>Database (Postgres)</b></summary>

`pnpm start:db` runs PGlite, which needs no installation, and keeps its data in `.pglite`. To use an actual Postgres instead, run `docker compose up -d db`. Both listen on port 5433, so only one can run at a time.

The settings for development are in `apps/api/.local.env`.

Migrations run when the API starts. To create one, run `pnpm --filter @owned/database migrate:make descriptive_name`, and list it in `libs/database/src/migrations/index.ts`.

</details>

<details>
<summary><b>Redis</b></summary>

Its url is set in the `REDIS_URL` environment variable. Without it everything is kept in memory, which is enough for development but not for serverless functions. Background jobs are kept there too, so those waiting are lost when the API stops.

To use an actual Redis in development, run `docker compose up -d redis` and set `REDIS_URL=redis://localhost:6379`. Jobs then run on BullMQ, within the API itself.

The tests of BullMQ are skipped unless `TEST_REDIS_URL` has the url of a Redis.

</details>

<details>
<summary><b>Versioning</b></summary>

Before every push, raise the minor version with `pnpm version:minor`, or the patch version with `pnpm version:patch` for a fix. It updates every `package.json`, and the web shows it.

</details>

<details>
<summary><b>Deployment (Vercel)</b></summary>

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

</details>

## The name

It is the question you ask yourself at the bookshop, with a book in your hand that looks familiar. Owned? exists to answer it, so the question mark stays in the name.

## License

[GNU Affero General Public License v3.0](LICENSE). Copyright (c) 2026 robertojmm. Versions up to 0.46.0 were published under the MIT license.
