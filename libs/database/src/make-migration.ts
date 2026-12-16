import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

async function main(): Promise<void> {
  const name = process.argv[2];
  if (!name || !/^[a-z][a-z0-9_]*$/.test(name)) {
    throw new Error('Provide a migration name in snake_case, e.g. add_books');
  }

  const folder = path.join(__dirname, 'migrations');
  await mkdir(folder, { recursive: true });
  const file = path.join(folder, `${Date.now()}_${name}.ts`);
  const template = `import type { Kysely } from 'kysely';

export async function up(db: Kysely<unknown>): Promise<void> {
  // TODO: add schema changes.
}

export async function down(db: Kysely<unknown>): Promise<void> {
  // TODO: reverse schema changes.
}
`;
  await writeFile(file, template, { flag: 'wx' });
  console.log(`Created ${file}`);
  console.log(`Now add it to ${path.join(folder, 'index.ts')}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
