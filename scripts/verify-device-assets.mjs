import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');
const CATALOG_PATH = path.join(ROOT, 'apps', 'web', 'src', 'devices', 'deviceCatalog.ts');
const ASSETS_DIR = path.join(ROOT, 'apps', 'web', 'public', 'assets', 'devices');
const DIST_ASSETS_DIR = path.join(ROOT, 'dist', 'assets', 'devices');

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

const catalogSrc = fs.readFileSync(CATALOG_PATH, 'utf8');
const catalogIds = extractCatalogIds(catalogSrc);

if (catalogIds.length < 25) {
  throw new Error(`Expected full hardware catalog (>=25 devices), got ${catalogIds.length}`);
}

const errors = [];
for (const id of catalogIds) {
  const svgPath = path.join(ASSETS_DIR, `${id}.svg`);
  if (!fs.existsSync(svgPath)) {
    errors.push(`Missing SVG asset: ${svgPath}`);
    continue;
  }
  const content = fs.readFileSync(svgPath, 'utf8').trim();
  if (!content.startsWith('<svg') || !content.includes('</svg>') || content.length < 150) {
    errors.push(`Invalid or empty SVG asset: ${svgPath}`);
  }
}

if (fs.existsSync(DIST_ASSETS_DIR)) {
  for (const id of catalogIds) {
    const distSvg = path.join(DIST_ASSETS_DIR, `${id}.svg`);
    if (!fs.existsSync(distSvg)) {
      errors.push(`Missing built dist asset: ${distSvg}`);
    }
  }
}

if (errors.length > 0) {
  console.error('Device asset verification FAILED:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`✓ Verified ${catalogIds.length}/${catalogIds.length} device SVG assets in apps/web/public/assets/devices/.`);
