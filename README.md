<picture>
  <source media="(prefers-color-scheme: dark)" srcset="apps/web/src/assets/mark-light.svg" />
  <img src="design/logo/mark-dark.svg" alt="" width="96" />
</picture>

# Owned?

A PWA to know whether you already own a book before buying it again, even without a connection.

**Work in progress**: for now you can create an account, and find books by scanning or searching them, but not keep them yet.

## Stack

A pnpm monorepo in TypeScript, with two apps (`apps/api`, `apps/web`) and the libraries they share (`libs`).

- **API**: NestJS, PostgreSQL through Kysely, TypeBox and Better Auth.
- **Web**: React, Vite, Tailwind CSS and i18next (Spanish and English).
- **Tooling**: Biome, and Node's own test runner with PGlite.

## Running it

Requires Node.js 22.20.0 and pnpm 10.34.6. After `pnpm install`, run each of these in its own terminal:

```sh
pnpm start:db
pnpm start:api
pnpm start:web
```

Then open http://localhost:5173. The API is documented at http://localhost:3000/api/docs.

Migrations run when the API starts. In development, the admin account signs in with username `admin` and password `Admin1234!`. In any other environment its password comes from `ADMIN_PASSWORD`.

`pnpm start:db` runs PGlite, a Postgres that needs no installation, and keeps its data in `.pglite`. To use an actual Postgres instead, run `docker compose up -d`. Both listen on port 5433, so only one can run at a time.

## Checks

```sh
pnpm check
pnpm typecheck
pnpm test
```
