import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';

const scratchDir = path.join(os.tmpdir(), 'netgit-academy-test-build');
fs.mkdirSync(scratchDir, { recursive: true });
const outFile = path.join(scratchDir, 'engine.suite.mjs');

await build({
  entryPoints: ['tests/engine.suite.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: outFile,
  loader: { '.json': 'json' },
  alias: {
    '@netgit/engine': path.resolve('packages/engine/src/index.ts'),
    '@netgit/labs': path.resolve('packages/labs/src/index.ts'),
  },
});

execFileSync(process.execPath, [outFile], { stdio: 'inherit' });
