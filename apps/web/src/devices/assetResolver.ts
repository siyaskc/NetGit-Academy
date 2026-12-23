import { DEVICE_CATALOG } from './deviceCatalog';

export type DeviceAssetSourceMode = 'local' | 'github';

const GITHUB_RAW_BASE =
  'https://raw.githubusercontent.com/siyaskc/NetGit-Academy/main/apps/web/public/assets/devices';
const JSDELIVR_CDN_BASE =
  'https://cdn.jsdelivr.net/gh/siyaskc/NetGit-Academy@main/apps/web/public/assets/devices';

export function getDeviceAssetSourceMode(): DeviceAssetSourceMode {
  const viteMode =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env.VITE_DEVICE_ASSET_SOURCE
      : undefined;
  const nodeMode =
    typeof process !== 'undefined' && process.env
      ? process.env.VITE_DEVICE_ASSET_SOURCE
      : undefined;
  const raw = String(viteMode ?? nodeMode ?? 'local').toLowerCase();
  return raw === 'github' ? 'github' : 'local';
}

export function resolveDeviceAssetUrls(
  deviceId: string,
  modeOverride?: DeviceAssetSourceMode
): string[] {
  const safeId = deviceId.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '');
  const localUrl = `/assets/devices/${safeId}.svg`;
  const githubRawUrl = `${GITHUB_RAW_BASE}/${safeId}.svg`;
  const jsDelivrUrl = `${JSDELIVR_CDN_BASE}/${safeId}.svg`;

  const mode = modeOverride ?? getDeviceAssetSourceMode();
  if (mode === 'github') {
    return [githubRawUrl, jsDelivrUrl, localUrl];
  }
  return [localUrl, githubRawUrl, jsDelivrUrl];
}

export function resolveDevicePrimaryUrl(
  deviceId: string,
  modeOverride?: DeviceAssetSourceMode
): string {
  return resolveDeviceAssetUrls(deviceId, modeOverride)[0];
}

export function listAllExpectedAssetPaths(): Array<{ id: string; relativePath: string }> {
  return DEVICE_CATALOG.map((item) => ({
    id: item.id,
    relativePath: `apps/web/public/assets/devices/${item.id}.svg`,
  }));
}
