import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..', '..');
const LABS_DIR = path.join(ROOT, 'packages', 'labs');
const DIST_DIR = path.join(ROOT, 'dist');
const PACK_OUT_DIR = path.join(ROOT, 'desktop', 'dist-pack');

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

const labFiles = fs
  .readdirSync(LABS_DIR)
  .filter((f) => f.endsWith('.json') && f !== 'package.json')
  .sort();

const labs = labFiles.map((f) => JSON.parse(fs.readFileSync(path.join(LABS_DIR, f), 'utf8')));
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));

const packPayload = {
  format: 'netgit-academy-offline-pack',
  version: 2,
  generatedAt: new Date().toISOString(),
  moduleCount: manifest.moduleCount ?? 18,
  labCount: labs.length,
  modules: manifest.modules ?? [],
  labs,
};

const rawPackJson = JSON.stringify(packPayload, null, 2);
const packSha256 = crypto.createHash('sha256').update(rawPackJson).digest('hex');
packPayload.sha256 = packSha256;

const signedPackJson = JSON.stringify(packPayload, null, 2) + '\n';

fs.mkdirSync(PACK_OUT_DIR, { recursive: true });
fs.writeFileSync(path.join(PACK_OUT_DIR, 'netgit-academy-offline-pack.json'), signedPackJson, 'utf8');

if (fs.existsSync(DIST_DIR)) {
  fs.writeFileSync(path.join(DIST_DIR, 'offline-lab-pack.json'), signedPackJson, 'utf8');
}

const checksumLines = [
  `${sha256File(path.join(PACK_OUT_DIR, 'netgit-academy-offline-pack.json'))}  dist-pack/netgit-academy-offline-pack.json`,
  `${sha256File(path.join(ROOT, 'desktop', 'launcher.py'))}  launcher.py`,
  `${sha256File(path.join(ROOT, 'desktop', 'main.js'))}  main.js`,
];
if (fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  checksumLines.push(`${sha256File(path.join(DIST_DIR, 'index.html'))}  ../dist/index.html`);
}

fs.writeFileSync(path.join(ROOT, 'desktop', 'SHA256SUMS.txt'), checksumLines.join('\n') + '\n', 'utf8');
console.log(`Built Offline Lab Pack (${labs.length} labs, SHA-256=${packSha256}) and SHA256SUMS.txt.`);
