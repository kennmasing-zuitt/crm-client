#!/usr/bin/env node
// Mock mode never ships (brief s0-shell deliverable 6): after `vite build`, no file under dist/
// may carry the mock layer. Markers: the @graphql-tools/mock code, the mock session key and the
// module mock answers. `--self-test` runs against scripts/fixtures/build-output (a planted chunk) and
// fails unless it is caught.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const MARKERS = ['addMocksToSchema', 'MockStore', 'crm-mock-session', 'createMockPost'];

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });
}

export function scan(dir) {
  const hits = [];
  for (const path of files(dir).filter((p) => /\.(js|mjs|html|map)$/.test(p))) {
    const text = readFileSync(path, 'utf8');
    for (const marker of MARKERS) if (text.includes(marker)) hits.push(`${path}: ${marker}`);
  }
  return hits;
}

if (process.argv.includes('--self-test')) {
  const hits = scan(join('scripts', 'fixtures', 'build-output'));
  if (!hits.length) {
    console.error('check-dist self-test: the planted mock chunk was not caught.');
    process.exit(1);
  }
  console.log(`check-dist self-test: planted chunk caught (${hits.length} marker(s)).`);
} else {
  if (!existsSync('dist')) {
    console.error('check-dist: no dist/. Run npm run build first.');
    process.exit(1);
  }
  const hits = scan('dist');
  if (hits.length) {
    console.error(`check-dist: mock mode reached the production build\n  ${hits.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`check-dist: ${files('dist').length} files, no mock-mode code.`);
}
