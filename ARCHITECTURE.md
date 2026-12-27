# Architecture

How Owned? is built, part by part. The [README](README.md) has the summary.

- [API](#api)
- [Looking up books](#looking-up-books)
- [Borrowed covers](#borrowed-covers)
- [Completing books in the background](#completing-books-in-the-background)
- [Merging duplicates](#merging-duplicates)
- [Suggestions and reviewers](#suggestions-and-reviewers)
- [Readers and goals](#readers-and-goals)
- [Notifications](#notifications)
- [Invitations](#invitations)
- [The landing page and demo accounts](#the-landing-page-and-demo-accounts)
- [Web](#web)
- [Tooling](#tooling)

A pnpm monorepo in TypeScript, with two apps (`apps/api`, `apps/web`) and the libraries they share (`libs`).

## API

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

## Looking up books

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

## Borrowed covers

When Open Library has no cover for an edition, it [borrows one](libs/catalog/infrastructure/src/open-library/to-found-editions.ts) from another edition of the same book: the newest in its language, else the newest in English. With neither, it keeps the drawn cover with its title and authors. An edition added by its ISBN without a cover of its own shows the drawn one at first, and a [job](libs/catalog/application/src/use-cases/borrow-cover.use-case.ts) lists the editions of its book to borrow one, unless they were listed in the last month. The covers in the search results are those of the work, only to be shown. A borrowed cover is marked as such, is shown with a note on the book page, and is replaced whenever a better one turns up, or taken back when none does, but a cover of its own never is.

Admins and reviewers can [choose the cover](libs/admin/application/src/use-cases/choose-cover.use-case.ts) of any edition, even one with its own, among the own covers of the other editions of its book, which are listed first if that was not done in the last month. The catalog panel filters the books with an edition without a cover, with a borrowed one or with a chosen one. A chosen cover is marked as borrowed, the automatic covers never replace it, and the cover it had before can be brought back, since it is kept aside. Every choice goes to the admin log.

## Completing books in the background

A book saved with just its ISBN is completed by a job, without its reader coming back:

- Jobs run one at a time, with up to ten books each and a pause of two seconds between books, which leaves room for the requests of the readers.
- A book that cannot be looked up does not stop the rest. It is tried again after 1, 5 and 30 minutes.
- Once a day, a cron asks again for every book still pending, which also covers any lost job.
- Up to 300 ISBNs can be sent at once. Those the catalog already knows are added straight away, and the rest are left to these jobs, which start without waiting.
- The same queue looks up the page count of the editions finished in a year, the first time someone opens that year in review, and borrows a cover for the editions that come without one.

## Merging duplicates

An admin can merge two books of the common catalog that are the same. In one transaction, editions, sources, collections, wishes, readings, ratings and reviews move to the book that stays:

- Owning one of them wins over wishing for the other.
- Readings are joined, and the most recent rating stays.
- When a reader reviewed both, the review of the book that stays is kept.

## Suggestions and reviewers

- The role `reviewer` grants the `curate` permission on the catalog, which admins also have. An admin gives or takes it from the readers panel; taking it closes the reviewer's sessions.
- A suggestion keeps only the fields that would change, with what they said when it was sent, so the reviewer is warned if someone changed them since. Each reader has one open suggestion per book or edition, up to 20 at once; a new one replaces the old.
- Accepting applies the change through the same corrections as the catalog tools, and the author is told whether it was applied, applied with changes or turned down, with the reason if there is one. Admins and reviewers are told how many are waiting.
- Proposing a book added by hand is a suggestion of another kind. It is refused while the common catalog has one of its ISBNs, and the reviewer is shown common books that could be the same one. Accepting it can correct the book and each of its editions first, and in one transaction the book and its editions lose their owner. They keep their ids, so the collection, readings and reviews of the reader stay as they were, and the book stays in the catalog if the reader later deletes their account.
- Answered suggestions are forgotten by the daily cron after 90 days.

## Readers and goals

- **Following** needs a public profile and no approval. Followers see what is started, finished, rated and reviewed, dated by when it was noted. The home page also shows the latest of public readers not followed yet.
- **Readers alike** have a public profile, at least three books rated in common and an affinity of 70 % or more. Recommendations are the books they and the readers followed rated four or five stars, among those the reader neither owns nor wants.
- **Reviews** are sorted by how many found them helpful, then by date.
- **Progress** is the page a reader is on, out of the pages of the book. They come from the edition when Open Library knows them, and can always be changed. It travels inside the reading, so it also works offline, and it goes away once the reading is finished. Followers only see the percentage.
- **A yearly goal** counts every reading finished in the year, rereads included; those with no date count on the day they were marked. Home shows its pace, and a public profile shows it to others.

## Notifications

- Other contexts tell what happened through a `Notifier` port. Each notice is kept in Postgres, grouped by kind until read, so ten votes on a review make a single notice.
- Taking back a follow or a vote before it is seen removes its notice. A goal reached is noticed when the reader next looks, or by the daily cron.
- The app asks for the unread count every two minutes and when it comes back to the front.
- For push, each device subscribes with the VAPID key of the server. A job sends every notice to the devices of its reader, in the language of each one, and forgets the subscriptions the browser no longer accepts. On iPhone and iPad they arrive only when the app is on the home screen.
- Notices older than 90 days are forgotten by the daily cron.

## Invitations

An account can only be created with an invitation, from «Más › Invitar a un amigo»:

- An [invitation](libs/account/application/src/use-cases/create-invitation.use-case.ts) is a link `/invite/<code>`: 24 random bytes, of which only the SHA-256 is kept. It creates one account and lasts 7 days.
- Each reader can have three waiting, neither used nor expired. They are counted with the row of the reader locked, so two requests at once cannot pass the limit. The admin has no limit, and demos cannot invite.
- [Signing up](libs/account/application/src/use-cases/sign-up-with-invitation.use-case.ts) claims the invitation with a conditional update, creates the account through `auth.api.signUpEmail`, and lets the invitation go again if that fails, so a mistake in the form does not use it up and two people cannot use it at once.
- The public route `/api/auth/sign-up/email` is closed with `disabledPaths`, which leaves `auth.api` working. The hooks still run, so accounts get a made-up email, and an IP can create five a day.
- The daily cron deletes the invitations that expired unused. Used ones keep who invited whom, and deleting either account clears its side.
- The admin of the migrations can invite from the start, so the first accounts need no command.

## The landing page and demo accounts

The landing page opens on a wall of covers moving behind the headline. They are classic novels, twenty for each language, picked by ISBN from Open Library and kept as small images in `apps/web/public/landing/<language>/covers/`, so the page asks nothing of Open Library either. They are not precached by the app, and every animation stops for whoever asks their system for less motion.

Anyone can try Owned? from the landing page without an account or an invitation:

- Each visitor gets an account of their own, with the role `demo`, filled with thirty sample books, readings and ratings. The books are in the code, so opening a demo asks nothing of Open Library.
- A demo cannot make its profile public, write reviews, share its wish list or make a recovery code, and its ratings are left out of what others see of a book.
- At most five demos an hour from the same place, and 300 open at once. The daily cron removes those a day old, with everything in them.
- Demos get no notifications.

## Web

- **[React](https://react.dev) 19** with **[Vite](https://vite.dev)** and **[React Router](https://reactrouter.com)**.
- **[TanStack Query](https://tanstack.com/query)** for server state.
- **[Tailwind CSS](https://tailwindcss.com) 4** for styles.
- **Barcode Detection API** for the scanner, with **[ZXing](https://github.com/Sec-ant/zxing-wasm)** in WebAssembly for browsers that lack it.
- **Service worker** made by **[Workbox](https://developer.chrome.com/docs/workbox)** through **[vite-plugin-pwa](https://vite-pwa-org.netlify.app)**, which keeps the app on the device, but never the answers of the API.
- **[i18next](https://www.i18next.com)** for translations.
- **Web Audio API** for the [sounds](apps/web/src/sounds/sounds.ts), made in the browser from tones and noise, so there are no audio files to download or license.

## Tooling

- **pnpm** workspaces, with versions shared through a catalog.
- Tests with Node's own test runner (`node:test`), run through **tsx**, and property-based ones with **[fast-check](https://fast-check.dev)** for the synchronisation protocol.
- **[Biome](https://biomejs.dev)** to lint and format.
- **GitHub Actions** to check every push, with an actual Redis for the tests of the queue.
- **[Vercel](https://vercel.com)** hosts both apps, with **Neon** for Postgres and **Upstash** for Redis.
