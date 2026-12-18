import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const DATABASE_PORT = 5545;
const { E2E_DATABASE_URL } = process.env;

if (!E2E_DATABASE_URL) {
  const server = new PGLiteSocketServer({
    db: await PGlite.create(),
    port: DATABASE_PORT,
    maxConnections: 5,
  });
  await server.start();
}

const api = spawn(
  process.execPath,
  [
    `--import=${new URL('./stand-ins.mjs', import.meta.url)}`,
    '--env-file=.local.env',
    '--import=tsx',
    'src/main.ts',
  ],
  {
    cwd: fileURLToPath(new URL('../../api', import.meta.url)),
    stdio: 'inherit',
    env: {
      ...process.env,
      DATABASE_URL: E2E_DATABASE_URL ?? `postgres://owned@localhost:${DATABASE_PORT}/owned`,
    },
  },
);

api.on('exit', code => process.exit(code ?? 1));
process.on('exit', () => api.kill());

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => process.exit());
}
