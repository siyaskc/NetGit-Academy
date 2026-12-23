import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');
const CATALOG_PATH = path.join(ROOT, 'apps', 'web', 'src', 'devices', 'deviceCatalog.ts');
const ASSETS_DIR = path.join(ROOT, 'apps', 'web', 'public', 'assets', 'devices');
const DIST_ASSETS_DIR = path.join(ROOT, 'dist', 'assets', 'devices');

const CORE_HARDWARE_IDS = [
  'pc',
  'laptop',
  'switch',
  'router',
  'firewall',
  'server',
  'ap',
  'endpoint',
];

function extractCatalogIds(sourceText) {
  const blockMatch = sourceText.match(/export type CatalogDeviceId =([\s\S]*?);/);
  if (!blockMatch) {
    throw new Error('Could not find CatalogDeviceId union inside deviceCatalog.ts');
  }
  const ids = [];
  const re = /'([a-z0-9-]+)'/g;
  let m;
  while ((m = re.exec(blockMatch[1])) !== null) {
    ids.push(m[1]);
  }
  return ids;
}

function isValidWebpOrPng(filePath) {
  const stat = fs.statSync(filePath);
  if (!stat.isFile() || stat.size < 256) return false;
  const header = fs.readFileSync(filePath).subarray(0, 12);
  const isWebp =
    header.subarray(0, 4).toString('ascii') === 'RIFF' &&
    header.subarray(8, 12).toString('ascii') === 'WEBP';
  const isPng =
    header[0] === 0x89 &&
    header[1] === 0x50 &&
    header[2] === 0x4e &&
    header[3] === 0x47;
  return filePath.endsWith('.webp') ? isWebp : isPng;
}

const catalogSrc = fs.readFileSync(CATALOG_PATH, 'utf8');
const catalogIds = extractCatalogIds(catalogSrc);

if (catalogIds.length < 25) {
  throw new Error(`Expected full hardware catalog (>=25 devices), got ${catalogIds.length}`);
}

const expectedIds = Array.from(new Set([...CORE_HARDWARE_IDS, ...catalogIds]));
const errors = [];

const straySvgs = fs.existsSync(ASSETS_DIR)
  ? fs.readdirSync(ASSETS_DIR).filter((f) => f.toLowerCase().endsWith('.svg'))
  : [];
if (straySvgs.length > 0) {
  errors.push(`Legacy SVG icon(s) must be removed from ${ASSETS_DIR}: ${straySvgs.join(', ')}`);
}

for (const id of expectedIds) {
  const webpPath = path.join(ASSETS_DIR, `${id}.webp`);
  const pngPath = path.join(ASSETS_DIR, `${id}.png`);
  const resolved = fs.existsSync(webpPath) ? webpPath : fs.existsSync(pngPath) ? pngPath : null;
  if (!resolved) {
    errors.push(`Missing raster DSLR asset (.webp/.png) for "${id}" inside ${ASSETS_DIR}`);
    continue;
  }
  if (!isValidWebpOrPng(resolved)) {
    errors.push(`Invalid or empty hardware photo asset: ${resolved}`);
  }
}

if (fs.existsSync(DIST_ASSETS_DIR)) {
  for (const id of expectedIds) {
    const distWebp = path.join(DIST_ASSETS_DIR, `${id}.webp`);
    const distPng = path.join(DIST_ASSETS_DIR, `${id}.png`);
    if (!fs.existsSync(distWebp) && !fs.existsSync(distPng)) {
      errors.push(`Missing built dist asset for "${id}" inside ${DIST_ASSETS_DIR}`);
    }
  }
}

if (errors.length > 0) {
  console.error('Device asset verification FAILED:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(
  `✓ Verified ${expectedIds.length}/${expectedIds.length} DSLR hardware photo assets (core 8 + ${catalogIds.length} catalog entries) in apps/web/public/assets/devices/.`
);
