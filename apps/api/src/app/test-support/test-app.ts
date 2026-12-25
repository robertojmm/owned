import 'reflect-metadata';

import { PGlite } from '@electric-sql/pglite';
import type { NestApplication } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { CamelCasePlugin, Kysely, PGliteDialect } from 'kysely';

import { CoverImages, MetadataProvider, SummaryProvider } from '@owned/catalog-application';
import { DATABASE_CONNECTION, type Database } from '@owned/database';
import { JobQueue } from '@owned/job-queue';

import { configureApp } from '../../configure-app.js';
import { AppModule } from '../app.module.js';
import { FakeCoverImages } from './fake-cover-images.js';
import { FakeJobQueue } from './fake-job-queue.js';
import { FakeMetadataProvider } from './fake-metadata-provider.js';
import { FakeSummaryProvider } from './fake-summary-provider.js';

export const BACKEND_URL = 'http://localhost:3000';
export const CRON_SECRET = 'a-secret-only-for-the-cron';

/** The whole API, on a random port, with an in-memory database. */
export async function startTestApp({
  jobs = new FakeJobQueue(),
  configure = configureApp,
  overrides = [],
}: {
  jobs?: JobQueue;
  configure?: (app: NestApplication) => void;
  overrides?: [token: unknown, value: unknown][];
} = {}) {
  const db = new Kysely<Database>({
    dialect: new PGliteDialect({ pglite: await PGlite.create() }),
    plugins: [new CamelCasePlugin()],
  });
  const metadataProvider = new FakeMetadataProvider();
  const coverImages = new FakeCoverImages();
  const summaryProvider = new FakeSummaryProvider();
  const builder = Test.createTestingModule({
    imports: [
      AppModule.forRoot({
        environment: 'prod',
        version: 'test',
        backendUrl: BACKEND_URL,
        secret: '8f1c0e5b7a9d4c62b3e8f7a1d5c09e24',
        databaseUrl: 'postgres://unused',
        isOnVercel: false,
        cronSecret: CRON_SECRET,
      }),
    ],
  })
    .overrideProvider(DATABASE_CONNECTION)
    .useValue(db)
    .overrideProvider(MetadataProvider)
    .useValue(metadataProvider)
    .overrideProvider(CoverImages)
    .useValue(coverImages)
    .overrideProvider(SummaryProvider)
    .useValue(summaryProvider)
    .overrideProvider(JobQueue)
    .useValue(jobs);

  for (const [token, value] of overrides) {
    builder.overrideProvider(token as never).useValue(value);
  }

  const module = await builder.compile();

  const app = module.createNestApplication<NestApplication>({ bodyParser: false, logger: false });
  configure(app);
  await app.listen(0);

  return {
    app,
    db,
    metadataProvider,
    summaryProvider,
    coverImages,
    jobs,
    url: `http://localhost:${app.getHttpServer().address().port}`,
  };
}

export async function signUp(url: string, username: string): Promise<string> {
  const response = await callAuth(url, 'sign-up/email', {
    username,
    name: username,
    password: 'Password1234!',
  });

  return readCookie(response);
}

export async function readCookie(response: Response): Promise<string> {
  if (!response.ok) {
    throw new Error(await response.text());
  }

  return response.headers
    .getSetCookie()
    .map(value => value.split(';')[0])
    .join('; ');
}

/** Calls an endpoint of Better Auth, as the web does. */
export function callAuth(
  url: string,
  path: string,
  body: object,
  headers: Record<string, string> = {},
) {
  return fetch(`${url}/api/auth/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: BACKEND_URL, ...headers },
    body: JSON.stringify(body),
  });
}
