import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..', '..');
const LABS_DIR = path.join(ROOT, 'packages', 'labs');
const DIST_DIR = path.join(ROOT, 'dist');
const DESKTOP_DIST_DIR = path.join(ROOT, 'desktop', 'dist');
const PACK_OUT_DIR = path.join(ROOT, 'desktop', 'dist-pack');

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

const distIndexPath = path.join(DIST_DIR, 'index.html');
if (!fs.existsSync(distIndexPath)) {
  console.error(`ERROR: Missing ${distIndexPath}. Run "npm run build" before packaging desktop.`);
  process.exit(1);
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
fs.writeFileSync(path.join(DIST_DIR, 'offline-lab-pack.json'), signedPackJson, 'utf8');

// Mirror ../dist into desktop/dist so local "electron ." execution also finds dist/index.html
fs.rmSync(DESKTOP_DIST_DIR, { recursive: true, force: true });
copyDirRecursive(DIST_DIR, DESKTOP_DIST_DIR);

if (!fs.existsSync(path.join(DESKTOP_DIST_DIR, 'index.html'))) {
  console.error(`ERROR: Failed to populate desktop/dist/index.html from ${DIST_DIR}.`);
  process.exit(1);
}

const checksumTargets = [
  'dist-pack/netgit-academy-offline-pack.json',
  'dist/index.html',
  'dist/offline-lab-pack.json',
  'launcher.py',
  'main.js',
  'preload.js',
];

const checksumLines = checksumTargets.map(
  (relPath) => `${sha256File(path.join(ROOT, 'desktop', relPath))}  ${relPath}`
);

const checksumOutPath = path.join(ROOT, 'desktop', 'SHA256SUMS.txt');
fs.writeFileSync(checksumOutPath, checksumLines.join('\n') + '\n', 'utf8');

// Verify every SHA-256 line just written matches the actual file on disk
const writtenLines = fs.readFileSync(checksumOutPath, 'utf8').trim().split('\n');
for (const line of writtenLines) {
  const match = /^([0-9a-f]{64})  (.+)$/.exec(line);
  if (!match) {
    console.error(`ERROR: Malformed SHA256SUMS line: ${line}`);
    process.exit(1);
  }
  const actual = sha256File(path.join(ROOT, 'desktop', match[2]));
  if (actual !== match[1]) {
    console.error(`ERROR: Checksum mismatch for ${match[2]}: expected ${match[1]}, got ${actual}`);
    process.exit(1);
  }
}

console.log(
  `Built Offline Lab Pack (${labs.length} labs, SHA-256=${packSha256}), mirrored desktop/dist/index.html, and verified ${writtenLines.length} entries in desktop/SHA256SUMS.txt.`
);
