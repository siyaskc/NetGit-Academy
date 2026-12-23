import { DEVICE_CATALOG } from './deviceCatalog';

export type DeviceAssetSourceMode = 'local';

export const CORE_DEVICE_ASSET_IDS = [
  'pc',
  'laptop',
  'switch',
  'router',
  'firewall',
  'server',
  'ap',
  'endpoint',
] as const;

export function getDeviceAssetSourceMode(): DeviceAssetSourceMode {
  return 'local';
}

/**
 * Resolves self-hosted DSLR studio hardware cutout photos (WebP with transparent background)
 * in Vite dev, Cloudflare Pages, and Electron desktop builds without external hotlinking.
 */
export function resolveDeviceAssetUrls(deviceId: string): string[] {
  const safeId = deviceId.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
  const primary = `/assets/devices/${safeId}.webp`;
  const relativeFallback = `./assets/devices/${safeId}.webp`;
  return [primary, relativeFallback];
}

export function resolveDevicePrimaryUrl(deviceId: string): string {
  return resolveDeviceAssetUrls(deviceId)[0];
}

export function listAllExpectedAssetPaths(): Array<{ id: string; relativePath: string }> {
  const ids = Array.from(
    new Set<string>([...CORE_DEVICE_ASSET_IDS, ...DEVICE_CATALOG.map((item) => item.id)])
  );
  return ids.map((id) => ({
    id,
    relativePath: `apps/web/public/assets/devices/${id}.webp`,
  }));
}
