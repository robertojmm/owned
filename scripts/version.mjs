import { readFileSync, writeFileSync } from 'node:fs';

const PACKAGES = ['package.json', 'apps/api/package.json', 'apps/web/package.json'];
const API_VERSION = 'apps/api/src/version.ts';

const current = JSON.parse(readFileSync(PACKAGES[0], 'utf8')).version;
const [major, minor, patch] = current.split('.').map(Number);
const part = process.argv[2];

if (part !== 'minor' && part !== 'patch') {
  throw new Error('Tell which part to raise: minor or patch');
}

const next = part === 'minor' ? `${major}.${minor + 1}.0` : `${major}.${minor}.${patch + 1}`;

for (const path of PACKAGES) {
  const json = readFileSync(path, 'utf8');
  writeFileSync(path, json.replace(`"version": "${current}"`, `"version": "${next}"`));
}

const source = readFileSync(API_VERSION, 'utf8');
writeFileSync(API_VERSION, source.replace(`'${current}'`, `'${next}'`));

console.log(`${current} → ${next}`);
