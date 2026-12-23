import { DEVICE_CATALOG } from './deviceCatalog';

export type DeviceAssetSourceMode = 'local';

export function getDeviceAssetSourceMode(): DeviceAssetSourceMode {
  return 'local';
}

/**
 * Resolves self-hosted bundled 3D hardware assets in Vite dev, Cloudflare Pages,
 * and Electron desktop builds without external third-party hotlinking.
 */
export function resolveDeviceAssetUrls(deviceId: string): string[] {
  const safeId = deviceId.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
  const primary = `/assets/devices/${safeId}.svg`;
  const relativeFallback = `./assets/devices/${safeId}.svg`;
  return [primary, relativeFallback];
}

export function resolveDevicePrimaryUrl(deviceId: string): string {
  return resolveDeviceAssetUrls(deviceId)[0];
}

export function listAllExpectedAssetPaths(): Array<{ id: string; relativePath: string }> {
  return DEVICE_CATALOG.map((item) => ({
    id: item.id,
    relativePath: `apps/web/public/assets/devices/${item.id}.svg`,
  }));
}
