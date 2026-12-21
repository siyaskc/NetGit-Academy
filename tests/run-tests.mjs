import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';

const scratchDir = 'C:/Users/siyaz/.gemini/antigravity/brain/d3547f2f-bc05-4e97-8a51-3c8533a26ec8/scratch';
fs.mkdirSync(scratchDir, { recursive: true });
const outFile = path.join(scratchDir, 'engine.suite.mjs');

await build({
  entryPoints: ['tests/engine.suite.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: outFile,
  loader: { '.json': 'json' },
});

execFileSync(process.execPath, [outFile], { stdio: 'inherit' });
